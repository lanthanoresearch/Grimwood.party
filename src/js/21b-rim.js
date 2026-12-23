/* ===== The rim itself: the broken lip of the cliff at the end of the world =====
   21-layout shapes the land (rimR, rimDist, the drop); this file dresses the last few metres so it looks like a cliff
   and not like a map that stops: slabs of rock that jut out over the drop, boulders wedged in the face below, roots
   that hang from the torn earth, and a dead tree here and there leaning out. Everything comes from the match seed. */

/* where the ground gives way, on the ray at angle a: [distance from the middle, height of the last ground] */
function rimLip(a) {
  const c = cos(a), s = sin(a), R = rimR(c * WORLD_R, s * WORLD_R);
  let r = R - 6, h = terrainH(c * r, s * r);
  for (; r < R + 7; r += .3) { const n = terrainH(c * (r + .3), s * (r + .3)); if (h - n > .7) break; h = n }
  return [r, h];
}
/* does this chunk touch the rim (and the first of the drop)? */
function rimNear(cx, cz) {
  const x = (cx + .5) * CH, z = (cz + .5) * CH; return abs(hypot(x, z) - WORLD_R) < CH * .71 + 34;
}
/* a sheer edge needs a finer mesh than rolling ground, on every quality, or its lip looks folded from paper */
const rimGrid = d => d < 105 ? 64 : 32;
/* the ground's mesh is a square grid, and a sheer drop cut out of one is a staircase: of each row of points that crosses
   the lip, the nearest is moved onto it (terrainMesh, 20-world). null: this one stays where it is */
function rimSnap(x, z, st) {
  const e = rimDist(x, z); if (e < -8 || e > 8) return null;
  let j = rimJ(x, z, e) - .05; if (abs(j) > st * 1.6) return null;
  let X = x, Z = z;
  for (let i = 0; i < 2; i++) {
    const gx = (rimJ(X + .2, Z) - rimJ(X - .2, Z)) / .4, gz = (rimJ(X, Z + .2) - rimJ(X, Z - .2)) / .4, g = gx * gx + gz * gz;
    if (!i && abs(j) > .5 * st * max(abs(gx), abs(gz))) return null;
    X -= j * gx / g; Z -= j * gz / g; j = rimJ(X, Z) - .05;
  }
  return hypot(X - x, Z - z) < st * .72 ? [X, Z] : null;
}
/* which way the ground faces there: as the land just behind it does, so the edge is crisp */
function rimN(x, z) { const r = hypot(x, z), X = x - x / r * 1.6, Z = z - z / r * 1.6; return norm([terrainH(X - .6, Z) - terrainH(X + .6, Z), 1.2, terrainH(X, Z - .6) - terrainH(X, Z + .6)]) }
/* called once for each chunk as it is made (20-world chunk()): the slabs are rocks like any other (you can stand on
   them, they cast shadows); what sits further down is only drawn (c.rim, drawn by rimBatches) */
function rimChunk(c) {
  if (!rimNear(c.cx, c.cz)) return;
  const ox = c.cx * CH, oz = c.cz * CH, inC = (x, z) => x >= ox && z >= oz && x < ox + CH && z < oz + CH;
  const N = 2600, st = TAU / N, a0 = atan2(oz + CH / 2, ox + CH / 2), w = ceil(CH * .75 / WORLD_R / st), k0 = round(a0 / st), D = c.rim = { rocks: [], roots: [] };
  for (let q = k0 - w; q <= k0 + w; q++) {
    const k = (q + N) % N, h = i => hsh(k, 41, 130 + i), a = (q + h(0)) * st, ca = cos(a), sa = sin(a);
    if (h(1) > .62 && h(2) > .6 && h(3) > .4) continue;
    const mx = ca * WORLD_R, mz = sa * WORLD_R;
    if (mx < ox - 40 || mz < oz - 40 || mx > ox + CH + 40 || mz > oz + CH + 40) continue;
    const [r, y] = rimLip(a), at = e => [ca * (r + e), sa * (r + e)];
    const wet = waterAt(...at(-1)) != null || waterAt(...at(-5)) != null, road = maskAt(...at(-3), 2) > .3;
    /* the lip: flat broken slabs, half in the ground and half over nothing (not where the rim runs steeply down: a ladder of shelves) */
    const hs_ = d => terrainH(cos(a + d / WORLD_R) * (r - 1.5), sin(a + d / WORLD_R) * (r - 1.5)), steep = abs(hs_(2.5) - hs_(-2.5)) / 5;
    if (h(1) < .62 && !wet && steep < .22 + .2 * h(12)) {
      const s = .7 + 1.5 * h(4) * h(4), [x, z] = at(-.25 + .5 * h(5)), K = [s * (.9 + .6 * h(6)), (.14 + s * (.2 + .2 * h(7))) * (road ? .5 : 1), s * (.8 + .5 * h(8))], yw = h(9) * TAU;
      if (inC(x, z)) { const p = { x, z, y: y - K[1] * (.42 + .2 * h(10)), k: K, yaw: yw, v: floor(h(11) * 3), c: cos(yw), s: sin(yw), big: 1 }; c.rocks.push(p); c.ymax = max(c.ymax, p.y + K[1]) }
    }
    /* the face: boulders and ribs of rock wedged in it, down to where the dark takes over */
    for (let i = 0; i < 2; i++) if (h(20 + i) < .8) {
      const dn = i ? 9 + 22 * h(22) : 1.6 + 6 * h(23); let e = 0; while (e < 6 && y - terrainH(...at(e)) < dn) e += .3;
      const s = (i ? 1.5 : .8) + 1.7 * h(24 + i), [x, z] = at(e - s * .35);
      if (inC(x, z)) D.rocks.push({ x, z, y: y - dn, k: [s * (.8 + .5 * h(26 + i)), s * (.9 + .9 * h(28 + i)), s * (.8 + .4 * h(30 + i))], yaw: h(32 + i) * TAU, v: floor(h(34 + i) * 3) });
    }
    /* roots, out of the broken edge and down */
    if (h(40) < .3 && !wet && !road) for (let i = 0; i < 3; i++) {
      const b = a + (h(41 + i) - .5) * 1.5, dn = .35 + 1.1 * h(44 + i), X = norm([cos(b), -dn, sin(b)]), Z = norm(cross(X, [0, 1, 0])), Y = cross(Z, X), [x, z] = at(-.5 + .3 * h(47 + i));
      if (inC(x, z)) D.roots.push({ x, z, y: y - .22 - .3 * h(50 + i), q: m3q([...X, ...Y, ...Z]), len: 1.1 + 1.6 * h(53 + i), sd: h(59 + i) });
    }
  }
}
/* a bare root, a metre long along +X: it crooks and droops as it goes, thinner roots splitting off it */
function rimRootMesh() {
  const r = rng(733), m = new Mesh();
  const root = (p, d, l, w, dep) => {
    const P = [p], R = [w], n = dep ? 4 : 7;
    for (let i = 1; i <= n; i++) {
      d = norm([d[0] + (r() - .5) * .5, d[1] - .13 - .1 * r(), d[2] + (r() - .5) * .7]);
      p = madd(p, d, l / n); P.push(p); R.push(w * (1 - i / n * .86));
      if (dep < 2 && i > 1 && i < n && r() < .75) root(p, norm([d[0], d[1] + (r() - .6) * .8, d[2] + (r() < .5 ? -1 : 1) * (.5 + r() * .7)]), l * (.34 + .25 * r()), w * .5, dep + 1);
    }
    m.tube(P, R, dep ? 3 : 6, L.OAK, { ur: 1, vs: 1.4 });
  };
  root([-.12, .03, 0], [1, .1, 0], 1.15, .042, 0);
  return m;
}
/* a dead tree near the lip, leaning out over the drop (treeAt, 20-world): [size, which tree, facing, lean], or null */
function rimLean(i, j, x, z, e) {
  if (e < -10 || e > -5.5 || hsh(i, j, 151) > .2) return null;
  return [.34 + .3 * hsh(i, j, 152), [9, 12, 13, 2][floor(hsh(i, j, 153) * 4)], atan2(x, z) + (hsh(i, j, 154) - .5) * .9, .24 + .3 * hsh(i, j, 155)];
}
/* the drawing: into the frame's instance batches (34-world-render) */
function rimBatches(vis, cam, fr, list) {
  const rk = [[], [], []], rt = [];
  for (const c of vis) if (c.rim && c.d < 190) {
    for (const r of c.rim.rocks) if (inFr(fr, r.x, r.y, r.z, 4) && hypot(r.x - cam[0], r.z - cam[2]) < 150) rk[r.v].push(r);
    for (const r of c.rim.roots) if (inFr(fr, r.x, r.y, r.z, 3) && hypot(r.x - cam[0], r.z - cam[2]) < 70) rt.push(r);
  }
  rk.forEach((a, v) => a.length && list(MS.rock[v][1], () => { for (const r of a) push(r.x, r.y, r.z, 1, qY(r.yaw), r.k[0], r.k[1], r.k[2], frac(r.x)) }));
  if (rt.length) list(MS.rimRoot || (MS.rimRoot = rimRootMesh().build()), () => { for (const r of rt) push(r.x, r.y, r.z, 1, r.q, r.len, r.len, r.len, r.sd) });
}
/* the ground turns to stone over the last twenty metres: the shader needs to know where the rim runs, so it gets the
   rim's radius at a few angles round the camera (uRimR) and draws straight lines between them */
const RIM_GLSL = `uniform float uRimR[17];uniform vec2 uRimA;
float rimE(vec2 p){if(uRimA.y<=0.)return -1e3;float a=atan(p.y,p.x)-uRimA.x;a-=6.2831853*floor(a/6.2831853+.5);a=clamp(a/uRimA.y+8.,0.,15.999);int i=int(a);return length(p)-mix(uRimR[i],uRimR[i+1],fract(a));}
float rimStone(vec2 p,float n){return uRimA.y<=0.?0.:smoothstep(-24.,-3.,rimE(p)+(n-.5)*26.);}`;
function rimUniforms(LU, cam) {
  const d = hypot(cam[0], cam[2]);
  if (d < WORLD_R - 330) { LU.uRimA = [0, 0]; return }
  const a = atan2(cam[2], cam[0]), st = 17 / WORLD_R, R = new Float32Array(17);
  for (let i = 0; i < 17; i++) { const b = a + (i - 8) * st; R[i] = rimR(cos(b) * WORLD_R, sin(b) * WORLD_R) }
  LU.uRimA = [a, st]; LU.uRimR = R;
}
