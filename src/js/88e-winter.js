/* ===== Winter, as it is played =====
   What the season changes for bodies (docs/work/seasons.md, How it plays). The numbers of summer are never touched: every
   piece here asks season() and leaves at once. Snow is worked out by 20c, ice by 20e; this decides what they do. */

/* ---------- pond ice: it bears a person, not a quarter of a tonne ---------- */
/* a hole breaks for everybody. {type: 'snag', h: 1, x, z, r} (natEv, 88) */
function iceHoleEv(x, z, r) {
  if (!iceBreak(x, z, r)) return; const y = waterAt(x, z); if (y == null || typeof sfx != 'function') return;
  sfx('icec', [x, y, z], .7 + .4 * r); waterSplash(x, y, z, .25 * r, 0, 0);
  if (G.me && r > 1) FX.shake = max(FX.shake, .35 * exp(-hypot(x - G.me.pos[0], z - G.me.pos[2]) / 12));
  for (let i = 0; i < 6 + 6 * r; i++) { const a = random() * TAU, q = random() * r; part({p: [x + cos(a) * q, y + .05, z + sin(a) * q], v: [cos(a) * 1.5 * random(), 1 + 2 * random(), sin(a) * 1.5 * random()], g: 9, life: .7, s: .02 + .04 * random(), gr: 0, t: 4, c: [.3, .34, .38, .8]}) }
}
function iceOpen(x, z, r) { for (const h of WICE.h) if (hypot(x - h[0], z - h[1]) + r * .55 < h[2]) return; emit('snag', {h: 1, x: r2(x), z: r2(z), r: r2(r)}) }
/* host, every step of everyone near frozen water */
function pondStep(e, dt) {
  const [x, , z] = e.pos, M = e.mon;
  if (e.ground && e.kind == 'ice') {
    if (!M) { /* it lets you know */ if (hypot(e.vel[0], e.vel[2]) > 3 && !(e.icT > G.t)) { e.icT = G.t + 2.5 + random() * 5; emit('snd', {n: 'icec', p: e.pos, v: .22}) } return }
    /* the creature: a crack under the first step, through at the second */
    e.icw = (e.icw || 0) + dt * (1 + .12 * hypot(e.vel[0], e.vel[2])) + (e.lgv < -3 ? .5 : 0); if (!(e.icT > G.t)) { e.icT = G.t + .3; emit('snd', {n: 'icec', p: e.pos, v: .6 + e.icw}) }
    if (e.icw > .45) { e.icw = 0; iceOpen(x, z, 2.1) }
    return;
  }
  e.icw = 0;
  /* whoever is in the water breaks the edge in front of them; a swimmer never ends up under the ice */
  if (e.wL == null || !(e.wsw || e.wd > .3)) return; const o = waterSample(x, z, WAo, 0); if (!o || o.k != 2) return;
  if (iceHoleAt(x, z) < (M ? 1.5 : .8)) { const l = hypot(e.vel[0], e.vel[2]) || 1; iceOpen(x + e.vel[0] / l * .4, z + e.vel[2] / l * .4, M ? 2 : 1.15) }
}
{ const f = hunterStep; hunterStep = (e, I, dt) => { f(e, I, dt); if (SEA.n == WINTER && !e.out) pondStep(e, dt) } }
{ const f = monsterStep; monsterStep = (m, I, dt) => { f(m, I, dt); if (SEA.n == WINTER) pondStep(m, dt) } }
{ const f = natEv; natEv = e => e.h ? iceHoleEv(e.x, e.z, e.r) : f(e) }
/* the shelf along a bank goes under whoever wades there: each page for itself, it is only a look */
{ const f = spansFx; spansFx = dt => { f(dt); if (SEA.n != WINTER || !G.ents || !(dt > 0)) return; for (const e of G.ents) if (e.wL != null && e.wd > .06 && !(e.shT > T0)) { e.shT = T0 + .15; const o = waterSample(e.pos[0], e.pos[2], WAo, 0); if (o && o.k != 2 && o.out > -4) iceBreak(e.pos[0], e.pos[2], e.mon ? 1 : .55) } } }
/* who joins late gets the holes with the bridges (72-netsync) */
{ const f = spansPack; spansPack = () => { const o = f(); if (SEA.n == WINTER) o[4] = WICE.h.filter(h => { const w = waterSample(h[0], h[1], WAo, 0); return w && w.k == 2 }).map(h => [r2(h[0]), r2(h[1]), r2(h[2])]); return o } }
{ const f = spansUnpack; spansUnpack = X => { f(X); if (SEA.n == WINTER) for (const h of X && X[4] || []) iceBreak(...h) } }

/* ---------- the sound of it ---------- */
/* what a foot lands on: snow deeper than a finger crunches, less than that is frozen ground */
const winStep = e => e.kind == 'earth' && snowQ(e.pos[0], e.pos[2]) > .03 ? 'snow' : e.kind;
/* no insects: wind, and now and then ice at work on the water, or a branch letting go of its load (60-audio audioTick) */
function winterAir(dt, p, A, ro) {
  if (random() < dt * .03) { let b = null, d = 90; for (const P of PONDS) { const q = hypot(P.x - p[0], P.z - p[2]); if (q < d) { d = q; b = P } } if (b) sfx('icec', [b.x + (random() - .5) * b.R, b.L, b.z + (random() - .5) * b.R], .9 + random()) }
  if (random() < dt * .035 * (1 - .8 * ro)) sfx('snslump', A(9 + random() * 24, 4), .5 + .5 * random());
}
