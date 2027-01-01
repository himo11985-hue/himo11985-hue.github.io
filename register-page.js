// صفحة سجل المتابعة: رصد بالصوت أو اللمس، وطباعة بالأسماء. كل شيء محفوظ على الجهاز.
const $ = id => document.getElementById(id), girls = me.students === 'f', g = (m, f) => girls ? f : m;
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
let db = { classes: {} }; try { db = JSON.parse(localStorage.register) || db; } catch {}
let back = [], waiting = [];
// في تطبيق أندرويد تأتي الأسماء من مدرستي بضغطة، والكتابة احتياط
const NONE = globalThis.Native ? 'اضغط «اجلب الأسماء من مدرستي»، وتصل أسماء كل فصولك.' : 'أضف أسماء الفصل أولاً.';
if (globalThis.Native) { $('fetch').hidden = false; $('fetch').onclick = Native.school; $('byhand').textContent = 'أو اكتبها بنفسك، كل اسم في سطر.'; }
const save = () => { try { localStorage.register = JSON.stringify(db); return true; } catch { $('say').textContent = 'لم يُحفظ الرصد: مساحة المتصفح ممتلئة.'; } };
const room = () => db.classes[$('grade').value], log = () => room().log, names = () => room()?.names || [];
const short = n => { const p = n.split(' '); return p.length > 2 ? p[0] + ' ' + p.at(-1) : n; };
const day = d => new Date(d + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory', { weekday: 'long' });

function classes(now) {
  const all = Object.keys(db.classes);
  $('grade').innerHTML = all.map(c => `<option>${esc(c)}</option>`).join('') || '<option value="">لا يوجد فصل بعد</option>';
  const want = now || me.grade || db.last; if (all.includes(want)) $('grade').value = want;
  $('grades').innerHTML = all.map(c => `<option value="${esc(c)}">`).join('');
  $('cname').value = $('grade').value || me.grade || ''; $('names').value = names().join('\n');
  $('edit').open = !names().length;
  render();
}
function render() {
  const d = $('date').value, list = names(), on = list.length > 0;
  $('today').hidden = $('tools').hidden = !on; if (!on) { $('say').textContent = NONE; return; }
  $('today').innerHTML = `<tr><th>${g('الطالب', 'الطالبة')}</th><th>الواجب</th><th>المشاركة</th><th>الغياب</th></tr>` + list.map((n, i) => {
    const m = log()[d]?.[n] || {}, b = (k, t, label, hit) => `<td><button type="button" data-i="${i}" data-k="${k}" class="${hit}" aria-label="${esc(label + ': ' + n)}">${t}</button></td>`;
    return `<tr><td>${esc(n)}</td>${b('h', m.h === 1 ? '✓' : m.h === 0 ? '✗' : '', m.h === 1 ? 'الواجب، محلول' : m.h === 0 ? 'الواجب، غير محلول' : 'الواجب، لم يُرصد', m.h === 1 ? 'yes' : m.h === 0 ? 'no' : '')}${b('p', m.p ? ar(m.p) : '+', `المشاركات ${m.p || 0}، زيادة واحدة`, m.p ? 'plus' : '')}${b('a', m.a ? 'غ' : '', m.a ? 'غائب، إلغاء' : 'الغياب، رصد', m.a ? 'no' : '')}</tr>`;
  }).join('');
  $('undo').disabled = !back.length;
  $('pick').innerHTML = waiting.map((w, q) => `<span>أي ${esc(names()[w.ids[0]].split(' ')[0])}؟</span>` + w.ids.map(id => `<button type="button" data-q="${q}" data-id="${id}">${esc(names()[id])}</button>`).join('')).join('');
}
// خطوة واحدة قابلة للتراجع
function change(fn) { back.push([$('grade').value, JSON.stringify(log())]); back = back.slice(-20); fn(); if (!save()) { undo(); return; } render(); }
function undo() { const b = back.pop(); if (!b) return; db.classes[b[0]].log = JSON.parse(b[1]); save(); $('grade').value = b[0]; waiting = []; render(); }
const mark = marks => change(() => marks.forEach(m => Register.put(log(), $('date').value, names()[m.id], m)));
const WORD = m => m.k === 'h' ? (m.v ? 'حل الواجب' : 'ما حل الواجب') : m.k === 'a' ? 'غياب' : 'مشاركة';

function ask(text) {
  if (!names().length) { $('say').textContent = NONE; $('edit').open = true; return; }
  const r = Register.hear(text, names());
  if (r.do === 'undo') { undo(); $('say').textContent = 'رجعت آخر رصد.'; return; }
  if (r.do === 'print' || r.do === 'blank') return sheet(r.do === 'blank');
  if (r.do === 'csv') return file();
  if (r.do !== 'mark') { $('say').textContent = `سمعت: «${text}». ` + (r.unknown.length ? `لم أجد ${r.unknown.join('، ')} في الفصل، فما رصدت شيئاً.` : 'ما وضح لي الرصد. مثال: أحمد شارك، أو: الكل حل الواجب ما عدا فهد.'); return; }
  waiting = r.ask; if (r.marks.length) mark(r.marks); else render();
  const by = {}; for (const m of r.marks) (by[WORD(m)] ||= []).push(short(names()[m.id]));
  $('say').textContent = [...Object.entries(by).map(([w, n]) => `${w}: ${n.length > 6 ? ar(n.length) + ' ' + g('طالباً', 'طالبة') : n.join('، ')}.`),
    r.ask.length ? 'اختر الاسم المقصود من الأزرار.' : '', r.unknown.length ? `لم أجد: ${r.unknown.join('، ')}.` : '', r.guessed ? 'الاسم قريب مما سمعت، راجعه.' : ''].filter(Boolean).join(' ');
}

const PER = 8; // أيام في الورقة الواحدة
function sheet(blank) {
  const list = names(), all = blank ? [] : Register.days(log()), groups = [];
  for (let i = 0; i < Math.max(all.length, 1); i += PER) groups.push(all.slice(i, i + PER));
  const t = TermPlan.term($('date').value, me.region || 'west'), dots = '................', school = /^(مدرسة|ابتدائية|متوسطة|ثانوية|مجمع|روضة)/.test(me.school || '') ? '' : 'مدرسة ';
  $('sheet').innerHTML = groups.map(ds => {
    const cols = [...ds, ...Array(PER - ds.length).fill('')];
    return `<div class="page sheet"><div class="head"><div>وزارة التعليم<br>إدارة التعليم ${esc(me.office || dots)}<br>${school}${esc(me.school || dots)}</div>
      <div><img src="${esc(me.logo || 'moe.png')}" alt="شعار وزارة التعليم"></div>
      <div>المادة: ${esc(me.subject || dots)}<br>الصف: ${esc($('grade').value)}<br>${byGender('المعلم', 'المعلمة')}: ${esc(me.name || dots)}</div></div>
      <div class="title">سجل متابعة الواجبات والمشاركات، الفصل الدراسي ${t.name} ${ar(t.year)}هـ</div>
      <table><thead><tr><th rowspan="2" class="n">م</th><th rowspan="2">اسم ${g('الطالب', 'الطالبة')}</th>${cols.map(d => { const h = d && TermPlan.hijri(d); return `<th colspan="2">${d ? day(d) + '<br>' + ar(h.d) + '/' + ar(h.m) : '&emsp;/&emsp;'}</th>`; }).join('')}<th colspan="3">مجموع الفصل</th></tr>
      <tr>${cols.map(() => '<th>و</th><th>ش</th>').join('')}<th>و</th><th>ش</th><th>غ</th></tr></thead><tbody>${list.map((n, i) => {
        const s = Register.total(log(), n, all);
        return `<tr><td class="n">${ar(i + 1)}</td><td class="name">${esc(n)}</td>${cols.map(d => { const m = log()[d]?.[n] || {}; return m.a ? '<td colspan="2">غ</td>' : `<td>${m.h === 1 ? '✓' : m.h === 0 ? '✗' : ''}</td><td>${m.p ? ar(m.p) : ''}</td>`; }).join('')}${blank ? '<td></td><td></td><td></td>' : `<td>${s.of ? ar(s.done) + ' من ' + ar(s.of) : ''}</td><td>${s.p ? ar(s.p) : ''}</td><td>${s.a ? ar(s.a) : ''}</td>`}</tr>`;
      }).join('')}</tbody></table><p>و: الواجب، ✓ محلول، ✗ غير محلول. ش: عدد المشاركات. غ: غياب.</p></div>`;
  }).join('');
  $('say').textContent = 'السجل جاهز للطباعة أو الحفظ PDF.';
  setTimeout(() => print(), 300); // حتى يُرسم الشعار
}
function file() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Register.csv(log(), names())], { type: 'text/csv' }));
  a.download = `سجل ${$('grade').value}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  $('say').textContent = 'نزّلت ملف السجل، ويفتح في إكسل.';
}

$('today').onclick = e => {
  const { i, k } = e.target.dataset; if (!k) return;
  const m = log()[$('date').value]?.[names()[i]] || {};
  mark([{ id: +i, k, v: k === 'p' ? 1 : k === 'h' ? (m.h === 1 ? 0 : 1) : m.a ? 0 : 1 }]);
  document.querySelector(`#today [data-i="${i}"][data-k="${k}"]`)?.focus();
};
$('pick').onclick = e => { const { q, id } = e.target.dataset; if (!id) return; const [w] = waiting.splice(q, 1); mark([{ ...w, id: +id }]); $('say').textContent = `${WORD(w)}: ${short(names()[id])}.`; };
$('grade').onchange = () => { db.last = $('grade').value; save(); waiting = []; $('sheet').innerHTML = ''; classes(db.last); };
$('date').onchange = () => { if (!$('date').value) $('date').value = new Date().toLocaleDateString('en-CA'); waiting = []; render(); };
$('print').onclick = () => sheet(false); $('blank').onclick = () => sheet(true); $('csv').onclick = file; $('undo').onclick = undo;
$('save').onclick = () => {
  const c = Register.grade($('cname').value), list = Register.parse($('names').value);
  if (!c || !list.length) { $('say').textContent = 'يلزم اسم الفصل واسم واحد على الأقل.'; return; }
  db.classes[c] = { log: {}, ...db.classes[c], names: list }; db.last = c; waiting = []; if (!save()) return;
  $('edit').open = false; classes(c); $('say').textContent = `حفظت ${ar(list.length)} ${g('طالباً', 'طالبة')}. قل: أحمد شارك.`;
};
(async () => {
  $('date').value = new Date().toLocaleDateString('en-CA');
  const s = await globalThis.chrome?.storage?.local.get(['roster', 'cmd']) || {};
  try { s.roster ||= JSON.parse(localStorage.roster || 'null'); } catch {}
  // من مدرستي: يضيف الجديد ولا يحذف ما كتبه المعلم
  for (const [k, list] of Object.entries(s.roster || {})) { const c = Register.grade(k); db.classes[c] = { log: {}, ...db.classes[c], names: [...new Set([...(db.classes[c]?.names || []), ...list])] }; }
  if (s.roster && save()) { delete localStorage.roster; await globalThis.chrome?.storage?.local.remove('roster'); }
  for (const t of me.teach) db.classes[t.grade] ||= { log: {}, names: [] };
  const cmd = sessionStorage.cmd || s.cmd; delete sessionStorage.cmd; if (s.cmd) chrome.storage.local.remove('cmd');
  classes(); if (names().length) $('say').textContent = 'قل مثلاً: أحمد شارك وفهد ما حل الواجب.';
  if (cmd && names().length && !/^\s*(افتح|ورني|وريني|سجل الطلاب|سجل الطالبات)/.test(cmd)) ask(cmd);
  commandBar(ask);
})();
