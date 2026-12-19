// First-person views: a person looking ahead, down at their body, walking; the creature looking ahead and down.
// Usage: node scripts/test-fp.mjs [role=h|m] [out=dir]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const R = arg('role', 'h');
const g = await boot({out: arg('out', '.shots-gp/fp-' + R), role: R, w: 480, h: 320, day: true});
await g.E(`window.__NOPOST=1;S.fp=true;CAMV.force=null;0`);
for (const [name, pitch, walk] of [['ahead', -.05, 0], ['down', -1.1, 0], ['down-walk', -.9, 1], ['side', -.5, 0]]) {
  await g.E(`IN.pitch=${pitch};IN.yaw=G.me.yaw+${name == 'side' ? .9 : 0};IN.d.fwd=${walk};0`);
  await g.tick(walk ? 20 : 8);
  await g.shot(name);
}
await g.close();
