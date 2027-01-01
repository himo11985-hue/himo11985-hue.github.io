// روابط الدفع من بوابة الدفع بعد فتح حساب البائع. بيانات البطاقة تُكتب عند البوابة، ولا تمر بنا.
const PAY = { year: '', term: '' }, form = document.getElementById('buy'), soon = document.getElementById('soon');
const show = () => { const p = form.plan.value; document.getElementById('pay').textContent = `ادفع ${p === 'year' ? 52 : 32} ريالاً`; document.getElementById('pay').disabled = !PAY[p]; soon.textContent = PAY[p] ? '' : 'الدفع الإلكتروني لم يُفتح بعد. التطبيق متاح الآن للتجربة مجاناً.'; };
form.onchange = show; form.onsubmit = e => { e.preventDefault(); const u = PAY[form.plan.value]; if (u) location.href = u; };
show();
