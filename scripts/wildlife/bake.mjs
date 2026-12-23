/* Bakes the wild animals' meshes into assets/models/wild.bin.
   Each body is a distance field: muscles and bones laid along the joints of the skeleton in src/js/34b-wildlife-rig.js,
   blended together. It is meshed finely, reduced to three levels of detail (edge collapses with quadric errors, the head and
   feet kept finest), and every vertex then gets its exact normal, its bones and its coat colour from the field itself.
     node scripts/wildlife/bake.mjs            all of them
   Layout of wild.bin: a JSON header (its length in the first 4 bytes), then for each part vertices of 28 bytes
   (position 3 x float32, normal 4 x int8 (w: how open the spot is), coat r g b + fur 4 x uint8, bones 4 x uint8, weights 4 x uint8)
   and 16-bit indices. */
import fs from 'node:fs';
import { wildLib } from './lib.mjs';
const L = wildLib(), { nets, WILD_SP, WBN, norm, sub, add, mul, dot, cross, len, mix3, smooth, clamp, lerp, h3 } = L;
const { abs, min, max, sqrt, exp, hypot, sin, cos, PI, round } = Math;
const mir = p => [-p[0], p[1], p[2]];

/* --- the field: prims are {a, b, ra, rb, k, s} as in 02-meshes, plus t: the bone they belong to, h: how softly they share it --- */
class Body {
  constructor() { this.p = [] }
  add(t, a, b, ra, rb, o = {}) { this.p.push({ a, b: b || a, ra, rb: rb ?? ra, k: o.k ?? .03, s: o.s, t, h: o.h ?? .012, sub: o.sub }); return this }
  /* on both sides; right-hand bones are given by tr */
  two(t, tr, a, b, ra, rb, o) { this.add(t, a, b, ra, rb, o); return this.add(tr, mir(a), b ? mir(b) : null, ra, rb, o) }
}
const d1 = (q, p) => L.sdAll([{ ...q, sub: 0 }], p[0], p[1], p[2]);

/* the coat: linear reflectance */
const C = (r, g, b) => [r, g, b];
const fbm = (p, f, k) => { let s = 0, a = .5; for (let i = 0; i < 3; i++) { const q = p.map(v => v * f), c = q.map(Math.floor), u = q.map((v, j) => { v -= c[j]; return v * v * (3 - 2 * v) }); let r = 0; for (let m = 0; m < 8; m++) { const w = (m & 1 ? u[0] : 1 - u[0]) * (m & 2 ? u[1] : 1 - u[1]) * (m & 4 ? u[2] : 1 - u[2]); r += w * L.h3(c[0] + (m & 1), c[1] + (m >> 1 & 1) * 7 + k, c[2] + (m >> 2) * 13) } s += a * r; a *= .5; f *= 2.1 } return s };

/* a leaf-shaped ear: a thin cup, outer side furred, inner side pale. dir a -> b, facing f */
function ear(bone, a, b, f, w, cup, cols, hi, o = {}) {
  const N = hi ? 9 : 5, M = hi ? 7 : 3, y = norm(sub(b, a)), l = len(sub(b, a)), x = norm(cross(y, f)), z = cross(x, y), V = [], I = [];
  const pt = (u, v) => { const W = w * pow4(u, o.tip || .75) , c = cup * W * (v * v) * 1.6 * (1 - u * .35), bend = -.10 * l * u * u * (o.curl ?? 1); return add(add(add(a, mul(y, u * l)), mul(x, v * W)), mul(z, c + bend)) };
  for (const side of [0, 1]) {
    const base = V.length;
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const u = i / (N - 1), v = j / (M - 1) * 2 - 1, e = .02, U = max(.03, min(u, .97));
      let n = norm(cross(sub(pt(U, min(1, v + e)), pt(U, max(-1, v - e))), sub(pt(min(1, U + e), v), pt(U - e, v)))); if (!side) n = mul(n, -1);
      const p = add(pt(u, v), mul(n, .0018 * (o.th || 1))), rim = smooth(.55, 1, abs(v)) + smooth(.8, 1, u);
      V.push({ p, n, c: side ? mix3(cols.in, cols.rim, clamp(rim * .7)) : mix3(cols.out, cols.tip || cols.rim, clamp(smooth(.55, 1, u))), f: 1, ao: side ? lerp(.5, 1, clamp(u * 1.2 + v * v * .3)) : 1, b: [[bone, 1]] });
    }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < M - 1; j++) { const q = base + i * M + j, r = [q, q + 1, q + M + 1, q, q + M + 1, q + M]; I.push(...(side ? r : [r[0], r[2], r[1], r[3], r[5], r[4]])) }
  }
  return { V, I };
}
const pow4 = (u, t) => max(.001, Math.pow(sin(PI * Math.pow(clamp(u * .965 + .035), t)), .75));
/* an antler: a tube along points with radii */
function tube(bone, pts, rad, sides, col, tip) {
  const V = [], I = []; let up = [0, 1, .3];
  pts.forEach((p, i) => { const d = norm(sub(pts[min(i + 1, pts.length - 1)], pts[max(i - 1, 0)])), x = norm(cross(d, up)), z = cross(x, d), u = i / (pts.length - 1); for (let j = 0; j < sides; j++) { const a = j / sides * PI * 2, n = add(mul(x, cos(a)), mul(z, sin(a))); V.push({ p: add(p, mul(n, rad[i])), n, c: mix3(col, tip, smooth(.35, 1, u)), f: .12, ao: 1, b: [[bone, 1]] }) } });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; I.push(a, a + sides, b, b, a + sides, b + sides) }
  return { V, I };
}
const curve = (P, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * (P.length - 1), k = min(Math.floor(t), P.length - 2), u = t - k, g = j => P[clamp(j, 0, P.length - 1)], [a, b, c, d] = [g(k - 1), g(k), g(k + 1), g(k + 2)]; o.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))) } return o };

/* ================= the animals ================= */
const legF = i => [WBN.fL + i, WBN.fR + i], legH = i => [WBN.hL + i, WBN.hR + i];
function deer() {
  const S = WILD_SP.deer, B = new Body(), f = S.f, h = S.h, T = 'spine';
  /* barrel: deep chest behind the elbows, rising to a tucked flank */
  B.add(T, [0, .705, .165], [0, .735, -.07], .192, .186, { s: [.70, 1, 1], k: .05 });
  B.add(T, [0, .732, -.06], [0, .762, -.29], .182, .150, { s: [.76, 1, 1], k: .06 });
  B.add(T, [0, .785, -.30], [0, .782, -.45], .140, .108, { s: [.86, 1, 1], k: .06 });
  B.add(T, [0, .878, .20], [0, .876, -.02], .040, .042, { k: .07 }); B.add(T, [0, .876, -.02], [0, .884, -.33], .042, .046, { k: .07 });
  B.add(T, [0, .675, .245], [0, .60, .20], .118, .095, { s: [.72, 1, 1], k: .06 });
  /* neck: deep and flat at the root, slim under the jaw */
  B.add(WBN.nk1, [0, .775, .265], [0, 1.02, .468], .128, .070, { s: [.60, 1, 1], k: .07, h: .03 });
  B.add(WBN.nk2, [0, 1.02, .468], [0, 1.225, .585], .069, .052, { s: [.76, 1, 1], k: .03, h: .02 });
  /* head: a long wedge; brow ridges over the eyes, a fine muzzle, a clear jaw line */
  const hd = WBN.head, hk = { k: .018, h: .010 };
  B.add(hd, [0, 1.236, .650], [0, 1.226, .700], .0535, .046, { s: [.90, 1, 1], ...hk });
  B.add(hd, [0, 1.212, .71], [0, 1.135, .835], .0385, .0215, { s: [.80, 1, 1], ...hk });
  B.add(hd, [0, 1.128, .838], [0, 1.117, .858], .0225, .0185, { s: [.98, 1, 1], ...hk, k: .012 });
  B.two(hd, hd, [.030, 1.236, .672], [.036, 1.236, .708], .0225, .0150, hk);
  B.two(hd, hd, [.026, 1.178, .672], [.013, 1.133, .775], .031, .016, { ...hk, h: .014 });
  B.add(WBN.jaw, [0, 1.158, .678], [0, 1.099, .832], .024, .0125, { ...hk, k: .012 });
  B.two(hd, hd, [.040, 1.266, .620], [.050, 1.286, .606], .017, .0125, { k: .02 });
  /* foreleg */
  B.two(...legF(0), [.062, .85, .165], [.090, .69, .315], .056, .062, { s: [.72, 1, 1], k: .05, h: .025 });
  B.two(...legF(1), [.082, .700, .315], [.088, .60, .225], .058, .046, { s: [.80, 1, 1], k: .04, h: .02 });
  B.two(...legF(1), [.080, .715, .16], [.086, .595, .185], .072, .038, { s: [.55, 1, 1], k: .05, h: .02 });
  B.two(...legF(2), f[2], [.080, .45, .208], .043, .030, { s: [.85, 1, 1], k: .035 }); B.two(...legF(2), [.080, .46, .207], f[3], .0295, .0205, { k: .02 });
  B.two(...legF(2), [.078, .333, .226], [.078, .318, .226], .0235, .0215, { k: .012, h: .02 });
  B.two(...legF(3), [.078, .315, .221], f[4], .0190, .0148, { k: .012 });
  /* hind leg: a big flat thigh, the string of the heel, a sharp hock */
  B.two(...legH(0), [.068, .795, -.375], [.094, .625, -.245], .104, .066, { s: [.66, 1, 1], k: .06, h: .034 });
  B.two(...legH(0), [.060, .765, -.475], [.082, .57, -.375], .070, .050, { s: [.70, 1, 1], k: .06, h: .03 });
  B.two(...legH(1), [.096, .60, -.24], [.088, .485, -.385], .062, .034, { s: [.68, 1, 1], k: .045, h: .018 }); B.two(...legH(1), [.090, .50, -.372], h[2], .035, .0215, { s: [.85, 1, 1], k: .025 });
  B.two(...legH(1), [.084, .520, -.425], [.078, .413, -.500], .020, .0125, { k: .025 });
  B.two(...legH(2), [.078, .412, -.500], [.078, .378, -.480], .0150, .0215, { k: .014 });
  B.two(...legH(2), h[2], h[3], .0225, .0160, { k: .014 });
  B.two(T, T, [.050, .815, -.33], [.045, .80, -.44], .078, .070, { k: .05 });      // the hip stays with the pelvis when the thigh swings
  /* fetlocks, pasterns, the two toes of each hoof, dew claws */
  for (const [J, i, t] of [[f, 4, legF(4)], [h, 3, legH(3)]]) {
    const a = J[i], z = J[i + 1][2];
    B.two(...t, a, null, .0190, .0190, { k: .012 }); B.two(...t, a, [a[0], .040, z - .020], .0165, .0155, { k: .012 });
    for (const s of [-1, 1]) B.two(...t, [a[0] + s * .0105, .026, z - .014], [a[0] + s * .0085, .0075, z + .022], .0155, .0062, { k: .006, h: .02 });
    B.two(...t, [a[0] + .010, a[1] - .022, a[2] - .017], [a[0] + .011, a[1] - .035, a[2] - .013], .0065, .004, { k: .004 }); B.two(...t, [a[0] - .010, a[1] - .022, a[2] - .017], [a[0] - .011, a[1] - .035, a[2] - .013], .0065, .004, { k: .004 });
  }
  /* tail: broad, hairy, tapering */
  B.add(WBN.tl1, S.tl[0], S.tl[1], .028, .031, { s: [1.05, 1, 1], k: .03 }); B.add(WBN.tl2, S.tl[1], S.tl[2], .031, .028, { s: [1.25, 1, 1], k: .02 }); B.add(WBN.tl3, S.tl[2], [0, .625, -.60], .028, .010, { s: [1.25, 1, 1], k: .02 });
  const W_ = C(.50, .475, .42), col = (p, n, t) => {
    const x = abs(p[0]), y = p[1], z = p[2], m = fbm(p, 9, 1), m2 = fbm(p, 34, 5), head = t == hd || t == WBN.jaw, tail = t >= WBN.tl1 && t <= WBN.tl3;
    let c = mix3(C(.150, .103, .066), C(.198, .140, .092), m), fur = 1;
    c = mix3(c, C(.070, .050, .036), smooth(.35, .95, n[1]) * .55 * smooth(.7, .85, y));               // darker saddle
    const low = !head && !tail && t < WBN.fL && z < .22;
    if (t == 0 || low || t == WBN.hL || t == WBN.hR) c = mix3(c, W_, smooth(-.55, -.86, n[1] + (m - .5) * .3) * smooth(.23, .1, z) * smooth(.62, .56, y - (z < -.2 ? .1 : 0)));      // belly
    if (t >= WBN.fL) { const inn = -n[0] * Math.sign(p[0]); c = mix3(c, C(.215, .155, .100), smooth(.5, .25, y) * .6); c = mix3(c, W_, smooth(.25, .75, inn) * smooth(.30, .42, y) * smooth(.80, .60, y) * .5) }     // legs warmer, pale inside
    if (!head) c = mix3(c, W_, smooth(.055, .035, x) * smooth(-.51, -.535, z) * smooth(.93, .88, y) * (tail ? 0 : .9));      // under the tail
    if (tail) c = mix3(C(.125, .080, .048), C(.62, .60, .55), clamp(smooth(-.45, .05, n[2]) + smooth(.55, .85, abs(n[0])) + smooth(.66, .635, y) * .7));   // white below and all along its edge
    if (t == WBN.nk1 || t == WBN.nk2) { c = mix3(c, C(.165, .115, .075), .5); c = mix3(c, W_, smooth(-.35, -.75, n[1] * .75 - n[2] * .65) * 0 + smooth(1.02, 1.12, y - (z - .5) * .3) * smooth(.45, .85, n[2] - n[1] * .8) * .85) }   // the white bib under the chin
    if (head) {
      const u = clamp((z - .62) / .25);
      c = mix3(C(.150, .100, .062), C(.105, .073, .050), smooth(.3, .9, n[1])); c = mix3(c, C(.060, .042, .030), smooth(.25, .8, n[1]) * smooth(.45, .75, u) * .7);
      c = mix3(c, W_, smooth(-.25, -.7, n[1]) * .95);                                                     // chin, jaw
      const e = hypot(x - .0545, (y - 1.226) * 1.15, z - .706); c = mix3(c, W_, smooth(.030, .023, e) * .38);
      c = mix3(c, C(.02, .014, .010), smooth(.0225, .0185, e) + smooth(.012, .006, hypot(x - .043, (y - 1.214), z - .729)) * .8);   // dark lids and tear duct
      const q = hypot(0, y - 1.121, (z - .858)); c = mix3(c, W_, smooth(.050, .040, q) * smooth(.024, .029, q) * .85);
      const no = smooth(.026, .021, q); c = mix3(c, C(.010, .009, .009), no); fur = lerp(fur, .06, no);
    }
    if (y < .036 || (t != 0 && y < .10 && false)) { const k = smooth(.038, .030, y); c = mix3(c, C(.016, .013, .011), k); fur = lerp(fur, .22, k) }
    if (y > .06 && y < .10 && n[2] < -.3 && (t == WBN.fL + 4 || t == WBN.fR + 4 || t == WBN.hL + 3 || t == WBN.hR + 3)) c = mix3(c, C(.02, .016, .013), .7);
    c = c.map(v => v * lerp(.86, 1.12, m2)); return [c, fur];
  };
  const cols = { out: C(.115, .080, .054), in: C(.36, .29, .235), rim: C(.085, .058, .040) };
  const ears = hi => [ear(WBN.earL, S.ear[0], S.ear[1], [.35, .12, 1], .040, .55, cols, hi), ear(WBN.earR, mir(S.ear[0]), mir(S.ear[1]), [-.35, .12, 1], .040, .55, cols, hi)];
  /* antlers of an eight-pointer: the beam goes out and back, then sweeps forward; the tines stand up off it */
  const ant = hi => { const o = [], bone = C(.20, .145, .095), tip = C(.50, .44, .36); for (const s of [1, -1]) {
    const q = p => [p[0] * s, p[1], p[2]], n = hi ? 14 : 6, sd = hi ? 7 : 4;
    const beam = [[.026, 1.272, .640], [.052, 1.335, .598], [.118, 1.425, .560], [.190, 1.495, .590], [.225, 1.525, .690], [.205, 1.535, .790], [.150, 1.545, .865]], bp = curve(beam, n);
    o.push(tube(hd, bp.map(q), bp.map((_, i) => { const u = i / n; return lerp(.0195, .0065, u) * (1 + .5 * exp(-u * 26)) }), sd, bone, tip));
    for (const [a, b, r] of [[.09, [.048, 1.392, .668], .0110], [.42, [.186, 1.655, .570], .0145], [.60, [.236, 1.690, .672], .0135], [.79, [.206, 1.640, .782], .0110]]) { const p0 = bp[round(a * n)], m = add(mix3(p0, b, .5), [.010, -.004, .014]), tp = curve([p0, m, b], hi ? 6 : 2); o.push(tube(hd, tp.map(q), tp.map((_, i, z) => lerp(r, .0026, i / (z.length - 1))), hi ? 6 : 3, bone, tip)) }
  } return o };
  return { name: 'deer', B, res: .0068, col, ears, ant, eye: { r: .0160, c: C(.010, .007, .005) }, tris: [5200, 1700, 520], imp: p => p[2] > .60 ? 7 : p[1] < .12 ? 3 : p[1] < .45 ? 2 : 1, ground: 1 };
}

/* a small animal: the same plan with its own thickness. k: lengths against the deer */
function small(name, o) {
  const S = WILD_SP[name], B = new Body(), f = S.f, h = S.h, T = 'spine', { r } = o;
  o.trunk(B, T);
  B.add(WBN.nk1, r.neck[0], S.nk[1], r.neck[1], r.neck[2], { k: r.k * 2, h: r.h * 2 }); B.add(WBN.nk2, S.nk[1], S.nk[2], r.neck[2], r.neck[3], { k: r.k * 1.5, h: r.h * 1.5 });
  o.head(B, WBN.head);
  const fr = r.fore, hr = r.hind;
  B.two(...legF(0), add(mix3(f[0], f[1], .3), [-fr[0] * .28, 0, 0]), add(f[1], [-fr[1] * .2, 0, 0]), fr[0], fr[1], { s: [.7, 1, 1], k: r.k * 1.6, h: r.h * 1.6 });
  B.two(...legF(1), f[1], f[2], fr[1], fr[2], { s: [.85, 1, 1], k: r.k * 1.4, h: r.h * 1.4 }); B.two(...legF(2), f[2], f[3], fr[2], fr[3], { k: r.k }); B.two(...legF(3), f[3], f[4], fr[3], fr[4], { k: r.k });
  B.two(...legH(0), h[0], h[1], hr[0], hr[1], { s: [.72, 1, 1], k: r.k * 1.6, h: r.h * 1.8 }); B.two(...legH(0), [h[0][0], h[0][1] - hr[0] * .2, h[0][2] - hr[0] * .55], [h[1][0], lerp(h[1][1], h[2][1], .12), lerp(h[1][2], h[2][2], .26)], hr[0] * .74, hr[1] * .7, { s: [.72, 1, 1], k: r.k * 1.8, h: r.h * 1.8 });
  B.two(...legH(1), h[1], h[2], hr[1] * .9, hr[2], { s: [.85, 1, 1], k: r.k * 1.3, h: r.h * 1.2 }); B.two(...legH(2), h[2], h[3], hr[2], hr[3], { k: r.k });
  for (const [J, i, t, R] of [[f, 4, legF(4), r.paw[0]], [h, 3, legH(3), r.paw[1]]]) { const a = J[i], b = J[i + 1]; B.two(...t, [a[0], max(a[1], R * .9), a[2]], [b[0], R * .72, b[2] - R * .7], R, R * .92, { s: [r.pw || 1, 1, 1], k: r.k }) ; if (o.toes) for (const s of [-1.5, -.5, .5, 1.5]) B.two(...t, [b[0] + s * R * .42, R * .5, b[2] - R * .9], [b[0] + s * R * .62, R * .32, b[2] + R * (abs(s) > 1 ? .55 : .95)], R * .36, R * .22, { k: r.k * .3 }) }
  r.tail.forEach((q, i) => B.add(WBN.tl1 + i, S.tl[i], S.tl[i + 1], q[0], q[1], { k: r.k * 1.5, h: r.h }));
  return { name, B, ...o };
}
const fox = () => small('fox', {
  r: { k: .015, h: .007, neck: [[0, .345, .165], .062, .050, .040], fore: [.043, .032, .0195, .0120, .0105], hind: [.066, .031, .0150, .0115], paw: [.0165, .0165], pw: .92, tail: [[.026, .046], [.050, .058], [.058, .030]] },
  trunk(B, T) { B.add(T, [0, .325, .11], [0, .335, -.05], .078, .075, { s: [.80, 1, 1], k: .03 }); B.add(T, [0, .335, -.05], [0, .345, -.20], .074, .064, { s: [.82, 1, 1], k: .03 }); B.add(T, [0, .30, .15], null, .055, .055, { k: .03 }) },
  head(B, t) { const o = { k: .010, h: .006 }; B.add(t, [0, .447, .285], [0, .440, .315], .037, .030, { s: [1.08, 1, 1], ...o }); B.add(t, [0, .427, .325], [0, .402, .405], .0215, .0100, { s: [.88, 1, 1], ...o }); B.two(t, t, [.026, .427, .285], [.016, .418, .325], .024, .014, o); B.add(WBN.jaw, [0, .407, .312], [0, .390, .395], .0135, .0062, { ...o, k: .006 }); B.add(t, [0, .399, .417], null, .0078, .0078, { k: .004 }); B.two(t, t, [.017, .453, .318], null, .0105, .0105, o) },
  col(p, n, t) {
    const W = C(.47, .44, .40), y = p[1], z = p[2], m = fbm(p, 20, 3), head = t == WBN.head || t == WBN.jaw; let c = mix3(C(.260, .094, .030), C(.335, .135, .047), m), fur = 1;
    c = mix3(c, C(.16, .075, .035), smooth(.6, 1, n[1]) * .5);
    if (t < WBN.fL && !head) c = mix3(c, W, smooth(-.35, -.8, n[1] - (z > .16 ? n[2] * .7 : 0)) * .9);
    if (head) { c = mix3(c, W, smooth(-.05, -.5, n[1] + (abs(p[0]) > .02 ? -.35 : 0) * smooth(.33, .30, z) + (z > .36 ? -.35 : 0))); c = mix3(c, C(.03, .02, .014), smooth(.010, .004, abs(hypot(abs(p[0]) - .017, y - .418) - .001)) * smooth(.33, .36, z) * smooth(.40, .38, z) * .5); const q = hypot(p[0], y - .400, z - .420), no = smooth(.0125, .009, q); c = mix3(c, C(.008, .007, .007), no); fur = 1 - no * .94 }
    if (t >= WBN.fL) c = mix3(c, C(.014, .011, .010), smooth(.20, .13, y));                                 // black stockings
    if (t >= WBN.tl1 && t <= WBN.tl3) { c = mix3(c, C(.10, .055, .034), m * .55); c = mix3(c, W, smooth(-.525, -.565, z)) }
    return [c.map(v => v * lerp(.88, 1.1, fbm(p, 70, 9))), fur];
  },
  ears(hi) { const S = WILD_SP.fox, c = { out: C(.05, .024, .014), in: C(.30, .24, .19), rim: C(.02, .015, .012), tip: C(.010, .008, .008) }; return [1, -1].map(s => ear(s > 0 ? WBN.earL : WBN.earR, [S.ear[0][0] * s * .9, .452, .288], [S.ear[1][0] * s, S.ear[1][1], S.ear[1][2]], [.35 * s, .1, 1], .031, .5, c, hi, { tip: .55, curl: .4, th: .7 })) },
  eye: { r: .0072, c: C(.05, .028, .006) }, res: .0042, tris: [2000, 640, 220], legs: [[330, 110, 40], [380, 130, 44]], imp: p => p[2] > .27 ? 6 : p[1] < .06 ? 2 : 1, ground: 1,
});
const rabbit = () => small('rabbit', {
  r: { k: .010, h: .005, neck: [[0, .125, .055], .038, .032, .026], fore: [.022, .0165, .0110, .0085, .0080], hind: [.046, .0245, .0125, .0105], paw: [.0092, .0110], tail: [[.013, .017], [.018, .018], [.016, .010]] },
  trunk(B, T) { B.add(T, [0, .112, .045], [0, .118, -.02], .045, .055, { s: [.86, 1, 1], k: .02 }); B.add(T, [0, .118, -.02], [0, .115, -.085], .060, .052, { s: [.88, 1, 1], k: .02 }) },
  head(B, t) { const o = { k: .007, h: .005 }; B.add(t, [0, .165, .112], [0, .160, .135], .0275, .0245, { s: [.90, 1, 1], ...o }); B.add(t, [0, .154, .143], [0, .146, .163], .0185, .0110, { s: [.88, 1, 1], ...o }); B.two(t, t, [.010, .147, .125], [.007, .143, .155], .0165, .0085, o); B.add(WBN.jaw, [0, .138, .128], [0, .134, .156], .0105, .0055, { ...o, k: .005 }) },
  col(p, n, t) { const W = C(.46, .43, .38), m = fbm(p, 60, 3), z = p[2]; let c = mix3(C(.105, .075, .050), C(.225, .168, .115), m), fur = 1; c = mix3(c, C(.05, .037, .027), smooth(.6, 1, n[1]) * .35);
    if (t < WBN.fL) c = mix3(c, W, smooth(-.4, -.9, n[1])); else c = mix3(c, W, smooth(.45, .9, -n[0] * Math.sign(p[0])) * smooth(.10, .05, p[1]) * .45 + smooth(.03, .012, p[1]) * .25); if (t >= WBN.tl1 && t <= WBN.tl3) c = mix3(W, c, smooth(.1, .6, n[1] * .6 + n[2] * .8)); if (!(t >= WBN.fL) && t != WBN.head) c = mix3(c, C(.235, .135, .072), smooth(.045, .075, z) * smooth(.115, .10, z) * smooth(.0, .6, n[1]) * .55);
    if (t == WBN.head) { const e = hypot(abs(p[0]) - .0205, p[1] - .168, z - .137); c = mix3(c, W, smooth(.014, .011, e) * .6); c = mix3(c, C(.02, .015, .01), smooth(.0088, .0075, e)); const no = smooth(.006, .004, hypot(p[0], p[1] - .148, z - .174)); c = mix3(c, C(.06, .03, .025), no); fur = 1 - no * .7 }
    return [c, fur] },
  ears(hi) { const S = WILD_SP.rabbit, c = { out: C(.12, .085, .058), in: C(.30, .20, .155), rim: C(.10, .072, .05), tip: C(.03, .022, .017) }; return [1, -1].map(s => ear(s > 0 ? WBN.earL : WBN.earR, [S.ear[0][0] * s, .180, .110], [S.ear[1][0] * s, S.ear[1][1], S.ear[1][2]], [.55 * s, .2, 1], .0135, .7, c, hi, { tip: .85, curl: .5, th: .5 })) },
  eye: { r: .0068, c: C(.012, .007, .004) }, res: .0026, tris: [1300, 420, 150], legs: [[230, 80, 30], [280, 96, 34]], imp: p => p[2] > .10 ? 3 : 1, ground: 1,
});
const coon = () => small('coon', {
  r: { k: .014, h: .007, neck: [[0, .205, .12], .066, .058, .048], fore: [.040, .031, .0215, .0155, .0135], hind: [.074, .037, .0190, .0150], paw: [.0135, .0150], tail: [[.034, .040], [.041, .040], [.040, .022]] },
  toes: 1,
  trunk(B, T) { B.add(T, [0, .205, .09], [0, .215, -.05], .078, .092, { s: [.92, 1, 1], k: .04 }); B.add(T, [0, .215, -.05], [0, .205, -.15], .096, .080, { s: [.94, 1, 1], k: .04 }) },
  head(B, t) { const o = { k: .010, h: .006 }; B.add(t, [0, .224, .222], [0, .213, .255], .044, .036, { s: [1.12, 1, 1], ...o }); B.add(t, [0, .200, .268], [0, .176, .318], .0225, .0110, { ...o }); B.two(t, t, [.028, .208, .225], [.016, .194, .262], .029, .016, o); B.add(WBN.jaw, [0, .182, .252], [0, .165, .308], .0145, .0066, { ...o, k: .006 }); B.add(t, [0, .173, .328], null, .0088, .0088, { k: .004 }); B.two(t, t, [.018, .224, .266], null, .0115, .0115, o) },
  col(p, n, t) { const W = C(.42, .39, .34), m = fbm(p, 34, 3), y = p[1], z = p[2], x = abs(p[0]); let c = mix3(C(.060, .050, .042), C(.150, .128, .105), m), fur = 1; c = mix3(c, C(.035, .030, .027), smooth(.5, 1, n[1]) * .5);
    if (t >= WBN.fL) c = mix3(c, C(.045, .037, .031), smooth(.09, .05, y)); 
    if (t >= WBN.tl1 && t <= WBN.tl3) { const S = WILD_SP.coon.tl; let l = 0, best = 9, bl = 0; for (let i = 0; i < 3; i++) { const d = sub(S[i + 1], S[i]), L_ = len(d), u = clamp(dot(sub(p, S[i]), d) / L_ / L_), e = len(sub(p, add(S[i], mul(d, u)))); if (e < best) { best = e; bl = l + u * L_ } l += L_ } const g = bl / l * 5.6; c = mix3(C(.175, .145, .110), C(.018, .015, .013), smooth(.42, .56, g - Math.floor(g)) * smooth(1, .9, g - Math.floor(g))); if (bl / l > .93) c = C(.018, .015, .013) }
    if (t == WBN.head || t == WBN.jaw) {                                                                        // the mask: dark over the eyes, pale brow and muzzle, a dark line down the nose
      const v = (y - .222) + (z - .27) * .55; c = mix3(C(.12, .10, .083), W, smooth(.004, .014, v) * smooth(.036, .022, v) * smooth(.010, .020, x) * smooth(.22, .245, z));
      c = mix3(c, C(.012, .010, .009), smooth(-.026, -.016, v) * smooth(.010, .002, v) * smooth(.012, .022, x) * smooth(.225, .25, z));
      c = mix3(c, W, smooth(-.018, -.03, v) * smooth(.23, .26, z) + smooth(.285, .30, z) * smooth(.004, .009, x) * .9); c = mix3(c, C(.02, .017, .015), smooth(.008, .003, x) * smooth(.26, .28, z) * smooth(0, .4, n[1]));
      const no = smooth(.013, .0095, hypot(p[0], y - .174, z - .331)); c = mix3(c, C(.007, .006, .006), no); fur = 1 - no * .94 }
    return [c, fur] },
  ears(hi) { const S = WILD_SP.coon, c = { out: C(.05, .042, .036), in: C(.16, .13, .11), rim: C(.42, .39, .34) }; return [1, -1].map(s => ear(s > 0 ? WBN.earL : WBN.earR, [S.ear[0][0] * s * .95, .245, .232], [S.ear[1][0] * s, S.ear[1][1], S.ear[1][2]], [.4 * s, .1, 1], .024, .5, c, hi, { tip: .95, curl: .3, th: .8 })) },
  eye: { r: .0076, c: C(.008, .006, .004) }, res: .0040, tris: [1900, 580, 210], legs: [[330, 110, 40], [380, 130, 44]], imp: p => p[2] > .21 ? 5 : p[1] < .03 ? 2 : 1, ground: 1,
});

/* the owl on its perch (a barred owl, half a metre): only two bones, the body and the head that turns on it (34d) */
WILD_SP.owl = { nk: [[0, .32, 0]], eye: [.037, .427, .073], s: [[0, 0, 0], [0, .1, 0], [0, .2, 0], [0, .3, 0]] };
const owl = () => {
  const B = new Body(), hd = WBN.head;
  B.add(0, [0, .235, .008], [0, .125, .014], .106, .086, { k: .05, h: .014 }); B.add(0, [0, .30, .004], null, .092, .092, { k: .05, h: .014 });
  B.two(0, 0, [.078, .285, -.012], [.058, .085, -.050], .046, .020, { s: [.62, 1, 1.15], k: .012, h: .02 });         // the folded wings
  B.add(0, [0, .13, -.045], [0, -.075, -.075], .034, .024, { s: [1.35, 1, .55], k: .03, h: .02 });                   // the tail below the branch
  B.two(0, 0, [.034, .085, .028], [.034, .018, .034], .030, .014, { k: .015 }); for (const s of [-.012, .004, .020]) B.two(0, 0, [.034 + s * .7, .010, .036], [.034 + s, .002, .062], .0085, .005, { k: .006 });
  B.add(hd, [0, .420, .006], [0, .408, .012], .093, .088, { s: [1.10, 1, 1], k: .045, h: .012 }); B.two(hd, hd, [.040, .428, .048], null, .050, .050, { k: .018, h: .012 });
  B.two(hd, hd, [.037, .427, .108], null, .019, .019, { sub: 1, k: .030 });                                          // the hollows the eyes sit in
  B.add(hd, [0, .416, .090], [0, .396, .104], .0105, .0045, { s: [.8, 1, 1], k: .008 });
  const pale = C(.40, .34, .26), br = C(.105, .072, .045), dk = C(.042, .028, .018), bar = (v, w) => smooth(.5 - w, .5 + w, .5 + .5 * sin(v));
  return { name: 'owl', B, res: .0045, tris: [3600, 1100, 360], imp: p => p[1] > .34 && p[2] > .02 ? 7 : 1.5, ears: () => [], eye: { r: .0195, c: C(.008, .006, .005) }, eyeAx: [.22, .02, 1],
    col(p, n, t) {
      const x = p[0], y = p[1], z = p[2], m = fbm(p, 40, 2), w = (fbm(p, 26, 7) - .5) * 5; let f = 1, c = mix3(br, dk, bar(y * 170 + w * 1.6, .35)); c = mix3(c, pale, smooth(.60, .72, fbm(p, 60, 4)) * .55);
      if (t == hd) {
        c = mix3(c, pale, .30 * bar(y * 230 + w, .3)); const ax = abs(x), e = hypot(ax - .040, (y - .424) * .94), face = smooth(.052, .062, z + .25 * ax) * smooth(.070, .064, e + smooth(0, .02, .012 - ax) * .012);
        const ring = bar(e * 760, .4); c = mix3(c, mix3(mix3(pale, C(.17, .125, .085), ring * .75), C(.06, .042, .03), smooth(.024, .018, e)), face); c = mix3(c, dk, smooth(.057, .063, e) * smooth(.074, .068, e) * smooth(.03, .045, z) * .9);
        c = mix3(c, C(.50, .45, .36), smooth(.013, .006, abs(ax - .010 - max(0, y - .424) * .16)) * smooth(.375, .40, y) * smooth(.485, .46, y) * smooth(.07, .08, z) * .8);
        if (z > .088 && ax < .012 && y < .428 && y > .388) { c = C(.44, .32, .07); f = .3 }
      } else if (y < .055 && z > .02) c = y < .016 ? C(.20, .16, .09) : pale;
      else if (n[2] > .1 && z > .02 && abs(x) < .085) {                                                             // barred across the throat, streaked down the breast
        const up = smooth(.29, .32, y), st = bar(x * 300 + w * 1.3 + sin(y * 60) * .8, .3) * smooth(.35, .55, m); c = mix3(mix3(pale, br, st * .9), mix3(pale, br, bar(y * 330 + w * .6, .35)), up); c = mix3(c, br, smooth(.066, .085, abs(x)));
      } else if (abs(x) > .05) c = mix3(c, pale, smooth(.7, .95, .5 + .5 * sin(y * 120 + w)) * .35);
      return [c.map(v => v * lerp(.85, 1.12, m)), f];
    } };
};

/* ================= meshing ================= */
const wrap = A => { const pr = A.B.p; return { d: p => L.sdAll(pr, p[0], p[1], p[2]), g: (p, e = .0015) => norm([0, 1, 2].map(k => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return L.sdAll(pr, ...a) - L.sdAll(pr, ...b) })) } };
/* edge collapses in order of quadric error (Garland-Heckbert), positions kept on the field */
function reduce(V, T, F, imp, targets) {
  const n = V.length, Q = new Float64Array(n * 10), VT = Array.from({ length: n }, () => new Set()), alive = new Uint8Array(T.length / 3).fill(1), out = [], ver = new Int32Array(n), gone = new Uint8Array(n);
  const im = V.map(imp);
  for (let t = 0; t < T.length / 3; t++) { const [a, b, c] = [0, 1, 2].map(k => T[t * 3 + k]), N = cross(sub(V[b], V[a]), sub(V[c], V[a])), l = len(N) || 1e-12, m = mul(N, 1 / l), d = -dot(m, V[a]), q = [m[0] * m[0], m[0] * m[1], m[0] * m[2], m[0] * d, m[1] * m[1], m[1] * m[2], m[1] * d, m[2] * m[2], m[2] * d, d * d]; for (const v of [a, b, c]) { VT[v].add(t); for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] * l * im[v] } }
  const heap = [], up = i => { while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }, push = e => { heap.push(e); up(heap.length - 1) },
    pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c } } return r };
  const err = (a, b, p) => { let s = 0; for (const v of [a, b]) { const q = v * 10, [x, y, z] = p; s += Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9] } return s };
  const edge = (a, b) => { const m = mix3(V[a], V[b], .5), l = len(sub(V[a], V[b])); let best = m, e = err(a, b, m); for (const p of [V[a], V[b]]) { const q = err(a, b, p); if (q < e) { e = q; best = p } } push([e + l * l * l * l * 2e-3 * max(im[a], im[b]), a, b, best, ver[a], ver[b]]) };
  const nb = v => { const s = new Set(); for (const t of VT[v]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] != v) s.add(T[t * 3 + k]); return s };
  for (let v = 0; v < n; v++) for (const w of nb(v)) if (v < w) edge(v, w);
  let left = T.length / 3; const list = [...targets];
  const snap = () => { const id = new Int32Array(n).fill(-1), P = [], I = []; for (let t = 0; t < alive.length; t++) if (alive[t]) for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (id[v] < 0) { id[v] = P.length; P.push([...V[v]]) } I.push(id[v]) } return [P, I] };
  while (heap.length && list.length) {
    const [, a, b, p, va, vb] = pop(); if (gone[a] || gone[b] || ver[a] != va || ver[b] != vb) continue;
    const A = nb(a); let sh = 0; for (const v of nb(b)) if (A.has(v)) sh++; if (sh != 2) continue;
    let bad = false; for (const [v, w] of [[a, b], [b, a]]) for (const t of VT[v]) { const q = [0, 1, 2].map(k => T[t * 3 + k]); if (q.includes(w)) continue; const o = q.map(i => V[i]), m = q.map(i => i == v ? p : V[i]), n0 = cross(sub(o[1], o[0]), sub(o[2], o[0])), n1 = cross(sub(m[1], m[0]), sub(m[2], m[0])); if (dot(n0, n1) < .2 * len(n0) * len(n1)) { bad = true; break } } if (bad) continue;
    V[a] = p; gone[b] = 1; ver[a]++; for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k]; im[a] = max(im[a], im[b]);
    for (const t of [...VT[b]]) { const q = [0, 1, 2].map(k => T[t * 3 + k]); if (q.includes(a)) { alive[t] = 0; left--; for (const v of q) VT[v].delete(t) } else { for (let k = 0; k < 3; k++) if (T[t * 3 + k] == b) T[t * 3 + k] = a; VT[a].add(t) } }
    for (const w of nb(a)) edge(a, w);
    if (left <= list[0]) { out.push(snap()); list.shift() }
  }
  return out;
}
/* The small animals' legs are skins of their own, closed and reaching into the body, like the leg of a real coat of loose fur:
   nothing of a leg hangs on the belly or on the other leg, so nothing tears however far it swings. They are shaped in the
   half-folded pose (bind, 34b) from the parts laid along the standing one, one side meshed and the other mirrored. */
const isLeg = t => typeof t == 'number' && t >= WBN.fL, isLeft = t => t < WBN.fR || t >= WBN.hL && t < WBN.hR, other = b => b >= WBN.hL ? b + 4 : b + 5;
function legs(A) {
  const T = L.wildKind(A.name).bindT, go = (t, p) => add(T[t].q, L.m3v(T[t].R, sub(p, T[t].p)));
  return [t => t < WBN.fR, t => t >= WBN.hL].map(is => {
    const own = A.B.p.filter(q => isLeg(q.t) && isLeft(q.t) && is(q.t)), pr = own.map(q => ({ ...q, a: go(q.t, q.a), b: go(q.t, q.b) }));
    return { ...A, B: { p: pr }, body: A.B.p.filter(q => !isLeg(q.t)), T, back: (t, p) => add(T[t].p, L.m3v(L.m3t(T[t].R), sub(p, T[t].q))), ground: 0 };
  });
}
const mirrored = m => ({ V: m.V.map(v => ({ ...v, p: mir(v.p), n: mir(v.n), b: v.b.map(([b, w]) => [other(b), w]) })), I: m.I.flatMap((_, i) => i % 3 ? [] : [m.I[i], m.I[i + 2], m.I[i + 1]]) });
/* what each vertex of a body gets: the exact surface, its normal, bones, colour, and how much sky it sees */
function dress(A, [P, I]) {
  const F = wrap(A), S = WILD_SP[A.name], pr = A.B.p.filter(q => !q.sub), zs = S.s.map(q => q[2]);
  const V = P.map(p => {
    for (let k = 0; k < 4; k++) { const d = F.d(p), g = F.g(p); p = add(p, mul(g, -d * .9)) }
    if (A.ground) p[1] = max(p[1], .0005);
    const n = F.g(p), w = new Map(); let bt = 0, bw = -1; const top = Math.min(...pr.map(q => d1(q, p) / q.h));
    for (const q of pr) {
      const e = exp(-(d1(q, p) / q.h - top)); if (e < .01) continue;
      const put = (b, v) => { w.set(b, (w.get(b) || 0) + v); if (w.get(b) > bw) { bw = w.get(b); bt = b } };
      if (q.t == 'spine') { const L1 = (zs[1] - zs[0]), a = smooth(zs[1] + L1 * .35, zs[1] - L1 * .45, p[2]), c = smooth(zs[2] - (zs[2] - zs[1]) * .55, zs[2] + (zs[3] - zs[2]) * .25, p[2]); put(0, e * a); put(2, e * c); put(1, e * max(0, 1 - a - c)) } else put(q.t, e);
    }
    let b = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4); const s = b.reduce((x, y) => x + y[1], 0); b = b.map(([i, v]) => [i, v / s]);
    if (A.back) {
      /* a leg: its colour is that of the same spot on the standing animal; where it comes out of the body it takes the body's
         own curve, so no crease shows */
      const P0 = [0, 0, 0], N0 = [0, 0, 0]; for (const [i, v] of b) { const q = A.back(i, p), m = L.m3v(L.m3t(A.T[i].R), n); for (let k = 0; k < 3; k++) { P0[k] += q[k] * v; N0[k] += m[k] * v } }
      const nr = norm(N0), D = L.sdAll(A.body, ...P0), bg = [0, 1, 2].map(k => { const a = [...P0], c = [...P0]; a[k] += .002; c[k] -= .002; return L.sdAll(A.body, ...a) - L.sdAll(A.body, ...c) }), t = smooth(.075, -.02, D / A.k) * .9;
      const nn = norm(L.m3v(A.T[b[0][0]].R, norm(mix3(nr, norm(bg), t)))), [c, f] = A.col(P0, nr, bt);
      return { p, n: nn, c, f, b, ao: lerp(1, .8, smooth(.45, .1, P0[1] / A.k)) };
    }
    let oc = 0; for (const h of [.02, .05, .10]) oc += max(0, h * A.k - F.d(add(p, mul(n, h * A.k)))) / (h * A.k) * .45;
    const [c, f] = A.col(p, n, bt); return { p, n, c, f, b, ao: A.name == 'deer' && bt >= WBN.tl1 && bt <= WBN.tl3 ? 1 : clamp(1 - oc, .4) };
  });
  return { V, I };
}
function eyes(A, hi) {
  const S = WILD_SP[A.name], V = [], I = [], M = hi ? 6 : 3, N = hi ? 10 : 6;
  for (const s of [1, -1]) { const c = [S.eye[0] * s, S.eye[1], S.eye[2]], b0 = V.length, ax = norm(A.eyeAx ? [s * A.eyeAx[0], A.eyeAx[1], A.eyeAx[2]] : [s, .12, .42]); const Bq = L.basis(ax, [0, 1, 0]);
    for (let i = 0; i <= M; i++) for (let j = 0; j < N; j++) { const a = i / M * 1.75, t = j / N * 2 * PI, n = L.m3v(Bq, [sin(a) * cos(t), cos(a), sin(a) * sin(t)]); V.push({ p: add(c, mul(n, A.eye.r)), n, c: a < .75 && A.name == 'fox' ? C(.09, .05, .012) : A.eye.c, f: 0, ao: 1, b: [[WBN.head, 1]] }) }
    for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = b0 + i * N + j, b = b0 + i * N + (j + 1) % N; I.push(a, b, a + N, b, b + N, a + N) } }
  return { V, I };
}
const join = l => { const V = [], I = []; for (const m of l) { const b = V.length; V.push(...m.V); I.push(...m.I.map(i => i + b)) } return { V, I } };
/* triangles that face against their normals are turned round */
const turn = m => { for (let i = 0; i < m.I.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => m.V[m.I[i + k]]), N = cross(sub(b.p, a.p), sub(c.p, a.p)); if (dot(N, add(a.n, add(b.n, c.n))) < 0) [m.I[i + 1], m.I[i + 2]] = [m.I[i + 2], m.I[i + 1]] } return m };

const only = process.argv[2] && process.argv[2].split(','), parts = [], head = {};
for (const A of [deer(), fox(), rabbit(), coon(), owl()]) {
  if (only && !only.includes(A.name)) continue;
  const t0 = Date.now(); A.k = WILD_SP[A.name].nk[0][1] / .8;
  const LG = A.legs ? legs(A) : [], trunk = A.legs ? { ...A, B: { p: A.B.p.filter(q => !isLeg(q.t)) } } : A;
  const mesh = (B, res, tris, imp) => { const [V, T] = nets(B.p.map(q => ({ ...q })), res); return [reduce(V.map(v => [...v]), T, null, imp, tris), T.length / 3] };
  const [lods, n0] = mesh(trunk.B, A.res, A.tris, A.imp), lm = LG.map((g, j) => mesh(g.B, A.res * .72, A.legs[j], p => p[1] < g.T[(j ? WBN.hL + 3 : WBN.fL + 4)].q[1] ? 2.5 : 1)[0]);
  head[A.name] = { lod: lods.map((m, i) => { const l = LG.map((g, j) => turn(dress(g, lm[j][i]))), q = turn(join([dress(trunk, m), ...l, ...l.map(mirrored), ...A.ears(i < 1), eyes(A, i < 1)])); parts.push(q); return parts.length - 1 }) };
  if (A.ant) head[A.name].ant = [1, 0].map(h => { parts.push(turn(join(A.ant(h)))); return parts.length - 1 });
  console.log(A.name, 'from', n0, 'triangles to', lods.map(m => m[1].length / 3).join(' '), (Date.now() - t0) / 1000 + ' s');
}
let off = 0; const bufs = [], tab = [];
for (const m of parts) {
  const b = Buffer.alloc(m.V.length * 28), q = Buffer.alloc((m.I.length * 2 + 3) & ~3);
  m.V.forEach((v, i) => { const o = i * 28; v.p.forEach((x, k) => b.writeFloatLE(x, o + k * 4)); v.n.forEach((x, k) => b.writeInt8(round(clamp(x, -1, 1) * 127), o + 12 + k)); b.writeInt8(round(v.ao * 127), o + 15); v.c.forEach((x, k) => b.writeUInt8(round(sqrt(clamp(x)) * 255), o + 16 + k)); b.writeUInt8(round(v.f * 255), o + 19);
    let s = 255; const W = v.b.map((e, k) => round(e[1] * 255)); W[0] += 255 - W.reduce((x, y) => x + y, 0); v.b.forEach((e, k) => { b.writeUInt8(e[0], o + 20 + k); b.writeUInt8(W[k], o + 24 + k) }) });
  m.I.forEach((x, i) => q.writeUInt16LE(x, i * 2)); tab.push([off, m.V.length, off + b.length, m.I.length]); off += b.length + q.length; bufs.push(b, q);
}
let js = JSON.stringify({ parts: tab, kinds: head }); while ((js.length + 4) % 4) js += ' ';
const h4 = Buffer.alloc(4); h4.writeUInt32LE(js.length); const outF = new URL('../../assets/models/' + (only ? 'wild-part.bin' : 'wild.bin'), import.meta.url);
fs.writeFileSync(process.env.OUT || outF, Buffer.concat([h4, Buffer.from(js), ...bufs])); console.log('wrote', (off / 1024).toFixed(0) + ' KB');
