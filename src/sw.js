/* Grimwood.Party service worker: makes the game installable, loads it fast and lets single player work offline.
   The page itself is fetched network-first (so updates arrive at once); assets are cache-first. */
const VERSION = '__VERSION__', CACHE = 'grimwood-' + VERSION;
// the recordings (under six megabytes) stay from one version of the game to the next: their address ends in their own checksum
const SOUND = 'grimwood-sound', isSound = u => u.pathname.startsWith('/assets/audio/') && u.search;
// so do the other files of the game (models, pictures): kept with the checksum of what is in them (HASH, from scripts/build.mjs), so
// a new version fetches only what did change, and the pictures of the menus are there at once and never behind the big files
const KEPT = 'grimwood-kept', HASH = {/*__HASH__*/};
const keptKey = u => { const h = HASH[u.pathname.slice(1)]; return h ? u.origin + u.pathname + (u.search ? u.search + '&' : '?') + 'h=' + h : '' };
// kept only when it is what HASH says: an old copy the browser still had, or a file of the next version, would stay for good. It takes
// the place of the one before
const keepIt = async (k, url, r) => {
  const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (!sum.startsWith(HASH[url.pathname.slice(1)])) return;
  for (const q of await k.keys()) if (new URL(q.url).pathname === url.pathname) await k.delete(q);
  await k.put(keptKey(url), r);
};
// what this version has no use for goes
const keptTidy = async () => { const k = await caches.open(KEPT); for (const q of await k.keys()) { const u = new URL(q.url); if (HASH[u.pathname.slice(1)] !== u.searchParams.get('h')) await k.delete(q); } };
const CORE = ['index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-32.png', 'icons/badge-96.png', 'favicon.ico'];
self.addEventListener('install', e => {
  // cache: 'reload' so a new version never copies stale files out of the browser's own cache
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('grimwood-') && k !== CACHE && k !== SOUND && k !== KEPT).map(k => caches.delete(k)))).then(keptTidy).catch(() => {}).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/ws')) return;
  // version checks and health checks always go to the network
  if (url.pathname === '/version.json' || url.pathname === '/healthz' || url.pathname === '/sw.js') return;
  const page = req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html');
  if (page) {
    e.respondWith(fetch(req, {cache: 'no-store'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put('index.html', c)); } return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  if (isSound(url)) {
    e.respondWith(caches.open(SOUND).then(k => k.match(req).then(hit => hit || fetch(req).then(r => {
      // a new recording takes the place of the one it replaces
      if (r.status === 200) { const c = r.clone(); k.keys().then(L => Promise.all(L.filter(q => new URL(q.url).pathname === url.pathname).map(q => k.delete(q)))).then(() => k.put(req, c)).catch(() => {}); }
      return r;
    }))));
    return;
  }
  const kept = keptKey(url);
  if (kept) {
    e.respondWith(caches.open(KEPT).then(k => k.match(kept).then(hit => hit || fetch(req, {cache: 'no-cache'}).then(r => {
      if (r.status === 200) e.waitUntil(keepIt(k, url, r.clone()).catch(() => {}));
      return r;
    }))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req, {cache: 'no-cache'}).then(r => {
    if (r.ok && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname.endsWith('.webmanifest'))) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
    return r;
  })));
});

/* what the page had fetched before there was a service worker (its first visit): taken over from the browser's own cache, never
   from the network, so the second visit starts from the device and playing without a connection works (99-boot) */
self.addEventListener('message', e => {
  if (!e.data || e.data.gw !== 'keep' || !Array.isArray(e.data.L)) return;
  e.waitUntil(caches.open(KEPT).then(async k => {
    for (const u of e.data.L.slice(0, 80)) try {
      const url = new URL(u), key = url.origin === location.origin && keptKey(url); if (!key || await k.match(key)) continue;
      const r = await fetch(u, {cache: 'only-if-cached', mode: 'same-origin'}); if (r.status === 200) await keepIt(k, url, r);
    } catch (x) {}
  }));
});

/* ---------- notifications from friends (Web Push; server/social.js sends them) ----------
   The text is made here from what the server sends ({k: inv|req|play|on|test, n: name, c: game code, id, fc, yes}).
   Names go through the same family-friendly filter as in the game when the player has it on (ff). */
/*__FILTER__*/
const swName = (n, ff) => { let s = String(n || '').slice(0, 40); try { s = ff === false ? limitText(s, NAME_MAX) : ffFilter(limitText(s, NAME_MAX)) } catch (e) {} return s || 'A friend' };
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {} } catch (x) {}
  const n = swName(d.n, d.ff), code = /^[A-Z0-9]{4}$/.test(String(d.c)) ? d.c : '';
  let title = 'Grimwood.Party', body = '', url = './', actions = [], tag = 'gw';
  /* the game: the name somebody typed for it and who hosts it, else its host's night. own: the friend it is about hosts it */
  const gTitle = () => String(d.gn || '').replace(/[<>]/g, '').slice(0, 24);
  const gName = () => { const gn = gTitle(), h = d.h ? swName(d.h, d.ff) : ''; return gn ? gn + (h ? ', hosted by ' + h : '') : h ? h + "'s night" : '' };
  /* an open game has no code to show (it is joined by link or from the list): d.o */
  const cw = code && !d.o ? ' (' + code + ')' : '';
  if (d.k == 'inv') { title = n + ' invited you'; body = d.own ? (d.gn ? gTitle() : 'Tap to join their game') + cw + (d.gn ? ', their game. Tap to join.' : '.') : gName() ? gName() + cw + '. Tap to join.' : 'Tap to join the game' + cw + '.'; url = code ? './?join=' + code : './?fr=1'; tag = 'inv' + code; actions = [{action: 'join', title: 'Join'}] }
  else if (d.k == 'req' && d.yes) { title = n + ' accepted your friend request'; body = 'You will see when they are online.'; url = './?fr=1'; tag = 'yes' + d.id }
  else if (d.k == 'req') { title = n + ' wants to be friends'; body = 'Tap to answer.'; url = './?fr=1'; tag = 'req' + d.id; actions = [{action: 'accept', title: 'Accept'}] }
  /* one notification per game, however many friends are in it ("Bram and 2 others are in Dov's game"); a later friend
     going in replaces it quietly (quiet: no second buzz) */
  else if (d.k == 'play') {
    const more = Math.max(0, Math.min(11, +d.more || 0)), who = more ? n + (more == 1 ? ' and 1 other' : ' and ' + more + ' others') : n;
    title = d.own && !more ? who + (d.g == 'night' ? ' is hosting a game' : ' opened a game') : who + (more ? ' are' : ' is') + (d.g == 'night' ? ' in the woods' : ' in a lobby');
    body = (d.own && !more ? (d.gn ? gTitle() + '. ' : '') : (gName() || 'A game') + '. ') + (d.g == 'night' ? 'Tap to join them.' : 'Join before the night starts.');
    url = code ? './?join=' + code : './?fr=1'; tag = 'play' + (code || d.id); actions = code ? [{action: 'join', title: 'Join'}] : [];
  }
  else if (d.k == 'on') { title = n + ' is online'; body = 'Open the game to play together.'; url = './?fr=1'; tag = 'on' + d.id }
  else if (d.k == 'test') { title = 'Notifications are on'; body = 'Your friends can reach you here, even with the game closed.'; url = './?fr=1'; tag = 'test' }
  else return;
  const say = () => self.registration.showNotification(title, {body, tag, renotify: !d.quiet, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: {url, id: d.id || '', k: d.k, n}, actions});
  /* the game is open and on the screen: it shows such things itself, and nothing may ring during a night. (A message sent
     while the phone was off arrives late, just as they start to play.) */
  e.waitUntil(d.k == 'test' ? say() : self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(L => {
    if (!L.some(c => c.visibilityState == 'visible' && c.url.startsWith(self.registration.scope))) return say();
  }));
});
self.addEventListener('notificationclick', e => {
  const N = e.notification, d = N.data || {}; N.close();
  let url = d.url || './';
  if (e.action == 'accept' && d.id) url = './?facc=' + encodeURIComponent(d.id);
  const target = new URL(url, self.registration.scope);
  if (d.n && target.searchParams.has('join')) target.searchParams.set('n', d.n);
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(L => {
    /* the game is open: bring it forward and tell it what was tapped; otherwise open it at the link */
    const w = L.find(c => c.url.startsWith(self.registration.scope));
    if (w) { w.postMessage({gw: 'open', q: target.search}); return w.focus() }
    return self.clients.openWindow(target.href);
  }));
});
