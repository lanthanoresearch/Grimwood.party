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
    const GR0 = role && !(typeof phMine == 'function' && phMine(e, s)) ? gripOf(H) || {r: .018} : brkGrip(e, s), DG = this.mpG && this.mpG[s] || doGrip(e, s), GR = DG ? DG.none ? null : DG : GR0;   // (15g-grip; 11d-doing: closed on what the work needs, not on what it holds)
    if (GR) g = .95;
    if (e.state == 'tree') g = .72;
    if (e.state == 'held' || e.state == 'pinned') g = .25 + .65 * abs(sin(c * 5.5 + s * 1.3));
    if (this.rag) g = e.state == 'dead' ? .42 + .1 * s : .7;
    if (e.cut && e.cut[s]) g = .5;
    /* reaching for something: open, then close on it */
    const A = e.act;
    if (A && A.k == 'take' && s == (A.w ?? handI(e))) { const q = A.t / A.len; g = q < .45 ? lerp(g, .05, smooth(0, .25, q)) : lerp(.05, .85, smooth(.45, .6, q)) }
    if (e.use && e.use.k == 'branch' && !role) g = .2 + .7 * smooth(.25, .5, e.use.t || 0);
    if (a.n == 'claw' || (a.n == 'stab' && !role)) g = .95;
    const o = this.fo && this.fo[s]; if (o) { g = o.v; o.t -= dt; if (o.t <= 0) this.fo[s] = null }
    this.fc[s] = damp(this.fc[s] ?? g, g, 12, dt);
    const C = this.fc[s], ch = (this.hf || HFING)[s ? 'R' : 'L'], hb = (s ? 10 : 7) * 16;
    /* a hand that lets go or takes hold changes pose over a moment, never in one frame */
    const want = handPose(C, GR, _hp, GR && GR.trig), PF = !GR && this.px && this.px.fg[s]; if (PF) for (let q = 0; q < 15; q++) want[q] = lerp(want[q], PF.a[q / 3 | 0][q % 3], PF.w);   // (a pose's own fingers: 11e-poses)
    const P = (this.hp || (this.hp = []))[s] || (this.hp[s] = Float32Array.from(want)), kq = 1 - exp(-16 * dt);
    const live = this.rag ? 0 : 1, fear = (this.ex ? this.ex[0] : 0) * (GR ? .006 : .02), tr = GR || !live ? 0 : .012;
    for (let q = 0; q < 15; q++) P[q] += (want[q] - P[q]) * kq;
    for (let f = 0; f < 5; f++) {
      const F = ch[f];
      /* fingers at rest are never quite still */
      /* and they shake when afraid */
      const w = tr * sin(c * (.9 + .13 * f) + f * 1.7 + s * 2) + live * fear * sin(c * 43 + f * 2.1 + s) * (.6 + .4 * sin(c * 5.3 + s)), th = [P[f * 3] + w, P[f * 3 + 1] + w * 1.6, P[f * 3 + 2] + w];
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
  this.mood(e, dt);   // 16b-face.js
  /* small, quick eye movements between steady looks */
  const L = this.look || (this.look = [0, 0, 1, 0]), dead = e.state == 'dead', fear = this.ex[0], g = this.gaze(e, dt);
  this.sk = (this.sk ?? 1) - dt;
  if (this.sk < 0) {
    this.sk = (.25 + random() * 1.8) * (1 - .6 * fear); const w = g ? .07 : .30 + .25 * fear;   // on someone's face: from eye to eye to mouth
    this.lt = [(random() - .5) * w, (random() - .55) * w * .6];
  }
  const lt = dead ? [.03, .09] : this.lt || [0, 0], q = g || [0, 0], x = clamp(q[0] + lt[0], -.5, .5), y = clamp(q[1] + lt[1] + .06, -.38, .3), k = dead ? 3 : 32;
  L[0] = damp(L[0], x, k, dt); L[1] = damp(L[1], y, k, dt); L[2] = damp(L[2], dead ? 2.2 : .8 + .9 * fear + .2 * sin(c * .3), 3, dt);
  /* the upper lid rests a little over the iris and goes down and up with the eye */
  const rest = clamp(.10 - L[1] * .6 - fear * .22, 0, .5);
  if (dead) b = .34; else if (this.rag) b = .8; else b = rest + (1 - rest) * b;
  if (this.sleep) b = 1;
  this.blink = dead ? damp(this.blink ?? b, b, 2.5, dt) : b;
};

/* how open the mouth is (0..1): panting, screaming when held, slack when dead; talking on the voice chat moves it too */
Rig.prototype.mouth = function (e, c) {
  const s = this.vo > 0 ? clamp(this.vo * 9) ** .7 : 0; this.sa = lerp(this.sa || 0, s, .35);
  /* syllables: what is said rises and falls faster than its loudness is measured, and rounds the lips now and then */
  this.said = this.sa * (.25 + .75 * max(0, sin(c * 7.1 + sin(c * 2.3) * 2)));
  return this.mo = max(this.mouth0(e, c), this.sa * (.16 + .34 * abs(sin(c * 11 + 1.7 * sin(c * 4.3)))));
};
Rig.prototype.mouth0 = function (e, c) {
  if (e.state == 'held' || e.state == 'pinned') return .55 + .3 * sin(c * 9);
  if (e.state == 'dead') return .3;
  /* a scream (46d-screams noteLoud): wide open, the jaw shaking with it */
  if (e.scrT != null && G.t - e.scrT < 1.6 && G.t >= e.scrT) return .78 + .14 * sin(c * 17) * smooth(1.6, 1.1, G.t - e.scrT);
  if (e.state == 'down') return .25 + .1 * sin(c * 3);
  /* hurt: the breath held behind the teeth, then let go; afraid: the mouth a little open, the breath quick */
  const X = this.ex || [0, 0], hurt = e.hurtT != null && G.t >= e.hurtT ? smooth(1.9, .3, G.t - e.hurtT) : 0;
  if (hurt > .05) return .20 * hurt + .10 * hurt * max(0, sin((G.t - e.hurtT) * 5));
  if (X[0] > .3 && !e.tired) return .012 + (X[0] - .3) * (.14 + .06 * sin(c * 7.3)) + .12 * smooth(3, 6, this.sp || 0);
  const tired = e.tired || (e.en ?? 100) < 30;
  return (tired ? .22 + .12 * abs(sin(c * 4.2)) : .006 * (.5 + .5 * sin(c * .9))) + .12 * smooth(3, 6, this.sp || 0);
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
