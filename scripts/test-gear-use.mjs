// Gear in use (docs/work/gear-rules.md), played with the keys in the real simulation: the heat decoy that takes work to
// set up, goggles switched on and off, bare feet, gloves and what clothes take from a claw.
// Node only (no browser). Usage: node scripts/test-gear-use.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++ };
const S = nodeSim({seed: 'USE', land: 1, ai: 0}), E = S.ev, J = S.json;
/* one person on open ground, the monster far off and asleep; I: what they hold down for t seconds */
E(`window.__set=o=>{const h=G.me,m=monsters()[0];let p=null;for(let i=0;i<400&&!p;i++){const a=i*2.4,r=20+i*.5,q=[Math.sin(a)*r,0,Math.cos(a)*r];q[1]=terrainH(q[0],q[2]);if(maskAt(q[0],q[2],2)<.2&&maskAt(q[0],q[2],0)<.2&&!collideHit(q))p=q}
 h.pos=p;h.vel=[0,0,0];h.ground=true;h.wound=[0,0,0,0];h.brk=[0,0,0,0];h.life=100;h.en=100;h.seat=null;h.sore=0;h.bal=0;h.tool=null;h.lt=null;h.nvg=h.helm=null;h.act=h.use=null;h.dis=0;h.usedE=0;h.stum=0;h.wL=null;h.ap=wornAp(cleanAp({...AP0,...o}));setState(h,'ok');m.pos=[p[0]+300,0,p[2]];m.ai=null;m.pow=0;return 0};
/* one on the belt, taken out with Belt (39m-slots) */window.__dec=(h,id)=>{h.tool=null;h.hip=[{id,k:'decoy'}];__hold({},.5);__hold({sh:1},1/30);__hold({},.6);if(!h.tool||h.tool.k!='decoy')throw Error('no decoy in the hand')};
window.collideHit=p=>{const q=collide([p[0],p[1],p[2]],.6);if(Math.hypot(q[0]-p[0],q[2]-p[2])>.01)return true;let near=0;solids(p[0],p[2],3,c=>{for(const r of c.rocks)if(Math.hypot(r.x-p[0],r.z-p[2])<2.5)near=1});for(const i of G.items)if(dist2(i.p,p)<4)near=1;treesNear(p[0],p[2],t=>{if(Math.hypot(t.x-p[0],t.z-p[2])<4)near=1});return!!near||structAt(p[0],p[2])};
window.__hold=(I,t,f)=>{const h=G.me,n=Math.round(t*30);let k=0;for(let i=0;i<n;i++){k=i;simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,...I}});if(f&&f(h))break}return(k+1)/30};0`);

console.log('The heat decoy');
const dc = o => J(`(()=>{__set(${JSON.stringify(o || {})});const h=G.me;__dec(h,9e5);const pr=interact(h);const t=__hold({use:1},20,()=>{const i=G.items.find(i=>i.id==9e5);return i&&i.up});const it=G.items.find(i=>i.id==9e5);const r={say:pr&&pr.s,t,up:!!it.up,held:!!h.tool||h.hip.length>0,h0:decoyHeat(it)};h.usedE=0;__hold({},6);r.h1=decoyHeat(it);r.take=(interact(h)||{}).it===it;G.t+=DECOY_T-10;r.h2=decoyHeat(it);G.t+=14;r.h3=decoyHeat(it);G.t+=60;r.h4=decoyHeat(it);r.up2=!!it.up;r.take2=(interact(h)||{}).it===it;G.items.splice(G.items.indexOf(it),1);return r})()`);
const a = dc(), q = dc({wi: 1}), sl = dc({wi: -1, gl: 1});
console.log(`  set up in ${a.t.toFixed(1)} s, sharp hands ${q.t.toFixed(1)} s, slow hands in gloves ${sl.t.toFixed(1)} s; warmth ${[a.h0, a.h1, a.h2, a.h3, a.h4].map(v => v.toFixed(2)).join(' ')}`);
check(/Hold/.test(a.say || ''), 'the prompt says to hold');
check(a.up && !a.held && a.t >= 5 && q.t >= 5, 'it stands after at least five seconds of holding Use, however quick the hands');
check(sl.t > a.t && a.t > q.t, 'slow and gloved hands take longer');
check(a.h0 < .05 && a.h1 > .9 && a.h2 > .9, 'then it warms, and stays warm for its time');
check(a.h3 < .9 && a.h3 > .1 && a.h4 < .02 && a.up2, 'it cools over some seconds and goes on standing, cold');
check(!a.take && !a.take2, 'nobody picks it up again once it stands');
const lg = J(`(()=>{__set({});const h=G.me;__dec(h,9e5+1);__hold({use:1},3);const it=G.items.find(i=>i.id==9e5+1),s=it.set,cr=h.use&&h.use.k;__hold({},2);const kept=it.set,x=interact(h);const t=__hold({use:1},20,()=>it.up);
 /* another one, left for good */G.items.splice(G.items.indexOf(it),1);h.usedE=0;__dec(h,9e5+2);__hold({use:1},3);const i2=G.items.find(i=>i.id==9e5+2);__hold({},30);h.usedE=0;const y=interact(h),r={s,cr,kept,a:x&&x.a,say:x&&x.s,t,up:!!it.up,folded:i2.set==null,take:y&&y.a=='take'&&y.it===i2};
 /* and one lost to a blow */G.items.splice(G.items.indexOf(i2),1);__dec(h,9e5+3);h.usedE=0;__hold({use:1},3);const i3=G.items.find(i=>i.id==9e5+3);cancelAct(h);__hold({},.2);r.hit=!i3.up&&i3.set>.3;G.items.splice(G.items.indexOf(i3),1);return r})()`);
check(lg.cr == 'setup' && lg.s > .3 && lg.s < .7 && lg.kept == lg.s, 'letting go keeps how far it was');
check(lg.a == 'setup' && lg.up && lg.t < 5, 'holding Use again finishes it');
check(lg.folded && lg.take, 'left alone it folds up and can be taken again');
check(lg.hit, 'a blow stops the work, not what was done');

console.log('Goggles');
const gg = J(`(()=>{__set({sg:1});const h=G.me;h.nvg={id:9e5+5,k:'nvg'};const r=[gogOn(h)];__hold({q:1},1/30);r.push(gogOn(h),packEnt(h).nv.up);__hold({},.5);__hold({q:1},1/30);r.push(gogOn(h));h.nvg={id:9e5+6,k:'thg'};r.push(gogOn(h));
 const m=monsters()[0];m.pos=[h.pos[0],0,h.pos[2]+45];m.pos[1]=terrainH(m.pos[0],m.pos[2]);h.look=0;h.pitch=0;SENSE.L.clear();const w=senseSee(h,m);h.nvg.up=1;SENSE.L.clear();r.push(w,senseSee(h,m));h.nvg=null;m.pos[0]+=300;return r})()`);
check(gg[0] && !gg[1] && gg[2] == 1 && gg[3], 'one key puts them up and down again, and the others see it');
check(gg[4] && gg[5] > gg[6], `heat vision makes out the creature 45 m off (${gg[5].toFixed(2)}), pushed up it does not (${gg[6].toFixed(2)})`);

console.log('Feet, hands and cloth');
const run = o => J(`(()=>{__set(${JSON.stringify(o)});const h=G.me,l0=h.life;let far=0,v0=0,v1=0;h.en=1e6;const I={mx:Math.sin(1),mz:Math.cos(1),run:1};window.__rough=footRough;const p={...h.pos};for(let k=0;k<100;k++){h.en=100;h.pos=[...G.me.pos];h.bal=0;h.stum=0;h.tripT=9;setState(h,'ok');h.vel=[Math.sin(1)*5,0,Math.cos(1)*5];h.kind='earth';soreStep(h,1)}
 const r={sore:h.sore||0,life:l0-h.life,k:soreK(h),noise:heroStats(h.ap,['none']).by.noise.total,foot:heroStats(h.ap,['none']).by.footing.total,hands:heroStats(h.ap,['none']).by.hands.total,guard:heroStats(h.ap,['none']).by.guard.total,speed:heroStats(h.ap,['none']).by.speed.total};h.vel=[0,0,0];for(let k=0;k<60;k++)soreStep(h,1);r.rest=h.sore;return r})()`);
const bare = run({sh: 3}), boots = run({sh: 0}), hike = run({sh: 2}), runr = run({sh: 1});
console.log(`  a hundred seconds of running through the woods: bare feet sore ${bare.sore.toFixed(2)}, speed kept ${(bare.k * 100).toFixed(0)}%, life lost ${bare.life.toFixed(1)}; after a minute's rest ${bare.rest.toFixed(2)}`);
check(bare.noise < Math.min(boots.noise, hike.noise, runr.noise), 'bare feet are the quietest');
check(bare.foot > Math.max(boots.foot, hike.foot, runr.foot), 'and the surest');
check(bare.guard < Math.min(boots.guard, hike.guard, runr.guard), 'and protect the least');
check(bare.sore > .5 && bare.k < .95 && bare.k > .8 && bare.life < 8 && !boots.sore && !runr.sore, 'running over rough ground makes them sore and slower, never crippled; in shoes it does not');
check(bare.rest < bare.sore * .3, 'rest makes them well again');
const gl = [0, 1, 2, 3].map(i => run({gl: i}));
console.log('  hands: ' + gl.map(g => g.hands.toFixed(0) + '%').join(' ') + '   protection: ' + gl.map(g => g.guard.toFixed(1)).join(' '));
check(gl.slice(1).every(g => g.hands < gl[0].hands && g.guard > gl[0].guard), 'every glove protects something and costs quick hands; bare hands are the best at careful work');
const claw = o => J(`(()=>{__set(${JSON.stringify(o)});const h=G.me,m=monsters()[0];monHitH(m,h,30,[0,0,1],.2,'claw',h.pos);const c=100-h.life;h.life=100;monHitH(m,h,30,[0,0,1],.2,'smash',h.pos);const s=100-h.life;h.life=100;setState(h,'ok');return[c,s]})()`);
const c0 = claw({sh: 3}), c1 = claw({ol: 5, gl: 1, sh: 0});
console.log(`  a rake of the claws for 30: shirt and bare feet ${c0[0].toFixed(1)}, coat, work gloves and boots ${c1[0].toFixed(1)}`);
check(c0[0] == 30 && c1[0] < 26 && c1[1] == 30, 'cloth and leather take the edge off claws, and do nothing against its weight');
const cold = J(`[coldK({ap:wornAp(cleanAp({...AP0}))}),coldK({ap:wornAp(cleanAp({...AP0,ol:5,hat:5,gl:2,sc:1}))}),coldK({ap:wornAp(cleanAp({...AP0,sh:3}))})]`);
check(cold[1] < .75 && cold[0] == 1 && cold[2] >= 1, `warm clothes keep the cold out (${cold.map(v => v.toFixed(2)).join(', ')})`);
console.log(fails ? `FAILED (${fails})` : 'all ok'); process.exit(fails ? 1 : 0);
