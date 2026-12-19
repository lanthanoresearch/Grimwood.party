/* Grimwood.Party service worker: makes the game installable, loads it fast and lets single player work offline.
   The page itself is fetched network-first (so updates arrive at once); assets are cache-first. */
const VERSION = 'c2a4fd0ca055', CACHE = 'grimwood-' + VERSION;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png?v=a271196e', 'icons/icon-512.png?v=a271196e', 'icons/favicon-32.png?v=a271196e', 'icons/badge-96.png?v=a271196e', 'favicon.ico'];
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

/* ---------- notifications from friends (Web Push; server/social.js sends them) ----------
   The text is made here from what the server sends ({k: inv|req|play|on|test, n: name, c: game code, id, fc, yes}).
   Names go through the same family-friendly filter as in the game when the player has it on (ff). */
/* ===== Text limits and the family-friendly display filter =====
   limitText(s, n): what any typed text is cut down to before it is sent, shown or stored: no control or
   zero-width characters, runs of whitespace collapsed, trimmed, at most n characters.
   cleanText(s): what other people's text looks like on YOUR screen. With family-friendly mode on (S.ff, on
   unless turned off) slurs, hate terms and strong profanity are shown as dashes. Nothing is ever blocked
   from being sent: the filter only changes what the viewer sees.
   Detection sees through letter/number swaps, repeats, separators between letters, Unicode look-alikes,
   accents, full-width letters and zero-width characters, and finds words inside other words, with an
   allowlist of innocent words that contain a blocked fragment (the Scunthorpe problem).
   The word lists are base64 so this file stays readable. Entries ending in "=" only count as a whole word
   (plus endings like -s, -ed, -ing); the rest are also caught inside longer words. */
const NAME_MAX = 14, TITLE_MAX = 24, CHAT_MAX = 120;
const FF_BLOCK = 'bmlnZ2VyLG5pZ2dhLG5pZ2dhaCxuaWdndWgsbmlnZyxuaWdsZXQsa2lrZSx3ZXRiYWNrLHJhZ2hlYWQsdG93ZWxoZWFkLGppZ2Fib28semlwcGVyaGVhZCxwaWNrYW5pbm55LGdvbGxpd29nLHNwZWFyY2h1Y2tlcixqdW5nbGVidW5ueSxwb3JjaG1vbmtleSxjaGluZ2Nob25nLHNhbmRuaWdnZXIsamV3Ym95LG5hemksaGl0bGVyLGtrayxzaWVnaGVpbCx3aGl0ZXBvd2VyLGdhc3RoZWpld3MsaGVpbD0sZmFnZ290LGZhZz0sZmFncz0scmV0YXJkLHRyYW5ueT0sZHlrZT0sZnVjayxmdWssZmNrPSxmY3VrLHBodWNrLGZ2Y2ssc2hpdCxjdW50LGFzc2hvbGUsYXJzZWhvbGUsYml0Y2gsYmFzdGFyZCx3aG9yZSxzbHV0LHR3YXQsd2Fuayxjb2Nrc3Vja2VyLGRpY2toZWFkLGNvY2s9LHB1c3N5PSxjdW09LGppenosZGlsZG8scmFwZT0scmFwaXN0LHBpc3MscHJpY2s9LHBvcm4sYW5hbD0scGVuaXMsdmFnaW5hLHRpdHM9LHRpdHRpZXMsYXNzPSxhcnNlPSxib2xsb2NrcyxiZWxsZW5kLHNrYW5rLGNvb249LHNwaWM9LGNoaW5rPSxnb29rPSxwYWtpPSxiZWFuZXI9LHdvcD0sZGFnbz0sZ3lwcG89LG1vdGhlcmZ1Y2tlcg==';
const FF_ALLOW = 'c2N1bnRob3JwZSxuaWdnbGUsbmlnZ2xpbmcsbmlnZ2xlZCxuaWdnbGVzLG5pZ2dhcmQsbmlnZ2FyZGx5LHNuaWdnZXIsc25pZ2dlcmVkLHNuaWdnZXJpbmcsc2hpaXRha2Usc2hpdGFrZSx0aGVyYXBpc3QsdGhlcmFwaXN0cyxyZXRhcmRhbnQscmV0YXJkYXRpb24sc3dhbmssc3dhbmt5LGZ1a3VzaGltYSxwZW5pc3RvbmUscGlzc2Fycm8sY29ja3RhaWwscGVhY29jayxoYW5jb2NrLGNvY2twaXQsYW5hbHlzaXMsdGl0YW4sc3BpY2UsYXNzYXNzaW4sY2xhc3MscGFzcyxncmFzcyxiYXNzLGdsYXNzLG1hc3MsY2xhc3NpYyxhc3Npc3QsYXNzdW1lLHNjcmFwZSxncmFwZSxkcmFwZSxjdW1pbixjdWN1bWJlcixkb2N1bWVudCxjaXJjdW1zdGFuY2UsYWNjdW11bGF0ZSxhcnNlbmFsLGFyc2VuaWMsbmF6aXIsZGlja2VucyxoZWxsbyxzaGVsbCxidXR0ZXIsYnV0dG9uLHB1c3N5Y2F0LHNjdW1iYWcsc3BpY3ksc3BpY2VyLHNwaWNpZXIsY29ja3ksY29ja2VyLHdhbmtlbCxhc2hrZW5hemksYXNoa2VuYXppbSxiYWNrY291bnRyeSxoZWxsLGhlbGxzLGhlbGxpc2gsaGVsbGVy';

/* invisible and control characters: C0/C1 controls, soft hyphen, joiners, bidi controls, fillers, variation selectors, tags */
const FF_INVIS = /[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u2028-\u202F\u205F-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFFB]|\uDB40[\uDC00-\uDDEF]/g;
function limitText(s, n = NAME_MAX) {
  let t = String(s ?? '').replace(/[\t\n\r\v\f\u2028\u2029]/g, ' ').replace(FF_INVIS, '').replace(/[<>]/g, '');
  t = t.replace(/(\p{M}{2})\p{M}+/gu, '$1');            // no towers of stacked accents
  t = t.replace(/\s+/g, ' ').trim();
  const a = Array.from(t);
  return a.length > n ? a.slice(0, n).join('').trim() : t;
}

/* look-alike letters (Cyrillic, Greek, small caps, symbols) to the Latin letter they imitate */
const FF_HOMO = (() => {
  const m = {}, add = (from, to) => { for (let i = 0; i < from.length; i++) m[from[i]] = to[i] };
  add('авекмнорстухѕіјһԁԛԝёїɡ', 'abekmhopctyxsijhdqweig');
  add('αβγδεζηικμνοπρστυχωςϲ', 'abydezniknvonpotuxwcc');
  add('ᴀʙᴄᴅᴇɢʜɪᴊᴋʟᴍɴᴏᴘʀꜱᴛᴜᴠᴡʏᴢ', 'abcdeghijklmnoprstuvwyz');
  add('ı¡€£¢ƒ', 'iieecf');
  m['ß'] = 'ss'; m['æ'] = 'ae'; m['œ'] = 'oe'; m['ø'] = 'o'; m['đ'] = 'd'; m['ł'] = 'l'; m['ħ'] = 'h';
  return m;
})();
/* number and symbol swaps people use for letters */
const FF_LEET = {'0': 'o', '1': 'i', '2': 'z', '3': 'e', '4': 'a', '5': 's', '6': 'b', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i', '|': 'l', '+': 't', '(': 'c', '<': 'c', '[': 'c', '{': 'c', '¿': 'i'};
/* a letter in a pattern also matches the letters it is commonly swapped with */
const FF_CLS = {i: '[il]', l: '[li]', u: '[uv]', v: '[vu]'};
const ffPat = w => w.split('').map(c => (FF_CLS[c] || c) + '+').join('');
const FF_SUFFIX = /^(s|es|z|ed|d|ing|in|er|ers|y|ie|ies|ish|ty|o|os)?$/;
let FF_LISTS = null;
function ffLists() {
  if (FF_LISTS) return FF_LISTS;
  const dec = b => (typeof atob == 'function' ? atob(b) : Buffer.from(b, 'base64').toString()).split(',').filter(Boolean);
  FF_LISTS = {
    block: dec(FF_BLOCK).map(w => { const word = w.endsWith('='); const k = w.replace('=', ''); return {k, word, re: new RegExp(ffPat(k), 'y')} }),
    allow: dec(FF_ALLOW).map(k => new RegExp(k.split('').map(c => c + '+').join(''), 'g')),
  };
  return FF_LISTS;
}
/* turns text into a plain a-z skeleton; for every skeleton letter, which character of the text it came from
   and which "word" (run without separators) it belongs to */
/* symbols only stand in for a letter next to letters: "a$$" and "@ss" yes, but a closing "!" or a bracket is punctuation */
const FF_SYM_AFTER = '!¿(<[{', FF_SYM_BOTH = '|+';
function ffSkeleton(chars) {
  let sk = '', at = [], tok = [], t = 0, gap = true;
  const base = chars.map(ch => Array.from(ch.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()).map(c => FF_HOMO[c] ?? c).join(''));
  const isL = i => i >= 0 && i < base.length && /[a-z0-9@$]/.test(base[i]);
  chars.forEach((ch, i) => {
    const f = base[i];
    let out = '';
    for (const d of f) {
      if (FF_SYM_AFTER.includes(d) && !isL(i + 1)) continue;
      if (FF_SYM_BOTH.includes(d) && !(isL(i - 1) && isL(i + 1))) continue;
      const l = FF_LEET[d] ?? d; if (l >= 'a' && l <= 'z') out += l;
    }
    if (!out) { if (!gap) { t++; gap = true } return }
    gap = false;
    for (const c of out) { sk += c; at.push(i); tok.push(t) }
  });
  return {sk, at, tok};
}
/* the bare filter, always on; returns the text with each offending span replaced by dashes */
function ffFilter(s) {
  const chars = Array.from(String(s ?? ''));
  if (!chars.length) return '';
  const {sk, at, tok} = ffSkeleton(chars), L = ffLists(), n = sk.length, hit = new Uint8Array(chars.length);
  const tokStart = i => i == 0 || tok[i - 1] != tok[i];
  const mark = (a, b) => { for (let i = at[a]; i <= at[b]; i++) hit[i] = 1 };
  for (const e of L.block) {
    for (let i = 0; i < n; i++) {
      e.re.lastIndex = i; const m = e.re.exec(sk); if (!m) continue;
      let b2; const a = i, b = i + m[0].length - 1, one = tok[a] == tok[b];
      /* the rest of the word after the match may only be a plain ending (s, ed, ing...) for whole-word entries */
      let end = b; while (end < n - 1 && tok[end + 1] == tok[b]) end++;
      const tail = sk.slice(b + 1, end + 1);
      /* inside one word: innocent if an allowlisted word around it covers it (scunthorpe, cumin, spicy) */
      if (one) {
        let ws = a; while (ws > 0 && tok[ws - 1] == tok[a]) ws--;
        const word = sk.slice(ws, end + 1);
        let safe = false;
        for (const r of L.allow) { r.lastIndex = 0; let q; while ((q = r.exec(word))) { if (ws + q.index <= a && ws + q.index + q[0].length - 1 >= b) { safe = true; break } } if (safe) break }
        if (safe) continue;
      }
      if (!one || e.word) {
        // spread over several "words" (f u c k) or whole-word only: must start a word and end one
        if (!tokStart(a) || !FF_SUFFIX.test(tail)) continue;
        mark(a, end); i = end; continue;
      }
      if (FF_SUFFIX.test(tail)) b2 = end; else b2 = b;
      mark(a, b2); i = b2;
    }
  }
  /* hate numbers written as digits */
  const plain = chars.map(c => { const q = c.normalize('NFKC'); return q.length == 1 ? q : '_' }).join(''), num = /(^|[^0-9])(1\D{0,2}4\D{0,2}8\D{0,2}8)(?![0-9])/g;
  let m; while ((m = num.exec(plain))) for (let i = m.index + m[1].length; i < m.index + m[0].length; i++) hit[i] = 1;
  return chars.map((c, i) => hit[i] && !/\s/.test(c) ? '-' : c).join('');
}
/* other people's text as you should see it */
const familyOn = () => typeof S == 'undefined' || !S || S.ff !== false;
function cleanText(s, n = 200) { const t = limitText(s, n); return familyOn() ? ffFilter(t) : t }
const cleanName = s => cleanText(s, NAME_MAX), cleanTitle = s => cleanText(s, TITLE_MAX);
const swName = (n, ff) => { let s = String(n || '').slice(0, 40); try { s = ff === false ? limitText(s, NAME_MAX) : ffFilter(limitText(s, NAME_MAX)) } catch (e) {} return s || 'A friend' };
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {} } catch (x) {}
  const n = swName(d.n, d.ff), code = /^[A-Z0-9]{4}$/.test(String(d.c)) ? d.c : '';
  let title = 'Grimwood.Party', body = '', url = './', actions = [], tag = 'gw';
  if (d.k == 'inv') { title = n + ' invited you'; body = 'Tap to join their game' + (code ? ' (' + code + ')' : '') + '.'; url = code ? './?join=' + code : './?fr=1'; tag = 'inv' + code; actions = [{action: 'join', title: 'Join'}] }
  else if (d.k == 'req' && d.yes) { title = n + ' accepted your friend request'; body = 'You will see when they are online.'; url = './?fr=1'; tag = 'yes' + d.id }
  else if (d.k == 'req') { title = n + ' wants to be friends'; body = 'Tap to answer.'; url = './?fr=1'; tag = 'req' + d.id; actions = [{action: 'accept', title: 'Accept'}] }
  else if (d.k == 'play') { title = n + (d.g == 'night' ? ' is playing' : ' opened a lobby'); body = d.g == 'night' ? 'Join them in the woods.' : 'Join them before the night starts.'; url = code ? './?join=' + code : './?fr=1'; tag = 'play' + d.id; actions = code ? [{action: 'join', title: 'Join'}] : [] }
  else if (d.k == 'on') { title = n + ' is online'; body = 'Open the game to play together.'; url = './?fr=1'; tag = 'on' + d.id }
  else if (d.k == 'test') { title = 'Notifications are on'; body = 'Your friends can reach you here, even with the game closed.'; url = './?fr=1'; tag = 'test' }
  else return;
  e.waitUntil(self.registration.showNotification(title, {body, tag, renotify: true, icon: 'icons/icon-192.png?v=a271196e', badge: 'icons/badge-96.png?v=a271196e', data: {url, id: d.id || '', k: d.k, n}, actions}));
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
