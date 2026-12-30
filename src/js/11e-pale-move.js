/* ===== How the Pale One holds itself and moves (11-rig pose2 asks; docs/work/monsters.md) =====
   It goes upright, tall and stooped, its long arms hanging: at a walk it stalks. In a rush it drops onto its hands and
   runs like a spider, low, elbows and knees out; sneaking (crouched) it creeps the same way, almost on its belly. Its head
   is never still: it jerks from one listening angle to another, and snaps round to what it hears. */

/* is it on all fours? (fast, or creeping; a little slack so it does not get up and down at the line between) v: in the rig's scale */
const paleLow = (R, e, v) => e.crouch || v > (R.plow ? 2.7 : 3.5) ? 1 : 0;

/* its head's own movement: [turn, nod, tilt] */
function paleTwitch(e, R, dt) {
  if (e.state == 'dead' || e.state == 'down') return [0, 0, 0];
  /* seen from its own eyes (first person) the head keeps almost still: the view must not jerk about */
  const calm = (1 - .8 * smooth(2.5, 6, R.sp || 0)) * (e.fpv ? .1 : 1);
  R.ptT = (R.ptT ?? 0) - dt;
  /* a fresh sound close by: the near ear goes to it (e.earA: 53b-pale-sense) */
  if (e.earT != null && e.earT !== R.ptS) {
    R.ptS = e.earT; const a = wrapA(e.earA - (e.yaw || 0));
    R.ptY = clamp(a, -1.1, 1.1); R.ptR = a > 0 ? -.45 : .45; R.ptP = -.08; R.ptT = .9 + random() * .8; R.ptK = 30;
  } else if (R.ptT <= 0) {
    /* nothing new: hold, then jerk to another listening angle (now and then a long, slow tilt instead) */
    const slow = random() < .25;
    R.ptT = slow ? 1.4 + random() * 1.6 : .4 + random() * 1.3;
    R.ptY = (random() - .5) * .9; R.ptR = (random() - .5) * (slow ? 1.1 : .7); R.ptP = (random() - .5) * .3; R.ptK = slow ? 4 : 22;
  }
  const k = R.ptK || 20;
  R.pty = damp(R.pty || 0, (R.ptY || 0) * calm, k, dt);
  R.ptp = damp(R.ptp || 0, (R.ptP || 0) * calm, k, dt);
  R.ptr = damp(R.ptr || 0, (R.ptR || 0) * calm, k * .8, dt);
  /* a tremor that never quite stops */
  const c = R.clk, tr = .012 * calm;
  return [R.pty + sin(c * 23.1) * tr * .6, R.ptp + sin(c * 17.3 + 1) * tr * .5, R.ptr + sin(c * 13.7 + 2) * tr];
}
