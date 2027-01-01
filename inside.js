// داخل مدرستي في تطبيق أندرويد: يقرأ الجدول الأسبوعي وأسماء الطلاب وحده بعد الدخول، ويسلّمهما للتطبيق على الجوال نفسه. قراءة فقط.
(function (root) {
  const tell = (what, o) => prompt('mualim', JSON.stringify({ do: what, ...o }));
  // رقم المدرسة من روابط الصفحة
  const school = links => { for (const h of links) { const m = /[?&]SchoolId=([^&#]+)/i.exec(h) || /\/TimeTable\/Index\/([^?#/]+)/i.exec(h); if (m) return m[1]; } return ''; };
  async function read(id, get, open = [], tell = () => {}) {
    let lessons = open; try { const l = Agent.grid(await get('/SchoolSchedule/Schedule/TeacherSchedule?SchoolId=' + id)); if (l.length) lessons = l; } catch (e) { if (!open.length) throw e; }
    let roster = {}; try { roster = await Agent.students(await get('/SchoolManagment/Actions/MyStudents?SchoolId=' + id), get, tell); } catch {} // الجدول يكفي للبدء
    return { mualim: 1, lessons, roster };
  }
  const get = async u => { const r = await fetch(u, { credentials: 'same-origin' }); if (!r.ok) throw new Error(r.status); return new DOMParser().parseFromString(await r.text(), 'text/html'); };
  // بدأ المعلم الحصة من التطبيق أو التنبيه: إلى الجدول اليومي، ومنه يدخل المساعد الحصة الحالية. مرة واحدة لكل ضغطة
  function toClass(id, daily) {
    const P = root.MUALIM_IN; if (P?.go !== 'attend' || sessionStorage.mualimGo === String(P.at) || !id && !daily) return false;
    sessionStorage.mualimGo = P.at; sessionStorage['mualim-agent'] = JSON.stringify({ step: 'open' });
    if (daily) return true;
    tell('status', { text: 'أفتح حصتك…' }); location.href = '/Teacher/TimeTable/Index/' + id; return true;
  }
  async function start() {
    const id = school([...document.querySelectorAll('a[href]')].map(a => a.href));
    if (toClass(id, !!document.querySelector('td.event-time')) || (id && sessionStorage.mualimRead)) return;
    if (!id) {
      // بطاقة مدرسة واحدة: يفتحها. وأكثر من واحدة يختار المعلم
      const homes = /\/Dashboards\/Schools/i.test(location.pathname) ? [...document.querySelectorAll('a, button')].filter(x => x.textContent.trim() === 'الصفحة الرئيسية') : [];
      if (homes.length === 1 && !sessionStorage.mualimHome) { sessionStorage.mualimHome = 1; homes[0].click(); } else if (homes.length) tell('status', { text: 'اختر مدرستك ليصل جدولك' });
      return;
    }
    tell('status', { text: 'أقرأ جدولك وأسماء طلابك…' });
    try {
      const d = await read(id, get, Agent.grid(document), n => tell('status', { text: `أقرأ أسماء طلابك… ${n}` })); // الجدول المعروض أمام المعلم بديل إن تعذر طلبه
      if (!d.lessons.length && !Object.keys(d.roster).length) { tell('status', { text: 'جدولك الأسبوعي فارغ هنا. قد يكون السبب الإجازة.' }); return; }
      sessionStorage.mualimRead = 1; tell('data', { data: JSON.stringify(d) });
    } catch { tell('status', { text: 'تعذرت قراءة الجدول. راجع الاتصال ثم أعد فتح الصفحة.' }); }
  }
  if (typeof module !== 'undefined') { module.exports = { school, read }; return; }
  const P = root.MUALIM_IN || {}; root.MUALIM_BASE = 'https://himo11985-hue.github.io/'; root.MUALIM_DEVICE = P.device;
  // بديل تخزين الإضافة: يزول بإغلاق التطبيق
  const KEY = 'mualim-data', all = () => { try { return JSON.parse(sessionStorage[KEY] || '{}'); } catch { return {}; } };
  (root.chrome ||= {}).storage = { local: { async get() { return all(); }, async set(o) { sessionStorage[KEY] = JSON.stringify({ ...all(), ...o }); }, async remove(k) { const d = all(); delete d[k]; sessionStorage[KEY] = JSON.stringify(d); } } };
  root.chrome.storage.local.set({ profile: P.profile || {} });
  root.MUALIM_BELL = list => tell('bell', { data: JSON.stringify(list) });
  start();
})(globalThis);
