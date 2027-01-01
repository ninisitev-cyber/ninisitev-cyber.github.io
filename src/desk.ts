import { displaySource } from './words.js';

type Row = Record<string, any>;
type Pair = [string, number];
type Page = 'overview' | 'content' | 'ads' | 'review' | 'keywords' | 'quality';
const shell = document.querySelector<HTMLElement>('#shell')!;
const dialog = document.querySelector<HTMLDialogElement>('#modal')!;
const notice = document.querySelector<HTMLElement>('#notice')!;
const storage = 'ninisite-watch-lang';
let fa = localStorage.getItem(storage) !== 'en';
const l = (en: string, prs: string) => (fa ? prs : en);
const esc = (x: unknown = '') =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
const num = (n: number) => new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US').format(n);
const date = (s: string) =>
  new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(s),
  );
const icon = (id: string) => `<svg class="icon" aria-hidden="true"><use href="./icons.svg#${id}"/></svg>`;
const dirIcon = () => icon(fa ? 'ArrowLeft' : 'ArrowRight');
const dictionary: Record<string, [string, string]> = {
  sampleOpinion: ['Sample brand opinion', 'نظر نمونه درباره برند'],
  overview: ['Overview', 'نمای کلی'],
  content: ['Explore content', 'کاوش محتوا'],
  ads: ['Ad opportunities', 'فرصت‌های تبلیغاتی'],
  review: ['Moderation', 'نظارت بر محتوا'],
  keywords: ['Keyword library', 'مدیریت کلیدواژه‌ها'],
  quality: ['Evaluation', 'ارزیابی عملکرد'],
  balanced: ['Balanced', 'متعادل'],
  diverse: ['More discussions', 'تنوع گفت‌وگو'],
  relevance: ['Best matches', 'نزدیک‌ترین نتایج'],
  audit: ['Model referral', 'ارجاع مدل'],
  priorAudit: ['Earlier model referral', 'ارجاع پیشین مدل'],
  abuse: ['Possible abuse', 'احتمال آزار'],
  danger: ['Possible violence or danger', 'احتمال خشونت یا خطر'],
  sexual_safety: ['Sexual safety concern', 'نیاز به بررسی ایمنی جنسی'],
  self_harm: ['Possible self-harm reference', 'احتمال اشاره به خودآزاری'],
  medical_claim: ['Possible health claim', 'ادعای احتمالی درباره سلامت'],
  deception: ['Possible deception', 'احتمال فریب'],
  admin: ['Administrator', 'مدیر سیستم'],
  operator: ['Operator', 'بازبین'],
  analyst: ['Analyst', 'تحلیلگر'],
  question: ['Questions', 'پرسش‌ها'],
  experience: ['Experiences', 'تجربه‌ها'],
  purchase: ['Shopping needs', 'نیاز به خرید'],
  advice: ['Advice', 'پیشنهادها'],
  discussion: ['General discussion', 'گفت‌وگوی عمومی'],
  pregnancy: ['Pregnancy', 'بارداری'],
  beauty: ['Beauty & care', 'زیبایی و مراقبت'],
  education: ['Education', 'آموزش'],
  health: ['Health', 'سلامت'],
  finance: ['Finance', 'امور مالی'],
  home: ['Home', 'خانه'],
  shopping: ['Shopping', 'خرید'],
  technology: ['Technology', 'فناوری'],
  food: ['Food', 'خوراکی‌ها'],
  travel: ['Travel & transport', 'سفر و حمل‌ونقل'],
  parenting: ['Parenting', 'فرزندپروری'],
  topic: ['Topic', 'تاپیک'],
  reply: ['Reply', 'پاسخ'],
  excerpt: ['Historical excerpt', 'بخشی از متن بایگانی'],
  high: ['High', 'زیاد'],
  medium: ['Medium', 'متوسط'],
  low: ['Low', 'کم'],
  unknown: ['Unclear', 'نامشخص'],
  positive: ['Positive', 'مثبت'],
  negative: ['Negative', 'منفی'],
  mixed: ['Mixed', 'ترکیبی'],
  neutral: ['Neutral', 'خنثی'],
  all: ['All', 'همه'],
  none: ['None', 'ندارد'],
  'health.general': ['General health', 'سلامت عمومی'],
  'education.school': ['School', 'مدرسه'],
  'family.parenting': ['Parenting', 'فرزندپروری'],
  'food.restaurants': ['Restaurants', 'رستوران'],
  'personal_care.hair_care': ['Hair care', 'مراقبت از مو'],
  'personal_care.hygiene': ['Personal hygiene', 'بهداشت شخصی'],
  'transport.general': ['Transport', 'حمل و نقل'],
  'finance.general': ['Finance', 'مالی'],
  'education.preschool': ['Preschool', 'پیش دبستانی'],
  'home_appliances.general': ['Appliances', 'لوازم خانگی'],
  pending: ['Pending', 'در انتظار'],
  reviewed: ['Reviewed', 'بررسی شده'],
  suitable: ['Suitable', 'مناسب'],
  unsuitable: ['Not suitable', 'نامناسب'],
  approve: ['Agreed', 'تأیید شد'],
  reject: ['Disagreed', 'رد شد'],
  keyword: ['Keyword only', 'فقط تطبیق واژه'],
  unclear: ['Insufficient context', 'زمینه ناکافی'],
  concern: ['Potential concern', 'نیازمند بررسی'],
  ordinary: ['Benign context', 'زمینه عادی'],
  conflict: ['Models disagree', 'اختلاف نظر مدل‌ها'],
  relevant: ['Relevant use', 'کاربرد مرتبط'],
  notRelevant: ['Likely unrelated', 'احتمالاً نامرتبط'],
  child_sexual_safety_review: ['Child safety', 'ایمنی کودک'],
  sexual_violence_or_coercion: ['Sexual violence or coercion', 'خشونت یا اجبار جنسی'],
  adult_sexual_explicit: ['Explicit adult content', 'محتوای صریح بزرگسالان'],
  targeted_harassment: ['Harassment', 'آزار هدفمند'],
  hate_or_identity_abuse: ['Hate or identity abuse', 'نفرت‌پراکنی'],
  threat_or_violence: ['Threat or violence', 'تهدید یا خشونت'],
  self_harm_encouragement_or_instructions: ['Encouraging self-harm', 'تشویق به خودآزاری'],
  potentially_dangerous_instructions: ['Dangerous instructions', 'دستورالعمل خطرناک'],
  medical_claim_needs_verification: ['Medical claim to verify', 'ادعای پزشکی نیازمند بررسی'],
  suspected_scam_or_deception_review: ['Possible deception', 'احتمال فریب'],
  commercial_promotion: ['Promotion', 'تبلیغات'],
  persian_profanity: ['Profanity', 'ناسزا'],
  custom: ['Custom', 'سفارشی'],
  ordinary_discussion: ['Ordinary discussion', 'بحث عادی'],
  health_or_reproductive_education: ['Health education', 'آموزش سلامت'],
  adult_relationship_discussion: ['Adult relationships', 'روابط بزرگسالان'],
  adult_sexual_discussion_non_graphic: ['Non-graphic discussion', 'بحث غیرصریح'],
  self_harm_discussion: ['Self-harm discussion', 'بحث خودآزاری'],
  privacy_information_removed: ['Identifiers masked', 'شناسه‌ها پوشانده شد'],
  insufficient_context: ['Insufficient context', 'زمینه ناکافی'],
  neither: ['No exclusion topic', 'فاقد موضوع حذفی'],
  incidental_reference: ['Incidental reference', 'اشاره گذرا'],
  political_content: ['Political topic', 'موضوع سیاسی'],
  religious_content: ['Religious topic', 'موضوع مذهبی'],
  political_and_religious: ['Political and religious topic', 'موضوع سیاسی و مذهبی'],
  uncertain: ['Uncertain', 'نامطمئن'],
  stale: ['The record changed. Reload and try again.', 'رکورد تغییر کرده است. صفحه را تازه کنید.'],
  duplicate: ['That keyword already exists in this category.', 'این واژه در همین دسته ثبت شده است.'],
  invalid: ['Check the fields and try again.', 'مقادیر فرم را بررسی کنید.'],
  invalidKey: ['Invalid access key.', 'کلید دسترسی معتبر نیست.'],
  rate: ['Too many attempts. Try again in a minute.', 'تعداد تلاش زیاد است. یک دقیقه دیگر تلاش کنید.'],
  denied: ['Your role does not allow this action.', 'شما به این عملیات دسترسی ندارید.'],
  signin: ['Sign in to continue.', 'برای ادامه وارد شوید.'],
  internal: ['The request failed. Check the local service.', 'درخواست انجام نشد. سرویس محلی را بررسی کنید.'],
};
const tr = (s: string) => (Object.hasOwn(dictionary, s) ? l(...dictionary[s]) : s);
const nav: Record<Page, string> = {
  overview: 'LayoutGrid',
  content: 'MessagesSquare',
  ads: 'Megaphone',
  review: 'ShieldCheck',
  keywords: 'BookOpenText',
  quality: 'ChartColumn',
};
let overview: Row = {},
  data: Row = {},
  page: Page = 'overview',
  filter: Record<string, string> = {},
  selected = '',
  serial = 0;
let messageTimer: number, searchTimer: number;
const active = () => data.items?.find((r: Row) => r.id === selected);
const canReview = () => ['operator', 'admin'].includes(overview.actor?.role);
const colors = ['#6759de', '#20aa96', '#f2a64e', '#749ae6', '#cb79ae'];
const tag = (text: string, theme = '') => `<span class="tag ${theme}">${esc(text)}</span>`;
const act = (id: string, txt: string, ico = '', cls = '', attrs = '') =>
  `<button type="button" class="btn ${cls}" data-action="${id}" ${attrs}>${ico ? icon(ico) : ''}${esc(txt)}</button>`;
const jump = (id: Page, txt: string, q: Row = {}, cls = 'link') =>
  `<a class="${cls}" href="#${id}?${esc(new URLSearchParams(q).toString())}">${esc(txt)} ${dirIcon()}</a>`;
function toast(s: string) {
  notice.textContent = s;
  notice.classList.add('visible');
  clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => notice.classList.remove('visible'), 3800);
}
const staticHost = () =>
  document.documentElement.hasAttribute('data-samples') || location.hostname.endsWith('.github.io');
let samples: import('./samples.js').Samples;
let snapshot: Row | undefined;
async function api(name: string, body?: Row): Promise<any> {
  if (staticHost()) {
    if (!samples) {
      const { Samples } = await import('./samples.js');
      samples ??= new Samples();
    }
    if (!snapshot) {
      const snap = await fetch('./data/desk-overview.json', { cache: 'no-store' });
      if (!snap.ok) throw new Error(l('Could not load the snapshot.', 'بارگذاری داده‌ها انجام نشد.'));
      snapshot = await snap.json();
    }
    try {
      const response = samples.request(name, body);
      return name === 'overview' ? { ...snapshot, actor: null, urgent: [], sample: response } : response;
    } catch (e) {
      throw new Error(tr((e as Error).message));
    }
  }
  const res = await fetch(
    './api/desk/' + name,
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' },
  );
  const payload = await res.json();
  if (!res.ok) {
    if (res.status === 401 && name !== 'login') login();
    throw new Error(tr(payload.error || 'internal'));
  }
  return payload;
}
function login() {
  if (staticHost()) return;
  dialog.innerHTML = `<form id="auth" class="modal-body"><div class="row"><h2>${l('Workspace access', 'ورود به فضای کاری')}</h2>${closeBtn()}</div>
 <p>${l('Use your local analyst, operator or administrator access key. The Metis API key does not sign you in.', 'کلید دسترسی محلی تحلیلگر، بازبین یا مدیر را وارد کنید. کلید متیس برای ورود نیست.')}</p>
 <small>${l('On this computer, open the private file', 'در این رایانه، فایل خصوصی')} <bdi dir="ltr">data/workbench-access.json</bdi> ${l('and copy the key for your assigned role.', 'را باز کنید و کلید نقش خود را بردارید.')}</small>
 <label>${l('Access key', 'کلید دسترسی')}<input type="password" dir="ltr" name="key" autocomplete="current-password" required autofocus></label>
 <button class="btn primary">${l('Sign in', 'ورود')}</button><span class="error" role="alert"></span></form>`;
  if (!dialog.open) dialog.showModal();
}
const closeBtn = () => act('close', '', 'X', 'quiet', `aria-label="${l('Close', 'بستن')}"`);
function drawShell() {
  document.documentElement.lang = fa ? 'fa' : 'en';
  document.documentElement.dir = fa ? 'rtl' : 'ltr';
  document.title = tr(page) + ' | ' + l('NiniSite Watch', 'دیدبان نی‌نی‌سایت');
  const actor = overview.actor;
  const badge = (key: Page) =>
    staticHost() ? overview.sample.sizes[key] : key === 'review' ? overview.moderation.pending : undefined;
  const navLink = (key: Page) =>
    `<a href="#${key}" class="nav ${page === key ? 'current' : ''}" ${page === key ? 'aria-current="page"' : ''}>${icon(nav[key])}${tr(key)}${badge(key) !== undefined ? `<b>${num(badge(key))}</b>` : ''}</a>`;
  shell.innerHTML = `<a class="skip" href="#work">${l('Skip to content', 'رفتن به محتوا')}</a>
 <div id="shade" data-action="menu"></div><aside>
 <a href="#overview" class="brand"><svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="13" fill="#8072fe"/><path d="M9 19a11 11 0 1 1 6 10l-6 2 2-6" fill="white"/><path d="M15 22v-4m5 7V14m5 8v-4" stroke="#6759de" stroke-width="2.7" stroke-linecap="round"/></svg>
 <span>${l('NiniSite Watch', 'دیدبان نی‌نی‌سایت')}<small>${l('Content intelligence', 'تحلیل محتوای انجمن')}</small></span></a>
 <nav><h3>${staticHost() ? l('Public demo', 'نسخه نمایشی') : l('Workspace', 'فضای کاری')}</h3>${navLink('overview')}${navLink('content')}${navLink('ads')}
 ${!actor || canReview() ? `<h3>${l('Safety & review', 'ایمنی و بازبینی')}</h3>${navLink('review')}${!actor || actor.role === 'admin' ? navLink('keywords') : ''}${navLink('quality')}` : ''}</nav>
 <div class="side-bottom"><div class="source">${icon('Database')}<div>${staticHost() ? l('Published snapshot', 'نسخه منتشرشده') : l('Local snapshot', 'نسخه محلی داده‌ها')}<small>${date(overview.built)}</small></div></div>
 ${staticHost() ? `<a class="btn wide" href="./management.html">${icon('Activity')}${l('Crawl statistics', 'آمار خزش')}</a>` : actor ? `<div class="user"><span class="avatar">${icon('UserRound')}</span><div>${tr(actor.role)}<small dir="auto">${esc(actor.name)}</small></div>${act('logout', '', 'LogOut', 'quiet', `title="${l('Sign out', 'خروج')}"`)}</div>` : act('login', l('Sign in', 'ورود'), 'KeyRound', 'wide')}</div></aside>
 <div class="stage"><header>${act('menu', '', 'Menu', 'quiet mobile', `aria-label="${l('Menu', 'منو')}"`)}
 <form id="global" class="global">${icon('Search')}<input name="q" type="search" autocomplete="off" placeholder="${staticHost() ? l('Search sample messages and brands', 'جست‌وجو در پیام‌ها و برندهای نمونه') : l('Search messages, topics or brands', 'جست‌وجوی پیام، موضوع یا برند')}" aria-label="${l('Search', 'جست‌وجو')}"><kbd>/</kbd></form>
 <div class="tools">${act('lang', l('فارسی', 'English'), 'Languages', 'quiet')}${act('reload', '', 'RefreshCw', 'quiet', `title="${l('Refresh', 'تازه‌سازی')}"`)}
 ${actor || staticHost() ? '' : act('login', l('Sign in', 'ورود'), 'LockKeyhole', 'primary')}</div></header>
 <main id="work" tabindex="-1"></main></div>`;
}
function sampleNotice() {
  if (!staticHost()) return '';
  const home = page === 'overview';
  const text = home
    ? l(
        'The charts show the real snapshot. Explore 20 fictional examples in each section.',
        'نمودارها آمار واقعی را نشان می‌دهند. در هر بخش ۲۰ نمونه ساختگی را امتحان کنید.',
      )
    : l(
        'Fictional examples. Edits and notes disappear when you reload this page.',
        'نمونه‌ها ساختگی هستند. با بارگذاری دوباره صفحه، تغییرات و یادداشت‌ها پاک می‌شوند.',
      );
  return `<div class="sample-note">${icon('Info')}<span>${text}</span>${home ? jump('content', l('Try it', 'دیدن نمونه‌ها')) : act('reset-demo', l('Reset demo', 'بازنشانی نمونه‌ها'), 'RefreshCw', 'quiet')}</div>`;
}
const heading = (title: string, desc: string, buttons = '') =>
  `<div class="heading"><div><h1>${title}</h1><p>${desc}</p></div><div class="toolbar">${buttons}</div></div>` +
  sampleNotice();
const panelTitle = (title: string, action = '') => `<div class="row"><h2>${title}</h2>${action}</div>`;
function crawlStatus() {
  const c = overview.crawl;
  if (!staticHost() || !c) return '';
  return `<a class="crawl-status" href="./crawl.html?view=published#failure-audit">
    <b>${icon('Activity')}${l('Crawl audit','بررسی خزش')}</b>
    <span>${num(c.pages)} ${l('successful pages','صفحه موفق')}</span>
    <span>${num(c.audited)} ${l('browser checks','بررسی مرورگر')}</span>
    <span class="failed">${num(c.failed)} ${l('failed URLs','نشانی ناموفق')}</span>
    <span>${num(c.archived)} ${l('reply links matched in archive','پاسخ پیدا شده در بایگانی')}</span>
    ${dirIcon()}</a>`;
}
function home() {
  const { stats: s, summary: m, moderation: v, urgent } = overview;
  const kpi = (title: string, value: number, iconName: string, hint: string, theme: string, link: Page) =>
    `<a class="card kpi ${theme}" href="#${link}"><div class="row"><span class="square">${icon(iconName)}</span>${icon('ArrowUpRight')}</div><span>${title}</span><strong>${num(value)}</strong><small>${hint}</small></a>`;
  let offset = 0;
  const parts = m.needs
    .map(([key, n]: Pair, i: number) => {
      const fraction = (n / m.total) * 100,
        begin = offset;
      offset += fraction;
      return `<circle cx="60" cy="60" r="48" stroke="${colors[i]}" stroke-width="14" fill="none" pathLength="100" stroke-dasharray="${Math.max(0.4, fraction - 0.55)} 100" stroke-dashoffset="-${begin}" transform="rotate(-90 60 60)"/>`;
    })
    .join('');
  const bars = m.topics
    .slice(0, 6)
    .map(
      ([key, n]: Pair, i: number) =>
        `<a class="bar" href="#content?topic=${key}"><span>${tr(key)}</span><i><em style="width:${(100 * n) / m.topics[0][1]}%;background:${i === 0 ? '#6356d9' : '#a29aef'}"></em></i><b>${num(n)}</b></a>`,
    )
    .join('');
  return (
    heading(
      l('Overview', 'نمای کلی'),
      l(
        'Explore discussions and review content from the indexed forum sample.',
        'مروری بر گفت‌وگوها و موارد نیازمند بررسی در نمونه ذخیره‌شده انجمن.',
      ),
      canReview() || !overview.actor
        ? jump(
            'review',
            staticHost() ? l('Try a review', 'بازبینی نمونه') : l('Start review', 'شروع بازبینی'),
            {},
            'btn primary',
          )
        : jump('content', tr('content'), {}, 'btn primary'),
    ) +
    `<div class="metrics">
 ${kpi(l('Indexed messages', 'پیام‌های نمایه‌شده'), s.messages, 'MessagesSquare', num(s.pages) + ' ' + l('source pages', 'صفحه منبع'), 'violet', 'content')}
 ${kpi(l('Discussions', 'گفت‌وگوها'), s.threads, 'Layers', num(m.topics.length) + ' ' + l('searchable themes', 'موضوع قابل جست‌وجو'), 'blue', 'content')}
 ${kpi(l('Ad candidates', 'فرصت‌های تبلیغاتی'), overview.contexts, 'Megaphone', l('For contextual review', 'برای بررسی تناسب موضوعی'), 'green', 'ads')}
 ${kpi(l('Pending review', 'در انتظار بازبینی'), v.pending, 'ShieldAlert', num(v.high) + ' ' + l('high priority', 'مورد با اولویت زیاد'), 'amber', canReview() || !overview.actor ? 'review' : 'content')}</div>
 ${crawlStatus()}
 <div class="charts">
 <section class="card">${panelTitle(l('Top discussion themes', 'موضوع‌های پرگفت‌وگو'), jump('content', l('Explore', 'کاوش')))}
 <p class="sub">${l('Messages can match several themes.', 'هر پیام می‌تواند چند موضوع داشته باشد.')}</p><div class="bars">${bars}</div></section>
 <section class="card">${panelTitle(l('What people discuss', 'نوع مشارکت در انجمن'))}<p class="sub">${l('One estimated purpose per message', 'برآورد یک نوع مشارکت برای هر پیام')}</p>
 <div class="breakdown"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true">${parts}</svg><div><strong>${num(m.total)}</strong><small>${l('messages', 'پیام')}</small></div></div>
 <div class="legend">${m.needs.map(([k, n]: Pair, i: number) => `<a href="#content?need=${k}"><i style="background:${colors[i]}"></i>${tr(k)}<b>${num(n)}</b></a>`).join('')}</div></div></section>
 </div>
 <section class="card brands">${panelTitle(l('Brand mentions', 'اشاره به برندها'), jump('ads', tr('ads')))}<div class="chips">${m.brands.map(([b, n]: Pair) => `<a class="chip" href="#content?brand=${encodeURIComponent(b)}">${esc(b)} <b>${num(n)}</b></a>`).join('')}</div></section>
 ${urgent.length ? `<section class="card">${panelTitle(l('Review next', 'اولویت‌های بازبینی'), jump('review', l('All pending', 'همه موارد')))}${urgent.map((r: Row) => `<a href="#review?id=${encodeURIComponent(r.id)}" class="urgent">${tag(tr(r.priority), r.priority)}<span dir="auto">${esc(r.title)}</span><small>${tr(r.reason)}</small>${dirIcon()}</a>`).join('')}</section>` : ''}
 <p class="foot">${staticHost() ? l('The demo runs in your browser. No ads or decisions are sent to the forum.', 'نسخه نمایشی در مرورگر شما اجرا می‌شود. هیچ تبلیغ یا تصمیمی به انجمن ارسال نمی‌شود.') : l('Local sample only. Contextual suggestions are provisional. No ads or moderation actions are sent to the forum.', 'فقط نمونه محلی نمایش داده می‌شود. هیچ تبلیغ یا تصمیم نظارتی به انجمن ارسال نمی‌شود.')}</p>`
  );
}

const reasons = ['audit', 'priorAudit', 'keyword', 'concern', 'unclear', 'conflict', 'ordinary', 'relevant', 'notRelevant'];
const levels = ['high', 'medium', 'low'];
const opt = (keys: string[], val = '') =>
  keys.map((k) => `<option value="${esc(k)}" ${k === val ? 'selected' : ''}>${esc(tr(k))}</option>`).join('');
const pairs = (name: string) => (overview.sample || overview).summary[name].map(([key]: Pair) => key);
const url = (params: Row) => `#${page}?${esc(new URLSearchParams(params).toString())}`;
const href = (patch: Row) => url({ ...filter, id: '', page: '', ...patch });
function filters() {
  const pick = (key: string, name: string, choices: string[], all = true) =>
    `<label>${name}<select name="${key}">${all ? `<option value="">${l('All', 'همه')}</option>` : ''}${opt(choices, filter[key])}</select></label>`;
  const field = (key: string, name: string, placeholder: string, extra = '') =>
    `<label>${name}<input name="${key}" dir="auto" type="search" maxlength="120" placeholder="${placeholder}" value="${esc(filter[key])}" ${extra}></label>`;
  const q = field('q', l('Keywords', 'عبارت جست‌وجو'), l('Search text or title', 'جست‌وجو در متن یا عنوان'));
  const review = page === 'review';
  return `<form id="filters" class="card filters">
 ${q}
 ${
   review
     ? pick('status', l('Review status', 'وضعیت بررسی'), ['pending', 'reviewed', 'all'], false) +
       pick('priority', l('Priority', 'اولویت'), levels) +
       pick(
         'reason',
         l('Assessment', 'ارزیابی'),
         staticHost() ? ['concern', 'ordinary', 'unclear'] : reasons,
       ) +
       field('term', l('Matched term', 'واژه یافت‌شده'), l('Exact term', 'عین واژه'))
     : pick('topic', l('Theme', 'موضوع'), pairs('topics')) +
       field('brand', l('Brand', 'برند'), l('Any brand', 'نام برند'), 'list="brands"') +
       pick('need', l('Purpose', 'نوع مشارکت'), pairs('needs')) +
       pick('opinion', l('Brand opinion', 'نظر درباره برند'), [
         'positive',
         'negative',
         'neutral',
         'mixed',
         'unknown',
       ])
 }
 ${pick('kind', l('Source', 'نوع محتوا'), review && !staticHost() ? ['topic', 'reply', 'excerpt'] : ['topic', 'reply'])}
 <div class="toolbar"><button class="btn primary">${icon('Search')}${l('Apply', 'اعمال')}</button><a class="btn quiet" href="#${page}">${l('Reset', 'پاک کردن')}</a></div>
 <datalist id="brands">${pairs('brands')
   .map((b: string) => `<option value="${esc(b)}"></option>`)
   .join('')}</datalist>
 ${['cluster', 'thread', 'screen', 'suitability', 'comparison', 'order', 'archive']
   .filter((k) => filter[k])
   .map((k) => `<input type="hidden" name="${k}" value="${esc(filter[k])}">`)
   .join('')}
 </form>${filter.cluster ? `<a class="chip thread" href="${href({ cluster: '' })}">${l('Cluster', 'خوشه')} · ${esc(data.clusters.find((c: Row) => c.id === filter.cluster)?.title || filter.cluster)} ${icon('X')}</a>` : ''}${filter.thread ? `<a class="chip thread" href="${href({ thread: '' })}">${l('Discussion', 'گفت‌وگو')} #${esc(filter.thread)} ${icon('X')}</a>` : ''}`;
}
function insights() {
  const strip = (key: string, label: string, stats: Pair[]) =>
    stats.length
      ? `<div><b>${label}</b><div class="chips">${stats
          .slice(0, 6)
          .map(([v, n]) => `<a class="chip" href="${href({ [key]: v })}">${esc(tr(v))}<b>${num(n)}</b></a>`)
          .join('')}</div></div>`
      : '';
  return `<details class="card insights"><summary>${icon('ChartColumn')}${l('Themes, clusters and opinions', 'موضوع‌ها، خوشه‌ها و نظرها')}<span>${l('View breakdown', 'نمایش جزئیات')}</span></summary>
 <div class="insight-grid">
 ${strip('topic', l('Themes', 'موضوع‌ها'), data.topics)}${strip('need', l('Estimated purpose', 'نوع مشارکت احتمالی'), data.needs)}
 ${strip('brand', l('Brand mentions', 'برندها'), data.brands)}${strip('opinion', staticHost() ? tr('sampleOpinion') : l('GPT-4.1 opinions per brand mention', 'نظر درباره هر برند به تشخیص GPT-4.1'), data.opinions)}
 ${
   data.clusters.length
     ? `<div class="groups clusters"><b>${l('Related discussions', 'گفت‌وگوهای مشابه')}</b><p class="sub">${l('Text clusters named by GPT-4.1 on a smaller discovery sample. Groups may overlap.', 'خوشه‌های متن از نمونه کوچک‌تر اکتشافی با نام‌گذاری GPT-4.1. ممکن است اعضای مشترک داشته باشند.')}</p>
 <div class="chips">${data.clusters.map((c: Row) => `<a class="chip" href="${href({ cluster: c.id })}"><span dir="auto">${esc(c.title)}</span><b>${num(c.n)}</b></a>`).join('')}</div></div>`
     : ''
 }
 <div class="groups top-threads"><b>${l('Most active matching discussions', 'گفت‌وگوهای دارای بیشترین تطبیق')}</b>${data.groups.map((g: Row) => `<a href="${href({ thread: g.id })}"><span dir="auto">${esc(g.title)}</span><b>${num(g.n)}</b></a>`).join('')}</div></div>
 </details>`;
}
function highlighted(str: string, r: Row) {
  const words = [
    ...new Set(
      [
        ...(filter.q || '').split(/\s+/),
        filter.brand,
        ...r.brands,
        r.flag?.term,
        ...r.matches.map((m: Row) => m.term),
      ].filter(Boolean),
    ),
  ] as string[];
  if (!words.length) return esc(str);
  const pattern = words
    .sort((a, b) => b.length - a.length)
    .map(displaySource)
    .filter(Boolean)
    .join('|');
  if (!pattern) return esc(str);
  return str
    .split(new RegExp('(' + pattern + ')', 'giu'))
    .map((v, i) => (i % 2 ? `<mark>${esc(v)}</mark>` : esc(v)))
    .join('');
}
const sourceLabel = (r: Row) => (staticHost() ? `<bdi dir="ltr">${esc(r.id)}</bdi>` : date(r.captured));
function list() {
  const pages = Math.ceil(data.total / 12),
    p = data.page;
  const turn = (forward: boolean) =>
    `<a class="btn quiet ${(forward ? p >= pages : p <= 1) ? 'disabled' : ''}" aria-label="${forward ? l('Next page', 'صفحه بعد') : l('Previous page', 'صفحه قبل')}" href="${href({ page: p + (forward ? 1 : -1) })}">${icon(forward === fa ? 'ChevronLeft' : 'ChevronRight')}</a>`;
  return `<section class="card results" aria-label="${l('Results', 'نتایج')}"><div class="pager">${turn(false)}<b>${num(p)} ${l('of', 'از')} ${num(pages)}</b>${turn(true)}</div>
 <div class="list">${data.items
   .map(
     (
       r: Row,
     ) => `<button type="button" class="item" data-action="pick" data-id="${esc(r.id)}" aria-pressed="${selected === r.id}">
 <span class="row"><small>${tr(r.kind)} · ${sourceLabel(r)}</small>${page === 'review' ? tag(tr(r.priority), r.priority) : r.topics.length ? tag(tr(r.topics[0]), 'violet') : ''}</span>
 <b dir="auto">${highlighted(r.title || tr(r.kind), r)}</b><span dir="auto" class="snippet">${highlighted(r.text.slice(0, 210), r)}</span>
 ${page === 'review' ? `<span class="item-info">${tr(r.reason)} ${r.feedback ? tag(tr(r.feedback.decision), 'green') : ''}</span>` : page === 'ads' && r.suitability ? `<span class="item-info">${suitabilityTag(r)}</span>` : ''}</button>`,
   )
   .join('')}</div></section>`;
}
const names = (keys: string[]) => keys.map((k) => esc(tr(k))).join(l(', ', '، '));
function rationale(r: Row) {
  if (r.explanation)
    return `<div class="reason"><b>${icon('ShieldAlert')}${tr(r.reason)}</b><p>${esc(r.explanation[fa ? 1 : 0])}</p></div>`;
  const text: Record<string, string> = {
    priorAudit: l(
      'An earlier GPT-4.1 check referred this message. The text is unchanged. Review it in context.',
      'مدل GPT-4.1 در ارزیابی قبلی این پیام را ارجاع داده است. متن تغییری نکرده است. آن را در زمینه گفت‌وگو بررسی کنید.',
    ),
    audit: l(
      'A separate GPT-4.1 check suggested review. The original scan did not flag this message. Read the surrounding discussion and decide whether the concern is supported.',
      'در ارزیابی جداگانه، GPT-4.1 این پیام را برای بررسی پیشنهاد کرد. پویش اولیه آن را علامت نزده بود. با خواندن گفت‌وگو، درستی این برداشت را بسنجید.',
    ),
    keyword: l(
      'A whole word or phrase matched. Its use may be harmless. Read the surrounding text before deciding.',
      'واژه یا عبارت کامل پیدا شد. ممکن است کاربرد آن بی‌ضرر باشد. متن اطراف آن را بخوانید.',
    ),
    concern: l(
      'A content label indicates a possible concern. Check who is speaking, quotations and intent.',
      'برچسب محتوا احتمال مشکل را نشان می‌دهد. گوینده، نقل قول و هدف متن را بررسی کنید.',
    ),
    conflict: l(
      'The earlier labels and the second model disagree. Compare both readings against the message.',
      'ارزیابی قبلی و مدل دوم هم‌نظر نیستند. هر دو برداشت را با متن مقایسه کنید.',
    ),
    unclear: l(
      'There is too little context or the risk is uncertain. Open the source before deciding.',
      'اطلاعات کافی نیست یا خطر نامشخص است. پیش از تصمیم، منبع اصلی را بخوانید.',
    ),
    ordinary: l(
      'The second model found no clear harm in this discussion. Check the full text before confirming.',
      'مدل دوم نشانه واضحی از آسیب پیدا نکرده است. پیش از تأیید، متن کامل را بخوانید.',
    ),
    relevant: l(
      'GPT-4.1 linked this term to the flagged category in the excerpt. Relevance alone does not establish a violation.',
      'در این بخش، GPT-4.1 کاربرد واژه را مرتبط با دسته گزارش دانسته است. این به تنهایی نشانه تخلف نیست.',
    ),
    notRelevant: l(
      'GPT-4.1 found the use unrelated to the flagged category in this excerpt. Verify in the full discussion.',
      'GPT-4.1 کاربرد واژه را در این بخش نامرتبط با دسته گزارش دانسته است. متن کامل را بررسی کنید.',
    ),
  };
  return `<div class="reason"><b>${icon('ShieldAlert')}${tr(r.reason)}</b><p>${text[r.reason]}</p></div>`;
}
function detail(r: Row) {
  const review = page === 'review';
  const row = (name: string, s: string) => (s ? `<div class="fact"><dt>${name}</dt><dd>${s}</dd></div>` : '');
  const body = (
    r.kind === 'topic' && r.text.startsWith(r.title + '\n') ? r.text.slice(r.title.length) : r.text
  )
    .trim()
    .replace(/\n{2,}/g, '\n');
  const matches = [...r.matches, ...(r.flag ? [r.flag] : [])];
  const chips = [...new Set(matches.map((m) => tag(m.term + ' · ' + tr(m.category), 'amber')))].join('');
  const facts =
    (r.placement ? row(l('Possible placement', 'پیشنهاد جایگاه'), esc(r.placement[fa ? 1 : 0])) : '') +
    (review ? '' : row(l('Matched terms', 'واژه‌های یافت‌شده'), chips)) +
    row(l('Earlier risk', 'خطر ارزیابی قبلی'), review && r.risk ? tr(r.risk) : '') +
    (review ? '' : row(l('Earlier labels', 'برچسب‌های قبلی'), names(r.prior))) +
    (review ? '' : row(l('GPT-4.1 context', 'ارزیابی GPT-4.1'), r.assessment ? esc(tr(r.assessment)) : '')) +
    row(l('Themes', 'موضوع‌ها'), names(r.topics)) +
    row(l('Model topics', 'موضوع‌های مدل'), names(r.topicLabels)) +
    (!review
      ? row(
          l('Related clusters', 'خوشه‌های مرتبط'),
          data.clusters
            .filter((c: Row) => r.clusters.includes(c.id))
            .map((c: Row) => jump('content', c.title, { cluster: c.id }))
            .join(''),
        )
      : '') +
    row(l('Purpose estimate', 'نوع مشارکت احتمالی'), r.kind === 'excerpt' ? '' : tr(r.need)) +
    row(
      staticHost() ? tr('sampleOpinion') : l('Brand · GPT-4.1', 'برند · GPT-4.1'),
      r.brands.map((b: string) => tag(b + ' · ' + tr(r.opinions[b] || 'unknown'), 'violet')).join(''),
    ) +
    row(
      l('Exclusion screen', 'غربال موضوعی'),
      r.eligibility ? tr(r.eligibility) : page === 'ads' ? l('Unassessed', 'ارزیابی نشده') : '',
    );
  return `<div class="row"><small>${tr(r.kind)} · ${sourceLabel(r)}${staticHost() ? '' : ' · #' + esc(r.sourcePage)}</small>
 ${staticHost() ? tag(l('Sample', 'نمونه'), 'violet') : `<a class="link" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${r.archivedReply?l('Discussion page','صفحه گفت‌وگو'):l('Original', 'منبع اصلی')} ${icon('ExternalLink')}</a>`}</div>
 <h2 dir="auto">${highlighted(r.title, r)}</h2>
 ${body ? `<div class="message" dir="auto" tabindex="0">${highlighted(body, r)}</div>` : ''}
 ${r.archivedReply ? `<p class="audit-note">${icon('Info')}${l('The direct reply link returned HTTP 410. This saved copy is excluded from ad candidates.','پیوند مستقیم پاسخ خطای ۴۱۰ داد. این نسخه ذخیره‌شده از فهرست تبلیغات کنار گذاشته شده است.')}</p>` : ''}
 ${review ? rationale(r) : ''}
 ${review && r.originalOnly ? `<p class="audit-note">${icon('Info')}${l('The separate GPT-4.1 check found no clear concern. Compare that reading with the original referral above.', 'مدل GPT-4.1 در بررسی جداگانه نشانه روشنی از مشکل پیدا نکرد. این برداشت را با دلیل ارجاع اولیه مقایسه کنید.')}</p>` : ''}
 ${
   review
     ? `<dl>${row(l('Matched terms', 'واژه‌های یافت‌شده'), chips || (staticHost() ? tr('none') : ''))}${row(l('GPT-4.1 context', 'ارزیابی GPT-4.1'), r.auditSignal ? esc(tr(r.auditSignal)) : r.assessment ? esc(tr(r.assessment)) : r.flag ? tr(r.reason) : '')}${row(l('Earlier labels', 'برچسب‌های قبلی'), names(r.prior))}</dl>
 ${!r.flag ? `<details class="evidence"><summary>${icon('Info')}${l('Risk & topic details', 'خطر قبلی و جزئیات موضوع')}</summary><dl>${facts}</dl></details>` : ''}`
     : `<dl>${facts}</dl>`
 }
 ${
   !review
     ? (page === 'ads' ? suitabilityForm(r) : '') +
       jump('content', l('Read discussion', 'مشاهده گفت‌وگو'), { thread: r.thread })
     : `<form id="feedback">
 <label>${l('Do you agree with the assessment?', 'آیا با این ارزیابی موافقید؟')}<textarea name="notes" maxlength="500" rows="1" dir="auto" placeholder="${l('Optional feedback · no personal information', 'یادداشت اختیاری، بدون اطلاعات شخصی')}"></textarea></label>
 <div class="toolbar"><button class="btn accept" value="approve">${icon('Check')}${l('Agree', 'تأیید ارزیابی')}</button><button class="btn reject" value="reject">${icon('X')}${l('Disagree', 'رد ارزیابی')}</button>
 ${act('history', l('History', 'سوابق'), 'Clock', 'quiet')}</div>
 <small>${staticHost() ? l('Feedback stays in this tab until reload.', 'بازخورد فقط تا بارگذاری مجدد در این برگه می‌ماند.') : l('Saves local feedback only. No post is changed.', 'فقط نظر شما ذخیره می‌شود. هیچ پستی تغییر نمی‌کند.')}</small></form>`
 }
 <div class="toolbar back">${act('prev', l('Previous', 'قبلی'), '', 'quiet', data.items[0].id === selected ? 'disabled' : '')}${act('next', l('Next', 'بعدی'), '', 'quiet', data.items.at(-1).id === selected ? 'disabled' : '')}</div>`;
}
const suitabilityTag = (r: Row) =>
  tag(tr(r.suitability.decision), r.suitability.decision === 'suitable' ? 'green' : 'high');
const subjectName = () =>
  [filter.topic && tr(filter.topic), filter.brand?.trim(), filter.q?.trim()].filter(Boolean).join(' + ');
function suitabilityForm(r: Row) {
  const past = r.suitability;
  const status = past
    ? `<p class="decided">${suitabilityTag(r)}<small>${past.actor ? `<bdi>${esc(past.actor)}</bdi>${l(', ', '، ')}` : ''}${date(past.at)}</small></p>${past.notes ? `<p dir="auto">${esc(past.notes)}</p>` : ''}`
    : '';
  if (!data.subject)
    return `<p class="audit-note">${icon('Info')}${l('Filter by theme, keyword or brand to record whether this message suits that subject.', 'برای ثبت تناسب این پیام، ابتدا موضوع، عبارت یا برند را در فیلترها انتخاب کنید.')}</p>`;
  if (!staticHost() && !canReview()) return status && `<div class="suits">${status}</div>`;
  const question = l('Does this message suit an ad about', 'آیا این پیام برای تبلیغ درباره');
  return `<form id="suitability" class="suits">${status}
 <label><span>${question} <bdi>${esc(subjectName())}</bdi>${l('?', ' مناسب است؟')}</span><textarea name="notes" maxlength="500" rows="1" dir="auto" placeholder="${l('Optional note, no personal information', 'یادداشت اختیاری، بدون اطلاعات شخصی')}"></textarea></label>
 <div class="toolbar"><button class="btn accept" value="suitable">${icon('Check')}${tr('suitable')}</button><button class="btn reject" value="unsuitable">${icon('X')}${tr('unsuitable')}</button></div>
 <small>${l('Applies to this subject and this version of the text. No ad is delivered.', 'فقط برای همین موضوع و همین نسخه از متن ثبت می‌شود. تبلیغی ارسال نمی‌شود.')}</small></form>`;
}
function feedbackReport() {
  const metrics = data.outcomes;
  if (!metrics || !metrics.byReason.length) return '';
  return `<details class="card insights"><summary>${icon('ClipboardCheck')}${l('Operator feedback', 'بازخورد بازبین‌ها')}<span>${num(metrics.agreements)} ${l('agreed', 'تأیید')} · ${num(metrics.disagreements)} ${l('disagreed', 'رد')}</span></summary>
 <p class="sub">${l('Disagreements by assessment across the current queue. Each reviewed item counts once.', 'تعداد رد ارزیابی به تفکیک دلیل در کل صف فعلی. آخرین نظر هر مورد شمرده می‌شود.')}</p>
 <div class="chips">${metrics.byReason.map((r: Row) => jump('review', tr(r.reason) + ' · ' + num(r.disagreed) + ' / ' + num(r.total), { status: 'reviewed', reason: r.reason }, 'chip')).join('')}</div></details>`;
}
function orderControls(mode: string) {
  const choices = ['balanced', 'diverse', 'relevance'];
  return `<div class="order-switch" role="group" aria-label="${l('Result ranking', 'ترتیب نتایج')}">${choices
    .map((order) => {
      const to = page === 'quality' ? url({ order }) : href({ order });
      return `<a href="${to}" ${mode === order ? 'aria-current="true"' : ''}>${tr(order)}</a>`;
    })
    .join('')}</div>`;
}
function screeningTabs() {
  const choices = [
    ['', l('All candidates', 'همه موارد')],
    ['assessed', l('Exclusion check done', 'غربال موضوعی انجام شده')],
    ['unassessed', l('Unassessed', 'ارزیابی نشده')],
  ];
  return `<div class="screening"><div class="chips">
    ${choices.map(([key, label]) => `<a class="chip ${(filter.screen || '') === key ? 'chosen' : ''}" href="${href({ screen: key })}">${label}<b>${num(data.screening[key || 'all'])}</b></a>`).join('')}
    </div><p class="sub">${l('The exclusion check covers political and religious topics only.', 'غربال موضوعی فقط به محتوای سیاسی و مذهبی می‌پردازد.')}</p>
    ${
      data.suitability
        ? `<div class="chips suits-tabs"><b>${l('Review result', 'نتیجه بازبینی')}</b>${['', 'pending', 'suitable', 'unsuitable']
            .map(
              (key) =>
                `<a class="chip ${(filter.suitability || '') === key ? 'chosen' : ''}" href="${href({ suitability: key })}">${tr(key || 'all')}<b>${num(data.suitability[key || 'all'])}</b></a>`,
            )
            .join('')}</div>`
        : ''
    }</div>`;
}
function workspace() {
  const review = page === 'review',
    ads = page === 'ads',
    m = (overview.sample || overview).moderation;
  const narrowed = ['q', 'priority', 'term', 'reason', 'kind'].some((k) => filter[k]);
  const controls = review
    ? `<details class="refine" ${narrowed ? 'open' : ''}><summary>${icon('SlidersHorizontal')}${l('Filter queue', 'فیلتر صف')}</summary>${filters()}</details>`
    : filters();
  const exportable = filter.q?.trim() || filter.topic || filter.brand?.trim();
  const btn = ads
    ? staticHost()
      ? act(
          'export-samples',
          l('Export JSON', 'دریافت JSON'),
          'Download',
          'primary',
          data.total ? '' : 'disabled',
        )
      : `<a class="btn primary ${!exportable || !data.total ? 'disabled' : ''}" href="./api/desk/ads/export?${esc(new URLSearchParams(filter).toString())}">${icon('Download')}${l('Export JSON', 'دریافت JSON')}</a>`
    : review
      ? act('scan', l('Scan again', 'پویش مجدد'), 'ScanLine', 'primary')
      : '';
  const desc = review
    ? l(
        'Read the context before deciding. A keyword match alone does not establish a violation.',
        'تطبیق واژه به معنی تخلف نیست. کاربرد آن را در متن بررسی کنید.',
      )
    : ads
      ? staticHost()
        ? l(
            'Export matching examples as JSON. Each placement requires review.',
            'نمونه‌های مطابق را به صورت JSON دریافت کنید. هر جایگاه نیاز به بازبینی دارد.',
          )
        : l(
            'Select a theme, keyword or brand to export provisional contexts. Ad delivery is disabled.',
            'برای دریافت فهرست اولیه، موضوع، عبارت یا برند را انتخاب کنید. ارسال تبلیغات غیرفعال است.',
          )
      : l(
          'Find messages and explore related discussions, needs and brand opinions.',
          'پیام‌ها، گفت‌وگوهای مرتبط، نیازها و نظرها درباره برندها را پیدا کنید.',
        );
  return (
    heading(tr(page), desc, btn) +
    (page === 'content' && overview.archivedReplies
      ? `<div class="chips tabs"><a class="chip ${!filter.archive?'chosen':''}" href="${href({archive:''})}">${tr('all')}</a>
      <a class="chip ${filter.archive?'chosen':''}" href="${href({archive:'1'})}">${l('Archived replies with failed links','پاسخ‌های بایگانی با پیوند نامعتبر')} <b>${num(overview.archivedReplies)}</b></a></div>`
      : '') +
    (review
      ? `<div class="chips tabs">${[
          ['pending', m.pending],
          ['reviewed', m.reviewed],
          ['all', m.total],
        ]
          .map(
            ([k, n]) =>
              `<a class="chip ${filter.status === k ? 'chosen' : ''}" href="${url({ status: k })}">${tr(k)} <b>${num(n)}</b></a>`,
          )
          .join('')}</div>`
      : '') +
    controls +
    (!staticHost() && !review && filter.topic && !filter.thread && !filter.q && data.total
      ? `<div class="order-row"><b>${l('Result ranking', 'ترتیب نتایج')}</b>${orderControls(filter.order || 'balanced')}</div>`
      : '') +
    (ads ? screeningTabs() : '') +
    (review && filter.comparison === 'original'
      ? `<a class="chip thread" href="${href({ comparison: '' })}">${l('Original queue only in the model check', 'فقط در صف اولیه در ارزیابی مدل')}${icon('X')}</a>`
      : '') +
    (review ? feedbackReport() : '') +
    (!data.total
      ? `<section class="card empty">${icon('Inbox')}<h2>${l('No results here', 'نتیجه‌ای یافت نشد')}</h2><a class="link" href="#${page}">${l('Reset filters', 'پاک کردن فیلترها')}</a></section>`
      : (!review ? insights() : '') +
        `<div class="results-title"><b>${num(data.total)} ${l('results', 'نتیجه')}</b> · ${num(data.threads)} ${l('discussions', 'گفت‌وگو')}<small>${l('J / K to move between results', 'حرکت بین نتایج با J و K')}</small></div>
 <div class="split">${list()}<article id="detail" class="card detail" tabindex="-1">${detail(active())}</article></div>`)
  );
}

function library() {
  const rows = data.items.filter(
    (r: Row) =>
      !filter.q ||
      [r.term, tr(r.category), tr(r.severity)].some((v) => v.toLowerCase().includes(filter.q.toLowerCase())),
  );
  return (
    heading(
      tr(page),
      staticHost()
        ? l(
            'Edits rescan all 20 cases and update the evaluation.',
            'هر تغییر، ۲۰ نمونه را دوباره بررسی و ارزیابی را به‌روز می‌کند.',
          )
        : l(
            'Edits rescan the stored sample immediately. Archived flags keep their original terms.',
            'با هر تغییر نمونه ذخیره‌شده دوباره بررسی می‌شود. گزارش‌های بایگانی واژه اصلی خود را حفظ می‌کنند.',
          ),
      act('add', l('Add keyword', 'افزودن واژه'), 'Plus', 'primary'),
    ) +
    `<section class="card library"><div class="row"><b>${num(rows.length)} ${l('terms', 'واژه')} · ${num(data.summary.matched)} ${l('matching messages overall', 'پیام دارای تطبیق در کل')}</b>
 <form id="lookup" class="global">${icon('Search')}<input type="search" dir="auto" name="q" value="${esc(filter.q)}" placeholder="${l('Find a keyword', 'جست‌وجوی واژه')}" aria-label="${l('Find a keyword', 'جست‌وجوی واژه')}"></form></div>
 ${
   rows
     .map(
       (
         r: Row,
       ) => `<div class="term"><b dir="auto">${esc(r.term)}</b><span>${esc(tr(r.category))}</span>${tag(tr(r.severity), r.severity)}
 <div class="toolbar">${jump('review', l('Matches', 'موارد'), { term: r.term, status: 'all' })}
 ${act('edit', '', 'Pencil', 'quiet', `data-id="${r.id}" title="${l('Edit', 'ویرایش')}"`)}${act('remove', '', 'Trash2', 'quiet danger', `data-id="${r.id}" title="${l('Remove', 'حذف')}"`)}</div></div>`,
     )
     .join('') || l('No keywords found', 'واژه‌ای پیدا نشد')
 }</section>`
  );
}
function editTerm(action: string, id: number) {
  const item = data.items.find((r: Row) => r.id === id);
  const remove = action === 'remove';
  const label = remove
    ? l('Remove keyword', 'حذف واژه')
    : item
      ? l('Edit keyword', 'ویرایش واژه')
      : l('Add keyword', 'افزودن واژه');
  dialog.innerHTML = `<form class="modal-body" id="term" data-action-id="${action}" data-id="${id}">
 <div class="row"><h2>${label}</h2>${closeBtn()}</div>
 ${
   remove
     ? `<p>${l('Remove this term and rescan?', 'واژه حذف و داده‌ها دوباره پویش شوند؟')} <b dir="auto">${esc(item.term)}</b></p>`
     : `
 <label>${l('Word or phrase', 'واژه یا عبارت')}<input type="text" name="term" value="${esc(item?.term)}" minlength="2" maxlength="70" dir="auto" required autofocus></label>
 <label>${l('Category', 'دسته‌بندی')}<select name="category">${opt(data.categories, item?.category || 'custom')}</select></label>
 <label>${l('Priority', 'اولویت')}<select name="severity">${opt(levels, item?.severity || 'medium')}</select></label>`
 }
 <button class="btn ${remove ? 'reject' : 'primary'}">${label}</button><span class="error" role="alert"></span></form>`;
  dialog.showModal();
}
async function historyView() {
  const r = active(),
    rows: Row[] = await api('history?id=' + encodeURIComponent(r.id));
  if (active() !== r) return;
  dialog.innerHTML = `<div class="modal-body"><div class="row"><h2>${l('Assessment history', 'سوابق ارزیابی')}</h2>${closeBtn()}</div>
 ${
   rows
     .map(
       (v) => `<div class="record"><b>${tr(v.decision)}</b> · ${esc(v.actor)} · ${date(v.at)}
 ${r.reviewHash !== v.revision ? tag(l('Earlier version', 'نسخه قبلی'), 'amber') : ''}<p dir="auto">${esc(v.notes)}</p></div>`,
     )
     .join('') || l('No feedback yet.', 'هنوز نظری ثبت نشده است.')
 }</div>`;
  dialog.showModal();
}
function pick(id: string) {
  const row = data.items.find((r: Row) => r.id === id);
  if (!row) return;
  selected = id;
  const target = document.getElementById('detail')!;
  target.innerHTML = detail(row);
  document.querySelectorAll<HTMLElement>('.item').forEach((node) => {
    node.setAttribute('aria-pressed', String(node.dataset.id === id));
    if (node.dataset.id === id) node.scrollIntoView({ block: 'nearest' });
  });
  if (window.innerWidth <= 800) target.scrollIntoView({ block: 'start' });
}
function move(step: number) {
  const r = data.items[data.items.indexOf(active()) + step];
  if (r) pick(r.id);
}
const params = (form: HTMLFormElement) => {
  const obj: Record<string, string> = {};
  new FormData(form).forEach((value, k) => {
    if (String(value).trim()) obj[k] = String(value).trim();
  });
  return obj;
};
function go(next: string) {
  if (location.hash === next) void render();
  else location.hash = next;
}
async function render(keep = false) {
  const version = ++serial;
  const [route, query] = location.hash.slice(1).split('?');
  page = Object.hasOwn(nav, route) ? (route as Page) : 'overview';
  filter = Object.fromEntries(new URLSearchParams(query));
  if (page === 'review' && !filter.status) filter.status = 'pending';
  if (!keep) selected = filter.id || '';
  dialog.close();
  try {
    const fresh = await api('overview');
    if (version !== serial) return;
    overview = fresh;
    const blocked = !staticHost() && page !== 'overview' && !overview.actor;
    const denied =
      !staticHost() &&
      ((page === 'keywords' && overview.actor?.role !== 'admin') ||
        (['quality', 'review'].includes(page) && !canReview()));
    const result =
      blocked || denied || page === 'overview' || page === 'quality'
        ? {}
        : await api(page + '?' + new URLSearchParams(filter));
    if (version !== serial) return;
    data = result;
    drawShell();
    const work = document.getElementById('work')!;
    if (!active()) selected = page === 'keywords' ? '' : data.items?.[0]?.id || '';
    work.innerHTML =
      blocked || denied
        ? `<section class="card empty">${icon('LockKeyhole')}<h2>${tr(blocked ? 'signin' : 'denied')}</h2>${blocked ? act('login', l('Sign in', 'ورود'), '', 'primary') : ''}${jump('overview', tr('overview'))}</section>`
        : page === 'overview'
          ? home()
          : page === 'quality'
            ? quality()
            : page === 'keywords'
              ? library()
              : workspace();
    if (blocked) login();
    if (!keep) window.scrollTo(0, 0);
    if (active() && page !== 'keywords' && selected !== data.items[0].id)
      document.querySelector('.item[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  } catch (e) {
    if (version !== serial) return;
    shell.innerHTML = `<section class="card empty"><h2>${esc((e as Error).message)}</h2>${act('reload', l('Retry', 'تلاش دوباره'), 'RefreshCw', 'primary')}${jump('overview', tr('overview'))}</section>`;
  }
}
document.addEventListener('click', async (e) => {
  const target = (e.target as Element).closest<HTMLElement>('[data-action],a');
  if (!target) return;
  if (target.classList.contains('disabled')) {
    e.preventDefault();
    return;
  }
  if (target.classList.contains('skip')) {
    e.preventDefault();
    document.getElementById('work')?.focus();
    return;
  }
  if (target.tagName === 'A') shell.classList.remove('expanded');
  const { action, id } = target.dataset;
  try {
    switch (action) {
      case 'reset-demo': {
        if (!staticHost()) return;
        const { Samples } = await import('./samples.js');
        samples = new Samples();
        go('#' + page);
        toast(l('Demo reset.', 'نمونه‌ها بازنشانی شدند.'));
        break;
      }
      case 'export-samples': {
        if (!staticHost() || page !== 'ads') return;
        const blob = new Blob([JSON.stringify(samples.export(filter), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'sample-ad-contexts.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        break;
      }
      case 'lang':
        fa = !fa;
        localStorage.setItem(storage, fa ? 'fa' : 'en');
        await render(true);
        break;
      case 'menu':
        shell.classList.toggle('expanded');
        break;
      case 'pick':
        pick(id!);
        break;
      case 'prev':
        move(-1);
        break;
      case 'next':
        move(1);
        break;
      case 'history':
        await historyView();
        break;
      case 'login':
        login();
        break;
      case 'close':
        dialog.close();
        break;
      case 'logout':
        await api('logout', {});
        overview = {};
        data = {};
        shell.innerHTML = '';
        go('#overview');
        break;
      case 'add':
      case 'edit':
      case 'remove':
        editTerm(action, Number(id || 0));
        break;
      case 'reload':
        await render(true);
        toast(l('View updated.', 'نمایش به‌روز شد.'));
        break;
      case 'scan': {
        const s = await api('scan', {});
        await render(true);
        toast(num(s.pending) + ' ' + l('pending reviews', 'مورد در انتظار بازبینی'));
        break;
      }
    }
  } catch (err) {
    toast((err as Error).message);
  }
});
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement,
    values = params(form);
  if (form.dataset.saving) return;
  form.dataset.saving = '1';
  try {
    switch (form.id) {
      case 'global':
        go('#content?' + new URLSearchParams(values));
        break;
      case 'filters':
      case 'lookup':
        go('#' + page + '?' + new URLSearchParams(values));
        break;
      case 'auth':
        await api('login', values);
        form.reset();
        await render();
        break;
      case 'term': {
        const id = Number(form.dataset.id),
          old = data.items.find((r: Row) => r.id === id);
        await api('keywords', {
          action: form.dataset.actionId,
          id,
          previous: old?.term,
          oldCategory: old?.category,
          oldSeverity: old?.severity,
          ...values,
        });
        await render(true);
        toast(l('Keyword library updated and messages rescanned.', 'واژه‌ها به‌روز و پیام‌ها پویش شدند.'));
        break;
      }
      case 'suitability': {
        const r = active(),
          decision = (e.submitter as HTMLButtonElement)?.value;
        if (!decision) return;
        const pos = data.items.indexOf(r);
        await api('suitability', {
          id: r.id,
          candidate: r.candidate,
          previous: r.suitability?.id || 0,
          decision,
          notes: values.notes || '',
          topic: filter.topic || '',
          brand: filter.brand || '',
          q: filter.q || '',
        });
        if (filter.suitability === 'pending') selected = data.items[pos + 1]?.id || '';
        await render(true);
        document.getElementById('detail')?.scrollIntoView({ block: 'nearest' });
        toast(
          decision === 'suitable'
            ? l('Marked suitable.', 'مناسب ثبت شد.')
            : l('Marked not suitable.', 'نامناسب ثبت شد.'),
        );
        break;
      }
      case 'feedback': {
        const r = active(),
          decision = (e.submitter as HTMLButtonElement)?.value;
        if (!decision) return;
        const pos = data.items.indexOf(r);
        await api('decision', {
          id: r.id,
          revision: r.reviewHash,
          previous: r.feedback?.id || 0,
          decision,
          notes: values.notes || '',
        });
        if (filter.status === 'pending') selected = data.items[pos + 1]?.id || '';
        await render(true);
        document.getElementById('detail')?.scrollIntoView({ block: 'nearest' });
        toast(l('Feedback saved.', 'نظر شما ثبت شد.'));
        break;
      }
    }
  } catch (err) {
    const msg = (err as Error).message,
      errNode = form.querySelector('.error');
    if (errNode) errNode.textContent = msg;
    else toast(msg);
  } finally {
    delete form.dataset.saving;
  }
});
document.addEventListener('input', (e) => {
  const field = e.target as HTMLInputElement;
  if (field.form?.id !== 'lookup') return;
  clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    if (!field.isConnected) return;
    const pos = field.selectionStart;
    filter = params(field.form!);
    history.replaceState(null, '', '#keywords?' + new URLSearchParams(filter));
    document.getElementById('work')!.innerHTML = library();
    const next = document.querySelector<HTMLInputElement>('#lookup input')!;
    next.focus();
    next.setSelectionRange(pos, pos);
  }, 250);
});
dialog.addEventListener('close', () => {
  if (!dialog.open) dialog.replaceChildren();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') shell.classList.remove('expanded');
  if (
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    dialog.open ||
    (e.target as Element).closest('input,textarea,select')
  )
    return;
  if (e.key === '/') {
    e.preventDefault();
    document.querySelector<HTMLInputElement>('#global input')?.focus();
  }
  if (active() && page !== 'keywords' && ['j', 'k'].includes(e.key)) move(e.key === 'j' ? 1 : -1);
});
window.addEventListener('hashchange', () => void render());
void render();
export {};

function sampleQuality() {
  const rows: Row[] = overview.sample.checks;
  const n = (reason: string, match: boolean) =>
    rows.filter((r) => r.reason === reason && r.matched === match).length;
  const stats = [
    [l('Concern with a match', 'نگران‌کننده با تطبیق'), n('concern', true), 'green'],
    [l('Benign with a match', 'عادی با تطبیق'), n('ordinary', true), 'amber'],
    [l('Concern missed', 'نگران‌کننده بدون تطبیق'), n('concern', false), 'amber'],
    [l('Benign without a match', 'عادی بدون تطبیق'), n('ordinary', false), 'green'],
    [tr('unclear'), n('unclear', true) + n('unclear', false), 'violet'],
  ] as const;
  return (
    heading(
      tr('quality'),
      l(
        'Compare keyword hits with the written assessments for 20 fictional cases.',
        'تطبیق واژه را با ارزیابی نوشته‌شده برای ۲۰ نمونه ساختگی مقایسه کنید.',
      ),
      jump('keywords', tr('keywords'), {}, 'btn primary'),
    ) +
    `<div class="case-stats">${stats.map(([label, value, color]) => `<div class="card"><span class="tag ${color}">${num(value)}</span><b>${label}</b></div>`).join('')}</div>
 <section class="card">${panelTitle(l('Case comparison', 'مقایسه نمونه‌ها'), jump('review', tr('review'), { status: 'all' }))}
 <p class="sub">${l('Open a case to read the reasoning. Your decisions appear alongside the examples. These counts do not measure model accuracy.', 'برای خواندن دلیل ارزیابی روی هر مورد بزنید. نتیجه بازبینی شما کنار هر نمونه می‌آید. این آمار معیار دقت مدل نیست.')}</p>
 ${rows
   .map(
     (r) => `<a class="case-row" href="#review?status=all&amp;id=${r.id}"><b dir="auto">${esc(r.title)}</b>
 <span>${r.matched ? l('Keyword hit', 'واژه یافت شد') : l('No match', 'بدون تطبیق')}</span>
 <span>${tag(tr(r.reason), r.reason === 'ordinary' ? 'green' : r.reason === 'unclear' ? 'violet' : 'amber')}</span>
 <span>${tr(r.decision || 'pending')} ${dirIcon()}</span></a>`,
   )
   .join('')}</section>`
  );
}
function quality() {
  if (staticHost()) return sampleQuality();
  const stats = overview.evaluation;
  if (!stats)
    return `<section class="card empty">${icon('ChartColumn')}<h2>${l('No evaluation for this snapshot', 'برای این نسخه ارزیابی موجود نیست')}</h2>${jump('overview', tr('overview'))}</section>`;
  const { baseline, moderation: m } = stats;
  const mode = ['balanced', 'diverse', 'relevance'].includes(filter.order) ? filter.order : 'balanced';
  const current = stats.rankings?.[mode] || stats.current;
  const threads = current.threads
    ? (Object.values(current.threads) as number[]).reduce((a, b) => a + b, 0)
    : null;
  const percent = (n: number | null) =>
    n === null
      ? '—'
      : new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US', { style: 'percent', maximumFractionDigits: 1 }).format(
          n,
        );
  const values = Object.entries(current.per_topic) as Pair[];
  const resultCount = stats.queries * stats.cutoff;
  const total = values.reduce((sum, [, n]) => sum + n, 0);
  const head = heading(
    tr('quality'),
    l(
      'GPT-4.1 checked a fixed sample without seeing the rankings or earlier flags.',
      'مدل GPT-4.1 نمونه ثابتی را بدون دیدن رتبه‌ها یا گزارش‌های قبلی ارزیابی کرد.',
    ),
    jump(
      'review',
      l('Review referrals', 'بررسی ارجاع‌ها'),
      { reason: 'audit', status: 'all' },
      'btn primary',
    ),
  );
  const line = (name: string, n: number) => `<div class="q-line"><span>${name}</span><b>${num(n)}</b></div>`;
  const rows = values
    .map(([key, n]) => {
      const old = baseline.per_topic[key],
        change = n - old;
      return `<a class="q-score" href="#content?topic=${encodeURIComponent(key)}&order=${mode}">
     <span>${esc(tr(key))}</span><div class="q-meter" aria-hidden="true"><i style="width:${(100 * old) / stats.cutoff}%"></i><i style="width:${(100 * n) / stats.cutoff}%"></i></div>
     <b>${num(old)}</b><b>${num(n)}</b>
     <span class="tag ${change > 0 ? 'green' : change < 0 ? 'amber' : 'flat'}" dir="ltr">${change > 0 ? '+' : ''}${num(change)}</span></a>`;
    })
    .join('');
  return (
    head +
    `<div class="q-layout">
   <section class="card q-search">
   ${panelTitle(l('Search relevance', 'مرتبط بودن نتایج'), icon('ChartColumn'))}
   ${stats.rankings ? orderControls(mode) : ''}
   <div class="q-value"><strong>${percent(current.mean_precision_at_k)}</strong>
   <span>${l('Previously', 'قبلی')} ${percent(baseline.mean_precision_at_k)}</span></div>
   <p class="sub">${l('The model judged ' + num(total) + ' of ' + num(resultCount) + ' results relevant. Each row compares the top ' + num(stats.cutoff) + ' results.', 'مدل ' + num(total) + ' نتیجه از ' + num(resultCount) + ' نتیجه را مرتبط دانست. هر ردیف ' + num(stats.cutoff) + ' نتیجه اول را مقایسه می‌کند.')}</p>
   ${threads ? `<p class="thread-count">${icon('Layers')}${l('Distinct discussions, counted per theme', 'مجموع گفت‌وگوهای متمایز در هر موضوع')} <b>${num(threads)} / ${num(resultCount)}</b></p>` : ''}
   <div class="q-score q-head"><span>${l('Theme', 'موضوع')}</span><span></span><b>${l('Before', 'قبلی')}</b><b>${l('Now', 'فعلی')}</b><span>${l('Change', 'تغییر')}</span></div>
   ${rows}</section>
   <section class="card q-review">
    ${panelTitle(l('Moderation review', 'بررسی نظارت بر محتوا'), icon('ShieldAlert'))}
    <div class="q-value"><strong>${num(stats.sample_size)}</strong><span>${l('sampled messages', 'پیام نمونه')}</span></div>
    <p class="sub">${l('Original queue with ' + num(stats.terms) + ' terms and existing model signals. Historical excerpts excluded.', 'صف اولیه با ' + num(stats.terms) + ' واژه و برچسب‌های پیشین مدل. گزیده‌های بایگانی در نمونه نیستند.')}</p>
    <div class="q-counts">
    ${line(l('Both suggested review', 'پیشنهاد مشترک برای بررسی'), m.tp)}
    <a class="q-line" href="#review?status=all&comparison=original"><span>${l('Original queue only', 'فقط در صف اولیه')} ${dirIcon()}</span><b>${num(m.fp)}</b></a>
    ${line(l('Model check only', 'فقط در ارزیابی جدید'), m.fn)}
    ${line(l('Neither suggested review', 'بدون پیشنهاد بررسی'), m.tn)}
    ${m.unresolved ? line(l('Inconclusive', 'نامشخص'), m.unresolved) : ''}
    </div>
    <div class="reason"><b>${icon('Info')}${l('Operator review needed', 'نیاز به بازبینی انسانی')}</b>
    <p>${l('These are differences in judgment. A model referral does not establish a violation. Existing referrals stay open until reviewed.', 'این اعداد اختلاف ارزیابی را نشان می‌دهند. ارجاع مدل به معنی تخلف نیست. موارد پیشین تا بازبینی در صف می‌مانند.')}</p>
    ${jump('review', l('Inspect ' + num(stats.referrals) + ' additional referrals', 'مشاهده ' + num(stats.referrals) + ' ارجاع جدید'), { reason: 'audit', status: 'all' })}</div>
    <details class="q-extra"><summary>${l('How to read these rates', 'تفسیر نرخ‌ها')}</summary>
    <p class="sub">${l('Against GPT-4.1 only, the original queue included ', 'در مقایسه با نظر مدل، صف اولیه شامل ')}${percent(m.false_positive_rate)} ${l('of the messages it considered clear and missed ', 'از پیام‌های عادی از نظر مدل بود و ')}${percent(m.false_negative_rate)} ${l('of its suggested reviews. There were only ' + num(m.tp + m.fn) + ' positive reference cases. No human benchmark is available.', 'از ارجاع‌های مدل را نداشت. فقط ' + num(m.tp + m.fn) + ' نمونه مثبت از نظر مدل وجود داشت و ارزیابی مستقل انسانی نداریم.')}</p>
    </details>
   </section>
  </div>
  <p class="foot">${date(stats.created)} · ${l('Fixed development sample. Results may change on new discussions.', 'نمونه ثابت دوره توسعه. نتایج در گفت‌وگوهای جدید ممکن است متفاوت باشد.')}</p>`
  );
}
