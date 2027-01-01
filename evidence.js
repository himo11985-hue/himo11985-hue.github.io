// عناصر تقييم أداء المعلم وأوزانها: الدليل الإرشادي لإدارة الأداء الوظيفي لشاغلي الوظائف التعليمية، الإصدار الثاني، ص١٤. أمثلة الشواهد من كتابتنا.
(function (root) {
  const ITEMS = [
    ['duty', 'أداء الواجبات الوظيفية', 10, 'تكليف، مناوبة، التزام بالحضور', /مناوب|تكليف|اشراف|انضباط وظيفي|دوام|طابور|اصطفاف/],
    ['peers', 'التفاعل مع المجتمع المهني', 10, 'دورة، زيارة صفية، مجتمع تعلم', /دوره|ورشه (تدريب|عمل ل?لمعلم)|تدريب|زياره|زميل|مجتمع(ات)? (التعلم|مهني)|درس تطبيقي|شهاده حضور/],
    ['parents', 'التفاعل مع أولياء الأمور', 10, 'لقاء، رسالة، متابعة مشتركة', /ولي امر|اولياء|الامهات|جمعيه عموميه/],
    ['ways', 'التنويع في إستراتيجيات التدريس', 10, 'تعلم تعاوني، لعب أدوار، حوار', /استراتيجي|تعاوني|لعب ادوار|عصف|مناظره|مجموعات/],
    ['improve', 'تحسين نتائج المتعلمين', 10, 'خطة علاجية، إثراء، تكريم', /علاجي|اثرائي|تقويه|تكريم|متفوق|ضعف|فاقد|نافس/],
    ['plan', 'إعداد وتنفيذ خطة التعلم', 10, 'تحضير، توزيع منهج، نشاط منفذ', /تحضير|خطه|توزيع المنهج/],
    ['tech', 'توظيف تقنيات ووسائل التعلم المناسبة', 10, 'عرض، تجربة، وسيلة، منصة', /تجرب|معمل|مختبر|وسيله|سبوره|عرض|تقني|منصه|فيديو|مجسم/],
    ['place', 'تهيئة بيئة تعليمية', 5, 'ركن تعلم، لوحات، تحفيز', /ركن|لوحه|لوحات|تزيين|بيئه|تحفيز/],
    ['manage', 'الإدارة الصفية', 5, 'قوانين الفصل، تنظيم، تعزيز', /قوانين|اداره الصف|انضباط|سلوك|لوحه تعزيز|تنظيم الفصل/],
    ['analyse', 'تحليل نتائج المتعلمين وتشخيص مستوياتهم', 10, 'تحليل اختبار، سجل متابعة', /تحليل|تشخيص|سجل متابعه|مستويات/],
    ['assess', 'تنوع أساليب التقويم', 10, 'اختبار، بطاقة خروج، ملف إنجاز', /اختبار|تقويم|بطاقه خروج|ملف انجاز|سلم تقدير|ورقه عمل/]
  ].map(([id, name, weight, hint, re]) => ({ id, name, weight, hint, re }));
  const plain = t => String(t).replace(/[\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  // تخمين محلي حين يتعذر الذكاء. الأخص أولاً
  const ORDER = ['parents', 'peers', 'analyse', 'improve', 'assess', 'manage', 'place', 'tech', 'ways', 'plan', 'duty'];
  const guess = t => { const s = plain(t); return ORDER.find(id => ITEMS.find(x => x.id === id).re.test(s)) || null; };
  const str = (x, n) => typeof x === 'string' ? x.replace(/\*\*/g, '').trim().slice(0, n) : '';
  const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(new Date(d + 'T12:00:00'));
  const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
  // كل شاهد يمر من هنا، من الذكاء أو من نسخة مسترجعة
  function clean(x) {
    if (!x || !ITEMS.some(i => i.id === x.item) || !isDay(x.date)) return null;
    const title = str(x.title, 120); if (!title) return null;
    return { id: typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : crypto.randomUUID(), item: x.item, title, note: str(x.note, 1200), date: x.date, photo: typeof x.photo === 'string' && x.photo.length < 3e6 && PHOTO.test(x.photo) ? x.photo : null };
  }
  const missing = list => ITEMS.filter(i => !list.some(x => x.item === i.id));
  const api = { ITEMS, guess, clean, missing };
  if (typeof module !== 'undefined') module.exports = api; else root.Evidence = api;
})(globalThis);
