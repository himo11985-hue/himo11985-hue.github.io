// مشترك بين الشاشات: ملف المعلم والصوت. الملف يبقى على جهاز المعلم.
const Profile = {
  load() { try { return { gender: 'm', students: 'm', ...JSON.parse(localStorage.profile || '{}') }; } catch { return { gender: 'm', students: 'm' }; } },
  save(p) {
    try { localStorage.profile = JSON.stringify(p); } catch {}
    // ليصل إلى المساعد داخل صفحات مدرستي
    if (globalThis.chrome?.storage) chrome.storage.local.set({ profile: { gender: p.gender, students: p.students, region: p.region, auto: p.auto, subject: p.subject, grade: p.grade, slots: p.slots } });
  }
};
const me = Profile.load();
const byGender = (m, f) => me.gender === 'f' ? f : m;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// اقتراحات فقط: خانة المادة تقبل أي مادة أخرى
const SUBJECTS = ['القرآن الكريم والدراسات الإسلامية', 'لغتي الخالدة', 'الرياضيات', 'العلوم', 'الدراسات الاجتماعية', 'اللغة الإنجليزية', 'اللغة الصينية', 'المهارات الرقمية', 'التربية الفنية', 'المهارات الحياتية والأسرية', 'التربية البدنية والدفاع عن النفس', 'التجويد', 'الفيزياء', 'الكيمياء', 'الأحياء', 'الكفايات اللغوية', 'لغتي', 'القرآن الكريم', 'التوحيد', 'الفقه', 'الحديث', 'التفسير', 'علوم الأرض والفضاء', 'علم البيئة', 'الإحصاء', 'التقنية الرقمية', 'الذكاء الاصطناعي', 'التاريخ', 'الجغرافيا', 'التفكير الناقد', 'الإدارة المالية', 'القانون', 'علم النفس', 'اللياقة والثقافة الصحية', 'الدراسات الأدبية'];
const GRADES = ['رياض الأطفال', ...['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'].map(x => x + ' الابتدائي'), ...['الأول', 'الثاني', 'الثالث'].map(x => x + ' المتوسط'), ...['الأول', 'الثاني', 'الثالث'].map(x => x + ' الثانوي')];
// تبديل المادة والصف من أي شاشة، لمن يدرّس أكثر من مادة أو صف
function subjectPicker(box) {
  box.innerHTML = `<label>المادة <input id="subj" list="subjlist" value="${esc(me.subject)}"></label><datalist id="subjlist">${SUBJECTS.map(s => `<option value="${s}">`).join('')}</datalist><label>الصف <select id="grd">${GRADES.map(s => `<option${s === (me.grade || 'الأول المتوسط') ? ' selected' : ''}>${s}</option>`).join('')}</select></label>`;
  box.onchange = () => { const s = document.getElementById('subj').value.trim(); if (!s) return; me.subject = s; me.grade = document.getElementById('grd').value; Profile.save(me); location.reload(); };
}
const isOurs = () => me.subject === 'لغتي الخالدة' && me.grade === 'الأول المتوسط'; // المنهج المبني كاملاً
// يصغّر صورة الكاميرا قبل حفظها أو إرسالها
async function shrink(file, max = 1280, q = .75) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}

// التنقل أسفل كل شاشة، في متناول الإبهام
const ICON = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
(() => {
  const here = location.pathname.split('/').pop() || 'home.html', nav = document.createElement('nav');
  nav.className = 'dock'; nav.setAttribute('aria-label', 'الأقسام');
  nav.innerHTML = [['home', 'اليوم', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], ['week', 'التحضير', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'], ['paper', 'الأوراق', 'M6 3h9l4 4v14H6zM9 12h7M9 16h7'], ['register', 'السجل', 'M4 5h16v14H4zM4 10h16M10 5v14'], ['link', 'مدرستي', 'M10 14l4-4M8 11l-3 3a3.5 3.5 0 005 5l3-3M16 13l3-3a3.5 3.5 0 00-5-5l-3 3']]
    .map(([f, t, d]) => `<a href="${f}.html"${here === f + '.html' || (f === 'week' && here === 'lesson.html') || (f === 'home' && ['tools.html', 'evidence.html'].includes(here)) ? ' aria-current="page"' : ''}>${ICON(d)}<span>${t}</span></a>`).join('');
  document.body.append(nav);
  if (location.protocol !== 'chrome-extension:') navigator.serviceWorker?.register('sw.js').catch(() => {});
})();

// السبورة: اليوم والتاريخ والمادة فوق العنوان، كما يكتبها المعلم في أول الحصة
for (const h of document.querySelectorAll('main h1')) {
  if (h.closest('.hero')) continue;
  const b = document.createElement('header'), now = new Date(), d = o => now.toLocaleDateString('ar-SA-u-ca-islamic-umalqura-nu-arab', o), row = (k, v) => `<div><dt>${k}:</dt><dd>${esc(v)}</dd></div>`;
  b.className = 'board'; b.innerHTML = `<dl>${row('اليوم', d({ weekday: 'long' }))}${row('التاريخ', d({ day: 'numeric', month: 'numeric', year: 'numeric' }))}${h.id !== 'hello' && me.subject ? row('المادة', me.subject) : ''}</dl>`;
  h.before(b); b.append(h); while (b.nextElementSibling?.matches('p.soft')) b.append(b.nextElementSibling);
}

// شريط الأمر أسفل كل شاشة: كلام أو كتابة
function commandBar(run) {
  const $ = id => document.getElementById(id), SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  $('mic').innerHTML = ICON('M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM6 11a6 6 0 0012 0M12 17v4'); $('mic').setAttribute('aria-label', 'تكلّم');
  const go = t => { if (t.trim()) run(t); };
  $('f').onsubmit = e => { e.preventDefault(); const t = $('in').value; $('in').value = ''; go(t); };
  if (!SR) { $('mic').hidden = true; return; }
  $('mic').onclick = () => {
    Voice.stop();
    const r = new SR(); r.lang = 'ar-SA'; $('say').textContent = 'أسمعك…';
    r.onresult = e => go(e.results[0][0].transcript);
    r.onerror = e => { $('say').textContent = e.error === 'not-allowed' ? 'الميكروفون مقفل. يُفتح من إعدادات المتصفح، ويمكن كتابة الطلب.' : 'لم أسمع شيئاً. زر الميكروفون يعيد المحاولة، ويمكن كتابة الطلب.'; };
    r.start();
  };
}
