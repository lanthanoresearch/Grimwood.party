/* ===== The cold =====
   Only in winter (19-season), in every mode, and nowhere else: in summer nobody
   has any cold in them (owner messages 255 to 258). One number per person, e.cold: 0 warm, about .35 the first
   shivers, 1 chilled through, 1.25 the most. The host keeps it (coldStep); a player's own page works out its own the same way
   (coldFx) and takes the host's once it shows (88 packCross), so that everyone sees who is cold.
   Nothing ever says so in words. It shows: breath, shivering, a paler view, frost growing in from the edges, sound going
   dull, legs and breath giving out. Chilled through and still away from any warmth, life runs out over some minutes, and
   they sink down: no blood, no wound, no cry.
   What stops it: being inside, out of the wind. What warms: any fire, a burning torch (in the hand, beside somebody's, or lying there), and what holds it off: to keep moving (jumping most of all), and what they wear, their body and their points (39w). */
const COLD = {
  t: 670, hardT: 410,          // seconds from warm to chilled through, standing in still air in a plain shirt (39w coldRate); the second in the modes that are about it
  walk: .62, run: .5,          // moving makes your own heat
  jump: 8, jumpTo: 0,          // jumping: heat at its most, in the measure of coldRate (39w); it can bring the cold right down
  half: .3,                    // out of the wind, but not inside
  wetIn: .3,                   // wet clothes inside: slowly, until they are dry, and never so far that it kills
  soak: 50,                    // seconds in icy water until it is deep in you (.8)
  die: .4,                     // life a second once chilled through
};
const winterOn = () => season() == WINTER;
const coldOn = () => winterOn();
/* the modes that are about it: Survive the night, and Last man standing without a monster (55b lastCold) */
const coldHard = () => !!modeOf().cold || lastCold();

/* ---------- what warms you: the one place that knows (owner messages 280, 286) ---------- */
/* Around any fire you get better, never worse; the bigger it is and the nearer you are, the faster. Everything that burns, as lists
   of [x, y, z, size]: size 1 (or none) is a camp fire, .5 a small one, 2 a big one. More kinds of fire: WARMS.push(() => [...]).
   A storm lantern at a place to search is a very small one */
const FIRE = {heat: 18, R: 3, more: 4, least: .35};   // heat: right by a camp fire, in the measure of coldRate (39w: 1 is what an average person loses); how far it reaches: R + more * size; least: the part of a fire's warmth that gets through whatever the weather
const WARMS = [() => FIRES().map(fireP), () => { const S = G.md && curStage(); return S && S.T ? S.T.filter((x, i) => !G.md.d[i] && x.k != 'reach' && x.k != 'board').map(x => [...lanternAt(x).L, .08]) : [] },
  /* the ones somebody made (54d): as big as they burn; what only glows warms who is right by it */
  () => mfAll().filter(f => mfState(f) > 0).map(f => [...f.p, mfState(f) == 2 ? .3 + .35 * mfSize(f) : .12])];
const warmFires = () => WARMS.flatMap(f => f());
const isLit = t => !!t && (t.k == 'torch' || t.k == 'flare') && !!t.lit && t.fuel !== 0;
/* what all of it gives somebody here, in the measure of coldRate: fires, and burning torches and hand flares: their own, somebody's
   beside them, one that lies or stands burning. Out, burnt out or a flashlight: nothing */
const heatAt = h => fireHeat(h) + flameHeat(h);
function fireHeat(h) {
  const P = h.pos; let f = 0;
  for (const p of warmFires()) { const k = p[3] ?? 1, R = FIRE.R + FIRE.more * k, x = p[0] - P[0], z = p[2] - P[2]; if (abs(x) < R && abs(z) < R && abs(p[1] - P[1]) < 3) f += FIRE.heat * k * (1 - smooth(R * .3, R, hypot(x, z))) }
  return f;
}
function flameHeat(h) {
  const P = h.pos, W = WARMTH; let s = isLit(h.lt) ? 1 : isLit(h.fh) ? W.flare : 0;
  const by = (p, k) => { const x = p[0] - P[0], z = p[2] - P[2]; if (abs(x) < 2.4 && abs(z) < 2.4 && abs(p[1] - P[1]) < 2.2) s += k * (1 - smooth(1.2, 2.4, hypot(x, z))) };
  for (const o of G.ents) if (o !== h && !o.mon && isLit(o.lt)) by(o.pos, W.beside);
  for (const i of G.items) if (i.lit && !i.fly && isLit(i)) by(i.p, W.lying * (i.k == 'flare' ? W.flare : 1));
  return W.torch * min(1.3, s);
}
/* 2 by a fire, 1 with a burning torch, 0 */
const warmAt = h => fireHeat(h) > 1.6 ? 2 : heatAt(h) > .3 ? 1 : 0;
/* somebody whom the cold can get to does not give a flame away */
const needFlame = e => coldOn() && coldRate(insOf(e), WARMTH.snow) > 0;
/* the nearest campfire within R m: burning (lit=1) or dark (lit=0) */
function nearFire(p, R, lit = 1) {
  let b = null, bd = R; for (const r of REGL) if (r.t == 'camp' && !!campLit(r) == !!lit) { const d = hypot(r.x - p[0], r.z - p[2]); if (d < bd) { bd = d; b = r } }
  return b;
}
/* the nearest thing that burns within R m, whatever it is (not a mere lantern): its place */
function nearWarm(p, R) { let b = null, bd = R; for (const q of warmFires()) { if ((q[3] ?? 1) < .3) continue; const d = hypot(q[0] - p[0], q[2] - p[2]); if (d < bd) { bd = d; b = q } } return b }

/* ---------- out of the wind ----------
   2 inside: a building, the silo, the tent, a car; the cold stops there for everybody. 1 half: under a roof with open sides, in a
   house that has been torn open, under a car, behind a wall that takes the wind; it slows down a lot. 0 in the open */
function shelterOf(p) {
  if (siloIn(p)) return 2;
  for (const P of propsAt(p[0], p[2])) if (P.k == 'car' || P.k == 'pickup') { const [u, w] = pL(P, p[0], p[2]); if (abs(u) < .85 && abs(w) < 1.9) { const c = carShel(u, p[1] - P.y, w, P); if (c) return c } }
  const s = structAt(p[0], p[2]); if (!s) return 0; const [u, w] = toLoc(s, p[0], p[2]), y = p[1] - s.h, H = HOUSE[s.t];
  if (s.t == 'wreck') return carShel(u, y, w, s);
  if (s.t == 'camp') return tentUp(s) && abs(u) < TENT.w && abs(w) < TENT.l && y < tentRoof(u) ? 2 : 0;
  if (!H) return 0;
  if (abs(u) < H.w && abs(w) < H.l && y < lerp(H.top, H.h, abs(u) / H.w)) { const W = wallOf(s); return W && (W.rf && W.rf.length || W.holes && W.holes.filter(h => h.n < 100).length > 1) ? 1 : 2 }
  if (wxUnder(p)) return 1;
  /* a wall between them and the wind, close by */
  const d = WX.wd, [a, b] = toLoc(s, p[0] - d[0] * 3.5, p[2] - d[1] * 3.5); if (y > 2 || !segR(s)) return 0;
  for (const [x0, z0, x1, z1] of segR(s)) { const rx = a - u, rz = b - w, sx = x1 - x0, sz = z1 - z0, k = rx * sz - rz * sx; if (abs(k) < 1e-6) continue; const t = ((x0 - u) * sz - (z0 - w) * sx) / k, q = ((x0 - u) * rz - (z0 - w) * rx) / k; if (t > 0 && t < 1 && q >= 0 && q <= 1) return 1 }
  return 0;
}
/* in a car (the seats, between the doors), or on the ground under one */
const carShel = (u, y, w, P) => abs(u) > .85 || abs(w) > 1.9 ? 0 : y < .22 ? 1 : w > -1.25 && w < .75 && abs(u) < .7 && y < 1.4 ? carG(P) & 4 ? 1 : 2 : 0;
/* (looked up again when they have moved, and now and then) */
function shelterAt(h) { const c = h.shl, p = h.pos; if (c && abs(c[1] - p[0]) + abs(c[2] - p[2]) + abs(c[3] - p[1]) < .25 && c[4] > T0 && c[4] < T0 + 2) return c[0]; const s = shelterOf(p); h.shl = [s, p[0], p[2], p[1], T0 + .8]; return s }

/* ---------- how fast it comes and goes ---------- */
/* Last man standing without a monster (55b lastCold) is the one place where the cold always wins in the end, or it would never be
   over: it grows all night, and after ten minutes fires and roofs only slow it. By about a quarter of an hour the last of
   them give in, each at a time of their own (never two at once) */
const coldG = () => lastCold() ? G.t / 600 : 0;
const inIcy = h => (h.wd || 0) > .1 || h.wsw;
/* wet clothes, 0..1: from icy water at once, from sleet slowly; dry again in some minutes, sooner inside, soon by a fire */
function wetNext(h, dt) {
  const w = h.wet || 0; if (h.wsw || (h.wd || 0) > .5) return min(1, w + dt / 4); if (inIcy(h)) return max(w, min(.5, w + dt / 12));
  const S = shelterAt(h), r = S == 2 || wxUnder(h.pos) ? 0 : wxAt().r; if (r > .15 && w < r) return min(r, w + dt * r / 120);
  return w ? max(0, w - dt * (1 / (S == 2 ? 150 : 260) + min(1, heatAt(h) / FIRE.heat) / 45)) : 0;
}
/* a body at work, e.wk 0..1 (owner message 292). Real jumps count: off the ground upwards, a time in the air, and down again.
   One with breath to spare warms the most; without any there is no jump (40-sim). It wears off in some seconds */
function workStep(h, dt) {
  const up = !h.ground && h.vel[1] > 2.2 && h.state == 'ok' && !h.wsw && !inIcy(h);
  if (h.wkG && up) { h.wkA = 1e-6; h.wkE = .4 + .6 * smooth(8, 45, h.en) } else if (h.wkA && !h.ground) h.wkA += dt;
  if (h.ground && h.wkA) { if (h.wkA > .2 && h.state == 'ok') h.wk = min(1, (h.wk || 0) + .3 * h.wkE); h.wkA = 0 }
  h.wkG = h.ground; if (h.wk) h.wk = h.wk < .01 ? 0 : h.wk * exp(-dt / 6);
}
/* somebody's cold after dt more seconds: the one rule, for the host, everybody's own page and the AI */
function coldNext(h, dt) {
  const c = h.cold || 0, hard = coldHard(), g = coldG(), own = g ? .92 + .16 * hsh(h.id, 7, 3) : 1, T = hard ? COLD.hardT : COLD.t;
  if (inIcy(h)) return min(1.25, c + (c < .8 ? dt / COLD.soak * (h.wsw ? 1.6 : .5 + min(1, h.wd * 1.5)) : dt / 200));
  /* what they lose: by the weather, wet clothes, and how warm a person they are (39w). Less than their body makes: it goes again */
  const v = hypot(h.vel[0], h.vel[2]), W = wxAt(), S = shelterAt(h), wet = (h.wet || 0) > .3, f = heatAt(h);
  const r = coldRate(insOf(h), (S ? 1 : 1 + .25 * W.sn + .2 * W.w) * (wet ? 1.5 : 1) * (1 + g));
  let lose = r <= 0 ? r : r * own * (v > 3 ? COLD.run : v > .6 ? COLD.walk : 1);
  /* a body at work makes its own heat: running warms, walking warms a little; standing still does not (owner) */
  if (r > 0) { if (v > 3) lose -= COLD.jump * .22; else if (v > .6) lose -= COLD.jump * .08 }
  if (g > 1 && (f > .3 || S == 2)) return clamp(c + dt * own * (g - 1) / 60, 0, 1.25);
  if (f > .3) return max(0, c - dt / T * max(f - lose, f * FIRE.least));
  if (h.wk && g <= 1) {   // jumping: a little comes back, down to jumpTo and no further; below that it only holds the cold off
    const q = (S == 2 ? wet ? lose * COLD.wetIn : min(0, lose) : lose > 0 && S ? lose * COLD.half : lose) - COLD.jump * h.wk, n = c + dt / T * q;
    return clamp(q < 0 ? max(0, n) : n, 0, 1.25);
  }
  if (S == 2) return lose <= 0 ? max(0, c + dt / T * lose) : wet && c < .9 ? min(.9, c + dt / T * lose * COLD.wetIn) : c;
  return clamp(c + dt / T * (lose > 0 && S ? lose * COLD.half : lose), 0, 1.25);
}
/* the host, every step (55-modes modeStep) */
function coldStep(h, dt) {
  const c0 = h.cold || 0; h.wet = wetNext(h, dt); workStep(h, dt); h.cold = coldNext(h, dt);
  if (h.cold > .3) { const m = coldCap(h); if (h.en > m) h.en = max(m, h.en - 30 * dt); if (h.cold > .5 && !(h.cdT > G.t)) { h.cdT = G.t + 5 + random() * 9; emit('snd', {n: 'gasp', p: h.pos, id: h.id, v: .12 + .16 * smooth(.5, 1, h.cold)}) } }
  /* (inside, or getting better by a fire, nobody dies of it) */
  if (h.cold >= 1 && h.cold >= c0 && (shelterAt(h) < 2 || coldG() > 1) && h.state != 'dead' && !h.kst) { const grip = h.state == 'held' || h.state == 'pinned'; h.life = max(grip ? .1 : 0, h.life - COLD.die * (1 + coldG()) * dt); if (h.life <= 0) coldDie(h) }   // (whoever is in the creature's hands is the creature's)
}
/* cold deep in somebody, 0..1, from k up */
const coldIn = (e, k = .45) => e.cold > k && !e.mon ? smooth(k, 1.05, e.cold) : 0;
/* it takes your breath: chilled through, you have two thirds of it */
const coldCap = e => enMax(e) * (1 - .34 * coldIn(e));
/* and your legs */
{ const f = wadeMul; wadeMul = (e, run) => { const v = f(e, run); return e.cold > .45 && !e.mon ? v * (1 - (run ? .26 : .16) * coldIn(e)) : v } }
/* no life comes back into someone frozen: warm up first */
{ const f = healthStep; healthStep = (e, dt, bleed) => { if (e.cold > .8) { e.regen = 0; return } f(e, dt, bleed) } }

/* ---------- the end of it ---------- */
/* they sink down where they are, and lie there: nothing struck them. */
function coldDie(h) {
  const g = h.gore || 0; h.by = h.use = h.act = h.useP = h.seat = null;
  for (const s of ['tool', 'lt']) if (h[s]) { const it = dropItem(h, s, [h.vel[0] * .4, 0, h.vel[2] * .4]); if (it) it.w = .8 }
  h.crouch = h.prone = h.aim = false; h.state = 'dead'; h.wsw = 0; h.deadDir = 1; lvLimp(h); h.how = h.lastHow = 'cold'; h.vel = h.vel.map(v => v * .4); h.gore = g;
  emit('dead', {id: h.id, p: [...h.pos], how: 'cold'}); emit('snd', {n: 'cloth', p: h.pos, v: .4});
}
/* the life somebody's body shows: what the cold took does not bleed and is not red. Every page for itself (coldSee) */
const lifeSeen = e => e.frz ? maxLife(e) : e.life;
function coldSee(e) {
  if (e.mon) return; const hurt = (e.gore || 0) + (e.wound ? e.wound.reduce((a, b) => a + b, 0) : 0);
  if (e.cold >= 1 || e.how == 'cold' && e.state == 'dead') { if (!e.frz && hurt < .35) { e.frz = 1; e.frzG = hurt } }
  if (e.frz && (hurt > e.frzG + .08 || alive(e) && e.cold < .9 && e.life > maxLife(e) * .38)) e.frz = 0;
}
/* frost on somebody, 0..1: on the hair, the shoulders, the clothes; it whitens those who lie there dead of it (34e snowOn) */
const frostOn = e => e.how == 'cold' && e.state == 'dead' ? .3 + .35 * smooth(3, 40, e.deadT || 0) : .3 * smooth(.75, 1.2, e.cold || 0);

/* ---------- this page: what you see and hear of your own cold ---------- */
/* f: how far the frost has grown in, 0..1.3; p: how pale the view is; q: how dull it sounds */
const COLDV = {f: 0, p: 0, q: 0, lp: null, tex: null, asp: 0, w: 0, wt: 0};
/* how far in it is for somebody this cold: a breath at the very edge at first, a narrow rim (a tenth of the picture) at .9, and it
   closes in only past 1, where the cold takes life. A flame melts it at once, long before they are warm again: w, the heat they get */
const frostFor = (c, w) => (.42 * smooth(.35, .9, c) + .62 * smooth(.92, 1.22, c)) * lerp(1, .4, smooth(.8, 3, w)) * lerp(1, .4, smooth(3, 9, w));
function coldFx(dt) {
  const me = G.me, on = coldOn() && me && !me.mon && G.phase == 'play';
  if (!on) { if (COLDV.f || COLDV.q) { COLDV.f = COLDV.p = COLDV.q = COLDV.w = COLDV.wt = 0; coldEar() } return }
  if (!G.host && alive(me) && !G.winner) { me.wet = wetNext(me, dt); workStep(me, dt); me.cold = coldNext(me, dt) }
  for (const e of G.ents) coldSee(e);
  if (alive(me) && (COLDV.wt -= dt) <= 0) { COLDV.wt = .3; COLDV.w = heatAt(me) }
  const c = alive(me) ? me.cold || 0 : 0, gone = !alive(me) && me.how == 'cold', dT = me.deadT || 0;
  const f = gone ? 1.35 * smooth(9, 5, dT) : frostFor(c, COLDV.w) * (1 + .04 * smooth(.8, 1.1, c) * sin(T0 * .8)), p = gone ? smooth(9, 5, dT) : smooth(.35, 1.1, c), k = dt ? 1 : 0;
  COLDV.f = k ? damp(COLDV.f, f, gone ? .5 : f < COLDV.f ? .35 : .9, dt) : f; COLDV.p = k ? damp(COLDV.p, p, .6, dt) : p; COLDV.q = k ? damp(COLDV.q, gone ? smooth(9, 5, dT) : smooth(.6, 1.15, c), .6, dt) : 0;
  coldEar();
}
/* everything you hear goes duller: one filter behind the master volume, put in the first time it is needed */
function coldEar() {
  const c = AU.ctx; if (!c || !AU.m || !AU.k) return;
  if (!COLDV.lp) { if (COLDV.q < .02) return; const l = COLDV.lp = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = .4; l.frequency.value = 20000; AU.m.disconnect(); AU.m.connect(l); l.connect(AU.k) }
  const hz = 20000 * exp(-3.1 * COLDV.q); if (abs(hz - (COLDV.hz || 0)) > 40) { COLDV.hz = hz; COLDV.lp.frequency.setTargetAtTime(hz, c.currentTime, .3) }
}
/* hands and head that will not keep still: a fine tremble of the view, in bursts, gone when there is nothing left to shiver with */
function coldSway(D, me) {
  const c = me && !me.mon && alive(me) && S.shake > 0 && !G.winner ? me.cold || 0 : 0; if (c < .4) return D;
  const s = smooth(.4, .95, c) * (1 - .5 * smooth(1, 1.2, c)) * (.25 + .75 * smooth(-.1, .8, sin(T0 * 1.25))) * .0021 * S.shake; return norm(add(D, [sin(T0 * 61) * s, sin(T0 * 53 + 1) * s, sin(T0 * 57 + 2) * s]));
}

/* ---------- the frost on the view ---------- */
/* ice on the view, the way it sits on a cold window: many small crystals side by side, each a fan of hair-fine needles round its
   own seed, a grainy rime between them, milky at the edge. Red: how thick the ice is; green: how early it gets there (1 the edge itself) */
function* frostPix(W, H, r, out) {
  const S_ = min(W, H), R = new Float32Array(4096), sm = new Float32Array(257); for (let i = 0; i < 4096; i++) R[i] = r(); for (let i = 0; i <= 256; i++) { const a = i / 256; sm[i] = a * a * (3 - 2 * a) }
  const at = (i, j) => R[i * 57 + j * 131 + (i * j & 63) * 7 & 4095];
  const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm[(x - i) * 256 | 0], v = sm[(y - j) * 256 | 0], p = at(i, j), q = at(i + 1, j), s = at(i, j + 1), t = at(i + 1, j + 1); return p + (q - p) * u + (s - p + (p - q - s + t) * u) * v };
  /* the seeds stand on a jittered grid: k cells to the short side */
  const grid = k => { const s = S_ / k, w = Math.ceil(W / s) + 6, h = Math.ceil(H / s) + 6, n = w * h, X = new Float32Array(n), Y = new Float32Array(n), I = new Float32Array(n); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = j * w + i; X[q] = i + .08 + .84 * r(); Y[q] = j + .08 + .84 * r(); I[q] = r() } return {s, w, h, X, Y, I} };
  const cell = (G, px, py, o) => {
    const x = px / G.s + 3, y = py / G.s + 3, i = clamp(x | 0, 1, G.w - 2), j = clamp(y | 0, 1, G.h - 2); let d1 = 99, d2 = 99, b1 = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1, q = (j + b) * G.w + i - 1; a <= 1; a++, q++) { const X = G.X[q] - x, Y = G.Y[q] - y, d = X * X + Y * Y; if (d < d1) { d2 = d1; d1 = d; b1 = q } else if (d < d2) d2 = d }
    o[0] = Math.sqrt(d1); o[1] = Math.sqrt(d2) - o[0]; o[2] = G.I[b1]; o[3] = Math.atan2(G.Y[b1] - y, G.X[b1] - x);
  };
  /* needles: rays round the seed, a little bent, a finer set over them */
  const ray = (C, n, s) => { const c = C[2], t = C[3] + 4 + c * 3 + C[0] * (c - .5) * 1.8, q = 1 - abs(2 * ns(t * n + c * 90, C[0] * s + c * 50) - 1), e = 1 - abs(2 * ns(t * n * 2.6 + c * 31, C[0] * s * 2 + 9) - 1); return .6 * q * q * q + .4 * e * e * e };
  const A = [0, 0, 0, 0], B = [0, 0, 0, 0], GA = grid(9), GB = grid(27);
  for (let y = 0; y < H; y++) {
    if (y % 2 == 0) yield;
    const ey = 1 - min(y, H - y) / (H * .5), ey2 = ey ** 2.4;
    for (let x = 0; x < W; x++) {
      const ex = 1 - min(x, W - x) / (W * .5), exx = ex ** 2.4, deep = max(0, 1 - Math.sqrt(exx * exx + ey2 * ey2)), k = 432 / S_;
      const wx = (ns(x * .035 * k, y * .035 * k) - .5) * 9 / k, wy = (ns(x * .035 * k + 40, y * .035 * k) - .5) * 9 / k, cl = ns(x * .012 * k + 5, y * .012 * k) - .5;
      cell(GA, x + wx, y + wy, A); cell(GB, x + wx * .4, y + wy * .4, B);
      const nA = ray(A, 7, 2.2), nB = ray(B, 3.4, 1.7), g = r();
      let t = .10 + .44 * nA + .34 * nB + .10 * g + (A[1] < .09 ? .16 * (1 - A[1] / .09) : 0); t *= .5 + .75 * clamp(1.15 - deep * 1.5 + cl * .5); if (g > .99) t += .45;   // (a grain that glints)
      /* from the edge in, each crystal in its own time, along its needles first */
      const i = (y * W + x) * 4; out[i] = 255 * clamp(t); out[i + 1] = 255 * clamp(1 - deep * 1.02 + (A[2] - .5) * .17 + (B[2] - .5) * .10 + (nA - .35) * .16 + cl * .14); out[i + 2] = 0; out[i + 3] = 255;
    }
  }
}
/* drawn once, a few rows at a time, with the rest of winter (30b); the last pass shows what the cold has reached so far, so it grows
   crystal by crystal, never like a picture faded in */
function* frostDraw(asp) {
  const W = asp >= 1 ? 768 : max(256, round(768 * asp)), H = asp >= 1 ? max(256, round(768 / asp)) : 768, out = new Uint8ClampedArray(W * H * 4);
  yield* frostPix(W, H, rng(83), out);
  COLDV.asp = asp; if (COLDV.tex) gl.deleteTexture(COLDV.tex); const t = COLDV.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
}
const scrAsp = () => { const w = canvas.clientWidth || 16, h = canvas.clientHeight || 9; return clamp(w / h, .4, 2.6) };
/* for the last pass (30-render FNF, its winter build; FROST_GLSL is in 20d). A screen turned on its side gets a new picture, a piece a frame */
function frostU() {
  const a = scrAsp(); if (COLDV.f > .02 && abs(a / (COLDV.asp || a) - 1) > .25 && !COLDV.g) COLDV.g = frostDraw(a); const t = performance.now(); while (COLDV.g && performance.now() - t < 3) if (COLDV.g.next().done) COLDV.g = null;
  return {uFrs: [COLDV.tex ? COLDV.f : 0, COLDV.p], uFrT: T(COLDV.tex || TNoise, 8)};
}
