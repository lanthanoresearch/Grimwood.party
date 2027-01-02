/* ===== The setup's sliders, and what a game needs to be one (owner messages 498, 499) =====
   A row with many numbers in it (how many humans, how long, how many objectives) is one slider with its number beside it, not a wall of buttons: a row of blocks, one for each number (ui-slider.css).
   stepSlider(id, V, say, put): V the values from left to right, say(v) the words for one, put(v) when somebody chose it. pressed() shows it. */
function stepSlider(id, V, say, put) {
  const B = $(id), i = el('input'), b = el('b'); i.type = 'range'; i.min = 0; i.max = V.length - 1; i.step = 1; i.setAttribute('aria-label', B.getAttribute('aria-label') || ''); B.append(i, b);
  const show = k => { b.textContent = say(V[k]); i.setAttribute('aria-valuetext', say(V[k])); i.style.setProperty('--n', V.length); sldFill(i) };
  B._set = v => { const k = V.reduce((a, x, q) => abs(x - v) < abs(V[a] - v) ? q : a, 0); if (+i.value != k) i.value = k; B.dataset.v = V[k]; show(k) };
  i.oninput = () => { const v = V[+i.value]; if (!LB.host || setLocked()) { B._set(+B.dataset.v); return } show(+i.value); if (String(v) != B.dataset.v) { B.dataset.v = v; stepClick(); put(v) } };
  i.value = 0; show(0);
}
/* each number is a little click, heard and felt */
function stepClick() { buzz(.3, 16); try { if (typeof sfx == 'function') sfx('click', null, .35) } catch (e) {} }
/* why this cannot be a game: nobody on either side. '' when it can */
const nobodySet = s => setHn(s) + setMon(s) ? '' : 'Pick a human or a monster';
/* more players are here than can be in it, since the host made it smaller */
const tooMany = () => !LB.solo && LB.players.length > ROOM() ? 'Room for ' + ROOM() + ', but ' + LB.players.length + ' are here' : '';
/* under the slider: the sum, in words. 12 humans + 1 monster = room for 13 players */
function seatSay(c, al) {
  const h = setHn(c), m = setMon(c), hid = monHid(), ai = al || hid ? 0 : mcPlan(c).filter(s => s.w == 'a').length, room = h + m - ai, tm = m == 1 ? 'the monster' : 'the monsters';
  if (!h && !m) return 'Pick at least 1 human or 1 monster.';
  if (al) return !h ? 'No humans, so you play ' + (m > 1 ? 'a monster.' : 'the monster.') : 'You and the AI.';
  return humTxt(h).replace(/^n/, 'N') + (m ? ' + ' + monTxt(m).replace(/^one/, '1').replace(/^two/, '2').replace(/^three/, '3') : ', no monster') + (ai ? ', ' + (ai == m ? tm + ' played by AI' : ai + ' of them AI') : '') + ': room for ' + playTxt(room) + '.' + (!h ? ' You play ' + (m > 1 ? 'a monster.' : 'the monster.') : '');
}
function seatUI(c, al) {
  const t = seatSay(c, al), D = $('seatD'), none = setHn(c) == 0; if (D.textContent != t) D.textContent = t;
  for (const [v, no] of [['ai', none], ['rand', none && setMon(c) < 2]]) { const b = $('sWho').querySelector('[data-v=' + v + ']'); b.classList.toggle('na', no); b.setAttribute('aria-disabled', no) }
  for (const i of ['tFill', 'tLate']) { const q = al || none; if (q) $(i).hidden = true }   // (no humans: nothing to fill, and nobody can come in later)
}
