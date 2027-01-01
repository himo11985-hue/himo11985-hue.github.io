// تحضير دروس الكتاب: دروس الأسبوع تُجهّز وحدها، وأي درس آخر بضغطة أو بالصوت.
const $ = id => document.getElementById(id), num = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const today = Brain.context(me, TermPlan).today.slice(-10);
let list = Books.preps(), busy = false, book = { units: [], terms: [] }, week = [], shown = []; // shown: أرقام تحضيرات هذه المادة في list، والأول منها هو الذي يُعدّل
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
$('about').textContent = 'دروس الأسبوع محضّرة لك. للتعديل اكتب: «عدّل» ثم ما تريد تغييره.'; subjectPicker($('subject'));
$('in').placeholder = 'عدّل، أو عنوان درس آخر'; $('say').textContent = byGender('راجع تحضيرك، ثم انسخه إلى مدرستي.', 'راجعي تحضيركِ، ثم انسخيه إلى مدرستي.');
const mine = l => l.subject === me.subject && l.grade === me.grade, ready = t => Books.has(me, t, list);
function render(open) {
  shown = list.map((l, i) => i).filter(i => mine(list[i])).sort((a, b) => { const at = i => { const k = week.indexOf(list[i].from); return i === open ? -1 : k < 0 ? 99 + i : k; }; return at(a) - at(b); });
  $('tools').hidden = !shown.length;
  $('view').innerHTML = shown.map((i, n) => { const l = list[i]; return `<details data-i="${i}" ${n ? '' : 'open'}><summary>${week.includes(l.from) ? '<p class="soft">هذا الأسبوع</p>' : ''}<h2>${esc(l.title)}</h2><p class="soft">${esc(l.strategy)}</p></summary><div class="body">${l.note ? `<p class="note">${esc(l.note)}</p>` : ''}<p class="no-print"><a class="btn go" href="class.html#${encodeURIComponent(l.from || l.title)}">درّس مع الوكيل</a></p>
    <h3>الأهداف</h3><ul>${li(l.goals)}</ul><h3>التمهيد</h3><p>${esc(l.warm)}</p><h3>خطوات الدرس</h3><ol>${li(l.steps)}</ol><div class="act"><b>${esc(l.strategy)}:</b> ${esc(l.activity)}</div>
    ${l.tools.length ? `<h3>الوسائل</h3><p>${esc(l.tools.join('، '))}</p>` : ''}<h3>التقويم</h3><p>${esc(l.check)}</p><h3>الواجب</h3><p>${esc(l.homework)}</p>
    <p class="no-print"><button data-copy="${i}">انسخ التحضير لمدرستي</button> ${l.from && l.from !== week[0] && Books.flat(book).includes(l.from) ? `<button data-at="${i}">وصلت إلى هذا الدرس</button> ` : ''}<button data-del="${i}">احذف</button></p></div></details>`; }).join('');
}
function toc() {
  const B = Books.flat(book); let i = 0;
  $('terms').hidden = book.terms.length < 2; $('terms').innerHTML = book.terms.map(t => `<button data-n="${t}" aria-pressed="${t === book.n}"${t === book.n ? ' class="on"' : ''}>الفصل ${t === 1 ? 'الأول' : 'الثاني'}</button>`).join('');
  $('bookinfo').textContent = B.length ? `${num(B.length)} درساً` + (book.own ? '، بترتيبك' : '') : 'لم أجد كتاب هذه المادة. اكتب عنوان أي درس في الأسفل ويُجهّز لك.';
  $('toc').innerHTML = book.units.map(([u, ls]) => { const has = ls.some(t => week.includes(t)); return `<details${has || !u ? ' open' : ''}><summary><h3>${esc(u || 'الدروس')}</h3></summary><ul class="send">${ls.map(t => `<li${week.includes(t) ? ' class="now"' : ''}><span>${esc(t)}</span><button data-t="${i++}">${ready(t) ? '✓ افتح' : 'حضّر'}</button></li>`).join('')}</ul></details>`; }).join('');
  $('names').value = B.join('\n');
}
const save = () => { try { localStorage.lessons = JSON.stringify(list); } catch { $('say').textContent = 'ذاكرة المتصفح ممتلئة. احذف تحضيراً قديماً.'; } };
async function prepare(t, from) {
  if (busy) { $('in').value = t; return; } if (!me.subject) { location.href = 'home.html'; return; }
  const at = shown[0], edit = !from && at !== undefined && /^\s*(عدل|عدّل|عدلي|غير|غيّر|غيري|خله|خليه|زيد|زد|اختصر|بسط|بسّط)(\s|$)/.test(t);
  let done = false; busy = true; $('say').textContent = edit ? `أعدّل تحضير «${list[at].title}»…` : 'أكتب التحضير. لحظات…';
  try {
    if (from) { await Books.prepare(me, t, Brain, TermPlan); list = Books.preps(); }
    else {
      const { say, ...l } = await Brain.prep(t, Brain.context(me, TermPlan), edit ? { ...list[at], subject: undefined, grade: undefined } : null);
      Object.assign(l, { subject: me.subject, grade: me.grade, from: edit ? list[at].from : undefined }); if (edit) list[at] = l; else list = [l, ...list].slice(0, 80); save();
    }
    render(edit ? at : 0); toc(); done = true; if (!from) scrollTo(0, 0); $('say').textContent = 'جاهز. كتبه الذكاء، فراجعه قبل اعتماده.';
  } catch (x) { $('say').textContent = x.code ? x.message : 'ذاكرة المتصفح ممتلئة. احذف تحضيراً قديماً.'; }
  busy = false; return done;
}
async function open(n) {
  try { book = await Books.load(me, n); } catch { $('say').textContent = 'تعذر فتح دروس الكتاب. راجع الاتصال ثم أعد المحاولة.'; }
  week = Books.now(me, book, TermPlan, today); render(); toc();
  const todo = week.filter(t => !ready(t)).slice(0, 3); if (!todo.length) return;
  for (const t of todo) if (!await prepare(t, t)) return;
  render(); $('say').textContent = 'دروس أسبوعك جاهزة. كتبها الذكاء، فراجعها قبل اعتمادها.';
}
commandBar(t => prepare(t));
$('terms').onclick = e => { if (e.target.dataset.n && !busy) open(+e.target.dataset.n); };
$('toc').onclick = async e => {
  const { t } = e.target.dataset; if (busy) return;
  if (t === undefined) return; const name = Books.flat(book)[t];
  if (ready(name)) render(list.findIndex(l => mine(l) && (l.from === name || l.title === name))); else if (!await prepare(name, name)) return;
  scrollTo(0, 0);
};
$('savebook').onclick = () => { try { Books.set(me, Books.parse($('names').value)); } catch { $('say').textContent = 'ذاكرة المتصفح ممتلئة.'; return; } open(book.n); $('say').textContent = 'حُفظت دروسك. تظهر أيضاً في صفحة الأوراق.'; };
$('resetbook').onclick = () => { Books.set(me, []); open(); $('say').textContent = 'رجعت دروس الكتاب الجاهزة.'; };
$('print').onclick = () => print();
$('view').onclick = async e => {
  const { copy, del, at } = e.target.dataset;
  // يبدأ توزيع بقية الفصل من هذا الدرس
  if (at !== undefined) { if (busy) return; me.at = { ...me.at, [Books.key(me) + '|' + book.n]: { i: Books.flat(book).indexOf(list[at].from), d: today } }; Profile.save(me); scrollTo(0, 0); await open(book.n); return; }
  if (del !== undefined) { list.splice(+del, 1); save(); render(); toc(); return; }
  if (copy === undefined) return;
  const l = list[copy], text = [l.title, '', 'الأهداف:', ...l.goals, '', 'التمهيد: ' + l.warm, '', 'خطوات الدرس:', ...l.steps, '', 'الاستراتيجية: ' + l.strategy, 'النشاط: ' + l.activity, 'الوسائل: ' + l.tools.join('، '), '', 'التقويم: ' + l.check, 'الواجب: ' + l.homework].join('\n');
  try { await navigator.clipboard.writeText(text); $('say').textContent = 'نُسخ التحضير. الصقه في إعداد الدرس في مدرستي.'; } catch { $('say').textContent = 'المتصفح منع النسخ. اضغط داخل الصفحة ثم حاول مرة أخرى.'; }
};
render(); open(Books.termNow(TermPlan, today, me.region));
