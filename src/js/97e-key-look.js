/* ===== Playing with only a keyboard: looking, using and aiming without a mouse (owner msg 148) =====
   The arrow keys turn the view (and go from one person to the next once you are dead), / uses what is in your hands and
   the right Shift aims: the second keys of those actions (81-binds). A layout that has one of them for something else
   gives them others (80 KBL). */
let klkT = 0;
/* the keys for it as they are set, in words */
const klkWords = () => {
  const L = ['lookU', 'lookL', 'lookD', 'lookR'].map(a => bindsOf('kb', a).find(Boolean)), k = a => bindsOf('kb', a).find(t => t && !/^(M\d|W[UD])$/.test(t)), o = [];
  if (L.every(t => /^Arrow/.test(t))) o.push('the arrow keys look'); else if (L.every(Boolean)) o.push(L.map(keyName).join(' ') + ' look');
  if (k('use')) o.push(keyName(k('use')) + ' uses'); if (k('aim')) o.push(keyName(k('aim')) + ' aims');
  return o.join(', ') || 'no keys are set for looking, using and aiming';
};
/* every frame (81 bindTick): slow for a tap, so that you can aim with it, faster while it is held */
function keyLook(dt) {
  const D = IN.d, x = (D.lookR ? 1 : 0) - (D.lookL ? 1 : 0), y = (D.lookD ? 1 : 0) - (D.lookU ? 1 : 0); if (!x && !y || navUi()) { klkT = 0; return }
  klkT += dt; const v = lerp(.7, IN.rmb ? 1.1 : 2.7, smooth(.08, .5, klkT));
  look(x * v * dt * 1000, y * v * .7 * dt * 1000, .001, 'keys');
}
