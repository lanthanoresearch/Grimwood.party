// QA round 1 (weapons): logic probes without a browser.
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 11});
const E = g.E;
await E(`window.__NOPOST=1;for(const o of G.ents)if(o!==G.me){o.ai=null;o.pos=[o.pos[0]+90,0,o.pos[2]+90];o.pos[1]=terrainH(o.pos[0],o.pos[2])}0`);
const give = (k, ammo) => E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.use=null;m.act=null;m.en=100;m.lt=null;m.tool={id:G.nid++,k:'${k}'${ammo != null ? ',ammo:' + ammo : ''}};refreshHold(m);IN.d={};IN.e={};IN.rmb=0;IN.thw=0;INM.aim=0;INM.rmb=0;return 0})()`);
const step = n => E(`for(let i=0;i<${n};i++){T0+=1/30;logic(1/30)}0`);
// 1. aim toggle setting for each gun
for (const k of ['shotgun', 'revolver', 'rifle']) {
  await give(k, 3); await E(`S.aimToggle=1;0`);
  await E(`IN.rmb=1;0`); await step(2); await E(`IN.rmb=0;0`); await step(6);
  console.log('aim toggle latched', k, await E(`JSON.stringify({INMaim:INM.aim,aim:!!G.me.aim})`));
  await E(`S.aimToggle=0;0`);
}
// 2. client prediction 'gun' vs host for the rifle (72-netsync nsHunMove vs 40-sim)
console.log('netsync predicts aim for rifle?', await E(`(()=>{const src=nsHunMove.toString();return /GUN\\[/.test(src.slice(0,2000))||/rifle/.test(src.slice(0,2000))})()`));
// 3. touch Throw with a loaded gun: what happens on a tap
await give('shotgun', 2);
await E(`TOUCH=true;DEV='touch';0`);
// the real touch Throw button handlers (86-hud-touch buildTouch): a quick tap keeps the gun, a held press throws it
const TH = "(()=>{const T=document.createElement('div');return 0})()";
await E(`throwAimDown(1);if(IN.thw)IN.rmb=1;0`); await step(3); await E(`if(IN.thw){IN.rmb=0;throwAimUp()}0`); await step(30);
console.log('loaded shotgun after a touch Throw TAP: tool', await E(`JSON.stringify(G.me.tool&&G.me.tool.k)`));
await E(`throwAimDown(1);if(IN.thw)IN.rmb=1;0`); for (let i = 0; i < 18; i++) await E(`T0+=1/30;IN.thg-=34;logic(1/30);0`);
console.log('  while held: aim (sights) =', await E(`G.inp[G.me.id]&&G.inp[G.me.id].aim`), 'dot is an arc?', await E(`!!throwAiming(G.me)`));
await E(`if(IN.thw){IN.rmb=0;throwAimUp()}0`); await step(30);
console.log('loaded shotgun after a touch Throw HOLD: tool', await E(`JSON.stringify(G.me.tool&&G.me.tool.k)`), 'shotguns flying', await E(`G.items.filter(i=>i.k=='shotgun'&&(i.fly||i.thr)).length`));
// 4. throw every kind from standing (secondary) and check it leaves the hand and flies
for (const k of ['rock', 'stick', 'knife', 'hatchet', 'machete', 'spear', 'bat', 'shovel', 'sledge', 'pan', 'axe', 'fork', 'bar']) {
  await give(k); await E(`IN.rmb=1;throwAimDown();0`); await step(6); await E(`IN.rmb=0;throwAimUp();0`); await step(20);
  console.log('throw', k, await E(`JSON.stringify({held:G.me.tool&&G.me.tool.k,fly:G.items.filter(i=>i.k=='${k}'&&(i.fly||i.thr||i.v&&len(i.v)>1)).length})`));
}
// 5. torch alone: secondary throws it
await E(`(()=>{const m=G.me;m.tool=null;m.lt={id:G.nid++,k:'torch',fuel:300,lit:1};refreshHold(m);m.anim=null;m.cd=0;return 0})()`);
await E(`IN.rmb=1;throwAimDown();0`); await step(6); await E(`IN.rmb=0;throwAimUp();0`); await step(20);
console.log('torch thrown', await E(`JSON.stringify({lt:G.me.lt&&G.me.lt.k})`));
// 6. rifle: empty, pouch rounds -> reload, then fires
await E(`(()=>{const m=G.me;m.lt=null;m.tool={id:G.nid++,k:'rifle',ammo:0};refreshHold(m);pouch(m).rf=4;m.anim=null;m.cd=0;return 0})()`);
await step(200);
console.log('rifle reload from pouch', await E(`JSON.stringify({ammo:G.me.tool.ammo,pk:pouch(G.me)})`));
// 7. a crawling person with a hatchet: what the Use button does
await give('hatchet'); await E(`setState(G.me,'crawl');IN.e.atk=1;0`); await step(3);
console.log('crawl hatchet anim', await E(`JSON.stringify(G.me.anim&&{n:G.me.anim.n,gnd:G.me.anim.gnd})`));
// 8. rifle item on the map: how many and pick prompt
console.log('rifles on map', await E(`G.items.filter(i=>i.k=='rifle').length`), 'arsenal counts', await E(`JSON.stringify(['knife','hatchet','machete','spear','bat','shovel','sledge','pan'].map(k=>[k,G.items.filter(i=>i.k==k).length]))`));
// 9. items too close to one another on cabin shelves (overlapping meshes)
console.log('cartridge boxes', await E(`G.items.filter(i=>i.k=='carts').length`), 'revolvers', await E(`JSON.stringify(G.items.filter(i=>i.k=='revolver').map(i=>i.ammo))`));
// a carton walked over goes into the pouch
await E(`(()=>{const m=G.me;m.tool={id:G.nid++,k:'axe'};refreshHold(m);pouch(m).rf=0;G.items.push({id:7e5,k:'carts',p:[...m.pos],ammo:5});return 0})()`); await step(3);
console.log('carton walked over: pouch rf', await E(`pouch(G.me).rf`), 'carton left', await E(`G.items.some(i=>i.id==7e5)`));
console.log('close pairs', await E(`(()=>{const o=[];const I=G.items.filter(i=>!i.fly);for(let a=0;a<I.length;a++)for(let b=a+1;b<I.length;b++){const d=dist(I[a].p,I[b].p);if(d<.3)o.push(I[a].k+'/'+I[b].k+':'+d.toFixed(2))}return JSON.stringify(o.slice(0,40))})()`));
process.exit(0);
