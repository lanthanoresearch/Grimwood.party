/* Loads the engine's maths, its distance-field mesher and the wild animals' skeleton into Node, for the bake and the viewer. */
import fs from 'node:fs';
const R = new URL('../../src/js/', import.meta.url), rd = f => fs.readFileSync(new URL(f, R), 'utf8');
const pick = (s, re) => { const m = s.match(re); if (!m) throw Error('not found ' + re); return m[0] };
export function wildLib() {
  const core = rd('00-core.js'), me = rd('02-meshes.js');
  const nets = me.slice(me.indexOf('function sdPrim'), me.indexOf('const CAR='));
  const math = pick(core, /const TAU[\s\S]*?function basis[^\n]*\n/);
  return new Function(`const {sin,cos,tan,abs,min,max,sqrt,floor,ceil,round,pow,exp,log,atan2,hypot,acos,asin,PI,sign,random}=Math;
    ${math}\n${pick(core, /const h3=[^\n]*|function h3[^\n]*/)}\n${nets}\n${rd('34b-wildlife-rig.js')}
    return {nets, sdAll, sdN, WILD_SP, WBN, WildRig, wildKind, WOFF, m3t, M4: typeof M4 == 'undefined' ? null : M4, h3, norm, sub, add, mul, dot, cross, len, mix3, basis, m3v, smooth, clamp, lerp, dist};`)();
}
