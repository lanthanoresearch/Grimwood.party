/* ===== The creature's blows and grabs (docs/work/monster-combat.md) =====
   It mainly HITS. The attack button picks the blow from where it is and what is in front of it:
   - claw swipes: a combo of three (left across, right across, a heavy backhand). Each claw SWEEPS: everyone the hand
     passes through on its way round gets hit, not only the one it aimed at (a giant beast: a group standing together
     goes down together). Someone lying, crawling or prone is under the swing.
   - hold attack: an overhead smash with both fists. The longer it is held (up to a second), the harder; it hits
     everyone round where the fists come down, people on the ground too, and knocks them away from it.
   - attack while galloping: a shoulder barge that ploughs through everyone in its path and throws them aside.
   - attack at someone on the ground: a stomp. It lifts a foot, shifts its weight and brings it down on the body
     where it lies (the rig plants the sole on them; the ragdoll is pushed down under it, 41-ragdoll ragPush).
   - with something in its fist: a club (46-monster-play monBash), sweeping the same way.
   Grabbing is a separate button (Aim with empty hands, F, the touch Grab button, the pad's aim trigger): it lifts the
   person into its hands (state 'hold', the victim 'held', their chest anchored between its hands). Holding someone:
   Use slams them into the ground, Aim (let go) throws them, Grab again (or Act) finishes them, Drop lets them go.
   Every blow: anticipation, impact and recovery frames, hit-stop, a heavy sound, shake for whoever is in it, blood
   where it lands, and a reaction in proportion (a stagger, a knock-down, thrown a few metres). */
const MC = {
  reach: 2.55, rake: 3.15,          /* claws take someone fully this far (centre to centre); the tips rake to here */
  swipeD: [24, 31], backD: [34, 41], rakeK: .55,
  core: .25,                        /* the swipe takes someone fully only this close (m) to the line it drives along (swipeStep) */
  comboWin: .55,                    /* press again within this long after a swipe's blow (chainAt) to chain the next */
  chainAt: .58,                     /* a buffered press cuts the swipe's recovery here */
  chargeT: .24,                     /* hold attack this long to wind up the overhead smash instead */
  smashR: 2.7, smashD: [36, 74], smashAt: .24,
  bargeV: 5.6, bargeD: [20, 30],
  stompR: 3.4, stompD: 56, stompAt: .42, /* it steps in to stomp someone lying up to this far in front */
  grabReach: 2.35, holdWalk: 2.1, holdRun: 4.2,
  slamD: 42, throwV: 13, throwLow: -.6, throwD: 16,
  scarf: SCARF_SAVE,                /* the chance a scarf saves someone from the teeth at the head or neck (scarfSave; 39b-gear, shown in the Protection stat) */
  catchCos: .5,                     /* a leap catches a trunk it meets within 60 degrees of head-on */
  /* life refills all the way, but only after half a minute with no new wound, and slowly (a whole life in 4 minutes,
     1.5x faster while it feeds or with nobody within 30 m): wounds from a fight carry over to the next one, so a team
     that keeps at it can finish it, and one hit and a long wait cannot (balance.md, owner messages 64 and 93) */
  regenDelay: 30, regenRate: 1 / 240, regenFast: 1.5,
};
const rnd = (a, b) => a + (b - a) * random();
/* blows that steer the body themselves (a heading, the stomp's step, the committed barge): the look does not turn it meanwhile (40-sim) */
const MC_YAW = {claw: 1, grab: 1, bash: 1, stomp: 1, barge: 1};
/* how fast it can move during a blow (on the ground): swipes and grabs slow it, a smash or a slam roots it (40-sim, and the
   player's own prediction of it, 72-netsync nsMonMove, so the two agree) */
function monAnimMul(m) {
  const n = m.anim && m.ground ? m.anim.n : '';
  return n == 'claw' || n == 'grab' ? .55 : n == 'smash' ? .22 : n == 'slam' || n == 'mthrow' || n == 'hang' ? .3 : n == 'drag' ? .55 : n == 'paw' ? .4 : 1;
}
/* turning toward the look when not walking that way: that bulk swings round quickly, but not at any speed (a flick of the
   view behind it turns it over a few tenths of a second). Blows that steer the body themselves are left alone. */
function monTurn(m, look, dt) {
  if (m.anim ? MC_YAW[m.anim.n] : !(abs(wrapA(look - m.yaw)) > 1 || m.turn)) return;
  m.turn = abs(wrapA(look - m.yaw)) > .15;
  /* (a player's blow, smash or throw: to the dot, a little faster: 40b-aim-turn) */
  if (m.anim && m.at) { turnTo(m, look, TURN.mon, TURN.monMax, dt); return }
  const ny = dampA(m.yaw, look, 9, dt); m.yaw = wrapA(m.yaw + clamp(wrapA(ny - m.yaw), -7.5 * dt, 7.5 * dt));
}

/* ---------- walls: the creature never reaches through one (owner message 84) ----------
   A blow, a grab or a stomp only lands on someone the creature could really touch: the line from its chest to theirs
   must not pass through a building's wall, the lintel over a door, or its roof (it can be on the roof and they under
   it). Doors and the barn's side opening are open. Used by every blow below, the target lock (46-monster-play
   monTarget, monLocked, bashHit) and the AI's choice to strike. */
/* where segment a-b (2D) crosses segment c-d: t along a-b, or null */
function segCross(ax, az, bx, bz, cx, cz, dx, dz) {
  const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx;
  if (abs(den) < 1e-9) return null;
  const qx = cx - ax, qz = cz - az, t = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
}
/* the first place the straight line a-b (world points) meets a building's wall, the lintel over a door or its roof:
   {t (0..1 along a-b), n (the wall's face toward a, flat)}, or null */
function wallHit(a, b) {
  const n = max(1, ceil(hypot(b[0] - a[0], b[2] - a[2]) / 5)); let last = null, best = null;
  for (let i = 0; i <= n; i++) {
    const p = mix3(a, b, i / n), s = structAt(p[0], p[2]);
    if (!s || s === last) continue; last = s;
    const B = HOUSE[s.t], S = segR(s); if (!B || !S) continue;
    const [au, aw] = toLoc(s, a[0], a[2]), [bu, bw] = toLoc(s, b[0], b[2]), ay = a[1] - s.h, by = b[1] - s.h;
    const roofY = u => B.top - (B.top - B.h) * min(1, abs(u) / B.w);
    /* a wall's face toward a, back in the world */
    const face = (x0, z0, x1, z1) => { let nx = z1 - z0, nz = x0 - x1; const l = hypot(nx, nz) || 1; nx /= l; nz /= l; if ((au - x0) * nx + (aw - z0) * nz < 0) { nx = -nx; nz = -nz } const c = cos(s.yaw), sn = sin(s.yaw); return [nx * c + nz * sn, 0, -nx * sn + nz * c] };
    const take = (t, nrm) => { if (!best || t < best.t) best = {t, n: nrm} };
    for (const [x0, z0, x1, z1] of S) {
      const t = segCross(au, aw, bu, bw, x0, z0, x1, z1); if (t == null) continue;
      const y = lerp(ay, by, t), u = lerp(au, bu, t);
      /* side walls stand to the eaves, the gable ends up to the roof line */
      const top = abs(z0 - z1) < 1e-6 && abs(abs(z0) - B.l) < 1e-6 ? roofY(u) : B.h;
      if (y > -.3 && y < top) take(t, face(x0, z0, x1, z1));
    }
    for (const [x0, z0, x1, z1, y0, y1] of holR(s)) { const t = segCross(au, aw, bu, bw, x0, z0, x1, z1); if (t == null) continue; const y = lerp(ay, by, t); if (y > -.3 && y < y0 || y > y1 && y < B.h) take(t, face(x0, z0, x1, z1)) }
    const tD = B.porch ? null : segCross(au, aw, bu, bw, -B.door, B.l, B.door, B.l);
    if (tD != null) { const y = lerp(ay, by, tD); if (y > LINTEL[s.t] && y < roofY(lerp(au, bu, tD))) take(tD, face(-B.door, B.l, B.door, B.l)) }
    /* the roof: one end under it, the other over it (where it crosses: halved down to a few cm) */
    const inA = abs(au) < B.w + .3 && abs(aw) < B.l + .3, inB = abs(bu) < B.w + .3 && abs(bw) < B.l + .3;
    const under = t => lerp(ay, by, t) < roofY(lerp(au, bu, t));
    if (inA && inB && under(0) != under(1)) { let lo = 0, hi = 1; for (let k = 0; k < 10; k++) { const md = (lo + hi) / 2; if (under(md) == under(0)) lo = md; else hi = md } if (!roofOpen(s, lerp(au, bu, lo), lerp(aw, bw, lo))) take(lo, [0, 0, 0]) }
  }
  /* the glass of the dome is a wall too (21e) */const g = domeCross(a, b); if (g && (!best || g.t < best.t)) best = {t: g.t, n: g.n, glass: 1};
  return best;
}
const wallCut = (a, b) => !!wallHit(a, b);
/* a thing that stands taller than a person and has closed sides (an outhouse, a silo, a shelf) between two places close together:
   its real boards, so its door and the hole in a silo are open */
const tallSide = k => { const T = PT[k]; return T.tall ??= T.hf || T.col.some(q => Array.isArray(q) && q[4] > 1.8 && q[5] != 2) ? 1 : 0 };
function sideCut(a, b) {
  const L = new Set(); for (const p of [a, b]) for (const P of propsAt(p[0], p[2])) if (tallSide(P.k)) L.add(P); if (!L.size) return false;
  const n = ceil(dist(a, b) / .05); for (let i = 1; i < n; i++) { const p = mix3(a, b, i / n); for (const P of L) {
    const T = PT[P.k], [u, w] = pL(P, p[0], p[2]), y = p[1] - propY(P, u, w); if (T.hf ? T.hf(u, w, y, .02, null, P) : T.col.some(q => Array.isArray(q) && q[4] > 1.8 && q[5] != 2 && abs(u - q[0]) < q[2] + .02 && abs(w - q[1]) < q[3] + .02 && y < q[4] && y > (q[7] || -9))) return true } } return false;
}
/* can a person's blow reach H (a fist, a stick, an axe; 40b-aim-turn meleePick)? From the chest to theirs, or from the shoulder to
   their head: one free line is enough, so a blow goes in at a window, over a sill and through an open door, never through boards */
function blowFree(e, H) {
  const k = sizeOf(e), a = lowBody(e) ? .35 : e.crouch ? .85 : 1.2, q = H.mon ? H.state == 'down' ? [.6] : skinIs(H) ? [1.1, 1.55] : [1.5, 2] : lowBody(H) ? [.35] : H.crouch ? [.7, 1.05] : [1.1, 1.55];
  return q.some((y, i) => { const f = add(e.pos, [0, (a + i * (lowBody(e) ? .15 : .25)) * k, 0]), t = add(H.pos, [0, y * (H.mon ? 1 : sizeOf(H)), 0]); return !wallCut(f, t) && !sideCut(f, t) });
}
/* the creature's body against a wall: its head, shoulders, chest and feet stay on its side of it. The body is a
   long, heavy thing on a .8 m circle (40-sim moveBody), so leaning in or reaching forward could put its head
   through the boards: whatever went past the wall pushes the whole body back by that much. */
function monWallBody(m) {
  const W = m.rig && m.rig.w; if (!W || !W.hea || !structAt(m.pos[0], m.pos[2]) && !domeBy(m.pos)) { m.wbP = null; return }
  const c = add(m.pos, [0, 1.5, 0]), P0 = m.wbP || (m.wbP = {});
  let px = 0, pz = 0, gl_ = 0;
  for (const q of ['hea', 'nec', 'che', 'shL', 'shR', 'elL', 'elR', 'pel', 'baL', 'baR', 'knL', 'knR']) {
    const p = W[q]; if (!p) continue;
    /* where it will be next frame if it keeps moving as it is (the pose is a frame behind: a lunge leads with the head) */
    const o = P0[q], pp = o && dist2(o, p) < 1 ? [2 * p[0] - o[0], max(p[1], m.pos[1] + .2), 2 * p[2] - o[2]] : [p[0], max(p[1], m.pos[1] + .2), p[2]];
    P0[q] = [...p];
    const h = wallHit(c, pp); if (!h || !h.n[0] && !h.n[2]) continue; if (h.glass) gl_ = 1;
    /* how far past the wall, plus a hand's breadth (the joint is a point; flesh is round it) */
    const along = (1 - h.t) * hypot(pp[0] - c[0], pp[2] - c[2]) + .22;
    const need = along - (px * h.n[0] + pz * h.n[2]); if (need > 0) { px += h.n[0] * need; pz += h.n[2] * need }
  }
  if (!px && !pz) return;
  const L = hypot(px, pz), k = min(1, .45 / L);/* a little each frame: never a jump */
  { const v = -(m.vel[0] * px + m.vel[2] * pz) / L; if (v > 4.4 && !gl_ && wallRun(m, [px / L, pz / L], v)) return }   /* at a run it goes through the boards (88h-walls) */
  const p = collide([m.pos[0] + px * k, m.pos[1], m.pos[2] + pz * k], .8); m.pos[0] = p[0]; m.pos[2] = p[2];
  const vn = m.vel[0] * px / L + m.vel[2] * pz / L; if (vn < 0) { m.vel[0] -= px / L * vn; m.vel[2] -= pz / L * vn }
}
/* an elbow (rig space) that went past a wall: the pole it bends toward, turned away from that wall (or null) */
function wallElbow(e, el, pole, k) {
  const A = add(mul(e.pos, k), [0, 1.5, 0]), B = mul(el, k), L = dist(A, B); if (L < .05) return null;
  const h = wallHit(A, madd(B, sub(B, A), .2 / L)); if (!h || !h.n[0] && !h.n[2]) return null;
  const d = pole[0] * h.n[0] + pole[2] * h.n[2];
  return d < 0 ? [pole[0] - 2 * d * h.n[0], pole[1], pole[2] - 2 * d * h.n[2]] : [pole[0] + .6 * h.n[0], pole[1], pole[2] + .6 * h.n[2]];
}
/* a point the creature reaches for (a wrist, rig space at scale k), stopped short of any wall between it and the
   middle of its body o (always on its own side: monWallBody): claws meet the boards, they never pass through them
   (11-rig). The hand beyond the wrist is a hand's length more, so it stops that much short. */
function wallStop(o, t, k) {
  const A = mul(o, k), B = mul(t, k), L = dist(A, B); if (L < .05) return t;
  /* the check runs a hand's length past the wrist: a wrist just short of the boards would still put the hand through */
  const E = madd(B, sub(B, A), .45 / L), h = wallHit(A, E); if (!h) return t;
  /* stopped that far clear of the boards (measured square to the wall, however slanted the reach) */
  const LE = L + .45, cs = h.n[0] || h.n[2] ? abs((E[0] - A[0]) * h.n[0] + (E[2] - A[2]) * h.n[2]) / max(.1, hypot(E[0] - A[0], E[2] - A[2])) : 1;
  const d = h.t * LE - .4 / max(cs, .35);
  return d >= L ? t : mix3(o, t, max(0, d / L));
}
/* the creature's open hand, turned by R at the wrist wr (rh: from the wrist to the palm): where it would go into the
   boards it flattens against them instead. No more than needed, so it never jumps. */
function wallHand(e, R, rh, wr, k) {
  const v = m3v(R, rh), A = add(mul(e.pos, k), [0, 1.5, 0]), B = mul(add(wr, v), k), h = (structAt(B[0], B[2]) || domeBy(B)) && wallHit(A, B); if (!h || !h.n[0] && !h.n[2]) return R;
  const L = len(v), Q = mix3(A, B, h.t), s = ((Q[0] - B[0]) * h.n[0] + (Q[2] - B[2]) * h.n[2]) / k + .05; if (s <= 0 || L < .02) return R;
  const c = v[0] * h.n[0] + v[2] * h.n[2], a = clamp(c + s, -L, L); let q = madd(v, h.n, -c); q = len(q) > .02 ? norm(q) : [0, -1, 0];
  const w = norm(madd(mul(q, sqrt(max(0, L * L - a * a))), h.n, a)), u = norm(v), x = cross(u, w), l = len(x); if (l < 1e-4) return R;
  return m3m(turnM(mul(x, 1 / l), acos(clamp(dot(u, w), -1, 1))), R);
}
/* the same for trunks: a wrist (rig space at scale k) reaching from the chest o through a trunk stops where the
   reach meets the bark (radius as collide's, rad for the flesh round the joint). Pushing it straight out of the trunk
   (clearOf) throws the hand from one side to the other in a frame when it reaches across the trunk's middle. Blended
   by how deep the reach cuts into the trunk, so nothing jumps (a graze barely moves it; clearOf then keeps the
   wrist on that side of the bark). */
function trunkStop(o, t, k, rad) {
  const A = mul(o, k), B = mul(t, k), dx = B[0] - A[0], dz = B[2] - A[2], L2 = dx * dx + dz * dz; if (L2 < 1e-4) return t;
  const L = sqrt(L2);
  let u = 1;
  treesNear(B[0], B[2], q => {
    if (B[1] > q.y + q.H * .6) return;
    const R = q.r * 1.05 + rad * k, fx = A[0] - q.x, fz = A[2] - q.z, c = fx * fx + fz * fz - R * R;
    if (c < 0) return;/* the chest itself at the bark (on the tree): clearOf decides */
    const b = fx * dx + fz * dz, D = b * b - L2 * c; if (D < 0 || b > 0) return;
    const s0 = (-b - sqrt(D)) / L2; if (s0 >= 1) return;
    const w = smooth(0, .18, R - abs(fx * dz - fz * dx) / L);/* how deep the line cuts in */
    const v = 1 - w * (1 - max(0, s0 - .01 / L)); if (v < u) u = v;
  });
  return u >= 1 ? t : mix3(o, t, u);
}
/* can the creature's blow or hands reach H without going through a wall or the closed side of a tall thing (an outhouse, a silo: first the boards, then whoever is behind them)? (chest to chest, or to the body on the ground) */
function monCanTouch(m, H, from) {
  const a = from || add(m.pos, [0, 1.7, 0]), b = alive(H) || H.mon ? add(H.pos, [0, lowBody(H) ? .35 : 1.1, 0]) : add(bodyMid(H), [0, .25, 0]); return !wallCut(a, b) && !sideCut(a, b);
}

/* ---------- choosing the blow ---------- */
function monAttack(m, I) {
  if (m.tool) { monBash(m); return }
  const v = hypot(m.vel[0], m.vel[2]);
  /* (galloping one way with the dot another: it does not plough on, it turns round and strikes at the dot) */
  if (m.ground && I.run && v > MC.bargeV && (!m.at || abs(wrapA(aimYaw(m) - atan2(m.vel[0], m.vel[2]))) < .9)) { monBarge(m, v); return }
  const D = m.ground ? stompTarget(m) : null;
  if (D) { monStomp(m, D); return }
  { const f = m.ground && mfAtFeet(m); if (f) { mfStomp(m, f); return } }   // a fire at its feet (54d)
  monSwipe(m);
}
const lowBody = h => h.state == 'down' || h.state == 'dead' || h.state == 'crawl' || !!h.prone;
/* someone on the ground at its feet, roughly where it looks, and nobody standing it is aiming at more directly.
   Somebody who stands right in front of it goes before whoever lies between them (a body too: nothing says it is one), unless it looks down */
function stompTarget(m) {
  const f = dirOf(aimYaw(m)); let best = null, bs = 1e9, st = 1e9;
  for (const h of hunters()) {
    if (!canStrike(m, h) || h.state == 'held' || h.state == 'pinned' || h.kst && alive(h)) continue;
    const P = h.rig && h.rig.w, c = P && P.pel && lowBody(h) ? mix3(P.pel, P.che || P.pel, .5) : h.pos;
    const v = sub(c, m.pos), r = hypot(v[0], v[2]); if (r > (lowBody(h) ? MC.stompR : max(MC.stompR + .6, 2.6)) || abs(h.pos[1] - m.pos[1]) > 1.6) continue;
    if (!monCanTouch(m, h)) continue;
    /* (right at its feet, to a side or behind: a stomp shoves them round it, and it struck at the air in front of it) */
    const c0 = (v[0] * f[0] + v[2] * f[2]) / max(r, .01), cs = r < 1.35 ? max(c0, .6) : c0, s = lowBody(h) ? (1 - cs) * 5 + r * .3 : (1 - c0) * 5 + r * .1 - .25 + smooth(.35, .7, -(m.pitch || 0));
    if (lowBody(h)) { if (cs > .35 && s < bs) { bs = s; best = h } }
    else if (cs > .62 && s < st) st = s;
  }
  return best && bs < st ? best : null;
}

/* ---------- claw swipes ---------- */
function monSwipe(m) {
  const chain = m.combo && G.t - (m.comboT ?? -9) < MC.comboWin;
  m.combo = chain ? m.combo % 3 + 1 : 1; m.comboT = G.t;
  const H = monTarget(m);
  /* 1: the left arm comes across, 2: the right arm across, 3: the right arm back the other way, harder */
  const arm = m.combo == 1 ? 0 : 1, dir = m.combo == 3 ? -1 : 1;
  /* (each kind's own times: 46e. The movement of a blow that follows another begins further in, and its clock with it) */
  const K = mfOf(m, 'claw'), i = m.combo - 1, t0 = K.t0[i];
  m.anim = {n: 'claw', t: t0, len: K.len[i], v: m.combo, arm, dir, tg: H ? H.id : null, rt: t0, hits: []}; m.cd = .1;
  if (H) {
    let r = hypot(H.pos[0] - m.pos[0], H.pos[2] - m.pos[2]), th = monHitAt(r), L = monLead(H, th);
    /* it turns into the blow fast, but it turns: a heading, not a snap (monLunge, monCombatStep) */
    m.anim.hd = atan2(L[0] - m.pos[0], L[2] - m.pos[2]); th += turnExtra(m, m.anim.hd);
    /* from further off it charges first: the swing waits (plays at almost nothing) until .36 s before the blow */
    if (m.ground) { m.anim.th = th; if (th > .37) m.anim.sp = 1e-4 }
  } else { if (m.ground) m.vel = add(m.vel, mul(dirOf(aimYaw(m)), 2.2)); m.anim.hd = aimYaw(m) }
  emit('snd', {n: 'mswing', p: m.pos, id: m.id});
}
/* the swinging hand's bearing at swing time t (radians from where it faces, + toward its left): from beside its own
   shoulder, across the front at .38 s, on round to the far side by .53 s (a backhand goes the other way) */
function swipeBearing(a, t) {
  const s = a.arm ? -1 : 1, A = s * 1.3, B = -s * .95, p = a.dir > 0 ? A : B, q = a.dir > 0 ? B : A;
  return t < .38 ? lerp(p, 0, smooth(.24, .38, t)) : lerp(0, q, smooth(.38, .53, t));
}
/* whoever runs is easily thrown: any claw that catches them has them off their feet, one that takes them fully sends them flying, whichever
   monster's it is; and so has the next one whoever still reels from the last (owner messages 424, 426) */
/* how much harder a blow lands for the speed it is brought with (owner message 429): only what goes toward them counts.
   1 standing still, SPDK.max more at a full gallop. The charge, the leap and the feet have their own */
const SPDK = {from: 2, to: 9, max: .4, kn: .3}, spdK = (m, H) => { const v = sub(H.pos, m.pos), r = max(.3, hypot(v[0], v[2])); return smooth(SPDK.from, SPDK.to, (m.vel[0] * v[0] + m.vel[2] * v[2]) / r) };
const SPD_HOW = new Set(['claw', 'backhand', 'smash', 'grab', 'slam']);
const runKn = (H, full, kn) => H.state == 'ok' && (hypot(H.vel[0], H.vel[2]) > 1.9 || (H.stum || 0) > .35) ? max(kn, full ? 1.15 : .95) : kn;
/* this frame's slice of the arc: every hunter it passes through gets hit, once per swing */
function swipeStep(m, a) {
  if (a.t < mfOf(m, 'claw').from || a.t > .58) return;
  const b0 = a.bp ?? swipeBearing(a, .26), b1 = swipeBearing(a, min(a.t, .53)); a.bp = b1;
  const lo = min(b0, b1), hi = max(b0, b1), sg = Math.sign(b1 - b0) || 1, fw = dirOf(m.yaw), lf = [fw[2], 0, -fw[0]];
  for (const H of hunters()) {
    if (!alive(H) || H.kst || H.state == 'held' || H.state == 'pinned' || a.hits.includes(H.id) || lowBody(H)) continue;
    const v = sub(H.pos, m.pos), r = hypot(v[0], v[2]); if (r > MC.rake + .3 || abs(v[1]) > 2.3) continue;
    const hb = atan2(v[0] * lf[0] + v[2] * lf[2], v[0] * fw[0] + v[2] * fw[2]), pad = atan2(.38, max(r, .45));
    if (hb + pad < lo || hb - pad > hi) continue;
    /* the claw stops at a wall: whoever is behind it is safe (behind the boards of an outhouse too, also when this very swing breaks them) */
    if (a.bh && a.bh.includes(H.id)) continue; if (!monCanTouch(m, H)) { if (sideCut(add(m.pos, [0, 1.7, 0]), add(H.pos, [0, 1.1, 0]))) (a.bh || (a.bh = [])).push(H.id); continue }
    a.hits.push(H.id); a.hit = 1;
    /* the blow has its full weight only on the line the creature drives along (its lunge's heading), where its body
       goes in behind the arm: someone within a body's width of that line (MC.core) takes it fully. Off the line the
       arm only passes: it still catches everyone it sweeps through, as a rake that staggers. So whoever it went for
       and stood is caught, and a hunter who broke sideways in time is only raked (the dodge, test-monster-fair.mjs) */
    const core = 1 - smooth(MC.core, MC.core + .17, abs(r * sin(hb))), D = a.v == 3 ? MC.backD : MC.swipeD;
    const k = r <= MC.reach + .2 ? lerp(MC.rakeK, 1, core) : MC.rakeK, full = k > .95, dmg = rnd(D[0], D[1]) * k * mfOf(m, 'claw').D[a.v - 1];
    /* pushed the way the claw was going, and away from it */
    const th = clamp(hb, -1.6, 1.6), tan = add(mul(fw, -sin(th) * sg), mul(lf, cos(th) * sg)), rad = add(mul(fw, cos(th)), mul(lf, sin(th)));
    const dir = norm(add(mul(tan, .8), mul(rad, .55)));
    const P = H.rig && H.rig.w, at = P && P.che ? [...P[mfOf(m, 'claw').at[a.v - 1]]] : add(H.pos, [0, 1.25, 0]);
    if (H.helm && full && random() < .25) { dropItem(H, 'helm', [dir[0] * 4, 3.5, dir[2] * 4]); emit('snd', {n: 'clang', p: H.pos}) }
    if (full) slotTorn(H, dir);   // (what hangs on the back or the belt: 39m-slots)
    monHitH(m, H, dmg, dir, runKn(H, full, lerp(.5, mfOf(m, 'claw').kn[a.v - 1], (k - MC.rakeK) / (1 - MC.rakeK))), a.v == 3 ? 'backhand' : 'claw', at);
    if (alive(H) && full && a.v == 3 && random() < .2) breakLimb(H, random() < .5 ? 0 : 1);
  }
  /* furniture, a fence, a bench: it comes apart (88g-smash) */
  if (!a.sm && a.t > .37) { a.sm = 1; smashAt(m, madd(m.pos, fw, 1.5), 1.15, a.v == 3 ? 1.5 : 1, fw[0] * .6 + lf[0] * sg * .8, fw[2] * .6 + lf[2] * sg * .8, a.v == 3 ? 6 : 4.5) }
  /* a wall takes it after the people do: one blow never goes through the boards and into somebody (88h) */
  if (!a.wl && a.t > .5) { a.wl = 1; wallBlow(m, 2.3, a.v == 3 ? 1.5 : 1, a.v == 3 ? 5 : 4) }
  /* loose things in the way go flying too */
  for (const it of G.items) {
    if (it.fly || it.stuck || dist(it.p, m.pos) > MC.reach + .4) continue;
    const v = sub(it.p, m.pos), hb = atan2(v[0] * lf[0] + v[2] * lf[2], v[0] * fw[0] + v[2] * fw[2]);
    if (hb < lo - .2 || hb > hi + .2 || it.p[1] < m.pos[1] - .6 || wallCut(add(m.pos, [0, 1.7, 0]), it.p)) continue;
    it.v = add(mul(add(mul(fw, -sin(hb) * sg), mul(lf, cos(hb) * sg)), 5), [0, 2.2, 0]); it.w = 6; it.thr = 0; launchItem(it, m.id);
  }
  if (!a.wh && a.t > .4 && !a.hits.length) { a.wh = 1; emit('snd', {n: 'whoosh', p: m.pos, v: 1}) }
}

/* ---------- a blow landing on a person ---------- */
/* dmg: life taken; dir: world direction it shoves them; kn: how hard it knocks (.5 a stagger, 1 down, 1.4 flying) */
function monHitH(m, H, dmg, dir, kn, how, at) {
  if (!alive(H)) { if (canStrike(m, H)) { m.ate = G.t; m.hs = .07; bodyStruck(m, H, dmg, dir, at, 1, bloodOf(how)) } return }
  if ((m.ground || isShrike(m) && wingOf(m).air) && SPD_HOW.has(how)) { const k = spdK(m, H); dmg *= 1 + SPDK.max * k; kn *= 1 + SPDK.kn * k }
  dmg *= mtOf(m).hit; if (CLAWS.has(how)) dmg *= 1 - clawTake(H);/* cloth and leather take the edge off (39h-wear-guard) */ how = mfHow(m, how);
  const K = mfOf(m, 'hit'), F = mtOf(m).fling || 1;
  H.lastMon = m.id; H.killer = null; m.ate = G.t; m.hs = K.stop;/* hit-stop: its swing hangs for a moment on the impact */
  cancelAct(H); H.fl = 1; H.hurtT = G.t; H.lastHow = how;
  /* (an AI creature does not always kill with it: 50c-left) */
  if (dmg >= H.life && (waySpare(m, H, how)/* 46f */ || leftSpare(m, H))) { dmg = max(0, H.life - rnd(12, 26)); kn = max(kn, 1) }
  m.sd = (m.sd || 0) + min(dmg, max(0, H.life));/* damage dealt, for the results */
  H.life -= dmg; const bl = bloodOn(H, how, dmg, dmg / 140);
  emit('mhit', {p: at, d: dir, n: dmg / 30, b: bl, id: m.id, h: H.id});
  emit('snd', {n: K.snd[dmg > 34 ? 1 : 0], p: at, v: K.v});
  /* a hard blow tears a scream out of them; a lighter one a cry (46d-screams) */
  if (!((dmg > 26 || kn >= .95) && H.life > 0 && random() < .7 && scream(H))) emit('snd', {n: 'hurt', p: H.pos, id: H.id});
  if (H.life <= 0) { H.fallK = [dir[0] * (1 + kn * 1.5) * F, .3, dir[2] * (1 + kn * 1.5) * F]; H.vel = add(mul(dir, (2 + kn * 2.5) * F), [0, 1 + kn, 0]); killH(H, how); return }
  H.dz = min(1.5, max(H.dz || 0, dmg / 34 * (.45 + injuryOf(H))));
  if (H.state == 'ok' && canStand(H)) {
    /* a real shove: the body goes the way it was hit, off its feet if the blow is big enough */
    if (kn >= .95 || !jolt(H, kn * .9, dir)) {
      if (kn >= .95) { fall(H, 'hit'); H.vel = add(mul(dir, (2.2 + kn * 2.6) * F), [0, (.8 + kn * 1.3) * lerp(1, F, .5), 0]); H.ground = false }
      else { /* it breaks their stride: a blow from behind never helps them away (owner message 424) */ H.vel = add(mul(H.vel, .3), mul(dir, 2.4 * kn)); H.stum = max(H.stum || 0, .7 + .6 * kn) }
    }
    if (H.state == 'down') H.fallK = [dir[0] * (1 + kn * 1.6) * F, .25 + .35 * kn, dir[2] * (1 + kn * 1.6) * F];
  } else if (H.state == 'crawl' && kn > .7) { setState(H, 'down'); H.deadDir = 1; H.fallK = mul(dir, 1.5) }
  if (H.ai) { H.ai.fear = min(1, (H.ai.fear || 0) + .25) }
}

/* ---------- the overhead smash ---------- */
function smashHit(m, a) {
  const f = dirOf(m.yaw), K = mfOf(m, 'smash'), C = add(m.pos, [f[0] * K.at, 0, f[2] * K.at]); C[1] = surf(C[0], C[2], m.pos[1] + .5);
  const ch = a.ch || 0, D = lerp(MC.smashD[0], MC.smashD[1], ch), R = MC.smashR * (.85 + .25 * ch);
  const fx = K.fx; emit('smash', {p: C, r: R * (.4 + .6 * fx), n: (.6 + .6 * ch) * fx, id: m.id});
  smashAt(m, C, R * .7, 3 + 2 * ch, f[0], f[2], 4 + 2 * ch);
  let n = 0;
  for (const H of hunters()) {
    if (!canStrike(m, H) || H.kst && alive(H) || H.state == 'held' || H.state == 'pinned') continue;
    const v = sub(alive(H) ? H.pos : bodyMid(H), C), r = hypot(v[0], v[2]); if (r > R || abs(v[1]) > 1.8) continue;
    /* the fists come down on this side of a wall: nobody behind it is touched */
    if (!monCanTouch(m, H) || !monCanTouch(m, H, add(C, [0, .6, 0]))) continue;
    const k = 1 - .55 * clamp((r - .7) / (R - .7)), dir = K.under ? norm([v[0] * .3 + f[0] * .3, -1, v[2] * .3 + f[2] * .3]) : r > .2 ? norm([v[0], 0, v[2]]) : f;
    const P = H.rig && H.rig.w, at = P && P.che ? [...P.che] : add(H.pos, [0, lowBody(H) ? .3 : 1.2, 0]);
    monHitH(m, H, D * k, dir, lowBody(H) ? .6 : .8 + .7 * k, 'smash', at); n++;
    if (lowBody(H) && alive(H)) emit('stomp', {id: H.id, p: at, f: .7 * k});
  }
  wallBlow(m, 2.7, 3 + 2 * ch, 5 + 2 * ch);
  for (const it of G.items) if (!it.fly && !it.stuck && dist(it.p, C) < R && !wallCut(add(C, [0, .6, 0]), it.p)) { const v = sub(it.p, C); it.v = add(mul(norm([v[0], 0, v[2]]), 3), [0, 3.5 + 2 * ch, 0]); it.w = 7; it.thr = 0; launchItem(it, m.id) }
  m.hs = .09; if (n) m.ate = G.t;
}

/* ---------- the barge ---------- */
function monBarge(m, v) {
  if (mfOf(m, 'barge').mv) { fightSpring(m, v); return }
  m.anim = {n: 'barge', t: 0, len: .8, v0: v, hits: [], side: random() < .5 ? 1 : -1}; m.cd = .3; m.yaw = atan2(m.vel[0], m.vel[2]);
  emit('snd', {n: 'growl', p: m.pos, id: m.id});
}
function bargeStep(m, a) {
  if (mfOf(m, 'barge').mv) { fightRide(m, a); return }
  if (a.t < .04 || a.t > .46) return;
  const f = dirOf(m.yaw), lf = [f[2], 0, -f[0]], sp = hypot(m.vel[0], m.vel[2]);
  for (const H of hunters()) {
    if (!alive(H) || H.kst || H.state == 'held' || H.state == 'pinned' || a.hits.includes(H.id)) continue;
    const v = sub(H.pos, m.pos), fw = v[0] * f[0] + v[2] * f[2], sd = v[0] * lf[0] + v[2] * lf[2];
    if (fw < -.2 || fw > 1.9 || abs(sd) > 1.2 || abs(v[1]) > 1.8 || !monCanTouch(m, H)) continue;
    a.hits.push(H.id); a.hit = 1;
    const dir = norm(add(mul(f, .75), mul(lf, (sd >= 0 ? 1 : -1) * .65)));
    const P = H.rig && H.rig.w, at = P && P.che ? [...P.che] : add(H.pos, [0, 1.1, 0]);
    monHitH(m, H, rnd(MC.bargeD[0], MC.bargeD[1]) * clamp(sp / 8, .7, 1.15), dir, lowBody(H) ? .6 : 1.45, 'ram', at);
    /* it ploughs on, a little slower for each body */
    m.vel[0] *= .86; m.vel[2] *= .86;
  }
}

/* ---------- the stomp ---------- */
function monStomp(m, H) {
  const P = H.rig && H.rig.w, body = !alive(H) && P && P.pel ? bodyAim(m, H) : null, c = body ? body.p : P && P.pel ? mix3(P.pel, P.che || P.pel, .45) : add(H.pos, [0, .2, 0]);
  const v = sub(c, m.pos), lf = dirOf(m.yaw + PI / 2);
  m.anim = {n: 'stomp', t: 0, len: mfOf(m, 'stomp').len, vid: H.id, bod: body ? 1 : 0, leg: v[0] * lf[0] + v[2] * lf[2] >= 0 ? 0 : 1, pt: c}; m.cd = .2;
  emit('snd', {n: 'growl', p: m.pos, id: m.id, v: .7});
}
/* where it stands to bring that foot down: the body ~1 m in front of it, a little to that leg's side */
function stompMove(m, a, dt) {
  const H = G.ents.find(x => x.id == a.vid);
  if (H && !a.bod && a.t < MC.stompAt - .05) { const P = H.rig && H.rig.w; if (P && P.pel) a.pt = mix3(P.pel, P.che || P.pel, .45) }
  const want = atan2(a.pt[0] - m.pos[0], a.pt[2] - m.pos[2]);
  if (a.t < .34) m.yaw = dampA(m.yaw, want, 10, dt);
  const K = mfOf(m, 'stomp'); if (a.t > K.by) return [0, 0, 0];
  const f = dirOf(m.yaw), lf = [f[2], 0, -f[0]], s = a.leg ? -1 : 1;
  const T = sub(sub(a.pt, mul(f, K.off)), mul(lf, s * K.side)), v = [T[0] - m.pos[0], 0, T[2] - m.pos[2]], d = hypot(v[0], v[2]);
  if (d < .08) return [0, 0, 0];
  /* it steps in at once (as a lunge does, 46-monster-play monLunge), not by accelerating into it: by the time the foot
     comes down it stands over them */
  const sp = min(6.5 * .36 / K.by, d / max(.08, K.by - a.t));
  m.vel[0] = v[0] / d * sp; m.vel[2] = v[2] / d * sp; m.wv = [m.vel[0], m.vel[2]];
  return [v[0] / d, v[2] / d, sp];
}
function stompHit(m, a) {
  const H = G.ents.find(x => x.id == a.vid), sp = a.pt;
  /* the foot only comes down where the leg reaches (it could not step in far enough: the stomp lands short, on the ground) */
  const f0 = dirOf(m.yaw), fr = (sp[0] - m.pos[0]) * f0[0] + (sp[2] - m.pos[2]) * f0[2];
  if (hypot(sp[0] - m.pos[0], sp[2] - m.pos[2]) > 2.05 || fr < .2) { const g = madd(m.pos, f0, 1.1); g[1] = surf(g[0], g[2], m.pos[1] + .5); emit('stomp', {id: -1, p: g, f: 1, m: m.id}); emit('snd', {n: 'land', p: g, v: .8}); return }
  emit('stomp', {id: H ? H.id : -1, p: sp, f: 1, m: m.id}); mfStamped(sp);
  if (!H || !canStrike(m, H) || H.state == 'held' || H.state == 'pinned' || !monCanTouch(m, H)) return;
  /* what is under the sole: the head, the trunk, a limb, or nothing (they rolled clear) */
  const P = H.rig && H.rig.w; let part = 'torso', bd = 9;
  if (P && P.hea) for (const [n, A, B] of PARTS) { if (typeof n == 'number' && !H.limb[n]) continue; for (let i = 0; i <= 3; i++) { const p = mix3(P[A], P[B], i / 3), d = hypot(p[0] - sp[0], p[2] - sp[2]); if (d < bd) { bd = d; part = n } } }
  else bd = hypot(H.pos[0] - sp[0], H.pos[2] - sp[2]) - .3;
  if (bd > .55) { emit('snd', {n: 'land', p: sp, v: .8}); return }
  if (!lowBody(H)) { /* they were getting up: the weight puts them back down */ }
  m.ate = G.t; m.hs = .08; a.hit = 1;
  const at = add(sp, [0, .1, 0]), f = dirOf(m.yaw);
  if (!alive(H)) { bodyStruck(m, H, MC.stompD * rnd(.9, 1.1) * (part == 'head' ? 3 : 1), [f[0] * .3, -1, f[2] * .3], at); return }
  if (part == 'head' && bd < .3) { H.lastMon = m.id; H.life = 0; emit('mhit', {p: at, d: [0, -1, 0], n: 1.4, id: m.id, h: H.id}); emit('snd', {n: 'crunch', p: H.pos}); killH(H, 'stomp'); return }
  if (typeof part == 'number') { monHitH(m, H, MC.stompD * .45, [f[0] * .3, -1, f[2] * .3], .3, 'crush', at); if (alive(H)) breakLimb(H, part) }
  else monHitH(m, H, MC.stompD * rnd(.9, 1.1), [f[0] * .3, -1, f[2] * .3], .3, 'crush', at);
  if (alive(H)) { if (H.state == 'crawl' || H.state == 'ok') { setState(H, 'down'); H.deadDir = 1; H.fallK = [0, -1, 0] } H.stun = max(H.stun || 0, 1.4); H.dz = min(1.5, (H.dz || 0) + .5) }
}

/* ---------- grabbing ---------- */
function monGrab(m) {
  const H = monTarget(m, MA.range, MA.cone);
  m.anim = {n: 'grab', t: 0, len: .85, tg: H ? H.id : null, rt: 0, low: H && lowBody(H) ? 1 : 0}; m.cd = .2;
  if (H) {
    let r = hypot(H.pos[0] - m.pos[0], H.pos[2] - m.pos[2]), th = monHitAt(r), L = monLead(H, th);
    m.anim.hd = atan2(L[0] - m.pos[0], L[2] - m.pos[2]); th += turnExtra(m, m.anim.hd);
    if (m.ground) { m.anim.th = th; if (th > .37) m.anim.sp = 1e-4 }
  } else m.anim.hd = aimYaw(m);
  emit('snd', {n: 'mswing', p: m.pos, id: m.id, v: .8});
}
function grabStep(m, a) {
  if (a.hit) return;
  const at = a.low ? .5 : .36;
  const H = a.tg != null ? G.ents.find(x => x.id == a.tg) : null;
  /* never through a wall (its hands stop at it) */
  /* a body: it takes hold of it like of anybody (46g); what is not whole, or an AI over the dead, it wrenches at and lets drop (88o) */
  if (H && !alive(H)) { if (a.t < at) return; a.hit = 1; const q = bodyMid(H); if ((a.bod || canStrike(m, H)) && dist2(q, m.pos) < MC.grabReach + .4 && monCanTouch(m, H)) { if (bodyWhole(H) && (a.bod || !m.ai || m.human)) bodySeize(m, H); else bodyWrench(m, H) } else emit('snd', {n: 'whoosh', p: m.pos, v: 1}); return }
  const near = H && alive(H) && H.state != 'held' && H.state != 'pinned' && !(H.grabT > G.t) && monCanTouch(m, H);
  if (!m.ground && a.t > .1 && near && dist(add(H.pos, [0, .9, 0]), add(m.pos, [0, 1.6, 0])) < MA.grabAir * (snapMul(m, H) > 1 ? 1.12 : 1)) { a.hit = 1; monSeize(m, H); return }
  if (a.t < at || !m.ground && a.t < .6) return;
  a.hit = 1;
  if (near && monReach(m, H, MC.grabReach) == 2) { monSeize(m, H); return }
  /* someone else right in its hands instead? */
  for (const o of hunters()) if (o !== H && alive(o) && o.state != 'held' && o.state != 'pinned' && !(o.grabT > G.t) && monReach(m, o, MC.grabReach - .3) == 2 && monCanTouch(m, o)) { monSeize(m, o); return }
  emit('snd', {n: 'whoosh', p: m.pos, v: 1});
}
function monSeize(m, H) {
  H.gs = heldSide(m, H); H.grabT0 = G.t; m.vd = null; m.fnT = 0;/* how they were: 46f */
  cancelAct(H); H.lad = null; H.clg = null; H.by = m.id; H.esc = 0; H.sc = .15; H.swc = .6; H.vel = [0, 0, 0]; H.anim = null; H.deadDir = -1; H.lastMon = m.id; H.seat = null; H.prone = false; H.crouch = false;
  setState(H, 'held'); H.grabP = [...H.pos]; m.vic = H.id; m.kv = null; m.fatal = false; m.ht = 0;
  setState(m, 'hold'); m.anim = {n: 'lift', t: 0, len: .5, gs: H.gs}; m.ate = G.t; m.vel[0] *= .3; m.vel[2] *= .3;
  H.scrN = 0; scream(H, 1); emit('snd', {n: 'growl', p: m.pos, id: m.id});
}
/* someone a creature has lifted and is holding (state 'hold', not a kill): after the first half second of the lift
   their chest is held where its hands are, firmly (41-ragdoll ragStep); the rest of the body hangs and kicks */
function heldFirm(e, t) {
  if (e.an && swung(e)) return true;
  if (e.state != 'held' && !e.anH || e.by == null || !(t > .45)) return false;
  const m = G.ents.find(x => x.id === e.by); return !!m && (m.state == 'hold' && (e.state == 'held' || m.st > .7)/* (a body: once it is up off the ground, 46g) */ || !!endOf(m) && !endOf(m).lie);
}
/* where its hands hold someone: between them (the rig's real hands), else in front of its chest */
function holdPoint(m) {
  const W = m.rig && m.rig.w;
  if (W && W.hug) return [...W.hug];   // (its own way of holding: 46e)
  if (W && W.haL && W.haR && m.rig.P && m.rig.P.pel) return mix3(W.haL, W.haR, .5);
  const f = dirOf(m.yaw); return add(m.pos, [f[0] * 1.15, 2.2, f[2] * 1.15]);
}
/* someone in its hands never goes through a wall: the body hangs a forearm's length round the hold point, so a
   wall that close in front holds the creature back instead (it walks them up to the boards, not into them) */
function monWallHold(m) {
  const c = add(m.pos, [0, 1.5, 0]), hp = holdPoint(m), f = norm([hp[0] - c[0], 0, hp[2] - c[2]]), walls = structAt(m.pos[0], m.pos[2]) || domeBy(m.pos);
  let px = 0, pz = 0;
  const need = (n, d) => { const k = d - (px * n[0] + pz * n[2]); if (k > 0) { px += n[0] * k; pz += n[2] * k } };
  for (const dy of [0, -.7, -1.3]) {
    const q = add(hp, [0, dy, 0]); q[1] = max(q[1], m.pos[1] + .2);
    /* a wall between its chest and the body (or the body's far side) */
    if (walls) { const e = add(q, mul(f, .38)), h = wallHit(c, e); if (h && (h.n[0] || h.n[2])) need(h.n, (1 - h.t) * hypot(e[0] - c[0], e[2] - c[2]) + .04) }
    /* a trunk, a post, a wall face right against the body: the body is as wide as a person, the creature keeps it clear */
    const w = collide([...q], .62), dx = w[0] - q[0], dz = w[2] - q[2], l = hypot(dx, dz);
    if (l > 1e-4 && !collide.thin) need([dx / l, 0, dz / l], l);
  }
  if (!px && !pz) return;
  const L = hypot(px, pz), k = min(1, .45 / L), p = collide([m.pos[0] + px * k, m.pos[1], m.pos[2] + pz * k], .8);
  m.pos[0] = p[0]; m.pos[2] = p[2];
  const vn = (m.vel[0] * px + m.vel[2] * pz) / L; if (vn < 0) { m.vel[0] -= px / L * vn; m.vel[2] -= pz / L * vn }
}
/* the person in its hands is where its hands are: chest between them, feet hanging */
function holdPlace(m, v) {
  if (!(m.anim && m.anim.dash)) monWallHold(m);
  const c = holdPoint(m), h = sizeOf(v);
  if (fightDrag(m, v)) return;   // (by a leg, along the ground: 46e)
  v.pos = [c[0], c[1] - 1.22 * h, c[2]]; v.yaw = m.yaw + PI; v.vel = [m.vel[0], m.vel[1], m.vel[2]]; v.ground = false;
}
function monHoldStep(m, I, dt) {
  const v = G.ents.find(x => x.id == m.vic);
  /* (somebody who dies in its hands stays in them: 46g) */
  const dead = v && v.state == 'dead'; if (!v || (dead ? !bodyWhole(v) : v.state != 'held')) { monRelease(m, v && !dead && v.by !== m.id ? null/* (back to life somewhere else, 55 respawnH: they are not the ones in its hands) */ : v, 'drop'); return }
  if (dead) { v.by = m.id; bodyLimp(m, v) }
  m.ht = (m.ht || 0) + dt;
  const a = m.anim, free = !a || a.n == 'lift';
  if (free && m.ht > .3) {
    const fin = I.grab || I.use && !m.usedE && jOk(m, 'finish');
    if (I.atk) { const D = dashAt(m)/* a trunk or a wall right there: into it (46f) */; m.anim = {n: 'slam', t: 0, len: 1.1, ...(D ? {dash: D.p, dw: D.how} : {})}; m.fnT = 0; emit('snd', {n: 'growl', p: m.pos, id: m.id}) }
    else if (I.thr) { m.anim = {n: 'mthrow', t: 0, len: 1.0}; emit('snd', {n: 'growl', p: m.pos, id: m.id}) }
    else if (I.g || dead && I.jump) { monRelease(m, v, 'drop'); return }
    /* a body: once more, by whatever is nearest */
    else if (dead) { if (fin && !(m.bwT > G.t)) { m.usedE = 1; m.bwT = G.t + .8; bodyWrench(m, v) } }
    /* tapped, or held down: two ways to finish them (46f). An AI has made up its mind */
    else if (fin || m.fnT > 0) {
      if (!(m.fnT > 0)) { m.fnT = G.t; m.fnB = 0; m.usedE = 1 } if (!m.fnB && G.t - m.fnT <= .28 && !(I.gh || I.use)) m.fnB = 1; const big = m.fnB != 1 && G.t - m.fnT > .28;
      if (big || m.ai && !m.human || m.kvWant != null || !(I.gh || I.use)) { if (v.gs != 'l' || m.ht > .75/* (up off the ground first) */ || m.kvWant != null) { m.fnT = 0; monFinish(m, v, big); return } }
    }
  }
  /* it walks (slowly) with them; a slam or throw roots it */
  let wx = I.mx, wz = I.mz; const wl = hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl }
  const busy = a && (a.n == 'slam' || a.n == 'mthrow');
  const sp = busy ? 0 : (I.run ? MC.holdRun : MC.holdWalk) * (1 - .45 * clamp(m.stag));
  if (busy) { if (a.dash) m.yaw = dampA(m.yaw, atan2(a.dash[0] - m.pos[0], a.dash[2] - m.pos[2]), 12, dt); else if (m.at) turnTo(m, aimYaw(m), 10, 8, dt); else m.yaw = dampA(m.yaw, m.look, 6, dt) }
  else if (wl > .1) m.yaw = dampA(m.yaw, hypot(m.vel[0], m.vel[2]) > 1 ? atan2(m.vel[0], m.vel[2]) : atan2(wx, wz), 5, dt);
  else if (abs(wrapA(m.look - m.yaw)) > .6) m.yaw = dampA(m.yaw, m.look, 4, dt);
  if (busy && a.dash) { const f = dirOf(m.yaw), s = dashGo(m, a); m.vel[0] = f[0] * s; m.vel[2] = f[2] * s; moveBody(m, f[0] * (s < 0 ? -1 : 1), f[2] * (s < 0 ? -1 : 1), abs(s), 30, dt) }
  else moveBody(m, wx, wz, sp, m.ground ? 6 : .8, dt);
  m.landed = 0; monWallBody(m);
  footsteps(m, dt);
  if (!dead) holdPlace(m, v); else if (!(a && a.dash)) monWallHold(m);
  if (a && a.n == 'slam' && !a.hit && a.t >= .5) { a.hit = 1; monRelease(m, v, 'slam') }
  else if (a && a.n == 'mthrow' && !a.hit && a.t >= .42) { a.hit = 1; monRelease(m, v, 'throw') }
}
/* the grip opens: dropped, slammed, thrown, or they wriggled free. The anim (slam, throw) plays on to its end */
function monRelease(m, v, how) {
  if (v && v.state == 'dead') { bodyRelease(m, v, how); return }/* 46g */
  const f = dirOf(m.yaw); m.fnT = 0;
  if (m.state == 'hold') setState(m, 'ok');
  m.vic = null; m.cd = how == 'free' ? 1.2 : .3; m.ht = 0;
  if (how == 'drop' || how == 'free') m.anim = null;
  if (!v || !alive(v)) return;
  v.by = null; v.grabT = G.t + 2.5; v.esc = 0; v.lastMon = m.id;
  setState(v, 'down'); v.deadDir = 1; v.ground = false; v.st = 0;
  if (how == 'throw') {
    /* a player's throw: onto the dot, as far as it can throw a body */
    const d = m.at ? throwDir(add(v.pos, [0, 1, 0]), m.at, MC.throwV * (1 - .08 * bodyOf(v.ap).b), 3, 0).d : aimDir(m), up = clamp(d[1], MC.throwLow, .55);
    /* from the hands to the spot it looks at (the first trunk or wall there), not beside it by as much as the hands are off its middle */
    const o = [m.pos[0], v.pos[1] + 1, m.pos[2]], h0 = norm([d[0], 0, d[2]]), hit = rayTree(o, madd(o, h0, 16)), D = max(4, hit && !hit.hill ? hit.t * 16 : 16);
    const h = m.at ? norm([m.at[0] - v.pos[0], 0, m.at[2] - v.pos[2]]) : norm([m.pos[0] + h0[0] * D - v.pos[0], 0, m.pos[2] + h0[2] * D - v.pos[2]]), s = MC.throwV * (1 - .08 * bodyOf(v.ap).b);
    v.vel = [h[0] * s * cos(up), 3 + s * sin(up), h[2] * s * cos(up)]; v.fallK = [0, 0, 0]; v.flyT = 1.5; v.flyBy = m.id; v.flyP = null; v.flyH = h; v.ovT = G.t + 7; v.ovBy = m.id;/* over an edge: 46f */
    emit('fling', {id: v.id, v: v.vel}); emit('snd', {n: 'scream', p: v.pos, id: v.id, v: 1}); emit('snd', {n: 'whoosh', p: v.pos, v: 1});
    v.life -= MC.throwD; v.hurtT = G.t; v.lastHow = 't_body'; v.dz = min(1.5, (v.dz || 0) + .6);
    if (v.life <= 0) killH(v, 'thrown');
  } else if (how == 'slam' && m.anim && m.anim.dash) dashHit(m, v, m.anim);
  else if (how == 'slam') {
    v.vel = [f[0] * 1.5, -7, f[2] * 1.5]; v.fallK = [f[0], -1, f[2]];
    emit('fling', {id: v.id, v: v.vel});
    const g = add(m.pos, [f[0] * 1.7, 0, f[2] * 1.7]); g[1] = surf(g[0], g[2], m.pos[1] + .5);
    const fx = mfOf(m, 'slam').fx ?? 1; emit('smash', {p: g, r: 1.6 * fx, n: .7 * fx, id: m.id}); m.hs = .09; m.ate = G.t;
    const P = v.rig && v.rig.w, at = P && P.che ? [...P.che] : add(g, [0, .4, 0]);
    monHitH(m, v, MC.slamD * rnd(.9, 1.15), [0, -1, 0], .3, 'slam', at);
    if (alive(v)) { v.stun = max(v.stun || 0, 2); v.dz = min(1.5, (v.dz || 0) + .7); if (random() < .3) breakLimb(v, floor(random() * 4)) }
    /* anyone right beside where they come down goes over too */
    for (const o of hunters()) if (o !== v && alive(o) && o.state == 'ok' && dist(o.pos, g) < 1.6 && monCanTouch(m, o)) monHitH(m, o, 12, norm([o.pos[0] - g[0], 0, o.pos[2] - g[2]]), 1, 'slam', add(o.pos, [0, 1, 0]));
  } else {
    v.vel = [f[0] * 1.2, 0, f[2] * 1.2]; v.fallK = [f[0] * .6, .2, f[2] * .6]; v.dz = max(v.dz || 0, .5);
    emit('snd', {n: 'gasp', p: v.pos, id: v.id});
  }
}
/* a body it threw: anyone it hits on the way goes down with it */
function thrownStep(m, dt) {
  for (const h of hunters()) {
    if (!(h.flyT > 0) || h.flyBy != m.id) continue;
    h.flyT -= dt; if (!alive(h)) { if (h.flyA) bodyFly(m, h, dt);/* 46g */ else h.flyT = 0; continue }
    if (thrownImpact(m, h, dt)) continue;
    /* it flies where it was thrown: a brush against the creature's own arm on the way out does not send it off to the side */
    const R = h.rig && h.rig.rag, H = h.flyH; if (R && H) { let u = 0, n = 0; for (const k in R.p) { u += (R.p[k][0] - R.o[k][0]) * H[2] - (R.p[k][2] - R.o[k][2]) * H[0]; n++ } u /= n; for (const k in R.p) { R.o[k][0] += u * H[2]; R.o[k][2] -= u * H[0] } }
    for (const o of hunters()) {
      if (o === h || !alive(o) || o.state != 'ok' || (o.bowl || 0) > G.t) continue;
      if (hypot(o.pos[0] - h.pos[0], o.pos[2] - h.pos[2]) < .8 && abs(o.pos[1] + .9 - h.pos[1] - .3) < 1.2 && !wallCut(add(h.pos, [0, .6, 0]), add(o.pos, [0, 1, 0]))) {
        o.bowl = G.t + 2; const d = norm([h.vel[0] || o.pos[0] - h.pos[0], 0, h.vel[2] || o.pos[2] - h.pos[2]]);
        monHitH(m, o, 14, d, 1.1, 'bowled', add(o.pos, [0, 1, 0])); emit('snd', {n: 'thud', p: o.pos, v: 1});
      }
    }
  }
}
/* a thrown body meeting something hard on the way (a trunk, a wall, a fence): the impact hurts in proportion to the
   speed, and can kill (a cause of its own: thrown into a tree, against a wall). Returns true when the flight ends. */
function thrownImpact(m, h, dt) {
  const W = h.rig && h.rig.w, c = W && W.che ? [...W.che] : add(h.pos, [0, .9, 0]), o = h.flyP; h.flyP = c;
  if (!o || dt <= 0) return false;
  const v = sub(c, o), sp = len(v) / dt; if (sp < 5 || sp > 40) return false;
  /* just ahead along the flight: is it solid? */
  const q = madd(c, v, .5), w = collide([...q], .3); if (!collide.n || collide.thin) return false;
  const what = structAt(q[0], q[2]) && HOUSE[structAt(q[0], q[2]).t] ? 'thrownWall' : (() => { let t = 0; treesNear(q[0], q[2], r => { if (hypot(r.x - q[0], r.z - q[2]) < r.r + .5) t = 1 }); return t })() ? 'thrownTree' : 'thrown';
  h.flyT = 0; h.flyP = null;
  const dmg = clamp((sp - 4) * 5.5, 6, 70), at = madd(c, v, .3);
  h.lastMon = m.id; h.hurtT = G.t; h.lastHow = what; h.life -= dmg; const bl = bloodOn(h, what, dmg, dmg / 120);
  m.sd = (m.sd || 0) + dmg;
  emit('mhit', {p: at, d: norm(v), n: dmg / 35, b: bl, id: m.id, h: h.id}); emit('snd', {n: dmg > 30 ? 'crunch' : 'thud', p: at, v: 1}); emit('snd', {n: 'knock', p: at, v: 1});
  if (h.life <= 0) { killH(h, what); return true }
  emit('snd', {n: 'hurt', p: h.pos, id: h.id}); h.dz = min(1.5, (h.dz || 0) + dmg / 40); h.stun = max(h.stun || 0, 1.5);
  if (dmg > 30 && random() < .5) breakLimb(h, floor(random() * 4));
  return true;
}

/* ---------- every foot that comes down on someone is a stomp (owner message 85) ----------
   Walking, running, turning on the spot or landing from a leap: each time one of its feet comes down (the rig
   plants it: swing over, or back from the air), whoever is lying under that sole takes its weight. Contact is the
   real foot (ankle to toes, from the rig) against the real body (the ragdoll's parts), not an area round the
   creature. The weight it brings: a step, more at a run, most from a leap. What is under it decides the rest:
   the head, the chest, a limb (it breaks under a full step). A body takes it exactly as the living do: nothing tells them
   apart (owner message 429). Each time a foot is put down counts once for everybody under it; a foot that stays on them while the creature turns or shifts on it grinds, and counts again (TRMP.turn, .go). */
const TRMP = {r: .4, fast: .14, turn: .75, go: .45, gap: .16, walk: .8, run: .95, leap: 1.1};
function trample(m) {
  m.airS = 0;/* on the ground: the next leap starts afresh (monTreeCatch) */ if (m.topY != null) leapLands(m);/* 46f */
  const R = m.rig, W = R && R.w; if (!R || !R.ft || !W || !W.baL) return;
  const yw = m.yaw, dY = abs(wrapA(yw - (m.ftY ?? yw))), dP = m.ftP ? dist2(m.ftP, m.pos) : 0; m.ftY = yw; m.ftP = [...m.pos];
  if (m.anim && (m.anim.n == 'stomp' || m.anim.n == 'slam'/* (who it has just driven down lies under its own feet: once is enough) */ || m.anim.n == 'barge' && m.anim.vid != null)) { m.ftWas = null; m.ftOn = null; return }/* the deliberate stomp has its own blow (stompHit) */
  const was = m.ftWas || (m.ftWas = [0, 0, 0, 0]);
  const on = m.ftOn || (m.ftOn = [0, 1, 2, 3].map(() => new Map()));
  const v = hypot(m.vel[0], m.vel[2]), run = smooth(2, 7, v);
  const leap = G.t - (m.landT ?? -9) < .3 ? clamp((m.landV || 0) / 9) : 0;
  /* its four contacts: two feet, and the knuckles of its long arms (it walks on them too) */
  for (let i = 0; i < 4; i++) {
    const S = i % 2 ? 'R' : 'L', foot = i < 2, F = foot ? R.ft[i] : R.hd && R.hd[i - 2];
    const down = !F ? 0 : foot ? (F.s < 0 && !F.air ? 1 : 0) : (F.ok && F.s < 0 ? 1 : 0), w = was[i]; was[i] = down;
    if (!down) { on[i].clear(); continue }
    /* (it came down this frame: the end of a step, the end of a leap) */
    const fresh = !w, moved = dY * 1.2 + dP * TRMP.go; if (fresh) on[i].clear();
    const a = W[(foot ? 'an' : 'wr') + S], b = W[(foot ? 'ba' : 'ha') + S]; if (!a || !b) continue;
    const tip = madd(b, norm(sub([b[0], a[1], b[2]], a)), foot ? .18 : .08), sole = [a, tip];
    /* the weight it brings: a step, more at a run, most from a leap; the arms carry less of it than the legs */
    const force = (TRMP.walk + TRMP.run * run + (fresh ? TRMP.leap * leap : 0)) * (foot ? 1 : .7);
    for (const h of G.ents) {
      if (h.mon || h.state == 'held' || h.state == 'pinned' || !(h.state == 'down' || h.state == 'crawl' || h.prone || h.state == 'dead')) continue;
      if (dist2(h.pos, m.pos) > 9 || h.tmp > G.t && isShrike(m)) continue;   // (whom it has just come down on has had its weight: 46f)
      const P = h.rig && h.rig.w; if (!P || !P.hea) continue;
      const g = on[i].get(h.id); if (g != null && (g + moved < TRMP.turn)) { on[i].set(h.id, g + moved); continue }
      const hit = footOn(sole, h, P, TRMP.r + TRMP.fast * max(run, leap)/* (it skids over more than its own length) */); if (hit && g == null && !fresh) { on[i].set(h.id, TRMP.turn * .5); continue }/* (they got under a foot that stood there already: nothing until it moves on them) */
      if (!hit || (h.trT || -9) > G.t - TRMP.gap && !(leap > .25)) continue; h.trT = G.t; on[i].set(h.id, 0);
      emit('stomp', {id: h.id, p: hit.at, f: min(1.2, .35 + .5 * force), m: m.id});
      footStomp(m, h, hit, force, fresh ? leap : 0);
    }
  }
  runOver(m, run);
}
/* galloping right over somebody, a stride can carry both feet past them: it does not step over anybody at a run, it goes through them.
   Called after the feet (trample) */
function runOver(m, run) {
  if (run < .35) return; const f = dirOf(atan2(m.vel[0], m.vel[2])), sole = [madd(m.pos, f, -.25), madd(m.pos, f, .3)];
  for (const h of G.ents) {
    if (h.mon || !(lowBody(h)) || h.state == 'held' || h.state == 'pinned' || dist2(h.pos, m.pos) > 2.5 || (h.trT || -9) > G.t - .4 || h.tmp > G.t && isShrike(m)) continue;
    const P = h.rig && h.rig.w; if (!P || !P.hea) continue; const hit = footOn(sole, h, P, .42); if (!hit) continue; h.trT = G.t;
    emit('stomp', {id: h.id, p: hit.at, f: .9, m: m.id}); footStomp(m, h, hit, TRMP.walk + TRMP.run * run, 0);
  }
}
/* a leap at someone lying on the ground comes down ON them (a pounce): while it is in the air, if where it will
   land is within a few metres of a body on the ground in front of it, it steers (as a big cat bends its flight with
   its body; a few m/s of correction, no more) to land with its feet on them. The landing itself is then a footfall
   on the body (trample, with the leap's weight). Called each frame in the air (40-sim, after monHome). */
function monPounce(m, dt) {
  if (!m.ground) m.topY = max(m.topY ?? -1e9, m.pos[1]);
  if (m.ground || m.state != 'ok' || !(m.leapT > 0) || m.vel[1] > 6) return;
  const g = 20, y0 = m.pos[1], vy = m.vel[1];
  /* when and where it will come down (ground taken at its feet) */
  const gy = terrainH(m.pos[0], m.pos[2]), h = y0 - gy, T = (vy + sqrt(max(0, vy * vy + 2 * g * h))) / g; if (!(T > .08) || T > 2) return;
  const L = [m.pos[0] + m.vel[0] * T, 0, m.pos[2] + m.vel[2] * T], f = norm([m.vel[0], 0, m.vel[2]]);
  let best = null, bd = 9;
  for (const H of hunters()) {
    if (!canStrike(m, H) || !lowBody(H) || H.state == 'held' || H.state == 'pinned' || m.ai && isLeft(H)) continue;
    const P = H.rig && H.rig.w, c = P && P.pel ? mix3(P.pel, P.che || P.pel, .5) : H.pos;
    const d = hypot(c[0] - L[0], c[2] - L[2]); if (d > min(bd, 3.2 * snapMul(m, H))) continue;
    /* only someone ahead of the leap, not behind where it took off */
    if ((c[0] - m.pos[0]) * f[0] + (c[2] - m.pos[2]) * f[2] < 0) continue;
    if (!monCanTouch(m, H)) continue;
    bd = d; best = c;
  }
  if (!best) return;
  const want = [(best[0] - m.pos[0]) / T, (best[2] - m.pos[2]) / T], dv = [want[0] - m.vel[0], want[1] - m.vel[2]], l = hypot(dv[0], dv[1]), cap = 12 * dt;
  const k = l > cap ? cap / l : 1; m.vel[0] += dv[0] * k; m.vel[2] += dv[1] * k;
}
/* which part of a body lying there is under the sole (a segment, ankle to toes): {part, at} or null */
function footOn(sole, h, P, r = TRMP.r) {
  const [A, B] = sole, ab = [B[0] - A[0], 0, B[2] - A[2]], ll = max(1e-4, ab[0] * ab[0] + ab[2] * ab[2]);
  let best = null, bd = r;
  for (const [n, a, b] of PARTS) {
    if (typeof n == 'number' && !h.limb[n]) continue;
    for (let k = 0; k <= 3; k++) {
      const p = mix3(P[a], P[b], k / 3), u = clamp(((p[0] - A[0]) * ab[0] + (p[2] - A[2]) * ab[2]) / ll), x = A[0] + ab[0] * u, z = A[2] + ab[2] * u;
      const d = hypot(p[0] - x, p[2] - z), y = lerp(A[1], B[1], u);
      /* the sole is on the ground or on them: the part must be under it, not a step away or above its knee */
      if (d < bd && p[1] < y + .55 && p[1] > y - .6) { bd = d; best = {part: n, at: [x, max(y, p[1]) + .05, z], d} }
    }
  }
  return best;
}
/* the weight of the foot on them */
function footStomp(m, h, hit, force, leap) {
  const f = dirOf(m.yaw), dir = [f[0] * .4, -1, f[2] * .4], part = hit.part;
  m.ate = G.t; h.tmp = G.t + .3; if (m.ai && !m.human) force *= .62;/* (an AI one walks over people without meaning to) */
  if (!alive(h)) { if (bodyThere(h)) bodyStruck(m, h, (part == 'torso' ? 14 : 18) + 26 * force, dir, hit.at); return }
  const how = leap > .25 ? 'pounce' : 'trample';
  if (part == 'head') {
    /* a leap onto the head, or a gallop across it, ends it */
    if (leap > .45 || force > 1.25 && random() < .5) { h.lastMon = m.id; h.life = 0; emit('mhit', {p: hit.at, d: [0, -1, 0], n: 1.4, id: m.id, h: h.id}); emit('snd', {n: 'crunch', p: hit.at}); killH(h, 'stomp'); return }
    monHitH(m, h, 20 + 30 * force, dir, .2, how, hit.at);
  } else if (part == 'torso') monHitH(m, h, 12 + 26 * force, dir, .2, how, hit.at);
  else {
    monHitH(m, h, 7 + 9 * force, dir, .15, how, hit.at);
    if (alive(h) && (force > .75 || leap > .2)) { breakLimb(h, part); emit('snd', {n: 'snap', p: hit.at}); if (h.life <= 0) killH(h, how) }
  }
  if (alive(h)) { if (h.state == 'crawl' && force > .8) { setState(h, 'down'); h.deadDir = 1 } h.stun = max(h.stun || 0, .8 + .5 * force); h.dz = min(1.5, (h.dz || 0) + .2 + .2 * force) }
}

/* ---------- the ways the creature kills (h.how), as the death screen and the results put them (90-menu-ui DIE).
   Each is its own cause, for the achievements of dying every way there is (achievements.md). ---------- */
const MON_DIE = {
  claw: 'Clawed to pieces', backhand: 'Backhanded into the dark', smash: 'Pounded into the ground', ram: 'Run down by its charge',
  stomp: 'Head crushed underfoot', crush: 'Crushed under its foot', trample: 'Trampled underfoot', pounce: 'Leapt on from above',
  slam: 'Slammed into the ground', thrown: 'Thrown into the dark', thrownTree: 'Thrown into a tree', thrownWall: 'Thrown against a wall',
  bowled: 'Knocked flat by a thrown body', taken: 'Carried off into the dark', head: 'Head bitten off', half: 'Torn in half', neck: 'Throat chewed out',
};
/* clubbed with something it picked up (46-monster-play bashHit: 'mb_' + the thing) */
const monDieTxt = how => MON_DIE[how] || (/^mb_/.test(how) ? (how == 'mb_boulder' ? 'Crushed with a boulder' : 'Beaten to death with ' + ({axe: 'an axe'}[how.slice(3)] || 'a ' + (NAMES[how.slice(3)] || 'club').toLowerCase())) : null);
/* is this a death the creature dealt? (the kill is credited to it: killH keeps lastMon) */
const isMonHow = how => how in MON_DIE || /^mb_/.test(how);

/* finishing them: the gnarly moves (40-sim killStep), from the hold. A neck snap with the head in its jaws (kv 0) or
   torn in two (kv 1); the parts stay in its hands. */
function monFinish(m, v, big) {
  const w = wayEnd(m, v, big), E = ENDS[w], o = END_OLD[w];/* 46f */
  const kv = m.kvWant != null ? m.kvWant : random() < .5 ? 0 : 1;
  m.kv = mfOf(m, 'kill').mv ? m.kvWant == null ? (random() < .65 ? 2 : 0) : kv ? 2 : 0 : kv == 2 ? 1 : kv; m.fatal = false; m.kp = [...v.pos]; if (E) m.kv = E.kv; else if (o != null) m.kv = o;
  /* carried well away from where it took them: that is a death of its own */
  v.taken = v.grabP && hypot(v.pos[0] - v.grabP[0], v.pos[2] - v.grabP[2]) > 25 ? 1 : 0;
  setState(m, 'kill'); m.anim = {n: 'kill', t: 0, len: E ? E.len : 3.7, sp: monKillSpeed(m, v), ...(E ? {way: w} : {})}; m.vel = [0, 0, 0];
  v.anim = null; v.deadDir = -1; m.ate = G.t;
  emit('snd', {n: 'scream', p: v.pos, id: v.id, v: 1}); emit('snd', {n: 'growl', p: m.pos, id: m.id});
}

/* the scarf (gear.md, owner message 84): going for the neck or the head, the teeth can catch in thick wool and tear it
   away instead; a small chance, once per person per night. They are dropped, hurt, and run. Only for someone wearing
   a scarf (ap.sc, 39b-gear); going for the head, a helmet, a hard hat or a mask can turn the teeth
   too (39b-gear biteGuard: the same number the stats show); the helmet comes off as it does. */
function scarfSave(m, v) {
  if (m.kv != 0 && m.kv != 2 || !v.ap) return false;
  /* once a night for what you wear; a helmet on your head works each time, and is knocked off by it */
  const helm = m.kv == 0 && v.helm, used = v.scarfT;
  if (used && !helm) return false;
  const p = used ? HELM_GUARD : biteGuard(apOn(v), v.helm, m.kv), hat = used || p > biteGuard(apOn(v), v.helm, 2);
  if (!(p > 0) || random() >= p) return false;
  if (helm) { const d = dirOf(m.yaw); dropItem(v, 'helm', [d[0] * 3 + rnd(-1, 1), 3.2, d[2] * 3 + rnd(-1, 1)]) } else v.scarfT = 1;
  v.life = max(1, v.life - 18);
  emit('snd', {n: hat ? 'clang' : 'tear', p: v.pos}); emit('snd', {n: 'growl', p: m.pos, id: m.id}); if (!hat) emit('burst', {p: add(v.pos, [0, 1.5, 0]), n: .3});
  releaseVictim(m, v); m.stag = max(m.stag || 0, .3);
  return true;
}

/* ---------- leaping onto a trunk ---------- */
/* in the air, holding Jump (or Act): it catches a trunk it meets head-on enough; met at the wrong angle (skimming it
   too side-on, or too fast across it) it knocks against it and comes down. v0 is the velocity before this
   frame's move (the bark has already taken some of it). Never latches from further than about touching. */
function monTreeCatch(m, I, v0) {
  if (m.ground && !I.jumpHeld) return;
  /* the fastest it has flown on this leap: a fast leap that scraped along the bark and lost its speed is still a fast
     leap at a bad angle (it flops), not a slow one that may take hold at any angle */
  const s = hypot(v0[0], v0[2]); m.airS = max(m.airS || 0, s);
  if (m.noLatch > 0 || m.tool || m.state != 'ok') return;
  /* (check several heights of the body: on a leaning trunk the bark at the hands' height can be within reach when the
     point 0.85 m up is just over a metre from the axis) */
  let t = null, bd = 1.0; const T0 = treesNear; treesNear(m.pos[0], m.pos[2], q => { if (q.sp == null) return; const T = trunkOf(q); for (const y of [.55, 1.1, 1.65, 2.2]) { const k = trunkNear(T, add(m.pos, [0, y, 0])), d = k.d - k.r; if (d < bd && k.a < T.top + .6 && k.a > -1) { bd = d; t = q } } });
  if (!t) return;
  const T = trunkOf(t), k = trunkNear(T, add(m.pos, [0, .85, 0]));
  const n = norm([k.c[0] - m.pos[0], 0, k.c[2] - m.pos[2]]);
  const into = s > .1 ? (v0[0] * n[0] + v0[2] * n[2]) / s : 1;
  if (I.jumpHeld || I.use) {
    /* on the ground only a leap that runs into the trunk grabs it (a jump that landed just short on a slope): walking past
       a tree with Jump held to charge does not stick to it */
    if (m.ground ? into > MC.catchCos : (s < 3.2 && m.airS < 5 || into > MC.catchCos)) { latch(m, t); return }
    if (!m.ground && into > .16 && s > 5.5) monFlop(m, n, s, into);
  }
}
/* it runs or flies into something that stands fast (n: towards it, s: how fast, into: how square). That much weight does not bounce: what went into the
   thing is gone, what went along it carries on, and it comes down on its feet where it is, shaken, and the faster the longer (owner message 434) */
function monFlop(m, n, s, into) {
  if (m.state != 'ok' || m.flopT > G.t) return;
  m.flopT = G.t + .8;
  const hv = [m.vel[0], 0, m.vel[2]], vn = max(0, hv[0] * n[0] + hv[2] * n[2]), tg = sub(hv, mul(n, vn)), u = clamp((s * into - 5) / 12);
  m.vel = [tg[0] * (1 - .45 * u), min(m.vel[1], 1), tg[2] * (1 - .45 * u)];
  m.anim = null; m.charge = 0; m.stag = max(m.stag || 0, .25 + .5 * u); m.land = max(m.land || 0, .3 + .5 * u);
  /* only a really fast impact costs it anything */
  const hard = s * into;
  if (hard > 13) { m.life = max(1, m.life - (hard - 13) * 4); m.hitT = G.t }
  emit('snd', {n: 'land', p: m.pos, v: .5 + .5 * u}); emit('snd', {n: 'knock', p: add(m.pos, n), v: .5 + .5 * u}); if (u > .3) emit('snd', {n: 'growl', p: m.pos, id: m.id});
}

/* ---------- each frame ---------- */
function monCombatStep(m, I, dt) {
  const a = m.anim;
  thrownStep(m, dt);
  if (!a) return;
  /* swings and grabs turn it toward their heading quickly, never in one frame (a whole body snapping round) */
  if (a.cx != null) return;/* called off (40b monCancel): its arms come down, nothing falls */
  monBlowTurn(m, a, dt); if (a.n == 'claw' || a.n == 'grab' || a.n == 'bash') blowWait(m, .3, dt); else if (a.n == 'smash' && a.rel != null) blowWait(m, a.rel + MC.smashAt, dt);
  if (a.n == 'claw' && a.v) {
    /* hold the button on the first swipe: it becomes the overhead smash */
    if (a.v == 1 && !a.hits.length && a.t < .3 && m.ground && I.ah) { a.ht = (a.ht || 0) + dt; if (a.ht >= MC.chargeT) { m.anim = {n: 'smash', t: a.t, len: 9, ch: 0, rel: null}; emit('snd', {n: 'growl', p: m.pos, id: m.id}); return } }
    swipeStep(m, a);
    /* a press during the swing (not the one that started it) is kept for the chain; the window for the next press runs from the end of the blow */
    a.age = (a.age || 0) + dt; if (a.t >= mfOf(m, 'claw').chain[a.v - 1] - .05) m.comboT = G.t;
    if (I.atk && a.age > .08) m.qAtk = 1;
    if (m.qAtk && a.t >= mfOf(m, 'claw').chain[a.v - 1]) { m.qAtk = 0; m.anim = null; monAttack(m, I); return }
  } else if (a.n == 'smash') {
    if (a.rel == null) { a.ch = clamp((a.t - .1) / 1.0); if (!I.ah || a.t > 1.7) { a.rel = a.t; a.len = a.t + .85; emit('snd', {n: 'mswing', p: m.pos, id: m.id}) } }
    else if (!a.hit && a.t >= a.rel + MC.smashAt) { a.hit = 1; smashHit(m, a) }
  } else if (a.n == 'barge') bargeStep(m, a);
  else if (a.n == 'stomp') { if (a.vid >= 0 && mfOf(m, 'stomp').hits) fightMaul(m, a); else if (!a.hit && a.t >= MC.stompAt) { a.hit = 1; stompHit(m, a) } }
  else if (a.n == 'grab') grabStep(m, a);
  if (I.atk && !m.qAtk && m.anim && m.anim.n != 'claw' && m.anim.t > m.anim.len - .4) m.qAtk = 1;
}

/* ---------- in deep water ----------
   Swimming there is nothing under its feet to stomp, barge or smash from, and it cannot lift someone out of the water,
   but its arms are free: it still swipes at whoever is in reach (a lake is no safe place to stand against it). */
function monSwimStrike(m, I, dt) {
  if ((I.atk || m.qAtk && !m.anim) && m.cd <= 0 && !m.anim && m.stag < .3 && !m.tool) { m.qAtk = 0; monSwipe(m) }
  if (m.anim && m.anim.n == 'claw') monCombatStep(m, I, dt); else thrownStep(m, dt);  /* (someone it threw flies on) */
}

/* ---------- life: easier to kill for people who work together, and it heals to full when left alone ---------- */
function monRegen(m, dt) {
  const wait = G.t - m.hitT;
  m.regen = m.life < m.maxLife && wait > MC.regenDelay && m.state != 'dead';
  if (!m.regen) return;
  /* feeding or out of everyone's reach it knits faster */
  const feed = m.state == 'hold' || m.state == 'kill', alone = !hunters().some(h => alive(h) && dist(h.pos, m.pos) < 30);
  m.life = min(m.maxLife, m.life + dt * MC.regenRate * m.maxLife * (feed || alone ? MC.regenFast : 1) * smooth(MC.regenDelay, MC.regenDelay + 3, wait));
}
/* blows from several people at once land harder: it cannot face all of them */
function monGang(m, src) {
  if (!src || src.mon) return 1;
  const R = m.gang || (m.gang = {}); R[src.id] = G.t;
  let n = 0; for (const k in R) if (G.t - R[k] < 5) n++;
  return 1 + .2 * min(3, max(0, n - 1));
}

/* ---------- the stomp, as the rig draws it (rig space: the creature is posed at 1/k scale) ----------
   Lift (to .32 s): the foot comes up above the body, weight back. Down (.32-.42): it accelerates onto them. Planted
   (.42-.72): the sole stays on the body where it lies (the ragdoll is pushed down under it, ragPushers). Back to its
   place by the end. Returns [ankle, ball, knee pole, how much of the pole to use]. */
Rig.prototype.stompFoot = function (e, a, F, an0, ba0, fw, gy) {
  const k = this.k || 1, at = a.t || 0;
  if (at < MC.stompAt || !this.stp) {
    const V = G.ents.find(x => x.id == a.vid), W = V && V.rig && V.rig.w;
    this.stp = W && W.pel ? mix3(W.pel, W.che || W.pel, .45) : a.pt || e.pos; this.stG = null;
  }
  const T = mul(this.stp, 1 / k); T[1] = gy(T[0], T[2]) + .24 / k;
  const up = add(T, add([0, .55, 0], mul(fw, -.12))), home = ba0;
  let p;
  if (at < .32) p = mix3(home, up, smooth(0, .32, at));
  else if (at < .42) { const u = (at - .32) / .1; p = mix3(up, T, u * u) }
  else if (at < .72) p = add(T, [0, .006 * sin(at * 40), 0]);
  else {
    /* off the body and down on the ground just short of it; the walk takes that foot over from there (it is planted
       there now), so nothing jumps when the stomp lets go of the leg */
    if (!this.stG) { const g = sub(T, mul(fw, .5)); g[1] = gy(g[0], g[2]); this.stG = g }
    const G0 = this.stG, u = smooth(.72, .95, at); p = mix3(T, [G0[0], G0[1] + this.J.baL[1], G0[2]], u); p[1] += sin(u * PI) * .22;
    F.p = [...G0]; F.s = -1; F.yaw = atan2(fw[0], fw[2]); F.pit = 0;
  }
  const w = smooth(0, .08, at) * smooth(a.len || 1, (a.len || 1) - .1, at);
  const ba = mix3(ba0, p, w), an = mix3(an0, add(ba, add(mul(fw, this.ah[2]), [0, this.ah[1], 0])), w);
  return [an, ba, norm(add(fw, [0, .35, 0])), w];
};
/* the creatures' feet as capsules (world space) near a body, for 41-ragdoll to push its particles out of */
function ragPushers(e) {
  const out = [];
  for (const m of G.ents) {
    if (!m.mon || m === e || m.state == 'dead' || dist2(m.pos, e.pos) > 3.2) continue;
    const W = m.rig && m.rig.w; if (!W || !W.anL || !W.baL) continue;
    for (const S of ['L', 'R']) if (W['ba' + S][1] < e.pos[1] + 1.2) out.push([W['an' + S], W['ba' + S], .15]);
  }
  return out;
}
