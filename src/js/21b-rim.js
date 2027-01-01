/* ===== The rim itself: the broken lip of the cliff at the end of the world =====
   21-layout shapes the land (rimR, rimDist, the drop); this file dresses the last few metres so it looks like a cliff
   and not like a map that stops: slabs of rock that jut out over the drop, boulders wedged in the face below, roots
   that hang from the torn earth, and a dead tree here and there leaning out. Everything comes from the match seed. */

/* does this chunk touch the rim (and the first of the drop)? */
function rimNear(cx, cz) {
  const x = (cx + .5) * CH, z = (cz + .5) * CH; return abs(hypot(x, z) - WORLD_R) < CH * .71 + 34;
}
/* the ground needs a finer mesh there than rolling land does, on every quality: the rock of the lip (21c) lies on it */
const rimGrid = d => d < 105 ? 64 : 32;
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
    const Rl = rimR(ca * WORLD_R, sa * WORLD_R), li = Rl + rimAt(rimLine().inn, a), r = Rl + rimAt(rimLine().out, a), y = hFeat(ca * r, sa * r, 1), at = (e, R = r) => [ca * (R + e), sa * (R + e)];
    const wet = waterAt(...at(-1)) != null || waterAt(...at(-5)) != null, road = maskAt(...at(-3), 2) > .3;
    const hs_ = d => hFeat(cos(a + d / WORLD_R) * (r - 1), sin(a + d / WORLD_R) * (r - 1), 1), steep = abs(hs_(2.5) - hs_(-2.5)) / 5;
    /* the lip: flat broken slabs, bedded in the ground, their front half over nothing (not where the rim runs steeply down: a
       ladder of shelves; and on the whole ground behind a notch in the edge, never perched on what is left between two) */
    if (h(1) < .42 && !wet && steep < .16 + .12 * h(12) && r - li < 1.7) {
      const s = .7 + 1.4 * h(4) * h(4), [x, z] = at(-.55 + .5 * h(5), li), K = [s * (.9 + .6 * h(6)), (.16 + s * (.2 + .2 * h(7))) * (road ? .5 : 1), s * (.8 + .5 * h(8))], yw = h(9) * TAU, y0 = hFeat(x, z, 1);
      if (inC(x, z)) { const p = { x, z, y: y0 - K[1] * (.5 + .2 * h(10)), k: K, yaw: yw, v: floor(h(11) * 3), c: cos(yw), s: sin(yw), big: 1 }; c.rocks.push(p); c.ymax = max(c.ymax, p.y + K[1]) }
    }
    /* the face: here and there a boulder still wedged in it, more than half sunk in the rock */
    if (h(20) < .3 && !wet) {
      const dn = 2.2 + 20 * h(23) * h(23), s = .6 + 1.1 * h(24), [x, z] = at(rimFace(a, dn) - s * (.6 + .25 * h(25)));
      if (inC(x, z)) D.rocks.push({ x, z, y: y - dn, k: [s * (.8 + .6 * h(26)), s * (.7 + .8 * h(28)), s * (.8 + .4 * h(30))], yaw: h(32) * TAU, v: floor(h(34) * 3) });
    }
    /* roots, out of the torn earth under the edge and down */
    if (h(40) < .3 && !wet && !road) for (let i = 0; i < 3; i++) {
      const b = a + (h(41 + i) - .5) * 1.5, dn = .35 + 1.1 * h(44 + i), X = norm([cos(b), -dn, sin(b)]), Z = norm(cross(X, [0, 1, 0])), Y = cross(Z, X), d0 = .2 + .35 * h(50 + i), [x, z] = at(rimFace(a, d0) - .3 * h(47 + i) - .05);
      if (inC(x, z)) D.roots.push({ x, z, y: y - d0, q: m3q([...X, ...Y, ...Z]), len: 1.1 + 1.6 * h(53 + i), sd: h(59 + i) });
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
  return null;   // (the dome stands there now: 21e, owner messages 447 and 448)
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
/* how much of the ground is bare stone; all of it where the broken lip (21c) begins, so the two are one rock */
float rimStone(vec2 p,float n){if(uRimA.y<=0.)return 0.;float e=rimE(p);return max(smoothstep(-24.,-3.,e+(n-.5)*26.),smoothstep(-15.,-8.,e));}`;
/* the bare stone there, seen from above: rock at two scales turned against each other (one alone repeats), dark as the forest
   floor it comes out of, with gravel in its hollows and drifts of dirt. Needs uA, uN, uNo. G: the way the ground faces; ao is
   darkened, N gets the facing with its grain. Shared by the ground (30-render) and the rock of the lip (21c) */
const RIM_ROCK = `vec3 rimRock(vec2 p,vec3 G,inout float ao,out vec3 N){
 float v=texture(uNo,p*.017+.3).r,w=texture(uNo,p*.071).g,z=texture(uNo,p*.23+.6).b;vec2 a=mat2(.86,.51,-.51,.86)*p*.105,b=mat2(.34,-.94,.94,.34)*p*.47,g=p*.62;
 vec4 A1=texture(uA,vec3(a*1.5,20.)),N1=texture(uN,vec3(a*1.5,20.)),A2=texture(uA,vec3(b*.9,20.)),N2=texture(uN,vec3(b*.9,20.)),A3=texture(uA,vec3(g,17.)),N3=texture(uN,vec3(g,17.)),A4=texture(uA,vec3(g*1.2,5.));
 vec3 c=mix(A1.rgb*A1.rgb,A2.rgb*A2.rgb,.55)*(.30+.55*smoothstep(.34,.68,v))*(.65+.7*w);vec2 t=(N1.xy*2.-1.)*.75+mat2(.34,.94,-.94,.34)*(N2.xy*2.-1.)*.6;float o=N1.a*mix(1.,N2.a,.6);
 float kg=smoothstep(.50,.66,w*.55+z*.35+(N3.b-.5)*.35+(.5-N1.b)*.3),kd=smoothstep(.50,.63,v*.45+z*.3+w*.25+(.5-N2.b)*.25);
 c=mix(c,A4.rgb*A4.rgb*vec3(.95,.9,.85)*(.6+.7*z),kd);c=mix(c,A3.rgb*A3.rgb*(.35+.35*v),kg);t=mix(t*(1.-.6*kd),N3.xy*2.-1.,kg*.8);o=mix(o,N3.a,kg*.8);
 ao*=o;N=normalize(G+vec3(t.x,0.,t.y)*.9);return c*.82;}`;
function rimUniforms(LU, cam) {
  const d = hypot(cam[0], cam[2]);
  if (d < WORLD_R - 330) { LU.uRimA = [0, 0]; return }
  const a = atan2(cam[2], cam[0]), st = 17 / WORLD_R, R = new Float32Array(17);
  for (let i = 0; i < 17; i++) { const b = a + (i - 8) * st; R[i] = rimR(cos(b) * WORLD_R, sin(b) * WORLD_R) }
  LU.uRimA = [a, st]; LU.uRimR = R;
}
