/* ===== What holds a slack body together (owner, 24 December: "folding onto themselves, no mass, legs on the chest and in the head") =====
   41-ragdoll moves the points of a falling person and keeps the bones their length. This says what those points are parts of:
   - weight: the trunk carries most of it, an arm or a foot next to nothing, and more of all of it on somebody heavy;
   - joints: how far a hip, a knee, a back, a neck, a shoulder and an ankle go, and which way. Whatever goes past that is turned back
     about its joint, limb and trunk each by its share of the weight, so nothing gains speed by it;
   - flesh: thighs, shins, feet and arms lie against the trunk, the head and each other, never in them, by the thickness this person
     really has (measured on the drawn body, 12-human, 12b-build-shape);
   - inertia: what flops about loses its swing to the whole, which falls as heavily as anything falls.
   People only: the creature has its own build. Works in the rig's own scale, like the ragdoll. */

/* a person of 75 kg in units of 5: the trunk 8 (hips and thigh roots with it), the head 1.1, a leg 2.3, an arm .75 */
const BJ_MASS = {pel: 2.2, spi: 2, che: 2.6, nec: .5, hea: .7, top: .4, sh: .9, el: .42, wr: .22, ha: .12, hi: 1.7, kn: 1.15, an: .5, ba: .2};
/* how far each joint goes, radians. hip: forward, back, out, in; how far the thigh turns about itself. knee, elbow: how far shut */
const BJ = {hip: [2.0, .3, .9, .35], turn: [1.1, .6], knee: 2.45, elbow: 2.5, back: [.95, .35, .5, .55], neck: [.75, .6, .6], arm: -.6,
  /* thickness: thigh at the hip and at the knee, shin at the knee and at the ankle, foot, arm at the elbow, forearm at the wrist, hand, head */
  r: {hi: .098, kn: .07, an: .052, ba: .035, sh: .06, el: .048, wr: .032, ha: .03, hea: .1}, fat: {hi: .035, kn: .012, sh: .015, el: .006}, thin: {hi: .02, kn: .011, sh: .014, el: .009},
  /* the trunk: two lines side by side, hips to waist to chest, and how thick it is round them (13b-hang has the same shape for cloth) */
  tx: .07, tz: .027, ty: [.95, 1.12, 1.34], tr: [.118, .115, .112], tfat: [.052, .045, .032], tthin: [.009, .008, .006],
  soft: .012,                                                            // flesh gives a little where two parts press on each other
};
const BJ_HEAVY = {pel: .9, spi: .9, che: .6, hi: .7, kn: .3, sh: .3};
const BJ_I = {}; RAGK.forEach((q, i) => BJ_I[q] = i);
/* limbs as pairs of points: [from, to, thickness at each, from where along it] */
const BJ_LIMB = [];
for (const S of ['L', 'R']) for (const [a, b, t] of [['hi', 'kn', .72], ['kn', 'an', .12], ['an', 'ba', 0], ['sh', 'el', .8], ['el', 'wr', .1], ['wr', 'ha', .3]]) BJ_LIMB.push({a: BJ_I[a + S], b: BJ_I[b + S], ka: a, kb: b, t, leg: /hi|kn|an/.test(a), S, k: a});
/* which limbs can lie across each other: leg and leg, arm and arm, an arm and a leg (its own shoulder or hip keeps the rest apart) */
const BJ_PAIR = []; BJ_LIMB.forEach((A, i) => BJ_LIMB.forEach((B, j) => { if (j > i && (A.leg != B.leg ? A.k != 'sh' && B.k != 'sh' && A.k != 'an' && B.k != 'an' : A.S != B.S && A.k != 'sh' && B.k != 'sh')) BJ_PAIR.push([i, j]) }));
/* what the joints of the back and the hips turn is the trunk. The arms hang on it and come along by their own weight (turned with it, a
   slack arm rose off the ground) */
const BJ_LEG = {L: [15, 16, 17], R: [19, 20, 21]}, BJ_UP = [2, 3, 4, 5, 6, 10], BJ_LOW = [0, 14, 18], BJ_ARM = {L: [7, 8, 9], R: [11, 12, 13]};

/* the thickness of this person, and the directions the limits are counted in (standing upright: up the body, out of the chest) */
function bjOf(e, J) {
  const f = e.ap ? clamp(shapeOf(e.ap) / SHAPE_END, -1, 1) : 0, F = max(0, f), T = max(0, -f), r = {};
  for (const k in BJ.r) r[k] = BJ.r[k] + (BJ.fat[k] || 0) * F - (BJ.thin[k] || 0) * T;
  const fr = ragFrames(J), up = [0, 1, 0], loc = (g, v) => [dot(v, g.x), dot(v, g.y), dot(v, g.z)], z = BJ.tz + .012 * F;
  const row = (g, y, i) => ({c: ragLocal(g, [0, y, z]), r: BJ.tr[i] + BJ.tfat[i] * F - BJ.tthin[i] * T});
  return {r, F, up: [loc(fr.P, up), loc(fr.C, up)], T: [row(fr.P, BJ.ty[0], 0), row(fr.P, BJ.ty[1], 1), row(fr.C, BJ.ty[1], 1), row(fr.C, BJ.ty[2], 2)], hea: sub(J.hea, J.nec), top: sub(add(J.hea, [0, .2, 0]), J.nec), th: dist(J.hiL, J.knL)};
}
/* pelvis and chest as they stand: o, x to the left, y up the body, z out of the front */
function bjFrame(o, up, l, r, u) {
  const Y = norm(sub(up, o)); let x = sub(l, r); x = norm(madd(x, Y, -dot(x, Y))); const Z = cross(x, Y), y = norm(madd(mul(Y, u[1]), Z, u[2]));
  return {o, x, y, z: cross(x, y), Y, Z};
}
const bjPt = (f, l, sx) => [f.o[0] + f.x[0] * (l[0] + sx) + f.Y[0] * l[1] + f.Z[0] * l[2], f.o[1] + f.x[1] * (l[0] + sx) + f.Y[1] * l[1] + f.Z[1] * l[2], f.o[2] + f.x[2] * (l[0] + sx) + f.Y[2] * l[1] + f.Z[2] * l[2]];

/* the solver of one body: X, O the points and where they were, m, w weights and what gives way */
class BodyJoints {
  constructor(rig, e) {
    const r = rig.rag; this.D = bjOf(e, rig.J); this.X = RAGK.map(q => r.p[q]); this.O = RAGK.map(q => r.o[q]); this.m = RAGK.map(q => BJ_MASS[ragBase(q)]); this.w = this.m.map(v => 1 / v);
    this.torn = !!e.torn; this.d = RAGK.map(() => [0, 0, 0]);
  }
  /* (somebody else may have put new arrays in place of the points: a body laid down, carried back) */
  bind(r, torn) { RAGK.forEach((q, i) => { this.X[i] = r.p[q]; this.O[i] = r.o[q] }); this.torn = torn }
  /* the ragdoll's own weights and thicknesses, for a person: heavier and thicker the heavier they are */
  fit(r) {
    const {D} = this, F = D.F; for (const q of RAGK) { const b = ragBase(q), i = BJ_I[q]; this.m[i] = BJ_MASS[b] * (1 + F * (BJ_HEAVY[b] || .1)); r.w[q] = this.w[i] = 1 / this.m[i] }
    for (const S of ['L', 'R']) { r.rad['hi' + S] = D.r.hi - .016; r.rad['kn' + S] = D.r.kn - .012; r.rad['an' + S] = .046; r.rad['sh' + S] = D.r.sh + .008; r.rad['el' + S] = D.r.el - .002 } this.masses(); r.rad.hea = .09; r.rad.top = .085;
  }
  masses() { const S = I => I.reduce((t, i) => t + this.m[i], 0); this.gM = [S(BJ_HIPS), S(BJ_CHEST)]; this.gH = 1 / S(BJ_HEAD) }
  /* turn the points C about j round the axis n by t, the points B the other way, by their weight; what they gain together is taken off again.
     keep: how much of it is only a change of place and no speed */
  turn(j, n, t, C, B, keep = .7) {
    const {X, O, m, d} = this, px = X[j][0], py = X[j][1], pz = X[j][2]; let ic = 1e-4, ib = 1e-4;
    const in_ = i => { const x = X[i][0] - px, y = X[i][1] - py, z = X[i][2] - pz, a = x * n[0] + y * n[1] + z * n[2]; return m[i] * (x * x + y * y + z * z - a * a) };
    for (const i of C) ic += in_(i); if (B.length) for (const i of B) ib += in_(i); else ib = 1e6;   // (B empty: nothing to speak of on the other side)
    let M = 0, sx = 0, sy = 0, sz = 0;
    for (let g = 0; g < 2; g++) {
      const G_ = g ? B : C, a = g ? -t * ic / (ic + ib) : t * ib / (ic + ib), c = cos(a), s = sin(a), q = 1 - c;
      for (const i of G_) {
        const x = X[i][0] - px, y = X[i][1] - py, z = X[i][2] - pz, h = (x * n[0] + y * n[1] + z * n[2]) * q, D = d[i];
        D[0] = x * c + (n[1] * z - n[2] * y) * s + n[0] * h - x; D[1] = y * c + (n[2] * x - n[0] * z) * s + n[1] * h - y; D[2] = z * c + (n[0] * y - n[1] * x) * s + n[2] * h - z;
        M += m[i]; sx += D[0] * m[i]; sy += D[1] * m[i]; sz += D[2] * m[i];
      }
    }
    M += m[j]; sx /= M; sy /= M; sz /= M; d[j][0] = d[j][1] = d[j][2] = 0; this.put(j, -sx, -sy, -sz, keep);
    for (const G_ of [C, B]) for (const i of G_) this.put(i, d[i][0] - sx, d[i][1] - sy, d[i][2] - sz, keep);
  }
  put(i, x, y, z, keep) { const a = this.X[i], b = this.O[i]; a[0] += x; a[1] += y; a[2] += z; b[0] += x * keep; b[1] += y * keep; b[2] += z * keep }
  /* bring the direction a to b (both of length 1) about j */
  aim(j, a, b, C, B, k, most) { const n = cross(a, b), l = len(n), t = min(atan2(l, dot(a, b)) * k, most); if (t > 1e-3 && l > 1e-6) this.turn(j, mul(n, 1 / l), t, C, B) }
  frames() { const X = this.X, D = this.D; return {P: bjFrame(X[0], X[1], X[14], X[18], D.up[0]), C: bjFrame(X[2], X[3], X[6], X[10], D.up[1])} }
  /* joints: k how much of what is too far is taken back in this pass */
  limits(k = .5, most = .035) {
    const {X, torn} = this; let f = this.frames();
    if (!torn) {
      /* the back: bends forward, a little back and to the sides, turns a little */
      { const {P, C} = f, l = [dot(C.y, P.x), dot(C.y, P.y), dot(C.y, P.z)], fl = atan2(l[2], l[1]), sd = asin(clamp(l[0], -1, 1)), F = clamp(fl, -BJ.back[1], BJ.back[0]), S = clamp(sd, -BJ.back[2], BJ.back[2]);
        if (F != fl || S != sd) { const c = cos(S), t = [0, 1, 2].map(i => P.x[i] * sin(S) + P.y[i] * c * cos(F) + P.z[i] * c * sin(F)); this.aim(1, C.y, t, BJ_UP, BJ_LOW, k, most); f = this.frames() } }
      { const {P, C} = f, ax = norm(add(P.y, C.y)), a = madd(P.x, ax, -dot(P.x, ax)), b = madd(C.x, ax, -dot(C.x, ax)), t = atan2(dot(cross(a, b), ax), dot(a, b)), o = t - clamp(t, -BJ.back[3], BJ.back[3]);
        if (abs(o) > 1e-3) { this.turn(1, ax, -sign(o) * min(abs(o) * k, most), BJ_UP, BJ_LOW); f = this.frames() } }
      for (const S of ['L', 'R']) {
        const s = S == 'L' ? 1 : -1, h = s > 0 ? 14 : 18, L = BJ_LEG[S], P = f.P, u = norm(sub(X[L[0]], X[h])), l = [dot(u, P.x) * s, dot(u, P.y), dot(u, P.z)];
        let fl = atan2(l[2], -l[1]); if (fl < -2.2) fl += TAU; const ab = asin(clamp(l[0], -1, 1)), F = clamp(fl, -BJ.hip[1], BJ.hip[0]), A = clamp(ab, -BJ.hip[3], BJ.hip[2]);
        if (F != fl || A != ab) { const c = cos(A), x = sin(A) * s, t = [0, 1, 2].map(i => P.x[i] * x - P.y[i] * c * cos(F) + P.z[i] * c * sin(F)); /* (once down it is the leg that slides away: over splayed knees the sinking hips levered the whole trunk up off the ground, and the dead sat up) */
          this.aim(h, u, t, L, this.low ? BJ_NONE : s > 0 ? BJ_RESTL : BJ_RESTR, k, most) }
      }
    }
    for (const S of ['L', 'R']) this.knee(S, torn ? null : f.P, k, most);
    this.head(f.C, k, most);
    for (const S of ['L', 'R']) {
      const a = BJ_ARM[S], j = S == 'L' ? 6 : 10, u = norm(sub(X[a[0]], X[j])), z = dot(u, f.C.z);
      if (z < BJ.arm) { const t = madd(u, f.C.z, -z), l = len(t) || 1; this.aim(j, u, add(mul(t, sqrt(1 - BJ.arm * BJ.arm) / l), mul(f.C.z, BJ.arm)), a, BJ_CHEST, k, most) }
      this.shut(j, a[0], a[1], BJ.elbow, k);
    }
  }
  /* no nearer than the joint between them lets two ends come */
  shut(a, j, b, t, k) { const {X, w} = this, A = X[a], B = X[b], l1 = dist(A, X[j]), l2 = dist(X[j], B), L = sqrt(max(0, l1 * l1 + l2 * l2 + 2 * l1 * l2 * cos(t))), v = sub(B, A), l = len(v) || 1e-4; if (l < L) { const g = (L - l) / l * k / (w[a] + w[b]); this.put(a, -v[0] * g * w[a], -v[1] * g * w[a], -v[2] * g * w[a], .6); this.put(b, v[0] * g * w[b], v[1] * g * w[b], v[2] * g * w[b], .6) } }
  /* a knee is a hinge, and the hip turns the leg only so far: the shin goes back from the front of the thigh, never forward, never out sideways */
  knee(S, P, k, most) {
    const X = this.X, s = S == 'L' ? 1 : -1, h = s > 0 ? 14 : 18, [K, A, B] = BJ_LEG[S], u = norm(sub(X[K], X[h])), v = norm(sub(X[A], X[K])), c = clamp(dot(u, v), -1, 1), be = acos(c);
    if (P) {
      const x = norm(madd(P.x, u, -dot(P.x, u))), fr = cross(u, x), q = madd(v, u, -c), out = dot(q, x) * s, back = -dot(q, fr), ro = atan2(out, back), R = clamp(ro, -BJ.turn[0], BJ.turn[1]);
      let b = min(be, BJ.knee), t = R;
      /* bent forward: it is straightened, not swung round the thigh */
      const wrong = abs(ro) > PI / 2 && (be < 1 || abs(ro) > 2); if (wrong) { b = .04; t = 0; k = 1; most *= 3 }
      if (b != be || t != ro && be > .05) { const sb = sin(b), cb = cos(b), w = [0, 1, 2].map(i => u[i] * cb + (x[i] * sin(t) * s - fr[i] * cos(t)) * sb); this.aim(K, v, w, [A, B], [h], k, most) }
    } else if (be > BJ.knee) this.shut(h, K, A, BJ.knee, k);
    /* the toes point the way the knee does, a slack foot stretched out a little */
    const g = legFront(P, sub(X[K], X[h]), sub(X[A], X[K]), s), y = norm(sub(X[A], X[K])), z = norm(madd(g, y, -dot(g, y))), x = cross(y, z), f = sub(X[B], X[A]), a = atan2(dot(f, x), dot(f, z)), o = a - clamp(a, -.45, .45);
    if (abs(o) > 1e-3) this.turn(A, y, -sign(o) * min(abs(o) * k, .2), [B], [], .9);
  }
  /* the head on its neck; and it turns with the chest (its middle stays in front of the line from the neck to the crown) */
  head(C, k, most) {
    const X = this.X, D = this.D, H = norm(sub(X[5], X[4])), l = [dot(H, C.x), dot(H, C.y), dot(H, C.z)], fl = atan2(l[2], l[1]), sd = asin(clamp(l[0], -1, 1)), F = clamp(fl, -BJ.neck[1], BJ.neck[0]), S = clamp(sd, -BJ.neck[2], BJ.neck[2]);
    if (F != fl || S != sd) { const c = cos(S), t = [0, 1, 2].map(i => C.x[i] * sin(S) + C.y[i] * c * cos(F) + C.z[i] * c * sin(F)); this.aim(3, H, t, [4, 5], [2, 6, 10], k, most) }
    const y0 = norm(D.top), Y = norm(sub(X[5], X[3])), x = norm(madd(C.x, Y, -dot(C.x, Y))), Z = cross(x, Y), b = dot(D.hea, y0), z = sqrt(max(0, dot(D.hea, D.hea) - b * b));
    for (let i = 0; i < 3; i++) { const g = (X[3][i] + Y[i] * b + Z[i] * z - X[4][i]) * .4; X[4][i] += g; this.O[4][i] += g }
  }
  /* flesh: limbs out of the trunk, the head and each other */
  apart(k = 1) {
    const {X, D, torn} = this, f = this.frames(), R = D.r, T = D.T, so = BJ.soft;
    /* the trunk as three rows of two points */
    const rows = [bjPt(f.P, T[0].c, BJ.tx), bjPt(f.P, T[0].c, -BJ.tx), null, null, bjPt(f.C, T[3].c, BJ.tx), bjPt(f.C, T[3].c, -BJ.tx)];
    for (let j = 0; j < 2; j++) { const sx = j ? -BJ.tx : BJ.tx; rows[2 + j] = torn ? bjPt(f.C, T[2].c, sx) : mix3(bjPt(f.P, T[1].c, sx), bjPt(f.C, T[2].c, sx), .5) }
    const mid = mix3(rows[2], rows[3], .5), far = .85, N = [0, 0, 0], c = [0, 0, 0], q = [0, 0, 0];
    const hc = madd(X[4], norm(sub(X[5], X[4])), .1);
    for (const L of BJ_LIMB) {
      if (torn && L.leg) continue;
      const A = X[L.a], B = X[L.b], ra = R[L.ka], rb = R[L.kb], n = L.k == 'kn' || L.k == 'el' || L.k == 'hi' ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const t = L.t + (1 - L.t) * i / (n - 1), r = ra + (rb - ra) * t;
        for (let j = 0; j < 3; j++) q[j] = A[j] + (B[j] - A[j]) * t;
        if (abs(q[0] - mid[0]) > far || abs(q[1] - mid[1]) > far || abs(q[2] - mid[2]) > far) continue;
        /* the head */
        if (L.k != 'sh') { const x = q[0] - hc[0], y = q[1] - hc[1], z = q[2] - hc[2], l = sqrt(x * x + y * y + z * z), g = R.hea + r - so - l; if (g > 0 && l > 1e-5) this.push(L, t, x / l, y / l, z / l, min(g, .05) * k, 2) }
        /* the trunk: the nearest place in its middle sheet, row by row */
        let bg = 0, bu = 0; for (let h = torn ? 1 : 0; h < 2; h++) {
          const a0 = rows[h * 2], a1 = rows[h * 2 + 1], b0 = rows[h * 2 + 2], b1 = rows[h * 2 + 3], r0 = h ? T[1].r : T[0].r, r1 = h ? T[3].r : T[1].r;
          /* across it first (the lines are nearly side by side), then up it, then across again there */
          let u = .5, v = .5; for (let it = 0; it < 2; it++) {
            let uu = 0, ud = 0; for (let j = 0; j < 3; j++) { const lo = a0[j] + (a1[j] - a0[j]) * v, up = b0[j] + (b1[j] - b0[j]) * v; uu += (up - lo) * (q[j] - lo); ud += (up - lo) * (up - lo) } u = clamp(uu / max(1e-6, ud));
            let vu = 0, vd = 0; for (let j = 0; j < 3; j++) { const lf = a0[j] + (b0[j] - a0[j]) * u, rt = a1[j] + (b1[j] - a1[j]) * u; vu += (rt - lf) * (q[j] - lf); vd += (rt - lf) * (rt - lf) } v = clamp(vu / max(1e-6, vd));
          }
          for (let j = 0; j < 3; j++) c[j] = (a0[j] + (a1[j] - a0[j]) * v) * (1 - u) + (b0[j] + (b1[j] - b0[j]) * v) * u;
          let x = q[0] - c[0], y = q[1] - c[1], z = q[2] - c[2], l = sqrt(x * x + y * y + z * z), z_ = h + u < 1 ? f.P.z : f.C.z;
          const g = r0 + (r1 - r0) * u + r - so - l; if (g <= bg) continue;
          /* right in the middle of it: out the front (a leg comes from nowhere else); half in, mostly the way it came */
          const wz = L.leg ? smooth(.09, .02, l) : l < 1e-4 ? 1 : 0, zz = x * z_[0] + y * z_[1] + z * z_[2]; l = max(l, 1e-5);
          x = x / l * (1 - wz) + z_[0] * wz; y = y / l * (1 - wz) + z_[1] * wz; z = z / l * (1 - wz) + z_[2] * wz; const nl = sqrt(x * x + y * y + z * z) || 1;
          bg = wz ? r0 + r - so - zz * wz - l * (1 - wz) : g; bu = (h + u) / 2; N[0] = x / nl; N[1] = y / nl; N[2] = z / nl;
        }
        if (bg > 0) this.push(L, t, N[0], N[1], N[2], min(bg, .05) * k, bu);
      }
    }
    /* limb and limb: the nearest points of the two lines */
    for (const [i, j] of BJ_PAIR) {
      const L = BJ_LIMB[i], M = BJ_LIMB[j], A = X[L.a], B = X[L.b], C = X[M.a], E = X[M.b]; const ax = (A[0] + B[0] - C[0] - E[0]) / 2, ay = (A[1] + B[1] - C[1] - E[1]) / 2, az = (A[2] + B[2] - C[2] - E[2]) / 2; if (ax * ax + ay * ay + az * az > .36) continue;
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = E[0] - C[0], vy = E[1] - C[1], vz = E[2] - C[2], wx = A[0] - C[0], wy = A[1] - C[1], wz = A[2] - C[2];
      const a = ux * ux + uy * uy + uz * uz, b = ux * vx + uy * vy + uz * vz, cc = vx * vx + vy * vy + vz * vz, d = ux * wx + uy * wy + uz * wz, e = vx * wx + vy * wy + vz * wz, dn = a * cc - b * b;
      let s = dn > 1e-7 ? clamp((b * e - cc * d) / dn, L.t, 1) : (L.t + 1) / 2; const t = clamp((b * s + e) / max(1e-6, cc), M.t, 1); s = clamp((b * t - d) / max(1e-6, a), L.t, 1);
      let x = wx + ux * s - vx * t, y = wy + uy * s - vy * t, z = wz + uz * s - vz * t; const l = sqrt(x * x + y * y + z * z), g = R[L.ka] + (R[L.kb] - R[L.ka]) * s + R[M.ka] + (R[M.kb] - R[M.ka]) * t - so - l; if (g <= 0) continue;
      /* two legs that went through each other come apart sideways, the left one to the left */
      if (l < 1e-4) { x = f.P.x[0]; y = f.P.x[1]; z = f.P.x[2] } else { x /= l; y /= l; z /= l }
      const G_ = min(g, .04) * k, wa = this.w[L.a], wb = this.w[L.b], wc = this.w[M.a], we = this.w[M.b], S = wa * (1 - s) * (1 - s) + wb * s * s + wc * (1 - t) * (1 - t) + we * t * t, q_ = G_ / S;
      this.put(L.a, x * q_ * wa * (1 - s), y * q_ * wa * (1 - s), z * q_ * wa * (1 - s), .85); this.put(L.b, x * q_ * wb * s, y * q_ * wb * s, z * q_ * wb * s, .85);
      this.put(M.a, -x * q_ * wc * (1 - t), -y * q_ * wc * (1 - t), -z * q_ * wc * (1 - t), .85); this.put(M.b, -x * q_ * we * t, -y * q_ * we * t, -z * q_ * we * t, .85);
    }
  }
  /* a limb L at t along it out of the trunk (u: 0 the hips .. 1 the chest; 2 the head) by g: each gives way by its weight */
  push(L, t, x, y, z, g, u) {
    const {w} = this, wa = w[L.a], wb = w[L.b], wl = wa * (1 - t) * (1 - t) + wb * t * t, B = u == 2 ? BJ_HEAD : null, wt = B ? this.gH : 1 / (this.gM[0] * (1 - u) + this.gM[1] * u + this.m[1]), q = g / (wl + wt);
    this.put(L.a, x * q * wa * (1 - t), y * q * wa * (1 - t), z * q * wa * (1 - t), .85); this.put(L.b, x * q * wb * t, y * q * wb * t, z * q * wb * t, .85);
    const v = -q * wt; if (B) { for (const i of B) this.put(i, x * v, y * v, z * v, .85); return }
    const lo = 1 - u, hi = u; for (const i of BJ_HIPS) this.put(i, x * v * lo, y * v * lo, z * v * lo, .85); for (const i of BJ_CHEST) this.put(i, x * v * hi, y * v * hi, z * v * hi, .85); this.put(1, x * v, y * v, z * v, .85);
  }
  /* what moves otherwise than the body as a whole loses some of that (k): the parts swing with it, not each for itself. It falls and
     turns over as fast as before */
  calm(k, set = null) {
    const {X, O, m} = this, I = set || BJ_ALL; let M = 0, cx = 0, cy = 0, cz = 0, vx = 0, vy = 0, vz = 0;
    for (const i of I) { const a = X[i], b = O[i], q = m[i]; M += q; cx += a[0] * q; cy += a[1] * q; cz += a[2] * q; vx += (a[0] - b[0]) * q; vy += (a[1] - b[1]) * q; vz += (a[2] - b[2]) * q }
    cx /= M; cy /= M; cz /= M; vx /= M; vy /= M; vz /= M; let lx = 0, ly = 0, lz = 0, xx = 1e-4, yy = 1e-4, zz = 1e-4, xy = 0, xz = 0, yz = 0;
    for (const i of I) { const a = X[i], b = O[i], q = m[i], x = a[0] - cx, y = a[1] - cy, z = a[2] - cz, p = (a[0] - b[0] - vx) * q, r = (a[1] - b[1] - vy) * q, s = (a[2] - b[2] - vz) * q; lx += y * s - z * r; ly += z * p - x * s; lz += x * r - y * p; xx += q * (y * y + z * z); yy += q * (x * x + z * z); zz += q * (x * x + y * y); xy -= q * x * y; xz -= q * x * z; yz -= q * y * z }
    const a = yy * zz - yz * yz, b = xz * yz - xy * zz, c = xy * yz - xz * yy, d = xx * a + xy * b + xz * c; if (!(d > 1e-9)) return;
    const wx = (a * lx + b * ly + c * lz) / d, wy = (b * lx + (xx * zz - xz * xz) * ly + (xy * xz - xx * yz) * lz) / d, wz = (c * lx + (xy * xz - xx * yz) * ly + (xx * yy - xy * xy) * lz) / d;
    for (const i of I) { const p = X[i], o = O[i], x = p[0] - cx, y = p[1] - cy, z = p[2] - cz; o[0] += (p[0] - o[0] - vx - wy * z + wz * y) * k; o[1] += (p[1] - o[1] - vy - wz * x + wx * z) * k; o[2] += (p[2] - o[2] - vz - wx * y + wy * x) * k }
  }
  /* the dead have nothing in them that does work: what the joints, the flesh and the ground push out of each other never adds to how
     high the body is and how fast it goes (a leg folded under the chest flung the hips up, and a body that lay flat stood on its hands).
     g: the pull of the earth in a step; had: what there was, per weight; what is too much is taken out of the swing of the parts, then
     out of the whole going up. Returns what there is now */
  spent(g, had, more = 0) {
    const {X, O, m} = this; let M = 0, vx = 0, vy = 0, vz = 0, v2 = 0, y = 0;
    for (let i = 0; i < 22; i++) { const a = X[i], b = O[i], q = m[i], x = a[0] - b[0], u = a[1] - b[1], z = a[2] - b[2]; M += q; vx += x * q; vy += u * q; vz += z * q; v2 += (x * x + u * u + z * z) * q; y += a[1] * q }
    vx /= M; vy /= M; vz /= M; v2 /= M; y /= M; const E = v2 / 2 + g * y; let ex = had == null ? 0 : E - had - more; if (ex <= 0) return E;
    const rel = (v2 - vx * vx - vy * vy - vz * vz) / 2, t = min(ex, max(0, rel)), s = rel > 1e-12 ? sqrt(max(0, 1 - t / rel)) : 0; ex -= t; const up = vy > 0 ? vy - sqrt(max(0, vy * vy - 2 * ex)) : 0;
    for (let i = 0; i < 22; i++) { const a = X[i], b = O[i]; b[0] = a[0] - vx - (a[0] - b[0] - vx) * s; b[1] = a[1] - vy - (a[1] - b[1] - vy) * s + up; b[2] = a[2] - vz - (a[2] - b[2] - vz) * s }
    return had + more + ex - (up ? vy * vy / 2 - (vy - up) * (vy - up) / 2 : 0);
  }
  /* how thick the hips, the waist and the chest are toward the ground, whichever way round they lie on it */
  under(rad) {
    /* (a big belly gives under the weight on it) */
    const f = this.frames(), T = this.D.T, fl = .03 * this.D.F, h = (F, c) => abs(F.x[1]) * BJ.tx - (F.Y[1] * c.c[1] + F.Z[1] * c.c[2]) + c.r;
    rad.pel = clamp(h(f.P, T[0]) - .01 - fl, .08, .24); rad.spi = clamp(-(f.P.Z[1] * .05) + abs(f.P.x[1]) * BJ.tx + T[1].r - .015 - fl, .08, .22); rad.che = clamp(h(f.C, {c: [0, .02, T[3].c[2]], r: T[3].r}) - .01 - fl * .6, .08, .22);
  }
}
const BJ_NONE = [], BJ_ALL = RAGK.map((_, i) => i), BJ_HIPS = [0, 14, 18], BJ_CHEST = [2, 3, 6, 10], BJ_HEAD = [4, 5], BJ_TOP = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], BJ_RESTL = [0, 18, 1, ...BJ_UP], BJ_RESTR = [0, 14, 1, ...BJ_UP], BJ_LEGS = [0, 14, 15, 16, 17, 18, 19, 20, 21];

/* which way the front of a leg looks, square to the thigh u: the way the hips do, turned toward where the knee really bends (the drawn
   thigh and shin go by it, 41-ragdoll ragWrite). With the thigh drawn up the way out of the pelvis says nothing: its own axis does */
function legFront(P, u, v, s) {
  const y = norm(u); let c = -dot(v, y), q = madd(v, y, c); const b = len(q) / (len(v) || 1);
  if (!P) return b > .05 ? mul(q, -1) : cross(y, abs(y[0]) < .8 ? [1, 0, 0] : [0, 0, 1]);
  const x = norm(madd(P.x, y, -dot(P.x, y))), f = cross(y, x), a = clamp(atan2(dot(q, x), -dot(q, f)), -1.2, 1.2) * smooth(.08, .4, b) * smooth(2.6, 1.6, abs(atan2(dot(q, x), -dot(q, f))));
  return add(mul(f, cos(a)), mul(x, -sin(a)));
}
