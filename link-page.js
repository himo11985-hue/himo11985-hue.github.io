// ربط مدرستي: الدخول في صفحة الوزارة نفسها، وزر محفوظ في المتصفح يشغّل المساعد داخلها.
const $ = id => document.getElementById(id), BASE = location.href.replace(/[^/]*$/, '');
const note = t => { $('toast').textContent = t; clearTimeout(note.t); note.t = setTimeout(() => { $('toast').textContent = ''; }, 6000); };
const put = async (t, ok) => { try { await navigator.clipboard.writeText(t); note(ok); return true; } catch { note('المتصفح منع النسخ. اضغط الزر مرة أخرى.'); return false; } };

const GUIDE = {
  android: ['من قائمة كروم ⋮ اضغط النجمة ☆ لحفظ هذه الصفحة.', 'افتح ⋮ ثم «الإشارات المرجعية»، واختر «تعديل» للإشارة التي حفظتها.', 'غيّر الاسم إلى: مساعد. وامسح الرابط، والصق مكانه ما نسخته، ثم احفظ.', 'داخل مدرستي: اكتب «مساعد» في شريط العنوان، واختر السطر الذي بجانبه نجمة.'],
  ios: ['في سفاري اضغط «مشاركة»، ثم «إضافة إشارة مرجعية»، وسمّها: مساعد.', 'افتح الإشارات المرجعية، واضغط «تعديل»، ثم اختر «مساعد».', 'امسح الرابط، والصق مكانه ما نسخته، ثم احفظ.', 'داخل مدرستي: اكتب «مساعد» في شريط العنوان، واختره من الإشارات المرجعية.'],
  pc: ['أظهر شريط الإشارات المرجعية بالضغط على Ctrl+Shift+B.', 'انقر الشريط بالزر الأيمن، واختر «إضافة صفحة».', 'الاسم: مساعد. والرابط: الصق ما نسخته.', 'داخل مدرستي: اضغط «مساعد» من الشريط.']
};
function guide(os) {
  for (const b of $('os').children) { b.className = b.dataset.os === os ? 'on' : ''; b.setAttribute('aria-pressed', b.dataset.os === os); }
  $('guide').innerHTML = GUIDE[os].map(x => `<li>${x}</li>`).join('');
}
$('os').onclick = e => { if (e.target.dataset.os) guide(e.target.dataset.os); };
guide(/Android/.test(navigator.userAgent) ? 'android' : /iPhone|iPad/.test(navigator.userAgent) ? 'ios' : 'pc');

// خارج مدرستي يفتحها، وداخلها يشغّل المساعد
const button = () => {
  const p = encodeURIComponent(JSON.stringify({ gender: me.gender, students: me.students, subject: me.subject, grade: me.grade, region: me.region }));
  return `javascript:(()=>{if(location.host!=='schools.madrasati.sa'){location.href='https://schools.madrasati.sa/';return}const s=document.createElement('script');s.src='${BASE}link.js?p=${p}&d=${Brain.device()}&t='+Date.now();s.onerror=()=>alert('تعذر تشغيل المساعد. راجع الاتصال.');document.head.append(s)})()`;
};
$('copy').onclick = () => put(button(), 'نُسخ الزر. أكمل الخطوات التالية.');

$('enter').onclick = () => globalThis.Native ? Native.school() : open('https://schools.madrasati.sa/', '_blank', 'noopener');
if (globalThis.Native) { $('inside').hidden = true; $('enter').textContent = 'ادخل بحسابي في مدرستي'; $('how').textContent = 'تكتب بريدك وكلمة المرور في صفحة مايكروسوفت الرسمية، ثم يصل جدولك وأسماء طلابك وحدها. التطبيق لا يرى كلمة المرور ولا يحفظها.'; }

function state() {
  let n = 0; try { n = Object.values(JSON.parse(localStorage.register || '{}').classes || {}).filter(c => c.names.length).length + Object.keys(JSON.parse(localStorage.roster || '{}')).length; } catch {}
  const s = Object.keys(me.table).length;
  $('state').textContent = s || n ? `وصل إلى التطبيق: ${[s && `${s} حصة في الأسبوع`, n && `أسماء ${n} من الفصول`].filter(Boolean).join('، ')}.` : 'التطبيق يعمل كاملاً دون ربط. ادخل مدرستي متى احتجتها.';
}
async function take(text) {
  const d = Agent.unpack(text); if (!d) { note('هذه ليست بيانات مدرستي. انسخها من زر المساعد أولاً.'); return; }
  const got = []; let found;
  try { found = Books.adopt(d.lessons, await Books.subjects()); } catch { note('راجع الاتصال ثم أعد المحاولة.'); return; }
  if (found.teach.length) { Object.assign(me, found); useClass(me.teach.find(t => classKey(t) === classKey(me)) || me.teach[0]); got.push(`${Object.keys(me.table).length} حصة في ${me.teach.length} من المواد والصفوف`); }
  const names = Object.values(d.roster).flat().length;
  if (names) { try { localStorage.roster = JSON.stringify(d.roster); } catch { note('ذاكرة المتصفح ممتلئة، فلم تُحفظ الأسماء.'); return; } got.push(`${names} اسماً`); }
  note((got.length ? `وصلت: ${got.join(' و')}.` : 'وصل الجدول.'));
  $('box').value = ''; $('manual').hidden = true; state();
}
$('paste').onclick = async () => {
  let t; try { t = await navigator.clipboard.readText(); } catch { $('manual').hidden = false; $('box').focus(); note('الصق البيانات في الخانة.'); return; }
  take(t);
};
$('box').oninput = () => take($('box').value);
state();
