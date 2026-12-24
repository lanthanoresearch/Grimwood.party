/* ===== Low movement: getting down, lying, the belly crawl and the wounded crawl (owner message 64) =====
   pose2 (11-rig) calls these for people who are prone by choice (e.prone) or crawling because they cannot
   stand (state 'crawl'). The body is posed the way a real person does it:
   - getting down: knees bend, hands go to the ground in front, the knees come down, then the body is lowered
     onto the forearms; getting up is the same in reverse. Each takes about a second (this.lowU runs 0..1).
   - the crawl: forearms and elbows on the ground and the head up, looking ahead. An arm reaches forward and
     plants, then pulls the body past it; the opposite knee draws up to the side and its inner foot pushes. The
     phase runs with distance travelled, and a planted hand or foot moves back past the body exactly as fast as
     the body moves forward, so nothing slides on the ground. Weight goes onto the side that pulls (a roll of
     the hips and shoulders), the pelvis stays low.
   - wounded: a broken or lost leg is dragged straight behind (only the good one pushes); a bad arm stays
     tucked along the side and the other arm does all the pulling, slower and deeper. */
const CRAWL = {cyc: .76, st: .55, reach: .46};

/* once a frame, before the legs and arms: the crawl phase, how much the body moves, and the trunk.
   Returns null when this is not a low pose (the caller keeps its own). u: 0 standing .. 1 lying. */
/* how far down the body is, once a frame where 11-rig works out this.down: returns the value to use for it */
Rig.prototype.lowStep = function (e, dt, crawl) {
  const want = crawl ? 1 : 0, u0 = this.lowU ?? (this.first ? want : 0);
  /* the getting down: a steady second rather than a spring snapping into place */
  this.lowU = this.first ? want : want > u0 ? min(1, u0 + dt * 1.05) : max(0, u0 - dt * .95);
  return this.lowU;
};
Rig.prototype.lowBody = function (e, dt, v, x, z, fw, lf, gy, crawl) {
  if (this.mon || !(this.lowU > 0)) { this.cmv = 0; return null }
  const u = this.lowU;
  /* the phase advances with the ground covered, so planted hands and feet stay put */
  const mvT = crawl && u > .97 ? smooth(.04, .3, v) : 0;
  this.cmv = damp(this.cmv || 0, mvT, mvT > (this.cmv || 0) ? 5 : 3, dt);
  if (u > .97) this.cph = frac((this.cph || 0) + v * dt / CRAWL.cyc);
  const m = this.cmv, ph = this.cph || 0;
  /* trunk: from upright through a kneel with the hands down to flat on the forearms */
  const g = gy(x, z), kneel = smooth(0, .45, u), flat = smooth(.45, 1, u);
  const hipH = lerp(lerp(this.J.pel[1] * .98, .54, kneel), .14, flat);
  /* a body on its forearms: the chest is propped a little above the hips */
  /* (under a bed or a table: pressed flat, the head down) */
  { const K = this.k || 1 /* (the pose is reckoned in the person's own size) */, f = q => underAt((x + fw[0] * q) * K, e.pos[1] * K, (z + fw[2] * q) * K, .2); this.ndK = damp(this.ndK || 0, flat > .6 && (f(.95) || f(.5) || f(0)) ? 1 : 0, 6, dt) }
  const pitch = lerp(lerp(0, .55, kneel), PI / 2 - lerp(.2, .04, this.ndK), flat);
  /* the pull: weight rolls onto the side whose arm is pulling, the hips shift toward the leg that pushes */
  const s = sin(ph * TAU), c = cos(ph * TAU);
  const roll = flat * m * .11 * s, sway = flat * m * .035 * s, surge = flat * m * .015 * c;
  /* and the hips lift a little as the knee comes up under them */
  const lift = flat * m * .02 * abs(c);
  return {u, kneel, flat, m, ph, hipY: g + hipH + lift, pitch, roll, d: add(mul(lf, sway), mul(fw, surge))};
};

/* one leg (i 0 left, 1 right): where the ankle and the ball of the foot go, and which way the knee points */
Rig.prototype.lowLeg = function (e, i, L, hip, fw, lf, gy, A0, pole0) {
  const sg = i ? -1 : 1, ok = !e.limb || okL(e, 2 + i), Ln = this.l[2] + this.l[3];
  /* this leg pushes while the opposite arm pulls */
  const p = frac(L.ph + (i ? 0 : .5)), st = CRAWL.st, travel = st * CRAWL.cyc;
  /* stretched out behind, a little apart, toes in the ground */
  const ext = [-.92 * Ln, .06 + .02 * i];
  /* drawn up: the knee out to the side at the height of the hip, the inner foot on the ground */
  const drawn = [-.92 * Ln + travel, .08];
  let back, side, lift = 0;
  if (!ok) { back = -.95 * Ln; side = .1 }
  else if (p < st) { const q = p / st; back = lerp(drawn[0], ext[0], q); side = lerp(.36, .12, smooth(0, 1, q)) }
  else { const q = (p - st) / (1 - st); back = lerp(ext[0], drawn[0], smooth(0, 1, q)); side = lerp(.12, .36, smooth(0, 1, q)); lift = .025 * sin(PI * q) }
  /* resting: both legs out behind */
  back = lerp(-.9 * Ln, back, L.m); side = lerp(.13, side, L.m);
  const fl = [hip[0] + fw[0] * back + lf[0] * sg * side, 0, hip[2] + fw[2] * back + lf[2] * sg * side];
  fl[1] = gy(fl[0], fl[2]) + .07 + lift;
  /* the foot lies on its inner edge when drawn up, toes down when stretched out */
  let an = fl, ba = add(an, add(mul(fw, -.1), [lf[0] * sg * .03 * side, -.04, lf[2] * sg * .03 * side]));
  ba[1] = max(ba[1], gy(ba[0], ba[2]) + .025);
  const out = smooth(.12, .36, side);
  let pole = norm(mix3(add(mul(lf, sg * .4), [0, -1, 0]), add(mul(lf, sg), [0, -.25, 0]), out));
  if (L.flat < 1) {
    /* kneeling on the way down: the knees on the ground under the hips, the shins flat behind */
    const ka = [hip[0] - fw[0] * .44 + lf[0] * sg * .11, 0, hip[2] - fw[2] * .44 + lf[2] * sg * .11];
    ka[1] = gy(ka[0], ka[2]) + .07;
    const kb = add(ka, add(mul(fw, -.11), [0, -.035, 0])), kp = norm(add([0, -1, 0], mul(fw, .6)));
    if (L.flat > 0) { const q = L.flat; an = mix3(ka, an, q); ba = mix3(kb, ba, q); pole = norm(mix3(kp, pole, q)) }
    else { const q = L.kneel; an = mix3(A0.an, ka, q); ba = mix3(A0.ba, kb, q); pole = norm(mix3(pole0, kp, q)) }
  }
  return {an, ba, pole};
};

/* one arm: where the hand goes and which way the elbow points (out and down onto the ground) */
Rig.prototype.lowArm = function (e, i, L, sh, fw, lf, gy, t0, pole0) {
  const sg = i ? -1 : 1, ok = !e.limb || okL(e, i), both = !e.limb || (okL(e, 0) && okL(e, 1));
  const p = frac(L.ph + (i ? .5 : 0)), st = CRAWL.st, travel = st * CRAWL.cyc;
  /* one good arm does all the pulling: a longer reach, every cycle */
  const reach = CRAWL.reach + (both ? 0 : .08), near = reach - travel;
  let fwd, side = .17, lift = 0;
  if (p < st) fwd = lerp(reach, near, p / st);
  else { const q = (p - st) / (1 - st); fwd = lerp(near, reach, smooth(0, 1, q)); lift = .07 * sin(PI * q); side = .17 + .03 * sin(PI * q) }
  /* resting: both forearms on the ground in front, the hands a little in */
  fwd = lerp(.34, fwd, L.m); side = lerp(.13, side, L.m);
  let t = [sh[0] + fw[0] * fwd + lf[0] * sg * side, 0, sh[2] + fw[2] * fwd + lf[2] * sg * side];
  /* (a fist round something is thicker than an open hand: without this it is pressed into the ground and only the
     thing it holds can be seen) */
  const hl = (e.hold || [])[i], fist = ok && hl ? {tool: .055, light: .015}[hl.r] || 0 : 0;
  t[1] = gy(t[0], t[2]) + .045 + fist + lift;
  /* a hurt arm lies along the side */
  if (!ok) { t = [sh[0] - fw[0] * .15 + lf[0] * sg * .2, 0, sh[2] - fw[2] * .15 + lf[2] * sg * .2]; t[1] = gy(t[0], t[2]) + .06 }
  /* on the way down the hands go to the ground ahead of the knees first, and take the weight */
  let pole = norm(add(mul(lf, sg * .9), [0, -.55, 0]));
  if (L.flat < 1) {
    const h = [sh[0] + fw[0] * .12 + lf[0] * sg * .06, 0, sh[2] + fw[2] * .12 + lf[2] * sg * .06]; h[1] = gy(h[0], h[2]) + .04;
    const hp = norm(add(mul(fw, -1), mul(lf, sg * .3)));
    if (L.flat > 0) { t = mix3(h, t, L.flat); pole = norm(mix3(hp, pole, L.flat)) }
    else { /* linear in the kneel (itself eased), so a raised hand comes down at a steady pace, not in a rush half way */const q = L.kneel; t = mix3(t0, h, q); pole = norm(mix3(pole0, hp, q)) }
  }
  /* a jab or a shot from the ground: that arm goes forward off the elbow */
  const a = e.anim;
  if (a && (a.n == 'stab' || a.n == 'shot') && i == (a.w ?? 1) && ok) {
    const q = a.n == 'shot' ? 1 : smooth(0, .3, a.t / a.len) * smooth(1, .55, a.t / a.len), d = a.n == 'shot' ? aimDir(e) : fw;
    const j = add(sh, add(mul(d, a.n == 'shot' ? .5 : .62), mul(lf, sg * .05)));
    j[1] = max(j[1], gy(j[0], j[2]) + .1);
    t = mix3(t, j, q * L.flat);
  }
  return {t, pole};
};
