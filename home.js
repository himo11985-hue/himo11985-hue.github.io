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

// بطاقة لكل مادة وصف، ثم يحضّر الوكيل دروس الأسبوع كلها وحده ويعرض ما أنجزه
let run = 0;
async function ready() {
  globalThis.ring?.();
  const me1 = ++run, n = Books.termNow(TermPlan, today, me.region), next = TermPlan.days(today, me.region, n)[0] > today;
  $('soon').textContent = next ? 'دروس بداية الفصل ' + (n === 1 ? 'الأول' : 'الثاني') : 'دروس هذا الأسبوع';
  const rows = await Promise.all(me.teach.map(async t => { const c = { ...me, ...t }; try { return [c, Books.now(c, await Books.load(c, n), TermPlan, today)]; } catch { return [c, []]; } }));
  if (me1 !== run) return;
  const go = (i, u, n) => `<a class="btn" data-i="${i}" href="${u}">${n}</a>`;
  const done = ([c, t]) => Books.has(c, t), all = Books.queue(rows);
  const cards = () => { $('classes').innerHTML = rows.map(([c, week], i) => `<article><h3>${esc(c.subject)}، ${esc(c.grade)}</h3>${week.length ? `<ul class="week">${week.map(t => { const p = Books.preps().find(l => l.subject === c.subject && l.grade === c.grade && l.from === t); return `<li>${p ? '<b>جاهز</b>' : '<i>ينتظر</i>'} ${esc(t)}${p?.note ? `<br><span class="soft">${esc(p.note)}</span>` : ''}</li>`; }).join('')}</ul>` : '<p>اكتب عنوان الدرس ويُجهّز لك</p>'}<div class="tabs">${week[0] && done([c, week[0]]) ? `<a class="btn go wide" data-i="${i}" href="class.html#${encodeURIComponent(week[0])}">درّس مع الوكيل</a>` : ''}${go(i, 'lesson.html', 'التحضير')}${go(i, 'paper.html#sheet', 'ورقة عمل')}${go(i, 'paper.html#exam', 'اختبار')}${go(i, 'register.html', 'السجل')}</div></article>`).join(''); };
  const tell = stop => {
    const k = all.filter(done).length, end = k === all.length; $('agent').hidden = !all.length; $('bar1').max = all.length; $('bar1').value = k; $('bar1').hidden = end;
    $('did').textContent = end ? (k === 1 ? 'حضّرت لك درسك' : `حضّرت لك كل دروسك: ${k}`) : `حضّرت ${k} من ${all.length}`;
    $('left').textContent = end ? byGender('راجعها واعتمدها، أو قل لي ما تغيّره.', 'راجعيها واعتمديها، أو قولي لي ما تغيّرينه.') : stop ? 'توقفت مؤقتاً: ' + stop + ' أكمل الباقي عند فتح التطبيق.' : 'أكمل الباقي الآن، ولا يلزمك الانتظار.';
  };
  cards(); tell();
  const line = all.filter(x => !done(x)).slice(0, 20); let stop = ''; // حد الجهاز اليومي 60 طلباً، فيبقى للمعلم أكثره
  await Promise.all([1, 2].map(async () => { for (let x; me1 === run && (x = line.shift());) try { await Books.prepare(x[0], x[1], Brain, TermPlan); if (me1 === run) { cards(); tell(); } } catch (e) { line.length = 0; stop = e.code ? e.message : 'ذاكرة الجوال ممتلئة.'; } }));
  if (me1 === run && all.some(x => !done(x))) tell(stop || 'اكتفيت بعشرين درساً اليوم.');
}
$('classes').onclick = e => { const t = me.teach[e.target.dataset.i]; if (t) useClass(t); };

function render(editing) {
  const set = me.teach.length && !editing, now = new Date(), d = now.getDay() > 4 ? 0 : now.getDay();
  $('welcome').hidden = !!me.teach.length; $('setup').hidden = set; $('desk').hidden = $('bar').hidden = !set;
  $('next').textContent = me.teach.length ? 'احفظ بياناتي' : 'جهّز كل شيء';
  $('hello').textContent = byGender('حيّاك الله', 'حيّاكِ الله') + (me.name ? ` ${byGender('أستاذ', 'أستاذة')} ${me.name}` : '');
  $('sub').textContent = me.teach.length > 1 ? `موادك وصفوفك ${me.teach.length}` : me.teach.length ? `${me.subject}، ${me.grade}` : '';
  $('dayname').textContent = (now.getDay() > 4 ? 'حصصك يوم ' : 'حصصك اليوم، ') + DAYS[d];
  $('day').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(p => { const on = me.table[d + '-' + p]; return `<li class="${on ? 'on' : ''}">${p}${on ? `<small>${esc(shortClass(on))}</small>` : '<span class="sr">فارغة</span>'}</li>`; }).join('');
  $('say').textContent = byGender('قل لي وش تحتاج اليوم.', 'قولي لي وش تحتاجين اليوم.');
  $('grid').innerHTML = `<tr><th>الحصة</th>${DAYS.map(d => `<th>${d}</th>`).join('')}</tr>` + [1, 2, 3, 4, 5, 6, 7].map(p => `<tr><td>${p}</td>${DAYS.map((d, i) => `<td><button type="button" data-s="${i}-${p}" aria-label="${d} الحصة ${p}" aria-pressed="${!!me.table[i + '-' + p]}">${me.table[i + '-' + p] ? esc(shortClass(me.table[i + '-' + p])) : ''}</button></td>`).join('')}</tr>`).join('');
}
$('grid').onclick = e => {
  const s = e.target.dataset.s; if (!s) return;
const at = me.teach.findIndex(t => classKey(t) === me.table[s]) + 1; // فارغة، ثم كل صف بدوره
  if (me.teach[at]) me.table[s] = classKey(me.teach[at]); else delete me.table[s];
  mySlots(); Profile.save(me); globalThis.ring?.(); e.target.textContent = me.table[s] ? shortClass(me.table[s]) : ''; e.target.setAttribute('aria-pressed', !!me.table[s]);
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
  if (!lessons?.length || (!d && Object.keys(me.table).length)) {
    delete localStorage.madrasati; const n = Object.values(d?.roster || {}).flat().length;
    if (d) $('say').textContent = (n ? `وصل ${n} اسماً من مدرستي. ` : '') + 'جدولك الأسبوعي في مدرستي فارغ الآن، وهذا يحدث في الإجازة. ' + (Object.keys(me.table).length ? 'أبقيت جدولك المحفوظ.' : 'عبّئ جدول حصصك هنا، أو اربط مرة أخرى أول يوم دراسي.'); // الإجازة لا تمسح شيئاً
    return;
  }
  const got = Books.adopt(lessons, await Books.subjects()); delete localStorage.madrasati; if (!got.teach.length) return;
  Object.assign(me, got); useClass(me.teach[0]); pick = me.teach.map(t => ({ ...t })); grades = new Set(pick.map(t => t.grade)); choose(); render(); ready(); const k = Object.values(d?.roster || {}).flat().length;
  $('say').textContent = `وصل جدولك من مدرستي: ${me.teach.length} من المواد والصفوف` + (k ? `، و${k} اسماً في السجل.` : d ? '. لم تصل أسماء الطلاب: افتح السجل واضغط «اجلب الأسماء من مدرستي».' : '.');
}
// التثبيت: أندرويد بزر، وآيفون من قائمة المشاركة
if (!globalThis.Native && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone && location.protocol !== 'chrome-extension:') {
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
// الوكيل يلاحظ: الغائبون المحفوظون في مدرستي يدخلون السجل، ومن تكرر غيابه أو واجبه الناقص تُجهّز رسالة ولي أمره
function notice() {
  let db; try { db = JSON.parse(localStorage.register); } catch {} if (!db?.classes) return;
  try { const q = JSON.parse(localStorage.absent || '[]'); if (q.length) { q.forEach(m => Live.absent(db, me.table, m, Register.put)); localStorage.register = JSON.stringify(db); delete localStorage.absent; } } catch {}
  const all = Object.entries(db.classes).map(([c, r]) => [c, Tools.follow(r.log || {}, r.names || []).length]).filter(x => x[1]);
  $('notice').hidden = !all.length; $('notice').innerHTML = all.map(([c, n]) => `<p>${n === 1 ? byStudent('طالب يحتاج', 'طالبة تحتاج') : n === 2 ? byStudent('طالبان يحتاجان', 'طالبتان تحتاجان') : n + (n < 11 ? byStudent(' طلاب يحتاجون', ' طالبات يحتجن') : byStudent(' طالباً يحتاجون', ' طالبة يحتجن'))} متابعة في ${esc(c)}. <button type="button" data-c="${esc(c)}">رسائل أولياء الأمور جاهزة</button></p>`).join('');
}
const byStudent = (m, f) => me.students === 'f' ? f : m;
$('notice').onclick = e => { const c = e.target.dataset.c; if (!c) return; const db = JSON.parse(localStorage.register); db.last = c; localStorage.register = JSON.stringify(db); sessionStorage.tool = 'من يحتاج متابعة'; location.href = 'tools.html'; };
render(); if (me.teach.length) ready(); pull(); notice();
if (location.hash === '#table') { $('table').open = true; $('table').scrollIntoView(); }
if (globalThis.Native) {
  $('joinbox').hidden = false; $('join').onclick = Native.school; $('begin').onclick = Native.start; $('lesson').hidden = false;
  document.querySelector('.jobs a[href="register.html"]').onclick = e => { e.preventDefault(); Native.start(); }; // في التطبيق يُرصد الحضور في مدرستي نفسها
  // تنبيه عند بداية كل حصة
  globalThis.ring = () => {
    let known = {}; try { known = Bell.merge(JSON.parse(localStorage.bell || '{}'), JSON.parse(localStorage.bellnew || '[]')); localStorage.bell = JSON.stringify(known); } catch {}
    const slots = Object.keys(me.table).length, l = Bell.list(me.table, known, new Date(), me.region || 'west', TermPlan); Native.bells(l);
    $('first').hidden = !slots || !!l.length; $('nextbell').textContent = !slots ? 'اربط مدرستي أو عبّئ جدول حصصك ليصلك تنبيه عند كل حصة.' : l.length ? 'يصلك تنبيه عند بداية كل حصة. القادم: ' + new Date(l[0].at).toLocaleString('ar-SA-u-ca-gregory', { weekday: 'long', hour: 'numeric', minute: '2-digit' }) + '.' : 'لأنبّهك عند بداية كل حصة:';
  };
  $('at1').onchange = e => { const [h, m] = e.target.value.split(':').map(Number); if (h >= 0) { localStorage.bell = JSON.stringify(Bell.merge({}, [{ n: 1, from: h * 60 + m }])); ring(); } };
  ring();
  if (/[?&]go=class/.test(location.search)) { history.replaceState(null, '', 'home.html'); Native.start(); }
}
