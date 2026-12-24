/* ===== What clothes cover is not drawn (docs/work/gear.md, owner message 104) =====
   Skin (or the shirt and trousers painted on the body) can only come through a garment if it is there. So every look
   gets its own cut of the body:
   - each garment says which of the body's vertices lie under it (o.under: 14b bodyLayer and scarfMesh, 14c tentMesh;
     hats, hoods and masks: headCover);
   - how deep under it each one is: the distance along the body to the nearest opening (cuff, hem, neckline, eye hole);
   - deeper than a margin, the body's triangles are left out of its index lists, at every level of detail;
   - inside the margin, where an opening can be looked into, the body stays but is drawn in under the cloth (COV_T) and
     counts as lying behind it (COV_B, depth only: 13-charshader), so even in a deep stride it cannot come out.
   A look's clothes and its cut body are always used together (wornFor); until both are built someone keeps what they
   wore before, or the plain body in its shirt and trousers. The covered parts keep an index list of their own: with a
   limb lost or a body in pieces their inside is drawn (12-human drawChars), so a stump is never hollow. */
const COV_T = .04, COV_B = .2;      // full tuck (metres) and full depth offset for a cover byte of 255
const COV = {bodies: new Map(), heads: new Map(), jobs: new Map(), dl: Infinity};
const covLate = () => performance.now() > COV.dl;

/* the body's vertices and the lengths of its edges, once: flat lists of neighbours (cached on F) */
function covEdges(F) {
  if (F.adj) return F.adj;
  const L = HUM.lods[0], T = HUM.cpu.idx.subarray(L[0], L[0] + L[1]), nv = F.nv, at = new Int32Array(nv + 1);
  for (const v of T) at[v + 1] += 2;
  for (let i = 0; i < nv; i++) at[i + 1] += at[i];
  const to = new Int32Array(at[nv]), len_ = new Float32Array(at[nv]), fill = at.slice(0, nv), P = F.P;
  for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = T[t + k]; for (const b of [T[t + (k + 1) % 3], T[t + (k + 2) % 3]]) { len_[fill[a]] = hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); to[fill[a]++] = b }
  }
  return F.adj = {at, to, len: len_};
}
/* how deep under the cloth each covered vertex is: metres along the body from the nearest uncovered one (0: not covered),
   up to far. Buckets of 4 mm, nearest first. */
function* covDepth(F, under, far) {
  const {at, to, len: L} = covEdges(F), D = new Float32Array(F.nv).fill(9), W = .004, B = Array.from({length: ceil(far / W) + 1}, () => []);
  for (let i = 0; i < F.nv; i++) if (!under[i]) D[i] = 0;
  for (let i = 0; i < F.nv; i++) if (!under[i]) for (let q = at[i]; q < at[i + 1]; q++) if (under[to[q]]) { B[0].push(i); break }
  for (let b = 0; b < B.length; b++) {
    if (outLate() || covLate()) yield;
    for (let n = 0; n < B[b].length; n++) {
      const i = B[b][n], d = D[i]; if (floor(d / W) != b) continue;
      for (let q = at[i]; q < at[i + 1]; q++) { const j = to[q], e = d + L[q]; if (e < D[j] - 1e-6) { D[j] = e; const k = floor(e / W); if (k < B.length) B[k].push(j) } }
    }
  }
  return D;
}
/* a garment's cover: per vertex how far to draw the body in (tk), how far back it counts (bk), and whether it is gone
   (cut). The coarse garments are made of big triangles whose edges end a little before the fine ones': more margin */
/* by kind (1 close-fitting, 2 hanging loose from the shoulders, 3 a coat's skirt or a loose vest, 4 the neck in a
   scarf, 5 a vest's straps, lying flat on the shoulders): the margin inside an opening, the
   tuck, and how far back it counts (the body, the arms). The loose ones can be looked up into as far as they go, so
   nothing is cut there: but an arm flung up under a poncho moves far from where the cloth hangs, so it counts far back (a
   coat's skirt lies on the thighs whatever they do, 13b-hang) */
const COV_M = [0, .16, 9, 9, 9, 9], COV_K = [0, .022, .03, .022, .01, .002], COV_D = [[0, 0], [.075, .04], [.18, .18], [.1, .1], [.05, .04], [.05, .04]];
function* coverGen(F, under, fine) {
  const D = yield* covDepth(F, under, .3), nv = F.nv, tk = new Uint8Array(nv), bk = new Uint8Array(nv), cut = new Uint8Array(nv), s = fine ? 0 : .03;
  for (let i = 0; i < nv; i++) {
    const u = under[i]; if (!u) continue;
    const d = max(0, D[i] - s), /* arms are thin; and drawn in between the legs the body would turn inside out */
      thin = (F.arm[i] > .5 ? .7 : 1) * smooth(.03, .13, hypot(F.P[i * 3], (F.P[i * 3 + 1] - .86) * .8)) * (1 - smooth(.03, .25, F.hand[i])),   // (nor a wrist: the hand joins on there)
      /* under a cape an arm comes out from under it as soon as it is raised, elbow first; the cloth is held off the arm
         as it moves (13b-hang), so from a little below the shoulder down the sleeve stays whole and where it is: drawn
         in and counted far back, it looked cut open at the elbow */
      own = u == 2 && F.arm[i] > .5 ? smooth(.36, .5, F.aT[i]) : 0;
    tk[i] = 255 * smooth(0, .035, d) * COV_K[u] * thin * (1 - own) / COV_T; bk[i] = 255 * smooth(0, .012, d) * lerp(COV_D[u][F.arm[i] > .5 ? 1 : 0], .012, own) / COV_B; cut[i] = d > COV_M[u] ? 1 : 0;
  }
  return {tk, bk, cut, ...(window.__FIT ? {under: under.slice()} : {})};
}

/* ---------- hats, hoods and masks ----------
   What each of them covers of the head, and the cloth that covers it: 14e-headwrap (wrapSets). */
const headKey = A => [A.f | 0, A.hat | 0, ghHood(A) ? 1 : 0, A.helm ? 1 : 0].join();
const hasHeadKit = A => (A.f | 0) > 0 || (A.hat | 0) > 0;
/* kitWarp the other way: from the head to where its parts were shaped */
function kitUnwarp(x, y, z) {
  const e = HUMLAND ? HUMLAND.eyeY : 1.672, qy = y > e ? e + (y - e) / .9 : y, h = smooth(HUMNECK, HUMNECK + .1, qy);
  return [x / (1 - .07 * h), qy - KIT_D[1], (z - KIT_ZF) / KIT_ZS + KIT_ZF - KIT_D[2]];
}
function* headCover(A) {
  const F = OUTF.F || (yield* humFactsG()), pr = kitPrims({...A, hair: 0, beard: 0}), nv = F.nv, under = new Uint8Array(nv); if (!pr.some(q => q.wr != null)) return null;
  for (const s of yield* wrapSets(F, pr)) for (let i = 0; i < nv; i++) if (s.on[i]) under[i] = 1;
  const D = yield* covDepth(F, under, .06), tk = new Uint8Array(nv), bk = new Uint8Array(nv), cut = new Uint8Array(nv);
  for (let i = 0; i < nv; i++) { if (!under[i]) continue; const d = D[i]; tk[i] = 255 * smooth(.002, .02, d) * .01 / COV_T; /* the throat counts further back: a chin on the chest bends it out through a hood's front */ bk[i] = 255 * smooth(0, .006, d) * lerp(.05, .02, smooth(1.52, 1.56, F.P[i * 3 + 1])) / COV_B; cut[i] = d > .022 ? 1 : 0 }
  return {tk, bk, cut};
}

/* ---------- the cut body of a look ---------- */
/* the levels of detail a fine outfit (near) and a coarse one (far) are drawn with */
const COV_LOD = [[1, 3], [0, 2]];
function* cutBody(c, h, fine) {
  const nv = HUM.nv, V = new Uint8Array(nv * 4), [l0, l1] = COV_LOD[fine], lods = [], inner = [], all = HUM.cpu.idx;
  for (let i = 0; i < nv; i++) { V[i * 4] = max(c ? c.tk[i] : 0, h ? h.tk[i] : 0); V[i * 4 + 1] = max(c ? c.bk[i] : 0, h ? h.bk[i] : 0) }
  let n = 0; for (let l = l0; l <= l1; l++) n += HUM.lods[l][1];
  const ix = new Uint16Array(n), rest = new Uint16Array(n); let k = 0;
  for (let l = l0; l <= l1; l++) {
    if (covLate()) yield;
    const [o, m] = HUM.lods[l], k0 = k; let r = 0;
    for (let t = o; t < o + m; t += 3) {
      const a = all[t], b = all[t + 1], d = all[t + 2];
      /* gone when all of it is deep under the same thing (far off, a head keeps its face: one triangle spans an eye hole) */
      if (c && c.cut[a] && c.cut[b] && c.cut[d] || h && l < 2 && h.cut[a] && h.cut[b] && h.cut[d]) { rest[r++] = a; rest[r++] = b; rest[r++] = d }
      else { ix[k++] = a; ix[k++] = b; ix[k++] = d }
    }
    lods[l] = [k0, k - k0]; inner[l] = [k, r]; ix.set(rest.subarray(0, r), k); k += r;
  }
  yield;
  const va = gl.createVertexArray(), cb = gl.createBuffer(), ib = gl.createBuffer(), [vb, mb] = VAOBUF.get(HUM.va) || [];
  VAOBUF.set(va, [cb, ib]);           // only its own two buffers go with it: the rest is the body's
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); charAttr(); gl.bindBuffer(gl.ARRAY_BUFFER, mb); morphAttr();
  gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.enableVertexAttribArray(12); gl.vertexAttribPointer(12, 2, gl.UNSIGNED_BYTE, true, 4, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix.subarray(0, k), gl.STATIC_DRAW); gl.bindVertexArray(null);
  return {va, lods, inner, l0, l1, ...(window.__FIT ? {cpu: {V, ix: ix.slice(0, k)}} : {})};
}
/* the cut body for outfit mesh o (null: none) and head things of A, or null if it is still being built */
function cutBodyOf(A, o, fine) {
  const hk = hasHeadKit(A) ? headKey(A) : '', k = (o ? outfitKey(A) : '') + '|' + hk + '|' + fine, b = COV.bodies.get(k);
  if (b) { b.used = KITQ.fr; return b }
  const g = function* () {
    let h = null;
    if (hk) { h = COV.heads.get(hk); if (h === undefined) { h = yield* headCover(A); covPut(COV.heads, hk, h, 24) } }
    const r = yield* cutBody(o && o.cov, h, fine); r.o = o; r.used = KITQ.fr; return r;
  };
  if (KITQ.now || window.__T && !window.__KITLAZY) { COV.dl = OUTF.dl = Infinity; const q = g(); let r; while (!(r = q.next()).done); covPut(COV.bodies, k, r.value, 28); return r.value }
  if (!COV.jobs.has(k)) COV.jobs.set(k, g());
  return null;
}
function covPut(C, k, v, most) {
  C.set(k, v); if (C.size <= most) return;
  let f = null, u = Infinity; for (const [q, x] of C) if (q != k && ((x && x.used) || 0) < u) { u = (x && x.used) || 0; f = q }
  const x = C.get(f); if (x && x.va) { delVAO(x.va); x.gone = 1 } C.delete(f);
}
/* what e wears and the body to draw under it: {o: outfit mesh or null, b: cut body}. The fine pair near the camera once
   both are ready, else the coarse one, else what they wore until now, else null (the whole body, dressed as it is) */
function wornFor(e, A, near) {
  if (!HUM || !HUM.cpu) return null;
  const wear = hasOutfit(A), head = hasHeadKit(A); if (!wear && !head) return e._wn = null;
  for (const n of near ? [1, 0] : [0]) {
    const o = wear ? outfitFor(A, n) : null; if (wear && (!o || !o.n)) continue;
    /* outfitFor gives the coarse mesh while the fine one is being built */
    const fine = wear ? (o === OUTF.near.get(outfitKey(A)) ? 1 : 0) : n, b = cutBodyOf(A, o, fine); if (b) return e._wn = {o, b};
  }
  const w = e._wn; if (w && !w.b.gone && !(w.o && w.o.gone)) return w;
  return e._wn = null;
}
/* is everything A wears built as it is drawn from close by: the clothes, the body cut to them, what is on the head and the
   hair? What is not is asked for, before anything else that waits (OUTF.ask: outfitPump). In the woods everybody's clothes have
   long been made when you see them; the menu and the portraits showed people before theirs were, in a shirt with a ragged
   neck, and a cloak or a coat came seconds later, on a phone half a minute (owner message 246) */
function dressed(A) {
  if (!HUM || !HUM.cpu) return true;
  const kit = kitHas(A), wear = hasOutfit(A), k = wear ? outfitKey(A) : '';
  if (wear && !OUTF.near.has(k)) { OUTF.ask = k; OUTF.askT = KITQ.fr; if (!outfitFor(A, 2)) return false }
  return (!wear && !hasHeadKit(A) || !!cutBodyOf(A, wear ? OUTF.near.get(k) : null, 1)) && kit;
}
/* builds asked-for cut bodies for up to ms milliseconds (from kitPump) */
function coverPump(ms) {
  if (!HUM || !HUM.cpu || !COV.jobs.size) return;
  COV.dl = OUTF.dl = performance.now() + ms;
  for (const [k, g] of COV.jobs) { let r; do r = g.next(); while (!r.done && !covLate()); if (r.done) { covPut(COV.bodies, k, r.value, 28); COV.jobs.delete(k) } if (covLate()) break }
  COV.dl = OUTF.dl = Infinity;
}
function coverReset() { for (const b of COV.bodies.values()) { delVAO(b.va); b.gone = 1 } COV.bodies.clear(); COV.heads.clear(); COV.jobs.clear() }
