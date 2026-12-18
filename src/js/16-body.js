/* ===== People's bodies: one shape, skeleton and set of clothes per appearance =====
   human.bin holds the shared parts of the MakeHuman body (skin weights, region fields, levels of detail);
   human-morphs.bin holds the shape morphs (sex, build, muscle, age, head shapes, face sliders) and the
   dressing deltas. bodyOf(ap) applies the morphs on the CPU, works out the skeleton that fits the shape,
   dresses it (garment edges as signed distances, cloth smoothed and inflated per garment), recomputes
   normals and uploads one small vertex buffer. Results are cached per appearance.

   Vertex streams of a body:  static (shared, BODY_ST bytes)  +  dynamic (per appearance, BODY_DY bytes)
     static : 0 weights u8x4 (loc 7) | 4 bones u8x4 (loc 8) | 8 mat, ear, face, cavity (loc 2)
              12 scalp, beard, brow, cover i8 (loc 9) | 16 eye slot, neckline, foot, - (loc 10)
              20 lips, lid, moustache, nail (loc 11) | 24 mouth (loc 12) | 28 blink i8x3 (loc 13)
     dynamic: 0 position f32x3 (loc 0) | 12 normal i8x3 + AO (loc 1) | 16 top, jacket, trousers, boots i8 (loc 3)
              20 gloves, collar, pocket, - i8 (loc 4)                                        (fields in 2 mm units) */
const BODY_ST = 32, BODY_DY = 24;
const BODY = {ready: false, cache: new Map(), queue: 0};

function parseBody(buf, mbuf) {
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) != 'GWH2') throw Error('human.bin: needs format 2 (re-run the bake)');
  const hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  let o = 8 + hl; const nv = H.nv;
  const st = new Uint8Array(buf, o, nv * BODY_ST); o += nv * BODY_ST;
  const pos0 = new Float32Array(buf.slice(o, o + nv * 12)); o += nv * 12;
  const nrm0 = new Int8Array(buf, o, nv * 4); o += nv * 4;
  const ni = H.lods.reduce((s, l) => s + l[1], 0), idx = new Uint16Array(buf.slice(o, o + ni * 2));
  if (String.fromCharCode(...new Uint8Array(mbuf, 0, 4)) != 'GWM2') throw Error('human-morphs.bin: bad file');
  const morphs = {};
  for (const m of H.morphs) {
    const b = 4 + m.o;
    morphs[m.n] = m.s ? {u: m.u, idx: new Uint16Array(mbuf.slice(b, b + m.c * 2)), q: new Int8Array(mbuf, b + m.c * 2, m.c * 3)}
      : {u: m.u, q: new Int8Array(mbuf, b, nv * 3)};
  }
  Object.assign(BODY, {H, nv, st, pos0, nrm0, idx, morphs, J0: H.joints, lods: H.lods, tri: idx.subarray(0, H.lods[0][1])});
  /* per-vertex facts the dresser needs, worked out once */
  const armW = new Float32Array(nv), legW = new Float32Array(nv), handW = new Float32Array(nv), headW = new Float32Array(nv),
    foreW = new Float32Array(nv), footW = new Float32Array(nv), fing = new Uint8Array(nv), side = new Int8Array(nv);
  for (let i = 0; i < nv; i++) {
    const s = i * BODY_ST; let fs = 0, fsw = 0;
    for (let k = 0; k < 4; k++) {
      const w = st[s + k] / 255, b = st[s + 4 + k];
      if (b >= 5 && b <= 10 || b >= 18) armW[i] += w;
      if (b >= 11 && b <= 16) legW[i] += w;
      if (b == 7 || b == 10 || b >= 18) handW[i] += w;
      if (b == 6 || b == 9) foreW[i] += w;
      if (b == 13 || b == 16) footW[i] += w;
      if (b == 4 || b == 17) headW[i] += w; else if (b == 3) headW[i] += .5 * w;
      if (b >= 18 && w > fsw) { fsw = w; fs = 1 + (b - 18) % 3 }
    }
    fing[i] = fs; side[i] = pos0[i * 3] >= 0 ? 1 : -1;
  }
  Object.assign(BODY, {armW, legW, handW, headW, foreW, footW, fing, side});
  /* GPU: the shared stream and indices */
  BODY.stBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, BODY.stBuf); gl.bufferData(gl.ARRAY_BUFFER, st, gl.STATIC_DRAW);
  BODY.ixBuf = gl.createBuffer();
  /* the shared joints, hands and landmarks */
  for (const k in H.joints) HJ[k] = [...H.joints[k]];
  HGRIP.L = H.hand.L.grip; HGRIP.R = H.hand.R.grip; HFING = {L: H.hand.L.f, R: H.hand.R.f};
  HUMEYE = {L: {c: H.eye.L.c, ax: H.eye.L.ax}, R: {c: H.eye.R.c, ax: H.eye.R.ax}, r: H.eye.L.r};
  HUMF = H.fieldUnit; HUMNECK = H.joints.nec[1] - .06;
  HUMLAND = {...H.land, hipX: HJ.hiL[0], ankX: HJ.anL[0], ankZ: HJ.anL[2]};
  BODY.ready = true;
}

/* which morphs an appearance asks for, with weights */
const HEADM = ['', 'head_oval', 'head_round', 'head_rectangular', 'head_square', 'head_triangular', 'head_invertedtriangular', 'head_diamond'];
function morphWeights(A) {
  const w = {}, pm = (k, v, s = 1) => { if (v > 0) w[k + '+'] = v * s; else if (v < 0) w[k + '-'] = -v * s };
  const sx = clamp(A.sx || 0, 0, 1), ag = clamp(A.ag ?? .15, 0, 1) * .62;
  w.fem = sx;
  const bw = clamp(A.bw ?? A.b ?? 0, -1, 1), mu = clamp((A.mu || 0) + ((A.str ?? 2) - 2) * .08, -1, 1);
  if (bw > 0) w.fat = bw; else w.thin = -bw * .85;
  if (mu > 0) w.mus = mu * .9; else w.lean = -mu * .8;
  w.oldm = ag * (1 - sx); w.oldf = ag * sx;
  if (A.hs > 0 && HEADM[A.hs]) w[HEADM[A.hs]] = .9;
  pm('jaw', A.jw || 0); pm('cheek', A.cb || 0); pm('brow', A.br || 0); pm('nose', A.ns || 0); pm('nosew', A.nw || 0);
  pm('eye', A.es || 0, .9); pm('lips', (A.lp || 0) * .8 - .3);   // the base lips are full: average is a little thinner pm('ears', A.er || 0);
  return w;
}
const shapeKey = A => ['sx', 'bw', 'b', 'mu', 'str', 'ag', 'hs', 'jw', 'cb', 'br', 'ns', 'nw', 'es', 'lp', 'er'].map(k => A[k] ?? '').join();
const dressKey = A => ['top', 'jk', 'pt', 'bt', 'gl', 'f', 'hat'].map(k => A[k] ?? '').join() + (scarfOn(A) ? 's' : '');

/* the skeleton for a shape: base joints plus what each morph does to them */
function jointsFor(W) {
  const J = {}; for (const k in BODY.J0) J[k] = [...BODY.J0[k]];
  for (const m in W) { const d = BODY.H.mj[m]; if (!d) continue; for (const k in d) for (let i = 0; i < 3; i++) J[k][i] += d[k][i] * W[m] }
  return J;
}

/* garment descriptions: thickness (m), where they end, and how they hang */
const TOPS = [
  /* work jacket */  {t: .0085, sl: 'long', hem: -.085, neck: 'collar', hang: .012, fab: 0},
  /* flannel shirt */{t: .0045, sl: 'long', hem: -.08, neck: 'collar', hang: .006, fab: 3},
  /* sweater */      {t: .0075, sl: 'long', hem: -.06, neck: 'crew', hang: .002, fab: 2, rib: 1},
  /* field jacket */ {t: .009, sl: 'long', hem: -.09, neck: 'collar', hang: .012, fab: 9},
  /* t-shirt */      {t: .0032, sl: 'short', hem: -.065, neck: 'crew', hang: .004, fab: 4},
  /* hoodie */       {t: .009, sl: 'long', hem: -.06, neck: 'crew', hang: .006, fab: 4, rib: 1},
  /* long-sleeve */  {t: .0035, sl: 'long', hem: -.065, neck: 'crew', hang: .003, fab: 4},
  /* fleece */       {t: .008, sl: 'long', hem: -.07, neck: 'zip', hang: .005, fab: 7},
];
const JACKETS = [null,
  /* denim */   {t: .0085, sl: 'long', hem: -.06, open: .05, neck: 'collar', hang: .01},
  /* down vest*/{t: .02, sl: 'none', hem: -.07, open: 0, neck: 'stand', hang: .006, puff: 1},
  /* leather */ {t: .008, sl: 'long', hem: -.06, open: .045, neck: 'collar', hang: .008},
  /* rain */    {t: .0075, sl: 'long', hem: -.1, open: 0, neck: 'stand', hang: .016},
  /* coat */    {t: .011, sl: 'long', hem: -.11, open: .055, neck: 'collar', hang: .02},
];
const TROUSERS = [
  /* work */    {t: .0065, len: 'full', fab: 0},
  /* jeans */   {t: .0045, len: 'full', fab: 1},
  /* cargo */   {t: .007, len: 'full', fab: 9, pocket: 1},
  /* joggers */ {t: .006, len: 'cuff', fab: 4},
  /* shorts */  {t: .005, len: 'short', fab: 9},
];
const BOOTS = [{top: 0, t: .004}, {top: -.03, t: .004}, {top: .15, t: .005}, {top: -.115, t: .003}];

const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };

/* builds (or finds) the body for an appearance */
function bodyOf(A, force) {
  if (!BODY.ready) return null;
  const key = shapeKey(A) + '|' + dressKey(A);
  let b = BODY.cache.get(key);
  if (b) { b.used = T0n(); return b }
  /* a few new bodies per frame at most; the rest wait (drawn with the plain body meanwhile) */
  if (!force && BODY.queue >= 2 && BODY.base) return BODY.base;
  BODY.queue++;
  b = buildBody(A); b.key = key; b.used = T0n();
  BODY.cache.set(key, b);
  if (BODY.cache.size > 40) {
    let old = null; for (const [k, v] of BODY.cache) if (v !== BODY.base && (!old || v.used < old[1].used)) old = [k, v];
    if (old) { BODY.cache.delete(old[0]); old[1].free() }
  }
  return b;
}
const T0n = () => performance.now();

function buildBody(A) {
  const {nv, pos0, nrm0, st, morphs, armW, legW, handW, headW, foreW, footW, fing} = BODY;
  const W = morphWeights(A), J = jointsFor(W);
  /* 1. shape */
  const P = new Float32Array(pos0);
  const addM = (m, w) => {
    const M = morphs[m]; if (!M || !w) return; const u = M.u * w, q = M.q;
    if (M.idx) { const ix = M.idx; for (let j = 0; j < ix.length; j++) { const i = ix[j] * 3; P[i] += q[j * 3] * u; P[i + 1] += q[j * 3 + 1] * u; P[i + 2] += q[j * 3 + 2] * u } }
    else for (let i = 0; i < nv * 3; i++) P[i] += q[i] * u;
  };
  for (const m in W) addM(m, W[m]);
  const shapeOnly = new Float32Array(P);
  /* 2. clothes: signed distances to every garment edge (+ inside), from the shaped body and its joints */
  const top = TOPS[clamp(A.top | 0, 0, TOPS.length - 1)], jk = JACKETS[A.jk | 0] || null, tr = TROUSERS[clamp(A.pt | 0, 0, 4)], bt = BOOTS[clamp(A.bt | 0, 0, 3)];
  const gl_ = A.gl | 0, fc = A.f | 0, scarf = false;   // the scarf is its own fitted mesh now (16w-wear.js)
  /* under a scarf the top comes up the neck, so no skin shows between the scarf and the shoulders */
  const scf = scarfOn(A) && !ponchoOn(A) && !ghillieOn(A);
  const G = new Int8Array(nv * 8);
  const cover = new Float32Array(nv * 4);   // soft coverage: top/jacket, trousers, boots, face cover
  const infl = new Float32Array(nv);
  const hemB = new Uint8Array(nv), y0s = new Float32Array(nv);   // which garment edges are level hems (moved with the cloth below)
  const FU = HUMF, q8 = v => clamp(round(v / FU), -127, 127);
  const sides = {L: 1, R: -1};
  const arm = {};
  for (const s in sides) {
    const sh = J['sh' + s], el = J['el' + s], wr = J['wr' + s];
    arm[s] = {sh, el, wr, lu: dist(sh, el), lf: dist(el, wr), du: norm(sub(sh, el)), df: norm(sub(el, wr))};
  }
  const waistY = J.pel[1] + .03, chestY = J.che[1] + .1, kneeY = J.knL[1], ankY = J.anL[1], hipY = J.hiL[1];
  const neckY = J.nec[1];
  /* how far up the arm from the wrist (m): continuous across the elbow */
  const armS = (i, p) => {
    const a = arm[p[0] >= 0 ? 'L' : 'R'], f = foreW[i] + handW[i], u = armW[i] - f;
    const sf = (p[0] - a.wr[0]) * a.df[0] + (p[1] - a.wr[1]) * a.df[1] + (p[2] - a.wr[2]) * a.df[2];
    const su = a.lf + (p[0] - a.el[0]) * a.du[0] + (p[1] - a.el[1]) * a.du[1] + (p[2] - a.el[2]) * a.du[2];
    return (sf * f + su * max(u, 0)) / max(.001, f + max(u, 0));
  };
  const sleeveAt = (sl, a) => sl == 'long' ? .03 : sl == 'short' ? a.lf + a.lu * .5 : 9;
  const p = [0, 0, 0];
  for (let i = 0; i < nv; i++) {
    const s = i * BODY_ST, mat = st[s + 8];
    p[0] = P[i * 3]; p[1] = P[i * 3 + 1]; p[2] = P[i * 3 + 2];
    if (mat != 0) { for (let k = 0; k < 8; k++) G[i * 8 + k] = -127; continue }
    const neckF = (st[s + 17] << 24 >> 24) * FU;                       // + below the neckline (baked)
    const aw = armW[i], lw = legW[i], hw = handW[i], hd = headW[i], a = arm[p[0] >= 0 ? 'L' : 'R'];
    const front = p[2] - J.che[2], ax = abs(p[0]);
    const sA = aw > .02 ? armS(i, p) : 9;
    const onArm = sstep(.25, .6, aw);
    /* the top */
    const neckOf = (n, lo) => n == 'collar' ? neckF + .012 - sstep(-.005, .06, front) * max(0, .06 - ax) * 1.4
      : n == 'zip' ? neckF - .008 : n == 'stand' ? neckF - .022 : neckF + lo;
    const hemOf = h => p[1] - (waistY + h);
    let fT = min(scf ? neckF + .055 : neckOf(top.neck, .006), hemOf(top.hem) + lw * 0, lerp(9, sA - sleeveAt(top.sl, a), onArm));
    if (hw > .5) fT = min(fT, -.05);
    if (hd > .7) fT = min(fT, -.05);
    /* legs leave the top at the hem; the top's hem is on the hips */
    if (lw > .5 && p[1] < waistY + top.hem) fT = min(fT, p[1] - (waistY + top.hem));
    /* the jacket over it */
    let fJ = -.2;
    if (jk) {
      fJ = min(neckOf(jk.neck, 0), p[1] - (waistY + jk.hem), lerp(9, sA - (jk.sl == 'none' ? 9 : .022), jk.sl == 'none' ? sstep(.15, .4, aw) : onArm));
      if (jk.sl == 'none') fJ = min(fJ, lerp(9, -.02, sstep(.2, .45, aw)));
      if (jk.open) { const o = jk.open * sstep(chestY + .12, chestY - .02, p[1]) + .012; fJ = min(fJ, max(ax - o, -front + .02) * (front > -.02 ? 1 : 9)) }
      if (hw > .5 || hd > .7) fJ = -.05;
      if (lw > .5 && jk.hem > -.25) fJ = min(fJ, p[1] - (waistY + jk.hem));
    }
    /* trousers: from the waist down to the boots (or above the knee) */
    let fP = waistY - p[1];
    if (aw > .3) fP = -.1;
    if (tr.len == 'short') fP = min(fP, p[1] - (kneeY + .06));
    else fP = min(fP, p[1] - (ankY + .02));
    if (lw < .3 && aw < .3 && p[1] < waistY - .12) fP = max(fP, .01);   // (never the hands hanging beside the thighs)
    /* boots */
    const bootTop = HUMLAND.boot + bt.top;
    let fB = lw > .4 ? bootTop - p[1] : -.2;
    if (fB > -.1 && footW[i] < .3 && p[1] > HUMLAND.boot - .07) fB = min(fB, bootTop - p[1]);
    /* gloves: the hand and a cuff over the wrist; fingerless ones stop at the first knuckles */
    let fG = -.2;
    if (gl_ && aw > .3) { fG = (gl_ == 2 ? .055 : .04) - sA; if (gl_ == 3 && fing[i] >= 2) fG = min(fG, -.004) }
    /* the collar band: the 3.5 cm above the neckline turned up as a collar */
    const collarOn = !scf && ((jk && jk.neck != 'crew') || top.neck == 'collar' || top.neck == 'zip');
    /* a stand collar rises round the neck; a shirt or jacket collar folds down and lies on the shoulders */
    const stand = jk ? jk.neck == 'stand' : top.neck == 'zip';
    let cb = collarOn ? (stand ? min(-neckF, neckF + .05) : min(neckF + .01, .042 - neckF, max(fT, fJ) + .004)) : -.2;
    /* a scarf wrapped round the neck takes the collar's place: from just below the neckline up the neck */
    if (scarf) { const r = hypot(p[0], (p[2] - J.nec[2]) * .9); cb = hd > .75 ? -.05 : min(.014 - neckF, neckF + .055, .095 - r) }
    /* level hems: the edge is a height on the body, so it must follow the cloth when the cloth moves (step 3) */
    y0s[i] = p[1];
    if (fT == hemOf(top.hem)) hemB[i] |= 1;
    if (jk && fJ == p[1] - (waistY + jk.hem)) hemB[i] |= 2;
    if (fP == p[1] - (tr.len == 'short' ? kneeY + .06 : ankY + .02)) hemB[i] |= 4;
    if (fB == bootTop - p[1]) hemB[i] |= 8;
    const o = i * 8;
    G[o] = q8(fT); G[o + 1] = q8(fJ); G[o + 2] = q8(fP); G[o + 3] = q8(fB); G[o + 4] = q8(fG); G[o + 5] = q8(cb); G[o + 6] = q8(tr.pocket ? 0 : -.1); G[o + 7] = 0;
    /* how much cloth this vertex carries */
    const cT = sstep(-.006, .01, fT), cJ = sstep(-.006, .01, fJ), cP = sstep(-.006, .012, fP), cB = sstep(-.01, .01, fB), cG = sstep(-.004, .006, fG);
    cover[i * 4] = max(cT, cJ); cover[i * 4 + 1] = cP * (1 - cB * .7); cover[i * 4 + 2] = cB;
    /* thickness ramps in over a few centimetres from each edge: the edge itself is drawn by the shader as a
       straight line on a smooth surface (a step in the mesh would follow its triangles in a sawtooth) */
    const tT = sstep(-.004, .028, fT), tJ = sstep(-.004, .028, fJ), tP = sstep(-.004, .03, fP), tB = sstep(-.006, .02, fB);
    let t = tT * top.t + tP * tr.t * (1 - tT * .3) + tB * bt.t + cG * .003;
    if (jk) t += tJ * jk.t;
    /* hang: jackets and shirts fall straight from the chest instead of hugging the waist */
    const hang = max(top.hang * tT, jk ? jk.hang * tJ : 0) * (1 - onArm) * sstep(chestY, waistY - .05, p[1]) * (1 - lw * .6);
    t += hang * (front > 0 ? 1 : .6);
    /* sleeves stand off the arm toward their hem; joggers gather at the ankle; rubber boots stand off the calf */
    if (top.sl == 'short' && aw > .4) t += cT * .0045 * sstep(.06, 0, fT);   // (a short sleeve flares a little to its hem)
    if (tr.len == 'cuff') t -= cP * .004 * sstep(ankY + .14, ankY + .05, p[1]);
    if (bt.top > .1 && lw > .5) t += cB * .012 * sstep(HUMLAND.boot - .04, HUMLAND.boot + .1, p[1]);
    if (scarf) { if (cb > -.012) { const a = atan2(p[0], p[2] - J.nec[2]); t += sstep(-.008, .008, cb) * (.016 + .005 * sin(a * 3 + p[1] * 90) + .004 * sin(p[1] * 260 + a)) } }
    else if (cb > -.01) t += sstep(-.006, .006, cb) * .009;
    if (tr.pocket && lw > .5 && p[1] < hipY - .1 && p[1] > kneeY + .08 && abs(front) < .05) t += cP * .008 * sstep(.05, .02, abs(front));
    if (jk && jk.puff) t += cJ * .006 * (.5 + .5 * sin(p[1] * 105));
    infl[i] = t;
  }
  /* (face coverings are fitted cloth meshes of their own: 16w-wear.js, 16x-headwear.js) */
  /* 3. smooth anatomy away under clothes, then inflate the cloth */
  const blend = (m, ci) => {
    const M = morphs[m]; if (!M) return; const u = M.u, q = M.q;
    if (M.idx) { const ix = M.idx; for (let j = 0; j < ix.length; j++) { const i = ix[j], c = cover[i * 4 + ci] * u; P[i * 3] += q[j * 3] * c; P[i * 3 + 1] += q[j * 3 + 1] * c; P[i * 3 + 2] += q[j * 3 + 2] * c } }
    else for (let i = 0; i < nv; i++) { const c = cover[i * 4 + ci] * u; P[i * 3] += q[i * 3] * c; P[i * 3 + 1] += q[i * 3 + 1] * c; P[i * 3 + 2] += q[i * 3 + 2] * c }
  };
  blend('dtop', 0); blend('dleg', 1); blend('dboot', 2);
  let N = vertexNormals(P, BODY.tri, nv);
  for (let i = 0; i < nv; i++) { const t = infl[i]; if (t) { P[i * 3] += N[i * 3] * t; P[i * 3 + 1] += N[i * 3 + 1] * t; P[i * 3 + 2] += N[i * 3 + 2] * t } }
  const skirt = drapeTorso(P, cover, J, top, jk);
  drapeLegs(P, cover, J, tr);
  looseCloth(P, cover, J, tr, top, jk);
  /* footwear: a lower, longer toe box instead of the round bulb the toes make under the leather */
  { const az = J.anL[2], bz = J.baL ? J.baL[2] : az + .14, fw = BODY.footW;
    for (let i = 0; i < nv; i++) {
      if (fw[i] < .3 || cover[i * 4 + 2] < .5) continue;
      const y = P[i * 3 + 1], t = sstep(az + .05, bz + .05, P[i * 3 + 2]) * min(1, fw[i] * 1.5);
      if (t > 0 && y > .02) P[i * 3 + 1] = .02 + (y - .02) * (1 - .28 * t);
    } }
  N = vertexNormals(P, BODY.tri, nv);
  for (let i = 0; i < nv; i++) {
    const b = hemB[i]; if (!b) continue;
    const d = round((P[i * 3 + 1] - y0s[i]) / FU), o = i * 8, ad = (k, v) => { G[o + k] = clamp(G[o + k] + v, -127, 127) };
    if (b & 1) ad(0, d); if (b & 2) ad(1, d); if (b & 4) ad(2, d); if (b & 8) ad(3, -d);
  }
  /* 4. upload */
  const buf = new ArrayBuffer(nv * BODY_DY), f = new Float32Array(buf), i8 = new Int8Array(buf), FW = BODY_DY / 4;
  for (let i = 0; i < nv; i++) {
    f[i * FW] = P[i * 3]; f[i * FW + 1] = P[i * 3 + 1]; f[i * FW + 2] = P[i * 3 + 2];
    const o = i * BODY_DY;
    i8[o + 12] = N[i * 3] * 127; i8[o + 13] = N[i * 3 + 1] * 127; i8[o + 14] = N[i * 3 + 2] * 127; i8[o + 15] = nrm0[i * 4 + 3];
    for (let k = 0; k < 7; k++) i8[o + 16 + k] = G[i * 8 + k];
    i8[o + 23] = skirt[i];   // (cG2.w: how much this vertex follows the hips instead of the thigh)
  }
  const dyn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  const va = bodyVAO(dyn);
  /* landmarks that move with the head, for the shaders */
  const dh = sub(J.hea, BODY.J0.hea), eyeD = s => { let d = [0, 0, 0]; for (const m in W) { const e = BODY.H.me[m]; if (e && e[s]) d = madd(d, e[s], W[m]) } return d };
  const eyes = {L: add(HUMEYE.L.c, eyeD('L')), R: add(HUMEYE.R.c, eyeD('R'))};
  const land = [neckY - .06, HUMLAND.noseY + dh[1], HUMLAND.eyeY + dh[1], HUMLAND.zc + dh[2]];
  /* the name tag sits on the left of the chest, on whatever is worn there (further out and lower past a scarf's hanging ends) */
  const tag = tagFrame(P, N, J, scf);
  const disp = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) disp[i] = shapeOnly[i] - pos0[i];
  return {va, dyn, J, W, eyes, land, tag, P, N, disp, skirt, A: {...A},
    free() { gl.deleteBuffer(dyn); gl.deleteVertexArray(va); this.hp = null }};
}

/* Trouser legs hang: each leg is cut into 1 cm slices round its own axis, each slice is pushed out to its convex
   hull, and down each side of the leg the cloth falls from whatever sticks out above (the seat, the thigh, the
   knee, the calf) narrowing only slowly, so a trouser leg is a hanging tube that bridges the hollow behind the
   knee and the shin instead of a legging painted onto the muscles. TAPER: how fast each style narrows (m per m). */
const LEG_TAPER = [.07, .12, .06, .1, .05];
function drapeLegs(P, cover, J, tr) {
  const {nv, legW, st} = BODY, ti = max(0, TROUSERS.indexOf(tr)), taper = LEG_TAPER[ti], NA = 40, DY = .01;
  const y0 = J.anL[1] - .02, y1 = J.hiL[1] - .05, NY = ceil((y1 - y0) / DY) + 1;
  for (const side of [1, -1]) {
    const S = side > 0 ? 'L' : 'R', hi = J['hi' + S], kn = J['kn' + S], an = J['an' + S];
    /* the leg's axis at a height: down the thigh bone, then the shin */
    const axis = y => { const t = y >= kn[1] ? clamp((y - kn[1]) / (hi[1] - kn[1])) : clamp((y - an[1]) / (kn[1] - an[1])) - 1; return t >= 0 ? [lerp(kn[0], hi[0], t), lerp(kn[2], hi[2], t)] : [lerp(an[0], kn[0], t + 1), lerp(an[2], kn[2], t + 1)] };
    const idx = [];
    for (let i = 0; i < nv; i++) {
      if (st[i * BODY_ST + 8] != 0 || legW[i] < .5 || P[i * 3] * side < 0) continue;
      const y = P[i * 3 + 1]; if (y >= y0 && y <= y1 + DY) idx.push(i);
    }
    const slice = y => clamp((y - y0) / DY, 0, NY - 1.001), sec = (x, z) => ((atan2(x, z) + PI) / (2 * PI) * NA) % NA;
    const R = new Float32Array(NY * NA), PX = new Float32Array(NY * NA), PZ = new Float32Array(NY * NA);
    for (const i of idx) {
      const y = P[i * 3 + 1], c = axis(y), x = P[i * 3] - c[0], z = P[i * 3 + 2] - c[1], r = hypot(x, z), k = round(slice(y)) * NA + floor(sec(x, z)) % NA;
      if (r > R[k]) { R[k] = r; PX[k] = x; PZ[k] = z }
    }
    const H = new Float32Array(NY * NA);
    for (let b = 0; b < NY; b++) {
      const pts = []; for (let s_ = 0; s_ < NA; s_++) if (R[b * NA + s_] > 0) pts.push([PX[b * NA + s_], PZ[b * NA + s_]]);
      if (pts.length < 5) continue;
      const Hl = convexHull2(pts);
      for (let s_ = 0; s_ < NA; s_++) { const a = (s_ + .5) / NA * 2 * PI - PI; H[b * NA + s_] = rayHull2(Hl, sin(a), cos(a)) }
    }
    /* from the top down: the cloth's radius never drops faster than the taper (it hangs from what is above) */
    const V = new Float32Array(H);
    for (let s_ = 0; s_ < NA; s_++) for (let b = NY - 2; b >= 0; b--) V[b * NA + s_] = max(V[b * NA + s_], V[(b + 1) * NA + s_] - taper * DY);
    /* joggers gather into their cuff */
    if (tr.len == 'cuff') for (let b = 0; b < NY; b++) { const k = sstep(an[1] + .14, an[1] + .05, y0 + b * DY); for (let s_ = 0; s_ < NA; s_++) V[b * NA + s_] = lerp(V[b * NA + s_], H[b * NA + s_], k) }
    const samp = (f, sc) => { const b = floor(f), fb = f - b, b1 = min(NY - 1, b + 1), s0 = floor(sc) % NA, s1 = (s0 + 1) % NA, fs = sc - floor(sc);
      return lerp(lerp(V[b * NA + s0], V[b * NA + s1], fs), lerp(V[b1 * NA + s0], V[b1 * NA + s1], fs), fb) };
    for (const i of idx) {
      const w = cover[i * 4 + 1]; if (w < .02) continue;
      const y = P[i * 3 + 1], c = axis(y), x = P[i * 3] - c[0], z = P[i * 3 + 2] - c[1], r = hypot(x, z); if (r < .005) continue;
      /* (fades in below the crotch, where the torso's drape takes over) */
      const want = samp(slice(y), (sec(x, z) - .5 + NA) % NA), k = w * sstep(y1, y1 - .05, y);
      if (want <= r) continue;
      let nx = c[0] + x * (1 + (want / r - 1) * k), nz = c[1] + z * (1 + (want / r - 1) * k);
      if (nx * side < .004) nx = side * min(.004, P[i * 3] * side);   // never across the middle into the other leg
      P[i * 3] = nx; P[i * 3 + 2] = nz;
    }
  }
}

/* Cloth does not cling: below the thigh, trouser legs hang as rounded tubes wider than the shin and
   span the hollow behind the knee; long sleeves stand off the forearm the same way. For each covered
   vertex: its distance from the limb's axis is raised to the garment's minimum radius there. */
const LEG_FIT = [[.066, .062], [.058, .055], [.07, .066], [.06, .04], [.066, .066]];   // per trouser style: radius at the knee, at the hem
function looseCloth(P, cover, J, tr, top, jk) {
  const {nv, legW, armW, handW} = BODY, ti = TROUSERS.indexOf(tr), [rk, rh] = LEG_FIT[max(0, ti)];
  const segPt = (p, a, b) => { const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / dot(ab, ab)); return [madd(a, ab, t), t] };
  const p = [0, 0, 0];
  for (let i = 0; i < nv; i++) {
    const legs = legW[i] > .5 ? cover[i * 4 + 1] : 0, arms = armW[i] > .5 && handW[i] < .3 ? cover[i * 4] : 0;
    if (legs < .02 && arms < .02) continue;
    p[0] = P[i * 3]; p[1] = P[i * 3 + 1]; p[2] = P[i * 3 + 2];
    const s = p[0] >= 0 ? 'L' : 'R';
    let c, want, w;
    if (legs >= .02) {
      const hi = J['hi' + s], kn = J['kn' + s], an = J['an' + s];
      if (p[1] > kn[1]) { [c] = segPt(p, hi, kn); want = rk * smooth(kn[1] + .22, kn[1] + .02, p[1]) }
      else { let t; [c, t] = segPt(p, kn, an); want = lerp(rk, rh, t) }
      w = legs;
    } else {
      if (top.sl != 'long' && !(jk && jk.sl == 'long')) continue;
      const el = J['el' + s], wr = J['wr' + s]; let t; [c, t] = segPt(p, el, wr);
      if (t <= 0) continue;
      want = (jk && jk.sl == 'long' ? .05 : .044) * smooth(0, .15, t) * (1 - .12 * t); w = arms;
    }
    const d = sub(p, c), r = len(d); if (r < 1e-4 || r >= want) continue;
    const k = lerp(r, want, w * .85) / r;
    P[i * 3] = c[0] + d[0] * k; P[i * 3 + 1] = c[1] + d[1] * k; P[i * 3 + 2] = c[2] + d[2] * k;
  }
}

/* Cloth spans the hollows of the body instead of being painted into them. Between the crotch and the
   chest the clothed torso is cut into 1 cm slices: each slice is pushed out to its own convex hull (so
   trousers and a jacket bridge the cleft of the buttocks, the spine and the cleavage in one smooth
   curve), then, at the back and sides, a top or jacket falls from the shoulder blades over the seat
   along the profile's upper envelope instead of following the small of the back. Returns, per vertex,
   how much a jacket's or shirt's skirt below the waist follows the hips rather than the thighs (0..127),
   so a long hem swings with the pelvis, not with each buttock. */
function drapeTorso(P, cover, J, top, jk) {
  const {nv, st, armW, handW, headW} = BODY, skirt = new Int8Array(nv);
  const y0 = J.hiL[1] - .1, y1 = J.che[1] + .12, DY = .01, NY = ceil((y1 - y0) / DY) + 1, NA = 72, waistY = J.pel[1] + .03;
  const slice = y => clamp((y - y0) / DY, 0, NY - 1.001);
  const idx = [];
  for (let i = 0; i < nv; i++) {
    if (st[i * BODY_ST + 8] != 0 || armW[i] > .3 || handW[i] > .05 || headW[i] > .3) continue;
    const y = P[i * 3 + 1]; if (y >= y0 - DY && y <= y1 + DY) idx.push(i);
  }
  /* the centre of each slice (front to back), smoothed so the radii of neighbouring slices agree */
  const lo = new Float32Array(NY).fill(9), hi = new Float32Array(NY).fill(-9), cz = new Float32Array(NY);
  for (const i of idx) { const b = round(slice(P[i * 3 + 1])), z = P[i * 3 + 2]; lo[b] = min(lo[b], z); hi[b] = max(hi[b], z) }
  for (let b = 0; b < NY; b++) cz[b] = hi[b] > lo[b] ? (lo[b] + hi[b]) / 2 : b ? cz[b - 1] : J.pel[2];
  for (let k = 0; k < 3; k++) for (let b = 1; b < NY - 1; b++) cz[b] = (cz[b - 1] + 2 * cz[b] + cz[b + 1]) / 4;
  const czAt = y => { const f = slice(y), b = floor(f); return lerp(cz[b], cz[min(NY - 1, b + 1)], f - b) };
  /* the farthest point of each slice in each sector (azimuth 0 = forward) */
  const R = new Float32Array(NY * NA), PX = new Float32Array(NY * NA), PZ = new Float32Array(NY * NA);
  const sec = (x, z) => ((atan2(x, z) + PI) / (2 * PI) * NA) % NA;
  for (const i of idx) {
    const y = P[i * 3 + 1], b = round(slice(y)), x = P[i * 3], z = P[i * 3 + 2] - cz[b], r = hypot(x, z), k = b * NA + (floor(sec(x, z)) % NA);
    if (r > R[k]) { R[k] = r; PX[k] = x; PZ[k] = z }
  }
  /* horizontal: each slice's convex hull, as a radius per sector */
  const H = new Float32Array(NY * NA);
  for (let b = 0; b < NY; b++) {
    const pts = []; for (let s = 0; s < NA; s++) if (R[b * NA + s] > 0) pts.push([PX[b * NA + s], PZ[b * NA + s]]);
    if (pts.length < 6) continue;
    const Hl = convexHull2(pts);
    for (let s = 0; s < NA; s++) { const a = (s + .5) / NA * 2 * PI - PI; H[b * NA + s] = rayHull2(Hl, sin(a), cos(a)) }
  }
  /* vertical: per sector, the upper envelope of the hull radii up the back (cloth hangs, it is not glued) */
  const V = new Float32Array(H);
  for (let s = 0; s < NA; s++) {
    const pts = []; for (let b = 0; b < NY; b++) if (H[b * NA + s] > 0) pts.push([b, H[b * NA + s]]);
    if (pts.length < 3) continue;
    const up = []; const cr = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
    for (const p of pts) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) >= 0) up.pop(); up.push(p) }
    for (let k = 0; k + 1 < up.length; k++) for (let b = up[k][0]; b <= up[k + 1][0]; b++) V[b * NA + s] = max(V[b * NA + s], lerp(up[k][1], up[k + 1][1], (b - up[k][0]) / (up[k + 1][0] - up[k][0])));
  }
  const samp = (G, f, s) => {
    const b = floor(f), fb = f - b, b1 = min(NY - 1, b + 1), s0 = floor(s) % NA, s1 = (s0 + 1) % NA, fs = s - floor(s);
    const g = (bb, ss) => G[bb * NA + ss];
    return lerp(lerp(g(b, s0), g(b, s1), fs), lerp(g(b1, s0), g(b1, s1), fs), fb);
  };
  const loose = jk ? 1 : top.hang >= .006 ? .85 : .6;
  for (const i of idx) {
    const y = P[i * 3 + 1], c = czAt(y), x = P[i * 3], z = P[i * 3 + 2] - c, r = hypot(x, z);
    if (r < .01) continue;
    const f = slice(y), s = (sec(x, z) - .5 + NA) % NA, back = sstep(.35 * PI, .62 * PI, abs(atan2(x, z)));
    const cT = cover[i * 4], cAll = max(cT, cover[i * 4 + 1]);
    /* near the crotch the legs part: the front fades out sooner than the seat */
    const fade = lerp(sstep(y0, y0 + .06, y), sstep(y0, y0 + .015, y), back);
    let nr = r; const th = samp(H, f, s), tv = samp(V, f, s);
    if (th > nr) nr += (th - nr) * cAll * fade;
    if (tv > nr) nr += (tv - nr) * cT * loose * back * fade;
    if (nr > r) { const k = nr / r; P[i * 3] = x * k; P[i * 3 + 2] = c + z * k }
    if (y < waistY) skirt[i] = round(127 * cT * sstep(waistY, waistY - .07, y) * lerp(.6, 1, back));
  }
  return skirt;
}

function vertexNormals(P, tri, nv) {
  const N = new Float32Array(nv * 3);
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
  }
  for (let i = 0; i < nv * 3; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
  return N;
}

/* the left-chest spot for a name tag: centre, and a frame lying on the surface there */
function tagFrame(P, N, J, scf) {
  const c = scf ? [J.shL[0] * .74, J.che[1] + .11, 0] : [J.shL[0] * .42, J.che[1] + .16, 0], r = .035;
  let best = -9, bi = -1;
  for (let i = 0; i < BODY.nv; i++) {
    if (BODY.st[i * BODY_ST + 8] != 0 || BODY.armW[i] > .2) continue;
    const dx = P[i * 3] - c[0], dy = P[i * 3 + 1] - c[1];
    if (dx * dx + dy * dy > r * r) continue;
    if (P[i * 3 + 2] > best) { best = P[i * 3 + 2]; bi = i }
  }
  if (bi < 0) return null;
  const n = scf ? norm([N[bi * 3], N[bi * 3 + 1] * .5, N[bi * 3 + 2]]) : norm([N[bi * 3] * .6, N[bi * 3 + 1] * .4, N[bi * 3 + 2] + .6]), u = norm(cross([0, 1, 0], n)), v = cross(n, u);
  return {c: [c[0], c[1], best], n, u, v};
}

/* a body's vertex array: shared stream + its own stream + shared indices */
function bodyVAO(dyn) {
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  gl.bindBuffer(gl.ARRAY_BUFFER, BODY.stBuf);
  const at = (l, n, t, nm, st_, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, st_, o) };
  at(7, 4, gl.UNSIGNED_BYTE, true, BODY_ST, 0);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, BODY_ST, 4);
  at(2, 4, gl.UNSIGNED_BYTE, true, BODY_ST, 8); at(9, 4, gl.BYTE, false, BODY_ST, 12); at(10, 4, gl.BYTE, false, BODY_ST, 16);
  at(11, 4, gl.UNSIGNED_BYTE, true, BODY_ST, 20); at(12, 4, gl.UNSIGNED_BYTE, true, BODY_ST, 24); at(13, 3, gl.BYTE, false, BODY_ST, 28);
  gl.bindBuffer(gl.ARRAY_BUFFER, dyn);
  at(0, 3, gl.FLOAT, false, BODY_DY, 0); at(1, 4, gl.BYTE, true, BODY_DY, 12); at(3, 4, gl.BYTE, false, BODY_DY, 16); at(4, 4, gl.BYTE, false, BODY_DY, 20);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, BODY.ixBuf);
  gl.bindVertexArray(null); return va;
}
function bodyUpload() {
  /* the triangles that can carry short hair (scalp, beard, moustache, brows): drawn again as shells */
  const {tri, st} = BODY, fur = [], F = i => { const o = i * BODY_ST; return st[o + 8] == 0 && max(st[o + 12] << 24 >> 24, st[o + 13] << 24 >> 24, (st[o + 14] << 24 >> 24) + 2) > -4 || st[o + 22] > 128 };
  for (let t = 0; t < tri.length; t += 3) if (F(tri[t]) || F(tri[t + 1]) || F(tri[t + 2])) fur.push(tri[t], tri[t + 1], tri[t + 2]);
  const all = new Uint16Array(BODY.idx.length + fur.length); all.set(BODY.idx); all.set(fur, BODY.idx.length);
  BODY.fur = [BODY.idx.length, fur.length];
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, BODY.ixBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.STATIC_DRAW);
  BODY.base = buildBody(cleanAp({}));
  BODY.base.key = 'base'; BODY.cache.set(shapeKey(BODY.base.A) + '|' + dressKey(BODY.base.A), BODY.base);
}

/* ---- dual quaternions: the shader skins with them (round shoulders and elbows, no candy wrappers) ---- */
const _dq = new Float32Array(BN * 8);
/* B: the rig's bone matrices (column-major, scaled by the rig's size). Returns the scale. */
function dqOf(B, n = BN) {
  const s0 = hypot(B[0], B[1], B[2]) || 1, o = _dq;
  for (let i = 0; i < n; i++) {
    const m = i * 16, s = hypot(B[m], B[m + 1], B[m + 2]) || 1;
    const r00 = B[m] / s, r10 = B[m + 1] / s, r20 = B[m + 2] / s, r01 = B[m + 4] / s, r11 = B[m + 5] / s, r21 = B[m + 6] / s, r02 = B[m + 8] / s, r12 = B[m + 9] / s, r22 = B[m + 10] / s;
    const tx = B[m + 12] / s0, ty = B[m + 13] / s0, tz = B[m + 14] / s0;
    let x, y, z, w; const tr = r00 + r11 + r22;
    if (tr > 0) { const S = sqrt(tr + 1) * 2; w = .25 * S; x = (r21 - r12) / S; y = (r02 - r20) / S; z = (r10 - r01) / S }
    else if (r00 > r11 && r00 > r22) { const S = sqrt(1 + r00 - r11 - r22) * 2; w = (r21 - r12) / S; x = .25 * S; y = (r01 + r10) / S; z = (r02 + r20) / S }
    else if (r11 > r22) { const S = sqrt(1 + r11 - r00 - r22) * 2; w = (r02 - r20) / S; x = (r01 + r10) / S; y = .25 * S; z = (r12 + r21) / S }
    else { const S = sqrt(1 + r22 - r00 - r11) * 2; w = (r10 - r01) / S; x = (r02 + r20) / S; y = (r12 + r21) / S; z = .25 * S }
    const l = hypot(x, y, z, w) || 1; x /= l; y /= l; z /= l; w /= l;
    const k = i * 8; o[k] = x; o[k + 1] = y; o[k + 2] = z; o[k + 3] = w;
    /* dual part: half the translation times the rotation */
    o[k + 4] = .5 * (w * tx + ty * z - tz * y); o[k + 5] = .5 * (w * ty + tz * x - tx * z); o[k + 6] = .5 * (w * tz + tx * y - ty * x); o[k + 7] = -.5 * (tx * x + ty * y + tz * z);
  }
  return s0;
}
