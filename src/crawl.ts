import {
  bootI18n, categoryLabel, escapeHtml, formatNumber, formatPercent, formatWhen,
  freshnessBadgeHtml, getLang, onLangChange, t, type Lang,
} from './i18n.js';
import { renderShell } from './shell.js';

type Counts = Record<string, number>;
type Item = { reason: string | null; count: number };
type Crawl = {
  schemaVersion?: number;
  analyzedAt?: string;
  databaseUpdatedAt?: string;
  pageCountAsOf?: string;
  discovered: number;
  inScope: number;
  successfulPages: number;
  browserAudits?: Counts;
  failureAudit?: {
    reviewed: number; retryable: number; checkedThrough: string; outcomes: Counts;
    archivedReplyLinks: number; failedReplyLinks: number; indexedReplies: number;
  };
  topicPages?: number;
  statuses: Counts;
  coveragePercent: number;
  pagination?: { total: number; completed: number };
  run?: { status?: string; startedAt?: string | null; lastRequestAt?: string | null; requestRecentlyObserved?: boolean; id?: string | null };
  adsSkipped?: number;
  topics?: Counts | null;
  topicsUpdatedAt?: string | null;
  history?: Array<{ day: string; pages: number }>;
  failures?: Item[];
  exclusions?: Item[];
  complete?: boolean;
};

type Scan = {
  run?: null | { id: string; started_at: string; finished_at: string | null; page_depth: number; lexicon_version: string; statistics?: Counts };
  scan?: Counts & { run_id?: string; finished_at?: string; started_at?: string; page_depth?: number; lexicon_version?: string; by_category?: Counts; by_severity?: Counts };
  flags?: Array<{ category: string; term: string; severity: string; title: string; snippet: string; page_number: number; url: string }>;
  by_category?: Counts;
  by_severity?: Counts;
};

let crawlData: Crawl | null = null;
let scanData: Scan | null = null;
let localOnline = false;
let autoRefresh = false;
let timer: number | undefined;
let busy = false;
let scanMessage = '';

const host = document.getElementById('crawl-app')!;
const published = location.hostname.endsWith('.github.io') || new URLSearchParams(location.search).get('view') === 'published';

function renderReasonList(items: Item[] | undefined, emptyText: string, lang: Lang): string {
  if (!items || !items.length) return `<p class="card-sub">${escapeHtml(emptyText)}</p>`;
  return `<ul class="kv-list">${items.slice(0, 10).map(x => `
    <li><span>${escapeHtml(x.reason || t('noReason', lang))}</span><strong>${formatNumber(x.count, lang)}</strong></li>
  `).join('')}</ul>`;
}

function render(lang: Lang = getLang()): void {
  document.title = t('crawlTitle', lang);
  renderShell({
    active: 'crawl',
    lang,
    modeKind: localOnline ? 'online' : 'static',
    modeText: localOnline ? t('connectedLocal', lang) : t('staticSnapshot', lang),
    extraToolbarHtml: published ? '' : `
      <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:var(--ink-soft);">
        <input type="checkbox" id="crawl-auto" ${autoRefresh ? 'checked' : ''} ${localOnline ? '' : 'disabled'} />
        <span>${escapeHtml(t('autoRefresh', lang))}</span>
      </label>
      <button type="button" class="btn btn-primary btn-sm" id="crawl-refresh" ${busy ? 'disabled' : ''}>
        ${escapeHtml(busy ? t('computing', lang) : t('refreshAnalysis', lang))}
      </button>
    `,
  });

  bindTopControls();

  if (!crawlData) {
    host.innerHTML = `<p class="card-sub">${escapeHtml(t('loadingReport', lang))}</p>`;
    return;
  }

  const d = crawlData;
  const audit = d.failureAudit;
  const label = (en: string, fa: string) => escapeHtml(lang === 'fa' ? fa : en);
  const n = (v: number | undefined | null) => formatNumber(Number(v || 0), lang);
  const statuses = d.statuses || {};
  const remaining = (statuses.pending || 0) + (statuses.processing || 0);
  const totalStatuses = Object.values(statuses).reduce((a, b) => a + Number(b || 0), 0) || Math.max(1, d.discovered);
  const completeTopics = Number(d.topics?.topics_with_first_ten_pages || 0) + Number(d.topics?.shorter_topics_complete || 0);
  const pagTotal = Number(d.pagination?.total || 0);
  const pagDone = Number(d.pagination?.completed || 0);
  const pagPct = pagTotal > 0 ? (pagDone / pagTotal) * 100 : 0;
  const dbIso = d.databaseUpdatedAt || d.analyzedAt || null;

  const scanStats = (scanData?.run?.statistics || scanData?.scan || {}) as Counts;
  const scanFlags = Number(scanStats.flags || scanData?.flags?.length || 0);
  const scanPages = Number(scanStats.pages_scanned || 0);
  const scanTopics = Number(scanStats.flagged_topics || 0);
  const scanDate = scanData?.run?.finished_at || scanData?.run?.started_at || (scanData?.scan?.finished_at as string | undefined) || null;
  const byCat = scanData?.by_category || (scanData?.scan?.by_category as Counts | undefined) || {};

  const statusRows: Array<[string, number, string]> = [
    [t('completed', lang), statuses.completed || 0, ''],
    [t('pending', lang), statuses.pending || 0, 'warn'],
    [t('processing', lang), statuses.processing || 0, ''],
    [t('failed', lang), statuses.failed || 0, 'danger'],
    [t('skipped', lang), statuses.skipped || 0, 'muted'],
    [t('blocked', lang), statuses.blocked || 0, 'danger'],
  ];

  host.className = '';
  host.innerHTML = `
    <section class="page-hero">
      <div class="page-hero-copy">
        <div class="eyebrow">${escapeHtml(t('crawlEyebrow', lang))}</div>
        <h1>${escapeHtml(t('crawlH1', lang))}</h1>
        <p>${escapeHtml(t('crawlLead', lang))}</p>
      </div>
      <div class="hero-meta">
        <span>${escapeHtml(t('lastRequest', lang))}</span>
        <strong>${escapeHtml(formatWhen(d.run?.lastRequestAt || dbIso, lang))}</strong>
        ${freshnessBadgeHtml(dbIso, lang, 'crawler_database.sqlite')}
        <span>${escapeHtml(t('analyzed', lang))}: ${escapeHtml(formatWhen(d.analyzedAt, lang))}</span>
      </div>
    </section>

    <section class="alert-banner ${d.complete ? 'ok' : 'warn'}">
      <strong>${escapeHtml(d.complete ? t('crawlComplete', lang) : t('crawlIncomplete', lang))}</strong>
      <p>
        ${n(remaining)} ${escapeHtml(t('urlsRemain', lang))}
        · ${escapeHtml(t('recordedRunStatus', lang))}: <b>${escapeHtml(d.run?.status || '—')}</b>
        · ${escapeHtml(d.run?.requestRecentlyObserved ? t('workerRecent', lang) : t('workerQuiet', lang))}
      </p>
    </section>

    <section class="kpi-grid" aria-label="${escapeHtml(t('navCrawl', lang))}">
      <article class="kpi-card">
        <span class="kpi-label">${escapeHtml(t('successfulPages', lang))}</span>
        <strong class="kpi-value">${n(d.successfulPages)}</strong>
        <span class="kpi-sub">${escapeHtml(t('storedInDb', lang))} · ${escapeHtml(t('discoveredUrls', lang))}: ${n(d.discovered)}</span>
        <div class="card-foot">${freshnessBadgeHtml(d.pageCountAsOf || dbIso, lang)}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${escapeHtml(t('urlCoverage', lang))}</span>
        <strong class="kpi-value">${escapeHtml(formatPercent(d.coveragePercent || 0, lang))}</strong>
        <span class="kpi-sub">${escapeHtml(t('completedOverInScope', lang))} (${n(d.inScope)})</span>
        <div class="card-foot">${freshnessBadgeHtml(dbIso, lang)}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${escapeHtml(t('topicPagesStored', lang))}</span>
        <strong class="kpi-value">${n(completeTopics)}</strong>
        <span class="kpi-sub">${escapeHtml(t('topicsDiscovered', lang))}: ${n(d.topics?.topics_discovered)}</span>
        <div class="card-foot">${freshnessBadgeHtml(d.topicsUpdatedAt || dbIso, lang, 'topic_coverage')}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${escapeHtml(t('remaining', lang))}</span>
        <strong class="kpi-value">${n(remaining)}</strong>
        <span class="kpi-sub">${escapeHtml(t('pendingProcessing', lang))} · ${escapeHtml(t('adsSkipped', lang))}: ${n(d.adsSkipped)}</span>
        <div class="card-foot">${freshnessBadgeHtml(dbIso, lang)}</div>
      </article>
    </section>

    ${audit ? `<section class="card" id="failure-audit" style="scroll-margin-top:100px">
      <div class="card-head"><div>
        <h2>${label('Live URL recheck', 'نتیجه بررسی دوباره نشانی‌ها')}</h2>
        <p class="card-sub">${escapeHtml(formatWhen(audit.checkedThrough, lang))}</p>
      </div>
      <a class="btn btn-sm" href="./index.html">${label('Review workspace', 'فضای بازبینی')}</a></div>
      <div class="two-col">
        <ul class="kv-list">
          <li><span>${label('Failed URLs rechecked', 'نشانی‌های ناموفق بررسی‌شده')}</span><strong>${n(audit.reviewed)}</strong></li>
          <li><span>${label('Gone (HTTP 410)', 'حذف‌شده (HTTP 410)')}</span><strong>${n(audit.outcomes['HTTP 410'])}</strong></li>
          <li><span>${label('Redirect loops', 'حلقه تغییر مسیر')}</span><strong>${n(audit.outcomes.redirectCycle)}</strong></li>
          <li><span>${label('Eligible for automatic retry', 'مجاز برای تلاش مجدد خودکار')}</span><strong>${n(audit.retryable)}</strong></li>
        </ul>
        <ul class="kv-list">
          <li><span>${label('Completed browser audits', 'بررسی‌های انجام‌شده مرورگر')}</span><strong>${n(d.browserAudits?.completed)}</strong></li>
          <li><span>${label('Failed links to replies', 'پیوندهای ناموفق به پاسخ‌ها')}</span><strong>${n(audit.failedReplyLinks)}</strong></li>
          <li><span>${label('Exact replies in archive', 'پاسخ‌های پیدا شده در بایگانی')}</span><strong>${n(audit.archivedReplyLinks)}</strong></li>
          <li><span>${label('Available in private search', 'قابل جست‌وجو در نسخه خصوصی')}</span><strong>${n(audit.indexedReplies)}</strong></li>
        </ul>
      </div>
      <p class="card-sub">${label('Archived matches use the same discussion and reply IDs. The live links remain failed. These replies are excluded from ad exports.', 'شناسه گفت‌وگو و پاسخ در بایگانی تطبیق داده شد. پیوندهای اصلی همچنان ناموفق‌اند. این پاسخ‌ها در خروجی تبلیغات نمی‌آیند.')}</p>
    </section>` : ''}
    <div class="two-col">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('urlStatus', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('statusTotalsMatch', lang))}</p>
          </div>
          ${freshnessBadgeHtml(dbIso, lang)}
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${statusRows.map(([label, val, tone]) => {
            const pct = (val / totalStatuses) * 100;
            return `<div>
              <div style="display:flex;justify-content:space-between;font-size:13.3px;margin-bottom:4px;">
                <span>${escapeHtml(label)}</span>
                <strong>${n(val)} (${escapeHtml(formatPercent(pct, lang))})</strong>
              </div>
              <div class="bar-track"><span class="bar-fill ${tone}" style="width:${Math.min(100, pct).toFixed(1)}%"></span></div>
            </div>`;
          }).join('')}
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('discussionTopics', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('paginationHelp', lang))}</p>
          </div>
          ${freshnessBadgeHtml(d.topicsUpdatedAt || dbIso, lang)}
        </div>
        <ul class="kv-list">
          <li><span>${escapeHtml(t('topicsDiscovered', lang))}</span><strong>${n(d.topics?.topics_discovered)}</strong></li>
          <li><span>${escapeHtml(t('withPages1to10', lang))}</span><strong>${n(d.topics?.topics_with_first_ten_pages)}</strong></li>
          <li><span>${escapeHtml(t('shorterComplete', lang))}</span><strong>${n(d.topics?.shorter_topics_complete)}</strong></li>
          <li><span>${escapeHtml(t('stillIncomplete', lang))}</span><strong>${n(d.topics?.topics_pending)}</strong></li>
          <li><span>${escapeHtml(t('paginationProgress', lang))}</span><strong>${n(pagDone)} ${escapeHtml(t('of', lang))} ${n(pagTotal)} (${escapeHtml(formatPercent(pagPct, lang))})</strong></li>
        </ul>
        <div class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:${Math.min(100, pagPct).toFixed(1)}%"></span></div>
      </section>
    </div>

    <div class="two-col">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('failuresExclusions', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('notCountedCompleted', lang))}</p>
          </div>
          ${freshnessBadgeHtml(dbIso, lang)}
        </div>
        <h3 style="margin:0;font-size:14px;">${escapeHtml(t('topFailures', lang))}</h3>
        ${renderReasonList(d.failures, t('noFailures', lang), lang)}
        <h3 style="margin:10px 0 0;font-size:14px;">${escapeHtml(t('skipReasons', lang))}</h3>
        ${renderReasonList(d.exclusions, t('noExclusions', lang), lang)}
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('quickReviewTitle', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('quickReviewHelp', lang))}</p>
          </div>
          ${freshnessBadgeHtml(scanDate, lang, 'keyword-scan')}
        </div>
        <div class="alert-banner warn">
          <strong>${escapeHtml(t('u7WarningTitle', lang))}</strong>
          <p>${escapeHtml(t('u7WarningBody', lang))}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="scan3" ${localOnline ? '' : 'disabled'}>${escapeHtml(t('review3', lang))}</button>
          <button type="button" class="btn btn-sm" id="scan10" ${localOnline ? '' : 'disabled'}>${escapeHtml(t('review10', lang))}</button>
          <a class="btn btn-sm" href="./review.html#detector">${escapeHtml(t('openDetectorExcel', lang))}</a>
        </div>
        ${scanMessage ? `<p class="card-sub" role="status">${escapeHtml(scanMessage)}</p>` : ''}
        <ul class="kv-list">
          <li><span>${escapeHtml(t('pagesScanned', lang))}</span><strong>${n(scanPages)}</strong></li>
          <li><span>${escapeHtml(t('flags', lang))}</span><strong>${n(scanFlags)}</strong></li>
          <li><span>${escapeHtml(t('flaggedTopics', lang))}</span><strong>${n(scanTopics)}</strong></li>
          ${Object.entries(byCat).map(([k, v]) => `<li><span>${escapeHtml(categoryLabel(k, lang))}</span><strong>${n(v)}</strong></li>`).join('')}
        </ul>
      </section>
    </div>

    <section class="card">
      <div class="card-head"><h2>${escapeHtml(t('howUpdates', lang))}</h2></div>
      <p class="card-sub" style="margin:0;">${escapeHtml(t('howUpdatesHelp', lang))}</p>
      <div class="app-footer">
        <span>${escapeHtml(t('crawlFooter', lang))}</span>
        <span>${escapeHtml(t('dataDate', lang))}: ${escapeHtml(formatWhen(dbIso, lang))}</span>
      </div>
    </section>
  `;

  document.getElementById('scan3')?.addEventListener('click', () => void runScan(3));
  document.getElementById('scan10')?.addEventListener('click', () => void runScan(10));
}

function bindTopControls(): void {
  document.getElementById('crawl-refresh')?.addEventListener('click', () => void loadCrawl(true));
  const box = document.getElementById('crawl-auto') as HTMLInputElement | null;
  box?.addEventListener('change', () => {
    autoRefresh = box.checked;
    window.clearInterval(timer);
    if (autoRefresh && localOnline) {
      timer = window.setInterval(() => void loadCrawl(true), 30_000);
    }
  });
}

async function runScan(depth: number): Promise<void> {
  if (!localOnline) {
    scanMessage = t('liveScanNeedsServer', getLang());
    render(getLang());
    return;
  }
  scanMessage = `${t('scanning', getLang())} ${depth}…`;
  render(getLang());
  try {
    const res = await fetch('./api/control/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pageDepth: depth }),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
    if (payload.crawl) crawlData = payload.crawl;
    if (payload.scan) scanData = payload.scan;
    scanMessage = `${t('pageDepth', getLang())} ${depth} · ${t('depthDone', getLang())}`;
  } catch (err) {
    scanMessage = err instanceof Error ? err.message : t('scanFailedShort', getLang());
  }
  render(getLang());
}

async function loadCrawl(forceRefresh = false): Promise<void> {
  busy = true;
  render(getLang());
  try {
    const endpoint = forceRefresh ? './api/control/refresh' : './api/control/status';
    const res = published ? null : await fetch(endpoint, forceRefresh ? { method: 'POST' } : { cache: 'no-store' });
    if (res?.ok) {
      const data = await res.json();
      localOnline = true;
      crawlData = data.crawl;
      scanData = data.scan;
      busy = false;
      render(getLang());
      return;
    }
  } catch { /* fallback to static */ }

  localOnline = false;
  try {
    const [cRes, sRes] = await Promise.all([
      fetch('./data/crawl-review.json', { cache: 'no-store' }),
      fetch('./data/keyword-scan-latest.json', { cache: 'no-store' }),
    ]);
    if (cRes.ok) crawlData = await cRes.json();
    if (sRes.ok) scanData = await sRes.json();
  } catch { /* ignore */ }
  busy = false;
  render(getLang());
}

bootI18n();
onLangChange(lang => render(lang));
void loadCrawl(false).then(() => {
  if (location.hash === '#failure-audit') document.getElementById('failure-audit')?.scrollIntoView();
});
