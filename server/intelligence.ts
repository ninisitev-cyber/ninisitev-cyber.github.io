import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { finder, normalize, tokens } from '../src/words.js';
export { normalize };

type Query = Record<string, string>;
type Priority = 'low' | 'medium' | 'high';
type Match = { term: string; category: string; severity: Priority };
type Keyword = Match & { id: number; normalized: string };
type Entry = {
  id: string;
  thread: string;
  kind: 'topic' | 'reply' | 'excerpt';
  revision: string;
  title: string;
  text: string;
  url: string;
  captured: string;
  sourcePage: string | number;
  topics: string[];
  brands: string[];
  need: string;
  topicLabels: string[];
  prior: string[];
  assessment: string | null;
  auditSignal?: string;
  earlierReferral?: boolean;
  archivedReply?: boolean;
  originalOnly?: boolean;
  eligibility: string | null;
  concerns: string[];
  risk: string | null;
  flag?: { term: string; category: string; context: string };
  terms: string;
  heading: string;
  clusters: string[];
  opinions: Record<string, string>;
  matches: Match[];
  flagged: boolean;
  priority?: Priority;
  reason?: string;
  reviewHash?: string;
  feedback: { id: number; decision: string; at: string } | null;
};
type TermEdit = Match & {
  action: string;
  id: number;
  previous: string;
  oldSeverity: string;
  oldCategory: string;
};
type Decision = { id: string; revision: string; previous: number; decision: string; notes: string };
type Seed = Record<string, { severity: Priority; terms: string[] }>;
function count(list: string[]) {
  const map = new Map<string, number>();
  for (const key of list) map.set(key, (map.get(key) || 0) + 1);
  return [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
export function check(value: unknown, status = 400, message = 'invalid'): asserts value {
  if (!value) throw Object.assign(new Error(message), { status });
}
const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
// The extractor and live ranker use the same normalized Persian theme dictionary.
const themes: { terms: Query; prefix: Query } = JSON.parse(
  readFileSync(new URL('../../../config/workbench_topics.json', import.meta.url), 'utf8'),
);
const patterns = new Map(
  Object.entries(themes.terms).map(([topic, terms]) => [
    topic,
    new RegExp(
      '(?<![\\p{L}\\p{N}])(' + normalize(terms) + ')(?:ها|های|م|ش|ه|ی|یم|تون|ام)?(?![\\p{L}\\p{N}])',
      'gu',
    ),
  ]),
);
function themeEvidence(row: Entry, topic: string, rx: RegExp) {
  const hits = (s: string) => new Set(Array.from(s.matchAll(rx), (m) => m[1]));
  const heading = hits(row.heading);
  const body = hits(
    row.kind === 'topic' && row.terms.startsWith(row.heading)
      ? row.terms.slice(row.heading.length)
      : row.terms,
  );
  const related = row.topicLabels.some((label) => themes.prefix[label.split('.')[0]] === topic);
  const specific = (set: Set<string>) => [...set].some((t) => t.length >= 4);
  return (
    (heading.size ? 8 + Number(specific(heading)) : 0) +
    Math.min(heading.size, 3) * 2 +
    Math.min(body.size, 4) * 2 +
    Number(specific(body)) +
    (related ? 3 : 0) -
    Math.min(2, Math.max(0, row.topics.length - 1)) +
    (row.kind === 'topic' ? 1 : 0)
  );
}
const ordinary = new Set([
  'ordinary_discussion',
  'adult_relationship_discussion',
  'health_or_reproductive_education',
  'commercial_promotion',
]);

export class ContentIndex {
  readonly built: string;
  readonly aliases: Query;
  readonly stats: Record<string, number>;
  readonly rows: Entry[];
  readonly docs: Entry[];
  readonly byId: Map<string, Entry>;
  readonly clusterNames: Map<string, string>;
  constructor(file: string, opinionFile: string, groupsFile: string) {
    const db = new DatabaseSync(file, { readOnly: true });
    try {
      const meta = db.prepare('select * from metadata').get() as Query | undefined;
      check(meta, 500, 'Index metadata is missing');
      this.built = meta.built;
      this.aliases = JSON.parse(meta.aliases);
      this.stats = JSON.parse(meta.counts);
      this.rows = db
        .prepare('SELECT payload FROM documents')
        .all()
        .map((r) => JSON.parse(String(r.payload)));
    } finally {
      db.close();
    }
    this.byId = new Map(this.rows.map((r) => [r.id, r]));
    this.docs = this.rows.filter((r) => r.kind !== 'excerpt');
    for (const r of this.rows) {
      r.terms = normalize(r.text);
      r.heading = normalize(r.title);
      r.opinions = {};
      r.clusters = [];
    }
    this.clusterNames = new Map();
    if (groupsFile && existsSync(groupsFile)) {
      for (const line of readFileSync(groupsFile, 'utf8').trim().split(/\r?\n/).filter(Boolean)) {
        const membership = JSON.parse(line),
          r = this.byId.get(membership.content_id);
        if (
          !r ||
          r.revision !== membership.revision ||
          membership.annotation_source !== 'model' ||
          !['neither', 'incidental_reference'].includes(r.eligibility || '')
        )
          continue;
        this.clusterNames.set(membership.group, membership.title);
        r.clusters.push(membership.group);
      }
    }
    if (existsSync(opinionFile)) {
      for (const line of readFileSync(opinionFile, 'utf8').trim().split(/\r?\n/).filter(Boolean)) {
        const o = JSON.parse(line),
          r = this.byId.get(o.content_id);
        if (!r || o.revision !== r.revision || !r.brands.includes(o.brand) || o.annotation_source !== 'model')
          continue;
        if (o.opinion === 'unrelated') r.brands = r.brands.filter((b) => b !== o.brand);
        else r.opinions[o.brand] = o.opinion;
      }
    }
  }
  attachEvaluation(file: string) {
    if (!existsSync(file)) return null;
    const report = JSON.parse(readFileSync(file, 'utf8'));
    if (report.snapshot !== this.built || report.items !== this.docs.length) return null;
    const {
      referrals,
      method,
      model,
      created,
      sample_size,
      terms,
      baseline,
      current,
      moderation,
      queries,
      cutoff,
    } = report;
    check(
      method === 'blinded_model_proxy_v1' &&
        model === 'gpt-4.1' &&
        Array.isArray(referrals) &&
        referrals.length === report.referral_count &&
        new Set(referrals.map((r) => r.id)).size === referrals.length,
    );
    const categories = new Set([
      'abuse',
      'danger',
      'sexual_safety',
      'self_harm',
      'medical_claim',
      'deception',
      'unclear',
    ]);
    for (const referral of referrals) {
      const doc = this.byId.get(referral.id);
      check(
        doc &&
          doc.kind !== 'excerpt' &&
          doc.revision === referral.revision &&
          categories.has(referral.category),
        500,
        'Invalid audit referral',
      );
      doc.auditSignal = referral.category;
    }
    // Keep unresolved referrals on the same text. Exclude these from this round's metrics.
    for (const referral of report.earlier_referrals || []) {
      const doc = this.byId.get(referral.id);
      if (!doc || doc.kind === 'excerpt' || doc.auditSignal || doc.revision !== referral.revision)
        continue;
      check(categories.has(referral.category), 500, 'Invalid earlier referral');
      doc.auditSignal = referral.category;
      doc.earlierReferral = true;
    }
    for (const record of report.queue_only || []) {
      const doc = this.byId.get(record.id);
      check(
        doc && !doc.auditSignal && doc.kind !== 'excerpt' && doc.revision === record.revision,
        500,
        'Invalid comparison record',
      );
      doc.originalOnly = true;
    }
    for (const record of report.archived_replies || []) {
      const doc = this.byId.get(record.id);
      check(doc && doc.kind === 'reply' && doc.revision === record.revision, 500, 'Invalid archive reference');
      doc.archivedReply = true;
    }
    // Keep source identifiers and row-level model judgments out of the report.
    return {
      method,
      model,
      created,
      sample_size,
      terms,
      baseline,
      current,
      moderation,
      queries,
      cutoff,
      rankings: report.rankings,
      referrals: referrals.length,
    };
  }
  select(rows: Entry[], q: Query, maxPerThread?: number | 'balanced') {
    check(!q.order || ['balanced', 'diverse', 'relevance'].includes(q.order));
    maxPerThread ??= q.order === 'diverse' ? 1 : q.order === 'relevance' ? 12 : 'balanced';
    const keyword = normalize(q.q),
      brand = normalize(q.brand);
    const lookup = (s: string) => (Object.hasOwn(this.aliases, s) ? this.aliases[s] : '');
    const alias = lookup(brand),
      phrase = lookup(keyword);
    // Match whole words. A substring test returned 556 unrelated messages for وام (loan).
    const parts = tokens(keyword);
    const words = (parts.length ? parts : keyword ? [keyword] : []).map((text) => ({
      text,
      found: finder(text),
      brand: lookup(text),
    }));
    const inText = finder(keyword),
      brandInText = finder(brand);
    const filters = rows.filter(
      (r) =>
        (!q.archive || r.archivedReply) &&
        (!q.topic || r.topics.includes(q.topic)) &&
        (!q.kind || q.kind === r.kind) &&
        (!q.need || q.need === r.need) &&
        (!q.thread || r.thread === q.thread) &&
        (!q.cluster || r.clusters.includes(q.cluster)) &&
        (!q.opinion ||
          r.brands.some(
            (b) =>
              (!brand || (alias ? b === alias : normalize(b).includes(brand))) &&
              (r.opinions[b] || 'unknown') === q.opinion,
          )) &&
        (!brand ||
          (alias
            ? r.brands.includes(alias)
            : brandInText(r.terms) || r.brands.some((x) => normalize(x).includes(brand)))) &&
        ((phrase && r.brands.includes(phrase)) ||
          words.every(
            ({ text, found, brand }) =>
              found(r.terms) ||
              found(r.heading) ||
              r.topics.includes(text) ||
              r.brands.includes(brand) ||
              r.brands.some((b) => normalize(b) === text),
          )),
    );
    const pattern = patterns.get(q.topic);
    const score = (r: Entry) =>
      (keyword && inText(r.terms) ? 10 : 0) +
      (keyword && inText(r.heading) ? 4 : 0) +
      (pattern ? themeEvidence(r, q.topic, pattern) : Number(r.kind === 'topic'));
    const scored = filters.map((r) => ({ r, score: score(r) }));
    const sorted = scored
      .sort(
        (a, b) =>
          b.score - a.score || b.r.captured.localeCompare(a.r.captured) || a.r.id.localeCompare(b.r.id),
      )
      .map((x) => x.r);
    if (!pattern || q.thread || keyword) return sorted;
    // Keep repeated replies from one thread from dominating the first page.
    if (maxPerThread === 'balanced') {
      // When the remaining unique results have only incidental evidence, allow up to
      // three results per discussion before falling back to the remaining threads.
      const strong = scored.filter((x) => x.score >= 10).map((x) => x.r);
      const first = new Set<Entry>(),
        used = new Map<string, number>();
      for (const [pool, limit] of [
        [strong, 1],
        [strong, 2],
        [strong, 3],
        [sorted, 1],
      ] as const) {
        for (const row of pool) {
          if (first.size === 12) break;
          const n = used.get(row.thread) || 0;
          if (first.has(row) || n >= limit) continue;
          first.add(row);
          used.set(row.thread, n + 1);
        }
      }
      return [...first, ...sorted.filter((row) => !first.has(row))];
    }
    const threads = new Map<string, number>(),
      first: Entry[] = [],
      rest: Entry[] = [];
    for (const row of sorted) {
      const count = threads.get(row.thread) || 0;
      if (first.length >= 12 || count >= maxPerThread) rest.push(row);
      else {
        threads.set(row.thread, count + 1);
        first.push(row);
      }
    }
    return first.concat(rest);
  }
  summary(rows: Entry[]) {
    return {
      total: rows.length,
      threads: new Set(rows.map((r) => r.thread)).size,
      topics: count(rows.flatMap((r) => r.topics)),
      needs: count(rows.map((r) => r.need)),
      brands: count(rows.flatMap((r) => r.brands)),
      opinions: count(rows.flatMap((r) => r.brands.map((b) => r.opinions[b] || 'unknown'))),
      groups: count(rows.map((r) => r.thread))
        .slice(0, 6)
        .map(([id, n]) => ({ id, n, title: rows.find((r) => r.thread === id)!.title })),
    };
  }
  page(rows: Entry[], q: Query, withReview = true) {
    const page = Math.max(1, Math.min(Math.ceil(rows.length / 12), parseInt(q.page) || 1));
    const clusters = count(rows.flatMap((r) => r.clusters)).map(([id, n]) => ({
      id,
      n,
      title: this.clusterNames.get(id),
    }));
    const summary = this.summary(rows);
    if (q.brand) {
      const brand = normalize(q.brand);
      const canonical = Object.hasOwn(this.aliases, brand) ? this.aliases[brand] : null;
      summary.opinions = count(
        rows.flatMap((r) =>
          r.brands
            .filter((b) => (canonical ? b === canonical : normalize(b).includes(brand)))
            .map((b) => r.opinions[b] || 'unknown'),
        ),
      );
    }
    return {
      ...summary,
      clusters,
      page,
      items: rows.slice((page - 1) * 12, page * 12).map(({ terms, heading, ...row }) => {
        if (withReview) return row;
        const {
          id,
          thread,
          kind,
          title,
          text,
          url,
          captured,
          sourcePage,
          topics,
          brands,
          need,
          opinions,
          topicLabels,
          eligibility,
        } = row;
        return {
          id,
          thread,
          kind,
          title,
          text,
          url,
          captured,
          sourcePage,
          topics,
          brands,
          need,
          opinions,
          topicLabels,
          eligibility,
          clusters: row.clusters,
          archivedReply: row.archivedReply,
          matches: [],
          prior: [],
        };
      }),
    };
  }
}

type Suitability = { id: number; decision: 'suitable' | 'unsuitable'; actor: string; notes: string; at: string };
type SuitabilityBody = {
  id: string;
  candidate: string;
  previous: number;
  decision: string;
  notes: string;
  topic?: string;
  brand?: string;
  q?: string;
};

// Context only. No user identifiers, message text, URLs, activation or targeting decisions.
export class Advertising {
  private readonly db: DatabaseSync;
  private readonly keys = new Map<string, string>();
  private readonly latest = new Map<string, Suitability>();
  constructor(
    private readonly index: ContentIndex,
    dbFile: string,
  ) {
    this.db = new DatabaseSync(dbFile);
    this.db.exec(
      'PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS suitability(id INTEGER PRIMARY KEY, doc TEXT NOT NULL, candidate TEXT NOT NULL, subject TEXT NOT NULL, actor TEXT NOT NULL, decision TEXT NOT NULL, notes TEXT NOT NULL, at TEXT NOT NULL);',
    );
    for (const r of this.db.prepare('SELECT * FROM suitability ORDER BY id').all() as (Suitability & {
      candidate: string;
      subject: string;
    })[]) {
      const { id, decision, actor, notes, at } = r;
      this.latest.set(r.candidate + r.subject, { id, decision, actor, notes, at });
    }
  }
  /** Identifies one text revision, so an edited message needs a new decision. */
  candidate(r: Entry) {
    if (!this.keys.has(r.id)) this.keys.set(r.id, hash([r.id, r.revision]));
    return this.keys.get(r.id)!;
  }
  /** What the advertiser asked for. A message that suits baby food need not suit a loan. */
  private subject(q: Query) {
    const named = (s?: string) => {
      const key = normalize(s);
      return Object.hasOwn(this.index.aliases, key) ? this.index.aliases[key] : key;
    };
    const subject = { topic: q.topic || '', brand: named(q.brand), keyword: named(q.q) };
    return Object.values(subject).some(Boolean) ? subject : null;
  }
  private decision(r: Entry, subject: ReturnType<Advertising['subject']>) {
    return subject ? this.latest.get(this.candidate(r) + JSON.stringify(subject)) : undefined;
  }
  private eligible(r: Entry, q: Query) {
    return (
      (r.topics.length || r.brands.length || q.q?.trim() || q.brand?.trim()) &&
      !r.archivedReply &&
      !r.flagged &&
      (!r.eligibility || ['neither', 'incidental_reference'].includes(r.eligibility)) &&
      r.risk !== 'high' &&
      r.risk !== 'medium'
    );
  }
  candidates(q: Query) {
    check(!q.screen || ['assessed', 'unassessed'].includes(q.screen));
    check(!q.suitability || ['pending', 'suitable', 'unsuitable'].includes(q.suitability));
    const subject = this.subject(q);
    check(!q.suitability || subject);
    const status = (r: Entry) => this.decision(r, subject)?.decision || 'pending';
    const screened = (r: Entry) => !q.screen || Boolean(r.eligibility) === (q.screen === 'assessed');
    const decided = (r: Entry) => !q.suitability || status(r) === q.suitability;
    const all = this.index.select(
      this.index.docs.filter((r) => this.eligible(r, q)),
      q,
    );
    // Each group of counts reflects the other filter, so a count always equals its list.
    const byScreen = all.filter(decided),
      byDecision = all.filter(screened);
    const assessed = byScreen.filter((r) => r.eligibility).length;
    const tally = (s: string) => byDecision.filter((r) => status(r) === s).length;
    return {
      subject,
      // Rank again after filtering. The first page balances discussions within the visible set.
      rows:
        q.screen || q.suitability
          ? this.index.select(
              all.filter((r) => screened(r) && decided(r)),
              q,
            )
          : all,
      screening: { all: byScreen.length, assessed, unassessed: byScreen.length - assessed },
      suitability: subject && {
        all: byDecision.length,
        pending: tally('pending'),
        suitable: tally('suitable'),
        unsuitable: tally('unsuitable'),
      },
    };
  }
  select(q: Query) {
    return this.candidates(q).rows;
  }
  list(q: Query, withNotes = false) {
    const { rows, ...rest } = this.candidates(q);
    const page = this.index.page(rows, q, false);
    return {
      ...page,
      ...rest,
      items: page.items.map((item) => {
        const row = this.index.byId.get(item.id)!;
        const found = this.decision(row, rest.subject);
        const { id, decision, at } = found || {};
        return {
          ...item,
          candidate: this.candidate(row),
          suitability: found ? (withNotes ? found : { id, decision, at }) : null,
        };
      }),
    };
  }
  decide(body: SuitabilityBody, actor: string) {
    const fields = [body.topic ?? '', body.brand ?? '', body.q ?? ''];
    check(fields.every((s) => typeof s === 'string' && s.length <= 120));
    const [topic, brand, q] = fields;
    const subject = this.subject({ topic, brand, q });
    check(
      subject &&
        (body.decision === 'suitable' || body.decision === 'unsuitable') &&
        typeof body.notes === 'string' &&
        body.notes.length <= 500,
    );
    const row = this.index.byId.get(body.id);
    // The message must still be an eligible match for this subject.
    check(
      row &&
        row.kind !== 'excerpt' &&
        this.candidate(row) === body.candidate &&
        this.eligible(row, { topic, brand, q }) &&
        this.index.select([row], { topic, brand, q }).length &&
        (this.decision(row, subject)?.id || 0) === body.previous,
      409,
      'stale',
    );
    const key = JSON.stringify(subject),
      notes = body.notes.trim(),
      at = new Date().toISOString();
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO suitability(doc,candidate,subject,actor,decision,notes,at) VALUES(?,?,?,?,?,?,?)')
      .run(row.id, body.candidate, key, actor, body.decision, notes, at);
    const saved: Suitability = { id: Number(lastInsertRowid), decision: body.decision, actor, notes, at };
    this.latest.set(body.candidate + key, saved);
    return saved;
  }
  export(q: Query) {
    const { rows, subject } = this.candidates(q);
    check(subject);
    return {
      schema: 'context-candidates/v2',
      status: 'review_only',
      deliveryEnabled: false,
      sourceSnapshot: this.index.built,
      subject,
      count: rows.length,
      items: rows.map((r) => {
        const suitability = this.decision(r, subject)?.decision || 'pending';
        return {
          candidate: this.candidate(r),
          context: r.topics,
          brandMentions: r.brands,
          purpose: r.need,
          eligibility: r.eligibility ? 'model_screened' : 'unassessed',
          suitability,
          requiresApproval: suitability !== 'suitable',
        };
      }),
    };
  }
}

export class Moderation {
  private readonly index: ContentIndex;
  private readonly db: DatabaseSync;
  private queue: Entry[] = [];
  readonly categories: string[];
  constructor(index: ContentIndex, dbFile: string, seedFile: string, additionalFile: string) {
    this.index = index;
    this.db = new DatabaseSync(dbFile);
    this.db.exec(
      'PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS terms(id INTEGER PRIMARY KEY AUTOINCREMENT,term TEXT NOT NULL,normalized TEXT NOT NULL,category TEXT NOT NULL,severity TEXT NOT NULL,UNIQUE(normalized,category)); CREATE TABLE IF NOT EXISTS changes(id INTEGER PRIMARY KEY, actor TEXT,action TEXT,record TEXT,at TEXT); CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY,doc TEXT NOT NULL,revision TEXT NOT NULL,actor TEXT NOT NULL,decision TEXT NOT NULL,notes TEXT,assessment TEXT,at TEXT); CREATE INDEX IF NOT EXISTS feedback_doc ON feedback(doc,revision,id);',
    );
    const seeds: Seed[] = [seedFile, additionalFile]
      .filter(Boolean)
      .map((file) => JSON.parse(readFileSync(file, 'utf8')).categories);
    this.categories = [...new Set([...seeds.flatMap((seed) => Object.keys(seed)), 'custom'])];
    const current = Number(this.db.prepare('PRAGMA user_version').get()?.user_version);
    if (current < seeds.length) {
      this.db.exec('BEGIN IMMEDIATE');
      const insert = this.db.prepare(
        'INSERT OR IGNORE INTO terms(term,normalized,category,severity) VALUES(?,?,?,?)',
      );
      for (const [category, obj] of seeds.slice(current).flatMap((seed) => Object.entries(seed))) {
        for (const term of obj.terms) insert.run(term, normalize(term), category, obj.severity);
      }
      this.db.exec('PRAGMA user_version=' + seeds.length + '; COMMIT');
    }
    this.scan();
  }
  keywords() {
    return this.db.prepare('SELECT * FROM terms ORDER BY id DESC').all() as Keyword[];
  }
  scan() {
    const terms = this.keywords();
    const matches = new Map<string, Keyword[]>();
    for (const t of terms) {
      if (!matches.has(t.normalized)) matches.set(t.normalized, []);
      matches.get(t.normalized)!.push(t);
    }
    // Match terms independently, including a shorter term inside a matched phrase.
    const rules = [...matches].map(([term, items]) => {
      const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp('(?<![\\p{L}\\p{N}])' + literal + '(?![\\p{L}\\p{N}])', 'u');
      return { term, items, rx };
    });
    const history = new Map(
      (
        this.db.prepare('SELECT id,doc,revision,decision,at FROM feedback ORDER BY id').all() as {
          id: number;
          doc: string;
          revision: string;
          decision: string;
          at: string;
        }[]
      ).map((x) => [x.doc + '|' + x.revision, x]),
    );
    this.queue = [];
    for (const r of this.index.rows) {
      const found: Keyword[] = [];
      for (const rule of rules) {
        if (r.terms.includes(rule.term) && rule.rx.test(r.terms)) found.push(...rule.items);
      }
      r.matches = found.map(({ term, category, severity }) => ({ term, category, severity }));
      const uncertain =
        r.assessment === 'insufficient_context' ||
        r.prior.includes('insufficient_context') ||
        r.risk === 'uncertain' ||
        r.eligibility === 'uncertain';
      // The second pass covered only items originally referred by the review policy.
      r.flagged = !!(
        r.flag ||
        r.auditSignal ||
        found.length ||
        r.concerns.length ||
        uncertain ||
        r.assessment ||
        ['high', 'medium'].includes(r.risk || '')
      );
      r.feedback = null;
      delete r.reviewHash;
      delete r.reason;
      delete r.priority;
      if (!r.flagged) continue;
      r.priority =
        r.risk === 'high' ||
        (r.auditSignal && ['danger', 'self_harm', 'sexual_safety'].includes(r.auditSignal)) ||
        found.some((t) => t.severity === 'high') ||
        r.concerns.includes('child_sexual_safety_review')
          ? 'high'
          : r.auditSignal ||
              r.concerns.length ||
              r.flag?.context === 'yes' ||
              r.risk === 'medium' ||
              found.some((t) => t.severity === 'medium')
            ? 'medium'
            : 'low';
      r.reason =
        r.flag?.context === 'no'
          ? 'notRelevant'
          : r.flag?.context === 'yes'
            ? 'relevant'
            : r.flag || r.assessment === 'insufficient_context'
              ? 'unclear'
              : r.assessment && r.prior.length && !r.prior.includes(r.assessment)
                ? 'conflict'
                : r.concerns.length ||
                    r.risk === 'high' ||
                    r.risk === 'medium' ||
                    r.assessment === 'self_harm_discussion'
                  ? 'concern'
                  : uncertain
                    ? 'unclear'
                    : ordinary.has(r.assessment || '')
                      ? 'ordinary'
                      : found.length
                        ? 'keyword'
                        : 'unclear';
      if (r.auditSignal) r.reason = r.earlierReferral ? 'priorAudit' : 'audit';
      r.reviewHash = hash([
        r.revision,
        r.matches,
        r.flag,
        r.assessment,
        r.prior,
        r.concerns,
        r.priority,
        r.earlierReferral ? 'audit' : r.reason,
        r.risk,
        r.eligibility,
        ...(r.auditSignal ? [r.auditSignal] : []),
      ]);
      const prev = history.get(r.id + '|' + r.reviewHash);
      r.feedback = prev ? { id: prev.id, decision: prev.decision, at: prev.at } : null;
      this.queue.push(r);
    }
    const score = (r: Entry) =>
      ({ high: 3, medium: 2, low: 1 })[r.priority || 'low'] * 10 +
      (r.matches.length ? 3 : 0) +
      (r.assessment ? 2 : 0);
    this.queue.sort((a, b) => score(b) - score(a) || b.captured.localeCompare(a.captured));
    return this.summary();
  }
  summary() {
    const pending = this.queue.filter((r) => !r.feedback);
    return {
      total: this.queue.length,
      pending: pending.length,
      high: pending.filter((r) => r.priority === 'high').length,
      reviewed: this.queue.length - pending.length,
      terms: this.keywords().length,
      matched: this.index.docs.filter((r) => r.matches.length).length,
    };
  }
  outcomes() {
    // Latest feedback for the current text and assessment revision only.
    const reviewed = this.queue.filter((r) => r.feedback);
    return {
      agreements: reviewed.filter((r) => r.feedback?.decision === 'approve').length,
      disagreements: reviewed.filter((r) => r.feedback?.decision === 'reject').length,
      byReason: count(reviewed.map((r) => r.reason!)).map(([reason, total]) => ({
        reason,
        total,
        disagreed: reviewed.filter((r) => r.reason === reason && r.feedback?.decision === 'reject').length,
      })),
    };
  }
  select(q: Query) {
    check(!q.status || ['pending', 'reviewed', 'all'].includes(q.status));
    const rows = this.queue.filter(
      (r) =>
        (!q.status || q.status === 'all' || (q.status === 'pending' ? !r.feedback : !!r.feedback)) &&
        (!q.priority || r.priority === q.priority) &&
        (!q.comparison || (q.comparison === 'original' && r.originalOnly)) &&
        (!q.reason || r.reason === q.reason) &&
        (!q.term ||
          r.matches.some((t) => normalize(t.term) === normalize(q.term)) ||
          normalize(r.flag?.term) === normalize(q.term)),
    );
    if (!q.q && !q.topic && !q.kind && !q.cluster && !q.thread && !q.brand) return rows;
    const hits = new Set(this.index.select(rows, q).map((r) => r.id));
    return rows.filter((r) => hits.has(r.id));
  }
  edit(body: TermEdit, actor: string) {
    const { action, id } = body,
      term = String(body.term || '').trim();
    check(['add', 'edit', 'remove'].includes(action));
    const old = action === 'add' ? null : this.keywords().find((t) => t.id === id);
    check(
      action === 'add' ||
        (old &&
          old.term === body.previous &&
          old.severity === body.oldSeverity &&
          old.category === body.oldCategory),
      409,
      'stale',
    );
    if (action !== 'remove') {
      check(
        typeof body.term === 'string' &&
          term.length <= 70 &&
          normalize(term).length >= 2 &&
          /[\p{L}\p{N}]/u.test(term) &&
          this.categories.includes(body.category) &&
          ['high', 'medium', 'low'].includes(body.severity),
      );
      check(
        !this.keywords().some(
          (t) => t.normalized === normalize(term) && t.category === body.category && t.id !== id,
        ),
        409,
        'duplicate',
      );
    }
    this.db.exec('BEGIN IMMEDIATE');
    try {
      if (action === 'remove') this.db.prepare('DELETE FROM terms WHERE id=?').run(id);
      else if (action === 'edit')
        this.db
          .prepare('UPDATE terms SET term=?,normalized=?,category=?,severity=? WHERE id=?')
          .run(term, normalize(term), body.category, body.severity, id);
      else
        this.db
          .prepare('INSERT INTO terms(term,normalized,category,severity) VALUES(?,?,?,?)')
          .run(term, normalize(term), body.category, body.severity);
      this.db
        .prepare('INSERT INTO changes(actor,action,record,at) VALUES (?,?,?,?)')
        .run(
          actor,
          action,
          JSON.stringify({ old, term, category: body.category, severity: body.severity }),
          new Date().toISOString(),
        );
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    return this.scan();
  }
  decide(body: Decision, actor: string) {
    const r = this.index.byId.get(body.id);
    check(
      r?.flagged && r.reviewHash === body.revision && (r.feedback?.id || 0) === body.previous,
      409,
      'stale',
    );
    check(
      ['approve', 'reject'].includes(body.decision) &&
        typeof body.notes === 'string' &&
        body.notes.length <= 500,
    );
    const at = new Date().toISOString();
    const result = this.db
      .prepare('INSERT INTO feedback(doc,revision,actor,decision,notes,assessment,at) VALUES(?,?,?,?,?,?,?)')
      .run(
        r.id,
        r.reviewHash,
        actor,
        body.decision,
        body.notes.trim(),
        JSON.stringify({
          reason: r.reason,
          matches: r.matches,
          flag: r.flag,
          prior: r.prior,
          assessment: r.assessment,
          auditSignal: r.auditSignal,
          priority: r.priority,
        }),
        at,
      );
    r.feedback = { id: Number(result.lastInsertRowid), decision: body.decision, at };
    return this.summary();
  }
  history(id: string) {
    return this.db
      .prepare('SELECT actor,decision,notes,at,revision FROM feedback WHERE doc=? ORDER BY id DESC LIMIT 50')
      .all(id);
  }
}
