/* ===== The phone in your hand (owner msg 94) =====
   In a night, game chat is a worn old mobile phone that floats up at the side of the screen: a chunky handset of
   our own design (the "Corvid", graphite plastic, a small amber-lit screen, a cracked corner, rubber keys). The game
   never pauses: you see the woods past it and can walk while it is up.
   - It moves: sways with walking and more with running, bobs with breathing, shakes when you are hurt or the monster
     is near, lags behind the look, slides up when opened and down when put away.
   - Messages are bubbles on its little screen; what you type shows on it (a phone's own keyboard types into it).
   - Opening it: the chat key (Enter, 96b) types at once; Enter sends and keeps it up so you can walk and read; Enter
     again types; Esc puts it away. Touch: the chat button types (system keyboard), the soft keys close or send, a
     tap on the screen types again. Controller: View (Back/Share) takes it out ready to write: more of the
     handset shows and its keys are the keyboard (phKeys, 97c; owner msg 160). The d-pad and A type, Menu sends, B takes a
     word away or closes, the bumpers go through its pages; the sticks still move and look.
   - A line that comes in while it is down never shows its words over the game (owner msg 116): a short quiet beep, and
     a number on the chat button (96f). Taking the phone out then opens what is new, to read; once more writes.
   - Nothing you write is lost: a line that finds no connection waits on the screen and goes by itself (96b, 96c); one that
     failed for good goes again with 'Again' (Send with nothing written, or a tap on it). What you had half written is still there
     when something else took the phone away (a swing, a menu, the monster); only putting it away yourself empties it.
   - Lit, it is a very dim light: the AI monster's eyes count it (53-sense senseLight, G.phLit), and everyone sees a
     faint glow at your hands ('phl' messages, relayed by the server to the game).
   - Monsters have no phone (chatMon, 96b). In the lobby and on the results chat is the panel (96f).
   - It says which square of the map its holder is in ("H7", 36f-grid, owner message 314), whenever it is out: to be looked up on a map of the area.
     So everybody has it, also playing alone, with chat turned off, or too young for it: then it is only that, with nothing to write or to read
     (phChat). A square is 244 m wide; it is looked up every few seconds, and nothing finer is ever shown.
   DOM and CSS only (one picture, one transform a frame while it is in view; nothing at all while it is put away). */
const PH = {st: 'down', slide: 1, sv: 0, idleT: 0, t: 0, step: 0, yawP: null, pitP: null, lag: [0, 0], lagV: [0, 0], hurt: 0, fear: 0, life: null, key: '', raf: 0, last: 0, buzz: 0, lit: 0, sentLit: 0, litAt: 0, geo: null, thread: null, drafts: {}};
/* the handset's own units (232 wide): the box it is placed by (x, y, w, h), the window the lit screen
   (real text) sits in. The picture covers
   -84, -24, 488, 568 (the hand reaches past the box): .phv in social3-phone.css */
const PH_VB = [-56, -24, 344, 640], PH_LCD = [30, 58, 172, 192], PH_KB = 466;
/* ---------- the handset ----------
   One picture, ray-marched from a small 3D scene (scripts/bake-phone-hand.py -> PH_ART, 96h-phone-art.js), lit by the
   phone's own screen and the night sky. It floats up by itself, with no hand round it, in third and first person. */
const PHA = {on: 0, done: 0};
/* the picture is unpacked before the first message (nothing to do after that) */
function phArt() {
  if (PHA.on) return; PHA.on = 1;
  const im = new Image(); im.onload = () => { const C = $('phV'); C.width = im.width; C.height = im.height; C.getContext('2d').drawImage(im, 0, 0); PHA.done = 1 }; im.src = PH_ART;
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
    '<div class="phnv" id="phNv"><b id="phCmp" aria-label="Compass direction">N</b><span id="phDeg">0°</span><span class="phzn">ZONE <b id="phZn">--</b></span></div>' +
    '<div class="phh"><span id="phH">Messages</span><b id="phG" aria-label="Where you are on the map"></b></div><div class="phgp" id="phGP" hidden><i>GPS</i><b id="phGB"></b><span>Look for it on a map</span></div><button type="button" class="phw" id="phW" hidden></button><div class="phl" id="phL" role="log" aria-live="polite" aria-label="Game chat"></div>' +
    '<form class="phc" id="phC" autocomplete="off"><textarea id="phI" rows="1" maxlength="' + CHAT_MAX + '" enterkeyhint="send" spellcheck="true" aria-label="Write a message to everyone in this game"></textarea></form>' +
    '<div class="phsk"><button type="button" id="phK1">Back</button><button type="button" id="phK2">Write</button></div>' + PH_CRACK + '<i class="phgl"></i></div>' +
    '<div class="phk" id="phK" role="group" aria-label="Keyboard" hidden></div></div></div>';
  /* just before the touch controls, lifted (z-index) over them (social3-phone.css) */
  const C = el('div', 'phpop'); C.id = 'phP'; C.hidden = true; C.setAttribute('role', 'log'); C.setAttribute('aria-live', 'polite'); document.body.append(C);
  const T = $('touch'); if (T) T.before(R); else document.body.append(R);
  /* a focused input inside would scroll its box to show itself: the phone places itself, never scrolled */
  R.addEventListener('scroll', () => { R.scrollTop = 0; R.scrollLeft = 0 });
}
const phNight = () => chatNight() && G.phase == 'play' && !G.winner;
/* is there somebody to write to on it (96b chatWhy); without, it only says where you are */
const phChat = () => !chatWhy();
/* can the phone be out right now: a night, a living person, playing, no menu over the game */
function phCan() {
  return phNight() && !!G.me && !G.me.mon && alive(G.me) && !G.me.out && typeof playing == 'function' && playing() && !paused && $('pause').hidden && $('set').hidden && $('how').hidden && !DLG.on && $('chP').hidden;
}
/* take it out: 'type' (typing at once, or reading first when something new waits), 'up' (held, reading) */
function phOpen(st) {
  if (chatMon()) { toast(chatWhy(), 4, 1); return }
  if (!phCan()) return;
  if (PH.night !== phNightId()) { PH.night = phNightId(); $('phI').value = ''; PH.drafts = {}; PH.back = PH.lastDm = null }   // (words from another night)
  /* nobody to write to: it comes out to be looked at, and the same button puts it away. (Why there is no chat is said once a night, in a game with others) */
  if (!phChat()) { if (PH.st == 'up') return phClose(); st = 'up'; if (chatGame() && PH.whyAt !== G.setup) { PH.whyAt = G.setup; toast(chatWhy(), 4, 1) } }
  audioInit && audioInit();
  const was = PH.st; if (DEV == 'pad' && phChat()) st = 'type';
  if (was == 'down') {
    PH.fitV = null; PH.fitS = 0; PH.low = true;   // (its box was measured while it was out of sight)
    /* you were writing to a friend when something else took it away: back to them, never to everyone with an empty box.
       Else something new that waits is read first (the game's, else a friend's) */
    const back = PH.back && frById(PH.back) && (PH.drafts[PH.back] || '').trim() && PH.back, dm = !back && !CHAT.unread && phWaiting(); PH.back = null;
    if (back) { phTo(back); PH.lastDm = back } else if (st == 'type' && DEV != 'pad' && (CHAT.unread || dm)) st = 'up';
    if (dm) { phTo(dm); PH.lastDm = dm }
  }
  phPop(); PH.st = st; PH.idleT = 0; phGps(1); if (!PH.thread) CHAT.unread = 0; else dmRead(PH.thread); PH.upAt = performance.now();
  if (was == 'down') phBeep('open');
  phWake(); phDraw();   // shown and drawn first: a hidden input cannot take the focus (nor bring up a phone's keyboard)
  if (st == 'type') { const i = $('phI'); i.focus({preventScroll: true}); bindFree(); phDraw() }
  else $('phI').blur();
  chatButtons();
}
const phNightId = () => G.setup && (G.setup.mid || G.setup);
/* keep: not you put it away, so what you were writing stays for the next time */
function phClose(keep) {
  if (PH.st == 'down') return;
  PH.st = 'down'; phKeys(); PH.back = keep === true ? PH.thread : null; phTo(null); if (keep !== true) { PH.drafts = {}; $('phI').value = '' } $('phI').blur(); phBeep('close'); phWake(); chatButtons();
}
/* whom you write to: a friend's id, or null for everyone in the game. What is written and not sent stays with the one it
   was for (words meant for a friend must never sit ready to go to everyone) */
function phTo(id) {
  id = id || null; if (PH.thread == id) return;
  const i = $('phI'); PH.drafts[PH.thread || ''] = i.value; PH.thread = id; i.value = PH.drafts[id || ''] || ''; PH.key = '';
}
/* a line came in (or went out). In a night its words show on the phone alone, and only while it is in your hand */
function phLine(l) {
  if (!phNight() || chatMon() || chatDead()) return;
  if (!l.me) { phNew(!PH.thread); phPop(l.name, chatText(l)) }
  if (PH.st != 'down' && !PH.thread) CHAT.unread = 0;
  phDraw();
}
/* something new: a beep, a shake of the handset in your hand, a nudge of the controller or touch phone, and the chat
   button's number (96f). seen: it is on the screen you are reading */
function phNew(seen, hush) {
  if (!hush) phBeep('in');
  const B = $('phB'); B.classList.remove('new'); void B.offsetWidth; B.classList.add('new');   // the little light blinks
  if (PH.st != 'down') { PH.buzz = seen ? .5 : 1; return }
  if (hush) return;
  if (DEV == 'pad' && typeof rumble == 'function') rumble(.25, 120); else if (DEV == 'touch' && S.shake && navigator.vibrate) try { navigator.vibrate(35) } catch (e) {}
}
/* Settings, Voice and chat, 'Show new messages during a night' (off unless you turn it on; owner msg 117): what came in
   slides out under the chat button on the phone's own little screen, for a few seconds. It takes no hand, no button and
   none of the view you play in. With nothing to say: put it away (the phone comes out, a menu opens) */
function phPop(who, x) {
  const C = $('phP');
  if (!who) { clearTimeout(PH.popT); C.hidden = true; C.textContent = ''; return }
  if (!vcs('pop') || PH.st != 'down' || !phChat() || !phCan()) return;
  const m = el('div', 'phm1'); m.append(el('b', null, who), el('span', null, x)); C.append(m);
  while (C.children.length > 2) C.firstChild.remove();
  C.hidden = false; clearTimeout(PH.popT); PH.popT = setTimeout(() => phPop(), 5000 + Math.min(4000, x.length * 35));
}
/* ---------- the screen ---------- */
const phClock = () => {
  /* 21:00 at nightfall, 05:30 at dawn */
  const k = G.inf ? .9 - .9 * exp(-G.t / 1500) /* a night without a dawn: it never gets to morning */ : G.len ? clamp(G.t / G.len) : 0, m = Math.round(21 * 60 + k * 510) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
function phDraw() {
  const L = $('phL'); if (!L || $('ph').hidden && PH.st == 'down') return;
  /* the soft keys: on a controller, with the buttons that do it */
  const pad = DEV == 'pad' && PH.st != 'down', kt = (b, i, w) => { const k = (pad ? padName(i) : '') + '|' + w; if (b.dataset.k == k) return; b.dataset.k = k; b.textContent = ''; if (pad) b.append(navGlyph(i)); b.append(w) };
  /* only the place: large, in the middle, and one key to put it away */
  const chat = phChat(); $('phGP').hidden = chat; $('phB').classList.toggle('gps', !chat);
  if (!chat) { $('phC').hidden = $('phW').hidden = true; $('phB').classList.remove('pad'); kt($('phK1'), 1, 'Close'); $('phK2').hidden = true; PH.key = ''; L.textContent = ''; return }
  $('phK2').hidden = $('phC').hidden = false;
  /* the game's messages, or a friend's private (end to end encrypted) messages that came in during the night (96c) */
  const th = PH.thread, f = th && typeof frById == 'function' && frById(th), fn = th ? cleanName(f && f.name) || 'A friend' : '';
  const lines = th ? dmThread(th).slice(-24).map(l => ({...l, id: l.me ? 'me' : th, name: fn, k: 'dm'})) : CHAT.L.slice(-24);
  $('phH').textContent = th ? fn + ' (private)' : 'Messages';
  $('phH').classList.toggle('dm', !!th);
  /* a private message waiting while you read the game's shows as a line that opens it; the same line leads back */
  const wait = !th && phWaiting(), nm = id => { const w = frById(id); return cleanName(w && w.name) || 'a friend' };
  const W = $('phW'), key = DEV == 'pad' ? padName(5) + ': ' : DEV == 'kb' ? 'Tab: ' : '', end = key ? '' : ' >', back = !th && !wait && PH.lastDm && frById(PH.lastDm) && PH.lastDm; W.hidden = !th && !wait && !back;
  if (th) { W.dataset.id = ''; W.textContent = key + (CHAT.unread ? 'new in the game' : 'the game\'s messages') + end }
  else if (wait) { W.dataset.id = wait; W.textContent = key + 'new from ' + nm(wait) + end }
  else if (back) { W.dataset.id = back; W.textContent = key + 'messages with ' + nm(back) + end }   // (the one you just wrote with: the way back to them)
  const slow = l => !l.me ? '' : chatSlow(l) || (th ? dmWaits(l) : ''), k = (th || '') + '|' + lines.map(l => (l.n || l.at) + l.st + slow(l) + (l.err || '')).join() + '|' + lines.length;
  if (k != PH.key) {
    PH.key = k; L.textContent = '';
    if (!lines.length) L.append(el('p', 'phe', th ? 'Write to ' + fn + '. Only they can read it.' : 'No messages yet.'));
    let last = '';
    for (const l of lines) {
      if (l.sys) { L.append(el('p', 'phe sys', l.x)); last = ''; continue }
      const b = el('div', 'phm1' + (l.me ? ' me' : '') + (l.st == 'err' ? ' bad' : l.st == 'send' ? ' wait' : ''));
      if (!l.me && l.id != last) b.append(frName(el('b', null, th ? l.name : chatName(l)), th ? (frById(th) || {}).fc : chatWho(l.id).fc || l.fc));
      last = l.id;
      b.append(el('span', null, chatText(l)));
      if (l.st == 'err') { b.append(el('small', null, (l.err || 'Not sent.') + (l.net && DEV == 'touch' ? ' Tap to try again.' : ''))); if (l.net) b.dataset.again = l.n }
      else if (slow(l)) b.append(el('small', null, slow(l)));
      if (th && !l.me) b.classList.add('dm');
      L.append(b);
    }
    L.scrollTop = L.scrollHeight; PH.low = true;
  }
  /* the line being typed */
  const typing = PH.st == 'type', v = $('phI').value;
  $('phC').classList.toggle('on', typing);
  $('phI').setAttribute('aria-label', th ? 'Write a private message to ' + fn : 'Write a message to everyone in this game');
  $('phI').placeholder = typing ? th ? 'Write to ' + fn : 'Write a message' : DEV == 'touch' ? 'Tap to write' : 'Press ' + bindLbl('phone') + ' to write';
  if (PH.fitV != v + '|' + typing) { PH.fitV = v + '|' + typing; phFit() }
  kt($('phK1'), 1, pad && v ? 'Clear' : th ? 'Back' : 'Close'); kt($('phK2'), 9, phAgain() ? 'Again' : typing || pad ? 'Send' : 'Write');
  phKeys();
}
/* nothing written, and the last thing you wrote did not go: Send sends that again */
function phAgain() {
  const T = PH.thread ? dmThread(PH.thread) : CHAT.L, l = [...T].reverse().find(l => l.me);
  return PH.st == 'type' && !$('phI').value.trim() && l && l.st == 'err' && l.net ? l : null;
}
const phRetry = l => PH.thread ? dmRetry(PH.thread, l) : chatRetry(l);
/* with a controller its own keys are the keyboard, for as long as it is out */
function phKeys() {
  const on = DEV == 'pad' && PH.st != 'down' && phChat(), i = $('phI');
  document.body.classList.toggle('phkb', on); document.body.classList.toggle('phkl', on && !!PH.lsd);   // what is said and what you can do is written beside it
  if (on && OSK.on != i) { oskOpen(i, $('phK')); i.placeholder = 'Write a message' } else if (!on && OSK.on == i && OSK.ph) oskClose();
}
/* which square of the map you are in (36f): looked up every few seconds, as such a phone does, and at once when it is taken out. That is all it
   knows of the place */
function phGps(now) {
  const me = G.me; if (!me || me.mon) { PH.sq = ''; return } if (PH.sqG !== G.setup) { PH.sqG = G.setup; PH.sq = '' }
  if (now || !PH.sq || !(abs(PH.t - PH.sqT) < 4)) { PH.sqT = PH.t; PH.sq = gridKeep(PH.sq, me.pos[0], me.pos[2]) }
  for (const i of ['phG', 'phGB']) if ($(i).textContent != PH.sq) $(i).textContent = PH.sq;
}
/* the status bar: the clock of the night, fewer bars deep in the woods */
const PH_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function phCompass() {
  const me = G.me; if (!me || me.mon) return { d: '--', deg: '', z: '' };
  const yaw = (typeof IN == 'object' && IN && typeof IN.yaw == 'number') ? IN.yaw : (me.yaw || 0);
  /* north is -z on the map grid (letters west to east, numbers north to south) */
  const a = ((Math.PI - yaw) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const d = PH_DIRS[Math.round(a / (Math.PI / 4)) % 8], deg = Math.round(a * 180 / Math.PI) % 360;
  const m = /^([A-J])(\d+)$/.exec(PH.sq || '');
  const z = m ? (Number(m[2]) - 1) * 10 + GRID_A.indexOf(m[1]) + 1 : '';
  return { d, deg: deg + '°', z: z ? String(z) : '' };
}
function phStatus() {
  phGps(); const c = phClock(); if ($('phClk').textContent != c) $('phClk').textContent = c;
  const cp = phCompass();
  if ($('phCmp').textContent != cp.d) $('phCmp').textContent = cp.d;
  if ($('phDeg').textContent != cp.deg) $('phDeg').textContent = cp.deg;
  if ($('phZn').textContent != cp.z) $('phZn').textContent = cp.z || '--';
  const me = G.me, d = me ? Math.hypot(me.pos[0], me.pos[2]) : 0, n = clamp(4 - Math.floor(d / 140), 1, 4);
  const S = $('phSig'); if (S.dataset.n != n) { S.dataset.n = n; [...S.children].forEach((b, i) => b.classList.toggle('off', i >= n)) }
}
/* ---------- sending ---------- */
function phSend(text) {
  if (PH.thread) {   // a private message to a friend (sealed on this device, 96c)
    const id = PH.thread, no = dmNo(id, limitText(text, DM_MAX)); if (no) { phErr(no); return false }
    dmSend(id, text); phBeep('send'); return true;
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
  if (phAgain()) { phBeep('send'); phRetry(); return }
  if (!i.value.trim()) { if (DEV != 'pad') phOpen('up'); return }
  if (phSend(i.value)) { boxEmpty(i); phOpen(DEV == 'touch' ? 'type' : 'up'); if (OSK.ph) { Object.assign(OSK, {r: 1, c: 0, up: 2, sym: 0}); oskDraw() } }   // on a phone the keyboard stays for the next line
};
$('phI').addEventListener('keydown', e => {
  if (e.code == 'Escape') { e.preventDefault(); e.stopPropagation(); phClose(); return }
  /* the line wraps over several lines like an old phone's, but Enter sends it (Shift+Enter too: one line per text) */
  if (e.key == 'Enter' && !e.isComposing && e.keyCode != 229 /* it only ends a word still being put together (Safari says so this way) */) { e.preventDefault(); e.stopPropagation(); $('phC').requestSubmit(); return }
  if (e.code == 'Tab') { e.preventDefault(); e.stopPropagation(); phSwap(); return }
  if (!e.repeat && !/Enter|Backspace|Delete|Arrow/.test(e.code) && e.key.length == 1) phBeep('key');
  e.stopPropagation();
});
$('phI').addEventListener('input', e => {
  const i = $('phI');
  /* a phone's keyboard may put its Enter in as a line break: that sends */
  if (/[\r\n]/.test(i.value)) { i.value = i.value.replace(/[\r\n]+/g, ' ').trim(); if (/LineBreak|Paragraph/.test(e.inputType) || /^[\r\n]+$/.test(e.data || '')) { $('phC').requestSubmit(); return } }
  PH.idleT = 0; phDraw();
});
/* what you write takes more lines, or a keyboard takes room: the newest line stays in sight, unless you read further up */
PH.low = true; $('phL').addEventListener('scroll', () => {
  const L = $('phL'), size = L.clientHeight + '|' + L.scrollHeight, low = L.scrollHeight - L.scrollTop - L.clientHeight < 30;
  if (low || size == PH.lowS) PH.low = low;   // (a list that only got another size was not scrolled by you)
  PH.lowS = size;
});
if (window.ResizeObserver) new ResizeObserver(() => { const L = $('phL'); if (PH.low) L.scrollTop = L.scrollHeight }).observe($('phL'));
/* the box grows with what you write, up to four lines, then scrolls */
function phFit() {
  const i = $('phI'); if (!i) return;
  i.style.height = 'auto';
  const lh = parseFloat(getComputedStyle(i).lineHeight) || 16;
  i.style.height = Math.min(i.scrollHeight, lh * 4 + 2) + 'px';
}
/* the system keyboard went away (or a click elsewhere): still held, no longer typing */
$('phI').addEventListener('blur', () => setTimeout(() => { if (PH.st == 'type' && DEV != 'pad' && document.activeElement != $('phI')) { PH.st = 'up'; phDraw() } }, 120));
$('phI').addEventListener('focus', () => { if (PH.st != 'type' && phChat() && phCan()) { PH.st = 'type'; bindFree(); phDraw() } });
$('phK1').onclick = () => { if (PH.thread && PH.st != 'type') phThread(null); else if (PH.st == 'type' && PH.thread) { $('phI').blur(); PH.st = 'up'; phDraw() } else phClose() };
$('phW').onclick = phSwap;
/* the friend whose private message waits unread (none: undefined) */
const phWaiting = () => typeof DM != 'undefined' ? Object.keys(DM.unread || {}).find(id => DM.unread[id] > 0 && frById(id)) : undefined;
/* between the game's messages and the waiting (or the last) friend's: Tab, the d-pad sideways, or a tap on the line */
function phSwap() {
  const id = PH.thread ? null : phWaiting() || PH.lastDm; if (!phChat() || !PH.thread && !id) return;
  phBeep('key'); phThread(id);
}
/* open a friend's private messages on the phone (null: back to the game's) */
function phThread(id) {
  phTo(id); PH.idleT = 0; if (id) PH.lastDm = id;
  if (id && typeof dmRead == 'function') dmRead(id);
  if (!id) CHAT.unread = 0;
  phDraw();
}
/* a friend's private message came in (96c dmGot). True in a night: it waits on the phone, with a number on the chat
   button. False when there is no phone to read it on (alone in the woods, or game chat closed to you): a card says so */
function phDm(id) {
  if (!phNight() || chatWhy()) return false;
  const on = PH.st != 'down' && PH.thread == id;
  if (on) dmRead(id);
  phNew(on, !mayRing(id)); if (!on && hearsAll(id)) { const f = frById(id), l = dmLast(id); phPop((cleanName(f && f.name) || 'A friend') + ' (private)', l && !l.bad ? cleanText(l.x, CHAT_MAX) : 'New message') }
  phDraw(); return true;
}
keepBox($('phK2')).onclick = () => { if (PH.st == 'type' && ($('phI').value.trim() || phAgain())) $('phC').requestSubmit(); else phOpen('type') };
$('phL').onclick = e => { const b = e.target.closest('[data-again]'), l = b && (PH.thread ? dmThread(PH.thread) : CHAT.L).find(l => l.n == b.dataset.again); if (l) { phBeep('send'); phRetry(l); return } if (PH.st != 'type' && phChat()) phOpen('type') };
/* keys while it is held (not typing): Enter types, Esc puts it away (before the pause screen takes Esc) */
addEventListener('keydown', e => {
  if (PH.st == 'down' || PH.st == 'type' || e.repeat) return;
  const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  if (e.code == 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); phClose() }
  else if (e.code == 'Tab' && PH.st == 'up') { e.preventDefault(); e.stopImmediatePropagation(); phSwap() }
}, true);
/* its pages: the game's messages, then the friends you write with, the ones waiting first */
function phPages() {
  const L = [null], w = typeof DM != 'undefined' ? DM : null; if (!w) return L;
  const F = (typeof FR != 'undefined' && FR.fr || []).map(f => f.id).filter(id => w.unread[id] > 0 || dmThread(id).length);
  return L.concat(F.sort((a, b) => (w.unread[b] || 0) - (w.unread[a] || 0)).slice(0, 8));
}
function phPage(d) {
  const L = phPages(), n = L.length; if (n < 2) { phSwap(); return }
  phBeep('key'); phThread(L[(Math.max(0, L.indexOf(PH.thread)) + d + n) % n]); oskDraw();
}
/* the controller: View takes it out (81-binds 'phone') and puts it away; while it is up the buttons are the phone's, the sticks still yours */
function phPad(B, was, g, dt) {
  const P = i => B[i] && !was[i];
  if (PH.st == 'down') return false;
  if (padHit('phone', B, was)) { phClose(); return true }
  if (!phChat()) { if (P(1)) { phClose(); return true } return false }   // (nothing to write: every other button stays the game's)
  /* B always puts the phone and its chat away, also while typing (owner: 'B should close your phone and chat') */
  if (P(1)) { phClose(); return true }
  phKeys(); if (!OSK.ph) return true;
  if (P(4) || P(5)) phPage(P(5) ? 1 : -1);
  else if (P(9)) oskDone();
  else { const k = OSK.r * 10 + OSK.c, v = $('phI').value; oskPad(B, was, g || {axes: []}, dt || 0); if (OSK.ph && (k != OSK.r * 10 + OSK.c || v != $('phI').value)) phBeep('key') }
  return true;
}

/* ---------- beeps: short and quiet, like an old handset's ---------- */
function phBeep(k) {
  const c = AU.ctx; if (!c || c.state != 'running' || !AU.m) return;
  const now = c.currentTime, out = c.createGain(); out.gain.value = k == 'key' ? .055 : .11; out.connect(AU.x.sfx);
  const tone = (f, t0, d, type = 'triangle') => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, now + t0); g.gain.linearRampToValueAtTime(1, now + t0 + .006); g.gain.setValueAtTime(1, now + t0 + d - .016); g.gain.linearRampToValueAtTime(0, now + t0 + d);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;   // a tiny speaker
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
  const [top0, bot] = seenY(), W = innerWidth, V = bot - top0;
  const typingTouch = PH.st == 'type' && DEV == 'touch' && (kbUp(V) || V < 300);
  /* the lit screen: about a third of the height (never too small to read), the handset no wider than 60% */
  /* with a controller: from its top down to the last row of letters, big enough for the other side of a room, and never
     more than a good third of a wide screen (its keys: .phk, 24 units under the screen) */
  if (OSK.ph && PH.st != 'down') {
    const s = Math.min(V < 480 ? V * .97 / (PH_KB - 64) /* the aerial is out of sight */ : V * .86 / PH_KB, W * (W < V ? .72 : .4) / 232, 2.4), Wd = PH_VB[2] * s, x = PH.lsd ? W * .02 - 56 * s : W - 288 * s - W * .025;
    return {s, H: PH_VB[3] * s, Wd, x, y: top0 + V - PH_KB * s - 4, V: top0 + V};
  }
  /* with a phone's own keyboard up there is little left to see: the screen takes that, as large as a thumb and an eye need */
  let lcdH = typingTouch ? V * (V < 260 ? .95 : .82) : Math.min(clamp(V * .26, 150, 300), V * .9);
  let s = Math.min(lcdH / PH_LCD[3], W * (typingTouch && W < V * 1.3 ? .8 : .58) / 232);
  lcdH = PH_LCD[3] * s;
  const H = PH_VB[3] * s, Wd = PH_VB[2] * s;
  /* the screen's bottom edge rests above the bottom, with the soft keys showing */
  const lcdBot = typingTouch ? top0 + V - 5 - 8 * s /* (held a little turned) */ : top0 + V - Math.max(64, V * .2);
  const y = lcdBot - (PH_LCD[1] + PH_LCD[3] - PH_VB[1]) * s;
  const portrait = W < V;
  /* on a touch screen held sideways it keeps clear of the column of buttons at the right edge (attack, light, drop) */
  const x = typingTouch && W < V * 1.3 ? (W - 344 * s) / 2 : PH.lsd ? W * .045 : portrait ? W - Wd * .86 : DEV == 'touch' ? W - Wd * .86 - Math.max(96, W * .12, typingTouch && PH.top ? W - PH.top + 12 : 0) /* (and, up there over a keyboard, of the mic and the buttons beside it) */ : W - Wd - W * .045;
  return {s, H, Wd, x, y, V: top0 + V, tt: typingTouch ? lcdH < 200 ? 2 : 1 : 0};
}
/* which hand takes it out: a free one, so what you carry stays in the other (phHand). In first person with a keyboard
   or a controller it comes up on that hand's side; in third person, and over the touch buttons, on the right */
function phSide() { PH.fp = !!S.fp; PH.hand = G.me ? phHand(G.me) : 1; PH.lsd = PH.fp && PH.hand == 0 && DEV != 'touch' }
/* your own hand i has the phone in it, seen through your own eyes: nothing else is held there (11-rig, 85 heldProps) */
/* is this you? By id: the rig poses anyone not of average height through a scaled copy (11-rig update), never G.me itself */
const phIsMe = e => !!G.me && e.id === G.me.id;
const phMine = (e, i) => phIsMe(e) && !!e.fpv && PH.hand == i && (PH.st != 'down' ? phFree(e) : PH.slide < .5);
function phWake() {
  const R = $('ph');
  if (R.hidden) phSide();
  phArt();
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
  /* put it away when a menu comes up, the night ends or the monster has you */
  const me0 = G.me;
  if (PH.st != 'down' && (!phCan() || me0 && /^(held|pinned)$/.test(me0.state))) { PH.st = 'down'; $('phI').blur() }
  /* using what is in your hands (a swing, a shot, aiming) puts it away: your hand goes back to it */
  if (PH.st == 'up' && typeof IN != 'undefined' && (IN.ut > PH.upAt || IN.rmb)) phClose(true);
  phKeys();   // the controller was picked up, or put down, with the phone out
  if (PH.st == 'up') { PH.idleT += dt; if (PH.idleT > 30) PH.st = 'down' }
  if (PH.fp != !!S.fp) phSide();   // the view was changed with the phone out
  if (PH.st != was) { if (PH.st == 'down') { PH.back = PH.back || PH.thread; phTo(null) } chatButtons() }   // next time it opens on the game's messages
  /* the springs (the slide, and the lag behind the look) in small steps, so a long frame never overshoots */
  const g = phGeo(), was0 = PH.geo && !R.hidden && PH.slide < .98 ? PH.geo : null;
  if (was0) { const k = 1 - Math.exp(-dt * 13); for (const i of ['s', 'H', 'Wd', 'x', 'y']) g[i] = was0[i] + (g[i] - was0[i]) * k }   // from one place to another it glides
  PH.geo = g; if (PH.tt != g.tt) { PH.tt = g.tt; $('phB').classList.toggle('tt', !!g.tt); $('phB').classList.toggle('low', g.tt == 2); const L = $('phL'); L.scrollTop = L.scrollHeight }
  /* the map, or what that hand holds, goes away first: then it comes up (owner msg 457). You can type meanwhile */
  PH.wt = PH.st == 'down' ? 0 : was0 || PH.slide < .9 ? 9 : (PH.wt || 0) + dt;
  const wait = PH.st != 'down' && PH.wt < 1.6 && !!me0 && !phFree(me0), want = PH.st == 'down' || wait ? 1 : 0;
  const yaw = IN.yaw, pit = IN.pitch;
  let dy = PH.yawP == null ? 0 : wrapA(yaw - PH.yawP), dp = PH.pitP == null ? 0 : pit - PH.pitP; PH.yawP = yaw; PH.pitP = pit;
  const kx = clamp(-dy / Math.max(dt, .008) * 9, -60, 60), ky = clamp(dp / Math.max(dt, .008) * 9, -40, 40);
  for (let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, j = 0; j < n; j++) {
    PH.sv += ((want - PH.slide) * 140 - PH.sv * 19) * h; PH.slide += PH.sv * h;   // 0 up, 1 out of sight: lifts with a little overshoot, drops with weight
    for (const [i, k] of [[0, kx], [1, ky]]) { PH.lagV[i] += ((k - PH.lag[i]) * 60 - PH.lagV[i] * 12) * h; PH.lag[i] += PH.lagV[i] * h }
  }
  if (PH.st == 'down' && PH.slide > .99 && Math.abs(PH.sv) < .05) { PH.slide = 1; PH.sv = 0; R.hidden = true; phLit(0); phTouchClear(false); return }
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
  if (me && alive(me) && G.ents) for (const m of G.ents) if (m.mon && alive(m) && monShown(m)) { const d = dist(m.pos, me.pos); fear = Math.max(fear, clamp(1 - (d - 4) / 26)) }
  PH.fear += (fear * fear - PH.fear) * Math.min(1, dt * 2);
  const s = g.s, t = PH.t, st = PH.step;
  const amp = (.5 + .5 * mv + run * .9) * s * cm;
  let x = Math.sin(st) * 7 * amp * mv + PH.lag[0] * s * .6 * cm;
  let y = Math.abs(Math.cos(st)) * 9 * amp * mv - 4 * amp * mv + Math.sin(t * 1.55) * 2.2 * s * cm + PH.lag[1] * s * .5 * cm;
  const sd = PH.lsd ? -1 : 1;
  let rz = -4.5 * sd + (Math.sin(st) * 1.6 * mv * (1 + run) + Math.sin(t * 1.55 + 1) * .35 + PH.lag[0] * .045) * cm;
  let ry = PH.lag[0] * .16 * cm, rx = 4 - PH.lag[1] * .12 * cm;
  /* the tremble (fear) and the jolt (hurt) */
  const tr = calm ? 0 : PH.fear * 2.6 + PH.hurt * 7;
  if (tr > .01) { x += phN(t * 9, 1) * tr * s; y += phN(t * 10, 4) * tr * s; rz += phN(t * 8, 7) * tr * .45 }
  /* a new line: the handset buzzes */
  if (PH.buzz > 0) { PH.buzz = Math.max(0, PH.buzz - dt * 2.2); if (!calm) { x += Math.sin(t * 95) * 2.2 * PH.buzz * s; rz += Math.sin(t * 80) * .8 * PH.buzz } }
  /* off the bottom while it slides; a little turn as it comes up */
  y += PH.slide * (g.V - g.y + 30);
  rz += PH.slide * 9 * sd; rx += PH.slide * 10;
  M.style.cssText = `width:${g.Wd.toFixed(1)}px;height:${g.H.toFixed(1)}px;--u:${s.toFixed(3)}px;--fs:${Math.max(11, 12.2 * s).toFixed(1)}px;transform:translate3d(${(g.x + x).toFixed(1)}px,${(g.y + y).toFixed(1)}px,0) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
  if (PH.st != 'down' && Math.abs(g.s - (PH.fitS || 0)) > .01) { PH.fitS = g.s; phFit() }   // (another size of screen: the words break elsewhere)
  if (PH.st != was || Math.floor(PH.t * 4) != Math.floor((PH.t - dt) * 4)) { phStatus(); phTouchClear(DEV == 'touch' && PH.slide < .9) }
  /* lit: held up (2, the body raises it, 11-rig) or on its way down (1) */
  phLit(PH.slide < .6 || wait || PH.st != 'down' && PH.wt < .3 ? (PH.st == 'up' || PH.st == 'type' ? 2 : 1) : 0);
  PH.raf = requestAnimationFrame(phFrame);
}
/* on a touch screen the buttons the phone lies over are put aside while it is out (the stick and the rest stay) */
function phTouchClear(on) {
  const T = $('touch'); if (!T) return;
  /* where the row of buttons at the top right begins */
  PH.top = 0; if (on) for (const i of ['vB', 'chT']) { const q = $(i).getBoundingClientRect(); if (q.width && q.top < 90 && q.left > innerWidth * .6) PH.top = Math.min(PH.top || 1e9, q.left) }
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
/* on: 0 put away, 1 still lit on its way down, 2 held up to read or type (the body raises it) */
function phLit(on) {
  if (!G.me || !phNight() || G.me.mon) on = 0;
  if (G.me) { if (on) G.phLit[G.me.id] = {t: performance.now(), up: on == 2}; else delete G.phLit[G.me.id] }
  /* tell the others when it changes, and every few seconds while it stays lit */
  const now = performance.now();
  if (Net.kind == 'online' && gameCode() && G.me && (on != PH.sentLit || on && now - PH.litAt > 3000)) { PH.sentLit = on; PH.litAt = now; Net.send('phl', {e: G.me.id, on}) }
}
Net.on.phl = m => {
  if (!G.ents || !phNight()) return;
  const e = G.ents.find(e => e.id == m.e && e.own == m.from); if (!e || e.mon) return;
  if (m.on) G.phLit[e.id] = {t: performance.now(), up: m.on == 2}; else delete G.phLit[e.id];
};
/* who has a lit phone now (a lit one not heard of for 5 s is put away) */
function phLitOn(e) { const l = G.phLit && G.phLit[e.id]; return !!l && performance.now() - l.t < 5000 && alive(e) && !e.mon }
/* ... and holds it up in front of them: the rig raises it (11-rig, rig.phK) and the hand holds a phone (phProp). Others
   see you do it, and in third person so do you: your figure takes it out while the big handset floats up beside it with
   no hand of its own (owner msgs 117, 119, 130) */
function phUpOn(e) { return phLitOn(e) && !!G.phLit[e.id].up && phHand(e) >= 0 }
/* the hand it is in: an empty one first (what you carry stays where it is), then the one with the
   tool, which is put away first (phAway; a long gun with it); never the one with the light. -1: no hand for it */
function phHand(e) {
  const h = e.hold || [], m = handI(e), has = r => [m, 1 - m].find(i => okL(e, i) && (h[i] ? h[i].r : '') == r);
  return has('') ?? has('tool') ?? has('off') ?? -1;
}
/* is that hand free: no map held open, and what it held put away (11-rig: rig.phD 0 in the hand, 1 at the belt) */
function phFree(e) {
  const R = e.rig; if (!R || e.state != 'ok' || e.prone) return true;
  if (mapUp(e) || (R.mpK || 0) > .05) return false;
  const i = phHand(e), h = i < 0 ? null : (e.hold || [])[i]; return !h || h.r != 'tool' || (R.phD || 0) > .97;
}
function phAway(R, e, dt) {
  R.phU = e.state == 'ok' && !e.prone && typeof phUpOn == 'function' && phUpOn(e);
  const i = phHand(e), h = i < 0 ? null : (e.hold || [])[i], on = R.phU && h && h.r == 'tool';
  R.phD = clamp((R.phD || 0) + (on ? dt / .36 : (R.phK || 0) > .2 ? 0 : -dt / .36));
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
  e.phP = p; e.phS = z;   // where its glow is, and which way the screen faces (below)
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
  if (typeof G != 'undefined' && chatNight() && G.me && !chatMon()) phArt();   // the picture is ready before the first message
  if (typeof G == 'undefined' || !G.ents || !phNight() || typeof FX == 'undefined') { PHG.clear(); return }
  for (const e of G.ents) {
    if (!phLitOn(e) || e.rig && !phFree(e)) { PHG.delete(e.id); continue }
    const y = e.yaw || 0, p = e.rig && e.rig.phK > .5 && e.phP ? e.phP.slice() : [e.pos[0] + Math.sin(y) * .32, e.pos[1] + (e.state == 'crawl' || e.state == 'down' ? .35 : 1.18), e.pos[2] + Math.cos(y) * .32];
    /* the screen faces the eyes of whoever holds it: the glow leaves the screen that way, lighting their face and
       what is in front of it; from behind the phone no screen light is seen (always on, never a setting) */
    const d = e.phS ? e.phS.slice() : [-Math.sin(y), -.08, -Math.cos(y)];
    let L = PHG.get(e.id);
    if (!L || !FX.lights.includes(L)) { L = {p, c: [.62, .46, .22], r: 3.2, t: .2}; FX.lights.push(L); PHG.set(e.id, L) }
    L.p = p; L.d = d; L.t = .2;
  }
}, 100);
