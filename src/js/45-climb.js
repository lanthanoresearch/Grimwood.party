/* ===== Climbing: hand over hand =====
   On a trunk each hand (and each foot) keeps its grip where it is while the body moves past it.
   When it trails too far behind it lets go and reaches ahead, one limb at a time, so the creature
   goes up a tree the way a climber does instead of sliding with its limbs waving.
   Heights are in rig space (unscaled); ref is the pelvis height, lo..hi the comfortable grip band
   relative to it. Returns {y:[h0,h1], lift:[l0,l1]} (lift 0..1 while a limb is between grips). */
Rig.prototype.climbGrips = function (key, ref, lo, hi, dur, dt, reset) {
  let S = this['cg' + key];
  if (!S || reset) S = this['cg' + key] = {y: [ref + lerp(lo, hi, .3), ref + lerp(lo, hi, .75)], m: -1, u: 0, a: 0, bo: 0, last: ref, v: 0};
  S.v = damp(S.v, (ref - S.last) / max(dt, 1e-4), 10, dt); S.last = ref;
  const band = hi - lo, start = (i, bo) => { S.m = i; S.u = 0; S.a = S.y[i]; S.bo = bo };
  if (S.m < 0) {
    const up = S.v > .04, dn = S.v < -.04;
    if (up) { const i = S.y[0] < S.y[1] ? 0 : 1; if (S.y[i] < ref + lo + band * .2) start(i, hi) }
    else if (dn) { const i = S.y[0] > S.y[1] ? 0 : 1; if (S.y[i] > ref + hi - band * .2) start(i, lo) }
    /* never left hanging out of reach */
    if (S.m < 0) for (let i = 0; i < 2; i++) if (S.y[i] < ref + lo - .12 || S.y[i] > ref + hi + .12) { start(i, S.y[i] < ref + lo ? hi : lo); break }
  }
  const lift = [0, 0];
  if (S.m >= 0) {
    const i = S.m;
    S.u = min(1, S.u + dt / dur);
    S.y[i] = lerp(S.a, ref + S.bo, smooth(0, 1, S.u));
    lift[i] = sin(PI * S.u);
    if (S.u >= 1) S.m = -1;
  }
  return {y: S.y, lift};
};
