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
  const {nv, st} = BODY, P = B.P, C = .03, g = new Map();
  const key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  for (let i = 0; i < nv; i++) {
    if (st[i * BODY_ST + 8] != 0) continue;   // skin and cloth (no eyes, teeth, lashes)
    const k = key(floor(P[i * 3] / C), floor(P[i * 3 + 1] / C), floor(P[i * 3 + 2] / C));
    let a = g.get(k); if (!a) g.set(k, a = []); a.push(i);
  }
  /* the n nearest vertices that pass ok(i), as [squared distance, index], nearest first */
  const near = (p, n = 4, ok) => {
    const cx = floor(p[0] / C), cy = floor(p[1] / C), cz = floor(p[2] / C), out = [];
    /* keeps only the n best, in order (insertion), so dense cells cost no sorting */
    let worst = Infinity;
    for (let r = 0; r <= 4; r++) {
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
        if (max(abs(a), abs(b), abs(c)) != r) continue;
        const L = g.get(key(cx + a, cy + b, cz + c)); if (!L) continue;
        for (const i of L) {
          const d = (P[i * 3] - p[0]) ** 2 + (P[i * 3 + 1] - p[1]) ** 2 + (P[i * 3 + 2] - p[2]) ** 2;
          if (out.length >= n && d >= worst) continue;
          if (ok && !ok(i)) continue;
          let k = out.length; if (k >= n) k = n - 1; else out.push(null);
          while (k > 0 && out[k - 1][0] > d) { out[k] = out[k - 1]; k-- }
          out[k] = [d, i]; worst = out.length >= n ? out[n - 1][0] : Infinity;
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
function wearSkin(B, p, ok, n = 4) {
  const c = wearGrid(B).near(p, n, ok), st = BODY.st, acc = new Map();
  if (!c.length) return [255, 0, 0, 0, 2, 0, 0, 0];
  for (const [d2, i] of c) {
    const w = 1 / (d2 + 1e-5);
    for (let k = 0; k < 4; k++) { const b = st[i * BODY_ST + 4 + k], x = st[i * BODY_ST + k] / 255 * w; if (x > 0) acc.set(b, (acc.get(b) || 0) + x) }
  }
  return skinPack([...acc]);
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
function cylField(B, c, a0, a1, na, y0, y1, ny, ok, spread = 0) {
  const P = B.P, F = new Float32Array(na * ny), da = (a1 - a0) / na, dy = (y1 - y0) / ny;
  for (let i = 0; i < BODY.nv; i++) {
    if (BODY.st[i * BODY_ST + 8] != 0 || ok && !ok(i)) continue;
    const y = P[i * 3 + 1]; if (y < y0 || y >= y1) continue;
    const x = P[i * 3] - c[0], z = P[i * 3 + 2] - c[1]; let a = atan2(x, z);
    if (a1 - a0 >= TAU - 1e-3) a = ((a - a0) % TAU + TAU) % TAU + a0;
    if (a < a0 || a >= a1) continue;
    const ai = floor((a - a0) / da), yi = floor((y - y0) / dy), r = hypot(x, z);
    if (r > F[yi * na + ai]) F[yi * na + ai] = r;
  }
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
    for (let it = 0; it < 2; it++) { const H = new Float32Array(F); for (let yi = 0; yi < ny; yi++) for (let ai = 0; ai < na; ai++) H[yi * na + ai] = (at(ai - 1, yi) + at(ai + 1, yi) + at(ai, yi - 1) + at(ai, yi + 1) + 4 * at(ai, yi)) / 8; F.set(H) }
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
function wearMesh() {
  const P = [], M = [], S = [], AO = [], I = [];
  return {P, M, S, AO, I,
    v(p, mat, skin, ao = 1) { P.push(p[0], p[1], p[2]); M.push(mat); S.push(skin); AO.push(ao); return M.length - 1 },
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
  const buf = new ArrayBuffer(n * KITV), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
  for (let i = 0; i < n; i++) {
    const o = i * KITV; f[i * FW] = Pf[i * 3]; f[i * FW + 1] = Pf[i * 3 + 1]; f[i * FW + 2] = Pf[i * 3 + 2];
    i8[o + 12] = N[i * 3] * 127; i8[o + 13] = N[i * 3 + 1] * 127; i8[o + 14] = N[i * 3 + 2] * 127; i8[o + 15] = clamp(m.AO[i], 0, 1) * 127;
    u8[o + 16] = m.M[i]; u8[o + 19] = 255;
    const s = m.S[i]; for (let k = 0; k < 4; k++) { u8[o + 20 + k] = s[k]; u8[o + 24 + k] = s[4 + k] }
  }
  const big = n > 65535, idx = big ? new Uint32Array(m.I) : new Uint16Array(m.I);
  const va = charVAO(u8, idx);
  return {va, n: idx.length, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, free() { gl.deleteVertexArray(va) }};
}
/* a thick sheet: front surface points (rows x cols), pushed back along -nrm by th for the back,
   with the four edges closed. Returns nothing; adds to m. */
function wearSlab(m, F, rows, cols, th, mat, skinOf, backMat = mat) {
  const nF = [], nB = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = F[r * cols + c], q = madd(p.p, p.n, -th), s = skinOf ? skinOf(p.p) : null;
    nF.push(m.v(p.p, mat, s, p.ao ?? 1)); nB.push(m.v(q, backMat, s, (p.ao ?? 1) * .7));
  }
  m.grid(nF, rows, cols, false, false); m.grid(nB, rows, cols, false, true);
  const rim = (ids) => { for (let k = 0; k < ids.length - 1; k++) { const a = ids[k], b = ids[k + 1]; m.quad(nF[a], nF[b], nB[b], nB[a]) } };
  const top = [], bot = [], lf = [], rt = [];
  for (let c = 0; c < cols; c++) { top.push(c); bot.unshift((rows - 1) * cols + c) }
  for (let r = 0; r < rows; r++) { rt.push(r * cols + cols - 1); lf.unshift(r * cols) }
  rim(top); rim(rt); rim(bot); rim(lf);
}

/* ---------- the knitted scarf ---------- */
/* Two soft wraps round the neck, resting on the collar and shoulders, and two wide flat ends hanging
   off-centre on the chest, tucked under the outer wrap, with a fringe. */
function buildScarf(B) {
  const J = B.J, m = wearMesh(), rnd = rng32(hashStr('scarf' + B.key));
  const notArm = i => BODY.armW[i] < .2 && BODY.handW[i] < .1;
  const yN = B.land[0];                                  // the shirt's neckline
  /* the neck's centre */
  let cx = 0, cz = 0, cn = 0;
  for (let i = 0; i < BODY.nv; i++) { const y = B.P[i * 3 + 1]; if (abs(y - (yN + .035)) < .008 && BODY.headW[i] > .2 && notArm(i)) { cx += B.P[i * 3]; cz += B.P[i * 3 + 2]; cn++ } }
  const c = [cn ? cx / cn : 0, cn ? cz / cn : J.nec[2]];
  const y0 = yN - .08, y1 = yN + .09;
  const F = cylField(B, c, -PI, PI, 48, y0, y1, 34, notArm);
  const rAt = (a, y) => F.r(a, y);
  /* wraps: centre height, half height, half thickness; the front sags lower than the back */
  const wraps = [{y: yN - .002, hh: .026, ht: .0125, gap: .003}, {y: yN + .03, hh: .024, ht: .012, gap: .006}];
  const NU = 56, NV = 12;
  wraps.forEach((W, k) => {
    const G = [];
    for (let i = 0; i < NU; i++) {
      const a = -PI + i / NU * TAU, fr = max(0, cos(a));
      const yc = W.y - .012 * fr * fr + .004 * sin(a * 2 + k * 1.7);
      const hh = W.hh * (1 + .12 * sin(a * 3 + k * 2.1)), ht = W.ht * (1 + .18 * sin(a * 2 + 1 + k));
      /* the wrap's middle: on the neck at its widest over the wrap's height, plus the knit's thickness */
      let base = 0; for (let s = -1; s <= 2; s++) base = max(base, rAt(a, yc + s * hh * .35));
      /* it hugs the neck: where the shoulders slope out below, the cloth rests on them instead (below) */
      base = min(base, rAt(a, W.y + .035) + .012 + k * .004);
      const R = base + ht + W.gap;
      for (let j = 0; j < NV; j++) {
        const ph = j / NV * TAU, cp = cos(ph), sp = sin(ph);
        /* soft rolled cloth: a rounded, slightly squared section, with diagonal creases where it twists */
        const sq = 1 + .12 * cos(ph * 4), crease = .0022 * sin(a * 9 + ph * 2 + k * 3) + .0012 * sin(a * 17 - ph * 3);
        let r = R + cp * ht * sq + crease, y = yc + sp * hh * sq;
        /* resting on the body: where the shoulders or chest are in the way the cloth bunches up on
           them (it moves up, never out into wings); then it never goes under the skin or collar */
        const clr = .0025 + W.gap * .4;
        for (let s = 0; s < 14 && r < rAt(a, y) + clr; s++) y += .003;
        r = max(r, rAt(a, y) + clr);
        const p = cylPt(c, a, y, r);
        G.push(m.v(p, 7, null, .55 + .45 * (.5 + .5 * cp)));
      }
    }
    /* rows are angles round the neck, columns the cross-section; both close on themselves */
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const i1 = (i + 1) % NU, j1 = (j + 1) % NV;
      m.quad(G[i * NV + j], G[i * NV + j1], G[i1 * NV + j1], G[i1 * NV + j]);
    }
  });
  /* the hanging ends: flat knitted strips lying on the chest, from under the outer wrap */
  const T = cylField(B, [0, J.che[2] - .02], -1.2, 1.2, 40, J.che[1] - .05, yN + .05, 40, notArm, 2.5);
  const ends = [{a: .34, len: .27, w: .105, lay: 1, tw: .05}, {a: .12, len: .2, w: .1, lay: 0, tw: -.08}];
  for (const E of ends) {
    const rows = 22, cols = 9, pts = [];
    const topY = wraps[0].y + .006, ra = (a, y) => T.r(a, y);
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1), y = topY - E.len * t;
      for (let cI = 0; cI < cols; cI++) {
        const u = cI / (cols - 1) - .5, w = E.w * (1 + .08 * t);
        /* across the strip: a gentle sideways lean, a soft wave down its length */
        let a = E.a + E.tw * t + u * w / .16;
        let yy = y + u * .02 * t;
        if (r == rows - 1) yy -= (cI % 2 ? .0 : .014) + .004 * rnd();       // fringe
        const rr = ra(a, yy) + .006 + E.lay * .007 + .003 * sin(t * 7 + u * 3) * t;
        /* near the top it rises up into the wrap */
        const up = smooth(.18, 0, t), rw = rAt(a, yy) + .013;
        const R = lerp(rr, max(rr, rw), up);
        const p = cylPt([0, J.che[2] - .02], a, yy, R);
        const n = norm([sin(a), 0, cos(a)]);
        pts.push({p, n, ao: .6 + .4 * smooth(0, .3, t)});
      }
    }
    wearSlab(m, pts, rows, cols, .0075, 7, null);
  }
  /* skin weights: nearest neck and chest vertices; what sits high on the neck follows the head a little */
  for (let i = 0; i < m.M.length; i++) {
    const y = m.P[i * 3 + 1];
    m.S[i] = skinMix(wearSkin(B, [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], notArm, 6), skinOne(2), lerp(.3, .75, smooth(yN + .03, yN - .03, y)));
  }
  return wearUpload(m);
}

/* ---------- the hockey mask ---------- */
/* A moulded shell standing off the face: the face's own shape, spanned over the nose and lips and
   smoothed, pushed out a little more than a finger's width. Eye holes and the outline are cut cleanly
   (boundary vertices are snapped onto the curves); the vent holes are cut in the shader. Two straps go
   round the back of the head. Everything rides on the head bone. */
function buildHockey(B) {
  const J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1];
  const headOnly = i => BODY.headW[i] > .6 && BODY.st[i * BODY_ST + 8] == 0;
  const c = [0, B.land[3]], eyeY = B.land[2], noseY = B.land[1], chin = HUMLAND.chinY + dh;
  const yb = chin - .018, yt = eyeY + .085, A0 = 1.25;
  const F = cylField(B, c, -A0, A0, 60, yb - .02, yt + .02, 60, headOnly, 3);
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
  const R = (a, y) => F.r(a, y) + .013 + .004 * smooth(noseY - .02, yb, y) + .002 * smooth(eyeY, yt, y);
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
  /* straps: flat elastic bands from the temples and the cheeks round the back of the head */
  const S = cylField(B, c, -PI, PI, 48, chin - .03, yt + .04, 40, headOnly, 1.5);
  const strap = (yf, yb_, a0) => {
    const n = 40, G = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, a = a0 + t * (TAU - 2 * a0), y = lerp(yf, yb_, sin(t * PI));
      for (let e = 0; e < 4; e++) {
        const h = (e == 0 || e == 3 ? -1 : 1) * .0085, out = e >= 2 ? .0035 : .0012;
        G.push(m.v(cylPt(c, a, y + h, S.r(a, y + h) + out + .001), 14, head, .7));
      }
    }
    for (let k = 0; k < n; k++) for (let e = 0; e < 4; e++) { const e1 = (e + 1) % 4; m.quad(G[k * 4 + e], G[k * 4 + e1], G[(k + 1) * 4 + e1], G[(k + 1) * 4 + e]) }
  };
  strap(eyeY + .045, eyeY + .06, A0 - .2);
  strap(noseY - .012, eyeY - .03, A0 - .32);
  return wearUpload(m);
}

/* ---------- the bandana ---------- */
/* A cotton square folded to a triangle, over the nose and mouth: it spans the face from the bridge of
   the nose, hangs straight down from the jaw to a point below the chin (it never follows the throat),
   and is tied behind the head in a knot with two short tails. Skinned to the head and jaw. */
function buildBandana(B) {
  const J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1];
  const headish = i => BODY.headW[i] > .45 && BODY.st[i * BODY_ST + 8] == 0;
  const c = [0, B.land[3]], eyeY = B.land[2], noseY = B.land[1], chin = HUMLAND.chinY + dh;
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
    return max(lerp(face, hang, smooth(chin + .01, chin - .015, y)), F.r(a, y) + .004);
  };
  const NA = 44, NY = 26, rows = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) {
    const a = -A0 + i / NA * 2 * A0, t = j / NY, y = lerp(yTop(a), yBot(a), t);
    const cr = .0012 * sin(a * 11 + y * 160) * smooth(chin + .02, chin - .04, y);   // a few soft creases where it hangs
    const r = rAt(a, y) + cr, p = cylPt(c, a, y, r);
    rows.push({p, n: norm([sin(a), 0, cos(a)]), ao: .75 + .25 * smooth(0, .2, t) * smooth(1, .8, t)});
  }
  const skin = p => wearSkin(B, p, headish, 5);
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
/* A square of insulated ripstop with a space-blanket lining, over the head: it falls from the shoulders
   over the arms to mid-thigh, longer front and back, in loose vertical folds. */
function buildPoncho(B) {
  const J = B.J, m = wearMesh(), yN = B.land[0];
  const c = [0, J.che[2] + .005], y0 = J.knL[1] + .17, y1 = yN + .05;
  const F = cylField(B, c, -PI, PI, 64, y0 - .1, y1 + .02, 60, null, 2);
  const NU = 72, NV = 34, G = [], Gi = [];
  /* a square of cloth worn point-down: long in front and behind, shorter over the arms */
  const hem = a => y0 + .06 - .16 * cos(a) ** 2 * (cos(a) > 0 ? 1 : .92) + .012 * sin(a * 3);
  const shoulderY = J.shL[1] + .03;
  const outer = [];
  for (let i = 0; i < NU; i++) {
    const a = -PI + i / NU * TAU, yh = hem(a);
    let rPrev = 0;
    for (let j = 0; j < NV; j++) {
      const t = j / (NV - 1), y = lerp(y1, yh, t);
      /* follows the shoulders, then falls nearly straight, flaring a little toward the hem */
      let base = F.r(a, y) + .012;
      if (y < shoulderY) base = max(base, rPrev - .03 * (y1 - yh) / NV);
      rPrev = base;
      /* loose vertical folds that deepen toward the hem */
      const below = smooth(shoulderY, y0, y);
      outer.push(base + below * (.012 + .03 * sin(a * 7 + 1.3) ** 2 + .01 * sin(a * 13 + y * 9)) + below * below * .02);
    }
  }
  /* skin: the chest high up, the pelvis and the thighs low down; never the arms */
  const torso = i => BODY.armW[i] < .15 && BODY.headW[i] < .3;
  const skinAt = (p, y) => {
    const s = wearSkin(B, p, torso, 6), low = smooth(J.pel[1] + .05, y0, y);
    return skinMix(skinMix(s, skinOne(y > J.spi[1] ? 2 : 0), .6 - .3 * low), skinOne(0), 0);
  };
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = -PI + i / NU * TAU, t = j / (NV - 1), y = lerp(y1, hem(a), t), r = outer[i * NV + j];
    const p = cylPt(c, a, y, r), s = skinAt(p, y);
    G.push(m.v(p, 17, s, .65 + .35 * smooth(0, .15, t)));
    Gi.push(m.v(cylPt(c, a, y, r - .004), 18, s, .5));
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
  const NC = 10;
  const ring = [];
  for (let i = 0; i < NU; i++) {
    const a = -PI + i / NU * TAU;
    for (let k = 0; k < NC; k++) {
      const ph = k / NC * TAU, r = outer[i * NV] + .004 + cos(ph) * .006, y = y1 + .002 + sin(ph) * .009;
      ring.push(m.v(cylPt(c, a, y, r), 17, skinAt(cylPt(c, a, y, r), y), .7 + .3 * cos(ph)));
    }
  }
  for (let i = 0; i < NU; i++) for (let k = 0; k < NC; k++) { const i1 = (i + 1) % NU, k1 = (k + 1) % NC; m.quad(ring[i * NC + k], ring[i * NC + k1], ring[i1 * NC + k1], ring[i1 * NC + k]) }
  return wearUpload(m);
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
    if (BODY.headW[i] > .5 && (face > .25 || eyeSlot > -.035 || P[i * 3 + 2] > fz && P[i * 3 + 1] < browY + .03)) return false;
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
const hockeyOn = A => (A.f | 0) == 2, bandanaOn = A => (A.f | 0) == 1 || (A.f | 0) == 8;
function wearList(A) {
  const L = [];
  if (scarfOn(A) && !ponchoOn(A) && !ghillieOn(A)) L.push('scarf');
  if (hockeyOn(A)) L.push('hockey');
  if (bandanaOn(A)) L.push('bandana');
  const fc = A.f | 0; if (fc == 5) L.push('glasses'); else if (fc == 6 || fc == 8) L.push('shades');
  if (ponchoOn(A)) L.push('poncho');
  if (ghillieOn(A)) L.push('ghillie');
  return L;
}
function wearOf(B, A, item, force) {
  const k = B.key + '|' + item;
  let w = WEAR.cache.get(k);
  if (w) { WEAR.cache.delete(k); WEAR.cache.set(k, w); return w }
  if (!force && WEAR.queue >= 1) return null;   // one new item per frame; the rest wait a frame
  WEAR.queue++;
  w = item == 'scarf' ? buildScarf(B) : item == 'hockey' ? buildHockey(B) : item == 'bandana' ? buildBandana(B) : item == 'glasses' ? buildGlasses(B, 0) : item == 'shades' ? buildGlasses(B, 1) : item == 'poncho' ? buildPoncho(B) : buildGhillie(B, A);
  WEAR.cache.set(k, w);
  if (WEAR.cache.size > 48) { const [k0, o] = WEAR.cache.entries().next().value; WEAR.cache.delete(k0); o.free() }
  return w;
}
let _wearFrame = -1;
/* draws a person's fitted items (called from drawChars' kit pass) */
function drawWear(e, A, B, P, main, d) {
  if (_wearFrame != frameNo) { _wearFrame = frameNo; WEAR.queue = 0 }
  /* a stand-in body (the real one is still being built): wait for the real one */
  if (B === BODY.base && shapeKey(A) + '|' + dressKey(A) != shapeKey(B.A) + '|' + dressKey(B.A)) return;
  for (const it of wearList(A)) {
    if (it == 'ghillie' && !main && d > 12) continue;
    const w = wearOf(B, A, it, G && G.phase == 'menu'); if (!w || !w.n) continue;
    let n = w.n;
    if (w.cards) {
      /* far away and in shadow passes, an even thinning of the strips */
      if (!main) n = floor(w.n * .4 / 6) * 6; else if (d > 7) n = floor(w.n * (d < 16 ? .55 : .3) / 6) * 6;
      setU(P, {uKind: 3, uSway: hairSway(e)});
    } else setU(P, {uKind: 1});
    gl.bindVertexArray(w.va); gl.drawElements(gl.TRIANGLES, n, w.t, 0); ST.dc++; ST.tri += n / 3;
  }
  setU(P, {uKind: 0});
}

/* ---------- heat ---------- */
/* How warm a person reads in heat vision, per region (1 = bare living body). The ghillie suit muffles
   a little everywhere, the thermal poncho a lot on the body, a balaclava or hood on the head;
   being wet or muddy (e.wet / e.mud, 0..1, if the simulation sets them) cools for a while. */
function heatOf(e) {
  const A = (e && e.ap) || AP0, f = A.f | 0, ht = A.hat | 0;
  let head = 1, torso = .92, limbs = .85;                 // clothes already hold some heat in
  if (ghillieOn(A)) { head *= .78; torso *= .72; limbs *= .74 }
  if (ponchoOn(A)) { torso *= .32; limbs *= .62; head *= .95 }
  if (f == 4) head *= .55; else if (f == 2 || f == 3 || f == 9) head *= .8; else if (f == 1 || f == 8) head *= .88;
  if (ht == 3 || ht == 5) head *= .85; else if (ht) head *= .94;
  if ((A.jk | 0) == 2 || (A.jk | 0) == 5) torso *= .85;
  const cool = 1 - .55 * clamp(max(e && e.wet || 0, e && e.mud || 0));
  return {head: head * cool, torso: torso * cool, limbs: limbs * cool};
}
/* what an outfit does to the numbers (39-stats.js reads this): speed, stamina and noise like CARRY, heat in % */
const OUTFIT_STATS = [
  {spd: 1, sta: 1, noise: 0},
  {spd: .96, sta: .97, noise: .18},     // ghillie: heavy, snags, rustles
  {spd: .97, sta: .95, noise: .12},     // thermal poncho: bulky, crinkles
];
const heatPct = A => { const h = heatOf({ap: A}); return round((h.head * .2 + h.torso * .45 + h.limbs * .35) * 100) };
