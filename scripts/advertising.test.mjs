// Exercises the private service classes on a small invented index. No forum text is used.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Advertising, ContentIndex } from '../dist/server/intelligence.js';

const doc = (id, text, extra = {}) => ({
  id, thread: id, kind: 'reply', revision: 'r1', title: '', text, url: '', captured: '2026-12-01',
  sourcePage: 1, topics: [], brands: [], need: 'discussion', topicLabels: [], prior: [],
  assessment: null, eligibility: null, concerns: [], risk: null, ...extra,
});
function workspace(t, docs) {
  const dir = mkdtempSync(path.join(tmpdir(), 'ads-'));
  const file = path.join(dir, 'index.sqlite');
  const db = new DatabaseSync(file);
  db.exec('CREATE TABLE documents(id, payload); CREATE TABLE metadata(built, counts, aliases)');
  db.prepare('INSERT INTO metadata VALUES(?,?,?)').run('2026-12-01', '{}', JSON.stringify({ samsung: 'سامسونگ' }));
  for (const d of docs) db.prepare('INSERT INTO documents VALUES(?,?)').run(d.id, JSON.stringify(d));
  db.close();
  const opened = [];
  const open = () => {
    const ads = new Advertising(new ContentIndex(file, '', ''), path.join(dir, 'state.sqlite'));
    opened.push(ads);
    return ads;
  };
  t.after(() => {
    for (const ads of opened) ads.db.close();
    rmSync(dir, { recursive: true });
  });
  return open;
}
const docs = [
  doc('loan', 'برای خونه وام گرفتم', { topics: ['finance', 'home'] }),
  doc('durable', 'این کفش دوام داره', { topics: ['shopping'] }),
  doc('risky', 'وام فوری بدون ضامن', { topics: ['finance'], risk: 'high' }),
  doc('phone', 'گوشی سامسونگ خریدم', { topics: ['technology'], brands: ['سامسونگ'], eligibility: 'neither' }),
];
const vote = (ads, id, q, decision = 'suitable', previous = 0) =>
  ads.decide({ id, ...q, candidate: ads.candidate(ads.index.byId.get(id)), previous, decision, notes: '' }, 'QA');

test('a keyword export holds only real, eligible matches', (t) => {
  const ads = workspace(t, docs)();
  assert.deepEqual(ads.select({ q: 'وام' }).map((r) => r.id), ['loan']);
  assert.throws(() => ads.export({}), /invalid/);
});

test('a decision covers one subject, resolves aliases and survives a restart', (t) => {
  const open = workspace(t, docs);
  const ads = open();
  vote(ads, 'loan', { topic: 'finance' });
  vote(ads, 'phone', { brand: 'samsung' });
  for (const service of [ads, open()]) {
    assert.equal(service.export({ topic: 'finance' }).items[0].requiresApproval, false);
    assert.equal(service.export({ topic: 'home' }).items[0].suitability, 'pending');
    assert.equal(service.candidates({ brand: 'سامسونگ' }).suitability.suitable, 1);
  }
  const raw = JSON.stringify(ads.export({ topic: 'finance' }));
  assert.doesNotMatch(raw, /"(text|title|url|actor|notes|id)"/);
});

test('outdated, ineligible and unrelated decisions are refused', (t) => {
  const ads = workspace(t, docs)();
  const first = vote(ads, 'loan', { topic: 'finance' });
  assert.throws(() => vote(ads, 'loan', { topic: 'finance' }), /stale/);
  vote(ads, 'loan', { topic: 'finance' }, 'unsuitable', first.id);
  assert.equal(ads.candidates({ topic: 'finance', suitability: 'unsuitable' }).rows.length, 1);
  assert.throws(() => vote(ads, 'risky', { topic: 'finance' }), /stale/);
  assert.throws(() => vote(ads, 'loan', { topic: 'travel' }), /stale/);
  assert.throws(() => vote(ads, 'loan', {}), /invalid/);
  const body = { id: 'loan', topic: 'finance', candidate: 'older text', previous: 2, decision: 'suitable', notes: '' };
  assert.throws(() => ads.decide(body, 'QA'), /stale/);
});
