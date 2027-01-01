/* ===== An ending of its own for every way a night ends (owner messages 158, 159, 240) =====
   "When the game ends, just show whatever ended it." One table, FINALES: how it ended -> its scene. A scene is one to three shots
   that together fill the sunrise (92-cutscenes, RISEL seconds; the public game: shorter), each made of what is really there: who lived, who
   fell last and where, which way there is room. A shot is {d: seconds, cam(t, u, dt) -> {cam, aim | D, fov}, act(dt, t), foc, but: who moves}.
   Every scene tries several sides and distances and takes one only if the camera stands free the whole way (finFree); if none is good, or
   anything goes wrong, the plain sunrise is shown (lightSet, lightCam in 92-cutscenes), which works anywhere.
   Nothing here changes the night: people are put back where they were for the results (92, resScene).
   Each scene gets the night's result R and returns its shots, or null. */
const FINALES = {
  dawn: finMorning,     // people lived to see the morning: what hunted them goes, then they stand in the first light
  set: finMorning,      // every piece found (55f): the same
  time: finGone,        // the hunt is over and it lives: it goes, unharmed
  people: finKilled,    // it is dead: round the last one that fell, the living about it
  monster: finTaken,    // everybody is dead: over the last of them, then it goes
  esc: finFlown,        // out by helicopter: over the forest at first light (by car: finDriven)
  last: finLast,        // the last one standing, alone
  lost: finLost,        // nobody got out, or the cold had them all: what is left there
};
const finLen = R => R && R.md && R.md.m && G.setup && G.setup.pub ? 8 : RISEL;   // (a public game goes on to the next one)

/* ---------- where a camera can be ---------- */
/* is there room for the lens here: not in the ground, a trunk, a wall, a thing, the water */
function finRoom(p, r = .35) {
  const g = terrainH(p[0], p[2]) + snowQ(p[0], p[2]); if (p[1] < g + .3 || rimDist(p[0], p[2]) > -5) return false;
  const w = waterAt(p[0], p[2]); if (w != null && p[1] < w + .3) return false;
  return sweep(p, add(p, [0, .12, 0]), r) >= 1 && sweep(p, add(p, [.12, 0, 0]), r) >= 1;
}
/* free from p to what it looks at, and nobody (but those in no) standing in it or right before it */
function finFree(p, a, no = [], ents = G.ents) {
  if (!finRoom(p) || sweep(a, p, .22) < .96 || finGlare(p, a)) return false;
  for (const e of ents) if (e.pos && !e.out && !no.includes(e) && hypot(e.pos[0] - p[0], e.pos[2] - p[2]) < (e.mon ? 3 : 1.3) && abs(e.pos[1] - p[1]) < (e.mon ? 4 : 2.4)) return false;
  return true;
}
const finAt = (c, y, r, h) => { const p = [c[0] + sin(y) * r, 0, c[2] + cos(y) * r]; p[1] = max(c[1] + h, terrainH(p[0], p[2]) + snowQ(p[0], p[2]) + .5); return p };
const SUNWAY = atan2(1, .25);
/* the best arc round c: {y the middle, r, h}: all of it free over span radians (half each way). The sunrise behind them if that can be */
function finArc(c, R, h, span, no, want = SUNWAY + PI, near = .86) {
  for (const r of R) {
    let best = null, bs = -1e9;
    for (let k = 0; k < 24; k++) {
      const y = want + k * TAU / 24; let all = 1; for (const j of [0, -.5, .5, -.25, .25, -.38, .38, -.12, .12]) if (!finFree(finAt(c, y + j * span, r, h), c, no) || !finFree(finAt(c, y + j * span, r * near, h), c, no)) { all = 0; break }
      const s = all ? cos(y - want) - finTight(finAt(c, y, r, h), c) - (finLeafy(finAt(c, y, r, h), c) ? 2.4 : 0) - (finLeafy(finAt(c, y + span * .45, r, h), c) ? 1 : 0) - (finLeafy(finAt(c, y - span * .45, r, h), c) ? 1 : 0) : -1e9; if (s > bs) { bs = s; best = y }
    }
    if (bs > -1e8) return {y: best, r, h};
  }
  return null;
}
/* a straight way for something r wide from p: {f, l}: the way that suits best (score) of those at least lo metres long */
function finWay(p, lo, hi, r, score) {
  let best = null, bs = -1e9; const a = add(p, [0, r + .5, 0]);
  for (let k = 0; k < 24; k++) {
    const y = k * TAU / 24, f = [sin(y), 0, cos(y)]; let l = hi, h0 = p[1];
    for (let d = .75; d <= hi; d += .75) { const q = madd(p, f, d), g = terrainH(q[0], q[2]); if (abs(g - h0) > .6 || waterAt(q[0], q[2]) != null || rimDist(q[0], q[2]) > -6 || structAt(q[0], q[2]) || [0, .55, -.55].some(o => { const x = q[0] + f[2] * o, z = q[2] - f[0] * o; return surf(x, z, g + 1) > terrainH(x, z) + .3 })) { l = d - .75; break } h0 = g }
    if (l < lo) continue; const q = madd(p, f, l); l *= sweep(a, [q[0], terrainH(q[0], q[2]) + r + .5, q[2]], r); if (l < lo) continue;
    const s = score(y, l); if (s > bs) { bs = s; best = {f, l, y} }
  }
  return best;
}
/* every way from there that is free so far: [{f, l, y}] */
function finWays(p, lo, hi, r) { const L = []; finWay(p, lo, hi, r, (y, l) => { L.push({f: [sin(y), 0, cos(y)], l, y}); return 0 }); return L }
/* somewhere to stand on foot near x, z */
const finStand = (x, z, y, rad = .55) => { const g = surf(x, z, y + .8); return abs(g - y) < 1 && waterAt(x, z) == null && rimDist(x, z) < -3 && sweep([x, g + rad * .8 + .3, z], [x, g + rad * .8 + 1.1, z], rad) >= 1 ? g : null };
const finFell = R => { const P = (R.P || []).filter(p => !p.ok && !p.ov).sort((a, b) => b.at - a.at); for (const p of P) { const e = G.ents.find(e => e.id == p.id); if (e && !e.out && !farDown(e.pos)) return e } return null };
const finMid = e => { const W = e.rig && e.rig.w; return W && W.pel && W.che ? mix3(W.pel, W.che, .5) : add(e.pos, [0, .4, 0]) };

/* ---------- the scenes ---------- */
/* the plain sunrise, on these people or on this one that goes: a shot out of 92-cutscenes' own camera */
function finLight(subj, mon, d, T) { const L = lightSet(subj, mon);
  for (const e of G.ents) if (alive(e) && !subj.includes(e) && dist2(e.pos, L.cam0) < 5) finAway(e);   // (whoever happens to stand where the camera goes is left out)
  return {d, foc: subj[0], but: mon, L, cam: (t, u, dt) => lightCam(L, dt, t * T, RISEL)} }
/* it goes: on open ground near where it was, for a moment it is there, then its own way, past the camera beside its way and off. The Shrike flies.
   man: the Skinwalker stands up a person first */
function finLeave(m, D, man) {
  finKeep(m); if (!finOut(m)) return null; const o = m.pos; let s = finLeaveAt(m, D, man);
  for (let i = 1, n = 0; i < 60 && !s && n < 4; i++) { const a = i * 2.4, r = 5 + i * .55, x = o[0] + cos(a) * r, z = o[2] + sin(a) * r; if (rimDist(x, z) > -14 || !spotOK(x, z, 0, 1.6)) continue; n++; m.pos = [x, terrainH(x, z), z]; s = finLeaveAt(m, D, man) }
  if (!s) m.pos = o; return s;
}
function finLeaveAt(m, D, man) {
  const K = finKind(m), fly = isShrike(m), p = m.pos, k = D < 7 ? .72 : fly ? 1.5 : 1, go = fly ? min(max(3.25 * k, 3.1), D * .55) : (man ? 4.1 : 2.7) * k, T = D - go; let best = null, bs = -1e9; const keep = [...p], by = G.ents.filter(e => e !== m && e.pos && !e.out && dist2(e.pos, p) < 24), off = by.filter(alive), lie = by.filter(e => !alive(e)); m.pos = [p[0], p[1] + 900, p[2]];   // (it is alone: whoever lives and is near is not in this picture)
  for (const W of finWays(keep, fly ? 5 : 7.5, 17, .9)) {
    const y = W.y; if (lie.some(e => [0, 1.5, 3, 4.5, 6, 8, 10, 12].some(d => d <= W.l && dist2(e.pos, madd(keep, W.f, d)) < 1.5))) continue;
    /* beside its way, a little before the middle: it comes, passes and goes */
    const lf = [cos(y), 0, -sin(y)]; let wb = null, ws = bs;
    for (const sd of [1, -1]) for (const o of man ? [3.3, 4, 2.8] : fly || mtypeOf(m) == 1 ? [3.9, 4.8, 3.3] : [4.7, 5.6, 4.2]) for (const al of fly ? [1.5, 3, 0] : [4.6, 3.4, 6]) {
      const q = madd(madd(keep, W.f, al), lf, sd * o); q[1] = terrainH(q[0], q[2]) + snowQ(q[0], q[2]) + 1.15; const see = v => { const a = madd(keep, W.f, min(W.l, v)); a[1] = terrainH(a[0], a[2]) + 1.3; return a };
      if (!finFree(q, see(0), [m, ...off]) || sweep(q, see(3), .2) < .97 || sweep(q, see(6), .15) < .97) continue;
      const s = (finLeafy(q, see(0)) ? -2 : 0) - finTight(q, see(0)) - finTight(q, see(4)) - (finLeafy(q, see(4)) ? 1.5 : 0) - (finLeafy(q, see(8)) ? .7 : 0) - (sweep(q, see(10), .1) < .95 ? .5 : 0) + .6 * cos(atan2(keep[0] - q[0], keep[2] - q[2]) - SUNWAY) + W.l * .03; if (s > ws) { ws = s; wb = {W, q, y0: atan2(q[0] - keep[0], q[2] - keep[2]) + sd * .5} }
    }
    /* (one good enough will do: this is worked out in one go) */
    if (!wb || fly && !(wb.A = finFly(keep, wb.y0, y, T))) continue; bs = ws; best = wb; if (bs > .3) break;
  }
  m.pos = keep; if (!best) return null; const {W, q, y0, A} = best, L = A || finTrail(keep, y0, W, {v: man ? 1.15 : mtypeOf(m) == 1 ? 2.9 : K.v, r: K.r, run: K.low}, T), S = {};
  m.pos = [...keep]; m.yaw = m.look = y0; m.pitch = 0; m.vel = [0, 0, 0]; m.roarT = 0; finNew(m); if (man) { m.dis = skinLook(); m.form = m.fm = 0 } let a = null, d = null;
  return {d: D, foc: m, but: m, on: {e: m, a: add(keep, [0, 1.3, 0]), w: 2, k: man ? 3.2 : 2.6}, begin() { for (const e of off) finAway(e) }, act(dt, t) {
    if (man) { m.fm = clamp((t - 1) / 2.5); m.form = m.fm > 0 ? 1 : 0; finSay(m, [[1, 'skturn', .8]], t, S) } else if (K.idle) { m.fin = {k: K.idle, t: t / k}; finSay(m, [[1 * k, ['growl', 'clicks', '', 'rustle'][mtypeOf(m)], .5]], t, S) }
    const u = t - go; if (A) finAir(m, L, u, dt); else finStep(m, L, u); if (A && u >= 0) return; m.crouch = !!K.low && u > .5;
    /* once, as it goes by: it knows that somebody is there */
    const at = dist2(m.pos, q), l = atan2(q[0] - m.pos[0], q[2] - m.pos[2]), w = u < 0 ? .35 : smooth(1.1, 1.9, u) * smooth(3.6, 2.9, u) * (at < 9 ? 1 : 0); m.look = dampA(m.look ?? m.yaw, m.yaw + clamp(wrapA(l - m.yaw), -1.1, 1.1) * w, K.low ? 9 : 3, dt); m.pitch = man && u < 0 ? -.3 * smooth(4, 3, t) : 0;
  }, cam(t, u, dt) {
    const b = m.rig.w && m.rig.w.che && !m.rig.first && dist(m.rig.w.che, m.pos) < 6 ? m.rig.w.che : add(m.pos, [0, 1.5, 0]), g = [b[0], lerp(m.pos[1] + 1.25, b[1], .35), b[2]]; a = a ? mix3(a, g, 1 - exp(-5 * dt)) : g; this.on.a = a; const D_ = norm(sub(a, q)); d = d ? norm(mix3(d, D_, 1 - exp(-4 * dt))) : D_;
    return {cam: add(q, [0, .10 * u, 0]), D: d, fov: man ? lerp(.58, .34, smooth(.12, .36, u)) : lerp(.54, .46, smooth(.1, 1, u))} }};
}
function finMorning(R) {
  const M = monsters().filter(alive), D = finLen(R), H = lightWho(1); if (!M.length || !H.subj.length || H.mon) return null;
  /* the one nearest to them goes; then the living come together in the first light */
  const c = H.subj[0].pos, q = M.sort((a, b) => dist2(a.pos, c) - dist2(b.pos, c))[0], a = finLeave(q, D * .48) || finOut(q) && finLight([q], q, D * .48, 1.35), b = a && finLiving(H, D - a.d); if (!a) return null;
  if (b) { const f = b.begin; b.begin = () => { finAway(q); f() }; return [a, b] }
  const was = [...q.pos], p = finLight(H.subj, null, D * .52, 1.6); q.pos = was; p.t0 = 2.4; p.begin = () => { finAway(q) }; return [a, p];
}
/* the living in the first light: they come up, stop and look at it; two hold on to each other, one goes down on a knee, one looks back.
   The camera stands where the light comes from, so that their faces are in it */
function finLiving(H, D) {
  const L = H.subj.filter(e => e.state == 'ok' || e.state == 'crawl' || e.state == 'down').slice(0, 9), o = L[0] && L[0].pos; if (!o || structAt(o[0], o[2])) return null;
  const all = [...L], was = all.map(e => [e, e.pos, e.yaw, e.state]), others = G.ents.filter(e => !L.includes(e) && !e.out); let best = null;
  for (const e of all) e.pos = [e.pos[0], e.pos[1] + 900, e.pos[2]];
  for (let i = 0; i < 40 && !best; i++) { const a = i * 2.4, r = sqrt(i) * 1.6, c = [o[0] + cos(a) * r, 0, o[2] + sin(a) * r], g = finStand(c[0], c[2], o[1], .8); if (g == null || others.some(e => dist2(e.pos, c) < 2.6)) continue; c[1] = g + 1.25; const A = finArc(c, L.length > 2 ? [4.9, 4.2, 3.6] : [4.2, 3.6], .25, .3, L, SUNWAY + 1.1, .78); if (A && (abs(wrapA(A.y - SUNWAY - .9)) < .8 || i > 12)) best = {c, g, A} }
  was.forEach(([e, p]) => { e.pos = p }); if (!best) return null; const {c, g, A} = best, y = A.y + clamp(wrapA(SUNWAY - A.y), -.5, .5), lf = [cos(y), 0, -sin(y)], f = [sin(y), 0, cos(y)], M = [];
  /* where each stands: you or the first in front, the others by turns beside and behind */
  const at = [[.05, .35], [-.95, -.35], [1.15, -.45], [-1.75, .05], [2.0, .1], [.25, -1.5], [-1.3, -1.6], [1.5, -1.7], [-2.4, -1.2]];
  const hurt = L.filter(e => finHurt(e) && finLegs(e)), pr = L.length > 1 ? (() => { const a = hurt[0] || L[1], b = L.find(e => e !== a && finLegs(e) && !(e === L[0] && L.length > 2)); return finLegs(a) && b && L.length != 2 || b && L.length == 2 && finLegs(a) ? [a, b] : null })() : null;
  const rest = pr ? L.filter(e => !pr.includes(e)) : L, spot = (x, z) => { const p = madd(madd([c[0], g, c[2]], lf, x), f, z), h = finStand(p[0], p[2], g, .3); return h == null || others.some(e => dist2(e.pos, p) < .7) ? null : [p[0], h, p[2]] };
  if (!rest.length) at.unshift();
  const use = pr ? at.filter((_, i) => i != 1) : at, role = ['look', 'knee', 'back', 'hands', 'look', 'back', 'stand', 'knee', 'look'];
  const put = []; rest.forEach((e, i) => { const q = spot(...use[i]), a = spot(use[i][0] * 1.25, use[i][1] - 1.5 - .3 * (i % 3)); if (q) put.push([e, q, {a, go: .1 + .35 * i, v: .8, role: role[i]}]) });
  const pc = pr && spot(rest.length ? -.95 : 0, rest.length ? -.3 : .2); if (!put.length && !pc) return null;
  return {d: D, foc: L[0], on: {e: null, a: [...c], w: 2.6, k: 3}, begin() {
    for (const e of L) finAway(e); for (const [e, q, o] of put) M.push(finMan(e, q, y, o)); /* (it is getting light: the torches are out, all but one) */ let lit = 0; for (const q of M) { const e = q.e; if (e.lt && e.lt.k == 'torch' && e.lt.lit && (q.role != 'back' || lit++)) { e.lt = {...e.lt, lit: 0}; e.lp = null } } if (pc) { const P = pr.map(e => finMan(e, pc, y, {role: 'pair'})); finPair(P[0], P[1], pc, y); M.push(...P) }
  }, act(dt, t) { for (const q of M) { const e = q.e, s = e.id * 1.7, there = finManStep(q, t, dt); let l = y + .10 * sin(t * .5 + s), p = .05; const z = t / D;
      if (q.role == 'knee') { if (there && z > .34 && finLegs(e)) e.psx.id = poseOfK.kneel; p = z > .34 && z < .74 ? -.55 : .06; e.finTh = .15 }
      else if (q.role == 'back') { l = z > .40 && z < .68 ? y + (e.id % 2 ? 1 : -1) * 2 : l; e.finTh = z > .7 ? .3 : .9 }
      else if (q.role == 'look') { e.finTh = z > .3 ? .1 : .8; p = z > .45 && z < .6 ? -.4 : .08; if (there && z > .5) e.psx.id = poseOfK.easy }
      else if (q.role == 'hands') { e.finTh = .2; if (there && z > .3) e.psx.id = poseOfK.easy; p = .1 }
      else if (q.role == 'pair') { const o = e.psx.m; p = z > .3 && z < .6 ? -.35 : .04; if (z > .6 && z < .85 && e.id < o.id) l = atan2(o.pos[0] - e.pos[0], o.pos[2] - e.pos[2]) }
      else if (q.role == 'rest') p = -.05; else e.finTh = .3; finLook(e, l, p, dt, 2) } },
  cam(t, u) { const w = smooth(0, 1, u), y_ = A.y + (w - .5) * .22; return {cam: finAt(c, y_, lerp(A.r, A.r * .80, w), A.h), aim: add(c, [0, lerp(-.42, -.30, w), 0]), fov: lerp(.46, .40, w)} }};
}
/* a creature that ended the night up a tree, in a house or in the water stands on open ground near there in the film */
/* (a Shrike in the air or on a tree top is put on the ground with its wings folded) */
function finFold(m) { const w = isShrike(m) && wingOf(m); if (!w || !w.air && !w.perch) return false; shrikeSet(m, {air: 0, dive: 0, ld: 0, perch: 0}); w.k = 0; m.sit = null; return true }
function finOut(m) {
  const up = finFold(m); if (!up && m.state != 'tree' && !structAt(m.pos[0], m.pos[2]) && waterAt(m.pos[0], m.pos[2]) == null && !farDown(m.pos) && rimDist(m.pos[0], m.pos[2]) < -14) return true;
  for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 5 + i * .7, x = m.pos[0] + cos(a) * r, z = m.pos[2] + sin(a) * r; if (rimDist(x, z) < -20 && spotOK(x, z, 0, 1.6)) { m.pos = [x, terrainH(x, z), z]; m.state = 'ok'; m.anim = null; m.vic = null; m.ground = true; finNew(m); return true } }
  return false;
}
function finGone(R) { const m = monsters().find(alive), s = m && (finLeave(m, finLen(R), isSkin(m)) || finOut(m) && finLight([m], m, finLen(R), RISEL / finLen(R))); return s ? [s] : null }

/* it is dead: whoever lived and was near comes up to it, not too close. One tries whether it moves, one goes down on a knee and looks, one
   has seen enough and turns away. The camera is low on its other side and goes slowly round */
function finKilled(R) {
  const M = monsters().filter(m => !alive(m) && !farDown(m.pos)).sort((a, b) => (a.deadT || 0) - (b.deadT || 0)), m = M[0]; if (!m) return null;
  const c = finMid(m), g = surf(c[0], c[2], c[1] + .6), w = waterAt(c[0], c[2]); if (w != null && w > g + .8) return null; c[1] = max(c[1], g + .5);
  const near = hunters().filter(e => alive(e) && !e.kst && dist2(e.pos, c) < 45).sort((a, b) => dist2(a.pos, c) - dist2(b.pos, c)), was = near.map(e => [...e.pos]);
  for (const e of near) e.pos = [e.pos[0], e.pos[1] + 900, e.pos[2]];   // (they do not stand in the way of finding the camera)
  const A = finArc(c, [5.2, 4.5, 3.9], .72, .7, [m]); near.forEach((e, i) => { e.pos = was[i] }); if (!A) return null;
  const W = m.rig.w, J = ['hea', 'nec', 'che', 'spi', 'pel', 'haL', 'haR', 'elL', 'elR', 'knL', 'knR', 'anL', 'anR', 'baL', 'baR'].map(k => W && W[k]).filter(Boolean); for (let i = 0; i < 2; i++) for (let n = 0; n < 4; n++) for (let j = 1; j < 4; j++) { const q = W && W['w' + i + n + j]; if (q) J.push(q) }
  const clear = (x, z) => J.reduce((d, q) => min(d, hypot(q[0] - x, q[2] - z)), 9), D = finLen(R), L = [], back = A.y + PI, k = D / 12.5;
  /* places in a half ring on the far side, each as near to it as is wise; never before the lens */
  for (const e of near) {
    const i = L.length; if (i > 6) break; let b = null, r = 0, y = 0; for (let q = 0; q < 14 && !b; q++) { y = back + [0, .62, -.62, 1.15, -1.15, 1.5, -1.5][(i + q) % 7] + .1 * sin(e.id * 3); for (r = 1.3; r < 4.6 && !b; r += .2) { const x = c[0] + sin(y) * r, z = c[2] + cos(y) * r; if (clear(x, z) < (i ? 1.15 : .95) + .12 * (i % 3) || L.some(o => dist2(o.b, [x, 0, z]) < .95) || G.ents.some(o => o !== m && !near.includes(o) && !o.out && o.pos && dist2(o.pos, [x, 0, z]) < .8)) continue; const h = finStand(x, z, g, .4); if (h != null) b = [x, h, z] } }
    if (!b) continue; const a_ = [b[0] + sin(y) * 2.1, 0, b[2] + cos(y) * 2.1], ha = finStand(a_[0], a_[2], b[1], .4); a_[1] = ha; const ok = ha != null && sweep(add(a_, [0, .9, 0]), add(b, [0, .9, 0]), .3) >= 1 && !G.ents.some(o => o !== m && !near.includes(o) && !o.out && o.pos && dist2(o.pos, a_) < .8);
    L.push(finMan(e, b, atan2(c[0] - b[0], c[2] - b[2]), {y, a: ok ? a_ : null, go: (.5 + .45 * i) * k, v: .95 / k, role: ['try', 'look', 'away', 'knee', 'look', 'knee', 'look'][i]}));
  }
  for (const e of near) if (!L.some(q => q.e === e)) { finKeep(e); finAway(e) }
  const T0_ = L[0] && L[0].e, hand = T0_ && T0_.hold && T0_.hold.findIndex(h => h && h.r == 'tool'), poke = hand >= 0 && T0_.hold[hand].k != 'shotgun' && T0_.hold[hand].k != 'lmg' && T0_.hold[hand].k != 'revolver';
  return [{d: D, foc: m, on: {e: m, a: c, w: 1.9, k: 1.5}, act(dt, t) {
    t /= k; for (const q of L) { const e = q.e, s = e.id * 1.9, h = atan2(c[0] - e.pos[0], c[2] - e.pos[2]); let l = h + .10 * sin(t * .6 + s), p = -.42; e.anim = null; if (q.role == 'away' && (q.O || (q.O = {t: 6.2, w: finApart(q, L), l: 1.5, v: .9 / k})) && t > 6.2 && finOff(q, t, dt, q.O)) { finLook(e, q.O.w, t > 9 ? -.5 : -.25, dt); e.finTh = .15; continue }
      const there = finManStep(q, t * k, dt);
      if (q.role == 'try' && there) { /* bent over it, and if there is something in the hand, with that; then a step of the eyes back */ const on = t > 4.2 && t < 7.6; e.crouch = !poke && on; if (poke && t > 4.6 && t < 7) { const a = (t - 4.6) % 1.2; e.anim = {n: 'stab', w: hand, t: a * .62, len: .9, sl: 1, v: 0} } p = on ? -.62 : -.36; e.finTh = on ? .5 : .9 }
      else if (q.role == 'look') { const o = t > 5.4 + (e.id % 3) * .5 && t < 8; if (o) { l = h + (e.id % 2 ? 1 : -1) * 1.9; p = 0 } e.finTh = t > 8 ? .2 : 1 }
      else if (q.role == 'knee') { if (there && t > 4 && finLegs(e)) e.psx.id = poseOfK.kneel; e.finTh = .3; p = t > 9 ? 0 : -.38 }
      finLook(e, l, p, dt, 2.4) }
  }, cam(t, u) { const q = smooth(0, 1, u), y = A.y + (q - .5) * .62; return {cam: finAt(c, y, lerp(A.r, A.r * .88, q), lerp(A.h, A.h + .45, q)), aim: add(c, [0, lerp(.16, .22, q), 0]), fov: lerp(.47, .42, q)} }}];
}

/* everybody is dead: the last of them, and it over them, each kind in its own way (92aa); then it turns and goes, and they lie there */
function finTaken(R) {
  const v = finFell(R), m = v && (monsters().find(m => alive(m) && m.id == (v.kst ? v.by : v.lastMon)) || monsters().filter(alive).sort((a, b) => dist2(a.pos, v.pos) - dist2(b.pos, v.pos))[0]); if (!v || !m) return null;
  const c = finMid(v), g = surf(c[0], c[2], c[1] + .6), w = waterAt(c[0], c[2]); if (structAt(c[0], c[2]) || w != null && w > g + .3) return null; c[1] = max(c[1], g + .25);
  const man = isSkin(m), K = finKind(m), D = finLen(R), skip = RISEL - D > 1 ? 4.2 : 0, go = K.go - skip, T = D - go, fly = isShrike(m), J = e => { const W = e.rig && e.rig.w; return W && W.pel ? ['hea', 'che', 'pel', 'knL', 'knR', 'anL', 'anR', 'haL', 'haR'].map(k => W[k]).filter(Boolean) : [e.pos] };
  const lie = G.ents.filter(e => e.state == 'dead' && !e.out && dist2(e.pos, c) < 9).flatMap(e => J(e).map(q => [q, e === v ? .42 : .75])), own = W => { const a = W && W.hea && W.pel ? atan2(W.hea[0] - W.pel[0], W.hea[2] - W.pel[2]) : 0; return y => abs(sin(y - a)) };
  /* beside them, its feet on nobody, then away from there by a way that is free; the camera low on their other side, so that it looks across them into its face */
  let best = null, bs = -1e9; const keep = [...m.pos], side = own(v.rig.w); m.pos = [m.pos[0], m.pos[1] + 900, m.pos[2]];
  for (let k = 0; k < 32 && (k < 16 || !best); k++) {
    const y = k * TAU / 16, of = K.off + (k > 15 ? .35 : 0), q = [c[0] + sin(y) * of, 0, c[2] + cos(y) * of], h = finStand(q[0], q[2], g, .7); if (h == null || abs(h - g) > .5) continue; q[1] = h; if (lie.some(([p, r]) => hypot(p[0] - q[0], p[2] - q[2]) < r)) continue;
    const mid = mix3(c, q, .4); mid[1] = g + .95; const hd = add(q, [0, man ? 1.5 : 1.7, 0]), sd = [cos(y), 0, -sin(y)], see = A => A && cos(A.y - y - PI) > .25 && [-.11, 0, .11].every(o => { const p = finAt(mid, A.y + o, A.r, A.h); return sweep(p, hd, .15) > .97 && sweep(p, c, .15) > .9 && sweep(p, madd(hd, sd, 1.1), .1) > .97 && sweep(p, madd(hd, sd, -1.1), .1) > .97 && !finNear(p, hd, lie, v) }) ? A : null;
    let A = null; for (const r of man ? [3.9, 3.4, 4.6] : [4.6, 5.2, 4]) for (const o of [.45, -.45, .8, -.8, 0]) for (const h of [-.2, .2]) if (!A) { const a = {y: y + PI + o, r, h}; if ([-.11, 0, .11].every(j => finFree(finAt(mid, a.y + j, r, h), mid, [v, m]) && finFree(finAt(mid, a.y + j, r * .9, h), mid, [v, m]) && (!man || finFree(finAt(mid, a.y + j, r * .62, h + .2), mid, [v, m]) && !finNear(finAt(mid, a.y + j, r * .62, h), mid, lie, v)))) A = see(a) } if (!A) continue;
    let W = null, P = null; if (fly) { for (const j of [0, .5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) { P = finFly(q, y + PI, y + j, T); if (P) break } }
    if (!P) { W = finWay(q, 4.5, 17, .8, (a, l) => cos(a - y) * 2 + (cos(a - A.y) > .3 ? -3 : 0) + min(l, 9) * .15); if (!W || cos(W.y - y) < -.1 || cos(A.y - W.y) > .5) continue; P = finTrail(q, y + PI, W, {v: K.v, r: K.r, run: K.low}, T) }
    const s = side(y) * .8 + cos(A.y - SUNWAY - PI) * .5 + (A.r > 4 ? .2 : 0) + (fly && !W ? 1.5 : 0) - (finLeafy(finAt(mid, A.y, A.r, A.h), add(q, [0, 1.8, 0])) ? 2 : 0) - finTight(finAt(mid, A.y, A.r, A.h), mid); if (s > bs) { bs = s; best = {q, A, mid, y, P, fly: fly && !W}; if (bs > 1 + (fly ? 1.5 : 0)) break }
  }
  m.pos = keep; if (!best) return null; const {q, A, mid, y, P} = best, S = {};
  finKeep(m); m.state = 'ok'; m.pos = [...q]; m.yaw = m.look = y + PI; m.pitch = 0; m.anim = null; m.vic = null; m.carry = m.carryBig = null; m.ground = true; m.crouch = false; m.roarT = 0; finNew(m); if (fly) shrikeSet(m, {air: 0, dive: 0, perch: 0, ld: 0}); if (man) { m.dis = skinLook(); m.form = m.fm = 0 }
  let a = null, hi = null, fv = null;
  return [{d: D, foc: v, but: m, on: {e: v, a: add(c, [0, .5, 0]), w: 2.6, k: 1.9}, act(dt, t_) {
    const t = t_ + skip, u = t_ - go, cy = atan2(finAt(mid, A.y, A.r, 0)[0] - m.pos[0], finAt(mid, A.y, A.r, 0)[2] - m.pos[2]); m.fin = {k: K.over, t, v: v.id}; finSay(m, K.snd, t, S); if (S.n0 == null) S.n0 = 1;
    if (man) { m.fm = clamp((t - 1.6) / 2.5); m.form = m.fm > 0 ? 1 : 0; /* it stands there as a person, looks down at them, its head on one side; then up, at whoever sees this */ m.pitch = damp(m.pitch || 0, t < 6 ? -.75 : 0, t < 6 ? 4 : 1.6, dt) }
    if (best.fly) finAir(m, P, u, dt); else finStep(m, P, u); if (best.fly && u >= 0) return; m.crouch = !!K.low && u > .2 && u < 3.4;
    /* and once more it turns its head, on its way */
    const back = u < 0 ? man && t > 6 ? 1 : 0 : smooth(1.7, 2.2, u) * smooth(3.5, 3, u); m.look = dampA(m.look ?? m.yaw, m.yaw + clamp(wrapA(cy - m.yaw), -1.2, 1.2) * back, K.low ? 12 : 3, dt);
  }, cam(t, u, dt) {
    /* both of them in the picture, its head too, however tall it stands up; then more and more whoever lies there, or after it into the sky */
    const k = smooth(go / D - .05, 1, u), W = m.rig.w, top = W && W.hea && !(best.fly && t > go) ? clamp(W.hea[1] - g, .8, 3.6) : 1.9, air = best.fly && t > go, P_ = finAt(mid, A.y + (u - .5) * .22, A.r * (man ? lerp(1, .62, smooth(.22, .62, u)) : lerp(1, .92, smooth(0, 1, u))), A.h + (man ? .2 * smooth(.22, .62, u) : 0)), p = add(m.pos, [0, 1.3, 0]), d = dist(P_, mid); hi = hi == null ? top : damp(hi, top, 2.2, dt);
    const f = air ? add(mid, mul(norm(sub(p, mid)), min(3.6, dist(p, mid)))) : mix3(mid, p, clamp(2 / max(2, dist(mid, p))) * .3), to = [lerp(f[0], c[0], air ? 0 : .15 + .25 * k), air ? f[1] : g + lerp(max(.52, hi * .40), .5, air ? 0 : k), lerp(f[2], c[2], air ? 0 : .15 + .25 * k)]; a = a ? mix3(a, to, 1 - exp(-2.4 * dt)) : to;
    const need = clamp((g + hi + .40 - a[1]) / (d + .5) / .47, man ? .33 : .46, .92); this.on.a = add(mix3(c, man ? m.pos : c, .5), [0, man ? .9 : .5, 0]); this.on.k = man ? lerp(1.5, 3, smooth(2, 4, t)) : 2.5;
    return {cam: P_, aim: a, fov: air ? fv = damp(fv, .66, 1.2, dt) : fv = fv == null ? need : damp(fv, need, 2.2, dt)} }}];
}

/* the last one standing: from up and away down to them, alone in the light */
function finLast(R) {
  const L = R.P.filter(p => p.ok).map(p => G.ents.find(e => e.id == p.id)).filter(e => e && alive(e) && !e.kst && !farDown(e.pos)), e = L.includes(G.me) ? G.me : L[0]; if (!e || e.state != 'ok' || structAt(e.pos[0], e.pos[2]) || waterAt(e.pos[0], e.pos[2]) != null) return null;
  const c = add(e.pos, [0, 1.35 * sizeOf(e), 0]); let A = null; for (const m of monsters()) if (alive(m)) finAway(m);   // (alone: whatever is still out there is not in the picture)
  for (const [r0, h0] of [[12, 4.2], [9, 3], [7, 2]]) { for (let k = 0; k < 24 && !A; k++) { const y = SUNWAY + (k % 2 ? 1 : -1) * ceil(k / 2) * TAU / 24 + .5; let good = 1; for (let i = 0; i <= 4 && good; i++) { const u = i / 4; if (!finFree(finAt(c, y - .35 * u, lerp(r0, 2.5, u), lerp(h0, .05, u)), c, [e])) good = 0 } if (good) A = {y, r0, h0} } if (A) break }
  if (!A) return null; const D = finLen(R), f = A.y - .35;
  return [{d: D, foc: e, on: {e, a: c, w: 1.2, k: 1.5}, act(dt, t) { e.yaw = dampA(e.yaw, f + .5, .5, dt); e.look = dampA(e.look ?? e.yaw, f + .35 * sin(t * .45) + .1, 1, dt); e.pitch = .04 }, cam(t, u) { const q = smooth(0, .92, u); return {cam: finAt(c, A.y - .35 * q, exp(lerp(Math.log(A.r0), Math.log(2.5), q)), lerp(A.h0, .05, q)), aim: add(c, [0, lerp(-.3, -.06, q), 0]), fov: lerp(.52, .40, q)} }}];
}

/* ---------- by air ---------- */
/* a level flight for the film: at t from a, along yaw, fast sp, over the highest trees on its way; wv: how far it swings to one side and back, leaning into it */
function finFlight(a, yaw, sp, T, t0 = 0, wv = 0) {
  const f = [sin(yaw), 0, cos(yaw)], l = [cos(yaw), 0, -sin(yaw)], W = .46; let y = -1e9; for (let d = -20; d <= sp * T + 30; d += 14) { const q = madd(a, f, d); y = max(y, heliFloor(q[0], q[2])) }
  return t => { const s = wv * sin(W * t + .5), v = wv * W * cos(W * t + .5), c = -wv * W * W * sin(W * t + .5), p = madd(madd(a, f, sp * (t - t0)), l, s), pi = .085 + .010 * sin(t * .8) + .006 * sin(t * 1.9), ro = -c * .11 + .012 * sin(t * .9 + 1) + .005 * sin(t * 2.3), ya = yaw + atan2(v, sp); return {p: [p[0], y - 3 + .25 * sin(t * .7), p[2]], v: add(mul(f, sp), mul(l, v)), sp, yaw: ya, pitch: pi, roll: ro, R: rotYXZ(ya, pi, ro), hov: 0, k: 'fly', i: -1} };
}
/* somebody who got out sits in what carries them: at p (their feet), h over it, facing yaw. (posed at once: it moves faster than a frame's old place) */
function finSit(e, p, h, yaw, look = yaw) {
  Object.assign(e, {state: 'ok', pos: p, vel: [0, 0, 0], yaw, look, pitch: -.12, ground: true, crouch: false, prone: false, hng: 0, seat: [p[0], p[1] + h, p[2], yaw], tool: null, lt: null, fh: null, kst: 0});
  refreshHold(e); try { e.rig.update(e, 1e-3, surf) } catch (x) { }
}
const finUp = L => { for (const e of L) { e.seat = e.hfig = null; e.vel = [0, 0, 0]; e.pos = [e.pos[0], -400, e.pos[2]]; finNew(e) } };
/* it is in the picture (54i draws HV.S; finOver takes it away) */
function finHeli(H, o) { HV.film = 1; HV.S = {H, rope: null, beam: null, day: .7, ...o} }
function finOver() { if (HV.film) { HV.film = 0; HV.S = null } if (RISE.film) for (const s of RISE.film) if (s.end) fenced('ending', s.end); RISE.film = null; RISE.fill = null; finBack() }
/* where the flares burnt that they left from */
const finSite = () => { const S = G.mp && G.mp.S.find(s => s.k == 'reach' && s.esc), h = G.md && G.md.hl; if (!S) return null; const x = S.T[h && h.i0 >= 0 && S.T[h.i0] ? h.i0 : h && h.i >= 0 && S.T[h.i] ? h.i : 0]; return x ? heliSite(x) : null };
/* from the ground beside the flares: it goes over the trees and away, its light on the crowns. o: more of what is drawn */
function finPass(s, d, o) {
  /* where the sky is open: as far from the crowns as can be, somewhere within a few steps */
  let C = null, bs = -1e9; const yaw = SUNWAY + .12, fw = [sin(yaw), 0, cos(yaw)];
  for (let k = 0; k < 60; k++) {
    const y = k * 2.4, r = 1 + k * .2, p = finAt(s.f, y, r, 1.5); if (!finRoom(p)) continue; let gap = 9;
    for (const [o, w] of [[0, 1], [5, .8], [10, .6]]) { const q = madd(p, fw, o); solids(q[0], q[2], 12, c => { for (const t of c.trees) gap = min(gap, (hypot(t.x - q[0], t.z - q[2]) - 1.6 - (TREES[t.sp].dead ? 0 : t.H * .085)) / w) }) }
    const v = gap - r * .12 + 3 * sweep(p, add(p, [fw[0] * 8, 14, fw[2] * 8]), .3); if (v > bs) { bs = v; C = p }
  }
  if (!C) return null;
  const a = madd(C, fw, -30), F = finFlight(a, yaw, clamp(115 / d, 10, 19), d + 1, 0, 2.5); let D_ = null;
  return {d, foc: {pos: C}, cam(t, u, dt) { const H = F(t); finHeli(H, {beam: heliBeam(H, (q => [q[0], terrainH(q[0], q[2]) + 6, q[2]])(madd(H.p, [sin(yaw + .5 * sin(t)), 0, cos(yaw + .5 * sin(t))], 30))), ...o}); const D = norm(sub(add(H.p, [0, -4, 0]), C)); D_ = D_ ? norm(mix3(D_, D, 1 - exp(-3.5 * dt))) : D; CAMV.see = {p: [...H.p, 2.6], k: [0, 0, 0], lie: null, meter: 0}; return {cam: C, D: D_, fov: lerp(.60, .36, u)} }};
}
function finFlown(R) {
  const S = G.mp && G.mp.S, last = S && S[min(S.length - 1, (R.md && R.md.st) || 0)]; if (last && last.k == 'board' || S && S.some(s => s.k == 'board')) return finDriven(R, S.find(s => s.k == 'board'));
  const s = finSite(); if (!s) return null;
  const D = finLen(R), stay = R.P.some(p => !p.out), pass = stay ? finPass(s, D * .36) : null, d2 = D - (pass ? pass.d : 0), sp = 21;
  /* those aboard: three in the open door with their legs over the edge, you in the middle, the fourth on the bench behind them (54j) */
  const me = G.me, On = R.P.filter(p => p.out).map(p => G.ents.find(e => e.id == p.id)).filter(e => e && e.state != 'dead').sort((a, b) => (b === me) - (a === me)).slice(0, 4);
  const yaw = SUNWAY + .16, F = finFlight(s.f, yaw, sp, d2 + 1, 0, 5), z = On.length == 1 ? [.62] : [.29, .95, -.37]; let H = null, T = 0;
  const ride = {d: d2, foc: {pos: s.f}, air: 1,
    cam(t, u, dt) {
      H = F(t); T = t; finHeli(H, {dim: 1.6, day: .8, cab: 1.6, sky: 1 - smooth(.24, .40, u)});
      On.forEach((e, i) => { const q = i < 3 ? [HC.cab.sill - .2, HC.cab.floor, z[i]] : [HC.cab.sx, HC.cab.floor, HC.cab.z[2]];
        Object.assign(e, {state: 'ok', pos: heliW(H, q), yaw: H.yaw + PI / 2, look: H.yaw + PI / 2, pitch: 0, ground: true, crouch: false, prone: false, hng: 0, seat: null, tool: null, lt: null, fh: null, kst: 0, vel: [0, 0, 0]}); e.hfig = i < 3 ? () => heliSill(e, H, z[i], T) : () => heliBench(e, H, 2, T);
        refreshHold(e); try { e.rig.update(e, 1e-3, surf) } catch (x) { } e.vel = mul(H.v, .28) });   // (their clothes and hair in the wind of it)
      this.foc.pos = On.length ? On[0].pos : H.p;
      /* beside them first, as from another one that flies along, slowly nearer; then it falls back and up behind it, the whole forest under it and the sun ahead */
      const n = smooth(0, .34, u), q = smooth(.28, .97, u), o = [lerp(lerp(5.0, 4.3, n), 12.5, q), lerp(lerp(.35, -.05, n), 5.2, q), lerp(lerp(3.0, 1.7, n), -25, q)], k = 1 - .6 * q, P = add(heliW({p: H.p, R: rotYXZ(yaw, 0, 0)}, o), [.06 * k * sin(t * 1.3), .07 * k * sin(t * .9 + 1), .06 * k * sin(t * 1.1 + 2)]), a = heliW(H, [lerp(.9, 0, q), lerp(-.80, .1, q)/* (the words come under them) */, lerp(.29, -1.4, q)]); P[1] = max(P[1], heliFloor(P[0], P[2]) - 4);
      return {cam: P, aim: a, fov: lerp(lerp(.44, .38, n), .50, q)};
    },
    end() { finUp(On) }};
  return pass ? [pass, ride] : [ride];
}

/* by car: it comes up a clear piece of ground with its lights on, goes by and is gone between the trees */
function finDriven(R, S) {
  const x = S && S.T[0]; if (!x) return null; const P = x.p; let W = null, p0 = null, C = null, mid = null, lf = null;
  for (let i = 0, n = 0; i < 80 && !C && n < 14; i++) {
    const a = i * 2.4, r = 26 + i * 2.2, x_ = P[0] + cos(a) * r, z_ = P[2] + sin(a) * r; if (rimDist(x_, z_) > -40 || !spotOK(x_, z_, 0, 1.6)) continue; p0 = [x_, terrainH(x_, z_), z_];
    W = finWay(p0, 26, 40, 1.35, (y, l) => l * .05 + cos(y - SUNWAY)); if (!W) continue; n++; mid = madd(p0, W.f, W.l * .52); lf = [cos(W.y), 0, -sin(W.y)];
    /* the camera beside its way, seeing it come and go */
    for (const s of [1, -1]) for (const o of [4.2, 5.2, 6.4, 3.6]) for (const k of [0, 3, -3, 6]) { if (C) break; const q = add(mid, add(mul(lf, s * o), mul(W.f, k))); q[1] = terrainH(q[0], q[2]) + 1.15; if (finFree(q, add(mid, [0, .9, 0])) && [.12, .3, .75, .95].every(v => { const p = madd(p0, W.f, W.l * v); p[1] = terrainH(p[0], p[2]) + 1; return sweep(q, p, .12) > .9 })) C = q }
  }
  if (!C) return null; const D = finLen(R), me = G.me, On = R.P.filter(p => p.out).map(p => G.ents.find(e => e.id == p.id)).filter(e => e && e.state != 'dead').sort((a, b) => (b === me) - (a === me)).slice(0, 2); let D_ = null;
  return [{d: D, foc: {pos: mid}, cam(t, u, dt) {
    const l = min(W.l, W.l * u / .92 * (.8 + .2 * u)), p = madd(p0, W.f, l), g = q => surf(q[0], q[2], terrainH(q[0], q[2]) + .1), a = g(madd(p, W.f, 1.4)), b = g(madd(p, W.f, -1.4)), s1 = g(madd(p, lf, .8)), s2 = g(madd(p, lf, -.8)); p[1] = (a + b) / 2;
    RISE.car = {p, R: rotYXZ(W.y, atan2(b - a, 2.8) + .012 * sin(t * 9), atan2(s1 - s2, 1.6) + .015 * sin(t * 7)), f: W.f, t};
    On.forEach((e, i) => finSit(e, add(p, m3v(RISE.car.R, [i ? .36 : -.36, .30, -.02])), .44, W.y));   // two of them in front
    const q = norm(sub(add(p, [0, .8, 0]), C)); D_ = D_ ? norm(mix3(D_, q, 1 - exp(-6 * dt))) : q; CAMV.see = {p: [p[0], p[1] + .8, p[2], 1.6], k: [0, 0, 0], lie: null, meter: 0}; return {cam: C, D: D_, fov: .56};
  }, end() { RISE.car = null; finUp(On) }}];
}
/* the soft light on what a scene is about: the open sky through a gap in the crowns (92 stageLights) */
function finFill(LC) { const f = RISE.fill; if (!f || G.phase != 'rise') return; const k = f.k * smooth(0, 3.2, RISE.t), a = f.a; LC.push({p: add(a, [CAMV.D ? -CAMV.D[0] * 2.6 : 0, 3.6, CAMV.D ? -CAMV.D[2] * 2.6 : 0]), c: [5.2 * k, 4.6 * k, 4.9 * k], r: 13, keep: 1, i: 61}) }
/* the car of that film, its lamps and its smoke (92 stageLights) */
function finCar(props, LC, parts, dt) {
  const c = RISE.car; if (!c || G.phase != 'rise') return; const at = o => add(c.p, m3v(c.R, o)); props.push({m: 'wreck', p: c.p, many: [[c.p, m3q(c.R), [1, 1, 1]]]});
  for (const s of [-1, 1]) { const p = at([s * .62, .72, 2.35]), q = at([s * .62, .74, -2.3]); if (s > 0) LC.push({p: at([0, .75, 2.5]), c: [70, 62, 46], r: 48, d: norm(m3v(c.R, [0, -.10, 1])), cw: .86, keep: 1, i: 51}, {p: at([0, .7, -2.7]), c: [5, .4, .2], r: 7, i: 52}); parts.push({p, s: .32, t: 0, c: [7, 6.2, 4.6, 1]}, {p: q, s: .16, t: 0, c: [3.4, .2, .1, 1]}) }
  if (random() < dt * 20) part({p: at([-.5, .32, -2.5]), v: [c.f[0] * -.4, .35, c.f[2] * -.4], life: 2.2, s: .22, gr: .55, t: 3, c: [.10, .10, .11, .3]});
}

/* nobody got out: with a way out by air the helicopter goes without them; else the last of them, alone in the morning */
function finLost(R) {
  const s = R.md && /^(reach|obj)$/.test(R.md.m) && heliStage() ? finSite() : null, p = s && finPass(s, finLen(R)); if (p) return [p];
  const v = finFell(R); if (!v) return null; const c = finMid(v), w = waterAt(c[0], c[2]); if (w != null) c[1] = max(c[1], w); c[1] = max(c[1], surf(c[0], c[2], c[1] + .5) + .25);
  const A = finArc(c, [5, 4, 3.1, 2.3], .9, .7, [v]); if (!A) return null; const D = finLen(R);
  return [{d: D, foc: v, on: {e: v, a: c, w: 1.6, k: 1.2}, cam(t, u) { return {cam: finAt(c, A.y + (u - .5) * .7, lerp(A.r * .86, A.r, u), lerp(A.h * .8, A.h + 1.2, u)), aim: c, fov: .48} }}];
}

/* ---------- running it ---------- */
/* the scene for this ending: its shots, checked; null: the plain sunrise */
function finPlan(R) {
  const f = FINALES[R.w]; finOver(); if (!f) return null; let L = null; try { L = f(R) } catch (x) { finBack(1); throw x } if (!L || !L.length || L.some(s => !s || !(s.d > 0))) { finBack(1); return null } let t = 0; for (const s of L) { s.at = t; t += s.d } return L;
}
/* one frame of it at t: {cam, D, fov, foc, cut: how dark a change of shot is}, or null */
function finFilm(dt, t) {
  const F = RISE.film; if (!F) return null; let i = F.length - 1; while (i > 0 && t < F[i].at) i--;
  const s = F[i], q = t - s.at, u = clamp(q / s.d); if (RISE.shot !== i) { RISE.shot = i; if (i && F[i - 1].end) F[i - 1].end(); if (i && HV.film) { HV.film = 0; HV.S = null } }
  if (s.begin && !s.on_) { s.on_ = 1; s.begin() } allStill(s.but); if (s.act) s.act(dt, q); const v = s.cam(q + (s.t0 || 0), u, dt), D = v.D || norm(sub(v.aim, v.cam)); if (![...v.cam, ...D].every(isFinite)) throw Error('ending: no camera');
  /* the plants between the lens and what it is about part, the ferns on whoever lies there are pressed flat; a soft light on them, as in the results */
  if (!s.air) { CAMV.hide = null; CAMV.nearR = 2.2 } if (s.on) { orbSee({a: s.on.a || v.aim || add(s.on.e.pos, [0, 1, 0]), e: s.on.e, lying: s.on.e && s.on.e.state == 'dead'}); CAMV.see.p[3] = s.on.w || 1.5 } RISE.fill = s.on && s.on.k ? s.on : null;
  const cut = i ? smooth(0, .45, q) : 1, out = i < F.length - 1 ? smooth(s.d, s.d - .4, q) : 1;
  return {cam: v.cam, D, fov: v.fov, foc: s.foc, cut: cut * out, air: s.air};
}
