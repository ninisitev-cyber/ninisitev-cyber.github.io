const panel = document.querySelector('#topic-research');
const number = new Intl.NumberFormat('fa-IR');
const states = {
  blocked_no_assessed_eligible_content: 'در انتظار ارزیابی محتوای سیاسی و مذهبی',
  blocked_insufficient_assessed_unique_content: 'تعداد متن‌های واجد شرایط کافی نیست',
  blocked_insufficient_split_groups: 'گروه‌های کافی برای تقسیم نمونه وجود ندارد',
  blocked_live_eligibility_changed: 'شرایط ورود دست‌کم یک متن تغییر کرده یا دوباره تأیید نشده است',
  blocked_missing_cached_vectors: 'بردارهای ذخیره‌شده کافی نیستند',
  blocked_missing_embedding_cache: 'ذخیرهٔ بردارها در دسترس نیست',
  blocked_label_provider: 'سرویس برچسب‌گذاری در دسترس نیست',
  cohort_frozen: 'نمونهٔ ارزیابی تثبیت شد',
  geometry_only: 'هندسهٔ خوشه‌ها محاسبه شد',
  comparison_partial: 'مقایسه بخشی از روش‌ها اجرا شد',
  comparison_complete: 'مقایسه اجرا شد',
};
const names = { E0: 'TF-IDF', E1: 'LLM', E2: 'HDBSCAN', E3: 'K-means', E4: 'PDDP',
  E5: 'PDDP + FPS', E6: 'TopicMerge', E7: 'TopicMerge + FPS 32', E8: 'TopicMerge بدون ادغام',
  E9: 'TopicMerge بدون زمینه', E10: 'TopicGPT', keyword: 'کلیدواژه', hybrid: 'خوشه و برچسب‌گذاری تکمیلی' };

function add(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  panel.append(element);
  return element;
}

async function show() {
  const response = await fetch('./data/topic-research.json', { cache: 'no-store' });
  if (!response.ok) return;
  const summary = await response.json();
  if (summary.version !== 'topic-research-v2' || !Object.hasOwn(states, summary.status)) return;
  add('h2', 'مقایسهٔ روش‌های مدل‌سازی موضوع').id = 'topic-research-title';
  add('p', states[summary.status]);
  add('p', `${number.format(summary.assessed_unique)} متن یکتای واجد شرایط از ${number.format(summary.extracted_messages)} پیام خوانده‌شده`);
  if (!summary.human_evaluated) add('p', 'کیفیت با برچسب انسانی هنوز ارزیابی نشده است.');
  const methods = Object.entries(summary.methods).filter(([id]) => Object.hasOwn(names, id));
  if (methods.length) {
    const list = add('ul', '');
    for (const [id, method] of methods) {
      const item = document.createElement('li');
      const test = method.coverage.test;
      item.textContent = `${names[id]} · ${number.format(test.candidates)} از ${number.format(test.n)} متن آزمون با برچسب پیشنهادی`;
      if (method.clusters) item.textContent += ` · ${number.format(method.clusters)} خوشه`;
      if (method.merges) item.textContent += ` · ${number.format(method.merges)} ادغام`;
      list.append(item);
    }
  }
  panel.hidden = false;
}

if (panel) show().catch(() => { panel.hidden = true; });
