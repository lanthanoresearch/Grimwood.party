/* ===== Garments that hang: the body's envelope, and cloth draped over it (docs/work/gear.md, docs/work/people.md) =====
   Loose cloth does not follow every dip of a body: it rests on the furthest-out parts (chest, shoulder blades,
   buttocks) and hangs nearly straight below them. So, per height slice, we take the convex hull of the body's
   cross-section (its envelope: it bridges the cleft of the buttocks, the small of the back, the hollow under a bust)
   and let it tuck back in only slowly going down (cloth hangs).
   - Coats, jackets and the vest keep their sleeves (14b bodyLayer) but their body is pushed out onto this envelope.
   - The poncho and the cloak are tents: built over the body as it mostly stands (arms hanging at the sides), so the
     cloth falls over the shoulders and arms instead of having sleeves, then carried back into the rest pose through
     the body's own skin weights (the inverse of that pose), so they move with the arms and legs under them.
   Angles go round the body's axis: 0 = front (+z), +PI/2 = the person's left (+x). */

/* ---------- the envelope ----------
   pos: vertex positions (rest pose or posed); sel(i): which vertices count; hang: how fast cloth may tuck back in
   going down (metres per metre). A generator: it yields when its slice of the frame is used up. */
function* envBuild(F, pos, tris, sel, y0, y1, dy, hang, NA = 96, lean = 0) {   // lean: the axis moves back below a belly; cloth hanging from it does not
  const NY = round((y1 - y0) / dy) + 1, S = Array.from({length: NY}, () => []);
  /* where each edge of the surface crosses each slice, exactly */
  for (let t = 0; t < tris.length; t += 3) {
    if ((t & 4095) == 0 && outLate()) yield;
    for (let k = 0; k < 3; k++) {
      const a = tris[t + k], b = tris[t + (k + 1) % 3]; if (a > b || !sel(a) || !sel(b)) continue;   // each shared edge once
      const ya = pos[a * 3 + 1], yb = pos[b * 3 + 1], j0 = max(0, ceil((min(ya, yb) - y0) / dy)), j1 = min(NY - 1, floor((max(ya, yb) - y0) / dy));
      for (let j = j0; j <= j1; j++) { const f = yb != ya ? (y0 + j * dy - ya) / (yb - ya) : 0; S[j].push(lerp(pos[a * 3], pos[b * 3], f), lerp(pos[a * 3 + 2], pos[b * 3 + 2], f)) }
    }
  }
  if (outLate()) yield;
  /* each slice's centre (middle front to back), smoothed over height so the axis never jumps */
  const cz = new Float32Array(NY), has = new Uint8Array(NY);
  for (let j = 0; j < NY; j++) { const s = S[j]; if (s.length < 8) continue; let lo = 1e9, hi = -1e9; for (let k = 1; k < s.length; k += 2) { lo = min(lo, s[k]); hi = max(hi, s[k]) } cz[j] = (lo + hi) / 2; has[j] = 1 }
  for (let j = 1; j < NY; j++) if (!has[j]) cz[j] = cz[j - 1];
  for (let j = NY - 2; j >= 0; j--) if (!has[j]) cz[j] = cz[j + 1];
  for (let n = 0; n < 12; n++) for (let j = 1; j < NY - 1; j++) cz[j] = (cz[j - 1] + 2 * cz[j] + cz[j + 1]) / 4;
  /* the hull of each slice, as a radius per angle */
  const R = new Float32Array(NY * NA);
  for (let j = 0; j < NY; j++) {
    if ((j & 15) == 0 && outLate()) yield;
    const s = S[j]; if (s.length < 6) continue;
    const H = hull2(s, cz[j]);
    for (let q = 0; q < NA; q++) {
      const a = q / NA * TAU, dx = sin(a), dz = cos(a); let best = 0;
      for (let k = 0; k < H.length; k += 2) {
        const ax = H[k], az = H[k + 1], bx = H[(k + 2) % H.length], bz = H[(k + 3) % H.length], ex = bx - ax, ez = bz - az, den = dx * ez - dz * ex;
        if (abs(den) < 1e-12) continue;
        const t = (ax * ez - az * ex) / den, u = (ax * dz - az * dx) / den;
        if (u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t;
      }
      R[j * NA + q] = best;
    }
  }
  /* cloth hangs: from the top down, it may come back in only slowly */
  for (let j = NY - 2; j >= 0; j--) for (let q = 0; q < NA; q++) { const o = j * NA + q; R[o] = max(R[o], R[o + NA] - hang * dy + (lean ? (cz[j + 1] - cz[j]) * cos(q / NA * TAU) : 0)) }
  return {R, cz, y0, dy, NY, NA};
}
/* the convex hull (x, z - cz pairs, counter-clockwise) of a flat list of x, z pairs */
function hull2(s, cz) {
  const n = s.length >> 1, ix = Array.from({length: n}, (_, i) => i).sort((a, b) => s[a * 2] - s[b * 2] || s[a * 2 + 1] - s[b * 2 + 1]);
  const X = i => s[i * 2], Z = i => s[i * 2 + 1] - cz, cr = (o, a, b) => (X(a) - X(o)) * (Z(b) - Z(o)) - (Z(a) - Z(o)) * (X(b) - X(o)), L = [], U = [];
  for (const i of ix) { while (L.length >= 2 && cr(L[L.length - 2], L[L.length - 1], i) <= 0) L.pop(); L.push(i) }
  for (let k = n - 1; k >= 0; k--) { const i = ix[k]; while (U.length >= 2 && cr(U[U.length - 2], U[U.length - 1], i) <= 0) U.pop(); U.push(i) }
  L.pop(); U.pop();
  const out = []; for (const i of L.concat(U)) out.push(X(i), Z(i)); return out;
}
/* the envelope's radius at height y, angle a (bilinear), and its axis there */
function envAt(E, y, a) {
  const fy = clamp((y - E.y0) / E.dy, 0, E.NY - 1), j = min(E.NY - 2, floor(fy)), ty = fy - j;
  const fq = (((a / TAU) % 1) + 1) % 1 * E.NA, q0 = floor(fq) % E.NA, q1 = (q0 + 1) % E.NA, tq = fq - floor(fq), R = E.R, NA = E.NA;
  return lerp(lerp(R[j * NA + q0], R[j * NA + q1], tq), lerp(R[(j + 1) * NA + q0], R[(j + 1) * NA + q1], tq), ty);
}
function envCz(E, y) { const fy = clamp((y - E.y0) / E.dy, 0, E.NY - 1), j = min(E.NY - 2, floor(fy)); return lerp(E.cz[j], E.cz[j + 1], fy - j) }
/* push a point out onto the envelope (plus ease) along its own direction from the axis; k: how much (0..1) */
function envPush(E, q, ease, k = 1) {
  const cz = envCz(E, q[1]), dx = q[0], dz = q[2] - cz, r = hypot(dx, dz) || 1e-6, need = envAt(E, q[1], atan2(dx, dz)) + ease;
  if (r >= need) return q;
  const s = 1 + (need - r) / r * k; return [dx * s, q[1], cz + dz * s];
}
/* the body without its arms, at rest (coats, jackets, vest, scarf): cached */
function* envRest(F) {
  if (F.envR) return F.envR;
  const L = HUM.lods[0], tris = HUM.cpu.idx.subarray(L[0], L[0] + L[1]);
  return F.envR = yield* envBuild(F, F.P, tris, i => F.arm[i] < .2 && F.hand[i] < .02 && !(F.head[i] > .5 && F.P[i * 3 + 1] > 1.5), .45, 1.6, .004, .2);
}

/* ---------- the body as people mostly stand: arms hanging at their sides ----------
   The rest pose holds the arms out at about 50 degrees, forearms reaching forward. People stand (and mostly walk)
   with the upper arm hanging straight down and the forearm down along the thigh: GAR_EL / GAR_WR are where the rig
   puts the left elbow and wrist when standing (measured from the game's own idle pose; the right is the mirror).
   Returns, per bone, how it moves from the rest pose (to carry cloth built on this pose back to the rest pose). */
const GAR_EL = [.224, 1.174, .027], GAR_WR = [.203, .905, .064];
const garArm = b => b == 5 || b == 6 || b == 7 || (b >= 18 && b < 33) ? 1 : b == 8 || b == 9 || b == 10 || b >= 33 ? -1 : 0;
/* the rotation turning unit vector a onto unit vector b (3x3, column-major) */
function rotTo(a, b) {
  const v = cross(a, b), c = dot(a, b), k = 1 / (1 + c + 1e-9), [x, y, z] = v;
  return [c + x * x * k, z + x * y * k, -y + x * z * k, -z + x * y * k, c + y * y * k, x + y * z * k, y + x * z * k, -x + y * z * k, c + z * z * k];
}
function garBone(b) {   // [rotation, translation] of bone b in the arms-down pose, or null (it stays)
  const s = garArm(b); if (!s) return null;
  const X = p => [p[0] * s, p[1], p[2]], sh = s > 0 ? HJ.shL : HJ.shR, el = s > 0 ? HJ.elL : HJ.elR, wr = s > 0 ? HJ.wrL : HJ.wrR, eT = X(GAR_EL), wT = X(GAR_WR);
  if (b == 5 || b == 8) { const R = rotTo(norm(sub(el, sh)), norm(sub(eT, sh))); return [R, sub(sh, m3v(R, sh))] }
  /* the forearm, the hand and the fingers: turned about the elbow, which has moved */
  const R = rotTo(norm(sub(wr, el)), norm(sub(wT, eT))); return [R, sub(eT, m3v(R, el))];
}
function armsDown(F) {
  if (F.down) return F.down;
  const P = new Float32Array(F.nv * 3), M = [];
  for (let b = 0; b < BN; b++) M[b] = garBone(b);
  for (let i = 0; i < F.nv; i++) {
    const p = bodyP(F, i), [w, bb] = bodyWB(F, i); let x = 0, y = 0, z = 0, s = 0;
    for (let k = 0; k < 4; k++) { if (!w[k]) continue; const m = M[bb[k]], q = m ? add(m3v(m[0], p), m[1]) : p, ww = w[k] / 255; x += q[0] * ww; y += q[1] * ww; z += q[2] * ww; s += ww }
    s = s || 1; P[i * 3] = x / s; P[i * 3 + 1] = y / s; P[i * 3 + 2] = z / s;
  }
  return F.down = P;
}
/* the inverse of a 3x3 (column-major) */
function inv3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C || 1e-9;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}
/* a spatial grid over chosen vertices of a posed body, for the nearest few */
function garGrid(F, pos, sel, c = .04) {
  const g = new Map(), key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512;
  for (let i = 0; i < F.nv; i++) if (sel(i)) { const k = key(floor(pos[i * 3] / c), floor(pos[i * 3 + 1] / c), floor(pos[i * 3 + 2] / c)); let L = g.get(k); if (!L) g.set(k, L = []); L.push(i) }
  return {g, c, pos, key};
}
function garNear(G, p, n) {
  const {g, c, pos, key} = G, x0 = floor(p[0] / c), y0 = floor(p[1] / c), z0 = floor(p[2] / c), best = [];
  for (let R = 1; R <= 4 && best.length < n; R++) {
    best.length = 0;
    for (let x = x0 - R; x <= x0 + R; x++) for (let y = y0 - R; y <= y0 + R; y++) for (let z = z0 - R; z <= z0 + R; z++) {
      const L = g.get(key(x, y, z)); if (!L) continue;
      for (const i of L) best.push([(pos[i * 3] - p[0]) ** 2 + (pos[i * 3 + 1] - p[1]) ** 2 + (pos[i * 3 + 2] - p[2]) ** 2, i]);
    }
  }
  best.sort((a, b) => a[0] - b[0]); return best.slice(0, n);
}

/* the cloth of a tent falls over the shoulders and upper arms; forearms and hands come out from under it */
const garUnder = (F, i) => F.head[i] < .4 && F.hand[i] < .3 && !(F.arm[i] > .5 && F.aT[i] > .62);
/* the envelope of the body as it stands, arms down (tents hang over it): cached */
function* envDown(F) { if (F.envD) return F.envD; const L = HUM.lods[0], T = HUM.cpu.idx.subarray(L[0], L[0] + L[1]); return F.envD = yield* envBuild(F, armsDown(F), T, i => garUnder(F, i), .45, 1.6, .004, .22) }
/* the neckline: for each angle, the height at which the body, going down from the jaw, is first ro wide. Cloth that
   starts there lies on the shoulders and round the neck, instead of standing open at the width of the shoulders */
function neckTop(E, ro) {
  const N = 96, H = new Float32Array(N), T = new Float32Array(N);
  for (let q = 0; q < N; q++) { let y = 1.56; while (y > 1.4 && envAt(E, y, q / N * TAU) < ro) y -= .002; H[q] = y }
  for (let n = 0; n < 6; n++) { for (let q = 0; q < N; q++) T[q] = (H[(q + N - 1) % N] + 2 * H[q] + H[(q + 1) % N]) / 4; H.set(T) }
  return a => { const f = (((a / TAU) % 1) + 1) % 1 * N, q = floor(f) % N; return max(lerp(H[q], H[(q + 1) % N], f - floor(f)), 1.478 + .013 * (1 - cos(a))) };   // never dipping in a V, front or back
}

/* how thick the neck is */
const neckR = E => { let s = 0; for (let q = 0; q < 24; q++) s += envAt(E, 1.53, q / 24 * TAU) / 24; return s };

/* ---------- a tent of cloth over the arms-down body ----------
   opt: mat; top(a), hem(a): heights of the collar and the hem; neck: how wide the body is at that collar; ease(f, a): how far off the envelope (f: 0 collar ..
   1 hem); op(y): half-angle of an opening down the front (none: closed all round); fold: depth of the hanging folds;
   th: thickness; loose: how much the hem sways; NA columns, NR rows. */
function* tentMesh(o, F, opt) {
  const Pd = armsDown(F), L0 = HUM.lods[0], tris = HUM.cpu.idx.subarray(L0[0], L0[0] + L0[1]);
  const under = i => garUnder(F, i), E = yield* envDown(F);
  /* it covers the body under it, as it stands, from the collar to the hem, all round but for an opening */
  for (let i = 0; i < F.nv; i++) {
    if (!under(i) || F.head[i] > .1 || F.neck[i] > .6) continue;
    const y = Pd[i * 3 + 1], a = atan2(Pd[i * 3], Pd[i * 3 + 2] - envCz(E, y));
    if (y < opt.top(a) && y > opt.hem(a) && !(opt.op && abs(a) < opt.op(y) + .04)) o.under[i] = 2;
  }
  const NA = opt.NA, NR = opt.NR, open = !!opt.op, C = open ? NA + 1 : NA, N = C * NR, v0 = o.mat.length, i0 = o.ix.length;
  const Ff = new Float32Array(N), Aa = new Float32Array(N);
  /* 1. each column: a line from the collar down to the hem over the envelope, resampled evenly along its length */
  const sheet = function* (E, top) {
  const G = new Float32Array(N * 3);
  for (let c = 0; c < C; c++) {
    if ((c & 7) == 0 && outLate()) yield;
    const u = c / NA, angAt = y => { const h = open ? opt.op(y) : 0; return h + u * (TAU - 2 * h) };
    const am = angAt(1.1), yT = top(am), yH = opt.hem(am), pts = [];
    for (let y = yT; ; y -= .004) {
      const yy = max(y, yH), a = angAt(yy), f = (yT - yy) / (yT - yH), e = envAt(E, yy, a);
      /* soft folds hang from the shoulders and deepen toward the hem */
      const w = sin(a * 9 + 2.4 * n3(a * 2.1, yy * .9, 3.3)) * .6 + (n3(a * 6.5, yy * 2.2, 7.1) - .5) * 1.2;
      const r = max(e + opt.ease(f, a) + (opt.fold || 0) * smooth(.05, .7, f) * w, e + (opt.th || .005) + .004), cz = envCz(E, yy);
      pts.push(sin(a) * r, yy, cz + cos(a) * r, f, a);
      if (yy <= yH) break;
    }
    const n = pts.length / 5, S = new Float32Array(n);
    for (let k = 1; k < n; k++) S[k] = S[k - 1] + hypot(pts[k * 5] - pts[k * 5 - 5], pts[k * 5 + 1] - pts[k * 5 - 4], pts[k * 5 + 2] - pts[k * 5 - 3]);
    for (let r = 0, k = 0; r < NR; r++) {
      const s = r / (NR - 1) * S[n - 1]; while (k < n - 2 && S[k + 1] < s) k++;
      const t = S[k + 1] > S[k] ? clamp((s - S[k]) / (S[k + 1] - S[k])) : 0, v = c * NR + r;
      for (let j = 0; j < 3; j++) G[v * 3 + j] = lerp(pts[k * 5 + j], pts[k * 5 + 5 + j], t);
      Ff[v] = lerp(pts[k * 5 + 3], pts[k * 5 + 8], t); Aa[v] = lerp(pts[k * 5 + 4], pts[k * 5 + 9], t);
    }
  }
  return G; };
  /* the same sheet over the bodies at the ends of the sliders: how far each point of it moves is its shape change (14f).
     A thicker neck comes out of a wider neckline, higher up on fuller shoulders */
  const Ends = yield* endsOf(F, 'down'), topOf = E => neckTop(E, opt.neck + max(-.012, neckR(E) - neckR(Ends.base))), G0 = yield* sheet(Ends.base, topOf(Ends.base)), Gs = [];
  for (const e of Ends.ends) Gs.push(yield* sheet(e.E, topOf(e.E)));
  const G = yield* sheet(E, opt.top);
  if (outLate()) yield;
  const at = (c, r) => open ? clamp(c, 0, C - 1) * NR + clamp(r, 0, NR - 1) : ((c + C) % C) * NR + clamp(r, 0, NR - 1);
  const gp = v => [G[v * 3], G[v * 3 + 1], G[v * 3 + 2]];
  /* 2. outward normals of the posed grid */
  const Nn = new Float32Array(N * 3);
  for (let c = 0; c < C; c++) for (let r = 0; r < NR; r++) {
    const v = at(c, r), du = sub(gp(at(c + 1, r)), gp(at(c - 1, r))), dv = sub(gp(at(c, r + 1)), gp(at(c, r - 1)));
    let n = norm(cross(dv, du)); const rad = [G[v * 3], 0, G[v * 3 + 2] - envCz(E, G[v * 3 + 1])];
    if (dot(n, rad) < 0) n = mul(n, -1);
    Nn[v * 3] = n[0]; Nn[v * 3 + 1] = n[1]; Nn[v * 3 + 2] = n[2];
  }
  /* 3. skin weights from the nearest few body vertices (the posed body), smoothed over the cloth */
  const GR = garGrid(F, Pd, under), Wd = new Float32Array(N * BN), mb = [];
  for (let v = 0; v < N; v++) {
    if ((v & 255) == 0 && outLate()) yield;
    const L = garNear(GR, gp(v), 5); mb[v] = L.slice(0, 4).map(x => x[1]);
    /* the closest body point carries the cloth: an arm moving under it takes its cloth along */
    let tw = 0; for (const [d, i] of L) { const k = 1 / (d + 1e-5) ** 2, [w, b] = bodyWB(F, i); for (let j = 0; j < 4; j++) Wd[v * BN + b[j]] += w[j] * k; tw += k * 255 }
    /* cloth above the crotch never goes with a thigh (a stride would pull it into the belly or the back) */
    const lk = smooth(.95, .84, G[v * 3 + 1]); let s = 0;
    for (let b = 11; b <= 16; b++) Wd[v * BN + b] *= lk;
    for (let b = 0; b < BN; b++) s += Wd[v * BN + b];
    for (let b = 0; b < BN; b++) Wd[v * BN + b] /= s || 1;
    void tw;
  }
  const W2 = new Float32Array(N * BN);
  for (let it = 0; it < (opt.wsmooth ?? 2); it++) {
    if (outLate()) yield;
    for (let c = 0; c < C; c++) for (let r = 0; r < NR; r++) {
      const v = at(c, r), nb = [at(c - 1, r), at(c + 1, r), at(c, r - 1), at(c, r + 1)];
      for (let b = 0; b < BN; b++) { let s = 0; for (const x of nb) s += Wd[x * BN + b]; W2[v * BN + b] = Wd[v * BN + b] * .5 + s * .125 }
    }
    Wd.set(W2);
  }
  /* 4. back to the rest pose, outside and inside of the cloth */
  const Mb = []; for (let b = 0; b < BN; b++) Mb[b] = garBone(b);
  const th = opt.th || .005, out = new Int32Array(N), inn = new Int32Array(N); let root = null, mX = null;
  for (let v = 0; v < N; v++) {
    if ((v & 255) == 0 && outLate()) yield;
    /* from below the shoulders it hangs (13b-hang): it goes with the bones of the point it hangs from, and the limbs under
       it only push it */
    const rw = v % NR, r0 = round(NR * .3), u = rw > r0 ? v - rw + r0 : v, s = []; for (let b = 0; b < BN; b++) if (Wd[u * BN + b] > .001) s.push([b, Wd[u * BN + b]]);
    s.sort((a, b) => b[1] - a[1]); const top = s.slice(0, 4), tw = top.reduce((a, x) => a + x[1], 0) || 1, W = [0, 0, 0, 0], B = [0, 0, 0, 0];
    let Rm = [0, 0, 0, 0, 0, 0, 0, 0, 0], tm = [0, 0, 0];
    top.forEach(([b, w], j) => { W[j] = w / tw * 255; B[j] = b; const m = Mb[b] || [[1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, 0]]; for (let k = 0; k < 9; k++) Rm[k] += m[0][k] * w / tw; for (let k = 0; k < 3; k++) tm[k] += m[1][k] * w / tw });
    const Ri = inv3(Rm), back = q => m3v(Ri, sub(q, tm)), q = gp(v), n = [Nn[v * 3], Nn[v * 3 + 1], Nn[v * 3 + 2]], f = Ff[v];
    const nr = norm(m3v(m3t(Rm), n)), tip = (opt.loose || 0) * f * f, vr = opt.vr ? opt.vr(Aa[v], f) : .5;
    out[v] = obV(o, back(q), nr, W, B, mb[v][0] ?? -1, opt.mat, tip, vr, Aa[v] / TAU, f, 1);
    o.bl.set(out[v], 0).set(out[v] + 1, 0); inn[v] = obV(o, back(madd(q, n, -th)), mul(nr, -1), W, B, mb[v][0] ?? -1, opt.mat, tip, 1, Aa[v] / TAU, f, .55);   // vr 1: the inside (the cloak's foil)
    /* what hangs takes the shape changes of the point it hangs from: a belly under it pushes it out from there (13b-hang) */
    if (rw <= r0) { mX = new Float64Array(15); Ends.ends.forEach((e, i) => { const d = m3v(Ri, [0, 1, 2].map(k => (Gs[i][v * 3 + k] - G0[v * 3 + k]) / e.w * 1e4)); for (let k = 0; k < 3; k++) mX[e.k * 3 + k] = d[k] }) } o.mX.set(out[v], mX); o.mX.set(inn[v], mX);
    if (rw <= r0) root = back(q); else { const h = [...sub(back(q), root), (rw - r0) / (NR - 1 - r0)]; o.hg.set(out[v], h); o.hg.set(inn[v], [h[0], h[1], h[2], -max(h[3], .01)]) }
    { const c = floor(v / NR), r = v % NR; if (r > 0 && r < NR - 1 && (!open || c > 0 && c < C - 1)) o.cv.add(out[v]) }   // the covering surface, not its edges
  }
  /* 5. the cloth, its inside, and the edges that join them (hem, neckline, the opening's sides) */
  const Cq = open ? C - 1 : C;
  for (let c = 0; c < Cq; c++) for (let r = 0; r < NR - 1; r++) {
    const a = at(c, r), b = at(c, r + 1), d = at(c + 1, r), e = at(c + 1, r + 1);
    o.ix.push(out[a], out[b], out[d], out[d], out[b], out[e]);
    o.ix.push(inn[a], inn[d], inn[b], inn[d], inn[e], inn[b]);
  }
  const edge = (a, b, dir) => {   // a band between the outside and inside along the edge a-b, facing dir
    const A = out[a], B = out[b], Ai = inn[a], Bi = inn[b], P = o.p, pv = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const f = cross(sub(pv(B), pv(A)), sub(pv(Ai), pv(A)));
    if (dot(f, dir(a)) >= 0) o.ix.push(A, B, Ai, Ai, B, Bi); else o.ix.push(A, Ai, B, Ai, Bi, B);
  };
  const down = () => [0, -1, 0], up = () => [0, 1, 0];
  for (let c = 0; c < Cq; c++) { edge(at(c, NR - 1), at(c + 1, NR - 1), down); edge(at(c, 0), at(c + 1, 0), up) }
  /* the opening's edges face the gap: back toward the front middle */
  if (open) for (const [c, s] of [[0, 1], [C - 1, -1]]) for (let r = 0; r < NR - 1; r++) edge(at(c, r), at(c, r + 1), v => [-cos(Aa[v]) * s, 0, sin(Aa[v]) * s]);
  obNormals(o, v0, i0);
  return {E, at, out, inn, C, NR, G, Aa, Ff};
}

/* ---------- a hood lying on the back (the poncho's) ----------
   E: the envelope it lies over; base(y, a): how far off it the garment under it is */
function hoodBack(o, F, E, base, mat) {
  const v0 = o.mat.length, i0 = o.ix.length, NU = 14, NV = 10, O = [], I = [];
  const [W, B] = wbMix([[.25, [255, 0, 0, 0], [3, 0, 0, 0]], [.75, [255, 0, 0, 0], [2, 0, 0, 0]]]);
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const u = i / NU * 2 - 1, v = j / NV, y = 1.475 - v * .25, hw = .62 * (1 - .5 * pow(v, 1.6)), a = PI + u * hw;
    const r0 = envAt(E, y, a) + base(y, a) + .003, cz = envCz(E, y), d = [sin(a), 0, cos(a)];
    /* a soft pouch: fullest in the middle, its rim (the open front of the hood) standing a little off at the top */
    const bul = .05 * (1 - u * u) * pow(sin(PI * (v * .86 + .14)), .8) * (1 + .15 * sin(u * 5 + v * 3)), dz = (1 - u * u) * .012 * (1 - v);
    const po = [d[0] * (r0 + bul), y + dz, cz + d[2] * (r0 + bul)], pi = [d[0] * r0, y, cz + d[2] * r0];
    O.push(obV(o, po, d, W, B, -1, mat, .1 * v, .5, i / NU, v)); I.push(obV(o, pi, mul(d, -1), W, B, -1, mat, .1 * v, .5, i / NU, v, .45));
  }
  const id = (i, j) => j * (NU + 1) + i, out = j => { const v = O[id(NU >> 1, j)]; return [o.n[v * 3], 0, o.n[v * 3 + 2]] };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j), d = id(i + 1, j + 1), D = out(j);
    triFace(o, O[a], O[b], O[c], D); triFace(o, O[c], O[b], O[d], D); triFace(o, I[a], I[b], I[c], mul(D, -1)); triFace(o, I[c], I[b], I[d], mul(D, -1));
  }
  /* closed all round: the outside meets the inside at the edges */
  for (let i = 0; i < NU; i++) for (const [j, D] of [[0, [0, 1, 0]], [NV, [0, -1, 0]]]) { const a = id(i, j), c = id(i + 1, j); triFace(o, O[a], I[a], O[c], D); triFace(o, O[c], I[a], I[c], D) }
  for (let j = 0; j < NV; j++) for (const [i, s] of [[0, 1], [NU, -1]]) { const a = id(i, j), b = id(i, j + 1), D = [s, 0, 0]; triFace(o, O[a], O[b], I[a], D); triFace(o, I[a], O[b], I[b], D) }
  obNormals(o, v0, i0);
  blendRange(o, F, v0);
  return O.map((v, k) => [v, 2, [o.p[I[k] * 3], o.p[I[k] * 3 + 1], o.p[I[k] * 3 + 2]]]);   // outside and inside together, for rideOn
}
/* a triangle facing dir (its winding picked from where its corners are) */
function triFace(o, a, b, c, dir) {
  const P = o.p, A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], n = cross(sub([P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], A), sub([P[c * 3], P[c * 3 + 1], P[c * 3 + 2]], A));
  if (dot(n, dir) >= 0) o.ix.push(a, b, c); else o.ix.push(a, c, b);
}
