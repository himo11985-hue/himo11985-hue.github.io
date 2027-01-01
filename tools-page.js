// شاشة أدوات الحصة. الأسماء من سجل الطلاب على هذا الجهاز، ولا تُرسل إلى الذكاء.
const $ = id => document.getElementById(id), g = (m, f) => me.students === 'f' ? f : m;
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
let db = { classes: {} }; try { db = JSON.parse(localStorage.register) || db; } catch {}
let used = [], size = 4, kind = null, busy = false, tick = 0, lock = null, sound = null, last = null;
const say = t => { $('say').textContent = t; }, today = new Date().toLocaleDateString('en-CA');
const room = () => db.classes[$('grade').value], all = () => room()?.names || [], here = () => all().filter(n => !room().log[today]?.[n]?.a);
const ASK = {
  ticket: ['عنوان الدرس، مثل: الخلية', 'ما عنوان درس اليوم؟'], level: ['الصق النص أو اكتب موضوعه', 'الصق النص، وأكتبه بثلاثة مستويات.'], rubric: ['المهمة، مثل: كتابة قصة', 'ما المهمة التي تريد تقديرها؟'],
  remedy: ['المهارة، مثل: تمييز الفاعل', 'ما المهارة التي فيها ضعف؟'], comment: ['المادة أو السلوك، مثل: القراءة', 'عبارات عن ماذا؟ لا تكتب أسماء.'], cover: ['الموضوع، أو: لعبة لغوية', 'ما موضوع حصة الانتظار؟']
};
document.querySelector('[data-t=pick]').textContent = g('اختر طالباً', 'اختر طالبة');
$('grade').innerHTML = Object.keys(db.classes).map(c => `<option>${esc(c)}</option>`).join(''); if (db.classes[db.last]) $('grade').value = db.last;
say('اختر أداة، أو قل: مؤقت خمس دقائق.');

function on(b) { for (const x of document.querySelectorAll('#live button, #write button')) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); } }
function stop() { clearInterval(tick); tick = 0; lock?.release?.().catch(() => {}); lock = null; }
function open(t, n) {
  stop(); kind = null; on(document.querySelector(`[data-t=${t}]`)); $('which').hidden = t === 'timer' || Object.keys(db.classes).length < 2; $('which').after($('view'));
  $('in').placeholder = 'مؤقت خمس دقائق'; $('view').innerHTML = '';
  if (t === 'timer') return timer(n || 5);
  if (!all().length) { $('view').innerHTML = '<p class="note">أضف أسماء الفصل مرة واحدة في السجل، ثم ارجع إلى هنا. <a href="register.html">افتح السجل</a></p>'; say('لا توجد أسماء بعد.'); return; }
  if (t === 'pick') return pick(); if (t === 'follow') return follow();
  size = Math.min(Math.max(n || size, 2), 12); groups();
}
function pick() {
  const p = Tools.pick(here(), used); if (!p) { say('الكل غائب في سجل اليوم.'); return; }
  used = p.used; $('view').innerHTML = `<div class="big"><strong>${esc(p.name)}</strong><p class="soft">${p.left ? 'بقي ' + ar(p.left) + ' قبل أن يتكرر أحد' : 'اكتمل الدور، ونبدأ من جديد'}</p><div class="tabs"><button class="go" data-do="pick">التالي</button></div></div>`;
  say('الغائب اليوم لا يدخل في الاختيار.');
}
function groups() {
  const G = Tools.groups(here(), size);
  $('view').innerHTML = `<div class="tabs"><button data-do="less" aria-label="أصغر">−</button><button disabled>${ar(size)} في المجموعة</button><button data-do="more" aria-label="أكبر">+</button><button class="go" data-do="again">وزّع من جديد</button></div><div class="teams">${G.map((x, i) => `<div><b>مجموعة ${ar(i + 1)}</b><br>${x.map(esc).join('<br>')}</div>`).join('')}</div>`;
  say(`وزعت ${ar(here().length)} على ${G.length === 1 ? 'مجموعة واحدة' : G.length === 2 ? 'مجموعتين' : ar(G.length) + (G.length < 11 ? ' مجموعات' : ' مجموعة')}.`);
}
function timer(min) {
  min = Math.min(Math.max(min, 1), 90);
  $('view').innerHTML = `<div class="big" id="box"><strong class="clock" id="clock" role="timer"></strong><div class="tabs">${[1, 3, 5, 10].map(m => `<button data-min="${m}">${ar(m)} د</button>`).join('')}<button class="go" data-do="go">ابدأ</button></div></div>`;
  let left = min * 60, end = 0;
  const draw = () => { $('clock').textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; };
  draw(); say('اضغط «ابدأ».');
  $('box').querySelector('[data-do=go]').onclick = e => {
    if (tick) { stop(); e.target.textContent = 'أكمل'; return; }
    if (left <= 0) left = min * 60;
    try { sound ||= new AudioContext(); sound.resume(); } catch {} // الصوت يحتاج ضغطة من المستخدم
    $('box').classList.remove('done'); end = Date.now() + left * 1000; e.target.textContent = 'أوقف'; say('');
    navigator.wakeLock?.request('screen').then(l => { if (tick) lock = l; else l.release(); }, () => {});
    tick = setInterval(() => {
      left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); draw(); if (left) return;
      stop(); $('box').classList.add('done'); e.target.textContent = 'أعد'; say('انتهى الوقت.'); navigator.vibrate?.([300, 150, 300]);
      if (sound) for (const t of [0, .4, .8]) { const o = sound.createOscillator(), v = sound.createGain(); o.frequency.value = 880; v.gain.value = .3; o.connect(v).connect(sound.destination); o.start(sound.currentTime + t); o.stop(sound.currentTime + t + .25); }
    }, 250);
  };
}
function follow() {
  const F = Tools.follow(room().log, all());
  $('view').innerHTML = F.length ? F.map((x, i) => `<details><summary><h2>${esc(x.name)}</h2><p class="soft">${[x.h && 'واجبات ناقصة: ' + ar(x.h), x.a && 'غياب: ' + ar(x.a)].filter(Boolean).join('، ')}</p></summary><div class="body"><textarea id="m${i}" aria-label="رسالة ولي الأمر">${esc(letter(x))}</textarea><p><button data-wa="${i}">افتحها في واتساب</button></p></div></details>`).join('') : '';
  say(F.length ? 'واجبان ناقصان أو غيابان فأكثر في آخر عشرين يوم رصد. راجع الرسالة قبل إرسالها.' : 'لا أحد. تظهر الأسماء عند واجبين ناقصين أو غيابين في السجل.');
}
const letter = x => `السلام عليكم ورحمة الله وبركاته\nولي أمر ${g('الطالب', 'الطالبة')} ${x.name}\nنفيدكم بأن ${g('ابنكم', 'ابنتكم')}${me.subject ? ' في مادة ' + me.subject : ''} ${[x.h && `${g('لم يسلّم', 'لم تسلّم')} ${x.h === 2 ? 'واجبين' : x.h + (x.h < 11 ? ' واجبات' : ' واجباً')}`, x.a && `${g('غاب', 'غابت')} ${x.a === 2 ? 'يومين' : x.a + (x.a < 11 ? ' أيام' : ' يوماً')}`].filter(Boolean).join('، و')} خلال الفترة الماضية.\nنأمل متابعتكم، ويسعدني تعاونكم لما فيه ${g('مصلحته', 'مصلحتها')}.\n${byGender('معلم', 'معلمة')} المادة${me.name ? ': ' + me.name : ''}`;

function choose(k) { stop(); kind = k; on(document.querySelector(`[data-k=${k}]`)); $('which').hidden = true; $('write').after($('view')); $('view').innerHTML = ''; $('in').placeholder = ASK[k][0]; say(ASK[k][1]); }
const plain = w => w.title + '\n\n' + w.parts.map(p => p.head + ':\n' + p.lines.map(l => '- ' + l).join('\n')).join('\n\n');
async function write(t) {
  if (busy) { $('in').value = t; return; }
  const who = Tools.named(t, Object.values(db.classes).flatMap(c => c.names));
  if (who) { say('في طلبك اسم من فصلك. احذفه، فالأسماء لا تُرسل إلى الذكاء.'); $('in').value = t; return; }
  busy = true; const k = kind; say('أكتبها، لحظات…');
  try {
    const w = await Brain.write(k, t, Brain.context(me, TermPlan)); if (kind !== k) return;
    last = w; $('view').innerHTML = `<div class="note"><h2>${esc(w.title)}</h2><div class="body">${w.parts.map(p => `<h3>${esc(p.head)}</h3><ul>${p.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`).join('')}</div></div><div class="tabs"><button data-do="copy">انسخ</button><button data-do="wa">واتساب</button><button data-do="print">اطبع</button></div>`;
    scrollTo(0, $('view').offsetTop - 10); say('جاهزة. كتبها الذكاء، فراجعها قبل استعمالها.');
  } catch (x) { say(x.message); $('in').value = t; } finally { busy = false; }
}
const wa = t => window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
function run(t) {
  const r = kind && t.length > 60 ? null : Tools.hear(t); // النص الملصق مادة، لا أمر
  if (r && r.do !== 'write') return open(r.do, r.n);
  if (r) choose(r.k);
  if (kind) return write(t);
  say('اختر أداة أولاً، أو قل: قسّم الفصل أربعة أربعة.');
}
$('live').onclick = e => { if (e.target.dataset.t) open(e.target.dataset.t); };
$('write').onclick = e => { if (e.target.dataset.k) { choose(e.target.dataset.k); $('in').focus(); } };
$('grade').onchange = () => { used = []; open(document.querySelector('#live .on').dataset.t); };
$('view').onclick = async e => {
  const d = e.target.dataset;
  if (d.min) { stop(); timer(+d.min); } else if (d.wa) wa($('m' + d.wa).value);
  else if (d.do === 'pick') pick(); else if (d.do === 'again') groups();
  else if (d.do === 'less' || d.do === 'more') { size = Math.min(Math.max(size + (d.do === 'more' ? 1 : -1), 2), 12); groups(); }
  else if (d.do === 'print') print(); else if (d.do === 'wa') wa(plain(last));
  else if (d.do === 'copy') { try { await navigator.clipboard.writeText(plain(last)); say('نُسخت.'); } catch { say('المتصفح منع النسخ. حاول مرة أخرى.'); } }
};
commandBar(run);
if (sessionStorage.tool) { const t = sessionStorage.tool; delete sessionStorage.tool; run(t); }
