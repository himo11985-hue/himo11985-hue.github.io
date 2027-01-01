// التحويل إلى حساب المالك كما هو معروض في أكسورا. التفعيل يدوي بعد وصول الإيصال.
// shortcut: لا يُفتح شيء آلياً بعد الدفع، ويُستبدل ببوابة دفع أو فحص إيصال عند كثرة المشتركين.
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
  const me = Profile.load(), plan = form.plan.value === 'year' ? 'العام الدراسي' : 'فصل دراسي';
  open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(`اشتراك مساعد المعلم\nالباقة: ${plan}، ${PRICE[form.plan.value]} ريالاً\nالاسم: ${me.name || ''}\nأرفق صورة الإيصال:`), '_blank', 'noopener');
};
