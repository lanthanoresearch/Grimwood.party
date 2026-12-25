/* ===== Wells (owner message 222: "wells should be really deep, have water at the bottom; it is hard to get in, but if you do climb in,
   you cannot get out and drown when your endurance is spent") =====
   A well is a ring of stone with a real shaft under it: 6 m down to the water, 4.5 m of water. The ground is one height per
   place everywhere else, so the shaft is an exception that the few functions which know the ground ask for here:
     surf         (20-world)  the bottom inside the ring, the rim on top of it
     propCollide  (22-props)  inside, the wall holds you in; outside it is the round wall it always was
     waterInfo    (36)        the water down there (not waterAt: nothing else of the water's ways belongs in a well)
     floorAt      here        what a camera or a line of sight must stay above
   The wells come from the seed, the same on every page. How people get in is in 88l-over, how they drown in 88m-well.
   The stone never breaks; its posts and roof are a thing of their own (wellTop) and do. */
const WELL_R = .66, WELL_O = .92, WELL_W = 1.02, WELL_H = .78, WELL_L = 6, WELL_B = 10.5;   /* inner and outer radius of the ring, the shaft's further down, the rim's height, and how far below the ground the water and the bottom are */
let WELLS = [], WELLK = new Map();
/* who is asking, where a place alone does not say it: 0 a walker or a camera (by position); 1 a body or a thing that is in WELL_IN: only
   the bottom is under any part of it; -1 the creature, or a body outside: the well is a solid round block, as wide as its ring */
let wellGo = 0, WELL_IN = null;
const wellKey = (x, z) => floor(x / 4) * 65536 + floor(z / 4);
/* the well whose middle is within 2.2 m or so of here, else null (nearly always, for the price of one look in a map) */
const wellAt = (x, z) => WELLK.size ? WELLK.get(wellKey(x, z)) || null : null;
/* how wide the shaft is at a height: it opens out below the ring, under the ground, where swimming arms and a camera need the room */
const wellR = (W, y) => lerp(WELL_R, WELL_W, smooth(W.rim - 1.5, W.rim - 3.2, y));
/* the well this point is in, or null; up: from how far over the rim it counts */
function wellIn(p, up = .15) { const W = wellAt(p[0], p[2]); return W && p[1] < W.rim + up && hypot(p[0] - W.x, p[2] - W.z) < wellR(W, p[1]) ? W : null }
/* the ground for an eye: the bottom inside a well (its water is no floor), else the land */
const floorAt = p => { const W = wellAt(p[0], p[2]); return W && hypot(p[0] - W.x, p[2] - W.z) < (p[1] < W.rim - 1.5 ? wellR(W, p[1]) + .3 : WELL_O) && p[1] > W.b - 1 ? W.b : terrainH(p[0], p[2]) };
/* what is underfoot at a well: a height, or null where it is the land's business */
function wellSurf(W, x, z, y) {
  if (wellGo < 0) return null; if (wellGo > 0) { surf.kind = 'water'; return WELL_IN.b }
  const d = hypot(x - W.x, z - W.z); if (d < WELL_R || y < W.y - 1.6 && d < WELL_W + .7) { surf.kind = 'water'; return W.b }
  if (d < WELL_O && y > W.rim - .24) { surf.kind = 'rock'; return W.rim } return null;
}
/* the ring as a wall. Inside it holds a body in (eased in over the first half metre of the fall, so nobody jumps sideways), outside it keeps it out */
function wellCollide(W, p, rad, n) {
  /* (someone on their feet is kept out a good way over the rim too: a good jumper is not to land in it by chance, 88l-over is the way in) */
  const x = p[0] - W.x, z = p[2] - W.z, D = hypot(x, z); if (p[1] >= W.rim + (!wellGo && D >= .79 && rad >= .3 && rad < .5 ? .3 : -.05)) return 0;
  let R; if (wellGo > 0 || !wellGo && (D < .79 || p[1] < W.y - 1.6 && D < WELL_W + .7)) { R = wellR(W, p[1]) - min(rad, .3) * clamp((W.rim - .05 - p[1]) / .5); if (D <= R) return 0; if (n) n.n = [-x / D, -z / D] }
  else { R = .95 + rad; if (D >= R || D < 1e-4) return 0; if (n) n.n = [x / D, z / D] }
  if (n) n.thin = 0; p[0] = W.x + x / D * R; p[2] = W.z + z / D * R; return 1;
}
/* for a camera or a dot: the ring is hollow, and the shaft has a wall and a bottom. (Sight and the AI's feelers take the whole well for solid: nobody is seen, or walks, through it.) */
function wellHit(p, rad) {
  const W = wellAt(p[0], p[2]); if (!W) return 0; const D = hypot(p[0] - W.x, p[2] - W.z), y = p[1];
  if (y > W.rim + rad * .6 || D > WELL_W + .8) return 0; if (y > W.y - 1.6) return D > WELL_R - rad && D < WELL_O + rad ? 1 : 0; return D > wellR(W, y) - rad || y < W.b + rad ? 1 : 0;
}
const WELL_Q = {L: 0, b: 0, d: 0, vx: 0, vz: 0, spd: 0, turb: 0, kind: 'well', k: 4, out: -.3, fetch: 0};
function wellWater(x, z) { const W = wellAt(x, z); if (!W || hypot(x - W.x, z - W.z) > WELL_W + .02) return null; WELL_Q.L = W.L; WELL_Q.b = W.b; WELL_Q.d = W.L - W.b; return WELL_Q }

/* ---------- a body or a thing in the mouth is in it as a whole: with one end over the hole and one over the grass it was torn between the two ---------- */
/* W: the well f works in, or null: outside of any */
function inWellOf(W, f) { const g = wellGo, w = WELL_IN; wellGo = W ? 1 : g; WELL_IN = W || w; try { return f() } finally { wellGo = g; WELL_IN = w } }
/* a point p (where it was: o) held inside the wall, m from it; q: how much of the way at once */
function wellHold(W, p, o, m, q = 1, k = 1) {
  const y = p[1] * k; if (y > W.rim + .1) return; const x = p[0] * k - W.x, z = p[2] * k - W.z, D = hypot(x, z), R = max(.05, wellR(W, y) - m); if (D <= R) return;
  const s = lerp(1, R / D, q), X = (W.x + x * s) / k, Z = (W.z + z * s) / k; o[0] += X - p[0]; o[2] += Z - p[2]; p[0] = X; p[2] = Z;
}

/* ---------- where they are ---------- */
/* before its height is taken: never across the border of two pieces of ground (the hole is cut in one, terrainMesh), and on ground that is level enough for
   the ring to stand on, if there is any within 3 m. All of it reckoned, no draw from the seed: the rest of the map stays as it was */
function wellPlace(p) {
  const ins = v => { const c = floor(v / CH) * CH; return clamp(v, c + 1.2, c + CH - 1.2) }, spr = (x, z) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 8; i++) { const h = terrainH(x + cos(i * PI / 4), z + sin(i * PI / 4)); lo = min(lo, h); hi = max(hi, h) } return hi - lo };
  if (WELLS.some(W => hypot(W.x - p.x, W.z - p.z) < 12)) { p.off = 1; return }
  const free = (x, z) => waterAt(x, z) == null && PROPS.every(q => q === p || q.off || !PT[q.k] || hypot(q.x - x, q.z - z) > PT[q.k].r + 1.3) && !(s => s && hypot(s.x - x, s.z - z) < hypot(s.x - p.x, s.z - p.z) - .3)(structAt(x, z));
  let b = [ins(p.x), ins(p.z)], bs = spr(...b); if (bs > .6) for (const r of [1.5, 3]) for (let i = 0; i < 8; i++) { const x = ins(p.x + cos(i * PI / 4) * r), z = ins(p.z + sin(i * PI / 4) * r), s = spr(x, z); if (s < bs - .1 && free(x, z)) { b = [x, z]; bs = s } }
  p.x = b[0]; p.z = b[1];
}
function wellAdd(p) {
  const W = {x: p.x, z: p.z, y: p.y, rim: p.y + WELL_H, L: p.y - WELL_L, b: p.y - WELL_B, id: p.id, P: p}; WELLS.push(W);
  for (let i = floor((W.x - 2.2) / 4); i <= floor((W.x + 2.2) / 4); i++) for (let j = floor((W.z - 2.2) / 4); j <= floor((W.z + 2.2) / 4); j++) WELLK.set(i * 65536 + j, W);
}
const wellsOn = c => WELLS.filter(W => floor(W.x / CH) == c.cx && floor(W.z / CH) == c.cz);
const wellClear = () => { WELLS = []; WELLK = new Map() };

/* ---------- the hole in the ground (20-world terrainMesh) ----------
   The cells round a well are left out and the gap is closed again up to a ring of 24 points under the stone: a hole at every
   fineness of the ground, with nothing to ask per pixel. Gives the triangles of the whole piece and the new points [x, y, z] */
const WELL_N = 24, WELL_CUT = .8;
function wellCut(L, n, ox, oz, base) {
  const w = n + 3, st = CH / n, R = [], pts = []; const A = [];
  for (const W of L) { const g = v => clamp(floor(v / st), 0, n - 1); R.push([g(W.x - ox - WELL_CUT), g(W.x - ox + WELL_CUT), g(W.z - oz - WELL_CUT), g(W.z - oz + WELL_CUT), W]) }
  for (let z = 0; z < n + 2; z++) for (let x = 0; x < n + 2; x++) { if (R.some(r => x - 1 >= r[0] && x - 1 <= r[1] && z - 1 >= r[2] && z - 1 <= r[3])) continue; const i = z * w + x; A.push(i, i + w, i + 1, i + 1, i + w, i + w + 1) }
  for (const [x0, x1, z0, z1, W] of R) {
    const at = (i, j) => { const x = i * st + ox - W.x, z = j * st + oz - W.z; return [(atan2(z, x) + TAU) % TAU, (j + 1) * w + i + 1, x, z] }, B = [], C = [];
    for (let i = x0; i <= x1; i++) B.push(at(i, z0), at(i + 1, z1 + 1)); for (let j = z0; j <= z1; j++) B.push(at(x0, j + 1), at(x1 + 1, j)); B.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < WELL_N; i++) { const a = i / WELL_N * TAU, x = cos(a) * WELL_CUT, z = sin(a) * WELL_CUT; C.push([a, base + pts.length, x, z]); pts.push([W.x + x, terrainH(W.x + x, W.z + z), W.z + z]) }
    /* round the gap once, from two points that are next to each other, on with whichever side gives the shorter line across that does not cut through the hole */
    const tri = (a, b, c) => { const s = (b[2] - a[2]) * (c[3] - a[3]) - (b[3] - a[3]) * (c[2] - a[2]); if (abs(s) > 1e-9) A.push(a[1], ...(s < 0 ? [b[1], c[1]] : [c[1], b[1]])) };
    const c = i => C[(i + C.length) % C.length], b = j => B[j % B.length], out = (i, q) => { const u = c(i), v = c(i + 1); return (v[2] - u[2]) * (q[3] - u[3]) - (v[3] - u[3]) * (q[2] - u[2]) < 1e-9 }, len2 = (p, q) => hypot(p[2] - q[2], p[3] - q[3]);
    let i = 0, ni = 0, nj = 0; for (let k = 1; k < C.length; k++) if (len2(C[k], B[0]) < len2(C[i], B[0])) i = k;
    while (ni < C.length || nj < B.length) {
      const okC = ni < C.length && out(i, b(nj)), okB = nj < B.length && (out(i, b(nj + 1)) || out(i - 1, b(nj + 1)));
      if (okC && (!okB || len2(c(i + 1), b(nj)) <= len2(c(i), b(nj + 1)))) { tri(c(i), c(i + 1), b(nj)); i++; ni++ } else if (okB) { tri(c(i), b(nj), b(nj + 1)); nj++ } else if (ni < C.length) { i++; ni++ } else nj++;
    }
  }
  return {A, pts};
}

/* ---------- how it looks ---------- */
function wellMesh() {
  const m = new Mesh(), S = L.STONE, N = 24;
  /* a band of wall between two heights, r at each; its face out (s 1) or in (-1), and how light it is at both ends */
  const band = (r0, y0, r1, y1, s, a0, a1, lay = S, us = 4) => { const b = m.n; for (let i = 0; i <= N; i++) { const a = i / N * TAU, c = cos(a), d = sin(a); m.vt([c * r0, y0, d * r0], [c * s, 0, d * s], i / N * us, y0 * .5, a0, 0, lay); m.vt([c * r1, y1, d * r1], [c * s, 0, d * s], i / N * us, y1 * .5, a1, 0, lay) } for (let i = 0; i < N; i++) { const k = b + i * 2; if (s > 0) m.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); else m.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) } };
  /* the outer foot goes down to the lowest ground round it */
  band(WELL_O, -1.55, WELL_O, WELL_H, 1, 1, 1);
  /* the shaft: darker the deeper, mossy and wet above the water, black under it */
  const W = {rim: WELL_H}, Y = [WELL_H, .35, -.1, -.72, -1.2, -1.7, -2.2, -2.7, -3.4, -4.2, -5, -5.6, -WELL_L, -7, -8.6, -WELL_B], sh = y => y > -WELL_L ? lerp(.3, 1, exp((y - WELL_H) * .34)) : .24;
  for (let i = 1; i < Y.length; i++) band(wellR(W, Y[i]), Y[i], wellR(W, Y[i - 1]), Y[i - 1], -1, sh(Y[i]), sh(Y[i - 1]), Y[i] < -4.9 && Y[i] > -WELL_L - .1 ? L.MOSS : S, Y[i] < -2 ? 6 : 4);
  { const b = m.n; for (let i = 0; i <= N; i++) { const a = i / N * TAU; m.vt([cos(a) * WELL_R, WELL_H, sin(a) * WELL_R], [0, 1, 0], cos(a) * .3, sin(a) * .3, 1, 0, S); m.vt([cos(a) * WELL_O, WELL_H, sin(a) * WELL_O], [0, 1, 0], cos(a) * .45, sin(a) * .45, 1, 0, S) } for (let i = 0; i < N; i++) { const k = b + i * 2; m.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
  /* the water, black and still, from above and from under it; and the bottom */
  const disc = (y, r, s, lay, ao) => { const c = m.vt([0, y, 0], [0, s, 0], .5, .5, ao, 0, lay), b = m.n; for (let i = 0; i <= N; i++) { const a = i / N * TAU; m.vt([cos(a) * r, y, sin(a) * r], [0, s, 0], .5 + cos(a) * .48, .5 + sin(a) * .48, ao, 0, lay) } for (let i = 0; i < N; i++) s > 0 ? m.i.push(c, b + i + 1, b + i) : m.i.push(c, b + i, b + i + 1) };
  disc(-WELL_L, WELL_W + .02, 1, 26, 1); disc(-WELL_L - .012, WELL_W + .02, -1, 26, .5); disc(-WELL_B, WELL_W, 1, L.GRAVEL, .25);
  return m;
}
/* two posts, the bar with the rope wound on it, a small roof; high enough to climb in under. The bucket stands on the rim by a post */
function wellTopMesh() {
  const m = new Mesh();
  for (const s of [-1, 1]) { pole(m, [s * .87, -1.4, 0], [s * .85, 2.62, 0], .07, L.DEAD, 70 + s); pole(m, [s * .85, 2.2, 0], [s * .5, 2.62, 0], .035, L.DEAD, 76 + s) }
  pole(m, [-1.02, 2.12, 0], [1.02, 2.12, 0], .05, L.DEAD, 72);
  board(m, [0, 2.95, 0], [0, 2.32, -.85], 2.15, .03, L.PLANK, [0, 1, 0]);
  /* most of the boards on the other side are gone: from the water one sees the sky through it, small and far up */
  for (const [x, w, k] of [[-.95, .24, 1], [-.66, .2, .62], [.96, .22, 1]]) board(m, [x, 2.95, 0], [x, lerp(2.95, 2.32, k), .85 * k], w, .03, L.PLANK, [0, 1, 0]); pole(m, [-1.07, 2.31, .85], [1.07, 2.3, .85], .028, L.DEAD, 79);
  m.tube([[-.2, 2.12, 0], [.2, 2.12, 0]], [.085, .085], 10, 21, {ur: 1, vs: 14, cap: 21});
  { const c = [.63, 0, .46]; m.tube([[c[0], WELL_H + .005, c[2]], [c[0], WELL_H + .25, c[2]]], [.095, .115], 10, L.PLANK, {ur: 1, cap: L.PLANK}); m.tube([[.2, 2.06, 0], [.38, 1.4, .24], [c[0] + .02, WELL_H + .33, c[2]]], [.007, .007, .007], 3, 21, {ur: 1}); m.tube([[c[0] - .11, WELL_H + .24, c[2]], [c[0], WELL_H + .35, c[2]], [c[0] + .11, WELL_H + .24, c[2]]], [.006, .006, .006], 3, 21, {ur: 1}) }
  return m;
}
