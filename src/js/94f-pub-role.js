/* ===== Person, monster, or either: the public game asks (owner message 295) =====
   "when you join the public game, make sure that if there's AI slots open, it goes, hey, would you like to be a player or
   a monster? And then it tries to get you whatever you want. And if not, then it just sets you wherever."
   - The question (#pRole) comes when the public game is tapped, before anything is asked of the server, so nothing is held
     while somebody thinks. The answer (LB.pw: h, m or e) goes along with every 'join' and is kept from game to game. Coming
     in by a friend, a link or a code there is no question and no wish (as an older page: a person).
   - The host gives it if it can. Monster: a monster an AI plays is taken over as it is, its body, life, wounds and place
     (roleTake). Person: lateJoin. Either: whichever side needs somebody. Each new game is cast from the wishes, and the
     monster goes round: whoever was it longest ago comes first (roleCast).
   - Nobody is dropped into the middle of something. A player's monster can have an AI standing in for them (e.sub): while
     their page still builds the woods, while it is out of sight, paused for long or has lost its connection. When they
     are there, the AI lets go, draws back, and hands it over as soon as nobody is within reach (roleTick).
   - Someone who leaves for good gives the monster back to the AI (roleLet); someone who only dropped out has it kept for
     them for a while (ROLE_KEEP), and then it may go to somebody else.
   All of this only in the public game; everywhere else a monster whose player is gone stands still, as before (94c-leave). */
const ROLE_NEAR = 18,   // metres: nobody is this close when a player gets the monster (a leap and a blow take over a second from there)
  ROLE_QUICK = 5,       // seconds: back this soon, they get it as it is
  ROLE_MAX = 22,        // seconds the AI tries to draw back; then it is somewhere else, far from everybody
  ROLE_KEEP = 90,       // seconds a monster is kept for somebody whose connection dropped
  ROLE_AWAY = 180,      // ...and for somebody whose page is there but out of sight
  ROLE_PAUSE = 30;      // seconds on the pause screen before the AI stands in
const PRL = {pw: '', fresh: 0, code: '', from: 'choose', lost: '', mid: '', sub: 0, had: '', at: 0};
const roleOK = w => w == 'h' || w == 'm' || w == 'e';
const pubNight = () => !!(G.setup && G.setup.pub && !G.setup.solo);

/* ---------- what goes along with the messages ---------- */
/* on 'join' and 'back'. ask: just answered, so it counts for more than who they were in this night before */
const roleSay = () => roleOK(LB.pw) ? {pw: LB.pw, ask: PRL.fresh ? 1 : undefined} : {};
/* the host's own entry in the list */
const roleOwn = () => ({pw: roleOK(LB.pw) ? LB.pw : undefined, mt: (LB.mt || {})[myPid()] || (LB.players.find(p => p.id == Net.id) || {}).mt});
/* somebody else's, from their message; mt: the number of the last public game they were the monster in */
const roleOf = (m, pid) => ({px: +m.px || 0 /* 39bb */, pw: roleOK(m.pw) ? m.pw : undefined, mt: (LB.mt || {})[pid] || (LB.players.find(p => p.id == m.from) || {}).mt});
const roleParty = () => roleOK(LB.pw) ? {pw: LB.pw, pub: 1} : {};
if (PARTY0 && PARTY0.pub && roleOK(PARTY0.pw)) { LB.pw = PARTY0.pw; PRL.code = PARTY0.code }
/* the wish belongs to the public game: any other way into a game drops it */
{ const j0 = joinCode; joinCode = (c, typed) => { if (String(c || '').toUpperCase() != PRL.code) roleDrop(); return j0(c, typed) } }
{ const h0 = hostGame; hostGame = function () { roleDrop(); return h0.apply(this, arguments) } }
{ const t0 = toMenu; toMenu = function () { roleDrop(); PRL.lost = ''; return t0.apply(this, arguments) } }
{ const l0 = lobbyLeave; lobbyLeave = () => { roleDrop(); return l0() } }
{ const o0 = Net.on.ok; Net.on.ok = m => { PRL.fresh = 0; return o0(m) } }
function roleDrop() { LB.pw = null; PRL.code = ''; PRL.fresh = 0 }

/* ---------- host: who may be what ---------- */
const roleNight = () => !!(LB.host && LB.pub && G.host && pubNight() && G.ents && G.phase == 'play' && !G.winner);
/* a monster somebody may take over: an AI's, or one whose player has been gone for too long. Dead: only where it comes back */
function roleOpen(e) {
  if (!e.mon || e.left || e.own == Net.id || !alive(e) && !monReturnOn()) return false;
  if (aiIsBot(e.id)) return !e.own;
  if (!e.sub) return false;
  return e.own ? G.t - max(e.lvLive ?? -1e9, e.subAt ?? G.t) > ROLE_AWAY : G.t - (e.subD ?? G.t) > ROLE_KEEP;
}
/* the places somebody real holds (also disconnected). There is always one more for a person while these are not all */
const roleReal = () => (G.ents || []).filter(e => !e.left && !aiIsBot(e.id) && !(e.mon && roleOpen(e)));
const roleFull = () => roleReal().length >= nightMax();
/* for the way in (who.pg): the monsters and the places for people that are free now */
function roleCfg() {
  if (!roleNight()) return {};
  const po = max(0, nightMax() - roleReal().length);
  return {mo: min(po, monsters().filter(roleOpen).length), po};
}
/* enough people for one more monster played by somebody? One from the first of them on, a second from four */
const roleEven = (ppl, mons) => ppl >= [1, 4][mons];
/* the next game's monsters: those who want to be it, whoever was it longest ago first; then those who do not mind, while
   that leaves enough people. The AI has the rest */
function roleCast(P, nm) {
  const me = P.find(p => p.id == Net.id); if (me) Object.assign(me, roleOwn());
  LB.mt = LB.mt || {}; for (const p of P) p.mt = LB.mt[p.pid] || p.mt;
  const turn = w => P.filter(p => p.pw == w).map(p => [+p.mt || 0, random(), p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[2]);
  const L = turn('m').slice(0, nm);
  for (const p of turn('e')) if (L.length < nm && roleEven(P.length - L.length - 1, L.length)) L.push(p);
  for (const p of L) p.mt = LB.mt[p.pid] = LB.pn || 0;
  return L;
}
/* (a page that does not know this kind of monster could not play it: 94-play-flow castNight, mk) */
const roleKnows = (p, e) => (mkKnows(p.mk) || 0) >= mtypeOf(e);
/* host: the monster this newcomer gets, or null (then they are a person) */
function rolePick(p) {
  if (!roleNight() || !roleOK(p.pw) || p.pw == 'h') return null;
  const F = monsters().filter(e => roleOpen(e) && roleKnows(p, e)); if (!F.length) return null;
  if (p.pw == 'e') { const on = G.ents.filter(e => e.own && !e.left && !e.away); if (!roleEven(on.filter(e => !e.mon).length, on.filter(e => e.mon).length)) return null }
  /* the one that has least on its hands */
  const near = m => hunters().reduce((d, h) => alive(h) && !h.out ? min(d, dist2(h.pos, m.pos)) : d, 1e3), at = m => !alive(m) ? -2 : m.state == 'kill' || m.state == 'hold' ? -1 : near(m);
  return F.sort((a, b) => at(b) - at(a))[0];
}
/* host: somebody who was in this night comes in again and has just said what they want to be. Not what they were: they let
   go of that, if they can have the other. Everyone else gets back who they were, as always */
function roleBack(e, m) {
  if (!e || !m.ask || e.own == m.from || e.own == Net.id || !roleNight()) return e;
  if (m.pw == 'm' && !e.mon && monsters().some(o => roleOpen(o) && roleKnows(m, o))) {
    if (!e.left && alive(e)) lvDie(e);
    for (const k of Object.keys(G.pids)) if (G.pids[k] == e.id && k[0] != '-') { delete G.pids[k]; G.pids['-' + k] = e.id }
    if (!e.left) lvForget(e);   // (dead: they do not come back as that one any more)
    return null;
  }
  if (m.pw == 'h' && e.mon) { roleLet(e); return null }
  return e;
}

/* ---------- host: a monster changes hands ---------- */
/* what its player did up to now counts for them (roleCred), and nothing they hold down any more */
function roleClear(e) {
  const ks = Object.keys(G.pids || {}).filter(k => G.pids[k] == e.id), a = ks.map(k => k.replace(/^-/, '')).find(k => k[0] == 'a');
  if (a && !aiIsBot(e.id) && G.md) (G.md.mk = G.md.mk || []).push({k: a, n: livesKills(e).length, w: round(e.wl || 0)});
  for (const k of ks) delete G.pids[k];
  if (G.md && G.md.kl) delete G.md.kl[e.id];
  e.ex = e.lk = null; e.away = false; e.afk = 0; e.left = 0; e.leaving = 0; e.charge = 0; e.qAtk = 0; e.sd = 0; e.sl = 0; e.wl = 0; e.tk = G.t; e.pzAt = null;
  inDrop(e.id);
}
/* somebody new plays it. The AI goes on until their page is ready and the moment is right (roleTick) */
function roleTake(p, e) {
  const d = G.setup.ents.find(d => d.id == e.id);
  roleClear(e);
  Object.assign(e, {own: p.id, name: p.name, sub: 1, subN: 1, subAt: G.t, subW: null, subF: null, subD: null, lvFrom: G.t, lvLive: null}); if (!e.ai) e.ai = mkMonAI(e.skin || 0, e);
  Object.assign(d, {own: p.id, ai: 0, name: p.name, fc: p.fc, pap: p.ap, left: 0, away: 0});
  G.pids[p.pid] = e.id; G.setup.humans = (G.setup.humans || 0) + 1; NSY.full = 1;
  p.mt = (LB.mt = LB.mt || {})[p.pid] = G.setup.pub.n;
  roleSend(e, d, {on: 1});
  store.set('match', {at: Date.now(), host: 1, setup: G.setup, pids: G.pids, full: fullState()});
  Net.send('ok', {to: p.id, late: 1});
  Net.send('resume', {to: p.id, setup: G.setup, full: fullState(), eid: e.id, late: 1});
  pushLobby(); toast(cleanName(p.name) + (monVeil() ? ' joined' : ' is ' + roleKind(e) + ' now.')); modeTone('join');
}
/* its player left for good: it is the AI's again, where it stands */
function roleLet(e) {
  const d = G.setup.ents.find(d => d.id == e.id), was = cleanName(e.name), us = LV.us;
  roleClear(e);
  Object.assign(e, {own: null, name: monCalled(e), sub: 0, subN: 0, subW: null, subF: null, subD: null, ai: mkMonAI(e.skin || 0, e)});
  Object.assign(d, {own: null, ai: 1, name: e.name, fc: undefined, pap: undefined, left: 0, away: 0}); NSY.full = 1;
  roleSend(e, d, {off: was}); pushLobby();
  toast(was + ' left the game.' + us, us ? 5 : 3); modeTone('leave');
}
const roleSend = (e, d, o) => Net.send('mp', {id: e.id, own: d.own || undefined, ai: d.ai ? 1 : 0, name: d.name, fc: d.fc, pap: d.pap, ...o});
/* an AI stands in for its player */
function roleSub(e) {
  if (!e.ai) e.ai = mkMonAI(e.skin || 0, e);
  e.away = false; e.afk = 0;
  if (!e.own) e.subD = e.subD ?? G.t; else e.subD = null;
  if (e.sub) return;
  Object.assign(e, {sub: 1, subN: 0, subAt: G.t, subW: null, subF: null, charge: 0, qAtk: 0, pzAt: null}); inDrop(e.id);
}
/* it is its player's: free hands, eyes on */
function roleGive(e) {
  e.sub = e.subN = 0; e.ai = null; e.subW = e.subF = e.subD = null; e.lvFrom = G.t; e.lvLive = G.t; e.charge = 0; e.qAtk = 0; e.aimD = null;
  if (monSightOn(e) && alive(e) && powerEyes(e)) e.pow = 1;
  inDrop(e.id);
}
/* a new body for the same monster (55-modes respawnM) stays whose it was */
function roleKeep(a, b) { for (const k of ['sub', 'subN', 'subAt', 'subW', 'subF', 'subD', 'tk', 'lvFrom', 'lvLive', 'ex', 'lk', 'pzAt', 'sd', 'sl', 'wl']) if (a[k] !== undefined) b[k] = a[k] }

/* may it be handed over now? Not while it holds or kills somebody, in the middle of a blow or a leap, or lying there; and
   with nobody in reach (w: how long they have waited) */
function roleCalm(e, w) {
  if (e.state != 'ok' && e.state != 'tree' || e.anim) return false;
  if (!e.ground && e.state != 'tree' && !e.wsw) return false;
  if (!e.subN && G.t - e.subAt < ROLE_QUICK + w) return true;   // (only away for a moment)
  const D = w > ROLE_MAX * .6 ? ROLE_NEAR * .6 : ROLE_NEAR;
  return !hunters().some(h => alive(h) && !h.out && dist2(h.pos, e.pos) < D);
}
/* the AI lets go and draws back, away from whoever is nearest */
function roleAway(e) {
  const A = e.ai;
  if (e.state == 'hold') monRelease(e, G.ents.find(x => x.id == e.vic), 'drop');
  if (e.state == 'tree') { setState(e, 'ok'); e.noLatch = 1.5 }
  A.rest = max(A.rest || 0, 20);
  if (A.mode == 'flee') return;
  const n = hunters().filter(h => alive(h) && !h.out).sort((a, b) => dist2(a.pos, e.pos) - dist2(b.pos, e.pos))[0];
  Object.assign(A, {mode: 'flee', mt: 0, pt: null, up: 0, cl0: null, still: 0, fa: n ? atan2(e.pos[0] - n.pos[0], e.pos[2] - n.pos[2]) : e.yaw});
}
/* it has just been put somewhere else, far from everybody: theirs at once (an AI Shrike would be up in the air again before the next look, and be moved for ever) */
function roleNow(id) { const n = G.ents.find(x => x.id == id); if (n && n.sub) roleGive(n) }
/* host, every frame */
function roleTick() {
  if (!roleNight()) return;
  for (const e of [...monsters()]) {
    if (e.left) continue;
    const mine = e.own == Net.id, here = mine && !document.hidden && !paused;
    if (!e.own) { if (!aiIsBot(e.id)) roleSub(e); else if (!e.ai) e.ai = mkMonAI(e.skin || 0, e) }
    if (mine) { if (!paused) e.pzAt = null; else { e.pzAt = e.pzAt ?? G.t; if (G.t - e.pzAt > ROLE_PAUSE) roleSub(e) } }
    if (!e.sub) continue;
    if (!e.ai) roleSub(e);   // (this page hosts only now)
    e.subAt = e.subAt ?? G.t;
    if (here) e.subW = G.t;
    if (!e.own || e.subW == null || G.t - e.subW > 1.5) { e.subF = null; continue }
    e.subF = e.subF ?? G.t; const w = G.t - e.subF;
    if (e.state == 'dead') { const re = monReturnOn() && monReturnWait(); if (!re) roleGive(e); else if (G.t - (e.deadAt ?? G.t) > min(re, 15)) { respawnM(e); roleNow(e.id) } continue }
    if (roleCalm(e, w)) roleGive(e);
    else if (w > ROLE_MAX && e.state != 'kill' && e.state != 'hold') { if (e.tool) dropItem(e, 'tool', [0, 0, 0]); respawnM(e, 1); roleNow(e.id) }
    else roleAway(e);
  }
}
{ const h0 = lvHost; lvHost = () => { h0(); fenced('monster players', roleTick) } }
/* what freezes, or drops dead, everywhere else (94c-leave) */
const roleAI = e => !!e && !!e.mon && !e.left && G.host && pubNight() && !G.winner;
{ const f0 = lvFreeze; lvFreeze = (e, afk) => { if (roleAI(e)) roleSub(e); else f0(e, afk) } }
{ const b0 = lvBack; lvBack = e => { if (e && e.sub && roleAI(e)) { e.away = false; e.afk = 0; e.subD = null; e.lvFrom = G.t } else b0(e) } }
{ const d0 = lvDie; lvDie = e => { if (roleAI(e)) roleLet(e); else d0(e) } }
/* an input from its player while the AI stands in: they are there (not the ones a page sends as it pauses, pz) */
{ const i0 = nsInput; nsInput = (e, m, I) => {
  if (G.host && e && e.mon && pubNight()) { if (!m.pz) e.pzAt = null; if (e.sub) { e.lvLive = G.t; if (!m.pz) e.subW = G.t; return } }
  return i0(e, m, I);
} }
/* on the pause screen for long: the AI stands in */
{ const a0 = Net.on.aw; Net.on.aw = m => {
  a0(m); if (!LB.host || !roleNight()) return;
  const e = G.ents.find(e => e.own && e.own == m.from); if (!e || !e.mon) return;
  if (m.st != 'p') { e.pzAt = null; return }
  e.pzAt = e.pzAt ?? G.t; if (G.t - e.pzAt > ROLE_PAUSE) roleSub(e);
} }
/* the night's end: those who played a monster and are not here any more (94c lvCred) */
function roleCred(R) {
  const by = {}; for (const x of G.md && G.md.mk || []) { const b = by[x.k] = by[x.k] || {n: 0, w: 0}; b.n += x.n; b.w += x.w }
  return Object.entries(by).map(([k, b]) => ({k, d: {n: 1, s: 0, k: b.n, m: 1, t: +R.t || 0, w: b.w, x: 0, mp: R.opt && R.opt.map != null ? +R.opt.map : 1, v: 0 /* (they left before the end) */, a: 0, l: 0, e: 0, mo: R.md && R.md.m || undefined, id: G.setup.mid}}));
}

/* ---------- every page: who plays it now ---------- */
Net.on.mp = m => {
  const id = +m.id; if (LB.host || !(id > 0)) return;
  const own = m.own ? String(m.own).slice(0, 40) : null, name = m.ai ? limitText(m.name, TITLE_MAX) : nOK(m.name), fc = /^[A-Z0-9]{6}$/.test(String(m.fc)) ? m.fc : undefined;
  const set = L => { const d = L && L.find(d => d.id == id && d.mon); if (d) Object.assign(d, {own, ai: m.ai ? 1 : 0, name, fc, pap: m.pap ? cleanAp(m.pap) : undefined, away: 0, left: 0}) };
  if (resumeIn.next) set(resumeIn.next.setup.ents);   // (the woods of this night are still to be built here)
  if (!G.setup || !G.ents || G.phase == 'menu') return;
  const e = G.ents.find(e => e.id == id && e.mon); if (!e) return;
  set(G.setup.ents); MW_SEEN.delete(id); e.own = own; e.name = name; e.away = false; e.afk = 0; e.left = 0;
  /* this page was gone for so long that somebody else has it by now */
  if (e === G.me && own != Net.id) { PRL.lost = LB.code; return }
  if (own == Net.id || G.phase != 'play') return;
  if (m.on) { toast(cleanName(name) + (monVeil() ? ' joined' : ' is ' + roleKind(e) + ' now.')); modeTone('join') }
  else if (m.off) { const us = lvNewHost(e); toast(cleanName(m.off) + ' left the game.' + us, us ? 5 : 3); modeTone('leave') }
};
/* into the public game again, as somebody new (who we were is somebody else's by now) */
function roleAgain(c) {
  PRL.lost = ''; store.del('match'); if (waiting) { waiting = 0; clearInterval(waitFor.t) }
  LB.code = ''; Net.room = null; PRL.code = c; menuScene(); openPlay(); joinCode(c); GOV.title = 'The public game'; goHead();
}
/* (the night's next snapshot may get here before the host's no: then we wait no more, but we are not in it) */
{ const n0 = Net.on.no; Net.on.no = m => {
  const c = m.code || Net.room;
  if (m.why == 'full' && m.from != 'server' && !LB.host && c && (waiting || G.phase == 'play') && (pubNight() || c == PRL.code) && G.phase != 'res') { roleAgain(c); return }
  n0(m);
} }

/* ---------- this page: in a few words, what we got ---------- */
const roleKind = m => lowA(monCalled(m));   // 'the monster', 'the second monster', 'the Pale One'
/* someone new mid-game (94-play-flow buildResume) */
function roleLate() {
  const me = G.me; if (!me) return '';
  if (me.mon) return 'You are ' + roleKind(me) + '.' + (me.sub ? ' You take over in a moment.' : '');
  if (LB.pw != 'm') return '';
  return (G.ents.some(e => e.mon && e.own) ? (monsters().length > 1 ? 'The monsters were taken.' : 'The monster was taken.') : 'No monster is free right now.') + ' You are a person.';
}
function roleUI() {
  if (G.phase == 'play') PRL.fresh = 0;   // (answered and in: from here on we are who we are)
  if (PRL.lost && !document.hidden) { if (LB.code == PRL.lost && G.phase == 'play' && !G.winner) roleAgain(PRL.lost); else PRL.lost = '' }
  const me = G.me; if (!me || G.phase != 'play' || G.winner || !pubNight()) { PRL.sub = 0; return }
  const mid = G.setup.mid;
  if (PRL.mid != mid) {
    PRL.mid = mid; PRL.sub = 0;
    /* a new game: wanted to be it, and it is somebody else's turn */
    if (!me.mon && LB.pw == 'm' && G.t < 20 && G.ents.some(e => e.mon && e.own)) toast((monsters().length > 1 ? 'Others are the monsters' : 'Somebody else is the monster') + ' this time. You are a person.', 4.5);
  }
  if (!me.mon) return;
  if (me.sub) { if (!paused && !waiting && alive(me) && (!PRL.sub || performance.now() - PRL.at > 3000)) { PRL.at = performance.now(); if (PRL.sub) say('You take over in a moment.', 3.4) } PRL.sub = 1 }
  else { if (PRL.sub && alive(me)) { G.acc = {}; say(PRL.had == mid ? monCalled(me) + ' is yours again.' : 'You are ' + roleKind(me) + ' now.', 3) } PRL.sub = 0; PRL.had = mid }
}
setInterval(roleUI, 250);

/* ---------- the question ---------- */
const ROLE_ASK = [['h', 'Person', 'Play with the others.'], ['m', 'Monster', 'Hunt the others.'], ['e', 'Either', 'Wherever you are needed.']];
/* the same woods as on the Play page (94g PLAY_ART) */
const roleArt = () => {
  const back = m => `${LAND_SKY(m, 13, 6)}<path class="l1" d="${artFirs(48, artRow(16, -2, 122, 16, 28, 2))}M0 46h120v20H0z"/><path class="l2" d="M0 54q60-5 120 0v12H0z"/>`, near = `<path class="l3" d="${artFirs(68, [[4, 52], [17, 40], [104, 42], [117, 54]])}"/>`;
  const men = (...a) => `<g fill="#e9e0c6" opacity=".92">${a.map(q => artMan(...q, '')).join('')}</g>`, mon = (x, y, s) => `<g fill="#050706" stroke="none">${artMon(x, y, s)}</g>`;
  return {h: back(76) + near + artFire(60, 60, .95) + men([42, 63, 1.35], [79, 63, 1.35]), m: back(60) + mon(38, 14, 2) + near, e: back(60) + near + men([40, 63, 1.35]) + mon(52, 24, 1.55)};
};
function roleBuild() {
  const w = $('pRole').querySelector('.choices'); if (w.childElementCount) return;
  const A = roleArt(); for (const [k, n, t] of ROLE_ASK) { const b = el('button', 'choice'); b.type = 'button'; b.dataset.v = k; b.innerHTML = '<i class="cpic" aria-hidden="true">' + artSvg(A[k], 120, 66, 'land').replace('<svg', '<svg preserveAspectRatio="xMidYMax slice"') + '</i>'; b.append(el('b', null, n), el('span', null, t)); b.onclick = () => roleSet(k); b.onpointermove = e => { if (e.pointerType == 'mouse' && (e.movementX || e.movementY) && document.activeElement != b) b.focus({preventScroll: true}) }/* (one card lit, not two) */; w.append(b) }
}
/* does the answer matter? With a server (or another window) and a monster in this game or the next. (Every public game
   has one: the first in may be it, and whoever comes later may take it over now or be it in the next) */
const roleMatters = () => (Net.kind == 'online' || Net.kind == 'tabs') && (() => { const P = pubNow(); return pubGame(P.n).mon > 0 || pubGame(pubNextN(P)).mon > 0 })();
function roleAsk(ev) {
  if (!roleMatters()) { roleGo(); return }
  audioInit(); if ($('play').hidden) openPlay();
  roleBuild(); PRL.from = pView == 'open' ? 'open' : 'choose'; playView('role');
  /* the answer of last time is ready; after a click with the mouse, the card it is on now, so that only one is lit */
  const last = store.get('pubwish', 'h'), at = ev && ev.detail && document.elementFromPoint(ev.clientX, ev.clientY), b = at && at.closest('#pRole .choice') || $('pRole').querySelector(`[data-v="${roleOK(last) ? last : 'h'}"]`);
  if (DEV != 'touch') b.focus({preventScroll: true}); else if (document.activeElement) document.activeElement.blur();
}
/* no monster an AI plays right now: said on its button. It can still be chosen, for the next game */
function roleNote() {
  const P = pubNow(), no = P.ppl && !P.shut && P.mo === 0, s = $('pRole').querySelector('[data-v="m"] span'), t = no ? 'Taken right now. Maybe next game.' : ROLE_ASK[1][2], g = pubTxt(pubGame(P.n));
  if (s.textContent != t) s.textContent = t; if ($('roG').textContent != g) $('roG').textContent = g;
}
function roleSet(v) { PRL.pw = v; PRL.fresh = 1; store.set('pubwish', v); roleGo() }
function roleGo() { const f = PRL.from; PB.again = 0; pubFind(); if (pView == 'go') GOV.from = f }
$('cPub').onclick = PBL.onclick = e => { PRL.pw = ''; roleAsk(e) };
/* the server's word where to go: the wish goes there with us */
{ const p0 = Net.on.pub; Net.on.pub = m => {
  if (m.from == 'server' && m.code && G.phase == 'menu' && !LB.code) { PRL.code = String(m.code); LB.pw = PRL.pw || LB.pw }
  p0(m);
} }
{ const u0 = pubUI; pubUI = () => { u0(); if (pView == 'role' && !$('play').hidden) roleNote() } }
{ const b0 = $('bPB').onclick; $('bPB').onclick = () => { if (pView == 'role') roleQuit(); else b0() } }
function roleQuit() { playView(PRL.from); const b = PRL.from == 'open' ? PBL : $('cPub'); if (DEV != 'touch' && !b.disabled) b.focus({preventScroll: true}) }
$('bRoB').onclick = roleQuit;
