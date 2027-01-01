const $ = id => document.getElementById(id);
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
const SUBJECTS = ['القرآن الكريم والدراسات الإسلامية', 'لغتي الخالدة', 'الرياضيات', 'العلوم', 'الدراسات الاجتماعية', 'اللغة الإنجليزية', 'اللغة الصينية', 'المهارات الرقمية', 'التربية الفنية', 'المهارات الحياتية والأسرية', 'التربية البدنية والدفاع عن النفس', 'التجويد', 'الفيزياء', 'الكيمياء', 'الأحياء', 'الكفايات اللغوية'];
const GRADES = [...['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'].map(x => x + ' الابتدائي'), ...['الأول', 'الثاني', 'الثالث'].map(x => x + ' المتوسط'), ...['الأول', 'الثاني', 'الثالث'].map(x => x + ' الثانوي')];
me.slots ||= [];
$('subjects').innerHTML = SUBJECTS.map(s => `<option value="${s}">`).join('');
$('setup').grade.innerHTML = GRADES.map(s => `<option>${s}</option>`).join('');
$('setup').grade.value = 'الأول المتوسط';
for (const k of ['gender', 'name', 'students', 'subject', 'grade', 'region', 'office', 'school']) if (me[k]) $('setup')[k].value = me[k];

const ready = () => me.subject === 'لغتي الخالدة' && me.grade === 'الأول المتوسط';
function render(editing) {
  const set = me.subject && !editing, now = new Date(), d = now.getDay() > 4 ? 0 : now.getDay();
  $('welcome').hidden = !!me.subject; $('setup').hidden = set; $('desk').hidden = $('bar').hidden = !set;
  $('next').textContent = me.subject ? 'احفظ بياناتي' : 'التالي: ربط مدرستي';
  $('hello').textContent = byGender('حيّاك الله', 'حيّاكِ الله') + (me.name ? ` ${byGender('أستاذ', 'أستاذة')} ${me.name}` : '');
  $('sub').innerHTML = `<mark>${esc(me.subject)}</mark>، ${esc(me.grade)}` + (ready() ? '' : '<br>يكتب الذكاء تحضير كل درس من عنوانه.');
  $('dayname').textContent = (now.getDay() > 4 ? 'حصصك يوم ' : 'حصصك اليوم، ') + DAYS[d];
  $('day').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(p => { const on = me.slots.includes(d + '-' + p); return `<li class="${on ? 'on' : ''}">${p}<span class="sr">${on ? 'لديك حصة' : 'فارغة'}</span></li>`; }).join('');
  $('linked').textContent = me.slots.length ? 'افتح مدرستي وقل أسماء الغائبين' : 'اربط مدرستي أولاً، أو عبّئ جدولك بالأسفل';
  $('say').textContent = byGender('قل لي وش تحتاج اليوم.', 'قولي لي وش تحتاجين اليوم.');
  $('grid').innerHTML = `<tr><th>الحصة</th>${DAYS.map(d => `<th>${d}</th>`).join('')}</tr>` + [1, 2, 3, 4, 5, 6, 7].map(p => `<tr><td>${p}</td>${DAYS.map((d, i) => `<td><button type="button" data-s="${i}-${p}" aria-label="${d} الحصة ${p}" aria-pressed="${me.slots.includes(i + '-' + p)}"></button></td>`).join('')}</tr>`).join('');
}
$('grid').onclick = e => {
  const s = e.target.dataset.s; if (!s) return;
  me.slots = me.slots.includes(s) ? me.slots.filter(x => x !== s) : [...me.slots, s];
  Profile.save(me); e.target.setAttribute('aria-pressed', me.slots.includes(s));
};
$('edit').onclick = () => render(true);
// المعلمة تدرّس طالبات غالباً، ويبقى الاختيار مفتوحاً لمعلمات الصفوف الأولية
$('setup').gender.onchange = e => { $('setup').students.value = e.target.value; };
$('setup').onsubmit = async e => {
  e.preventDefault(); const first = !me.subject;
  const d = new FormData(e.target), logo = d.get('logo');
  for (const [k, v] of d) if (k !== 'logo') me[k] = v.trim();
  if (logo?.size) {
    if (logo.size > 5e5) { $('say').textContent = 'الصورة أكبر من 500 كيلوبايت. تلزم صورة أصغر.'; return; }
    me.logo = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(logo); });
  }
  Profile.save(me); if (first) { location.href = 'link.html'; return; } render(); scrollTo(0, 0); pull(true);
};
// يأخذ الحصص من جدول مدرستي إن فتحه المعلم من قبل، ولا يمس تعديله اليدوي إلا عند تغيير بياناته
async function pull(force) {
  const lessons = (await globalThis.chrome?.storage?.local.get('lessons'))?.lessons;
  if (!lessons || !me.subject || (me.slots.length && !force)) return;
  const s = Agent.slots(lessons, me.subject, me.grade); if (!s.length) return;
  me.slots = s; Profile.save(me); render(); $('say').textContent = `أخذت حصصك من جدول مدرستي: ${s.length}.`;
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
  else if (r.do === 'attend') $('say').textContent = 'الحضور يعمل داخل مدرستي: افتح صفحة الحصة وشغّل زر المساعد.';
  else if (r.do === 'answer') $('say').textContent = r.say;
  else if (r.do === 'next') $('say').textContent = 'أعرف حصتك القادمة عند فتح الجدول اليومي في مدرستي.';
  else { $('say').textContent = (r.why || '') + 'ما فهمت عليك. جرّب: ورقة عمل عن فعل الأمر، أو اختبار سهل اختيارات، أو تحضير الأسبوع.'; Voice.play(['help']); }
});
render(); pull();
