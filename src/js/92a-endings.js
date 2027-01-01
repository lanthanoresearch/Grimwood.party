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
  if (!finRoom(p) || sweep(a, p, .22) < .96) return false;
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
      const s = all ? cos(y - want) : -1e9; if (s > bs) { bs = s; best = y }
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
    for (let d = 1.5; d <= hi; d += 1.5) { const q = madd(p, f, d), g = terrainH(q[0], q[2]); if (abs(g - h0) > 1.1 || waterAt(q[0], q[2]) != null || rimDist(q[0], q[2]) > -6 || structAt(q[0], q[2])) { l = d - 1.5; break } h0 = g }
    if (l < lo) continue; const q = madd(p, f, l); l *= sweep(a, [q[0], terrainH(q[0], q[2]) + r + .5, q[2]], r); if (l < lo) continue;
    const s = score(y, l); if (s > bs) { bs = s; best = {f, l, y} }
  }
  return best;
}
/* somewhere to stand on foot near x, z */
const finStand = (x, z, y, rad = .55) => { const g = surf(x, z, y + .8); return abs(g - y) < 1 && waterAt(x, z) == null && rimDist(x, z) < -3 && sweep([x, g + rad * .8 + .3, z], [x, g + rad * .8 + 1.1, z], rad) >= 1 ? g : null };
const finFell = R => { const P = (R.P || []).filter(p => !p.ok && !p.ov).sort((a, b) => b.at - a.at); for (const p of P) { const e = G.ents.find(e => e.id == p.id); if (e && !e.out && !rimOver(e.pos)) return e } return null };
const finMid = e => { const W = e.rig && e.rig.w; return W && W.pel && W.che ? mix3(W.pel, W.che, .5) : add(e.pos, [0, .4, 0]) };

/* ---------- the scenes ---------- */
/* the plain sunrise, on these people or on this one that goes: a shot out of 92-cutscenes' own camera */
function finLight(subj, mon, d, T) { const L = lightSet(subj, mon);
  for (const e of G.ents) if (alive(e) && !subj.includes(e) && dist2(e.pos, L.cam0) < 5) e.pos = [e.pos[0], e.pos[1] - 500, e.pos[2]];   // (whoever happens to stand where the camera goes is left out)
  return {d, foc: subj[0], but: mon, L, cam: (t, u, dt) => lightCam(L, dt, t * T, RISEL)} }
function finMorning(R) {
  const m = monsters().filter(alive), D = finLen(R), H = lightWho(1); if (!m.length || !H.subj.length || H.mon) return null;
  /* the one nearest to them; it walks off close past the camera, then the living */
  const c = H.subj[0].pos, q = m.sort((a, b) => dist2(a.pos, c) - dist2(b.pos, c))[0]; if (!finOut(q)) return null;
  const a = finLight([q], q, D * .48, 1.35), b = finLight(H.subj, null, D * .52, 1.6); b.t0 = 2.4; b.begin = () => { q.pos = [q.pos[0], q.pos[1] - 500, q.pos[2]] }; return [a, b];
}
/* a creature that ended the night up a tree, in a house or in the water stands on open ground near there in the film */
/* (a Shrike in the air or on a tree top is put on the ground with its wings folded) */
function finFold(m) { const w = isShrike(m) && wingOf(m); if (!w || !w.air && !w.perch) return false; shrikeSet(m, {air: 0, dive: 0, ld: 0, perch: 0}); w.k = 0; m.sit = null; return true }
function finOut(m) {
  const up = finFold(m); if (!up && m.state != 'tree' && !structAt(m.pos[0], m.pos[2]) && waterAt(m.pos[0], m.pos[2]) == null && !rimOver(m.pos) && rimDist(m.pos[0], m.pos[2]) < -14) return true;
  for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 5 + i * .7, x = m.pos[0] + cos(a) * r, z = m.pos[2] + sin(a) * r; if (rimDist(x, z) < -20 && spotOK(x, z, 0, 1.6)) { m.pos = [x, terrainH(x, z), z]; m.state = 'ok'; m.anim = null; m.vic = null; m.ground = true; m.rig.first = 1; return true } }
  return false;
}
function finGone(R) { const m = monsters().find(alive); return m && finOut(m) ? [finLight([m], m, finLen(R), RISEL / finLen(R))] : null }

/* it is dead: slowly round it, low; whoever lived and was near stands about it and looks */
function finKilled(R) {
  const M = monsters().filter(m => !alive(m) && !rimOver(m.pos)).sort((a, b) => (a.deadT || 0) - (b.deadT || 0)), m = M[0]; if (!m) return null;
  const c = finMid(m), g = surf(c[0], c[2], c[1] + .6), w = waterAt(c[0], c[2]); if (w != null && w > g + .8) return null; c[1] = max(c[1], g + .5);
  const near = hunters().filter(e => alive(e) && !e.kst && dist2(e.pos, c) < 45), was = near.map(e => [...e.pos]);
  for (const e of near) e.pos = [e.pos[0], e.pos[1] + 900, e.pos[2]];   // (they do not stand in the way of finding the camera)
  const A = finArc(c, [6.4, 5.4, 4.6, 3.8], .85, .95, [m]); near.forEach((e, i) => { e.pos = was[i] }); if (!A) return null;
  /* they stand on the far side and at the flanks, never in front of the lens */
  let n = 0; const at = [];
  for (const e of near.sort((a, b) => dist2(a.pos, c) - dist2(b.pos, c))) {
    let put = null; for (let k = 0; k < 26 && !put; k++) { const j = n + k, s = j % 2 ? 1 : -1, y = A.y + PI + s * (.28 + floor(j / 2) * .42), r = 2.7 + (j % 3) * .35 + floor(k / 9) * .6; if (abs(wrapA(y - A.y)) < 1.25) continue; const x = c[0] + sin(y) * r, z = c[2] + cos(y) * r, h = finStand(x, z, g); if (h != null && !at.some(q => hypot(q[0] - x, q[2] - z) < .8)) put = [x, h, z] }
    if (!put) continue; n++; at.push(put); e.pos = put; e.yaw = e.look = atan2(c[0] - put[0], c[2] - put[2]); e.rig.first = 1; if (e.state == 'down') e.state = 'ok';
  }
  const D = finLen(R), L = near.filter(e => at.includes(e.pos));
  return [{d: D, foc: m, on: {e: m, a: c, w: 1.7, k: .8}, act(dt, t) { for (const e of L) { e.pitch = -.32 + .05 * sin(t * .5 + e.id); e.look = e.yaw + .12 * sin(t * .4 + e.id * 2) } }, cam(t, u) { const y = A.y + (u - .5) * .95, p = finAt(c, y, lerp(A.r, A.r * .86, u), lerp(A.h, A.h + .35, u)); return {cam: p, aim: add(c, [0, lerp(.35, .5, u), 0]), fov: lerp(.52, .45, u)} }}];
}

/* everybody is dead: the last of them, and it over them; then it turns and goes */
function finTaken(R) {
  const v = finFell(R), m = v && (monsters().find(m => alive(m) && m.id == (v.kst ? v.by : v.lastMon)) || monsters().filter(alive).sort((a, b) => dist2(a.pos, v.pos) - dist2(b.pos, v.pos))[0]); if (!v || !m) return null;
  const c = finMid(v), g = surf(c[0], c[2], c[1] + .6), w = waterAt(c[0], c[2]); if (structAt(c[0], c[2]) || w != null && w > g + .3) return null; c[1] = max(c[1], g + .25);
  /* beside them, then away from there by a way that is free, and the camera where it sees both and is not in that way */
  let best = null, bs = -1e9; const keep = [...m.pos]; m.pos = [m.pos[0], m.pos[1] + 900, m.pos[2]];
  for (let k = 0; k < 12; k++) {
    const y = k * TAU / 12, q = [c[0] + sin(y) * 1.75, 0, c[2] + cos(y) * 1.75], h = finStand(q[0], q[2], g, .95); if (h == null) continue; q[1] = h;
    const W = finWay(q, 11, 17, .95, a => cos(a - y)); if (!W || cos(W.y - y) < .2) continue;
    const mid = mix3(c, q, .45); mid[1] = g + 1.1; const A = finArc(mid, [7.2, 6.2, 5.4], .95, .3, [v, m], y + PI + (sin(W.y - y) > 0 ? -.5 : .5)); if (!A || cos(A.y - W.y) > .35) continue;
    const s = cos(A.y - SUNWAY - PI) * .6 - abs(abs(wrapA(A.y - W.y)) - 2.2); if (s > bs) { bs = s; best = {q, W, A, mid, y} }
  }
  m.pos = keep; if (!best) return null; const {q, W, A, mid} = best, D = finLen(R), go = D * .36;
  m.state = 'ok'; m.pos = [...q]; m.yaw = m.look = atan2(c[0] - q[0], c[2] - q[2]); m.anim = null; m.vic = null; m.carry = m.carryBig = null; m.ground = true; m.roarT = 0; m.rig.first = 1;
  return [{d: D, foc: v, but: m, on: {e: v, a: add(c, [0, .2, 0]), w: 2.4, k: 1.3}, act(dt, t) {
    if (t < go) { m.vel = [0, 0, 0]; m.crouch = t < go - 1.3; m.pitch = -.7; m.look = m.yaw + .15 * sin(t * .7) }
    else { m.crouch = false; m.pitch = 0; m.yaw = dampA(m.yaw, W.y, 1.8, dt); m.look = m.yaw; const l = hypot(m.pos[0] - q[0], m.pos[2] - q[2]), s = smooth(go, go + 1.6, t) * 1.55 * max(.1, cos(wrapA(m.yaw - W.y))) * smooth(W.l, W.l - 1.5, l); m.vel = mul(W.f, s); m.pos = madd(m.pos, m.vel, dt); m.pos[1] = surf(m.pos[0], m.pos[2], m.pos[1] + .6) }
  }, cam(t, u) { const y = A.y + (u - .5) * .24, k = smooth(.3, 1, u); return {cam: finAt(mid, y, lerp(A.r, A.r * .86, u), lerp(A.h + .25, A.h, u)), aim: add(mix3(mid, c, .25 + .45 * k), [0, lerp(.25, -.15, k), 0]), fov: lerp(.50, .44, u)} }}];
}

/* the last one standing: from up and away down to them, alone in the light */
function finLast(R) {
  const L = R.P.filter(p => p.ok).map(p => G.ents.find(e => e.id == p.id)).filter(e => e && alive(e) && !e.kst && !rimOver(e.pos)), e = L.includes(G.me) ? G.me : L[0]; if (!e || e.state != 'ok' || structAt(e.pos[0], e.pos[2]) || waterAt(e.pos[0], e.pos[2]) != null) return null;
  const c = add(e.pos, [0, 1.35 * sizeOf(e), 0]); let A = null; for (const m of monsters()) if (alive(m)) m.pos = [m.pos[0], m.pos[1] - 500, m.pos[2]];   // (alone: whatever is still out there is not in the picture)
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
const finUp = L => { for (const e of L) { e.seat = e.hfig = null; e.vel = [0, 0, 0]; e.pos = [e.pos[0], -400, e.pos[2]]; e.rig.first = 1 } };
/* it is in the picture (54i draws HV.S; finOver takes it away) */
function finHeli(H, o) { HV.film = 1; HV.S = {H, rope: null, beam: null, day: .7, ...o} }
function finOver() { if (HV.film) { HV.film = 0; HV.S = null } if (RISE.film) for (const s of RISE.film) if (s.end) fenced('ending', s.end); RISE.film = null; RISE.fill = null }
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
function finFill(LC) { const f = RISE.fill; if (!f || G.phase != 'rise') return; const k = f.k * smooth(0, 5, RISE.t), a = f.a; LC.push({p: add(a, [CAMV.D ? -CAMV.D[0] * 2.6 : 0, 3.6, CAMV.D ? -CAMV.D[2] * 2.6 : 0]), c: [5.2 * k, 4.6 * k, 4.9 * k], r: 13, keep: 1, i: 61}) }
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
  const f = FINALES[R.w]; finOver(); if (!f) return null; const L = f(R); if (!L || !L.length || L.some(s => !s || !(s.d > 0))) return null; let t = 0; for (const s of L) { s.at = t; t += s.d } return L;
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
