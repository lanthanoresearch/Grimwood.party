/* ===== Where people start (owner message 474): grouped, spread, or super spread =====
   SET.opt.spr 0: in the line by the overlook, as ever. 1: each on their own, a stone's throw or two from the next (out of sight in the
   woods, within a shout). 2: far apart, all over the middle of the woods. Everybody is in the film of the sunset together; then it goes dark
   for a moment and they stand where they start (92-cutscenes cutCam, as a player's monster does). The places come from the night's seed
   alone, so every device has the same ones, and nobody starts by a monster, in water, in a house or on a slope. */
const SPR = {1: {r0: 14, R: 105, gap: 36}, 2: {r0: 60, R: 430, gap: 125}, mon: 80};
const sprOf = (s = G.setup) => s && s.opt && SPR[s.opt.spr | 0] ? s.opt.spr | 0 : 0;
/* n places for the night s: [x, z, yaw] */
function sprPlaces(s, n) {
  const P = SPR[sprOf(s)], R = rng(codeSeed(String(s.seed || s.mid) + (s.mid || '') + 'apart')), L = [];
  /* where the monsters began (modeStart): not where they are by now, that could differ a little from page to page */
  const M = G.ents.filter(m => m.mon).map(m => m.sp0 || [m.pos[0], m.pos[2]]);
  for (let i = 0; i < n; i++) {
    let b = null, bd = -1;
    for (let t = 0; t < 260; t++) {
      const a = R() * TAU, r = sqrt(R() * (P.R * P.R - P.r0 * P.r0) + P.r0 * P.r0), x = cos(a) * r, z = sin(a) * r, y = R() * TAU;
      if (M.some(m => hypot(m[0] - x, m[1] - z) < SPR.mon) || !spotOK(x, z, 0, 1.2) || surf(x, z, terrainH(x, z) + 3) > terrainH(x, z) + .2) continue;
      let d = 1e9; for (const q of L) d = min(d, hypot(q[0] - x, q[1] - z)); if (d > bd) { bd = d; b = [x, z, y] } if (d >= P.gap) break;
    }
    /* (nowhere dry and level at all: the line by the overlook) */
    L.push(b);
  }
  return L;
}
/* everybody to their own place: once a night, on every device, while the film is dark */
function sprStart() {
  const s = G.setup; if (!s || G.sprS === s) return; G.sprS = s; if (!sprOf(s)) return;
  const H = s.ents.filter(d => !d.mon), L = sprPlaces(s, H.length);
  H.forEach((d, i) => {
    const e = G.ents.find(x => x.id == d.id), q = L[i]; if (!e || !q || e.mon || e.late) return;
    e.pos = [q[0], terrainH(q[0], q[1]), q[1]]; e.yaw = e.look = q[2]; e.vel = [0, 0, 0]; e.ground = true; e.fallY = null; e.sp0 = [q[0], q[1]];
    if (e.rig) { e.rig.first = 1; e.rig.rz = 0 }
    if (typeof NSY != 'undefined' && NSY.A) NSY.A.delete(e.id);
    if (e === G.me) { IN.yaw = e.look; IN.pitch = -.03 }
  });
  if (typeof NSY != 'undefined' && G.host) NSY.full = 1;
}
{ const f = modeIntro; modeIntro = () => { fenced('apart', sprStart); f() } }
/* somebody who comes late starts somewhere by themselves too */
{ const f = lateSpot; let on = 0; lateSpot = () => { if (on || !sprOf()) return f(); on = 1; try { return respawnSpot() } finally { on = 0 } } }
