// قائمة دروس كتاب المعلم لكل مادة وصف. من صورة الفهرس أو من كتابته، وتبقى على الجهاز.
(function (root) {
  const key = me => (me.subject || '') + '|' + (me.grade || '');
  const all = () => { try { return JSON.parse(localStorage.books || '{}'); } catch { return {}; } };
  const get = me => { const l = all()[key(me)]; return Array.isArray(l) ? l : []; };
  const set = (me, list) => { const a = all(); a[key(me)] = list; if (!list.length) delete a[key(me)]; localStorage.books = JSON.stringify(a); };
  // سطر لكل درس، بلا نقاط الفهرس ورقم الصفحة في آخره
  const parse = t => [...new Set(String(t).split('\n').map(s => s.replace(/[\u200e\u200f]/g, '').replace(/^[\s•*\-–]+/, '').replace(/\s*(\.{2,}|…+|\t)\s*[\d٠-٩]*\s*$/, '').replace(/\s+/g, ' ').trim().slice(0, 120)).filter(s => s.length > 1))].slice(0, 150);
  const api = { key, get, set, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.Books = api;
})(globalThis);
