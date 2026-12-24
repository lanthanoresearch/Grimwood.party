/* ===== Feet: work boots, trail runners, hiking boots, and bare (docs/work/gear-rules.md) =====
   The body model (12-human) ends in one plain boot shape. Here that boot is left off the body (uEnds) and each kind of
   footwear is built in its own shape instead, round a real foot (assets/models/feet.bin, the CC0 MakeHuman foot, baked
   by scripts/human/bake_human.py): the upper as rings round the foot from the toes to the shaft, its own sole, tongue,
   laces, sock, and the trouser leg as it falls over that shoe (over a work boot, short of a runner, tucked into a hiking
   boot, rolled up over a bare foot).
   Left and right are mirror images. Two meshes for a kind: what is drawn as the body is (skin and trouser cloth: they
   share its shading, colour and dirt), and the shoes (materials 25 up in 13-charshader). Built once per kind and
   detail, a few milliseconds each, and kept. */
let FOOT = null;                                   // the bare left foot: {n, P, N, ao, nail, w, b, ix}
const FEETC = new Map();                           // kind|detail -> {skin, shoe}
const SH_BARE = 3;
/* materials: 25 leather, 26 woven upper, 27 rubber and foam, 28 cord, 29 ribbed knit, 30 metal, 31 leather gloves, 32 wool gloves */
const FMAT = {hide: 25, mesh: 26, sole: 27, cord: 28, knit: 29, metal: 30};

function parseFeet(buf) {
  const d = new DataView(buf); if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) != 'GWF1') throw Error('feet.bin: bad file');
  const n = d.getUint32(4, true), m = d.getUint32(8, true), F = {n, P: new Float32Array(n * 3), N: new Float32Array(n * 3), ao: new Float32Array(n), nail: new Uint8Array(n), w: new Uint8Array(n * 4), b: new Uint8Array(n * 4)};
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 26;
    for (let k = 0; k < 3; k++) { F.P[i * 3 + k] = d.getFloat32(o + k * 4, true); F.N[i * 3 + k] = d.getInt8(o + 12 + k) / 127 }
    F.ao[i] = d.getUint8(o + 15) / 127; F.nail[i] = d.getUint8(o + 16);
    for (let k = 0; k < 4; k++) { F.w[i * 4 + k] = d.getUint8(o + 18 + k); F.b[i * 4 + k] = d.getUint8(o + 22 + k) }
  }
  F.ix = new Uint16Array(buf.slice(12 + n * 26, 12 + n * 26 + m * 2));
  FOOT = F; FEETC.clear();
}
/* a foot's own axes: a along it from under the ankle to the toes, b outwards, y up */
const FAX = {o: [.2017, .0155], d: [.0995, .99504]};
const footL = (x, z) => { const X = x - FAX.o[0], Z = z - FAX.o[1]; return [X * FAX.d[0] + Z * FAX.d[1], X * FAX.d[1] - Z * FAX.d[0]] };
const footW = (a, b, y) => [FAX.o[0] + a * FAX.d[0] + b * FAX.d[1], y, FAX.o[1] + a * FAX.d[1] - b * FAX.d[0]];
/* the rings: upright slices from the toes back to the instep, then a fan round the bend of the ankle, then level slices up
   the shaft. A slice lies in the plane through q along r (and b); measured on the bare foot: how far it reaches along r
   and to each side */
function lastRings() {
  if (FOOT.rings) return FOOT.rings;
  const L = [], Q = [.064, .135];
  for (let i = 0; i <= 15; i++) { const a = lerp(.152, Q[0], i / 15); L.push({q: [a, Q[1]], r: [0, -1]}) }
  for (let i = 1; i <= 10; i++) { const f = i / 10 * PI / 2; L.push({q: Q, r: [-sin(f), -cos(f)]}) }
  for (let i = 1; i <= 9; i++) L.push({q: [Q[0], Q[1] + i * .0145], r: [-1, 0]});
  const P = FOOT.P, X = FOOT.ix, A = new Float32Array(FOOT.n), B = new Float32Array(FOOT.n);
  for (let i = 0; i < FOOT.n; i++) [A[i], B[i]] = footL(P[i * 3], P[i * 3 + 2]);
  for (const g of L) {
    const nx = -g.r[1], ny = g.r[0], s = i => (A[i] - g.q[0]) * nx + (P[i * 3 + 1] - g.q[1]) * ny;
    let t0 = 9, t1 = -9, b0 = 9, b1 = -9;
    for (let t = 0; t < X.length; t += 3) for (let k = 0; k < 3; k++) {
      const i = X[t + k], j = X[t + (k + 1) % 3], u = s(i), v = s(j); if (u * v > 0 || u == v) continue;
      const f = u / (u - v), a = lerp(A[i], A[j], f), y = lerp(P[i * 3 + 1], P[j * 3 + 1], f), b = lerp(B[i], B[j], f), e = (a - g.q[0]) * g.r[0] + (y - g.q[1]) * g.r[1];
      if (e < -.09) continue;
      t0 = min(t0, e); t1 = max(t1, e); b0 = min(b0, b); b1 = max(b1, b);
    }
    Object.assign(g, {t0, t1, b0, b1});
  }
  for (let k = 0; k < 2; k++) for (const f of ['t0', 't1', 'b0', 'b1']) { const v = L.map(g => g[f]); for (let i = 1; i < L.length - 1; i++) L[i][f] = (v[i - 1] + 2 * v[i] + v[i + 1]) / 4 }
  return FOOT.rings = L;
}
/* how a foot or a boot follows the shin and the ankle */
const footWB = y => { const k = smooth(.055, .165, y); return [[k * 255, (1 - k) * 255, 0, 0], [12, 13, 0, 0]] };

/* the kinds. lift: how high the toes spring; toe: the front of the toe box, how far past the toes it goes and its height; up: how far
   up the shaft goes (rings), thick: how much room round the foot, col: the roll at the collar; sole: [heel height, fore-foot height, how far it stands out,
   depth of the tread's notches, bulge]; laces: rows [from ring, to ring, count] */
const SHOES = [
  /* a work boot: a big round toe under a stitched cap, thick hide, a square heel, a low heavy tread */
  {top: 27, thick: .008, toe: .02, toeH: .051, wide: 1, box: 2.35, col: .002, sole: [.031, .02, .0044, .003, 0], heel: .088, lift: .007, lace: [5, 16.5, 5], m: FMAT.hide, v: 0, cap: 1},
  /* a trail runner: low, a pointed light toe, soft foam that flares out under it, small sharp lugs */
  {top: 22.6, thick: .0045, toe: .012, toeH: .044, wide: 1, box: 2.1, col: .0045, sole: [.032, .024, .0012, .002, .0055], heel: 0, lift: .015, lace: [6, 18, 6], m: FMAT.mesh, v: 0, low: 1},
  /* a hiking boot: high, padded round the ankle, a rubber rand all round, deep lugs, bright laces through hooks */
  {top: 31, thick: .0105, toe: .015, toeH: .055, wide: 1.03, box: 2.2, col: .008, sole: [.034, .026, .0045, .005, .001], heel: .075, lift: .011, lace: [6, 29, 9], m: FMAT.hide, v: 1, rand: 1},
];
/* one left shoe into o, in the foot's own axes; fine: with laces, stitching and full detail */
function shoeInto(o, S, fine) {
  const R = lastRings(), NA = fine ? 30 : 14, st = fine ? 1 : 2, base = [];
  const put = (a, b, y, m, v = 0, d0 = 0, d1 = 0, ao = 1) => { const [w, bn] = footWB(y); return obV(o, footW(a, b, y), [0, 1, 0], w, bn, -1, m, 0, v, d0, d1, ao) };
  const quads = (g, nu, nv, wrap) => { for (let j = 0; j < nv - 1; j++) for (let i = 0; i < (wrap ? nu : nu - 1); i++) { const a = g + j * nu + i, b = g + j * nu + (i + 1) % nu; o.ix.push(a, a + nu, b, b, a + nu, b + nu) } };
  const norms = (v0, i0) => obNormals(o, v0, i0);
  /* the sole's height under a point along the foot: higher at the heel, curling up at the toes */
  const tip = .203 + S.toe, spring = a => S.lift * smooth(tip - .085, tip, a) ** 1.6;
  const floorY = a => lerp(S.sole[0], S.sole[1], smooth(-.02, .09, a)) + spring(a);
  /* a ring's middle, half sizes and shape, at a (fractional) ring number. Below 0: the toe box in front of the first slice */
  const toeLen = tip - R[0].q[0];
  const ring = i => {
    if (i < 0) {
      const f = min(1, -i / 7), g = R[0], a = R[0].q[0] + toeLen * sin(f * PI / 2), k = cos(f * PI / 2) ** .62/* a rounded toe, not a square one */, fl = floorY(a), hb = (g.b1 - g.b0) / 2 * S.wide + S.thick, h = lerp(S.toeH, .03, f * f) * (.35 + .65 * k);
      return {q: [a, g.q[1]], r: [0, -1], c: g.q[1] - fl - h / 2, h: h / 2 + .0005, m: (g.b0 + g.b1) / 2 - .006 * f, w: hb * (f >= 1 ? .12 : max(.12, k)), e: S.box};
    }
    const a = min(R.length - 1, floor(i)), b = min(R.length - 1, a + 1), t = i - a, g = R[a], h = R[b], L = k => lerp(g[k], h[k], t), q = [lerp(g.q[0], h.q[0], t), lerp(g.q[1], h.q[1], t)], r = norm([lerp(g.r[0], h.r[0], t), lerp(g.r[1], h.r[1], t), 0]);
    let t0 = L('t0') - S.thick, t1 = L('t1') + S.thick * (i > 15 ? 1.25 : 1); const w = (L('b1') - L('b0')) / 2 * lerp(S.wide, 1, smooth(4, 20, i)) + S.thick, A = q[0], up = smooth(14, 27, i);
    /* the front slices stand on the sole; the toe box keeps its height until the toes begin */
    if (r[1] < -.02) { const fl = (q[1] - floorY(A + r[0] * t1)) / -r[1]; t1 = i <= 15 ? fl : min(t1, fl) }
    if (i < 9) t0 = min(t0, lerp(t1 - S.toeH, t0, smooth(0, 9, i)));
    return {q, r, c: (t0 + t1) / 2, h: (t1 - t0) / 2, m: (L('b0') + L('b1')) / 2, w, e: lerp(S.box, 2.05, smooth(0, 14, i)) + (S.v == 1 && S.top > 30 ? .1 : 0) + up * 0, lo: smooth(24, 14, i)};
  };
  /* the point of a ring at angle f (0 on top or in front, half a turn: at the sole or the heel), out by d */
  const at = (g, f, d = 0) => { const c = cos(f), s = sin(f), e = g.e + (c < 0 ? 2.2 * c * c * (g.lo ?? 1) : 0), k = pow(pow(abs(c), e) + pow(abs(s), e), -1 / e), t = g.c - c * k * (g.h + d), b = g.m + s * k * (g.w + d); return [g.q[0] + g.r[0] * t, b, g.q[1] + g.r[1] * t] };
  const F0 = -7, F1 = S.top, rows = []; for (let i = F0; i < F1 - .01; i += (i < 0 ? 1 : 1) * st) rows.push(i); rows.push(F1);
  /* where the opening for the tongue runs (behind it the laces hold the two sides together) */
  const L0 = S.lace[0], open = (i, f) => i > L0 && abs(f > PI ? f - TAU : f) < .34 - .06 * smooth(L0 + 6, L0, i);
  /* the upper. Low shoes dip round the ankle bone; the collar rolls over and goes a little way in */
  const v0 = o.mat.length, i0 = o.ix.length, dip = (i, f) => S.low ? .012 * smooth(F1 - 7, F1, i) * (1 - abs(cos(f))) : 0;
  const rowOf = (i, d, m, inside) => { const g = ring(i); for (let q = 0; q < NA; q++) { const f = q / NA * TAU, fs = f > PI ? f - TAU : f;
    let e = d; if (S.cap && i < 1.5) e += .0022; if (S.rand && i < 14 && abs(fs) > 1.9) e += .002; if (S.col) e += S.col * smooth(F1 - (S.low ? 5 : 6), F1 - 1.5, i) * (.35 + .65 * smooth(.5, 1.4, abs(fs)));
    /* where the foot bends the hide has creased */
    e -= S.m == FMAT.hide ? .0012 * sin(i * 2.3 + fs * 2) * smooth(3, 6, i) * smooth(13, 9, i) * smooth(1.6, .8, abs(fs)) : 0;
    const p = at(g, f, e); put(p[0], p[1], max(.004, p[2] - dip(i, f)), m, S.v ? .9 : .1, clamp((i - F0) / (F1 - F0)), abs(fs) / PI, inside ? .12 : open(i, fs) ? .6 : 1) } };
  for (const i of rows) rowOf(i, 0, S.m);
  /* the very front is closed: a gap there showed the pale lining as a hole in the toe */
  const nose = () => { const g = ring(F0), p = at(g, 0), q = at(g, PI), N = o.mat.length;
    /* (a middle for every slice, so the rand and the seams keep their place round it) */
    for (let i = 0; i < NA; i++) { const f = i / NA * TAU; put((p[0] + q[0]) / 2 + .0015, g.m, (p[2] + q[2]) / 2, S.m, S.v ? .9 : .1, 0, (f > PI ? TAU - f : f) / PI) }
    for (let i = 0; i < NA; i++) { const j = (i + 1) % NA; o.ix.push(v0 + i, v0 + j, N + i, v0 + j, N + j, N + i) } };
  rowOf(F1 + .15, -.0018, S.m); rowOf(F1 - .1, -.0052, FMAT.knit, 1); rowOf(F1 - 2.2, -.0075, FMAT.knit, 1);
  quads(v0, NA, rows.length + 3, 1); nose(); norms(v0, i0);
  /* the sole: an outline round the foot's print, its wall in steps, the tread cut into its lower edge */
  const NO = fine ? 72 : 28, out = [];
  { const V = []; for (const i of [-7, -6, -5, -4, -3, -2, -1, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 25, 26]) { const g = ring(i); for (const f of [PI, PI * .9, PI * 1.1, PI * .82, PI * 1.18, PI * .75, PI * 1.25, PI * .69, PI * 1.31]) { const p = at(g, f); if (p[2] < floorY(p[0]) + lerp(.05, .024, smooth(-.02, .06, p[0]))) V.push([p[0], p[1]]) } }
    const c = [.08, V.reduce((s, p) => s + p[1], 0) / V.length];
    for (let i = 0; i < NO; i++) { const f = i / NO * TAU, d = [cos(f) * 1.0, sin(f)]; let h = 0; for (const p of V) h = max(h, (p[0] - c[0]) * d[0] + (p[1] - c[1]) * d[1]); out.push([f, h]) }
    /* from how far it reaches in each direction to the outline itself (smooth, no corners) */
    const h = out.map(p => p[1]), n = NO; for (let k = 0; k < (fine ? 5 : 1); k++) { const q = [...h]; for (let i = 0; i < n; i++) h[i] = (q[(i + n - 1) % n] + 2 * q[i] + q[(i + 1) % n]) / 4 }
    for (let i = 0; i < n; i++) { const f = i / n * TAU, dh = (h[(i + 1) % n] - h[(i + n - 1) % n]) / (2 * TAU / n), a = c[0] + h[i] * cos(f) - dh * sin(f), b = c[1] + h[i] * sin(f) + dh * cos(f); out[i] = [a, b, cos(f), sin(f)] } }
  const [, , pro, notch, bul] = S.sole, v1 = o.mat.length, i1 = o.ix.length;
  /* [share of the height, out, notched, waist under the arch, variant] from the top of the wall down and under */
  /* (its top goes in under the upper, so there is no open gap between them) */
  const W = [[1.02, -.026, 0], [1.05, -.006, 0], [1.02, pro * .55, 0], [.98, pro * .95, 0], [.93, pro, 0], [.72, pro + bul * .7, 0], [.5, pro + bul, 0], [.4, pro + bul * .9, 0], [.36, pro + .0008, 1], [.02, pro - .0008, 1], [0, pro - .003, 1]];
  const Lw = W.length + (fine ? 1 : 0);
  W.forEach(([t, ex, nt], j) => out.forEach(([a, b, na, nb], i) => {
    const H = floorY(a), sp = spring(a), y = sp + (H - sp) * t, arch = smooth(.03, .06, a) * smooth(.13, .1, a);
    /* no tread under the arch where there is a heel: the sole steps up there */
    const up = S.heel && t < .5 ? arch * .4 * (H - sp) * (1 - t * 2) : 0, z = nt && fine && (i % 4 < 2) ? -notch : 0, ww = nb < 0 ? .006 * arch : .003 * arch;
    put(a + na * (ex + z), b + nb * (ex + z - ww), y + up, FMAT.sole, [.1, .5, .9][SHOES.indexOf(S)], abs(i / NO * 2 - 1), t / 1.2, .55 + .45 * min(1, t * 1.6));
  }));
  quads(v1, NO, W.length, 1);
  /* its underside, seen when they run or lie down */
  { const c = put(.08, out.reduce((s, p) => s + p[1], 0) / NO, .004, FMAT.sole, [.1, .5, .9][SHOES.indexOf(S)], 0, 0, .5), r = v1 + (W.length - 1) * NO; for (let i = 0; i < NO; i++) o.ix.push(r + i, c, r + (i + 1) % NO) }
  norms(v1, i1);
  if (!fine) return;
  /* the tongue: a padded strip up the front, standing a little above the collar */
  { const v2 = o.mat.length, i2 = o.ix.length, n = 7, T = []; for (let i = L0 + 1; i < F1 + 2.4; i += 1) T.push(i); if (T.length > 2) {
    for (const i of T) { const g = ring(min(i, 34)), over = max(0, i - F1), hi = i > 34 ? (i - 34) * .0145 : 0; for (let q = 0; q < n; q++) { const u = q / (n - 1) * 2 - 1, p = at(g, (u * .5 + TAU) % TAU, .0012 + .002 * (1 - u * u) + .0022 * over); put(p[0], p[1], p[2] + hi - .004 * over * u * u, S.low ? FMAT.mesh : FMAT.hide, S.v ? .75 : .3, .5, .5, .8) } }
    quads(v2, n, T.length); norms(v2, i2) } }
  /* laces: across from side to side, and crossing to the next row; a bow on top */
  const cord = (pts, r, m = FMAT.cord, v = S.v ? .9 : S.low ? .5 : .1) => { const v3 = o.mat.length, i3 = o.ix.length, k = 5; pts.forEach((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], d = norm(sub(b, a)), x = norm(cross(d, [.3, .2, .93])), z = cross(x, d); for (let q = 0; q < k; q++) { const f = q / k * TAU, w = add(p, add(mul(x, cos(f) * r), mul(z, sin(f) * r))); put(w[0], w[1], w[2], m, v, i / pts.length, 0, .9) } }); quads(v3, k, pts.length, 1); norms(v3, i3) };
  const [l0, l1, ln] = S.lace, side = (i, s, d = .0035) => at(ring(i), s < 0 ? TAU - .42 : .42, d);
  for (let k = 0; k < ln; k++) {
    const i = lerp(l0, l1, k / (ln - 1)), n = lerp(l0, l1, min(ln - 1, k + 1) / (ln - 1));
    for (const s of [-1, 1]) {
      const A = side(i, s), Z = side(n, -s), M = at(ring((i + n) / 2), 0, .0062); if (k < ln - 1) cord([side(i, s, .001), A, mul(add(A, M), .5), M, mul(add(Z, M), .5), Z, side(n, -s, .001)], S.v ? .0021 : .0018);
      /* eyelets, or hooks up the ankle */
      const e = at(ring(i), s < 0 ? TAU - .47 : .47, .0012), v4 = o.mat.length, i4 = o.ix.length; const hk = S.v == 1 && S.rand && k > ln - 5; for (let r = 0; r < 2; r++) for (let q = 0; q < 6; q++) { const f = q / 6 * TAU, rr = r ? .0012 : .0036; put(e[0] + cos(f) * rr * .6, e[1] + sin(f) * rr, e[2] + cos(f) * rr * .8 + (r ? hk ? .006 : .0012 : 0), FMAT.metal, .5) } quads(v4, 6, 2, 1); norms(v4, i4);
    }
    if (k == 0) cord([side(i, -1), at(ring(i), 0, .005), side(i, 1)], .0019);
  }
  { const g = at(ring(l1), 0, .0075); for (const s of [-1, 1]) { cord([g, [g[0] + .006, g[1] + s * .012, g[2] + .006], [g[0] + .012, g[1] + s * .026, g[2]], [g[0] + .013, g[1] + s * .03, g[2] - .012], [g[0] + .009, g[1] + s * .02, g[2] - .012], g], .0017); cord([g, [g[0] + .01, g[1] + s * .01, g[2] - .01], [g[0] + .014, g[1] + s * .017, g[2] - .034]], .0016) } }
  /* a loop at the heel to pull them on by; a cap's or a rand's edge is stitched (13-charshader) */
  if (!S.cap) /* (a work boot's would come out through the trousers that fall over it) */ { const p = at(ring(F1 - 1.2), PI, .003), q = at(ring(F1 - .7), PI, .005); cord([p, [q[0] - .009, q[1], (p[2] + q[2]) / 2], [q[0] - .005, q[1], q[2] + .006], q], .003, FMAT.cord, S.v ? .9 : S.low ? .5 : .1) }
}
/* ---------- the trouser leg below the knee, as this footwear leaves it ----------
   The body's own trouser leg ends in a hem of its own, bunched for the plain boot it was made with. All of that is left
   off (13-charshader uEnds), straight across at CUFF_Y, and the leg goes on from there in rings [height, how far out of
   the leg, how much it closes on the ankle under it]. The first two lie a little inside the body's leg, so there is
   neither a gap nor a step where one takes over from the other. The cloth is the body's own and its shape changes with
   the body it hangs on. */
const CUFF_Y = .298;
const CUFFS = [
  {L: [[.316, -.004], [.302, -.0012], [.292, .0012], [.274, .003], [.254, .0042], [.238, .005], [.222, .0045], [.206, .0065], [.19, .0085], [.174, .006], [.157, .0105], [.14, .0085], [.122, .012], [.104, .011], [.1, .0095], [.104, .005]], tilt: .016, f: 1},
  {L: [[.316, -.004], [.302, -.0012], [.292, .001], [.272, .0022], [.254, .002], [.238, .0022], [.222, .0016], [.2, .0024], [.18, .0005], [.16, .0025], [.142, .001], [.13, .0025], [.126, .001], [.131, -.004]], tilt: .008, f: .5},
  /* (tucked in: it puffs out above the boot's collar and goes down inside it) */
  {L: [[.316, -.004], [.302, -.0012], [.292, .0016], [.28, .006], [.267, .0095, .1], [.254, .0105, .3], [.243, .0085, .55], [.234, .005, .8], [.224, .002, 1], [.205, .0015, 1]], tilt: 0, f: 1},
  {L: [[.316, -.004], [.302, -.0012], [.292, .0012], [.276, .003], [.268, .005], [.266, .0085], [.256, .0115], [.242, .012], [.235, .0105], [.233, .006], [.236, -.002]], tilt: 0, f: .35},
];
/* one level slice through a leg: how far out from c its outermost point lies at each angle, and where that point is on
   its triangle ([a, b, how far from a to b] on an edge, for each end of the crossing, and how far between them) */
function sliceLeg(P, ix, sel, c, NA, y) {
  const S = [], O = {r: new Float32Array(NA), at: []};
  for (let t = 0; t < ix.length; t += 3) {
    const v = [ix[t], ix[t + 1], ix[t + 2]], h = v.map(i => P[i * 3 + 1] - y);
    if (h[0] > 0 == h[1] > 0 && h[1] > 0 == h[2] > 0 || !sel(v[0]) || !sel(v[1]) || !sel(v[2])) continue;
    const e = []; for (let k = 0; k < 3; k++) { const n = (k + 1) % 3; if (h[k] > 0 == h[n] > 0) continue; const f = h[k] / (h[k] - h[n]), a = v[k], b = v[n]; e.push({e: [a, b, f], x: lerp(P[a * 3], P[b * 3], f) - c[0], z: lerp(P[a * 3 + 2], P[b * 3 + 2], f) - c[1]}) }
    S.push(e);
  }
  for (let q = 0; q < NA; q++) {
    const f = q / NA * TAU, sx = sin(f), cz = cos(f);
    for (const [A, B] of S) {
      const a = A.x * cz - A.z * sx, b = B.x * cz - B.z * sx; if (a * b > 0 || a == b) continue;
      const t = a / (a - b), r = lerp(A.x, B.x, t) * sx + lerp(A.z, B.z, t) * cz; if (r > O.r[q]) { O.r[q] = r; O.at[q] = [A.e, B.e, t] }
    }
  }
  return O;
}
/* the left leg: c its middle, low the ankle's width as the trousers are cut (an even one, the hem's folds taken together), and slices by height of
   the trousers (body) and of the bare leg in them (foot) */
function legRings() {
  if (FOOT.leg) return FOOT.leg;
  const F = humFacts(), NA = 24, c = [.2, .012], low = new Float32Array(NA), w = new Float32Array(NA), L0 = HUM.lods[0];
  { let x = 0, z = 0, n = 0; for (let i = 0; i < F.nv; i++) { const y = F.P[i * 3 + 1]; if (F.leg[i] > .5 && F.P[i * 3] > 0 && y > .23 && y < .3) { x += F.P[i * 3]; z += F.P[i * 3 + 2]; n++ } } c[0] = x / n; c[1] = z / n }
  for (let i = 0; i < F.nv; i++) {
    const dy = abs(F.P[i * 3 + 1] - .232); if (!(F.leg[i] > .5) || F.P[i * 3] < 0 || dy > .02 || F.u8[i * HUMV + 16]) continue;
    const x = F.P[i * 3] - c[0], z = F.P[i * 3 + 2] - c[1], a = (atan2(x, z) / TAU + 1) % 1 * NA;
    for (const q of [floor(a) % NA, ceil(a) % NA]) { const k = (1.02 - dy / .02) * (1.05 - min(1, abs(((a - q + NA * 1.5) % NA) - NA / 2))); low[q] += k * hypot(x, z); w[q] += k }
  }
  for (let q = 0; q < NA; q++) low[q] = w[q] ? low[q] / w[q] : .06;
  const near = new Uint8Array(F.nv); for (let i = 0; i < F.nv; i++) near[i] = F.leg[i] > .5 && F.P[i * 3] > 0 && !F.u8[i * HUMV + 16] && abs(F.P[i * 3 + 1] - .3) < .16 ? 1 : 0;
  const T = HUM.cpu.idx.subarray(L0[0], L0[0] + L0[1]), ix = []; for (let t = 0; t < T.length; t += 3) if (near[T[t]] && near[T[t + 1]] && near[T[t + 2]]) ix.push(T[t], T[t + 1], T[t + 2]);
  const B = new Map(), G = new Map(), of = (M, y, f) => { let o = M.get(y); if (!o) M.set(y, o = f(y)); return o };
  return FOOT.leg = {c, NA, low, body: y => of(B, y, y => sliceLeg(F.P, ix, () => 1, c, NA, y)), foot: y => of(G, y, y => sliceLeg(FOOT.P, FOOT.ix, () => 1, c, NA, y))};
}
/* how a point of a slice moves with the body it belongs to (five int16 xyz shapes), k of it */
function sliceMor(at, k) {
  const s = bodyMor(), out = new Float32Array(15); if (!at) return out;
  const [A, B, t] = at; for (let i = 0; i < 15; i++) { const e = q => lerp(s[q[0] * 15 + i], s[q[1] * 15 + i], q[2]); out[i] = k * lerp(e(A), e(B), t) }
  return out;
}
function cuffInto(o, C) {
  const G = legRings(), NA = G.NA, v0 = o.mat.length, i0 = o.ix.length, top = .232;
  C.L.forEach(([y, d, shut = 0], j) => {
    const S = G.body(max(y, CUFF_Y + .002)), low = clamp((top - y) / .13), fall = smooth(CUFF_Y, top + .004, y), ft = shut ? G.foot(y) : null;
    /* on a thin leg or a heavy one the cloth follows the calf. The end of it that hangs round a boot keeps its shape as
       the boot does (narrowed to a thin ankle it had the boot sticking out through it), and so does what is in a boot */
    const fol = smooth(.172, .226, y) * (1 - shut);
    for (let q = 0; q < NA; q++) {
      const f = q / NA * TAU, tl = C.tilt * low * cos(f), fold = C.f * .0022 * sin(f * 3 + j * 1.7) * (j < 3 ? 0 : j < C.L.length - 2 ? 1 - shut : .3 * (1 - shut));
      /* below the calf cloth hangs from it; it does not narrow to the ankle */
      let r = lerp(S.r[q], G.low[q], fall); if (ft && ft.r[q]) r = lerp(r, ft.r[q], shut); r += d + fold;
      const Y = y + tl, [w, bn] = footWB(max(Y, .15));
      const i = obV(o, [G.c[0] + sin(f) * r, Y, G.c[1] + cos(f) * r + .004 * low * (1 - shut)], [0, 0, 1], w, bn, -1, 0, 1, 1, 0, 0, j >= C.L.length - 1 ? .3 : 1);
      o.tr.add(i); o.mX.set(i, sliceMor(S.at[q], fol));
    }
  });
  for (let j = 0; j < C.L.length - 1; j++) for (let i = 0; i < NA; i++) { const a = v0 + j * NA + i, b = v0 + j * NA + (i + 1) % NA; o.ix.push(a, a + NA, b, b, a + NA, b + NA) }
  obNormals(o, v0, i0);
}
/* part of the foot itself, out by d: skin (m 0) or a sock of knit */
function footInto(o, y0, y1, d, m, v = 0) {
  const F = FOOT, map = new Map(), at = i => {
    let k = map.get(i); if (k != null) return k;
    const p = [F.P[i * 3], F.P[i * 3 + 1], F.P[i * 3 + 2]], n = [F.N[i * 3], F.N[i * 3 + 1], F.N[i * 3 + 2]];
    k = obV(o, madd(p, n, d), n, F.w.subarray(i * 4, i * 4 + 4), F.b.subarray(i * 4, i * 4 + 4), -1, m, 0, v, 0, clamp(p[1] / .4), F.ao[i]);
    if (!m) o.nail.set(k, F.nail[i]); map.set(i, k); return k;
  };
  for (let t = 0; t < F.ix.length; t += 3) { const a = F.ix[t], b = F.ix[t + 1], c = F.ix[t + 2], y = (F.P[a * 3 + 1] + F.P[b * 3 + 1] + F.P[c * 3 + 1]) / 3; if (y > y0 && y < y1) o.ix.push(at(a), at(b), at(c)) }
}
/* the right one: the left in a mirror */
function mirrorOb(o) {
  const n = o.mat.length, X = o.ix.length;
  for (let i = 0; i < n; i++) {
    const k = obV(o, [-o.p[i * 3], o.p[i * 3 + 1], o.p[i * 3 + 2]], [-o.n[i * 3], o.n[i * 3 + 1], o.n[i * 3 + 2]], o.w.slice(i * 4, i * 4 + 4), o.b.slice(i * 4, i * 4 + 4).map(b => b ? b + 3 : 0), -1, o.mat[i], o.tip[i], o.vr[i], o.d[i * 2], o.d[i * 2 + 1], o.ao[i]);
    if (o.tr.has(i)) o.tr.add(k); const mx = o.mX.get(i); if (mx) o.mX.set(k, mx.map((v, q) => q % 3 ? v : -v)); if (o.nail.has(i)) o.nail.set(k, o.nail.get(i));
  }
  for (let t = 0; t < X; t += 3) o.ix.push(o.ix[t] + n, o.ix[t + 2] + n, o.ix[t + 1] + n);
}
const obFeet = () => Object.assign(obNew(), {tr: new Set(), nail: new Map()});
/* a mesh drawn the way the body is: skin where it is foot, trouser cloth where it is trouser (bare skin keeps its shape on
   every body, as shoes do: only the cloth follows it, cuffInto) */
function obBodyPack(o) {
  const {u8, mor} = obBytes(o), i8 = new Int8Array(u8.buffer);
  for (let i = 0; i < o.mat.length; i++) { const q = i * HUMV; for (let k = 28; k < 36; k++) i8[q + k] = -100; if (o.tr.has(i)) i8[q + 29] = 60; u8[q + 17] = u8[q + 18] = 0; u8[q + 36] = u8[q + 37] = u8[q + 38] = 0; u8[q + 39] = o.nail.get(i) || 0; u8[q + 40] = u8[q + 41] = 0 }
  return {va: charVAO(u8, new Uint16Array(o.ix), mor), n: o.ix.length, t: gl.UNSIGNED_SHORT};
}
/* what to draw at the end of these legs: {skin, shoe, cut} */
function feetOf(A, fine) {
  if (!FOOT) return null;
  const sh = clamp(A.sh | 0, 0, 3), k = sh + (fine ? 'f' : 'c'); let m = FEETC.get(k); if (m) return m;
  const a = obFeet(), b = obFeet();
  cuffInto(a, CUFFS[sh]);
  if (sh == SH_BARE) footInto(a, 0, .4, 0, 0);
  else {
    shoeInto(b, SHOES[sh], fine);
    if (sh == 1) { footInto(b, .06, .125, .0028, FMAT.knit, .5); footInto(a, .115, .165, 0, 0) }
  }
  mirrorOb(a); if (b.mat.length) mirrorOb(b);
  m = {skin: obBodyPack(a), shoe: b.mat.length ? obPack(b) : null, cut: CUFF_Y};
  FEETC.set(k, m); return m;
}
/* how shoes and gloves look (in 13-charshader's kit branch; vD: along the piece and round it, vM.z: which kind) */
const shoeGLSL = () => `else if(M==25||M==26){/* the upper. vD.x from the toe up to the collar, vD.y round it (.5 at the sole) */
   float s=vD.x,sd=vD.y,w=vM.z;float mud=smoothstep(.075,.01,p.y+.03*(fb(p*30.)-.5));
   if(M==25){bool hk=w>.6;/* work boots: oiled brown hide; hiking boots: dark nubuck over grey canvas panels */
    A=hk?vec3(.088,.062,.036):uPal[3]*1.15;float gr=fb(p*90.),scf=smoothstep(.6,.78,fb(p*34.+2.));
    A*=(.7+.5*f)*(.86+.28*gr);A=mix(A,A*1.7+.012,scf*(hk?.25:.45));g=nz3(p*420.)*(hk?.35:.22)+nz3(p*60.)*.22;R=hk?.72:.42;sp=hk?.03:.13;
    if(hk){float pn=smoothstep(.015,.03,abs(sd-.52)*.5-.07+.05*abs(s-.72))*0.+step(.5,s)*step(.24,sd)*step(sd,.62)*step(s,.9);if(pn>.5){float wv=sin(p.y*2400.)*sin((p.x+p.z)*2400.)*FD(2400.);A=vec3(.07,.073,.07)*(.8+.3*f)*(1.+.25*wv);R=.9;sp=.02;g=nz3(p*300.)*.4;}
     float ed=smoothstep(.012,.004,min(abs(sd-.24),abs(sd-.62)))*step(.5,s)*step(s,.9);A*=1.-.5*ed;
     float rnd=step(s,.36)*smoothstep(.60,.615,sd);if(rnd>.5){A=vec3(.05,.051,.05)*(.8+.4*f);R=.7;sp=.05;g=nz3(p*700.)*.2;}}
    /* seams: the cap's edge, the quarters, the collar's band, each a groove with a row of pale stitches */
    float q1=hk?.0:abs(s-.215),q2=abs(s-.43-.16*(sd-.2))+step(sd,.24)*.2,q3=abs(s-.955);float sm=min(min(hk?.5:q1,q2),q3);float gv=smoothstep(.006,.0015,sm);A*=1.-.55*gv;
    float stt=smoothstep(.004,.0015,abs(sm-.009))*step(.35,fract(sd*35.+s*46.));A=mix(A,hk?vec3(.12,.1,.07):vec3(.24,.18,.1),stt*.7*FD(300.));}
   else{/* a woven runner: charcoal mesh, bright welded overlays, a heel cup */
    float wv=sin((p.y+p.z*.4)*1900.)*sin((p.x-p.z*.6)*1900.)*FD(1900.);A=vec3(.045,.052,.06)*(.85+.3*f)*(1.+.45*wv);R=.85;sp=.03;g=nz3(p*500.)*.3;
    float sw=smoothstep(.02,.012,abs(sd-.5-.55*(s-.52)+.12*sin(s*9.))-.035)*step(.3,s)*step(s,.82);float tc=step(s,.3)*smoothstep(.62-.7*s,.64-.7*s,sd);float hc=smoothstep(.70,.72,s)*smoothstep(.62,.64,sd);
    float ov=max(max(sw,tc),hc);vec3 oc=sw>.5?vec3(.75,.30,.03):vec3(.012,.013,.016);A=mix(A,oc*(.85+.25*f),ov);R=mix(R,.45,ov);sp=mix(sp,.08,ov);g*=1.-.6*ov;
    float lp=smoothstep(.02,.01,abs(sd-.22))*step(.3,s);A*=1.-.4*lp;}
   A=mix(A,vec3(.055,.04,.028)*(.8+.4*f),mud*.6);R=mix(R,.9,mud*.6);}
  else if(M==27){/* soles. vD.x round, vD.y up the wall */float t=vD.y*1.2,w=vM.z;
   if(w<.3){A=mix(vec3(.02,.018,.016),vec3(.13,.085,.045),smoothstep(.62,.66,t)*.0+smoothstep(.95,.97,t)*.75);A*=.8+.4*f;R=.72;sp=.05;float stt=smoothstep(.03,.02,abs(t-1.03))*step(.4,fract(vD.x*70.));A=mix(A,vec3(.28,.22,.13),stt*.7*FD(300.));}
   else if(w<.7){A=mix(vec3(.014,.014,.015),vec3(.42,.43,.41),smoothstep(.37,.39,t));A=mix(A,vec3(.75,.30,.03),smoothstep(.02,.012,abs(t-.68))*.9);A*=.85+.25*f;R=.7;sp=.05;g=nz3(p*260.)*.12;}
   else{A=mix(vec3(.013,.013,.014),vec3(.075,.077,.075),smoothstep(.42,.44,t)*smoothstep(1.,.98,t));A*=.8+.4*f;R=.75;sp=.04;g=nz3(p*400.)*.2;}
   float mud=smoothstep(.05,.0,p.y+.05*(fb(p*24.)-.5));A=mix(A,vec3(.05,.037,.026)*(.8+.4*f),mud*.75);}
  else if(M==28){float br=sin(vD.x*160.+p.y*900.)*.5+.5;A=(vM.z<.3?vec3(.10,.07,.035):vM.z<.7?vec3(.8,.36,.05):vec3(.30,.03,.022))*(.65+.5*br);R=.8;sp=.03;g=vec3(br-.5)*.3;}
  else if(M==29){float kn=sin(atan(p.z-.02,abs(p.x)-.2)*60.)*.5+.5;A=vM.z<.7?vec3(.30,.30,.29):vec3(.17,.165,.155);if(vM.z>.7)A=mix(A,vec3(.28,.035,.03),smoothstep(.006,.004,abs(p.y-.246)));A*=(.6+.45*kn)*(.85+.3*f);g=vec3(kn-.5,0.,kn-.5)*.4;R=.95;tr=.15;}
  else if(M==30){A=vec3(.22,.2,.17)*(.8+.3*f);R=.3;sp=.7;}
  `;
