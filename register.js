// سجل المتابعة: يفهم «أحمد شارك وفهد ما حل الواجب» ويحسب المجاميع. بلا تعامل مع الصفحة، ليسهل اختباره.
// الرصدة لطالب في يوم: h الواجب (1 حل، 0 ما حل) · p عدد المشاركات · a غائب
(function (root) {
  const M = typeof module !== 'undefined' ? require('./match.js') : root.Match;
  const W = '(?<= )و?', E = '(?= )', HW = '(?: (?:ال)?(?:واجب|واجبات|واجبه|واجبها|واجبهم|واجبهن))';
  const DID = '(?:حل|حلت|حلوا|حلن|سلم|سلمت|سلموا|سلمن|جاب|جابت|جابوا|جابن|كتب|كتبت|كتبوا|كتبن)';
  const SAY = [
    ['h', 0, `(?:(?:ما|لم|مو) (?:${DID}|يحل|تحل|يحلوا|يحلوه|يسلم|تسلم|يسلموا|يكتب|تكتب)${HW}?|(?:نسي|نسيت|نسوا|نسين|بدون|بلا|ناقص|ناقصه|ما عنده|ما عندها|ما عندهم)${HW})`],
    ['h', 1, `${DID}${HW}?`],
    ['p', 1, '(?:شارك|شاركت|شاركوا|شاركن|مشارك|مشاركه|مشاركات|مشاركين|جاوب|جاوبت|جاوبوا|جاوبن|اجاب|اجابت|اجابوا|اجبن)(?: مرتين| ثلاث مرات)?'],
    ['a', 1, '(?:غايب|غايبه|غايبين|غايبات|غاب|غابت|غابوا|غابن)']
  ];
  const ANY = new RegExp(SAY.map(([, , re], i) => `(?<k${i}>${W}${re}${E})`).join('|'), 'g');
  const ALL = / (?:الكل|كلهم|كلهن|الجميع|جميعهم|جميعهن|كل الطلاب|كل الطالبات) /, EXCEPT = / (?:ما عدا|ماعدا|عدا|الا|غير|سوي) /;

  // يعيد ما يُرصد، وما يحتاج سؤال المعلم. الاسم غير المؤكد لا يُرصد.
  function hear(text, names) {
    const t = ' ' + M.prep(text) + ' ', out = { marks: [], ask: [], unknown: [], guessed: false };
    if (/ (تراجع|الغ اخر|امسح اخر|احذف اخر)/.test(t)) return { ...out, do: 'undo' };
    if (/ (اكسل|جدول بيانات) /.test(t)) return { ...out, do: 'csv' };
    if (/ (اطبع|اطبعي|طباعه|صدر|صدري|تصدير|استخرج) /.test(t)) return { ...out, do: /فارغ|فاضي|خالي/.test(t) ? 'blank' : 'print' };
    const verbs = [...t.matchAll(ANY)].map(m => {
      const [k, v] = SAY[Object.entries(m.groups).find(([, x]) => x)[0].slice(1)];
      return { k, v: k === 'p' ? / مرتين$/.test(m[0]) ? 2 : / ثلاث مرات$/.test(m[0]) ? 3 : 1 : v, from: m.index, to: m.index + m[0].length };
    });
    if (!verbs.length) return { ...out, do: null };
    const find = s => M.findNames(s.replace(/ و?(?:ال)?(?:واجب|واجبات|حصه|مره|درس) /g, ' ').trim(), names);
    const note = (r, m) => { r.ambiguous.forEach(ids => out.ask.push({ ids, ...m })); out.unknown.push(...r.unknown); out.guessed ||= r.guessed; };
    if (ALL.test(t)) {
      const { k, v } = verbs[0], r = EXCEPT.test(t) ? find(' ' + t.split(EXCEPT)[1] + ' ') : find('');
      if (r.ambiguous.length || r.unknown.length || (EXCEPT.test(t) && !r.found.length)) return { ...out, do: 'unclear', unknown: r.unknown }; // رصد الكل مع مستثنى مجهول يظلمه
      names.forEach((_, id) => { const ex = r.found.includes(id); if (!ex) out.marks.push({ id, k, v }); else if (k === 'h') out.marks.push({ id, k, v: 1 - v }); });
      return { ...out, do: 'mark' };
    }
    // الاسم قبل الفعل أو بعده: أول الجملة يحدد الترتيب
    const lead = find(t.slice(0, verbs[0].from) + ' '), before = lead.found.length + lead.ambiguous.length + lead.unknown.length > 0;
    verbs.forEach((x, i) => {
      const r = find(' ' + (before ? t.slice(i ? verbs[i - 1].to : 0, x.from) : t.slice(x.to, verbs[i + 1]?.from)) + ' '), m = { k: x.k, v: x.v };
      r.found.forEach(id => out.marks.push({ id, ...m })); note(r, m);
    });
    return { ...out, do: out.marks.length || out.ask.length || out.unknown.length ? 'mark' : 'unclear' };
  }

  // log: { تاريخ: { اسم: رصدة } }
  function put(log, date, name, { k, v }) {
    const day = log[date] ||= {}, m = day[name] ||= {};
    m[k] = k === 'p' ? (m.p || 0) + v : v;
    if (k === 'a' && v) { delete m.h; delete m.p; } else if (v || k === 'h') delete m.a;
  }
  const days = log => Object.keys(log).filter(d => Object.values(log[d]).some(m => m.h !== undefined || m.p || m.a)).sort();
  // الواجب المحسوب: أيام رُصد فيها للطالب، فالغائب لا يُحسب عليه
  const total = (log, name, list = days(log)) => list.map(d => log[d]?.[name] || {}).reduce((s, m) => ({ done: s.done + (m.h === 1), of: s.of + (m.h !== undefined), p: s.p + (m.p || 0), a: s.a + (m.a ? 1 : 0) }), { done: 0, of: 0, p: 0, a: 0 });
  const parse = text => [...new Set(text.split(/\n/).map(l => l.replace(/^[\s\d٠-٩.)\-]+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean))];
  const grade = s => (s || '').replace(/\s+/g, ' ').replace(/^الصف /, '').replace(/^الاول/, 'الأول').trim();
  // خانة تبدأ بهذه الرموز يقرؤها إكسل معادلة
  const cell = v => '"' + String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""') + '"';
  function csv(log, names) {
    const list = days(log), sign = m => m.a ? 'غائب' : [m.h === 1 ? 'حل' : m.h === 0 ? 'لم يحل' : '', m.p ? 'مشاركات ' + m.p : ''].filter(Boolean).join('، ');
    return '\ufeff' + [['م', 'الاسم', ...list, 'الواجبات المحلولة', 'الواجبات المرصودة', 'المشاركات', 'الغياب'],
      ...names.map((n, i) => { const s = total(log, n, list); return [i + 1, n, ...list.map(d => sign(log[d][n] || {})), s.done, s.of, s.p, s.a]; })].map(r => r.map(cell).join(',')).join('\r\n');
  }
  const api = { hear, put, days, total, parse, grade, csv };
  if (typeof module !== 'undefined') module.exports = api; else root.Register = api;
})(this);
