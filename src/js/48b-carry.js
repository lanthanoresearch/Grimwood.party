/* ===== How you carry what you hold: low, medium or high (owner message 102) =====
   The torch always had three heights (48-torch); everything a person can hold has them now:
     0 low      a long gun's muzzle to the ground, a long tool pointing down ahead of you, a knife by the thigh
     1 medium   the low ready, a long tool across the body, a blade at the waist
     2 high     muzzle up, a long tool upright at the shoulder, a blade or a club raised to strike
   One control does it for whatever is in your hands: bindings torch / torchDn (T, the mouse wheel, the D-pad; the old
   names stay so that saved bindings do), and the button on a touch screen (tap: a step up and round, swipe: up or down).
   With a light in one hand and a weapon in the other it moves the light; hold the same control and it moves the weapon.
   Each kind of thing remembers its height for the night, starting from the setting Carry height (S.torch).
   The heights go to the host in the input (I.th for the light, I.cw for the tool) and to everyone in the snapshot
   (e.th, e.cw). AI people have no height of their own: they carry each thing the way it is easiest (carryEasy).
   It is only a way of carrying: aiming, swings and throws start from it and come back to it. */

const CARRY_LV = {low: 0, side: 1, raised: 2};
const carryRest = () => CARRY_LV[S.torch] ?? 1;
/* with nobody choosing: short one-handed things hang by the thigh, the rest is at the ready */
const carryEasy = k => LOWK[k] ? 0 : 1;

/* ---------- your own heights ---------- */
/* lv: kind -> height, for one night (key); down: the key or button held right now; cueT, hintN: the cue on the screen */
const CQ = {key: null, lv: {}, down: null, cueT: 0, hintN: 0};
function carryNight() {
  const key = (G.setup && G.setup.mid || '') + ':' + (G.me ? G.me.id : '');
  if (CQ.key !== key) { CQ.key = key; CQ.lv = {}; CQ.down = null; CQ.hintN = 0 }
}
function carryLevel(k) { carryNight(); return CQ.lv[k] ?? carryRest() }
/* the setting changed: everything starts from it again */
function carryReset() { CQ.lv = {} }
/* what the control moves: the light when you have one, else what is in your hands; alt: the other of the two */
function carryWhat(e, alt) {
  if (!e || e.mon) return null;
  const l = e.lt && e.lt.k, t = e.tool && e.tool.k;
  return l && t ? (alt ? t : l) : l || t || null;
}
const carryBoth = e => !!(e && !e.mon && e.lt && e.tool);
const carryOn = () => { const e = G.me; return e && !e.mon && alive(e) && G.phase == 'play' && !paused ? e : null };
/* one step up (d 1) or down (-1); wrap: from high round to low */
function carryStep(d, wrap, alt) {
  const e = carryOn(), k = carryWhat(e, alt); if (!k) return false;
  const v = carryLevel(k) + d;
  CQ.lv[k] = wrap ? (v + 3) % 3 : clamp(v, 0, 2);
  carryCue(k, alt); return true;
}

/* ---------- keys, the wheel and the controller (81-binds actOn / actOff) ---------- */
const CARRY_HOLD = .36;   // seconds: held this long, the control moves the other thing
/* pressed: with one thing in your hands it moves at once; with two, a tap (let go in time) moves the light and a hold
   moves the weapon, again and again while it is held */
function carryPress(d) {
  if (!carryBoth(carryOn())) { carryStep(d, d > 0); return }
  CQ.down = {d, t: performance.now(), n: 0};
}
function carryRelease(d) { const q = CQ.down; if (!q || q.d != d) return; CQ.down = null; if (!q.n) carryStep(q.d, q.d > 0) }
/* a turn of the wheel never goes round; with the key held it moves the weapon */
function carryWheel(d) { const q = CQ.down; if (q) q.n = max(q.n, 1), q.t = performance.now() + 300; carryStep(d, 0, !!q) }
/* every frame, from readInput (85): I.th and I.cw for this frame, and the held key */
function carryInput(e, I) {
  if (e.mon) return;
  const q = CQ.down;
  if (q && !carryBoth(e)) CQ.down = null;
  else if (q && performance.now() - q.t > CARRY_HOLD * 1000 * (q.n ? 1.6 : 1)) { q.n++; q.t = performance.now(); carryStep(q.d, q.d > 0, 1) }
  I.th = carryLevel(e.lt ? e.lt.k : 'torch');
  if (e.tool) I.cw = carryLevel(e.tool.k);
}

/* ---------- what the screen says ---------- */
const CARRY_SAY = {
  torch: ['held low', 'at your side', 'held high'], flash: ['at your hip', 'at your chest', 'by your head'],
  gun: ['muzzle down', 'at the ready', 'muzzle up'], long: ['held low', 'across your body', 'upright'], one: ['by your thigh', 'at your waist', 'raised'],
};
const carryKind = k => k == 'torch' || k == 'flash' ? k : GUN[k] ? 'gun' : TWO[k] ? 'long' : 'one';
/* a brief cue near the bottom of the screen: three bars and where it is now. A touch screen has it on the button, so
   there it only speaks for the weapon when the button is showing the light */
function carryCue(k, alt) {
  const e = G.me; if (TOUCH && !alt) return;
  let x = $('tcue');
  if (!x) { x = document.createElement('div'); x.id = 'tcue'; x.setAttribute('role', 'status'); x.innerHTML = '<i><b></b><b></b><b></b></i><span></span><em></em>'; document.body.append(x) }
  const lv = carryLevel(k), n = NAMES[k] || k;
  x.querySelectorAll('b').forEach((b, i) => b.classList.toggle('lit', i <= lv));
  x.querySelector('span').textContent = n[0].toUpperCase() + n.slice(1) + ' ' + CARRY_SAY[carryKind(k)][lv];
  /* the first few times with both hands full: how to move the other thing */
  let h = '';
  if (alt) CQ.hintN = 9;
  else if (carryBoth(e) && CQ.hintN < 4) { CQ.hintN++; h = 'Hold ' + bindLbl('torch') + ' for the ' + (NAMES[e.tool.k] || 'other') }
  x.querySelector('em').textContent = h;
  x.classList.add('on'); clearTimeout(CQ.cueT); CQ.cueT = setTimeout(() => x.classList.remove('on'), h ? 2600 : 1400);
}

/* ---------- the touch button (86-hud-touch builds it) ----------
   Tap: a step up (from high round to low). Swipe up or down: a step that way. With a light and a weapon both in hand,
   rest your thumb on it a moment (it lights up and buzzes) and the same tap or swipe moves the weapon. */
function carryTouchBtn(x) {
  let y0 = null, alt = 0, T = 0;
  const end = () => { y0 = null; clearTimeout(T); alt = 0; x.classList.remove('alt') };
  x.addEventListener('pointerdown', ev => {
    end(); y0 = ev.clientY;
    if (carryBoth(carryOn())) T = setTimeout(() => {
      if (y0 == null) return; alt = 1; x.classList.add('alt'); carryCue(carryWhat(G.me, 1), 1);
      try { S.vib !== 0 && navigator.vibrate && navigator.vibrate(18) } catch (e) {}
    }, CARRY_HOLD * 1000);
  });
  x.addEventListener('pointerup', ev => {
    if (y0 == null) return; const dy = ev.clientY - y0, a = alt; end();
    if (abs(dy) > 22) carryStep(dy < 0 ? 1 : -1, 0, a); else carryStep(1, 1, a);
  });
  x.addEventListener('pointercancel', end);
}
/* each frame: the button is there while there is something in your hands, and shows how high it is */
function carryTouchHud(x, me) {
  const k = carryWhat(me), has = !!k;
  if (x.hidden == has) x.hidden = !has;
  if (!has) return;
  const ic = k == 'torch' ? 'torchlv' : k == 'flash' ? 'flashlv' : 'carrylv', lv = String(carryLevel(x.classList.contains('alt') ? carryWhat(me, 1) : k));
  if (x.dataset.ic != ic) { x.dataset.ic = ic; x.innerHTML = svg(ic); x.setAttribute('aria-label', 'Hold the ' + (NAMES[k] || 'thing') + ' higher or lower') }
  if (x.dataset.lv != lv) { x.dataset.lv = lv; x.style.setProperty('--tl', lv) }
}

/* ---------- what it changes, a little ----------
   raised, a weapon strikes a touch sooner and is a touch easier to make out; carried low it is the other way round for
   the eye and costs nothing. Small enough that nobody has to think about it */
const carrySwing = e => e.tool && e.cw == 2 ? .95 : 1;
const carryShows = h => h.mon || !h.tool || h.cw == null ? 1 : h.cw == 2 ? 1.04 : h.cw == 0 ? .97 : 1;

/* ---------- the poses ----------
   t: the wrist in the chest frame [out to the side of that hand, up, forward] (metres; the shoulder is .225 out, .24 up);
   g: which way the thing points [out, up, forward] in the body's frame (minus out: across the body).
   off: how far along the handle the second hand sits, where it differs from the usual (88b offHand); one: the second
   hand is off it and swings free. Each kind has low, medium, high; F: the same three as you see them yourself, kept to
   the lower right and the edge of the view so that nothing hides what is in front of you. */
const CARRY_POSE = {
  /* a rifle or shotgun: trailed at your side in one hand, the muzzle to the ground / the low ready / muzzle up, the stock by the ribs */
  lgun: [{t: [.33, -.27, .1], g: [.03, -.62, .8], one: 1}, {t: [.13, -.04, .17], g: [-.36, -.32, .9], off: .31}, {t: [.16, .03, .35], g: [-.1, .95, .3], off: .3}],
  lgunF: [{t: [.33, -.2, .26], g: [-.05, -.6, .8], one: 1}, {t: [.15, -.06, .17], g: [-.24, -.12, 1], off: .27}, {t: [.14, -.02, .35], g: [.26, .95, .26], off: .28}],
  /* a revolver: down along the leg / in front of the belly, muzzle down a little / up in front of the shoulder */
  pistol: [{t: [.29, -.3, .08], g: [.04, -.95, .3]}, {t: [.16, -.16, .3], g: [-.12, -.42, 1]}, {t: [.2, .1, .24], g: [.04, 1, .28]}],
  pistolF: [{t: [.3, -.22, .3], g: [-.05, -.8, .7]}, {t: [.28, -.04, .42], g: [-.06, -.12, 1]}, {t: [.3, .04, .4], g: [.02, 1, .35]}],
  /* a pitchfork or a spear: at your side in one hand, the point low ahead / across the body / upright like a staff */
  pole: [{t: [.33, -.3, .06], g: [.03, -.24, 1], one: 1}, {t: [.1, -.17, .28], g: [-.9, .38, .72]}, {t: [.27, .02, .31], g: [.0, 1, -.07], off: .26}],
  poleF: [{t: [.33, -.2, .26], g: [-.04, -.3, 1], one: 1}, {t: [.22, -.07, .28], g: [-.16, -.05, 1], off: .16}, {t: [.2, .03, .33], g: [.24, 1, .06], off: .24}],
  /* an axe, a shovel, a sledgehammer, a bat: hanging at your side in one hand, the head down / across the body / up at the shoulder, ready to come down */
  haft: [{t: [.33, -.33, .08], g: [.04, -.55, .8], one: 1}, {t: [.1, -.2, .26], g: [-.8, .6, .9]}, {t: [.19, -.1, .25], g: [.26, 1, -.38], off: -.17}],
  haftF: [{t: [.33, -.2, .26], g: [-.05, -.5, .8], one: 1}, {t: [.21, -.04, .3], g: [-.26, .3, 1], off: .16}, {t: [.13, 0, .39], g: [.58, .85, .07], off: -.12}],
  /* a knife, a hatchet, a machete, a pan, a crowbar, a stick: by the thigh / at the waist / raised to strike */
  one: [{t: [.32, -.38, .1], g: [.45, -.6, .75]}, {t: [.28, -.2, .26], g: [-.06, .3, 1]}, {t: [.4, .36, .12], g: [.06, 1, .1]}],
  oneF: [{t: [.32, -.2, .32], g: [.1, -.45, 1]}, {t: [.3, -.04, .42], g: [.2, .6, .68]}, {t: [.31, .1, .42], g: [.05, 1, .3]}],
  /* a rock or something small: hanging / at the waist / up by the ear, ready to throw */
  fist: [{t: [.3, -.36, .06], g: [0, -.2, 1]}, {t: [.3, -.18, .22], g: [0, .5, .8]}, {t: [.4, .38, .02], g: [0, .7, .5]}],
  fistF: [{t: [.32, -.2, .32], g: [0, .1, 1]}, {t: [.3, -.02, .42], g: [0, .5, .8]}, {t: [.31, .1, .42], g: [0, .7, .5]}],
  /* a flashlight points where you look whatever its height: at the hip / at the chest / up beside the head */
  flash: [{t: [.31, -.35, .17]}, {t: [.27, -.14, .36]}, {t: [.27, .24, .16]}],
  flashF: [{t: [.36, -.14, .42]}, {t: [.36, .1, .5]}, {t: [.42, .22, .34]}],
};
const carryPose = k => k == 'flash' ? 'flash' : longGun(k) ? 'lgun' : GUN[k] ? 'pistol' : k == 'fork' || k == 'spear' ? 'pole' : TWO[k] ? 'haft' : k == 'rock' || k == 'tq' || k == 'carts' ? 'fist' : 'one';

/* how high someone is holding their k right now, 0..2, moving smoothly from height to height (kept on the rig, R.cyS
   for the tool, R.cyL for the flashlight) */
function carryAt(R, e, k, dt) {
  const own = G.me && e.id === G.me.id && G.phase != 'menu', light = k == 'flash';
  const lv = clamp(own ? carryLevel(k) : (light ? e.th : e.cw) ?? carryEasy(k), 0, 2), f = light ? 'cyL' : 'cyS';
  /* the arm moves between heights, a heavy thing more slowly; it never jumps */
  const a = R[f], kg = min(4, (CARRY[CARRY_OF[k] || k] || CARRY.stick).mass);
  R[f] = a == null ? lv : a + clamp(damp(a, lv, 7.5 - .5 * kg, dt) - a, -(3.6 - .3 * kg) * dt, (3.6 - .3 * kg) * dt);
  return R[f];
}
/* the rig asks where the hand holding k goes (11-rig, role 'tool', and the flashlight). sg: the side (+1 left), run
   0..1, sw: the walking arm swing, c: the rig clock, gy: the ground's height (rig space), CR: chest frame -> world */
function carryHold(R, e, k, sg, run, sw, c, fpv, dt, CR, fw, lf, gy) {
  const L = carryAt(R, e, k, dt), T = CARRY_POSE[carryPose(k) + (fpv ? 'F' : '')], i = min(1, floor(L)), u = smooth(0, 1, L - i), A = T[i], B = T[i + 1];
  const p = mix3(A.t, B.t, u), big = TWO[k], hi = smooth(1, 2, L), lo = smooth(1, 0, L), fat = max(0, e.fat || 0);
  /* a thick belly and chest push it out a little; the arm is alive: a slow drift, the stride, raised arms bob less */
  p[0] += .04 * fat * (fpv ? 0 : 1) + .006 * sin(c * 1.3); p[1] += .006 * sin(c * 2.1) + .02 * run * (big ? 1 : 0); p[2] += .03 * fat * (fpv ? 0 : 1) + sw * (fpv ? .045 : big ? .055 : lerp(.13, .06, hi)) * (big ? 1 - .5 * lo : 1);
  /* crouched, the chest leans over the thighs: what is held in front of it comes up out of the lap */
  const cr = clamp(R.crouch || 0) * (big || GUN[k] ? 1 - .6 * lo : 0); p[1] += .17 * cr; p[2] += .06 * cr;
  p[0] *= sg;
  const t = CR(p); if (!A.g) return {t};
  /* the elbow: behind and a little out; under a raised hand, down and out to the side */
  const pl = mix3([sg * .6, -.5, -.8], [sg * .8, -.9, -.15], big ? 0 : hi);
  let g = norm(mix3(A.g, B.g, u)); g = norm(add([0, g[1], 0], add(mul(fw, g[2]), mul(lf, sg * g[0]))));
  /* neither end goes into the ground (crouched, uphill): the thing is tilted just enough to clear it */
  const r = ROD[k];
  if (r && !fpv) {
    const H = add(t, mul(g, .06)), up = g[1] > 0, l = 1.12 * (up ? r[0] - r[2] : r[0] + r[2]), E = madd(H, g, up ? -l : l), room = H[1] - max(gy(E[0], E[2]), gy(H[0], H[2]) - .3) - (T === CARRY_POSE.haft ? .16 /* the head hangs under the handle */ : .1), m = max(0, room) / l;
    if (abs(g[1]) > m) { const h = hypot(g[0], g[2]) || 1e-3, q = sqrt(1 - min(1, m * m)) / h; g = [g[0] * q, up ? m : -m, g[2] * q] }
  }
  return {t, g, p: pl};
}
/* where the second hand holds a two-handed thing right now, along the handle from the first */
function carryOff(R, e, k) {
  const L = R.cyS ?? 1, T = CARRY_POSE[carryPose(k) + (e.fpv ? 'F' : '')], i = min(1, floor(L)), o = offHand(k);
  /* on the aim, or striking, both hands are where the weapon wants them */
  return lerp(lerp(min(o, T[i].off ?? o), min(o, T[i + 1].off ?? o), smooth(0, 1, L - i)), o, smooth(0, 1, R.gmS || 0));
}
/* the wrist of the second hand: on the handle at sl from the first hand H (g: along it), or nearer where the arm (from
   the shoulder sh) would not reach that far. o: from the wrist to its palm, as it was a frame ago */
function carryReach(H, g, sl, sh, o) {
  const at = s => { const q = madd(H, g, s); return o ? sub(q, o) : q };
  const v = sub(at(0), sh), b = dot(v, g), d = b * b - dot(v, v) + .51 * .51;   // |v + s g| = .51 m, the arm nearly straight
  if (d <= 0) return at(clamp(-b, min(sl, -.1), max(sl, .1)));
  const r = sqrt(d); return at(clamp(sl, -b - r, -b + r));
}
/* how far the second hand has let go (0..1): only while the thing hangs in the other, never on the aim or in a blow */
function carryFree(R, e, k, a, dt) {
  const T = CARRY_POSE[carryPose(k) + (e.fpv ? 'F' : '')], L = R.cyS ?? 1, busy = e.aim || a && a.n || e.act;
  const w = T[0].one && !busy ? smooth(.75, .25, L) : 0;
  return R.cyFr = R.cyFr == null ? w : damp(R.cyFr, w, busy ? 22 : 10, dt);
}
/* a gun comes up from its carry onto the aim, and goes back, over a fifth of a second (the first shot waits longer:
   40-sim aimT); 0..1 */
function carryAim(R, on, dt) { R.gmS = clamp((R.gmS || 0) + (on ? dt : -dt) / .2, 0, 1); return smooth(0, 1, R.gmS) }
