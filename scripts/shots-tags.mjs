// Pictures of the tags people wear (src/js/14t-tags.js), in the studio: every top and coat on a man and a woman, near enough
// to see that they lie on the cloth, from the front, from the side, bent over and crouched, and at 2.5 m by torch and flashlight.
// Usage: node scripts/shots-tags.mjs [out=dir]
import {mkdirSync} from 'node:fs';
import {studio} from './lib-studio.mjs';
const out = (process.argv.find(a => a.startsWith('out=')) || 'out=.shots-tags').slice(4); mkdirSync(out, {recursive: true});
const s = await studio({q: 'med', res: 128, mon: 0});
const W = ['top:0', 'top:1', 'top:2', 'top:3', 'ol:1', 'ol:2', 'ol:3', 'ol:4', 'ol:5', 'ol:6', 'ol:7'], N = "e.name='Samantha Q'";
for (const sx of [0, 1]) {
  const ap = w => `sx:${sx},hair:${sx ? 3 : 2},c1:2,oc:1,${w}`, n = sx ? 'woman' : 'man';
  await s.shot(`${out}/${n}-1m.png`, W.map(w => ({ap: ap(w), n: w, at: 'che', off: [0, .06, 0], d: 1, w: 320, h: 300, fov: .62, pre: N, light: 'flash'})), {cols: 4});
  await s.shot(`${out}/${n}-close-side.png`, W.map(w => ({ap: ap(w), n: w, at: 'che', off: [-.06, .15, .08], d: .5, yaw: -1.1, w: 320, h: 260, fov: .5, pre: N})), {cols: 4});
  await s.shot(`${out}/${n}-crouch.png`, W.map(w => ({ap: ap(w), n: w, at: 'che', off: [0, .04, .05], d: .9, yaw: -.3, w: 320, h: 300, fov: .6, pre: N + ';e.crouch=1;e.tool={id:5,k:"axe"}', frames: 40})), {cols: 4});
  await s.shot(`${out}/${n}-2.5m.png`, ['torch', 'flash', 'moon'].flatMap(light => ['top:1', 'ol:3', 'ol:5', 'ol:7'].map(w => ({ap: ap(w), n: w + ' ' + light, at: 'che', off: [0, .05, 0], d: 2.5, w: 320, h: 300, fov: .5, pre: N, light}))), {cols: 4});
}
if (s.errs.length) process.exitCode = 1; await s.close();
