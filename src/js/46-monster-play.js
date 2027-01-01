/* ===== The creature's blows: aim assist, lunges, quick kills, and what it may do with things =====
   Numbers (also in docs/work/monster-play.md):
   - Target lock (monTarget): a living hunter within MA.range (5.2 m) across and 2.6 m up/down, inside MA.cone of where it
     looks (cos .62, about 52 degrees either side); anyone within 1.2 m always counts. Best = smallest angle, then nearest.
   - Lunge: a swing at a locked target carries the creature at up to MA.lunge (10 m/s) to MA.stop (1.1 m) short of where
     the target will be when the blow falls (a running hunter is led: their velocity times the time left, at most 4.2 m).
     The blow falls MA.hit0 (.36 s) after the swing starts from MA.near (2.4 m) or closer, MA.hitPer (.14 s) later per
     metre further, up to MA.hit1 (.75 s) at the edge of the range: from further off it charges first and the claws come
     round in the last .36 s. The heading is set when the swing starts and turns only MA.steer (.5 rad/s) for MA.set
     (.15 s) after that: the blow is committed. When it falls the claws take them within MA.reach (2.3 m, centre to
     centre) and MA.arc (cos .94, 20 degrees either side of where it faces); out to +.6 m and MA.arcRake (45 degrees) the
     tips only rake (11-20). So standing still or running straight is caught; the dodge is a change of direction when it
     swings: a sidestep as the charge starts beats the grab from 3.5 m, 0.2 s late from 4.5 m; cutting back across
     its path at once from 4.5 m (measured: scripts/test-monster-fair.mjs, table in docs/work/monster-play.md). With nobody locked it is the old short step.
   - Aim: the creature's aim runs from its eyes to whatever is under the middle of the screen (monAimAt), so the
     over-the-shoulder camera never swings it sideways. A player's well aimed blow (the aim ray within .42 m of the
     body) at the one it locked on to always takes them (40-sim strike): no random maiming for players.
   - Magnetism: the aim ray (camera) is pulled toward the target's chest: fully inside MA.mag1 (.27 rad, 15 deg),
     fading to nothing at MA.mag0 (.52 rad, 30 deg). Sloppy aim still lands, wild aim does not.
   - Leap homing: in a leap its horizontal path turns toward a hunter ahead (within MA.homeCone, cos .82 = 35 deg, and
     MA.homeR 10 m) by up to MA.homeRate (1.4 rad/s); a mid-air grab reaches 2.6 m (was 2.3).
   - Kills: a victim caught unaware (looking away), already down or badly hurt (under half health) dies in a quick snap,
     the kill playing at MA.snap (2.2x, about 1.8 s from the catch to the fatal moment); anyone else at MA.kill (1.4x). A hunter in its
     hands can still shoot, stab, burn or fight free exactly as before, only with less time.
   - The Pale One with its sight on (snapMul, 53e-stir): the lock, the charge, the homing and the grab in the air reach 1.3 times as far,
     to whoever it can see (moving or heard); somebody still and silent only from the usual range. Its claws are no longer: it charges
     further, and takes that much longer over it (hitFar a metre), so the dodge stays what it is.
   Items: the creature uses nothing as a tool. It cannot light or carry a light (a burning torch it picks up is crushed out),
   fire a gun, use a flashlight, goggles or a tourniquet. Whatever it holds it can only THROW (Aim button / right mouse /
   aim trigger) or BASH with as a club (Use / left mouse). */
const MA = {hit0: .36, hit1: .75, near: 2.4, hitPer: .14, hitFar: .08, stop: 1.1, reach: 2.3, steer: .5, set: .15, arc: .94, arcRake: .71, range: 5.2, cone: .62, lunge: 10, mag0: .52, mag1: .27, homeCone: .82, homeR: 10, homeRate: 1.4, grabAir: 2.6, snap: 2.2, kill: 1.4};

/* Where the creature's look converges: the third-person camera sits behind and beside it, so it looks from its eyes to
   the first solid thing (or person) under the middle of the screen (87-aim-dot aimUnder), never nearer than 4 m past its
   eyes, so its head does not swing sideways at every trunk the view passes. (Its blows go to the very point: aimYaw.) */
function monAimAt(e, O, D) { return madd(O, D, max(dist(O, add(e.pos, [0, 2.9, 0])) + 4, aimUnder(e, O, D).t)) }
/* the hunter its next blow is meant for, or null */
function monTarget(m, R = MA.range, cone = MA.cone, look = aimYaw(m)) {
  const f = dirOf(look), dotted = look === aimYaw(m) && m.at && m.aimO && m.aimD; let best = null, bs = 1e9;
  for (const h of hunters()) {
    if (!canStrike(m, h)/* (88o: a body too) */ || h.state == 'held' || h.state == 'pinned' || h.grabT > G.t) continue;
    const v = sub(alive(h) ? h.pos : bodyMid(h), m.pos), r = hypot(v[0], v[2]); if (r > (R < MA.range ? R /* a blow's true reach */ : r > R ? R * snapMul(m, h) : r) || abs(v[1]) > 2.6) continue;
    const c = r < 1.2 ? 1 : (v[0] * f[0] + v[2] * f[2]) / r; if (c < cone) continue;
    /* nobody behind a wall (46c wallCut) */
    if (!monCanTouch(m, h)) continue;
    /* whoever is under the player's dot comes first */
    const s = (1 - c) * 6 + r * .35 - (dotted && raySeg(m.aimO, m.aimD, add(h.pos, [0, .15, 0]), add(h.pos, [0, lowBody(h) ? .45 : 1.75 * sizeOf(h), 0]))[0] < .45 ? 9 : 0); if (s < bs) { bs = s; best = h }
  }
  return best;
}
/* the target locked when the swing began, while it is still there to be hit */
function monLocked(m, R) {
  const a = m.anim, H = a && a.tg != null ? G.ents.find(x => x.id == a.tg) : null;
  if (!H || !canStrike(m, H) || H.state == 'held' || H.state == 'pinned') return null;
  /* (still turning round to them: its heading, not yet its chest) */
  const v = sub(H.pos, m.pos), r = hypot(v[0], v[2]), f = dirOf(m.at && a.hd != null ? a.hd : m.yaw);
  return r < R && abs(v[1]) < 2.8 && (r < 1.2 || (v[0] * f[0] + v[2] * f[2]) / r > .2) && monCanTouch(m, H) ? H : null;
}
/* how long after the swing starts a blow at somebody r metres off falls */
const monHitAt = r => clamp(MA.hit0 + (r - MA.near) * MA.hitPer, MA.hit0, MA.hit1) + max(0, r - MA.range) * MA.hitFar;
/* pull the aim ray toward the target's chest when it is roughly right */
function monMagnet(o, d, H) {
  const W = H.rig && H.rig.w, c = W && W.che ? W.che : add(H.pos, [0, H.state == 'crawl' || H.state == 'down' ? .35 : 1.2, 0]);
  const to = norm(sub(c, o)), ang = acos(clamp(dot(d, to), -1, 1)), k = smooth(MA.mag0, MA.mag1, ang);
  return k > 0 ? norm(mix3(d, to, k)) : d;
}
/* where H will be in t seconds if they keep going as they are (a predator leads a running target; at most 4.2 m, a
   sprinter over the longest charge: the claw's full blow lands only on the line it drives along, 46c swipeStep) */
function monLead(H, t) {
  if (!alive(H)) return bodyMid(H);
  const v = H.vel || [0, 0, 0], l = mul([v[0], 0, v[2]], t), n = len(l);
  return n > 4.2 ? madd(H.pos, l, 4.2 / n) : add(H.pos, l);
}
/* during a wind-up at a locked target: [dirX, dirZ, speed] for moveBody, or null */
function monLunge(m, dt) {
  const a = m.anim; if (!a) return null;
  /* a barge keeps its gallop going; a stomp walks it into place over the body (46c-monster-combat) */
  if (a.n == 'barge' && mfOf(m, 'barge').mv) return fightSpringMove(m, a, dt);
  if (a.n == 'barge') return a.t < .5 ? [sin(m.yaw), cos(m.yaw), max(MC.bargeV, a.v0 * (1 - .35 * a.t))] : null;
  if (a.n == 'stomp') return m.ground ? stompMove(m, a, dt) : null;
  if (a.n != 'claw' && a.n != 'bash' && a.n != 'grab') return null;
  const H = a.hit || a.tg == null || !m.ground ? null : monLocked(m, MA.range * (mtOf(m).on ? mtOf(m).on.snap : 1) + 2.5);
  /* the charge is over (or there is nobody to charge at): the swing plays on at its own speed */
  if (!H) { if (a.sp) a.sp = 0; return null }
  a.rt = (a.rt || 0) + dt;
  if (a.sp && a.rt >= a.th - .36) a.sp = 0;
  /* time left (real seconds) until the blow falls */
  const left = max(.06, a.th ? a.th - a.rt : (a.n == 'bash' ? .3 : .36) - a.t);
  /* the lunge is committed: it set off for where they were going and turns after them only so fast, and only for
     the first MA.set seconds; after that the blow is set and a change of direction (a sidestep) beats it */
  /* (a player's creature turns to it at the speed of a body: 40b monBlowTurn) */
  const L = monLead(H, left), y0 = m.yaw;
  if (a.hd == null) a.hd = m.yaw;
  if (a.rt < MA.set) { const want = atan2(L[0] - m.pos[0], L[2] - m.pos[2]); a.hd = wrapA(a.hd + clamp(wrapA(want - a.hd), -MA.steer * dt, MA.steer * dt)); m.yaw = dampA(m.yaw, a.hd, 16, dt) }
  else m.yaw = dampA(m.yaw, a.hd, 20, dt);
  if (m.at) m.yaw = y0;
  /* run on along the heading until where they will be is within reach */
  const v = sub(L, m.pos), reach = a.n == 'bash' ? 2.1 : a.n == 'claw' ? 1.75 /* a swipe wants room for the arm to come round */ : mfOf(m, 'grab').stop, hx = sin(a.hd), hz = cos(a.hd), ahead = v[0] * hx + v[2] * hz;
  if (ahead <= reach) return [0, 0, 0];
  const sp = min(MA.lunge, (ahead - reach) / left);
  m.vel[0] = hx * sp; m.vel[2] = hz * sp; m.wv = [m.vel[0], m.vel[2]];
  return [hx, hz, sp];
}
/* in a leap: bend the path toward someone ahead */
function monHome(m, dt) {
  if (m.ground || !(m.leapT > 0) || m.state != 'ok') return;
  const v = [m.vel[0], 0, m.vel[2]], s = hypot(v[0], v[2]); if (s < 3) return;
  const H = monTarget(m, MA.homeR, MA.homeCone, atan2(v[0], v[2])); if (!H) return;
  const want = atan2(H.pos[0] - m.pos[0], H.pos[2] - m.pos[2]), cur = atan2(v[0], v[2]), q = MA.homeRate * snapMul(m, H) * dt, d = clamp(wrapA(want - cur), -q, q);
  m.vel[0] = sin(cur + d) * s; m.vel[2] = cos(cur + d) * s;
}
/* can a blow falling now reach H? 2 = yes, 1 = only a rake with the claw tips, 0 = air. Centre to centre, level,
   and within the arc the blow sweeps in front of it (MA.arc, 20 degrees either side; a rake out to MA.arcRake, 45) */
function monReach(m, H, full) {
  const v = sub(H.pos, m.pos), r = hypot(v[0], v[2]), f = dirOf(m.yaw), c = r < 1.2 ? 1 : (v[0] * f[0] + v[2] * f[2]) / r;
  const byR = r <= full ? 2 : r <= full + .6 ? 1 : 0, byA = c >= MA.arc ? 2 : c >= MA.arcRake ? 1 : 0;
  return abs(v[1]) > 2.8 ? 0 : min(byR, byA);   // (nor out of its reach above or below: somebody high on a rope)
}
/* how fast the kill plays */
function monKillSpeed(m, H) {
  const unaware = dot(dirOf(H.look ?? H.yaw), norm([m.pos[0] - H.pos[0], 0, m.pos[2] - H.pos[2]])) < .2;
  const weak = H.state != 'ok' || H.prone || H.life < maxLife(H) * .5;
  return unaware || weak ? MA.snap : MA.kill;
}

/* ---- a thing in its hands is a club or a missile, nothing else ---- */
const BASHD = {boulder: 70, rock: 34, stick: 26, bar: 38, fork: 40, axe: 48, spear: 38, machete: 34, bat: 32, knife: 20, torch: 24, shotgun: 34, rifle: 34, revolver: 22, flash: 18, tq: 8, nvg: 12, thg: 12, duo: 12, armor: 34, helm: 20};
function monBash(m) {
  const it = m.tool, big = bigCarry(it.k), H = monTarget(m, MA.range + .4);
  m.anim = {n: 'bash', t: 0, len: big ? 1.15 : .8, tg: H ? H.id : null, hd: H ? atan2(H.pos[0] - m.pos[0], H.pos[2] - m.pos[2]) : aimYaw(m)}; m.cd = big ? 1.5 : 1.0;
  emit('snd', {n: 'mswing', p: m.pos, id: m.id});
}
function bashHit(m) {
  const it = m.tool; if (!it) return;
  const k = it.k, H = monLocked(m, 3.1) || monTarget(m, 3.0, .35, m.yaw), f = dirOf(m.yaw), lf = [f[2], 0, -f[0]];
  m.hbN = smashAt(m, madd(m.pos, f, 1.7), 1.2, bigCarry(k) ? 3 : 1.6, f[0], f[2], 5);
  /* the club sweeps like the claws (46c swipeStep): everyone standing in its arc in front is hit, the one it aimed at hardest */
  const V = H ? [H] : [];
  for (const o of hunters()) {
    if (o === H || !alive(o) || o.kst || o.state == 'held' || o.state == 'pinned' || lowBody(o)) continue;
    const v = sub(o.pos, m.pos), r = hypot(v[0], v[2]); if (r > 3.0 || abs(v[1]) > 2 || (v[0] * f[0] + v[2] * f[2]) / max(r, .3) < .35 || !monCanTouch(m, o)) continue;
    V.push(o);
  }
  wallBlow(m, 2.5, k == 'boulder' ? 3 : 1.6, 5);
  if (!V.length) { emit('snd', {n: 'whoosh', p: m.pos}); return }
  for (const o of V) {
    const v = sub(o.pos, m.pos), sd = v[0] * lf[0] + v[2] * lf[2], dir = norm(add(mul(f, .7), mul(lf, (sd >= 0 ? 1 : -1) * .5))), P = o.rig && o.rig.w;
    emit('snd', {n: bigCarry(k) || k == 'rock' ? 'crunch' : k == 'bar' || LONGG[k] || k == 'axe' || k == 'machete' ? 'clang' : 'thud', p: o.pos});
    monHitH(m, o, (BASHD[k] || 20) * (.85 + random() * .3) * (o === H ? 1 : .8), dir, k == 'boulder' ? 1.4 : o === H ? 1.05 : .9, 'mb_' + k, P && P.che ? [...P.che] : add(o.pos, [0, 1.2, 0]));
    if (alive(o) && random() < (k == 'boulder' ? .5 : k == 'bar' || k == 'axe' ? .2 : .1)) breakLimb(o, floor(random() * 4));
  }
  m.ate = G.t;
  /* sticks and torches are not made for this */
  if (k == 'stick' || k == 'torch') { it.use = (it.use || 0) + 1; if (it.use >= 3) { m.tool = null; emit('snd', {n: 'snap', p: m.pos}) } }
}
