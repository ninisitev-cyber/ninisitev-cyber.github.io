import {
  bootI18n, escapeHtml, formatNumber, formatPercent, formatWhen, freshnessBadgeHtml,
  getLang, onLangChange, t, type Lang,
} from './i18n.js';
import { renderShell } from './shell.js';

type Snapshot = {
  generatedAt?: string;
  crawl?: {
    snapshotAt?: string;
    allDiscovered?: number;
    inScope?: number;
    successfulPages?: number;
    urlCoveragePercent?: number;
    statuses?: Record<string, number>;
    topics?: Record<string, number>;
    history?: Array<{ hour: string; pages: number }>;
  };
  labeling?: {
    snapshotAt?: string;
    messages?: number;
    humanReview?: number;
    replayReview?: number;
    reviewRulesVersion?: string;
    contributors?: number;
    sourceTopicPages?: number;
    conservativeCostUsd?: number;
    budgetUsd?: number;
    requestedModel?: string;
    reportedModel?: string;
    contentCounts?: Record<string, number>;
    participationCounts?: Record<string, number>;
    confidenceCounts?: Record<string, number>;
    modelActions?: Record<string, number>;
  };
};

const SAMPLE_LABEL_NAMES: Record<string, { fa: string; en: string }> = {
  ordinary_discussion: { fa: 'گفت‌وگوی عادی', en: 'Ordinary discussion' },
  insufficient_context: { fa: 'زمینهٔ ناکافی', en: 'Insufficient context' },
  health_or_reproductive_education: { fa: 'آموزش سلامت و باروری', en: 'Health / reproductive education' },
  privacy_information_removed: { fa: 'حذف اطلاعات شخصی', en: 'Privacy information removed' },
  adult_relationship_discussion: { fa: 'گفت‌وگوی روابط بزرگسال', en: 'Adult relationship discussion' },
  medical_claim_needs_verification: { fa: 'ادعای پزشکی نیازمند بررسی', en: 'Medical claim needs verification' },
  targeted_harassment: { fa: 'آزار هدفمند', en: 'Targeted harassment' },
  commercial_promotion: { fa: 'تبلیغ تجاری', en: 'Commercial promotion' },
  threat_or_violence: { fa: 'تهدید یا خشونت', en: 'Threat or violence' },
  self_harm_discussion: { fa: 'گفت‌وگوی خودآزاری', en: 'Self-harm discussion' },
  adult_sexual_discussion_non_graphic: { fa: 'گفت‌وگوی جنسی غیرصریح', en: 'Non-graphic adult discussion' },
  suspected_scam_or_deception_review: { fa: 'کلاهبرداری مشکوک', en: 'Suspected scam / deception' },
  potentially_dangerous_instructions: { fa: 'دستورالعمل خطرناک احتمالی', en: 'Potentially dangerous instructions' },
  child_sexual_safety_review: { fa: 'بررسی ایمنی کودک', en: 'Child safety review' },
};

const CONFIDENCE_NAMES: Record<string, { fa: string; en: string }> = {
  '0.75 to 1.00': { fa: 'اطمینان بالا (۰٫۷۵ تا ۱٫۰۰)', en: 'High confidence (0.75–1.00)' },
  '0.50 to below 0.75': { fa: 'اطمینان متوسط (۰٫۵۰ تا ۰٫۷۵)', en: 'Medium confidence (0.50–0.75)' },
  'Below 0.50': { fa: 'اطمینان پایین (زیر ۰٫۵۰)', en: 'Low confidence (<0.50)' },
};

type CrawlReview = {
  analyzedAt?: string;
  databaseUpdatedAt?: string;
  discovered?: number;
  inScope?: number;
  successfulPages?: number;
  coveragePercent?: number;
  statuses?: Record<string, number>;
  topics?: Record<string, number>;
};

type CatalogDataset = {
  id: string;
  titleEn: string;
  titleFa: string;
  href: string;
  file: string;
  status: string;
  noteEn: string;
  noteFa: string;
  metrics: Array<{ id: string; labelEn: string; labelFa: string; value: number | string | boolean }>;
};

type Catalog = {
  generatedAt?: string;
  productionReady?: boolean;
  humanVerifiedAccuracy?: number | null;
  datasets: CatalogDataset[];
};

type TwoPipelines = {
  decisions?: number;
  eligible?: number;
  excluded?: number;
  reviewPending?: number;
  apiCostUsd?: number;
  limitations?: string[];
  embedding?: {
    latestComparison?: {
      runId?: string;
      measuredUsd?: number;
      hdbscanNoise?: { localTfidf?: number; cohere?: number };
    };
  };
};

type ModelReview = {
  model: string;
  generatedAt: string;
  assessed: number;
  kept: number;
  excluded: number;
  uncertain: number;
  cohort: number;
  assigned: number;
  abstained: number;
  content: number;
  flags: number;
};
let modelReview: ModelReview | null = null;
let snap: Snapshot = {};
let crawlLive: CrawlReview | null = null;
let catalog: Catalog | null = null;
let twoPipelines: TwoPipelines | null = null;
let localOnline = false;
let chartMode: 'hourly' | 'cumulative' = 'hourly';
let contentQuery = '';

const app = document.getElementById('app')!;

function mapDatasetHref(id: string): string {
  if (id === 'crawl-review' || id === 'bad-content') return './crawl.html';
  if (id === 'segmentation') return './topics.html';
  if (id === 'two-pipelines') return './review.html#queue';
  if (id === 'keyword-scan') return './review.html#detector';
  if (id === 'label-sample') return './review.html#annotate';
  return './index.html';
}

function statusBadge(status: string, lang: Lang): string {
  if (status === 'published') return `<span class="badge ok">${escapeHtml(t('statusPublished', lang))}</span>`;
  if (status === 'reference-only') return `<span class="badge warn">${escapeHtml(t('statusReference', lang))}</span>`;
  if (status === 'operational') return `<span class="badge teal">${escapeHtml(t('statusOperational', lang))}</span>`;
  return `<span class="badge">${escapeHtml(status)}</span>`;
}

function datasetDate(id: string): string | null {
  if (id === 'crawl-review') return crawlLive?.databaseUpdatedAt || crawlLive?.analyzedAt || catalog?.generatedAt || null;
  if (id === 'label-sample') return snap.generatedAt || null;
  if (id === 'two-pipelines') {
    const runId = twoPipelines?.embedding?.latestComparison?.runId || '';
    const m = /^embed-v4-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/.exec(runId);
    if (m) return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`;
    return catalog?.generatedAt || null;
  }
  return catalog?.generatedAt || null;
}

function formatMetricVal(val: number | string | boolean, lang: Lang): string {
  if (typeof val === 'boolean') return val ? t('yes', lang) : t('no', lang);
  if (typeof val === 'number') {
    if (Math.abs(val) > 0 && Math.abs(val) < 1) {
      return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: 4 }).format(val);
    }
    return formatNumber(val, lang);
  }
  return String(val);
}

function renderTimelineSvg(points: Array<{ bucket: string; count: number; cumulative?: number }>, lang: Lang): string {
  if (!points.length) {
    return `<p class="card-sub">${lang === 'fa' ? 'دادهٔ زمانی برای نمایش ثبت نشده است.' : 'No timeline points available.'}</p>`;
  }
  let running = 0;
  const series = points.map(p => {
    running += p.count;
    return { label: p.bucket, value: chartMode === 'cumulative' ? (p.cumulative ?? running) : p.count };
  });
  const w = 680;
  const h = 210;
  const padL = 44;
  const padR = 14;
  const padT = 16;
  const padB = 34;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxVal = Math.max(1, ...series.map(s => s.value));
  const stepX = series.length > 1 ? innerW / (series.length - 1) : innerW;

  const coords = series.map((s, idx) => {
    const x = padL + (series.length > 1 ? idx * stepX : innerW / 2);
    const y = padT + innerH - (s.value / maxVal) * innerH;
    return { x, y, ...s };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`;

  const gridLines = [0, 0.5, 1].map(frac => {
    const y = padT + innerH - frac * innerH;
    const val = Math.round(frac * maxVal);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="#e6eef3" stroke-width="1"/>
            <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#6c8090" font-size="11">${escapeHtml(formatNumber(val, lang))}</text>`;
  }).join('');

  const tickIndices = series.length <= 4
    ? series.map((_, i) => i)
    : [0, Math.floor((series.length - 1) / 2), series.length - 1];
  const xTicks = tickIndices.map(i => {
    const c = coords[i];
    const shortLabel = c.label.replace(/^20\d\d-/, '').replace('T', ' ').slice(0, 11);
    return `<text x="${c.x.toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="#6c8090" font-size="11">${escapeHtml(shortLabel)}</text>`;
  }).join('');

  const dots = coords.length <= 40
    ? coords.map(c => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.2" fill="#0b7a72"><title>${escapeHtml(c.label)}: ${escapeHtml(formatNumber(c.value, lang))}</title></circle>`).join('')
    : '';

  return `
    <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(t('secTrend', lang))}" dir="ltr">
      <defs>
        <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b7a72" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#0b7a72" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      ${gridLines}
      <path d="${areaPath}" fill="url(#trendGrad)"/>
      <path d="${linePath}" fill="none" stroke="#0b7a72" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}
      ${xTicks}
    </svg>
  `;
}

function render(lang: Lang = getLang()): void {
  document.title = t('overviewTitle', lang);
  renderShell({
    active: 'overview',
    lang,
    modeKind: localOnline ? 'online' : 'static',
    modeText: localOnline ? t('localConnected', lang) : t('staticMode', lang),
    extraToolbarHtml: `
      <button type="button" class="btn btn-sm" id="btn-refresh">${escapeHtml(t('refresh', lang))}</button>
      <button type="button" class="btn btn-sm" id="btn-print">${escapeHtml(t('print', lang))}</button>
    `,
  });

  const n = (v: number | undefined | null) => formatNumber(Number(v || 0), lang);
  const crawl = crawlLive || {
    databaseUpdatedAt: snap.crawl?.snapshotAt,
    analyzedAt: snap.generatedAt,
    discovered: snap.crawl?.allDiscovered,
    inScope: snap.crawl?.inScope,
    successfulPages: snap.crawl?.successfulPages,
    coveragePercent: snap.crawl?.urlCoveragePercent,
    statuses: snap.crawl?.statuses,
    topics: snap.crawl?.topics,
  };
  const crawlDateIso = crawl.databaseUpdatedAt || crawl.analyzedAt || snap.generatedAt || null;
  const sampleDateIso = snap.labeling?.snapshotAt || snap.generatedAt || null;
  const catalogDateIso = catalog?.generatedAt || null;

  const labeling = snap.labeling || {};
  const labeledMessages = Number(labeling.messages || 0);
  const reviewQueueCount = Number(labeling.replayReview ?? labeling.humanReview ?? 0);
  const costUsd = Number(labeling.conservativeCostUsd || 0);
  const budgetUsd = Number(labeling.budgetUsd || 5);
  const cohereUsd = Number(twoPipelines?.embedding?.latestComparison?.measuredUsd || 0);

  const categoryRows = Object.entries(labeling.contentCounts || {})
    .map(([key, count]) => {
      const tr = SAMPLE_LABEL_NAMES[key];
      return { id: key, label: tr ? tr[lang] : key, count: Number(count || 0) };
    })
    .sort((a, b) => b.count - a.count);

  const filteredCats = contentQuery.trim()
    ? categoryRows.filter(c =>
        c.label.toLocaleLowerCase().includes(contentQuery.trim().toLocaleLowerCase()) ||
        c.id.toLocaleLowerCase().includes(contentQuery.trim().toLocaleLowerCase()))
    : categoryRows;

  const timeline = (snap.crawl?.history || []).map(p => ({ bucket: p.hour, count: Number(p.pages || 0) }));
  const confidenceRows = Object.entries(labeling.confidenceCounts || {}).map(([k, v]) => ({
    label: CONFIDENCE_NAMES[k]?.[lang] || k,
    count: Number(v || 0),
  }));

  app.className = '';
  app.innerHTML = `
    <section class="page-hero">
      <div class="page-hero-copy">
        <div class="eyebrow">${escapeHtml(t('overviewEyebrow', lang))}</div>
        <h1>${escapeHtml(t('overviewH1a', lang))} <span>${escapeHtml(t('overviewH1b', lang))}</span></h1>
        <p>${escapeHtml(t('overviewLead', lang))}</p>
        <div class="hero-actions">
          ${modelReview
            ? `<a class="btn btn-primary" href="#model-review">${lang === 'fa' ? 'نتایج برچسب‌گذاری مدل' : 'Model labeling results'}</a>`
            : `<a class="btn btn-primary" href="./review.html#annotate">${escapeHtml(t('quickAnnotate', lang))}</a>`}
          <a class="btn" href="./crawl.html">${escapeHtml(t('quickCrawl', lang))}</a>
          <a class="btn" href="./review.html#queue">${escapeHtml(t('quickReview', lang))}</a>
          <a class="btn" href="./topics.html">${escapeHtml(t('quickTopics', lang))}</a>
        </div>
      </div>
      <div class="hero-meta">
        <span>${escapeHtml(t('crawlSnapshotTime', lang))}</span>
        <strong>${escapeHtml(formatWhen(crawlDateIso, lang))}</strong>
        ${freshnessBadgeHtml(crawlDateIso, lang, crawlLive ? 'crawl-review.json' : 'snapshot.json')}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
          <span class="badge warn">${escapeHtml(t('statusNotReady', lang))}</span>
          <span class="badge danger">${escapeHtml(t('statusNoGold', lang))}</span>
        </div>
        <button type="button" class="btn btn-sm" id="btn-export-json" style="margin-top:6px;">${escapeHtml(t('downloadJson', lang))}</button>
      </div>
    </section>

    ${modelReview ? `<section class="card" id="model-review">
      <div class="card-head"><h2>${lang === 'fa' ? 'برچسب‌های پیشنهادی مدل' : 'Provisional model labels'}
        <bdi>Metis ${escapeHtml(modelReview.model)}</bdi></h2>
        ${freshnessBadgeHtml(modelReview.generatedAt, lang, 'model-review.json')}
      </div>
      <p>${lang === 'fa'
        ? `مدل ${n(modelReview.assessed)} پیام را بررسی کرد. ${n(modelReview.kept)} پیام پذیرفته، ${n(modelReview.excluded)} پیام حذف و ${n(modelReview.uncertain)} پیام نامشخص شد.`
        : `Of ${n(modelReview.assessed)} screened messages, the model kept ${n(modelReview.kept)}, excluded ${n(modelReview.excluded)} and left ${n(modelReview.uncertain)} uncertain.`}</p>
      <p>${lang === 'fa'
        ? `از ${n(modelReview.cohort)} متن یکتا، مدل به ${n(modelReview.assigned)} متن موضوع داد و برای ${n(modelReview.abstained)} متن موضوعی تعیین نکرد.`
        : `In the ${n(modelReview.cohort)} unique research messages, ${n(modelReview.assigned)} received a topic and ${n(modelReview.abstained)} had no clear match.`}</p>
      <p class="card-sub">${lang === 'fa'
        ? `بازبینی جداگانه شامل ${n(modelReview.content)} مورد محتوایی و ${n(modelReview.flags)} هشدار کلیدواژه است. دقت با داده انسانی سنجیده نشده است.`
        : `Separate checks covered ${n(modelReview.content)} content reviews and ${n(modelReview.flags)} keyword flags. Accuracy has not been measured against human labels.`}</p>
    </section>` : ''}
    <section class="kpi-grid" aria-label="${escapeHtml(t('navOverview', lang))}">
      <article class="kpi-card">
        <span class="kpi-label">${escapeHtml(t('kpiCrawlTitle', lang))}</span>
        <strong class="kpi-value">${n(crawl.successfulPages)}</strong>
        <span class="kpi-sub">${escapeHtml(formatPercent(Number(crawl.coveragePercent || 0), lang))} · ${escapeHtml(t('kpiCrawlSub', lang))} (${n(crawl.inScope)})</span>
        <div class="card-foot">${freshnessBadgeHtml(crawlDateIso, lang, 'crawl-review')}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${escapeHtml(t('kpiLabeledTitle', lang))}</span>
        <strong class="kpi-value">${n(labeledMessages)}</strong>
        <span class="kpi-sub">${escapeHtml(t('kpiLabeledSub', lang))}</span>
        <div class="card-foot">${freshnessBadgeHtml(sampleDateIso, lang, 'snapshot')}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${escapeHtml(labeling.replayReview == null ? t('kpiBacklogTitle', lang) : (lang === 'fa' ? 'نیازمند بازبینی در بازپخش' : 'Review routing replay'))}</span>
        <strong class="kpi-value">${n(reviewQueueCount)}</strong>
        <span class="kpi-sub">${escapeHtml(labeling.replayReview == null ? t('kpiBacklogSub', lang) : (lang === 'fa' ? 'نسخه ' : 'Rules v') + labeling.reviewRulesVersion + (lang === 'fa' ? ' · صف قبلی ' : ' · Original queue ') + n(labeling.humanReview || 0))}</span>
        <div class="card-foot">${freshnessBadgeHtml(sampleDateIso, lang, 'review-queue')}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${escapeHtml(t('kpiCostTitle', lang))}</span>
        <strong class="kpi-value" dir="ltr">$${costUsd.toFixed(4)}</strong>
        <span class="kpi-sub">${escapeHtml(t('kpiCostSub', lang))} (Cohere: $${cohereUsd.toFixed(5)})</span>
        <div class="card-foot">${freshnessBadgeHtml(sampleDateIso, lang, 'ledger')}</div>
      </article>
    </section>

    <section class="card">
      <div class="card-head">
        <div>
          <h2>${escapeHtml(t('secDatasets', lang))}</h2>
          <p class="card-sub">${escapeHtml(t('secDatasetsSub', lang))}</p>
        </div>
        ${freshnessBadgeHtml(catalogDateIso, lang, 'catalog.json')}
      </div>
      <div class="dataset-grid">
        ${(catalog?.datasets || []).map(ds => `
          <article class="dataset-card">
            <div class="dataset-card-head">
              <strong>${escapeHtml(lang === 'fa' ? ds.titleFa : ds.titleEn)}</strong>
              ${statusBadge(ds.status, lang)}
            </div>
            <p class="dataset-note">${escapeHtml(lang === 'fa' ? ds.noteFa : ds.noteEn)}</p>
            <ul class="kv-list">
              ${ds.metrics.map(m => `
                <li>
                  <span>${escapeHtml(lang === 'fa' ? m.labelFa : m.labelEn)}</span>
                  <strong>${escapeHtml(formatMetricVal(m.value, lang))}</strong>
                </li>
              `).join('')}
            </ul>
            <div class="card-foot">
              ${freshnessBadgeHtml(datasetDate(ds.id), lang, ds.file)}
              <a class="btn btn-sm" href="${mapDatasetHref(ds.id)}">${escapeHtml(t('openPage', lang))}</a>
            </div>
          </article>
        `).join('')}
      </div>
    </section>

    <div class="two-col">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('secTrend', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('secTrendSub', lang))}</p>
          </div>
          <div class="chart-toggle" role="group" aria-label="${escapeHtml(t('secTrend', lang))}">
            <button type="button" data-chart-mode="hourly" class="${chartMode === 'hourly' ? 'active' : ''}">${escapeHtml(t('btnHourly', lang))}</button>
            <button type="button" data-chart-mode="cumulative" class="${chartMode === 'cumulative' ? 'active' : ''}">${escapeHtml(t('btnCumulative', lang))}</button>
          </div>
        </div>
        <div class="chart-host">${renderTimelineSvg(timeline, lang)}</div>
        <div class="card-foot">
          ${freshnessBadgeHtml(sampleDateIso, lang, 'snapshot.json')}
          <span>${n(timeline.length)} ${lang === 'fa' ? 'بازهٔ زمانی' : 'time buckets'}</span>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('secCoverage', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('secCoverageSub', lang))}</p>
          </div>
        </div>
        <ul class="kv-list">
          <li><span>${escapeHtml(t('discoveredUrls', lang))}</span><strong>${n(crawl.discovered)}</strong></li>
          <li><span>${escapeHtml(t('inScopeUrls', lang))}</span><strong>${n(crawl.inScope)}</strong></li>
          <li><span>${escapeHtml(t('completed', lang))}</span><strong>${n(crawl.statuses?.completed ?? crawl.successfulPages)}</strong></li>
          <li><span>${escapeHtml(t('pending', lang))}</span><strong>${n(crawl.statuses?.pending)}</strong></li>
          <li><span>${escapeHtml(t('failed', lang))}</span><strong>${n(crawl.statuses?.failed)}</strong></li>
          <li><span>${escapeHtml(t('topicsDiscovered', lang))}</span><strong>${n(crawl.topics?.topics_discovered)}</strong></li>
          <li><span>${escapeHtml(t('topicPagesStored', lang))}</span><strong>${n((crawl.topics?.topics_with_first_ten_pages || 0) + (crawl.topics?.shorter_topics_complete || 0))}</strong></li>
        </ul>
        <div class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:${Math.min(100, Number(crawl.coveragePercent || 0)).toFixed(1)}%"></span></div>
        <div class="card-foot">
          ${freshnessBadgeHtml(crawlDateIso, lang, 'crawl-review.json')}
          <a href="./crawl.html">${escapeHtml(t('quickCrawl', lang))}</a>
        </div>
      </section>
    </div>

    <div class="two-col">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('secContent', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('secContentSub', lang))}</p>
          </div>
          <input type="search" id="content-filter" class="input" style="max-width:220px;" value="${escapeHtml(contentQuery)}" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" aria-label="${escapeHtml(t('searchPlaceholder', lang))}" />
        </div>
        ${filteredCats.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${escapeHtml(t('thCategory', lang))}</th>
                  <th>${lang === 'fa' ? 'تعداد' : 'Count'}</th>
                  <th>${lang === 'fa' ? 'سهم' : 'Share'}</th>
                </tr>
              </thead>
              <tbody>
                ${filteredCats.slice(0, 12).map(c => {
                  const pct = labeledMessages > 0 ? (c.count / labeledMessages) * 100 : 0;
                  return `<tr>
                    <td><strong>${escapeHtml(c.label)}</strong></td>
                    <td>${n(c.count)}</td>
                    <td style="min-width:120px;">
                      <div>${escapeHtml(formatPercent(pct, lang))}</div>
                      <div class="bar-track"><span class="bar-fill" style="width:${Math.min(100, pct).toFixed(1)}%"></span></div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `<p class="card-sub">${lang === 'fa' ? 'دسته‌بندی مطابق جستجو در نمونهٔ فعلی یافت نشد.' : 'No categories match the current filter.'}</p>`}
        <div class="card-foot">
          ${freshnessBadgeHtml(sampleDateIso, lang, 'snapshot.json')}
          <a href="./review.html#annotate">${escapeHtml(t('quickAnnotate', lang))}</a>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('secCost', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('secCostSub', lang))}</p>
          </div>
        </div>
        <ul class="kv-list">
          <li><span>${lang === 'fa' ? 'سقف هزینهٔ برچسب‌گذاری تاریخی' : 'Historical labeling ceiling'}</span><strong dir="ltr">$${costUsd.toFixed(4)} / $${budgetUsd.toFixed(2)}</strong></li>
          <li><span>${lang === 'fa' ? 'مدل گزارش‌شدهٔ برچسب‌گذاری' : 'Reported labeling model'}</span><strong class="mono">${escapeHtml(labeling.reportedModel || '—')}</strong></li>
          <li><span>${lang === 'fa' ? 'هزینهٔ پایلوت Cohere Embed v4 (۱٬۰۰۰ پیام)' : 'Cohere Embed v4 pilot (1,000 msgs)'}</span><strong dir="ltr">$${cohereUsd.toFixed(6)}</strong></li>
          <li><span>${lang === 'fa' ? 'مشارکت‌کنندگان مشاهده‌شده در نمونه' : 'Contributors observed in sample'}</span><strong>${n(labeling.contributors)}</strong></li>
          <li><span>${lang === 'fa' ? 'تصمیم‌های خط لوله حذف (عملیاتی)' : 'Exclusion pipeline decisions (operational)'}</span><strong>${n(twoPipelines?.decisions)} (${n(twoPipelines?.excluded)} ${lang === 'fa' ? 'حذف' : 'excluded'})</strong></li>
        </ul>
        ${confidenceRows.length ? `
          <h3 style="margin:8px 0 0;font-size:14px;">${escapeHtml(t('secReview', lang))}</h3>
          <ul class="kv-list">
            ${confidenceRows.map(r => `<li><span>${escapeHtml(r.label)}</span><strong>${n(r.count)}</strong></li>`).join('')}
          </ul>
        ` : ''}
        <div class="card-foot">
          ${freshnessBadgeHtml(sampleDateIso, lang, 'snapshot + two_pipelines')}
        </div>
      </section>
    </div>

    <section class="card">
      <div class="card-head">
        <div>
          <h2>${escapeHtml(t('secLimits', lang))}</h2>
        </div>
      </div>
      <ul class="limit-list">
        <li>${lang === 'fa'
          ? 'دادهٔ طلایی انسانی هنوز صفر است؛ هیچ معیار دقتی تا پایان برچسب‌گذاری مستقل گزارش نمی‌شود.'
          : 'Human gold set currently has 0 adjudicated rows; no production accuracy metric is claimed until human annotation finishes.'}</li>
        <li>${lang === 'fa'
          ? 'زمان دریافت خزش (captured_at) برابر با زمان انتشار اصلی مطلب توسط کاربر نیست.'
          : 'Crawler capture timestamps reflect fetch time, not the original user publish time.'}</li>
        <li>${lang === 'fa'
          ? 'حذف محتوای سیاسی/مذهبی صرفاً در پایگاه مشتق‌شده انجام می‌شود و هیچ ردیفی از پایگاه خزش پاک نمی‌شود.'
          : 'Political/religious exclusion writes to a separate derived store and never deletes crawled source rows.'}</li>
        <li>${lang === 'fa'
          ? 'هر کارت که تاریخ دادهٔ آن قدیمی‌تر از ۷ روز باشد به صورت خودکار با برچسب نارنجی «دادهٔ قدیمی» علامت‌گذاری می‌شود.'
          : 'Any card whose source snapshot is older than 7 days is automatically flagged with an amber stale-data badge.'}</li>
      </ul>
      <div class="app-footer">
        <span>${escapeHtml(t('brand', lang))} · ${escapeHtml(t('aggregateOnly', lang))}</span>
        <span>${escapeHtml(t('dataDate', lang))}: ${escapeHtml(formatWhen(crawlDateIso, lang))}</span>
      </div>
    </section>
  `;

  // Bind interactions
  document.getElementById('btn-print')?.addEventListener('click', () => window.print());
  document.getElementById('btn-refresh')?.addEventListener('click', () => void loadAll());
  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ crawl, snapshot: snap, catalog, twoPipelines }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ninisite-overview-aggregate.json';
    a.click();
    URL.revokeObjectURL(url);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-chart-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartMode = btn.dataset.chartMode === 'cumulative' ? 'cumulative' : 'hourly';
      render(getLang());
    });
  });
  const filterInput = document.getElementById('content-filter') as HTMLInputElement | null;
  filterInput?.addEventListener('input', () => {
    contentQuery = filterInput.value;
    const pos = filterInput.selectionStart ?? contentQuery.length;
    render(getLang());
    const next = document.getElementById('content-filter') as HTMLInputElement | null;
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function loadAll(): Promise<void> {
  // Render published static snapshots immediately so the UI appears in <50ms.
  const [staticCrawl, staticSnap, staticCatalog, staticTwo, staticModel] = await Promise.all([
    fetchJson<CrawlReview>('./data/crawl-review.json'),
    fetchJson<Snapshot>('./data/snapshot.json'),
    fetchJson<Catalog>('./data/catalog.json'),
    fetchJson<TwoPipelines>('./data/two_pipelines.json'),
      fetchJson<ModelReview>('./data/model-review.json'),
  ]);
  crawlLive = staticCrawl;
  modelReview = staticModel;
  snap = staticSnap || {};
  catalog = staticCatalog;
  twoPipelines = staticTwo;
  render(getLang());

  // Then silently upgrade with live SQLite data if local server is running.
  const liveCrawl = await fetchJson<CrawlReview>('./api/crawl-review');
  if (liveCrawl) {
    localOnline = true;
    crawlLive = liveCrawl;
    render(getLang());
  }
}

bootI18n();
onLangChange(lang => render(lang));
void loadAll();
