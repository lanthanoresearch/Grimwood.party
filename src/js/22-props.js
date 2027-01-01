/* ===== Props: benches, picnic tables, fences, lampposts, campfires, cars, outhouses, hunting stands,
   a water tower, wells, graves, woodpiles, hay and signposts (bridges: 22b-spans) =====
   Each type has a mesh (built once in buildAssets), colliders in its own frame, seats and lights.
   PROPS is regenerated every match by buildProps(), seeded like the rest of the world. */

let PROPS = [], PGRID = new Map(), PCH = new Map(), PLIGHTS = [], ROCKC = [];

/* a board from a to b: width w across, thickness t, its face turned toward `up` */
function board(m, a, b, w, t, layer, up = [0, 1, 0], o = {}) {
  const d = sub(b, a), l = len(d), z = mul(d, 1 / l);
  let x = cross(up, z); x = len(x) < 1e-4 ? norm(cross([1, 0, 0], z)) : norm(x);
  const y = cross(z, x);
  box(m, mix3(a, b, .5), [w / 2, t / 2, l / 2], [...x, ...y, ...z], layer, { us: .25, ...o });
}
/* a rough natural pole (fence posts, rails, legs) */
function pole(m, a, b, r, layer, seed, o = {}) {
  const R = rng(seed), n = o.n || 4, pts = [], rad = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = mix3(a, b, t), w = i && i < n ? .012 + r * .25 : 0;
    pts.push([p[0] + (R() - .5) * w, p[1] + (R() - .5) * w - (o.sag || 0) * sin(t * PI), p[2] + (R() - .5) * w]);
    rad.push(r * (1 - .12 * t) * (.92 + .16 * R()));
  }
  m.tube(pts, rad, o.sides || 7, layer, { ur: 1, vs: o.vs || .7, cap: o.cap ?? L.RINGS });
}
/* a ring of stones */
function stones(m, cx, cz, R_, n, k, seed, y = 0) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + r() * .2, [v, f] = icosphere(1), b = m.n, s = k * (.8 + .5 * r()), sq = .6 + .3 * r(), rot = r() * 6;
    v.forEach(p => {
      const q = [p[0] * cos(rot) - p[2] * sin(rot), p[1], p[0] * sin(rot) + p[2] * cos(rot)];
      const bump = 1 + .12 * n3(p[0] * 3 + i, p[1] * 3, p[2] * 3);
      m.vt([cx + cos(a) * R_ + q[0] * s * bump, y + (q[1] * sq + .25) * s * bump, cz + sin(a) * R_ + q[2] * s * bump], p, q[0] * .5 + i * .3, q[2] * .5 + q[1] * .3, .55 + .45 * smooth(-.6, .6, p[1]), 0, L.ROCK);
    });
    f.forEach(t => m.i.push(t[0] + b, t[1] + b, t[2] + b));
  }
}

/* --- meshes --- */
function benchMesh() {
  const m = new Mesh(), W = .92, I = 26;
  for (const s of [-1, 1]) {           /* cast-iron ends: legs, a seat bracket, an armrest that curls */
    const x = s * W;
    m.tube([[x, 0, .28], [x, .2, .26], [x, .43, .2]], [.028, .024, .022], 6, I, { ur: 1 });
    m.tube([[x, 0, -.26], [x, .2, -.2], [x, .43, -.12], [x, .62, -.22], [x, .86, -.3]], [.028, .024, .022, .022, .02], 6, I, { ur: 1 });
    m.tube([[x, .43, .3], [x, .44, 0], [x, .42, -.24]], [.022, .02, .02], 6, I, { ur: 1 });
    m.tube([[x, .43, .2], [x, .6, .24], [x, .66, .1], [x, .64, -.12], [x, .6, -.2]], [.018, .02, .02, .02, .018], 6, I, { ur: 1 });
  }
  const R = rng(4);
  for (let i = 0; i < 5; i++) {         /* seat slats */
    const z = .27 - i * .12, y = .455 - i * .005;
    board(m, [-W - .06, y, z], [W + .06, y + (R() - .5) * .006, z], .085, .03, L.PAINT, [0, 1, 0], { ou: R() });
  }
  for (let i = 0; i < 3; i++) {         /* back slats lean back */
    const y = .56 + i * .11, z = -.2 - i * .035;
    board(m, [-W - .06, y, z], [W + .06, y, z], .085, .028, L.PAINT, [0, .3, 1], { ou: R() });
  }
  return m;
}
function picnicMesh() {
  const m = new Mesh(), R = rng(8), P = L.DEAD;
  for (let i = 0; i < 5; i++) board(m, [-.95, .76, -.36 + i * .18], [.95, .76, -.36 + i * .18], .165, .04, P, [0, 1, 0], { ou: R() });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) board(m, [-.95, .45, s * (.56 + i * .14)], [.95, .45, s * (.56 + i * .14)], .13, .04, P, [0, 1, 0], { ou: R() });
    for (const x of [-.62, .62]) {
      board(m, [x, .02, s * .72], [x, .74, s * .05], .12, .05, P, [s, 0, 0], { ou: R() });    /* A-frame legs */
    }
  }
  for (const x of [-.62, .62]) board(m, [x, .425, -.78], [x, .425, .78], .07, .05, P, [1, 0, 0], { ou: R() });
  board(m, [-.62, .66, 0], [.62, .66, 0], .08, .05, P, [0, 0, 1]);
  return m;
}
/* g: how much the ground rises along it. The posts stay upright, the rails go with the land */
function fenceMesh(broken, g = 0) {
  const m = new Mesh(), D = L.DEAD;
  pole(m, [-1.5, -.65, 0], [-1.5, 1.15, 0], .065, D, 11);
  pole(m, [1.5, -.65, 0], [1.5, 1.05, 0], .065, D, 12);
  pole(m, [-1.58, .95, .05], [1.58, .9, .05], .05, D, 13, { sag: .03, n: 5 });
  if (broken) pole(m, [-1.55, .48, .06], [1.2, .02, .4], .048, D, 14, { n: 5 });
  else pole(m, [-1.58, .5, .05], [1.58, .47, .05], .05, D, 14, { sag: .025, n: 5 });
  if (g) for (let i = 0; i < m.n; i++) m.v[i * 12 + 1] += g * m.v[i * 12];
  return m;
}
/* an old wooden pole with an iron arm and a lantern hanging from it */
function lamppostMesh(lit) {
  const m = new Mesh(), M = 26;
  m.tube([[0, -.5, 0], [0, 2, .01], [0, 4.6, 0]], [.13, .115, .1], 10, L.DEAD, { ur: 2, vs: .35, cap: L.RINGS });
  m.tube([[0, 4.15, -.05], [0, 4.22, .3], [0, 4.3, .62], [0, 4.33, .78]], [.025, .024, .022, .02], 6, M, { ur: 1 });
  m.tube([[0, 3.85, .02], [0, 4.0, .3], [0, 4.22, .45]], [.016, .016, .014], 5, M, { ur: 1 });
  m.tube([[0, 4.33, .78], [0, 4.28, .78], [0, 4.2, .78]], [.012, .012, .012], 5, M, { ur: 1 });
  m.tube([[0, 4.24, .78], [0, 4.18, .78], [0, 4.06, .78]], [.03, .13, .17], 12, M, { ur: 1 });       /* shade */
  m.tube([[0, 4.09, .78], [0, 3.98, .78], [0, 3.92, .78]], [.06, .075, .03], 10, lit ? 27 : 25, { ur: 1, cap: lit ? 27 : 25 });
  for (const s of [-1, 1]) m.tube([[s * .08, 4.06, .78], [s * .07, 3.95, .78]], [.006, .006], 4, M, { ur: 1 });
  return m;
}
function fireMesh(lit) {
  const m = new Mesh(), r = rng(lit ? 61 : 62);
  stones(m, 0, 0, .62, 12, .17, 5, -.05);
  /* charred logs leaning into the middle */
  for (let i = 0; i < 5; i++) {
    const a = i * 1.27 + r() * .3, l = .55 + r() * .2;
    m.tube([[cos(a) * l, .04, sin(a) * l], [cos(a) * .08, .2 + r() * .08, sin(a) * .08]], [.055, .045], 6, i % 2 ? 21 : L.OAK, { ur: 1, cap: 21 });
  }
  m.tube([[0, -.02, 0], [0, .02, 0]], [.5, .45], 12, 21, { ur: 1, cap: 21 });       /* ash */
  /* a log to sit on */
  m.tube([[-.85, .22, 1.55], [.95, .24, 1.62]], [.22, .2], 12, L.PINE, { ur: 2, vs: .4, cap: L.RINGS });
  return m;
}
function outhouseMesh() {
  const m = new Mesh(), R = rng(21), W = .62, D = .62, H = 2.25, P = L.PLANK;
  for (const s of [-1, 1]) {
    for (let x = -W + .06; x < W; x += .125) if (s < 0 || abs(x) > .42) board(m, [x, 0, s * D], [x, H - (s > 0 ? 0 : .22) - (R() < .1 ? .1 : 0), s * D], .12, .022, P, [0, 0, s], { ou: R() });
    for (let z = -D + .06; z < D; z += .125) board(m, [s * W, 0, z], [s * W, H - .11 - z * .18, z], .12, .022, P, [s, 0, 0], { ou: R() });
  }
  /* the door stands open (go in, sit down), with its crescent moon; over it a lintel, inside the bench with its hole */
  const dr = (x, y, z) => [-.44 - (z || 0) - x * .27, y, D + .03 + x * .96];
  board(m, dr(.42, .05), dr(.42, 1.95), .06, .03, L.DEAD, [1, 0, .27]);
  for (let i = 0; i < 7; i++) board(m, dr(.05 + i * .115, .06, .02), dr(.05 + i * .115, 1.92, .02), .11, .022, L.PAINT, [1, 0, .27], { ou: R() });
  for (let i = 0; i < 9; i++) { const q = -1.1 + i * .27, b = q + .27; board(m, dr(.42 + cos(q) * .09, 1.62 + sin(q) * .09, .036), dr(.42 + cos(b) * .09, 1.62 + sin(b) * .09, .036), .035, .01, 22, [-1, 0, -.27]) }
  board(m, [-.44, 2.05, D], [.44, 2.05, D], .22, .024, P, [0, 0, 1], { ou: R() });
  for (let i = 0; i < 3; i++) board(m, [-W, .44, -.54 + i * .14], [W, .44, -.54 + i * .14], .135, .03, P, [0, 1, 0], { ou: R() });
  for (let i = 0; i < 3; i++) board(m, [-W, .08 + i * .14, -.2], [W, .08 + i * .14, -.2], .135, .022, P, [0, 0, 1], { ou: R() });
  { const n = 14; for (let i = 0; i < n; i++) { const q = i / n * TAU, b = (i + 1) / n * TAU; board(m, [cos(q) * .06, .458, -.4 + sin(q) * .06], [cos(b) * .06, .458, -.4 + sin(b) * .06], .11, .004, 24, [0, 1, 0]) } }
  /* tin roof */
  board(m, [0, H + .03, D + .18], [0, H - .24, -D - .18], W * 2 + .3, .02, L.RUST, [0, 1, 0]);
  return m;
}
function standMesh() {
  const m = new Mesh(), D = L.DEAD, H = 3.4, r = rng(31);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pole(m, [x * 1.05, -.3, z * 1.05], [x * .72, H + 1.0, z * .72], .075, D, 40 + x * 3 + z);
  for (const s of [-1, 1]) { board(m, [-.82, 1.6, s * .82], [.82, 1.6, s * .82], .1, .05, D, [0, 0, s]); board(m, [s * .82, 1.2, -.82], [s * .82, 2.0, .82], .1, .05, D, [s, 0, 0]) }
  for (let i = 0; i < 8; i++) board(m, [-.85, H, -.8 + i * .228], [.85, H, -.8 + i * .228], .21, .04, L.PLANK, [0, 1, 0], { ou: r() });
  for (const s of [-1, 1]) { board(m, [-.78, H + .95, s * .78], [.78, H + .95, s * .78], .09, .05, D, [0, 0, s]); board(m, [s * .78, H + .95, -.78], [s * .78, H + .95, .78], .09, .05, D, [s, 0, 0]) }
  board(m, [-.78, H + .5, -.78], [.78, H + .5, -.78], .09, .05, D, [0, 0, -1]);
  /* ladder */
  for (const s of [-1, 1]) pole(m, [s * .24, -.2, 1.9], [s * .22, H + .1, .86], .04, D, 50 + s);
  for (let i = 0; i < 10; i++) { const t = (i + .5) / 10; m.tube([[-.24, lerp(-.2, H, t), lerp(1.9, .86, t)], [.24, lerp(-.2, H, t), lerp(1.9, .86, t)]], [.025, .025], 5, D, { ur: 1 }) }
  /* camo cloth wrapped on the rail */
  for (const s of [-1, 1]) board(m, [-.76, H + .48, s * .8], [.76, H + .48, s * .8], .9, .01, 28, [0, 0, s]);
  return m;
}
function towerMesh() {
  const m = new Mesh(), I = 26, H = 9.5;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.tube([[x * 2.6, -.5, z * 2.6], [x * 1.9, H + .2, z * 1.9]], [.13, .11], 8, I, { ur: 1, cap: I });
  for (let k = 0; k < 3; k++) {                 /* cross bracing */
    const y0 = .6 + k * 3, y1 = y0 + 2.9, w0 = 2.6 - k * .23, w1 = w0 - .22;
    for (let s = 0; s < 4; s++) {
      const a = s * PI / 2, c = [cos(a), sin(a)], p = [-sin(a), cos(a)];
      const P = (w, y, t) => [c[0] * w + p[0] * w * t, y, c[1] * w + p[1] * w * t];
      m.tube([P(w0, y0, -1), P(w1, y1, 1)], [.025, .025], 4, I, { ur: 1 });
      m.tube([P(w0, y0, 1), P(w1, y1, -1)], [.025, .025], 4, I, { ur: 1 });
      m.tube([P(w1, y1, -1), P(w1, y1, 1)], [.04, .04], 5, I, { ur: 1 });
    }
  }
  /* the tank: riveted, rusty, with a conical cap and a walkway */
  const pts = [], rad = [];
  for (let i = 0; i <= 8; i++) { pts.push([0, H + .2 + i * .6, 0]); rad.push(2.7 + (i == 0 || i == 8 ? -.05 : 0)) }
  m.tube(pts, rad, 28, L.RUST, { ur: 5, vs: .3 });
  m.tube([[0, H + .2, 0], [0, H, 0]], [2.65, 1.2], 28, L.RUST, { ur: 5, cap: L.RUST });
  m.tube([[0, H + 5, 0], [0, H + 5.15, 0], [0, H + 6.6, 0], [0, H + 6.8, 0]], [2.85, 2.85, .5, .08], 28, L.RUST, { ur: 5 });
  m.tube([[0, H + .1, 0], [0, H + .15, 0]], [3.3, 3.3], 28, 26, { ur: 6 });
  /* the rail has an opening at the ladder (+z) so you can step on and off the walkway */
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; if (sin(a) > .9 && abs(cos(a)) < .24) continue; m.tube([[cos(a) * 3.28, H + .15, sin(a) * 3.28], [cos(a) * 3.28, H + 1.15, sin(a) * 3.28]], [.02, .02], 4, I, { ur: 1 }) }
  { const p = [], a0 = PI / 2 + .22, a1 = PI / 2 + TAU - .22; for (let i = 0; i <= 30; i++) { const a = lerp(a0, a1, i / 30); p.push([cos(a) * 3.28, H + 1.15, sin(a) * 3.28]) } m.tube(p, p.map(() => .025), 4, I, { ur: 1 }) }
  /* the ladder runs up the outside of the walkway, clear of it at the top */
  for (const s of [-1, 1]) m.tube([[s * .22, -.3, 3.05], [s * .22, H + .1, 3.05]], [.025, .025], 4, I, { ur: 1 });
  for (let i = 0; i < 30; i++) { const y = lerp(-.3, H + .1, (i + .5) / 30); m.tube([[-.22, y, 3.05], [.22, y, 3.05]], [.016, .016], 4, I, { ur: 1 }) }
  return m;
}
function wellMesh() {
  const m = new Mesh(), S = L.STONE;
  const ring = (r, y0, y1) => m.tube([[0, y0, 0], [0, y1, 0]], [r, r], 24, S, { ur: 4, vs: .5 });
  ring(.92, -.3, .78); ring(.66, .78, -.3);              /* outer and inner walls */
  { const b = m.n; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; m.vt([cos(a) * .66, .78, sin(a) * .66], [0, 1, 0], cos(a) * .3, sin(a) * .3, 1, 0, S); m.vt([cos(a) * .92, .78, sin(a) * .92], [0, 1, 0], cos(a) * .45, sin(a) * .45, 1, 0, S) } for (let i = 0; i < 24; i++) { const k = b + i * 2; m.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
  /* (the shaft below, 14 metres of it, is 22h's) */
  for (const s of [-1, 1]) pole(m, [s * .86, 0, 0], [s * .84, 2.1, 0], .07, L.DEAD, 70 + s);
  pole(m, [-.95, 1.72, 0], [.95, 1.72, 0], .05, L.DEAD, 72);
  for (const s of [-1, 1]) board(m, [0, 2.45, 0], [0, 1.85, s * .85], 2.1, .03, L.PLANK, [0, 1, 0]);
  m.tube([[0, 1.72, 0], [0, 1.1, 0]], [.006, .006], 3, 21, { ur: 1 });
  m.tube([[0, 1.1, 0], [0, .86, 0]], [.11, .13], 10, L.PLANK, { ur: 1, cap: L.PLANK });
  return m;
}
function graveMesh(v) {
  const m = new Mesh(), r = rng(80 + v);
  if (v == 0) {          /* a headstone with a rounded top, sinking a little */
    const lean = (r() - .5) * .16;
    box(m, [0, .38, 0], [.28, .4, .07], rotYXZ(0, lean, (r() - .5) * .1), L.STONE, { us: .8 });
    m.tube([[0, .78, -.07], [0, .78, .07]], [.28, .28], 12, L.STONE, { ur: 1, cap: L.STONE });
    box(m, [0, .02, .55], [.32, .05, .5], rotYXZ(0, .04, 0), L.LITTER, { us: .6 });
  } else {               /* a wooden cross */
    pole(m, [0, -.3, 0], [0, 1.1, 0], .045, L.DEAD, 90, { n: 2 });
    pole(m, [-.32, .78, 0], [.32, .8, 0], .04, L.DEAD, 91, { n: 2 });
    box(m, [0, .02, .55], [.3, .06, .52], I3, L.LITTER, { us: .6 });
  }
  return m;
}
function woodpileMesh() {
  const m = new Mesh(), r = rng(33);
  for (const s of [-1, 1]) pole(m, [s * 1.15, -.2, 0], [s * 1.15, 1.25, 0], .05, L.DEAD, 33 + s, { n: 2 });
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - (row > 3 ? 2 : 0); i++) {
    const x = -1.0 + i * .25 + (row % 2) * .12, y = .12 + row * .21, R_ = .1 + r() * .03;
    if (x > 1.05) continue;
    m.tube([[x, y, -.42 + r() * .06], [x, y, .42 + r() * .06]], [R_, R_], 7, i % 3 ? L.OAK : L.BIRCH, { ur: 1, vs: .5, cap: L.RINGS });
  }
  board(m, [0, 1.25, .55], [0, 1.15, -.55], 2.6, .02, L.RUST, [0, 1, 0]);
  return m;
}
function hayMesh() {
  const m = new Mesh();
  m.tube([[0, .62, -.65], [0, .62, .65]], [.62, .62], 20, 35, { ur: 3, vs: .8, cap: 35 });
  return m;
}
function signMesh() {
  const m = new Mesh();
  pole(m, [0, -.3, 0], [0, 2.1, 0], .06, L.DEAD, 5, { n: 2 });
  board(m, [-.05, 1.75, .07], [.75, 1.8, .07], .2, .025, L.PLANK, [0, 0, 1]);
  board(m, [.05, 1.45, .07], [-.7, 1.38, .07], .18, .025, L.PLANK, [0, 0, 1]);
  return m;
}
/* --- types: mesh, footprint and what it does ---
   col: boxes [cx, cz, hx, hz, top, walk, step: how high a step up onto it is taken in a stride (.35; a footbridge's end
   stands up to .55 over the lower bank and was a wall to walk into)] and circles {c:[x,z], r, top}, in the prop's own frame.
   clear: ground kept free of trees and brush. far: drawn from further away. */
/* the water tower's walkway is a ring round the tank at 9.6 m; the tank itself is solid up there */
function towerWalk(u, w, y, P) { const r = hypot(u, w); return r <= 3.33 && r >= 2.70 && y > 8.85 && y < 10.4 ? 9.6 : null }
function towerPush(u, w, y, rad, P) {
  const r = hypot(u, w), R = 2.68 + min(rad, .8) * .45;
  if (y > 8.9 && y < 15.2 && r < R) { const k = R + .02; return r > 1e-3 ? [u / r * k, w / r * k] : [0, k] }
  return null;
}
const LADDER_TOWER = {ub: 0, wb: 3.05, wt: 3.05, y0: 0, y1: 9.6, off: .26, exTop: [0, 2.97], exBot: [0, 3.50]};
const LADDER_STAND = {ub: 0, wb: 1.90, wt: .86, y0: 0, y1: 3.40, off: .24, exTop: [0, .54], exBot: [0, 2.32]};
const PT = {
  bench:    { mesh: benchMesh, r: 1.2, clear: 2.2, col: [[0, 0, .95, .3, .47, 1, .35, .4], [-.92, 0, .03, .27, .42, 0], [.92, 0, .03, .27, .42, 0]], seats: [[0, .45, .08, 0]] },   /* (its back is at -z) */
  picnic:   { mesh: picnicMesh, r: 1.4, clear: 3, col: [[0, 0, .95, .42, .78, 1, .35, .39], [0, .62, .95, .14, .47, 1, .35, .39], [0, -.62, .95, .14, .47, 1, .35, .39], ...[-1, 1].flatMap(s => [-.62, .62].map(x => [x, s * .58, .04, .14, .42, 0]))], seats: [[-.4, .45, .62, PI], [.4, .45, -.62, 0]] },
  fence:    { mesh: () => fenceMesh(0), r: 1.7, clear: 1.6, col: [[0, 0, 1.55, .07, 1.1, 0]] },
  fenceB:   { mesh: () => fenceMesh(1), r: 1.7, clear: 1.6, col: [[-1.5, 0, .08, .08, 1.1, 0], [1.5, 0, .08, .08, 1.1, 0]] },
  lamppost: { mesh: () => lamppostMesh(1), r: 1, clear: 1.4, col: [{ c: [0, 0], r: .14, top: 4.6 }], light: [0, 3.98, .78], far: 1 },
  lampdead: { mesh: () => lamppostMesh(0), r: 1, clear: 1.4, col: [{ c: [0, 0], r: .14, top: 4.6 }], far: 1 },
  fire:     { mesh: () => fireMesh(1), r: 2, clear: 3.5, col: [[0, 1.58, .95, .22, .44, 1]], seats: [[-.3, .44, 1.58, PI], [.45, .44, 1.6, PI]], fire: [0, .05, 0] },
  fireCold: { mesh: () => fireMesh(0), r: 2, clear: 3.5, col: [[0, 1.58, .95, .22, .44, 1]], seats: [[-.3, .44, 1.58, PI]] },
  car:      { mesh: null, r: 2.6, clear: 3.5, col: [[0, 0, CAR.w, CAR.l, .92, 1, .35, CARUN], [0, -.33, .64, .78, 1.4, 1, .35, CARUN], [1.13, .60, .2, .1, .95, 0, 0, CARUN], [1.5, .43, .2, .1, .95, 0, 0, CARUN], ...CAR_WHEELS.map(([x, z, X, Z]) => [x, z, X, Z, .7, 0])] },
  carFlip:  { mesh: null, r: 2.6, clear: 3.5, col: [[0, 0, CAR.w, CAR.l, 1.05, 1]] },
  outhouse: { mesh: outhouseMesh, r: 1.2, clear: 2.4, col: [[-.63, 0, .03, .65, 2.3, 0], [.63, 0, .03, .65, 2.3, 0], [0, -.63, .66, .03, 2.3, 0], [-.53, .63, .11, .03, 2.3, 0], [.53, .63, .11, .03, 2.3, 0], [-.68, 1.03, .03, .4, 1.95, 0], [0, -.4, .6, .2, .45, 1], [0, 0, .7, .75, 2.4, 1, .35, 2]], seats: [[0, .45, -.34, 0]] },
  stand:    { mesh: standMesh, r: 2, clear: 3.5, col: [{ c: [-1, -1], r: .09, top: 4.4 }, { c: [1, -1], r: .09, top: 4.4 }, { c: [-1, 1], r: .09, top: 4.4 }, { c: [1, 1], r: .09, top: 4.4 }, [0, 0, .85, .85, 3.42, 2]], ladder: LADDER_STAND, far: 1 },
  tower:    { mesh: towerMesh, r: 4, clear: 7, col: [{ c: [-2.5, -2.5], r: .16, top: 9.6 }, { c: [2.5, -2.5], r: .16, top: 9.6 }, { c: [-2.5, 2.5], r: .16, top: 9.6 }, { c: [2.5, 2.5], r: .16, top: 9.6 }], ladder: LADDER_TOWER, sf: towerWalk, cf: towerPush, far: 2 },
  well:     { mesh: wellMesh, r: 1.3, clear: 2.5, col: [{ c: [0, 0], r: .95, top: .8 }] },
  grave:    { mesh: () => graveMesh(0), r: .6, clear: 1.2, col: [[0, 0, .3, .1, .82, 0]] },
  cross:    { mesh: () => graveMesh(1), r: .6, clear: 1.2, col: [{ c: [0, 0], r: .06, top: 1.1 }] },
  woodpile: { mesh: woodpileMesh, r: 1.5, clear: 2.2, col: [[0, 0, 1.2, .5, 1.25, 1]] },
  hay:      { mesh: hayMesh, r: 1, clear: 1.5, col: [{ c: [0, 0], r: .62, top: 1.24 }] },
  scare:    { mesh: scareMesh, r: .9, clear: 1, col: [{ c: [0, 0], r: .07, top: 2.4 }] },
  sign:     { mesh: signMesh, r: .9, clear: 1.2, col: [{ c: [0, 0], r: .07, top: 2.1 }] },
};
/* what lies on the ground lies as the ground does; what stands upright (DEEP: how far its feet go down) stands on the higher side of its
   ground, its feet long enough for the lower */
const LAID = new Set(['car', 'carFlip', 'pickup', 'tractor', 'wagon', 'picnic', 'bench', 'hay', 'fire', 'fireCold', 'grave', 'cross']), DEEP = {stand: 1.5, tower: 3, well: 1.2, outhouse: .5};
const propDeep = (k, m) => { const D = DEEP[k]; if (D) { let lo = 1e9; for (let i = 0; i < m.n; i++) lo = min(lo, m.v[i * 12 + 1]); for (let i = 0; i < m.n; i++) if (m.v[i * 12 + 1] < lo + .06) m.v[i * 12 + 1] -= D } return m };
/* the height and lie of one thing on the land */
function propLay(p) {
  const T = PT[p.k], at = (u, w) => { const [x, z] = pW(p, u, w); return terrainH(x, z) };
  if (p.k == 'fence' || p.k == 'fenceB') { const a = at(-1.5, 0), b = at(1.5, 0), g = (b - a) / 3; p.y = (a + b) / 2 - .02; if (abs(g) > .75) { p.off = 1; return } const k = round(g * 10); p.gu = k / 10; if (k) p.mk = p.k + '#' + k; return }
  let lo = 1e9, hi = -1e9, hu = .3, hw = .3; const see = (u, w) => { const h = at(u, w); lo = min(lo, h); hi = max(hi, h); hu = max(hu, abs(u)); hw = max(hw, abs(w)) };
  for (const [u, w] of T.foot || []) see(u, w);
  for (const q of T.col) for (const [u, w] of Array.isArray(q) ? [[q[0] - q[2], q[1] - q[3]], [q[0] + q[2], q[1] - q[3]], [q[0] - q[2], q[1] + q[3]], [q[0] + q[2], q[1] + q[3]]] : p.k == 'well' ? [[.95, 0], [-.95, 0], [0, .95], [0, -.95]] : [q.c]) see(u, w);
  const c = terrainH(p.x, p.z), up = p.k == 'carFlip' ? 1.42 : 0;
  if (LAID.has(p.k)) {
    const cap = VEH[p.k] || p.k == 'car' ? .22 : .38, u = hu * .8, w = hw * .8, a = at(u, 0), b = at(-u, 0), d = at(0, w), e = at(0, -w);
    p.gu = clamp((a - b) / (2 * u), -cap, cap); p.gw = clamp((d - e) / (2 * w), -cap, cap); p.y = min(c, (a + b + d + e) / 4) - .02 + up; return;
  }
  if (DEEP[p.k]) { p.y = min(max(hi, c) - .03, min(lo, c) + (p.k == 'outhouse' ? .3 : DEEP[p.k] - .15)); return }
  p.y = min(lo, c) - .02;
}
const qLean = (gu, gw) => { const l = hypot(gu, 1, gw), x = -gu / l, y = 1 / l, z = -gw / l, q = [z, 0, -x, 1 + y], n = hypot(...q); return q.map(v => v / n) };
function buildPropMeshes() {
  for (const k in PT) if (!PT[k].crag) MS['p_' + k] = PT[k].mesh ? propDeep(k, PT[k].mesh()).build() : MS.wreck;
  spanMeshes(); natMeshes(); Object.assign(MS, mapMeshes());   // (the paper map, folded and open: 36d)
}

/* --- placement --- */
function addProp(k, x, z, yaw, o = {}) {
  const p = { k, x, z, yaw, c: cos(yaw), s: sin(yaw), id: PROPS.length, ...o };
  PROPS.push(p);
  return p;
}
const pW = (p, x, z) => [p.x + x * p.c + z * p.s, p.z - x * p.s + z * p.c];      /* prop frame -> world */
/* how high the ground line of a thing is at a spot in its own frame: what lies on a slope goes with the land (owner message 222) */
const propY = (P, u, w) => P.y + (P.gu || 0) * u + (P.gw || 0) * w;
const pL = (p, x, z) => { const X = x - p.x, Z = z - p.z; return [X * p.c - Z * p.s, X * p.s + Z * p.c] };

function buildProps(R, land, sites) {
  PROPS = []; PGRID = new Map(); PCH = new Map(); PLIGHTS = []; ROCKC = [];
  const same = XS.on && XS.v > 2, taken = same ? FIRSTL.taken.slice() : [];          /* circles already used by something */
  if (same) ROCKC = FIRSTL.rocks;   /* (the land was there first: 20g) */
  /* (the cheap questions first: with places everywhere, 20c, this is asked thousands of times) */
  const free = (x, z, r, own) => hypot(x, z) > 20 && rimDist(x, z) < -30 && !(XS.on && xsPath(x, z, r)) &&
    taken.every(t => { const R = t[2] + r, a = t[0] - x, b = t[1] - z; return a > R || a < -R || b > R || b < -R || hypot(a, b) > R }) &&
    sites.every(s => { const R = (s.R || 8) + r + 4, a = s.x - x, b = s.z - z; return a > R || a < -R || b > R || b < -R || s === own || hypot(a, b) > R }) &&
    !CLIFFS.some(C => abs(hypot(x - C.x, z - C.z) - C.R) < 9 + r) && waterAt(x, z) == null;
  const slope = (x, z) => abs(hPre(x + 2, z) - hPre(x - 2, z)) + abs(hPre(x, z + 2) - hPre(x, z - 2));
  const put = (k, x, z, yaw, o) => { const p = addProp(k, x, z, yaw, o); taken.push([x, z, PT[k].r]); return p };
  const along = (P, d) => {   /* point and heading at distance d along a polyline */
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, atan2(b[0] - a[0], b[1] - a[1])];
      d -= l;
    }
    return null;
  };
  const plen = P => { let s = 0; for (let i = 0; i < P.length - 1; i++) s += hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return s };
  const side = (q, o) => [q[0] + cos(q[2]) * o, q[1] - sin(q[2]) * o];    /* o metres to the right of the heading */

  /* the overlook: a bench to watch the sun go down, and a signpost */
  put('bench', 10.5, 6.5, -PI / 2 + .25);
  put('sign', 13, -7, -PI / 2 - .4);

  /* the road: lamps in stretches, fences, abandoned cars */
  if (ROAD) {
    const P = ROAD.pts, Lr = plen(P);
    const lampSites = sites.filter(s => s.t == 'lamp').map(s => polyDist(P, s.x, s.z)).filter(q => q[0] < 12);
    const stretches = [];
    for (let k = 0; k < 3; k++) { const c = R() * Lr; stretches.push([c - 110 - R() * 80, c + 110 + R() * 80]) }
    for (let d = 20; d < Lr - 20; d += 34 + R() * 8) {
      const q = along(P, d);
      if (!q) break;
      const nearLampSite = lampSites.some(([dd, i]) => abs(i * 9 - d) < 140);
      if (!nearLampSite && !stretches.some(s => d > s[0] && d < s[1])) continue;
      const sd = (floor(d / 34) % 2 ? 1 : -1) * (ROAD.w + 1.3), [x, z] = side(q, sd);
      if (!free(x, z, .6) || slope(x, z) > 2.5) continue;
      const dead = R() < .22;
      const p = put(dead ? 'lampdead' : 'lamppost', x, z, q[2] + (sd > 0 ? -PI / 2 : PI / 2), { flick: R() < .15 });
      if (!dead) PLIGHTS.push(p);
    }
    for (let k = 0; k < 2; k++) {        /* a fence beside the road */
      const d0 = R() * (Lr - 300) + 50, sd = (R() < .5 ? 1 : -1) * (ROAD.w + 3.2);
      for (let d = d0; d < d0 + 60 + R() * 90; d += 3.05) {
        const q = along(P, d); if (!q) break;
        const [x, z] = side(q, sd);
        if (!free(x, z, 1.3) || slope(x, z) > 3) continue;
        put(R() < .12 ? 'fenceB' : 'fence', x, z, q[2] + PI / 2 + (R() - .5) * .06);
      }
    }
    for (let k = 0, n = same ? round((3 + R() * 3) * [.5, .7, 1, 1.6, 2.4][XS.lv]) : 3 + (R() * 3 | 0), t = 0; k < n && t < n * 5; t++) {
      const q = along(P, 60 + R() * (Lr - 120)); if (!q) continue;
      const flip = R() < .25, sd = (R() < .5 ? 1 : -1) * (ROAD.w + (flip ? 4.5 : 1.6)), old = !flip && R() < .4;   /* an old pickup now and then (22e) */
      const [x, z] = side(q, sd);
      /* where it could have come to rest: not in the water, not across a bank */
      if (!free(x, z, 2.6) || waterAt(x, z) != null || [0, 1, 2, 3].some(i => abs(terrainH(x + [1.4, -1.4, 0, 0][i], z + [0, 0, 1.4, -1.4][i]) - terrainH(x, z)) > (flip ? .8 : .3))) continue;
      k++; put(flip ? 'carFlip' : old ? 'pickup' : 'car', x, z, q[2] + (R() < .5 ? PI : 0) + (R() - .5) * .5);
    }
  }
  /* around the buildings (free's last word: what belongs to a building may stand by that one) */
  for (const r of sites) {
    const at = (x, z) => toW(r, x, z);
    if (r.t == 'barn') {
      for (let i = 0; i < 3 + (R() * 4 | 0); i++) { /* (never in front of the gaps in that wall: 20-world barnSeg) */const hx = -6 - R() * 3, u = R() * 4.7, [x, z] = at(hx, u < 2.9 ? u - 3.2 : u + .8); if (free(x, z, .7, r)) put('hay', x, z, R() * TAU) }
      /* a paddock fence off one side, some of it fallen */
      const ox = 8, oz = -6, w = 6 + (R() * 3 | 0), d = 4 + (R() * 2 | 0);
      for (let i = 0; i < w; i++) for (const [x0, z0, yy] of [[ox + 1.5 + i * 3, oz, 0], [ox + 1.5 + i * 3, oz + d * 3, 0]]) { const [x, z] = at(x0, z0); if (R() < .9 && free(x, z, 1.2, r)) put(R() < .15 ? 'fenceB' : 'fence', x, z, r.yaw + yy) }
      for (let i = 0; i < d; i++) { const [x, z] = at(ox + w * 3, oz + 1.5 + i * 3); if (free(x, z, 1.2, r)) put('fence', x, z, r.yaw + PI / 2) }
    }
    if (r.t == 'cabin') {
      { const [x, z] = at(-4.4, -1); if (free(x, z, 1.2, r)) put('woodpile', x, z, r.yaw + PI / 2) }
      { const [x, z] = at(5 + R() * 3, -6 - R() * 3); if (free(x, z, 1.2, r) && slope(x, z) < 1.6) put('outhouse', x, z, r.yaw + PI * (R() < .5 ? .5 : 1)) }
      if (R() < .5) { const [x, z] = at(-3 - R() * 3, 7); if (free(x, z, 1.4, r)) put('well', x, z, R() * TAU) }
    }
    if (r.t == 'camp') { const [x, z] = at(-3.4, -3.2); if (free(x, z, 1.4, r)) put('picnic', x, z, r.yaw + .3) }
  }
  houseProps(R, sites, put, free, slope);   /* the farmhouses' furniture and yard (22f) */
  farmProps(R, sites, put, free, slope);   /* silos, tractors, wagons, pickups (22e) */
  if (XS.on) denseProps(R, sites, put, free, slope);   /* yards and what stands about by itself (20c) */
  if (STAND.v) siloPads(sites);
  /* landmarks out in the woods */
  const spot = (r0, r1, rad, tries = 60) => {
    for (let i = 0; i < tries; i++) {
      const a = R() * TAU, d = r0 + R() * (r1 - r0), x = cos(a) * d, z = sin(a) * d;
      if (free(x, z, rad) && slope(x, z) < 2.2) return [x, z];
    }
    return null;
  };
  { const s = spot(260, WORLD_R - 260, 9); if (s) { put('tower', s[0], s[1], R() * TAU); ROCKC.push() } }
  for (let k = 0; k < 2 + (R() * 2 | 0); k++) { const s = spot(120, WORLD_R - 120, 4); if (s) put('stand', s[0], s[1], R() * TAU) }
  for (let k = 0; k < 2; k++) { const s = spot(100, WORLD_R - 100, 2); if (s) put('well', s[0], s[1], R() * TAU) }
  { /* a forgotten graveyard behind a fence */
    const s = spot(200, WORLD_R - 200, 14);
    if (s) {
      const yaw = R() * TAU, g = { x: s[0], z: s[1], c: cos(yaw), s: sin(yaw) };
      taken.push([s[0], s[1], 13]);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        if (R() < .25) continue;
        const [x, z] = pW(g, -4.5 + i * 3 + (R() - .5) * .6, -4.5 + j * 3 + (R() - .5) * .5);
        addProp(R() < .6 ? 'grave' : 'cross', x, z, yaw + (R() - .5) * .3);
      }
      for (let i = 0; i < 4; i++) for (const [fx, fz, fy] of [[-6 + 1.5 + i * 3, -7.5, 0], [-6 + 1.5 + i * 3, 7.5, 0], [-7.5, -6 + 1.5 + i * 3, PI / 2], [7.5, -6 + 1.5 + i * 3, PI / 2]]) {
        if (fz > 7 && i == 1) continue;   /* the gate */
        const [x, z] = pW(g, fx, fz);
        if (R() < .92) addProp(R() < .2 ? 'fenceB' : 'fence', x, z, yaw + fy);
      }
    }
  }
  /* small campfires, some still burning; picnic spots; benches by the trails */
  for (let k = 0; k < 9; k++) {
    const s = spot(60, WORLD_R - 90, 3.5); if (!s) continue;
    const lit = R() < .5, p = put(lit ? 'fire' : 'fireCold', s[0], s[1], R() * TAU, { fire: 1 });
    if (lit) PLIGHTS.push(p);
  }
  for (let k = 0; k < 3; k++) { const s = spot(80, WORLD_R - 120, 3); if (s) { put('picnic', s[0], s[1], R() * TAU); if (R() < .6) { const [x, z] = [s[0] + 3.5, s[1] + 1]; if (free(x, z, 1)) put('bench', x, z, R() * TAU) } } }
  for (const T of TRAILS) {
    const Lt = plen(T.pts);
    for (let d = 40 + R() * 60; d < Lt - 30; d += 140 + R() * 160) {
      const q = along(T.pts, d); if (!q) break;
      const sd = (R() < .5 ? 1 : -1) * (T.w + 1.4), [x, z] = side(q, sd);
      if (!free(x, z, 1.2) || slope(x, z) > 1.6) continue;
      const k = R() < .7 ? 'bench' : 'sign'; put(k, x, z, q[2] + (sd > 0 == (k == 'sign') ? PI / 2 : -PI / 2));   /* (a bench faces the trail) */
    }
  }
  /* bridges, each fitted to its own gap: 22b-spans */
  if (!same) {
  spansBuild(R, sites, taken);
  /* rock outcrops: clusters of big boulders (chunks add the rocks) */
  for (let k = 0; k < 16; k++) {
    const s = spot(90, WORLD_R - 60, 10, 30); if (!s) continue;
    ROCKC.push({ x: s[0], z: s[1], r: 6 + R() * 10, n: 3 + (R() * 6 | 0), s: 1 + R() * 1.6, seed: R() * 1e6 | 0 });
    taken.push([s[0], s[1], 10]);
  }
  for (const C of CLIFFS) {               /* fallen rock at the foot of every cliff */
    for (let i = 0; i < 9; i++) {
      const t = (R() - .5) * 2 * C.hs * .85, a = C.a + t, rr = C.R + C.up * (4 + R() * 6);
      ROCKC.push({ x: C.x + cos(a) * rr, z: C.z + sin(a) * rr, r: 3 + R() * 4, n: 2 + (R() * 3 | 0), s: .8 + R() * 1.2, seed: R() * 1e6 | 0 });
    }
  }
  }
  /* old crates, a long walk from the start (40b) */
  gunCrates(R, spot, sites, free, slope);
  if (FLD.on) fieldProps(put, free);   /* bales, fences, scarecrows (20b) */
  if (same) cragsStand(); else CRAGS = [];   /* (chosen with the land: 20g, 22i) */
  if (STAND.v) standAll(sites);   /* everything on its ground: 22g */
  /* heights, grids */
  for (const p of PROPS) {
    if (p.y == null) propLay(p);
    if (p.k == 'gcrate' && !STAND.v) p.y = crateY(p);
    p.q = p.k == 'carFlip' ? m3q(m3m(rotYXZ(p.yaw, 0, 0), rotYXZ(0, 0, PI))) : qY(p.yaw);
    if (STAND_LAID(p.k) && (p.gu || p.gw)) p.q = p.k == 'carFlip' ? qMul(qMul(qY(p.yaw), qLean(p.gu, p.gw)), [0, 0, 1, 0]) : qMul(p.q, qLean(p.gu, p.gw));
    if (p.off) continue;   /* (a panel across a drop: a gap in the fence) */
    const T = PT[p.k], rr = max(T.r, T.clear || 0) + 1.2;
    for (let i = floor((p.x - rr) / FG); i <= floor((p.x + rr) / FG); i++) for (let j = floor((p.z - rr) / FG); j <= floor((p.z + rr) / FG); j++) {
      const k = i * 65536 + j; let a = PGRID.get(k); if (!a) PGRID.set(k, a = []); a.push(p);
    }
    const ck = floor(p.x / CH) * 4096 + floor(p.z / CH); let a = PCH.get(ck); if (!a) PCH.set(ck, a = []); a.push(p);
  }
}
/* props whose footprint may touch (x,z) */
function propsAt(x, z) { return PGRID.get(fgk(x, z)) || [] }

/* --- physics against props --- */
function propCollide(p, rad, n) {
  let hit = 0;
  for (const P of propsAt(p[0], p[2])) {
    const T = PT[P.k]; if (carThing && P.k == 'car') continue;
    if (p[1] > P.y + T.r * 4 + 2) continue;
    let [u, w] = pL(P, p[0], p[2]), ch = 0; const Y = propY(P, u, w);
    if (T.cf) { const q = T.cf(u, w, p[1] - P.y, rad, P); if (q) { [u, w] = q; ch = 1 } }   /* a shape of its own: 22e */
    for (const q of carCol(P)) {
      if (Array.isArray(q)) {
        const [cx, cz, hx, hz, top, walk, step = .35] = q;
        if (p[1] > Y + top - (walk ? step : 0)) continue;       /* standing on it, or over it: a leap over a fence */
        if (walk == 2 && p[1] < Y + top - 2.2) continue;      /* under a raised platform */
        if (q[7] && p[1] + lowOf() < Y + q[7] + (lowOf() < 1 ? .04 : 0)) continue;      /* under it (42d-lying) */
        const a = u - cx, b = w - cz, r = min(rad, .45), px = hx + r - abs(a), pz = hz + r - abs(b);
        if (px > 0 && pz > 0) { if (px < pz) u += (a < 0 ? -1 : 1) * px; else w += (b < 0 ? -1 : 1) * pz; ch = 1 }
      } else {
        if (p[1] > Y + q.top) continue;
        const a = u - q.c[0], b = w - q.c[1], D = hypot(a, b), R_ = q.r + rad;
        if (P.k == 'well' && D < .72) continue;   /* (in the shaft: 22h) */
        if (D < R_ && D > 1e-4) { u = q.c[0] + a / D * R_; w = q.c[1] + b / D * R_; ch = 1 }
      }
    }
    if (ch) {
      const [x, z] = pW(P, u, w), dx = x - p[0], dz = z - p[2], d = hypot(dx, dz);
      if (d > 1e-4 && n) { n.n = [dx / d, dz / d]; n.thin = 0 }
      p[0] = x; p[2] = z; hit = 1;
    }
  }
  if (spanCollide(p, rad, n)) hit = 1; if (natCollide(p, rad, n)) hit = 1;
  return hit;
}
/* the highest prop surface under (x,z) that someone at height y can stand on */
function propSurf(x, z, y, h) {
  let k = null;
  for (const P of propsAt(x, z)) {
    const T = PT[P.k], [u, w] = pL(P, x, z), Y = propY(P, u, w);
    if (P.k == 'car') { if (lowOf() < 1 && y < Y + .6) continue;   /* (lying under it: 88u) */ const c = carStand(u, w, carThing && y < Y + 1.55, carG(P)); if (c != null) { const t = Y + c; if (y > t - .7 && t > h && !lieOver(t, h)) { h = t; k = 'metal' } } continue }
    if (T.sf) { const c = T.sf(u, w, y - P.y, P); if (c != null && P.y + c > h && !lieOver(P.y + c, h)) { h = P.y + c; k = T.sk || 'metal' } }
    for (const q of carCol(P)) {
      if (!Array.isArray(q) || !q[5]) continue;
      const [cx, cz, hx, hz, top] = q; if (q[7] && (lowOf() < 1 ? y < Y + top - .12 : y + lowOf() < Y + q[7])) continue;   /* lying under it, not on it */
      if (abs(u - cx) < hx && abs(w - cz) < hz) { const t = Y + top; if (y > t - .7 && t > h && !lieOver(t, h)) { h = t; k = P.k == 'car' || P.k == 'carFlip' ? 'metal' : 'wood' } }
    }
  }
  h = spanSurf(x, z, y, h); if (spanSurf.kind) k = spanSurf.kind; h = natSurf(x, z, h); if (natSurf.kind) k = natSurf.kind;
  propSurf.kind = k;
  return h;
}
/* does a ball of radius rad at p touch a prop? (camera sweeps, sight lines) */
/* (feet: where the feet of whoever asks are; a top that can be walked on and stepped up onto from there is no obstacle:
   the AI took the end of a footbridge for a wall and walked round in circles beside it) */
function propHit(p, rad, feet, thru) {
  if (feet != null && !thru) { const H = holeNear(p[0], p[2], rad + .25); if (H && H.open && abs(feet - H.y) < 1.5) return true }   /* (whoever walks goes round a pit: 22h) */
  for (const P of propsAt(p[0], p[2])) {
    if (sweep.car && VEH[P.k]) continue;
    if (thru && BREAKS[P.k]) continue;   /* the creature at a run goes through it (88g) */
    const T = PT[P.k], [u, w] = pL(P, p[0], p[2]), Y = propY(P, u, w), y = p[1] - Y;
    if (y > T.r * 4 + 2 || y < -1) continue;
    if (P.k == 'car' || P.k == 'carFlip') { if (P.k == 'car' ? carIn(u, y, w, rad, carG(P)) : carIn(-u, 1.42 - y, w, rad)) return true; continue }   /* its windows are open (02c) */
    if (T.hf && T.hf(u, w, y, rad, feet == null ? null : feet - P.y, P)) return true;
    for (const q of carCol(P)) {
      if (Array.isArray(q)) { if (feet != null && q[5] == 1 && Y + q[4] - feet < (q[6] || .5)) continue; if (abs(u - q[0]) < q[2] + rad && abs(w - q[1]) < q[3] + rad && y < q[4] + rad && !(q[7] && feet == null /* (nobody walks under it) */ && y < q[7] - rad * .5) && (q[5] != 2 || y > q[4] - .3 - rad)) return true }
      else if (hypot(u - q.c[0], w - q.c[1]) < q.r + rad && y < q.top) return true;
    }
  }
  return spanHit(p, rad, feet);
}
/* seats on props near p: [x, y, z, facing]. One with a back is not sat on from behind it, through the back */
const BACKED = new Set(['bench', 'chair', 'rocker', 'daybed']);
function propSeats(p, R_, out) {
  for (const P of propsAt(p[0], p[2])) {
    const T = PT[P.k]; if (!T.seats) continue;
    for (const s of T.seats) { const [x, z] = pW(P, s[0], s[2]), d = hypot(x - p[0], z - p[2]); if (BACKED.has(P.k) && (p[0] - x) * sin(P.yaw + s[3]) + (p[2] - z) * cos(P.yaw + s[3]) < -.35) continue; if (d < R_ + (s[4] || 0)/* a seat up between wheels is reached from further off */) out.push([d - (s[4] || 0), [x, propY(P, s[0], s[2]) + s[1], z, P.yaw + s[3], s[4] || 0]]) }
  }
}

/* --- lights for lampposts and campfires; 85-fx calls this while it gathers the frame's lights --- */
function worldLights(cam, LC, parts, T0) {
  for (const p of PLIGHTS) {
    const d = hypot(p.x - cam[0], p.z - cam[2]);
    if (d > 230) continue;
    if (p.fire) {
      const [x, z] = [p.x, p.z], y = p.y + .12, f = flick(p.id + 300) * 1.2;
      LC.push({ p: [x, y + .5, z], c: [15 * f, 5.6 * f, 1.5 * f], r: 28, i: p.id + 300 });
      if (d < 150) {
        const s = .36, fl = (q, k, sd) => { parts.push({ p: [q[0], q[1] + k * .8, q[2]], s: k * .82, r: 1.75, a: 0, t: 1, c: [1, 1, 1, 1], sd }); parts.push({ p: [q[0], q[1] + k * .4, q[2]], s: k * (2.4 + d * .05), t: 0, c: [.55 * f, .2 * f, .05 * f, .5] }) };
        fl([x, y, z], s, frac(p.id * .37)); fl([x + .1, y - .03, z + .08], s * .7, frac(p.id * .53));
      }
    } else {
      const T = PT[p.k], [x, z] = pW(p, T.light[0], T.light[2]), y = p.y + T.light[1];
      if (T.gl && !doorLit()) continue;
      const n = p.flick ? (sin(T0 * 23 + p.id) * sin(T0 * 5.1 + p.id * 2) > .55 ? .25 : 1) : 1, f = n * (.95 + .05 * sin(T0 * 41 + p.id));
      const g = T.gl || 1;   /* (a small lantern at a door, 20c: less of it) */
      LC.push({ p: [x, y - .08, z], c: [26 * f * g, 16 * f * g, 6.8 * f * g], r: g < 1 ? 20 : 34, i: p.id + 300 });
      parts.push({ p: [x, y - .06, z], s: (.9 + d * .018) * (g < 1 ? .3 + min(.7, d * .008) : 1), t: 0, c: [.8 * f, .45 * f, .16 * f, 1] });
    }
  }
}
