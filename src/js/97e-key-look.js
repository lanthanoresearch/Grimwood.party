/* ===== Playing with only a keyboard: looking, using and aiming without a mouse (owner msg 148) =====
   The arrow keys turn the view (and go from one person to the next once you are dead), / uses what is in your hands and
   the right Shift aims. A layout that has one of those keys for something else gets the next free ones: with the arrows
   for walking, W A S D look, E uses and Q aims. Nothing to set: it is only there beside the mouse. */
const KLK = {down: {}, t: 0};
const KLK_LOOK = [['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], ['KeyA', 'KeyD', 'KeyW', 'KeyS'], ['KeyJ', 'KeyL', 'KeyI', 'KeyK'], ['Numpad4', 'Numpad6', 'Numpad8', 'Numpad5']];
const klkFree = c => !Object.values(S.keys).includes(c) && c != chatKey() && c != pttKey();
/* {look: [left, right, up, down], use, aim}: the keys for it in the layout as it is */
const klkKeys = () => ({look: KLK_LOOK.find(k => k.every(klkFree)) || [], use: ['Slash', 'KeyE', 'NumpadEnter'].find(klkFree), aim: ['ShiftRight', 'Quote', 'KeyQ'].find(klkFree)});
const klkWords = () => { const k = klkKeys(), l = k.look[0] == 'ArrowLeft' ? 'the arrow keys' : k.look.length ? [2, 0, 3, 1].map(i => keyName(k.look[i]).replace('Numpad', 'Num ')).join(' ') : ''; return (l ? l + ' look, ' : '') + klkName(k.use) + ' uses, ' + klkName(k.aim) + ' aims' };
const klkName = c => ({Slash: '/', Quote: "'"})[c] || keyName(c || '');
addEventListener('keydown', e => {
  if (e._nav || capt || !playing() || navUi() || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  const K = klkKeys(), i = K.look.indexOf(e.code); if (i < 0 && e.code != K.use && e.code != K.aim) return;
  e.preventDefault(); if (e.repeat) return;
  if (i >= 0) { if (i < 2 && G.me && !alive(G.me)) { specGo(i ? 1 : -1); return } KLK.down[e.code] = 1; return }
  if (e.code == K.use) { audioInit(); IN.touchUse = 0; KLK.use = e.code; useDown() } else { KLK.aim = e.code; IN.rmb = 1; throwAimDown() }
});
addEventListener('keyup', e => {
  delete KLK.down[e.code];
  if (e.code == KLK.use) { KLK.use = null; useUp() }
  if (e.code == KLK.aim) { KLK.aim = null; IN.rmb = 0; throwAimUp() }
});
addEventListener('blur', () => { KLK.down = {} });
/* every frame (86 padPoll): slow for a tap, so that you can aim with it, faster while it is held */
function keyLook(dt) {
  const D = KLK.down, k = klkAny(D) ? klkKeys().look : null; if (!k || navUi()) { KLK.t = 0; return }
  const x = (D[k[1]] ? 1 : 0) - (D[k[0]] ? 1 : 0), y = (D[k[3]] ? 1 : 0) - (D[k[2]] ? 1 : 0); if (!x && !y) { KLK.t = 0; return }
  KLK.t += dt; const v = lerp(.7, IN.rmb ? 1.1 : 2.7, smooth(.08, .5, KLK.t));
  look(x * v * dt * 1000, y * v * .7 * dt * 1000, .001);
}
const klkAny = o => { for (const k in o) return true; return false };
