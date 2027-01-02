/* ===== Controls: any key, mouse button, wheel turn or controller button for anything (docs/work/controls.md; owner
   messages 2, 17, 70, 103, 210) =====
   Every action has two bindings on each device: keyboard and mouse (a key by its code, a mouse button M0-M4, the wheel
   WU/WD) and controller (a button bN, a stick or trigger direction aN+ / aN-). What you change is kept in S.kb / S.pb
   (action -> [first, second]); the rest comes from the ready-made layout (S.kbl, S.ply).
   The monster and the people share most verbs; the ones only one of them has are actions of their own (c), so one key
   can be the light for a person and the grab for the monster without a clash.
   Input from every device goes through one place (bindTok), which turns "this went down" into the action.
   S.keys (the first key of each action) is kept up to date for what shows a key's name, and for older saves. */

/* c: a everyone in a night, h people, m the monster, s watching others after you die, u any time in a night.
   g: the heading it stands under. What each control really does, job by job: 80b-jobs */
const ACTS = [
  {id: 'fwd', g: 'Move', n: 'Forward', c: 'a', k: ['KeyW']},
  {id: 'back', g: 'Move', n: 'Back', c: 'a', k: ['KeyS']},
  {id: 'left', g: 'Move', n: 'Left', c: 'a', k: ['KeyA']},
  {id: 'right', g: 'Move', n: 'Right', c: 'a', k: ['KeyD']},
  {id: 'run', g: 'Move', n: 'Run', c: 'a', k: ['ShiftLeft'], p: ['b10']},
  {id: 'jump', g: 'Move', n: 'Jump', c: 'a', k: ['Space'], p: ['b0']},
  {id: 'crouch', g: 'Move', n: 'Crouch, crawl, stand', c: 'a', k: ['KeyC'], p: ['b1']},
  {id: 'prone', g: 'Move', n: 'Lie down or get up', c: 'h', k: ['KeyZ'], p: ['b11']},
  {id: 'use', g: 'Hands', n: 'Use', c: 'a', k: ['M0', 'Slash'], p: ['b7']},
  {id: 'aim', g: 'Hands', n: 'Aim', c: 'a', k: ['M2', 'ShiftRight'], p: ['b6']},
  {id: 'cancel', g: 'Hands', n: 'Cancel', c: 'a', k: ['Tab'], p: ['b11']},
  {id: 'act', g: 'Hands', n: 'Pick up, climb, help', c: 'a', k: ['KeyE'], p: ['b2']},
  {id: 'drop', g: 'Hands', n: 'Drop what you hold', c: 'a', k: ['KeyG'], p: ['b4']},
  {id: 'sback', g: 'Hands', n: 'Back', c: 'h', k: ['KeyY', 'M3'], p: ['b14'], d: 'Swap what you hold with what is on your back.'},
  {id: 'flare', g: 'Hands', n: 'Belt', c: 'h', k: ['KeyR'], p: ['b15'], d: 'Take out what you used last, or put it away. Hold it to choose. 1 to 5 take one too.'},
  {id: 'bind', g: 'Hands', n: 'Tie off your wound', c: 'h', k: ['KeyH'], p: ['b5']},
  {id: 'ask', g: 'Hands', n: 'Ask a teammate for what they carry', c: 'h', k: ['KeyU'], p: ['b2']},
  {id: 'light', g: 'Light and gear', n: 'Light', c: 'h', k: ['KeyF'], p: ['b3']},
  {id: 'dropl', g: 'Light and gear', n: 'Drop your light', c: 'h', k: ['KeyX'], p: ['b14']},
  {id: 'torch', g: 'Light and gear', n: 'Torch or flashlight higher', c: 'h', k: ['KeyT', 'WU'], p: ['b12'], d: 'From high it goes round to low again.'},
  {id: 'torchDn', g: 'Light and gear', n: 'Torch or flashlight lower', c: 'h', k: ['WD'], p: ['b3']},
  {id: 'gogg', g: 'Light and gear', n: 'Goggles on or off', c: 'h', k: ['KeyQ'], p: ['b13']},
  {id: 'head', g: 'Light and gear', n: 'Take off goggles or helmet', c: 'h', k: ['KeyN'], p: ['b13']},
  {id: 'sight', g: 'The monster', n: 'Ability', c: 'm', k: ['KeyQ'], p: ['b3'], d: 'What your monster can do. The Beast sees heat. The Pale One sees sound. The Skinwalker changes shape.' + (MTYPES[3].soon ? '' : ' The Shrike takes off and lands.')},
  {id: 'grab', g: 'The monster', n: 'Grab', c: 'm', k: ['KeyF'], p: ['b5'], d: 'Aim with empty hands grabs too.'},
  {id: 'roar', g: 'The monster', get n() { return callWord() }, c: 'm', k: ['KeyR'], p: ['b11'], d: 'The Beast roars, the Shrike screeches. The Pale One clicks: the sound shows it the woods. The Skinwalker as a person calls out.'},
  {id: 'map', g: 'The monster', n: 'Show or hide its map', c: 'm', k: ['KeyM'], p: ['b8']},
  {id: 'view', g: 'Look', n: 'First or third person', c: 'a', k: ['KeyV'], p: ['b12']},
  {id: 'lookL', g: 'Look', n: 'Look left', c: 'a', k: ['ArrowLeft']},
  {id: 'lookR', g: 'Look', n: 'Look right', c: 'a', k: ['ArrowRight']},
  {id: 'lookU', g: 'Look', n: 'Look up', c: 'a', k: ['ArrowUp']},
  {id: 'lookD', g: 'Look', n: 'Look down', c: 'a', k: ['ArrowDown']},
  {id: 'phone', g: 'Talk', n: 'Phone (text chat in a night)', c: 'h', k: ['Enter'], p: ['b8']},
  {id: 'talk', g: 'Talk', n: 'Talk (voice chat)', c: 'h', k: ['KeyB'], p: ['b8'], d: 'Hold it, or tap it: Settings, Voice and chat. With an open microphone it mutes you. On a controller it works in the lobby and the menus of a game too.'},
  {id: 'specN', g: 'Watching others, after you die', n: 'The next one', c: 's', k: ['M0', 'ArrowRight'], p: ['b5', 'b15']},
  {id: 'specP', g: 'Watching others, after you die', n: 'The one before', c: 's', k: ['M2', 'ArrowLeft'], p: ['b4', 'b14']},
  {id: 'specIn', g: 'Watching others, after you die', n: 'Closer', c: 's', k: ['WU', 'Equal'], p: ['b7']},
  {id: 'specOut', g: 'Watching others, after you die', n: 'Further away', c: 's', k: ['WD', 'Minus'], p: ['b6']},
  {id: 'pause', g: 'Menu', n: 'Menu', c: 'u', k: ['KeyP'], p: ['b9'], d: 'Esc opens and closes it too.'},
  ...JOB_ACTS,
];
const ACT = Object.fromEntries(ACTS.map(a => [a.id, a]));
/* an action that lived on another one's key in the layouts and in older saves: goggles with the monster's night sight,
   the monster's grab with the light */
const ACT_OF = {gogg: 'sight', grab: 'light'};
/* two actions made to share one input. Cancel only takes it while something is held back (85b), the monster roars with it the rest of the time, and Belt or Back can have it. And {held: tapped}, with how
   long to hold: goggles switched or taken off, the view or the light in your hand higher, Back or your light put down, the phone or your voice (owner message 358),
   your light on or off or held lower, and Cancel, which does nothing while nothing is held back, or lie down. Pick up does its own part at once; held on, it asks the
   teammate before you (owner message 488: nothing is without a control. Not on Crouch: each press of that is one step, however long it is held, message 284) */
const HOLD_OF = {head: ['gogg', 550], torch: ['view', 380], dropl: ['sback', 450], talk: ['phone', 240], torchDn: ['light', 400], prone: ['cancel', 380], ask: ['act', 500]};
const holdPair = (a, b) => !!HOLD_OF[a] && HOLD_OF[a][0] == b;
const bindPair = (a, b) => /^cancel,(roar|flare|sback)$/.test([a, b].sort().join()) || holdPair(a, b) || holdPair(b, a);
/* is there anything for the held one to do; without it the tapped one happens at once */
const holdHas = (a, e) => /^(prone|ask)$/.test(a) ? false : a == 'talk' ? !!vcs('voice') : a == 'head' ? !!e.nvg : /^torch/.test(a) ? !!lvKind(e) : !!e.lt;
/* is this action held on this input, because the one it is tapped for is on it too */
const bindHeld = (dev, a, t) => !!t && !!HOLD_OF[a] && bindHas(dev, HOLD_OF[a][0], t);

/* ---------- the bindings ---------- */
/* what the ready-made layout gives an action. In a layout (80 KBL) a is the first key, a2 the second */
function bindDef(dev, a) {
  const A = ACT[a]; if (!A) return [null, null];
  if (dev == 'kb') { const L = (KBL[S.kbl] || KBL.wasd)[1], o = ACT_OF[a]; return [L[a] ?? (o ? L[o] : null) ?? A.k[0] ?? null, L[a + '2'] ?? A.k[1] ?? null] }
  const L = (PLY[S.ply] || PLY.std)[1];
  return [L[a] != null ? 'b' + L[a] : (A.p || [])[0] ?? null, (A.p || [])[1] ?? null];
}
const bindsOf = (dev, a) => { const o = ((dev == 'kb' ? S.kb : S.pb) || {})[a]; return Array.isArray(o) ? [o[0] ?? null, o[1] ?? null] : bindDef(dev, a) };
const bindMine = (dev, a) => !!((dev == 'kb' ? S.kb : S.pb) || {})[a];   // changed by you
/* the same change without saving (moving old saves over) */
function bindSet_(dev, a, b) {
  const k = dev == 'kb' ? 'kb' : 'pb', d = bindDef(dev, a), o = {...S[k]}; o[a] = [b[0] || null, b[1] || null];
  if (d[0] == o[a][0] && d[1] == o[a][1]) delete o[a];   // back to exactly the layout's: forget the change
  S[k] = o;
}
function setBind(dev, a, slot, tok) { const b = bindsOf(dev, a); b[slot] = tok || null; bindSet_(dev, a, b); bindSync(); saveAll() }
function bindReset(dev, a) { const k = dev == 'kb' ? 'kb' : 'pb'; if (a) { const o = {...S[k]}; delete o[a]; S[k] = o } else S[k] = {}; bindSync(); saveAll() }
/* S.keys: the first real key of each action that had one before there were two (older code, other devices of the account) */
function bindSync() { const K = {}; for (const a in KEYS0) { const b = bindsOf('kb', a); K[a] = b.find(t => t && !/^(M\d|W[UD])$/.test(t)) || '' } S.keys = K }
/* what a player had set before (S.keys, S.vc.key and ckey, S.padk) comes along once, exactly as it was. What the game
   added since then keeps off the keys they had picked */
function bindMove() {
  S.kb = S.kb && typeof S.kb == 'object' ? S.kb : {}; S.pb = S.pb && typeof S.pb == 'object' ? S.pb : {}; S.sep = S.sep && typeof S.sep == 'object' ? S.sep : {};
  if (S.bv >= 1) { bindMove2(); bindMove3(); return } S.bv = 3; S.kb = {}; S.pb = {}; S.vib = S.shake ?? 1;   // (the shaking of a controller was the camera's setting)
  const K = {...KEYS0, ...(KBL[S.kbl] || KBL.wasd)[1], ...S.keys}, V = S.vc || {}, had = Object.keys(KEYS0), old = new Set(had.map(a => K[a])), mine = new Set;
  /* Belt and Back came later than many of these keys: they keep off a key you had picked yourself */
  if (/^Digit/.test(K.flare) && !/^(ijkl|arrows)$/.test(S.kbl)) K.flare = KEYS0.flare;
  const tk = [V.key, V.ckey || (had.some(b => K[b] == 'Enter') ? 'KeyY' : 'Enter')];
  for (const a of ['flare', 'sback']) if (!K[a] || tk.includes(K[a]) || had.some(b => b != a && b != 'roar' && K[b] == K[a])) K[a] = SLOT_KEYS.find(k => !tk.includes(k) && !had.some(b => K[b] == k)) || null;
  const put = (a, t) => { mine.add(a); bindSet_('kb', a, [t, bindDef('kb', a)[1]]) };
  for (const a of had) put(a, K[a]); for (const a in ACT_OF) put(a, K[ACT_OF[a]]);
  put('phone', V.ckey || (old.has('Enter') ? 'KeyY' : 'Enter')); old.add(bindsOf('kb', 'phone')[0]);
  put('talk', V.key || ['KeyB', 'KeyZ', 'CapsLock', 'Backquote'].find(k => !old.has(k)) || 'KeyB'); old.add(bindsOf('kb', 'talk')[0]);
  /* looking, using and aiming without a mouse: the next free keys (97e had it so) */
  const L = [['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], ['KeyA', 'KeyD', 'KeyW', 'KeyS'], ['KeyJ', 'KeyL', 'KeyI', 'KeyK'], ['Numpad4', 'Numpad6', 'Numpad8', 'Numpad5']].find(q => q.every(c => !old.has(c))) || [];
  ['lookL', 'lookR', 'lookU', 'lookD'].forEach((a, i) => { bindSet_('kb', a, [L[i], bindDef('kb', a)[1]]); old.add(L[i]) });
  for (const [a, q] of [['use', ['Slash', 'KeyE', 'NumpadEnter']], ['aim', ['ShiftRight', 'Quote', 'KeyQ']]]) { const c = q.find(c => !old.has(c)); bindSet_('kb', a, [bindDef('kb', a)[0], c]); old.add(c); mine.add(a) }
  for (const A of ACTS) if (!A.job && !mine.has(A.id) && A.c != 's' && !/^look/.test(A.id)) { const b = bindsOf('kb', A.id), n = b.map(t => old.has(t) ? null : t); if (n[0] != b[0] || n[1] != b[1]) bindSet_('kb', A.id, n) }
  /* a controller's buttons changed one by one, with the first list of them (S.padk: action -> number, -1 none) */
  const P = S.padk || {}; for (const a in P) for (const b of a == 'menu' ? ['pause'] : a == 'light' ? ['light', 'sight'] : a == 'head' ? ['head', 'gogg'] : a == 'view' ? ['view'] : a == 'dropl' ? ['dropl'] : a == 'gog' ? ['gogg'] : [a]) if (ACT[b]) bindSet_('pad', b, [P[a] >= 0 ? 'b' + P[a] : null, bindDef('pad', b)[1]]);
}
/* later still (S.bv 2): Belt and Back where the two flare keys were. Belt has the flare gun's, where you had picked one yourself; else the
   new ones keep off everything you had changed */
const SLOT_KEYS = ['KeyR', 'KeyY', 'KeyU', 'KeyO', 'KeyJ', 'KeyK', 'KeyL', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];
function bindMove2() {
  if (S.bv >= 2) return; S.bv = 2; const later = [['kb', 'ask'], ['pb', 'prone']].filter(([k, a]) => !S[k][a]); for (const [k, a] of later) S[k] = {...S[k], [a]: [null, null]};/* (they came after these two: bindMove3) */ delete S.kb.hflare; delete S.pb.hflare;
  for (const j of ['sling', 'tq']) { if (S.sep[j]) { S.sep = {...S.sep}; delete S.sep[j] } const o = j == 'tq' ? 'oTq' : 'oSling'; delete S.kb[o]; delete S.pb[o] }
  for (const [dev, F] of [['kb', SLOT_KEYS], ['pad', ['b15', 'b14', 'b13', 'b12', 'b11']]]) for (const a of ['flare', 'sback']) {
    const b = bindsOf(dev, a), n = b.map(t => t && bindClash(dev, a, t).length ? null : t); if (n[0] == b[0] && n[1] == b[1]) continue;
    if (!n[0]) n[0] = F.find(t => !bindClash(dev, a, t).length) || null; bindSet_(dev, a, n);
  }
  for (const [k, a] of later) { S[k] = {...S[k]}; delete S[k][a] }
}

/* and then (S.bv 3, owner message 488) everything got a control from the start: the ones that had none keep off what you had changed */
function bindMove3() {
  if (S.bv >= 3) return; S.bv = 3;
  for (const [dev, a, F] of [['kb', 'ask', SLOT_KEYS], ['pad', 'grab', ['b5', 'b15', 'b14', 'b13']], ['pad', 'torchDn', ['b3', 'b13', 'b15']], ['pad', 'prone', ['b11', 'b13', 'b15']], ['pad', 'ask', ['b2', 'b15']]]) {
    const b = bindsOf(dev, a); if (!b.some(t => t && bindClash(dev, a, t).length)) continue;
    const t = F.find(t => !bindClash(dev, a, t).length); bindSet_(dev, a, [t || null, null]);
  }
}

/* ---------- names ---------- */
const MOUSE_N = ['Left click', 'Middle click', 'Right click', 'Mouse back', 'Mouse forward'];
function tokName(dev, t) {
  if (!t) return 'Not set'; if (dev != 'kb') return padName(t);
  if (/^M\d$/.test(t)) return MOUSE_N[+t[1]] || 'Mouse button ' + (+t[1] + 1);
  return t == 'WU' ? 'Wheel up' : t == 'WD' ? 'Wheel down' : keyName(t);
}
/* an action's binding for what you are playing with now, short (prompts and hints) */
function bindLbl(a) { const d = devShown() == 'pad' ? 'pad' : 'kb', t = bindsOf(d, a).find(Boolean); return (bindHeld(d, a, t) ? 'Hold ' : '') + (t == 'M0' ? 'Click' : tokName(d, t)) }
/* is this controller button (or key) one of an action's */
const bindHas = (dev, a, t) => bindsOf(dev, a).includes(t);

/* ---------- clashes ---------- */
/* two actions only clash if they can both be wanted at the same moment */
const ctxOver = (a, b) => a == 'u' || b == 'u' || (a == 's' || b == 's' ? a == b : a == 'a' || b == 'a' || a == b);
/* a job's own action is only there once you have asked for it; and under 18 nothing about chat and voice is (80b-age) */
const jobShown = A => A.job ? !!(S.sep && S.sep[A.job]) : !(ageMinor() && /^(phone|talk)$/.test(A.id));
/* the other actions already on this input, as [action, slot] */
function bindClash(dev, a, tok) {
  const o = []; if (!tok) return o;
  for (const A of ACTS) if (A.id != a && jobShown(A) && ctxOver(A.c, ACT[a].c) && !bindPair(a, A.id)) bindsOf(dev, A.id).forEach((t, i) => { if (t == tok) o.push([A.id, i]) });
  return o;
}

bindMove(); bindSync();

/* ---------- from an input to the action ---------- */
const BH = new Map();     // action -> the inputs holding it down right now ('kb:KeyW', 'pad:b7', ...)
/* is the action wanted right now: in a night, alive or watching, the monster's or a person's */
function actLive(a) {
  const c = ACT[a].c, me = G.me;
  /* talking also works in the lobby and on the results */
  if (a == 'talk') return chatGame() && !chatMon() && (DEV != 'pad' || playing() && !navUi());
  if (!playing()) return false;
  if (a == 'pause') return !navUi() || !$('pause').hidden && navTop()?.root == $('pause');
  if (navUi()) return false;
  if (a == 'phone') return true;
  if (!me) return false;
  const dead = !alive(me);
  if (c == 's') return dead;
  /* turning the view is wanted after you die too */
  if (dead) return /^look/.test(a);
  return c == 'a' || c == 'u' || (c == 'm') == !!me.mon;
}
/* an input went down (on 1) or up (on 0). dev: 'kb' (keys, mouse, wheel) or 'pad'. Returns whether it did something */
function bindTok(dev, tok, on) {
  const key = dev + ':' + tok; let any = false;
  if (!on) { if (IN.cpk == key) IN.cp = 0; for (const [a, h] of BH) if (h.delete(key)) { any = true; if (!h.size) { BH.delete(a); actOff(a, dev) } } return any }
  const L = ACTS.filter(A => jobShown(A) && bindHas(dev, A.id, tok) && actLive(A.id)).map(A => A.id), spec = L.some(a => ACT[a].c == 's');
  /* something being held back is called off, and that is all this press does (85b) */
  if (L.includes('cancel')) { if (BLT.on) { beltShut(); return true } const alone = L.filter(a => a != 'prone').length < 2; if ((alone ? cancelLoad : padCancel)()) return true }
  if (L.includes('cancel') && L.includes('prone')) { IN.cp = performance.now(); IN.cpk = key; any = true }   // (bindTick: held long enough, it lies you down)
  for (const a of L) {
    if (a == 'cancel' || spec && ACT[a].c != 's') continue;
    /* two on one input, one tapped and one held (HOLD_OF): the held one waits for bindTick, the tapped one for letting go.
       (A helmet comes off at once when there are no goggles to switch) */
    const hd = L.find(b => holdPair(b, a)), wait = hd && holdHas(hd, G.me);
    if (HOLD_OF[a] && L.includes(HOLD_OF[a][0]) && (holdHas(a, G.me) || a != 'head') || a == 'gogg' && hd && !wait) continue;
    let h = BH.get(a); if (!h) BH.set(a, h = new Set);
    const first = !h.size || h.has(key)/* its going up was never seen */; h.add(key); any = true;
    if (first) if (wait) IN.hp = {...IN.hp, [a]: [hd, performance.now(), tok]}; else actOn(a, dev, tok);
  }
  /* dead: the keys you walked left and right with go from one person to the next */
  if (!L.length && G.me && watching() && !navUi()) for (const [a, n] of [['left', -1], ['right', 1]]) if (bindHas(dev, a, tok)) { specGo(n); any = true }
  return any;
}
/* everything held is let go, and nothing it would have done on letting go happens (the window lost, a menu, the phone, a
   controller unplugged): no shot, no throw, no leap (47b) */
/* a menu of a game is up (the lobby, the results, the pause): the controller talks there with the same button, held or tapped as in
   a night. In a night bindTok has it */
const PTK = {on: 0};
const padTalkOk = () => DEV == 'pad' && navUi() && !!chatGame() && !chatMon() && !chatDead() && !!vcs('voice') && !BCAP;
function padTalk(B, was) {
  if (!PTK.on && padTalkOk() && padHit('talk', B, was)) { PTK.on = 1; vPttDown() }
  else if (PTK.on && !bindsOf('pad', 'talk').some(t => t && t[0] == 'b' && B[+t.slice(1)])) padTalkEnd();
}
function padTalkEnd() { if (PTK.on) { PTK.on = 0; vPttUp() } }
/* the controller is gone, or another way of playing took over: nobody is left talking */
function padTalkTick() { if (PTK.on && (DEV != 'pad' || !padOf())) padTalkEnd() }
function bindFree() { padTalkEnd(); beltShut(); letGoAll(); IN.cp = 0; if (BH.has('talk')) vPttUp(); BH.clear() }
/* what each action does when its input goes down */
function actOn(a, dev, tok) {
  const me = G.me, j = ACT[a].job; if (j) { jobOn(j); return }
  switch (a) {
    /* getting up can have a control of its own (80b-jobs) */
    case 'jump': if (/down|crawl/.test(me.state) && !jobHere('getup')) break; IN.e.jump = 1; IN.d.jump = 1; break;
    case 'run': runDown(); break;   // stops aiming first (47b)
    /* on a controller every press is a step, at once (47, owner message 284); the monster crouches and stands */
    case 'crouch': if (dev != 'pad') crDown(); else if (me.mon) IN.cr = !IN.cr; else crStep(); break;
    /* straight down to lying flat, or back up */
    case 'prone': stanceSet(IN.st == 2 ? 0 : 2); break;
    case 'use': IN.touchUse = 0; useDown(); break;
    case 'aim': aimDown(); break;
    /* on a controller a tap with nothing near puts down what you hold */
    case 'act': actDown(dev == 'pad' ? 1 : 0); break;
    case 'ask': actDown(0, 'ask'); break;
    case 'drop': if (me.mon && me.state == 'hold' && !jobHere('mrel') || !me.mon && !me.tool && !me.fh && me.lt && !jobHere('dlight')) break; IN.e.g = 1; break;
    case 'dropl': IN.e.x = 1; break;
    case 'light': if (!me.lt || jobHere(me.lt.k == 'flash' ? 'flash' : 'snuff')) IN.e.f = 1; break;
    case 'head': if (me.nvg || jobHere('helm')) IN.e.n = 1; break;
    case 'gogg': IN.e.q = 1; break;
    case 'flare': beltDown(dev); break;
    case 'sback': IN.e.sb = 1; break;
    case 'sight': IN.e.q = 1; IN.d.sight = 1;/* (kept down, the Shrike beats its wings again and again: 88t) */ break;
    case 'grab': if (me.state == 'hold' && !jobHere('finish')) break; IN.e.grab = 1; IN.d.grab = 1; break;
    case 'roar': IN.e.roar = 1; break;
    case 'view': S.fp = !S.fp; saveAll(); break;
    /* the wheel steps the light without going round; a key or button goes from high back to low */
    case 'torch': if (G.phase == 'play') torchNudge(1, !/^W/.test(tok)); break;
    case 'torchDn': if (G.phase == 'play') torchNudge(-1); break;
    case 'map': MONMAP.off = !MONMAP.off; break;
    case 'specN': case 'specP': if (watching()) specGo(a == 'specN' ? 1 : -1); break;
    case 'phone': phoneKey(); break;
    case 'talk': vPttDown(); if (vcs('mode') == 'open' && VC.live) toast(VC.selfMute ? 'You are muted.' : 'They can hear you again.', 2); break;
    case 'pause': togglePause(); break;
    default: IN.d[a] = 1;   // walking, looking, tying off, closer and further away
  }
}
/* and when it comes back up */
function actOff(a, dev) {
  if (ACT[a].job) return jobOff(ACT[a].job);
  /* let go before it was held long enough: the tap */
  if (IN.hp && a in IN.hp) { const t = IN.hp[a][2]; delete IN.hp[a]; actOn(a, dev, t) }
  switch (a) {
    case 'crouch': if (dev != 'pad') crUp(); else IN.d.crouch = 0; break;
    case 'use': useUp(); break;
    case 'flare': beltUp(); break;
    case 'aim': aimUp(); break;
    case 'act': actUp(); break;
    case 'ask': actUp('ask'); break;
    case 'talk': vPttUp(); break;
    default: IN.d[a] = 0;
  }
}
/* the monster's map, put away with its key (86 hud) */
const MONMAP = {off: false};
/* every frame, in menus too (86 padPoll) */
function bindTick(dt) {
  aimGuard();   // aiming never outlives what it was started with (47b)
  beltTick();   // the row of things on the belt (86d)
  keyLook(dt);  // turning with keys or buttons (97e)
  for (const a in IN.hp) { const [h, t, tok] = IN.hp[a]; if (performance.now() - t > HOLD_OF[h][1]) { delete IN.hp[a]; if (h == 'talk') { const k = (/^b\d/.test(tok) ? 'pad:' : 'kb:') + tok; BH.set('talk', new Set([k])) }/* (it lasts until that button is let go) */ actOn(h, DEV, tok) } }
  /* lie down or get up, on one button with Cancel */
  if (IN.cp && performance.now() - IN.cp > HOLD_OF.prone[1]) { IN.cp = 0; if (actLive('prone')) actOn('prone', DEV, IN.cpk.split(':')[1]) }
  padTalkTick();
}

/* ---------- keys, mouse buttons and the wheel ---------- */
addEventListener('keydown', e => {
  if (capt || e._nav || e.code == 'Escape' || typing(e.target) || e.target?.isContentEditable) return;
  const night = playing() && !navUi();
  /* (in a night no key is the browser's: Ctrl with a walking key would close the page) */
  if (night && (/Space|Tab|Arrow|Slash|Quote/.test(e.code) || e.ctrlKey || ACTS.some(A => bindHas('kb', A.id, e.code) && /^(F\d|Alt|Context|Backspace|Enter|Page|Home|End)/.test(e.code)))) e.preventDefault();
  if (e.repeat || !night && (e.ctrlKey || e.metaKey || e.altKey)) return;
  if (night && !kbPlays()) return;   // (another way of playing is chosen: 80d)
  if (night && beltDigit(e.code)) return;
  if (night) audioInit(); bindTok('kb', e.code, 1);
});
addEventListener('keyup', e => bindTok('kb', e.code, 0));
addEventListener('blur', () => { bindFree() });
/* a mouse button anywhere but on the woods (a menu, the lobby): only for talking */
addEventListener('mousedown', e => { if (e.button && !capt && DEV == 'kb' && (!playing() || navUi()) && bindHas('kb', 'talk', 'M' + e.button)) bindTok('kb', 'M' + e.button, 1) }, true);
addEventListener('mouseup', e => { if (e.button > 2 && playing()) e.preventDefault()/* back and forward are the game's here */; bindTok('kb', 'M' + e.button, 0) });
let wheelT = 0;
addEventListener('wheel', e => {
  if (!playing() || navUi() || abs(e.deltaY) < 1 || capt || !kbPlays()) return;
  const t = e.deltaY < 0 ? 'WU' : 'WD';
  if (BLT.open) { const now = performance.now(); if (now - wheelT > 90) { wheelT = now; beltStep(t == 'WU' ? -1 : 1) } return }
  /* watching others: as far as you turn it */
  const z = watching() ? bindHas('kb', 'specIn', t) ? -1 : bindHas('kb', 'specOut', t) ? 1 : 0 : 0; if (z) { orbZoom(exp(z * min(120, abs(e.deltaY)) * .0016)); return }
  /* one step per turn: a trackpad sends a stream of small ones */
  const now = performance.now(); if (now - wheelT < 180) return; wheelT = now;
  bindTok('kb', t, 1); bindTok('kb', t, 0);
}, {passive: true});

/* ---------- the controller: buttons and stick directions as inputs ---------- */
/* every input that is down now: 'b0'..'bN' (B: 86 padPoll), and 'aN+' / 'aN-' for a stick or trigger pushed past half way */
function padToks(g, B) {
  const o = new Set; B.forEach((v, i) => { if (v) o.add('b' + i) });
  g.axes.forEach((v, i) => { if (i == 9 && g.mapping != 'standard') return; if (v > .55) o.add('a' + i + '+'); else if (v < -.55) o.add('a' + i + '-') });
  return o;
}
let padTk = new Set;
/* what changed goes through bindTok; rel: only what was let go (a menu or the phone has the buttons) */
function padBinds(g, B, rel) {
  const now = padToks(g, B);
  for (const t of padTk) if (!now.has(t)) bindTok('pad', t, 0);
  if (!rel) for (const t of now) if (!padTk.has(t)) bindTok('pad', t, 1);
  padTk = now;
}
/* was one of an action's buttons pressed this frame */
const padHit = (a, B, was) => bindsOf('pad', a).some(t => t && t[0] == 'b' && B[+t.slice(1)] && !was[+t.slice(1)]);

/* ---------- setting one: the next key, click, wheel turn or button ---------- */
/* BCAP {dev, a, slot, t0, rest (the controller as it was)}: waiting; BCON {.., tok, cl}: it is taken, what now */
let BCAP = null, BCON = null;
const bindStop = () => { BCAP = BCON = null; capt = null };
function bindCapture(dev, a, slot) {
  const same = BCAP && BCAP.a == a && BCAP.slot == slot && BCAP.dev == dev; bindStop();
  if (!same) {
    if (dev == 'pad' && !padOf()) { toast('Connect a controller and press any button on it.', 4); return }
    const C = BCAP = {dev, a, slot, t0: performance.now(), armed: false}; capt = a;
    setTimeout(() => { C.armed = true }, 60);   // (the click that started it is not the answer)
    setTimeout(() => { if (BCAP === C) bindEnd() }, 10000);
  }
  drawSet();
}
/* done, or given up: the focus goes back to the box it was about */
function bindEnd() { const C = BCAP || BCON; bindStop(); if ($('set').hidden) { jobPend(); return } drawSet(); if (C) bindFocus(C.a, C.slot) }
function bindFocus(a, s) { if (DEV == 'touch') return; const b = $('pane').querySelector(`.key[data-a="${a}"][data-s="${s}"]`); if (b) NV.mode ? navFocus(b, true) : b.focus({preventScroll: true}) }
function bindGot(tok) {
  const C = BCAP; if (!C) return; const cl = bindClash(C.dev, C.a, tok);
  if (cl.length && bindsOf(C.dev, C.a)[C.slot] != tok) {
    bindStop(); BCON = {dev: C.dev, a: C.a, slot: C.slot, tok, cl}; drawSet();
    const b = $('pane').querySelector('.bcon button'); if (b && DEV != 'touch') { b.closest('.bcon').scrollIntoView({block: 'nearest'}); NV.mode ? navFocus(b, true) : b.focus({preventScroll: true}) } else if (b) b.closest('.bcon').scrollIntoView({block: 'nearest'});
    return;
  }
  /* the same one in the other box: it moves here */
  const b = bindsOf(C.dev, C.a); if (b[1 - C.slot] == tok) { b[1 - C.slot] = b[C.slot]; b[C.slot] = tok; bindSet_(C.dev, C.a, b); bindSync(); saveAll() } else setBind(C.dev, C.a, C.slot, tok);
  bindEnd();
}
/* it is taken: trade (the other gets this one's old input), or both have it */
function bindResolve(how) {
  const C = BCON; if (!C) return; const old = bindsOf(C.dev, C.a)[C.slot], q = JUI.pend; JUI.pend = null;
  /* a job that was just given its own control has it from here on, also when 'Do it anyway' says so later (81a jobGuard) */
  bindStop(); jobGuard(C.dev, () => { if (q) jobSplit(q.id, S.sep[q.id] || 1); setBind(C.dev, C.a, C.slot, C.tok); if (how == 'swap') C.cl.forEach(([o, i], n) => setBind(C.dev, o, i, n || bindClash(C.dev, o, old).length ? null : old)) });
  if (q && !q.was && !jobOwn(JOB[q.id], C.dev)) jobMerge(q.id);
  drawSet(); bindFocus(C.a, C.slot);
}
const bindClear = C => { bindStop(); jobGuard(C.dev, () => setBind(C.dev, C.a, C.slot, null)); drawSet(); bindFocus(C.a, C.slot) };
/* (before anything else sees them) */
addEventListener('keydown', e => {
  const C = BCAP; if (!C) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
  if (e.code == 'Escape') bindEnd(); else if (/^(Backspace|Delete)$/.test(e.code)) bindClear(C); else if (C.dev == 'kb' && e.code) bindGot(e.code);
}, true);
addEventListener('pointerdown', e => { if (BCAP && e.pointerType == 'touch') bindEnd() }, true);
addEventListener('mousedown', e => {
  /* (a press made after the box was asked, by its own time: on a slow computer it can be read before the timer has run) */
  if (!BCAP || !BCAP.armed && e.timeStamp < BCAP.t0 || DEV == 'touch') return;
  e.preventDefault(); e.stopImmediatePropagation();
  /* the click this press makes must not press what is under the pointer: only that button's own click */
  const b = e.button, ty = b == 0 ? 'click' : 'auxclick', eat = ev => { if (ev.button != b) return; ev.preventDefault(); ev.stopImmediatePropagation(); removeEventListener(ty, eat, true) };
  addEventListener(ty, eat, true); setTimeout(() => removeEventListener(ty, eat, true), 600);
  /* the side buttons are the browser's Back and Forward when they come up: not this once, or the settings would close */
  if (b > 2) { const up = ev => { if (ev.button != b) return; ev.preventDefault(); removeEventListener('mouseup', up, true) }; addEventListener('mouseup', up, true) }
  if (BCAP.dev == 'kb') bindGot('M' + b); else bindEnd();
}, true);
addEventListener('wheel', e => { if (!BCAP || BCAP.dev != 'kb' || !BCAP.armed || abs(e.deltaY) < 1) return; e.preventDefault(); e.stopImmediatePropagation(); wheelT = performance.now(); bindGot(e.deltaY < 0 ? 'WU' : 'WD') }, {capture: true, passive: false});
/* the controller (86 padPoll asks first): a new button, or a stick or trigger moved well away from where it rested */
function padCaptPoll(g, B) {
  const C = BCAP; if (!C) return false;
  if (!C.was) { C.was = [...B]; C.rest = [...g.axes]; return true }
  const i = B.findIndex((v, k) => v && !C.was[k]); C.was = B.map((v, k) => v && C.was[k]);
  let t = i >= 0 ? 'b' + i : null;
  for (let j = 0; !t && j < g.axes.length; j++) { const v = g.axes[j]; if (abs(v - (C.rest[j] || 0)) > .6 && abs(v) > .5 && !(j == 9 && g.mapping != 'standard')) t = 'a' + j + (v > 0 ? '+' : '-') }
  if (!t) return true;
  padTk = padToks(g, B); NV.wait = 1;   // (a stick still pushed does not move the focus as well)
  if (C.dev == 'pad') bindGot(t); else bindEnd();   // a key was asked for: a button gives up
  return true;
}

/* ---------- the lists in Settings, Controls ---------- */
function drawBinds(p, dev) {
  jobPend(); jobMissing(p, dev); let g = '';
  p.append(setHead(dev == 'kb' ? 'Keys' : 'Buttons'), setNote('Select a box, then press what you want. Each control takes two. "Jobs" shows all a control does, and gives any of it a control of its own.'));
  const row = (A, sub) => { p.append(bindRow(A, dev, sub)); if (BCON && BCON.dev == dev && BCON.a == A.id) p.append(bindTaken()) };
  /* a controller walks and looks with its sticks: buttons for that come last */
  const stick = A => dev == 'pad' && /^(fwd|back|left|right|look.)$/.test(A.id), L = ACTS.filter(A => !A.job && jobShown(A));
  for (const A of [...L.filter(A => !stick(A)), ...L.filter(stick)]) {
    const h = stick(A) ? 'Walk and look (the sticks do it; add buttons if you like)' : A.g; if (h != g) { g = h; p.append(setHead(h)) }
    row(A); if (JUI.open[A.id] && jobMany(A.id, dev)) p.append(jobList(A.id, dev));
    for (const O of jobRows(A.id)) row(O, 1);
  }
}
/* the input you pressed does something else already */
function bindTaken() {
  const C = BCON, old = bindsOf(C.dev, C.a)[C.slot], w = el('div', 'bcon'), r = el('div', 'row'), b = (t, c, f) => { const q = el('button', c, t); q.onclick = f; r.append(q) };
  w.setAttribute('role', 'alert'); w.append(el('p', null, `${tokName(C.dev, C.tok)} is "${C.cl.map(([o]) => ACT[o].n).join('" and "')}" now.`));
  b(old ? 'Trade places' : 'Move it here', 'sm', () => bindResolve('swap')); b('Use it for both', 'sm', () => bindResolve('both')); b('Cancel', 'txt', bindEnd);
  w.append(r); return w;
}
/* a controller walks and looks with its sticks */
const padStickN = a => /^(fwd|back|left|right)$/.test(a) ? padSwap() ? 'Right stick' : 'Left stick' : /^look/.test(a) ? padSwap() ? 'Left stick' : 'Right stick' : '';
/* one action's row: its name with what it does (81a), its two inputs, and the arrow that puts it back. sub: a job with a
   control of its own, under the one it came from */
function bindRow(A, dev, sub) {
  const r = el('div', 'sr kr2' + (sub ? ' sub' : '')), b = bindsOf(dev, A.id), on_ = BCAP && BCAP.dev == dev && BCAP.a == A.id;
  r.append(jobHead(A.id, dev, A.n));
  for (const s of [0, 1]) {
    const on = on_ && BCAP.slot == s, cl = bindClash(dev, A.id, b[s]), k = el('button', 'key' + (on ? ' w' : '') + (b[s] ? '' : ' none') + (cl.length ? ' clash' : ''), on ? dev == 'kb' ? 'Press a key' : 'Press a button' : b[s] ? (bindHeld(dev, A.id, b[s]) ? 'Hold ' : '') + tokName(dev, b[s]) : s ? 'Add' : dev == 'pad' && padStickN(A.id) || 'Not set');
    k.dataset.a = A.id; k.dataset.s = s; k.setAttribute('aria-label', `${A.n}, ${s ? 'second' : 'first'}: ${tokName(dev, b[s])}`); k.onclick = () => bindCapture(dev, A.id, s); r.append(k);
  }
  const z = el('button', 'kz'); z.innerHTML = svg('undo');
  if (sub) { z.setAttribute('aria-label', 'Put it back: ' + A.n); z.onclick = () => { jobMerge(A.job); drawSet() } }
  else { z.setAttribute('aria-label', 'Put back ' + A.n); z.disabled = !bindMine(dev, A.id); z.onclick = () => { bindReset(dev, A.id); drawSet(); bindFocus(A.id, 0) } }
  r.append(z);
  const two = new Set([0, 1].flatMap(s => bindClash(dev, A.id, b[s]).map(([o]) => ACT[o].n))); if (two.size) r.firstChild.append(el('small', 'bad', 'Same ' + (dev == 'kb' ? 'key' : 'button') + ' as "' + [...two].join('", "') + '"'));
  if (on_) { r.classList.add('capt'); r.firstChild.append(el('small', 'say', dev == 'kb' ? 'Press a key, a mouse button, or turn the wheel. Esc keeps the old one, Backspace leaves it empty.' : 'Press a button, or push a stick or trigger. Wait a few seconds to keep the old one. Backspace on a keyboard leaves it empty.')) }
  return r;
}
/* the parts of Settings, Controls (80 drawSet) for the keyboard and mouse, and for a controller */
function drawKb(p) {
  const own = () => Object.keys(S.kb).length, lay = v => {
    const go = keep => { const K = S.kb; S.kbl = v; S.kb = {}; if (keep) for (const a in K) bindSet_('kb', a, K[a]); bindSync(); saveAll(); drawSet() };
    if (own()) dlgOpen({title: 'Use the ' + KBL[v][0] + ' layout?', text: 'You changed some keys yourself.', buttons: [['Cancel', 'txt'], ['Keep my keys on top', 'sm', () => go(1)], ['Start clean', 'big', () => go(0)]]}); else go(0);
  };
  p.append(segCtl('Layout', Object.entries(KBL).map(([k, v]) => [k, v[0]]), S.kbl, lay, 'Ready-made key layouts. Pick one, then change anything below.'),
    ...ctlEvery('kb'));
  ctlRest(p, 'kb', [sldCtl('Turning with keys', .3, 2.5, .05, ctlOf('ks', 'kb'), v => ctlSet('ks', 'kb', v), times, 'How fast the view turns with the look keys.')]); ctlBack(p, 'kb');
  p.append(setNote('Without a mouse: ' + klkWords() + '.'));
  drawBinds(p, 'kb');
}
function drawPad(p) {
  const g = padOf(), sv = f => v => { f(v); saveAll() }, lay = v => {
    const go = keep => { const K = S.pb; S.ply = v; S.pb = {}; if (keep) for (const a in K) bindSet_('pad', a, K[a]); ctlSet('swap', 'pad', null)/* the sticks as this layout has them */; bindSync(); saveAll(); drawSet() };
    if (Object.keys(S.pb).length) dlgOpen({title: 'Use the ' + PLY[v][0] + ' layout?', text: 'You changed some buttons yourself.', buttons: [['Cancel', 'txt'], ['Keep my buttons on top', 'sm', () => go(1)], ['Start clean', 'big', () => go(0)]]}); else go(0);
  };
  p.append(setNote(g ? 'Connected: ' + g.id.replace(/\(.*$/, '').trim().slice(0, 40) : 'Connect a controller and press any button on it.'),
    segCtl('Layout', Object.entries(PLY).map(([k, v]) => [k, v[0]]), S.ply, lay, 'Ready-made button layouts. Pick one, then change anything below.'),
    ...ctlEvery('pad'),
    sldCtl('Vibration', 0, 1, .05, S.vib, sv(v => { S.vib = v; rumble(.7, 160) }), null, 'How hard the controller shakes.'));
  const z = (k, n, h) => sldCtl(n, 0, .5, .01, ctlOf(k, 'pad'), v => ctlSet(k, 'pad', v), pct, h);
  ctlRest(p, 'pad', [
    segCtl('Walk with', [[false, 'Left stick'], [true, 'Right stick']], padSwap(), v => ctlSet('swap', 'pad', v), 'The other stick looks around.'),
    z('dzm', 'Dead zone, walking stick', 'How far it moves before it counts. More if you walk by yourself.'),
    z('dzl', 'Dead zone, looking stick', 'How far it moves before it counts. More if your view drifts by itself.'),
    sldCtl('Trigger point', .05, .95, .05, ctlOf('trig', 'pad'), v => ctlSet('trig', 'pad', v), pct, 'How far you pull a trigger before it counts.')]); ctlBack(p, 'pad');
  drawBinds(p, 'pad');
}
