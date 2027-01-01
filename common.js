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
