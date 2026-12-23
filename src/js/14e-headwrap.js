/* ===== What wraps the head fits the head (docs/work/gear.md, owner message 104) =====
   Hats, masks, the sack and the hood are solids shaped by hand (14-kit kitPrims). A real face is not a solid: noses,
   lips, brows, chins and ears came out through them. So each shape that wraps the head (q.wr) also gets a layer of its
   own cloth made on the head itself, wherever the shape was meant to cover it: over the nose it follows the nose, and
   where the solid stands clear of the head the layer lies hidden inside it. What is under a layer is what is cut away
   from the head (14d-cover headCover), so the two always agree. Things that only sit on a face (glasses, tubes) do not
   cover it and cut nothing. */
/* thickness of each layer: hats over masks, masks over their straps */
const wrapT = q => q.shell ? .011 : q.mat == 9 || q.strap ? .0035 : q.mat == 5 || q.mat == 15 ? .008 : .0055;
/* is point p of the head (already moved to where the shapes were made) one that shape q covers? It is when q reaches
   that direction from the middle of the head, up to a third of the way in: a nose stands that far out of a sack */
function wrapHas(q, pr, p) {
  const zc = -.015, dz = p[2] - zc;
  if (q.mask && abs(atan2(p[0], dz)) > 1.3) return false;   // a mask's edge runs down in front of the ears
  if (q.wr) { const a = abs(atan2(p[0], dz)); if (p[1] < q.wr - .014 * smooth(.5, 1.4, a)) return false }   // a hat's lower edge: above the brow, lower at the sides and the back
  /* its holes: the eyes of a mask, the open front of a hood */
  for (const s of pr) if (s.sub && !!s.open == !!q.shell && sdPrim(s, p[0], p[1], p[2]) < .004) return false;
  for (let k = 1; k > .64; k -= .07) if (sdPrim(q, p[0] * k, p[1], zc + dz * k) < 0) return true;
  return false;
}
/* for each wrapping shape's cloth: which of the body's vertices it covers. [{mat, t, on}], shapes of one cloth together */
function* wrapSets(F, pr, A) {
  const L = [], u8 = HUM.cpu.vtx, Q_ = pr.filter(q => q.wr != null);
  for (const q of Q_) { const t = wrapT(q); let s = L.find(s => s.mat == q.mat && s.t == t); if (!s) L.push(s = {mat: q.mat, t, on: new Uint8Array(F.nv), q: []}); s.q.push(q) }
  for (let i = 0; i < F.nv; i++) {
    if ((i & 127) == 0) yield;
    if (F.P[i * 3 + 1] < HUMNECK - .03 || F.head[i] + F.neck[i] < .5 || u8[i * HUMV + 16]) continue;   // (the eyes are not under it: they look out)
    const p = kitUnwarp(F.P[i * 3], F.P[i * 3 + 1], F.P[i * 3 + 2]);
    if (A && faceCloth(A) == 3 && F.P[i * 3 + 1] < 1.697 && F.P[i * 3 + 2] > .05) continue;   // (a hat's layer never hangs into a sack's eye holes: the sack is what is under it there)
    for (const s of L) if (s.q.some(q => wrapHas(q, pr, p))) s.on[i] = 1;
  }
  return L;
}
/* the layers, as raw vertices to put with the shapes' own (14-kit sdfGen); null if nothing wraps the head */
function* headWrap(pr, fine, A) {
  if (!pr.some(q => q.wr != null)) return null;
  const F = OUTF.F || (yield* humFactsG()); if (!F) return null;
  const S = yield* wrapSets(F, pr, A), o = obNew(), [a, m] = HUM.lods[fine ? 0 : 1], all = HUM.cpu.idx, T = [];
  for (let t = a; t < a + m; t += 3) if (S.some(s => s.on[all[t]])) T.push(all[t], all[t + 1], all[t + 2]);
  yield;
  for (const s of S) { yield* bodyLayer(o, F, T, i => s.on[i] ? s.t : 0, {mat: s.mat, smooth: 10, rim: .3}); yield }
  return o.mat.length ? obBytes(o) : null;
}
