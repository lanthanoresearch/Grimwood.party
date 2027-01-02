/* ===== How the Shrike holds itself and moves (39b-monsters kind 3; docs/work/shrike-body.md) =====
   Thin as a rake, a long neck, a hooked beak. Its arms are its wings: on the ground it goes on its knuckles with the four long
   wing fingers folded back up along the forearm; in the air they open and the skin between them carries it. What it is doing is
   wingOf(e) (53g-shrike-fly), which every page has; this only reads it.
   The rig (11-rig) walks it, and does its blows (46e, 46g). ShrikeRig then lays over that what is its own: flying, falling on
   somebody, being struck out of the air, lying stunned, perching; the neck, the claws, the toes and the wing fingers. */

/* its joints, at 1/MK of its living size, stood upright as the others are (the trunk along y) */
const SHRJ = {pel: [0, .98, -.02], spi: [0, 1.18, -.05], che: [0, 1.44, -.07], nec: [0, 1.72, -.01], hea: [0, 2.17, .17], jaw: [0, 2.165, .185],
  shL: [.225, 1.64, -.02], elL: [.40, 1.17, -.15], wrL: [.47, .57, -.03], haL: [.485, .41, .01], hiL: [.10, .95, 0], knL: [.15, .56, .13], anL: [.145, .15, -.08], baL: [.15, .045, .08]};
for (const k of Object.keys(SHRJ)) if (k.endsWith('L')) SHRJ[k.slice(0, -1) + 'R'] = [-SHRJ[k][0], SHRJ[k][1], SHRJ[k][2]];
/* bones of its own past the 18: two more in the neck, the three claws of each hand (their roots, their ends), the front toes */
const SHRB = {n2: 18, n3: 19, fL: 20, fR: 22, tL: 24, tR: 25, n: 26};
const SHR_N2 = mix3(SHRJ.nec, SHRJ.hea, .34), SHR_N3 = mix3(SHRJ.nec, SHRJ.hea, .68);
const SHR_CLAW = [[.485, .425, .010], [.485, .345, .025]], SHR_TOE = [.15, .040, .085];   // where a hand's claws and a foot's toes bend
/* the wing fingers, from the leading edge to the body: how long, how far they stand from the line of the forearm when the wing is open and
   when it is folded (then they lie back along the forearm), and where along them they bend */
const SHR_FIN = [{l: 1.52, o: .24, f: 2.70}, {l: 1.36, o: .66, f: 2.80}, {l: 1.14, o: 1.10, f: 2.90}, {l: .92, o: 1.62, f: 3.00}], SHR_PH = [.44, .31, .25];
const SHR_BEAK = [-.045, .34];   // the point of its beak from the joint of its head: down, forward
const SHR_W0 = {air: 0, k: 0, dive: 0, stun: 0, hit: 0, perch: 0, t: 9, b: 0, n: 0, hard: 0};

/* on its hands: standing still it stands tall, its shoulders higher than a tall man's head; as soon as it moves it drops and comes crawling, its elbows out */
const shrLow = R => smooth(.2, 1.5, R.sp || 0), shrHip = (R, qr) => lerp(lerp(.72, .60, shrLow(R)), .62, qr) - .10 * R.crouch;
const shrPitch = (R, qr, w2) => lerp(lerp(.90, 1.10, shrLow(R)) + .03 * sin(w2 * 2), 1.20 + .17 * sin(w2 + 1.2), qr) + .14 * R.crouch;

const shrLimb = (R, i, a, b, h) => { const M = m3m(basis(sub(b, a), h), R.rb[i]); R.set(i, M, R.J[LIMB[i][0]], a); return M };

class ShrikeRig extends Rig {
  constructor() { super(4); this.d = {}; this.wo = [0, 0]; this.wb = [null, null]; this.wv = [null, null] }
  pose(e, dt, G) { const one = this.first; super.pose(e, dt, G); if (this.P.pel) this.own(e, dt, G, one) }

  own(e, dt, G, one) {
    const P = this.P, J = SHRJ, B = this.B, w = e.wing || SHR_W0, low = !!this.rag, tree = e.state == 'tree' || this.trK > .02, yaw = e.yaw, fw = [sin(yaw), 0, cos(yaw)], lf = [cos(yaw), 0, -sin(yaw)], c = this.clk;
    const D = (k, x, r) => this.d[k] = one || this.d[k] == null || !(dt > 0) ? one || this.d[k] == null ? x : this.d[k] : damp(this.d[k], x, r, dt);
    const up_ = low || tree ? 0 : 1, hk = D('hk', w.hit ? up_ : 0, 14), fl = low ? 0 : max(smooth(.08, .72, w.k) * (tree ? 0 : 1), hk)/* (falling it has no wings under it, and is in the air all the same: without this the tumbling faded out and it fell like a statue, owner message 480) */, miss = MTYPES[3].fly.miss;
    const pk = D('pk', w.perch && !w.air ? up_ : 0, 6), dv = D('dv', w.dive ? up_ : 0, w.dive ? 13 : 9), st = D('st', w.stun && w.t < miss - .45 ? up_ : 0, w.stun ? 16 : 5);
    const FK = this.F && !this.F.end && this.F.k != 'aloft' ? this.F : null, any = max(fl, pk, dv, hk, st);
    /* ---- the pose the ground has given it ---- */
    const X = {pel: P.pel, Rp: boneF(B, 0), Rs: boneF(B, 1), Rc: boneF(B, 2), arm: [], leg: [], hp: 0, hy: 0, hr: 0, np: 0, jaw: 0};
    const Rh0 = boneF(B, 4), cp0 = acos(clamp(X.Rc[4], -1, 1)), nod = asin(clamp(-Rh0[7], -1, 1));
    if (any > .001 && !low) {
      for (let i = 0; i < 2; i++) { const s = i ? 'R' : 'L', sh = P['sh' + s], wr = P['wr' + s], el = P['el' + s];
        X.arm[i] = {v: sub(wr, sh), po: sub(el, mix3(sh, wr, .46)), d: norm(sub(P['ha' + s], wr)), op: this.groundOpen(e, w, FK, i, c), B: this.rear(X.Rc, sub(wr, el), .75), tw: 0};
        const hi = P['hi' + s], an = P['an' + s]; X.leg[i] = {an, ba: P['ba' + s], po: sub(P['kn' + s], mix3(hi, an, .5)), up: P['up' + s] || [0, 1, 0]}; }
      X.hp = nod; X.hy = 0; X.np = this.groundNeck(e, FK, cp0, nod); let Q = X;
      if (pk > .001) Q = shrMix(Q, this.perchPose(e, dt, G, w, fw, lf), smooth(0, 1, pk));
      if (fl > .001) Q = shrMix(Q, this.airPose(e, dt, G, w, fw, lf, D, dv, hk), fl);
      if (st > .001) Q = shrMix(Q, this.stunPose(e, dt, G, w, fw, lf), smooth(0, 1, st));
      this.lay(e, Q, G, fw, lf);
      X.arm = Q.arm; X.np = Q.np; X.jaw = Q.jaw;
    } else if (!low) { this.fs = null; X.np = this.groundNeck(e, FK, cp0, nod) }
    /* ---- the neck: an S from the chest into the back of the head; the head goes on looking where it looked ---- */
    const Rc = boneF(B, 2), Rh = this.Rh_ && any > .001 && !low ? this.Rh_ : boneF(B, 4), LN = dist(J.nec, J.hea);
    if (!low) { const T = this.neckTwitch(e, dt, FK || any > .6 && !pk ? 1 : 0), np = X.np = low ? X.np : D('np', X.np, FK ? 34 : 12), hd = yaw + (this.nyw = D('ny', clamp(wrapA((e.look ?? yaw) - yaw), -1.2, 1.2) * .45, 10)) + T[0] * .5;
      const Rh1 = m3m(Rh, rotYXZ(T[0], T[1], T[2])), nd = [sin(hd) * sin(np), cos(np), cos(hd) * sin(np)];
      let Rb = Rh1; P.hea = madd(P.nec, nd, LN * .97);
      const bk = FK ? fNum(FK, 'bk', 0) : 0, C = FK && (FK.c1.bk ? FK.c1 : FK.c0), Tb = bk > .001 && this.fightAt(C.bp || 'nec');
      if (Tb && dist(Tb, P.nec) < 1.3) {/* (46g bk, bp, bl) neck and beak as two bones of one arm: the point of the beak is there */ const bl = C.bl || SHR_BEAK[1], h = ik(P.nec, Tb, LN * .97, bl, [-fw[0] * .5, 1, -fw[2] * .5])[0], q = norm(mix3(nd, norm(sub(h, P.nec)), bk)); P.hea = madd(P.nec, q, LN * .97);
        const v = m3v(Rh1, norm([0, SHR_BEAK[0], SHR_BEAK[1]])), d = mix3(v, norm(sub(Tb, P.hea)), bk); if (len(d) > .1) Rb = m3m(rotTo(v, norm(d)), Rh1) }
      P.Rh = Rb; P.tip = add(P.hea, m3v(Rb, [0, SHR_BEAK[0], SHR_BEAK[1] - .04])); this.set(4, Rb, J.hea, P.hea);
      const jw = FK ? clamp(FK.jaw ?? 0, 0, 1.2) : clamp((e.jaw || 0) + (e.state == 'kill' ? .4 : 0) + .20 + .06 * sin(c * 1.9) + .05 * max(0, sin(c * 11)) * smooth(.75, 1, sin(c * .37)) + X.jaw, 0, 1.15); this.set(17, m3m(Rb, rotYXZ(0, jw * .94, 0)), J.jaw, add(P.hea, m3v(Rb, sub(J.jaw, J.hea)))) }
    else if (e.state == 'dead' || e.state == 'down') {
      /* nothing holds so long a neck up any more: it sinks to the ground, and the beak lies on it, not in it */
      const nd = this.nd = min(1, (this.nd || 0) + dt * 1.1), d = norm(sub(P.hea, P.nec)), h = min(d[1] * LN, clamp(G(P.hea[0], P.hea[2], P.hea[1] + .3) + .085 - P.nec[1], -.95 * LN, .95 * LN)), a_ = norm([d[0] + Rc[3] * .4 + 1e-3, 0, d[2] + Rc[5] * .4]), a = [a_[0], a_[2]], q = Math.sqrt(LN * LN - h * h);
      const d2 = norm(mix3(d, norm([a[0] * q, h, a[1] * q]), smooth(0, 1, nd))); let R4 = m3m(rotTo(d, d2), boneF(B, 4)); P.hea = madd(P.nec, d2, LN);
      const v = [R4[6], R4[7], R4[8]], bk = .40, y = (G(P.hea[0] + v[0] * bk, P.hea[2] + v[2] * bk, P.hea[1] + .3) + .05 - P.hea[1]) / bk; { const lo = clamp(y, -.9, .8), y2 = lerp(v[1], clamp(v[1], lo, max(.3, lo)), smooth(0, 1, nd)), l = Math.hypot(v[0], v[2]) || 1, k = Math.sqrt(1 - y2 * y2) / l; R4 = m3m(rotTo(v, norm(l > .05 ? [v[0] * k, y2, v[2] * k] : [d2[0], y2, d2[2]])), R4) }
      P.Rh = R4; this.set(4, R4, J.hea, P.hea); this.set(17, m3m(R4, rotYXZ(0, .22, 0)), J.jaw, add(P.hea, m3v(R4, sub(J.jaw, J.hea))));
    }
    if (!low) this.nd = 0;
    { const R4 = boneF(B, 4), L = dist(P.nec, P.hea), C1 = madd(P.nec, norm(add([Rc[3], Rc[4], Rc[5]], mul([Rc[6], Rc[7], Rc[8]], .30 * (1 - Rc[4] * .6)))), L * .46), C2 = add(P.hea, m3v(R4, mul(norm([0, -.72, -.70]), L * .36)));
      const q = t => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c_ = 3 * u * t * t, d = t * t * t; return [0, 1, 2].map(n => a * P.nec[n] + b * C1[n] + c_ * C2[n] + d * P.hea[n]) };
      const p1 = q(.34), p2 = q(.68), I = [1, 0, 0, 0, 1, 0, 0, 0, 1], A0 = m3t(skinAim(I, norm(sub(J.hea, J.nec)))), few = CHNB < BN;
      const put = (b, j, a, z, k) => this.set(b, m3m(skinAim(turnMix(Rc, R4, k), norm(sub(z, a))), A0), j, a);
      put(3, J.nec, P.nec, few ? P.hea : p1, few ? .5 : .15); put(SHRB.n2, SHR_N2, p1, p2, .5); put(SHRB.n3, SHR_N3, p2, P.hea, .85); P.n2 = p1; P.n3 = p2 }
    /* the ground under it, as a plane: for the wings here and for their skin (19v) */
    { const k = this.k || 1, p = P.pel, ft = e.ground && !w.air && !tree ? e.pos[1] / k + .3 : 1e9, g = (x, z) => { const y = min(p[1] + .5, ft); return min(G(p[0] + x, p[2] + z, y), y) }, a = .8, o = g(0, 0);
      /* the gentler of the two sides, and level where they do not agree: at a bank or beside a bridge one side is metres down, and a plane through that stood as high as its head on the other. On its feet: what is no higher than they are, not the deck or the rock beside it */
      const sl = (l, r) => { const u = (o - l) / a, v = (r - o) / a; return u * v <= 0 ? 0 : clamp(abs(u) < abs(v) ? u : v, -1, 1) };
      this.wg = [o * k, sl(g(-a, 0), g(a, 0)), sl(g(0, -a), g(0, a)), p[0] * k, p[2] * k]; }
    /* ---- the wings ---- */
    this.ck = D('ck', (e.state == 'hold' || e.state == 'kill') && !w.air && !low && !tree && fl < .5 ? 1 : 0, 5);
    const body = [X.Rc[3] * -1, X.Rc[4] * -1, X.Rc[5] * -1];
    for (let i = 0; i < 2; i++) {
      const s = i ? 'R' : 'L', sg = i ? -1 : 1, wr = P['wr' + s], el = P['el' + s], A = X.arm[i], xa = norm(sub(wr, el)), V = this.wv[i]; let op, Bh, tw = 0; const cloak = this.ck || 0;
      /* how fast the wrist goes, so that the long fingers bend against the air */
      const vel = V && dt > 0 && !one ? mul(sub(wr, V.p), 1 / dt) : [0, 0, 0]; if (len(vel) > 25) vel.fill(0); this.wv[i] = {p: [...wr]};
      if (this.slp) { this.lay_ = null; op = .03; Bh = [body[0], -.04, body[2]] }   // (asleep: shut, 42e)
      else if (low) { const nw = !this.lay_ || i && this.lay_.nw, F = this.lay_ || (this.lay_ = [.38 + .3 * random(), .38 + .3 * random()]); F.nw = nw; op = F[i]; let b = cross([0, 1, 0], xa); if (len(b) < .2) b = body; if (nw || !this.wb[i] ? dot(b, body) < -.15 : dot(b, this.wb[i]) < 0) b = mul(b, -1);   /* (once down it stays on the side it fell to) */ Bh = add(norm(b), [0, .08, 0]) }
      else { this.lay_ = null; op = A ? A.op : this.groundOpen(e, w, FK, i, c); Bh = A ? A.B : this.rear(Rc, sub(wr, el), .75); tw = A ? A.tw : 0; if (cloak > .01) { /* mantled over whom it holds, as a hawk does: round both of them from the sides and down to the ground */ const lat = mul(lf, sg); op = lerp(op, .56 + .03 * sin(c * 1.9 + i), cloak); Bh = mix3(norm(Bh), norm(add(add(mul(lat, .85), mul(fw, .50)), [0, -.62, 0])), cloak) } }
      this.wo[i] = one ? op : damp(this.wo[i], op, low ? 5 : fl > .5 ? 26 : 9, dt); op = this.wo[i];
      const h0 = this.wb[i], slow = this.wsl = low ? .5 : max(0, (this.wsl || 0) - dt); Bh = norm(Bh); if (h0 && !one) Bh = mix3(Bh, h0, exp(-(slow ? 7 : 30) * dt)); if (len(Bh) < .1) Bh = body; this.wb[i] = Bh;
      let Bv = madd(Bh, xa, -dot(Bh, xa)); Bv = len(Bv) > .05 ? norm(Bv) : norm(cross(xa, [.3, 1, .2])); if (tw) { const n = mul(cross(xa, Bv), sg); Bv = norm(madd(Bv, n, -tw)) }
      const N = mul(cross(xa, Bv), sg), fv = this.wfx || (this.wfx = [0, 0]), load = clamp(-dot(vel, N) * .055, -.42, .42) + .07 * fl * op; fv[i] = one ? load : damp(fv[i], load, 16, dt);
      this.fingers_(i, wr, xa, Bv, N, op, fv[i], G, low, c); P['fxN' + s] = N;
    }
    this.claws(e, dt, w, FK, fl, pk, D, G);
    /* it breathes: the whole cage of ribs opens and falls shut, harder after running */
    if (!low) { const b = .5 + .5 * sin(c * (1.9 + 1.6 * smooth(2, 7, this.sp || 0))), k = .010 + .040 * b * b, R = X.Rc.slice(); for (const i of [0, 1, 2]) { R[i] *= 1 + k; R[6 + i] *= 1 + k } this.set(2, R, J.che, P.che) }
    /* what else the skin of the wings has to know (19v): how much air there is under it, that it is a new pose */
    this.wa = low ? 0 : max(fl, dv, hk); this.wn = (this.wn | 0) + 1;
  }
  /* the way back from the forearm: down the body, and on the ground (k) away from its back as well, clear of the flanks */
  rear(Rc, x, k) { return [-Rc[3] - k * Rc[6], -Rc[4] - k * Rc[7], -Rc[5] - k * Rc[8]] }
  /* on foot the wings are folded: they stir, open a little as it runs or strikes, and wide when it threatens (46g: wo) */
  groundOpen(e, w, FK, i, c) { const run = smooth(3, 7, this.sp || 0); let o = .03 + .02 * sin(c * .9 + i * 2) + .10 * run * (1 + sin(this.ph * TAU + i * PI)) + .5 * (this.mbal || 0) + .25 * smooth(0, .6, e.land || 0) + .5 * smooth(.1, .8, e.stag || 0);
    if (FK) o = lerp(o, fNum(FK, 'wo' + ((i ? -1 : 1) == FK.sa ? 'A' : 'B'), fNum(FK, 'wo', .10)), clamp(FK.tb / .1)); if (e.roarT > 0) o = max(o, .85); if (e.ground === false && e.state != 'tree' && !w.air) o = max(o, .42 * (this.air || 0)); return o }
  groundNeck(e, FK, cp, nod) { return FK ? fNum(FK, 'nk', clamp(cp * .75 + nod * .75 - .12, -.2, 2.2)) : lerp(lerp(1.02, 1.22, shrLow(this)), 1.36, smooth(3, 7, this.sp || 0)) + .14 * this.crouch + .25 * clamp(-(e.pitch || 0)) + .02 * sin(this.clk * .8) }
  /* its head goes like a bird's: still, then at once somewhere else */
  neckTwitch(e, dt, busy) {
    const T = this.nt || (this.nt = {t: .5, y: 0, p: 0, r: 0, a: [0, 0, 0]}), calm = (e.fpv ? .08 : 1) * (1 - .85 * busy) * (1 - .7 * smooth(2, 6, this.sp || 0)); T.t -= dt;
    if (T.t <= 0) { T.t = .35 + random() * random() * 2.6; T.y = (random() - .5) * 1.1; T.p = (random() - .5) * .34; const v = random() * 2 - 1, q = abs(v); T.r = sign(v) * (q < .45 ? .45 + q : (q - .45) * .45) }
    const g = [T.y * calm, T.p * calm, T.r * calm]; T.a = T.a.map((v, i) => damp(v, g[i], 30, dt)); return T.a;
  }
  gnd(p) { const q = this.wg, k = this.k || 1; return q[0] / k + q[1] * (p[0] - q[3] / k) + q[2] * (p[2] - q[4] / k) }
  /* the four long fingers of a wing: x out along the forearm, b back, N up; op how far it is open; load: the air bends them */
  fingers_(i, wr, x, b, N, op, load, G, low, c) {
    const P = this.P, o = smooth(0, 1, clamp(op)) * .5 + clamp(op) * .5;
    SHR_FIN.forEach((F, n) => {
      let a = lerp(F.f, F.o, o) + .02 * sin(c * 1.3 + n * 1.7 + i * 2) * (1 - o), p = add(wr, add(mul(x, .035 - .012 * n), mul(b, .014 + .012 * n))); P['w' + i + n + 0] = p;
      for (let j = 0; j < 3; j++) {
        const L = F.l * SHR_PH[j], d = norm(add(add(mul(x, cos(a)), mul(b, sin(a))), mul(N, load * (.35 + .55 * j) + .05 * (1 - o) * (n - 1.5)))); p = madd(p, d, L);
        /* a finger that meets the ground slides along it, as long as it is */
        const g = low ? G(p[0], p[2], p[1] + .4) + .025 : this.gnd(p) + .025; if (p[1] < g) { const o_ = P['w' + i + n + j], h = clamp(g - o_[1], -L * .98, L * .98), x_ = p[0] - o_[0], z_ = p[2] - o_[2], q = Math.hypot(x_, z_), m = Math.sqrt(L * L - h * h), k = q > .02 ? m / q : 0; p = [o_[0] + (k ? x_ * k : x[0] * -m), o_[1] + h, o_[2] + (k ? z_ * k : x[2] * -m)] }
        P['w' + i + n + (j + 1)] = p; a += lerp(j ? -.20 : -.10, .10 + .03 * n, o);
      }
    });
  }
  claws(e, dt, w, FK, fl, pk, D, G) {
    const B = this.B, P = this.P, a = e.anim || {}, fw = [sin(e.yaw), 0, cos(e.yaw)], low = !!this.rag, on = this.quad > .5 && fl < .3 && !low;
    let c1 = low ? .5 : on ? -.30 : pk > .5 ? .7 : .45, c2 = low ? .6 : on ? .30 : pk > .5 ? .8 : .7;
    if (e.state == 'tree') c1 = .5, c2 = .7; else if (e.state == 'hold' || e.state == 'kill') c1 = .55, c2 = .9; else if (FK && !on) c1 = .05, c2 = .35;
    c1 = D('c1', c1, 16); c2 = D('c2', c2, 16); const flat = D('cf', on ? 1 : 0, 16);
    for (let i = 0; i < 2; i++) {
      const n = i ? 10 : 7, m = v => i ? [-v[0], v[1], v[2]] : v, b = i ? SHRB.fR : SHRB.fL; let R7 = boneF(B, n), bend = 0;
      if (flat > .01) { /* on the ground the palm is down and the claws lie spread out before the hand, however the arm comes to it. (The rig turns a hand by the chest, and that one lies along the forearm when it is bent low: the hands spun round) */
        const y = [R7[3], R7[4], R7[5]], z = [R7[6], R7[7], R7[8]], h = [fw[0], 1, fw[2]], t = madd(h, y, -dot(h, y)), a = atan2(dot(cross(z, t), y), dot(z, t)) * flat, Z = add(mul(z, cos(a)), mul(cross(y, z), sin(a))), X = cross(y, Z);
        R7 = [...X, ...y, ...Z]; this.set(n, R7, SHRJ[i ? 'wrR' : 'wrL'], P[i ? 'wrR' : 'wrL']);
        const q = this.wg; bend = flat * (.10 + PI / 2 + asin(clamp(dot(y, fw), -1, 1)) + (q ? atan2(q[1] * fw[0] + q[2] * fw[2], 1) : 0)) }
      const R1 = m3m(R7, _rx(c1 - bend));
      this.set(b, R1, m(SHR_CLAW[0]), skinAt(B, i ? 10 : 7, m(SHR_CLAW[0]))); this.set(b + 1, m3m(R1, _rx(c2)), m(SHR_CLAW[1]), skinAt(B, b, m(SHR_CLAW[1])));
      /* the toes lie flat while the heel comes up; in the air they hang, on a perch and round somebody they close */
      const ft = i ? 16 : 13, Rf = boneF(B, ft), pit = asin(clamp(-Rf[7], -1, 1)), s = i ? 'R' : 'L';
      let t = low ? .35 : -clamp(pit, -.5, 1.3); if (fl > .01) t = lerp(t, e.state == 'hold' ? 1.05 : lerp(.16, -.30, max(this.reach || 0, w.dive ? smooth(.2, .5, this.d.dvT || 0) : 0)), fl); t = lerp(t, .55, pk * (1 - fl)); t = D('t' + i, t, 18);
      this.set(i ? SHRB.tR : SHRB.tL, m3m(Rf, _rx(t)), m(SHR_TOE), skinAt(B, ft, m(SHR_TOE)));
    }
  }

  /* ---- in the air ---- */
  airPose(e, dt, G, w, fw, lf, D, dv, hk) {
    const wide = D('wide', w.dive && w.t < .22 ? 1 : 0, w.dive && w.t < .22 ? 22 : 11); dv *= 1 - wide;   // before it drops it hangs for a blink with everything spread, over whoever looks up
    const k_ = this.k || 1, V = mul(e.vel, k_), one = !this.fs, S = this.fs || (this.fs = {v: [...V], y: e.yaw, yr: 0, tum: 0, lag: [0, 0]}), up = [0, 1, 0], c = this.clk, J = SHRJ;
    S.v = S.v.map((v, i) => damp(v, V[i], 3.6, dt)); const A = sub(V, S.v), dF = (v, a) => v[0] * a[0] + v[2] * a[2], vf = dF(V, fw), vs = dF(V, lf), af = dF(A, fw), as = dF(A, lf), vy = V[1];
    S.yr = dt > 0 && !one ? damp(S.yr, clamp(wrapA(e.yaw - S.y) / dt, -6, 6), 7, dt) : S.yr; S.y = e.yaw;
    const lvl = D('lvl', smooth(1.2, 8, max(0, vf)), 5), hold = D('hold', e.state == 'hold' ? 1 : 0, 6), hard = w.hard || 0, b = w.b || 0, sb = sin(TAU * b), hgt = (e.pos[1] - G(e.pos[0], e.pos[2], e.pos[1] + .5)) * k_;
    /* near the ground and coming down: the feet reach for it, the body comes upright, the wings hold the air */
    const rch = this.reach = D('rch', smooth(2.6, .5, hgt) * smooth(.4, -1.2, vy) * (1 - lvl * .5), 9), off = w.air && w.k < 1 ? w.k : 1;
    const y = clamp(vy / 5.5, -1.3, 1.3), at = e.anim && !w.dive ? e.anim : null, kick = at && /^(claw|grab|stomp|smash)$/.test(at.n) ? smooth(0, .2, at.t || 0) * smooth((at.len || .8), (at.len || .8) * .6, at.t || 0) : 0, kk = D('kick', kick, 22);
    let cp = lerp(.76, 1.36, lvl) + clamp(af * .11, -.55, .3) - .16 * max(0, y) * (1 - lvl) - .32 * y * lvl - .22 * rch + .055 * hard * sb - .35 * kk - .40 * wide, pr = D('pr', clamp(-S.yr * (.05 + .13 * lvl) - as * .07 - vs * .035, -.75, .75), 7);
    const yw = e.yaw, twi = clamp(S.yr * .07, -.35, .35);
    const Rp = rotYXZ(yw - twi, cp + lerp(-.30, .10, lvl), pr * .8), Rs = rotYXZ(yw - twi * .3, cp - .04, pr), Rc = rotYXZ(yw + twi, cp - lerp(.02, .16, lvl), pr);
    const heave = .085 * hard * sin(TAU * b + PI + .5), pel = add(add(e.pos, mul(fw, -.40 * lvl)), [0, .92 + .16 * lvl + heave + .035 * sin(c * 1.15) * (1 - hard * .5) + .42 * hold - .28 * sin(PI * clamp(off / .3)) * (w.air ? 1 : 0), 0]);
    /* the stroke: down and forward, up and back; the outer wing a little behind the inner; folded a little on the way up */
    const amp = .90 * pow(hard, .7), rise = w.air ? smooth(.10, .34, off) * smooth(.62, .40, off) : 0, base = .06 + .13 * hard + .14 * (1 - hard) + .22 * rch,
      /* (up as far as they go, down only a little under level: hanging down beside its legs for half of every slow beat they looked folded, and only gliding fast spread. Owner message 487) */ bt = q => { const x = cos(TAU * q); return .34 * x + .33 * (x + sqrt(x * x + .06)) }, sg_ = lerp(.50, .12, lvl);
    const L0 = add(mul(lf, cos(pr)), mul(up, sin(pr))), U0 = sub(mul(up, cos(pr)), mul(lf, sin(pr))), uW = sub(mul(U0, cos(sg_)), mul(fw, sin(sg_))), fW = add(mul(fw, cos(sg_)), mul(U0, sin(sg_)));
    const arm = [], leg = [];
    for (let i = 0; i < 2; i++) {
      const sg = i ? -1 : 1, bend = clamp(S.yr * sg * .03 * lvl, -.12, .12);
      let th = lerp(base + amp * bt(b), 1.15, rise) + bend, t2 = lerp(base + amp * bt(b - .07), 1.0, rise) + bend, op = 1 - .10 * hard * max(0, -sin(TAU * (b - .03)));   // (spread all the way through a beat, slow or fast: owner message 487)
      op *= smooth(.04, .34, off); op = lerp(min(1, op + .06 * (1 - hard)), 1, wide); th = lerp(th, .34, wide); t2 = lerp(t2, .52, wide); const dir = (t, s) => add(add(mul(L0, sg * cos(t) * cos(s)), mul(uW, sin(t) * cos(s))), mul(fW, sin(s)));
      let a1 = dir(th, -lerp(1.05, .28, op)), a2 = dir(t2, lerp(1.05, .20, op)), Bh = mul(fW, -1), tw = .10 - .42 * hard * sb * (.5 + .5 * op);
      if (dv > 0) { /* folded back along the body, and out and up as the feet come forward */ const q = this.d.dvQ || 0, u = lerp(0, 1, q), T = [Rc[3], Rc[4], Rc[5]], K = [-Rc[6], -Rc[7], -Rc[8]], O = mul(lf, sg);
        const d1 = norm(add(add(mul(O, lerp(.20, .62, u)), mul(T, lerp(-.85, .35, u))), mul(K, lerp(.35, .75, u)))), d2 = norm(add(add(mul(O, lerp(.08, .55, u)), mul(T, lerp(.80, .62, u))), mul(K, lerp(.25, .7, u)))); a1 = norm(mix3(a1, d1, dv)); a2 = norm(mix3(a2, d2, dv)); op = lerp(op, lerp(.08, .74, u) + .05 * sin(c * 31 + i), dv); Bh = mix3(Bh, add(mul(T, -1), mul(K, .4)), dv); tw *= 1 - dv }
      if (hk > 0) { const O = mul(lf, sg), T = [Rc[3], Rc[4], Rc[5]], wv = sin(c * 17 + i * 2.1), d1 = norm(add(add(mul(O, .7), [0, .75 + .25 * wv, 0]), mul(T, .15))), d2 = norm(add(add(mul(O, .35 + .3 * wv), [0, .9, 0]), mul(T, -.25 * wv))); a1 = norm(mix3(a1, d1, hk)); a2 = norm(mix3(a2, d2, hk)); op = lerp(op, .42 + .22 * sin(c * 23 + i * 1.3), hk); Bh = mix3(Bh, add(mul(T, -1), [0, .5, 0]), hk); tw *= 1 - hk }
      if (e.fpv && dv < .01 && hk < .01) { /* from its own eyes (nobody else sees this): the stroke comes round in front of them, else it would never see its own wings */
        const g = max(.62 * max(lvl, .85 * off)/* (hovering and slow as well: 487) */, (hard * .5 + .5) * smooth(.08, .36, b) * smooth(.96, .66, b)) * .95, O = mul(L0, sg); a1 = norm(mix3(a1, norm(add(add(mul(O, .62 - .14 * lvl), [0, .14 + .22 * lvl, 0]), mul(fw, .66))), g)); a2 = norm(mix3(a2, norm(add(add(mul(O, .12), [0, .24 - .04 * lvl, 0]), mul(fw, .92))), g)) }
      const el = mul(a1, this.l[0]), wr = madd(el, a2, this.l[1] * .985); arm[i] = {v: wr, po: sub(el, mul(wr, .46)), d: norm(add(mul(a2, 1), mul(fW, .25))), op, B: Bh, tw};
      /* the legs: they hang and swing after it when it hovers, lie out behind when it goes, reach ahead to land, to strike and to take hold */
      const hip = add(pel, m3v(Rp, sub(J['hi' + (i ? 'R' : 'L')], J.pel))), ax = [-Rp[3], -Rp[4], -Rp[5]], ff = [Rp[6], Rp[7], Rp[8]], lg = S.lag[i] = damp(S.lag[i], clamp(af * .05, -.3, .3), 5, dt);
      let v = add(add(mul(ax, lerp(.20 + .05 * i, .60 + .05 * i, lvl)), [0, lerp(-.27, -.24, lvl), 0]), add(mul(ff, lerp(.15 - .05 * i, -.02, lvl)), mul(lf, sg * (.045 + .02 * sin(c * 1.7 + i))))); v = add(v, add(mul(fw, -lg + .05 * sin(c * 2.1 + i * 2.4) * (1 - lvl)), [0, .05 * hard * sin(TAU * b + 1 + i * .5), 0]));
      v = mix3(v, add(add(mul(fw, .30 + .06 * i), [0, -.64, 0]), mul(lf, sg * .07)), rch);
      let toe = norm(mix3(add([0, -.8, 0], mul(fw, .45)), add(mul(ax, .9), [0, -.25, 0]), lvl)); toe = norm(mix3(toe, add(mul(fw, .9), [0, -.25, 0]), rch));
      if (kk > .01) { const own = at && at.n == 'claw' ? (at.arm === (i ? 1 : 0) || at.arm == null && !i ? 1 : .35) : 1, aP = e.atP && mul(e.atP, 1 / k_), T = aP && dist(aP, hip) < 1.5 ? madd(sub(aP, hip), norm(sub(aP, hip)), -.1) : add(mul(fw, .74), [0, -.38, 0]); v = mix3(v, add(T, mul(lf, sg * .10)), kk * own); toe = norm(mix3(toe, add(fw, [0, .35, 0]), kk * own)) }
      if (hold > .01) { v = mix3(v, add(add([0, -.80, 0], mul(lf, sg * .09)), mul(fw, .05 - lg)), hold); toe = norm(mix3(toe, add([0, -.55, 0], mul(fw, .8)), hold)) }
      if (dv > 0) { const u = this.d.dvQ || 0; v = mix3(v, mix3(add(mul(ax, .86), mul(lf, sg * .05)), add(add(mul(fw, .50), [0, -.56, 0]), mul(lf, sg * .20)), u), dv); toe = norm(mix3(toe, mix3(ax, add(mul(fw, .60), [0, -.80, 0]), u), dv)) }
      if (hk > 0) { v = mix3(v, add(add(mul(ax, .5 + .2 * sin(c * 13 + i * 2)), mul(ff, .28 * sin(c * 11 + i * 3))), mul(lf, sg * .2)), hk) }
      const an = add(hip, v), g = G(an[0], an[2], an[1] + .6) + .13; if (an[1] < g) an[1] = g; const ba = madd(an, toe, len(this.ah)); ba[1] = max(ba[1], G(ba[0], ba[2], ba[1] + .6) + .035);
      leg[i] = {an, ba, po: add(add(mul(ff, 1), mul(lf, sg * lerp(.55, .28, lvl))), [0, .15 * rch, 0]), up: norm(add(mul(ff, 1), mul(ax, -.35)))};
    }
    const look = clamp(e.pitch || 0, -1.3, 1); let X = {pel, Rp, Rs, Rc, arm, leg, hp: -look * .85 + .10 - .1 * rch, hy: 0, hr: pr * -.25, np: lerp(1.12, 1.42, lvl) + .30 * max(0, -look) - .35 * max(0, look) * lvl + .15 * rch - .06 * hard * sb + .2 * wide, jaw: .10 * hard * smooth(.2, .6, w.k) + .9 * wide};
    if (dv > .001) {
      /* head first with everything folded; the last of it feet first */
      const tl = w.dive ? hgt / max(4, -vy) : 1, q = this.d.dvQ = damp(this.d.dvQ || 0, w.dive && w.t > .12 && tl < .27 ? 1 : 0, 13, dt); this.d.dvT = q; const cq = lerp(2.72, .42, q);
      const Y = {pel: add(e.pos, [0, lerp(1.35, .92, q), 0]), Rp: rotYXZ(yw, cq + lerp(.05, -.35, q), 0), Rs: rotYXZ(yw, cq, 0), Rc: rotYXZ(yw, cq - .05, 0), arm, leg, hp: lerp(1.45, .75, q), hy: 0, hr: 0, np: lerp(2.55, .75, q), jaw: .45 + .65 * q}; X = shrMix(X, Y, dv, 1);
      for (let i = 0; i < 2; i++) { const d = sub(X.pel, pel); X.leg[i] = {...X.leg[i], an: add(leg[i].an, d), ba: add(leg[i].ba, d)}; for (const n of ['an', 'ba']) { const p = X.leg[i][n]; p[1] = max(p[1], G(p[0], p[2], p[1] + .6) + (n == 'an' ? .13 : .035)) } }
    } else { this.d.dvQ = 0; this.d.dvT = 0 }
    if (hk > .001) { /* struck: over and over, everything loose */ S.tum += dt * 5.5 * (w.hit ? 1 : .3); const t = S.tum, sp = e.id % 2 ? 1 : -1, yt = yw + sp * (.55 * t + .6 * sin(t * .6))/* it turns about itself as well, and not evenly */, rl = sp * (1.05 * sin(t * .8) + .35 * sin(t * 1.7 + 1)), Y = {pel: add(e.pos, [0, .85, 0]), Rp: rotYXZ(yt - .18 * sin(c * 5), .9 + t + .2, rl * .85), Rs: rotYXZ(yt, .9 + t, rl * .95), Rc: rotYXZ(yt + .22 * sin(c * 5), .9 + t - .25, rl * 1.05), arm, leg, hp: .9 + t - .5, hy: .4 * sin(c * 9), hr: .5 * sin(c * 7), np: .9 + t - .2 + .3 * sin(c * 8), jaw: .8}; X = shrMix(X, Y, hk, 1) } else S.tum = 0;
    this.hugAt = hold > .3 && e.state == 'hold' ? 1 : 0; return X;
  }
  /* sitting up high: folded up on its feet, the wrists at its shoulders, the wings hanging down round it */
  perchPose(e, dt, G, w, fw, lf) {
    const c = this.clk, yw = e.yaw, br = .012 * sin(c * 1.7), post = w.perch == 3 ? .5 : 1, pel = add(add(e.pos, mul(fw, -.10)), [.01 * sin(c * .8), (.46 + br), 0]), cp = 1.02 + .03 * sin(c * .6), pr = .04 * sin(c * .5), arm = [], leg = [];
    const Rp = rotYXZ(yw, cp * .55, pr), Rs = rotYXZ(yw, cp * .9, pr), Rc = rotYXZ(yw, cp + .12, pr * .5);
    for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1, v = add(add(mul(lf, sg * .10), [0, -.04 + br, 0]), mul(fw, .22)); arm[i] = {v, po: add(add(mul(fw, -.35), [0, -1, 0]), mul(lf, sg * .30)), d: norm(add(mul(fw, .45), [0, -.6, 0])), op: .03 + .03 * sin(c * .7 + i), B: add(mul(fw, .35), add([0, -1, 0], mul(lf, sg * .40))), tw: 0};
      const an = add(add(e.pos, mul(lf, sg * .13 * post)), add(mul(fw, -.05), [0, .15, 0])); leg[i] = {an, ba: add(an, add(mul(fw, .15), [0, -.10, 0])), po: add(mul(fw, 1), add(mul(lf, sg * .55), [0, .5, 0])), up: [0, 1, 0]} }
    const look = clamp(e.pitch || 0, -1.2, .9); return {pel, Rp, Rs, Rc, arm, leg, hp: -look * .85 + .12, hy: 0, hr: 0, np: 1.34 + .30 * max(0, -look), jaw: .05};
  }
  /* it came down on nobody: flat on its front with its wings all over the ground, shaking, trying to get its hands under it */
  stunPose(e, dt, G, w, fw, lf) {
    const c = this.clk, t = w.t, sh = exp(-t * 2.2), tr = .012 * sin(c * 37) * (.4 + sh), gy = p => G(p[0], p[2], p[1] + .6), pel = add(e.pos, mul(fw, -.30)); pel[1] = gy(pel) + .17 + .05 * sh * sin(c * 20) + .02 * sin(c * 5); const yw = e.yaw, cp = 1.52 - .12 * smooth(.7, 1.2, t) * (.6 + .4 * sin(c * 4)), arm = [], leg = [];
    const Rp = rotYXZ(yw, 1.54, .06), Rs = rotYXZ(yw, cp + .02, .02), Rc = rotYXZ(yw, cp, tr * 3), chest = add(pel, m3v(Rs, [0, .60, 0]));
    for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1, sh_ = add(chest, mul(lf, sg * .22)), p = add(add(sh_, mul(lf, sg * lerp(.86, .60, smooth(.6, 1.2, t)))), mul(fw, (i ? .20 : .42) + .05 * sin(c * 3 + i))); p[1] = gy(p) + .07 + max(0, .03 * sin(c * 11 + i)); arm[i] = {v: sub(p, sh_), po: add(mul(lf, sg * .2), add([0, .7, 0], mul(fw, -.6))), d: norm(add(mul(lf, sg * .5), mul(fw, .8))), op: (i ? .60 : .74) - .15 * smooth(.6, 1.2, t) + tr * 2, B: add(mul(fw, -1), [0, .10, 0]), tw: 0, abs: p};
      const an = add(add(pel, mul(lf, sg * .30)), mul(fw, i ? -.62 : -.42)); an[1] = gy(an) + .11; const ba = add(an, add(mul(fw, -.14), mul(lf, sg * .05))); ba[1] = gy(ba) + .05; leg[i] = {an, ba, po: add(mul(lf, sg), add([0, .25, 0], mul(fw, .5))), up: [0, -.6, 0].map((v, j) => v + fw[j] * .5)} }
    return {pel, Rp, Rs, Rc, arm, leg, hp: .34 - .22 * smooth(.6, 1.2, t) + tr, hy: .5 - .4 * smooth(.5, 1, t), hr: .5 * (1 - smooth(.5, 1.1, t)), np: 1.62 - .30 * smooth(.6, 1.2, t), jaw: .55};
  }
  /* a pose made of the bones: the trunk from its turns, the limbs from where they end */
  lay(e, Q, G, fw, lf) {
    const P = this.P, J = SHRJ, rel = (o, R, a, b) => add(o, m3v(R, sub(J[b], J[a]))), Rc = Q.Rc;
    P.pel = Q.pel; P.spi = rel(P.pel, Q.Rp, 'pel', 'spi'); P.che = rel(P.spi, Q.Rs, 'spi', 'che'); P.nec = rel(P.che, Rc, 'che', 'nec'); P.Rc = Rc; P.Rp = Q.Rp;
    this.set(0, Q.Rp, J.pel, P.pel); this.set(1, Q.Rs, J.spi, P.spi); this.set(2, Rc, J.che, P.che);
    const yh = e.yaw + clamp(wrapA((e.look ?? e.yaw) - e.yaw), -1.3, 1.3) * .9 + Q.hy; this.Rh_ = rotYXZ(yh, Q.hp, Q.hr);
    for (let i = 0; i < 2; i++) { const s = i ? 'R' : 'L', n = i * 3, A = Q.arm[i], K = Q.leg[i], sh = rel(P.che, Rc, 'che', 'sh' + s), po = len(A.po) > .02 ? A.po : [-fw[0], -.4, -fw[2]], [el, wr] = softIk(sh, add(sh, A.v), this.l[0], this.l[1], po), h = [Rc[6], Rc[7], Rc[8]];
      P['sh' + s] = sh; P['el' + s] = el; P['wr' + s] = wr; shrLimb(this, 5 + n, sh, el, h); shrLimb(this, 6 + n, el, wr, h); const R = m3m(basis(A.d, h), this.rb[7 + n]); this.set(7 + n, R, J['wr' + s], wr); P['ha' + s] = add(wr, m3v(R, sub(J['ha' + s], J['wr' + s])));
      const hi = rel(P.pel, Q.Rp, 'pel', 'hi' + s), kp = len(K.po) > .02 ? K.po : fw, [kn, an] = softIk(hi, K.an, this.l[2], this.l[3], kp, 1), ba = add(K.ba, sub(an, K.an)), ax = norm(sub(an, hi)), pv = norm(madd(kp, ax, -dot(kp, ax)));
      P['hi' + s] = hi; P['kn' + s] = kn; P['an' + s] = an; P['ba' + s] = ba; P['up' + s] = K.up; shrLimb(this, 11 + n, hi, kn, pv); shrLimb(this, 12 + n, kn, an, pv); shrLimb(this, 13 + n, an, ba, K.up) }
    if (this.hugAt) P.hug = add(mix3(P.baL, P.baR, .5), [0, -.13, 0]);
  }
}
/* from one of these poses to another by w. keep: the limbs are the second one's already */
function shrMix(A, B, w, keep) {
  if (w >= .999) return B; const m = (a, b) => mix3(a, b, w), l = (a, b) => lerp(a, b, w), Q = {pel: m(A.pel, B.pel), Rp: turnMix(A.Rp, B.Rp, w), Rs: turnMix(A.Rs, B.Rs, w), Rc: turnMix(A.Rc, B.Rc, w), hp: l(A.hp, B.hp), hy: l(A.hy, B.hy), hr: l(A.hr, B.hr), np: l(A.np, B.np), jaw: l(A.jaw, B.jaw), arm: B.arm, leg: B.leg}; if (keep) return Q;
  Q.arm = A.arm.map((a, i) => { const b = B.arm[i], sg = i ? -1 : 1, o = [Q.Rc[0] * sg, Q.Rc[1] * sg + .4, Q.Rc[2] * sg], n = v => len(v) > 1e-3 ? norm(v) : v, v = fightArc([0, 0, 0], a.v, b.v, w, o); return {v, po: m(n(a.po), n(b.po)), d: norm(add(m(a.d, b.d), [0, 1e-4, 0])), op: l(a.op, b.op), B: m(n(a.B), n(b.B)), tw: l(a.tw, b.tw)} });
  Q.leg = A.leg.map((a, i) => { const b = B.leg[i], n = v => len(v) > 1e-3 ? norm(v) : v; return {an: m(a.an, b.an), ba: m(a.ba, b.ba), po: m(n(a.po), n(b.po)), up: norm(add(m(a.up, b.up), [0, 1e-4, 0]))} }); return Q;
}
