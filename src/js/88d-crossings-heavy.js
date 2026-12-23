/* ===== What a log does under the creature, and thin ice =====
   A quarter of a tonne on a trunk: it bends, it groans at every step, and a thin one cracks and then breaks in the middle, for good,
   for everybody (a page that joins later gets it from spansPack). A thick one holds; but the creature is no rope dancer: it
   sways, and at a run it may go over the side.
   The ice: reaches of still water high in the wood where the shallows never warm up. A skin of ice along the banks breaks under
   any foot, and the water takes the strength out of you: you shiver, tire and stand less surely until you are out and warm.
   Events: {type: 'snag', l: log, b: 1, t} a log breaks at t; {type: 'snag', i, j, k: 1} a plate of ice. */

/* ---------- logs ---------- */
let LOGID = [];   /* every natural log by number (l.lid), the same on every page */
const LOG_THIN = .3, LOG_SOFT = .35;
/* (natBuild ends with this) */
function logIds() { LOGID = []; for (const l of RLOGS.concat(NLOGS)) { l.lid = LOGID.length; l.brk = 0; LOGID.push(l) } for (const N of NATS) if (N.k == 'snag') { N.l.lid = LOGID.length; N.l.brk = 0; LOGID.push(N.l) } }
/* it breaks at t of its length: two pieces that hang from their banks and meet in the bottom */
function logBreak(l, t, quiet) {
  if (!l || l.brk) return; l.brk = t; const q = rng((l.lid * 977 + 5) >>> 0);
  for (const L of [RLOGS, NLOGS]) { const i = L.indexOf(l); if (i >= 0) L.splice(i, 1) }
  for (const c of RCHUNK.values()) { const i = c.ends.indexOf(l); if (i >= 0) c.ends.splice(i, 1) } for (const c of chunks.values()) if (c.clogs) c.clogs = c.clogs.filter(o => o !== l);
  const at = (t, r) => { const p = mix3(l.a, l.b, t), w = waterAt(p[0], p[2]), g = terrainH(p[0], p[2]); return [p[0], min(p[1] - .3, max(g + r * .6, (w ?? -99) - .25)), p[2]] };
  for (const s of [0, 1]) {
    const a = s ? l.b : l.a, b = at(clamp(t + (s ? .02 : -.02), .15, .85), l.r), L = hypot(b[0] - a[0], b[2] - a[2]), r = l.r * (s ? .78 : 1);
    const h = { ...l, a: [...a], b, x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, l: L, r, yaw: atan2(b[0] - a[0], b[2] - a[2]), lid: -1, half: s + 1, br: null, sh: 0, _ps: null, R: null }; natTrim(h, q, l.wet || .2); h.v = l.v; h.sd = l.sd; h.st = h.st.slice(0, 2); NLOGS.push(h); natSolid(h, 1);
  }
  if (l.R) { l.R._nar = null; if (l.R._wx) l.R._wx.clear() } for (const g of GULLIES) if (g.ways.includes(l)) g.ways = g.ways.filter(w => w !== l);
  for (const p of [l.a, [l.x, 0, l.z], l.b]) bakeDirty(p[0], p[2]);
  if (G.host) for (const e of G.ents || []) { if (e.ai && e.ai.wx && e.ai.wx.key == 'l' + l.i) { e.ai.wx = null; e.ai.wck = 0 } if (e.ai && e.ai.gx) e.ai.gx = null }
  if (quiet) return; const m = mix3(l.a, l.b, t);
  if (G.host) for (const e of G.ents) if (!e.out && e.state == 'ok' && spSeg(l, e.pos[0], e.pos[2]) < l.r + .3 && abs(e.pos[1] - m[1] - l.r) < .8) { e.ground = false; if (e.mon) monTrip(e, [random() - .5, 0, random() - .5], .6); else { e.fallY = e.tbY = e.pos[1]; fall(e, 'stagger') } }
  if (typeof sfx == 'function') { sfx('crackb', m, 1.7); sfx('spfall', m, 1); if (G.me) FX.shake = max(FX.shake, .45 * exp(-dist(m, G.me.pos) / 12)); const w = waterAt(m[0], m[2]); if (w != null) waterSplash(m[0], w, m[2], .7, 0, 0);
    for (let i = 0; i < 12; i++) part({ p: [m[0] + (random() - .5), m[1], m[2] + (random() - .5)], v: [(random() - .5) * 3, random() * 2.4, (random() - .5) * 3], g: 6, life: .8, s: .015 + .025 * random(), gr: 0, t: 4, c: [.035, .025, .015, .95] }) }
}
/* the creature's step on one (host) */
function monOnLog(m, I, dt) {
  const b = m.ground && m.state == 'ok' ? logUnder(m) : null, l = b && b.l; if (!l || l.lid == null || b.h < .3) { m.onl = 0; return }
  m.onl = 1; const v = hypot(m.vel[0], m.vel[2]), mid = 1 - (2 * b.t - 1) ** 2, land = m.lgv < -4;
  /* thin wood: how much more it takes, on how far out it stands, how hard it comes down */
  if (l.lid >= 0 && l.r < LOG_SOFT) {
    l.st_ = (l.st_ || 0) + dt * mid * (1 + .15 * v) * (LOG_SOFT + .02 - l.r) / .1 * (m.lgn === l ? 1 : 0) + (land ? .8 * mid : 0); m.lgn = l;
    if (l.st_ > .7 && !(l.ck > G.t)) { l.ck = G.t + .5 + random() * .5; emit('snd', { n: 'crackb', p: m.pos, v: .5 + .3 * l.st_ }) }
    if (l.st_ > 1.6 && mid > .3) { const t = clamp(b.t, .25, .75); emit('snag', { l: l.lid, b: 1, t: r2(t) }); logBreak(l, t); return }
  }
  /* swaying: arms out, slower; over the side when it runs */
  const w = sin(G.t * 2.3 + m.id) * .6 + sin(G.t * 3.7) * .4, H = (l.r < LOG_THIN ? 1.3 : 1) * (1 + .4 * wetNow());
  m.bal = max(m.bal || 0, min(.8, (.22 + .1 * v) * H * (.45 + .55 * abs(w)))); m.balA = atan2(b.az, -b.ax) + (w < 0 ? PI : 0);
  if (v > 4.5 && random() < dt * .42 * H * smooth(4.5, 8, v)) { const s = w < 0 ? -1 : 1; m.ground = false; monTrip(m, [b.az * s, 0, -b.ax * s], .9) }
}
/* the bend of a log under whoever is on it, and its groans (every page; drawn from l.sh, 22c natBatch) */
const LOGL = new Set();
function logsFx(dt) {
  for (const e of G.ents) { if (e.out || e.kind != 'wood' && !e.mon || !e.ground || e.lfT > T0 && !e.lfl) continue; if (!(e.lfT > T0)) { e.lfT = T0 + .12; const b = logUnder(e); e.lfl = b && b.l && b.l.lid != null ? b : null }
    const b = e.lfl; if (!b) continue; const l = b.l, k = (e.mon ? 1 : .1) * (1 - (2 * b.t - 1) ** 2) * clamp((.52 - l.r) / .3) * min(1.4, l.l / 9); l.tg = (l.tg || 0) - .11 * k; LOGL.add(l);
    const f = floor((e.rig && e.rig.ph || 0) * 2), v = hypot(e.vel[0], e.vel[2]); if (v > .3 && f !== e.lgf) { e.lgf = f; l.shv = (l.shv || 0) - k * .5; if (e.mon ? random() < .75 : random() < .06) sfx('groanw', e.pos, e.mon ? .5 + .5 * k : .2) } }
  for (const l of LOGL) { l.shv = (l.shv || 0) + (((l.tg || 0) - (l.sh || 0)) * 90 - (l.shv || 0) * 6) * dt; l.sh = clamp((l.sh || 0) + l.shv * dt, -.22, .05); if (!l.tg && abs(l.sh) < .001 && abs(l.shv) < .01) { l.sh = l.shv = 0; LOGL.delete(l) } l.tg = 0 }
}
/* what an AI creature sees in a thin log: a bridge too weak for it (monMinds, 88) */
const logSpan = l => l._ps || (l._ps = { k: 'plank', x: l.x, z: l.z, s: sin(l.yaw), c: cos(l.yaw), hl: l.l / 2, hw: l.r, rot: 1, hp: 1, hp0: 1, f: 0, brk: 0, log: l });
function logsAt(x, z) { const o = []; solids(x, z, 2, c => { for (const l of c.clogs || []) if (l.nat && l.r < LOG_THIN && !l.half && !l.jam && spSeg(l, x, z) < l.r + 1.2) o.push(logSpan(l)) }); return o }

/* ---------- the cold shallows ---------- */
/* plates of ice along both banks of a slow reach (natBuild, 22c). N.pl: [x, z, r, turn, broken] */
/* only in a winter wood (docs/work/seasons.md): never ice beside green trees (owner, message 138). seaSet (19) switches it.
   Whole plates are part of the shelf of ice along the banks, which the water's shader draws (20e); one that breaks is a hole
   in that shelf with its pieces adrift in it */
const ICE = { on: 0 };
function iceBuild(add, seek_, busy, across, q) {
  if (!ICE.on) return;
  for (const Rv of RIVERS) {
    const i = seek_(Rv, i => { let s = 0; for (let j = i - 5; j <= i + 5; j++) { const k = clamp(j, 0, Rv.n - 1); if (busy(Rv, k, 7) || Rv.V[k] > 1.4 || max(Rv.WL[k], Rv.WR[k]) > 7.5) return null; s -= Rv.V[k] + Rv.D[k] * .8 } return s }); if (i == null) continue;
    const N = add({ k: 'ice', R: Rv, i, x: Rv.X[i], z: Rv.Z[i], yaw: atan2(-Rv.TZ[i], Rv.TX[i]), L: Rv.L[i], i0: max(0, i - 5), i1: min(Rv.n - 1, i + 5), pl: [] });
    for (let j = N.i0; j < N.i1; j++) for (const s of [-1, 1]) { const W = s > 0 ? Rv.WL[j] : Rv.WR[j]; for (let u = .35, k = 0; u < min(W * .75, 3.4) && k < 4; k++) { const r = .7 + q() * .7; if (q() < 1.1 - .8 * u / W) { const [x, z] = across(Rv, j, s * (W - u - r * .4), (q() - .5) * RSTEP); if (waterAt(x, z) != null) N.pl.push([x, z, r, q() * TAU, 0]) } u += r * .95 } }
  }
}
/* is (x, z) in water like that? */
function iceAt(x, z) { for (const N of NATS) if (N.k == 'ice' && abs(N.x - x) < 34 && abs(N.z - z) < 34) { const Rv = N.R; for (let j = N.i0; j <= N.i1; j++) if (hypot(Rv.X[j] - x, Rv.Z[j] - z) < max(Rv.WL[j], Rv.WR[j]) + 3) return N } return null }
/* host: plates break underfoot, the cold comes in and goes (e.chl 0..1) */
function iceStep(e, dt) {
  const inW = e.wL != null && (e.wd > .1 || e.wsw), I_ = inW && !e.out ? iceAt(e.pos[0], e.pos[2]) : null, N = I_ || inW && !e.out && SEA.n == WINTER;   // (all water is that cold in winter)
  if (I_) { for (const [j, p] of I_.pl.entries()) if (!p[4] && hypot(p[0] - e.pos[0], p[1] - e.pos[2]) < p[2] * .85) { p[4] = 1; emit('snag', { i: I_.id, j, k: 1 }); if (!e.mon && random() < .35) { e.bal = max(e.bal || 0, .4 + .3 * random()); e.balA = random() * TAU } } }
  if (e.mon) return; const was = e.chl || 0;
  if (N) { if (!was) emit('snd', { n: 'gasp', p: e.pos, id: e.id, v: .9 }); e.chl = min(1, was + dt / 22 * (e.wsw || e.state != 'ok' ? 2.4 : .5 + e.wd)) } else if (was) e.chl = max(0, was - dt / (warmAt(e) == 2 ? 9 : warmAt(e) ? 38 : 60));
  if (e.chl > .15) { e.en = max(0, e.en - dt * 2.6 * e.chl); if (!(e.chT > G.t)) { e.chT = G.t + 3 + random() * 5; if (e.chl > .45) emit('snd', { n: 'gasp', p: e.pos, id: e.id, v: .35 + .3 * e.chl }) } }
}
/* the plate goes: a crack, a little water, and the pieces drift apart (every page) */
function iceGo(N, j, quiet) { const p = N.pl[j]; if (!p) return; p[4] = 1; iceBreak(p[0], p[1], p[2] * .95); if (quiet) { p[5] = -99; return } p[5] = T0; const y = waterAt(p[0], p[1]); if (y == null) return; if (typeof sfx == 'function') { sfx('icec', [p[0], y, p[1]], .5 + .4 * p[2]); waterSplash(p[0], y, p[1], .16, 0, 0) } }
/* drawn by natBatch: whole plates, or three pieces that tilt and drift off */
function iceDraw(N, P) {
  for (const [x, z, r, a, b, t0] of N.pl) {
    const y = p => (waterAt(...p) ?? N.R.L[N.i]); if (!b) { continue }
    const t = min(1, (T0 - t0) / 6); if (t0 < -50 || t >= 1) { if (frac(x * 7.3) < .5) P('nt_ic1', [x + sin(a) * r * .5, y([x, z]) + .004, z + cos(a) * r * .5], qY(a), [r * .4, 1, r * .45], .4); continue }
    for (let k = 0; k < 3; k++) { const c = a + k * 2.09, d = r * (.42 + .5 * t), X = x + sin(c) * d, Z = z + cos(c) * d, tl = .32 * exp(-t * 5) * sin((T0 - t0) * 7 + k); P('nt_ic1', [X, y([x, z]) + .004 - .05 * t * (k ? 1 : 0), Z], _nqTilt(c, tl), [r * .5, 1, r * .56], frac(x + k * .3)) }
  }
}
const _nqTilt = (a, t) => { const f = [sin(a), t, cos(a)], z = norm(f), x = norm(cross([0, 1, 0], z)); return _nq(x, cross(z, x), z) };
/* the meshes: a round sheet (the shader, 30-render layer 32, eats its outline ragged and lets the water show through) */
function iceMeshes(M) {
  for (const v of [0, 1]) M('nt_ic' + v, m => { const n = 12, b = m.vt([0, 0, 0], [0, 1, 0], 0, 0, 1, 0, 32); for (let i = 0; i <= n; i++) { const a = i / n * TAU; m.vt([cos(a) * 1.2, 0, sin(a) * 1.2], [0, 1, 0], cos(a) * 1.2, sin(a) * 1.2, 1, 0, 32) } for (let i = 0; i < n; i++) m.i.push(b, b + i + 2, b + i + 1) });
}
/* the way it feels: slower to get your breath, less sure on your feet, shivering (the rig reads e.chl) */
{ const f = wadeMul; wadeMul = (e, run) => f(e, run) * (e.chl > .3 && run ? 1 - .22 * smooth(.3, 1, e.chl) : 1) }
{ const f = hunterStep; hunterStep = (e, I, dt) => { f(e, I, dt); iceStep(e, dt) } }
{ const f = monsterStep; monsterStep = (m, I, dt) => { m.lgv = m.vel[1]; f(m, I, dt); monOnLog(m, I, dt); if (m.wL != null) iceStep(m, dt) } }
{ const f = spansFx; spansFx = dt => { f(dt); if (dt > 0 && G.ents) logsFx(dt) } }
{ const f = natEv; natEv = e => { if (e.l != null) { if (!G.host) logBreak(LOGID[e.l], e.t); else logBreak(LOGID[e.l], e.t); return } if (e.k) { const N = NATS[e.i]; if (N && N.pl) iceGo(N, e.j); return } return f(e) } }
{ const f = spansPack; spansPack = () => { const o = f(); o.push(LOGID.filter(l => l.brk).map(l => [l.lid, l.brk]), NATS.filter(N => N.k == 'ice' && N.pl.some(p => p[4])).map(N => [N.id, N.pl.map(p => p[4] ? 1 : 0).join('')])); return o } }
{ const f = spansUnpack; spansUnpack = X => { f(X); for (const [i, t] of X && X[2] || []) logBreak(LOGID[i], t, 1); for (const [i, s] of X && X[3] || []) { const N = NATS[i]; if (N && N.pl) N.pl.forEach((p, j) => { if (s[j] == 1 && !p[4]) iceGo(N, j, 1) }) } } }
