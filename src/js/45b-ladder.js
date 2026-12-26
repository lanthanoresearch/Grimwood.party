/* ===== Ladders (owner: towers with ladders must be climbable) =====
   Every prop whose mesh has a ladder says where it is in its own frame: PT[k].ladder.
     ub         the ladder's sideways place in the prop frame (0 = its middle)
     wb, wt     its distance from the prop's middle at the foot and at the top
     y0, y1     the height it starts and ends at above the prop's base
     off        how far a body stands out from the rungs (+w)
     exTop      [u, w] where someone steps off at the top
     exBot      [u, w] where someone steps off at the foot
   The body follows that line; forward (W / up on a stick / up on pad) climbs, back climbs down; at either end it
   steps off by itself onto the platform or the ground. The host moves the body, and e.lad goes over the wire with
   packEnt so every page sees the same person on the rungs. */
function ladderSpec(P) { const T = PT[P.k]; return T && T.ladder ? T.ladder : null; }

/* where a climber's body is at height h along the ladder (world space) */
function ladderPos(P, L, h) {
  const span = max(.001, L.y1 - L.y0), t = clamp((h - L.y0) / span, 0, 1);
  const u = L.ub, w = lerp(L.wb, L.wt, t) + L.off;
  const [x, z] = pW(P, u, w);
  return [x, P.y + h, z];
}

/* the ladder this person can take hold of right now (at its foot, or up on its top landing), or null */
function ladderFor(e) {
  if (e.mon || e.lad || e.ov || e.seat || e.wsw || e.state != 'ok' || !e.ground) return null;
  const y = e.pos[1], lx = sin(e.look), lz = cos(e.look);
  let best = null, bd = 1.35;
  for (const P of propsAt(e.pos[0], e.pos[2])) {
    const L = ladderSpec(P); if (!L) continue;
    const [u, w] = pL(P, e.pos[0], e.pos[2]);
    const topY = P.y + L.y1, botY = P.y + L.y0;
    let dir = 0, d = 1e9, to = null;
    if (y > topY - 1.05 && y < topY + 1.25 && abs(u - L.ub) < 1.05 && abs(w - L.exTop[1]) < 1.05) {
      dir = -1; d = hypot(u - L.exTop[0], w - L.exTop[1]); to = pW(P, L.ub, L.wt);
    } else if (y < botY + L.y1 * .5 && y > botY - 1.2 && abs(u - L.ub) < 1.1 && abs(w - (L.wb + L.off)) < 1.35) {
      dir = 1; d = hypot(u - L.ub, w - (L.wb + L.off)); to = pW(P, L.ub, L.wb);
    } else continue;
    /* look at it, or stand close enough that looking is not needed */
    const dx = to[0] - e.pos[0], dz = to[1] - e.pos[2], D = hypot(dx, dz);
    if (D > .75 && (dx * lx + dz * lz) / D < .1) continue;
    if (d < bd) { bd = d; best = {i: P.id, dir, s: dir > 0 ? 'Climb the ladder' : 'Climb down the ladder'} }
  }
  return best;
}

/* take hold: called by doUse when the pick-up/use button is pressed at a ladder */
function ladStart(e, lad) {
  if (!lad || e.lad || e.mon) return;
  const P = PROPS[lad.i]; const L = P && ladderSpec(P); if (!L) return;
  const dir = lad.dir < 0 ? -1 : 1;
  const h = dir > 0 ? clamp(e.pos[1] - P.y, L.y0 + .06, L.y1 - .35) : L.y1 - .10;
  e.lad = {i: P.id, h, dir, snd: 0};
  e.pos = ladderPos(P, L, h);
  e.vel = [0, 0, 0]; e.wv = [0, 0]; e.ground = true; e.crouch = false; e.prone = false;
  e.aim = false; e.use = null; e.useP = null; e.act = null; e.anim = null; e.seat = null; e.ov = null;
  e.dis = max(e.dis || 0, .25);
  e.yaw = atan2(-P.s, -P.c); e.look = e.yaw;
  emit('snd', {n: 'cloth', p: e.pos, id: e.id, v: .55});
}

/* step off at the top or the foot, onto something solid */
function ladderOff(e, P, L, top) {
  e.lad = null;
  if (top) {
    const [x, z] = pW(P, L.exTop[0], L.exTop[1]);
    const gy = surf(x, z, P.y + L.y1 + .3);
    e.pos = [x, max(gy, P.y + L.y1), z];
    e.yaw = P.yaw; e.ground = true;
  } else {
    const [x, z] = pW(P, L.exBot[0], L.exBot[1]);
    e.pos = [x, surf(x, z, P.y + .6), z];
    e.yaw = atan2(-P.s, -P.c); e.ground = true;
  }
  e.vel = [0, 0, 0]; e.wv = [0, 0]; e.crouch = false; e.prone = false; e.sf = undefined;
  e.dis = max(e.dis || 0, .28); e.land = max(e.land || 0, .18);
  emit('snd', {n: 'step', p: e.pos, id: e.id, v: .45});
}

/* let go in the middle (hit, knocked out, killed): the body falls normally */
function ladDrop(e) {
  if (!e.lad) return;
  e.lad = null; e.ground = false; e.vel = [0, 0, 0]; e.wv = [0, 0]; e.fallY = e.pos[1];
}

/* one frame on the rungs: returns true while it owns the body */
function ladderStep(e, I, wx, wz, dt) {
  const L0 = e.lad; const P = PROPS[L0.i]; const L = P && ladderSpec(P);
  if (!L) { e.lad = null; return false }
  if (e.state != 'ok' || e.life <= 0 || e.fl > .75 || e.prone || e.wsw) { ladDrop(e); return false }
  const nx = P.s, nz = P.c;                                   /* outward from the ladder face */
  const inp = I.fw != null ? I.fw : -(wx * nx + wz * nz);    /* W / forward climbs up, S / back climbs down */
  const up = clamp(+inp || 0, -1, 1);
  const sp = 1.8;
  let h = L0.h + up * sp * dt;
  h = clamp(h, L.y0, L.y1);
  /* at the ends: keep going a moment and step off; no input stays put */
  if (h >= L.y1 - .0005 && up > 0) { L0.h = L.y1; e.pos = ladderPos(P, L, L0.h); ladderOff(e, P, L, 1); return true }
  if (h <= L.y0 + .0005 && up < 0) { L0.h = L.y0; e.pos = ladderPos(P, L, L0.h); ladderOff(e, P, L, 0); return true }
  const moved = abs(h - L0.h);
  L0.h = h; L0.dir = up < -.05 ? -1 : up > .05 ? 1 : L0.dir;
  e.pos = ladderPos(P, L, h);
  e.vel = [0, 0, 0]; e.wv = [0, 0]; e.walk = 0; e.ground = true; e.crouch = false; e.prone = false;
  e.yaw = dampA(e.yaw, atan2(-P.s, -P.c), 14, dt);
  L0.snd = (L0.snd || 0) + moved;
  if (L0.snd > .85) { L0.snd = 0; emit('snd', {n: 'cloth', p: e.pos, id: e.id, v: .28}) }
  return true;
}

/* over the wire: which ladder and how high (the body's place comes with the usual position) */
const packLad = e => e.lad ? [e.lad.i, r2(e.lad.h)] : 0;
function unpackLad(e, w) {
  if (!w) { e.lad = null; return }
  const P = PROPS[w[0]]; if (!P || !ladderSpec(P)) { e.lad = null; return }
  e.lad = {i: P.id, h: w[1] || 0, dir: 1};
}

/* climbing is quiet */
{ const f = noiseOf; noiseOf = e => e.lad ? 2 : f(e) }
