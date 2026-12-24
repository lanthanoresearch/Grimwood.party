/* ===== Low branches: real, visible branches a person can reach, grab and break off =====
   Each tree may carry a few low branches (dead lower limbs on pines, low limbs on bare trees).
   They are drawn as their own instances, so breaking one simply stops drawing it.
   Branch ids use the same "X_Z" key form as rocks: GONE holds them, takeRock() removes them,
   so the existing world-change sync (the 'rk' event and the full-state R list) carries them to every client. */

const BR_KIND = { CON: 0, BARE: 1, LEAF: 2 };

/* how many reachable branches a species carries, and of which kind */
function brPlan(sp, h) {
  const T = TREES[sp];
  if (T.dead == 2) return [0, 0];                                 // short broken snags: nothing to reach
  if (sp == 10 || sp == 14) return [1 + floor(h * 3.2), BR_KIND.CON];   // pine skeletons: dead limbs all the way down
  if (T.dead) return [h < .45 ? 1 : h < .62 ? 2 : 0, BR_KIND.BARE];
  if (sp == 7 || sp == 8) return [h < .25 ? 1 : 0, BR_KIND.LEAF];
  if (sp == 6) return [0, 0];
  return [h < .4 ? 1 : h < .52 ? 2 : 0, BR_KIND.CON];             // living pines keep a few dead lower limbs
}

/* the branches of every tree in a chunk (only those within reach of the ground) */
function treeBranches(c) {
  const out = []; c.stb = [];   // (stb: the stumps of those already broken off)
  for (const t of c.trees) {
    if (t.r < .12) continue;
    const [n, kind] = brPlan(t.sp, hsh(t.i, t.j, 81));
    const TK = trunkOf(t);
    for (let k = 0; k < n; k++) {
      const q = (u) => hsh(t.i, t.j, 82 + k * 7 + u);
      const phi = q(0) * TAU, len = (kind == BR_KIND.CON ? 1.0 : .9) + q(1) * (kind == BR_KIND.LEAF ? .7 : 1.1);
      const pitch = kind == BR_KIND.CON ? -.22 + q(2) * .3 : .05 + q(2) * .35;
      const d = norm([sin(phi) * cos(pitch), sin(pitch), cos(phi) * cos(pitch)]);
      const gh = 1.45 + q(3) * .7;                       // wanted grab height above the ground
      const gx0 = t.x + d[0] * len * .5, gz0 = t.z + d[2] * len * .5;
      const ground = terrainH(gx0, gz0);
      let hb = ground + gh - d[1] * len * .45 - t.y;      // base height on the trunk, above the tree's foot
      hb = clamp(hb, .9, 2.8);
      const tq = trunkAt(TK, trunkAtY(TK, t.y + hb));     // the trunk leans and bends: on it, where it really is (45-climb)
      const base = [tq.c[0] + d[0] * tq.r * .85, t.y + hb, tq.c[2] + d[2] * tq.r * .85];
      const grab = madd(base, d, len * .45);
      const h = grab[1] - terrainH(grab[0], grab[2]);
      if (h < 1.2 || h > 2.3) continue;
      if (out.some(b => b.tree === t && abs(wrapA(b.phi - phi)) < .7)) continue;
      const id = rkey({ x: grab[0], z: grab[2] });
      /* orientation: +X along the branch, a random roll so they do not all look alike */
      const X = d, Zh = norm(cross(X, [0, 1, 0])), Yh = cross(Zh, X), ro = (q(4) - .5) * 1.4;
      const Y = add(mul(Yh, cos(ro)), mul(Zh, sin(ro))), Z = cross(X, Y);
      (GONE.has(id) ? c.stb : out).push({ id, tree: t, kind, base, grab, dir: d, len, h, phi, th: .03 * len + .01, q: m3q([...X, ...Y, ...Z]), sd: q(5) });
    }
  }
  return out;
}

/* Branches within r metres of pos that a person can reach, nearest first.
   Each: {id, tree, pos:[x,y,z] grab point, dir:[x,y,z] unit vector from trunk outward, len, h: grab height above ground,
          base:[x,y,z] where it leaves the trunk, thick: radius at the base, kind:'branch'|'limb'} */
function branchesNear(pos, r) {
  const out = [];
  solids(pos[0], pos[2], r + 3, c => {
    for (const b of c.br) {
      const d = dist(b.grab, pos);
      if (d < r) out.push({ id: b.id, tree: b.tree, pos: [...b.grab], dir: [...b.dir], len: b.len, h: b.h, base: [...b.base], thick: b.th, kind: 'branch', d, of: b });
    }
    for (const b of c.limbs) {
      const g = [(b.x + b.ex) / 2, b.y, (b.z + b.ez) / 2], d = dist(g, pos);
      if (d < r) out.push({ id: b.id, tree: b.tree, pos: g, dir: [sin(b.a), 0, cos(b.a)], len: b.l, h: b.y - terrainH(g[0], g[2]), base: [b.x, b.y, b.z], thick: .034 * b.l, kind: 'limb', d });
    }
  });
  return out.sort((a, b) => a.d - b.d);
}

/* the upper side of a branch as it is drawn (it sags or lifts, and is thinner further out), t of the way along it */
function branchTop(b, t) {
  const o = b.of, f = BRLINE[o.kind], n = f ? f.length - 1 : 1, i = min(n - 1, floor(t * n)), c = f ? mix3(f[i], f[i + 1], t * n - i) : [t - .04, (o.kind == BR_KIND.CON ? -.09 : .05) * t * t, 0];
  const v = mul(c, o.len), u = o.q.slice(0, 3), p = add(add(o.base, v), mul(cross(u, add(cross(u, v), mul(v, o.q[3]))), 2)); p[1] += (.034 * (1 - t * .82) + .003) * o.len; return p;
}
const BRLINE = [];   // the centre line of each kind's mesh (branchMesh)

/* a point on the middle line of a branch as branchesNear gives it, t of the way out, and how thick it is there */
function branchPt(b, t) {
  const o = b.of; if (!o) return madd(b.base, b.dir, b.len * t);
  const f = BRLINE[o.kind], n = f ? f.length - 1 : 1, i = min(n - 1, floor(t * n)), v = mul(f ? mix3(f[i], f[i + 1], t * n - i) : [t - .04, (o.kind == BR_KIND.CON ? -.09 : .05) * t * t, 0], o.len), u = o.q.slice(0, 3);
  return add(add(o.base, v), mul(cross(u, add(cross(u, v), mul(v, o.q[3]))), 2));
}
const branchR = (b, t) => (.034 * (1 - t * .82) + .003) * b.len;

/* Break a branch off its tree. On the host this also tells every client (the same 'rk' event rocks use).
   Returns the branch as branchesNear describes it, or null if it is already gone. */
function breakBranch(id) {
  if (GONE.has(id)) return null;
  const [X, Z] = id.split('_').map(Number), x = X / 20, z = Z / 20;
  const b = branchesNear([x, terrainH(x, z) + 1.7, z], 12).find(q => q.id == id) || null;
  takeRock(x, z);
  if (typeof G != 'undefined' && G.host && typeof emit == 'function' && G.phase) emit('rk', { x, z });
  return b;
}
/* remove branch or limb `k` from the chunks around (x,z); takeRock calls this */
function dropBranch(k, x, z) {
  for (let i = floor((x - 4) / CH); i <= floor((x + 4) / CH); i++) for (let j = floor((z - 4) / CH); j <= floor((z + 4) / CH); j++) {
    const c = chunks.get(i * 4096 + j);
    if (!c) continue;
    if (c.br) c.br = c.br.filter(b => { if (b.id != k) return true; (c.stb || (c.stb = [])).push(b); return false });
    if (c.limbs) c.limbs = c.limbs.filter(b => b.id != k);
  }
}

/* --- meshes: length 1 along +X, root at the origin --- */
function branchMesh(kind, lod) {
  const r = rng(301 + kind * 7), m = new Mesh();
  const bark = kind == BR_KIND.CON ? L.DEAD : kind == BR_KIND.LEAF ? L.BIRCH : L.OAK;
  const main = [], rad = [], n = lod ? 3 : 7;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    main.push([t - .04, (kind == BR_KIND.CON ? -.09 : .05) * t * t + (i && i < n ? (r() - .5) * .025 : 0), (i && i < n ? (r() - .5) * .03 : 0)]);
    rad.push(.034 * (1 - t * .82) + .003);
  }
  if (!lod) BRLINE[kind] = main;
  m.tube(main, rad, lod ? 4 : 7, bark, { ur: 1, vs: 1.4, cap: L.RINGS });
  const at = t => { const f = t * n, i = min(n - 1, floor(f)), u = f - i; return mix3(main[i], main[i + 1], u) };
  if (kind == BR_KIND.CON) {
    /* dead pine limb: brittle side twigs, grey and bare, a few scraps of dead needles */
    for (let i = 0; i < (lod ? 4 : 11); i++) {
      const t = .18 + i / 11 * .78, p = at(t), s = i % 2 ? 1 : -1, l = .18 + .2 * (1 - t) + r() * .08;
      const e = add(p, [l * .55, -.04 - r() * .06, s * l]);
      m.tube([p, mix3(p, e, .5), e], [.007, .005, .0015], 3, L.DEAD, { ur: 1 });
      if (!lod && r() < .35) m.card(mix3(p, e, .4), norm(sub(e, p)), [0, 1, 0], l * .8, l * .3, L.TWIG, { seg: 1, sw: .3 });
    }
  } else {
    /* a forked limb with twigs, and leaves for the living ones */
    const fork = (p0, d, l, w, dep) => {
      const e = madd(p0, d, l), mid = add(mix3(p0, e, .5), [(r() - .5) * .04, .02, (r() - .5) * .04]);
      m.tube([p0, mid, e], [w, w * .7, w * .15], lod ? 3 : 4, bark, { ur: 1 });
      if (dep < 1) for (const s of [-1, 1]) fork(mix3(p0, e, .6), norm([d[0], d[1] + .2, d[2] + s * .7]), l * .55, w * .6, dep + 1);
      else if (kind == BR_KIND.LEAF && !WIN.bare/* no leaves in winter (30b) */) for (let j = 0; j < (lod ? 1 : 3); j++) m.card(e, norm([d[0], .3 + r() * .4, d[2] + (r() - .5)]), [0, 1, 0], .35, .16, L.BUSH, { seg: 1, sw: .6, ao: .5 });
      else m.card(mix3(p0, e, .5), d, norm([r() - .5, 1, r() - .5]), l * .9, l * .35, L.TWIG, { seg: 1, sw: .4 });
    };
    for (const [t, s] of [[.35, 1], [.6, -1], [.8, 1]]) fork(at(t), norm([.7, .25, s * .7]), .28 - t * .12, .011, kind == BR_KIND.LEAF ? 0 : 1);
  }
  return m;
}
function buildBranchMeshes() {
  MS.br = [0, 1, 2].map(k => [branchMesh(k, 0).build(), branchMesh(k, 1).build()]);
  /* what stays on the trunk: a hand's length of it with a torn, pale end */
  MS.brs = [0, 1, 2].map(k => { const m = new Mesh(), r = rng(77 + k), f = BRLINE[k], a = f[0], b = mix3(f[0], f[1], .95), R = [.036, .033]; m.tube([a, mix3(a, b, .5), b], [R[0], .034, R[1]], 7, [L.DEAD, L.OAK, L.BIRCH][k], { ur: 1, vs: 1.4, cap: L.RINGS });
    for (let i = 0; i < 7; i++) { const q = i / 7 * TAU, u = [0, cos(q) * .021, sin(q) * .021], l = .015 + r() * .055, p = add(b, u); m.tube([add(p, [-.01, 0, 0]), add(p, [l * .5, 0, 0]), add(add(b, mul(u, .75)), [l, 0, 0])], [.013, .008, .0012], 4, L.RINGS, { ur: 1 }) } return m.build() });
  MS.brt0 = MS.br[0][0]; MS.brt1 = MS.br[1][0]; MS.brt2 = MS.br[2][0];   // (the outer end of it, falling: branchFalls)
}
