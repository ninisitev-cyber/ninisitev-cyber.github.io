import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Samples, exportSamples } from '../dist/assets/samples.js';

const overview = JSON.parse(readFileSync('dist/data/desk-overview.json', 'utf8'));
test('public counts reconcile with the crawl, rechecks and private archive coverage', () => {
  const crawl = JSON.parse(readFileSync('dist/data/crawl-review.json', 'utf8'));
  const { statuses, discovered, inScope, skippedInScope, failureAudit: audit } = crawl;
  assert.equal(Object.values(statuses).reduce((a,b) => a+b, 0), discovered);
  assert.equal(discovered - statuses.skipped + skippedInScope, inScope);
  assert.equal(audit.reviewed, statuses.failed);
  assert.equal(Object.values(audit.outcomes).reduce((a,b) => a+b, 0), audit.reviewed);
  assert.equal(Object.values(audit.evidence).reduce((a,b) => a+b, 0), audit.total);
  assert.ok(audit.indexedReplies <= audit.archivedReplyLinks && audit.archivedReplyLinks <= audit.failedReplyLinks);
  assert.equal(overview.archivedReplies, audit.indexedReplies);
  assert.equal(overview.crawl.failed, statuses.failed);
  assert.equal(overview.crawl.pages, crawl.successfulPages);
  assert.equal(overview.crawl.audited, crawl.browserAudits.completed);
  assert.equal(overview.stats.messages, overview.summary.total);
  assert.doesNotMatch(JSON.stringify([overview,crawl]), /"login"|"text"|"notes"|"feedback"|https?:\/\//);
});
const all = (samples, route) => [1, 2].flatMap((page) => samples.request(route + '?page=' + page).items);

test('the Pages entry uses examples and the local login entry stays separate', () => {
  assert.match(readFileSync('dist/index.html', 'utf8'), /<html data-samples /);
  assert.doesNotMatch(readFileSync('dist/desk.html', 'utf8'), /data-samples/);
  assert.equal(overview.actor, null);
  assert.deepEqual(overview.urgent, []);
});

test('each section starts with 20 items, unique messages and working overview links', () => {
  const demo = new Samples();
  const state = demo.request('overview');
  assert.deepEqual(state.sizes, { content: 20, ads: 20, review: 20, keywords: 20, quality: 20 });
  const rows = ['content', 'ads', 'review'].flatMap((route) => {
    const a = demo.request(route);
    assert.equal(a.total, 20);
    assert.equal(a.items.length, 12);
    assert.equal(demo.request(route + '?page=2').items.length, 8);
    return all(demo, route);
  });
  assert.equal(new Set(rows.map((r) => r.id)).size, 60);
  assert.equal(new Set(rows.map((r) => r.text)).size, 60);
  for (const row of rows) {
    assert.doesNotMatch(row.text, /https?:|@|\d{6}/);
    assert.equal(row.url, undefined);
    assert.equal(row.assessment, undefined);
  }
  for (const key of ['brand', 'topic', 'need']) {
    for (const [name] of overview.summary[key + 's']) {
      assert.ok(demo.request('content?' + new URLSearchParams({ [key]: name })).total, name);
    }
  }
  for (const check of state.checks) {
    const hits = demo.request('review?status=all&id=' + check.id).items;
    assert.ok(hits.some((r) => r.id === check.id && r.explanation.every(Boolean)));
  }
});

test('search, filters, discussion navigation and export cover both pages', () => {
  const demo = new Samples();
  assert.equal(demo.request('content?q=samsung').total, 2);
  assert.equal(demo.request('content?brand=سامسونگ&opinion=positive').total, 1);
  assert.equal(demo.request('content?thread=T-8').total, 2);
  assert.equal(demo.request('content?topic=education&kind=reply').total, 3);
  assert.equal(demo.request('content?q=ديجي+كالا').total, 4);
  assert.equal(demo.request('ads?screen=unassessed').total, 10);
  const out = exportSamples({});
  assert.equal(out.count, 20);
  assert.equal(out.items.length, 20);
  assert.ok(out.synthetic && !out.deliveryEnabled && out.items.every((r) => r.requiresApproval));
  assert.doesNotMatch(JSON.stringify(out), /"(url|text|title|notes|actor)"/);
  assert.equal(exportSamples({ screen: 'assessed', brand: 'xiaomi', page: '2' }).count, 2);
});

test('suitability belongs to one subject and reaches the export', () => {
  const demo = new Samples();
  const view = (q) => demo.request('ads?' + new URLSearchParams(q));
  const row = view({ topic: 'education' }).items[0];
  const vote = { id: row.id, candidate: row.candidate, previous: 0, decision: 'suitable', topic: 'education' };
  assert.throws(() => demo.request('suitability', { ...vote, topic: '' }), /invalid/);
  demo.request('suitability', vote);
  assert.throws(() => demo.request('suitability', vote), /stale/);
  assert.equal(view({ topic: 'education', suitability: 'suitable' }).total, 1);
  assert.equal(view({ brand: row.brands[0] }).suitability.suitable, 0);
  const out = demo.export({ topic: 'education' });
  assert.deepEqual(
    out.items.filter((r) => !r.requiresApproval).map((r) => [r.candidate, r.suitability]),
    [[row.id, 'suitable']],
  );
  assert.ok(!out.deliveryEnabled && out.subject.topic === 'education');
});

test('keyword matches include harmless cases and miss some cases that need review', () => {
  const demo = new Samples();
  const cases = demo.request('overview').checks;
  assert.equal(cases.filter((r) => r.matched && r.reason === 'ordinary').length, 6);
  assert.equal(cases.filter((r) => !r.matched && r.reason === 'concern').length, 2);
  for (const { term } of demo.request('keywords').items) {
    assert.ok(demo.request('review?term=' + encodeURIComponent(term)).total, term);
  }
  assert.equal(demo.request('review?term=قرعه+کشی').total, 1);
});

test('edits rescan cases and invalidate feedback only for changed assessments', () => {
  const demo = new Samples();
  const row = demo.request('review?id=R-17').items.find((r) => r.id === 'R-17');
  const decision = { id: row.id, revision: row.reviewHash, previous: 0, decision: 'reject', notes: 'test' };
  demo.request('decision', decision);
  assert.throws(() => demo.request('decision', decision), /stale/);
  assert.equal(demo.request('review?status=reviewed').outcomes.disagreements, 1);
  assert.equal(demo.request('scan').pending, 19);
  const word = { action: 'add', term: 'شکلک', severity: 'medium', category: 'custom' };
  demo.request('keywords', word);
  assert.throws(() => demo.request('keywords', word), /duplicate/);
  assert.equal(demo.request('overview').checks[16].matched, true);
  assert.equal(demo.request('scan').pending, 20);
  assert.equal(demo.request('history?id=R-17')[0].notes, 'test');
  const change = (action, term) => {
    const old = demo.request('keywords').items.at(-1);
    demo.request('keywords', {
      ...word,
      id: old.id,
      action,
      term,
      previous: old.term,
      oldCategory: old.category,
      oldSeverity: old.severity,
    });
  };
  change('edit', 'پارک');
  assert.equal(demo.request('review?term=پارک').total, 1);
  change('remove');
  assert.equal(demo.request('keywords').items.length, 20);
  assert.equal(new Samples().request('history?id=R-17').length, 0);
});
