/* ===== Drawing the layout: props and branches go into the frame's instance batches ===== */
function worldBatches(S, cam, fr, vis, near, list, bk, tp) {
  const pp = {}, pt = {}, ps = {}, stb = [[], [], []], brs = [[], [], [], [], [], []], brT = [[], [], []], brS = [[], [], []];
  for (const c of vis) {
    for (const p of c.props) {
      const T = PT[p.k], d = hypot(p.x - cam[0], p.z - cam[2]);
      if (d > (p.ri ? 75 : T.far == 2 ? Q.R + 40 : T.far ? 240 : 160)) continue;   /* (ri: furniture, inside: from further off only the walls are seen) */
      if (!inFr(fr, p.x, p.y + T.r, p.z, T.r * 2.2)) continue;
      const k_ = T.crag && d > (Q.R > 200 ? 90 : 55) ? p.k + '~' : p.mk || p.k; (pp[k_] || (pp[k_] = [])).push(p);
    }
    if (c.d < 60 && c.stb) for (const b of c.stb) if (!lobGlade(b.base[0], b.base[2]) && hypot(b.base[0] - cam[0], b.base[2] - cam[2]) < 45) stb[b.kind].push(b);
    if (c.d < 150) for (const b of c.br) {
      const d = hypot(b.base[0] - cam[0], b.base[2] - cam[2]);
      if (d > 85 || lobGlade(b.base[0], b.base[2]) || !inFr(fr, b.base[0], b.base[1], b.base[2], b.len)) continue;
      brs[b.kind * 2 + (d > 24 ? 1 : 0)].push(b);
    }
  }
  for (const c of near) {
    if (tp) {
      for (const p of c.props) if (hypot(p.x - tp[0], p.z - tp[2]) < 26) (pt[p.mk || p.k] || (pt[p.mk || p.k] = [])).push(p);
      for (const b of c.br) if (!lobGlade(b.base[0], b.base[2]) && hypot(b.base[0] - tp[0], b.base[2] - tp[2]) < 16) brT[b.kind].push(b);
    }
    if (!bk) {   /* while the sun is the light (dusk), static things still go in the per-frame map */
      for (const p of c.props) if (hypot(p.x - sunFoc[0], p.z - sunFoc[2]) < 45) (ps[p.mk || p.k] || (ps[p.mk || p.k] = [])).push(p);
      for (const b of c.br) if (hypot(b.base[0] - sunFoc[0], b.base[2] - sunFoc[2]) < 40) brS[b.kind].push(b);
    }
  }
  rimBatches(vis, cam, fr, list);   /* the face of the cliff at the end of the world (21b-rim) */
  const P_ = a => () => { for (const p of a) push(p.x, p.y, p.z, 1, p.q, 1, 1, 1, p.k == 'car' || p.k == 'carFlip' ? ((p.x * .37 + p.z * .113) % 1 + 1) % 1 : .4) };   /* (each old car its own colour) */
  const B_ = a => () => { for (const b of a) push(b.base[0], b.base[1], b.base[2], 1, brkBent(b) || b.q, b.len, b.len, b.len, b.sd) };
  for (const k in pp) list(propMesh(k), P_(pp[k]));
  for (const k in pt) list(propMesh(k), P_(pt[k]), { ts: 1 });
  for (const k in ps) list(propMesh(k), P_(ps[k]), { sh: 1 });
  fieldFarBatch(cam, fr, vis, S.warm, list);   /* corn too far off for its plants (20b) */
  holeBatch(list, cam, fr);   /* the shafts of wells, and pits (22h) */
  /* bridges (22b-spans) */
  const far_ = S => hypot(S.x - cam[0], S.z - cam[2]) > S.hl + 22;
  spanBatch(list, S => hypot(S.x - cam[0], S.z - cam[2]) < 190 && inFr(fr, S.x, S.y0, S.z, S.hl + 3), {}, far_);
  if (HEAPS.length) { heapBatch(list, P => hypot(P.x - cam[0], P.z - cam[2]) < 130 && inFr(fr, P.x, P.y + .5, P.z, 7), {}); if (tp) heapBatch(list, P => hypot(P.x - tp[0], P.z - tp[2]) < 26, { ts: 1 }); if (!bk) heapBatch(list, P => hypot(P.x - sunFoc[0], P.z - sunFoc[2]) < 45, { sh: 1 }) }   /* what the creature broke (88g) */
  if (SPDEB.length) { debrisBatch(list, {}); if (tp) debrisBatch(list, { ts: 1 }) }
  if (tp) spanBatch(list, S => hypot(S.x - tp[0], S.z - tp[2]) < S.hl + 24, { ts: 1 }, () => 1);
  if (!bk) spanBatch(list, S => hypot(S.x - sunFoc[0], S.z - sunFoc[2]) < 50, { sh: 1 }, () => 1);
  stb.forEach((a, k) => a.length && list(MS.brs[k], B_(a)));
  brs.forEach((a, i) => a.length && list(MS.br[i >> 1][i & 1], B_(a)));
  brT.forEach((a, k) => a.length && list(MS.br[k][1], B_(a), { ts: 1 }));
  brS.forEach((a, k) => a.length && list(MS.br[k][1], B_(a), { sh: 1 }));
}
/* colour of the mist banks in the chasm: lit by the moon at night, by the sunset at dusk */
function mistC() {
  const f = env.fogC, k = env.dk, s = WX.sk;/* as dark as the sky it lies under (31-weather) */
  return [(f[0] * 1.5 + .004 * k) * s, (f[1] * 1.5 + .006 * k) * s, (f[2] * 1.5 + .01 * k) * s];
}
