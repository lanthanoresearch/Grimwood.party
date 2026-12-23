/* ===== Life: is it alive, where is its chest, how fast does its heart beat =====
   lifeOf(x) is the one place that says so, for people, monsters and animals alike:
   {p: [x, y, z], bpm, k: how strong 0..1} or null. LIFE_SRC lists where living things are found: people and monsters here;
   animals add themselves with LIFE_SRC.push(() => list) (53d-noise), each with its own .life() giving the same three things.
   (stream/three-monsters has this same file with the Pale One's part added below it: when they meet, take that one whole.) */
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
