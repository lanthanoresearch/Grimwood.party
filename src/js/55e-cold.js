/* ===== The cold =====
   Only in winter (19-season: December, January, February), in every mode, and nowhere else: in all other months nobody
   has any cold in them (owner messages 255 to 258). One number per person, e.cold: 0 warm, about .35 the first
   shivers, 1 chilled through, 1.25 the most. The host keeps it (coldStep); a player's own page works out its own the same way
   (coldFx) and takes the host's once it shows (88 packCross), so that everyone sees who is cold.
   Nothing ever says so in words. It shows: breath, shivering, a paler view, frost growing in from the edges, sound going
   dull, legs and breath giving out. Chilled through and still away from any warmth, life runs out over some minutes, and
   they sink down: no blood, no wound, no cry.
   What warms: a fire, a roof, a burning torch (in the hand, beside somebody's, or lying there), to keep moving; and what they wear, their body and their points (39w). */
const COLD = {
  t: 670, hardT: 410,          // seconds from warm to chilled through, standing in still air in a plain shirt (39w coldRate); the second in the modes that are about it
  walk: .62, run: .5,          // moving makes your own heat
  soak: 50,                    // seconds in icy water until it is deep in you (.8)
  die: .4,                     // life a second once chilled through
};
const winterOn = () => season() == WINTER;
const coldOn = () => winterOn();
/* the modes that are about it: Survive the night, and Last man standing without a monster (55b lastCold) */
const coldHard = () => !!modeOf().cold || lastCold();

/* ---------- what warms you: the one place that knows ---------- */
/* everything that burns and gives warmth, as lists of its places [x, y, z]. More kinds of fire: WARMS.push(() => [...]) */
const WARMS = [() => FIRES().map(fireP)];
const warmFires = () => WARMS.flatMap(f => f());
/* 2 by a fire, 1 with a burning torch in the hand, 0 */
function warmAt(h) {
  for (const p of warmFires()) if (abs(p[0] - h.pos[0]) < 3 && dist2(p, h.pos) < 7) return 2;
  return isLit(h.lt) ? 1 : 0;
}
/* what burning torches give somebody, in the measure of coldRate (39w): their own, somebody's beside them, one that lies or
   stands burning close by. Out, burnt out or a flashlight: nothing */
const isLit = t => !!t && t.k == 'torch' && !!t.lit && t.fuel !== 0;
function flameAt(h) {
  let s = isLit(h.lt) ? 1 : 0; const W = WARMTH, by = (p, k) => { const x = p[0] - h.pos[0], z = p[2] - h.pos[2]; if (abs(x) < 2.4 && abs(z) < 2.4 && abs(p[1] - h.pos[1]) < 2.2) s += k * (1 - smooth(1.2, 2.4, hypot(x, z))) };
  for (const o of G.ents) if (o !== h && !o.mon && isLit(o.lt)) by(o.pos, W.beside);
  for (const i of G.items) if (i.lit && !i.fly && isLit(i)) by(i.p, W.lying);
  return W.torch * min(1.3, s);
}
/* somebody whom the cold can get to does not give a flame away */
const needFlame = e => coldOn() && coldRate(insOf(e), WARMTH.snow) > 0;
/* the nearest campfire within R m: burning (lit=1) or dark (lit=0) */
function nearFire(p, R, lit = 1) {
  let b = null, bd = R; for (const r of REGL) if (r.t == 'camp' && !!campLit(r) == !!lit) { const d = hypot(r.x - p[0], r.z - p[2]); if (d < bd) { bd = d; b = r } }
  return b;
}
/* the nearest thing that burns within R m, whatever it is: its place */
function nearWarm(p, R) { let b = null, bd = R; for (const q of warmFires()) { const d = hypot(q[0] - p[0], q[2] - p[2]); if (d < bd) { bd = d; b = q } } return b }

/* ---------- how fast it comes and goes ---------- */
/* Last man standing without a monster (55b lastCold): it grows all night. After ten minutes no fire warms you any more, only
   slows it, and by about a quarter of an hour the last of them give in, each at a time of their own (never two at once) */
const coldG = () => lastCold() ? G.t / 600 : 0;
const inIcy = h => (h.wd || 0) > .1 || h.wsw;
/* somebody's cold after dt more seconds */
function coldNext(h, dt) {
  const c = h.cold || 0, w = warmAt(h), hard = coldHard(), g = coldG(), own = g ? .92 + .16 * hsh(h.id, 7, 3) : 1;
  let d;
  if (inIcy(h)) d = c < .8 ? dt / COLD.soak * (h.wsw ? 1.6 : .5 + min(1, h.wd * 1.5)) : dt / 200;
  else if (w == 2) d = g > 1 ? dt * own * (g - 1) / 60 : -dt / 18 * (1 - g);
  else {
    /* what they lose: by the weather, wet clothes, and how warm a person they are. Less than their body makes: it goes again */
    const v = hypot(h.vel[0], h.vel[2]), W = wxAt(), roof = wxUnder(h.pos), T = hard ? COLD.hardT : COLD.t, r = coldRate(insOf(h), (roof ? 1 : 1 + .25 * W.sn + .2 * W.w) * (h.wet > .3 ? 1.5 : 1) * (1 + g));
    const f = flameAt(h) * max(0, 1 - g);
    if (roof && !hard && !f) return c > .22 ? max(.22, c - dt / 150) : c;   // out of the wind: a hut is enough, but not where the cold is what it is about
    d = roof && !hard ? (c > .22 ? -dt / 150 : 0) : r <= 0 ? dt / T * r : dt / T * r * own * (roof ? .4 : v > 3 ? COLD.run : v > .6 ? COLD.walk : 1);
    d -= dt / T * f;
  }
  return clamp(c + d, 0, 1.25);
}
/* the host, every step (55-modes modeStep) */
function coldStep(h, dt) {
  h.cold = coldNext(h, dt);
  if (h.cold > .3) { const m = coldCap(h); if (h.en > m) h.en = max(m, h.en - 30 * dt); if (h.cold > .5 && !(h.cdT > G.t)) { h.cdT = G.t + 5 + random() * 9; emit('snd', {n: 'gasp', p: h.pos, id: h.id, v: .12 + .16 * smooth(.5, 1, h.cold)}) } }
  if (h.cold >= 1 && h.state != 'dead' && !h.kst) { const grip = h.state == 'held' || h.state == 'pinned'; h.life = max(grip ? .1 : 0, h.life - COLD.die * (1 + coldG()) * dt); if (h.life <= 0) coldDie(h) }   // (whoever is in the creature's hands is the creature's)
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
const COLDV = {f: 0, p: 0, q: 0, lp: null, tex: null, asp: 0};
function coldFx(dt) {
  const me = G.me, on = coldOn() && me && !me.mon && G.phase == 'play';
  if (!on) { if (COLDV.f || COLDV.q) { COLDV.f = COLDV.p = COLDV.q = 0; coldEar() } return }
  if (!G.host && alive(me) && !G.winner) me.cold = coldNext(me, dt);
  for (const e of G.ents) coldSee(e);
  const c = alive(me) ? me.cold || 0 : 0, gone = !alive(me) && me.how == 'cold', dT = me.deadT || 0;
  const f = gone ? 1.35 * smooth(9, 5, dT) : 1.12 * smooth(.3, 1.2, c) * (1 + .04 * smooth(.8, 1.1, c) * sin(T0 * .8)), p = gone ? smooth(9, 5, dT) : smooth(.35, 1.1, c), k = dt ? 1 : 0;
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
/* ice ferns growing in from the edges, drawn once (in small pieces, with the rest of winter: 30b). Red: how thick the ice
   is; green: how early it gets there (1 the edge itself). The last pass shows what the cold has reached so far, so the frost
   grows along its own branches, never like a picture faded in */
function* frostDraw(asp) {
  const W = asp >= 1 ? 768 : max(256, round(768 * asp)), H = asp >= 1 ? max(256, round(768 / asp)) : 768, a = document.createElement('canvas'); a.width = W; a.height = H;
  const g = a.getContext('2d'), r = rng(83), S_ = min(W, H); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.lineCap = 'round'; g.globalCompositeOperation = 'lighten';
  const deep = (x, y) => { const ex = min(x, W - x) / (W * .5), ey = min(y, H - y) / (H * .5); return clamp(1 - hypot(max(0, 1 - ex) ** 2.2, max(0, 1 - ey) ** 2.2)) };   // 0 at the edge, 1 in the middle
  const seg = (x, y, X, Y, w, b) => { const e = 1 - clamp(deep((x + X) / 2, (y + Y) / 2) * 1.02); g.strokeStyle = `rgb(${b * 255 | 0},${e * 255 | 0},0)`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke() };
  /* a feather of ice: a stem that bends, with straight barbs at the same angle on both sides, and barbs on those */
  const fern = (x, y, t, l, w, b, dep) => {
    const n = max(4, l / (dep ? 5 : 7) | 0), bend = (r() - .5) * (dep ? .25 : .9), ang = .82 + .25 * r();
    for (let i = 0; i < n; i++) {
      const s = l / n, X = x + cos(t) * s, Y = y + sin(t) * s, q = 1 - i / n; seg(x, y, X, Y, w * (.35 + .65 * q), b * (.6 + .4 * q));
      if (i > 0 && (dep < 1 || i % 2 && dep < 2 && l > 26)) for (const k of [-1, 1]) if (r() < .92) { const L = l * (dep ? .26 : .30) * (.35 + .65 * sin(PI * min(1, .15 + q))) * (.75 + .5 * r()); if (dep || L < 14) seg(X, Y, X + cos(t + k * ang) * L, Y + sin(t + k * ang) * L, max(.7, w * .45), b * .75); else fern(X, Y, t + k * ang, L, w * .5, b * .85, dep + 1) }
      x = X; y = Y; t += bend / n + (r() - .5) * .06;
    }
  };
  /* a milky skin of ice under them, thickest at the edge */
  for (let i = 0; i < 260; i++) { if (i % 40 == 0) yield; const s = r() < W / (W + H), x = s ? r() * W : r() < .5 ? 0 : W, y = s ? r() < .5 ? 0 : H : r() * H, R = S_ * (.05 + .16 * r()), q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgb(${70 + 60 * r() | 0},235,0)`); q.addColorStop(.6, `rgb(${30 + 30 * r() | 0},190,0)`); q.addColorStop(1, 'rgb(0,130,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill() }
  const N = 74; for (let i = 0; i < N; i++) {
    if (i % 2 == 0) yield; const u = (i + r() * .8) / N * 2 * (W + H), e = u < W ? [u, 0, PI / 2] : u < W + H ? [W, u - W, PI] : u < 2 * W + H ? [u - W - H, H, -PI / 2] : [0, u - 2 * W - H, 0], c = atan2(H / 2 - e[1], W / 2 - e[0]);
    fern(e[0], e[1], lerp(e[2], c, .25) + (r() - .5) * 1.1, S_ * (.16 + .34 * r() ** 1.6), 2.4 + 1.8 * r(), .7 + .3 * r(), 0);
  }
  /* small stars of it, further in: the last to come */
  for (let i = 0; i < 90; i++) { if (i % 15 == 0) yield; const x = r() * W, y = r() * H, l = S_ * (.012 + .03 * r()), t = r() * TAU; if (deep(x, y) > .8) continue; for (let k = 0; k < 6; k++) seg(x, y, x + cos(t + k * PI / 3) * l, y + sin(t + k * PI / 3) * l, 1, .5) }
  yield; COLDV.asp = asp; if (COLDV.tex) gl.deleteTexture(COLDV.tex); const t = COLDV.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
}
const scrAsp = () => { const w = canvas.clientWidth || 16, h = canvas.clientHeight || 9; return clamp(w / h, .4, 2.6) };
/* for the last pass (30-render FNF, its winter build; FROST_GLSL is in 20d). A screen turned on its side gets a new picture, a piece a frame */
function frostU() {
  const a = scrAsp(); if (COLDV.f > .02 && abs(a / (COLDV.asp || a) - 1) > .25 && !COLDV.g) COLDV.g = frostDraw(a); if (COLDV.g && COLDV.g.next().done) COLDV.g = null;
  return {uFrs: [COLDV.tex ? COLDV.f : 0, COLDV.p], uFrT: T(COLDV.tex || TNoise, 8)};
}
