// الفترة المجانية والاشتراك. الحساب هنا مشترك مع الخادم، والحكم النهائي للخادم.
// shortcut: التجربة مرتبطة بالجهاز، فمسح بيانات المتصفح يعيدها. تُربط بحساب المعلم عند كثرة التحايل.
(function (root) {
  const Plan = typeof module !== 'undefined' ? require('./plan.js') : root.TermPlan, DAY = 864e5;
  const add = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
  const today = (now = Date.now()) => new Date(now + 3 * 36e5).toISOString().slice(0, 10); // توقيت السعودية
  // أول خميس دراسي يكتمل به أسبوع: من يبدأ الأحد ينتهي خميسه، ومن يبدأ وسط الأسبوع يأخذ الأسبوع التالي كاملاً
  function trialEnd(d) { d = add(d, 4); while (new Date(d).getUTCDay() !== 4 || Plan.schoolDay(d) !== d) d = add(d, 1); return d; }
  const yearEnd = d => add(d, 365);
  // من يشترك في آخر شهر من الفصل يأخذ الفصل التالي
  function termEnd(d) { const t = Plan.term(d); return Date.parse(t.end) - Date.parse(d) < 30 * DAY ? Plan.term(add(d, 45)).end : t.end; }
  const say = d => new Date(d + 'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const Sub = { today, trialEnd, yearEnd, termEnd, say };
  if (typeof module !== 'undefined') { module.exports = Sub; return; }
  root.Sub = Sub;
  if (typeof document === 'undefined' || location.protocol === 'chrome-extension:') return;

  const read = () => { try { return JSON.parse(localStorage.sub || 'null'); } catch { return null; } };
  Sub.read = read;
  Sub.ask = async body => {
    const r = await fetch(Brain.API, { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, device: Brain.device() }) });
    const d = await r.json(); if (!r.ok || !d.until) throw Object.assign(new Error(d.code), { code: d.code });
    try { localStorage.sub = JSON.stringify({ ...d, at: Date.now() }); } catch {}
    return d;
  };
  const open = s => !s || s.until >= today();
  function paint() {
    const s = read(), line = document.getElementById('trial');
    if (line && s) { line.hidden = false; line.firstElementChild.textContent = s.paid ? `اشتراكك سارٍ حتى ${say(s.until)}.` : `فترتك المجانية حتى ${say(s.until)}.`; }
    const gate = document.getElementById('gate');
    if (open(s) || document.getElementById('buy')) { if (gate) { gate.remove(); for (const x of document.body.children) x.inert = false; } return; }
    if (gate) return;
    for (const x of document.body.children) x.inert = true;
    const g = document.createElement('section'); g.id = 'gate'; g.className = 'gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-labelledby', 'gatet');
    g.innerHTML = `<div><h1 id="gatet" tabindex="-1">${s.moved ? 'اشتراكك يعمل على جهاز آخر' : s.paid ? 'انتهى اشتراكك' : 'انتهت فترتك المجانية'}</h1><p>${s.moved ? 'الاشتراك لجهاز واحد. لإرجاعه إلى هذا الجهاز، اكتب رمزك من جديد. ' : `انتهت ${say(s.until)}. `}بياناتك وسجلك محفوظة على جهازك، وترجع كما هي بعد الاشتراك.</p><p><a class="btn go wide" href="subscribe.html">اشترك الآن</a></p><p><a class="btn wide" href="subscribe.html#code">عندي رمز تفعيل</a></p></div>`;
    document.body.append(g); document.getElementById('gatet').focus();
  }
  Sub.paint = paint;
  // تبدأ الفترة بعد أن يكتب المعلم بياناته، لا عند مجرد فتح الرابط
  Sub.refresh = async () => { paint(); const s = read(); if (!Profile.load().subject || (s && open(s) && Date.now() - s.at < 6e5)) return; try { await Sub.ask({ mode: 'sub' }); } catch {} paint(); };
  Sub.refresh();
})(globalThis);
