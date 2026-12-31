// How long a drawn frame takes with each monster kind: its own view with its sight off and on, and a person's view with it
// 5 m away (software GL here, so only the comparison between the two kinds means anything).
// Usage: node scripts/build.mjs && node scripts/qa-pale-frames.mjs [q=med] [w=640 h=360] [mk=p]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
for (const mk of arg('mk', 'b,p').split(',')) for (const role of ['m', 'h']) {
  const g = await boot({out: '.shots-pale', role, w: +arg('w', 640), h: +arg('h', 360), day: false, quality: arg('q', 'med'), seed: 11, pre: `SET.mon=1;SET.mk='${mk}';SET.wake=0`});
  if (mk == 'p') await g.p.waitForFunction(() => window.__E('MS.pale==2'), null, {timeout: 200000, polling: 500});
  await g.E(`(()=>{const m=window.__m=G.ents.find(e=>e.mon),x=m.pos[0],z=m.pos[2];for(const o of G.ents)o.ai=null;m.yaw=m.look=0;IN.yaw=${role == 'm' ? 0 : 'PI'};hunters().forEach((h,i)=>{h.pos=[x+i*1.5-2,0,z+5+i*2];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.yaw=h.look=PI});return 0})()`);
  const time = () => g.E(`(()=>{const px=new Uint8Array(4),t=[];for(let i=0;i<9;i++){const a=performance.now();if(i%3==0&&G.me.mon)emit('snd',{n:'step',p:[...hunters()[0].pos],v:1,id:hunters()[0].id});tick(1/30);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-a)}t.sort((a,b)=>a-b);return Math.round(t[4])})()`);
  const o = {};
  if (role == 'm') { await g.E(`__m.pow=0;0`); await g.logic(15); o.off = await time(); await g.E(`__m.pow=1;0`); await g.logic(15); o.on = await time() } else { await g.logic(15); o.seen = await time() }
  console.log(mk == 'p' ? 'Pale One' : 'Beast   ', role == 'm' ? 'own view' : 'seen by a person', JSON.stringify(o), 'ms');
  await g.close();
}
