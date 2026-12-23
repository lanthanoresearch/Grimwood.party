/* ===== Breaking a real branch off a tree =====
   Only the branches the world actually draws (branchesNear / breakBranch in 23-branches) can be taken.
   Press E near one: walk up to it, reach, close the hands round it, pull with visible effort until it
   snaps, and come away holding a stick. Host-authoritative; e.brb is sent to clients for the rig.

   e.brb = {id, g:[x,y,z] grab point, dir:[x,y,z] along the branch, th thickness, ph phase, t time in phase,
            sp:[x,z] where to stand, len seconds of pulling}
   phases: 0 walk to it, 1 reach and grip, 2 pull until it breaks */

const BRK_REACH = 2.6;

/* the nearest branch this person could break off right now, or null */
function branchFor(e) {
  if (e.mon || e.state != 'ok' || e.tool || arms(e) == 0 || e.carry || e.seat) return null;
  const L = branchesNear(add(e.pos, [0, 1.5, 0]), BRK_REACH);
  for (const b of L) {
    const dy = b.pos[1] - e.pos[1];
    if (dy > .95 * sizeOf(e) && dy < 2.05 * sizeOf(e) && b.h < 2.4 * sizeOf(e)) return b;   // (what two raised hands reach)
  }
  return null;
}

/* where to stand: beside the grab point, on our side of the branch, about an arm's length off */
function brkStandPoint(e, b) {
  const d = norm([b.dir[0], 0, b.dir[2]]), n = [-d[2], 0, d[0]];
  const side = (e.pos[0] - b.pos[0]) * n[0] + (e.pos[2] - b.pos[2]) * n[2] >= 0 ? 1 : -1;
  const off = .34 * sizeOf(e);
  return [b.pos[0] + n[0] * side * off - d[0] * .08, b.pos[2] + n[2] * side * off - d[2] * .08];
}

function brkStart(e, b) {
  const th = b.thick || .04;
  /* thicker wood takes longer; strength and two hands help */
  const len = (1.0 + th * 22) / strOf(e) * (arms(e) < 2 ? 1.6 : 1) * (1 + .5 * injuryOf(e));
  e.brb = {id: b.id, g: [...b.pos], dir: [...b.dir], th, ph: 0, t: 0, sp: brkStandPoint(e, b), len};
  e.use = null;
}

function brkStop(e) { e.brb = null }

/* each step while breaking a branch; returns the move input to use instead of the player's */
function brkStep(e, I, dt) {
  const B = e.brb;
  if (e.state != 'ok' || GONE.has(B.id) || e.tool || arms(e) == 0) { brkStop(e); return null }
  /* pushing hard in another direction lets go */
  const wl = hypot(I.mx || 0, I.mz || 0);
  if (wl > .6 && (B.ph > 0 || B.t > .3)) {
    const to = [B.sp[0] - e.pos[0], B.sp[1] - e.pos[2]];
    if (B.ph > 0 || (I.mx * to[0] + I.mz * to[1]) < 0) { brkStop(e); return null }
  }
  B.t += dt;
  const face = () => { e.yaw = dampA(e.yaw, atan2(B.g[0] - e.pos[0], B.g[2] - e.pos[2]), 7, dt) };
  if (B.ph == 0) {
    const dx = B.sp[0] - e.pos[0], dz = B.sp[1] - e.pos[2], d = hypot(dx, dz);
    if (d < .1 || (d < .3 && B.t > .6) || B.t > 4) {
      if (d > .6) { brkStop(e); return null }
      B.ph = 1; B.t = 0;
      return [0, 0];
    }
    if (d < .5) face();
    const s = min(1, d * 2.2) / max(d, 1e-3);
    return [dx * s, dz * s];
  }
  face();
  if (B.ph == 1) {
    /* reach up, hands close round the wood */
    if (B.t > .5) { B.ph = 2; B.t = 0; emit('snd', {n: 'creak', p: B.g}); emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .6}) }
    return [0, 0];
  }
  /* pull: effort sounds, the wood creaks, then it goes */
  const k0 = floor((B.t - dt) / .75), k1 = floor(B.t / .75);
  if (k1 != k0) emit('snd', {n: random() < .6 ? 'grunt' : 'creak', p: random() < .6 ? e.pos : B.g, id: e.id, v: .55});
  if (B.t >= B.len) {
    breakBranch(B.id);
    e.tool = {id: G.nid++, k: 'stick'}; refreshHold(e);
    emit('snd', {n: 'snap', p: B.g, v: 1});
    /* it gives all at once: a step back */
    e.balA = e.yaw + PI; e.bal = (e.bal || 0) + .28 + .25 * min(1, B.th * 12);
    brkStop(e);
  }
  return [0, 0];
}
