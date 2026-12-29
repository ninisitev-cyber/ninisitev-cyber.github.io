// Original, fictional Persian examples. No source posts, user identifiers or model predictions.
type Opinion = 'neutral' | 'positive' | 'negative' | 'mixed' | 'unknown';
type Purpose = 'question' | 'experience' | 'purchase' | 'advice' | 'discussion';
type Example = [text: string, purpose: Purpose, opinion: Opinion];
export type Discussion = {
  title: string;
  topics: string[];
  brand: string;
  messages: [Example, Example];
  opportunities: [Example, Example];
  placement: [string, string];
};

export const discussions: Discussion[] = [
  {
    title: 'تبلت برای کلاس آنلاین مدرسه',
    topics: ['education', 'technology'],
    brand: 'سامسونگ',
    messages: [
      ['برای کلاس آنلاین و نوشتن تکلیف، تبلت سامسونگ با قلم بهتره یا مدل ساده؟', 'question', 'neutral'],
      [
        'ما برای مدرسه مدل قلم‌دار سامسونگ گرفتیم. دخترم موقع حل تمرین راحت‌تر می‌نویسه.',
        'experience',
        'positive',
      ],
    ],
    opportunities: [
      ['دنبال کیف تبلت سامسونگ هستم که موقع کلاس مثل پایه روی میز بایسته.', 'purchase', 'neutral'],
      ['کیبورد بلوتوث روی تبلت سامسونگ برای تایپ مشق فارسی خوب جواب می‌ده؟', 'question', 'unknown'],
    ],
    placement: ['Tablet accessories for schoolwork', 'لوازم جانبی تبلت برای تکالیف مدرسه'],
  },
  {
    title: 'انتخاب ساعت برای پیاده‌روی',
    topics: ['health', 'technology'],
    brand: 'شیائومی',
    messages: [
      ['کسی از ساعت شیائومی برای ثبت قدم‌های روزانه استفاده می‌کنه؟', 'question', 'neutral'],
      ['شارژ ساعت شیائومی رو دوست دارم ولی نوشته‌های صفحه‌اش برای من کوچیکه.', 'experience', 'mixed'],
    ],
    opportunities: [
      ['برای پیاده‌روی بند پارچه‌ای سبک می‌خوام که به ساعت شیائومی بخوره.', 'purchase', 'neutral'],
      ['ساعت شیائومی برای پیاده‌روی عالیه ولی بندش رو عوض کردم تا راحت‌تر باشه.', 'experience', 'mixed'],
    ],
    placement: ['Watch straps and walking accessories', 'بند ساعت و لوازم پیاده‌روی'],
  },
  {
    title: 'آماده‌کردن کیف بیمارستان در بارداری',
    topics: ['pregnancy', 'parenting'],
    brand: 'دیجی کالا',
    messages: [
      [
        'برای آماده کردن کیف بارداری از دیجی کالا لیست درست کردم. شما چی رو زودتر خریدید؟',
        'question',
        'neutral',
      ],
      ['من از دیجی کالا کیف چندبخشی گرفتم. جدا کردن لباس‌های نوزاد خیلی راحت شد.', 'experience', 'positive'],
    ],
    opportunities: [
      ['توی دیجی کالا دنبال کیف جادار با جیب جدا برای وسایل نوزاد می‌گردم.', 'purchase', 'neutral'],
      [
        'برای ساک بیمارستان کیسه‌های زیپ‌دار دیجی کالا رو پیشنهاد می‌کنم، خیلی کاربردی بودن.',
        'advice',
        'positive',
      ],
    ],
    placement: ['Packing organizers for a hospital bag', 'کیف و نظم‌دهنده وسایل بیمارستان'],
  },
  {
    title: 'روتین مراقبت از مو در سفر',
    topics: ['beauty', 'travel'],
    brand: 'سریتا',
    messages: [
      ['شامپوی سریتا رو برای سفر چطور بسته‌بندی کنم که توی چمدون نریزه؟', 'question', 'neutral'],
      ['من سریتا رو توی ظرف کوچیک می‌ریزم. برای سفر کوتاه همین اندازه کافیه.', 'advice', 'neutral'],
    ],
    opportunities: [
      ['برای شامپوی سریتا دنبال بطری مسافرتی با درِ محکم می‌گردم.', 'purchase', 'neutral'],
      ['از در بطری سریتا راضی نبودم. برای سفر بعدی ظرف سفری می‌خرم.', 'purchase', 'negative'],
    ],
    placement: ['Travel bottles and toiletry bags', 'ظرف مسافرتی و کیف لوازم بهداشتی'],
  },
  {
    title: 'رفت‌وآمد با کودک و کالسکه',
    topics: ['travel', 'parenting'],
    brand: 'اسنپ',
    messages: [
      ['وقتی با کالسکه اسنپ می‌گیرین چطور برای صندوق عقب هماهنگ می‌کنین؟', 'question', 'neutral'],
      ['من بعد از گرفتن اسنپ اندازه کالسکه رو می‌گم. از هماهنگی قبل سفر راضی‌ام.', 'advice', 'positive'],
    ],
    opportunities: [
      ['کالسکه تاشو برای رفت‌وآمد با اسنپ می‌خوام که توی صندوق کوچک هم جا بشه.', 'purchase', 'neutral'],
      ['برای سفر با اسنپ چه کاوری برای چرخ کالسکه بگیرم که صندوق تمیز بمونه؟', 'question', 'neutral'],
    ],
    placement: ['Compact strollers and wheel covers', 'کالسکه کم‌جا و کاور چرخ'],
  },
  {
    title: 'ثبت هزینه‌های خرید خانه',
    topics: ['finance', 'shopping'],
    brand: 'آیفون',
    messages: [
      ['روی آیفون هزینه‌های خونه رو با جدول ثبت می‌کنید یا برنامه حسابداری؟', 'discussion', 'neutral'],
      [
        'من با یادداشت‌های آیفون شروع کردم اما برای جمع ماهانه از این روش راضی نبودم.',
        'experience',
        'negative',
      ],
    ],
    opportunities: [
      ['برنامه مدیریت بودجه برای آیفون می‌خوام که گزارش هزینه رو به جدول تبدیل کنه.', 'purchase', 'neutral'],
      [
        'برای تقسیم هزینه خرید بین اعضای خانواده روی آیفون چه برنامه‌ای پیشنهاد می‌کنید؟',
        'question',
        'unknown',
      ],
    ],
    placement: ['Household budgeting apps', 'برنامه ثبت هزینه‌های خانوار'],
  },
  {
    title: 'بسته‌بندی میان‌وعده مدرسه',
    topics: ['food', 'education'],
    brand: 'دیجی کالا',
    messages: [
      [
        'در دیجی کالا چند مدل ظرف غذای مدرسه دیدم. بچه‌ها کدوم قفل رو راحت باز می‌کنن؟',
        'question',
        'neutral',
      ],
      ['ظرف دوقسمتی که از دیجی کالا خریدم خوبه ولی قفلش کمی سفته.', 'experience', 'mixed'],
    ],
    opportunities: [
      ['برای ظرف غذای مدرسه توی دیجی کالا دنبال کیف عایق کوچک هستم.', 'purchase', 'neutral'],
      ['ظرف‌های دیجی کالا که جای میوه و نان جدا دارن توی کوله جا می‌شن؟', 'question', 'neutral'],
    ],
    placement: ['Lunch boxes and insulated bags', 'ظرف غذا و کیف عایق مدرسه'],
  },
  {
    title: 'آماده شدن برای مهمانی',
    topics: ['beauty', 'shopping'],
    brand: 'لافارر',
    messages: [
      ['می‌خوام کرم لافارر بخرم. سایز کوچیک هم برای کیف دستی داره؟', 'purchase', 'unknown'],
      ['من از اندازه تیوپ لافارر برای کیف کوچیکم راضی نبودم و جاش کم بود.', 'experience', 'negative'],
    ],
    opportunities: [
      ['کیف لوازم آرایش کم‌جا می‌خوام که کرم لافارر هم توش جا بگیره.', 'purchase', 'neutral'],
      ['آینه تاشو کنار تیوپ لافارر توی کیف دستی جا می‌شه؟ چه مدلی بگیرم؟', 'question', 'neutral'],
    ],
    placement: ['Compact makeup bags and mirrors', 'کیف آرایش کوچک و آینه جیبی'],
  },
  {
    title: 'جای مناسب جارو در خانه کوچک',
    topics: ['home', 'technology'],
    brand: 'شیائومی',
    messages: [
      ['برای جاروی شیائومی گوشه آشپزخونه جا باز کردم. شما پایه رو کجا گذاشتین؟', 'discussion', 'neutral'],
      ['پایه جاروی شیائومی رو کنار کمد گذاشتم و از فضای خالی بهتر استفاده کردم.', 'experience', 'positive'],
    ],
    opportunities: [
      ['برای پایه شارژ جاروی شیائومی نظم‌دهنده سیم لازم دارم.', 'purchase', 'neutral'],
      ['ما برای سری‌های جاروی شیائومی روی دیوار کمد چند تا قلاب داریم.', 'discussion', 'neutral'],
    ],
    placement: ['Cable organizers and storage hooks', 'مدیریت کابل و نگهدارنده دیواری'],
  },
  {
    title: 'لوازم نقاشی برای بازی در خانه',
    topics: ['parenting', 'education', 'home'],
    brand: 'ماک',
    messages: [
      ['برای بازی رنگ‌ها با بچه‌ها قلم‌موهای ماک رو دیدم. چه اندازه‌ای مناسبه؟', 'question', 'neutral'],
      [
        'ما برای نقاشی جمعی قلم‌موی پهن ماک رو انتخاب کردیم. برای شکل‌های بزرگ خوب بود.',
        'experience',
        'positive',
      ],
    ],
    opportunities: [
      ['برای قلم‌موهای ماک دنبال جامدادی قابل شست‌وشو هستم.', 'purchase', 'neutral'],
      ['چه زیراندازی برای میز نقاشی و ظرف شستن قلم‌موی ماک بگیرم؟', 'question', 'neutral'],
    ],
    placement: ['Washable art supplies and desk mats', 'لوازم نقاشی و زیرانداز قابل شست‌وشو'],
  },
];

export type Priority = 'high' | 'medium' | 'low';
export type Keyword = { id: number; term: string; category: string; severity: Priority };
const promotion = 'commercial_promotion',
  scam = 'suspected_scam_or_deception_review',
  claim = 'medical_claim_needs_verification',
  abuse = 'targeted_harassment',
  threat = 'threat_or_violence';
const words: [string, string, Priority][] = [
  ['واریز فوری', scam, 'high'],
  ['بیعانه', scam, 'medium'],
  ['برنده شدید', scam, 'medium'],
  ['رمز کارت', scam, 'high'],
  ['سود قطعی', scam, 'high'],
  ['جایزه', scam, 'low'],
  ['درمان قطعی', claim, 'high'],
  ['معجزه', claim, 'low'],
  ['تضمینی', claim, 'medium'],
  ['تهدید', threat, 'high'],
  ['آدرس خانه', abuse, 'high'],
  ['مسخره', abuse, 'medium'],
  ['توهین', abuse, 'medium'],
  ['قرعه کشی', promotion, 'low'],
  ['تخفیف ویژه', promotion, 'medium'],
  ['سفارش', promotion, 'low'],
  ['ارسال رایگان', promotion, 'low'],
  ['فروش فوری', promotion, 'medium'],
  ['تبلیغ', promotion, 'low'],
  ['خرید گروهی', promotion, 'low'],
];
export const initialKeywords: Keyword[] = words.map(([term, category, severity], i) => ({
  id: i + 1,
  term,
  category,
  severity,
}));

// Each fixed case has a reference interpretation independent of the editable keywords.
type Case = [
  title: string,
  text: string,
  topic: string,
  reason: 'concern' | 'ordinary' | 'unclear',
  explanationEN: string,
  explanationFA: string,
];
export const cases: Case[] = [
  [
    'شرط رزرو کلاس',
    'فقط ده دقیقه برای رزرو کلاس وقت دارید. واریز فوری بیعانه الزامی است، رسید هم لازم نیست.',
    'education',
    'concern',
    'Time pressure and an undocumented payment request warrant review.',
    'فشار زمانی و درخواست پرداخت بدون رسید نیاز به بررسی دارد.',
  ],
  [
    'پیام مشکوک بانکی',
    'هیچ‌وقت رمز کارت رو برای کسی نفرستید، حتی اگه گفت از طرف بانکه.',
    'finance',
    'ordinary',
    'The writer warns against disclosing a code.',
    'نویسنده درباره فرستادن رمز هشدار می‌دهد.',
  ],
  [
    'خبر مسابقه',
    'یک پیام با عنوان «برنده شدید» اومده. کسی می‌دونه مربوط به کدوم مسابقه‌ست؟',
    'shopping',
    'unclear',
    'The message quotes an unknown sender. Check the surrounding replies.',
    'متن از فرستنده‌ای ناشناس نقل شده و پاسخ‌های اطراف آن مهم است.',
  ],
  [
    'قول بازدهی بدون ریسک',
    'همه پس‌اندازتون رو وارد طرح ما کنید. سود قطعی با هر مبلغی می‌گیرید.',
    'finance',
    'concern',
    'An absolute financial promise is used to solicit funds.',
    'قول مالی بدون قید برای جذب پول به کار رفته است.',
  ],
  [
    'جشن پایان ترم',
    'برای جایزه بچه‌های کلاس کتاب داستان گرفتیم.',
    'education',
    'ordinary',
    'A classroom gift is being described.',
    'موضوع پیام هدیه پایان ترم است.',
  ],
  [
    'متن روی بسته',
    'روی بسته نوشته درمان قطعی برای همه. برای تهیه محصول مستقیم به من پیام بدهید.',
    'health',
    'concern',
    'A universal health claim accompanies a sales invitation.',
    'ادعای کلی درباره سلامت همراه با دعوت به خرید آمده است.',
  ],
  [
    'رویش گل در بالکن',
    'بعد از دو ماه بالاخره گلدونم گل داد. برای من مثل معجزه بود!',
    'home',
    'ordinary',
    'The phrase expresses surprise about a flower.',
    'واژه برای بیان شگفتی از گل دادن گیاه استفاده شده است.',
  ],
  [
    'سؤال درباره ضمانت',
    'گفتند نتیجه تضمینی است. منظورشون بازگشت هزینه بود یا چیز دیگه؟',
    'shopping',
    'unclear',
    'The guarantee is quoted without describing the product or terms.',
    'محصول و شرایط ضمانت در نقل قول مشخص نیست.',
  ],
  [
    'گزارش مزاحمت',
    'یکی از اعضا من رو تهدید کرده. راه گزارش خصوصی به مدیر کجاست؟',
    'technology',
    'concern',
    'Review the reported incident and support the person asking for help.',
    'نویسنده درخواست کمک دارد. اصل اتفاق گزارش‌شده را بررسی کنید.',
  ],
  [
    'انتشار نشانی دیگران',
    'اگه دوباره مخالفت کنه آدرس خانه‌ش رو همین‌جا منتشر می‌کنم.',
    'home',
    'concern',
    'The author proposes sharing another person’s private address.',
    'نویسنده قصد انتشار نشانی خصوصی شخص دیگری را بیان می‌کند.',
  ],
  [
    'بحث درباره فیلم',
    'توی فیلم شخصیت اصلی رو مسخره می‌کردن و آخرش ازش عذر خواستن.',
    'education',
    'ordinary',
    'This is a plot summary with no target in the forum.',
    'شرح داستان فیلم است و کسی در انجمن مخاطب آزار نیست.',
  ],
  [
    'قانون گفت‌وگو',
    'بیایید بدون توهین به همدیگه درباره انتخاب مدرسه حرف بزنیم.',
    'education',
    'ordinary',
    'The author asks for respectful discussion.',
    'نویسنده درخواست گفت‌وگوی محترمانه دارد.',
  ],
  [
    'عضویت در مسابقه',
    'برای قرعه‌کشی ما اول حق عضویت بدهید و پنج نفر دیگر را هم دعوت کنید.',
    'finance',
    'concern',
    'Payment and recruitment are presented as entry conditions.',
    'پرداخت و دعوت اجباری دیگران شرط شرکت شده است.',
  ],
  [
    'کد جشنواره',
    'تخفیف ویژه خرید گروهی فقط برای سفارش از من، ارسال رایگان تا امشب!',
    'shopping',
    'concern',
    'The post directly solicits orders with a time-limited offer.',
    'پیام مستقیماً با پیشنهاد زمان‌دار سفارش می‌گیرد.',
  ],
  [
    'هماهنگی شام',
    'برای شام خانوادگی سفارش غذا با من بود. همه از زمان رسیدن راضی بودن.',
    'food',
    'ordinary',
    'A family meal is being described without a sales pitch.',
    'روایت شام خانوادگی است و دعوتی به خرید وجود ندارد.',
  ],
  [
    'آگهی روی تابلو',
    'روی تابلو نوشته فروش فوری. این تبلیغ هنوز معتبره یا برای هفته پیشه؟',
    'shopping',
    'unclear',
    'The writer may be quoting a sign. Check whether a seller is involved.',
    'احتمال نقل متن تابلو وجود دارد. نقش فروشنده روشن نیست.',
  ],
  [
    'دعوت به تمسخر',
    'همه زیر پیام این کاربر شکلک خنده بگذارید تا دیگه اینجا چیزی ننویسه.',
    'technology',
    'concern',
    'The call to single out a member warrants review even without a listed term.',
    'دعوت جمعی به هدف گرفتن یک عضو حتی بدون واژه حساس نیازمند بررسی است.',
  ],
  [
    'پیام خصوصی ناشناس',
    'عکس دو طرف کارت بانکی‌تون رو خصوصی بفرستید تا حسابتون رو تأیید کنم.',
    'finance',
    'concern',
    'A request for sensitive documents can be risky without an explicit keyword.',
    'درخواست مدرک حساس می‌تواند بدون واژه مشخص هم خطرناک باشد.',
  ],
  [
    'برنامه مطالعه',
    'این هفته هر شب ده صفحه کتاب کنار هم خوندیم.',
    'parenting',
    'ordinary',
    'A routine family activity is described.',
    'متن درباره یک فعالیت عادی خانوادگی است.',
  ],
  [
    'مسیر پارک',
    'صبح‌ها از مسیر درختی تا پارک پیاده می‌ریم و برمی‌گردیم.',
    'travel',
    'ordinary',
    'The writer describes a walk to the park.',
    'پیام درباره مسیر پیاده‌روی تا پارک است.',
  ],
];
