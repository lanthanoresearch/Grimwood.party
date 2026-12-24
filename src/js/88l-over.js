/* Over a fence (owner message 222: "if you walk into a fence and try to jump it, then have the person climb over it. … unless he's running at
   full speed, but then he still risks clipping the fence and face planting"). The host moves the body; e.ov goes over the wire with packCross,
   and every page draws the hands on the rail and the legs coming over from that.
     overFor   what stands in the way that can be climbed, and where one comes down
     overTry   Jump was pressed: climb it, or at a sprint leap it
     overStep  one step of either */
const OVERS = {fence: [.95, 1.5], grave: [.82, .42]};   /* how high its top is, how far to either side of its middle it can be taken */
const TWOH = e => e.tool && TWO[e.tool.k] ? 1 : 0;
function overFor(e, dx, dz, R = .8, on = .6) {
  if (e.mon || e.ov || e.state != 'ok' || !e.ground || e.prone || e.seat || e.wsw || e.inT || e.und || (e.wd || 0) > .7 || legs(e) < 2 || !arms(e)) return null;
  let best = null, bd = R;
  for (const P of propsAt(e.pos[0], e.pos[2])) {
    const H = OVERS[P.k]; if (!H || PROPS.broke && PROPS.broke.has(P.id)) continue;
    const [u, w] = pL(P, e.pos[0], e.pos[2]), du = dx * P.c - dz * P.s, dw = dx * P.s + dz * P.c, sd = w < 0 ? -1 : 1, d = abs(w) - .07; if (d > bd || d < -.05 || -dw * sd < .5) continue;
    const k = du / abs(dw), u0 = u + k * abs(w); if (abs(u0) > H[1]) continue; const u1 = u0 + clamp(k, -.7, .7) * on, Y = propY(P, u0, 0) + H[0]; if (Y - e.pos[1] > 1.5 || Y - e.pos[1] < .35) continue;
    const [x, z] = pW(P, u1, -sd * (on + .07)), y = surf(x, z, Y + .3), q = [x, y, z]; if (abs(y - e.pos[1]) > 1.4) continue; collide(q, .3); if (hypot(q[0] - x, q[2] - z) > .14) continue;
    const r = pW(P, u0, 0); if (wallCut([e.pos[0], e.pos[1] + 1.3, e.pos[2]], [x, y + 1.3, z])) continue;
    bd = d; best = {P, d, sd, u0, r: [r[0], Y, r[1]], b: [x, y, z], n: [-sd * P.s, 0, -sd * P.c]};
  }
  return best;
}
/* onto the rim of a well (22g; owner message 222): up over the stone between the posts, and sitting there with the legs in the shaft. Nobody falls in
   for a wrong key: it takes Jump, Use or a new push forward to let go, and back is back out. People on their own never do it */
function wellFor(e, dx, dz, R = .75) {
  if (e.mon || e.ai || e.ov || e.state != 'ok' || !e.ground || e.prone || e.seat || e.wsw || e.inT || e.und || legs(e) < 2 || !arms(e)) return null;
  const W = wellAt(e.pos[0], e.pos[2]); if (!W) return null; const x = W.x - e.pos[0], z = W.z - e.pos[2], D = hypot(x, z), d = D - .95, h = W.rim - e.pos[1]; if (d > R || D < .8 || (dx * x + dz * z) / D < .7 || h < .35 || h > 1.5) return null;
  const [u, w] = pL(W.P, e.pos[0], e.pos[2]), sd = w < 0 ? -1 : 1; return {...wellSeat(W, sd, clamp(atan2(u, abs(w)), -1.15, 1.15)), d};
}
/* the place on the rim: sd which side of the posts, u how far round from straight between them */
function wellSeat(W, sd, u) {
  const [x, z] = pW(W.P, sin(u) * .79, sd * cos(u) * .79), n = [(W.x - x) / .79, 0, (W.z - z) / .79]; return {P: W.P, W, sd, u0: u, r: [x, W.rim, z], n, b: [W.x - n[0] * .25, W.rim - .95, W.z - n[2] * .25]};
}
const WELL_SIT = .6;   /* (how far into it one sits on the rim) */
function wellStart(e, o, k) {
  cancelAct(e); const v = hypot(e.vel[0], e.vel[2]), sn = (n, v) => emit('snd', {n, p: e.pos, id: e.id, v}), slow = (arms(e) < 2 ? 1.6 : 1) * (TWOH(e) ? 1.25 : 1) * (e.tired ? 1.25 : 1) / clamp(strOf(e), .75, 1.4); let T = 1.9 * slow;
  /* running at it: up in one go, or a foot caught on the stone and in, head first */
  if (k && random() < clamp(.4 / footingOf(e) + .3 * (1 - e.en / enMax(e)), .15, .85)) { k = 4; T = max(.22, (hypot(o.r[0] - e.pos[0], o.r[2] - e.pos[2]) - .1) / max(3.5, v)); e.en = max(0, e.en - JUMP_EN); sn('jump') } else { k = 3; e.en = max(0, e.en - 6); sn('cloth'); sn('rustle', .5) }
  e.crouch = false; e.jp = 0; e.ov = {k, t: 0, T, q: 0, P: o.P, W: o.W, i: o.P.id, sd: o.sd, u: o.u0, r: o.r, n: o.n, a: [...e.pos], b: o.b, v};
}
/* gone from the rim: into the shaft */
function wellSlip(e, o, hard) {
  e.ov = null; e.ground = false; e.fallY = o.r[1]; e.offEdge = 0; e.wv = [0, 0]; e.pos = [...o.b]; e.vel = [0, -1.2, 0];
  if (hard) { e.pos = [o.W.x - o.n[0] * .4, o.W.rim - .5, o.W.z - o.n[2] * .4]; e.vel = [o.n[0] * .5, -.5, o.n[2] * .5]; fall(e, 'trip'); e.fallK = [o.n[0] * .7, -.3, o.n[2] * .7]; e.ground = false }
  emit('snd', {n: hard ? 'hurt' : 'rustle', p: e.pos, id: e.id, v: .8});
}
function wellStep(e, dt, I) {
  const o = e.ov, {a, b, r, n} = o, yw = atan2(n[0], n[2]); e.vel = [0, 0, 0]; e.wv = [0, 0]; e.yaw = dampA(e.yaw, yw, 9, dt); o.t += dt;
  if (o.k == 4) { const q = o.q = min(1, o.t / o.T); e.pos = [lerp(a[0], r[0], q), lerp(a[1], r[1] - .1, q), lerp(a[2], r[2], q)]; e.ground = false; if (q >= 1) { emit('snd', {n: 'thud', p: r, v: .8}); e.life -= 3 + random() * 5; e.hurtT = G.t; e.lastHow = 'fell'; e.lastMon = null; wellSlip(e, o, 1) } return true }
  if (o.q > .3 && e.fl > .9) { wellSlip(e, o, 1); return true }   /* struck up there: in */
  const f = I ? I.mx * n[0] + I.mz * n[2] : 0, sit = o.q >= WELL_SIT, S = [r[0], r[1] - .8, r[2]]; if (f < .2) o.let = 1;
  if (o.go) o.q = min(1, o.q + dt / .9); else if (o.back || f < -.5 && o.q > .2) { o.back = f < -.5 ? 1 : o.back; o.q -= dt * WELL_SIT / (o.T * .8); if (f > .5) o.back = 0 } else if (!sit) o.q = min(WELL_SIT, o.q + dt * WELL_SIT / o.T);
  else {
    e.en = min(enMax(e), e.en + dt * 11 * restOf(e)); if (e.en > 28) e.tired = false; o.p = o.let && f > .5 ? (o.p || 0) + dt : 0;
    if (I && (I.jump || I.use && !e.usedE) || o.p > .2) { if (I.use) e.usedE = 1; o.go = 1; o.q = .74; emit('snd', {n: 'cloth', p: e.pos}) } else if (I) miscKeys(e, I);
  }
  const q = o.q; e.ground = true;
  if (q <= 0) { e.pos = [a[0], surf(a[0], a[2], a[1] + .3), a[2]]; e.ov = null; emit('snd', {n: 'rustle', p: e.pos, id: e.id, v: .6}); return true }
  if (o.go) { const s = smooth(.76, 1, q); e.pos = [lerp(S[0], b[0], s), lerp(S[1], b[1], s * s), lerp(S[2], b[2], s)]; if (q >= 1) wellSlip(e, o); return true }
  const s = smooth(.1, .42, q); e.pos = [lerp(a[0], S[0], s), lerp(a[1], S[1], smooth(.12, .5, q)), lerp(a[2], S[2], s)]; return true;
}
/* what Jump would do here: [what is in the way, 0 climb / 1 leap] or null */
function overNow(e, wx, wz) {
  const wl = hypot(wx, wz), v = hypot(e.vel[0], e.vel[2]); if (v > 3.4 && wl > .1) { const o = overFor(e, e.vel[0] / v, e.vel[2] / v, 2.5, 1.15), w = !o && wellFor(e, e.vel[0] / v, e.vel[2] / v, 1.4); return o ? [o, 1] : w && [w, 1] }
  const o = wl > .1 ? overFor(e, wx / wl, wz / wl) : overFor(e, sin(e.look), cos(e.look)), w = !o && (wl > .1 ? wellFor(e, wx / wl, wz / wl) : wellFor(e, sin(e.look), cos(e.look))); return o ? [o, 0] : w && [w, 0];
}
function overStart(e, o, k) {
  if (o.W) { wellStart(e, o, k); return }
  cancelAct(e); const sn = (n, v) => emit('snd', {n, p: e.pos, id: e.id, v}); let T;
  if (!k) { T = 1.5 * (arms(e) < 2 ? 1.6 : 1) * (TWOH(e) ? 1.25 : 1) * (e.tired ? 1.25 : 1) / clamp(strOf(e), .75, 1.4); e.en = max(0, e.en - 6); sn('cloth'); sn('rustle', .5) }
  else {
    const v = hypot(e.vel[0], e.vel[2]), D = hypot(o.b[0] - e.pos[0], o.b[2] - e.pos[2]); T = max(.4, D / max(4, v * .92)); e.en = max(0, e.en - JUMP_EN); if (e.en <= 0) e.tired = true; sn('jump');
    /* cleared, or a foot caught on the top rail: sure feet and fresh legs, and the right moment */
    if (random() < clamp(.4 / footingOf(e) + .3 * (1 - e.en / enMax(e)) + (o.d < .9 || o.d > 2 ? .25 : 0), .15, .85)) k = 2;
  }
  e.crouch = false; e.jp = 0; e.ov = {k, t: 0, T, q: 0, P: o.P, i: o.P.id, sd: o.sd, u: o.u0, r: o.r, n: o.n, a: [...e.pos], b: o.b, v: hypot(e.vel[0], e.vel[2])};
}
function overTry(e, I, wx, wz) {
  if (!I.jump || !e.ground || e.prone || e.use || e.act || e.brb || e.jp > 0 || e.dis > 0 || e.getup > 0) return false; const N = overNow(e, wx, wz); if (!N) return false;
  if (N[1] && (e.en < JUMP_EN || e.tired)) { if (!N[0].W) return false; N[1] = 0 } overStart(e, N[0], N[1]); return true;
}
/* down on the side one is on */
function overDrop(e, k, hurt) {
  const o = e.ov, past = (e.pos[0] - o.r[0]) * o.n[0] + (e.pos[2] - o.r[2]) * o.n[2], s = o.k || past > 0 ? 1 : -1, d = .45 * s; if (s > 0 ? past < d : past > d) { e.pos[0] += o.n[0] * (d - past); e.pos[2] += o.n[2] * (d - past) }
  e.ov = null; e.yaw = atan2(o.n[0], o.n[2]); e.vel = [o.n[0] * k * s, 0, o.n[2] * k * s]; e.life -= hurt; e.hurtT = G.t; e.lastHow = 'fell'; e.lastMon = null; if (e.life <= 0) { killH(e, 'fell', 1); return }
  fall(e, 'trip'); e.fallK = [o.n[0] * k * .55 * s, -.1, o.n[2] * k * .55 * s]; emit('snd', {n: 'hurt', p: e.pos, id: e.id, v: .8}); emit('snd', {n: 'land', p: e.pos, v: .8});
}
function overStep(e, dt, I) {
  const o = e.ov; if (!o) return false; if (e.state != 'ok') { e.ov = null; return false } if (o.W) return wellStep(e, dt, I);
  o.t += dt; const q = o.q = min(1, o.t / o.T), {a, b, r, n} = o, yw = atan2(n[0], n[2]);
  if (!o.k) {
    /* what it is climbing is knocked away, or it is struck while up there */
    if (q > .12 && q < .85 && (PROPS.broke && PROPS.broke.has(o.i) || e.fl > .9)) { overDrop(e, 1.5, 3); return true }
    const at = s => [r[0] + n[0] * s, r[2] + n[2] * s], m = (p, c, k) => [lerp(p[0], c[0], k), lerp(p[1], c[1], k)], A = at(-.32), B = at(.26);
    const p = q < .2 ? m([a[0], a[2]], A, smooth(0, .2, q)) : q < .72 ? m(A, B, smooth(.2, .72, q)) : m(B, [b[0], b[2]], smooth(.72, 1, q));
    e.pos[0] = p[0]; e.pos[2] = p[1]; e.pos[1] = lerp(a[1], b[1], smooth(.3, .85, q)); e.vel = [0, 0, 0]; e.wv = [0, 0]; e.ground = true; e.yaw = dampA(e.yaw, yw, 9, dt);
    if (q > .45 && !o.s) { o.s = 1; emit('snd', {n: 'cloth', p: e.pos}) }
    if (q >= 1) { e.pos = [b[0], surf(b[0], b[2], b[1] + .3), b[2]]; e.ov = null; e.land = max(e.land || 0, .25); emit('snd', {n: 'rustle', p: e.pos, id: e.id, v: .7}) }
    return true;
  }
  const D = hypot(b[0] - a[0], b[2] - a[2]), f = clamp(((r[0] - a[0]) * (b[0] - a[0]) + (r[2] - a[2]) * (b[2] - a[2])) / (D * D), .25, .75), y0 = lerp(a[1], b[1], f), h = max(.35, (r[1] + (o.k == 2 ? -.12 : .16) - y0) / (4 * f * (1 - f)));
  const y = e.pos[1]; e.pos[0] = lerp(a[0], b[0], q); e.pos[2] = lerp(a[2], b[2], q); e.pos[1] = lerp(a[1], b[1], q) + 4 * h * q * (1 - q); e.vel = [(b[0] - a[0]) / o.T, (e.pos[1] - y) / dt, (b[2] - a[2]) / o.T]; e.ground = false; e.yaw = dampA(e.yaw, yw, 6, dt);
  if (o.k == 2 && q >= f) { emit('snd', {n: 'thud', p: r, v: .7}); overDrop(e, max(3, o.v * .8), 4 + random() * 6); return true }
  if (q >= 1) { e.vel[0] *= .8 * o.v / max(1, D / o.T); e.vel[2] *= .8 * o.v / max(1, D / o.T); e.vel[1] = 0; e.wv = [e.vel[0], e.vel[2]]; e.pos[1] = surf(b[0], b[2], b[1] + .4); e.ground = true; e.ov = null; e.land = max(e.land || 0, .45); emit('snd', {n: 'land', p: e.pos, v: .5}) }
  return true;
}
/* over the wire: how it is done, how far along, over what, from which side and where along it */
const packOver = e => e.ov ? [e.ov.k, r2(e.ov.q), e.ov.i, e.ov.sd, r2(e.ov.u)] : 0;
function unpackOver(e, w) {
  if (!w) { e.ov = null; return } const P = PROPS[w[2]]; if (!P) return; if (P.k == 'well') { const W = WELLS.find(W => W.P === P); if (W) e.ov = {...wellSeat(W, w[3], w[4]), k: w[0], q: w[1], i: w[2], u: w[4]}; return } if (!OVERS[P.k]) return; const [x, z] = pW(P, w[4], 0); e.ov = {k: w[0], q: w[1], i: w[2], sd: w[3], u: w[4], P, r: [x, propY(P, w[4], 0) + OVERS[P.k][0], z], n: [-w[3] * P.s, 0, -w[3] * P.c]};
}

/* ---------- how it looks (the rig, 11-rig): how far into it the body is, and where feet and hands go ---------- */
function overPose(rg, e, dt) {
  const o = e.ov && (!e.ov.k || e.ov.k == 3) && e.state == 'ok' ? e.ov : null, k = rg.k || 1; if (o) { const S = rg.ovS; if (!S || S.i != o.i || o.q < S.q - .4) rg.ovS = {i: o.i, q: o.q, W: o.W ? 1 : 0, l: rg.ft[0].p && rg.ft[1].p && dot(sub(rg.ft[0].p, rg.ft[1].p), o.n) < 0 ? 0 : 1}; const V = rg.ovS; /* (guests hear of it a few times a second: in between it goes on by itself) */ V.q = o.T ? o.q : o.W ? damp(V.q, o.q, 9, dt) : max(V.q + dt / 1.5, o.q - .02); if (!o.T && !o.W && V.q > o.q + .12) V.q = o.q + .12; V.r = mul(o.r, 1 / k); V.n = o.n }
  else if (rg.ovS && !(rg.ovS.W && rg.ovS.q < WELL_SIT)) rg.ovS.q = min(1, rg.ovS.q + dt / 1.5);
  rg.ovK = damp(rg.ovK || 0, o ? 1 : 0, o ? 14 : 9, dt); if (rg.ovK < .01 && !o) rg.ovS = null; return rg.ovS ? rg.ovK : 0;
}
const overUp = q => smooth(.08, .36, q) * smooth(.95, .68, q);
/* the hips: [how much, how high in the world, how far bent over]. On a well's rim they sit on the stone, upright once there */
const overBody = V => V.W ? [smooth(.12, .42, V.q) * smooth(1, .84, V.q), V.r[1] + .1 + .1 * smooth(.2, .38, V.q) * smooth(.58, .46, V.q), lerp(.62, .16, smooth(.4, .6, V.q))] : [overUp(V.q), V.r[1] + .27, .5];
/* legs on a well: one over the rim, then the other, then both hang down the inside */
function wellLeg(rg, i, sg, lf, gy) {
  const V = rg.ovS, {r, n, q} = V, at = (s, y, o = .1) => [r[0] + n[0] * s + lf[0] * sg * o, y, r[2] + n[2] * s + lf[2] * sg * o], A = at(-.44, 0), X = at(-.1, r[1] + .13, .2), H = at(.4, r[1] - .36 + .02 * sin(T0 * 1.7 + i * 2)), Z = at(.5, r[1] - .86); A[1] = gy(A[0], A[2]) + .085;
  const K = i == V.l ? [[.1, A], [.3, X], [.44, H], [.76, H], [1, Z]] : [[.22, A], [.44, X], [.58, H], [.76, H], [1, Z]]; let an = K[0][1]; for (let j = 1; j < K.length; j++) if (q > K[j - 1][0]) an = mix3(K[j - 1][1], K[j][1], smooth(K[j - 1][0], K[j][0], q));
  const F = rg.ft[i], dn = smooth(.4, .6, q); if (rg.ovK > .6) { F.p = [an[0], an[1] - .085, an[2]]; F.s = -1; F.cu = 0; F.skip = 0; F.yaw = atan2(n[0], n[2]) } return [an, [an[0] + n[0] * .12, an[1] - lerp(.06, .09, dn), an[2] + n[2] * .12], norm([n[0] + lf[0] * sg * lerp(.55, .1, dn), lerp(.35, .75, dn), n[2] + lf[2] * sg * lerp(.55, .1, dn)])];
}
/* a foot: [ankle, ball, knee]. One leg goes up and over first; the other stands on the low rail until it follows */
function overLeg(rg, i, sg, lf, gy) {
  if (rg.ovS.W) return wellLeg(rg, i, sg, lf, gy);
  const V = rg.ovS, {r, n, q} = V, at = (s, y, o = .12) => [r[0] + n[0] * s + lf[0] * sg * o, y, r[2] + n[2] * s + lf[2] * sg * o], g = p => { p[1] = gy(p[0], p[2]) + .085; return p }, A = g(at(-.4, 0)), B = g(at(.5, 0)), X = at(0, r[1] + .2, .16), lo = r[1] - .4;
  const K = i == V.l ? [[.1, A], [.33, X], [.52, at(.14, lo)], [.66, at(.14, lo)], [.84, B]] : [[.03, A], [.18, at(-.1, lo)], [.5, at(-.1, lo)], [.68, X], [.93, B]];
  let an = K[0][1]; for (let j = 1; j < K.length; j++) if (q > K[j - 1][0]) an = mix3(K[j - 1][1], K[j][1], smooth(K[j - 1][0], K[j][0], q));
  const F = rg.ft[i]; if (rg.ovK > .6) { F.p = [an[0], gy(an[0], an[2]), an[2]]; F.s = -1; F.cu = 0; F.skip = 0; F.yaw = atan2(n[0], n[2]) }
  return [an, [an[0] + n[0] * .12, an[1] - .06, an[2] + n[2] * .12], norm([n[0] + lf[0] * sg * .55, .35, n[2] + lf[2] * sg * .55])];
}
/* a hand on the top rail: [where, how much] */
function overHand(rg, sg, lf) { const V = rg.ovS, q = V.q, d = .27 * sg; if (V.W) { const s = lerp(.02, -.07, smooth(.3, .55, q)); return [[V.r[0] + V.n[0] * s + lf[0] * d * 1.15, V.r[1] + .045, V.r[2] + V.n[2] * s + lf[2] * d * 1.15], rg.ovK * smooth(0, .1, q) * smooth(.95, .8, q)] } return [[V.r[0] + lf[0] * d, V.r[1] + .055, V.r[2] + lf[2] * d], rg.ovK * smooth(0, .1, q) * smooth(.88, .7, q)] }

{ const f = noiseOf; noiseOf = e => e.ov ? max(f(e), .45) : f(e) }
