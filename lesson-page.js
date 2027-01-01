// تحضير أي درس من عنوانه. آخر عشرين درساً تبقى على الجهاز.
const $ = id => document.getElementById(id);
let list = []; try { list = JSON.parse(localStorage.lessons || '[]'); } catch {}
let busy = false;
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
$('about').textContent = me.subject ? `${me.subject}، ${me.grade}. للتعديل اكتب: «عدّل» ثم ما تريد تغييره.` : 'اكتب مادتك وصفك في صفحة اليوم أولاً.';
$('in').placeholder = 'عنوان الدرس، مثل: الخلية';
$('say').textContent = byGender('اكتب عنوان الدرس أو قله.', 'اكتبي عنوان الدرس أو قوليه.');
function render() {
  $('tools').hidden = !list.length;
  $('view').innerHTML = list.map((l, i) => `<details data-i="${i}" ${i ? '' : 'open'}><summary><p class="soft">${esc(l.subject)}، ${esc(l.grade)}</p><h2>${esc(l.title)}</h2><p class="soft">${esc(l.strategy)}</p></summary><div class="body">
    <h3>الأهداف</h3><ul>${li(l.goals)}</ul><h3>التمهيد</h3><p>${esc(l.warm)}</p><h3>خطوات الدرس</h3><ol>${li(l.steps)}</ol><div class="act"><b>${esc(l.strategy)}:</b> ${esc(l.activity)}</div>
    ${l.tools.length ? `<h3>الوسائل</h3><p>${esc(l.tools.join('، '))}</p>` : ''}<h3>التقويم</h3><p>${esc(l.check)}</p><h3>الواجب</h3><p>${esc(l.homework)}</p>
    <p class="no-print"><button data-copy="${i}">انسخ التحضير لمدرستي</button> <button data-del="${i}">احذف</button></p></div></details>`).join('');
}
const save = () => { try { localStorage.lessons = JSON.stringify(list); } catch { $('say').textContent = 'ذاكرة المتصفح ممتلئة. احذف تحضيراً قديماً.'; } };
commandBar(async t => {
  if (busy) return; if (!me.subject) { location.href = 'home.html'; return; }
  const edit = /^\s*(عدل|عدّل|عدلي|غير|غيّر|غيري|خله|خليه|زيد|زد|اختصر|بسط|بسّط)(\s|$)/.test(t) && list[0];
  busy = true; $('say').textContent = edit ? 'أعدّل التحضير الأول…' : 'أكتب التحضير. قد يأخذ نحو نصف دقيقة…';
  try {
    const { say, ...l } = await Brain.prep(t, Brain.context(me, TermPlan), edit ? { ...list[0], subject: undefined, grade: undefined } : null);
    Object.assign(l, { subject: me.subject, grade: me.grade }); list = edit ? [l, ...list.slice(1)] : [l, ...list].slice(0, 20);
    render(); save(); scrollTo(0, 0); $('say').textContent = (say || 'جاهز.') + ' كتبه الذكاء، فراجعه قبل اعتماده.';
  } catch (x) { $('say').textContent = x.message; }
  busy = false;
});
$('print').onclick = () => print();
$('view').onclick = async e => {
  const { copy, del } = e.target.dataset;
  if (del !== undefined) { list.splice(+del, 1); render(); save(); return; }
  if (copy === undefined) return;
  const l = list[copy], text = [l.title, '', 'الأهداف:', ...l.goals, '', 'التمهيد: ' + l.warm, '', 'خطوات الدرس:', ...l.steps, '', 'الاستراتيجية: ' + l.strategy, 'النشاط: ' + l.activity, 'الوسائل: ' + l.tools.join('، '), '', 'التقويم: ' + l.check, 'الواجب: ' + l.homework].join('\n');
  try { await navigator.clipboard.writeText(text); $('say').textContent = 'نُسخ التحضير. الصقه في إعداد الدرس في مدرستي.'; } catch { $('say').textContent = 'المتصفح منع النسخ. اضغط داخل الصفحة ثم حاول مرة أخرى.'; }
};
render();
