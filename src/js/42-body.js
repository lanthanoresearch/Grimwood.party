/* ===== Balance, daze, falling down and getting back up =====
   Host-authoritative rules (no DOM, no GL). The visible side of all this is the rig and the active
   ragdoll (11-rig, 41-ragdoll); the screen side is in draw() (85).

   balance  e.bal 0..1+ (how far off-balance), e.balA (world angle it is pushing toward). Over 1 you go down.
   daze     e.dz 0..1.5 (hit strength scaled by how hurt you are); e.daze = min(1, e.dz) is what audio and
            the screen read: shake, blur, double vision, sway, ringing ears, steering that drifts.
   down     e.lie (which way the chest faces, set once the body settles), e.gy/e.go (the frame on the
            ground to get up in), e.gp 0..1 (how far up), e.gf (a failed try, seconds), e.gtr (a trunk to lean on). */

const injuryOf = e => e.mon ? clamp(1 - e.life / (e.maxLife || 900)) : clamp(1 - e.life / maxLife(e));
const footingOf = e => e.mon ? 1.1 : heroStatsOf(e).footing.total / 100 * (e.cold > .4 ? 1 - .28 * min(1, (e.cold - .4) / .6) : 1)/* cold through: 55e */;
/* How easily they trip, slip or turn an ankle: every such rule asks here (owner messages 256, 261). 1: poor footing; about .25 for an average
   man in ordinary shoes; and each point put into footing takes two thirds of what is left, so two points make it something that almost
   never happens. Bare or good shoes, build and a chilled body count through footingOf. */
const slipK = e => e.mon ? 0 : smooth(1.12, .75, footingOf(e)) * pow(.34, max(0, ((e.ap && e.ap.ft) ?? 2) - 2));

/* A knock: s is how hard (0 a brush, .5 a solid hit, 1 enough to put most people down), dir the world
   direction it shoves you (or null). Dazes you in proportion to the blow and to how hurt you already are,
   and knocks you off balance. Returns true if it put you on the ground. */
function jolt(e, s, dir, why = 'hit') {
  if (!alive(e) || s <= 0) return false;
  if (e.mon) {
    /* it is very hard to knock over, but not impossible */
    e.stag = max(e.stag || 0, min(.8, s * .5));
    if (s > 1.3 && e.state == 'ok' && random() < (s - 1.3) * .35) { monTrip(e, dir, 1.4); return true }
    return false;
  }
  const inj = injuryOf(e);
  e.dz = min(1.5, max(e.dz || 0, s * (.45 + 1.05 * inj)) + s * .12);
  if (dir) e.balA = atan2(dir[0], dir[2]);
  else if (e.bal < .05 || e.balA == null) e.balA = e.yaw + PI + (random() - .5);
  e.bal = (e.bal || 0) + s * (1.05 - .12 * (footingOf(e) - 1) * 3) * (1 + .4 * inj);
  if (e.state == 'ok' && (e.bal > 1.15 || s > .95 + .25 * random())) {
    const a = e.balA, d = [sin(a), 0, cos(a)];
    fall(e, why); e.fallK = [d[0] * (1 + s), .25, d[2] * (1 + s)];
    return true;
  }
  return false;
}

/* daze fades: a glancing knock in a few seconds, a heavy one over many; slower lying down bleeding */
function dazeStep(e, dt) {
  const dz = e.dz || 0;
  e.dz = max(0, dz - dt * (.035 + .085 * min(1, dz)) * (bleeding(e) ? .5 : 1) * (e.state == 'down' ? .6 : 1));
  e.daze = min(1, e.dz);
}

/* standing: off-balance steps, the drift of a dazed head, toppling. Returns the (possibly bent) move input */
function balanceStep(e, wx, wz, dt) {
  const dz = e.dz || 0, inj = injuryOf(e), ft = footingOf(e), wl = hypot(wx, wz);
  /* a dazed head keeps tipping you a little */
  if (dz > .18 && e.state == 'ok' && !e.seat) {
    e.bw = (e.bw || 0) + dt * (.6 + random() * .8);
    const sway = (dz - .18) * (dz - .18) * (wl > .2 ? 1.35 : .8) * (1 + inj * .8);
    if (random() < dt * 1.4) { e.balA = (e.balA ?? e.yaw) + (random() - .5) * 2.4; e.bal = (e.bal || 0) + sway * (.25 + random() * .45) }
  }
  /* catching yourself: a step or two */
  const rec = (1.05 + .5 * (ft - 1) * 3) * (1 - .4 * inj) * (1 - .45 * min(1, dz));
  if (e.bal > 0) e.bal = max(0, e.bal - dt * rec * (e.bal > .7 ? .6 : 1));
  if (e.bal > 1 && e.state == 'ok') {
    const a = e.balA, d = [sin(a), 0, cos(a)];
    fall(e, 'stagger'); e.fallK = [d[0] * 1.2, TRIP.down, d[2] * 1.2]; emit('snd', {n: 'grunt', p: e.pos, id: e.id});
    return [0, 0];
  }
  /* staggering: the legs go where the weight goes */
  const st = smooth(.18, .85, e.bal || 0);
  if (st > 0 && e.balA != null) {
    const k = st * (.9 + .9 * e.bal);
    wx = lerp(wx, sin(e.balA) * k, st); wz = lerp(wz, cos(e.balA) * k, st);
  }
  /* steering drifts when the world swims */
  if (dz > .06) {
    const a = min(1, dz) * (.55 * sin(G.t * .63 + (e.seed || 0) * 7) + .3 * sin(G.t * 1.71 + (e.seed || 0) * 3)), c = cos(a), s = sin(a);
    [wx, wz] = [wx * c + wz * s, -wx * s + wz * c];
  }
  return [wx, wz];
}

/* ---------- footing: edges, drops, steps and rough ground ----------
   Nothing snaps the body down a ledge or up a step. moveBody (40-sim) asks how far the ground may fall away
   under a walking body before it is a drop rather than a slope; past that the body steps off into the air
   and comes down under gravity. Landing costs balance in proportion to how hard it was: a curb is a dip of
   the knees, half a metre a catch step, a metre a real stumble with the arms out, two metres usually a
   fall; cliffs are what the fall code is for. */

/* the most the ground may drop away in one step and still be followed as a slope (a 50-degree slope at speed) */
function stepDownMax(e, dt) {
  const hv = hypot(e.vel[0], e.vel[2]);
  return (e.mon ? .1 : .05) + hv * dt * 1.2;
}
/* stepping up onto something higher than a slope would give: the body rises onto it with a vertical
   speed that builds and eases off (a push off the back leg), so the root, the camera and the hips never
   jump. The height being climbed to is remembered (e.liftY) so a layered surface (a bunk, a deck) is still
   found while the body is below it. */
function liftOnto(e, s, dt) {
  const rise = s - e.pos[1];
  if (rise <= .004) { e.pos[1] = s; e.slopeV = rise / dt; e.liftY = null; e.upV = 0; return }
  if (e.liftY == null) stepUp(e, rise);
  e.liftY = s;
  /* aim for a speed that shrinks as the top comes near, reached with a limited push */
  const cap = e.mon ? 5 : 3.2, want = min(cap, rise * 11 + .25), acc = (e.mon ? 70 : 50) * dt;
  e.upV = (e.upV || 0) + clamp(want - (e.upV || 0), -acc * 2, acc);
  const d = min(rise, e.upV * dt);
  e.pos[1] += d; e.slopeV = d / dt;
}
/* stepping up onto something: the legs do the lifting, so the higher the step the more speed it costs */
function stepUp(e, rise) {
  const k = clamp((rise - (e.mon ? .35 : .16)) * (e.mon ? .8 : 1.6), 0, .6);
  if (k > 0) { e.vel[0] *= 1 - k; e.vel[2] *= 1 - k; if (e.wv) { e.wv[0] *= 1 - k * .5; e.wv[1] *= 1 - k * .5 } }
  /* a toe caught on the lip at a run */
  if (!e.mon && rise > .22 && hypot(e.vel[0], e.vel[2]) > 3.8 && e.state == 'ok' && random() < .3 * slipK(e)) {
    e.bal = (e.bal || 0) + .25 + random() * .25; e.balA = atan2(e.vel[0], e.vel[2]);
  }
}
/* coming down on your feet: v is the speed you hit the ground at (m/s) */
function landShock(e, v) {
  if (!(v > 0)) return;
  const edge = e.offEdge; e.offEdge = 0;
  if (e.mon) {
    /* a long drop hurts even the creature (42b-ground) */
    if (fallHurt(e, v)) return;
    /* heavy and sure-footed, but not immune. Every landing goes into its legs (a dip of the haunches that the
       rig draws from e.land, the knuckles taking the weight); a hard one makes it check its stride */
    if (v > 1.6) e.land = max(e.land || 0, clamp((v - 1.4) / 8));
    /* a leap of its own is landed on purpose, also somewhat lower than where it began (owner message 435): deep into its legs and on */
    if (e.lpd && monDrop(e, v) < MFALL.free) { const s = clamp((v - 8) / 20, 0, .35); e.stag = max(e.stag || 0, s * .6); e.vel[0] *= 1 - s * .5; e.vel[2] *= 1 - s * .5 }
    else if (v > 9) { e.stag = max(e.stag || 0, min(.6, (v - 9) / 16)); const k = 1 - min(.45, (v - 9) * .04); e.vel[0] *= k; e.vel[2] *= k }
    /* stepping off a bank or into a hole it did not mean to: a lurch as the weight comes down on a leg that
       was not ready for it, in proportion to the drop (half a metre a stumble, a metre a real lurch) */
    else if (edge && v > 2.2) { const s = clamp((v - 2.2) / 6, 0, .7); monTip(e, s, atan2(e.vel[0], e.vel[2])); e.stag = max(e.stag || 0, s * .45); const k = 1 - s * .35; e.vel[0] *= k; e.vel[2] *= k; if (s > .15) emit('snd', {n: 'mstep', p: e.pos, v: 1, id: e.id}) }
    else if (v > 7) monTip(e, min(.35, (v - 7) / 12), atan2(e.vel[0], e.vel[2]));
    return;
  }
  /* a jump is landed on purpose: only the height dropped below where you took off counts against you */
  const vj = e.jv || 0; e.jv = 0;
  if (e.state != 'ok') return;
  /* the knees take it: how deep the dip goes */
  if (v > 1.4) e.land = max(e.land || 0, clamp((v - 1.2) / 6.5));
  const ve = sqrt(max(0, v * v - vj * vj * .92));
  /* a real fall: from about 2.6 m you go down and get hurt, higher breaks bones or kills (42b-ground) */
  if (fallHurt(e, v)) return;
  /* the legs soak up the speed */
  /* a big drop (a metre and a half and more) all but stops you: the legs fold under it and you come up out of the crouch */
  const hv = hypot(e.vel[0], e.vel[2]), kk = 1 - clamp((v - 2) * .07, 0, .45) - clamp((v - 5) * .18, 0, .35);
  e.vel[0] *= kk; e.vel[2] *= kk;
  /* and the body pitches the way it was going: a deliberate jump is landed on purpose and costs less */
  /* stepping into a hole or off a bank you did not see costs more than a drop you jumped: the weight comes down
     on a leg that was not ready for it (running, the stride carries you through it better) */
  const ft = footingOf(e), s = (edge ? clamp((ve - 1.6) / 5.2, 0, 1.25) * 1.15 * (1 - .3 * smooth(2.5, 5.5, hv)) : clamp((ve - 2.4) / 6.4, 0, 1.25) * .8) * (1.25 - .25 * ft) * (.7 + .3 * min(1, slipK(e) * 2)) * (.85 + .3 * random());
  if (s > .03) {
    const a = hv > .6 ? atan2(e.vel[0], e.vel[2]) : e.yaw + (random() - .5) * 2.4;
    /* add to any balance already lost, pushing the same way */
    const b0 = e.bal || 0, a0 = e.balA ?? a, x = sin(a0) * b0 + sin(a) * s, z = cos(a0) * b0 + cos(a) * s;
    e.bal = hypot(x, z); e.balA = atan2(x, z);
    if (s > .45) emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: min(1, s)});
  }
}
/* rough footing: roots, rocks and logs underfoot nudge the balance a little, more at speed */
function footingStep(e, kind0, dy, dt) {
  if (e.mon || e.state != 'ok' || !e.ground) return;
  const v = hypot(e.vel[0], e.vel[2]); if (v < 1.2) return;
  const rough = (e.kind == 'rock' || e.kind == 'wood' ? 1 : 0) + (e.kind != kind0 ? .8 : 0) + clamp(abs(dy) * 8 - .4, 0, 1.5);
  if (rough > .5 && random() < dt * 3 * rough) {
    const s = (.03 + .07 * random()) * rough * smooth(1.2, 5.5, v) * (.35 + .65 * slipK(e));
    const a = atan2(e.vel[0], e.vel[2]) + (random() - .5) * 2, x = sin(e.balA ?? a) * (e.bal || 0) + sin(a) * s, z = cos(e.balA ?? a) * (e.bal || 0) + cos(a) * s;
    e.bal = hypot(x, z); e.balA = atan2(x, z);
  }
}

/* ---------- on the ground ---------- */
function downReset(e) { e.lie = null; e.gp = 0; e.gf = 0; e.gtry = 0; e.go = null; e.gtr = 0; e.gmk = -1; e.gwait = 0 }

/* the body has settled: which way up, which way along the ground, and anything to lean on */
function downSettle(e) {
  const R = e.rig && e.rig.rag ? e.rig.lieInfo() : null;
  if (R) { e.lie = R.a; e.gy = R.yaw; e.go = [R.pel[0], R.pel[2]] }
  else {
    const k = e.fallK || [0, 0, 0], f = [sin(e.yaw), 0, cos(e.yaw)], fwd = k[0] * f[0] + k[2] * f[2] >= 0;
    e.lie = fwd ? 0 : PI; e.gy = fwd ? e.yaw : e.yaw + PI; e.go = [e.pos[0], e.pos[2]];
  }
  e.lie = round(wrapA(e.lie) * 100) / 100; e.gy = round(wrapA(e.gy) * 100) / 100;
  let tr = null, bd = e.mon ? 2.6 : 1.7;
  treesNear(e.go[0], e.go[1], t => { const d = hypot(t.x - e.go[0], t.z - e.go[1]) - t.r; if (d < bd && t.r > .07) { bd = d; tr = t } });
  e.gtr = tr ? [tr.x, tr.z, tr.r] : 0;
  const inj = injuryOf(e);
  /* getting your breath back: a moment when nothing is wrong, longer dazed or hurt (the HUD shows it, 86b-ground-hud) */
  e.gwait = e.gw0 = e.mon ? .2 : (e.wL != null && e.wd > .3 ? .3 : .8)/* (the cold gets you moving) */ + (e.stun || 0) + min(1, e.dz || 0) * 1.6 + inj * 1.3;
}

/* a hand under the arm (52v helpStart, 52-ask): they are up in a good deal less time than alone, every time. The breath comes back sooner, each
   step of the way is quicker, and a knee that gives is caught: they hang on that arm for a moment instead of going down again. (It was
   half as fast again and no more, and one slip near the end made it slower than getting up alone: 4.9 s against 4.7) */
const HELPUP = {k: 1.8, slip: .35, hang: .3, back: .05};
const helperOf = e => e.helpBy ? G.ents.find(x => x.id == e.helpBy && alive(x) && x.state == 'ok' && dist2(x.pos, e.pos) < 1.6) : null;
/* people on the ground: wait for the head to clear, then push up, maybe fail and go back down */
function downStep(e, I, dt) {
  /* still in the air: the person goes where the body falls (42c-tumble) */
  if (bodyFalls(e, dt)) return;
  slideStep(e, dt);   // (feet gone on a slope: 42b-ground)
  surf.und = .3; moveBody(e, 0, 0, 0, 1, dt); surf.und = null;   // (under a log they are under it: 41-ragdoll logsOver)
  /* in water the current may have the body, or it comes up swimming (46-water-body) */
  if (waterDown(e, I, dt)) return;
  /* hard landings on the body, a try to get up too early (42b-ground) */
  groundStep(e, I, dt);
  const R = e.rig && e.rig.rag;
  if (e.lie == null) {
    /* the body is where the ragdoll put it */
    if (R && G.host) { const p = e.rig.lieInfo().pel; e.pos[0] = damp(e.pos[0], p[0], 8, dt); e.pos[2] = damp(e.pos[2], p[2], 8, dt) }
    if (e.st > .85 && (R ? R.still > .12 || e.st > 2.2 : e.st > 1.2)) downSettle(e);
    return;
  }
  if (!canStand(e) || arms(e) == 0) { if (e.st > 1.5) { setState(e, 'crawl'); downReset(e) } return }
  /* lying in a stream that is shallow enough to stand in, the body still drifts: they get up where it is now, not where it first
     lay (it was dragged back metres in a third of a second) */
  if (R && G.host && !(e.gp > 0) && !(e.gf > 0)) { const p = e.rig.lieInfo().pel; if (dist2(p, [e.go[0], 0, e.go[1]]) > .45) { const w = [e.gwait, e.gw0]; downSettle(e); [e.gwait, e.gw0] = w } }
  /* where the struggle happens */
  e.pos[0] = damp(e.pos[0], e.go[0], 4, dt); e.pos[2] = damp(e.pos[2], e.go[1], 4, dt);
  const help = helperOf(e); e.gwait -= dt * (help ? HELPUP.k : 1);
  const path = getupPath(e.lie, false), tot = path.reduce((s, q) => s + q[1], 0) - path[path.length - 1][1];
  if (e.gf > 0) {/* a failed try: sink back */
    e.gf -= dt; e.gp = max(e.gpF ?? 0, e.gp - dt * .6);
    return;
  }
  if (e.gwait > 0) return;
  /* disconnected: they stay lying there (half way up, they sink back down) until their player is back (94c-leave) */
  if (e.away) { e.gp = max(0, e.gp - dt * .6); e.gmk = -1; return }
  const wl = hypot(I.mx || 0, I.mz || 0), push = e.ai || I.jumpHeld || I.jump || wl > .2 || e.st > 6 + (e.stun || 0);
  const inj = injuryOf(e), dz = min(1, e.dz || 0);
  let vig = (1 - .5 * inj) * (1 - .42 * dz) * (push ? 1 : 0) * (help ? HELPUP.k : 1);
  if (!push) return;
  vig = max(help ? .18 * HELPUP.k : .18, vig);
  /* mashing the button pushes harder, briefly */
  if (I.jump) { e.gmash = .35; emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .4}) }
  e.gmash = max(0, (e.gmash || 0) - dt);
  const g0 = e.gp;
  vig *= clamp(1 + .8 * (footingOf(e) - 1), .75, 1.3);   // sure-footed people are up sooner
  e.gp = min(1, e.gp + dt * vig * (1 + (e.gmash > 0 ? .7 : 0)) / (tot * .8));
  /* the hard parts: getting a knee under you, and standing */
  for (const nm of ['kneel', 'stand']) {
    const i = path.findIndex(q => q[0] == nm); if (i < 0) continue;
    const m = getupMark(path, i);
    if (g0 < m && e.gp >= m && e.gmk < i) {
      e.gmk = i;
      const pf = clamp(dz * .62 + inj * .5 - .18 * (footingOf(e) - 1) * 3 - .14 * (e.gtry || 0), 0, .78) * (e.gtr ? .55 : 1) * (help ? HELPUP.slip : 1);
      if (random() < pf) {
        e.gtry = (e.gtry || 0) + 1; e.gmk = -1; e.gf = help ? HELPUP.hang : .7 + random() * .5;
        /* badly dazed, the whole way back down; otherwise back a step */
        e.gpF = help ? max(0, m - HELPUP.back) : dz > .65 && random() < .4 ? 0 : max(0, getupMark(path, max(0, i - 1)) + .02);
        e.gp = m - .01; emit('snd', {n: random() < .5 ? 'grunt' : 'gasp', p: e.pos, id: e.id});
        return;
      }
    }
  }
  if (e.gp >= 1) standUp(e);
}
function standUp(e) {
  setState(e, 'ok'); e.yaw = e.gy; e.vel = [0, 0, 0]; e.wv = [0, 0]; e.getup = e.mon ? .2 : .35;
  /* still unsteady on your feet */
  if (!e.mon) { e.bal = .18 * min(1, e.dz || 0) + .15 * injuryOf(e); e.balA = e.gy + (random() - .5) * 2 }
  downReset(e); emit('snd', {n: 'cloth', p: e.pos, id: e.id});
}

/* the creature drops, finds its feet and comes up fast */
function monDownStep(m, dt) {
  if (bodyFalls(m, dt)) return;
  moveBody(m, 0, 0, 0, 6, dt);
  /* (knocked down in the air it still falls as far: settled now, while it is known where it came from) */
  if (m.landed) { const v = m.landed; m.landed = 0; fallHurt(m, v, 1); if (!alive(m)) return }
  if (waterDown(m, null, dt)) return;
  const R = m.rig && m.rig.rag;
  if (m.lie == null) {
    if (R && G.host) { const p = m.rig.lieInfo().pel; m.pos[0] = damp(m.pos[0], p[0], 8, dt); m.pos[2] = damp(m.pos[2], p[2], 8, dt) }
    /* glancing off a trunk (46c monFlop) is a short tumble: it finds its feet as soon as the body has come to rest */
    const flop = m.flopT > G.t;
    if (m.st > (flop ? .35 : .55) && (R ? R.still > .08 || m.st > (flop ? .6 : 1.4) : m.st > .8)) downSettle(m);
    return;
  }
  m.pos[0] = damp(m.pos[0], m.go[0], 4, dt); m.pos[2] = damp(m.pos[2], m.go[1], 4, dt);
  m.gwait -= dt; if (m.gwait > 0) return;
  if (m.away) { m.gp = max(0, m.gp - dt * .6); return }   // disconnected: it stays down (94c-leave)
  const left = max(m.flopT > G.t ? .55 : .7, (m.downT || 2.8) - m.st + .4);
  m.gp = min(1, m.gp + dt / left);
  if (m.gp >= 1) { standUp(m);
    /* the Pale One comes up shrieking (its button clicks, 53b), but not from a mere tumble off a trunk */
    const sh = isPale(m) && !(m.flopT > G.t); if (sh) m.roarT = 1.6; emit('snd', {n: sh ? 'roar' : 'growl', p: m.pos, id: m.id});
  }
}
/* push the creature's balance by s toward world angle a (adds to what it has already lost, the way people's does) */
function monTip(m, s, a) {
  if (!(s > 0)) return;
  const b0 = m.bal || 0, a0 = m.balA ?? a, x = sin(a0) * b0 + sin(a) * s, z = cos(a0) * b0 + cos(a) * s;
  m.bal = min(.9, hypot(x, z)); m.balA = atan2(x, z);
}
/* it can still put a foot wrong */
function monTrip(m, dir, s = 1) {
  if (m.state != 'ok' || m.anim) return;
  const d = dir || dirOf(m.yaw);
  m.fallK = [d[0] * 2 * s, -.2, d[2] * 2 * s]; m.downT = 1.3 + .6 * s; m.charge = 0;
  setState(m, 'down'); m.deadDir = 1; emit('snd', {n: 'land', p: m.pos, v: 1}); emit('snd', {n: 'growl', p: m.pos, id: m.id});
}
/* sprinting over rough ground it can catch a foot, stumble, very rarely go down */
function monBumble(m, dt, run) {
  const v = hypot(m.vel[0], m.vel[2]);
  m.daze = 0;
  m.land = max(0, (m.land || 0) - dt * 2.4);
  /* balance comes back quickly to something this strong */
  if (m.bal > 0) m.bal = max(0, m.bal - dt * (m.bal > .4 ? 1.1 : 1.6));
  /* its own weight: wrenching that bulk round at speed (a hard turn, a reversal) swings it out over its feet
     and takes a scramble to hold, and uneven ground underfoot at a run rocks it; in proportion, never a fall */
  if (m.ground && !m.anim && m.state == 'ok') {
    const pv = m.pv0 || [m.vel[0], m.vel[2]], ax = (m.vel[0] - pv[0]) / max(dt, .004), az = (m.vel[2] - pv[1]) / max(dt, .004);
    const ux = v > .5 ? m.vel[0] / v : 0, uz = v > .5 ? m.vel[2] / v : 0, al = ax * ux + az * uz, px = ax - ux * al, pz = az - uz * al;
    /* what its momentum fights: turning (sideways) and braking (against the run); speeding up does not count */
    const bx = px + (al < 0 ? ux * al : 0), bz = pz + (al < 0 ? uz * al : 0);
    m.latA = damp(m.latA || 0, v > 2 ? hypot(bx, bz) : 0, 10, dt);
    /* thrown outward from a turn, forward over its front when it brakes */
    { const tg = clamp((m.latA - 6) / 22, 0, .4); if (tg > (m.bal || 0)) monTip(m, min(tg - (m.bal || 0), (tg - (m.bal || 0)) * dt * 6 + dt * 1.6), atan2(-bx, -bz)) }
    const dy = abs(m.slopeV || 0);
    if (v > 3 && dy > 1.2) monTip(m, min(.3, (dy - 1.2) * .08 * smooth(3, 8, v)) * dt * 8, atan2(m.vel[0], m.vel[2]));
  }
  m.pv0 = [m.vel[0], m.vel[2]];
  if (!run || !m.ground || v < 6.5 || m.anim || m.carryBig) return;
  const rough = clamp(abs(m.slopeV || 0) / 4) + (m.kind == 'rock' || m.kind == 'wood' ? .5 : 0);
  if (random() < dt * (.004 + .02 * rough) / MONSTER_STATS.footing) {
    if (random() < .22) monTrip(m, norm([m.vel[0], 0, m.vel[2]]), .8);
    else { m.stag = max(m.stag, .55); m.vel[0] *= .55; m.vel[2] *= .55; emit('snd', {n: 'mstep', p: m.pos, v: 1, id: m.id}); emit('snd', {n: 'growl', p: m.pos, id: m.id}) }
  }
}

/* ---------- network: the down / balance / asking / branch state clients need (70-net calls these) ---------- */
const GTF_K = ['', 'early', 'leg', 'arms'];
const packDown = e => e.state == 'down' && e.lie != null ? [e.lie, e.gy, ...(e.go ? e.go.map(v => round(v * 100) / 100) : [0, 0]), round((e.gp || 0) * 100) / 100, round((e.gf || 0) * 100) / 100, e.gtr ? e.gtr.map(v => round(v * 100) / 100) : 0, round(max(0, e.gwait || 0) * 10) / 10, round((e.gw0 || 1) * 10) / 10, e.gtf ? GTF_K.indexOf(e.gtf.why) : 0]
  /* crawling: only whether a try to stand just failed */
  : e.state == 'crawl' && e.gtf ? ['c', GTF_K.indexOf(e.gtf.why)] : 0;
function unpackGame(e, o) {
  const d = o.gd;
  if (d && d[0] == 'c') { e.lie = null; e.gtf = {t: 0, why: GTF_K[d[1]] || 'leg'} }
  else if (d) { e.lie = d[0]; e.gy = d[1]; e.go = [d[2], d[3]]; e.gp = d[4]; e.gf = d[5]; e.gtr = d[6] || 0; e.gwait = d[7] || 0; e.gw0 = d[8] || 1; e.gtf = d[9] ? {t: 0, why: GTF_K[d[9]]} : null }
  else if (e.state != 'down') { e.lie = null; e.go = null; e.gp = 0; e.gf = 0; e.gtf = null }
  else e.lie = null;
  e.bal = o.ba ? o.ba[0] : 0; if (o.ba) e.balA = o.ba[1];
  e.daze = min(1, o.dz || 0);
  e.ask = o.ak ? {by: o.ak[0], k: o.ak[1], t: o.ak[2]} : null;
  e.asking = o.as || null;
  e.th = o.th; e.offEdge = o.oe || 0; e.ank = o.an || 0;
  const b = o.bb; e.brb = b ? {ph: b[0], t: b[1], g: [b[2], b[3], b[4]], dir: [b[5], b[6], b[7]], id: b[8], bd: b[9] || 0, ax: [b[10] || 0, b[11] || 0, b[12] ?? 1], th: b[13] || .03} : null;
}
