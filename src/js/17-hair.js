/* ===== Hair and facial hair as cards =====
   Every style is grown on the person's own (shaped) head: roots are scattered over the scalp field,
   each root grows a strand (a few segments) that follows the style's flow, lifts off the scalp for
   volume, falls under gravity and is kept outside the head, neck and shoulders. Each strand becomes a
   card: a ribbon textured with strands from HAIRT (18-hair-strands.js), alpha-tested (or alpha-to-coverage
   with multisampling), lit with two anisotropic highlights. Tips trail behind the head's motion.
   Beards, goatees and moustaches are grown the same way from the beard and moustache fields.
   Card vertex: 0 position f32x3 | 12 card normal i8x3 + AO | 16 mat | 20 weights | 24 bones
                | 28 u, v*255, atlas column, sway*255 (loc 5) | 32 strand tangent i8x3 + random (loc 9) */
const HAIRV = 36;
/* styles: len (m), segments, card width, lift off the scalp, volume (root offset), atlas column, cards */
const HAIRS = {
  2: {len: .042, seg: 4, w: .0078, lift: .16, vol: .006, col: 0, n: 2300, flow: 'crown', off: .013},          // short
  3: {len: .34, seg: 11, w: .015, lift: .15, vol: .007, col: 1, n: 1150, flow: 'part', fall: 1, off: .02},  // long
  4: {len: .0, seg: 6, w: .013, lift: .05, vol: .004, col: 0, n: 760, flow: 'tie', tail: .26, off: .007},   // ponytail
  5: {len: .058, seg: 5, w: .008, lift: .45, vol: .009, col: 1, n: 1700, flow: 'messy', off: .026},            // messy
  6: {len: .0, seg: 7, w: .012, lift: .1, vol: .006, col: 1, n: 1000, flow: 'bun', off: .011},              // bun
  7: {len: .085, seg: 6, w: .012, lift: .5, vol: .016, col: 2, n: 1050, flow: 'crown', off: .03},          // curly
  8: {len: .2, seg: 9, w: .015, lift: .25, vol: .007, col: 0, n: 880, flow: 'part', fall: 1, bangs: 1, off: .018}, // bob
  9: {len: .12, seg: 7, w: .009, lift: .14, vol: .006, col: 1, n: 1800, flow: 'back', off: .014},              // swept back
};
const hairStyleHasCards = s => !!HAIRS[s];
const HAT_COVERS = {1: 1, 2: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1};
/* what lies on the hair: a hat's number, 9 a helmet (39k), 0 nothing. And whether a pair of goggles is strapped round it
   (a helmet carries them itself): both come with the look from 39e apOn */
const hairHat = A => A.helm ? 9 : HAT_COVERS[A.hat | 0] ? A.hat | 0 : 0, hairGog = A => A.gog && !A.helm ? 1 : 0;

function rng32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 };

/* the head, neck and shoulders as the strands see them: surface points with normals on a grid */
function headProxy(B) {
  if (B.hp) return B.hp;
  const {nv, headW, armW, mat} = headFacts(), C = .025, grid = new Map(), J = B.J, N = B.N, P = B.P;
  /* the bare head for roots; the dressed body (B.D) for collisions below it */
  const key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512), low = J.che[1] - .3;
  for (let i = 0; i < nv; i++) {
    if (mat[i] > 1 || armW[i] > .5) continue;
    const head = headW[i] > .25, y = head ? P[i * 3 + 1] : B.D[i * 3 + 1];
    if (!head && y < low) continue;
    const k = key(floor((head ? P : B.D)[i * 3] / C), floor(y / C), floor((head ? P : B.D)[i * 3 + 2] / C));
    let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(head ? i : -1 - i);
  }
  const at = j => j >= 0 ? [P, j] : [B.D, -1 - j];
  /* how far p is outside the surface (m), and the way out */
  const sdf = p => {
    const cx = floor(p[0] / C), cy = floor(p[1] / C), cz = floor(p[2] / C); let bd = 9, bi = 0, bQ = null;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const g = grid.get(key(cx + a, cy + b, cz + c)); if (!g) continue;
      for (const j0 of g) { const [Q, j] = at(j0); const d = (Q[j * 3] - p[0]) ** 2 + (Q[j * 3 + 1] - p[1]) ** 2 + (Q[j * 3 + 2] - p[2]) ** 2; if (d < bd) { bd = d; bi = j; bQ = Q } }
    }
    if (!bQ) return [1, [0, 1, 0]];
    const n = [N[bi * 3], N[bi * 3 + 1], N[bi * 3 + 2]];
    return [(p[0] - bQ[bi * 3]) * n[0] + (p[1] - bQ[bi * 3 + 1]) * n[1] + (p[2] - bQ[bi * 3 + 2]) * n[2], n];
  };
  const pushOut = (p, off) => {
    for (let it = 0; it < 2; it++) {
      const [d, n] = sdf(p); if (d < off) { const k = off - d; p[0] += n[0] * k; p[1] += n[1] * k; p[2] += n[2] * k }
    }
  };
  /* the head's size and middle, from the scalp */
  let top = -9, back = 9, front = -9;
  for (let i = 0; i < nv; i++) if (headW[i] > .25 && mat[i] == 0) { const y = P[i * 3 + 1]; if (y > top) top = y; if (y > J.hea[1] + .1) { back = min(back, P[i * 3 + 2]); front = max(front, P[i * 3 + 2]) } }
  return B.hp = {P, N, sdf, pushOut, top, back, front};
}

/* where roots go: random points over triangles inside a field (fieldAt: vertex -> metres, + inside) */
function* scatter(B, fieldAt, n, rnd, minF = -.001) {
  const {tri, mat} = headFacts(), P = headProxy(B).P, N = B.N, list = [], area = [];
  let tot = 0;
  for (let t = 0; t < tri.length; t += 3) {
    if (t % 6000 == 0) yield;
    const a = tri[t], b = tri[t + 1], c = tri[t + 2];
    if (mat[a] != 0) continue;
    const fa = fieldAt(a), fb_ = fieldAt(b), fc = fieldAt(c); if (max(fa, fb_, fc) < minF) continue;
    const u = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], v = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]];
    const ar = len(cross(u, v)) * .5; tot += ar; list.push(t); area.push(tot);
  }
  const out = [];
  for (let i = 0; i < n * 3 && out.length < n; i++) {
    if ((i & 127) == 0) yield;
    const r = rnd() * tot; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < r) lo = m + 1; else hi = m }
    const t = list[lo], a = tri[t], b = tri[t + 1], c = tri[t + 2];
    let s1 = rnd(), s2 = rnd(); if (s1 + s2 > 1) { s1 = 1 - s1; s2 = 1 - s2 } const s0 = 1 - s1 - s2;
    const f = fieldAt(a) * s0 + fieldAt(b) * s1 + fieldAt(c) * s2; if (f < minF) continue;
    const p = [0, 1, 2].map(k => P[a * 3 + k] * s0 + P[b * 3 + k] * s1 + P[c * 3 + k] * s2);
    const nn = norm([0, 1, 2].map(k => N[a * 3 + k] * s0 + N[b * 3 + k] * s1 + N[c * 3 + k] * s2));
    out.push({p, n: nn, f});
  }
  return out;
}

/* what a look grows: {hs hair style (-1 none: covered), bd beard, key}. Hats press hair flat; hoods, sacks, balaclavas
   and a hunting suit's hood hide it, masks hide beards */
function hairLook(A) {
  const ht = A.hat | 0, fc = A.f | 0, covered = ht == 3 || fc == 4 || fc == 9 || ghHood(A), masked = fc == 2 || fc == 3 || fc == 4 || fc == 9;
  const hs = covered ? -1 : A.hair | 0, bd = masked ? 0 : A.beard | 0, brows = covered && fc != 0 && ht != 3 || fc == 2 || fc == 3 || fc == 9 ? 0 : 1;
  return {hs, bd, brows, key: [hs, hairHat(A), hairGog(A), bd, fc == 1 || fc == 8 ? 1 : 0, brows, fc == 2 || fc == 3 || fc == 7 ? fc : 0, shapeKey(A)].join()};
}
/* the hair of a look, or null while it is being built (a few milliseconds a frame: hairPump, from kitPump). Kept by
   look and shape, so several people share one. {cards, fur: short hair's own skin, land, eyes} */
const HAIRC_ = {done: new Map(), jobs: new Map(), last: new Map()};
function hairFor(A) {
  const L = hairLook(A); let h = HAIRC_.done.get(L.key);
  if (h) { h.used = KITQ.fr; return h }
  let j = HAIRC_.jobs.get(L.key); if (!j) HAIRC_.jobs.set(L.key, j = {L, g: hairGen({...A, _f: A._f}, L), soft: shapeSoft(L.key)});
  j.used = KITQ.fr;
  if (KITQ.now || window.__T && !window.__KITLAZY) { hairPump(Infinity); return HAIRC_.done.get(L.key) || null }
  return null;
}
/* the same hair on the same head, whatever the build: while the build is being changed, the hair made for it a moment
   ago stays on until the new one is ready (it used to turn into painted hair at every step of the slider) */
const hairNow = A => { const h = hairFor(A); if (h) return h; const o = HAIRC_.done.get(HAIRC_.last.get(shapeSoft(hairLook(A).key))); if (o) o.used = KITQ.fr; return o || null };
function* hairGen(A, L) {
  const B = headShape(A); yield;
  const fur = L.fur = furSkin(B); yield;
  const cards = yield* buildHair(A, B, L.hs, L.bd, L.key);
  /* where this face's lips are: the beard grows right up to them */
  let dx = 0, dy = 0, nx = 0, ny = 0; const V = HUM.cpu.vtx, f = new Float32Array(V.buffer, V.byteOffset, HUM.nv * HUMV / 4), W = HUMV / 4;
  for (let i = 0; i < HUM.nv; i++) {
    if (V[i * HUMV + 36] < 200 || V[i * HUMV + 16]) continue;
    const x = f[i * W]; dy += B.P[i * 3 + 1] - f[i * W + 1]; ny++; if (abs(x) > .015) { dx += abs(B.P[i * 3]) - abs(x); nx++ }
  }
  return {cards, fur, mth: [HUMLAND.mouthY + dy / max(1, ny), .0262 + dx / max(1, nx)], land: B.land, eyeX: abs(B.eyes.L[0]), used: KITQ.fr};
}
function hairPump(ms) {
  if (!HUM || !HAIRC_.jobs.size) return;
  const t0 = performance.now();
  /* what is asked for now goes first; what nobody has asked for in a while (a look that was only passed through) is dropped */
  const Q_ = [...HAIRC_.jobs].sort((a, b) => b[1].used - a[1].used);
  for (const [k, j] of Q_) {
    if (KITQ.fr - j.used > 60) { HAIRC_.jobs.delete(k); if (j.L.fur) furFree(j.L.fur); continue }
    const g = j.g; let r; do r = g.next(); while (!r.done && performance.now() - t0 < ms);
    if (r.done) {
      HAIRC_.jobs.delete(k); HAIRC_.done.set(k, r.value); HAIRC_.last.set(j.soft, k); if (HAIRC_.last.size > 64) HAIRC_.last.delete(HAIRC_.last.keys().next().value);
      if (HAIRC_.done.size > 32) { let f = null, u = Infinity; for (const [q, o] of HAIRC_.done) if (q != k && o.used < u) { u = o.used; f = q } hairFree(HAIRC_.done.get(f)); HAIRC_.done.delete(f) }
    }
    if (performance.now() - t0 >= ms) return;
  }
}
const furFree = f => { gl.deleteVertexArray(f.va); gl.deleteBuffer(f.vb); gl.deleteBuffer(f.ib) }, hairFree = h => { h.cards.free(); furFree(h.fur) };
function hairReset() { for (const h of HAIRC_.done.values()) hairFree(h); for (const j of HAIRC_.jobs.values()) if (j.L.fur) furFree(j.L.fur); HAIRC_.done.clear(); HAIRC_.jobs.clear(); HAIRC_.last.clear() }
/* the skin short hair grows on, in this look's shape. Vertex: 0 position | 12 normal + AO | 16 mat | 20 weights |
   24 bones | 28 lips, moustache (loc 5) | 32 scalp, beard, brow fields (loc 9) */
function furSkin(B) {
  const H = headFacts(), V = H.furV, n = V.length, src = HUM.cpu.vtx, buf = new ArrayBuffer(n * HAIRV), f = new Float32Array(buf), u8 = new Uint8Array(buf);
  for (let v = 0; v < n; v++) {
    const i = V[v], o = v * HAIRV, s = i * HUMV; for (let k = 0; k < 3; k++) f[o / 4 + k] = B.P[i * 3 + k];
    u8.set(src.subarray(s + 12, s + 16), o + 12); u8.set(src.subarray(s + 20, s + 28), o + 20);
    u8[o + 28] = src[s + 36]; u8[o + 29] = src[s + 38]; u8.set(src.subarray(s + 31, s + 34), o + 32);
  }
  return {...cardVAO(buf, H.furI), n: H.furI.length};
}
/* the card layout's vertex array */
function cardVAO(buf, idx) {
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, HAIRV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, HAIRV, 24);
  at(5, 4, gl.UNSIGNED_BYTE, true, 28); at(9, 4, gl.BYTE, true, 32);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null); return {va, vb, ib};
}
/* the lower edge of a hat round the head (14-kit kitPrims: each hat shape's wr, wrapHas), where the hair comes out */
const HAT_WR = {1: 1.722, 2: 1.735, 4: 1.75, 5: 1.732, 6: 1.742, 7: 1.738, 8: 1.735};
function hatHairY(B, ht, p) {
  if (ht == 9) return B.J.hea[1] + HELM.at[1] + helmRim(atan2(p[0], p[2] - B.J.hea[2] - HELM.at[2])) - .003;
  const w = HAT_WR[ht]; if (!w) return 9;
  const a = abs(atan2(p[0], p[2] - B.land[3])), y = kitMap([0, w - .014 * smooth(.5, 1.4, a), 0])[1], e = HUMLAND.eyeY;
  return (y > e ? e + (y - e) * .9 : y) - (ht == 5 ? .075 * smooth(1.05, 1.3, a) * smooth(2.3, 2, a) + .06 * smooth(2.3, 2.6, a) : 0);   // (a trapper hat's flaps cover the ears and the nape)
}
/* a mask's or goggles' straps round the back of the head: [from this angle, height in front, height behind, width] */
const strapsOf = (B, fc) => fc == 2 || fc == 3 || fc == 7 ? [[.8, B.land[2] + .008, B.land[2] + .008, .03]] : [];

function* buildHair(A, B, hs, bd, key) {
  const rnd = rng32(hashStr(key)), S = HAIRS[hs], J = B.J, H = headProxy(B), HF = headFacts(), few = Q === QUAL.low ? .55 : 1; let lap = 0;   // few: fewer, wider cards on low quality
  yield;
  const hat_ = hairHat(A), hatOn = !!hat_, bandana = (A.f | 0) == 1 || (A.f | 0) == 8;
  const strands = [];   // {pts:[], n (card normal at root), w, col, ao, len}
  const hl = 1;
  const crown = [0, H.top - .012, J.hea[2] - .045];
  /* the hat's rim round the head (16x-headwear.js): under it hair is pressed flat */
  const rimY = p => hatOn ? hatHairY(B, hat_, p) : 9;
  /* the bands of a mask's or goggles' straps: hair under them lies flat */
  const straps = strapsOf(B, A.f | 0), zc = B.land[3] - .015;
  /* (and under the gas mask harness's pad at the back of the head, which would otherwise be shredded by hair through it) */
  const padY = B.land[2] + .01, gasPad = (A.f | 0) == 3;
  const underStrap = p => { const a = abs(atan2(p[0], p[2] - zc)); for (const [a0, yf, yb, w] of straps) if (a > a0 - .05 && abs(p[1] - lerp(yf, yb, smooth(a0, PI, a))) < w * .5 + .008) return 1; return gasPad && a > PI - .5 && abs(p[1] - padY) < .05 ? 1 : 0 };
  /* goggles (39g): the band round the head and the one over the crown, and the pair itself turned up on the forehead. The
     hair under them is pressed down: flat at the temples and in front, where the band lies on the skin, a little deeper behind */
  const gogH = hairGog(A) && !hatOn ? max(.003, hairOf(A)[0]) : 0, gogY = HUMLAND.eyeY + GOG_HINGE[1] - .01, gogD = p => lerp(.0012, gogH * .6, smooth(1.1, 1.7, abs(atan2(p[0], p[2] - J.hea[2] + .045))));
  const underGog = p => { const y = p[1] - gogY, a = atan2(p[0], p[2] - J.hea[2] + .045); return abs(y + .015 * (1 - cos(a))) < .03 || y > 0 && abs(p[0]) < .019 || y > -.02 && abs(p[0]) < .066 && abs(a) < 1.1 };
  const grav = [0, -1, 0];
  const eL = B.eyes.L, dh = 0;
  const faceZ = eL[2] - .035, faceW = abs(eL[0]) + .04, browY = eL[1] + .035, chinY = HUMLAND.chinY + dh;
  /* grows one strand from a root: dir0 is the starting direction along the scalp */
  const grow = (root, n, dir0, L, seg, lift, vol, o = {}) => {
    const pts = []; let p = madd(root, n, vol), d = norm(madd(dir0, n, lift));
    pts.push([...p]);
    const sl = L / seg;
    for (let k = 1; k <= seg; k++) {
      const t = k / seg;
      /* the strand bends from its flow toward gravity as it leaves the head */
      const g = o.fall ? smooth(.0, .5, t) * .85 : .25 * t;
      let want = norm(add(mul(d, 1 - g), mul(grav, g)));
      if (o.to) want = norm(mix3(want, sub(o.to, p), smooth(.1, .9, t) * .9));
      if (o.curl) want = norm(add(want, mul([sin(k * 1.9 + o.ph), cos(k * 2.3 + o.ph), sin(k * 1.4 + o.ph * 2)], o.curl)));
      if (o.jit) want = norm(add(want, [(rnd() - .5) * o.jit, (rnd() - .5) * o.jit * .5, (rnd() - .5) * o.jit]));
      d = norm(mix3(d, want, .55));
      p = madd(p, d, sl);
      if (o.fwd) for (let it = 0; it < 3; it++) { const [dd, nn] = H.sdf(p), off = vol * .9 + .0015; if (dd < off) p[2] = min(p[2] + (off - dd) / max(.35, nn[2]), max(p[2], o.zmax ?? 9)) }   // (a beard drapes forward over the neck, never parted round it)
      else H.pushOut(p, vol * (o.fall ? .9 : .7) + .0015);
      /* hair never falls across the face: it parts round it like a curtain (a beard grows there: it was the beard's bow tie) */
      if (!o.fwd && p[2] > faceZ && p[1] < browY && p[1] > chinY - .06 && abs(p[0]) < faceW) p[0] = (p[0] < 0 ? -1 : 1) * lerp(abs(p[0]), faceW, .7);
      /* hair lies on the head: above the ears nothing stands further off the scalp than the style allows */
      if (o.maxOff && (p[1] > J.hea[1] + .07 || !o.fall)) { const [dd, nn] = H.sdf(p); const mo = o.maxOff * (.6 + .4 * t); if (dd > mo && dd < .5) p = madd(p, nn, mo - dd) }
      /* under a hat the hair is pressed flat to the scalp down to the hat's rim, so it never shows through */
      if (hatOn && p[1] > rimY(p) - .006) { const [dd, nn] = H.sdf(p); if (dd > .0025 && dd < .5) p = madd(p, nn, .0025 - dd) }
      if (gogH && underGog(p)) { const [dd, nn] = H.sdf(p), m = gogD(p); if (dd > m && dd < .5) p = madd(p, nn, m - dd) }
      if (straps.length && underStrap(p)) { const [dd, nn] = H.sdf(p); if (dd > .003 && dd < .5) p = madd(p, nn, .003 - dd) }
      pts.push([...p]);
      d = norm(sub(pts[k], pts[k - 1]));
    }
    return pts;
  };
  if (S) {
    /* (nothing grows from inside the throat: the scalp field reaches a few hidden mouth and neck faces) */
    const roots = (yield* scatter(B, i => HF.scalp[i], round(S.n * few), rnd, -.0015))
      .filter(({p}) => !(p[1] < J.hea[1] - .03 || p[1] < J.hea[1] + .03 && hypot(p[0], p[2] - J.nec[2]) < .04));
    const tie = [0, J.hea[1] + .135, H.back + .012], bun = [0, H.top - .052, H.back - .012];   // (up on the back of the crown, sitting on the head, not sunk into it)
    /* under a hat, a helmet or the straps of goggles it is tied low instead: it stood out through the top of them */
    if (S.flow == 'bun' && (hatOn || gogH)) {
      bun[1] = min(bun[1], (hatOn ? rimY([0, 0, -.3]) : gogY - .05) - .036); bun[2] = H.back - .06;
      /* (in to the head from behind it; where nothing is near, sdf says 1: a step of that size went right through the head
         and on for 27 m, and locks drawn to it were long lines out in front of the face, owner message 375) */
      for (let i = 0; i < 60; i++) { const dd = H.sdf(bun)[0]; if (dd < .021 || bun[2] > J.nec[2] - .02) break; bun[2] += dd > .5 ? .01 : max(.002, (dd - .02) * .7) }
    }
    for (const R of roots) {
      if ((++lap & (S.fall ? 3 : 15)) == 0) yield;   // (long hair costs four times as much a strand)
      const {p, n} = R;
      const under = hatOn && p[1] > rimY(p) - .004;
      if (under && !S.fall && !S.tail && (hs != 6 || p[2] > J.hea[2])) continue;   // (a bun is combed back from under the rim; in front its hair came through the hat)
      const edge = smooth(-.002, .012, R.f);          // thinner and shorter right at the hairline
      const side = smooth(.02, .07, abs(p[0])), low = smooth(J.hea[1] + .16, J.hea[1] + .07, p[1]);
      let dir, L = S.len * hl * (.8 + .4 * rnd()), lift = S.lift * (under ? .1 : 1), o = {underHat: under, fall: S.fall, ph: rnd() * 6.28, maxOff: S.off};
      /* the flow along the scalp */
      const tang = v => { const t = sub(v, mul(n, dot(v, n))); return len(t) > 1e-4 ? norm(t) : [0, -1, 0] };
      /* from the crown's whorl outwards; it winds round there, and its very middle is combed forward, so no bare spot is left */
      if (S.flow == 'crown' || S.flow == 'messy') { const q = sub(p, crown), l = len(q), wh = smooth(.060, .015, l), h = norm(q), in_ = smooth(.016, .006, l); dir = tang(add(add(mul(h, 1 - .75 * wh), mul(cross(n, h), wh * (1 - in_))), mul([.45, .1, .9], in_))) }
      else if (S.flow == 'back') dir = tang(add([0, .35, -1], mul(sub(p, crown), 1.5)));
      else if (S.flow == 'part') {
        /* combed out to the sides from the parting on top; behind the crown it all falls down the back */
        const px = .025, top = smooth(J.hea[2] - .03, J.hea[2] + .03, p[2]);
        dir = tang(add(mul([p[0] > px ? 1 : -1, -.35, -.2 + (p[2] > J.hea[2] + .07 ? .3 : 0)], top), mul([p[0] * 3, -1, -.35], 1 - top)));
        /* right at the parting the hair lies flat, so only a fine line of scalp shows; hair rooted beside the
           parting starts at its edge (it lies over the roots between) */
        lift *= .25 + .75 * smooth(.002, .018, abs(p[0] - px));
        if (top > .5 && abs(p[0] - px) < .014) { R.p = p.slice(); R.p[0] = px + (p[0] > px ? .0008 : -.0008) }
      }
      else dir = tang(sub(S.flow == 'tie' ? tie : bun, p));
      if (S.flow == 'messy') { dir = norm(add(dir, [(rnd() - .5) * 1.2, (rnd() - .6) * .8, (rnd() - .5) * 1.2])); o.jit = .45 }
      /* the front is short and swept to one side: no straight fringe */
      if (hs == 2 || hs == 5) { const fr = smooth(J.hea[2] + .045, J.hea[2] + .085, p[2]); if (fr > 0) { dir = tang(add(mul(dir, 1 - .75 * fr), mul([.95, .35, .25], fr))); L *= 1 - .3 * fr } }
      /* right at the crown's whorl the hair has no flow to follow: it lies flat instead of standing up in a tuft */
      if (S.flow == 'crown' || S.flow == 'messy') { const wh = smooth(.012, .05, dist(p, crown)); lift *= .25 + .75 * wh; if (S.flow == 'crown') L *= 1.25 - .25 * wh }
      if (hs == 2 || hs == 9) L *= 1 - .4 * low - .2 * side * (1 - low) * (hs == 2 ? 1 : 0);
      if (hs == 7) { o.curl = .55; L *= 1 - .3 * low }
      /* short styles are tapered at the nape: nothing long hangs off the neck */
      if (!S.fall && !S.tail && S.flow != 'bun') L *= 1 - .7 * smooth(J.hea[1] + .05, J.hea[1] - .01, p[1]);
      if (S.fall) L *= .45 + .55 * (1 - edge * .0) ;
      /* (gathered hair ends at the tie, where the tail takes over: nothing carries on past it in a plank) */
      if (S.flow == 'tie' || S.flow == 'bun') { const to = S.flow == 'tie' ? tie : bun; L = dist(p, to) * 1.04; o.to = to; o.fall = 0; lift = .02 }
      if (S.fall && !S.bangs) { o.fall = 1 }
      if (S.fall && hs == 8) L = max(.06, J.hea[1] + .04 - (p[1] - .0)) * 1.0 * hl + .02;   // the bob ends round the jaw
      /* the fringe: from well behind the hairline over the forehead, lying on it, down to the brows, a little to one side */
      const fr_ = S.bangs && p[2] > J.hea[2] + .035 && abs(p[0]) < .058 && p[1] > J.hea[1] + .11;
      if (fr_) for (let q = 0; q < 3; q++) {
        const x = p[0] + (rnd() - .5) * .012, r0 = madd([x, p[1], p[2]], n, .001), d0 = tang([x * 1.1 + .16 + (rnd() - .5) * .22, -.25, 1]), end = browY + .003 + .012 * smooth(.02, .055, abs(x)) - .006 * rnd();
        const LF = max(.03, (p[1] - end) * 1.02 + max(0, H.front - p[2]) * .62) * (.9 + .14 * rnd()), pts = grow(r0, n, d0, LF, 8, .10, S.vol * (.5 + .7 * rnd()), {fall: .8, ph: 0, maxOff: S.off * .8});
        strands.push({pts, n, w: .0085 / few ** .7 * (.75 + .5 * rnd()), col: 0, ao: .88 + .12 * rnd(), skin: 0});
      }
      if (fr_) continue;
      L *= .55 + .45 * edge;
      const seg = S.seg;
      const pts = grow(R.p, n, dir, L, seg, lift, S.vol * (.35 + .65 * rnd()) * (.4 + .6 * edge), o);
      /* gathered back, a lock from the sideburn would run out over the ear and stand there like a horn: left out */
      /* (nor may any short or swept-back hair lie out over an ear: pushed off it, it stood there in square tufts) */
      if (!S.fall && hs != 7 && pts.some(q => q[1] < J.hea[1] + .135 && abs(q[0]) > abs(p[0]) + (hs == 5 ? .016 : hs == 2 ? .013 : .010))) continue;
      if (hs == 8) { /* the bob's ends curl under */ const e = pts.length - 1; pts[e] = madd(pts[e], norm([-pts[e][0], .4, -(pts[e][2] - J.hea[2])]), .012) }
      strands.push({pts, n, w: S.w / few ** .7 * (.75 + .5 * rnd()) * (.55 + .45 * edge), col: S.col, ao: (S.flow == 'tie' || S.flow == 'bun' || S.flow == 'back' ? .68 + .32 * rnd() : .85 + .15 * rnd()), skin: o.fall ? 1 : 0});
    }
    /* ponytail and bun: the gathered hair */
    if (S.tail) for (let i = 0; i < 260; i++) {
      if ((i & 7) == 0) yield;   // (260 of these at once were one long frame)
      const a = rnd() * 6.28, r = .016 * sqrt(rnd()), p = add(tie, [cos(a) * r, sin(a) * r * .8, -.005]);
      const L = S.tail * (A.sx > .5 ? 1 : .5) * hl * (.65 + .45 * rnd()), n = norm([cos(a), sin(a) * .5, -.6]);
      /* (out of the tie it bends straight down under its own weight: no plank standing out behind) */
      const pts = [p]; let q = [...p], d = norm([cos(a) * .3, -.5, -.75]);
      const seg = 9;
      for (let k = 1; k <= seg; k++) {
        const t = k / seg; d = norm(mix3(d, [cos(a) * .1 * (1 - t), -1, .22 * (1 - t)], .5)); q = madd(q, d, L / seg);   // (its weight lays it on the nape)
        /* the tail spreads, then narrows to its tips */
        const sp = .02 * sin(PI * min(1, t * 1.1)) * (.6 + .4 * rnd()) * (1 - .4 * t);
        const qq = add(q, [cos(a) * sp, 0, sin(a) * sp * .6]); H.pushOut(qq, .006 + r * .6); pts.push(qq);
      }
      strands.push({pts, n, w: .016 * (.8 + .4 * rnd()), col: 1, ao: .85 + .15 * rnd(), skin: 1, c: 'tail'});
    }
    if (hs == 6) for (let i = 0; i < 300; i++) {
      if ((i & 31) == 0) yield;
      /* the bun: strands wound round a ball */
      const a0 = rnd() * 6.28, b0 = (rnd() - .5) * 2.9, r = .036 + .008 * rnd(), pts = [];   // (up to the poles: no hole in the middle)
      for (let k = 0; k <= 6; k++) { const a = a0 + k * .45, b = b0 + sin(k * .7 + a0) * .25; pts.push(add(bun, [cos(a) * cos(b) * r, sin(b) * r * .85, sin(a) * cos(b) * r * .8 - .01])) }
      const c = pts[3], n = norm(sub(c, bun));
      strands.push({pts, n, w: .014, col: 1, ao: .85 + .15 * rnd(), skin: 0, c: bun});
    }
    /* flyaways: a few loose hairs that catch the light */
    const nf = hs == 5 ? 18 : hs == 7 ? 12 : 10;
    for (let i = 0; i < nf && roots.length; i++) {
      const R = roots[floor(rnd() * roots.length)];
      if (hatOn && R.p[1] > rimY(R.p) - .02) continue;
      const dir = norm([(rnd() - .5), rnd() * .8 + .2, (rnd() - .5)]);
      /* short loose hairs lying mostly along the flow, lifting a little off the rest */
      const pts = grow(R.p, R.n, norm(add(dir, [0, -.8, 0])), min(.07, (S.len || .1) * .35) * (.5 + .7 * rnd()), 3, .35, S.vol + .004, {ph: rnd() * 6, curl: hs == 7 ? .6 : .2, fall: 1});
      strands.push({pts, n: R.n, w: .01, col: 3, ao: 1, skin: 0});
    }
  }
  /* a lock that stands alone, away from all the rest (pushed out by an ear or a shoulder), reads as a stray plank: left out */
  if (S && hs != 7) {
    const C = .014, G = new Map(), k_ = (x, y, z) => (x + 64) * 65536 + (y + 64) * 256 + z + 64, c = v => floor(v / C), yy = v => c(v - H.top) & 127;
    strands.forEach((s, i) => { for (const p of s.pts) { const k = k_(c(p[0]), yy(p[1]), c(p[2])); let q = G.get(k); if (!q) G.set(k, q = new Set()); q.add(i) } });
    yield;
    const lone = p => { let n = 0; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const q = G.get(k_(c(p[0]) + x, yy(p[1]) + y, c(p[2]) + z)); if (q) n += q.size } return n < 5 };
    const keep = []; for (const s of strands) { if ((++lap & 31) == 0) yield; if (s.pts.filter(lone).length < 2) keep.push(s) }
    strands.length = 0; for (const s of keep) strands.push(s);
    yield;
  }
  /* facial hair */
  if (bd == 3 && !bandana) {
    const beardF = i => HF.beard[i], chinZ = (() => { let z = -9; for (let i = 0; i < H.P.length / 3; i++) if (abs(H.P[i * 3 + 1] - chinY - .008) < .008 && abs(H.P[i * 3]) < .02) z = max(z, H.P[i * 3 + 2]); return z })();
    
    {
      const long = true, roots = yield* scatter(B, beardF, round(1800 * few), rnd, -.001);
      for (const R of roots) {
        if ((++lap & 15) == 0) yield;
        const {p, n} = R, chin = p[1] < J.hea[1] + .022 - .026 * rnd() && abs(p[0]) < .036 + .3 * max(0, J.hea[1] - .01 - p[1]);   // (not the angles of the jaw: from there the strands splayed out sideways)
        if (long && !chin) continue;   // the short part of a long beard is shells
        const dp = sub([0, -1, .15], mul(n, dot([0, -1, .15], n))), dir = long ? norm([n[0] * .12, -1, .2]) : norm(dp);   // (a long beard falls straight from the chin: where the face turns down, its tangent sent strands off sideways)
        /* (many narrow cards, shorter toward the jaw, so the beard reads as strands falling from the shells, not one flat bib) */
        const lowness = smooth(J.hea[1] + .02, J.hea[1] - .03, p[1]);
        const mid = smooth(.044, .004, abs(p[0]));   // longest in the middle: it comes to a soft point, not a straight-cut bib
        let L = (long ? (.018 + (.010 + .064 * mid + .026 * rnd()) * lowness) * (.72 + .5 * rnd()) : .009 + .008 * rnd()) * (.5 + .5 * smooth(-.001, .008, R.f));
        const pts = grow(p, n, dir, L, long ? 7 : 3, long ? .03 : .25, long ? .0015 + .0045 * rnd() : .0025, {to: long ? [p[0] * .10, p[1] - L * 1.15, min(p[2] - .006, chinZ - .012 * abs(p[0]) / .03)] : 0, fall: long ? 1 : 0, fwd: long, zmax: chinZ + .007, curl: long ? .12 : .3, ph: rnd() * 6});
        /* (a hanging beard's cards face forward: under the chin the skin faces down, and cards laid flat to it made a shelf) */
        strands.push({pts, n: long ? norm([n[0] * .9, 0, .6]) : n, w: (long ? .0062 : .006) * (.8 + .4 * rnd()), col: long ? 1 : 3, ao: .8 + .2 * rnd(), skin: 0, c: 'beard'});
      }
    }
  }
  /* shading: how deep in the hair each point sits (inner layers and roots in the shade of the hair over them),
     and the centre the whole head of hair is lit round (one soft volume, not a pile of flat cards) */
  const thick = S ? max(.008, S.off || .01) : .01;
  /* (a soft range, so cards overlapping at different depths never show as light and dark blocks) */
  for (const s of strands) { if ((++lap & 31) == 0) yield; s.ao2 = s.pts.map(p => { const d = H.sdf(p)[0]; return clamp(.8 + .2 * smooth(-.0005, thick + .006, d), 0, 1) * (.9 + .1 * s.ao) }) }
  yield;
  return yield* hairMesh(strands, key, J);
}

/* strands -> one card mesh, in random order so a prefix of it is an even thinning (distance levels) */
function* hairMesh(strands, key, J) {
  const hrnd = rng32(hashStr(key) ^ 77);
  for (let i = strands.length - 1; i > 0; i--) { const j = floor(hrnd() * (i + 1)); [strands[i], strands[j]] = [strands[j], strands[i]] }
  let nv = 0, ni = 0; for (const s of strands) { nv += s.pts.length * 2; ni += (s.pts.length - 1) * 6 }
  if (!nv) return {n: 0, free() {}};
  const buf = new ArrayBuffer(nv * HAIRV), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), FW = HAIRV / 4;
  const big = nv > 65535, idx = big ? new Uint32Array(ni) : new Uint16Array(ni);
  const neckY = J.nec[1] - .02;
  /* the volume the hair is lit as: a capsule down from the middle of the head (hanging hair faces out from
     the body's axis), the bun's ball, the tail's own axis, the jaw for beards */
  const hc = [J.hea[0], J.hea[1] + .07, J.hea[2] - .01];
  const volN = (s, q, k) => {
    let c;
    if (Array.isArray(s.c)) c = s.c;
    else if (s.c == 'tail') c = [s.pts[0][0], q[1], s.pts[0][2] + .012 - .01 * k / s.pts.length];
    else if (s.c == 'beard') c = [0, min(q[1] + .03, J.hea[1]), J.hea[2] + .02];
    else c = [hc[0], min(q[1], hc[1]), hc[2] - (q[1] < hc[1] ? .02 : 0)];
    return norm(sub(q, c));
  };
  let v = 0, ii = 0; const starts = [];
  for (const s of strands) {
    starts.push(ii); if ((starts.length & 63) == 0) yield;
    const P = s.pts, m = P.length, rid = floor(hrnd() * 250) - 125;
    for (let k = 0; k < m; k++) {
      const t = k / (m - 1), d = norm(sub(P[min(m - 1, k + 1)], P[max(0, k - 1)]));
      let side = cross(d, s.n); if (len(side) < 1e-4) side = cross(d, [1, 0, 0]); side = norm(side);
      /* lit as part of the volume, with a little of the card's own facing for texture */
      const vn = volN(s, P[k], k), cn = norm(cross(side, d)), nrm_ = norm(madd(mul(vn, .8), cn, dot(cn, vn) < 0 ? -.2 : .2)), w = s.w * (1 - (s.pts.length > 9 ? .3 : .55) * t * t);
      for (let e = 0; e < 2; e++) {
        const q = madd(P[k], side, (e - .5) * w), o = v * HAIRV;
        f[v * FW] = q[0]; f[v * FW + 1] = q[1]; f[v * FW + 2] = q[2];
        i8[o + 12] = nrm_[0] * 127; i8[o + 13] = nrm_[1] * 127; i8[o + 14] = nrm_[2] * 127; i8[o + 15] = clamp(s.ao2 ? s.ao2[k] : s.ao * (.55 + .45 * t), 0, 1) * 127;
        u8[o + 16] = s.c == 'beard' ? 21 : 20; u8[o + 19] = 255;
        /* weights: the head; hair lying on the back also follows the chest */
        const wc = s.skin ? clamp((neckY - q[1]) / .14, 0, .8) : 0, wh = 1 - wc;
        u8[o + 20] = round(wh * 255); u8[o + 21] = 255 - round(wh * 255); u8[o + 24] = 4; u8[o + 25] = 2;
        u8[o + 28] = e * 255; u8[o + 29] = round(t * 255); u8[o + 30] = s.col * 85; u8[o + 31] = round(t * 255);
        i8[o + 32] = d[0] * 127; i8[o + 33] = d[1] * 127; i8[o + 34] = d[2] * 127; i8[o + 35] = rid;
        v++;
      }
      if (k < m - 1) { const a = v - 2; idx[ii++] = a; idx[ii++] = a + 1; idx[ii++] = a + 2; idx[ii++] = a + 1; idx[ii++] = a + 3; idx[ii++] = a + 2 }
    }
  }
  const {va, vb, ib} = cardVAO(buf, idx);
  return {va, n: ni, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, count: strands.length,
    free() { gl.deleteVertexArray(va); gl.deleteBuffer(vb); gl.deleteBuffer(ib) }};
}

/* hair follows the head with a little lag: a damped spring per person drives the tips */
function hairSway(e) {
  const W = e.rig && e.rig.w; if (!W || !W.hea) return [0, 0, 0, .3];
  const s = e._hairSw || (e._hairSw = {p: [...W.hea], v: [0, 0, 0], o: [0, 0, 0], t: performance.now()});
  /* no number, or further off than a tip can swing: from rest again (once it was no number it stayed so for good) */
  if (!W.hea.every(isFinite)) return [0, 0, 0, .3];
  if (![...s.p, ...s.v, ...s.o].every(isFinite) || len(s.o) > .2) { s.p = [...W.hea]; s.v = [0, 0, 0]; s.o = [0, 0, 0] }
  const now = performance.now(), h = clamp((now - s.t) / 1000, 0, .1); s.t = now;
  if (h > 0) {
    let v = mul(sub(W.hea, s.p), 1 / h); s.p = [...W.hea];
    /* a jump (respawn, teleport, a new body in the menu) is not motion: start again from rest */
    if (len(v) > 14) { v = [0, 0, 0]; s.v = [0, 0, 0]; s.o = [0, 0, 0] }
    const acc = mul(sub(v, s.v), 1 / h); s.v = mix3(s.v, v, min(1, h * 20));
    /* the tips trail behind velocity and swing with acceleration */
    const tgt = add(mul(s.v, -.035), mul(acc, -.0015));
    const L = len(tgt); if (L > .09) for (let i = 0; i < 3; i++) tgt[i] *= .09 / L;
    for (let i = 0; i < 3; i++) s.o[i] = damp(s.o[i], tgt[i], 7, h);
  }
  return [...s.o, .3 + .4 * smooth(1, 6, len(s.v))];
}

/* everything that grows on a person's head: cards, then short hair as shells. F: the fur program (19p withFur) */
function drawHair(e, A, h, F, main, d, hs, bd, brows) {
  const c = h.cards;
  if (main) setU(F, {uPal: palOf(A), uAge: clamp(A.ag ?? .1, 0, 1), uFem: A.sx ? 1 : 0, uBeard: bd, uUnder: hs > 1 ? 1 : 0, uEyeX: h.eyeX, uLand: h.land});
  if (c.n) {
    const k = main ? (d < 6 ? 1 : d < 14 ? .6 : .35) : .4, n = floor(c.n * k / 6) * 6;
    setU(F, {uKind: 3, uSway: hairSway(e)});
    const a2c = main && Q.ms;
    if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.bindVertexArray(c.va); gl.drawElements(gl.TRIANGLES, n, c.t, 0); ST.dc++; ST.tri += n / 3;
    if (a2c) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  /* lengths (m) of beard, a buzzed scalp, brows and moustache; far off the skin's own painted ones do. A bandana
     presses the beard flat and hides the moustache: it came through the cloth */
  const cloth = A.f == 1 || A.f == 8;
  const L = [bd >= 2 ? cloth ? .003 : .009 : 0, hs == 1 ? .0045 : 0, brows && !FACES.tx ? .0016 : 0 /* (else they are on the skin map, hair by hair: 16b-face) */, bd >= 1 && !cloth ? .008 : 0], far = Q === QUAL.low ? 5 : 9;
  if (!main || d > far || !L.some(x => x)) return;
  const n = (d < 1.5 ? 12 : d < 4 ? 8 : 5) * (Q === QUAL.high ? 1 : Q === QUAL.med ? .7 : .5) | 0;
  setU(F, {uKind: 0, uShL: L, uLand: h.land, uEyeX: h.eyeX, uMth: h.mth});
  gl.bindVertexArray(h.fur.va); const soft = main && Q.ms; if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  for (let i = 1; i <= n; i++) { setU(F, {uSh: i / n}); gl.drawElements(gl.TRIANGLES, h.fur.n, gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += h.fur.n / 3 }
  if (soft) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  setU(F, {uSh: 0});
}
