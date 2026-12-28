import { applyDocumentLang, escapeHtml, getLang, mountLangSwitch, t, type Lang } from './i18n.js';

export type PageId = 'overview' | 'crawl' | 'review' | 'topics';

const ICONS = {
  overview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  crawl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/></svg>',
  review: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  topics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="12" cy="17" r="3"/><path d="M9.6 9.5 11 14.3M14.4 9.5 13 14.3"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
};

const CORE_PAGES: Array<{ id: PageId; href: string; key: 'navOverview' | 'navCrawl' | 'navReview' | 'navTopics' }> = [
  { id: 'overview', href: './index.html', key: 'navOverview' },
  { id: 'crawl', href: './crawl.html', key: 'navCrawl' },
  { id: 'review', href: './review.html', key: 'navReview' },
  { id: 'topics', href: './topics.html', key: 'navTopics' },
];

export function renderShell(options: {
  active: PageId;
  lang?: Lang;
  modeText?: string;
  modeKind?: 'online' | 'static';
  extraToolbarHtml?: string;
}): void {
  const lang = options.lang ?? getLang();
  applyDocumentLang(lang);

  const activeMeta = CORE_PAGES.find(p => p.id === options.active) ?? CORE_PAGES[0];
  const sidebar = document.getElementById('shell-sidebar');
  const topbar = document.getElementById('shell-topbar');
  const backdrop = document.getElementById('shell-backdrop');

  if (sidebar) {
    sidebar.innerHTML = `
      <a class="brand-link" href="./index.html">
        <span class="brand-mark">${lang === 'fa' ? 'ن' : 'N'}</span>
        <span>
          <span class="brand-name">${escapeHtml(t('brand', lang))}</span>
          <span class="brand-sub">${escapeHtml(t('brandSub', lang))}</span>
        </span>
      </a>
      <div>
        <div class="side-group-label">${escapeHtml(t('navMain', lang))}</div>
        <nav class="side-nav" aria-label="${escapeHtml(t('navMain', lang))}">
          ${location.hostname === '127.0.0.1' ? `<a class="side-link" href="http://127.0.0.1:4180/">${ICONS.topics}<span>${lang === 'fa' ? 'کاوش و نظارت بر محتوا' : 'Content workspace'}</span></a>` : ''}
          ${CORE_PAGES.map(p => `
            <a class="side-link ${p.id === options.active ? 'active' : ''}" href="${p.href}" ${p.id === options.active ? 'aria-current="page"' : ''}>
              ${ICONS[p.id]}
              <span>${escapeHtml(t(p.key, lang))}</span>
            </a>
          `).join('')}
        </nav>
      </div>
      <div class="side-secondary">
        <div class="side-group-label">${escapeHtml(t('navSecondary', lang))}</div>
        <nav class="side-nav" aria-label="${escapeHtml(t('navSecondary', lang))}">
          <a class="side-link" href="./client-overview.html">${ICONS.doc}<span>${escapeHtml(t('navClientOverview', lang))}</span></a>
          <a class="side-link" href="./manager-milestones.html">${ICONS.doc}<span>${escapeHtml(t('navMilestones', lang))}</span></a>
          <a class="side-link" href="./ninisite_all_in_one.html" target="_blank" rel="noreferrer">${ICONS.doc}<span>${escapeHtml(t('navAnalysis', lang))}</span></a>
        </nav>
      </div>
      <div class="side-footer">
        <strong>${ICONS.shield} ${escapeHtml(t('aggregateOnly', lang))}</strong>
        <p>${escapeHtml(t('aggregateNote', lang))}</p>
      </div>
    `;
  }

  if (topbar) {
    const pillClass = options.modeKind ? `mode-pill ${options.modeKind}` : 'mode-pill';
    const modeLabel = options.modeText || (options.modeKind === 'online' ? t('localConnected', lang) : t('staticMode', lang));
    topbar.innerHTML = `
      <div class="topbar-left">
        <button type="button" class="mobile-menu-btn" id="shell-menu-btn" aria-label="${escapeHtml(t('menuOpen', lang))}" aria-expanded="false">
          ${ICONS.menu}
        </button>
        <div class="breadcrumb">
          <span>${escapeHtml(t('brand', lang))}</span>
          <span aria-hidden="true">/</span>
          <strong>${escapeHtml(t(activeMeta.key, lang))}</strong>
        </div>
      </div>
      <div class="topbar-right">
        <span class="${pillClass}" id="shell-mode-pill"><i></i><span id="shell-mode-text">${escapeHtml(modeLabel)}</span></span>
        ${options.extraToolbarHtml || ''}
        <div class="lang-switch" data-lang-switch aria-label="${escapeHtml(t('langSwitch', lang))}"></div>
      </div>
    `;
    mountLangSwitch(topbar);

    const btn = topbar.querySelector<HTMLButtonElement>('#shell-menu-btn');
    const toggle = (open: boolean) => {
      sidebar?.classList.toggle('open', open);
      backdrop?.classList.toggle('open', open);
      btn?.setAttribute('aria-expanded', String(open));
      btn?.setAttribute('aria-label', t(open ? 'menuClose' : 'menuOpen', lang));
    };
    btn?.addEventListener('click', () => toggle(!sidebar?.classList.contains('open')));
    if (backdrop && !backdrop.dataset.bound) {
      backdrop.dataset.bound = '1';
      backdrop.addEventListener('click', () => toggle(false));
    }
  }
}

export function setShellMode(kind: 'online' | 'static', text: string): void {
  const pill = document.getElementById('shell-mode-pill');
  const label = document.getElementById('shell-mode-text');
  if (pill) pill.className = `mode-pill ${kind}`;
  if (label) label.textContent = text;
}
