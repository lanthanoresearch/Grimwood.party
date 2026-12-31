/* ===== Control type =====
   What the game is played with: Automatic, Touch, Keyboard and mouse, or Controller (Settings, Controls, the first row; owner
   messages 338, 339). S.input keeps the choice, on this device only.
   - DEV is the hand that is on it now. In every menu, page and pop-up it follows whatever was used last, whatever was
     chosen: nobody can be locked out of the setting (owner message 149).
   - In a night a fixed choice holds: that one plays and what is shown is for it. Another one that is plainly in use is
     offered the way back to Automatic in one small line (ctypeOffer), and nothing changes by itself. Esc and the
     controller's Menu button open the night's menu whatever is chosen.
   - Automatic changes at the first real press. A mouse that only trembles, a stick that rests off its middle, the mouse
     events a browser makes up after a tap, and keys like Alt or the volume count for nothing. */
const CTYPES = [['auto', 'Automatic'], ['touch', 'Touch'], ['kb', 'Keyboard and mouse'], ['pad', 'Controller']];
const ctypeName = d => (CTYPES.find(c => c[0] == d) || CTYPES[0])[1];
const ctype = () => CTYPES.some(c => c[0] == S.input) ? S.input : 'auto';
/* what the game shows: words, keys, layouts */
const devShown = () => ctype() == 'auto' ? DEV : ctype();
const inNight = () => playing() && !navUi();
/* may keys and the mouse play the night? */
const kbPlays = () => ctype() == 'auto' || ctype() == 'kb';
const CT = {n: 0, at: 0, by: '', how: '', off: 0, box: null, tap: -1e9, m: null, far: false, len: 0, busy: -1e9};
const devHas = d => d == 'pad' ? !!padOf() : d == 'touch' ? TOUCH0 || navigator.maxTouchPoints > 0 : true;

function setDev(d, force) {
  if (DEV == d && !force) return;
  DEV = d; TOUCH = d == 'touch'; howDev(); ctypeSay();
  if (typeof G != 'undefined') handsOff();   // another thing in the hands: what the last one held is let go of (86d)
  document.body.classList.toggle('tc', TOUCH); document.body.classList.toggle('pd', d == 'pad');
  if (typeof G != 'undefined' && G.me && G.phase != 'menu') { buildTouch(); const on = TOUCH && !navUi(); $('touch').hidden = !on; if (playing()) $('pz').hidden = !on }
}
/* somebody used d. press: a press of its own, not a move or a key held down; how: 'mouse' or 'keys' for d 'kb' */
function devUsed(d, press, how) {
  const c = ctype();
  if (c != 'auto' && inNight()) { if (d != c) { if (press) ctypeSeen(d, how); return } CT.n = 0; ctypeHide() }
  setDev(d);
}
/* every frame (86 padPoll): back in the night after a menu, the chosen one plays again */
function ctypeTick() {
  const c = ctype(); if (c != 'auto' && DEV != c && inNight()) setDev(c);
  if (CT.box && !CT.box.hidden && (performance.now() > CT.off || c == 'auto' || !inNight())) ctypeHide();
}

/* ---------- the way back ---------- */
/* three clear presses within a few seconds (two when what was chosen is not even here), and none of the chosen one between them */
function ctypeSeen(d, how) {
  const now = performance.now(), k = d + (how || ''); if (CT.by != k || now - CT.at > 5000) CT.n = 0;
  CT.by = k; CT.how = how; CT.at = now; if (++CT.n >= (devHas(ctype()) ? 3 : 2)) ctypeOffer(d, how);
}
function ctypeOffer(d, how) {
  let b = CT.box; if (!b) { b = CT.box = el('button'); b.id = 'ctOffer'; b.type = 'button'; b.tabIndex = -1; b.onclick = ctypeAuto; document.body.append(b) }
  b.textContent = ''; b.dataset.d = d;
  if (d == 'pad') b.append('Using a controller? Press ', navGlyph(0), ' for Automatic');
  else b.append(d == 'touch' ? 'Using touch? Tap here for Automatic' : how == 'mouse' ? 'Using a mouse? Click here for Automatic' : 'Using the keyboard? Press Enter for Automatic');
  b.hidden = false; CT.off = performance.now() + 9000;
}
function ctypeHide() { if (CT.box) CT.box.hidden = true }
/* the line is up for this one: its Enter or A takes it */
const ctypeAsks = d => !!CT.box && !CT.box.hidden && CT.box.dataset.d == d;
function ctypeAuto() { const d = CT.box && CT.box.dataset.d || DEV; ctypeHide(); CT.n = 0; bindFree(); S.input = 'auto'; saveAll(); setDev(d, 1); toast('Control type: Automatic') }

/* ---------- the setting ---------- */
function ctypeSet(v) { S.input = v; fsFail = 0; CT.n = 0; ctypeHide(); setDev(DEV, 1) }
const ctypeWords = () => {
  const c = ctype(); if (c == 'auto') return 'Now: ' + ctypeName(DEV) + '. It follows whatever you use.';
  return (devHas(c) ? '' : c == 'pad' ? 'No controller is connected. ' : 'There is no touch screen here. ') + 'A night is played with this. In the menus everything works.';
};
function ctypeRow() {
  const r = segCtl('Control type', CTYPES, ctype(), v => { ctypeSet(v); saveAll() }); r.id = 'ctRow';
  const s = el('small', null, ctypeWords()); s.id = 'ctNow'; r.querySelector('.srl').append(s); return r;
}
function ctypeSay() { const s = $('ctNow'); if (s) s.textContent = ctypeWords() }

/* ---------- what is being used ---------- */
addEventListener('pointerdown', e => {
  const t = e.pointerType == 'touch' || e.pointerType == 'pen'; if (t) CT.tap = performance.now();
  /* (a button over the night answers by itself: skip, the line above) */
  devUsed(t ? 'touch' : 'kb', !e.target.closest?.('button:not(.tb)'), 'mouse');
}, true);
addEventListener('keydown', e => {
  if (e._nav) return;   // made by the controller's own keyboard (97c)
  /* a phone's own on-screen keyboard is not a keyboard: Android reports its keys as 'Unidentified' (keyCode 229), and any
     key typed into a text field on a touch screen stays touch (96h-phone) */
  if (e.isComposing || e.keyCode == 229 || e.key == 'Unidentified' || DEV == 'touch' && e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  /* keys of the computer, not of the game; and some televisions and consoles send a controller's buttons as keys */
  if (/^(Alt|Meta|OS|PrintScreen|Audio|Media|Browser|Launch)/.test(e.code) || /^(Gamepad|Audio|Media)/.test(e.key) || e.keyCode >= 195 && e.keyCode <= 218) return;
  if (ctypeAsks('kb') && e.code == 'Enter' && CT.how == 'keys') { e.preventDefault(); e.stopImmediatePropagation(); ctypeAuto(); return }
  devUsed('kb', !e.repeat && e.code != 'Escape', 'keys');
}, true);
/* a mouse that really goes somewhere, not one that trembles on the desk: how far it got from where it was within half a second */
addEventListener('mousemove', e => {
  const t = performance.now(); if (e.sourceCapabilities?.firesTouchEvents || t - CT.tap < 900) return;
  let m = CT.m; if (!m || t - m.t > 500) m = CT.m = {t, x: 0, y: 0, big: 0};
  m.x += e.movementX; m.y += e.movementY; m.big = max(m.big, abs(e.movementX) + abs(e.movementY));
  /* (one single leap is the browser putting it somewhere, no hand) */
  /* (while the controller is being held and moved, a knock against the desk is not enough: it would stop you in the middle of a run) */
  const l = abs(m.x) + abs(m.y); if (l < (DEV == 'pad' && t - CT.busy < 400 ? 160 : 20) || l - m.big < 5) return;
  CT.m = null; navMode(''); devUsed('kb', false, 'mouse');
  if (ctype() == 'pad') { document.body.classList.add('cms'); clearTimeout(CT.cms); CT.cms = setTimeout(() => document.body.classList.remove('cms'), 2500) }   // (its arrow is hidden while the controller plays)
}, true);
/* the controller (86 padPoll): a button, or a stick pushed out from its middle. One that rests off it, or is stuck, is no push */
function padUsed(btn, l) {
  if (btn || abs(l - CT.len) > .015) CT.busy = performance.now(); CT.len = l;
  const far = CT.far ? l > .3 : l > .5, push = far && !CT.far; CT.far = far;
  if (btn || push || far && DEV == 'pad') devUsed('pad', btn || push);
}
addEventListener('gamepadconnected', () => { if (!padOf()) return; devUsed('pad', false); toast('Controller connected') });
/* it went away in the middle of a night: the night's menu comes up, and anything else goes on from there */
addEventListener('gamepaddisconnected', () => {
  if (padOf()) return; const mine = DEV == 'pad', night = inNight(); if (!mine) return;
  if (night) togglePause(true);
  setDev(TOUCH0 ? 'touch' : 'kb'); navMode(''); toast('Controller disconnected');
});
/* what is here when the page opens */
{ const c = ctype(); if (c != 'auto') setTimeout(() => { if (devHas(c)) setDev(c, 1) }, 0) }
