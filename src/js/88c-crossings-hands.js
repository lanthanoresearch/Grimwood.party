/* ===== Pushing a dead tree over, and holding the rope across fast water =====
   A dead tree that leans over the water (22c 'snag') goes over when enough is behind it: the creature alone, or two people.
   Whoever presses against its trunk, or holds the action button beside it, is taken to a place at its back, sets their hands
   on it and heaves (e.psh: the tree's id + 1, on the wire; 88b draws it). Nobody slides off round the trunk any more.
   AI people who see someone at it, with nothing hunting them, come and help.
   The rope over a rapid is a way across that is none without it: with a hand on it (e.rp: its id + 1) the water that would
   take you off your feet only drags at you. Host rules, and the steering a player's own prediction shares (slopeMove). */

/* ---------- the dead tree ---------- */
const PUSH_NEED = 1.5;
const pushers = N => G.ents.filter(o => o.psh == N.id + 1 && !o.out);
/* a standing one this body could push from where it is: near, and on the side away from its lean */
function pushTree(e, m = 0) {
  if (e.state != 'ok' || e.wsw) return null;
  for (const N of NATS) {
    if (N.k != 'snag' || N.st) continue; const dx = N.x - e.pos[0], dz = N.z - e.pos[2], l = hypot(dx, dz); if (l > N.r + (e.mon ? 2.3 : 1.35) + m || abs(N.y - e.pos[1]) > 1.6) continue;
    if ((dx * sin(N.yaw) + dz * cos(N.yaw)) / (l || 1) > (e.mon ? .1 : .3)) return N;
  }
  return null;
}
/* where to stand for it: two abreast behind the trunk */
function pushSpot(N, e) { const s = sin(N.yaw), c = cos(N.yaw), b = N.r + (e.mon ? 1.9 : .52 * sizeOf(e)), o = e.mon ? 0 : (e.psd || 1) * .27; return [N.x - s * b + c * o, N.z - c * b - s * o] }
/* before a step (host): starts, keeps and lets go of the push; returns the input that is left */
function pushStep(e, I, dt) {
  const il = hypot(I.mx || 0, I.mz || 0); let N = e.psh ? NATS[e.psh - 1] : null;
  if (N) {
    const on = il > .25 && (I.mx * sin(N.yaw) + I.mz * cos(N.yaw)) / il > .2 || I.use; e.pso = on ? 0 : (e.pso || 0) + dt;
    /* (the hands go with it as it starts to go, and let go when it is well over) */
    if ((N.st ? N.st > 1 || G.t - N.t0 > N.T * .58 : !pushTree(e, .5)) || e.pso > .25 || e.state != 'ok' || !e.ground || I.jump || I.atk || e.anim) { e.psh = 0; return { ...I, jump: 0 } }
  } else {
    if (!(il > .3 || I.use) || !e.ground || e.anim || e.act || e.use || !e.mon && !arms(e) || !(N = pushTree(e))) return I;
    const dx = N.x - e.pos[0], dz = N.z - e.pos[2], l = hypot(dx, dz) || 1, a = interact(e);
    /* right up against it and pressing on; or the button, when it is the tree the button would work on */
    if (!(I.use && a && a.a == 'push' || il > .3 && !I.run && l < N.r + (e.mon ? 1.6 : .8) && (I.mx * dx + I.mz * dz) / il / l > .8)) return I;
    const L = pushers(N).filter(o => !o.mon); if (!e.mon && L.length > 1) return I;
    e.psd = L.length ? -(L[0].psd || 1) : -dx * cos(N.yaw) + dz * sin(N.yaw) >= 0 ? 1 : -1; e.psh = N.id + 1; e.pso = 0;
  }
  e.crouch = false; return { ...I, use: 0, run: 0, stance: e.mon ? I.stance : 0, crouch: 0, mx: 0, mz: 0 };
}
/* how hard it is being pushed (natStep, 88) */
function pushForce(N) {
  let f = 0; for (const e of pushers(N)) { const s = pushSpot(N, e); if (hypot(s[0] - e.pos[0], s[1] - e.pos[2]) < .45) f += e.mon ? 3 : (arms(e) > 1 ? 1 : .6) * (1 - .3 * injuryOf(e)) }
  return f;
}
{ const f = interact; interact = e => {
  const a = f(e); if (a && !(a.a == 'rock' || a.a == 'mrock' || a.a == 'branch' || a.a == 'sit')) return a; const N = jOk(e, 'push') && e.ground && !e.anim && (e.mon || arms(e)) && pushTree(e); if (!N) return a;
  const n = pushers(N).filter(o => !o.mon).length; if (n > 1 && !e.psh) return a;
  return { a: 'push', it: null, r: null, t: 99, p: [N.x, N.y + 1.2, N.z], s: (e.psh ? 'Pushing' : 'Hold to push the dead tree over') + (e.mon ? '' : ' · ' + n + ' of 2') };
} }

/* ---------- the rope ---------- */
/* a point on it, t from 0 to 1: it hangs, and gives where a hand has it (N.hp, N.hk: every page works that out, ropeFx) */
function ropePt(N, t) {
  const p = mix3(N.a, N.b, t); p[1] -= .3 * 4 * t * (1 - t);
  if (N.hk > .01) { const u = N.ht, q = t < u ? t / u : (1 - t) / (1 - u); p[1] -= (N.hp || .1) * q * N.hk; p[0] += N.hx * q * N.hk; p[2] += N.hz * q * N.hk }
  return p;
}
const ropeT = (N, x, z) => { const dx = N.b[0] - N.a[0], dz = N.b[2] - N.a[2]; return clamp(((x - N.a[0]) * dx + (z - N.a[2]) * dz) / (dx * dx + dz * dz)) };
/* which side of this body it is on: + left */
const ropeSide = (N, e, lf) => { const t = ropeT(N, e.pos[0], e.pos[2]), q = mix3(N.a, N.b, t); return (q[0] - e.pos[0]) * lf[0] + (q[2] - e.pos[2]) * lf[2] };
/* where a hand takes it, near (x, z): {p, d: the way it runs, turned to the way the body faces} */
function ropeGrab(N, x, z, on, fw) { const l = hypot(N.b[0] - N.a[0], N.b[2] - N.a[2]) || 1, d = [(N.b[0] - N.a[0]) / l, 0, (N.b[2] - N.a[2]) / l], s = d[0] * fw[0] + d[2] * fw[2] < 0 ? -1 : 1, t = clamp(ropeT(N, x, z) + s * (.16 + on) / l, .02, .98); return { p: ropePt(N, t), d: mul(d, s) } }
/* hand over hand along it: the push of the legs goes the way the rope runs, half a metre beside it */
function ropeSteer(e, wx, wz) {
  const N = NATS[e.rp - 1], l = hypot(wx, wz); if (!N) return [wx, wz];
  /* the arm holds against the drift, standing or moving along; push away from the rope and you let go of it */
  const hold = l < .05 ? 1 : smooth(.3, .6, abs(wx * (N.b[0] - N.a[0]) + wz * (N.b[2] - N.a[2])) / N.ln / l); e.wdx = (e.wdx || 0) * (1 - .92 * hold); e.wdz = (e.wdz || 0) * (1 - .92 * hold);
  if (l < .05) return [wx, wz]; const L = N.ln, dx = (N.b[0] - N.a[0]) / L, dz = (N.b[2] - N.a[2]) / L, al = (wx * dx + wz * dz) / l, k = smooth(.4, .65, abs(al)); if (!k) return [wx, wz];
  const off = (e.pos[0] - N.a[0]) * dz - (e.pos[2] - N.a[2]) * dx, s = al < 0 ? -1 : 1,
    /* (the hand on that side full, or gone: the other reaches across, so closer to it) */
    near = ropeSide(N, e, [dz * s, 0, -dx * s]) > 0 ? 0 : 1, w = okL(e, near) && (e.hold || [])[near] == null ? .42 * min(1, sizeOf(e)) ** 1.5 : .2, want = off < 0 ? -w : w, lat = clamp((want - off) * 2, -.6, .6); let x = dx * s + dz * lat, z = dz * s - dx * lat; const h = hypot(x, z);
  return [lerp(wx, x / h * l, k), lerp(wz, z / h * l, k)];
}
/* the give of each rope under the hands on it (every page) */
function ropeFx(dt) {
  for (const N of NATS) if (N.k == 'rope') {
    const e = G.ents.find(o => o.rp == N.id + 1 && !o.out), on = e ? 1 : 0; N.hk = damp(N.hk || 0, on, on ? 7 : 4, dt); if (!e) continue;
    const q = wQ(e.pos[0], e.pos[2]), v = q ? min(1, q.spd / 3) : 0, d = q && q.spd > .1 ? [q.vx / q.spd, q.vz / q.spd] : [0, 0], w = .03 * sin(T0 * 5.3) * v;
    N.ht = damp(N.ht ?? .5, clamp(ropeT(N, e.pos[0], e.pos[2]), .06, .94), 9, dt); /* it comes down as far as a short person's reach asks: to a little over the shoulder */
    N.hp = damp(N.hp || .1, clamp(lerp(N.a[1], N.b[1], N.ht) - 1.2 * N.ht * (1 - N.ht) - e.pos[1] - 1.5 * sizeOf(e), .1, .6), 6, dt); N.hx = d[0] * (.2 * v + w); N.hz = d[1] * (.2 * v + w);
  }
}

/* ---------- into the rest of the game ---------- */
{ const f = slopeMove; slopeMove = (e, wx, wz, spd, dt) => {
  const N = e.psh && NATS[e.psh - 1]; if (N && e.ground) { const s = pushSpot(N, e), dx = s[0] - e.pos[0], dz = s[1] - e.pos[2], l = hypot(dx, dz); return l < .02 ? [0, 0, 0] : [dx / l, dz / l, min(e.mon ? 2.4 : 1.4, l * 5)] }
  if (e.rp && e.wL != null) [wx, wz] = ropeSteer(e, wx, wz); return f(e, wx, wz, spd, dt);
} }
{ const f = hunterStep; hunterStep = (e, I, dt) => {
  I = pushStep(e, I, dt); f(e, I, dt);
  if (e.psh && e.state == 'ok') e.yaw = dampA(e.yaw, NATS[e.psh - 1].yaw, 10, dt);
  /* a hand on the rope catches you before you go under */
  if (e.rp) e.bal = min(e.bal || 0, .45 * min(1, sizeOf(e)) ** 4);   // (a light one hangs on it all the more)
} }
{ const f = monsterStep; monsterStep = (m, I, dt) => { I = pushStep(m, I, dt); f(m, I, dt); if (m.psh && m.state == 'ok') m.yaw = dampA(m.yaw, NATS[m.psh - 1].yaw, 8, dt) } }
{ const f = spansFx; spansFx = dt => { f(dt); if (dt > 0 && G.ents) ropeFx(dt) } }

/* ---------- AI people help ---------- */
/* someone is at a tree and it wants one more: whoever is nearest, free and not hunted goes (true while on it) */
function pushHelp(e, A, I) {
  if (e.state != 'ok' || !arms(e) || e.wsw || A.threat && G.t - A.threat.t < 9 || A.gone > G.t || e.use || e.act || bleeding(e)) return false;
  for (const o of G.ents) {
    if (o === e || !o.psh || o.mon || o.out) continue; const N = NATS[o.psh - 1], L = pushers(N); if (!N || N.st || dist2(o.pos, e.pos) > 28 || L.length > 1 && !e.psh) continue;
    if (!e.psh && G.ents.some(h => h !== e && h.ai && !h.mon && !h.psh && h.state == 'ok' && h.ai.pht > G.t && h.ai.phn === N)) continue;
    A.pht = G.t + .6; A.phn = N; if (!e.psh) e.psd = -(o.psd || 1);
    const s = pushSpot(N, e), T = [s[0], e.pos[1], s[1]], d = hypot(s[0] - e.pos[0], s[1] - e.pos[2]); I.atk = I.jump = I.thr = I.f = I.g = I.x = I.use = 0; I.stance = undefined; I.crouch = 0;
    /* round to its back first, then up to it */
    const bx = N.x - sin(N.yaw) * 2.4, bz = N.z - cos(N.yaw) * 2.4, front = (e.pos[0] - N.x) * sin(N.yaw) + (e.pos[2] - N.z) * cos(N.yaw) > -.2;
    if (!e.psh && d > .9) go(e, I, front ? [bx, e.pos[1], bz] : T, d > 6 ? 1 : 0, .5); else { I.mx = sin(N.yaw); I.mz = cos(N.yaw); I.run = 0; I.use = 1 }
    A.wy = N.yaw; A.wp = 0; A.why = 'help'; I.yaw = N.yaw; return true;
  }
  return false;
}
/* (among the things teammates do for each other, 52-ask: before errands of their own, so only one of them steers) */
{ const f = coopAI; coopAI = (e, A, I, H, td, face) => f(e, A, I, H, td, face) || pushHelp(e, A, I) }
