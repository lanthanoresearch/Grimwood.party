/* ===== Fires you make yourself (owner message 259) =====
   "Make sure that you can create fires. One of the things you can start with on your belt is a fire kit. With that, you can use a
   branch that you collect and the fire kit and make a fire ... to be warm around, or if you just want to distract the monster."
   - The fire kit is a tin on the belt (e.pk.fkit: how many fires are left in it), chosen on the character screen or found in
     houses, huts and camps. It is the player's to use, and only when they choose: never spent by a prompt or by walking past a
     fire. Take it off the belt (Belt, 39m-slots) and hold Use with a stick in the other hand (e.wt).
   - The work: down on one's knees, the stick is broken in half on the spot, the halves are laid and the flint is struck on the
     steel until the grass catches, and it burns. The stick and one fire of the kit are gone, and the tin goes back on the belt.
     A sticking torch in the hand, with a branch, still makes a fire too. One branch burns three minutes; every further one adds
     two, up to eight.
   - Burnt down it glows for a minute and a half: a branch alone brings it back. Then it is a black spot, and a new fire can be
     made there.
   - It does all a campfire does: light, warmth, torches lit at it, wounds healing faster. Whoever stands in it burns (54e).
   - The creature sees a new fire from afar and comes to look at it: at the fire, for it cannot know who made it. Nobody there: it
     looks round, may stamp it out, and does not fall for the same one twice.
   The host decides. A fire is a few numbers (mfPack): where, since when, until when it burns and glows. Every page works out the
   rest by the clock of the night. */
const MKF = {kit: 3, kitMax: 6, t: 5.5, tTorch: 3, burn: 180, add: 120, max: 480, glow: 90, cap: 12, R: 32, see: 170, warm: 7};
/* when the flint is struck on the steel in the making of a fire, as a share of the whole work (mfWork, 11-rig, mfDraw) */
const MF_HIT = [.46, .513, .566, .619, .672, .725, .778, .831];
const MFS = {su: null, L: [], n: 0};
const mfAll = () => { if (MFS.su !== G.setup) { MFS.su = G.setup; MFS.L = []; MFS.kits = 0 } return MFS.L };
/* 2 it burns, 1 it glows, 0 it is out. (lk: a night from the history, where no clock runs) */
const mfState = (f, t = G.t) => f.lk ?? (t < f.end ? 2 : t < f.out ? 1 : 0);
/* how big it burns, 0..1: catching, by the wood left on it, and small at the end */
function mfSize(f, t = G.t) {
  if (f.lk != null) return f.lk == 2 ? f.sz || .7 : 0;
  const left = f.end - t; return left <= 0 ? 0 : (.3 + .7 * smooth(0, 4, t - f.t0)) * lerp(.62, 1, smooth(40, 380, left)) * (.45 + .55 * smooth(0, 25, left));
}
/* the nearest one that burns within R of p (what is only glowing warms from much nearer) */
function madeFires(p, R) {
  let b = null, bd = R; for (const f of mfAll()) { const s = mfState(f); if (!s || abs(f.p[1] - p[1]) > 3) continue; const d = dist2(f.p, p) * (s == 2 ? 1 : 2.2); if (d < bd) { bd = d; b = f } }
  return b;
}
/* the places of those that burn, for whoever keeps a list of what is warm (fire or embers: madeFires) */
const madeFirePts = () => mfAll().filter(f => mfState(f) == 2).map(f => add(f.p, [0, .35, 0]));

/* ---------- the kit ---------- */
const kitN = e => e.pk && !e.mon ? e.pk.fkit | 0 : 0;
const kitFull = e => kitN(e) > MKF.kitMax - MKF.kit;
/* (what does not fit stays in the tin where it lies) */
function kitTakes(e, it) {
  const n = it.n || MKF.kit, t = min(n, MKF.kitMax - kitN(e)); e.pk.fkit = kitN(e) + t;
  if (n > t) { it.n = n - t; G.items.push(it); G.dirty.set(it.id, it) } return true;
}
const hasStick = e => !!e.tool && e.tool.k == 'stick' && !e.fh;
/* the fire kit in the hand, and the stick it is used with (the stick waits in e.wt while the kit is out) */
const kitHeld = e => !!(e.tool && e.tool.k == 'fkit' && !e.fh);
const stickFor = e => e.wt && e.wt.k == 'stick' ? e.wt : null;
const torchLit = e => !!e.lt && e.lt.k == 'torch' && e.lt.lit && e.lt.fuel > 8;

/* ---------- where, and why not ---------- */
/* before you and a little to the right, as the decoy goes (39i): your own back is never in front of it */
function mfSpot(e) { const a = (e.look ?? e.yaw) - .4, x = e.pos[0] + sin(a) * .95, z = e.pos[2] + cos(a) * .95; return [x, surf(x, z, e.pos[1] + .6), z] }
/* '' where a fire can be made, else why not, in two words */
function mfNo(e, p) {
  const w = wQ(p[0], p[2]); if (w && w.L > p[1] - .04 || waterAt(p[0], p[2]) != null) return 'Too wet';
  surf(p[0], p[2], e.pos[1] + .6); const k = surf.kind; if (k == 'water') return 'Too wet'; if (k == 'wood' || k == 'plank') return 'Not on wood'; if (k != 'earth' && k != 'rock') return 'Not here';
  let lo = p[1], hi = p[1]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, y = surf(p[0] + sin(a) * .36, p[2] + cos(a) * .36, p[1] + .5); lo = min(lo, y); hi = max(hi, y) }
  if (hi - lo > .4 || abs(p[1] - e.pos[1]) > .9) return 'Too steep';
  const s = structAt(p[0], p[2]); if (s && s.t == 'camp' && wxUnder(p)) return 'Not in a tent';
  if (madeFires(p, 2) || firesBy(p, 2).length) return 'Too close to a fire';
  const q = [p[0], p[1] + .1, p[2]]; collide(q, .34); if (hypot(q[0] - p[0], q[2] - p[2]) > .03) return 'No room';
  const o = add(e.pos, [0, .8, 0]), v = sub(add(p, [0, .25, 0]), o), l = len(v), r = solidRay(o, mul(v, 1 / l), l); if (r != null && r < l - .1) return 'No room';
  if (G.ents.some(o => o !== e && !o.out && dist2(o.pos, p) < (o.mon ? 1 : .6) && abs(o.pos[1] - p[1]) < 1.5)) return 'No room';
  return '';
}
/* the kit is used from the hand, with a stick waiting in the other; a burning torch and a branch in the hand do it too */
const mfCould = e => !e.mon && e.state == 'ok' && !e.prone && e.ground && !e.seat && !e.carry && arms(e) > 0 && !(e.ai && !e.human && !e.ai.mfg) &&
  (kitHeld(e) ? !!stickFor(e) : hasStick(e) && torchLit(e));
/* what falls on it: nothing under a roof */
const mfRain = p => wxUnder(add(p, [0, .3, 0])) ? 0 : wxAt().r;
/* what Use would do about a fire now (40-sim interact): a branch on one that burns or glows, or a new one */
function mfFor(e) {
  if (e.mon || e.state != 'ok' || !arms(e) || e.ai && !e.human && !e.ai.mfg) return null;
  const u = e.use, on = u && u.k == 'mkfire' && u.sp, kit = kitHeld(e);
  /* a branch in the hand goes on a fire that burns or glows: no kit is needed for that */
  if (!kit && hasStick(e) && !on) {
    let b = null, bd = 1.9; for (const f of mfAll()) { const s = mfState(f), d = dist2(f.p, e.pos); if (s && d < bd && abs(f.p[1] - e.pos[1]) < 1.5 && lookFlat(e, f.p) < 1.1) { bd = d; b = f } }
    if (b) return mfState(b) == 2 && b.end - G.t > MKF.max - 30 ? null : {a: 'feed', b: {id: b.u}, f: b, t: .9, s: mfState(b) == 2 ? 'Hold to add the branch' : 'Hold to light it again', p: add(b.p, [0, .3, 0])};
  }
  if (!mfCould(e) || !on && hypot(e.vel[0], e.vel[2]) > 2.6) return null;
  const g = on ? u.sp : mfSnap(mfSpot(e)); if (on ? dist2(g, e.pos) > 1.7 || (u.nt = (u.nt || 0) + 1) % 10 == 0 && mfNo(e, g) : mfNo(e, g)) return null;
  const tr = kit ? 0 : 1;
  return {a: 'mkfire', b: {id: 'n'}, g, tr, t: on ? u.len : (tr ? MKF.tTorch : MKF.t) * (1 + .9 * mfRain(g)), s: tr ? 'Hold to make a fire' : 'Hold to break the stick and make a fire', p: add(g, [0, .1, 0])};
}
/* the kit in the hand and a stick, at a cold campfire (40-sim interact): the same work at the edge of its ring lights that one */
function mfCamp(e) {
  if (!kitHeld(e) || !mfCould(e)) return null;
  const r = structNear(e.pos[0], e.pos[2], 9); if (!campCold(r)) return null;
  const c = fireP(r), u = e.use, on = u && u.k == 'mkfire' && u.sp, d = dist2(c, e.pos); if (d > 2.5 || abs(c[1] - e.pos[1]) > 2 || !on && hypot(e.vel[0], e.vel[2]) > 2.6) return null;
  const q = min(1, .95 / max(d, .01)), x = lerp(e.pos[0], c[0], q), z = lerp(e.pos[2], c[2], q), g = on ? u.sp : [x, surf(x, z, e.pos[1] + .6), z];
  return {a: 'mkfire', b: {id: 'n'}, camp: r, g, tr: 0, t: on ? u.len : MKF.t * (1 + .9 * mfRain(g)), s: 'Hold to light the campfire', p: add(g, [0, .1, 0])};
}
const lookFlat = (e, p) => { const d = hypot(p[0] - e.pos[0], p[2] - e.pos[2]); return d < .4 ? 0 : abs(wrapA(atan2(p[0] - e.pos[0], p[2] - e.pos[2]) - (e.look ?? e.yaw))) };
/* on an old black spot, exactly there */
function mfSnap(p) { for (const f of mfAll()) if (!mfState(f) && dist2(f.p, p) < .9 && abs(f.p[1] - p[1]) < .6) return [...f.p]; return p }
/* before the things that are always there (a shotgun on the back, a fence); of a stone, a branch or a seat and this, the one looked
   at. o: where the other one is */
const mfOver = (e, x, o) => !!x && (e.use && e.use.k == x.a || !o || lookOff(e, x.p) <= lookOff(e, o) + .05);
/* pressed with the kit in hand and nothing to burn, or a torch and a stick, and nothing happens: say why (only to them) */
function mfWhy(e) {
  if (e.ai || e.use || e.usedE || e.act || e.state != 'ok' || e.mon) return;
  if (kitHeld(e) && !stickFor(e)) { e.usedE = 1; emit('mfno', {id: e.id, w: 'You need a stick'}); return }
  if (!mfCould(e)) return;
  const w = mfNo(e, mfSnap(mfSpot(e))); if (w) { e.usedE = 1; emit('mfno', {id: e.id, w}) }
}

/* ---------- the work (40-sim useStep) ---------- */
function mfBegin(e, x) { e.use.sp = [...x.g]; e.use.b = x.tr; emit('snd', {n: x.tr ? 'twig' : 'cloth', p: x.g, v: .5}) }
function mfWork(e, x, du) {
  const u = e.use, k0 = (u.t - du) / u.len, k = u.t / u.len, at = q => k0 < q && k >= q;
  if (x.tr) {
    /* a lit torch and a stick: the wood stands together, then the flame takes */
    if (at(.12) || at(.24) || at(.36)) emit('snd', {n: 'twig', p: x.g, v: .35});
  } else {
    /* the kit: the stick is set, snapped in half, its pieces laid, and the flint struck on the steel */
    if (at(.06)) emit('snd', {n: 'twig', p: x.g, v: .3});
    if (at(.17)) emit('snd', {n: 'snap', p: x.g, v: .75});
    for (const q of [.25, .315, .38]) if (at(q)) emit('snd', {n: 'twig', p: x.g, v: .35});
    for (const q of MF_HIT) if (at(q)) emit('snd', {n: 'click', p: x.g, v: .85});
  }
  if (at(.88)) emit('snd', {n: 'ignite', p: x.g, v: .35});
}
/* heavy rain in the open: it may not catch. Nothing is lost but the time */
function mfCatch(e, x) {
  const r = mfRain(x.g); if (r < .55 || random() > smooth(.5, 1, r) * .6) return true;
  emit('snd', {n: 'hiss', p: x.g, v: .8}); emit('mfno', {id: e.id, w: 'Too wet. Try again'}); return false;
}
function mfMake(e, x) {
  if (x.tr) { if (!hasStick(e) || !torchLit(e)) return; e.tool = null }
  else { if (!kitHeld(e) || !stickFor(e)) return; e.pk.fkit = max(0, kitN(e) - 1); e.wt = null; e.tool = null }   // (the tin goes back on the belt, the stick is gone)
  refreshHold(e); settle(e); if (x.camp) kindle(e, {r: x.camp, p: fireP(x.camp), kit: 1}); else mfLight(x.g, e.id);
}
function mfLight(p, by) {
  const L = mfAll(), old = L.find(f => !mfState(f) && dist2(f.p, p) < .9);
  if (old) mfDrop(old);
  while (L.length >= MKF.cap) mfDrop([...L].sort((a, b) => mfState(a) - mfState(b) || a.t0 - b.t0)[0]);
  const f = {u: G.nid++, p: v3r(p), y: r2(random() * TAU), t0: G.t, end: G.t + MKF.burn, out: G.t + MKF.burn + MKF.glow, n: 1, by};
  L.push(f); mfTell(f, 'new'); emit('snd', {n: 'ignite', p: f.p}); noiseMade(f.p, 14, 'fire'); return f;
}
function mfFeed(e, x) {
  const f = x.f, s = mfState(f); if (!s || !hasStick(e)) return;
  e.tool = null; refreshHold(e); const t = max(G.t, f.end); if (s < 2) f.t0 = G.t - 1;
  f.end = min(G.t + MKF.max, t + (s < 2 ? MKF.burn * .8 : MKF.add)); f.out = f.end + MKF.glow; f.n = min(8, f.n + 1); mfTell(f, 'feed'); emit('snd', {n: s < 2 ? 'ignite' : 'twig', p: f.p});
}
function mfDrop(f) { const L = mfAll(), i = L.indexOf(f); if (i >= 0) L.splice(i, 1); emit('mfire', {k: 'del', f: [f.u]}) }
const mfRow = f => [f.u, f.p, f.y, r2(f.t0), r2(f.end), r2(f.out), f.n];
function mfTell(f, k) { f.told = f.end; emit('mfire', {k, f: mfRow(f)}) }

/* ---------- every step of the host ---------- */
function mfStep(dt) {
  const L = mfAll(); if (!MFS.kits) { MFS.kits = 1; if (G.host && G.t < 2) { mfKits(); wkLay(); rareLay() } }
  if (!L.length) return;
  for (const f of L) {
    if (mfState(f) != 2) continue;
    const r = mfRain(f.p); if (r > .05) { const c = dt * 1.4 * r; f.end -= c; f.out -= c; if (abs((f.told ?? f.end) - f.end) > 8 || f.end <= G.t) mfTell(f, 'upd') }
  }
}
/* ---------- found: in houses, huts, barns and camps ----------
   Laid out by the host when the night begins, and told to everybody as things (G.dirty): so everything else lies exactly where it
   always lay, and a page from before the fires learns of them as something it knows (54c flareOut). By the amount of lights. */
const KIT_ID = 330000, KIT_AMT = [0, .07, .22, .45, .8];
function mfKits() {
  const o = G.setup && G.setup.opt || {}; if ((o.items || {}).fkit === false || G.items.some(i => i.id > KIT_ID && i.id < KIT_ID + 1e3)) return;
  const lv = amtOn(o) ? amtLv(o, 'nl') : 2; let id = KIT_ID;
  REGL.forEach((r, n) => {
    if (!r.S || !['house', 'cabin', 'barn', 'camp', 'wreck'].includes(r.t) || rimDist(r.x, r.z) > -40 || hsh(n, 3, 911) > KIT_AMT[lv] * (r.t == 'camp' || r.t == 'cabin' ? 1.3 : 1)) return;
    const P = {W: (u, w) => toW(r, u, w), yaw: r.yaw, y: r.h, gu: 0, gw: 0}, S = LSC[r.t].filter(s => s[3] == 1 && typeof s[2] == 'number' && s[2] > .02).map((s, j) => [hsh(n, j, 912), s]).sort((a, b) => a[0] - b[0]);
    for (const [, s] of S) {
      const q = lootSet(P, s, 'fkit', 0, n * 31 + 7); if (!q || G.items.some(i => abs(i.p[1] - q.p[1]) < .4 && hypot(i.p[0] - q.p[0], i.p[2] - q.p[2]) < .34)) continue;
      const it = {id: ++id, k: 'fkit', ...q}; G.items.push(it); G.dirty.set(it.id, it); break;
    }
  });
}

/* ---------- the wire ---------- */
const mfPack = () => mfAll().map(mfRow);
function mfPut(a) {
  if (!Array.isArray(a) || !Array.isArray(a[1]) || a[1].length != 3 || !a[1].every(Number.isFinite)) return null;
  const L = mfAll(); let f = L.find(q => q.u == a[0]); if (!f) { f = {u: a[0]}; L.push(f); while (L.length > MKF.cap + 4) L.shift() }
  return Object.assign(f, {p: a[1], y: +a[2] || 0, t0: +a[3] || 0, end: +a[4] || 0, out: +a[5] || 0, n: clamp(a[6] | 0, 1, 8)});
}
function mfUnpack(L) { mfAll().length = 0; MFS.kits = 1; if (Array.isArray(L)) for (const a of L.slice(0, MKF.cap)) mfPut(a) }
/* a night that is over (92c): how each of them was at the end */
const mfKeep = () => mfAll().map(f => [v2(f.p), f.y, mfState(f), r2(mfSize(f)), f.n]);
function mfKept(L) { mfAll().length = 0; MFS.kits = 1; if (Array.isArray(L)) L.slice(0, MKF.cap).forEach((a, i) => { const f = Array.isArray(a) && mfPut([-1 - i, a[0], a[1], 0, 0, 0, a[4]]); if (f) { f.lk = clamp(a[2] | 0, 0, 2); f.sz = clamp(+a[3] || 0) } }) }
function mfFx(e) {
  if (e.type == 'mfno') { if (G.me && G.me.id == e.id) say(e.w, 1.8); return }
  const u = Array.isArray(e.f) ? e.f[0] : null, L = mfAll();
  if (e.k == 'del') { const i = L.findIndex(f => f.u == u); if (i >= 0 && !G.host) L.splice(i, 1); return }
  if (!G.host) mfPut(e.f); const f = L.find(f => f.u == u); if (!f || e.k == 'upd') return;
  const N = {new: 26, feed: 22, st: 44}[e.k] || 0;
  for (let i = 0; i < N; i++) { const a = random() * TAU, v = e.k == 'st' ? 2.4 : .7; part({p: add(f.p, [sin(a) * .15, .15 + random() * .25, cos(a) * .15]), v: [sin(a) * v * random(), .8 + random() * 2, cos(a) * v * random()], g: 1.2, life: .5 + random() * .9, s: .006 + random() * .008, t: 2, c: [8, 2.8, .6, 1]}) }
  if (e.k == 'st') for (let i = 0; i < 8; i++) part({p: add(f.p, [random() * .5 - .25, .15, random() * .5 - .25]), v: [random() - .5, .5 + random() * .5, random() - .5], life: 2, s: .3, gr: .5, t: 3, c: [.05, .048, .045, .45]});
}

/* ---------- the creature ----------
   A light that was not there before. It sees it when nothing stands between, from further the darker and clearer the night is, and
   goes to look at the FIRE. On higher difficulties it is less easily fooled. (wildCurio, 53d, takes it there and has it look round.) */
const mfSee = f => MKF.see * lerp(.6, 1, mfSize(f)) * wxSee() * lerp(1, .72, clamp(senseMoon(f.p)));
function mfLure(m, A) {
  const T = G.t; if (A.mfT > T || m.state != 'ok') return; A.mfT = T + .8 + r01() * .4;
  const W = wildMind(A), K = A.mfk || (A.mfk = new Map());
  /* it has been there, or thought better of it: that one is only a fire from now on */
  if (A.mfw && !(W.go && W.go.g === A.mfw.g)) { const f = mfAll().find(f => f.u == A.mfw.u); K.set(A.mfw.u, 1); if (f && mfState(f) == 2 && dist2(f.p, m.pos) < 8 && r01() < .4) A.mfs = {u: f.u, t: T + 7}; A.mfw = null }
  if (W.go) return;
  let b = null, bd = 1e9; for (const f of mfAll()) { if (mfState(f) != 2 || K.get(f.u) === 1 || K.get(f.u) > T) continue; const d = dist2(f.p, m.pos); if (d < bd && d < mfSee(f)) { bd = d; b = f } }
  if (!b) return; const eye = add(m.pos, [0, m.crouch ? 2 : 2.8, 0]);
  if (!los(eye, add(b.p, [0, .7, 0])) && !los(eye, add(b.p, [0, 2.2, 0]))) return;
  if (bd < 6) { K.set(b.u, 1); return }   // it stands beside it already
  if (r01() > [.95, .85, .7, .5][hardOf(m)]) { K.set(b.u, T + 45); return }
  const v = norm([m.pos[0] - b.p[0], 0, m.pos[2] - b.p[2]]), g = 'mfire' + b.u; W.known.delete(g);
  W.go = {g, p: madd(b.p, v, 3), t0: T, until: T + 22 + bd / 3.5, fr: 0}; A.mfw = {g, u: b.u};
}
/* nobody there: now and then it stamps the thing out. true: it is busy with that */
function mfStampAI(m, A, I, face) {
  const s = A.mfs; if (!s) return false; const f = mfAll().find(f => f.u == s.u); if (!f || mfState(f) != 2 || G.t > s.t || m.state != 'ok') { A.mfs = null; return false }
  A.why = 'fire'; const D = dist2(f.p, m.pos); if (D > 1.75) go(m, I, f.p, 0, 1.3); else { I.mx = I.mz = 0; face(f.p, 0); if (m.cd <= 0 && !m.anim) { I.atk = 1; s.n = (s.n || 0) + 1; if (s.n > 40) A.mfs = null } }
  return true;
}
/* the burning fire at its feet, with nobody to strike (46c monAttack): the foot comes down on it. The player's creature the same */
function mfAtFeet(m) { if (monTarget(m)) return null; const y = aimYaw(m); return mfAll().find(f => mfState(f) == 2 && dist2(f.p, m.pos) < 2.6 && abs(f.p[1] - m.pos[1]) < 1.2 && abs(wrapA(atan2(f.p[0] - m.pos[0], f.p[2] - m.pos[2]) - y)) < 1.1) || null }
function mfStomp(m, f) { const lf = dirOf(m.yaw + PI / 2), v = sub(f.p, m.pos); m.anim = {n: 'stomp', t: 0, len: 1, vid: -1, bod: 1, leg: v[0] * lf[0] + v[2] * lf[2] >= 0 ? 0 : 1, pt: [...f.p]}; m.cd = .2; emit('snd', {n: 'growl', p: m.pos, id: m.id, v: .6}) }
function mfStamped(p) { for (const f of mfAll()) if (mfState(f) == 2 && dist2(f.p, p) < .7) { f.end = G.t; f.out = G.t + 25; mfTell(f, 'st'); emit('snd', {n: 'snuff', p: f.p}) } }

/* ---------- AI people ----------
   One with a kit lights a fire when there is a reason to: they are getting cold, or they and everybody round them stand in the dark
   without a light. First the hands are emptied (a gun goes to the belt or the back), then a stick: one that lies there, else a branch off
   a tree; a cold campfire close by is lit rather than a new one made. Then down on their knees where it can be done. Somebody cold does
   it every time; for the light alone there is hardly more than one a couple of minutes in one part of the woods. */
/* why they would: 2 cold, 1 dark, 0 no reason */
function mfReason(e) {
  if ((e.cold || 0) > .35 && shelterAt(e) < 2) return 2;
  if (wxUnder(e.pos) || senseMoon(e.pos) >= .5) return 0;
  /* (a light in anybody's hand near by is light enough, and of several with a kit one does it) */
  for (const h of hunters()) if (alive(h) && dist2(h.pos, e.pos) < 18 && (lightOf(h) || h !== e && h.ai && !h.human && h.id < e.id && kitN(h) > 0 && h.state == 'ok' && !(h.ai.mfn > G.t))) return 0;
  return 1;
}
/* the stick to walk to within R m: no climb, no water, nothing they gave up on. {p, r: one of the ground's own, it: one somebody dropped} */
function mfStickNear(e, A, R) {
  let b = null, bd = R; const P = e.pos, no = (x, z) => A.bad && A.bad.get('st' + round(x) + '|' + round(z)) > G.t;
  const see = (x, y, z, o) => { const d = hypot(x - P[0], z - P[2]) + 2.5 * max(0, abs(y - P[1]) - .6); if (d < bd && abs(y - P[1]) < 5 && !no(x, z) && !worldAvoid(x, z) && !wQ(x, z)) { bd = d; b = {p: [x, y, z], ...o} } };
  looseNear(P, R, o => { if (o[0] == 3) see(o[1], o[2], o[3], {r: 1}) });
  for (const i of G.items) if (i.k == 'stick' && !i.fly && i.p) see(i.p[0], i.p[1], i.p[2], {it: i});
  return b;
}
/* or a branch to break off */
const mfBranchNear = (e, A, R) => arms(e) < 1 ? null : branchesNear(add(e.pos, [0, 1.5, 0]), R).filter(q => q.h > 1.1 && q.h < 2.3 && !GONE.has(q.id) && !(A.bad && A.bad.get(q.id) > G.t)).sort((a, b) => dist2(a.pos, e.pos) - dist2(b.pos, e.pos))[0] || null;
const mfWoodNear = (e, A, R) => { if (hasStick(e)) return {h: 1}; const s = mfStickNear(e, A, R); if (s) return {s}; const b = mfBranchNear(e, A, min(R, 14)); return b ? {b} : null };
/* somebody they go along with is on the move: not now */
const mfLeft = e => { const L = e.fw != null && G.ents.find(h => h.id === e.fw); return !!L && alive(L) && (hypot(L.vel[0], L.vel[2]) > .8 || dist2(L.pos, e.pos) > 9) };
function mfAI(e, A, I, dt) {
  const T = G.t, q = A.mfg;
  if (q) {
    q.n ??= kitN(e); q.e ??= T + 30;
    const made = kitN(e) < q.n, end = bad => {
      A.mfg = null; if (made) { A.mfn = T + 150 + r01() * 120; G.mfAI = T + 90; G.mfAP = [...e.pos]; if (q.w == 2) A.mfr = {t: T + 50, p: q.c ? fireP(q.c) : [...(q.g || e.pos)]}; return }
      /* (it came to nothing: another try soon, with another stick) */
      A.mfn = T + 8 + 6 * (A.mff = min(9, (A.mff || 0) + 1)); if (bad && q.s) aiBad(A, 'st' + round(q.s.p[0]) + '|' + round(q.s.p[2]), 120); if (bad && q.b) aiBad(A, q.b.id, 200);
    };
    if (made) { A.mff = 0; end(); return }
    if (e.state != 'ok' || e.wL != null || A.threat && T - A.threat.t < 3 || kitN(e) < 1) { end(); return }
    if (T > q.e) { end(1); return }
    I.run = I.atk = I.thr = I.h = I.use = I.g = I.x = I.f = I.mx = I.mz = 0; I.stance = undefined; A.why = 'make a fire';
    if (!kitHeld(e)) {
      /* both hands free first, then the stick (in the hand), then the kit off the belt; the stick waits in the other hand while the kit is out */
      if (e.use || e.act || e.anim || e.brb) return;
      if (!hasStick(e)) {
        const t = e.tool;
        if (t || e.wt) {
          if (T < (q.fn || 0)) return; q.fn = T + .5; if ((q.f = (q.f || 0) + 1) > 7) { end(); A.mfn = T + 60; return }
          if (t && t.k == 'rock') I.g = 1; else slotStart(e, t && t.o && OUTK.includes(t.k) ? beltCode(t.k) : 0); return;
        }
        if (!q.s && !q.b) { const w = mfWoodNear(e, A, 26); if (!w || w.h) { end(); return } q.s = w.s; q.b = w.b }
        const p = q.b ? [q.b.pos[0], e.pos[1], q.b.pos[2]] : q.s.p, d = dist2(p, e.pos), x = d < 2.6 && interact(e);
        if (d > (q.b ? 1.1 : .7)) go(e, I, p, d > 12 && e.en > 40 ? 1 : 0, .4);
        A.wy = atan2(p[0] - e.pos[0], p[2] - e.pos[2]); A.wp = q.b ? .2 : d < 3 ? -.7 : 0; if (d < 1.6 && (q.nr = (q.nr || 0) + dt) > 5) { end(1); return }
        if (x && (q.b ? x.a == 'branch' : x.a == 'rock' && x.r.loose == 3 || x.a == 'take' && x.it.k == 'stick')) I.use = e.usedE ? 0 : 1; return;
      }
      if (q.s || q.b) { q.s = q.b = null; q.e = max(q.e, T + 20) }
      if (q.c) { const c = fireP(q.c), d = dist2(c, e.pos); if (!campCold(q.c)) { q.c = null; return } if (d > 1.9) { q.e = max(q.e, T + 12); if ((q.cw = (q.cw || 0) + dt) > 30) { q.c = null; return } go(e, I, c, 0, 1.5); A.wy = atan2(I.mx, I.mz); A.wp = 0; return } }
      if (!slotStart(e, beltCode('fkit')) && (q.kn = (q.kn || 0) + dt) > 3) end();
      return;
    }
    const x = interact(e);
    if (x && x.a == 'mkfire') { q.g = x.g; I.use = 1; q.e = max(q.e, T + 3); A.wy = atan2(x.p[0] - e.pos[0], x.p[2] - e.pos[2]); A.wp = -.8 }
    /* not here: turn about, and after a few looks some steps further on */
    else if (q.mv) { if (T > q.mv.t || dist2(q.mv.p, e.pos) < .8) q.mv = null; else { go(e, I, q.mv.p, 0, .5); A.wy = atan2(I.mx, I.mz) } }
    else if (!(q.tn > T)) { q.tn = T + .7; q.k = (q.k || 0) + 1; A.wy = e.look + 1; if (q.k > 20) end(); else if (q.k % 5 == 0) { const a = r01() * TAU; q.mv = {t: T + 3, p: [e.pos[0] + sin(a) * 3.5, e.pos[1], e.pos[2] + cos(a) * 3.5]}; q.e = max(q.e, T + 12) } }
    return;
  }
  /* made because it was cold: they warm themselves at it before they go on */
  if (A.mfr) {
    const p = A.mfr.p; if (T > A.mfr.t || (e.cold || 0) < .1 || e.state != 'ok' || A.threat && T - A.threat.t < 6 || dist2(p, e.pos) > 9 || /fight|treat|help|ask/.test(A.why) || mfLeft(e)) A.mfr = null;
    else { const d = dist2(p, e.pos); I.run = I.mx = I.mz = 0; A.why = 'warm'; if (d > 2.2) go(e, I, p, 0, 1.9); else if (d < 1.1) { I.mx = (e.pos[0] - p[0]) / max(d, .1) * .5; I.mz = (e.pos[2] - p[2]) / max(d, .1) * .5 } A.wy = atan2(p[0] - e.pos[0], p[2] - e.pos[2]) + sin(A.clk * .4) * .8; A.wp = -.2; return }
  }
  if ((A.mfq = (A.mfq ?? 3 + r01() * 5) - dt) > 0) return; A.mfq = 2 + r01() * 2;
  if (T < 20 || T < (A.mfn || 0) || !(kitN(e) > 0) || e.state != 'ok' || !e.ground || e.use || e.act || e.anim || e.brb || e.seat || e.fh || e.carry || e.wL != null || arms(e) < 1 || bleeding(e) || A.hide > 0 || A.lo || A.mad || e.human) return;
  const w = mfReason(e), C = w && (e.cold || 0); if (!w || A.threat && T - A.threat.t < (w == 2 ? 15 : 30) || /fight|treat|help|ask|still/.test(A.why) || A.goal && A.goal.k == 'branch') return;
  if (w == 1 && (T < (G.mfAI || 0) && !(G.mfAP && dist2(G.mfAP, e.pos) > 130) || A.goal && A.goal.k != 'item' || A.why == 'task' || A.why == 'guard') || C < .7 && mfLeft(e)) return;
  if (fireNear(e, 45, 1) || mfRain(e.pos) > (w == 2 ? .8 : .5) || G.ents.some(o => o !== e && o.ai && o.ai.mfg && dist2(o.pos, e.pos) < 40) || !mfWoodNear(e, A, w == 2 ? 26 : 16)) return;
  const r = structNear(e.pos[0], e.pos[2], 45), c = r && campCold(r) && !helpCold(e, r) && hypot(r.x - e.pos[0], r.z - e.pos[2]) < (w == 2 ? 40 : 25) ? r : null;
  A.mfg = {t: T, w, c}; A.goal = null;
}
/* ---------- light ---------- */
/* what the eyes of the AI make of it (53-sense), and how bright it is all around (31 nightLights) */
function mfLit(p) { let L = 0; for (const f of mfAll()) { const s = mfSize(f); if (s > 0) { const d = dist2(f.p, p); if (d < 22) L += 1.1 * s * (1 - d / 22) } } return L }
function mfNight(L) { for (const f of mfAll()) { const s = mfSize(f); if (s > 0) L.push({p: add(f.p, [0, .5, 0]), I: 33 * s, r: MKF.R}) } }
/* how loud the nearest one crackles (85: the same sound as a campfire) */
function mfHear(cam) { let k = 0; for (const f of mfAll()) { const s = mfSize(f); if (s > 0) k = max(k, 1.6 * (.5 + .5 * s) * (1 - dist(f.p, cam) / 22)) } return max(k, burnHear(cam)) }

/* ---------- how it looks ---------- */
/* a stick of the given length, centred on p, along d (the sticks themselves: 23b) */
function mfStick(props, p, d, len, th, vr) { const sz = len / 1.12; props.push({m: 'stick' + ((vr % STICKS) + STICKS) % STICKS, p: madd(p, d, -.36 * sz), q: dirQ(d), s: [th, th, sz], ts: 1}) }
/* the lie of the ground under it */
function mfLie(f) { if (f.q && f.qp === f.p) return f.q; const [x, , z] = f.p; f.qp = f.p; f.nr = norm([terrainH(x - .4, z) - terrainH(x + .4, z), .8, terrainH(x, z - .4) - terrainH(x, z + .4)]); return f.q = m3q(basis(f.nr, [sin(f.y), 0, cos(f.y)])) }
/* the branch, broken up and stood together: n pieces, k of them there so far */
function mfWood(props, p, y, seed, n, k, burnt) {
  for (let i = 0; i < n; i++) {
    const w = clamp(k * n - i); if (w <= 0) break; const h = hsh(seed, i, 921), g = hsh(seed, i, 922), a = y + i * 2.4 + h * .5, out = i < 5 ? .25 + .05 * g : .30 + .06 * g, l = (.40 + .10 * h) * (1 - .25 * burnt), top = (i < 5 ? .30 : .22) * (1 - .55 * burnt);
    const b = add(p, [sin(a) * out, .015 + (1 - w) * .25, cos(a) * out]), t = add(p, [sin(a + 2.6) * .05, top + (1 - w) * .3, cos(a + 2.6) * .05]), d = norm(sub(t, b)), th = i < 5 ? .95 : 1.15;
    props.push({m: 'stick' + (floor(g * 97) + i) % STICKS, p: madd(b, d, l * .2), q: dirQ(d), s: [th, th, l], ts: 1});
  }
}
/* no undergrowth in a fire: what grew there is trodden flat while somebody makes one, and burnt away for good (30-render, 53-sense).
   0 gone .. 1 as it was; o: a plant of the ground (20-world tile) */
const MFB = {t: null, su: null, L: []};
function mfPlant(o) {
  if (MFB.t !== G.t || MFB.su !== G.setup) { MFB.t = G.t; MFB.su = G.setup; MFB.L = mfAll().map(f => [f.p[0], f.p[2], 1]); for (const e of G.ents) if (e.use && e.use.k == 'mkfire' && e.useP) MFB.L.push([e.useP[0], e.useP[2], smooth(0, .2, e.use.t / (e.use.len || 4))]) }
  let k = LOB_SC.on ? lobPlant(o) : 1; if (!MFB.L.length || o[0] == 4) return k; const U = UG_H[o[0]], r = .45 + (U ? U[1] * o[4] * .8 : 0);
  for (const b of MFB.L) if (abs(b[0] - o[1]) < r && abs(b[1] - o[3]) < r && hypot(b[0] - o[1], b[1] - o[3]) < r) k = min(k, 1 - b[2]); return k;
}
/* everything of them in the picture (85 draw; flame: its own drawing of a flame) */
function mfDraw(cam, LC, parts, dt, props, flame) {
  const low = typeof QUAL == 'object' && Q === QUAL.low;
  for (const f of mfAll()) {
    const d = dist(f.p, cam); if (d > 420) continue; const s = mfState(f), sz = mfSize(f); f.sv = f.sv == null ? sz : damp(f.sv, sz, 2.5, dt);
    if (f.sw != null && s < f.sw && s == 1 && d < 40 && G.phase == 'play') sfx('snuff', f.p, .5); f.sw = s;
    if (d < 90) { const q = mfLie(f), k = s ? 1 : .92; props.push({m: 'mfcoal', p: f.p, q, s: [k, k, k], ts: 0}); if (s == 2 || s == 1 && f.out - G.t > MKF.glow * .6) mfWood(props, f.p, f.y, f.u, d < 30 && !low ? min(11, 4 + f.n * 2) : 5, 1, s == 2 ? clamp(1 - f.sv) * .8 : 1) }
    if (s == 2) {
      const i = f.u * 3 + 401, k = f.sv, w = mfRain(f.p), F = flick(i) * 1.3 * k * (1 - .25 * w), p = add(f.p, [0, .13 + .06 * k, 0]);
      LC.push({p: add(f.p, [sin(T0 * 7 + i) * .02, .62, cos(T0 * 9 + i) * .02]), c: [17 * F, 6.4 * F, 1.8 * F], r: MKF.R, i});
      if (d < 150) { flame(p, .46 * k, i); flame(add(p, [.13 * k, -.05, .1 * k]), .32 * k, i + 5); if (!low || d < 25) flame(add(p, [-.12 * k, -.05, -.08 * k]), .30 * k, i + 9) }
      else parts.push({p: add(f.p, [0, .5, 0]), s: .35 + d * .004, t: 0, c: [3.4 * F, 1.3 * F, .35 * F, 1]}, {p: add(f.p, [0, .9, 0]), s: 1.4 + d * .02, t: 0, c: [.42 * F, .16 * F, .04 * F, 1]});
      if (w > .15 && d < 20 && random() < dt * 2 * w) sfx('hiss', f.p, .16);
    } else if (s == 1) {/* embers: a low red glow that breathes, a thread of smoke */
      const k = f.lk != null ? .7 : smooth(0, MKF.glow, f.out - G.t), b = (.5 + .5 * k) * (.8 + .2 * sin(T0 * 1.7 + f.u) * sin(T0 * .63));
      if (d < 60) LC.push({p: add(f.p, [0, .22, 0]), c: [2.4 * b, .55 * b, .10 * b], r: 7, i: f.u * 3 + 402});
      if (d < 70) for (let i = 0; i < 9; i++) { const a = i * 2.4 + f.y, r = .05 + .19 * hsh(f.u, i, 923), g = b * (.45 + .55 * sin(T0 * (.8 + hsh(f.u, i, 924)) + i * 2) ** 2) * k; parts.push({p: add(f.p, [sin(a) * r, .05, cos(a) * r]), s: .045, t: 0, c: [3.2 * g, .62 * g, .08 * g, 1]}) }
      if (d < 45 && random() < dt * 1.6) part({p: add(f.p, [0, .12, 0]), v: [.05 + WX.wd[0] * .25, .55, .03 + WX.wd[1] * .25], life: 3, s: .07, gr: .2, t: 3, c: [.06, .058, .056, .22 * (.3 + .7 * k)]});
    }
  }
  burnDraw(cam, LC, parts, dt, flame);   // 54e
  /* being made: the stick is broken in half and laid, the flint is struck on the steel, sparks fall on the wood, smoke, the first small flame */
  for (const e of G.ents) {
    const u = e.use; if (!u || u.k != 'mkfire' || !e.useP || dist(e.pos, cam) > 90) continue;
    const k = doU(e) /* (smooth on every page, and the hands go by the same: 11d) */, p = add(e.useP, [0, -.1, 0]), kit = !u.b, W = e.rig && e.rig.w, hL = W && W.haL, hR = W && W.haR;
    const yaw = e.yaw || 0, fwx = sin(yaw), fwz = cos(yaw), rtx = fwz, rtz = -fwx, sd = stickOf(e.wt && e.wt.k == 'stick' ? e.wt : {id: e.id});
    if (kit) {
      const mm = e.rig && e.rig.DO && e.rig.DO.mm === 0 ? 0 : 1, hM = mm ? hR : hL, hO = mm ? hL : hR, gM = W && W[mm ? 'grR' : 'grL'], gO = W && W[mm ? 'grL' : 'grR'], ts = mm ? -.36 : .36;
      /* the tin is set down beside the spot while the hands are busy with the stick and the flint */
      props.push({m: 'fkit', p: [p[0] + rtx * ts + fwx * .02, p[1] + .022, p[2] + rtz * ts + fwz * .02], q: qY(yaw + 1.3), s: [.82, .82, .82], ts: 1});
      if (k < .17 && hL && hR) { /* the whole stick, held between the two hands above the spot */
        const mid = mix3(hL, hR, .5), d = norm(sub(hR, hL)); mfStick(props, mid, d, .52, .95, sd);
      } else if (k >= .17 && k < .335) { /* the two halves, one in each hand, going down onto the spot */
        for (const [h, g, q] of [[hO, gO, .245], [hM, gM, .305]]) if (h && k < q + .03) mfStick(props, h, norm(g || sub(p, h)), .27 * (1 - smooth(q, q + .03, k)) + .01, .9, sd);
      }
      mfWood(props, p, e.id, e.id * 7 + 3, 5, smooth(.22, .44, k), 0);
      if (k >= .405 && k < .862 && hL && hR) { /* the steel in one hand, the flint struck across it with the other */
        props.push({m: 'mfsteel', p: madd(hO, norm(gO || [0, 1, 0]), .035), q: dirQ(norm(gO || sub(p, hO))), s: [1, 1, 1], ts: 1}, {m: 'mfflint', p: madd(hM, norm(gM || [0, 1, 0]), .03), q: dirQ(norm(gM || sub(p, hM))), s: [1, 1, 1], ts: 1});
        if (MF_HIT.some(q => k >= q - .004 && k < q + .026)) {
          const sp = mix3(hO, hM, .5); sp[1] -= .03; LC.push({p: sp, c: [8, 5.4, 2.2], r: 5, i: e.id * 5 + 62});
          if (random() < dt * 140) for (let i = 0; i < 2; i++) part({p: add(sp, [random() * .05 - .025, random() * .04 - .02, random() * .05 - .025]), v: [(random() - .5) * 1.7, .25 + random() * .8, (random() - .5) * 1.7], g: 5, life: .16 + random() * .26, s: .0028 + random() * .0034, t: 2, c: [10, 6.2, 2.4, 1]});
        }
      }
    } else {
      mfWood(props, p, e.id, e.id * 7 + 3, 5, smooth(.03, .42, k), 0);
      const hand = add(p, [0, .16, 0]), st = frac(k * 12.5); if (k > .45 && k < .86 && st >= 0 && st < .35 && random() < dt * 90) for (let i = 0; i < 2; i++) part({p: add(hand, [random() * .08 - .04, random() * .05, random() * .08 - .04]), v: [(random() - .5) * 1.4, .3 + random() * .6, (random() - .5) * 1.4], g: 5, life: .18 + random() * .3, s: .003 + random() * .004, t: 2, c: [10, 6, 2.4, 1]});
    }
    if (k > .55 && random() < dt * lerp(4, 14, k)) part({p: add(p, [random() * .1 - .05, .14, random() * .1 - .05]), v: [WX.wd[0] * .3, .5 + random() * .3, WX.wd[1] * .3], life: 1.8, s: .06, gr: .3, t: 3, c: [.075, .072, .07, .3 * k]});
    if (k > .80) { /* embers in the grass: they brighten with every breath blown on them, before the flame and under it */
      const b = smooth(.80, .86, k) * (.35 + .65 * max(doBell(.87, .925, k), doBell(.93, .99, k))); if (dist(p, cam) < 40) for (let i = 0; i < 6; i++) { const a = i * 2.4 + e.id, r = .02 + .05 * hsh(e.id, i, 925), g = b * (.6 + .4 * hsh(e.id, i, 926)); parts.push({p: add(p, [sin(a) * r, .05 + .03 * hsh(e.id, i, 927), cos(a) * r]), s: .022, t: 0, c: [5 * g, 1.3 * g, .16 * g, 1]}) }
    }
    if (k > .86) { const g = smooth(.86, 1, k); flame(add(p, [0, .08, 0]), .10 + .14 * g, e.id * 5 + 60, .6 + .4 * g); LC.push({p: add(p, [0, .35, 0]), c: [6 * g, 2.3 * g, .7 * g], r: 14, i: e.id * 5 + 61}) }
  }
}
/* on the belt: on the left hip, behind the first-aid kit's place */
function kitBelt(e, P, props) {
  if (!kitN(e) || e.ap && (e.ap.ol == 1 || e.ap.ol == 6)) return; const f = norm([P.fw[0], 0, P.fw[2]]), l = norm(cross(f, [0, 1, 0])), w = (e.ap && e.ap.h || 1) * .17, med = e.pk.med > 0;
  const n = norm(add(mul(l, med ? .35 : 1), mul(f, med ? -1 : -.25))), p = add(P.pel, add(mul(n, med ? .152 : w + .012), [0, -.035, 0])); props.push({m: 'fkit', p, q: m3q(basis(n, [0, 1, 0])), s: [.82, .82, .82], ts: 1});
}

/* ---------- the models ----------
   The kit: a flat tin with a strap round it, on the lid the curved steel and a grey flint, a wisp of dry grass out at one side.
   The bed of a fire: a black, uneven spot with charred ends, bits of charcoal and pale ash on it. */
function madeFireMeshes() {
  const k = new Mesh(), T = 20, B = 26, S = 23, D = 21;
  loft(k, [[-.052, .015, .032, .0130, 4], [-.049, .015, .036, .0150, 5], [.049, .015, .036, .0150, 5], [.052, .015, .032, .0130, 4]], T, {n: 24, cap: T});
  loft(k, [[-.0535, .0262, .0365, .0052, 5], [-.0505, .0262, .0378, .0062, 5], [.0505, .0262, .0378, .0062, 5], [.0535, .0262, .0365, .0052, 5]], B, {n: 24, cap: B});
  for (const z of [-.030, .030]) { box(k, [0, .0345, z], [.0385, .0014, .0060], I3, S); box(k, [0, -.0015, z], [.0375, .0014, .0060], I3, S); for (const x of [-1, 1]) box(k, [x * .0390, .0165, z], [.0014, .0185, .0060], I3, S) }
  box(k, [.0400, .018, .030], [.0018, .0060, .0080], I3, B);
  /* the steel: a flat C, and the flint beside it */
  const c = []; for (let i = 0; i <= 12; i++) { const a = -2.2 + i / 12 * 4.4; c.push([.012 + cos(a) * .0155 - .008, .0385, sin(a) * .019]) } k.tube(c, c.map((_, i) => i == 0 || i == 12 ? .0022 : .0034), 6, D, {ur: 1, cap: D});
  k.tube([[-.020, .0350, -.012], [-.021, .0400, -.004], [-.019, .0405, .005], [-.021, .0355, .013]], [.0030, .0085, .0080, .0025], 5, L.ROCK, {ur: 1, cap: L.ROCK});
  const r = rng(88); for (let i = 0; i < 9; i++) { const x = -.022 + r() * .044, y = .018 + r() * .006, a = (r() - .5) * .9, l = .014 + r() * .020; k.tube([[x, y, .050], [x + a * l * .5, y + .004, .052 + l * .6], [x + a * l, y + .002 - r() * .010, .052 + l]], [.0014, .0012, .0004], 3, 29, {ur: 1}) }
  const m = new Mesh(), R = 40, q = rng(71), V = []; for (let i = 0; i < 6; i++) V.push(q() * TAU);
  const rim = w => (t, a) => 1 + w * (sin(a * 2 + V[0]) * .5 + sin(a * 3 + V[1]) * .45 + sin(a * 5 + V[2]) * .4 + sin(a * 9 + V[3]) * .28 + sin(a * 14 + V[4]) * .2);
  m.tube([[0, -.03, 0], [0, .004, 0], [0, .012, 0], [0, .024, 0], [0, .030, 0]], [.42, .40, .34, .22, .05], R, D, {ur: 1, cap: D, flare: rim(.20)});
  /* its edge is not a line: crumbs of coal and clods of black earth lie round it */
  for (let i = 0; i < 34; i++) { const a = q() * TAU, o = .34 + q() * q() * .28, z = .010 + q() * .024; box(m, [cos(a) * o, .004, sin(a) * o], [z, .006 + q() * .006, z * (.5 + q() * .5)], rotYXZ(q() * 3, (q() - .5) * .3, (q() - .5) * .3), D) }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + q() * .5, o = .30 + q() * .08, l = .12 + q() * .10; m.tube([[cos(a) * o, .028, sin(a) * o], [cos(a + .2) * (o - l), .045, sin(a + .2) * (o - l)]], [.018 + q() * .008, .012], 6, i % 3 ? D : L.DEAD, {ur: 1, cap: D}) }
  for (let i = 0; i < 14; i++) { const a = q() * TAU, o = q() * .24, z = .012 + q() * .016; box(m, [cos(a) * o, .030, sin(a) * o], [z, z * .7, z * .8], rotYXZ(q() * 3, q(), q()), i % 4 ? D : 24) }
  for (let i = 0; i < 6; i++) { const a = q() * TAU, o = .06 + q() * .22, w = .03 + q() * .03; m.tube([[cos(a) * o, .010, sin(a) * o], [cos(a) * o, .031 - o * .03, sin(a) * o]], [w, w * .5], 7, 20, {ur: 1, cap: 20}) }
  /* the flint and the steel on their own, in the hands while a fire is struck */
  const fl = new Mesh(); fl.tube([[-.004, .008, -.024], [-.005, .016, -.008], [-.004, .017, .006], [-.005, .009, .022]], [.0040, .0125, .0115, .0036], 6, L.ROCK, {ur: 1, cap: L.ROCK});
  const st = new Mesh(), cc = []; for (let i = 0; i <= 12; i++) { const a = -2.2 + i / 12 * 4.4; cc.push([cos(a) * .021 - .010, .004, sin(a) * .025]) } st.tube(cc, cc.map((_, i) => i == 0 || i == 12 ? .0028 : .0045), 6, D, {ur: 1, cap: D});
  return {fkit: k.build(), mfcoal: m.build(), mfflint: fl.build(), mfsteel: st.build()};
}
