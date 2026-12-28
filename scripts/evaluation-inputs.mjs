// Run from the local Python audit. Do not write document text or votes to stdout.
import { ContentIndex, Moderation } from '../dist/server/intelligence.js';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const file = (...parts) => path.join(root, ...parts);
const index = new ContentIndex(
  process.argv[2] || file('data', 'workbench.sqlite'),
  file('runs', 'metis-review-v2', 'brand_opinions.jsonl'),
  file('runs', 'metis-review-v2', 'discussion_groups.jsonl'),
);
// Use the versioned seed configuration so ongoing operator edits cannot change the comparison.
const moderation = new Moderation(
  index,
  ':memory:',
  file('config', 'bad_content_keywords.json'),
  file('config', 'workbench_keywords.json'),
);
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const topics = [
  'pregnancy',
  'beauty',
  'health',
  'education',
  'parenting',
  'shopping',
  'food',
  'technology',
  'finance',
  'travel',
];
function ranking(topic) {
  if (process.argv[3] === 'current') return index.select(index.docs, { topic }, 1);
  if (process.argv[3] === 'two') return index.select(index.docs, { topic }, 2);
  if (process.argv[3] === 'balanced') return index.select(index.docs, { topic }, 'balanced');
  if (process.argv[3] === 'uncapped') return index.select(index.docs, { topic }, 12);
  // Frozen baseline for comparing the second ranker to the original search.
  const score = (r) => (r.topicLabels.length ? 2 : 0) + Number(r.kind === 'topic');
  return index.docs
    .filter((r) => r.topics.includes(topic))
    .sort((a, b) => score(b) - score(a) || b.captured.localeCompare(a.captured) || a.id.localeCompare(b.id));
}
const top = Object.fromEntries(
  topics.map((topic) => [
    topic,
    ranking(topic)
      .slice(0, 10)
      .map((row) => row.id),
  ]),
);
const sample = index.docs
  .map((row) => ({ row, order: digest(['workbench-v1-2026', row.id]) }))
  .sort((a, b) => a.order.localeCompare(b.order))
  .slice(0, 200)
  .map(({ row }) => ({ id: row.id, flagged: row.flagged, keyword: row.matches.length > 0 }));
console.log(
  JSON.stringify({
    snapshot: index.built,
    size: index.docs.length,
    top,
    sample,
    seed: digest(moderation.keywords()),
    terms: moderation.keywords().length,
  }),
);
