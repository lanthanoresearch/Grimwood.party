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
const FRIENDS_MAX = 200, REQ_IN_MAX = 100;
const SIGNIN_MS = 10 * 60e3;                            // a sign-in code works for ten minutes, once
const PLAY_PUSH_GAP = 30 * 60e3;                        // "is playing" at most once per friend per half hour
const ON_PUSH_GAP = 3 * 3600e3;                         // "is online" at most once per friend every three hours,
const ON_AWAY = +process.env.GW_ON_AWAY_MS || 10 * 60e3;  // only after ten minutes or more away (not a reload),
const ON_WAIT = +process.env.GW_ON_WAIT_MS || 15e3;       // and only if they are still on (and not playing) 15 s later

/* a simple sliding-window limit: true while key has had fewer than n hits in the last ms */
function limiter() {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 3600e3) hits.delete(k); }, 600e3).unref();
  return (key, n, ms) => {
    const now = Date.now(), v = (hits.get(key) || []).filter(t => now - t < ms);
    if (v.length >= n) { hits.set(key, v); return false; }
    v.push(now); hits.set(key, v); return true;
  };
}

/**
 * @param o.DATA     data folder (accounts.json, vapid.json)
 * @param o.send     send(ws, obj)
 * @param o.log      logger
 * @param o.txt      text cleaner (same rules as limitText in the page)
 * @param o.clip     clip(value, maxJsonLength) -> value or null
 * @param o.wss      the WebSocket server (for its clients)
 * @param o.gameOf   gameOf(code) -> {ph, open, n, cap, name, host} for a live game, else null
 */
export async function makeSocial({DATA, send, log, txt, clip, wss, gameOf, NAME_MAX = 14}) {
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
    a.toks ||= {}; a.fr ||= {}; a.rin ||= {}; a.mute ||= {}; a.subs ||= []; a.np ||= {}; a.st ||= {n: 0, s: 0, k: 0};
    a.made ||= now0; a.seen ||= now0;
    if (!a.fc || byFc.has(a.fc)) a.fc = freeFc();
    byFc.set(a.fc, a.id);
    for (const h of Object.keys(a.toks)) byTok.set(h, a.id);
    lastOff.set(a.id, a.seen);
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
  async function pushTo(a, kind, data) {
    if (!wp || !a.subs.length || a.np[kind] === 0) return 0;
    if (!allow('push:' + a.id, 12, 3600e3)) return 0;                    // nobody gets more than 12 an hour
    const body = JSON.stringify({k: kind, ff: a.np.ff !== 0, ...data});
    let n = 0;
    for (const s of [...a.subs]) {
      try {
        const d = wp.generateRequestDetails({endpoint: s.endpoint, keys: s.keys}, body,
          {vapidDetails: {subject: SUBJECT, publicKey: VAPID.publicKey, privateKey: VAPID.privateKey}, TTL: kind == 'inv' ? 900 : kind == 'on' ? 1800 : 3600, urgency: kind == 'play' || kind == 'on' ? 'normal' : 'high', topic: kind == 'play' || kind == 'on' ? kind + (data.id || '').slice(-8) : undefined});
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
  const meOf = a => ({id: a.id, fc: a.fc, name: a.name || '', ap: a.ap || null, set: a.set || null, st: a.st, at: a.at || 0, made: a.made,
    devices: Object.keys(a.toks).length, friends: Object.keys(a.fr).length, np: a.np, push: a.subs.length});
  const others = a => Object.keys(a.fr).map(id => ACC.byId[id]).filter(Boolean);
  const isOn = a => !!(socks.get(a.id) && socks.get(a.id).size);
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
        if (RANK[st] >= RANK[best.st]) best = {st, code, g: {name: g.name, host: g.host, n: g.n, cap: g.cap, open: g.open, full: !!(g.cap && g.n >= g.cap)}};
      }
    }
    return best;
  }
  const entry = (a, me) => ({id: a.id, fc: a.fc, name: a.name || '', ap: a.ap && a.ap.c ? {c: a.ap.c} : undefined, mute: me && me.mute[a.id] ? 1 : 0, ...presence(a)});
  const said = new Map();   // id -> last presence sent to friends (JSON), so only changes go out

  /* tell an account's friends when its presence changes; "is playing" pushes go to friends who are away */
  function touch(id) {
    const a = ACC.byId[id]; if (!a) return;
    const p = presence(a), k = JSON.stringify(p), was = said.get(id);
    if (k == was) return;
    said.set(id, k);
    const before = was ? JSON.parse(was).st : 'off';
    for (const f of others(a)) {
      tell(f, {t: 'fr', op: 'up', f: entry(a, f)});
      // opened a lobby or went into the woods (from the menus or offline): "<name> is playing", to friends who are away
      const joinable = p.st == 'lobby' || p.st == 'night', wasPlaying = before == 'lobby' || before == 'night' || before == 'res';
      if (joinable && !wasPlaying && !isLooking(f) && !f.mute[a.id] && f.np.play !== 0 && allow('play:' + a.id + '>' + f.id, 1, PLAY_PUSH_GAP))
        pushTo(f, 'play', {id: a.id, n: a.name || 'A friend', c: p.code, g: p.st});
    }
    if (p.st == 'off') lastOff.set(id, Date.now());
    else if (before == 'off' && Date.now() - (lastOff.get(id) || 0) > ON_AWAY) setTimeout(() => onPush(id), ON_WAIT);
  }
  /* back after a while away: "<name> is online", to friends who are away. Not when they went straight into a game
     (the "is playing" notification says more), and not when they were only gone for a moment. */
  function onPush(id) {
    const a = ACC.byId[id]; if (!a) return;
    const st = presence(a).st;
    if (st == 'off' || st == 'lobby' || st == 'night') return;
    for (const f of others(a))
      if (!isLooking(f) && !f.mute[a.id] && f.np.on !== 0 && allow('on:' + a.id + '>' + f.id, 1, ON_PUSH_GAP)) pushTo(f, 'on', {id: a.id, n: a.name || 'A friend'});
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
    ws.acc = null; const S = socks.get(id);
    if (S) { S.delete(ws); if (!S.size) socks.delete(id); }
    const a = ACC.byId[id]; if (a) { a.seen = Date.now(); save(); }
    touch(id);
  }
  /* everything a page needs to draw its friends panel */
  const snapshot = a => ({t: 'fr', from: 'server', op: 'list',
    fr: others(a).map(f => ({...entry(f, a), since: a.fr[f.id]})),
    rin: Object.entries(a.rin).map(([id, at]) => ACC.byId[id] && {id, fc: ACC.byId[id].fc, name: ACC.byId[id].name || '', at}).filter(Boolean),
    rout: Object.values(ACC.byId).filter(b => b.rin[a.id]).map(b => ({id: b.id, fc: b.fc, name: b.name || '', at: b.rin[a.id]})).slice(0, 100)});

  function newAccount(ws, m) {
    const id = 'u' + randomBytes(6).toString('hex'), tok = tokFor(), code = rcFor(), fc = freeFc(), now = Date.now();
    const a = ACC.byId[id] = {id, fc, name: txt(m.name, NAME_MAX), ap: clip(m.ap, 4000), set: clip(m.set, 20000), st: {n: 0, s: 0, k: 0},
      rc: H(norm(code, 16)), toks: {[H(tok)]: now}, made: now, seen: now, at: +m.at || now, fr: {}, rin: {}, mute: {}, subs: [], np: {}};
    byTok.set(H(tok), id); byFc.set(fc, id); save();
    return {a, tok, code};
  }
  function addTok(a) { const tok = tokFor(); a.toks[H(tok)] = Date.now(); byTok.set(H(tok), a.id); save(); return tok; }
  function dropTok(a, h) { delete a.toks[h]; byTok.delete(h); }
  /* remove an account and every trace of it in other accounts */
  function forget(a) {
    for (const f of others(a)) { delete f.fr[a.id]; delete f.mute[a.id]; tell(f, {t: 'fr', op: 'gone', id: a.id}); }
    for (const b of Object.values(ACC.byId)) delete b.rin[a.id];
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
      if (a) { a.toks[H(m.tok)] = Date.now(); bind(ws, a); return reply({ok: 1, me: meOf(a)}); }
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
    if (op == 'save') {
      const old = a.name;
      if (m.name != null) a.name = txt(m.name, NAME_MAX);
      const ap = clip(m.ap, 4000), st = clip(m.set, 20000); if (ap) a.ap = ap; if (st) a.set = st;
      a.at = +m.at || Date.now(); save();
      if (m.name != null && m.name !== old) {   // a new name: friends, and anyone with a request from us waiting, see it
        for (const f of others(a)) tell(f, {t: 'fr', op: 'up', f: entry(a, f)});
        for (const b of Object.values(ACC.byId)) if (b.rin[a.id] && isOn(b)) tell(b, snapshot(b));
      }
      return;
    }
    if (op == 'stat') {   // a night finished: totals that follow the account
      const d = m.d || {}; a.st.n += d.n ? 1 : 0; a.st.s += d.s ? 1 : 0; a.st.k += Math.max(0, Math.min(12, +d.k | 0)); save();
      return reply({ok: 1, me: meOf(a)});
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
    const other = id => typeof id == 'string' && ACC.byId[id] || null;
    if (m.op == 'list') return send(ws, snapshot(a));

    // a request, by friend code (typed, from a link, or from someone you played with: their game passes their code on)
    if (m.op == 'add') {
      const b = ACC.byId[byFc.get(norm(m.fc, 6))];
      if (!b) return reply({err: 'No one has that friend code. Check it and try again.'});
      if (b === a) return reply({err: 'That is your own friend code.'});
      if (a.fr[b.id]) return reply({err: (b.name || 'They') + ' is already your friend.', id: b.id});
      if (a.rin[b.id]) return accept(a, b, ws);               // they asked first: that is a yes
      if (b.rin[a.id]) return reply({ok: 1, sent: 1, id: b.id, name: b.name || '', again: 1});
      if (Object.keys(a.fr).length >= FRIENDS_MAX) return reply({err: 'You have ' + FRIENDS_MAX + ' friends, the most there can be.'});
      if (Object.keys(b.rin).length >= REQ_IN_MAX) return reply({err: 'They have too many requests waiting. Try again later.'});
      if (!allow('req:' + a.id, 30, 3600e3)) return reply({err: 'You have sent a lot of requests. Try again in a while.'});
      b.rin[a.id] = Date.now(); save();
      const r = {id: a.id, fc: a.fc, name: a.name || '', at: b.rin[a.id]};
      tell(b, {t: 'fr', from: 'server', op: 'req', r});
      if (!isLooking(b) && allow('reqp:' + a.id + '>' + b.id, 1, 24 * 3600e3)) pushTo(b, 'req', {id: a.id, n: a.name || 'Someone', fc: a.fc});
      tell(a, snapshot(a));
      return reply({ok: 1, sent: 1, id: b.id, name: b.name || ''});
    }
    const b = other(m.id);
    if (!b) return reply({err: 'That player is gone.'});
    if (m.op == 'ok') { if (!a.rin[b.id]) return reply({err: 'That request is gone.'}); return accept(a, b, ws); }
    if (m.op == 'no') { delete a.rin[b.id]; save(); send(ws, snapshot(a)); tell(b, snapshot(b)); return; }   // a quiet no: they just see it go
    if (m.op == 'cancel') { delete b.rin[a.id]; save(); tell(a, snapshot(a)); tell(b, snapshot(b)); return; }
    if (m.op == 'rm') {
      delete a.fr[b.id]; delete b.fr[a.id]; delete a.mute[b.id]; delete b.mute[a.id]; save();
      tell(a, {t: 'fr', from: 'server', op: 'gone', id: b.id}); tell(b, {t: 'fr', from: 'server', op: 'gone', id: a.id});
      return;
    }
    if (m.op == 'mute') { if (m.v) a.mute[b.id] = 1; else delete a.mute[b.id]; save(); tell(a, {t: 'fr', from: 'server', op: 'up', f: entry(b, a)}); return; }
    // an invite into the game you are in: friends only, and only to a game with room
    if (m.op == 'inv') {
      if (!a.fr[b.id]) return reply({err: 'You can only invite friends.'});
      const code = String(m.code || '');
      if (!ws.rooms || !ws.rooms.has(code)) return reply({err: 'Join or make a game first.'});
      const g = gameOf(code);
      if (!g) return reply({err: 'Your game is not running.'});
      if (g.cap && g.n >= g.cap) return reply({err: 'Your game is full.'});
      if (!allow('inv:' + a.id + '>' + b.id, 1, 20e3)) return reply({err: 'You just invited ' + (b.name || 'them') + '.'});
      if (!allow('inv:' + a.id, 30, 600e3)) return reply({err: 'You have sent a lot of invites. Wait a few minutes.'});
      const inv = {id: a.id, fc: a.fc, name: a.name || '', code, g: {name: g.name, n: g.n, cap: g.cap, ph: g.ph}, at: Date.now()};
      tell(b, {t: 'fr', from: 'server', op: 'inv', inv});
      const pushed = !isLooking(b) && !b.mute[a.id] ? pushTo(b, 'inv', {id: a.id, n: a.name || 'A friend', c: code, g: g.ph}) : null;
      reply({ok: 1, id: b.id, name: b.name || '', on: isOn(b) ? 1 : 0});
      if (pushed) pushed.catch(() => {});
      return;
    }
    reply({err: 'Unknown request.'});
  }
  function notify(ws, m) {
    const a = accOf(ws), reply = o => send(ws, {t: 'fr', from: 'server', op: m.op, ...o});
    if (!a) return reply({err: 'Not signed in yet.'});
    if (m.op == 'np') {   // which notifications: inv, req, play, on (0 off); ff: the family-friendly filter on their text
      const np = m.np && typeof m.np == 'object' ? m.np : {};
      for (const k of ['inv', 'req', 'play', 'on', 'ff']) if (k in np) a.np[k] = np[k] ? 1 : 0;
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
  function accept(a, b, ws) {
    delete a.rin[b.id]; delete b.rin[a.id];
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
  }, 6 * 3600e3).unref();

  return {
    account, friends, notify,
    /* hooks from the relay */
    closed: ws => unbind(ws),
    moved: ws => { if (ws.acc) touch(ws.acc); },                    // a socket went into or out of a game
    roomChanged: r => { for (const ws of r.socks) if (ws.acc) touch(ws.acc); },
    fcOf: ws => { const a = accOf(ws); return a ? a.fc : undefined; },
    flush: () => { clearTimeout(saveT); return flush(); },
    vapidKey: () => wp && VAPID ? VAPID.publicKey : '',
    _acc: () => ACC,
  };
}
