/* ===== Controls: bind anything to anything (docs/work/controls.md; owner messages 2, 17, 70) =====
   Every action has two bindings on each device: keyboard and mouse (any key, a mouse button M0-M4, the wheel WU/WD)
   and controller (any button bN, any stick or trigger direction aN+ / aN-). The bindings you change are kept in
   S.kb / S.pb (action -> [first, second]); anything you have not changed comes from the ready-made layout (S.kbl, S.ply).
   Hunter and monster share most verbs; the ones only one of them has are separate actions (ctx), so the same key can be
   the hunter's light and the monster's night sight without a clash.
   Input from every device goes through one place (bindTok), which turns "this key went down" into the action, so the
   keyboard, mouse, wheel and controller all do exactly the same things.
   S.keys (the first keyboard key of each action) is kept up to date for older code that shows key names in prompts. */

/* ctx: a everyone in a night, h hunters, m the monster, s watching others after you die, u any time in a night */
const ACTS = [
  {id: 'fwd', n: 'Move forward', c: 'a', k: ['KeyW', 'ArrowUp'], simple: 1},
  {id: 'back', n: 'Move back', c: 'a', k: ['KeyS', 'ArrowDown'], simple: 1},
  {id: 'left', n: 'Move left', c: 'a', k: ['KeyA', 'ArrowLeft'], simple: 1},
  {id: 'right', n: 'Move right', c: 'a', k: ['KeyD', 'ArrowRight'], simple: 1},
  {id: 'use', n: 'Use: swing, bash, fire', c: 'a', k: ['M0'], p: ['b7'], simple: 1},
  {id: 'aim', n: 'Aim a gun, or aim a throw', c: 'a', k: ['M2'], p: ['b6'], simple: 1},
  {id: 'act', n: 'Pick up, climb, help someone', c: 'a', k: ['KeyE'], p: ['b2'], simple: 1},
  {id: 'jump', n: 'Jump (monster: hold to load a leap)', c: 'a', k: ['Space'], p: ['b0'], simple: 1},
  {id: 'run', n: 'Run', c: 'a', k: ['ShiftLeft'], p: ['b10'], simple: 1},
  {id: 'crouch', n: 'Crouch: stand, crouch, lie down', c: 'a', k: ['KeyC', 'ControlLeft'], p: ['b1'], simple: 1},
  {id: 'prone', n: 'Lie down or get up', c: 'h', k: ['KeyZ']},
  {id: 'drop', n: 'Drop what you hold', c: 'a', k: ['KeyG'], p: ['b4'], simple: 1},
  {id: 'light', n: 'Flashlight on or off, put a torch out', c: 'h', k: ['KeyF'], p: ['b3'], simple: 1},
  {id: 'dropl', n: 'Drop your light', c: 'h', k: ['KeyX'], p: ['b14']},
  {id: 'torch', n: 'Hold it higher: torch, weapon or tool', c: 'h', k: ['KeyT', 'WU'], p: ['b15']},
  {id: 'torchDn', n: 'Hold it lower: torch, weapon or tool', c: 'h', k: ['WD']},
  {id: 'bind', n: 'Tie off your wound', c: 'h', k: ['KeyH'], p: ['b5']},
  {id: 'head', n: 'Take off goggles or helmet', c: 'h', k: ['KeyN'], p: ['b13']},
  {id: 'ask', n: 'Ask a teammate for what they carry', c: 'h', k: []},
  {id: 'grab', n: 'Monster: grab someone', c: 'm', k: ['KeyF'], simple: 1},
  {id: 'sight', n: 'Monster: night sight', c: 'm', k: ['KeyQ'], p: ['b3'], simple: 1},
  {id: 'roar', n: 'Monster: roar', c: 'm', k: ['KeyR'], p: ['b11'], simple: 1},
  {id: 'map', n: 'Monster: show or hide the map', c: 'm', k: ['KeyM'], p: ['b8']},
  {id: 'view', n: 'First or third person', c: 'a', k: ['KeyV'], p: ['b12'], simple: 1},
  {id: 'lookL', n: 'Look left', c: 'a', k: []},
  {id: 'lookR', n: 'Look right', c: 'a', k: []},
  {id: 'lookU', n: 'Look up', c: 'a', k: []},
  {id: 'lookD', n: 'Look down', c: 'a', k: []},
  {id: 'specN', n: 'After you die: watch the next person', c: 's', k: ['M0', 'KeyE'], p: ['b7', 'b0']},
  {id: 'specP', n: 'After you die: watch the one before', c: 's', k: ['M2', 'KeyQ'], p: ['b6', 'b2']},
  {id: 'pause', n: 'Pause (Esc always pauses too)', c: 'u', k: ['KeyP'], p: ['b9'], simple: 1},
];
const ACT = Object.fromEntries(ACTS.map(a => [a.id, a]));

/* ---------- the bindings ---------- */
/* the ready-made layout's binding for an action: its first slot from the layout, the second the usual extra */
function bindDef(dev, a) {
  const A = ACT[a]; if (!A) return [null, null];
  if (dev == 'kb') {
    const L = (KBL[S.kbl] || KBL.wasd)[1], p = L[a] ?? (a == 'grab' ? L.light : null) /* the hunter's light key */ ?? A.k[0] ?? null; let s = A.k[1] ?? null;
    /* a layout that moved a key to where the usual second binding is (the arrow keys layout) keeps it once */
    if (s && (s == p || Object.values(L).includes(s))) s = null;
    return [p, s];
  }
  const L = (PLY[S.ply] || PLY.std)[1], p = L[a] != null ? 'b' + L[a] : (A.p || [])[0] ?? null;
  return [p, (A.p || [])[1] ?? null];
}
const bindsOf = (dev, a) => { const o = (dev == 'kb' ? S.kb : S.pb) || {}; return Array.isArray(o[a]) ? [o[a][0] ?? null, o[a][1] ?? null] : bindDef(dev, a) };
/* which of the two layers an action uses: changed by you, or the layout's */
const bindMine = (dev, a) => !!((dev == 'kb' ? S.kb : S.pb) || {})[a];
function setBind(dev, a, slot, tok) {
  const k = dev == 'kb' ? 'kb' : 'pb', b = bindsOf(dev, a); b[slot] = tok || null;
  S[k] = {...(S[k] || {}), [a]: b};
  /* back to exactly the layout's: forget the change */
  const d = bindDef(dev, a); if (d[0] == b[0] && d[1] == b[1]) delete S[k][a];
  bindSync(); saveAll();
}
function bindReset(dev, a) {
  const k = dev == 'kb' ? 'kb' : 'pb';
  if (a) { const o = {...(S[k] || {})}; delete o[a]; S[k] = o } else S[k] = {};
  bindSync(); saveAll();
}
/* older code reads S.keys[action] (the first keyboard key) for prompts; old saves had only S.keys and S.padK */
function bindSync() {
  const K = {};
  for (const A of ACTS) { const b = bindsOf('kb', A.id), c = b.find(t => t && !/^(M\d|W[UD])$/.test(t)); K[A.id] = c || b[0] || '' }
  S.keys = K;
}
{ /* moving old saves over once: keys you had changed, controller buttons you had set */
  if (!S.kb) S.kb = {}; if (!S.pb) S.pb = {};
  if (!S.bv) {
    if (S.keys) for (const a in S.keys) if (ACT[a] && S.keys[a] && S.keys[a] != bindDef('kb', a)[0]) S.kb[a] = [S.keys[a], bindDef('kb', a)[1]];
    if (S.padK) for (const a in S.padK) { const id = a == 'menu' ? 'pause' : a; if (ACT[id]) S.pb[id] = ['b' + S.padK[a], bindDef('pad', id)[1]] }
    S.bv = 1;
  }
  bindSync();
}

/* ---------- names ---------- */
const MOUSE_N = ['Left click', 'Middle click', 'Right click', 'Mouse back', 'Mouse forward'];
function tokName(dev, t) {
  if (!t) return 'Not set';
  if (dev == 'kb') {
    const m = /^M(\d)$/.exec(t); if (m) return MOUSE_N[+m[1]] || 'Mouse ' + m[1];
    if (t == 'WU') return 'Wheel up'; if (t == 'WD') return 'Wheel down';
    return keyName(t);
  }
  return padName(t);
}
/* the short name of an action's binding for the device you are using now (prompts and hints) */
function bindLbl(a) {
  if (DEV == 'pad') return padName(bindsOf('pad', a)[0]);
  const t = bindsOf('kb', a)[0]; return t == 'M0' ? 'Click' : t == 'M2' ? 'Right click' : tokName('kb', t);
}

/* ---------- clashes ---------- */
/* two actions only clash if they can both be wanted at the same moment */
function ctxOver(c1, c2) {
  if (c1 == 'u' || c2 == 'u') return true;
  if (c1 == 's' || c2 == 's') return c1 == c2;
  return c1 == 'a' || c2 == 'a' || c1 == c2;
}
/* the other actions already on this input, as [action, slot] */
function bindClash(dev, a, tok) {
  const o = []; if (!tok) return o;
  for (const A of ACTS) if (A.id != a && ctxOver(A.c, ACT[a].c)) bindsOf(dev, A.id).forEach((t, i) => { if (t == tok) o.push([A.id, i]) });
  return o;
}

/* ---------- from an input to the action ---------- */
const BH = new Map();     // action -> the inputs holding it down right now ('k:KeyW', 'p:b7', ...)
/* is the action wanted right now: in a night, alive or watching, the monster's or a hunter's */
function actLive(a) {
  const c = ACT[a].c, me = G.me;
  if (!playing()) return false;
  if (c == 'u') return true;
  if (!me || paused || waiting) return false;
  const dead = !alive(me);
  if (c == 's') return dead;
  if (dead) return false;
  return c == 'a' || (c == 'm') == !!me.mon;
}
/* an input went down (on 1) or up (on 0). dev: 'kb' (keys, mouse, wheel) or 'pad'. Returns true if it did something */
function bindTok(dev, tok, on) {
  const key = (dev == 'kb' ? 'k:' : 'p:') + tok; let any = false;
  if (on) {
    for (const A of ACTS) {
      if (!bindsOf(dev, A.id).includes(tok) || !actLive(A.id)) continue;
      let h = BH.get(A.id); if (!h) BH.set(A.id, h = new Set());
      const first = !h.size; h.add(key); any = true;
      /* a turn of the wheel counts while the action's key is held too: that is how the wheel moves the weapon (48b-carry) */
      if (first || /^W[UD]$/.test(tok) && /^torch/.test(A.id)) actOn(A.id, dev, tok);
    }
  } else {
    for (const [a, h] of BH) if (h.delete(key)) { any = true; if (!h.size) { BH.delete(a); actOff(a, dev) } }
  }
  return any;
}
/* let go of everything (the window lost focus, the game paused) */
function bindFree() { CQ.down = null; for (const [a] of BH) actOff(a, 'kb'); BH.clear() }
/* what each action does when its input goes down */
function actOn(a, dev, tok) {
  const me = G.me;
  switch (a) {
    case 'fwd': case 'back': case 'left': case 'right': case 'bind': case 'lookL': case 'lookR': case 'lookU': case 'lookD': IN.d[a] = 1; break;
    case 'jump': IN.e.jump = 1; IN.d.jump = 1; break;
    case 'run': if (S.runToggle) IN.trun = !IN.trun; else IN.d.run = 1; break;
    /* the monster on a controller: a press crouches it, the next stands it up */
    case 'crouch': if (me && me.mon && dev == 'pad') IN.cr = !IN.cr; else crDown(); break;
    /* straight down to lying flat, or back up */
    case 'prone': if (crouchToggles()) IN.st = (IN.st || 0) == 2 ? 0 : 2; else INM.prone = INM.prone ? 0 : 1; break;
    case 'use': IN.touchUse = 0; useDown(); break;
    case 'aim': IN.rmb = 1; throwAimDown(); break;
    case 'act': actDown(dev == 'pad' ? 1 : 0); break;
    case 'ask': actDown(0); break;
    case 'drop': IN.e.g = 1; break;
    case 'dropl': IN.e.x = 1; break;
    case 'light': IN.e.f = 1; break;
    case 'head': IN.e.n = 1; break;
    /* the creature's grab: a press grabs, held it goes on trying (46c-monster-combat); the controller's is Aim with empty hands */
    case 'grab': IN.e.grab = 1; IN.d.grab = 1; break;
    case 'sight': IN.e.q = 1; break;
    case 'roar': IN.e.roar = 1; break;
    case 'view': S.fp = !S.fp; saveAll(); break;
    /* how high you carry what you hold (48b-carry). The wheel never goes round; a key or button goes from high back to
       low, and held down with a light and a weapon in hand it moves the weapon */
    case 'torch': case 'torchDn': { const d = a == 'torch' ? 1 : -1; if (/^W[UD]$/.test(tok)) carryWheel(d); else carryPress(d); break }
    case 'map': BMAP.off = !BMAP.off; break;
    case 'specN': case 'specP': if (me && (me.deadT || 0) > 1.2) specGo(a == 'specN' ? 1 : -1); break;
    case 'pause': togglePause(); break;
  }
}
/* and when it comes back up */
function actOff(a, dev) {
  switch (a) {
    case 'fwd': case 'back': case 'left': case 'right': case 'bind': case 'lookL': case 'lookR': case 'lookU': case 'lookD': case 'jump': case 'run': case 'grab': IN.d[a] = 0; break;
    case 'crouch': if (!(G.me && G.me.mon && dev == 'pad')) crUp(); break;
    case 'use': useUp(); break;
    case 'aim': IN.rmb = 0; throwAimUp(); break;
    case 'act': case 'ask': actUp(); break;
    case 'torch': case 'torchDn': carryRelease(a == 'torch' ? 1 : -1); break;
  }
}
/* the monster's map, hidden with its key (86-hud-touch hud) */
const BMAP = {off: false};
/* turning with keys or buttons (look actions): about two turns a second at the default look speed */
function bindTick(dt) {
  if (!playing() || paused) return;
  const x = (IN.d.lookR ? 1 : 0) - (IN.d.lookL ? 1 : 0), y = (IN.d.lookD ? 1 : 0) - (IN.d.lookU ? 1 : 0);
  if (x || y) look(x * 1000 * dt, y * 620 * dt, .0021);
}

/* ---------- the controller: buttons and stick directions as inputs ---------- */
/* every input on the pad that is down now: 'b0'..'bN', and 'aN+' / 'aN-' for a stick or trigger pushed past half way */
function padToks(g) {
  const o = new Set(); if (!g) return o;
  g.buttons.forEach((b, i) => { if (b.pressed || b.value > .45) o.add('b' + i) });
  g.axes.forEach((v, i) => { if (v > .55) o.add('a' + i + '+'); else if (v < -.55) o.add('a' + i + '-') });
  return o;
}
let padTk = new Set();
/* called every frame in a night (86-hud-touch padPoll): inputs that changed go through bindTok. The sticks that move
   and look are not actions, so a stick direction bound to an action still moves or turns you as well */
function padBinds(g) {
  const now = padToks(g);
  for (const t of now) if (!padTk.has(t)) bindTok('pad', t, 1);
  for (const t of padTk) if (!now.has(t)) bindTok('pad', t, 0);
  padTk = now;
}
/* the pause binding's buttons, pressed this frame (menus and dialogs use it to go back) */
const padPauseP = (B, was) => bindsOf('pad', 'pause').some(t => t && t[0] == 'b' && B[+t.slice(1)] && !was[+t.slice(1)]);

/* ---------- setting a binding in Settings: the next key, click, wheel turn or button ---------- */
/* BCAP: {dev, a, slot, t0, rest (the pad's axes when it started)}; BCON: a clash waiting for an answer */
let BCAP = null, BCON = null;
function bindCapture(dev, a, slot) {
  BCON = null;
  if (BCAP && BCAP.a == a && BCAP.slot == slot && BCAP.dev == dev) { BCAP = null; capt = null; drawSet(); return }
  BCAP = {dev, a, slot, t0: performance.now(), armed: false};
  /* the click that started it must not be taken as the binding */
  setTimeout(() => { if (BCAP) BCAP.armed = true }, 60);
  capt = dev == 'kb' ? a : null; drawSet();
}
function bindGot(tok) {
  const C = BCAP; if (!C) return; BCAP = null; capt = null;
  const cl = bindClash(C.dev, C.a, tok);
  if (cl.length && bindsOf(C.dev, C.a)[C.slot] != tok) BCON = {dev: C.dev, a: C.a, slot: C.slot, tok, cl};
  else setBind(C.dev, C.a, C.slot, tok);
  drawSet();
}
/* the clash: swap (the other action takes this one's old input), keep both, or leave things as they were */
function bindResolve(how) {
  const C = BCON; BCON = null; if (!C) return drawSet();
  if (how != 'cancel') {
    const old = bindsOf(C.dev, C.a)[C.slot];
    if (how == 'swap') for (const [o, i] of C.cl) setBind(C.dev, o, i, old);
    setBind(C.dev, C.a, C.slot, C.tok);
  }
  drawSet();
}
/* keyboard, mouse and wheel while setting a key (capture phase: nothing else sees them) */
addEventListener('keydown', e => {
  if (!BCAP || BCAP.dev != 'kb') return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.code == 'Escape') { BCAP = null; capt = null; drawSet(); return }
  /* Backspace or Delete empties the slot */
  if (e.code == 'Backspace' || e.code == 'Delete') { const C = BCAP; BCAP = null; capt = null; setBind(C.dev, C.a, C.slot, null); drawSet(); return }
  bindGot(e.code);
}, true);
addEventListener('mousedown', e => {
  if (!BCAP || BCAP.dev != 'kb' || !BCAP.armed) return;
  e.preventDefault(); e.stopImmediatePropagation();
  /* the click this press makes must not press whatever is under the pointer; only that button's own click (a left
     click after a middle one taken here is the next thing you meant to press) */
  const b = e.button, ty = b == 0 ? 'click' : 'auxclick';
  const eat = ev => { if (ev.button != b) return; ev.preventDefault(); ev.stopImmediatePropagation(); removeEventListener(ty, eat, true) };
  addEventListener(ty, eat, true); setTimeout(() => removeEventListener(ty, eat, true), 600);
  bindGot('M' + e.button);
}, true);
addEventListener('wheel', e => {
  if (!BCAP || BCAP.dev != 'kb' || !BCAP.armed || abs(e.deltaY) < 1) return;
  e.preventDefault(); e.stopImmediatePropagation(); bindGot(e.deltaY < 0 ? 'WU' : 'WD');
}, {capture: true, passive: false});
/* the controller while setting a button (86-hud-touch padPoll asks first): a new button, or a stick or trigger moved
   well away from where it rested. Six seconds with nothing pressed gives up */
function padCaptPoll(g) {
  const C = BCAP; if (!C || C.dev != 'pad') return false;
  if (performance.now() - C.t0 > 6000) { BCAP = null; drawSet(); return true }
  if (!g) return true;
  if (!C.rest) { C.rest = [...g.axes]; C.was = g.buttons.map(b => b.pressed || b.value > .45); return true }
  const i = g.buttons.findIndex((b, j) => (b.pressed || b.value > .45) && !C.was[j]);
  C.was = g.buttons.map((b, j) => (b.pressed || b.value > .45) && C.was[j]);
  if (i >= 0) { bindGot('b' + i); return true }
  for (let j = 0; j < g.axes.length; j++) { const v = g.axes[j], r = C.rest[j] || 0; if (abs(v - r) > .6 && abs(v) > .5) { bindGot('a' + j + (v > 0 ? '+' : '-')); return true } }
  return true;
}

/* ---------- the rows in Settings, Controls ---------- */
/* dev: 'kb' or 'pad'. Simple shows the main actions; Every action shows the rest too */
function drawBinds(p, dev) {
  if (BCON && BCON.dev == dev) {
    const C = BCON, w = el('div', 'bcon'); w.setAttribute('role', 'alert');
    w.append(el('p', null, `${tokName(dev, C.tok)} is already ${C.cl.map(([o]) => ACT[o].n).join(', ')}.`));
    const r = el('div', 'row'), old = bindsOf(dev, C.a)[C.slot];
    const sw = el('button', 'sm', old ? `Swap (that gets ${tokName(dev, old)})` : 'Move it here'); sw.onclick = () => bindResolve('swap');
    const both = el('button', 'sm', 'Use it for both'); both.onclick = () => bindResolve('both');
    const no = el('button', 'txt', 'Cancel'); no.onclick = () => bindResolve('cancel');
    r.append(sw, both, no); w.append(r); p.append(w);
    setTimeout(() => { if (DEV != 'touch' && sw.isConnected) sw.focus({preventScroll: true}) }, 30);
  }
  const all = !!S.ctlAdv;
  for (const A of ACTS) {
    if (!all && !A.simple) continue;
    const r = el('div', 'sr kr2'), b = bindsOf(dev, A.id);
    r.append(el('span', 'srl', A.n));
    for (const s of [0, 1]) {
      const on = BCAP && BCAP.dev == dev && BCAP.a == A.id && BCAP.slot == s;
      const cl = bindClash(dev, A.id, b[s]);
      /* a controller always moves with its stick: an empty first box says so rather than "Not set" */
      const stk = dev == 'pad' && !s && !b[s] && /^(fwd|back|left|right)$/.test(A.id) ? (S.swap ? 'Right' : 'Left') + ' stick' : null;
      const k = el('button', 'key' + (on ? ' w' : '') + (b[s] ? '' : ' none') + (cl.length ? ' clash' : ''),
        on ? (dev == 'kb' ? 'Press a key, click or wheel' : 'Press a button') : stk || tokName(dev, b[s]));
      k.setAttribute('aria-label', `${A.n}, ${s ? 'second' : 'first'}: ${tokName(dev, b[s])}${cl.length ? ', also ' + cl.map(([o]) => ACT[o].n).join(', ') : ''}`);
      if (cl.length) k.title = 'Also used for: ' + cl.map(([o]) => ACT[o].n).join(', ');
      k.onclick = () => bindCapture(dev, A.id, s); r.append(k);
    }
    const z = el('button', 'kz'); z.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5M5 4v4h4"/></svg>';
    z.setAttribute('aria-label', 'Reset ' + A.n); z.disabled = !bindMine(dev, A.id); z.onclick = () => { bindReset(dev, A.id); drawSet() };
    r.append(z);
    r.dataset.hint = BCAP && BCAP.a == A.id && BCAP.dev == dev ? (dev == 'kb' ? 'Press a key, a mouse button or turn the wheel. Esc keeps the old one, Backspace empties it.' : 'Press a button, or push a stick or trigger. Wait a few seconds to keep the old one.') : 'Select a box, then press what you want for it. The arrow puts it back.';
    p.append(r);
  }
}

/* ---------- touch: a layout for each way the phone is held ---------- */
/* S.posL (sideways) and S.posP (upright): button -> [right, bottom, size, opacity]. S.pos is the current one */
const touchOri = () => innerHeight > innerWidth ? 'P' : 'L';
/* upright, the buttons stack higher up the right side instead of spreading toward the stick */
const TBLP = {use: [24, 40], act: [28, 150], jump: [126, 30], run: [130, 124], crouch: [30, 246], throw: [128, 218], torch: [36, 330], sight: [36, 330], drop: [132, 306], light: [132, 390], roar: [132, 390], bind: [36, 414], view: [132, 474]};
function touchPosSync() {
  if (!S.posL) S.posL = S.pos && Object.keys(S.pos).length ? S.pos : {};
  if (!S.posP) S.posP = {};
  S.pos = S['pos' + touchOri()];
}
touchPosSync(); addEventListener('resize', touchPosSync);
/* a button's own size and see-through, as set in the layout editor */
const tSize = id => (S.pos[id] && S.pos[id][2]) || 1, tOp = id => S.op * ((S.pos[id] && S.pos[id][3]) ?? 1);

/* ---------- controller feel ---------- */
/* dead zone (S.dz), vibration strength (S.vib), how strongly a blow is pulled onto someone you nearly aim at (S.aas) */
const padDz = () => S.dz ?? .17;

/* ---------- Settings, Controls: the four sub-tabs (80-settings drawSet calls this) ---------- */
function drawControls(p) {
  const sv = f => v => { f(v); saveAll() };
  const dev = S.input == 'auto' ? DEV : S.input, c = ctlTab || dev;
  /* sub-tabs: what is common to every way of playing, then each one's own setup */
  const sb = el('div', 'stabs'); sb.setAttribute('role', 'tablist'); sb.setAttribute('aria-label', 'Controls');
  for (const [v, n] of [['gen', 'General'], ['touch', 'Touch'], ['kb', 'Keyboard and mouse'], ['pad', 'Controller']]) {
    const b = el('button', null, n); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', c == v); if (v == dev) b.append(el('i', 'now'));
    b.onclick = () => { ctlTab = v; BCAP = null; BCON = null; capt = null; drawSet() }; sb.append(b);
  }
  p.append(sb);
  /* how many actions the key and button lists show */
  const showAll = () => segCtl('Show', [[false, 'Main actions'], [true, 'Every action']], !!S.ctlAdv, sv(v => S.ctlAdv = v), 'Every action adds the rarer ones: turning with keys, lying down, the torch, watching others after you die.');
  if (c == 'gen') {
    p.append(
      segCtl('Play with', [['auto', 'Auto'], ['touch', 'Touch'], ['kb', 'Keyboard'], ['pad', 'Controller']], S.input, sv(v => { S.input = v; fsFail = 0; setDev(v == 'auto' ? (TOUCH0 ? 'touch' : padOf() ? 'pad' : 'kb') : v, 1) }), 'Auto uses whatever you last touched. The dot in the tabs above shows what you are using now.'),
      sldCtl('Look speed', .3, 2.5, .05, S.sens, sv(v => S.sens = v), x => x.toFixed(1) + 'x', 'How fast the camera turns with a mouse, a finger or a stick.'),
      togCtl('Flip up and down', S.inv, sv(v => S.inv = v), 'Push up to look down, like a flight stick.'),
      segCtl('Run button', [[false, 'Hold'], [true, 'Tap on, tap off']], !!S.runToggle, sv(v => S.runToggle = v), 'Hold: run while you hold it. Tap: once to run, again to stop. Keyboard, controller and touch alike.'),
      segCtl('Crouch button', [[true, 'Tap: crouch, lie down, stand'], [false, 'Hold to crouch']], crouchToggles(), sv(v => S.crouchToggle = v), 'Tap goes stand, crouch, lie flat, stand. Hold crouches while held (tap twice quickly to lie down). Lie down or get up has its own key too.'),
      segCtl('Aim button', [[false, 'Hold'], [true, 'Tap on, tap off']], !!S.aimToggle, sv(v => S.aimToggle = v), 'Hold: a gun is raised while you hold aim. Tap: once to raise it, again to lower it.'),
      sldCtl('Aim help', 0, 1, .05, S.aas ?? 1, sv(v => S.aas = v), null, 'How strongly the monster\'s blows are pulled onto a hunter you nearly aim at, and how much the view slows over a target with a controller or touch.'),
      btnCtl('Every control', 'Reset all', () => dlgOpen({title: 'Reset every control?', text: 'Keys, mouse, controller buttons, touch layouts and these settings go back to how the game comes.', buttons: [['Keep mine', 'txt'], ['Reset all', 'big', () => { ctlResetAll(); drawSet() }]], focus: 0}), 'Keyboard, mouse, controller and touch, all back to the start.'));
  } else if (c == 'touch') {
    const x = (k, n) => togCtl(n, S.x[k], sv(v => { S.x[k] = v; buildTouch() }), 'A button of its own for this. The main buttons already work out what you mean.');
    const ori = touchOri() == 'P' ? 'upright' : 'sideways';
    p.append(
      segCtl('Layout', Object.entries(TLY).map(([k, v]) => [k, v[0]]), S.tly, sv(v => { S.tly = v; Object.assign(S, JSON.parse(JSON.stringify(TLY[v][1]))); S['pos' + touchOri()] = S.pos; buildTouch() }), 'Ready-made button layouts. Left-handed puts the stick on the right.'),
      btnCtl('Buttons, phone ' + ori, 'Move and resize', () => openEdit(), 'Drag each button where your thumbs want it; tap one to change its size and how much it shows. Upright and sideways each keep their own layout.'),
      togCtl('Show the thumb stick', S.vis, sv(v => { S.vis = v; buildTouch() }), 'The ring under your left thumb. It works the same when hidden.'),
      sldCtl('Button visibility', .25, 1, .05, S.op, sv(v => { S.op = v; buildTouch() }), null, 'Fainter buttons show more of the woods.'),
      setHead('Extra buttons'), x('drop', 'Drop'), /* Throw is always there while you hold something (86-hud-touch) */ x('light', 'Torch or flashlight'), x('bind', 'Tie off your wound'), x('view', 'First or third person'), x('roar', 'Roar'),
      btnCtl('Every touch button', 'Reset', () => { S.posL = {}; S.posP = {}; S.size = 1; S.op = 1; S.x = {}; S.tly = 'std'; S.swap = false; S.stick = 'float'; S.vis = true; touchPosSync(); saveAll(); buildTouch(); drawSet() }, 'Both layouts, sizes and extra buttons back to the start.'));
  } else if (c == 'kb') {
    const lay = v => { const go = keep => { S.kbl = v; if (!keep) S.kb = {}; bindSync(); saveAll(); drawSet() };
      if (Object.keys(S.kb || {}).length) dlgOpen({title: 'Use the ' + KBL[v][0] + ' layout?', text: 'You have changed some keys yourself. Keep your changes on top of the new layout, or start clean?', buttons: [['Cancel', 'txt'], ['Start clean', 'sm', () => go(0)], ['Keep my changes', 'big', () => go(1)]]});
      else go(1) };
    p.append(segCtl('Layout', Object.entries(KBL).map(([k, v]) => [k, v[0]]), S.kbl, lay, 'Ready-made key layouts. Pick one, then change anything below.'),
      showAll(), btnCtl('Every key and mouse button', 'Reset', () => { bindReset('kb'); drawSet() }, 'Every key and mouse button back to the layout above.'),
      setNote('Any key, mouse button (left, right, middle, back, forward) or the wheel can do anything. Each action takes two.'));
    drawBinds(p, 'kb');
  } else {
    const g = padOf();
    p.append(setNote(g ? 'Connected: ' + g.id.replace(/\(.*$/, '').trim().slice(0, 40) : 'Connect a controller and press any button on it.'),
      segCtl('Layout', Object.entries(PLY).map(([k, v]) => [k, v[0]]), S.ply, sv(v => { S.ply = v }), 'Ready-made button layouts for a controller. Pick one, then change any button below.'),
      sldCtl('Stick dead zone', .05, .4, .01, padDz(), sv(v => S.dz = v), x => round(x * 100) + '%', 'How far a stick moves before it counts. Raise it if your view drifts on its own.'),
      sldCtl('Vibration', 0, 1, .05, S.vib ?? 1, sv(v => { S.vib = v; rumble(.7, 160) }), null, 'How hard the controller shakes when you are hit or fire.'),
      showAll(), btnCtl('Every controller button', 'Reset', () => { bindReset('pad'); drawSet() }, 'Every button back to the layout above.'));
    drawBinds(p, 'pad');
  }
}
/* everything about controls back to how the game comes */
function ctlResetAll() {
  Object.assign(S, {kb: {}, pb: {}, kbl: 'wasd', ply: 'std', posL: {}, posP: {}, size: 1, op: 1, x: {}, tly: 'std', swap: false, stick: 'float', vis: true,
    dz: .17, vib: 1, aas: 1, sens: 1, inv: false, runToggle: false, aimToggle: false, ctlAdv: false});
  delete S.crouchToggle; touchPosSync(); bindSync(); saveAll(); if (typeof buildTouch == 'function') buildTouch();
}

/* ---------- pause without leaving full screen (polish.md A.1) ---------- */
/* in full screen Chromium can let Esc reach the game (so it pauses instead of leaving full screen); elsewhere P is the
   sure way, and the pause screen says which keys pause */
document.addEventListener('fullscreenchange', () => { try { if (fsOn() && navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {}) } catch (e) {} });
function pauseKeyNote() {
  let n = $('pKey'); if (!n) { n = el('p', 'dim pkey'); n.id = 'pKey'; const m = $('pause').querySelector('.pmain'); m && m.append(n) }
  const k = bindsOf('kb', 'pause').filter(Boolean).map(t => tokName('kb', t)), pd = bindsOf('pad', 'pause').filter(Boolean).map(padName);
  n.textContent = DEV == 'touch' ? '' : DEV == 'pad' ? (pd.length ? pd.join(' or ') + ' pauses and comes back.' : '') : ['Esc', ...k].join(' or ') + ' pauses and comes back.';
  n.hidden = !n.textContent;
}
{ const t0 = togglePause; togglePause = function (v) { t0(v); if (paused) pauseKeyNote(); /* nothing stays held across a pause */ BH.clear() } }
