// التحويل إلى حساب المالك كما هو معروض في أكسورا. بعد الإيصال يرسل المالك رمزاً من قائمته.
// shortcut: إرسال الرمز يدوي، ويُستبدل ببوابة دفع عند كثرة المشتركين.
const BANK = {"bank":"urpay","holder":"IBRAHIM MATHAF IBRAHIM","iban":"SA8280200354829222121018"}, WHATSAPP = '966590490665', PRICE = { year: 52, term: 32 };
const $ = id => document.getElementById(id), form = $('buy');
$('bank').textContent = BANK.bank; $('holder').textContent = BANK.holder; $('iban').textContent = BANK.iban.replace(/(.{4})(?=.)/g, '$1 ');
const show = () => { $('amount').textContent = PRICE[form.plan.value] + ' ريالاً'; };
form.onchange = show; show();
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(BANK.iban); $('say').textContent = 'نُسخ الآيبان. الصقه في تطبيق البنك.'; }
  catch { getSelection().selectAllChildren($('iban')); $('say').textContent = 'المتصفح منع النسخ. الرقم محدد، فانسخه يدوياً.'; }
};
$('send').hidden = !WHATSAPP;
$('send').onclick = () => {
  const me = Profile.load(), plan = form.plan.value === 'year' ? 'سنة كاملة' : 'فصل دراسي';
  open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(`اشتراك مساعد المعلم\nالباقة: ${plan}، ${PRICE[form.plan.value]} ريالاً\nالاسم: ${me.name || ''}\nأرفق صورة الإيصال:`), '_blank', 'noopener');
};
addEventListener('load', () => { $('termend').textContent = 'حتى ' + Sub.say(Sub.termEnd(Sub.today())).replace(/^\S+ /, ''); });
$('activate').onsubmit = async e => {
  e.preventDefault(); const b = e.submitter || $('activate').querySelector('button'); b.disabled = true; $('codesay').textContent = 'أتحقق من الرمز…';
  try { const d = await Sub.ask({ mode: 'use', code: $('codein').value }); $('codesay').textContent = `تم التفعيل. اشتراكك سارٍ حتى ${Sub.say(d.until)}.`; $('codein').value = ''; Sub.paint(); }
  catch (x) { $('codesay').textContent = x.code === 'code' ? 'الرمز غير صحيح، أو يعمل على جهاز آخر واكتملت مرات نقله. راسلنا في واتساب.' : x.code === 'limit' ? 'محاولات كثيرة اليوم. حاول غداً أو راسلنا في واتساب.' : 'تعذر الاتصال. راجع الإنترنت وحاول مرة أخرى.'; }
  b.disabled = false;
};
