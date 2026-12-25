/* ===== One account, one night at a time (owner msg 149: "you can't play from 2 devices at once") =====
   Going into a night here while another device of the account is in one: this one plays on, the other says "You are playing
   on another device" with a button to take it back. The server only passes the word ({t:'acct', op:'play'}, social.js).
   Alone in the woods the night waits; in a game with others it goes on, and your person stands still until you are back.
   A reload or a lost connection is not another device: nothing is asked and nothing changes. */
const DEV2 = {in: 0 /* the server knows this page is in a night */, was: 0 /* ... and knew before the connection was lost */, out: false, held: false};
const twoNight = () => (G.phase == 'cut' || G.phase == 'play') && !!G.me && !G.winner;
function twoTick() {
  const n = twoNight();
  if (!n) { if (DEV2.out) { DEV2.out = DEV2.held = false; if (DLG.on && DLG.on.o.two) dlgClose(true) } if (DEV2.in) acct('play', {on: 0}); DEV2.in = DEV2.was = 0; return }
  if (DEV2.out) { if (!DLG.on) twoAsk(); return }
  if (!DEV2.in && Net.kind == 'online' && ACCT.ready && ME.tok) { acct('play', {on: 1, again: DEV2.was || undefined}); DEV2.in = DEV2.was = 1 }
}
/* another device plays now */
function twoOut() {
  if (!twoNight() || DEV2.out) return;
  DEV2.out = true; DEV2.in = DEV2.was = 0; bindFree(); IN.pm = null; if (PH.st != 'down') phClose();
  if (LB.solo && !paused && playing()) { togglePause(true); DEV2.held = true }
  twoAsk();
}
function twoAsk() {
  dlgOpen({two: 1, title: 'You are playing on another device', text: LB.solo ? 'This night waits here.' : 'This night goes on without you.', focus: 0,
    buttons: [['Play here', 'big', twoBack], ['Leave the night', 'sm', () => { askLeave(); return false }]], cancel: () => setTimeout(twoTick, 0)});
}
function twoBack() { DEV2.out = false; const h = DEV2.held; DEV2.held = false; if (h && paused) setTimeout(() => togglePause(false), 0); twoTick() }
setInterval(twoTick, 1000);
