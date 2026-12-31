// Grimwood.Party: text chat, friend messages, proximity voice signalling and reports (owner msg 87).
//
// What the server does, and what it never does:
// - Game chat ({t:'chat'}) is passed from one player to the others in the same game and forgotten at once: nothing
//   is written down, so when the game goes away its chat is gone. In a night the dead say nothing (the
//   host's 'lob' says who is dead), and the monsters neither chat nor read the hunters (owner msg 94: their roar is
//   their only voice; 'go' and the host's 'lob' say who plays a monster). Only adults take part (the account's age, set by
//   the age question; see social.js), blocked people never reach each other, and personal details (phone numbers,
//   emails, addresses, links, handles on other apps) are refused here too, with the same detector the page uses
//   (src/js/71-filter.js, piiFind), in case a page was changed to skip it.
// - Friend messages ({t:'dm'}) are end-to-end encrypted by the pages (WebCrypto: ECDH P-256 per device, AES-GCM).
//   The server only sees who sends to whom and a sealed box it cannot open. It routes them between friends, and
//   keeps each one, in memory only, until a device of theirs says it has it ('got'; gone after 3 days or a restart: the
//   sender's page still knows which ones nobody has had yet, and sends those again). The same message sent twice (n: its
//   page's own number for it, for game chat too) is passed on once.
// - Voice ({t:'rtc'}) is peer to peer (WebRTC, encrypted with DTLS-SRTP). The server only passes the connection
//   offers between two adults in the same game, and hands out STUN/TURN addresses ({t:'ice'}). TURN credentials are
//   short-lived HMACs of a secret shared with coturn (deploy/turnserver.conf, the "REST API" scheme), so a relay
//   on our own server serves only our players.
// - Voice that cannot go straight ({t:'vr'}: small pieces of sound, src/js/96d-voice-relay.js) is passed on here: to the
//   people it names, in the same game, by the same rules as the offers (and never from the dead in a night). It is never
//   kept, written down or logged. It has hard limits for a player, a listener, a game and the whole server, and it is the
//   first thing left out: a line that is full or slow to answer (vrFits) gets no voice, so the night is not held up by it.
// - Reports ({t:'rep'}) are appended to data/reports.jsonl for a person to read: who reported whom, why, and the few
//   lines of chat the reporter chose to attach (what they saw on their own screen). `node server/reports.mjs` lists
//   them; `node server/reports.mjs ban <account>` takes someone out of game chat and voice (data/chat-bans.json,
//   read again here within 10 seconds, no restart).
import {readFileSync, statSync} from 'node:fs';
import {appendFile, mkdir} from 'node:fs/promises';
import {createHmac, randomBytes} from 'node:crypto';
import {join} from 'node:path';
import dgram from 'node:dgram';
import vm from 'node:vm';

const CHAT_MAX = 160;                       // characters in one game chat line (CHAT_MAX in the page)
const BOX_MAX = 6000;                        // bytes of one sealed friend message (the text is at most 1000 characters)
const QUEUE_MAX = 200, QUEUE_FROM = 80, QUEUE_MS = 3 * 864e5; // friend messages kept for someone offline: in all, from one friend
const KEYS_MAX = 8;                          // devices with a message key per account
const RTC_MAX = 16000;                       // one WebRTC offer or answer
/* voice through the server. A message is 40 ms of sound (25 a second), about 250 bytes (Opus) or 600 (ADPCM), and goes to as
   many as need it: with nobody connected directly, one person talking to eleven costs 60 to 160 kB a second out */
const VR_MAX = 1700, VR_D = 1400;            // characters: the whole message, and the sound in it
const VR_SLOW = 4096;                        // bytes still waiting for a connection: no voice for it until they are gone
const VR_SOFT = 250, VR_HARD = 600, VR_ASK = 400, VR_VOICES = 8;   // ms, and voices at once (vrFits)
const VR_PLAYER = [24e3, 48e3], VR_PLAYER_N = [40, 60];   // a second, and at once: characters in from one player, and messages
const VR_EAR = [60e3, 90e3];                 // and out to one listener: four to eight voices at once
const VR_ROOM = 400e3;                       // characters a second out for one game
const VR_ALL = Math.max(0, +(process.env.GW_VOICE_KBPS || 30000)) * 125;   // and for the whole server (kbit/s; 0: no voice through it)
/* a bucket: rate a second, at most top. Takes n out of it, or says no */
const vrPour = (o, k, rate, top, n) => { const now = Date.now(), b = o[k] || (o[k] = {n: top, at: now}); b.n = Math.min(top, b.n + (now - b.at) * rate / 1e3); b.at = now; if (b.n < n) return false; b.n -= n; return true; };

function limiter() {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 3600e3) hits.delete(k); }, 600e3).unref();
  return (key, n, ms) => {
    const now = Date.now(), v = (hits.get(key) || []).filter(t => now - t < ms);
    if (v.length >= n) { hits.set(key, v); return false; }
    v.push(now); hits.set(key, v); return true;
  };
}

/* the page's own filter for a title somebody typed (a shared loadout's name), as a player with the family-friendly filter on sees it:
   cleaned, and nothing at all when it holds personal details. '' for everything when the file cannot be read */
export function loadTitles(root, log) {
  try {
    const ctx = vm.createContext({atob: s => Buffer.from(s, 'base64').toString('binary'), Buffer});
    return vm.runInContext(readFileSync(join(root, 'src/js/71-filter.js'), 'utf8') + '\n;(s => { const t = limitText(s, TITLE_MAX); return piiFind(t) ? "" : cleanTitle(t) })', ctx);
  } catch (e) { log('names of shared loadouts: the filter is unavailable (' + e.message + '), they go without one'); return () => ''; }
}

/* the page's own personal-details detector, so both sides agree on what is refused */
function loadPii(root, log) {
  try {
    const src = readFileSync(join(root, 'src/js/71-filter.js'), 'utf8');
    const ctx = vm.createContext({atob: s => Buffer.from(s, 'base64').toString('binary'), Buffer});
    return vm.runInContext(src + '\n;piiFind', ctx);
  } catch (e) { log('chat: personal-details check unavailable (' + e.message + '): game chat is refused'); return null; }
}

/**
 * @param o.send   send(ws, obj)
 * @param o.log    logger
 * @param o.SOC    social.js (ageOf, accOf, byId, byFc, socksOf, areFriends, blocked, save)
 * @param o.txt    text cleaner (same rules as limitText in the page)
 * @param o.ROOT   the game's folder (for src/js/71-filter.js)
 * @param o.DATA   data folder (reports.jsonl)
 */
export function makeChat({send, log, SOC, txt, ROOT, DATA}) {
  const allow = limiter();
  const piiFind = loadPii(ROOT, log);
  const queue = new Map();                   // account id -> [{at, msg}] friend messages waiting for them
  const recent = new Map();                  // room code -> Map(socket id -> account id) of everyone who chatted there (for reports)
  let seq = 0;
  /* what was passed on lately, by who sent it and its number there: a page that heard no answer (its line dropped, the
     answer came too late) sends it again with the same number, and hears the first answer again. Never the words */
  const passed = new Map();
  const did = (who, n) => { const v = n && passed.get(who + ' ' + n); return v && Date.now() - v.at < v.ms ? v : null; };
  const didIt = (who, n, v, ms) => { if (n) { passed.set(who + ' ' + n, {...v, at: Date.now(), ms}); if (passed.size > 40000) passed.delete(passed.keys().next().value); } };
  setInterval(() => { const now = Date.now(); for (const [k, v] of passed) if (now - v.at >= v.ms) passed.delete(k); }, 60e3).unref();
  /* accounts kept out of game chat and voice by the owner (server/reports.mjs ban) */
  const BANS = join(DATA, 'chat-bans.json');
  let bans = new Set(), bansAt = -1;
  const bansLoad = () => {
    let t = 0; try { t = statSync(BANS).mtimeMs; } catch (e) { t = 0; }
    if (t === bansAt) return; bansAt = t;
    try { const j = t ? JSON.parse(readFileSync(BANS, 'utf8')) : {}; bans = new Set(Object.keys(j && j.byAcc || {})); }
    catch (e) { log('chat: could not read chat-bans.json', e.message); }
  };
  bansLoad(); setInterval(bansLoad, 10e3).unref();
  const banned = ws => !!(ws.acc && bans.has(ws.acc));
  const adult = ws => SOC.ageOf(ws) === 'a' && !banned(ws);
  const notWhy = ws => banned(ws) ? 'banned' : SOC.ageOf(ws) === 'm' ? 'minor' : 'age';
  const apart = (x, y) => !!(x.acc && y.acc && SOC.blocked(x.acc, y.acc));
  /* in a night: the connections that play a monster (r.mons, from 'go' and the host's 'lob'; null outside a night).
     They take no part in game chat or voice until the night is over (owner msg 94). */
  const isMon = (r, ws) => !!(r.mons && r.mons.has(ws.id));

  /* The limits against spam (owner msg 160). Nobody is told about them: a line over them just says "Not sent.", the reason is 'no'.
     Counted for the connection, the account (more tabs give no more) and the address; the same words again and again count as
     spam too, and who keeps running into them is quiet for two minutes. Nobody who writes by hand meets any of it. */
  const said = new Map();                    // account id -> [{x, at}] its last lines (words only, for a minute, in memory)
  const flooding = (ws, x) => {
    if (hushed.get(ws.acc) > Date.now()) return true;
    const w = x.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '').replace(/(.)\1{2,}/gu, '$1') || x, now = Date.now();
    const L = (said.get(ws.acc) || []).filter(l => now - l.at < 60e3), same = L.filter(l => l.x === w);
    const over = !allow('c:' + ws.id, 6, 8e3) || !allow('ca:' + ws.acc, 6, 8e3) || !allow('cm:' + ws.acc, 40, 60e3) || !allow('ci:' + ws.ip, 120, 60e3)
      || same.filter(l => now - l.at < 15e3).length >= 2 || same.length >= 4;
    if (!over) { L.push({x: w, at: now}); said.set(ws.acc, L); if (said.size > 5000) said.delete(said.keys().next().value); return false; }
    if (!allow('cs:' + ws.acc, 8, 60e3)) { hushed.set(ws.acc, now + 120e3); if (hushed.size > 5000) hushed.delete(hushed.keys().next().value); log('chat: an account is quiet for two minutes (spam)'); }
    return true;
  };
  const hushed = new Map();                  // account id -> until when
  /* ---------- game chat: {t:'chat', code, x, k} -> everyone else in the game who may read it ---------- */
  function roomChat(ws, r, m) {
    const err = (why, extra) => send(ws, {t: 'chat', from: 'server', to: ws.id, code: r.code, err: why, n: m.n, ...extra});
    if (!ws.acc) return err('sign');
    if (!adult(ws)) return err(notWhy(ws));
    const num = typeof m.n == 'string' ? m.n.slice(0, 24) : '', was = did(r.code + ' ' + ws.id, num);
    if (was) return send(ws, {t: 'chat', from: 'server', to: ws.id, code: r.code, ok: 1, n: m.n, got: was.got});
    if (isMon(r, ws)) return err('mon');
    const x = txt(m.x, CHAT_MAX);
    if (!x) return err('empty');
    if (flooding(ws, x)) return err('no');
    if (!piiFind) return err('off');
    const p = piiFind(x);
    if (p) return err('pii', {k: p.k});
    // in a night the host says who is dead (r.dead, from 'lob'): they say nothing until it is over, whatever their page claims
    if (r.meta && r.meta.ph === 'night' && r.dead && r.dead.has(ws.id)) return err('dead');
    const k = m.k === 'team' ? 'team' : 'all';
    const out = JSON.stringify({t: 'chat', from: ws.id, code: r.code, x, k, n: m.n, at: Date.now()});
    let got = 0;
    for (const c of r.socks) if (c !== ws && adult(c) && !apart(c, ws) && !isMon(r, c)) { send(c, out); got++; }
    if (!recent.has(r.code)) recent.set(r.code, new Map());
    recent.get(r.code).set(ws.id, ws.acc);
    didIt(r.code + ' ' + ws.id, num, {got: got ? 1 : 0}, 600e3);
    send(ws, {t: 'chat', from: 'server', to: ws.id, code: r.code, ok: 1, n: m.n, got: got ? 1 : 0});   // (somebody or nobody: a number would tell who cannot read it)
  }
  /* ---------- voice signalling: offers, answers and ICE candidates between two adults in one game ---------- */
  function roomRtc(ws, r, m, raw) {
    if (raw.length > RTC_MAX || typeof m.to != 'string') return;
    if (!adult(ws)) return send(ws, {t: 'rtc', from: 'server', to: ws.id, code: r.code, err: notWhy(ws), peer: m.to});
    if (!allow('r:' + ws.id, 300, 10e3)) return;
    // no voice link to or from a monster during a night (the pages hang up on them when the night starts)
    if (isMon(r, ws)) return send(ws, {t: 'rtc', from: 'server', to: ws.id, code: r.code, err: 'mon', peer: m.to});
    for (const c of r.socks) if (c.id === m.to) {
      if (c === ws || !adult(c) || apart(c, ws) || isMon(r, c)) return send(ws, {t: 'rtc', from: 'server', to: ws.id, code: r.code, err: 'peer', peer: m.to});
      return send(c, raw);
    }
  }
  /* voice presence ({t:'vs'}: talking, muted, which channel) is tiny and goes to the game's other adults */
  function roomVs(ws, r, m, raw) {
    if (raw.length > 400 || !adult(ws) || isMon(r, ws) || !allow('v:' + ws.id, 40, 2e3)) return;
    for (const c of r.socks) if (c !== ws && adult(c) && !apart(c, ws) && !isMon(r, c)) send(c, raw);
  }
  /* a piece of a voice for the people who have no direct connection to the one who talks: {to:[ids], q, c, b, d:[base64]}.
     Who may not hear it does not get it; the sender is told only what stands in their own way, now and then */
  const vrAll = {};
  /* does one more voice fit on the line to c? What waits for a slow line waits mostly in the system's own buffers, where bufferedAmount
     does not see it, and every message of the game after it waits too. A ping goes the same way behind all of it, and every
     browser answers it by itself. Later than this line's best by VR_SOFT, twice: one voice fewer at a time (who began first is
     kept whole, instead of all of them in shreds). By VR_HARD: none until it answers in time, and if that comes again soon none for a while.
     More again after some seconds, longer each time it proves too much */
  function vrFits(c, id) {
    const now = Date.now(); let p = c.vrP;
    const cut = n => { if (n >= p.max) return; p.hold = now - p.cut < 3 * p.hold ? Math.min(60e3, 2 * p.hold) : 3e3; p.max = n; p.cut = p.up = now; };
    if (!p) { p = c.vrP = {at: 0, wait: false, n: 0, best: 800, rtt: 0, soft: 0, hard: 0, max: VR_VOICES, hold: 3e3, cut: 0, up: 0, who: new Map()};
      c.on('pong', d => { if (!p.wait || String(d) !== 'v' + p.n) return; p.wait = false; p.rtt = Date.now() - p.at; p.best = Math.min(p.best, p.rtt); p.soft = p.rtt > p.best + VR_SOFT ? p.soft + 1 : 0; }); }
    if (!p.wait && now - p.at > VR_ASK) { if (now - p.at > 3e3) p.rtt = p.soft = 0; p.wait = true; p.at = now; try { c.ping('v' + ++p.n); } catch (e) {} }
    for (const [k, t] of p.who) if (now - t > 700) p.who.delete(k);
    p.who.set(id, now);
    if (Math.max(p.rtt, p.wait ? now - p.at : 0) > p.best + VR_HARD) { if (now - p.hard > 1500) { if (now - p.hard < 10e3) cut(0); p.hard = now; } return false; }
    if (p.soft >= 2) { p.soft = 0; cut(Math.max(1, Math.min(p.who.size, p.max) - 1)); }
    if (p.max < VR_VOICES && now - p.up > p.hold) { p.max++; p.up = now; }
    let i = 0; for (const k of p.who.keys()) { if (k === id) break; i++; }
    return i < p.max;
  }
  function roomVr(ws, r, m, raw) {
    const no = why => { if (Date.now() - (ws.vrNo || 0) > 5e3) { ws.vrNo = Date.now(); send(ws, {t: 'vr', from: 'server', to: ws.id, code: r.code, err: why}); } };
    if (!VR_ALL || raw.length > VR_MAX || !Array.isArray(m.to) || !Array.isArray(m.d) || !m.d.length || m.d.length > 4) return;
    if (!vrPour(ws, 'vrN', ...VR_PLAYER_N, 1) || !vrPour(ws, 'vrB', ...VR_PLAYER, raw.length)) return;
    if (!adult(ws)) return no(notWhy(ws));
    if (isMon(r, ws)) return no('mon');
    if (r.meta && r.meta.ph === 'night' && r.dead && r.dead.has(ws.id)) return no('dead');
    let n = 0; for (const x of m.d) { if (typeof x !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(x)) return; n += x.length; }
    if (n > VR_D) return;
    const to = new Set(m.to.slice(0, 16)), L = [], out = JSON.stringify({t: 'vr', from: ws.id, code: r.code, q: m.q & 65535, c: m.c === 1 ? 1 : 0, b: m.b ? 1 : undefined, d: m.d});
    for (const c of r.socks) if (c !== ws && to.has(c.id) && c.readyState === 1 && c.bufferedAmount < VR_SLOW && adult(c) && !apart(c, ws) && !isMon(r, c) && vrFits(c, ws.id) && vrPour(c, 'vrE', ...VR_EAR, out.length)) L.push(c);
    if (!L.length) return;
    if (!vrPour(r, 'vrB', VR_ROOM, VR_ROOM, out.length * L.length) || !vrPour(vrAll, 'b', VR_ALL, VR_ALL, out.length * L.length)) return no('busy');
    for (const c of L) send(c, out);
  }
  /* returns true when the message was one of ours (handled or dropped), false to let the relay carry on */
  function room(ws, r, m, raw) {
    if (m.t === 'chat') { roomChat(ws, r, m); return true; }
    if (m.t === 'rtc') { roomRtc(ws, r, m, raw); return true; }
    if (m.t === 'vs') { roomVs(ws, r, m, raw); return true; }
    if (m.t === 'vr') { roomVr(ws, r, m, raw); return true; }
    return false;
  }
  /* a game that closed takes its chat with it (there was nothing stored; this forgets who chatted there) */
  function roomGone(code) { recent.delete(code); }
  /* who plays a monster tonight: from the night's setup ('go': entities with mon and the connection that owns them),
     so the rule holds from the first second, before the host's next 'lob' */
  function roomGo(r, m) {
    const E = m && m.setup && Array.isArray(m.setup.ents) ? m.setup.ents : [];
    r.mons = new Set(E.filter(e => e && e.mon && e.own).slice(0, 8).map(e => String(e.own).slice(0, 40)));
  }
  /* the host's 'lob': in a night it lists the monsters' connections (mons) like the dead; any other phase clears it */
  function roomLob(r, m, ph) {
    if (ph !== 'night') { r.mons = null; return; }
    if (Array.isArray(m.mons)) r.mons = new Set(m.mons.slice(0, 8).map(x => String(x).slice(0, 40)));
    else if (!r.mons) r.mons = new Set();
  }

  /* ---------- STUN and TURN for voice ---------- */
  const STUN = String(process.env.GW_STUN_URLS || 'stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302').split(',').map(s => s.trim()).filter(Boolean);
  const TURN = String(process.env.GW_TURN_URLS || '').split(',').map(s => s.trim()).filter(Boolean);
  const TURN_SECRET = process.env.GW_TURN_SECRET || '';
  const TURN_TTL = 6 * 3600;
  log('voice relay (TURN): ' + (TURN.length && TURN_SECRET ? TURN.join(' ') : 'not set up, STUN only (deploy/TURN.md)'));
  /* is our own relay answering? (a STUN binding request to coturn on this machine, once at start) */
  if (TURN.length && TURN_SECRET && process.env.GW_TURN_CHECK !== '0') {
    const sock = dgram.createSocket('udp4'), id = randomBytes(12);
    let fin = false;
    const done = (ok) => { if (fin) return; fin = true; clearTimeout(t); try { sock.close(); } catch (e) {} log('voice relay (TURN) on this machine ' + (ok ? 'answers' : 'does not answer on 3478/udp: voice for players behind strict NATs will fail (systemctl status coturn)')); };
    const t = setTimeout(() => done(false), 3000); t.unref();
    sock.on('message', b => { if (b.length >= 20 && b.readUInt16BE(0) === 0x0101 && b.subarray(8, 20).equals(id)) done(true); });
    sock.on('error', () => done(false));
    const req = Buffer.alloc(20); req.writeUInt16BE(0x0001, 0); req.writeUInt16BE(0, 2); req.writeUInt32BE(0x2112A442, 4); id.copy(req, 8);
    sock.send(req, 3478, '127.0.0.1', e => { if (e) done(false); });
    sock.unref();
  }
  function ice(ws) {
    if (!adult(ws)) return send(ws, {t: 'ice', from: 'server', to: ws.id, err: notWhy(ws)});
    const L = STUN.length ? [{urls: STUN}] : [];
    if (TURN.length && TURN_SECRET) {
      // coturn use-auth-secret: username "<expiry>:<who>", password base64(HMAC-SHA1(secret, username))
      const username = (Math.floor(Date.now() / 1e3) + TURN_TTL) + ':' + (ws.acc || ws.id);
      L.push({urls: TURN, username, credential: createHmac('sha1', TURN_SECRET).update(username).digest('base64')});
    }
    send(ws, {t: 'ice', from: 'server', to: ws.id, ice: L, ttl: TURN_TTL, vr: VR_ALL ? 1 : undefined});
  }

  /* ---------- friend messages (end-to-end encrypted by the pages) ---------- */
  const DEV_RE = /^[a-z0-9]{6,24}$/, B64_RE = /^[A-Za-z0-9_-]{16,200}$/;
  const keysOf = a => Object.entries(a.keys || {}).map(([d, v]) => ({d, k: v.k}));
  /* closed to messages: under 18, or an adult who switched them off (Settings, Voice and chat). One answer for both, or
     'closed' would tell every friend who is a child */
  const shut = b => SOC.ageOfId(b.id) === 'm' || !!(b.set && b.set.vc && typeof b.set.vc == 'object' && 'dm' in b.set.vc && !b.set.vc.dm);
  /* live only to connections that gave their key (ws.dev). One that did not takes no messages, such as a child's locked
     device signed in to a grown-up's account: they wait then, for a device that does */
  const waiting = id => { const q = (queue.get(id) || []).filter(x => Date.now() - x.at < QUEUE_MS); if (q.length) queue.set(id, q); else queue.delete(id); return q; };
  /* kept until a device of theirs says it has it ('got'): a phone that lost its signal a moment ago still counts as here.
     A page from before says nothing back: what it was handed counts as had */
  function deliver(b, msg) {
    const S = SOC.ageOfId(b.id) === 'a' ? [...SOC.socksOf(b.id)].filter(c => c.dev) : [];
    for (const c of S) send(c, msg);
    if (S.some(c => !c.acks)) return true;
    const q = waiting(b.id); q.push({at: Date.now(), msg}); queue.set(b.id, q);
    return false;
  }
  /* a device has them: the ones they are from hear it (their 'waiting' ends) */
  function gotIt(b, mids) {
    const q = waiting(b.id), had = q.filter(x => mids.includes(x.msg.mid)); if (!had.length) return;
    const left = q.filter(x => !had.includes(x)); if (left.length) queue.set(b.id, left); else queue.delete(b.id);
    for (const {msg} of had) {
      const v = did('dm ' + msg.f, msg.n); if (v) v.live = 1;
      for (const c of SOC.socksOf(msg.f)) send(c, {t: 'dm', from: 'server', op: 'send', to: c.id, ok: 1, n: msg.n, mid: msg.mid, at: msg.at, live: 1});
    }
  }
  function dm(ws, m) {
    const reply = o => send(ws, {t: 'dm', from: 'server', to: ws.id, op: m.op, ...o});
    const a = SOC.accOf(ws);
    if (!a) return reply({err: 'sign'});
    // this device's public key (raw P-256 point, base64url): friends encrypt to it
    if (m.op === 'key') {
      if (!DEV_RE.test(String(m.dev)) || !B64_RE.test(String(m.pub))) return reply({err: 'bad'});
      a.keys = a.keys && typeof a.keys == 'object' ? a.keys : {};
      a.keys[m.dev] = {k: m.pub, at: Date.now()};
      const ks = Object.entries(a.keys).sort((x, y) => y[1].at - x[1].at);
      if (ks.length > KEYS_MAX) for (const [d] of ks.slice(KEYS_MAX)) delete a.keys[d];
      SOC.save(); ws.dev = m.dev; ws.acks = !!m.acks;
      return reply({ok: 1});
    }
    /* nobody under 18 writes or gets messages (owner msg 183); what waited for them is dropped. Who has not answered
       the age question yet gets nothing either, but what waits for them goes on waiting */
    const age = SOC.ageOf(ws);
    if (age === '') return m.op === 'typing' ? undefined : m.op === 'pull' ? reply({ok: 1, n: 0}) : reply({err: 'age', n: m.n, id: m.id});
    if (age === 'm') { queue.delete(a.id); return m.op === 'typing' ? undefined : m.op === 'pull' ? reply({ok: 1, n: 0}) : reply({err: 'minor', n: m.n, id: m.id}); }
    // the keys of a friend's devices (and of your own other devices, so they can read what you send)
    if (m.op === 'keys') {
      const b = m.id === a.id ? a : SOC.byId(m.id);
      if (!b || b !== a && (!SOC.areFriends(a.id, b.id) || SOC.blocked(a.id, b.id))) return reply({err: 'friend', id: m.id});
      /* (says so before anything is sent. A page from before does not know 'shut': with no keys it would ask the friend to
         update, so it gets the asker's own, seals to nobody else, and hears 'closed' when it sends) */
      if (b !== a && shut(b)) return reply({ok: 1, id: b.id, keys: keysOf(a), mine: keysOf(a), shut: 1});
      return reply({ok: 1, id: b.id, keys: keysOf(b), mine: keysOf(a)});
    }
    // messages that waited while this account was away
    if (m.op === 'pull') {
      /* (from somebody who is their friend no more, or blocked, since: never handed over) */
      const q = waiting(a.id).filter(x => SOC.areFriends(a.id, x.msg.f) && !SOC.blocked(a.id, x.msg.f));
      if (ws.acks && q.length) queue.set(a.id, q); else queue.delete(a.id);
      for (const x of q) send(ws, x.msg);
      return reply({ok: 1, n: q.length});
    }
    if (m.op === 'got') { if (Array.isArray(m.ids)) gotIt(a, m.ids.slice(0, QUEUE_MAX)); return; }
    if (m.op === 'send') {
      const b = SOC.byId(m.id);
      if (!b || !SOC.areFriends(a.id, b.id) || SOC.blocked(a.id, b.id)) return reply({err: 'friend', n: m.n});
      if (shut(b)) return reply({err: 'closed', n: m.n});
      const n = String(m.n || '').slice(0, 24), was = did('dm ' + a.id, n);
      if (was) return reply({ok: 1, n, mid: was.mid, at: was.at0, live: was.live});
      const box = m.box;
      let size = 0; try { size = JSON.stringify(box).length; } catch (e) {}
      if (!box || typeof box != 'object' || !size || size > BOX_MAX) return reply({err: 'big', n: m.n});
      if (!allow('d:' + a.id, 20, 10e3) || !allow('dh:' + a.id, 400, 3600e3)) return reply({err: 'no', n: m.n});
      const q = waiting(b.id);
      if (q.length >= QUEUE_MAX || q.filter(x => x.msg.f === a.id).length >= QUEUE_FROM) return reply({err: 'full', n: m.n});
      const at = Date.now(), id = 'm' + (++seq).toString(36) + randomBytes(3).toString('hex');
      const msg = {t: 'dm', from: 'server', op: 'msg', f: a.id, id: b.id, mid: id, n, at, box};
      const live = deliver(b, msg) ? 1 : 0;
      didIt('dm ' + a.id, n, {mid: id, at0: at, live}, QUEUE_MS);
      for (const c of SOC.socksOf(a.id)) if (c !== ws) send(c, msg);   // your other devices see what you sent
      return reply({ok: 1, n, mid: id, at, live});
    }
    if (m.op === 'typing') {
      const b = SOC.byId(m.id);
      if (!b || !SOC.areFriends(a.id, b.id) || SOC.ageOfId(b.id) !== 'a' || shut(b) || !allow('t:' + a.id, 20, 10e3)) return;
      for (const c of SOC.socksOf(b.id)) send(c, {t: 'dm', from: 'server', op: 'typing', f: a.id});
      return;
    }
    return reply({err: 'op'});
  }

  /* ---------- reports: written down for a person to look at ---------- */
  async function report(ws, m, roomsOf) {
    const reply = o => send(ws, {t: 'rep', from: 'server', to: ws.id, ...o});
    const a = SOC.accOf(ws);
    if (!a) return reply({err: 'sign'});
    if (!allow('rep:' + a.id, 12, 3600e3)) return reply({err: 'fast'});
    // who: by friend code, by account id, or by their connection in a game you share
    let b = m.fc ? SOC.byFc(m.fc) : m.id ? SOC.byId(m.id) : null, sid = '';
    if (!b && typeof m.sid == 'string') {
      for (const r of roomsOf(ws)) for (const c of r.socks) if (c.id === m.sid && c.acc) { b = SOC.byId(c.acc); sid = c.id; }
      if (!b) for (const r of roomsOf(ws)) { const acc = recent.get(r.code) && recent.get(r.code).get(m.sid); if (acc) b = SOC.byId(acc); }
    }
    if (!b) return reply({err: 'who'});
    if (b === a) return reply({err: 'self'});
    const WHY = ['harass', 'hate', 'sexual', 'personal', 'cheat', 'spam', 'minor', 'other'];
    const rec = {at: new Date().toISOString(), by: a.id, byName: a.name || '', of: b.id, ofName: b.name || '', ofFc: b.fc, why: WHY.includes(m.why) ? m.why : 'other',
      note: txt(m.note, 300), code: typeof m.code == 'string' ? m.code.slice(0, 8) : '', sid: sid || undefined,
      lines: Array.isArray(m.lines) ? m.lines.slice(-10).map(l => txt(l, CHAT_MAX + 20)).filter(Boolean) : []};
    try { await mkdir(DATA, {recursive: true}); await appendFile(join(DATA, 'reports.jsonl'), JSON.stringify(rec) + '\n'); }
    catch (e) { log('could not save a report', e.message); return reply({err: 'save'}); }
    log('report', rec.why, 'about', b.id, 'from', a.id);
    return reply({ok: 1});
  }

  return {room, roomGone, roomGo, roomLob, ice, dm, report, _queue: queue};
}
