import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rmdir, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const serverPath = fileURLToPath(new URL('./server.mjs', import.meta.url));

test('frozen demo serves filtered records and blocks review routes and writes', { timeout: 10000 }, async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ninisite-demo-'));
  const snapshot = path.join(dir, 'snapshot.json');
  await writeFile(snapshot, JSON.stringify({
    version: 1, source: 'NiniSite', crawl: { sample_size: 2 }, cluster_preview: { methods: { PDDP: 1 } },
    messages: [{ id: 1, type: 'topic', language: 'fa', length: 60, private_text: 'private' },
      { id: 2, type: 'reply', language: 'fa', length: 25 }],
    clusters: [{ id: 'PD-000000', method: 'PDDP', members: 2, label: 'خرید', status: 'provisional' }],
  }));
  const child = spawn(process.execPath, [serverPath], {
    env: { ...process.env, NINISITE_DEMO_SNAPSHOT: snapshot, NINISITE_DEMO_PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
    windowsHide: true,
  });
  const exited = once(child, 'exit');
  t.after(async () => {
    child.kill();
    await exited;
    await unlink(snapshot);
    await rmdir(dir);
  });
  const lines = createInterface({ input: child.stdout });
  const line = await Promise.race([once(lines, 'line').then(([value]) => value), exited.then(() => '')]);
  const base = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(base);
  const get = (route, options) => fetch(base + route, options);
  const page = await get('/');
  assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.match(await page.text(), /نمونهٔ نی‌نی‌سایت/);
  const summary = await (await get('/api/demo/summary')).json();
  const health = await (await get('/healthz')).json();
  assert.equal(health.sha256, summary.sha256);

  const first = await (await get('/api/demo/messages?limit=1')).json();
  assert.deepEqual(first, { items: [{ id: 1, type: 'topic', language: 'fa', length: 60 }],
    total: 2, offset: 0, limit: 1, next_offset: 1 });
  const replies = await (await get('/api/demo/messages?type=reply')).json();
  assert.equal(replies.items[0].id, 2);
  const empty = await (await get('/api/demo/messages?offset=2')).json();
  assert.deepEqual(empty.items, []);
  const pddp = await (await get('/api/demo/clusters?method=PDDP')).json();
  assert.equal(pddp.items[0].status, 'provisional');
  for (const route of ['/api/demo/messages?limit=101', '/api/demo/messages?offset=-1',
    '/api/demo/messages?type=unknown', '/api/demo/clusters?method=unknown']) {
    assert.equal((await get(route)).status, 400);
  }
  for (const route of ['/api/pipeline-review/queue', '/api/control/status', '/data/snapshot.json', '/server.mjs']) {
    assert.equal((await get(route)).status, 404);
  }
  assert.equal((await get('/api/demo/messages', { method: 'POST' })).status, 405);
  assert.equal(await (await get('/api/demo/summary', { method: 'HEAD' })).text(), '');
});
