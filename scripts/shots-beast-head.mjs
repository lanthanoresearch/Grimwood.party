// the Beast's head: [front, three quarters, side, from below] by jaw [rest, .5, 1]
// Usage: node scripts/shots-beast-head.mjs [outDir]
import {boot} from './lib-gp.mjs';
const out=process.argv[2]||'.shots-beast';process.env.MK='b';
const g=await boot({out, role:'h', w:480, h:440, day:true, quality:process.env.Q||'med', seed:7, pre:'SET.monk=0;SET.mt=0;0'});
await g.E(`window.__NOPOST=1;WX.force=0;WX.settle=1;0`);
console.log('kind', await g.E(`mtypeOf(monsters()[0])+' '+JSON.stringify(Object.keys(monsters()[0]).filter(k=>/^mt|kind|^mk/.test(k)))`));
await g.E(`(()=>{const m=monsters()[0];if(mtypeOf(m)){m.mt=0;m.mtype=0;m.mk=0}return 0})()`); console.log('now', await g.E(`mtypeOf(monsters()[0])`));
for(const jaw of [0,.5,1]) for(const [n,a,u] of [['front',0,0],['three',.8,.04],['side',1.5708,0],['low',.45,-.35]]){
 await g.E(`(()=>{const me=G.me,m=monsters()[0];m.ai=null;me.ai=null;const dir=norm([1,0,.3]);m.pos=madd([me.pos[0],0,me.pos[2]],dir,5.2);m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=atan2(-dir[0],-dir[2]);m.pow=0;m.vel=[0,0,0];m.jaw=${jaw};return 0})()`);
 await g.tick(2,1/30); await g.E(`document.querySelectorAll('body>*:not(canvas)').forEach(x=>x.style.opacity=0);0`);
 await g.E(`(()=>{const m=monsters()[0];const W=m.rig.w,h=W.hea,f=m3v(W.Rh,[Math.sin(${a}),0,Math.cos(${a})]);const t=add(h,m3v(W.Rh,[0,-.02,.1]));const c=madd(add(t,[0,${u},0]),f,.95);CAMV.force=[c,norm(sub(t,c)),.5];m.jaw=${jaw};return 0})()`);
 await g.E(`monsters()[0].jaw=${jaw};0`); await g.tick(1,1/240); await g.shot(jaw+'-'+n);
}
await g.close();
