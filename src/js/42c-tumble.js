/* ===== Falling off something: the body leads, the person goes with it =====
   Someone knocked or slipped off a log, a deck or a ledge is a ragdoll in the air (41-ragdoll). While it falls, where the
   body is is where the person is: the position, and with it the camera, the water and what is heard, goes down with
   it. (It used to drop to the ground below at once: the camera looked at the river bed while the body was still up there.)
   Host-side; what every page needs to show it (e.tb, 1 while falling free) goes over the wire with packCross (88). */

/* the lowest point of the body, the hips, and where the hips' support is */
function bodyLow(e) {
  const R = e.rig && e.rig.rag; if (!R) return null;
  const k = e.rig.k || 1, p = R.p; let lo = 1e9;
  for (const q of RAGK) lo = min(lo, (p[q][1] - R.rad[q]) * k);
  return { lo, x: p.pel[0] * k, y: p.pel[1] * k, z: p.pel[2] * k, R, k };
}
/* what is under the hips at height y: the top of a log they are lower than is not (41-ragdoll logsOver) */
function under(x, z, y) { surf.und = -.1; const h = surf(x, z, y + .1); surf.und = null; return h }
/* a body metres away from its person (whoever held them was moved in one go): the body comes to the person, never the
   person to it. Step by step the two are never more than a hand apart */
function bodyBack(e, B) {
  const d = [e.pos[0] - B.x, e.pos[1] - B.lo, e.pos[2] - B.z].map(v => v / B.k), R = B.R;
  for (const q of RAGK) for (const s of [R.p, R.pp, R.o]) s[q] = add(s[q], d);
  return bodyLow(e);
}
/* one step of a body in the air (downStep, monDownStep, 42-body): true while it is still falling */
function bodyFalls(e, dt) {
  if (e.ground) { e.tb = 0; e.tbY = null; return false }
  let B = bodyLow(e); if (B && hypot(B.x - e.pos[0], B.z - e.pos[2]) > 5) B = bodyBack(e, B); e.tbY ??= max(e.pos[1], e.fallY != null && e.fallY - e.pos[1] < 1 ? e.fallY : -1e9);
  if (!B) {
    /* the first step: the ragdoll starts at the next pose (11-rig pose0), so it is only thrown through the air here */
    if (e.st > .3) { e.tb = 0; return false }
    e.tb = 1; e.vel[1] -= 9.8 * dt; for (let i = 0; i < 3; i++) e.pos[i] += e.vel[i] * dt;
    e.pos[1] = max(e.pos[1], surf(e.pos[0], e.pos[2], e.pos[1] + .5)); return true;
  }
  const { R, k, lo } = B, q = wQ(B.x, B.z), g = under(B.x, B.z, B.y), wet = q && q.L - g > .2, u = R.p.pel, uo = R.o.pel;
  e.tbY = max(e.tbY, lo);
  /* down: the hips near what is under them, in the water, or hung up on something */
  /* (the creature is so long in its limbs that it can come to rest propped on them, its hips a metre up: that is down too) */
  const hung = R.still > .3, down = B.y - g < (e.mon ? .5 : .42) * k || wet && B.y < q.L + .04 || e.mon && lo - g < .2 && R.still > .1 || R.t > 5;
  if (!down) {
    e.tb = e.tbY - max(g, wet ? q.L : -1e9) > .5 ? 1 : 0;
    e.pos = [B.x, lo, B.z]; e.vel = [0, 1, 2].map(i => (u[i] - uo[i]) * 90 * k); e.vel[1] = min(e.vel[1], 0);
    /* balanced over a log or a rail with nothing under the hips: it slides off to the side they hang */
    if (hung) { let cx = 0, cz = 0, n = 0; for (const j of RAGK) { const a = R.p[j]; if (a[1] - R.rad[j] < surf(a[0] * k, a[2] * k, a[1] * k + .35) / k + .03) { cx += a[0]; cz += a[2]; n++ } }
      const d = norm([u[0] - cx / max(1, n) + .01, 0, u[2] - cz / max(1, n)]); for (const j of RAGK) { R.o[j][0] -= d[0] * .9 / 90 / k; R.o[j][2] -= d[2] * .9 / 90 / k } R.still = 0 }
    return true;
  }
  /* it lands: as hard as the way it came down (the tables of 42b-ground count in the gravity people walk under), the water
     softens it */
  const fl = wet ? max(g, min(lo, q.L - .1)) : g, dep = wet ? q.L - g : 0, v = sqrt((e.mon ? 40 : 34) * max(0, e.tbY - (wet ? q.L : g)));
  e.landed = v * (wet ? 1 - .8 * smooth(.25, 1.2, dep) : siloSoft([B.x, fl, B.z])); e.pos = [B.x, fl, B.z]; e.vel = [0, 0, 0]; e.ground = true; e.tb = 0; e.tbY = null; e.liftY = null; e.sf = undefined;
  if (e.landed > 1.5) emit('snd', wet ? { n: 'step', p: e.pos, v: 1, s: 'water', id: e.id } : { n: 'fall', p: e.pos, id: e.id });
  return false;
}
/* the height a camera on this body starts from: a body in the water is looked at above it, not from the bed */
const camBase = e => (e.state == 'down' || e.state == 'crawl') && e.ground && e.wL != null ? max(e.pos[1], e.wL - .35) : e.pos[1];

/* ---------- how a living body falls ----------
   Not a doll: the arms wheel for something to hold, the legs kick for the ground, one hand catches at what it slipped off and
   slides off it. Added to the ragdoll's own muscles (41-ragdoll ragStep) while e.tb is on. Joint targets in the
   body's own frames, so they turn with it. */
Rig.prototype.ragFlail = function (e, REL, dt) {
  const r = this.rag, on = e.tb && !this.mon && !e.torn ? 1 : 0; r.fk = damp(r.fk || 0, on, on ? 16 : 9, dt); if (r.fk < .02) return REL;
  const c = this.clk * 10.5, J = this.J, o = {}, k = r.fk, sd = (e.seed || 0) * 3;
  for (const q in REL) o[q] = REL[q];
  for (const [S, sg] of [['L', 1], ['R', -1]]) {
    const a = c + (sg > 0 ? 0 : 2.4) + sd, sh = REL['sh' + S], la = dist(J.shL, J.elL), lb = dist(J.elL, J.wrL), lh = dist(J.wrL, J.haL);
    /* a wide wheel of the whole arm, the elbow a little bent and trailing */
    const d = norm([sg * (.75 + .3 * sin(a * .5)), .35 + .85 * sin(a), .25 + .8 * cos(a)]), d2 = norm([d[0] * .8 + sg * .1, d[1] + .45 * cos(a), d[2] - .5 * sin(a) + .2]);
    const el = madd(sh, d, la), wr = madd(el, d2, lb), ha = madd(wr, d2, lh);
    o['el' + S] = mix3(REL['el' + S], el, k); o['wr' + S] = mix3(REL['wr' + S], wr, k); o['ha' + S] = mix3(REL['ha' + S], ha, k);
    /* the legs run in the air, one drawn up while the other reaches */
    const hi = REL['hi' + S], lt = dist(J.hiL, J.knL), ls = dist(J.knL, J.anL), b = sin(c * .8 + (sg > 0 ? 0 : PI) + sd), th = .55 + .6 * b, kb = .5 + .55 * (1 - b);
    const u = norm([sg * .28, -cos(th), sin(th)]), s = norm([sg * .1, -cos(th - kb * 1.3), sin(th - kb * 1.3)]), kn = madd(hi, u, lt), an = madd(kn, s, ls);
    o['kn' + S] = mix3(REL['kn' + S], kn, k); o['an' + S] = mix3(REL['an' + S], an, k); o['ba' + S] = mix3(REL['ba' + S], madd(an, norm([0, -.55, .8]), dist(J.anL, J.baL)), k);
  }
  return o;
};
/* the hand that catches at the log: for the first moments the nearer one goes to its surface and drags along it */
Rig.prototype.ragClutch = function (e, dt) {
  const r = this.rag, k = this.k || 1, p = r.p; if (r.gl === undefined) {
    r.gl = null; if (!this.mon && e.tb) { let bd = 1.6; solids(p.pel[0] * k, p.pel[2] * k, 5, c => { for (const l of c.clogs || c.logs) { const d = spSeg(l, p.pel[0] * k, p.pel[2] * k); if (d < bd && l.a[1] < p.pel[1] * k + .6) { bd = d; r.gl = l } } }) }
  }
  const l = r.gl; if (!l || r.t > .62) return; const sL = dist2(p.shL, [l.x / k, 0, l.z / k]), sR = dist2(p.shR, [l.x / k, 0, l.z / k]);
  const S = r.gs_ || (r.gs_ = sL < sR ? 'L' : 'R'), h = p['ha' + S], x = h[0] * k, z = h[2] * k, dx = l.b[0] - l.a[0], dz = l.b[2] - l.a[2], t = clamp(((x - l.a[0]) * dx + (z - l.a[2]) * dz) / (l.l * l.l));
  const cx = lerp(l.a[0], l.b[0], t), cy = lerp(l.a[1], l.b[1], t), cz = lerp(l.a[2], l.b[2], t), out = norm([p['sh' + S][0] * k - cx, max(.25, p['sh' + S][1] * k - cy), p['sh' + S][2] * k - cz]), R = l.r * (1 - .25 * t) + .03;
  const T = [(cx + out[0] * R) / k, (cy + out[1] * R) / k, (cz + out[2] * R) / k]; if (dist(T, p['sh' + S]) > .78) return;
  const s = .2 * smooth(.02, .12, r.t) * smooth(.62, .4, r.t);
  for (const q of ['wr', 'ha']) { const a = p[q + S], b = r.o[q + S]; for (let i = 0; i < 3; i++) { const d = (T[i] - a[i]) * s; a[i] += d; b[i] += d * .8 } }
};
