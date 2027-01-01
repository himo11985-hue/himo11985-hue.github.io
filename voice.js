// صوت المساعد: جمل ثابتة مسجّلة في voice/ بصوت سعودي (Google AI Studio، صوت Koda). الأسماء لا تُنطق ولا تُرسل لأحد، بل تظهر على الشاشة.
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
