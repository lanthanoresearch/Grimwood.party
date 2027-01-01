// The legendary gun (docs/work/gear-rules.md, 40b-belt-gun), in the real simulation: how often and where it lies, what a
// belt does to the creature and to people, its rate, climb and noise, that it needs both hands and takes no other
// ammunition, and how much it sends over the network while it fires.
// Node only (no browser). Usage: node scripts/test-belt-gun.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++ };
const S = nodeSim({seed: 'BELT', land: 1, ai: 0, hunters: 2, rand: 5}), E = S.ev, J = S.json;
E(`window.__clear=(()=>{for(let i=0;i<900;i++){const a=i*2.4,r=20+i*.6,q=[Math.sin(a)*r,0,Math.cos(a)*r];q[1]=terrainH(q[0],q[2]);const o=add(q,[0,1.45,0]);if(waterAt(q[0],q[2])!=null)continue;for(let k=0;k<12;k++){const y=k*.52,t=add(q,[Math.sin(y)*18,0,Math.cos(y)*18]);t[1]=terrainH(t[0],t[2]);if(waterAt(t[0],t[2])!=null)continue;const v=sub(add(t,[0,1.8,0]),o);if(solidRay(o,norm(v),25)==null||solidRay(o,norm(v),25)>19.5)return{q,y}}}})();
window.__set=(o={})=>{const h=G.me,m=monsters()[0],C=window.__clear;h.pos=[...C.q];h.vel=[0,0,0];h.ground=true;h.wound=[0,0,0,0];h.brk=[0,0,0,0];h.limb=[1,1,1,1];h.life=100;h.en=100;h.anim=h.act=h.use=null;h.dis=h.stum=h.bal=0;h.mgH=h.mgC=h.mgR=0;h.lt=null;h.back=null;h.prone=h.crouch=false;setState(h,'ok');h.sd=0;h.ap=wornAp(cleanAp({}));h.yaw=h.look=C.y;h.pitch=0;
 h.tool={id:9e5,k:'lmg',ammo:100};refreshHold(h);const D=o.d||12;m.pos=add(h.pos,[Math.sin(C.y)*D,0,Math.cos(C.y)*D]);m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.ai=null;m.life=m.maxLife=o.life||700;m.pain=0;m.noDown=0;m.stag=0;setState(m,'ok');G.winner=null;G.ev=[];for(const i of G.items)if(dist2(i.p,h.pos)<5)i.p=[i.p[0]+80,i.p[1],i.p[2]]};
/* a person who holds it on the creature: the view climbs and wanders as on the page, their hand brings it back late */
window.__fire=(t,skill,I={},f)=>{const h=G.me,m=monsters()[0];let n=0;const at=()=>{const P=m.rig&&m.rig.w,v=sub(m.state=='down'?(P&&P.pel?P.pel:add(m.pos,[0,.5,0]))/* (its middle as it goes down: it sinks onto its knees first) */:add(m.pos,[0,1.7,0]),add(h.pos,[0,1.45,0]));return[Math.atan2(v[0],v[2]),Math.atan2(v[1],Math.hypot(v[0],v[2]))]};const q=[];
 for(let i=0;i<t*30;i++){const a0=h.tool&&h.tool.ammo;q.push(at());const a=q[Math.max(0,q.length-7)];h.look+=wrapA(a[0]-h.look)*skill;h.pitch+=(a[1]-h.pitch)*skill;simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,pitch:h.pitch,hf:1,aim:1,...I}});for(const e of G.ents)if(e.rig)e.rig.update(e,1/30,surf);
  for(let k=a0-(h.tool?h.tool.ammo:a0);k>0;k--){n++;h.wdr=(h.wdr||0)*.8+(Math.random()-.5)*1.1;h.pitch+=MG.climb*(.75+.6*h.mgH);h.look+=MG.wander*h.wdr}if(f&&f(i/30))break}return n};0`);

console.log('Where and how often');
const luck = J(`(()=>{const S0=SEED;let a=0,b=0,c=0,n=6000;for(let i=0;i<n;i++){SEED=codeSeed('W'+i);a+=mgLuck({})?1:0;b+=mgLuck({leg:0})?1:0;c+=mgLuck({leg:2})?1:0}const g=mgLuck({items:{shotgun:false,revolver:false}});SEED=S0;return[a/n,b,c/n]})()`);
console.log(`  one night in ${(1 / luck[0]).toFixed(1)}`);
check(luck[0] > .38 && luck[0] < .46 && luck[1] == 0 && luck[2] == 1, 'two nights in five by itself (owner messages 475, 479); the host can have it never or always');
const at = J(`(()=>{const r=[];for(let k=0;k<7;k++){reseed(codeSeed('N'+k));buildRegions(landOf({}),mapOf({}),objOf({}));ITEMS=[];gearItems({leg:2});const g=ITEMS.filter(i=>i.k=='lmg'),p=g[0]&&g[0].p,c=p&&GCRATES.some(c=>Math.hypot(c.x-p[0],c.z-p[2])<.5);ITEMS=[];gearItems({leg:0});r.push({n:g.length,d:p?Math.hypot(p[0],p[2]):0,c,h:p?p[1]-terrainH(p[0],p[2]):0,cr:GCRATES.length,none:ITEMS.filter(i=>i.k=='lmg').length,x:p&&[p[0]|0,p[2]|0],w:p&&waterAt(p[0],p[2])!=null,amm:ITEMS.length})}return r})()`);
console.log('  ' + at.map(a => `${a.d.toFixed(0)} m`).join(', ') + ' from the start');
check(at.every(a => a.n == 1 && a.d >= 229 && !a.none), 'never more than one, always a long way from the start');
check(at.every(a => a.c && a.h > 0 && a.h < .7 && !a.w), 'in one of the old crates, dry and above the ground');
check(new Set(at.map(a => a.x.join())).size == at.length, 'somewhere else every night');

const S2 = 0; /* the world the shooting happens in again */ E(`loadWorld(G.worldCode||'BELT',G.setup.opt);window.__clear=window.__clear;0`);
console.log('A belt');
/* (30 of each: with six, luck decided how the two compare) */
const kill = (o, sk, I) => J(`(()=>{const r=[];for(let k=0;k<30;k++){__set(${JSON.stringify(o)});const m=monsters()[0];const n=__fire(14,${sk},${JSON.stringify(I || {})},()=>!alive(m)||!G.me.tool||!G.me.tool.ammo);r.push({n,left:m.life/m.maxLife,dead:!alive(m),hit:G.me.sd/MG.hit,down:0})}return r})()`);
const good = kill({}, .35), tough = kill({life: 1100}, .35), poor = kill({d: 18}, .06), prone = kill({d: 18}, .1, {stance: 2});
const av = (r, k) => r.reduce((a, x) => a + +x[k], 0) / r.length;
console.log(`  steady hands at 12 m: ${av(good, 'n').toFixed(0)} rounds, ${(100 * av(good, 'hit') / av(good, 'n')).toFixed(0)}% of them hit, ${good.filter(x => x.dead).length} of 30 dead; a tough one keeps ${(100 * av(tough, 'left')).toFixed(0)}%; poor hands at 18 m leave ${(100 * av(poor, 'left')).toFixed(0)}%, the same lying down ${(100 * av(prone, 'left')).toFixed(0)}%`);
/* owner message 244: overpowered, every round at least a revolver's worth */
check(J('MG.hit>=MON_GUN.revolver&&MG.man>=78'), 'every round does at least what a revolver bullet does');
check(good.every(x => x.dead) && av(good, 'n') < 25, 'a short burst brings down one of the normal kind');
check(tough.every(x => x.dead) && av(tough, 'n') < 40, 'and a tough one a moment later');
/* (thirty in each of eight runs of chance: one run of thirty for poor hands comes out anywhere from 8 to 15 rounds) */
const r0 = S.randAt();
const many = (...a) => [11, 12, 13, 14, 15, 16, 17, 18].flatMap(n => (S.rand(n), kill(...a)));
const g8 = many({}, .35), p8 = many({d: 18}, .06), l8 = many({d: 18}, .1, {stance: 2});
S.randAt(r0);
console.log(`  240 of each: steady ${av(g8, 'n').toFixed(1)} rounds, poor ${av(p8, 'n').toFixed(1)}, poor lying down ${av(l8, 'n').toFixed(1)}`);
check(av(p8, 'n') > av(g8, 'n') * 1.12 && av(l8, 'n') > av(g8, 'n') * 1.12, 'poor hands waste more of the belt');
const dread = J(`(()=>{const out=[];for(let q=0;q<6;q++){__set({d:q%2?45:22,life:2500});const m=monsters()[0],h=G.me;m.ai=mkMonAI(0);const d0=dist(m.pos,h.pos);let min_=1e9,max_=0;const fire=q<3;let burst=0;
 for(let k=0;k<30*25;k++){const a=Math.atan2(m.pos[0]-h.pos[0],m.pos[2]-h.pos[2]);h.look=a;if(h.tool)h.tool.ammo=Math.max(60,h.tool.ammo);simStep(1/30,{[h.id]:{...IDLE,yaw:h.look+(fire?.9:0),pitch:.3,hf:fire&&k>30&&k<60?1:0}});const d=dist(m.pos,h.pos);min_=Math.min(min_,d);if(k>30*12)max_=Math.max(max_,d)}
 out.push({d0,min_,max_,m:m.ai.mode,life:h.life})}return out})()`);
console.log('  ' + dread.map(x => `${x.d0.toFixed(0)}→${x.max_.toFixed(0)} m (nearest ${x.min_.toFixed(0)})`).join(', '));
/* (some nights it circles for a while before it sees what you hold: then it is on the run by the end) */
check(dread.every(x => (x.max_ > 60 || x.m == 'flee' || x.min_ > 18) && x.life == 100) && dread.filter(x => x.max_ > 60 || x.m == 'flee').length >= 4, 'the creature runs from it, far, and touches nobody');
const one = J(`(()=>{__set({d:12});const h=G.me;h.look+=1.6;const a=[];for(let i=0;i<9;i++){const n=h.tool.ammo;for(let k=0;k<30;k++)simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,pitch:.1,hf:1}});a.push(n-h.tool.ammo)}for(let k=0;k<200;k++)simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,pitch:.1,hf:1,atk:0}});const e=h.tool.ammo;h.pk={...(h.pk||{}),rv:20,sg:20};for(let k=0;k<200;k++)simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,pitch:.1}});return{a,e,re:h.tool.ammo}})()`);
check(one.a.slice(1).every(n => n == 10), `ten rounds a second (${one.a.join(' ')})`);
check(one.e == 0 && one.re == 0, 'when the belt is through it is through: no other ammunition fits');

console.log('In the hands');
const hd = J(`(()=>{const w=k=>{const h=G.me;h.tool=k?{id:1,k}:null;return heroStatsOf(h).speed.total};__set();const h=G.me,r={s:w('lmg'),g:w('shotgun'),n:w(null)};
 __set();h.lt={id:7,k:'torch',lit:1,fuel:300};refreshHold(h);for(let k=0;k<60;k++)simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,hf:1}});r.lt=h.tool.ammo;
 __set();h.brk[0]=1;for(let k=0;k<3;k++)simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,hf:1}});r.one=h.tool?1:0;/* it hangs on the back now, and one arm does not bring it forward (39m-slots) */r.sl=!!h.back&&h.back.k=='lmg'&&!backPlan(h);const it=h.back;if(it){h.back=null;it.d=[0,0,1];it.v=[0,0,0];G.items.push(it);it.fly=0;it.p=add(h.pos,[Math.sin(h.yaw)*.6,.1,Math.cos(h.yaw)*.6]);const x=interact(h);r.take=!!(x&&x.it===it);h.brk[0]=0;const y=interact(h);r.take2=!!(y&&y.it===it);G.items.splice(G.items.indexOf(it),1)}
 __set();r.turn=mgTurn(h);h.tool={id:2,k:'revolver',ammo:6};r.turn0=mgTurn(h);return r})()`);
check(hd.s < hd.g * .95 && hd.g < hd.n, `slower to carry than the shotgun (${hd.s.toFixed(1)}, ${hd.g.toFixed(1)}, empty hands ${hd.n.toFixed(1)} m/s) and slower to turn (${hd.turn})`);
check(hd.lt == 100 && !hd.one && hd.sl && !hd.take && hd.take2, 'it needs both hands: not with a torch, not with a broken arm, on the back or on the ground');
check(hd.turn < .75 && hd.turn0 == 1, 'only this gun slows the turn');

console.log('What everybody else notices');
const nz = J(`(()=>{__set({d:30});const h=G.me;G.ev=[];G.lastShot=null;const heard=[];const f=wilHear;for(let k=0;k<150;k++)simStep(1/30,{[h.id]:{...IDLE,yaw:h.look+1.5,pitch:.1,hf:1}});const s=G.ev.filter(e=>e.type=='shot');return{n:s.length,bg:s.every(e=>e.bg),all:G.ev.length,loud:G.t-h.loudT<1.2,last:G.lastShot&&G.t-G.lastShot.t<.3,fi:packEnt(h).fi}})()`);
check(nz.n >= 4 && nz.n <= 6 && nz.bg && nz.loud && nz.last && nz.fi == 1, `the animals, the AI and the creature's map hear it once a second (${nz.n} in 5 s), the players' pages play the rounds themselves`);
const net = J(`(()=>{const out=[];for(const hf of[0,1]){__set({d:14});const h=G.me;G.dirty.clear();G.ev=[];let b=0;const L={};nsDiff(L,nsWire(h));const M=monsters()[0],LM={};nsDiff(LM,nsWire(M));for(let k=0;k<240;k++){const w=.12*Math.sin(k*.2);simStep(1/30,{[h.id]:{...IDLE,yaw:h.look+.004*Math.sin(k),pitch:w*.2,hf}});if(k%2){const E=[nsDiff(L,nsWire(h)),nsDiff(LM,nsWire(M))].filter(Boolean);b+=JSON.stringify(E).length+JSON.stringify(G.ev).length+JSON.stringify([...G.dirty].map(([i,v])=>[i,v&&itWire(v)])).length;G.ev=[];G.dirty.clear()}}out.push(b/8)}return out})()`);
console.log(`  a snapshot stream of ${net[0].toFixed(0)} bytes a second standing there, ${net[1].toFixed(0)} while it fires into the creature`);
check(net[1] - net[0] < 1500, 'firing costs the network about as much as somebody walking');
/* what a page pays for it: the rounds of two people firing at once, played as the page plays them */
E(`__set({d:14});window.__fxOn=(on,n)=>{const h=G.me,o=hunters()[1];o.ai=null;o.pos=add(h.pos,[3,0,0]);o.pos[1]=terrainH(o.pos[0],o.pos[2]);setState(o,'ok');o.look=h.look;for(const e of[h,o]){e.lt=null;e.tool={id:9e5+e.id,k:'lmg',ammo:1e5};refreshHold(e);for(let k=0;k<3;k++)e.rig.update(e,1/30,surf)}CAMV.pos=add(h.pos,[0,2,-3]);window.__N=0;for(let i=0;i<n;i++){G.t+=1/60;for(const e of[h,o])e.mgT=on?G.t:-9;if(on)h.pitch=.1*Math.sin(i*.05);mgFx(1/60);const P=[];for(const e of[h,o])mgProps(e,e.rig.w.haR,[0,0,1],P);mgLoose(P,CAMV.pos);window.__P=P.length;FX.parts=FX.parts.filter(p=>(p.age+=1/60)<p.life);window.__N=Math.max(window.__N,FX.parts.length)}return 0};__fxOn(1,300)`);
/* the processor's own time, so that a busy machine does not count */
const cost = on => { const a = process.cpuUsage().user; E(`FX.parts=[];__fxOn(${on},3000)`); return (process.cpuUsage().user - a) / 1e3 / 3000 };
const ms0 = cost(0), ms1 = cost(1);
console.log(`  two of them firing at once: ${ms1.toFixed(3)} ms a frame on the page (${ms0.toFixed(3)} with both quiet), at most ${E('window.__N')} bits of flash, smoke and dirt, ${E('window.__P')} drawings`);
check(ms1 < .8, 'and next to nothing of a frame');
E(`FX.parts=[];hunters()[1].tool=null;refreshHold(hunters()[1]);0`);
const ff = J(`(()=>{const r={};for(const on of[1,0]){G.setup.opt.ff=!!on;__set({d:60});const h=G.me,o=hunters()[1];o.ai=null;const C=window.__clear;o.pos=add(h.pos,[Math.sin(C.y)*7,0,Math.cos(C.y)*7]);o.pos[1]=terrainH(o.pos[0],o.pos[2]);/* healed of what the first half did to it, as __set does for the one who fires */o.wound=[0,0,0,0];o.brk=[0,0,0,0];o.limb=[1,1,1,1];o.life=100;setState(o,'ok');for(let k=0;k<4;k++)o.rig.update(o,1/30,surf);const v=sub(add(o.pos,[0,1.1,0]),add(h.pos,[0,1.45,0])),p=Math.atan2(v[1],Math.hypot(v[0],v[2]));for(let k=0;k<45;k++){simStep(1/30,{[h.id]:{...IDLE,yaw:C.y,pitch:p,hf:1}});for(const e of G.ents)e.rig.update(e,1/30,surf)}r[on]=alive(o)?o.life:0}G.setup.opt.ff=true;return r})()`);
check(ff[1] < 45 && ff[0] == 100, `friendly fire follows the setting (on: ${ff[1].toFixed(0)} left, off: ${ff[0].toFixed(0)})`);
/* a friend standing in its line: it steps aside rather than fire through them */
const fr = J(`(()=>{__set({d:16});const h=G.me,m=monsters()[0],o=hunters()[1];setState(o,'ok');o.life=100;h.ai=mkHumAI(1);o.ai=null;m.ai=null;const p0=[...h.pos],v=norm(sub(m.pos,h.pos));let hit=0;for(let t=0;t<30*4;t++){m.vel=[0,0,0];o.pos=add(p0,mul(v,3));o.pos[1]=terrainH(o.pos[0],o.pos[2]);h.ai.threat={p:[...m.pos],v:[0,0,0],t:G.t,id:m.id,see:1};const I={...IDLE,yaw:h.look,pitch:h.pitch};humAI(h,h.ai,I,1/30);simStep(1/30,{[h.id]:I});for(const e of G.ents)e.rig.update(e,1/30,surf)}const r={life:o.life,moved:dist2(h.pos,p0),am:h.tool.ammo};o.pos=[h.pos[0]-v[0]*30,0,h.pos[2]-v[2]*30];o.pos[1]=terrainH(o.pos[0],o.pos[2]);h.ai=null;return r})()`);
check(fr.life == 100 && fr.moved > .4, `an AI hunter steps aside for a friend in the line (${fr.moved.toFixed(1)} m, ${100 - fr.am} rounds, the friend unhurt)`);
const ai = J(`(()=>{__set({d:16});const h=G.me,m=monsters()[0];h.ai=mkHumAI(1);m.ai=null;const a0=100;let t=0;for(;t<30*24&&alive(m);t++){m.vel=[0,0,0];for(const e of G.ents)if(e.ai&&e!==h)e.ai=null;/* it stands in somebody's light: seeing it is not what is asked here */h.ai.threat={p:[...m.pos],v:[0,0,0],t:G.t,id:m.id,see:1};const I={...IDLE,yaw:h.look,pitch:h.pitch};humAI(h,h.ai,I,1/30);simStep(1/30,{[h.id]:I});for(const e of G.ents)e.rig.update(e,1/30,surf)}const r={am:h.tool?h.tool.ammo:-1,k:h.tool&&h.tool.k,life:m.life,t:t/30};h.ai=null;return r})()`);
console.log(`  an AI hunter with the creature 16 m off: ${100 - ai.am} rounds, creature at ${ai.life.toFixed(0)} after ${ai.t.toFixed(0)} s`);
check(ai.k == 'lmg' && ai.am < 98 && ai.life < 600, 'an AI hunter knows how to use it');
console.log(fails ? `FAILED (${fails})` : 'all ok'); process.exit(fails ? 1 : 0);
