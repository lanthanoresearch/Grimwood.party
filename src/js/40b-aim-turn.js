/* ===== Acting where the dot is (owner: "walking toward the camera and attacking makes him turn around, attack where the
   dot is") =====
   A player's input carries I.at: the point in the world under the middle of their screen (87-aim-dot aimUnder), so the
   host needs no camera to know what the dot covers. Every blow, shot and throw of a player goes there, whichever way
   the body was walking: the body turns round first (fast, but over a few tenths of a second, the feet stepping round
   with it) and the moment of the hit waits for the turn. The AI has no dot (e.at is null): it acts along its look, as
   it always did. Used by the host and by a guest's own prediction (72-netsync), so the two agree. */
const TURN = {hun: 14, hunMax: 13, mon: 16, monMax: 11, low: 6, lowMax: 5, wait: .35};
/* the way e's next blow goes (yaw): to the dot, else where it looks */
function aimYaw(e) {
  const a = e.at; if (!a) return e.look;
  const x = a[0] - e.pos[0], z = a[2] - e.pos[2]; return hypot(x, z) > .45 ? atan2(x, z) : e.look;
}
/* the direction from o to the dot, else where e looks */
function aimFrom(e, o) {
  if (!e.at) return aimDir(e);
  const v = sub(e.at, o); return len(v) > .6 ? norm(v) : aimDir(e);
}
/* turn the body toward want: eased, and never faster than cap (rad/s) */
function turnTo(e, want, rate, cap, dt) {
  const d = wrapA(want - e.yaw) * (1 - exp(-rate * dt));
  e.yaw = wrapA(e.yaw + clamp(d, -cap * dt, cap * dt));
}
/* moving away from where the blow goes (walking toward the camera and striking): you step back, you do not run backwards */
function blowBack(e, wx, wz) {
  const a = e.anim; if (!e.at || !a || a.n == 'shot') return false;
  const l = hypot(wx, wz); if (l < .1) return false;
  const y = aimYaw(e); return (wx * sin(y) + wz * cos(y)) / l < -.2;
}

/* ---------- people ---------- */
/* which way the body faces: the way you walk; the look in first person, aiming or turned far from it; the dot in a blow */
function hunYaw(e, I, want, wx, wz, aim, dt) {
  const vv = hypot(e.vel[0], e.vel[2]), look = I.yaw ?? e.look;
  /* crouched you shuffle round, foot by foot (owner message 236) */
  if (e.crouch && !stillAct(e)) { const go = want && !I.fp && !aim && !e.anim; if (go || I.fp || aim || e.anim || abs(wrapA(look - e.yaw)) > .85 || e.turn) { const to = go ? atan2(wx, wz) : I.fp ? look : aimYaw(e); e.turn = !go && abs(wrapA(to - e.yaw)) > .15; easeTurn(e, to, LOWT.duck, dt) } else e.tv = 0; return }
  if (I.fp && !stillAct(e)) { e.yaw = dampA(e.yaw, look, 11, dt); return }
  if (want && !aim && !(e.anim && e.anim.n != 'shot') && !stillAct(e)) { turnTo(e, vv > .5 ? atan2(e.vel[0], e.vel[2]) : atan2(wx, wz), vv > .5 ? 6.5 : 3.6, TURN.hunMax, dt); return }
  if (e.anim || aim) {
    e.turn = abs(wrapA(look - e.yaw)) > .15;
    if (e.prone) turnTo(e, aimYaw(e), TURN.low, TURN.lowMax, dt);
    else turnTo(e, aimYaw(e), e.anim || e.aq > 0 ? TURN.hun : 9, TURN.hunMax, dt);
  } else if (abs(wrapA(look - e.yaw)) > 1.05 || e.turn) { e.turn = abs(wrapA(look - e.yaw)) > .15; e.yaw = dampA(e.yaw, look, 4, dt) }
}
/* a player's swing or throw, drawn back, hangs there until the body has come round to it (host only; anim.sp goes over
   the network with the animation). hit: when in the animation it lands */
function blowWait(e, hit, dt) {
  const a = e.anim; if (!a) return;
  if (e.bwA !== a) { e.bwA = a; e.bwT = 0 }
  if (a.hit || !e.at) { if (e.bwT) a.sp = 0; return }
  if (a.t >= hit - .1 && abs(wrapA((a.hd ?? aimYaw(e)) - e.yaw)) > .4 && e.bwT < TURN.wait) { e.bwT += dt; a.sp = 1e-3 }
  else if (e.bwT) a.sp = 0;
}
/* who a person's swing lands on (melee in 40-sim, and the dot: the same answer): the creature before a person; of two,
   the one nearest the dot. Nobody behind a wall, and the next one who can be reached instead (46c blowFree) */
function meleePick(e, W) {
  const f = dirOf(aimYaw(e)), R = W.r * reachOf(e), score = (c, r) => e.at ? (1 - c) * 6 + r * .3 : r;
  let b = null, bs = 1e9;
  for (const m of monsters()) {
    if (!alive(m)) continue;
    const v = sub(m.pos, e.pos), r = hypot(v[0], v[2]); if (r > R + (skinIs(m) ? .2 : .75) || abs(v[1]) > 2.4) continue;
    const c = r > 1 ? (v[0] * f[0] + v[2] * f[2]) / r : 1; if (c < .55) continue;
    const s = score(c, r); if (s < bs && blowFree(e, m)) { bs = s; b = m }
  }
  const own = e.ai && !e.human; if (b || !ffOn() || own && !e.ai.mad) return b;   // (the AI never hits its own, but for the one it has turned on: 50b-grudge)
  for (const h of hunters()) {
    if (h === e || own && !madAt(e, h) || !alive(h) || h.kst || h.state == 'held' || h.state == 'pinned') continue;
    const v = sub(h.pos, e.pos), r = hypot(v[0], v[2]); if (r > R * .82 || abs(v[1]) > 1.8) continue;
    const c = r > .3 ? (v[0] * f[0] + v[2] * f[2]) / r : 1; if (c < .82) continue;
    const s = score(c, r); if (s < bs && blowFree(e, h)) { bs = s; b = h }
  }
  return b;
}

/* ---------- throwing onto the dot ----------
   The direction to throw in from o (at sp m/s, plus up m/s straight up, let go st metres out) so that the thing comes
   down on T: the flatter of the two arcs, in the flight bodyStep gives it (gravity 10.5, drag .9985 every 1/120 s).
   ok is false when T is too far: then it is thrown as far that way as it goes. */
function throwDir(o, T, sp, up, st) {
  const v = sub(T, o), R = hypot(v[0], v[2]), y = atan2(v[0], v[2]), K = .18, g = 10.5;
  const dir = p => [sin(y) * cos(p), sin(p), cos(y) * cos(p)];
  if (R < .4) return {d: norm(v), ok: true};
  /* how far above T it passes, thrown at pitch p */
  const f = p => {
    const vx = sp * cos(p), r = R - st * cos(p); if (r <= .02) return v[1] < 0 ? 1 : -1;
    const q = K * r / vx; if (q >= 1) return -1e3;
    return st * sin(p) + (sp * sin(p) + up + g / K) * q / K + g * Math.log(1 - q) / (K * K) - v[1];
  };
  let a = -1.35, best = a, bf = f(a); if (bf >= 0) return {d: norm(v), ok: true};
  for (let p = a + .07; p < .95; p += .07) {
    const q = f(p);
    if (q >= 0) { let lo = a, hi = p; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (f(m) >= 0) hi = m; else lo = m } return {d: dir(hi), ok: true} }
    if (q > bf) { bf = q; best = p }
    a = p;
  }
  return {d: dir(min(best, .7)), ok: false};
}
/* how each thing leaves the hand: from where, how fast, how much lift, how far out it is let go */
function throwHow(e) {
  if (e.mon) { const v = thrownV(e.tool && e.tool.k)/* 88k-hurl */; return {o: add(e.pos, [0, 3.1, 0]), sp: v[0], up: v[1], st: 1} }
  return {o: add(e.pos, [0, e.state == 'crawl' ? .5 : eyeY(e), 0]), sp: (arms(e) < 2 ? 10 : 15) * (1 + (strOf(e) - 1) * .73), up: 2.2, st: .5};
}
function throwAim(e) { const h = throwHow(e); return e.at ? throwDir(h.o, e.at, h.sp, h.up, h.st) : {d: aimDir(e), ok: true} }

/* ---------- the creature ---------- */
/* which way it faces when no blow steers it: the way it goes; the dot while a leap is loaded or a blow falls */
function monYaw(m, want, wx, wz, look, dt) {
  const v = hypot(m.vel[0], m.vel[2]), load = m.at && m.ground && m.charge > .2 && !m.anim && !want;
  if (want && !m.anim && !load) m.yaw = dampA(m.yaw, v > 1 ? atan2(m.vel[0], m.vel[2]) : atan2(wx, wz), v > 1 ? 6 : 3, dt);
  else if (load) turnTo(m, aimYaw(m), 9, 7.5, dt);
  else monTurn(m, m.anim ? aimYaw(m) : look, dt);
}
/* a swing, a grab or a club comes round to its heading: a whole body, so never in one frame */
function monBlowTurn(m, a, dt) {
  if (a.n != 'claw' && a.n != 'grab' && a.n != 'bash' || a.hd == null || a.t >= .5) return;
  if (m.at) turnTo(m, a.hd, TURN.mon, TURN.monMax, dt); else m.yaw = dampA(m.yaw, a.hd, 18, dt);
}
/* how much longer a blow at someone behind it takes, for the turn (its charge is timed: 46-monster-play monLunge) */
const turnExtra = (m, hd) => m.at ? clamp((abs(wrapA(hd - m.yaw)) - 1.2) / TURN.monMax, 0, .2) : 0;
/* the way a leap goes: on the way it is going (owner message 436), the dot is for its blows. Running, half of it is where its weight is going already and
   half where its player steers; standing still, the way its body faces */
function leapDir(m, want, wx, wz, look) {
  const v = hypot(m.vel[0], m.vel[2]), y = m.at ? m.yaw : look;
  if (!want) return v > 2.5 ? [m.vel[0] / v, 0, m.vel[2] / v] : [sin(y), 0, cos(y)];
  const w = norm([wx, 0, wz]); if (v < 2.5) return w;
  const q = add(mul(m.vel, 1 / v), w); return hypot(q[0], q[2]) < .5 ? w : norm([q[0], 0, q[2]]);
}
/* how fast it goes over the ground in a leap loaded to c: never slower than it was running. A tap of Jump standing still is a jump on the spot, and the
   longer it loads, the further it carries */
function leapRun(m, want, c, lp) {
  const v = hypot(m.vel[0], m.vel[2]), s = (5 + 11 * c) * lp; return max(m.at && !want && v < 1.5 ? 16 * clamp((c - .35) / .65) * lp : s, min(v, 13));
}

/* ---------- letting it be ----------
   I.canc: a wind-up is called off (85b-cancel): nothing goes off, the pose eases back, nothing is used up. */
function hunCancel(e) { e.aq = 0 }
function monCancel(m) {
  m.charge = 0; m.qAtk = 0;
  const a = m.anim; if (!a || a.cx != null || a.hit) return;
  /* both fists up, or the claw or the club still going back */
  if (a.n == 'smash' && a.rel == null || (a.n == 'claw' || a.n == 'bash') && a.t < .26 && !(a.hits && a.hits.length)) { a.cx = a.t; a.len = a.t + .46; a.sp = 0; a.th = 0; a.tg = null; m.cd = 0 }
}
/* the pose of a called off blow, 1 to 0 (11-rig) */
const cxK = a => a.cx != null ? 1 - smooth(a.cx, a.cx + .45, a.t) : 1;
