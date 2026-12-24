/* ===== Cloth over the face: bandana, balaclava, sack (docs/work/face-wear.md, owner message 148) =====
   Cloth does not follow lips and nostrils. It lies on what stands out furthest (the bridge and tip of the nose, the
   cheekbones, the chin), runs straight from one to the next and hangs below the last. So the head is read as a field:
   how far it reaches from an axis through its middle, by angle and by height (faceField); that field is bridged, smoothed
   and let down (clothField), and a sheet with a folded edge is laid on it. The sheet is a mesh of its own, put with the
   other things worn on the head (14-kit sdfGen): it moves with the head, the jaw and the neck of whoever wears it, takes
   on their shape, and the face under it is cut away (14d-cover).
   Angles go round the head: 0 = front (+z), +PI/2 = the person's left (+x). s: the height up to the middle of the head,
   above it over the crown (FC.k metres for each radian), so one field holds the whole head. */
const FC = {z: .036, y: 1.690, k: .1, s0: 1.440, ds: .0034, NS: 118, NA: 120};
const faceCloth = A => { const f = A.f | 0; return f == 1 || f == 8 ? 1 : f == 4 ? 2 : f == 9 ? 3 : 0 };   // 1 bandana, 2 balaclava, 3 sack
/* what else changes the cloth: its lower end is tucked into a scarf (1) or a hood (2) */
const faceClothKey = A => !faceCloth(A) ? 0 : (A.hat | 0) == 3 || ghHood(A) ? 2 : A.sc ? 1 : 0;
function fcPos(a, s, r) {
  if (s <= FC.y) return [sin(a) * r, s, FC.z + cos(a) * r];
  const e = min(PI / 2, (s - FC.y) / FC.k), c = cos(e) * r; return [sin(a) * c, FC.y + sin(e) * r, FC.z + cos(a) * c];
}
function fcInv(x, y, z) {
  const h = hypot(x, z - FC.z), a = atan2(x, z - FC.z); if (y <= FC.y) return [a, y, h];
  return [a, FC.y + atan2(y - FC.y, h) * FC.k, hypot(h, y - FC.y)];
}
/* the edges of a bandana folded into a triangle: over the nose, under the ears, to the knot at the nape; and the hem, from the
   point in front up to the knot. The skin's shader knows the upper one too (faceClothGLSL): the cloth throws a soft shade there */
const bandTop = a => 1.6115 + .0415 * smooth(1.75, .22, abs(a));
const bandHem = (a, tuck) => { const k = clamp(1.035 - hypot(a, .05) / 1.62, 0, 1); return max([0, 1.5, 1.522][tuck], 1.5885 - .114 * k) };
/* the opening of a balaclava: both eyes and the bridge of the nose. Below 0 inside */
const slotOf = (x, y) => { const u = abs(x) / .0565, v = (y - (1.6745 - .0035 * smooth(.018, 0, abs(x)))) / .0205; return pow(pow(u, 3.2) + pow(abs(v), 3.2), 1 / 3.2) - 1 };
/* a sack's eye holes: cut by hand, not quite the same */
const HOLES = [[.0335, 1.6735, .0175, .0145], [-.0345, 1.6718, .0165, .0155]];

/* the field of the bare head without its ears: R[s * NA + a], 0 above and below it. Cached on F */
function* faceField(F) {
  if (F.fcR) return F.fcR;
  const {NA, NS, s0, ds} = FC, R = new Float32Array(NA * NS), [t0, tn] = HUM.lods[0], T = HUM.cpu.idx, nv = F.nv, A = new Float32Array(nv), S = new Float32Array(nv), r = new Float32Array(nv), ok = new Uint8Array(nv);
  for (let i = 0; i < nv; i++) {
    if (F.head[i] + F.neck[i] < .25 && F.P[i * 3 + 1] < 1.5 && hypot(F.P[i * 3], F.P[i * 3 + 2]) > .135 || F.arm[i] > .1 || F.P[i * 3 + 1] < s0 - .03 || F.u8[i * HUMV + 16] || F.u8[i * HUMV + 17] > 60) continue;
    ok[i] = 1; [A[i], S[i], r[i]] = fcInv(F.P[i * 3], F.P[i * 3 + 1], F.P[i * 3 + 2]);
  }
  for (let t = t0; t < t0 + tn; t += 3) {
    if ((t & 4095) == 0 && outLate()) yield;
    const v = [T[t], T[t + 1], T[t + 2]]; if (!ok[v[0]] || !ok[v[1]] || !ok[v[2]]) continue;
    let a0 = A[v[0]], a1 = A[v[1]], a2 = A[v[2]]; const w = x => x - a0 > PI ? x - TAU : a0 - x > PI ? x + TAU : x; a1 = w(a1); a2 = w(a2);
    /* the triangle, on the grid of angles and heights: the furthest-out surface counts */
    const u0 = a0 / TAU * NA, u1 = a1 / TAU * NA, u2 = a2 / TAU * NA, h0 = (S[v[0]] - s0) / ds, h1 = (S[v[1]] - s0) / ds, h2 = (S[v[2]] - s0) / ds, D = (u1 - u0) * (h2 - h0) - (u2 - u0) * (h1 - h0); if (abs(D) < 1e-9) continue;
    if (max(u0, u1, u2) - min(u0, u1, u2) > NA / 3) continue;   // (round the very crown)
    for (let j = max(0, ceil(min(h0, h1, h2))); j <= min(NS - 1, floor(max(h0, h1, h2))); j++) for (let q = ceil(min(u0, u1, u2)); q <= floor(max(u0, u1, u2)); q++) {
      const b = ((q - u0) * (h2 - h0) - (u2 - u0) * (j - h0)) / D, c = ((u1 - u0) * (j - h0) - (q - u0) * (h1 - h0)) / D; if (b < -1e-6 || c < -1e-6 || b + c > 1.000001) continue;
      const o = j * NA + (q % NA + NA) % NA, x = r[v[0]] * (1 - b - c) + r[v[1]] * b + r[v[2]] * c; if (x > R[o]) R[o] = x;
    }
  }
  yield;
  /* where an ear was: across from its front to behind it. What is empty above the crown: as the row below */
  for (let j = 0; j < NS; j++) {
    const o = j * NA; let n = 0; for (let q = 0; q < NA; q++) if (R[o + q]) n++;
    if (n < NA / 3) { if (j) for (let q = 0; q < NA; q++) R[o + q] = R[o - NA + q]; continue }
    for (let q = 0; q < NA; q++) {
      if (R[o + q]) continue; let l = 1, m = 1; while (!R[o + (q - l + NA) % NA]) l++; while (!R[o + (q + m) % NA]) m++;
      const x = R[o + (q - l + NA) % NA], y = R[o + (q + m) % NA]; for (let k = 0; k < l + m - 1; k++) R[o + (q + k) % NA] = -lerp(x, y, (k + 1) / (l + m));
    }
    for (let q = 0; q < NA; q++) R[o + q] = abs(R[o + q]);
  }
  return F.fcR = R;
}
/* the field at an angle and a height */
function fcAt(R, a, s) {
  const {NA, NS, s0, ds} = FC, f = clamp((s - s0) / ds, 0, NS - 1.001), j = floor(f), tj = f - j, g = (((a / TAU) % 1) + 1) % 1 * NA, q = floor(g) % NA, p = (q + 1) % NA, tq = g - floor(g);
  return lerp(lerp(R[j * NA + q], R[j * NA + p], tq), lerp(R[j * NA + NA + q], R[j * NA + NA + p], tq), tj);
}
/* cloth over the field: over(a, s): how much it bridges from one point that stands out to the next (0 not at all, 1 fully
   taut); hang(a, s): how fast it may come back in going down (metres a metre); soft: how many times it is smoothed; off: how
   far it stands off the head at least */
function* clothField(R, {over, hang, soft, off}) {
  const {NA, NS, s0, ds} = FC, C = new Float32Array(R), W = new Float32Array(NA * NS);
  for (let j = 0; j < NS; j++) {
    if ((j & 7) == 0 && outLate()) yield;
    const s = s0 + j * ds, P = []; for (let q = 0; q < NA; q++) { const a = q / NA * TAU, r = R[j * NA + q]; P.push(sin(a) * r, cos(a) * r) }
    const H = hull2(P, 0), n = H.length;
    for (let q = 0; q < NA; q++) {
      const a = q / NA * TAU, k = over(q > NA / 2 ? a - TAU : a, s); if (k <= 0) continue; const dx = sin(a), dz = cos(a); let best = 0;
      for (let i = 0; i < n; i += 2) {
        const ax = H[i], az = H[i + 1], ex = H[(i + 2) % n] - ax, ez = H[(i + 3) % n] - az, den = dx * ez - dz * ex; if (abs(den) < 1e-12) continue;
        const t = (ax * ez - az * ex) / den, u = (ax * dz - az * dx) / den; if (u >= -1e-6 && u <= 1.000001 && t > best) best = t;
      }
      C[j * NA + q] = lerp(R[j * NA + q], max(best, R[j * NA + q]), k);
    }
  }
  yield;
  for (let j = NS - 2; j >= 0; j--) for (let q = 0; q < NA; q++) { const o = j * NA + q, a = q / NA * TAU; C[o] = max(C[o], C[o + NA] - hang(q > NA / 2 ? a - TAU : a, s0 + j * ds) * ds) }
  for (let n = 0; n < soft; n++) {
    if (outLate()) yield;
    for (let j = 0; j < NS; j++) for (let q = 0; q < NA; q++) { const o = j * NA, u = max(0, j - 1) * NA, d = min(NS - 1, j + 1) * NA; W[o + q] = max(R[o + q] - (n < soft - 1 ? .001 : 0), .4 * C[o + q] + .15 * (C[o + (q + 1) % NA] + C[o + (q + NA - 1) % NA] + C[u + q] + C[d + q])) }
    C.set(W);
  }
  for (let i = 0; i < C.length; i++) C[i] += off;
  return C;
}

/* a sheet of NU by NV points: at(u, v) -> [angle, height, lift off the field, how loose]. round: it closes on itself. Its edges
   are folded over, so they have a thickness. o: the mesh (14b obNew); returns the first vertex and how to find one */
function* clothSheet(o, F, C, opt) {
  const {NU, NV, at, mat, th = .0022, round: rd = 0, lipT = 1, lipB = 1, cover = () => 1, d = () => [0, 0]} = opt, v0 = o.mat.length, i0 = o.ix.length, id = (i, j) => v0 + (rd ? (i + NU) % NU : i) * (NV + 4) + j, pts = [];
  for (let i = 0; i < NU; i++) {
    if (outLate()) yield;
    const row = []; for (let j = 0; j < NV; j++) row.push(at(rd ? i / NU : i / (NU - 1), j / (NV - 1)));
    pts.push(row);
  }
  const P = (i, j) => { const [a, s, l] = pts[rd ? (i + NU) % NU : clamp(i, 0, NU - 1)][clamp(j, 0, NV - 1)]; return fcPos(a, s, fcAt(C, a, s) + l) };
  for (let i = 0; i < NU; i++) {
    if (outLate()) yield;
    for (let j = -2; j < NV + 2; j++) {
      const k = clamp(j, 0, NV - 1), p = P(i, k), n0 = norm(cross(sub(P(i, k + 1), P(i, k - 1)), sub(P(i + 1, k), P(i - 1, k)))), rad = norm([p[0], 0, p[2] - FC.z]), n = dot(n0, rad) < -.2 ? mul(n0, -1) : n0, [, , , tip = 0, ao = 1] = pts[i][k], [d0, d1] = d(pts[i][k][0], pts[i][k][1], i / NU, k / (NV - 1));
      let q = p, nn = n;
      if (j < 0 || j >= NV) {/* the fold at the edge: out over it, then back under the cloth */
        const e = norm(sub(p, P(i, j < 0 ? k + 1 : k - 1))), L = j < 0 ? lipT : lipB, far = j == -2 || j == NV + 1;
        q = far ? madd(madd(p, n, -th * L), e, -.0045) : madd(madd(p, e, th * .6 * L), n, -th * .45 * L); nn = far ? mul(n, -1) : norm(madd(mul(e, 1.1), n, .25));
      }
      obV(o, q, nn, [255, 0, 0, 0], [4, 0, 0, 0], -1, mat, tip, 0, d0, d1, (j < 0 || j >= NV ? .75 : 1) * ao);
    }
  }
  const M = rd ? NU : NU - 1, s_ = opt.flip ? 1 : 0;
  for (let i = 0; i < M; i++) for (let j = 0; j < NV + 3; j++) {
    if (!cover(i / M, (j - 2) / (NV - 1))) continue;
    const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j), e = id(i + 1, j + 1);
    if (s_) o.ix.push(a, c, b, b, c, e); else o.ix.push(a, b, c, c, b, e);
  }
  void i0; return {v0, id: (i, j) => id(i, j + 2)};
}
/* a cord along points: a tube, closed or not, flattened by fl where it lies on the head */
function cordOn(o, pts, r, {mat, closed = 0, fl = 1, nrm, seg = 7, d0 = 0, tip = 0}) {
  const n = pts.length, v0 = o.mat.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[closed ? (i + n - 1) % n : max(0, i - 1)], b = pts[closed ? (i + 1) % n : min(n - 1, i + 1)], t = norm(sub(b, a)), N0 = nrm ? nrm(p) : norm([p[0], 0, p[2] - FC.z]), S = norm(cross(t, N0)), N = norm(cross(S, t)), rr = typeof r == 'function' ? r(i / (n - 1)) : r;
    for (let k = 0; k < seg; k++) { const q = k / seg * TAU, c = cos(q), s = sin(q), m = norm(add(mul(S, c), mul(N, s / fl))); obV(o, madd(madd(p, S, c * rr), N, s * rr * fl), m, [255, 0, 0, 0], [4, 0, 0, 0], -1, mat, tip, 1, i / n, d0, .9) }
  }
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < seg; k++) { const a = v0 + i * seg + k, b = v0 + i * seg + (k + 1) % seg, c = v0 + (i + 1) % n * seg + k, d = v0 + (i + 1) % n * seg + (k + 1) % seg; o.ix.push(a, c, b, b, c, d) }
  return v0;
}
/* every vertex from v0 on takes the bones and the shape changes of the skin round it, evenly: nothing of a lip or a nostril
   comes through. head(p): how much it goes with the head alone, whatever lies next to it. The skin is read from a few hundred
   points spread over it, each the mean of what lies round it: quick, and even by itself */
function* skinPoints(F) {
  if (F.fcG) return F.fcG;
  const c = .012, g = new Map(), key = (x, y, z) => (x + 64) * 65536 + (y + 64) * 256 + z + 64, m = bodyMor(), pts = [];
  for (let i = 0; i < F.nv; i++) {
    if ((i & 1023) == 0 && outLate()) yield;
    const y = F.P[i * 3 + 1]; if (y < 1.4 || F.head[i] + F.neck[i] + (y < 1.52 ? 1 : 0) < .3 || F.arm[i] > .1 || F.u8[i * HUMV + 16]) continue;
    const k = key(floor(F.P[i * 3] / c), floor(y / c) - 100, floor(F.P[i * 3 + 2] / c)); let q = g.get(k); if (!q) { g.set(k, q = {p: [0, 0, 0], n: 0, w: new Map(), m: new Float64Array(15)}); pts.push(q) }
    for (let a = 0; a < 3; a++) q.p[a] += F.P[i * 3 + a]; for (let a = 0; a < 15; a++) q.m[a] += m[i * 15 + a];
    for (let a = 0; a < 4; a++) { const w = F.u8[i * HUMV + 20 + a]; if (w) { const b = F.u8[i * HUMV + 24 + a]; q.w.set(b, (q.w.get(b) || 0) + w) } } q.n++;
  }
  for (const q of pts) { for (let a = 0; a < 3; a++) q.p[a] /= q.n; for (let a = 0; a < 15; a++) q.m[a] /= q.n; const t = [...q.w].map(([b, w]) => [b, w / q.n / 255]); q.w = t }
  return F.fcG = {g, key, c};
}
/* the bones and shape changes of the skin round a point (G: skinPoints; k: how much it goes with the head alone) */
function clothSkin({g, key, c}, p, k) {
  const x0 = floor(p[0] / c), y0 = floor(p[1] / c) - 100, z0 = floor(p[2] / c), L = [];
  for (let R_ = 1; R_ <= 6 && L.length < 6; R_++) for (let x = x0 - R_; x <= x0 + R_; x++) for (let y = y0 - R_; y <= y0 + R_; y++) for (let z = z0 - R_; z <= z0 + R_; z++) {
    if (R_ > 1 && max(abs(x - x0), abs(y - y0), abs(z - z0)) < R_) continue;
    const q = g.get(key(x, y, z)); if (q) L.push([(q.p[0] - p[0]) ** 2 + (q.p[1] - p[1]) ** 2 + (q.p[2] - p[2]) ** 2, q]);
  }
  if (!L.length) return null;
  let near = 9; for (const x of L) near = min(near, x[0]);
  const W = new Map([[4, k]]), M = new Float64Array(15); let t = 0; for (const x of L) t += x[2] = 1 / (x[0] + near * .5 + 1e-4) ** 2;
  for (const [, q, w] of L) { const u = w / t; for (const [b, x] of q.w) W.set(b, (W.get(b) || 0) + x * u * (1 - k)); for (let a = 0; a < 15; a++) M[a] += q.m[a] * u }
  const s = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4); return {s, tw: s.reduce((a, x) => a + x[1], 0) || 1, M};
}
function* clothFollows(o, F, v0, head = () => 0) {
  const G_ = yield* skinPoints(F);
  for (let v = v0; v < o.mat.length; v++) {
    if ((v & 15) == 0 && outLate()) yield;
    const p = [o.p[v * 3], o.p[v * 3 + 1], o.p[v * 3 + 2]], r = clothSkin(G_, p, head(p)); if (!r) continue;
    for (let a = 0; a < 4; a++) { o.w[v * 4 + a] = r.s[a] ? r.s[a][1] / r.tw * 255 : 0; o.b[v * 4 + a] = r.s[a] ? r.s[a][0] : 0 }
    o.mX.set(v, r.M);
  }
}

/* the cloth of a look over the bare head: {o: mesh, C: field, on(a, s): is this place under it, how deep} */
function* clothFieldOf(F, k, tuck) {
  const c = F.fcC || (F.fcC = {}); if (c[k]) return c[k];
  const R = yield* faceField(F);
  /* bandana: taut from the nose to the cheekbones, falling from there; drawn tight towards the knot */
  if (k == 1) return c[k] = yield* clothField(R, {over: (a, s) => .42 * smooth(2.3, 1.5, abs(a)), hang: a => lerp(.34, 2.4, smooth(.75, 1.7, abs(a))), soft: 5, off: .0036});
  /* balaclava: a knit that stretches: the nose shows as a soft rise, the lips not at all */
  if (k == 2) return c[k] = yield* clothField(R, {over: (a, s) => s < FC.y ? .5 * smooth(1.5, .9, abs(a)) * smooth(1.53, 1.56, s) : 0, hang: (a, s) => lerp(.55, 3, smooth(.4, 1.2, abs(a))), soft: 12, off: .0036});
  /* sack: stiff cloth that rests on the brow, the nose, the ears and the back of the head */
  const E = Float32Array.from(R); for (let j = 0; j < FC.NS; j++) for (let q = 0; q < FC.NA; q++) { const s = FC.s0 + j * FC.ds, a = q / FC.NA * TAU, e = bellAt(abs(a > PI ? a - TAU : a) - 1.62, .22) * bellAt(s - 1.655, .032); E[j * FC.NA + q] += .016 * e }
  return c[k] = yield* clothField(E, {over: (a, s) => s > 1.54 ? .9 : .3, hang: (a, s) => .10, soft: 7, off: .0085});
}
/* the same under a hat or a ghillie suit's hood */
const pressOf = (A, a, s) => ghHood(A) ? max(smooth(1.735, 1.755, s), smooth(1.3, 1.55, abs(a))) : hatPress(A.hat | 0, a, s);
/* under a hat the cloth lies flat on the head: 1 well above the hat's lower edge, 0 below it */
const hatPress = (ht, a, s) => { const w = HAT_WR[ht]; if (!w) return 0; const y = kitMap([0, w - .014 * smooth(.5, 1.4, abs(a)), 0])[1], e = HUMLAND.eyeY; return smooth(-.004, .012, s - (y > e ? e + (y - e) * .9 : y)) };
const bellAt = (x, w) => exp(-x * x / (w * w));

function* faceClothMesh(A, fine) {
  const F = OUTF.F || (yield* humFactsG()), k = faceCloth(A); if (!F || !k) return null;
  const C = yield* clothFieldOf(F, k), tuck = faceClothKey(A), o = obNew();
  yield* (k == 1 ? bandanaMesh : k == 2 ? balaclavaMesh : sackMesh)(o, F, C, A, fine, tuck);
  return obBytes(o);
}
/* ---------- bandana ---------- */
function* bandanaMesh(o, F, C, A, fine, tuck) {
  const NU = fine ? 105 : 33, NV = fine ? 40 : 10;
  /* folds: gathered at the knot, fanning out over the cheeks and running out toward the nose; below the chin it hangs in a
     few soft ones. v: 0 at the upper edge, 1 at the hem */
  const fold = (a, v) => {
    const b = abs(a), side = a > 0 ? 3.1 : 7.7, g = smooth(.25, 1.35, b), n = n3(b * 1.3, v * 2.2, side), w = v * 17 + n * 8 + side + b * 1.7;
    /* creases have one soft side and one sharp one */
    const cr = x => { const s = sin(x); return s + .35 * sin(2 * x + .6) }, taut = cr(w) * .0030 + cr(w * 1.9 + side * 2) * .0011;
    const drop = smooth(.36, .9, v) * smooth(1.15, .15, b), dn = cr(a * 8.5 + 1.3 + n3(a * 1.6, v * 1.7, 2.2) * 5 + v * 1.5);
    return taut * (.34 + .66 * g) * smooth(.02, .2, v) * smooth(1.04, .92, v * smooth(.6, 2, b)) * smooth(2.9, 1.9, b * .95) + dn * .0046 * drop;
  };
  const S = yield* clothSheet(o, F, C, {NU, NV, mat: 25, th: .0024, at: (u, v) => {
    /* more columns in front, where it is seen from close by */
    const t = u * 2 - 1, a = t * (.72 + .28 * t * t) * PI, yT = bandTop(a), yH = bandHem(a, tuck), q = v; return [a, lerp(yT, yH, q), .0004 + fold(a, q) + .0016 * smooth(.10, 0, q)/* (the folded edge is two layers thick) */ + .0036 * smooth(1.9, 2.4, abs(a))/* (over the hair at the back) */ - (tuck == 2 ? .030 * smooth(1.556, 1.522, lerp(yT, yH, q)) * smooth(1.5, .6, abs(a)) : 0), .16 * smooth(.6, 1, q) * smooth(.8, .1, abs(a)), clamp(.86 + fold(a, q) * 60, .55, 1)];
  }, d: (a, s) => [clamp((s - bandHem(a, 0)) / .06), clamp(.5 + a / 7)]});
  void S; yield;
  /* the knot at the nape and its two ends */
  const kz = p => p, c = fcPos(PI, 1.5995, fcAt(C, PI, 1.5995) + .0095); void kz;
  const ball = (m, r, sq) => { const v0 = o.mat.length, NA = fine ? 12 : 7, NB = fine ? 8 : 5; for (let j = 0; j <= NB; j++) for (let i = 0; i < NA; i++) { const t = i / NA * TAU, e = (j / NB - .5) * PI, n = [cos(t) * cos(e), sin(e), sin(t) * cos(e)], w = 1 + .10 * sin(t * 3 + e * 4); obV(o, add(m, [n[0] * r * sq[0] * w, n[1] * r * sq[1] * w, n[2] * r * sq[2] * w]), n, [255, 0, 0, 0], [4, 0, 0, 0], -1, 25, 0, 0, .5, .5, .85) } for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const a = v0 + j * NA + i, b = v0 + j * NA + (i + 1) % NA; o.ix.push(a, a + NA, b, b, a + NA, b + NA) } };
  ball(c, .0125, [1.05, .95, .72]);
  for (const s of [-1, 1]) {
    const v0 = o.mat.length, n = fine ? 9 : 5, L = s > 0 ? .066 : .056, D = norm([s * .52, -.82, -.26]); let p = add(c, [s * .006, -.004, -.002]);
    for (let j = 0; j <= n; j++) {
      const t = j / n, w = .006 + .0125 * smooth(0, .45, t) * (1 - .55 * smooth(.55, 1, t)), d = norm(add(D, [s * .25 * t, -.5 * t, .22 * t - .1])), S_ = norm(cross(d, [s * .25, .1, -1])), N = norm(cross(S_, d));
      for (let i = -2; i <= 2; i++) obV(o, madd(madd(p, S_, i / 2 * w), N, .0022 * sin(i * 1.7 + t * 5 + s) + .003 * (1 - abs(i) / 2) * (1 - t)), N, [255, 0, 0, 0], [4, 0, 0, 0], -1, 25, .5 * t, 0, .1 + .4 * (1 - abs(i) / 2), .5, .95);
      p = madd(p, d, L / n);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const a = v0 + j * 5 + i, b = a + 1; o.ix.push(a, a + 5, b, b, a + 5, b + 5) }
  }
  yield* clothFollows(o, F, 0, p => p[2] < -.02 ? .8 : .25 * smooth(1.54, 1.48, p[1]));
}
/* ---------- balaclava ---------- */
function* balaclavaMesh(o, F, C, A, fine) {
  const NU = fine ? 96 : 40, NV = fine ? 64 : 26, s1 = FC.y + FC.k * PI / 2, hat = HAT_COVERS[A.hat | 0], hem = a => ((A.hat | 0) == 3 ? 1.528 /* (ends inside a hood) */ : 1.474) + .024 * (1 - cos(a)) * .5;
  yield* clothSheet(o, F, C, {NU, NV, round: 1, mat: 26, th: .0026, lipT: 0,
    /* under a hat only as far up as its edge needs */
    cover: (u, v) => !hat || v > .2,
    at: (u, v) => {
      const a = u * TAU, a_ = a > PI ? a - TAU : a, s = lerp(s1 - .0005, hem(a), v), nk = smooth(1.555, 1.525, s), w = n3(sin(a) * 2.2 + 5, cos(a) * 2.2 + 3, s * 9);
      /* it bunches up a little round the neck, and lies over the collar */
      return [a_, s, nk * (.0016 + .0022 * sin(s * 420 + w * 9 + sin(a_ * 2) * 1.6)) * smooth(1.474, 1.50, s) + .007 * smooth(1.496, 1.474, s) + .0007 * (w - .5) - ((A.hat | 0) == 3 ? .055 * smooth(1.562, 1.535, s) * smooth(1.6, .6, abs(a_)) : 0)];   // (in under the front of a hood)
    }});
  yield;
  /* the opening's rolled, ribbed edge (the hole itself is left out by the shader: slotOf) */
  const n = fine ? 72 : 36, pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU, c = cos(t), s = sin(t), m = pow(pow(abs(c), 3.2) + pow(abs(s), 3.2), -1 / 3.2), x = c * m * .0565, y = 1.6745 - .0035 * smooth(.018, 0, abs(x)) + s * m * .0205;
    let a = asin(clamp(x / .1, -1, 1)); for (let q = 0; q < 6; q++) a = asin(clamp(x / fcAt(C, a, y), -.95, .95)); pts.push(fcPos(a, y, fcAt(C, a, y) + .0006));
  }
  cordOn(o, pts, .0032, {mat: 26, closed: 1, fl: .8, seg: fine ? 8 : 5});
  yield* clothFollows(o, F, 0, p => smooth(1.60, 1.64, p[1]));
}
/* ---------- sack ---------- */
const ROPE_Y = a => 1.513 + .006 * sin(a * 1 + .6) + .007 * (1 - cos(a)) * .5;
function* sackMesh(o, F, C, A, fine, tuck) {
  const NU = fine ? 112 : 44, NV = fine ? 60 : 26, s1 = FC.y + FC.k * PI / 2, R = F.fcR, hat = HAT_COVERS[A.hat | 0], end = a => (tuck ? ROPE_Y(a) - .008 + ((A.hat | 0) == 3 ? .035 * (1 - cos(a)) : 0) : 1.468 + .012 * sin(a * 3 + 1) + .008 * sin(a * 7)) + .012 * (1 - cos(a)) * .5;
  const lift = (a, s) => {
    const y0 = ROPE_Y(a), w = n3(sin(a) * 1.7 + 4, cos(a) * 1.7 + 8, s * 7), w2 = n3(sin(a) * 4 + 1, cos(a) * 4 + 2, s * 16);
    /* the two corners of the bag, one flopped over; big soft folds between what it rests on; pulled in under the rope, the
       folds deepening toward it, and flaring out below */
    const lo = smooth(1.70, 1.58, s), dr = lo * smooth(1.50, 1.56, s) * (sin(a * 9 + 3 * w + 1) + .5 * sin(a * 17 + 6 * w2));
    const cor = .030 * bellAt(abs(a) - (a > 0 ? 1.45 : 1.6), .42) * bellAt(s - (a > 0 ? 1.785 : 1.772), .022) * (hat || tuck == 2 ? 0 : 1), big = (.0085 * (w - .5) * 2 + .0028 * (w2 - .5) * 2) * smooth(.0, .06, hypot(a, (s - 1.673) * 9) - .30) + .0042 * dr;
    const g = smooth(.105, .012, s - y0) * smooth(-.05, -.004, s - y0), pl = sin(a * 13 + 2.2 * w + sin(a * 3) * 1.4) * .6 + sin(a * 23 + 5 * w2) * .4, neck = fcAt(R, a, y0) + .0065, own = fcAt(C, a, s);
    let r = own + cor + big; const near = smooth(.052, .004, abs(s - y0) * (s < y0 ? 1.25 : 1));
    r = lerp(r, max(neck, s < y0 ? neck + (y0 - s) * 1.05 : neck), s < y0 ? 1 : near) + pl * .0052 * g * smooth(0, .010, abs(s - y0)) + (s < y0 ? pl * .005 * smooth(0, .03, y0 - s) : 0);
    return lerp(max(r, fcAt(R, a, s) + .004), fcAt(R, a, s) + .0025, pressOf(A, a, s)) - own;
  };
  yield* clothSheet(o, F, C, {NU, NV, round: 1, mat: 27, th: .0016, lipT: 0, cover: (u, v) => !hat || v > .2, at: (u, v) => {
    const a = u * TAU, a_ = a > PI ? a - TAU : a, s = lerp(s1 - .0005, end(a_), v); return [a_, s, lift(a_, s), .25 * smooth(1.50, 1.47, s)];
  }, d: (a, s) => [clamp((s - end(a)) / .02), .5]});
  yield;
  /* the rope: twice round the neck, tied in front at one side, two ends hanging (none under a hood: it lay outside it) */
  if ((A.hat | 0) != 3) { for (const [dy, r0] of [[0, 0], [.0072, .0008]]) {
    const n = fine ? 60 : 28, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU - PI, y = ROPE_Y(a) + dy + .0015 * sin(a * 2 + dy * 900); pts.push(fcPos(a, y, fcAt(R, a, ROPE_Y(a)) + .0085 + r0)) }
    cordOn(o, pts, .0042, {mat: 27, closed: 1, seg: fine ? 7 : 4, d0: 1});
  }
  const ka = .5, kp = fcPos(ka, ROPE_Y(ka) + .003, fcAt(R, ka, ROPE_Y(ka)) + .0135);
  for (const [s, L] of [[-1, .055], [1, .072]]) { const pts = [], n = fine ? 8 : 5; for (let i = 0; i < n; i++) { const t = i / (n - 1); pts.push(add(kp, [s * (.004 + .018 * t), -L * t + .006 * sin(t * 3), .004 + .016 * t - .010 * t * t])) } cordOn(o, pts, t => .0036 * (1 - .25 * t), {mat: 27, seg: fine ? 6 : 4, d0: 1, tip: .1}) }
  cordOn(o, [add(kp, [-.009, .004, 0]), add(kp, [-.003, .001, .004]), add(kp, [.003, -.001, .004]), add(kp, [.009, .003, 0])], t => .0066 - .005 * abs(t - .5), {mat: 27, seg: fine ? 7 : 5, d0: 1}); }
  yield* clothFollows(o, F, 0, p => .85 * smooth(1.56, 1.60, p[1]));
}

/* which of the body's vertices the cloth hides: under[i] = 1 (14d-cover headCover) */
function* faceClothUnder(F, A, under) {
  const k = faceCloth(A); if (!k) return; const C = yield* clothFieldOf(F, k), tuck = faceClothKey(A);
  for (let i = 0; i < F.nv; i++) {
    const y = F.P[i * 3 + 1]; if (y < 1.462 || F.head[i] + F.neck[i] < .4 || F.u8[i * HUMV + 16] && F.u8[i * HUMV + 16] != 4) continue;
    const [a, s, r] = fcInv(F.P[i * 3], y, F.P[i * 3 + 2]); if (r > fcAt(C, a, s) + .012 && k != 3) continue;
    if (k == 1 ? s < bandTop(a) - .001 && s > max(bandHem(a, tuck) + .004, 1.548)/* (below the chin it hangs free: one can look up under it) */ : k == 2 ? s > 1.475 && !(F.P[i * 3 + 2] > FC.z && slotOf(F.P[i * 3], y) < .04)
      : s > 1.49 && !(F.P[i * 3 + 2] > FC.z && HOLES.some(h => hypot((F.P[i * 3] - h[0]) / h[2], (y - h[1]) / h[3]) < 1.2))) under[i] = 1;
  }
}
/* the same edges for the shaders: fcEdge(p): how far a point of the head is under the cloth's edge (metres, + under), for
   uCover.x (bandana), .y (1 balaclava, 2 sack); and the holes in the cloth itself */
const faceClothGLSL = () => `float fcTop(vec3 p){return 1.6115+.0415*smoothstep(1.75,.22,abs(atan(p.x,p.z-${FC.z.toFixed(4)})));}
float fcHem(vec3 p){float a=atan(p.x,p.z-${FC.z.toFixed(4)});return 1.5885-.114*clamp(1.035-length(vec2(a,.05))/1.62,0.,1.);}
float fcSlot(vec3 p){float x=abs(p.x);return pow(pow(x/.0565,3.2)+pow(abs(p.y-(1.6745-.0035*smoothstep(.018,0.,x)))/.0205,3.2),1./3.2)-1.;}
float fcHoles(vec3 p){vec4 h=p.x>0.?vec4(${HOLES[0].map(v => v.toFixed(4)).join()}):vec4(${HOLES[1].map(v => v.toFixed(4)).join()});return length((p.xy-h.xy)/h.zw)-1.;}
/* the soft shade a cloth's edge throws on the skin beside it (1: none); behind a sack it is dark */
float fcShade(vec3 p){float k=1.;
 if(uCover.x>.5){float e=p.y-fcTop(p),h=fcHem(p)-p.y;k=e>-.006?1.-.55*smoothstep(.013,-.001,e):1.-.45*smoothstep(.07,.0,h)*step(.03,p.z);}
 else if(uCover.y>1.5)k=.20+.30*smoothstep(-.1,-.9,fcHoles(p));
 else if(uCover.y>.5&&p.z>.03)k=1.-.55*smoothstep(-.32,.02,fcSlot(p));return k;}`;
/* how the cloth looks (13-charshader, uKind 1): 25 printed cotton, 26 knit, 27 sacking and rope */
const faceClothFS = () => `else if(M==25){/* bandana: thin cotton with a white print: small flowers and drops in rows, a border of lines and dots along the hem */
   vec3 b=abs(uPal[7]);A=b*(.80+.28*f);float an=atan(p.x,p.z-${FC.z.toFixed(4)});vec2 q=vec2(an*.098,p.y)/.0165;q.x+=.5*step(1.,mod(q.y,2.));vec2 id=floor(q),c=fract(q)-.5;float odd=mod(id.x+id.y,2.),r=length(c),w=px/.0165*1.2;
   float t=atan(c.y,c.x),pt=.20+.075*cos(t*5.);float m=odd>.5?smoothstep(pt+w,pt-w,r)-smoothstep(.10+w,.10-w,r)+smoothstep(.055+w,.055-w,r):0.;
   if(odd<.5){vec2 e=c;e.y+=.05;float dr=length(vec2(e.x+e.y*e.y*.9,e.y*.72))-.13*(1.-smoothstep(-.05,.34,e.y));m=smoothstep(w,-w,abs(dr-.012)-.022)+smoothstep(.04+w,.04-w,length(e+vec2(0.,.03)));}
   m+=smoothstep(.040+w,.040-w,length(abs(c)-.46));
   float hd=vD.x*.06,wh=max(px*1.2,.0002),bd=smoothstep(.0195+wh,.0195-wh,hd);
   float ln=smoothstep(.0007+wh,.0007-wh,abs(hd-.0195))+smoothstep(.0005+wh,.0005-wh,abs(hd-.0168))+smoothstep(.0009+wh,.0009-wh,abs(hd-.0055));
   vec2 bq=vec2(fract(an*.098/.0085)-.5,(hd-.0112)/.0085);float bw=px/.0085*1.2;ln+=smoothstep(.27+bw,.27-bw,length(bq))-smoothstep(.13+bw,.13-bw,length(bq));
   m=mix(clamp(m,0.,1.),clamp(ln,0.,1.),bd);A=mix(A,vec3(.50,.47,.42)*(.85+.2*f),m*.80);
   float wv=sin(p.x*2600.+p.z*2600.)*sin(p.y*2600.)*FD(2600.);A*=1.+.08*wv;g=nz3(vec3(an*7.,p.y*75.+an*an*4.,1.))*vec3(.3,1.1,.3)*smoothstep(1.64,1.60,p.y)+nz3(p*vec3(60.,90.,60.))*.25+nz3(p*1100.)*.12*FD(5000.);R=.92;sp=.015;tr=.22;
   if(!gl_FrontFacing){A*=.45;ao*=.5;}}
  else if(M==26){/* balaclava: a fine rib knit, ribs running up over the head, closer at the edge of the opening */
   A=uPal[5]*1.15;float an=atan(p.x,p.z-${FC.z.toFixed(4)}),up=p.y>${FC.y.toFixed(3)}?1.:0.,rf=vM.z>.5?0.:an*.095,kf=FD(2100.);
   float rb=vM.z>.5?.5+.5*sin(vD.x*6.2832*64.):.5+.5*sin(rf*2100.);float st=.5+.5*sin(p.y*2600.+(rb-.5)*3.);float ff=FD(2600.);if(vM.z>.5)kf=FD(2600.);
   A*=(.80+.35*mix(.5,rb,kf))*(.92+.16*mix(.5,st,ff))*(.86+.28*f);float fz=v3(p*vec3(240.,170.,240.))-.5;A*=1.+.25*fz*FD(1400.);
   vec3 sd=normalize(vec3(cos(an),0.,-sin(an))+1e-4);if(vM.z<.5)g=sd*cos(rf*2100.)*.5*kf;g+=nz3(p*700.)*.30*FD(4200.)+nz3(p*46.)*.35;R=.97;sp=.012;tr=.25;
   if(!gl_FrontFacing){A*=.35;ao*=.4;}}
  else if(M==27){/* sacking: coarse jute, an open weave with thick and thin threads, old stains; the rope is twisted from the same */
   vec3 b=uPal[14];float an=atan(p.x,p.z-${FC.z.toFixed(4)});
   if(vD.y>.9){float tw=.5+.5*sin(dot(p,vec3(900.,620.,900.))+an*60.);A=b*1.25*mix(.8,.45+.8*tw,FD(1200.));g=nz3(p*900.)*.5*FD(5000.)+vec3(tw-.5)*.5*FD(1200.);R=.95;sp=.01;tr=.1;}
   else{float u=an*.105,v=p.y+(fb(p*30.)-.5)*.004;u+=(fb(p*31.+4.)-.5)*.004;float fq=3700.,fd=FD(fq);
    float w1=.5+.5*sin(u*fq),w2=.5+.5*sin(v*fq),t1=v3(vec3(floor(u*fq/6.2832)*1.7,v*60.,1.)),t2=v3(vec3(floor(v*fq/6.2832)*2.3,u*60.,7.));float ov=step(.5,fract((floor(u*fq/6.2832)+floor(v*fq/6.2832))*.5));
    float wv=mix(w1*(.6+.8*t1),w2*(.6+.8*t2),ov);A=b*(.78+.4*f)*mix(.86,.42+.95*wv,fd);A*=.80+.4*mix(.5,t1*.5+t2*.5,FD(500.));
    /* damp and dirt: darker where mouth and breath are, and at the lower edge */
    float br=smoothstep(.034,.008,length(vec2(p.x*.8,p.y-1.598)))*step(.05,p.z);A*=1.-.38*br*(.6+.8*fb(p*60.));A=mix(A,vec3(.045,.032,.02),smoothstep(.52,.75,fb(p*11.+3.))*.55);A*=mix(.6,1.,smoothstep(1.47,1.54,p.y));
    if(p.z>.04){float hs=fcHoles(p);A*=mix(.45,1.,smoothstep(.0,.22,hs));}
    g=vec3(w1-.5,w2-.5,0.)*.55*fd+nz3(p*vec3(32.,26.,32.))*.55;R=.97;sp=.008;tr=.3;if(!gl_FrontFacing){A*=.25;ao*=.3;}}}`;
