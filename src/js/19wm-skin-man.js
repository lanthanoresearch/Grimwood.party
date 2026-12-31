/* ===== The Skinwalker as a person, and how one body becomes the other (docs/work/skinwalker-body.md; owner message 375) =====
   No clothes, no likeness and nothing of a naked body: a dead, dried figure of a person's size and outline, the same
   sunken grey-brown hide all over as its true form has, smooth and without sex, bound together by folds of hide that
   dried on it. Its face is hardly there: two hollows, a seam. The same figure every time.
   Parts at a person's own size on the people's joints (HJ, HFING), made into meshes as the true form is (19w).
   The change is one mesh only: every point of the true form knows the place on this figure it is drawn to (skinInto), and
   goes there with its bone (11g). When all of them are there, this figure's own finer mesh takes over in the same place. */

/* what lies on a hand has bones of its own past the 18: a graphics card with few places for them gets the hand's */
function skinManParts() {
  const J = HJ, p = [], P = (a, b, ra, rb, bone, mat, k, o = {}) => p.push({a, b, ra, rb, bone, mat, k, ...o}), f = v => [-v[0], v[1], v[2]], rnd = rng32(1871);
  const MB = b => b >= 5 && b < 8 || b >= 11 && b < 14 ? b + 3 : b >= 18 && b < 33 ? b + 15 : b, M = (a, b, ra, rb, bone, mat, k, o) => { P(a, b, ra, rb, bone, mat, k, o); P(f(a), f(b), ra, rb, MB(bone), mat, k, o) };
  const at = (a, b, t, o = [0, 0, 0]) => add(mix3(J[a], J[b], t), o);
  /* ---- the trunk: one plain, sunken trough of hide from the shoulders to the hips ---- */
  P([0, 1.40, -.012], [0, 1.27, -.022], .102, .100, 2, 0, .09, {s: [1.26, 1, .84]});
  P([0, 1.25, -.022], [0, 1.12, -.020], .096, .078, 1, 0, .1, {s: [1.22, 1, .80]});
  P([0, 1.09, -.018], [0, .955, -.006], .076, .084, 0, 0, .1, {s: [1.22, 1, .84]});
  /* the hide has grown shut between the thighs: one plain sheet from hip to hip and down to a torn edge */
  for (let i = 0; i < 6; i++) { const y = .935 - i * .038, x = .055 + i * .006, z = .004 + .003 * i, r = .056 - .0070 * i, m = [.012, y + i * .009, z]; P([-x, y - .003 * i, z], m, r, r, 0, 0, .022); P(m, [x, y + .002 * i, z], r, r, 0, 0, .022) }
  M([.02, 1.452, -.006], add(J.shL, [-.012, -.004, 0]), .046, .038, 2, 0, .06); M([.05, 1.39, -.035], [.19, 1.40, .0], .060, .044, 2, 0, .07);
  P([0, 1.40, -.05], [0, 1.50, -.012], .062, .044, 2, 0, .07);
  /* the backbone stands up under it, one knob out of line */
  for (let i = 0; i < 13; i++) { const y = 1.03 + i * .036, z = -.108 + .020 * abs(i - 8) / 8 - (i > 8 ? -.012 * (i - 8) : 0); P([i == 6 ? .012 : 0, y, z + .016], [i == 6 ? .015 : 0, y - .006, z + .006], .013, .010, y < 1.1 ? 0 : y < 1.2 ? 1 : 2, 0, .022) }
  /* bands of dried hide, wound round it aslant as it shrank */
  const sf = (y, t) => { const d = [sin(t), 0, cos(t)]; let r = .30; for (let i = 0; i < 40; i++) { const e = sdAll(p, d[0] * r, y, d[2] * r - .015); if (e < .001) break; r -= e * .8 } return [d[0] * r, y, d[2] * r - .015] };
  const bands = []; for (let q = 0; q < 15; q++) { let y = lerp(.90, 1.38, (q + .5 * rnd()) / 15), t = rnd() * TAU, s = (rnd() < .5 ? -1 : 1) * (.30 + .12 * rnd()), v = (rnd() - .35) * .034; const n = 6 + floor(rnd() * 5); let a = null;
    for (let k = 0; k <= n; k++) { const e = madd(sf(y, t), [sin(t), 0, cos(t)], -.004), r = (.0085 * sin((k + .6) / (n + 1.2) * PI) + .0015) * max(smooth(.97, 1.06, y), smooth(.05, .10, abs(e[0]))); if (a) bands.push([a, e, a.r, r, y < 1.09 ? 0 : y < 1.2 ? 1 : 2]); a = e; a.r = r; t += s; y = clamp(y + v + (rnd() - .5) * .012, .84, 1.42) } }
  for (const [a, b, r0, r1, bn] of bands) P(a, b, r0, r1, bn, 0, .016);
  /* ---- the neck: cords and nothing between them ---- */
  /* (its lower half goes with the neck's joint and the upper with the head: close by it is too long) */
  const cord = (a, b, r0, r1, k, o = {}, F = M) => { const m = mix3(a, b, .5), q = (r0 + r1) / 2; F(a, m, r0, q, 3, 0, k, o); F(m, b, q, r1, 4, 0, k, o) };
  cord([0, 1.475, -.012], [0, 1.60, .030], .043, .036, .04, {}, P);
  cord([.030, 1.445, .008], [.042, 1.605, .040], .0105, .0085, .016, {tg: 1}); cord([.011, 1.440, .016], [.018, 1.580, .066], .0085, .007, .014, {tg: 1}); cord([.030, 1.455, -.038], [.036, 1.61, -.002], .012, .009, .018, {tg: 1});
  /* (their feet reach well down into the chest: the head draws the neck up and out, and its cut ends must never show) */
  P([0, 1.475, -.012], [0, 1.395, -.014], .043, .040, 3, 0, .03);
  for (const [q, e, r] of [[[.030, 1.445, .008], [.022, 1.385, -.006], .0105], [[.011, 1.440, .016], [.008, 1.380, -.004], .0085], [[.030, 1.455, -.038], [.024, 1.395, -.030], .012]]) M(q, e, r, r, 3, 0, .014, {tg: 1});
  /* ---- the arms ---- */
  M(add(J.shL, [-.008, -.004, 0]), at('shL', 'elL', .35), .040, .033, 5, 0, .05); M(at('shL', 'elL', .30), J.elL, .034, .025, 5, 0, .04);
  M(J.elL, J.elL, .032, .032, 6, 0, .02); M(add(J.elL, [.004, -.004, -.02]), add(J.elL, [.004, -.004, -.02]), .017, .017, 6, 0, .018);
  M(J.elL, at('elL', 'wrL', .38), .027, .031, 6, 0, .03); M(at('elL', 'wrL', .34), J.wrL, .030, .019, 6, 0, .03);
  M(at('elL', 'wrL', .2, [.016, .004, 0]), at('elL', 'wrL', .95, [.012, .002, 0]), .010, .008, 6, 0, .016, {tg: 1}); M(at('elL', 'wrL', .25, [-.014, .010, 0]), at('elL', 'wrL', .95, [-.010, .006, 0]), .010, .007, 6, 0, .016, {tg: 1});
  M(J.wrL, J.wrL, .0235, .0235, 7, 0, .02);
  /* ---- the legs ---- */
  M(add(J.hiL, [-.034, -.01, 0]), at('hiL', 'knL', .55, [-.006, 0, 0]), .066, .049, 11, 0, .045); M(at('hiL', 'knL', .5, [-.006, 0, 0]), J.knL, .050, .036, 11, 0, .05);
  M(add(J.knL, [0, .004, .016]), add(J.knL, [0, -.012, .014]), .031, .027, 12, 0, .04);
  M(J.knL, at('knL', 'anL', .32, [0, 0, -.014]), .034, .036, 12, 0, .05); M(at('knL', 'anL', .3, [0, 0, -.012]), J.anL, .036, .023, 12, 0, .05);
  M(at('knL', 'anL', .06, [0, 0, .022]), at('knL', 'anL', .9, [0, 0, .010]), .014, .012, 12, 0, .03);                         // the shin's edge
  M(J.anL, J.anL, .033, .033, 13, 0, .03); M(add(J.anL, [0, -.045, -.030]), add(J.anL, [0, -.052, -.036]), .032, .030, 13, 0, .03);
  { const d = norm([J.baL[0] - J.anL[0], 0, J.baL[2] - J.anL[2]]), s = [d[2], 0, -d[0]], q = (u, x, y) => { const o = madd(madd([J.anL[0], 0, J.anL[2]], d, u), s, x); o[1] = y; return o };
    M(q(-.005, 0, .062), q(.125, 0, .032), .036, .028, 13, 0, .04, {s: [1, 1, 1]});
    for (let i = 0; i < 5; i++) { const x = -.030 + i * .016, L = [.196, .190, .182, .172, .158][i]; M(q(.11, x * .85, .028), q(L, x * 1.12, .014), .0145, .0095, 13, 0, .014); M(q(L - .004, x * 1.12, .016), q(L + .012, x * 1.14, .011), .0065, .0030, 13, 11, .004, {tg: 6}) } }
  /* ---- the hands: palms like leather gloves left in the rain, the fingers a joint too long, nails like horn ---- */
  const F = HFING.L;
  for (let i = 1; i < 5; i++) M(J.wrL, F[i].j[0], .0155, .0122, 7, 0, .016);
  M(J.wrL, F[0].j[0], .015, .013, 7, 0, .016); M(F[0].j[0], F[2].j[0], .011, .010, 7, 0, .016);
  F.forEach((g, i) => { const b = 18 + i * 3, e = madd(g.tip, norm(sub(g.tip, g.j[2])), .014), L = [...g.j, e], r = i ? i == 4 ? .82 : 1 : 1.12;
    for (let k = 0; k < 3; k++) { M(L[k], L[k + 1], [.0086, .0074, .0064][k] * r, [.0070, .0060, .0046][k] * r, b + k, 0, .006); M(L[k], L[k], [.0108, .0098, .0084][k] * r, [.0108, .0098, .0084][k] * r, b + k, 0, .006) }
    { const d = norm(sub(e, g.j[2])); M(madd(e, d, -.006), madd(e, d, .017), .0044 * r, .0011, b + 2, 11, .003, {tg: 6}) } });
  /* ---- the head: a skull that hide has shrunk onto; no hair, no ears, no nose, lips long gone into one crooked seam ---- */
  P([0, 1.702, .012], [0, 1.708, .062], .076, .070, 4, 0, .04, {s: [.97, 1.04, 1]}); P([0, 1.66, .0], [0, 1.62, .012], .052, .040, 4, 0, .05);
  M([.010, 1.692, .131], [.052, 1.690, .104], .0105, .0110, 4, 0, .022); M([.047, 1.646, .113], [.068, 1.655, .058], .0105, .0095, 4, 0, .024);
  P([0, 1.650, .085], [0, 1.612, .101], .041, .032, 4, 0, .035, {s: [1.02, 1, 1]}); P([0, 1.676, .134], [0, 1.648, .139], .0070, .0085, 4, 0, .016);
  M([.0600, 1.660, .028], [.050, 1.590, .056], .0125, .0125, 17, 0, .026); M([.050, 1.590, .056], [.017, 1.561, .106], .0125, .0145, 17, 0, .026); P([0, 1.5605, .108], [0, 1.5605, .110], .0150, .0150, 17, 0, .026); P([0, 1.592, .040], [0, 1.585, .096], .036, .028, 17, 0, .03);
  M([.066, 1.622, .092], [.060, 1.600, .072], .020, .016, 4, 0, .03, {sub: 1}); M([.074, 1.700, .095], [.076, 1.690, .070], .014, .012, 4, 0, .03, {sub: 1});
  /* where eyes were it has sunk in; there was a mouth: a groove is left of it (its seam is the shader's) */
  M([.0325, 1.6655, .146], [.0300, 1.6655, .110], .0165, .0110, 4, 0, .018, {sub: 1});
  { const m = [[-.044, 1.5935, .113], [-.026, 1.5975, .131], [-.004, 1.6010, .140], [.016, 1.5995, .137], [.034, 1.5970, .124], [.046, 1.5925, .108]]; for (let i = 0; i < 5; i++) P(m[i], m[i + 1], .0058, .0058, 4, 0, .010, {sub: 1}) }
  return p;
}
const skinManHead = q => q.bone == 4 || q.bone == 17 || q.bone == 3, skinManHand = q => q.bone == 7 || q.bone == 10 || q.bone >= 18;
const skinManLump = (x, y, z) => { if (y > 1.55) { const e = smooth(.018, .030, hypot(abs(x) - .031, y - 1.6665, (z - .13) * .6)) * smooth(.006, .016, abs(y - 1.6)); return e * ((monN3(x * 40, y * 40, z * 40) - .5) * .0055 + (monN3(x * 95 + 3, y * 95, z * 95) - .5) * .002) }
  const w = monN3(x * 10 + 3, y * 8, z * 10), r = abs(monN3(x * 21 + w * 2, y * 9, z * 21 + 9) - .5), h = abs(x) > .50 ? .25 : 1; return h * ((w - .5) * .011 + (.09 - min(.09, r)) * .085 + (monN3(x * 52 + 5, y * 52, z * 52) - .5) * .004) };

/* its meshes. SKN.man: all of it in one, coarse; SKN.manF: {body, head, hand}, for near by. Its field stays for skinInto */
let SKNG = null;
async function skinManMake() {
  const on = q => ({...q, bone: CHNB >= BN || q.bone < 18 ? q.bone : q.bone < 33 ? 7 : 10, fur: 0}), all = skinManParts().map(on), pr = all, low = Q === QUAL.low;
  const c = await monMesh(pr, low ? .0155 : .0120, .1, false, skinManLump); SKNG = {G: c.G, grad: c.grad, hand: [pr.filter(q => skinManHand(q) && q.a[0] > 0), pr.filter(q => skinManHand(q) && q.a[0] < 0)]};
  c.G = c.grad = null; SKN.man = c; return {pr, low};
}
async function skinManFine({pr, low}) {
  const wr = q => (q.bone == 6 || q.bone == 9) && dist(q.b, q.a[0] > 0 ? HJ.wrL : HJ.wrR) < .001, hd = low ? .0085 : Q === QUAL.med ? .0052 : .0040, hn = low ? .0062 : Q === QUAL.med ? .0044 : .0037, o = {};
  o.body = await monMesh(pr.filter(q => !skinManHand(q) && q.bone != 4 && q.bone != 17), low ? .0130 : Q === QUAL.med ? .0082 : .0068, .03, false, skinManLump);
  o.head = await monMesh(pr.filter(skinManHead), hd, .03, false, skinManLump);
  o.hand = []; for (const s of [1, -1]) o.hand.push(await monMesh(pr.filter(q => (skinManHand(q) || wr(q)) && q.a[0] * s > 0), hn, .02));
  for (const m of [o.body, o.head, ...o.hand]) if (m) m.G = m.grad = null; SKN.manF = o;
}

/* ---------- from the one to the other ----------
   bone b of the true form, at rest, laid over the person at rest: [turn and size (3x3), where to, the person's bone's axis] */
let SKR = null;
function skinRests() {
  if (SKR) return SKR; const J = SKINJ, H = {...HJ}, R = [], dg = (B, x, y, z) => B.map((v, i) => v * [x, y, z][i / 3 | 0]);
  for (let b = 0; b < 18; b++) { const [n, m, gx, gz] = SKIN_SEG[b], h = b == 13 || b == 16 ? [0, 1, 0] : [0, 0, 1];
    if (m) { const u = sub(J[m], J[n]), v = sub(H[m], H[n]), T = m3m(dg(basis(v, h), MK * gx, len(v) / len(u), MK * gz), m3t(basis(u, h))); R[b] = {T, t: sub(H[n], m3v(T, J[n])), a: H[n], b: H[m]} }
    else { const T = [MK * gx, 0, 0, 0, MK * .60, 0, 0, 0, MK * gz], o = add(H.hea, SKIN_HOF); R[b] = {T, t: sub(o, m3v(T, J.hea)), a: b == 4 ? [0, 1.650, .055] : [0, 1.602, .060], b: b == 4 ? [0, 1.705, .045] : [0, 1.588, .088]} } }
  /* the neck: a person's stands straighter than the two joints of it do */
  { const n = [0, 1.470, -.014], h = [0, 1.605, .032], u = sub(J.hea, J.nec), T = m3m(dg(basis(sub(h, n), [0, 0, 1]), .40, .40, .40), m3t(basis(u, [0, 0, 1]))); R[3] = {T, t: sub(n, m3v(T, J.nec)), a: n, b: h} }
  R[SKB.dew] = R[3]; R[SKB.n2] = R[3];/* (that one goes with the head: 11g) */ R[SKB.flL] = R[SKB.flR] = R[2];
  /* its four fingers become a person's; what was its thumb is part of its hand */
  SKIN_FIN.forEach((F, j) => { for (const s of [0, 1]) for (const k of [0, 1]) { const mx = q => s ? [-q[0], q[1] + SKIN_UP, q[2]] : q, G = HFING[s ? 'R' : 'L'][j + 1], a = mx(k ? F.b : F.a), e = mx(k ? F.c : F.b), A = G.j[k], E = k ? G.tip : G.j[1], u = sub(e, a), v = sub(E, A), T = m3m(dg(basis(v, [s ? -1 : 1, 0, 0]), .26, len(v) / len(u), .26), m3t(basis(u, [s ? -1 : 1, 0, 0])));
    R[(s ? SKB.fR : SKB.fL) + j * 2 + k] = {T, t: sub(A, m3v(T, a)), a: A, b: E, hb: 18 + s * 15 + (j + 1) * 3 + k} } });
  R[7].b = mix3(H.wrL, HFING.L[2].j[0], .7); R[10].b = mix3(H.wrR, HFING.R[2].j[0], .7); return SKR = R;
}
const SKIN_HOF = [0, .055, -.02];
const m3inv = m => { const a = [m[0], m[1], m[2]], b = [m[3], m[4], m[5]], c = [m[6], m[7], m[8]], x = cross(b, c), y = cross(c, a), z = cross(a, b), d = 1 / (dot(a, x) || 1e-9); return [x[0] * d, y[0] * d, z[0] * d, x[1] * d, y[1] * d, z[1] * d, x[2] * d, y[2] * d, z[2] * d] };
/* where each point of a mesh of the true form goes: out from the axis of its own bone to the person's surface, so that nothing lands on
   the wrong limb. What lay deeper lies a little deeper still; what is not hide (claws, teeth, hair) is drawn in under it.
   u8: its vertices; root: for hair, where each is rooted. As attributes 3 (place) and 4 (way it faces, how open it is there) */
async function skinInto(va, u8, nv, st, sink = 0, root = null) {
  const R = skinRests(), f = new Float32Array(u8.buffer, u8.byteOffset, nv * st / 4), W = st / 4, B = new ArrayBuffer(nv * 16), o = new Float32Array(B), i8 = new Int8Array(B), M = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  let last = -1, L = null;
  for (let i = 0; i < nv; i++) {
    if (!(i & 63) && sculptDue()) await sculptRest();
    const c = i * st, p = [f[i * W], f[i * W + 1], f[i * W + 2]], p0 = root ? [root[i * 3], root[i * 3 + 1], root[i * 3 + 2]] : p; let q, n, ao = .9;
    if (root && last >= 0 && root[last * 3] == p0[0] && root[last * 3 + 1] == p0[1] && root[last * 3 + 2] == p0[2]) [q, n] = L;
    else {
      M.fill(0); const t = [0, 0, 0], a = [0, 0, 0]; let hw = 0, nw = 0, tw = 0, sum = 0;
      for (let k = 0; k < 4; k++) { const w = u8[c + 20 + k] / 255, r = w && R[u8[c + 24 + k]]; if (!r) continue; sum += w; const b = u8[c + 24 + k]; if (b < 3 || b == SKB.flL || b == SKB.flR) tw += w; if (b == 3 || b == SKB.n2 || b == SKB.dew) nw += w; if (b == 7 || b == 10 || b >= SKB.fL && b < SKB.flL) hw += w; for (let j = 0; j < 9; j++) M[j] += r.T[j] * w; const h = add(m3v(r.T, p0), r.t), ax = sub(r.b, r.a), u = clamp(dot(sub(h, r.a), ax) / dot(ax, ax)); for (let j = 0; j < 3; j++) { t[j] += r.t[j] * w; a[j] += (r.a[j] + ax[j] * u) * w } }
      if (sum && abs(sum - 1) > .004) { for (let j = 0; j < 9; j++) M[j] /= sum; for (let j = 0; j < 3; j++) { t[j] /= sum; a[j] /= sum } }
      const hand = hw > .5 ? SKNG.hand[a[0] > 0 ? 0 : 1] : null, D = hand ? (x, y, z) => sdAll(hand, x, y, z) : SKNG.G, h = add(m3v(M, p0), t), v = sub(h, a), r = len(v), d = r > 1e-5 ? mul(v, 1 / r) : [0, 0, 1], at = s => D(a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s), sp = hand ? .004 : .011, far = nw > .5 ? .055/* (a neck ends under the skull, it does not lie round it) */ : tw > .5 ? a[1] < 1.0 ? .13/* (nor down over the thighs: it stood off them like a skirt) */ : .19/* (nor does a trunk reach into the arms) */ : .34;
      let lo = 0, hi = sp; while (hi < far && at(hi) < 0) { lo = hi; hi += sp } for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2; at(m) < 0 ? lo = m : hi = m }
      const S = max(0, lo - (sink || (hand ? .0012 : .0065) * clamp(1.15 - r / (1.7 * max(lo, .01))))), g = madd(a, d, S), e = hand ? .002 : .008, x = madd(a, d, lo);
      const N = norm([D(x[0] + e, x[1], x[2]) - D(x[0] - e, x[1], x[2]), D(x[0], x[1] + e, x[2]) - D(x[0], x[1] - e, x[2]), D(x[0], x[1], x[2] + e) - D(x[0], x[1], x[2] - e)]);
      if (!hand) { const y = madd(x, N, .03); ao = clamp(.3 + .7 * min(1, D(y[0], y[1], y[2]) / .03)) }
      q = m3v(m3inv(M), sub(g, t));
      /* between two bones that go very different ways: with the one it hangs on most */
      if (!(dist(q, p0) < .55)) { const k = [0, 1, 2, 3].reduce((a, b) => u8[c + 20 + b] > u8[c + 20 + a] ? b : a, 0), T = R[u8[c + 24 + k]]; for (let j = 0; j < 9; j++) M[j] = T.T[j]; q = m3v(m3inv(M), sub(g, T.t)); const e = sub(q, p0), l = len(e); if (l > .55) q = madd(p0, e, .55 / l) }
      n = norm(m3v(m3t(M), N)); L = [q, n]; last = i;
    }
    const k = root ? .05 : 0; for (let j = 0; j < 3; j++) { o[i * 4 + j] = q[j] + (p[j] - p0[j]) * k; i8[i * 16 + 12 + j] = n[j] * 127 } i8[i * 16 + 15] = ao * 127;
  }
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, B, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.BYTE, true, 16, 12); gl.bindVertexArray(null); return o;
}
