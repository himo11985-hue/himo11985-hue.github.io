// التحضير الجاهز للغتي أول متوسط وحدها. بقية المواد يكتب الذكاء تحضيرها من عنوان الدرس
// وبلا جدول حصص لا يُعرض أسبوع مثال على أنه أسبوع المعلم
if (me.subject && !(me.subject === 'لغتي الخالدة' && me.grade === 'الأول المتوسط' && me.slots?.length)) location.replace('lesson.html');
const $ = id => document.getElementById(id);
subjectPicker($('subject'));
const { BOOK, DAYS, PERIODS, start, command } = Week;
const LESSONS = [...Week.LESSONS, ...TermPlan.LESSONS.map(Prep.lesson)].map(l => Address.lesson(l, me.students === 'f', me.gender === 'f')), FIRST = Week.LESSONS.length;
let state, tab = 1, region = me.region || '', week = null;
const date = (s, cal) => new Intl.DateTimeFormat('ar-SA-u-ca-' + cal + '-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(s));
// بلا جدول محفوظ: مثال بخمس حصص
const perDay = me.slots?.length ? [0, 1, 2, 3, 4].map(d => me.slots.filter(s => +s[0] === d).length) : [2, 0, 0, 3, 0];

// يجهز أسبوع اليوم وحده من خطة الفصل والجدول المحفوظ
function prepare() {
  week = region ? TermPlan.weekOf(TermPlan.plan(region, perDay), new Date().toLocaleDateString('en-CA')) : null;
  const periods = [0, 1, 2, 3, 4].map(d => (me.slots?.length ? me.slots : ['0-2', '0-5', '3-4', '3-5', '3-7']).filter(s => +s[0] === d).map(s => +s.slice(2)).sort((a, b) => a - b));
  state = start(week?.sessions.map(s => [DAYS[s.day], periods[s.day][s.nth], s.lessons.length ? FIRST + TermPlan.LESSONS.indexOf(s.lessons[0]) : null]));
  $('when').textContent = week ? 'أسبوع ' + date(week.from, 'islamic-umalqura') + '، ' + date(week.from, 'gregory') + '. جُهّز وحده من خطة الفصل وجدولك.' : 'أسبوع مثال. يلزم اختيار المنطقة من «خطة الفصل» ليُجهّز أسبوعك الحالي.';
}
function termView() {
  const cals = TermPlan.CALENDARS;
  const pick = `<label for="region">منطقتك التعليمية</label><select id="region"><option value="">اختر</option>${Object.keys(cals).map(k => `<option value="${k}" ${k === region ? 'selected' : ''}>${cals[k].name}</option>`).join('')}</select>`;
  if (!cals[region]) return pick;
  const p = TermPlan.plan(region, perDay);
  return pick + `<p class="soft">الفصل الثاني 1448، ${p.sessions} حصة. الإجازات مستبعدة، ومواعيد العيدين قد يعدلها إعلان الوزارة.</p>
    <table><tr><th>الأسبوع</th><th>الدروس</th></tr>${p.weeks.map((w, i) => `<tr class="${w.off.length ? 'rest' : ''}"><td>${date(w.from, 'islamic-umalqura')}<br><span class="soft">${date(w.from, 'gregory')}</span></td><td>${w.lessons.map(x => `<a href="${TermPlan.BOOK2}#page=${x.lesson.page}" target="_blank" rel="noopener">${x.lesson.title}</a>${x.n > 1 ? ` <span class="soft">(${x.n === 2 ? 'حصتان' : x.n + ' حصص'})</span>` : ''}`).join('<br>')}${w.off.length ? `<p><b>${w.off.join('، ')}</b></p>` : ''}</td></tr>`).join('')}</table>`;
}
const li = a => a.map(x => `<li>${x}</li>`).join('');

function render() {
  const open = new Set([...document.querySelectorAll('details[open]')].map(d => d.dataset.i));
  for (const n of [1, 2, 3]) { $('t' + n).className = n === tab ? 'on' : ''; $('t' + n).setAttribute('aria-pressed', n === tab); }
  $('view').innerHTML = tab === 3 ? termView() : tab === 2
    ? `<table><tr><th>اليوم</th><th>الدرس</th><th>الواجب</th></tr>${state.slots.map(s => {
        const l = LESSONS[s.lesson];
        return `<tr><td>${s.day}<br><span class="soft">${PERIODS[s.period - 1]}</span></td><td>${l ? l.title : 'مراجعة وتثبيت'}</td><td>${l && s.hw ? l.hw : 'لا يوجد'}</td></tr>`;
      }).join('')}</table>`
    : state.slots.map((s, i) => {
        const l = LESSONS[s.lesson], head = `<p class="soft">${s.day}، الحصة ${PERIODS[s.period - 1]}</p>`;
        if (!l) return `<details data-i="${i}"><summary>${head}<h2>مراجعة وتثبيت</h2></summary><div class="body"><p>أُجّل الدرس. الحصة لمراجعة ما سبق.</p></div></details>`;
        return `<details data-i="${i}" ${open.has(String(i)) ? 'open' : ''}><summary>${head}<h2>${l.title}</h2><p class="soft">${l.modes[s.mode][0]}</p></summary>
          <div class="body"><p><a href="${l.auto ? TermPlan.BOOK2 : BOOK}#page=${l.page}" target="_blank" rel="noopener">افتح كتاب الوزارة، صفحة ${l.page}</a></p><h3>الأهداف</h3><ul>${li(l.goals)}</ul><h3>التمهيد</h3><p>${l.warm}</p><h3>خطوات الدرس</h3><ol>${li(l.steps)}</ol>
          <div class="act"><b>${l.modes[s.mode][0]}:</b> ${l.modes[s.mode][1]}</div>
          <h3>التقويم</h3><p>${l.check}</p><h3>الواجب</h3><p>${s.hw ? l.hw : 'لا يوجد'}</p><p class="no-print"><button data-copy="${i}">انسخ التحضير لمدرستي</button>${l.auto ? '' : ` <a class="btn" href="paper.html#${encodeURIComponent('ورقة عمل عن ' + l.title)}">ورقة عمل لهذا الدرس</a>`}</p></div></details>`;
      }).join('');
  if (tab === 3) $('region').onchange = e => { region = e.target.value; me.region = region; Profile.save(me); prepare(); render(); };
}
function run(text) {
  if (!text.trim()) return;
  const r = command(state, text), changed = r.state !== state; state = r.state;
  // shortcut: الاعتماد على الشاشة فقط، يُستبدل بالإدخال في مدرستي بعد معرفة نموذج الدرس
  $('say').textContent = r.say + (state.approved ? ' (اعتُمد هنا في التطبيق، ولم يُرسل إلى مدرستي)' : '');
  Voice.play([!changed ? 'more' : state.approved ? 'approved' : 'edited']); render();
}
commandBar(run);
for (const n of [1, 2, 3]) $('t' + n).onclick = () => { tab = n; render(); };
$('print').onclick = () => print();
$('view').addEventListener('click', async e => {
  const i = e.target.dataset.copy; if (i === undefined) return;
  const s = state.slots[i], l = LESSONS[s.lesson], m = l.modes[s.mode];
  const text = ['الأهداف:', ...l.goals, '', 'التمهيد: ' + l.warm, '', 'خطوات الدرس:', ...l.steps, '', 'الاستراتيجية: ' + m[0], 'النشاط: ' + m[1], '', 'التقويم: ' + l.check, 'الواجب: ' + (s.hw ? l.hw : 'لا يوجد')].join('\n');
  try { await navigator.clipboard.writeText(text); $('say').textContent = 'نُسخ التحضير. الصقه في إعداد الدرس في مدرستي.'; } catch { $('say').textContent = 'المتصفح منع النسخ. يلزم الضغط داخل الصفحة ثم تكرار النسخ.'; }
});
prepare(); render();
