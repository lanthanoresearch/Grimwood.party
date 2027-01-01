/* ===== The Shrike: the sculpt (docs/work/shrike-body.md) =====
   Something starved that should be dead: a rib cage with the flesh gone from between the ribs, a waist one could close two hands
   round, a hump of bare blades and spines over the shoulders, and hung before it on a corded neck the long skull of a carrion
   bird: pits for eyes with a point of light deep in them, a beak like a hay hook, and behind it rows of teeth as thin as needles,
   the corners of the mouth torn back to the hinge so that it opens far too wide. Arms that are all bone and cord down to the
   knuckles, three hooked claws on each; bird's feet with talons. Distance-field parts at 1/MK of its living size on the joints
   SHRJ (11h), made into meshes by monMesh (19s). Tags for its shader (19u): 1 sinew, 2 bone under thin skin or bare (and teeth),
   3 the dark inside, 4 scales, 6 claw and beak. hair: how much ragged mane roots here. The wing fingers and the skin between
   them are made in 19v. */
const SHN = {};   // its meshes: body, head (coarse), bodyF, headF (fine), claws, clawsC, mouth, mouthC, hair
const SHR_HS = 1.34, SHR_EYE = [.0385, .0270, .0850].map(v => v * SHR_HS);   // its head as big again as it is written below; the middle of its left eye, from the head's joint

function shrParts() {
  const p = [], P = (a, b, ra, rb, bone, mat, k, o = {}) => p.push({a, b, ra, rb, bone, mat, k, ...o}), f = v => [-v[0], v[1], v[2]];
  const MB = b => b >= 5 && b < 8 || b >= 11 && b < 14 ? b + 3 : b == SHRB.fL || b == SHRB.fL + 1 ? b + 2 : b == SHRB.tL ? SHRB.tR : b;
  return {p, P, M: (a, b, ra, rb, bone, mat, k, o = {}) => { P(a, b, ra, rb, bone, mat, k, o); P(f(a), f(b), ra, rb, MB(bone), mat, k, o) }};
}
function shrBody() {
  const {p, P, M} = shrParts(), J = SHRJ, rnd = rng32(733), at = (a, b, t) => mix3(J[a], J[b], t);
  /* ---- the trunk ---- */
  P([0, .955, -.02], [0, 1.04, -.045], .066, .066, 0, 0, .05, {s: [1.10, 1, .92], hair: .5});
  M([.045, 1.07, .015], [.118, 1.005, -.01], .021, .017, 0, 0, .035, {tg: 2}); M([.118, 1.005, -.01], [.105, .955, -.06], .017, .018, 0, 0, .03, {tg: 2});
  P([0, 1.03, -.05], [0, 1.25, -.075], .046, .062, 1, 0, .05, {s: [1.12, 1, .82], hair: .3});
  P([0, 1.30, -.075], [0, 1.56, -.085], .112, .140, 2, 0, .07, {s: [1.10, 1, 1.0]});
  for (const [x, y, z, r] of [[.135, 1.475, .030, .050], [.140, 1.395, -.010, .046], [-.140, 1.43, .012, .048], [-.120, 1.345, .030, .040], [.120, 1.315, .020, .036]]) P([x, y, z], [x * .74, y - .01, z * .6 - .02], r, r * .8, 2, 0, .016, {sub: 1});   // between its ribs the flesh has gone: one sees in (19u makes it dark in there)
  P([0, 1.20, .010], [0, 1.46, .108], .016, .026, 2, 0, .06, {tg: 2, hair: .3}); P([0, 1.46, .108], [0, 1.67, .052], .026, .022, 2, 0, .06, {tg: 2, hair: .5});   // the keel its wing muscles hang from
  M([.055, 1.42, .020], [.190, 1.61, .000], .044, .048, 2, 0, .05); M([.020, 1.49, .088], [.150, 1.64, .030], .022, .028, 2, 0, .05, {tg: 1});   // (thin straps of muscle from the keel to the arms, no chest like a person's)
  M([.03, 1.655, .050], [.205, 1.660, .005], .013, .013, 2, 0, .020, {tg: 2});                                    // collar bones
  M([.045, 1.67, -.03], [.20, 1.645, -.03], .062, .056, 2, 0, .05);
  M([.115, 1.50, -.09], [.195, 1.60, -.055], .052, .05, 2, 0, .05);
  M([.060, 1.68, -.150], [.135, 1.40, -.178], .022, .013, 2, 0, .035, {tg: 2, hair: .5}); M([.060, 1.68, -.150], [.20, 1.665, -.06], .018, .016, 2, 0, .03, {tg: 2, hair: .5});   // shoulder blades like the stumps of other wings
  const arc = (sg, i, t) => { const y0 = 1.585 - i * .040, w = sin((i + 1.6) / 9.6 * PI), rx = .112 + .045 * w, rz = .118 + .040 * w; return [sg * rx * sin(t), y0 + .055 * (t / 2.7) ** 1.4 - .055 * cos(t), -.082 + rz * cos(t)] };
  for (let i = 0; i < 8; i++) for (const sg of [1, -1]) { const t0 = .34 + (i > 4 ? (i - 4) * .30 : 0); let a = arc(sg, i, t0); for (let k = 0; k < 6; k++) { const b = arc(sg, i, t0 + (2.75 - t0) * (k + 1) / 6); P(a, b, .0108, .0098, i > 6 ? 1 : 2, 0, .009, {tg: 2}); a = b } }
  /* the hump: the blades of its shoulders stand up through the skin, higher than the root of its neck */
  P([0, 1.62, -.130], [0, 1.74, -.120], .060, .036, 2, 0, .06, {hair: .9, s: [1.3, 1, 1]});
  M([.085, 1.58, -.165], [.120, 1.677, -.149], .022, .018, 2, 0, .030, {tg: 2, hair: .6}); M([.096, 1.611, -.160], [.150, 1.76, -.135], .0185, .0140, 2, 0, .008, {tg: 2, fin: 4}); M([.150, 1.76, -.135], [.185, 1.865, -.155], .0135, .0025, 2, 0, .010, {tg: 2, fin: 4});   // (so thin a blade is lost in the coarse body, and its point hung in the air: it is made with the quills, right down into the back)
  M([.205, 1.67, -.040], [.262, 1.755, -.085], .020, .003, 5, 0, .016, {tg: 2, fin: 4});
  /* the spine: knobs, and over the shoulders and up the neck long broken quills of horn */
  const back = (y, x = 0) => { let z = -.5; for (let it = 0; it < 60; it++) { const d = sdAll(p, x, y, z); if (d < .001) break; z += d * .85 } return z };
  for (let i = 0; i < 17; i++) { const y = .97 + i * .044, z = back(y), h = smooth(1.36, 1.60, y), b = y < 1.09 ? 0 : y < 1.29 ? 1 : 2, L = .018 + h * (.065 + .085 * rnd()); P([0, y, z + .012], [(rnd() - .5) * .02 * h, y - .012 + .01 * h, z - L], .0165, lerp(.010, .0035, h), b, 0, .014, {tg: 2, hair: h * .6, fin: h > .2 ? 5 : 0}); }
  P([0, .95, -.075], [0, .76, -.150], .026, .015, 0, 0, .03, {tg: 2}); P([0, .76, -.150], [0, .54, -.215], .015, .004, 0, 0, .01, {tg: 2}); for (let i = 0; i < 6; i++) P([0, .90 - i * .058, -.112 - i * .0175], [0, .885 - i * .058, -.130 - i * .0175], .0135 - i * .001, .004, 0, 0, .010, {tg: 2});   // the stump of a tail
  /* ---- the neck: long, cords and knobs, the windpipe standing out in front ---- */
  const N = [J.nec, SHR_N2, SHR_N3, J.hea], nb = [3, SHRB.n2, SHRB.n3], nr = [.046, .030, .026, .032];
  P([0, 1.63, -.055], J.nec, .070, .048, 2, 0, .06, {hair: 1});
  for (let i = 0; i < 3; i++) { P(N[i], N[i + 1], nr[i], nr[i + 1], nb[i], 0, .035, {s: [.90, 1, 1.05], hair: .6 - .15 * i});
    const ax = norm(sub(N[i + 1], N[i])), bk = norm(cross([1, 0, 0], ax)), o = (q, x, z) => add(q, add([x, 0, 0], mul(bk, z)));   // (bk: to the front)
    const s = dot(bk, [0, 0, 1]) > 0 ? 1 : -1; M(o(N[i], .027, s * .036), o(N[i + 1], .020, s * .027), .0105, .0088, nb[i], 0, .012, {tg: 1}); M(o(N[i], .041, -s * .010), o(N[i + 1], .028, -s * .007), .0105, .0088, nb[i], 0, .014, {tg: 1}); P(o(N[i], 0, s * .046), o(N[i + 1], 0, s * .034), .0140, .0118, nb[i], 0, .012, {tg: 1});
    for (let k = 0; k < 3; k++) { const q = mix3(N[i], N[i + 1], (k + .3) / 3), r = lerp(nr[i], nr[i + 1], (k + .3) / 3); P(o(q, 0, -s * r * .85), add(o(q, (rnd() - .5) * .014, -s * (r + .018 + .030 * rnd())), [0, -.020, 0]), .0125, .0036, nb[i], 0, .012, {tg: 2, hair: .9, fin: 6 + i}) } }
  /* ---- the arms ---- */
  M([.175, 1.645, -.025], J.shL, .050, .050, 5, 0, .045, {hair: .7}); M(J.shL, at('shL', 'elL', .55), .048, .032, 5, 0, .04, {hair: .35}); M(at('shL', 'elL', .4), J.elL, .034, .025, 5, 0, .03); M([.262, 1.56, -.050], J.elL, .018, .019, 5, 0, .016, {tg: 2});
  M([.245, 1.58, .020], [.375, 1.24, -.095], .026, .014, 5, 0, .025, {tg: 1}); M([.245, 1.60, -.065], [.40, 1.21, -.175], .024, .013, 5, 0, .025, {tg: 1});
  M(J.elL, J.elL, .037, .037, 6, 0, .014, {tg: 2}); M([.402, 1.18, -.165], [.412, 1.235, -.290], .022, .003, 6, 0, .014, {tg: 2});   // a spur of bone at the elbow
  M([.415, 1.12, -.148], [.445, .88, -.105], .028, .017, 6, 0, .025); M([.405, 1.14, -.135], [.462, .60, -.028], .021, .019, 6, 0, .02, {tg: 2}); M([.412, 1.14, -.172], [.478, .60, -.048], .017, .016, 6, 0, .016, {tg: 2});
  M([.432, 1.10, -.115], [.470, .62, -.012], .012, .009, 6, 0, .010, {tg: 1});
  M(J.wrL, J.wrL, .033, .033, 7, 0, .02, {tg: 2}); M([.470, .575, -.065], [.476, .53, -.050], .027, .024, 7, 0, .02, {tg: 2});         // the knuckle the wing fingers stand on
  M([.472, .565, -.028], [.484, .435, .008], .029, .034, 7, 0, .022, {s: [.72, 1, 1.15]});
  [[-.034, .92], [.002, 1.08], [.038, .96]].forEach(([z, l], j) => { const a = [.483, .430, .010 + z], b = [.485, .430 - .085 * l, .016 + z * 1.15], c = [.485, b[1] - .068 * l, b[2] + .004];
    M([.480, .47, -.004 + z * .7], a, .015, .0165, 7, 0, .012, {tg: 1}); M(a, a, .0180, .0180, 7, 0, .010, {tg: 2}); M(a, b, .0150, .0128, SHRB.fL, 0, .008, {tg: 4}); M(b, b, .0158, .0158, SHRB.fL, 0, .006, {tg: 2}); M(b, c, .0128, .0112, SHRB.fL + 1, 0, .006, {tg: 4});
    const m = add(c, [0, -.072, -.006]), e = add(c, [0, -.158 - .03 * (j == 1), -.070]); M(add(c, [0, .012, 0]), m, .0145, .0100, SHRB.fL + 1, 11, .004, {tg: 6}); M(m, e, .0100, .0010, SHRB.fL + 1, 11, .004, {tg: 6}); });
  /* a thumb's hook at the wrist, forward: it climbs by it */
  M([.462, .575, .0], [.455, .560, .050], .016, .012, 7, 0, .012, {tg: 2}); M([.455, .560, .045], [.450, .525, .085], .0115, .007, 7, 11, .004, {tg: 6}); M([.450, .525, .085], [.448, .478, .083], .007, .001, 7, 11, .004, {tg: 6});
  /* ---- the legs: a bird's, bone below the knee ---- */
  M([.080, .985, -.03], [.112, .90, .005], .050, .044, 11, 0, .05, {hair: .45}); M([.112, .90, .005], at('hiL', 'knL', .75), .046, .029, 11, 0, .04, {hair: .3}); M([.125, .86, .05], [.150, .60, .135], .020, .013, 11, 0, .02, {tg: 1}); M(J.knL, J.knL, .035, .035, 12, 0, .02, {tg: 2});
  M([.150, .55, .125], at('knL', 'anL', .45), .028, .017, 12, 0, .025); M([.150, .55, .140], J.anL, .017, .015, 12, 0, .015, {tg: 2}); M([.150, .50, .07], [.146, .19, -.090], .013, .010, 12, 0, .012, {tg: 1});
  M(J.anL, J.anL, .024, .024, 13, 0, .015, {tg: 4}); M([.145, .165, -.095], [.145, .195, -.150], .012, .002, 13, 0, .010, {tg: 2});
  M(J.anL, [.150, .052, .070], .021, .024, 13, 0, .016, {tg: 4}); M([.150, .048, .075], [.150, .046, .082], .027, .025, 13, 0, .014, {tg: 4});
  [[-.040, -.30, .90], [.0, -.02, 1.12], [.040, .28, .96]].forEach(([x, q, l]) => { const a = [.150 + x * .55, .044, .085], b = [a[0] + q * .075 * l, .034, a[2] + .075 * l], c = [b[0] + q * .065 * l, .027, b[2] + .065 * l]; M(a, b, .0172, .0148, SHRB.tL, 0, .010, {tg: 4}); M(b, b, .0175, .0175, SHRB.tL, 0, .006, {tg: 4}); M(b, c, .0145, .0125, SHRB.tL, 0, .008, {tg: 4});
    const m = [c[0] + q * .035, .056, c[2] + .054], e = [c[0] + q * .07, .006, c[2] + .118]; M(c, m, .0140, .0105, SHRB.tL, 11, .004, {tg: 6}); M(m, e, .0105, .0011, SHRB.tL, 11, .004, {tg: 6}) });
  { const a = [.143, .055, .045], b = [.122, .036, -.030]; M(a, b, .0170, .0145, 13, 0, .010, {tg: 4}); M(b, [.117, .043, -.065], .0125, .0090, 13, 11, .004, {tg: 6}); M([.117, .043, -.065], [.114, .006, -.105], .0090, .0012, 13, 11, .004, {tg: 6}) }
  return p;
}
/* the head, from its joint: long, narrow and low, more skull than face */
function shrHeadParts() {
  const {p, P: P0, M: M0} = shrParts(), h0 = SHRJ.hea, h = SHR_HS, H = (x, y, z) => [x * h + h0[0], y * h + h0[1], z * h + h0[2]], P = (a, b, ra, rb, n, m, k, o) => P0(a, b, ra * h, rb * h, n, m, k * h, o), M = (a, b, ra, rb, n, m, k, o) => M0(a, b, ra * h, rb * h, n, m, k * h, o), hb = 4, jw = 17, rnd = rng32(41), E = SHR_EYE.map(v => v / h);
  P(H(0, -.030, -.075), H(0, .004, -.03), .024, .040, SHRB.n3, 0, .04, {hair: .9});
  P(H(0, .020, -.060), H(0, .032, .050), .046, .048, hb, 0, .04, {s: [.92, .84, 1], hair: .5, tg: 2});
  P(H(0, .028, .055), H(0, .012, .145), .038, .027, hb, 0, .035, {s: [.78, 1, 1], tg: 2});
  /* along the crown a low blade of bone, broken off behind in splinters that lie along the neck */
  P(H(0, .046, .100), H(0, .074, -.010), .0040, .0062, hb, 0, .018, {tg: 2}); P(H(0, .074, -.010), H(.004, .062, -.125), .0062, .0020, hb, 0, .014, {tg: 2, hair: .8}); P(H(.022, .062, -.060), H(.040, .044, -.150), .0085, .0012, hb, 0, .010, {tg: 2}); P(H(-.024, .060, -.055), H(-.034, .050, -.115), .0085, .005, hb, 0, .010, {tg: 2});
  /* brows that come down over the eyes to a ridge between them, cheekbones like a handle, the temples fallen in behind */
  M(H(.006, .034, .142), H(.048, .050, .086), .0085, .0085, hb, 0, .020, {tg: 2});
  M(H(.028, -.008, .132), H(.056, -.004, .078), .0072, .0082, hb, 0, .010, {tg: 2}); M(H(.056, -.004, .078), H(.060, -.002, -.015), .0082, .0090, hb, 0, .010, {tg: 2}); M(H(.056, .000, .066), H(.061, .050, .052), .0062, .0062, hb, 0, .008, {tg: 2});
  M(H(.056, .022, .018), H(.050, .022, -.012), .020, .016, hb, 0, .012, {sub: 1, tg: 3});
  /* the eyes: pits one could put a thumb in, and far down in each a small wet ball */
  M(H(E[0] + .016, E[1] - .001, E[2] + .020), H(E[0] - .004, E[1], E[2] - .006), .0180, .0155, hb, MON_GUM, .006, {sub: 1, tg: 3}); M(H(...E), H(...E), .0086, .0086, hb, MON_EYE, .001);
  /* (the brow goes over the pit when that has been dug: a blade that slants down to the beak and cuts the top of it off) */
  M(H(.010, .0285, .134), H(.056, .0480, .088), .0068, .0088, hb, 0, .010, {tg: 2}); M(H(.056, .0480, .088), H(.066, .054, .030), .0088, .0050, hb, 0, .012, {tg: 2}); M(H(.066, .054, .030), H(.070, .067, -.018), .0050, .0010, hb, 0, .006, {tg: 2});
  /* what is left of its nose: two long holes in the bone */
  M(H(.019, .020, .150), H(.013, .012, .196), .0066, .0040, hb, 0, .005, {sub: 1, tg: 3});
  /* the beak: horn grown over the bone, deep and narrow, and the hook on the end of it */
  P(H(0, .006, .130), H(0, .002, .205), .0300, .0245, hb, 11, .012, {tg: 6, s: [.78, 1, 1]}); P(H(0, .026, .140), H(0, .020, .215), .0085, .0080, hb, 11, .010, {tg: 6});
  P(H(0, .002, .205), H(0, -.006, .275), .0245, .0190, hb, 11, .012, {tg: 6, s: [.80, 1, 1]}); P(H(0, -.006, .275), H(0, -.030, .325), .0185, .0140, hb, 11, .010, {tg: 6, s: [.84, 1, 1]}); P(H(0, -.030, .325), H(0, -.073, .346), .0138, .0094, hb, 11, .006, {tg: 6}); P(H(0, -.073, .346), H(0, -.138, .330), .0094, .0010, hb, 11, .004, {tg: 6});
  /* its mouth: a roof, a black throat, and a lower half hung on two thin bones; no cheeks any more */
  P(H(0, -.010, .03), H(0, -.018, .25), .019, .010, hb, MON_GUM, .008, {s: [1, .6, 1]}); P(H(0, -.022, .030), H(0, -.030, -.030), .022, .022, SHRB.n3, MON_GUM, .010, {tg: 3});
  M(H(.052, -.006, -.006), H(.045, -.034, .034), .0105, .0110, jw, 0, .010, {tg: 2}); M(H(.045, -.034, .034), H(.025, -.046, .140), .0105, .0090, jw, 0, .008, {tg: 2});
  M(H(.025, -.046, .135), H(.009, -.043, .245), .0092, .0078, jw, 11, .008, {tg: 6}); P(H(0, -.043, .238), H(0, -.033, .302), .0100, .0018, jw, 11, .008, {tg: 6});
  P(H(0, -.046, .050), H(0, -.046, .200), .0190, .0070, jw, MON_GUM, .010, {s: [1, .42, 1]}); P(H(0, -.036, .06), H(.004, -.026, .175), .0085, .0055, jw, MON_GUM, .006); P(H(.004, -.026, .175), H(.010, -.033, .262), .0055, .0015, jw, MON_GUM, .004);   // the floor of it, and a thin tongue
  /* teeth: needles, no two alike, leaning back toward the throat; a second row stands inside the first. The shrike's own notch behind the hook has a long one */
  const tooth = (b, out, dn, L, r, n) => { const m = madd(b, norm([out * .30, dn, .16]), L * .55), q = madd(m, norm([out * .10, dn, -.34]), L * .50); P(madd(b, [0, dn, 0], -.006), m, r, r * .72, n, 11, .0012, {tg: 2}); P(m, q, r * .72, r * .12, n, 11, .0012, {tg: 2}) };
  for (const sd of [1, -1]) for (const upr of [1, 0]) for (let i = 0; i < 12; i++) { const t = i / 11, j = (rnd() - .5) * .006, b = upr ? H(sd * lerp(.030, .009, t), lerp(-.010, -.020, t), lerp(.072, .300, t) + j) : H(sd * lerp(.031, .008, t), -.038, lerp(.066, .282, t) + j), L = (upr && i == 10 ? .060 : .020 + .034 * rnd() ** 1.5) * (upr ? 1 : .86 * (.55 + .45 * min(1, t * 2.5))) * h; if (rnd() < .10) continue; tooth(b, sd * (.4 + rnd()), upr ? -1 : 1, L, .0036, upr ? hb : jw);
    if (upr && i < 9 && rnd() < .7) tooth(H(sd * lerp(.016, .006, t), -.014, lerp(.066, .250, t)), sd * .3, -1, L * .55, .0028, hb) }
  /* the corners of the mouth: cords and strips of skin still hold, all else is torn through */
  for (const sg of [1, -1]) for (let i = 0; i < 4; i++) { const z = .004 + i * .024, x = sg * (.055 - .005 * i); P(H(x, -.006, z), H(x * .96, -.020, z + .004 + .006 * i), .0052, .0030, hb, 0, .004, {tg: 1}); P(H(x * .96, -.020, z + .004 + .006 * i), H(x * .88, -.038, z + .010), .0030, .0052, jw, 0, .004, {tg: 1}) }
  P(H(0, -.046, .020), H(0, -.060, -.050), .018, .024, SHRB.n3, 0, .02, {hair: .9});
  return p;
}
const shrLump = (x, y, z) => { const w = monN3(x * 9 + 3, y * 7, z * 9), r = abs(monN3(x * 20 + w * 2, y * 11, z * 20 + 9) - .5); return (w - .5) * .012 + (.09 - min(.09, r)) * .022 + (monN3(x * 44 + 5, y * 44, z * 44) - .5) * .0045 };
const shrLumpHead = (x, y, z) => { const e = smooth(.022, .040, hypot(abs(x) - SHR_EYE[0], y - SHRJ.hea[1] - SHR_EYE[1], z - SHRJ.hea[2] - SHR_EYE[2])) * smooth(.36, .30, z); return e * ((monN3(x * 36, y * 36, z * 36) - .5) * .0045 + (monN3(x * 95 + 3, y * 95, z * 95) - .5) * .0022) };

/* ---------- building it, in slices of a few milliseconds (sculptDue, 19s). MS.shr: 1 enough to draw, 2 the fine parts too ---------- */
let shrP = null;
const shrikeBuild = () => shrP || (shrP = shrMake().catch(x => { shrP = null; oops('shrike', x) }));
const shrikeReady = () => MS.shr | 0;
/* a graphics card with few places for bones gets the 18 every creature has: the rest go with the bone they hang on */
const SHR_ON = b => b < 18 || CHNB >= BN ? b : b == SHRB.n2 || b == SHRB.n3 ? 3 : b < SHRB.fR ? 7 : b < SHRB.tL ? 10 : b == SHRB.tL ? 13 : 16;
async function shrMake() {
  sculptT = performance.now(); MS.shr = 0; for (const k in SHN) SHN[k] = null; shrPrograms(1);
  const lowQ = Q === QUAL.low, on = q => ({...q, thin: q.fin || (lowQ && q.bone >= SHRB.fL && q.bone < SHRB.n ? q.bone < SHRB.fR ? 1 : q.bone < SHRB.tL ? 2 : q.bone - 21 : 0), bone: SHR_ON(q.bone), fur: q.hair || 0}),   // (thin: quills, and in the coarse body fingers and toes: they would come apart in it. Made with the claws, those of one number together)
    body = shrBody().map(on), head = shrHeadParts().map(on), K = q => q.mat == 11 || q.mat == MON_EYE || q.thin;
  const J_ = q => q.bone == 17 && !K(q) && q.tg != 1,   // (the lower jaw by itself: in one skin with the head it was pulled out like dough as it opened)
    bS = body.filter(q => !K(q)), hS = head.filter(q => !K(q) && !J_(q)), jaw = head.filter(J_), B = await monMesh(bS, Q.res * 1.15, .06, false, shrLump), Hd = await monMesh(hS, Q === QUAL.high ? .0072 : .0088, .05, false, shrLumpHead);
  const groups = new Map(); for (const q of body.filter(K)) { const g = q.thin && q.mat != 11 ? 't' + q.thin : q.bone; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(q) }
  const merge = async (prs, r) => { const L = []; for (const pr of prs) if (pr.length) L.push(await monMesh(pr, r, .012, true)); let nv = 0, ni = 0; for (const m of L) { nv += m.nv; ni += m.idx.length } const by = new Uint8Array(nv * KITV), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0; for (const m of L) { by.set(m.bytes, v * KITV); for (const k of m.idx) ix[i++] = k + v; v += m.nv } return {va: monVAO(by, ix), n: ni, t: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT} };
  const claws = [...groups.values()], beak = head.filter(q => q.mat == 11 && q.tg == 6 && q.bone == 4), teeth = b => head.filter(q => q.mat == 11 && q.tg == 2 && q.bone == b), low = head.filter(q => q.mat == 11 && q.tg == 6 && q.bone == 17), eyes = head.filter(q => q.mat == MON_EYE), res = Q === QUAL.low ? .0072 : Q === QUAL.med ? .0055 : .0046;
  SHN.clawsC = await merge(claws, res * 1.25); SHN.mouthC = await merge([beak, low, eyes, jaw], res * 1.1); SHN.hair = await skinHairMesh([B, Hd], 1);
  for (const m of [B, Hd]) m.G = m.grad = null; SHN.body = B; SHN.head = Hd; shrPrograms(2); MS.shr = 1;
  if (lowQ) SHN.teeth = await merge([teeth(4), teeth(17)], .0044);   // (coarse ones: without any it is a stork)
  if (Q !== QUAL.low) { SHN.claws = await merge(claws, res * .80); const a = await merge([beak, low, eyes, jaw], res * .78), t = await merge([teeth(4), teeth(17)], Q === QUAL.high ? .0026 : .0031); SHN.mouth = a; SHN.teeth = t;
    const b = await monMesh(bS, Q.res * (Q === QUAL.high ? .72 : .86), .06, false, shrLump), h = await monMesh(hS, Q === QUAL.high ? .0048 : .0060, .05, false, shrLumpHead); for (const m of [b, h]) m.G = m.grad = null; SHN.bodyF = b; SHN.headF = h }
  MS.shr = 2;
}
