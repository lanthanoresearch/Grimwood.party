// What monsters do to animals, whom the flying one is offered a dive on, and how long a body can be carried (owner messages 476, 477).
// Node only. Usage: node scripts/test-hunted-monster.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, s, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + s + (x === '' ? '' : '  ' + JSON.stringify(x))) };
const g = await bootNode({role: 'm', seed: 3}), J = async s => JSON.parse(await g.E(`JSON.stringify(${s})`));
await g.E(`window.__m=G.ents.find(e=>e.mon);window.__put=(i,d)=>{const m=__m,C=wilCast(i);let x=0,z=0;for(let k=0;k<900;k++){const a=k*2.4,r=30+k*.5;x=sin(a)*r;z=cos(a)*r;let f=wilOk(x,z,.8);if(f)treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<6)f=false});if(f&&abs(terrainH(x,z+4)-terrainH(x,z))<.7)break}
 for(const e of G.ents)if(e!==m){e.pos=[x-90,terrainH(x-90,z),z];e.vel=[0,0,0]}setState(m,'ok');m.anim=null;m.tool=null;m.hold=null;m.vic=null;m.cd=0;m.pos=[x,terrainH(x,z-d),z-d];m.vel=[0,0,0];m.yaw=m.look=0;m.ground=true;
 WIL.g[i]=null;WIL.q=[];if(WIL.dg)WIL.dg.an=[];wilSay(i,{n:1+(__put.n=(__put.n||0)+1),t:r2(G.t),x:C.flatMap((c,a)=>[round((x-a*4)*10),round(z*10)]),d:157,m:0,dl:0,tf:0,D:0,w:-1});WIL.ms=50;wilTick(1e-4);__pin(i,x,z);__put.at=[x,z];return[x,z]};
 window.__pin=(i,x,z)=>{const q=WIL.g[i].an[0];if(q.gone)return;q.ok=true;q.o.x=x;q.o.z=z;q.o.yaw=1.57;q.o.act='look';q.o.v=0};
 window.__blow=(i,a,f)=>{const m=__m;m.anim=a;for(let k=0;k<30;k++){a.t+=1/30;__pin(i,...__put.at);f(m,a)}return{gone:WIL.g[i].an[0].gone,dead:WIL.dg?WIL.dg.an.length:0,gt:G.wilK||0}};0`);
for (const i of [0, 3]) {
  await g.E(`__put(${i},1.5)`); let r = await J(`__blow(${i},{n:'swipe',t:0,len:.6,v:0,tg:null,hits:[]},swipeStep)`); ok(r.gone && r.dead == 1, `a sweep of its claws kills ${i ? 'a rabbit' : 'a deer'}`, r);
  await g.E(`__put(${i},1.4)`); r = await J(`__blow(${i},{n:'grab',t:0,len:.9,tg:null},grabStep)`); ok(r.gone && r.dead == 1, `its hands kill ${i ? 'a rabbit' : 'a deer'}`, r);
  await g.E(`__put(${i},2)`); r = await J(`(()=>{const[x,z]=__put.at;emit('smash',{p:[x,terrainH(x,z),z+.5],r:2.5,id:__m.id});return{gone:WIL.g[${i}].an[0].gone,dead:WIL.dg?WIL.dg.an.length:0}})()`); ok(r.gone && r.dead == 1, `its smash kills ${i ? 'a rabbit' : 'a deer'}`, r);
  await g.E(`__put(${i},.6)`); r = await J(`(()=>{__m.vel=[0,0,9];wilWorld();return{gone:WIL.g[${i}].an[0].gone,dead:WIL.dg?WIL.dg.an.length:0}})()`); ok(r.gone && r.dead == 1, `running it down kills ${i ? 'a rabbit' : 'a deer'}`, r);
  r = await J(`(()=>{const D=WIL.dg.an[0],a=[D.mv.e[0],D.mv.e[1]];for(let k=0;k<30;k++){G.t+=1/30;wilLieAt(D,G.t)}const p=[D.o.x,D.o.z];__m.pos=[p[0],terrainH(p[0],p[1]-.5),p[1]-.5];__m.vel=[0,0,5];wilWorld();for(let k=0;k<40;k++){G.t+=1/30;wilLieAt(D,G.t)}return hypot(D.o.x-p[0],D.o.z-p[1])})()`); ok(r > .03 && r < 4, 'walking into the dead one shoves it', r);
}
/* the flying one: in the open and by light a dive is offered; under crowns, or far off in the dark, it is not */
{ const r = await J(`(()=>{const m=__m,h=hunters().find(x=>x!==m),R={open:[0,0],wood:[0,0],dark:[0,0]},L0=senseLight;let lit=1;senseLight=()=>lit;
  const test=(x,z,k,up,side)=>{h.pos=[x,terrainH(x,z),z];setState(h,'ok');m.pos=[x+side,terrainH(x,z)+up,z];m.at=null;m.aimO=null;R[k][1]++;if(skySees(m,h))R[k][0]++};
  for(let k=0,n=0,w=0;k<6000&&(n<25||w<25);k++){const a=k*2.4,r=20+k*.05,x=sin(a)*r,z=cos(a)*r;let c=0,t9=0;treesNear(x,z,t=>{if(!crowned(t))return;const d=hypot(t.x-x,t.z-z);if(d<9)t9=1;if(d<t.H*.16)c++});if(!t9){if(n++>25)continue;lit=1;test(x,z,'open',18,3);lit=0;test(x,z,'dark',40,3)}else if(c>0){if(w++>25)continue;lit=1;test(x,z,'wood',28,2)}}
  senseLight=L0;return R})()`);
  ok(r.open[1] > 2 && r.open[0] / r.open[1] > .9, 'in the open it can dive at whoever stands there', r.open); ok(r.wood[1] > 5 && r.wood[0] / r.wood[1] < .15, 'under the leaves nothing gives them away', r.wood); ok(r.dark[0] == 0, 'nor far below in the dark', r.dark); }
/* a body: taken up while warm, not once it has cooled; whoever is held by then stays held */
{ const r = await J(`(()=>{const h=hunters().find(x=>x!==__m);setState(h,'dead');const o=[];for(const t of [5,60,100,125,300]){h.deadT=t;o.push([t,bodyWhole(h),bodyFresh(h),r2(bodyWarm(h))])}return o})()`);
  ok(r[0][2] && r[1][2] && r[2][2] && !r[3][2] && !r[4][2], 'a body can be taken up for about two minutes, until it has visibly cooled', r); }
console.log(bad ? `${bad} FAILED` : 'ALL GOOD'); process.exit(bad ? 1 : 0);
