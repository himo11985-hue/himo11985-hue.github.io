// شاشة شواهد الأداء. الصور والشواهد في قاعدة المتصفح على جهاز المعلم.
const $ = id => document.getElementById(id), ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const say = t => { $('say').textContent = t; }, today = () => new Date().toLocaleDateString('en-CA'), FULL = 'لم يُحفظ الشاهد. قد تكون مساحة الجهاز ممتلئة.';
let list = [], photo = null, busy = false, opened = null, db;
const store = (mode, fn) => new Promise((ok, no) => { const t = db.transaction('items', mode), r = fn(t.objectStore('items')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
const put = x => store('readwrite', s => s.put(x));
const hijri = d => { const h = TermPlan.hijri(d); return `${ar(h.d)}/${ar(h.m)}/${ar(h.y)}هـ`; };
const of = id => list.filter(x => x.item === id).sort((a, b) => a.date.localeCompare(b.date));

function render() {
  const left = Evidence.missing(list);
  $('state').innerHTML = (list.length ? `<mark>${ar(11 - left.length)} من ١١ عنصراً</mark> لها شاهد` : 'لا توجد شواهد بعد. ابدأ بصورة واحدة.') + (left.length ? '' : '، والملف مكتمل العناصر.');
  $('list').innerHTML = Evidence.ITEMS.map(i => { const L = of(i.id); return `<details data-i="${i.id}"${opened === i.id ? ' open' : ''}><summary><span class="count">${L.length ? ar(L.length) : '—'}</span><h2>${i.name}</h2><p class="soft">${ar(i.weight)}٪. ${L.length ? '' : 'مثل: ' + i.hint}</p></summary><div class="body">${L.map(x => `<div class="proof" data-id="${x.id}">
    <label>العنوان <input data-k="title" value="${esc(x.title)}" maxlength="120"></label><label>الوصف <textarea data-k="note" maxlength="1200">${esc(x.note)}</textarea></label>
    <div class="two"><label>التاريخ <input data-k="date" type="date" value="${x.date}"></label><label>العنصر <select data-k="item">${Evidence.ITEMS.map(o => `<option value="${o.id}"${o.id === x.item ? ' selected' : ''}>${o.name}</option>`).join('')}</select></label></div>
    ${x.photo ? `<p><img src="${x.photo}" alt="صورة: ${esc(x.title)}"></p>` : ''}<p><button data-del>احذف الشاهد</button></p></div>`).join('') || '<p>لا يوجد شاهد بعد.</p>'}</div></details>`; }).join('');
}
function draft(p) { photo = p; $('draft').hidden = !p; if (p) $('draft').querySelector('img').src = p; }
async function shrink(file) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .75);
}
async function add(t) {
  if (busy) { $('in').value = t; say('لحظة، أحفظ الشاهد السابق.'); return; }
  if (/^\s*(اطبع|طباعه|طباعة)/.test(t)) return sheet();
  let names = []; try { names = Object.values(JSON.parse(localStorage.register).classes).flatMap(c => c.names); } catch {}
  if (Tools.named(t, names)) { say('في كلامك اسم من فصلك. احذفه، فالأسماء لا تُرسل إلى الذكاء.'); $('in').value = t; return; }
  busy = true; say('أرتبه في ملفك…'); const pic = photo;
  try {
    let r = null, why = ''; try { r = await Brain.evidence(t, Brain.context(me, TermPlan)); } catch (e) { if (!e.code) throw e; why = e.message + ' '; }
    // عند تعذر الذكاء يُحفظ كلام المعلم كما هو، فلا يضيع الشاهد
    const x = Evidence.clean({ ...r, date: today(), photo: pic }) || Evidence.clean({ item: Evidence.guess(t) || 'duty', title: t.split(/\s+/).slice(0, 8).join(' '), note: t, date: today(), photo: pic });
    if (!x) { say('اكتب ماذا نفذت.'); return; }
    try { await put(x); } catch { say(FULL); $('in').value = t; return; }
    list.push(x); if (photo === pic) draft(null); opened = x.item; render(); navigator.storage?.persist?.();
    document.querySelector(`[data-id="${x.id}"]`).scrollIntoView({ block: 'center' });
    say(`${why}حفظته في: ${Evidence.ITEMS.find(i => i.id === x.item).name}. راجعه وعدّله إن لزم.`);
  } finally { busy = false; }
}
// ما وثّقه التطبيق فعلاً: التحضير المحفوظ وسجل المتابعة. يُحدَّث ولا يتكرر
async function own() {
  const out = []; let L = [], R = {}; try { L = JSON.parse(localStorage.lessons || '[]'); } catch {} try { R = JSON.parse(localStorage.register).classes; } catch {}
  const titles = [...new Set(L.map(x => x?.title).filter(Boolean))];
  if (titles.length) out.push({ id: 'auto-lessons', item: 'plan', title: 'تحضير الدروس', note: 'تم إعداد تحضير الدروس الآتية: ' + titles.join('، ') + '.' });
  const rows = Object.entries(R).map(([c, x]) => [c, Object.keys(x.log || {}).sort()]).filter(x => x[1].length);
  if (rows.length) out.push({ id: 'auto-register', item: 'analyse', title: 'سجل متابعة الواجبات والمشاركات', note: 'تم رصد الواجبات والمشاركات: ' + rows.map(([c, d]) => `${c}، أيام الرصد: ${ar(d.length)}، من ${hijri(d[0])} إلى ${hijri(d.at(-1))}`).join('؛ ') + '.' });
  const clean = out.map(x => Evidence.clean({ ...x, date: today() })).filter(Boolean);
  if (!clean.length) { say('لا يوجد تحضير محفوظ ولا رصد في السجل بعد.'); return; }
  try { for (const x of clean) await put(x); } catch { say(FULL); return; }
  list = [...list.filter(x => !clean.some(c => c.id === x.id)), ...clean]; opened = clean[0].item; render(); say('أضفت: ' + clean.map(x => x.title).join('، ') + '.');
}
function sheet() {
  if (!list.length) { say('أضف شاهداً واحداً على الأقل.'); return; }
  const t = TermPlan.term(today(), me.region || 'west'), dots = '................', school = /^(مدرسة|ابتدائية|متوسطة|ثانوية|مجمع|روضة)/.test(me.school || '') ? '' : 'مدرسة ';
  $('sheet').innerHTML = `<div class="page"><div class="head"><div>المملكة العربية السعودية<br>وزارة التعليم<br>إدارة التعليم ${esc(me.office || dots)}<br>${school}${esc(me.school || dots)}</div>
    <div><img src="${esc(me.logo || 'moe.png')}" alt="شعار وزارة التعليم"></div><div>${byGender('المعلم', 'المعلمة')}: ${esc(me.name || dots)}<br>المادة: ${esc(me.subject || dots)}<br>العام الدراسي: ${ar(t.year)}هـ</div></div>
    <div class="title">ملف شواهد الأداء الوظيفي</div>
    <table><thead><tr><th class="n">م</th><th>عنصر التقييم</th><th>الوزن</th><th>عدد الشواهد</th></tr></thead><tbody>${Evidence.ITEMS.map((i, n) => `<tr><td class="n">${ar(n + 1)}</td><td>${i.name}</td><td>${ar(i.weight)}٪</td><td>${of(i.id).length ? ar(of(i.id).length) : '—'}</td></tr>`).join('')}</tbody></table>
    ${Evidence.ITEMS.map((i, n) => of(i.id).length ? `<h3>${ar(n + 1)}. ${i.name}</h3>` + of(i.id).map(x => `<div class="one"><b>${esc(x.title)}</b> <span>(${hijri(x.date)})</span><p>${esc(x.note)}</p>${x.photo ? `<img src="${x.photo}" alt="">` : ''}</div>`).join('') : '').join('')}
    <div class="who"><span>توقيع ${byGender('المعلم', 'المعلمة')}: <i></i></span><span>توقيع ${byGender('مدير', 'مديرة')} المدرسة: .................</span></div></div>`;
  say('الملف جاهز للطباعة أو الحفظ PDF.');
  Promise.all([...$('sheet').querySelectorAll('img')].map(i => i.decode().catch(() => {}))).then(() => print());
}
$('photo').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { draft(await shrink(f)); say('الصورة جاهزة. قل ماذا نفذت.'); } catch { say('تعذر فتح الصورة. جرّب صورة أخرى.'); }
};
$('drop').onclick = () => { draft(null); say('أُلغيت الصورة.'); }; $('own').onclick = own; $('print').onclick = sheet;
$('list').addEventListener('toggle', e => { if (e.target.open) opened = e.target.dataset.i; else if (opened === e.target.dataset.i) opened = null; }, true);
$('list').onchange = async e => {
  const k = e.target.dataset.k, id = e.target.closest('.proof')?.dataset.id, old = list.find(x => x.id === id); if (!k || !old) return;
  const x = Evidence.clean({ ...old, [k]: e.target.value }); if (!x) { e.target.value = old[k]; say('العنوان والتاريخ لازمان.'); return; }
  try { await put(x); } catch { say(FULL); return; }
  list[list.indexOf(old)] = x; if (k === 'item') { opened = x.item; render(); } say('حُفظ التعديل.');
};
let sure = null; // ضغطتان للحذف، فلا يضيع شاهد بلمسة
$('list').onclick = async e => {
  if (!e.target.matches('[data-del]')) return; const id = e.target.closest('.proof').dataset.id;
  if (sure !== id) { sure = id; e.target.textContent = 'اضغط مرة أخرى للحذف'; return; }
  sure = null; await store('readwrite', s => s.delete(id)); list = list.filter(x => x.id !== id); render(); say('حُذف الشاهد.');
};
$('backup').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'mualim-evidence', list })], { type: 'application/json' }));
  a.download = `شواهد الأداء ${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('نزّلت النسخة في مجلد التنزيلات.');
};
$('restore').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; let d; try { d = JSON.parse(await f.text()); } catch {}
  const got = (d?.app === 'mualim-evidence' && Array.isArray(d.list) ? d.list : []).map(Evidence.clean).filter(Boolean);
  if (!got.length) { say('هذا الملف ليس نسخة شواهد صالحة.'); return; }
  const fresh = got.filter(x => !list.some(y => y.id === x.id)); // الموجود على الجهاز أحدث، فلا يُستبدل
  try { for (const x of fresh) await put(x); } catch { say(FULL); return; }
  list.push(...fresh); render(); say(`استرجعت ${ar(fresh.length)} من ${ar(got.length)}، والباقي موجود.`);
};
(async () => {
  try {
    db = await new Promise((ok, no) => { const r = indexedDB.open('evidence', 1); r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    list = (await store('readonly', s => s.getAll())).map(Evidence.clean).filter(Boolean);
  } catch { say('المتصفح يمنع الحفظ. افتح التطبيق خارج وضع التصفح الخفي.'); return; }
  render(); say('قل مثلاً: نفذنا تجربة الخلية في المختبر.'); commandBar(add);
  const t = (sessionStorage.evidence || '').replace(/^\s*(افتح|ورني|وريني)?\s*(ملف)?\s*(ال)?(شواهد|شاهد)\s*((ال)?[أا]داء)?(\s*الوظيفي)?|^\s*وثّ?قي?( لي)?( شاهد)?/, '').trim(); delete sessionStorage.evidence; if (t) add(t);
})();
