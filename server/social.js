// Grimwood.Party: accounts, friends, presence, invites and push notifications.
//
// Accounts are automatic. Every device gets one the first time the game connects ({t:'acct', op:'hello'} with no
// token): no sign-up, no email, no password. The device keeps a token; the account keeps the name, look, settings,
// a few totals, the friends and the push subscriptions. To use the same account on another device the player makes
// a short-lived sign-in code (op 'link', ten minutes, one use) or uses the permanent recovery code (op 'login').
//
// Friends: every account has a six-character friend code. A request goes to a code (or to someone you played with,
// whose code their game passed on); the other side accepts or declines. Friends see each other's presence
// (offline, in the menus, playing alone, in a lobby, in the woods, between nights) with the game's code, so they can
// join with one tap, and can invite each other into their game.
//
// Notifications: live over the WebSocket while the game is open; Web Push (VAPID; keys made on first run and kept in
// data/vapid.json) when it is closed or hidden: "<friend> invited you", "<friend> wants to be friends",
// "<friend> is playing", "<friend> is online". Everything that reaches someone else is rate-limited.
//
// The player directory and profiles (op 'dir', 'prof'): everyone with a name is listed, searchable by name (any part,
// any case) or by friend code (exact). Anyone can send anyone a request; the other side accepts or declines. A decline
// is quiet: the sender keeps seeing "Asked" until the request runs out (30 days) or they take it back. Block stops
// someone's requests for good (they are not told) and hides you from them. A profile shows the look, the friend code,
// achievements, play totals and the build; when they joined, when they started playing and how many friends they have
// show only if they turned that on (all three are off by default). Online status shows to everyone, friends only or
// nobody (default: everyone, and to people who are not friends only as "online" or "playing", never the game).
import {readFile, writeFile, rename, mkdir} from 'node:fs/promises';
import {createHash, randomBytes} from 'node:crypto';
import {join} from 'node:path';

const H = s => createHash('sha256').update(String(s)).digest('hex');
const CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';           // no look-alikes (0/O, 1/I/L)
const randCode = n => Array.from(randomBytes(n), b => CH[b % CH.length]).join('');
const tokFor = () => randomBytes(24).toString('base64url');
const rcFor = () => randCode(16).replace(/(.{4})(?!$)/g, '$1-');
const norm = (s, n) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, n);
const FC_RE = /^[A-Z0-9]{6}$/;
const INV_OUT = 900e3, INV_LOTS = 5;                    // an invite stands for 15 minutes; all friends at once: 5 times in 10 minutes
const FRIENDS_MAX = 200, REQ_IN_MAX = 100, BLOCK_MAX = 500, ACH_MAX = 400;
const REQ_TTL = 30 * 864e5;                             // a request (answered "no" or not at all) runs out after 30 days
const LO_WAIT = 20, LO_WAIT_ONE = 3, LO_MANY = 10;       // shared loadouts: waiting for somebody at most, from one friend at most, friends at a time
const DIR_PAGE = 24;                                    // people per page of the directory
const PV0 = {made: 0, first: 0, nfr: 0, on: 'all'};      // profile privacy: the optional fields are off by default
const ON_VIS = ['all', 'fr', 'no'];
const NIGHTS_KEPT = 40;                                  // the last nights counted for an account, so none counts twice (a page keeps 30 waiting)
const MODE_RE = /^[a-z]{2,12}$/;                        // a mode of the game, in the totals
const ACH_RE = /^[A-Za-z0-9_.-]{1,40}$/;
/* names compared the way people type them: any case, accents and spacing ignored */
const fold = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const int = (v, lo, hi) => { const n = Math.floor(+v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
const obj = v => v && typeof v == 'object' && !Array.isArray(v) ? v : {};
/* Player names: one account to a name (any case, accents or spacing), one change a day, two on the first day. */
const NAME_A = ['Quiet', 'Amber', 'Grey', 'Lucky', 'Wild', 'Mossy', 'Swift', 'Hollow', 'Pale', 'Rusty', 'Silver', 'Dusky', 'Bold', 'Calm', 'Cedar', 'Storm', 'Pine', 'Ember', 'Frost', 'Mist', 'Stone', 'Moss',
    'Ash', 'Birch', 'Dusk', 'Dawn', 'Rain', 'Snow', 'Gale', 'Hazel', 'Maple', 'Alder', 'Rowan', 'Aspen', 'Larch', 'Holly', 'Brave', 'Keen', 'Sly', 'Wry', 'True', 'Kind', 'Fierce', 'Gentle', 'Silent', 'Humble', 'Jolly', 'Merry', 'Noble', 'Rapid', 'Sharp', 'Sleek', 'Steady', 'Weary', 'Wise', 'Young', 'Old', 'Grim', 'Glad', 'Umber', 'Ochre', 'Sable', 'Russet', 'Tawny', 'Ashen', 'Cinder', 'Copper', 'Timber', 'River', 'Meadow', 'Valley', 'Forest', 'Willow', 'Autumn', 'Winter', 'Summer', 'Spring'],
  NAME_B = ['Heron', 'Fox', 'Wren', 'Otter', 'Hare', 'Owl', 'Crow', 'Lynx', 'Badger', 'Finch', 'Stag', 'Moth', 'Toad', 'Hawk', 'Vole', 'Robin', 'Kestrel', 'Thistle', 'Fern', 'Willow', 'Creek', 'Ridge',
    'Bear', 'Wolf', 'Boar', 'Deer', 'Elk', 'Moose', 'Marten', 'Weasel', 'Beaver', 'Rabbit', 'Falcon', 'Sparrow', 'Swallow', 'Thrush', 'Magpie', 'Raven', 'Lark', 'Diver', 'Pigeon', 'Panther', 'Cougar', 'Coyote', 'Jackal', 'Bison', 'Ibex', 'Goat', 'Lamb', 'Seal', 'Pike', 'Trout', 'Perch', 'Salmon', 'Beetle', 'Cricket', 'Spider', 'Mantis', 'Hornet', 'Wasp', 'Newt', 'Frog', 'Snake', 'Adder', 'Viper', 'Turtle', 'Ferret', 'Mink', 'Shrew', 'Crane', 'Snipe', 'Plover', 'Curlew', 'Osprey', 'Puffin', 'Dipper', 'Wagtail'];
export const NAME_POOL = {A: NAME_A, B: NAME_B};
/* base with a number on the end, cut to fit the name limit without ever cutting the number off */
export function numberName(base, n, max = 14) {
  const sfx = ' ' + n;
  if (base.length + sfx.length <= max) return base + sfx;
  let b = base.slice(0, Math.max(1, max - sfx.length)).replace(/\s+\S*$/, '').trim();
  if (!b) b = base.slice(0, Math.max(1, max - sfx.length)).trim();
  return (b + sfx).slice(0, max).trim();
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const dayKey = ms => new Date(ms || Date.now()).toISOString().slice(0, 10);
const SIGNIN_MS = 10 * 60e3;                            // a sign-in code works for ten minutes, once
const PLAY_PUSH_GAP = 30 * 60e3;                        // "is playing" at most once per friend per half hour
const ON_PUSH_GAP = 3 * 3600e3;                         // "is online" at most once per friend every three hours,
const ON_AWAY = +process.env.GW_ON_AWAY_MS || 10 * 60e3;  // only after ten minutes or more away (not a reload),
const ON_WAIT = +process.env.GW_ON_WAIT_MS || 15e3;       // and only if they are still on (and not playing) 15 s later

/* a simple sliding-window limit: true while key has had fewer than n hits in the last ms */
function limiter() {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 3600e3) hits.delete(k); }, 600e3).unref();
  const allow = (key, n, ms) => {
    const now = Date.now(), v = (hits.get(key) || []).filter(t => now - t < ms);
    if (v.length >= n) { hits.set(key, v); return false; }
    v.push(now); hits.set(key, v); return true;
  };
  allow.drop = key => hits.delete(key);   // forget one key (an invite taken back may be sent again at once); true: it was there
  return allow;
}

/**
 * @param o.DATA     data folder (accounts.json, vapid.json)
 * @param o.send     send(ws, obj)
 * @param o.log      logger
 * @param o.txt      text cleaner (same rules as limitText in the page)
 * @param o.clip     clip(value, maxJsonLength) -> value or null
 * @param o.wss      the WebSocket server (for its clients)
 * @param o.gameOf   gameOf(code) -> {ph, open, n, cap, name, host} for a live game, else null
 * @param o.barred   barred(code, account id) -> the host removed them from that game
 * @param o.unban    unban(code, host's account id, account id): that game's host asks them back in
 * @param o.titleOf  titleOf(text) -> a typed title through the game's own filter (chat.js loadTitles)
 * @param o.mayIn    mayIn(code, account id): may they come into that game, and so see it? (a game of somebody who blocked them: doors.js)
 */
export async function makeSocial({with: withOthers = () => false, DATA, send, log, txt, clip, wss, gameOf, barred = () => false, unban = () => {}, mayIn = () => true, titleOf = () => '', NAME_MAX = 14}) {
  const FILE = join(DATA, 'accounts.json');
  let ACC = {byId: {}};
  const byTok = new Map(), byFc = new Map(), socks = new Map();   // token hash -> id, friend code -> id, id -> Set(ws)
  const signins = new Map();                                        // sign-in code -> {id, exp}
  const allow = limiter();
  const lastOff = new Map();                                        // id -> when its presence last went offline

  /* ---------- storage ---------- */
  try { ACC = JSON.parse(await readFile(FILE, 'utf8')); ACC.byId ||= {}; } catch (e) { ACC = {byId: {}}; }
  const now0 = Date.now();
  for (const a of Object.values(ACC.byId)) {
    // accounts from before friends (made by hand, op 'new') get everything they are missing
    a.toks ||= {}; a.fr ||= {}; a.rin ||= {}; a.mute ||= {}; a.oi = obj(a.oi); a.subs ||= []; a.np ||= {}; a.st ||= {n: 0, s: 0, k: 0};
    a.made ||= now0; a.seen ||= now0;
    // added with the directory and profiles: declined requests (kept quietly), blocks, privacy, achievements
    a.dec = obj(a.dec); a.blk = obj(a.blk); a.pv = obj(a.pv); a.ach = obj(a.ach); a.st = stOf(a.st); a.rl = rlOf(a.rl); if (!Array.isArray(a.lo)) delete a.lo; if (!a.look || !Array.isArray(a.look.L)) delete a.look; a.ns = Array.isArray(a.ns) ? a.ns.filter(x => typeof x == 'string').slice(-NIGHTS_KEPT) : [];
    if (!a.fc || byFc.has(a.fc)) a.fc = freeFc();
    byFc.set(a.fc, a.id);
    for (const h of Object.keys(a.toks)) byTok.set(h, a.id);
    lastOff.set(a.id, a.seen);
    /* accounts that played before "last played" was kept: the last time they were here, taken once (opening the game later does not move it) */
    if (!(a.lp > 0) && a.st.n) a.lp = a.seen;
  }
  let saveT = null, saving = Promise.resolve();
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { saving = saving.then(flush); }, 500);
  }
  async function flush() {
    try { await mkdir(DATA, {recursive: true}); const tmp = FILE + '.tmp'; await writeFile(tmp, JSON.stringify(ACC)); await rename(tmp, FILE); }
    catch (e) { log('could not save accounts', e.message); }
  }
  /* play totals: n nights, s survived, k kills as the monster, m nights as the monster, t seconds in the woods,
     w metres on foot, x hits landed, mp nights on each map, f the first night (when they started playing). For the levels (src/js/79-levels.js, levelSt says the same):
     g games somebody could win, v how many of them were won, md both for each mode. Totals from before wins were counted: nights survived are
     won, and as the monster every two kills are, one a night at most */
  function stOf(st) {
    st = obj(st);
    const o = {n: 0, s: 0, k: 0, m: 0, t: 0, w: 0, x: 0, mp: {}, f: 0, g: 0, v: 0, md: {}};
    for (const k of ['n', 's', 'k', 'm', 't', 'w', 'x', 'f']) o[k] = int(st[k], 0, 1e13);
    for (const [k, v] of Object.entries(obj(st.mp))) if (/^[0-9]$/.test(k)) o.mp[k] = int(v, 0, 1e7);
    if (st.g == null) { const s = Math.min(o.s, o.n); o.g = o.n; o.v = s + Math.min(o.m, o.n - s, Math.floor(o.k / 2)); }
    else { o.g = int(st.g, 0, o.n); o.v = int(st.v, 0, o.g); }
    let left = o.g, won = o.v;
    for (const [k, x] of Object.entries(obj(st.md)).slice(0, 12)) {
      const n = int(obj(x).n, 0, left), v = int(obj(x).v, 0, Math.min(n, won)); if (!MODE_RE.test(k) || !n) continue;
      o.md[k] = {n, v}; left -= n; won -= v;
    }
    return o;
  }
  /* since message 372, apart from st so that a server from before keeps it: rl {c: [n, s, m, k, g] counted since then, h: {mode: [games, won,
     won alone, more, part]} as a hunter, m: as the monster}. What the numbers are worth is the page's to say (79-levels, LV_PTS) */
  function rlOf(rl) {
    rl = obj(rl); const A = v => Array.isArray(v) ? v : [], o = {c: [0, 1, 2, 3, 4].map(i => int(A(rl.c)[i], 0, 1e9)), h: {}, m: {}};
    for (const r of ['h', 'm']) for (const [k, x] of Object.entries(obj(rl[r])).slice(0, 12)) {
      const n = int(A(x)[0], 0, 1e9); if (!MODE_RE.test(k) || !n) continue;
      const v = int(x[1], 0, n), a = int(x[2], 0, v); o[r][k] = [n, v, a, int(x[3], 0, n - a), int(x[4], 0, n - a)];
    }
    return o;
  }
  const stFor = a => ({...a.st, rl: a.rl});   // the totals as a page gets them
  function freeFc() { for (let i = 0; i < 1000; i++) { const c = randCode(6); if (!byFc.has(c)) return c; } return randCode(8).slice(0, 6); }

  /* ---------- push (Web Push with VAPID; optional: without the web-push package there is simply no push) ---------- */
  let wp = null, VAPID = null;
  try {
    wp = (await import('web-push')).default;
    try { VAPID = JSON.parse(await readFile(join(DATA, 'vapid.json'), 'utf8')); } catch (e) {}
    if (!VAPID || !VAPID.publicKey) {
      VAPID = wp.generateVAPIDKeys();
      await mkdir(DATA, {recursive: true}); await writeFile(join(DATA, 'vapid.json'), JSON.stringify(VAPID), {mode: 0o600});
      log('made new push keys in', join(DATA, 'vapid.json'));
    }
  } catch (e) { wp = null; log('push notifications are off (no web-push package):', e.message); }
  const SUBJECT = process.env.GW_PUSH_SUBJECT || 'https://grimwood.party';
  // push services are https; plain http (a local test service) only when GW_PUSH_TEST is set
  const okEndpoint = u => { try { const x = new URL(u); return x.protocol == 'https:' || (process.env.GW_PUSH_TEST && x.protocol == 'http:' && ['127.0.0.1', 'localhost'].includes(x.hostname)); } catch (e) { return false; } };
  /* quiet hours: a.qh {on, a, b: from and to, in minutes of the day, tz: the time zone's name, of: minutes behind UTC if the name means
     nothing here}. The clock is the player's own, summer time and all. How many seconds until they begin: 0 now, Infinity never */
  const clocks = new Map();
  const zoneOk = tz => { if (typeof tz != 'string' || !tz || tz.length > 60) return null; const k = tz.toLowerCase(); let f = clocks.get(k); if (!f) try { f = new Intl.DateTimeFormat('en-GB', {timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}); clocks.set(k, f); } catch (e) { return null; } return f; };
  const minuteOf = (q, at) => { const f = zoneOk(q.tz); if (f) { const [h, m] = f.format(at).split(':').map(Number); return h * 60 + m; } return (((Math.floor(at / 6e4) - (q.of || 0)) % 1440) + 1440) % 1440; };
  function quietIn(a, at = Date.now()) {
    const q = a.qh; if (!q || !q.on || q.a === q.b) return Infinity;
    const m = minuteOf(q, at), into = (m - q.a + 1440) % 1440, len = (q.b - q.a + 1440) % 1440;
    return into < len ? 0 : (1440 - into) * 60;
  }
  async function pushTo(a, kind, data) {
    if (!wp || !a.subs.length || a.np[kind] === 0) return 0;
    /* nothing rings while they are in a game, on this device or another (owner msg 135): what they missed waits in Friends */
    if (kind != 'test' && inGame(a)) return 0;
    const calm = quietIn(a); if (kind != 'test' && calm === 0) return 0;   // their quiet hours (owner msg 126): it waits in Friends as well
    if (!allow('push:' + a.id, 12, 3600e3)) return 0;                    // nobody gets more than 12 an hour
    const body = JSON.stringify({k: kind, ff: a.np.ff !== 0, ...data});
    let n = 0;
    for (const s of [...a.subs]) {
      try {
        const d = wp.generateRequestDetails({endpoint: s.endpoint, keys: s.keys}, body,
          {vapidDetails: {subject: SUBJECT, publicKey: VAPID.publicKey, privateKey: VAPID.privateKey}, TTL: Math.min(kind == 'inv' ? 900 : kind == 'on' ? 1800 : 3600, kind == 'test' ? 3600 : calm) /* (a phone that was off does not ring with it in the quiet hours) */, urgency: kind == 'play' || kind == 'on' ? 'normal' : 'high', topic: kind == 'play' || kind == 'on' ? kind + (data.id || '').slice(-8) : undefined});
        const r = await fetch(d.endpoint, {method: d.method, headers: d.headers, body: d.body, signal: AbortSignal.timeout(10e3)});
        if (r.status == 404 || r.status == 410) { a.subs = a.subs.filter(x => x !== s); save(); }
        else if (r.ok) n++;
        else log('push refused', r.status, new URL(s.endpoint).host);
      } catch (e) { log('push failed', e.message); }
    }
    return n;
  }

  /* ---------- who is who ---------- */
  const accOf = ws => ws.acc && ACC.byId[ws.acc] || null;
  const accByTok = tok => { if (typeof tok != 'string' || tok.length > 80) return null; const id = byTok.get(H(tok)); return id && ACC.byId[id] || null; };
  const pvOf = a => ({...PV0, ...a.pv});
  /* who has this name, apart from this account (folded: case, accents and spacing do not make a different name) */
  const nameOwner = (name, except) => { const k = fold(txt(name, NAME_MAX)); return k ? Object.values(ACC.byId).find(b => b.id !== except && b.name && fold(b.name) === k) || null : null; };
  /* the daily allowance: 2 on the day the account was made, 1 on every later day */
  function nameState(a) {
    const day = dayKey(), madeDay = dayKey(a.made), max = madeDay === day ? 2 : 1;
    if (!a.nmc || typeof a.nmc != 'object' || a.nmc.day !== day) a.nmc = {day, n: 0};
    const n = Math.min(max, int(a.nmc.n, 0, max));
    return {day, n, max, left: max - n, first: madeDay === day ? 1 : 0};
  }
  function randomName() {
    /* the whole pool, from a random start, so no name in it comes twice while any pair is free */
    const total = NAME_A.length * NAME_B.length, start = Math.floor(Math.random() * total);
    for (let k = 0; k < total; k++) {
      const i = (start + k) % total, n = NAME_A[Math.floor(i / NAME_B.length)] + ' ' + NAME_B[i % NAME_B.length];
      if (!nameOwner(n)) return n;
    }
    /* every pair is taken: numbers on the end until one is free, never running out */
    let base = pick(NAME_A) + ' ' + pick(NAME_B);
    for (let n = 2; n < 1e7; n++) {
      const c = numberName(base, n, NAME_MAX);
      if (!nameOwner(c)) return c;
      if (n % 101 === 0) base = pick(NAME_A) + ' ' + pick(NAME_B);
    }
    for (let n = 2; ; n++) { const c = numberName(pick(NAME_A) + ' ' + pick(NAME_B), n, NAME_MAX); if (!nameOwner(c)) return c }
  }
  /* can this account change to this name now? {ok, name, state} or {ok:0, err, code, name, state} */
  function nameRule(a, raw) {
    const name = txt(raw, NAME_MAX), state = nameState(a);
    if (!fold(name)) return {ok: 0, err: 'Type a name first.', code: 'bad', name, state};
    if (fold(name) === fold(a.name || '')) return {ok: 0, err: 'That name is taken by you.', code: 'same', name, state};
    if (state.left <= 0) return {ok: 0, err: state.first ? 'You have used both name changes for today. Try again tomorrow.' : 'You have used your name change for today. Try again tomorrow.', code: 'limit', name, state};
    if (nameOwner(name, a.id)) return {ok: 0, err: 'That name is taken.', code: 'taken', name, state};
    return {ok: 1, name, state};
  }
  const meOf = a => ({id: a.id, fc: a.fc, name: a.name || '', ap: a.ap || null, lo: a.look || undefined, set: a.set || null, st: stFor(a), at: a.at || 0, made: a.made, nm: nameState(a),
    devices: Object.keys(a.toks).length, friends: Object.keys(a.fr).length, np: a.np, push: a.subs.length, pv: pvOf(a), ach: Object.keys(a.ach).length, age: ageView(a)});
  /* ---------- age (owner msg 87): chat and voice with strangers are for adults only ----------
     Kept minimal: 'a' (18 or older), or 'm' with the 1st of the month after the one they turn 18 in ('YYYY-MM-01'),
     never the birthday itself, not even its day. A minor's account cannot be switched to adult before that day; on
     that day it becomes adult by itself. (An exact day, from an older page or account, is rounded up the same way.)
     Since owner msgs 182-183 no birthday is asked: 'm' without a day stays until a parent's code opens it. The code is
     set only together with the first 'm' (nobody under 18 can give themselves one later). The page never sends the code:
     it stretches it into a key, sends the key's hash (ver) when the code is set, and the key itself only to open. Here
     the hash is kept salted. Neither that nor the hash on the child's device opens anything as it is, but whoever can run
     a script over the hash finds a short code (four digits) in minutes: accepted, it is not meant to be high security, and
     the code has to work without a connection too (docs/work/young-players.md). Wrong tries are
     counted in the account (a restart or another device does not start them again). n counts how often it was opened: the
     account's other devices then follow it. Without a code, or with it forgotten, only a new account starts over ('forget'). */
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const monthOf = at => { const [y, m, d] = at.split('-').map(Number); if (d === 1) return at; const t = new Date(Date.UTC(y, m, 1)); return t.toISOString().slice(0, 7) + '-01'; };
  const today = () => new Date().toISOString().slice(0, 10);
  function ageOfAcc(a) {
    const g = a && a.age; if (!g) return '';
    if (g.v == 'm' && DAY_RE.test(g.at) && monthOf(g.at) !== g.at) { g.at = monthOf(g.at); save(); }
    if (g.v == 'm' && DAY_RE.test(g.at) && g.at <= today()) { a.age = {v: 'a', set: Date.now(), was: 'm', n: (a.age.n || 0) + 1}; save(); }
    return a.age.v == 'a' ? 'a' : 'm';
  }
  const ageView = a => { const v = ageOfAcc(a); return v ? {v, at: v == 'm' ? a.age.at : undefined, pin: v == 'm' && a.age.pin ? 1 : undefined, n: a.age.n || undefined} : null; };
  const HEX_RE = /^[0-9a-f]{64}$/, PIN_FEW = 5, PIN_MS = 600e3, PIN_DAY = 30;   // tries: five in ten minutes, thirty in a day
  /* answers {ok, age, kept?} or {err, wrong?, wait?}; kept: nothing changed */
  function setAge(a, m) {
    const cur = ageOfAcc(a), v = m.v == 'a' ? 'a' : m.v == 'm' ? 'm' : '', now = Date.now();
    if (!v) return {err: 'Unknown answer.'};
    const n = a.age && a.age.n || undefined, kept = () => ({ok: 1, age: ageView(a), kept: 1});
    if (cur == 'm') {
      if (v == 'm' || !a.age.pin || m.key == null) return kept();   // it stays as it is
      const T = (Array.isArray(a.age.tries) ? a.age.tries : []).filter(t => now - t < 864e5), few = T.filter(t => now - t < PIN_MS);
      if (T.length >= PIN_DAY || few.length >= PIN_FEW) return {err: T.length >= PIN_DAY ? 'Too many tries. Try again tomorrow.' : 'Too many tries. Wait ten minutes.', wait: 1};
      if (!HEX_RE.test(String(m.key)) || H(a.age.salt + H(String(m.key))) !== a.age.pin) { T.push(now); a.age.tries = T; save(); return {err: 'That is not the code.', wrong: 1}; }
      a.age = {v: 'a', set: now, n: (n || 0) + 1};
    } else if (v == 'm') {
      const g = {v: 'm', set: now, n};
      if (HEX_RE.test(String(m.ver))) { g.salt = randomBytes(12).toString('hex'); g.pin = H(g.salt + m.ver); }
      else if (m.at != null) {   // (a page from before: it asked for a birthday and sends the month they turn 18 in)
        /* ... and still says 'under 18' after the account was opened (a parent's code, or the day came): it is behind, not
           right. An error, not 'kept': such a page answers every 'ok, 18 or older' with 'under 18' again, without end */
        if (n) return {err: 'This account is already 18 or older.'};
        const at = String(m.at), t = today(), max = (+t.slice(0, 4) + 19) + t.slice(4);
        if (!DAY_RE.test(at) || at <= t || at > max) return {err: 'That date does not look right.'};
        g.at = monthOf(at);
      }
      a.age = g;
    } else { if (cur == 'a') return kept(); a.age = {v: 'a', set: now, n}; }
    save(); return {ok: 1, age: ageView(a)};
  }
  const others = a => Object.keys(a.fr).map(id => ACC.byId[id]).filter(Boolean);
  const isOn = a => !!(socks.get(a.id) && socks.get(a.id).size);
  // in the woods right now, alone or with others (also with the page in the background: they are still in that night)
  const inGame = a => ['night', 'solo'].includes(presence(a).st);
  // someone is "there" when a socket of theirs is open and its page is showing (a hidden tab gets a push instead)
  const isLooking = a => [...(socks.get(a.id) || [])].some(ws => ws.vis !== 0);

  /* presence: what a friend sees. The best of every device the account is on: a night beats a lobby beats the menus. */
  const RANK = {off: 0, on: 1, solo: 2, res: 3, lobby: 4, night: 5};
  function presence(a) {
    const S = socks.get(a.id);
    if (!S || !S.size) return {st: 'off', seen: a.seen};
    let best = {st: 'on'};
    for (const ws of S) {
      if (ws.here == 'solo' && RANK.solo > RANK[best.st]) best = {st: 'solo'};
      for (const code of ws.rooms || []) {
        const g = gameOf(code); if (!g) continue;
        const st = g.ph == 'night' ? 'night' : g.ph == 'res' ? 'res' : 'lobby';
        if (RANK[st] >= RANK[best.st]) best = {st, code, g: {name: g.name, host: g.host, hfc: g.hfc, mode: g.mode, pub: g.pub || undefined, n: g.n, cap: g.cap, open: g.open, full: !!(g.cap && g.n >= g.cap)}};
      }
    }
    return best;
  }
  /* when a last played: now while they are in a night, else when their last one was. 0: they never played. */
  const lpOf = a => ['night', 'res', 'solo'].includes(presence(a).st) ? Date.now() : a.lp || 0;
  /* what someone may see of a's presence. Friends: everything (where, the game, when last seen, when they last played),
     unless a shows it to nobody (then a looks offline). Anyone else: only "online" or "playing" and when they last
     played, and only if a shows it to everyone. */
  function presFor(a, viewer) {
    const on = pvOf(a).on;
    if (viewer && a.fr[viewer.id]) { if (on == 'no') return {st: 'off'}; const p = presence(a); return {...(p.code && !mayIn(p.code, viewer.id) ? {st: 'on'} : p) /* (a game they may not come into is not shown to them) */, lp: lpOf(a)}; }
    if (on != 'all' || viewer === a) return viewer === a ? presence(a) : null;
    const st = presence(a).st;
    return {st: st == 'off' ? 'off' : st == 'on' ? 'on' : 'play', lp: lpOf(a)};
  }
  /* a look as it is kept and passed on: the parts that decide what a person can do (height, build, wits, feats) stay
     within what the game allows whatever was sent; the host of a night checks the exact number of points (cleanAp) */
  const apIn = v => {
    const ap = clip(v, 4000); if (!ap || typeof ap != 'object' || Array.isArray(ap)) return ap;
    const o = {...ap}, lim = (k, lo, hi) => { if (o[k] == null) return; const n = +o[k]; if (isFinite(n)) o[k] = Math.min(hi, Math.max(lo, n)); else delete o[k] };
    lim('h', .8, 1.26); lim('b', -1, 1); lim('wi', -1, 1);
    const F = ['sp', 'str', 'ey', 'tg', 'sta', 'ft', 'wm'], at = k => o[k] ?? (k == 'wm' ? 0 : 2); for (const k of F) lim(k, 0, 5);
    for (let n = F.reduce((q, k) => q + at(k), 0); n > 14; n--) { const k = F.reduce((m, f) => at(f) >= at(m) ? f : m, F[0]); o[k] = at(k) - 1 }
    return o;
  };
  /* the person and every loadout, the same on all devices of an account (owner message 394): {at: when they last changed, p: the body,
     L: the loadouts, cur: the one worn}. Only for the account's own pages; each makes a legal one of it (80-settings losOf, cleanAp) */
  const lookIn = v => {
    const lo = clip(v, 12000); if (!lo || typeof lo != 'object' || !Array.isArray(lo.L) || !lo.L.length) return null; const now = Date.now(), at = +lo.at;
    return {at: at > 0 ? Math.min(at, now) : 1, p: obj(lo.p), cur: txt(lo.cur, 24), L: lo.L.slice(0, 6).map(l => { l = obj(l); return {id: txt(l.id, 24), name: txt(l.name, 40), ic: txt(l.ic, 12), ap: obj(l.ap), on: l.on} })};
  };
  /* a loadout somebody shares: what is worn and carried, never the body or the feats behind it. Small whole numbers and nothing else;
     the page that gets it makes a legal one of it for its own person (cleanAp), as with every look from somebody else */
  const LO_BODY = new Set(['h', 'b', 'wi', 'sx', 'sk', 'hair', 'hc', 'beard', 'sp', 'str', 'ey', 'tg', 'sta', 'ft', 'wm']);
  const loIn = v => {
    const o = {}; if (!v || typeof v != 'object' || Array.isArray(v)) return null;
    const L = Object.entries(v); if (L.length > 60) return null;
    for (const [k, x] of L) if (/^[a-z][a-z0-9]{0,4}$/.test(k) && !LO_BODY.has(k) && Number.isInteger(x) && x >= 0 && x < 100) o[k] = x;
    return Object.keys(o).length <= 40 ? o : null;
  };
  /* the loadouts waiting for somebody, only from who is a friend now (whoever is unfriended or blocked takes theirs along), for 30 days */
  function loWait(a) {
    if (!a.lo) return [];
    const L = a.lo.filter(x => x && a.fr[x.id] && !a.blk[x.id] && ACC.byId[x.id] && Date.now() - x.at < REQ_TTL);
    if (L.length != a.lo.length) { if (L.length) a.lo = L; else delete a.lo; save(); }
    return L;
  }
  const loGone = a => { const n = a.lo && a.lo.length; if (n && loWait(a).length != n) tell(a, loSay(a)); };
  /* its name is words from one person to another: only between adults, as with every chat (owner msg 183). Else it goes without one */
  const loSay = a => ({t: 'fr', from: 'server', op: 'lo', L: loWait(a).map(x => ({...x, nm: ageOfAcc(a) == 'a' && ageOfAcc(ACC.byId[x.id]) == 'a' ? x.nm : '', n: ACC.byId[x.id].name || ''}))});
  const apOf = a => apIn(a.ap) || undefined;                // the look, for portraits
  const entry = (a, me) => ({id: a.id, fc: a.fc, name: a.name || '', ap: apOf(a), mute: me && me.mute[a.id] ? 1 : 0, oi: me && me.oi[a.id] ? 1 : 0, ...presFor(a, me)});
  const hush = (a, id) => !!(a.mute[id] || a.oi[id]);     // told nothing about where this friend is (invites: only mute stops those)
  const said = new Map();   // id -> last presence sent to friends (JSON), so only changes go out

  /* tell an account's friends when its presence changes; "is playing" pushes go to friends who are away */
  function touch(id) {
    const a = ACC.byId[id]; if (!a) return;
    const p = presence(a), k = JSON.stringify(p), was = said.get(id);
    const back = p.code && wasIn(id, p.code);   // back in the game they were just in (a reload, a dropped link): no news
    if (p.code) lastIn.set(id, {code: p.code, at: Date.now()});
    if (k == was) return;
    said.set(id, k);
    const before = was ? JSON.parse(was).st : 'off', inN = s => s == 'night' || s == 'res' || s == 'solo';
    if (inN(p.st) || inN(before)) { a.lp = Date.now(); save(); }   // they play, or just stopped: "last played"
    for (const f of others(a)) {
      tell(f, {t: 'fr', op: 'up', f: entry(a, f)});
      // opened a lobby or went into the woods (from the menus or offline): "<name> is playing", to friends who are away
      const joinable = p.st == 'lobby' || p.st == 'night', wasPlaying = before == 'lobby' || before == 'night' || before == 'res';
      if (joinable && !wasPlaying && !back && pvOf(a).on != 'no' && !isLooking(f) && !hush(f, a.id) && f.np.play !== 0) playPush(f, a, p);
    }
    if (p.st == 'off') lastOff.set(id, Date.now());
    else if (before == 'off' && Date.now() - (lastOff.get(id) || 0) > ON_AWAY) setTimeout(() => onPush(id), ON_WAIT);
  }
  /* "is playing" for one game is ONE notification per game, whoever of f's friends are in it ("Bram and 2 others are
     in Dov's game"): the first friend in sends it, later ones replace it quietly (the same tag, at most a few times),
     and never for the game f is in or has just left (leaving your own game must not look like an invitation). */
  const LEFT_MS = 15 * 60e3;
  const leftAt = new Map();                                          // account id + '>' + code -> when it left that game
  const lastIn = new Map();                                          // account id -> {code, at}: the game it was last seen in
  const wasIn = (id, code) => { const l = lastIn.get(id); return !!l && l.code == code && Date.now() - l.at < LEFT_MS; };
  setInterval(() => { const old = Date.now() - LEFT_MS; for (const [k, t] of leftAt) if (t < old) leftAt.delete(k); for (const [k, l] of lastIn) if (l.at < old) lastIn.delete(k); }, 300e3).unref();
  /* right after the server starts (a restart or an update) everyone comes back into their games at once: that is no news */
  const BOOT = Date.now(), BOOT_QUIET = +(process.env.GW_BOOT_QUIET_MS ?? 180e3);
  const inOrLeft = (f, code) => [...(socks.get(f.id) || [])].some(ws => ws.rooms && ws.rooms.has(code)) || Date.now() - (leftAt.get(f.id + '>' + code) || 0) < LEFT_MS;
  function playPush(f, a, p) {
    if (!p.code || inOrLeft(f, p.code) || barred(p.code, f.id) || !mayIn(p.code, f.id) || Date.now() - BOOT < BOOT_QUIET) return;
    const there = others(f).filter(x => !hush(f, x.id) && pvOf(x).on != 'no' && presence(x).code == p.code).map(x => x.id);
    if (!there.includes(a.id)) there.unshift(a.id);
    const g = p.g || {}, gk = 'playg:' + p.code + '>' + f.id;
    const data = {id: a.id, n: a.name || 'A friend', more: there.length - 1, c: p.code, g: p.st, gn: g.name || '', h: g.host || '', own: g.hfc == a.fc && !g.pub ? 1 : undefined};
    if (allow(gk, 1, PLAY_PUSH_GAP)) { if (allow('play:' + a.id + '>' + f.id, 1, PLAY_PUSH_GAP)) pushTo(f, 'play', data); else allow.drop(gk); }
    else if (allow(gk + ':up', 3, PLAY_PUSH_GAP)) pushTo(f, 'play', {...data, quiet: 1});
  }
  /* back after a while away: "<name> is online", to friends who are away. Not when they went straight into a game
     (the "is playing" notification says more), and not when they were only gone for a moment. */
  function onPush(id) {
    const a = ACC.byId[id]; if (!a) return;
    const st = presence(a).st;
    if (st == 'off' || st == 'lobby' || st == 'night' || pvOf(a).on == 'no') return;
    for (const f of others(a))
      if (!isLooking(f) && !hush(f, a.id) && f.np.on !== 0 && allow('on:' + a.id + '>' + f.id, 1, ON_PUSH_GAP)) pushTo(f, 'on', {id: a.id, n: a.name || 'A friend'});
  }
  function tell(a, o) { const S = socks.get(a.id); if (S) for (const ws of S) send(ws, {from: 'server', ...o}); }
  function bind(ws, a) {
    if (ws.acc == a.id) return;
    unbind(ws);
    ws.acc = a.id; if (!socks.has(a.id)) socks.set(a.id, new Set()); socks.get(a.id).add(ws);
    a.seen = Date.now(); save();
    touch(a.id);
  }
  function unbind(ws) {
    const id = ws.acc; if (!id) return;
    ws.acc = null; ws.dev = null;   // (its key was that account's: 'key' in chat.js)
    const S = socks.get(id);
    if (S) { S.delete(ws); if (!S.size) socks.delete(id); }
    const a = ACC.byId[id]; if (a) { a.seen = Date.now(); save(); }
    touch(id);
  }
  /* everything a page needs to draw its friends panel */
  /* requests: a.rin holds the ones waiting for a's answer, a.dec the ones a declined (a never sees them again; the
     sender still sees "Asked" until it runs out). Both run out after REQ_TTL. */
  const asked = (b, a) => b.rin[a.id] || b.dec[a.id] || 0;         // when a asked b (0: not asking)
  function expire(a) {
    const old = Date.now() - REQ_TTL; let n = 0;
    for (const m of [a.rin, a.dec]) for (const [id, at] of Object.entries(m)) if (at < old || !ACC.byId[id]) { delete m[id]; n++; }
    return n;
  }
  const snapshot = a => {
    expire(a);
    const rout = [];
    for (const b of Object.values(ACC.byId)) { const at = asked(b, a); if (at && Date.now() - at < REQ_TTL) rout.push({id: b.id, fc: b.fc, name: b.name || '', ap: apOf(b), at}); }
    return {t: 'fr', from: 'server', op: 'list',
      fr: others(a).map(f => ({...entry(f, a), since: a.fr[f.id]})),
      rin: Object.entries(a.rin).map(([id, at]) => ACC.byId[id] && {id, fc: ACC.byId[id].fc, name: ACC.byId[id].name || '', ap: apOf(ACC.byId[id]), at}).filter(Boolean),
      rout: rout.sort((x, y) => y.at - x.at).slice(0, 100),
      blk: Object.entries(a.blk).map(([id, at]) => ACC.byId[id] && {id, fc: ACC.byId[id].fc, name: ACC.byId[id].name || '', at}).filter(Boolean).slice(0, BLOCK_MAX)};
  };

  function newAccount(ws, m) {
    const id = 'u' + randomBytes(6).toString('hex'), tok = tokFor(), code = rcFor(), fc = freeFc(), now = Date.now();
    let name = txt(m.name, NAME_MAX); if (!fold(name) || nameOwner(name)) name = randomName();
    const a = ACC.byId[id] = {id, fc, name, ap: apIn(m.ap), look: lookIn(m.lo) || undefined/* (a.lo holds the loadouts friends sent: loWait) */, set: clip(m.set, 20000), st: {n: 0, s: 0, k: 0},
      rc: H(norm(code, 16)), toks: {[H(tok)]: now}, made: now, seen: now, at: +m.at || now, fr: {}, rin: {}, mute: {}, oi: {}, subs: [], np: {},
      dec: {}, blk: {}, pv: {}, ach: {}, nmc: {day: dayKey(now), n: 0}};
    a.st = stOf(null); a.rl = rlOf(null); a.ns = []; achAdd(a, m.ach);
    byTok.set(H(tok), id); byFc.set(fc, id); save();
    return {a, tok, code};
  }
  /* achievements the page has unlocked: {id: when}. Only ever added to (an achievement is never lost). */
  function achAdd(a, v) {
    let n = Object.keys(a.ach).length;
    for (const [id, at] of Object.entries(obj(v))) {
      if (n >= ACH_MAX) break;
      if (!ACH_RE.test(id) || a.ach[id]) continue;
      a.ach[id] = int(at, 1, Date.now()) || Date.now(); n++;
    }
  }
  function addTok(a) { const tok = tokFor(); a.toks[H(tok)] = Date.now(); byTok.set(H(tok), a.id); save(); return tok; }
  function dropTok(a, h) { delete a.toks[h]; byTok.delete(h); }
  /* remove an account and every trace of it in other accounts */
  function forget(a) {
    for (const f of others(a)) { delete f.fr[a.id]; delete f.mute[a.id]; delete f.oi[a.id]; tell(f, {t: 'fr', op: 'gone', id: a.id}); }
    for (const b of Object.values(ACC.byId)) { delete b.rin[a.id]; delete b.dec[a.id]; delete b.blk[a.id]; }
    for (const h of Object.keys(a.toks)) byTok.delete(h);
    byFc.delete(a.fc); delete ACC.byId[a.id]; said.delete(a.id); save();
  }

  /* ---------- {t:'acct'} ---------- */
  function account(ws, m) {
    const reply = o => send(ws, {t: 'acct', from: 'server', op: m.op, ...o});
    const op = m.op;
    // the first thing every page says: here is my token, or make me an account
    if (op == 'hello' || op == 'new') {
      let a = op == 'hello' ? accByTok(m.tok) : null;
      if (a) {
        a.toks[H(m.tok)] = Date.now(); bind(ws, a);
        if (!a.name) { const n = txt(m.name, NAME_MAX); a.name = fold(n) && !nameOwner(n, a.id) ? n : randomName(); save(); }   // old accounts without a name get a random one
        return reply({ok: 1, me: meOf(a)});
      }
      if (!allow('new:' + ws.ip, 30, 3600e3)) return reply({err: 'Too many new accounts from here. Try again later.'});
      const n = newAccount(ws, m); bind(ws, n.a);
      return reply({ok: 1, tok: n.tok, code: n.code, me: meOf(n.a), fresh: 1});
    }
    // the recovery code (permanent) or a sign-in code from another device (ten minutes, once)
    if (op == 'login' || op == 'signin') {
      if (!allow('in:' + ws.ip, 12, 600e3)) return reply({err: 'Too many tries. Wait a few minutes.'});
      let a = null;
      const c = norm(m.rc || m.sc, 16);
      if (c.length == 8) { const s = signins.get(c); if (s && s.exp > Date.now()) { a = ACC.byId[s.id]; signins.delete(c); } }
      else if (c.length == 16) { const h = H(c); a = Object.values(ACC.byId).find(x => x.rc === h) || null; }
      if (!a) return reply({err: c.length == 8 ? 'That sign-in code is wrong or has run out. Make a new one on your other device.' : 'That code does not match any account.'});
      const tok = addTok(a); bind(ws, a);
      return reply({ok: 1, tok, me: meOf(a)});
    }
    if (op == 'look') {   // a friend code's name, before sending a request (a ?friend= link asks first)
      if (!allow('look:' + ws.ip, 60, 600e3)) return reply({err: 'Too many tries. Wait a few minutes.'});
      const b = ACC.byId[byFc.get(norm(m.fc, 6))];
      return reply(b ? {ok: 1, fc: b.fc, name: b.name || ''} : {err: 'No one has that friend code.', fc: norm(m.fc, 6)});
    }
    const a = accByTok(m.tok);
    if (!a) return reply(op == 'me' ? {out: 1} : {err: 'This device is not signed in. Reload the game.'});
    // delete an account for good (a device's own fresh account, after signing in with another)
    if (op == 'forget') {   // never binds: this socket stays with the account it is using now
      for (const c of wss.clients) if (c.acc === a.id) { if (c !== ws) send(c, {t: 'acct', from: 'server', out: 1}); unbind(c); }
      forget(a); return reply({ok: 1});
    }
    a.toks[H(m.tok)] = Date.now(); bind(ws, a);
    if (op == 'me') return reply({ok: 1, me: meOf(a)});
    /* one night at a time (owner msg 149): the device that goes into a night last plays on, the account's other one is told.
       again: this page only had its connection back, so whoever plays by then stays. The same page's older, dead
       connection (same page id) is never 'another device'. */
    if (op == 'play') {
      if (!m.on) { ws.night = 0; return; }
      if (!allow('play:' + a.id, 60, 60e3)) return;
      const L = [...(socks.get(a.id) || [])].filter(c => c !== ws && c.night && c.readyState === 1 && c.id !== ws.id);
      if (m.again && L.length) { ws.night = 0; return reply({other: 1}); }
      ws.night = 1;
      for (const c of L) { c.night = 0; send(c, {t: 'acct', from: 'server', op: 'play', other: 1}); }
      return;
    }
    if (op == 'age') {   // the account's other devices follow a change (a wrong try is nobody else's business)
      const r = setAge(a, m);
      if (r.ok && !r.kept) for (const c of socks.get(a.id) || []) if (c !== ws) send(c, {t: 'acct', from: 'server', op: 'age', ...r});
      return reply(r);
    }
    if (op == 'namecheck') {   // is this name free, and may I change to it now?
      if (!allow('nm:' + a.id, 90, 60e3)) return reply({err: 'Too many checks. Wait a moment.', q: m.q});
      const name = txt(m.name, NAME_MAX), state = nameState(a), key = fold(name), cur = fold(a.name || ''), can = state.left > 0;
      let code = '', msg = '', avail = 0;
      if (!key) { code = 'bad'; msg = 'Please enter a name.'; }
      else if (key === cur) { code = 'same'; msg = 'That name is taken by you.'; }
      else if (nameOwner(name, a.id)) { code = 'taken'; msg = 'That name is taken.'; }
      else { avail = 1; msg = can ? 'That name is available.' : 'That name is available, but you have no name changes left today.'; }
      return reply({ok: 1, q: m.q, name, avail, can: can ? 1 : 0, code, msg, state, cur: a.name || ''});
    }
    if (op == 'rename') {   // a confirmed name change
      if (!allow('rn:' + a.id, 12, 60e3)) return reply({err: 'Too many tries. Wait a minute.', code: 'flood', q: m.q});
      if (!m.confirm) return reply({err: 'Please confirm the change first.', code: 'confirm', state: nameState(a), q: m.q});
      const r = nameRule(a, m.name);
      if (!r.ok) return reply({err: r.err, code: r.code, state: r.state, name: a.name || '', q: m.q});
      a.name = r.name; a.nmc = {day: r.state.day, n: r.state.n + 1}; a.at = Date.now(); save();
      const me = meOf(a);
      for (const c of socks.get(a.id) || []) if (c !== ws) send(c, {t: 'acct', from: 'server', op: 'rename', me});
      for (const f of others(a)) tell(f, {t: 'fr', op: 'up', f: entry(a, f)});
      for (const b of Object.values(ACC.byId)) if (b.rin[a.id] && isOn(b)) tell(b, snapshot(b));
      return reply({ok: 1, q: m.q, me, changed: 1});
    }
    if (op == 'save') {
      const old = a.name, oldAp = JSON.stringify(a.ap || null);
      let nameErr, nameCode;
      const want = m.name != null ? txt(m.name, NAME_MAX) : '';
      /* a different name through save follows the same rule as a confirmed rename (and never blocks saving the look) */
      if (fold(want) && fold(want) !== fold(a.name || '')) {
        const r = nameRule(a, want);
        if (r.ok) { a.name = r.name; a.nmc = {day: r.state.day, n: r.state.n + 1}; } else { nameErr = r.err; nameCode = r.code; }
      }
      const ap = apIn(m.ap), st = clip(m.set, 20000), lo = lookIn(m.lo), old1 = a.look && lo && lo.at < a.look.at; if (st) a.set = st;
      /* the newest person and loadouts count, whatever else a device has to say: one that was away with older ones gets these back with
         the answer. (A page from before all this sends only what it wears: the loadouts are asked for anew then) */
      if (!old1) { if (!lo && a.look && ap && JSON.stringify(ap) != oldAp) delete a.look; if (ap) a.ap = ap; if (lo) { const is = JSON.stringify([lo.p, lo.L, lo.cur]), was = a.look && JSON.stringify([a.look.p, a.look.L, a.look.cur]); a.look = lo;
        if (is != was) for (const c of socks.get(a.id) || []) if (c !== ws) send(c, {t: 'acct', from: 'server', op: 'lo', ok: 1, lo, ap: a.ap}) } }
      achAdd(a, m.ach);
      a.at = +m.at || Date.now(); save();
      const nameChanged = a.name !== old;
      if (nameChanged) for (const c of socks.get(a.id) || []) if (c !== ws) send(c, {t: 'acct', from: 'server', op: 'rename', me: meOf(a)});
      if (nameChanged || JSON.stringify(a.ap || null) != oldAp) {   // a new name or look: friends, and anyone with a request from us waiting, see it
        for (const f of others(a)) tell(f, {t: 'fr', op: 'up', f: entry(a, f)});
        for (const b of Object.values(ACC.byId)) if (b.rin[a.id] && isOn(b)) tell(b, snapshot(b));
      }
      return reply({ok: 1, me: meOf(a), ...(nameErr ? {nameErr, nameCode} : {})});
    }
    if (op == 'stat') {   // a night finished: totals that follow the account (at most one a minute counts)
      const took = statAdd(a, obj(m.d));
      /* ago: how long the night waited on the device (played offline), so it does not count as played just now */
      achAdd(a, m.ach); if (took) a.lp = Math.max(a.lp || 0, Date.now() - int(m.ago, 0, 400 * 864e5)); save();
      return reply({ok: 1, took: took ? 1 : 0, me: meOf(a)});   // took 0: too soon after the last one (the page sends it again later)
    }
    if (op == 'ach') {   // achievements: add this device's, answer with all of them (another device's unlocks come back here)
      if (!allow('ach:' + a.id, 30, 60e3)) return reply({err: 'Too many requests. Try again in a minute.'});
      achAdd(a, m.ach); save();
      return reply({ok: 1, ach: a.ach});
    }
    if (op == 'link') {   // "Use this account on another device": a code (and link) that works once, for ten minutes
      for (const [c, s] of signins) if (s.id == a.id || s.exp < Date.now()) signins.delete(c);
      let c = randCode(8); while (signins.has(c)) c = randCode(8);
      signins.set(c, {id: a.id, exp: Date.now() + SIGNIN_MS});
      return reply({ok: 1, sc: c, ms: SIGNIN_MS});
    }
    if (op == 'newcode') { const code = rcFor(); a.rc = H(norm(code, 16)); save(); return reply({ok: 1, code, me: meOf(a)}); }
    if (op == 'others') {
      const mine = H(m.tok), n = Object.keys(a.toks).length - 1;
      for (const h of Object.keys(a.toks)) if (h != mine) dropTok(a, h);
      save();
      for (const c of wss.clients) if (c !== ws && c.acc === a.id) { send(c, {t: 'acct', from: 'server', out: 1}); unbind(c); }
      return reply({ok: 1, n, me: meOf(a)});
    }
    if (op == 'logout') { dropTok(a, H(m.tok)); save(); unbind(ws); return reply({ok: 1}); }
    reply({err: 'Unknown request.'});
  }

  /* ---------- {t:'fr'}: friends, requests, invites, notification settings ---------- */
  function friends(ws, m) {
    const a = accOf(ws);
    const reply = o => send(ws, {t: 'fr', from: 'server', op: m.op, ...o});
    if (m.op == 'vapid') return reply({key: wp && VAPID ? VAPID.publicKey : ''});
    if (m.op == 'here') {   // what the server cannot see: playing alone, and whether the page is showing
      ws.here = m.st == 'solo' ? 'solo' : ''; if (m.vis != null) ws.vis = m.vis ? 1 : 0;
      if (ws.acc) touch(ws.acc);
      return;
    }
    if (['np', 'sub', 'unsub', 'test'].includes(m.op)) return notify(ws, m);
    if (!a) return reply({err: 'Not signed in yet.'});
    if (m.op == 'list') { send(ws, snapshot(a)); if (loWait(a).length) send(ws, loSay(a)); return; }
    if (m.op == 'logive') return loGive(ws, a, m);
    if (m.op == 'invall') return invAll(ws, a, m);
    if (m.op == 'uninvall') return uninvAll(ws, a, m);
    if (m.op == 'lodone') {   // kept, or no thanks (which of the two is nobody else's to know)
      const n = loWait(a).length; if (n) { a.lo = a.lo.filter(x => x.g !== m.g); if (a.lo.length != n) { if (!a.lo.length) delete a.lo; save(); tell(a, loSay(a)); } }
      return;
    }
    if (m.op == 'dir') return directory(ws, a, m);
    if (m.op == 'prof') return profile(ws, a, m);
    if (m.op == 'pv') return privacy(ws, a, m);

    // a request, by friend code (typed, from a link, or from someone you played with: their game passes their code on)
    if (m.op == 'add') {
      const b = ACC.byId[byFc.get(norm(m.fc, 6))];
      if (!b) return reply({err: 'No one has that friend code. Check it and try again.'});
      if (b === a) return reply({err: 'That is your own friend code.'});
      if (a.fr[b.id]) return reply({err: (b.name || 'They') + ' is already your friend.', id: b.id});
      if (a.blk[b.id]) return reply({err: 'You blocked ' + (b.name || 'them') + '. Unblock them on their profile first.', id: b.id});
      if (a.rin[b.id] || a.dec[b.id]) return accept(a, b, ws);   // they asked first (even if we said no then): that is a yes
      const sent = () => reply({ok: 1, sent: 1, id: b.id, name: b.name || '', again: 1});
      if (asked(b, a)) return sent();                          // asked already (and maybe quietly declined): still asked
      if (Object.keys(a.fr).length >= FRIENDS_MAX) return reply({err: 'You have ' + FRIENDS_MAX + ' friends, the most there can be.'});
      if (!allow('req:' + a.id, 30, 3600e3) || !allow('reqd:' + a.id, 80, 864e5)) return reply({err: 'You have sent a lot of requests. Try again in a while.'});
      // someone who blocked us never hears of it, and neither do we: the request just waits, unanswered, and runs out
      if (b.blk[a.id]) { b.dec[a.id] = Date.now(); save(); tell(a, snapshot(a)); return reply({ok: 1, sent: 1, id: b.id, name: b.name || ''}); }
      expire(b);
      if (Object.keys(b.rin).length >= REQ_IN_MAX) return reply({err: 'They have too many requests waiting. Try again later.'});
      b.rin[a.id] = Date.now(); save();
      const r = {id: a.id, fc: a.fc, name: a.name || '', ap: apOf(a), at: b.rin[a.id]};
      tell(b, {t: 'fr', from: 'server', op: 'req', r});
      if (!isLooking(b) && allow('reqp:' + a.id + '>' + b.id, 1, 24 * 3600e3)) pushTo(b, 'req', {id: a.id, n: a.name || 'Someone', fc: a.fc});
      tell(a, snapshot(a));
      return reply({ok: 1, sent: 1, id: b.id, name: b.name || ''});
    }
    // (block and report also work by friend code: people met in a game are known by the code their game passes on)
    const b = other(m.id) || (m.op == 'blk' && m.fc ? ACC.byId[byFc.get(norm(m.fc, 6))] : null);
    if (!b) return reply({err: 'That player is gone.'});
    if (m.op == 'ok') { if (!a.rin[b.id] && !a.dec[b.id]) return reply({err: 'That request is gone.'}); return accept(a, b, ws); }   // (a "no" can still become a yes)
    // a quiet no: it leaves our list; they keep seeing "Asked" until it runs out or they take it back
    if (m.op == 'no') { if (a.rin[b.id]) { a.dec[b.id] = a.rin[b.id]; delete a.rin[b.id]; save(); } tell(a, snapshot(a)); return; }
    if (m.op == 'cancel') { delete b.rin[a.id]; delete b.dec[a.id]; save(); tell(a, snapshot(a)); tell(b, snapshot(b)); return; }
    // block: no friendship, no requests either way, and they stop finding us; unblock undoes only the block
    if (m.op == 'blk') {
      if (b === a) return reply({err: 'That is you.'});
      if (!m.v) { delete a.blk[b.id]; save(); tell(a, snapshot(a)); return reply({ok: 1, id: b.id, v: 0}); }
      if (!a.blk[b.id] && Object.keys(a.blk).length >= BLOCK_MAX) return reply({err: 'You have blocked ' + BLOCK_MAX + ' people, the most there can be.'});
      const wasFr = !!a.fr[b.id];
      a.blk[b.id] = Date.now();
      delete a.fr[b.id]; delete b.fr[a.id]; delete a.mute[b.id]; delete b.mute[a.id]; delete a.oi[b.id]; delete b.oi[a.id];
      delete a.rin[b.id]; delete a.dec[b.id]; delete b.rin[a.id]; delete b.dec[a.id];
      save(); loGone(a); loGone(b);
      if (wasFr) { tell(a, {t: 'fr', from: 'server', op: 'gone', id: b.id}); tell(b, {t: 'fr', from: 'server', op: 'gone', id: a.id}); }
      tell(a, snapshot(a)); tell(b, snapshot(b));
      return reply({ok: 1, id: b.id, v: 1, name: b.name || ''});
    }
    if (m.op == 'rm') {
      delete a.fr[b.id]; delete b.fr[a.id]; delete a.mute[b.id]; delete b.mute[a.id]; delete a.oi[b.id]; delete b.oi[a.id]; save(); loGone(a); loGone(b);
      tell(a, {t: 'fr', from: 'server', op: 'gone', id: b.id}); tell(b, {t: 'fr', from: 'server', op: 'gone', id: a.id});
      return;
    }
    if (m.op == 'mute') {   // what they are told about this friend: v 0 everything, 1 nothing, 2 only invites (a page from before says 0 or 1)
      delete a.mute[b.id]; delete a.oi[b.id]; if (m.v === 2) a.oi[b.id] = 1; else if (m.v) a.mute[b.id] = 1; save();
      tell(a, {t: 'fr', from: 'server', op: 'up', f: entry(b, a)}); return; }
    // an invite into the game you are in: friends only, and only to a game with room
    if (m.op == 'inv') {
      if (!a.fr[b.id]) return reply({id: b.id, err: 'You can only invite friends.'});
      const code = String(m.code || '');
      if (!ws.rooms || !ws.rooms.has(code)) return reply({id: b.id, err: 'Join or make a game first.'});
      const g = gameOf(code);
      if (!g) return reply({id: b.id, err: 'Your game is not running.'});
      if (g.cap && g.n >= g.cap) return reply({id: b.id, err: 'Your game is full.'});
      // someone the host removed from it: the host inviting them back lets them in again; nobody else can
      unban(code, a.id, b.id);
      // (one line for whoever was removed, booted or left out: which it was is not theirs to know)
      if (barred(code, b.id) || !mayIn(code, b.id)) return reply({id: b.id, err: (b.name || 'They') + ' cannot join this game.'});
      if (!allow('inv:' + a.id + '>' + b.id, 1, 20e3)) return reply({id: b.id, err: 'You just invited ' + (b.name || 'them') + '.'});
      if (!allow('inv:' + a.id, 30, 600e3)) return reply({id: b.id, err: 'You have sent a lot of invites. Wait a few minutes.'});
      allow(invKey(a, b, code), 1, INV_OUT);   // (they have it: inviting all friends leaves them out)
      const pushed = invGive(a, b, code, g);
      reply({ok: 1, id: b.id, name: b.name || '', on: isOn(b) ? 1 : 0});
      if (pushed) pushed.catch(() => {});
      return;
    }
    // take an invite back: it goes from their notifications and their Friends panel
    if (m.op == 'uninv') {
      const code = String(m.code || '').slice(0, 8);
      if (!allow('uninv:' + a.id, 30, 600e3)) return reply({err: 'Wait a few minutes.'});
      tell(b, {t: 'fr', from: 'server', op: 'uninvd', id: a.id, code});
      allow.drop(invKey(a, b, code)); allow.drop('inv:' + a.id + '>' + b.id);   // taken back by mistake: inviting again works at once (still 30 in 10 min)
      return reply({ok: 1, id: b.id});
    }
    reply({err: 'Unknown request.'});
  }
  /* one invite: the card where they have the game open, else (and if they turned it on) a notification */
  function invGive(a, b, code, g, lot) {
    tell(b, {t: 'fr', from: 'server', op: 'inv', inv: {id: a.id, fc: a.fc, name: a.name || '', code, g: {name: g.name, n: g.n, cap: g.cap, ph: g.ph, host: g.host, hfc: g.hfc, mode: g.mode, pub: g.pub}, at: Date.now()}});
    if (isLooking(b) || b.mute[a.id] || !allow('invring:' + a.id + '>' + b.id + ':' + code, 1, 600e3) && lot) return null;   // (all friends, taken back and sent again: a phone does not ring twice)
    return pushTo(b, 'inv', {id: a.id, n: a.name || 'A friend', c: code, g: g.ph, gn: g.name || '', h: g.host || '', own: g.hfc == a.fc && !g.pub ? 1 : undefined, o: g.open ? 1 : undefined});
  }
  const invKey = (a, b, code) => 'invout:' + a.id + '>' + b.id + ':' + code, inIt = (f, code) => [...(socks.get(f.id) || [])].some(ws => ws.rooms && ws.rooms.has(code));
  /* all friends at once, into the private game this one hosts: everybody who has no invite to it yet and is not in it. The same rules
     as for one; whoever the host removed stays out (only asking them by name lets them back in). The lot counts, not the friends in it */
  function invAll(ws, a, m) {
    const reply = o => send(ws, {t: 'fr', from: 'server', op: 'invall', code, ...o}), code = String(m.code || '').slice(0, 8);
    if (!ws.rooms || !ws.rooms.has(code)) return reply({err: 'Join or make a game first.'});
    const g = gameOf(code);
    if (!g) return reply({err: 'Your game is not running.'});
    if (g.open || g.pub || g.hfc != a.fc) return reply({err: 'Only the host of a private game can invite all friends.'});
    if (g.cap && g.n >= g.cap) return reply({err: 'Your game is full.'});
    if (!allow('invall:' + a.id, INV_LOTS, 600e3)) return reply({err: 'You have sent a lot of invites. Wait a few minutes.'});
    const ids = [], no = []; let n = 0;
    for (const id of Object.keys(a.fr)) {
      const b = other(id); if (!b || !b.fr[a.id] || inIt(b, code)) continue;
      if (barred(code, id) || !mayIn(code, id)) { no.push(id); continue; }
      ids.push(id); if (!allow(invKey(a, b, code), 1, INV_OUT)) continue;   // (they have it already)
      const one = 'inv:' + a.id + '>' + id; allow.drop(one); allow(one, 1, 20e3); n++;
      const p = invGive(a, b, code, g, true);
      if (p) p.catch(() => {});
    }
    reply({ok: 1, n, ids, no: no.length ? no : undefined});
  }
  /* and back: from everybody who has one and is not in the game (ids: who the page knows of, should this server have started since) */
  function uninvAll(ws, a, m) {
    const reply = o => send(ws, {t: 'fr', from: 'server', op: 'uninvall', code, ...o}), code = String(m.code || '').slice(0, 8);
    if (!allow('uninvall:' + a.id, 20, 600e3)) return reply({err: 'Wait a few minutes.'});
    const know = new Set(Array.isArray(m.ids) ? m.ids.slice(0, FRIENDS_MAX) : []);
    for (const id of Object.keys(a.fr)) {
      const b = other(id); if (!b || inIt(b, code)) continue;
      if (!allow.drop(invKey(a, b, code)) && !know.has(id)) continue;
      allow.drop('inv:' + a.id + '>' + id); tell(b, {t: 'fr', from: 'server', op: 'uninvd', id: a.id, code});
    }
    reply({ok: 1});
  }
  const other = id => typeof id == 'string' && Object.hasOwn(ACC.byId, id) && ACC.byId[id] || null;
  /* a loadout for friends: {ids, nm: its name, ic: its picture, ap}. They are asked whether they are friends here and now, one by one */
  function loGive(ws, a, m) {
    const reply = o => send(ws, {t: 'fr', from: 'server', op: 'logive', ...o});
    const ap = loIn(m.ap), ids = [...new Set((Array.isArray(m.ids) ? m.ids : []).filter(x => typeof x == 'string'))];
    if (!ap || !ids.length) return reply({err: 'That loadout cannot be shared.'});
    if (ids.length > LO_MANY) return reply({err: 'Share it with up to ' + LO_MANY + ' friends at a time.'});
    if (!ids.every(id => Object.hasOwn(a.fr, id) && ACC.byId[id])) return reply({err: 'You can only share loadouts with friends.'});
    const nm = titleOf(typeof m.nm == 'string' ? m.nm.slice(0, 200) : ''), ic = typeof m.ic == 'string' && /^[a-z]{1,12}$/.test(m.ic) ? m.ic : '', to = [], no = [];
    for (const id of ids) {
      const b = ACC.byId[id], L = loWait(b), n = b.name || 'Your friend';
      if (!b.fr[a.id] || b.blk[a.id]) { no.push(n + ' cannot get it.'); continue; }
      const same = L.find(x => x.id == a.id && x.nm == nm && JSON.stringify(x.ap) == JSON.stringify(ap));
      if (same) { to.push(b.name || ''); continue; }   // it is there already
      if (L.length >= LO_WAIT) { no.push(n + ' has too many loadouts waiting.'); continue; }
      if (L.filter(x => x.id == a.id).length >= LO_WAIT_ONE) { no.push(n + ' has not looked at your last ' + LO_WAIT_ONE + ' yet.'); continue; }
      if (!allow('lo:' + a.id + '>' + id, 6, 3600e3) || !allow('lo:' + a.id, 40, 3600e3)) { no.push('You have shared a lot. Try again in a while.'); break; }
      (b.lo ||= []).push({g: randCode(10), id: a.id, nm, ic, ap, at: Date.now()});
      to.push(b.name || ''); tell(b, loSay(b));
    }
    if (to.length) save();
    reply({ok: to.length ? 1 : 0, sent: to /* (never 'to': that is an address) */, no: no.length ? no : undefined, err: to.length ? undefined : no[0]});
  }
  function notify(ws, m) {
    const a = accOf(ws), reply = o => send(ws, {t: 'fr', from: 'server', op: m.op, ...o});
    if (!a) return reply({err: 'Not signed in yet.'});
    if (m.op == 'np') {   // which notifications: inv, req, play, on (0 off); ff: the family-friendly filter on their text
      const np = m.np && typeof m.np == 'object' ? m.np : {};
      for (const k of ['inv', 'req', 'play', 'on', 'ff']) if (k in np) a.np[k] = np[k] ? 1 : 0;
      /* q: quiet hours. A page from before says nothing of them: they stay as they are */
      const q = np.q && typeof np.q == 'object' ? np.q : null;
      if (q) a.qh = {on: q.on ? 1 : 0, a: int(q.a, 0, 1439), b: int(q.b, 0, 1439), tz: zoneOk(q.tz) ? q.tz : '', of: Math.max(-900, Math.min(900, Math.round(+q.of) || 0))};
      save(); return reply({ok: 1, np: a.np});
    }
    if (m.op == 'sub') {   // this device's push subscription (endpoint and keys from PushManager.subscribe)
      const s = m.sub || {}, k = s.keys || {};
      if (!okEndpoint(s.endpoint) || typeof k.p256dh != 'string' || typeof k.auth != 'string' || k.p256dh.length > 200 || k.auth.length > 60 || String(s.endpoint).length > 800)
        return reply({err: 'That push address does not look right.'});
      a.subs = a.subs.filter(x => x.endpoint != s.endpoint).slice(-7);
      a.subs.push({endpoint: s.endpoint, keys: {p256dh: k.p256dh, auth: k.auth}, at: Date.now()}); save();
      return reply({ok: 1, push: a.subs.length});
    }
    if (m.op == 'unsub') { a.subs = a.subs.filter(x => x.endpoint != (m.sub && m.sub.endpoint || m.endpoint)); save(); return reply({ok: 1, push: a.subs.length}); }
    if (m.op == 'test') {   // Settings: send a test notification to this account's devices
      if (!allow('test:' + a.id, 3, 600e3)) return reply({err: 'Try again in a few minutes.'});
      pushTo(a, 'test', {n: a.name || ''}).then(n => reply({ok: n ? 1 : 0, n, err: n ? undefined : 'No device of yours could be reached.'}));
      return;
    }
  }
  /* ---------- the player directory ----------
     Everyone with a name, or the results of a search: by friend code (exact, also finds people with no name yet) and
     by name (any part, any case). Browsing lists whoever played last first ('last': playing now, then by when
     they last played; only for those who show it), people who are on first ('on'), or the newest accounts first ('new'). People who blocked you are not in it. */
  function directory(ws, a, m) {
    const reply = o => send(ws, {t: 'fr', from: 'server', op: 'dir', ...o});
    if (!allow('dir:' + a.id, 40, 60e3)) return reply({err: 'Slow down a little, then search again.'});
    const q = fold(txt(m.q, 40)), off = int(m.off, 0, 5000), sort = ['new', 'last'].includes(m.sort) ? m.sort : 'on';
    const fc = norm(m.q, 7), byCode = fc.length == 6 && FC_RE.test(fc) ? ACC.byId[byFc.get(fc)] : null;
    const shown = b => b !== a && !b.blk[a.id];
    /* the order never gives away what someone hides: whether they are on, and when they were last seen, count only
       for people who show it to this viewer (everyone, or friends when they are friends) */
    const vis = b => { const o = pvOf(b).on; return o == 'all' || o == 'fr' && !!a.fr[b.id] };
    const onFor = b => vis(b) && isOn(b) ? 1 : 0, lp = new Map();
    const lpFor = b => { if (!lp.has(b)) lp.set(b, vis(b) ? lpOf(b) : 0); return lp.get(b) };   // (each worked out once: the list is sorted by it)
    const byLast = (x, y) => lpFor(y) - lpFor(x) || onFor(y) - onFor(x) || y.made - x.made;
    let L;
    if (q) {
      L = [];
      for (const b of Object.values(ACC.byId)) {
        if (!shown(b) || !b.name) continue;
        const n = fold(b.name), i = n.indexOf(q);
        if (i >= 0) L.push([b, i == 0 ? (n == q ? 0 : 1) : 2]);   // the whole name, then names that start with it, then any part
      }
      L.sort((x, y) => x[1] - y[1] || byLast(x[0], y[0]));
      L = L.map(x => x[0]);
      if (byCode && shown(byCode)) L = [byCode, ...L.filter(b => b !== byCode)];
    } else {
      L = Object.values(ACC.byId).filter(b => shown(b) && b.name);
      L.sort(sort == 'new' ? (x, y) => y.made - x.made : sort == 'last' ? byLast : (x, y) => onFor(y) - onFor(x) || byLast(x, y));
    }
    reply({ok: 1, q: String(m.q || '').slice(0, 40), sort, off, n: L.length, code: byCode && shown(byCode) ? byCode.id : undefined,
      L: L.slice(off, off + DIR_PAGE).map(b => card(b, a))});
  }
  /* how a stands with b: 'me', 'fr' (friends), 'out' (a asked b), 'in' (b asked a), 'blk' (a blocked b), '' */
  const relOf = (a, b) => a === b ? 'me' : a.fr[b.id] ? 'fr' : a.blk[b.id] ? 'blk' : a.rin[b.id] ? 'in' : asked(b, a) ? 'out' : '';
  /* one person in the directory: enough to draw their row (the look draws their portrait) */
  const card = (b, a) => ({id: b.id, fc: b.fc, name: b.name || '', ap: apOf(b), rel: relOf(a, b), pr: presFor(b, a) || undefined,
    n: b.st.n || 0, ach: Object.keys(b.ach).length || undefined});
  /* a profile: the look, the code, achievements, totals and the build. The optional fields only when turned on. */
  function profile(ws, a, m) {
    const reply = o => send(ws, {t: 'fr', from: 'server', op: 'prof', ...o});
    if (!allow('prof:' + a.id, 90, 60e3)) return reply({err: 'Slow down a little, then try again.', id: m.id});
    const b = typeof m.id == 'string' ? ACC.byId[m.id] : ACC.byId[byFc.get(norm(m.fc, 6))];
    /* the same words whether there is no such player or they blocked you (a block is never told) */
    if (!b || b !== a && b.blk[a.id]) return reply({err: 'This profile cannot be shown. The player may have left, or no longer be listed.', gone: 1, id: m.id, fc: m.fc});
    const pv = pvOf(b), own = b === a;
    const p = {id: b.id, fc: b.fc, name: b.name || '', ap: apOf(b), rel: relOf(a, b), pr: presFor(b, a) || undefined,
      st: stFor(b), ach: b.ach, since: a.fr[b.id] || undefined, mute: a.mute[b.id] ? 1 : undefined, oi: a.oi[b.id] ? 1 : undefined};
    if (own || pv.made) p.made = b.made;
    if (own || pv.first) p.first = b.st.f || undefined;
    if (own || pv.nfr) p.nfr = Object.keys(b.fr).length;
    if (own) p.pv = pv;
    reply({ok: 1, p});
  }
  /* your own profile's privacy: the optional fields and who sees you online */
  function privacy(ws, a, m) {
    const v = obj(m.pv), was = pvOf(a).on;
    for (const k of ['made', 'first', 'nfr']) if (k in v) a.pv[k] = v[k] ? 1 : 0;
    if (ON_VIS.includes(v.on)) a.pv.on = v.on;
    save();
    if (pvOf(a).on != was) for (const f of others(a)) tell(f, {t: 'fr', from: 'server', op: 'up', f: entry(a, f)});
    send(ws, {t: 'fr', from: 'server', op: 'pv', ok: 1, pv: pvOf(a)});
  }
  function accept(a, b, ws) {
    delete a.rin[b.id]; delete b.rin[a.id]; delete a.dec[b.id]; delete b.dec[a.id];
    const t = Date.now(); a.fr[b.id] = t; b.fr[a.id] = t; save();
    tell(a, snapshot(a)); tell(b, snapshot(b));
    tell(b, {t: 'fr', from: 'server', op: 'yes', f: entry(a, b)});    // "<name> accepted your request"
    if (!isLooking(b)) pushTo(b, 'req', {id: a.id, n: a.name || 'Someone', yes: 1});
    send(ws, {t: 'fr', from: 'server', op: 'ok', ok: 1, id: b.id, name: b.name || ''});
  }

  // keep accounts tidy: a device account nobody used again (no name, no friends) goes after a year
  setInterval(() => {
    const old = Date.now() - 365 * 864e5;
    for (const a of Object.values(ACC.byId)) if (a.seen < old && !a.name && !Object.keys(a.fr).length && !isOn(a)) forget(a);
    let n = 0; for (const a of Object.values(ACC.byId)) n += expire(a);
    if (n) save();
  }, 6 * 3600e3).unref();

  /* one night into an account's totals (at most one a minute counts; the host's word for somebody who is gone has a minute of its own).
     d.id: which night it is. One that is there already counts as taken and changes nothing, so the page that waits for an answer is done */
  function statAdd(a, d, host) {
    const id = typeof d.id == 'string' && /^[\w-]{8,40}$/.test(d.id) ? d.id : '';
    if (id && a.ns.includes(id)) return true;
    const st = a.st, took = !!d.n && allow((host && id ? 'cred:' : 'stat:') + a.id, 1, 50e3);
    if (took) {
      if (id) { a.ns.push(id); if (a.ns.length > NIGHTS_KEPT) a.ns.shift(); }
      const c = a.rl.c, k = int(d.k, 0, 12);
      st.n++; st.s += d.s ? 1 : 0; st.k += k; st.m += d.m ? 1 : 0;
      const named = MODE_RE.test(String(d.mo || ''));   // (a page from before does not say the mode: like an earlier night, which still counts for a hunter)
      if (named) { c[0]++; c[1] += d.s ? 1 : 0; c[2] += d.m ? 1 : 0; c[3] += k; }
      st.t += int(d.t, 0, 4000); st.w += int(d.w, 0, 40000); st.x += int(d.x, 0, 300);
      const mp = int(d.mp, -1, 9); if (mp >= 0) st.mp[mp] = (st.mp[mp] || 0) + 1;
      /* v: 1 won, 0 not, -1 a night nobody could win; a page from before that says only who survived and what the monster got */
      const v = d.v == null ? (d.s || d.m && int(d.k, 0, 12) >= 2 ? 1 : 0) : int(d.v, -1, 1);
      if (v >= 0) {
        st.g++; st.v += v; if (named) c[4]++; const mo = String(d.mo || ''), room = q => MODE_RE.test(mo) && (Object.hasOwn(q, mo) || Object.keys(q).length < 12);
        if (room(st.md)) { const x = st.md[mo] = Object.hasOwn(st.md, mo) ? st.md[mo] : {n: 0, v: 0}; x.n++; x.v += v; }
        /* as a hunter or as the monster, in this mode. a: nobody else was there, then only the win counts:
           as the page says, and always when this server did not see them together (a made-up night, or one of a page that does not say) */
        const q = a.rl[d.m ? 'm' : 'h'];
        if (d.c !== 0 && room(q)) {
          const x = q[mo] = Object.hasOwn(q, mo) ? q[mo] : [0, 0, 0, 0, 0];
          x[0]++; x[1] += v; if (d.a == null || d.a || !withOthers(id, a.id)) x[2] += v; else { x[3] += d.l ? 1 : 0; x[4] += d.e ? 1 : 0; }
        }
      }
      if (!st.f) st.f = Date.now();
    }
    return took;
  }

  return {
    account, friends, notify,
    /* a night someone left part way (or was disconnected from at the end): the host's results count for their account */
    credit: (id, d) => { const a = typeof id == 'string' && ACC.byId[id]; if (!a) return false; const t = statAdd(a, obj(d), 1); if (t) save(); return t; },
    /* their totals for a lobby (79-levels), as they are here and not as a page says */
    totalsOf: ws => { const a = accOf(ws); if (!a) return undefined; const {n, s, k, m, g, v, md} = a.st; return {n, s, k, m, g, v, md, rl: a.rl}; },
    /* hooks from the relay */
    closed: ws => unbind(ws),
    moved: (ws, left) => { if (!ws.acc) return; if (left) leftAt.set(ws.acc + '>' + left, Date.now()); touch(ws.acc); },   // a socket went into or out of a game (left: the code it left)
    // the people a game may be seen by are others now: the friends of everyone in it hear what they may see
    roomChanged: r => { for (const ws of r.socks) if (ws.acc) touch(ws.acc); },
    fcOf: ws => { const a = accOf(ws); return a ? a.fc : undefined; },
    /* for chat.js: text chat, friend messages and voice */
    ageOf: ws => ageOfAcc(accOf(ws)),
    ageOfId: id => ageOfAcc(ACC.byId[id]),
    accOf, byId: id => typeof id == 'string' && ACC.byId[id] || null, byFc: fc => ACC.byId[byFc.get(norm(fc, 6))] || null,
    socksOf: id => socks.get(id) || new Set(),
    quietIn, areFriends: (x, y) => !!(x && y && ACC.byId[x] && ACC.byId[x].fr[y]),
    hasBlocked: (x, y) => !!(x && y && ACC.byId[x] && ACC.byId[x].blk[y]),
    blocked: (x, y) => !!(x && y && (ACC.byId[x] && ACC.byId[x].blk[y] || ACC.byId[y] && ACC.byId[y].blk[x])),
    save: () => save(),
    flush: () => { clearTimeout(saveT); return flush(); },
    vapidKey: () => wp && VAPID ? VAPID.publicKey : '',
    _acc: () => ACC,
  };
}
