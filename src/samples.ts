import { cases, discussions, initialKeywords, type Keyword, type Priority } from './sample-data.js';

type Params = Record<string, string>;
type Feedback = { id: number; decision: string; revision: string; notes: string; actor: string; at: string };
type Row = {
  id: string;
  thread: string;
  kind: string;
  title: string;
  text: string;
  topics: string[];
  need: string;
  brands: string[];
  opinions: Record<string, string>;
  eligibility: string | null;
  matches: Keyword[];
  placement?: [string, string];
  explanation?: [string, string];
  priority?: Priority;
  reason?: string;
  reviewHash?: string;
  feedback?: Feedback;
};

function normalize(text = '') {
  return text
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[\u064b-\u065fـ]/gu, '')
    .replace(/[\s\u200c]+/gu, ' ')
    .trim();
}
function words(text: string) {
  return normalize(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
function count(keys: string[]) {
  const unique = new Map<string, number>();
  for (const key of keys) unique.set(key, (unique.get(key) || 0) + 1);
  return [...unique].sort((a, b) => b[1] - a[1]);
}
function messages(ads: boolean): Row[] {
  return discussions.flatMap(({ title, topics, brand, messages, opportunities, placement }, i) =>
    (ads ? opportunities : messages).map(([text, need, opinion], j) => ({
      id: (ads ? 'AD-' : 'C-') + (i * 2 + j + 1),
      thread: 'T-' + (i + 1),
      kind: j ? 'reply' : 'topic',
      title,
      topics,
      text,
      need,
      brands: [brand],
      opinions: { [brand]: opinion },
      matches: [],
      placement: ads ? placement : undefined,
      eligibility: ads && !j ? 'neither' : null,
    })),
  );
}
const content = messages(false),
  ads = messages(true);
const priorities: Priority[] = ['high', 'medium', 'low'];
const categories = [...new Set([...initialKeywords.map((k) => k.category), 'custom'])];
const aliases: Params = {
  samsung: 'سامسونگ',
  xiaomi: 'شیائومی',
  iphone: 'آیفون',
  snapp: 'اسنپ',
  digikala: 'دیجی کالا',
  cerita: 'سریتا',
  lafarrerr: 'لافارر',
};
function lookup(text: string) {
  const key = normalize(text);
  return Object.hasOwn(aliases, key) ? aliases[key] : key;
}

function select(rows: Row[], q: Params) {
  const tokens = lookup(q.q).split(' '),
    brand = lookup(q.brand);
  return rows.filter((r) => {
    const text = normalize([r.title, r.text, ...r.topics].join(' '));
    return (
      tokens.every((word) => text.includes(word)) &&
      (!q.brand || r.brands.some((b) => normalize(b).includes(brand))) &&
      (!q.topic || r.topics.includes(q.topic)) &&
      (!q.need || r.need === q.need) &&
      (!q.opinion || Object.values(r.opinions).includes(q.opinion)) &&
      (!q.kind || r.kind === q.kind) &&
      (!q.thread || r.thread === q.thread) &&
      (!q.priority || r.priority === q.priority) &&
      (!q.reason || r.reason === q.reason) &&
      (!q.term || r.matches.some((m) => normalize(m.term) === normalize(q.term))) &&
      (!q.status || q.status === 'all' || (q.status === 'reviewed') === Boolean(r.feedback))
    );
  });
}
function candidates(q: Params) {
  const all = select(ads, q);
  const assessed = all.filter((r) => r.eligibility).length;
  return {
    rows: all.filter((r) => !q.screen || Boolean(r.eligibility) === (q.screen === 'assessed')),
    screening: { all: all.length, assessed, unassessed: all.length - assessed },
  };
}
function summarize(rows: Row[]) {
  return {
    topics: count(rows.flatMap((r) => r.topics)),
    needs: count(rows.map((r) => r.need)),
    brands: count(rows.flatMap((r) => r.brands)),
    opinions: count(rows.flatMap((r) => Object.values(r.opinions))),
  };
}
function paginate(rows: Row[], q: Params) {
  const groups = count(rows.map((r) => r.thread)).map(([id, n]) => ({
    id,
    n,
    title: rows.find((r) => r.thread === id)!.title,
  }));
  const index = rows.findIndex((r) => r.id === q.id);
  const page =
    index >= 0
      ? Math.floor(index / 12) + 1
      : Math.max(1, Math.min(Math.ceil(rows.length / 12), Math.trunc(+q.page) || 1));
  return {
    ...summarize(rows),
    groups: groups.slice(0, 6),
    threads: groups.length,
    total: rows.length,
    page,
    items: rows
      .slice((page - 1) * 12, page * 12)
      .map((r) => ({ ...r, prior: [], clusters: [], topicLabels: [] })),
    clusters: [],
  };
}

export function exportSamples(q: Params) {
  const items = candidates(q).rows.map((r) => ({
    candidate: r.id,
    context: r.topics,
    brandMentions: r.brands,
    purpose: r.need,
    eligibility: r.eligibility ? 'sample_screened' : 'unassessed',
    requiresApproval: true,
  }));
  return {
    schema: 'context-candidates/demo-v1',
    synthetic: true,
    status: 'review_only',
    deliveryEnabled: false,
    count: items.length,
    items,
  };
}

// This workspace lives only in the current document. It has no credentials, persistence or network calls.
export class Samples {
  private keywords = [...initialKeywords];
  private nextId = initialKeywords.length + 1;
  private history = new Map<string, Feedback[]>();
  private queue(): Row[] {
    return cases.map(([title, text, topic, reason, en, fa], i) => {
      const id = 'R-' + (i + 1);
      const full = ' ' + words(text) + ' ';
      const matches = this.keywords.filter((k) => full.includes(' ' + words(k.term) + ' '));
      const reviewHash = JSON.stringify(matches);
      const priority =
        priorities.find((p) => matches.some((m) => m.severity === p)) ||
        (reason === 'ordinary' ? 'low' : 'medium');
      return {
        id,
        title,
        thread: id,
        text,
        topics: [topic],
        need: 'discussion',
        kind: i % 2 ? 'reply' : 'topic',
        brands: [],
        opinions: {},
        eligibility: null,
        reason,
        priority,
        matches,
        reviewHash,
        explanation: [en, fa],
        feedback: this.history.get(id)?.find((f) => f.revision === reviewHash),
      };
    });
  }
  private edit(b: Record<string, any>) {
    const old = this.keywords.find((k) => k.id === b.id);
    if (
      b.action !== 'add' &&
      (!old || old.term !== b.previous || old.severity !== b.oldSeverity || old.category !== b.oldCategory)
    )
      throw Error('stale');
    if (b.action === 'remove') {
      this.keywords = this.keywords.filter((k) => k !== old);
      return;
    }
    const term = String(b.term || '').trim();
    if (
      !['add', 'edit'].includes(b.action) ||
      words(term).length < 2 ||
      term.length > 70 ||
      !categories.includes(b.category) ||
      !priorities.includes(b.severity)
    )
      throw Error('invalid');
    if (this.keywords.some((k) => k !== old && words(k.term) === words(term) && k.category === b.category))
      throw Error('duplicate');
    const updated = { id: old?.id ?? this.nextId++, term, category: b.category, severity: b.severity };
    if (old) this.keywords = this.keywords.map((k) => (k === old ? updated : k));
    else this.keywords.push(updated);
  }
  request(path: string, body?: Record<string, any>) {
    const [route, query] = path.split('?');
    const q = Object.fromEntries(new URLSearchParams(query));
    if (route === 'content') return paginate(select(content, q), q);
    if (route === 'ads') {
      const { rows, screening } = candidates(q);
      return { ...paginate(rows, q), screening };
    }
    if (route === 'keywords' && body) this.edit(body);
    const queue = this.queue();
    const reviewed = queue.filter((r) => r.feedback);
    const summary = {
      total: queue.length,
      reviewed: reviewed.length,
      pending: queue.length - reviewed.length,
      terms: this.keywords.length,
      matched: queue.filter((r) => r.matches.length).length,
    };
    switch (route) {
      case 'overview':
        return {
          summary: summarize(content),
          moderation: summary,
          sizes: {
            content: content.length,
            ads: ads.length,
            review: summary.pending,
            keywords: summary.terms,
            quality: queue.length,
          },
          checks: queue.map(({ id, title, matches, reason, feedback }) => ({
            id,
            title,
            matched: !!matches.length,
            reason,
            decision: feedback?.decision,
          })),
        };
      case 'scan':
        return summary;
      case 'keywords':
        return { items: this.keywords, categories, summary };
      case 'review': {
        const disagreements = reviewed.filter((r) => r.feedback!.decision === 'reject');
        const byReason = count(reviewed.map((r) => r.reason!)).map(([reason, total]) => ({
          reason,
          total,
          disagreed: disagreements.filter((r) => r.reason === reason).length,
        }));
        return {
          ...paginate(select(queue, q), q),
          outcomes: {
            byReason,
            agreements: reviewed.length - disagreements.length,
            disagreements: disagreements.length,
          },
        };
      }
      case 'history':
        return this.history.get(q.id) || [];
      case 'decision': {
        const row = queue.find((r) => r.id === body?.id);
        if (!row || !body || !['approve', 'reject'].includes(body.decision)) throw Error('invalid');
        if (body.revision !== row.reviewHash || body.previous !== (row.feedback?.id || 0))
          throw Error('stale');
        const records = this.history.get(row.id) || [];
        this.history.set(row.id, [
          {
            id: records.length + 1,
            decision: body.decision,
            notes: body.notes,
            revision: body.revision,
            at: new Date().toISOString(),
            actor: 'Demo',
          },
          ...records,
        ]);
        return {};
      }
      default:
        throw Error('invalid');
    }
  }
}
