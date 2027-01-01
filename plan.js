// خطة الفصل الثاني 1448: توزيع دروس الكتاب على حصص المعلم حسب تقويم منطقته. المصادر في خريطة-الربط.md
(function (root) {
  // off: [أول يوم، آخر يوم، الاسم] شاملاً الطرفين. مواعيد العيدين قد تتغير بإعلان الوزارة.
  const COMMON = [['2027-02-19', '2027-02-22', 'إجازة يوم التأسيس'], ['2027-02-26', '2027-03-13', 'إجازة عيد الفطر']];
  const CALENDARS = {
    general: { name: 'بقية مناطق المملكة', start: '2027-01-17', end: '2027-06-24', off: [...COMMON, ['2027-04-11', '2027-04-11', 'إجازة إضافية'], ['2027-05-07', '2027-05-22', 'إجازة عيد الأضحى'], ['2027-06-20', '2027-06-24', 'الاختبارات النهائية']] },
    west: { name: 'مكة والمدينة وجدة والطائف', start: '2027-01-17', end: '2027-07-01', off: [...COMMON, ['2027-04-30', '2027-05-22', 'إجازة عيد الأضحى'], ['2027-06-27', '2027-07-01', 'الاختبارات النهائية']] }
  };
  const BOOK2 = 'https://iencontent.ien.edu.sa/books/1448-GE-ME-K07-SM1-ilng-part2-v2.pdf';
  // [الصفحة، الدرس] من فهرس لغتي الخالدة أول متوسط، الجزء الثاني
  const BOOK = [
    ['الحياة الاجتماعية', [[14, 'مدخل الوحدة'], [21, 'نص الانطلاق: رسالة أم'], [23, 'التنمية القرائية'], [29, 'المعرب والمبني من الأسماء'], [33, 'الجر بحرف الجر'], [39, 'أسلوب النهي'], [41, 'رسم الأسماء المبدوءة باللام وبـ(ال)'], [49, 'كتابة الواو بخط الرقعة'], [52, 'إدارة ندوة مصغرة'], [57, 'كتابة رسائل شخصية'], [61, 'نص الاستماع: البساطة'], [66, 'نص الدعم: لمن تبتسم الحياة؟!'], [74, 'الضمائر'], [78, 'النص الشعري: الشمعة'], [84, 'النص الإثرائي: مجتمعان'], [87, 'نموذج اختبار (4)']]],
    ['البيئة والصحة', [[94, 'مدخل الوحدة'], [97, 'نص الانطلاق: ماء الشرب'], [99, 'التنمية القرائية'], [105, 'أسماء الإشارة'], [112, 'الجر بالإضافة'], [121, 'الجملة الاسمية المثبتة'], [124, 'الهمزة المتوسطة على الألف وعلامات الترقيم'], [132, 'كتابة (الدال، الذال) بخط الرقعة'], [134, 'إلقاء خطبة'], [138, 'كتابة رسائل شخصية'], [142, 'نص الاستماع: أماكن الراحة'], [146, 'نص الدعم: فيه شفاء'], [155, 'النص الشعري: الرياضة'], [160, 'النص الإثرائي: ورد الطائف'], [164, 'نموذج اختبار (5)']]],
    ['حرف وهوايات', [[170, 'مدخل الوحدة'], [172, 'نص الانطلاق: زراعة اللؤلؤ'], [175, 'التنمية القرائية'], [183, 'الأسماء الموصولة'], [188, 'رفع الفعل المضارع ونصبه وجزمه'], [196, 'الجملة الفعلية المثبتة'], [200, 'الهمزة المتوسطة على واو وعلامات الاختصار'], [209, 'كتابة (ب، ت، ث) بخط الرقعة'], [211, 'إجراء مقابلة'], [216, 'التلخيص'], [221, 'نص الاستماع: العمل ثروة'], [225, 'نص الدعم: لذة الإبداع'], [232, 'النص الشعري: من أغاني الرعاة'], [237, 'النص الإثرائي: الحرف اليدوية في العالم العربي'], [240, 'نموذج اختبار (6)']]]
  ];
  const LESSONS = BOOK.flatMap(([unit, ls]) => ls.map(([page, title]) => ({ unit, page, title })));
  LESSONS.forEach((l, i) => { l.pages = i + 1 < LESSONS.length ? LESSONS[i + 1].page - l.page : 4; });

  const DAY = 864e5, iso = t => new Date(t).toISOString().slice(0, 10);

  // perDay: عدد الحصص لكل يوم من الأحد (0) إلى الخميس (4)
  function plan(region, perDay) {
    const cal = CALENDARS[region], weeks = [], slots = [];
    for (let sun = Date.parse(cal.start); sun <= Date.parse(cal.end); sun += 7 * DAY) {
      const w = { from: iso(sun), to: iso(sun + 4 * DAY), days: 0, off: [], lessons: [], sessions: [] };
      for (let d = 0; d < 5; d++) {
        const date = iso(sun + d * DAY), o = cal.off.find(([a, b]) => date >= a && date <= b);
        if (o) { if (!w.off.includes(o[2])) w.off.push(o[2]); continue; }
        w.days++;
        for (let n = 0; n < (perDay[d] || 0); n++) { const s = { w, date, day: d, nth: n, lessons: [] }; w.sessions.push(s); slots.push(s); }
      }
      weeks.push(w);
    }
    if (slots.length) {
      // حصة لكل درس، ثم الزائد لمن صفحاته أكثر لكل حصة. إن قلّت الحصص تُدمج الدروس.
      const count = LESSONS.map(() => 1);
      for (let extra = slots.length - LESSONS.length; extra > 0; extra--) {
        let best = 0;
        LESSONS.forEach((l, i) => { if (l.pages / count[i] > LESSONS[best].pages / count[best]) best = i; });
        count[best]++;
      }
      const put = (slot, l) => { const w = slot.w; slot.lessons.push(l); const last = w.lessons[w.lessons.length - 1]; if (last && last.lesson === l) last.n++; else w.lessons.push({ lesson: l, n: 1 }); };
      if (slots.length >= LESSONS.length) { let s = 0; LESSONS.forEach((l, i) => { for (let n = 0; n < count[i]; n++) put(slots[s++], l); }); }
      else LESSONS.forEach((l, i) => put(slots[Math.floor(i * slots.length / LESSONS.length)], l));
    }
    return { weeks, sessions: slots.length };
  }
  // أسبوع اليوم، أو أول أسبوع قادم فيه حصص
  const weekOf = (p, today) => p.weeks.find(w => w.to >= today && w.sessions.length) || null;


  // العام الدراسي يُسمّى بالسنة الهجرية لبدايته، ولو انتهى في السنة التي بعدها
  const HIJRI = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const hijri = date => { const p = Object.fromEntries(HIJRI.formatToParts(new Date(date + 'T12:00:00Z')).map(x => [x.type, x.value])); return { d: +p.day, m: +p.month, y: parseInt(p.year) }; };
  // نهاية الفصل الأول وبداية الثاني. ما لم يُعلن يُقدَّر بالعام نفسه، ويظهر «متوقع»
  const MID = { 2026: ['2027-01-07', '2027-01-17'] };
  function term(date, region = 'west') {
    const y = +date.slice(0, 4), m = +date.slice(5, 7), start = m >= 8 || (m === 7 && date > (y === 2027 ? CALENDARS[region].end : y + '-07-01')) ? y : y - 1;
    const [end1, start2] = MID[start] || [start + 1 + '-01-07', start + 1 + '-01-17'], n = date > end1 ? 2 : 1;
    return { n, name: n === 1 ? 'الأول' : 'الثاني', year: hijri(start + '-08-25').y, end: n === 1 ? end1 : start === 2026 ? CALENDARS[region].end : start + 1 + '-06-24', sure: start in MID, start2 };
  }
  // أقرب يوم دراسي، اليوم نفسه إن كان دراسياً
  function schoolDay(date, region = 'west') {
    for (let t = Date.parse(date); ; t += DAY) {
      const d = iso(t), x = term(d, region), off = CALENDARS[region].off.some(([a, b, name]) => d >= a && d <= b && !name.startsWith('الاختبارات'));
      if (new Date(t).getUTCDay() < 5 && !off && !(x.n === 2 && d < x.start2)) return d;
    }
  }
  // أيام الدراسة في الفصل n من العام نفسه
  function days(date, region = 'west', n) {
    const t = term(date, region), y = +date.slice(0, 4) - (date.slice(5) < '08-01' ? 1 : 0), cal = y === 2026 && CALENDARS[region];
    const from = n === 2 ? t.start2 : y + '-08-23', to = n === 2 ? (cal ? cal.end : y + 1 + '-06-24') : t.n === 1 ? t.end : MID[y]?.[0] || y + 1 + '-01-07', out = [];
    for (let d = Date.parse(from); d <= Date.parse(to); d += DAY) { const x = iso(d); if (new Date(d).getUTCDay() < 5 && !(n === 2 && cal && cal.off.some(([a, b]) => x >= a && x <= b))) out.push(x); }
    return out;
  }
  const nearFinal = (date, region) => { const left = (Date.parse(term(date, region).end) - Date.parse(date)) / DAY; return left >= 0 && left <= 21; };

  const api = { hijri, term, days, schoolDay, nearFinal, CALENDARS, BOOK2, LESSONS, plan, weekOf };
  if (typeof module !== 'undefined') module.exports = api; else root.TermPlan = api;
})(globalThis);
