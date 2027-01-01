/* ===== Each monster comes its own way (docs/work/mon-ai.md; owner message 401) =====
   One mind moves all of them on foot (50-ai). Here is what is not the same in each: how it closes in on somebody it knows of, and lying in
   wait. Measured by scripts/measure-mon-ai.mjs.
   CLOSING IN. Rested, and knowing where somebody was a moment ago, it used to stroll about at 45 to 70 metres from them for half a
   minute: too far to begin, too near to go and look. Now it comes: the Beast at a run, the Pale One round to a side, the Skinwalker at a walk,
   which gives it the time to change. On easy nights they all walk, and are heard and seen coming.
   LYING IN WAIT. The Beast does not only charge: when somebody is on the move it goes where they are going, gets down behind a
   thick trunk and keeps still until they are close. Whoever lights it up, or passes at a distance, spoils it. */
const MWAY = {
  near: 42,                   // metres: from here on it is its usual prowl
  wait: [.3, .4, .45, .3],    // how often the Beast lies in wait instead of going straight in [Easy .. Brutal]
  spring: [7.5, 9, 11, 12],   // how near they come before it jumps up
  long: [15, 20],             // seconds it waits at most
  again: 35,                  // and before it does so again
  heavy: [1, .3, .7, 0],      // how much each likes to throw rocks at a group first: the Beast by strength, the Pale One rather comes from above
  /* how long each rests between two attacks, times 50-ai's sc [Easy .. Brutal]: this makes the four about equally dangerous. The Pale One, quick and with
     the best ears, killed nearly everybody on normal nights, the Skinwalker nobody on easy ones. (The Shrike on foot; in the air: 53h SKA.rest) */
  pace: [[1, 1.1, 3, 1], [1.2, 1.7, 4, 1], [.6, .85, 1.3, 1], [1, 1, 1, 1]]
};
/* closer to somebody it knows of, far off: true, this step is done */
function wayNear(m, A, I, K, tp, d) {
  if (A.rest > 0 || d < MWAY.near || d > 120 || K.q == 0) return false; const k = hardOf(m), t = mtypeOf(m), a = atan2(tp[0] - m.pos[0], tp[2] - m.pos[2]) + (t == 1 ? A.dir * .5 * smooth(34, 60, d) : 0), l = t == 1 ? min(d, 24) : d;
  go(m, I, l < d ? [m.pos[0] + sin(a) * l, tp[1], m.pos[2] + cos(a) * l] : tp, k > 0 && (t != 2 || d > 70 || k > 2) ? 1 : 0, 3); A.wy = atan2(I.mx, I.mz); A.wp = 0; A.why = 'near'; return true;
}
/* the Skinwalker does not charge the moment it knows of somebody: out of their sight it thinks of changing first (53f skinWants, a moment later).
   It did so only by luck before: nobody ever saw it come as a person the first time */
const waySly = (m, A) => isSkin(m) && !!skinCan(m, A);
/* the buildings round c it could look into: cabins, barns, the farmhouse. It went over every bush and never through a door: whoever sat still in a cabin was
   never found. easy nights: only some of them */
function wayHouses(m, c, R) {
  const O = []; for (let i = 0; i < 9; i++) { const a = i * PI / 4, q = i ? R * .7 : 0, r = structNear(c[0] + sin(a) * q, c[2] + cos(a) * q, max(14, R * .5)); if (r && HOUSE[r.t] && !O.includes(r)) O.push(r) }
  return O.filter(() => hardOf(m) || r01() < .4).map(r => [r.x, r.h + .1, r.z]);
}
/* where to get down: behind a trunk as thick as it can get, beside the way they are going, and nearer to it than to them */
function waySpot(m, A, h, K, tp) {
  const v = hypot(K.v[0], K.v[2]); if (v < .7) return null; const u = [K.v[0] / v, 0, K.v[2] / v], c = madd(tp, u, clamp(v * 7, 15, 26)); let b = null, bs = 1e9;
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 2 + i * .8; treesNear(c[0] + sin(a) * r, c[2] + cos(a) * r, t => {
    if (t.r < .26 || t.H < 5 || worldAvoid(t.x, t.z) || A.bad && A.bad.get('t' + t.x + ',' + t.z) > G.t) return; const x = t.x - tp[0], z = t.z - tp[2], on = x * u[0] + z * u[2], off = abs(x * u[2] - z * u[0]), D = hypot(t.x - m.pos[0], t.z - m.pos[2]); if (on < 11 || off > 8 || D / 7 > on / v + 2) return;
    const s = abs(off - 3.5) + D * .25 - min(t.r, .6) * 6; if (s < bs) { bs = s; b = t } }) }
  return b;
}
function wayHide(m, A, set, h, K, tp, d) {
  if (mtypeOf(m) || d < 17 || d > 48 || K.q != 2 || A.hdT > G.t || m.tool || h.state != 'ok' || r01() > MWAY.wait[hardOf(m)]) return false; A.hdT = G.t + 8; const t = waySpot(m, A, h, K, tp); if (!t) return false;
  A.hdT = G.t + MWAY.again; set('hide', {hd: t, hdE: lerp(...MWAY.long, r01())}); return true;
}
/* (50-ai, its mode 'hide') */
function wayWait(m, A, I, H, h, K, tp, d, set) {
  const t = A.hd, k = hardOf(m), seen = o => { const q = A.know.get(o.id); return q && q.q > 0 && G.t - q.t < 1.2 }, N = H.filter(seen).map(o => [dist(o.pos, m.pos), o]).sort((a, b) => a[0] - b[0])[0]; A.why = 'hide'; if (!t || m.pow > 0) I.q = 1;
  /* near enough, or found out: now */
  if (N && (N[0] < MWAY.spring[k] || N[0] < 24 && (G.t - m.hitT < 1 || N[1].aim && senseSee(N[1], m) > .2))) { A.tg = N[1].id; A.sel = G.t + 7; A.rest = 0; set('strike', {pl: G.t}); if (k > 0 && r01() < .5) I.roar = 1; return }
  if (!t || A.mt > A.hdE + 6 || G.t - K.t > 9 || K.q == 2 && d > 60) { set('prowl', {rest: min(A.rest, 1)}); return }
  const a = atan2(t.x - tp[0], t.z - tp[2]), P = [t.x + sin(a) * (t.r + .95), m.pos[1], t.z + cos(a) * (t.r + .95)], D = dist2(P, m.pos); A.wy = a + PI; A.wp = 0;
  if (D > .5) { if (go(m, I, P, D > 5 ? 1 : 0, .3) || A.nogo > G.t - .1) { if (D > 3) { aiBad(A, 't' + t.x + ',' + t.z, 120); set('prowl', {rest: 0}) } } if (D > 4) A.wy = atan2(I.mx, I.mz) } else I.mx = I.mz = 0;
  I.crouch = D < 12 ? 1 : 0;
}
