/* ===== The farmhouse (owner message 197) =====
   One storey under a tin roof, a porch in front. Its own frame: x side, z forward (the front door), y from the ground outside.
   A big front room with a table and a fireplace, a bedroom and a back kitchen: the three are joined in a ring and there is a door at
   each end, so nobody is ever cornered. One list of walls makes the picture, what stops you, what stops a look or a blow, and the way
   the computer's people and the creature walk (22f). Holes: [from, to, bottom, top, kind]: d a doorway, o a window with nothing in it
   (you can climb through), b a window with boards nailed over it. */
const FARMH = {w: 3.7, l: 4.9, h: 2.9, top: 5.1, door: .95, fl: .16, th: .08,
  /* [lies across 'u' or 'w', where, from, to, which way is outside (0: inside the house), holes] */
  walls: [
    ['u', 4.9, -3.7, 3.7, 1, [[-.95, .95, 0, 2.5, 'd'], [1.8, 2.7, .56, 2.3, 'o'], [-3.0, -2.0, .95, 2.25, 'b']]],
    ['u', -4.9, -3.7, 3.7, -1, [[1.4, 3.1, 0, 2.5, 'd'], [-2.2, -1.2, .95, 2.25, 'b']]],
    ['w', -3.7, -4.9, 4.9, -1, [[-2.2, -1.2, .56, 2.3, 'o'], [1.9, 2.9, .95, 2.25, 'b']]],
    ['w', 3.7, -4.9, 4.9, 1, [[-3.35, -2.35, .56, 2.3, 'o'], [3.2, 4.2, .95, 2.25, 'b']]],
    ['u', -.4, -3.7, 3.7, 0, [[-2.6, -.9, 0, 2.5, 'd'], [1.2, 3.0, 0, 2.5, 'd']]],
    ['w', .6, -4.9, -.4, 0, [[-4.2, -2.5, 0, 2.5, 'd']]],
  ],
  /* the leaves of the doors, standing open */
  leaf: [[.95, 4.80, 1.38, 3.96], [-.95, 5.02, -1.84, 5.22], [3.1, -5.0, 3.72, -5.58]],
  post: [-3.45, -1.25, 1.25, 3.45], porch: 7.0};
/* the walls that stop you, the openings [u, w, u, w, sill, lintel], and the solid boxes */
const FARMH_SEG = [], FARMH_HOLE = [], FARMH_BOX = [];
{ const at = (k, c, t) => k == 'u' ? [t, c] : [c, t];
  for (const [k, c, a, b, , holes] of FARMH.walls) {
    let t = a; for (const [h0, h1, y0, y1, kind] of [...holes].sort((p, q) => p[0] - q[0])) {
      if (kind == 'b') continue; FARMH_SEG.push([...at(k, c, t), ...at(k, c, h0)]); t = h1; FARMH_HOLE.push([...at(k, c, h0), ...at(k, c, h1), y0, y1]);
      if (kind == 'o') { const q = at(k, c, (h0 + h1) / 2), hl = (h1 - h0) / 2 + .02; FARMH_BOX.push(['house', ...q, k == 'u' ? hl : .1, k == 'u' ? .1 : hl, y0]) }
    } FARMH_SEG.push([...at(k, c, t), ...at(k, c, b)]) }
  FARMH_SEG.push(...FARMH.leaf);
  FARMH_BOX.push(['house', 0, 5.95, 3.75, 1.07, .16], ['house', 3.40, 1.2, .34, .80, 2.7], ['house', 3.98, 1.2, .30, .56, 5.4], ['house', 3.3, -1.2, .08, .08, 3.9], ...FARMH.post.map(u => ['house', u, 6.86, .07, .07, 2.4]),
    ['house', -2.35, 6.86, 1.04, .05, 1.02], ...[-1, 1].map(s => ['house', s * 3.45, 5.9, .05, .9, 1.02])) }
/* the porch's low roof, from the wall down to its edge */
const farmPorchY = w => lerp(2.96, 2.52, (w - 5) / 2.2);
/* its ceiling: whole over the back rooms, half come down in the front room */
const farmCeil = (u, w) => w < -.4 || w > 3.35;
/* sheets of tin gone from the roof, all over the front room (see CABIN_ROOF) */
const FARMH_ROOF = {n: 17, z0: -FARMH.l - .4, dz: (2 * FARMH.l + .8) / 17, gaps: [1 << 10, 1 << 9 | 1 << 12]};
const PAINTED = 42, WALLPAPER = 43;

/* made a wall at a time: winter dresses one while the menu is open (30b), and no finger should wait for all of it */
function farmhouseMesh() { const g = farmhouseG(); let s; while (!(s = g.next()).done); return s.value }
function* farmhouseG() {
  const m = new Mesh(), r = rng(219), H = FARMH, P = L.PLANK, D = L.DEAD, W = PAINTED, F = H.fl;
  const quad = (a, b, c, d, n, uv, ao, lay) => { const k = m.n; [a, b, c, d].forEach((p, i) => m.vt(p, n, uv[i][0], uv[i][1], ao, 0, lay)); const f = cross(sub(b, a), sub(c, a)); dot(f, n) > 0 ? m.i.push(k, k + 1, k + 2, k, k + 2, k + 3) : m.i.push(k, k + 2, k + 1, k, k + 3, k + 2) };
  const cuts = (a, b, holes, y) => { const o = []; let t = a; for (const h of [...holes].sort((p, q) => p[0] - q[0])) if (y > h[2] && y < h[3]) { if (h[0] > t + .01) o.push([t, h[0]]); t = h[1] } if (b > t + .01) o.push([t, b]); return o };
  for (const [k, c, a, b, out, holes] of H.walls) {
    const Q = (t, y, d) => k == 'u' ? [t, y, c + d] : [c + d, y, t], n = s => k == 'u' ? [0, 0, s] : [s, 0, 0];
    if (out) {
      /* what is behind the boards, then the boards: each laps the one below; here and there one has slipped or gone */
      for (const [y0, y1] of [[-.3, .56], [.56, .95], [.95, 2.25], [2.25, 2.3], [2.3, 2.5], [2.5, H.h]]) for (const [p, q] of cuts(a, b, holes, (y0 + y1) / 2)) quad(Q(p, y0, out * .055), Q(q, y0, out * .055), Q(q, y1, out * .055), Q(p, y1, out * .055), n(out), [[p, y0], [q, y0], [q, y1], [p, y1]], .3, D);
      for (let y = -.06, i = 0; y < H.h; y += .158, i++) for (const [p, q] of cuts(a, b, holes, y + .08)) {
        const L_ = q - p, nb = L_ > 3 ? 2 + (r() < .4) : L_ > 1.9 && r() < .5 ? 2 : 1; let t = p; const js = [...Array(nb - 1)].map((_, j) => p + L_ * ((j + 1) / nb + (r() - .5) * .22)); js.push(q);
        for (const e of js) { const bad = r(), sag = bad < .035 ? (r() - .5) * .10 : 0; if (bad > .025) board(m, Q(t + .003, y + .08 + sag, out * .088), Q(e - .003, y + .08 - sag, out * .088), .022, .172, W, [0, 1, 0], {us: .8, ou: r() * 9, ao: (.72 + .28 * smooth(0, 1.1, y)) * (.9 + .1 * r())}); t = e }
      }
    }
    /* inside: boards to the hip, paper above; the kitchen is boards all the way up */
    yield;
    for (const s of out ? [-out] : [1, -1]) {
      const T = new Set([a, b]); for (const h of holes) { T.add(h[0]); T.add(h[1]) } if (k == 'w' && out) T.add(-.4); if (k == 'u' && c < 0) T.add(.6);
      const ts = [...T].sort((p, q) => p - q);
      for (let i = 0; i < ts.length - 1; i++) {
        const p = ts[i], q = ts[i + 1], mid = (p + q) / 2, h = holes.find(h => mid > h[0] && mid < h[1]), at = Q(mid, 0, s * .3), kitchen = at[0] > .6 && at[2] < -.4;
        for (const [y0, y1, lay] of [[F, 1.05, W], [1.05, H.h, kitchen ? W : WALLPAPER]]) for (const [z0, z1] of h ? [[y0, min(y1, h[2])], [max(y0, h[3]), y1]] : [[y0, y1]]) {
          if (z1 - z0 < .02) continue; const d = s * .06;
if (lay == W) { const nb = max(1, round((q - p) / .125)); for (let j = 0; j < nb; j++) { const e = lerp(p, q, j / nb), g = lerp(p, q, (j + 1) / nb), o = r() * 9, x = r() < .02 ? .02 : 0; quad(Q(e + .002, z0, d + s * x), Q(g - .002, z0, d + s * x), Q(g - .002, z1, d + s * x), Q(e + .002, z1, d + s * x), n(s), [[e * .8 + o, z0 * .8 + o], [g * .8 + o, z0 * .8 + o], [g * .8 + o, z1 * .8 + o], [e * .8 + o, z1 * .8 + o]], .52 + .24 * r(), W) } }
          else quad(Q(p, z0, d), Q(q, z0, d), Q(q, z1, d), Q(p, z1, d), n(s), [[p, z0], [q, z0], [q, z1], [p, z1]], .72, lay);
        }
        if (!h || h[4] != 'd') board(m, Q(p, F + .07, s * .072), Q(q, F + .07, s * .072), .024, .14, W, [0, 1, 0], {us: .8, ou: r() * 9, ao: .6});
        if (!h && !kitchen) board(m, Q(p, 1.05, s * .078), Q(q, 1.05, s * .078), .036, .055, W, [0, 1, 0], {us: .8, ou: r() * 9, ao: .75});
      }
    }
    /* the openings: what they are cased in, on both sides, and what is left of the windows */
    for (const [h0, h1, y0, y1, kind] of holes) {
      const y_ = kind == 'd' ? F : y0, o = {us: .8, ao: .8}, dp = out ? [-.085, .115] : [-.085, .085], mid = (h0 + h1) / 2;
      for (const t of [h0, h1]) { const e = t == h0 ? 1 : -1; board(m, Q(t + e * .012, y_, 0), Q(t + e * .012, y1, 0), k == 'u' ? .026 : .2, k == 'u' ? .2 : .026, W, [0, 0, 1], {...o, ou: r() * 9}); for (const d of dp) board(m, Q(t - e * .045, y_, d), Q(t - e * .045, y1 + .1, d), k == 'u' ? .10 : .026, k == 'u' ? .026 : .10, W, [0, 0, 1], {...o, ou: r() * 9}) }
      board(m, Q(h0, y1 + .01, 0), Q(h1, y1 + .01, 0), .2, .026, W, [0, 1, 0], {...o, ou: r() * 9}); for (const d of dp) board(m, Q(h0 - .12, y1 + .06, d), Q(h1 + .12, y1 + .06, d), .028, .12, W, [0, 1, 0], {...o, ou: r() * 9});
      if (kind != 'd') { board(m, Q(h0 - .13, y0 - .02, .02 * out), Q(h1 + .13, y0 - .02, .02 * out), .30, .04, W, [0, 1, 0], {...o, ou: r() * 9});
        /* rags of a curtain at its sides, on the inside */
        const cl = (t, w0, w1, len_) => { const K = 6, s = -out, b0 = m.n; for (const sd of [1, -1]) for (let j = 0; j <= K; j++) for (const g of [0, 1, 2, 3]) { const f = j / K, tt = t + lerp(w0, w1, g / 3) + .02 * sin(j * 1.3 + g * 2), y = y1 + .02 - f * len_ * (1 - .05 * (g % 2) * j); m.vt(Q(tt, y, s * (.10 + .025 * sin(g * 2.1 + t * 7))), n(s * sd), g * .11, f * 1.1, .55 - .2 * f * (g % 2), 0, 29) } for (const sd of [0, 1]) for (let j = 0; j < K; j++) for (let g = 0; g < 3; g++) { const q = b0 + sd * (K + 1) * 4 + j * 4 + g, f = (k == 'u') == (s * (sd ? -1 : 1) > 0); f ? m.i.push(q, q + 4, q + 1, q + 1, q + 4, q + 5) : m.i.push(q, q + 1, q + 4, q + 1, q + 5, q + 4) } };
        m.tube([Q(h0 - .16, y1 + .05, -out * .13), Q(h1 + .16, y1 + .05, -out * .13)], [.011, .011], 6, 26, {ur: 1});
        cl(h0, -.10, .16, 1.2 + r() * .3); if (r() < .6) cl(h1, .10, -.14, .7 + r() * .6) }
      if (kind == 'o') { /* a corner of the upper sash still in it */ board(m, Q(h0 + .03, y1 - .03, .01 * out), Q(h1 - .03, y1 - .03, .01 * out), .035, .05, W, [0, 1, 0], {...o, ou: 3}); board(m, Q(mid + .1, y1 - .05, .01 * out), Q(mid + .13, y1 - .33, .01 * out), .03, .03, W, [1, 0, 0], {...o, ou: 4}) }
      if (kind == 'b') { /* boards nailed over it from the outside, not one of them straight */
        for (let y = y0 + .02, i = 0; y < y1 + .04; i++) { const w = .19 + r() * .06, t_ = (r() - .5) * .07; board(m, Q(h0 - .16 - r() * .1, y + w / 2 + t_, out * .145), Q(h1 + .16 + r() * .1, y + w / 2 - t_, out * .145), .024, w, i % 3 == 1 ? P : D, [0, 1, 0], {us: .8, ou: r() * 9, ao: .85}); y += w + .012 + r() * .05 }
      }
    }
    yield;
  }
  /* the doors, off their latch */
  for (const [i, [u0, w0, u1, w1]] of H.leaf.entries()) {
    const d = norm([u1 - u0, 0, w1 - w0]), x = [d[2], 0, -d[0]], len_ = hypot(u1 - u0, w1 - w0), dy = i == 1 ? -.09 : 0;
    for (let j = 0; j < 5; j++) { const t = (j + .5) / 5 * len_, y = F + .02 + dy * j / 4; board(m, [u0 + d[0] * t, y, w0 + d[2] * t], [u0 + d[0] * t + dy * d[0] * .4, y + 2.06, w0 + d[2] * t + dy * d[2] * .4], len_ / 5 - .006, .034, W, x, {us: .8, ou: r() * 9, ao: .85}) }
    for (const y of [.45, 1.25, 1.95]) for (const s of [-1, 1]) board(m, [u0 + d[0] * .05 + x[0] * s * .028, F + y, w0 + d[2] * .05 + x[2] * s * .028], [u0 + d[0] * (len_ - .05) + x[0] * s * .028, F + y + dy, w0 + d[2] * (len_ - .05) + x[2] * s * .028], .022, .11, W, [0, 1, 0], {us: .8, ou: r() * 9, ao: .8});
    m.tube([[u0 + d[0] * (len_ - .1) - x[0] * .075, F + 1.0, w0 + d[2] * (len_ - .1) - x[2] * .075], [u0 + d[0] * (len_ - .1) + x[0] * .075, F + 1.0, w0 + d[2] * (len_ - .1) + x[2] * .075]], [.026, .026], 10, 26, {ur: 1, cap: 26});
  }
  yield;
  /* corners, the gables with a dark little window, the stones it stands on */
  for (const s of [-1, 1]) for (const z of [-1, 1]) { const x = s * (H.w + .075), q = z * (H.l + .075); board(m, [x, -.1, q - z * .05], [x, H.h, q - z * .05], .05, .13, W, [1, 0, 0], {us: .8, ou: r() * 9}); board(m, [x - s * .05, -.1, q], [x - s * .05, H.h, q], .13, .05, W, [0, 0, 1], {us: .8, ou: r() * 9}) }
  for (const s of [-1, 1]) {
    const hw = y => H.w * (H.top - y) / (H.top - H.h);
    quad([-H.w, H.h, s * (H.l + .05)], [H.w, H.h, s * (H.l + .05)], [0, H.top, s * (H.l + .05)], [0, H.top, s * (H.l + .05)], [0, 0, s], [[0, 0], [7, 0], [3.5, 2], [3.5, 2]], .3, D); quad([-H.w, H.h, s * (H.l + .03)], [H.w, H.h, s * (H.l + .03)], [0, H.top, s * (H.l + .03)], [0, H.top, s * (H.l + .03)], [0, 0, -s], [[0, 0], [7, 0], [3.5, 2], [3.5, 2]], .5, P);
    for (let y = H.h; y < H.top - .12; y += .158) { const x = hw(y + .10); if (x > .1) board(m, [-x, y + .08, s * (H.l + .088)], [x, y + .08, s * (H.l + .088)], .022, .172, W, [0, 1, 0], {us: .8, ou: r() * 9, ao: .92}) }
    box(m, [0, 3.72, s * (H.l + .105)], [.27, .36, .012], I3, 22); for (const [c, h] of [[[-.3, 3.72], [.035, .42]], [[.3, 3.72], [.035, .42]], [[0, 4.1], [.36, .035]], [[0, 3.34], [.36, .035]], [[0, 3.72], [.014, .36]], [[0, 3.72], [.27, .014]]]) box(m, [c[0], c[1], s * (H.l + .12)], [h[0], h[1], .02], I3, W, {us: .8, ou: r() * 9});
  }
  for (const s of [-1, 1]) { box(m, [s * (H.w + .02), -.18, 0], [.10, .26, H.l + .1], I3, L.STONE, {us: .6, ao: .7}); box(m, [0, -.18, s * (H.l + .02)], [H.w + .1, .26, .10], I3, L.STONE, {us: .6, ao: .7}) }
  /* floor, ceiling, what holds it up */
  for (let i = 0; i < 38; i++) { const x = -H.w + .097 + i * .1945; let t = -H.l; for (const e of [-H.l + 2.2 + r() * 5, H.l]) { board(m, [x, F - .015, t + .002], [x, F - .015, e - .002], .19, .03, P, [0, 1, 0], {us: .8, ou: r() * 9, ao: .62 + .16 * r()}); t = e } }
  for (let z = -H.l + .4; z < H.l; z += .82) board(m, [-H.w, H.h - .01, z], [H.w, H.h - .01, z], .07, .16, P, [0, 1, 0], {us: .8, ou: r() * 9, ao: .6});
  for (let i = 0; i < 38; i++) { const x = -H.w + .097 + i * .1945; for (const [a, b] of [[-H.l, -.36 + (r() < .4 ? r() * .9 : 0)], [3.35 - (r() < .4 ? r() * .8 : 0), H.l]]) board(m, [x, H.h + .085, a], [x, H.h + .085, b], .19, .02, P, [0, 1, 0], {us: .8, ou: r() * 9, ao: .5}) }
  /* two boards that hang down out of it */
  board(m, [-1.2, H.h + .05, 3.2], [-1.05, 2.1, 2.3], .19, .02, P, [0, 1, 0], {us: .8, ou: 2, ao: .6}); board(m, [1.1, H.h + .05, 3.3], [1.0, 2.45, 2.75], .19, .02, P, [0, 1, 0], {us: .8, ou: 5, ao: .6});
  /* the roof: tin on rafters */
  const sl = (H.top - H.h) / H.w, ry = u => H.top - sl * abs(u), nl = norm([sl, 1, 0]), eave = H.w + .38;
  for (let z = -H.l - .3; z < H.l + .35; z += 1.06) for (const s of [-1, 1]) board(m, [0, H.top - .1, z], [s * (eave - .06), ry(eave - .06) - .1, z], .06, .12, P, [0, 1, 0], {us: .8, ou: r() * 9, ao: .6});
  for (const s of [-1, 1]) for (const u of [.9, 2.0, 3.1]) board(m, [s * u, ry(u) - .025, -H.l - .35], [s * u, ry(u) - .025, H.l + .35], .09, .035, P, [0, 1, 0], {us: .8, ou: r() * 9, ao: .6});
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
    if (FARMH_ROOF.gaps[s > 0 ? 1 : 0] >> i & 1) continue;
    const z0 = FARMH_ROOF.z0 + i * FARMH_ROOF.dz - .02, z1 = z0 + FARMH_ROOF.dz + .04, up = i % 2 * .008 + .01, lift = r() < .16 ? .05 + r() * .08 : 0, du = r() * 3, K = 4;
    for (const f of [1, -1]) for (let j = 0; j < K; j++) { const q = t => { const u = t / K * eave; return [s * u, ry(u) + up - (f < 0 ? .004 : 0) + lift * (t / K) ** 6, 0] }, A = q(j), B = q(j + 1), pt = (p, z) => [p[0], p[1], z], v = t => t / K * eave * 1.12 * .42; quad(pt(A, z0), pt(A, z1), pt(B, z1), pt(B, z0), [nl[0] * s * f, nl[1] * f, 0], [[z0 * .42 + du, v(j)], [z1 * .42 + du, v(j)], [z1 * .42 + du, v(j + 1)], [z0 * .42 + du, v(j + 1)]], f > 0 ? 1 : .45, L.RUST) }
    m.tube([[0, H.top + up + .01, z0 + .03], [s * eave, ry(eave) + up + .01, z0 + .03]], [.016, .016], 5, L.RUST, {ur: 1});
  }
  m.tube([[0, H.top + .03, -H.l - .42], [0, H.top + .03, 1.0], [0, H.top + .015, H.l + .42]], [.07, .07, .07], 8, L.RUST, {ur: 1});
  for (const s of [-1, 1]) for (const z of [-1, 1]) board(m, [0, H.top - .06, z * (H.l + .4)], [s * (eave + .02), ry(eave + .02) - .06, z * (H.l + .4)], .028, .16, W, [0, 1, 0], {us: .8, ou: r() * 9});
  /* the fireplace and its chimney, of field stones */
  const st = (c, h) => box(m, c, h, I3, L.STONE, {us: .55, ou: r() * 3, ao: .85});
  st([3.99, 2.5, 1.2], [.29, 2.95, .55]); st([4.0, 5.5, 1.2], [.34, .08, .60]); for (const s of [-1, 1]) st([3.40, .62, 1.2 + s * .62], [.30, .48, .17]); st([3.44, 1.25, 1.2], [.26, .17, .78]); st([3.55, 2.08, 1.2], [.15, .67, .62]);
  box(m, [3.66, .62, 1.2], [.03, .48, .48], I3, 22); st([3.28, F + .015, 1.2], [.48, .02, .82]); board(m, [3.30, 1.45, .32], [3.30, 1.45, 2.08], .46, .08, D, [0, 1, 0], {us: .8, ou: 1, ao: .9});
  m.tube([[3.35, F + .09, .95], [3.45, F + .10, 1.45]], [.05, .045], 8, L.DEAD, {ur: 1, cap: L.RINGS}); m.tube([[3.5, F + .09, 1.0], [3.36, F + .19, 1.42]], [.04, .035], 8, 21, {ur: 1, cap: 21});
  m.tube([[3.3, F + .82, -1.2], [3.3, 3.9, -1.2]], [.075, .075], 12, 20, {ur: 1}); m.tube([[3.3, 3.86, -1.2], [3.3, 3.95, -1.2], [3.3, 4.02, -1.2]], [.14, .13, .02], 12, 20, {ur: 1, cap: 20});
  /* the porch: a deck, a step, posts, a rail on one side of the steps, a low roof of its own */
  const pw = H.w + .02, z0 = H.l + .1, z1 = H.porch; for (let i = 0; i < 38; i++) { const x = -pw + .1 + i * .1955; if (i == 30) continue; board(m, [x, F - .02, z0], [x, F - .02, z1 + (r() - .5) * .03], .186, .035, P, [0, 1, 0], {us: .8, ou: r() * 9, ao: .85}) }
  box(m, [0, -.04, z1 - .05], [pw, .15, .03], I3, W, {us: .8}); for (const s of [-1, 1]) box(m, [s * pw, -.04, (z0 + z1) / 2], [.03, .15, (z1 - z0) / 2], I3, W, {us: .8}); board(m, [-.85, .03, z1 + .16], [.85, .03, z1 + .16], .32, .06, P, [0, 1, 0], {us: .8, ou: 4});
  const pr = farmPorchY; for (const u of H.post) board(m, [u, F, 6.86], [u + (u > 3 ? .05 : 0), pr(6.86) - .12, 6.86], .115, .115, W, [0, 0, 1], {us: .8, ou: r() * 9});
  board(m, [-pw - .05, pr(6.86) - .08, 6.86], [pw + .05, pr(6.86) - .08, 6.86], .10, .13, W, [0, 1, 0], {us: .8, ou: 6}); for (let i = 0; i < 8; i++) { const u = lerp(-pw, pw, i / 7); board(m, [u, pr(z0) - .06, z0 - .05], [u, pr(z1 + .15) - .06, z1 + .15], .05, .09, P, [0, 1, 0], {us: .8, ou: r() * 9, ao: .6}) }
  for (let i = 0; i < 12; i++) { const a = lerp(-pw - .15, pw + .15, i / 12) - .015, b = a + (2 * pw + .3) / 12 + .03, du = r() * 3, up = i % 2 * .008; if (i == 8) continue; for (const f of [1, -1]) quad([a, pr(z0) + up, z0 - .04], [b, pr(z0) + up, z0 - .04], [b, pr(z1 + .2) + up, z1 + .2], [a, pr(z1 + .2) + up, z1 + .2], [0, .986 * f, .166 * f], [[a * .42 + du, 0], [b * .42 + du, 0], [b * .42 + du, .95], [a * .42 + du, .95]], f > 0 ? 1 : .45, L.RUST) }
  const rail = (a, b) => { for (const y of [.26, .96]) board(m, [a[0], F + y - .1, a[1]], [b[0], F + y - .1, b[1]], .05, .06, W, [0, 1, 0], {us: .8, ou: r() * 9}); const n_ = round(hypot(b[0] - a[0], b[1] - a[1]) / .16); for (let i = 1; i < n_; i++) { if (r() < .10) continue; const t = i / n_, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); board(m, [x, F + .16, z], [x + (r() - .5) * .02, F + .84, z], .035, .035, W, [0, 0, 1], {us: .8, ou: r() * 9}) } };
  rail([H.post[0], 6.86], [H.post[1], 6.86]); for (const s of [-1, 1]) rail([s * 3.45, 4.98], [s * 3.45, 6.80]);
  return m;
}
