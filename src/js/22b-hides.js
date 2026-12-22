/* ===== Hiding places out in the woods (world-buildings.md "Hiding and line of sight") =====
   - hollow logs: a fallen giant, rotten out inside; you crawl in and lie along it;
   - rock shelters: a slab of rock fallen across two boulders, a low dark hole under it (a small cave);
   - thickets: the biggest bushes and bramble patches of the undergrowth; you crouch down inside.
   They are hiding places like the beds and wardrobes of the buildings (43b-bldg-play bldHideSpots): E tucks you in,
   the creature has to search them (50b-bldg-ai), and they hide you well but not for ever.
   Tents at the camps are one too. Spot keys: 'o<prop id>.<n>' for props, 'c<i>_<j>' for a camp's tent, 't<x*10>_<z*10>' for thickets (the undergrowth is the same on every client). */

/* a lump of rock: rockMesh's shape, scaled and turned, appended to m (normals bent for the scale) */
function hdRock(m, c, s, yaw, seed, ao = 1) {
  const src = rockMesh(seed, 3), R = rotYXZ(yaw, 0, 0), b = m.n;
  for (let i = 0; i < src.n; i++) {
    const o = i * 12, p = [src.v[o] * s[0], src.v[o + 1] * s[1], src.v[o + 2] * s[2]], n = norm([src.v[o + 3] / s[0], src.v[o + 4] / s[1], src.v[o + 5] / s[2]]);
    m.vt(add(c, m3v(R, p)), m3v(R, n), src.v[o + 6] * s[0], src.v[o + 7] * s[2], src.v[o + 8] * ao, 0, L.ROCK);
  }
  for (const k of src.i) m.i.push(k + b);
}
/* a hollow log, lying along z: bark outside, rotten heartwood inside (dark toward the middle), split ends, moss */
function hlogMesh() {
  const m = new Mesh(), r = rng(91), Lh = 1.85, R0 = .56, Ri = .41, cy = .5, n = 10, s = r() * 9;
  const pts = [], rad = [], rin = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([.05 * sin(t * 4 + s), cy + .04 * sin(t * 3 + s), -Lh + 2 * Lh * t]); rad.push(R0 * (1 - .1 * t)); rin.push(Ri * (1 - .1 * t)) }
  m.tube(pts, rad, 16, L.OAK, {ur: 3, vs: .35, flare: (t, a) => 1 + .07 * sin(a * 3 + s + t * 4) + .04 * sin(a * 7 + t * 17)});
  /* the inside: the same tube, smaller, its normals turned in, darker the deeper you look */
  const b = m.n;
  m.tube(pts, rin, 14, L.DEAD, {ur: 2, vs: .5, ao: t => .18 + .7 * pow(abs(t - .5) * 2, 1.5), flare: (t, a) => 1 + .08 * sin(a * 5 + t * 9) * (a > PI ? .4 : 1)});
  for (let i = b; i < m.n; i++) for (let k = 3; k < 6; k++) m.v[i * 12 + k] *= -1;
  /* the two ends: a ring of split, jagged wood between the bark and the hollow */
  for (const e of [0, n]) {
    const c = pts[e], ro = rad[e], ri = rin[e], z = c[2], dz = e ? 1 : -1, k0 = m.n, S = 16;
    for (let q = 0; q <= S; q++) {
      const a = q / S * TAU, j = .03 * sin(a * 9 + e) + (r() - .5) * .04;
      m.vt([c[0] + cos(a) * ro * .98, c[1] + sin(a) * ro * .98, z + j], [0, 0, dz], .5 + cos(a) * .48, .5 + sin(a) * .48, .9, 0, L.RINGS);
      m.vt([c[0] + cos(a) * ri, c[1] + sin(a) * ri, z - dz * (.05 + r() * .08)], [0, 0, dz], .5 + cos(a) * .3, .5 + sin(a) * .3, .5, 0, L.RINGS);
    }
    for (let q = 0; q < S; q++) { const a = k0 + q * 2; m.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  }
  /* moss on the top and the old stubs of branches */
  for (let i = 0; i < 7; i++) { const z = (r() - .5) * 2 * (Lh - .3), a = PI / 2 + (r() - .5) * 1.1; box(m, [cos(a) * (R0 - .02), cy + sin(a) * (R0 - .02), z], [.18 + r() * .14, .02, .25 + r() * .3], rotYXZ(0, 0, a - PI / 2), L.MOSS, {us: 1}) }
  for (let i = 0; i < 3; i++) { const z = (r() - .5) * 2 * (Lh - .5), a = r() * PI, p = [cos(a) * R0 * .9, cy + sin(a) * R0 * .9, z], d = norm([cos(a), sin(a) + .3, (r() - .5) * .6]); m.tube([p, madd(p, d, .25 + r() * .3)], [.07, .045], 6, L.OAK, {ur: 1, cap: L.RINGS}) }
  /* a bed of leaf litter inside */
  box(m, [0, .1, 0], [Ri * .75, .02, Lh - .05], I3, L.LITTER, {us: 1});
  return m;
}
/* a rock shelter: two boulders, one behind, a slab fallen across them; a low dark hollow under it */
function shelterMesh() {
  const m = new Mesh(), r = rng(92);
  hdRock(m, [-1.05, .45, -.05], [.72, .9, 1.25], .3, 17);
  hdRock(m, [1.02, .4, .05], [.66, .82, 1.15], -.2, 23);
  hdRock(m, [0, .5, -1.05], [1.35, .8, .55], .05, 31, .7);
  hdRock(m, [.05, 1.36, -.12], [1.6, .36, 1.38], .1, 41);
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 1.3 + r() * 1.1; hdRock(m, [cos(a) * d, .05, sin(a) * d * .8 + .3], [.15 + r() * .2, .1 + r() * .12, .15 + r() * .2], r() * 6, 50 + i) }
  /* the floor in there: dry dirt and old leaves, darker deeper in */
  box(m, [0, .02, -.15], [.55, .02, .8], I3, L.DIRT, {us: .6, ao: .45});
  box(m, [.1, .045, .2], [.4, .01, .45], rotYXZ(.3, 0, 0), L.LITTER, {us: 1, ao: .6});
  return m;
}
PT.hlog = {mesh: hlogMesh, r: 2, clear: 2.6, col: [[0, 0, .6, 1.85, 1.06, 1]], hides: [[0, .14, .75, 0, 'prone', .9, 1.4]]};
PT.shelter = {mesh: shelterMesh, r: 2.2, clear: 3.2, col: [[0, -.1, 1.6, 1.3, 1.72, 1]], hides: [[0, .06, -.05, 0, 'crouch', .87, 1.75]]};
const HIDE_PROPS = ['hlog', 'shelter'];
/* placed with the rest of the props (22-props buildProps): logs in the woods, shelters by the rock outcrops */
function propHidePlace(spot, put, free, R) {
  for (let k = 0; k < 16; k++) { const s = spot(50, WORLD_R - 80, 2.6); if (s) put('hlog', s[0], s[1], R() * TAU) }
  let n = 0;
  for (const C of ROCKC) {
    if (n >= 9 || R() < .35) continue;
    const a = R() * TAU, d = C.r + 3.5, x = C.x + cos(a) * d, z = C.z + sin(a) * d;
    if (free(x, z, 2.4)) { put('shelter', x, z, a + PI + (R() - .5) * .6); n++ }   /* its mouth away from the outcrop */
  }
  for (; n < 6; n++) { const s = spot(80, WORLD_R - 80, 3); if (s) put('shelter', s[0], s[1], R() * TAU) }
}
/* hiding places round (x, z) within r: in the props, and in the thick of the undergrowth */
function propHides(x, z, r) {
  const out = [];
  for (const P of PROPS) {
    const T = PT[P.k]; if (!T.hides || abs(P.x - x) > r + 3 || abs(P.z - z) > r + 3) continue;
    T.hides.forEach((h, i) => { const [hx, hz] = pW(P, h[0], h[2]); out.push({B: null, P, p: [hx, P.y + h[1], hz], yaw: P.yaw + h[3], pose: h[4], cov: h[5], out: h[6], k: P.k, s: 'o' + P.id + '.' + i}) });
  }
  /* the camps' tents: crawl in under the canvas (26-cloth) */
  for (const r_ of REGL) if (r_.t == 'camp' && r_.h != null && abs(r_.x - x) < r + 4 && abs(r_.z - z) < r + 4) {
    const [hx, hz] = toW(r_, 0, -.2);
    out.push({B: null, p: [hx, r_.h + .04, hz], yaw: r_.yaw, pose: 'prone', cov: .62, out: 1.75, k: 'tent', s: 'c' + r_.i + '_' + r_.j});
  }
  /* thickets: the big bushes and bramble patches (20-world tile: [type, x, y, z, size, ...]) */
  if (typeof tile == 'function' && r < 40) {
    for (let i = floor((x - r) / TL); i <= floor((x + r) / TL); i++) for (let j = floor((z - r) / TL); j <= floor((z + r) / TL); j++) {
      for (const o of tile(i, j).o) {
        if (!(o[0] == 2 && o[4] > 1.12 || o[0] == 7 && o[4] > .86)) continue;
        if (abs(o[1] - x) > r || abs(o[3] - z) > r || bldFoot(o[1], o[3], .5)) continue;
        out.push({B: null, p: [o[1], o[2] + .02, o[3]], yaw: hsh(round(o[1] * 10), round(o[3] * 10), 190) * TAU, pose: 'crouch', cov: o[0] == 7 ? .74 : .7, out: 1.1, k: 'thicket', s: 't' + round(o[1] * 10) + '_' + round(o[3] * 10)});
      }
    }
  }
  return out;
}
/* a spot named over the network (or remembered) back into a spot */
function propSpotOf(s) {
  if (s[0] == 'o') { const [id, i] = s.slice(1).split('.').map(Number), P = PROPS[id]; if (!P) return null; return propHides(P.x, P.z, 1).find(h => h.s == s) || null }
  const [a, b] = s.slice(1).split('_').map(Number);
  if (s[0] == 'c') { const r_ = reg(a, b); return r_ ? propHides(r_.x, r_.z, 2).find(h => h.s == s) || null : null }
  return propHides(a / 10, b / 10, 1.5).find(h => h.s == s) || null;
}
