import {
  bootI18n, escapeHtml, formatNumber, formatPercent, formatWhen, freshnessBadgeHtml,
  getLang, onLangChange, t, type Lang,
} from './i18n.js';
import { renderShell } from './shell.js';

type Category = {
  id: string;
  nameFa: string;
  parentId: string | null;
  activationPolicy: string;
  descriptionFa: string;
  keywords?: string[];
};

type RefMethod = {
  id: string;
  status: string;
  n?: number;
  precision?: number;
  recall?: number;
  macroF1?: number;
  exactMatch?: number;
  coverage?: number;
};

type SegData = {
  generatedAt?: string;
  taxonomyVersion?: string;
  keywordsStatus?: string;
  limitations?: string[];
  categories?: Category[];
  run?: {
    records?: number;
    evaluationComplete?: boolean;
    embeddingModel?: string;
    labelingModel?: string;
    referenceGates?: {
      basis?: string;
      referenceModel?: string;
      directModel?: string;
      selectedMethod?: string;
      testN?: number;
      measuredUsd?: number;
      methods?: RefMethod[];
    };
  };
};

type MethodGeom = { clusters?: number; noiseRate?: number | null; silhouetteExcludedNoise?: number | null };
type WorkspaceData = {
  comparison?: {
    runId: string;
    messages: number;
    splits: Record<string, number>;
    methods: Record<string, { kmeans?: MethodGeom; hdbscan?: MethodGeom; measuredUsd?: number; cacheHits?: number }>;
  } | null;
};

type ClusterItem = {
  cluster_id: string;
  algorithm?: string;
  members?: number;
  label?: string;
  review_action?: string;
  central_excerpt?: string;
  boundary_excerpt?: string;
  central_distance?: number;
  boundary_distance?: number;
};

type BrandItem = {
  brand_id?: string;
  name_fa?: string;
  canonical_name?: string;
  category?: string;
  review_action?: string;
};

type TopicResearch = {
  version?: string;
  status?: string;
  extracted_messages?: number;
  assessed_unique?: number;
  human_evaluated?: boolean;
  incremental_usd?: number;
  methods?: Record<string, unknown>;
};

let seg: SegData | null = null;
let twoPipelines: Record<string, unknown> | null = null;
let workspace: WorkspaceData | null = null;
let clusters: ClusterItem[] = [];
let brands: BrandItem[] = [];
let research: TopicResearch | null = null;
let localOnline = false;
let algo: 'kmeans' | 'hdbscan' = 'kmeans';
let clusterModelFilter: 'all' | 'cohere' | 'tfidf' = 'all';
let clusterSearch = '';
let catSearch = '';

const host = document.getElementById('topics-app')!;

function runDateFromId(runId?: string): string | null {
  if (!runId) return null;
  const m = /^embed-v4-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/.exec(runId);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : null;
}

function policyBadge(policy: string, lang: Lang): string {
  if (policy === 'contextual_only') {
    return `<span class="badge warn">${lang === 'fa' ? 'فقط بافت محتوا' : 'Contextual only'}</span>`;
  }
  if (policy === 'eligible_if_permitted') {
    return `<span class="badge ok">${lang === 'fa' ? 'واجد شرایط (با مجوز)' : 'Eligible if permitted'}</span>`;
  }
  return `<span class="badge">${escapeHtml(policy)}</span>`;
}

function render(lang: Lang = getLang()): void {
  document.title = t('topicsTitle', lang);
  renderShell({
    active: 'topics',
    lang,
    modeKind: localOnline ? 'online' : 'static',
    modeText: localOnline ? t('localConnected', lang) : t('staticMode', lang),
  });

  const n = (v: number | undefined | null) => formatNumber(Number(v || 0), lang);
  const pct = (v: number | null | undefined) => (typeof v === 'number' ? formatPercent(v * 100, lang) : '—');
  const dec = (v: number | null | undefined) =>
    typeof v === 'number' ? new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: 3 }).format(v) : '—';

  const segIso = seg?.generatedAt || null;
  const cmp = workspace?.comparison || null;
  const cmpRunId = cmp?.runId || String((twoPipelines?.embedding as { latestComparison?: { runId?: string } } | undefined)?.latestComparison?.runId || '');
  const cmpIso = runDateFromId(cmpRunId) || segIso;

  const cohereMethod = cmp?.methods?.['cohere-embed-v4'];
  const tfidfMethod = cmp?.methods?.['local-tfidf-svd-v1'];
  const cohereGeom = cohereMethod?.[algo];
  const tfidfGeom = tfidfMethod?.[algo];

  const staticNoise = (twoPipelines?.embedding as { latestComparison?: { hdbscanNoise?: { cohere?: number; localTfidf?: number } } } | undefined)?.latestComparison?.hdbscanNoise;

  const cats = (seg?.categories || []).filter(c => {
    const q = catSearch.trim().toLocaleLowerCase();
    if (!q) return true;
    return [c.id, c.nameFa, c.descriptionFa, ...(c.keywords || [])].some(v => String(v).toLocaleLowerCase().includes(q));
  });

  const visibleClusters = clusters.filter(c => {
    const isCohere = c.cluster_id.startsWith('comparison-cohere-');
    if (clusterModelFilter === 'cohere' && !isCohere) return false;
    if (clusterModelFilter === 'tfidf' && isCohere) return false;
    const q = clusterSearch.trim().toLocaleLowerCase();
    if (!q) return true;
    return [c.cluster_id, c.label || '', c.central_excerpt || '', c.boundary_excerpt || ''].some(v => v.toLocaleLowerCase().includes(q));
  });

  const refMethods = seg?.run?.referenceGates?.methods || [];

  host.className = '';
  host.innerHTML = `
    <section class="page-hero">
      <div class="page-hero-copy">
        <div class="eyebrow">${escapeHtml(t('topicsEyebrow', lang))}</div>
        <h1>${escapeHtml(t('topicsH1', lang))}</h1>
        <p>${escapeHtml(t('topicsLead', lang))}</p>
      </div>
      <div class="hero-meta">
        <span>${lang === 'fa' ? 'نسخهٔ درخت موضوعی' : 'Taxonomy version'}</span>
        <strong>${escapeHtml(seg?.taxonomyVersion || 'v0.1')} · ${n(seg?.categories?.length)} ${lang === 'fa' ? 'دسته' : 'categories'}</strong>
        ${freshnessBadgeHtml(segIso, lang, 'segmentation.json')}
        <span class="badge warn">${escapeHtml(t('statusNotReady', lang))}</span>
      </div>
    </section>

    <section class="alert-banner warn">
      <strong>${lang === 'fa' ? 'وضعیت ارزیابی: هنوز دادهٔ طلایی انسانی وارد نشده است' : 'Evaluation status: human gold set is still pending'}</strong>
      <p>${lang === 'fa'
        ? 'تجمیع پروفایل کاربر (Audience Activation) به تعویق افتاده است. برچسب خوشه‌ها فقط پس از تایید بازبین انسانی به اعضا نسبت داده می‌شوند.'
        : 'User-level audience activation remains deferred. Cluster labels propagate to members only after stored human review.'}</p>
    </section>

    <section class="kpi-grid">
      <article class="kpi-card">
        <span class="kpi-label">${lang === 'fa' ? 'رکوردهای بخش‌بندی' : 'Segmentation records'}</span>
        <strong class="kpi-value">${n(seg?.run?.records)}</strong>
        <span class="kpi-sub">${lang === 'fa' ? 'نمونهٔ آزمایشی (TF-IDF + SVD)' : 'Pilot run (TF-IDF + SVD)'}</span>
        <div class="card-foot">${freshnessBadgeHtml(segIso, lang, 'segmentation')}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${lang === 'fa' ? 'پیام‌های مقایسهٔ بردار' : 'Embedding comparison cohort'}</span>
        <strong class="kpi-value">${n(cmp?.messages ?? 1000)}</strong>
        <span class="kpi-sub">Cohere Embed v4 vs TF-IDF</span>
        <div class="card-foot">${freshnessBadgeHtml(cmpIso, lang, 'embed-v4')}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${lang === 'fa' ? 'خوشه‌های آمادهٔ بررسی' : 'Inspectable clusters'}</span>
        <strong class="kpi-value">${n(clusters.length)}</strong>
        <span class="kpi-sub">${localOnline ? (lang === 'fa' ? 'بارگذاری‌شده از سرور محلی' : 'Loaded from local server') : (lang === 'fa' ? 'برای نمونه‌های متنی، سرور محلی لازم است' : 'Start local server for cluster excerpts')}</span>
        <div class="card-foot">${freshnessBadgeHtml(cmpIso, lang)}</div>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">${lang === 'fa' ? 'برندهای بذر ثبت‌شده' : 'Registered seed brands'}</span>
        <strong class="kpi-value">${n(brands.length)}</strong>
        <span class="kpi-sub">${lang === 'fa' ? 'فهرست توسعه (نیازمند بازبینی)' : 'Development brand list (needs review)'}</span>
        <div class="card-foot">${freshnessBadgeHtml(cmpIso, lang, 'brand-v1')}</div>
      </article>
    </section>

    <div class="two-col">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('secClusterCompare', lang))}</h2>
            <p class="card-sub">${lang === 'fa' ? 'مقایسهٔ هندسهٔ خوشه‌بندی روی مجموعهٔ ثابت ۱٬۰۰۰ پیام واجد شرایط.' : 'Clustering geometry comparison on the fixed 1,000 eligible message cohort.'}</p>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn btn-sm ${algo === 'kmeans' ? 'btn-primary' : ''}" data-algo="kmeans">K-means</button>
            <button type="button" class="btn btn-sm ${algo === 'hdbscan' ? 'btn-primary' : ''}" data-algo="hdbscan">HDBSCAN</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${lang === 'fa' ? 'مدل بردار' : 'Embedding model'}</th>
                <th>${lang === 'fa' ? 'خوشه‌ها' : 'Clusters'}</th>
                <th>${lang === 'fa' ? 'نرخ نویز' : 'Noise rate'}</th>
                <th>${lang === 'fa' ? 'سیلوئت (بدون نویز)' : 'Silhouette'}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Cohere Embed v4</strong></td>
                <td>${cohereGeom?.clusters != null ? n(cohereGeom.clusters) : '—'}</td>
                <td>${cohereGeom ? pct(cohereGeom.noiseRate) : (algo === 'hdbscan' ? pct(staticNoise?.cohere) : '—')}</td>
                <td>${dec(cohereGeom?.silhouetteExcludedNoise)}</td>
              </tr>
              <tr>
                <td><strong>TF-IDF + SVD</strong></td>
                <td>${tfidfGeom?.clusters != null ? n(tfidfGeom.clusters) : '—'}</td>
                <td>${tfidfGeom ? pct(tfidfGeom.noiseRate) : (algo === 'hdbscan' ? pct(staticNoise?.localTfidf) : '—')}</td>
                <td>${dec(tfidfGeom?.silhouetteExcludedNoise)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="card-foot">
          ${freshnessBadgeHtml(cmpIso, lang, cmpRunId || 'two_pipelines.json')}
          <a href="./review.html#queue">${lang === 'fa' ? 'بازبینی خوشه‌ها' : 'Review clusters'}</a>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('secTopicResearch', lang))}</h2>
            <p class="card-sub">${lang === 'fa' ? 'مقایسهٔ روش‌های مرجع (مدل مرجع، نه طلای انسانی) و وضعیت بنچمارک موضوعی.' : 'Reference-model method comparison (not human gold) and topic-modeling benchmark status.'}</p>
          </div>
          ${freshnessBadgeHtml(segIso, lang, 'topic-research.json')}
        </div>
        ${research ? `
          <div class="alert-banner ${research.human_evaluated ? 'ok' : 'warn'}">
            <strong>${lang === 'fa' ? 'وضعیت آزمایش موضوعی:' : 'Topic benchmark status:'} ${escapeHtml(research.status || '—')}</strong>
            <p>${lang === 'fa'
              ? `${n(research.extracted_messages)} پیام استخراج‌شده · ${n(research.assessed_unique)} پیام ارزیابی‌شده توسط انسان. پس از تکمیل برچسب‌گذاری انسانی، آزمایش کامل PDDP / TopicMerge / TopicGPT بازگشایی می‌شود.`
              : `${n(research.extracted_messages)} extracted messages · ${n(research.assessed_unique)} human-assessed. Full PDDP / TopicMerge / TopicGPT benchmark unlocks once human annotation completes.`}</p>
          </div>
        ` : ''}
        ${refMethods.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${lang === 'fa' ? 'روش' : 'Method'}</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>Macro-F1</th>
                  <th>${lang === 'fa' ? 'پوشش' : 'Coverage'}</th>
                </tr>
              </thead>
              <tbody>
                ${refMethods.map(m => `
                  <tr>
                    <td><strong class="mono">${escapeHtml(m.id)}</strong></td>
                    <td>${pct(m.precision)}</td>
                    <td>${pct(m.recall)}</td>
                    <td>${pct(m.macroF1)}</td>
                    <td>${pct(m.coverage)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
      </section>
    </div>

    <section class="card">
      <div class="card-head">
        <div>
          <h2>${escapeHtml(t('secClusters', lang))}</h2>
          <p class="card-sub">${lang === 'fa'
            ? 'خوشه‌های کشف‌شده همراه با نمونهٔ مرکزی، نمونهٔ مرزی و وضعیت بازبینی. برای ثبت برچسب نهایی به بخش برچسب و بازبینی بروید.'
            : 'Discovered clusters with central/boundary examples and review status. Record final cluster labels in Labels & Review.'}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input type="search" id="t-cluster-search" class="input" style="max-width:220px;" value="${escapeHtml(clusterSearch)}" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" />
          <select id="t-cluster-model" class="select" style="width:auto;">
            <option value="all" ${clusterModelFilter === 'all' ? 'selected' : ''}>${lang === 'fa' ? 'همهٔ مدل‌ها' : 'All models'}</option>
            <option value="cohere" ${clusterModelFilter === 'cohere' ? 'selected' : ''}>Cohere Embed v4</option>
            <option value="tfidf" ${clusterModelFilter === 'tfidf' ? 'selected' : ''}>TF-IDF + SVD</option>
          </select>
        </div>
      </div>

      ${visibleClusters.length ? `
        <div class="two-col">
          ${visibleClusters.slice(0, 16).map(cl => {
            const isCohere = cl.cluster_id.startsWith('comparison-cohere-');
            return `
              <article class="card" style="box-shadow:none;background:var(--surface-alt);">
                <div class="card-head">
                  <div>
                    <h3 style="font-size:14.5px;">${escapeHtml(cl.label || (lang === 'fa' ? 'خوشهٔ نام‌گذاری‌نشده (provisional)' : 'Unlabeled cluster (provisional)'))}</h3>
                    <span class="mono" style="color:var(--ink-faint);">${escapeHtml(cl.cluster_id)}</span>
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    <span class="badge teal">${isCohere ? 'Cohere' : 'TF-IDF'}</span>
                    <span class="badge">${escapeHtml(cl.algorithm || 'kmeans')}</span>
                    <span class="badge">${n(cl.members)} ${lang === 'fa' ? 'عضو' : 'members'}</span>
                    <span class="badge ${cl.review_action ? 'ok' : 'warn'}">${escapeHtml(cl.review_action || (lang === 'fa' ? 'نیازمند بازبینی' : 'pending'))}</span>
                  </div>
                </div>
                ${cl.central_excerpt ? `<p style="margin:0;font-size:13.2px;"><strong>${lang === 'fa' ? 'نمونهٔ مرکزی:' : 'Central:'}</strong> ${escapeHtml(cl.central_excerpt)}</p>` : ''}
                ${cl.boundary_excerpt ? `<p style="margin:0;font-size:12.6px;color:var(--ink-soft);"><strong>${lang === 'fa' ? 'نمونهٔ مرزی:' : 'Boundary:'}</strong> ${escapeHtml(cl.boundary_excerpt)}</p>` : ''}
              </article>
            `;
          }).join('')}
        </div>
      ` : `
        <p class="card-sub">${localOnline
          ? (lang === 'fa' ? 'خوشه‌ای مطابق این فیلتر یافت نشد.' : 'No clusters match this filter.')
          : (lang === 'fa' ? 'برای مشاهدهٔ نمونه‌های متنی خوشه‌ها، سرور محلی (npm run review) را اجرا کنید.' : 'Run the local server (npm run review) to browse cluster example excerpts.')}</p>
      `}
      <div class="card-foot">
        ${freshnessBadgeHtml(cmpIso, lang, cmpRunId || 'clusters')}
        <a class="btn btn-sm" href="./review.html#queue">${lang === 'fa' ? 'بازبینی خوشه‌ها در صف' : 'Open cluster review queue'}</a>
      </div>
    </section>

    <div class="two-col">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('secTaxonomy', lang))}</h2>
            <p class="card-sub">${lang === 'fa' ? 'دسته‌های تجاری پیشنهادی همراه با سیاست فعال‌سازی و کلیدواژه‌های بذر (تاییدنشده).' : 'Seed commercial categories with activation policy and unverified seed keywords.'}</p>
          </div>
          <input type="search" id="t-cat-search" class="input" style="max-width:210px;" value="${escapeHtml(catSearch)}" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" />
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${lang === 'fa' ? 'دسته' : 'Category'}</th>
                <th>${lang === 'fa' ? 'سیاست' : 'Policy'}</th>
                <th>${lang === 'fa' ? 'کلیدواژه‌های بذر' : 'Seed keywords'}</th>
              </tr>
            </thead>
            <tbody>
              ${cats.map(c => `
                <tr>
                  <td><strong>${escapeHtml(c.nameFa)}</strong><div class="mono" style="color:var(--ink-faint);">${escapeHtml(c.id)}</div></td>
                  <td>${policyBadge(c.activationPolicy, lang)}</td>
                  <td style="font-size:12.5px;color:var(--ink-soft);">${escapeHtml((c.keywords || []).join('، ') || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="card-foot">${freshnessBadgeHtml(segIso, lang, 'taxonomy.yaml')}</div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('secBrands', lang))}</h2>
            <p class="card-sub">${lang === 'fa' ? 'فهرست اولیهٔ برندها برای تشخیص دقیق در متن فارسی (نیازمند ارزیابی با برچسب انسانی).' : 'Development brand list for Persian mention matching (requires human evaluation).'}</p>
          </div>
          ${freshnessBadgeHtml(cmpIso, lang, 'brand-v1')}
        </div>
        ${brands.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>${lang === 'fa' ? 'نام برند' : 'Brand'}</th><th>${lang === 'fa' ? 'دسته' : 'Category'}</th><th>${lang === 'fa' ? 'وضعیت' : 'Status'}</th></tr></thead>
              <tbody>
                ${brands.slice(0, 25).map(b => `
                  <tr>
                    <td><strong>${escapeHtml(b.name_fa || b.canonical_name || b.brand_id || '—')}</strong></td>
                    <td>${escapeHtml(b.category || '—')}</td>
                    <td><span class="badge ${b.review_action ? 'ok' : 'warn'}">${escapeHtml(b.review_action || (lang === 'fa' ? 'در انتظار' : 'pending'))}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<p class="card-sub">${lang === 'fa' ? 'برای مشاهدهٔ فهرست تفصیلی برندهای محلی، سرور محلی را اجرا کنید یا از تب برچسب و بازبینی استفاده کنید.' : 'Start the local server to inspect the full brand seed queue.'}</p>`}
        <div class="app-footer">
          <span>${escapeHtml(t('brand', lang))} · ${escapeHtml(t('navTopics', lang))}</span>
          <span>${escapeHtml(t('dataDate', lang))}: ${escapeHtml(formatWhen(segIso, lang))}</span>
        </div>
      </section>
    </div>
  `;

  host.querySelectorAll<HTMLButtonElement>('[data-algo]').forEach(btn => {
    btn.addEventListener('click', () => {
      algo = btn.dataset.algo === 'hdbscan' ? 'hdbscan' : 'kmeans';
      render(getLang());
    });
  });

  const clSearch = host.querySelector<HTMLInputElement>('#t-cluster-search');
  clSearch?.addEventListener('input', () => {
    clusterSearch = clSearch.value;
    const pos = clSearch.selectionStart ?? clusterSearch.length;
    render(getLang());
    const next = host.querySelector<HTMLInputElement>('#t-cluster-search');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });

  const clModel = host.querySelector<HTMLSelectElement>('#t-cluster-model');
  clModel?.addEventListener('change', () => {
    clusterModelFilter = (clModel.value as 'all' | 'cohere' | 'tfidf') || 'all';
    render(getLang());
  });

  const cSearch = host.querySelector<HTMLInputElement>('#t-cat-search');
  cSearch?.addEventListener('input', () => {
    catSearch = cSearch.value;
    const pos = cSearch.selectionStart ?? catSearch.length;
    render(getLang());
    const next = host.querySelector<HTMLInputElement>('#t-cat-search');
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

async function boot(): Promise<void> {
  bootI18n();
  onLangChange(lang => render(lang));
  // Render static data immediately so page loads instantaneously.
  const [segData, tpData, trData] = await Promise.all([
    fetchJson<SegData>('./data/segmentation.json'),
    fetchJson<Record<string, unknown>>('./data/two_pipelines.json'),
    fetchJson<TopicResearch>('./data/topic-research.json'),
  ]);
  seg = segData;
  twoPipelines = tpData;
  research = trData;
  render(getLang());

  // Then upgrade with live local workspace & cluster/brand queues.
  const wsData = await fetchJson<WorkspaceData>('./api/pipeline-review/workspace');
  if (wsData) {
    localOnline = true;
    workspace = wsData;
    render(getLang());
    const [clPayload, brPayload] = await Promise.all([
      fetchJson<ClusterItem[] | { items?: ClusterItem[] }>('./api/pipeline-review/queue?kind=clusters&limit=200'),
      fetchJson<BrandItem[] | { items?: BrandItem[] }>('./api/pipeline-review/queue?kind=brands&limit=200'),
    ]);
    clusters = Array.isArray(clPayload) ? clPayload : (Array.isArray(clPayload?.items) ? clPayload.items : []);
    brands = Array.isArray(brPayload) ? brPayload : (Array.isArray(brPayload?.items) ? brPayload.items : []);
    render(getLang());
  }
}

void boot();
