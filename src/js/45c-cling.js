/* ===== Holding on to an edge (owner message 444) =====
   Where the ground ends over a drop that would hurt (a pit, a cliff, a roof, the end of the world) nobody just walks off it: they catch the edge
   with their hands, hang there and climb back up. Whoever runs off it catches it with some luck, or when they hold the Use button on the way
   down; whoever was thrown, or has no arm to hold on with, falls. Hanging tires: with no strength left the fingers slip. A blow lets them fall too.
     clingTry    in the air, the host: is there an edge within reach of the hands?
     clingStep   one step of hanging there: Forward or Jump climbs up, Back or Crouch lets go
     clingFig    the body, for every page (54j heliSet): palms on the edge, feet against the wall, then up and over
   e.clg: {t: how long, a: where they were, h: where the feet hang, e: the edge, n: out from the wall, b: where they come to stand, up: 0..1}.
   It goes over the wire with packCross (88). */
const CLG = {drop: 3, run: 3.9, luck: .6, reach: 1.79, out: .34, take: .28, up: 1.35, tire: [0, 11, 5.5], least: 4};
/* the edge nearest to this body that its hands can take: {e, n, b, h} or null */
function clingEdge(e) {
  const s = sizeOf(e), [x, y, z] = e.pos, v = hypot(e.vel[0], e.vel[2]), a0 = v > .2 ? atan2(-e.vel[0], -e.vel[2]) : e.yaw, top = y + 2.2 * s; let best = null;
  const at = (a, r) => surf(x + sin(a) * r, z + cos(a) * r, top), low = surf(x, z, y + .3), ok = (h, a, r) => h > y + .03 && h < top && h - low > CLG.drop && abs(at(a, r + .3) - h) < .45 && abs(at(a, r + .55) - h) < .7;
  for (let i = 0; i < 16 && !(best && best.r < .35); i++) {
    const a = a0 + (i & 1 ? 1 : -1) * ((i + 1) >> 1) * TAU / 16;
    for (const r of [.12, .3, .5, .7, .9]) { if (best && r >= best.r) break; const h = at(a, r); if (ok(h, a, r)) { best = {a, r, y: h}; break } }
  }
  if (!best) return null;
  /* the very lip of it, and the stand behind it */
  let {a, r} = best, lo = max(-.1, r - .22), hi = r; for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (at(a, m) > best.y - .35) hi = m; else lo = m } r = hi;
  /* (square to the edge: the way the ground falls away on either side of it) */
  const P = [x + sin(a) * r, z + cos(a) * r]; let nx = 0, nz = 0; for (let i = 0; i < 12; i++) { const q = i / 12 * TAU, c = sin(q), d = cos(q); if (surf(P[0] + c * .3, P[1] + d * .3, best.y + .3) < best.y - .6) { nx += c; nz += d } }
  const l = hypot(nx, nz); if (l > .5) { nx /= l; nz /= l } else { nx = -sin(a); nz = -cos(a) }
  const E_ = [P[0], best.y, P[1]], out = CLG.out * s, h = [P[0] + nx * out, best.y - CLG.reach * s, P[1] + nz * out], b = [P[0] - nx * .42, 0, P[1] - nz * .42]; b[1] = surf(b[0], b[2], best.y + .4);
  if (abs(b[1] - best.y) > .6) return null; const q = [...b]; collide(q, .25); if (hypot(q[0] - b[0], q[2] - b[2]) > .2) return null;
  if (surf(h[0], h[2], best.y - .5) > h[1] + .25) return null;   // (the slope under it holds them up: no wall to hang on)
  return {e: E_, n: [nx, 0, nz], b, h};
}
const clingCan = e => !e.mon && e.state == 'ok' && !e.clg && !e.lad && !e.seat && !e.wsw && !e.ov && !e.by && !e.hng && !(e.fl > .75) && arms(e) > 0 && e.life > 0 && !(e.clN > G.t);
function clingTry(e, I) {
  if (e.ground || !clingCan(e)) { e.clV = null; return false }
  const v = hypot(e.vel[0], e.vel[2]); if (e.clV == null) { e.clV = v; e.clL = random() < CLG.luck }
  if (e.vel[1] > .5 || I.stance > 0 && !e.offEdge) return false;
  if (!(I.use || e.ai || (e.clV < CLG.run ? 1 : e.clL))) return false;
  const q = clingEdge(e); if (!q) return false; const w = wQ(q.h[0], q.h[2]); if (w && !I.use && w.L - surf(q.h[0], q.h[2], q.e[1]) > 1.6) return false;   // (over deep water they just drop in)
  clingOn(e, q, I); return true;
}
function clingOn(e, q, I) {
  const hard = max(0, -e.vel[1] - 4) + (e.clV > CLG.run ? 1.5 : 0);
  e.clg = {...q, t: 0, a: [...e.pos], up: 0, st: I ? I.stance || 0 : 0, dn: 0}; e.vel = [0, 0, 0]; e.wv = [0, 0]; e.ground = true; e.offEdge = 0; e.fallY = null; e.landed = 0; e.clV = null; e.sf = undefined; e.liftY = null;
  e.crouch = false; e.prone = false; e.aim = false; e.use = null; e.useP = null; e.act = null; e.anim = null; e.stum = 0; e.bal = 0; e.en = max(0, e.en - 6 - hard * 3); e.dis = max(e.dis || 0, .3);
  emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .8}); emit('snd', {n: 'rustle', p: q.e, id: e.id, v: .9}); emit('snd', {n: 'gasp', p: e.pos, id: e.id, v: .6});
}
/* they let go, or are made to */
function clingOff(e, slip) {
  const C = e.clg; if (!C) return; e.clg = null; e.clN = G.t + (slip ? 9 : 1.2); e.ground = false; e.vel = [C.n[0] * .5, 0, C.n[2] * .5]; e.wv = [0, 0]; e.fallY = e.pos[1]; e.offEdge = 0; e.sf = undefined;
  if (slip) emit('snd', {n: 'scream', p: e.pos, id: e.id, v: 1});
}
/* one step; true while it has the body */
function clingStep(e, I, dt) {
  if (e.ai) I = {...IDLE, yaw: I.yaw, fw: 1};   // (AI people get straight back up)
  const C = e.clg; if (e.state != 'ok' || e.life <= 0 || e.fl > .75 || !arms(e)) { clingOff(e); return false }
  if (abs(surf(C.b[0], C.b[2], C.b[1] + .3) - C.b[1]) > .6) { clingOff(e, 1); return false }   // (what they held on to is gone)
  C.t += dt; const n = arms(e), two = n > 1 ? 1 : .55, fw = I.fw != null ? I.fw : -(I.mx * C.n[0] + I.mz * C.n[2]) || 0, old = C.up;
  if (I.stance == null || I.stance < C.st) C.st = I.stance || 0;
  if (!C.up) {
    if (C.t > CLG.least * two) { e.en = max(0, e.en - dt * CLG.tire[n]); if (e.en <= 0) { clingOff(e, 1); return false } } else e.en = max(1, e.en - dt * 2);
    if (I.stance > C.st && C.t > .3) { clingOff(e); return false }
    C.dn = fw < -.5 ? C.dn + dt : 0; if (C.dn > .45) { clingOff(e); return false }
    if (C.t > CLG.take && (fw > .3 || I.jump)) { C.up = .001; e.en = max(1, e.en - 8); emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .7}) }
  } else C.up = min(1, C.up + dt / CLG.up * two * (e.tired || e.en < 12 ? .7 : 1));
  if (old < .45 && C.up >= .45) emit('snd', {n: 'cloth', p: C.e, id: e.id, v: .6});
  clingPut(e); e.vel = [0, 0, 0]; e.wv = [0, 0]; e.walk = 0; e.ground = true; e.crouch = false; e.prone = false; e.yaw = dampA(e.yaw, atan2(-C.n[0], -C.n[2]), 12, dt);
  if (C.up >= 1) { e.clg = null; e.pos = [...C.b]; e.clS = [...C.b]; e.sf = undefined; e.getup = .25; e.land = .25; emit('snd', {n: 'step', p: e.pos, id: e.id, v: .7}) }
  return true;
}
/* where the feet are: the place everybody's page has, and what hits them goes by */
function clingPut(e) { const C = e.clg, a = smooth(0, CLG.take, C.t), y = smooth(0, .62, C.up), f = smooth(.5, 1, C.up); for (const i of [0, 1, 2]) e.pos[i] = lerp(lerp(C.a[i], C.h[i], a), C.b[i], i == 1 ? y : f) }

/* ---------- the body ---------- */
function clingFig(e) {
  const C = e.clg, k = sizeOf(e), t = T0, id = e.id % 5, yaw = atan2(-C.n[0], -C.n[2]), fw = dirY(yaw), lf = sideY(yaw), u = C.up, hang = 1 - smooth(0, .25, u), rise = smooth(0, .6, u), over = smooth(.45, 1, u), sw = (i, a) => hang * a * sin(t * 2.1 + i * 2.4 + id);
  const Y = C.e[1], F = {p: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1]}, tw = smooth(0, CLG.take, C.t), pel = add(e.pos, [0, lerp(.93, lerp(.62, .93, smooth(.72, 1, u)), smooth(.2, .6, u)) * k, 0]); pel[0] += lf[0] * sw(0, .02); pel[2] += lf[2] * sw(0, .02);
  const lean = .05 + 1.05 * smooth(.15, .5, u) * (1 - smooth(.66, .97, u)), hold = 1 - smooth(.74, .92, u), side = .21 * k;
  const ft = [0, 1].map(i => { const s = i ? -1 : 1, wall = add(pel, add(add(mul(lf, s * (.10 + sw(i, .02)) * k), mul(fw, (.06 + .10 * (i ? sin(u * 20) * .5 + .5 : cos(u * 20) * .5 + .5) * rise) * k + sw(i, .04))), [0, (i ? -.83 : -.78) * k + (i ? .32 : .18) * k * smooth(0, .3, u), 0]));
    /* the knee over the edge, then the foot, and the other after it */
    const g = [C.b[0] + lf[0] * s * .11 * k, C.b[1] + .095 * k, C.b[2] + lf[2] * s * .11 * k], w = i ? smooth(.42, .72, u) : smooth(.66, .95, u), an = mix3(wall, g, w); an[1] += .16 * k * sin(w * PI);
    return {an, d: norm(add(fw, [0, -.7 * (1 - w), 0])), k: norm(add(fw, add(mul(lf, s * .35), [0, .35, 0])))} });
  const hd = [0, 1].map(i => { const s = i ? -1 : 1, on = okL(e, i) ? 1 : 0, one = okL(e, 1 - i) ? 1 : .35, p = [C.e[0] + lf[0] * s * side * one + fw[0] * .07, Y + .035, C.e[2] + lf[2] * s * side * one + fw[2] * .07], rest = add(pel, add(add(mul(lf, s * .27 * k), mul(fw, .08 * k)), [0, -.02 * k, 0])), w = on ? hold * tw : 0;
    return {p: mix3(rest, p, w), d: norm(mix3([fw[0] * .4, -1, fw[2] * .4], [fw[0], -.12, fw[2]], w)), n: norm(mix3(mul(lf, -s), [0, -1, 0], w)), k: norm(add(mul(lf, s * .75), add(mul(fw, -.25), [0, lerp(-.5, .5, smooth(.3, .7, u)), 0]))), c: lerp(.35, .55, hang)} });
  return {F, k, pel, yaw, pitch: lean, pp: .55, roll: sw(1, .02), tw: 0, hy: .22 * hang * sin(t * .9 + id), hp: lerp(-.55, .25, smooth(0, .5, u)) * (1 - over * .8), w: tw * (1 - smooth(.9, 1, u)), ft, hd};
}
{ const f = heliFig; heliFig = e => e.clg ? clingFig(e) : f(e) }

/* ---------- over the wire ---------- */
const packCling = e => { const C = e.clg; return C && e.state == 'ok' ? [r2(C.e[0]), r2(C.e[1]), r2(C.e[2]), r2(atan2(C.n[0], C.n[2])), r2(min(C.t, 9)), r2(C.up)] : 0 };
function unpackCling(e, q) {
  if (!q) { e.clg = null; return } const n = [sin(q[3]), 0, cos(q[3])], s = sizeOf(e), o = CLG.out * s, was = e.clg && dist(e.clg.e, q) < .2 ? e.clg : null;
  if (was) { was.up = max(was.up, q[5]); was.t = max(was.t, q[4]); was.upS = q[5] > 0; return } const b = [q[0] - n[0] * .42, q[1], q[2] - n[2] * .42]; b[1] = surf(b[0], b[2], q[1] + .4);
  e.clg = {e: [q[0], q[1], q[2]], n, b, h: [q[0] + n[0] * o, q[1] - CLG.reach * s, q[2] + n[2] * o], a: [...e.pos], t: q[4], up: q[5], upS: q[5] > 0, st: 0, dn: 0};
}
/* between two messages it goes on by itself, so the climb is smooth on every page */
function clingFrame(dt) { if (!G.host) for (const e of G.ents) if (e.clg) { e.clg.t += dt; if (e.clg.upS) e.clg.up = min(.995, e.clg.up + dt / CLG.up * (arms(e) > 1 ? 1 : .55) * .95) } }

/* ---------- into the rest of the game ---------- */
/* too big for a hole: for the creatures the ground goes on over it (22h) */
const noHole = (f, k = 1) => function (...a) { const was = surf.nh, m = this && this.mon || a[0] && a[0].mon; surf.nh = m ? k : 0; try { return f.apply(this, a) } finally { surf.nh = was } };
/* walking, it goes round a pit that is in its way, close by the edge; in a leap over it */
{ const f = moveBody; moveBody = (e, wx, wz, ...a) => {
  const l = hypot(wx, wz), v = hypot(e.vel[0], e.vel[2]), H = e.mon && e.ground && l > .05 ? holeNear(e.pos[0], e.pos[2], .8) : null;
  /* running, a foot goes down the hole and it falls its whole length (owner message 447) */
  if (H && H.open && v > 3.4) { if (hypot(e.pos[0] - H.x, e.pos[2] - H.z) < H.r + .1 && e.state == 'ok' && !(e.hoT > G.t)) { e.hoT = G.t + 2.5; if (e.anim) e.anim = null; const d = [e.vel[0] / v, 0, e.vel[2] / v]; monTrip(e, d, clamp(v / 6, .9, 1.7)); emit('snd', {n: 'thud', p: [H.x, H.y, H.z], v: 1}) } }
  else if (H && H.open && e.ai) { const x = e.pos[0] - H.x, z = e.pos[2] - H.z, d = hypot(x, z) || .01, t = -(wx * x + wz * z) / (d * l); if (t > .15) { const s = wx * z - wz * x < 0 ? -1 : 1, k = smooth(.15, .5, t); wx = lerp(wx, s * z / d * l, k); wz = lerp(wz, -s * x / d * l, k) } }
  return f(e, wx, wz, ...a);
} }
monsterStep = noHole(monsterStep); Rig.prototype.update = noHole(Rig.prototype.update, 2);
/* nobody gets up from the bottom of a well */
{ const f = worldFall; worldFall = () => { f(); for (const e of G.ents) if (!e.mon && alive(e) && e.ground && !e.clg && !e.by && holeDn(e.pos) > 6) { killH(e, 'fell') } } }
{ const f = spansFx; spansFx = dt => { f(dt); if (dt > 0 && G.ents) { clingFrame(dt); domeFrame(dt) } } }
/* what walks stays inside the dome (21e), on the host and on its own page alike; and what the camera sees too */
{ const f = moveBody; moveBody = (e, ...a) => { const r = f(e, ...a); domeBody(e); return r } }
{ const f = camFor; camFor = (e, dt) => { const v = f(e, dt); if (v && v[0] && !(e.hng > 0)) domeKeep(v[0], .22, {dmO: e.dmO || 0}); return v } }
{ const f = fxHook; fxHook = e => { f(e); if (e.type == 'shot') domeShot(e.p, e.d) } }
/* hanging there is not quiet, and is no fast thing to do */
{ const f = noiseOf; noiseOf = e => e.clg ? 5 : f(e) }
{ const f = nsCanPredict; nsCanPredict = e => !e.clg && f(e) }
