/* ===== The Pale One's sight: sound made visible (39b-monsters, docs/work/monsters.md) =====
   The Pale One barely sees by light: a dim grey shell of the world a few metres round it, and bright lights as
   smudges. What it "sees" is sound. Every noise starts a wave that spreads out from where it was made and lights
   whatever it washes over (ground, trunks, rocks, bodies) as it passes: footsteps, gunshots, voices, things
   dropped or thrown, doors, splashes, a fall. The louder the sound the further the wave runs. A quiet, slow, still
   person makes no waves and is all but invisible; a running one lights up with every step.
   Its own clicks (the sight key) send out a wave that shows it the woods round it for a moment, and people hear
   them. Sounds out of view show as a glow at the edge of the screen on the side they came from (it hears far
   better, and knows exactly where a sound came from).
   It feels life too, while it keeps still and quiet: hearts beating close by, as a faint pulse (53c-life). Its own steps
   and blows shake the picture into dust and rings, and a loud noise close to it closes over it like haze.
   The waves are drawn in the composite pass (30-render CMF, uEcho): each one is a sphere in the world, the depth
   buffer gives the world point under every pixel, so a wave front is lit where it meets real geometry. */
const ECHO = {r: [], amb: 0, U: new Float32Array(64), I: new Float32Array(64), A: new Float32Array(24),
  Lf: new Float32Array(48), Lg: new Float32Array(48), M: new Float32Array(4), ph: new WeakMap(), zt: 0, vl: 0};
const ECHO_MAX = 16, ECHO_EDGE = 6, ECHO_LIFE = 12;
/* the touch button for its click: a mouth with sound rings going out (86-hud-touch tIc) */
IC.echo = '<circle cx="5.5" cy="12" r="2"/><path d="M10 8.6a4.8 4.8 0 0 1 0 6.8M13.4 5.6a9 9 0 0 1 0 12.8M16.8 2.8a13 13 0 0 1 0 18.4"/>';
/* per sound: [how far its wave runs (m), how bright, colour kind: 0 people, 1 gunfire, 2 the Pale One's own, 3 water, 4 a monster] */
const ECHO_SND = {
  scream: [60, 1, 0], shout: [48, .9, 0], hurt: [32, .8, 0], gasp: [14, .55, 0], sob: [12, .5, 0], grunt: [12, .5, 0], pant: [7, .35, 0],
  land: [30, .9, 0], fall: [24, .8, 0], bump: [12, .6, 0], thud: [22, .7, 0], clang: [34, .8, 0], stab: [16, .7, 0], crunch: [26, .9, 0],
  knock: [30, .8, 0], snap: [22, .75, 0], ignite: [10, .5, 0], snuff: [8, .45, 0], pick: [6, .45, 0], cloth: [5, .35, 0], rustle: [11, .55, 0],
  jump: [8, .5, 0], whoosh: [10, .5, 0], click: [8, .5, 0], rip: [24, .8, 0], tear: [24, .8, 0],
  splash: [26, .8, 3], swim: [10, .55, 3],
  roar: [46, .8, 2], growl: [14, .45, 2], pclick: [34, .85, 2], latch: [10, .5, 4], leap: [14, .6, 4], mswing: [10, .5, 4], mdown: [26, .7, 4]
};
/* footsteps: a crouched creep barely ripples, a walk a little, a run lights the woods round them */
const echoStep = v => v < .25 ? [3.2, .32, 0] : v < .7 ? [10, .6, 0] : [24, .9, 0];
function echoAdd(p, R, I, k) {
  if (!p || !(R > 0)) return;
  const r = ECHO.r;
  r.push({p: [p[0], p[1] + (k == 1 ? 0 : .3), p[2]], t0: T0, R, I, k, sp: k == 1 ? 70 : k == 2 ? 30 : 24 + R * .25});
  if (r.length > 40) r.shift();
}
/* every sound event (host and guests alike: fxHook sees them all) */
function echoEv(e) {
  if (!G.ents || G.phase == 'menu') return;
  if (e.type == 'shot') { echoAdd(e.p, 110, 1.3, 1); return }
  if (e.type != 'snd') return;
  const by = e.id != null ? G.ents.find(x => x.id === e.id) : null, me = G.me;
  let D = e.n == 'step' ? echoStep(e.v ?? 1) : e.n == 'mstep' ? [e.v > .5 ? 22 : 8, .7, 4] : ECHO_SND[e.n];
  if (!D) return;
  /* its own steps: walking, just enough to feel the ground under it; running, they wash out over everything round it */
  if (by && by === me && e.n == 'mstep') D = (e.v ?? 1) > .5 ? [15, .62, 2] : [4, .34, 2];
  echoAdd(e.p, D[0] * (e.n == 'step' ? 1 : min(1.4, .6 + .4 * (e.v ?? 1))), D[1], D[2]);
}
/* water: splashes, a plunge, wading and swimming (36-water-data waterEv) */
function echoWater(t, x, y, z, s) {
  const D = t == 'splash' || t == 'plunge' ? [14 + 22 * clamp(s ?? 1), .8, 3] : t == 'wade' || t == 'swim' ? [8, .5, 3] : null;
  if (D && G.ents && G.phase != 'menu') echoAdd([x, y, z], D[0], D[1], D[2]);
}
/* the faint life of the woods: now and then a trunk creaks or a branch ticks and the Pale One feels it */
function echoAmbient(dt, me) {
  ECHO.amb -= dt;
  if (ECHO.amb > 0) return;
  ECHO.amb = .9 + random() * 1.4;
  const a = random() * TAU, d = 8 + random() * 26, x = me.pos[0] + sin(a) * d, z = me.pos[2] + cos(a) * d;
  let best = null, bd = 1e9; treesNear(x, z, t => { const q = hypot(t.x - x, t.z - z); if (q < bd) { bd = q; best = t } });
  if (best && bd < 10) echoAdd([best.x, terrainH(best.x, best.z) + 2 + random() * 5, best.z], 5 + random() * 5, .28, 2);
}
/* is the Pale One's sight what we are looking through? (alive, playing as it) */
const echoOn = () => !!(G.me && isPale(G.me) && alive(G.me) && (G.phase == 'play' || window.__T && (G.phase == 'cut' || window.__ECHO)));   // __ECHO: tests draw it over the menu's woods
/* the hearts it feels, and the noise in its own head (53c-life): for the composite pass. Each heart: where, how bright right
   now (two beats close together, lub-dub, then a rest), and how far out its ring has gone */
function echoLife(S, me, dt) {
  const M = ECHO.M, F = ECHO.Lf, C = ECHO.Lg, s = messStep(me), calm = S_calm(), q = lifeClear(me);
  /* (slow when still, so the haze drifts; the dust runs only while it moves. Less motion: slower, and less of it) */
  ECHO.zt = (ECHO.zt + dt * (calm ? .35 : 1)) % 600;
  M[0] = clamp(s.own) * (calm ? .5 : 1); ECHO.vl = s.veil > ECHO.vl ? damp(ECHO.vl, s.veil, 11, dt) : s.veil; M[1] = smooth(0, 1, clamp(ECHO.vl)) * (calm ? .7 : 1);   // (never a flash: it closes over in a fifth of a second)
  M[2] = ECHO.zt; M[3] = calm ? .25 : 1;
  const L = []; if (q > .01) lifeNear(me, HEARTS.R, (x, l, d) => L.push([x, l, d]));
  L.sort((a, b) => a[2] - b[2]);
  let n = 0; const eye = [me.pos[0], me.pos[1] + 2, me.pos[2]];
  for (const [x, l, d] of L) {
    if (n >= ECHO_LIFE) break;
    let h = ECHO.ph.get(x); if (!h) ECHO.ph.set(x, h = {p: random(), wt: -9, w: 0, v: 0});
    h.p += dt * l.bpm / 60; if (h.p >= 1) h.p %= 1;
    if (T0 - h.wt > .3 || T0 < h.wt) { h.wt = T0; h.w = wallCut(eye, l.p) ? 0 : 1; if (h.v < .001) h.v = h.w * .01 }   // nothing comes through a building's wall
    h.v = damp(h.v, h.w, 6, dt);
    const b = x => x < 0 ? 0 : smooth(0, .045, x) * exp(-max(0, x - .045) * 8.5), beat = b(h.p) + .62 * b(h.p - .27) + b(h.p + 1);
    const I = pow(clamp(1 - d / HEARTS.R), 1.35) * l.k * q * h.v * (.2 + 1.15 * beat); if (I < .004) continue;
    F.set([l.p[0], l.p[1], l.p[2], I], n * 4); C.set([(x.mon ? .42 : l.r || .24) * (1 + .12 * beat), clamp(h.p / .62), l.k, x.mon ? 1 : 0], n * 4); n++;
  }
  return {uLN: n, uLf: F, uLg: C, uMs: M, uMe: me.pos};
}
const S_calm = () => !!S.calm;
/* the uniforms for the composite pass, from the waves alive now */
function echoU(S) {
  const on = echoOn() ? 1 : 0;
  if (!on) return {uEcho: 0, uEN: 0, uEAN: 0, uLN: 0};
  const me = G.me, r = ECHO.r, U = ECHO.U, I = ECHO.I, A = ECHO.A, dt = min(.1, max(0, T0 - (ECHO.lt ?? T0))); ECHO.lt = T0;
  echoAmbient(dt, me);
  for (let i = r.length - 1; i >= 0; i--) { const q = r[i], rad = (T0 - q.t0) * q.sp; if (rad > q.R * 1.15 || T0 < q.t0 - 1) r.splice(i, 1) }
  /* the strongest and nearest first when there are more than the pass can take */
  const L = r.map(q => [q, q.I / (1 + dist(q.p, S.cam) / 60)]).sort((a, b) => b[1] - a[1]).slice(0, ECHO_MAX);
  let n = 0;
  for (const [q] of L) {
    const rad = max(.01, (T0 - q.t0) * q.sp), u = rad / q.R, fade = pow(clamp(1 - u), 1.3) * smooth(0, .05, T0 - q.t0);
    U.set([q.p[0], q.p[1], q.p[2], rad], n * 4);
    I.set([q.I * fade, .35 + rad * .05, q.R, q.k], n * 4); n++;
  }
  /* out of view: an edge glow toward the sound, for a second or so after it */
  let na = 0; const D = S.dir || CAMV.D, Rt = S.right, Up = S.up;
  if (D && Rt && Up) for (const q of r) {
    if (na >= ECHO_EDGE || q.k == 2 || q.R < 6) continue;
    const age = T0 - q.t0; if (age > 1.4) continue;
    const w = sub(q.p, S.cam), d = len(w); if (d < 3 || d > q.R * 3.2) continue;
    const z = dot(w, D), x = dot(w, Rt), y = dot(w, Up);
    if (z > 0 && abs(x / z) < (CAMV.hx || .9) * .9 && abs(y / z) < (CAMV.hy || .6) * .9) continue;   // on screen: the wave itself shows it
    const l = hypot(x, y) || 1;
    A.set([x / l, y / l, q.I * smooth(1.4, .2, age) * clamp(1.4 - d / (q.R * 3.2)), q.k], na * 4); na++;
  }
  return {uEcho: on, uEN: n, uER: U, uEI: I, uEAN: na, uEA: A, ...echoLife(S, me, dt)};
}
/* sound events also feed the Pale One's AI ears (53b-pale-sense) and the monster's map (86c-monster-map) */
{ const base = fxHook; fxHook = e => { base(e); echoEv(e); paleEar(e); messEar(e); mapEv(e) } }
