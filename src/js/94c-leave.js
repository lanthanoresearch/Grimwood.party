/* ===== Someone disconnects or leaves a night (owner message 101) =====
   "if a player disconnected for a minute it doesn't start an ai on them. And if they leave the game they physically die
   and drop with no blood or anything. Like their soul left. ... Just players freeze if they disconnect. Die if they leave."
   No AI ever plays a real person's character. Two things can happen to it, both decided by the host's page:
   - Disconnected (lost signal, a locked phone, a hidden or frozen page, a reload, a closed tab, a crash): it freezes.
     It stops where it is and holds the pose it had; it can be seen and hurt like anyone standing still; it stays like
     that until its player is back (theirs again, exactly as it is) or the night ends.
     e.away, and e.afk while the page's connection is still there (its first input, or its 'aw', brings it back).
   - Left on purpose (Leave game, or removed by the host): it dies on the spot. It goes limp and drops, with no blood,
     no sound of a blow, no killer and no credit to anyone; what it held falls beside it. e.left, e.how 'left'.
   How the two are told apart: only the Leave buttons send a plain 'bye' (and the server sends one for a removed player);
   every other way out of the game is a 'bye' with drop:1 (docs/PROTOCOL.md). A leave that could not be heard (no
   signal as Leave was tapped, or no host running at that moment) is said again until it is: see 'gone' below.
   Everywhere the person stays the PLAYER: their name, look, own profile, results and totals, never an AI's. */
const LV = {hb: 0, fr: 0, mid: '', seen: new Map(), us: '', stuck: 0, said: 0, keep: 0, walkOut: 0};
const LV_IDLE = 5;    // seconds without a word from a page before its person counts as disconnected (and freezes)
const LV_NEW = 30;    // ...for a page not heard from since it (re)joined: building the woods takes a while on a phone
const LV_LOST = .8;   // ...before whatever it held down last is let go (nobody walks on by themselves)
const LV_END = 90;    // the night waits this long for frozen people when nobody else can go on with it (lvEnd)
const LV_END0 = 300;  // ...and this long when nobody is there to wait

/* ---------- host: freeze, back, die ---------- */
/* the person freezes. afk: their page is still connected, and gives them back by playing (or saying it is there) */
function lvFreeze(e, afk) {
  if (!e || e.left) return;
  const was = e.away; e.away = true; e.afk = afk ? 1 : 0; e.ai = null;
  /* nothing they were holding down stays held */
  if (G.rin) delete G.rin[e.id];
  if (G.inp) delete G.inp[e.id];
  NSI.delete(e.id);
  if (was || e.state == 'dead') return;
  e.brb = null; e.aq = 0;   // walking up to a branch to break it off
  askDrop(e);               // nobody waits for an answer from someone who is not there (52-ask)
  if (e.mon) {
    e.charge = 0; e.qAtk = 0;
    /* its hands open: nobody is held by a monster that is not there (a kill already under way ends as it would) */
    if (e.anim && /^(grab|lift)$/.test(e.anim.n)) e.anim = null;
    if (e.state == 'hold') monRelease(e, G.ents.find(x => x.id == e.vic), 'drop');
  }
}
/* the person is their player's again, exactly as they are */
function lvBack(e) {
  if (!e) return;
  e.away = false; e.afk = 0; e.ai = null;
  e.lvFrom = G.t; e.lvLive = null;   // the silence count starts again (lvHost)
}
/* left for good: whatever is still theirs goes with them (their body stays, a place in the night comes free) */
function lvForget(e) {
  const d = G.setup && G.setup.ents.find(d => d.id == e.id);
  e.left = 1; e.own = null; e.away = false; e.afk = 0; e.ai = null;
  if (d) { d.left = 1; d.own = null; d.away = 0 }
}
/* the person dies where they are, as if the soul left: limp, no blood, no killer */
function lvDie(e) {
  if (!e || e.left) return;
  const dead = e.state == 'dead', gone = dead || e.kst || e.out;
  lvForget(e);
  if (G.rin) delete G.rin[e.id]; if (G.inp) delete G.inp[e.id]; NSI.delete(e.id);
  /* the night no longer knows them as someone who can come back to this body: rejoining follows the mode's rules for
     newcomers. ('-' + who keeps whose body it was, for their totals.) Dead already: they may still come back to watch */
  e.lk = lvKeys(e);   // whose body it was (lvResult)
  if (!gone && G.pids) for (const k of Object.keys(G.pids)) if (G.pids[k] == e.id && k[0] != '-') { delete G.pids[k]; G.pids['-' + k] = e.id }
  if (!gone) (e.mon ? lvDropMon : lvDropHum)(e);
  emit('left', {id: e.id, was: gone ? 1 : 0});
}
/* which way they sink: ahead, a little to either side, but never into a fire (people sit facing one) */
function lvLean(e) {
  const F = firesBy(e.pos, e.mon ? 5 : 3.2), way = u => e.yaw + (u - .5) * 2.2, room = a => F.reduce((m, f) => min(m, hypot(e.pos[0] + sin(a) * 1.1 - f[0], e.pos[2] + cos(a) * 1.1 - f[2])), 9);
  let a = way(random());
  if (F.length && room(a) < 1.5) for (let i = 0; i <= 24; i++) { const b = e.yaw + (i / 24 - .5) * TAU; if (room(b) > room(a) + .05) a = b }
  return a;
}
function lvLimp(e) {
  e.st = 0; e.deadT = 0; e.life = 0; e.deadAt = G.t; e.how = 'left'; e.killer = null; e.lastMon = null; e.lastHow = null;
  /* the least lean, forward or a little to a side, so the knees giving way ends lying down and not folded in a heap */
  const a = lvLean(e), k = e.mon ? 1.6 : .8;
  e.fallK = [sin(a) * k, 0, cos(a) * k]; e.anim = null; e.ground = true; e.frozen = 0;
}
function lvDropHum(e) {
  /* out of the creature's hands first: it is left holding nothing (no gasp, no shove) */
  const m = G.ents.find(x => x.mon && x.vic == e.id && (x.state == 'hold' || x.state == 'kill'));
  if (m) { setState(m, 'ok'); m.anim = null; m.vic = null; m.ht = 0; m.cd = .8 }
  e.by = null; e.use = e.act = null; e.useP = null; e.seat = null; e.brb = null; e.ask = null; e.asking = 0; e.wclb = null;
  /* what they held slips out of their hands and falls beside them */
  slotsLeave(e);/* and what was on their back and belt with it (39m) */
  e.crouch = false; e.prone = false; e.aim = false; e.state = 'dead'; e.wsw = 0; e.deadDir = 1;
  lvLimp(e); e.vel = e.vel.map(v => v * .4);
  emit('snd', {n: 'cloth', p: e.pos, v: .5});
}
function lvDropMon(m) {
  const v = m.vic != null && G.ents.find(x => x.id == m.vic);
  if (v && (m.state == 'hold' || m.state == 'kill')) { if (v.kst) { if (v.state != 'dead') killH(v, ['head', 'half', 'neck'][m.kv] || 'neck', -1) } else releaseVictim(m, v) }
  if (m.tool) dropItem(m, 'tool', [m.vel[0] * .5, 0, m.vel[2] * .5]);
  setState(m, 'dead'); m.deadDir = 1; m.vic = null; m.charge = 0; m.pow = 0; m.wsw = 0; m.roarT = 0;
  lvLimp(m); m.vel = [0, 0, 0];
}
const lvNight = () => !!(G.setup && !G.setup.solo && G.phase == 'play' && !G.winner && G.ents);

/* host: someone's connection is gone (the server's 'bye'). drop: they did not choose to */
function lvGone(e, drop, us) {
  if (e.own) e.ex = e.own;   // (94 bye: leaving before they were let in again)
  if (drop) { e.own = null; lvFreeze(e); toast(cleanName(e.name) + ' disconnected.' + us, us ? 5 : 3); modeTone('leave'); return }
  /* during the sunset nobody drops dead on the stage: they do as the night begins (lvHost) */
  if (G.phase != 'play') { e.own = null; e.leaving = 1; if (us) toast((cleanName(e.name) || 'The host') + ' left.' + us, 5); return }
  LV.us = us; lvDie(e); LV.us = '';
}

/* a leave (or a drop) said again, so none is ever missed (server.js 'gone, told twice').
   To the host: who has gone. Usually their 'bye' was heard and there is nothing left to do; not when it came while this
   page was reloading, or before it took the night over. */
Net.on.gone = m => {
  if (m.from != 'server') return;
  if (m.ok) { const L = lvLeftGet(); if (L && L.code == m.code && !m.wait) store.del('left'); return }   // the answer to our own (lvLeftSay)
  if (!LB.host || !G.host || m.code != LB.code || !G.setup || G.setup.solo || !G.ents || G.winner || G.phase != 'play' && G.phase != 'cut') return;
  const live = e => e && !e.left && !e.leaving && e !== G.me && !aiIsBot(e.id) ? e : null;
  const e = live(G.ents.find(e => !e.left && e.own == m.id)) || live(G.ents.find(e => !e.left && !e.own && e.ex == m.id)) || live(whoseBack({acc: m.acc, pid: m.pid, from: m.id}));
  /* (their person is played from another connection by now, or has already been let go of) */
  if (!e || e.own && e.own != m.id && LB.players.some(p => p.id == e.own) || m.drop && !e.own) return;
  LB.players = LB.players.filter(p => p.id != m.id); pushLobby();
  lvGone(e, !!m.drop, '');
};
/* On the page that left: Leave is remembered until the server has taken it down, so it is a leave even if the signal
   was gone as it was tapped (the server saw only a lost connection, and the person would stand frozen for good). */
const lvLeftGet = () => { const L = store.get('left', null); return L && L.code && Date.now() - L.at < 3 * 3600e3 ? L : null };
{ const t0 = toMenu; toMenu = function (lost) {
  const night = waiting || G.phase == 'cut' || G.phase == 'play' && !G.winner;
  if (!lost && NET_SERVER && LB.code && !LB.solo && night) store.set('left', {code: LB.code, at: Date.now()});
  return t0.apply(this, arguments);
} }
function lvLeftSay() {
  const L = lvLeftGet(); if (!L || Net.kind != 'online' || !ACCT.ready) return;
  /* back in that game since: this is the person they are now, not one they left */
  if (Net.room == L.code) { store.del('left'); return }
  if (Date.now() - (lvLeftSay.t || 0) < 4000) return;
  lvLeftSay.t = Date.now(); lvLeftSay.n = (lvLeftSay.c == L.at ? lvLeftSay.n : 0) + 1; lvLeftSay.c = L.at;
  if (lvLeftSay.n > 20) { store.del('left'); return }   // over a minute of 'ask again': they play it somewhere else
  Net.send('gone', {code: L.code, pid: myPid()});
}

/* host, every frame (and in the background, see 90-menu-ui): pages gone quiet, people with no page, our own page hidden */
function lvHost() {
  if (!G.host || !lvNight()) return;
  for (const e of G.ents) {
    if (e.leaving) { e.leaving = 0; lvDie(e); continue }
    if (e.left || !alive(e)) continue;
    if (!e.own) { if (!e.away && !aiIsBot(e.id)) lvFreeze(e); continue }   // (a host taking its night back after a reload)
    if (e.own == Net.id || e.afk) continue;
    if (e.lvFrom == null) e.lvFrom = G.t;
    const heard = max(e.iqT ?? -1e9, e.lvLive ?? -1e9);
    if (heard >= e.lvFrom) {
      const q = G.t - heard;
      if (q > LV_IDLE) lvFreeze(e, 1); else if (q > LV_LOST && G.rin && G.rin[e.id]) { delete G.rin[e.id]; delete G.inp[e.id] }
    } else {
      if (G.t - e.lvFrom > LV_LOST && G.rin && G.rin[e.id]) inDrop(e.id);   // (nothing heard yet: nobody holds anything)
      if (G.t - e.lvFrom > LV_NEW) lvFreeze(e, 1);
    }
  }
  const me = G.me;
  if (me && me.own == Net.id) {
    if (document.hidden) { if (!me.afk && alive(me)) lvFreeze(me, 1) }
    else if (me.afk) { lvBack(me); IN.yaw = me.look }
  }
}
{ const s0 = nsSend; nsSend = dt => { fenced('leavers', lvHost); return s0(dt) } }
/* host: an input from a page whose person was frozen: it is back (not the 'stand still' a page sends as it pauses, pz) */
{ const i0 = nsInput; nsInput = (e, m, I) => {
  if (G.host && e && e.own) { if (e.away && !m.pz) lvBack(e); e.lvLive = G.t }   // heard from (lvHost)
  return i0(e, m, I);
} }
/* host: a page saying where it stands: h hidden, p on its pause screen (it is there, standing still), b playing again */
Net.on.aw = m => {
  if (!LB.host || !lvNight()) return;
  const e = G.ents.find(e => e.own && e.own == m.from); if (!e) return;
  if (m.st == 'h') { if (!e.away && alive(e)) lvFreeze(e, 1) }
  else if (e.away) lvBack(e);
  e.lvLive = G.t;
};

/* ---------- host: the end of a night people left or dropped out of (40-sim simStep, before the mode's own rules) ----------
   No monster left because its player left: nothing hunts anyone any more, so the night ends for the hunters and says why
   (the open woods go on: their monster is an AI's). Frozen people count as alive, but a night nobody can go on with is not
   kept waiting for them for ever: every connected player is dead or out (or nobody is connected at all) and one of the
   sides is nothing but frozen people. Then everyone is told, and after a while it ends (somebody coming back stops the
   clock). True: the night was ended here. */
function lvEnd() {
  if (!G.setup || G.setup.solo || modeId() == 'roam') return false;
  /* the hunted: those alive, and those who have a life left (55e) */
  const re = livesOn(), all = hunters(), H = all.filter(h => !h.left && !h.out && inIt(h)), M = monsters(), Ml = M.filter(alive);
  if (M.length && !Ml.length && M.some(m => m.left) && !M.some(m => !m.left && monReturnOn(m))) { endGame('mleft'); return true }
  if (re && all.length && !H.length && !all.some(h => h.out)) { endGame(M.length ? 'monster' : 'lost'); return true }   // (somebody got out: the mode's own rules, 55 modeEnd)
  const on = e => !e.away, plays = [...H, ...Ml].some(e => e.own && on(e)), none = !H.some(on) && !H.some(alive);
  /* (a night without a monster goes on for as long as anyone at all, a bot too, can: the cold, the dawn or the way out ends it) */
  if (!H.length || (M.length ? !Ml.length || (plays || H.some(on) && Ml.some(on)) && !none : H.some(on))) { LV.stuck = 0; LV.said = 0; return false }
  if (!LV.stuck || LV.stuck > G.t) { LV.stuck = G.t; LV.said = 0; return false }
  const seen = G.ents.some(e => e.own && (e.own == Net.id ? !document.hidden : on(e))), q = G.t - LV.stuck, w = seen ? LV_END : LV_END0;
  if (q > 3 && !LV.said) { LV.said = 1; emit('lvw', {s: round(w - q)}) }
  if (q < w) return false;
  endGame(hunters().some(h => h.out) ? 'esc' : 'away'); return true;
}
/* everything that says whose person this is or was: the friend code, and the keys they join with */
function lvKeys(e) {
  const d = G.setup && G.setup.ents.find(d => d.id == e.id); if (!d || d.ai) return [];
  return [d.fc, ...(e.lk || []), ...Object.keys(G.pids || {}).filter(k => G.pids[k] == e.id).map(k => k.replace(/^-/, ''))].filter(Boolean);
}
/* the night's result (40-sim): one row a person. Someone who left and came back in is listed once, as who they were last,
   with what they did before added to it; the bodies they left behind get no row of their own. */
function lvResult(out) {
  const L = out.P.map(p => ({p, e: G.ents.find(e => e.id == p.id)})).filter(x => x.e).map(x => ({...x, K: lvKeys(x.e)}));
  for (const x of L) {
    if (!x.e.left || !x.K.length) continue;
    /* the person they were last: the one still theirs, else the last one they left */
    const S = L.filter(y => y.K.some(k => x.K.includes(k))), t = S.find(y => !y.e.left) || S.reduce((a, b) => (b.e.deadAt || 0) > (a.e.deadAt || 0) ? b : a);
    if (t === x) continue;
    for (const k of ['sd', 'sh', 'wl', 'dn', 'gd']) if (x.p[k]) t.p[k] = (t.p[k] || 0) + x.p[k];
    t.p.lvs = [...(x.p.lvs || []), {p0: x.p.p0, dp: x.p.dp, tr: lifeThin(x.p.tr || [], LIFE_PTS)}, ...(t.p.lvs || [])].slice(-LIFE_MAX);   // (the way they had gone before they left: one more of theirs on the map)
    out.P.splice(out.P.indexOf(x.p), 1);
  }
}
/* how many walked out of it: not someone who was standing in the woods, disconnected */
const lvOut = R => R.P.filter(p => p.ok && !p.aw).length;
/* the results' words for those two (92-cutscenes riseHead, riseLine) */
const lvWho = R => (R.M || []).filter(m => m.lv).map(m => cleanName(m.n) || kindName(m.sk ?? R.M.indexOf(m), resKinds(R)));
const lvHead = R => R.w == 'quiet' ? 'The night is over' : R.w == 'mleft' ? (R.M || []).length > 1 ? 'The monsters left' : 'The monster left' : R.w == 'away' ? 'Nobody came back' : R.w == 'monster' && R.P.length && R.P.every(p => p.how == 'left') ? 'Everyone left' : null;
function lvLine(R) {
  const s = lvOut(R), n = lvWho(R);
  if (R.w == 'mleft') return (n.length > 1 ? n.join(' and ') : n[0] || 'The monster') + ' left the game after ' + clk(R.t) + ', so the night ends here.' + (s ? ' ' + (s == 1 ? 'One person' : s + ' people') + ' walked out.' : '');
  if (R.w == 'quiet') return (R.M.some(m => m.ok) ? 'No humans were out here. The night lasted ' : 'No humans were out here, and no monster was left alive after ') + clk(R.t) + '.';
  if (R.w == 'away') return 'The players it was waiting for had lost their connection, so the night ended after ' + clk(R.t) + '.';
  return lvHead(R) ? 'There was nobody left in the woods after ' + clk(R.t) + '.' : null;
}

/* ---------- a player's page ---------- */
const lvMine = () => !LB.host && lvNight() && !!Net.room && !!G.me;
const lvSay = st => Net.send('aw', {st, to: LB.hostId || undefined});
/* the page goes out of sight: our person freezes at once (not a few seconds later). Never a 'bye': closing the tab,
   reloading or losing the page is not leaving */
function lvHide() { if (lvMine()) { lvSay('h'); LV.hb = 0 } }
document.addEventListener('visibilitychange', () => { if (document.hidden) lvHide(); else lvClient() });
addEventListener('pagehide', lvHide);
document.addEventListener('freeze', lvHide);
/* in sight: on the pause screen (or a sunset still playing here) we say we are here; playing while the host still has our
   person frozen, we ask for them (our inputs do too) */
function lvClient() {
  if (!lvMine() || document.hidden) return;
  const now = performance.now(), me = G.me;
  if (paused || waiting) { if (now - LV.hb > 1500) { LV.hb = now; lvSay('p') } return }
  /* (only while this page's frames run: one the browser has stopped drawing is not playing) */
  if (me.away && now - LV.hb > 500 && now - LV.fr < 1000) { LV.hb = now; lvSay('b') }
}
/* our person given back: we look where they were looking, so nothing turns under us */
{ const n0 = nsSendIn; nsSendIn = (dt, I) => {
  const me = G.me; LV.fr = performance.now();
  /* (once, and only the way they face: taking it over again every frame, height and all, walked the view up into the black
     sky and left it there, owner messages 200, 209) */
  if (I && me && (me.away || me.sub)) { if (!LV.took) { LV.took = 1; IN.yaw = I.yaw = me.look } lvClient() } else LV.took = 0;
  return n0(dt, I);
} }

/* ---------- every page ---------- */
/* it was the host who went: who hosts now, in the same line (one toast would hide the other; 94-play-flow mig) */
const lvNewHost = e => LB.newHost && e.own && e.own == LB.newHost.old && Date.now() - LB.newHost.at < 20e3 ? ' ' + LB.newHost.n + ' is hosting now.' : '';
{ const f0 = fxHook; fxHook = ev => {
  if (ev.type == 'left') {
    const e = G.ents.find(x => x.id == ev.id); if (!e) return;
    const us = LV.us || (G.host ? '' : lvNewHost(e));
    if (!G.host) lvForget(e);
    toast(cleanName(e.name) + ' left the game.' + us, us ? 5 : 3); modeTone('leave'); return;
  }
  if (ev.type == 'lvw') { say('Everyone still in it is disconnected. The night ends in ' + (ev.s > 120 ? round(ev.s / 60) + ' minutes' : ev.s + ' seconds') + ' unless they come back.', 7, 1); return }
  return f0(ev);
} }
/* everyone but the host: a dropped connection is said once (the host says it as it happens, lvGone) */
function lvWatch() {
  if (!G.setup || G.phase == 'menu') { LV.seen.clear(); return }
  if (LV.mid != G.setup.mid) { LV.mid = G.setup.mid; LV.seen.clear() }
  if (LB.host || G.setup.solo || G.phase != 'play' || G.winner) return;
  for (const e of G.ents) {
    const w = e.away ? e.afk ? 2 : 1 : 0, was = LV.seen.get(e.id); LV.seen.set(e.id, w);
    if (was == null || was == w || e === G.me || aiIsBot(e.id)) continue;
    if (w == 1) { const us = lvNewHost(e); toast(cleanName(e.name) + ' disconnected.' + us, us ? 5 : 3); modeTone('leave') }
  }
}
/* the way back into this night (the play screen's Back button) is remembered from the last minute played, however long
   the night has gone on */
function lvKeep() {
  if (!lvMine() || Date.now() - LV.keep < 30e3) return;
  LV.keep = Date.now(); store.set('match', {at: Date.now(), mid: G.setup.mid, code: G.setup.code});
}
/* the Friends panel, open during a night: its list of the people in this game follows what happens to them (someone drops,
   leaves, is removed or comes back; the one you are watching). Redrawn only when a line of it would read differently. */
const lvSig = () => { try { return inGamePeople().map(p => [p.sid, p.eid, p.name, lvTag(p), p.away, !!lvKick(p)]).join('|') + aiPeople().map(a => a.ai).join() } catch (e) { return '' } };
{ const d0 = frDraw; frDraw = function () { LV.sig = lvSig(); return d0.apply(this, arguments) } }
function lvList() { if (!$('fr').hidden && PROF.view == 'friends' && lvSig() != LV.sig) frDraw() }
setInterval(() => { lvClient(); lvWatch(); lvKeep(); lvLeftSay(); lvList() }, 500);

/* a frozen person is a still figure: once they have come to rest their body is not posed again (no breathing, no shifting
   about) until something moves them. Worked out on every page from what the host sends (85 logic asks before posing) */
function lvStill(e, dt) {
  const R = e.rig, calm = e.away && G.phase == 'play' && R && R.w && R.w.pel && !(R.mix > 0) &&
    (/^(ok|crawl|tree)$/.test(e.state) || e.state == 'down' && e.lie != null && !(e.gp > 0) && !(e.gf > 0)) &&
    !e.anim && !e.act && !e.use && !(e.fl > .03) && !(e.stum > .03) && !(e.bal > .03) && !(e.bmp > .03) && !(e.land > .03) && !(e.getup > 0) && !(e.roarT > 0) && !(e.stag > .05) &&
    hypot(e.vel[0], e.vel[1], e.vel[2]) < .06;
  const q = e.lvQ, p = e.pos;
  if (!calm || !q || q[3] != e.state || dist(q, p) > .004 || abs(wrapA(q[4] - e.yaw)) > .004) {
    e.lvQ = [p[0], p[1], p[2], e.state, e.yaw]; e.lvT = 0; return false;
  }
  return (e.lvT = (e.lvT || 0) + dt) > 1.4;
}
/* looking at someone frozen close by: who it is (why they do not answer stands at them: 52v atLines) */
function lvSee(me) {
  const f = dirOf(me.look); let b = null, bd = 6;
  for (const e of G.ents) {
    if (e === me || !e.away || !alive(e)) continue;
    const x = e.pos[0] - me.pos[0], z = e.pos[2] - me.pos[2], d = hypot(x, z);
    if (d < bd && (x * f[0] + z * f[2]) / (d || 1) > .9 && abs(e.pos[1] - me.pos[1]) < 3) { bd = d; b = e }
  }
  return b;
}

/* ---------- lists: the people of this night stay themselves ---------- */
/* the people in this game for the Friends panel (95-friends inGamePeople): those here (L, from the lobby list, with their
   connection id in sid), and in a night those who are disconnected or left too */
function lvPeople(L) {
  const S = G.setup;
  /* (on the results the night is over: those who left are on the results' own rows) */
  if (!S || S.solo || !['cut', 'play', 'over', 'rise'].includes(G.phase) || !Array.isArray(S.ents) || !G.ents) return L;
  const used = new Set(), ent = d => G.ents.find(e => e.id == d.id) || {};
  const mark = (p, e) => { p.eid = e.id; p.left = !!e.left; p.away = !!(e.away || e.left) };
  for (const p of L) {
    /* the one they play now: their connection's, else by friend code (never a body they left) */
    const F = S.ents.filter(d => !d.ai && !used.has(d.id)), d = F.find(d => d.own && d.own == p.sid) || F.find(d => p.fc && d.fc == p.fc && !ent(d).left);
    if (!d) continue;
    used.add(d.id); mark(p, ent(d));
  }
  for (const d of S.ents) {
    const e = ent(d);
    if (d.ai || used.has(d.id) || d.own == Net.id || G.me && G.me.id == d.id || !(e.away || e.left)) continue;
    if (e.left && L.some(p => p.fc && p.fc == d.fc) || d.fc && d.fc == ME.fc) continue;   // back in the night as a newcomer
    const p = {name: d.name, fc: /^[A-Z0-9]{6}$/.test(String(d.fc)) ? d.fc : undefined, ap: d.mon ? d.pap : d.ap, gone: true};
    mark(p, e); L.push(p);
  }
  return L;
}
/* the host, in a night: Remove, next to someone in 'In this game' (someone disconnected who is not coming back too:
   their place comes free). The question is 94b's; their person drops dead, as if they had left */
function lvKick(p) {
  if (!LB.host || LB.pub || !lvNight() || p.left || p.eid == null) return null;
  const e = G.ents.find(e => e.id == p.eid); if (!e || e.left || e.own == Net.id) return null;
  return kickBtn({id: e.own || e.ex || '', eid: e.id, name: p.name, pid: Object.keys(G.pids || {}).find(k => k[0] != '-' && G.pids[k] == e.id)}, 'Remove');
}
/* the line under a person's name in a list */
function lvTag(p) {
  const e = p.eid != null && G.ents ? G.ents.find(e => e.id == p.eid) : null;
  const watch = e && G.me && !alive(G.me) && G.phase == 'play' && CAMV.who == e.id ? 'Watching' : '';
  return [watch, p.left ? e && e.kicked ? 'Removed' : 'Left the game' : p.away ? 'Disconnected' : '', p.host ? 'Hosting' : ''].filter(Boolean).join(' · ');
}
/* the results: someone who is not here any more, as themselves (their friend code from the night's setup) */
function lvPast(id) {
  const d = G.setup && Array.isArray(G.setup.ents) && G.setup.ents.find(d => d.id == id);
  if (!d || d.ai || !/^[A-Z0-9]{6}$/.test(String(d.fc))) return null;
  return {fc: d.fc, name: d.name, ap: d.mon ? d.pap : d.ap};
}

/* ---------- the night's end: totals for those who are not here to count it themselves ----------
   The host's results count for their account (the server checks they had a person in this night and are not in the
   game now: someone back in it counts their own night, see 95-friends acctStat). */
function lvCred(R) {
  if (!G.host || !G.setup || G.setup.solo || !R || !G.pids || Net.kind != 'online') return;
  const L = [];
  for (const d of G.setup.ents) {
    const e = G.ents.find(e => e.id == d.id);
    if (d.ai || !e || e.own) continue;   // a bot, or someone here (their page counts it)
    const k = Object.keys(G.pids).find(k => G.pids[k] == d.id && /^-?a/.test(k)); if (!k) continue;
    const p = R.P.find(p => p.id == d.id), m = R.M.find(p => p.id == d.id), q = p || m; if (!q) continue;
    const mp = R.opt && R.opt.map;
    L.push({k: k.replace('-', ''), d: {n: 1, s: lived(p) && R.w != 'away' && R.M.length ? 1 : 0 /* (nothing to survive without a monster) */, k: m ? m.k || 0 : 0, m: m ? 1 : 0, t: +R.t || 0, w: q.wl || 0, x: p ? p.sh || 0 : 0, mp: mp != null ? +mp : 1, v: nightWin(R, d.id), mo: R.md && R.md.m || undefined, ...nightRole(R, d.id, G.setup.wake), id: G.setup.mid}});
  }
  L.push(...roleCred(R));   // (those who gave a monster back, 94f)
  if (L.length) Net.send('cred', {L});
}
