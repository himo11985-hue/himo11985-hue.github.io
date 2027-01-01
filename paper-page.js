const $ = id => document.getElementById(id);
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const girls = me.students === 'f', student = girls ? 'الطالبة' : 'الطالب', say = t => Address.ask(t, girls);
let paper = null, req = null, key = false, used = [];
try { used = JSON.parse(localStorage.usedQuestions || '[]'); } catch {}
$('lesson').innerHTML = '<option value="">كل الدروس</option>' + Paper.LESSONS.map((l, i) => `<option value="${i}">${l.title}</option>`).join('');

subjectPicker($('subject'));
// غير لغتي أول متوسط: الدروس من كتاب الوزارة، والأسئلة يكتبها الذكاء
let UNITS = [];
async function lessons(n) {
  let book = { units: [] }; try { book = await Books.load(me, n); } catch {}
  UNITS = book.units; const week = Books.now(me, book, TermPlan, today);
  $('lesson').innerHTML = UNITS.map(([u, ls], i) => `<optgroup label="${esc(u || 'الدروس')}">${ls.length > 1 ? `<option value="u${i}">${esc(u ? 'كل دروس ' + u : 'كل الدروس')}</option>` : ''}${ls.map(t => `<option${t === week[0] ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('');
  $('term').hidden = (book.terms?.length || 0) < 2; $('term').value = book.n; $('make').textContent = 'اكتب الورقة';
  for (const id of ['kind', 'level', 'lesson', 'type', 'make']) $(id).hidden = !UNITS.length;
}
const today = Brain.context(me, TermPlan).today.slice(-10), region = me.region || 'west';
$('date').value = TermPlan.schoolDay(today, region);
const MINUTES = { final: 120, period: 45, short: 45 };
const clock = m => m === 120 ? 'ساعتان' : m === 60 ? 'ساعة' : ar(m) + ' دقيقة';
function render() {
  const p = paper, exam = p.kind === 'exam', date = $('date').value || today, now = TermPlan.term(date, region), t = p.term ? { ...now, name: p.term } : now, h = TermPlan.hijri(date);
  const ORDER = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'], grade = p.grade || me.grade || 'الأول المتوسط', dots = '................', red = x => key ? `<b class="red">${x}</b>` : '';
  const day = new Date(date + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory', { weekday: 'long' });
  $('sheet').innerHTML = `<div class="page">
    <div class="head"><div>المملكة العربية السعودية<br>وزارة التعليم<br>إدارة التعليم ${esc(me.office || dots)}<br>${/^(مدرسة|ابتدائية|متوسطة|ثانوية|مجمع|روضة)/.test(me.school || '') ? '' : 'مدرسة '}${esc(me.school || dots)}</div>
      <div><img src="${esc(me.logo || 'moe.png')}" alt="شعار وزارة التعليم"></div>
      <div>المادة: ${esc(p.subject || me.subject || 'لغتي الخالدة')}<br>الصف: ${esc(grade)}<br>${exam ? 'الزمن: ' + clock(+$('minutes').value) + '<br>' : ''}التاريخ: ${day} ${ar(h.d)}/${ar(h.m)}/${ar(h.y)}هـ</div></div>
    <div class="title">${key ? '<span class="red">نموذج إجابة</span> ' : exam ? 'أسئلة ' : ''}${esc(ar(Paper.title(p, t)))}</div>
    ${exam ? `<table class="marks"><tr><th>الدرجة رقمًا</th><th>الدرجة كتابة</th><th>اسم ${byGender('المصحح', 'المصححة')}</th><th>التوقيع</th><th>اسم ${byGender('المراجع', 'المراجعة')}</th><th>التوقيع</th></tr><tr><td>${red(ar(p.total))} / ${ar(p.total)}</td><td>${red(Paper.words(p.total))}</td><td>${esc(me.name)}</td><td></td><td></td><td></td></tr></table>` : ''}
    <div class="who"><span>اسم ${student}: ${key ? red('نموذج الإجابة') : '<i></i>'}</span><span>الصف: ${esc(grade)} (&emsp;&emsp;)</span></div>
    ${p.sections.map((s, n) => `<div class="q"><div>السؤال ${ORDER[n]}: ${say(Paper.TITLES[s.type])}:</div>${exam ? `<span class="score"><i>${red(ar(s.each * s.items.length))}</i><b>${ar(s.each * s.items.length)}</b></span>` : ''}</div>` +
      (s.type === 'essay' ? s.items.map((q, i) => `<div style="break-inside:avoid"><p>${s.items.length > 1 ? ar(i + 1) + '. ' : ''}${esc(q.q)}</p>${key ? `<p class="red">${esc(q.a)}</p>` : '<div class="line"></div><div class="line"></div>'}</div>`).join('')
        : s.type === 'tf' ? `<table><tr><th class="n">م</th><th>العبارة</th><th class="mark">العلامة</th></tr>${s.items.map((q, i) => `<tr><td class="n">${ar(i + 1)}</td><td>${esc(q.q)}</td><td class="mark">${key ? red(q.a ? '✓' : '✗') : '(&emsp;&emsp;)'}</td></tr>`).join('')}</table>`
        : `<table class="mcq">${s.items.map((q, i) => `<tbody><tr class="ask"><td class="n">${ar(i + 1)}</td><td>${esc(q.q)}</td></tr><tr><td colspan="2"><div class="opts">${q.o.map((o, k) => `<span class="${key && o === q.a ? 'red' : ''}"><i>${Paper.LETTERS[k]}</i> ${esc(o)}</span>`).join('')}</div></td></tr></tbody>`).join('')}</table>`)).join('')}
    <p class="end">انتهت الأسئلة، مع تمنياتي ${me.students === 'f' ? 'لكنّ' : 'لكم'} بالتوفيق والنجاح</p></div>`;
  $('out').hidden = $('fix').hidden = false; $('key').textContent = key ? 'ورقة ' + student : 'نموذج الإجابة';
  $('dates').textContent = `الفصل الدراسي ${t.name}، العام ${ar(t.year)}هـ` + (t.sure ? '' : '. المواعيد متوقعة حتى تعلنها الوزارة');
}
function show(p, text, spoken) {
  for (const s of p.sections) if (s.type !== 'tf') for (const q of s.items) q.q = say(q.q); // لا يفلت سؤال بصيغة المذكر لطالبات
  key = false; paper = p; $('scope').value = p.scope || 'short'; $('scope').hidden = p.kind === 'sheet'; $('minutes').value = p.minutes || MINUTES[p.scope] || 45;
  $('say').textContent = text + (me.school && me.office ? '' : ' ينقص اسم المدرسة أو الإدارة، ومكانه في الرئيسية.');
  if (spoken) Voice.play(['paper']);
  render();
  if (!$('people').hidden) people();
}
// من البنك المراجَع: يعمل بلا إنترنت
function make(r, spoken, note = '') {
  req = r; const p = Paper.build(r, used);
  if (!p.sections.length) { $('say').textContent = 'لا توجد أسئلة من هذا النوع لهذا الدرس. النوع الآخر قد يفيد.'; return; }
  const ids = p.sections.flatMap(s => s.items.map(q => q.id));
  used = [...used.filter(i => !ids.includes(i)), ...ids].slice(-Math.floor(Paper.BANK.length * 0.7));
  try { localStorage.usedQuestions = JSON.stringify(used); } catch {}
  $('kind').value = p.kind; $('level').value = p.level; $('lesson').value = r.lessons.length === 1 ? r.lessons[0] : ''; $('type').value = r.types.length === 1 ? r.types[0] : '';
  Object.assign(p, { subject: 'لغتي الخالدة', grade: 'الأول المتوسط' }, Paper.scope(r.text || '', r.lessons.length, TermPlan.nearFinal($('date').value, region)));
  show(p, note + `${p.kind === 'sheet' ? 'ورقة العمل جاهزة' : 'الاختبار جاهز'}: ${ids.length} سؤالاً من بنك يغطي خمسة دروس من الوحدة الأولى.` + (p.short ? ' هذا كل الموجود لطلبك.' : '') + byGender(' راجعها قبل الطباعة.', ' راجعيها قبل الطباعة.'), spoken);
}
const fromForm = () => ({ kind: $('kind').value, level: +$('level').value, lessons: $('lesson').value === '' ? [] : [+$('lesson').value], types: $('type').value ? [$('type').value] : [], count: null });
let busy = false, last = '';
async function ask(t, fresh, lib) {
  if (busy) return; busy = true; last = t; $('say').textContent = 'أكتب الأسئلة الآن. الاختبار الطويل قد يأخذ دقيقة.'; $('sheet').classList.add('wait');
  try {
    // الورقة الحالية تُرسل مع الطلب ليعدّل عليها: «خله أصعب»، «غيّر السؤال الثالث»
    const p = await Brain.paper(t, Brain.context(me, TermPlan), fresh ? null : paper, lib);
    req = null; p.round = Paper.scope(t, 0).round; p.term = lib ? ['', 'الأول', 'الثاني'][$('term').value] : fresh ? undefined : paper?.term;
    show(p, p.say + (p.dropped ? ` حذفت ${ar(p.dropped)} فقرة لم تكن سليمة.` : '') + byGender(' كتبها الذكاء، فراجعها قبل الطباعة.', ' كتبها الذكاء، فراجعيها قبل الطباعة.'), true);
  } catch (e) {
    if (!e.code) throw e;
    const r = Paper.parse(t), ours = isOurs();
    if (ours && (r.kind || r.lessons.length)) make({ ...r, text: t, kind: r.kind || 'sheet' }, true, e.code === 'none' ? '' : e.message + ' ');
    else { $('say').textContent = e.message; if (e.code === 'none') Voice.play(['lesson']); }
  } finally { busy = false; $('sheet').classList.remove('wait'); }
}
const pickText = id => $(id).selectedOptions[0].textContent;
const wanted = () => {
  const u = UNITS[/^u\d+$/.test($('lesson').value) ? +$('lesson').value.slice(1) : -1], about = u ? `${u[0] ? `«${u[0]}» و` : ''}دروسه: ${u[1].join('، ').slice(0, 1200)}` : `درس «${pickText('lesson')}»`;
  return `${$('kind').value === 'sheet' ? 'ورقة عمل' : 'اختبار قصير'} عن ${about}، المستوى ${pickText('level')}` + ($('type').value ? `، الأسئلة ${pickText('type')} فقط` : '');
};
$('make').onclick = () => isOurs() ? make(fromForm()) : ask(wanted(), true, 1);
$('again').onclick = () => req ? make(req) : ask(last + '\nاكتب أسئلة مختلفة عن الورقة الحالية.');
$('date').onchange = $('minutes').onchange = render;
$('scope').onchange = e => { paper.scope = e.target.value; $('minutes').value = MINUTES[paper.scope]; render(); };
$('print').onclick = () => print();
$('key').onclick = () => { key = !key; render(); };
// المعلم يضغط إرسال بنفسه داخل واتساب
$('wa').onclick = () => open('https://wa.me/?text=' + encodeURIComponent(Paper.toText(paper, say)), '_blank', 'noopener');
function people() {
  const { ok, bad } = Paper.contacts($('nums').value), text = encodeURIComponent(Paper.toText(paper, say));
  $('send').innerHTML = ok.map(p => `<li><span>${esc(p.name)}</span><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${p.phone}?text=${text}">أرسل</a></li>`).join('');
  if (bad.length) $('say').textContent = 'أرقام لم أفهمها: ' + bad.join('، ');
}
$('each').onclick = () => { $('people').hidden = !$('people').hidden; try { $('nums').value ||= localStorage.contacts || ''; } catch {} people(); };
$('savenums').onclick = () => { $('say').textContent = 'حُفظت الأرقام على هذا الجهاز.'; try { localStorage.contacts = $('nums').value; } catch { $('say').textContent = 'تعذر الحفظ على هذا الجهاز.'; } people(); };
// بعد الضغط يتغير الزر ليعرف المعلم أين وصل
$('send').onclick = e => { if (e.target.matches('a')) e.target.textContent = 'فُتح'; };
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(Paper.toText(paper, say).replace(/\*/g, '')); $('say').textContent = 'نُسخت الأسئلة. الصقها في خانة وصف الواجب في مدرستي.'; }
  catch { $('say').textContent = 'المتصفح منع النسخ. يلزم الضغط داخل الصفحة ثم تكرار النسخ.'; }
};
commandBar(t => ask(t));
let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch {}
const fast = h === 'sheet' || h === 'exam'; if (fast) $('kind').value = h; else if (h) ask(h, true);
// من بطاقة الرئيسية: تُكتب ورقة درس الأسبوع فوراً
$('term').onchange = () => lessons(+$('term').value);
if (!isOurs()) lessons(Books.termNow(TermPlan, today, region)).then(() => { if (fast && UNITS.length) $('make').click(); }); else if (fast) $('make').click();
