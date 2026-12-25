/* ===== Ladders (owner messages 226, 265: "you walk up to it, you click climb, and then you ... move your player forward and it climbs up,
   and then when you reach the top, if you keep pushing forward, it will automatically climb to the top ... or if you pull down, it'll get
   you off the ladder at the bottom") =====
   Use at its foot (or at its top) takes hold of it. Then the stick alone: forward is up, back is down, let go and you hold on where you
   are. Pushing on at the top carries you over on to the platform, pulling back at the bottom puts you on the ground. Jump or Use lets go.
   Looking about is free the whole time.
     LADS     the ladders, by the thing they belong to: anything with an entry here can be climbed (a well, a loft)
     ladOf    one of them out in the world: its line, its rungs, where its foot meets the ground
     e.lad     somebody on one: {i thing, j which of its ladders, k 0 taking hold / 1 on the rungs / 2 over the edge / 3 turning round at the
              top, q how far along that, dn on the way down}. How high they are is where they are: pos, nothing else
     ladMove  the climbing itself, the same on the host and in a guest's own prediction (72-netsync)
   All a page needs to draw it is e.lad and the position; hands and feet follow from the height, so they are the same on every page.
   One entry: [u, w] where its line meets the height H of what it leads to, a which way its foot stands out, lean how much further out per
   metre down, hw half its width, over how far its poles go on above, deep how far below its thing's own ground it reaches, in how far
   from that line one stands at the top. */
const LADS = {stand: [{u: 0, w: .96, a: 0, H: 3.42, lean: .289, hw: .24, over: 1.08, deep: 1.9, in: .54}]};
const LADR = .3, LAD_D = .34, LAD_SP = 1, LAD_V = 2;   /* between rungs; the feet's place out from the line; metres a second; the pages that know ladders (LOOT_V) */
const LAD_E = smooth(.08, 1.1, 1), LADC = new WeakMap();
function ladOf(P, j = 0) {
  if (!P || !LADS[P.k] || !LADS[P.k][j] || PROPS.broke && PROPS.broke.has(P.id)) return null;
  let C = LADC.get(P); if (!C) LADC.set(P, C = []); if (C[j] !== undefined) return C[j];
  const K = LADS[P.k][j], [x, z] = pW(P, K.u, K.w), [x1, z1] = pW(P, K.u + sin(K.a), K.w + cos(K.a)), n = [x1 - x, 0, z1 - z], H = P.y + K.H, L = {P, j, K, H, T: [x, H, z], n, l: [-n[2], 0, n[0]], ST: H - LADR * 1.5};
  let y = P.y; for (let i = 0; i < 9; i++) { const d = K.lean * (H - y) + LAD_D; y = lerp(y, terrainH(x + n[0] * d, z + n[2] * d), .8) }
  L.G = max(y, P.y - K.deep + .1); L.foot = ladAt(L, L.G, LAD_D); L.end = [x - n[0] * K.in, H, z - n[2] * K.in];
  /* the first place to rest above the ground; nothing solid stands where the feet go */
  L.r1 = L.ST; while (L.r1 - LADR > L.G + .28) L.r1 -= LADR;
  const q = [...L.foot]; collide(q, .25); return C[j] = H - L.G < 1.2 || hypot(q[0] - L.foot[0], q[2] - L.foot[2]) > .3 ? null : L;
}
/* a point at height y, so far out from its line, so far to the side (l: to the left of somebody who faces it) */
const ladAt = (L, y, out = 0, sd = 0) => { const d = (y > L.H ? -.16 * (y - L.H) / L.K.over : L.K.lean * (L.H - y)) + out; return [L.T[0] + L.n[0] * d + L.l[0] * sd, y, L.T[2] + L.n[2] * d + L.l[2] * sd] };
/* over the edge: q 0 the feet on the last rungs, 1 standing on top */
/* (it sets off as fast as one climbs, and no two places on it are the same: ladWhere reads q off the position) */
const ladOverAt = (L, q) => { const d = lerp(L.K.lean * LADR * 1.5 + LAD_D, -L.K.in, smooth(.08, 1.1, q) / LAD_E), u = 1 - clamp(q / .64); return [L.T[0] + L.n[0] * d, lerp(L.ST, L.H, 1 - u * u), L.T[2] + L.n[2] * d] };
/* where on its way somebody at p is: s how high the feet are, q how far over the edge */
function ladWhere(L, p) {
  if (p[1] <= L.ST + .002) return {s: max(p[1], L.G), q: 0}; const d = (p[0] - L.T[0]) * L.n[0] + (p[2] - L.T[2]) * L.n[2]; let b = 0, bd = 1e9;
  const f = q => { const o = ladOverAt(L, q), e = hypot(o[1] - p[1], (o[0] - L.T[0]) * L.n[0] + (o[2] - L.T[2]) * L.n[2] - d); if (e < bd) { bd = e; b = q } };
  for (let i = 0; i <= 16; i++) f(i / 16); for (let w = 1 / 32; w > .001; w /= 2) { const c = b; f(max(0, c - w)); f(min(1, c + w)) } return {s: L.ST, q: b};
}
const ladL = e => e.lad ? ladOf(PROPS[e.lad.i], e.lad.j) : null;
/* the ladders near a place */
function laddersAt(p, f) { for (const P of propsAt(p[0], p[2])) if (LADS[P.k]) for (let j = 0; j < LADS[P.k].length; j++) { const L = ladOf(P, j); if (L) f(L) } }
/* is this place up where a ladder leads? */
function ladUp(p, r = 0) { let b = null; laddersAt(p, L => { const T = PT[L.P.k], [u, w] = pL(L.P, p[0], p[2]); if (abs(p[1] - L.H) < .9 && T.col.some(c => Array.isArray(c) && c[5] && abs(u - c[0]) < c[2] + r && abs(w - c[1]) < c[3] + r && abs(c[4] - L.K.H) < .1)) b = L }); return b }

/* ---------- taking hold and letting go ---------- */
const ladKnown = e => G.host ? !e.own || e.own == Net.id || e.ldv > 0 : !!(G.setup && G.setup.opt && G.setup.opt.loot >= LAD_V);
const ladCan = e => !e.mon && e.state == 'ok' && e.ground && !e.lad && !e.ov && !e.prone && !e.seat && !e.wsw && !e.inT && !e.und && !e.brb && !e.offs && !(e.getup > 0) && legs(e) == 2 && arms(e) > 0;
const ladBusy = (e, L, y) => G.ents.some(o => !o.mon && o.id != e.id && o.lad && o.lad.i == L.P.id && o.lad.j == L.j && abs(o.pos[1] - y) < 1.7);
/* the ladder one could take hold of from here: {L, up: from its top} */
function ladFor(e) {
  if (!ladCan(e) || !ladKnown(e)) return null; const f = dirOf(e.look); let b = null, bd = 9;
  laddersAt(e.pos, L => {
    const out = (e.pos[0] - L.T[0]) * L.n[0] + (e.pos[2] - L.T[2]) * L.n[2];
    if (abs(e.pos[1] - L.H) < .35 && out < .2) { const d = dist2(e.pos, L.end), x = L.T[0] - e.pos[0], z = L.T[2] - e.pos[2], l = hypot(x, z) || 1; if (d < .95 && d < bd && (x * f[0] + z * f[2]) / l > .4 && !ladBusy(e, L, L.H - 1)) { bd = d; b = {L, up: 1} } }
    else if (abs(e.pos[1] - L.G) < .7) { const d = dist2(e.pos, L.foot), s = out - L.K.lean * (L.H - e.pos[1]); if (d < .85 && d < bd && s > .1 && -(f[0] * L.n[0] + f[2] * L.n[2]) > .35 && !ladBusy(e, L, L.G)) { bd = d; b = {L, up: 0} } }
  });
  return b;
}
function ladStart(e, L, up) {
  cancelAct(e); e.anim = null; e.crouch = false; e.jp = 0; e.vel = [0, 0, 0]; e.wv = [0, 0]; if (e.lt && e.lt.k == 'torch' && e.lt.lit && (arms(e) < 2 || e.fh && e.fh.lit)) { e.lt.lit = 0; emit('snd', {n: 'snuff', p: e.pos}) }
  const to = up ? L.end : L.foot, y1 = atan2(-L.n[0], -L.n[2]), T = up ? .35 + abs(wrapA(y1 - e.yaw)) * .24 : clamp(dist2(e.pos, to) / 1.3, .3, .8);
  e.lad = {i: L.P.id, j: L.j, k: up ? 3 : 0, q: 0, dn: up ? 1 : 0, a: [...e.pos], y: e.yaw, T}; refreshHold(e); emit('snd', {n: 'cloth', p: e.pos, id: e.id});
}
/* off it into the air, v away from it */
function ladLet(e, L, v, up = 0) { const lo = e.pos[1] - L.G < .4; e.lad = null; refreshHold(e); e.vel = [L.n[0] * v, up, L.n[2] * v]; e.wv = [e.vel[0], e.vel[2]]; e.ground = false; e.fallY = e.pos[1]; e.offEdge = lo ? 0 : 1; e.dis = max(e.dis || 0, .1) }
/* a hand full (a torch, a burning flare) or only one good arm: slower */
const ladOne = e => arms(e) < 2 || !!(e.hold && (e.hold[0] || e.hold[1]));
const ladSpeed = e => LAD_SP * (e.tired ? .68 : 1) * (1 - .42 * clamp(1 - e.life / 65)) * (arms(e) < 2 ? .5 : ladOne(e) ? .7 : 1) * (e.ank > 0 ? .7 : 1);
/* what is in the hands meanwhile: a burning torch or flare stays in one, everything else is put away */
{ const f = refreshHold; refreshHold = e => { f(e); if (e.mon || !e.lad) return; e.hold = arms(e) < 2 ? [null, null] : e.fh && e.fh.lit ? [null, {r: 'tool', k: e.fh.k}] : e.lt && e.lt.k == 'torch' && e.lt.lit ? [{r: 'light', k: 'torch'}, null] : [null, null] } }
{ const f = setState; setState = (e, s) => { const l = e.lad && e.state != s; if (l) e.lad = null; f(e, s); if (l) refreshHold(e) } }

/* one step on the rungs or over the edge */
function ladMove(e, I, dt) {
  const l = e.lad, L = ladL(e), f = clamp(I.fw || 0, -1, 1); let sp = ladSpeed(e); if (!L) { e.lad = null; e.ground = false; return }
  e.ground = true; e.yaw = dampA(e.yaw, atan2(-L.n[0], -L.n[2]), 9, dt);
  if (l.k == 1) {
    let s = clamp(e.pos[1], L.G, L.ST), v = e.vel[1] || 0; if (s < L.r1) sp *= .65;   /* the first step up, the last one down */
    if (abs(f) > .15) { v += clamp(f * sp - v, -6 * dt, 6 * dt); s += v * dt }
    else {/* on to the next place where hands and feet all have a hold, and there one stays */
      const m = (L.ST - s) / LADR, at = k => { const r = L.ST - LADR * k; return r < L.r1 - .01 ? L.G : r }, lo = at(ceil(m - .02)), hi = at(floor(m + .02)), r = max(L.G, v > .05 ? hi : v < -.05 ? lo : hi - s < s - lo ? hi : lo), d = r - s; v = clamp(d * 9, -sp * .85, sp * .85); if (abs(d) < .004) { s = r; v = 0 } else s += clamp(v * dt, -abs(d), abs(d));
    }
    /* never up into the boots of whoever is above */
    for (const o of G.ents) if (!o.mon && o.id != e.id && o.lad && o.lad.i == l.i && o.lad.j == l.j && o.pos[1] > e.pos[1] && s > o.pos[1] - 1.65 && s > e.pos[1]) { s = e.pos[1]; v = 0 }
    if (s <= L.G) { s = L.G; if (f < -.15) { e.lad = null; refreshHold(e); e.pos = ladAt(L, s, LAD_D); e.vel = [0, 0, 0]; e.wv = [0, 0]; return } v = max(0, v) }
    if (s >= L.ST) { s = L.ST; if (f > .15) { l.k = 2; l.q = 0; l.dn = 0 } v = min(0, v) }
    e.pos = ladAt(L, s, LAD_D); e.vel = [0, v, 0]; return;
  }
  /* over the edge it goes on by itself; pulling the other way in time turns it round */
  let q = ladWhere(L, e.pos).q; if (q < .62 && (l.dn ? f > .3 : f < -.3)) l.dn = l.dn ? 0 : 1; const y = e.pos[1]; q += (l.dn ? -1 : 1) * dt / clamp(1.4 / sp, 1.2, 2.8); l.q = clamp(q);
  if (q <= .001 && l.dn) { l.k = 1; l.q = 0; e.pos = ladOverAt(L, 0); e.vel = [0, 0, 0]; return }
  if (q >= 1) { e.pos = [...L.end]; e.lad = null; refreshHold(e); e.vel = [0, 0, 0]; e.wv = [0, 0]; return }
  e.pos = ladOverAt(L, l.q); e.vel = [0, dt > 0 ? (e.pos[1] - y) / dt : 0, 0];
}
/* Jump or Use: they let go (a guest's own page does it at once, as the host will) */
function ladPred(e, I) {
  const l = e.lad, L = ladL(e); if (!L || l.k != 1 && !(l.k == 2 && l.q < .5)) return false; if (I.jump) { ladLet(e, L, 1.9, 1.2); return true } if (I.use && !e.usedE && l.k == 1) { e.usedE = 1; ladLet(e, L, .55); return true } return false;
}
/* the host: one step of somebody on a ladder (40-sim hunterStep). false: not on one */
function ladStep(e, I, dt) {
  const l = e.lad; if (!l) return false; if (e.state != 'ok') { e.lad = null; refreshHold(e); return false } const L = ladL(e), s0 = e.pos[1];
  /* it is knocked away underneath, or they are struck: down they go */
  if (!L || e.fl > .9) { const n = L ? L.n : dirOf(e.yaw + PI); e.lad = null; refreshHold(e); e.ground = s0 - terrainH(e.pos[0], e.pos[2]) < .3; e.vel = [n[0] * 1.2, 0, n[2] * 1.2]; e.fallY = s0; fall(e, 'trip'); return true }
  e.wv = [0, 0]; e.crouch = false; e.getup = 0; if (I.f && e.lt && e.lt.k == 'flash') { e.lt.lit = e.lt.lit ? 0 : 1; emit('snd', {n: 'click', p: e.pos}) } if (e.lt && e.lt.k == 'torch' && e.lt.lit && !e.hold[0]) { e.lt.lit = 0; emit('snd', {n: 'snuff', p: e.pos}) }
  if (I.jump && (l.k == 0 || l.k == 3)) { e.lad = null; refreshHold(e); return true } if (ladPred(e, I)) return true;
  if (l.k == 0 || l.k == 3) {
    const to = l.k ? L.end : L.foot, y1 = atan2(-L.n[0], -L.n[2]); l.q = min(1, l.q + dt / l.T); const u = smooth(0, l.k ? .8 : 1, l.q), g = l.k ? L.H : lerp(l.a[1], L.G, u);
    e.pos = [lerp(l.a[0], to[0], u), g, lerp(l.a[2], to[2], u)]; e.vel = [(to[0] - l.a[0]) / l.T * (l.q < 1 ? 1 : 0), 0, (to[2] - l.a[2]) / l.T * (l.q < 1 ? 1 : 0)]; e.ground = true; e.yaw = l.y + wrapA(y1 - l.y) * smooth(0, .92, l.q);
    if (l.q >= 1) { l.k = l.k ? 2 : 1; l.q = l.k == 2 ? 1 : 0; e.vel = [0, 0, 0]; if (l.k == 2) e.pos = ladOverAt(L, .999) } return true;
  }
  ladMove(e, I, dt); const mv = abs(e.pos[1] - s0) / max(dt, 1e-4) > .1; e.en = clamp(e.en + dt * (mv ? -4.5 : 6 * restOf(e)), 0, enMax(e)); if (e.en <= 0) e.tired = true; else if (e.en > 28) e.tired = false;
  /* a boot on a rung */ const r0 = floor((s0 - L.ST) / LADR), r1 = floor((e.pos[1] - L.ST) / LADR); if (r0 != r1 && e.lad) emit('snd', {n: 'step', p: e.pos, v: .4, s: 'wood', id: e.id}); if (!e.lad && e.pos[1] > L.H - .1) emit('snd', {n: 'step', p: e.pos, v: .6, s: 'wood', id: e.id});
  return true;
}
{ const f = noiseOf; noiseOf = e => e.lad ? max(f(e), abs(e.vel[1]) > .1 ? 11 : 3) : f(e) }
/* what Use would do. Something to take or somebody to help comes first, a branch or a stone does not */
{ const f = interact; interact = e => {
  if (e.lad && !e.mon) return e.lad.k == 1 ? {a: 'lad', off: 1, t: 0, s: 'Let go'} : null; const x = f(e); if (e.mon || e.ai && !e.human || x && !/^(rock|branch|sit|sling|over|ask|team|tell)$/.test(x.a)) return x; const q = ladFor(e); return q ? {a: 'lad', l: q, t: 0, s: 'Climb'} : x } }

/* ---------- over the wire: which ladder and what they are at; where they are goes with everybody's position ---------- */
{ const f = packEnt; packEnt = e => { const o = f(e); if (e.lad && !e.mon) o.lad = [e.lad.i, e.lad.j, e.lad.k, e.lad.dn ? 1 : 0, r2(e.lad.q)]; return o } }
const ladIn = w => Array.isArray(w) && ladOf(PROPS[w[0]], w[1]) ? (L => ({i: w[0], j: w[1], k: w[2], dn: w[3], q: +w[4] || 0, a: w[2] == 3 ? [...L.end] : [...L.foot], y: atan2(-L.n[0], -L.n[2]), T: .4}))(ladOf(PROPS[w[0]], w[1])) : null;
{ const f = unpack; unpack = (o, full) => { f(o, full); const e = G.ents.find(x => x.id == o.i); if (!e || e.mon) return; const was = e.lad; e.lad = ladIn(o.lad); if (e.lad || was) refreshHold(e) } }
{ const f = nsInput; nsInput = (e, m, I) => { e.ldv = m && m.lt >= LAD_V ? 1 : 0; return f(e, m, I) } }

/* ---------- a rail one does not walk through by accident, but can get over (Jump at it: 88l-over does the climbing) ---------- */
const STAND = {H: 3.42, r: .78, rail: .95, gap: .32};
/* (the body stays inside it, 22-props T.cf) */
function standRail(u, w, y, rad) { if (rad > .5 || rad < .2 || y < STAND.H - .35 || y > STAND.H + STAND.rail - .05 || abs(u) > .82 || abs(w) > .82) return null; const m = STAND.r - .23; if (abs(u) <= m && abs(w) <= m) return null; return [clamp(u, -m, m), clamp(w, -m, m)] }
/* a side of it: sd +-1 across (w), +-2 along (u), as 88l-over counts: where one stands, not where one goes */
const railAt = (P, sd, t, o = 0) => { const s = abs(sd) == 2 ? -sd / 2 : -sd, d = s * (STAND.r + o), [x, z] = abs(sd) == 2 ? pW(P, d, t) : pW(P, t, d); return [x, P.y + STAND.H + STAND.rail, z] };
const railN = (P, sd) => abs(sd) == 2 ? [-sd / 2 * P.c, 0, sd / 2 * P.s] : [-sd * P.s, 0, -sd * P.c];
function railOver(e, dx, dz) {
  if (e.mon || e.ai && !e.human || e.ov || e.lad || e.state != 'ok' || !e.ground || e.prone || legs(e) < 2 || !arms(e)) return null;
  for (const P of propsAt(e.pos[0], e.pos[2])) {
    if (P.k != 'stand' || PROPS.broke && PROPS.broke.has(P.id) || abs(e.pos[1] - P.y - STAND.H) > .3) continue; const [u, w] = pL(P, e.pos[0], e.pos[2]); if (abs(u) > .8 || abs(w) > .8) continue; let b = null, bd = .55;
    for (const sd of [1, -1, 2, -2]) { const n = railN(P, sd), t = abs(sd) == 2 ? w : u, d = STAND.r - (abs(sd) == 2 ? u * -sd / 2 : w * -sd); if (n[0] * dx + n[2] * dz < .7 || d > bd || sd == -1 && abs(t) < STAND.gap) continue; bd = d; b = {P, d, sd, u0: clamp(t, -.5, .5), n} }
    if (!b) continue; b.r = railAt(P, b.sd, b.u0); const q = railAt(P, b.sd, b.u0, .5); b.b = [q[0], P.y + STAND.H, q[2]]; return b;
  }
  return null;
}
{ const f = overFor; overFor = (e, dx, dz, R, on) => f(e, dx, dz, R, on) || (R === undefined ? railOver(e, dx, dz) : null) }
{ const f = unpackOver; unpackOver = (e, w) => { const P = w && PROPS[w[2]]; if (!P || P.k != 'stand') return f(e, w); e.ov = {k: w[0], q: w[1], i: w[2], sd: w[3], u: w[4], P, r: railAt(P, w[3], w[4]), n: railN(P, w[3])} } }
/* its cloth and its boards hide whoever is down behind them (53-sense) */
function standHides(a, b) {
  for (const P of propsAt(b[0], b[2])) {
    if (P.k != 'stand') continue; const A = pL(P, a[0], a[2]), B = pL(P, b[0], b[2]), ya = a[1] - P.y - STAND.H, yb = b[1] - P.y - STAND.H; if (abs(B[0]) > 1 || abs(B[1]) > 1) continue;
    if ((ya < -.02) != (yb < -.02)) { const t = (-.02 - ya) / (yb - ya), u = lerp(A[0], B[0], t), w = lerp(A[1], B[1], t); if (abs(u) < .85 && abs(w) < .85) return true }
    for (const s of [1, -1]) { if ((A[1] - s * .8) * (B[1] - s * .8) >= 0) continue; const t = (s * .8 - A[1]) / (B[1] - A[1]), u = abs(lerp(A[0], B[0], t)), y = lerp(ya, yb, t); if (u < .76 && (s < 0 || u > STAND.gap) && y > .01 && y < .93) return true }
  }
  return false;
}
{ const f = covered; covered = (a, b) => f(a, b) || standHides(a, b) }

/* ---------- how it looks ----------
   Everything follows from the height of the feet. On rung after rung one foot and the other hand go up two rungs while the rest hold on;
   between two such moves all four have a hold. */
/* one limb of the pair at height s: [the hold it leaves, the one it goes to, how far along]. od: the one that moves in the odd gaps */
function ladTrack(L, s, od, a, b) {
  const t = (s - L.ST) / LADR, J = floor(t + 1e-4), f = clamp(t - J), S = L.ST + J * LADR; if ((J % 2 != 0) == !!od) return [S - LADR / 2, S + LADR * 1.5, smooth(0, 1, (f - a) / (b - a))]; return [S + LADR / 2, S + LADR / 2, 0];
}
/* weights and place, once a frame (11-rig pose2): how much of the body it is */
function ladPose(rg, e, dt) {
  const l = e.lad && e.state == 'ok' ? e.lad : null, L = l && ladOf(PROPS[l.i], l.j), k = rg.k || 1, on = L && (l.k == 1 || l.k == 2);
  if (L) { const p = mul(e.pos, k), w = on ? ladWhere(L, p) : l.k ? {s: L.ST, q: 1} : {s: L.G, q: 0}; rg.ldS = {L, s: w.s, q: w.q, k: l.k, N: clamp(round(1.24 * k / LADR - .25), 3, 5)}; if (!rg.ldR) { rg.ldR = 1; if (rg.first) rg.ldk0 = rg.ldw0 = on ? 1 : 0 } } else rg.ldR = 0;
  const go_ = (w, a, up, dn) => clamp(w + (a ? dt / up : -dt / dn));   /* they come and go softly at both ends */
  rg.ldk0 = go_(rg.ldk0 || 0, on, .34, .4); rg.ldw0 = go_(rg.ldw0 || 0, on || L && l.q > (l.k ? .7 : 0), .5, .42); rg.ldK = smooth(0, 1, rg.ldk0); rg.ldW = smooth(0, 1, rg.ldw0); rg.ldP = clamp((rg.ldP || 0) + (L ? dt : -dt) / .32); if (!L && !rg.ldK && !rg.ldW && !rg.ldP) rg.ldS = null;
  if (!rg.ldW) rg.ldG = rg.ldH = null; return rg.ldS ? rg.ldK : 0;
}
/* the hips: how high, how far towards the ladder, how far over, and the weight on the foot that holds */
function ladBody(rg) {
  const {L, s, q} = rg.ldS, a = smooth(L.G, L.r1, s), t = (s - L.ST) / LADR, J = floor(t + 1e-4), w = sin(PI * clamp(t - J)) * (J % 2 ? 1 : -1) * a * (q > 0 ? 0 : 1), m = sin(PI * clamp(q / .9));
  return {h: lerp(lerp(.925, .765, a), .925, smooth(.4, 1, q)), f: lerp(lerp(.19, .17, a), 0, smooth(.35, .95, q)), p: lerp(lerp(.2, .25, a), .05, smooth(.6, 1, q)) + .3 * m, w: .028 * w};
}
/* where a foot stands: on a rung, on the ground below the first of them, up on the platform */
function ladFootAt(L, Y, i, sg) {
  if (Y <= L.G + .1) return ladAt(L, L.G, LAD_D - .02, sg * .1); if (Y >= L.H - .05) { const d = i ? L.K.in + .08 : L.K.in - .1; return [L.T[0] - L.n[0] * d + L.l[0] * sg * .1, L.H, L.T[2] - L.n[2] * d + L.l[2] * sg * .1] } const p = ladAt(L, Y, .012, sg * .115); p[1] += .025; return p;
}
/* a foot: [ankle, ball, knee, up] in the rig's own scale. The left one is on the even rungs from the top */
function ladLeg(rg, i, sg, yaw) {
  const {L, s, q} = rg.ldS, k = rg.k || 1; let A, B, f, hp = 0;
  if (q > 0) { A = ladFootAt(L, L.ST + (i ? .5 : -.5) * LADR, i, sg); B = ladFootAt(L, L.H + 1, i, sg); f = i ? (q - .46) / .42 : (q - .05) / .38; hp = .07 }
  else if (s < L.r1) { const u = (s - L.G) / (L.r1 - L.G), T = ladTrack(L, L.r1, i, .14, 1), hi = T[0] > L.r1; A = ladFootAt(L, L.G, i, sg); B = ladFootAt(L, T[0], i, sg); f = hi ? u / .7 : (u - .35) / .65 }
  else { const T = ladTrack(L, s, i, .14, 1); A = ladFootAt(L, T[0], i, sg); B = ladFootAt(L, T[1], i, sg); f = T[2]; if (f <= 0 || T[0] == T[1]) B = A }
  f = clamp(f); const top = B[1] >= L.H - .01 && B !== A, bl = B === A || dist(A, B) < .05 ? 0 : sin(PI * f), y = top ? smooth(0, .66, f) : B === A ? 0 : q > 0 || s < L.r1 ? smooth(0, 1, f) : f, h = top ? smooth(.42, 1, f) : B === A ? 0 : q > 0 || s < L.r1 ? smooth(0, 1, f) : f;
  const p = [lerp(A[0], B[0], h), lerp(A[1], B[1], y) + hp * bl, lerp(A[2], B[2], h)], o = (top ? .11 : .15) * bl; p[0] += L.n[0] * o; p[2] += L.n[2] * o; const pr = mul(p, 1 / k), F = rg.ft[i], G_ = pr[1];
  if (rg.ldK > .98) { F.p = [...pr]; F.s = -1; F.cu = 0; F.air = 0; F.skip = 0; F.pit = 0; F.yaw = yaw } const R = rg.ankle({p: pr, yaw, pit: .32 * bl, slk: 0}, yaw, () => G_, 1), lf = [cos(yaw), 0, -sin(yaw)], st = smooth(L.G, L.r1, s) * smooth(1, .5, q);
  return [R.an, R.ba, norm([sin(yaw) * .8 + lf[0] * sg * .4 * st, .25 * st, cos(yaw) * .8 + lf[2] * sg * .4 * st]), R.up];
}
/* a hold for a hand at height Y: a rung, or up over the edge the pole on its side. [where, along what] */
function ladHoldAt(L, Y, sg) {
  if (Y < L.H - .16) return [ladAt(L, Y, 0, sg * .14), mul(L.l, -sg)]; const y = min(Y, L.H + L.K.over - .14), x = L.K.hw + .06 * max(0, y - L.H) / L.K.over; return [ladAt(L, y, 0, sg * x), norm(sub(ladAt(L, L.H + 1, 0, sg * (L.K.hw + .06)), ladAt(L, L.H, 0, sg * L.K.hw)))];
}
/* a hand: {p, g, m how much of it, in: closed on it}, or null for one that has something to carry or cannot */
function ladHand(rg, e, i, sg) {
  const S = rg.ldS; if (!S || !rg.ldW || !okL(e, i)) return null; const {L, q} = S, k = rg.k || 1, s = S.s < L.r1 ? L.r1 - LADR * (1 - clamp((S.s - L.G) / (L.r1 - L.G))) : S.s, T = ladTrack(L, q > 0 ? L.ST : s, !i, .02, .8), up = LADR * S.N, A = ladHoldAt(L, T[0] + up, sg), B = T[0] == T[1] ? A : ladHoldAt(L, T[1] + up, sg), f = T[2], bl = sin(PI * f), p = mix3(A[0], B[0], f), m = rg.ldW * smooth(.92, .64, q);
  p[0] += L.n[0] * .085 * bl; p[2] += L.n[2] * .085 * bl; return {p: mul(p, 1 / k), g: norm(mix3(A[1], B[1], f)), m, in: m > .97 && (f < .04 || f > .96), cu: m > .7 && bl < .6};
}
/* the arm to it (88b-crossings-feel crossArm): the palm on the wood, not the wrist */
function ladArm(rg, e, i, sg, t, pole, grip, lf, fw) {
  const H = ladHand(rg, e, i, sg), M = rg.ldH || (rg.ldH = [0, 0]), C = rg.ldG || (rg.ldG = [0, 0]); M[i] = H ? H.m : 0; C[i] = H && H.in ? 1 : 0; if (!H || H.m < .01) return [t, pole, grip];
  const bk = lerp(.25, .9, smooth(.1, .5, rg.ldS.q));   /* the elbow: out and down, and behind them as they push themselves up over the edge */
  const s = i ? 'R' : 'L', J = rg.J, R0 = rg.P['hR' + s], g = R0 ? sub(H.p, m3v(R0, gripAt(sub(J['ha' + s], J['wr' + s]), i, {r: LADG(H.g)}))) : H.p; rg.fcSet(i, H.cu ? .95 : .12, .08);
  return [mix3(t, g, H.m), mix3(pole, norm([lf[0] * sg * .55 - fw[0] * bk, -.8, lf[2] * sg * .55 - fw[2] * bk]), H.m), H.m > .35 ? H.g : grip];
}
const LADG = g => abs(g[1]) > .5 ? .034 : .025;   /* a pole is thicker than a rung */
const ladGrip = (e, i) => { const C = e.rig && e.rig.ldG, S = e.rig && e.rig.ldS; return C && C[i] && S ? {r: S.q > 0 || S.s + LADR * S.N > S.L.H - .1 ? .034 : .025} : null };

/* ---------- what is put away meanwhile: long things across the back, the rest at the belt, a flashlight clipped to the chest ---------- */
const ladLong = k => TWO[k] || POKE[k] || k == 'axe' || k == 'shotgun' || k == 'lmg' || k == 'bat';
function ladStow(e, P, k, i) {
  const f = norm([P.fw[0], 0, P.fw[2]]), l = norm(cross([0, 1, 0], f)), w = (e.ap && e.ap.h || 1), sd = i ? -1 : 1;
  if (k == 'flash') { const y = e.yaw + clamp(wrapA((e.look ?? e.yaw) - e.yaw), -1.1, 1.1), p = clamp(e.pitch || 0, -.9, 1.1), D = norm([sin(y) * cos(p), sin(p), cos(y) * cos(p)]); return {p: add(P.che, add(mul(f, .15 * w), add(mul(l, .10), [0, .07 * w, 0]))), g: D, up: [0, 1, 0]} }
  if (ladLong(k)) { const g = norm(add([0, 1, 0], mul(l, e.back ? .75 : -.55))); return {p: add(madd(P.che, f, -(e.back ? .21 : .165) * w), [0, -.12, 0]), g, up: mul(f, -1)} }
  const gun = k == 'revolver' || k == 'flaregun', r = mul(l, sd), g = norm(gun ? [f[0] * .12, -1, f[2] * .12] : add([0, 1, 0], add(mul(f, -.25), mul(r, .1)))); return {p: add(P.pel, add(mul(r, .19 * w), gun ? mul(f, .02) : mul(g, -.42))), g, up: null};
}
{ const f = heldProps; heldProps = (e, props) => {
  const rg = e.rig, P = rg && rg.w; if (e.mon || !P || !P.pel || !P.che || !P.fw || !(rg.ldP > 0) || e.state != 'ok') return f(e, props); const n0 = props.length; f(e, props); const w = smooth(0, 1, rg.ldP), own = e === CAMV.hide;
  const one = (it, i, light) => {
    if (!it || /rock|boulder/.test(it.k) && e.lad) return; const Q = ladStow(e, P, it.k, i), m = it.k == 'flash' || it.k == 'torch' ? it.k : meshOf(it), h = P['ha' + (i ? 'R' : 'L')], hg = P['gr' + (i ? 'R' : 'L')] || P.fw; let q = null; for (let j = n0; j < props.length; j++) if (props[j].m == m) { q = props[j]; break }
    if (e.lad) { if ((e.hold || [])[i]) return; const F = rg.ldF || (rg.ldF = {}), a = F[i] || (F[i] = [sub(h, P.pel), norm(hg)]), p = mix3(add(P.pel, a[0]), Q.p, w), g = norm(mix3(a[1], Q.g, w)); if (!own || !light && !ladLong(it.k)) props.push({m, p, q: Q.up ? dirQ(g, Q.up) : dirQ(g), ts: 1}); if (light && it.k == 'flash') { e.lp = madd(p, g, .16); e.ld = g } }
    else { rg.ldF = null; if (q && w > 0) q.p = mix3(q.p, Q.p, w * w) }
  };
  one(e.fh && e.lad ? e.tool : inHand(e), okL(e, 1) ? 1 : 0, 0); one(e.lt, 0, 1);
} }
{ const f = phUpOn; phUpOn = e => !e.lad && f(e) }
/* own eyes: going down from the top the view comes round with the body */
{ const f = readInput; readInput = e => { if (e && !e.mon) { const t = e.lad && e.lad.k == 3; if (t && e.ldy != null) IN.yaw += wrapA(e.yaw - e.ldy); e.ldy = t ? e.yaw : null } return f(e) } }

/* ---------- the creature ----------
   It goes up the same way, its hands on the poles, as it goes up a wall (88p), and hauls itself over the rail. */
function ladWallOf(L) {
  const G_ = L.G, p = ladAt(L, G_), H = L.H - G_, l = L.K.lean, c = WALLR / hypot(1, l); return {L, n: [L.n[0], L.n[2]], at: ladAt(L, G_, 1.35), t: {x: r2(p[0] - L.n[0] * c), z: r2(p[2] - L.n[2] * c), dy: r2(l * c), y: r2(G_), r: WALLR, H: r2(H), ov: 0, wl: 3, sp: -1, lx: -L.n[0] * l, lz: -L.n[2] * l}, in: (([x, z]) => [x, z])(pW(L.P, 0, 0)), Y: L.H};
}
/* (somebody's own, with Use, as at any wall; the computer's comes by WAYS.ladder) */
{ const f = wallNear; wallNear = (m, R) => {
  if (!m.ai && !m.tool && m.state == 'ok') { let b = null; const d_ = dirOf(m.yaw); laddersAt(m.pos, L => { const W = ladWallOf(L), out = (m.pos[0] - L.T[0]) * L.n[0] + (m.pos[2] - L.T[2]) * L.n[2] - L.K.lean * (L.H - L.G), sd = (m.pos[0] - L.T[0]) * L.l[0] + (m.pos[2] - L.T[2]) * L.l[2]; if (out > -.2 && out < R + .8 && abs(sd) < 1.1 && abs(m.pos[1] - L.G) < 1.3 && d_[0] * L.n[0] + d_[2] * L.n[2] < -.3) b = W }); if (b) return b }
  return f(m, R) } }
const ladMon = m => { let b = 0; if (!m.tool && m.state == 'ok') laddersAt(m.pos, () => b = 1); return b ? (w => w && w.t.wl == 3 ? 1 : 0)(wallNear(m, 1.5)) : 0 };
/* on whose ladder or platform are they? */
const ladUnder = h => h.lad ? ladL(h) : ladUp(h.pos, .1);
WAYS.ladder = {
  can(m, A, h, X) { const L = ladUnder(h), W = L && ladWallOf(L); X.W = W; return W && h.pos[1] - L.G > 1.6 && roomFor(W.at) ? 3.3 : 0 },
  go(m, A, I, h, X) {
    const W = X.W; if (!W || !ladOf(W.L.P, W.L.j) || G.t - X.w0 > 9 || m.state != 'ok') return false; const d = dist2(W.at, m.pos), y = atan2(-W.n[0], -W.n[1]); if (d > .8 && !X.on) { go(m, I, W.at, d > 4, .4); A.wy = atan2(I.mx, I.mz); return true } X.on = 1; if (d > 2) { X.on = 0; return true }
    A.wy = y; A.wp = .5; I.mx = -W.n[0] * .6; I.mz = -W.n[1] * .6; I.run = 0; if (abs(wrapA(m.yaw - y)) > .5) return true; wallLatch(m, W); A.up = 0; return false;
  }
};
/* somebody up there and it after them: now and then it climbs, else it takes the legs away (88g perchHunt) */
{ const f = perchHunt; perchHunt = (m, A, I, h, face, set) => {
  if (m.ground && !m.tool && A.mode == 'strike') { const L = ladUnder(h); if (L) { let X = A.ldX; if (!X || X.i != L.P.id || G.t - X.w0 > 16) { X = A.ldX = {i: L.P.id, w0: G.t, up: r01() < .55 && WAYS.ladder.can(m, A, h, X = {}) ? 1 : 0}; X.W = ladWallOf(L) } if (X.up) { if (WAYS.ladder.go(m, A, I, h, X)) { A.why = 'way ladder'; return true } X.up = 0 } } }
  return f(m, A, I, h, face, set) } }

/* ---------- people the game plays ----------
   They go up for something that lies there, and down again when they have it or it is gone. */
function ladAI(e, I, dt) {
  const A = e.ai, it = A.goal && A.goal.k == 'item' && A.goal.it, L = ladL(e); if (e.state != 'ok') return;
  if (L) { I.mx = I.mz = 0; I.use = I.atk = I.thr = I.run = 0; A.ldT = (A.ldT || 0) + dt; I.fw = A.ldU ? 1 : -1; I.jump = A.ldT > 20 ? 1 : 0; A.wdg = null; A.nogo = -99; A.wp = 0; if (e.lad.k < 3) A.wy = atan2(-L.n[0], -L.n[2]); if (it) { A.goal.nr = 0; A.gt = max(A.gt, G.t + 5) } return }
  const U = e.ground && ladUp(e.pos);
  if (U) {
    A.wdg = null; A.nogo = -99; I.jump = 0; if (I.use || e.use || e.act) { I.mx = I.mz = 0; A.upT = -1.2; return } if (it && G.items.includes(it) && ladUp(it.p) === U) { A.gt = max(A.gt, G.t + 1.5); const x = it.p[0] - e.pos[0], z = it.p[2] - e.pos[2], d = hypot(x, z); I.mx = d > .35 ? x / d * .6 : 0; I.mz = d > .35 ? z / d * .6 : 0; I.run = 0; return }
    A.upT = (A.upT || 0) + dt; if (A.upT < 0) { I.mx = I.mz = 0; return } const th = A.threat, near = th && G.t - th.t < 6 && dist2(th.p, e.pos) < 30 && !(dist2(th.p, e.pos) < 5 && th.p[1] > U.H - 2); if (near && A.upT < 25) { I.mx = I.mz = 0; I.run = 0; I.stance = 1; return }
    const x = U.end[0] - e.pos[0], z = U.end[2] - e.pos[2], d = hypot(x, z); I.run = 0; I.stance = undefined; I.crouch = 0; if (d > .3) { I.mx = x / d * .7; I.mz = z / d * .7 } else { I.mx = I.mz = 0; if (ladCan(e) && !ladBusy(e, U, U.H - 1)) { A.ldU = 0; A.ldT = 0; ladStart(e, U, 1) } } return;
  }
  A.upT = 0; if (!it || A.goal.lt) return; const T = ladUp(it.p); if (!T) return; if (legs(e) < 2 || !arms(e) || e.lt && e.lt.k == 'torch' && arms(e) < 2) { aiBad(A, it.id, 300); A.goal = null; return }
  const d = dist2(e.pos, T.foot); if (d < 3) A.goal.nr = 0; if (d < .55 && ladCan(e) && !ladBusy(e, T, T.G)) { A.ldU = 1; A.ldT = 0; A.gt = max(A.gt, G.t + 14); ladStart(e, T, 0); I.mx = I.mz = 0; I.use = 0; return }
  const out = (e.pos[0] - T.foot[0]) * T.n[0] + (e.pos[2] - T.foot[2]) * T.n[2]; if (d < 1.8 && out > -.4) { I.mx = (T.foot[0] - e.pos[0]) / d; I.mz = (T.foot[2] - e.pos[2]) / d; I.run = 0; I.use = 0 }
}
{ const f = aiThink; aiThink = (e, dt) => { const I = f(e, dt); if (!e.mon) ladAI(e, I, dt); return I } }
/* the way to something up there: round to the front of it, and to the foot of the ladder */
{ const f = via; via = (e, T) => {
  const g = !e.mon && e.ai && e.ai.goal; if (g && g.it && g.it.p && !e.lad && abs(T[0] - g.it.p[0]) + abs(T[2] - g.it.p[2]) < .01 && e.pos[1] < T[1] - 1.5) { const L = ladUp(g.it.p); if (L) { const x = e.pos[0] - L.T[0], z = e.pos[2] - L.T[2], out = x * L.n[0] + z * L.n[2], sd = x * L.l[0] + z * L.l[2]; if (out < .9 && hypot(x, z) < 6) { const s = sd < 0 ? -1 : 1; return f(e, [L.T[0] + L.n[0] * (abs(sd) > 1.6 ? 1.8 : -.6) + L.l[0] * s * 2.2, L.G, L.T[2] + L.n[2] * (abs(sd) > 1.6 ? 1.8 : -.6) + L.l[2] * s * 2.2]) } return f(e, [...L.foot]) } }
  return f(e, T) } }
