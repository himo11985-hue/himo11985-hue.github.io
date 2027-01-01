// عقل الوكيل: أي حصة الآن؟ وماذا يريد المعلم؟ بلا تعامل مع الصفحة، ليسهل اختباره.
(function (root) {
  const WEEK = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const ORD = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة'];
  const norm = s => s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\u0621-\u064A0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  // نص صف الجدول اليومي: «حصة 4 تم رصد الحضور اللغة العربية من: 09:33 ص إلى: 10:18 ص …»
  function period(text) {
    const t = text.replace(/\s+/g, ' '), n = t.match(/حصة (\d+)/), at = [...t.matchAll(/(\d{1,2}):(\d\d) ([صم])/g)].map(m => (m[1] % 12 + (m[3] === 'م' ? 12 : 0)) * 60 + +m[2]);
    return n && at.length === 2 ? { n: +n[1], from: at[0], to: at[1], done: t.includes('تم رصد الحضور') } : null;
  }
  // يبدأ قبل الجرس بثلاث دقائق
  const current = (list, now) => list.filter(p => now >= p.from - 3 && now <= p.to).sort((a, b) => b.from - a.from)[0] || null;
  const next = (list, now) => list.filter(p => p.from > now).sort((a, b) => a.from - b.from)[0] || null;

  function intent(text) {
    const t = ' ' + norm(text) + ' ', has = re => re.test(t);
    const ord = ORD.findIndex(o => t.includes(' ' + norm(o) + ' ')) + 1, n = ord || Number((t.match(/ حصه (\d) /) || [])[1]) || null;
    if (has(/ (وقف|توقف|اسكت|الغ|الغي|لا شي|شكرا) /)) return { do: 'stop' };
    if (has(/تعميم|اعلان|رساله/)) return { do: 'notice', text: text.replace(/^.*?(?:تعميم|إعلان|اعلان|رسالة|رساله)\s*(?:(?:لل|ل|إلى |الى )(?:طلاب|طالبات|فصل|أولياء الأمور|اولياء الامور)\s*)?[:،]?\s*/, '').trim() };
    if (has(/اختبار|امتحان|ورقه عمل|اسيله/)) return { do: 'paper', text };
    // فيه أسماء طلاب: يُفهم على الجهاز ولا يصل إلى الذكاء
    if (has(/ (سجل|سجلات|كشف|كشوف) (ال)?(طلاب|طالبات|متابعه|مشارك|واجب|درجات)| و?(شارك|جاوب)|مشارك| (حل|حلت|حلوا|سلم|سلمت|سلموا|نسي|نسيت|نسوا|بدون) (ال)?واجب/)) return { do: 'register', text };
    if (has(/ (وش|ايش|ما|متي|كم) .*(حصه|حصص|جدول|عندي)| (الجايه|القادمه|التاليه) /)) return { do: 'next' };
    if (has(/غياب|حضور|غايب|غائب|متاخر|رصد|حضر (ال)?(طلاب|طالبات|فصل)|تحضير (ال)?(طلاب|طالبات|فصل)|(افتح|ابدا|ادخل|افتحي|ابدي) (ال)?(حصه|فصل)/)) return { do: 'attend', n };
    if (has(/تحضير|حضر|خطه|درس|دروس/)) return { do: 'prep' };
    return { do: null };
  }
  const clean = x => (x?.textContent || '').replace(/\s+/g, ' ').trim();
  // حصص الجدول الأسبوعي
  function grid(doc) {
    const t = doc.querySelector('.teacherSchedule table'); if (!t) return [];
    return [...t.rows].slice(1).flatMap(r => [...r.cells].map((c, n) => ({ d: WEEK.indexOf(clean(r.cells[0])), n, subject: clean(c.querySelector('h2')), grade: clean(c.querySelector('small')) })).filter(x => x.n && x.d >= 0 && x.subject));
  }
  const cards = doc => [...doc.querySelectorAll('.card')].map(c => ({ name: clean(c.querySelector('h5.card-title')), grade: [...c.querySelectorAll('li span')].map(clean).find(t => /^الصف |(ابتدائي|متوسط|ثانوي)/.test(t)) || '' })).filter(s => s.name && s.grade);
  // أسماء الطلاب من كل الصفحات، ولو لم يظهر في الترقيم إلا بعضها. يرمي خطأ إن نقصت صفحة بعد إعادة المحاولة: قائمة ناقصة أسوأ من القديمة
  async function students(doc, get, tell = () => {}) {
    const all = cards(doc), out = {}, page = u => +(/[?&]PageNumber=(\d+)/i.exec(u) || [])[1], seen = new Set([1]), line = [];
    const more = d => { for (const a of d.querySelectorAll('.pagination a[href*="PageNumber" i]')) { const u = a.getAttribute('href'), n = page(u); if (n && !seen.has(n) && seen.size < 60) { seen.add(n); line.push(u); } } };
    more(doc); tell(all.length);
    for (let u; u = line.shift();) { let d; try { d = await get(u); } catch { d = await get(u); } all.push(...cards(d)); more(d); tell(all.length); }
    for (const s of all) if (!(out[s.grade] ||= []).includes(s.name)) out[s.grade].push(s.name);
    return out;
  }
  // بيانات مدرستي من الحافظة: يقبل الشكل المعروف فقط
  function unpack(text) {
    let d; try { d = JSON.parse(text); } catch { return null; }
    if (d?.mualim !== 1) return null;
    const str = x => typeof x === 'string' && x.length <= 120;
    const lessons = (Array.isArray(d.lessons) ? d.lessons : []).filter(x => x && [0, 1, 2, 3, 4].includes(x.d) && x.n >= 1 && x.n <= 8 && str(x.subject) && str(x.grade)).slice(0, 60);
    const roster = {}; for (const [g, list] of Object.entries(d.roster || {})) if (str(g) && Array.isArray(list)) { const names = list.filter(str).slice(0, 400); if (names.length) roster[g] = names; }
    return lessons.length || Object.keys(roster).length ? { lessons, roster } : null;
  }
  const api = { grid, students, unpack, WEEK, ORD, period, current, next, intent };
  if (typeof module !== 'undefined') module.exports = api; else root.Agent = api;
})(this);
