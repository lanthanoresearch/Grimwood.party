// Grimwood Party server.
// - Serves the game (index.html, the app manifest, the service worker, icons, assets).
// - /ws is a WebSocket relay: the host's browser runs the night, everyone else's browser talks to it
//   through here. The server never simulates anything, so one small CPU core is plenty.
// - Keeps a public list of open games and answers "does this code exist" instantly.
// - Keeps simple accounts (name, look, settings) in data/accounts.json, logged in with a recovery code.
//
// Run:  PORT=8080 node server.js        (put Caddy or nginx in front of it for HTTPS)
// See docs/SERVER_SETUP.md for the full setup.
import http from 'node:http';
import {readFile, writeFile, rename, mkdir, stat} from 'node:fs/promises';
import {createHash, randomBytes} from 'node:crypto';
import {join, normalize, extname, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {WebSocketServer} from 'ws';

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
    res.writeHead(200, {'content-type': TYPES[extname(file)] || 'application/octet-stream', 'content-length': st.size,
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

/* ---------------- accounts ---------------- */
const ACC_FILE = join(DATA, 'accounts.json');
let ACC = {byId: {}};                         // id -> {id,name,ap,set,rc (hash), toks:{tokHash:lastSeen}}
let saveT = null;
const H = s => createHash('sha256').update(String(s)).digest('hex');
const tokFor = () => randomBytes(24).toString('base64url');
const rcFor = () => Array.from(randomBytes(12), b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('').replace(/(.{4})(?!$)/g, '$1-');
async function loadAcc() { try { ACC = JSON.parse(await readFile(ACC_FILE, 'utf8')); ACC.byId ||= {}; } catch (e) { ACC = {byId: {}}; } }
function saveAcc() {
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    try { await mkdir(DATA, {recursive: true}); const tmp = ACC_FILE + '.tmp'; await writeFile(tmp, JSON.stringify(ACC)); await rename(tmp, ACC_FILE); }
    catch (e) { log('could not save accounts', e.message); }
  }, 500);
}
const accByTok = tok => { if (!tok) return null; const h = H(tok); for (const a of Object.values(ACC.byId)) if (a.toks && a.toks[h]) return a; return null; };
const meOf = a => ({id: a.id, name: a.name || '', ap: a.ap || null, set: a.set || null, devices: Object.keys(a.toks || {}).length});
// Text people typed, before anyone else sees it: names 14 characters, game names 24, one line,
// no control or invisible characters, whitespace collapsed. The same rules as limitText in the page.
const NAME_MAX = 14, TITLE_MAX = 24;
const INVIS = /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\ufffb]|\udb40[\udc00-\udc7f]/g;
const txt = (v, n) => [...String(v ?? '').replace(/[\t\n\r\v\f\u2028\u2029]/g, ' ').replace(INVIS, '').replace(/[<>]/g, '')
  .replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim();
const clip = (v, n) => { try { const s = JSON.stringify(v); return s && s.length <= n ? v : null; } catch (e) { return null; } };
function account(ws, m) {
  const reply = o => send(ws, {t: 'acct', from: 'server', op: m.op, ...o});
  const op = m.op;
  if (op === 'new') {
    const id = 'u' + randomBytes(6).toString('hex'), tok = tokFor(), code = rcFor();
    ACC.byId[id] = {id, name: txt(m.name, NAME_MAX), ap: clip(m.ap, 4000), set: clip(m.set, 20000), rc: H(code.replace(/-/g, '')), toks: {[H(tok)]: Date.now()}};
    saveAcc(); ws.acc = id; return reply({ok: 1, tok, code, me: meOf(ACC.byId[id])});
  }
  if (op === 'login') {
    const h = H(String(m.rc || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    const a = Object.values(ACC.byId).find(a => a.rc === h);
    if (!a) return reply({err: 'That code does not match any account.'});
    const tok = tokFor(); a.toks[H(tok)] = Date.now(); saveAcc(); ws.acc = a.id;
    return reply({ok: 1, tok, me: meOf(a)});
  }
  const a = accByTok(m.tok);
  if (!a) return reply(op === 'me' ? {out: 1} : {err: 'You are not logged in.'});
  ws.acc = a.id; a.toks[H(m.tok)] = Date.now();
  if (op === 'me') return reply({ok: 1, me: meOf(a)});
  if (op === 'save') { if (m.name != null) a.name = txt(m.name, NAME_MAX); const ap = clip(m.ap, 4000), st = clip(m.set, 20000); if (ap) a.ap = ap; if (st) a.set = st; saveAcc(); return; }
  if (op === 'newcode') { const code = rcFor(); a.rc = H(code.replace(/-/g, '')); saveAcc(); return reply({ok: 1, code, me: meOf(a)}); }
  if (op === 'others') {
    const mine = H(m.tok), n = Object.keys(a.toks).length - 1; a.toks = {[mine]: Date.now()}; saveAcc();
    for (const c of wss.clients) if (c !== ws && c.acc === a.id) send(c, {t: 'acct', from: 'server', out: 1});
    return reply({ok: 1, n, me: meOf(a)});
  }
  if (op === 'logout') { delete a.toks[H(m.tok)]; saveAcc(); ws.acc = null; return reply({ok: 1}); }
  reply({err: 'Unknown request.'});
}

/* ---------------- rooms ---------------- */
// A room is a game, keyed by its 4-character code. The server hands out the code when the game is created
// ({t:'host'}) and the game keeps it for its whole life: the lobby, every night, the results and the next night,
// until the host closes it. The host proves it is the host with a secret key (only its hash is kept), so a
// host that reloads the page or loses its connection takes its game back under the same code.
// meta (from the host's 'lob' messages, sent in the lobby and every few seconds during a night) is what the
// open-games list and a peek show.
const CODE_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const KEEP_EMPTY = 10 * 60e3;               // an empty game with a host key keeps its code this long, for the host to come back
const rooms = new Map();                     // code -> {code, socks:Set, host, key, meta, playing, at, empty}
const roomOf = code => { let r = rooms.get(code); if (!r) { r = {code, socks: new Set(), host: null, key: null, meta: null, playing: false, at: Date.now(), empty: 0}; rooms.set(code, r); } return r; };
const liveHost = r => !!(r && r.host && r.host.readyState === 1);
function freeCode() {
  for (let i = 0; i < 2000; i++) {
    const c = Array.from(randomBytes(4), b => CODE_CH[b % CODE_CH.length]).join('');
    if (!rooms.has(c)) return c;
  }
  return null;
}
function leave(ws, code) {
  const r = rooms.get(code); if (!r) return;
  r.socks.delete(ws); ws.rooms.delete(code);
  if (r.host === ws) r.host = null;
  if (!r.socks.size) { if (r.key && !r.closed) r.empty = Date.now(); else rooms.delete(code); }
}
// cap on people from the host's own count (the host refuses too; this makes the answer instant)
const hostFull = r => !!(r.meta && r.meta.cap && r.meta.n >= r.meta.cap);
function openList() {
  const out = [];
  for (const r of rooms.values()) {
    const m = r.meta;
    if (!m || !m.open || !liveHost(r)) continue;
    out.push({code: r.code, name: m.name, host: m.host, n: m.n, max: m.max, cap: m.cap, mon: m.mon, len: m.len, ph: m.ph, at: r.at});
  }
  return out.sort((a, b) => b.at - a.at).slice(0, 50);
}
setInterval(() => { const now = Date.now(); for (const [c, r] of rooms) if (!r.socks.size && now - r.empty > KEEP_EMPTY) rooms.delete(c); }, 30e3);

/* ---------------- websocket relay ---------------- */
const wss = new WebSocketServer({server, path: '/ws', maxPayload: MAX_MSG, perMessageDeflate: false, clientTracking: true});
function send(ws, o) { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); }
const isCode = c => typeof c === 'string' && c.length >= 3 && c.length <= 40 && /^[A-Za-z0-9_-]+$/.test(c);
// relayed messages that only the host sends: from anyone else they are dropped
const HOST_ONLY = new Set(['s', 'go', 'ok', 'resume', 'add', 'hold', 'hello']);
wss.on('connection', (ws, req) => {
  ws.id = null; ws.rooms = new Set(); ws.alive = true; ws.acc = null; ws.tokens = 400; ws.last = Date.now();
  if (ws._socket && ws._socket.setNoDelay) ws._socket.setNoDelay(true);   // no Nagle: send every packet at once
  ws.on('pong', () => { ws.alive = true; });
  if (BUILD) send(ws, {t: 'ver', from: 'server', build: BUILD});
  ws.on('message', (data, binary) => {
    if (binary) return;
    // token bucket: 400 burst, refills 200/s. The host sends ~20 state packets a second.
    const now = Date.now(); ws.tokens = Math.min(400, ws.tokens + (now - ws.last) * .2); ws.last = now;
    if (--ws.tokens < 0) return;
    const raw = data.toString();
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    if (typeof m.from === 'string' && m.from.length <= 40 && m.from !== 'server') { if (!ws.id) ws.id = m.from; else if (m.from !== ws.id) return; }
    if (!ws.id) return;
    if (m.t === 'acct') return account(ws, m);
    if (m.t === 'list') return send(ws, {t: 'list', from: 'server', to: ws.id, rooms: openList()});
    if (m.t === 'ping') return send(ws, {t: 'pong', from: 'server', to: ws.id, c: m.c});
    // a new game: the server picks its code
    if (m.t === 'host') {
      const code = freeCode(); if (!code) return send(ws, {t: 'no', from: 'server', to: ws.id, why: 'busy'});
      const r = roomOf(code); r.host = ws; r.key = typeof m.key === 'string' && m.key.length >= 8 && m.key.length <= 80 ? H(m.key) : null;
      r.socks.add(ws); ws.rooms.add(code);
      return send(ws, {t: 'code', from: 'server', to: ws.id, code});
    }
    const code = m.code;
    if (!isCode(code)) return;
    // Asking to join a game that does not exist, or is full, gets an answer right away instead of a timeout.
    // A game can be joined at any time, in the lobby or in the middle of a night.
    if (m.t === 'join' || m.t === 'peek') {
      const r = rooms.get(code);
      if (!liveHost(r)) return send(ws, {t: 'no', from: 'server', to: ws.id, code, why: 'none'});
      if (!r.socks.has(ws) && (r.socks.size >= ROOM_MAX || hostFull(r))) return send(ws, {t: 'no', from: 'server', to: ws.id, code, why: 'full'});
      if (m.t === 'peek') return send(ws, {t: 'peek', from: 'server', to: ws.id, code, ok: 1, meta: r.meta});
    }
    if (m.t === 'bye') {
      const r = rooms.get(code);
      if (r && r.socks.has(ws)) { if (m.host && r.host === ws) r.closed = 1; relay(r, ws, m, raw); leave(ws, code); }
      return;
    }
    const r = roomOf(code);
    if (!r.socks.has(ws)) { if (r.socks.size >= ROOM_MAX) return send(ws, {t: 'no', from: 'server', to: ws.id, code, why: 'full'}); r.socks.add(ws); ws.rooms.add(code); r.empty = 0; }
    // names in what is passed on are cut to size here too, so a modified page cannot send a wall of text
    let out = raw;
    if (m.t === 'join') { m.name = txt(m.name, NAME_MAX); out = JSON.stringify(m); }
    if (m.t === 'lob') {
      // only the game's own host (by key) speaks for it; a game made before keys (or by a page without one) takes the first
      const k = typeof m.key === 'string' && m.key.length >= 8 && m.key.length <= 80 ? H(m.key) : null; delete m.key;
      if (r.key && k !== r.key) return;
      if (!r.key && k) r.key = k;
      if (r.host !== ws && liveHost(r) && !r.key) return;
      r.host = ws; r.closed = 0;
      if (!m.cfg || typeof m.cfg !== 'object') m.cfg = {};
      const c = m.cfg, P = Array.isArray(m.P) ? m.P.slice(0, 32) : [];
      m.P = P;
      for (const p of P) if (p && typeof p === 'object') p.name = txt(p.name, NAME_MAX);
      c.name = txt(c.name, TITLE_MAX);
      const ph = ['lobby', 'night', 'res'].includes(m.ph) ? m.ph : 'lobby'; m.ph = ph;
      r.meta = {open: !!c.open, name: c.name, host: (P[0] && P[0].name) || 'Someone', n: P.length, max: +c.ppl || 0, cap: Math.max(0, Math.min(ROOM_MAX, +c.cap || 0)), mon: +c.mon || 1, len: +c.len || 0, ph};
      if (ph === 'lobby') r.playing = false; else if (ph === 'night') r.playing = true;
      out = JSON.stringify(m);
    }
    if (HOST_ONLY.has(m.t) && r.key && liveHost(r) && r.host !== ws) return;
    if (m.t === 'go') r.playing = true;
    relay(r, ws, m, out);
  });
  // someone who just vanishes (closed the tab, lost signal): the host hears it as a 'bye' with drop:1,
  // so an AI can take over their person until they come back
  ws.on('close', () => {
    for (const code of [...ws.rooms]) {
      const r = rooms.get(code);
      if (r && ws.id && r.host !== ws) relay(r, ws, {}, JSON.stringify({t: 'bye', from: ws.id, code, drop: 1}));
      leave(ws, code);
    }
  });
  ws.on('error', () => {});
});
function relay(r, from, m, raw) {
  if (m.to) { for (const c of r.socks) if (c.id === m.to) { send(c, raw); return; } return; }
  for (const c of r.socks) if (c !== from) send(c, raw);
}
// drop dead connections; tell everyone how many people are around
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch (e) {} } }, 15000);
setInterval(() => {
  let g = 0; for (const r of rooms.values()) if (r.playing && r.socks.size) g++;
  const who = JSON.stringify({t: 'who', from: 'server', n: wss.clients.size, g, open: openList().length});
  for (const ws of wss.clients) send(ws, who);
}, 4000);

/* the game's build id: sent to everyone who connects, and to everyone at once when a new build lands on disk */
let BUILD = '';
async function readBuild() { try { return JSON.parse(await readFile(join(ROOT, 'version.json'), 'utf8')).build || ''; } catch (e) { return ''; } }
BUILD = await readBuild();
setInterval(async () => {
  const b = await readBuild();
  if (b && b !== BUILD) { BUILD = b; indexCache = null; log('new game build', b); const m = JSON.stringify({t: 'ver', from: 'server', build: b}); for (const c of wss.clients) send(c, m); }
}, 5000);

await loadAcc();
server.listen(PORT, HOST, () => log(`Grimwood server on http://${HOST}:${PORT}  (game files from ${ROOT})`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { log('shutting down'); clearTimeout(saveT); writeFile(ACC_FILE, JSON.stringify(ACC)).catch(() => {}).finally(() => process.exit(0)); });
