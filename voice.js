// صوت المساعد: جمل ثابتة مسجّلة في voice/ بصوت سعودي (Google AI Studio، صوت Koda). الأسماء لا تُنطق ولا تُرسل لأحد، بل تظهر على الشاشة.
// داخل تطبيق أندرويد: السمع والطباعة والحفظ وفتح الروابط يقوم بها الجوال
if (globalThis.MUALIM_IN || / MualimApp\//.test(globalThis.navigator?.userAgent || '')) (function (root) {
  const tell = (what, o) => prompt('mualim', JSON.stringify({ do: what, ...o }));
  let cur = null;
  root.SpeechRecognition = root.webkitSpeechRecognition = class {
    start() { cur = this; tell('mic', { lang: this.lang, part: !!this.interimResults }); }
    stop() { if (cur === this) { cur = null; tell('hush'); } }
    abort() { this.stop(); }
  };
  root.__mic = (kind, data) => {
    const r = cur; if (!r) return;
    if (kind === 'ready') { r.onaudiostart?.(); return; }
    if (kind === 'error') { cur = null; r.onerror?.({ error: data }); r.onend?.(); return; }
    const one = data.map(transcript => ({ transcript, confidence: 1 })); one.isFinal = kind === 'final';
    if (one.isFinal) cur = null;
    r.onresult?.({ resultIndex: 0, results: [one] }); if (one.isFinal) r.onend?.();
  };
  if (root.MUALIM_IN) return;
  root.print = () => tell('print');
  root.open = u => { tell('open', { url: new URL(u, location.href).href }); return null; };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download || !this.href.startsWith('blob:')) return click.call(this);
    fetch(this.href).then(r => r.blob()).then(b => { const f = new FileReader(); f.onload = () => tell('save', { name: this.download, data: f.result.split(',')[1] }); f.readAsDataURL(b); });
  };
  root.Native = {
    school: o => tell('school', { who: { profile: JSON.parse(localStorage.profile || '{}'), device: localStorage.device, ...(o?.go && { go: o.go, at: Date.now() }) } }),
    start: () => root.Native.school({ go: 'attend' }),
    bells: list => tell('bells', { list }),
    bell: d => { const x = JSON.parse(d); if (x.names) { const q = JSON.parse(localStorage.absent || '[]'); localStorage.absent = JSON.stringify([...q, x].slice(-60)); root.notice?.(); return; } localStorage.bellnew = d; root.ring?.(); }, // أوقات الحصص كما في مدرستي
    got: d => { localStorage.madrasati = d; location.href = 'home.html'; } // تأخذها الرئيسية
  };
})(globalThis);

(function (root) {
  const LINES = {
    hi_m: 'يا هلا والله بالأستاذ.', hi_f: 'يا هلا والله بالأستاذة.',
    ask_m: 'مين الغايب اليوم؟', ask_f: 'مين الغايبة اليوم؟',
    which_m: 'عندي أكثر من اسم متشابه، مين تقصد؟', which_f: 'عندي أكثر من اسم متشابه، مين تقصدين؟',
    all: 'الكل حاضر، ما شاء الله. أعتمد وأحفظ؟',
    abs1: 'غايب واحد، والباقي حضور. أعتمد وأحفظ؟', abs2: 'اثنين غياب، والباقي حضور. أعتمد وأحفظ؟', abs3: 'ثلاثة غياب، والباقي حضور. أعتمد وأحفظ؟',
    abs: 'الغياب قدامك على الشاشة، والباقي حضور. أعتمد وأحفظ؟',
    miss: 'فيه اسم ما لقيته في الفصل.', unclear: 'معليش، ما كانت واضحة.',
    saving: 'تمام، أحفظ الحين.', saved_m: 'انحفظ الحضور، وتأكدت من الجدول. وش تحتاج بعد؟', saved_f: 'انحفظ الحضور، وتأكدت من الجدول. وش تحتاجين بعد؟',
    unsaved: 'ما بان لي في الجدول إن الحضور انحفظ. يبغى لها تأكد.', failed: 'ما قدرت أحدد بعض الأسماء، فما حفظت شي.', nobutton: 'ما لقيت زر الحفظ، فما حفظت شي.',
    check: 'لحظة، أتأكد من الحفظ.', open: 'حصتك بدأت. أفتح لك الحضور.', noclass: 'ما عندك حصة الحين.',
    next: 'هذي حصتك الجاية، وقتها قدامك.', nomore: 'خلصت حصصك اليوم، يعطيك العافية.',
    making: 'من عيوني، أجهزها لك الحين.', prep: 'تحضير أسبوعك جاهز، أفتحه لك.',
    notice: 'كتبت التعميم. باقي اختيار المجموعة والإرسال.', notice_q: 'وش أكتب في التعميم؟',
    help: 'ما وضح لي الطلب. أقدر أسجل الغياب، وأجهز ورقة عمل أو اختبار.', bye: 'حاضر، أنا موجود.',
    day: 'يبغى لي الجدول اليومي مرة وحدة، وبعدها أعرف طريقي.',
    paper: 'الورقة جاهزة قدامك.', lesson: 'ما عرفت الدرس، وش اسمه؟',
    edited: 'تم، عدّلت لك الأسبوع.', approved: 'تم، اعتمدت الأسبوع.', more: 'يبغى لي توضيح أكثر.'
  };
  const text = clips => clips.map(k => LINES[k]).join(' ');
  let audio = null, turn = 0;
  const own = typeof location !== 'undefined' && (location.protocol === 'chrome-extension:' || !root.chrome?.runtime?.id);
  function stop() { turn++; audio?.pause(); audio = null; if (!own) chrome.runtime.sendMessage({ stop: true }).catch(() => {}); }
  // ينتهي الوعد عند آخر جملة، أو فوراً إن منع المتصفح الصوت
  async function play(clips) {
    stop(); const mine = turn;
    if (!own) return chrome.runtime.sendMessage({ clips }).catch(() => {}); // داخل مدرستي تُشغّله الإضافة، لأن المتصفح يمنع صوت صفحة لم تُلمس
    for (const k of clips) {
      if (mine !== turn) return;
      audio = new Audio((root.MUALIM_BASE || '') + 'voice/' + k + '.mp3');
      await new Promise(r => { audio.onended = audio.onerror = audio.onpause = r; audio.play().catch(r); });
    }
  }
  const api = { LINES, text, play, stop };
  if (typeof module !== 'undefined') module.exports = api; else root.Voice = api;
})(this);
