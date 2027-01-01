/* ===== Being picked up (owner message 159) =====
   "You should go to spectate yourself, and then AI should just kind of get you climbing up." While you are on the rope (54h) nobody
   steers you: you see yourself from outside take hold and be drawn up, 7 to 10 seconds, then "You made it out." and only then the others,
   or the end. Skip goes to the others at once (alone in the night: up at once). Whoever watched somebody on the rope is moved on
   to the next person when they are part way up; nobody can watch anyone aboard. */
const RV = {id: null, md: null, dir: null, base: null, cam: null, D: null, fov: .5, skip: 0, end: 0, free: 0, dy: 0};
/* the arms of somebody on the rope: both hands on it over the head, the elbows out (11-rig; in the person's own scale) */
function ropeArm(R, e, i, sg, sh, t, pole, grip, fw, lf) {
  const w = smooth(0, 1, e.hng), k = R.k || 1, d = .27 / k, y = i ? 1.98 : 1.76, q = [e.pos[0] + fw[0] * d, e.pos[1] + y, e.pos[2] + fw[2] * d];
  if (w > .35) R.fcSet && R.fcSet(i, .97, .1);
  return [mix3(t, q, w), mix3(norm(pole), add(mul(lf, sg * .8), [fw[0] * .25, -.55, fw[2] * .25]), w), w > .35 ? [0, 1, 0] : grip];
}
/* ---------- the body up there ----------
   On the rope, on the way in at the door, on the bench and in the open door somebody does not stand on any ground: their whole body is
   placed from a few points in the helicopter's own frame, so a foot is on the sill and a hand round the bar to the centimetre, however it
   tilts, and every page shows the same. A figure S: {F: {p, R} that frame, pel: the hips, yaw, pitch: how far the chest leans, pp: how much of that the
   hips do, roll, tw: the chest turned, hy, hp: the head; ft: [left, right] {an: the ankle, d: where the toes point, k: where the knee points}; hd: [left, right] {p: the
   middle of the fist or palm, g: the way the bar in it runs, or d: where the fingers point and n: what the palm faces, k: where the elbow points, c: how closed}}. */
const HWAY = {P: [0, .5, .8, 1.1, 1.5, 1.9, 2.3, 2.6], yaw: [-1.571, -1.571, -1.60, -1.70, -2.2, -3.3, -4.35, -4.712], pitch: [.02, -.42, .30, 1, 1, .9, .5, .13]};
/* a value along keys T, smooth through all of them and at rest at both ends */
function heliKey(T, V, s) {
  const n = T.length - 1; if (s <= T[0]) return V[0]; if (s >= T[n]) return V[n]; let i = 0; while (s > T[i + 1]) i++;
  const d = T[i + 1] - T[i], u = (s - T[i]) / d, sl = (a, b) => (V[b] - V[a]) / (T[b] - T[a]), m = j => { if (!j || j == n) return 0; const a = sl(j - 1, j), b = sl(j, j + 1); return a * b <= 0 ? 0 : 2 * a * b / (a + b) };
  const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * d * m(i) + (3 * u2 - 2 * u3) * V[i + 1] + (u3 - u2) * d * m(i + 1);
}
/* how far somebody has to bend so that their head stays under y, their hips at h */
const heliStoop = (k, h, y) => clamp(acos(clamp((y - h) / (.80 * k), .2, 1)), .28, 1.2);
const dirY = a => [sin(a), 0, cos(a)], sideY = a => [cos(a), 0, -sin(a)];
/* hanging on the rope at r (heliRise): both hands on it, the legs hang and swing a little */
function heliHang_(e, r, H, t) {
  const k = r.k, F = {p: H.p, R: rotYXZ(H.yaw, 0, 0)}, loc = v => m3v(m3t(F.R), sub(v, H.p)), y = r.yaw - H.yaw, fw = dirY(y), lf = sideY(y), p = loc(r.p0 || r.p), up = smooth(0, 1.2, r.u * 20), sw = (i, a) => up * a * sin(t * 1.9 + i * 2.2 + (e.id % 5)), ax = r.p0 || r.p;
  const pel = add(p, [0, .93 * k, 0]), at = h => { const q = loc([r.rope[0], ax[1] + h * k, r.rope[1]]); return q }, l = (i, v) => madd(v, lf, (i ? -1 : 1) * .012);
  return {F, k, pel: madd(pel, fw, -.02 * k), yaw: y, pitch: .02 + sw(0, .03), pp: .5, roll: sw(1, .02), tw: 0, hy: .25 * sin(t * .6 + e.id) * up, hp: -.42 * up + .1, w: smooth(.1, 1, r.g),
    ft: [0, 1].map(i => ({an: add(pel, add(add(mul(lf, (i ? -1 : 1) * .085 * k), mul(fw, (i ? .03 : .10) * k + sw(i, .05))), [0, (i ? -.84 : -.79) * k, 0])), d: norm(add(fw, [0, -.9 * up, 0])), k: add(fw, mul(lf, i ? -.15 : .15))})),
    hd: [0, 1].map(i => ({p: l(i, at(i ? 1.98 : 1.76)), g: [0, 1, 0], k: add(mul(lf, i ? -.8 : .8), [fw[0] * .2, -.6, fw[2] * .2]), c: .97}))};
}
/* where the two feet stand on the cabin floor before the bench, z: the place */
const heliFeet = (i, k, z) => [HC.cab.sx + .47 * k, HC.cab.floor + .095 * k, z + (i ? .12 : -.12)];
/* on the bench: hands on their knees, looking about them and out at the door. q: how much of their own small movements there is */
function heliBench(e, H, n, t, q = 1) {
  const C = HC.cab, k = sizeOf(e), z = C.z[n], id = e.id % 7, b = sin(t * .31 + id), pi = .13 + q * (.05 + .05 * b), pel = [C.sx, C.seat + .105 * k, z], yaw = PI / 2 - TAU, fw = dirY(yaw), lf = sideY(yaw);
  return {F: {p: H.p, R: H.R}, k, pel, yaw, pitch: pi, pp: .4, roll: q * .03 * sin(t * .43 + id * 2) - H.roll * .35 * q, tw: q * .06 * b, hy: q * (.55 * sin(t * .37 + id * 1.7) * smooth(-.3, .5, sin(t * .21 + id))), hp: .04 + q * .10 * sin(t * .29 + id * 3), w: 1,
    ft: [0, 1].map(i => ({an: heliFeet(i, k, z), d: norm(madd(fw, lf, i ? -.16 : .16)), k: add([fw[0], .5, fw[2]], mul(lf, i ? -.1 : .1))})), hd: [0, 1].map(i => heliLap(e, k, pel, yaw, pi, i))};
}
/* a hand that rests on its own knee */
function heliLap(e, k, pel, yaw, pi, i) { const fw = dirY(yaw), lf = sideY(yaw), s = i ? -1 : 1, x = lerp(.27, .34, smooth(.1, .6, pi)) * k; return {p: add(pel, add(add(mul(fw, x), mul(lf, s * .115 * k)), [0, .115 * k, 0])), d: norm(add(fw, add(mul(lf, -s * .22), [0, -.25, 0]))), n: [fw[0] * -.15, -1, fw[2] * -.15], k: add(mul(lf, s), [-fw[0] * .5, -.35, -fw[2] * .5]), c: .25} }
/* in the open door, on its sill (the films at the end: 92a): the legs over the edge, a foot on the step under it or hanging in the wind, whoever sits by a side of the
   door holds on there; they look down over the forest, then to where the light comes from. z: where on the sill; wind: how fast it flies, 0..1 */
function heliSill(e, H, z, t, wind = 1) {
  const C = HC.cab, k = sizeOf(e), id = e.id % 7, b = sin(t * .47 + id * 1.3), yaw = PI / 2 + .10 * (id % 3 - 1), fw = dirY(yaw), lf = sideY(yaw), pel = [C.sill - .25 * k, C.floor + .105 * k, z], on = smooth(2.5, 6, t), pi = .10 + .10 * (1 - on) + .03 * b, hip = pel[1] - .03 * k, leg = .41 * k + .067 * k;
  const ft = [0, 1].map(i => { const s = i ? -1 : 1, up = (id + i) % 2, kx = pel[0] + .425 * k, low = hip - leg, reach = C.step[1] + .095 * k, side = z - s * (.10 + .03 * up) * k;
    /* (who is too short for the step lets both hang; the air takes them back) */
    const free = [kx + .01 + .035 * sin(t * 1.7 + i * 2 + id), max(low + .05, reach + .05), side - wind * (.05 + .025 * sin(t * 2.3 + i + id))], stood = [C.step[0] - .05 * k, reach, side]; return up && low < reach + .06 ? {an: stood, d: fw, k: [fw[0], .9, fw[2]]} : {an: free, d: norm(add(fw, [0, -.35, -.25 * wind])), k: [fw[0], .9, fw[2]]} });
  const hd = [0, 1].map(i => { if (i && C.door[1] - z < .5) return {p: [1.345, pel[1] + .48 * k, 1.245], g: [0, 1, 0], k: [.3, -.8, .2], c: .97}; if (!i && z - C.door[0] < .5) return {p: [heliSide(-.3) + .01, pel[1] + .46 * k, C.door[0] + .01], g: [0, 1, 0], k: [.3, -.8, -.2], c: .97};
    return (id + i) % 3 ? heliLap(e, k, pel, yaw, pi, i) : {p: [pel[0] + .12, C.floor + .03, z + (i ? .27 : -.27) * k], d: norm([.8, -.3, i ? .3 : -.3]), n: [0, -1, 0], k: [-.4, .1, i ? 1 : -1], c: .3} });
  return {F: {p: H.p, R: H.R}, k, pel, yaw, pitch: pi, pp: .5, roll: -H.roll * .4 + .02 * b, tw: -.10 * on + .04 * b, hy: lerp(.25 * sin(t * .5 + id), -.55 + .22 * sin(t * .6 + id * 2), on), hp: lerp(.34, .02, on) + .06 * b, w: 1, ft, hd};
}
/* in at the door, r.s seconds after they reached it (HR.in in all), to place n: they swing their legs up, a foot finds the sill, a hand the bar beside the door, the other
   the rail under the roof; stooped over the floor, step by step, and round and down onto the bench */
function heliIn(e, r, H, n) {
  const C = HC.cab, k = r.k, s = r.s, zs = C.z[n], fl = C.floor, hz = HC.hook[2], t = G.t, tl = smooth(0, .5, s), F = {p: H.p, R: rotYXZ(H.yaw, H.pitch * tl, H.roll * tl)}, T = HWAY.P, mid = v => lerp(hz, zs, v);
  const R0 = heliHang_(e, r, H, t), p0 = R0.pel, X = [p0[0], 1.70, 1.42, 1.0, .46, -.06, -.50, C.sx], kk = k > 1 ? 1 + (k - 1) * .2 : k, hh = .70 * kk, Y = [p0[1], fl + .58 * kk, fl + .64 * kk, fl + hh, fl + hh, fl + hh * .97, fl + .60 * kk, C.seat + .105 * k], Z = [p0[2], hz + .02, hz + .02, hz - .02, mid(.35), mid(.82), zs, zs];
  const pos = s => [X, Y, Z].map(V => heliKey(T, V, s)), yaw = s => heliKey(T, HWAY.yaw, s), pel = pos(s), y = yaw(s), fw = dirY(y), lf = sideY(y), lean = heliStoop(k, pel[1], lerp(C.roof, C.door[2], smooth(-.1, .9, pel[0])) - .05), B = heliBench(e, H, n, t, smooth(1.9, HR.in, s));
  const pitch = heliKey(T, HWAY.pitch.map((v, i) => i > 1 && i < 6 ? v * lean : v), s), last = smooth(2.1, HR.in, s);
  /* the steps: [from, to, place, which way the toes point]; the foot they have goes first */
  const home = (i, s) => { const p = pos(s), a = yaw(s), l = sideY(a), f = dirY(a); return [[p[0] + (l[0] * (i ? -.11 : .11) + f[0] * .06) * k, fl + .095 * k, p[2] + (l[2] * (i ? -.11 : .11) + f[2] * .06) * k], f] }, a1 = okL(e, 2) || !okL(e, 3) ? 0 : 1, W = [-1, 0, 0], E = [1, 0, 0];
  const ST = [[[.10, .50, [C.sill - .06, fl + .095 * k, hz + (a1 ? -.13 : .13)], W], [.98, 1.26, ...home(a1, 1.36)], [1.50, 1.76, ...home(a1, 1.9)], [2.0, 2.28]], [[.66, .96, [C.sill - .38, fl + .095 * k, hz + (a1 ? .14 : -.14)], W], [1.24, 1.52, ...home(1 - a1, 1.64)], [1.76, 2.04]]];
  /* (a foot that has not found anything yet hangs behind, drawn up clear of the step) */
  const trail = a => [a[0] + (pel[0] - X[0]) * .55, max(a[1] + pel[1] - Y[0], lerp(a[1], C.step[1] + .33, smooth(.05, .42, s))), a[2]];
  const ft = [0, 1].map(i => {
    const L = ST[i == a1 ? 0 : 1]; let a = R0.ft[i].an, d = R0.ft[i].d, an = madd(a, [1, 0, 0], pel[0] - X[0]), dd = d, li = 0; if (s < L[0][0]) an = trail(a);
    let from = an, fd = d, first = 1; for (const st of L) { const to = st[2] || heliFeet(i, k, zs), td = st[3] || B.ft[i].d; if (s < st[0]) break; const u = smooth(st[0], st[1], s), uy = first ? smooth(st[0], lerp(st[0], st[1], .68), s) : u, ux = first ? smooth(lerp(st[0], st[1], .25), st[1], s) : u/* (up over the edge first, then in) */, o = first ? trail(a) : from; an = [lerp(o[0], to[0], ux), lerp(o[1], to[1], uy), lerp(o[2], to[2], ux)]; dd = norm(mix3(fd, td, u)); li = sin(u * PI) * (first ? .05 : .09); from = to; fd = td; first = 0 }
    return {an: add(an, [0, li, 0]), d: norm(add(dd, [0, -li * 3, 0])), k: add(add(fw, mul(lf, i ? -.15 : .15)), [0, .5 * max(smooth(.5, .1, s) * smooth(0, .1, s), last), 0])};
  });
  /* the hands: who has only one goes from the rope to the bar or the rail with that */
  const bar = {p: [1.345, clamp(pel[1] + .36 * k, -.22, .30), 1.245], g: [0, 1, 0], k: [.35, -.7, .5], c: .97}, rail = {p: [.80, .60, hz - .12 - .35 * smooth(1.0, 1.6, s)], g: [0, 0, 1], k: [.3, -.6, -.7], c: .97};
  const rest = i => { const q = heliLap(e, k, pel, y, pitch, i); return {...q, p: add(q.p, mul([-fw[0] * .02, .10, -fw[2] * .02], k * (1 - last)))} };
  const hd = [0, 1].map(i => {
    const A = {...R0.hd[i]}, w = i ? rail : bar, v0 = i ? .74 : .42, v1 = i ? 1.02 : .74, o0 = i ? 1.44 : .98, o1 = i ? 1.90 : 1.50, u = smooth(v0, v1, s), o = smooth(o0, o1, s), b = rest(i); if (o >= 1) return b;
    A.p = add(A.p, [0, min(0, pel[1] - Y[0]) * .95 - .04 * smooth(0, .3, s), 0]);   // (the hands slide down the rope as the hips swing under it)
    const g = u < 1 ? {p: madd(mix3(A.p, w.p, u), [0, 0, 1], (i ? -.06 : .06) * sin(u * PI)), g: norm(mix3(A.g, w.g, u)), k: mix3(A.k, w.k, u), c: lerp(.97, .12, sin(u * PI))} : w; if (o <= 0) return g;
    return {p: add(mix3(g.p, b.p, o), mul(add(fw, mul(lf, i ? -.5 : .5)), .12 * sin(o * PI))), d: b.d, n: b.n, k: mix3(g.k, b.k, o), c: lerp(.97, .25, smooth(0, .3, o)), g: g.g, mg: o};
  });
  const V = (a, b) => lerp(a, b, last); return {F, k, pel, yaw: y, pitch: V(pitch, B.pitch), pp: .55 - .15 * last, roll: V(0, B.roll), tw: V(.22 * smooth(.3, .6, s) * smooth(1.2, .8, s), B.tw), hy: V(-.1 * smooth(.9, 1.5, s), B.hy), hp: V(lerp(-.30, .05 - .35 * pitch, smooth(0, .5, s)), B.hp), w: 1, ft, hd};
}
/* the bones of it. (11-rig has posed them as if they stood there: only the face, the breath and the fingers' own movements stay from that) */
Rig.prototype.heliSet = function (e, S) {
  const J = this.J, k = this.k || 1, iv = 1 / k, O = this.B, B0 = S.w < 1 ? new Float32Array(O) : null, P0 = this.w, P = {...P0}, R0 = S.F.R, W = v => mul(add(S.F.p, m3v(R0, v)), iv), D = v => norm(m3v(R0, v)), Y = S.yaw, br = (this.bre || 0) * .01;
  const Rp = m3m(R0, rotYXZ(Y, S.pitch * S.pp, S.roll)), Rs = m3m(R0, rotYXZ(Y + S.tw * .5, S.pitch * (S.pp + 1) / 2, S.roll * .7)), Rc = m3m(R0, rotYXZ(Y + S.tw, S.pitch + br, S.roll * .5)), Rn = m3m(R0, rotYXZ(Y + S.tw + S.hy * .45, lerp(S.pitch, S.hp, .5), S.roll * .2)), Rh = m3m(R0, rotYXZ(Y + S.tw + S.hy * .9, S.hp, 0));
  const rel = (o, R, a, b) => add(o, m3v(R, sub(J[b], J[a]))); P.pel = W(S.pel); P.spi = rel(P.pel, Rp, 'pel', 'spi'); P.che = rel(P.spi, Rs, 'spi', 'che'); P.nec = rel(P.che, Rc, 'che', 'nec'); P.hea = rel(P.nec, Rn, 'nec', 'hea');
  Object.assign(P, {Rc, Rh, Rp, fw: D(dirY(Y)), lf: D(sideY(Y))}); this.tuR = null; const KB = this.kb; this.kb = this.hkb || (this.hkb = [null, null, null, null]); const dt = this.rdt || 0, pole_ = (i, a, b, p) => this.kneeTurn(i, a, b, p, dt, !(this.hpK >= .99));
  for (const [i, R, j] of [[0, Rp, 'pel'], [1, Rs, 'spi'], [2, Rc, 'che'], [3, Rn, 'nec'], [4, Rh, 'hea']]) this.set(i, R, J[j], P[j]);
  const JP = J.jaw || [0, J.hea[1] - .025, J.hea[2]]; this.set(17, m3m(Rh, rotYXZ(0, clamp(this.mo || 0) * .42, 0)), JP, add(P.hea, m3v(Rh, sub(JP, J.hea))));
  for (let i = 0; i < 2; i++) {
    const s = i ? 'R' : 'L', f = S.ft[i], d = D(f.d), hip = rel(P.pel, Rp, 'pel', 'hi' + s), pole = pole_(i, hip, W(f.an), D(f.k)), [kn, an] = softIk(hip, W(f.an), this.l[2], this.l[3], pole, 1), u = norm(sub(an, hip)), kp = norm(madd(pole, u, -dot(pole, u)));
    /* (the foot: its ball lies as far before the ankle and under it as it does standing) */
    const up = norm(madd(m3v(R0, [0, 1, 0]), d, -dot(m3v(R0, [0, 1, 0]), d))), ba = add(an, add(mul(d, .135), mul(up, -.067)));
    this.kneeSet(i, hip, an, kn); P['hi' + s] = hip; P['kn' + s] = kn; P['an' + s] = an; P['ba' + s] = ba; P['up' + s] = up; this.limb(i ? 14 : 11, hip, kn, kp); this.limb(i ? 15 : 12, kn, an, kp); this.limb(i ? 16 : 13, an, ba, up);
  }
  for (let i = 0; i < 2; i++) {
    const s = i ? 'R' : 'L', h = S.hd[i], sh = rel(P.che, Rc, 'che', 'sh' + s), T = W(h.p), pole = D(h.k), rest = sub(J['ha' + s], J['wr' + s]), g = h.g && D(h.g), on = h.g ? gripAt(rest, i, {r: .018}) : madd(rest, palmN(i), .012), open = h.d && m3m(basis(D(h.d), D(h.n)), m3t(basis(handDir(i), palmN(i))));
    let fd = norm(sub(T, sh)), R = null, el, wr; const turn = () => { const a = g && m3m(basis(g, fd), i ? this.hbR : this.hb); R = !a ? open : !open ? a : turnBy(a, open, h.mg ?? 1) };
    for (let n = 0; n < 3; n++) { turn(); const q = sub(T, m3v(R, on)); [el, wr] = softIk(sh, q, this.l[0], this.l[1], n < 2 ? pole : pole_(i + 2, sh, q, pole)); fd = norm(sub(wr, el)) }
    turn(); this.kneeSet(i + 2, sh, wr, el); P['sh' + s] = sh; P['el' + s] = el; P['wr' + s] = wr; this.limb(i ? 8 : 5, sh, el, m3v(Rc, [0, 0, 1])); this.set(i ? 10 : 7, R, J['wr' + s], wr); this.foreTwist(i, el, wr, Rc); P['ha' + s] = add(wr, m3v(R, rest)); P['gr' + s] = g || [0, 1, 0]; P['hR' + s] = R; this.fcSet(i, h.c, .1);
  }
  this.kb = KB; this.fingers(e, 0); for (let q = 0; q < BN * 16; q++) if (q % 16 != 15) O[q] *= k;
  this.headS(this.hs ?? 1, mul(P.hea, k)); for (const q of ['pel', 'spi', 'che', 'nec', 'hea', ...['L', 'R'].flatMap(s => ['hi', 'kn', 'an', 'ba', 'sh', 'el', 'wr', 'ha'].map(n => n + s))]) P[q] = mul(P[q], k);
  if (B0) { for (let q = 0; q < BN * 16; q++) O[q] = lerp(B0[q], O[q], S.w); for (const q in P) if (Array.isArray(P[q]) && P[q].length == 3 && P0[q] && P0[q].length == 3) P[q] = mix3(P0[q], P[q], S.w) }
  this.W = P; this.hpK = S.w;
};
/* who is up there is posed from here; whoever lets go of the rope goes over into the fall within a moment */
{ const f = Rig.prototype.update; Rig.prototype.update = function (e, dt, G_) {
  const S = this.mon ? null : heliFig(e); if (!S && !(this.hpK > 0)) return f.call(this, e, dt, G_); const B = !S && new Float32Array(this.B), k = S ? 0 : this.hpK -= dt / .22; f.call(this, e, dt, G_);
  if (S) { if (S.w > 0) this.heliSet(e, S) } else if (k > 0 && !this.rag && dist(e.pos, [B[12], e.pos[1], B[14]]) < 3) { for (let q = 0; q < BN * 16; q++) this.B[q] = lerp(this.B[q], B[q], k) } else this.hpK = 0;
} }
/* the figure of somebody now: on the rope, going in, aboard, or in a film (e.hfig: 92a); null: on their own feet */
function heliFig(e) {
  if (e.hfig) { if (G.phase == 'rise') return e.hfig(); e.hfig = null } if (e.hab) return heliBench(e, e.hab.H, e.hab.i, G.t); if (!(e.hng > 0)) return null;
  const x = heliUp(e), r = x && heliRise(x, G.t), H = r && heliAt(G.t); return !H ? null : r.in > 0 ? heliIn(e, r, H, max(0, heliSeat(e))) : heliHang_(e, r, H, G.t);
}

/* far enough up that whoever watches them looks for somebody else (85 specList) */
const heliHigh = e => { const x = heliUp(e), r = x && heliRise(x, G.t); return !!(r && r.u > .45) };
/* your own ride is on the screen: no buttons over it (85: body.cine) */
const heliOwn = () => { const me = G.me; return !!(me && !me.mon && RV.id === me.id && RV.md === G.md && G.phase == 'play' && !RV.skip && (me.hng != null && heliUp(me) || RV.end > G.t)) };
/* you skipped your own ride and the others are on the screen, though you are not up yet (85 draw, specList, useDown; 86 hud; 92d watching) */
const rideLeft = () => { const me = G.me; return !!(me && !me.mon && RV.left && RV.skip && RV.id === me.id && RV.md === G.md && G.phase == 'play' && !me.out && !G.winner && heliUp(me)) };
/* the best side to see it from: room for the camera at the foot of the rope and straight up from there, nothing before them */
function rideSide(f, y0, hk, up_, smoke) {
  const a = add(f, [0, 1.2, 0]); let best = y0, bs = -1e9, up = 0;
  for (let k = 0; k < 20; k++) {
    const y = y0 + k * TAU / 20, o = [sin(y), 0, cos(y)], c = madd(a, o, 5.4); c[1] = max(terrainH(c[0], c[2]) + .8, a[1] - .1);
    const r = sweep(a, c, .25), v = r > .98 ? sweep(c, add(c, [0, up_, 0]), .4) * up_ : 0, s1 = r > .98 ? sweep(c, add(f, [0, 8, 0]), .1) + sweep(c, add(f, [0, 15, 0]), .1) : 0;
    /* on the open side of the rope, away from the helicopter; the flares and their smoke not in between */
    let s = r * 6 + v / up_ * 5 + s1 * 1.5 - abs(wrapA(y - y0)) * .2 + 1.6 * (o[0] * hk[0] + o[2] * hk[1]) - max(0, o[0] * smoke[0] + o[2] * smoke[1]) * 2 - (structAt(c[0], c[2]) ? 3 : 0);
    for (const e of G.ents) if (e !== G.me && !e.out && alive(e)) { const d = hypot(e.pos[0] - c[0], e.pos[2] - c[2]); if (d < 1.6) s -= 3 }
    if (s > bs) { bs = s; best = y; up = v; RV.len = max(1.2, r * 5.4 - .1) }
  }
  RV.free = up; return best;
}
/* the picture while you are drawn up, and for a moment after: {cam, D, fov, fade}, or null (85 draw) */
function heliView(dt) {
  const me = G.me; if (!me || me.mon || G.phase != 'play') { RV.id = null; return null }
  const x = heliUp(me), h = G.md && G.md.hl;
  if (x && (RV.id !== me.id || RV.t !== x[1] && RV.md !== G.md || RV.off)) {   // it begins
    const f = heliPlace(h.i).f, y = CAMV.pos ? atan2(CAMV.pos[0] - f[0], CAMV.pos[2] - f[2]) : 0;
    Object.assign(RV, {id: me.id, md: G.md, t: x[1], skip: 0, end: 0, off: 0, f, dy: 0, t0: T0, said: 0}); const R = heliAt(G.t), T_ = heliW(R, HC.hook), hd = [T_[0] - R.p[0], T_[2] - R.p[2]], hl = hypot(...hd) || 1, P_ = heliStage().T[heliFlares(f)[0]].p, sm = [P_[0] - f[0], P_[2] - f[2]], sl = hypot(...sm) || 1;
    RV.top = max(6, T_[1] - f[1] - 2.4); RV.y = rideSide(f, y, hd.map(v => v / hl), RV.top, sl > .5 ? sm.map(v => v / sl) : [0, 0]); const o = [sin(RV.y), 0, cos(RV.y)], c = madd(f, o, RV.len); RV.base = [c[0], max(terrainH(c[0], c[2]) + .8, f[1] + 1.1), c[2]]; RV.cam = null;
    IN.d = {}; IN.e = {}; handsOff && handsOff(1);
  }
  if (RV.id !== me.id || RV.md !== G.md) return null;
  if (!x && !me.out) { RV.off = 1; if (RV.cam) CAMV.bp = null; RV.id = null; return null }        // off the rope again: back in your own body
  if (me.out && !RV.end) { RV.end = G.t + 2.6; RV.t1 = G.t }
  if (me.out && !RV.said && G.t > RV.t1 + .3) { RV.said = 1; if (!G.winner) say('You made it out.', 5) }
  const H = heliAt(G.t), last = G.winner || !specList().length;
  if (me.out && (RV.skip || G.t > RV.end) && !last) { if (!RV.left) { RV.left = 1; OC.on = 0; OC.who = null; CAMV.bp = null; OC.blink = .35 } return null }
  if (RV.skip && !me.out && specList().some(e => e !== me && !e.mon && alive(e))) { if (!RV.left) { RV.left = 1; OC.on = 0; OC.who = null; CAMV.bp = null; OC.blink = .35 } return null }
  RV.left = 0;
  /* up with them, as far as there is room between the branches, and looking up after them from there */
  const s = me.out ? H ? heliW(H, [.2, -.25, .3]) : add(RV.cam || RV.base, RV.D ? mul(RV.D, 20) : [0, 10, 5]) : add(me.pos, [0, 1.15 + .5 * smooth(0, 3, me.pos[1] - RV.f[1]), 0]), up = me.pos[1] - RV.f[1];
  if (!me.out) RV.dy = damp(RV.dy, clamp(up - .25, 0, max(0, RV.free - .8)), 5, dt);
  const cam = add(RV.base, [0, RV.dy, 0]), D = norm(sub(s, cam)); RV.D = RV.D && RV.cam ? norm(mix3(RV.D, D, 1 - exp(-7 * dt))) : D; RV.cam = cam;
  const far = dist(s, cam); const door = smooth(2.5, .3, RV.top + 2.4 - up - 1)/* (they are at the door, and in) */; RV.fov = lerp(lerp(.52, .41, me.out ? 1 : door), .30, smooth(7.5, 34, far));
  for (const q of G.ents) q.fpv = 0; CAMV.hide = null; CAMV.nearR = 2.4; OC.on = 0; if (!me.out) CAMV.see = {p: [...s, 1.7], k: [.4, 0, RV.f[1] + .3], lie: null, meter: 0};   // (the branches between part)
  const others = specList().some(e => e !== me && !e.mon && alive(e)); skipBtn(!me.out && !RV.skip && T0 - RV.t0 > .8/* (a button that was down already does not skip it) */ && (solo() || others) && !paused, () => { if (G.host && solo()) heliHurry(me); else RV.skip = 1 });
  if (me.out) CAMV.who = me.id;   // (it is still you one sees: nobody else's name under it, 92d)
  const fade = me.out && !last ? smooth(RV.end, RV.end - .6, G.t) : smooth(0, .3, T0 - RV.t0) * .7 + .3;
  return {cam, D: RV.D, fov: RV.fov, fade};
}
/* (the button goes when the ride is over, however it ended) */
function heliSkipOff() {
  heliHome(); if (RV.btn && !heliOwn() && G.phase == 'play') { RV.btn = 0; skipBtn(false) } else if (heliOwn()) RV.btn = 1 }
