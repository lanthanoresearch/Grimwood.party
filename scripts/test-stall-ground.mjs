// Freeze test: when the camera jumps (watching someone else after you die, a respawn somewhere else), the ground
// round the new place is not all meshed at full detail in one frame. The world queries round the people there have
// already made those chunks (with no mesh), and every one within 120 m was meshed at once at full detail: a dozen or
// more 64x64 grids in one frame, a quarter of a second or more on a phone. Now only the camera's own chunk is meshed
// at full detail at once; the others are meshed coarse (no hole in the ground) and brought to full detail at the
// usual pace of one or two a frame.
// Work is counted in grid cells meshed, so the test does not depend on how busy the machine is. Runs in Node.
// Usage: node scripts/test-stall-ground.mjs
import {nodeNight} from './lib-node-sim.mjs';
const N = nodeNight({role: 'h', pre: 'SET.max=4;SET.mon=1', seed: 5});
const E = N.E, J = s => JSON.parse(E(`JSON.stringify(${s})`));
let bad = 0;
const fail = m => { console.log('FAIL: ' + m); bad = 1 };
E(`Q=QUAL.high;globalThis.__cells=0;globalThis.__fr=new Float32Array(24);{const f=terrainMesh;terrainMesh=function(c,n){__cells+=n*n;return f(c,n)}}0`);
if (E('typeof groundChunks') != 'function') { console.log('FAIL: no groundChunks (the ground is meshed inside renderScene, all at once after a jump)'); process.exit(1) }
/* the ground where the night starts, as the loading frame makes it */
E(`groundChunks([...G.me.pos],__fr,1);0`);
for (const [dx, dz] of [[520, 140], [-430, -380], [90, -560]]) {
  /* the world queries round someone far away make the chunks there (without a mesh) */
  const at = J(`(()=>{const x=G.me.pos[0]+${dx},z=G.me.pos[2]+${dz},y=terrainH(x,z);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)chunk(floor(x/CH)+i,floor(z/CH)+j);return [x,y+1.7,z]})()`);
  const r = J(`(()=>{__cells=0;const cam=${JSON.stringify(at)};const [vis,near]=groundChunks(cam,__fr,0);const first=__cells;
    /* no hole: every chunk within 120 m has a mesh this very frame */
    const holes=[];for(const[k,c]of chunks)if(hypot((c.cx+.5)*CH-cam[0],(c.cz+.5)*CH-cam[2])<120&&!c.gl)holes.push(k);
    let frames=0;for(;frames<120;frames++){let ok=1;for(const[k,c]of chunks){const d=hypot((c.cx+.5)*CH-cam[0],(c.cz+.5)*CH-cam[2]);if(d<105&&c.gl&&c.lod!=Q.tgrid)ok=0}if(ok)break;groundChunks(cam,__fr,0)}
    return {first,holes:holes.length,frames,full:Q.tgrid*Q.tgrid}})()`);
  console.log(`jump ${dx},${dz}: ${r.first} grid cells meshed in the first frame (one full chunk is ${r.full}); holes ${r.holes}; all near ground at full detail after ${r.frames} more frames`);
  /* the camera's own chunk (and at most three more it is close to) at full detail, the rest coarse */
  if (r.first > 4 * r.full + 40 * 64) fail(`after a camera jump ${r.first} grid cells were meshed in one frame (${(r.first / r.full).toFixed(1)} full chunks)`);
  if (r.holes) fail(`${r.holes} chunk(s) within 120 m of the camera had no ground mesh`);
  if (r.frames >= 120) fail('the coarse ground near the camera was not brought to full detail within 4 seconds');
}
if (bad) process.exit(1);
console.log('ok: a camera jump meshes the ground in small pieces, without holes');
