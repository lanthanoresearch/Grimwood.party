/* ===== The aim dot =====
   The one piece of play UI the owner asked for: a small crisp dot where your current action will land.
   Gun: where the shot hits (shotgun: a faint ring for how wide it still counts at that distance).
   Thrown things: where the throw comes down, from the same physics the item flies with (bodyStep).
   Melee, claws and clubs: the end of your reach, or the person a blow would lock on to (the creature's aim assist).
   It turns ember orange when the action would hit someone. Hunters and the creature alike; first and third person;
   mouse, pad and touch. Drawn as a DOM element over the canvas, positioned each frame from the camera. */
const AIMD = {el: null, ring: null, x: -1, y: -1, s: 0};
function aimDotEl() {
  if (AIMD.el) return AIMD.el;
  const d = document.createElement('div'), r = document.createElement('div');
  d.id = 'aimdot'; r.id = 'aimring';
  d.style.cssText = 'position:fixed;left:0;top:0;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#ece5d6;box-shadow:0 0 0 1.25px rgba(13,9,7,.78),0 0 3px rgba(13,9,7,.5);pointer-events:none;z-index:5;opacity:0;transition:opacity .15s,background-color .12s;will-change:transform';
  r.style.cssText = 'position:fixed;left:0;top:0;border-radius:50%;border:1px solid rgba(236,229,214,.32);box-shadow:0 0 0 1px rgba(13,9,7,.25);pointer-events:none;z-index:5;opacity:0;transition:opacity .15s;will-change:transform';
  document.body.append(r, d); AIMD.el = d; AIMD.ring = r; return d;
}
/* Throwing is aim and release: hold Aim (right mouse, the aim trigger, the touch Throw button) and the dot follows the
   arc to where it will come down; let go to throw. A gun in a hunter's hands still aims down the sights instead. */
function throwAimDown() { const m = G.me; IN.thw = !!(m && m.tool && (m.mon || !(m.tool.ammo > 0)) && alive(m)) }
function throwAimUp() { if (IN.thw) { IN.thw = 0; IN.e.thr = 1 } }
const throwAiming = e => !!(IN.thw && IN.rmb && e.tool);
/* the aim the next input will carry (same as readInput) */
function aimNowDir(e) {
  if (S.fp && !e.mon) return [sin(IN.yaw) * cos(IN.pitch), sin(IN.pitch), cos(IN.yaw) * cos(IN.pitch)];
  const D = CAMV.D || aimDir(e), O = CAMV.pos, tg = madd(O, D, e.mon ? 9 : 20), eye = add(e.pos, [0, e.mon ? 2.9 : e.state == 'crawl' ? .4 : 1.45, 0]), v = sub(tg, eye);
  const y = atan2(v[0], v[2]), p = clamp(atan2(v[1], hypot(v[0], v[2])), -1.3, 1.3);
  return [sin(y) * cos(p), sin(p), cos(y) * cos(p)];
}
/* distance along a ray to the first solid thing, or null. Trunks are exact (rayTrunks, every piece of the real trunk);
   the ground and props are stepped and refined to a few cm. Shots use it too (40-sim fire), so the dot and the bullet
   stop at the same trunk */
const groundAt = p => p[1] < terrainH(p[0], p[2]) || propHit(p, 0);
function solidRay(o, d, maxT) {
  const tr = rayTrunks(o, d, maxT); if (tr != null) maxT = tr;
  /* steps: fine near props (a cell with none has none within 1.2 m of it), longer high above open ground */
  const hl = max(.05, hypot(d[0], d[2]));
  let prev = 0;
  for (let t = .4; ; ) {
    const p = madd(o, d, t), above = p[1] - terrainH(p[0], p[2]);
    if (above < 0 || propHit(p, 0)) { let a = prev, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (groundAt(madd(o, d, m))) b = m; else a = m } return b }
    if (t >= maxT) break;
    prev = t;
    t = min(maxT, t + (propsAt(p[0], p[2]).length ? .22 : min(1.1 / hl, max(.3, above * .6))));
  }
  return tr;
}
/* first solid thing along a ray: terrain, rocks/props, trunks, people. {p, t, who} */
function aimRay(o, d, maxT, skip, wide = .35) {
  let who = null, bt = maxT;
  for (const e of G.ents) {
    if (e === skip || !alive(e) || e.state == 'held') continue;
    const top = e.mon ? (e.state == 'down' ? .8 : 3.1) : e.state == 'crawl' || e.state == 'down' || e.prone ? .45 : 1.75;
    const [q, t] = raySeg(o, d, add(e.pos, [0, .15, 0]), add(e.pos, [0, top, 0]));
    if (q < (e.mon ? .75 : wide) && t > .3 && t < bt) { bt = t; who = e }
  }
  const t = solidRay(o, d, bt);
  if (t != null) return {p: madd(o, d, t), t, who: null};
  return {p: madd(o, d, bt), t: bt, who};
}
/* where a thrown thing comes down: the same integration as bodyStep (drag .9985 per 1/120 s, gravity 10.5) */
function aimArc(p0, v0, rad, by, hitsMon) {
  const p = [...p0], v = [...v0], h = 1 / 60, drag = .9985 * .9985;
  for (let i = 0; i < 300; i++) {
    for (let k = 0; k < 3; k++) v[k] *= drag; v[1] -= 10.5 * h;
    const q = [p[0] + v[0] * h, p[1] + v[1] * h, p[2] + v[2] * h];
    if (q[1] < surf(q[0], q[2], q[1] + .25) + rad) { q[1] = surf(q[0], q[2], q[1] + .25) + rad * .5; return {p: q, who: null} }
    /* trunks as they really are, the same test the flying item uses (bodyStep) */
    let tr = false; treesNear(q[0], q[2], t => { if (tr) return; const k = trunkSlice(t, q, rad); if (k && hypot(q[0] - k.c[0], q[2] - k.c[2]) < k.r + rad) tr = true }); if (tr) return {p: q, who: null};
    /* walls, fences and buildings stop it the way they stop the item (bodyStep) */
    if (structAt(q[0], q[2])) { const c = [...q]; collide(c, rad); if (c[0] != q[0] || c[2] != q[2]) return {p: q, who: null} }
    for (const e of G.ents) {
      if (e.id == by || !alive(e) || (hitsMon ? !e.mon : e.mon)) continue;
      const H = e.mon ? 3.2 : e.state == 'crawl' || e.state == 'down' ? .6 : 1.8, rd = (e.mon ? .9 : .42) + rad;
      if (q[1] > e.pos[1] - .1 && q[1] < e.pos[1] + H + .1 && hypot(q[0] - e.pos[0], q[2] - e.pos[2]) < rd) return {p: q, who: e};
    }
    p[0] = q[0]; p[1] = q[1]; p[2] = q[2];
  }
  return {p, who: null};
}
/* what your current action would hit: {p, ring (metres), who} */
function aimPoint(e) {
  const d = aimNowDir(e), t = e.tool, k = t ? t.k : null;
  if (e.mon) {
    const eye = add(e.pos, [0, 2.9, 0]);
    if (t && throwAiming(e)) {/* aiming a throw */const big = k == 'boulder', o = add(e.pos, [0, 3.1, 0]);
      return aimArc(madd(o, d, 1), add(mul(d, big ? 20 : 29), [0, big ? 3.5 : 2, 0]), big ? (t.s || .7) * .62 : (ROD[k] || [0, .1])[1], e.id, false) }
    /* claws or a club: the person it would lock on to, else the end of its reach */
    const H = monTarget(e, t ? MA.range + .4 : MA.range, MA.cone, atan2(d[0], d[2]));
    if (H) { const W = H.rig && H.rig.w; return {p: W && W.che ? [...W.che] : add(H.pos, [0, 1.2, 0]), who: H} }
    const r = aimRay(eye, d, t ? 3.4 : 3.8, e); return r;
  }
  const crawl = e.state == 'crawl';
  if (t && t.ammo > 0) {/* a gun: where the shot lands; the shotgun counts anything within .95 m of it */
    const sg = k == 'shotgun', o = add(e.pos, [0, crawl ? .4 : 1.45, 0]), r = aimRay(o, d, sg ? 26 : 70, e, sg ? .95 : .4);
    const bad = TWO[k] && (arms(e) < 2 || !!e.lt); r.ring = sg ? .95 + (bad ? .13 * r.t : 0) : bad ? .13 * r.t : 0; return r;
  }
  if (t && (useKind(e) == 'throw' || throwAiming(e))) {
    const o = add(e.pos, [0, crawl ? .5 : 1.6, 0]), sp = (arms(e) < 2 ? 10 : 15) * (1 + (strOf(e) - 1) * .73);
    return aimArc(madd(o, d, .5), add(mul(d, sp), [0, 2.2, 0]), (ROD[k] || [0, .05])[1], e.id, true);
  }
  /* swinging something, or bare hands: the end of your reach */
  const W = WPN[k || (e.lt ? e.lt.k : 'none')] || WPN.none, o = add(e.pos, [0, crawl ? .4 : 1.4, 0]);
  return aimRay(o, d, W.r, e);
}
function aimDot(dt) {
  const el = aimDotEl(), me = G.me;
  const on = me && G.phase == 'play' && !G.winner && alive(me) && !paused && me.state != 'held' && me.state != 'pinned' && me.state != 'kill' && CAMV.hx && $('how').hidden;
  if (!on) { AIMD.a = null; if (AIMD.s) { AIMD.s = 0; el.style.opacity = 0; AIMD.ring.style.opacity = 0 } return }
  /* phones (low quality) work out the target every other frame; the smoothing below hides it */
  const lo = typeof QUAL == 'object' && Q === QUAL.low, a = lo && (AIMD.n = (AIMD.n || 0) + 1) & 1 && AIMD.a ? AIMD.a : (AIMD.a = aimPoint(me));
  const v = sub(a.p, CAMV.pos), z = dot(v, CAMV.D);
  if (z < .2) { el.style.opacity = 0; AIMD.ring.style.opacity = 0; AIMD.s = 0; return }
  const W = canvas.clientWidth, H = canvas.clientHeight;
  const x = (dot(v, CAMV.rt) / (z * CAMV.hx) * .5 + .5) * W, y = (.5 - dot(v, CAMV.up) / (z * CAMV.hy) * .5) * H;
  /* a little smoothing so it glides instead of jittering; it snaps across big jumps */
  const k = AIMD.s && hypot(x - AIMD.x, y - AIMD.y) < 60 ? 1 - exp(-28 * dt) : 1;
  AIMD.x = lerp(AIMD.x, x, k); AIMD.y = lerp(AIMD.y, y, k); AIMD.s = 1;
  el.style.transform = `translate(${AIMD.x.toFixed(1)}px,${AIMD.y.toFixed(1)}px)`; el.style.opacity = .92;
  const hot = !!a.who && a.who.mon != me.mon; el.style.backgroundColor = hot ? '#e8692b' : '#ece5d6';
  const rp = a.ring ? a.ring / (z * CAMV.hy) * .5 * H : 0;
  if (rp > 5) { const R = AIMD.ring; R.style.width = R.style.height = (rp * 2).toFixed(1) + 'px'; R.style.marginLeft = R.style.marginTop = (-rp).toFixed(1) + 'px'; R.style.transform = el.style.transform; R.style.opacity = 1 }
  else AIMD.ring.style.opacity = 0;
}
