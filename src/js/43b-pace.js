/* ===== How fast you go on your feet =====
   One place for the speed of a person and of the creature on the ground, used by the host's simulation (40-sim
   hunterStep, monsterStep; 46c monHoldStep) and by a player's own prediction (72-netsync nsHunMove, nsMonMove), so the
   two can never disagree and nobody is pulled back while aiming, getting up or crouching.

   Aiming (owner message 102): with a gun on the aim, or a throw being aimed, you are clearly slower than you would be
   without it, standing, crouched, crawling or lying down, and a heavy thing slows you a little more. You do not run
   while you aim: aiming wins, whatever the run button says, and the run picks up again when the aim comes down (the
   same on keys, a controller and touch, whether run is held or tapped on).
   Nothing snaps: these are the speeds the legs work toward; moveBody (40-sim) builds up to them and slows down to them. */
const PACE = {walk: 2, tired: 1.5, crouch: 1.05, prone: .8,
  /* aiming: this share of the speed you would have, less a little for every kilo held on the aim (up to 5) */
  aim: .6, aimKg: .022,
  /* the creature aiming a throw (a rock, a tool, someone in its hands) */
  mAim: .6};
/* is the gun in their hands on the aim (or being brought up for a shot) with this input? As the simulation has it
   (40-sim e.aim; on the ground 88-weapons groundUse: a long gun needs both hands there) */
function gunUp(e, I) {
  const t = e.tool; if (!t || !GUN[t.k] || e.act || !(arms(e) > 0)) return false;
  if (!(t.ammo > 0 || e.anim && e.anim.dry)) return false;
  if (e.state == 'crawl' && t.k != 'revolver' && arms(e) < 2) return false;
  return !!(I.aim || e.aq > 0 || e.anim && e.anim.n == 'shot');
}
/* is a throw being aimed (I.aw: the throw dot is up on that player's screen, 87-aim-dot throwAiming)? */
const throwUp = (e, I) => !!(I.aw && !e.act && !e.use && (e.mon ? e.tool || e.state == 'hold' : thrown(e) && arms(e) > 0));
const aimUp = (e, I) => !e.mon && gunUp(e, I) || throwUp(e, I);
/* what aiming does to their speed: 1 when they are not */
function aimPace(e, I) {
  if (!aimUp(e, I)) return 1;
  const k = (thrown(e) || {}).k, c = CARRY[CARRY_OF[k] || k] || CARRY.stick;
  return PACE.aim - PACE.aimKg * min(5, c.mass);
}
/* standing, crouched, lying down, and the moments between: getting down and up take time (11b-crawl) */
function stanceStep(e, I, dt) {
  e.getup = max(0, (e.getup || 0) - dt);
  const s = I.stance ?? (I.crouch ? 1 : 0), prone = s == 2 && e.ground;
  if (prone && !e.pr0) e.gdn = .85;
  if (!prone && e.pr0) e.getup = .9;
  e.pr0 = prone; e.gdn = max(0, (e.gdn || 0) - dt);
  return {crouch: s == 1, prone};
}
/* a person on their feet, crouched or lying by choice: {run, sp}. st: from stanceStep; want: they are pressing a way to go; fwd: it is not backward
   or sideways in first person, where nobody runs */
function hunterPace(e, I, st, want, fwd) {
  const am = aimPace(e, I);
  const run = !!(I.run && want && fwd && !st.crouch && !st.prone && !e.tired && !e.use && am == 1 && !(e.stum > .2) && !(e.bal > .35));
  let sp = run ? heroStatsOf(e).speed.total : (st.prone ? PACE.prone : st.crouch ? PACE.crouch : e.tired ? PACE.tired : PACE.walk) * am;
  sp *= (e.getup > .35 ? 0 : e.getup > 0 ? .5 : 1) * (e.gdn > 0 ? .08 : 1) * (1 - .6 * clamp((e.land || 0) - .3, 0, 1)) * (1 - .42 * clamp(1 - e.life / 65)) * (e.jp > 0 ? .6 : 1) * wadeMul(e, run);
  return {run, sp};
}
/* dragging yourself along the ground (hurt legs): slower with every limb gone */
function crawlPace(e, I) {
  const A = arms(e), L = legs(e);
  const sp = A == 0 && L == 0 ? .05 : A == 2 ? (L ? .95 : .5) : A == 1 ? (L ? .6 : .3) : (L ? .28 : .05);
  return (e.gtf ? .15 : 1) * sp * aimPace(e, I) * wadeMul(e, 0);
}
/* the creature on the ground: {run, sp}. wx, wz: the way it is told to go */
function monsterPace(m, I, wx, wz) {
  const lk = I.yaw ?? m.look, want = hypot(wx, wz) > .1, am = throwUp(m, I), run = !!(I.run && want && !am);
  let sp = (run ? MONSTER_STATS.run : MONSTER_STATS.walk) * MONSTER_STATS.speedMul * (m.slow > 0 ? .8 : 1) * wadeMul(m, run) * (1 - .45 * clamp(m.stag)) * (m.tool ? (m.tool.k == 'boulder' ? .5 : .82) : 1) * monAnimMul(m) * (am ? PACE.mAim : 1);
  if (I.crouch) sp = min(sp, 1.5);
  /* first person: it faces where it looks and steps back under that (89-first-person) */
  if (I.fp && want && wx * sin(lk) + wz * cos(lk) < -.3) sp *= .5;
  return {run, sp};
}
/* the creature with someone in its hands (46c) */
const holdPace = (m, I) => { const am = throwUp(m, I); return (I.run && !am ? MC.holdRun : MC.holdWalk) * (am ? PACE.mAim : 1) * (1 - .45 * clamp(m.stag)) };
