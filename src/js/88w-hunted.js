/* ===== Animals can be hurt and killed (owner messages 476, 477) =====
   Fine, hurt or dead. Whatever a person has does it: a shot, a blow, a thrown thing, a flare; and a monster's claws, hands, smash, dive or
   charge. Hurt, it runs off slower, drips, and keeps going. Dead, it drops on its side and stays: heavy, but a thing that can be shoved.
   How much life each of a group has left stands in the group's record (34: g.hp, only once one is hurt), so everybody sees the same and a
   late join or a change of host goes on from it. The dead are a list of their own (WIL.dg), lying where the host said. Host: wilHurt,
   wilShove; every page: wilDie, wilMoved, wilLieRigs. Only the four kinds that walk: birds, bats, fish and frogs just get away. */
const WILIFE = {deer: 60, fox: 26, coon: 30, rabbit: 6}, WIMASS = {deer: 1, fox: .3, coon: .32, rabbit: .14};
const wilFull = q => WILIFE[q.c.k] * (q.c.sex == 'fawn' ? .5 : 1), wilN = q => WILD_SP[q.c.k].nk[0][1] * q.c.sc * (q.c.sex == 'fawn' ? .8 : 1);   // (its height at the withers, nearly)
const wilBag = () => WIL.dg || (WIL.dg = {awake: 1, lie: 1, i: -1, g: null, an: []}), wilShown = () => WIL.dg ? [...WIL.g, WIL.dg] : WIL.g;
const wilAny = f => { for (const g of WIL.g) if (g && g.awake) for (const q of g.an) if (q.ok && !q.gone) f(q, g); if (WIL.dg) for (const q of WIL.dg.an) f(q, null) };
/* its body as lines with a thickness: [from, to, radius, is it the head] */
function wilBones(q) {
  const o = q.o, n = wilN(q), s = sin(o.yaw), c = cos(o.yaw), y = q.lie ? wilLieY(q) : terrainH(o.x, o.z), at = (z, h) => [o.x + s * z * n, y + h * n, o.z + c * z * n], R = max(.1, .27 * n);
  if (q.lie) return [[at(-.55, .22), at(.5, .22), max(.12, .26 * n), 0]];
  return [[at(-.52, .84), at(.42, .84), R, 0], o.act == 'graze' ? [at(.5, .7), at(.95, .2), .13 * n + .03, 1] : [at(.45, 1), at(.8, 1.5), .13 * n + .03, 1]];
}
/* the first animal a straight way from o along d goes through, nearer than T: {q, g, t, p, hd} */
function wilRay(o, d, T, pad = 0) {
  if (!WIL.s) return null; let b = null, bt = T;
  wilAny((q, g) => {
    const x = q.o.x - o[0], z = q.o.z - o[2], a = x * d[0] + z * d[2]; if (a < -2 || x * x + z * z > (T + 2) * (T + 2) || abs(x * d[2] - z * d[0]) > 2.2 + pad * 2) return;
    for (const [A, B, r, hd] of wilBones(q)) { const [e, t] = raySeg(o, d, A, B); if (e < r + pad && t > .05 && t < bt) { bt = t; b = {q, g, t, p: madd(o, d, max(0, t - r * .7)), hd} } }
  }); return b;
}
/* the nearest one within R of p (to its body, not its middle), in front (f, c: how nearly ahead) */
function wilBy(p, R, f, c = .5, dead = 1) {
  if (!WIL.s) return null; let b = null, bd = 99;
  wilAny((q, g) => {
    if (q.lie && !dead || hypot(q.o.x - p[0], q.o.z - p[2]) > R + 1.5) return; const B = wilBones(q)[0]; let P = B[0], D = 99; for (let i = 0; i <= 4; i++) { const u = mix3(B[0], B[1], i / 4), e = hypot(u[0] - p[0], u[2] - p[2]); if (e < D) { D = e; P = u } }
    D -= B[2]; const sc = D + (q.lie ? .3 : 0)/* rather a living one */; if (D > R || sc > bd || abs(P[1] - p[1]) > 2.4) return; const h = hypot(P[0] - p[0], P[2] - p[2]);
    if (f && h > .6 && ((P[0] - p[0]) * f[0] + (P[2] - p[2]) * f[2]) / h < c) return; bd = sc; b = {q, g, t: h, p: P, hd: 0};
  }); return b;
}

/* ---------- the host ---------- */
/* struck: d of its life, by whom, which way. Somebody who strikes a dead one only shoves it */
function wilHurt(a, d, by, dir, push = 1) {
  if (!G.host || G.phase != 'play' || !a) return false; const q = a.q, g = a.g; emit('burst', {p: v3r(a.p), n: clamp(d / 60, .35, 1.3)});
  if (q.lie) { wilShove(q, dir, clamp(d / 70, .3, 1.3) * push); return true }
  if (q.gone || !q.ok) return false; if (a.hd) d *= 2;
  const hp = g.hp = g.hp ? [...g.hp] : g.an.map(wilFull), left = hp[q.a] = max(0, round(hp[q.a] - max(1, d))), o = q.o, P = [o.x, terrainH(o.x, o.z), o.z];
  emit('blood', {p: P, r: left ? .12 : .3 * (.4 + WIMASS[q.c.k])});
  if (!left) {
    const v = o.v || 0, s = sin(o.yaw), c = cos(o.yaw), dx = dir ? dir[0] : 0, dz = dir ? dir[2] : 0, k = push * clamp(d / 60, .4, 1.6) * .35 / max(.3, WIMASS[q.c.k]), V = [s * v * .55 + dx * k, c * v * .55 + dz * k], e = wilEnd(q, V);
    /* over to the side it was struck towards */
    emit('wk', {i: g.i, a: q.a, t: r2(G.t), p: [r2(o.x), r2(o.z)], y: r2(o.yaw), e, s: dx * c - dz * s < 0 ? -1 : 1}); G.wilK = (G.wilK || 0) + 1;
  } else { emit('snd', {n: q.c.k == 'fox' ? 'fox' : q.c.k == 'coon' ? 'chitter' : 'deerhurt', p: P, v: q.c.k == 'rabbit' ? .4 : .8}); (WIL.dp || (WIL.dp = [])).push({i: g.i, a: q.a, n: 6, t: G.t + .7}) }
  /* whoever is left runs, the hurt one with them */
  const an = g.an.filter(x => !x.gone && g.hp[x.a] > 0), b = by && by.pos || a.p; if (an.length) wilRun(g, an, [an[0].o.x - b[0], an[0].o.z - b[2]], by, null);
  return true;
}
/* how far a dead one slides, pushed at V (m/s): it is heavy and the ground is rough; trunks, walls and deep water stop it, a steep slope does not */
function wilEnd(q, V) {
  let x = q.o.x, z = q.o.z; const n = wilN(q), sp = min(9, hypot(V[0], V[1])), L = sp * sp / (2 * 9.8 * .75), r = max(.15, .3 * n); let dx = V[0] / (sp || 1), dz = V[1] / (sp || 1);
  const free = (X, Z) => { let ok = !worldAvoid(X, Z); wilSolids(X, Z, r, (a, b, R) => { const D = hypot(a - X, b - Z); if (D < R + r && D < hypot(a - x, b - z)) ok = false }); if (ok) { const c = collide([X, terrainH(X, Z) + .3, Z], r); if (collide.n && hypot(c[0] - X, c[2] - Z) > .02) ok = false } return ok };
  for (let s = 0; s < L; s += .2) { const X = x + dx * .2, Z = z + dz * .2; if (!free(X, Z)) break; x = X; z = Z }
  for (let i = 0; i < 40; i++) { const gx = terrainH(x + .5, z) - terrainH(x - .5, z), gz = terrainH(x, z + .5) - terrainH(x, z - .5), g = hypot(gx, gz); if (g < .8) break; const X = x - gx / g * .25, Z = z - gz / g * .25; if (!free(X, Z)) break; x = X; z = Z }
  return [r2(x), r2(z)];
}
/* a dead one is a thing like any other: it goes when something goes at it. k: how hard (1: a good kick at a deer's weight) */
function wilShove(q, dir, k) {
  if (!G.host || !dir || q.shT > G.t) return; q.shT = G.t + .22; const u = hypot(dir[0], dir[2]) || 1, v = min(7.5, 2.2 * k / sqrt(WIMASS[q.c.k])), e = wilEnd(q, [dir[0] / u * v, dir[2] / u * v]);
  if (hypot(e[0] - q.o.x, e[1] - q.o.z) > .03) emit('wm', {k: q.n, p: [r2(q.o.x), r2(q.o.z)], e, t: r2(G.t), y: r2(.35 * (random() - .5) * min(1.5, k))});
}
/* whoever runs into one: a monster at speed kills it and throws the dead about; a person's foot moves the small ones */
function wilWorld() {
  if (!G.host || G.phase != 'play' || !WIL.s) return;
  for (const e of G.ents) {
    if (!alive(e) || e.state != 'ok') continue; const v = hypot(e.vel[0], e.vel[2]); if (v < (e.mon ? 1.5 : 2)) continue; const a = wilBy(e.pos, e.mon ? .55 : .25, [e.vel[0] / v, 0, e.vel[2] / v], .3); if (!a) continue;
    if (!a.q.lie) { if (e.mon && v > 6.5) wilHurt(a, 200, e, [e.vel[0] / v, 0, e.vel[2] / v], 1.5) } else if (e.mon || WIMASS[a.q.c.k] < .5) wilShove(a.q, e.vel, e.mon ? .25 + v * .09 : v * .05);
  }
  /* a hurt one leaves drops for whoever follows it */
  for (const D of WIL.dp || []) { if (D.t > G.t) continue; const g = WIL.g[D.i], q = g && g.an[D.a]; if (!q || q.gone || !q.ok || !g.hp) { D.n = 0; continue } D.t = G.t + 1.4; D.n--; emit('blood', {p: [q.o.x, terrainH(q.o.x, q.o.z), q.o.z], r: .07}) }
  if (WIL.dp) WIL.dp = WIL.dp.filter(d => d.n > 0);
}
/* a monster's blows: what it sweeps, seizes, smashes or lands on */
{ const f = swipeStep; swipeStep = (m, a) => { f(m, a); if (a.wn || a.t < .3 || a.t > .58 || !WIL.s) return; const d = dirOf(m.yaw), w = wilBy(m.pos, MC.rake - .1, d, .35); if (w && !wallCut(add(m.pos, [0, 1.4, 0]), w.p)) { a.wn = a.hit = 1; m.hs = .06; emit('snd', {n: 'thud', p: w.p, v: .8}); wilHurt(w, 90, m, add(d, mul([d[2], 0, -d[0]], a.v == 2 ? -.6 : .6)), 1.6) } } }
{ const f = grabStep; grabStep = (m, a) => { if (!a.hit && a.tg == null && a.t >= .36 && WIL.s) { const d = dirOf(m.yaw), w = wilBy(m.pos, MC.grabReach, d, .5); if (w && !wallCut(add(m.pos, [0, 1.4, 0]), w.p)) { a.hit = 1; emit('snd', {n: w.q.lie ? 'rustle' : 'crunch', p: w.p, v: .9}); wilHurt(w, 200, m, d, 1); return } } return f(m, a) } }
{ const f = wilHear; wilHear = e => { f(e); if (!G.host || !WIL.s || e.type != 'smash' || e.id == null || !e.p) return; const m = G.ents.find(x => x.id == e.id); if (!m || !m.mon) return; for (let i = 0; i < 4; i++) { const w = wilBy(e.p, e.r * .7, null, 0, 0); if (!w) break; if (!wilHurt(w, 200, m, norm([w.q.o.x - e.p[0], 0, w.q.o.z - e.p[2]]), 1.4)) break } const w = wilBy(e.p, e.r * .7, null); if (w && w.q.lie) wilShove(w.q, [w.q.o.x - e.p[0], 0, w.q.o.z - e.p[2]], 1.2) } }
/* a person's blow, with no monster and nobody living in reach of it (before the body at their feet, 88o) */
{ const f = melee; melee = e => {
  const t = e.tool, k = t ? t.k : e.lt ? e.lt.k : 'none', W0 = WPN[k], W = e.anim.jab ? {...W0, d: W0.d * .3, r: W0.r * .7} : W0;
  if (WIL.s && !(e.anim.bad && random() < .45) && !meleePick(e, W)) { const d = dirOf(aimYaw(e)), a = wilBy(e.pos, W.r * reachOf(e) - .25, d, .6); if (a && !(a.q.lie && bodyPick(e, W)) && !wallCut(add(e.pos, [0, 1.2, 0]), a.p)) { emit('snd', {n: EDGED[k] ? 'stab' : 'thud', p: a.p}); wilHurt(a, W.d * 1.25 * strOf(e) * (e.anim.bad ? .6 : 1), e, d, .7); return } }
  return f(e) } }

/* ---------- every page ---------- */
function wilLay(r) {
  const [i, a, x, z, y, s, t, ex, ez, n] = r, c = WILS[i] && wilCast(i)[a]; if (!c || ![x, z, y, t, ex, ez].every(fin)) return null; const D = wilBag();
  const q = {c, a, i, n: n ?? D.an.length, lie: 1, ok: true, t0: t, s: s < 0 ? -1 : 1, yaw: y, mv: {p: [x, z], e: [ex, ez], t}, o: {x: ex, z: ez, yaw: y, v: 0, act: 'dead', leg: null}, rig: null, d: 1e9}; D.an.push(q); if (D.an.length > 30) D.an.shift(); return q;
}
const wilLain = () => (WIL.dg ? WIL.dg.an : []).map(q => [q.i, q.a, r2(q.o.x), r2(q.o.z), r2(q.yaw), q.s, r2(q.t0), r2(q.mv.e[0]), r2(q.mv.e[1]), q.n]);
function wilDie(e) {
  wilFresh(); const g = WIL.g[e.i], q0 = g && g.an[e.a]; if (!g || !q0 || !Array.isArray(e.p) || !Array.isArray(e.e)) return; g.hp = g.hp ? [...g.hp] : g.an.map(wilFull); g.hp[e.a] = 0;
  const q = wilLay([e.i, e.a, e.p[0], e.p[1], e.y, e.s, e.t, e.e[0], e.e[1], WIL.dn = (WIL.dn || 0) + 1]); if (q) { q.rig = q0.rig; q.fresh = 1 } q0.gone = true; q0.ok = false; q0.rig = null;
}
function wilMoved(e) { const q = WIL.dg && WIL.dg.an.find(x => x.n == e.k); if (!q || !Array.isArray(e.p) || !Array.isArray(e.e)) return; q.mv = {p: e.p, e: e.e, t: e.t}; q.yaw += e.y || 0; q.o.yaw = q.yaw; q.still = 0 }
/* where it is now: it slides out, quick at first. And what it lies on: in water it floats, low */
function wilLieAt(q, t) { const m = q.mv, L = hypot(m.e[0] - m.p[0], m.e[1] - m.p[1]), T = max(.05, sqrt(2 * L / 7.3)), u = clamp((t - m.t) / T), k = 1 - (1 - u) * (1 - u); q.o.x = lerp(m.p[0], m.e[0], k); q.o.z = lerp(m.p[1], m.e[1], k); return u < 1 }
function wilLieY(q) { const x = q.o.x, z = q.o.z, h = terrainH(x, z), w = wilWet(x, z), D = .2 * wilN(q); return w > D ? h + w - D : h + .6 * snowQ(x, z) }
/* how warm it still is, like somebody dead (35-heat bodyWarm) */
const wilWarmth = q => q.lie ? exp(-max(0, G.t - q.t0 - 20) / 140) : 1;
/* its body: the legs give way, it goes over onto its side, and lies. Worked out while it falls or slides, and once more when it comes near */
function wilLieRigs(dt) {
  const D = WIL.dg; if (!D || !wilOn()) return; const cam = CAMV.pos || [0, 0, 0], t = max(G.t, wlfNow());
  for (const q of D.an) {
    const mv = wilLieAt(q, t), o = q.o; q.d = hypot(o.x - cam[0], o.z - cam[2]); if (!(q.d < WILD_FAR() + 15)) { q.rig = null; q.still = 0; continue }
    const age = t - q.t0, T = .34 + .24 * min(1, wilN(q)); if (q.still && !mv) continue; let n = 1, h = min(dt, .05);
    if (!q.rig || !q.rig.feet) { q.rig = new WildRig(q.c.k, {sc: q.c.sc, big: {...(WILD_BIG[q.c.sex] || {})}, leg: q.c.sex == 'fawn' ? 1.1 : 1, seed: q.i * 7 + q.a}); if (age > T) { n = 16; h = .08 } }
    const u = clamp(age / T), a = u * u; for (let i = 0; i < n; i++) wilLiePose(q, a, h);
    if (u >= 1 && !q.fell) { q.fell = 1; if (q.fresh) { const P = [o.x, wilLieY(q), o.z]; sfx('deerfall', P, .25 + .75 * WIMASS[q.c.k], {k: 'amb'}) } }
    if (age > T + .7 && !mv) q.still = 1;
  }
}
function wilLiePose(q, a, dt) {
  const R = q.rig, K = R.K, S = K.S, o = q.o, sc = R.sc, Y = wilLieY(q), s = sin(q.yaw), c = cos(q.yaw), up = smooth(0, .6, a), side = q.s;
  /* (drawn standing on level ground, its legs half folded and not two alike; then the whole of it is laid over) */
  const I = {x: o.x, z: o.z, yaw: q.yaw, v: 0, yr: 0, feed: .32 * a, alert: 0, flag: 0, chew: 0, look: null, gz: 0, gy: () => Y}; if (!R.feet) R.plant(I, Y, Y);
  [[S.f, 1, .30, .16], [S.f, -1, .20, .05], [S.h, 1, .17, -.04], [S.h, -1, .25, -.15]].forEach(([J, sd, li, fz], k) => { const tip = J[J.length - 1], f = R.feet[k], lx = tip[0] * sd * sc, lz = tip[2] * sc + fz * sc * K.k * up; f.sw = 0; f.u = 0; f.x = o.x + c * lx + s * lz; f.z = o.z - s * lx + c * lz; f.y = Y + li * sc * K.k * up });
  R.px = o.x; R.pz = o.z; R.gF = R.gH = Y; R.run = R.trot = 0; R.pit = 0; R.was = false; R.update(I, dt);
  const hb = K.root[1] * sc, hw = .155 * wilN(q) + .015, th = a * (PI / 2 - .05) * side, e = .6, nx = terrainH(o.x - e, o.z) - terrainH(o.x + e, o.z), nz = terrainH(o.x, o.z - e) - terrainH(o.x, o.z + e), W = wilWet(o.x, o.z) > .2 * wilN(q);
  const N = W ? [0, 1, 0] : norm([nx * a, 2 * e, nz * a]), f0 = [s, 0, c], X = norm(cross(N, f0)), F = cross(X, N), ct = cos(th), st = sin(th);
  /* level: x to its left hand, y up, z forward; then turned about z and set on the slope */
  const L0 = [c, 0, -s], ax = v => { const x = v[0] * L0[0] + v[2] * L0[2], y = v[1], z = v[0] * s + v[2] * c, x1 = x * ct + y * st, y1 = y * ct - x * st; return [X[0] * x1 + N[0] * y1 + F[0] * z, X[1] * x1 + N[1] * y1 + F[1] * z, X[2] * x1 + N[2] * y1 + F[2] * z] };
  const P = [o.x, Y + hb, o.z], d = hb * ct * (1 - .45 * up * (1 - a)) + hw * abs(st), P2 = madd([o.x, Y, o.z], N, d), B = R.B;
  for (let b = 0; b < B.length; b += 12) { for (let j = 0; j < 3; j++) { const v = ax([B[b + j], B[b + 4 + j], B[b + 8 + j]]); B[b + j] = v[0]; B[b + 4 + j] = v[1]; B[b + 8 + j] = v[2] } const p = add(P2, ax([B[b + 3] - P[0], B[b + 7] - P[1], B[b + 11] - P[2]])); B[b + 3] = p[0]; B[b + 7] = p[1]; B[b + 11] = p[2] }
  R.yb = 0;
}
{ const f = fxHook; fxHook = e => e.type == 'wk' ? wilDie(e) : e.type == 'wm' ? wilMoved(e) : f(e) }
{ const f = wilRigs; wilRigs = dt => { f(dt); fenced('dead animals', wilLieRigs, dt) } }
{ const f = wilTick; wilTick = dt => { f(dt); if (WIL.dg) for (const q of WIL.dg.an) wilLieAt(q, max(G.t, wlfNow())); if (wilOn()) wilWorld() } }
{ const f = wilApply; wilApply = s => { f(s); WIL.dg = null; if (s && Array.isArray(s.k)) for (const r of s.k.slice(-30)) if (Array.isArray(r)) { const q = wilLay(r); if (q) WIL.dn = max(WIL.dn || 0, q.n) } } }
