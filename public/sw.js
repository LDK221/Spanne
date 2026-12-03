// Service Worker für Spanne: macht die Seite schneller und offline spielbar und zeigt die tägliche Erinnerung an.
// Programmcode und Seite: erst Netz (damit Updates sofort ankommen), offline aus dem Zwischenspeicher.
// Schriften, Fotos und Symbole: aus dem Zwischenspeicher, weil sie sich nicht ändern.
const CACHE = 'spanne-v7';
const CORE = ['/', '/style.css', '/fonts.css', '/app.js', '/questions.js', '/questions_w5.js', '/questions_w7.js', '/questions_w8a.js', '/questions_w8b.js', '/questions_w8c.js', '/questions_w9d.js', '/questions_w9e.js', '/questions_w10f.js', '/questions_w10g.js', '/questions_w10h.js', '/questions_w10i.js', '/i18n.js', '/photos.js', '/icon-192.png', '/manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('spanne-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/ws' || url.pathname.startsWith('/admin')) return;
  const immutable = /\.(woff2|jpg|jpeg|png|webp)$/.test(url.pathname);
  if (immutable) {
    const net = () => fetch(req).then(res => { if (res.ok && res.status === 200 && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; });
    e.respondWith(caches.match(req).then(hit => hit || net().catch(() => new Promise(r => setTimeout(r, 800)).then(net))));
    return;
  }
  const key = req.mode === 'navigate' && url.pathname === '/' ? '/' : req;
  e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return res; })
    .catch(() => caches.match(key).then(hit => hit || (req.mode === 'navigate' ? caches.match('/') : undefined))));
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Spanne', { body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', data: { url: d.url || '/' }, tag: 'spanne-daily' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.location.origin)) { c.focus(); return c.navigate ? c.navigate(url) : null; }
    return self.clients.openWindow(url);
  }));
});
