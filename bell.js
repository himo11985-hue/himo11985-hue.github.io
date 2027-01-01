// أوقات الحصص وتنبيهاتها. الأوقات الحقيقية تُقرأ من الجدول اليومي في مدرستي، وما لم يُعرف منها يُقدّر من أقرب حصة.
(function (root) {
  const ORD = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة'];
  // known: {رقم الحصة: دقيقة بدايتها}. shortcut: التقدير 45 دقيقة بلا فسحة، ويصححه أول فتح للحصة نفسها
  function start(known, n) {
    if (known[n] != null) return known[n];
    const k = Object.keys(known).map(Number).sort((a, b) => Math.abs(a - n) - Math.abs(b - n) || a - b)[0];
    return k ? known[k] + (n - k) * 45 : null;
  }
  const merge = (known, list) => { const o = { ...known }; for (const p of Array.isArray(list) ? list : []) if (p.n >= 1 && p.n <= 8 && p.from > 300 && p.from < 1200) o[p.n] = p.from; return o; };
  // التنبيهات القادمة: أيام الدراسة وحدها، والحصص التي فيها صف للمعلم
  function list(table, known, now, region, Plan, count = 40) {
    const out = [], iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    let day = iso(now);
    for (let i = 0; i < count; i++) {
      day = Plan.schoolDay(day, region); const at = new Date(day + 'T00:00:00');
      for (let n = 1; n <= 8; n++) { const c = table[at.getDay() + '-' + n], m = c && start(known, n); if (!c || m == null) continue; const t = at.getTime() + m * 6e4; if (t > now) out.push({ at: t, title: `حصتك ${ORD[n - 1]} بدأت`, text: c.replace('|', '، ') }); }
      at.setDate(at.getDate() + 1); day = iso(at);
    }
    return out;
  }
  const api = { start, merge, list };
  if (typeof module !== 'undefined') module.exports = api; else root.Bell = api;
})(this);
