// Freeze test: no shader program may be compiled in the middle of a night. Compiling and linking a program blocks
// the frame (tens to hundreds of ms on a phone GPU driver), so every program the night can need is made while it
// loads. Before the fix the first splash, the first dive under water and the first waterfall in view each compiled
// their program on the frame they were first needed.
// Starts a solo night (low quality), then counts prog() calls while a splash is drawn, the camera is under
// a river, a waterfall is in view, and the creature's heat sight is on. Usage: node scripts/test-stall-shaders.mjs
import {boot} from './lib-gp.mjs';
let bad = 0;
/* the programs made on first use do not depend on the quality: low by default (light on a busy test machine);
   QUALS=low,high to check both */
for (const quality of (process.env.QUALS || 'low').split(',')) {
  const g = await boot({out: '.shots-stall', role: 'h', quality, day: false, w: 480, h: 300});
  const {E} = g;
  try {
    await g.tick(3);   // the night's first frames (the warm-up frame builds what the night needs)
    await E(`window.__pc=[];{const f=prog;prog=function(...a){__pc.push((new Error().stack||'').split('\\n')[2]||'?');return f.apply(this,a)}}0`);
    /* a splash right in front of the camera */
    await E(`{const h=G.me;CAMV.force=[add(h.pos,[0,1.6,0]),dirOf(h.yaw),.6];for(let i=0;i<6;i++)sprayBurst(h.pos[0]+sin(h.yaw)*2,h.pos[1]+.2,h.pos[2]+cos(h.yaw)*2,.4)}0`);
    await g.tick(3);
    /* the camera a metre under a river where it is deep */
    const under = await E(`(()=>{for(const R of RIVERS)for(let i=0;i<R.n;i+=3){const x=R.X[i],z=R.Z[i],L=R.L[i];if(terrainH(x,z)<L-2.2){CAMV.force=[[x,L-1,z],[R.TX[i],-.1,R.TZ[i]],.6];return 1}}return 0})()`);
    await g.tick(3);
    const u = await E('WCAM.under');
    /* a waterfall in view */
    const falls = await E(`(()=>{if(!FALLS||!FALLS.parts.length)return 0;const F=FALLS.parts[0],l=F.lip,d=F.dir;CAMV.force=[[l[0]+d[0]*38-d[1]*12,l[1]-12,l[2]+d[1]*38+d[0]*12],norm([-d[0]*34+d[1]*12,-8,-d[1]*34-d[0]*12]),.6];return 1})()`);
    await g.tick(3);
    /* the creature's heat sight (drawn for the monster player; on for the frames here) */
    await E(`CAMV.force=null;G.me.mon=1;G.me.eye=1;0`);
    await g.tick(2).catch(() => {});
    await E(`G.me.mon=0;G.me.eye=0;0`);
    const pc = await E('JSON.stringify(__pc)');
    const L = JSON.parse(pc);
    console.log(quality, 'under water', u > 0 ? 'yes' : 'NO', '(river found', under, ') falls', falls, '- programs compiled mid-night:', L.length, L.length ? '\n  ' + L.join('\n  ') : '');
    if (L.length) bad = 1;
    if (!(u > 0)) { console.log('could not put the camera under water'); bad = 1 }
  } finally { await g.close() }
}
if (bad) { console.log('FAIL: shader programs compiled in the middle of a night (each one stalls that frame)'); process.exit(1) }
console.log('ok: no shader compiled mid-night');
