// Who may come into a game, and being booted from it (owner messages 361, 362; docs/PROTOCOL.md "Who can join" and
// "Boot or forgive"). Everything here is decided by the server, never by a page alone.
//
// Semi games. The level is chosen when the game is made and stays with it (r.lv). Its host sends the two lists
// ({t:'semi', way, only, ex}: friend codes, or a device id for someone without an account) and nobody else ever gets
// them: r.semi {way: 'only' | 'ex', only: Set, ex: Set, dev: device -> key of those left out} of keys ('a' + account id, or the device id). A host that takes
// over neither sees nor changes them. Whoever may not come in is told 'shut', which says nothing about why.
//
// Boots. The host's page runs the night, so it knows who killed whom and says so once for each kill ({t:'slew'}). The
// server keeps the question, asks the one who died, and does what they answer: nobody else can answer it, a killer who
// has left already is kept out all the same, and the host's page is asked nothing (it may be the killer's).
const LIST_MAX = 300, PEND_MAX = 64;
const isDev = p => typeof p === 'string' && /^d[\w-]{4,59}$/.test(p);
const isPid = p => typeof p === 'string' && /^[ad][\w-]{4,59}$/.test(p);
/* one person, however they are connected: account first, else their device */
const keyOf = (acc, pid) => acc ? 'a' + acc : isDev(pid) ? pid : '';
/* a person of a game as it is kept: {i: connection, a: account, p: lasting id, d: the device itself, whatever account it is
   signed in to}; key: who they are for good */
const whoIs = (i, a, p, d) => ({i: i || null, a: a || null, p: p || null, d: d || null, key: keyOf(a, p) || (i ? 'i' + i : '')});
const same = (w, ws) => !!w && (w.a ? w.a === ws.acc : !!w.i && w.i === ws.id || !!w.p && w.p === ws.pid && !ws.acc);

/**
 * @param o.idOfFc  friend code -> account id
 * @param o.all()  every connection there is
 * @param o.changed(r)  the people a game is shown to are others now: friends' lists follow
 */
export function makeDoors({rooms, send, log, txt, idOfFc, leave, migrate, relay, goneNote, changed, all = () => [], NAME_MAX = 14}) {
  const isPub = r => !!r.pub0;   // (as its first 'lob' said: a later host's page cannot make it another kind of game)
  const isSemi = r => r.lv === 'semi';
  /* did they make it? By who they are, or the page or device it was made on (signed in to another account since) */
  const maker = (r, key, i, d) => !!r.maker && (!!key && r.maker.key === key || !!i && r.maker.i === i || !!d && r.maker.d === d);

  /* ---------- who may come in ---------- */
  /* how this game was made: said with 'host', else (an older page, or a game brought back after a restart) with its first
     'lob'. It never changes after that. mk: who made it, as the host's page was told when it took it over ('mig'); only
     listened to when the server has forgotten (a restart) */
  function level(r, ws, lv, vis, open, mk, pub) {
    if (!lv && r.pub0 == null) r.pub0 = pub ? 1 : 0;
    if (r.lv) return;
    r.lv = lv === 'semi' || vis === 'semi' ? 'semi' : lv === 'pub' || !lv && open ? 'pub' : 'code';
    r.maker = isPid(mk) ? whoIs('', mk[0] === 'a' ? mk.slice(1) : '', mk[0] === 'd' ? mk : '') : whoIs(ws.id, ws.acc, ws.pid, ws.dv);
    if (r.lv === 'semi') { r.semi = {way: 'only', only: new Set(), ex: new Set(), dev: new Map(), got: 0}; send(ws, {t: 'semi', from: 'server', to: ws.id, code: r.code, ask: 1}); }
  }
  function mayKey(r, key) {
    if (!isSemi(r)) return true;
    if (maker(r, key)) return true;
    return r.semi.way === 'only' ? r.semi.only.has(key) : !!key && !r.semi.ex.has(key);
  }
  /* may this connection come in? The same page on a second connection (a phone that changed networks) is no newcomer */
  const may = (r, ws, pid) => !isSemi(r) || r.host === ws || [...r.socks].some(c => c !== ws && c.id === ws.id && c.acc === ws.acc) || maker(r, '', ws.id, ws.dv) || mayKey(r, keyOf(ws.acc, pid || ws.pid)) && !devOut(r, ws, pid);
  /* 'everyone except': the device somebody left out was seen on is left out with them, so another account there changes nothing */
  function devOut(r, ws, pid) { return r.semi.way === 'ex' && !!ws.dv && r.semi.dev.has(ws.dv) && !r.semi.only.has(keyOf(ws.acc, pid || ws.pid)); }
  const devSeen = (r, ws, pid) => { const k = keyOf(ws.acc, pid || ws.pid); if (isSemi(r) && ws.dv && r.semi.dev.size < LIST_MAX && r.semi.ex.has(k)) r.semi.dev.set(ws.dv, k); };
  /* may somebody with this account see it (friends' lists, invites)? */
  const mayAcc = (code, acc) => { const r = rooms.get(code); return !r || mayKey(r, 'a' + acc); };
  const keysOf = L => new Set((Array.isArray(L) ? L : []).slice(0, LIST_MAX).map(x => { if (isDev(x)) return x; const id = typeof x === 'string' && /^[A-Z0-9]{6}$/.test(x) ? idOfFc(x) : ''; return id ? 'a' + id : ''; }).filter(Boolean));
  /* the lists, from the host's page. un: those the host lets in again after a Remove (a boot stays) */
  function lists(r, ws, m) {
    if (r.host !== ws || !isSemi(r)) return;
    // somebody who took the game over has never seen the lists: theirs count only when there are none (after a restart)
    if (r.semi.got && r.maker && !maker(r, keyOf(ws.acc, ws.pid), ws.id, ws.dv)) return;
    r.semi = {way: m.way === 'ex' ? 'ex' : 'only', only: keysOf(m.only), ex: keysOf(m.ex), dev: r.semi.dev, got: 1};
    for (const [d, k] of r.semi.dev) if (!r.semi.ex.has(k)) r.semi.dev.delete(d);
    for (const c of all()) devSeen(r, c);
    if (r.ban) for (const k of keysOf(m.un)) if (mayKey(r, k)) r.ban = r.ban.filter(b => b.boot || (k[0] === 'a' ? b.a !== k.slice(1) : b.p !== k));
    changed(r);
  }
  /* the lists that came with a game brought back after a restart, before anybody asks to come in */
  const first = (r, ws, m) => { if (isSemi(r) && !r.semi.got && m && typeof m === 'object') lists(r, ws, m); };
  /* the host asked this account in: on the list of those who may, off the list of those who may not */
  function asked(code, by, acc) {
    const r = rooms.get(code); if (!r || !isSemi(r) || !r.host || r.host.acc !== by) return;
    r.semi.only.add('a' + acc); r.semi.ex.delete('a' + acc); changed(r);
  }

  /* ---------- boot or forgive ---------- */
  const booted = (r, ws, pid) => !!(r && r.ban && r.ban.some(b => b.boot && (b.i === ws.id || b.a && b.a === ws.acc || b.p && b.p === (pid || ws.pid) || b.d && b.d === ws.dv)));
  const bootOn = r => isPub(r) || !!r.meta && r.meta.boot !== 0, autoOn = r => !isPub(r) && !!r.meta && r.meta.autob === 1;
  /* somebody the host names: the connection they play on, else who they are for good (they are not here just now) */
  function person(r, w) {
    if (!w || typeof w !== 'object') return null;
    const c = typeof w.i === 'string' && [...r.socks].find(c => c.id === w.i); if (c) return whoIs(c.id, c.acc, c.pid, c.dv);
    const p = String(w.p || '').replace(/\+$/, ''); if (!isPid(p)) return null;
    const a = p[0] === 'a' ? p.slice(1) : '', on = a && [...r.socks].find(c => c.acc === a);
    return on ? whoIs(on.id, a, on.pid, on.dv) : whoIs(typeof w.i === 'string' ? w.i.slice(0, 40) : '', a, a ? '' : p);
  }
  const tellV = (r, q, o) => { for (const c of r.socks) if (same(q.v, c)) send(c, {t: 'boot', from: 'server', to: c.id, code: r.code, n: q.n, ...o}); };
  const askOf = q => ({op: 'ask', name: q.kn, e: q.e});
  /* the host: this person killed that one, both real people on the same side */
  function slew(r, ws, m) {
    if (r.host !== ws || !r.playing || !(bootOn(r) || autoOn(r))) return;
    const v = person(r, m.v), k = person(r, m.k); if (!v || !k || !v.key || !k.key || v.key === k.key) return;
    /* the one who made a game is never put out of it (the public game was made by nobody) */
    if (!isPub(r) && maker(r, k.key, k.i, k.d)) return;
    if (r.ban && r.ban.some(b => b.boot && (k.a ? b.a === k.a : b.i === k.i))) return;
    const vn = txt(m.vn, NAME_MAX), kn = txt(m.kn, NAME_MAX), pair = v.key + '>' + k.key;
    if (autoOn(r)) { boot(r, k, vn); return; }
    if (r.forgiven && r.forgiven.has(pair)) return;
    const old = (r.slain || []).find(q => q.pair === pair); if (old) { tellV(r, old, askOf(old)); return; }   // (killed by them again before it was answered: still the one question)
    r.slain = (r.slain || []).slice(1 - PEND_MAX);
    const q = {n: r.slainN = (r.slainN || 0) + 1, v, k, vn, kn, pair, e: Number.isInteger(m.e) ? m.e : undefined};
    r.slain.push(q); tellV(r, q, askOf(q));
  }
  /* the answer of the one who died. Anybody else's says nothing */
  function answer(r, ws, m) {
    const q = r.slain && r.slain.find(q => q.n === m.n && same(q.v, ws)); if (!q) return;
    r.slain = r.slain.filter(x => x !== q); tellV(r, q, {op: 'drop'});   // (their other pages: it is answered)
    if (m.yes !== 1) { (r.forgiven || (r.forgiven = new Set())).add(q.pair); return; }
    boot(r, q.k, q.vn); send(ws, {t: 'boot', from: 'server', to: ws.id, code: r.code, op: 'done', n: q.n, name: q.kn});
  }
  /* somebody comes in: the questions still open are theirs again (their page was loaded anew) */
  function again(r, ws) { for (const q of r.slain || []) if (same(q.v, ws)) send(ws, {t: 'boot', from: 'server', to: ws.id, code: r.code, n: q.n, ...askOf(q)}); }
  /* out of this game, on every page they have it open, and kept out until it closes */
  function boot(r, k, vn) {
    (r.ban || (r.ban = [])).push({i: k.i, a: k.a, p: k.p, d: k.d, boot: 1});
    if (r.ban.length > 200) r.ban.shift();
    for (const q of (r.slain || []).filter(q => q.k.key === k.key)) tellV(r, q, {op: 'drop'});
    r.slain = (r.slain || []).filter(q => q.k.key !== k.key);
    const S = [...r.socks].filter(c => same(k, c) || !k.a && c.id === k.i), code = r.code;
    const hosted = S.find(c => r.host === c);
    for (const c of S) { leave(c, code, true); goneNote(r, c, false); send(c, {t: 'kicked', from: 'server', to: c.id, code, why: 'boot', n: vn}); }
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
  return {level, first, seen: devSeen, madeBy, may, mayAcc, lists, asked, slew, answer, again, booted, night, isSemi};
}
