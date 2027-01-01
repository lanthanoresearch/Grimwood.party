/* ===== Climbing: hand over hand =====
   On a trunk each hand (and each foot) keeps its grip where it is while the body moves past it.
   When it trails too far behind it lets go and reaches ahead, one limb at a time, so the creature
   goes up a tree the way a climber does instead of sliding with its limbs waving.
   Heights are in rig space (unscaled); ref is the pelvis height, lo..hi the comfortable grip band
   relative to it. Returns {y:[h0,h1], lift:[l0,l1]} (lift 0..1 while a limb is between grips). */
Rig.prototype.climbGrips = function (key, ref, lo, hi, dur, dt, reset) {
  let S = this['cg' + key];
  if (!S || reset) S = this['cg' + key] = {y: [ref + lerp(lo, hi, .3), ref + lerp(lo, hi, .75)], m: -1, u: 0, a: 0, bo: 0, last: ref, v: 0};
  S.v = damp(S.v, (ref - S.last) / max(dt, 1e-4), 10, dt); S.last = ref;
  const band = hi - lo, start = (i, bo) => { S.m = i; S.u = 0; S.a = S.y[i]; S.bo = bo };
  if (S.m < 0) {
    const up = S.v > .04, dn = S.v < -.04;
    if (up) { const i = S.y[0] < S.y[1] ? 0 : 1; if (S.y[i] < ref + lo + band * .2) start(i, hi) }
    else if (dn) { const i = S.y[0] > S.y[1] ? 0 : 1; if (S.y[i] > ref + hi - band * .2) start(i, lo) }
    /* never left hanging out of reach */
    if (S.m < 0) for (let i = 0; i < 2; i++) if (S.y[i] < ref + lo - .12 || S.y[i] > ref + hi + .12) { start(i, S.y[i] < ref + lo ? hi : lo); break }
  }
  const lift = [0, 0];
  if (S.m >= 0) {
    const i = S.m;
    S.u = min(1, S.u + dt / dur);
    S.y[i] = lerp(S.a, ref + S.bo, smooth(0, 1, S.u));
    lift[i] = sin(PI * S.u);
    if (S.u >= 1) S.m = -1;
  }
  return {y: S.y, lift};
};

/* ===== Trunks as they really are =====
   Trees lean (t.tl, t.tm), bend along their species' trunk curve and taper. Climbing follows that real centreline,
   never a vertical line through the air beside a leaning tree.
   SPINE[sp]   the species' trunk in mesh space ({p: centre points, r: mean radius with the root flare}), recorded when
               its mesh is built (Mesh.tube keeps the first tube of every mesh).
   trunkOf(t)  that trunk in world space for one tree (cached): p, r, a (axial distance of each point, 0 where the
               trunk leaves the ground), u (axis direction at each point), top (highest axial point a creature can hold).
   trunkAt(T,a)   the centre c, radius r and axis ax at axial distance a.
   trunkNear(T,q) the point of the trunk's centreline nearest to q: {a, c, r, ax, d (distance from the axis)}. */
const SPINE = [];
function spineOf(sp) { if (!SPINE[sp]) { const o = TREES[sp]; SPINE[sp] = (o.f || conifer)(o.seed, 0, o).spine } return SPINE[sp] }
const TRUNKC = new Map();
function trunkOf(t) {
  if (t.wl) return wallTrunk(t);   /* a wall it climbs (88p) */
  const key = t.x + ',' + t.z; let T = TRUNKC.get(key); if (T) return T;
  const S = spineOf(t.sp), R = rotYXZ(t.a, t.tl, t.tm), s = t.s, n = S.p.length;
  const p = S.p.map(q => add([t.x, t.y, t.z], m3v(R, mul(q, s)))), r = S.r.map(v => v * s);
  const L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + dist(p[i], p[i - 1]));
  let a0 = 0; for (let i = 1; i < n; i++) if (S.p[i - 1][1] <= 0 && S.p[i][1] > 0) a0 = lerp(L[i - 1], L[i], -S.p[i - 1][1] / (S.p[i][1] - S.p[i - 1][1]));
  const a = L.map(v => v - a0), u = p.map((q, i) => norm(sub(p[min(n - 1, i + 1)], p[max(0, i - 1)])));
  /* as high as the trunk is thick enough to hold the creature (and never past a snapped top or into the crown) */
  let top = min(a[n - 1] - .45, t.H * .84);
  for (let i = 1; i < n; i++) if (a[i] > 2.5 && r[i] < .085) { top = min(top, lerp(a[i - 1], a[i], clamp((r[i - 1] - .085) / max(1e-4, r[i - 1] - r[i])))); break }
  /* how far from its foot the trunk reaches sideways (with the bark): a quick reject for rays and thrown things */
  let reach = 0; for (let i = 0; i < n; i++) reach = max(reach, hypot(p[i][0] - t.x, p[i][2] - t.z) + r[i]);
  T = {p, r, a, u, top: max(1, top), key, reach};
  if (TRUNKC.size > 3000) TRUNKC.clear();
  TRUNKC.set(key, T); return T;
}
function trunkAt(T, a) {
  const A = T.a, n = A.length; a = clamp(a, A[0], A[n - 1]);
  let i = 0; while (i < n - 2 && A[i + 1] < a) i++;
  const f = clamp((a - A[i]) / max(1e-5, A[i + 1] - A[i]));
  return {c: mix3(T.p[i], T.p[i + 1], f), r: lerp(T.r[i], T.r[i + 1], f), ax: norm(mix3(T.u[i], T.u[i + 1], f)), a};
}
function trunkNear(T, q) {
  let best = null, bd = 1e9;
  for (let i = 0; i < T.p.length - 1; i++) {
    const A = T.p[i], B = T.p[i + 1], d = sub(B, A), L2 = dot(d, d) || 1e-6, f = clamp(dot(sub(q, A), d) / L2), c = madd(A, d, f), e = dist(q, c);
    if (e < bd) { bd = e; best = lerp(T.a[i], T.a[i + 1], f) }
  }
  const k = trunkAt(T, best); k.d = bd; return k;
}
/* the axial distance where the trunk's centre is at world height y */
function trunkAtY(T, y) { for (let i = 0; i < T.p.length - 1; i++) if (T.p[i + 1][1] >= y) return lerp(T.a[i], T.a[i + 1], clamp((y - T.p[i][1]) / max(1e-4, T.p[i + 1][1] - T.p[i][1]))); return T.a[T.a.length - 1] }
/* the trunk of tree t at the height of point p, for things that fly into it (bodyStep, the aim dot's arc):
   {c, r} of the real trunk there, or null when p is clear of it (above the trunk, below the ground, too far) */
function trunkSlice(t, p, rad) {
  if (p[1] < t.y - .6 || p[1] > t.y + t.H * .85) return null;
  const dx = p[0] - t.x, dz = p[2] - t.z, d2 = dx * dx + dz * dz;
  /* no trunk leans further than this from its foot (checked against every species: see trunkOf reach) */
  if (d2 > (t.r * 2.2 + max(0, p[1] - t.y) * .5 + .6 + rad) ** 2) return null;
  const T = trunkOf(t); if (d2 > (T.reach + rad) ** 2 || p[1] > T.p[T.p.length - 1][1]) return null;
  return trunkAt(T, trunkAtY(T, p[1]));
}
/* where a ray o + d t (d unit) first enters a capsule A-B of radius r (t > 0), or null. The body of the capsule is
   solved exactly, then the round ends. A ray that starts inside it is not counted. */
function rayCapsule(o, d, A, B, r) {
  const ba = sub(B, A), oa = sub(o, A), baba = dot(ba, ba), bard = dot(ba, d), baoa = dot(ba, oa), rdoa = dot(d, oa), oaoa = dot(oa, oa);
  const a = baba - bard * bard, b = baba * rdoa - baoa * bard, c = baba * oaoa - baoa * baoa - r * r * baba, h = b * b - a * c;
  if (h < 0) return null;
  if (a > 1e-9) { const t = (-b - sqrt(h)) / a, y = baoa + t * bard; if (y > 0 && y < baba) return t > 0 ? t : null }
  let best = null;
  for (const q of [oa, sub(o, B)]) { const bb = dot(d, q), cc = dot(q, q) - r * r, hh = bb * bb - cc; if (cc > 0 && hh > 0) { const t = -bb - sqrt(hh); if (t > 0 && (best == null || t < best)) best = t } }
  return best;
}
/* distance along a ray (d unit) to the first trunk as it really is (leaning, curving, tapering), or null within maxT.
   Exact: every piece of every nearby trunk's centreline is tested as a capsule, so no trunk is ever skipped. */
function rayTrunks(o, d, maxT) {
  let best = null; const seen = new Set(), hl = hypot(d[0], d[2]), n = max(1, ceil(maxT * hl / (TS * .9)));/* every tile within one of the ray is visited */
  for (let i = 0; i <= n; i++) {
    const s = maxT * i / n; if (best != null && s > best + TS * 2) break;
    treesNear(o[0] + d[0] * s, o[2] + d[2] * s, q => {
      if (seen.has(q)) return; seen.add(q);
      /* sideways distance from the tree's foot to the ray, against how far the trunk could possibly reach */
      const fx = q.x - o[0], fz = q.z - o[2], u = hl > 1e-6 ? clamp((fx * d[0] + fz * d[2]) / (hl * hl), 0, maxT) : 0;
      const e2 = (fx - d[0] * u) ** 2 + (fz - d[2] * u) ** 2;
      if (e2 > (q.r * 2.2 + q.H * .5 + .6) ** 2) return;
      const T = trunkOf(q); if (e2 > T.reach * T.reach) return;
      for (let k = 0; k < T.p.length - 1; k++) {
        const t = rayCapsule(o, d, T.p[k], T.p[k + 1], (T.r[k] + T.r[k + 1]) * .5);
        if (t != null && t < (best ?? maxT)) best = t;
      }
    });
  }
  return best;
}
/* out of the bark toward compass direction ta, square to the trunk's own axis */
const climbN = (ax, ta) => { const h = [sin(ta), 0, cos(ta)]; return norm(sub(h, mul(ax, dot(h, ax)))) };
/* what latch() keeps of a tree: enough for every client to rebuild the trunk */
const treeRef = t => ({x: t.x, z: t.z, y: t.y, r: t.r, H: t.H, sp: t.sp, s: t.s, a: t.a, tl: t.tl, tm: t.tm});

/* the creature on a trunk: up and down along the trunk's axis, around it by compass angle */
const CLIMB_UP = 3.4, CLIMB_ROUND = 1.9;
function climbStep(m, I, dt) {
  const T = trunkOf(m.tree), wl = m.tree.wl, fw = (I.fw || 0) * (wl ? wallPull(m, T) : 1), sd = wl ? 0 : I.sd || 0, MU = monMul(m, 'climb');
  m.climb = damp(m.climb || 0, clamp(abs(fw) + abs(sd)), 8, dt);
  m.tax = clamp((m.tax ?? 1) + fw * CLIMB_UP * MU * dt, .2, T.top);
  m.cp += (fw * CLIMB_UP * MU + abs(sd) * 2) * dt * .5;
  m.ta += sd * CLIMB_ROUND * MU * dt;
  const k = trunkAt(T, m.tax), n = climbN(k.ax, m.ta), want = madd(k.c, n, k.r + HUG * MK), lk = m.st < .6 ? 10 : 40;
  /* the leap onto the trunk carries through, it does not snap */
  for (let i = 0; i < 3; i++) m.pos[i] = damp(m.pos[i], want[i], lk, dt);
  if (wl && fw > 0 && m.tax >= T.top - .01) { wallOver(m); return }
  m.tn = [sin(m.ta), cos(m.ta)]; m.tr = k.r; /* it turns to face the bark as the leap carries it on, not in one frame */m.yaw = dampA(m.yaw, atan2(-m.tn[0], -m.tn[1]), lk * 1.2, dt); m.vel = [0, 0, 0]; m.ground = false;
}

/* The rig's view of the trunk, in rig space (the creature is posed at 1/k scale):
   U the trunk axis at the hips, N straight out of the bark toward the creature, pit/rol the body lean that lines the
   spine up with the trunk, ap the hips' axial position, grip(a, ang, sg, out) a hold on the bark at axial a, ang radians
   round from N toward the creature's side sg. */
Rig.prototype.climbFrame = function (e) {
  if (!e.tree || e.tree.sp == null) return null;
  const k = this.k || 1, T = trunkOf(e.tree), ta = e.ta ?? 0, J = this.J;
  const a0 = (e.tax ?? trunkNear(T, mul(e.pos, k)).a) / k, ap = a0 + J.pel[1] * .55;
  const at = a => { const q = trunkAt(T, a * k); return {c: mul(q.c, 1 / k), r: q.r / k, ax: q.ax} };
  const U = at(a0).ax, yaw = e.yaw, fw = [sin(yaw), 0, cos(yaw)], lf = [cos(yaw), 0, -sin(yaw)];
  const grip = (a, ang, sg, out) => {
    const q = at(a), N = climbN(q.ax, ta), S = cross(N, q.ax), d = sub(mul(N, cos(ang)), mul(S, sin(ang) * sg));
    return {p: madd(q.c, d, q.r + out), d, U: q.ax};
  };
  /* the other way round: where p is on the trunk {a, ang, out, and its radius r there} */
  const on = (p, sg) => { const q = trunkNear(T, mul(p, k)), N = climbN(q.ax, ta), d = sub(p, mul(q.c, 1 / k)); return {a: q.a / k, ang: atan2(-dot(d, cross(N, q.ax)) * sg, dot(d, N)), out: len(d) - q.r / k, r: q.r / k} };
  return {U, ap, grip: e.tree.wl ? wallGrip(e.tree, k, grip) : grip, on, pit: atan2(dot(U, fw), U[1]), rol: -atan2(dot(U, lf), U[1])};
};

/* ===== The creature catching a trunk or letting go of it: a crossfade of the whole body =====
   On the frame it latches on (or leaps off), every limb's target changes completely: from the flying pose to hands and
   feet on the bark. The per-limb smoothing in the rig only takes up small pops, so without this the limbs would jump
   a metre in one frame. Instead the last pose before the change is kept, and the new pose is blended in from it over
   XF_LEN seconds: the arms and legs swing round onto the trunk (or off it) in one movement. Blended in rig space,
   relative to the pelvis, so the body itself goes on moving the way it was. */
const XF_LEN = .26;
Rig.prototype.xfSnap = function (e) {
  const st = e.state, was = this.xfS; this.xfS = st;
  if (was == null || was === st || this.first || !(was == 'tree' || st == 'tree' || (was == 'hold' || was == 'kill') && st == 'ok')) return 0;   // (and letting go of someone, or done with them)
  /* this.B still holds last frame's bones, scaled up by the rig's size (Rig.update); P is in rig space */
  const k = this.k || 1, B = this.xfB = Float32Array.from(this.B);
  if (k != 1) for (let q = 0; q < B.length; q++) if (q % 16 != 15) B[q] /= k;
  const P = this.P, o = this.xfO = P.pel ? [...P.pel] : [0, 0, 0], Q = this.xfP = {};
  for (const n in P) { const v = P[n]; if (Array.isArray(v) && v.length == 3 && !/^(fw|lf|gr|up|fx)/.test(n)) Q[n] = sub(v, o) }
  this.xfT = 0; return 1;
};
Rig.prototype.xfade = function (dt, started) {
  if (!started) this.xfT += dt;
  const w = smooth(0, 1, this.xfT / XF_LEN), P = this.P, pel = P.pel || this.xfO, B = this.B, O = this.xfB;
  if (w >= 1 || !pel) { this.xfB = this.xfP = null; return }
  /* the old pose goes along with the body: its pelvis is put where the pelvis is now */
  const d = sub(pel, this.xfO);
  for (let b = 0; b < BN; b++) {
    const o = b * 16;
    for (let c = 0; c < 3; c++) {
      /* each axis of the bone turns from the old to the new; its length is kept */
      let x = 0, y = 0, z = 0, l0 = 0, l1 = 0;
      for (let r = 0; r < 3; r++) { const a = O[o + c * 4 + r], n = B[o + c * 4 + r], v = a + (n - a) * w; l0 += a * a; l1 += n * n; if (r == 0) x = v; else if (r == 1) y = v; else z = v }
      const L = Math.hypot(x, y, z), want = Math.sqrt(l0) + (Math.sqrt(l1) - Math.sqrt(l0)) * w, f = L > 1e-6 ? want / L : 1;
      B[o + c * 4] = x * f; B[o + c * 4 + 1] = y * f; B[o + c * 4 + 2] = z * f;
    }
    for (let r = 0; r < 3; r++) { const a = O[o + 12 + r] + d[r]; B[o + 12 + r] = a + (B[o + 12 + r] - a) * w }
  }
  for (const n in this.xfP) { const v = P[n]; if (Array.isArray(v) && v.length == 3) { const a = add(this.xfP[n], pel); P[n] = mix3(a, v, w) } }
};
/* a hand on its way round the trunk to its hold (blended in a straight line from where it was, or reaching past a bend) goes
   round it, not through the wood: its place is taken as an angle round the trunk, which turns no faster than an arm can swing,
   and a distance from the bark, never less than a palm. The arm bends to follow; its bones keep the lengths they have in the
   blend, so nothing jumps on the frame a hand meets the wood */
Rig.prototype.climbHands = function (dt) {
  const P = this.P, B = this.B, CF = this.CF; if (!CF) { this.hG = null; return }
  const G = this.hG || (this.hG = []);
  /* bone b turned by R about the point a, which goes to c */
  const turn = (b, R, a, c) => { const o = b * 16; for (let i = 0; i < 16; i += 4) { const v = i == 12 ? add(m3v(R, sub([B[o + 12], B[o + 13], B[o + 14]], a)), c) : m3v(R, [B[o + i], B[o + i + 1], B[o + i + 2]]); B[o + i] = v[0]; B[o + i + 1] = v[1]; B[o + i + 2] = v[2] } };
  for (const [S, sg, b, f] of [['L', 1, 5, 18], ['R', -1, 8, 33]]) {
    const sh = P['sh' + S], el = P['el' + S], wr = P['wr' + S], ha = P['ha' + S], q = CF.on(ha, sg);
    /* in the wood it makes for its own side of the trunk, round the front; near the bark it swings no faster than an arm can
       (and slows down as it arrives), and well clear of the trunk it is free. A hand that was in the wood when it took hold (a leap that carried it in) comes out over
       a tenth of a second (lo: the least it may be out now) */
    const H = G[S] || (G[S] = {g: q.ang, lo: min(q.out, .05)}), far = max(q.out, 0), cap = 4.5 / (q.r + far) * (1 + 12 * far) * dt;
    H.g = wrapA(H.g + clamp((q.out < .05 ? (q.ang > 0 ? q.ang : .8) - H.g : wrapA(q.ang - H.g)) * (1 - exp(-25 * dt)), -cap, cap)); H.lo = min(.05, H.lo + 3.5 * dt);
    let t = add(wr, sub(CF.grip(q.a, H.g, sg, max(q.out, H.lo)).p, ha)), pole = sub(el, mix3(sh, wr, .5));
    if (this.pale || this.wings) {
      /* arms as long as these never fold right up: a hand that has to pass the shoulder goes by on the outside of it, and the
         elbow turns after it at the speed an elbow can */
      const o = sub(t, sh), D = len(o), r0 = .34 * (this.l[0] + this.l[1]), out = [cos(this.yaw0 ?? 0) * sg, 0, -sin(this.yaw0 ?? 0) * sg];
      if (D < 2 * r0) { const v = madd(o, out, (2 * r0 - D) * .45), L = len(v); t = madd(sh, v, (r0 + D * D / (4 * r0)) / max(L, 1e-3)) }
      t = add(sh, this.absorb('cw' + S, sub(t, sh), dt, !H.po, .1));
      { const h = add(ha, sub(t, wr)), k = CF.on(h, sg); if (k.out < H.lo) { const p = sub(CF.grip(k.a, k.ang, sg, H.lo).p, h), A = this.ab['cw' + S]; t = add(t, p); A.p = add(A.p, p); A.off = add(A.off, p) } }   // (never into the wood for it)
      const u = norm(sub(t, sh)); pole = madd(pole, u, -dot(pole, u));
      if (H.po) { const p = carryV(H.po, H.u, u), c = clamp(dot(norm(pole), norm(p)), -1, 1), an = acos(c), mx = 7.5 * dt; if (an > mx) { let s = madd(norm(pole), norm(p), -c); if (len(s) < 1e-3) s = cross(u, p); pole = add(mul(norm(p), cos(mx)), mul(norm(s), sin(mx))) } }
      H.po = norm(pole); H.u = u;
      const e0 = ik(sh, t, dist(sh, el), dist(el, wr), pole)[0], e1 = add(sh, this.absorb('ce' + S, sub(e0, sh), dt, H.n == null, .1)); H.n = 1;
      if (dist(e0, e1) > .003) pole = sub(e1, madd(sh, u, dot(sub(e1, sh), u)));
    } else if (abs(wrapA(H.g - q.ang)) < 1e-3 && q.out >= H.lo) continue;
    const [e2, w2] = ik(sh, t, dist(sh, el), dist(el, wr), pole), d = sub(w2, wr);
    turn(b, rotTo(norm(sub(el, sh)), norm(sub(e2, sh))), sh, sh); turn(b + 1, rotTo(norm(sub(wr, el)), norm(sub(w2, e2))), el, e2);
    for (let q = -1, n = this.wings ? 2 : 15; q < n; q++) for (let i = 0, o = (q < 0 ? b + 2 : (this.wings ? sg > 0 ? SHRB.fL : SHRB.fR : f) + q) * 16 + 12; i < 3; i++) B[o + i] += d[i];   // the hand and its fingers go along
    if (this.wings) for (const k in P) if (k[0] == 'w' && k[1] == (sg > 0 ? 0 : 1) && k.length == 4) P[k] = add(P[k], d);   // ... and the wing on it (11h)
    P['el' + S] = e2; P['wr' + S] = w2; P['ha' + S] = add(ha, d);
  }
};
