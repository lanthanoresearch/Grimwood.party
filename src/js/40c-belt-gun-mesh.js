/* ===== How the legendary gun looks (40b-belt-gun) =====
   A design of our own, of no maker: a Gatling gun to carry, six barrels that turn round a shaft, driven by a motor under the
   block, walnut furniture worn at the edges and a round drum hung on its left side, from which the brass climbs into the feed.
   Metres. The grip is the origin, z points where it shoots, x to its left, y up (as the other guns, 02-meshes).
   lmg: the whole gun, for the ground and for its picture; in the hands it is drawn in parts, because the bolt and the
   belt move: lmgB (without them), lmgS (the six barrels), lmgK (the bolt with its handle), mgBelt (one round in its link). */
const BRASS = 44, WALNUT = 45;               // layers of their own in the prop shader (30-render)
const MGBELT = 9;                            // rounds that show between the drum and the feed

/* a solid through sections along z: [z, middle x, middle y, half width, half height, squareness 0 round .. 1 square] */
function gunLoft(m, secs, layer, o = {}) {
  const N = o.sides || 16, b = m.n, P = secs.map(([z, cx, cy, w, h, k]) => Array.from({length: N + 1}, (_, i) => {
    const a = (i + .5) / N * TAU, c = cos(a), s = sin(a), e = lerp(1, .32, k), f = v => sign(v) * pow(abs(v), e); return [cx + w * f(c), cy + h * f(s), z]; }));
  for (let j = 0; j < P.length; j++) for (let i = 0; i <= N; i++) {
    const A = P[max(0, j - 1)][i], B = P[min(P.length - 1, j + 1)][i], C = P[j][(i + N - 1) % N], D = P[j][(i + 1) % N];
    let n = cross(sub(D, C), sub(B, A)); n = norm(n); if (dot(n, sub(P[j][i], [secs[j][1], secs[j][2], secs[j][0]])) < 0) n = mul(n, -1);
    m.vt(P[j][i], n, i / N * (o.ur || 1), P[j][i][2] * (o.vs || 2), 1, 0, layer);
  }
  const W = N + 1; for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < N; i++) { const k = b + j * W + i; m.i.push(k, k + 1, k + W, k + 1, k + W + 1, k + W) }
  /* flat ends */
  for (const e of [0, P.length - 1]) { const d = [0, 0, e ? 1 : -1], c = m.vt([secs[e][1], secs[e][2], secs[e][0]], d, .5, .5, 1, 0, o.cap ?? layer), b0 = m.n; for (let i = 0; i <= N; i++) m.vt(P[e][i], d, .5, .5, 1, 0, o.cap ?? layer); for (let i = 0; i < N; i++) e ? m.i.push(c, b0 + i, b0 + i + 1) : m.i.push(c, b0 + i + 1, b0 + i) }
}
const sign = Math.sign;
/* a slot or a hole: a dark lozenge laid on a surface. c middle, n outwards, along z; l, w half sizes */
function gunHole(m, c, n, l, w, layer = 22) {
  const s = norm(cross(n, [0, 0, 1])), p = madd(c, n, .0006), b = m.n; m.vt(p, n, .5, .5, 1, 0, layer);
  for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU; m.vt(add(p, add(mul(s, sin(a) * w), [0, 0, cos(a) * l])), n, .5, .5, 1, 0, layer) }
  for (let i = 0; i < 10; i++) m.i.push(b, b + i + 1, b + i + 2);
}
const screwHead = (m, c, x, r = .0045) => { const R = rotYXZ(x > 0 ? PI / 2 : -PI / 2, 0, 0); lathe(m, c, [[-.002, r], [.0012, r], [.0012, r], [.0022, r * .6], [.0024, .0002]], 10, 20, R) };

function lmgBody(m) {
  const S = 26, K = 22, O = WALNUT, X = 20;   // blued steel, black, walnut, bare worn steel
  /* the receiver: a milled block with a stepped top, side plates and rivets */
  gunLoft(m, [[-.115, 0, .034, .019, .030, .8], [-.108, 0, .034, .0225, .0345, .85], [.19, 0, .034, .0225, .0345, .85], [.205, 0, .034, .021, .030, .7], [.235, 0, .035, .021, .024, .3]], S, {ur: 2});
  for (const s of [-1, 1]) { rbox(m, [s * .0232, .024, .045], [.0016, .016, .105], .0014, S); for (const [y, z] of [[.036, -.05], [.012, -.05], [.036, .14], [.012, .14], [.024, .19]]) screwHead(m, [s * .0248, y, z], s) }
  /* the feed cover on its hinge, ribbed on top, with the latch at its back */
  gunLoft(m, [[-.062, 0, .074, .020, .008, .6], [-.052, 0, .078, .0245, .0125, .75], [.10, 0, .078, .0245, .0125, .75], [.118, 0, .074, .022, .0085, .6]], S, {ur: 2});
  for (let i = 0; i < 4; i++) rbox(m, [0, .0915, -.02 + i * .032], [.017, .0014, .0055], .0012, S);
  lathe(m, [0, .070, .128], [[-.024, .0002], [-.024, .0062], [-.024, .0062], [.024, .0062], [.024, .0062], [.024, .0002]], 12, X, rotYXZ(PI / 2, 0, 0));
  rbox(m, [0, .083, -.069], [.010, .005, .0075], .002, X);
  /* the feed mouth on the left, its tray, and the port on the right where the cases leave */
  rbox(m, [.030, .057, .085], [.0085, .0035, .044], .0012, S); rbox(m, [.0265, .069, .085], [.0045, .0035, .046], .0012, S); rbox(m, [.0246, .063, .085], [.0006, .0065, .040], .0004, K);
  rbox(m, [-.0246, .043, .055], [.0007, .010, .034], .0005, K); rbox(m, [-.0262, .030, .055], [.0022, .003, .038], .0012, S);
  /* the slot the bolt handle runs in */
  rbox(m, [-.0247, .056, -.022], [.0006, .0028, .062], .0005, K);
  /* rear sight: a leaf with a notch between two ears, a drum to set it by */
  rbox(m, [0, .098, .062], [.012, .003, .012], .001, S); for (const s of [-1, 1]) { rbox(m, [s * .0085, .108, .060], [.0016, .009, .006], .001, S); rbox(m, [s * .0032, .107, .064], [.0018, .006, .0012], .0006, S) }
  lathe(m, [-.0125, .101, .060], [[0, .0045], [.004, .0055], [.004, .0055], [.0055, .003], [.0057, .0002]], 12, X, rotYXZ(-PI / 2, 0, 0));
  /* the round housing the barrels turn in, a ring with bolts round it, and the steel trough over the front hand: that part stands still */
  const Y = MGAXIS;
  lathe(m, [0, Y, 0], [[.170, .0002], [.170, .030], [.176, .040], [.176, .040], [.206, .0435], [.206, .0435], [.206, .0475], [.216, .0475], [.216, .0475], [.216, .0435], [.238, .0425], [.238, .0425], [.238, .0385], [.238, .0385], [.226, .0002]], 24, S);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; lathe(m, [cos(a) * .0445, Y + sin(a) * .0445, .216], [[0, .0032], [.0022, .0032], [.0022, .0032], [.0024, .0002]], 6, X) }
  { const n = 12, b = m.n; for (const [z, o] of [[.236, 0], [.402, 0]]) for (let i = 0; i <= n; i++) { const a = PI * (1.08 + .84 * i / n), d = [cos(a), sin(a), 0]; m.vt([d[0] * .0425, Y + d[1] * .0425, z], d, i / n, z * 3, 1, 0, S) }
    for (let i = 0; i < n; i++) { const k = b + i; m.i.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1, k + 1, k, k + n + 1, k + n + 2, k + 1, k + n + 1) } }
  /* the motor that turns them, slung under the block, with its cable, and the gear case between the two */
  lathe(m, [-.010, -.016, 0], [[.104, .0002], [.104, .013], [.108, .0165], [.108, .0165], [.176, .0165], [.176, .0165], [.180, .0145], [.196, .0145], [.196, .0145], [.196, .0002]], 16, K); for (const z of [.118, .166]) lathe(m, [-.010, -.016, z], [[0, .0165], [0, .0178], [0, .0178], [.004, .0178], [.004, .0178], [.004, .0165]], 16, X);
  rbox(m, [-.008, .006, .188], [.014, .020, .010], .003, S); m.tube([[-.010, -.016, .106], [-.012, -.014, .092], [-.016, -.002, .082], [-.0215, .010, .076]], [.0034, .0034, .0034, .0034], 6, K, {ur: 1});
  /* the front sight: a post between two ears on top of the housing */
  rbox(m, [0, Y + .0505, .211], [.007, .005, .005], .0012, S); rbox(m, [0, Y + .062, .211], [.0011, .008, .0016], .0005, X); for (const q of [-1, 1]) rbox(m, [q * .0062, Y + .060, .211], [.0011, .008, .004], .0006, S);
  /* walnut under the front hand, grooved */
  gunLoft(m, [[.212, 0, -.006, .021, .018, .5], [.225, 0, -.008, .0255, .0225, .5], [.30, 0, -.009, .0265, .0235, .45], [.385, 0, -.007, .0245, .021, .5], [.398, 0, -.004, .020, .017, .5]], O, {ur: 1, vs: 3});
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) rbox(m, [s * .0262, -.010, .262 + i * .022], [.0012, .013, .003], .001, K);
  /* the legs, folded back along the jacket */
  rbox(m, [0, .010, .585], [.017, .009, .011], .003, S);
  for (const s of [-1, 1]) { m.tube([[s * .015, .006, .586], [s * .026, -.004, .50], [s * .030, -.012, .345]], [.0062, .0062, .0056], 8, S, {ur: 1}); m.tube([[s * .0285, -.009, .42], [s * .030, -.012, .345], [s * .031, -.014, .318]], [.0045, .0045, .0045], 8, X, {ur: 1, cap: X}); rbox(m, [s * .032, -.017, .308], [.009, .0035, .015], .0015, S, rotYXZ(0, -.2, 0)) }
  /* the carrying handle, off to the right of the sights */
  { const h = [[-.012, .086, .172], [-.022, .112, .170], [-.026, .128, .160], [-.026, .133, .140], [-.026, .133, .06], [-.026, .128, .042], [-.022, .112, .034], [-.014, .094, .032]]; m.tube(h, h.map(() => .0044), 8, S, {ur: 1}); m.tube([[-.026, .133, .138], [-.026, .1335, .10], [-.026, .133, .062]], [.0105, .0122, .0105], 12, O, {ur: 1, cap: O}) }
  /* pistol grip, trigger and its guard */
  { const G = m.n, Rg = rotYXZ(0, .34, 0), t = new Mesh(); gunLoft(t, [[-.052, 0, 0, .0135, .0185, .4], [-.046, 0, 0, .0165, .0215, .45], [.0, 0, .001, .0150, .0185, .45], [.040, 0, .003, .0145, .0205, .55], [.052, 0, .003, .0160, .0230, .7]], O, {ur: 1, vs: 4});
    /* the loft runs along z: stand it up and lean it back */
    const U = m3m(Rg, [1, 0, 0, 0, 0, -1, 0, 1, 0]); for (let i = 0; i < t.n; i++) { const v = t.v, o = i * 12; m.vt(add([0, -.045, -.030], m3v(U, [v[o], v[o + 1], v[o + 2]])), m3v(U, [v[o + 3], v[o + 4], v[o + 5]]), v[o + 6], v[o + 7], 1, 0, v[o + 10]) } for (const k of t.i) m.i.push(G + k) }
  m.tube([[0, -.002, .062], [0, -.028, .058], [0, -.037, .042], [0, -.037, .012], [0, -.028, -.004]], [.0032, .0030, .0030, .0030, .0030], 6, S, {ur: 1}); m.tube([[0, 0, .030], [0, -.014, .032], [0, -.026, .038]], [.0036, .0032, .0024], 6, X, {ur: 1, cap: X});
  /* the stock: walnut, a high comb and a hollow behind the grip, a steel plate at the end with two screws */
  gunLoft(m, [[-.112, 0, .031, .0195, .029, .6], [-.142, 0, .026, .0185, .026, .5], [-.172, 0, .014, .0190, .032, .45], [-.212, 0, .003, .0205, .046, .45], [-.264, 0, -.008, .0215, .056, .5], [-.312, 0, -.013, .0220, .0615, .55]], O, {ur: 1, vs: 2.2});
  gunLoft(m, [[-.319, 0, -.013, .0205, .0600, .6], [-.312, 0, -.013, .0228, .0628, .6], [-.306, 0, -.013, .0228, .0628, .6]], X); m.tube([[0, .032, -.318], [0, .032, -.3205]], [.004, .004], 8, K, {cap: K}); m.tube([[0, -.056, -.318], [0, -.056, -.3205]], [.004, .004], 8, K, {cap: K});
  rbox(m, [0, .028, -.121], [.0205, .0315, .008], .003, S);
  /* sling loops */
  m.tube([[.014, -.052, -.24], [.014, -.068, -.245], [-.014, -.068, -.245], [-.014, -.052, -.24]], [.0024, .0024, .0024, .0024], 6, X, {ur: 1});
  /* the drum: hung on the left by a bracket, its lid pressed into rays, a clasp, and a mouth at the top */
  const D = MGDRUM; rbox(m, [.034, .012, .085], [.014, .010, .030], .003, S);
  lathe(m, [D[0], D[1], .085], [[-.052, .0002], [-.052, .020], [-.052, .020], [-.0495, .026], [-.0495, .062], [-.052, .066], [-.050, .0725], [-.044, .0745], [-.044, .0745], [-.0405, .0722], [.0405, .0722], [.044, .0745], [.044, .0745], [.050, .0725], [.052, .066], [.0495, .062], [.0495, .026], [.052, .020], [.052, .020], [.0545, .012], [.0547, .0002]], 30, S);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = [cos(a), sin(a), 0]; for (const s of [-1, 1]) rbox(m, add([D[0], D[1], .085 + s * .0502], mul(c, .044)), [.0145, .0034, .0014], .0013, S, rotYXZ(0, 0, a)) }
  rbox(m, [D[0] + .072, D[1], .085], [.0045, .012, .016], .002, X); rbox(m, [D[0] - .004, D[1] + .0735, .085], [.0165, .006, .044], .002, S); rbox(m, [D[0] - .004, D[1] + .0798, .085], [.0125, .0004, .0395], .0003, K);
}
/* six barrels round a shaft, held by three plates: the part that spins. Round its own axis, z as the gun's */
const MGAXIS = .050;                         // how high that axis lies above the grip
function lmgRotor(m, y = 0) {
  const S = 26, K = 22, X = 20;
  lathe(m, [0, y, 0], [[.222, .0002], [.222, .0095], [.222, .0095], [.862, .0095], [.862, .0095], [.868, .006], [.868, .0002]], 10, S);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = [cos(a) * .0262, y + sin(a) * .0262, 0];
    lathe(m, c, [[.228, .0104], [.30, .0104], [.30, .0104], [.303, .0092], [.845, .0086], [.845, .0086], [.848, .0100], [.848, .0100], [.880, .0100], [.880, .0100], [.8825, .0088], [.8825, .0088], [.8825, .0056], [.8825, .0056], [.872, .0050], [.872, .0002]], 10, S); gunHole(m, [c[0], c[1], .8728], [0, .0001, 1], .0048, .0048, K);
    const b = [cos(a + PI / 6) * .0305, y + sin(a + PI / 6) * .0305, 0]; for (const z of [.4375, .6675, .8425]) lathe(m, [b[0], b[1], z], [[0, .0030], [.0020, .0030], [.0020, .0030], [.0022, .0002]], 6, X) }
  for (const [z, r] of [[.425, .0385], [.655, .0385], [.830, .0395]]) lathe(m, [0, y, z], [[0, .0002], [0, r - .002], [.002, r], [.002, r], [.0105, r], [.0105, r], [.0125, r - .002], [.0125, .0002]], 24, z > .8 ? X : S);
}
const MGDRUM = [.092, -.030];                // the middle of the drum
/* where round i (0: in the feed) of the belt lies: along an arc out of the drum's mouth and over into the feed */
function mgBeltAt(i) {
  const A = [.022, .0635], B = [.052, .0745], C = [.088, .078], D = [.088, .036], u = clamp((i + .5) / MGBELT, 0, 1.05), v = 1 - u, P = k => v * v * v * A[k] + 3 * v * v * u * B[k] + 3 * v * u * u * C[k] + u * u * u * D[k];
  const T = k => 3 * v * v * (B[k] - A[k]) + 6 * v * u * (C[k] - B[k]) + 3 * u * u * (D[k] - C[k]);
  return [[P(0), P(1), .085], atan2(T(1), T(0))];
}
/* one round (point forwards) in the steel link that ties it to the next */
function mgRoundMesh(m, c = [0, 0, 0], R = I3, link = 1) {
  lathe(m, c, [[-.036, .0002], [-.036, .0056], [-.036, .0056], [-.0345, .0056], [-.0345, .0046], [-.032, .0046], [-.0315, .0056], [.012, .0052], [.018, .0037], [.024, .0036], [.024, .0036]], 10, BRASS, R);
  lathe(m, c, [[.024, .0034], [.031, .0031], [.038, .0019], [.0415, .0003]], 10, 30, R);
  if (link) for (const z of [-.014, .004]) lathe(m, add(c, m3v(R, [0, 0, z])), [[-.004, .0055], [-.004, .0064], [-.004, .0064], [.004, .0064], [.004, .0064], [.004, .0055]], 10, 20, R), rbox(m, add(c, m3v(R, [.0062, 0, z])), [.0034, .0012, .0035], .0008, 20, R);
}
function lmgBolt(m) {
  rbox(m, [-.0275, .056, .030], [.0042, .0036, .009], .0015, 20); m.tube([[-.030, .056, .030], [-.043, .056, .030]], [.0042, .0036], 8, 20, {ur: 1}); lathe(m, [-.043, .056, .030], [[0, .0036], [.002, .0068], [.012, .0078], [.017, .0060], [.019, .0002]], 12, 22, rotYXZ(-PI / 2, 0, 0));
}
function beltGunMeshes() {
  const M = () => new Mesh(), all = M(), rot = M(), body = M(), bolt = M(), belt = M(), cs = M(), ln = M();
  lmgBody(all); lmgBolt(all); lmgRotor(all, MGAXIS); lmgRotor(rot); for (let i = 0; i < MGBELT; i++) { const [c, r] = mgBeltAt(i); mgRoundMesh(all, c, rotYXZ(0, 0, r)) }
  lmgBody(body); lmgBolt(bolt); mgRoundMesh(belt);
  /* an empty case, its dark mouth, and a loose link: a little over size, or nobody would see them fall */
  lathe(cs, [0, 0, 0], [[-.030, .0002], [-.030, .0066], [-.030, .0066], [-.028, .0066], [-.0275, .0055], [-.0265, .0066], [.018, .0062], [.025, .0044], [.031, .0043], [.031, .0043], [.031, .0032], [.031, .0032], [.022, .0002]], 9, BRASS);
  for (const x of [0, .012]) lathe(ln, [x, 0, 0], [[-.007, .0055], [-.007, .0068], [-.007, .0068], [.007, .0068], [.007, .0068], [.007, .0055]], 8, 20);
  return {lmg: all.build(), lmgB: body.build(), lmgK: bolt.build(), lmgS: rot.build(), mgBelt: belt.build(), mgCase: cs.build(), mgLink: ln.build()};
}

/* the old crate: long, of grey boards with rusty iron bands and rope handles, its lid slid off and leaning on it, straw in the bottom */
function gunCrateMesh() {
  const m = new Mesh(), R = rng(61), P = L.PLANK, D = 20, hx = .29, hz = .66, h = .30;
  for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { board(m, [s * hx, .085 + i * .145, -hz], [s * hx, .085 + i * .145, hz], .138, .022, P, [s, 0, 0], {ou: R()}); board(m, [-hx, .085 + i * .145, s * hz], [hx, .085 + i * .145, s * hz], .138, .022, P, [0, 0, s], {ou: R()}) }
  for (const s of [-1, 1]) for (const z of [-hz + .06, hz - .06, 0]) board(m, [s * (hx + .02), .01, z], [s * (hx + .02), h + .005, z], .06, .02, D, [s, 0, 0], {ou: R()});
  for (let i = 0; i < 4; i++) board(m, [-.21 + i * .14, .03, -hz], [-.21 + i * .14, .03, hz], .136, .02, P, [0, 1, 0], {ou: R()});
  for (const s of [-1, 1]) m.tube([[-.10, .20, s * (hz + .012)], [-.08, .13, s * (hz + .035)], [0, .105, s * (hz + .045)], [.08, .13, s * (hz + .035)], [.10, .20, s * (hz + .012)]], [.012, .011, .011, .011, .012], 7, 23, {ur: 1});
  /* the lid */
  for (let i = 0; i < 4; i++) { const u = -.21 + i * .14, y = .22 + u * .86, x = hx + .235 - u * .5; board(m, [x, y, -hz + .06 + .02 * R()], [x, y, hz + .04 - .02 * R()], .136, .022, P, norm([.86, .5, 0]), {ou: R()}) }
  for (const z of [-.42, .5]) board(m, [hx + .36, .035, z], [hx + .145, .405, z], .07, .02, D, norm([.86, .5, 0]), {ou: R()});
  /* straw: a low heap of stalks every way */
  for (let i = 0; i < 120; i++) { const x = (R() - .5) * .5, z = (R() - .5) * 1.22, a = R() * TAU, l = .07 + .1 * R(), y = .055 + .06 * R() * (1 - abs(x) * 2), d = [cos(a) * l, (R() - .4) * .05, sin(a) * l], q = [clamp(x + d[0], -.265, .265), y + d[1], clamp(z + d[2], -.63, .63)]; m.tube([[x, y, z], q], [.0045, .0035], 4, 23, {ur: 1}) }
  rbox(m, [0, .058, 0], [.262, .022, .63], .02, 23);
  return m;
}
PT.gcrate = {mesh: gunCrateMesh, r: 1, clear: 1.4, col: [[0, 0, .31, .68, .30, 0], [.47, 0, .16, .6, .3, 0]]};
