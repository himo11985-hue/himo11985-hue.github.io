// دروس كتب الوزارة لكل مادة وصف، ودروس هذا الأسبوع، وما جُهّز من تحضيرها. كل اختيار للمعلم يبقى على جهازه.
(function (root) {
  const key = me => (me.subject || '') + '|' + (me.grade || '');
  const read = (k, d) => { try { return JSON.parse(localStorage[k] || d); } catch { return JSON.parse(d); } };
  // قائمة عدّلها المعلم بنفسه تغلب الجاهزة
  const get = me => { const l = read('books', '{}')[key(me)]; return Array.isArray(l) ? l : []; };
  const set = (me, list) => { const a = read('books', '{}'); a[key(me)] = list; if (!list.length) delete a[key(me)]; localStorage.books = JSON.stringify(a); };
  const parse = t => [...new Set(String(t).split('\n').map(s => s.replace(/[\u200e\u200f]/g, '').replace(/^[\s•*\-–]+/, '').replace(/\s+/g, ' ').trim().slice(0, 120)).filter(s => s.length > 1))].slice(0, 150);

  const memo = {};
  const grab = f => memo[f] ||= fetch('toc/' + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); }).catch(e => { delete memo[f]; throw e; });
  const subjects = async () => await grab('toc.json');
  // n: الفصل الدراسي المطلوب. المقرر الذي له فصل واحد يُعرض كما هو
  async function load(me, n) {
    const own = get(me); if (own.length) return { n: 0, terms: [], units: [['', own]], own: true };
    const at = (await subjects())[me.grade], b = at?.[1].includes(me.subject) && (await grab(at[0]))[me.subject];
    if (!b) return { n: 0, terms: [], units: [] };
    const terms = Object.keys(b).map(Number), t = terms.includes(n) ? n : terms[0];
    return { n: t, terms, units: b[t] };
  }
  const flat = book => book.units.flatMap(u => u[1]);
  // آخر أيام الفصل الأول للاختبارات، فيُعرض ما بعدها
  const termNow = (Plan, date, region) => { const t = Plan.term(date, region); return t.n === 1 && Date.parse(t.end) - Date.parse(date) <= 10 * 864e5 ? 2 : t.n; };
  // أين وصل المعلم: من تقدم الفصل، أو من الدرس الذي حدده بنفسه ثم يكمل التقدير بعده. يرجع [أول، آخر) دروس الأسبوع
  function week(total, Plan, date, region, n, mark) {
    if (!total) return [0, 0];
    const all = Plan.days(date, region, n), left = all.slice(0, Math.max(1, all.length - 10)); // أسبوعان للمراجعة والاختبارات
    const from = mark ? mark.i : 0, days = mark ? left.filter(d => d >= mark.d) : left;
    if (!days.length) return [Math.min(from, total - 1), Math.min(from + 2, total)];
    const passed = days.filter(d => d < date).length, rate = (total - from) / days.length, i = Math.min(total - 1, Math.floor(from + rate * (passed - passed % 5) + 1e-9));
    return [i, Math.min(total, Math.max(i + 1, Math.min(i + 5, Math.ceil(from + rate * (passed - passed % 5 + 5) - 1e-9))))];
  }
  const now = (me, book, Plan, date) => { const L = flat(book), [a, b] = week(L.length, Plan, date, me.region || 'west', book.n || termNow(Plan, date, me.region), me.at?.[key(me) + '|' + book.n]); return L.slice(a, b); };

  const preps = () => read('lessons', '[]');
  const has = (me, t, list = preps()) => list.some(l => l.subject === me.subject && l.grade === me.grade && (l.from === t || l.title === t));
  // ترتيب عمل الوكيل: الدرس الأول لكل صف، ثم الثاني لكل صف، حتى لا ينتظر صف صفاً. rows: [[المعلم والمادة، دروس الأسبوع]]
  const queue = rows => rows.flatMap(([c, week]) => week.map((t, i) => [c, t, i])).sort((a, b) => a[2] - b[2]);
  // حصة الذكاء المجانية محدودة بالدقيقة، فينتظر ثم يعيد
  async function prepare(me, t, Brain, Plan, wait = 20000) { await put(me, t, () => Brain.prep(t, Brain.context(me, Plan), null, 1), wait); }
  // يعدّل تحضير درس على حال الفصل، ويكتبه أولاً إن لم يكن محضّراً
  async function adapt(me, t, ask, note, Brain, Plan, wait = 20000) {
    if (!has(me, t)) await prepare(me, t, Brain, Plan, wait); if (!ask) return;
    const { subject, grade, from, note: old, ...now } = preps().find(l => l.subject === me.subject && l.grade === me.grade && (l.from === t || l.title === t));
    await put(me, t, () => Brain.prep(ask, Brain.context(me, Plan), now), wait, note);
  }
  async function put(me, t, make, wait, note) {
    let l;
    for (let n = 0; !l; n++) try { l = await make(); } catch (e) { if (e.code !== 'quota' || n === 2) throw e; await new Promise(r => setTimeout(r, wait)); }
    delete l.say;
    localStorage.lessons = JSON.stringify([{ ...l, subject: me.subject, grade: me.grade, from: t, ...(note && { note }) }, ...preps().filter(x => !(x.subject === me.subject && x.grade === me.grade && x.from === t))].slice(0, 80));
  }

  // مواد المعلم وصفوفه وحصصه من جدوله في مدرستي، بأسماء كتب الوزارة
  const plain = s => (s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/^الصف /, '').replace(/\s+/g, ' ').trim();
  function adopt(lessons, idx) {
    const teach = [], table = {};
    for (const l of lessons) {
      const g = Object.keys(idx).find(x => plain(x) === plain(l.grade)) || (l.grade || '').replace(/^الصف /, '').trim(), list = idx[g]?.[1] || [], s = plain(l.subject);
      if (!g || !s) continue;
      const sub = list.find(x => plain(x) === s) || (/عربي|لغتي/.test(s) && list.find(x => /^لغتي|^الكفايات/.test(x))) || (/قران|توحيد|فقه|حديث|تفسير|اسلامي/.test(s) && list.find(x => x === 'الدراسات الإسلامية')) || list.find(x => plain(x).includes(s) || s.includes(plain(x))) || l.subject.trim();
      const k = sub + '|' + g; if (!teach.some(t => key(t) === k)) teach.push({ subject: sub, grade: g }); table[l.d + '-' + l.n] = k;
    }
    return { teach, table };
  }
  const api = { key, get, set, parse, subjects, load, flat, termNow, week, now, preps, has, queue, prepare, adapt, adopt };
  if (typeof module !== 'undefined') module.exports = api; else root.Books = api;
})(globalThis);
