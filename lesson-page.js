// تحضير أي درس من عنوانه. آخر عشرين درساً تبقى على الجهاز.
const $ = id => document.getElementById(id);
let list = []; try { list = JSON.parse(localStorage.lessons || '[]'); } catch {}
let busy = false;
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
$('about').textContent = 'لأي مادة وصف. للتعديل اكتب: «عدّل» ثم ما تريد تغييره.'; subjectPicker($('subject'));
$('in').placeholder = 'عنوان الدرس';
$('say').textContent = byGender('اكتب عنوان الدرس أو قله.', 'اكتبي عنوان الدرس أو قوليه.');
function render() {
  $('tools').hidden = !list.length;
  $('view').innerHTML = list.map((l, i) => `<details data-i="${i}" ${i ? '' : 'open'}><summary><p class="soft">${esc(l.subject)}، ${esc(l.grade)}</p><h2>${esc(l.title)}</h2><p class="soft">${esc(l.strategy)}</p></summary><div class="body">
    <h3>الأهداف</h3><ul>${li(l.goals)}</ul><h3>التمهيد</h3><p>${esc(l.warm)}</p><h3>خطوات الدرس</h3><ol>${li(l.steps)}</ol><div class="act"><b>${esc(l.strategy)}:</b> ${esc(l.activity)}</div>
    ${l.tools.length ? `<h3>الوسائل</h3><p>${esc(l.tools.join('، '))}</p>` : ''}<h3>التقويم</h3><p>${esc(l.check)}</p><h3>الواجب</h3><p>${esc(l.homework)}</p>
    <p class="no-print"><button data-copy="${i}">انسخ التحضير لمدرستي</button> <button data-del="${i}">احذف</button></p></div></details>`).join('');
}
const num = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const ready = t => list.some(l => l.subject === me.subject && l.grade === me.grade && (l.from === t || l.title === t));
const next = () => Books.get(me).filter(t => !ready(t)).slice(0, Math.min(Math.max(me.slots?.length || 3, 2), 5));
function toc(editing) {
  const B = Books.get(me), n = next().length, done = B.filter(ready).length;
  $('bookinfo').textContent = B.length ? `عدد الدروس ${num(B.length)}` + (done ? `، والمحضّر منها ${num(done)}` : '') : 'صوّر فهرس كتابك مرة واحدة، وتظهر دروسك هنا وفي الأوراق';
  $('toc').innerHTML = (n && B.length ? `<p><button class="go wide" data-week>حضّر الدروس التالية (${num(n)})</button></p>` : '') + `<ul class="send">${B.map((t, i) => `<li><span>${esc(t)}</span><button data-t="${i}">${ready(t) ? '✓ محضّر' : 'حضّر'}</button></li>`).join('')}</ul>`;
  $('bookedit').hidden = B.length > 0 && !editing; $('editbook').hidden = !$('bookedit').hidden; if (!$('bookedit').hidden) $('names').value = B.join('\n');
}
const save = () => { try { localStorage.lessons = JSON.stringify(list); } catch { $('say').textContent = 'ذاكرة المتصفح ممتلئة. احذف تحضيراً قديماً.'; } };
async function prepare(t, from) {
  if (busy) { $('in').value = t; return; } if (!me.subject) { $('say').textContent = 'اكتب المادة أولاً.'; $('subj').focus(); return; }
  const edit = !from && /^\s*(عدل|عدّل|عدلي|غير|غيّر|غيري|خله|خليه|زيد|زد|اختصر|بسط|بسّط)(\s|$)/.test(t) && list[0];
  let done = false; busy = true; $('say').textContent = edit ? 'أعدّل التحضير الأول…' : 'أكتب التحضير. لحظات…';
  try {
    const { say, ...l } = await Brain.prep(t, Brain.context(me, TermPlan), edit ? { ...list[0], subject: undefined, grade: undefined } : null);
    Object.assign(l, edit ? { subject: list[0].subject, grade: list[0].grade, from: list[0].from } : { subject: me.subject, grade: me.grade, from }); list = edit ? [l, ...list.slice(1)] : [l, ...list].slice(0, 60);
    render(); save(); toc(); done = true; if (!from) scrollTo(0, 0); $('say').textContent = (say || 'جاهز.') + ' كتبه الذكاء، فراجعه قبل اعتماده.';
  } catch (x) { $('say').textContent = x.message; }
  busy = false; return done;
}
commandBar(t => prepare(t));
$('toc').onclick = async e => {
  const { t, week } = e.target.dataset; if (busy) return;
  if (t !== undefined) { const name = Books.get(me)[t]; if (await prepare(name, name)) $('view').scrollIntoView(); }
  if (week === undefined) return;
  const all = next(); let n = 0;
  for (const name of all) { e.target.disabled = true; if (!await prepare(name, name)) return; $('say').textContent = `جهّزت ${num(++n)} من ${num(all.length)}…`; }
  $('say').textContent = 'جهّزت الدروس التالية. كتبها الذكاء، فراجعها قبل اعتمادها.'; $('view').scrollIntoView();
};
$('editbook').onclick = () => toc(true);
$('savebook').onclick = () => {
  if (!me.subject) { $('say').textContent = 'اكتب المادة أولاً.'; $('subj').focus(); return; }
  const l = Books.parse($('names').value); try { Books.set(me, l); } catch { $('say').textContent = 'ذاكرة المتصفح ممتلئة.'; return; }
  toc(); $('say').textContent = l.length ? 'حُفظت دروس كتابك. تظهر أيضاً في صفحة الأوراق.' : 'القائمة فارغة.';
};
$('photo').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || busy) return; busy = true; $('say').textContent = 'أقرأ الفهرس…';
  try {
    let pic; try { pic = await shrink(f, 1800, .7); if (pic.length > 9e5) pic = await shrink(f, 1300, .6); } catch { $('say').textContent = 'تعذر فتح الصورة. جرّب صورة أخرى.'; return; }
    const got = Books.parse((await Brain.index(pic, Brain.context(me, TermPlan))).join('\n'));
    if (!got.length) { $('say').textContent = 'لم أجد فهرساً في الصورة. صوّر الصفحة كاملة بإضاءة واضحة.'; return; }
    $('names').value = Books.parse($('names').value + '\n' + got.join('\n')).join('\n'); $('say').textContent = `قرأت ${num(got.length)} درساً. راجعها، ثم اضغط «احفظ الدروس».`;
  } catch (x) { if (!x.code) throw x; $('say').textContent = x.message; } finally { busy = false; }
};
$('print').onclick = () => print();
$('view').onclick = async e => {
  const { copy, del } = e.target.dataset;
  if (del !== undefined) { list.splice(+del, 1); render(); save(); toc(); return; }
  if (copy === undefined) return;
  const l = list[copy], text = [l.title, '', 'الأهداف:', ...l.goals, '', 'التمهيد: ' + l.warm, '', 'خطوات الدرس:', ...l.steps, '', 'الاستراتيجية: ' + l.strategy, 'النشاط: ' + l.activity, 'الوسائل: ' + l.tools.join('، '), '', 'التقويم: ' + l.check, 'الواجب: ' + l.homework].join('\n');
  try { await navigator.clipboard.writeText(text); $('say').textContent = 'نُسخ التحضير. الصقه في إعداد الدرس في مدرستي.'; } catch { $('say').textContent = 'المتصفح منع النسخ. اضغط داخل الصفحة ثم حاول مرة أخرى.'; }
};
render(); toc(); $('book').open = !list.length || Books.get(me).length > 0;
