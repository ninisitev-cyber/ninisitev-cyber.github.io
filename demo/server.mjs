import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const snapshotPath = process.env.NINISITE_DEMO_SNAPSHOT;
if (!snapshotPath) throw new Error('NINISITE_DEMO_SNAPSHOT is required');

const bytes = await readFile(snapshotPath);
const { version, source, crawl, cluster_preview, messages, clusters } = JSON.parse(bytes);
if (version !== 1 || source !== 'NiniSite' || !Array.isArray(messages) || !Array.isArray(clusters)
    || !messages.length || !clusters.length || messages.length !== crawl?.sample_size || !cluster_preview?.methods) {
  throw new Error('Invalid NiniSite demo snapshot');
}
const sha256 = createHash('sha256').update(bytes).digest('hex');
const assets = new Map(await Promise.all([
  ['/', 'index.html', 'text/html; charset=utf-8'],
  ['/demo.css', 'demo.css', 'text/css; charset=utf-8'],
  ['/demo.js', 'demo.js', 'text/javascript; charset=utf-8'],
].map(async ([route, file, type]) => [route, [type, await readFile(new URL(file, import.meta.url))]])));

function send(req, res, status, type, body) {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

function list(params, rows, filter, options, project) {
  const offset = params.get('offset') ?? '0';
  const limit = params.get('limit') ?? '20';
  const value = params.get(filter);
  if (!/^\d+$/.test(offset) || !/^\d+$/.test(limit) || !Number.isSafeInteger(Number(offset))
      || Number(limit) < 1 || Number(limit) > 100 || (value !== null && !options.includes(value))) {
    return null;
  }
  const start = Number(offset);
  const size = Number(limit);
  const filtered = value === null ? rows : rows.filter(row => row[filter] === value);
  return {
    items: filtered.slice(start, start + size).map(project), total: filtered.length,
    offset: start, limit: size, next_offset: start + size < filtered.length ? start + size : null,
  };
}

const port = Number(process.env.NINISITE_DEMO_PORT ?? 4174);
const server = createServer((req, res) => {
  const json = (status, data) => send(req, res, status, 'application/json; charset=utf-8', JSON.stringify(data));
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return json(405, { error: 'method_not_allowed' });
  }
  let url;
  try { url = new URL(req.url, 'http://127.0.0.1'); }
  catch { return json(400, { error: 'invalid_request' }); }
  if (assets.has(url.pathname)) {
    const [type, body] = assets.get(url.pathname);
    return send(req, res, 200, type, body);
  }
  if (url.pathname === '/healthz') return json(200, { status: 'ok', sha256 });
  if (url.pathname === '/api/demo/summary') return json(200, { version, source, sha256, crawl, cluster_preview });

  let page;
  if (url.pathname === '/api/demo/messages') {
    page = list(url.searchParams, messages, 'type', ['topic', 'reply'], ({ id, type, language, length }) =>
      ({ id, type, language, length }));
  } else if (url.pathname === '/api/demo/clusters') {
    page = list(url.searchParams, clusters, 'method', Object.keys(cluster_preview.methods),
      ({ id, method, members, label, status }) => ({ id, method, members, label, status }));
  } else {
    return json(404, { error: 'not_found' });
  }
  return page ? json(200, page) : json(400, { error: 'invalid_pagination_or_filter' });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`NiniSite demo listening on http://127.0.0.1:${server.address().port}/ (${sha256})`);
});
