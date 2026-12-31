/* ===== Main menu stage =====
   The dark woods by a lamp post. Your person stands in its pool of light holding what they start with
   (a torch is lit). Something walks back and forth between the trees far behind, mostly in shadow, and
   now and then stops and opens its eyes. The camera glides between framings (the menu, then close-ups for
   the character screen) on springs, so every move starts and ends softly. */
const MF = {t: 11, off: false, i: 0};                    // lamp flicker (read by the world lights in 85)
const MENU = {
  mode: 'home',            // 'home' or 'cust'
  view: 'home',            // which framing the camera is heading for
  F: null, V: {},          // current framing values and their spring velocities
  spin: 0, spinT: 0, drag: null,
  hot: 0, hotT: 0, rect: null,
  swap: null, wipe: null, ghost: null,
  mon: null, free: null, freeT: 0,
  dof: 0,
};
let menuYaw0 = 0;
IN.spin = 0;
const menuChar = () => G.phase == 'menu' ? G.ents[1] : null;
const menuMon = () => G.phase == 'menu' ? G.ents[0] : null;
/* a point in the lamp's own frame: +z runs from the lamp toward the camera */
const menuAt = (x, z) => { const [X, Z] = toW(menuR, x, z); return [X, terrainH(X, Z), Z] };

function menuScene() {
  RS.T = null; G.phase = 'menu'; G.me = null; G.setup = null; G.humans = 0; G.winner = null;
  loadWorld('DUSK7');
  menuR = REGL.filter(r => r.t == 'lamp').sort((a, b) => hypot(a.x, a.z) - hypot(b.x, b.z))[0];
  const c = mkHunter({id: 98, ap: ME.ap, name: '', show: 1 /* drawn as from close by, wherever the camera stands (12-human) */});
  c.pos = menuAt(-1.0, 3.0); menuYaw0 = menuR.yaw + .12; c.yaw = c.look = menuYaw0;
  menuEquip(c, c.ap.st, true);
  const m = mkMonster({id: 99, pos: menuAt(-9, -16), yaw: menuR.yaw});
  m.eye = 0;
  G.ents = [m, c]; G.gibs = [];
  MENU.swap = MENU.wipe = MENU.ghost = null; MENU.F = null; MENU.spin = MENU.spinT = 0; IN.spin = 0;
  if (MENU.mode == 'cust') { loPopClose(); MENU.mode = 'home'; MENU.view = 'home'; $('cust').hidden = true; $('mHome').hidden = false; $('menu').classList.remove('cz') }
  MENU.mon = {st: 'walk', t: 0, from: menuAt(-9, -16), to: menuAt(8, -15), eyes: 0, wait: 0, n: 0};
  menuSync();
}

/* ---------- what is in their hands ---------- */
const KIT_OF_ST = st => START_KIT[st] || 'none';
function menuEquip(c, st, now) {
  const k = KIT_OF_ST(st);
  c.lt = k == 'torch' ? {id: 9001, k: 'torch', fuel: TORCH_T, lit: now ? 1 : 0} : k == 'flashlight' ? {id: 9001, k: 'flash', fuel: FLASH_T, lit: 1} : null;
  /* (a heat decoy starts on the belt, as it does in the woods: 39b giveStartKit) */
  c.tool = k != 'torch' && k != 'flashlight' && k != 'none' && k != 'decoy' ? {id: 9002, k, ...(GUNS[k] ? {ammo: 0} : {})} : null;
  /* head gear you start with shows on the head too */
  menuHeadGear(c);
  refreshHold(c);
}
function menuHeadGear(c) { const A = c.ap || ME.ap; headGearOf(c, A); /* and what is on the belt */c.pk = {...(c.pk || {}), tq: A.so == 1 ? 1 : 0, med: A.so == 2 ? 1 : 0, fkit: A.so == 3 ? MKF.kit : 0, walkie: A.so == 4 ? 1 : 0, fg: A.bo == 1 ? FLG.n : undefined, hf: A.bo == 2 ? HFL.max : 0}; c.hip = (A.bo | 0) == 3 || (KIT_OF_ST(A.st) == 'decoy') ? [{id: 46000, k: 'decoy'}] : (A.bo | 0) == 4 ? [{id: 46100, k: 'map'}] : [] }
const handOf = (c, k) => k == 'torch' || k == 'flashlight' ? 0 : k == 'none' ? -1 : 1;
/* hand to the hip, let go, take the next thing, bring it up; a torch is lit once it is up */
function menuSwapKit(st) {
  const c = menuChar(); if (!c) return;
  const from = c.lt ? (c.lt.k == 'flash' ? 'flashlight' : 'torch') : c.tool ? c.tool.k : 'none', to = KIT_OF_ST(st);
  if (from == to) return;
  MENU.swap = {st, from, to, stage: from == 'none' ? 1 : 0, t: 0, done: false};
}
function swapTick(c, dt) {
  const s = MENU.swap; if (!s) return;
  const L = .8, hand = s.stage == 0 ? handOf(c, s.from) : handOf(c, s.to);
  if (hand < 0) { s.stage++; s.t = 0; if (s.stage > 1) { MENU.swap = null; c.act = null } return }
  s.t += dt;
  const W = c.rig.w, sd = hand ? 'R' : 'L';
  if (W && W.pel) {
    /* the hip on that side, a little out and back: where things go on a belt */
    const hip = W['hi' + sd] || c.pos, fw = [sin(c.yaw), 0, cos(c.yaw)], lf = [cos(c.yaw), 0, -sin(c.yaw)];
    c.useP = add(hip, add(mul(lf, (hand ? -1 : 1) * .16), add(mul(fw, -.06), [0, .02, 0])));
  }
  c.act = {k: 'take', t: s.t, len: L, w: hand, y: 1};
  if (s.t > L * .48 && !s.mid) {
    s.mid = 1;
    if (s.stage == 0) { c.lt = null; c.tool = null; refreshHold(c); c.rig.fcSet && c.rig.fcSet(hand, 0, .25) }
    else { menuEquip(c, s.st, false); c.rig.fcSet && c.rig.fcSet(hand, 1, .35); sfx('pick', c.pos, .5) }
  }
  if (s.t >= L) {
    if (s.stage == 1 && c.lt && !c.lt.lit) { c.lt.lit = 1; FX.lights.push({p: add(c.pos, [0, 1.3, 0]), c: [30, 14, 4], r: 10, t: .18}) }
    s.stage++; s.t = 0; s.mid = 0;
    if (s.stage > 1 || handOf(c, s.to) < 0) { MENU.swap = null; c.act = null; c.useP = null }
  }
}

/* ---------- clothes change with a wipe: the new look is revealed from the head down ---------- */
function menuWipe(oldAp) {
  const c = menuChar(); if (!c) return;
  const g = {gib: 'wipe', rest: 1, show: 1, rig: c.rig, ap: {...oldAp}, pos: c.pos, state: 'ok', mon: false, part: [-1, 2, .035, 0], cut: c.cut};
  if (MENU.ghost) G.gibs = G.gibs.filter(x => x !== MENU.ghost);
  MENU.ghost = g; G.gibs.push(g);
  MENU.wipe = {t: 0};
}
function wipeTick(c, dt) {
  const w = MENU.wipe; if (!w) { c.part = null; return }
  /* the new clothes are still being made: the old ones stay on till then (not for ever, should something never get ready) */
  if (!w.t && !dressed(wornAp(c.ap)) && (w.wait = (w.wait || 0) + dt) < 8) { c.part = [1, 9, .035, 0]; if (MENU.ghost) { MENU.ghost.part = null; MENU.ghost.pos = c.pos } return }
  w.t += dt;
  const T = .62, u = clamp(w.t / T), y = lerp(2.02, -.06, u * u * (3 - 2 * u));
  c.part = [1, y, .035, 0];
  if (MENU.ghost) { MENU.ghost.part = [-1, y, .035, 0]; MENU.ghost.pos = c.pos }
  /* threads of light along the seam */
  const h = sizeOf(c), sy = c.pos[1] + y * h;
  for (let i = 0; i < 3; i++) {
    const a = random() * TAU, r = .14 + random() * .14;
    part({p: [c.pos[0] + cos(a) * r, sy, c.pos[2] + sin(a) * r], v: [cos(a) * .25, .25 + random() * .35, sin(a) * .25], g: -.2, life: .3 + random() * .3, s: .004 + random() * .005, t: 2, c: [5, 3.6, 2.2, 1]});
  }
  if (u >= 1) { MENU.wipe = null; c.part = null; G.gibs = G.gibs.filter(x => x !== MENU.ghost); MENU.ghost = null }
}

/* ---------- the thing between the trees ---------- */
function monTick(m, cam, dt) {
  const s = MENU.mon; if (!s || !m) return;
  s.t += dt;
  if (s.st == 'walk') {
    const d = sub(s.to, m.pos); d[1] = 0; const L = hypot(d[0], d[2]);
    const sp = 1.05;
    if (L < .6) { s.st = 'wait'; s.t = 0; s.wait = 3 + random() * 4; s.eyes = random() < .65 ? 1 : 0; m.vel = [0, 0, 0] }
    else {
      const v = mul(d, sp / L); m.vel = [v[0], 0, v[2]];
      m.pos = madd(m.pos, m.vel, dt); m.pos[1] = terrainH(m.pos[0], m.pos[2]);
      m.yaw = dampA(m.yaw, atan2(v[0], v[2]), 3, dt); m.look = m.yaw;
    }
    m.eye = damp(m.eye || 0, 0, 3, dt);
  } else {
    m.vel = [0, 0, 0];
    /* stops, turns to look at you; sometimes the eyes open */
    const toCam = atan2(cam[0] - m.pos[0], cam[2] - m.pos[2]);
    m.look = dampA(m.look ?? m.yaw, toCam, 1.6, dt); m.yaw = dampA(m.yaw, toCam, .8, dt);
    const open = s.eyes && s.t > .8 && s.t < s.wait - .7;
    const blink = frac(s.t * .37) > .96 ? 0 : 1;
    m.eye = damp(m.eye || 0, open ? .55 * blink : 0, open ? 2.2 : 5, dt);
    /* the lamp stutters while it looks at you */
    if (open && random() < dt * .7) { MF.off = true; MF.t = .08 + random() * .12 }
    if (s.t > s.wait) {
      s.st = 'walk'; s.t = 0; s.n++;
      const side = m.pos[0] - menuAt(0, 0)[0];
      const x = (s.n % 2 ? 1 : -1) * (6 + random() * 5), z = -13 - random() * 7;
      s.to = menuAt(x, z);
    }
  }
  MF.t -= dt; if (MF.t < 0 && MF.off) MF.off = false;
}

/* ---------- camera framings ---------- */
/* y: aim height (m, scaled by the person's height), fit: how many metres must fit on screen vertically,
   yaw/pitch: angle around the person, dof: depth-of-field strength */
const FRAMES = {
  home: {y: 1.0, fit: 3.3, yaw: 0, pitch: .02, dof: .35},
  body: {y: .9, fit: 2.4,  yaw: .16, pitch: .04, dof: 1},    // hat to toes (they come out lower than the ankles), filling the height (scripts/test-framing.mjs)
  near: {y: 1.36, fit: 1.3, yaw: .1, pitch: .03, dof: 1},     // from the waist up (Quick build on an upright phone)
  face: {y: 1.6, fit: .74, yaw: -.32, pitch: .02, dof: 1},
  hands: {y: 1.02, fit: 2.0, yaw: .34, pitch: .07, dof: 1},
  gloves: {y: .8, fit: .5, yaw: .8, pitch: .12, dof: 1, at: 'haL'},   // close on the free hand, wherever it hangs
  feet: {y: .32, fit: 1.0, yaw: .35, pitch: .3, dof: 1},
  belt: {y: .93, fit: .95, yaw: -1.95, pitch: .12, dof: 1},   // from behind the hip it hangs at (85 heldProps)
};
/* the free part of the screen (not under a panel), in CSS pixels */
/* where a panel will be once its slide-in has finished: its box without the animated translation, so the camera
   frames the person for the panel's final place (no moment with the feet under a sheet that is still arriving) */
function restRect(e) {
  const r = e.getBoundingClientRect(); let tx = 0, ty = 0;
  try {
    /* only while an entrance animation that ends untransformed is running (slideU, up): its offset is temporary */
    const run = (e.getAnimations ? e.getAnimations() : []).some(a => { if (a.playState != 'running') return false; const k = a.effect.getKeyframes(), z = k[k.length - 1]; return !z || !z.transform || z.transform == 'none' });
    const t = getComputedStyle(e).transform;
    if (run && t && t != 'none') { const m = new DOMMatrix(t); tx = m.m41; ty = m.m42 }
  } catch (x) {}
  return {left: r.left - tx, right: r.right - tx, top: r.top - ty, bottom: r.bottom - ty, width: r.width, height: r.height};
}
function menuFree() {
  const W = innerWidth, H = innerHeight, key = MENU.mode + '|' + W + 'x' + H;
  if (MENU.freeKey != key) { MENU.freeKey = key; MENU.freeT = 0; MENU.free = null }
  if (MENU.freeT > T0 && MENU.free) return MENU.free;
  if (MENU.mode != 'cust' || $('menu').hidden) {
    /* the menu: your person stands in the room the header and the dock leave (measured, so it follows the layout) */
    let r;
    const hd = restRect(document.querySelector('#mHome .mhead')), dk = restRect(document.querySelector('#mHome .mdock'));
    if (W / H < .9) r = {x0: 0, x1: W, y0: (hd.height ? hd.bottom : H * .14) + 2, y1: (dk.height ? dk.top : H * .62) - 2};   // portrait: between the title and the dock
    else r = {x0: max(W * .34, dk.width ? dk.right + 6 : 0), x1: W, y0: H * .05, y1: H * .95};
    if (r.y1 - r.y0 < H * .25 || r.x1 - r.x0 < W * .25) r = W / H < .9 ? {x0: 0, x1: W, y0: H * .14, y1: H * .62} : {x0: W * .36, x1: W, y0: H * .06, y1: H * .97};
    MENU.free = r; MENU.freeT = T0 + .3; return r;
  }
  let x0 = 0, x1 = W, y0 = 0, y1 = H;
  const p = restRect(document.querySelector('#cust .cpanel')), s = restRect($('spanel'));
  if (p.width && p.height) { if (p.height > H * .7) x0 = max(x0, p.right); else y1 = min(y1, p.top) }
  const up = W / H <= .8;
  /* the stats: a card at the right, or on an upright phone a band on the sheet (93b statsShow) */
  if (s.width && s.height) { if (up) y1 = min(y1, s.top); else x1 = min(x1, s.left) }
  /* upright, the header lies over the picture at the top */
  if (up) y0 = max(y0, restRect(document.querySelector('#cust .chead')).bottom);
  /* on a computer the feet stand above the words at the foot of the picture */
  { const d = restRect($('dragHint')); if (!up && d.height) y1 = min(y1, d.top + 4) }
  /* the small buttons at the foot of a phone's picture stand beside the feet, not under them */
  MENU.free = {x0, x1, y0: y0 + (up ? 4 : 8), y1: y1 - (up ? 14 : 8)}; MENU.freeT = T0 + .4;
  return MENU.free;
}
/* critically damped spring: starts and stops softly */
function spring(o, k, target, w, dt) {
  const V = MENU.V; let v = V[k] || 0, x = o[k];
  if (x == null || !isFinite(x)) { o[k] = target; V[k] = 0; return }
  const n = max(1, ceil(dt / .016)), h = dt / n;
  for (let i = 0; i < n; i++) { const a = w * w * (target - x) - 2 * w * v; v += a * h; x += v * h }
  o[k] = x; V[k] = v;
}
/* the places outside a night in play (the menu, the customize screen, the lobby) have soft, even light: the woods
   and the lamp still show behind, and people, faces and clothes are clear to see. Not the dark of a night in play. */
function menuEnv() {
  setEnv(1, -.2);
  env.amU = [.21, .22, .25];
  env.amD = [.105, .11, .125];
  env.fogC = [.036, .043, .056];
  env.lightC = [.11, .12, .14];
  env.ex = 1.5 * (S.bright || 1);
}
function menuCam(dt) {
  const c = G.ents[1], m = G.ents[0];
  if (typeof lobSceneActive == 'function' && lobSceneActive()) return lobCamTick(dt);
  if (LOB_SC.on) lobSceneClear();   // the lobby is left, or another page is over it: the menu's own person again, the trees back (94j)
  menuEnv();
  const asp = canvas.clientWidth / max(1, canvas.clientHeight);
  const fr = FRAMES[MENU.mode == 'cust' && !$('menu').hidden ? MENU.view : 'home'] || FRAMES.home;
  const fov = MENU.mode == 'cust' && fr !== FRAMES.home ? .34 : .44;
  let hy = fov, hx = fov * asp; if (asp < 1) { hy = fov * 1.18; hx = hy * asp }
  const fz = menuFree(), W = innerWidth, H = innerHeight;
  const cx = ((fz.x0 + fz.x1) / W - 1), cy = 1 - (fz.y0 + fz.y1) / H, hf = max(.2, (fz.y1 - fz.y0) / H);
  /* on the body view the frame is sized mostly for the tallest person, with the feet staying put, so a short person
     looks short and a tall one tall while the slider moves (F.hk eases in and out with the view) */
  const h1 = sizeOf(c), hk = fr === FRAMES.body ? .35 : 0, hOf = k => lerp(h1, max(h1, 1 + TALL_SPAN), k), h = hOf(hk);
  /* far enough back that the person fits the free part of the screen both ways: their height, and their width with
     a torch held out (half the height), so a narrow gap between the panels never cuts an arm off */
  const wf = max(.15, (fz.x1 - fz.x0) / W);
  const d = clamp(max(fr.fit * h / 2 / (hy * hf), fr.fit * .5 * h / 2 / (hx * wf)), .7, 18);
  /* the eased framing is kept per unit of the person's height (y and d are multiplied by h below), so changing the
     height moves the camera with the body in the same frame: no lag that lets the hat or the feet leave the free
     part of the screen while the slider moves */
  const target = {y: fr.y, d: d / h, yaw: fr.yaw, pitch: fr.pitch, cx, cy, fov, dof: fr.dof, hk, at: fr.at ? 1 : 0};
  if (!MENU.F) { MENU.F = {...target}; MENU.V = {} }
  const F = MENU.F, w = MENU.mode == 'cust' ? 4.2 : 3.2;
  for (const k in target) spring(F, k, target[k], w, dt);
  /* the person turns with your drag; the camera stays put */
  if (!MENU.drag) MENU.spin = damp(MENU.spin, MENU.spinT, 2.5, dt);
  IN.spin = MENU.spin;
  const idle = MENU.mode == 'cust' ? .025 : .05;
  c.yaw = menuYaw0 + MENU.spin + sin(T0 * .3) * idle; c.tt = 0;   // (a real turn: the feet step round, 11-rig)
  const lookCam = MENU.mode == 'cust' && MENU.view == 'face';
  c.look = c.yaw + (lookCam ? -MENU.spin * .55 : .25 * sin(T0 * .23)); c.pitch = .03 * sin(T0 * .4) + (MENU.view == 'feet' ? -.25 : 0);
  /* camera on its own orbit around the person */
  const a = menuYaw0 + F.yaw, f = [sin(a) * cos(F.pitch), sin(F.pitch), cos(a) * cos(F.pitch)];
  const hF = hOf(F.hk), Fy = F.y * hF, Fd = F.d * hF;
  let T = add(c.pos, [0, Fy, 0]);
  /* a close frame on a part that moves (a hand): the camera goes with it, softly */
  const part = c.rig && c.rig.w && c.rig.w[FRAMES.gloves.at];
  if (part && F.at > .002) { MENU.at = MENU.at ? MENU.at.map((v, i) => damp(v, part[i], 5, dt)) : [...part]; T = mix3(T, MENU.at, F.at) } else MENU.at = null;
  let cam = madd(T, f, Fd);
  /* close-ups (the face, a hand) must never put the lens inside the head: otherwise the near side is clipped away
     and you can see straight through it (owner) */
  { const hc = add(c.pos, [0, 1.62 * sizeOf(c), 0]), dv = sub(cam, hc), dl = len(dv), away = dl > 1e-4 ? mul(dv, 1 / dl) : mul(f, -1);
    if (dl < .34) cam = add(hc, mul(away, .34)) }
  cam[1] += sin(T0 * .45) * .01;
  cam[1] = max(cam[1], terrainH(cam[0], cam[2]) + snowQ(cam[0], cam[2]) + .25);
  const D0 = norm(sub(T, cam)), R0 = norm(cross(D0, [0, 1, 0])), U0 = cross(R0, D0);
  let fhx = F.fov * asp, fhy = F.fov; if (asp < 1) { fhy = F.fov * 1.18; fhx = fhy * asp }
  const aim = sub(T, add(mul(R0, F.cx * fhx * Fd), mul(U0, F.cy * fhy * Fd)));
  const D = norm(sub(aim, cam));
  MENU.camInfo = {cam, D, hx: fhx, hy: fhy};
  /* nothing of what grows there stands before their feet or in the lens: ferns and grass lie flat from them to the camera
     (30-render seePlant) */
  { const L = [], v = sub(cam, c.pos), l = hypot(v[0], v[2]) || 1; for (let s = 0; s < l + .6; s += .6) L.push([c.pos[0] + v[0] / l * s, 0, c.pos[2] + v[2] / l * s]); CAMV.see = {p: [0, 0, 0, 0], k: [0, 0, 0], lie: L, meter: 0} }
  DOF.focus = dist(cam, T); DOF.amt = GFX.dof ? F.dof * (TOUCH && Q === QUAL.low ? .6 : 1) : 0; DOF.on = 1;
  monTick(m, cam, dt);
  swapTick(c, dt);
  wipeTick(c, dt);
  hotTick();
  custPadTick(dt);
  return {cam, D, fov: F.fov, foc: c};
}
/* clear, even studio light on your person for the menu and the customize screen: a soft white key from the viewer's
   upper left, a fill from the right and a gentle light from behind. The lights follow the camera, so every view
   (front, side, back, a close-up) shows the person and clothes clearly without dramatic shadows. */
function menuLights(LC) {
  if (typeof lobLights == 'function' && typeof lobSceneActive == 'function' && lobSceneActive()) { lobLights(LC); return }
  const c = G.ents[1], F = MENU.F, ci = MENU.camInfo;
  const cu = MENU.mode == 'cust' && !$('menu').hidden ? 1 : 0;
  const k = MENU.ck = damp(MENU.ck || 0, cu, 3, 1 / 60);
  const h = sizeOf(c);
  /* from the person toward the viewer, level, and the side of that */
  const cam = ci && ci.cam, ax = cam ? cam[0] - c.pos[0] : sin(menuYaw0) * 3, az = cam ? cam[2] - c.pos[2] : cos(menuYaw0) * 3;
  const al = hypot(ax, az) || 1, u = [ax / al, 0, az / al], sd = [u[2], 0, -u[0]];
  LC.push({p: add(c.pos, add(mul(u, 2.2), add(mul(sd, 1.5), [0, 2.35 * h, 0]))), c: mul([7.4, 7.1, 6.6], 1 - .12 * k), r: 13});
  LC.push({p: add(c.pos, add(mul(u, 2.0), add(mul(sd, -1.7), [0, 1.55 * h, 0]))), c: [3.6, 3.7, 3.9], r: 11});
  LC.push({p: add(c.pos, add(mul(u, -2.0), [0, 2.2 * h, 0])), c: [2.1, 2.4, 2.9], r: 12});
  /* close up, the torch in their hand would burn out the face: hold it back while customizing */
  for (const L of LC) if (L.i == c.id) {
    const out = norm(sub([L.p[0], 0, L.p[2]], [c.pos[0], 0, c.pos[2]]));
    L.c = mul(L.c, 1 - .78 * k); L.p = add(L.p, add(mul(out, .7 * k), [0, .5 * k, 0]));
  }
}

/* ---------- pointing at your person: a Customize button appears beside them ---------- */
function charRect() {
  const ci = MENU.camInfo, c = G.ents[1]; if (!ci || !c) return null;
  const {cam, D, hx, hy} = ci, R = norm(cross(D, [0, 1, 0])), U = cross(R, D), h = (sizeOf(c));
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const y of [0, .9 * h, 1.85 * h]) for (const s of [-.33, .33]) {
    const p = add(c.pos, add(mul(R, s), [0, y, 0])), v = sub(p, cam), z = dot(v, D); if (z < .1) return null;
    const X = dot(v, R) / z / hx, Y = dot(v, U) / z / hy;
    const px = (X + 1) / 2 * innerWidth, py = (1 - Y) / 2 * innerHeight;
    x0 = min(x0, px); x1 = max(x1, px); y0 = min(y0, py); y1 = max(y1, py);
  }
  return {x0, x1, y0, y1};
}
function hotTick() {
  const b = $('bHot'), home = MENU.mode == 'home' && !$('menu').hidden && $('set').hidden;
  const r = MENU.rect = home ? charRect() : null;
  const show = home && r && (MENU.hot > T0 || DEV == 'pad' || document.activeElement === b);
  if (b.hidden == !!show) b.hidden = !show;
  if (show) { b.style.left = round(min(innerWidth - 150, r.x1 + 6)) + 'px'; b.style.top = round(lerp(r.y0, r.y1, .3)) + 'px' }
}
const inRect = (r, x, y, pad = 14) => r && x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad;
{
  const C = $('c');
  C.addEventListener('pointerdown', e => {
    if (G.phase != 'menu') return;
    MENU.drag = {x: e.clientX, y: e.clientY, x0: e.clientX, moved: 0, id: e.pointerId, s: MENU.spin};
  });
  addEventListener('pointermove', e => {
    const d = MENU.drag;
    if (d && e.pointerId == d.id) {
      const dx = e.clientX - d.x; d.x = e.clientX; d.moved += abs(dx);
      if (d.moved > 6) { MENU.spin += dx * .011; MENU.spinT = MENU.spin }
      return;
    }
    if (G.phase == 'menu' && e.pointerType == 'mouse' && inRect(MENU.rect, e.clientX, e.clientY)) MENU.hot = T0 + 1.2;
    C.style.cursor = G.phase == 'menu' && inRect(MENU.rect, e.clientX, e.clientY) && MENU.mode == 'home' ? 'pointer' : MENU.mode == 'cust' && G.phase == 'menu' ? 'grab' : '';
  });
  const up = e => {
    const d = MENU.drag; if (!d || e.pointerId != d.id) return; MENU.drag = null;
    if (d.moved < 8 && G.phase == 'menu' && MENU.mode == 'home' && inRect(MENU.rect, e.clientX, e.clientY)) {
      if (e.pointerType == 'mouse') openCust();
      else MENU.hot = T0 + 4;
    }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
