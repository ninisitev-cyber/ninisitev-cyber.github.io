export type Lang = 'en' | 'fa';

const STORAGE_KEY = 'ninisite-watch-lang';
const STALE_DAYS = 7;

const dict = {
  brand: { en: 'Ninisite Watch', fa: 'دیدبان نی‌نی‌سایت' },
  brandSub: { en: 'Data & AI management', fa: 'پایش داده و هوش مصنوعی' },
  navMain: { en: 'Core workspace', fa: 'فضای اصلی' },
  navOverview: { en: 'Overview', fa: 'نمای کلی' },
  navCrawl: { en: 'Crawl', fa: 'خزش' },
  navReview: { en: 'Labels & review', fa: 'برچسب و بازبینی' },
  navTopics: { en: 'Topics & audience', fa: 'موضوع و مخاطب' },
  navSecondary: { en: 'Reports', fa: 'گزارش‌ها' },
  navClientOverview: { en: 'Stakeholder brief', fa: 'گزارش مشتریان و تیم‌ها' },
  navMilestones: { en: 'Milestones', fa: 'نقاط عطف پروژه' },
  navAnalysis: { en: 'Full analysis HTML', fa: 'گزارش تحلیلی کامل' },
  // Legacy keys kept for backward compatibility
  navDashboard: { en: 'Overview', fa: 'نمای کلی' },
  navControl: { en: 'Crawl', fa: 'خزش' },
  navDetector: { en: 'Labels & review', fa: 'برچسب و بازبینی' },
  navCrawlReview: { en: 'Crawl', fa: 'خزش' },
  navSegmentation: { en: 'Topics & audience', fa: 'موضوع و مخاطب' },
  navPipelineReview: { en: 'Labels & review', fa: 'برچسب و بازبینی' },
  langEn: { en: 'EN', fa: 'EN' },
  langFa: { en: 'FA', fa: 'فا' },
  langSwitch: { en: 'Language', fa: 'زبان' },
  menuOpen: { en: 'Open navigation menu', fa: 'باز کردن منو' },
  menuClose: { en: 'Close navigation menu', fa: 'بستن منو' },
  skipMain: { en: 'Skip to main content', fa: 'رفتن به محتوای اصلی' },
  aggregateOnly: { en: 'Aggregate data only', fa: 'فقط دادهٔ تجمیعی' },
  aggregateNote: {
    en: 'No raw posts, user IDs, or API keys are published in static snapshots.',
    fa: 'هیچ متن خام، شناسهٔ فردی یا کلید دسترسی در تصویر عمومی منتشر نمی‌شود.',
  },
  print: { en: 'Print', fa: 'چاپ' },
  refresh: { en: 'Refresh', fa: 'تازه‌سازی' },
  downloadJson: { en: 'Download aggregate JSON', fa: 'دانلود JSON تجمیعی' },
  localConnected: { en: 'Local server active', fa: 'سرور محلی فعال' },
  staticMode: { en: 'Published snapshot', fa: 'تصویر دادهٔ منتشرشده' },
  dataDate: { en: 'Data date', fa: 'تاریخ داده' },
  staleData: { en: 'Stale (>7 days)', fa: 'دادهٔ قدیمی (بیش از ۷ روز)' },
  freshData: { en: 'Recent (≤7 days)', fa: 'دادهٔ تازه (≤۷ روز)' },
  daysAgo: { en: 'days old', fa: 'روز پیش' },
  today: { en: 'Today', fa: 'امروز' },
  sourceLabel: { en: 'Source', fa: 'منبع' },

  // Status labels
  statusPublished: { en: 'Published', fa: 'منتشرشده' },
  statusReference: { en: 'Reference only', fa: 'فقط مرجع مدل' },
  statusOperational: { en: 'Operational', fa: 'عملیاتی' },
  statusNotReady: { en: 'Not production-ready', fa: 'آمادهٔ تولید نیست' },
  statusNoGold: { en: 'Human gold: 0 verified', fa: 'دادهٔ طلایی انسانی: ۰ تاییدشده' },

  // Overview
  overviewTitle: { en: 'Overview | Ninisite Watch', fa: 'نمای کلی | دیدبان نی‌نی‌سایت' },
  overviewEyebrow: { en: 'NINISITE / MANAGEMENT INTELLIGENCE', fa: 'نی‌نی‌سایت / پنل مدیریت داده' },
  overviewH1a: { en: 'From crawl data to', fa: 'از دادهٔ خزش تا' },
  overviewH1b: { en: 'verified decisions.', fa: 'تصمیم‌های قابل اتکا.' },
  overviewLead: {
    en: 'Unified management view of crawl coverage, content labeling, human review backlog, and cost. Every card shows its data date and warns when snapshots are older than 7 days.',
    fa: 'نمای یکپارچهٔ پوشش خزش، برچسب‌گذاری محتوا، صف بازبینی انسانی و هزینه. هر کارت تاریخ دادهٔ خود را نشان می‌دهد و برای داده‌های قدیمی‌تر از ۷ روز هشدار می‌دهد.',
  },
  quickCrawl: { en: 'Open Crawl status', fa: 'وضعیت خزش' },
  quickAnnotate: { en: 'Start Human Annotation', fa: 'شروع برچسب‌گذاری انسانی' },
  quickReview: { en: 'Open Review Queue', fa: 'صف بازبینی' },
  quickTopics: { en: 'Explore Topics', fa: 'موضوع‌ها و مخاطب' },
  crawlSnapshotTime: { en: 'Latest crawl database update', fa: 'آخرین به‌روزرسانی پایگاه خزش' },
  tehranUpdateNote: {
    en: 'Asia/Tehran · updates when local SQLite or published snapshot refreshes',
    fa: 'زمان تهران · با تازه‌سازی پایگاه محلی یا انتشار تصویر جدید به‌روز می‌شود',
  },
  kpiCrawlTitle: { en: 'Stored crawl pages', fa: 'صفحه‌های خزش‌شده' },
  kpiCrawlSub: { en: 'of in-scope URLs completed', fa: 'از نشانی‌های درون محدوده' },
  kpiLabeledTitle: { en: 'Labeled messages (sample)', fa: 'پیام‌های برچسب‌خورده (نمونه)' },
  kpiLabeledSub: { en: 'Historical labeling sample · not full site', fa: 'نمونهٔ تاریخی ثابت · نه کل سایت' },
  kpiBacklogTitle: { en: 'Human review backlog', fa: 'صف بازبینی انسانی' },
  kpiBacklogSub: { en: 'Routed to review + 1,025 annotation queue', fa: 'ارجاع به بازبینی + ۱٬۰۲۵ پیام صف برچسب‌گذاری' },
  kpiCostTitle: { en: 'Recorded API cost', fa: 'هزینهٔ ثبت‌شدهٔ API' },
  kpiCostSub: { en: 'Conservative ceiling USD · excludes Cohere pilot', fa: 'سقف محافظه‌کارانه دلار · بدون هزینهٔ پایلوت Cohere' },

  // Overview sections
  secDatasets: { en: 'Published dataset catalog', fa: 'فهرست مجموعه‌داده‌های پروژه' },
  secDatasetsSub: {
    en: 'All datasets are read-only aggregates. Human-verified accuracy is still missing until the annotation queue is completed.',
    fa: 'همهٔ مجموعه‌داده‌ها تجمیعی و فقط‌خواندنی هستند. تا تکمیل صف برچسب‌گذاری انسانی، دقت تاییدشده ثبت نشده است.',
  },
  secTrend: { en: 'Labeling sample timeline', fa: 'روند نمونهٔ برچسب‌گذاری' },
  secTrendSub: {
    en: 'Capture timestamps from the fixed 4,819-message labeling sample (fetch time, not original post time).',
    fa: 'زمان دریافت در نمونهٔ ثابت ۴٬۸۱۹ پیامی (زمان خزش، نه زمان انتشار اصلی پست).',
  },
  btnHourly: { en: 'Hourly', fa: 'ساعتی' },
  btnCumulative: { en: 'Cumulative', fa: 'تجمعی' },
  secCoverage: { en: 'Crawl vs labeling coverage', fa: 'مقایسهٔ پوشش خزش و نمونهٔ برچسب' },
  secCoverageSub: {
    en: 'Live crawl queue (crawl-review.json) compared with the older November labeling sample (snapshot.json).',
    fa: 'صف خزش به‌روزتر (crawl-review.json) در برابر نمونهٔ قدیمی‌تر برچسب‌گذاری (snapshot.json).',
  },
  secReview: { en: 'Review routing & moderation backlog', fa: 'توزیع ارجاع به بازبینی انسانی' },
  secReviewSub: {
    en: 'Breakdown of items routed to human reviewers in the historical sample.',
    fa: 'تفکیک مواردی که در نمونهٔ تاریخی به بازبین انسانی ارجاع شده‌اند.',
  },
  secContent: { en: 'Label distribution (sample)', fa: 'توزیع برچسب‌های محتوا (نمونه)' },
  secContentSub: {
    en: 'Top categories observed in the fixed 4,819-message sample. Counts reflect model outputs before human gold calibration.',
    fa: 'دسته‌های پرتکرار در نمونهٔ ثابت ۴٬۸۱۹ پیامی. شمارش‌ها خروجی مدل پیش از کالیبراسیون طلایی انسانی هستند.',
  },
  secCost: { en: 'Token & cost accounting', fa: 'حسابداری توکن و هزینه' },
  secCostSub: {
    en: 'Conservative local cost ceilings from recorded token usage; not a provider invoice.',
    fa: 'سقف محافظه‌کارانهٔ هزینه بر پایهٔ توکن‌های ثبت‌شده؛ فاکتور رسمی ارائه‌دهنده نیست.',
  },
  secLimits: { en: 'Scope & methodology notes', fa: 'محدودیت‌ها و روش‌شناسی' },
  openPage: { en: 'Open section', fa: 'مشاهدهٔ بخش' },
  yes: { en: 'Yes', fa: 'بله' },
  no: { en: 'No', fa: 'خیر' },
  allCategories: { en: 'All categories', fa: 'همهٔ دسته‌ها' },
  searchPlaceholder: { en: 'Filter…', fa: 'جستجو و فیلتر…' },

  // Review page tabs
  reviewTitle: { en: 'Labels & review | Ninisite Watch', fa: 'برچسب و بازبینی | دیدبان نی‌نی‌سایت' },
  reviewEyebrow: { en: 'LABELS, REVIEW & HUMAN ANNOTATION', fa: 'برچسب‌گذاری، بازبینی و ارزیابی انسانی' },
  reviewH1: { en: 'Labels, review queue, and human annotation', fa: 'برچسب‌ها، صف بازبینی و برچسب‌گذاری انسانی' },
  reviewLead: {
    en: 'Inspect flagged excerpts with highlighted matched terms, label the independent human gold set with blind second-reviewer isolation, or run live keyword and hybrid classification.',
    fa: 'شواهد صف بازبینی را با کلیدواژهٔ هایلایت‌شده ببینید، مجموعهٔ طلایی انسانی را با حالت بازبین دوم کور برچسب بزنید، یا تحلیل زندهٔ کلیدواژه و رده‌بند ترکیبی را اجرا کنید.',
  },
  tabQueue: { en: 'Review queue', fa: 'صف بازبینی' },
  tabAnnotate: { en: 'Human annotation', fa: 'برچسب‌گذاری انسانی' },
  tabDetector: { en: 'Keyword & live detector', fa: 'کلیدواژه و تحلیل زنده' },
  tabClassifier: { en: 'Classifier records', fa: 'رکوردهای طبقه‌بند' },

  // Annotation screen (U5)
  annTitle: { en: 'Human annotation workbench', fa: 'میز کار برچسب‌گذاری انسانی' },
  annSubtitle: {
    en: 'One message at a time with parent topic context, keyboard shortcuts (1–6, U, S, ←/→), blind second-reviewer mode, and independent vote export. Final decisions require an adjudicator.',
    fa: 'هر بار یک پیام همراه با عنوان تاپیک، کلیدهای میانبر (۱ تا ۶، U، S، پیکان چپ/راست)، حالت بازبین دوم کور و خروجی مستقل رأی‌ها. تصمیم نهایی نیازمند داوری است.',
  },
  annReviewer: { en: 'Reviewer ID', fa: 'شناسهٔ بازبین' },
  annReviewerPlaceholder: { en: 'e.g. reviewer_a', fa: 'مثلاً reviewer_a' },
  annBlindMode: { en: 'Blind second-reviewer mode', fa: 'حالت بازبین دوم کور' },
  annBlindHelp: {
    en: 'Saves strictly to your own reviewer file and hides other reviewers’ labels.',
    fa: 'تصمیم‌ها جداگانه با شناسهٔ شما ذخیره می‌شود و برچسب بازبین‌های دیگر مخفی می‌ماند.',
  },
  annFilterPending: { en: 'Pending', fa: 'باقی‌مانده' },
  annFilterDone: { en: 'Annotated', fa: 'برچسب‌خورده' },
  annFilterUncertain: { en: 'Uncertain', fa: 'نامطمئن' },
  annFilterSkipped: { en: 'Skipped', fa: 'ردشده' },
  annFilterAll: { en: 'All', fa: 'همه' },
  annProgress: { en: 'Progress', fa: 'پیشرفت' },
  annExportBtn: { en: 'Export votes for adjudication', fa: 'خروجی رأی‌ها برای داوری' },
  annImportBtn: { en: 'Import into exclusion store', fa: 'ورود به پایگاه حذف' },
  annTopicContext: { en: 'Parent topic', fa: 'عنوان تاپیک والد' },
  annMessageText: { en: 'Message text (redacted)', fa: 'متن پیام (پاک‌سازی‌شده)' },
  annSelectCategory: { en: 'Exclusion classification (Keys 1–6)', fa: 'دسته‌بندی حذف محتوا (کلیدهای ۱ تا ۶)' },
  annOptionalMeta: { en: 'Optional commercial topic, brands & notes', fa: 'موضوع تجاری، برندها و یادداشت (اختیاری)' },
  annTopicSelect: { en: 'Commercial topic', fa: 'موضوع تجاری' },
  annTopicNone: { en: '— Optional / none —', fa: '— اختیاری / انتخاب نشده —' },
  annTopicShortReply: { en: 'Short reply without standalone topic', fa: 'پاسخ کوتاه بدون موضوع مستقل' },
  annTopicUnclear: { en: 'Unclear / off-taxonomy', fa: 'نامشخص / خارج از دسته‌بندی' },
  annBrandsLabel: { en: 'Brand mentions (comma-separated)', fa: 'برندهای ذکرشده (با ویرگول جدا کنید)' },
  annNotesLabel: { en: 'Reviewer notes', fa: 'یادداشت بازبین' },
  annPrev: { en: 'Previous (←)', fa: 'قبلی (←)' },
  annNext: { en: 'Next (→)', fa: 'بعدی (→)' },
  annSkip: { en: 'Skip (S)', fa: 'رد کردن (S)' },
  annUncertainKey: { en: 'Uncertain (U)', fa: 'نامطمئن (U)' },
  annSaved: { en: 'Saved', fa: 'ذخیره شد' },
  annOfflineNote: {
    en: 'Local server offline: annotations are cached in your browser and can still be exported as JSONL.',
    fa: 'سرور محلی در دسترس نیست: برچسب‌ها در مرورگر ذخیره می‌شوند و همچنان می‌توانید خروجی JSONL بگیرید.',
  },
  annNeedReviewer: { en: 'Enter a reviewer ID first (e.g. reviewer_a).', fa: 'ابتدا شناسهٔ بازبین را وارد کنید (مثلاً reviewer_a).' },

  // U6 Review Queue reason labels
  reasonKeyword: { en: 'Reason: keyword rule match', fa: 'دلیل بازبینی: تطابق کلیدواژه' },
  reasonModel: { en: 'Reason: model uncertainty / policy check', fa: 'دلیل بازبینی: نامطمئن بودن مدل / بررسی سیاست' },
  reasonFailure: { en: 'Reason: API/parser fallback', fa: 'دلیل بازبینی: خطای پردازش / بازگشت ایمن' },
  reasonCluster: { en: 'Reason: unverified cluster label', fa: 'دلیل بازبینی: برچسب خوشهٔ تاییدنشده' },

  // U7 Keyword scan precision disclaimer
  u7WarningTitle: {
    en: 'Sample precision not yet measured',
    fa: 'دقت نمونه‌برداری هنوز اندازه‌گیری نشده است',
  },
  u7WarningBody: {
    en: 'The 14,258 keyword flags are high-recall provisional referrals (e.g. broad Persian stems and informal replies), not verified violations. Audit a stratified sample and tighten noisy terms before reporting counts as moderation findings.',
    fa: '۱۴٬۲۵۸ پرچم کلیدواژه‌ای صرفاً ارجاع اولیه با یادآوری بالاست (شامل ریشه‌های عام و گفت‌وگوهای روزمره) و حکم قطعی تخلف نیست. پیش از گزارش‌دهی مدیریتی باید دقت یک نمونهٔ تصادفی اندازه‌گیری و کلیدواژه‌های پرنویز اصلاح شوند.',
  },
  filterByTerm: { en: 'Filter by term, category, or title…', fa: 'فیلتر بر اساس کلیدواژه، دسته یا عنوان…' },

  // Topics & Audience page
  topicsTitle: { en: 'Topics & audience | Ninisite Watch', fa: 'موضوع و مخاطب | دیدبان نی‌نی‌سایت' },
  topicsEyebrow: { en: 'TOPICS, CLUSTERS & COMMERCIAL TAXONOMY', fa: 'موضوع‌ها، خوشه‌ها و رده‌بندی مخاطب' },
  topicsH1: { en: 'Topic clusters, commercial taxonomy, and model comparison', fa: 'خوشه‌های موضوعی، دسته‌بندی تجاری و مقایسهٔ روش‌ها' },
  topicsLead: {
    en: 'Inspect discovered topic clusters with Persian titles and representative examples, compare Cohere Embed v4 against local TF-IDF, review the commercial category taxonomy, and track topic-modeling benchmarks.',
    fa: 'خوشه‌های موضوعی کشف‌شده را با عنوان فارسی و نمونه‌های واقعی ببینید، Cohere Embed v4 را با TF-IDF مقایسه کنید، درخت دسته‌های تجاری و برندها را بررسی کنید و وضعیت آزمایش‌های مدل‌سازی موضوع را دنبال کنید.',
  },
  secClusterCompare: { en: 'Embedding & clustering comparison', fa: 'مقایسهٔ مدل‌های برداری و خوشه‌بندی' },
  secTopicResearch: { en: 'Topic modeling methods (PDDP / TopicMerge / TopicGPT)', fa: 'مقایسهٔ روش‌های مدل‌سازی موضوع' },
  secTaxonomy: { en: 'Commercial taxonomy & activation policy', fa: 'درخت دسته‌بندی تجاری و سیاست فعال‌سازی' },
  secClusters: { en: 'Cluster catalog & representative examples', fa: 'فهرست خوشه‌ها و نمونه‌های واقعی' },
  secBrands: { en: 'Brand seed readiness', fa: 'وضعیت شناسایی برندها' },

  // Detector & Control & Crawl keys (preserved & enriched)
  detectorSkip: { en: 'Skip to detector', fa: 'رفتن به آشکارساز' },
  detectorTitle: { en: 'Detector | Ninisite Watch', fa: 'آشکارساز | دیدبان نی‌نی‌سایت' },
  detectorEyebrow: { en: 'KEYWORD DETECTOR', fa: 'آشکارساز کلیدواژه' },
  detectorH1: { en: 'Label messages. Export crawled flags.', fa: 'برچسب‌گذاری پیام و خروجی اکسل خزش' },
  detectorLead: {
    en: 'Type a message to get live keyword labels. For crawled topic pages that were flagged, download an Excel workbook. Keyword hits are provisional review referrals, not legal findings.',
    fa: 'پیام بنویسید تا برچسب زنده بگیرید. برای پست‌های خزش‌شدهٔ علامت‌خورده، اکسل دانلود کنید. نتیجهٔ کلیدواژه حکم قانونی نیست.',
  },
  lexiconLoading: { en: 'Loading lexicon…', fa: 'در حال بارگذاری واژه‌نامه…' },
  liveTitle: { en: 'Realtime message labels', fa: 'برچسب‌گذاری زندهٔ پیام' },
  liveHelp: { en: 'Write or paste a message. Labels appear as you type.', fa: 'پیام را بنویسید یا بچسبانید؛ برچسب‌ها هم‌زمان ظاهر می‌شوند.' },
  livePlaceholder: { en: 'Type a message to label…', fa: 'پیام را برای برچسب‌گذاری بنویسید…' },
  clear: { en: 'Clear', fa: 'پاک کردن' },
  ready: { en: 'Ready', fa: 'آماده' },
  crawlLabelsTitle: { en: 'Crawled content keyword pre-screen', fa: 'پیش‌غربال کلیدواژه‌ای محتوای خزش‌شده' },
  crawlLabelsHelp: {
    en: 'Scan stored topic pages with the morphology-aware lexicon. Filter flags below or download Excel.',
    fa: 'صفحه‌های تاپیک ذخیره‌شده را با واژه‌نامه اسکن کنید. پرچم‌ها را در جدول زیر فیلتر کنید یا خروجی اکسل بگیرید.',
  },
  scan3: { en: 'Scan last 3 pages', fa: 'اسکن ۳ صفحهٔ آخر' },
  scan10: { en: 'Scan last 10 pages', fa: 'اسکن ۱۰ صفحهٔ آخر' },
  downloadExcel: { en: 'Download Excel', fa: 'دانلود Excel' },
  rebuildExcel: { en: 'Rebuild Excel from latest scan', fa: 'بازسازی Excel از آخرین اسکن' },
  readyToScan: { en: 'Ready to scan', fa: 'آماده برای اسکن' },
  excelReadyTitle: { en: 'Labeled crawl results are ready.', fa: 'نتایج برچسب‌خوردهٔ خزش آماده است.' },
  excelReadyHelp: { en: 'Download the Excel workbook of flagged posts.', fa: 'فایل اکسل پست‌های علامت‌خورده را دانلود کنید.' },
  excelReadyBtn: { en: 'Download Excel of labeled crawl', fa: 'دانلود Excel برچسب‌های خزش' },
  thSeverity: { en: 'Severity', fa: 'شدت' },
  thCategory: { en: 'Category', fa: 'دسته' },
  thTerm: { en: 'Term', fa: 'کلیدواژه' },
  thTitle: { en: 'Title', fa: 'عنوان' },
  thUrl: { en: 'URL', fa: 'نشانی' },
  detectorFooter: {
    en: 'Keyword labels are for human review only. No legal, medical, or identity determination is made.',
    fa: 'برچسب‌های کلیدواژه‌ای فقط برای بازبینی انسانی است؛ تشخیص حقوقی، پزشکی یا هویتی انجام نمی‌شود.',
  },
  noLabels: { en: 'No labels', fa: 'بدون برچسب' },
  typeToLabel: { en: 'Type a message to label', fa: 'پیامی برای برچسب‌گذاری بنویسید' },
  labelsCount: { en: 'label', fa: 'برچسب' },
  labelsCountPlural: { en: 'labels', fa: 'برچسب' },
  lexicon: { en: 'Lexicon', fa: 'واژه‌نامه' },
  localApi: { en: 'Local API', fa: 'API محلی' },
  static: { en: 'Static', fa: 'ایستا' },
  terms: { en: 'terms', fa: 'عبارت' },
  run: { en: 'Run', fa: 'اجرا' },
  flags: { en: 'Flags', fa: 'پرچم' },
  pagesScanned: { en: 'Pages scanned', fa: 'صفحهٔ اسکن‌شده' },
  scanLoadedLocal: { en: 'Latest crawl scan loaded from local API.', fa: 'آخرین اسکن از API محلی بارگذاری شد.' },
  scanLoadedStatic: { en: 'Showing published crawl-scan snapshot.', fa: 'تصویر ایستای آخرین اسکن نمایش داده شد.' },
  scanNone: {
    en: 'No crawl scan yet. Use Scan (needs local server).',
    fa: 'هنوز اسکنی نیست. از دکمه‌های اسکن استفاده کنید (نیاز به سرور محلی).',
  },
  scanning: { en: 'Scanning depth', fa: 'در حال اسکن عمق' },
  scanDoneExcel: { en: 'Scan finished · Excel ready for download.', fa: 'اسکن تمام شد · Excel آماده است.' },
  scanDoneNone: { en: 'Scan finished · no keyword labels found.', fa: 'اسکن تمام شد · برچسبی یافت نشد.' },
  scanFailed: { en: 'Scan failed. Run the local server with npm run review.', fa: 'اسکن ناموفق بود. سرور محلی (npm run review) را بررسی کنید.' },
  excelRebuilt: { en: 'Excel rebuilt and downloaded.', fa: 'فایل Excel تازه ساخته و دانلود شد.' },
  lexiconFailed: { en: 'Lexicon failed to load.', fa: 'واژه‌نامه بارگذاری نشد.' },

  controlSkip: { en: 'Skip to crawl', fa: 'رفتن به خزش' },
  controlTitle: { en: 'Crawl | Ninisite Watch', fa: 'خزش | دیدبان نی‌نی‌سایت' },
  controlEyebrow: { en: 'CRAWL & QUEUE OPERATIONS', fa: 'عملیات و وضعیت خزش' },
  controlH1: { en: 'Crawl coverage, queue health, and failures', fa: 'پوشش خزش، وضعیت صف و خطاها' },
  controlLead: {
    en: 'URL coverage, stored topic pages, pagination sequences, failure reasons, and quick keyword pre-screen controls directly from the crawl database.',
    fa: 'پوشش نشانی‌ها، تاپیک‌های کامل‌شده، صفحه‌بندی، دلایل خطا و کنترل پیش‌غربال کلیدواژه‌ای مستقیماً از پایگاه خزش.',
  },
  refreshAnalysis: { en: 'Refresh analysis', fa: 'تازه‌سازی تحلیل' },
  autoRefresh: { en: 'Auto-refresh every 30s', fa: 'به‌روزرسانی خودکار هر ۳۰ ثانیه' },
  connecting: { en: 'Connecting…', fa: 'در حال اتصال…' },
  quickReviewTitle: { en: 'Quick keyword pre-screen', fa: 'پیش‌غربال سریع کلیدواژه روی پست‌های خزش‌شده' },
  quickReviewHelp: {
    en: 'Scans stored topic pages only (ads are excluded). Results open in Labels & Review.',
    fa: 'فقط صفحه‌های تاپیک ذخیره‌شده را بررسی می‌کند (تبلیغات کنار گذاشته می‌شوند). نتایج در بخش برچسب و بازبینی نمایش داده می‌شوند.',
  },
  review3: { en: 'Scan last 3 pages / topic', fa: 'اسکن ۳ صفحهٔ آخر هر تاپیک' },
  review10: { en: 'Scan last 10 pages / topic', fa: 'اسکن ۱۰ صفحهٔ آخر هر تاپیک' },
  openDetectorExcel: { en: 'Open Labels & Review', fa: 'باز کردن برچسب و بازبینی' },
  loadingControl: { en: 'Loading crawl metrics…', fa: 'در حال بارگذاری آمار خزش…' },
  controlFooter: {
    en: 'Read-only crawl aggregates. Refresh recomputes SQLite metrics without starting a new crawler process.',
    fa: 'آمار تجمیعی فقط‌خواندنی خزش. تازه‌سازی بدون شروع خزش جدید، آمار SQLite را دوباره محاسبه می‌کند.',
  },

  crawlSkip: { en: 'Skip to report', fa: 'رفتن به گزارش' },
  crawlTitle: { en: 'Crawl | Ninisite Watch', fa: 'خزش | دیدبان نی‌نی‌سایت' },
  crawlEyebrow: { en: 'CRAWL & QUEUE OPERATIONS', fa: 'عملیات و وضعیت خزش' },
  crawlH1: { en: 'Crawl coverage, queue health, and failures', fa: 'پوشش خزش، وضعیت صف و خطاها' },
  crawlLead: {
    en: 'URL coverage, complete discussion topics, pagination progress, and failure reasons from the crawl database.',
    fa: 'پوشش نشانی‌ها، موضوع‌های کامل‌شده، پیشرفت صفحه‌بندی و خطاها از پایگاه خزش.',
  },
  loadingData: { en: 'Loading data…', fa: 'در حال خواندن داده…' },
  loadingReport: { en: 'Loading report…', fa: 'در حال بارگذاری گزارش…' },
  computing: { en: 'Computing…', fa: 'در حال محاسبه…' },
  loading: { en: 'Loading…', fa: 'در حال بارگذاری…' },

  crawlComplete: { en: 'Recorded crawl looks complete.', fa: 'خزش ثبت‌شده کامل است.' },
  crawlIncomplete: { en: 'Crawl is paused / still incomplete.', fa: 'خزش متوقف یا هنوز ناقص است.' },
  urlsRemain: { en: 'URLs remain in queue.', fa: 'نشانی در صف باقی مانده است.' },
  lastRequest: { en: 'Last request', fa: 'آخرین درخواست' },
  workerRecent: { en: 'Worker activity was observed recently.', fa: 'کارگر خزش اخیراً فعال بوده است.' },
  workerQuiet: { en: 'No worker request observed in the last 5 minutes.', fa: 'در ۵ دقیقهٔ اخیر درخواست خزش دیده نشد.' },
  analyzed: { en: 'Analyzed', fa: 'تحلیل' },
  successfulPages: { en: 'Successful pages', fa: 'صفحه‌های موفق' },
  storedInDb: { en: 'Stored in SQLite', fa: 'ذخیره‌شده در پایگاه' },
  urlCoverage: { en: 'URL coverage', fa: 'پوشش URL' },
  completedOverInScope: { en: 'Completed ÷ in-scope', fa: 'تکمیل‌شده ÷ درون محدوده' },
  topicPagesStored: { en: 'Complete topics', fa: 'تاپیک‌های کامل' },
  discussionTopicPages: { en: '1–10 page or shorter complete topics', fa: 'تاپیک‌های کامل‌شده (کوتاه یا ۱۰ صفحه‌ای)' },
  adsSkipped: { en: 'Ads skipped', fa: 'تبلیغ کنارگذاشته' },
  adRoutes: { en: 'Ad routes / hosts', fa: 'مسیر/میزبان آگهی' },
  crawlQueue: { en: 'Queue by status', fa: 'صف خزش بر اساس وضعیت' },
  completed: { en: 'Completed', fa: 'تکمیل‌شده' },
  pending: { en: 'Pending', fa: 'در انتظار' },
  processing: { en: 'Processing', fa: 'در حال پردازش' },
  failed: { en: 'Failed', fa: 'ناموفق' },
  skipped: { en: 'Skipped', fa: 'کنارگذاشته' },
  blocked: { en: 'Blocked', fa: 'مسدود' },
  topFailures: { en: 'Top failure reasons', fa: 'خطاهای پرتکرار' },
  noFailures: { en: 'No failures recorded.', fa: 'خطایی ثبت نشده است.' },
  latestKeywordScan: { en: 'Latest keyword pre-screen', fa: 'آخرین پیش‌غربال کلیدواژه' },
  pageDepth: { en: 'page depth', fa: 'عمق صفحه' },
  started: { en: 'Started', fa: 'شروع' },
  finished: { en: 'Finished', fa: 'پایان' },
  flaggedTopics: { en: 'Flagged topics', fa: 'تاپیک‌های علامت‌خورده' },
  downloadExcelDetector: { en: 'Inspect & download Excel', fa: 'بررسی و دانلود Excel' },
  byCategory: { en: 'By category', fa: 'بر اساس دسته' },
  bySeverity: { en: 'By severity', fa: 'بر اساس شدت' },
  none: { en: 'None', fa: 'موردی نیست' },
  noScanYet: { en: 'No scan yet. Use the 3-page or 10-page buttons.', fa: 'هنوز اسکنی اجرا نشده است. یکی از دکمه‌های ۳ یا ۱۰ صفحه را بزنید.' },
  flaggedQueue: { en: 'Flagged post review queue', fa: 'صف بازبینی پست‌های علامت‌خورده' },
  flaggedQueueHelp: { en: 'Title, category, keyword, and a short normalized snippet only.', fa: 'فقط عنوان، دسته، کلیدواژه و برش کوتاه نمایش داده می‌شود.' },
  untitled: { en: 'Untitled', fa: 'بدون عنوان' },
  noFlags: { en: 'No flags match the current filter.', fa: 'پرچمی مطابق این فیلتر یافت نشد.' },
  connectedLocal: { en: 'Connected to local SQLite · auto-refresh available', fa: 'متصل به SQLite محلی · تازه‌سازی خودکار فعال‌شدنی است' },
  staticSnapshot: { en: 'Static snapshot · live actions need local server', fa: 'نسخهٔ ایستا · عملیات زنده فقط روی سرور محلی' },
  liveScanNeedsServer: { en: 'Live scan needs the local server (npm run review).', fa: 'اسکن زنده فقط با سرور محلی (npm run review) ممکن است.' },
  depthDone: { en: 'done', fa: 'تمام شد' },
  excelOnDetector: { en: 'Open Labels & Review', fa: 'مشاهده در برچسب و بازبینی' },
  scanFailedShort: { en: 'Scan failed', fa: 'اسکن ناموفق' },
  publishedSnapshot: { en: 'Published snapshot', fa: 'نسخهٔ منتشرشده' },
  couldNotRefresh: { en: 'Could not refresh analysis.', fa: 'تازه‌سازی تحلیل ممکن نشد.' },
  couldNotLoadControl: { en: 'Could not load crawl status.', fa: 'بارگذاری وضعیت خزش ممکن نشد.' },

  inScopeUrls: { en: 'In-scope URLs', fa: 'نشانی‌های درون محدوده' },
  discoveredUrls: { en: 'Discovered URLs', fa: 'نشانی‌های کشف‌شده' },
  storedHtml: { en: 'Stored HTML/JSON', fa: 'صفحه‌های ذخیره‌شده' },
  remaining: { en: 'Remaining queue', fa: 'باقیمانده در صف' },
  pendingProcessing: { en: 'Pending + processing', fa: 'در انتظار + در حال پردازش' },
  urlStatus: { en: 'URL queue breakdown', fa: 'تفکیک وضعیت صف نشانی‌ها' },
  statusTotalsMatch: { en: 'Skipped URLs include both out-of-scope links and in-scope exclusions. Bars use all discovered URLs.', fa: 'نشانی‌های کنارگذاشته شامل موارد خارج از محدوده و موارد مستثنا در محدوده است. نوارها بر مبنای کل نشانی‌های کشف‌شده هستند.' },
  paginationProgress: { en: 'Pagination sequences', fa: 'پیشرفت دنباله‌های صفحه‌بندی' },
  paginationHelp: { en: 'Sequences are tracked up to the configured page cap or natural end.', fa: 'دنباله‌های صفحه‌بندی تا سقف تنظیم‌شده یا انتهای تاپیک بررسی می‌شوند.' },
  of: { en: 'of', fa: 'از' },
  sequencesCompleted: { en: 'of sequences completed.', fa: 'از دنباله‌ها تکمیل شده است.' },
  discussionTopics: { en: 'Discussion topics', fa: 'وضعیت موضوع‌های گفتگو' },
  topicsDiscovered: { en: 'Topics discovered', fa: 'موضوع کشف‌شده' },
  withPages1to10: { en: 'Complete (10-page cap)', fa: 'کامل‌شده (سقف ۱۰ صفحه)' },
  shorterComplete: { en: 'Shorter topics complete', fa: 'موضوع‌های کوتاه‌ترِ کامل' },
  stillIncomplete: { en: 'Still pending', fa: 'هنوز در انتظار' },
  topicReportTime: { en: 'Topic coverage updated', fa: 'زمان گزارش پوشش موضوع‌ها' },
  pagesByDay: { en: 'Stored pages by day', fa: 'صفحه‌های ذخیره‌شده در هر روز' },
  fetchDay: { en: 'Fetch day, not publication date.', fa: 'روز دریافت خزش، نه تاریخ انتشار مطلب.' },
  daysWithPages: { en: 'days with stored pages', fa: 'روز دارای صفحهٔ ذخیره‌شده' },
  failuresExclusions: { en: 'Failures and skip reasons', fa: 'خطاها و دلایل کنارگذاری' },
  notCountedCompleted: { en: 'These are not counted as completed coverage.', fa: 'این موارد در درصد تکمیل‌شده حساب نمی‌شوند.' },
  skipReasons: { en: 'Top skip reasons', fa: 'دلایل اصلی کنارگذاری' },
  noExclusions: { en: 'No exclusions recorded.', fa: 'کنارگذاری ثبت نشده است.' },
  howUpdates: { en: 'How this report updates', fa: 'این گزارش چگونه به‌روز می‌شود؟' },
  howUpdatesHelp: {
    en: 'Locally, Refresh recomputes read-only SQLite aggregates without starting a crawl. On static hosting you see the last published snapshot.',
    fa: 'در اجرای محلی، تازه‌سازی داده‌ها را از SQLite فقط‌خواندنی دوباره محاسبه می‌کند و خزش تازه‌ای آغاز نمی‌کند. در نسخهٔ ایستا آخرین تصویر منتشرشده نمایش داده می‌شود.',
  },
  recordedRunStatus: { en: 'Recorded run status', fa: 'وضعیت ثبت‌شدهٔ آخرین اجرا' },
  connectedSqliteRefresh: { en: 'Connected to local SQLite · refresh available', fa: 'متصل به SQLite محلی · تازه‌سازی در دسترس' },
  publishedFreshLocal: { en: 'Published snapshot · live refresh on local server', fa: 'نسخهٔ منتشرشده · محاسبهٔ زنده فقط روی سرور محلی' },
  freshNeedsLocal: { en: 'Fresh SQLite analysis needs the local server.', fa: 'برای محاسبهٔ تازه از SQLite، سرور محلی را اجرا کنید.' },
  publishedUnavailable: { en: 'Published snapshot is unavailable.', fa: 'تصویر دادهٔ منتشرشده در دسترس نیست.' },
  reportInvalid: { en: 'Report schema or status totals are invalid.', fa: 'ساختار یا جمع وضعیت‌های گزارش معتبر نیست.' },
  refreshFailed: { en: 'Refresh failed.', fa: 'به‌روزرسانی ممکن نشد.' },
  noReason: { en: 'no reason recorded', fa: 'دلیل ثبت نشده' },
  thCategoryTerm: { en: 'Category / term', fa: 'دسته / کلیدواژه' },
  thPage: { en: 'Page', fa: 'صفحه' },
  hybridTitle: { en: 'Hybrid classification', fa: 'رده‌بندی ترکیبی' },
  hybridHelp: {
    en: 'Keyword evidence and semantic API evidence stay separate. No keyword hit is not a safety clearance. API failure does not mark a message safe.',
    fa: 'شواهد واژه‌ای و شواهد API جدا می‌مانند. نبود کلیدواژه به معنی ایمن بودن نیست. خطای API پیام را ایمن علامت نمی‌زند.',
  },
  semanticApi: { en: 'Run semantic API', fa: 'تحلیل معنایی با API' },
  classMode: { en: 'Classification mode', fa: 'حالت رده‌بندی' },
  apiConnection: { en: 'API connection', fa: 'اتصال API' },
  apiReady: { en: 'Ready', fa: 'آماده' },
  apiMissing: { en: 'Not configured', fa: 'تنظیم‌نشده' },
  processedMessages: { en: 'Processed messages', fa: 'پیام‌های پردازش‌شده' },
  pendingSemantic: { en: 'Pending semantic', fa: 'معنایی در انتظار' },
  failedSemantic: { en: 'Failed semantic', fa: 'معنایی ناموفق' },
  apiRequests: { en: 'API requests', fa: 'درخواست API' },
  tokenUse: { en: 'Tokens in / out', fa: 'توکن ورودی / خروجی' },
  estimatedCost: { en: 'Estimated API cost', fa: 'هزینهٔ برآوردی API' },
  legacyLabeling: { en: 'Legacy labeling ledger', fa: 'دفتر برچسب‌گذاری قبلی' },
  dailyBudgetLeft: { en: 'Daily budget left', fa: 'بودجهٔ روزانهٔ باقی‌مانده' },
  reviewQueue: { en: 'Human review queue', fa: 'صف بازبینی انسانی' },
  decisionPolicy: { en: 'Decision policy', fa: 'سیاست تصمیم' },
  policyLabel: { en: 'Policy assessment', fa: 'ارزیابی سیاست' },
  workflowLabel: { en: 'Workflow', fa: 'وضعیت پردازش' },
  topicsLabel: { en: 'Topics', fa: 'موضوع‌ها' },
  safetyLabel: { en: 'Safety subjects', fa: 'موضوع‌های ایمنی' },
  contextLabel: { en: 'Context', fa: 'زمینه' },
  normalizedLabel: { en: 'Normalized text', fa: 'متن نرمال‌شده' },
  keywordEvidence: { en: 'Keyword evidence', fa: 'شواهد واژه‌ای' },
  apiEvidence: { en: 'API evidence', fa: 'شواهد API' },
  apiStatus: { en: 'API status', fa: 'وضعیت API' },
  priorityLabel: { en: 'Review priority', fa: 'اولویت بازبینی' },
  noneFound: { en: 'None identified', fa: 'موردی شناسایی نشد' },
  reviewSamples: { en: 'Redacted classification samples', fa: 'نمونه‌های رده‌بندی‌شدهٔ پاک‌سازی‌شده' },
  reviewSamplesHelp: {
    en: 'These are redacted texts already stored by the classifier. Approving or correcting a label does not change the crawl database.',
    fa: 'این متن‌ها پیش از ذخیره پاک‌سازی شده‌اند. تأیید یا اصلاح برچسب، پایگاه خزش را تغییر نمی‌دهد.',
  },
  saveReview: { en: 'Save review', fa: 'ثبت بازبینی' },
  reviewerName: { en: 'Reviewer name', fa: 'نام بازبین' },
  classUnavailable: { en: 'Classification service needs the local server.', fa: 'سرویس رده‌بندی به سرور محلی نیاز دارد.' },
  crawlFooter: {
    en: 'Read-only crawl aggregates. Local server enables live SQLite refresh and quick keyword pre-screen.',
    fa: 'آمار تجمیعی فقط‌خواندنی خزش. با سرور محلی امکان تازه‌سازی زنده از SQLite و پیش‌غربال سریع فعال است.',
  },
} as const;

export type I18nKey = keyof typeof dict;

const categories = {
  child_sexual_safety_review: { en: 'Child sexual safety review', fa: 'ایمنی جنسی کودک' },
  adult_sexual_explicit: { en: 'Adult sexual explicit', fa: 'محتوای جنسی صریح بزرگسال' },
  sexual_violence_or_coercion: { en: 'Sexual violence / coercion', fa: 'خشونت یا اجبار جنسی' },
  threat_or_violence: { en: 'Threat or violence', fa: 'تهدید یا خشونت' },
  self_harm_encouragement_or_instructions: { en: 'Self-harm encouragement / instructions', fa: 'تشویق یا آموزش خودآزاری' },
  hate_or_identity_abuse: { en: 'Hate / identity abuse', fa: 'نفرت‌پراکنی' },
  targeted_harassment: { en: 'Targeted harassment', fa: 'آزار هدفمند' },
  potentially_dangerous_instructions: { en: 'Dangerous instructions', fa: 'دستورالعمل خطرناک' },
  suspected_scam_or_deception_review: { en: 'Suspected scam / deception', fa: 'کلاهبرداری مشکوک' },
  commercial_promotion: { en: 'Commercial promotion', fa: 'تبلیغ تجاری' },
  medical_claim_needs_verification: { en: 'Medical claim needs verification', fa: 'ادعای پزشکی نیازمند بررسی' },
  persian_profanity: { en: 'Persian profanity / insults', fa: 'ناسزا و فحش فارسی' },
  english_profanity: { en: 'English profanity', fa: 'ناسزا و فحش انگلیسی' },
} as const;

export const EXCLUSION_LABELS: Array<{ id: string; key: string; fa: string; en: string; descFa: string; descEn: string }> = [
  { id: 'political_content', key: '1', fa: 'محتوای سیاسی', en: 'Political content', descFa: 'سیاست، دولت، انتخابات، تحریم، اعتراض یا موضع‌گیری حزبی', descEn: 'Government, elections, sanctions, protests, political stance' },
  { id: 'religious_content', key: '2', fa: 'محتوای مذهبی', en: 'Religious content', descFa: 'بحث فقهی، احکام، عبادات، دعا، نذر یا مناقشه مذهبی', descEn: 'Religious rulings, worship, prayers, theology, sectarian debate' },
  { id: 'political_and_religious', key: '3', fa: 'سیاسی و مذهبی', en: 'Political & religious', descFa: 'ترکیب آشکار هر دو موضوع سیاسی و مذهبی', descEn: 'Clearly combines both political and religious themes' },
  { id: 'incidental_reference', key: '4', fa: 'اشارهٔ گذرا', en: 'Incidental reference', descFa: 'فقط ذکر یک واژه (مثل ان‌شاءالله، روز تعطیل، اداره دولتی) در گفت‌وگوی عادی', descEn: 'Casual phrase (e.g. Inshallah, public office) inside ordinary chat' },
  { id: 'neither', key: '5', fa: 'هیچ‌کدام (واجد شرایط)', en: 'Neither (eligible)', descFa: 'گفت‌وگوی روزمره، خانواده، خرید، آموزش، سلامت یا برند', descEn: 'Ordinary family, shopping, education, health, or brand talk' },
  { id: 'uncertain', key: '6', fa: 'نامطمئن', en: 'Uncertain', descFa: 'متن کوتاه یا مبهم است و بدون زمینهٔ بیشتر قابل قضاوت نیست', descEn: 'Ambiguous or needs adjudication' },
];

type Listener = (lang: Lang) => void;
const listeners = new Set<Listener>();

/** Persian-first default (U1): defaults to 'fa' unless the user explicitly selected 'en'. */
export function getLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'fa') return saved;
  } catch { /* ignore */ }
  return 'fa';
}

export function setLang(lang: Lang): void {
  try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
  applyDocumentLang(lang);
  applyStaticI18n(lang);
  updateLangSwitch(lang);
  listeners.forEach(fn => fn(lang));
}

export function onLangChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function t(key: I18nKey, lang: Lang = getLang()): string {
  return dict[key][lang];
}

export function categoryLabel(category: string, lang: Lang = getLang()): string {
  const row = (categories as Record<string, { en: string; fa: string }>)[category];
  return row ? row[lang] : category;
}

export function exclusionLabel(id: string, lang: Lang = getLang()): string {
  const item = EXCLUSION_LABELS.find(x => x.id === id);
  return item ? (lang === 'fa' ? item.fa : item.en) : id;
}

export function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]!));
}

export function formatNumber(n: number, lang: Lang = getLang()): string {
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(n);
}

export function formatPercent(n: number, lang: Lang = getLang()): string {
  const value = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: 1 }).format(n);
  return lang === 'fa' ? `${value}٪` : `${value}%`;
}

export function formatWhen(s: string | null | undefined, lang: Lang = getLang()): string {
  if (!s) return lang === 'fa' ? 'ثبت نشده' : 'not recorded';
  const parsed = new Date(s);
  if (Number.isNaN(parsed.getTime())) return String(s);
  return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-GB', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran',
  }).format(parsed);
}

export function formatDateOnly(s: string | null | undefined, lang: Lang = getLang()): string {
  if (!s) return lang === 'fa' ? 'ثبت نشده' : 'not recorded';
  const parsed = new Date(s);
  if (Number.isNaN(parsed.getTime())) return String(s);
  return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-GB', {
    dateStyle: 'medium', timeZone: 'Asia/Tehran',
  }).format(parsed);
}

export type Freshness = {
  iso: string | null;
  formatted: string;
  ageDays: number | null;
  stale: boolean;
  label: string;
};

/** U4: Compute data age and flag any snapshot older than 7 days as stale. */
export function freshnessInfo(iso: string | null | undefined, lang: Lang = getLang()): Freshness {
  if (!iso) {
    return { iso: null, formatted: formatDateOnly(null, lang), ageDays: null, stale: true, label: t('staleData', lang) };
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return { iso, formatted: iso, ageDays: null, stale: true, label: t('staleData', lang) };
  }
  const diffMs = Math.max(0, Date.now() - parsed.getTime());
  const ageDays = Math.floor(diffMs / 86_400_000);
  const stale = ageDays > STALE_DAYS;
  const formatted = formatDateOnly(iso, lang);
  const ageText = ageDays === 0
    ? t('today', lang)
    : `${formatNumber(ageDays, lang)} ${t('daysAgo', lang)}`;
  const label = stale
    ? `${t('staleData', lang)} · ${ageText}`
    : `${formatted} · ${ageText}`;
  return { iso, formatted, ageDays, stale, label };
}

export function freshnessBadgeHtml(iso: string | null | undefined, lang: Lang = getLang(), source?: string): string {
  const f = freshnessInfo(iso, lang);
  const src = source ? `<span class="fresh-src">${escapeHtml(source)}</span>` : '';
  const cls = f.stale ? 'freshness-pill stale' : 'freshness-pill fresh';
  const title = `${t('dataDate', lang)}: ${formatWhen(iso, lang)}`;
  return `<span class="${cls}" title="${escapeHtml(title)}"><i></i><span>${escapeHtml(f.formatted)}</span>${f.stale ? `<b>${escapeHtml(t('staleData', lang))}</b>` : ''}${src}</span>`;
}

/** U6: Safely highlight matched evidence phrases inside a message sentence excerpt. */
export function highlightExcerpt(rawText: string, terms: string[]): string {
  const text = String(rawText || '').trim();
  if (!text) return '';
  const cleanTerms = Array.from(new Set(terms.map(x => String(x || '').trim()).filter(x => x.length >= 2)))
    .sort((a, b) => b.length - a.length);
  if (!cleanTerms.length) return escapeHtml(text);
  const escapedPattern = cleanTerms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const regex = new RegExp(`(${escapedPattern})`, 'giu');
  let out = '';
  let lastIndex = 0;
  for (const match of text.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) out += escapeHtml(text.slice(lastIndex, idx));
    out += `<mark class="hl-term">${escapeHtml(match[0])}</mark>`;
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < text.length) out += escapeHtml(text.slice(lastIndex));
  return out;
}

export function applyDocumentLang(lang: Lang = getLang()): void {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  document.body.classList.toggle('ltr', lang === 'en');
  document.body.classList.toggle('rtl', lang === 'fa');
}

export function applyStaticI18n(lang: Lang = getLang()): void {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n as I18nKey | undefined;
    if (!key || !(key in dict)) return;
    el.textContent = t(key, lang);
  });
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach(el => {
    const key = el.dataset.i18nPlaceholder as I18nKey | undefined;
    if (!key || !(key in dict)) return;
    el.placeholder = t(key, lang);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach(el => {
    const key = el.dataset.i18nAria as I18nKey | undefined;
    if (!key || !(key in dict)) return;
    el.setAttribute('aria-label', t(key, lang));
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach(el => {
    const key = el.dataset.i18nTitle as I18nKey | undefined;
    if (!key || !(key in dict)) return;
    document.title = t(key, lang);
  });
}

function updateLangSwitch(lang: Lang): void {
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(btn => {
    const active = btn.dataset.lang === lang;
    btn.setAttribute('aria-pressed', String(active));
    btn.classList.toggle('active', active);
  });
}

export function mountLangSwitch(root?: ParentNode): void {
  const hosts = Array.from((root || document).querySelectorAll<HTMLElement>('[data-lang-switch]'));
  for (const host of hosts) {
    if (host.dataset.ready === '1') continue;
    host.dataset.ready = '1';
    host.innerHTML = `
      <button type="button" data-lang="fa" aria-pressed="false">${t('langFa')}</button>
      <button type="button" data-lang="en" aria-pressed="false">${t('langEn')}</button>
    `;
    host.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(btn => {
      btn.addEventListener('click', () => setLang(btn.dataset.lang as Lang));
    });
  }
  updateLangSwitch(getLang());
}

export function bootI18n(): Lang {
  const lang = getLang();
  applyDocumentLang(lang);
  mountLangSwitch();
  applyStaticI18n(lang);
  return lang;
}
