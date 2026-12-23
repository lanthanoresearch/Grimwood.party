/* ===== The words that come up in a night =====
   say(big, seconds, small, key): what just happened, or what to do now, in a few big words; one fact under it, or none.
   One at a time, in one place and one style (#msg, zz-simple.css): the card at sunset (96g) and the words at sunrise
   (92) look the same. The next one waits until this one has been read; none comes while the sunset card is up.
   The same key again (a countdown) only changes the words. */
const ANN = {now: null, q: [], at: 0, end: 0};
const annHeld = () => G.phase == 'cut' || !$('how').hidden || typeof MW != 'undefined' && !$('mwC').hidden && $('mwC').classList.contains('on');
function say(t, s = 3, sub = '', k = '') {
  const a = {t, s, sub: sub || '', k: k || t}, T = performance.now(), i = ANN.q.findIndex(q => q.k == a.k);
  if (ANN.now && ANN.now.k == a.k && T < ANN.end && !annHeld()) { annShow(a, 1); return }
  if (i >= 0) { ANN.q[i] = a; return }
  if (annHeld() || ANN.q.length || ANN.now && T < min(ANN.end, ANN.at + 1700)) { ANN.q.push(a); if (ANN.q.length > 3) ANN.q.shift(); return }
  annShow(a);
}
function annShow(a, same) {
  const m = $('msg'), T = performance.now();
  if (!same || m.firstChild?.textContent != a.t || (m.children[1]?.textContent || '') != a.sub) { m.textContent = ''; m.append(el('b', null, a.t)); if (a.sub) m.append(el('small', null, a.sub)) }
  m.style.opacity = 1; ANN.now = a; if (!same) ANN.at = T; ANN.end = T + a.s * 1000;
}
/* someone died: how, if it was you; else who, and how many are left. Where people come back (Kill the monster, the open
   woods) only real people are named; the last one's death is the end of the night, and the result says it */
function annDied(d, e) {
  const me = G.me, n = hunters().filter(alive).length; if (!d || !me) return;
  if (d === me) { say('You died', 4, e.how == 'fell' && rimOver(d.pos) ? 'You fell off the world' : dieTxt({how: e.how || d.how, kb: d.kb})); return }
  if (!n || MODES[modeId()].re && (d.ai || !d.own)) return;
  say((cleanName(d.name) || 'Someone') + ' died', 3, MODES[modeId()].re ? '' : n + (me.mon ? ' left' : ' still alive'));
}
/* a night begins or ends: nothing left over from before */
function annClear() { ANN.q.length = 0; ANN.now = null; $('msg').style.opacity = 0 }
setInterval(() => {
  const T = performance.now(); if (!ANN.now && !ANN.q.length) return;
  if (G.phase != 'play' && G.phase != 'over' && G.phase != 'cut') { annClear(); return }
  if (ANN.q.length && !annHeld() && !paused && (!ANN.now || T > min(ANN.end, ANN.at + 2200))) { annShow(ANN.q.shift()); return }
  if (ANN.now && T > ANN.end) { ANN.now = null; $('msg').style.opacity = 0 }
}, 120);
$('msg').setAttribute('role', 'status'); $('msg').setAttribute('aria-live', 'polite');
