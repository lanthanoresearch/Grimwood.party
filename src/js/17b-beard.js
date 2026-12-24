/* ===== Beards and moustaches (docs/work/face-wear.md, owner message 148) =====
   Hair like the rest (17-hair): narrow cards of a few coarse hairs each, grown from the skin of this very face. What makes
   it a beard and not a mat: it thins out toward its edges in ones and twos, it is short on the cheeks and grows longer and
   denser down to the chin, neighbours share a direction but not a length, and it runs right up to the lips. A long beard is
   the same beard whose hairs get longer and longer toward the chin and gather in locks, each ending in a point of its own.
   Whatever is worn over the face leaves nothing under it; a long beard comes out below a bandana.
   B, H, HF: the head (headShape, headProxy, headFacts); grow: one strand (buildHair). Adds to strands. */
function* growBeard(A, B, H, HF, bd, {rnd, few, grow, strands}) {
  const V = HUM.cpu.vtx, W = HUMV / 4, f = new Float32Array(V.buffer, V.byteOffset, HUM.nv * W), k = faceCloth(A), F = OUTF.F || (yield* humFactsG()), long = bd == 3;
  /* where this face's lips are, and its chin */
  let my = 0, n = 0, mx = 0, chinZ = -9, chinY = 9; const lo = HUMLAND.chinY;
  for (let i = 0; i < HUM.nv; i++) {
    if (HF.mat[i]) continue; const x = abs(H.P[i * 3]), y = H.P[i * 3 + 1];
    if (HF.lips[i] > .8) { my += y - f[i * W + 1]; n++; mx = max(mx, x) }
    if (x < .02 && abs(y - lo - .010) < .010) chinZ = max(chinZ, H.P[i * 3 + 2]);
    if (x < .012 && y < lo + .02 && y > lo - .03 && H.P[i * 3 + 2] > .09) chinY = min(chinY, y);
  }
  yield;
  const mouthY = HUMLAND.mouthY + my / max(1, n), mw = min(mx, .029), noseY = B.land[1]; if (chinY > lo + .015) chinY = lo;
  /* what is worn over it (14g, 14d) */
  const under = new Uint8Array(HUM.nv); if ((A.f | 0) && k != 1) { const c = yield* headCover({...A, hat: 0, ol: 0}); if (c && c.under) under.set(c.under) }
  const cloth = k == 1 ? yield* clothFieldOf(F, 1) : null, tuck = faceClothKey(A);
  const hid = p => { if (!cloth) return false; const a = atan2(p[0], p[2] - FC.z); return p[1] < bandTop(a) + .002 && p[1] > bandHem(a, tuck) - .001 };
  /* where it grows, and how surely: metres inside its edge. The moustache joins it */
  /* (the face's own field tells how far outside the beard a place is, but inside it stops at 4 mm: so how far in is measured
     here, over the skin. The mouth is no edge: the beard runs right up to the lips) */
  const U = new Uint8Array(HUM.nv); for (let i = 0; i < HUM.nv; i++) U[i] = HF.beard[i] > -.0004 || HF.mous[i] > .5 || HF.lips[i] > .1 || HF.mat[i] || abs(f[i * W]) < .034 && abs(f[i * W + 1] - HUMLAND.mouthY) < .013 && f[i * W + 2] > .08 ? 1 : 0;
  const D = bd == 1 ? null : yield* covDepth(F, U, .03);
  const field = i => {
    if (V[i * HUMV + 40] > 24 || V[i * HUMV + 17] > 12 || under[i]) return -1;
    const m = (HF.mous[i] - .5) * .016; return bd == 1 ? m : HF.beard[i] > -.0004 ? max(D[i], m) : max(HF.beard[i], m);
  };
  /* on the red of the lips nothing grows; below 0 inside it */
  const lipD = p => hypot(p[0] / mw, (p[1] - mouthY) / (p[1] > mouthY ? .0066 : .0080)) - 1;
  const roots = yield* scatter(B, field, round((bd == 1 ? 850 : 5200) * few), rnd, -.0035);
  yield;
  /* the locks of a long beard: where each hangs from and where its point is */
  const locks = []; if (long) for (let i = 0; i < 34; i++) {
    const t = (i + .5 + (rnd() - .5) * .9) / 34 * 2 - 1, x = t * .052, dep = rnd(), mid = 1 - pow(abs(t), 1.7);
    locks.push({x, dep, tip: [x * .46 + (rnd() - .5) * .010, chinY - (A.sc ? .008 : .020) - (.016 + .062 * mid) * (A.sc ? .3 : 1) /* (tucked into a scarf) */ * (.72 + .5 * rnd()), chinZ - .004 - .020 * dep - .16 * abs(x)], ph: rnd() * 6});
  }
  let lap = 0;
  const tang = (v, m) => { const t = sub(v, mul(m, dot(v, m))); return len(t) > .05 ? norm(t) : norm(v) };
  for (const R of roots) {
    if ((++lap & 15) == 0) yield;
    const {p, n: m} = R, ax = abs(p[0]), sx = p[0] < 0 ? -1 : 1, lp = lipD(p); if (lp < .02 || p[2] < .03 && p[1] < chinY + .012 || hid(p) && !long) continue;
    const a = atan2(ax, p[2] - B.land[3]), up = p[1] > mouthY && ax < mw + .006 && p[1] < noseY - .004, wob = n3(p[0] * 90, p[1] * 90, p[2] * 90) * .5;
    if (p[1] < noseY - .112 || bd == 1 && !up) continue;
    /* thinner toward every edge: the cheek, the ear, the throat; a little bare beside the soul patch under the lip */
    const e = R.f + wob * .010, ck = smooth(-.0035, .013, e), side = smooth(1.42, 1.18, a + wob * .3), thr = smooth(noseY - .112, noseY - .088, p[1]), soul = 1 - .62 * bellAt(p[1] - (mouthY - .0125), .0055) * smooth(.004, .010, ax) * smooth(.026, .016, ax);
    const dens = up ? smooth(-.0035, .004, e) * (.55 + .45 * smooth(.0, .003, ax)) : ck * ck * side * thr * soul; if (rnd() > dens * 1.05 + .02 * side) continue;
    const chin = smooth(mouthY - .008, chinY + .010, p[1]) * smooth(.062, .026, ax), hem = up ? 1 : .35 + .65 * ck * side;
    let L, dir, lift, o = {ph: rnd() * 6.28, jit: .30, curl: .16, face: 1}, seg = 3, w = .0030, nn = m;
    if (up) {/* out from the middle and down over the lip, never into the mouth; it runs on into the beard past the corners */
      dir = tang([sx * (.35 + ax * 36), -1, .1], m); lift = .30; L = .0095 + .004 * rnd() + (bd > 1 ? .22 : .12) * max(0, ax - .010); w = .0027;
      if (ax < mw - .003) L = min(L, max(.004, (p[1] - mouthY - .0012 - .0015 * rnd()) / max(.35, -dir[1])));
    } else {
      dir = tang([sx * (.10 - .35 * chin) + (rnd() - .5) * .35, -1, .16 + .2 * chin], m); lift = .34 + .3 * chin; L = lerp(.0085, .0130, chin) * hem * (.62 + .76 * rnd());
      if (m[1] < -.55) dir = norm(add(dir, [0, -.5, .35]));
    }
    if (long && !up) {
      /* longer the nearer the chin; from there it hangs in its lock */
      const gw = smooth(mouthY - .012, chinY + .012, p[1] + wob * .012) * smooth(.060, .030, ax + wob * .02);
      if (gw > .04) {
        const near = locks.reduce((b, l) => { const d = abs(l.x - p[0]) + .02 * abs(l.dep - clamp((chinZ - p[2]) / .04)) + rnd() * .004; return d < b[0] ? [d, l] : b }, [9, locks[0]])[1];
        const to = add(near.tip, [(rnd() - .5) * .006, (rnd() - .3) * .014 * (1 + rnd()), (rnd() - .5) * .006]), full = dist(p, to);
        L = lerp(L * 1.15, full * (.72 + .32 * rnd()), gw * gw); seg = gw > .4 ? 8 : 5; dir = norm(add(mul(dir, 1), [0, -.4, .25])); lift = .30;
        o = {ph: near.ph, to, curl: .10, jit: .10, fwd: 1, zmax: chinZ + .013, fall: .6}; w = lerp(.0030, .0056, gw);
        nn = norm([m[0] * .8 + (rnd() - .5) * .5, 0, .6 + .4 * gw]);   // (under the chin the skin faces down: cards laid flat to it made a shelf)
      }
    }
    let pts = grow(p, m, dir, L, seg, lift, .0004 + .0010 * rnd(), o);
    /* no hair of the beard lies across the mouth */
    if (!up && !long && pts.some(q => lipD(q) < 0 && q[2] > p[2])) continue;
    if (cloth) {/* what comes out below a bandana, from behind it */
      const y = q => bandHem(atan2(q[0], q[2] - FC.z), tuck); let i = 0; if (hid(p)) { while (i < pts.length && pts[i][1] > y(pts[i]) + .008) i++; if (i > pts.length - 2) continue; pts = pts.slice(max(0, i - 1)) }
      for (const q of pts) if (hid(q) || q[1] < y(q) + .002) { const [b, s, r] = fcInv(...q), lim = fcAt(cloth, b, max(s, y(q))) - .009; if (r > lim) { const g = lim / r; q[0] *= g; q[2] = FC.z + (q[2] - FC.z) * g } }
    }
    /* a card shows a strip of the strands' picture, so a hair of a beard is coarser than one of the head; some are turned a little out of the
       skin's plane, so they do not lie like scales */
    const u0 = .06 + rnd() * .5, tw = (rnd() - .5) * 1.1, sd = norm(cross(dir, nn)); nn = norm(add(nn, mul(sd, tw)));
    strands.push({pts, n: nn, w: w / few ** .7 * (.7 + .6 * rnd()) * (.55 + .45 * hem), col: rnd() < .3 ? 0 : 1, ao: .8 + .2 * rnd(), skin: 0, c: 'beard', u0, u1: u0 + (long && seg > 3 ? .42 : .22), deep: 1});
  }
}
