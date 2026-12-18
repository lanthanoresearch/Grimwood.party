/* ===== Leaving the app and coming back =====
   Switching apps, locking the phone, hiding the tab (and, on phones, anything that takes focus away from the game):
   all sound stops at once and the night pauses. Alone it truly pauses; online the pause screen opens and the night
   goes on for the others. Coming back never starts the night again by itself: sound returns when you resume,
   and in the menus as soon as you are back. */
const LIFE = {away: 0, muted: 0, t: 0};
const lifeGain = () => typeof AU != 'undefined' && AU && AU.ctx && AU.m && AU.m.gain ? AU.m.gain : null;
/* silence within a few hundredths of a second, then stop the audio clock */
function lifeMute() {
  if (typeof AU == 'undefined' || !AU || !AU.ctx) return;
  LIFE.muted = 1;
  const g = lifeGain(), c = AU.ctx;
  try { if (g) { const t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .03) } } catch (e) { try { g.value = 0 } catch (_) {} }
  clearTimeout(LIFE.t);
  LIFE.t = setTimeout(() => { try { if (LIFE.muted && c.state == 'running') c.suspend() } catch (e) {} }, 50);
}
function lifeUnmute() {
  if (!LIFE.muted) return;
  LIFE.muted = 0; clearTimeout(LIFE.t);
  if (typeof AU == 'undefined' || !AU || !AU.ctx) return;
  const c = AU.ctx, g = lifeGain();
  try { if (c.state != 'running') c.resume() } catch (e) {}
  try { if (g) { const t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(S.vol, t + .25) } } catch (e) { try { g.value = S.vol } catch (_) {} }
}
/* in a night that pausing means something for */
const lifeInNight = () => typeof G != 'undefined' && playing() && !G.winner && !!G.setup;
function appLeave() {
  if (LIFE.away) return;
  LIFE.away = 1;
  lifeMute();
  /* let go of everything held down and of the mouse */
  try { IN.d = {}; IN.mx = IN.my = 0; IN.rmb = 0 } catch (e) {}
  try { if (document.pointerLockElement) document.exitPointerLock(); if (typeof G != 'undefined') G.hadLock = 0 } catch (e) {}
  if (lifeInNight() && !paused) togglePause(true);
}
function appBack() {
  if (!LIFE.away) return;
  LIFE.away = 0;
  /* in a night the pause screen stays up and the sound waits for Resume */
  if (lifeInNight() && paused) return;
  lifeUnmute();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) appLeave(); else appBack() });
addEventListener('pagehide', appLeave);
addEventListener('pageshow', () => { if (!document.hidden) appBack() });
document.addEventListener('freeze', appLeave);
document.addEventListener('resume', () => { if (!document.hidden) appBack() });
/* phones: a call, the notification shade, another app on top; computers: switching to another window.
   A blur that is over at once (a permission prompt, the full-screen switch) does not count. */
addEventListener('blur', () => { if (window.__T) return; clearTimeout(LIFE.bt); LIFE.bt = setTimeout(() => { if (!document.hasFocus()) appLeave() }, TOUCH0 ? 0 : 250) });
addEventListener('focus', () => { if (!document.hidden) appBack() });
