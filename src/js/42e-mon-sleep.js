/* ===== A monster asleep (owner message 433) =====
   When a night starts with the monsters asleep (setup.wake, 55-modes) they lie curled up on the ground, each in its own way, and breathe slowly. They
   do not turn: whoever plays one looks round it in third person, or out through its own half-shut eyes (88v-sleep-view). Waking, it gets up off the ground
   the way it does after a fall (42-body monDownStep). The pose is joints laid on the ground; 41 ragWrite makes the bones of them. */

/* how each lies: rolled over onto its right side by `roll` (0 flat on its belly, 90 on its side); the back bent forward (bend) and round to the right (side)
   at the waist, the chest, the neck and the head; th, sh: thigh and shin, ua, fa: upper arm and forearm, each [to its front, towards its head, towards its
   left], the right one first. They lie on their side with their knees drawn up and their head down on their arms, the Shrike on its folded legs, its wings shut and its head laid round */
const MSLEEP = {
  b: {roll: 56, tilt: -24, bend: [18, 20, 24, 16], side: [6, 8, 12, 8], th: [[.82, .38, -.10], [.86, .22, -.16]], sh: [[-.36, -.90, 0], [-.22, -.92, -.26]], ua: [[.84, .02, 0], [.80, -.34, -.40]], fa: [[.02, .97, .08], [.24, .80, -.50]]},
  p: {roll: 80, tilt: -26, bend: [20, 22, 24, 16], side: [0, 0, 6, 8], th: [[.80, .42, -.10], [.86, .26, -.12]], sh: [[-.42, -.88, 0], [-.30, -.92, -.16]], ua: [[.80, .05, 0], [.82, -.38, -.30]], fa: [[.05, .96, .10], [.36, .80, -.46]]},
  s: {roll: 90, tilt: -22, bend: [14, 16, 14, 18], side: [8, 10, 16, 12], th: [[.80, .40, -.20], [.84, .30, -.10]], sh: [[-.34, -.90, 0], [-.24, -.92, -.20]], ua: [[.80, .20, -.20], [.42, -.76, -.34]], fa: [[-.06, .90, .30], [.52, .10, -.84]]},
  f: {roll: 14, tilt: 2, bend: [4, 2, -30, 34], side: [6, 8, 70, 60], th: [[.30, .84, -.40], [.30, .84, .40]], sh: [[.25, -.92, -.10], [.25, -.92, .10]], ua: [[-.10, -.90, -.34], [-.10, -.90, .34]], fa: [[.16, .96, .14], [.16, .96, -.14]]},
  h: {roll: 86, tilt: -20, bend: [16, 20, 16, 12], side: [0, 0, 6, 6], th: [[.82, .30, 0], [.88, .18, -.08]], sh: [[-.40, -.90, 0], [-.32, -.92, -.14]], ua: [[.80, .15, 0], [.82, -.30, -.28]], fa: [[.05, .96, .1], [.36, .80, -.46]]},
};
const MSLP = new Map();
/* the joints in the sleeper's own frame: x to its left as it lies on its belly, y up, z the way its head points; in the rig's own measure */
function sleepJoints(J, k) {
  let P = MSLP.get(J); if (P) return P; P = {}; const s = MSLEEP[k], D = PI / 180, r = s.roll * D, X = [cos(r), sin(r), 0], F0 = [sin(r), -cos(r), 0], U0 = [0, 0, 1];
  /* a frame [left, head, front], turned on by b about its left and by w about its front */
  const turn = ([x, u, f], b, w) => { const u1 = add(mul(u, cos(b)), mul(f, sin(b))), f1 = add(mul(f, cos(b)), mul(u, -sin(b))); return [add(mul(x, cos(w)), mul(u1, sin(w))), add(mul(u1, cos(w)), mul(x, -sin(w))), f1] };
  const at = (f, v) => add(add(mul(f[0], v[0]), mul(f[1], v[1])), mul(f[2], v[2])), A = [turn([X, U0, F0], s.tilt * D, 0)]; s.bend.forEach((b, i) => A.push(turn(A[i], b * D, s.side[i] * D)));
  const [fp, fs, fc, fn, fh] = A;
  P.pel = [0, 0, 0]; P.spi = at(fp, sub(J.spi, J.pel)); for (const q of ['hiL', 'hiR']) P[q] = at(fp, sub(J[q], J.pel));
  P.che = add(P.spi, at(fs, sub(J.che, J.spi))); P.nec = add(P.che, at(fc, sub(J.nec, J.che))); for (const q of ['shL', 'shR']) P[q] = add(P.che, at(fc, sub(J[q], J.che)));
  P.hea = add(P.nec, at(fn, sub(J.hea, J.nec))); P.top = add(P.hea, mul(fh[1], k == 'h' ? .2 : .26));
  const way = (f, v) => norm(at(f, [v[2], v[1], v[0]]));
  [['R', 0], ['L', 1]].forEach(([S, i]) => {
    P['kn' + S] = madd(P['hi' + S], way(fp, s.th[i]), dist(J['hi' + S], J['kn' + S])); P['an' + S] = madd(P['kn' + S], way(fp, s.sh[i]), dist(J['kn' + S], J['an' + S])); P['ba' + S] = madd(P['an' + S], way(fp, [.75, -.6, 0]), dist(J['an' + S], J['ba' + S]));
    P['el' + S] = madd(P['sh' + S], way(fc, s.ua[i]), dist(J['sh' + S], J['el' + S])); P['wr' + S] = madd(P['el' + S], way(fc, s.fa[i]), dist(J['el' + S], J['wr' + S])); P['ha' + S] = madd(P['wr' + S], way(fc, s.fa[i]), dist(J['wr' + S], J['ha' + S])) });
  /* down onto the ground: the trunk by its own thickness, whatever of a limb would be in it comes to lie on it */
  const R = q => RAG_RAD[ragBase(q)] * (k == 'h' ? 1 : 1.35), lo = min(...['pel', 'spi', 'che', 'hiR', 'shR', 'hiL', 'shL'].map(q => P[q][1] - R(q)));
  for (const q in P) P[q][1] = max(P[q][1] - lo, R(q));
  /* the middle of the body over the place it stands on */
  const c = mix3(P.pel, P.nec, .5); for (const q in P) { P[q][0] -= c[0]; P[q][2] -= c[2] }
  MSLP.set(J, P); return P;
}
/* is this one asleep now? (A guest hears that they woke a moment before it sees it get up: it lies on for that long) */
function sleepsNow(e) {
  if (!e.mon || e.state != 'ok' || !G.setup || G.phase == 'menu' || !G.ents.includes(e)) return false;
  if (monAsleep()) { e.slT = T0; return true }
  return e.slT != null && T0 - e.slT < .6 && T0 >= e.slT && !G.host;
}
/* curled up on the ground: a shot well over it passes (40e, 40b, 54c, 87) */
const monLies = m => !!m.mon && sleepsNow(m);
/* the bones of a sleeper */
Rig.prototype.sleepStep = function (e, dt, gy) {   // (e and gy are in the rig's own measure, as in ragStep)
  const r = this.rag, P = sleepJoints(this.J, this.mon ? MK_KEYS[e.mtype] || 'b' : 'h'), c = cos(e.yaw), s = sin(e.yaw), id = (e.id || 0) * 1.3;
  /* a slow breath: in, held a moment, out */
  const t = (T0 / 5.2 + id) % 1, br = smooth(0, .36, t) * smooth(.92, .46, t), y0 = e.pos[1];
  for (const q of RAGK) {
    const l = P[q], x = e.pos[0] + l[0] * c + l[2] * s, z = e.pos[2] - l[0] * s + l[2] * c, g = clamp(gy(x, z, y0 + .6), y0 - .45, y0 + .45), w = {che: 1, shL: .9, shR: .35, nec: .5, spi: .55, elL: .6}[q] || 0;
    const a = [x, g + l[1] + br * .035 * w, z]; r.p[q] = a; r.o[q] = [...a]; r.pp[q] = [...a];
  }
  r.sleep = 1; r.still = 9; r.calm = 1; r.hit = 2; r.t = 3; r.face = null; this.mix = 0; this.ragWrite(e);
};
/* drawn as one who is down, with these joints in place of the falling body's */
for (const C of [Rig, SkinRig, ShrikeRig]) {
  const f = C.prototype.update; if (!Object.prototype.hasOwnProperty.call(C.prototype, 'update')) continue;
  C.prototype.update = function (e, dt, g) {
    if (!sleepsNow(e)) return f.call(this, e, dt, g);
    /* never posed yet: it stands up once, what follows needs its joints and its size to begin from */
    if (!this.P.pel || this.first) for (let i = 0; i < 2; i++) f.call(this, e, .033, g);
    const H = this.hum; this.ragStep = this.sleepStep; this.slp = 1; if (H) H.ragStep = H.sleepStep; e.state = 'down';
    try { return f.call(this, e, dt, g) } finally { e.state = 'ok'; this.slp = 0; delete this.ragStep; if (H) delete H.ragStep }
  };
}
/* awake (the host): up off the ground from how it lay, quickly */
function sleepUp(m) {
  if (m.state != 'ok') return; const f = isShrike(m) ? .2 : 1.45;
  m.fallK = [0, 0, 0]; m.downT = 1.7; setState(m, 'down'); m.deadDir = 1; m.lie = f; m.gy = round(wrapA(m.yaw) * 100) / 100; m.go = [m.pos[0], m.pos[2]]; m.gp = 0; m.gwait = .25; m.flopT = 0;
}
