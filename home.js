const $ = id => document.getElementById(id);
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
for (const k of ['gender', 'name', 'students', 'region', 'office', 'school']) if (me[k]) $('setup')[k].value = me[k];
let pick = me.teach.map(t => ({ ...t })), grades = new Set(pick.map(t => t.grade)), idx = {};
const today = Brain.context(me, TermPlan).today.slice(-10);

// اختيار الصفوف ثم المواد. أول اختيار لمادة يشمل بقية صفوف المعلم التي لم يختر لها شيئاً
const chip = (attr, v, on, t) => `<button type="button" ${attr}="${esc(v)}" aria-pressed="${on}"${on ? ' class="on"' : ''}>${esc(t)}</button>`;
function choose() {
  $('grades').innerHTML = [['الابتدائي', 0, 6], ['المتوسط', 6, 9], ['الثانوي', 9, 12]].map(([n, a, b]) => `<p class="soft">${n}</p><div class="tabs" role="group" aria-label="${n}">${GRADES.slice(a, b).map(g => chip('data-g', g, grades.has(g), g.split(' ')[0])).join('')}${n === 'الابتدائي' ? chip('data-g', GRADES[12], grades.has(GRADES[12]), 'الروضة') : ''}</div>`).join('');
  $('subs').innerHTML = GRADES.filter(g => grades.has(g)).map(g => {
    const mine = pick.filter(t => t.grade === g).map(t => t.subject), list = idx[g]?.[1] || [];
    return `<h3>${esc(g)}</h3><div class="tabs" role="group" aria-label="مواد ${esc(g)}">${[...list, ...mine.filter(s => !list.includes(s))].map(s => `<button type="button" data-s="${esc(s)}" data-in="${esc(g)}" aria-pressed="${mine.includes(s)}"${mine.includes(s) ? ' class="on"' : ''}>${esc(s)}</button>`).join('')}<input data-other="${esc(g)}" placeholder="مادة أخرى" aria-label="مادة أخرى في ${esc(g)}"></div>`;
  }).join('');
}
$('grades').onclick = e => { const g = e.target.dataset.g; if (!g) return; if (grades.delete(g)) pick = pick.filter(t => t.grade !== g); else grades.add(g); choose(); };
const add = (s, g) => { if (!pick.some(t => t.subject === s && t.grade === g)) pick.push({ subject: s, grade: g }); };
$('subs').onclick = e => {
  const { s, in: g } = e.target.dataset; if (!s) return; const first = !pick.some(t => t.subject === s);
  if (pick.some(t => t.subject === s && t.grade === g)) pick = pick.filter(t => !(t.subject === s && t.grade === g)); else add(s, g);
  if (first) for (const o of grades) if (!pick.some(t => t.grade === o) && idx[o]?.[1].includes(s)) add(s, o);
  choose();
};
$('subs').onchange = e => { const g = e.target.dataset.other, v = e.target.value.trim().slice(0, 60); if (g && v) { add(v, g); choose(); } };
Books.subjects().then(x => { idx = x; choose(); }).catch(() => choose());

// بطاقة لكل مادة وصف: درس الأسبوع وتحضيره وورقته واختباره وسجله
async function ready() {
  const todo = [], n = Books.termNow(TermPlan, today, me.region); $('soon').textContent = TermPlan.days(today, me.region, n)[0] > today ? 'جاهز لك لبداية الفصل ' + (n === 1 ? 'الأول' : 'الثاني') : 'جاهز لك هذا الأسبوع';
  const rows = await Promise.all(me.teach.map(async (t, i) => {
    const c = { ...me, ...t }; let week = [];
    try { week = Books.now(c, await Books.load(c, n), TermPlan, today); } catch {}
    if (week[0] && !(t.subject === 'لغتي الخالدة' && t.grade === 'الأول المتوسط')) todo.push([c, week[0]]);
    const go = (u, n) => `<a class="btn" data-i="${i}" href="${u}">${n}</a>`;
    return `<article><h3>${esc(t.subject)}، ${esc(t.grade)}</h3><p>${week.length ? esc(week[0]) + (week.length > 1 ? `<span class="soft"> ثم ${esc(week[1])}</span>` : '') : 'اكتب عنوان الدرس ويُجهّز لك'}</p><div class="tabs">${go('week.html', 'التحضير')}${go('paper.html#sheet', 'ورقة عمل')}${go('paper.html#exam', 'اختبار')}${go('register.html', 'السجل')}</div></article>`;
  }));
  $('classes').innerHTML = rows.join('');
  // درس كل صف يُجهّز وحده ليفتحه المعلم مكتوباً
const line = todo.filter(([c, t]) => !Books.has(c, t)).slice(0, 12);
  await Promise.all([1, 2].map(async () => { for (let x; x = line.shift();) try { await Books.prepare(...x, Brain, TermPlan); } catch { line.length = 0; } }));
}
$('classes').onclick = e => { const t = me.teach[e.target.dataset.i]; if (t) useClass(t); };

function render(editing) {
  const set = me.teach.length && !editing, now = new Date(), d = now.getDay() > 4 ? 0 : now.getDay();
  $('welcome').hidden = !!me.teach.length; $('setup').hidden = set; $('desk').hidden = $('bar').hidden = !set;
  $('next').textContent = me.teach.length ? 'احفظ بياناتي' : 'جهّز كل شيء';
  $('hello').textContent = byGender('حيّاك الله', 'حيّاكِ الله') + (me.name ? ` ${byGender('أستاذ', 'أستاذة')} ${me.name}` : '');
  $('sub').textContent = me.teach.length > 1 ? `موادك وصفوفك ${me.teach.length}، ودروسها جاهزة.` : me.teach.length ? `${me.subject}، ${me.grade}` : '';
  $('dayname').textContent = (now.getDay() > 4 ? 'حصصك يوم ' : 'حصصك اليوم، ') + DAYS[d];
  $('day').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(p => { const on = me.table[d + '-' + p]; return `<li class="${on ? 'on' : ''}">${p}${on ? `<small>${esc(shortClass(on))}</small>` : '<span class="sr">فارغة</span>'}</li>`; }).join('');
  $('linked').textContent = 'قل أسماء الغائبين، ويُرصدون في سجلك';
  $('say').textContent = byGender('قل لي وش تحتاج اليوم.', 'قولي لي وش تحتاجين اليوم.');
  $('grid').innerHTML = `<tr><th>الحصة</th>${DAYS.map(d => `<th>${d}</th>`).join('')}</tr>` + [1, 2, 3, 4, 5, 6, 7].map(p => `<tr><td>${p}</td>${DAYS.map((d, i) => `<td><button type="button" data-s="${i}-${p}" aria-label="${d} الحصة ${p}" aria-pressed="${!!me.table[i + '-' + p]}">${me.table[i + '-' + p] ? esc(shortClass(me.table[i + '-' + p])) : ''}</button></td>`).join('')}</tr>`).join('');
}
$('grid').onclick = e => {
  const s = e.target.dataset.s; if (!s) return;
const at = me.teach.findIndex(t => classKey(t) === me.table[s]) + 1; // فارغة، ثم كل صف بدوره
  if (me.teach[at]) me.table[s] = classKey(me.teach[at]); else delete me.table[s];
  mySlots(); Profile.save(me); e.target.textContent = me.table[s] ? shortClass(me.table[s]) : ''; e.target.setAttribute('aria-pressed', !!me.table[s]);
};
$('edit').onclick = () => { render(true); scrollTo(0, 0); };
// المعلمة تدرّس طالبات غالباً، ويبقى الاختيار مفتوحاً لمعلمات الصفوف الأولية
$('setup').gender.onchange = e => { $('setup').students.value = e.target.value; };
$('setup').onsubmit = async e => {
  e.preventDefault();
  if (!pick.length) { $('next').insertAdjacentHTML('beforebegin', $('need') ? '' : '<p id="need" class="note" role="alert">اختر صفاً ومادة واحدة على الأقل.</p>'); return; }
  const d = new FormData(e.target), logo = d.get('logo');
  for (const [k, v] of d) if (k !== 'logo') me[k] = v.trim();
  if (logo?.size) {
    if (logo.size > 5e5) { $('say').textContent = 'الصورة أكبر من 500 كيلوبايت. تلزم صورة أصغر.'; return; }
    me.logo = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(logo); });
  }
  $('need')?.remove(); me.teach = GRADES.flatMap(g => pick.filter(t => t.grade === g)); const keys = me.teach.map(classKey);
  for (const k in me.table) if (!keys.includes(me.table[k])) delete me.table[k];
  useClass(me.teach.find(t => classKey(t) === classKey(me)) || me.teach[0]); render(); ready(); scrollTo(0, 0);
};
// يأخذ الحصص من جدول مدرستي إن فتحه المعلم من قبل، ولا يمس تعديله اليدوي إلا عند تغيير بياناته
async function pull() {
  let d = null; try { d = JSON.parse(localStorage.madrasati || 'null'); } catch {}
  const lessons = d?.lessons || (await globalThis.chrome?.storage?.local.get('lessons'))?.lessons;
  if (d?.roster && Object.keys(d.roster).length) localStorage.roster = JSON.stringify(d.roster); // يأخذها السجل
  if (!lessons?.length || (!d && Object.keys(me.table).length)) { delete localStorage.madrasati; return; }
  const got = Books.adopt(lessons, await Books.subjects()); delete localStorage.madrasati; if (!got.teach.length) return;
  Object.assign(me, got); useClass(me.teach[0]); pick = me.teach.map(t => ({ ...t })); grades = new Set(pick.map(t => t.grade)); choose(); render(); ready(); $('say').textContent = `أخذت موادك وصفوفك من جدول مدرستي: ${me.teach.length}.`;
}
// التثبيت: أندرويد بزر، وآيفون من قائمة المشاركة
if (!matchMedia('(display-mode: standalone)').matches && !navigator.standalone && location.protocol !== 'chrome-extension:') {
  const ios = /iPhone|iPad/.test(navigator.userAgent); let ask;
  if (ios) { $('install').hidden = false; $('how').textContent = 'لتثبيت التطبيق: اضغط «مشاركة» في سفاري، ثم «إضافة إلى الشاشة الرئيسية».'; }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('how').textContent = 'ثبّت التطبيق ليظهر بين تطبيقات جوالك.'; $('install').hidden = $('add').hidden = false; });
  $('add').onclick = () => { ask?.prompt(); $('install').hidden = true; };
}
commandBar(async t => {
  if (/شواهد|شاهد (اداء|أداء)|^\s*وث[ّ]?ق/.test(t)) { sessionStorage.evidence = t; location.href = 'evidence.html'; return; }
  if (Tools.hear(t)) { sessionStorage.tool = t; location.href = 'tools.html'; return; }
  let r = Agent.intent(t);
  if (!['attend', 'register'].includes(r.do)) {
    $('say').textContent = 'لحظة…';
    try { r = await Brain.think(t, Brain.context(me, TermPlan)); } catch (e) { if (!e.code) throw e; r.why = e.message + ' '; }
  }
  if (r.do === 'register') { sessionStorage.cmd = r.text; location.href = 'register.html'; }
  else if (r.do === 'paper') location.href = 'paper.html#' + encodeURIComponent(r.text || t);
  else if (r.do === 'prep') location.href = 'week.html';
  else if (r.do === 'notice' && r.text) { $('say').innerHTML = esc(r.text) + ` <a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(r.text)}">أرسله بواتساب</a>`; Voice.play(['notice']); }
  else if (r.do === 'attend') location.href = 'register.html';
  else if (r.do === 'answer') $('say').textContent = r.say;
  else if (r.do === 'next') $('say').textContent = 'أعرف حصتك القادمة عند فتح الجدول اليومي في مدرستي.';
  else { $('say').textContent = (r.why || '') + 'ما فهمت عليك. جرّب: ورقة عمل ومعها عنوان درسك، أو اختبار سهل اختيارات، أو تحضير الأسبوع.'; Voice.play(['help']); }
});
render(); if (me.teach.length) ready(); pull();
if (location.hash === '#table') { $('table').open = true; $('table').scrollIntoView(); }
if (globalThis.Native) { $('joinbox').hidden = false; $('join').onclick = Native.school; $('install').remove(); }
