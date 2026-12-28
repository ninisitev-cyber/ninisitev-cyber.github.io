import {
  escapeHtml, EXCLUSION_LABELS, exclusionLabel, formatNumber, formatPercent,
  getLang, t, type Lang,
} from './i18n.js';

export type AnnotationRecord = {
  classification: string | null;
  topic_category: string;
  brand_spans: string[];
  notes: string;
  skipped: boolean;
  updated_at: string | null;
};

export type AnnotationItem = {
  message_id: string;
  text_hash: string;
  revision: string;
  content_type: string;
  taxonomy_version: string;
  text: string;
  topic_id?: string | null;
  topic_title?: string;
  annotation: AnnotationRecord | null;
};

type TaxonomyOption = { id: string; nameFa: string };
type FilterMode = 'pending' | 'done' | 'uncertain' | 'skipped' | 'all';

const REVIEWER_KEY = 'ninisite-annotator-id';
const BLIND_KEY = 'ninisite-annotator-blind';
const OFFLINE_PREFIX = 'ninisite-annotations-offline:';

export class AnnotationWorkbench {
  private host: HTMLElement;
  private isActiveFn: () => boolean;
  private reviewer = '';
  private blind = true;
  private filter: FilterMode = 'pending';
  private search = '';
  private items: AnnotationItem[] = [];
  private taxonomy: TaxonomyOption[] = [];
  private currentId = '';
  private online = false;
  private saving = false;
  private loading = false;
  private statusMsg = '';
  private statusTone: '' | 'ok' | 'warn' | 'danger' = '';
  private queueFile = 'runs/system-validation-local/ninisite-assessment-queue.jsonl';

  constructor(host: HTMLElement, isActiveFn: () => boolean) {
    this.host = host;
    this.isActiveFn = isActiveFn;
    try {
      this.reviewer = sessionStorage.getItem(REVIEWER_KEY) || '';
      this.blind = sessionStorage.getItem(BLIND_KEY) !== '0';
    } catch {
      this.reviewer = '';
    }
    window.addEventListener('keydown', e => this.handleKeydown(e));
  }

  async init(): Promise<void> {
    await this.loadTaxonomy();
    await this.loadQueue();
  }

  private async loadTaxonomy(): Promise<void> {
    try {
      const res = await fetch('./data/segmentation.json', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.categories)) {
        this.taxonomy = data.categories
          .filter((c: { parentId?: string | null }) => c.parentId !== null)
          .map((c: { id: string; nameFa?: string }) => ({ id: c.id, nameFa: c.nameFa || c.id }));
      }
    } catch { /* optional */ }
  }

  private offlineKey(): string {
    return OFFLINE_PREFIX + (this.reviewer.trim().toLowerCase() || 'anonymous');
  }

  private loadOfflineMap(): Record<string, AnnotationRecord> {
    try {
      return JSON.parse(localStorage.getItem(this.offlineKey()) || '{}');
    } catch {
      return {};
    }
  }

  private saveOfflineMap(map: Record<string, AnnotationRecord>): void {
    try {
      localStorage.setItem(this.offlineKey(), JSON.stringify(map));
    } catch { /* ignore quota */ }
  }

  async loadQueue(): Promise<void> {
    this.loading = true;
    this.render(getLang());
    const rev = this.reviewer.trim();
    try {
      const params = new URLSearchParams({ reviewer: rev, blind: this.blind ? '1' : '0' });
      const res = await fetch(`./api/annotation/queue?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        this.online = true;
        this.queueFile = data.queue_file || this.queueFile;
        this.items = Array.isArray(data.items) ? data.items : [];
        this.loading = false;
        this.ensureCurrentVisible();
        this.render(getLang());
        return;
      }
    } catch { /* fallback */ }

    this.online = false;
    this.items = [];
    this.loading = false;
    this.render(getLang());
  }

  private filteredItems(): AnnotationItem[] {
    const q = this.search.trim().toLocaleLowerCase();
    return this.items.filter(item => {
      const ann = item.annotation;
      const hasClass = Boolean(ann?.classification);
      if (this.filter === 'pending' && (hasClass || ann?.skipped)) return false;
      if (this.filter === 'done' && !hasClass) return false;
      if (this.filter === 'uncertain' && ann?.classification !== 'uncertain') return false;
      if (this.filter === 'skipped' && !(ann?.skipped && !hasClass)) return false;
      if (q) {
        return [item.message_id, item.text, item.topic_title || '', ann?.notes || '']
          .some(v => v.toLocaleLowerCase().includes(q));
      }
      return true;
    });
  }

  private ensureCurrentVisible(): void {
    const visible = this.filteredItems();
    if (!visible.length) {
      this.currentId = '';
      return;
    }
    if (!visible.some(x => x.message_id === this.currentId)) {
      this.currentId = visible[0].message_id;
    }
  }

  private counts() {
    let annotated = 0;
    let uncertain = 0;
    let skipped = 0;
    for (const item of this.items) {
      if (item.annotation?.classification) {
        annotated += 1;
        if (item.annotation.classification === 'uncertain') uncertain += 1;
      } else if (item.annotation?.skipped) {
        skipped += 1;
      }
    }
    return { total: this.items.length, annotated, uncertain, skipped, remaining: this.items.length - annotated - skipped };
  }

  private move(delta: number): void {
    const visible = this.filteredItems();
    if (!visible.length) return;
    const idx = Math.max(0, visible.findIndex(x => x.message_id === this.currentId));
    const nextIdx = Math.max(0, Math.min(visible.length - 1, idx + delta));
    this.currentId = visible[nextIdx].message_id;
    this.render(getLang());
  }

  private async saveCurrent(classification: string | null, skipped = false): Promise<void> {
    if (this.loading || this.saving) return;
    const lang = getLang();
    const reviewer = this.reviewer.trim();
    if (!reviewer) {
      this.statusMsg = t('annNeedReviewer', lang);
      this.statusTone = 'warn';
      this.render(lang);
      return;
    }
    const visible = this.filteredItems();
    const idx = visible.findIndex(x => x.message_id === this.currentId);
    const item = visible[idx];
    if (!item) return;

    const topicEl = this.host.querySelector<HTMLSelectElement>('#ann-topic');
    const brandsEl = this.host.querySelector<HTMLInputElement>('#ann-brands');
    const notesEl = this.host.querySelector<HTMLInputElement>('#ann-notes');

    const topic_category = topicEl?.value ?? item.annotation?.topic_category ?? '';
    const brandRaw = brandsEl?.value ?? (item.annotation?.brand_spans?.join(', ') || '');
    const brand_spans = brandRaw.split(/[,،]+/).map(s => s.trim()).filter(Boolean);
    const notes = notesEl?.value ?? (item.annotation?.notes || '');

    const record: AnnotationRecord = {
      classification,
      topic_category,
      brand_spans,
      notes,
      skipped: classification ? false : skipped,
      updated_at: new Date().toISOString(),
    };

    if (this.online) {
      if (this.saving) return;
      this.saving = true;
      try {
        const res = await fetch('./api/annotation/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reviewer,
            message_id: item.message_id,
            text_hash: item.text_hash,
            taxonomy_version: item.taxonomy_version,
            revision: item.revision,
            classification,
            topic_category,
            brand_spans,
            notes,
            skipped,
          }),
        });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
      } catch (err) {
        this.statusMsg = err instanceof Error ? err.message : 'Save failed';
        this.statusTone = 'danger';
        this.render(lang);
        return;
      } finally {
        this.saving = false;
      }
    } else {
      const map = this.loadOfflineMap();
      map[item.message_id] = record;
      this.saveOfflineMap(map);
    }

    item.annotation = record;
    this.statusMsg = `${t('annSaved', lang)} · ${item.message_id} (${classification ? exclusionLabel(classification, lang) : t('annFilterSkipped', lang)})`;
    this.statusTone = 'ok';

    // Advance automatically to next item
    const nextVisible = this.filteredItems();
    if (nextVisible.length) {
      const nextItem = nextVisible[Math.min(idx, nextVisible.length - 1)] || nextVisible[0];
      if (this.filter !== 'pending' && idx + 1 < nextVisible.length) {
        this.currentId = nextVisible[idx + 1].message_id;
      } else {
        this.currentId = nextItem.message_id;
      }
    } else {
      this.currentId = '';
    }
    this.render(lang);
  }

  private exportJsonl(): void {
    const lang = getLang();
    const reviewer = this.reviewer.trim();
    if (!reviewer) {
      this.statusMsg = t('annNeedReviewer', lang);
      this.statusTone = 'warn';
      this.render(lang);
      return;
    }
    if (this.online) {
      const a = document.createElement('a');
      a.href = `./api/annotation/export?reviewer=${encodeURIComponent(reviewer)}`;
      a.download = `review-votes-${reviewer}.jsonl`;
      a.click();
      return;
    }
    const lines = this.items
      .filter(it => it.annotation?.classification)
      .map(it => JSON.stringify({
        message_id: it.message_id,
        text_hash: it.text_hash,
        content_type: it.content_type,
        taxonomy_version: it.taxonomy_version || '1.0.0',
        text: it.text,
        annotation_source: 'human',
        annotation_status: 'reviewed',
        classification: it.annotation!.classification,
        reviewer,
        notes: it.annotation!.notes || '',
      }));
    const blob = new Blob([lines.join('\n') + (lines.length ? '\n' : '')], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `review-votes-${reviewer}.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private handleKeydown(e: KeyboardEvent): void {
    if (!this.isActiveFn()) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const match = EXCLUSION_LABELS.find(l => l.key === e.key);
    if (match) {
      e.preventDefault();
      void this.saveCurrent(match.id, false);
      return;
    }
    if (e.key === 'u' || e.key === 'U') {
      e.preventDefault();
      void this.saveCurrent('uncertain', false);
      return;
    }
    if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      void this.saveCurrent(null, true);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      this.move(getLang() === 'fa' ? -1 : 1);
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.move(getLang() === 'fa' ? 1 : -1);
    }
  }

  render(lang: Lang = getLang()): void {
    const c = this.counts();
    const pct = c.total > 0 ? (c.annotated / c.total) * 100 : 0;
    const visible = this.filteredItems();
    const curIndex = visible.findIndex(x => x.message_id === this.currentId);
    const current = curIndex >= 0 ? visible[curIndex] : visible[0] || null;
    if (current && current.message_id !== this.currentId) this.currentId = current.message_id;
    const n = (v: number) => formatNumber(v, lang);

    const filterBtns: Array<[FilterMode, string, number]> = [
      ['pending', t('annFilterPending', lang), c.remaining],
      ['done', t('annFilterDone', lang), c.annotated],
      ['uncertain', t('annFilterUncertain', lang), c.uncertain],
      ['skipped', t('annFilterSkipped', lang), c.skipped],
      ['all', t('annFilterAll', lang), c.total],
    ];

    this.host.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <section class="card">
          <div class="card-head">
            <div>
              <h2>${escapeHtml(t('annTitle', lang))}</h2>
              <p class="card-sub">${escapeHtml(t('annSubtitle', lang))}</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="ann-export" ${c.annotated === 0 ? 'disabled' : ''}>${escapeHtml(t('annExportBtn', lang))} (${n(c.annotated)})</button>
            </div>
          </div>

          ${!this.online && !this.loading ? `<div class="alert-banner warn"><strong>${escapeHtml(t('staticMode', lang))}</strong><p>${escapeHtml(t('annOfflineNote', lang))} (${escapeHtml(this.queueFile)})</p></div>` : ''}

          <div class="ann-toolbar">
            <label class="ann-field">
              <span>${escapeHtml(t('annReviewer', lang))}</span>
              <div style="display:flex;gap:6px;">
                <input id="ann-reviewer" class="input" value="${escapeHtml(this.reviewer)}" placeholder="${escapeHtml(t('annReviewerPlaceholder', lang))}" />
                <button type="button" class="btn btn-sm" id="ann-load-rev">${lang === 'fa' ? 'بارگذاری' : 'Load'}</button>
              </div>
            </label>
            <label class="ann-toggle" title="${escapeHtml(t('annBlindHelp', lang))}">
              <input type="checkbox" id="ann-blind" ${this.blind ? 'checked' : ''} />
              <span>${escapeHtml(t('annBlindMode', lang))}</span>
            </label>
            <label class="ann-field">
              <span>${escapeHtml(t('searchPlaceholder', lang))}</span>
              <input type="search" id="ann-search" class="input" value="${escapeHtml(this.search)}" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" />
            </label>
          </div>

          <div class="ann-progress-bar">
            <div class="ann-progress-head">
              <strong>${escapeHtml(t('annProgress', lang))}: ${n(c.annotated)} / ${n(c.total)} (${escapeHtml(formatPercent(pct, lang))})</strong>
              <div class="subtab-row">
                ${filterBtns.map(([id, label, count]) => `
                  <button type="button" class="subtab-btn ${this.filter === id ? 'active' : ''}" data-ann-filter="${id}">
                    ${escapeHtml(label)} (${n(Math.max(0, count))})
                  </button>
                `).join('')}
              </div>
            </div>
            <div class="bar-track" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100">
              <span class="bar-fill" style="width:${Math.min(100, pct).toFixed(1)}%"></span>
            </div>
          </div>

          ${this.statusMsg ? `<div class="alert-banner ${this.statusTone}" role="status"><strong>${escapeHtml(this.statusMsg)}</strong></div>` : ''}
        </section>

        <section class="card">
          ${this.loading ? `<p class="card-sub">${escapeHtml(t('loadingData', lang))}</p>` : !current ? `
            <div class="alert-banner ok">
              <strong>${lang === 'fa' ? 'موردی در این فیلتر باقی نمانده است.' : 'No items left in this filter.'}</strong>
              <p>${lang === 'fa' ? 'می‌توانید فیلتر را به «همه» یا «برچسب‌خورده» تغییر دهید یا خروجی JSONL را دانلود کنید.' : 'Switch filter to All/Annotated or export your JSONL.'}</p>
            </div>
          ` : `
            <div class="card-head">
              <div class="chip-row">
                <span class="badge teal">${n(Math.max(1, curIndex + 1))} / ${n(visible.length)}</span>
                <span class="badge mono">${escapeHtml(current.message_id)}</span>
                <span class="badge">${escapeHtml(current.content_type === 'reply' ? (lang === 'fa' ? 'پاسخ' : 'Reply') : (lang === 'fa' ? 'موضوع' : 'Topic'))}</span>
                ${current.annotation?.classification
                  ? `<span class="badge ok">${escapeHtml(exclusionLabel(current.annotation.classification, lang))}</span>`
                  : current.annotation?.skipped
                    ? `<span class="badge warn">${escapeHtml(t('annFilterSkipped', lang))}</span>`
                    : `<span class="badge">${escapeHtml(t('annFilterPending', lang))}</span>`}
              </div>
              <span class="mono" style="color:var(--ink-faint);">${escapeHtml(current.text_hash.slice(0, 12))}…</span>
            </div>

            ${current.topic_title && current.content_type === 'reply' ? `
              <div class="ann-topic-banner">
                <span>${escapeHtml(t('annTopicContext', lang))} (${escapeHtml(current.topic_id || '')})</span>
                <strong>${escapeHtml(current.topic_title)}</strong>
              </div>
            ` : ''}

            <div>
              <div style="font-size:12.2px;font-weight:700;color:var(--ink-soft);margin-bottom:6px;">${escapeHtml(t('annMessageText', lang))}</div>
              <div class="ann-message-box">${escapeHtml(current.text)}</div>
            </div>

            <div>
              <div style="font-size:12.8px;font-weight:800;color:var(--ink);margin-bottom:8px;">${escapeHtml(t('annSelectCategory', lang))}</div>
              <div class="ann-cat-grid">
                ${EXCLUSION_LABELS.map(opt => {
                  const selected = current.annotation?.classification === opt.id;
                  return `
                    <button type="button" class="ann-cat-btn ${selected ? 'selected' : ''}" data-ann-class="${opt.id}" aria-pressed="${selected}">
                      <div class="ann-cat-top">
                        <strong>${escapeHtml(lang === 'fa' ? opt.fa : opt.en)}</strong>
                        <span class="ann-kbd">${opt.key}</span>
                      </div>
                      <span class="ann-cat-desc">${escapeHtml(lang === 'fa' ? opt.descFa : opt.descEn)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="ann-meta-grid">
              <label class="ann-field">
                <span>${escapeHtml(t('annTopicSelect', lang))}</span>
                <select id="ann-topic" class="select">
                  <option value="">${escapeHtml(t('annTopicNone', lang))}</option>
                  <option value="short_reply" ${current.annotation?.topic_category === 'short_reply' ? 'selected' : ''}>${escapeHtml(t('annTopicShortReply', lang))}</option>
                  <option value="unclear" ${current.annotation?.topic_category === 'unclear' ? 'selected' : ''}>${escapeHtml(t('annTopicUnclear', lang))}</option>
                  ${this.taxonomy.map(cat => `
                    <option value="${escapeHtml(cat.id)}" ${current.annotation?.topic_category === cat.id ? 'selected' : ''}>${escapeHtml(cat.nameFa)} (${escapeHtml(cat.id)})</option>
                  `).join('')}
                </select>
              </label>
              <label class="ann-field">
                <span>${escapeHtml(t('annBrandsLabel', lang))}</span>
                <input id="ann-brands" class="input" value="${escapeHtml(current.annotation?.brand_spans?.join(', ') || '')}" placeholder="پمپرز، مولفیکس، …" />
              </label>
              <label class="ann-field">
                <span>${escapeHtml(t('annNotesLabel', lang))}</span>
                <input id="ann-notes" class="input" value="${escapeHtml(current.annotation?.notes || '')}" placeholder="${lang === 'fa' ? 'یادداشت کوتاه (اختیاری)' : 'Optional note'}" />
              </label>
            </div>

            <div class="ann-nav-bar">
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm" id="ann-prev" ${curIndex <= 0 ? 'disabled' : ''}>${escapeHtml(t('annPrev', lang))}</button>
                <button type="button" class="btn btn-sm" id="ann-next" ${curIndex < 0 || curIndex >= visible.length - 1 ? 'disabled' : ''}>${escapeHtml(t('annNext', lang))}</button>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm" id="ann-uncertain">${escapeHtml(t('annUncertainKey', lang))}</button>
                <button type="button" class="btn btn-sm" id="ann-skip">${escapeHtml(t('annSkip', lang))}</button>
              </div>
            </div>
          `}
        </section>
      </div>
    `;

    // Wire events
    const revInput = this.host.querySelector<HTMLInputElement>('#ann-reviewer');
    const saveReviewer = () => {
      if (this.saving) return;
      this.reviewer = revInput?.value.trim() || '';
      try { sessionStorage.setItem(REVIEWER_KEY, this.reviewer); } catch { /* ignore */ }
    };
    this.host.querySelector('#ann-load-rev')?.addEventListener('click', () => { saveReviewer(); void this.loadQueue(); });
    revInput?.addEventListener('keydown', e => { if (e.key === 'Enter') { saveReviewer(); void this.loadQueue(); } });

    const blindBox = this.host.querySelector<HTMLInputElement>('#ann-blind');
    blindBox?.addEventListener('change', () => {
      this.blind = blindBox.checked;
      try { sessionStorage.setItem(BLIND_KEY, this.blind ? '1' : '0'); } catch { /* ignore */ }
      void this.loadQueue();
    });

    const searchInput = this.host.querySelector<HTMLInputElement>('#ann-search');
    searchInput?.addEventListener('input', () => {
      this.search = searchInput.value;
      const pos = searchInput.selectionStart ?? this.search.length;
      this.ensureCurrentVisible();
      this.render(getLang());
      const next = this.host.querySelector<HTMLInputElement>('#ann-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });

    this.host.querySelectorAll<HTMLButtonElement>('[data-ann-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.filter = (btn.dataset.annFilter as FilterMode) || 'pending';
        this.ensureCurrentVisible();
        this.render(getLang());
      });
    });

    this.host.querySelectorAll<HTMLButtonElement>('[data-ann-class]').forEach(btn => {
      btn.addEventListener('click', () => void this.saveCurrent(btn.dataset.annClass || 'uncertain', false));
    });
    this.host.querySelector('#ann-prev')?.addEventListener('click', () => this.move(-1));
    this.host.querySelector('#ann-next')?.addEventListener('click', () => this.move(1));
    this.host.querySelector('#ann-uncertain')?.addEventListener('click', () => void this.saveCurrent('uncertain', false));
    this.host.querySelector('#ann-skip')?.addEventListener('click', () => void this.saveCurrent(null, true));
    this.host.querySelector('#ann-export')?.addEventListener('click', () => this.exportJsonl());
  }
}
