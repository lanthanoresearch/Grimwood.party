/* ===== Head coverings fitted by construction =====
   Everything worn on the head is built from the person's own shaped head (and their hair), like the
   scarf and the hockey mask in 16w-wear.js: the balaclava, the sack, the gas mask, the goggles and
   every hat. The head is sampled as a field of radii round a point inside it (headSph); each item
   spans that field the way its material would (stretchy knit spans the hollows of the face, a sack
   hangs off the brow and chin, a moulded shell stands off on its straps) and is cut out of it along
   clean, snapped edges (shellMesh). Brims, lenses, canisters and straps are added as real geometry.
   hatRimY tells the hair (17-hair.js) where each hat's rim lies, so hair is pressed flat under the hat
   and only falls free below it. */

/* plane convex hull (monotone chain), and where a ray from the origin along (dx, dy) leaves it */
function convexHull2(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p) }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p) }
  lo.pop(); up.pop(); return lo.concat(up);
}
function rayHull2(H, dx, dy) {
  let best = 0;
  for (let k = 0; k < H.length; k++) {
    const [px, py] = H[k], [qx, qy] = H[(k + 1) % H.length], ex = qx - px, ey = qy - py, den = dx * ey - dy * ex;
    if (abs(den) < 1e-12) continue;
    const t = (px * ey - py * ex) / den, s = (px * dy - py * dx) / den;
    if (s >= -1e-6 && s <= 1 + 1e-6 && t > best) best = t;
  }
  return best;
}

/* ---------- the head as radii round a point inside it ---------- */
/* (azimuth a: 0 faces forward (+z), + toward the person's left (+x); elevation e: 0 level with C, + up) */
const HS_NA = 96, HS_NE = 84, HS_E0 = -1.35, HS_E1 = PI / 2;
function headSph(B, tight) {
  if (tight ? B.hsphT : B.hsph) return tight ? B.hsphT : B.hsph;
  const yN = B.land[0], C = [0, B.land[2] + .025, B.land[3] - .015];
  /* tight: the head and the neck alone (not the top of the back and shoulders round its base) */
  let nc = [0, 0], rn = 1;
  if (tight) {
    let n = 0, cx = 0, cz = 0; const L = [];
    for (let i = 0; i < BODY.nv; i++) { const y = B.P[i * 3 + 1]; if (abs(y - (yN + .05)) < .008 && BODY.headW[i] > .2 && BODY.armW[i] < .2) { cx += B.P[i * 3]; cz += B.P[i * 3 + 2]; n++; L.push(i) } }
    nc = [cx / max(1, n), cz / max(1, n)]; rn = 0; for (const i of L) rn += hypot(B.P[i * 3] - nc[0], B.P[i * 3 + 2] - nc[1]); rn = rn / max(1, L.length) * 1.22;
  }
  const NA = HS_NA, NE = HS_NE, E0 = HS_E0, E1 = HS_E1, da = TAU / NA, de = (E1 - E0) / NE;
  const F = new Float32Array(NA * NE);
  /* the head and neck (not the shoulders: a ray from the middle of the head meets them far out and low) */
  bodySurface(B, i => BODY.armW[i] < .15 && B.P[i * 3 + 1] > yN + .005 && (!tight || BODY.headW[i] > .7 || hypot(B.P[i * 3] - nc[0], B.P[i * 3 + 2] - nc[1]) < rn), yN, 9, .004, (px, py, pz) => {
    const x = px - C[0], y = py - C[1], z = pz - C[2], r = hypot(x, y, z), e = asin(clamp(y / r, -1, 1));
    if (e < E0 || e >= E1) return;
    const ai = floor((atan2(x, z) + PI) / da) % NA, ei = floor((e - E0) / de);
    if (r > F[ei * NA + ai]) F[ei * NA + ai] = r;
  });
  const at = (G, ai, ei) => G[clamp(ei, 0, NE - 1) * NA + ((ai % NA) + NA) % NA];
  /* fill holes from neighbours; rows below the neckline (no samples) copy the row above */
  for (let it = 0; it < 10; it++) for (let ei = 0; ei < NE; ei++) for (let ai = 0; ai < NA; ai++) {
    if (F[ei * NA + ai] > 0) continue;
    let s = 0, n = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = at(F, ai + u, ei + v); if (r > 0) { s += r; n++ } }
    if (n) F[ei * NA + ai] = s / n;
  }
  /* (keeping the row above's distance from the axis: the neck goes on down, it does not narrow to a point) */
  for (let ei = NE - 2; ei >= 0; ei--) for (let ai = 0; ai < NA; ai++) if (!(F[ei * NA + ai] > 0)) F[ei * NA + ai] = F[(ei + 1) * NA + ai] * cos(E0 + (ei + 1.5) * de) / cos(E0 + (ei + .5) * de);
  /* the crown: the top row closes over the pole */
  { let s = 0; for (let ai = 0; ai < NA; ai++) s += F[(NE - 2) * NA + ai]; for (let ai = 0; ai < NA; ai++) F[(NE - 1) * NA + ai] = s / NA }
  const ec = ei => E0 + (ei + .5) * de, ac = ai => -PI + (ai + .5) * da;
  const look = G => (a, e) => {
    const u = (a + PI) / da - .5, v = clamp((e - E0) / de - .5, 0, NE - 1.001), i = floor(u), j = floor(v), fu = u - i, fv = v - j;
    return lerp(lerp(at(G, i, j), at(G, i + 1, j), fu), lerp(at(G, i, j + 1), at(G, i + 1, j + 1), fu), fv);
  };
  const rayHull = rayHull2, hull = convexHull2;
  /* operations on a copy of the field, each the way some material lies over the head */
  const ops = {
    /* cloth spans small hollows: a max filter that falls off with distance, then a blur that never lowers */
    spread(G, su, sv, fall = .0015, blur = 2) {
      const S = new Float32Array(G);
      for (let ei = 0; ei < NE; ei++) for (let ai = 0; ai < NA; ai++) { let mx = 0; for (let v = -sv; v <= sv; v++) for (let u = -su; u <= su; u++) mx = max(mx, at(G, ai + u, ei + v) - fall * (u * u + v * v)); S[ei * NA + ai] = mx }
      for (let it = 0; it < blur; it++) { const H = new Float32Array(S); for (let ei = 0; ei < NE; ei++) for (let ai = 0; ai < NA; ai++) H[ei * NA + ai] = max(at(S, ai, ei), (at(S, ai - 1, ei) + at(S, ai + 1, ei) + at(S, ai, ei - 1) + at(S, ai, ei + 1) + 4 * at(S, ai, ei)) / 8); S.set(H) }
      G.set(S); return G;
    },
    /* stretched round the head: each level is its convex hull seen from above (spans eye sockets, the nape) */
    hullRows(G, e0 = E0, e1 = E1) {
      for (let ei = 0; ei < NE; ei++) {
        const e = ec(ei); if (e < e0 || e > e1) continue;
        const ce = cos(e), pts = []; for (let ai = 0; ai < NA; ai++) { const a = ac(ai), h = G[ei * NA + ai] * ce; pts.push([h * sin(a), h * cos(a)]) }
        const H = hull(pts);
        for (let ai = 0; ai < NA; ai++) { const a = ac(ai); G[ei * NA + ai] = max(G[ei * NA + ai], rayHull(H, sin(a), cos(a)) / ce) }
      }
      return G;
    },
    /* stretched down the face: each column's profile is its convex hull (under the nose, the lips, the chin) */
    hullCols(G, a0, a1, e0 = E0, e1 = E1) {
      for (let ai = 0; ai < NA; ai++) {
        const a = ac(ai); if (a < a0 || a > a1) continue;
        const pts = [[0, 0]]; for (let ei = 0; ei < NE; ei++) { const e = ec(ei); if (e < e0 || e > e1) continue; const r = G[ei * NA + ai]; pts.push([r * cos(e), r * sin(e)]) }
        if (pts.length < 3) continue;
        const H = hull(pts);
        for (let ei = 0; ei < NE; ei++) { const e = ec(ei); if (e < e0 || e > e1) continue; G[ei * NA + ai] = max(G[ei * NA + ai], rayHull(H, cos(e), sin(e))) }
      }
      return G;
    },
    /* hanging cloth: going down from eStart it never comes in toward the body (w(a): how much, per side) */
    hang(G, eStart, w, flare = 0) {
      for (let ai = 0; ai < NA; ai++) {
        const k = w(ac(ai)); if (k <= 0) continue;
        for (let ei = NE - 2; ei >= 0; ei--) {
          const e = ec(ei); if (e > eStart) continue;
          const hUp = G[(ei + 1) * NA + ai] * cos(ec(ei + 1)) + flare * de, want = hUp / cos(e);
          if (want > G[ei * NA + ai]) G[ei * NA + ai] = lerp(G[ei * NA + ai], want, k);
        }
      }
      return G;
    },
  };
  const cache = {};
  const H = {
    C, B,
    raw: look(F),
    /* a field derived once per head: f(G, ops) changes the copy G */
    field(key, f) { return cache[key] || (cache[key] = look(f(new Float32Array(F), ops))) },
    pt: (a, e, r) => [C[0] + sin(a) * cos(e) * r, C[1] + sin(e) * r, C[2] + cos(a) * cos(e) * r],
    /* the elevation at which field R reaches height y at azimuth a */
    eAt(R, a, y) { let lo = E0, hi = E1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (C[1] + sin(m) * R(a, m) < y) lo = m; else hi = m } return (lo + hi) / 2 },
    /* the azimuth of a point */
    aOf: p => atan2(p[0] - C[0], p[2] - C[2]),
  };
  return tight ? B.hsphT = H : B.hsph = H;
}
/* the stretched head most coverings start from: hollows spanned, each level hull-round */
const headSmooth = H => H.field('smooth', (G, o) => o.hullRows(o.spread(G, 2, 2)));

/* ---------- a shell over the head field, cut to a shape ---------- */
/* o: R(a, e) outer radius, shape(a, e) < 0 where there is material (edges snapped onto shape = 0), e0 the
   lowest elevation, th thickness (or th(a, e)), mat/backMat, skin(p, a, e), uv(a, e, r) -> [u, v] (cloth
   coordinates for knit), hem(a, e) 0..1 a thicker rolled edge, ao(a, e). Rows run up to the crown. */
function shellMesh(m, H, o) {
  const GA = o.GA || 96, GE = o.GE || 60, e0 = o.e0, e1 = o.e1 ?? PI / 2, ga = TAU / GA, ge = (e1 - e0) / GE;
  const keep = new Uint8Array(GA * GE);
  for (let j = 0; j < GE; j++) for (let i = 0; i < GA; i++) keep[j * GA + i] = o.shape(-PI + (i + .5) * ga, e0 + (j + .5) * ge) < 0 ? 1 : 0;
  const K = (i, j) => j >= 0 && j < GE && keep[j * GA + ((i % GA) + GA) % GA];
  const front = [], back = [], th = typeof o.th == 'function' ? o.th : () => o.th;
  for (let j = 0; j <= GE; j++) for (let i = 0; i <= GA; i++) {
    const used = K(i - 1, j - 1) || K(i, j - 1) || K(i - 1, j) || K(i, j);
    if (!used) { front.push(-1); back.push(-1); continue }
    let a = -PI + i * ga, e = e0 + j * ge;
    const edge = !(K(i - 1, j - 1) && K(i, j - 1) && K(i - 1, j) && K(i, j)) && i % GA != 0;
    if (edge) for (let it = 0; it < 5; it++) {
      const f = o.shape(a, e), h = 1e-4, gA = (o.shape(a + h, e) - f) / h, gE = (o.shape(a, e + h) - f) / h, g2 = gA * gA + gE * gE || 1;
      a -= clamp(f * gA / g2, -ga, ga); e = clamp(e - clamp(f * gE / g2, -ge, ge), e0, e1);
    }
    /* (the closing column at +PI is computed from exactly the same inputs as the first one at -PI, so the two are
       bit-identical: the push-outs below choose nearest body vertices, and the least difference there opened
       slits down the back of the head) */
    const uv = o.uv ? o.uv(a, e, o.R(a, e)) : null; if (i == GA) a = -PI;
    const r = o.R(a, e), p = H.pt(a, e, r), hem = o.hem ? o.hem(a, e) : 0, t = th(a, e);
    const sk = o.skin(p, a, e), ao = o.ao ? o.ao(a, e) : 1;
    let pf = H.pt(a, e, r + hem * (o.hemOut ?? .003)), pb = H.pt(a, e, r - t - hem * (o.hemIn ?? .002));
    /* o.clear(i): body vertices the cloth is lifted off along their normal where it would be inside them
       (the neck's base and the top of the back, which a field round the head does not see) */
    if (o.clear) for (let it = 0; it < 4; it++) { const [dd, n] = wearInside(H.B, pb, o.clear); if (dd >= .004) break; const k = .004 - dd; pb = madd(pb, n, k); pf = madd(pf, n, k) }
    front.push(m.v(pf, o.mat, sk, edge ? ao * .8 : ao, uv && [uv[0], uv[1], 1, 0]));
    back.push(m.v(pb, o.backMat ?? o.mat, sk, .4, uv && [uv[0], uv[1], -1, 0]));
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
}
/* how far p is outside the body (m; < 0 inside), judged by the four nearest body vertices that pass ok:
   inside only when it is behind all four (then the shallowest of them, and its normal) */
function wearInside(B, p, ok) {
  const c = wearGrid(B).near(p, 4, ok), P = B.P, N = B.N; if (c.length < 4 || c[0][0] > .025 * .025) return [1, [0, 1, 0]];   // (none close: not inside)
  let best = -1e9, bn = null;
  for (const [, i] of c) { const n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], d = (p[0] - P[i * 3]) * n[0] + (p[1] - P[i * 3 + 1]) * n[1] + (p[2] - P[i * 3 + 2]) * n[2]; if (d >= 0) return [d, n]; if (d > best) { best = d; bn = n } }
  return [best, bn];
}
/* p lifted along the body normal until it is gap clear of the body vertices that pass ok */
function clearOut(B, p, ok, gap) { for (let it = 0; it < 4; it++) { const [dd, n] = wearInside(B, p, ok); if (dd >= gap) break; p = madd(p, n, gap - dd) } return p }
/* a closed tube along points (round, or flat when ry < r: a band lying on the surface with normal nr(k)) */
function wearTube(m, pts, r, mat, skin, o = {}) {
  const NS = o.ns || 8, G = [], n = pts.length;
  for (let k = 0; k < n; k++) {
    const d = norm(sub(pts[min(n - 1, k + 1)], pts[max(0, k - 1)]));
    let up = o.nr ? o.nr(k) : [0, 1, 0]; let u = cross(d, up); if (len(u) < 1e-4) u = cross(d, [1, 0, 0]); u = norm(u); const v = cross(u, d);
    const rk = typeof r == 'function' ? r(k / (n - 1)) : r, ry = o.ry ? o.ry(k / (n - 1)) : rk;
    const sk = typeof skin == 'function' ? skin(pts[k], k) : skin;
    for (let j = 0; j < NS; j++) { const a = j / NS * TAU; G.push(m.v(add(pts[k], add(mul(u, cos(a) * rk), mul(v, sin(a) * ry))), mat, sk, o.ao ?? .8, o.uv ? [k / (n - 1) * (o.uvL || 1), j / NS * .02, 2, 0] : null)) }
  }
  for (let k = 0; k < n - 1; k++) for (let j = 0; j < NS; j++) { const j1 = (j + 1) % NS; m.quad(G[k * NS + j], G[k * NS + j1], G[(k + 1) * NS + j1], G[(k + 1) * NS + j]) }
  /* caps */
  if (!o.open) for (const [k, s] of [[0, -1], [n - 1, 1]]) { const c = m.v(pts[k], mat, typeof skin == 'function' ? skin(pts[k], k) : skin, .7); for (let j = 0; j < NS; j++) { const a = G[k * NS + j], b = G[k * NS + (j + 1) % NS]; if (s > 0) m.I.push(a, b, c); else m.I.push(b, a, c) } }
}
/* a flat band (strap) lying on the head field at height offset: azimuths a0 -> a1 along e(t) */
function headStrap(m, H, R, a0, a1, eOf, w, th, mat, skin, nseg = 40) {
  const G = [];
  for (let k = 0; k <= nseg; k++) {
    const t = k / nseg, a = lerp(a0, a1, t), e = eOf(t), de_ = w / max(.05, R(a, e)) / 2;
    for (const [s, out] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const ee = e + s * de_; G.push(m.v(H.pt(a, ee, R(a, ee) + out * th), mat, typeof skin == 'function' ? skin(a, e) : skin, out ? .85 : .5)) }
  }
  for (let k = 0; k < nseg; k++) for (let q = 0; q < 4; q++) { const q1 = (q + 1) % 4; m.quad(G[k * 4 + q], G[(k + 1) * 4 + q], G[(k + 1) * 4 + q1], G[k * 4 + q1]) }
}

/* how far hair stands off the scalp, per style (m): straps and hats go over it */
/* the straps that run round the back of the head over the hair (hockey mask, goggles): [azimuth where
   they leave the face, height there, height at the back, width]. The hair under them is pressed flat. */
const strapsOf = (B, fc) => {
  const eyeY = B.land[2], noseY = B.land[1];
  return fc == 2 ? [[.62, eyeY + .042, eyeY + .055, .017], [.62, noseY - .012, eyeY + .002, .017]] : fc == 7 ? [[.85, eyeY + .004, eyeY + .02, .026]]
    : fc == 3 ? [[GM_AS - .06, eyeY + .03, eyeY + .045, .016], [GM_AS - .1, noseY - .03, eyeY - .025, .016]] : [];
};
const STRAP_PAD = .004;
const HAIR_PAD = [.0012, .006, .011, .02, .009, .022, .009, .028, .017, .012];
const hairStyleOf = A => { const ht = A.hat | 0, fc = A.f | 0; return ht == 3 || fc == 4 || fc == 9 || ghillieOn(A) ? 0 : clamp(A.hair | 0, 0, 9) };
/* how much of a point on the head field is under hair: the back and top of the head, not the face */
const hairCover = (H, a, e, eEye) => smooth(.9, 1.5, abs(a)) * smooth(eEye - .55, eEye - .2, e) + smooth(eEye + .25, eEye + .5, e);

/* knit round the head: the across-the-rib coordinate from the azimuth, a whole number of 2x2 ribs (2.56 cm,
   13-charshader.js knitH) to the turn, so the ribs meet without a break where the shell closes at the back */
const knitV = a => a / TAU * 36 * .0256;

/* ---------- the balaclava ---------- */
/* Rib knit pulled over the whole head and down the neck: it hugs the skull and stretches across the
   hollows of the face (eye sockets, under the nose, the lips: the features read only as soft shapes),
   with one opening for the eyes finished with a thick rolled edge. The lower face moves with the jaw. */
function buildBalaclava(B) {
  const H = headSph(B, 1), J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1];
  const eyeY = B.land[2], noseY = B.land[1], chin = HUMLAND.chinY + dh, yN = B.land[0];
  const eChin = H.eAt(H.raw, 0, chin - .01);
  /* (stretched knit spans the nape: from the back of the skull it runs down at a slant onto the neck
     instead of tucking into the crease under it) */
  const eOcc = H.eAt(H.raw, PI, eyeY - .02);
  const S = H.field('knit', (G, o) => o.hullRows(o.hang(o.hullCols(o.hullRows(o.spread(G, 2, 2)), -1.25, 1.25, eChin, 1.3), eOcc, a => smooth(-.1, -.7, cos(a)), -.025)));
  const R = (a, e) => S(a, e) + .0035;
  const eA = s => H.aOf(B.eyes[s]), aw = abs(eA('L')) + .2;
  /* the eye slot: a rounded rectangle across both eyes (superellipse), heights in metres */
  const slot = (a, e) => { const y = H.C[1] + sin(e) * R(a, e), u = a / aw, v = (y - eyeY - .002) / .0165; return (pow(pow(abs(u), 4) + pow(abs(v), 4), .25) - 1) * .02 };
  const yLow = a => yN + .022 + .03 * smooth(.6, -.4, cos(a)) + .014 * sin(a) ** 2;   // (the neck tube ends at the base of the neck, tucked in the collar; a little higher at the sides, where the shoulders slope up into the neck)
  const shape = (a, e) => max(-slot(a, e), (yLow(a) - (H.C[1] + sin(e) * R(a, e))) * 3);
  const headish = i => BODY.headW[i] > .2 && BODY.armW[i] < .15;
  /* (the cloth under the chin hangs from it: it follows the jaw when the mouth opens) */
  const mouthY = HUMLAND.mouthY + dh;
  /* (low on the neck it moves like the skin under it, the top of the back and shoulders included) */
  const notLimb = i => BODY.foreW[i] < .1 && BODY.handW[i] < .1;
  const skin = (p, a) => skinMix(skinMix(wearSkin(B, p, headish, 6), wearSkin(B, p, notLimb, 6), smooth(yN + .07, yN + .03, p[1])), skinOne(17), smooth(mouthY - .005, chin - .005, p[1]) * smooth(chin - .025, chin - .005, p[1]) * max(0, cos(a)) ** 2 * .75);
  const notHead = i => BODY.headW[i] < .85 && BODY.foreW[i] < .1 && BODY.handW[i] < .1;
  shellMesh(m, H, {R, shape, e0: H.eAt(R, PI, yN - .02), GA: 112, GE: 80, th: .0045, mat: 22, skin, clear: i => BODY.foreW[i] < .1 && BODY.handW[i] < .1,
    uv: (a, e, r) => [e * .16, knitV(a)],
    hem: (a, e) => max(smooth(.008, 0, slot(a, e)), .6 * smooth(.01, 0, H.C[1] + sin(e) * R(a, e) - yLow(a))),
    hemOut: .0035, ao: (a, e) => .8 + .2 * smooth(-.03, 0, -slot(a, e))});
  return wearUpload(m);
}

/* ---------- the sack ---------- */
/* A coarse burlap sack pulled down over the head: loose, hanging off the brow, nose and chin and creased
   where it bunches, its top a stitched seam across the crown with the bag's two corners drooping at the
   sides, two ragged eye holes cut in it, and a rope cinched round the neck with the cloth bunched under it. */
/* the sack's bag (radius from the head's centre at azimuth a, elevation e, before its creases), shared with a hat worn over it */
function sackBag(B) {
  if (B.sackBag) return B.sackBag;
  const H = headSph(B, 1), J = B.J, dh = J.hea[1] - BODY.J0.hea[1];
  const eyeY = B.land[2], chin = HUMLAND.chinY + dh, top = headProxy(B).top;
  const eChin = H.eAt(H.raw, 0, chin);
  /* The sack is a flat bag of burlap pulled over the head: seen from the front or back it is the bag's own
     width (wider than the head) from the cheekbones up to the seam across the crown, whose two corners stick
     out and droop; seen from the side it lies loose over the head's profile and closes in to the seam at the
     top. Below the cheekbones it is gathered in toward the rope round the neck. (Radii from the head's centre.) */
  let xm = 0, zb = 9;
  for (let i = 0; i < BODY.nv; i++) { if (BODY.headW[i] < .7) continue; const y = B.P[i * 3 + 1]; if (y > chin && y < top - .02) { xm = max(xm, abs(B.P[i * 3])); zb = min(zb, B.P[i * 3 + 2]) } }
  const C = H.C, W0 = xm + .03, D0 = C[2] - zb + .02, yTop = top + .028;
  const seamY = x => yTop - .008 * (abs(x) / W0) ** 2 - .03 * smooth(.6, 1, abs(x) / W0) ** 1.5;
  const inBox = (x, y, z) => {
    if (y < chin) return false;
    const yS = seamY(x); if (y > yS) return false;
    const wx = lerp(xm * .8, W0, smooth(chin, eyeY - .01, y)), dz = D0 * min(1, pow(max(0, yS - y) / .075, .6));
    return (abs(x) / wx) ** 2.4 + (abs(z - C[2]) / dz) ** 2.4 < 1;
  };
  const loose = H.field('sackloose', (G, o) => o.hang(o.hullCols(o.hullRows(o.spread(G, 3, 3, .001)), -1.4, 1.4, eChin - .3, 1.4), .25, () => 1));
  const bag = H.field('sackbag', G => {
    for (let ei = 0; ei < HS_NE; ei++) for (let ai = 0; ai < HS_NA; ai++) {
      const a = -PI + (ai + .5) * TAU / HS_NA, e = HS_E0 + (ei + .5) * (HS_E1 - HS_E0) / HS_NE, d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)];
      const r0 = loose(a, e) + .014; let q = .03;
      while (q < .3 && inBox(d[0] * q, C[1] + d[1] * q, C[2] + d[2] * q)) q += .003;
      G[ei * HS_NA + ai] = max(r0, q - .0015);
    }
    return G;
  });
  return B.sackBag = bag;
}
function buildSack(B) {
  const H = headSph(B, 1), J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1], rnd = rng32(hashStr('sack' + B.key));
  const eyeY = B.land[2], chin = HUMLAND.chinY + dh, yN = B.land[0];
  const yRope = yN + .05, ropeR = (a) => H.raw(a, H.eAt(H.raw, a, yRope)) + .011, bag = sackBag(B);
  /* the cloth is soft: big folds down the sides and back, running out from the crown */
  const crease = (a, e) => .0045 * sin(a * 6 + 1.3 + sin(e * 3) * 1.2) + .002 * sin(a * 13 + e * 4.5) + .0015 * sin(e * 17 + a * 3);
  const R = (a, e) => {
    let r = bag(a, e) + crease(a, e) * (.3 + .7 * smooth(1.1, -.2, e)) * (.7 + .3 * smooth(.3, -.5, cos(a)));
    const yy = H.C[1] + sin(e) * r;
    /* gathered in by the rope over the last few centimetres, folds bunching into it, then flaring out under it */
    if (yy < chin + .012) { const t = smooth(chin + .012, yRope, yy); r = lerp(r, ropeR(a) + .004 + .004 * sin(a * 13) * t, t * t) }
    if (yy < yRope) r = ropeR(a) + (yRope - yy) * (.4 + .25 * smooth(.3, -.6, cos(a))) + .004 * sin(a * 9);
    return r;
  };
  const holes = ['L', 'R'].map(s => ({a: H.aOf(B.eyes[s]), y: B.eyes[s][1] + .002, ph: rnd() * 6}));
  const hole = (a, e) => {
    let d = 9; const y = H.C[1] + sin(e) * R(a, e);
    for (const h of holes) { const u = (a - h.a) * R(a, e), v = y - h.y, an = atan2(v, u), rr = .0175 + .0025 * sin(an * 3 + h.ph) + .0015 * sin(an * 7 + h.ph * 2); d = min(d, hypot(u, v * 1.15) - rr) }
    return d;
  };
  /* the skirt is short at the back and sides, where the trapezius rises up the neck */
  const yBot = yN + .022, yB = a => yBot + .046 * smooth(.75, 0, cos(a));
  const shape = (a, e) => max(-hole(a, e), (yB(a) - (H.C[1] + sin(e) * R(a, e))) * 3);
  const skin = (p) => skinMix(skinOne(4), wearSkin(B, p, i => BODY.foreW[i] < .1 && BODY.handW[i] < .1, 5), smooth(chin - .01, yRope + .004, p[1]) * .95);
  shellMesh(m, H, {R, shape, e0: H.eAt(R, PI, yBot - .03), GA: 112, GE: 84, th: .003, mat: 14, skin, clear: i => BODY.foreW[i] < .1 && BODY.handW[i] < .1,
    hem: (a, e) => smooth(.006, 0, hole(a, e)) * .5, hemOut: .002, ao: (a, e) => .75 + .25 * smooth(-.1, .6, e)});
  /* the rope round the neck: two twisted strands, a knot in front and two short ends */
  const notHead = i => BODY.headW[i] < .85 && BODY.foreW[i] < .1 && BODY.handW[i] < .1;
  for (const ph of [0, PI]) {
    const pts = [];
    for (let k = 0; k <= 64; k++) { const a = -PI + k / 64 * TAU, tw = a * 9 + ph, r = ropeR(a) + .003 + .0022 * cos(tw), y = yRope + .0022 * sin(tw); pts.push(clearOut(B, H.pt(a, H.eAt(() => r, a, y), r), notHead, .006)) }
    wearTube(m, pts, .0032, 14, p => skinOne(3), {ns: 6, open: 1});
  }
  const kn = H.pt(.15, H.eAt(() => ropeR(.15), .15, yRope), ropeR(.15) + .008);
  const ball = []; for (let k = 0; k <= 6; k++) { const t = k / 6; ball.push(add(kn, [(t - .5) * .016, .002 * sin(t * PI), .003 * sin(t * PI)])) }
  wearTube(m, ball, t => .006 * sin(.2 + t * 2.7), 14, skinOne(3), {ns: 8});
  for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(add(kn, [s * .004 + s * .01 * t, -.006 - .05 * t, .006 + .012 * t - .015 * t * t])) } wearTube(m, pts, .003, 14, skinOne(2), {ns: 6}) }
  return wearUpload(m);
}

/* ---------- the gas mask ---------- */
/* A moulded rubber face piece: a rounded outline from the forehead to under the chin, widest at the
   eyes, that follows the face a few millimetres off it (spanning the eye sockets and the hollows under
   the nose and lip) and swells into a nose cup round the mouth; two round eyepieces in raised rims; a
   filter canister screwed on at the side of the cheek and a speaking diaphragm in front of the mouth; a
   four-strap harness lying flat over the hair (pressed under it, strapsOf) to a pad behind the head.
   Rigid on the head bone. */
const GM_AS = .98;
function buildGasMask(B, A) {
  const H = headSph(B), J = B.J, m = wearMesh(), dh = J.hea[1] - BODY.J0.hea[1], head = skinOne(4);
  const eyeY = B.land[2], noseY = B.land[1], chin = HUMLAND.chinY + dh, mouthY = HUMLAND.mouthY + dh;
  const eChin = H.eAt(H.raw, 0, chin), eNose = H.eAt(H.raw, 0, noseY);
  const S = H.field('gmface', (G, o) => o.hullCols(o.hullRows(o.spread(G, 3, 3)), -.7, .7, eChin - .15, eNose + .05));
  /* the nose cup: a broad swelling round the nose and mouth */
  const R = (a, e) => { const r = S(a, e), y = H.C[1] + sin(e) * r, u = a * .1; return r + .007 + .017 * exp(-((u / .045) ** 2 + ((y - mouthY - .006) / .032) ** 2)) };
  const eA = s => H.aOf(B.eyes[s]), lens = ['L', 'R'].map(s => ({a: eA(s), e: H.eAt(R, eA(s), eyeY + .003)}));
  const lr = .0205;
  const eyeHole = (a, e) => { let d = 9; for (const l of lens) { const rr = R(a, e); d = min(d, hypot((a - l.a) * rr * cos(e), (e - l.e) * rr) - lr) } return d };
  /* the outline: a superellipse, widest across the eyes and narrowing to the chin (metres) */
  const yTop = eyeY + .046, yBot = chin - .02, yMid = (yTop + yBot) / 2, hV = (yTop - yBot) / 2;
  const outline = (a, e) => {
    const y = H.C[1] + sin(e) * R(a, e), v = (y - yMid) / hV, wU = lerp(.098, .058, smooth(.25, -1, v)), u = a * .1 / wU;
    return (pow(pow(abs(u), 2.6) + pow(abs(v), 2.6), 1 / 2.6) - 1) * .05;
  };
  shellMesh(m, H, {R, shape: (a, e) => max(outline(a, e), -eyeHole(a, e)), e0: eChin - .5, e1: 1.1, GA: 128, GE: 72, th: .004, mat: 24, skin: () => head,
    hem: (a, e) => smooth(.006, 0, -outline(a, e)) * .9 + smooth(.005, 0, eyeHole(a, e)) * .6, hemOut: .0025, ao: () => .9});
  /* eyepieces: a thick rim ring and the glass set into it */
  for (const l of lens) {
    const c = H.pt(l.a, l.e, R(l.a, l.e)), n = norm(sub(c, H.C)), u = norm(cross([0, 1, 0], n)), v = cross(n, u), ring = [];
    for (let k = 0; k <= 32; k++) { const t = k / 32 * TAU; ring.push(madd(madd(madd(c, u, cos(t) * (lr + .002)), v, sin(t) * (lr + .002)), n, .004)) }
    wearTube(m, ring, .0042, 25, head, {ns: 8, open: 1, nr: () => n});
    const g0 = m.v(madd(c, n, .0035), 12, head, 1), gi = []; for (let k = 0; k <= 32; k++) { const t = k / 32 * TAU; gi.push(m.v(madd(madd(madd(c, u, cos(t) * (lr + .002)), v, sin(t) * (lr + .002)), n, .002), 12, head, 1)) }
    for (let k = 0; k < 32; k++) m.I.push(g0, gi[k + 1], gi[k]);
  }
  /* a cylinder along ax from c0: ribbed when mat 26 (the canister), capped when asked */
  const cyl = (c0, ax, len_, r0, r1, mat, nr = 24, cap) => {
    const u = norm(cross(abs(ax[1]) > .9 ? [1, 0, 0] : [0, 1, 0], ax)), v = cross(ax, u), G = [], rings = mat == 26 ? 8 : 3;
    for (let k = 0; k <= rings; k++) { const t = k / rings, rr = lerp(r0, r1, t) * (mat == 26 ? 1 + .045 * (k % 2) * (k > 1 && k < rings - 1 ? 1 : 0) : 1); for (let j = 0; j < nr; j++) { const a = j / nr * TAU; G.push(m.v(madd(madd(madd(c0, ax, len_ * t), u, cos(a) * rr), v, sin(a) * rr), mat, head, .8, [t * len_, a / TAU * .1, 1, 0])) } }
    for (let k = 0; k < rings; k++) for (let j = 0; j < nr; j++) { const j1 = (j + 1) % nr; m.quad(G[k * nr + j], G[k * nr + j1], G[(k + 1) * nr + j1], G[(k + 1) * nr + j]) }
    if (cap) { const cc = m.v(madd(c0, ax, len_ + .002), mat, head, .9, [len_, 0, 1, 0]); for (let j = 0; j < nr; j++) m.I.push(G[rings * nr + j], G[rings * nr + (j + 1) % nr], cc) }
  };
  /* the filter on the left cheek, angled forward and down; the speaking diaphragm in front of the mouth */
  const aF = .5, eF = H.eAt(R, aF, mouthY + .004), pF = H.pt(aF, eF, R(aF, eF)), axF = norm([sin(aF + .35), -.3, cos(aF + .35)]);
  cyl(madd(pF, axF, -.006), axF, .016, .017, .015, 24, 18);
  cyl(madd(pF, axF, .009), axF, .034, .033, .033, 26, 28, 1);
  const eM = H.eAt(R, 0, mouthY - .002), pM = H.pt(0, eM, R(0, eM)), axM = norm([0, -.25, 1]);
  cyl(madd(pM, axM, -.004), axM, .011, .019, .017, 25, 20, 1);
  /* the harness: temple and cheek straps flat over the (pressed) hair to a pad behind the head */
  /* (a strap spans the hollows behind the jaw and at the nape: below the skull it hangs straight down) */
  /* (on the head and neck alone: a ray from the middle of the head that passes under the skull would
     otherwise meet the top of the back and shoulders far out and low) */
  const HT = headSph(B, 1), hs = hairStyleOf(A), eEye = H.eAt(H.raw, PI, eyeY), eH = HT.eAt(HT.raw, PI, eyeY - .01);
  const Rh = HT.field('strap', (G, o) => o.hullRows(o.hang(o.hullRows(o.spread(G, 3, 3)), eH, a => smooth(.75, .35, cos(a)))));
  const RS = (a, e) => Rh(a, e) + .002 + min(HAIR_PAD[hs], STRAP_PAD) * hairCover(H, a, e, eEye);
  for (const [a0, yf, yb, w] of strapsOf(B, 3)) for (const s of [-1, 1])
    headStrap(m, H, RS, s * a0, s * PI * .985, t => { const a = s * lerp(a0, PI, t); return H.eAt(RS, a, lerp(yf, yb, smooth(0, 1, t))) }, w, .0022, 14, head);
  const pe = H.eAt(RS, PI, eyeY + .01);
  shellMesh(m, H, {R: (a, e) => RS(a, e) + .0025, shape: (a, e) => hypot(((a + TAU) % TAU - PI) * RS(a, e) * cos(e) * .8, (e - pe) * RS(a, e)) - .034, e0: pe - .45, e1: pe + .45, GA: 120, GE: 34, th: .003, mat: 14, skin: () => head});
  return wearUpload(m);
}

/* ---------- goggles ---------- */
/* Two oval lens cups on a soft rubber seal against the brow and cheekbones, a bridge over the nose and a
   wide elastic strap round the back of the head, over the hair. */
function buildGoggles(B, A) {
  const H = headSph(B), m = wearMesh(), head = skinOne(4), eyeY = B.land[2];
  const S = H.field('face', (G, o) => o.hullCols(o.hullRows(o.spread(G, 3, 3)), -1.3, 1.3, H.eAt(H.raw, 0, HUMLAND.chinY) - .35, 1.2));
  const cups = [];
  for (const s of ['L', 'R']) {
    const a0 = H.aOf(B.eyes[s]), sg = s == 'L' ? 1 : -1, e0 = H.eAt(S, a0, eyeY + .002);
    /* the seal follows the face round the eye socket; the cup's front is flat and stands out from it */
    const rim = [], front = [], N = 36;
    let nAvg = [0, 0, 0];
    for (let k = 0; k <= N; k++) {
      const t = k / N * TAU, cx = cos(t), cy = sin(t), a = a0 + (cx * .028 + sg * .004 * max(0, cx * sg)) / .085, y = eyeY + .002 + cy * .0185;
      const e = H.eAt(S, a, y), p = H.pt(a, e, S(a, e) + .002); rim.push(p); nAvg = add(nAvg, norm(sub(p, H.C)));
    }
    const n = norm(nAvg), c = H.pt(a0, e0, S(a0, e0) + .02), u = norm(cross([0, 1, 0], n)), v = cross(n, u);
    for (let k = 0; k <= N; k++) { const t = k / N * TAU; front.push(madd(madd(c, u, cos(t) * .029), v, sin(t) * .0195)) }
    /* the cup wall: rim to front, then the seal as a soft tube on the rim and a frame ring on the front */
    const G = []; for (let k = 0; k <= N; k++) for (let q = 0; q <= 3; q++) G.push(m.v(mix3(rim[k], front[k], q / 3), 24, head, .5 + .15 * q));
    for (let k = 0; k < N; k++) for (let q = 0; q < 3; q++) m.quad(G[k * 4 + q], G[(k + 1) * 4 + q], G[(k + 1) * 4 + q + 1], G[k * 4 + q + 1]);
    wearTube(m, rim, .0035, 24, head, {ns: 6, open: 1});
    wearTube(m, front, .0026, 25, head, {ns: 6, open: 1, nr: () => n});
    const g0 = m.v(madd(c, n, .001), 12, head, 1), gi = front.map(p => m.v(p, 12, head, 1));
    for (let k = 0; k < N; k++) m.I.push(g0, gi[k + 1], gi[k]);
    cups.push({c, n, u, sg, front});
  }
  /* the bridge */
  const br = []; for (let k = 0; k <= 8; k++) { const t = k / 8; br.push(add(mix3(cups[1].front[0], cups[0].front[N2(cups[0].front)], t), [0, .004 * sin(t * PI), -.004 * sin(t * PI)])) }
  wearTube(m, br, .003, 24, head, {ns: 6});
  /* the strap: from each cup's outer side round the back of the head over the hair */
  const hs = hairStyleOf(A), eEye = H.eAt(H.raw, PI, eyeY), Rh = H.field('smooth+', (G, o) => o.hullRows(o.spread(G, 3, 3)));
  const RS = (a, e) => Rh(a, e) + .002 + min(HAIR_PAD[hs], STRAP_PAD) * hairCover(H, a, e, eEye);
  for (const s of [-1, 1]) {
    const a0 = H.aOf(cups[s > 0 ? 0 : 1].c) + s * .32, eA0 = H.eAt(RS, a0, eyeY + .004), eB = H.eAt(RS, PI, eyeY + .02);
    headStrap(m, H, RS, a0, s * PI * 1.005, t => lerp(eA0, eB, smooth(0, 1, t)), .026, .0022, 14, head);
  }
  return wearUpload(m);
}
const N2 = a => floor((a.length - 1) / 2);

/* ---------- hats ---------- */
/* Each hat's rim height round the head (front, sides, back), as heights relative to the eyes. The hair
   reads it (hatRimY) so it is pressed flat under the hat and only falls free below the rim. */
const HAT_RIM = {
  1: [.048, .012, -.005],   // beanie: just above the brows, over the tops of the ears
  2: [.052, .03, .018],     // cap
  4: [.052, .04, .03],      // wide brim
  5: [.05, .02, .0],        // trapper (the flaps hang below)
  6: [.058, .042, .03],     // hard hat
  7: [.046, .028, .018],    // bucket hat
  8: [.052, .03, .018],     // cap, backwards
};
/* how low hair is pressed flat under a hat (the trapper's ear flaps and back flap reach lower) */
/* the trapper's curtain below the rim (m) at |azimuth| q: long rounded flaps over the ears, joined
   round the back by a shorter flap across the nape (one smooth edge, no corners) */
const trapDrop = q => (.05 + .045 * exp(-(((q - 1.62) / .5) ** 2))) * smooth(.92, 1.22, q);
function hatHairY(B, ht, p) {
  const y = hatRimY(B, ht, p); if (ht != 5) return y;
  /* (the same curtain as the flaps in buildHat, a little lower) */
  return y - (trapDrop(abs(headSph(B).aOf(p))) + .01) * smooth(.95, 1.15, abs(headSph(B).aOf(p)));
}
function hatRimY(B, ht, p) {
  const r = HAT_RIM[ht]; if (!r) return 9;
  const H = headSph(B), a = H.aOf(p), c = cos(a), f = max(0, c) ** 2, b = max(0, -c) ** 2;
  return B.land[2] + r[0] * f + r[2] * b + r[1] * (1 - f - b);
}
function buildHat(B, A, ht) {
  const H = headSph(B), m = wearMesh(), head = skinOne(4), eyeY = B.land[2], top = headProxy(B).top;
  const hs = hairStyleOf(A), fc = A.f | 0, rim = a => hatRimY(B, ht, H.pt(a, 0, .1));
  /* over the hair (pressed flat to within 6 mm under a hat), or over a sack or balaclava */
  const pad = fc == 4 ? .0095 : hs ? .0075 : .0015;
  /* (over a sack: on the bag itself, which stands well off the back and sides of the head, and over its creases) */
  const S0 = headSmooth(H), bag = fc == 9 ? sackBag(B) : null, S = bag ? (a, e) => max(S0(a, e) + .02, bag(a, e) + .009) - pad : S0;
  const yOf = (R, a, e) => H.C[1] + sin(e) * R(a, e);
  const rimHem = (R, a, e, w) => smooth(w, 0, yOf(R, a, e) - rim(a));
  const below = (R, a, e) => (rim(a) - yOf(R, a, e)) * 3;   // < 0 above the rim: the crown
  /* a crown with straight (slightly tapered) sides up to a top at yTop(x): never inside the head */
  const boxed = (yTop, taper, base) => {
    const hc = new Float32Array(48);
    for (let i = 0; i < 48; i++) { const a = -PI + (i + .5) / 48 * TAU; let h = 0; for (let e = H.eAt(S, a, rim(a)); e < 1.25; e += .04) h = max(h, (S(a, e) + base) * cos(e)); hc[i] = h }
    const hAt = a => { const u = (a + PI) / TAU * 48 - .5, i = floor(u), f = u - i; return lerp(hc[(i + 48) % 48], hc[(i + 49) % 48], f) };
    return (a, e) => {
      const h = hAt(a), ys = H.C[1] + tan(e) * h, side = h * (1 - taper * smooth(rim(a), yTop(0), ys)) / cos(e);
      let r = side;
      /* (a soft edge where the sides turn into the top: a smooth minimum over about 1.5 cm) */
      if (e > .05) { const r0 = (yTop(0) - H.C[1]) / sin(e), x = r0 * cos(e) * sin(a), rt = (yTop(x) - H.C[1]) / sin(e), k = .018, hh = clamp(.5 + .5 * (rt - r) / k, 0, 1); r = lerp(rt, r, hh) - k * hh * (1 - hh) }
      return max(S(a, e) + base, r);
    };
  };
  if (ht == 1) {
    /* beanie: rib knit snug over the skull with a little slouch at the back, a double cuff turned up */
    const R = (a, e) => S(a, e) + pad + .005 + .008 * smooth(.2, -.8, cos(a)) * smooth(.2, 1.2, e) - .002 * smooth(1.2, 1.55, e);
    shellMesh(m, H, {R, shape: (a, e) => below(R, a, e), e0: -.5, GE: 64, th: .005, mat: 22, skin: () => head,
      uv: (a, e, r) => [e * .17, knitV(a)], hem: (a, e) => rimHem(R, a, e, .004), hemOut: .002});
    const Rc = (a, e) => R(a, e) + .005;
    shellMesh(m, H, {R: Rc, shape: (a, e) => max(below(Rc, a, e), yOf(Rc, a, e) - rim(a) - .043), e0: -.5, e1: 1.3, GE: 50, th: .004, mat: 22, skin: () => head,
      uv: (a, e, r) => [e * .17 + .3, knitV(a)], hem: (a, e) => smooth(.008, 0, abs(yOf(Rc, a, e) - rim(a) - .043)) + smooth(.004, 0, yOf(Rc, a, e) - rim(a)) * .7, hemOut: .003});
  } else if (ht == 2 || ht == 8) {
    /* a six-panel cap: a structured front, the crown following the head, the strap gap at the back,
       a curved bill and a button on top */
    const turn = ht == 8 ? PI : 0, ar = a => ((a - turn + 3 * PI) % TAU) - PI;
    const R = (a, e) => { const q = ar(a); return S(a, e) + pad + .004 + .012 * smooth(.9, .2, abs(q)) * smooth(-.1, .7, e) * smooth(1.5, 1.0, e) };
    /* (> 0 inside the gap over the strap at the back) */
    const gap = (a, e) => min((.22 - abs(abs(ar(a)) - PI)) * .09, (rim(a) + .03 - yOf(R, a, e)) * 3);
    shellMesh(m, H, {R, shape: (a, e) => max(below(R, a, e), gap(a, e)), e0: -.4, GE: 64, th: .003, mat: 5, skin: () => head,
      uv: (a, e) => [a, e], hem: (a, e) => rimHem(R, a, e, .004) * .5});
    /* the bill */
    const bill = [], NA_ = 24, NT = 10, aw = .95;
    for (let i = 0; i <= NA_; i++) for (let k = 0; k <= NT; k++) {
      const q = (i / NA_ * 2 - 1) * aw, a = q + turn, t = k / NT, y0 = rim(a), e = H.eAt(R, a, y0), p0 = H.pt(a, e, R(a, e) - .001);
      const L = .072 * sqrt(max(0, 1 - (q / aw) ** 2)) + .004, d = norm(mix3([sin(a), 0, cos(a)], [sin(turn), 0, cos(turn)], .35));
      const p = add(madd(p0, d, L * t), [0, -.012 * t * t - .01 * (q / aw) ** 2 * t, 0]);
      bill.push({p, n: [0, 1, 0], ao: .9});
    }
    wearSlab(m, bill, NA_ + 1, NT + 1, .004, 5, () => head);
    const bt = H.pt(0, PI / 2, R(0, PI / 2) + .002); wearTube(m, [add(bt, [0, -.002, 0]), add(bt, [0, .003, 0])], t => .0065 * (1 - .4 * t), 5, head, {ns: 10});
  } else if (ht == 4) {
    /* a wide-brimmed felt hat: a tall pinched crown, a band, a brim curling up a little at the sides */
    /* (the crease runs front to back down the middle of the top) */
    /* (a fedora's crown: only a few centimetres above the head, tapering, with the crease down the top
       and the two pinches either side of the front) */
    const R0 = boxed(x => top + .03 - .009 * exp(-((x / .04) ** 2)), .32, pad + .007);
    const R = (a, e) => { const r = R0(a, e), y = H.C[1] + sin(e) * r; return max(S(a, e) + pad + .006, r - .012 * exp(-(((abs(a) - .42) / .2) ** 2)) * smooth(rim(a) + .03, rim(a) + .07, y)) };
    shellMesh(m, H, {R, shape: (a, e) => below(R, a, e), e0: -.3, GE: 64, th: .003, mat: 5, skin: () => head, uv: (a, e) => [a, yOf(R, a, e) - rim(a)]});
    const brim = [], NA_ = 72, NT = 10;
    for (let k = 0; k <= NT; k++) for (let i = 0; i <= NA_; i++) {
      const a = -PI + i / NA_ * TAU, t = k / NT, e = H.eAt(R, a, rim(a)), p0 = H.pt(a, e, R(a, e) - .002);
      const d = [sin(a), 0, cos(a)], w = .068 - .01 * sin(a) ** 2, up = .018 * t * t * sin(a) ** 2 - .016 * t * t * max(0, cos(a)) ** 2 - .006 * t * max(0, -cos(a)) ** 2;
      brim.push({p: add(madd(p0, d, w * t), [0, up, 0]), n: [0, 1, 0], ao: .9, uv: [a, -.01 - t, 0, 0]});
    }
    wearSlab(m, brim, NT + 1, NA_ + 1, .004, 5, () => head);
  } else if (ht == 5) {
    /* a trapper hat: a padded crown, fur-lined ear flaps hanging over the ears, the front flap turned up */
    const R = (a, e) => S(a, e) + pad + .011 + .006 * smooth(.3, 1.2, e);
    shellMesh(m, H, {R, shape: (a, e) => below(R, a, e), e0: -.4, GE: 64, th: .006, mat: 5, skin: () => head, uv: (a, e) => [a, e]});
    /* ear flaps and the back flap: fur-trimmed, hanging from the rim */
    const Rf = (a, e) => S(a, e) + pad + .012;
    /* one curtain round the back: long rounded flaps over the ears, a shorter one across the nape; thick
       (quilted shell outside, fur inside, the fur rolled over the edge) and standing off over the hair */
    const flap = (a, e) => { const y = yOf(Rf, a, e), q = abs(a), lo = rim(a) - trapDrop(q); return max(y - rim(a) - .004, (lo - y) * 1.2, (.95 - q) * .06) };
    const fl = H.field('flap', (G, o) => o.hang(o.hullRows(o.spread(G, 3, 3)), .1, a => smooth(.9, 1.4, abs(a)), .011));
    const R2 = (a, e) => max(Rf(a, e), fl(a, e) + pad + .014);
    shellMesh(m, H, {R: R2, shape: (a, e) => max(flap(a, e), (B.land[0] + .045) - yOf(R2, a, e)), e0: -1.2, e1: .6, GE: 56, th: .014, mat: 5, backMat: 27, skin: (p) => wearSkin(B, p, i => BODY.headW[i] > .5, 4),
      uv: (a, e) => [a, e], hem: (a, e) => smooth(.02, 0, -flap(a, e)), hemOut: .013, hemIn: .005});
    /* the front flap, turned up: fur facing out */
    const Rt = (a, e) => R(a, e) + .008;
    shellMesh(m, H, {R: Rt, shape: (a, e) => max(abs(a) - .95, rim(a) - yOf(Rt, a, e), yOf(Rt, a, e) - rim(a) - .052 - .006 * cos(a * 3)), e0: -.3, e1: 1.2, GE: 40, th: .012, mat: 27, skin: () => head, hem: (a, e) => smooth(.012, 0, rim(a) + .052 - yOf(Rt, a, e)), hemOut: .007});
  } else if (ht == 6) {
    /* a hard hat: a moulded shell on its suspension (standing off the head), a raised ridge front to back,
       a short peak in front and a rain lip round the sides and back */
    const R = (a, e) => S(a, e) + pad * .5 + .02 + .006 * smooth(.5, 1.3, e) + .005 * exp(-((sin(a) * cos(e) * 9) ** 2)) * smooth(.3, .9, e);
    shellMesh(m, H, {R, shape: (a, e) => below(R, a, e), e0: -.3, GE: 64, th: .004, mat: 15, skin: () => head});
    const lip = [], NA_ = 72, NT = 5;
    for (let k = 0; k <= NT; k++) for (let i = 0; i <= NA_; i++) {
      const a = -PI + i / NA_ * TAU, t = k / NT, e = H.eAt(R, a, rim(a)), p0 = H.pt(a, e, R(a, e) - .002);
      const w = .014 + .032 * smooth(.6, 1, cos(a)), d = [sin(a), 0, cos(a)];
      lip.push({p: add(madd(p0, d, w * t), [0, -.006 * t * (1 - smooth(.6, 1, cos(a))) - .004 * t * t, 0]), n: [0, 1, 0], ao: .9});
    }
    wearSlab(m, lip, NT + 1, NA_ + 1, .004, 15, () => head);
  } else if (ht == 7) {
    /* a cotton bucket hat: a soft crown with a flat top, a brim sloping down all round, rows of stitching */
    /* (soft cotton: the crown sits low and rounded on the head, tapering a little to a flat top) */
    const R = boxed(() => top + .014, .2, pad + .007);
    shellMesh(m, H, {R, shape: (a, e) => below(R, a, e), e0: -.3, GE: 60, th: .003, mat: 5, skin: () => head, uv: (a, e) => [a, yOf(R, a, e) - rim(a)]});
    const brim = [], NA_ = 72, NT = 8;
    for (let k = 0; k <= NT; k++) for (let i = 0; i <= NA_; i++) {
      const a = -PI + i / NA_ * TAU, t = k / NT, e = H.eAt(R, a, rim(a)), p0 = H.pt(a, e, R(a, e) - .002), d = [sin(a), 0, cos(a)];
      brim.push({p: add(madd(p0, d, .05 * t), [0, -.026 * t - .006 * t * t - .004 * sin(a * 4 + 1) * t * t, 0]), n: norm([sin(a) * .5, 1, cos(a) * .5]), ao: .85, uv: [a, -.01 - t * .05, 0, 0]});
    }
    wearSlab(m, brim, NT + 1, NA_ + 1, .003, 5, () => head);
  }
  return wearUpload(m);
}
