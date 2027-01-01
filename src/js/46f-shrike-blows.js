/* ===== What the Shrike does to people (46e-kinds-fight MFIGHT; 53g-shrike-fly; docs/work/shrike.md) =====
   On foot: two quick slashes with the claws of its wings and a stab with its beak, the last. In the air: the same at whoever is right
   there, a snatch that lifts them, and the fall: it folds its wings and comes down on them. The higher it began, the worse; from
   high up it is death. The path is set just before it lands, so a jump aside at the end saves them, and then it lies there.
   The times and numbers of its blows are here. Which movement shows each of them is said by the file that has the movements, so that a
   blow never asks for one that is not there. */
for (const k in MFIGHT) MFIGHT[k][3] = {...MFIGHT[k][0]};
Object.assign(MFIGHT.claw[3], {from: .24, at: ['che', 'che', 'nec'], t0: [0, .04, .04], chain: [.42, .42, .74], len: [.7, .7, .98], kn: [.6, .6, 1.25], D: [.72, .72, 1.05]});
MFIGHT.hit[3] = {snd: ['tear', 'stab'], v: .8, stop: .03};
Object.assign(MON_DIE, {sky: 'Crushed from the sky', dropped: 'Dropped from the sky', peck: 'Pecked to death', wing: 'Slashed by its wings'});
{ const f = mfHow; mfHow = (m, how) => isShrike(m) ? ({claw: 'wing', backhand: 'peck'}[how] || how) : f(m, how) }

/* ---------- the fall ---------- */
/* who it would fall on: under its dot, else nearest to where it looks, with nothing in between; steep enough to be a fall */
/* could somebody up there really see them (owner message 477: the offer to dive gave away people under the trees)? Leaves are as good as a
   wall once there is a good armful of them in between; in the dark only from near; and never through smoke, a hill or a roof (flyClear) */
function skySees(m, h) {
  const a = m.at && m.aimO || add(m.pos, [0, flyMid, 0]), b = add(h.pos, [0, h.prone || h.state != 'ok' ? .3 : 1.2, 0]), D = dist(a, b), n = ceil(D / .7); if (D > lerp(24, 90, smooth(.05, .7, senseLight(h)))) return false; let c = 0;
  for (let i = 1; i < n; i++) { const p = mix3(a, b, i / n); let q = 0; treesNear(p[0], p[2], t => { if (q || !crowned(t)) return; const lo = (TREES[t.sp].lo ?? .4) * t.H, y = p[1] - t.y; if (y < lo || y > t.H) return; if (hypot(p[0] - t.x, p[2] - t.z) < t.H * .2 * (1.15 - .8 * (y - lo) / (t.H - lo))) q = 1 }); if (q && (c += D / n) > 1.4) return false }
  return los(a, b);
}
function diveAim(m) {
  const o = add(m.pos, [0, flyMid, 0]), d = m.at ? norm(sub(m.at, m.aimO || o)) : aimDir(m), O = m.at && m.aimO || o; let b = null, bs = .14;
  for (const h of hunters()) {
    if (!alive(h) || h.kst || h.state == 'held' || h.state == 'pinned') continue; const c = add(h.pos, [0, .9, 0]), y = m.pos[1] - h.pos[1]; if (y < MTYPES[3].fly.crush[0] || dist2(h.pos, m.pos) > y * 1.5 + 1) continue;
    const v = sub(c, O), a = acos(clamp(dot(norm(v), d), -1, 1)), s = a - 1.1 / max(4, len(v)); if (s < bs && flyClear(o, c) && (m.ai && !m.human || skySees(m, h))) { bs = s; b = h }
  }
  return b;
}
/* I.on: whom (an AI says so itself) */
function diveAt(m, I) {
  const w = wingOf(m), h = m.pos[1] - flyFloor(m.pos), H = I.on != null ? G.ents.find(x => x.id == I.on) : diveAim(m); if (!H && h < MTYPES[3].fly.crush[0]) return false;
  /* nobody there: down to its dot (owner message 399), never flatter than one in three */
  let p = null; if (!H && m.at && m.pos[1] - m.at[1] > 1 && dist2(m.at, m.pos) < h * 3) p = [...m.at]; else if (!H) { const f = m.at ? sub(m.at, m.pos) : mul(aimDir(m), 60), l = hypot(f[0], f[2]) || 1, r = min(l, h * 3); p = [m.pos[0] + f[0] / l * r, 0, m.pos[2] + f[2] / l * r]; p[1] = terrainH(p[0], p[2]) }
  m.anim = null; m.dvY = m.pos[1]; m.dvP = p; m.dvD = null; m.dvF = 0; shrikeSet(m, {dive: 1, ld: 0, from: round(H ? m.pos[1] - H.pos[1] : h), at: H ? H.id : null}); emit('snd', {n: 'growl', p: m.pos, id: m.id, v: 1}); return true;
}
function flyDive(m, dt) {
  const w = wingOf(m), F = MTYPES[3].fly, H = w.at != null ? G.ents.find(x => x.id == w.at) : null, sp = len(m.vel);
  /* a page that has taken over the night in the middle of a fall knows only what every page knows */
  if (m.dvF == null) { m.dvF = w.t; m.dvY = (H ? H.pos[1] : flyFloor(m.pos)) + w.from; m.dvD = sp > 1 ? norm(m.vel) : null; m.dvP = null }
  if (H) H.tmp = max(H.tmp || 0, G.t + .3);
  /* at them, a little ahead of who walks; the last part of the way it can no longer turn: who runs flat out just then gets away */
  let T = H && H.state != 'held' ? add(H.pos, mul([H.vel[0], 0, H.vel[2]], min(1, dist(H.pos, m.pos) / F.dive) * .3)) : m.dvP; if (!T) T = m.dvP = m.dvD ? madd(m.pos, m.dvD, 40) : add(m.pos, [0, -40, 0]);
  const d = norm(sub(T, m.pos)), left = dist(T, m.pos) / max(12, sp), D = m.dvD || (m.dvD = d);
  if (left > .6) { const a = acos(clamp(dot(D, d), -1, 1)), k = a < .001 ? 1 : min(1, 3.4 * dt / a); m.dvD = norm(mix3(D, d, k)) }
  m.yaw = dampA(m.yaw, atan2(m.dvD[0], m.dvD[2]), 8, dt); m.dvF += dt; const v = min(F.dive, 6 + 34 * m.dvF); m.vel = mul(m.dvD, v); const v0 = [...m.vel]; const q0 = [...m.pos];
  const r = flyGo(m, dt, 1), stuck = dot(sub(m.pos, q0), m.dvD) < v * dt * .5; let near = H && alive(H) && dist2(H.pos, m.pos) < F.hit && m.pos[1] - H.pos[1] < .9, low = 0;
  /* a fence, a rock or a car beside them does not save them, and it does not hang over one either: it is down */
  if (!near && !r.floor && r.hit && stuck) { const e = H && dist2(H.pos, m.pos); if (H && alive(H) && e < 2.1 && abs(m.pos[1] - H.pos[1]) < 2 && monCanTouch(m, H)) { const k = min(1, .8 / max(e, .1)); m.pos[0] = lerp(H.pos[0], m.pos[0], k); m.pos[2] = lerp(H.pos[2], m.pos[2], k); near = true } else low = m.pos[1] - flyFloor(m.pos) < 1.8 ? 1 : 0 }
  if (r.floor || near || low) { const h = m.dvY - (near ? H.pos[1] : m.pos[1]); m.vel = mul(m.vel, .12); if (near) m.pos[1] = max(surf(m.pos[0], m.pos[2], H.pos[1] + .6), min(m.pos[1], H.pos[1] + .5));
    flyDown(m); if (deepAt(m.pos)) m.ground = false; if (crushUnder(m, max(h, F.crush[0]))) m.cd = .55; else if (H) flyMissed(m); else m.cd = .5;/* (on the ground because it wanted to be there) */ return }
  /* a tree or a wall, not one it only brushes past: that is a crash, and nobody else is hurt */
  if ((r.hit || r.crown) && stuck) { flyCrash(m, v, v0); return }
  if (m.dvF > 4) { m.cd = .6; shrikeSet(m, {dive: 0, at: null}) }
}
/* everybody it came down on from h metres; true when there was somebody */
function crushUnder(m, h) {
  const F = MTYPES[3].fly, [a, b] = F.crush; let n = 0; if (h < a) return false; const u = clamp((h - a) / (b - a)), main = hunters().filter(H => alive(H) && !H.kst).sort((p, q) => dist2(p.pos, m.pos) - dist2(q.pos, m.pos))[0];   // (whoever is under it takes its whole weight, those pressed close by half of it)
  for (const H of hunters()) {
    if (!alive(H) || H.kst || H.state == 'held' && H.by == m.id || H.state == 'pinned' || dist2(H.pos, m.pos) > F.hit + (H.state == 'ok' ? 0 : .3) || abs(H.pos[1] - m.pos[1]) > 1.6 || !monCanTouch(m, H)) continue;
    n++; H.tmp = G.t + 1.2;/* (what follows is not its foot: 46c trample) */ const P = H.rig && H.rig.w, at = P && P.che ? [...P.che] : add(H.pos, [0, .9, 0]), D = (u >= 1 && H === main ? 400 : lerp(...F.hurt, u) * rnd(.93, 1.07)) * (H === main ? 1 : .5), f = dirOf(m.yaw); m.crN = u;
    H.ground && (H.vel = [0, -2, 0]); monHitH(m, H, D / mtOf(m).hit, [f[0] * .25, -.95, f[2] * .25], u > .25 ? 1 : .96, 'sky', at); H.fallK = [f[0] * .5, -1, f[2] * .5];
    if (alive(H)) { H.stun = max(H.stun || 0, .8 + 1.2 * u); if (random() < u * .8) breakLimb(H, floor(random() * 4)) } else emit('snd', {n: 'crunch', p: at});
  }
  const g = [...m.pos]; emit('smash', {p: g, r: 1.5, n: .4 + .7 * u, id: m.id}); emit('snd', {n: 'land', p: g, v: 1, id: m.id}); if (n) m.hs = .08; return n > 0;
}
function flyMissed(m) { const F = MTYPES[3].fly; m.vel = [0, m.vel[1], 0]; m.wv = [0, 0]; m.anim = null; m.cd = .4; shrikeSet(m, {stun: 1, left: F.miss}) }

/* ---------- in the air, at whoever is right there ---------- */
function airTarget(m, R) {
  const f = dirOf(aimYaw(m)); let b = null, bs = 1e9; for (const h of hunters()) {
    if (!alive(h) || h.kst || h.state == 'held' || h.state == 'pinned' || h.grabT > G.t) continue; const v = sub(h.pos, m.pos), r = hypot(v[0], v[2]); if (r > R || v[1] > 1.6 || v[1] < -R) continue;
    const c = r < 1.5 ? 1 : (v[0] * f[0] + v[2] * f[2]) / r; if (c < .55 || !flyClear(add(m.pos, [0, flyMid, 0]), add(h.pos, [0, 1, 0])) || !(m.ai && !m.human) && !skySees(m, h)) continue; const s = (1 - c) * 6 + len(v) * .35; if (s < bs) { bs = s; b = h }
  }
  return b;
}
function airBlows(m, I, dt) {
  if (m.anim && m.anim.cx != null && (I.atk || I.grab)) m.anim = null;
  if (m.cd <= 0 && !m.anim && m.stag < .3) {
    if (I.grab) {
      const H = I.on != null ? G.ents.find(x => x.id == I.on) : airTarget(m, 7.5); m.anim = {n: 'grab', t: 0, len: 1, tg: H ? H.id : null, rt: 0, low: H && lowBody(H) ? 1 : 0, hd: H ? atan2(H.pos[0] - m.pos[0], H.pos[2] - m.pos[2]) : aimYaw(m)}; m.cd = .5; emit('snd', {n: 'mswing', p: m.pos, id: m.id, v: .8});
    } else if (I.atk || m.qAtk) {
      m.qAtk = 0; const n = airTarget(m, 3), h = m.pos[1] - flyFloor(m.pos), D = !n && h >= MTYPES[3].fly.crush[0] || I.on != null && h >= MTYPES[3].fly.crush[0]; if (D && !domeFront(m, 3.6) && diveAt(m, I)) return; monSwipe(m); if (n) m.anim.tg = n.id;
    }
  }
  monCombatStep(m, flyIdle(I), dt);
}
/* a slash or a snatch at somebody carries it to them; it turns after them only so fast */
function airReach(m, dt) {
  const a = m.anim; if (!a || a.hit || a.tg == null || a.n != 'claw' && a.n != 'grab') return null; const H = G.ents.find(x => x.id == a.tg); if (!H || !alive(H)) return null;
  const L = add(H.pos, mul([H.vel[0], 0, H.vel[2]], .12)), v = sub(add(L, [0, a.n == 'grab' ? .1 : 0, 0]), m.pos), want = atan2(v[0], v[2]), r = hypot(v[0], v[2]); if (a.t > .6) return null;
  a.hd = wrapA((a.hd ?? want) + clamp(wrapA(want - (a.hd ?? want)), -2.4 * dt, 2.4 * dt)); m.yaw = dampA(m.yaw, a.hd, 14, dt); const go = min(a.n == 'grab' ? 13 : 9, max(0, r - (a.n == 'grab' ? .8 : 1.5)) / .12); return [sin(a.hd) * go, clamp(v[1] * 6, -11, 5), cos(a.hd) * go];
}

/* ---------- carried ----------
   It lifts them a short way, slowly, and lets go: any blow, Grab or Drop. After a few seconds it can hold them no longer. They fight
   free as from any grab, and fall then too */
function airHold(m, I, dt) {
  const K = MTYPES[3].fly.carry, v = G.ents.find(x => x.id == m.vic); const dead = v && v.state == 'dead';
  if (!v || (dead ? !bodyWhole(v) : !alive(v) || v.state != 'held')) { monRelease(m, v && !dead && v.by !== m.id ? null : v, 'drop'); return } if (dead) { v.by = m.id; bodyLimp(m, v) }/* (as on foot: 46g) */
  m.ht = (m.ht || 0) + dt; m.hold0 = m.hold0 || 0; const w = wingOf(m); m.airH = (m.airH || 0) + dt;
  if (m.ht > .5 && (I.atk || I.thr || I.grab || I.g || I.use) || m.airH > K.t) { flyDrop(m, v); return }
  flyTurn(m, dt); const r = flyMove(m, I, dt, {run: K.run, up: K.up, down: 4, high: K.high}); if (!dead) holdPlace(m, v);
  if (r.floor && r.down && !deepAt(m.pos)) flyDown(m);
}
function flyDrop(m, v) { const f = [m.vel[0], 0, m.vel[2]]; m.airH = 0; monRelease(m, v, 'drop'); m.cd = .8;
  /* a body goes on the way it was going, and is a weight to whoever stands under it (46g bodyFly) */
  if (v.state == 'dead') { v.flyV = [f[0] * .8, -1.5, f[2] * .8]; v.flyT = 2.2; v.flyBy = m.id; v.flyP = null; v.flyH = norm([f[0] + 1e-3, 0, f[2]]); v.flyA = G.t; v.muF = G.t + 7; emit('fling', {id: v.id, v: v.flyV}); return }
  if (alive(v)) { v.vel = [f[0] * .7, -.5, f[2] * .7]; if (v.scrN < G.t + 1) { v.scrN = 0; scream(v, 1) } } }
/* where they come down from its grip is its doing, however it opened */
{ const f = monRelease; monRelease = (m, v, how) => { f(m, v, how); if (isShrike(m)) { m.airH = 0; if (v && wingOf(m).air) { v.drBy = m.id; v.drT = G.t + 3 } } } }
{ const f = monSeize; monSeize = (m, H) => { f(m, H); if (isShrike(m)) m.airH = 0 } }
{ const f = fallHurt; fallHurt = (e, v, b) => { const l = e.life, r = f(e, v, b); if (r && !e.mon && e.drT > G.t) { e.drT = 0; const m = G.ents.find(x => x.id == e.drBy); e.lastHow = 'dropped'; e.lastMon = e.drBy; if (m) m.sd = (m.sd || 0) + min(l, max(0, l - e.life)) } return r } }
