import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { ContentIndex, Moderation, Advertising, check } from './intelligence.js';

const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = path.dirname(project),
  data = path.join(root, 'data'),
  dist = path.join(project, 'dist');
const random = () => randomBytes(32).toString('base64url');
const port = Number(process.env.PORT || 4180);
const address = 'http://127.0.0.1:' + port;
const access = path.join(data, 'workbench-access.json');
if (!process.env.WORKBENCH_ACCOUNTS && !existsSync(access)) {
  writeFileSync(
    access,
    JSON.stringify(
      ['admin', 'operator', 'analyst'].map((role) => ({ name: 'local-' + role, role, key: random() })),
      null,
      2,
    ),
    { flag: 'wx', mode: 0o600 },
  );
}
type Actor = { name: string; role: 'admin' | 'analyst' | 'operator' };
const users: (Actor & { key: string })[] = JSON.parse(
  process.env.WORKBENCH_ACCOUNTS || readFileSync(access, 'utf8'),
);
if (
  !users.length ||
  new Set(users.map((u) => u.key)).size !== users.length ||
  new Set(users.map((u) => u.name)).size !== users.length ||
  users.some(
    (u) =>
      typeof u.key !== 'string' ||
      u.key.length < 24 ||
      !u.name ||
      !['admin', 'operator', 'analyst'].includes(u.role),
  )
)
  throw Error('Invalid local accounts');
const analysis = path.join(root, 'runs/metis-review-v2');
const indexFile = process.env.WORKBENCH_INDEX || path.join(data, 'workbench.sqlite');
const index = new ContentIndex(
  indexFile,
  path.join(analysis, 'brand_opinions.jsonl'),
  path.join(analysis, 'discussion_groups.jsonl'),
);
const sidecar = indexFile + '.evaluation.json';
const evaluation = index.attachEvaluation(
  existsSync(sidecar) ? sidecar : path.join(root, 'runs/workbench-evaluation-v1/workspace.json'),
);
const stateFile = process.env.WORKBENCH_STATE || path.join(data, 'workbench-state.sqlite');
const review = new Moderation(
  index,
  stateFile,
  path.join(root, 'config/bad_content_keywords.json'),
  path.join(root, 'config/workbench_keywords.json'),
);
const ads = new Advertising(index, stateFile);
const { groups: omittedGroups, ...aggregate } = index.summary(index.docs);
const archivedReplies = index.docs.filter((r) => r.archivedReply).length;
const sessions = new Map<string, { actor: Actor; expires: number }>();
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};
const assets = new Set([
  'desk.html',
  'desk.css',
  'assets/desk.js',
  'assets/words.js',
  'icons.svg',
  'arabic.woff2',
  'latin.woff2',
  'favicon.svg',
  'data/model-review.json',
]);
const cookie = 'desk' + port;
function json(res: http.ServerResponse, value: unknown, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}
async function body(req: http.IncomingMessage) {
  check(req.headers['content-type']?.split(';')[0] === 'application/json', 415);
  const bytes = [];
  let size = 0;
  for await (const b of req) {
    size += b.length;
    check(size < 8192, 413);
    bytes.push(b);
  }
  const value = (() => {
    try {
      return JSON.parse(Buffer.concat(bytes).toString('utf8'));
    } catch {
      check(false);
    }
  })();
  check(value && typeof value === 'object' && !Array.isArray(value));
  return value;
}
let failures: number[] = [];
http
  .createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
    );
    try {
      check(req.headers.host === '127.0.0.1:' + port, 403);
      check(!req.headers.origin || req.headers.origin === address, 403);
      check(req.url);
      const url = new URL(req.url, address),
        route = url.pathname,
        q = Object.fromEntries(url.searchParams);
      check(url.origin === address && req.url.length <= 2500, 400);
      const post = req.method === 'POST';
      check(post || req.method === 'GET', 405);
      const sid = req.headers.cookie
        ?.split('; ')
        .find((s) => s.startsWith(cookie + '='))
        ?.slice(cookie.length + 1);
      const entry = sessions.get(sid || '');
      const actor = entry && entry.expires > Date.now() ? entry.actor : null;
      const canReview = ['admin', 'operator'].includes(actor?.role || '');
      const setCookie = (id: string, age: number) =>
        res.setHeader(
          'Set-Cookie',
          cookie + '=' + id + '; Path=/api/desk/; HttpOnly; SameSite=Strict; Max-Age=' + age,
        );
      if (route === '/api/desk/login' && post) {
        failures = failures.filter((t) => Date.now() - t < 60000);
        check(failures.length < 12, 429, 'rate');
        const value = await body(req);
        const key = Buffer.from(typeof value.key === 'string' ? value.key : '');
        const user = users.find(
          (u) => Buffer.byteLength(u.key) === key.length && timingSafeEqual(Buffer.from(u.key), key),
        );
        if (!user) {
          failures.push(Date.now());
          check(false, 401, 'invalidKey');
        }
        const token = random();
        for (const [id, s] of sessions) if (s.expires <= Date.now() || id === sid) sessions.delete(id);
        sessions.set(token, {
          actor: { name: user.name, role: user.role },
          expires: Date.now() + 8 * 3600000,
        });
        setCookie(token, 28800);
        return json(res, { ok: true });
      }
      if (route === '/api/desk/logout' && post) {
        await body(req);
        sessions.delete(sid || '');
        setCookie('', 0);
        return json(res, { ok: true });
      }
      if (route === '/api/desk/overview' && !post) {
        return json(res, {
          actor,
          built: index.built,
          stats: index.stats,
          archivedReplies,
          summary: aggregate,
          moderation: review.summary(),
          evaluation: canReview ? evaluation : null,
          contexts: ads.select({}).length,
          urgent: canReview ? index.page(review.select({ status: 'pending' }), {}).items.slice(0, 4) : [],
        });
      }
      if (route.startsWith('/api/desk/')) {
        check(actor, 401, 'signin');
        if (!post && route === '/api/desk/content')
          return json(res, index.page(index.select(index.docs, q), q, canReview));
        if (!post && route === '/api/desk/ads') return json(res, ads.list(q, canReview));
        if (!post && route === '/api/desk/ads/export') {
          const payload = ads.export(q);
          res.setHeader('Content-Disposition', 'attachment; filename="context-candidates.json"');
          return json(res, payload);
        }
        check(canReview, 403, 'denied');
        if (post && route === '/api/desk/suitability')
          return json(res, ads.decide(await body(req), actor.name));
        if (!post && route === '/api/desk/review')
          return json(res, { ...index.page(review.select(q), q), outcomes: review.outcomes() });
        if (!post && route === '/api/desk/history') return json(res, review.history(q.id || ''));
        if (post && route === '/api/desk/decision')
          return json(res, review.decide(await body(req), actor.name));
        if (post && route === '/api/desk/scan') {
          await body(req);
          return json(res, review.scan());
        }
        check(actor.role === 'admin', 403, 'denied');
        if (route === '/api/desk/keywords') {
          if (post) review.edit(await body(req), actor.name);
          return json(res, {
            items: review.keywords(),
            categories: review.categories,
            summary: review.summary(),
          });
        }
        check(false, 404);
      }
      const name = route === '/' || route === '/index.html' ? 'desk.html' : route.slice(1);
      check(!post && assets.has(name), 404);
      const bytes = readFileSync(path.join(dist, name));
      res.writeHead(200, { 'Content-Type': types[path.extname(name)] });
      res.end(bytes);
    } catch (error) {
      if (error instanceof Error && 'status' in error && typeof error.status === 'number') {
        json(res, { error: error.message }, error.status);
      } else {
        json(res, { error: 'internal' }, 500);
      }
    }
  })
  .listen(port, '127.0.0.1', () => console.log('NiniSite workspace ' + address));
