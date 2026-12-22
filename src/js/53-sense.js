/* ===== What an AI can perceive (docs/work/ai.md, owner message 71) =====
   Every AI, the creature and the hunters alike, notices someone only through what a person could see there:
   - the light on them: the moon through the clouds (wxMoonAt when the night has weather, 31-weather) under the canopy
     of the spot, lamps and campfires, torches and flashlight beams near them, and their own light;
   - the viewer: where it is looking (nobody sees behind them), night-vision goggles, the creature's heat sight (warm
     bodies through darkness to ~60 m, but not through solid cover, and washed out next to a bright light);
   - the one seen: standing, crouched, lying or crawling, moving or still, and the tall grass, ferns and bushes round them;
   - a clear line from the eyes to them (trunks, rocks, props, buildings, hills: rayTree).
   senseSee(viewer, target) is how fast the viewer notices the target (about 1 = within a few tenths of a second,
   0 = it cannot). Seeing takes time: the callers add it up (the creature's K.m, a hunter's A.ct) and forget it again.
   Hiding therefore works: a still, dark, well-covered person can stay unseen even close by. Not for ever: the creature
   searches likely places (50-ai monSearch) and the night pushes people to move. Measured by scripts/test-ai-sight.mjs. */

/* moonlight on the ground (0..1) when there is no weather system: a cloudy night with a thin moon */
const SENSE = {moon: .3, L: new Map(), ug: new Map()};
function senseMoon(p) { return typeof wxMoonAt == 'function' ? wxMoonAt(p) : SENSE.moon }
/* how much of the open sky a spot has: a dense stand of trees keeps the moon off the ground */
function senseSky(p) {
  let n = 0;
  treesNear(p[0], p[2], t => { const d = hypot(t.x - p[0], t.z - p[2]); if (d < 7 && t.H > 6) n += 1 - d / 9 });
  return clamp(1 - n * .11, .3, 1);
}
/* the light falling on (or coming from) a person, cached for a moment: 0 dark, ~.35 open ground under a clear moon,
   ~1 by a lamp or a fire, more with a light of their own */
function senseLight(h) {
  const c = SENSE.L.get(h.id);
  if (c && c.t > G.t - .4 && dist2(c.p, h.pos) < 1) return c.v;
  const p = h.pos, dawn = smooth(.955, 1, clamp(G.t / (G.len || 900)));
  let L = .06 + .42 * senseMoon(p) * senseSky(p) + dawn;
  /* their own light */
  if (h.mon) { if (h.tool && h.tool.k == 'torch' && h.tool.lit) L += 1.2 }
  else if (h.lt && h.lt.lit) L += h.lt.k == 'torch' ? 1.2 : .45;
  /* other people's torches, and flashlight beams on them */
  for (const o of hunters()) {
    if (o === h || !o.lt || !o.lt.lit || !alive(o)) continue;
    const d = dist(o.pos, p);
    if (o.lt.k == 'torch') { if (d < 12) L += 1.1 * (1 - d / 12) }
    else if (d < 32 && d > .5 && dot(norm(sub(add(p, [0, 1, 0]), add(o.pos, [0, 1.5, 0]))), aimDir(o)) > .93) L += .25 + .85 * (1 - d / 32);
  }
  for (const m of monsters()) if (m !== h && m.tool && m.tool.k == 'torch' && m.tool.lit) { const d = dist(m.pos, p); if (d < 12) L += 1.1 * (1 - d / 12) }
  for (const i of G.items) if (i.k == 'torch' && i.lit && !i.fly) { const d = dist(i.p, p); if (d < 10) L += .9 * (1 - d / 10) }
  /* lamps and campfires */
  for (const r of LAMPS()) { const d = hypot(r.x - p[0], r.z - p[2]); if (d < 22) L += 1.1 * (1 - d / 22) }
  for (const q of PLIGHTS) { const d = hypot(q.x - p[0], q.z - p[2]); if (d < 20) L += (q.fire ? .9 : 1.1) * (1 - d / 20) }
  SENSE.L.set(h.id, {t: G.t, p: [...p], v: L});
  return L;
}
/* tall grass, ferns, bushes and brambles round a person of height ht: 0 in the open, 1 hidden in it */
const UG_H = {0: [.8, .6], 1: [.62, .4], 2: [.95, .85], 7: [.6, .8]};
function senseCover(p, ht) {
  const k = round(p[0] * 2) + ',' + round(p[2] * 2) + ',' + ht.toFixed(1), c = SENSE.ug.get(k);
  if (c != null) return c;
  let s = 0, hs = 0;
  const tx = floor(p[0] / TL), tz = floor(p[2] / TL);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const X = (tx + i) * TL, Z = (tz + j) * TL;
    if (p[0] < X - 2 || p[0] > X + TL + 2 || p[2] < Z - 2 || p[2] > Z + TL + 2) continue;
    for (const o of tile(tx + i, tz + j).o) {
      const U = UG_H[o[0]]; if (!U) continue;
      const r = U[1] * o[4] + .45, d = hypot(o[1] - p[0], o[3] - p[2]);
      if (d < r) { const w = (1 - d / r) * .75; s += w; hs += w * U[0] * o[4] }
    }
  }
  if (SENSE.ug.size > 4000) SENSE.ug.clear();
  /* how thick it is round them, times how much of their height it reaches */
  const v = s > 0 ? clamp(s) * min(1, hs / s / ht) : 0;
  SENSE.ug.set(k, v);
  return v;
}
/* how tall someone is right now, and how much that makes them stand out */
function senseShape(h) {
  if (h.mon) return {ht: h.crouch ? 2 : 3, k: h.crouch ? .85 : 1.35};
  if (h.state == 'dead') return {ht: .35, k: .3};
  if (h.prone || h.state == 'crawl' || h.state == 'down') return {ht: .45, k: .32};
  if (h.seat) return {ht: 1.2, k: .7};
  if (h.crouch) return {ht: 1.1, k: .58};
  return {ht: 1.75, k: 1};
}
/* what they wear: pale clothes catch the light, dark ones and camouflage melt into the night (heat sight does not care) */
function senseCloth(h) {
  const a = h.ap; if (!a || h.mon) return 1;
  const c = CLOTH[a.c1] || CLOTH[0], lum = .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  return clamp(.84 + lum * 1.4, .84, 1.2) * (a.top == 3 ? .82 : 1);
}
/* how fast viewer v notices h, per second: 0 = it cannot */
function senseSee(v, h) {
  const d = dist(v.pos, h.pos);
  if (d > 130) return 0;
  /* right beside you: you notice them (a sound, a touch, a shape) unless they are behind you and keeping still */
  const look = v.mon ? v.look : v.look ?? v.yaw, f = [sin(look), 0, cos(look)];
  const w = sub(h.pos, v.pos), fc = d < .1 ? 1 : (w[0] * f[0] + w[2] * f[2]) / max(.1, hypot(w[0], w[2]));
  const mv = hypot(h.vel[0], h.vel[2]);
  /* walls between, or tucked away in a hiding place (43b-bldg-play) */
  if (BLD.list.length || h.hide) { const b = bldSee(v, h, d, fc); if (b != null) return b }
  if (d < 2.2 || d < 4.5 && (fc > 0 || mv > 1)) return 1.2;
  /* nobody sees behind them; out of the corner of the eye only what moves */
  const fov = fc > .7 ? 1 : fc > .25 ? .55 : fc > -.15 ? (mv > .4 ? .2 : .05) : 0;
  if (!fov) return 0;
  const S = senseShape(h), L = senseLight(h), own = h.mon ? h.tool && h.tool.lit : h.lt && h.lt.lit;
  /* how far the eye reaches in that light: a few metres in the dark, ~35 m under a clear moon, far by a lamp */
  let Le = L;
  if (v.nvg) Le = max(Le * 2, .45 + .4 * senseMoon(h.pos));
  let R = (3 + 88 * min(1.3, Le)) * (v.mon ? 1.25 : 1);
  /* a light pointed your way can be seen from very far */
  if (own && !h.mon && (h.lt.k == 'torch' || dot(aimDir(h), norm([-w[0], -w[1], -w[2]])) > .6)) R = max(R, 115);
  /* the creature's eyes shine when its sight is on (pin dots far off, but they are there) */
  if (h.mon && h.eye > .4 && !v.mon) { const back = dot(dirOf(h.look), norm([-w[0], 0, -w[2]])); if (back > .5) R = max(R, 70) }
  let vis = d < R ? 1 - .8 * d / R : 0;
  /* the creature's heat sight: warm living bodies through the dark (bright light close by washes it out) */
  if (v.mon && v.pow > 0 && !h.mon && h.state != 'dead') { const glare = L > .9 && !own ? .45 : 1; if (d < 62) vis = max(vis, (1 - .7 * d / 62) * glare) }
  if (vis <= 0) return 0;
  const cov = senseCover(h.pos, S.ht), heat = v.mon && v.pow > 0 && !h.mon;
  /* a still shape is hard to make out in the dark (a warm one glows still or not); a light of their own gives them away whatever they do */
  const still = mv < .3 ? (Le > .8 || heat ? .85 : .6) : mv > 3.2 ? 1.5 : 1;
  vis *= fov * (own ? max(.9, S.k) : S.k) * still * (own ? 1 : 1 - (heat ? .8 : .9) * cov) * (own || heat ? 1 : senseCloth(h));
  /* too faint to make out at all: no number of glances adds up to seeing it */
  if (vis < .1) return 0;
  /* a clear line from the eyes to them */
  const eye = add(v.pos, [0, v.mon ? (v.crouch ? 2 : 2.6) : v.crouch ? 1.1 : 1.6, 0]);
  if (!los(eye, add(h.pos, [0, S.ht * .75, 0]))) return 0;
  return vis;
}
/* how close the creature has to be to smell someone: a few metres, further as its hunger grows over the night, much
   further on someone bleeding. Smell gives a rough place, like a sound: it still has to find them */
function senseSmell(m, h, press) { return (4 + 7 * press + (bleeding(h) ? 14 : 0)) * (h.hide ? 1 - h.hide.cov * .65 : 1) }   /* shut in a wardrobe, under a bed: less of them on the air */
/* tests: what senseSee is made of, for a viewer and someone it looks at */
function senseWhy(v, h) { const S = senseShape(h); return {d: +dist(v.pos, h.pos).toFixed(1), L: +senseLight(h).toFixed(2), cov: +senseCover(h.pos, S.ht).toFixed(2), sky: +senseSky(h.pos).toFixed(2), see: +senseSee(v, h).toFixed(2)} }

/* ---------- the creature searching for someone it cannot see or hear ----------
   It goes over the likely places one by one: where it last saw or heard them, blood on the ground, lamps and fires
   (people keep near light), and the hiding places round there (tall grass, bushes, thick trees), stopping at each to
   look and listen. It starts close round the last clue and widens the search as the clue gets old; once there is no
   clue left it works over the area its map gives (the circle, 50-ai fuzz). As the night goes on it moves faster and
   pauses less. Anything its senses pick up on the way (53-sense) ends the search. */
function monSearch(m, A, I, h, K, press) {
  let S = A.srch;
  const clue = K.lt != null && G.t - K.lt < 90;
  /* a new clue starts a new search, but a whiff from the same place again does not (it would never finish one) */
  const fresh = clue && S && K.lt > S.t0 && (K.q == 2 || !S.c || dist2(K.lp, S.c) > 5 || G.t - S.t0 > 25);
  if (!S || S.id !== h.id || fresh || S.i >= S.L.length || G.t > S.until) {
    const fz = fuzz(h), age = clue ? G.t - K.lt : 999;
    const c = clue ? K.lp : [fz[0], h.pos[1], fz[1]];
    /* narrow round a fresh clue, wider as it gets old, never wider than the map's circle */
    const r = clue ? clamp(7 + age * .45, 7, max(10, h.fr)) : max(10, h.fr * .8);
    const L = [];
    if (clue && (!S || S.id !== h.id || K.lt > S.t0)) L.push([...c]);
    for (const b of G.blood) if (dist2(b.p, c) < r && b.r > .2) L.push([...b.p]);
    for (const q of LAMPS()) if (hypot(q.x - c[0], q.z - c[2]) < r + 12) { const [x, z] = toW(q, 0, 4); L.push([x, q.h, z]) }
    for (const q of PLIGHTS) if (hypot(q.x - c[0], q.z - c[2]) < r + 12) { const a = r01() * TAU; L.push([q.x + sin(a) * 4, q.y, q.z + cos(a) * 4]) }
    /* hiding places: the most cover among a handful of spots round the centre */
    const H = [];
    for (let k = 0; k < 18; k++) {
      const a = r01() * TAU, q = sqrt(r01()) * r, x = c[0] + sin(a) * q, z = c[2] + cos(a) * q;
      if (worldAvoid(x, z) || wBad(m, x, z)) continue;
      const p = [x, surf(x, z, c[1] + 3), z];
      let t = 0; treesNear(x, z, o => { const dd = hypot(o.x - x, o.z - z); if (dd < 3) t += .5 });
      /* somewhere it has already looked counts for little (it works over the whole area in time) */
      const old = (A.looked || []).some(q => dist2(q, p) < 9) ? 1.5 : 0;
      H.push([senseCover(p, 1.1) + min(1, t) + r01() * .3 - old, p]);
    }
    H.sort((a, b) => b[0] - a[0]);
    for (const q of H.slice(0, 4)) L.push(q[1]);
    /* beds, wardrobes, hollow logs, under the trailer: places a person could be tucked into (50b-bldg-ai) */
    for (const q of bldSearchSpots(m, c, r, A)) L.push(q);
    /* one look per place: blood round a body is many pools a step apart, and a stop at each held it over the body */
    for (let i = L.length - 1; i > 0; i--) if (!L[i].hs && L.slice(0, i).some(q => dist2(q, L[i]) < 4.5)) L.splice(i, 1);
    /* nearest first, then on from there */
    const O = []; let at = m.pos;
    while (L.length) { let bi = 0; for (let i = 1; i < L.length; i++) if (dist2(L[i], at) < dist2(L[bi], at)) bi = i; at = L.splice(bi, 1)[0]; O.push(at) }
    A.srch = S = {id: h.id, L: O, i: 0, t0: G.t, until: G.t + 40 + O.length * 12, c: [...c]};
    if (!O.length) { S.L = [c]; }
  }
  const P = S.L[S.i];
  A.why = 'search';
  const D = dist2(P, m.pos);
  if (D > 2.5 && !(A.nogo > G.t - .1)) {
    go(m, I, P, D > 30 || press > .6 && D > 12, 2);
    I.crouch = D < 20 ? 1 : 0;
    /* looks ahead and to the sides as it goes */
    A.wy = atan2(I.mx, I.mz) + sin(A.mt * .9 + A.idx) * .7; A.wp = -.05;
    S.w0 = null;
    return;
  }
  /* at the spot: stand, look round and listen a moment, then the next */
  if (S.w0 == null) S.w0 = G.t;
  I.mx = I.mz = 0; I.crouch = 1;
  A.wy = (A.sy ??= m.look) + sin((G.t - S.w0) * 1.6) * 1.3; A.wp = -.1;
  if (P.hs) { A.wy = atan2(P.hs.p[0] - m.pos[0], P.hs.p[2] - m.pos[2]) + sin((G.t - S.w0) * 2.2) * .25; A.wp = -.35 }
  if (G.t - S.w0 > lerp(2.6, 1.1, press) || A.nogo > G.t - .1) {
    if (P.hs) bldSearchCheck(m, P.hs, press);
    (A.looked ||= []).push([...m.pos]); if (A.looked.length > 40) A.looked.shift();
    S.i++; S.w0 = null; A.sy = null;
  }
}
