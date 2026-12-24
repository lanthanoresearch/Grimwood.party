/* ===== You made it =====
   Escape and Objectives are over only for the one who gets out: safe, and a win that stays whatever happens after. The
   night goes on for the others until each of them is out or dead (55-modes modeEnd). The one who is out is told so, and
   chooses: watch the others (92d-orbit), or go. */
const MADE = {on: 0};
/* the people the night still goes on for: really here, and in the woods */
const stillIn = () => hunters().filter(h => alive(h) && !h.kst), realIn = () => G.ents.filter(e => e !== G.me && e.own && !e.away && alive(e));
function madeIt() {
  const me = G.me; if (!me || !me.out || G.winner || G.phase != 'play' || MADE.on) return;
  const n = stillIn().length; if (!n) return;   // the last one out: the night ends by itself
  const last = G.host && !realIn().length;      // nobody real is left in the woods: it can simply end
  if (paused) return;                           // (the pause screen's Leave says the same)
  MADE.on = 1; IN.d = {}; IN.mx = IN.my = 0;
  const stay = () => { MADE.on = 0; dlgClose(true); if (playing() && !paused) lockPtr() };
  if (!dlgOpen({title: 'You made it', text: 'You are out of the woods, after ' + clk(me.out > 1 ? me.out : G.t) + '. That is yours, whatever happens now. ' + (n == 1 ? 'One person is' : n + ' people are') + ' still in there.',
    buttons: [['Watch the others', 'big', stay], [last ? 'End the night' : 'Leave', 'txt', () => { MADE.on = 0; if (last) endGame('esc'); else leaveGame() }]], cancel: stay, cls: 'ask made', focus: 0})) MADE.on = 0;
}
/* the night ended while the question was still up */
function madeOff() { if (MADE.on) { MADE.on = 0; dlgClose(true) } }
/* leaving after getting out: the night counts now, on this page, as it stands. (With others still in it, the host's
   results add it to the account when it ends: 94c-leave lvCred.) */
function outKeep() {
  const me = G.me; if (!me || !me.out || G.winner || G.phase != 'play' || !G.setup) return;
  const R = result('esc'); R.me = me.id; R.seed = G.setup.seed; R.opt = G.setup.opt; R.went = 1;
  const H = store.get('hist', []); H.unshift(R); store.set('hist', H.slice(0, 40));
  if (!othersHere() || Net.kind != 'online') acctStat(R);
  try { achEv({type: 'end', R}) } catch (x) { oops('achievements on the way out', x) }
}
{ const l0 = leaveGame; leaveGame = (...a) => { fenced('win kept', outKeep); madeOff(); return l0(...a) } }
{ const f0 = fxHook; fxHook = e => {
  f0(e);
  if (e.type == 'end') madeOff();
  else if (e.type == 'mode' && e.e == 'esc' && G.me && e.id === G.me.id && !G.me.ai) setTimeout(() => fenced('made it', madeIt), 1400);
} }
