/* ===== How the Pale One holds itself and moves (11-rig pose2 asks; docs/work/monsters.md) =====
   It goes upright, tall and stooped, its long arms hanging: at a walk it stalks. In a rush it drops onto its hands and
   runs like a spider, low, elbows and knees out; sneaking (crouched) it creeps the same way, almost on its belly. Its head
   is never still: it jerks from one listening angle to another, and snaps round to what it hears. */

/* is it on all fours? (fast, or creeping; a little slack so it does not get up and down at the line between) v: in the rig's scale */
const paleLow = (R, e, v) => e.crouch || v > (R.plow ? 2.7 : 3.5) ? 1 : 0;

/* a sound that is not its own turns the head of each one near enough to hear it, on every page alike: steps, voices, shots, things
   that fall. Not at every step of somebody walking by: one look, then a second or two of its own */
function paleTurn(e) {
  if (e.type != 'shot' && e.type != 'snd' || !e.p) return;
  const v = e.v ?? 1, r = e.type == 'shot' ? 160 : e.n == 'step' ? (v < .25 ? 4 : v < .7 ? 14 : 34) : (PALE_LOUD[e.n] || 0) * .7; if (!r) return;
  for (const m of G.ents) {
    if (!isPale(m) || !alive(m) || m.id === e.id || T0 - (m.earT ?? -9) < (r > 50 ? .5 : 1.8) && T0 >= m.earT) continue;
    const x = e.p[0] - m.pos[0], z = e.p[2] - m.pos[2], d = hypot(x, z); if (d > .8 && d < r * wxEar(e.p)) { m.earA = atan2(x, z); m.earT = T0 }
  }
}
/* its head's own movement: [turn, nod, tilt] */
function paleTwitch(e, R, dt) {
  if (e.state == 'dead' || e.state == 'down') return [0, 0, 0];
  /* seen from its own eyes (first person) the head keeps almost still: the view must not jerk about */
  const calm = (1 - .8 * smooth(2.5, 6, R.sp || 0)) * (e.fpv ? .1 : 1);
  R.ptT = (R.ptT ?? 0) - dt;
  /* a fresh sound close by: the near ear goes to it (paleTurn) */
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
/* a long arm goes from one hold to another round the shoulder, never in past it (folded that far, the elbow would fly about):
   from p to q by k, both seen from the shoulder; out: the side to go round by when they lie opposite each other */
function armRound(sh, p, q, k, out) {
  const a = sub(p, sh), b = sub(q, sh), la = len(a), lb = len(b); if (la < .05 || lb < .05) return mix3(p, q, k);
  const u = mul(a, 1 / la), v = mul(b, 1 / lb), c = clamp(dot(u, v), -1, 1), w = acos(c), L = lerp(la, lb, k);
  if (w > 2) { const m = norm(sub(out, mul(u, dot(out, u) * .5))); return k < .5 ? armRound(sh, p, add(sh, mul(m, (la + lb) / 2)), k * 2, out) : armRound(sh, add(sh, mul(m, (la + lb) / 2)), q, k * 2 - 1, out) }
  if (w < .02) return mix3(p, q, k);
  return madd(sh, add(mul(u, sin((1 - k) * w)), mul(v, sin(k * w))), L / sin(w));
}
