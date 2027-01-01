// أدوات الحصة: المنطق وحده، بلا شاشة. الأسماء لا تغادر الجهاز.
(function (root) {
  const WORDS = { 'اثنين': 2, 'اثنتين': 2, 'ثنتين': 2, 'ثلاث': 3, 'ثلاثه': 3, 'اربع': 4, 'اربعه': 4, 'خمس': 5, 'خمسه': 5, 'ست': 6, 'سته': 6, 'سبع': 7, 'سبعه': 7, 'ثمان': 8, 'ثمانيه': 8, 'عشر': 10, 'عشره': 10, 'ربع': 15, 'عشرين': 20, 'ثلاثين': 30 };
  const plain = t => String(t).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const number = t => { const s = plain(t), d = s.match(/\d+/); if (d) return +d[0]; for (const w of s.split(/\s+/)) if (WORDS[w]) return WORDS[w]; return null; };
  // ما الأداة المقصودة؟ null إن لم تكن أداة
  function hear(t) {
    const s = plain(t);
    if (/مؤقت|موقت/.test(s)) return { do: 'timer', n: /نص ساعه|نصف ساعه/.test(s) ? 30 : /دقيقتين/.test(s) ? 2 : number(t) };
    if (/(^|\s)(قسم|وزع)ي?\s.*(مجموع|الطلاب|الطالبات|الفصل)|^\s*مجموعات(\s+\S+)?\s*$/.test(s) && !/درج/.test(s)) return { do: 'groups', n: number(t) };
    if (/(اختر|اختار|اختاري|طلع|طلعي|عطني|عطيني)\s+(لي\s+)?(طالب|طالبه)(\s|$)|طالب عشوائي|طالبه عشوائي/.test(s)) return { do: 'pick' };
    if (/يحتاج(ون|ن)?\s+متابعه|المتعثر(ين|ات)?\s*$/.test(s)) return { do: 'follow' };
    const k = /بطاقه خروج|تذكره خروج/.test(s) ? 'ticket' : /بسط(ي|ه|ها)?\s+(لي\s+)?(ال)?(نص|فقره)|تبسيط نص/.test(s) ? 'level' : /سلم تقدير|سلالم تقدير/.test(s) ? 'rubric' : /خطه (علاجيه|اثرائيه)/.test(s) ? 'remedy' : /(عبارات|ملاحظات).*(تقرير|تقارير|شهاد|اداء)/.test(s) ? 'comment' : /حصه (انتظار|احتياط)/.test(s) ? 'cover' : null;
    return k && { do: 'write', k };
  }
  const mix = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // لا يتكرر اسم حتى يأخذ الجميع دورهم
  function pick(list, used, rnd = Math.random) {
    if (!list.length) return null;
    let left = list.filter(n => !used.includes(n)); if (!left.length) { used = []; left = list; }
    const name = left[Math.floor(rnd() * left.length)];
    return { name, used: [...used, name], left: left.length - 1 };
  }
  // مجموعات متقاربة: الفرق بين أكبرها وأصغرها واحد
  function groups(list, size, rnd) {
    const out = Array.from({ length: Math.max(1, Math.round(list.length / Math.max(1, size))) }, () => []);
    mix(list, rnd).forEach((n, i) => out[i % out.length].push(n)); return out;
  }
  // آخر عشرين يوم رصد: واجبان ناقصان أو غيابان فأكثر
  function follow(log, names) {
    const days = Object.keys(log).sort().slice(-20);
    return names.map(name => { let h = 0, a = 0; for (const d of days) { const m = log[d][name]; if (m?.a) a++; else if (m?.h === 0) h++; } return { name, h, a }; }).filter(x => x.h > 1 || x.a > 1).sort((x, y) => y.h + y.a - x.h - x.a);
  }
  // اسم ثنائي فأكثر من أسماء الفصل داخل نص سيذهب إلى الذكاء
  const named = (t, names) => { const s = plain(t).replace(/\s+/g, ' '); return names.find(n => { const p = plain(n).split(/\s+/); return p.length > 1 && (s.includes(p.join(' ')) || s.includes(p[0] + ' ' + p[1]) || s.includes(p[0] + ' ' + p.at(-1))); }) || null; };
  const api = { hear, number, pick, groups, follow, named };
  if (typeof module !== 'undefined') module.exports = api; else root.Tools = api;
})(globalThis);
