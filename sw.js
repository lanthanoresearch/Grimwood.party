/* Grimwood.Party service worker: makes the game installable, loads it fast and lets single player work offline.
   The page itself is fetched network-first (so updates arrive at once); assets are cache-first. */
const VERSION = '0eb7b3f44ea2', CACHE = 'grimwood-' + VERSION;
// the recordings (under six megabytes) stay from one version of the game to the next: their address ends in their own checksum
const SOUND = 'grimwood-sound', isSound = u => u.pathname.startsWith('/assets/audio/') && u.search;
// so do the other files of the game (models, pictures): kept with the checksum of what is in them (HASH, from scripts/build.mjs), so
// a new version fetches only what did change, and the pictures of the menus are there at once and never behind the big files
const KEPT = 'grimwood-kept', HASH = {'assets/games/ballpit-1.webp': '6d109b665d', 'assets/games/ballpit-2.webp': 'f1adea41c6', 'assets/games/ballpit-3.webp': '3b62707dcc', 'assets/games/ballpit-icon.webp': '9d4770a149', 'assets/games/visualsuffering-1.webp': '392cde8a4b', 'assets/games/visualsuffering-2.webp': '62a122e6f3', 'assets/games/visualsuffering-3.webp': '52f6d8f554', 'assets/games/visualsuffering-icon.webp': '7c62002657', 'assets/models/face.webp': 'ffdf389040', 'assets/models/faces.bin': 'd59419c090', 'assets/models/farm.bin': '2a024c3ba9', 'assets/models/farm_c.webp': '62e4c072a9', 'assets/models/farm_n.webp': '3d7f8e36f6', 'assets/models/feet.bin': '3acabf3fc7', 'assets/models/gear.bin': '884a36c22a', 'assets/models/gear_c.webp': '704cb40aba', 'assets/models/gear_n.webp': 'e23f6b5bd4', 'assets/models/hands.bin': 'f90bf51c95', 'assets/models/hands.webp': '3889af87ea', 'assets/models/house.bin': 'd2564717ae', 'assets/models/house_c.webp': '77e04102c1', 'assets/models/house_n.webp': '685a00eaed', 'assets/models/human.bin': '10cdf61e04', 'assets/models/wild.bin': 'bd7064ff20', 'assets/ui/things.webp': 'e8338e19eb'};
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
const CORE = ['index.html', 'manifest.webmanifest', 'icons/icon-192.png?v=a271196e', 'icons/icon-512.png?v=a271196e', 'icons/favicon-32.png?v=a271196e', 'icons/badge-96.png?v=a271196e', 'favicon.ico'];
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
/* ===== Text limits and the family-friendly display filter =====
   limitText(s, n): what any typed text is cut down to before it is sent, shown or stored: no control or
   zero-width characters, runs of whitespace collapsed, trimmed, at most n characters.
   cleanText(s): what other people's text looks like on YOUR screen. With family-friendly mode on (S.ff, on
   unless turned off; always on under 18) slurs, hate terms and strong profanity are shown as dashes. Nothing is ever blocked
   from being sent: the filter only changes what the viewer sees.
   Detection sees through letter/number swaps, repeats, separators between letters, Unicode look-alikes,
   accents, full-width letters and zero-width characters, and finds words inside other words, with an
   allowlist of innocent words that contain a blocked fragment (the Scunthorpe problem).
   The word lists are base64 so this file stays readable. Entries ending in "=" only count as a whole word
   (plus endings like -s, -ed, -ing); the rest are also caught inside longer words. */
const NAME_MAX = 14, TITLE_MAX = 24, CHAT_MAX = 160;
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
const familyOn = () => typeof S == 'undefined' || !S || S.ff !== false || typeof ageMinor == 'function' && ageMinor();   // always for players under 18 (80b-age)
function cleanText(s, n = 200) { const t = limitText(s, n); return familyOn() ? ffFilter(t) : t }
const cleanName = s => cleanText(s, NAME_MAX), cleanTitle = s => cleanText(s, TITLE_MAX);

/* ===== Personal details never go out in chat (owner msg 87) =====
   piiFind(s) -> null, or {k, why}: the first personal detail found in what someone is about to send, where k is
   'phone' (seven or more digits in a row, also typed as words or with spaces, dots and dashes between them; covers
   card numbers, ID numbers and IP addresses), 'email', 'address' (a street address or a postcode), 'link' (web
   addresses), or 'contact' (a handle on another app: "add me on snap", "@someone", name#1234).
   The page checks before sending (game chat, and friend messages before they are encrypted); the server checks
   game chat again (server/chat.js loads this file). Not foolproof, and it does not try to be: it stops the easy
   ways and most of the tricks (spelled-out digits, spaced letters, "at" and "dot"). */
const PII_WHY = {phone: 'a phone number or another long number', email: 'an email address', address: 'a home address', link: 'a web link', contact: 'a way to reach someone on another app'};
const PII_NUM = {zero: '0', oh: '0', o: '0', none: '', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12'};
const PII_TLD = 'com|net|org|io|gg|co|me|tv|xyz|app|dev|ly|be|uk|us|ca|de|fr|ru|au|info|biz|link|site|online|club|live|edu|gov|to|cc|ai|ws|top|fun|shop|store|onion';
const PII_DOMAIN = new RegExp('\\b[a-z0-9-]{2,}\\.(?:[a-z0-9-]+\\.)*(?:' + PII_TLD + ')(?![a-z0-9])');
const PII_APPS = 'snap\\s*chat|snap|sc|insta\\s*gram|insta|ig|discord|disc|dc|tik\\s*tok|tt|whats\\s*app|wa|telegram|tg|kik|facebook|fb|messenger|twitter|twt|reddit|steam|xbox|xbl|psn|playstation|skype|wechat|line|signal|roblox|twitch|youtube|yt|threads|bereal|venmo|cash\\s*app|paypal|email|mail|number|cell|phone|mobile';
function piiFind(s) {
  const raw = String(s ?? '');
  if (!raw.trim()) return null;
  /* one plain lowercase copy: look-alikes and full-width letters to ASCII, accents off, invisible characters out */
  let t = Array.from(raw.normalize('NFKC').replace(FF_INVIS, '')).map(c => { const b = c.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase(); return FF_HOMO[b] ?? b }).join('');
  t = t.replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\uff0e\u3002\u2024]/g, '.').replace(/[\uff20\uFE6B]/g, '@');
  /* letters typed apart ("j o h n", "5 5 5") are joined for the checks below */
  const joined = t.replace(/\b([a-z0-9@.])\s(?=[a-z0-9@.]\b)/g, '$1');
  const hit = k => ({k, why: PII_WHY[k]});
  for (const u of [t, joined]) {
    /* "at" and "dot" written out, with or without brackets */
    const e = u.replace(/\s*[([{<]\s*(at|@)\s*[)\]}>]\s*|\s+at\s+(?=[a-z0-9-]+\s*(\.|dot|\(dot\)|\[dot\])|gmail|yahoo|hotmail|outlook|icloud|aol|proton|gmx|live\b|msn)/g, '@')
      .replace(/\s*[([{<]\s*(dot|\.)\s*[)\]}>]\s*|\s+dot\s+/g, '.').replace(/\s*@\s*/g, '@').replace(/\s*\.\s*(?=[a-z])/g, '.');
    if (/[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/.test(e)) return hit('email');
    if (/[a-z0-9._%+-]+@(gmail|g\s*mail|yahoo|hotmail|outlook|icloud|aol|proton(mail)?|gmx|live|msn|ymail|me)\b/.test(e)) return hit('email');
    /* web addresses (the game's own is fine) */
    const nl = e.replace(/(https?:\/\/)?(www\.)?grimwood\.party\S*/g, ' ');
    if (/\bhttps?:\/\/|\bwww\.[a-z0-9-]/.test(nl) || PII_DOMAIN.test(nl)) return hit('link');
  }
  /* long numbers: digits and number words in a row, with separators between them */
  const tok = t.replace(/[^a-z0-9@#]+/g, ' ').trim().split(' ');
  let run = '', best = '';
  for (const w of tok) {
    const d = /^\d+$/.test(w) ? w : Object.hasOwn(PII_NUM, w) && !((w == 'o' || w == 'oh') && !run) ? PII_NUM[w] : null;
    if (d != null) { run += d; if (run.length > best.length) best = run } else run = '';
  }
  if (best.length >= 7) return hit('phone');
  /* a digit with letters swapped in (O for 0, l for 1) inside a long number: 555-O1O1-222 */
  const swapped = t.replace(/(?<=\d[\s.-]?)[oO](?=[\s.-]?[\dO])|(?<=\d[\s.-]?)[lI|](?=[\s.-]?\d)/g, m => /[oO]/.test(m) ? '0' : '1');
  if ((swapped.match(/\d/g) || []).length >= 7 && /\d[\d\s().+\-\/]{8,}\d/.test(swapped)) return hit('phone');
  /* street addresses: a house number, up to four words, and a street word */
  if (/\b\d{1,6}[a-z]?\s+(?:[a-z0-9.'-]+\s+){0,4}(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|court|ct|way|place|pl|terrace|ter|circle|cir|highway|hwy|parkway|pkwy|crescent|cres|close|grove|gardens|square|sq|trail|trl|pike|alley|row|mews)\b\.?/.test(t)) return hit('address');
  if (/\b(apt|apartment|suite|unit|flat|po box|p\.o\. box)\s*#?\s*\d+/.test(t)) return hit('address');
  if (/\b(i live|my house|my address|address is|i stay)\b[^.!?]{0,30}\b\d{1,6}\b/.test(t)) return hit('address');
  /* postcodes: UK (SW1A 1AA), Canada (K1A 0B1); US ZIP only next to a state or "zip" */
  if (/\b[a-z]{1,2}\d[a-z\d]?\s+\d(?!am\b|pm\b|nd\b|rd\b|th\b|st\b)[a-z]{2}\b/.test(t)) return hit('address');
  if (/\b[a-z]\d[a-z]\s?\d[a-z]\d\b/.test(t)) return hit('address');
  if (/\b(zip|postcode|post code|postal code|zip code)\b[^a-z]{0,6}\w+/.test(t)) return hit('address');
  /* handles on other apps */
  const apps = new RegExp('\\b(' + PII_APPS + ')\\b');
  if (apps.test(t) && /\b(add|follow|dm|msg|message|text|call|hmu|hit me up|my|me on|is|im|i'?m|username|user|handle|@|:)/.test(t) && /\b(add|follow|dm|msg|message|text|call|hmu|hit me up|my|me on|username|user|handle)\b|@\w|:\s*\w/.test(t)) {
    /* "my phone died", "my email" alone are not a handle: there has to be something that looks like one */
    if (/@[a-z0-9_.]{3,}|\b(add|follow|dm|msg|text|hmu|hit me up)\b.{0,12}\b(me|on)\b|\b(is|:)\s*[a-z0-9_.]*\d[a-z0-9_.]*\b|(snap|insta|ig|discord|tiktok|kik|telegram|whats\s*app|steam|xbox|psn|roblox|twitch)\b[^a-z0-9]{0,3}(is|:|@)?\s*[a-z0-9_.]{3,}/.test(t) && !/\b(no|not|dont|don't|never)\b.{0,10}\b(add|follow|dm|text)\b/.test(t)) return hit('contact');
  }
  if (/(^|\s)@[a-z0-9_.]{3,}/.test(t)) return hit('contact');
  if (/\b[a-z0-9_.]{2,32}#\d{4}\b/.test(t)) return hit('contact');
  return null;
}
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
  const say = () => self.registration.showNotification(title, {body, tag, renotify: !d.quiet, icon: 'icons/icon-192.png?v=a271196e', badge: 'icons/badge-96.png?v=a271196e', data: {url, id: d.id || '', k: d.k, n}, actions});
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
