/* ===== The Skinwalker: the sculpt of its true form (docs/work/skinwalker-body.md) =====
   A huge hulking beast of no kind anybody knows, dead for a long time and still going (owner message 345): a mountain of
   shoulder and hump over sunken hips, the right shoulder higher than the left; the ribcage broken open at the left with
   darkness behind the ribs; dried hide sunk onto bone and sinew, torn into tatters that hang; long, thick front arms with
   broken claws; a long heavy skull whose lips have gone and whose jaw hangs crooked. Roots have grown into its back.
   Distance-field parts at 1/MK of its living size on the joints SKINJ (11g), stood upright as the other monsters are, made
   into meshes by monMesh (19s). Tags for its shader (19x): 1 sinew, 2 bare or nearly bare bone, 3 the dark inside, 5 root,
   6 claw. hair: how much matted hair roots here. */
const SKIN_HS = 1.26;   // the head's parts are laid out this much smaller than it is
const SKN = {};   // its meshes: body, head (coarse), bodyF, headF (fine), claws, clawsC, mouth, mouthC, hair; man, manF (19wm)

function skinParts() {
  const p = [], P = (a, b, ra, rb, bone, mat, k, o = {}) => p.push({a, b, ra, rb, bone, mat, k, ...o}), f = v => [-v[0], v[1], v[2]];
  /* mirrored; the right arm sits higher (SKIN_UP) */
  const MB = b => b >= 5 && b < 8 || b >= 11 && b < 14 ? b + 3 : b == SKB.flL ? SKB.flR : b >= SKB.fL && b < SKB.fR ? b + 8 : b;
  const up = (b, v) => b >= 5 && b < 8 || b >= SKB.fL && b < SKB.fR ? [v[0], v[1] + SKIN_UP, v[2]] : v;
  const M = (a, b, ra, rb, bone, mat, k, o = {}) => { P(a, b, ra, rb, bone, mat, k, o); P(up(bone, f(a)), up(bone, f(b)), ra, rb, MB(bone), mat, k, o) };
  return {p, P, M, MB, up, f};
}
function skinBody() {
  const {p, P, M, MB, up, f} = skinParts(), J = SKINJ, rnd = rng32(311);
  /* ---- the trunk ---- */
  P([0, 1.05, -.03], [0, 1.18, -.08], .165, .16, 0, 0, .08, {s: [1.2, 1, .85]});
  P([0, 1.16, -.10], [0, 1.44, -.12], .118, .19, 1, 0, .1, {s: [1.25, 1, .72]});                       // a belly with nothing in it
  P([0, 1.52, -.08], [0, 1.88, -.12], .32, .37, 2, 0, .12, {s: [1.2, 1, .95]});                      // the great barrel of the chest
  M([.10, 1.29, -.17], [.25, 1.16, -.05], .035, .028, 0, 0, .05, {tg: 2}); M([.25, 1.16, -.05], [.22, 1.06, .09], .028, .022, 0, 0, .05, {tg: 2});  // the pelvis stands out of the hide
  /* the hump: over the right shoulder more than the left */
  P([-.05, 1.76, -.34], [-.09, 2.07, -.36], .25, .31, 2, 0, .12, {hair: .9});
  P([-.24, 1.94, -.28], [-.40, 2.16, -.15], .24, .25, 2, 0, .1, {hair: .85});
  P([.16, 1.84, -.24], [.32, 1.98, -.12], .19, .17, 2, 0, .1, {hair: .7});
  M([.20, 1.70, -.12], [.34, 1.50, -.10], .17, .10, 2, 0, .09);                                      // what is left of the back's wide muscle
  M([.12, 1.86, .16], [.40, 1.93, .06], .11, .11, 2, 0, .06);                                         // the breast, hanging from the collar bones
  M([.06, 1.96, .13], [.44, 2.03, .05], .034, .028, 2, 0, .03, {tg: 2});
  /* ---- the open side ---- */
  P([.0, 1.55, -.02], [.0, 1.82, -.05], .23, .24, 2, MON_GUM, .05, {sub: 1, tg: 3, s: [1.1, 1, 1]});
  P([.36, 1.50, .09], [.35, 1.66, .13], .145, .125, 2, MON_GUM, .035, {sub: 1, tg: 3, s: [1.3, 1, 1]});
  P([.20, 1.42, .20], [.16, 1.58, .26], .10, .13, 2, MON_GUM, .035, {sub: 1, tg: 3});
  P([-.40, 1.50, .02], [-.40, 1.60, .05], .07, .065, 2, MON_GUM, .02, {sub: 1, tg: 3, s: [1.5, 1, 1]});
  /* the ribs: across the hole they are bare, some of them broken off; elsewhere they stand up under the hide */
  const arc = (sg, i, t) => { const y0 = 1.95 - i * .066, w = sin((i + 1) / 8 * PI), rx = .345 + .065 * w, rz = .30 + .045 * w; return [sg * rx * sin(t), y0 + .10 * (t / 2.7) ** 1.4 - .05 * cos(t), -.095 + rz * cos(t)] };
  for (let i = 0; i < 8; i++) for (const sg of [1, -1]) {
    let t0 = .30 + (i > 4 ? (i - 4) * .30 : 0), brk = 0; if (sg > 0 && (i == 3 || i == 5)) { t0 = i == 3 ? 1.05 : 1.55; brk = 1 }
    const n = 7, wob = () => (rnd() - .5) * .012, k_ = sg > 0 ? .024 : .019;
    let a = arc(sg, i, t0);
    for (let k = 0; k < n; k++) { const b = arc(sg, i, t0 + (2.75 - t0) * (k + 1) / n); b[1] += wob(); const r = k_ * (1 - .25 * abs(k - 3) / 3); P(a, b, brk && !k ? .009 : r, r, 2, 0, .014, {tg: 2}); a = b }
  }
  P([.015, 1.50, .235], [0, 1.90, .19], .030, .038, 2, 0, .03, {tg: 2});
  /* the shoulder blades: plates under the hide whose upper edges break the line of the back */
  M([.17, 2.04, -.40], [.34, 1.66, -.38], .050, .030, 2, 0, .06, {tg: 2, hair: .4}); M([.17, 2.04, -.40], [.42, 2.02, -.14], .036, .03, 2, 0, .05, {tg: 2, hair: .4});
  /* the spine, along the back's own surface: knobs over the hips, long broken spurs of bone through the hump */
  const back = (y, x = 0) => { let z = -.9; for (let it = 0; it < 60; it++) { const d = sdAll(p, x, y, z); if (d < .001) break; z += d * .85 } return z };
  const SP = Array.from({length: 17}, (_, i) => { const y = 1.10 + i * .062; return [y, back(y, -.012)] });
  SP.forEach(([y, z], i) => {
    const b = y < 1.24 ? 0 : y < 1.5 ? 1 : 2/* (the topmost too: they stand on the hump, and swung up like a mast when the neck hung down) */, h = smooth(1.45, 1.85, y) * smooth(2.12, 1.98, y), L = .03 + h * (.055 + .075 * rnd()), r = .024 + .008 * h, lean = (rnd() - .5) * .05;
    P([-.012, y, z + .02], [-.012 + lean, y - .02 - .05 * h, z - L], r, r * (.35 + .4 * rnd()), b, 0, .022, {tg: 2, hair: h > .3 ? .5 : 0});
    M([.0, y, z + .012], [.05, y - .012, z + .02], .017, .013, b, 0, .02, {tg: 2});
  });
  /* ---- the neck: thick at the root, cords standing out of it, a dewlap of dry hide under it ---- */
  P([-.02, 1.96, -.06], [0, 2.13, .14], .20, .15, 3, 0, .1, {hair: .8});
  P([0, 2.12, .13], [0, 2.27, .27], .15, .118, SKB.n2, 0, .07, {hair: .6});
  M([.10, 1.98, .15], [.085, 2.20, .30], .036, .026, 3, 0, .03, {tg: 1}); M([.05, 1.93, .19], [.04, 2.17, .32], .022, .02, 3, 0, .03, {tg: 1});
  M([.13, 2.10, .02], [.09, 2.28, .23], .035, .026, SKB.n2, 0, .03, {tg: 1});
  /* ---- the arms: like tree trunks, sinew and bone under hide ---- */
  M([.50, 1.99, -.02], [.56, 1.84, -.03], .215, .20, 5, 0, .08, {hair: .45});
  M([.55, 1.86, -.02], [.685, 1.42, -.08], .172, .118, 5, 0, .06);
  M([.58, 1.76, .06], [.665, 1.46, .0], .085, .060, 5, 0, .05);
  M([.60, 1.80, -.12], [.70, 1.40, -.17], .085, .058, 5, 0, .05, {hair: .5});
  M([.66, 1.90, -.02], [.72, 1.50, -.03], .034, .022, 5, 0, .03, {tg: 1});
  M([.73, 1.33, -.16], [.735, 1.27, -.21], .056, .038, 6, 0, .03, {tg: 2}); M([.735, 1.27, -.21], [.75, 1.36, -.32], .028, .007, 6, 0, .012, {tg: 2});  // the elbow, and a splinter of bone out of it
  M([.72, 1.31, -.10], [.775, 1.00, -.03], .112, .128, 6, 0, .06);
  M([.775, 1.00, -.03], [.83, .62, .02], .128, .088, 6, 0, .06);
  M([.76, 1.24, -.18], [.83, .70, -.05], .040, .030, 6, 0, .03, {tg: 2, hair: .75});                         // the ridge of the forearm's bone, with a mane of its own
  for (let i = 0; i < 4; i++) { const q = -.7 + i * .55, c = cos(q), s = sin(q); M([.775 + .115 * c, 1.08, -.03 + .115 * s], [.83 + .078 * c, .64, .02 + .078 * s], .021, .015, 6, 0, .016, {tg: 1}) }
  M([.83, .63, .02], [.845, .555, .03], .080, .085, 7, 0, .04);
  M([.845, .56, .035], [.875, .42, .06], .088, .098, 7, 0, .05, {s: [.66, 1, 1.25]});
  /* four fingers, each as thick as a person's wrist, and a thumb: joints like knots, claws broken to different lengths */
  SKIN_FIN.forEach((F, i) => {
    const {a, b, c, l} = F, q = SKB.fL + i * 2, d = norm(sub(c, b));
    M([.852, .555, .035 + (i - 1.5) * .03], a, .040, .042, 7, 0, .03); M(a, a, .049 * l, .049 * l, 7, 0, .018, {tg: i & 1 ? 2 : 0});
    M(a, b, .040 * l, .034 * l, q, 0, .016); M(b, b, .040 * l, .040 * l, q, 0, .014, {tg: i == 0 || i == 2 ? 2 : 0}); M(b, c, .033 * l, .028 * l, q + 1, 0, .012);
    for (const sg of [1, -1]) {
      const L = [.17, .125, .19, .15][i] * (sg > 0 ? 1 : [.8, 1.45, .55, 1.1][i]), m1 = madd(add(c, [-.012, 0, .004]), d, L * .5), e = madd(add(c, [-.05, 0, .012]), d, L), mv = v => sg > 0 ? v : up(5, f(v)), qq = sg > 0 ? q + 1 : MB(q + 1), stub = L < .12;
      P(mv(madd(c, d, -.012)), mv(m1), .027 * l, .020 * l, qq, 11, .008, {tg: 6}); P(mv(m1), mv(e), .020 * l, stub ? .012 : .0025, qq, 11, .006, {tg: 6});
    }
  });
  { const a = [.80, .50, .12], b = [.765, .39, .175], c = [.735, .30, .20]; M([.835, .56, .07], a, .050, .042, 7, 0, .03); M(a, b, .038, .032, 7, 0, .015); M(b, b, .036, .036, 7, 0, .012, {tg: 2}); M(b, c, .030, .025, 7, 0, .012);
    M(c, [.72, .235, .205], .024, .017, 7, 11, .008, {tg: 6}); M([.72, .235, .205], [.725, .165, .20], .017, .0025, 7, 11, .006, {tg: 6}) }
  /* ---- the hind legs: heavy at the haunch, bone below the knee ---- */
  M([.16, 1.06, -.06], [.20, .92, -.05], .145, .135, 11, 0, .08);
  M([.18, 1.02, .0], [.275, .68, .125], .150, .098, 11, 0, .07);
  M([.20, .92, -.12], [.27, .70, -.02], .085, .058, 11, 0, .06, {hair: .3});
  M([.29, .655, .205], [.29, .60, .205], .058, .052, 12, 0, .03, {tg: 2});
  M([.29, .62, .165], [.29, .28, -.07], .052, .040, 12, 0, .04, {tg: 2});
  M([.285, .67, .10], [.29, .47, .0], .078, .045, 12, 0, .06); M([.29, .45, -.05], [.29, .28, -.175], .024, .022, 12, 0, .02, {tg: 1});
  M([.29, .40, -.035], [.29, .28, -.11], .035, .045, 12, 0, .04);
  M([.29, .29, -.14], [.29, .25, -.22], .046, .028, 13, 0, .03, {tg: 2}); M([.29, .24, -.10], [.295, .10, .05], .066, .066, 13, 0, .05, {s: [1.1, 1, 1]});
  for (let i = 0; i < 4; i++) {
    const x = .225 + i * .05, q = (i - 1.5) * .03, L = i == 0 ? .8 : 1, a = [x, .075, .06], b = [x + q, .055, .06 + .10 * L], c = [x + q * 1.4, .042, .06 + .18 * L];
    M(a, b, .036, .031, 13, 0, .02); M(b, b, .034, .034, 13, 0, .012, {tg: 2}); M(b, c, .029, .024, 13, 0, .012);
    const cl = .06 + .05 * rnd(); M(c, [c[0] + q * .2, .022, c[2] + cl * .6], .021, .015, 13, 11, .008, {tg: 6}); M([c[0] + q * .2, .022, c[2] + cl * .6], [c[0] + q * .3, .004, c[2] + cl], .015, .003, 13, 11, .006, {tg: 6});
  }
  /* ---- torn hide: sheets that hang from the edges of the hole, the belly, the throat and the elbows (they point the way down is when
     it goes on all fours) ---- */
  const rag = (a, b, w, bone, n = 3, th = .017) => { for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * w, L = .55 + .75 * rnd(), a2 = [a[0], a[1] + u, a[2]], e = add(a2, mul(sub(b, a), L)); e[1] += (rnd() - .5) * w; const m = mix3(a2, e, .55); m[0] += (rnd() - .5) * .03;
    for (const [s, t, r0, r1] of [[a2, m, 1, .8], [m, e, .8, .12]]) { const S = [th / (w * .62), 1, 1]; P(s, [s[0] + (t[0] - s[0]) / S[0], t[1], t[2]], w * .62 * r0, w * .62 * r1, bone, 0, .012, {s: S}) } } };
  rag([.315, 1.47, .17], [.24, 1.38, .46], .075, SKB.flL, 4); rag([-.29, 1.42, .14], [-.23, 1.34, .36], .07, SKB.flR, 3);
  rag([.10, 1.33, .05], [.08, 1.24, .28], .07, 1, 3); rag([-.12, 1.26, .03], [-.10, 1.18, .24], .06, 1, 2);
  rag([.05, 2.05, .27], [.035, 1.98, .50], .06, SKB.dew, 3); rag([-.06, 2.12, .32], [-.05, 2.06, .49], .05, SKB.dew, 2);
  M([.72, 1.22, -.20], [.75, 1.02, -.24], .05, .012, 6, 0, .02, {s: [.36, 1, 1]});
  /* ---- roots that have grown through the hide of the hump and the high shoulder, and out of the hole ---- */
  const root = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) P(pts[i], pts[i + 1], r * (1 - i / pts.length * .7), r * (1 - (i + 1) / pts.length * .7), pts[i].b ?? 2, 0, .008, {tg: 5}) };
  for (let q = 0; q < 7; q++) {
    let x = -.38 + .12 * q + .05 * rnd(), y = 1.62 + .30 * rnd(), pts = [];
    for (let i = 0; i < 7; i++) { const z = back(y, x); pts.push([x, y, z + (i == 0 ? .03 : -.004 - .012 * rnd())]); x += (rnd() - .5) * .09; y += .035 + .03 * rnd() }
    root(pts, .013 + .007 * rnd());
  }
  root([[.20, 1.60, .10], [.33, 1.66, .20], [.42, 1.60, .17], [.45, 1.50, .24]], .014); root([[.25, 1.80, .05], [.38, 1.78, .16], [.42, 1.70, .24], [.40, 1.62, .33]], .011);
  root([[-.20, 2.10, -.42], [-.24, 2.12, -.54], [-.21, 2.18, -.62]], .014); root([[-.08, 1.94, -.50], [-.02, 1.92, -.61], [-.05, 1.96, -.68]], .012);
  return p;
}

/* the head, round the head joint; the jaw is bone 17 */
function skinHeadParts() {
  const {p, P, M} = skinParts(), h0 = SKINJ.hea, H = (x, y, z) => [x + h0[0], y + h0[1], z + h0[2]], hb = 4, jw = 17, rnd = rng32(97);
  P(H(0, -.07, -.13), H(0, .01, -.02), .118, .110, SKB.n2, 0, .06, {hair: .6});
  P(H(0, .050, -.05), H(0, .062, .09), .112, .100, hb, 0, .06, {s: [1.08, .92, 1], hair: .35});
  P(H(0, .155, -.11), H(-.004, .150, .10), .020, .012, hb, 0, .03, {tg: 2});
  /* the brow: a shelf of bone, one side broken in */
  P(H(.015, .115, .150), H(.108, .085, .115), .032, .022, hb, 0, .035, {tg: 2}); P(H(-.015, .115, .150), H(-.112, .076, .110), .030, .026, hb, 0, .035, {tg: 2});
  /* the long upper jaw, hide only at its root */
  P(H(0, .032, .12), H(0, .004, .36), .088, .058, hb, 0, .05, {s: [1.05, .90, 1]});
  M(H(.058, .0, .14), H(.040, -.020, .375), .040, .033, hb, 0, .03, {tg: 2});
  P(H(0, .092, .14), H(.004, .062, .28), .026, .014, hb, 0, .02, {tg: 2});
  P(H(.004, .036, .405), H(0, .060, .295), .027, .018, hb, MON_GUM, .010, {sub: 1, tg: 3});                      // where a nose was
  P(H(.002, .014, .39), H(0, .044, .33), .006, .006, hb, 0, .004, {tg: 2});
  /* cheekbones like handles, nothing under them */
  M(H(.094, .022, .150), H(.132, .012, .030), .022, .017, hb, 0, .025, {tg: 2}); M(H(.132, .012, .030), H(.112, .03, -.05), .017, .016, hb, 0, .025, {tg: 2});
  M(H(.100, -.035, .120), H(.108, -.025, .03), .034, .030, hb, 0, .02, {sub: 1}); M(H(.125, .080, .03), H(.128, .070, -.02), .032, .026, hb, 0, .03, {sub: 1});
  /* eyes far back in holes much too big for them */
  M(H(.078, .050, .185), H(.062, .050, .125), .037, .030, hb, MON_GUM, .012, {sub: 1, tg: 3});
  M(H(.058, .049, .124), H(.058, .049, .124), .0130, .0130, hb, MON_EYE, .001);
  M(H(.054, -.036, .14), H(.034, -.050, .380), .016, .013, hb, MON_GUM, .01); P(H(0, -.028, .12), H(0, -.044, .36), .040, .026, hb, MON_GUM, .01);
  /* teeth: long, yellow, some gone, a few grown the wrong way */
  const row = (side, upper) => {
    const n = upper ? 11 : 10;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), base = upper ? mix3(H(.017, -.052, .392), H(.058, -.040, .150), t ** .9) : mix3(H(.016, -.098, .366), H(.062, -.074, .150), t ** .9);
      if (upper ? (side > 0 ? i == 4 || i == 8 : i == 6) : (side > 0 ? i == 5 : i == 3 || i == 7)) { rnd(); continue }
      const fang = i == 1 || i == 2 && side < 0, L = (fang ? .105 + .05 * rnd() : (.030 + .050 * rnd()) * (1 - .35 * t)) * (upper ? 1 : .9), r = (fang ? .0145 : .0085 + .0040 * rnd());
      const dir = norm([.5 * (rnd() - .35), upper ? -1 : 1, (.25 - .2 * t) + (rnd() - .5) * .6]), q = madd(base, dir, L), at = v => [v[0] * side, v[1], v[2]], m = add(mix3(base, q, .5), [.004, 0, .006]);
      P(at([base[0], base[1] + (upper ? .010 : -.010), base[2]]), at(m), r, r * .8, upper ? hb : jw, 11, .002); P(at(m), at(q), r * .8, L < .035 ? r * .4 : .0012, upper ? hb : jw, 11, .002);
    }
  };
  row(1, 1); row(-1, 1); row(1, 0); row(-1, 0);
  /* the lower jaw: a heavy bow of bone with a few rags of hide */
  M(H(.108, .002, .0), H(.096, -.090, .06), .028, .034, jw, 0, .03, {tg: 2}); M(H(.096, -.090, .06), H(.056, -.122, .21), .034, .031, jw, 0, .03, {tg: 2}); M(H(.056, -.122, .21), H(.020, -.124, .355), .031, .030, jw, 0, .03, {tg: 2});
  P(H(0, -.126, .350), H(0, -.124, .370), .030, .027, jw, 0, .03, {tg: 2}); for (const [x, z, L] of [[.030, .335, .16], [-.034, .325, .12]]) { P(H(x * 1.2, -.11, z), H(x * 2.7, -.035, z + .03), .021, .016, jw, 11, .004); P(H(x * 2.7, -.035, z + .03), H(x * 2.4, L - .085, z + .025), .016, .0015, jw, 11, .004) }   // two tusks, one broken
  M(H(.056, -.090, .16), H(.020, -.108, .355), .014, .012, jw, MON_GUM, .01); P(H(0, -.108, .10), H(.006, -.098, .30), .028, .014, jw, MON_GUM, .02);
  /* the sinews that still hold it */
  for (const sg of [1, -1]) for (let i = 0; i < 4; i++) { const z = .015 + i * .028, x = sg * (.106 - .008 * i), y = -.045 - .006 * i; if (sg > 0 && i == 2) continue;
    P(H(x, .012, z + .01), H(x * .98, y, z), .010, .0055, hb, 0, .006, {tg: 1}); P(H(x * .98, y, z), H(x * .90, -.085 - .008 * i, z + .02), .0055, .009, jw, 0, .006, {tg: 1}) }
  P(H(0, -.08, -.02), H(0, -.105, .13), .050, .028, SKB.n2, 0, .04);
  /* what is left of its ears: a torn rag on one side, a hole on the other */
  P(H(.108, .088, -.050), H(.108 + .035 / .4, .110, -.115), .034, .010, hb, 0, .02, {s: [.4, 1, 1]}); P(H(.138, .125, -.095), H(.138, .125, -.095), .016, .016, hb, 0, .004, {sub: 1});
  P(H(-.112, .085, -.06), H(-.122, .085, -.06), .018, .015, hb, MON_GUM, .01, {sub: 1, tg: 3});
  /* the crown split open once, long ago */
  P(H(-.05, .150, .06), H(-.075, .115, -.07), .010, .007, hb, MON_GUM, .008, {sub: 1, tg: 3});
  /* all of it as big as it is to be, about the joint */
  const S = v => mix3(h0, v, SKIN_HS); for (const q of p) { q.a = S(q.a); q.b = S(q.b); q.ra *= SKIN_HS; q.rb *= SKIN_HS; q.k *= SKIN_HS }
  return p;
}
/* the lie of dried hide: big sunken folds, cords and knots; bone stays smoother (its own cracks are the shader's) */
const skinLump = (x, y, z) => { const w = monN3(x * 6 + 3, y * 6, z * 6), r = abs(monN3(x * 11 + w * 2, y * 7, z * 11 + 9) - .5); return (w - .5) * .034 + (.09 - min(.09, r)) * .040 + (monN3(x * 30 + 5, y * 30, z * 30) - .5) * .008 };
const skinLumpHead = (x, y, z) => { const e = smooth(.022, .045, hypot(abs(x) - .06 * SKIN_HS, y - SKINJ.hea[1] - .049 * SKIN_HS, z - SKINJ.hea[2] - .118 * SKIN_HS)); return e * ((monN3(x * 22, y * 22, z * 22) - .5) * .008 + (monN3(x * 60 + 3, y * 60, z * 60) - .5) * .0045) };

/* ---------- building it: slices of a few milliseconds while people wait (sculptDue, 19s) ---------- */
let skinP = null;
/* MS.skin: 1 there is enough to draw, 2 the fine parts for close up are there too */
/* (its person stands on the people's own joints: a night that starts before they are there has it built right after them, 12-human) */
const skinBuild = () => !HUMLAND ? (MS.skinW = 1, null) : skinP || (skinP = skinMake().catch(x => { skinP = null; oops('skinwalker', x) }));
/* a graphics card with few places for bones gets the 18 every creature has: the rest go with the bone they hang on */
const SKIN_ON = b => b < 18 || CHNB >= BN ? b : b == SKB.n2 || b == SKB.dew ? 3 : b < SKB.fR ? 7 : b < SKB.flL ? 10 : 2;
async function skinMake() {
  sculptT = performance.now(); for (const k in SKN) SKN[k] = null; SKR = null;
  skinPrograms(1);
  const on = q => ({...q, bone: SKIN_ON(q.bone), fur: q.hair || 0}), body = skinBody().map(on), head = skinHeadParts().map(on), K = q => q.mat == 11 || q.mat == MON_EYE;
  const bS = body.filter(q => !K(q)), hS = head.filter(q => !K(q));
  const B = await monMesh(bS, Q.res * 1.6, .1, false, skinLump), Hd = await monMesh(hS, Q === QUAL.high ? .0105 : .013, .1, false, skinLumpHead);
  const res = Q === QUAL.low ? .0085 : Q === QUAL.med ? .0062 : .005, groups = new Map();
  for (const q of body.filter(K)) { const g = q.bone; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(q) }
  const merge = async (prs, r) => {
    const L = []; for (const pr of prs) if (pr.length) L.push(await monMesh(pr, r, .015, true));
    let nv = 0, ni = 0; for (const m of L) { nv += m.nv; ni += m.idx.length } const by = new Uint8Array(nv * KITV), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, i = 0; for (const m of L) { by.set(m.bytes, v * KITV); for (const k of m.idx) ix[i++] = k + v; v += m.nv } const va = monVAO(by, ix); await skinInto(va, by, nv, KITV, .005); return {va, n: ni, t: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT};
  };
  const claws = [...groups.values()], mouth = [head.filter(q => q.mat == 11 && q.bone == 4), head.filter(q => q.mat == 11 && q.bone == 17), head.filter(q => q.mat == MON_EYE)];
  const man = await skinManMake(), into = async m => { await skinInto(m.va, m.bytes, m.nv, KITV); return m };   // 19wm: the person, and where each point goes to become it
  SKN.clawsC = await merge(claws, res * 2.2); SKN.mouthC = await merge(mouth, res * 1.7);
  SKN.hair = await skinHairMesh([B, Hd]);
  SKN.body = await into(B); SKN.head = await into(Hd); for (const m of [B, Hd]) m.G = m.grad = null;
  skinPrograms(2); MS.skin = 1;
  await skinManFine(man);
  if (Q !== QUAL.low) {
    SKN.claws = await merge(claws, res * 1.35); SKN.mouth = await merge(mouth, res * 1.1);
    const b = await monMesh(bS, Q.res * (Q === QUAL.high ? 1.12 : 1.25), .1, false, skinLump), h = await monMesh(hS, Q === QUAL.high ? .0076 : .0092, .1, false, skinLumpHead);
    for (const m of [b, h]) m.G = m.grad = null; await into(b); await into(h); SKN.bodyF = b; SKN.headF = h;
  }
  SKNG = null; MS.skin = 2;
}

/* what hair it has left: matted locks over the hump, the nape, the forearms and in patches; dry leaves and twigs caught in it.
   Cards as people's hair is (HAIRV), each on its root's bones; the longest first, so that a prefix is what is seen from afar */
async function skinHairMesh(meshes, shr) {
  const rnd = rng32(5150), dens = Q === QUAL.low ? .5 : Q === QUAL.med ? .8 : 1, S = [];
  const sd = q => { let d = 9, m_ = null; for (const m of meshes) { const e = m.G(q[0], q[1], q[2]); if (e < d) { d = e; m_ = m } } return [d, m_] };
  for (const m of meshes) {
    const f = new Float32Array(m.bytes.buffer), i8 = new Int8Array(m.bytes.buffer), u8 = m.bytes, FW = KITV / 4, hd = m === meshes[1];
    for (let i = 0; i < m.nv; i++) {
      if (!(i & 63) && sculptDue()) await sculptRest();
      const o = i * KITV, x = f[i * FW], y = f[i * FW + 1], z = f[i * FW + 2], fur = m.fur[i]; if (fur < .22 || u8[o + 18] == 3) continue;
      /* it grows in patches; between them the hide is bare */
      const pt = monN3(x * 5.5 + 40, y * 5.5, z * 5.5), th = lerp(.72, .34, fur); if (pt < th && !(shr && fur > .8)) continue;
      const arm = u8[o + 24] >= 5 && u8[o + 24] < 11, leaf = !shr && rnd() < .018; if (rnd() > (shr && fur > .8 ? .8 * dens : .42 * dens * smooth(th, th + .10, pt))) continue;
      const n = norm([i8[o + 12], i8[o + 13], i8[o + 14]]), L = leaf ? .035 + .03 * rnd() : (shr ? (y < 1.2 ? .07 + .10 * rnd() : .07 + .17 * rnd() * rnd()) : arm ? .10 + .10 * rnd() : hd ? .06 + .08 * rnd() : .10 + .20 * rnd() * rnd() + .06 * rnd()) * (.7 + .5 * fur);
      /* on all fours its belly (+z) is down: the hair falls that way over the flanks, and back along the spine */
      const fall = shr ? n[2] > .1 && y < 1.4 ? [n[0] * .5, -1, .12] : [n[0] * .4, -.55, -.8] : arm ? [0, -1, -.35] : [n[0] * .3, -.75, .55], seg = leaf ? 1 : L > .13 ? 4 : 3; let d = norm(madd(madd(fall, n, .75), [rnd() - .5, rnd() - .5, rnd() - .5], .7)), q = madd([x, y, z], n, -.006); const pts = [q];
      for (let k = 1; k <= seg; k++) { d = norm(madd(madd(d, fall, .30), [rnd() - .5, rnd() - .5, rnd() - .5], .35)); q = madd(q, d, L / seg); const [e, mm] = sd(q), of = .008 + .012 * k / seg; if (e < of && mm) { const g = mm.grad(q[0], q[1], q[2]); q = madd(q, g, of - e) } pts.push(q) }
      const st = norm(cross(d, n)), side = norm(madd(mul(st, 1), n, (rnd() - .5) * 1.2)), loose = rnd() < .45;
      S.push({pts, side, n, L, w: leaf ? L * .6 : (loose ? .030 : .017) * (.7 + .7 * rnd()), col: loose ? 3 : 1 + floor(rnd() * 2), leaf, b: [0, 1, 2, 3].map(k => u8[o + 24 + k]), g: [0, 1, 2, 3].map(k => u8[o + 20 + k]), r: floor(rnd() * 250) - 125});
    }
  }
  for (const s of S) s.o = -s.L * (.6 + .8 * rnd()) - (s.leaf ? .05 : 0); S.sort((a, b) => a.o - b.o);
  let nv = 0, ni = 0; for (const s of S) { nv += s.pts.length * 2; ni += (s.pts.length - 1) * 6 }
  const root = new Float32Array(nv * 3), buf = new ArrayBuffer(nv * HAIRV), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), FW = HAIRV / 4, big = nv > 65535, idx = big ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, ii = 0;
  for (const s of S) {
    const P = s.pts, m = P.length;
    for (let k = 0; k < m; k++) {
      const t = k / (m - 1), d = norm(sub(P[min(m - 1, k + 1)], P[max(0, k - 1)])), w = s.w * (s.leaf ? 1 : 1 - .75 * t ** 1.6);
      for (let e = 0; e < 2; e++) {
        const q = madd(P[k], s.side, (e - .5) * w), o = v * HAIRV; root.set(P[0], v * 3); f[v * FW] = q[0]; f[v * FW + 1] = q[1]; f[v * FW + 2] = q[2];
        for (let j = 0; j < 3; j++) { i8[o + 12 + j] = s.n[j] * 127; i8[o + 32 + j] = d[j] * 127 } i8[o + 15] = (.45 + .55 * t) * 127; i8[o + 35] = s.r; u8[o + 16] = s.leaf ? 31 : 30; u8[o + 19] = 255;
        for (let j = 0; j < 4; j++) { u8[o + 20 + j] = s.g[j]; u8[o + 24 + j] = s.b[j] } u8[o + 28] = e * 255; u8[o + 29] = round(t * 255); u8[o + 30] = s.col * 85; u8[o + 31] = round(t * 255); v++;
      }
      if (k < m - 1) { const a = v - 2; idx[ii++] = a; idx[ii++] = a + 1; idx[ii++] = a + 2; idx[ii++] = a + 1; idx[ii++] = a + 3; idx[ii++] = a + 2 }
    }
  }
  const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, HAIRV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, HAIRV, 24); at(5, 4, gl.UNSIGNED_BYTE, true, 28); at(9, 4, gl.BYTE, true, 32);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
  if (!shr) await skinInto(va, u8, nv, HAIRV, .004, root);/* (the Shrike turns into nobody, and without a Skinwalker there is no person to measure against: its body was never finished) */ return {va, n: ni, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT};
}
