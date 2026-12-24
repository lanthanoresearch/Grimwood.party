/* ===== The signal finder: the phone's second app (docs/work/hard-find.md, owner messages 155 and 158) =====
   In a night with places to get to (Escape, Objectives, the open woods), the phone in your hand has a finder beside the
   messages. It works for everybody: alone, with chat turned off, and for those too young for it. It is where the way is
   told, instead of on the screen (owner message 161), and it says again what has to be done.
   - A dial that turns with you, north marked on it. While you know no place, a needle leans towards the nearest flares and
     a distance jumps about: how far off both are depends on the bars (sigAt, 55e), and standing still steadies them.
     Without a signal (opt.way) it is a compass, and what you were told.
   - A place you have seen or been told of stands on the dial where it is, with its true distance.
   - What the others found comes in here in their words (and as a message, where chat works): one beep and a number on the
     button, never words across the woods. One press tells the others what you found.
   - Taking it out costs what the chat phone costs: a hand, and a light on your face (96h).
   Opening it: its own button by the chat button; its own key (Settings, Keyboard); on a controller View takes the phone out
   and LB or RB goes from one app to the other. */
const FN = {L: [], md: null, unread: 0, err: 0, dv: 0, dt: 0, still: 0, bars: -1, p0: null, a: null, dt2: 0, txt: ''};
/* does this night have places to get to, and am I one of those who look for them? */
const fnHas = () => { const S = phNight() && G.me && !G.me.mon && G.md && curStage(); return !!(S && (S.T || S.k == 'wait')) };
function fnWhy() {
  if (!fnHas()) return 'There is nothing to find tonight.';
  if (!alive(G.me)) return 'Your phone is out there with you.';
  return '';
}
/* its key: as set, or the first free one when another action or the push-to-talk key has that */
const fnKey = () => { const K = Object.entries(S.keys).filter(([a]) => a != 'find').map(a => a[1]), ptt = typeof pttKey == 'function' ? pttKey() : ''; return [S.keys.find, 'KeyZ', 'KeyM', 'KeyJ', 'KeyO', 'KeyB', 'KeyU'].find(k => k && !K.includes(k) && k != ptt && k != chatKey()) || 'KeyZ' };
const fnBtn = () => DEV == 'pad' ? padName(padMap().phone) : keyName(fnKey());
const fnTellHow = () => DEV == 'touch' ? 'Tell the others: tap the finder.' : 'Tell the others: take out the finder (' + fnBtn() + ').';
/* the others are still there to be told, and there is something to tell */
const fnCanTell = () => fnHas() && alive(G.me) && !!curStage().hid && !!untold(G.me) && hunters().some(h => h !== G.me && alive(h));
function fnTell() {
  if (!fnCanTell()) return false;
  IN.e.tell = 1; phBeep('send'); PH.upAt = performance.now(); return true;
}
const fnOpen = () => { if (PH.st != 'down' && PH.app == 'find') phClose(); else phOpen('find') };

/* ---------- what comes in ---------- */
function fnGot(by, words, i) {
  if (FN.md !== G.md) { FN.md = G.md; FN.L = []; FN.unread = 0 }
  const me = by === G.me, name = me ? 'You' : by ? cleanName(by.name) || 'Someone' : 'Someone';
  FN.L.push({me, name, x: words, i}); if (FN.L.length > 8) FN.L.shift();
  /* an AI person is seen with the phone in the hand while they send it */
  if (by && !by.own) { G.phLit[by.id] = {t: performance.now(), up: true}; const L = G.phLit[by.id]; setTimeout(() => { if (G.phLit[by.id] === L) delete G.phLit[by.id] }, 2600) }
  if (!chatWhy()) { chatAdd({me: me ? 1 : 0, id: me ? Net.id : by && by.own || 'ai' + (by ? by.id : 0), name: me ? cleanName(ME.name) || 'You' : name, x: words, k: 'all', n: 'fl' + i + '.' + (by ? by.id : 0), st: 'ok'}) }
  else if (!me) { phNew(PH.st != 'down' && PH.app == 'find'); phPop(name, words) }
  if (!me && !(PH.st != 'down' && PH.app == 'find') && chatWhy()) FN.unread++;
  FN.txt = ''; phDraw(); fnButton();
}

/* ---------- the screen ---------- */
{
  const F = el('div', 'phf'); F.id = 'phF'; F.hidden = true;
  F.innerHTML = '<canvas id="fnC" aria-hidden="true"></canvas><p class="fnd" id="fnD" aria-live="off"></p><p class="fnm" id="fnM" role="status"></p>';
  $('phL').before(F);
  const b = el('button', 'fnt round'); b.id = 'fnT'; b.type = 'button'; b.hidden = true;
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3"/><path class="nd" d="M15.6 8.2 13.4 13.4 8.2 15.8 10.6 10.6z"/></svg><kbd id="fnTk" hidden></kbd><i class="badge" id="fnTn" hidden></i>';
  const T = $('chT'); T.before(b); b.className = T.className.replace(/\b(kb|new)\b/g, '') + ' fnt';
  b.onclick = e => { e.stopPropagation(); fnOpen() };
}
/* the button by the chat button: on a touch screen always; with keys or a controller for the first minute (so you know the
   key) and while something waits, or while you have something to tell */
function fnButton() {
  const b = $('fnT'); if (!b) return;
  const on = fnHas() && alive(G.me) && playing() && !paused && $('pause').hidden && $('chP').hidden && PH.st == 'down', key = DEV == 'touch' ? '' : fnBtn();
  const say_ = FN.md === G.md && FN.unread || fnCanTell();
  b.hidden = !on || DEV != 'touch' && !say_ && G.t > 60;
  b.classList.toggle('kb', DEV != 'touch'); b.classList.toggle('lone', $('chT').hidden); b.classList.toggle('tell', fnCanTell());
  $('fnTk').textContent = key; $('fnTk').hidden = !key;
  const n = FN.md === G.md ? FN.unread : 0, N = $('fnTn'); N.textContent = n || '!'; N.hidden = !n && !fnCanTell();
  b.setAttribute('aria-label', 'Signal finder' + (n ? ', ' + n + ' new' : fnCanTell() ? ', you have a place to tell' : ''));
}
setInterval(() => { if (typeof G != 'undefined') fnButton() }, 500);
/* called by phDraw: true when the finder is what the screen shows */
function fnDraw() {
  const on = PH.app == 'find'; $('phF').hidden = !on; $('phS').classList.toggle('find', on); $('phS').querySelector('.phop').textContent = on ? 'FINDER' : 'GRIMNET'; if (!on) return false;
  FN.unread = 0; $('phW').hidden = $('phQ').hidden = $('phC').hidden = true;
  const pn = DEV == 'pad' ? i => padName(i) + ' ' : () => '', tell = fnCanTell();
  $('phK1').textContent = pn(1) + 'Close';
  $('phK2').textContent = tell ? (DEV == 'kb' ? 'Enter: tell them' : pn(0) + 'Tell them') : !chatWhy() ? DEV == 'pad' ? padName(5) + ' Messages' : 'Messages' : '';
  $('phK2').classList.toggle('fntell', tell); $('phB').classList.remove('pad');
  const S = curStage(), m = S && S.hid && FN.md === G.md && FN.L[FN.L.length - 1], w = wayOf(), K = fnKnown(), me = G.me;
  const t = tell ? 'You found flares. The others do not know.' : m ? m.name + ': ' + m.x : !S ? '' : K ? flareWords(K) : S.hid ? w < 3 ? 'Better high up, and standing still.' : 'No signal out here. Look for a red glow over the trees.'
    : S.k == 'wait' ? goalLine(S) : goalLine(S) + '. ' + (openTasks(S).length > 1 ? openTasks(S).map(x => goalWay(me, x)).slice(0, 3).join(' ') : openTasks(S).map(x => goalWay(me, x)).join(''));
  if ($('fnM').textContent != t) $('fnM').textContent = t;
  return true;
}
/* the nearest place I know (null: none yet) */
const fnKnown = () => { const S = curStage(), e = G.me; return S && S.hid ? seenTasks(S, e).sort((a, b) => dist2(a.p, e.pos) - dist2(b.p, e.pos))[0] || null : null };
/* the dial, some twenty times a second while it is in view */
function fnFrame(dt) {
  if (PH.app != 'find' || $('ph').hidden || !fnHas()) return;
  FN.dt2 += dt; if (FN.dt2 < .045) return; dt = min(.2, FN.dt2); FN.dt2 = 0;
  const C = $('fnC'), me = G.me, S = curStage(), w = wayOf(), K = fnKnown(), t = PH.t, T = S.hid ? S.T : openTasks(S);
  if ((FN.wt = (FN.wt || 0) + dt) > 1) { FN.wt = 0; fnDraw() }   // (the words follow you)
  /* standing still steadies it over a few seconds; walking shakes it up again at once */
  const v = hypot(me.vel[0], me.vel[2]); FN.still = clamp(FN.still + (v < .4 ? dt / 3.5 : -dt * 1.4));
  const sig = w < 3 ? sigAt(me.pos) : 0; FN.sig = FN.sig == null ? sig : damp(FN.sig, sig, 2, dt);
  const bars = w > 2 ? 0 : clamp(ceil(FN.sig * 4 + sin(t * .9) * .25), 0, 4);
  if (bars != FN.bars) { FN.bars = bars; const B = $('phSig'); B.dataset.n = bars; [...B.children].forEach((b, i) => b.classList.toggle('off', i >= bars)) }
  let brg = null, txt = '';
  if (K) { brg = atan2(K.p[0] - me.pos[0], K.p[2] - me.pos[2]); txt = fmtDist(dist2(K.p, me.pos)) }
  else if (w < 3 && T.length) {
    /* (close to it the signal is good whatever is in the way) */
    const n = T.map(x => x.p).sort((a, b) => dist2(a, me.pos) - dist2(b, me.pos))[0], bad = (1 - .8 * FN.sig) * (1 - .6 * FN.still) * clamp(dist2(n, me.pos) / 140, .12, 1);
    brg = atan2(n[0] - me.pos[0], n[2] - me.pos[2]) + bad * (phN(t * .23, 3) * 2.2 + phN(t * .9, 8) * .55);
    if ((FN.dv -= dt) <= 0) { FN.dv = .7 + random() * .9; FN.dr = max(20, dist2(n, me.pos) * (1 + (random() - .5) * 1.3 * bad)); FN.dr = round(FN.dr / 20) * 20 }
    txt = bars ? 'about ' + fmtDist(FN.dr) : 'no signal'; if (!bars) brg = null;
  }
  if ($('fnD').textContent != txt) $('fnD').textContent = txt;
  $('fnD').hidden = !txt;
  /* the needle has weight: it swings to where it wants to point and overshoots a little */
  const look = IN.yaw;
  if (brg != null) {
    if (FN.a == null) { FN.a = brg; FN.av = 0 }
    for (let k = 0, h = dt / 4; k < 4; k++) { FN.av = (FN.av || 0) + (wrapA(brg - FN.a) * 34 - (FN.av || 0) * 6.5) * h; FN.a += FN.av * h }
  } else FN.a = null;
  /* draw: dark ink on the amber glass */
  const q = min(2, devicePixelRatio || 1), W = C.clientWidth, H = C.clientHeight; if (!W || !H) return;
  if (C.width != round(W * q) || C.height != round(H * q)) { C.width = round(W * q); C.height = round(H * q) }
  const c = C.getContext('2d'), R = min(W, H) / 2 - 9; c.setTransform(q, 0, 0, q, W * q / 2, H * q / 2); c.clearRect(-W, -H, 2 * W, 2 * H);
  c.strokeStyle = c.fillStyle = '#2a1505'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
  const at = (yaw, r) => { const a = -wrapA(yaw - look); return [sin(a) * r, -cos(a) * r] };   // a world direction on the dial: straight ahead is up
  for (let k = 0; k < 24; k++) { const a = k * TAU / 24, l = k % 6 ? k % 3 ? 3 : 5 : 8, p = at(a, R), o = at(a, R - l); c.globalAlpha = k % 3 ? .5 : 1; c.beginPath(); c.moveTo(...p); c.lineTo(...o); c.stroke() }
  c.globalAlpha = 1; c.font = '700 ' + max(9, R * .24).toFixed(0) + 'px ui-monospace,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [n, a] of [['N', PI], ['E', PI / 2], ['S', 0], ['W', -PI / 2]]) { const p = at(a, R - 8 - R * .14); c.globalAlpha = n == 'N' ? 1 : .55; c.fillText(n, ...p) }
  c.globalAlpha = 1;
  /* you, in the middle, looking up the dial */
  c.beginPath(); c.moveTo(0, -R - 6); c.lineTo(-4, -R + 1); c.lineTo(4, -R + 1); c.fill();
  if (FN.a != null) {
    const a = -wrapA(FN.a - look), L = R * .6; c.save(); c.rotate(a);
    c.beginPath(); c.moveTo(0, -L); c.lineTo(R * .13, 0); c.lineTo(-R * .13, 0); c.closePath(); c.globalAlpha = K ? 1 : .35 + .65 * FN.sig; c.fill();
    c.globalAlpha *= .8; c.beginPath(); c.moveTo(R * .13, 0); c.lineTo(0, L * .55); c.lineTo(-R * .13, 0); c.closePath(); c.stroke(); c.restore(); c.globalAlpha = 1;
  }
  /* every place I know: a small flame on the ring */
  if (S.hid) for (const x of seenTasks(S, me)) {
    const [u, w_] = at(atan2(x.p[0] - me.pos[0], x.p[2] - me.pos[2]), R), z = max(5, R * .13);
    c.fillStyle = '#e0ae62'; c.beginPath(); c.arc(u, w_, z + 2.5, 0, TAU); c.fill(); c.fillStyle = '#8a1a04';
    c.beginPath(); c.moveTo(u, w_ - z); c.quadraticCurveTo(u + z * 1.1, w_ + z * .1, u, w_ + z * .8); c.quadraticCurveTo(u - z * 1.1, w_ + z * .1, u, w_ - z); c.fill();
  }
}
/* ---------- keys and buttons ---------- */
addEventListener('keydown', e => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || PH.st == 'type' || typing()) return;
  if (e.code == fnKey() && fnHas()) { if (PH.st == 'down' && (!playing() || paused || uiBlocked())) return; e.preventDefault(); fnOpen(); return }
  if (PH.st == 'up' && PH.app == 'find' && e.code == 'Enter' && fnTell()) { e.preventDefault(); e.stopImmediatePropagation() }
}, true);
{
  /* the right-hand soft key does what it says */
  const k0 = $('phK2').onclick; $('phK2').onclick = e => { if (PH.app != 'find') return k0(e); if (fnTell()) return; if (!chatWhy()) phOpen(DEV == 'pad' ? 'up' : 'type') };
}
/* the controller, while the phone is out (P: pressed just now): true when the finder took it */
function fnPad(P) {
  const both = fnHas() && !chatWhy();
  if (both && (P(4) || P(5))) { phBeep('key'); phOpen(PH.app == 'find' ? 'up' : 'find'); return true }
  if (PH.app != 'find') return false;
  if (P(0)) fnTell(); if (P(1)) phClose();
  return true;
}
