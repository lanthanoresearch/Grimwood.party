/* ===== How the Skinwalker holds itself and moves (docs/work/skinwalker-body.md) =====
   Its true form is a thing as heavy as a truck that is dead on its feet: on all fours, the hump high over sunken hips, the head
   slung low and swinging after every step, one hind leg dragging; it runs like a landslide and rears up to strike, take hold
   and climb. The rig (11-rig) asks here for what is its own (skinHip and so on).
   While any of it is a person (e.fm > 0) an ordinary person's rig moves along with it. SkinRig keeps both: rig.B is the true
   form's bones, rig.hum the person's. In the change both bodies are hung on one set of joints that goes from the one to
   the other with e.fm, so they are always the same body in the same place; 19x draws the one giving way to the other. */

/* its joints, at 1/MK of its living size, stood upright as the others are (the trunk along y). The right arm hangs from higher up */
const SKIN_UP = .09;
const SKINJ = {pel: [0, 1.12, -.02], spi: [0, 1.36, -.06], che: [0, 1.70, -.10], nec: [0, 2.06, .06], hea: [0, 2.30, .34], jaw: [0, 2.30, .355],
  shL: [.50, 1.98, 0], elL: [.72, 1.31, -.10], wrL: [.83, .60, .02], haL: [.87, .40, .06], hiL: [.205, 1.08, 0], knL: [.29, .62, .17], anL: [.29, .25, -.11], baL: [.30, .05, .11]};
for (const k of Object.keys(SKINJ)) if (k.endsWith('L')) SKINJ[k.slice(0, -1) + 'R'] = [-SKINJ[k][0], SKINJ[k][1] + (/^(sh|el|wr|ha)/.test(k) ? SKIN_UP : 0), SKINJ[k][2]];
const SKIN_WH = .20;   // how high its wrist is over the ground while the hand lies on it
/* bones of its own past the 18: the middle of the neck, two parts of each finger (left, right), the torn hide on its flanks and throat */
const SKB = {n2: 18, fL: 19, fR: 27, flL: 35, flR: 36, dew: 37, n: 38};
const SKIN_N2 = [0, 2.17, .20], SKIN_FLAP = [.30, 1.46, .14], SKIN_DEW = [0, 2.06, .27];
/* the fingers: where each begins, bends and ends (the left hand's; its palm looks at the other hand) */
const SKIN_FIN = [[-.050, .92, -.035], [.025, 1.05, -.012], [.100, 1.03, .014], [.168, .88, .042]].map(([z, l, s]) => ({a: [.885, .405, z], b: [.905, .405 - .125 * l, z + s * .6], c: [.892, .405 - .235 * l, z + s * 1.3], l}));

/* the height of the hips on all fours: low behind; it sinks over the bad leg */
const skinHip = (R, qr) => lerp(.945, .93, qr) - R.crouch * .24 - .045 * (1 - qr) * smooth(.3, 1.4, R.sp) * max(0, sin(R.ph * TAU + .4));
/* the trunk climbs from the hips to the hump; in a run it folds and is thrown out again */
const skinPitch = (R, qr, w2) => lerp(.84 + .035 * sin(w2 * 2), 1.0 + .19 * sin(w2 + 1.2), qr) + .22 * R.crouch;
/* the bad leg hardly leaves the ground at a walk */
const skinDrag = R => lerp(.24, 1, smooth(2.2, 4.5, R.sp));
/* standing up the arms hang, too heavy for it, before the thighs */
const skinHang = (R, e, i, sg, CR, sw, fw, c) => { const q = CR([sg * (.62 + .015 * sin(c * .8 + i * 2)), 0, .20]); return [q[0] + fw[0] * sw * .3, q[1] - 1.02 + .05 * abs(sw), q[2] + fw[2] * sw * .3] };
/* which way the hand points: laid on the ground ahead, dragged off it from the wrist, thrown forward to land */
function skinPaw(R, i, H, mv, fw, e, qr) {
  const s = H.s >= 0 ? mv && H.m ? H.qq || 0 : clamp(H.s) : -1, y = s < 0 ? -.32 : lerp(-.32, -1.5, smooth(0, .3, s)) + 1.35 * smooth(.42, .95, s);
  const K = R.pwz || (R.pwz = [-.32, -.32]); K[i] = damp(K[i], y, 20, R.rdt || 0); return norm([fw[0], K[i], fw[2]]);
}
/* the jaw hangs, and jolts with every step */
const skinJaw = (R, e, c) => .20 + .04 * sin(c * .7) + .14 * smooth(.6, 5, R.sp || 0) * (.5 + .5 * sin(R.ph * TAU * 2 + 1));

/* the head: it hangs and swings. [turn, nod, tilt (of the head)] and [nod, turn, tilt (of the neck)] */
function skinHead(e, R, dt, o) {
  const q = R.quad, S = R.skh || (R.skh = {y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, t: 0, up: 0, ju: 0, rt: .2, sd: (e.seed || 0) % 2 > 1 ? 1 : -1});
  const calm = e.fpv ? .12 : 1;
  /* what throws it about: the steps, and any change of the body's way */
  const yr = clamp(wrapA((e.yaw || 0) - (S.y0 ?? e.yaw ?? 0)) / max(dt, .004), -6, 6); S.y0 = e.yaw || 0;
  const tY = -yr * .10 + sin(o.w2) * .15 * o.walk * (1 - .6 * o.qr), tP = .08 * sin(o.w2 * 2 + 1) * o.walk * (1 - o.qr) + .15 * sin(o.w2 + 2.4) * o.qr, tR = -yr * .07 + sin(o.w2 + .8) * .10 * o.walk;
  if (dt > 0) for (const [a, t, w, z] of [['y', tY, 6, .34], ['p', tP, 8, .4], ['r', tR, 5.5, .3]]) { const h = min(dt, .05) / 2; for (let k = 0; k < 2; k++) { S['v' + a] += (w * w * (t - S[a]) - 2 * z * w * S['v' + a]) * h; S[a] = clamp(S[a] + S['v' + a] * h, -.7, .7) } }
  /* standing about: the head sinks to the ground, then comes up in two jerks and hangs there, tilted; now and then a bone slips in the neck */
  S.t -= dt; if (S.t <= 0) { S.up = R.sp < .6 && !S.up && random() < .75 ? 1 : 0; S.t = S.up ? 2 + random() * 3 : 2.5 + random() * 4; S.rt = S.sd * (S.up ? .28 + .2 * random() : .10 + .14 * random()) * (random() < .2 ? -1 : 1) }
  if (R.sp > 1.2) S.up = 0;
  S.u = damp(S.u || 0, S.up, S.up ? 9 : 2.2, dt); S.ru = damp(S.ru ?? .2, S.rt, 13, dt);
  S.ju = max(0, S.ju - dt); if (S.ju <= 0) { S.ju = 1.4 + random() * 4; S.jk = (random() - .5) * .4 } S.j = damp(S.j || 0, S.jk || 0, 40, dt); S.jk = damp(S.jk || 0, 0, 7, dt);
  const live = 1 - o.dw, act = e.anim || e.state == 'hold' || e.state == 'kill' ? 1 : 0; S.ac = damp(S.ac || 0, act, 9, dt);
  const k = calm * live * (1 - .7 * S.ac), u = S.u * k, low = q * live * (1 - S.ac);
  return [S.y * .8 * k + S.j * .4 * k, low * lerp(lerp(.40, .06, u), .10, o.qr) + S.p * k, (S.ru + S.r + S.j) * k,
    low * lerp(lerp(.86, .26, u), .52, o.qr) + S.p * .5 * k + (1 - q) * live * .15, S.y * .5 * k, S.r * .3 * k];
}

/* a turn by t about x or z, as a 3x3 (columns) */
const _rx = t => { const c = cos(t), s = sin(t); return [1, 0, 0, 0, c, s, 0, -s, c] }, _rz = t => { const c = cos(t), s = sin(t); return [c, s, 0, -s, c, 0, 0, 0, 1] };
/* bone i of B as a turn and the length of its axes; a rest point p as bone i carries it */
function boneF(B, i) { const o = i * 16, a = [B[o], B[o + 1], B[o + 2]], b = [B[o + 4], B[o + 5], B[o + 6]], c = [B[o + 8], B[o + 9], B[o + 10]]; return [...norm(a), ...norm(b), ...norm(c)] }
const skinAt = (B, i, p) => { const o = i * 16; return [B[o] * p[0] + B[o + 4] * p[1] + B[o + 8] * p[2] + B[o + 12], B[o + 1] * p[0] + B[o + 5] * p[1] + B[o + 9] * p[2] + B[o + 13], B[o + 2] * p[0] + B[o + 6] * p[1] + B[o + 10] * p[2] + B[o + 14]] };
const _q3 = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] };
/* from the turn a to the turn b by k */
function turnMix(a, b, k) { if (k <= 0) return a; if (k >= 1) return b; const p = m3q(a), q = m3q(b), s = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1, r = p.map((v, i) => lerp(v, q[i] * s, k)), l = hypot(...r) || 1; return _q3(r.map(v => v / l)) }
/* the turn R so changed, by the shortest way, that its y lies along d */
function skinAim(R, d) { const y = [R[3], R[4], R[5]], c = clamp(dot(y, d), -1, 1); if (c > .99999) return R; let x = cross(y, d); const l = len(x); x = l < 1e-4 ? [R[0], R[1], R[2]] : mul(x, 1 / l); return m3m(turnM(x, acos(c)), R) }

/* ---------- the change ----------
   The one body turns straight into the other: it is drawn up from all fours into a standing person, every joint by itself and out
   of step with the rest, in short pulls with hardly anything in between, while its back kinks and its head is wrenched about.
   Nothing gets smaller than what it becomes, and the height goes straight from the one to the other.
   Each bone: [its joint, the joint it runs to (none: the head and the jaw)], how thick the true form's is to become ([across, deep] of
   it), and when its hide draws in, from .. to */
const SKIN_SEG = {0: ['pel', 'spi', .56, .62, .14, .80], 1: ['spi', 'che', .52, .60, .20, .84], 2: ['che', 'nec', .40, .34, .24, .88], 3: ['nec', 'hea', .36, .36, .16, .80],
  4: ['hea', 0, .56, .32, .26, .90], 17: ['jaw', 0, .56, .32, .20, .84], 5: ['sh', 'el', .30, .30, .12, .74], 6: ['el', 'wr', .26, .26, .08, .66], 7: ['wr', 'ha', .34, .28, .10, .70],
  11: ['hi', 'kn', .46, .46, .10, .70], 12: ['kn', 'an', .66, .66, .06, .62], 13: ['an', 'ba', .50, .56, .08, .60]};
for (const b of [5, 6, 7, 11, 12, 13]) { const s = SKIN_SEG[b]; SKIN_SEG[b + 3] = [s[0] + 'R', s[1] + 'R', ...s.slice(2, 4), s[4] + .10, s[5] + .15]; SKIN_SEG[b] = [s[0] + 'L', s[1] + 'L', ...s.slice(2)] }
/* from a to b in three pulls of different length, each over quickly and then hardly moving */
const skinPull = (f, a, b, s = 0) => { const u = clamp((f - a) / (b - a)) * 3, i = min(2, floor(u)), v = u - i, h = frac(s * .618), m = [0, .24 + .16 * h, .62 + .14 * frac(h * 7), 1]; return lerp(m[i], m[i + 1], .9 * smooth(0, .55, v) + .1 * v) };
/* when each joint goes over to the person's place: the left arm is drawn in first, the head comes last */
const SKIN_WHEN = {pel: [.08, .86], spi: [.12, .88], che: [.16, .90], nec: [.20, .88], hea: [.24, .90], jaw: [.24, .90], shL: [.14, .76], elL: [.08, .68], wrL: [.03, .60], haL: [.03, .60], shR: [.22, .88], elR: [.18, .84], wrR: [.12, .76], haR: [.12, .76],
  hiL: [.08, .86], knL: [.06, .62], anL: [.10, .56], baL: [.10, .56], hiR: [.08, .86], knR: [.22, .82], anR: [.26, .76], baR: [.26, .76]};
/* the trunk's joints pull together, or its spine would come apart */
const SKIN_BEAT = {pel: 2, spi: 2, che: 2, nec: 2, hiL: 2, hiR: 2, hea: 5, jaw: 5, shL: 3, elL: 4, wrL: 7, haL: 7, shR: 6, elR: 9, wrR: 11, haR: 11, knL: 8, knR: 13, anL: 10, baL: 10, anR: 14, baR: 14};
const skinJoin = (n, f) => { const w = SKIN_WHEN[n]; return w ? skinPull(f, w[0], w[1], SKIN_BEAT[n]) : smooth(.1, .8, f) };
/* wrenched: from one place to the next with a jerk, and still there until the next (-1..1); the same for everybody who sees it */
const skinJolt = (f, s, n = 9) => { const h = i => { const x = sin((i + 1) * 12.9898 + s * 78.233) * 43758.5; return 2 * (x - floor(x)) - 1 }, u = f * n + frac(s * .37), i = floor(u); return lerp(h(i), h(i + 1), smooth(.0, .30, u - i)) };
/* what is seen of it as a person from d metres (docs/work/four-monsters.md: 35 nothing, 15 something, 6 no doubt), 0..1 */
const skinWrong = d => pow(clamp((36 - d) / 30), 3.1);

class SkinRig extends Rig {
  constructor() { super(3); this.hum = new Rig(false); this.fc4 = [[.2, .2], [.2, .2]]; this.fan = [0, 0]; this.wrong = 0 }
  /* the bones past the 18, from the pose the rest has just made (in the rig's own scale) */
  pose(e, dt, G) { super.pose(e, dt, G); this.extras(e, dt, G) }
  extras(e, dt, G) {
    const P = this.P, a = e.anim || {}, B = this.B, low = e.state == 'dead' || e.state == 'down'; if (!P.pel) return;
    const D = (o, v, k) => dt > 0 ? damp(o, v, k, dt) : v;
    /* the jaw hangs crooked */
    this.set(17, m3m(boneF(B, 17), rotYXZ(.10, 0, .13)), this.J.jaw, skinAt(B, 17, this.J.jaw));
    /* the neck bends in its middle and sags under the weight of the head */
    { const L = this.n2 = D(this.n2 || 0, (low ? 0 : -.05) * this.quad, 8), q = add(skinAt(B, 3, SKIN_N2), [0, L, 0]), R = skinAim(turnMix(boneF(B, 3), boneF(B, 4), .35), norm(sub(P.hea, q))), r = sub(SKINJ.hea, SKIN_N2); this.set(SKB.n2, m3m(R, m3t(skinAim([1, 0, 0, 0, 1, 0, 0, 0, 1], norm(r)))), SKIN_N2, q) }
    /* loose hide swings about where it is held, after the body */
    const v = this.fv || (this.fv = {}), spd = smooth(.3, 6, this.sp);
    for (const [i, b, j, s] of [[SKB.flL, 2, SKIN_FLAP, 1], [SKB.flR, 2, [-SKIN_FLAP[0], SKIN_FLAP[1], SKIN_FLAP[2]], -1], [SKB.dew, SKB.n2, SKIN_DEW, 0]]) {
      const S = v[i] || (v[i] = {a: 0, va: 0, b: 0, vb: 0}), Rb = boneF(B, b), g = m3v(m3t(Rb), [0, -1, 0]);/* where down is, seen from the bone: at rest it hangs along +z */
      const ta = clamp(atan2(-g[1], max(.25, g[2])), -1.2, 1.2) * .8 + .16 * sin(this.ph * TAU + s * 1.5) * spd + .03 * sin(this.clk * 1.1 + s), tb = clamp(atan2(g[0], max(.3, g[2])), -.6, .6) * .6 + .20 * sin(this.ph * TAU + 1 + s) * spd;
      if (dt > 0) { const h = min(dt, .05); S.va += (70 * (ta - S.a) - 6 * S.va) * h; S.a = clamp(S.a + S.va * h, -1.3, 1.3); S.vb += (70 * (tb - S.b) - 6 * S.vb) * h; S.b = clamp(S.b + S.vb * h, -.7, .7) }
      this.set(i, m3m(Rb, rotYXZ(S.b, S.a, 0)), j, skinAt(B, b, j));
    }
    /* the fingers: pressed flat under the weight, limp in the air, hooked to strike and take hold (they bend towards the palm) */
    for (let i = 0; i < 2; i++) {
      const H = this.hd[i], on = this.quad > .5 && !low, sw = on && H.s >= 0, C = this.fc4[i]; let c1, c2, fan = .04;
      if (low) c1 = .30 + .06 * sin(this.clk * 1.7 + i), c2 = .45; else if (on) sw ? (c1 = .45, c2 = .55) : (c1 = .10, c2 = .16, fan = .17);
      else if (e.state == 'tree') c1 = .62, c2 = .75, fan = .10; else if (e.state == 'hold' || e.state == 'kill' || a.n == 'slam' || a.n == 'mthrow' || a.n == 'hang' || a.n == 'drag' && i) c1 = .70, c2 = .80;
      else if (a.n == 'claw' || a.n == 'grab') { const t = a.t || 0, k = smooth(.3, .42, t); c1 = lerp(-.25, a.n == 'grab' ? .75 : .35, k); c2 = lerp(.45, a.n == 'grab' ? .95 : .7, k); fan = .22 * (1 - k) + .08 }
      else if (a.n == 'smash') c1 = 1.25, c2 = 1.25; else if (e.carry && i) c1 = .8, c2 = .9; else if (this.air > .4) c1 = .05, c2 = .4, fan = .2; else c1 = .42, c2 = .55;
      C[0] = D(C[0], c1, 15); C[1] = D(C[1], c2, 15); this.fan[i] = D(this.fan[i], fan, 13);
      const hb = i ? 10 : 7, f0 = i ? SKB.fR : SKB.fL, s = i ? -1 : 1, n_ = i ? 'R' : 'L', mx = q => [q[0] * s, q[1] + (i ? SKIN_UP : 0), q[2]];
      /* the whole weight lies on the flat of the hand: the palm is turned to the ground there (the arm hangs with it turned in) */
      let Rh = boneF(B, hb); { const q = this.flat = this.flat || [0, 0]; q[i] = D(q[i], on ? 1 : 0, 9);
        if (q[i] > .01) { const ax = norm(m3v(Rh, sub(this.J['ha' + n_], this.J['wr' + n_]))), pl = m3v(Rh, [-s, 0, 0]), dn = norm([-ax[1] * -ax[0], -1 + ax[1] * ax[1], ax[1] * ax[2]]), a_ = atan2(dot(cross(pl, dn), ax), dot(pl, dn)); Rh = m3m(turnM(ax, a_ * q[i]), Rh); this.set(hb, Rh, this.J['wr' + n_], P['wr' + n_]); this.tuR = 0 } }
      /* so thick a forearm shows every twist: it turns out of the upper arm the shortest way, and takes half of the hand's turn */
      if (P['el' + n_] && P['wr' + n_]) { const fb = i ? 9 : 6, d = norm(sub(P['wr' + n_], P['el' + n_])), d0 = norm(sub(this.J['wr' + n_], this.J['el' + n_])), R5 = boneF(B, fb - 1), r0 = m3v(R5, d0), sw_ = cross(r0, d), sl = len(sw_); let R6 = sl < 1e-4 ? R5 : m3m(turnM(mul(sw_, 1 / sl), atan2(sl, dot(r0, d))), R5);
        const u = m3v(R6, [0, 0, 1]), v = m3v(Rh, [0, 0, 1]), pu = norm(madd(u, d, -dot(u, d))), pv = norm(madd(v, d, -dot(v, d))); let tw = atan2(dot(cross(pu, pv), d), dot(pu, pv)); const T_ = this.ftw || (this.ftw = [0, 0]); tw = T_[i] = T_[i] + wrapA(tw - T_[i]); if (abs(tw) > 3.6) tw = T_[i] -= (tw > 0 ? 1 : -1) * TAU;
        this.set(fb, m3m(turnM(d, tw * .5), R6), this.J['el' + n_], P['el' + n_]) }
      SKIN_FIN.forEach((F, j) => {
        const w = 1 + .16 * sin(this.clk * 1.3 + j * 2.1 + i) * (on ? .3 : 1), Rf = m3m(Rh, _rx(-(j - 1.5) * this.fan[i])); let c = C[0] * w;
        /* on the ground its claws lie on it, never in it */
        if (this.flat[i] > .3) { const K = skinAt(B, hb, mx(F.a)), ab = [0, F.b[1] - F.a[1], F.b[2] - F.a[2]], bc = [(F.c[0] - F.b[0]) * s, F.c[1] - F.b[1], F.c[2] - F.b[2]], y = G(K[0], K[2], K[1] + .5) + .045; ab[0] = (F.b[0] - F.a[0]) * s;
          for (let k = 0; k < 4; k++) { const R = m3m(Rf, _rz(-s * c)), t = K[1] + m3v(R, ab)[1] + m3v(m3m(R, _rz(-s * C[1] * w)), bc)[1]; if (t < y || H.s < 0) c = clamp(c + (t - y) / (.25 * F.l), -1.1, .8) } }
        const R1 = m3m(Rf, _rz(-s * c)); this.set(f0 + j * 2, R1, mx(F.a), skinAt(B, hb, mx(F.a)));
        this.set(f0 + j * 2 + 1, m3m(R1, _rz(-s * C[1] * w)), mx(F.b), skinAt(B, f0 + j * 2, mx(F.b)));
      });
    }
  }
  /* both bodies: the true one always, the person while any of it is there */
  update(e, dt, G) {
    super.update(e, dt, G); this.tw = this.W; const f = clamp(e.fm || 0);
    if (!(f > 0 || e.form) || !e.dis) { this.huOn = 0; this.wrong = 0; return }
    const h = this.person(e), H = this.hum; if (!this.huOn) { H.first = 1; H.rag = null; this.huOn = 1 }
    { const c = e.wrD ?? dist(CAMV.pos || e.pos, add(e.pos, [0, 1.5, 0])); this.wrong = skinWrong(c) }
    /* it never settles from one leg onto the other, glances about, breathes or blinks as people do */
    const w = this.wrong; H.stiff = w; H.wsG = 0; H.glT = 9;  H.update(h, dt, G); H.blink = 0; H.bre = 0; H.ex = [0, 0, 0]; H.mo = .10 * smooth(.3, 1, w); H.look = [0, 0, 1, 0];
    this.join(e, f, w);
  }
  /* the person it goes about as: somebody with that look, who does what it does */
  person(e) {
    let hu = this.hu; if (!hu || this.huA !== e.dis) { this.huA = e.dis; hu = this.hu = mkHunter0({id: e.id, ap: e.dis, name: ''}); hu.lt = hu.tool = null; hu.rig = this.hum; hu.of = e; hu.sk = 1 }
    for (const k of ['pos', 'vel', 'yaw', 'look', 'pitch', 'ground', 'crouch', 'seed', 'land', 'jp', 'sv', 'deadDir', 'deadT', 'deadAt', 'tree', 'tr', 'cp', 'climb', 'offEdge', 'gore', 'stag', 'st', 'wade', 'wsw', 'wd', 'chr']) if (e[k] !== undefined) hu[k] = e[k];
    hu.state = /^(dead|down)$/.test(e.state) ? e.state : 'ok'; hu.anim = e.anim && !MUP[e.anim.n] ? e.anim : null; hu.atP = e.atP; hu.act = hu.use = null; hu.life = 100; hu.id = e.id; hu.fpv = e.fpv; hu.fat = e.dis.b || 0; hu.show = e.show; return hu;
  }
  /* both sets of bones, hung on joints that lie between the two bodies' own, the person's joints made wrong by w first */
  join(e, f, w) {
    const A = this.tw, H = this.hum, T = H.w, B = this.B, C = H.B, W = {}; if (!A.pel || !T.pel) return;
    const yaw = e.yaw || 0, fw = [sin(yaw), 0, cos(yaw)], lf = [cos(yaw), 0, -sin(yaw)], k_ = H.k || 1, sd = (e.seed || 0) % 2 > 1 ? 1 : -1, live = e.state == 'dead' || e.state == 'down' ? 0 : 1;
    /* ---- a neck too long and arms that reach too far down ---- */
    const Q = {}; for (const n in T) if (Array.isArray(T[n]) && T[n].length == 3) Q[n] = T[n];
    if (w > 0) {
      Q.hea = add(add(Q.hea, mul(norm(sub(Q.hea, Q.nec)), .060 * w * k_)), mul(fw, .035 * w * k_ * live));
      for (const s of ['L', 'R']) { const a = Q['sh' + s] = add(Q['sh' + s], mul(lf, (s == 'L' ? -1 : 1) * .012 * w)), l = (s == 'L') == (sd > 0) ? 1.35 : 1/* (one longer than the other) */, el = add(a, mul(sub(T['el' + s], T['sh' + s]), 1 + .12 * w * l)), wr = add(el, mul(sub(T['wr' + s], T['el' + s]), 1 + .17 * w * l)); Q['el' + s] = el; Q['wr' + s] = wr; Q['ha' + s] = add(wr, mul(sub(T['ha' + s], T['wr' + s]), 1 + .22 * w)) }
    }
    /* ---- between the two ---- */
    let c = 0; if (f >= 1) Object.assign(W, Q); else {
      for (const n in Q) W[n] = A[n] && A[n].length == 3 ? mix3(A[n], Q[n], skinJoin(n, f)) : Q[n];
      c = smooth(.01, .10, f) * smooth(.93, .78, f) * live; const t = performance.now() / 1000, S = lerp(1.7, 1, skinJoin('pel', f));
      if (c > 0) {
        /* sideways and to and fro only, so that it neither ducks nor grows; and all of it trembles */
        const mv = (n, a, b, s) => { W[n] = add(add(W[n], mul(lf, c * S * (a * skinJolt(f, s) + .005 * sin(t * 43 + s * 9)))), mul(fw, c * S * (b * skinJolt(f, s + .5) + .004 * sin(t * 37 + s * 7)))) };
        mv('spi', .050, .030, 1); mv('che', -.085, .050, 1.2); mv('nec', .070, .050, 2); mv('hea', .110, .060, 2.4);
        for (const [n, i] of [['L', 0], ['R', 1]]) { const g = i ? -1 : 1, s = 4 + i * 5; mv('sh' + n, .040, .055, 1.2 + i * .3); W['sh' + n][1] += .035 * S * c * skinJolt(f, s + .3); mv('kn' + n, .055, .050, s + 1);
          /* the elbows go through where no elbow goes */
          W['el' + n] = add(W['el' + n], add(mul(lf, g * c * S * .10 * (.6 + skinJolt(f, s + 2))), mul(fw, c * S * .13 * skinJolt(f, s + 2.5)))); W['el' + n][1] += .06 * S * c * skinJolt(f, s + 2.8);
          const o = W['wr' + n]; mv('wr' + n, .055, .070, s + 3); W['ha' + n] = add(W['ha' + n], sub(W['wr' + n], o)) }
      }
      this.curl = c * (.55 + .45 * abs(skinJolt(f, 6))); this.twp = f * 21 + 3 * skinPull(frac(f * 5), 0, 1, 2) + .25 * sin(t * 31);
    }
    /* ---- the bones ---- */
    const J = SKINJ, put = (M, i, R3, j, p) => { const o = i * 16, t = m3v(R3, j); for (let n = 0; n < 9; n++) M[o + n + (n / 3 | 0)] = R3[n]; M[o + 12] = p[0] - t[0]; M[o + 13] = p[1] - t[1]; M[o + 14] = p[2] - t[2]; M[o + 15] = 1; M[o + 3] = M[o + 7] = M[o + 11] = 0 };
    const A0 = f < 1 ? new Float32Array(B) : null, C0 = new Float32Array(C), HP = {...HJ, jaw: [0, HJ.hea[1] - .025, HJ.hea[2]]}, I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], hs = H.hs || 1;
    const dg = (F, x, y, z) => [F[0] * x, F[1] * x, F[2] * x, F[3] * y, F[4] * y, F[5] * y, F[6] * z, F[7] * z, F[8] * z];
    let hA = null, hC = null;
    for (const i of [0, 1, 2, 3, 4, 17, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
      const [n, m, gx, gz, t0, t1] = SKIN_SEG[i], k = skinJoin(n, f), kg = skinPull(f, t0, t1, i * 3.1), foot = i == 13 || i == 16, hint = foot ? [0, 1, 0] : [0, 0, 1];
      const Ba = m ? basis(sub(J[m], J[n]), hint) : I3, Bh = m ? basis(sub(HP[m], HP[n]), hint) : I3;
      let F = m3m(boneF(C0, i), Bh); if (f < 1) F = turnMix(m3m(boneF(A0, i), Ba), F, k); let p = W[n], l = 1;
      if (m) { const d = sub(W[m], W[n]); l = len(d); F = skinAim(F, i == 3 && f > 0 ? norm(mix3(norm(d), [F[3], F[4], F[5]], k)) : norm(d)) } else { if (c > 0) { F = m3m(turnM(fw, c * .62 * skinJolt(f, 3.3)), m3m(rotYXZ(c * .55 * skinJolt(f, 7.1), 0, 0), F)); if (i == 17) F = m3m(turnM(lf, c * .38 * (.7 + skinJolt(f, 8.2, 14))), F) } if (w > 0 && live) F = m3m(F, _rz(sd * .20 * w * w)) }
      /* the true form's */
      if (f < 1) {
        const x = MK * lerp(1, gx, kg), z = MK * lerp(1, gz, kg), y = m ? l / dist(J[m], J[n]) : MK * lerp(1, .60, kg), R3 = m3m(dg(F, x, y, z), m3t(Ba));
        if (i == 17) p = skinAt(B, 4, J.jaw); else if (i == 4) { hA = F; p = add(p, m3v(F, mul(SKIN_HOF, kg))) }
        put(B, i, R3, J[n], p); B[i * 16 + 3] = kg;
      }
      /* the person's, its limbs drawn out with the distance between their joints */
      { const q = m ? k_ : k_ * hs, y = m && i != 3 ? l / dist(HP[m], HP[n]) : q; put(C, i, m3m(dg(F, q, y, q), m3t(Bh)), HP[n], i == 17 ? skinAt(C, 4, HP.jaw) : W[n]) }
    }
    /* what hangs on another bone goes with it: [bone, the one it hangs on] */
    const go = (M, O, i, q) => { const a = boneF(O, q), s2 = 1 / max(1e-6, O[q * 16] ** 2 + O[q * 16 + 1] ** 2 + O[q * 16 + 2] ** 2), o = i * 16, b = q * 16, X = [M[b], M[b + 1], M[b + 2], M[b + 4], M[b + 5], M[b + 6], M[b + 8], M[b + 9], M[b + 10]], inv = v => { const u = m3v(m3t(a), v), s = sqrt(s2); return [u[0] * s, u[1] * s, u[2] * s] };
      const R3 = [0, 4, 8].flatMap(n => m3v(X, inv([O[o + n], O[o + n + 1], O[o + n + 2]]))), t = add(m3v(X, inv(sub([O[o + 12], O[o + 13], O[o + 14]], [O[b + 12], O[b + 13], O[b + 14]]))), [M[b + 12], M[b + 13], M[b + 14]]);
      for (let n = 0; n < 9; n++) M[o + n + (n / 3 | 0)] = R3[n]; M[o + 12] = t[0]; M[o + 13] = t[1]; M[o + 14] = t[2]; M[o + 15] = 1 };
    for (let j = 18; j < 33; j++) { go(C, C0, j, 7); go(C, C0, j + 15, 10) }
    if (f < 1) {
      /* the bones of its own end on the ones they hang on, its fingers on a person's */
      const O = new Float32Array(16), R = HFING ? skinRests() : null, to = (i, T, k) => { for (let n = 0; n < 16; n++) B[i * 16 + n] = lerp(B[i * 16 + n], T[n], k); B[i * 16 + 15] = 1; B[i * 16 + 3] = k };
      const on = (hb, T, t) => { const b = hb * 16, M = m3m([C[b], C[b + 1], C[b + 2], C[b + 4], C[b + 5], C[b + 6], C[b + 8], C[b + 9], C[b + 10]], T), u = m3v([C[b], C[b + 1], C[b + 2], C[b + 4], C[b + 5], C[b + 6], C[b + 8], C[b + 9], C[b + 10]], t); for (let n = 0; n < 9; n++) O[n + (n / 3 | 0)] = M[n]; for (let n = 0; n < 3; n++) O[12 + n] = u[n] + C[b + 12 + n]; return O };
      if (R) { go(B, A0, SKB.n2, 3); to(SKB.n2, on(4, R[SKB.n2].T, R[SKB.n2].t), B[67]); to(3, on(3, R[3].T, R[3].t), B[51]) }
      for (const [i, q] of [[SKB.dew, 3], [SKB.flL, 2], [SKB.flR, 2]]) { go(B, A0, i, q); to(i, B.subarray(q * 16, q * 16 + 16), B[q * 16 + 3]) }
      for (let j = 0; j < 16; j++) { const i = SKB.fL + j, q = j < 8 ? 7 : 10, k = B[q * 16 + 3]; go(B, A0, i, q); if (!R) { to(i, B.subarray(q * 16, q * 16 + 16), k); continue }
        to(i, on(R[i].hb, R[i].T, R[i].t), k) }
    }
    /* what the rest of the game asks of a body: where its joints are */
    const N = {...(f < .5 ? A : T)}; for (const n in W) N[n] = W[n]; this.W = N; if (f > .5) this.k = k_;
  }
}
