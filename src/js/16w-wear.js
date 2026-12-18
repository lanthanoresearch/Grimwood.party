/* ===== Worn things fitted by construction =====
   Items generated from each person's own shaped and dressed body (16-body.js), so they fit every head
   shape, both sexes and every height and build: the knitted scarf, the hockey mask and its straps, the
   thermal poncho and the ghillie suit. Each is built against the body surface with a thickness offset
   (never inside it) and skinned with the body's own weights, copied from the nearest body vertices,
   so it follows every animation the body does. Cached per body (shape + clothes) and item.
   heatOf(e) tells the heat-vision renderer how warm each region of a person reads. */

const WEAR = {cache: new Map(), queue: 0};
/* outfits worn over everything (ap.ov) and the ghillie colour schemes (ap.oc) */
const OUTFITS = ['None', 'Ghillie suit', 'Thermal poncho'];
const GHILLIE_SCHEMES = ['Forest', 'Dead leaves', 'Swamp'];
const ghillieOn = A => (A.ov | 0) == 1, ponchoOn = A => (A.ov | 0) == 2;

/* ---------- the body as the builders see it ---------- */
/* a grid over the body's skin and cloth vertices for nearest-vertex lookups (once per body) */
function wearGrid(B) {
  if (B.wg) return B.wg;
  /* (a flat grid of 3 cm cells over the body's box, each cell's vertices in one run of an index array:
     this lookup runs for every vertex of every item built, and a Map of cells made it most of the build) */
  const {nv, st} = BODY, P = B.P, C = .03;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let i = 0; i < nv; i++) {
    if (st[i * BODY_ST + 8] != 0) continue;   // skin and cloth (no eyes, teeth, lashes)
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const NX = floor((x1 - x0) / C) + 1, NY = floor((y1 - y0) / C) + 1, NZ = floor((z1 - z0) / C) + 1;
  const cellOf = i => (floor((P[i * 3] - x0) / C) * NY + floor((P[i * 3 + 1] - y0) / C)) * NZ + floor((P[i * 3 + 2] - z0) / C);
  const S0 = new Int32Array(NX * NY * NZ + 1);
  for (let i = 0; i < nv; i++) if (st[i * BODY_ST + 8] == 0) S0[cellOf(i) + 1]++;
  for (let c = 0; c < NX * NY * NZ; c++) S0[c + 1] += S0[c];
  const IX = new Int32Array(S0[NX * NY * NZ]), fill = S0.slice(0, NX * NY * NZ);
  for (let i = 0; i < nv; i++) if (st[i * BODY_ST + 8] == 0) IX[fill[cellOf(i)]++] = i;
  /* the n nearest vertices that pass ok(i), as [squared distance, index], nearest first */
  const near = (p, n = 4, ok) => {
    const cx = floor((p[0] - x0) / C), cy = floor((p[1] - y0) / C), cz = floor((p[2] - z0) / C), out = [];
    /* keeps only the n best, in order (insertion), so dense cells cost no sorting */
    let worst = Infinity;
    for (let r = 0; r <= 4; r++) {
      for (let a = -r; a <= r; a++) {
        const X = cx + a; if (X < 0 || X >= NX) continue;
        for (let b = -r; b <= r; b++) {
          const Y = cy + b; if (Y < 0 || Y >= NY) continue;
          const edge = abs(a) == r || abs(b) == r;
          for (let c = -r; c <= r; c += edge ? 1 : 2 * r || 1) {
            const Z = cz + c; if (Z < 0 || Z >= NZ) continue;
            const cell = (X * NY + Y) * NZ + Z;
            for (let q = S0[cell], qe = S0[cell + 1]; q < qe; q++) {
              const i = IX[q], d = (P[i * 3] - p[0]) ** 2 + (P[i * 3 + 1] - p[1]) ** 2 + (P[i * 3 + 2] - p[2]) ** 2;
              if (out.length >= n && d >= worst) continue;
              if (ok && !ok(i)) continue;
              let k = out.length; if (k >= n) k = n - 1; else out.push(null);
              while (k > 0 && out[k - 1][0] > d) { out[k] = out[k - 1]; k-- }
              out[k] = [d, i]; worst = out.length >= n ? out[n - 1][0] : Infinity;
            }
          }
        }
      }
      if (out.length >= n && r >= 1) break;
    }
    return out;
  };
  /* how far p is outside the body along the nearest surface normal (m), and that normal */
  const outside = (p, ok) => {
    const c = near(p, 1, ok); if (!c.length) return [1, [0, 1, 0]];
    const i = c[0][1], N = B.N, n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];
    return [(p[0] - P[i * 3]) * n[0] + (p[1] - P[i * 3 + 1]) * n[1] + (p[2] - P[i * 3 + 2]) * n[2], n];
  };
  return B.wg = {near, outside};
}
/* skin weights for a point: the nearest body vertices' bones, blended by distance (u8 weights + bones) */
const _wsB = new Int32Array(64), _wsW = new Float64Array(64);
function wearSkin(B, p, ok, n = 4) {
  const c = wearGrid(B).near(p, n, ok), st = BODY.st;
  if (!c.length) return [255, 0, 0, 0, 2, 0, 0, 0];
  /* (bone weights summed in two small arrays: this runs for every vertex of every item) */
  let m = 0;
  for (const [d2, i] of c) {
    const w = 1 / (d2 + 1e-5);
    for (let k = 0; k < 4; k++) {
      const x = st[i * BODY_ST + k] / 255 * w; if (!(x > 0)) continue;
      const b = st[i * BODY_ST + 4 + k]; let j = 0; while (j < m && _wsB[j] != b) j++;
      if (j == m) { _wsB[m] = b; _wsW[m++] = 0 } _wsW[j] += x;
    }
  }
  const list = []; for (let j = 0; j < m; j++) list.push([_wsB[j], _wsW[j]]);
  return skinPack(list);
}
/* [[bone, weight]...] -> the strongest four as u8 weights summing to 255, then their bones */
function skinPack(list) {
  list.sort((a, b) => b[1] - a[1]); const top = list.slice(0, 4); let t = 0; for (const x of top) t += x[1];
  const o = [0, 0, 0, 0, 0, 0, 0, 0]; let s = 0;
  top.forEach((x, k) => { o[k] = round(x[1] / (t || 1) * 255); s += o[k]; o[4 + k] = x[0] });
  o[0] += 255 - s; return o;
}
const skinMix = (a, b, t) => { const m = new Map(); for (let k = 0; k < 4; k++) { m.set(a[4 + k], (m.get(a[4 + k]) || 0) + a[k] * (1 - t)); m.set(b[4 + k], (m.get(b[4 + k]) || 0) + b[k] * t) } return skinPack([...m]) };
const skinOne = b => [255, 0, 0, 0, b, 0, 0, 0];

/* The body's outline round a vertical axis: radius per (angle, height) cell, from every vertex that
   passes ok(i). Angle 0 faces forward (+z), positive toward the person's left (+x). Empty cells are
   filled from their neighbours; spread > 0 lets cloth span hollows (a max filter, then a blur). */
/* Calls f(x, y, z, pad) for points spread over the body's surface (every triangle whose corners pass
   ok and lie in y0..y1, sampled at about `step`): a field built from these has no gaps where a few
   far-apart vertices (a sloping shoulder) leave whole bins empty. pad(i) is per vertex, interpolated. */
function bodySurface(B, ok, y0, y1, step, f, pad) {
  const P = B.P, use = new Uint8Array(BODY.nv), tri = BODY.tri;
  for (let i = 0; i < BODY.nv; i++) { const y = P[i * 3 + 1]; if (y > y0 && y < y1 && BODY.st[i * BODY_ST + 8] == 0 && (!ok || ok(i))) use[i] = 1 }
  for (let t = 0; t < tri.length; t += 3) {
    if (!use[tri[t]] || !use[tri[t + 1]] || !use[tri[t + 2]]) continue;
    const A = tri[t] * 3, Bb = tri[t + 1] * 3, C = tri[t + 2] * 3;
    const e = max(hypot(P[A] - P[Bb], P[A + 1] - P[Bb + 1], P[A + 2] - P[Bb + 2]), hypot(P[A] - P[C], P[A + 1] - P[C + 1], P[A + 2] - P[C + 2]), hypot(P[Bb] - P[C], P[Bb + 1] - P[C + 1], P[Bb + 2] - P[C + 2]));
    const n = min(12, max(1, ceil(e / step))), pa = pad ? pad(tri[t]) : 0, pb = pad ? pad(tri[t + 1]) : 0, pc = pad ? pad(tri[t + 2]) : 0;
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
      const wa = u / n, wb = v / n, wc = 1 - wa - wb;
      f(P[A] * wa + P[Bb] * wb + P[C] * wc, P[A + 1] * wa + P[Bb + 1] * wb + P[C + 1] * wc, P[A + 2] * wa + P[Bb + 2] * wb + P[C + 2] * wc, pa * wa + pb * wb + pc * wc);
    }
  }
}
function cylField(B, c, a0, a1, na, y0, y1, ny, ok, spread = 0, pad = null) {
  const P = B.P, F = new Float32Array(na * ny), da = (a1 - a0) / na, dy = (y1 - y0) / ny;
  const put = (px, y, pz, pd) => {
    if (y < y0 || y >= y1) return;
    const x = px - c[0], z = pz - c[1]; let a = atan2(x, z);
    if (a1 - a0 >= TAU - 1e-3) a = ((a - a0) % TAU + TAU) % TAU + a0;
    if (a < a0 || a >= a1) return;
    const ai = floor((a - a0) / da), yi = floor((y - y0) / dy), r = hypot(x, z) + pd;
    if (r > F[yi * na + ai]) F[yi * na + ai] = r;
  };
  bodySurface(B, ok, y0 - .06, y1 + .06, min(dy, .006) * .8, put, pad);
  const wrap = a1 - a0 >= TAU - 1e-3, at = (ai, yi) => { if (wrap) ai = (ai % na + na) % na; return ai < 0 || ai >= na || yi < 0 || yi >= ny ? 0 : F[yi * na + ai] };
  /* fill holes from neighbours */
  for (let it = 0; it < 12; it++) {
    let left = 0;
    for (let yi = 0; yi < ny; yi++) for (let ai = 0; ai < na; ai++) {
      if (F[yi * na + ai] > 0) continue;
      let s = 0, n = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = at(ai + u, yi + v); if (r > 0) { s += r; n++ } }
      if (n) F[yi * na + ai] = s / n; else left++;
    }
    if (!left) break;
  }
  if (spread > 0) {
    const G = new Float32Array(F), sa = ceil(spread), sy = ceil(spread * .6);
    for (let yi = 0; yi < ny; yi++) for (let ai = 0; ai < na; ai++) {
      let m = 0; for (let v = -sy; v <= sy; v++) for (let u = -sa; u <= sa; u++) { const k = 1 - .5 * (u * u / (sa * sa + 1) + v * v / (sy * sy + 1)); m = max(m, at(ai + u, yi + v) - (1 - k) * .01) }
      G[yi * na + ai] = m;
    }
    F.set(G);
    for (let it = 0; it < 2; it++) { const H = new Float32Array(F); for (let yi = 0; yi < ny; yi++) for (let ai = 0; ai < na; ai++) H[yi * na + ai] = max(at(ai, yi), (at(ai - 1, yi) + at(ai + 1, yi) + at(ai, yi - 1) + at(ai, yi + 1) + 4 * at(ai, yi)) / 8); F.set(H) }   // (smoothing never lowers a ridge)
  }
  /* bilinear lookup in (angle, height) */
  const r = (a, y) => {
    let u = (a - a0) / da - .5, v = clamp((y - y0) / dy - .5, 0, ny - 1);
    if (!wrap) u = clamp(u, 0, na - 1);
    const i = floor(u), j = min(floor(v), ny - 2), fu = u - i, fv = v - j;
    const q = (ii, jj) => wrap ? F[jj * na + ((ii % na) + na) % na] : F[jj * na + clamp(ii, 0, na - 1)];
    return lerp(lerp(q(i, j), q(i + 1, j), fu), lerp(q(i, j + 1), q(i + 1, j + 1), fu), fv);
  };
  return {r, F, na, ny};
}
const cylPt = (c, a, y, r) => [c[0] + sin(a) * r, y, c[1] + cos(a) * r];

/* ---------- a mesh in the kit vertex layout (KITV), skinned ---------- */
/* uv (optional, per vertex): [u, v, kind, sway] -> attribute 5 (cU). u runs along the cloth and v across
   it, in metres; kind tells the shader how to draw them (+-1 knit, front/back face; +-2 yarn); sway > 0
   lets the vertex trail the person's motion like hair (never into the body: see charVS) */
function wearMesh() {
  const P = [], M = [], S = [], AO = [], I = [], U = [];
  return {P, M, S, AO, I, U,
    v(p, mat, skin, ao = 1, uv) { P.push(p[0], p[1], p[2]); M.push(mat); S.push(skin); AO.push(ao); U.push(uv || null); return M.length - 1 },
    quad(a, b, c, d) { I.push(a, b, c, a, c, d) },
    /* a grid of rows x cols vertex ids (-1 = none) into quads; flip reverses the winding */
    grid(G, rows, cols, wrapC, flip, keep) {
      for (let r = 0; r < rows - 1; r++) for (let c = 0; c < (wrapC ? cols : cols - 1); c++) {
        if (keep && !keep(r, c)) continue;
        const c1 = (c + 1) % cols, a = G[r * cols + c], b = G[r * cols + c1], d = G[(r + 1) * cols + c], e = G[(r + 1) * cols + c1];
        if (a < 0 || b < 0 || d < 0 || e < 0) continue;
        if (flip) this.quad(a, d, e, b); else this.quad(a, b, e, d);
      }
    }};
}
function wearUpload(m) {
  const n = m.M.length; if (!n) return {n: 0, free() {}};
  const Pf = new Float32Array(m.P), N = vertexNormals(Pf, m.I, n), FW = KITV / 4;
  /* vertices that coincide (the closing column of a shell round the head, strip ends) share one
     normal, so no seam of light shows down the back of a hood or balaclava */
  { const map = new Map();
    for (let i = 0; i < n; i++) { const k = round(Pf[i * 3] * 5e3) + ',' + round(Pf[i * 3 + 1] * 5e3) + ',' + round(Pf[i * 3 + 2] * 5e3); const l = map.get(k); if (l) l.push(i); else map.set(k, [i]) }
    for (const l of map.values()) {
      if (l.length < 2) continue;
      const i0 = l[0], a = [0, 0, 0], grp = l.filter(i => N[i * 3] * N[i0 * 3] + N[i * 3 + 1] * N[i0 * 3 + 1] + N[i * 3 + 2] * N[i0 * 3 + 2] > .3);
      if (grp.length < 2) continue;
      for (const i of grp) for (let c = 0; c < 3; c++) a[c] += N[i * 3 + c];
      const L = hypot(a[0], a[1], a[2]) || 1; for (const i of grp) for (let c = 0; c < 3; c++) N[i * 3 + c] = a[c] / L;
    } }
  const buf = new ArrayBuffer(n * KITV), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
  for (let i = 0; i < n; i++) {
    const o = i * KITV; f[i * FW] = Pf[i * 3]; f[i * FW + 1] = Pf[i * 3 + 1]; f[i * FW + 2] = Pf[i * 3 + 2];
    i8[o + 12] = N[i * 3] * 127; i8[o + 13] = N[i * 3 + 1] * 127; i8[o + 14] = N[i * 3 + 2] * 127; i8[o + 15] = clamp(m.AO[i], 0, 1) * 127;
    u8[o + 16] = m.M[i]; u8[o + 19] = 255;
    const s = m.S[i]; for (let k = 0; k < 4; k++) { u8[o + 20 + k] = s[k]; u8[o + 24 + k] = s[4 + k] }
  }
  const big = n > 65535, idx = big ? new Uint32Array(m.I) : new Uint16Array(m.I);
  const va = charVAO(u8, idx);
  /* the cloth coordinates, when the item has them */
  let ub = null;
  if (m.U && m.U.some(Boolean)) {
    const U = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const u = m.U[i]; if (u) for (let k = 0; k < 4; k++) U[i * 4 + k] = u[k] || 0 }
    gl.bindVertexArray(va); ub = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ub); gl.bufferData(gl.ARRAY_BUFFER, U, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null);
  }
  const w = {va, n: idx.length, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, uv: !!ub, free() { gl.deleteVertexArray(va); if (ub) gl.deleteBuffer(ub) }};
  /* tests (scripts/test-wear.mjs) read the item back on the CPU to check it never goes into the body */
  if (window.__T) w.cpu = {P: Pf, S: m.S, M: m.M, U: m.U};
  return w;
}
/* a thick sheet: front surface points (rows x cols), pushed back along -nrm by th for the back,
   with the four edges closed. Returns nothing; adds to m. */
function wearSlab(m, F, rows, cols, th, mat, skinOf, backMat = mat) {
  const nF = [], nB = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = F[r * cols + c], q = madd(p.p, p.n, -th), s = p.sk || (skinOf ? skinOf(p.p) : null), uv = p.uv;
    nF.push(m.v(p.p, mat, s, p.ao ?? 1, uv && [uv[0], uv[1], 1, uv[3] || 0]));
    nB.push(m.v(q, backMat, s, (p.ao ?? 1) * .7, uv && [uv[0], uv[1], -1, uv[3] || 0]));
  }
  m.grid(nF, rows, cols, false, false); m.grid(nB, rows, cols, false, true);
  const rim = (ids) => { for (let k = 0; k < ids.length - 1; k++) { const a = ids[k], b = ids[k + 1]; m.quad(nF[a], nF[b], nB[b], nB[a]) } };
  const top = [], bot = [], lf = [], rt = [];
  for (let c = 0; c < cols; c++) { top.push(c); bot.unshift((rows - 1) * cols + c) }
  for (let r = 0; r < rows; r++) { rt.push(r * cols + cols - 1); lf.unshift(r * cols) }
  rim(top); rim(rt); rim(bot); rim(lf);
}

/* ---------- the knitted scarf ---------- */
/* A chunky rib-knit scarf wound twice round the neck, snug from the collar up to just under the jaw,
   with its two ends coming out from under the lower turn at the collarbones and lying flat down the
   chest, one longer than the other, finished with a yarn fringe. Every part is a thick soft piece of
   knit: the turns are flattened rolls, the ends drape over the chest (and bust) and fall straight below
   it, they never go into the body, and they swing a little as the person moves. The stitches are drawn
   from cloth coordinates (u along the scarf, v across it) so the ribs follow the scarf everywhere. */
function buildScarf(B) {
  const J = B.J, m = wearMesh(), rnd = rng32(hashStr('scarf' + B.key)), st = BODY.st;
  const dh = J.hea[1] - BODY.J0.hea[1], chin = HUMLAND.chinY + dh, yN = B.land[0];
  const notArm = i => BODY.armW[i] < .2 && BODY.handW[i] < .1;
  /* the head proper (jaw, chin, skull): the scarf keeps clear of it */
  const headOnly = i => BODY.headW[i] > .9 && st[i * BODY_ST + 8] == 0;
  const wg = wearGrid(B);
  /* (a last check against the surface itself: lifted off it along its normal where a radial field missed it) */
  const clearOf = (p, cl) => { for (let it = 0; it < 4; it++) { const [dd, n] = wg.outside(p, i => BODY.foreW[i] < .1 && BODY.handW[i] < .1 && BODY.headW[i] < .9); if (dd >= cl || dd < -.05) break; p = madd(p, n, cl - dd) } return p };
  /* the neck's centre, a little above the neckline */
  let cx = 0, cz = 0, cn = 0;
  for (let i = 0; i < BODY.nv; i++) { const y = B.P[i * 3 + 1]; if (abs(y - (yN + .035)) < .008 && BODY.headW[i] > .2 && notArm(i)) { cx += B.P[i * 3]; cz += B.P[i * 3 + 2]; cn++ } }
  const c = [cn ? cx / cn : 0, cn ? cz / cn : J.nec[2]];
  /* the body round the neck: neck, collar and shoulders (not the head) */
  /* (the tops of the shoulders count, arm-weighted or not: the rolls rest on them, never sink in) */
  /* the rolls are seated on the neck alone: the shoulders' slope never pushes them outward (into wings
     over the collarbones); where the shoulders rise under a roll its underside is squashed up onto them */
  let rn = 0, rc = 0;
  for (let i = 0; i < BODY.nv; i++) { const y = B.P[i * 3 + 1]; if (abs(y - (yN + .05)) < .008 && BODY.headW[i] > .2 && notArm(i)) { rn += hypot(B.P[i * 3] - c[0], B.P[i * 3 + 2] - c[1]); rc++ } }
  rn = rc ? rn / rc : .055;
  const F = cylField(B, c, -PI, PI, 64, yN - .09, chin + .05, 48, i => notArm(i) && BODY.headW[i] < .95 && hypot(B.P[i * 3] - c[0], B.P[i * 3 + 2] - c[1]) < rn * 1.3);
  const Ffull = cylField(B, c, -PI, PI, 64, yN - .09, chin + .05, 48, i => BODY.handW[i] < .1 && BODY.foreW[i] < .2 && BODY.headW[i] < .95, 0,
    /* the shoulders bunch up when the arms move: the rolls keep a margin over the arm-weighted parts */
    i => .02 * min(1, BODY.armW[i] * 1.8));
  const rAt = (a, y) => F.r(a, y);
  /* front (a = 0) .. back (a = PI): the turns sit lower in front, where the neck meets the chest */
  const fb_ = a => 1 - max(0, cos(a)) ** 2;   // the dip is only at the front: over the shoulders it stays up on the neck
  /* two turns: centre heights front/back, half height, half thickness, how far out they sit */
  const turns = [
    {yf: yN - .002, yb: yN + .022, hh: .026, ht: .0115, out: .0},
    {yf: yN + .03, yb: yN + .052, hh: .024, ht: .011, out: .005},
  ];
  /* (half the arm's pull where the roll lies on the shoulder: it rides the shoulder as it bunches up) */
  const neckSkin = (p, y, am = .5) => skinMix(skinMix(wearSkin(B, p, notArm, 6), wearSkin(B, p, i => BODY.foreW[i] < .1 && BODY.handW[i] < .1, 4), am), skinOne(3), lerp(.05, .45, smooth(yN, yN + .06, y)) * (1 - am * .6));
  /* Each turn is a soft roll with an elliptical section, seated against the body's profile at its
     angle: pushed out just enough to clear the neck and collar everywhere, and allowed to ride up a
     little where the shoulders slope out (rather than standing off them like a ruff). Under the jaw
     it is kept clear of the head. Then the seat is smoothed round the neck. */
  const NU = 72, NV = 14, sec = [];
  /* (a flattened band of knit folded on itself, not a round tube: a squarish section with soft corners) */
  for (let j = 0; j < NV; j++) { const ph = j / NV * TAU, c_ = cos(ph), s_ = sin(ph); sec.push([Math.sign(c_) * abs(c_) ** .7, Math.sign(s_) * abs(s_) ** .8, 1]) }
  const clr = .003;
  const seat = (a, yc, hh, ht) => {
    let R = 0;
    for (const [cp, sp, sq] of sec) R = max(R, rAt(a, yc + sp * hh * sq) + clr - cp * ht * sq * (cp > 0 ? .85 : 1));
    return R;
  };
  let below = null;   // the turn underneath: the next one rests on it
  turns.forEach((W, k) => {
    const Y = new Float32Array(NU), RR = new Float32Array(NU), HH = new Float32Array(NU), HT = new Float32Array(NU);
    for (let i = 0; i < NU; i++) {
      const a = -PI + i / NU * TAU, f = fb_(a);
      let y0 = lerp(W.yf, W.yb, f) + .003 * sin(a * 2 + k * 1.7);
      /* the knit bunches as it goes round: the roll's height and thickness vary a little */
      const hh = W.hh * (1 + .1 * sin(a * 3 + k * 2.1) + .06 * sin(a * 7 + k) + .04 * sin(a * 13 + 2 * k)), ht = W.ht * (1 + .14 * sin(a * 2 + 1 + k) + .08 * sin(a * 9 + k * 3));
      /* (the upper turn lies partly over the lower one: no gap shows between them from any side) */
      if (below) y0 = max(y0, below.Y[i] + .58 * (below.HH[i] + hh));
      let best = 1e9, by = y0, bR = 0;
      for (let s = 0; s <= 8; s++) {
        const yc = y0 + s * .002, R = seat(a, yc, hh, ht);
        /* the top of the roll stays clear of the jaw and the back of the skull */
        const top = cylPt(c, a, yc + hh, R - ht * .3), [dd] = wg.outside(top, headOnly);
        const cost = R + s * .002 * .6 + (dd < .008 ? (.008 - dd) * 6 : 0);
        if (cost < best) { best = cost; by = yc; bR = R }
      }
      Y[i] = by; RR[i] = bR + W.out; HH[i] = hh; HT[i] = ht;
    }
    /* smooth the seat round the neck (never pulling it in below where it fits) */
    for (let it = 0; it < 10; it++) {
      const y2 = new Float32Array(Y), r2 = new Float32Array(RR);
      for (let i = 0; i < NU; i++) { const l = (i + NU - 1) % NU, r = (i + 1) % NU; y2[i] = (Y[l] + 2 * Y[i] + Y[r]) / 4; r2[i] = max(RR[i], (RR[l] + 2 * RR[i] + RR[r]) / 4) }
      Y.set(y2); RR.set(r2);
    }
    /* the roll's radius after the smoothing: refit so its section clears the body at the new heights */
    for (let i = 0; i < NU; i++) RR[i] = max(RR[i], seat(-PI + i / NU * TAU, Y[i], HH[i], HT[i]) + W.out);
    below = {Y, HH};
    const G = [], u0 = k * .7;
    let uAcc = 0, prev = null;
    for (let i = 0; i <= NU; i++) {
      const ii = i % NU, a = -PI + i / NU * TAU, yc = Y[ii], R = RR[ii], hh = HH[ii], ht = HT[ii];
      const ctr = cylPt(c, a, yc, R);
      if (prev) uAcc += dist(prev, ctr); prev = ctr;
      for (let j = 0; j < NV; j++) {
        const [cp, sp, sq] = sec[j];
        let r = R + cp * ht * sq * (cp > 0 ? .85 : 1), y = yc + sp * hh * sq;
        r = max(r, rAt(a, y) + clr * .5);
        /* where the roll lies on the slope of the shoulders, its underside is squashed up onto it */
        if (sp < .3) for (let k = 0; k < 30 && Ffull.r(a, y) + clr * .5 > r; k++) y += .0012;
        const p = clearOf(cylPt(c, a, y, r), .003);
        /* v runs round the roll's cross-section: the scarf's width folded into a roll */
        const v = j / NV * 2.2 * (2 * (hh + ht));
        /* (the underside of the lower turn, lying on the shoulders, moves with them entirely) */
        G.push(m.v(p, 7, neckSkin(p, y, k ? .5 : lerp(.5, 1, smooth(.2, -.7, sp))), .5 + .5 * (.5 + .5 * cp), [u0 + uAcc, v, 1, 0]));
      }
    }
    /* rows are angles round the neck (the last row repeats the first, for the stitch coordinates) */
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const j1 = (j + 1) % NV;
      m.quad(G[i * NV + j], G[i * NV + j1], G[(i + 1) * NV + j1], G[(i + 1) * NV + j]);
    }
  });
  /* the ends: from under the lower turn at the collarbones, down the chest */
  const cc = [0, J.che[2] - .02];
  const T = cylField(B, cc, -1.3, 1.3, 52, J.pel[1] - .05, yN + .06, 60, i => BODY.handW[i] < .1 && BODY.headW[i] < .5, 1.5);
  const torso = i => notArm(i) && BODY.headW[i] < .3;
  const ends = [
    {a: .3, len: .31, w: .078, lay: 0, lean: -.1, seed: 1},      // the long end, over the left of the chest
    {a: -.24, len: .22, w: .074, lay: .007, lean: .08, seed: 2},  // the shorter end, on top, to the right
  ];
  for (const E of ends) {
    const rows = 30, cols = 11, pts = [], topY = turns[0].yf + .004;
    /* down the strip, it may not come in toward the body faster than cloth falls (drapes over the bust) */
    const rPrev = new Float32Array(cols).fill(0);
    let uAcc = 0;
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1), y = topY - E.len * t;
      if (r) uAcc = E.len * t;
      for (let ci = 0; ci < cols; ci++) {
        const u = ci / (cols - 1) - .5;
        /* a strip of knit, a touch wider as it hangs; the end leans in toward the middle as it falls */
        /* gathered where it comes out of the wrap; the bottom corners rounded off */
        const w = E.w * (.55 + .45 * smooth(0, .25, t) + .05 * t) * (1 - .22 * smooth(.9, 1, t) * (abs(u) * 2) ** 2);
        const ac = E.a + E.lean * t * t;
        let yy = y;
        /* the bottom edge, straight across with the corners just softened */
        if (r == rows - 1) yy += .004 * (abs(u) * 2) ** 4;
        const a = ac + u * w / max(.08, T.r(ac, yy));
        let rr = T.r(a, yy) + .004 + E.lay;
        /* soft lengthwise folds that grow toward the hem, and edges that curl in a little */
        /* (a knit end is soft and heavy: its long edges roll under and a fold or two runs down it) */
        rr += (.3 + .7 * t) * (.005 * sin(u * PI * 2.2 + E.seed * 1.3 + t * 2) + .0025 * sin(u * PI * 4.4 + E.seed)) - .007 * (abs(u) * 2) ** 3;
        if (r) rr = max(rr, rPrev[ci] - .42 * (E.len / (rows - 1)));
        /* at the top it rises out from under the turn */
        const up = smooth(.16, 0, t), rw = rAt(a, yy) + turns[0].ht * 1.1;
        rr = lerp(rr, max(rr, rw), up);
        rPrev[ci] = rr;
        const p = clearOf(cylPt(cc, a, yy, rr), .0025 + .011), n = norm([sin(a), 0, cos(a)]);   // (clear by the knit's thickness: the slab's back face lies on the chest, not in it)
        /* the lower part swings (sway grows down the strip) */
        pts.push({p, n, ao: .55 + .45 * smooth(0, .22, t), uv: [E.len * (1 - t) + 2 + E.seed, (u + .5) * w, 1, .55 * smooth(.2, 1, t)]});
      }
    }
    /* skin: the chest; just under the turns it follows the neck a little */
    /* (lower down it follows the belly, so it never goes into it when the person curls up) */
    for (const q of pts) q.sk = skinMix(wearSkin(B, q.p, torso, 6), skinOne(2), .35 * smooth(J.spi[1], J.che[1] + .12, q.p[1]));
    wearSlab(m, pts, rows, cols, .011, 7, null);
    /* the fringe: tufts of yarn along the bottom edge */
    const nT = 9;
    for (let k = 0; k < nT; k++) {
      const u = (k + .5) / nT, i0 = (rows - 1) * cols, fu = u * (cols - 1), c0 = floor(fu), c1 = min(cols - 1, c0 + 1);
      const root = mix3(pts[i0 + c0].p, pts[i0 + c1].p, fu - c0), sk = pts[i0 + c0].sk;
      const L = .042 + .012 * rnd(), n = norm([sin(E.a), 0, cos(E.a)]);
      const seg = 5, ring = 5, rT = .0034, ids = [];
      let tip = [0, 0, 0];
      for (let s = 0; s <= seg; s++) {
        const t = s / seg;
        /* hangs straight down, splaying a touch; never back into the body */
        let q = [root[0] + (rnd() - .5) * .004 * t, root[1] - L * t - .003, root[2] + .0015 * t];
        const [dd, on] = wg.outside(q, torso); if (dd < .005) q = madd(q, on, .005 - dd);
        if (s == seg) tip = q;
        for (let e = 0; e < ring; e++) {
          const ph = e / ring * TAU, rr = rT * (1 - .45 * t * t);
          const sd = [cos(ph), 0, sin(ph)];
          ids.push(m.v(madd(q, sd, rr), 7, sk, .6 + .3 * t, [t * L, ph / TAU * .02, 2, .55 + .35 * t]));
        }
      }
      for (let s = 0; s < seg; s++) for (let e = 0; e < ring; e++) { const e1 = (e + 1) % ring; m.quad(ids[s * ring + e], ids[s * ring + e1], ids[(s + 1) * ring + e1], ids[(s + 1) * ring + e]) }
      /* a little cap on the tip */
      const tc = m.v(add(tip, [0, -.002, 0]), 7, sk, .6, [L, 0, 2, .9]);
      for (let e = 0; e < ring; e++) m.I.push(ids[seg * ring + e], ids[seg * ring + (e + 1) % ring], tc);
    }
  }
  return wearUpload(m);
}

/* ---------- the hockey mask ---------- */
/* A moulded shell standing off the face: the face's own shape, spanned over the nose and lips and
   smoothed, pushed out a little more than a finger's width. Eye holes and the outline are cut cleanly
   (boundary vertices are snapped onto the curves); the vent holes are cut in the shader. Two straps go
   round the back of the head. Everything rides on the head bone. */
function buildHockey(B, A) {
  const J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1];
  const headOnly = i => BODY.headW[i] > .6 && BODY.st[i * BODY_ST + 8] == 0;
  const c = [0, B.land[3]], eyeY = B.land[2], noseY = B.land[1], chin = HUMLAND.chinY + dh;
  const yb = chin - .008, yt = eyeY + .085, A0 = 1.25;
  const F = cylField(B, c, -A0, A0, 60, yb - .02, yt + .02, 60, headOnly, 1.8);
  const eA = s => atan2(B.eyes[s][0] - c[0], B.eyes[s][2] - c[1]);
  const eL = eA('L'), eR = eA('R'), eyR = .0175 / .085;   // eye holes: half width in angle, half height in m below
  /* the shape: < 0 is mask. Outline: a rounded shield, widest at the cheekbones, narrowing to the chin */
  const outline = (a, y) => {
    const ym = eyeY - .01, w = y > ym ? .86 * sqrt(max(.02, 1 - ((y - ym) / (yt - ym)) ** 2.4)) : lerp(.86, .48, clamp((ym - y) / (ym - yb)) ** 1.3);
    return max(abs(a) - w, yb - y, y - yt) * .085;
  };
  const eye = (a, y, e) => { const u = (a - e) / eyR, v = (y - eyeY + .003 * (a - e) / eyR) / .011; return (hypot(u * (1 + .25 * max(0, v)), v) - 1) * .012 };
  const shape = (a, y) => max(outline(a, y), -eye(a, y, eL), -eye(a, y, eR));
  const NA = 72, NY = 64, da = 2 * A0 / NA, dy = (yt - yb + .02) / NY, Y0 = yb - .01;
  const keep = new Uint8Array(NA * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) keep[j * NA + i] = shape(-A0 + (i + .5) * da, Y0 + (j + .5) * dy) < 0 ? 1 : 0;
  const K = (i, j) => i >= 0 && j >= 0 && i < NA && j < NY && keep[j * NA + i];
  /* grid vertices (NA+1 x NY+1) in (angle, height); boundary ones snap onto the shape's edge */
  const gv = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) {
    const used = K(i - 1, j - 1) || K(i, j - 1) || K(i - 1, j) || K(i, j);
    if (!used) { gv.push(null); continue }
    let a = -A0 + i * da, y = Y0 + j * dy;
    const edge = !(K(i - 1, j - 1) && K(i, j - 1) && K(i - 1, j) && K(i, j));
    if (edge) for (let it = 0; it < 4; it++) {
      const f = shape(a, y), e = 1e-4, ga = (shape(a + e, y) - f) / e * .085, gy = (shape(a, y + e) - f) / e, g2 = ga * ga + gy * gy || 1;
      /* a Newton step toward the edge, never more than a cell at a time */
      a -= clamp(f * ga / g2 / .085, -da, da); y -= clamp(f * gy / g2, -dy, dy);
    }
    gv.push({a, y, edge});
  }
  /* the shell surface: spanned face + stand-off; it bulges a little more at the chin and brow */
  /* below the point of the chin the shell curls in under it (it never hangs down the throat) */
  const yc0 = chin + .012;
  const R = (a, y) => y > yc0 ? F.r(a, y) + .013 + .004 * smooth(noseY - .02, yb, y) + .002 * smooth(eyeY, yt, y)
    : F.r(a, yc0) + .017 - (yc0 - y) * 1.1 * (yc0 - y) / .02;
  const th = .0045, head = skinOne(4);
  const front = [], back = [];
  for (const g of gv) {
    if (!g) { front.push(-1); back.push(-1); continue }
    const r = R(g.a, g.y);
    front.push(m.v(cylPt(c, g.a, g.y, r), 13, head, g.edge ? .8 : 1));
    back.push(m.v(cylPt(c, g.a, g.y, r - th), 13, head, .5));
  }
  const W = NA + 1;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) {
    if (!K(i, j)) continue;
    const a = j * W + i, b = a + 1, d = a + W, e = d + 1;
    m.quad(front[a], front[d], front[e], front[b]); m.quad(back[a], back[b], back[e], back[d]);
    /* the rim wherever a neighbour cell is cut away */
    if (!K(i, j - 1)) m.quad(front[a], front[b], back[b], back[a]);
    if (!K(i, j + 1)) m.quad(front[e], front[d], back[d], back[e]);
    if (!K(i - 1, j)) m.quad(front[d], front[a], back[a], back[d]);
    if (!K(i + 1, j)) m.quad(front[b], front[e], back[e], back[b]);
  }
  /* straps: flat elastic bands from under the shell's sides round the back of the head, lying on the
     skull (and over the hair), each pair meeting at the back */
  const H = headSph(B), hs = hairStyleOf(A), eEye = H.eAt(H.raw, PI, eyeY);
  /* (stretched elastic: it spans only small hollows, so it lies on the hair round the back of the head instead of
     standing off it where a wide max filter carried the bulge of the skull down over the nape) */
  const Rh = H.field('strapT', (G, o) => o.hullRows(o.spread(G, 1, 1, .002, 1)));
  const RS = (a, e) => Rh(a, e) + .0012 + min(HAIR_PAD[hs], STRAP_PAD) * hairCover(H, a, e, eEye);
  for (const [, yf, yb_] of strapsOf(B, 2)) for (const s of [-1, 1]) {
    const a0 = s * .62, e0 = H.eAt(RS, a0, yf), e1 = H.eAt(RS, PI, yb_);
    headStrap(m, H, RS, a0, s * PI * 1.003, t => lerp(e0, e1, smooth(0, 1, t)), .017, .0024, 14, head);
  }
  return wearUpload(m);
}

/* ---------- the hood ---------- */
/* A jersey hood up over the head: loose round the skull with a little point at the back, a face
   opening framed by a thick hem from the hairline down past the cheeks, its two front edges coming
   together in a V at the throat, and the lower part falling onto the shoulders. Built in spherical
   coordinates round the middle of the head from the person's own head, neck and shoulders, so it fits
   every head shape and hairline. The opening's edge is cut cleanly (vertices snapped onto the curve). */
function buildHood(B) {
  const J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1], st = BODY.st;
  const eyeY = B.land[2], chin = HUMLAND.chinY + dh, yN = B.land[0];
  const C = [0, eyeY + .025, B.land[3] - .015];
  /* the head and neck, not the shoulders (a ray from the middle of the head would meet them far out and
     low, and the hood would turn into a cape); where its edge lies on them it is lifted off below */
  const ok = i => BODY.armW[i] < .15 && B.P[i * 3 + 1] > yN + .005;
  /* the body's radius from C per (azimuth, elevation) cell: 0 faces forward, + to the person's left */
  const NA = 72, NE = 56, E0 = -1.25, E1 = 1.55, de = (E1 - E0) / NE, da = TAU / NA, Fd = new Float32Array(NA * NE);
  bodySurface(B, ok, yN, 9, .005, (px, py, pz) => {
    const x = px - C[0], y = py - C[1], z = pz - C[2], r = hypot(x, y, z);
    const a = atan2(x, z), e = asin(clamp(y / r, -1, 1));
    if (e < E0 || e >= E1) return;
    const ai = floor((a + PI) / da) % NA, ei = floor((e - E0) / de);
    if (r > Fd[ei * NA + ai]) Fd[ei * NA + ai] = r;
  });
  const at = (ai, ei) => Fd[clamp(ei, 0, NE - 1) * NA + ((ai % NA) + NA) % NA];
  for (let it = 0; it < 16; it++) for (let ei = 0; ei < NE; ei++) for (let ai = 0; ai < NA; ai++) {
    if (Fd[ei * NA + ai] > 0) continue;
    let s_ = 0, n = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = at(ai + u, ei + v); if (r > 0) { s_ += r; n++ } }
    if (n) Fd[ei * NA + ai] = s_ / n;
  }
  /* cloth spans hollows (behind the ears, the nape): a max filter, then a blur */
  /* (round the head only: below the skull a ray from the middle meets the neck further down at every
     step, and spreading those would balloon the hood) */
  { const G = new Float32Array(Fd), eS = asin(clamp((HUMLAND.chinY + dh - C[1]) / .1, -1, 1)); for (let ei = 0; ei < NE; ei++) { const sv = E0 + (ei + .5) * de > eS ? 2 : 0; for (let ai = 0; ai < NA; ai++) { let mx = 0; for (let v = -sv; v <= sv; v++) for (let u = -3; u <= 3; u++) mx = max(mx, at(ai + u, ei + v) - .0015 * (u * u + v * v)); G[ei * NA + ai] = mx } } Fd.set(G) }
  for (let it = 0; it < 3; it++) { const H = new Float32Array(Fd); for (let ei = 0; ei < NE; ei++) for (let ai = 0; ai < NA; ai++) H[ei * NA + ai] = max(at(ai, ei), (at(ai - 1, ei) + at(ai + 1, ei) + at(ai, ei - 1) + at(ai, ei + 1) + 4 * at(ai, ei)) / 8); Fd.set(H) }
  /* the jersey is stretched round the head (each level hull-round: no hollow at the nape, no lobes
     either side of it) and below the back of the skull it hangs straight down to the shoulders */
  /* below the widest part of the skull it falls straight down at the back and sides (flaring a little,
     never pinched in round the nape), down to the base of the neck where it is sewn into the neckline */
  const HS = headSph(B), eOcc = asin(clamp((eyeY + .01 - C[1]) / .1, -1, 1));
  const fr = HS.field('hood', (G, o) => o.hullRows(o.hang(o.hullRows(o.spread(G, 3, 2)), eOcc, a => smooth(.6, .05, cos(a)), .0035)));
  const elev = y => asin(clamp((y - C[1]) / .1, -1, 1));
  const eTop = elev(eyeY + .052), eChin = elev(chin - .004), eLow = E0 + .02;
  /* the face opening, < 0 inside the hood's cloth: a rounded arch over the brow, straight down the
     cheeks in front of the ears, closing to a V at the throat */
  const open = (a, e) => {
    const aw = e > elev(eyeY) ? 1.02 * sqrt(max(.0, 1 - ((e - elev(eyeY)) / (eTop - elev(eyeY))) ** 2.2)) + .001
      : e > eChin ? 1.02 - .2 * smooth(elev(eyeY), eChin, e) : lerp(.82, .1, smooth(eChin, eLow + .15, e));
    return (aw - abs(a)) * .09;   // + inside the opening
  };
  /* the lower edge: round the base of the neck, resting on the collar (a little lower at the back) */
  const yCut = a => scarfOn(B.A) ? yN + .045 : yN + lerp(.024, .072, smooth(.95, .5, cos(a))) + .006 * smooth(-.2, -.9, cos(a));   // (sewn into the neckline: it sits on the neck, it does not spread over the shoulders as a cape)
  const shape = (a, e) => max(open(a, e), e - E1 + .02, eLow - e, (yCut(a) - (C[1] + sin(e) * min(fr(a - .45, e), fr(a, e), fr(a + .45, e)))) * 2);   // < 0: cloth (the edge spans the hollow of the nape: no notch)
  /* the outer surface radius: loose, roomier at the back of the crown (the hood's point) */
  /* (roomy: it stands well off the brow and is fuller at the back of the crown, where the centre seam
     ends in a soft point) */
  /* (below the widest part of the skull the extra room keeps its horizontal width too: no waist) */
  const off = (a, e) => .018 + .016 * smooth(.3, -.7, cos(a)) * smooth(-.6, .9, e) * smooth(1.5, 1.0, e) + .008 * smooth(.3, 1.4, e) + .01 * smooth(.2, .9, cos(a)) * smooth(-.1, .6, e);
  const R0 = (a, e) => fr(a, e) + (e >= eOcc ? off(a, e) : lerp(off(a, eOcc) * cos(eOcc) / cos(e), off(a, e), smooth(-.1, .7, cos(a))));
  /* (loose jersey: it gathers in soft horizontal folds at the nape and a few long creases run down from the crown) */
  const R = (a, e) => R0(a, e) + (.0018 * sin(e * 19 + sin(a * 4) * 2.2 + a) * smooth(eOcc + .3, eOcc - .2, e) + .0016 * sin(a * 9 + e * 2) * smooth(.2, 1.1, e)) * smooth(.5, -.2, cos(a));
  const GA = 96, GE = 60, ga = TAU / GA, ge = (E1 - eLow) / GE;
  const keep = new Uint8Array(GA * GE);
  for (let j = 0; j < GE; j++) for (let i = 0; i < GA; i++) keep[j * GA + i] = shape(-PI + (i + .5) * ga, eLow + (j + .5) * ge) < 0 ? 1 : 0;
  const K = (i, j) => j >= 0 && j < GE && keep[j * GA + ((i % GA) + GA) % GA];
  const pt = (a, e, r) => [C[0] + sin(a) * cos(e) * r, C[1] + sin(e) * r, C[2] + cos(a) * cos(e) * r];
  const headish = i => BODY.headW[i] > .4 && st[i * BODY_ST + 8] == 0;
  const skinAt = (p) => { const y = p[1]; return skinMix(skinMix(wearSkin(B, p, i => BODY.armW[i] < .2, 5), wearSkin(B, p, i => BODY.foreW[i] < .1 && BODY.handW[i] < .1, 4), .5), skinOne(4), smooth(chin - .02, chin + .04, y) * .85) };
  const front = [], back = [], th = .006;
  /* Low down a ray from the middle of the head meets the top of the shoulders (which face up, not out
     along the ray), so a point further out along it would be inside them: there the cloth is lifted
     off the surface it lies on (along that surface's normal) instead */
  const wg = wearGrid(B), notHand = i => BODY.foreW[i] < .1 && BODY.handW[i] < .1;
  const clear = (p, c, a) => {
    if (p[1] > chin || cos(a) > .8) return p;   // (not the flaps in front of the ears: nothing under them to meet)
    for (let it = 0; it < 4; it++) { const [dd, n] = wg.outside(p, notHand); if (dd >= c) break; p = madd(p, n, c - dd) }
    return p;
  };
  for (let j = 0; j <= GE; j++) for (let i = 0; i <= GA; i++) {
    const used = K(i - 1, j - 1) || K(i, j - 1) || K(i - 1, j) || K(i, j);
    if (!used) { front.push(-1); back.push(-1); continue }
    let a = -PI + i * ga, e = eLow + j * ge;
    const edge = !(K(i - 1, j - 1) && K(i, j - 1) && K(i - 1, j) && K(i, j)) && i % GA != 0;
    if (edge) for (let it = 0; it < 4; it++) {
      const f = shape(a, e), h = 1e-4, gA = (shape(a + h, e) - f) / h, gE = (shape(a, e + h) - f) / h, g2 = gA * gA + gE * gE || 1;
      a -= clamp(f * gA / g2, -ga, ga); e -= clamp(f * gE / g2, -ge, ge);
    }
    const r = R(a, e), p = pt(a, e, r), sk = skinAt(p);
    /* the hem round the opening rolls outward a little and is thicker */
    const hem = smooth(-.012, 0, open(a, e)) * (j > 0 ? 1 : 0);
    const uv = [a, e, 1, 0];   // (the shader draws the centre seam from these)
    front.push(m.v(clear(madd(p, norm(sub(p, C)), .004 * hem), th + .004, a), 16, sk, edge ? .75 : 1, uv));
    back.push(m.v(clear(pt(a, e, r - th - .003 * hem), .003, a), 16, sk, .45));
  }
  const W = GA + 1;
  for (let j = 0; j < GE; j++) for (let i = 0; i < GA; i++) {
    if (!K(i, j)) continue;
    const a = j * W + i, b = a + 1, d = a + W, e = d + 1;
    m.quad(front[a], front[b], front[e], front[d]); m.quad(back[a], back[d], back[e], back[b]);
    if (!K(i, j - 1)) m.quad(front[b], front[a], back[a], back[b]);
    if (!K(i, j + 1)) m.quad(front[d], front[e], back[e], back[d]);
    if (!K(i - 1, j)) m.quad(front[a], front[d], back[d], back[a]);
    if (!K(i + 1, j)) m.quad(front[e], front[b], back[b], back[e]);
  }
  return wearUpload(m);
}

/* ---------- a hoodie's hood, down ---------- */
/* The hood lies folded on the upper back: a thick roll where its opening edge turns over at the neck,
   a soft pouch hanging between the shoulder blades, the edge running round the sides of the neck to
   cross at the front neckline, and two drawstrings hanging from there down the chest. */
function buildHoodDown(B) {
  const J = B.J, m = wearMesh(), yN = B.land[0], c = [0, J.nec[2] - .01];
  const torso = i => BODY.armW[i] < .15 && BODY.headW[i] < .4 && BODY.handW[i] < .1;
  const F = cylField(B, c, -PI, PI, 72, yN - .24, yN + .07, 44, torso, 2);
  const skin = p => skinMix(wearSkin(B, p, torso, 6), skinOne(2), .4);
  /* the pouch: from the neck's sides (A1) round the back, lying flat on the upper back between the
     shoulder blades (not standing round the neck like a ring); deepest in the middle */
  const A1 = 1.75, NA = 40, NY = 18, rows = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) {
    const a = A1 + i / NA * 2 * (PI - A1), u = sin((i / NA) * PI), t = j / NY;
    const top = yN + .014 - .006 * u, drop = .025 + .15 * u ** 2.2, y = top - drop * t;
    /* a low roll where the opening edge turns over, then the two layers of the pouch, thinning to the fold */
    const off = .003 + .011 * exp(-(((t - .08) / .1) ** 2)) + .009 * sin(t * PI) ** .8 * u + .0015 * sin(a * 7 + t * 5) * t;
    const p = clearOut(B, cylPt(c, a, y, F.r(a, y) + off), torso, .003);
    rows.push({p, n: norm([sin(a), .3, cos(a)]), ao: .6 + .4 * smooth(0, .3, t) * smooth(1, .7, t)});
  }
  wearSlab(m, rows, NY + 1, NA + 1, .004, 16, skin);
  /* the opening's edge: a flat double-layered band round the sides of the neck to the front, where the
     two sides meet in a shallow V (hidden under a scarf) */
  const edge = [], nrm = [], scf = scarfOn(B.A), aE = scf ? 1.15 : 0;
  for (let k = 0; k <= 36; k++) {
    const t = k / 36, a = lerp(-A1 - .05, A1 + .05, t), q = abs(a) / A1, y = yN + .014 - .045 * smooth(.7, 0, q) ** 1.4;
    if (abs(a) < aE) continue;
    const [, n] = wearGrid(B).outside(cylPt(c, a, y, F.r(a, y)), torso);
    edge.push(clearOut(B, cylPt(c, a, y, F.r(a, y) + .006), torso, .006)); nrm.push(n);
  }
  if (scf) { const h = edge.length >> 1; wearTube(m, edge.slice(0, h), .013, 16, skin, {ns: 8, ry: () => .0045, nr: k => nrm[k]}); wearTube(m, edge.slice(h), .013, 16, skin, {ns: 8, ry: () => .0045, nr: k => nrm[h + k]}) }
  else wearTube(m, edge, .013, 16, skin, {ns: 8, ry: () => .0045, nr: k => nrm[k]});
  /* the drawstrings: out of two eyelets either side of the V, hanging down the chest with knotted ends */
  if (!scf) for (const s of [-1, 1]) {
    const a0 = s * .32, y0 = yN + .014 - .045 * smooth(.7, 0, .32 / A1) ** 1.4 - .004, pts = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(clearOut(B, cylPt(c, a0 * (1 - .3 * t), y0 - .13 * t, F.r(a0 * (1 - .3 * t), y0 - .13 * t) + .006), torso, .004)) }
    wearTube(m, pts, t => t > .93 ? .0032 : .0022, 16, skin, {ns: 6});
  }
  return wearUpload(m);
}

/* ---------- the scarf pulled up over the face ---------- */
/* The upper turn of the scarf drawn up over the nose (the look "Scarf, over the face"): a broad band of the
   same knit from inside the turn at the neck up to the bridge of the nose, spanning the face (over the
   nose and lips, straight down from the jaw), round the sides under the ears and across the back of the
   head below the skull, its end tucked over itself at the back. Skinned to the head, the jaw and the neck. */
const scarfUpOn = A => scarfOn(A) && (A.sf | 0) == 2 && ![1, 2, 3, 4, 8, 9].includes(A.f | 0) && !ponchoOn(A) && !ghillieOn(A);
function buildScarfUp(B) {
  const J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1], yN = B.land[0];
  const c = [0, B.land[3]], eyeY = B.land[2], noseY = B.land[1], chin = chinOf(B);
  const st = BODY.st, near = i => BODY.headW[i] > .2 && BODY.armW[i] < .2 && BODY.handW[i] < .1 && st[i * BODY_ST + 8] == 0;
  const F = cylField(B, c, -PI, PI, 96, yN - .02, eyeY + .02, 64, near, 2.2), wg = wearGrid(B);
  /* where the band ends: the top edge over the bridge of the nose and under the ears, low on the back of
     the head; the lower edge inside the scarf's upper turn */
  const yTop = a => lerp(noseY + .013, noseY - .03, smooth(.35, 1.6, abs(a))) + .022 * smooth(1.9, 2.9, abs(a)) + .004 * sin(a * 3);
  const yBot = a => yN + .045 + .013 * (1 - max(0, cos(a)) ** 2);
  const jawR = a => { let r = 0; for (let k = 0; k < 4; k++) r = max(r, F.r(a, chin + .004 + k * .008)); return r };
  const rAt = (a, y) => {
    const face = F.r(a, y) + .0065;
    if (y > chin + .01) return face;
    /* below the jaw it hangs from it, closing in on the neck toward the turn (it never follows the throat) */
    const hang = jawR(a) + .006 - (chin - y) * .5 * cos(a) ** 2;   // (closing in toward the throat under the chin: knit drawn round the neck, not a stiff tube)
    return max(lerp(face, hang, smooth(chin + .01, chin - .012, y) * max(0, cos(a)) ** .5), F.r(a, y) + .008 + .008 * smooth(chin, chin - .03, y));
  };
  const NA = 84, NY = 22, rows = [], a0 = -PI + .02, a1 = PI + .3;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) {
    const a = lerp(a0, a1, i / NA), t = j / NY, y = lerp(yTop(a), yBot(a), t);
    /* the knit gathers into a few soft horizontal folds where it hangs and round the back; the tucked end lies over the start */
    const fold = (.0038 * sin(y * 230 + sin(a * 3) * 1.8 + .8 * sin(a * 7)) + .0015 * sin(y * 520 + a * 5)) * (smooth(chin + .015, chin - .03, y) + .6 * smooth(1.2, 2.2, abs(a)));
    /* (pulled up over the nose the knit falls in soft diagonal folds from the bridge toward the jaw, and sags into the hollows beside the nose under its top edge: cloth, not a tube) */
    const sa = abs(a), drape = .0032 * max(0, sin(sa * 10 - (yTop(a) - y) * 55 + .6)) ** 2 * smooth(.12, .3, sa) * smooth(1.5, .9, sa) * smooth(chin - .01, chin + .02, y) * smooth(0, .012, yTop(a) - y);
    const sag = -.003 * smooth(.15, .35, sa) * smooth(.95, .6, sa) * smooth(.018, 0, yTop(a) - y);
    /* wound round twice: the upper turn lies over the lower one, its edge a soft step running a little aslant */
    const yw = lerp(yTop(a), yBot(a), .5) + .01 * sin(a + .7), lap = .0045 * smooth(-.005, .005, y - yw) + .0015 * smooth(.012, 0, abs(y - yw - .003));
    const r = rAt(a, y) + fold + drape + sag + lap + .0055 * smooth(PI - .05, PI + .25, a);
    /* (a last check against the surface itself: the slope of the shoulders rises under the lower edge) */
    let q = cylPt(c, a, y, r); for (let it = 0; it < 4; it++) { const [dd, nn] = wg.outside(q, near); if (dd >= .005 || dd < -.05) break; q = madd(q, nn, .005 - dd) }
    rows.push({p: q, n: norm([sin(a), 0, cos(a)]), ao: .72 + .28 * smooth(0, .25, t) * smooth(1, .75, t), uv: [a * .11, (1 - t) * (yTop(a) - yBot(a)), 1, 0]});
  }
  const mouthY = HUMLAND.mouthY + dh;
  const headish = i => BODY.headW[i] > .45 && st[i * BODY_ST + 8] == 0, body = i => BODY.armW[i] < .2 && BODY.handW[i] < .1 && st[i * BODY_ST + 8] == 0;   // (below the jaw it goes with the neck under it, so a turned head never pulls it through the neck)
  const skin = p => skinMix(skinMix(wearSkin(B, p, headish, 5), skinOne(17), smooth(mouthY - .005, chin, p[1]) * max(0, cos(atan2(p[0] - c[0], p[2] - c[1]))) ** 2 * .8),
    wearSkin(B, p, body, 5), smooth(chin - .01, yN + .04, p[1]) * .9);
  wearSlab(m, rows, NY + 1, NA + 1, .004, 7, skin);
  /* the top edge turned over on itself: a soft roll of knit along it, so its edge has thickness */
  const roll = []; for (let i = 0; i <= NA; i++) { const q = rows[i].p, nn = rows[i].n; roll.push(add(madd(q, nn, .0025), [0, -.002, 0])) }
  wearTube(m, roll, .0034, 7, skin, {ns: 6, open: 1, uv: 1, uvL: (a1 - a0) * .11});
  return wearUpload(m);
}

/* ---------- the bandana ---------- */
/* A cotton square folded to a triangle, over the nose and mouth: it spans the face from the bridge of
   the nose, hangs straight down from the jaw to a point below the chin (it never follows the throat),
   and is tied behind the head in a knot with two short tails. Skinned to the head and jaw. */
/* the bottom of this body's chin: the lowest point of the jaw on the middle line (cached) */
function chinOf(B) {
  if (B.chinY) return B.chinY;
  const st = BODY.st, P = B.P; let y = 9;
  for (let i = 0; i < BODY.nv; i++) {
    if (st[i * BODY_ST + 8] != 0 || abs(P[i * 3]) > .012 || P[i * 3 + 2] < B.land[3]) continue;
    let jw = 0; for (let k = 0; k < 4; k++) if (st[i * BODY_ST + 4 + k] == 17) jw += st[i * BODY_ST + k] / 255;
    if (jw > .5) y = min(y, P[i * 3 + 1]);
  }
  return B.chinY = y < 9 ? y : HUMLAND.chinY + B.J.hea[1] - BODY.J0.hea[1];
}
function buildBandana(B) {
  const J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1];
  const headish = i => BODY.headW[i] > .45 && BODY.st[i * BODY_ST + 8] == 0;
  const c = [0, B.land[3]], eyeY = B.land[2], noseY = B.land[1], chin = chinOf(B);
  const A0 = 1.45, F = cylField(B, c, -A0, A0, 64, chin - .1, eyeY + .02, 56, headish, 2.2);
  const ear = eyeY - .025;
  /* where the cloth ends: top edge over the nose bridge, the lower edge a point under the chin */
  const yTop = a => noseY + .012 - .02 * smooth(.2, 1.3, abs(a));
  const yBot = a => lerp(chin - .085, chin + .015, smooth(0, 1.25, abs(a)) ** .8) + .008 * smooth(1.25, 1.45, abs(a));
  /* the radius: over the face, spanned; below the jaw, hanging straight down from it */
  const jawR = a => { let r = 0; for (let k = 0; k < 4; k++) r = max(r, F.r(a, chin + .005 + k * .008)); return r };
  const rAt = (a, y) => {
    const face = F.r(a, y) + .0045;
    if (y > chin + .01) return face;
    const hang = jawR(a) + .004 - (chin - y) * .25 * cos(a) ** 2;   // the point tucks back a little toward the throat
    return max(lerp(face, hang, smooth(chin + .01, chin - .015, y)), F.r(a, y) + .004 + .011 * smooth(chin + .005, chin - .025, y));   // (room over the throat: the jaw drops into it when the mouth opens)
  };
  const NA = 44, NY = 26, rows = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) {
    const a = -A0 + i / NA * 2 * A0, t = j / NY, y = lerp(yTop(a), yBot(a), t);
    /* soft folds where it hangs: falling from the jaw toward the point and fanning out, deeper lower down (cotton, not a board) */
    const hb = smooth(chin + .02, chin - .05, y), cr = (.0016 + .0022 * hb) * sin(a * 8.5 + (chin - y) * 70 * Math.sign(a) + .4) * smooth(chin + .02, chin - .02, y) + .0009 * sin(a * 19 + y * 230) * hb;
    const r = rAt(a, y) + cr, p = cylPt(c, a, y, r);
    rows.push({p, n: norm([sin(a), 0, cos(a)]), ao: .75 + .25 * smooth(0, .2, t) * smooth(1, .8, t)});
  }
  /* (the cloth hanging below the chin goes with the jaw when the mouth opens) */
  const mouthY = HUMLAND.mouthY + dh;
  /* (and the point lower down half goes with the neck and chest, so a bowed head does not push it into the chest) */
  const body = i => BODY.headW[i] < .5 && BODY.foreW[i] < .1 && BODY.handW[i] < .1;
  const skin = p => skinMix(skinMix(wearSkin(B, p, headish, 5), skinOne(17), smooth(mouthY - .005, chin, p[1]) * smooth(chin - .035, chin + .002, p[1]) * max(0, cos(atan2(p[0] - c[0], p[2] - c[1]))) ** 2 * .85),
    wearSkin(B, p, body, 5), smooth(chin + .004, chin - .03, p[1]) * .92);
  wearSlab(m, rows, NY + 1, NA + 1, .0022, 19, skin);
  /* the tie: a band from each side round the back of the head to a knot, then two short tails */
  const S = cylField(B, c, -PI, PI, 48, chin - .05, eyeY + .06, 40, headish, 1.5), head = skinOne(4);
  const yK = (noseY + eyeY) * .5 - .012;
  const G = [], n = 30;
  for (let k = 0; k <= n; k++) {
    const t = k / n, a = A0 - .05 + t * (TAU - 2 * (A0 - .05)), y = lerp(yTop(A0) - .01, yK, sin(t * PI) ** .5);
    for (let e = 0; e < 4; e++) {
      const h = (e == 0 || e == 3 ? -1 : 1) * .011, out = e >= 2 ? .0042 : .0018;
      G.push(m.v(cylPt(c, a, y + h, S.r(a, y + h) + out + .0015), 19, head, .65));
    }
  }
  for (let k = 0; k < n; k++) for (let e = 0; e < 4; e++) { const e1 = (e + 1) % 4; m.quad(G[k * 4 + e], G[k * 4 + e1], G[(k + 1) * 4 + e1], G[(k + 1) * 4 + e]) }
  /* the knot: a squashed ring of cloth at the back */
  const kc = cylPt(c, PI, yK, S.r(PI, yK) + .009), K = [], NK = 12, NJ = 8;
  for (let i = 0; i < NK; i++) for (let j = 0; j < NJ; j++) {
    const u = i / NK * TAU, v = j / NJ * TAU, R = .009 + .004 * cos(v);
    K.push(m.v([kc[0] + cos(u) * R * 1.2, kc[1] + sin(u) * R * .9, kc[2] - .004 * sin(v) - .002], 19, head, .6 + .4 * cos(v)));
  }
  for (let i = 0; i < NK; i++) for (let j = 0; j < NJ; j++) { const i1 = (i + 1) % NK, j1 = (j + 1) % NJ; m.quad(K[i * NJ + j], K[i * NJ + j1], K[i1 * NJ + j1], K[i1 * NJ + j]) }
  for (const sx of [-1, 1]) {
    const T = [], tr = 9, tc = 3;
    for (let r = 0; r < tr; r++) for (let q = 0; q < tc; q++) {
      const t = r / (tr - 1), w = (q / (tc - 1) - .5) * .016 * (1 - .4 * t);
      const y = yK - .006 - t * .075, x = sx * (.006 + t * .018) + w, ang = PI + x / .09;
      T.push({p: cylPt(c, ang, y, S.r(ang, y) + .006 + .004 * t), n: norm([sin(ang), 0, cos(ang)]), ao: .7});
    }
    wearSlab(m, T, tr, tc, .002, 19, () => head);
  }
  return wearUpload(m);
}

/* ---------- glasses and sunglasses ---------- */
/* Two lenses standing just off the face in front of the eyes, wire-thin frames round them, a bridge over
   the nose and temple arms running back along the sides of the head to the ears. Clear glasses have
   frames only; sunglasses have dark glossy lenses. Rigid on the head bone. */
function buildGlasses(B, dark) {
  const m = wearMesh(), head = skinOne(4), headish = i => BODY.headW[i] > .5 && BODY.st[i * BODY_ST + 8] == 0;
  const c = [0, B.land[3]], eyeY = B.land[2];
  const F = cylField(B, c, -PI, PI, 96, eyeY - .05, eyeY + .05, 40, headish, 1.2);
  const eA = s => atan2(B.eyes[s][0] - c[0], B.eyes[s][2] - c[1]);
  const fr = .0019;    // frame wire radius
  /* a tube through points */
  const tube = (pts, r, mat) => {
    const G = [], NS = 6;
    for (let k = 0; k < pts.length; k++) {
      const d = norm(sub(pts[min(pts.length - 1, k + 1)], pts[max(0, k - 1)])), u = norm(cross(d, [0, 1, 0])), v = cross(u, d);
      for (let j = 0; j < NS; j++) { const a = j / NS * TAU; G.push(m.v(add(pts[k], add(mul(u, cos(a) * r), mul(v, sin(a) * r))), mat, head, .8)) }
    }
    for (let k = 0; k < pts.length - 1; k++) for (let j = 0; j < NS; j++) { const j1 = (j + 1) % NS; m.quad(G[k * NS + j], G[k * NS + j1], G[(k + 1) * NS + j1], G[(k + 1) * NS + j]) }
  };
  const lensR = [];
  for (const s of ['L', 'R']) {
    const a0 = eA(s), sg = s == 'L' ? 1 : -1;
    /* the lens: a rounded rectangle in (angle, height), on a radius just clear of brow and cheek */
    let rr = 0; for (let da = -.3; da <= .3; da += .05) for (let dy = -.018; dy <= .02; dy += .006) rr = max(rr, F.r(a0 + da, eyeY + dy));
    rr += .006; lensR.push(rr);
    const hw = .027 / rr, hh = .0175, outline = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40 * TAU, cx = cos(t), cy = sin(t), e = 4;
      const sx = Math.sign(cx) * abs(cx) ** (2 / e), sy = Math.sign(cy) * abs(cy) ** (2 / e);
      const a = a0 + sx * hw * (1 + .08 * max(0, -cy) * sg * Math.sign(sx)), y = eyeY + .002 + sy * hh * (sy < 0 ? .92 : 1);
      outline.push([a, y]);
    }
    if (dark) {
      const ctr = m.v(cylPt(c, a0, eyeY + .002, rr), 12, head, 1), ids = outline.map(([a, y]) => m.v(cylPt(c, a, y, rr - .0008 * (1 - cos(a - a0))), 12, head, 1));
      for (let k = 0; k < 40; k++) m.I.push(ctr, ids[k], ids[k + 1]);
    }
    tube(outline.map(([a, y]) => cylPt(c, a, y, rr + .0005)), fr, 11);
    /* the temple arm: from the outer edge of the lens back along the head to over the ear, then down behind it */
    const aOut = a0 + sg * hw * 1.02, arm = [];
    for (let k = 0; k <= 14; k++) {
      const t = k / 14, a = lerp(aOut, sg * 1.95, t), y = eyeY + .006 - .004 * t - (t > .85 ? (t - .85) * .12 : 0);
      arm.push(cylPt(c, a, y, max(F.r(a, y) + .0045, lerp(rr, 0, smooth(0, .25, t)))));
    }
    tube(arm, fr * .9, 11);
  }
  /* the bridge over the nose */
  const aL = eA('L') - .027 / lensR[0], aR = eA('R') + .027 / lensR[1], br = [];
  for (let k = 0; k <= 8; k++) { const t = k / 8, a = lerp(aL, aR, t), y = eyeY + .006 + .004 * sin(t * PI); br.push(cylPt(c, a, y, max(F.r(a, y) + .005, lerp(lensR[0], lensR[1], t)))) }
  tube(br, fr, 11);
  return wearUpload(m);
}

/* ---------- the thermal poncho ---------- */
/* A square of insulated ripstop with a space-blanket lining, worn point-down over the head: it sits on
   the shoulders, falls almost straight over the arms (the side points reach the wrists) and down the
   chest and back (the front and back points to mid-thigh), in soft vertical folds. The sides are
   carried partly by the upper arms so a swinging arm moves the cloth instead of going through it. */
function buildPoncho(B) {
  const J = B.J, m = wearMesh(), A = B.A || AP0;
  const c = [0, J.che[2] + .005], yLow = J.knL[1] + .2, y1 = J.nec[1] - .004;
  /* the neck opening: a snug oval round the base of the neck (a hand's width across), as a radius from c */
  const nk = 1 + .1 * clamp(A.bw || 0, -1, 1) + .06 * clamp(A.mu || 0, -1, 1) - .08 * (isFem(A) ? 1 : 0), zn = J.nec[2] - .006, ax_ = .07 * nk, az_ = .064 * nk;
  const rcol = a => { const s = sin(a), co = cos(a), dz = c[1] - zn, qa = (s / ax_) ** 2 + (co / az_) ** 2, qb = 2 * dz * co / az_ ** 2, qc = (dz / az_) ** 2 - 1; return (-qb + sqrt(max(0, qb * qb - 4 * qa * qc))) / (2 * qa) };
  /* The body (arms included, not the hands) as radii per (angle, height); then the cloth over it:
     taut down each side's profile from the collar (a convex hull in (radius, height): it slopes from the
     collar over the shoulder to the arm and never dips into the hollow of the waist), never coming in
     toward the body below (it hangs), and stretched round the body at every height (a convex hull in
     plan: it spans the gaps between the arms and the sides). */
  const yA = yLow - .15, yB = y1 + .05, NA_ = 72, NY_ = 64, dy_ = (yB - yA) / NY_;
  /* (the arms with room round them: posed, the forearms come forward of where they hang at rest) */
  /* (the hands too: they hang inside the poncho, never through it) */
  /* (the head is left out: the collar closes round the neck, not out at the chin and the back of the skull) */
  const F = cylField(B, c, -PI, PI, NA_, yA, yB, NY_, i => BODY.headW[i] < .5, 0, i => .035 * BODY.foreW[i] + .012 * BODY.armW[i] + .02 * BODY.handW[i]);
  const FF = F.F, yc = yi => yA + (yi + .5) * dy_;
  /* the collar's height round the neck: at the base of the neck in front, up over the slope of the trapezius at
     the sides and back wherever it rises past the opening (the cloth starts at the collar and runs down from it,
     so nothing of the body may stand above the collar just outside it) */
  /* (in front the opening clears the throat: wherever the neck stands out past the oval just above the collar,
     the opening is that much wider, so the collar never cuts into the front of the neck) */
  const RC = new Float32Array(NA_);
  for (let ai = 0; ai < NA_; ai++) {
    const aa = -PI + (ai + .5) / NA_ * TAU; let r = rcol(aa);
    if (cos(aa) > 0) for (let yi = 0; yi < NY_; yi++) { const y = yc(yi); if (y > y1 - .015 && y < y1 + .03) r = max(r, lerp(r, FF[yi * NA_ + ai] + .009, smooth(0, .5, cos(aa)))) }
    RC[ai] = r;
  }
  for (let it = 0; it < 2; it++) { const o = RC.slice(); for (let ai = 0; ai < NA_; ai++) RC[ai] = max(o[ai], (o[(ai + NA_ - 1) % NA_] + o[ai] * 2 + o[(ai + 1) % NA_]) / 4) }
  const Y1 = new Float32Array(NA_);
  for (let ai = 0; ai < NA_; ai++) {
    const aa = -PI + (ai + .5) / NA_ * TAU, rc = RC[ai]; let top = y1 - .012 * max(0, cos(aa)) ** 2;   // (lower in front, clear of the jaw when the head bows)
    for (let yi = 0; yi < NY_; yi++) if (yc(yi) > y1 - .02 && FF[yi * NA_ + ai] > rc + .002) top = max(top, yc(yi) + dy_ * .5 + .007);
    Y1[ai] = min(top, y1 + .04);
  }
  for (let it = 0; it < 3; it++) { const o = Y1.slice(); for (let ai = 0; ai < NA_; ai++) Y1[ai] = max(o[ai], (o[(ai + NA_ - 1) % NA_] + o[ai] * 2 + o[(ai + 1) % NA_]) / 4) }
  const y1At = a => { const u = ((a + PI) / TAU * NA_ - .5 + NA_) % NA_, i = floor(u), f = u - i; return lerp(Y1[i % NA_], Y1[(i + 1) % NA_], f) };
  /* (the profile starts at the collar, so the cloth runs down the slope of the shoulders, not level
     out from the chin) */
  for (let ai = 0; ai < NA_; ai++) {
    const aa = -PI + (ai + .5) / NA_ * TAU, rc = RC[ai];
    const y1a = Y1[ai], pts = [[0, yA - 1], [0, y1a], [rc, y1a]]; for (let yi = 0; yi < NY_; yi++) if (yc(yi) < y1a - .012) pts.push([FF[yi * NA_ + ai], yc(yi)]);
    const Hl = convexHull2(pts);
    for (let yi = 0; yi < NY_; yi++) {
      const y = yc(yi); let xb = 0;
      for (let k = 0; k < Hl.length; k++) { const [px, py] = Hl[k], [qx, qy] = Hl[(k + 1) % Hl.length]; if ((py - y) * (qy - y) <= 0 && py != qy) xb = max(xb, px + (qx - px) * (y - py) / (qy - py)) }
      FF[yi * NA_ + ai] = y > y1a - dy_ * .5 ? rc : max(FF[yi * NA_ + ai], xb);
    }
    for (let yi = NY_ - 2; yi >= 0; yi--) FF[yi * NA_ + ai] = max(FF[yi * NA_ + ai], FF[(yi + 1) * NA_ + ai]);
  }
  for (let yi = 0; yi < NY_; yi++) {
    const pts = []; for (let ai = 0; ai < NA_; ai++) { const a = -PI + (ai + .5) / NA_ * TAU, r = FF[yi * NA_ + ai]; pts.push([r * sin(a), r * cos(a)]) }
    const Hl = convexHull2(pts);
    for (let ai = 0; ai < NA_; ai++) { const a = -PI + (ai + .5) / NA_ * TAU; FF[yi * NA_ + ai] = max(FF[yi * NA_ + ai], rayHull2(Hl, sin(a), cos(a))) }
  }
  const shoulderY = J.shL[1] + .035;
  /* the hem: four points (front, back, over each arm), highest between them */
  const hem = a => { const k = abs(cos(2 * a)), side = abs(sin(a)); return yLow + (1 - k ** 1.6) * .15 + side * side * .05 + .006 * sin(a * 5) };
  const NU = PCL_NU * PCL_SU, NV = (PCL_NV - 1) * PCL_SV + 1;
  /* the radius of the outer surface at (angle, row): a little room, a gentle flare, soft folds */
  const R = new Float32Array(NU * NV), Y = new Float32Array(NU * NV);
  for (let i = 0; i < NU; i++) {
    const a = -PI + i / NU * TAU, yh = hem(a);
    for (let j = 0; j < NV; j++) {
      const t = j / (NV - 1), y = lerp(y1At(a), yh, t), below = smooth(shoulderY, yLow, y);
      /* folds: a few deep ones falling from the shoulders and the points of the arms, widening toward the hem
         (sharp outer ridges, broad valleys that come back in only as far as the body allows) */
      const w = a * 8 + 1.3 + .9 * sin(a * 2 + .4), f1 = sin(w), ridge = f1 > 0 ? f1 ** .6 : -((-f1) ** 1.4);
      const fold = below ** 1.1 * (.026 * ridge + .008 * sin(a * 15 + 2.1 + 3 * t) + .003 * sin(a * 31 + t * 5)) * (.6 + .4 * sin(a) ** 2);
      /* (room over the points of the shoulders, where a hanging arm's deltoid rolls out, and over the seat, where
         the hips swing back under the cloth with each step) */
      const room = .009 * sin(a) ** 4 * smooth(shoulderY + .06, shoulderY - .02, y) * smooth(shoulderY - .16, shoulderY - .04, y) + .016 * max(0, -cos(a)) ** 1.5 * smooth(J.spi[1], J.pel[1] - .02, y);
      R[i * NV + j] = F.r(a, y) + .016 + room + max(0, shoulderY - y) * .07 + max(fold, -.003); Y[i * NV + j] = y;
    }
  }
  /* skin: the chest high up, the pelvis low down; over the arms partly the upper arm */
  const torso = i => BODY.armW[i] < .15 && BODY.headW[i] < .3;
  const skinAt = (p, a, y) => {
    let s = skinMix(wearSkin(B, p, torso, 6), skinOne(y > J.spi[1] ? 2 : 0), .5);
    /* (broad and gentle, so a swinging arm stretches the cloth smoothly rather than folding it inside out;
       down the sides the cloth over the arm goes with it, so a swinging arm lifts it instead of poking out) */
    const arm = sin(a) ** 4 * smooth(shoulderY + .03, shoulderY - .1, y) * .6;
    /* (below the elbow it is carried partly by the forearm too) */
    if (arm > .01) s = skinMix(s, skinMix(skinOne(a > 0 ? 5 : 8), skinOne(a > 0 ? 6 : 9), .5 * smooth(J.elL[1] + .05, J.elL[1] - .12, y)), arm);
    /* low in front and behind, the hem is carried a little by the thighs (a stride lifts it) */
    const leg = cos(a) ** 2 * smooth(J.pel[1], yLow, y) * .45;
    if (leg > .01) s = skinMix(s, wearSkin(B, p, i => BODY.legW[i] > .5 && BODY.footW[i] < .1, 4), leg);
    return s;
  };
  /* Cloth coordinates for a limp body (16y-cloth.js simulates a coarse grid of this surface and places every vertex
     by it): cU = [row 0..1, angle, +-3 (outer face, lining), the fold detail the coarse grid misses, along the normal] */
  const Rc = (i, j) => {
    const u = i / PCL_SU, v = j / PCL_SV, i0 = floor(u), j0 = min(floor(v), PCL_NV - 2), fu = u - i0, fv = v - j0;
    const q = (a, b) => R[((a % PCL_NU) * PCL_SU) * NV + b * PCL_SV];
    return lerp(lerp(q(i0, j0), q(i0 + 1, j0), fu), lerp(q(i0, j0 + 1), q(i0 + 1, j0 + 1), fu), fv);
  };
  const G = [], Gi = [], rest = new Float32Array(NU * NV * 3), skins = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = -PI + i / NU * TAU, t = j / (NV - 1), y = Y[i * NV + j], r = R[i * NV + j];
    const p = cylPt(c, a, y, r), s = skinAt(p, a, y), det = clamp(r - Rc(i, j), -.003, .03) * .7;
    rest.set(p, (i * NV + j) * 3); skins[i * NV + j] = s;
    G.push(m.v(p, 17, s, .65 + .35 * smooth(0, .15, t), [t, a, 3, det]));
    Gi.push(m.v(cylPt(c, a, y, r - .005), 18, s, .5, [t, a, -3, det]));
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV - 1; j++) {
    const i1 = (i + 1) % NU, a = i * NV + j, b = i1 * NV + j, d = i * NV + j + 1, e = i1 * NV + j + 1;
    m.quad(G[a], G[b], G[e], G[d]); m.quad(Gi[a], Gi[d], Gi[e], Gi[b]);
  }
  /* the hem and the neck opening close the two layers */
  for (let i = 0; i < NU; i++) {
    const i1 = (i + 1) % NU, l = NV - 1;
    m.quad(G[i * NV + l], G[i1 * NV + l], Gi[i1 * NV + l], Gi[i * NV + l]);
    m.quad(G[i1 * NV], G[i * NV], Gi[i * NV], Gi[i1 * NV]);
  }
  /* a rolled collar round the neck opening */
  const NC = 10, ring = [];
  for (let i = 0; i < NU; i++) {
    const a = -PI + i / NU * TAU;
    for (let k = 0; k < NC; k++) {
      const ph = k / NC * TAU, r = R[i * NV] + .004 + cos(ph) * .007, y = y1At(a) + .003 + sin(ph) * .01;
      ring.push(m.v(cylPt(c, a, y, r), 17, skinAt(cylPt(c, a, y, r), a, y), .7 + .3 * cos(ph)));
    }
  }
  for (let i = 0; i < NU; i++) for (let k = 0; k < NC; k++) { const i1 = (i + 1) % NU, k1 = (k + 1) % NC; m.quad(ring[i * NC + k], ring[i * NC + k1], ring[i1 * NC + k1], ring[i1 * NC + k]) }
  const w = wearUpload(m); w.cloth = ponchoClothSpec(rest, skins, NU, NV);
  /* the trunk's own outline (no arms, head or hands), which the fallen cloth lies on (16y-cloth.js) */
  const tY0 = J.hiL[1] - .1, tY1 = J.nec[1] + .01, TF = cylField(B, c, -PI, PI, 36, tY0, tY1, 26, i => BODY.armW[i] < .2 && BODY.handW[i] < .2 && BODY.headW[i] < .5);
  w.cloth.trunk = {c, y0: tY0, y1: tY1, r: TF.r, b1: J.spi[1] - .02, b2: (J.spi[1] + J.che[1]) / 2};
  return w;
}

/* The arms and thighs under the poncho as six capsules in world space (upper arms, forearms to the knuckles), for
   the shader's push-out: [starts + radius, ends]. Radii follow the build. Null when the rig has no joints yet. */
const _capA = new Float32Array(24), _capB = new Float32Array(24);
function ponchoCaps(e, A) {
  const W = e.rig && e.rig.w; if (!W || !W.elL || !W.haL) return null;
  const k = e.rig.k || 1, bw = clamp(A.bw || 0, -1, 1), mu = clamp(A.mu || 0, -1, 1), fem = isFem(A) ? 1 : 0;
  const ru = (.058 + .012 * bw + .006 * mu) * k, rf = (.045 + .009 * bw + .005 * mu) * k;   // (a woman's arm is no thinner where it meets the cloth: the bust and the deltoid fill it)
  const rt = (.072 + .016 * bw + .006 * mu + .006 * fem) * k;
  [['shL', 'elL', ru], ['elL', 'haL', rf], ['shR', 'elR', ru], ['elR', 'haR', rf], ['hiL', 'knL', rt], ['hiR', 'knR', rt]].forEach(([a, b, r], i) => {
    const pa = W[a], pb = W[b];
    /* (the thigh's capsule starts below the hip joint, clear of the belly) */
    const s = a[0] == 'h' ? mix3(pa, pb, .25) : pa;
    /* (the forearm's runs on to the fingertips: a hand swung back pushed through the cloth over the seat) */
    const e_ = b[0] == 'h' ? mix3(pa, pb, 1.4) : pb;
    _capA.set([s[0], s[1], s[2], r], i * 4); _capB.set([e_[0], e_[1], e_[2], 0], i * 4);
  });
  return [_capA, _capB];
}

/* ---------- the ghillie suit ---------- */
/* Shaggy strips of jute and cloth in forest colours, grown over the whole body and a hood like hair
   (the hair cards' strand atlas and shading), each strip skinned with the body part it hangs from,
   so the suit moves with the person and stirs as they move. */
function buildGhillie(B, A) {
  const rnd = rng32(hashStr('ghillie' + B.key)), st = BODY.st, P = B.P, N = B.N, wg = wearGrid(B);
  const eL = B.eyes.L, fz = eL[2] - .045, browY = eL[1] + .03, faceW = abs(eL[0]) + .05, chinY = HUMLAND.chinY + B.J.hea[1] - BODY.J0.hea[1];
  const strands = [];
  /* roots: everywhere but the face, the palms and fingers, and the soles */
  const ok = i => {
    const o = i * BODY_ST; if (st[o + 8] != 0) return false;
    const face = st[o + 10] / 255, eyeSlot = (st[o + 16] << 24 >> 24) * HUMF;
    if (BODY.headW[i] > .5 && P[i * 3 + 1] > chinY - .005 && (face > .25 || eyeSlot > -.035 || P[i * 3 + 2] > fz && P[i * 3 + 1] < browY + .03)) return false;   // (the throat is covered: the veil hangs over the face)
    if (BODY.handW[i] > .5 || P[i * 3 + 1] < .07) return false;
    return true;
  };
  const tri = BODY.tri, area = [], list = []; let tot = 0;
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2]; if (!ok(a) || !ok(b) || !ok(c)) continue;
    const u = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], v = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]];
    tot += len(cross(u, v)) * .5; list.push(t); area.push(tot);
  }
  const n = Q === QUAL.low ? 1300 : 2400;
  const outside = p => wg.outside(p);
  for (let s = 0; s < n && list.length; s++) {
    const r = rnd() * tot; let lo = 0, hi = area.length - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (area[md] < r) lo = md + 1; else hi = md }
    const t = list[lo], ia = tri[t], ib = tri[t + 1], ic = tri[t + 2];
    let s1 = rnd(), s2 = rnd(); if (s1 + s2 > 1) { s1 = 1 - s1; s2 = 1 - s2 } const s0 = 1 - s1 - s2;
    const root = [0, 1, 2].map(k => P[ia * 3 + k] * s0 + P[ib * 3 + k] * s1 + P[ic * 3 + k] * s2);
    const nn = norm([0, 1, 2].map(k => N[ia * 3 + k] * s0 + N[ib * 3 + k] * s1 + N[ic * 3 + k] * s2));
    const head = BODY.headW[ia] > .5, leg = BODY.legW[ia] > .5, arm = BODY.armW[ia] > .4;
    /* longer, heavier strips over the shoulders and back; shorter on the limbs */
    let L = (head ? .13 : arm ? .12 : leg ? .15 : .2) * (.6 + .7 * rnd());
    const seg = 4, pts = [madd(root, nn, .004)];
    let d = norm(add(mul(nn, .75), [(rnd() - .5) * .6, -.35 - .4 * rnd(), (rnd() - .5) * .6]));
    if (head) d = norm(add(d, [0, 0, -.5]));   // on the hood, strips fall back and to the sides
    if (head && nn[1] > .45) { d = norm(add(nn, [(rnd() - .5) * .8, .3, (rnd() - .5) * .8])); L *= .75 }   // (on the crown they stand up and flop over: no bald patch on top)
    for (let k = 1; k <= seg; k++) {
      const want = norm(add(mul(d, .6), [0, -.6, 0]));
      d = norm(mix3(d, want, .45 + .1 * k));
      let p = madd(pts[k - 1], d, L / seg);
      for (let it = 0; it < 2; it++) { const [dd, on] = outside(p); if (dd < .01) p = madd(p, on, .01 - dd) }
      /* nothing hangs across the face: strips part round it like a hood's edge */
      if (p[2] > fz && p[1] < browY + .02 && p[1] > chinY - .05 && abs(p[0]) < faceW) p[0] = (p[0] < 0 ? -1 : 1) * lerp(abs(p[0]), faceW, .8);
      pts.push(p); d = norm(sub(pts[k], pts[k - 1]));
    }
    const sk = wearSkin(B, root, null, 3);
    strands.push({pts, n: nn, w: .02 + .022 * rnd(), col: rnd() < .55 ? 1 : 0, ao: .45 + .55 * rnd(), sk});
  }
  /* the veil: strips sewn along the hood's front edge, over the brow, hanging as a loose curtain a couple of
     fingers in front of the face down past the chin; thinner over the eyes, so the wearer can see out and
     only a glint of eyes or skin shows between them */
  const c = [0, B.land[3]], headSk = skinOne(4), nVeil = Q === QUAL.low ? 70 : 130;
  const headish = i => BODY.headW[i] > .5 && st[i * BODY_ST + 8] == 0;
  for (let s = 0; s < nVeil; s++) {
    const a = (rnd() * 2 - 1) * 1.25, row = rnd();
    const y0 = browY + .025 + .03 * row - .015 * smooth(.6, 1.25, abs(a));
    let r0 = .06; for (let it = 0; it < 20; it++) { const [dd] = wg.outside(cylPt(c, a, y0, r0), headish); if (dd > .012) break; r0 += .004 }
    const root = cylPt(c, a, y0, r0), nn = norm([sin(a), .3, cos(a)]);
    const L = (.15 + .09 * rnd()) * (abs(a) < .6 ? 1 : .85), seg = 5, pts = [root];
    let d = norm([sin(a) * .6 + (rnd() - .5) * .3, .2, cos(a) * .6]);
    for (let k = 1; k <= seg; k++) {
      d = norm(mix3(d, [(rnd() - .5) * .15, -1, .08], .5));
      let p = madd(pts[k - 1], d, L / seg);
      /* it never lies on the face: kept off the nose, lips and chin */
      for (let it = 0; it < 3; it++) { const [dd, on] = wg.outside(p); if (dd < .024) p = madd(p, on, .024 - dd) }
      pts.push(p); d = norm(sub(pts[k], pts[k - 1]));
    }
    strands.push({pts, n: nn, w: .012 + .016 * rnd(), col: rnd() < .5 ? 1 : 0, ao: .4 + .5 * rnd(), sk: headSk});
  }
  return ghillieMesh(strands);
}
/* strands -> cards like hair (17-hair.js) but each strip carries its own skin weights; mat 21 */
function ghillieMesh(strands) {
  for (let i = strands.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [strands[i], strands[j]] = [strands[j], strands[i]] }
  let nv = 0, ni = 0; for (const s of strands) { nv += s.pts.length * 2; ni += (s.pts.length - 1) * 6 }
  const buf = new ArrayBuffer(nv * HAIRV), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), FW = HAIRV / 4;
  const big = nv > 65535, idx = big ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, ii = 0;
  for (const s of strands) {
    const Pp = s.pts, m = Pp.length, rid = floor(random() * 250) - 125;
    for (let k = 0; k < m; k++) {
      const t = k / (m - 1), d = norm(sub(Pp[min(m - 1, k + 1)], Pp[max(0, k - 1)]));
      let side = cross(d, s.n); if (len(side) < 1e-4) side = cross(d, [1, 0, 0]); side = norm(side);
      /* strips twist a little along their length */
      side = norm(madd(side, s.n, .5 * sin(t * 3 + rid)));
      const nrm_ = norm(cross(side, d)), w = s.w * (1 - .35 * t);
      for (let e = 0; e < 2; e++) {
        const q = madd(Pp[k], side, (e - .5) * w), o = v * HAIRV;
        f[v * FW] = q[0]; f[v * FW + 1] = q[1]; f[v * FW + 2] = q[2];
        i8[o + 12] = nrm_[0] * 127; i8[o + 13] = nrm_[1] * 127; i8[o + 14] = nrm_[2] * 127; i8[o + 15] = clamp(s.ao * (.5 + .5 * t), 0, 1) * 127;
        u8[o + 16] = 21; u8[o + 19] = 255;
        for (let j = 0; j < 4; j++) { u8[o + 20 + j] = s.sk[j]; u8[o + 24 + j] = s.sk[4 + j] }
        u8[o + 28] = e * 255; u8[o + 29] = round(t * 255); u8[o + 30] = s.col * 85; u8[o + 31] = round(t * 200);
        i8[o + 32] = d[0] * 127; i8[o + 33] = d[1] * 127; i8[o + 34] = d[2] * 127; i8[o + 35] = rid;
        v++;
      }
      if (k < m - 1) { const a = v - 2; idx[ii++] = a; idx[ii++] = a + 1; idx[ii++] = a + 2; idx[ii++] = a + 1; idx[ii++] = a + 3; idx[ii++] = a + 2 }
    }
  }
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, HAIRV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, HAIRV, 24);
  at(5, 4, gl.UNSIGNED_BYTE, true, 28); at(9, 4, gl.BYTE, true, 32);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {va, n: ni, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, cards: 1, free() { gl.deleteVertexArray(va); gl.deleteBuffer(vb); gl.deleteBuffer(ib) }};
}

/* ---------- which items a person wears, built and cached per body ---------- */
const hoodOn = A => (A.hat | 0) == 3 && !ghillieOn(A), hockeyOn = A => (A.f | 0) == 2, bandanaOn = A => (A.f | 0) == 1 || (A.f | 0) == 8;
function wearList(A) {
  const L = [];
  if (scarfOn(A) && !ponchoOn(A) && !ghillieOn(A)) L.push('scarf');
  if (scarfUpOn(A)) L.push('scarfup');
  if (hockeyOn(A)) L.push('hockey:' + hairStyleOf(A));
  if (hoodOn(A)) L.push('hood');
  else if (A.top == 5 && !ponchoOn(A) && !ghillieOn(A)) L.push('hooddown');
  if (bandanaOn(A)) L.push('bandana');
  const fc = A.f | 0; if (fc == 5) L.push('glasses'); else if (fc == 6 || fc == 8) L.push('shades');
  /* head coverings (16x-headwear.js); those with straps or crowns over the hair depend on the hair style */
  const hs = hairStyleOf(A);
  if (fc == 4) L.push('balac'); else if (fc == 9) L.push('sack'); else if (fc == 3) L.push('gasmask:' + hs); else if (fc == 7) L.push('goggles:' + hs);
  const ht = A.hat | 0; if (HAT_RIM[ht]) L.push('hat' + ht + ':' + (fc == 9 ? 's' : fc == 4 ? 'b' : hs));
  if (ponchoOn(A)) L.push('poncho');
  if (ghillieOn(A)) L.push('ghillie');
  return L;
}
function wearOf(B, A, item, force) {
  const k = B.key + '|' + item;
  let w = WEAR.cache.get(k);
  if (w) { WEAR.cache.delete(k); WEAR.cache.set(k, w); w._f = frameNo; return w }
  if (!force && WEAR.queue >= 1) return null;   // one new item per frame; the rest wait a frame
  WEAR.queue++;
  const it = item.split(':')[0];
  w = it == 'scarf' ? buildScarf(B) : it == 'scarfup' ? buildScarfUp(B) : it == 'hockey' ? buildHockey(B, A) : it == 'hood' ? buildHood(B) : it == 'hooddown' ? buildHoodDown(B) : it == 'bandana' ? buildBandana(B) : it == 'glasses' ? buildGlasses(B, 0) : it == 'shades' ? buildGlasses(B, 1) : it == 'poncho' ? buildPoncho(B)
    : it == 'balac' ? buildBalaclava(B) : it == 'sack' ? buildSack(B) : it == 'gasmask' ? buildGasMask(B, A) : it == 'goggles' ? buildGoggles(B, A) : it.startsWith('hat') ? buildHat(B, A, +it.slice(3)) : buildGhillie(B, A);
  WEAR.cache.set(k, w); w._f = frameNo;
  cacheTrim(WEAR.cache, 48);
  return w;
}
/* Drops the least recently used entries past `cap`, but never one drawn in the last few seconds: with many
   people in view (each with up to six worn things) the cache grows instead of rebuilding an item every frame. */
function cacheTrim(C, cap) {
  while (C.size > cap) {
    const [k0, o] = C.entries().next().value;
    if (o._f != null && frameNo - o._f < 240) break;
    C.delete(k0); o.free();
  }
}
let _wearFrame = -1;
/* everyone's body, hair and worn things built at once (a match's first frame): nothing is left to be built
   in play, where each would be a hitch */
function warmPeople(ents) {
  if (!BODY.ready || !ents) return;
  for (const e of ents) {
    if (e.mon || !e.ap) continue;
    const A = e.ap, B = bodyOf(A, 1); if (!B) continue;
    BODY.hq = 0; hairFor(A, B);
    for (const it of wearList(A)) wearOf(B, A, it, 1);
  }
  BODY.hq = 0;
}
/* draws a person's fitted items (called from drawChars' kit pass) */
function drawWear(e, A, B, P, main, d) {
  if (_wearFrame != frameNo) { _wearFrame = frameNo; WEAR.queue = 0 }
  if (ponchoOn(A)) { const c = ponchoCaps(e, A); if (c) setU(P, {uCapA: c[0], uCapB: c[1]}) }
  /* a stand-in body (the real one is still being built): wait for the real one */
  if (B === BODY.base && shapeKey(A) + '|' + dressKey(A) != shapeKey(B.A) + '|' + dressKey(B.A)) return;
  for (const it of wearList(A)) {
    if (it == 'ghillie' && !main && d > 12) continue;
    /* (far off, small things are not drawn, nor built: glasses cast no shadow worth drawing beyond arm's length) */
    if ((it == 'glasses' || it == 'shades') && (main ? d > 25 : d > 4)) continue;
    const w = wearOf(B, A, it, G && G.phase == 'menu'); if (!w || !w.n) continue;
    let n = w.n;
    if (w.cards) {
      /* far away and in shadow passes, an even thinning of the strips */
      if (!main) n = floor(w.n * .4 / 6) * 6; else if (d > 7) n = floor(w.n * (d < 16 ? .55 : .3) / 6) * 6;
      setU(P, {uKind: 3, uSway: hairSway(e)});
    } else setU(P, w.uv ? {uKind: 1, uSway: hairSway(e)} : {uKind: 1});
    /* a fallen body's poncho is simulated cloth (16y-cloth.js) */
    const cl = it == 'poncho' ? ponchoCloth(e, A, w) : null; if (cl) setU(P, cl);
    gl.bindVertexArray(w.va); gl.drawElements(gl.TRIANGLES, n, w.t, 0); ST.dc++; ST.tri += n / 3;
    if (cl) setU(P, {uCloth: 0});
  }
  setU(P, {uKind: 0});
}

/* ---------- wet and muddy ---------- */
/* Standing in water soaks a person up to the depth it reaches, and the clothes dry over a minute or two;
   lying or crawling at the water's edge picks up mud, which dries slower. Kept on the person as e._wet and
   e._mud (0..1); other code may also set e.wet / e.mud. Both darken the clothes and hide body heat. Ticked in
   game time for everyone from logic() (85-fx-camera-input.js), so it is the same on every machine. */
function wetTick(e, dt) {
  dt = clamp(dt || 0, 0, 1);
  const p = e.pos; if (!p || e.mon || typeof waterAt != 'function') return;
  const L = waterAt(p[0], p[2]), depth = L == null ? 0 : clamp((L - p[1]) / 1.3, 0, 1);
  const low = e.state == 'down' || e.state == 'dead' || !!(e.rig && e.rig.rag) || !!e.crawl;
  e._wet = max(depth, (e._wet || 0) * Math.exp(-dt / 80));
  e._mud = max(L != null && low ? 1 : depth > .02 ? .35 : 0, (e._mud || 0) * Math.exp(-dt / 160));
}
const wetOf = e => clamp(max(e.wet || 0, e._wet || 0)), mudOf = e => clamp(max(e.mud || 0, e._mud || 0));

/* ---------- heat ---------- */
/* How warm a person reads in heat vision, per region (1 = bare living body). The ghillie suit muffles
   a little everywhere, the thermal poncho a lot on the body, a balaclava or hood on the head;
   being wet or muddy (wetTick) cools for a while. */
function heatOf(e) {
  const A = (e && e.ap) || AP0, f = A.f | 0, ht = A.hat | 0;
  let head = 1, torso = .92, limbs = .85;                 // clothes already hold some heat in
  if (ghillieOn(A)) { head *= .78; torso *= .72; limbs *= .74 }
  if (ponchoOn(A)) { torso *= .32; limbs *= .62; head *= .95 }
  if (scarfUpOn(A)) head *= .85;
  if (f == 4) head *= .55; else if (f == 2 || f == 3 || f == 9) head *= .8; else if (f == 1 || f == 8) head *= .88;
  if (ht == 3 || ht == 5) head *= .85; else if (ht) head *= .94;
  if ((A.jk | 0) == 2 || (A.jk | 0) == 5) torso *= .85;
  const cool = e ? 1 - .55 * max(wetOf(e), mudOf(e)) : 1;
  return {head: head * cool, torso: torso * cool, limbs: limbs * cool};
}
/* what an outfit does to the numbers (39-stats.js reads this): speed, stamina and noise like CARRY, heat in % */
const OUTFIT_STATS = [
  {spd: 1, sta: 1, noise: 0},
  {spd: .96, sta: .97, noise: .18},     // ghillie: heavy, snags, rustles
  {spd: .97, sta: .95, noise: .12},     // thermal poncho: bulky, crinkles
];
const heatPct = A => { const h = heatOf({ap: A}); return round((h.head * .2 + h.torso * .45 + h.limbs * .35) * 100) };
