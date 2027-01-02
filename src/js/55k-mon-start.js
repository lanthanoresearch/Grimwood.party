/* ===== Where a monster begins (owner message 497): anywhere =====
   It used to begin in one and the same ring, some 300 m out. Now every night draws it anew, for each monster by itself: close by in the dark, a fair
   way off, far out in the woods, or between the people and the first place they have to go to. Nobody is told. The night's own number decides, so every
   device has the same place. Never in their sight or on top of somebody, never on the way out itself, and two of them never in one spot.
   near: as close as it gets to where the people set out (hunt: when it is the one being hunted); gap: between two of them; out: from a way out;
   kinds: [how often of 1, from, to (m)] and what is left over is "between" */
const MSTART = {near: 95, hunt: 160, gap: 70, out: 110, kinds: [[.2, 0, 190], [.28, 190, 350], [.3, 350, 640]], side: 45};
/* s: the night's setup, k: which monster, S: the stages (55-modes modePlan), L: where the others begin. [x, z, kind 0..3] or null */
function monStart(s, k, S, L) {
  const M = MSTART, R = rng(codeSeed(String(s.seed) + (s.mid || '') + 'begin' + k)), low = modeId(s) == 'hunt' ? M.hunt : M.near, maxR = WR - 120;
  const exits = (S || []).filter(x => x.k == 'reach' || x.k == 'board').flatMap(x => x.T.map(t => t.p)), goals = (S && S[0] && S[0].T || []).map(t => t.p).filter(p => p && hypot(p[0], p[2]) > low + 60);
  let u = R(), kind = 3; for (let i = 0; i < 3; i++) { if (u < M.kinds[i][0]) { kind = i; break } u -= M.kinds[i][0] } if (kind == 3 && !goals.length) kind = floor(R() * 3);
  const g = kind == 3 && goals[floor(R() * goals.length)];
  for (let t = 0; t < 220; t++) {
    if (t == 150 && kind) kind = 1;   // (no room there tonight: somewhere in the middle of the woods)
    let x, z;
    if (kind == 3) { const q = lerp(.45, .85, R()), d = hypot(g[0], g[2]), w = (R() - .5) * 2 * M.side; x = g[0] * q - g[2] / d * w; z = g[2] * q + g[0] / d * w }
    else { const [, a, b] = M.kinds[kind], r0 = max(a, low), r = sqrt(lerp(r0 * r0, max(b, r0 + 60) ** 2, R())), y = R() * TAU; x = cos(y) * r; z = sin(y) * r }
    if (hypot(x, z) < low || hypot(x, z) > maxR || exits.some(p => hypot(p[0] - x, p[2] - z) < M.out) || L.some(p => hypot(p[0] - x, p[1] - z) < M.gap)) continue;
    if (t < 190 && hypot(x, z) < 170 && los([0, terrainH(0, 0) + 1.7, 0], [x, terrainH(x, z) + 1.8, z])) continue;   // (not in plain view of where they set out)
    if (spotOK(x, z, 0, t < 150 ? 3 : 1) && (t >= 190 || camClear(x, z))) return [x, z, kind];
  }
  return null;
}
/* a monster that comes back in the middle of a night: as little to be counted on. Out of sight and hearing of whoever is alive, nearer or farther */
function monBack(H) {
  for (let t = 0; t < 160; t++) {
    const a = random() * TAU, r = sqrt(lerp(0, 560 ** 2, random())), o = H.length ? H[floor(random() * H.length)].pos : [0, 0, 0], x = o[0] + cos(a) * r, z = o[2] + sin(a) * r;
    if (!H.some(h => dist2(h.pos, [x, 0, z]) < 130) && hypot(x, z) < WR - 120 && spotOK(x, z)) return [x, z];
  }
  return null;
}
