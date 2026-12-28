import { AnnotationWorkbench } from './annotation.js';
import { hybridHtml, type HybridResult } from './classification-view.js';
import {
  bootI18n, categoryLabel, escapeHtml, exclusionLabel, formatNumber, formatWhen,
  freshnessBadgeHtml, getLang, highlightExcerpt, onLangChange, t, type Lang,
} from './i18n.js';
import { compileLexicon, matchTerms, type Lexicon, type TagHit } from './keywords.js';
import { renderShell } from './shell.js';

type TabId = 'queue' | 'annotate' | 'detector' | 'classifier';
type QueueKind = 'exclusion' | 'clusters' | 'tags' | 'keywords' | 'brands';
type Field = string | number | boolean | string[] | null | undefined;
type Item = Record<string, Field>;

type Flag = {
  topic_id?: string | null;
  page_number?: number;
  category: string;
  term: string;
  severity: string;
  title?: string;
  snippet?: string;
  url?: string;
};

type ScanPayload = {
  run?: { id: string; started_at?: string; finished_at?: string | null; page_depth?: number; lexicon_version?: string; statistics?: Record<string, number> } | null;
  scan?: Record<string, unknown>;
  flags?: Flag[];
  by_category?: Record<string, number>;
  by_severity?: Record<string, number>;
};

let activeTab: TabId = 'queue';
let localOnline = false;
let twoPipelinesDate: string | null = null;
let twoPipelinesData: Record<string, unknown> | null = null;

// Queue state (U6)
let queueKind: QueueKind = 'exclusion';
let queueItems: Item[] = [];
let queueSelectedId = '';
let queueSearch = '';
let queuePage = 0;
let queueReviewer = '';
let queueNotice = '';
let queueNoticeTone: '' | 'ok' | 'warn' | 'danger' = '';
let queueWorkspace: { exclusionCategories?: string[]; topicCategories?: Array<{ id: string; name: string }>; brandCategories?: Array<{ id: string; name: string }> } = {};
const QUEUE_PAGE_SIZE = 8;

// Detector state (U7)
let lexicon: Lexicon | null = null;
let detectorText = '';
let detectorHits: TagHit[] = [];
let hybridRes: HybridResult | null = null;
let hybridMsg = '';
let scanData: ScanPayload | null = null;
let flagFilter = '';
let flagCatFilter = 'all';
let scanStatusMsg = '';

// Classifier records state
let classStatus: Record<string, unknown> | null = null;
let classRecords: Array<{ id: number; source_url: string | null; redacted_text: string; annotation_status: string | null; result?: { topics?: string[]; safety?: string[]; priority?: string; policy_assessment?: string } }> = [];
let classSearch = '';

const panelQueue = document.getElementById('panel-queue')!;
const panelAnnotate = document.getElementById('panel-annotate')!;
const panelDetector = document.getElementById('panel-detector')!;
const panelClassifier = document.getElementById('panel-classifier')!;
const heroMeta = document.getElementById('review-hero-meta')!;

try { queueReviewer = sessionStorage.getItem('pipeline-reviewer') || 'reviewer_a'; } catch { queueReviewer = 'reviewer_a'; }

const annotator = new AnnotationWorkbench(panelAnnotate, () => activeTab === 'annotate');

function textVal(v: Field): string {
  return Array.isArray(v) ? v.join(' · ') : String(v ?? '');
}

function itemId(item: Item): string {
  return textVal(item.cluster_id ?? item.tag_id ?? item.candidate_id ?? item.message_id ?? item.brand_id);
}

function itemEvidenceTerms(item: Item): string[] {
  const out: string[] = [];
  if (Array.isArray(item.evidence)) out.push(...item.evidence.map(String));
  else if (typeof item.evidence === 'string' && item.evidence) out.push(item.evidence);
  if (typeof item.keyword === 'string' && item.keyword) out.push(item.keyword);
  if (typeof item.name_fa === 'string' && item.name_fa) out.push(item.name_fa);
  if (typeof item.canonical_name === 'string' && item.canonical_name) out.push(item.canonical_name);
  return out;
}

function reviewReasonText(item: Item, lang: Lang): string {
  const fail = String(item.failure_reason || '');
  if (fail === 'keyword_hit_is_not_a_decision') {
    return lang === 'fa' ? 'دلیل بازبینی: برخورد کلیدواژه (نیازمند بررسی زمینه)' : 'Reason: keyword hit (context check needed)';
  }
  if (fail) return `${t('reasonFailure', lang)}: ${fail}`;
  if (queueKind === 'clusters') return t('reasonCluster', lang);
  const src = String(item.decision_source || '');
  if (src.includes('keyword') || src.includes('candidate') || itemEvidenceTerms(item).length > 0) return t('reasonKeyword', lang);
  return t('reasonModel', lang);
}

function selectTab(tab: TabId, pushHash = true): void {
  activeTab = tab;
  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(btn => {
    btn.setAttribute('aria-selected', String(btn.dataset.tab === tab));
  });
  panelQueue.hidden = tab !== 'queue';
  panelAnnotate.hidden = tab !== 'annotate';
  panelDetector.hidden = tab !== 'detector';
  panelClassifier.hidden = tab !== 'classifier';
  if (pushHash && window.location.hash !== '#' + tab) {
    history.replaceState(null, '', '#' + tab);
  }
  if (tab === 'annotate') annotator.render(getLang());
}

function parseHashTab(): TabId {
  const h = window.location.hash.replace(/^#/, '');
  if (h === 'annotate' || h === 'detector' || h === 'classifier' || h === 'queue') return h;
  return 'queue';
}

function renderHeroMeta(lang: Lang): void {
  const pendingExcl = Number((twoPipelinesData?.reviewPending as number | undefined) ?? 0);
  const decisions = Number(twoPipelinesData?.eligible ?? 0) + Number(twoPipelinesData?.excluded ?? 0) + pendingExcl;
  heroMeta.innerHTML = `
    <span>${lang === 'fa' ? 'غربال موضوعی / وضعیت فعلی' : 'Exclusion / Current decisions'}</span>
    <strong>${formatNumber(pendingExcl, lang)} ${lang === 'fa' ? 'بازبینی مانده' : 'pending'} · ${formatNumber(decisions, lang)} ${lang === 'fa' ? 'تصمیم' : 'decisions'}</strong>
    ${freshnessBadgeHtml(twoPipelinesDate, lang, 'two_pipelines.json')}
    <span class="badge warn">${escapeHtml(t('statusNoGold', lang))}</span>
  `;
}

function renderQueuePanel(lang: Lang): void {
  const n = (v: number) => formatNumber(v, lang);
  const subtabs: Array<[QueueKind, string]> = [
    ['exclusion', lang === 'fa' ? 'حذف سیاسی/مذهبی' : 'Political/Religious exclusion'],
    ['clusters', lang === 'fa' ? 'خوشه‌ها' : 'Clusters'],
    ['tags', lang === 'fa' ? 'برچسب برند' : 'Brand tags'],
    ['keywords', lang === 'fa' ? 'کلیدواژه‌های نامزد' : 'Keyword candidates'],
    ['brands', lang === 'fa' ? 'برندها' : 'Brands'],
  ];

  const q = queueSearch.trim().toLocaleLowerCase();
  const visible = queueItems.filter(it => {
    if (!q) return true;
    return [itemId(it), textVal(it.evidence), textVal(it.excerpt), textVal(it.central_excerpt), textVal(it.keyword), textVal(it.classification)]
      .some(v => v.toLocaleLowerCase().includes(q));
  });
  const pageCount = Math.max(1, Math.ceil(visible.length / QUEUE_PAGE_SIZE));
  queuePage = Math.min(queuePage, pageCount - 1);
  const slice = visible.slice(queuePage * QUEUE_PAGE_SIZE, (queuePage + 1) * QUEUE_PAGE_SIZE);
  const selected = slice.find(x => itemId(x) === queueSelectedId) || slice[0] || null;
  queueSelectedId = selected ? itemId(selected) : '';

  const catOptions = queueKind === 'exclusion'
    ? (queueWorkspace.exclusionCategories || ['political_content', 'religious_content', 'political_and_religious', 'incidental_reference', 'neither', 'uncertain'])
        .map(id => ({ id, name: exclusionLabel(id, lang) }))
    : queueKind === 'clusters'
      ? (queueWorkspace.topicCategories || [])
      : queueKind === 'tags'
        ? (queueWorkspace.brandCategories || [])
        : [];

  panelQueue.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('tabQueue', lang))}</h2>
            <p class="card-sub">${lang === 'fa'
              ? 'هر ردیف، جملهٔ پیام را با کلیدواژهٔ هایلایت‌شده و دلیل ارجاع به بازبینی نشان می‌دهد.'
              : 'Every queue item shows the message sentence with matched terms highlighted and the reason for review.'}</p>
          </div>
          ${freshnessBadgeHtml(twoPipelinesDate, lang, localOnline ? 'exclusion.sqlite' : 'two_pipelines.json')}
        </div>

        <div class="subtab-row">
          ${subtabs.map(([id, label]) => `
            <button type="button" class="subtab-btn ${queueKind === id ? 'active' : ''}" data-qkind="${id}">${escapeHtml(label)}</button>
          `).join('')}
        </div>

        <div class="queue-controls">
          <input type="search" id="q-search" class="input" value="${escapeHtml(queueSearch)}" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" />
          <input type="text" id="q-reviewer" class="input" value="${escapeHtml(queueReviewer)}" placeholder="${escapeHtml(t('reviewerName', lang))}" aria-label="${escapeHtml(t('reviewerName', lang))}" />
        </div>

        ${queueNotice ? `<div class="alert-banner ${queueNoticeTone}" role="status"><strong>${escapeHtml(queueNotice)}</strong></div>` : ''}
        ${!localOnline ? `
          <div class="alert-banner warn">
            <strong>${escapeHtml(t('staticMode', lang))}</strong>
            <p>${lang === 'fa'
              ? 'برای مشاهدهٔ متن پیام‌ها و ثبت تصمیم بازبینی، سرور محلی (npm run review) را اجرا کنید. در حالت ایستا فقط شمارش تجمیعی نمایش داده می‌شود.'
              : 'Start the local server (npm run review) to inspect redacted excerpts and record review decisions.'}</p>
          </div>
        ` : ''}
      </section>

      <div class="queue-split">
        <section class="card">
          <div class="card-head">
            <h3>${lang === 'fa' ? 'موارد در صف' : 'Queued items'} (${n(visible.length)})</h3>
          </div>
          ${slice.length ? `
            <div class="queue-list">
              ${slice.map(it => {
                const terms = itemEvidenceTerms(it);
                const rawSentence = textVal(it.excerpt || it.central_excerpt || it.boundary_excerpt || '');
                const headLabel = terms.length
                  ? terms.join(' · ')
                  : (it.classification ? exclusionLabel(String(it.classification), lang) : itemId(it));
                const snippetHtml = rawSentence
                  ? highlightExcerpt(rawSentence, terms)
                  : `<em>${lang === 'fa' ? 'متن کوتاه در دسترس نیست' : 'No excerpt text recorded'}</em>`;
                return `
                  <button type="button" class="queue-item" data-qid="${escapeHtml(itemId(it))}" aria-current="${itemId(it) === queueSelectedId}">
                    <div class="queue-item-head">
                      <span class="queue-item-title">${escapeHtml(headLabel)}</span>
                      <span class="badge mono">${escapeHtml(itemId(it))}</span>
                    </div>
                    <p class="queue-item-snippet">${snippetHtml}</p>
                    <div class="queue-item-reason">
                      <span>${escapeHtml(reviewReasonText(it, lang))}</span>
                      ${it.classification ? `<span class="badge teal">${escapeHtml(exclusionLabel(String(it.classification), lang))}</span>` : ''}
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
            <div class="pager">
              <button type="button" class="btn btn-sm" id="q-prev" ${queuePage <= 0 ? 'disabled' : ''}>${lang === 'fa' ? 'قبلی' : 'Prev'}</button>
              <span>${n(queuePage + 1)} / ${n(pageCount)}</span>
              <button type="button" class="btn btn-sm" id="q-next" ${queuePage >= pageCount - 1 ? 'disabled' : ''}>${lang === 'fa' ? 'بعدی' : 'Next'}</button>
            </div>
          ` : `<p class="card-sub">${lang === 'fa' ? 'موردی برای نمایش در این صف وجود ندارد.' : 'No items in this queue.'}</p>`}
        </section>

        <section class="card">
          ${selected ? renderQueueDetailHtml(selected, catOptions, lang) : `<p class="card-sub">${lang === 'fa' ? 'یک مورد را از فهرست انتخاب کنید.' : 'Select an item from the queue.'}</p>`}
        </section>
      </div>
    </div>
  `;

  // Bind queue events
  panelQueue.querySelectorAll<HTMLButtonElement>('[data-qkind]').forEach(btn => {
    btn.addEventListener('click', () => {
      queueKind = (btn.dataset.qkind as QueueKind) || 'exclusion';
      queuePage = 0;
      queueSelectedId = '';
      void loadQueueItems();
    });
  });
  const qSearchEl = panelQueue.querySelector<HTMLInputElement>('#q-search');
  qSearchEl?.addEventListener('input', () => {
    queueSearch = qSearchEl.value;
    queuePage = 0;
    const pos = qSearchEl.selectionStart ?? queueSearch.length;
    renderQueuePanel(getLang());
    const next = panelQueue.querySelector<HTMLInputElement>('#q-search');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });
  const qRevEl = panelQueue.querySelector<HTMLInputElement>('#q-reviewer');
  qRevEl?.addEventListener('change', () => {
    queueReviewer = qRevEl.value.trim();
    try { sessionStorage.setItem('pipeline-reviewer', queueReviewer); } catch { /* ignore */ }
  });
  panelQueue.querySelectorAll<HTMLButtonElement>('[data-qid]').forEach(btn => {
    btn.addEventListener('click', () => {
      queueSelectedId = btn.dataset.qid || '';
      renderQueuePanel(getLang());
    });
  });
  panelQueue.querySelector('#q-prev')?.addEventListener('click', () => { queuePage = Math.max(0, queuePage - 1); renderQueuePanel(getLang()); });
  panelQueue.querySelector('#q-next')?.addEventListener('click', () => { queuePage += 1; renderQueuePanel(getLang()); });
  panelQueue.querySelectorAll<HTMLButtonElement>('[data-qaction]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!selected) return;
      void saveQueueDecision(selected, btn.dataset.qaction || 'confirm');
    });
  });
}

function renderQueueDetailHtml(item: Item, catOptions: Array<{ id: string; name: string }>, lang: Lang): string {
  const terms = itemEvidenceTerms(item);
  const actions: Array<[string, string, string]> = queueKind === 'clusters'
      ? [['correct', lang === 'fa' ? 'ثبت دسته' : 'Assign topic', 'btn-primary'], ['uncertain', lang === 'fa' ? 'خوشهٔ مختلط' : 'Mixed cluster', ''], ['reject', lang === 'fa' ? 'رد خوشه' : 'Reject', 'btn-danger']]
      : [['confirm', lang === 'fa' ? 'تأیید' : 'Confirm', 'btn-primary'], ['uncertain', lang === 'fa' ? 'نامطمئن' : 'Uncertain', ''], ['reject', lang === 'fa' ? 'رد' : 'Reject', 'btn-danger']];

  return `
    <div class="card-head">
      <div>
        <h3>${escapeHtml(terms.join(' · ') || itemId(item))}</h3>
        <p class="card-sub">${escapeHtml(reviewReasonText(item, lang))}</p>
      </div>
      <span class="badge mono">${escapeHtml(itemId(item))}</span>
    </div>

    ${terms.length ? `
      <div class="chip-row">
        ${terms.map(term => `<span class="badge warn">${escapeHtml(term)}</span>`).join('')}
      </div>
    ` : ''}

    ${item.excerpt ? `
      <div class="excerpt-box">
        <header><span>${lang === 'fa' ? 'متن پیام با کلیدواژهٔ مشخص‌شده' : 'Message sentence with highlighted keyword'}</span></header>
        <p>${highlightExcerpt(textVal(item.excerpt), terms)}</p>
      </div>
    ` : ''}

    ${item.central_excerpt ? `
      <div class="excerpt-box">
        <header><span>${lang === 'fa' ? 'نمونهٔ مرکزی خوشه' : 'Central cluster example'}</span></header>
        <p>${highlightExcerpt(textVal(item.central_excerpt), terms)}</p>
      </div>
    ` : ''}

    ${item.boundary_excerpt ? `
      <div class="excerpt-box">
        <header><span>${lang === 'fa' ? 'نمونهٔ مرزی خوشه' : 'Boundary cluster example'}</span></header>
        <p>${highlightExcerpt(textVal(item.boundary_excerpt), terms)}</p>
      </div>
    ` : ''}

    ${queueKind === 'exclusion' ? `
      <a class="btn btn-primary" href="#annotate">${lang === 'fa' ? 'ثبت رأی مستقل در بخش برچسب‌گذاری' : 'Open independent annotation'}</a>
    ` : `
    ${catOptions.length ? `
      <label class="ann-field">
        <span>${lang === 'fa' ? 'انتخاب دسته‌بندی نهایی' : 'Final classification'}</span>
        <select id="q-detail-cat" class="select">
          <option value="">${lang === 'fa' ? '— انتخاب کنید —' : '— Select —'}</option>
          ${catOptions.map(c => `<option value="${escapeHtml(c.id)}" ${String(item.classification || item.label || '') === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>
      </label>
    ` : ''}

    <label class="ann-field">
      <span>${escapeHtml(t('annNotesLabel', lang))}</span>
      <textarea id="q-detail-notes" class="textarea" rows="2" maxlength="500"></textarea>
    </label>

    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      ${actions.map(([act, label, cls]) => `<button type="button" class="btn ${cls}" data-qaction="${act}" ${localOnline ? '' : 'disabled'}>${escapeHtml(label)}</button>`).join('')}
    </div>
    `}
  `;
}

async function saveQueueDecision(item: Item, action: string): Promise<void> {
  const lang = getLang();
  const rev = (panelQueue.querySelector<HTMLInputElement>('#q-reviewer')?.value || queueReviewer).trim();
  if (!rev) {
    queueNotice = t('annNeedReviewer', lang);
    queueNoticeTone = 'warn';
    renderQueuePanel(lang);
    return;
  }
  const cat = panelQueue.querySelector<HTMLSelectElement>('#q-detail-cat')?.value || '';
  const notes = panelQueue.querySelector<HTMLTextAreaElement>('#q-detail-notes')?.value.trim() || '';
  const body: Record<string, unknown> = { kind: queueKind, action, reviewer: rev, notes };
  if (queueKind === 'exclusion') return;
  else if (queueKind === 'clusters') { body.run_dir = item.run_dir; body.algorithm = item.algorithm; body.cluster_id = item.cluster_id; if (cat) body.category = [cat]; }
  else if (queueKind === 'tags') { body.tag_id = item.tag_id; if (cat) body.label = cat; }
  else if (queueKind === 'keywords') { body.candidate_id = item.candidate_id; }
  else { body.brand_id = item.brand_id; }

  try {
    const res = await fetch('./api/pipeline-review/decision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
    queueNotice = `${t('annSaved', lang)} · ${itemId(item)}`;
    queueNoticeTone = 'ok';
    await loadQueueItems();
  } catch (err) {
    queueNotice = err instanceof Error ? err.message : 'Save failed';
    queueNoticeTone = 'danger';
    renderQueuePanel(lang);
  }
}

function renderDetectorPanel(lang: Lang): void {
  const n = (v: number) => formatNumber(v, lang);
  const scanStats = (scanData?.run?.statistics || scanData?.scan || {}) as Record<string, number>;
  const flags = scanData?.flags || [];
  const flagCount = Number(scanStats.flags || flags.length || 0);
  const pagesScanned = Number(scanStats.pages_scanned || 0);
  const scanDate = scanData?.run?.finished_at || scanData?.run?.started_at || (scanData?.scan?.finished_at as string | undefined) || null;
  const categories = Array.from(new Set(flags.map(f => f.category))).sort();

  const q = flagFilter.trim().toLocaleLowerCase();
  const filteredFlags = flags.filter(f => {
    if (flagCatFilter !== 'all' && f.category !== flagCatFilter) return false;
    if (!q) return true;
    return [f.term, f.category, f.title || '', f.snippet || ''].some(v => v.toLocaleLowerCase().includes(q));
  });

  const xlsxHref = localOnline ? `./api/detector/export.xlsx?t=${Date.now()}` : './data/keyword-flags.xlsx';

  panelDetector.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('liveTitle', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('liveHelp', lang))}</p>
          </div>
          <span class="badge">${escapeHtml(t('lexicon', lang))} ${escapeHtml(lexicon?.version || '—')}</span>
        </div>
        <textarea id="det-input" class="textarea" rows="3" placeholder="${escapeHtml(t('livePlaceholder', lang))}">${escapeHtml(detectorText)}</textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-sm" id="det-clear">${escapeHtml(t('clear', lang))}</button>
          <button type="button" class="btn btn-primary btn-sm" id="det-semantic" ${localOnline ? '' : 'disabled'}>${escapeHtml(t('semanticApi', lang))}</button>
          ${hybridMsg ? `<span class="card-sub">${escapeHtml(hybridMsg)}</span>` : ''}
        </div>
        <div class="chip-row" id="det-hits">
          ${detectorHits.length
            ? detectorHits.map(h => `<span class="chip"><span class="sev ${escapeHtml(h.severity)}">${escapeHtml(h.severity)}</span> ${escapeHtml(categoryLabel(h.category, lang))} · <b>${escapeHtml(h.term)}</b></span>`).join('')
            : `<span class="chip">${escapeHtml(detectorText.trim() ? t('noLabels', lang) : t('typeToLabel', lang))}</span>`}
        </div>
        ${hybridRes ? `<div>${hybridHtml(hybridRes, lang)}</div>` : ''}
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('crawlLabelsTitle', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('crawlLabelsHelp', lang))}</p>
          </div>
          ${freshnessBadgeHtml(scanDate, lang, 'keyword-scan-latest.json')}
        </div>

        <div class="alert-banner warn">
          <strong>${escapeHtml(t('u7WarningTitle', lang))}</strong>
          <p>${escapeHtml(t('u7WarningBody', lang))}</p>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-primary btn-sm" id="det-scan3" ${localOnline ? '' : 'disabled'}>${escapeHtml(t('scan3', lang))}</button>
          <button type="button" class="btn btn-sm" id="det-scan10" ${localOnline ? '' : 'disabled'}>${escapeHtml(t('scan10', lang))}</button>
          ${flagCount > 0 ? `<a class="btn btn-sm" href="${xlsxHref}" download="ninisite-keyword-flags.xlsx">${escapeHtml(t('downloadExcel', lang))}</a>` : ''}
          <span class="badge teal">${escapeHtml(t('pagesScanned', lang))}: ${n(pagesScanned)}</span>
          <span class="badge warn">${escapeHtml(t('flags', lang))}: ${n(flagCount)}</span>
          ${scanStatusMsg ? `<span class="card-sub">${escapeHtml(scanStatusMsg)}</span>` : ''}
        </div>

        <div class="queue-controls">
          <input type="search" id="det-flag-filter" class="input" value="${escapeHtml(flagFilter)}" placeholder="${escapeHtml(t('filterByTerm', lang))}" />
          <select id="det-flag-cat" class="select">
            <option value="all">${escapeHtml(t('allCategories', lang))}</option>
            ${categories.map(c => `<option value="${escapeHtml(c)}" ${flagCatFilter === c ? 'selected' : ''}>${escapeHtml(categoryLabel(c, lang))}</option>`).join('')}
          </select>
        </div>

        ${filteredFlags.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${escapeHtml(t('thSeverity', lang))}</th>
                  <th>${escapeHtml(t('thCategoryTerm', lang))}</th>
                  <th>${lang === 'fa' ? 'برش پیام (هایلایت‌شده)' : 'Highlighted excerpt'}</th>
                  <th>${escapeHtml(t('thTitle', lang))}</th>
                </tr>
              </thead>
              <tbody>
                ${filteredFlags.slice(0, 80).map(f => `
                  <tr>
                    <td><span class="sev ${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span></td>
                    <td><strong>${escapeHtml(categoryLabel(f.category, lang))}</strong><div class="card-sub">${escapeHtml(f.term)}</div></td>
                    <td>${highlightExcerpt(f.snippet || '', [f.term])}</td>
                    <td>${escapeHtml(f.title || t('untitled', lang))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<p class="card-sub">${escapeHtml(t('noFlags', lang))}</p>`}
      </section>
    </div>
  `;

  const inputEl = panelDetector.querySelector<HTMLTextAreaElement>('#det-input');
  inputEl?.addEventListener('input', () => {
    detectorText = inputEl.value;
    detectorHits = lexicon ? matchTerms(detectorText, lexicon) : [];
    const hitsHost = panelDetector.querySelector('#det-hits');
    if (hitsHost) {
      hitsHost.innerHTML = detectorHits.length
        ? detectorHits.map(h => `<span class="chip"><span class="sev ${escapeHtml(h.severity)}">${escapeHtml(h.severity)}</span> ${escapeHtml(categoryLabel(h.category, lang))} · <b>${escapeHtml(h.term)}</b></span>`).join('')
        : `<span class="chip">${escapeHtml(detectorText.trim() ? t('noLabels', lang) : t('typeToLabel', lang))}</span>`;
    }
  });
  panelDetector.querySelector('#det-clear')?.addEventListener('click', () => {
    detectorText = ''; detectorHits = []; hybridRes = null; hybridMsg = ''; renderDetectorPanel(getLang());
  });
  panelDetector.querySelector('#det-semantic')?.addEventListener('click', () => void runHybridSemantic());
  panelDetector.querySelector('#det-scan3')?.addEventListener('click', () => void triggerScan(3));
  panelDetector.querySelector('#det-scan10')?.addEventListener('click', () => void triggerScan(10));

  const filterEl = panelDetector.querySelector<HTMLInputElement>('#det-flag-filter');
  filterEl?.addEventListener('input', () => {
    flagFilter = filterEl.value;
    const pos = filterEl.selectionStart ?? flagFilter.length;
    renderDetectorPanel(getLang());
    const next = panelDetector.querySelector<HTMLInputElement>('#det-flag-filter');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });
  const catEl = panelDetector.querySelector<HTMLSelectElement>('#det-flag-cat');
  catEl?.addEventListener('change', () => { flagCatFilter = catEl.value; renderDetectorPanel(getLang()); });
}

async function runHybridSemantic(): Promise<void> {
  if (!detectorText.trim() || !localOnline) return;
  hybridMsg = t('loading', getLang());
  renderDetectorPanel(getLang());
  try {
    const res = await fetch('./api/classification/classify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: detectorText.trim(), mode: 'hybrid' }),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
    hybridRes = payload as HybridResult;
    hybridMsg = hybridRes.policy_assessment || '';
  } catch (err) {
    hybridMsg = err instanceof Error ? err.message : 'Error';
  }
  renderDetectorPanel(getLang());
}

async function triggerScan(depth: number): Promise<void> {
  if (!localOnline) return;
  scanStatusMsg = `${t('scanning', getLang())} ${depth}…`;
  renderDetectorPanel(getLang());
  try {
    const res = await fetch('./api/detector/scan', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pageDepth: depth }),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
    scanData = payload.scan || payload;
    scanStatusMsg = t('scanDoneExcel', getLang());
  } catch (err) {
    scanStatusMsg = err instanceof Error ? err.message : t('scanFailed', getLang());
  }
  renderDetectorPanel(getLang());
}

function renderClassifierPanel(lang: Lang): void {
  const n = (v: number) => formatNumber(v, lang);
  const s = classStatus as Record<string, number | string | boolean> | null;
  panelClassifier.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>${escapeHtml(t('hybridTitle', lang))}</h2>
            <p class="card-sub">${escapeHtml(t('hybridHelp', lang))}</p>
          </div>
          <input type="search" id="cls-search" class="input" style="max-width:260px;" value="${escapeHtml(classSearch)}" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" />
        </div>
        ${s ? `
          <div class="kpi-grid">
            <article class="kpi-card"><span class="kpi-label">${escapeHtml(t('processedMessages', lang))}</span><strong class="kpi-value">${n(Number(s.predictions || 0))}</strong></article>
            <article class="kpi-card"><span class="kpi-label">${escapeHtml(t('reviewQueue', lang))}</span><strong class="kpi-value">${n(Number(s.review_queue || 0))}</strong></article>
            <article class="kpi-card"><span class="kpi-label">${escapeHtml(t('apiRequests', lang))}</span><strong class="kpi-value">${n(Number(s.api_requests || 0))}</strong></article>
            <article class="kpi-card"><span class="kpi-label">${escapeHtml(t('estimatedCost', lang))}</span><strong class="kpi-value" dir="ltr">$${Number(s.api_accounted_usd || 0).toFixed(4)}</strong></article>
          </div>
        ` : `<div class="alert-banner warn"><strong>${escapeHtml(t('classUnavailable', lang))}</strong></div>`}
        ${classRecords.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>#</th><th>${lang === 'fa' ? 'متن پاک‌سازی‌شده' : 'Redacted text'}</th><th>${escapeHtml(t('topicsLabel', lang))}</th><th>${escapeHtml(t('priorityLabel', lang))}</th></tr></thead>
              <tbody>
                ${classRecords.slice(0, 40).map(r => `
                  <tr>
                    <td>${n(r.id)}</td>
                    <td>${escapeHtml(r.redacted_text)}</td>
                    <td>${escapeHtml((r.result?.topics || []).join('، ') || '—')}</td>
                    <td><span class="badge">${escapeHtml(r.result?.priority || r.annotation_status || '—')}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<p class="card-sub">${lang === 'fa' ? 'رکوردی در پایگاه طبقه‌بند ثبت نشده است.' : 'No classifier records stored yet.'}</p>`}
      </section>
    </div>
  `;
  const searchEl = panelClassifier.querySelector<HTMLInputElement>('#cls-search');
  searchEl?.addEventListener('change', () => { classSearch = searchEl.value; void loadClassifierRecords(); });
}

async function loadQueueItems(): Promise<void> {
  if (!localOnline) {
    queueItems = [];
    renderQueuePanel(getLang());
    return;
  }
  try {
    const res = await fetch(`./api/pipeline-review/queue?kind=${encodeURIComponent(queueKind)}&limit=500`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      queueItems = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    }
  } catch {
    queueItems = [];
  }
  renderQueuePanel(getLang());
}

async function loadClassifierRecords(): Promise<void> {
  if (!localOnline) return;
  try {
    const [sRes, lRes] = await Promise.all([
      fetch('./api/classification/status', { cache: 'no-store' }),
      fetch(`./api/classification/list?q=${encodeURIComponent(classSearch)}&status=all`, { cache: 'no-store' }),
    ]);
    if (sRes.ok) classStatus = await sRes.json();
    if (lRes.ok) classRecords = await lRes.json();
  } catch { /* ignore */ }
  renderClassifierPanel(getLang());
}

function renderAll(lang: Lang = getLang()): void {
  document.title = t('reviewTitle', lang);
  renderShell({
    active: 'review',
    lang,
    modeKind: localOnline ? 'online' : 'static',
    modeText: localOnline ? t('localConnected', lang) : t('staticMode', lang),
  });
  renderHeroMeta(lang);
  renderQueuePanel(lang);
  annotator.render(lang);
  renderDetectorPanel(lang);
  renderClassifierPanel(lang);
}

async function boot(): Promise<void> {
  bootI18n();
  activeTab = parseHashTab();
  selectTab(activeTab, false);
  // Render unified shell immediately before slow Python endpoints return.
  renderAll(getLang());

  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => selectTab((btn.dataset.tab as TabId) || 'queue'));
  });
  window.addEventListener('hashchange', () => selectTab(parseHashTab(), false));
  onLangChange(lang => renderAll(lang));

  // Load fast static JSON files first so metadata & detector render right away.
  const [tpRes, staticLexRes, staticScanRes] = await Promise.all([
    fetch('./data/two_pipelines.json', { cache: 'no-store' }).catch(() => null),
    fetch('./data/bad_content_keywords.json', { cache: 'no-store' }).catch(() => null),
    fetch('./data/keyword-scan-latest.json', { cache: 'no-store' }).catch(() => null),
  ]);
  if (tpRes?.ok) {
    twoPipelinesData = await tpRes.json();
    const runId = String((twoPipelinesData?.embedding as { latestComparison?: { runId?: string } } | undefined)?.latestComparison?.runId || '');
    const m = /^embed-v4-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/.exec(runId);
    if (m) twoPipelinesDate = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`;
  }
  if (staticLexRes?.ok) lexicon = compileLexicon(await staticLexRes.json());
  if (staticScanRes?.ok) scanData = await staticScanRes.json();
  renderAll(getLang());

  // Kick off annotation workbench immediately (pure Node, very fast!).
  const annPromise = annotator.init();

  // Probe local workspace API in parallel.
  try {
    const wsRes = await fetch('./api/pipeline-review/workspace', { cache: 'no-store' });
    if (wsRes.ok) {
      localOnline = true;
      queueWorkspace = await wsRes.json();
    }
  } catch { localOnline = false; }

  renderAll(getLang());
  await Promise.all([
    annPromise,
    loadQueueItems(),
    loadClassifierRecords(),
  ]);
}

void boot();
