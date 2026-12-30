// The Pale One in a real night (docs/work/monsters.md), read straight from the canvas.
//   only=own   its own view: stand still with hearts near, people walking and running, a shot, its click, a noise behind
//              it, its map with rings, first person, and the same view with its sight off
//   only=out   it from outside: by day, in the dark, in heat vision, running, clawing, holding, up a tree, dead
// Usage: node scripts/build.mjs && node scripts/shots-pale.mjs [out=.shots-pale] [q=low|med|high] [w=900 h=506] [only=own|out] [mk=p|b]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'own'), pick = arg('shots', '').split(',').filter(Boolean), own = only == 'own', q = arg('q', 'med');
const g = await boot({out: arg('out', '.shots-pale'), role: own ? 'm' : 'h', w: +arg('w', 900), h: +arg('h', 506), day: false, quality: q, seed: 11, pre: `SET.mon=1;SET.mk='${arg('mk', 'p')}';SET.wake=0`});
const save = (name, d) => { writeFileSync(`${g.out}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', name) };
const want = n => !pick.length || pick.includes(n);
const snap = async (name, n = 1) => { if (!want(name)) return; await g.E(`for(let i=0;i<${n - 1};i++)tick(1/30);0`); if (arg('say', '')) console.log(await g.E(`(()=>{const U=echoU({post:{echo:1},cam:CAMV.pos,right:[1,0,0],up:[0,1,0]}),o=[];for(let i=0;i<U.uEN;i++)o.push([...U.uER.slice(i*4,i*4+4),'I',...U.uEI.slice(i*4,i*4+4)].map(v=>typeof v=='number'?+v.toFixed(2):v).join(' '));return G.me.pos+' cam '+CAMV.pos+'\\n'+o.join('\\n')})()`));
  save(name, await g.E(`(()=>{tick(1/30);return canvas.toDataURL('image/png')})()`)) };
if (await g.E(`G.ents.some(isPale)`)) await g.p.waitForFunction(() => window.__E('MS.pale'), null, {timeout: 200000, polling: 500});
/* an open spot with trees round it, everybody quiet and without a mind of their own */
await g.E(`(()=>{const m=window.__m=G.ents.find(e=>e.mon);for(const o of G.ents)o.ai=null;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=(i%30-15)*9,z=(floor(i/30)-15)*9;let c=0;treesNear(x,z,t=>{const d=hypot(t.x-x,t.z-z);if(d<4)c+=3;else if(d<20)c-=.3});const s=c+abs(terrainH(x,z+15)-terrainH(x,z))*2+(structAt(x,z)?50:0)+(terrainH(x,z)<1?20:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 window.__put=(e,x,z,yaw)=>{setState(e,'ok');e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.yaw=e.look=yaw;e.anim=null;return e};__put(m,best[0],best[1],0);IN.yaw=0;IN.pitch=-.10;S.fp=0;
 hunters().forEach((h,i)=>{const P=[[-4,12],[5,19],[-9,27],[2,-22]][i%4];__put(h,best[0]+P[0],best[1]+P[1],PI);h.lt=null});return 0})()`);
if (own) {
  const snd = (i, n, v = 1) => g.E(`(()=>{const h=hunters()[${i}];emit('snd',{n:'${n}',p:[...h.pos],v:${v},id:h.id});return 0})()`), shot = i => g.E(`(()=>{const h=hunters()[${i}];emit('shot',{p:add(h.pos,[0,1.4,0]),d:[0,0,-1],sg:1,id:h.id});return 0})()`);
  console.log(await g.E(`'pale '+isPale(G.me)+', life '+G.me.life+', pow '+G.me.pow+', echo '+echoOn()`));
  await g.E(`G.me.pow=0;0`); await g.logic(20); await snap('off', 2);
  await g.E(`G.me.pow=1;0`); await g.logic(110); await snap('still', 2);
  for (let k = 0; k < 4; k++) { await snd(0, 'step', .5); await snd(1, 'step', 1); await g.logic(9) } await snap('steps');
  await shot(2); await g.logic(6); await snap('shot');
  await snd(0, 'scream'); await g.logic(12); await snap('scream'); await g.logic(50);
  await g.E(`emit('snd',{n:'pclick',p:[...G.me.pos],v:.9,id:G.me.id});0`); await g.logic(14); await snap('click'); await g.logic(40);
  await shot(3); await g.logic(6); await snap('behind');
  await g.E(`G.me.maps=1;0`); await snd(1, 'shout'); await g.logic(8); if (want('map')) save('map', await g.E(`(()=>{drawMap(G.me);return mapC.canvas.toDataURL('image/png')})()`));
  await g.E(`S.fp=1;0`); for (let k = 0; k < 3; k++) { await snd(1, 'step'); await g.logic(10) } await snap('fp', 2);
  console.log('waves now', await g.E(`ECHO.r.length`), 'jobs that failed', await g.E(`typeof OOPS=='object'?JSON.stringify(OOPS).slice(0,400):''`));
} else {
  /* cam: from (right, up, ahead) of it, looking at its chest */
  const cam = (r, u, a, fov = .5, at = 1.5) => g.E(`(()=>{const m=__m,F=[sin(m.yaw),0,cos(m.yaw)],R=[cos(m.yaw),0,-sin(m.yaw)],o=add(add(madd(m.pos,R,${r}),mul(F,${a})),[0,${u},0]),t=add(m.pos,[0,${at},0]);o[1]=max(o[1],terrainH(o[0],o[2])+.4);CAMV.force=[o,norm(sub(t,o)),${fov}];return 0})()`);
  await g.E(`(()=>{const h=G.me;__put(h,__O[0]+1.2,__O[1]-7,0);window.DAY=1;return 0})()`);
  await g.logic(20); await cam(1.6, 1.7, 3.6); await snap('day', 2);
  await cam(-3.6, 1.6, .4); await snap('day-side', 2);
  await g.E(`window.DAY=0;__m.pow=1;0`); await g.logic(20); await cam(.9, 1.7, 5); await snap('dark', 2);
  await g.E(`(()=>{const h=G.me;h.lt={k:'flash',lit:1,fuel:300};h.pos=madd(__m.pos,[0,0,1],7);h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=PI;IN.yaw=PI;return 0})()`); await g.logic(6); await cam(.6, 1.7, 6); await snap('flash', 2);
  await g.E(`(()=>{const h=G.me;h.nvg={k:'thg'};__put(h,__O[0],__O[1]+7,PI);IN.yaw=PI;IN.pitch=0;S.fp=1;CAMV.force=null;return 0})()`); await g.logic(4); await snap('heat', 2);
  await g.E(`G.me.nvg=null;S.fp=0;window.DAY=1;__m.pow=0;__m.ai=null;__put(G.me,__O[0]+3,__O[1]+9,PI);0`);
  /* the run, by its own legs */
  await g.E(`window.__go=(n,I)=>{const m=__m;for(let i=0;i<n;i++){T0+=1/30;G.rin=G.rin||{};m.own='x';G.rin[m.id]={...IDLE,...I(m)};logic(1/30)}};__go(28,m=>({mz:1,fw:1,run:1,yaw:0,pitch:0}));0`); await cam(2.8, 1.3, 2.4, .55, 1); await snap('run');
  await g.E(`__put(__m,__O[0],__O[1],0);__put(G.me,__O[0]+.1,__O[1]+2.3,PI);__go(9,m=>({fire:1,yaw:0,pitch:-.1,at:add(G.me.pos,[0,1.2,0])}));0`); await cam(3.1, 1.6, 1.2, .55, 1.3); await snap('claw');
  await g.E(`__go(30,m=>({yaw:0}));0`);
  for (const [n, kst, t] of [['bite', 'bite', .9], ['rip', 'rip', 1]]) { await g.E(`(()=>{const m=__m,h=G.me;__put(m,__O[0],__O[1],0);__put(h,__O[0],__O[1]+1.4,PI);h.life=100;for(const n of KNAMES||[])0;return 0})()`).catch(() => 0) }
  await g.E(`(()=>{const m=__m,h=G.me;__put(m,__O[0],__O[1],0);__put(h,__O[0],__O[1]+1.3,PI);m.vic=h.id;setState(m,'hold');setState(h,'held');h.by=m.id;return 0})()`); await g.E(`__go(12,m=>({yaw:0}));0`); await cam(2.6, 1.7, 2.4, .5, 1.7); await snap('hold');
  await g.E(`(()=>{const m=__m;m.vic=null;__put(G.me,__O[0]+6,__O[1]+9,PI);let t=null,b=1e9;treesNear(__O[0],__O[1],x=>{const d=hypot(x.x-__O[0],x.z-__O[1]);if(d<b&&d>1){b=d;t=x}},40);if(t){__put(m,t.x+1.1*sin(.5),t.z+1.1*cos(.5),.5+PI);window.__t=t}return b})()`);
  await g.E(`__go(14,m=>({use:1,yaw:.5+PI}));__go(40,m=>({fw:1,mz:-1,yaw:.5+PI,pitch:.6,use:0}));0`); console.log('state', await g.E(`__m.state+' '+(__m.pos[1]-terrainH(__m.pos[0],__m.pos[2])).toFixed(1)`)); await cam(3.2, .6, -2.4, .55, 1.2); await snap('tree');
  await g.E(`(()=>{const m=__m;__put(m,__O[0],__O[1],0);m.life=0;setState(m,'dead');m.deadDir=1;return 0})()`); await g.logic(100); await cam(2.2, 2.6, 2.6, .55, .4); await snap('dead', 2);
}
await g.close();
