/* ===== Leaving the app and coming back =====
   Switching apps, locking the phone, hiding the tab (and, on phones, anything that takes focus away from the game):
   all sound stops at once and you stand still. The night never pauses, alone or online (owner msg 124; a phone that is
   locked stops the whole page, which no page can help). Back in it you are straight in the game, with its sound.
   Voice chat is not game sound: while the page is still on screen (another window took the focus, the phone's
   notification shade) the game goes quiet but voices keep coming and going, so the audio clock keeps running;
   once the page is hidden (another app, a locked phone) everything stops, voice too, and voice comes back as soon
   as the page does. */
const LIFE = {away: 0, muted: 0, t: 0};
/* voice chat is on and the page can be seen: the audio clock must keep running (96e) */
const lifeVoice = () => typeof VC != 'undefined' && VC.live && !document.hidden;
const lifeGain = () => typeof AU != 'undefined' && AU && AU.ctx && AU.m && AU.m.gain ? AU.m.gain : null;
/* silence within a few hundredths of a second, then stop the audio clock */
function lifeMute() {
  if (typeof AU == 'undefined' || !AU || !AU.ctx) return;
  LIFE.muted = 1;
  const g = lifeGain(), c = AU.ctx;
  try { if (g) { const t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .03) } } catch (e) { try { g.value = 0 } catch (_) {} }
  clearTimeout(LIFE.t);
  LIFE.t = setTimeout(() => { try { if (LIFE.muted && c.state == 'running' && !lifeVoice()) c.suspend() } catch (e) {} }, 50);
}
function lifeUnmute() {
  if (!LIFE.muted) return;
  LIFE.muted = 0; clearTimeout(LIFE.t);
  if (typeof AU == 'undefined' || !AU || !AU.ctx) return;
  const c = AU.ctx, g = lifeGain();
  try { if (c.state != 'running') c.resume() } catch (e) {}
  try { if (g) { const t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(S.vol, t + .25) } } catch (e) { try { g.value = S.vol } catch (_) {} }
}
/* run the audio clock again without the game's sound (for voice chat) */
function lifeWake() {
  if (!lifeVoice() || typeof AU == 'undefined' || !AU || !AU.ctx) return;
  clearTimeout(LIFE.t);
  try { if (AU.ctx.state != 'running') AU.ctx.resume().catch(() => {}) } catch (e) {}
}
/* in a night */
const lifeInNight = () => typeof G != 'undefined' && playing() && !G.winner && !!G.setup;
function appLeave() {
  /* already away (out of focus) and now hidden as well: stop the clock that voice kept running */
  if (LIFE.away) { if (document.hidden) lifeMute(); return }
  LIFE.away = 1;
  lifeMute();
  /* let go of everything held down and of the mouse */
  try { bindFree(); IN.mx = IN.my = 0 } catch (e) {}
  try { if (document.pointerLockElement) document.exitPointerLock(); if (typeof G != 'undefined') G.hadLock = 0 } catch (e) {}
}
function appBack() {
  if (!LIFE.away) return;
  LIFE.away = 0;
  lifeUnmute();
  if (lifeInNight() && !paused && DEV == 'kb' && G.phase == 'play') say('Click to look around.', 3);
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
/* the first tap or key anywhere in the app starts the sound (not only the buttons that used to do it), and a browser
   that will not start it again without a press gets it on the first one after coming back */
for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, () => {
  if (typeof audioInit == 'function') { try { audioInit() } catch (e) {} }
  if (LIFE.muted && !LIFE.away && !document.hidden && typeof lifeUnmute == 'function') { try { lifeUnmute() } catch (e) {} }
  if (!LIFE.away && !LIFE.muted && !document.hidden && typeof AU != 'undefined' && AU && AU.ctx && AU.ctx.state != 'running' && AU.ctx.state != 'closed') try { const p = AU.ctx.resume(); p && p.catch && p.catch(() => {}) } catch (e) {}
}, {capture: true, passive: true});
