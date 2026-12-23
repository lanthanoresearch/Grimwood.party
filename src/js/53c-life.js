/* ===== Life, and the noise that hides it (docs/work/three-monsters.md 2b) =====
   The Pale One feels living hearts close by: a faint beat at the chest. It only does while it keeps still and quiet: its own
   steps, leaps, blows and roars, and anything loud close to it, bury it. The person playing it and the AI both read this file
   (drawing: 87c-echo; the AI: 53b-pale-sense, 50-ai, 53-sense), so both live by the same rule.

   lifeOf(x) is the one place that says whether a thing is alive, where its chest is and how fast its heart beats:
   {p: [x, y, z], bpm, k: how strong 0..1} or null. LIFE_SRC lists where living things are found: people and monsters here;
   animals add themselves with LIFE_SRC.push(() => list), each with its own .life() giving the same three things. */
const LIFE_SRC = [() => G.ents || []];
const HEARTS = {h: new WeakMap(), R: 35};                     // R: how far a heart carries, in metres
/* how stirred up someone is, 0 (still and calm) to 1: running, wounds, fear. It comes on fast and takes a while to go:
   someone who ran and dropped into the grass is still easy to feel for half a minute */
function lifeStir(e) {
  let s = HEARTS.h.get(e); if (!s) HEARTS.h.set(e, s = {v: 0, t: G.t, n: 0});
  const dt = clamp(G.t - s.t, 0, 2); if (dt < .1 && s.n) return s.v;
  const v = hypot(e.vel[0], e.vel[2]), en = clamp((e.en ?? 100) / 100), hp = e.mon ? clamp(e.life / (e.maxLife || e.life || 1)) : clamp((e.life ?? 100) / 100);
  let w = v > 3.2 ? .8 : v > 1 ? .3 : 0;
  w = max(w, (1 - en) * .75);
  w += (1 - hp) * .55 + (!e.mon && e.wound && bleeding(e) ? .25 : 0) + (e.ai && e.ai.fear || 0) * .3;
  if (!e.mon) { let d = 1e9; for (const m of monsters()) if (alive(m)) d = min(d, dist(m.pos, e.pos)); w += .12 * smooth(16, 5, d); if (e.state == 'held' || e.state == 'pinned') w = 1 }
  w = clamp(w);
  s.v = s.n++ ? w > s.v ? damp(s.v, w, 1.6, dt) : damp(s.v, w, .075, dt) : w; s.t = G.t;
  return s.v;
}
function lifeOf(x) {
  if (x.life && typeof x.life == 'function') return x.life();
  if (!x.pos || !alive(x)) return null;
  const s = lifeStir(x), w = x.rig && x.rig.w && x.rig.w.che;
  const low = x.prone || x.state == 'crawl' || x.state == 'down';
  const p = w && dist2(w, x.pos) < 3 ? [w[0], w[1] - .06, w[2]] : [x.pos[0], x.pos[1] + (x.mon ? x.crouch ? 1.4 : 2.1 : low ? .25 : x.seat ? .8 : x.crouch ? .8 : 1.25), x.pos[2]];
  return x.mon ? {p, bpm: 38 + 50 * s, k: .55 + .45 * s} : {p, bpm: 54 + 100 * s, k: .3 + .7 * s};
}
/* every living thing but v itself, within r of it: f(thing, its life, how far) */
function lifeNear(v, r, f) {
  for (const S of LIFE_SRC) for (const x of S()) { if (x === v) continue; const l = lifeOf(x); if (!l) continue; const d = dist(l.p, v.pos); if (d < r) f(x, l, d) }
}

/* ---------- how much noise is in the Pale One's own head: 0 it hears a heart, 1 nothing but itself ----------
   own: what it does itself. Up at once, and gone about a second and a half after it stops.
   veil: loud things close by (a shot, someone banging on something, a scream), whoever made them. */
const MESS_T = 1.5;
/* its own noises: how much each one stirs up at the least (a click shows the woods, at the price of the hearts) */
const MESS_OWN = {roar: 1, pclick: .85, leap: 1, latch: .7, mswing: .9, growl: .6, mdown: 1, land: 1};
function messSt(m) { return m.mess || (m.mess = {own: alive(m) ? messNow(m) : 0, veil: 0, t: G.t}) }
/* what it is doing right now */
function messNow(m) {
  if (m.state == 'down' || m.state == 'hold' || m.state == 'kill') return 1;
  const v = hypot(m.vel[0], m.vel[2]);
  if (m.state == 'tree') return hypot(v, m.vel[1]) > .3 || (m.climb || 0) > .25 ? .7 : 0;
  if (!m.ground && !m.wsw) return 1;
  if (m.anim) return .9;
  return v < .3 ? 0 : v < 5.2 ? lerp(.34, .62, clamp((v - .8) / 3)) : 1;
}
/* brought up to now (from the drawing, the AI and the tests: whoever asks first) */
function messStep(m) {
  const s = messSt(m), dt = clamp(G.t - s.t, 0, 2); if (!(dt > 0)) { if (G.t < s.t) s.t = G.t; return s } s.t = G.t;
  const w = alive(m) ? messNow(m) : 0;
  s.own = w > s.own ? damp(s.own, w, 9, dt) : max(w, s.own - dt / MESS_T);
  s.veil = max(0, s.veil - dt / MESS_T);
  return s;
}
function paleMess(m) { const s = messStep(m); return 1 - (1 - clamp(s.own)) * (1 - clamp(s.veil)) }
/* how well it feels hearts: all of it when settled, nothing from a slow walk up */
const lifeClear = m => pow(smooth(.42, .03, paleMess(m)), 1.3);
/* every sound anywhere, for every Pale One in the night (called for hosts and guests alike, 87c-echo) */
function messEar(e) {
  if (!G.ents || G.phase == 'menu') return;
  const n = e.type == 'shot' ? 'shot' : e.type == 'snd' ? e.n : null; if (!n || !e.p) return;
  for (const m of G.ents) {
    if (!isPale(m) || !alive(m)) continue;
    const mine = e.id != null && e.id === m.id, d = dist(e.p, m.pos);
    if (mine || n == 'land' && d < 1.5) { const k = MESS_OWN[n]; if (k) { const s = messStep(m); s.own = max(s.own, k * min(1, .5 + .5 * (e.v ?? 1))) } continue }
    /* how far a sound this loud drowns everything: a shot 35 m, a scream 24, a shout 19, a bang 10 */
    const r = (n == 'roar' ? 160 : PALE_LOUD[n] || 0) * min(1, e.v ?? 1) * .16; if (r < 5 || d > r) continue;
    const s = messStep(m); s.veil = max(s.veil, smooth(r, r * .35, d) * min(1, .55 + r / 60));
  }
}
/* the AI: how fast it notices h by the beat of their heart. People only near, and only while it is still and quiet itself */
const LIFE_AI = 11;
function lifeSee(m, h) {
  const q = lifeClear(m); if (q < .35) return 0;
  const l = lifeOf(h); if (!l) return 0;
  const d = dist(l.p, m.pos), R = LIFE_AI * (.55 + .45 * l.k); if (d > R) return 0;
  if (wallCut(add(m.pos, [0, 2, 0]), l.p)) return 0;
  return q * (.35 + .65 * l.k) * (1.15 - .75 * d / R);
}
