// Who may come into a game, and being booted from it (owner messages 361, 362, 372; docs/PROTOCOL.md "Who can join" and
// "Boot or forgive"). Everything here is decided by the server, never by a page alone.
//
// Two kinds of game, chosen when it is made and never changed (r.lv): 'pub', listed and open to everyone, and 'code', only
// with its code or an invite. (Pages from before had a third, 'semi', for people its host picked: it is a private game.)
// Whoever the host has blocked cannot come in and does not see the game listed. They are told what a full game says: a
// block is never told. In the public game that is always on nobody is the host in that sense: people who blocked each other
// are only kept apart there when there is another one to go to (server.js pubAsk).
//
// Boots. The host's page runs the night, so it knows who killed whom and says so once for each kill ({t:'slew'}). The
// server keeps the question, asks the one who died, and does what they answer: nobody else can answer it, a killer who
// has left already is kept out all the same, and the host's page is asked nothing (it may be the killer's).
const PEND_MAX = 64, HIT_MS = 3 * 60e3;
const isDev = p => typeof p === 'string' && /^d[\w-]{4,59}$/.test(p);
const isPid = p => typeof p === 'string' && /^[ad][\w-]{4,59}$/.test(p);
/* one person, however they are connected: account first, else their device */
const keyOf = (acc, pid) => acc ? 'a' + acc : isDev(pid) ? pid : '';
/* a person of a game as it is kept: {i: connection, a: account, p: lasting id, d: the device itself, whatever account it is
   signed in to}; key: who they are for good */
const whoIs = (i, a, p, d, ip) => ({i: i || null, a: a || null, p: p || null, d: d || null, ip: ip || null, key: keyOf(a, p) || (i ? 'i' + i : '')});
const same = (w, ws) => !!w && (w.a ? w.a === ws.acc : !!w.i && w.i === ws.id || !!w.p && w.p === ws.pid && !ws.acc);

/**
 * @param o.hasBlocked(x, y)  account x has blocked account y
 * @param o.boots  boots.js: who was booted from public games, and who is out of them
 */
export function makeDoors({rooms, send, log, txt, hasBlocked = () => false, boots, leave, migrate, relay, goneNote, NAME_MAX = 14}) {
  const isPub = r => !!r.pub0;   // (as its first 'lob' said: a later host's page cannot make it another kind of game)
  /* open to everyone: the public game, and the ones people make */
  const open = r => isPub(r) || r.lv === 'pub';
  /* did they make it? By who they are, or the page or device it was made on (signed in to another account since) */
  const maker = (r, key, i, d) => !!r.maker && (!!key && r.maker.key === key || !!i && r.maker.i === i || !!d && r.maker.d === d);

  /* ---------- who may come in ---------- */
  /* how this game was made: said with 'host', else (an older page, or a game brought back after a restart) with its first
     'lob'. It never changes after that. mk: who made it, as the host's page was told when it took it over ('mig'); only
     listened to when the server has forgotten (a restart) */
  function level(r, ws, lv, vis, open, mk, pub) {
    if (!lv && r.pub0 == null) r.pub0 = pub ? 1 : 0;
    if (r.lv) return;
    r.lv = lv === 'pub' || !lv && vis !== 'semi' && open ? 'pub' : 'code';
    r.maker = isPid(mk) ? whoIs('', mk[0] === 'a' ? mk.slice(1) : '', mk[0] === 'd' ? mk : '') : whoIs(ws.id, ws.acc, ws.pid, ws.dv);
  }
  /* has its host blocked this account? (its host just now, or the one who is away for a moment). Somebody with a person in
     this night comes back to it all the same when that host only took the game over */
  function shutTo(r, ws, back) {
    if (isPub(r) || !ws || !ws.acc || r.host === ws) return false;
    const h = r.host ? r.host.acc : r.hacc; if (!h || h === ws.acc || !hasBlocked(h, ws.acc)) return false;
    return !(back && !maker(r, 'a' + h));
  }
  /* may somebody with this account see it (friends' lists, invites)? */
  const mayAcc = (code, acc) => { const r = rooms.get(code); return !r || !shutTo(r, {acc}); };
  /* until when they are out of public games, 0: they are not (or this is not one) */
  const outTill = (r, ws, pid) => (!r || open(r)) ? boots.till(keyOf(ws.acc, pid || ws.pid), ws.acc, ws.dv) : 0;

  /* ---------- boot or forgive ---------- */
  const booted = (r, ws, pid) => !!(r && r.ban && r.ban.some(b => b.boot && (b.i === ws.id || b.a && b.a === ws.acc || b.p && b.p === (pid || ws.pid) || b.d && b.d === ws.dv)));
  const bootOn = r => open(r) || !!r.meta && r.meta.boot !== 0, autoOn = r => !open(r) && !!r.meta && r.meta.autob === 1;
  /* somebody the host names: the connection they play on, else who they are for good (they are not here just now) */
  function person(r, w) {
    if (!w || typeof w !== 'object') return null;
    const c = typeof w.i === 'string' && [...r.socks].find(c => c.id === w.i); if (c) return whoIs(c.id, c.acc, c.pid, c.dv, c.ip);
    const p = String(w.p || '').replace(/\+$/, ''); if (!isPid(p)) return null;
    const a = p[0] === 'a' ? p.slice(1) : '', on = a && [...r.socks].find(c => c.acc === a);
    return on ? whoIs(on.id, a, on.pid, on.dv, on.ip) : whoIs(typeof w.i === 'string' ? w.i.slice(0, 40) : '', a, a ? '' : p);
  }
  const tellV = (r, q, o) => { for (const c of r.socks) if (same(q.v, c)) send(c, {t: 'boot', from: 'server', to: c.id, code: r.code, n: q.n, ...o}); };
  const askOf = q => ({op: 'ask', name: q.kn, e: q.e});
  /* does this kill count against them for good? Only in a public game, and only when their own page sent an attack within
     the last minutes: the host's page alone cannot make one up. (The host's own attacks are not sent; about itself it is believed) */
  const hit = (r, ws, I) => { if (open(r) && I && typeof I === 'object' && (I.atk || I.thr || I.ah || I.hf)) (r.hits || (r.hits = new Map())).set(keyOf(ws.acc, ws.pid) || 'i' + ws.id, Date.now()); };
  const fair = (r, k) => open(r) && !!keyOf(k.a, k.p) && (!!r.host && (r.host.id === k.i || !!k.a && r.host.acc === k.a) || Date.now() - ((r.hits && r.hits.get(k.key)) || 0) < HIT_MS);
  /* the host: this person killed that one, both real people on the same side */
  function slew(r, ws, m) {
    if (r.host !== ws || !r.playing || !(bootOn(r) || autoOn(r))) return;
    const v = person(r, m.v), k = person(r, m.k); if (!v || !k || !v.key || !k.key || v.key === k.key) return;
    /* the one who made a private game is never put out of it. In a public one nobody is above it */
    if (!open(r) && maker(r, k.key, k.i, k.d)) return;
    if (r.ban && r.ban.some(b => b.boot && (k.a ? b.a === k.a : b.i === k.i))) return;
    const vn = txt(m.vn, NAME_MAX), kn = txt(m.kn, NAME_MAX), pair = v.key + '>' + k.key;
    if (autoOn(r)) { boot(r, k, vn); return; }
    if (r.forgiven && r.forgiven.has(pair)) return;
    const old = (r.slain || []).find(q => q.pair === pair); if (old) { old.fair = old.fair || fair(r, k); tellV(r, old, askOf(old)); return; }   // (killed by them again before it was answered: still the one question)
    r.slain = (r.slain || []).slice(1 - PEND_MAX);
    const q = {n: r.slainN = (r.slainN || 0) + 1, v, k, vn, kn, pair, e: Number.isInteger(m.e) ? m.e : undefined, fair: fair(r, k)};
    r.slain.push(q); tellV(r, q, askOf(q));
  }
  /* the answer of the one who died. Anybody else's says nothing */
  function answer(r, ws, m) {
    const q = r.slain && r.slain.find(q => q.n === m.n && same(q.v, ws)); if (!q) return;
    r.slain = r.slain.filter(x => x !== q); tellV(r, q, {op: 'drop'});   // (their other pages: it is answered)
    if (m.yes !== 1) { (r.forgiven || (r.forgiven = new Set())).add(q.pair); return; }
    boot(r, q.k, q.vn, q.fair && boots.add({key: q.k.key, acc: q.k.a, dv: q.k.d, ip: q.k.ip}, {acc: ws.acc, dv: ws.dv, ip: ws.ip}, q.kn)); send(ws, {t: 'boot', from: 'server', to: ws.id, code: r.code, op: 'done', n: q.n, name: q.kn});
  }
  /* somebody comes in: the questions still open are theirs again (their page was loaded anew) */
  function again(r, ws) { for (const q of r.slain || []) if (same(q.v, ws)) send(ws, {t: 'boot', from: 'server', to: ws.id, code: r.code, n: q.n, ...askOf(q)}); }
  /* out of this game, on every page they have it open, and kept out until it closes */
  function boot(r, k, vn, w) {   // (w: how many people booted them lately, and until when they are out of public games)
    (r.ban || (r.ban = [])).push({i: k.i, a: k.a, p: k.p, d: k.d, boot: 1});
    if (r.ban.length > 200) r.ban.shift();
    for (const q of (r.slain || []).filter(q => q.k.key === k.key)) tellV(r, q, {op: 'drop'});
    r.slain = (r.slain || []).filter(q => q.k.key !== k.key);
    const S = [...r.socks].filter(c => same(k, c) || !k.a && c.id === k.i), code = r.code;
    const hosted = S.find(c => r.host === c);
    for (const c of S) { leave(c, code, true); goneNote(r, c, false); send(c, {t: 'kicked', from: 'server', to: c.id, code, why: 'boot', n: vn, b: w && w.n || undefined, till: w && w.till || undefined}); }
    if (hosted && r.socks.size) migrate(r, hosted);
    for (const c of S) relay(r, null, {}, JSON.stringify({t: 'bye', from: c.id, code}));
    if (r.host) {
      send(r.host, {t: 'boot', from: 'server', to: r.host.id, code, op: 'out', p: k.key});
      if (!S.length) send(r.host, {t: 'gone', from: 'server', to: r.host.id, code, id: k.i || '', acc: k.a || undefined, pid: k.p || undefined});   // (standing frozen, waiting for them: they are not coming)
    } else if (!S.length && r.playing) r.gone = [...(r.gone || []).filter(g => !k.i || g.id !== k.i), {id: k.i || '', acc: k.a || undefined, pid: k.p || undefined}];   // (nobody hosts just now: told to whoever does next)
    log('game', code, 'a player was booted by whoever they killed');
  }
  const night = r => { r.slain = []; };   // the next one has begun: what was not answered is let go
  const madeBy = r => !isPub(r) && r.maker && isPid(r.maker.key) ? r.maker.key : undefined;   // for the next host's page
  return {level, madeBy, open, isPub, shutTo, outTill, mayAcc, slew, answer, again, booted, night, hit};
}
