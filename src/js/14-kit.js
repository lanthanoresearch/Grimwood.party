/* Kit: everything a person wears on the head and neck that is not painted on the body by the shader
   (hats, hood, hockey and gas masks, glasses, goggles, sack, long hair and ponytail, long beard, scarf),
   plus the distance-field mesher that turns these parts (and the monster) into skinned meshes. */

/* how far a point is from a part, in metres. A part pressed flat (a strap, a brim) reads far too near from its sides
   (sdPrim is only right in sign there), and a mask's strap gave its colour to the hat over it: so by how fast it changes */
function primDist(q, p) {
  const d = sdPrim(q, p[0], p[1], p[2]); if (!q.s || min(q.s[0], q.s[1], q.s[2]) > .3) return d;
  const e = .002, g = hypot(sdPrim(q, p[0] + e, p[1], p[2]) - d, sdPrim(q, p[0], p[1] + e, p[2]) - d, sdPrim(q, p[0], p[1], p[2] + e) - d) / e;
  return d / max(g, .04);
}
/* distance-field parts -> a skinned mesh in the character vertex layout (HUMV) */
function sdfMesh(pr, res, warp, A) { const g = sdfGen(pr, res, warp, A); let r; while (!(r = g.next()).done); return r.value }
/* the same, in slices: kitPump runs it a few milliseconds a frame */
function* sdfGen(pr, res, warp, A) {   // A: the look, for the cloth over its face (14g)
  const [v, ix] = pr.some(q => !q.sub) ? yield* netsGen(pr, res) : [[], []], n = v.length, B = new ArrayBuffer(n * HUMV), f = new Float32Array(B), i8 = new Int8Array(B), u8 = new Uint8Array(B);
  yield;
  const ht_ = warp && A && (A.hat | 0) == 3, op = pr.find(q => q.open), add_ = pr.filter(q => !q.sub), w = new Float32Array(BN), FW = HUMV / 4;
  for (let i = 0; i < n; i++) {
    if ((i & 31) == 31) yield;
    const p = v[i], N = sdN(pr, p); let best = 9, mat = 0, own = null; w.fill(9);
    for (const q of add_) { let d = primDist(q, p); if (q.shell) { const o = sdPrim(op, p[0], p[1], p[2]); d = o < .004 ? max(.003, abs(o)) : abs(d) }   /* (at the rim of a hood's opening what really lies there counts first, but the rim is the hood's: a mask some way behind it gave it a white fringe) */  if (d < best) { best = d; mat = q.mat; own = q } if (d < w[q.bone]) w[q.bone] = d }
    for (const q of pr) if (q.sub && q.mat == 12 && sdPrim(q, p[0], p[1], p[2]) < .004) mat = 12;
    /* a hat's crown is a ball: what of it lies under the hat's lower edge goes well inside the head (at the back of a
       flatter skull it came out as a patch of felt below the rim) */
    if (own && own.wr) { const k = 1 - .3 * smooth(own.wr - .026, own.wr - .036, p[1]); p[0] *= k; p[2] = -.015 + (p[2] + .015) * k }
    const s = []; for (let k = 0; k < BN; k++) if (w[k] < 9) s.push([exp(-(w[k] - best) / .016), k]); s.sort((a, b) => b[0] - a[0]); let t = 0; for (let k = 0; k < 4; k++) t += s[k] ? s[k][0] : 0;
    /* cloth folds on fabric parts */
    if (mat == 1 || mat == 7) { const F = (x, y, z) => .0035 * (n3(x * 7 + 3, y * 13 + z * 5, z * 9) * .6 + n3(x * 15, y * 26 + x * 9, z * 17 + 5) * .4); const d0 = F(...p), e = .004, G_ = [F(p[0] + e, p[1], p[2]) - d0, F(p[0], p[1] + e, p[2]) - d0, F(p[0], p[1], p[2] + e) - d0]; const gn = dot(G_, N); const M_ = norm([0, 1, 2].map(k => N[k] - (G_[k] - gn * N[k]) / e * .9)); for (let k = 0; k < 3; k++) { p[k] += N[k] * d0; N[k] = M_[k] } }
    const ao = clamp(.35 + .65 * sdAll(pr, p[0] + N[0] * .045, p[1] + N[1] * .045, p[2] + N[2] * .045) / .045);
    if (warp) warp(p, N);
    f[i * FW] = p[0]; f[i * FW + 1] = p[1]; f[i * FW + 2] = p[2]; const o = i * HUMV;
    for (let k = 0; k < 3; k++) i8[o + 12 + k] = N[k] * 127; i8[o + 15] = ao * 127; u8[o + 16] = mat; u8[o + 19] = 255;
    let sum = 0; for (let k = 0; k < 4; k++) { const q = s[k] ? round(s[k][0] / t * 255) : 0; u8[o + 20 + k] = q; sum += q; u8[o + 24 + k] = s[k] ? s[k][1] : 0 } u8[o + 20] += 255 - sum;
  }
  /* hats and masks: with the layers that fit them to the head (14e-headwrap) */
  const ex = [warp ? yield* headWrap(pr, res < .009, A) : null, A ? yield* faceClothMesh(A, res < .009) : null].filter(x => x), N_ = ex.reduce((s, x) => s + x.n, n), M_ = ex.reduce((s, x) => s + x.ix.length, ix.length);
  let V = u8, mor = null; if (ex.length) { V = new Uint8Array(N_ * HUMV); V.set(u8); mor = new Uint8Array(N_ * 30); let k = n; for (const x of ex) { V.set(x.u8, k * HUMV); mor.set(x.mor, k * 30); k += x.n } }
  if (ht_ && mor) yield* hoodFollows(f, u8, V, mor, n);
  const big = N_ > 65535, idx = big ? new Uint32Array(M_) : new Uint16Array(M_);
  for (let i = 0; i < ix.length; i++) { idx[i] = ix[i]; if ((i & 65535) == 65535) yield }
  { let k = n, j = ix.length; for (const x of ex) { for (const i of x.ix) idx[j++] = i + k; k += x.n; yield } }
  yield;
  return {va: charVAO(V, idx, mor), n: M_, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, ...(window.__FIT ? {cpu: {u8: V, idx, mor}} : {})};
}

/* a hood's skirt lies on the neck and the shoulders: it stays there when the head turns, and grows and shrinks with them
   (moving with the head alone, it dipped into the chest and the shirt showed through) */
function* hoodFollows(f, u8, V, mor, n) {
  const F = OUTF.F || (yield* humFactsG()); if (!F) return;
  const G_ = yield* skinPoints(F), m = new Int16Array(mor.buffer), FW = HUMV / 4;
  for (let i = 0; i < n; i++) {
    const y = f[i * FW + 1], o = i * HUMV; if (u8[o + 16] != 1 || y > 1.59) continue;
    if ((i & 15) == 0 && outLate()) yield;
    const r = clothSkin(G_, [f[i * FW], y, f[i * FW + 2]], smooth(1.50, 1.59, y)); if (!r) continue;
    let sum = 0; for (let a = 0; a < 4; a++) { const w = r.s[a] ? round(r.s[a][1] / r.tw * 255) : 0; V[o + 20 + a] = w; sum += w; V[o + 24 + a] = r.s[a] ? r.s[a][0] : 0 } V[o + 20] += 255 - sum;
    const k = smooth(1.59, 1.56, y); for (let a = 0; a < 15; a++) m[i * 15 + a] = round(r.M[a] * k);
  }
}
/* The old sculpted head was built around a head joint 2.65 cm lower and 5 cm further back; these parts
   were shaped for it. Moving them onto the real head keeps their fit. */
const KIT_D = [0, -.0265, .0497], KIT_ZF = .146, KIT_ZS = .94;
const kitMap = v => [v[0] + KIT_D[0], v[1] + KIT_D[1], KIT_ZF + (v[2] + KIT_D[2] - KIT_ZF) * KIT_ZS];
/* the real skull is narrower and flatter on top than the old one: squeeze what sits above the neck */
function kitWarp(p, N) {
  const q = kitMap(p), e = HUMLAND ? HUMLAND.eyeY : 1.672, h = smooth(HUMNECK, HUMNECK + .1, q[1]), sx = 1 - .07 * h;
  let sy = 1; if (q[1] > e) { sy = .9; q[1] = e + (q[1] - e) * sy }
  q[0] *= sx; p[0] = q[0]; p[1] = q[1]; p[2] = q[2];
  const n = norm([N[0] / sx, N[1] / sy, N[2] / KIT_ZS]); N[0] = n[0]; N[1] = n[1]; N[2] = n[2];
}

function kitPrims(A) {
  const {p, c, m} = prims(), H = 4, fc = A.f | 0, ht = A.hat | 0;
  /* the scarf is no longer part of the head kit: it is built on the neck and chest (14b-outfit scarfMesh) */
  /* hair and beards are not kit: they are grown on the head (17-hair.js) */
  /* faces */
  /* (a bandana, a balaclava and a sack are cloth laid over the head: 14g-face-cloth.js) */
  if (fc == 2) { c([0, 1.712, .028], [0, 1.645, .034], .083, .062, H, 13, .004, {wr: 0, mask: 1, s: [.93, 1.06, 1.06]}); c([0, 1.69, .103], [0, 1.66, .108], .012, .013, H, 13, .02); m([.0325, 1.7, .125], [.0335, 1.6985, .08], .0155, .0165, H, 13, .003, {sub: 1, s: [1.08, .8, 1]}); c([0, 1.728, -.02], [0, 1.728, -.02], .0935, .0935, H, 14, .002, {wr: 0, strap: 1, s: [.91, .13, 1.05]})/* (over the ears) */ }
  if (fc == 3) { c([0, 1.705, .03], [0, 1.64, .04], .081, .066, H, 14, .006, {wr: 0, mask: 1, s: [.93, 1, 1.02]}); m([.0335, 1.702, .098], [.0345, 1.7015, .106], .0265, .0265, H, 14, .004); m([.0335, 1.702, .110], [.0335, 1.702, .110], .0215, .0215, H, 12, .001, {s: [1, 1, .32]}); c([0, 1.645, .09], [0, 1.628, .135], .032, .026, H, 14, .014); m([.046, 1.632, .085], [.092, 1.612, .112], .026, .03, H, 14, .01); m([.085, 1.615, .109], [.105, 1.606, .117], .0335, .0335, H, 15, .002); c([0, 1.73, -.02], [0, 1.73, -.02], .0935, .0935, H, 14, .002, {wr: 0, strap: 1, s: [.91, .12, 1.05]}) }
  if (fc == 5 || fc == 6 || fc == 8) { const r = fc == 5 ? .0215 : .0235; m([.0335, 1.6985, .108], [.0335, 1.6985, .108], r, r, H, 12, .001, {s: [1, .82, .26]}); m([.0145, 1.7155, .108], [.053, 1.7155, .105], .0026, .0026, H, 11, .001); m([.056, 1.706, .104], [.089, 1.704, .002], .0026, .0026, H, 11, .001); m([0, 1.704, .113], [.014, 1.706, .110], .0026, .0026, H, 11, .001) }
  if (fc == 7) { m([.0335, 1.701, .082], [.0345, 1.7, .104], .0275, .0265, H, 14, .004); m([.0335, 1.701, .106], [.0335, 1.701, .106], .0225, .0225, H, 12, .001, {s: [1, 1, .3]}); c([0, 1.703, -.018], [0, 1.703, -.018], .0945, .0945, H, 9, .002, {wr: 0, s: [.9, .12, 1.06]}) }
  /* (a mask ends under the hat's edge: it stands further out than the hat does, and came through its front) */
  if (HAT_WR[ht]) for (const q of p) if (q.mask) q.top = HAT_WR[ht] + .008; else if (q.strap) q.ra = q.rb = .086;   // (and its strap runs inside the hat)
  /* (straps run under a hood or a low hat, where nobody sees them) */
  if (ht == 3 || HAT_WR[ht] < 1.74) for (let i = p.length; i--;) if (p[i].strap) p.splice(i, 1);
  /* hats */
  const big = fc == 9 ? 1.12 : 1;
  if (ht == 1) { c([0, 1.742, -.010], [0, 1.770, -.022], .099 * big, .088 * big, H, 5, .004, {wr: 1.722, s: [.9, 1, 1.04]}); c([0, 1.732, -.018], [0, 1.744, -.012], .1045 * big, .1045 * big, H, 5, .006, {wr: 1.722, s: [.9, .35, 1.04]}) }
  if (ht == 2 || ht == 8) { const back = ht == 8 ? -1 : 1; c([0, 1.748, -.010], [0, 1.766, -.018], .098 * big, .088 * big, H, 5, .004, {wr: 1.735, s: [.9, 1, 1.04]}); c([0, 1.748, back * .066 - .01], [0, 1.738, back * .142 - .01], .061, .05, H, 5, .01, {s: [1.05, .12, 1]}) }
  if (ht == 4) { c([0, 1.765, -.014], [0, 1.805, -.016], .094 * big, .076 * big, H, 5, .006, {wr: 1.75, s: [.9, 1, 1.06]}); c([0, 1.752, -.012], [0, 1.752, -.012], .165, .165, H, 5, .012, {s: [.95, .075, 1.06]}); c([0, 1.768, -.014], [0, 1.768, -.014], .0985 * big, .0985 * big, H, 9, .002, {s: [.9, .14, 1.06]}) }
  if (ht == 5) { c([0, 1.748, -.012], [0, 1.768, -.02], .103 * big, .094 * big, H, 5, .006, {wr: 1.732, s: [.9, 1, 1.04]}); c([-.046, 1.759, .086], [.046, 1.759, .086], .029, .029, H, 6, .012, {s: [1, 1.05, .6]}); /* ear flaps: flat fur-lined slabs lying on the ears, under the crown's rim */m([.094, 1.722, -.024], [.090, 1.652, -.012], .036, .027, H, 6, .014, {s: [.36, 1, 1]}); c([0, 1.71, -.095], [0, 1.66, -.095], .045, .04, H, 6, .02) }
  if (ht == 6) { c([0, 1.765, -.012], [0, 1.772, -.014], .107 * big, .104 * big, H, 15, .004, {wr: 1.742, s: [.9, .92, 1.1]}); c([0, 1.748, .0], [0, 1.748, .0], .122, .122, H, 15, .004, {s: [.9, .07, 1.16]}); c([0, 1.85, -.07], [0, 1.855, .05], .014, .014, H, 15, .01); c([0, 1.79, .098], [0, 1.79, .122], .021, .024, H, 11, .003) }
  if (ht == 7) { c([0, 1.762, -.012], [0, 1.79, -.014], .1 * big, .088 * big, H, 5, .006, {wr: 1.738, s: [.9, .9, 1.05]}); c([0, 1.755, -.01], [0, 1.72, -.008], .108, .135, H, 5, .006, {s: [.93, .4, 1.04]}) }
  if (ht == 3) { const n = p.length; c([0, 1.72, -.03], [0, 1.70, -.035], .113 * big, .111 * big, H, 1, .004, {wr: 0, shell: 1, s: [.93, 1.06, 1.06]}); A.sc ? c([0, 1.66, -.03], [0, 1.60, -.026], .092, .076, H, 1, .03, {wr: 0, shell: 1}) /* (drawn in by a scarf, and ends inside it) */ : c([0, 1.66, -.03], [0, 1.54, -.03], .092, .112, H, 1, .03, {wr: 0, shell: 1}); c([0, 1.69, .115], [0, 1.59, .115], fc == 3 || fc == 9 ? .092 : .078, .074, H, 1, .012, {sub: 1, open: 1, s: [.97, fc == 2 || fc == 9 ? .8 : .66, 1.5]}); const hd = p.splice(n); p.unshift(...hd) }
  return p;
}
/* Each look's kit is built twice: a coarse mesh (cheap: a few hundredths of a second, about 7,000 triangles) that is
   drawn beyond a few metres, in shadows and while the fine one is not ready yet, and the fine one (up to ~50,000
   triangles on high, half a second or more to build on a phone) for close up. Building every fine kit when a night
   starts stalled the start by seconds on phones, and a person joining mid-night stalled every page; the fine ones
   are now built a few milliseconds a frame (kitPump, from draw) for people near the camera. */
const kitCache = new Map(), kitCacheC = new Map(), KITQ = {jobs: new Map(), lo: new Map(), now: 0, fr: 0};
const kitKey = A => [A.f, A.hat, ghHood(A) ? 1 : (A.hat | 0) == 3 && A.sc ? 2 : 0, faceClothKey(A)].join();
/* is anything of the kit there at all */
const kitAny = (A, pr) => faceCloth(A) > 0 || pr.some(q => !q.sub);
/* a ghillie suit without a hat pulls its hood over the head: hair goes under it (14b-outfit) */
const ghHood = A => (A.ol | 0) == 2 && !(A.hat | 0);
const kitRes = () => Q === QUAL.high ? .0042 : Q === QUAL.med ? .0050 : .0062, KIT_RESC = .0105;
function kitPut(C, k, m) {
  m.used = KITQ.fr; C.set(k, m);
  /* full: the one drawn longest ago goes. (It was the first one made: in a long night with people coming and going
     that was someone still there, whose kit was then made again at once, in the middle of a frame.) */
  if (C.size > 24) { let f = null, u = Infinity; for (const [q, o] of C) if (q != k && o.used < u) { u = o.used; f = q } const o = C.get(f); delVAO(o.va); C.delete(f) }
}
/* the fine kit, built now if it is not there yet */
function kitOf(A) {
  const k = kitKey(A);
  let m = kitCache.get(k);
  if (!m) { const pr = kitPrims(A); m = kitAny(A, pr) ? sdfMesh(pr, kitRes(), kitWarp, A) : {n: 0}; kitPut(kitCache, k, m); KITQ.jobs.delete(k) }
  m.used = KITQ.fr; return m;
}
/* the coarse kit */
function kitLo(A) {
  const k = kitKey(A);
  let m = kitCacheC.get(k);
  if (!m) { const pr = kitPrims(A); m = kitAny(A, pr) ? sdfMesh(pr, KIT_RESC, kitWarp, A) : {n: 0}; kitPut(kitCacheC, k, m); KITQ.lo.delete(k) }
  m.used = KITQ.fr; return m;
}
/* someone arriving in the middle of a night: their coarse kit is built a few milliseconds a frame (kitPump), not all
   at once (a tenth of a second or more on a phone, for every page in the night), and they are not drawn until it is
   ready (kitWait), a moment after they appear */
function kitSoon(A) {
  const k = kitKey(A);
  if (kitCacheC.has(k)) return;
  if (window.__T && !window.__KITLAZY) { kitLo(A); return }
  if (!KITQ.lo.has(k)) KITQ.lo.set(k, {A: {...A}});
}
const kitWait = A => KITQ.lo.size > 0 && KITQ.lo.has(kitKey(A));
/* the fine kit is ready (or there is none for this look); if not, it is asked for (a portrait waits for it) */
function kitHas(A) {
  const k = kitKey(A);
  /* (hair and kit are made side by side; without the body's model there is no head to grow hair on, so none to wait for) */
  const hair = !HUM || !!hairFor(A);
  if (kitCache.has(k)) return hair;
  if (window.__T && !window.__KITLAZY) { kitOf(A); return hair }
  if (!KITQ.jobs.has(k)) KITQ.jobs.set(k, {A: {...A}});
  return false;
}
/* what to draw: near the camera the fine kit once it is built (asked for here), else the coarse one. KITQ.now (a
   portrait, kept as a picture: the fine one at any distance, made ready first by kitHas) and the test harness
   (window.__T without __KITLAZY) take the fine one at once. */
function kitFor(A, near) {
  if (!near && !KITQ.now) return kitLo(A);
  const k = kitKey(A), m = kitCache.get(k);
  if (m) { m.used = KITQ.fr; return m }
  if (KITQ.now || window.__T && !window.__KITLAZY) return kitOf(A);
  if (!KITQ.jobs.has(k)) KITQ.jobs.set(k, {A: {...A}});
  return kitLo(A);
}
/* builds asked-for kits for up to ms milliseconds: first the coarse kits of people who just arrived (they are not
   drawn until theirs is ready), then the fine ones. The builders (sdfGen) stop often enough that a step is a small
   part of the budget, even on a phone. */
function kitPump(ms) {
  const t0 = performance.now(); KITQ.fr++;
  outfitPump(ms * .5); coverPump(ms * .3); hairPump(ms * .5); OUTF.dl = t0 + ms;   // (the head layers' builder looks at it: 14b outLate)
  for (const [J, C, res] of [[KITQ.lo, kitCacheC, KIT_RESC], [KITQ.jobs, kitCache, 0]]) for (const [k, j] of J) {
    if (C.has(k)) { J.delete(k); continue }
    if (!j.g) { const pr = kitPrims(j.A); if (!kitAny(j.A, pr)) { kitPut(C, k, {n: 0}); J.delete(k); continue } j.g = sdfGen(pr, res || kitRes(), kitWarp, j.A) }
    let r;
    do r = j.g.next(); while (!r.done && performance.now() - t0 < ms);
    if (r.done) { kitPut(C, k, r.value); J.delete(k) }
    if (performance.now() - t0 >= ms) break;
  }
  OUTF.dl = Infinity;
}
/* a new quality: drop what was built for the old one */
function kitReset() { kitCache.clear(); kitCacheC.clear(); KITQ.jobs.clear(); KITQ.lo.clear(); outfitReset(); coverReset(); hairReset() }
