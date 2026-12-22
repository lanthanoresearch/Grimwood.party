/* ===== The phone in your hand (owner msg 94) =====
   In a night, game chat is a worn old mobile phone held in your hand at the side of the screen: a chunky handset of
   our own design (the "Corvid", graphite plastic, a small amber-lit screen, a cracked corner, rubber keys). The game
   never pauses: you see the woods past it and can walk while it is up.
   - It moves: sways with walking and more with running, bobs with breathing, shakes when you are hurt or the monster
     is near, lags behind the look, slides up when opened and down when put away.
   - Messages are bubbles on its little screen; what you type shows on it (a phone's own keyboard types into it).
   - Opening it: the chat key (Enter, 96b) types at once; Enter sends and keeps it up so you can walk and read; Enter
     again types; Esc puts it away. Touch: the chat button types (system keyboard), the soft keys close or send, a
     tap on the screen types again. Controller: View (Back/Share) takes it out with ready-made texts; the d-pad
     picks, A sends, B puts it away; the sticks still move and look.
   - A line that comes in while it is down: the phone lifts into view for a few seconds with a short quiet beep.
   - Lit, it is a very dim light: the AI monster's eyes count it (53-sense senseLight, G.phLit), and everyone sees a
     faint glow at your hands ('phl' messages, relayed by the server to the game).
   - Monsters have no phone (chatMon, 96b). In the lobby and on the results chat is the panel (96f).
   DOM and CSS only (one picture, one transform a frame while it is in view; nothing at all while it is put away). */
const PH = {st: 'down', slide: 1, sv: 0, peekT: 0, idleT: 0, sel: 0, t: 0, step: 0, yawP: null, pitP: null, lag: [0, 0], lagV: [0, 0], hurt: 0, fear: 0, life: null, key: '', raf: 0, last: 0, buzz: 0, lit: 0, sentLit: 0, litAt: 0, geo: null, gl: 0, tb: null, tbAt: 0, thread: null, drafts: {}};
/* ready-made texts for a controller (no keyboard to type with) */
const PH_QUICK = ['Over here!', 'Help me!', 'I see it!', 'Run!', 'Where are you?', 'On my way.', 'Found something.', 'Stay together.', 'I\'m hurt.', 'Behind you!'];
/* the handset's own units (232 wide): the box it is placed by (x, y, w, h), the window the lit screen
   (real text) sits in. The picture covers
   -84, -24, 488, 568 (the hand reaches past the box): .phv in social3-phone.css */
const PH_VB = [-56, -24, 344, 640], PH_LCD = [30, 58, 172, 192];
/* ---------- the handset and the hand that holds it ----------
   One picture, ray-marched from a small 3D scene (scripts/bake-phone-hand.py -> PH_ART, 96h-phone-art.js), lit by the
   phone's own screen and the night sky: the handset, and under it the light that falls on the skin. The light times
   your own skin colour gives your own hand. Drawn once for a look, then it is only moved. */
const PHA = {key: ''};
/* put the hand in your skin tone (nothing to do while your look stays the same; made ready as a night starts, below) */
function phSkin() {
  const ap = (G.me && G.me.ap) || (typeof ME != 'undefined' && ME.ap) || AP0, key = 's' + ap.sk;
  if (PHA.key == key) return; PHA.key = key;
  const im = new Image(); im.onload = () => { if (PHA.key == key) phTint(im, SKINC[ap.sk] || SKINC[1]) }; im.src = PH_ART;
}
function phTint(im, c) {
  const W = im.width, H = im.height >> 1, C = $('phV'); C.width = W; C.height = H * 2;
  const x = C.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0);
  const s = x.getImageData(0, 0, W, H * 2).data; C.height = H;
  const o = x.createImageData(W, H), d = o.data;
  /* sums are made in linear light: tables there and back */
  const lin = new Float32Array(256), back = new Uint8ClampedArray(2049);
  for (let i = 0; i < 256; i++) { const v = i / 255; lin[i] = v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }
  for (let i = 0; i <= 2048; i++) { const v = (i / 2048) ** 2; back[i] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) }   // (steps finer in the dark)
  const K = [0, 1, 2].map(k => lin.map(v => v * 1.6 * c[k])), n = W * H * 4;   // 1.6: how the bake stores the light on the skin
  for (let i = 0; i < n; i += 4) {
    const a = d[i + 3] = s[i + 3]; if (!a) continue;
    for (let k = 0; k < 3; k++) d[i + k] = back[Math.min(2048, Math.sqrt(lin[s[i + k]] + K[k][s[n + i + k]]) * 2048) | 0];
  }
  x.putImageData(o, 0, 0);
}
/* the crack in the glass, over the lit screen, from a knock at its top right corner */
const PH_CRACK = `<svg class="phx" viewBox="0 0 172 192" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M172 6L150 20L139 17L121 34L108 31M150 20L146 41L131 52L127 70M139 17L133 4M146 41L163 52L172 50M121 34L118 46" stroke="#1d0f05" stroke-opacity=".45" stroke-width="2.2"/>
<path d="M172 6L150 20L139 17L121 34L108 31M150 20L146 41L131 52L127 70M139 17L133 4M146 41L163 52L172 50M121 34L118 46" stroke="#fff6e0" stroke-opacity=".7" stroke-width=".8"/>
<path d="M161 0l-3 11 6 4z" fill="#fff4d8" fill-opacity=".18" stroke="none"/></g></svg>`;
{
  const R = el('div', 'ph'); R.id = 'ph'; R.hidden = true;
  R.innerHTML = '<div class="phm" id="phM"><div class="phb" id="phB"><canvas class="phv" id="phV" aria-hidden="true"></canvas><i class="phled"></i>' +
    '<div class="phs" id="phS"><div class="phst"><i class="phsig" id="phSig"><b></b><b></b><b></b><b></b></i><span class="phop">GRIMNET</span><span id="phClk">21:00</span><i class="phbat"><b></b><b></b></i></div>' +
    '<div class="phh" id="phH">Messages</div><button type="button" class="phw" id="phW" hidden></button><div class="phl" id="phL" role="log" aria-live="polite" aria-label="Game chat"></div><ol class="phq" id="phQ" hidden></ol>' +
    '<form class="phc" id="phC" autocomplete="off"><textarea id="phI" rows="1" maxlength="' + CHAT_MAX + '" enterkeyhint="send" spellcheck="true" aria-label="Write a message to everyone in this game"></textarea><span class="phn" id="phN"></span></form>' +
    '<div class="phsk"><button type="button" id="phK1">Back</button><button type="button" id="phK2">Write</button></div>' + PH_CRACK + '<i class="phgl"></i></div>' +
    '</div></div>';
  /* just before the touch controls: lifted (z-index) over them while held up, but a glance lies under them (social3-phone.css) */
  const T = $('touch'); if (T) T.before(R); else document.body.append(R);
  /* a focused input inside would scroll its box to show itself: the phone places itself, never scrolled */
  R.addEventListener('scroll', () => { R.scrollTop = 0; R.scrollLeft = 0 });
}
const phNight = () => chatNight() && G.phase == 'play' && !G.winner;
/* can the phone be out right now: a night, playing, someone to chat with, no menu over the game */
function phCan() {
  return phNight() && !chatWhy() && typeof playing == 'function' && playing() && !paused && $('pause').hidden && $('set').hidden && $('how').hidden && !DLG.on && $('chP').hidden;
}
/* take it out: 'type' (typing at once), 'up' (held, reading), 'peek' (lifted for a moment by a new line) */
function phOpen(st) {
  const why = chatWhy(); if (why) { toast(why, 4); return }
  if (!phCan()) return;
  audioInit && audioInit();
  const was = PH.st;
  PH.st = st; PH.idleT = 0; if (!PH.thread) CHAT.unread = 0; else if (st != 'peek') dmRead(PH.thread); PH.upAt = performance.now();
  if (was == 'down' || was == 'peek') { phBeep('open'); if (typeof IN != 'undefined' && st == 'type') IN.d = {} }
  if (st != 'peek') $('phB').classList.remove('gl');   // (a glance hides the box you write in)
  phWake(); phDraw();   // shown and drawn first: a hidden input cannot take the focus (nor bring up a phone's keyboard)
  if (st == 'type') { const i = $('phI'); i.focus({preventScroll: true}); IN.d = {}; phDraw() }
  else $('phI').blur();
  chatButtons();
}
function phClose() {
  if (PH.st == 'down') return;
  PH.st = 'down'; phTo(null); $('phI').blur(); phBeep('close'); phWake(); chatButtons();
}
/* whom you write to: a friend's id, or null for everyone in the game. What is written and not sent stays with the one it
   was for (words meant for a friend must never sit ready to go to everyone) */
function phTo(id) {
  id = id || null; if (PH.thread == id) return;
  const i = $('phI'); PH.drafts[PH.thread || ''] = i.value; PH.thread = id; i.value = PH.drafts[id || ''] || ''; PH.key = '';
}
/* a line came in (or went out): true when the phone shows it (in a night), so the fading lines stay away */
function phLine(l) {
  if (!phNight() || chatMon()) return false;
  if (!l.me) {
    phBeep('in');
    const B = $('phB'); B.classList.remove('new'); void B.offsetWidth; B.classList.add('new');   // the little light blinks
    if (PH.st == 'down' && vcs('feed') && phCan()) { PH.st = 'peek'; PH.peekT = 5.5; PH.upAt = performance.now(); PH.buzz = 1; phWake(); CHAT.unread = 0; if (DEV == 'pad' && typeof rumble == 'function') rumble(.25, 120); else if (DEV == 'touch' && S.shake && navigator.vibrate) try { navigator.vibrate(35) } catch (e) {} }
    else if (PH.st == 'peek') { PH.peekT = Math.max(PH.peekT, 4); PH.buzz = 1 }
    else if (PH.st != 'down') PH.buzz = .5;
  }
  /* glancing at a friend's message: the newest line wins; reading it: a line on the screen says there is more (phW) */
  if (PH.st == 'peek' && PH.thread && !l.me) phTo(null);
  if (PH.st != 'down' && !PH.thread) CHAT.unread = 0;
  phDraw();
  return true;
}
/* ---------- the screen ---------- */
const phClock = () => {
  /* 21:00 at nightfall, 05:30 at dawn */
  const k = G.len ? clamp(G.t / G.len) : 0, m = Math.round(21 * 60 + k * 510) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
function phDraw() {
  const L = $('phL'); if (!L || $('ph').hidden && PH.st == 'down') return;
  /* the game's messages, or a friend's private (end to end encrypted) messages that came in during the night (96c) */
  const th = PH.thread, f = th && typeof frById == 'function' && frById(th), fn = th ? cleanName(f && f.name) || 'A friend' : '';
  const dead = !th && chatDead();
  const lines = th ? dmThread(th).slice(-24).map(l => ({...l, id: l.me ? 'me' : th, name: fn, k: 'dm'})) : CHAT.L.slice(-24);
  $('phH').textContent = th ? fn + ' (private)' : dead ? 'The dead only' : 'Messages';
  $('phH').classList.toggle('dead', dead);
  $('phH').classList.toggle('dm', !!th);
  /* a private message waiting while you read the game's shows as a line that opens it; the same line leads back */
  const wait = !th && phWaiting(), nm = id => { const w = frById(id); return cleanName(w && w.name) || 'a friend' };
  const W = $('phW'), key = DEV == 'pad' ? 'D-pad right: ' : DEV == 'kb' ? 'Tab: ' : '', end = key ? '' : ' >'; W.hidden = !th && !wait;
  if (th) { W.dataset.id = ''; W.textContent = key + (CHAT.unread ? 'new in the game' : 'the game\'s messages') + end }
  else if (wait) { W.dataset.id = wait; W.textContent = key + 'new from ' + nm(wait) + end }
  const k = (th || '') + '|' + lines.map(l => (l.n || l.at) + l.st).join() + '|' + lines.length;
  if (k != PH.key) {
    PH.key = k; L.textContent = '';
    if (!lines.length) L.append(el('p', 'phe', th ? 'Write to ' + fn + '. Only they can read it.' : 'No messages yet.'));
    let last = '';
    for (const l of lines) {
      const b = el('div', 'phm1' + (l.me ? ' me' : '') + (l.k == 'dead' ? ' dead' : '') + (l.st == 'err' ? ' bad' : l.st == 'send' ? ' wait' : ''));
      if (!l.me && l.id != last) b.append(el('b', null, l.name + (l.k == 'dead' ? ' (dead)' : '')));
      last = l.id;
      b.append(el('span', null, chatText(l)));
      if (l.st == 'err') b.append(el('small', null, l.err || 'Not sent.'));
      if (th && !l.me) b.classList.add('dm');
      L.append(b);
    }
    L.scrollTop = L.scrollHeight;
  }
  /* the controller's ready-made texts, or the line being typed */
  const pad = DEV == 'pad' && PH.st == 'up';
  const Q = $('phQ'); Q.hidden = !pad;
  if (pad) {
    if (Q.childElementCount != PH_QUICK.length) { Q.textContent = ''; PH_QUICK.forEach(t => Q.append(el('li', null, t))) }
    [...Q.children].forEach((li, i) => li.classList.toggle('on', i == PH.sel));
    const on = Q.children[PH.sel]; if (on) on.scrollIntoView({block: 'nearest'});
  }
  $('phC').hidden = pad;
  const typing = PH.st == 'type', v = $('phI').value;
  $('phC').classList.toggle('on', typing);
  $('phI').placeholder = typing ? (dead ? 'To the dead...' : 'Write a message') : DEV == 'touch' ? 'Tap to write' : 'Press ' + keyName(chatKey()) + ' to write';
  $('phN').textContent = typing ? Array.from(v).length + '/' + CHAT_MAX : '';
  if (PH.fitV != v + '|' + typing) { PH.fitV = v + '|' + typing; phFit() }
  const pn = DEV == 'pad' ? i => padName(i) + ' ' : () => '';   // on a controller, which button does it
  $('phK1').textContent = pn(1) + (th ? 'Back' : 'Close');
  $('phK2').textContent = pad ? pn(0) + 'Send' : typing ? 'Send' : 'Write';
  $('phB').classList.toggle('pad', pad);
}
/* the status bar: the clock of the night, fewer bars deep in the woods */
function phStatus() {
  const c = phClock(); if ($('phClk').textContent != c) $('phClk').textContent = c;
  const me = G.me, d = me ? Math.hypot(me.pos[0], me.pos[2]) : 0, n = clamp(4 - Math.floor(d / 140), 1, 4);
  const S = $('phSig'); if (S.dataset.n != n) { S.dataset.n = n; [...S.children].forEach((b, i) => b.classList.toggle('off', i >= n)) }
}
/* ---------- sending ---------- */
function phSend(text) {
  if (PH.thread) {   // a private message to a friend (sealed on this device, 96c)
    const id = PH.thread; Promise.resolve(dmSend(id, text)).then(w => { if (w) phErr(w) });
    phBeep('send'); return true;
  }
  const why = chatSend(text);
  if (why) { phErr(why); return false }
  phBeep('send'); return true;
}
function phErr(why) {
  const L = $('phL'); const p = el('p', 'pherr', why); L.append(p); L.scrollTop = L.scrollHeight; PH.key = '';
  $('phB').classList.remove('no'); void $('phB').offsetWidth; $('phB').classList.add('no'); phBeep('err');
}
$('phC').onsubmit = e => {
  e.preventDefault();
  const i = $('phI');
  if (!i.value.trim()) { phOpen('up'); return }
  if (phSend(i.value)) { i.value = ''; phOpen(DEV == 'touch' ? 'type' : 'up') }   // on a phone the keyboard stays for the next line
};
$('phI').addEventListener('keydown', e => {
  if (e.code == 'Escape') { e.preventDefault(); e.stopPropagation(); phClose(); return }
  /* the line wraps over several lines like an old phone's, but Enter sends it (Shift+Enter too: one line per text) */
  if (e.key == 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); $('phC').requestSubmit(); return }
  if (e.code == 'Tab') { e.preventDefault(); e.stopPropagation(); phSwap(); return }
  if (!e.repeat && !/Enter|Backspace|Delete|Arrow/.test(e.code) && e.key.length == 1) phBeep('key');
  e.stopPropagation();
});
$('phI').addEventListener('input', e => {
  const i = $('phI');
  /* a phone's keyboard may put its Enter in as a line break: that sends */
  if (/[\r\n]/.test(i.value)) { i.value = i.value.replace(/[\r\n]+/g, ' ').trim(); if (e.inputType == 'insertLineBreak' || e.inputType == 'insertParagraph') { $('phC').requestSubmit(); return } }
  PH.idleT = 0; phDraw();
});
/* the box grows with what you write, up to four lines, then scrolls */
function phFit() {
  const i = $('phI'); if (!i) return;
  /* nothing written: one line (the hint would count as text, and before the phone has its size it wraps to many) */
  if (!i.value) { i.style.height = ''; return }
  i.style.height = 'auto';
  const lh = parseFloat(getComputedStyle(i).lineHeight) || 16;
  i.style.height = Math.min(i.scrollHeight, lh * 4 + 2) + 'px';
}
/* the system keyboard went away (or a click elsewhere): still held, no longer typing */
$('phI').addEventListener('blur', () => setTimeout(() => { if (PH.st == 'type' && document.activeElement != $('phI')) { PH.st = 'up'; phDraw() } }, 120));
$('phI').addEventListener('focus', () => { if (PH.st != 'type' && phCan()) { PH.st = 'type'; IN.d = {}; phDraw() } });
$('phK1').onclick = () => { if (PH.thread && PH.st != 'type') phThread(null); else if (PH.st == 'type' && PH.thread) { $('phI').blur(); PH.st = 'up'; phDraw() } else phClose() };
$('phW').onclick = phSwap;
/* the friend whose private message waits unread (none: undefined) */
const phWaiting = () => typeof DM != 'undefined' ? Object.keys(DM.unread || {}).find(id => DM.unread[id] > 0) : undefined;
/* between the game's messages and the waiting (or the last) friend's: Tab, the d-pad sideways, or a tap on the line */
function phSwap() {
  const id = PH.thread ? null : phWaiting() || PH.lastDm; if (!PH.thread && !id) return;
  phBeep('key'); phThread(id);
}
/* open a friend's private messages on the phone (null: back to the game's) */
function phThread(id) {
  phTo(id); PH.idleT = 0; if (id) PH.lastDm = id;
  if (id && typeof dmRead == 'function') dmRead(id);
  if (!id) CHAT.unread = 0;
  phDraw();
}
/* a friend's private message came in during the night (96c dmGot): on the phone, not a card over the game.
   False when the phone cannot show it (a monster, a menu up, game chat closed to you): the card shows it then */
function phDm(id) {
  if (!phNight() || chatMon() || !phCan()) return false;
  if ((PH.st == 'down' || PH.st == 'peek') && vcs('feed')) { phTo(id); PH.lastDm = id; PH.st = 'peek'; PH.peekT = 6; PH.upAt = performance.now(); PH.buzz = 1; phWake() }
  else if (PH.thread == id) { if (typeof dmRead == 'function') dmRead(id); PH.buzz = .5 }
  else PH.buzz = .5;   // reading the game's: the waiting line shows it
  phBeep('in'); phDraw(); return true;
}
$('phK2').onclick = () => { if (DEV == 'pad' && PH.st == 'up') phSend(PH_QUICK[PH.sel]); else if (PH.st == 'type' && $('phI').value.trim()) $('phC').requestSubmit(); else phOpen('type') };
$('phL').onclick = () => { if (PH.st != 'type') phOpen('type') };
/* keys while it is held (not typing): Enter types, Esc puts it away (before the pause screen takes Esc) */
addEventListener('keydown', e => {
  if (PH.st == 'down' || PH.st == 'type' || e.repeat) return;
  const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  if (e.code == 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); phClose() }
  else if (e.code == 'Tab' && PH.st == 'up') { e.preventDefault(); e.stopImmediatePropagation(); phSwap() }
}, true);
/* the controller: View takes it out or puts it away; while it is up, the d-pad, A and B are the phone's */
let phPadB = [];
function phPad(B, was) {
  const P = i => B[i] && !was[i];
  if (P(padMap().phone)) { if (PH.st == 'down' || PH.st == 'peek') phOpen('up'); else phClose(); return PH.st != 'down' }
  if (PH.st == 'down' || PH.st == 'peek') return false;
  if (PH.st == 'up') {
    if (P(12)) { PH.sel = (PH.sel + PH_QUICK.length - 1) % PH_QUICK.length; PH.idleT = 0; phBeep('key'); phDraw() }
    if (P(13)) { PH.sel = (PH.sel + 1) % PH_QUICK.length; PH.idleT = 0; phBeep('key'); phDraw() }
    if (P(0)) { phSend(PH_QUICK[PH.sel]); PH.idleT = 0 }
    if (P(14) || P(15)) { phSwap(); PH.idleT = 0 }
    if (P(1)) { if (PH.thread) phThread(null); else phClose() }
  }
  return true;
}

/* ---------- beeps: short and quiet, like an old handset's ---------- */
function phBeep(k) {
  const c = AU.ctx; if (!c || c.state != 'running' || !AU.m) return;
  const now = c.currentTime, out = c.createGain(); out.gain.value = k == 'key' ? .035 : .07; out.connect(AU.m);
  const tone = (f, t0, d, type = 'square') => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, now + t0); g.gain.linearRampToValueAtTime(1, now + t0 + .004); g.gain.setValueAtTime(1, now + t0 + d - .01); g.gain.linearRampToValueAtTime(0, now + t0 + d);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;   // a tiny speaker
    o.connect(g); g.connect(lp); lp.connect(out); o.start(now + t0); o.stop(now + t0 + d + .02);
  };
  if (k == 'key') tone(1400 + Math.random() * 120, 0, .03);
  else if (k == 'in') { tone(1318, 0, .07); tone(1760, .1, .09) }
  else if (k == 'send') { tone(1046, 0, .05); tone(1568, .07, .07) }
  else if (k == 'open') tone(1174, 0, .045);
  else if (k == 'close') tone(784, 0, .05);
  else if (k == 'err') { tone(392, 0, .09); tone(330, .11, .12) }
  setTimeout(() => out.disconnect(), 600);
}

/* ---------- where it sits and how it moves ---------- */
/* the size and resting place, from the visible part of the page (the system keyboard takes some of it) */
function phGeo() {
  const vv = window.visualViewport, W = innerWidth, V = vv ? vv.height : innerHeight, top0 = vv ? vv.offsetTop : 0;
  const typingTouch = PH.st == 'type' && DEV == 'touch' && V < innerHeight * .8;
  /* the lit screen: about a third of the height (never too small to read), the handset no wider than 60% */
  let lcdH = typingTouch ? V * .82 : clamp(V * .26, 150, 300);
  let s = Math.min(lcdH / PH_LCD[3], W * .58 / 232);
  lcdH = PH_LCD[3] * s;
  const H = PH_VB[3] * s, Wd = PH_VB[2] * s;
  /* the screen's bottom edge rests above the bottom, with the soft keys showing */
  const lcdBot = typingTouch ? top0 + V - 6 : top0 + V - Math.max(64, V * .2);
  const y = lcdBot - (PH_LCD[1] + PH_LCD[3] - PH_VB[1]) * s;
  const portrait = W < V;
  /* on a touch screen held sideways it keeps clear of the column of buttons at the right edge (attack, light, drop) */
  const x = portrait ? W - Wd * .86 : DEV == 'touch' ? W - Wd * .86 - Math.max(96, W * .12) : W - Wd - W * .045;
  return PH.gl && phGlance({s, H, Wd, x, y, V: top0 + V}, W, V, portrait) || {s, H, Wd, x, y, V: top0 + V};
}
/* a glance on a touch screen must be readable without taking the thumbs' buttons: where its lit screen would lie under
   them, held upright it is smaller and higher (the screen above the buttons, its keys behind them), sideways it stands
   beside them. Null: nothing in the way, or no touch buttons */
function phGlance(g, W, V, portrait) {
  if (DEV != 'touch') return null;
  const now = performance.now();
  if (!PH.tb || now - PH.tbAt > 400) { PH.tbAt = now; PH.tb = [...document.querySelectorAll('#touch .tb')].map(b => b.getBoundingClientRect()).filter(q => q.width) }
  const yG = g.y + .34 * (g.V - g.y + 30), at = (x, y, s) => { const l = x + (PH_LCD[0] - PH_VB[0]) * s, t = y + (PH_LCD[1] - PH_VB[1]) * s; return {l, t, r: l + PH_LCD[2] * s, b: Math.min(g.V, t + PH_LCD[3] * s)} };
  const L = at(g.x, yG, g.s), hit = PH.tb.filter(q => q.right > L.l - 8 && q.left < L.r + 8 && q.bottom > L.t - 8 && q.top < L.b);
  if (!hit.length) return {...g, y: yG, gl: 1};
  if (portrait) {
    /* the highest button its column would meet; the screen's edge goes just above it. Big enough that the hand
       still runs off the bottom, and as far right as its screen allows: the middle of the view stays clear */
    const l = at(W - g.Wd * .86, 0, g.s), top = Math.min(...PH.tb.filter(q => q.right > l.l - 8 && q.left < l.r + 24 && q.top > V * .3).map(q => q.top), g.V);
    const s = clamp(Math.max(150, V * .19) / PH_LCD[3], (g.V - top + 20) / 294, 1.3), Wd = PH_VB[2] * s;
    return {s, H: PH_VB[3] * s, Wd, x: W - 10 - (PH_LCD[0] + PH_LCD[2] - PH_VB[0]) * s, y: Math.max(8, top - 12 - (PH_LCD[1] + PH_LCD[3] - PH_VB[1]) * s), V: g.V, gl: 2};
  }
  const left = Math.min(...PH.tb.filter(q => q.right > W * .5 && q.bottom > L.t - 20).map(q => q.left), W);
  return {...g, x: Math.max(W * .28, left - 10 - (232 - PH_VB[0]) * g.s), y: yG, gl: 1};
}
function phWake() {
  const R = $('ph');
  phSkin();   // your own hand, in your skin tone
  if (PH.st != 'down') R.hidden = false;
  if (!PH.raf) { PH.last = performance.now(); PH.raf = requestAnimationFrame(phFrame) }
}
/* a little noise that is smooth in time (sums of sines) */
const phN = (t, a) => Math.sin(t * 1.7 + a) * .5 + Math.sin(t * 2.9 + a * 2.1) * .3 + Math.sin(t * 5.3 + a * .7) * .2;
function phFrame(now) {
  PH.raf = 0;
  /* real time: a slow frame (a busy phone) moves everything by the time that really passed, never in slow motion */
  const dt = Math.min(.5, Math.max(0, (now - PH.last) / 1000)); PH.last = now; PH.t += dt;
  const R = $('ph'), M = $('phM'), was = PH.st;
  /* put it away when a menu comes up or the night ends */
  if (PH.st != 'down' && !phCan()) { PH.st = 'down'; $('phI').blur() }
  /* using what is in your hands (a swing, a shot, aiming) puts it away: your hand goes back to it */
  if ((PH.st == 'up' || PH.st == 'peek') && typeof IN != 'undefined' && (IN.ut > PH.upAt || IN.rmb)) phClose();
  if (PH.st == 'peek') { PH.peekT -= dt; if (PH.peekT <= 0) PH.st = 'down' }
  if (PH.st == 'up' && DEV != 'pad') { PH.idleT += dt; if (PH.idleT > 30) PH.st = 'down' }
  if (PH.st != was) { if (PH.st == 'down') phTo(null); chatButtons() }   // next time it opens on the game's messages
  /* the springs (the slide, and the lag behind the look) in small steps, so a long frame never overshoots */
  if (PH.st == 'peek') PH.gl = 1; else if (PH.st != 'down') PH.gl = 0;   // (going down it stays where the glance was)
  const g = phGeo(), was0 = PH.geo && !R.hidden && PH.slide < .98 ? PH.geo : null;
  if (was0) { const k = 1 - Math.exp(-dt * 13); for (const i of ['s', 'H', 'Wd', 'x', 'y']) g[i] = was0[i] + (g[i] - was0[i]) * k }   // from one place to another it glides
  PH.geo = g;
  const want = PH.st == 'down' ? 1 : PH.st == 'peek' && !g.gl ? .34 : 0;
  const yaw = IN.yaw, pit = IN.pitch;
  let dy = PH.yawP == null ? 0 : wrapA(yaw - PH.yawP), dp = PH.pitP == null ? 0 : pit - PH.pitP; PH.yawP = yaw; PH.pitP = pit;
  const kx = clamp(-dy / Math.max(dt, .008) * 9, -60, 60), ky = clamp(dp / Math.max(dt, .008) * 9, -40, 40);
  for (let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, j = 0; j < n; j++) {
    PH.sv += ((want - PH.slide) * 140 - PH.sv * 19) * h; PH.slide += PH.sv * h;   // 0 up, 1 out of sight: lifts with a little overshoot, drops with weight
    for (const [i, k] of [[0, kx], [1, ky]]) { PH.lagV[i] += ((k - PH.lag[i]) * 60 - PH.lagV[i] * 12) * h; PH.lag[i] += PH.lagV[i] * h }
  }
  if (PH.st == 'down' && PH.slide > .99 && Math.abs(PH.sv) < .05) { PH.slide = 1; PH.sv = 0; R.hidden = true; phLit(0); phTouchClear(false); document.body.classList.remove('phpk'); return }
  R.hidden = false;
  const me = G.me;
  /* calm (Settings, Accessibility): it still slides up and down, but barely sways, never shakes or buzzes */
  const calm = !!S.calm, cm = calm ? .2 : 1;
  /* walking and running: the hand swings with each step */
  let sp = 0, run = 0;
  if (me && alive(me)) { sp = Math.hypot(me.vel[0], me.vel[2]); run = clamp((sp - 3.2) / 2.5) }
  const mv = clamp(sp / 3.2);
  PH.step += dt * (sp > .3 ? 4.4 + sp * .9 : 0);
  /* hurt: a jolt when life drops; fear: a tremble that grows as the monster comes near */
  if (me) { if (PH.life != null && me.life < PH.life - .5) PH.hurt = Math.min(1.4, PH.hurt + .5 + (PH.life - me.life) * .04); PH.life = me.life }
  PH.hurt = Math.max(0, PH.hurt - dt * 1.6);
  let fear = 0;
  if (me && alive(me) && G.ents) for (const m of G.ents) if (m.mon && alive(m)) { const d = dist(m.pos, me.pos); fear = Math.max(fear, clamp(1 - (d - 4) / 26)) }
  PH.fear += (fear * fear - PH.fear) * Math.min(1, dt * 2);
  const s = g.s, t = PH.t, st = PH.step;
  const amp = (.5 + .5 * mv + run * .9) * s * cm;
  let x = Math.sin(st) * 7 * amp * mv + PH.lag[0] * s * .6 * cm;
  let y = Math.abs(Math.cos(st)) * 9 * amp * mv - 4 * amp * mv + Math.sin(t * 1.55) * 2.2 * s * cm + PH.lag[1] * s * .5 * cm;
  let rz = -4.5 + (Math.sin(st) * 1.6 * mv * (1 + run) + Math.sin(t * 1.55 + 1) * .35 + PH.lag[0] * .045) * cm;
  let ry = PH.lag[0] * .16 * cm, rx = 4 - PH.lag[1] * .12 * cm;
  /* the tremble (fear) and the jolt (hurt) */
  const tr = calm ? 0 : PH.fear * 2.6 + PH.hurt * 7;
  if (tr > .01) { x += phN(t * 9, 1) * tr * s; y += phN(t * 10, 4) * tr * s; rz += phN(t * 8, 7) * tr * .45 }
  /* a new line: the handset buzzes */
  if (PH.buzz > 0) { PH.buzz = Math.max(0, PH.buzz - dt * 2.2); if (!calm) { x += Math.sin(t * 95) * 2.2 * PH.buzz * s; rz += Math.sin(t * 80) * .8 * PH.buzz } }
  /* off the bottom while it slides; a little turn as it comes up */
  y += PH.slide * (g.V - g.y + 30);
  rz += PH.slide * 9; rx += PH.slide * 10;
  const fs = Math.max(11, 12.2 * s).toFixed(1), refit = PH.fitS != fs; PH.fitS = fs;   // (a new size: what is being written wraps anew)
  M.style.cssText = `width:${g.Wd.toFixed(1)}px;height:${g.H.toFixed(1)}px;--fs:${fs}px;transform:translate3d(${(g.x + x).toFixed(1)}px,${(g.y + y).toFixed(1)}px,0) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
  if (refit) phFit();
  /* a glance (a line came in) lies under the touch buttons and takes none of them; held up, it puts aside the ones it covers */
  const pk = PH.st == 'peek', full = pk && g.gl == 2;
  if (full != $('phB').classList.contains('gl')) { $('phB').classList.toggle('gl', full); $('phL').scrollTop = 1e6 }   // only the messages: nothing to press on a glance
  if (document.body.classList.contains('phpk') != pk) document.body.classList.toggle('phpk', pk);
  if (PH.st != was || Math.floor(PH.t * 4) != Math.floor((PH.t - dt) * 4)) { phStatus(); phTouchClear(DEV == 'touch' && !pk && PH.slide < .9) }
  /* lit: held up (2, the body raises it, 11-rig) or only glanced at (1) */
  phLit(PH.slide < .6 ? (PH.st == 'up' || PH.st == 'type' ? 2 : 1) : 0);
  PH.raf = requestAnimationFrame(phFrame);
}
/* on a touch screen the buttons the phone lies over are put aside while it is out (the stick and the rest stay) */
function phTouchClear(on) {
  const T = $('touch'); if (!T) return;
  const r = on ? $('phB').getBoundingClientRect() : null;
  for (const b of T.querySelectorAll('.tb')) {
    let hit = false;
    /* the handset itself: from 16% to 84% of its box across (the box also holds the hand) */
    if (r) { const q = b.getBoundingClientRect(), L = r.left + r.width * .14, Rt = r.left + r.width * .86; hit = q.right > L && q.left < Rt && q.bottom > r.top + 10 && q.top < r.bottom }
    if (b.classList.contains('phoff') != hit) b.classList.toggle('phoff', hit);
  }
}
/* ---------- a lit phone is a very dim light in the woods ---------- */
/* for the AI monster (53-sense senseLight reads G.phLit) and a glow everyone sees at the hands */
G.phLit = G.phLit || {};
/* on: 0 put away, 1 lit for a glance (a line came in), 2 held up to read or type (the body raises it) */
function phLit(on) {
  if (!G.me || !phNight() || G.me.mon) on = 0;
  if (G.me) { if (on) G.phLit[G.me.id] = {t: performance.now(), up: on == 2}; else delete G.phLit[G.me.id] }
  /* tell the others when it changes, and every few seconds while it stays lit */
  const now = performance.now();
  if (Net.kind == 'online' && chatGame() && G.me && (on != PH.sentLit || on && now - PH.litAt > 3000)) { PH.sentLit = on; PH.litAt = now; Net.send('phl', {e: G.me.id, on}) }
}
Net.on.phl = m => {
  if (!G.ents || !phNight()) return;
  const e = G.ents.find(e => e.id == m.e && e.own == m.from); if (!e || e.mon) return;
  if (m.on) G.phLit[e.id] = {t: performance.now(), up: m.on == 2}; else delete G.phLit[e.id];
};
/* who has a lit phone now (a lit one not heard of for 5 s is put away) */
function phLitOn(e) { const l = G.phLit && G.phLit[e.id]; return !!l && performance.now() - l.t < 5000 && alive(e) && !e.mon }
/* ... and holds it up in front of them: the rig raises it (11-rig, rig.phK) and the hand holds a phone (phProp) */
function phUpOn(e) { return phLitOn(e) && !!G.phLit[e.id].up && phHand(e) >= 0 }
/* the hand it is in: the right, unless that arm is lost or holds the light; -1 when no hand is free for it */
function phHand(e) {
  const h = e.hold || [], free = i => okL(e, i) && !(h[i] && h[i].r == 'light');
  return free(1) ? 1 : free(0) ? 0 : -1;
}
/* the phone itself in that hand, for everyone to see (85 heldProps): a small dark handset, its screen to the face */
function phProp(e, props, P) {
  if (e.mon || !(e.rig.phK > .5) || e === CAMV.hide) return;
  const i = phHand(e); if (i < 0) return;
  const H = P['ha' + (i ? 'R' : 'L')], g = P['gr' + (i ? 'R' : 'L')]; if (!H || !g || !P.hea) return;
  if (!MS.phone) MS.phone = phMesh().build();
  /* up the hand's grip; the screen turned to the eyes */
  let z = norm(sub(P.hea, H)); z = norm(madd(z, g, -dot(z, g)));
  const x = cross(g, z), p = madd(madd(H, g, .035), z, .018);
  props.push({m: 'phone', p, q: m3q([...x, ...g, ...z]), s: [1.15, 1.15, 1.15], ts: 1});   // a touch large, to read at a distance
  e.phP = p;   // where its glow is (below)
}
function phMesh() {
  const m = new Mesh();
  box(m, [0, 0, 0], [.024, .055, .0095], I3, 26);                // the graphite shell
  box(m, [0, .018, .0096], [.0185, .021, .0012], I3, 25);         // the lit screen
  box(m, [0, -.03, .0096], [.018, .018, .0008], I3, 24);          // the keys, dark
  box(m, [.013, .062, 0], [.004, .009, .004], I3, 26);            // the stub of the aerial
  return m;
}
/* the faint glow at their hands, each frame (FX.lights is read by the renderer) */
const PHG = new Map();
setInterval(() => {
  if (typeof G != 'undefined' && chatGame() && chatNight() && !chatMon()) phSkin();   // the picture is ready before the first message
  if (typeof G == 'undefined' || !G.ents || !phNight() || typeof FX == 'undefined') { PHG.clear(); return }
  for (const e of G.ents) {
    if (!phLitOn(e)) { PHG.delete(e.id); continue }
    const y = e.yaw || 0, p = e.rig && e.rig.phK > .5 && e.phP ? e.phP.slice() : [e.pos[0] + Math.sin(y) * .32, e.pos[1] + (e.state == 'crawl' || e.state == 'down' ? .35 : 1.18), e.pos[2] + Math.cos(y) * .32];
    let L = PHG.get(e.id);
    if (!L || !FX.lights.includes(L)) { L = {p, c: [1.5, 1.05, .5], r: 4.5, t: .2}; FX.lights.push(L); PHG.set(e.id, L) }
    L.p = p; L.t = .2;
  }
}, 100);
