// Gear (docs/work/gear.md): clothing really changes how far the monster sees you, how bright you are to its heat
// sight and how fast you move; guns start empty and load from ammunition found in the woods (the revolver holds 6);
// first-aid kits treat wounds but never give life back (only rest does); a heat decoy pulls the AI monster in.
// Node only (no browser). Usage: node scripts/test-gear.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++ };
const S = nodeSim({seed: 'GEAR', land: 1, ai: 0});
const E = S.ev, J = S.json;
const OL = ['none', 'poncho', 'ghillie', 'hunting jacket', 'rain shell', 'wool coat', 'thermal cloak', 'hi-vis vest'];

/* --- 1. the numbers: sight, heat, speed --- */
const W = J(`[0,1,2,3,4,5,6,7].map(ol=>{const ap=cleanAp({...AP0,ol,oc:0});const w=wearOf(ap),s=heroStats(ap,["torch"]).by;return{see:+w.see.toFixed(3),heat:+w.heatAll.toFixed(3),spd:+s.speed.total.toFixed(2)}})`);
OL.forEach((n, i) => console.log(`  ${n.padEnd(15)} seen x${W[i].see}  heat x${W[i].heat}  speed ${W[i].spd} m/s`));
check(W[2].see < W[0].see * .7, 'a ghillie suit is much harder to see than a shirt');
check(W[7].see > W[0].see * 1.15, 'a hi-vis vest is much easier to see');
check(W[6].heat < W[0].heat * .6, 'a thermal cloak hides most of your heat');
check(W[5].heat < W[0].heat, 'a wool coat hides some heat');
check(W[2].spd < W[0].spd && W[5].spd < W[0].spd, 'heavy layers (ghillie, wool coat) slow you a little');
const sh = J(`[0,1,2].map(sh=>heroStats(cleanAp({...AP0,sh}),["torch"]).by.speed.total)`);
check(sh[1] > sh[0], 'trail runners are faster than work boots');
const prot = J(`[biteGuard(cleanAp({...AP0,sc:1}),null,2),biteGuard(cleanAp({...AP0,hat:6}),null,0),biteGuard(AP0,null,0),biteGuard(AP0,1,0)]`);
check(prot[0] > 0 && prot[1] > 0 && prot[2] == 0 && prot[3] > prot[1], 'a scarf gives a small chance against a bite at the throat, a hard hat and more so a helmet against one at the head');
/* the Protection stat adds up claws, feet and exactly the chance the creature's finish rolls (owner: show players what really happens) */
const pg = J(`(()=>{const sc=cleanAp({...AP0,sc:1,hat:0,f:0}),bite=a=>(heroStats(a).by.guard.total-guardOf(wearOf(a).claw,wearOf(a).feet,0))/GUARD_K.bite,hh=cleanAp({...AP0,sc:1,hat:6,f:0});return [bite(sc),MC.scarf*100,bite(hh),Math.max(MC.scarf,wearOf(hh).head)*100,heroStats(cleanAp({...AP0,sc:0,hat:0,f:0,sh:3})).by.guard.total]})()`);
console.log('  Protection shown / rolled: scarf ' + pg[0].toFixed(1) + ' / ' + pg[1].toFixed(1) + ', scarf and hard hat ' + pg[2].toFixed(1) + ' / ' + pg[3].toFixed(1) + ', nothing ' + pg[4]);
check(Math.abs(pg[0] - pg[1]) < .01 && Math.abs(pg[2] - pg[3]) < .01 && pg[4] == 0, 'the Protection stat is the chance the creature\'s finish really rolls (scarf, and scarf with a hard hat)');
/* the helmet: what the stat shows is what the finish does; it saves once and is knocked off; it is no help when torn in two */
const hl = J(`(()=>{const h=G.me,m=monsters()[0],ap=h.ap,ap0=cleanAp({...AP0,sc:0,hat:0,f:0});let n=0,off=0,tear=0;const N=3000;
  for(let i=0;i<N*2;i++){const kv=i<N?0:1;h.ap=ap0;h.scarfT=0;h.helm={id:G.nid++,k:'helm'};h.life=100;setState(m,'kill');m.vic=h.id;m.kv=kv;setState(h,'held');h.by=m.id;const s=scarfSave(m,h);if(kv){tear+=s?1:0}else if(s){n++;if(!h.helm&&!h.scarfT&&h.life<100)off++}}
  G.items=G.items.filter(x=>x.k!='helm');h.helm=null;h.scarfT=0;h.ap=ap;h.life=100;setState(h,'ok');setState(m,'ok');
  const bite=a=>(heroStats(a,['helm']).by.guard.total-guardOf(wearOf(a).claw,wearOf(a).feet,0))/GUARD_K.bite;return [bite(ap0),n/N*100,off==n,tear,bite(cleanAp({...ap0,hat:6}))]})()`);
console.log('  helmet: shown ' + hl[0].toFixed(1) + ', rolled ' + hl[1].toFixed(1) + ', with a hard hat under it ' + hl[4].toFixed(1));
check(Math.abs(hl[0] - hl[1]) < 4 && hl[2] && hl[3] == 0 && Math.abs(hl[4] - hl[0]) < .01, 'a helmet turns a bite at the head as often as the Protection stat says, and is knocked off by it');
const skin = J(`[0,AP_SKIN_N-1].map(sk=>wearOf(cleanAp({...AP0,sk})).see)`.replace('AP_SKIN_N', '(APN.sk||[0,0,0,0,0,0]).length'));
check(skin[0] !== skin[1], 'skin tone changes how easy you are to see at night');

/* --- 2. the AI monster: how far away it can notice you, by eye and by heat --- */
E(`window.__see=(ol,pow)=>{const m=monsters()[0],h=G.me;h.ap=wornAp(cleanAp({...AP0,ol,oc:0}));h.lt=null;h.vel=[0,0,0];m.pow=pow;let far=0;
  const base=[...h.pos],a=window.__ray;for(let d=6;d<=120;d+=2){const p=[base[0]+Math.sin(a)*d,0,base[2]+Math.cos(a)*d];p[1]=terrainH(p[0],p[2]);m.pos=p;m.look=Math.atan2(base[0]-p[0],base[2]-p[2]);m.state='ok';if(senseSee(m,h)>0)far=d}return far};0`);
/* a direction with a clear view a long way (the woods would block the line first otherwise) */
E(`(()=>{const h=G.me,b=add(h.pos,[0,1.2,0]);let best=0,ba=0;for(let k=0;k<72;k++){const a=k/72*TAU;let c=0;for(let d=4;d<=120;d+=4){const p=[h.pos[0]+sin(a)*d,0,h.pos[2]+cos(a)*d];p[1]=terrainH(p[0],p[2])+2.4;if(!los(p,b))break;c=d}if(c>best){best=c;ba=a}}window.__ray=ba;window.__clear=best;return 0})()`);
console.log('  clear line of sight for the test:', J('__clear'), 'm');
E(`G.t=G.len*.5;0`);
const eye = J(`[0,2,7].map(ol=>__see(ol,0))`), heat = J(`[0,6].map(ol=>__see(ol,1))`);
console.log(`  noticed by eye from: shirt ${eye[0]} m, ghillie ${eye[1]} m, hi-vis ${eye[2]} m;  by heat: shirt ${heat[0]} m, thermal cloak ${heat[1]} m`);
check(eye[1] < eye[0], 'the monster notices a ghillie suit closer than a shirt');
check(eye[2] > eye[0], 'the monster notices a hi-vis vest from further');
check(heat[1] < heat[0] * .75, 'heat sight finds a thermal cloak much closer than a shirt');

/* --- 3. heat brightness on the heat view --- */
const hv = J(`[0,6,5].map(ol=>{G.me.ap=wornAp(cleanAp({...AP0,ol}));return heatVec(G.me)[1]})`);
check(hv[1] < hv[0] * .6 && hv[2] < hv[0], 'the heat view draws a cloaked or coated torso cooler');

/* --- 4. start kit: guns start empty; the host's rule can take them away --- */
const kit = J(`(()=>{const h=G.me,o=[];h.ap=cleanAp({...h.ap,st:5});giveStartKit(h,{});o.push(h.tool&&h.tool.k,h.tool&&h.tool.ammo);giveStartKit(h,{kit:1});o.push(h.tool?h.tool.k:null,h.lt&&h.lt.k);h.ap=cleanAp({...h.ap,hp:2,pg:1});giveStartKit(h,{});o.push(h.tool.k,h.tool.ammo);return o})()`);
check(kit[0] == 'revolver' && kit[1] === 0, 'a starting revolver is empty');
check(kit[2] == null && kit[3] == 'torch', '"No guns" gives a torch instead');
check(kit[4] == 'shotgun' && kit[5] === 0, 'a starting shotgun is empty');
/* the other things you can start with: a heat decoy or a tourniquet on the belt or a first-aid kit in a pouch */
const kit2 = J(`(()=>{const h=G.me,o=[];h.ap=cleanAp({...h.ap,st:7,so:1});giveStartKit(h,{});o.push(h.tool?h.tool.k:beltList(h).join(),h.pk.tq,h.pk.med);h.ap=cleanAp({...h.ap,bp:1});giveStartKit(h,{});o.push(h.pk.tq,h.pk.med);giveStartKit(h,{kit:3});o.push(h.tool?h.tool.k:beltList(h).join()||null,h.pk.med,h.lt&&h.lt.k);h.ap=cleanAp({...h.ap,st:0,so:0,hp:0,bp:0});giveStartKit(h,{});return o})()`);
check(kit2[0] == 'decoy' && kit2[1] == 1 && kit2[2] == 0, 'you can start with a heat decoy and a tourniquet on the belt');
check(kit2[3] == 0 && kit2[4] == 1, '... or a first-aid kit in a pouch');
check(kit2[5] == null && kit2[6] == 0 && kit2[7] == 'torch', 'Power items off: the decoy and the first-aid kit stay at home');
/* both picks of every kind are kept, and the host's setting says which of the two you bring: with power items, without */
const both = J(`(()=>{const h=G.me,A=cleanAp({...AP0,hat:2,sg:2,ol:5,op:1,st:4,hp:2,so:1,bp:1}),o={};for(const kit of [0,1,2,3,4]){h.ap=A;giveStartKit(h,{kit});const w=apOn(h);o[kit]=[h.tool?h.tool.k:null,h.lt?h.lt.k:null,!!h.helm,w.hat,w.ol,h.pk.med,h.pk.tq].join()}h.ap=cleanAp({...AP0});giveStartKit(h,{});return o})()`);
console.log('  power items both / no guns / the old basics / neither / guns only:', JSON.stringify(both));
check(both[0] == 'shotgun,,true,0,2,1,0', 'All: the shotgun, the helmet with no hat under it, the ghillie suit and the first-aid kit');
check(both[1] == ',flash,true,0,2,1,0', 'No guns: the second choice for the hands, the rest as picked');
check(both[3] == ',flash,false,2,2,0,1', 'Neither: the cap is back on, the tourniquet is on the belt; the ghillie suit stays, clothes are never up to the host');
check(both[2] == both[3], 'a game set up before with "Basics" is the same');
check(both[4] == 'shotgun,,false,2,2,0,1', 'Guns only: the shotgun, and the ordinary picks but for the clothes');
/* goggles are a face thing, a helmet a head thing (owner message 145): both can be worn at once, each with what does not go
   with it left at home, and what is found on the way puts what was there in a pocket until it is gone again */
const hf = J(`(()=>{const h=G.me,o={},w=()=>{const a=apOn(h);return [!!h.helm,h.nvg&&h.nvg.k,a.hat,a.f].join()};
  h.ap=cleanAp({...AP0,hat:1,f:3,sg:2,fg:2});giveStartKit(h,{});o.both=w();o.ids=h.helm.id!=h.nvg.id;
  h.ap=cleanAp({...AP0,hat:1,f:3,fg:1});giveStartKit(h,{});o.gog=w();
  h.ap=cleanAp({...AP0,hat:4,f:2});giveStartKit(h,{});o.plain=w();h.nvg={id:9e5+7,k:'thg'};o.found=w();h.nvg=null;o.lost=w();
  const old=cleanAp({...AP0,sg:3,hat:1}),old1=cleanAp({...AP0,sg:1});o.old=[old.sg,old.fg,old1.sg,old1.fg].join();
  h.ap=cleanAp({...AP0});giveStartKit(h,{});return o})()`);
console.log('  helmet, goggles, hat, face:', JSON.stringify(hf));
check(hf.both == 'true,thg,0,0' && hf.ids, 'a helmet and heat goggles go together: no hat under the one, no mask under the other');
check(hf.gog == 'false,nvg,1,0', 'goggles go with a beanie, and take the mask off');
check(hf.plain == 'false,,4,2' && hf.found == 'false,thg,0,0' && hf.lost == 'false,,4,2', 'goggles found in the woods go on instead of the mask and the wide brim, which come back when they are gone');
check(hf.old == '0,2,0,1', 'a saved person who had goggles on the head has them on the face now');
/* saves from before: one list for everything */
const old = J(`[5,6,7].map(st=>cleanAp({...AP0,st})).concat([2,6].map(ol=>cleanAp({...AP0,ol})),[cleanAp({...AP0,so:2})]).map(a=>[a.st,a.hp,a.pg,a.ol,a.so,a.bo].join())`);
check(old.join('|') == '0,1,1,0,0,0|0,2,1,0,0,0|0,1,0,0,0,3|0,1,0,2,0,0|0,1,0,6,0,0|0,1,0,0,2,0', 'a person saved before has the same things, in the new lists: ' + old.join(' | '));

/* --- 5. ammunition: it fills the gun and nothing else is carried, the revolver holds 6 --- */
E(`(()=>{const h=G.me;h.ap=cleanAp({...h.ap,st:5});giveStartKit(h,{});const it={id:9e5,k:'rounds',n:12,p:[...h.pos]};G.items.push(it);takeItem(h,it);return 0})()`);
const p0 = J(`[G.me.pk.rv,G.me.tool.ammo]`);
S.step(150);
const p1 = J(`[G.me.pk.rv,G.me.tool.ammo]`);
check(p0[0] + p0[1] == 6, 'a box of 12 rounds: only one filling of the revolver is taken ' + JSON.stringify(p0));
check(p1[1] == 6 && p1[0] == 0, `a revolver holds 6 and nothing more is carried (${p1[1]} loaded, ${p1[0]} spare)`);
const shot = J(`(()=>{const h=G.me;fire(h);return h.tool.ammo})()`);
check(shot == 5, 'a shot uses one round');

/* --- 6. first-aid kit: treats every wound, never gives life back; rest does --- */
const med = J(`(()=>{const h=G.me,mx=maxLife(h);h.life=mx*.3;h.wound=[.6,.4,0,.5];const it={id:9e5+1,k:'med',p:[...h.pos]};G.items.push(it);takeItem(h,it);const n=h.pk.med,L=h.life;doUse(h,{a:'self',med:true});return{n,left:h.pk.med,w:h.wound,dl:h.life-L}})()`);
check(med.n == 1 && med.left == 0, 'a first-aid kit goes to the pouch and is used up');
check(med.w.every(w => w == 0), 'it dresses every wound');
check(med.dl == 0, 'it gives no life back');
const rest = J(`(()=>{const h=G.me,mx=maxLife(h);h.hurtT=-99;h.life=mx*.6;h.seat=null;for(let i=0;i<300;i++)healthStep(h,.1,false);const a=h.life;h.seat=[...h.pos];for(let i=0;i<600;i++)healthStep(h,.1,false);const b=h.life;h.seat=null;return{mx,a,b}})()`);
check(Math.abs(rest.a - rest.mx * .6) < .01, 'above 40% nothing comes back on its own');
check(rest.b > rest.a + rest.mx * .1, 'resting (sitting) brings life back above that');

/* --- 6b. the belt's tourniquet and the shotgun on your back --- */
const car = J(`(()=>{const h=G.me;h.pk={med:0,rv:0,sg:0,tq:0};h.back=h.wt=null;h.hip=[];h.lt=null;h.act=h.anim=h.use=null;h.dis=0;h.tool={id:9e5+5,k:'shotgun',ammo:2};refreshHold(h);
  const tq={id:9e5+6,k:'tq',p:[...h.pos]};G.items.push(tq);const ax={id:9e5+7,k:'axe',p:[...h.pos]};G.items.push(ax);takeItem(h,ax);const a1=[h.tool&&h.tool.k,h.back&&h.back.k];
  takeItem(h,tq);const a2=[h.tool&&h.tool.k,h.pk.tq];h.wound=[.7,0,0,0];h.life=maxLife(h)*.5;doUse(h,{a:'self'});const a3=[h.wound[0],h.pk.tq];
  backDo(h);return{a1,a2,a3,a4:[h.tool&&h.tool.k,h.back&&h.back.k,kitOfEnt(h)]}})()`);
check(car.a1[0] == 'shotgun' && car.a1[1] == 'axe', 'picking up an axe with the shotgun in your hands puts the axe on your back');
check(car.a2[0] == 'shotgun' && car.a2[1] == 1, 'a tourniquet picked up with full hands goes on the belt');
check(car.a3[0] == 0 && car.a3[1] == 0, 'the belt tourniquet is used to stop the bleeding');
check(car.a4[0] == 'axe' && car.a4[1] == 'shotgun', 'Back swaps the two');

/* --- 7. the heat decoy pulls the AI monster in --- */
const dc = J(`(()=>{const h=G.me,m=monsters()[0];h.back=h.wt=null;h.hip=[];h.tool={id:9e5+2,k:'decoy',o:1};refreshHold(h);h.yaw=0;h.wound=[0,0,0,0];h.seat=h.act=h.use=null;h.usedE=0;h.ground=true;h.wL=null;setState(h,'ok');G.items=G.items.filter(i=>dist2(i.p,h.pos)>4);for(let i=0;i<330&&(h.tool||h.use);i++){h.dis=0;G.t+=1/30;useStep(h,{...IDLE,use:1},1/30)}const it=G.items.find(i=>i.id==9e5+2);
  G.t+=6;it.on=G.t-6;/* the person walks well away, out of sight; the monster is 30 m from the decoy with its heat sight on */
  h.pos=[it.p[0]+120,0,it.p[2]+120];h.pos[1]=terrainH(h.pos[0],h.pos[2]);
  m.pos=[it.p[0],0,it.p[2]-30];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.look=0;m.yaw=0;m.ai=mkMonAI(0);m.ai.rest=0;m.pow=1;
  return{p:it.p,d0:dist(m.pos,it.p),heat:decoyHeat(it)}})()`);
check(dc.heat > .9, 'a decoy set down warms up');
let lured = false, dmin = dc.d0;
for (let k = 0; k < 20 && !lured; k++) { E(`(()=>{const m=monsters()[0];m.pow=1;return 0})()`); S.step(15); const r = J(`(()=>{const m=monsters()[0],it=G.items.find(i=>i.id==9e5+2);return{d:dist(m.pos,it.p),cut:!!it.cut}})()`); dmin = Math.min(dmin, r.d); if (r.cut) lured = true }
console.log(`  monster: ${dc.d0.toFixed(0)} m from the decoy, came within ${dmin.toFixed(1)} m`);
check(dmin < dc.d0 * .5, 'the AI monster goes for a warm decoy it can see');
check(lured, 'close up it sees what it is and tears it');
const cold = J(`(()=>{const it={on:G.t-400,k:'decoy'};return decoyHeat(it)})()`);
check(cold < .01, 'a decoy goes cold after a few minutes');

/* --- 8. the woods: ammunition and kits are placed by the host's Ammunition setting --- */
const world = J(`[0,2,3].map(a=>{ITEMS=[];for(const r of REGL)if(r.S){ITEMS.push({id:1,k:'revolver',p:[r.x,0,r.z],ammo:3})}gearItems({ammo:a});return{rounds:ITEMS.filter(i=>i.k=='rounds').length,shells:ITEMS.filter(i=>i.k=='shells').length,med:ITEMS.filter(i=>i.k=='med').length,gun:ITEMS.find(i=>i.k=='revolver').ammo}})`);
console.log('  in the woods (None, Normal, Plenty):', JSON.stringify(world));
check(world[0].rounds + world[0].shells == 0 && world[0].gun == 0, 'Ammunition: None leaves no ammunition and empty guns');
check(world[1].rounds > 0 && world[1].shells > 0 && world[1].med > 0, 'Normal puts rounds, shells and first-aid kits in the woods');
check(world[2].rounds + world[2].shells > world[1].rounds + world[1].shells, 'Plenty puts more');
/* a box that does not fit whole: what is over stays where it lies, not one round more or less */
const over = J(`(()=>{const h=G.me,p=pkOf(h),was=p.sg,tool=h.tool,back=h.back,I=G.items;h.tool=h.back=h.wt=null;h.hip=[];p.sg=0;const it={id:G.nid++,k:'shells',n:8,p:[...h.pos]};G.items=[...I,it];takeItem(h,it);
  const r={got:p.sg,left:G.items.includes(it)?it.n:0,full:beltFull(h,it)};
  /* with the gun in hand, the shells go straight into it */
  p.sg=0;h.tool={id:G.nid++,k:'shotgun',ammo:1};takeItem(h,it);r.gun=h.tool.ammo;r.pouch=p.sg;r.sent=G.dirty.get(it.id)===it;r.rest=G.items.includes(it)?it.n:0;h.tool=tool;h.back=back;G.items=I;p.sg=was;return r})()`);
check(over.got == 0 && over.left == 8 && over.full, 'without the gun, no shells are taken (nobody carries spare bullets) ' + JSON.stringify(over));
check(over.gun == 2 && over.pouch == 0 && over.rest == 7 && over.sent, 'found shells fill the gun, never above 2 ' + JSON.stringify(over));

/* --- 9. the monster's heat sight can be switched off --- */
const mnv = J(`(()=>{const m=monsters()[0];m.pow=0;m.ai=null;setState(m,'ok');/* (it may have been knocked down in the tests before) */G.setup.opt={...G.setup.opt,mnv:false};const I={...IDLE,q:1};simStep(1/30,{[m.id]:I});const off=m.pow;G.setup.opt.mnv=true;m.pow=0;setState(m,'ok');simStep(1/30,{[m.id]:{...IDLE,q:1}});return[off,m.pow]})()`);
check(mnv[0] == 0, 'with heat sight switched off the monster cannot turn it on');
check(mnv[1] > 0, 'with it on (the default) it can');
/* --- 9. an AI hunter bleeding, an axe in its hands and a tourniquet on its belt: it uses the belt one --- */
{
  const A = nodeSim({seed: 'GEAR2', land: 1, ai: 1, hunters: 2});
  A.ev(`(()=>{const m=G.ents.find(e=>e.mon);m.pos=[m.pos[0]+400,0,m.pos[2]+400];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ai=null;
    G.me.pos=[G.me.pos[0]+300,0,G.me.pos[2]+300];G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);
    const h=G.ents.find(e=>e.ai&&!e.mon);h.pk={med:0,rv:0,sg:0,tq:1};h.belt=0;h.sleeve=0;h.tool={id:9e5+40,k:'axe'};h.lt=null;refreshHold(h);h.wound=[.7,0,0,0];return 0})()`);
  A.step(30 * 12);
  const r = A.json(`(()=>{const h=G.ents.find(e=>e.ai&&!e.mon);return{b:bleeding(h),tq:h.pk.tq,tool:h.tool&&h.tool.k}})()`);
  check(!r.b && r.tq == 0 && r.tool == 'axe', 'an AI hunter ties off its own bleeding with the tourniquet from its belt, keeping its axe');
}
console.log(fails ? `FAIL: ${fails}` : 'all ok'); process.exit(fails ? 1 : 0);
