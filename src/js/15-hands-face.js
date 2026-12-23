/* Hands and face for people: finger bones that close around whatever is held, blinking, eye movement
   and the mouth. Runs after every pose (including the ragdoll), in the rig's unscaled space.

   Finger curl per hand lives in rig.fc[0|1] (0 open .. 1 fist round a handle), eased toward a target
   picked from what the hand is doing. Anything can override a hand for a moment with rig.fcSet(i, v, secs). */

/* 4x4 column-major helpers for the finger chains */
function m4rot(j, a, t) {/* rotation by t about the axis a through point j */
  const c = cos(t), s = sin(t), u = 1 - c, [x, y, z] = a;
  const R = [c + x * x * u, y * x * u + z * s, z * x * u - y * s, x * y * u - z * s, c + y * y * u, z * y * u + x * s, x * z * u + y * s, y * z * u - x * s, c + z * z * u];
  const tj = m3v(R, j);
  return [R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, j[0] - tj[0], j[1] - tj[1], j[2] - tj[2], 1];
}
function m4mul(a, ao, b, out, oo) {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[ao + k * 4 + r] * b[c * 4 + k];
    out[oo + c * 4 + r] = s;
  }
}
const _hp = new Float32Array(15), _fc = new Float32Array(16);

Rig.prototype.fcSet = function (i, v, t) { (this.fo || (this.fo = [null, null]))[i] = {v, t} };

Rig.prototype.fingers = function (e, dt) {
  const B = this.B;
  if (this.mon || !HFING) {/* no finger rig: the finger bones follow the hand */
    for (let s = 0; s < 2; s++) for (let k = 0; k < 15; k++) B.copyWithin((18 + 15 * s + k) * 16, (s ? 10 : 7) * 16, (s ? 10 : 7) * 16 + 16);
    return;
  }
  const a = e.anim || {}, c = this.clk || 0, run = smooth(2, 5, this.sp || 0);
  for (let s = 0; s < 2; s++) {
    const H = (e.hold || [])[s], role = H && H.r;
    let g = .28 + .16 * run + .05 * sin(c * .7 + s * 2);   // relaxed, a looser fist when running
    const GR = role && !(typeof phMine == 'function' && phMine(e, s)) ? gripOf(H) || {r: .018} : null;   // (15g-grip)
    if (GR) g = .95;
    if (e.state == 'tree') g = .72;
    if (e.state == 'held' || e.state == 'pinned') g = .25 + .65 * abs(sin(c * 5.5 + s * 1.3));
    if (this.rag) g = e.state == 'dead' ? .42 + .1 * s : .7;
    if (e.cut && e.cut[s]) g = .5;
    /* reaching for something: open, then close on it */
    const A = e.act;
    if (A && (A.k == 'take' || A.k == 'snuff') && s == (A.w ?? (A.k == 'snuff' ? 0 : 1))) { const q = A.t / A.len; g = q < .45 ? lerp(g, .05, smooth(0, .25, q)) : lerp(.05, .85, smooth(.45, .6, q)) }
    if (e.use && e.use.k == 'branch' && !role) g = .2 + .7 * smooth(.25, .5, e.use.t || 0);
    if (a.n == 'claw' || (a.n == 'stab' && !role)) g = .95;
    const o = this.fo && this.fo[s]; if (o) { g = o.v; o.t -= dt; if (o.t <= 0) this.fo[s] = null }
    this.fc[s] = damp(this.fc[s] ?? g, g, 12, dt);
    const C = this.fc[s], ch = (this.hf || HFING)[s ? 'R' : 'L'], hb = (s ? 10 : 7) * 16;
    /* a hand that lets go or takes hold changes pose over a moment, never in one frame */
    const want = handPose(C, GR ? GR.r : null, _hp, GR && GR.trig), P = (this.hp || (this.hp = []))[s] || (this.hp[s] = Float32Array.from(want)), kq = 1 - exp(-16 * dt);
    const live = this.rag ? 0 : 1, tr = GR || !live ? 0 : .012;
    for (let q = 0; q < 15; q++) P[q] += (want[q] - P[q]) * kq;
    for (let f = 0; f < 5; f++) {
      const F = ch[f];
      /* fingers at rest are never quite still */
      const w = tr * sin(c * (.9 + .13 * f) + f * 1.7 + s * 2), th = [P[f * 3] + w, P[f * 3 + 1] + w * 1.6, P[f * 3 + 2] + w];
      let T = null;
      for (let k = 0; k < 3; k++) {
        const R = m4rot(F.j[k], F.a[k], th[k]);
        if (T) { m4mul(T, 0, R, _fc, 0); T = Float32Array.from(_fc) } else T = Float32Array.from(R);
        m4mul(B, hb, T, B, (18 + 15 * s + 3 * f + k) * 16);
      }
    }
  }
};

/* blinking, where the eyes look, pupils */
Rig.prototype.face = function (e, dt) {
  if (this.mon) return;
  const c = this.clk || 0;
  this.bk = (this.bk ?? 2 + random() * 3) - dt;
  if (this.bk < 0) { this.bk = (random() < .2 ? .3 : 2 + random() * 4) * (e.state == 'held' ? .4 : 1); this.bs = 0 }
  this.bs = (this.bs ?? 1) + dt / .16;
  let b = this.bs < 1 ? sin(this.bs * PI) : 0;
  if (e.state == 'dead') b = .55; else if (this.rag) b = .85;
  if (this.sleep) b = 1;
  this.blink = b;
  /* small, quick eye movements between steady looks */
  this.sk = (this.sk ?? 1) - dt;
  if (this.sk < 0) { this.sk = .4 + random() * 2.2; this.lt = [(random() - .5) * .35, (random() - .5) * .2] }
  const lt = this.lt || [0, 0], L = this.look || (this.look = [0, 0, 1, 0]);
  L[0] = damp(L[0], lt[0], 30, dt); L[1] = damp(L[1], lt[1], 30, dt); L[2] = e.state == 'dead' ? 1.6 : 1 + .3 * sin(c * .3);
};

/* how open the mouth is (0..1): panting, screaming when held, slack when dead */
Rig.prototype.mouth = function (e, c) {
  if (e.state == 'held' || e.state == 'pinned') return .55 + .3 * sin(c * 9);
  if (e.state == 'dead') return .3;
  /* a scream (46d-screams noteLoud): wide open, the jaw shaking with it */
  if (e.scrT != null && G.t - e.scrT < 1.6 && G.t >= e.scrT) return .78 + .14 * sin(c * 17) * smooth(1.6, 1.1, G.t - e.scrT);
  if (e.state == 'down') return .25 + .1 * sin(c * 3);
  const tired = e.tired || (e.en ?? 100) < 30;
  return (tired ? .22 + .12 * abs(sin(c * 4.2)) : .03 * (.5 + .5 * sin(c * .9))) + .12 * smooth(3, 6, this.sp || 0);
};

/* Each person has their own skeleton (from their shape, 16-body.js): the rig takes it on here.
   Recomputes what the constructor derives from the joints; finger chains are carried with the hand. */
Rig.prototype.setJ = function (J, B) {
  if (this.mon || !J || this.J === J) return;
  this.J = J; this.first = 1; this.drop = 0;   // feet re-plant for the new leg lengths
  const l = (a, b) => dist(J[a], J[b]);
  this.l = [l('shL', 'elL'), l('elL', 'wrL'), l('hiL', 'knL'), l('knL', 'anL')];
  this.rb = {};
  for (const k in LIMB) { const [a, b] = LIMB[k]; this.rb[k] = m3t(basis(sub(J[b], J[a]), k >= 13 && (k - 11) % 3 == 2 ? [0, 1, 0] : [0, 0, 1])) }
  this.hb = m3t(basis(HGRIP.L, sub(J.haL, J.wrL))); this.hbR = m3t(basis(HGRIP.R, sub(J.haR, J.wrR)));
  this.ah = sub(J.anL, J.baL);
  /* fingers: the base chains, moved with the wrist and scaled with the hand */
  if (HFING && BODY.J0) {
    const J0 = BODY.J0, hf = {};
    for (const s of ['L', 'R']) {
      const w0 = J0['wr' + s], w = J['wr' + s], k = dist(J['ha' + s], w) / (dist(J0['ha' + s], w0) || 1);
      hf[s] = HFING[s].map(F => ({j: F.j.map(p => madd(w, sub(p, w0), k)), a: F.a}));
    }
    this.hf = hf;
  }
};
