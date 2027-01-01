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
    RV.top = max(6, T_[1] - f[1] - 9.5); RV.y = rideSide(f, y, hd.map(v => v / hl), RV.top, sl > .5 ? sm.map(v => v / sl) : [0, 0]); const o = [sin(RV.y), 0, cos(RV.y)], c = madd(f, o, RV.len); RV.base = [c[0], max(terrainH(c[0], c[2]) + .8, f[1] + 1.1), c[2]]; RV.cam = null;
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
  const s = me.out ? H ? heliW(H, [.8, -.4, .2]) : add(RV.cam || RV.base, RV.D ? mul(RV.D, 20) : [0, 10, 5]) : add(me.pos, [0, 1.15 + .5 * smooth(0, 3, me.pos[1] - RV.f[1]), 0]), up = me.pos[1] - RV.f[1];
  if (!me.out) RV.dy = damp(RV.dy, clamp(up - .25, 0, max(0, RV.free - .8)), 5, dt);
  const cam = add(RV.base, [0, RV.dy, 0]), D = norm(sub(s, cam)); RV.D = RV.D && RV.cam ? norm(mix3(RV.D, D, 1 - exp(-7 * dt))) : D; RV.cam = cam;
  const far = dist(s, cam); RV.fov = lerp(.52, .30, smooth(6, 34, far));
  for (const q of G.ents) q.fpv = 0; CAMV.hide = null; CAMV.nearR = 2.4; OC.on = 0; if (!me.out) CAMV.see = {p: [...s, 1.7], k: [.4, 0, RV.f[1] + .3], lie: null, meter: 0};   // (the branches between part)
  const others = specList().some(e => e !== me && !e.mon && alive(e)); skipBtn(!me.out && !RV.skip && T0 - RV.t0 > .8/* (a button that was down already does not skip it) */ && (solo() || others) && !paused, () => { if (G.host && solo()) heliHurry(me); else RV.skip = 1 });
  const fade = me.out && !last ? smooth(RV.end, RV.end - .6, G.t) : smooth(0, .3, T0 - RV.t0) * .7 + .3;
  return {cam, D: RV.D, fov: RV.fov, fade};
}
/* (the button goes when the ride is over, however it ended) */
function heliSkipOff() { if (RV.btn && !heliOwn() && G.phase == 'play') { RV.btn = 0; skipBtn(false) } else if (heliOwn()) RV.btn = 1 }
