// يُشغَّل من الزر المحفوظ داخل صفحة مدرستي المفتوحة. يقرأ الصفحة، ولا يحفظ إلا بموافقة المعلم.
(function () {
  const src = new URL(document.currentScript.src), base = src.href.replace(/link\.js.*$/, '');
  if (location.host !== 'schools.madrasati.sa' && location.hostname !== 'localhost') return;
  const old = document.getElementById('mualim-host');
  if (old) return old.shadowRoot.getElementById('open').click();
  globalThis.MUALIM_BASE = base;
  // بديل تخزين الإضافة: يزول بإغلاق التبويب، فلا تبقى الأسماء في المتصفح
  const KEY = 'mualim-data', read = () => { try { return JSON.parse(sessionStorage[KEY] || '{}'); } catch { return {}; } };
  const local = { async get() { return read(); }, async set(o) { sessionStorage[KEY] = JSON.stringify({ ...read(), ...o }); }, async remove(k) { const d = read(); delete d[k]; sessionStorage[KEY] = JSON.stringify(d); } };
  (globalThis.chrome ||= {}).storage = { local };
  try { local.set({ profile: JSON.parse(src.searchParams.get('p') || '{}') }); } catch {}
  for (const f of ['match', 'agent', 'voice', 'plan', 'brain', 'assistant']) {
    const s = document.createElement('script'); s.src = base + f + '.js' + src.search; s.async = false; document.head.append(s);
  }
})();
