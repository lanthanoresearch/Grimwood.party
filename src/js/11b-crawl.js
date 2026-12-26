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
  /* turning is crawling too (owner message 236): the hands are planted to the side and walk the chest round, the legs the other way */
  { const y = atan2(fw[0], fw[2]), w = this.lyw == null || !(dt > 0) ? 0 : clamp(wrapA(y - this.lyw) / dt, -4, 4); this.lyw = y; this.low_ = damp(this.low_ || 0, w, 9, dt) }
  const tn = crawl && u > .97 ? this.low_ : 0, va = v + abs(tn), tf = va > .01 ? v / va : 1, tw = va > .05 ? tn * CRAWL.st * CRAWL.cyc / va : 0;
  const mvT = crawl && u > .97 ? smooth(.04, .3, va) : 0;
  this.cmv = damp(this.cmv || 0, mvT, mvT > (this.cmv || 0) ? 5 : 3, dt);
  if (u > .97) this.cph = frac((this.cph || 0) + va * dt / CRAWL.cyc);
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
  return {u, kneel, flat, m, ph, tf, tw, hipY: g + hipH + lift, pitch, roll, d: add(mul(lf, sway), mul(fw, surge))};
};

/* while the body comes round, a hand or a foot that is on the ground stays on that very spot until it is lifted: j 0/1 hands, 2/3 feet */
Rig.prototype.lowPlant = function (j, q, p, L) {
  const P = this.lpl || (this.lpl = [null, null, null, null]), st = CRAWL.st, k = smooth(.04, .16, abs(L.tw)) * L.m; let o = P[j]; if (k <= 0 || L.flat < .97) { P[j] = null; return }
  if (p < st) { if (!o || !o.on) o = P[j] = {x: q[0], z: q[2], on: 1}; const dx = o.x - q[0], dz = o.z - q[2], d = hypot(dx, dz), f = d > .3 ? .3 / d : 1; if (f < 1) { o.x = q[0] + dx * f; o.z = q[2] + dz * f } q[0] += dx * f * k; q[2] += dz * f * k }
  else if (o) { if (o.on) { o.on = 0; o.dx = o.x - q[0]; o.dz = o.z - q[2] } const e = 1 - smooth(0, .6, (p - st) / (1 - st)); q[0] += o.dx * e * k; q[2] += o.dz * e * k }
};
/* one leg (i 0 left, 1 right): where the ankle and the ball of the foot go, and which way the knee points */
Rig.prototype.lowLeg = function (e, i, L, hip, fw, lf, gy, A0, pole0) {
  const sg = i ? -1 : 1, ok = !e.limb || okL(e, 2 + i), Ln = this.l[2] + this.l[3];
  /* this leg pushes while the opposite arm pulls */
  const p = frac(L.ph + (i ? 0 : .5)), st = CRAWL.st, travel = st * CRAWL.cyc * lerp(.45, 1, L.tf);
  /* stretched out behind, a little apart, toes in the ground */
  const el = lerp(.76, .92, L.tf), ext = [-el * Ln, .06 + .02 * i];
  /* drawn up: the knee out to the side at the height of the hip, the inner foot on the ground */
  const drawn = [-el * Ln + travel, .08];
  let back, side, lift = 0;
  if (!ok) { back = -.95 * Ln; side = .1 }
  else if (p < st) { const q = p / st; back = lerp(drawn[0], ext[0], q); side = lerp(.36, .12, smooth(0, 1, q)) }
  else { const q = (p - st) / (1 - st); back = lerp(ext[0], drawn[0], smooth(0, 1, q)); side = lerp(.12, .36, smooth(0, 1, q)); lift = .025 * sin(PI * q) }
  /* turning: a planted foot stays where it is while the body comes round over it */
  const ro = L.tw * -.7 * (p < st ? .5 - p / st : smooth(0, 1, (p - st) / (1 - st)) - .5) * L.m * (ok ? 1 : 0), tl = clamp(ro, -.24, .24);
  /* resting: both legs out behind, all but straight */
  back = lerp(-.96 * Ln, back, L.m); side = lerp(.13, side, L.m);
  const fl = [hip[0] + fw[0] * back + lf[0] * (sg * side + tl), 0, hip[2] + fw[2] * back + lf[2] * (sg * side + tl)];
  if (ok) this.lowPlant(2 + i, fl, p, L); fl[1] = gy(fl[0], fl[2]) + .07 + lift;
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
  if (L.flat > 0) pole = this.kneeOut(hip, an, pole, mul(lf, sg), gy, L.flat);
  return {an, ba, pole};
};
/* the knee lies on the ground, not in it (owner message 247): a leg that would bend down into the floor bends out to the side, just
   as far round as it must. The knee can be anywhere on a circle about the line from hip to ankle; this picks where on it */
const KNEE_R = .078;
Rig.prototype.kneeOut = function (hip, an, pole, out, gy, k) {
  const a = this.l[2], b = this.l[3], v = sub(an, hip), d = len(v) || 1e-4, n = mul(v, 1 / d); if (d >= a + b - 1e-3) return pole;
  const s = clamp((a * a - b * b + d * d) / (2 * d), -a, a), r = sqrt(max(0, a * a - s * s)), c = madd(hip, n, s); if (r < .004) return pole;
  const p = norm(madd(pole, n, -dot(pole, n))), y = q => max(gy(c[0] + q[0] * r, c[2] + q[2] * r), gy(c[0], c[2])) + KNEE_R; if (c[1] + p[1] * r >= y(p)) return p;
  const U = madd([0, 1, 0], n, -n[1]), ul = len(U); if (ul < .2) return p; const u = mul(U, 1 / ul); let w = cross(n, u); if (dot(w, out) < 0) w = mul(w, -1);
  let q = w; for (let i = 0; i < 2; i++) { const t = clamp((y(q) - c[1]) / (r * ul), -1, 1); q = add(mul(u, t), mul(w, sqrt(1 - t * t))) }
  return k < 1 ? norm(mix3(p, q, smooth(0, .5, k))) : q;
};

/* one arm: where the hand goes and which way the elbow points (out and down onto the ground) */
Rig.prototype.lowArm = function (e, i, L, sh, fw, lf, gy, t0, pole0) {
  const sg = i ? -1 : 1, ok = !e.limb || okL(e, i), both = !e.limb || (okL(e, 0) && okL(e, 1));
  const p = frac(L.ph + (i ? .5 : 0)), st = CRAWL.st, travel = st * CRAWL.cyc;
  /* one good arm does all the pulling: a longer reach, every cycle */
  const reach = lerp(.25, CRAWL.reach + (both ? 0 : .08), L.tf) /* (a hand set down to the side is nearer: the arm is only so long) */, near = reach - travel * L.tf, tl = clamp(L.tw * .85 * (p < st ? .5 - p / st : smooth(0, 1, (p - st) / (1 - st)) - .5) * L.m, -.27, .27);   /* (turning: planted to the side it goes to, and the chest is walked round it) */
  let fwd, side = .17, lift = 0;
  if (p < st) fwd = lerp(reach, near, p / st);
  else { const q = (p - st) / (1 - st); fwd = lerp(near, reach, smooth(0, 1, q)); lift = .07 * sin(PI * q); side = .17 + .03 * sin(PI * q) }
  /* resting: both forearms on the ground in front, the hands a little in */
  fwd = lerp(.34, fwd, L.m); side = lerp(.13, side * lerp(.55, 1, L.tf), L.m);
  let t = [sh[0] + fw[0] * fwd + lf[0] * (sg * side + tl), 0, sh[2] + fw[2] * fwd + lf[2] * (sg * side + tl)];
  if (ok) this.lowPlant(i, t, p, L);
  /* (a fist round something is thicker than an open hand: without this it is pressed into the ground and only the
     thing it holds can be seen) */
  const hl = (e.hold || [])[i], fist = ok && hl ? {tool: .055, light: .03}[hl.r] || .04 : 0;
  /* the wrist sits back of the hand: where the hand lies over a body (or any raised ground) under its
     fingers, the wrist comes up too, so the hand never passes into what it is crawling over */
  let gh = gy(t[0], t[2]);
  for (const [ax, az] of [[.11, 0], [-.05, 0], [.05, .09], [.05, -.09]]) gh = max(gh, gy(t[0] + (ax * fw[0] + az * lf[0]), t[2] + (ax * fw[2] + az * lf[2])));
  t[1] = gh + .045 + fist + lift;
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
