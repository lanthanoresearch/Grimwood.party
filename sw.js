/* Grimwood Party service worker: makes the game installable, loads it fast and lets single player work offline.
   The page itself is fetched network-first (so updates arrive at once); assets are cache-first. */
const VERSION = '222d9484c141', CACHE = 'grimwood-' + VERSION;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png?v=dd8b9756', 'icons/icon-512.png?v=dd8b9756', 'icons/favicon-32.png?v=dd8b9756', 'favicon.ico'];
self.addEventListener('install', e => {
  // cache: 'reload' so a new version never copies stale files out of the browser's own cache
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('grimwood-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/ws')) return;
  // version checks and health checks always go to the network
  if (url.pathname === '/version.json' || url.pathname === '/healthz' || url.pathname === '/sw.js') return;
  const page = req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html');
  if (page) {
    e.respondWith(fetch(req, {cache: 'no-store'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put('index.html', c)); } return r; })
      .catch(() => caches.match('index.html').then(r => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req, {cache: 'no-cache'}).then(r => {
    if (r.ok && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname.endsWith('.webmanifest'))) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
    return r;
  })));
});
