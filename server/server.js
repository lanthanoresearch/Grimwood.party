// Grimwood.Party server.
// - Serves the game (index.html, the app manifest, the service worker, icons, assets).
// - /ws is a WebSocket relay: the host's browser runs the night, everyone else's browser talks to it
//   through here. The server never simulates anything, so one small CPU core is plenty.
// - Keeps a public list of open games and answers "does this code exist" instantly.
// - Keeps the accounts (one made automatically for every device), friends, presence, invites and push
//   notifications (social.js; data/accounts.json, data/vapid.json).
// - Who may come into a game, and the boots of people who killed a teammate (doors.js).
// - Game chat, end-to-end encrypted friend messages, voice signalling and TURN credentials, voices that cannot go straight
//   from player to player, reports (chat.js).
//
// Run:  PORT=8080 node server.js        (put Caddy or nginx in front of it for HTTPS)
// See docs/SERVER_SETUP.md for the full setup.
import http from 'node:http';
import {readFile, writeFile, rename, mkdir, stat} from 'node:fs/promises';
import {createHash, randomBytes} from 'node:crypto';
import {join, normalize, extname, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {WebSocketServer} from 'ws';
import {makeSocial} from './social.js';
import {makeChat, loadTitles} from './chat.js';
import {makeDoors} from './doors.js';
import {makeBoots} from './boots.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = normalize(process.env.GAME_ROOT || join(HERE, '..'));
const DATA = process.env.DATA_DIR || join(HERE, 'data');
const PORT = +process.env.PORT || 8080;
const HOST = process.env.BIND || '127.0.0.1';
const MAX_MSG = 1 << 20;            // a full match state for someone rejoining can be a few hundred KB
const ROOM_MAX = 16;                // sockets per room
const log = (...a) => console.log(new Date().toISOString(), ...a);

/* ---------------- static files ---------------- */
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ktx2': 'image/ktx2', '.woff2': 'font/woff2'};
// Only these top-level paths are public, so the server code and data are never served.
const PUBLIC = [/^\/index\.html$/, /^\/manifest\.webmanifest$/, /^\/sw\.js$/, /^\/version\.json$/, /^\/icons\/[\w.-]+$/, /^\/assets\/[\w./-]+$/, /^\/favicon\.ico$/, /^\/robots\.txt$/];
let indexCache = null;
async function indexHtml() {
  if (indexCache && Date.now() - indexCache.at < 5000) return indexCache.body;
  let s = await readFile(join(ROOT, 'index.html'), 'utf8');
  // Point the page at this server.
  s = s.replace(/<meta name="grimwood-server" content="[^"]*">/, '<meta name="grimwood-server" content="auto">');
  indexCache = {at: Date.now(), body: Buffer.from(s)};
  return indexCache.body;
}
async function serve(req, res) {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400).end(); return; }
  if (path === '/healthz') { res.writeHead(200, {'content-type': 'text/plain'}).end('ok ' + wss.clients.size); return; }
  // Caddy asks here before fetching an HTTPS certificate for a name (on-demand TLS). Only local requests count.
  if (path === '/tls-ask') {
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    const d = String(new URL(req.url, 'http://x').searchParams.get('domain') || '').toLowerCase();
    res.writeHead(local && tlsAllowed(d) ? 200 : 403).end(); return;
  }
  // The updater warns everyone before the server restarts (local requests only): POST /admin/maint?eta=seconds
  if (path === '/admin/maint') {
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    if (!local || req.method !== 'POST') { res.writeHead(403).end(); return; }
    const eta = Math.max(5, Math.min(600, +new URL(req.url, 'http://x').searchParams.get('eta') || 30));
    const msg = JSON.stringify({t: 'maint', from: 'server', eta});
    for (const c of wss.clients) send(c, msg);
    log('maintenance notice sent, eta', eta, 's');
    res.writeHead(200).end('ok'); return;
  }
  // www.<domain> -> <domain>
  const host = String(req.headers.host || '').toLowerCase();
  if (host.startsWith('www.')) { res.writeHead(308, {location: 'https://' + host.slice(4) + req.url}).end(); return; }
  if (path === '/' || path === '/play' || path === '/index.html') {
    const body = await indexHtml();
    res.writeHead(200, {'content-type': TYPES['.html'], 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff'}).end(req.method === 'HEAD' ? undefined : body);
    return;
  }
  if (path.includes('..') || !PUBLIC.some(r => r.test(path))) { res.writeHead(404, {'content-type': 'text/plain'}).end('not found'); return; }
  const file = join(ROOT, path);
  try {
    const st = await stat(file); if (!st.isFile()) throw 0;
    const long = path.startsWith('/assets/') || path.startsWith('/icons/');
    /* asked again about a file it has (the service worker does, after a day a browser too): "still the same" is enough */
    const tag = st.size.toString(36) + '-' + Math.round(st.mtimeMs).toString(36), keep = {etag: '"' + tag + '"'};
    if (long && String(req.headers['if-none-match'] || '').includes(tag)) { res.writeHead(304, {...keep, 'cache-control': 'public, max-age=86400'}).end(); return; }
    res.writeHead(200, {'content-type': TYPES[extname(file)] || 'application/octet-stream', 'content-length': st.size, ...(long ? keep : {}),
      'cache-control': path === '/sw.js' || path === '/version.json' ? 'no-store' : path.endsWith('.webmanifest') ? 'no-cache' : long ? 'public, max-age=86400' : 'public, max-age=300', 'x-content-type-options': 'nosniff'});
    if (req.method === 'HEAD') { res.end(); return; }
    res.end(await readFile(file));
  } catch (e) { res.writeHead(404, {'content-type': 'text/plain'}).end('not found'); }
}
// names this server will get certificates for: the game's domains, extras in GW_DOMAINS, and grimwood.<ip>.sslip.io
const TLS_NAMES = new Set(['grimwood.party', 'www.grimwood.party', ...String(process.env.GW_DOMAINS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)]);
for (const n of [...TLS_NAMES]) if (!n.startsWith('www.')) TLS_NAMES.add('www.' + n);
const tlsAllowed = d => TLS_NAMES.has(d) || /^grimwood\.\d{1,3}-\d{1,3}-\d{1,3}-\d{1,3}\.sslip\.io$/.test(d);
const server = http.createServer((req, res) => serve(req, res).catch(e => { log('http error', e); try { res.writeHead(500).end(); } catch (x) {} }));

/* ---------------- accounts, friends, presence, invites, push: social.js ---------------- */
const H = s => createHash('sha256').update(String(s)).digest('hex');
// Text people typed, before anyone else sees it: names 14 characters, game names 24, one line,
// no control or invisible characters, whitespace collapsed. The same rules as limitText in the page.
const NAME_MAX = 14, TITLE_MAX = 24;
const INVIS = /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\ufffb]|\udb40[\udc00-\udc7f]/g;
const txt = (v, n) => [...String(v ?? '').replace(/[\t\n\r\v\f\u2028\u2029]/g, ' ').replace(INVIS, '').replace(/[<>]/g, '')
  .replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim();
const clip = (v, n) => { try { const s = JSON.stringify(v); return s && s.length <= n ? v : null; } catch (e) { return null; } };
/* ---------------- rooms ---------------- */
// A room is a game, keyed by its 4-character code. The server hands out the code when the game is created
// ({t:'host'}) and the game keeps it for its whole life: the lobby, every night, the results and the next night.
// The host proves it is the host with a secret key (only its hash is kept), so a host that reloads the page or
// loses its connection for a moment takes its game back under the same code.
// A game lives while any real player is in it. When the host leaves (or vanishes for HOST_GRACE; LOBBY_GRACE in the lobby), another player
// becomes the host ('mig'), and the code stays the same. When nobody is left, the game closes.
// meta (from the host's 'lob' messages, sent in the lobby and every few seconds during a night) is what the
// open-games list and a peek show.
const CODE_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const GAME_MAX = 12;                         // people in one game (of whom up to 3 are monsters)
const HOST_GRACE = 6e3;                      // a host whose connection drops gets this long to come back before someone else hosts
const LOBBY_GRACE = 60e3;                    // in the lobby longer: a phone reloading the page takes its game back (nobody waits on it;
                                             // a slow phone takes 20-30 s to load and build the page again, so 20 s handed its game away)
const HOST_SILENT = Math.max(10e3, +process.env.GW_HOST_SILENT || 0);   // (longer only for tests on a busy machine, where every page stands still now and then)
                                             // a host whose night stops for this long (a locked phone, a frozen background tab: its
                                             // socket stays open and the browser still answers pings) hands the game over
const KEEP_EMPTY = 2 * 60e3;                 // a game whose last player vanished (no 'bye') keeps its code this long, for a reload
const rooms = new Map();                     // code -> {code, socks:Set (in joining order), host, key, meta, playing, at, empty, graceT}
const roomOf = code => { let r = rooms.get(code); if (!r) { r = {code, socks: new Set(), host: null, key: null, meta: null, playing: false, at: Date.now(), empty: 0, graceT: null}; rooms.set(code, r); } return r; };
const liveHost = r => !!(r && r.host && r.host.readyState === 1);
const keyOf = k => typeof k === 'string' && k.length >= 8 && k.length <= 80 ? H(k) : null;
function freeCode() {
  for (let i = 0; i < 2000; i++) {
    const c = Array.from(randomBytes(4), b => CODE_CH[b % CODE_CH.length]).join('');
    if (!rooms.has(c)) return c;
  }
  return null;
}
/* in and out of a game; 'active' counts sockets that are in at least one game (the site-wide cap counts these) */
let active = 0;
/* which accounts were together in a night, as this server saw it (its id is setup.mid; the host says it with 'go', and with its 'lob's
   for who came later). What a page says of a night counts as played with others only if they are here (social.js statAdd), and a host
   speaks only for somebody who really was in its night ('cred'). One new night a game every 10 s, so nobody can push the others out */
const TOGETHER = new Map(), TOGETHER_MAX = 5000;
function together(r, mid) {
  if (typeof mid === 'string' && mid !== r.mid && /^[\w-]{8,40}$/.test(mid) && Date.now() - (r.midAt || 0) > 10e3) { r.mid = mid; r.midAt = Date.now(); }
  if (!r.mid || mid !== r.mid) return;
  let s = TOGETHER.get(mid); if (!s) { TOGETHER.set(mid, s = new Set()); if (TOGETHER.size > TOGETHER_MAX) TOGETHER.delete(TOGETHER.keys().next().value); }
  for (const c of r.socks) if (c.acc && s.size < 60) s.add(c.acc);
}
let SOC = null;                              // social.js: accounts, friends, presence (made once the relay is up)
let DOORS = null;                            // doors.js: who may come in, boot or forgive
let CHAT = null;                             // chat.js: game chat, friend messages, voice signalling, reports
function enter(ws, r) {
  if (r.socks.has(ws)) return;
  if (!ws.rooms.size) { active++; ws.resv = 0; }
  r.socks.add(ws); ws.rooms.add(r.code); r.empty = 0;
  if (SOC) SOC.moved(ws);
}
function leave(ws, code, quiet) {
  const r = rooms.get(code); if (!r || !r.socks.has(ws)) return r;
  r.socks.delete(ws); ws.rooms.delete(code);
  if (!ws.rooms.size) { active--; freed(); }
  if (r.host === ws) { r.host = null; r.hacc = ws.acc; }   // (hacc: whose game it is while its host is away for a moment)
  if (!r.socks.size) { clearTimeout(r.graceT); if (r.key && !quiet) r.empty = Date.now(); else { rooms.delete(code); if (CHAT) CHAT.roomGone(code); } }
  if (SOC) SOC.moved(ws, code);
  return r;
}
/* someone else hosts: the first of the players the host listed (else the longest connected). A page that is running
   (it sent something lately: players in a night say so every 4 s) comes first, since a frozen one would only stop the
   night again. live: only a running page will do (a host that went silent hands over to nobody else). */
const RUNNING = 8e3;
function migrate(r, old, live) {
  clearTimeout(r.graceT); r.graceT = null;
  const ids = new Set((r.meta && r.meta.ids) || []), now = Date.now();
  const can = c => c !== old && c.readyState === 1, runs = c => now - c.last < RUNNING;
  let next = null;
  for (const want of [c => ids.has(c.id) && runs(c), runs, ...(live ? [] : [c => ids.has(c.id), () => true])]) {
    for (const c of r.socks) if (can(c) && want(c)) { next = c; break; }
    if (next) break;
  }
  if (!next) return false;
  r.host = next; r.key = null; r.closed = 0; r.since = Date.now();   // (the new host's page gets HOST_SILENT from now to speak)
  // the shown host changes at once (the new host's own 'lob' follows and says the same)
  if (r.meta) { r.meta.host = (r.names && r.names.get(next.id)) || r.meta.host; r.meta.hfc = SOC ? SOC.fcOf(next) : undefined; }
  // the new host also hears who everyone is (as their own 'join' told the first host): it must know them again after a
  // lost connection or a reload, by account or device and not by this connection
  const mig = {t: 'mig', from: 'server', code: r.code, host: next.id, old: old ? old.id : r.oldHost || ''}, who = {}, msg = JSON.stringify(mig);
  for (const c of r.socks) { const k = c.acc ? 'a' + c.acc : c.pid; if (c.id && k) who[c.id] = k; }
  // (sec: which monsters play and who plays them, when that is kept from everybody else)
  for (const c of r.socks) send(c, c === next ? JSON.stringify({...mig, who, mk: DOORS.madeBy(r), sec: r.sec || undefined}) : msg);
  log('game', r.code, 'host moved to', next.id, '(' + r.socks.size + ' left)');
  return true;
}
// cap on people from the host's own count (the host refuses too; this makes the answer instant)
const hostFull = r => !!(r.meta && (r.meta.full || r.meta.cap && r.meta.n >= r.meta.cap));
// someone who has a person in this game's night (the host's 'lob' lists them in pids): by their account, or by the
// page's own device id when they have no account. A full night still lets them through to the host, who gives them
// their own person back (alive or dead); everyone else is told 'full' at once.
const isBack = (r, ws, m) => !!(r && r.back && (ws.acc && r.back.has('a' + ws.acc) || !ws.acc && typeof m.pid === 'string' && m.pid[0] === 'd' && r.back.has(m.pid)));
function openList(ws, q = {}) {
  const out = [];
  for (const r of rooms.values()) {
    const m = r.meta;
    if (!m || !liveHost(r) || !m.open || ws && DOORS.shutTo(r, ws, isBack(r, ws, q))) continue;   // (not to somebody its host has blocked)
    out.push({code: r.code, name: m.name, host: m.host, hfc: m.hfc, n: m.n, max: m.max, cap: m.cap, mon: m.mon, len: m.len, mode: typeof m.mode == 'string' ? m.mode.slice(0, 12) : undefined, ph: m.ph, map: m.map, sea: m.sea || undefined, late: m.late, pub: m.pub || undefined, at: r.at, full: m.full ? 1 : 0, taken: m.taken, places: m.places, last: m.last, goals: m.goals, flares: m.flares, back: ws && isBack(r, ws, q) ? 1 : undefined, out: ws && banned(r, ws, q) ? 1 : undefined});
  }
  return out.sort((a, b) => b.at - a.at).slice(0, 50);
}
setInterval(() => { const now = Date.now(); for (const [c, r] of rooms) if (!r.socks.size && now - r.empty > KEEP_EMPTY) { rooms.delete(c); if (CHAT) CHAT.roomGone(c); } }, 30e3);
// During a night the host's page sends snapshots ('s') about 20 times a second, and 'lob' every 3 s while its night runs
// (never while it stands still). A host that has sent neither for HOST_SILENT has stopped running (the phone locked, the
// browser froze the tab) while its connection stays open, and everyone else sits in a frozen night: someone else hosts,
// as if it had dropped (the others hear its 'bye' with drop:1, so its person stands frozen until it is back). Its page, when it runs again,
// hears the 'mig' and comes back in as a player.
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    if (!liveHost(r) || r.graceT || !r.meta || r.meta.ph !== 'night' || now - Math.max(r.hostAt || 0, r.since || 0) < HOST_SILENT) continue;
    const old = r.host;
    if (migrate(r, old, true)) { r.oldHost = old.id; log('game', r.code, 'host silent for', Math.round((now - old.last) / 1000), 's'); relay(r, null, {}, JSON.stringify({t: 'bye', from: old.id, code: r.code, drop: 1})); }
  }
}, 2000);
/* ---------------- gone, told twice ----------------
   Whether someone left on purpose (their person drops dead) or lost their connection (it stands frozen) is decided by
   their 'bye', and a host that is not running just then (its own page reloading, its link gone, about to hand over)
   would miss it, and the person would stand there for good. So during a night every bye is also kept, and given to
   the host ({t:'gone', id, acc, pid, drop?}) right after its next snapshot, which only a running night sends. A host that
   heard the 'bye' already does nothing. Coming back in takes the note away. */
const sameWho = (q, ws, pid) => q.id === ws.id || !!ws.acc && q.acc === ws.acc || typeof pid === 'string' && q.pid === pid;
function goneNote(r, ws, drop) {
  if (!r.playing) return;
  r.gone = (r.gone || []).filter(q => q.id !== ws.id).slice(-31);
  r.gone.push({id: ws.id, acc: ws.acc || undefined, pid: ws.pid || undefined, drop: drop ? 1 : undefined});
}
function goneTell(r) { const L = r.gone; r.gone = null; for (const q of L) if (!sameWho(q, r.host, r.host.pid)) send(r.host, {t: 'gone', from: 'server', to: r.host.id, code: r.code, ...q}); }
/* the same page on another connection (a phone that changed networks: its old socket lingers for up to half a minute) */
const twins = (r, ws) => [...r.socks].filter(c => c !== ws && c.id === ws.id && (c.acc || '') === (ws.acc || ''));

/* someone the host removed from a game ({i, a, p} in r.ban): by socket id, account, or the page's device id. For this
   game only (a new game is a new room), and until its host invites them back in (social.js asks unban) */
const banned = (r, ws, m) => !!(r && r.ban && r.ban.some(b => b.i === ws.id || b.a && b.a === ws.acc || b.p && b.p === m.pid || b.boot && b.d && b.d === ws.dv));   // (booted: the device too, signed in to another account)
/* may they come in? Not into a public game while they are out of those, and not where the host has blocked them (told as a
   full game: a block is never told). If somebody stands there waiting for them, they are not coming. true: they were told no */
function kept(r, ws, m) {
  const till = DOORS.outTill(r, ws, typeof m.pid === 'string' ? m.pid.slice(0, 60) : ''), mine = isBack(r, ws, m);
  if (!till && !DOORS.shutTo(r, ws, mine)) return false;
  if ((m.t === 'join' || m.t === 'back') && mine) { if (typeof m.pid === 'string') ws.pid = m.pid.slice(0, 60); goneNote(r, ws, false); }
  if (till) weekOut(ws, r.code, till); else no(ws, r.code, 'full');
  return true;
}
const weekOut = (ws, code, till) => send(ws, {t: 'no', from: 'server', to: ws.id, code, why: 'week', till});
const barred = (code, acc) => { const r = rooms.get(code); return !!(r && r.ban && r.ban.some(b => b.a === acc)); };
function unban(code, by, acc) {
  const r = rooms.get(code);
  if (r && r.ban && r.host && r.host.acc === by) r.ban = r.ban.filter(b => b.boot || b.a !== acc);   // (not whoever was booted: that lasts the whole game)
}

/* ---------------- the open woods: the public game that is always on ----------------
   {t:'pub'} -> {t:'pub', code} (go in: the fullest open woods with room, counting real people only; the AI there
   make way, and someone disconnected keeps their place), {host:1} (there are none: open them; nobody else is told to for PUB_WAIT, so two pages do not both
   open a public game at once), or {wait:1} (someone is opening them right now: ask again in a moment). */
const PUB_WAIT = 10e3;
let pubOpener = null;                         // {ws, at}: the page told to open the open woods
const pubRooms = () => [...rooms.values()].filter(r => r.meta && r.meta.pub && liveHost(r));
const pubPeople = () => pubRooms().reduce((n, r) => n + r.socks.size, 0);
/* what is on in the one people are sent to: the game's number and the seconds until the next one begins (the pages work
   the rest out from the number; with nobody in it they go by the clock, and there is nothing to say) */
function pubGoing() {
  const r = pubRooms().filter(r => r.meta.pn >= 0).sort((a, b) => !!a.meta.full - !!b.meta.full || b.socks.size - a.socks.size || a.at - b.at)[0];
  return r ? {n: r.meta.pn, left: Math.max(0, Math.round(r.meta.left - (Date.now() - r.meta.at) / 1e3)), shut: r.meta.shut, mo: r.meta.mo, po: r.meta.po} : undefined;
}
/* is somebody in there who blocked them, or whom they blocked? Then another one comes first, when there is another */
const apart = (r, ws) => [...r.socks].some(c => SOC.blocked(c.acc, ws.acc)) ? 1 : 0;
function pubAsk(ws, m) {
  const till = DOORS.outTill(null, ws, typeof m.pid === 'string' ? m.pid.slice(0, 60) : ''); if (till) return weekOut(ws, '', till);
  const P = pubRooms().filter(r => !r.socks.has(ws) && (!r.meta.full || isBack(r, ws, m)) && r.socks.size < Math.min(ROOM_MAX, r.meta.cap || GAME_MAX) && !banned(r, ws, m)).sort((a, b) => apart(a, ws) - apart(b, ws) || b.socks.size - a.socks.size || a.at - b.at);
  if (P.length) return send(ws, {t: 'pub', from: 'server', to: ws.id, code: P[0].code});
  const o = pubOpener;
  if (o && o.ws !== ws && o.ws.readyState === 1 && Date.now() - o.at < PUB_WAIT && !pubRooms().some(r => r.host === o.ws || !r.meta.full)) return send(ws, {t: 'pub', from: 'server', to: ws.id, wait: 1});
  pubOpener = {ws, at: Date.now()};
  send(ws, {t: 'pub', from: 'server', to: ws.id, host: 1});
}

/* ---------------- the site-wide cap and the line ----------------
   At most SITE_MAX real players are in games at once (lobbies and nights; playing alone with AI never touches the
   server and does not count). Anyone who tries to create or join a game while it is full waits in a first-come
   line; when a place comes free the first in line gets it (reserved for RESERVE_MS) and their page retries what
   it was doing. 120 comes from scripts/load-test.mjs, the smallest of four limits each kept 40% under its edge:
   bandwidth (0.75 Mbit/s out a player against a steady 150 Mbit/s) is it; the CPU would allow about 350, the
   event loop over 200, memory far more (docs/SERVER_SETUP.md). Set it with GW_MAX_PLAYERS. */
const SITE_MAX = Math.max(1, Math.floor(+process.env.GW_MAX_PLAYERS || 120));
const RESERVE_MS = 20e3;
const line = [];                             // [{ws, want:{t, code?}, at}]
let frees = [];                              // when places came free, for the estimate
const UP = Date.now();
const reservedN = () => { let n = 0; const now = Date.now(); for (const q of wss.clients) if (q.resv > now && !q.rooms.size) n++; return n; };
const roomForMore = () => active + reservedN() < SITE_MAX;
function freed() { frees.push(Date.now()); if (frees.length > 400) frees = frees.slice(-200); setImmediate(pump); }
/* seconds until place 'pos' in line is likely to come up: from how often places came free lately, else from a
   20-minute game length */
function estimate(pos) {
  const now = Date.now(), win = Math.min(30 * 60e3, Math.max(60e3, now - UP)); frees = frees.filter(t => now - t < 30 * 60e3);
  const seen = frees.filter(t => now - t < win).length / (win / 1e3), guess = Math.max(1, active) / 1200;
  const rate = frees.length >= 3 ? Math.max(seen, guess / 4) : guess;
  return Math.max(10, Math.min(3600, Math.round(pos / rate)));
}
// with fewer than three places freed lately the estimate is only a guess from a 20-minute game: the page words it so
const rough = () => frees.length < 3;
function lineTell() { line.forEach((q, i) => send(q.ws, {t: 'line', from: 'server', to: q.ws.id, pos: i + 1, n: line.length, est: estimate(i + 1), rough: rough(), want: q.want})); }
function lineDrop(ws) { const i = line.findIndex(q => q.ws === ws); if (i >= 0) { line.splice(i, 1); lineTell(); } }
/* hand free places to the front of the line */
function pump() {
  let moved = false;
  while (line.length && roomForMore()) {
    const q = line.shift();
    if (q.ws.readyState !== 1) continue;
    q.ws.resv = Date.now() + RESERVE_MS; moved = true;
    send(q.ws, {t: 'turn', from: 'server', to: q.ws.id, want: q.want});
  }
  if (moved) lineTell();
}
setInterval(pump, 2000);
/* true if this socket may go into a game now; otherwise it is put in (or kept in) the line and told its place */
function admit(ws, want) {
  if (ws.rooms.size || ws.resv > Date.now()) return true;
  pump();
  if (!line.length && roomForMore()) return true;
  let i = line.findIndex(q => q.ws === ws);
  if (i < 0) { line.push({ws, want, at: Date.now()}); i = line.length - 1; } else line[i].want = want;
  send(ws, {t: 'line', from: 'server', to: ws.id, pos: i + 1, n: line.length, est: estimate(i + 1), rough: rough(), want});
  return false;
}

/* ---------------- websocket relay ---------------- */
const wss = new WebSocketServer({server, path: '/ws', maxPayload: MAX_MSG, perMessageDeflate: false, clientTracking: true});
function send(ws, o) { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); }
const isCode = c => typeof c === 'string' && c.length >= 3 && c.length <= 40 && /^[A-Za-z0-9_-]+$/.test(c);
// relayed messages that only the host sends: from anyone else they are dropped
const HOST_ONLY = new Set(['told', 's', 'go', 'ok', 'resume', 'add', 'hold', 'hello', 'taken', 'bk', 'mp', 'rest']);
const no = (ws, code, why) => send(ws, {t: 'no', from: 'server', to: ws.id, code, why});
wss.on('connection', (ws, req) => {
  // behind Caddy every socket comes from 127.0.0.1: the real address is in X-Forwarded-For (only trusted from there)
  const ra = req.socket.remoteAddress || '';
  ws.ip = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ra) && req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : ra;
  ws.id = null; ws.rooms = new Set(); ws.alive = true; ws.acc = null; ws.tokens = 400; ws.last = Date.now(); ws.resv = 0;
  if (ws._socket && ws._socket.setNoDelay) ws._socket.setNoDelay(true);   // no Nagle: send every packet at once
  ws.on('pong', () => { ws.alive = true; });
  if (BUILD) send(ws, {t: 'ver', from: 'server', build: BUILD});
  ws.on('message', (data, binary) => {
    if (binary) return;
    // token bucket: 400 burst, refills 200/s. The host sends ~20 state packets a second.
    const now = Date.now(); ws.tokens = Math.min(400, ws.tokens + (now - ws.last) * .2); ws.last = now;
    if (--ws.tokens < 0) return;
    let raw = data.toString(), m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    if (typeof m.from === 'string' && m.from.length <= 40 && m.from !== 'server') { if (!ws.id) ws.id = m.from; else if (m.from !== ws.id) return; }
    if (!ws.id) return;
    // accounts and friends: a bad message (or a bug) answers with an error instead of taking the server down
    if (m.t === 'acct' || m.t === 'fr') {
      if (m.op === 'hello' && typeof m.dv === 'string' && /^[\w-]{8,40}$/.test(m.dv)) ws.dv = m.dv;   // which device it is, for boots (doors.js): never passed on
      try { return m.t === 'acct' ? SOC.account(ws, m) : SOC.friends(ws, m); }
      catch (e) { log('social error', m.t, m.op, e && e.stack || e); return send(ws, {t: m.t, from: 'server', op: String(m.op || '').slice(0, 12), err: 'Something went wrong. Try again.'}); }
    }
    // friend messages, voice relay addresses and reports (chat.js)
    if (m.t === 'dm' || m.t === 'ice' || m.t === 'rep') {
      try { return m.t === 'dm' ? CHAT.dm(ws, m) : m.t === 'ice' ? CHAT.ice(ws) : CHAT.report(ws, m, w => [...w.rooms].map(c => rooms.get(c)).filter(Boolean)); }
      catch (e) { log('chat error', m.t, e && e.stack || e); return; }
    }
    if (m.t === 'list') return send(ws, {t: 'list', from: 'server', to: ws.id, rooms: openList(ws, m)});
    if (m.t === 'ping') return send(ws, {t: 'pong', from: 'server', to: ws.id, c: m.c});
    if (m.t === 'unline') { lineDrop(ws); ws.resv = 0; return; }
    // the public game (the open woods): one tap, no code. The fullest one with room; none: this page opens them.
    if (m.t === 'pub') return pubAsk(ws, m);
    // a new game: the server picks its code (or, with the site full, a place in line)
    if (m.t === 'host') {
      // (somebody out of public games does not make one either)
      const till = m.lv === 'pub' && DOORS.outTill(null, ws, typeof m.pid === 'string' ? m.pid.slice(0, 60) : ''); if (till) return weekOut(ws, '', till);
      if (!admit(ws, {t: 'host'})) return;
      const code = freeCode(); if (!code) return no(ws, '', 'busy');
      const r = roomOf(code); r.host = ws; r.key = keyOf(m.key);
      if (typeof m.pid === 'string' && m.pid.length <= 60) ws.pid = m.pid;
      enter(ws, r);
      send(ws, {t: 'code', from: 'server', to: ws.id, code});
      if (typeof m.lv === 'string') DOORS.level(r, ws, m.lv);
      return;
    }
    const code = m.code;
    if (!isCode(code)) return;
    // who it is from is never the page's own word: without it, or as 'server', a changed page got what is meant for others
    if (m.from !== ws.id) { m.from = ws.id; raw = JSON.stringify(m); }
    // game chat and voice signalling: only inside a game the sender is in, only between adults (chat.js)
    if (m.t === 'chat' || m.t === 'rtc' || m.t === 'vs' || m.t === 'vr') {
      const r = rooms.get(code);
      if (r && r.socks.has(ws)) try { CHAT.room(ws, r, m, raw); } catch (e) { log('chat error', m.t, e && e.stack || e); }
      return;
    }
    // Asking to join a game that does not exist, or is full, gets an answer right away instead of a timeout.
    // A game can be joined at any time, in the lobby or in the middle of a night.
    if (m.t === 'join' || m.t === 'peek') {
      const r = rooms.get(code);
      if (!liveHost(r) && !(r && r.graceT && r.socks.size)) return no(ws, code, 'none');
      if (banned(r, ws, m)) return no(ws, code, DOORS.booted(r, ws, m.pid) ? 'booted' : 'kicked');
      if (!r.socks.has(ws) && !twins(r, ws).length && kept(r, ws, m)) return;
      const mine = isBack(r, ws, m);
      if (!r.socks.has(ws) && (r.socks.size >= ROOM_MAX || hostFull(r) && !mine)) return no(ws, code, 'full');
      if (m.t === 'peek') return send(ws, {t: 'peek', from: 'server', to: ws.id, code, ok: 1, meta: r.meta && {...r.meta, ids: undefined, back: mine ? 1 : undefined}});
      if (!r.socks.has(ws) && !admit(ws, {t: 'join', code})) return;
      lineDrop(ws);
    }
    if (m.t === 'bye') {
      const r = rooms.get(code);
      if (r && r.socks.has(ws)) {
        let wasHost = r.host === ws;
        const tw = twins(r, ws);
        leave(ws, code, true);
        for (const c of tw) { wasHost = wasHost || r.host === c; leave(c, code, true); }
        goneNote(r, ws, !wasHost && m.drop);
        // the host leaving hands the game on; the others hear it as an ordinary 'bye' after the 'mig'
        // the one leaving hears who really hosts now ("You left. Mara is hosting now."): only the server knows. Said to
        // anyone who leaves: a host whose page stood still may have been passed over a moment before it pressed Leave
        const left = () => send(ws, {t: 'left', from: 'server', to: ws.id, code, host: (r.meta && r.meta.host) || '', hfc: r.meta && r.meta.hfc});
        if (!wasHost && liveHost(r)) left();
        if (wasHost && r.socks.size) {
          if (migrate(r, ws)) left();
          relay(r, null, {}, JSON.stringify({t: 'bye', from: ws.id, code}));
        }
        else relay(r, ws, m, raw);
      }
      return;
    }
    // a page that left on purpose while it had no connection (its 'bye' never got here) says so once it has one again.
    // Only for someone with a person in this night. wait:1: ask again (its account is not known yet, or its old
    // connection still counts as in the game).
    if (m.t === 'gone') {
      const r = rooms.get(code), pid = typeof m.pid === 'string' ? m.pid.slice(0, 60) : '';
      const ack = o => send(ws, {t: 'gone', from: 'server', to: ws.id, code, ok: 1, ...o});
      if (!r || !r.playing || r.socks.has(ws)) return ack();
      if (!ws.acc && pid[0] === 'a') return ack({wait: 1});
      const wasHost = twins(r, ws).some(c => r.host === c);
      for (const c of twins(r, ws)) leave(c, code, true);
      if ([...r.socks].some(c => ws.acc ? c.acc === ws.acc : pid && c.pid === pid)) return ack({wait: 1});   // on another page or device
      if (isBack(r, ws, m) && r.socks.size) { ws.pid = pid; goneNote(r, ws, false); if (wasHost) { migrate(r, ws); relay(r, null, {}, JSON.stringify({t: 'bye', from: ws.id, code})); } }
      return ack();
    }
    // what the host keeps from the others (its plan for the monsters): held here for whoever hosts next, never passed on
    if (m.t === 'sec') { const r = rooms.get(code); if (r && r.host === ws) r.sec = m.S && typeof m.S === 'object' ? clip(m.S, 8000) : null; return; }
    // Anything else goes to a game this socket is in. Getting into one any other way than 'join' (a player coming
    // back with 'back', a host reconnecting with its key in 'lob') still respects the site cap and the line, and only
    // a host's 'lob' may bring a game back under a code nobody holds (after a server restart).
    let r = rooms.get(code);
    if (!r || !r.socks.has(ws)) {
      if (!r && m.t !== 'lob') return;
      // the old host coming back with its old key after someone else took over: told at once, and it joins instead
      if (m.t === 'lob' && r && r.key && keyOf(m.key) !== r.key) return no(ws, code, 'nothost');
      if (r && r.socks.size >= ROOM_MAX) return no(ws, code, 'full');
      if (r && banned(r, ws, m)) return no(ws, code, DOORS.booted(r, ws, m.pid) ? 'booted' : 'kicked');
      if (r && m.t !== 'lob' && !twins(r, ws).length && kept(r, ws, m)) return;   // (a 'lob' got here with the host's own key)
      if (m.t !== 'join' && !admit(ws, m.t === 'lob' ? {t: 'host'} : {t: 'join', code})) return;
      r = roomOf(code); enter(ws, r);
    }
    // names in what is passed on are cut to size here too, so a modified page cannot send a wall of text
    let out = raw;
    // the joiner's friend code comes from their account here, so whoever sees them in a game can add them as a friend
    if ((m.t === 'join' || m.t === 'back') && typeof m.pid === 'string' && m.pid.length <= 60) ws.pid = m.pid;
    if (m.t === 'join' || m.t === 'back') DOORS.again(r, ws);
    if ((m.t === 'join' || m.t === 'back') && r.gone) r.gone = r.gone.filter(q => !sameWho(q, ws, m.pid));
    if (m.t === 'join') { m.name = txt(m.name, NAME_MAX); m.fc = SOC.fcOf(ws); m.st = SOC.totalsOf(ws) /* (for their level: the server's own word) */; m.acc = ws.acc || undefined; out = JSON.stringify(m); }
    // who is coming back, by their account (a page cannot claim to be someone else): the host gives them their own person
    if (m.t === 'back') { m.acc = ws.acc || undefined; out = JSON.stringify(m); }
    if (m.t === 'lob') {
      // only the game's own host (by key) speaks for it. After a handover the new host sets a new key with its first 'lob'.
      const k = keyOf(m.key); delete m.key;
      if (r.key && k !== r.key) { if (r.host !== ws) no(ws, code, 'nothost'); return; }
      if (!r.key && liveHost(r) && r.host !== ws) return;
      if (!r.key && k) r.key = k;
      r.host = ws; r.closed = 0; clearTimeout(r.graceT); r.graceT = null;
      if (!m.cfg || typeof m.cfg !== 'object') m.cfg = {};
      DOORS.level(r, ws, '', m.cfg.vis, m.cfg.open, m.mk, m.cfg.pub); delete m.mk; delete m.semi; delete m.cfg.vis;   // (semi, vis: a page from before, whose semi game is a private one)
      // (a page that never said it would be public: somebody out of public games does not get one this way either)
      if (!r.meta) { const till = DOORS.outTill(r, ws); if (till) { leave(ws, code, true); return weekOut(ws, code, till); } }
      const c = m.cfg, P = Array.isArray(m.P) ? m.P.slice(0, 32) : [];
      m.P = P;
      for (const p of P) if (p && typeof p === 'object') { p.name = txt(p.name, NAME_MAX); if (p.fc != null && !/^[A-Z0-9]{6}$/.test(String(p.fc))) delete p.fc; if (p.id === ws.id) p.st = SOC.totalsOf(ws); }
      c.name = txt(c.name, TITLE_MAX);
      const ph = ['lobby', 'night', 'res'].includes(m.ph) ? m.ph : 'lobby'; m.ph = ph;
      // full: every place in the night is taken (a bot's place counts as free in modes where bots make way)
      // who hosts it, as people see it (the open games list, a peek, friends' cards): the host's own row, else the first
      r.names = new Map(P.filter(p => p && p.id).map(p => [String(p.id), p.name]));
      const hp = P.find(p => p && p.id === ws.id) || P[0];
      r.meta = {open: !!c.open && DOORS.open(r), boot: c.boot === false ? 0 : 1, autob: c.autob ? 1 : 0, name: c.name, host: (hp && hp.name) || 'Someone', hfc: SOC.fcOf(ws), n: P.length, max: +c.ppl || 0, cap: Math.max(0, Math.min(GAME_MAX, +c.cap || GAME_MAX)), mon: c.mon == null || !(+c.mon >= 0) ? 1 : Math.min(3, Math.round(+c.mon)) /* 0: a game without a monster */, len: +c.len || 0, map: +c.map || 0, sea: +c.sea === 1 ? 1 : undefined /* winter */, ph, late: c.late === false ? 0 : 1, pub: c.pub && DOORS.isPub(r) ? 1 : 0,
        full: !!c.full, taken: Math.max(0, Math.min(GAME_MAX, +c.taken || 0)), places: Math.max(0, Math.min(GAME_MAX, +c.max || 0)),
        mode: typeof c.mode == 'string' && /^\w{1,12}$/.test(c.mode) ? c.mode : undefined, last: +c.last || undefined, goals: +c.goals || undefined, flares: +c.flares || undefined, pn: c.pub && +c.pn >= 0 ? Math.floor(+c.pn) : undefined, left: Math.max(0, Math.min(3600, +c.left || 0)), shut: c.shut ? 1 : undefined, mo: c.pub && +c.mo >= 0 ? Math.min(3, Math.floor(+c.mo)) : undefined, po: c.pub && +c.po >= 0 ? Math.min(GAME_MAX, Math.floor(+c.po)) : undefined /* the public game: monsters and people an AI plays, free to be taken over */, at: Date.now(),   // (what is played, and that mode's own choice)
        ids: P.map(p => p && String(p.id || '')).filter(Boolean).slice(0, 16)};
      // who has a person in the night (lasting ids: 'a' + account, or 'd' + device), so they can always come back.
      // '-' in front: who that person was before they left the game for good (they have nobody to come back to)
      r.back = ph !== 'lobby' && m.pids && typeof m.pids === 'object' ? new Set(Object.keys(m.pids).slice(0, 32).map(k => String(k).slice(0, 60))) : null;
      if (ph === 'lobby') r.playing = false; else if (ph === 'night') { r.playing = true; together(r, m.mid || r.mid); }
      // who is dead or watching in the night (chat.js keeps the dead's chat among the dead)
      r.dead = ph === 'night' && Array.isArray(m.dead) ? new Set(m.dead.slice(0, 32).map(x => String(x).slice(0, 40))) : null;
      if (CHAT) CHAT.roomLob(r, m, ph);   // and who plays a monster (no chat or voice for them in a night, owner msg 94)
      SOC.roomChanged(r);   // friends see the game's phase and size
      delete m.mons;        // (only for this server)
      if (c.sec) delete c.full; else r.sec = null;   // (full before every place is taken: an AI plays one of the monsters)
      out = JSON.stringify(m);
    }
    if (HOST_ONLY.has(m.t) && liveHost(r) && r.host !== ws) return;
    if (r.host === ws && (m.t === 's' || m.t === 'lob')) r.hostAt = now;   // the host's night is running (see HOST_SILENT)
    if (m.t === 's' && r.host === ws && r.gone && r.gone.length) goneTell(r);
    if (m.t === 'in') DOORS.hit(r, ws, m.I);   // (that they attacked, for a boot that counts: doors.js)
    // a kill among people, and what whoever died answers (doors.js): never passed on. ('semi': the lists of a page from before)
    if (m.t === 'semi') return;
    if (m.t === 'slew') return DOORS.slew(r, ws, m);
    if (m.t === 'boot') return DOORS.answer(r, ws, m);
    // the host removes someone: out of this game, and kept out of it (by socket id, account and device)
    if (m.t === 'kick') {
      if (r.host !== ws || typeof m.to !== 'string' || m.to === ws.id || r.pub0) return;   // (nobody owns the public game: its host removes nobody)
      const ban = b => { (r.ban || (r.ban = [])).push(b); if (r.ban.length > 100) r.ban.shift(); };
      const k = [...r.socks].find(c => c.id === m.to);
      // someone disconnected: nobody to tell, but their account or device (as the host's pids name them) stays out
      if (!k) { if (typeof m.pid === 'string' && /^[ad][\w-]{4,59}$/.test(m.pid)) { ban(m.pid[0] === 'a' ? {a: m.pid.slice(1)} : {p: m.pid}); log('game', code, 'host removed someone disconnected'); } return; }
      ban({i: k.id, a: k.acc || null, p: k.pid || null});
      leave(k, code, true);
      send(k, {t: 'kicked', from: 'server', to: k.id, code});
      relay(r, ws, {}, JSON.stringify({t: 'bye', from: k.id, code}));
      log('game', code, 'host removed', k.id);
      return;
    }
    if (m.t === 'go') { if (r.host === ws) { DOORS.night(r); together(r, m.setup && m.setup.mid); } r.playing = true; r.gone = null; if (CHAT) CHAT.roomGo(r, m); }
    // the night is over: the host's results count for the accounts of those who are not here any more (left, or
    // still disconnected). Only for accounts that had a person in this night and are not here now (they count their own nights).
    if (m.t === 'cred') {
      if (r.host !== ws || !r.back || !Array.isArray(m.L)) return;
      const here = new Set([...r.socks].map(c => c.acc).filter(Boolean));
      for (const x of m.L.slice(0, 16)) {
        const k = x && typeof x.k === 'string' ? x.k : '';
        if (k[0] !== 'a' || !(r.back.has(k) || r.back.has('-' + k)) || here.has(k.slice(1))) continue;
        if (!r.mid || !(TOGETHER.get(r.mid) || new Set()).has(k.slice(1))) continue;   // (once for each night: its id is this game's own)
        if (SOC.credit(k.slice(1), {...x.d, id: r.mid})) log('game', code, 'night counted for an account that left');
      }
      return;
    }
    relay(r, ws, m, out);
  });
  // someone who just vanishes (closed the tab, lost signal): the host hears it as a 'bye' with drop:1, so their
  // person freezes where it is until they come back (a 'bye' without drop is someone leaving: their person dies). A host that vanishes gets HOST_GRACE to come back, then hands over.
  ws.on('close', () => {
    lineDrop(ws);
    setImmediate(() => SOC.closed(ws));   // after it has left its games: its friends see it go offline
    for (const code of [...ws.rooms]) {
      const r = rooms.get(code); if (!r) continue;
      const wasHost = r.host === ws;
      leave(ws, code);
      if (!r.socks.size) continue;
      // an old connection of a page that is already back on a new one: nobody is gone
      if (!wasHost && twins(r, ws).length) continue;
      if (ws.id) goneNote(r, ws, true);
      if (!wasHost) { if (ws.id) relay(r, ws, {}, JSON.stringify({t: 'bye', from: ws.id, code, drop: 1})); continue; }
      r.oldHost = ws.id; clearTimeout(r.graceT);
      r.graceT = setTimeout(() => { r.graceT = null; if (!liveHost(r) && r.socks.size && migrate(r, null)) relay(r, null, {}, JSON.stringify({t: 'bye', from: r.oldHost, code: r.code, drop: 1})); }, r.meta && r.meta.ph == 'lobby' ? LOBBY_GRACE : HOST_GRACE);
    }
  });
  ws.on('error', () => {});
});
// A player whose link cannot keep up (a phone on a weak signal) would otherwise get every snapshot late, later and later:
// they queue here and the player falls further and further behind the night. Snapshots ('s') are only ever the newest
// state, so while a line is behind, new ones are not queued for it but put together into one that says it all, and that
// goes the moment the line is free again: nobody is ever further behind than their line is slow.
// How much waits cannot be read off the socket: the system's own buffers and the web server in front take megabytes before
// bufferedAmount sees anything, which on a weak line is half a minute of game (owner message 482: night vision came on 20 to
// 30 s after the tap). A ping goes behind everything that waits, and every browser answers it by itself: one is always on its
// way after a snapshot, and while its answer is overdue the line is behind. Once it was, it gets one at a time, each only when
// the one before has arrived (slow), until some in a row came through quickly (more of them each time that proved too soon).
// Everything else (joining, the whole night for someone coming back, chat-like messages) always goes.
const SLOW_BUF = 48 << 10, LINE_LATE = 180, LINE_MIN = 250, LINE_OK = 120, LINE_V = 150;
function lineBehind(c, now) {
  const F = c.flow; if (!F) return false;
  return c.bufferedAmount > SLOW_BUF || F.out > 0 && (F.slow || now - F.out > Math.max(LINE_MIN, F.best + LINE_LATE) && lineSlow(F, now));
}
function lineSlow(F, now) { F.need = now - F.ok < 30e3 ? Math.min(160, F.need * 2) : 5; F.good = 0; return F.slow = true; }
function lineAsk(c, now) {
  let F = c.flow;
  if (!F) {
    F = c.flow = {out: 0, n: 0, best: 400, hold: null, held: 0, slow: false, good: 0, need: 5, ok: 0};
    c.on('pong', d => {
      if (!F.out || String(d) !== 'f' + F.n) return;
      const t = Date.now(), rtt = t - F.out; F.out = 0; F.best = Math.min(rtt, F.best + (F.slow ? 0 : 2)); F.good = rtt < F.best + LINE_OK ? F.good + 1 : 0; if (F.slow && F.good >= F.need) { F.slow = false; F.ok = t; }
      if (c.readyState !== 1 || c.bufferedAmount > SLOW_BUF) return;
      if (F.ins && F.ins.size) { for (const h of F.ins.values()) send(c, h); F.ins.clear(); lineAsk(c, t); }
      if (F.hold) { const h = F.hold; F.hold = null; send(c, h); lineAsk(c, t); }
    });
  }
  if (!F.out) { F.out = now; try { c.ping('f' + ++F.n); } catch (e) { F.out = 0; } }
}
// two snapshots as one: what changed in either, the newer one wins; f: the first one in it (the page then knows nothing is
// missing). Times that run on by themselves are carried on to the newer moment
function snapJoin(P, m) {
  const dt = (+m.gt || 0) - (+P.gt || 0), by = new Map();
  for (const e of P.E) {
    if (!e || typeof e !== 'object') continue; by.set(e.i, e); if (!(dt > 0 && dt < 5)) continue;
    if (typeof e.st === 'number') e.st += dt; if (e.a && typeof e.a.t === 'number') e.a = {...e.a, t: e.a.t + dt}; if (typeof e.ia === 'number') e.ia += dt * 1000;
  }
  if (m.k) { P.E = m.E.map(e => ({...e})); P.k = 1; }
  else for (const e of m.E) { if (!e || typeof e !== 'object') continue; const o = by.get(e.i); if (o) Object.assign(o, e); else { const c = {...e}; P.E.push(c); by.set(e.i, c); } }
  if (Array.isArray(m.D) && m.D.length) { const D = new Map([...(Array.isArray(P.D) ? P.D : []), ...m.D].filter(Array.isArray).map(d => [d[0], d])); P.D = [...D.values()]; }
  if (Array.isArray(m.V) && m.V.length) { P.V = [...(Array.isArray(P.V) ? P.V : []), ...m.V]; if (P.V.length > LINE_V) { let over = P.V.length - LINE_V; P.V = P.V.filter(e => !(over > 0 && e && (e.type === 'snd' || e.type === 'burst') && over--)); } }
  P.gt = m.gt; P.n = m.n; return P;
}
// what the players do, on its way to a host whose line is behind: one message of each waits, and the newest goes into it. A
// button pressed in an older one is in it still (72-netsync nsSendIn: only buttons are left out when they are not pressed)
function inTo(c, from, m, raw) {
  const now = Date.now(), F = c.flow; if (!m.I || typeof m.I !== 'object' || !from) return send(c, raw);
  if (!lineBehind(c, now)) { const h = F && F.ins && F.ins.get(from.id); if (h) { F.ins.delete(from.id); m = JSON.parse(raw); m.I = {...h.I, ...m.I}; send(c, m); } else send(c, raw); return lineAsk(c, now); }
  const o = JSON.parse(raw), I = F.ins || (F.ins = new Map()), h = I.get(from.id); if (h && h.eid === o.eid) o.I = {...h.I, ...o.I}; I.set(from.id, o);
}
function snapTo(c, m, raw) {
  if (c.readyState !== 1) return; const now = Date.now(), F = c.flow, behind = lineBehind(c, now);
  if (!Array.isArray(m.E)) { if (!behind) send(c, raw); return; }
  if (!behind && !(F && F.hold)) { send(c, raw); lineAsk(c, now); return; }
  F.held++; if (F.hold) snapJoin(F.hold, m); else { F.hold = JSON.parse(typeof raw === 'string' ? raw : JSON.stringify(m)); F.hold.f = m.n; }
  if (!behind) { const h = F.hold; F.hold = null; send(c, h); lineAsk(c, now); }
}
function relay(r, from, m, raw) {
  if (m.t === 'told' && !m.to) return;   // (which monster somebody is to be: for them alone)
  // what somebody would like to be is between them and the host
  if (!m.to && (m.t === 'role' || m.t === 'join' || m.t === 'back')) {
    if (r.host && r.host !== from) send(r.host, raw);
    if (m.t !== 'role') { const o = JSON.stringify({...m, role: undefined, pw: undefined, ask: undefined}); for (const c of r.socks) if (c !== from && c !== r.host) send(c, o); }
    return;
  }
  if (m.to) { for (const c of r.socks) if (c.id === m.to) { if (m.t === 'in' && c === r.host) inTo(c, from, m, raw); else send(c, raw); return; } return; }
  const snap = m.t === 's';
  for (const c of r.socks) if (c !== from) { if (snap) snapTo(c, m, raw); else send(c, raw); }
}
// drop dead connections; tell everyone how many people are around (and the line where they stand)
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch (e) {} } }, 15000);
setInterval(() => {
  let g = 0; for (const r of rooms.values()) if (r.playing && r.socks.size) g++;
  const O = {t: 'who', from: 'server', n: wss.clients.size, g, open: openList().filter(r => !r.pub).length, act: active, cap: SITE_MAX, line: line.length, pub: pubPeople(), at: Date.now(), pg: pubGoing()}, who = JSON.stringify(O);
  for (const ws of wss.clients) send(ws, who);
  if (line.length) lineTell();
}, 4000);

/* the game's build id: sent to everyone who connects, and to everyone at once when a new build lands on disk */
let BUILD = '';
async function readBuild() { try { return JSON.parse(await readFile(join(ROOT, 'version.json'), 'utf8')).build || ''; } catch (e) { return ''; } }
BUILD = await readBuild();
setInterval(async () => {
  const b = await readBuild();
  if (b && b !== BUILD) { BUILD = b; indexCache = null; log('new game build', b); const m = JSON.stringify({t: 'ver', from: 'server', build: b}); for (const c of wss.clients) send(c, m); }
}, 5000);

/* what a friend's presence shows of a game: its phase and size, while it has a host (or one coming back) */
function gameOf(code) {
  const r = rooms.get(code);
  if (!r || !r.meta || !(liveHost(r) || r.graceT && r.socks.size)) return null;
  const m = r.meta || {};
  // a full night (bots in every empty place) shows as full to friends, and takes no invites
  const n = m.n || r.socks.size, cap = m.cap || GAME_MAX;
  return {ph: m.ph || 'lobby', open: !!m.open, n: m.full ? Math.max(n, cap) : n, cap, name: m.name || '', host: m.host || '', hfc: m.hfc, mode: m.mode, pub: m.pub};
}
SOC = await makeSocial({with: (mid, acc) => { const s = TOGETHER.get(mid); return !!s && s.size > 1 && s.has(acc); }, DATA, send, log, txt, clip, wss, gameOf, barred, unban, mayIn: (code, acc) => DOORS.mayAcc(code, acc), titleOf: loadTitles(ROOT, log), NAME_MAX});
DOORS = makeDoors({rooms, send, log, txt, hasBlocked: (x, y) => SOC.hasBlocked(x, y), boots: makeBoots({DATA, log, madeAt: id => (SOC.byId(id) || {}).made || 0}), leave, migrate, relay, goneNote, NAME_MAX});
CHAT = makeChat({send, log, SOC, txt, ROOT, DATA});
server.listen(PORT, HOST, () => log(`Grimwood server on http://${HOST}:${PORT}  (game files from ${ROOT})`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { log('shutting down'); SOC.flush().finally(() => process.exit(0)); });
