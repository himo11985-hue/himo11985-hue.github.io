// يفتح التطبيق بلا إنترنت من آخر نسخة، ويأخذ الأحدث عند توفره.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mp3')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open('app').then(x => x.put(u.pathname, c))); } return r; })
    .catch(async () => await caches.match(u.pathname) || Response.error()));
});
