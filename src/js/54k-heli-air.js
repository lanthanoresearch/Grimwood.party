/* ===== The Shrike and the helicopter (owner message 404; docs/work/rescue.md) =====
   Nothing hurts the helicopter; it is a big solid thing that hurts who flies into it:
   - its wind: under the blades it blows straight down and out along the ground, above them it sucks in. Wings there obey only in
     part (heliGust), and nobody falls on anybody through it: the fall is broken up, it tumbles;
   - its blades, and the small ones at the tail, kill;
   - its hull is solid: brushed it is pushed off, hit at speed it is a crash like any other;
   - its rope winds round a wing: out of hand for a moment (wing bit tan), and it falls meanwhile;
   - the rope itself, and the canister at its end, swing and are yanked up when something hits them, in the air or on the ground (heliKick,
     heliTouch; 54h heliSway), and hang still again after some seconds;
   - somebody on the rope who is struck by its body is knocked off when the blow is harder than their grip, and falls with what
     is left of its speed. A jerk on the rope goes along it, weaker further off. Who is at the door is out of reach.
   An AI keeps well away from all of it. The wind is the same on its own player's page (flyMove); what it meets is the host's. */
const HAIR = {
  body: .75, wing: .45,           // half its body, and what its wings add when they are open
  hold: .8,                       // how much of its will the wind takes at the worst: very hard, not impossible (message 405)
  wash: 15, out: 11, suck: 7, rough: 6,   // metres a second: down under the blades, out along the ground, in from above, how unsteady
  tan: 1.4, grip: 2.6, jerk: 6.5,         // seconds out of hand on the rope; how hard a blow (m/s) two hands hold out against; the same for a jerk on the rope
  keep: 15,                       // how far off the blades an AI stays
};
/* its sizes in its own frame: the blades (centre, radius), the small ones, boxes of the hull [half width, bottom, top, front, back] */
const heliDims = () => HC.dims || (HC.dims = {hub: [0, HC.mast, 0], R: HC.rotor, tail: HC.tail.slice(0, 3), r: HC.tail[3], box: [[...HC.hull.slice(0, 4), -3.2], [.35, .2, 1.5, -3.2, HC.hull[4] + .6]]});
const heliBack = (H, p) => { const d = sub(p, H.p); return [0, 1, 2].map(i => { const a = m3v(H.R, [i == 0, i == 1, i == 2].map(Number)); return dot(d, a) / dot(a, a) }) };
/* the wind at p: {v, k: how much of its will that takes, 0 to 1}, or null */
function heliGust(p, H) {
  const D = heliDims(), c = heliW(H, D.hub), x = p[0] - c[0], z = p[2] - c[2], y = p[1] - c[1], r = hypot(x, z), R = D.R; if (r > R * 3.4 || y > R * 2.2 || y < -90) return null;
  const ux = x / (r || 1), uz = z / (r || 1); let v, s;
  if (y < 0) {
    const w = R * (1.05 - y * .012), h = p[1] - flyMid - terrainH(p[0], p[2]), g = clamp(1 - h / 9); s = smooth(w * 1.35, w * .8, r) * (1 - .5 * clamp(-y / 55));
    const o = smooth(R * 3.3, R, r) * smooth(0, R * .5, r) * g * (1 - .4 * clamp(-y / 55)); v = [ux * HAIR.out * o, -HAIR.wash * s * (1 - .8 * g), uz * HAIR.out * o]; s = max(s, o * .7);
  } else { s = smooth(2, .75, hypot(r, y) / R); v = [-ux * HAIR.suck * .6 * s, -HAIR.suck * s, -uz * HAIR.suck * .6 * s] }
  if (s < .02) return null; const t = G.t, n = HAIR.rough * s;
  return {v: [v[0] + n * sin(t * 7.3 + p[2] * .6), v[1] + n * .7 * sin(t * 9.1 + p[0] * .5), v[2] + n * sin(t * 6.1 + 2 + p[0] * .6)], k: clamp(s * HAIR.hold)};
}
/* in the air: the wind carries it, and with a wing in the rope it only falls */
{ const f = flyMove; flyMove = (m, I, dt, o = {}) => {
  const w = wingOf(m), H = heliAt(G.t), g = H && dist2(H.p, m.pos) < 60 ? heliGust(add(m.pos, [0, flyMid, 0]), H) : null;
  if (w.tan) { const q = exp(-.5 * dt), G_ = g ? mul(g.v, 1.2 * dt) : [0, 0, 0]; m.vel = [m.vel[0] * q + G_[0], max(-15, m.vel[1] - 15 * dt + G_[1]), m.vel[2] * q + G_[2]]; return f(m, {...I, fd: null, fl: 0, q: 0, jumpHeld: 0, crouch: 0}, dt, {...o, v: [...m.vel]}) }
  if (g && g.k > .2 && m === G.me && !m.hwS) { m.hwS = 1; say('The helicopter\'s wind throws you about. Its blades kill.', 4) }
  return f(m, I, dt, g ? {...o, wd: g.v, wk: g.k} : o) } }
{ const f = flyTurn; flyTurn = (m, dt) => { if (wingOf(m).tan) m.yaw = wrapA(m.yaw + 5 * dt); else f(m, dt) } }
/* (a dive that the wind breaks up) */
function heliTangle(m, T) { const w = wingOf(m); if (m.state == 'hold') monRelease(m, G.ents.find(x => x.id == m.vic), 'free'); m.anim = null; m.qAtk = 0; m.cd = max(m.cd, T); m.tanT = G.t + T; m.tanC = G.t + T + .7; shrikeSet(m, {tan: 1, dive: 0, at: null, ld: 0, fl: 0}) }
{ const f = flyDive; flyDive = (m, dt) => {
  const w = wingOf(m), H = heliAt(G.t), g = H && dist2(H.p, m.pos) < 60 ? heliGust(add(m.pos, [0, flyMid, 0]), H) : null, t = w.at != null && G.ents.find(x => x.id == w.at);
  if (t && heliUp(t)) { shrikeSet(m, {at: null}); m.dvP = m.dvP || [t.pos[0], terrainH(t.pos[0], t.pos[2]), t.pos[2]] }   // (who hangs there is struck by its body, not pressed into a ground that is not there)
  if (g && g.k > .3 && m.pos[1] - flyFloor(m.pos) > 2.5) { heliTangle(m, .9); return } f(m, dt) } }
{ const f = diveAim; diveAim = m => { const h = f(m); return h && heliUp(h) ? null : h } }

/* ---------- what it meets (host) ---------- */
/* nearest distance between the ways a0-a1 and b0-b1, and where along the second */
function segSeg(a0, a1, b0, b1) { let b = 1e9, at = 0; const n = clamp(ceil(dist(a0, a1) / .25), 1, 40), d = sub(b1, b0), l = dot(d, d) || 1e-9; for (let i = 0; i <= n; i++) { const p = mix3(a0, a1, i / n), t = clamp(dot(sub(p, b0), d) / l), q = dist(p, madd(b0, d, t)); if (q < b) { b = q; at = t } } return [b, at] }
/* somebody on the rope meets v (m/s, a vector): over their grip they come off it, and go the way they were struck */
function heliKnock(e, m, v, most) {
  const arms = [0, 1].filter(i => okL(e, i)).length, s = len(v); if (s < most * (arms > 1 ? 1 : .55)) return false;
  heliLose(e); e.lastMon = m.id; e.drBy = m.id; e.drT = G.t + 4; fall(e, 'hit'); e.ground = false; e.vel = mul(v, .55); e.fallK = mul(v, .4); e.hurtT = G.t; e.fl = 1; emit('snd', {n: 'scream', p: e.pos, id: e.id, v: 1}); return true;
}
function heliChop(m, H, hub) {
  if (m.state == 'hold') monRelease(m, G.ents.find(x => x.id == m.vic), 'free');
  const p = add(m.pos, [0, flyMid, 0]), r = norm(sub(p, hub)), u = norm(m3v(H.R, [0, 1, 0])), t = cross(u, r);
  for (const n of ['rip', 'crunch', 'crackb']) emit('snd', {n, p, v: 1}); emit('blood', {p, r: 1.6}); hurtMon(m, 1e6, null, 'blades', 1.5);
  m.ground = false; m.vel = add(add(mul(t, 11), mul(r, 5)), H.v); m.fallK = [...m.vel]; m.fallY = m.pos[1];
}
/* dead in the air it falls as anything does, on the way it was going, and not straight down at a walk */
function deadDrop(m, p0, dt) {
  if (m.drp === 0 || m.wL != null) return; if (!m.drp) { if (p0[1] - surf(p0[0], p0[2], p0[1] + .3) < .6) { m.drp = 0; return } m.drp = [clamp(m.vel[0], -14, 14), clamp(m.vel[1], -14, 6), clamp(m.vel[2], -14, 14)] }
  const v = m.drp; v[1] = max(-30, v[1] - 20 * dt); v[0] *= exp(-.25 * dt); v[2] *= exp(-.25 * dt); const c = collide([p0[0] + v[0] * dt, p0[1], p0[2] + v[2] * dt], .6), s = surf(c[0], c[2], p0[1] + .3), y = p0[1] + v[1] * dt;
  m.pos = [c[0], max(s, y), c[2]]; m.vel = [...v]; if (y <= s) { m.drp = 0; m.vel = [0, 0, 0]; emit('snd', {n: 'land', p: m.pos, v: 1, id: m.id}) }
}
/* a jerk v on the rope at pt goes along it, weaker further off: who cannot hold on falls */
function heliJerk(h, m, pt, v) { for (const x of [...h.up]) { const e = G.ents.find(e => e.id === x[0]), r = e && heliRise(x, G.t); if (r && !(r.in > 0) && r.g >= .5 && e.state == 'ok') heliKnock(e, m, mul(v, exp(-dist(r.p, pt) / 5)), HAIR.jerk) } }
/* whatever runs into the rope or strikes at it on the ground sets it swinging: monsters, a deer, people a little (host, every step while it hangs) */
const RTOUCH = {r: .8, blow: 11, reach: 2.6, at: {claw: .3, bash: .4, slam: .5, barge: .15, stomp: .5}};
function heliTouch(h, dt) {
  if (!h.rs || h.r) return; const Q = heliRope(G.t, h); if (!Q || Q.q < .8) return;
  const low = h.dp ? Q.foot = pcTin(G.t, h, Q).bot : Q.foot;   // (the canister too)
  const meet = (p, v, R) => { const a = [p[0] - v[0] * dt, p[1], p[2] - v[2] * dt], [d, at] = segSeg(a, p, Q.top, Q.foot); return d < R ? at : -1 };
  const hit = (v, at, m) => { if (!heliKick(v, at)) return; const pt = mix3(Q.top, Q.foot, at); emit('snd', {n: 'crackb', p: pt, v: .35}); if (m) heliJerk(h, m, pt, v) };
  for (const m of monsters()) {
    if (!alive(m) || m.state == 'down' || skinIs(m)/* (as a person it is one: below) */ || dist2(m.pos, low) > 7 || isShrike(m) && wingOf(m).air) continue; const A = m.anim, w = A && RTOUCH.at[A.n], k = sizeOf(m);
    if (w != null && !A.rk && A.t > w * (A.len || 1)) { A.rk = 1; const d = [low[0] - m.pos[0], 0, low[2] - m.pos[2]], l = hypot(d[0], d[2]), y = m.yaw; if (l < RTOUCH.reach * k && low[1] - m.pos[1] < 2.6 * k && (l < .7 || (d[0] * sin(y) + d[2] * cos(y)) / l > .4)) { hit([sin(y) * RTOUCH.blow, 0, cos(y) * RTOUCH.blow], 1, m); continue } }
    if (hypot(m.vel[0], m.vel[2]) > 2) { const at = meet(add(m.pos, [0, 1.1 * k, 0]), m.vel, RTOUCH.r * k); if (at >= 0) hit(m.vel, at, m) }
  }
  if (typeof WIL == 'object') for (const g of WIL.g) for (const q of g && g.an || []) { const o = q.o; if (q.gone || !o || !(o.v > 2) || hypot(o.x - low[0], o.z - low[2]) > 2) continue; const v = [sin(o.yaw) * o.v, 0, cos(o.yaw) * o.v], at = meet([o.x, terrainH(o.x, o.z) + .7, o.z], v, .7); if (at >= 0) hit(mul(v, g.an[0].k == 'rabbit' ? .1 : .55), at) }
  if (h.dp) canHits(h, dt, Q);
  /* (people brush past it: a small nudge, never one that puts it out of reach) */
  if (h.dp && !h.kk?.some(k => G.t - k[0] < 4)) for (const e of [...hunters(), ...monsters().filter(skinIs)]) if (alive(e) && !e.kst && dist2(e.pos, low) < 2 && hypot(e.vel[0], e.vel[2]) > 3) { const at = meet(add(e.pos, [0, 1.2, 0]), e.vel, .45); if (at >= 0) { heliKick(mul(e.vel, .2), at); break } }
}
/* the canister, swinging from a blow, strikes whoever stands in its way: a bump, a stumble, off their feet or thrown, by how fast it is (owner message 420). It weighs about
   as much as they do and never kills by itself. (Let down or drawn up by the crew it is led past them) */
const CANH = {min: 1.6, per: 4.6, hurt: 3.4};
function canHits(h, dt, Q = heliRope(G.t, h)) {
  if (!Q || Q.q < .999 || !h.kk || !h.kk.some(k => G.t > k[0] && G.t - k[0] < 7)) return; const C = pcTin(G.t, h), B = pcTin(G.t - dt, h); if (!C || !B) return; const v = mul(sub(C.bot, B.bot), 1 / dt), s = len(v); if (s < CANH.min) return;
  for (const e of G.ents) {
    if (!alive(e) || e.kst || e.out || e.cnT > G.t || e.under > 0 || isShrike(e) && e.mon && wingOf(e).air || dist2(e.pos, C.bot) > 3) continue; const k = sizeOf(e), mon = e.mon && !skinIs(e), low = /down|crawl/.test(e.state) || e.prone, a = add(e.pos, [0, .25, 0]), b = add(e.pos, [0, (low ? .4 : e.crouch ? 1.1 : mon ? 2.2 : 1.6) * k, 0]);
    if (segSeg(C.bot, C.foot, a, b)[0] > PCAN.r + (mon ? .45 : .26) * k) continue; e.cnT = G.t + .9; const d0 = [v[0], 0, v[2]], dir = hypot(v[0], v[2]) > .5 ? norm(d0) : norm([e.pos[0] - C.bot[0] + .01, 0, e.pos[2] - C.bot[2]]), kn = min(2, (s - CANH.min) / CANH.per), at = mix3(C.bot, C.foot, .5);
    emit('snd', {n: 'bump', p: at, v: min(1, .35 + kn * .6), id: e.id}); e.hurtT = G.t;
    if (e.mon) { jolt(e, kn * (mon ? .5 : .9), dir); continue }
    const dmg = max(0, s - CANH.hurt) * 3; if (dmg) { e.life = max(1, e.life - dmg); e.fl = 1; emit('snd', {n: kn > .7 ? 'hurt' : 'grunt', p: e.pos, id: e.id}) } if (e.state != 'ok') continue;
    if (kn >= .95) { fall(e, 'hit'); e.vel = add(mul(dir, 1.4 + kn * 2.2), [0, .7 + kn, 0]); e.ground = false; e.fallK = [dir[0] * (1 + kn * 1.4), .25 + .3 * kn, dir[2] * (1 + kn * 1.4)] } else if (!jolt(e, kn * .9, dir)) { e.vel = add(e.vel, mul(dir, 2.4 * kn)); e.stum = max(e.stum || 0, .6) }
  }
}
/* whoever waits under it is told why */
{ const f = heliFrame; heliFrame = () => { f(); const h = G.md && G.md.hl, me = G.me, k = h && h.kk && h.kk[h.kk.length - 1]; if (!k || h.k != 'hover' || G.phase != 'play' || heliFrame.k === k[0]) return; heliFrame.k = k[0]; if (G.t - k[0] > 2/* (a page loaded again: long ago) */ || !me || me.mon || me.out || !alive(me) || heliUp(me) || hypot(k[1], k[2]) < 1.5) return;
  const s = heliPlace(h.i); if (s && dist2(s.f, me.pos) < 14 && !h.dp) say('The rope was hit. Wait until it hangs still.', 4) } }
/* at the canister with something for it, and it cannot be opened just now: why */
{ const f = heliFrame; heliFrame = () => { f(); const h = G.md && G.md.hl, me = G.me; if (!h || !h.dp || h.k != 'hover' || G.phase != 'play' || !me || me.mon || me.out || !alive(me) || me.use) return; const B = pcBox(), w = B && dist2(B.p, me.pos) < 4.5 && pcLoad(me).length ? pcWhy(me, B) : '';
  if (!w) { heliFrame.wt = 0; return } if (!heliFrame.wt) heliFrame.wt = T0; if (T0 - heliFrame.wt < .15 || T0 - (heliFrame.ws ?? -9) < 2.2) return; heliFrame.ws = T0; say(w, 2) } }
function heliMeet(m, p0, dt) {
  const H = heliAt(G.t), h = G.md && G.md.hl; if (!H || dist(H.p, m.pos) > 60 && h.k != 'hover' || dist2(H.p, m.pos) > 60) return;
  const D = heliDims(), H0 = heliAt(G.t - dt) || H, a = add(p0, [0, flyMid, 0]), b = add(m.pos, [0, flyMid, 0]), q0 = heliBack(H0, a), q1 = heliBack(H, b), n = clamp(ceil(dist(q0, q1) / .25), 1, 60), R = HAIR.body, w = wingOf(m), hub = heliW(H, D.hub);
  for (let i = 0; i <= n; i++) {
    const q = mix3(q0, q1, i / n);
    if (abs(q[1] - D.hub[1]) < R * .8 && hypot(q[0] - D.hub[0], q[2] - D.hub[2]) < D.R + R * .6 || abs(q[0] - D.tail[0]) < R * .8 && hypot(q[1] - D.tail[1], q[2] - D.tail[2]) < D.r + R * .6) { m.pos = sub(heliW(H, q), [0, flyMid, 0]); heliChop(m, H, hub); return }
    for (const [hw, lo, hi, fr, bk] of D.box) {
      const c = [0, (lo + hi) / 2, (fr + bk) / 2], k = [hw + R, (hi - lo) / 2 + R, (fr - bk) / 2 + R], d = q.map((v, j) => k[j] - abs(v - c[j])); if (d.some(v => v <= 0)) continue;
      const j = d.indexOf(min(...d)), s = Math.sign(q[j] - c[j]) || 1, N = norm(m3v(H.R, [0, 1, 2].map(v => v == j ? s : 0))), rel = sub(m.vel, H.v), vn = dot(rel, N), o = [...q]; o[j] = c[j] + s * (k[j] + .02); m.pos = sub(heliW(H, o), [0, flyMid, 0]);
      if (vn < 0) { const v0 = [...m.vel]; m.vel = madd(m.vel, N, -vn * 1.25); if (-vn > MTYPES[3].fly.crash[0]) { const v = [...m.vel]; flyCrash(m, -vn, v0); m.vel = mul(v, .6); m.wv = [m.vel[0], m.vel[2]] } else if (-vn > 2 && w.air && !w.tan) heliTangle(m, .7) } return;
    }
  }
  const Q = heliRope(G.t, h, H); if (!Q || Q.q < .05 || !(w.air || w.hit)) return; const sp = len(m.vel), wide = R + HAIR.wing * w.k; let hit = 0;
  /* (a wing or the body in the rope, or in somebody on it: that sets it swinging) */
  { const [d, at] = segSeg(a, b, Q.top, Q.foot); if (d < wide && sp > 3) heliKick(m.vel, at) }
  for (const x of [...h.up]) {
    const e = G.ents.find(e => e.id === x[0]), r = e && !(m.hkN && m.hkN[e.id] > G.t) && heliRise(x, G.t); if (!r || r.in > 0 || r.g < .5 || e.state != 'ok' || m.state == 'hold' && m.vic == e.id) continue;
    if (segSeg(a, b, add(r.p, [0, .5, 0]), add(r.p, [0, 1.6, 0]))[0] > wide + .25) continue; (m.hkN ||= {})[e.id] = G.t + .6; hit = 1; if (heliKnock(e, m, m.vel, HAIR.grip)) m.vel = mul(m.vel, .6);
  }
  if (w.tan || m.tanC > G.t || !w.air || m.state == 'hold' && hit) return; const [d, at] = segSeg(a, b, Q.top, Q.foot); if (d > wide) return;
  const pt = mix3(Q.top, Q.foot, at); emit('snd', {n: 'crackb', p: pt, v: .5}); emit('snd', {n: 'growl', p: m.pos, id: m.id, v: 1});
  heliJerk(h, m, pt, m.vel);
  m.vel = mul(m.vel, .3); heliTangle(m, HAIR.tan);
}
{ const f = monsterStep; monsterStep = (m, I, dt) => {
  if (!isShrike(m)) return f(m, I, dt); const w = wingOf(m), p0 = [...m.pos], was = alive(m);
  if (w.tan && (!w.air || G.t > (m.tanT || 0) || !was)) shrikeSet(m, {tan: 0});
  f(m, I, dt); if (!alive(m)) { deadDrop(m, p0, dt); return } if (!was || !alive(m) || !(w.air || w.hit)) return; heliMeet(m, p0, dt);
  /* (out of hand all the way down) */
  if (w.tan && w.air && m.pos[1] - flyFloor(m.pos) < .25) { const v = [...m.vel]; flyCrash(m, max(7, len(v)), v) }
} }

/* ---------- an AI keeps away from it ---------- */
{ const f = monAI; monAI = (m, A, I, dt) => {
  const r = f(m, A, I, dt); if (!isShrike(m) || !alive(m)) return r; const H = heliAt(G.t); if (!H) return r;
  const R = heliDims().R + HAIR.keep, on = I.on != null && G.ents.find(x => x.id == I.on); if ((I.atk || I.grab) && (on ? dist2(on.pos, H.p) < R || heliUp(on) : dist2(m.pos, H.p) < R)) I.atk = I.grab = 0;
  if (!wingOf(m).air) return r;
  /* where it and the helicopter will be nearest to each other within the next seconds */
  const d = sub(m.pos, H.p), v = sub(m.vel, H.v), t = clamp(-(d[0] * v[0] + d[2] * v[2]) / (v[0] * v[0] + v[2] * v[2] + .1), 0, 2.5), q = [d[0] + v[0] * t, d[2] + v[2] * t], l = hypot(...q); if (l > R || d[1] + v[1] * t > 45) return r;
  const s = hypot(d[0], d[2]) || 1, a = s < R ? [d[0] / s, d[2] / s] : l > .5 ? [q[0] / l, q[1] / l] : [d[2] / s, -d[0] / s], g = A.idx % 2 ? 1 : -1, x = a[0] + a[1] * .5 * g, z = a[1] - a[0] * .5 * g, n = hypot(x, z);
  I.mx = x / n; I.mz = z / n; I.run = 1; I.jumpHeld = 0; I.crouch = m.pos[1] - flyFloor(m.pos) > 9 && d[1] > -12 ? 1 : 0; return r } }

/* ---------- it leaves with those aboard: who is still here near it is told that it comes back ---------- */
{ const f = heliFrame; heliFrame = () => { f(); const h = G.md && G.md.hl, me = G.me; if (!h || h.k != 'fly' || !h.ab.length || heliFrame.t === h.t || G.phase != 'play') return; heliFrame.t = h.t;
  if (me && !me.mon && !me.out && alive(me) && hypot(h.a[0] - me.pos[0], h.a[1] - me.pos[2]) < 150) say('The helicopter will be back in about a minute.', 5) } }
/* whom it comes down for away from the flares is told, once each time */
{ const f = heliFrame; heliFrame = () => { f(); const h = G.md && G.md.hl, me = G.me; if (!h || G.phase != 'play' || h.i != 9 || h.k != 'fly' || !h.go || heliFrame.c === h.t) return; heliFrame.c = h.t; if (me && !me.mon && !me.out && alive(me) && h.at && hypot(h.at[0] - me.pos[0], h.at[1] - me.pos[2]) < 30) say('The helicopter has seen you. Stay where you are.', 5) } }
