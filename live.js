// قيادة الحصة: مراحل الدرس بأوقاتها، وما يفعله الوكيل بالدرس القادم بعد أن يعرف فهم الفصل. بلا صفحة، ليسهل اختباره.
(function (root) {
  const plain = s => (s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  function stages(l, total = 45) {
    const min = x => Math.max(1, Math.round(x * total)), each = min(.44 / l.steps.length);
    const out = [{ k: 'التمهيد', text: l.warm, min: min(.12) }, ...l.steps.map((text, i) => ({ k: `الشرح، خطوة ${i + 1} من ${l.steps.length}`, text, min: each })),
      { k: 'النشاط: ' + l.strategy, text: l.activity, min: min(.22) }, { k: 'سؤال التحقق', text: l.check, min: min(.15) }, { k: 'الواجب', text: l.homework, min: min(.07) }];
    const act = out[out.length - 3]; act.min = Math.max(1, act.min + total - out.reduce((s, x) => s + x.min, 0)); // الفرق من التقريب يذهب للنشاط
    return out;
  }
  // رد المعلم على «كم فهموا؟»: 0 أغلبهم لم يفهم، 1 نصفهم، 2 فهموا
  function level(text) {
    const t = plain(text);
    if (/ما ?فهم|لم يفهم|محد|ضعيف|صعب|ما استوعب/.test(t)) return 0;
    if (/نص|بعض|شوي|متوسط|نوعا/.test(t)) return 1;
    return /فهم|كلهم|الكل|تمام|ممتاز|اتقن|استوعب/.test(t) ? 2 : null;
  }
  // قرار الوكيل: أي درس يأتي، وما التعديل المطلوب فيه
  function after(list, from, v) {
    const i = list.indexOf(from), next = i >= 0 ? list[i + 1] : undefined;
    if (v === 0) return { t: from, at: i, ask: `أغلب الفصل لم يفهم درس «${from}» بالطريقة الحالية. أعد كتابته بطريقة مختلفة وأبسط: استراتيجية أخرى، وتمهيد من الحياة اليومية، وخطوات أصغر، ونشاط عملي، وسؤال تحقق أسهل. أبق الأهداف كما هي.`, note: 'أعدت كتابته بطريقة أبسط، لأن أغلب الفصل لم يفهمه.' };
    if (!next) return { t: null, at: i, ask: '', note: '' };
    return { t: next, at: i + 1, ask: v === 1 ? `نصف الفصل لم يتقن الدرس السابق «${from}». عدّل التمهيد وحده: ابدأ بمراجعة قصيرة له بسؤال أو مثال واحد، ثم اربطها بهذا الدرس. أبق بقية التحضير كما هي.` : '', note: v === 1 ? `بدأته بمراجعة «${from}»، لأن نصف الفصل لم يتقنه.` : '' };
  }
  // الصف الذي يدرّسه المعلم الآن من جدوله وأوقات حصصه
  function current(table, known, start, now = new Date()) {
    const m = now.getHours() * 60 + now.getMinutes(); let best = null;
    for (let n = 1; n <= 8; n++) { const c = table[now.getDay() + '-' + n], s = c && start(known, n); if (c && s != null && m >= s - 5 && m < s + 50) best = c; }
    return best;
  }
  // الغائبون الذين حُفظوا في مدرستي يدخلون سجل التطبيق على الجوال نفسه. ما لا يطابق اسماً واحداً يُترك
  function absent(db, table, msg, put) {
    const c = table[new Date(msg.date + 'T12:00:00').getDay() + '-' + msg.n], room = c && db.classes[c.split('|')[1]]; if (!room) return 0;
    let k = 0; for (const x of msg.names) { const hit = room.names.filter(n => plain(n) === plain(x)); if (hit.length === 1) { put(room.log, msg.date, hit[0], { k: 'a', v: 1 }); k++; } }
    return k;
  }
  const api = { stages, level, after, current, absent };
  if (typeof module !== 'undefined') module.exports = api; else root.Live = api;
})(this);
