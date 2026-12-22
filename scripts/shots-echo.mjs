// The Pale One's sight: sound waves lighting the woods. Plays a night as the Pale One (solo), puts people round it
// and makes them make noise (steps walking and running, a shot, a scream, a dropped thing, its own click), then
// screenshots the waves as they spread, an out-of-view sound (edge glow), and the map with its rings.
// Usage: node scripts/shots-echo.mjs [out=.shots-echo] [q=low|med|high] [w=900 h=506]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await boot({out: arg('out', '.shots-echo'), role: 'm', w: +arg('w', 900), h: +arg('h', 506), day: false, quality: arg('q', 'low'), pre: "SET.mon=1;SET.mk=['p','b']"});
await g.E(`AU.ctx&&AU.ctx.suspend();0`);
console.log('me', await g.E(`G.me.mon+' pale='+isPale(G.me)+' life='+G.me.life+' speed run='+(MONSTER_STATS.run*mtOf(G.me).run).toFixed(1)`));
/* an open spot with some trees round it */
await g.E(`(()=>{const m=G.me;for(const o of G.ents)if(o!==m)o.ai=null;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*9,z=m.pos[2]+(floor(i/30)-15)*9;let c=0;treesNear(x,z,t=>{const d=hypot(t.x-x,t.z-z);if(d<5)c+=3;else if(d<22)c-=.3});const s=c+abs(terrainH(x,z+15)-terrainH(x,z))+(structAt(x,z)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 setState(m,'ok');m.pos=[best[0],0,best[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.12;S.fp=0;
 const H=hunters();H.forEach((h,i)=>{setState(h,'ok');h.vel=[0,0,0];const P=[[-4,14],[6,22],[-10,30],[2,-25]][i%4];h.pos=[m.pos[0]+P[0],0,m.pos[2]+P[1]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=PI});return H.length})()`);
const step = (i, v) => g.E(`(()=>{const h=hunters()[${i}];emit('snd',{n:'step',p:[...h.pos],v:${v},id:h.id});return 0})()`);
await g.logic(90, 1 / 30);   /* the waves of setting the scene up have died away */
if (arg('quick', '')) {
  await glShot(g, '00-still');   // nobody moves: almost nothing to see
  /* quick=1: one frame only (a loaded machine kills long browser runs): people walking and running, a shot, a shout,
     all spreading at once; then the map with its rings */
  for (let k = 0; k < 4; k++) { await step(0, .5); await step(1, 1); await g.logic(8, 1 / 30) }
  await g.E(`(()=>{const H=hunters();emit('shot',{p:add(H[2].pos,[0,1.4,0]),d:[0,0,-1],sg:1,id:H[2].id});emit('snd',{n:'shout',p:[...H[0].pos],id:H[0].id});return 0})()`);
  await g.logic(5, 1 / 30);
  { const {writeFileSync} = await import('node:fs'); const d = await g.E(`(()=>{drawMap(G.me);return mapC.canvas.toDataURL('image/png')})()`); writeFileSync(g.out + '/06-map.png', Buffer.from(d.split(',')[1], 'base64')); console.log('saved 06-map') }
  await glShot(g, '01-waves');
  await g.close(); process.exit(process.exitCode || 0);
}
await glShot(g, '00-still');           // nobody moves: almost nothing to see
/* one walks, one runs: steps every ~0.35 s */
for (let k = 0; k < 6; k++) { await step(0, .5); await step(1, 1); await g.E(`(()=>{const h=hunters()[1];h.pos[0]+=1.6;h.pos[1]=terrainH(h.pos[0],h.pos[2]);return 0})()`); await g.logic(10, 1 / 30); }
await glShot(g, '01-steps');
await g.E(`(()=>{const h=hunters()[2];emit('shot',{p:add(h.pos,[0,1.4,0]),d:[0,0,-1],sg:1,id:h.id});return 0})()`);
for (const f of [3, 6, 12]) { await g.logic(f === 3 ? 3 : f - (f === 6 ? 3 : 6), 1 / 30); await glShot(g, '02-shot-' + f) }
await g.E(`(()=>{const h=hunters()[0];emit('snd',{n:'scream',p:[...h.pos],id:h.id});return 0})()`);
await g.logic(8, 1 / 30); await glShot(g, '03-scream');
await g.logic(40, 1 / 30);
await g.E(`IN.e.q=1;0`); await g.logic(14, 1 / 30); await glShot(g, '04-click');
await g.logic(30, 1 / 30);
/* behind it: a shot it does not see, only hears */
await g.E(`(()=>{const h=hunters()[3];emit('shot',{p:add(h.pos,[0,1.4,0]),d:[0,0,1],sg:0,id:h.id});return 0})()`);
await g.logic(6, 1 / 30); await glShot(g, '05-behind');
/* the map, with the rings where sounds came from */
console.log(await g.E(`$('map').hidden+' pings='+MMAP.pings.length`));
await g.E(`(()=>{const h=hunters()[1];emit('snd',{n:'shout',p:[...h.pos],id:h.id});emit('snd',{n:'roar',p:[...G.me.pos],id:G.me.id});return 0})()`);
await g.logic(8, 1 / 30);
{ const {writeFileSync} = await import('node:fs'); const d = await g.E(`(()=>{drawMap(G.me);return mapC.canvas.toDataURL('image/png')})()`); writeFileSync(g.out + '/06-map.png', Buffer.from(d.split(',')[1], 'base64')) }
/* first person */
await g.E(`S.fp=1;0`); for (let k = 0; k < 4; k++) { await step(1, 1); await g.logic(10, 1 / 30) } await glShot(g, '07-fp');
console.log('waves', await g.E(`ECHO.r.length`));
await g.close();

/* one frame drawn and read straight from the WebGL canvas (no page screenshot: on a loaded machine the compositor
   path stalls); the HUD is not in it */
async function glShot(g, name) {
  const {writeFileSync} = await import('node:fs');
  const d = await g.E(`(()=>{tick(1/30);return canvas.toDataURL('image/png')})()`);
  writeFileSync(`${g.out}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', name);
}
