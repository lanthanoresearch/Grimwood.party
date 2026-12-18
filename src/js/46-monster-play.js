/* ===== The creature's blows: aim assist, lunges, quick kills, and what it may do with things =====
   Numbers (also in docs/work/monster-play.md):
   - Target lock (monTarget): a living hunter within MA.range (5.2 m) across and 2.6 m up/down, inside MA.cone of where it
     looks (cos .62, about 52 degrees either side); anyone within 1.2 m always counts. Best = smallest angle, then nearest.
   - Lunge: a swing at a locked target carries the creature toward it at up to MA.lunge (10 m/s) during the wind-up
     (.36 s), so a blow started 4-5 m away at someone standing still lands. The lunge sets off where the target stood,
     turns only MA.steer (1.3 rad/s) after it and not at all after MA.set (.2 s): the blow is set. When it falls the
     claws reach MA.reach (2.3 m, centre to centre; a rake out to +.6 m) within MA.arc (26 degrees either side of where
     it faces; a rake to 35). So a hunter who breaks sideways at once, or sprints away from 4.5 m or more, gets clear:
     that is the dodge. Reacting a fifth of a second late is too late up close. With nobody locked it is the old short step.
   - Magnetism: the aim ray (camera) is pulled toward the target's chest: fully inside MA.mag1 (.27 rad, 15 deg),
     fading to nothing at MA.mag0 (.52 rad, 30 deg). Sloppy aim still lands, wild aim does not.
   - Leap homing: in a leap its horizontal path turns toward a hunter ahead (within MA.homeCone, cos .82 = 35 deg, and
     MA.homeR 10 m) by up to MA.homeRate (1.4 rad/s); a mid-air grab reaches 2.6 m (was 2.3).
   - Kills: a victim caught unaware (looking away), already down or badly hurt (under half health) dies in a quick snap,
     the kill playing at MA.snap (2.2x, about 1.8 s from the catch to the fatal moment); anyone else at MA.kill (1.4x). A hunter in its
     hands can still shoot, stab, burn or fight free exactly as before, only with less time.
   Items: the creature uses nothing as a tool. It cannot light or carry a light (a burning torch it picks up is crushed out),
   fire a gun, use a flashlight, goggles or a tourniquet. Whatever it holds it can only THROW (Aim button / right mouse /
   aim trigger) or BASH with as a club (Use / left mouse). */
const MA = {reach: 2.3, steer: 1.3, set: .2, arc: .9, arcRake: .82, range: 5.2, cone: .62, lunge: 10, mag0: .52, mag1: .27, homeCone: .82, homeR: 10, homeRate: 1.4, grabAir: 2.6, snap: 2.2, kill: 1.4};

/* the hunter its next blow is meant for, or null */
function monTarget(m, R = MA.range, cone = MA.cone, look = m.look) {
  const f = dirOf(look); let best = null, bs = 1e9;
  for (const h of hunters()) {
    if (!alive(h) || h.state == 'held' || h.state == 'pinned' || h.grabT > G.t) continue;
    const v = sub(h.pos, m.pos), r = hypot(v[0], v[2]); if (r > R || abs(v[1]) > 2.6) continue;
    const c = r < 1.2 ? 1 : (v[0] * f[0] + v[2] * f[2]) / r; if (c < cone) continue;
    const s = (1 - c) * 6 + r * .35; if (s < bs) { bs = s; best = h }
  }
  return best;
}
/* the target locked when the swing began, while it is still there to be hit */
function monLocked(m, R) {
  const a = m.anim, H = a && a.tg != null ? G.ents.find(x => x.id == a.tg) : null;
  if (!H || !alive(H) || H.state == 'held' || H.state == 'pinned') return null;
  const v = sub(H.pos, m.pos), r = hypot(v[0], v[2]), f = dirOf(m.yaw);
  return r < R && abs(v[1]) < 2.8 && (r < 1.2 || (v[0] * f[0] + v[2] * f[2]) / r > .2) ? H : null;
}
/* pull the aim ray toward the target's chest when it is roughly right */
function monMagnet(o, d, H) {
  const W = H.rig && H.rig.w, c = W && W.che ? W.che : add(H.pos, [0, H.state == 'crawl' || H.state == 'down' ? .35 : 1.2, 0]);
  const to = norm(sub(c, o)), ang = acos(clamp(dot(d, to), -1, 1)), k = smooth(MA.mag0, MA.mag1, ang);
  return k > 0 ? norm(mix3(d, to, k)) : d;
}
/* a claw swing begins: lock on, face it, and go for it */
function monSwing(m) {
  const H = monTarget(m); m.side = -(m.side || 1);
  m.anim = {n: 'claw', t: 0, len: 1.0, v: !m.ground || H ? 0 : m.side > 0 ? 1 : 2, tg: H ? H.id : null}; m.cd = 1.25;
  if (H) m.anim.hd = m.yaw = atan2(H.pos[0] - m.pos[0], H.pos[2] - m.pos[2]);
  else { if (m.ground) m.vel = add(m.vel, mul(dirOf(m.look), 2.6)); m.yaw = m.look }
  emit('snd', {n: 'mswing', p: m.pos, id: m.id});
}
/* during a wind-up at a locked target: [dirX, dirZ, speed] for moveBody, or null */
function monLunge(m, dt) {
  const a = m.anim; if (!a || (a.n != 'claw' && a.n != 'bash') || a.hit || a.tg == null || !m.ground) return null;
  const H = monLocked(m, MA.range + 2.5); if (!H) return null;
  const v = sub(H.pos, m.pos), r = hypot(v[0], v[2]), reach = a.n == 'bash' ? 2.1 : 1.6, want = atan2(v[0], v[2]);
  /* the lunge is committed: it set off where they stood and turns after them only so fast (a sidestep can beat it) */
  if (a.hd == null) a.hd = want;
  /* in the second half of the wind-up the blow is set: that is the moment a sidestep beats it */
  if (a.t < MA.set) a.hd = wrapA(a.hd + clamp(wrapA(want - a.hd), -MA.steer * dt, MA.steer * dt));
  m.yaw = dampA(m.yaw, a.hd, 16, dt);
  const hx = sin(a.hd), hz = cos(a.hd), ahead = v[0] * hx + v[2] * hz;
  if (ahead <= reach) return [0, 0, 0];
  const left = max(.08, (a.n == 'bash' ? .3 : .36) - a.t), sp = min(MA.lunge, (ahead - reach) / left);
  m.vel[0] = hx * sp; m.vel[2] = hz * sp; m.wv = [m.vel[0], m.vel[2]];
  return [hx, hz, sp];
}
/* in a leap: bend the path toward someone ahead */
function monHome(m, dt) {
  if (m.ground || !(m.leapT > 0) || m.state != 'ok') return;
  const v = [m.vel[0], 0, m.vel[2]], s = hypot(v[0], v[2]); if (s < 3) return;
  const H = monTarget(m, MA.homeR, MA.homeCone, atan2(v[0], v[2])); if (!H) return;
  const want = atan2(H.pos[0] - m.pos[0], H.pos[2] - m.pos[2]), cur = atan2(v[0], v[2]), d = clamp(wrapA(want - cur), -MA.homeRate * dt, MA.homeRate * dt);
  m.vel[0] = sin(cur + d) * s; m.vel[2] = cos(cur + d) * s;
}
/* can a blow falling now reach H? 2 = yes, 1 = only a rake with the claw tips, 0 = air. Centre to centre, flat,
   and within the arc the blow sweeps in front of it (MA.arc, 26 degrees either side; a rake out to MA.arcRake, 35) */
function monReach(m, H, full) {
  const v = sub(H.pos, m.pos), r = hypot(v[0], v[2]), f = dirOf(m.yaw), c = r < 1.2 ? 1 : (v[0] * f[0] + v[2] * f[2]) / r;
  const byR = r <= full ? 2 : r <= full + .6 ? 1 : 0, byA = c >= MA.arc ? 2 : c >= MA.arcRake ? 1 : 0;
  return min(byR, byA);
}
/* how fast the kill plays */
function monKillSpeed(m, H) {
  const unaware = dot(dirOf(H.look ?? H.yaw), norm([m.pos[0] - H.pos[0], 0, m.pos[2] - H.pos[2]])) < .2;
  const weak = H.state != 'ok' || H.prone || H.life < maxLife(H) * .5;
  return unaware || weak ? MA.snap : MA.kill;
}

/* ---- a thing in its hands is a club or a missile, nothing else ---- */
const BASHD = {boulder: 70, rock: 34, stick: 26, bar: 38, fork: 40, axe: 48, torch: 24, shotgun: 34, revolver: 22, flash: 18, tq: 8, nvg: 12, helm: 20};
function monBash(m) {
  const it = m.tool, big = it.k == 'boulder', H = monTarget(m, MA.range + .4);
  m.anim = {n: 'bash', t: 0, len: big ? 1.15 : .8, tg: H ? H.id : null}; m.cd = big ? 1.5 : 1.0;
  m.yaw = H ? atan2(H.pos[0] - m.pos[0], H.pos[2] - m.pos[2]) : m.look;
  emit('snd', {n: 'mswing', p: m.pos, id: m.id});
}
function bashHit(m) {
  const it = m.tool; if (!it) return;
  const k = it.k, H = monLocked(m, 3.1) || monTarget(m, 3.0, .35, m.yaw), f = dirOf(m.yaw);
  if (!H) { emit('snd', {n: 'whoosh', p: m.pos}); return }
  H.lastMon = m.id; H.fallK = add(mul(f, 2.2), [0, .3, 0]);
  emit('snd', {n: k == 'boulder' || k == 'rock' ? 'crunch' : k == 'bar' || k == 'shotgun' || k == 'axe' ? 'clang' : 'thud', p: H.pos});
  blowTo(H, (BASHD[k] || 20) * (.85 + random() * .3), m, 'm_' + k);
  if (alive(H) && random() < (k == 'boulder' ? .5 : k == 'bar' || k == 'axe' ? .2 : .1)) breakLimb(H, floor(random() * 4));
  m.ate = G.t;
  /* sticks and torches are not made for this */
  if (k == 'stick' || k == 'torch') { it.use = (it.use || 0) + 1; if (it.use >= 3) { m.tool = null; emit('snd', {n: 'snap', p: m.pos}) } }
}
