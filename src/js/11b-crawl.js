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
  /* (fully down it stays at 1: it used to dip by a step every other frame, and below 31 frames a second the crawl switched off and on with it) */
  this.lowU = this.first || want == u0 ? want : want > u0 ? min(1, u0 + dt * 1.05) : max(0, u0 - dt * .95);
  return this.lowU;
};
Rig.prototype.lowBody = function (e, dt, v, x, z, fw, lf, gy, crawl) {
  if (this.mon || !(this.lowU > 0)) { this.cmv = 0; return null }
  const u = this.lowU;
  /* the phase advances with the ground covered, so planted hands and feet stay put */
  /* turning is crawling too (owner message 236): the hands are planted to the side and walk the chest round, the legs the other way */
  { const y = atan2(fw[0], fw[2]), w = this.lyw == null || !(dt > 0) ? 0 : clamp(wrapA(y - this.lyw) / dt, -4, 4); this.lyw = y; this.low_ = damp(this.low_ || 0, w, 9, dt) }
  const tn = crawl && u > .97 ? this.low_ : 0, va = v + abs(tn), tf = va > .01 ? v / va : 1, tw = va > .05 ? tn * CRAWL.st * CRAWL.cyc / va * smooth(.05, .4, va) /* (coming to rest a planted hand is let go over a moment, not at once) */ : 0;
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
  /* the trunk lies along the ground: up a slope, down one, across one, and over what is low enough to crawl over (a stone, a root) */
  { let A = 0, B = 0, up = 0;
    if (flat > 0) {
      const at = q => gy(x + fw[0] * q, z + fw[2] * q) - g, h = [at(.22), at(.45), at(.7)], j = (h[0] / .22 + h[1] / .45 + h[2] / .7) / 3;
      A = clamp(max(j, (h[0] - .05) / .22, (h[1] - .07) / .45, (h[2] - .12) / .7), -.55, .6); up = clamp(max(h[0] - .05 - A * .22, at(-.22) - .05 + A * .22), 0, .12);
      const l = q => gy(x + fw[0] * .35 + lf[0] * q, z + fw[2] * .35 + lf[2] * q); B = clamp((l(.24) - l(-.24)) / .48, -.45, .45);
    }
    const K = this.lieA == null || this.first ? 1 : 1 - exp(-7 * dt); this.lieA = lerp(this.lieA || 0, A, K); this.lieB = lerp(this.lieB || 0, B, K); this.lieU = lerp(this.lieU || 0, up, K) }
  const pitch = lerp(lerp(0, .55, kneel), PI / 2 - lerp(.2, .04, this.ndK) - atan2(this.lieA, 1), flat);
  /* the pull: weight rolls onto the side whose arm is pulling, the hips shift toward the leg that pushes */
  const s = sin(ph * TAU), c = cos(ph * TAU);
  const roll = flat * m * .11 * s, sway = flat * m * .035 * s, surge = flat * m * .015 * c;
  /* and the hips lift a little as the knee comes up under them */
  const lift = flat * (m * .02 * abs(c) + this.lieU);
  this.lieTight(x, z, fw, lf, dt);
  return {u, kneel, flat, m, ph, tf, tw, lean: flat * atan2(this.lieB, 1), up: this.lieA, hipY: g + hipH + lift, pitch, roll, d: add(mul(lf, sway), mul(fw, surge))};
};

/* the height of what a lying body is on (world), and what stands near it (42d) */
Rig.prototype.lieBase = function (x, y, z) {
  const k = this.k || 1, C = this.lieC || (this.lieC = {}), Y = y * k; lieNear(x * k, Y, z * k, C); this.lieW = Y;
  return this.lieY = C.on ? Y + .45 : Y;
};
/* how much room there is for the elbows and knees to go out to the sides: 1 all of it, 0 none (a trunk or a wall right beside): lieT [arm L, arm R, leg L, leg R];
   and how far ahead of the shoulders each hand can go before something is in its way: lieF */
const LIE_SIDE = [[[.5, .34], [.62, .34], [.62, .46]], [[.02, .3], [-.3, .3], [.02, .46], [-.35, .4]]], LIE_AHEAD = [.06, .16, .26, .36, .46, .56];
Rig.prototype.lieTight = function (x, z, fw, lf, dt) {
  const T = this.lieT || (this.lieT = [1, 1, 1, 1]), F = this.lieF || (this.lieF = [1, 1]), C = this.lieC, y = this.lieW, k = this.k || 1, p = [0, 0, 0];
  const put = (f, q) => { p[0] = x + fw[0] * f + lf[0] * q; p[2] = z + fw[2] * f + lf[2] * q; const X = p[0], Z = p[2]; lieClear(p, .075, k, y, C); return p[0] == X && p[2] == Z ? 0 : hypot(p[0] - X, p[2] - Z) };
  for (let j = 0; j < 4; j++) {
    const s = j & 1 ? -1 : 1; let w = 1;
    for (const [f, q] of LIE_SIDE[j >> 1]) { const d = put(f, q * s); if (d) w = min(w, (q - .2 - d) / .26) }
    T[j] = this.first ? clamp(w) : damp(T[j], clamp(w), w < T[j] ? 14 : 5, dt);
    if (j < 2) { let r = .7; for (const a of LIE_AHEAD) { const d = put(.5 + a, .17 * s); if (d) { r = a - .1 - min(d, .1); break } } F[j] = this.first ? r : damp(F[j], r, r < F[j] ? 16 : 5, dt) }
  }
};
/* how deep a round piece r thick at q is in what stands there (a knee turned up is higher than the rest of the body: under a bench it meets the seat) */
Rig.prototype.lieDeep = function (q, r) { const p = [q[0], 0, q[2]], k = this.k || 1; lieClear(p, r, k, this.lieW, this.lieC, q[1] ? max(LIEH, (q[1] + r * .8) * k - this.lieW) : LIEH); return p[0] == q[0] && p[2] == q[2] ? 0 : hypot(p[0] - q[0], p[2] - q[2]) };
/* a hand reaches along the way from the shoulder, never through a thing to its far side: it stops where the fingers meet it (more: how far they are ahead of the wrist) */
Rig.prototype.lieReach = function (i, sh, t, r, more, dt) {
  const dx = t[0] - sh[0], dz = t[2] - sh[2], l = hypot(dx, dz), Q = this.lieQ || (this.lieQ = [1, 1]); if (l < .02) return t; const L = l + more, at = s => this.lieDeep([sh[0] + dx / l * s, 0, sh[2] + dz / l * s], r) > .025;   /* (past the side of a thing it may brush along it) */
  let a = 0, b = 0, k = 1; for (let s = min(.14, L); ; s = min(L, s + .09)) { if (at(s)) { b = s; break } a = s; if (s >= L) break }
  if (b) { for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (at(m)) b = m; else a = m } k = clamp((a - more) / l, .12 / l, 1) }
  /* (drawn in and let out at the pace of a hand) */
  const q = Q[i] = this.first ? k : Q[i] + clamp(k - Q[i], -9 * dt, 4 * dt); return q < .999 ? [sh[0] + dx * q, t[1], sh[2] + dz * q] : t;
};
/* and an open hand on the ground turns aside at the wrist where its fingers would go into something */
Rig.prototype.lieHand = function (i, wr, d, k, dt) {
  const H = this.lieH || (this.lieH = [0, 0]); let w = 0;
  if (k > .5) { const at = a => { const c = cos(a), s = sin(a), x = d[0] * c + d[2] * s, z = d[2] * c - d[0] * s; return this.lieDeep([wr[0] + x * .15, 0, wr[2] + z * .15], .035) + this.lieDeep([wr[0] + x * .08, 0, wr[2] + z * .08], .04) }; let m = at(0); if (m > .004) for (const a of [.35, -.35, .7, -.7, 1, -1]) { const q = at(a) + abs(a) * .008 + abs(a - H[i]) * .01; if (q < m) { m = q; w = a } } }
  H[i] = this.first ? w : damp(H[i], w, 14, dt); const D = this.lieD || (this.lieD = []); if (abs(H[i]) < .01) return D[i] = d; const c = cos(H[i]), s = sin(H[i]); return D[i] = [d[0] * c + d[2] * s, d[1], d[2] * c - d[0] * s];
};
/* the wrist gives way by as much as the fingers (where they pointed a moment ago) would go in */
Rig.prototype.lieOpen = function (i, sh, t, dt) {
  const d = this.lieD && this.lieD[i], O = this.lieO || (this.lieO = [[0, 0], [0, 0]]), o = O[i]; let x = 0, z = 0;
  if (d && !this.first) for (const [f, r] of [[.15, .035], [.08, .045]]) { const q = [t[0] + x + d[0] * f, 0, t[2] + z + d[2] * f], X = q[0], Z = q[2]; lieClear(q, r, this.k || 1, this.lieW, this.lieC); x += q[0] - X; z += q[2] - Z }
  const l = hypot(x, z); if (l > .16) { x *= .16 / l; z *= .16 / l } const k = 1 - exp(-(l > hypot(o[0], o[1]) ? 26 : 9) * dt); o[0] += (x - o[0]) * k; o[1] += (z - o[1]) * k; t[0] += o[0]; t[2] += o[1];
};
/* the elbow or the knee (j: 0/1 arms, 2/3 legs) turned about the line from a to b just so far that it, and the limb either side of it, is beside a thing and not in it */
Rig.prototype.lieBend = function (j, a, b, l1, l2, pole, r, gy, dt) {
  const v = sub(b, a), d = len(v) || 1e-4, n = mul(v, 1 / d), A = this.lieJ || (this.lieJ = [0, 0, 0, 0]); let w = 0;
  if (d < l1 + l2 - .004) {
    const s = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = sqrt(max(0, l1 * l1 - s * s)), c = madd(a, n, s), p = norm(madd(pole, n, -dot(pole, n))), u = cross(n, p);
    const bad = q => { const x = add(c, add(mul(p, cos(q) * h), mul(u, sin(q) * h))); return this.lieDeep(x, r) + this.lieDeep(mix3(a, x, .6), r) + this.lieDeep(mix3(x, b, .45), r * .8) + max(0, gy(x[0], x[2]) + .05 - x[1]) * (j > 1 ? q ? 1.5 : 0 : 1) };
    let m = bad(0); if (m > .004) for (const q of [.35, -.35, .7, -.7, 1.1, -1.1]) { const e = bad(q) + abs(q) * .012 + abs(q - A[j]) * .05; if (e < m) { m = e; w = q } }
    A[j] = this.first ? w : A[j] + clamp((w - A[j]) * (1 - exp(-16 * dt)), -9 * dt, 9 * dt);
    if (abs(A[j]) > .01) return add(mul(p, cos(A[j])), mul(u, sin(A[j])));
  } else A[j] = 0;
  return pole;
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
  const p = frac(L.ph + (i ? 0 : .5)), st = CRAWL.st, room = (this.lieT || [1, 1, 1, 1])[2 + i], travel = st * CRAWL.cyc * lerp(.45, 1, L.tf) * lerp(.25, 1, room);
  /* stretched out behind, a little apart, toes in the ground */
  const el = lerp(.76, .92, L.tf), ext = [-el * Ln, .06 + .02 * i];
  /* drawn up: the knee out to the side at the height of the hip, the inner foot on the ground */
  const drawn = [-el * Ln + travel, .08];
  let back, side, lift = 0;
  if (!ok) { back = -.95 * Ln; side = .1 }
  else if (p < st) { const q = p / st; back = lerp(drawn[0], ext[0], q); side = lerp(.36, .12, smooth(0, 1, q)) }
  else { const q = (p - st) / (1 - st); back = lerp(ext[0], drawn[0], smooth(0, 1, q)); side = lerp(.12, .36, smooth(0, 1, q)); lift = .025 * sin(PI * q) }
  side = lerp(min(side, .1), side, room);   /* no room to the side: that leg is pushed straight back */
  /* turning: a planted foot stays where it is while the body comes round over it */
  const ro = L.tw * -.7 * (p < st ? .5 - p / st : smooth(0, 1, (p - st) / (1 - st)) - .5) * L.m * (ok ? 1 : 0), tl = clamp(ro, -.24, .24);
  /* resting: both legs out behind, all but straight */
  back = lerp(-.96 * Ln, back, L.m); side = lerp(.13, side, L.m);
  const fl = [hip[0] + fw[0] * back + lf[0] * (sg * side + tl), 0, hip[2] + fw[2] * back + lf[2] * (sg * side + tl)];
  if (ok) this.lowPlant(2 + i, fl, p, L); { const o = [fl[0] - fw[0] * .19, 0, fl[2] - fw[2] * .19], X = o[0], Z = o[2]; lieClear(o, .06, this.k || 1, this.lieW, this.lieC); fl[0] += o[0] - X; fl[2] += o[2] - Z } lieClear(fl, .075, this.k || 1, this.lieW, this.lieC); fl[1] = gy(fl[0], fl[2]) + .07 + lift;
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
  if (L.flat > 0) pole = this.lieBend(2 + i, hip, an, this.l[2], this.l[3], this.kneeOut(hip, an, pole, mul(lf, sg), gy, L.flat), .085, gy, this.rdt || 0);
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
  /* something in the way ahead: the hand goes only as far as that */
  const room = (this.lieT || [1, 1, 1, 1])[i]; fwd = min(fwd, max(.02, (this.lieF || [1, 1])[i]));
  t[0] = sh[0] + fw[0] * fwd + lf[0] * (sg * side + tl); t[2] = sh[2] + fw[2] * fwd + lf[2] * (sg * side + tl);
  if (ok) this.lowPlant(i, t, p, L); lieClear(t, .07, this.k || 1, this.lieW, this.lieC); if (L.flat > .5) { t = this.lieReach(i, sh, t, .05, .15, this.rdt || 0); this.lieOpen(i, sh, t, this.rdt || 0) }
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
  let pole = norm(mix3(add(mul(fw, -1), [0, -.25, 0]), add(mul(lf, sg * .9), [0, -.55, 0]), room));   /* (no room to the side: the elbow is tucked in along the ribs) */
  if (L.flat < 1) {
    const h = [sh[0] + fw[0] * .12 + lf[0] * sg * .06, 0, sh[2] + fw[2] * .12 + lf[2] * sg * .06]; h[1] = gy(h[0], h[2]) + .04;
    const hp = norm(add(mul(fw, -1), mul(lf, sg * .3)));
    if (L.flat > 0) { t = mix3(h, t, L.flat); pole = norm(mix3(hp, pole, L.flat)) }
    else { /* linear in the kneel (itself eased), so a raised hand comes down at a steady pace, not in a rush half way */const q = L.kneel; t = mix3(t0, h, q); pole = norm(mix3(pole0, hp, q)) }
  }
  /* a jab or a shot from the ground: that arm goes forward off the elbow */
  const a = e.anim;
  if (a && (a.n == 'stab' || a.n == 'shot') && i == (a.w ?? handI(e)) && ok) {
    const q = a.n == 'shot' ? 1 : smooth(0, .3, a.t / a.len) * smooth(1, .55, a.t / a.len), d = a.n == 'shot' ? aimDir(e) : fw;
    const j = add(sh, add(mul(d, a.n == 'shot' ? .5 : .62), mul(lf, sg * .05)));
    j[1] = max(j[1], gy(j[0], j[2]) + .1);
    t = mix3(t, j, q * L.flat);
  }
  if (L.flat > .5 && ok) pole = this.lieBend(i, sh, t, this.l[0], this.l[1], pole, .06, gy, this.rdt || 0);
  return {t, pole};
};
