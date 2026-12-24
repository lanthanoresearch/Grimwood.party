/* ===== The winter wood: its meshes and shaders, and changing over =====
   The same trunks, houses and rocks as in summer (nothing anyone can stand on, climb or hide behind differs), dressed for
   winter as they are built: bare boughs and a few brown needles for the crowns, dead canes and straw for the brush, snow
   lying on everything that looks at the sky. Made in small pieces between frames once winter is chosen (winWant), finished
   at once if a winter night starts before that. seaUse swaps the season's things into PR and MS; a player who never meets
   winter never builds any of it. The months between (19b) are two more such sets: autumn's and spring's colours are only
   other programs (BTL), and in March and November the leafy trees and the brush stand bare as well (BTB). */
const mkLook = (pr, on) => ({want: 0, L: null, i: 0, g: null, M: {}, P: pr.P, pr, on, jobs: null, progs: null});
const WIN = Object.assign(mkLook({P: {}, pend: null, t0: 0}, WINTER), {A: '', busy: 0, S: {M: {}, P: {}}, cur: null, bk: 'n0', q: null, car: null, rim: [null, null], hol: new Float32Array(32)});
const BTL = mkLook({P: {}, pend: null, t0: 0}), BTB = mkLook(BTL.pr);
/* the look of a month: null is summer's own */
const lookOf = m => moSea(m) == WINTER ? WIN : !BETW[m] ? null : BETW[m].bare ? BTB : BTL;
/* summer's own mesh, whatever stands in MS now */
const sumMesh = k => k in WIN.S.M ? WIN.S.M[k] : MS[k];

/* ---------- trees ---------- */
/* a pine or a fir in winter: whorls of bare, dead boughs lower down the trunk than its green ever reached, twigs at their
   ends, and on some of them (o.keep, more toward the top) what is left of its needles */
function winterBoughs(m, r, lod, o, cx) {
  const H = o.H, keep = o.keep ?? .3, step = (lod ? 1.15 : .74) * o.st;
  let h = max(H < 9 ? H * o.lo : 2.6, H * o.lo * .72);
  while (h < H * .97) {
    const t = clamp((h / H - o.lo) / (1 - o.lo)), low = h < H * o.lo, n = low ? 2 + (r() * 2 | 0) : lod ? 5 : 5 + (r() * 3 | 0), a0 = r() * TAU;
    const L0 = (o.w * pow(1 - t, .75) * (t < .12 ? .6 + t * 3.2 : 1) + .3) * (low ? .6 : 1);
    for (let i = 0; i < n; i++) {
      if (r() < .1) continue;
      const a = a0 + i / n * TAU + (r() - .5) * .7, l = L0 * (.55 + .55 * r()), up = low ? -.28 + r() * .3 : lerp(o.a0 - .1, .62, t * t) + (r() - .5) * .24;
      const d = norm([cos(a), up, sin(a)]), p = cx(h + (r() - .5) * step * .6), side = norm([-sin(a), 0, cos(a)]), q = [p]; let e = d, c = p;
      for (let j = 0; j < 3; j++) { c = madd(c, e, l * .33); e = norm([e[0] + (r() - .5) * .16, e[1] - .15, e[2] + (r() - .5) * .16]); q.push(c) }
      m.tube(q, [.026 + l * .013, .02 + l * .008, .012, .004], lod ? 3 : 4, low ? L.DEAD : L.PINE, {ur: 1, sw: .2});
      const nb = [cos(a) * .4, .8, sin(a) * .4];
      for (const k of lod ? [2] : [1, 2]) m.card(q[k], norm(add(d, [0, -.12, 0])), norm(add(side, [0, (r() - .5) * 1.1, 0])), l * (k == 2 ? .62 : .7), l * .3, L.TWIG, {seg: 1, sw: .5, sw0: .2, nb});
      if (!low && r() < keep * (.45 + 1.1 * t)) m.card(madd(p, d, l * (.3 + .2 * r())), norm(add(d, [0, -.08, 0])), norm(add(side, [0, .3 + .3 * r(), 0])), l * .72, l * .3, L.FROND, {seg: lod ? 1 : 2, g: .45, sw: .7, sw0: .25, nb, ao: .5 + .3 * t});
    }
    h += step * (.8 + .5 * r()) * (1 - .4 * t);
  }
  for (let i = 0; i < 2; i++) m.card(cx(H * .94), [0, 1, 0], [cos(i * 1.6), 0, sin(i * 1.6)], H * .07, .3, i ? L.TWIG : L.FROND, {seg: 1, sw: .8, sw0: .6});
}
/* a broadleaf's branch end: fine bare twigs where the leaves were */
function winterTwigs(m, r, lod, o, pts, e, dep) {
  const n = pts.length - 1;
  for (let j = 0, k = lod ? 3 : dep == 2 ? 4 : 3; j < k; j++) {
    const a = r() * TAU, dd = norm([e[0] * .8 + cos(a) * .7, e[1] + (r() - .3) * .6, e[2] * .8 + sin(a) * .7]), l = (o.ls || 1.5) * (lod ? 1.5 : 1.15) * (.7 + .6 * r());
    m.card(pts[lod ? n : min(n, 1 + floor(r() * n))], dd, norm(cross(dd, [r() - .5, 1, r() - .5])), l, l * .42, L.TWIG, {seg: 1, g: .15, sw: .7, sw0: .3, nb: [dd[0] * .4, .7, dd[2] * .4]});
  }
}

/* ---------- brush ---------- */
/* last summer's fern: brown fronds lying where they fell */
function winterFern(lod) {
  const r = rng(4), m = new Mesh(), n = lod ? 2 : 4;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .9, l = .42 + r() * .34, d = norm([cos(a), .55 + r() * .5, sin(a)]); m.card([cos(a) * .03, .02, sin(a) * .03], d, [-sin(a), (r() - .5) * .9, cos(a)], l, l * .17, L.FERN, {seg: lod ? 2 : 3, g: 1.5, sw: .5, ao: .5, nb: [0, 1, 0]}) }
  return m;
}
/* dead grass: a few stiff straws, some snapped over */
function winterGrass(lod) {
  const r = rng(6), m = new Mesh(), n = lod ? 1 : 3;
  for (let i = 0; i < n; i++) { const a = i / n * PI + r() * .7, d = norm([(r() - .5) * .9, 1, (r() - .5) * .9]); m.card([(r() - .5) * .3, -.03, (r() - .5) * .3], d, [cos(a), 0, sin(a)], .42 + r() * .22, .27, L.GRASS, {seg: 2, g: .3, sw: .7, ao: .55, nb: [0, 1.5, 0]}) }
  return m;
}
/* a bush, a bramble: only the canes */
function winterBush(lod) {
  const r = rng(7), m = new Mesh(), n = lod ? 5 : 11;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU * 1.6, e = .7 + r() * 1.3, l = .7 + r() * .6, d = norm([cos(a), e, sin(a)]), p = [cos(a) * .06, -.05, sin(a) * .06], q = madd(p, d, l * .5), s = madd(q, norm(add(d, [(r() - .5) * .5, .15, (r() - .5) * .5])), l * .5);
    m.tube([p, q, s], [.011, .007, .002], 3, L.OAK, {ur: 1, sw: .15});
    m.card(q, norm(add(d, [(r() - .5) * .7, 0, (r() - .5) * .7])), norm([-sin(a), (r() - .5) * .9, cos(a)]), l * .62, l * .27, L.TWIG, {seg: 1, sw: .4, nb: [0, .8, 0]});
  }
  return m;
}
function winterBramble(lod) {
  const r = rng(37), m = new Mesh();
  for (let i = 0; i < (lod ? 4 : 9); i++) {
    const a = r() * TAU, l = .8 + r() * .9, h = .35 + r() * .5, p = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5; p.push([cos(a) * l * t + (r() - .5) * .08, h * sin(t * PI * .95) * 1.1 + .01, sin(a) * l * t + (r() - .5) * .08]) }
    m.tube(p, [.0075, .007, .006, .005, .004, .002], 3, L.OAK, {ur: 1, sw: .15});
    if (!lod) for (let k = 1; k < 5; k += 2) { const e = add(p[k], [(r() - .5) * .3, .12 + r() * .12, (r() - .5) * .3]); m.tube([p[k], mix3(p[k], e, .5), e], [.004, .003, .001], 3, L.OAK, {ur: 1, sw: .2}) }
  }
  return m;
}
/* where mushrooms stood: a dry stalk or two with their seed heads, sticking out of the snow */
function winterStalks() {
  const r = rng(19), m = new Mesh();
  for (let i = 0; i < 4; i++) { const x = (r() - .5) * .4, z = (r() - .5) * .4, h = .28 + r() * .3, q = [x + (r() - .5) * .14, h, z + (r() - .5) * .14]; m.tube([[x, -.02, z], [x + .01, h * .55, z], q], [.004, .0035, .002], 3, L.DEAD, {ur: 1, sw: .3}); m.tube([q, add(q, [.004, .03, 0]), add(q, [.006, .055, 0])], [.004, .011, .002], 5, L.OAK, {ur: 1, sw: .3}) }
  return m;
}

/* ---------- snow lying on things ---------- */
/* a coat on the upper side of something round and closed (a rock, a log): its top is pushed up, thickest where it is level */
function snowCoat(m, th) { for (let i = 0; i < m.n; i++) { const o = i * 12, k = smooth(.35, .9, m.v[o + 4]); m.v[o + 1] += th * k * (.8 + .4 * n3(m.v[o] * 2.3, 3, m.v[o + 2] * 2.3)) } return m }
/* a layer of snow over whatever of a mesh looks at the sky: roofs, table tops, planks, a car. The mesh is looked at from
   above in cells of `cell` metres; each piece of open surface gets a rounded sheet of snow up to `th` thick, thinner at its
   edges, that breaks where the surface does. It goes into the same mesh (layer 51), so it costs no draw call. Nothing
   under a roof gets any: only what is topmost counts. ice: icicles where a sheet ends high above the ground */
const snowCap = (m, ...o) => { const g = snowCapG(m, ...o); while (!g.next().done); return m };
/* the same in small steps: it stops for breath at every yield (winTick) */
function* snowCapG(m, th, cell, ice) {
  if (Q === QUAL.low) cell *= 1.4;   // half the triangles on a phone
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const v = m.v, I = m.i;
  for (let i = 0; i < m.n; i++) { const o = i * 12; x0 = min(x0, v[o]); x1 = max(x1, v[o]); z0 = min(z0, v[o + 2]); z1 = max(z1, v[o + 2]) }
  const W = min(120, ceil((x1 - x0) / cell) + 2), D = min(120, ceil((z1 - z0) / cell) + 2), X = i => x0 + (i - .5) * cell, Z = j => z0 + (j - .5) * cell;
  const Y = new Float32Array(W * D).fill(-1e9), U = new Uint8Array(W * D);
  for (let t = 0; t < I.length; t += 3) {
    if (t % 1500 == 0) yield;
    const a = I[t] * 12, b = I[t + 1] * 12, c = I[t + 2] * 12, l = v[a + 10]; if (l > 5.5 && l < 10.5 || l == 15 || l == 21 || l == 27 || l == 33 || l == 34) continue;
    const ax = v[a], az = v[a + 2], bx = v[b], bz = v[b + 2], cx = v[c], cz = v[c + 2], det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (abs(det) < 1e-9) continue;
    const ny = abs(det) / (hypot((v[b + 1] - v[a + 1]) * (cz - az) - (bz - az) * (v[c + 1] - v[a + 1]), det, (bx - ax) * (v[c + 1] - v[a + 1]) - (v[b + 1] - v[a + 1]) * (cx - ax)) + 1e-12);
    const i0 = max(0, ceil((min(ax, bx, cx) - x0) / cell + .5)), i1 = min(W - 1, floor((max(ax, bx, cx) - x0) / cell + .5)), j0 = max(0, ceil((min(az, bz, cz) - z0) / cell + .5)), j1 = min(D - 1, floor((max(az, bz, cz) - z0) / cell + .5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = X(i), pz = Z(j), u = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / det, w = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / det; if (u < 0 || w < 0 || u + w > 1) continue;
      const y = u * v[a + 1] + w * v[b + 1] + (1 - u - w) * v[c + 1], q = j * W + i; if (y > Y[q]) { Y[q] = y; U[q] = ny > .55 ? 1 : 0 }
    }
  }
  yield; /* how far each cell is from the edge of its sheet, in cells */
  const step = max(.05, cell * .75), join = (p, q) => U[p] && U[q] && abs(Y[p] - Y[q]) < step, E = new Float32Array(W * D);
  for (let q = 0; q < W * D; q++) if (U[q]) { const i = q % W; E[q] = i > 0 && i < W - 1 && q >= W && q < W * D - W && join(q, q - 1) && join(q, q + 1) && join(q, q - W) && join(q, q + W) ? 9 : .5 }
  for (let k = 0; k < 3; k++) for (let q = W; q < W * D - W; q++) if (E[q] > .5) E[q] = min(E[q], 1 + min(E[q - 1], E[q + 1], E[q - W], E[q + W]));
  const id = new Int32Array(W * D).fill(-1), top = q => Y[q] + th * (E[q] < 1 ? .34 : 1 - .5 * (1 - min(1, (E[q] - .5) / 2.5)) ** 2) * (.75 + .5 * n3(X(q % W) * 1.4, 5, Z(q / W | 0) * 1.4) * .5 + .12);
  const V = q => { if (id[q] >= 0) return id[q]; const y = top(q), hx = (join(q, q - 1) ? top(q - 1) : y - .02) - (join(q, q + 1) ? top(q + 1) : y - .02), hz = (join(q, q - W) ? top(q - W) : y - .02) - (join(q, q + W) ? top(q + W) : y - .02); return id[q] = m.vt([X(q % W), y, Z(q / W | 0)], norm([hx, 2 * cell, hz]), 0, 0, 1, 0, 51) };
  let n = 0; const edge = (p, q, nx, nz) => { const a = V(p), b = V(q), k = m.n; for (const s of [p, q]) { const x = X(s % W), z = Z(s / W | 0); m.vt([x, top(s), z], [nx, .3, nz], 0, 0, .9, 0, 51); m.vt([x + nx * cell * .3, Y[s] - .012, z + nz * cell * .3], [nx, 0, nz], 0, 0, .7, 0, 51) } m.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); n++ };
  const r = rng(m.n + W);
  for (let j = 0; j < D - 1; j++) { if (j % 6 == 0) yield; for (let i = 0; i < W - 1; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1, ab = join(a, b), cd = join(c, d), ac = join(a, c), bd = join(b, d), full = ab && cd && ac && bd;
    if (full) { const A = V(a), B = V(b), C = V(c), E_ = V(d); m.i.push(A, C, B, B, C, E_) }
  } }
  /* its cut edge, and the ice that hangs from it */
  const cellOK = (i, j) => i >= 0 && j >= 0 && i < W - 1 && j < D - 1 && join(j * W + i, j * W + i + 1) && join(j * W + W + i, j * W + W + i + 1) && join(j * W + i, j * W + W + i) && join(j * W + i + 1, j * W + W + i + 1);
  for (let j = 0; j < D - 1; j++) { if (j % 6 == 0) yield; for (let i = 0; i < W - 1; i++) if (cellOK(i, j)) {
    const a = j * W + i;
    for (const [di, dj, p, q] of [[-1, 0, a, a + W], [1, 0, a + 1, a + W + 1], [0, -1, a, a + 1], [0, 1, a + W, a + W + 1]]) if (!cellOK(i + di, j + dj)) {
      edge(p, q, di, dj);
      if (!ice || Y[p] < 1.6 || r() > ice) continue; /* only at the eaves: nothing more of it farther out, no hole in the roof */ let o = p, q_ = 1; for (let k = 0; k < 7; k++) { o += di + dj * W; const c = o % W, d = o / W | 0; if (c < 1 || c > W - 2 || d < 1 || d > D - 2) break; if (Y[o] > Y[p] - 1.2) { q_ = 0; break } } if (!q_) continue;
      const u = r(), x = lerp(X(p % W), X(q % W), u) + di * cell * .45, z = lerp(Z(p / W | 0), Z(q / W | 0), u) + dj * cell * .45, y = lerp(Y[p], Y[q], u) - .015, l = .07 + .34 * r() ** 2.2, w = .008 + .03 * l;
      m.tube([[x, y, z], [x + .003, y - l * .5, z], [x, y - l, z]], [w, w * .6, .001], 4, 52, {ur: 1});
    }
  } }
  return m;
}
/* how thick it lies on what (metres; the size of a cell): the rest get only the shader's thin cover */
const WIN_CAP = {cabin: [.2, .14, .5], house: [.2, .15, .5], p_silo: [.15, .12, .4], p_wagon: [.07, .07], p_tractor: [.07, .06], p_pickup: [.11, .09], p_scare: [.04, .04], p_cross: [.04, .035], barn: [.22, .22, .45], wreck: [.13, .1], camp: [.1, .09], p_car: [.13, .1], p_carFlip: [.12, .1], p_outhouse: [.14, .08, .5], p_stand: [.12, .09, .4], p_tower: [.16, .16, .5], p_picnic: [.09, .06], p_bench: [.07, .05],
  p_well: [.11, .07, .4], p_woodpile: [.1, .07], p_hay: [.11, .07], p_fireCold: [.05, .06], p_grave: [.05, .035], p_fence: [.045, .04], p_fenceB: [.045, .04], p_lamppost: [.05, .05], p_lampdead: [.05, .05], lamp: [.06, .07], p_sign: [.03, .03]};

/* ---------- the work, in pieces ---------- */
/* what has to be made: each a small job on its own. MS is swapped for winter's set while one runs */
WIN.jobs = () => {
  const J = [], M = WIN.M, mk = (f, put, coat) => J.push(function* () { const m = f(); yield; if (coat) { snowCoat(m, coat); yield } put(m.build()) });
  M.tree = []; TREES.forEach((o, i) => { M.tree[i] = []; for (const q of [0, 1]) mk(() => (o.f || conifer)(o.seed, q, {...o, win: 1}), m => M.tree[i][q] = m) });
  M.ug = sumMesh('ug').slice(); const ug = (i, f) => { M.ug[i] = [null, null]; for (const q of [0, 1]) mk(() => f(q), m => M.ug[i][q] = m) };
  ug(0, winterFern); ug(1, winterGrass); ug(2, winterBush); ug(6, winterStalks); ug(7, winterBramble); ug(5, q => conifer(SAPS[0].seed, q, {...SAPS[0], win: 1, keep: .5})); ug(8, q => conifer(SAPS[1].seed, q, {...SAPS[1], win: 1, keep: .5}));
  M.rock = [[], [], [], []]; for (let i = 0; i < 3; i++) for (const q of [0, 1]) mk(() => rockMesh(i * 7 + 3, q ? 2 : Q === QUAL.high ? 4 : 3), m => M.rock[i][q] = m, .1);
  J.push(() => { const s = snowCap(stumpMesh(), .16, .11).build(); M.rock[3] = [s, s] }); M.log = []; for (const q of [0, 1]) mk(() => logMesh(3, q), m => M.log[q] = m, .24);
  const cap = (k, f) => J.push(function* () { const m = f(); yield; yield* snowCapG(m, ...WIN_CAP[k]); yield; M[k] = m.build() });
  cap('cabin', cabinMesh); cap('barn', barnMesh); cap('house', farmhouseMesh); cap('wreck', winCar); cap('lamp', lampMesh); cap('camp', campMesh);
  for (const k in PT) if (WIN_CAP['p_' + k]) cap('p_' + k, PT[k].mesh || winCar);
  M.br = [[], [], []]; for (const k of [0, 1, 2]) for (const q of [0, 1]) mk(() => { WIN.bare = 1; try { return branchMesh(k, q) } finally { WIN.bare = 0 } }, m => M.br[k][q] = m);
  J.push(() => frostDraw(scrAsp()));   // the frost on the view (55e)
  /* the bridges' boards and the logs across the water, with snow on them (22b and 22c make them; here they only hand over how) */
  WIN.q = []; try { spanMeshes(); natMeshes() } finally { for (const [k, f] of WIN.q) { const b = /^sp_[brcsw]\d?$/.test(k); if (b || /^nt_l/.test(k)) J.push(function* () { const m = new Mesh(); f(m); yield; if (b) yield* snowCapG(m, .05, k[3] == 'w' ? .1 : .066); else snowCoat(m, .2); yield; M[k] = m.build() }) } WIN.q = null }
  return J;
};
BTL.jobs = () => [];
BTB.jobs = () => {
  const J = [], M = BTB.M, mk = (f, put) => J.push(function* () { const m = f(); yield; put(m.build()) });
  M.tree = sumMesh('tree').slice(); TREES.forEach((o, i) => { if (!o.leaf) return; M.tree[i] = []; for (const q of [0, 1]) mk(() => o.f(o.seed, q, {...o, win: 1}), m => M.tree[i][q] = m) });
  M.ug = sumMesh('ug').slice(); for (const [i, f] of [[2, winterBush], [7, winterBramble]]) { M.ug[i] = [null, null]; for (const q of [0, 1]) mk(() => f(q), m => M.ug[i][q] = m) }
  return J;
};
/* the car takes most of a second to carve: winter dresses the one made at the start (30 buildAssets hands it over) */
function winKeep(m) { WIN.car = {v: new Float32Array(m.v), i: new Uint32Array(m.i), n: m.n}; return m }
function winCar() { const m = new Mesh(), c = WIN.car; m.v = Array.from(c.v); m.i = Array.from(c.i); m.n = c.n; return m }
/* the programs: handed over all at once, taken when the driver is done with them */
WIN.progs = () => ({st: [SVS, SFS, WIN.A + ',WINTER'], stB: [SVS, SFS, 'BAKE,WINTER'], te: [TVS, TFS, 'WINTER'], wf: [WVS_FAR, WFS, 'WINTER'], wn: [WVS_NEAR, WFS, 'WINTER'], fall: [WFALLV, WFALLF, 'WINTER'], fn: [FSV, FNF, 'WINTER']});
BTL.progs = BTB.progs = () => ({st: [SVS, SFS, WIN.A + ',BETW'], stB: [SVS, SFS, 'BAKE,BETW'], te: [TVS, TFS, 'BETW']});
/* a month is chosen somewhere (the setup, a lobby, a game about to start): begin */
function winWant(m) { if (!gl || !MS.tree) return; const K = lookOf(m); if (!K) return; if (K === WIN) winSounds(); if (K.want) return; K.want = 1; K.L = K.jobs(); K.i = 0; WIN.busy = 1 }
const winSounds = () => { if (!WIN.snd) { WIN.snd = 1; labStart(1) } };   // (footsteps in snow: 60-audio)
/* one small piece of the work; false when there is none left */
function winStep1(K) { if (K.g) { if (K.g.next().done) K.g = null; return true } if (K.i >= K.L.length) return false; const r = K.L[K.i++](); if (r && r.next) K.g = r; return true }
const winProgs = K => { const R = K.pr; if (R.pend) return; R.pend = {}; R.t0 = performance.now(); const P = K.progs(); for (const k in P) R.pend[k] = progStart(...P[k]) };
/* once a frame, about 5 ms of it, until it is all there */
function winTick() {
  const K = [WIN, BTL, BTB].find(K => K.want == 1); if (!K) { WIN.busy = 0; return } const t0 = performance.now(), R = K.pr;
  if (!R.pend) { WIN.ext = gl.getExtension('KHR_parallel_shader_compile'); winProgs(K); return }
  while (winStep1(K)) if (performance.now() - t0 > 4) return;
  for (const k in R.pend) { const p = R.pend[k]; if (WIN.ext ? !gl.getProgramParameter(p, WIN.ext.COMPLETION_STATUS_KHR) : t0 - R.t0 < 4000) return; R.P[k] = progDone(p); delete R.pend[k]; return }
  K.want = 2;
}
/* all of it now: such a night begins */
function winNow(m) {
  const K = lookOf(m); winWant(m); if (K.want > 1) return K;
  winProgs(K); while (winStep1(K));
  for (const k in K.pr.pend) { K.P[k] = progDone(K.pr.pend[k]); delete K.pr.pend[k] } K.want = 2; return K;
}
/* the season of the world about to be made (loadWorld): its meshes and shaders in place of the other's */
function seaUse() {
  if (!gl || !MS.tree || !gl.createVertexArray) return;   // (tests without a renderer have none of this)
  const K = lookOf(SEA.m), bk = K ? K === WIN ? 'w' : 'b' + SEA.m : 'n0', S = WIN.S; if (bk == WIN.bk) return;
  if (K === WIN) winSounds(); if (K !== WIN.cur) {
    if (K) winNow(SEA.m);
    if (WIN.cur) { for (const k in WIN.cur.M) MS[k] = S.M[k]; for (const k in WIN.cur.P) PR[k] = S.P[k] }   // back to summer's first
    if (K) { for (const k in K.M) if (!(k in S.M)) S.M[k] = MS[k]; for (const k in K.P) if (!(k in S.P)) S.P[k] = PR[k]; Object.assign(MS, K.M); Object.assign(PR, K.P) }
    const a = WIN.cur === WIN ? 1 : 0, b = K === WIN ? 1 : 0; if (a != b) { WIN.rim[a] = RIMP; RIMP = WIN.rim[b] }
    WIN.cur = K; if (WW.on && !PR.wf) waterProgs();
  }
  WIN.bk = bk; bakeImpostors();
}
