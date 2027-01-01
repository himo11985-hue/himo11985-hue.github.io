// وكيل المعلم داخل صفحات مدرستي: يفتح الحصة، يسأل، ينفذ، ثم يتأكد من الجدول.
// الحفظ لا يكون إلا بعد موافقة المعلم، وبعد مطابقة الصفحة لما قاله.
(function () {
  const ABSENT = '12', PRESENT = '0'; // قيم Attend[i] كما فُحصت في مدرستي؛ 34 متأخر ولا نغيّره
  const ext = globalThis.chrome?.runtime?.getURL ? f => chrome.runtime.getURL(f) : f => /^https?:/.test(f) ? f : (globalThis.MUALIM_BASE || '') + f;
  const Rec = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  let me = { gender: 'm', students: 'm' };

  const rows = () => [...document.querySelectorAll('tr.attend-row')].map(tr => ({
    name: (tr.cells[0]?.innerText || '').replace(/\s+/g, ' ').trim(),
    inputs: [...tr.querySelectorAll('input[name^="Attend["]')],
    status: [...tr.querySelectorAll('input[name$=".AttendStatusId"]')]
  })).filter(r => r.name);
  const value = r => r.inputs.find(i => i.checked)?.value;

  // يعيد أسماء من لم يتغير اختيارهم كما طُلب
  function apply(list, absent) {
    list.forEach((r, id) => {
      const want = absent.includes(id) ? ABSENT : value(r) === ABSENT ? PRESENT : null;
      if (want !== null && value(r) !== want) r.inputs.find(i => i.value === want)?.click();
    });
    return list.filter((r, id) => (value(r) === ABSENT) !== absent.includes(id) || (absent.includes(id) && !['1', '2'].includes(status(r)))).map(r => r.name);
  }
  const status = r => r.status.find(i => i.checked)?.value; // 1 بعذر، 2 بدون عذر

  // مرحلة العمل بين صفحة وأخرى في التبويب نفسه، بلا أسماء طلاب
  const KEY = 'mualim-agent';
  const step = v => { try { if (v === undefined) return JSON.parse(sessionStorage[KEY] || '{}'); sessionStorage[KEY] = JSON.stringify(v); } catch {} return {}; };
  const open = url => globalThis.chrome?.runtime?.id ? chrome.runtime.sendMessage({ open: url }) : window.open(ext(url), '_blank');
  const minutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const schedule = () => [...document.querySelectorAll('td.event-time')].map(td => {
    const tr = td.closest('tr'), p = Agent.period(tr.innerText);
    return p && { ...p, link: [...tr.querySelectorAll('a')].find(a => /الحضور والتحفيز/.test(a.textContent)) };
  }).filter(Boolean);
  const isDaily = () => !!document.querySelector('td.event-time');
  const isToday = () => document.querySelector('td.event-time')?.closest('table').innerText.trim().startsWith(Agent.WEEK[new Date().getDay()]);

  const host = document.createElement('div');
  host.id = 'mualim-host'; host.dir = 'rtl'; host.lang = 'ar';
  const ui = host.attachShadow({ mode: 'open' });
  ui.innerHTML = `<style>
    :host { all:initial } * { box-sizing:border-box; font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif }
    #open { position:fixed; bottom:20px; right:20px; z-index:2147483000; background:#ffdc6b; color:#1b2420; border:2px solid #12493b; border-radius:12px; padding:12px 18px; font-size:16px; font-weight:700; cursor:pointer }
    #panel { position:fixed; bottom:20px; right:20px; z-index:2147483001; width:min(380px, calc(100vw - 24px)); max-height:85vh; overflow:auto; background:#fff; color:#1b2420; border:2px solid #12493b; border-radius:14px; font-size:15px; line-height:1.7 }
    [hidden] { display:none !important } header { background:#12493b; color:#fff; padding:8px 14px; display:flex; justify-content:space-between; align-items:center } header button { background:none; color:#fff; border:0 }
    section { padding:12px 14px } #say { font-size:17px; font-weight:600; margin:0; min-height:30px } #heard { color:#54635a; margin:4px 0; min-height:24px }
    .row { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px } button, a { font-size:15px; min-height:42px; border:1.5px solid #12493b; background:#fff; color:#12493b; border-radius:9px; padding:6px 12px; cursor:pointer; text-decoration:none; display:inline-flex; align-items:center }
    button:disabled { opacity:.45 } .go { background:#12493b; color:#fff } input { flex:1; min-width:0; font-size:15px; border:1.5px solid #cdd8d0; border-radius:9px; padding:8px } mark { background:#f7d5d0; padding:0 6px; border-radius:4px }
    :is(button, a, input):focus-visible { outline:3px solid #b57a00; outline-offset:2px }
  </style>
  <button id="open">مساعد المعلم</button>
  <div id="panel" role="dialog" aria-label="مساعد المعلم" hidden>
    <header><b>مساعد المعلم</b><button id="close">إغلاق</button></header>
    <section id="attend">
      <p id="say" role="status"></p><p id="heard"></p><p id="names"></p>
      <div class="row"><button class="go" id="start">ابدأ الحضور</button><button id="export" hidden>انسخ بياناتي للتطبيق</button><button id="mic">تكلّم</button><button id="all" hidden>الكل حضور</button><button id="ok" hidden>اعتمد واحفظ</button></div>
      <form class="row" id="form"><input id="text" aria-label="يمكن كتابة الرد" placeholder="أو يمكن كتابة الرد هنا" autocomplete="off"><button>أرسل</button></form>
    </section>
    <section><div class="row"><a href="${ext('week.html')}" target="_blank" rel="noopener">تحضير الأسبوع</a><a href="${ext('paper.html')}#sheet" target="_blank" rel="noopener">ورقة عمل</a><a href="${ext('paper.html')}#exam" target="_blank" rel="noopener">اختبار</a><a href="${ext('register.html')}" target="_blank" rel="noopener">سجل الطلاب</a><a href="${ext('home.html')}" target="_blank" rel="noopener">بياناتي</a></div></section>
  </div>`;
  const $ = id => ui.getElementById(id);

  let list = [], names = [], c = null, turn = 0, rec = null, silent = 0, question = [];
  const mf = k => k + (me.gender === 'f' ? '_f' : '_m'), sg = k => k + (girls() ? '_f' : '_m');
  const girls = () => me.students === 'f', short = id => { const p = names[id].split(' '); return p[0] + ' ' + p.at(-1); };
  const join = ids => ids.map(short).join(' و');

  function hush() { turn++; rec?.abort(); rec = null; Voice.stop(); }
  // clips: جمل مسجلة. extra: أسماء وأوقات تظهر على الشاشة ولا تُنطق
  function say(clips, listenAfter, extra = '') {
    clips = [clips].flat();
    hush(); const mine = turn; let done = false;
    question = [clips, true, extra]; $('say').textContent = (Voice.text(clips) + ' ' + extra).trim(); $('heard').textContent = '';
    $('names').innerHTML = ''; if (c) c.absent.forEach(id => { const m = document.createElement('mark'); m.textContent = short(id); $('names').append(m, ' '); });
    $('ok').disabled = c?.state !== 'confirm';
    const next = () => { if (!done && mine === turn) { done = true; if (listenAfter) listen(); } };
    Voice.play(clips).then(next); setTimeout(next, 3000 + clips.length * 5000); // لو تعطل الصوت لا يتوقف الحوار
  }
  function listen() {
    if (!Rec) { $('heard').textContent = 'هذا المتصفح لا يتعرف على الصوت. يمكن كتابة الرد.'; return; }
    hush(); const mine = turn; let readings = [], error = '', pause = 0;
    const finish = () => { if (mine === turn && readings.length) { clearTimeout(pause); answer(readings); } };
    rec = new Rec(); rec.lang = 'ar-SA'; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = !/Android/.test(navigator.userAgent);
    rec.onresult = e => {
      if (mine !== turn) return;
      const all = [...e.results];
      readings = [...new Set([0, 1, 2, 3, 4].map(k => all.map(r => (r[k] || r[0]).transcript).join(' ')))];
      $('heard').textContent = readings[0]; clearTimeout(pause);
      if (!c) { pause = setTimeout(finish, 1000); return; }
      const r = Match.hear(c, readings.slice(0, 1), names);
      pause = setTimeout(finish, r.state === 'saved' ? 250 : r.unclear ? 1600 : c.state === 'ask' && r.absent.length + r.queue.length ? 1000 : 500);
    };
    rec.onerror = e => { error = e.error; };
    rec.onend = () => {
      if (mine !== turn) return;
      if (readings.length) return finish();
      if (error && error !== 'no-speech') $('heard').textContent = error === 'not-allowed' ? 'الميكروفون مقفل لموقع مدرستي. يُفتح من رمز القفل بجانب العنوان، أو يمكن كتابة الرد.' : 'تعذر سماع الصوت. زر «تكلّم» يعيد المحاولة، أو يمكن كتابة الرد.';
      else if (++silent < 2) say(...question);
      else $('heard').textContent = 'لم أسمع رداً، ولم أغيّر شيئاً. زر «تكلّم» يعيد السؤال.';
    };
    $('heard').textContent = 'أسمعك…';
    try { rec.start(); } catch { $('heard').textContent = 'تعذر تشغيل الميكروفون. يمكن كتابة الرد.'; }
  }
  function prompt(lead = []) {
    if (c.state === 'ask') return say([...lead, sg('ask')], true);
    if (c.state === 'choose') return say([...lead, mf('which')], true, join(c.queue[0]) + '؟');
    const n = c.absent.length, miss = c.unknown.length > 0;
    say([...lead, ...(miss ? ['miss'] : []), n ? (n < 4 ? 'abs' + n : 'abs') : miss ? 'more' : 'all'], true, miss ? 'لم أجد: ' + c.unknown.join('، ') : '');
  }
  function done() {
    const failed = apply(list, c.absent), save = document.getElementById('SendAttend') || document.querySelector('[name="SendAttend"]');
    c = { ...c, state: failed.length || !save ? 'confirm' : 'saved' };
    if (failed.length) return say('failed', false, failed.join('، '));
    if (!save) return say('nobutton');
    const s = step(); step(s.daily ? { step: 'verify', n: s.n, daily: s.daily } : {});
    say('saving'); save.click();
    // إن لم تنتقل الصفحة وحدها بعد الحفظ نعود إلى الجدول لنتأكد
    setTimeout(() => { if (s.daily) location.href = s.daily; else say('unsaved', false, 'ابحث عن شارة «تم رصد الحضور» في الجدول اليومي.'); }, 10000);
  }
  function answer(readings) {
    hush(); silent = 0;
    if (!c) return obey(readings[0]);
    c = Match.hear(c, readings, names);
    if (c.state === 'saved') return done();
    prompt(c.unclear ? ['unclear'] : []);
  }
  // ينفذ طلب المعلم العام، خارج حوار الغياب
  async function obey(text) {
    let r = Agent.intent(text); const list = isDaily() && isToday() ? schedule() : [];
    // الحضور وما فيه أسماء يبقى على الجهاز، والباقي يفهمه العقل إن كان مفعّلاً
    if (!['attend', 'register', 'stop', 'next'].includes(r.do) && !rows().length) {
      say([], false, 'لحظة…'); const mine = turn;
      try { r = await Brain.think(text, Brain.context(me, TermPlan)); } catch (e) { if (!e.code) throw e; }
      if (mine !== turn) return;
    }
    if (r.do === 'answer') return say([], false, r.say);
    if (r.do === 'attend') return rows().length && !r.n ? $('start').click() : enter(r.n);
    if (r.do === 'paper') { say('making'); return open('paper.html#' + encodeURIComponent(r.text || text)); }
    if (r.do === 'register') { say([], false, 'أفتح لك السجل.'); await globalThis.chrome?.storage?.local.set({ cmd: text }); return open('register.html'); }
    if (r.do === 'prep') { say('prep'); return open('week.html'); }
    if (r.do === 'notice') {
      if (!r.text) return say('notice_q', true, 'قل: تعميم، ثم النص.');
      say('notice', false, r.text); return open('https://wa.me/?text=' + encodeURIComponent(r.text));
    }
    if (r.do === 'next') {
      const p = Agent.next(list, minutes());
      return say(!isDaily() ? 'day' : p ? 'next' : 'nomore', false, p ? `الحصة ${Agent.ORD[p.n - 1]}، الساعة ${Math.floor((p.from + 11 * 60) / 60) % 12 + 1}:${String(p.from % 60).padStart(2, '0')}.` : '');
    }
    if (r.do === 'stop') return say('bye');
    say('help', true);
  }
  // يدخل حصة محددة، أو الحصة الحالية
  function enter(n) {
    if (!isDaily()) {
      const link = [...document.querySelectorAll('a')].find(a => a.textContent.trim() === 'الجدول اليومي');
      const go = url => { if (!url) return say('day', false, 'تلقاه في «المقررات والمصادر».'); step({ step: 'open', n }); location.href = url; };
      return link ? go(link.href) : globalThis.chrome?.storage ? chrome.storage.local.get('daily').then(x => go(x.daily)) : go();
    }
    const list = isToday() ? schedule() : [], p = n ? list.find(p => p.n === n) : Agent.current(list, minutes());
    if (!p?.link) return say('noclass', false, n ? `الحصة ${Agent.ORD[n - 1]} ليست في جدول اليوم.` : '');
    say('open', false, `الحصة ${Agent.ORD[p.n - 1]}.`);
    if (globalThis.MUALIM_BASE) $('heard').textContent = 'بعد فتح الصفحة شغّل زر المساعد مرة أخرى.';
    const mine = turn; // «إغلاق» قبل الانتقال يلغيه
    setTimeout(() => { if (mine === turn) { step({ step: 'attend', n: p.n, daily: location.href, seen: p.link.href }); location.href = p.link.href; } }, 2500);
  }
  // صفحة «قائمة الطلاب»: الأسماء والصفوف فقط للسجل، وتبقى على الجهاز. البقية (البريد وغيره) لا تُقرأ
  const cards = d => [...d.querySelectorAll('.card')].map(c => ({ name: c.querySelector('h5.card-title')?.textContent.replace(/\s+/g, ' ').trim(), grade: c.querySelector('li span')?.textContent.trim() })).filter(s => s.name && /^الصف /.test(s.grade || ''));
  async function roster() {
    const all = cards(document), pages = new Set([...document.querySelectorAll('.pagination a[href*="PageNumber"]')].map(a => a.href));
    try { for (const url of pages) { const r = await fetch(url); if (!r.ok) throw r; all.push(...cards(new DOMParser().parseFromString(await r.text(), 'text/html'))); } }
    catch { return; } // قائمة ناقصة أسوأ من القديمة
    const out = {}; for (const s of all) (out[s.grade] ||= new Set()).add(s.name);
    await globalThis.chrome?.storage?.local.set({ roster: Object.fromEntries(Object.entries(out).map(([g, n]) => [g, [...n]])) });
    return all.length;
  }
  // يعمل وحده عند فتح الصفحة
  function wake() {
    if (/\/MyStudents$/i.test(location.pathname)) roster();
    const grid = document.querySelector('.teacherSchedule table'); // الجدول الأسبوعي: منه تُعبأ حصص المعلم وحدها
    if (grid) globalThis.chrome?.storage?.local.set({ lessons: [...grid.rows].slice(1).flatMap(r => [...r.cells].map((c, n) => ({ d: Agent.WEEK.indexOf(r.cells[0].innerText.trim()), n, subject: c.querySelector('h2')?.innerText.trim(), grade: c.querySelector('small')?.innerText.trim() })).filter(x => x.n && x.d >= 0 && x.subject)) });
    const s = step(), show = () => { $('open').hidden = true; $('panel').hidden = false; idle(); };
    if (rows().length) { if (s.step === 'attend') { step({ ...s, step: '' }); show(); $('start').click(); } else step({ seen: s.seen }); return; }
    if (!isDaily()) { if (s.step === 'verify') { show(); say('check'); setTimeout(() => { location.href = s.daily; }, 4000); } return; }
    const list = schedule(), p = Agent.current(list, minutes());
    if (isToday() && globalThis.chrome?.storage) chrome.storage.local.get('sched').then(x => chrome.storage.local.set({ daily: location.href,
      sched: { ...x.sched, [new Date().getDay()]: list.map(({ n, from, to }) => ({ n, from, to })) } }));
    if (s.step === 'verify') {
      step({ seen: list.find(p => p.n === s.n)?.link?.href }); show();
      return say(list.find(p => p.n === s.n)?.done ? mf('saved') : 'unsaved', false, `الحصة ${Agent.ORD[s.n - 1]}.`);
    }
    if (s.step === 'open') { step({}); show(); return enter(s.n); }
    // مرة واحدة لكل حصة، حتى لا يعيد المعلم إليها إن رجع للجدول
    if (me.auto !== false && isToday() && p?.link && !p.done && s.seen !== p.link.href) { show(); enter(); }
  }
  function idle() {
    c = null; const n = rows().length;
    for (const id of ['all', 'ok']) $(id).hidden = true;
    $('start').hidden = !n; $('names').textContent = ''; $('heard').textContent = '';
    $('say').textContent = n ? `وجدت ${n} ${girls() ? 'طالبة' : 'طالباً'} في هذه الصفحة.` : (me.gender === 'f' ? 'أنا معكِ. وش تحتاجين؟' : 'أنا معك. وش تحتاج؟');
  }

  $('open').onclick = () => { $('open').hidden = true; $('panel').hidden = false; idle(); };
  $('close').onclick = () => { hush(); $('panel').hidden = true; $('open').hidden = false; };
  // إلى تطبيق الجوال: الجدول والأسماء عبر الحافظة، بضغطة المعلم
  $('export').onclick = async () => {
    const d = await chrome.storage.local.get(['lessons', 'roster']);
    if (!d.lessons?.length && !d.roster) return say([], false, 'افتح الجدول الأسبوعي أو صفحة «قائمة الطلاب» أولاً.');
    try { await navigator.clipboard.writeText(JSON.stringify({ mualim: 1, lessons: d.lessons, roster: d.roster })); say([], false, 'نُسخت. ارجع إلى التطبيق واضغط «الصق بيانات مدرستي».'); }
    catch { say([], false, 'المتصفح منع النسخ. اضغط الزر مرة أخرى.'); }
  };
  $('export').hidden = !globalThis.MUALIM_BASE;
  $('start').onclick = () => {
    list = rows(); names = list.map(r => r.name); c = Match.start(); silent = 0;
    for (const id of ['all', 'ok']) $(id).hidden = false;
    $('start').hidden = true; prompt([mf('hi')]);
  };
  $('mic').onclick = () => { if (c?.state === 'saved') c = { ...c, state: 'confirm' }; silent = 0; listen(); };
  $('all').onclick = () => { c = { ...Match.start([]), state: 'confirm' }; prompt(); };
  $('ok').onclick = () => { hush(); done(); };
  $('form').onsubmit = e => { e.preventDefault(); const t = $('text').value.trim(); $('text').value = ''; if (!t) return; if (c?.state === 'saved') c = { ...c, state: 'confirm' }; answer([t]); };
  // لا تصل كتابة المعلم هنا إلى اختصارات الصفحة
  for (const ev of ['keydown', 'keyup', 'keypress']) host.addEventListener(ev, e => e.stopPropagation());
  document.body.append(host);
  (async () => {
    Object.assign(me, (await globalThis.chrome?.storage?.local.get('profile'))?.profile);
    for (let i = 0; i < 10 && !rows().length && !isDaily(); i++) await new Promise(r => setTimeout(r, 500)); // الجدول قد يتأخر
    wake();
    if (globalThis.MUALIM_BASE && $('panel').hidden) $('open').click();
  })();
})();
