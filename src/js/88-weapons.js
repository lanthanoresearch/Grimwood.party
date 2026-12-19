/* ===== Weapons: true aim, real blows, guns that shoot, ammo from other guns =====
   One idea runs through all of it: the aim dot (87-aim-dot) is the truth. Whatever you do lands on the dot.
   - huntAimAt: where a hunter's next action goes. The third-person camera sits behind and to the right of the head,
     so aiming "straight ahead" from the head would miss what the middle of the screen covers. Instead the camera's ray
     is followed to the first solid thing or person past your own head, and the action is aimed from your eyes at that
     point (a blow: at the point of that ray that is exactly arm-and-weapon's length from your eyes, so the swing and its
     dot always sit on the middle of the screen). The point travels in the input (I.at), so the host aims at exactly
     what the player's screen showed.
   - strikeAt: a blow hits whatever its path passes through: the weapon's reach along the aim, against real body
     capsules (people by limb, the creature's bulk), not through a trunk. The dot asks the same question.
   - fire: guns shoot from the eyes' sight line, the flash and smoke leave the real muzzle; the shotgun throws nine
     pellets in a real pattern (2.6 cm of spread per metre) and every pellet counts on its own.
   - swingKeys: the shape of a swing in the aim's own frame, so a chop goes down at someone on the ground and a fork
     thrusts up at something on a trunk; and which way an edge faces as it moves (an axe hits with its edge). */

/* where actions start: the eyes, as the body is now (standing, crouched, lying or crawling) */
function aimEye(e) {
  if (e.mon) return add(e.pos, [0, 2.9, 0]);
  const ht = (e.ap && e.ap.h) || 1, cr = (e.rig && e.rig.crouch) || 0;
  const low = e.state == 'crawl' || e.state == 'down' || e.prone;
  return add(e.pos, [0, low ? .42 : (1.58 - .4 * cr) * ht, 0]);
}
/* how far a blow reaches with what is in your hands right now, or 0 when the next action is a shot or a throw */
function blowReach(e) {
  if (e.mon) return 0;
  const t = e.tool;
  if (t && (t.ammo > 0 || t.k == 'rock' || throwAiming(e))) return 0;
  return (WPN[t ? t.k : e.lt ? e.lt.k : 'none'] || WPN.none).r;
}
const HAIM = {k: '', p: null};
function huntAimAt(e, O, D) {
  const reach = blowReach(e), eye = aimEye(e);
  const k = O.map(v => v.toFixed(3)).join() + D.map(v => v.toFixed(4)).join() + eye.map(v => v.toFixed(2)).join() + reach + e.id;
  if (HAIM.k == k) return HAIM.p;
  /* start the ray beside your own head: what is between the camera and you is not what you aim at */
  const t0 = max(.15, dot(sub(eye, O), D) - .3);
  const r = aimRay(madd(O, D, t0), D, reach ? reach + 2.5 : 90, e, .3);
  let p = r.p;
  if (reach && dist(p, eye) > reach) {
    /* nothing in reach under the middle of the screen: aim at the ray where it is exactly the reach from the eyes */
    const w = sub(O, eye), b = dot(w, D), c = dot(w, w) - reach * reach, q = b * b - c;
    p = q > 0 ? madd(O, D, -b + sqrt(q)) : madd(eye, norm(sub(p, eye)), reach);
  }
  /* never behind or right on top of the eyes (the camera pressed into a wall) */
  if (dot(sub(p, eye), D) < .35) p = madd(eye, D, reach || 20);
  HAIM.k = k; HAIM.p = p; return p;
}
/* the direction of the action the sim is doing now: at the point the player's screen showed, from this body's eyes */
function aimDirOf(e) {
  const a = aimDir(e);
  if (e.mon || !e.aimP) return a;
  const v = sub(e.aimP, aimEye(e)), L = len(v);
  if (!(L > .3)) return a;
  const d = mul(v, 1 / L);
  /* a stale or odd point (a net hiccup) never swings the aim away from where the body looks */
  return dot(d, a) > .8 ? d : a;
}
/* a direction within a cone of half-angle s around d (uniform over the disc) */
function jitterDir(d, s) {
  if (s <= 0) return d;
  const x = norm(cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), y = cross(x, d), a = random() * TAU, r = sqrt(random()) * s;
  return norm(add(d, add(mul(x, cos(a) * r), mul(y, sin(a) * r))));
}

/* ---------- blows ---------- */
/* body capsules [a, b, radius] for anything a blow or a pellet can hit */
function bodyCaps(h) {
  const W = h.rig && h.rig.w;
  if (h.mon) {
    if (W && W.pel && W.hea) return [['torso', W.pel, W.che, .62], ['head', W.che, W.hea, .48]];
    return [['torso', add(h.pos, [0, .5, 0]), add(h.pos, h.state == 'down' ? [sin(h.yaw) * 2, .4, cos(h.yaw) * 2] : [0, 3.1, 0]), .62]];
  }
  if (!W || !W.hea) return [['torso', add(h.pos, [0, .2, 0]), add(h.pos, [0, 1.5, 0]), .22]];
  const out = [];
  for (const [n, a, c] of PARTS) {
    if (typeof n == 'number' && !h.limb[n]) continue;
    out.push([n, W[a], n == 'head' ? madd(W[c], sub(W[c], W[a]), 1.2) : W[c], n == 'head' ? .13 : n == 'torso' ? .19 : .09]);
  }
  return out;
}
/* closest approach of the segment o..o+d*L to a capsule: [gap to its surface, t along the segment] */
function segCap(o, d, L, a, b, r) {
  let best = 9, bt = 0;
  for (let i = 0; i <= 6; i++) {
    const p = mix3(a, b, i / 6), t = clamp(dot(sub(p, o), d), 0, L), q = dist(madd(o, d, t), p);
    if (q < best) { best = q; bt = t }
  }
  return [best - r, bt];
}
/* how wide the striking part sweeps: a chop or a swung bar covers a hand's width either side; a thrust or a fist less */
const BLOW_W = {axe: .2, bar: .18, stick: .2, torch: .18, flash: .12, fork: .12, shotgun: .16, revolver: .1, rock: .1, none: .1, tq: .08};
/* what a blow from o along d would hit: {who, p, t, part} or {p, t} at the end of the reach (or a trunk/ground) */
function strikeAt(e, o, d, k) {
  const W = WPN[k] || WPN.none, R = W.r, wd = BLOW_W[k] ?? .14;
  const wall = solidRay(o, d, R), Lm = wall ?? R;
  let best = null;
  for (const h of G.ents) {
    if (h === e || !alive(h) || h.kst || (!h.mon && (h.state == 'held' || h.state == 'pinned'))) continue;
    if (!h.mon && (!ffOn() || e.ai && !e.human)) continue;
    if (dist2(h.pos, e.pos) > R + 3.5 || abs(h.pos[1] - e.pos[1]) > 5) continue;
    for (const [part, a, b, r] of bodyCaps(h)) {
      const [g, t] = segCap(o, d, Lm + .05, a, b, r);
      /* the creature's bulk is always first in line: a blow at it never lands on a hunter behind it */
      if (g < wd && (!best || t + (h.mon ? -.6 : 0) < best.t + (best.who.mon ? -.6 : 0))) best = {who: h, part, t, p: madd(o, d, t)};
    }
  }
  if (best) return best;
  /* a generous second look for the creature: anything of its body within the reach and 25 degrees of the aim */
  for (const m of monsters()) {
    if (!alive(m) || dist2(m.pos, e.pos) > R + 3) continue;
    for (const [part, a, b, r] of bodyCaps(m)) for (let i = 0; i <= 6; i++) {
      const p = mix3(a, b, i / 6), v = sub(p, o), l = len(v) - r;
      if (l < R && dot(norm(v), d) > .9 && (wall == null || l < wall)) return {who: m, part, t: max(.2, l), p: madd(o, norm(v), max(.2, l))};
    }
  }
  return {p: madd(o, d, Lm), t: Lm, who: null};
}
/* the blow lands (40-sim: at about a third of the swing) */
function melee(e) {
  const t = e.tool, k = t ? t.k : e.lt ? e.lt.k : 'none', W = WPN[k] || WPN.none, bad = e.anim.bad;
  /* a two-handed tool held in one hand wobbles: now and then the blow glances off */
  if (bad && random() < .3) { emit('snd', {n: 'whoosh', p: e.pos, v: .4}); return }
  const o = aimEye(e), d = aimDirOf(e), s = strikeAt(e, o, d, k), H = s.who;
  if (!H) return;
  const unlit = W.fire && !(e.lt && e.lt.lit);
  const hard = k == 'fork' || k == 'axe' ? 'stab' : 'thud';
  if (H.mon) {
    hurtMon(H, W.d * strOf(e) * (bad ? .45 : 1) * (unlit ? .4 : 1) * (.85 + random() * .3) * (s.part == 'head' ? 1.25 : 1), e, k);
    emit('snd', {n: hard, p: s.p});
  } else {
    friendly(e, H); H.killer = e.id;
    /* pushed the way the blow travels, never harder than a solid shove */
    const f = norm([d[0], 0, d[2]]); H.fallK = mul(f, 1.6);
    emit('snd', {n: hard, p: s.p});
    blowTo(H, W.d * 1.25 * strOf(e) * (bad ? .5 : 1) * (unlit ? .5 : 1) * (s.part == 'head' ? 1.4 : 1), e, 'm_' + k);
    if (alive(H) && typeof s.part == 'number' && (k == 'axe' || k == 'bar') && random() < .5) breakLimb(H, s.part);
  }
  /* a branch breaks after a few good blows */
  if (k == 'stick' && t) { t.use = (t.use || 0) + 1; if (t.use >= 4) { e.tool = null; refreshHold(e); emit('snd', {n: 'snap', p: e.pos}) } }
}
/* the shape of a swing in the aim's own frame: wind up, strike along the aim, follow through.
   v = [left, up, forward] in that frame (sg: +1 left hand, -1 right hand). Returns the targets for the hand, the grip
   direction at each, and edge(g): which way the edge (an axe's blade, a crowbar's hook) faces for a handle along g:
   along the swing's travel, so it always leads. */
/* when each blow winds up (w0) and strikes (s0..s1), seconds into the swing: a fist is quick, an axe takes a long
   wind-up over the shoulder and comes down fast. The blow lands two thirds of the way through the strike (blowAt). */
const SWING_T = {none: [.12, .14, .24], flash: [.16, .17, .28], fork: [.22, .24, .36], shotgun: [.2, .21, .33], revolver: [.16, .17, .28], axe: [.34, .36, .48], bar: [.22, .24, .37], stick: [.2, .22, .34], torch: [.2, .22, .35]};
const swingT = k => SWING_T[k] || [.22, .24, .38];
/* the breath a blow costs: the weight of the thing and how much of the body goes into it */
const BLOW_EN = {none: 4, flash: 4, torch: 5, revolver: 5, stick: 6, bar: 8, shotgun: 8, fork: 9, axe: 12, tq: 3};
function blowCost(e) { const t = e.tool; return BLOW_EN[t ? t.k : e.lt ? e.lt.k : 'none'] ?? 7 }
function blowAt(e) { const t = e.tool, T = swingT(t ? t.k : e.lt ? e.lt.k : 'none'); return T[1] + (T[2] - T[1]) * .65 }
function swingKeys(k, sg, che, yaw, pitch) {
  const D = [sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)], L = [cos(yaw), 0, -sin(yaw)], U = cross(D, L);
  const F = v => add(che, add(add(mul(L, v[0]), mul(U, v[1])), mul(D, v[2])));
  let w, s, wg, sgp;
  const [w0, s0, s1] = swingT(k);
  if (k == 'none') {
    /* a punch: the fist comes back by the cheek, then straight out along the aim */
    w = F([sg * .16, .06, .02]); s = F([sg * .04, .02, .6]); wg = norm(add(D, mul(U, .6))); sgp = D;
  } else if (k == 'fork' || k == 'shotgun' || k == 'revolver' || k == 'flash') {
    /* a thrust: draw back along the aim, then drive it out along the aim */
    w = F([sg * .22, -.04, -.16]); s = F([sg * .05, -.02, .64]); wg = D; sgp = D;
  } else if (k == 'axe') {
    /* a chop: up over the shoulder, down through the aim */
    w = F([sg * .3, .44, -.06]); s = F([-sg * .04, -.16, .56]); wg = norm(add(mul(U, .85), mul(D, -.5))); sgp = norm(add(D, mul(U, -.5)));
  } else {
    /* a swing: back past the shoulder, across and down through the aim */
    w = F([sg * .4, .3, -.12]); s = F([-sg * .14, -.08, .54]); wg = norm(add(U, mul(D, -.5))); sgp = norm(add(D, mul(L, -sg * .5)));
  }
  const sh = F([sg * .17, .12, 0]), N = norm(cross(sub(w, sh), sub(s, sh)));
  const thrust = k == 'fork' || k == 'shotgun' || k == 'revolver' || k == 'flash' || k == 'none';
  return {w0, s0, s1, wt: w, st: s, wg, sg: sgp,
    /* a thrust keeps its flat side level (tines across, sights up); a swing turns its edge into the travel */
    edge: g => { const x = thrust ? U : cross(N, g); return len(x) > .05 ? norm(x) : null }};
}

/* ---------- guns ---------- */
const GUN = {shotgun: {cap: 2, reload: 2.1, n: 9, cone: .026, range: 40, mon: 23, ppl: 13}, revolver: {cap: 6, reload: 3.2, n: 1, cone: .0025, range: 80, mon: 105, ppl: 78}};
/* where the barrel ends, from the hand that holds it */
function muzzleOf(e) {
  const W = e.rig && e.rig.w, t = e.tool; if (!W || !t) return null;
  const s = e.hold && e.hold[1] && e.hold[1].r == 'tool' ? 'R' : 'L', h = W['ha' + s], g = W['gr' + s];
  return h && g ? madd(h, g, t.k == 'shotgun' ? .74 : .22) : null;
}
/* the first thing one pellet or bullet meets: {t, m (creature), h (person), part} */
function pelletHit(e, o, d, range) {
  let bt = solidRay(o, d, range) ?? range, hit = null;
  for (const m of monsters()) {
    if (!alive(m) || dist(m.pos, o) > bt + 4) continue;
    for (const [part, a, b, r] of bodyCaps(m)) { const [q, t] = raySeg(o, d, a, b); if (q < r && t < bt + .2 && t > .1) { bt = t; hit = {m, part} } }
  }
  if (ffOn()) { const p = shotHit(e, o, d, bt, false); if (p) { bt = p.t; hit = {h: p.h, part: p.part} } }
  return {t: bt, ...(hit || {})};
}
function fire(e) {
  const t = e.tool, sg = t.k == 'shotgun', G_ = GUN[t.k] || GUN.revolver;
  /* both barrels (every chamber) fired: it has to be loaded first */
  if ((t.sh || 0) >= G_.cap) { reloadStart(e); return }
  t.ammo--; t.sh = (t.sh || 0) + 1; t.dry = 0;
  e.cd = sg ? 1.1 : .75; e.anim = {n: 'shot', t: 0, len: .5}; e.yaw = e.look; e.aim = true;
  /* the barrels are empty and there are rounds in the pocket: load once the gun has come down from the shot */
  if (t.sh >= G_.cap && t.ammo > 0) e.rlq = G.t + .45;
  if (t.ammo == 0 && e === G.me) say(sg ? 'That was your last shell.' : 'That was your last round.', 2);
  const bad = TWO[t.k] && (arms(e) < 2 || !!e.lt), mv = hypot(e.vel[0], e.vel[2]) > .5;
  const o = aimEye(e), aim = jitterDir(aimDirOf(e), (bad ? .06 : .004) + (mv ? .012 : 0));
  const mz = muzzleOf(e) || madd(o, aim, .7);
  const hitM = new Map(), hitH = new Map(), ends = [];
  for (let i = 0; i < G_.n; i++) {
    const d = jitterDir(aim, G_.cone), r = pelletHit(e, o, d, G_.range), fall = sg ? clamp(1.25 - r.t / 24, .25, 1) : 1;
    if (r.m) { const q = hitM.get(r.m) || {d: 0}; q.d += G_.mon * fall; hitM.set(r.m, q) }
    else if (r.h) { const q = hitH.get(r.h) || {d: 0, parts: {}, t: r.t}; q.d += G_.ppl * (sg ? clamp(1.3 - r.t / 20, .2, 1) : 1); q.parts[r.part] = (q.parts[r.part] || 0) + 1; q.t = min(q.t, r.t); hitH.set(r.h, q) }
    if (r.t < G_.range - .01) ends.push([...madd(o, d, r.t).map(v => round(v * 100) / 100), r.m ? 1 : r.h ? 2 : 0]);
  }
  emit('shot', {p: mz, d: aim, sg, id: e.id, e: ends});
  for (const [m, q] of hitM) hurtMon(m, q.d, e, t.k);
  for (const [h, q] of hitH) {
    friendly(e, h);
    /* the part most of it went into; a head takes two pellets (or the bullet) to count as a head shot */
    const ps = Object.entries(q.parts).sort((a, b) => b[1] - a[1]); let part = ps[0][0];
    if (q.parts.head && (q.parts.head >= 2 || !sg)) part = 'head';
    part = /^\d$/.test(part) ? +part : part;
    shotPerson(h, part, q.d, e, sg && q.t < 6);
  }
  G.lastShot = {p: [...e.pos], t: G.t};
}
/* the shot as seen and heard: dust where the pellets strike the ground or a trunk (blood is the hit's own) */
function shotFx(ev) {
  if (!ev.e) return;
  for (const [x, y, z, k] of ev.e) {
    if (k) continue;
    const p = [x, y, z], v = norm(sub(ev.p, p));
    for (let i = 0; i < 3; i++) part({p: madd(p, v, .05), v: madd([(random() - .5) * .5, .3 + random() * .5, (random() - .5) * .5], v, .6), life: .8 + random() * .5, s: .07 + random() * .05, gr: .7, t: 3, c: [.05, .045, .04, .45]});
    for (let i = 0; i < 4; i++) part({p: madd(p, v, .04), v: madd([(random() - .5) * 2.2, 1 + random() * 2, (random() - .5) * 2.2], v, 1.2), g: 9, life: .45, s: .012, t: 4, c: [.03, .025, .02, 1]});
  }
}
{ const f0 = fxHook; fxHook = e => { f0(e); if (e.type == 'shot') shotFx(e) } }

/* ---------- ammo ---------- */
/* a gun of the kind you carry: its rounds go in your pocket, the empty gun stays where it lies */
const ROUNDS = {shotgun: ['shell', 'shells'], revolver: ['round', 'rounds']};
function ammoFrom(e, it) { return !e.mon && e.tool && it && it.k == e.tool.k && ROUNDS[it.k] && it.ammo > 0 && arms(e) > 0 }
function takeAmmo(e, it) {
  if (!ammoFrom(e, it)) return;
  const n = it.ammo; e.tool.ammo = (e.tool.ammo || 0) + n; e.tool.dry = 0; it.ammo = 0; itemDirty(it);
  emit('snd', {n: 'click', p: e.pos}); emit('snd', {n: 'pick', p: e.pos});
  if (e === G.me) say('Took ' + n + ' ' + ROUNDS[it.k][n == 1 ? 0 : 1] + '.', 1.6);
}
/* ---------- loading ----------
   A double-barrelled shotgun holds two shells, the revolver six. Once they are spent and there are more in the
   pocket, the gun comes down and is loaded (a few seconds, walking slowly; a hit interrupts it and it starts again). */
function reloadStart(e) {
  const t = e.tool, G_ = t && GUN[t.k];
  if (!G_ || !(t.ammo > 0) || e.act || e.use || !arms(e)) return;
  e.act = {k: 'reload', t: 0, len: G_.reload, w: e.hold && e.hold[1] && e.hold[1].r == 'tool' ? 1 : 0};
  e.aim = false; emit('snd', {n: 'click', p: e.pos, v: .7});
}
/* every frame a person can use their hands: load when due, finish a load, take rounds from guns underfoot */
function gunStep(e) {
  ammoWalk(e);
  const t = e.tool, G_ = t && GUN[t.k]; if (!G_) return;
  const A = e.act;
  if (A && A.k == 'reload') {
    /* the rounds go in one by one; the last one shuts it */
    const n = A.len > 2.6 ? 3 : 2, ph = floor(clamp((A.t / A.len - .16) / .66) * n + .6);
    if (ph > (A.ph || 0)) { A.ph = ph; emit('snd', {n: 'pick', p: e.pos, v: .45}) }
    if (A.t >= A.len * .93 && !A.done) { A.done = 1; t.sh = 0; emit('snd', {n: 'click', p: e.pos, v: .9}) }
    return;
  }
  if ((t.sh || 0) >= G_.cap && t.ammo > 0 && G.t >= (e.rlq || 0) && e.cd <= .05 && (e.state == 'ok' || e.state == 'crawl')) reloadStart(e);
}
/* walking over it is enough */
function ammoWalk(e) {
  if (!e.tool || !ROUNDS[e.tool.k] || e.state != 'ok' && e.state != 'crawl') return;
  for (const it of G.items) if (!it.fly && it.k == e.tool.k && it.ammo > 0 && dist2(it.p, e.pos) < .75 && abs(it.p[1] - e.pos[1]) < 1.2) { takeAmmo(e, it); break }
}

/* ---------- an empty gun ----------
   The first pull after the last round: the hammer falls on nothing, a dry click and "Empty". From then on Use swings it
   as a club (the stock or the butt) until it has rounds again. */
function dryFire(e) {
  const t = e.tool;
  if (!t || !ROUNDS[t.k] || t.ammo > 0 || t.dry) return false;
  t.dry = 1; e.cd = .45; e.anim = {n: 'shot', t: 0, len: .3, dry: 1}; e.yaw = e.look;
  emit('snd', {n: 'click', p: e.pos, v: .8});
  if (e === G.me) say('Empty.', 1.4);
  return true;
}
