/* ===== Everything people do with their hands (docs/work/doing-things.md) =====
   Setting up, making and feeding a fire, tying a wound, helping up, searching, mending, picking up, handing over, loading:
   each kind is one function in DOK that says, for how far along the work is, where each hand is, what the eyes are on and how
   low the work lies. The rig (11-rig pose2) finds the body for it: one knee down with the weight on it, bent over, or standing
   with a step toward it, leaning just as far as the arms need. Everything runs through springs and every hand leaves and
   comes back over a moment, so any of it can be broken off anywhere without a jump.
   It is worked out from what every page already knows of a person (use, act, what they hold), so all see the same. The kinds change
   nothing in the game: how long things take and what they do is in 40-sim. All lengths in here are the rig's own (a person
   of average height, 11-rig update); D.k turns them into metres of the world.
   rig.DO: {k: kind, t, len, u: 0..1, w: how much of the body does it, kn, ho, pi, sf, an: kneeling, hips, lean, forward, turned;
   H: the two hands}. */
const DOK = {}, DO_TIP = .47;   // (from the fist to a torch's flame: 48-torch)
const doNew = () => ({k: null, key: null, t: 0, st: 0, u: 0, w: 0, kn: 0, ho: .9, pi: .1, sf: 0, an: 0, k2: 0, lay: 0, ks: 1, H: [0, 1].map(() => ({w: 0, p: null, v: [0, 0, 0], n: null, d: null, el: null, f: null, r: 0})), ge: null});
/* how far along something is: the host counts every step, the others hear of it now and then and count on in between */
function doClock(D, key, t, len, dt) {
  if (D.key !== key || t < D.st - .3) { D.key = key; D.t = D.st = t; D.len = len; D.q = 0; D.fresh = 1; return }
  D.fresh = 0; D.len = len;
  if (t !== D.st) { const er = t - D.t; D.t = abs(er) > .3 || abs(er) < 2.6 * dt ? t : D.t + er * .35; D.st = t; D.q = 0 }
  else if ((D.q += dt) < .4) D.t = min(D.t + dt, len || 1e9);
}
/* the clock of what somebody does, for whoever draws a part of it (39i, 54d) */
const doU = e => { const D = e.rig && e.rig.DO, u = e.use; return D && u && D.k == u.k ? D.u : u ? clamp(u.t / (u.len || 1)) : 0 };
/* with what a wound is tied: the time it takes says so (40-sim, 39d) */
const doTie = u => u.k == 'treat' ? u.len < 3 ? 'tq' : u.len < 3.8 ? 'med' : 'own' : [['tq', TIE_T.tq], ['med', TIE_T.med], ['own', TIE_T.own]].map(q => [q[0], min(abs(u.len - q[1]), abs(u.len - q[1] * 2.35))]).sort((a, b) => a[1] - b[1])[0][0];
/* the task of the night's mode at this place (55-modes) */
function doTask(p, len) { let b = null, bd = 2.6; try { const S = curStage(); for (const x of S && S.T || []) { if (x.k == 'piece' || x.dp) continue; const d = dist(x.p, p); if (d < bd) { bd = d; b = x } } const B = len > PC_IN[0]/* (a piece lifted off the ground there is quicker) */ && pcAir() && G.md.hl && G.md.hl.k == 'hover' && heliPlace(G.md.hl.i); if (B && dist2(B.f, p) < 2) return {k: 'can'} } catch (x) {} return b }

/* ---------- small things nobody has to wait for: seen from what changed on the person ----------
   A gun loaded, goggles pushed up or down, a helmet put on, a flare struck, something put away at the belt. */
const DOGE = {load: .95, gog: .75, helm: .85, strike: .9, stow: .5};
function doWatch(R, e, D, dt) {
  const t = inHand(e), p = e.pk || {}, W = D.wa, N = D.wa = {id: t && t.id, a: t && t.ammo | 0, up: e.nvg ? e.nvg.up ? 1 : 2 : 0, hm: e.helm ? 1 : 0, fl: e.fh && e.fh.k == 'flare' ? e.fh.id : 0, fg: p.fg | 0, pk: (p.med | 0) + (p.tq | 0) + (p.fkit | 0) + (p.rv | 0) + (p.sg | 0) + (p.hf | 0)};
  if (D.ge && ((D.ge.t += dt) >= D.ge.len || e.use || e.anim || e.brb || e.aim || e.state != 'ok' || e.act && D.ge.k != 'stow')) D.ge = null;
  if (!W || R.first || e.state != 'ok' || e.wsw) return;
  const go = (k, o) => { D.ge = {k, t: 0, len: DOGE[k], n: (D.gn = (D.gn || 0) + 1), ...o} };
  if (t && N.id === W.id && GUNS[t.k] && N.a > W.a) go('load', {it: t.k, n2: N.a - W.a});
  else if (e.fh && e.fh.k == 'flaregun' && N.fg > W.fg) go('load', {it: 'flaregun', n2: 1});
  else if (N.up != W.up && N.up && W.up) go('gog', {up: N.up == 1});
  else if (N.hm > W.hm || N.up && !W.up) go('helm');
  else if (N.fl && N.fl !== W.fl) go('strike');
  else if (N.pk > W.pk) go('stow', {a: e.act ? 1 : 0});
}

/* ---------- what is being done now, and the body for it ---------- */
Rig.prototype.doing = function (e, dt, yaw, gy) {
  const D = this.DO || (this.DO = doNew()), J = this.J, P = this.P, k = this.k || 1, h = e.hold || [];
  if (this.first && D.w) { this.DO = null; return this.doing(e, dt, yaw, gy) }
  D.sc = k; D.y0 = e.pos[1]; D.gy = gy; doWatch(this, e, D, dt);
  const u = e.use, a = e.act, g = D.ge, lie = e.state == 'crawl' || e.prone, can = e.state == 'ok' || e.state == 'crawl';
  let K = null; const prev = D.k;
  if (can && a) { K = a.k; doClock(D, 'a' + a.k + a.w + a.sl, a.t, a.len, dt) }
  else if (can && u) { K = u.k; doClock(D, 'u' + u.k + u.h + u.b + (u.limb || 0), u.t, u.len, dt) }
  else if (can && g) { K = g.k; doClock(D, 'g' + g.n, g.t, g.len, dt) }
  else { const q = this.doPatient(e); if (q) { K = 'patient'; doClock(D, 'p' + q.id, 0, 0, dt); D.by = q } }
  if (!DOK[K]) K = null;
  D.k = K; D.u = clamp(D.t / (D.len || 1)); D.on = !!K;
  let S = null;
  if (K) {
    if (D.fresh) { D.it = D.task = null; D.r0 = random() }
    const role = i => (h[i] || {}).r, tool = [0, 1].findIndex(i => role(i) == 'tool'), fr = i => e.limb && okL(e, i) && role(i) != 'light';
    const m = tool >= 0 ? tool : [handI(e), 1 - handI(e)].find(fr) ?? workI(e);
    D.mm = m; const C = {e, D, R: this, P, k, u: D.u, t: D.t, len: D.len || 1, c: this.clk, y: e.pos[1], m, o: 1 - m, free: [fr(0), fr(1)], light: [0, 1].findIndex(i => role(i) == 'light' && okL(e, i)), gy, lie, g: e.useP ? [...e.useP] : null, use: u, act: a, fw: [sin(yaw), 0, cos(yaw)], lf: [cos(yaw), 0, -sin(yaw)]};
    /* the work's own frame: f from the person to it, l to their left of that */
    C.at = p => { const v = [p[0] - e.pos[0], 0, p[2] - e.pos[2]], l = len(v); C.g = p; C.f = l > .12 ? mul(v, 1 / l) : C.fw; C.l = [C.f[2], 0, -C.f[0]]; return C };
    C.A = (x, y, z) => [C.g[0] + C.l[0] * x + C.f[0] * z, C.g[1] + y, C.g[2] + C.l[2] * x + C.f[2] * z];
    C.dir = (x, y, z) => norm([C.l[0] * x + C.f[0] * z, y, C.l[2] * x + C.f[2] * z]);
    if (a && !u) C.g = a.p ? mul(a.p, 1 / k) : a.y != null ? add(e.pos, add(mul(C.fw, .5), [0, a.y, 0])) : null;
    C.at(C.g || madd(add(e.pos, [0, 1, 0]), C.fw, .5));
    S = DOK[K](C); if (S) this.doBody(C, S, D, e, dt, yaw);
  }
  D.S = S;
  const bw = S && S.st != 'sit' && !S.arms && !lie ? 1 : 0, mv = hypot(e.vel[0], e.vel[2]) > .5, quick = a || g;
  /* a quick thing says itself when they are down and when up again; everything else goes by weight */
  if (S && S.bw != null) { if (D.fresh) D.wo = D.w - S.bw; D.wo = (D.wo || 0) * exp(-9 * dt); D.w = damp(D.w, lie ? 0 : clamp(S.bw + D.wo), 70, dt); this.SP.dow = [D.w, 0] } else D.w = clamp(this.spr('dow', bw, bw ? quick ? 20 : 9.5 : mv ? 13 : quick || prev && /take|drop|swap/.test(prev) ? 11 : 8, dt));
  D.act = K; D.lay = damp(D.lay, S && S.lay && tool_(h) ? 1 : 0, S ? 13 : 9, dt); if (D.lay < .004) D.lay = 0;
  D.lkw = clamp(this.spr('dolk', S && S.look !== 0 && !lie ? 1 : 0, S ? 10 : 7, dt));
  /* both hands: where they go, open or closed on what */
  for (let i = 0; i < 2; i++) this.doHand(e, D, i, S && S.h && S.h[i], dt, h[i], S);
  return D;
};
/* through their own eyes: when they set to work the view goes to it, as far as it takes to see their hands, and comes back after; the mouse or the
   stick turns it as ever (85 camFor) */
function doGlance(e, dt) {
  const D = e.rig && e.rig.DO; if (!D) return null; const G_ = D.gl || (D.gl = [0, 0]), S = D.S, on = fpNow(e) && e === G.me && D.on && S && S.look && S.look.length && e.use && !S.arms && !S.own && CAMV.eo;
  const v = on ? sub(mul(S.look, D.sc), add(e.pos, CAMV.eo)) : null, y = on ? clamp(wrapA(atan2(v[0], v[2]) - IN.yaw), -.6, .6) * .8 : 0, p = on ? clamp(atan2(v[1], max(.08, hypot(v[0], v[2]))) + .06 - IN.pitch, -1.3, .35) * (IN.pitch > -.1 ? .92 : 1) : 0;
  G_[0] = damp(G_[0], y, on ? 4 : 5, dt); G_[1] = damp(G_[1], p, on ? 4 : 5, dt); if (!on && abs(G_[0]) + abs(G_[1]) < 1e-3) G_[0] = G_[1] = 0; return G_[0] || G_[1] ? G_ : null;
}
const tool_ = h => (h || []).some(q => q && q.r == 'tool');
/* who is tying this person's wound now (their arm is held out for it, their eyes are on it) */
Rig.prototype.doPatient = function (e) {
  if (!(e.wound && (e.wound[0] > 0 || e.wound[1] > 0 || e.wound[2] > 0 || e.wound[3] > 0)) || typeof G == 'undefined' || !G.ents || hypot(e.vel[0], e.vel[2]) > .4) return null;
  for (const h of G.ents) if (!h.mon && h.use && h.use.k == 'treat' && h.use.h === e.id) return h; return null;
};
/* the body for it: the least bent, nearest pose in which the hands reach the middle of the work (S.foc) */
Rig.prototype.doBody = function (C, S, D, e, dt, yaw) {
  const F = S.foc || C.g, y = F[1] - e.pos[1], v = [F[0] - e.pos[0], F[2] - e.pos[2]], d = hypot(v[0], v[1]), kz = D.kz;
  /* high work is done standing, low work on one knee; something quick on the ground with bent legs (S.st says which, else by its height) */
  D.vq = S.quick ? 1 : 0;   // (own eyes: how far they go along, 85 camFor)
  D.kz = S.st == 'kneel' ? 1 : S.st == 'stand' || S.st == 'stoop' ? 0 : y < (D.fresh || kz == null ? .8 : kz ? .92 : .74) ? 1 : 0;
  const kn = D.kz, k2 = S.k2 ? 1 : 0, st = S.st == 'stoop', deep = st ? smooth(.75, .1, y) : 0, an = d > .15 ? clamp(wrapA(atan2(v[0], v[1]) - yaw), -1.1, 1.1) : 0, R = S.reach || .53, p0 = kn ? .30 : st ? .45 + .3 * deep : .10, mx = S.sf ?? (st ? .20 + .16 * deep : max(kn ? .36 : .30, min(kn ? .80 : .6, d - (kn ? .60 - .10 * smooth(.3, .1, y) : .85))));   // (what is far off is stepped or knelt up to)
  let ho = kn ? lerp(.36, .485, smooth(k2 ? .3 : .05, k2 ? .8 : .35, y)) : st ? lerp(.40, .93, smooth(0, 1, y)) : .95, best = 1e9, pi = p0, sf = 0;
  if (S.ho != null) ho = S.ho;
  const Z = D.sk, key = [y, d, ho, R, p0, mx, deep, S.back === 0 ? 1 : 0]; if (Z && key.every((v, i) => abs(v - Z[0][i]) < .002)) [pi, sf] = Z[1];   // (the same work in the same place: as just found)
  else for (let a = 0; a <= 1.2 + .3 * deep; a += .075) for (let q = kn && S.back !== 0 ? -.14 : -.04; q <= mx + .001; q += max(.05, mx / 9)) {
    const fx = q + .455 * sin(a * .82), fy = ho + .455 * cos(a * .82), l = hypot(d - fx, y - fy), c = 60 * max(0, l - R) ** 2 + 30 * max(0, .43 - l) ** 2 + .16 * (a - p0) ** 2 + .5 * q * q;
    if (c < best) { best = c; pi = a; sf = q }
  }
  if (best < 1e9) D.sk = [key, [pi, sf]];
  const T = {kn, k2, ho, pi: pi + (S.pi || 0), sf, an}, f0 = D.w < .02 && !(this.first && 0), w = S.quick ? 19 : S.w || 8;
  for (const q in T) { if (f0) (this.SP || (this.SP = {}))['do' + q] = [T[q], 0]; D[q] = this.spr('do' + q, T[q], q == 'kn' && f0 ? 60 : w, dt) }
  if (f0) D.ks = C.free[1] ? C.m : C.m;   // the knee on the side of the hand that works goes down
  const L = S.look && S.look.length ? S.look : F, H = this.P.hea || add(e.pos, [0, 1.5, 0]), r = [L[0] - H[0], L[1] - H[1] - .1, L[2] - H[2]], z = hypot(r[0], r[2]);
  const lp = clamp(atan2(-r[1], max(.12, z)) * .92, -.5, 1.15), ly = z > .1 ? wrapA(atan2(r[0], r[2]) - yaw) : an;
  if (D.lkw < .02 || D.lp == null) { D.lp = lp; D.ly = ly } D.lp = damp(D.lp, lp, 7, dt); D.ly = D.ly + wrapA(ly - D.ly) * (1 - exp(-7 * dt));
};
/* a hand: s = {p: where (the middle of what is in the fist, or the palm), n: the way a held shaft runs, r: how thick, f: how far closed,
   d: where an open hand points, pm: what way its palm faces, el: where the elbow points, tip: p is where the end of what it already holds goes, w: how much, keep} */
Rig.prototype.doHand = function (e, D, i, s, dt, H, S) {
  const Q = D.H[i], P = this.P, sh = P['sh' + (i ? 'R' : 'L')]; if (s && (!okL(e, i) || !s.p || !isFinite(s.p[0] + s.p[1] + s.p[2]))) s = null;
  const w1 = s ? s.w ?? 1 : 0; /* (what follows straight on something else takes over from where the hand is) */ if (D.fresh) Q.wo = clamp(Q.w - w1, -1, 1); Q.wo = (Q.wo || 0) * exp(-9 * dt); Q.w = s && s.w != null ? damp(Q.w, clamp(w1 + Q.wo), 60, dt) : clamp(this.spr('doh' + i, w1, s ? s.tip ? 9 : 13 : 10, dt)); if (s && s.w != null && this.SP && this.SP['doh' + i]) this.SP['doh' + i] = [Q.w, 0];
  if (s) {
    if (Q.p && !!s.tip != !!Q.tip) Q.p = madd(Q.p, Q.n || s.n, (s.tip ? 1 : -1) * DO_TIP / D.sc), Q.t = [...Q.p], this.doO && (this.doO[i] = null);   // (the same place, said of the torch's head instead of the fist, or back)
    if (!s.tip && s.p[1] < e.pos[1] + .3) { const y = D.gy(s.p[0], s.p[2]) + .03; if (s.p[1] < y) s.p = [s.p[0], y, s.p[2]] }   // (never into the ground)
    if (!Q.p || Q.w < .03) { Q.p = [...s.p]; Q.t = [...s.p]; Q.v = [0, 0, 0] }
    else { /* it goes there with weight: a spring, stepped so that it is steady at any frame rate */
      const W = s.q || (S.quick ? 44 : 30), z = s.q ? 0 : exp(-W * dt), G1 = 1 + 2 * W * dt + W * W * dt * dt; for (let j = 0; j < 3; j++) { Q.t[j] = s.p[j] + (Q.t[j] - s.p[j]) * z; Q.v[j] = (Q.v[j] + W * W * (Q.t[j] - Q.p[j]) * dt) / G1; Q.p[j] += Q.v[j] * dt } }
    const mixd = (a, b) => { if (!b) return null; b = norm(b); if (!a) return b; const q = mix3(b, a, exp(-15 * dt)); return len(q) > .1 ? norm(q) : b };
    Q.pm = mixd(Q.w > .05 && Q.pm, s.pm); Q.n = mixd(Q.w > .05 && Q.n, s.n); Q.d = mixd(Q.w > .05 && Q.d, s.d); Q.el = mixd(Q.w > .05 && Q.el, s.el); Q.r = s.r || 0; Q.G = s.r ? {r: s.r} : null; Q.f = s.f; Q.tip = s.tip ? DO_TIP / D.sc : 0; Q.keep = s.keep; Q.on = 1;
    if (sh) Q.o = sub(Q.p, sh);
  } else { Q.on = 0; if (Q.o && sh) { Q.o = mul(Q.o, exp(-3 * (1 - Q.w) * dt)); Q.p = add(sh, Q.o) } if (Q.w < .01) { Q.p = null; Q.n = Q.d = Q.pm = Q.el = Q.G = null } }
  if (Q.f != null && Q.w > .15 && s) this.fcSet(i, Q.f, .08);
};
/* what this hand is closed on for the work, instead of what it holds (15g gripOf) */
const doGrip = (e, i) => { const D = e.rig && e.rig.DO || e.DO; const Q = D && D.H[i]; return Q && Q.w > .3 && !Q.keep && (Q.G || Q.f != null) ? Q.G || {none: 1} : null };
/* (11-rig, arms) the hand's target with the work mixed in: [t, pole, grip, open hand's way] */
Rig.prototype.doArm = function (i, sh, t, pole, grip, lf) {
  const D = this.DO, Q = D && D.H[i]; if (!Q || Q.w < .004 || !Q.p) return null;
  const s = i ? 'R' : 'L', P = this.P, sg = i ? -1 : 1, w = Q.w; let g = Q.p;
  /* the palm on it, not the wrist: from where the hand was turned a frame ago */
  if (P['ha' + s] && P['wr' + s]) { let o = sub(P['ha' + s], P['wr' + s]); if (Q.tip && P['gr' + s]) o = madd(o, P['gr' + s], Q.tip); this.doO = this.doO || [null, null]; o = this.doO[i] = this.doO[i] && w > .05 ? mix3(this.doO[i], o, .5) : o; g = sub(g, o) }
  const by = sin(PI * w) * (Q.on ? .07 : .04); let T = add(mix3(t, g, w), mul(lf, sg * by));
  /* the arm does not shoot out straight for what the body has yet to get down to: it reaches with a bent elbow and the body brings it there */
  if (!(D.S && (D.S.arms || D.S.st == 'sit') || this.sit > .02 || this.down > .02)) { const L = this.l[0] + this.l[1], m = L * lerp(.70, 1, smooth(.45, .95, D.w)), k = L * .16, o = sub(T, sh), d = len(o); if (m < L * .995 && d > m) T = mix3(T, add(sh, mul(o, (m + k * (1 - exp(-(d - m) / k))) / d)), smooth(0, .35, w)) }
  return {t: T, pole: mix3(norm(pole), Q.el || add(mul(lf, sg * .75), [0, -.75, 0]), w), n: Q.n, d: Q.d, pm: Q.pm, w, keep: Q.keep, tip: Q.tip};
};
/* (11-rig, legs) one knee on the ground, the other foot flat before them; or a step toward the work */
Rig.prototype.doLeg = function (i, D, hip, an, ba, up, pole, yaw, gy) {
  const a = yaw + D.an * .8, f = [sin(a), 0, cos(a)], l = [cos(a), 0, -sin(a)], sg = i ? -1 : 1, w = D.w, kw = w * clamp(D.kn), sw = w * (1 - clamp(D.kn)) * smooth(.12, .30, D.sf);
  if (kw > .005) {
    let A, B, U, Pl;
    /* the thigh from the hip to a knee on the ground, as far ahead as it reaches from that height, the shin back from there */
    const k0 = (D.kx || (D.kx = [null, null]))[i], k1 = D.kz ? sqrt(max(.0, .43 ** 2 - max(0, D.y0 + D.ho - gy(hip[0], hip[2]) - .055) ** 2)) : k0 || 0 /* (from how low they kneel, not from where the hip is while getting up) */, kx = D.kx[i] = w < .3 || k0 == null ? k1 : k0 + clamp(k1 - k0, -2.6 * (this.rdt || 0), 2.6 * (this.rdt || 0)) /* (it slides there: nearly upright on it, a hair of height is a hand of way) */, kneel = () => {
      A = add(hip, add(mul(f, kx - .43), mul(l, sg * (.03 + .05 * D.k2)))); const gh = D.y0; A[1] = clamp(gy(A[0], A[2]), gh - .3, gh + .22) + .155; B = add(A, mul(f, -.05)); B[1] = clamp(gy(B[0], B[2]), gh - .3, gh + .22) + .028; U = norm(add(f, [0, .15, 0]));
      const K = add(hip, add(mul(f, kx), mul(l, sg * .07 * D.k2))); K[1] = clamp(gy(K[0], K[2]), gh - .2, gh + .2) + .055; Pl = sub(K, mix3(hip, A, .5));
    };
    if (i == D.ks || D.k2 > .99) kneel(); else { /* (not up on what they kneel in front of: then it stays nearer) */ let r = .33 + .12 * D.sf; const at = r => add(hip, add(mul(f, r), mul(l, sg * .06))); for (; r > .06; r -= .11) { A = at(r); if (max(gy(A[0], A[2]), gy(A[0] + f[0] * .14, A[2] + f[2] * .14)) < D.y0 + .24) break } D.fr = D.fr == null || w < .03 ? r : damp(D.fr, r, 9, this.rdt || 0); A = at(D.fr); let g0 = gy(A[0], A[2]), g1 = gy(A[0] + f[0] * .14, A[2] + f[2] * .14); { /* (over an edge: up or down over a moment) */ const q = D.fg = D.fg && w >= .03 ? [damp(D.fg[0], g0 - D.y0, 9, this.rdt || 0), damp(D.fg[1], g1 - D.y0, 9, this.rdt || 0)] : [g0 - D.y0, g1 - D.y0]; g0 = D.y0 + q[0]; g1 = D.y0 + q[1] } A[1] = g0 + .091; B = add(A, mul(f, .14)); B[1] = g1 + .03; U = [0, 1, 0]; Pl = norm(add(mul(f, .7), add(mul(l, sg * .18), [0, .8, 0]))); if (D.k2 > .01) { const q = [A, B, U, Pl]; kneel(); [A, B, U, Pl] = q.map((v, j) => mix3(v, [A, B, U, norm(Pl)][j], D.k2)) } }
    const q = smooth(0, 1, kw), arc = .07 * sin(PI * q) * (i == D.ks ? .5 : 1); an = add(mix3(an, A, q), [0, arc, 0]); ba = add(mix3(ba, B, q), [0, arc, 0]); up = norm(mix3(up, U, q)); pole = norm(mix3(pole, norm(Pl), q));
  }
  const st_ = i == D.ks ? max(0, D.sf - .3) : D.sf * 1.25; if (sw > .005 && st_ > 0) { const s = mul(f, st_ * sw), g0 = gy(an[0], an[2]), g1 = gy(an[0] + s[0], an[2] + s[2]), A = [s[0], g1 - g0 + .05 * sin(PI * sw), s[2]]; an = add(an, A); ba = add(ba, A) }
  return {an, ba, up, pole};
};

/* ---------- the kinds ---------- */
/* a spec for both hands, by which hand works (m) and which helps (o); a hand that holds the light keeps it unless given keep */
/* no nearer to its own shoulder than a folded arm lets a hand come */
const doRoom = (C, h, R = .35) => { for (let i = 0; i < 2; i++) { const sh = C.P[i ? 'shR' : 'shL']; if (!h[i] || !h[i].p || !sh) continue; const v = sub(h[i].p, sh), d = len(v); if (d < R && d > .01) h[i].p = add(sh, mul(v, R / d)) } return h };
const doTwo = (C, m, o) => { const h = [null, null]; if (m && (C.free[C.m] || m.keep)) h[C.m] = m; if (o && (C.free[C.o] || o.keep)) h[C.o] = o; return doLight(C, doRoom(C, h)) };
/* the light stays up beside the work and shines on it */
function doLight(C, h) {
  const i = C.light; if (i < 0 || h[i]) return h; const s = i ? 'R' : 'L', sh = C.P['sh' + s], sg = i ? -1 : 1, H = C.e.hold[i]; if (!sh || C.lie) return h;
  if (H.k == 'flash') h[i] = {p: add(sh, add(mul(C.l, sg * .16), add(mul(C.f, .20), [0, .02, 0]))), n: sub(C.g, add(sh, [0, .02, 0])), keep: 1};
  else h[i] = {p: add(sh, add(mul(C.l, sg * .24), add(mul(C.f, .20), [0, .05, 0]))), n: add(mul(C.l, sg * .35), add(mul(C.f, .12), [0, 1, 0])), keep: 1};
  return h;
}
const sgOf = i => i ? -1 : 1, doSeg = (x, a, b) => clamp((x - a) / (b - a)), doBell = (a, b, x) => { const q = doSeg(x, a, b); return sin(PI * q) ** 2 };

/* the heat decoy: the canister stood on the ground, its legs swung out and trodden in one after another, the column drawn up by its cap in five
   pulls, the cap turned to set it going (the same steps as decoyProps draws: 39i decoyShape) */
DOK.setup = C => {
  const {D, k, u, m, o, c, P} = C; let it = D.it;
  if (!it) { let bd = 1.2; for (const q of G.items) if (q.k == 'decoy' && !q.up) { const d = hypot(q.p[0] / k - C.g[0], q.p[2] / k - C.g[2]); if (d < bd) { bd = d; it = q } } D.it = it }
  const b = it ? mul(it.p, 1 / k) : [C.g[0], C.gy(C.g[0], C.g[2]), C.g[2]]; C.at(b); if (it) { it.su = u; it.sut = T0 }
  const Z = decoyShape(u), A = C.A, sm = sgOf(m), so = sgOf(o), q = 1 / k, y = v => v * q; let M, O, foc, sf;
  if (u < .21) {
    /* the hand goes to each foot, swings it out and presses it into the ground; the other keeps the canister upright */
    const i = min(2, floor(max(0, u - .03) / .06)), v = doSeg(u, .03 + i * .06, .09 + i * .06), a = (it && it.yaw || 0) + i * TAU / 3 + .5, L = decoyFoot(Z.legs[i], a), end = add(b, mul(L, q));
    const near = add(mix3(add(b, [0, y(.235), 0]), end, .62), [0, .02, 0]), press = doBell(.7, 1, v) * .02, hd = dot(L, C.l) > 0 ? 0 : 1;   // (held by its middle, with the hand of that side)
    M = {p: add(near, [0, .05 * (1 - smooth(0, .18, v)) - press, 0]), d: add(C.f, [0, -1.3, 0]), pm: add(mul(C.f, .6), mul(C.l, -sm * .4)), f: v < .1 ? .1 : .62};
    O = {p: A(so * .035, y(.255), -.02), d: C.dir(-so * .3, -.8, .5), pm: C.dir(-so, 0, .3), f: .55}; foc = A(0, .16, -.04); if (hd != m && C.free[hd]) { const q_ = M; M = {...O, p: A(sm * .035, y(.255), -.02), d: C.dir(-sm * .3, -.8, .5), pm: C.dir(-sm, 0, .3)}; O = {...q_, pm: add(mul(C.f, .6), mul(C.l, -so * .4))} }
  } else if (u < .27) {
    /* both hands on top: pushed down, so that the feet bite */
    const v = doBell(.21, .26, u); M = {p: A(sm * .055, y(.30) - .015 * v, -.01), d: C.dir(-sm * .4, -.2, .7), pm: [0, -1, 0], f: .3}; O = {p: A(so * .055, y(.30) - .015 * v, -.01), d: C.dir(-so * .4, -.2, .7), pm: [0, -1, 0], f: .3}; foc = A(0, .25 - .08 * v, -.02);
  } else {
    const top = y(Z.top + .03), hv = Z.heave, r = y(.125); foc = A(0, top - .05 * hv, -.03);
    /* (somebody short holds the last of it as high up as they reach) */ const hi = (P.shL ? min(P.shL[1], P.shR[1]) : C.y + 1.3) - C.g[1] + .40, low = max(0, top - .012 - hi);
    const rim = s => ({p: A(s * r, top - .012 - low, -.045 - .02 * smooth(0, .05, low)), d: C.dir(-s * .25, .10 + .3 * hv, .9), pm: C.dir(-s, .25, .1), f: .42});
    M = rim(sm); O = rim(so);
    if (u > .935 && low < .04) { /* the cap's handle turned a quarter round: it is on */ const v = smooth(.94, .985, u), a = lerp(-.7, .8, v) * sm; M = {p: A(sin(a) * .035, top + y(.085), -cos(a) * .035), n: C.dir(cos(a), 0, sin(a)), r: .012, f: .9}; }
  }
  return {h: doTwo(C, M, O), foc, look: u < .27 ? A(0, .1, 0) : A(0, y(Z.top), 0), lay: 1, w: 7, pi: u > .27 && u < .94 ? .10 * (1 - Z.heave) : 0};
};
/* a fire with the kit: the stick broken over the spot, the halves laid, flint on steel over the grass, and then blown on, low down, until it burns
   (54d: mfWork's sounds, MF_HIT and mfDraw go by the same shares) */
DOK.mkfire = C => {
  const {u, m, o, c, k} = C, b = add(C.g, [0, -.1 / k, 0]); C.at(b); const A = C.A, sm = sgOf(m), so = sgOf(o);
  if (C.use && C.use.b) return DOK.torchfire(C);
  let M, O, foc = A(0, .12, -.08), look = A(0, .06, 0), pi = 0;
  if (u < .20) { /* held in both fists before the knee, bent until it gives, and the hands fly apart */
    const q = smooth(.03, .165, u), br = u > .17 ? smooth(.17, .185, u) : 0, tr = q * (1 - br) * .004 * sin(c * 31), y = .33 - .05 * q - .06 * br, x = .15 + .045 * br;
    const R = s => ({p: A(s * x, y + tr, -.22), n: C.dir(s, -.55 * q * (1 - br) - .25 * br, .1), r: .015, f: .96}); M = R(sm); O = R(so); foc = A(0, .22, -.16); look = A(0, .3, -.2);
  } else if (u < .435) { /* one half laid, then the other, then both hands set the pieces up against each other; the tin's steel and flint taken up */
    const p1 = smooth(.20, .245, u), p2 = smooth(.255, .305, u), re = smooth(.375, .405, u);
    const lay = (s, q) => mix3(A(s * .195, .22, -.22), A(s * .09, .10, -.06), q), st = i => { const v = doSeg(u, .305, .375), w = sin(v * TAU * 1.5 + i * 2.4); return A(sgOf(i) * (.085 + .02 * w), .12 + .05 * abs(w), -.05 + .03 * w) };
    const N = s => C.dir(s * .35, -.8, .5);
    O = {p: u < .305 ? lay(so, p1) : st(o), n: N(-so), r: .015, f: u < .245 ? .96 : u < .26 ? .3 : .6};
    M = {p: u < .305 ? lay(sm, p2) : u < .375 ? st(m) : mix3(st(m), A(sm * .34, .06, -.02), re), n: N(-sm), r: .015, f: u < .30 ? .96 : .5};
    if (u > .375) M = {...M, f: u < .4 ? .1 : .9};
  } else if (u < .855) { /* the steel held close over the grass, the flint struck down across it */
    let hit = 1, up = 0; for (const q of MF_HIT) { const z = (u - q) * C.len; if (z > -.21 && z < .30) { up = z < 0 ? smooth(-.21, -.085, z) * smooth(.012, -.085, z) : smooth(.06, .28, z) * .25; hit = z } }
    const jog = hit > 0 && hit < .1 ? sin(hit * 60) * .006 : 0;
    O = {p: A(so * .045, .135 + jog, -.075), n: C.dir(-so * .8, -.15, .55), r: .012, f: .93};
    M = {q: u < .456 ? 0 : 60, p: A(sm * (.055 + .02 * up) - so * 0, .15 + .13 * up - (hit > 0 && hit < .06 ? .035 : 0), -.10 - .03 * up), n: C.dir(-sm * .5, -.55, .6), r: .014, f: .95}; foc = A(0, .13, -.09);
  } else { /* down with the face to it: hands cupped round, blowing */
    const v = doBell(.87, .925, u) + doBell(.93, .99, u); O = {p: A(so * .135, .075, -.06), d: C.dir(-so * .35, .15, .8), pm: C.dir(-so, .1, .1), f: .22}; M = {p: A(sm * .135, .075, -.06), d: C.dir(-sm * .35, .15, .8), pm: C.dir(-sm, .1, .1), f: .22}; foc = A(0, .04, -.16); pi = .24 + .03 * v; look = A(0, .05, .02);
  }
  C.D.blow = u > .865 && u < .995 ? 1 : 0;
  return {h: doTwo(C, M, O), foc, look, st: 'kneel', k2: 1, w: u > .84 ? 11 : 8, pi};
};
/* with a burning torch: wood laid with one hand, the flame held under it with the other */
DOK.torchfire = C => {
  const {u, c} = C, A = C.A, li = C.light, i = li < 0 ? C.m : 1 - li, s = sgOf(i), h = [null, null];
  const v = doSeg(u, .03, .42) * 4, q = v - floor(v), on = u < .42, dn = on ? smooth(0, .45, q) * smooth(1, .6, q) : 0;
  if (okL(C.e, i)) h[i] = on ? {p: mix3(A(s * .16, .30, -.26), A(s * .05, .13, -.08), dn), n: C.dir(-s * .4, -.7, .5), r: .015, f: q < .5 ? .95 : .4} : {p: A(s * .20, .20, -.24), d: C.dir(-s * .5, .5, .6), pm: C.dir(-s * .3, .1, .9), f: .15};
  if (li >= 0) { const z = smooth(.38, .52, u), sl = sgOf(li); h[li] = z < .02 ? doLight(C, [null, null])[li] : {p: A(sl * lerp(.24, .06, z) + .012 * sin(c * 2.3), lerp(.42, .10, z), lerp(-.10, -.02, z)), n: C.dir(-sl * .55, lerp(.2, -.42, z), .75), tip: 1, keep: 1} }
  return {h, foc: A(0, .15, -.15), look: A(0, .08, 0), st: 'kneel', k2: 1};
};
/* a branch laid on a fire: from the side, the face turned a little from the heat, the hand quickly back */
DOK.feed = C => {
  const {u, m, o} = C, A = C.A, s = sgOf(m), y = -.12, q = smooth(.05, .72, u), kn = C.P[o ? 'knR' : 'knL'];   // (the other hand on the knee)
  return {h: doTwo(C, {p: mix3(A(s * .16, .32 + y, -.44), A(s * .07, .15 + y, -.30), q), n: C.dir(-s * .35, -.28 - .3 * q, .9), keep: 1}, kn ? {p: add(kn, [0, .09, 0]), d: C.dir(0, -.5, .8), pm: [0, -1, 0], f: .35} : null), foc: A(0, .22 + y, -.42), look: A(0, 0, 0), st: 'stoop', quick: 0, w: 8.4};
};
/* a torch's head brought to a flame, or its flame to what shall burn: turned there until it has caught */
const doFlame = (C, y, z) => {
  const {u, c} = C, li = C.light; if (li < 0) return null; const s = sgOf(li), q = smooth(0, .30, u), rl = sin(c * 2.6) * .018 * q, h = [null, null];
  h[li] = {p: C.A(s * .02 + rl, y + lerp(.18, 0, q), z + .5 * rl), n: C.dir(-s * .35 + rl * 3, -.40, .85), tip: 1, keep: 1};
  const i = 1 - li; if (C.free[i]) h[i] = {p: C.A(sgOf(i) * .22, y + .30, -.52), d: C.dir(-sgOf(i) * .5, .8, .1), pm: C.dir(-sgOf(i) * .2, -.1, 1), f: .15};
  return {h, foc: C.A(0, y + .22, -.42), look: C.A(0, y, 0), quick: 0, w: 9};
};
DOK.relight = C => doFlame(C, .06, -.05);
DOK.kindle = C => doFlame(C, -.02, -.10);
DOK.lightit = C => { let it = C.D.it; if (!it) { let b = .6; for (const q of G.items) if (q.k == 'torch' && !q.lit) { const d = dist(mul(q.p, 1 / C.k), C.g); if (d < b) { b = d; it = q } } C.D.it = it } if (it) C.at(mul(madd(it.p, itAxis(it), .44), 1 / C.k)); return doFlame(C, .03, -.02) };

/* ---------- wounds ---------- */
/* a limb with a wound: its middle there, its line, how thick, and what of it faces the one who ties it. In the rig's own scale. h: the hurt one */
function doLimb(h, i, k, from) {
  const P = h.rig && h.rig.w; if (!P || !P.hiL) return null; const s = i == 1 || i == 3 ? 'R' : 'L', a = mul(P[(i < 2 ? 'sh' : 'hi') + s], 1 / k), b = mul(P[(i < 2 ? 'el' : 'kn') + s], 1 / k), kk = (h.rig.k || 1) / k;
  const ax = norm(sub(b, a)), c = mix3(a, b, i < 2 ? h.own ? .52 : .4 : h.own ? .72 : .5), v = sub(from, c); let x = madd(v, ax, -dot(v, ax)); x = len(x) > .02 ? norm(x) : [0, 1, 0];
  const big = h.ap ? [0, 0, .008, .012, .012, .018][h.ap.ol] || 0 : 0, fat = h.fat || 0;
  return {c, ax, x, z: cross(ax, x), r: ((i < 2 ? .052 + .006 * fat : .082 + .012 * fat) + big) * kk};
}
/* round the limb: q radians from its front, out from it by o */
const doRing = (L, q, o = 0) => { const r = L.r + o; return add(L.c, add(mul(L.x, cos(q) * r), mul(L.z, sin(q) * r))) };
/* the hands of whoever ties it. sd: +1 where the ring's left is their left. Band laid on, passed round behind, drawn tight; then the rod twisted
   (a tourniquet), or a roll of bandage carried round and round, or a belt pulled through and knotted. D.tie tells doProps how far each is */
function doTieHands(C, L, kind) {
  const {u, c, m, o, D} = C, sd = dot(L.z, C.l) >= 0 ? 1 : -1, sm = sgOf(m) * sd, so = sgOf(o) * sd, T = D.tie = {L, kind, arc: 0, tw: 0, turn: 0, lo: 1}; let M, O;
  /* an open hand lies round the limb: the palm to it, the fingers on round it */
  const lie = q => { const s = q < 0 ? -1 : 1, x = add(mul(L.x, cos(q)), mul(L.z, sin(q))), t = add(mul(L.x, -sin(q) * s), mul(L.z, cos(q) * s)); return {d: norm(madd(t, x, -.25)), pm: mul(x, -1)} };
  const on = doSeg(u, .06, .14), rd = smooth(.12, .32, u);
  if (u < .34) { /* on, and round behind it: the hands go down the two sides and meet at the back */
    const q = .25 + rd * 1.6, e_ = .035 * (1 - on); M = {p: doRing(L, sm * q, .012 + e_), ...lie(sm * q), f: .5}; O = {p: doRing(L, so * q, .012 + e_), ...lie(so * q), f: .5}; T.arc = lerp(.12, .95, rd) * on;
  } else if (kind == 'med') { /* the roll carried round and round, from hand to hand */
    const v = doSeg(u, .42, .88) * 3, z = v - floor(v), q = 2.6 * cos(z * TAU), fr = .5 + .5 * cos(z * TAU); T.arc = 1; T.turn = 1 + v; const e_ = u > .88 ? 0 : .02;
    if (u < .88) { M = {p: doRing(L, sm * (.35 + 1.65 * (1 - fr)), .015 + e_), ...lie(sm), f: .7}; O = {p: doRing(L, so * (.35 + 1.65 * fr), .015), ...lie(so), f: .45} } else { const p = doBell(.9, .99, u) * .012; M = {p: doRing(L, sm * .3, .012 - p), ...lie(sm * .3), f: .35}; O = {p: doRing(L, so * .9, .012), ...lie(so * .9), f: .5} } T.turn = min(4, T.turn);
  } else { /* drawn tight with both hands, a heave out to the sides; then the rod, or a knot */
    const pl = doBell(.38, .52, u), tw = kind == 'tq' ? smooth(.52, .90, u) * TAU * 1.5 : 0; T.arc = 1; T.tight = smooth(.36, .46, u); T.tw = tw; T.rod = kind == 'tq' && u > .46 ? smooth(.46, .5, u) : 0;
    if (u < .5) { M = {p: add(doRing(L, sm * 1.2, .03 + .09 * pl), mul(L.x, .03)), ...lie(sm * .4), f: .95}; O = {p: add(doRing(L, so * 1.2, .03 + .09 * pl), mul(L.x, .03)), ...lie(so * .4), f: .95} }
    else if (kind == 'tq') { const rr = .045, q = add(doRing(L, 0, .034), add(mul(L.z, sin(tw) * rr * .8), mul(L.ax, cos(tw) * rr))); const lock = smooth(.9, .97, u); M = {p: mix3(q, doRing(L, sm * .3, .02), lock), n: add(mul(L.x, .55), mul(L.z, sm * .8)), r: .0065, f: .92}; O = {p: doRing(L, so * 1.35, .008), ...lie(so * 1.35), f: .6} }
    else { const v = sin(doSeg(u, .5, .92) * TAU * 2), y = doBell(.86, .98, u); M = {p: add(doRing(L, sm * (.22 + .1 * v + .5 * y), .018 + .03 * y), mul(L.ax, .02 * v)), ...lie(0), f: .85}; O = {p: add(doRing(L, so * (.22 - .1 * v + .5 * y), .018 + .03 * y), mul(L.ax, -.02 * v)), ...lie(0), f: .85} }
  }
  /* from the back of it round to the front again, along the limb and not through it */
  if (u >= .34 && u < .46) { const z = smooth(.34, .46, u), via = s => { const q = lerp(1.85, 1.1, z), e_ = .012 + .03 * sin(PI * z); return {p: doRing(L, s * q, e_), ...lie(s * q), f: .6} }, mx_ = (a, b) => ({...b, p: mix3(a.p, b.p, z), pm: b.pm ? mix3(a.pm, b.pm, z) : a.pm, d: b.d ? mix3(a.d, b.d, z) : a.d}); M = mx_(via(sm), M); O = mx_(via(so), O) }
  return [M, O];
}
/* with what, for the whole of it: no belt left on either of them, then it is a strip off a sleeve (40-sim doUse) */
const doWith = (C, h) => { const D = C.D; if (D.fresh || !D.tk) { D.tk = doTie(C.use); if (D.tk == 'own' && !h.belt && !C.e.belt) D.tk = 'slv' } return D.tk };
/* the tourniquet in the hand is the one that goes on: it is not laid down first */
const doHeldTq = C => { const t = inHand(C.e); return !!t && t.k == 'tq' };
DOK.treat = C => {
  const h = G.ents.find(x => x.id === C.use.h), L = h && doLimb(h, C.use.limb || 0, C.k, (C.P.che || add(C.e.pos, [0, 1.3, 0]))); if (!L) return null; C.at(L.c); C.D.who = h;
  const [M, O] = doTieHands(C, L, doWith(C, h));
  return {h: doTwo(C, M, O), foc: madd(L.c, C.f, -.08), look: L.c, lay: doHeldTq(C) ? 0 : 1, reach: .46, sf: clamp(hypot(L.c[0] - C.e.pos[0], L.c[2] - C.e.pos[2]) - .33, .10, .75), pi: -.10 * doBell(.34, .5, C.u)};
};
/* one's own: sitting on the ground with the leg before them; an arm with the other hand and the teeth */
DOK.self = C => {
  const {e, P, R, k, u, m} = C, i = C.use.limb ?? 2; if (!P.hiL) return null; const S = i == 1 || i == 3 ? 'R' : 'L';
  const L = doLimb({own: 1, rig: {w: Object.fromEntries(['shL', 'shR', 'elL', 'elR', 'hiL', 'hiR', 'knL', 'knR'].map(q => [q, mul(P[q], k)])), k}, ap: e.ap, fat: e.fat}, i, k, add(P.hea, [0, .05, 0])); C.at(L.c); C.f = C.fw; C.l = C.lf; C.D.who = e;
  if (i >= 2) { const [M, O] = doTieHands(C, L, doWith(C, e)), h = doTwo(C, M, O); return {h, st: 'sit', foc: L.c, look: L.c, lay: doHeldTq(C) ? 0 : 1} }
  const j = 1 - i, kind = doWith(C, e), T = C.D.tie = {L, kind, arc: smooth(.06, .3, u), turn: kind == 'med' ? 1 + 3 * doSeg(u, .34, .88) : 0, tw: 0, tight: smooth(.36, .5, u), rod: kind == 'tq' ? smooth(.5, .54, u) : 0}, h = [null, null];
  /* the hurt arm rests on the thigh, still */ { const s = i ? 'R' : 'L'; if (!(e.hold || [])[i]) h[i] = {p: add(add(mix3(P['hi' + s], P['kn' + s], .55), [0, .12, 0]), mul(C.lf, -sgOf(i) * .13)), el: norm(add(mul(C.fw, .7), add(mul(C.lf, sgOf(i) * .25), [0, -.65, 0]))), d: C.dir(-sgOf(i) * .35, -.1, .9), pm: [0, -1, 0], f: .4} }
  const mouth = add(P.hea, m3v(P.Rh, [0, .045, .135])), sg = sgOf(j), q = u < .34 ? lerp(-1, 1.1, doSeg(u, .05, .3)) : u < .52 ? 0 : sin(doSeg(u, .52, .92) * TAU * (kind == 'med' ? 3 : 2)) * .9, th = doBell(.33, .54, u);
  if (kind == 'tq' && u > .55) { const tw = T.tw = smooth(.55, .92, u) * TAU * 1.5; h[j] = {p: add(doRing(L, 0, .034), add(mul(L.z, sin(tw) * .036), mul(L.ax, cos(tw) * .045))), n: add(mul(L.x, .55), mul(L.z, .6 * sg)), r: .0065, f: .92} }
  else h[j] = {p: mix3(doRing(L, q, .014), madd(mouth, m3v(P.Rh, [0, 0, 1]), .05), th), ...(th > .4 ? {d: m3v(P.Rh, [-sg * .8, .3, -.4])} : {d: norm(add(mul(L.z, q < 0 ? -1 : 1), mul(L.x, -.3))), pm: norm(sub(L.c, doRing(L, q, .2)))}), f: .8};
  return {h, st: 'sit', foc: L.c, look: L.c, lay: doHeldTq(C) ? 0 : 1};
};
/* being tied up by somebody: the arm held out to them; a hurt leg eased; the eyes on it */
DOK.patient = C => {
  const b = C.D.by, e = C.e, P = C.P, i = b.use ? b.use.limb || 0 : 0, h = [null, null]; if (!P.shL || !b.rig) return null; const v = sub(mul(b.pos, 1 / C.k), e.pos), d = norm([v[0], 0, v[2]]);
  if (i < 2 && !(e.hold || [])[i]) { const sh = P[i ? 'shR' : 'shL'], sg = sgOf(i); h[i] = {p: add(sh, add(add(mul(d, .30), mul(C.lf, sg * .16)), [0, -.36, 0])), d: add(d, [0, -.1, 0]), f: .4} }
  return {h, arms: 1, look: mul(woundP(e, i), 1 / C.k), foc: C.g};
};

/* ---------- people ---------- */
/* a hand under each arm of somebody who gets up, and up with them */
DOK.help = C => {
  const {m, o, u, c} = C, A = C.A, w = .16 / 1; const x = s => ({p: A(s * w, -.03 + .01 * sin(c * 2.2), -.02), d: C.dir(-s * .25, -.15, .9), pm: C.dir(-s, .35, 0), f: .35});
  return {h: doTwo(C, x(sgOf(m)), x(sgOf(o))), foc: A(0, 0, -.05), look: A(0, .15, 0), lay: 1, w: 7, st: C.g[1] - C.y < .75 ? 'kneel' : 'stand'};
};
/* a name read off a tag (52t): down on one knee, a hand to the neck, the tag held up before the eyes, the other hand on the knee */
DOK.tag = C => {
  const {e, u, P} = C, i = tagHand(e), j = 1 - i, h = [null, null], up = smooth(.40, .85, C.t); h[i] = {p: C.g, n: up > .5 ? null : null, ...(up < .5 ? {d: C.dir(0, -.8, .6), pm: C.dir(0, -.6, -.6)} : {d: C.dir(-sgOf(i) * .75, .55, .15), pm: C.dir(0, .15, -1)}), f: C.t < .35 ? .15 : .82, q: 16};
  const sj = P[j ? 'shR' : 'shL'], b = G.ents.find(x => x.id === C.use.b); if (b) { const p = mul(tagPos(b), 1 / C.k); C.at(p) } const kn = P[j ? 'knR' : 'knL'];
  if (kn && (C.free[j] || !(e.hold || [])[j])) { /* (bent far over it: further down, on the shin) */ const q = sj ? smooth(.42, .20, dist(kn, sj)) : 0; h[j] = {p: add(kn, add(add(mul(C.f, -.03 + .10 * q), mul(C.l, sgOf(j) * .10 * q)), [0, .085 - .32 * q, 0])), d: C.dir(-sgOf(j) * .2, -.35, .9), pm: [0, -1, 0], f: .35} }
  return {h: doLight(C, doRoom(C, h, .30)), foc: mix3(C.g, h[i].p, up), reach: lerp(.56, .44, up), /* (up with it, not bent over it) */ own: up > .3, w: 6, look: up > .5 ? h[i].p : C.g, st: C.lie ? null : 'kneel', lay: 0};
};
/* a hand held out for what somebody carries: come on, give it here */
DOK.ask = C => { const {P, u, m, c} = C, i = C.free[C.m] ? C.m : C.o, s = sgOf(i), sh = P[i ? 'shR' : 'shL'], h = [null, null], v = sin(doSeg(u, .35, 1) * TAU * 1.5) * .02; if (sh && C.free[i] && !(C.e.hold || [])[i]) h[i] = {p: add(sh, add(mul(C.fw, .44), add(mul(C.lf, -s * .06), [0, -.20 + v, 0]))), d: add(C.fw, [0, .12 + v * 6, 0]), pm: [0, 1, 0], f: .1 + max(0, v) * 6}; else if (sh && C.free[i]) h[i] = {p: add(sh, add(mul(C.fw, .34), [0, -.22, 0])), keep: 1}; return {h: h, arms: 1, look: add(C.e.pos, add(mul(C.fw, 1.1), [0, 1.45, 0]))} };
/* a wave to an AI teammate, or the way pointed out */
DOK.team = C => { const {P, u} = C, i = C.free[C.m] && !(C.e.hold || [])[C.m] ? C.m : C.o, s = sgOf(i), sh = P[i ? 'shR' : 'shL'], h = [null, null]; if (sh && C.free[i] && !(C.e.hold || [])[i]) { const v = sin(u * TAU * 1.6); h[i] = {p: add(sh, add(mul(C.fw, .27 - .05 * v), add(mul(C.lf, s * .12), [0, .20 + .06 * v, 0]))), d: add(mul(C.fw, .5 - .7 * v), [0, 1, 0]), pm: add(mul(C.fw, -1), [0, .3, 0]), f: .12 + .3 * max(0, v)} } return {h, arms: 1, look: add(C.e.pos, add(mul(C.fw, 1.1), [0, 1.45, 0]))} };

/* ---------- places ---------- */
/* a task of the night: gone through (search), mended with a tool that turns and pulls, or a set worked and spoken into */
DOK.mode = C => {
  const {c, u, m, o, D, t} = C, A = C.A, T = D.task || (D.task = doTask(mul(C.g, C.k), C.use && C.use.len) || {k: 'search'}); if (T.k == 'fire') return DOK.kindle(C); const sm = sgOf(m), so = sgOf(o), th = T.p && tkOf(T); if (th) C.at([C.g[0], th.y / C.k, C.g[2]]); /* (on top of the thing that stands there: 55h) */ let M, O, foc = A(0, .05, -.10), look = A(0, 0, .02), lay = 1;
  if (T.k == 'search') { /* one hand moves things aside while the other goes in after what is under them */
    const v = t * .85 + D.r0, z = floor(v), q = v - z, s = z & 1 ? 1 : -1, r = i => hsh(z, i, 77) - .5, H = (i, sg, f0) => { const w = (f0 + q) % 1, up = doBell(0, 1, w), n = r(i), n1 = hsh(z + 1, i, 77) - .5, x = lerp(n, n1, smooth(.1, .9, q)); return {p: A(sg * (.13 + .06 * up) + x * .12, .045 + .10 * up, -.05 + .10 * lerp(r(i + 2), hsh(z + 1, i + 2, 77) - .5, smooth(.1, .9, q))), d: C.dir(-sg * .25, -.45 + .35 * up, .85), pm: C.dir(-sg * (.3 + .3 * up), -1, 0), f: up > .5 ? .7 : .25} }; M = H(1, sm, 0); O = H(5, so, .5);
  } else if (T.k == 'can') { /* the helicopter's canister: one hand steadies it, the other pulls its bottom down by the handle, puts the pieces on that one after the other, and pushes it shut (55f pcBoxShow draws it as far out as D.op says) */
    const len = C.e.use && C.e.use.len || 2.1, n = clamp(Math.round((len - PC_IN[0]) / PC_IN[1]), 1, 4), s = u * len, v = clamp((s - .75) / PC_IN[1], 0, n), j = min(floor(v), n - 1), q = v - j, B = pcTin(), L = D.inB || (D.inB = []), k = C.k; if (D.fresh) { L.length = 0; D.op = 0; D.stn = 0 } if (B) C.at(mul(B.bot, 1 / k));
    const e0 = .75 + n * PC_IN[1], op = smooth(.34, .70, s) * (1 - smooth(e0 + .22, len - .05, s)), H = PCAN.tray / k, P = C.P, put = s > .75 && s < e0, y = -H * op, hd = A(0, y - .045, -.02), g0 = C.g[1] - C.y; D.op = op; if (!D.stn) D.stn = g0 > .8 ? 1 : 2;
    const bel = P.pel ? add(P.pel, add(mul(C.fw, .20), add(mul(C.lf, sm * .20), [0, .06, 0]))) : hd, c = pcSlot(j), sl = A(c[0] / k, y + c[1] / k + .05, -.07), w = smooth(.12, .48, q) * smooth(1, .80, q), sh = smooth(e0, e0 + .2, s);
    if (put && (q > .62 ? L.length <= j : L.length < j) || s >= e0 && L.length < n) { const a = P[sm > 0 ? 'haL' : 'haR']; L.push({t: T0, p: put && a || null}) } D.bxC = put && L.length <= j && q > .05 ? m + 1 : 0;
    /* (from the handle to the belt, to and fro, and to the handle again) */ const pz = put ? mix3(j || q > .12 ? bel : mix3(hd, bel, q / .12), sl, w) : s >= e0 ? mix3(bel, hd, sh) : hd; M = put ? {p: pz, d: C.dir(-sm * .25, -.1 - .4 * (1 - w), .9), pm: C.dir(-sm * .5, -.8, 0), f: .62, q: 30} : {p: pz, d: C.dir(-sm * .2, .15, .95), pm: [0, 1, 0], f: op > .02 && s < .75 || sh > .5 ? .8 : .45, q: 30};
    const yo = clamp(1.38 - g0, .10, .42); O = {p: A(so * (PCAN.r / k + .015), yo, -.05), d: C.dir(-so * .25, .25, .9), pm: C.dir(-so, 0, .15), f: .22};
    /* standing, or on a knee when it hangs low */ return {h: doTwo(C, M, O), foc: A(0, D.stn < 2 ? .12 : 0, -.10), look: A(0, y * .5, 0), lay: 1, w: 7, st: D.stn < 2 ? 'stand' : 'kneel'};
  } else if (T.k == 'fix' && /valve/.test(T.w || '')) { /* both hands on the wheel: round with it, back, round again. The wheel goes with them (55h) */
    const v = t * .62, z = floor(v), q = v - z, on = smooth(.08, .60, q), bk = smooth(.70, .97, q), a = -.55 + 1.1 * (on - bk), up = .035 * sin(PI * smooth(.62, 1, q)); if (th) T.wv = -1.1 * (z + on);
    const R = s => ({p: A(s * .13 * cos(a), .012 + up, s * .13 * sin(a)), n: C.dir(-sin(a), 0, cos(a)), r: .0115, f: up > .008 ? .45 : .94}); M = R(sm); O = R(so); foc = A(0, .03, -.06);
  } else if (T.k == 'fix' && /dig/.test(T.w || '')) { /* earth clawed away from the lid with one hand after the other, toward them and off to the side */
    const S = (s, f0) => { const w = (max(0, t - .5) * .58 + f0) % 1, dn = smooth(0, .22, w) * smooth(.80, .62, w), z = lerp(.10, -.12, smooth(.18, .66, w)) + .22 * smooth(.70, 1, w), x = .07 + .13 * smooth(.4, .7, w) * smooth(1, .8, w); return {p: A(s * x, .11 - .085 * dn, z), d: C.dir(-s * .2, -.75, .6), pm: C.dir(-s * .15, -.45, -.9), f: .42} }; M = S(sm, 0); O = S(so, .5); foc = A(0, .04, .02); look = A(0, 0, 0);
  } else if (T.k == 'fix' && /fuse|radio|telephone/.test(T.w || '')) { /* small parts pushed home one after another, the set held steady */
    const v = t * .9 + .3, z = floor(v), q = v - z, x = (z % 3 - 1) * .05, dn = smooth(.25, .5, q) * smooth(1, .72, q); D.wr = 0; M = {p: A(sm * .07 + x, .10 - .055 * dn, -.09 + .05 * dn + .006 * sin(c * 23) * dn), d: C.dir(-sm * .25, -.5, .8), pm: C.dir(-sm * .4, -.7, -.3), f: .72}; O = {p: A(so * .15, .05, -.03), d: C.dir(-so * .3, -.1, .9), pm: C.dir(-so * .8, -.5, 0), f: .4};
  } else if (T.k == 'fix') { /* a wrench: set, pulled round, set again; now and then the other hand tries a wire */
    const v = t * .72, q = v - floor(v), a = lerp(-.75, .55, smooth(.18, .62, q)) * lerp(1, 0, smooth(.72, .98, q)) + lerp(0, -.75, smooth(.72, .98, q)), n = floor(v) % 3; M = {p: A(sm * (.10 + .13 * cos(a)), .06 + .15 * sin(a), -.08), n: C.dir(-sm * cos(a), -sin(a), .25), r: .011, f: .95}; D.wr = M; O = {p: n == 2 ? A(so * (.12 + .02 * sin(c * 5)), .10 + .03 * sin(c * 7), -.02) : A(so * .15, .02, -.05), d: C.dir(-so * .4, -.2, .9), pm: C.dir(-so * .5, -.8, 0), f: n == 2 ? .7 : .4};
  } else if (T.eng) { /* the key turned and held while it catches, a hand on the wheel */
    const v = t * .55, q = v - floor(v), tw = smooth(.1, .25, q) * smooth(.92, .75, q), j = tw * .006 * sin(c * 47); M = {p: A(sm * .06 + j, .02 + j, -.05), n: C.dir(-sm * (.4 + .5 * tw), .5 - .9 * tw, .8), r: .009, f: .9}; O = {p: A(so * .22, .10 + j, -.10), n: C.dir(so * .3, 1, .1), r: .016, f: .92};
  } else { /* the set: a dial turned, the microphone at the mouth */
    const h = C.P.hea, Rh = C.P.Rh, tk = smooth(.12, .24, u); O = {p: A(so * (.14 + .008 * sin(c * 3.1)), .06, -.05), d: C.dir(-so * .3, -.1, .9), pm: C.dir(-so * .8, -.5, 0), f: .6}; M = h && Rh ? {p: mix3(A(sm * .12, .03, -.06), add(h, m3v(Rh, [sm * .035, .02, .175])), tk), n: C.dir(-sm * .5, .8, .3), r: .017, f: .92} : null; D.mic = tk > .02 ? 1 : 0; look = A(0, .1, .3); foc = A(0, .10, -.12);
  }
  return {h: doTwo(C, M, O), foc, look, lay, w: 7, st: C.g[1] - C.y > .62 ? 'stand' : 'kneel'};
};
/* the caved-in tent: taken hold of low, lifted and shaken out over its pole, then its pegs trodden back in */
DOK.pitch = C => {
  const {u, m, o, c} = C, sm = sgOf(m), so = sgOf(o); const v0 = [C.g[0] - C.e.pos[0], C.g[2] - C.e.pos[2]], d = hypot(v0[0], v0[1]) || 1, b = [C.e.pos[0] + v0[0] / d * .62, 0, C.e.pos[2] + v0[1] / d * .62]; b[1] = C.gy(b[0], b[2]); C.at(b); const A = C.A; let M, O, foc, look;
  if (u < .62) { const q = smooth(.08, .5, u), sh = .03 * sin(c * 13) * doBell(.40, .62, u), y = lerp(.16, 1.32, q); M = {p: A(sm * .20, y + sh, -.04 - .06 * q), n: C.dir(-sm, .15, .1), r: .012, f: .95}; O = {p: A(so * .20, y - sh, -.04 - .06 * q), n: C.dir(-so, .15, .1), r: .012, f: .95}; foc = A(0, y - .04, -.05); look = A(0, y, .3) }
  else { const v = doSeg(u, .84, 1) * 2, q = v - floor(v), dn = smooth(.25, .5, q) * smooth(1, .7, q); O = {p: A(so * .05, .10, -.10), n: [0, 1, 0], r: .011, f: .9}; M = {p: A(sm * .04, .34 - .20 * dn, -.10), d: C.dir(-sm * .3, -.3, .9), pm: [0, -1, 0], f: .85}; foc = A(0, .18, -.10); look = A(0, .06, -.1);
    /* (down with it from where it was held up) */ const z = smooth(.64, .89, u); if (z < 1) { const y = 1.32, up = s => A(s * .20, y, -.10); M = {...M, p: mix3(up(sm), M.p, z)}; O = {...O, p: mix3(up(so), O.p, z)}; foc = mix3(A(0, y - .04, -.05), foc, smooth(.62, .78, u)) } }
  return {h: doTwo(C, M, O), foc, look, lay: 1, w: 7, reach: u > .645 ? .46 : null, st: u > .645 ? 'kneel' : null};
};

/* ---------- one moment ---------- */
/* picked up: down to it with the legs, the hand open on the way and closed on it, and up again (the thing is in the hand from 45 % on) */
DOK.take = C => {
  const {u, act: a, e, D} = C, H = e.hold || []; /* the hand that is free for it, when the other has a tool in it */
  if (D.fresh || D.ih == null) { D.ih = a.w ?? handI(e); const j = 1 - D.ih; if (H[D.ih] && H[D.ih].r == 'tool' && okL(e, j) && (!H[j] || H[j].r == 'off')) D.ih = j }
  const i = D.ih, y = (a.y ?? .2), h = [null, null], w = smooth(0, .42, u) * smooth(1, .60, u), s = sgOf(i), j = 1 - i, P = C.P; if (!C.g) return null;
  h[i] = {p: add(C.g, [0, .02 + .25 * smooth(.5, 1, u), 0]), w: w > .985 ? 1 : w, d: C.dir(-s * .25, y < .75 ? -.75 : -.2, .7), pm: y < .75 ? C.dir(-s * .3, -.7, -.5) : C.dir(-s * .4, -.8, 0), q: 60};
  /* the other hand on the knee, if it has nothing to hold */ const kn = P[j ? 'knR' : 'knL']; if (kn && y < .5 && !(e.hold || [])[j] && okL(e, j)) h[j] = {p: add(kn, [0, .09, 0]), w: w * .9, d: C.dir(0, -.5, .8), pm: [0, -1, 0], f: .35};
  /* a long thing in the other hand is held out beside them meanwhile, level */
  if (H[j] && H[j].r == 'tool' && P['sh' + (j ? 'R' : 'L')]) h[j] = {p: add(P['sh' + (j ? 'R' : 'L')], add(mul(C.lf, sgOf(j) * .24), add(mul(C.fw, .06), [0, lerp(-.30, -.44, smooth(.3, .9, y)), 0]))), n: add(mul(C.fw, .95), add(mul(C.lf, sgOf(j) * .25), [0, -.05, 0])), keep: 1, w: w * .95};
  return {h, foc: C.g, look: C.g, st: y < .75 ? 'stoop' : 'stand', quick: 1, reach: .57, bw: smooth(0, .34, u) * smooth(1, .56, u)};
};
/* let go of: held out low and put down, not dropped from the chest */
DOK.drop = C => {
  const {u, act: a} = C, i = a.w ?? handI(C.e), s = sgOf(i), P = C.P, h = [null, null], w = smooth(0, .42, u) * lerp(1, .2, smooth(.6, 1, u)); if (!P.pel) return null;
  C.at(add(C.e.pos, add(mul(C.fw, .34), add(mul(C.lf, s * .24), [0, .50, 0])))); h[i] = {p: C.g, w, keep: 1, q: 60}; return {h, foc: C.g, look: add(C.g, [0, -.4, .1]), st: 'stoop', quick: 1, ho: .80, sf: .06, bw: smooth(0, .44, u) * smooth(1, .56, u)};
};
/* handed over: both reach and look each other in the eye */
DOK.give = C => { const {u, act: a, k, e} = C; if (!a.p) return null; const i = a.w ?? handI(e), p = mul(a.p, 1 / k), w = smooth(0, .42, u) * smooth(1, .62, u), h = [null, null]; C.at(p); h[i] = {p: add(p, mul(C.f, -.03)), w, keep: a.k == 'give', d: a.k == 'give' ? null : C.dir(0, .15, 1), pm: C.dir(-sgOf(i), .4, 0), f: a.k == 'recv' ? u < .42 ? .08 : .9 : null, q: 40}; if (((e.hold || [])[i] || {}).k == 'torch') { /* (a flame stays upright from hand to hand) */ h[i].n = C.dir(0, 1, .22); h[i].keep = 1; h[i].d = h[i].pm = null; h[i].f = null } return {h, foc: p, look: add(p, add(mul(C.f, .5), [0, .3, 0])), st: 'stand', quick: 1, sf: .12, bw: smooth(0, .42, u) * smooth(1, .58, u)} };
DOK.recv = DOK.give;
/* a torch put out: its head pressed into the ground and turned */
DOK.snuff = C => {
  const {u, act: a, c, y} = C, i = a.w ?? 1 - handI(C.e), s = sgOf(i), h = [null, null], q = smooth(0, .36, u), w = smooth(0, .3, u) * smooth(1, .72, u), b = add(C.e.pos, add(mul(C.fw, .62), mul(C.lf, s * .20))); b[1] = C.gy(b[0], b[2]); C.at(b);
  const tw = .018 * sin(c * 15) * doBell(.34, .72, u); h[i] = {p: C.A(tw, .035 + .30 * (1 - q), tw * .6), n: C.dir(-s * .16, -.92, .42), tip: 1, keep: 1, w}; return {h, foc: C.A(0, .40, -.14), look: b, st: 'stoop', quick: 1, w: 12, bw: smooth(0, .34, u) * smooth(1, .70, u)};
};
/* over the shoulder, or down to the belt (39m): the trunk turns after the hand */
DOK.swap = C => {
  const {u, act: a, P} = C, i = a.w ?? handI(C.e), s = sgOf(i), bk = a.sl == 'back', w = bk ? smooth(0, .30, u) * smooth(1, .70, u) : smooth(0, .42, u) * smooth(1, .6, u), h = [null, null], sh = P[i ? 'shR' : 'shL']; if (!P.che || !P.Rc) return null;
  /* over the shoulder by way of the outside: past the joint, never through it, or the elbow flings about */ let p = add(P.che, m3v(P.Rc, slotReach(a.sl, s))); if (bk) p = mix3(add(sh, m3v(P.Rc, [s * .30, .10, .06])), p, smooth(.12, .42, u) * smooth(.88, .58, u));
  C.D.tw = smooth(0, .42, u) * smooth(1, .6, u) * (bk ? .16 : -.14) * s; h[i] = {p, w, el: norm(m3v(P.Rc, bk ? [s * .9, -.3, .5] : [s * .9, -.2, -.5])), q: 70, keep: 1, bare: 1}; return {h, arms: 1, look: bk ? 0 : add(P.pel, add(mul(C.fw, .3), mul(C.lf, s * .35)))};
};
/* rounds pushed into a gun: it is brought up before the chest and tipped, the other hand goes to the belt and back to it, once or twice */
DOK.load = C => {
  const {u, P, D, e} = C, H = e.hold || [], i = H.findIndex(q => q && q.r == 'tool'); if (i < 0 || !P.che) return null; const j = 1 - i, s = sgOf(i), k = H[i].k, lg = LONGG[k] || k == 'lmg', h = [null, null], Y = [0, 1, 0], w = smooth(0, .2, u) * smooth(1, .82, u);
  const g = add(P.che, add(mul(C.fw, lg ? .24 : .34), add(mul(C.lf, s * (lg ? .10 : .05)), [0, lg ? -.06 : .02, 0]))), n = lg ? add(mul(C.lf, -s * .75), add(mul(C.fw, .55), [0, .35, 0])) : add(mul(C.lf, -s * .55), add(mul(C.fw, .75), [0, .35, 0]));
  h[i] = {p: g, n, keep: 1, w}; const hip = add(P.pel, add(mul(C.lf, -s * .20), add(mul(C.fw, .08), [0, -.02, 0]))), m = madd(add(g, [0, lg ? -.05 : .045, 0]), norm(n), lg ? .06 : .02), v = doSeg(u, .12, .86) * 2, q = v - floor(v), z = v >= 2 ? 1 : smooth(.18, .62, q) * smooth(1.02, .86, q);
  if (okL(e, j) && (!H[j] || H[j].r == 'off')) h[j] = {p: mix3(hip, m, z), d: norm(add(mul(C.lf, s * .7), add(mul(C.fw, .3), [0, z > .5 ? .5 : -.7, 0]))), pm: z > .5 ? [0, lg ? 1 : -1, 0] : mul(C.lf, s), f: .75, w}; else h[i].n = add(n, [0, .3, 0]);
  return {h, arms: 1, look: m};
};
/* goggles pushed up or drawn down; a helmet or goggles put on with both hands */
DOK.gog = C => { const {u, P, e} = C, i = [C.m, C.o].find(q => C.free[q] && !(e.hold || [])[q]) ?? (C.free[handI(e)] ? handI(e) : 1 - handI(e)), s = sgOf(i), h = [null, null], w = smooth(0, .4, u) * smooth(1, .66, u); if (!P.hea || !P.Rh || !okL(e, i)) return null; const up = D => D.ge && D.ge.up, y = lerp(up(C.D) ? .05 : .16, up(C.D) ? .16 : .06, smooth(.35, .65, u)); h[i] = {p: add(P.hea, m3v(P.Rh, [s * .115, y, .155])), w, el: norm(add(mul(C.lf, s), [0, -.55, 0])), d: norm(m3v(P.Rh, [-s * .85, .35, -.2])), pm: m3v(P.Rh, [0, 0, -1]), f: .4, keep: (e.hold || [])[i] ? 1 : 0, q: 60}; return {h, arms: 1, look: 0} };
DOK.helm = C => { const {u, P, e} = C, h = [null, null], w = smooth(0, .35, u) * smooth(1, .7, u); if (!P.hea || !P.Rh) return null; for (let i = 0; i < 2; i++) if (okL(e, i) && !(e.hold || [])[i]) { const s = sgOf(i); h[i] = {p: add(P.hea, m3v(P.Rh, [s * .135, lerp(.24, .12, smooth(.3, .6, u)), .04])), w, d: norm(m3v(P.Rh, [-s * .3, .9, .1])), pm: m3v(P.Rh, [-s, 0, 0]), f: .3, q: 60} } return {h, arms: 1, look: 0} };
/* a hand flare struck: held out, its cap drawn across the end */
DOK.strike = C => { const {u, P, e} = C, H = e.hold || [], i = H.findIndex(q => q && q.r == 'tool'); if (i < 0 || !P.che) return null; const j = 1 - i, s = sgOf(i), h = [null, null], g = add(P.che, add(mul(C.fw, .42), add(mul(C.lf, s * .10), [0, -.02, 0]))), w = smooth(0, .22, u) * smooth(1, .7, u), n = norm(add(mul(C.lf, -s * .35), add(mul(C.fw, .7), [0, .55, 0]))); h[i] = {p: g, n, keep: 1, w}; if (okL(e, j) && !H[j]) h[j] = {p: add(madd(g, n, .16), add(mul(C.lf, -s * lerp(.03, .16, smooth(.35, .55, u))), [0, .03 + .06 * smooth(.35, .55, u), 0])), d: norm(add(mul(C.lf, s), mul(C.fw, .4))), f: .85, w}; return {h, arms: 1, look: g} };
/* what was picked up goes to its place at the belt */
DOK.stow = C => { const {u, P, e, D} = C, i = [C.m, C.o].find(q => C.free[q] && !(e.hold || [])[q]); if (i == null || !P.pel) return {h: [null, null], arms: 1, look: 0}; const s = sgOf(i), h = [null, null], w = smooth(0, .4, u) * smooth(1, .65, u); h[i] = {p: add(P.pel, add(mul(C.lf, s * .19), add(mul(C.fw, .09), [0, .03, 0]))), w, d: norm(add(mul(C.fw, .3), [0, -.9, 0])), pm: mul(C.lf, -s), f: .6, el: norm(add(mul(C.lf, s), mul(C.fw, -.6))), q: 50}; return {h, arms: 1, look: 0} };

/* ---------- what is in the hands meanwhile, and on the limb (85 heldProps) ---------- */
function doingMeshes() {
  const o = {}, arc = (n, f) => { const m = new Mesh(), N = 6, P = []; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU / 8 * 1.08; P.push([sin(a), 0, cos(a)]) } m.tube(P, P.map(() => .5), 6, n, {ur: 1, cap: n, flare: f}); return m };
  /* an eighth of a band round a limb, a unit wide and thick (drawn flat and as wide as it is) */
  const flat = lay => { const m = new Mesh(), N = 5, V = []; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU / 8 * 1.06, s = sin(a), c = cos(a); V.push([s, c]) }
    const quad = (a, b, c, d, n) => { const q = [a, b, c, d].map((p, i) => m.vt(p, n, i & 1, i >> 1, 1, 0, lay)); m.i.push(q[0], q[1], q[2], q[1], q[3], q[2]) };
    for (let i = 0; i < N; i++) { const [s0, c0] = V[i], [s1, c1] = V[i + 1], n = norm([s0 + s1, 0, c0 + c1]); quad([s0, -.5, c0], [s1, -.5, c1], [s0, .5, c0], [s1, .5, c1], n); quad([s0, .5, c0], [s1, .5, c1], [s0 * .9, .5, c0 * .9], [s1 * .9, .5, c1 * .9], [0, 1, 0]); quad([s0 * .9, -.5, c0 * .9], [s1 * .9, -.5, c1 * .9], [s0, -.5, c0], [s1, -.5, c1], [0, -1, 0]) }
    for (const i of [0, N]) { const [s, c] = V[i], n = i ? [c, 0, -s] : [-c, 0, s]; quad([s, -.5, c], [s * .9, -.5, c * .9], [s, .5, c], [s * .9, .5, c * .9], n) } return m };
  o.doStrap = flat(24).build(); o.doWrap = flat(29).build(); o.doBelt = flat(30).build();
  const r = new Mesh(); r.tube([[0, 0, -.055], [0, 0, .055]], [.0055, .0055], 8, 20, {cap: 20}); box(r, [0, -.008, 0], [.013, .006, .016], I3, 21); o.doRod = r.build();
  const b = new Mesh(); b.tube([[0, 0, -.026], [0, 0, .026]], [.021, .021], 12, 29, {cap: 29}); o.doRoll = b.build();
  const w = new Mesh(); w.tube([[0, 0, -.03], [0, 0, .14]], [.0075, .0065], 8, 20, {cap: 20}); for (const s of [-1, 1]) box(w, [s * .012, 0, .158], [.006, .005, .020], I3, 20); o.doWrench = w.build();
  const c = new Mesh(); c.tube([[0, 0, -.06], [0, 0, .045], [0, 0, .058]], [.014, .016, .026], 12, 21, {cap: 21}); c.tube([[0, 0, .058], [0, 0, .095], [0, 0, .108]], [.029, .029, .020], 12, 20, {cap: 20}); o.doMic = c.build();
  return o;
}
/* a band on a limb: how much of the way round (arc 0..1), how wide, how many turns lie on it */
function doBand(props, L, k, kind, T) {
  const n = ceil(8 * clamp(T.arc)); if (!n) return; const m = kind == 'med' || kind == 'slv' ? 'doWrap' : kind == 'tq' ? 'doStrap' : 'doBelt', loose = .010 * (1 - (T.tight || 0)) * (kind == 'med' ? 0 : 1), r = (L.r + .004 + loose + .0015 * (T.turn || 0)) * k, h = (kind == 'med' ? .045 + .012 * min(3, T.turn || 0) : kind == 'tq' ? .036 : .032) * k, c = mul(L.c, k);
  for (let i = 0; i < n; i++) { const a = (i & 1 ? -1 : 1) * ceil(i / 2) * TAU / 8 - TAU / 16, x = add(mul(L.x, cos(a)), mul(L.z, sin(a))), z = cross(x, L.ax); /* (its first edge at a, the arc running on from there) */const X = cross(L.ax, x); props.push({m, p: c, q: m3q([...X, ...L.ax, ...x]), s: [r, h, r], ts: 1}) }
  if (T.rod > .01) { const q = T.tw || 0, d = add(mul(L.ax, cos(q)), mul(L.z, sin(q))); props.push({m: 'doRod', p: add(c, mul(L.x, r + .010 * k)), q: m3q(basisZ(d, L.x)), s: [T.rod, T.rod, T.rod], ts: 1}) }
}
/* turned so that z runs along d and y is as near up as can be */
const basisZ = (d, up) => { const z = norm(d); let y = madd(up, z, -dot(up, z)); y = len(y) > 1e-3 ? norm(y) : norm(cross(z, [.3, .1, .9])); return [...cross(y, z), ...y, ...z] };
function doProps(e, props) {
  const R = e.rig, D = R.DO, P = R.w; if (!D || !P) return; const k = D.sc || 1, u = e.use;
  if (u && (D.k == 'treat' || D.k == 'self') && D.tie && D.on) {
    const T = D.tie; doBand(props, T.L, k, T.kind, T);
    if (T.kind == 'med' && D.u < .88 && D.u > .3) { const m = handI(e), i = R.DO.H[m].on && okL(e, m) ? m : 1 - m, q = P[i ? 'haR' : 'haL']; if (q) props.push({m: 'doRoll', p: q, q: m3q(basisZ(T.L.ax, T.L.x)), s: [1, 1, 1].map(v => v * (1.05 - .4 * D.u)), ts: 1}) }
  }
  if (u && u.k == 'mode' && D.on && D.task) { const i = tool_(e.hold) ? handOfSlot(e, 'tool') : D.H[handI(e)].on ? handI(e) : 1 - handI(e), s = i ? 'R' : 'L', q = P['ha' + s], g = P['gr' + s]; if (q && g && D.H[i].w > .6 && D.H[i].n) { if (D.task.k == 'fix' && D.wr) props.push({m: 'doWrench', p: q, q: dirQ(g), ts: 1}); else if (D.task.k == 'call' && !D.task.eng && D.mic) props.push({m: 'doMic', p: q, q: dirQ(g), ts: 1}) } }
  /* a piece on its way into the helicopter's canister */
  if (u && u.k == 'mode' && D.on && D.task && D.task.k == 'can' && D.bxC) { const p = P[D.bxC > 1 ? 'haR' : 'haL']; if (p) { pcMeshes(); props.push({m: 'pcCase', p: add(p, [0, .012, 0]), q: qY(e.yaw), s: [PC_SC, PC_SC, PC_SC], ts: 1}) } }
  doBands(e, props);
}
/* what was tied stays on until it is torn open again, on the dead too. e.bnd: for each limb what it is tied with (40-sim doUse, goes with the person: 70-net) */
const BANDS = ['', 'tq', 'med', 'own', 'slv'], bandOn = (h, i, v) => { (h.bnd || (h.bnd = [0, 0, 0, 0]))[i] = v };
function doBands(e, props) {
  const R = e.rig, P = R && R.w, k = P && R.k || 1; if (!e.bnd || !P || !P.hiL || !P.shL || !P.che || e.mon) return; const u = e.use;
  for (let i = 0; i < 4; i++) {
    const n = BANDS[e.bnd[i]]; if (!n || e.wound && e.wound[i] > .3 || u && u.k == 'self' && u.limb == i) continue;
    const L = doLimb(e, i, k, add(mul(P.che, 1 / k), mul(P.fw || [0, 0, 1], 2))); if (L) doBand(props, L, k, n, {arc: 1, tight: 1, turn: n == 'med' ? 3 : 0, rod: n == 'tq' ? 1 : 0, tw: .3});
  }
}
/* what was in the hand lies beside the knee while both hands are busy: [where, how it is turned] on the way from the hand (85) */
function doLaid(e, p, q) {
  const D = e.rig.DO; if (!D || !(D.lay > 0) || D.k == 'mkfire') return null; const k = D.sc || 1, y = e.yaw, s = handI(e) ? -1 : 1 /* (on the side of the hand it was in) */; if (!D.lp0 || D.lay < .03) { const x = e.pos[0] + (cos(y) * s * .40 - sin(y) * .05) * k, z = e.pos[2] + (-sin(y) * s * .40 - cos(y) * .05) * k; D.lp0 = [x, surf(x, z, e.pos[1] + .5) + .03, z]; D.lq0 = dirQ(norm([sin(y + .5), 0, cos(y + .5)])) }
  const w = smooth(0, 1, D.lay); let b = D.lq0; if (q[0] * b[0] + q[1] * b[1] + q[2] * b[2] + q[3] * b[3] < 0) b = b.map(v => -v); const r = q.map((v, i) => lerp(v, b[i], w)), l = hypot(...r) || 1; return [add(mix3(p, D.lp0, w), [0, .10 * sin(PI * w), 0]), r.map(v => v / l)];
}
