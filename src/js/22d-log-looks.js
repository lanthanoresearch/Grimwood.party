/* ===== What a fallen tree is made of (drawn by natBatch, 22c) =====
   A trunk with bark at its true size, swollen and dented; one end snapped off in splinters, the other torn out of the ground
   with the crown of roots it stood on, earth and stones still between them; stubs where limbs broke off; moss that grows
   over the top in patches with ragged edges.
   Units: across, 1 is the trunk's radius at the root end; along (z), the trunk runs from -.5 to .5. */

/* a broken end: long pale splinters round the rim, a torn hollow between them. at(z): the trunk's middle there; r its
   radius; k turns a length in radii into one along z; d: +1 at the far end */
function splinterEnd(m, R, c, r, k, sides, n) {
  const b = m.n, J = []; for (let s = 0; s < sides; s++) J.push(.08 + R() ** 2 * .5);
  const ring = (q, z, L) => { for (let s = 0; s <= sides; s++) { const a = s / sides * TAU, j = J[s % sides]; m.vt([c[0] + cos(a) * r * q, c[1] + sin(a) * r * q, c[2] + z(j) * k], [cos(a) * (q > .8 ? .9 : -.4), sin(a) * (q > .8 ? .9 : -.4), q > .8 ? .3 : .8], s / sides * 2, q * .7, q > .8 ? .9 : .45 + .3 * q, 0, L) } };
  ring(1, () => -.05, n); ring(.95, j => .15 + j, n); ring(.66, j => .05 + j * .55, L.DEAD); ring(.3, j => -.35 + j * .3, L.DEAD);
  for (let i = 0; i < 3; i++) for (let s = 0; s < sides; s++) { const a = b + i * (sides + 1) + s, d = a + sides + 1; m.i.push(a, a + 1, d, a + 1, d + 1, d) }
  /* and long thin ones that stayed standing */
  for (let i = 0; i < 11; i++) { const a = R() * TAU, q = .35 + .55 * R(), h = .35 + 1.1 * R() ** 2, w = .07 + .07 * R(), p = [c[0] + cos(a) * r * q, c[1] + sin(a) * r * q, c[2] - .1 * k], ln = (R() - .5) * .14; m.tube([p, [p[0] + ln * .5, p[1] + ln * .3, p[2] + h * .55 * k], [p[0] + ln, p[1] + ln * .7, p[2] + h * k]], [w, w * .6, .006], 4, L.DEAD, { ur: 1, vs: .6 }) }
  const e = m.vt([c[0], c[1], c[2] - .3 * k], [0, 0, 1], .5, .5, .35, 0, L.DEAD); for (let s = 0; s < sides; s++) { const a = b + 3 * (sides + 1) + s; m.i.push(a, a + 1, e) }
}
/* one root: it wanders off along d, sinking, forking, down to threads */
function rootTo(m, R, p, d, r, l, g, lo) {
  const n = lo ? 3 : g > 1 ? 7 : g ? 5 : 3, P = [p], W = [r]; let q = p, e = norm(d);
  for (let i = 1; i <= n; i++) {
    e = norm(add(e, [(R() - .5) * .75, (R() - .56) * .6, (R() - .5) * .6])); q = madd(q, e, l / n); P.push(q); W.push(r * (1 - .9 * (i / n) ** .8) * (.88 + .24 * R()) + .012);
    if (g && i < n && !lo && R() < (g > 1 ? .75 : .6)) { const s = norm(cross(e, [R() - .5, R() - .5, R() - .5])); rootTo(m, R, q, madd(s, e, .75), W[i] * .72, l * (.3 + .35 * R()), g - 1) }
  }
  m.tube(P, W, lo ? 4 : g > 1 ? 7 : g ? 5 : 3, L.OAK, { ur: 1, vs: .75, ao: t => .62 + .38 * min(1, t * 2.5) });
}
function logMeshes(M) {
  const N = 1 / 26;   /* one radius along the trunk, for one about 9 m long and .35 thick */
  const trunk = (seed, layer, n, sides) => m => {
    const R = rng(seed), s = R() * 9, pts = [], rad = [], kn = Array.from({ length: 6 }, () => [R(), R() * TAU, .1 + .12 * R()]);
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([.09 * sin(t * 6 + s), .05 * sin(t * 5 + s), (t - .5) * 14]); rad.push(1 - .25 * t) }
    /* flutes that run from the roots up into the trunk, dents, and swellings where limbs were; as thick on average as it is solid */
    m.tube(pts, rad, sides, layer, { ur: 3, vs: layer == L.DEAD ? .6 : 1.05, flare: (t, a) => { let f = 1 + .42 * exp(-t * 26) * (.75 + .25 * sin(a * 5 + s)) + .07 * exp(-t * 5) * sin(a * 5 + s) + .075 * n2(cos(a) * 1.3 + 7 + s, sin(a) * 1.3 + t * 17) + .03 * sin(a * 7 + t * 23); for (const [T, A, h] of kn) f += h * exp(-(((t - T) * 26) ** 2)) * max(0, cos(a - A)) ** 3; return f } });
    if (sides > 8) splinterEnd(m, R, pts[n], .74, N * 14, sides, layer);
    for (let i = 0; i < m.n; i++) m.v[i * 12 + 2] /= 14;
  };
  M('nt_l0', trunk(11, L.OAK, 24, 15)); M('nt_l1', trunk(12, L.DEAD, 24, 15)); M('nt_l2', trunk(13, L.PINE, 24, 15)); M('nt_lf', trunk(11, L.OAK, 5, 7));
  /* the crown of roots: thick ones out to the sides and down, a few stumps of roots on top that people step past; earth, held
     in lumps between them, and the stones that came up with it */
  const crown = lo => m => {
    const R = rng(27), lump = (c, s, sd, L_, uv) => { const [v, f] = icosphere(lo ? 1 : 2), b = m.n; v.forEach(p => { const k = .72 + .62 * n3(p[0] * 1.7 + sd, p[1] * 1.7 + 3, p[2] * 1.7) + .2 * n3(p[0] * 5 + sd, p[1] * 5, p[2] * 5); m.vt([c[0] + p[0] * s[0] * k, c[1] + p[1] * s[1] * k, c[2] + p[2] * s[2] * k], p, (p[0] + p[2]) * uv, (p[1] - p[2]) * uv, .5 + .4 * clamp(p[1] * .5 + .5), 0, L_) }); f.forEach(t => m.i.push(t[0] + b, t[1] + b, t[2] + b)) };
    lump([0, .1, -.12], [1.4, 1.35, .34], 17, L.DIRT, .8); lump([0, -.35, -.35], [1.55, 1.15, .5], 1, L.DIRT, .7); lump([-1.15, -.75, -.3], [.8, .75, .45], 5, L.DIRT, .5); lump([1.2, -.7, -.35], [.85, .7, .42], 9, L.DIRT, .5); lump([.15, -1.2, -.3], [1.2, .8, .5], 13, L.DIRT, .6);
    if (!lo) for (let i = 0; i < 6; i++) { const a = PI * (1 + R()), q = .9 + R() * .7; lump([cos(a) * q * 1.2, sin(a) * q * .8, -.55 - R() * .2], [.17 + R() * .1, .14, .14], i * 3, L.STONE, .3) }
    const n = lo ? 7 : 11; for (let i = 0; i < n; i++) { const a = PI * (.93 + 1.14 * i / (n - 1)) + (R() - .5) * .28, c = cos(a), s = sin(a), r = .36 + R() * .2; rootTo(m, R, [c * .55, s * .5, .1 - R() * .25], [c * 1.1, s * .75 + .12, -.38 - R() * .35], r, 2 + R() * 1.7, 2, lo) }
    for (let i = 0; i < 4; i++) { const a = PI * (.16 + .68 * (i + R() * .5) / 3.6); rootTo(m, R, [cos(a) * .6, sin(a) * .55, .05], [cos(a) * .9, sin(a) * .22, -.8], .2 + R() * .1, .65 + R() * .5, 1, lo) }
    /* threads hanging out of the earth */
    if (!lo) for (let i = 0; i < 16; i++) { const a = PI * (.95 + 1.1 * R()), q = .7 + R() * .8; rootTo(m, R, [cos(a) * q, sin(a) * q * .8, -.6], [cos(a) * .4, -.5 - R() * .4, -.5], .035, .5 + R() * .6, 0) }
  };
  M('nt_rt', crown(0)); M('nt_rf', crown(1));
  /* what is left of a limb: thick at the trunk, snapped off, the break pale and split */
  M('nt_st', m => { const R = rng(33), p = [[0, -.12, 0], [.02, .22, .02], [.05, .55, .0], [.03, .85, .04]], b = m.n; m.tube(p, [.17, .115, .1, .088], 8, L.OAK, { ur: 1, vs: 1.6, flare: (t, a) => 1 + .9 * exp(-t * 8) + .12 * sin(a * 3 + t * 5) });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R() * .4, q = add(p[3], [cos(a) * .05, -.03, sin(a) * .05]), h = .07 + .22 * R() * R(); m.tube([q, add(q, [cos(a) * .015, h, sin(a) * .015])], [.045, .004], 4, L.DEAD, { ur: 1, vs: 1.4 }) } });
  /* moss: a skin that comes out of the bark where it is thick and goes back into it where it thins out: no edge to see */
  M('nt_ms', m => { const n = 18, k = 14, b = m.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
    const z = i / n - .5, a = (j / k - .5) * 2.7, d = hypot(z * 2.05, a / 1.3), h = 1.02 - d ** 2.2 + .55 * n2(z * 9 + 4, a * 2.1 + 2) + .3 * n2(z * 23, a * 5.5), r = .93 + .17 * smooth(-.1, .75, h) + .025 * n2(z * 40, a * 9);
    m.vt([sin(a) * r, cos(a) * r, z], [sin(a), cos(a), 0], a * .55, z * 2.2, .55 + .45 * smooth(0, .5, h), 0, L.MOSS) }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = b + i * (k + 1) + j, c = a + k + 1; m.i.push(a, c, a + 1, a + 1, c, c + 1) } });
}
