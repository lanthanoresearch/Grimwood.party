/* ===== The Back button =====
   Browser Back, Android's back button or gesture and an installed app's back all do what you would expect: close
   what is on top, or go up one screen (Customize -> main menu, a Settings tab -> Settings closed, Play -> main menu,
   Advanced options -> the game setup...). In a game (a night, its sunset or results, or a lobby with others) Back
   asks "Leave the game?" first; Stay keeps you in, and the next Back asks again. At the bare main menu Back leaves
   the app as normal.
   How: while anything but the bare main menu is showing, the page keeps exactly one extra history entry on top
   (the guard). Back pops it; the game takes one step back through its own screens, and if there is still
   somewhere to go back from, the guard goes back on. One entry at most, so history never fills up and there is
   nothing stale to go Forward to. It survives reloads (the guard is recognised by its state). */
const NAV = {on: !!(history.state && history.state.gw == 'guard'), ign: 0};
/* is there anything to go back from? */
function navDeep() {
  if (!$('load').hidden || !$('warn').hidden) return false;
  if (DLG.on || G.phase != 'menu') return true;
  for (const id of ['play', 'lobby', 'hist', 'wait', 'line', 'set', 'adv', 'how', 'edit', 'cust', 'pause']) { const e = $(id); if (e && !e.hidden) return true }
  return false;
}
/* one step back: the thing on top first */
function navStep() {
  if (DLG.on) { dlgCancel(); return }
  if (!$('edit').hidden) { $('eD').click(); return }
  if (!$('set').hidden) { closeSet(); return }
  if (!$('adv').hidden) { closeAdv(); return }
  if (!$('cust').hidden) { if (CUST.more) custMore(false); else closeCust(); return }
  if (!$('line').hidden) { lineLeave(); return }
  if (G.phase == 'res' && RS.hist) { $('bMenu').click(); return }   // a past night: back to the list
  if (!$('how').hidden && G.phase == 'menu') { $('how').hidden = true; return }
  if (G.phase != 'menu') { askLeave(); return }                    // a night, its sunset, the sunrise, the results
  if (!$('wait').hidden) { $('bWL').click(); return }
  if (!$('lobby').hidden) { $('bLeave').click(); return }
  if (!$('play').hidden) { $('bPB').click(); return }
  if (!$('hist').hidden) { $('hb').click(); return }
}
/* keep the guard in step with what is showing */
function navSync() {
  if (performance.now() < NAV.ign) return;
  const deep = navDeep();
  try {
    if (deep && !NAV.on) { history.pushState({gw: 'guard'}, ''); NAV.on = true }
    else if (!deep && NAV.on) { NAV.on = false; NAV.ign = performance.now() + 1500; history.back() }   // the popstate this makes is ours
  } catch (e) {}
}
addEventListener('popstate', () => {
  if (performance.now() < NAV.ign) { NAV.ign = 0; NAV.on = !!(history.state && history.state.gw == 'guard'); return }
  NAV.on = !!(history.state && history.state.gw == 'guard');
  if (NAV.on) return;                         // Forward, back onto the guard
  if (navDeep()) navStep();
  navSync();
});
setInterval(navSync, 150);
/* Esc in the menus goes back one step too (in a night Esc is pause; 86-hud-touch handles that and the overlays) */
addEventListener('keydown', e => {
  if (e.code != 'Escape' || DLG.on || G.phase != 'menu' || e.defaultPrevented) return;
  if (!$('set').hidden || !$('adv').hidden || !$('hist').hidden || !$('how').hidden || !$('cust').hidden) return;
  if (!$('play').hidden || !$('lobby').hidden || !$('wait').hidden || !$('line').hidden) { e.preventDefault(); navStep() }
});
