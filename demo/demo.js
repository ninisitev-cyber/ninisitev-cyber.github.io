const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat('fa-IR');
const messageTypes = { topic: 'موضوع', reply: 'پاسخ' };
const labelStates = { provisional: 'پیشنهادی', unknown: 'نامشخص' };
const languageNames = { fa: 'فارسی', en: 'انگلیسی', und: 'نامشخص' };

async function get(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

function showRows(target, rows, cells) {
  target.replaceChildren(...rows.map(item => {
    const row = document.createElement('tr');
    for (const value of cells(item)) {
      const cell = row.insertCell();
      cell.dir = 'auto';
      cell.textContent = value;
    }
    return row;
  }));
}

function pager(name, path, filterKey, cells) {
  const filter = byId(`${name}-filter`);
  const prev = byId(`${name}-prev`);
  const next = byId(`${name}-next`);
  const position = byId(`${name}-position`);
  const rows = byId(`${name}-rows`);
  let offset = 0;
  let nextOffset = null;

  async function load(start) {
    filter.disabled = prev.disabled = next.disabled = true;
    position.textContent = 'در حال بارگیری…';
    try {
      const params = new URLSearchParams({ offset: start, limit: 20 });
      if (filter.value) params.set(filterKey, filter.value);
      const page = await get(`${path}?${params}`);
      showRows(rows, page.items, cells);
      offset = page.offset;
      nextOffset = page.next_offset;
      position.textContent = page.items.length
        ? `${number.format(offset + 1)} تا ${number.format(offset + page.items.length)} از ${number.format(page.total)}`
        : 'موردی پیدا نشد.';
    } catch {
      offset = 0;
      nextOffset = null;
      rows.replaceChildren();
      position.textContent = 'بارگیری انجام نشد. صفحه را دوباره بار کنید.';
    } finally {
      filter.disabled = false;
      prev.disabled = offset === 0;
      next.disabled = nextOffset === null;
    }
  }

  filter.addEventListener('change', () => load(0));
  prev.addEventListener('click', () => load(Math.max(0, offset - 20)));
  next.addEventListener('click', () => load(nextOffset));
  return load(0);
}

try {
  const { crawl, cluster_preview: preview } = await get('./api/demo/summary');
  byId('message-total').textContent = number.format(crawl.sample_size);
  byId('topic-total').textContent = number.format(crawl.topics);
  byId('reply-total').textContent = number.format(crawl.replies);
  byId('page-total').textContent = number.format(crawl.visited_pages);
  byId('status').hidden = true;
  byId('cluster-note').textContent = `خوشه‌ها از اجرای جداگانه روی ${number.format(preview.discovery_messages)} پیام به‌دست آمده‌اند. وضعیت عنوان‌ها نیازمند بازبینی انسانی است.`;
  for (const [method, count] of Object.entries(preview.methods)) {
    byId('cluster-filter').add(new Option(`${method} (${number.format(count)})`, method));
  }
  for (const id of ['metrics', 'messages', 'clusters']) byId(id).hidden = false;
  await Promise.all([
    pager('message', './api/demo/messages', 'type', row =>
      [number.format(row.id), messageTypes[row.type], languageNames[row.language] ?? row.language, number.format(row.length)]),
    pager('cluster', './api/demo/clusters', 'method', row =>
      [row.id, row.method, row.label, number.format(row.members), labelStates[row.status]]),
  ]);
} catch {
  byId('status').textContent = 'نمونه در دسترس نیست. پس از برقراری سرویس دوباره تلاش کنید.';
}
