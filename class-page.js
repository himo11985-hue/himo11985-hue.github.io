// الوكيل يقود الدرس المحضّر مرحلة مرحلة، ثم يسأل عن الفهم ويعدّل الدرس القادم.
const $ = id => document.getElementById(id), today = Brain.context(me, TermPlan).today.slice(-10), say = t => { $('say').textContent = t; };
const read = (k, d) => { try { return JSON.parse(localStorage[k]) || d; } catch { return d; } };
let want = ''; try { want = decodeURIComponent(location.hash.slice(1)); } catch {}
// دون اختيار درس: الصف الذي حصته الآن
if (!want) { const c = Live.current(me.table, read('bell', {}), Bell.start), t = c && me.teach.find(t => classKey(t) === c); if (t) useClass(t); }
let lesson = null, flat = [], book = null, list = [], at = -1, until = 0, tick = 0, lock = null, used = [], buzzed = false, busy = false, person = '';
const db = read('register', { classes: {} }), room = db.classes?.[me.grade], iso = new Date().toLocaleDateString('en-CA');
$('who').textContent = me.students === 'f' ? 'اختر طالبة' : 'اختر طالباً'; $('who').hidden = !room?.names?.length;

function show() {
  $('ready').hidden = at >= 0 || !lesson; $('live').hidden = at < 0 || at >= list.length; $('end').hidden = at < list.length || !list.length;
  if (at < 0) { $('plan').innerHTML = list.map(s => `<li><b>${esc(s.k)}</b> <span class="soft">${s.min} د</span><br>${esc(s.text)}</li>`).join(''); return; }
  $('chosen').hidden = true; if (at >= list.length) { rest(); scrollTo(0, 0); return say('كم فهموا؟ قلها أو اضغطها.'); }
  const s = list[at]; $('kind').textContent = s.k; $('text').textContent = s.text; $('prev').disabled = !at; $('line').max = s.min * 60;
  $('next').textContent = at === list.length - 1 ? 'أنهِ الدرس' : 'التالي'; $('upnext').textContent = list[at + 1] ? 'بعدها: ' + list[at + 1].k : '';
  until = Date.now() + s.min * 6e4; buzzed = false; beat(); scrollTo(0, 0); say('قل «التالي» للانتقال.');
}
function beat() {
  const left = Math.round((until - Date.now()) / 1000), a = Math.abs(left);
  $('clock').textContent = (left < 0 ? '+' : '') + `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; $('line').value = Math.max(0, left);
  if (left <= 0 && !buzzed) { buzzed = true; navigator.vibrate?.([200, 100, 200]); say('انتهى وقت هذه المرحلة. انتقل متى ناسبك.'); }
}
function rest() { clearInterval(tick); tick = 0; lock?.release?.().catch(() => {}); lock = null; }
function begin() { list = Live.stages(lesson, +$('len').value); at = 0; rest(); tick = setInterval(beat, 500); navigator.wakeLock?.request('screen').then(l => { if (tick) lock = l; else l.release(); }, () => {}); show(); }
const move = n => { if (at < 0) return begin(); at = Math.max(0, Math.min(list.length, at + n)); show(); };
function who() {
  const p = room && Tools.pick(room.names.filter(n => !room.log?.[iso]?.[n]?.a), used); if (!p) return say('لا توجد أسماء حاضرة في السجل.');
  used = p.used; person = p.name; $('chosen').hidden = false; $('chosen').innerHTML = `<b>${esc(p.name)}</b> <button id="plus">أجاب، سجّل مشاركة</button>`;
}
$('chosen').onclick = e => { if (e.target.id !== 'plus') return; Register.put(room.log ||= {}, iso, person, { k: 'p', v: 1 }); try { localStorage.register = JSON.stringify(db); e.target.replaceWith('سُجّلت المشاركة.'); } catch { say('ذاكرة الجوال ممتلئة، فلم تُسجّل.'); } };

// الجواب يصير عملاً: يتقدم المنهج أو يُعاد الدرس، ويُكتب الدرس القادم على حال الفصل
async function finish(v) {
  if (busy) return; busy = true; const from = lesson.from || lesson.title, d = Live.after(flat, from, v), sheet = `<a class="btn" href="paper.html#${encodeURIComponent('ورقة عمل علاجية سهلة عن درس ' + from)}">ورقة علاجية</a>`;
  for (const b of $('level').children) { b.disabled = true; b.classList.toggle('on', +b.dataset.v === v); }
  const hist = read('understood', []); try { localStorage.understood = JSON.stringify([{ c: classKey(me), t: from, v, d: iso }, ...hist].slice(0, 300)); } catch {}
  if (d.at >= 0 && book && !book.own) { me.at = { ...me.at, [Books.key(me) + '|' + book.n]: { i: d.at, d: today } }; Profile.save(me); }
  let out = d.t ? '' : 'لا يوجد درس بعده في قائمة الكتاب.';
  if (d.t) { say(d.ask ? 'أعدّل الدرس القادم على حال فصلك…' : 'أجهّز الدرس القادم…'); try { await Books.adapt(me, d.t, d.ask, d.note, Brain, TermPlan); out = `<b>القادم: ${esc(d.t)}</b><br>${esc(d.note || 'جاهز، ويكمل من حيث وصلتم.')}`; } catch (e) { out = `تعذر تجهيز «${esc(d.t)}» الآن. ${esc(e.code ? e.message : 'ذاكرة الجوال ممتلئة.')}`; busy = false; for (const b of $('level').children) b.disabled = false; } }
  $('result').innerHTML = `<div class="act">${out}</div><div class="tabs">${v < 2 ? sheet : ''}<a class="btn" href="lesson.html">راجع التحضير</a><a class="btn" href="home.html">الرئيسية</a></div>`; say(out.startsWith('تعذر') ? 'سجّلت فهم الفصل. اضغط الجواب لإعادة المحاولة.' : 'انتهى الدرس. الله يعطيك العافية.');
}
$('go').onclick = begin; $('next').onclick = () => move(1); $('prev').onclick = () => move(-1); $('who').onclick = who; $('level').onclick = e => { if (e.target.dataset.v) finish(+e.target.dataset.v); };
commandBar(t => {
  const s = t.replace(/[أإآ]/g, 'ا');
  if (at >= list.length && list.length) { const v = Live.level(t); return v === null ? say(`سمعت: «${t}». قل: فهموا، أو نصفهم، أو ما فهموا.`) : finish(v); }
  if (/اختر|طالب|مين يجاوب/.test(s) && !$('who').hidden && at >= 0) return who();
  if (/السابق|ارجع/.test(s)) return move(-1);
  if (/التالي|كمل|بعده|ابدا|يلا/.test(s)) return lesson ? move(1) : say('لا يوجد درس محضّر بعد.');
  if (/انه|خلص/.test(s) && at >= 0) { at = list.length; return show(); }
  say(`سمعت: «${t}». قل: التالي، أو السابق، أو اختر طالباً، أو أنهِ الدرس.`);
});
(async () => {
  try { book = await Books.load(me, Books.termNow(TermPlan, today, me.region)); flat = Books.flat(book); } catch {}
  const mine = Books.preps().filter(l => l.subject === me.subject && l.grade === me.grade), week = book ? Books.now(me, book, TermPlan, today) : [], t = want || week[0];
  lesson = mine.find(l => l.from === t || l.title === t) || null;
  if (!lesson && t) { say('أكتب تحضير الدرس. لحظات…'); try { await Books.prepare(me, t, Brain, TermPlan); lesson = Books.preps().find(l => l.from === t); } catch (e) { say(e.code ? e.message : 'ذاكرة الجوال ممتلئة.'); } }
  if (!lesson) { $('about').innerHTML = 'لا يوجد درس محضّر لهذا الصف. <a href="lesson.html">افتح التحضير</a>'; return; }
  $('title').textContent = lesson.title; $('about').textContent = `${me.subject}، ${me.grade}` + (lesson.note ? '. ' + lesson.note : ''); list = Live.stages(lesson); show(); say('قل «ابدأ»، وأقود معك الدرس بوقته.');
})();
$('len').onchange = () => { list = Live.stages(lesson, +$('len').value); show(); };
