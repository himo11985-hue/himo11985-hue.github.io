// فهم كلام المعلم وإدارة الحوار. ما لا يتضح نسأل عنه، لأن الخطأ يصل إلى ولي الأمر.
(function (root) {
  const norm = s => s.normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064A\s]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/(^| )(و?عبد) (?=\S)/g, '$1$2');
  const key = w => w.replace(/^ال(?=.{3})/, '');
  const has = (t, words) => new RegExp('(^| )و?(' + words + ')(?= |$)').test(t);
  const set = s => new Set(s.split(' ').map(key));

  const PRESENT = 'حاضر|حاضرين|حاضرون|حاضره|حاضرات|حضور|موجود|موجودين|موجوده|موجودات|وصل|وصلت|حضر|حضروا|حضرت|حضرن';
  const ABSENT = 'غايب|غايبه|غايبين|غايبون|غايبات|غياب|غاب|غابوا|غابت|غابن|ناقص|ناقصه';
  const NOT = 'مو|مب|موب|مش|ليس';
  const NOBODY = 'لا احد|ما في احد|ما فيه احد|مافي احد|مافيه احد|ما احد|محد|ماحد|ما غاب احد|لا يوجد|ما في غياب|ما فيه غياب|مافي غياب|' +
    'ما عندي غياب|ما عندنا غياب|ما عندي احد|ما عندنا احد|بدون غياب|لا غياب|لا واحد|صفر';
  const ALL = 'الكل|كل|كلهم|كلهن|الجميع|جميع|جميعهم|جميعهن|كامل|كاملين|كاملات|مكتمل|مكتملين|مكتملات';
  const REMOVE = 'امسح|احذف|شيل|شل|الغ|الغي|استثن|ازل';
  const ADD = 'بعد|كمان|برضو|اضف|ضيف|زيد|نسيت|ايضا|كذلك';

  const YES = set('نعم ايوه ايوا ايه اي ايوى اجل اوكي اوكيه اوك تمام تم طيب ماشي زين ابشر يلا خلاص خلص انتهينا انهي انتهي ارسل ارسله ارسلها ارسلي ' +
    'احفظ احفظه احفظها سجل سجله سجلها سجلهم اكد اكده اكيد موافق موافقه صح صحيح مضبوط مظبوط بالضبط كمل توكل ممتاز كويس حلو ارصد ارصده حضرهم نفذ وافق امش');
  const NO = set('لا خطا غلط عدل اعد عيد تعديل انتظر اصبر لحظه وقف توقف');
  const SEND = set('ارسل ارسله ارسلها ارسلي احفظ احفظه احفظها انهي انتهينا نفذ');
  const NEG = set('لا ما مو مب موب مش ليس');
  const FILLER = set('و غايبات غابت غابن ناقصه حاضره حاضرات حضور موجوده موجودات وصلت حضرت حضرن كلهن جميعهن كاملات مكتملات طالبات استاذه ما الكل غايب غايبه غايبين غايبون غايبان غياب غاب غابوا ناقص يوم اليوم طالب طالبه طلاب طلبه هو هم هي فقط بس لكن كان يا ايضا كذلك بعد كمان برضو ' +
    'عندي عندنا عندك معي معنا معاي اسم اسمه في فيه من مع الي على والله الله يعني تري استاذ شكرا لو سمحت فضلك اكتب حط خل خلي حاليا اول ثاني حصه فصل اثنين ثلاثه ' +
    'اربعه واحد احد طالبين شخص شي هذا هذي هذول نفس اضف ضيف زيد نسيت امسح احذف شيل شل الغ الغي استثن ازل حاضر حاضرين حاضرون موجود موجودين وصل حضر حضروا جا جاء ' +
    'كل كلهم جميع جميعهم كامل كاملين مكتمل مكتملين باقي باقين بقيه تحضير مو مب موب مش ليس الان اوف اممم اه بركه');
  const approve = w => YES.has(w) || /عتم(د|اد)/.test(w);
  const isStop = w => FILLER.has(w) || NO.has(w) || approve(w);

  const prep = text => norm(text.replace(/\b(ok|okay|yes)\b/gi, ' تمام ').replace(/\bno\b/gi, ' لا '))
    .replace(/(^| )(?:لا مشكله|ما في مشكله|ما فيه مشكله|مافي مشكله|لا باس|لا غير|لا تغيير|بدون تعديل|ما عليك)(?= |$)/g, '$1')
    .replace(/(^| )(?:ما|لم|مو|مب|موب|مش|ليس) (?:حضر|حضرت|تحضر|وصلت|جات|جت|حاضره|موجوده|داومت|يحضر|حضروا|يحضروا|جا|جاء|وصل|يجي|موجود|موجودين|حاضر|حاضرين|داوم)(?= |$)/g, '$1غايب')
    .replace(/(^| )(?:مو|مب|موب|مش|ليس) (?:غايب|غايبه|غايبات|غايبين)(?= |$)/g, '$1حاضر')
    .replace(/\s+/g, ' ').trim();

  // فرق حرف واحد مقبول في الأسماء الطويلة فقط (سعد وسعيد شخصان)
  function near(a, b) {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
  }

  const parts = name => norm(name).split(' ').map(key);

  // approving: في سؤال الاعتماد «زين» تعني موافق، لا الطالب زين
  function findNames(t, names, approving) {
    const all = names.map((name, id) => ({ id, p: parts(name) }));
    const exact = w => all.filter(s => s.p[0] === w);
    const family = w => all.filter(s => s.p.at(-1) === w); // العائلة فقط: اسم الأب وحده لا يدل على الطالب
    const words = t.split(' ').filter(Boolean);
    const groups = [], unknown = [];
    let afterName = false, guessed = false;

    for (let i = 0; i < words.length; i++) {
      let w = key(words[i]), joined = false;
      const stop = x => isStop(x) && (!exact(x).length || (approving && approve(x)));
      if (stop(w)) { afterName = false; continue; }
      let c = exact(w);
      if (!c.length && w[0] === 'و' && w.length > 2) {
        const rest = key(w.slice(1));
        if (stop(rest)) { afterName = false; continue; }
        if (exact(rest).length || !all.some(s => near(s.p[0], w))) { w = rest; joined = true; c = exact(w); }
      }
      const raw = joined ? words[i].slice(1) : words[i];
      if (!c.length) { c = all.filter(s => near(s.p[0], w)); guessed ||= c.length > 0; }
      if (!c.length && afterName && !joined) { // «خالد الشهري» ولا يوجد خالد بهذه العائلة
        unknown.push(groups.pop().said + ' ' + raw);
        afterName = false;
        continue;
      }
      if (!c.length) c = family(w);
      if (!c.length) { unknown.push(raw); afterName = false; continue; }
      let said = raw;
      while (i + 1 < words.length) {
        const next = key(words[i + 1]);
        const n = c.filter(s => s.p.slice(1).some(x => near(x, next)));
        if (!n.length) break;
        c = n; said += ' ' + words[++i];
      }
      groups.push({ said, ids: c.map(s => s.id) });
      afterName = true;
    }
    return {
      found: [...new Set(groups.filter(g => g.ids.length === 1).map(g => g.ids[0]))],
      ambiguous: groups.filter(g => g.ids.length > 1).map(g => g.ids),
      unknown, guessed
    };
  }
  const named = r => r.found.length + r.ambiguous.length > 0;

  // آخر كلمة حاسمة هي المعتبرة: «لا خلاص اعتمد» نعم، و«نعم لا لا» لا، و«لا تعتمد» لا
  function decide(t) {
    let d = null, prev = '';
    for (const word of t.split(' ')) {
      let w = key(word);
      if (!approve(w) && !NO.has(w) && w[0] === 'و') w = key(w.slice(1));
      if (approve(w)) d = NEG.has(prev) && !/^(خلاص|تمام|طيب)$/.test(w) ? 'no' : 'yes';
      else if (NO.has(w)) d = 'no';
      prev = w;
    }
    return d;
  }
  // أمر صريح بالإنهاء ضمن الجملة نفسها: «غائب أحمد، اعتمد»
  const commits = t => decide(t) === 'yes' && t.split(' ').some(w => /عتم(د|اد)/.test(w) || SEND.has(key(w)));

  // none | names | unclear
  function parseAbsent(t, names) {
    const unclear = { type: 'unclear' };
    let head = '', tail = t;
    const split = (has(t, ALL) && t.match(new RegExp('^(.*?(?:' + PRESENT + ')) (?:بس |لكن |ما ?عدا |عدا |الا |غير |سوي )?(.+)$'))) ||
      t.match(/^(.*?)(?:^| )(?:ما عدا|ماعدا|عدا|الا|غير|سوي) (.+)$/);
    if (split && (named(findNames(split[2], names)) || /(^| )(عدا|ماعدا|الا|غير|سوي) /.test(t))) { head = split[1]; tail = split[2]; }
    tail = tail.replace(/^(?:ما عدا|ماعدا|عدا|الا|غير|سوي) /, '');
    const r = findNames(tail, names);
    if (head) return (has(head, ABSENT) && has(head, ALL)) || has(tail, PRESENT + '|' + NOT) || (!named(r) && !r.unknown.length)
      ? unclear : { type: 'names', ...r };
    const nobody = has(t, NOBODY), everyone = has(t, ALL);
    if (named(r)) return nobody || everyone || has(t, PRESENT + '|' + NOT) ? unclear : { type: 'names', ...r };
    if (nobody) return has(t, PRESENT) ? unclear : { type: 'none' };
    if (everyone || has(t, PRESENT)) return has(t, ABSENT + '|' + NOT) || r.unknown.length ? unclear : { type: 'none' };
    if (r.unknown.length) return { type: 'names', ...r };
    return !has(t, ABSENT) && decide(t) ? { type: 'none' } : unclear; // «لا» أو «اعتمد» جواباً عن «من الغائب؟»
  }

  function choose(t, ids, names) {
    if (has(t, 'كلهم|الاثنين|كلاهما|الاثنان|كلهم')) return ids;
    const words = t.split(' ').map(key);
    const score = ids.map(id => parts(names[id]).filter(p => words.some(w => near(w, p))).length);
    const max = Math.max(...score);
    if (max && score.filter(s => s === max).length === 1) return [ids[score.indexOf(max)]];
    const n = words.some(w => w === 'اول') ? 0 : words.some(w => w === 'ثاني') ? 1 : words.some(w => w === 'ثالث') ? 2 : -1;
    return ids[n] === undefined ? null : [ids[n]];
  }

  function settle(c) {
    const queue = c.queue.filter(ids => !ids.every(id => c.absent.includes(id)));
    const state = queue.length ? 'choose' : c.commit && !c.unknown.length && !c.guessed ? 'saved' : 'confirm';
    return { ...c, queue, state, unclear: false };
  }
  const merge = (a, b) => [...new Set([...a, ...b])];

  // الحوار: ask ثم choose عند تشابه الأسماء ثم confirm ثم saved
  function reply(c, text, names) {
    const t = prep(text), unclear = { ...c, unclear: true };
    if (!t) return unclear;
    const commit = commits(t);

    if (c.state === 'choose') {
      const ids = choose(t, c.queue[0], names);
      return ids ? settle({ ...c, absent: merge(c.absent, ids), queue: c.queue.slice(1), commit: c.commit || commit }) : unclear;
    }

    if (c.state === 'ask') {
      const r = parseAbsent(t, names);
      if (r.type === 'unclear') return unclear;
      if (r.type === 'none') return settle({ ...c, absent: [], queue: [], unknown: [], guessed: false, commit: commit && has(t, ALL + '|' + NOBODY + '|' + PRESENT) });
      return settle({ ...c, absent: r.found, queue: r.ambiguous, unknown: r.unknown, guessed: r.guessed, commit });
    }

    // confirm: موافقة، أو رفض، أو تعديل
    const fix = t.match(new RegExp('^(.+) (?:' + NOT + ') (.+)$'));
    if (fix) {
      const a = findNames(fix[1], names, true), b = findNames(fix[2], names, true);
      const drop = b.ambiguous.map(ids => ids.filter(id => c.absent.includes(id))).filter(x => x.length === 1).flat();
      if (named(a) && named(b)) return settle({ ...c, absent: merge(c.absent, a.found).filter(id => !b.found.includes(id) && !drop.includes(id)),
        queue: a.ambiguous, unknown: [], guessed: a.guessed || b.guessed, commit });
    }
    const r = findNames(t, names, true);
    if (!named(r)) {
      if (has(t, NOBODY) && !has(t, PRESENT) || has(t, ALL) && has(t, PRESENT) && !has(t, ABSENT + '|' + NOT) && !r.unknown.length)
        return settle({ ...c, absent: [], queue: [], unknown: [], guessed: false, commit });
      const d = decide(t);
      if (d === 'yes') return { ...c, state: 'saved', unclear: false };
      if (d === 'no') return { ...c, state: 'ask', absent: [], queue: [], unknown: [], guessed: false, commit: false, unclear: false };
      return r.unknown.length && has(t, ABSENT + '|' + ADD) ? settle({ ...c, unknown: r.unknown, commit: false }) : unclear;
    }
    if (has(t, REMOVE + '|' + PRESENT) && !has(t, ABSENT)) {
      if (has(t, ALL)) return reply({ ...c, state: 'ask' }, text, names);
      const ids = r.ambiguous.map(g => g.filter(id => c.absent.includes(id)));
      if (ids.some(g => g.length !== 1)) return unclear;
      const gone = merge(r.found, ids.flat());
      return settle({ ...c, absent: c.absent.filter(id => !gone.includes(id)), unknown: [], guessed: r.guessed, commit });
    }
    const replace = /^(لا|خطا|غلط) /.test(t) && !has(t, ADD) || has(t, ALL);
    const known = [], queue = [];
    for (const g of r.ambiguous) {
      const mine = g.filter(id => c.absent.includes(id));
      if (mine.length === 1 && !replace) known.push(...mine); else queue.push(g);
    }
    const absent = merge(replace ? [] : c.absent, [...r.found, ...known]);
    const same = !queue.length && absent.length === c.absent.length && absent.every(id => c.absent.includes(id));
    return settle({ ...c, absent, queue, unknown: r.unknown, guessed: r.guessed, commit: commit || (same && decide(t) === 'yes') });
  }

  // المتصفح يقترح عدة قراءات للصوت: نأخذ أوضحها، ولا نعتمد أسماء من قراءة بديلة دون سؤال
  function hear(c, readings, names) {
    let best = null, low = Infinity;
    readings.forEach((text, i) => {
      const r = reply(c, text, names);
      const cost = (r.unclear ? 100 : r.unknown.length * 10) + i;
      if (cost < low) { low = cost; best = i && r.state === 'saved' && String(r.absent) !== String(c.absent) ? { ...r, state: 'confirm' } : r; }
    });
    return best;
  }

  const start = (absent = []) => ({ state: 'ask', absent, queue: [], unknown: [], guessed: false, commit: false, unclear: false });
  const api = { start, hear, prep, findNames };
  if (typeof module !== 'undefined') module.exports = api; else root.Match = api;
})(this);
