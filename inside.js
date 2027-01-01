// داخل مدرستي في تطبيق أندرويد: يقرأ الجدول الأسبوعي وأسماء الطلاب وحده بعد الدخول، ويسلّمهما للتطبيق على الجوال نفسه. قراءة فقط.
(function (root) {
  const tell = (what, o) => prompt('mualim', JSON.stringify({ do: what, ...o }));
  // رقم المدرسة من روابط الصفحة
  const school = links => { for (const h of links) { const m = /[?&]SchoolId=([^&#]+)/i.exec(h) || /\/TimeTable\/Index\/([^?#/]+)/i.exec(h); if (m) return m[1]; } return ''; };
  async function read(id, get) {
    const grid = await get('/SchoolSchedule/Schedule/TeacherSchedule?SchoolId=' + id), lessons = Agent.grid(grid);
    let roster = {}; try { roster = await Agent.students(await get('/SchoolManagment/Actions/MyStudents?SchoolId=' + id), get); } catch {} // الجدول يكفي للبدء
    return { mualim: 1, lessons, roster };
  }
  const get = async u => { const r = await fetch(u, { credentials: 'same-origin' }); if (!r.ok) throw new Error(r.status); return new DOMParser().parseFromString(await r.text(), 'text/html'); };
  async function start() {
    if (sessionStorage.mualimRead) return;
    const id = school([...document.querySelectorAll('a[href]')].map(a => a.href));
    if (!id) {
      // بطاقة مدرسة واحدة: يفتحها. وأكثر من واحدة يختار المعلم
      const homes = /\/Dashboards\/Schools/i.test(location.pathname) ? [...document.querySelectorAll('a, button')].filter(x => x.textContent.trim() === 'الصفحة الرئيسية') : [];
      if (homes.length === 1 && !sessionStorage.mualimHome) { sessionStorage.mualimHome = 1; homes[0].click(); } else if (homes.length) tell('status', { text: 'اختر مدرستك ليصل جدولك' });
      return;
    }
    tell('status', { text: 'أقرأ جدولك وأسماء طلابك…' });
    try {
      const d = await read(id, get);
      if (!d.lessons.length && !Object.keys(d.roster).length) { tell('status', { text: 'لم أجد جدولك بعد. افتح الجدول الأسبوعي.' }); return; }
      sessionStorage.mualimRead = 1; tell('data', { data: JSON.stringify(d) });
    } catch { tell('status', { text: 'تعذرت قراءة الجدول. راجع الاتصال ثم أعد فتح الصفحة.' }); }
  }
  if (typeof module !== 'undefined') { module.exports = { school, read }; return; }
  const P = root.MUALIM_IN || {}; root.MUALIM_BASE = 'https://himo11985-hue.github.io/'; root.MUALIM_DEVICE = P.device;
  // بديل تخزين الإضافة: يزول بإغلاق التطبيق
  const KEY = 'mualim-data', all = () => { try { return JSON.parse(sessionStorage[KEY] || '{}'); } catch { return {}; } };
  (root.chrome ||= {}).storage = { local: { async get() { return all(); }, async set(o) { sessionStorage[KEY] = JSON.stringify({ ...all(), ...o }); }, async remove(k) { const d = all(); delete d[k]; sessionStorage[KEY] = JSON.stringify(d); } } };
  root.chrome.storage.local.set({ profile: P.profile || {} });
  // الجدول قد يُرسم بعد الفتح، فمن الصفحة المفتوحة يُقرأ أيضاً
  if (!sessionStorage.mualimRead && document.querySelector('.teacherSchedule table')) { const lessons = Agent.grid(document); if (lessons.length) { sessionStorage.mualimRead = 1; tell('data', { data: JSON.stringify({ mualim: 1, lessons, roster: {} }) }); return; } }
  start();
})(globalThis);
