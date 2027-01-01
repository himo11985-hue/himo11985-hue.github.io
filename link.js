// يُشغَّل من الزر المحفوظ داخل صفحة مدرستي المفتوحة. يقرأ الصفحة، ولا يحفظ إلا بموافقة المعلم.
(function () {
  const src = new URL(document.currentScript.src), base = src.href.replace(/link\.js.*$/, '');
  if (location.host !== 'schools.madrasati.sa' && location.hostname !== 'localhost') return;
  const old = document.getElementById('mualim-host');
  if (old) return old.shadowRoot.getElementById('open').click();
  globalThis.MUALIM_BASE = base;
  const device = src.searchParams.get('d'); if (device) globalThis.MUALIM_DEVICE = device;
  // بديل تخزين الإضافة: يزول بإغلاق التبويب، فلا تبقى الأسماء في المتصفح
  const KEY = 'mualim-data', read = () => { try { return JSON.parse(sessionStorage[KEY] || '{}'); } catch { return {}; } };
  const local = { async get() { return read(); }, async set(o) { sessionStorage[KEY] = JSON.stringify({ ...read(), ...o }); }, async remove(k) { const d = read(); delete d[k]; sessionStorage[KEY] = JSON.stringify(d); } };
  (globalThis.chrome ||= {}).storage = { local };
  try { local.set({ profile: JSON.parse(src.searchParams.get('p') || '{}') }); } catch {}
  // فترة منتهية: يفتح الاشتراك. إن تعذر السؤال يعمل المساعد، فلا يتعطل المعلم بسبب الشبكة
  const ended = async () => { try { const mid = localStorage.mualimId ||= crypto.randomUUID(); const r = await fetch('https://ofjushldiwdwjafucfbl.supabase.co/functions/v1/ai', { method: 'POST', signal: AbortSignal.timeout(6000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'sub', device, mid }) }), d = await r.json(); return d.moved ? 'هذا الزر يخص جهازاً آخر. افتح تطبيق مساعد المعلم على جهازك، وانسخ زرك من صفحة مدرستي.' : d.until && d.until < new Date(Date.now() + 108e5).toISOString().slice(0, 10) && 'انتهت فترتك في مساعد المعلم. تفتح صفحة الاشتراك؟'; } catch { return false; } };
  ended().then(x => { if (x) { if (confirm(x)) open(base + 'subscribe.html', '_blank', 'noopener'); return; }
  for (const f of ['match', 'agent', 'voice', 'plan', 'brain', 'assistant']) {
    const s = document.createElement('script'); s.src = base + f + '.js' + src.search; s.async = false; document.head.append(s);
  } });
})();
