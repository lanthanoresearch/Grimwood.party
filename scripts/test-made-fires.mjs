// Fires people make themselves (owner message 259; src/js/54d-made-fires.js), in Node, no browser: what it takes, where it
// goes, rain, more wood, embers, warmth and torches, the creature that comes to look and gives up, AI people, what guests,
// late joiners, older pages and the history of nights get, and how many there can be.
// Usage: node scripts/test-made-fires.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x === '' ? '' : '   ' + x)); if (!c) bad++ };
const near = (a, b, e) => Math.abs(a - b) <= e;
const S = nodeSim({seed: 'FLARE1', land: 1, ai: 0, monsters: 1, hunters: 3, rand: 5}), ev = S.ev, J = s => S.json(s);
ev(`globalThis.M=monsters()[0];globalThis.A=hunters()[1];globalThis.me=G.me;0`);
/* an open, dry, flat place away from everything */
ev(`globalThis.open_=(n=0)=>{let k=0;for(let i=0;i<3000;i++){const a=i*2.4,r=30+i*.12,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null||structNear(x,z,16)||lootSlope(x,z)>.12)continue;let ok=1;for(let j=0;j<27;j++){const q=[x+sin(j)*(j%4)*.6,0,z+cos(j)*(j%4)*.6];q[1]=terrainH(q[0],q[2]);const c=[...q];collide(c,.5);if(hypot(c[0]-q[0],c[2]-q[2])>.01||abs(surf(q[0],q[2],q[1]+.6)-q[1])>.03)ok=0}if(ok&&!looseFor({pos:[x,terrainH(x,z),z],mon:0},2.4)&&k++==n)return[x,terrainH(x,z),z]}};
  globalThis.put=(p,y=0)=>{me.pos=[...p];me.vel=[0,0,0];me.look=me.yaw=y;me.pitch=-.5;me.state='ok';me.crouch=me.prone=false;me.use=me.act=null;me.usedE=0;me.dis=0};
  /* the kit has to be in the hand: with a stick it waits in the other hand (e.wt) while the kit is out */
  globalThis.have=(kit,stick,torch)=>{me.pk.fkit=kit;me.wt=stick&&kit>0?{id:G.nid++,k:'stick',vr:3}:null;me.tool=stick?(kit>0?{id:G.nid++,k:'fkit',o:1}:{id:G.nid++,k:'stick',vr:3}):null;me.lt=torch?{id:G.nid++,k:'torch',fuel:300,lit:torch>1?1:0}:null;me.fh=null;refreshHold(me)};0`);
const step = (n, o = {}) => S.step(n, {yaw: ev('me.look'), pitch: -.5, ...o});
const act = () => ev(`(x=>x&&x.a)(interact(me))||''`);

/* ---- the kit ---- */
ok('nobody has one unasked', !J('kitN(me)'));
ok('chosen on the belt: three fires', J(`(()=>{const e={...me,ap:cleanAp({...me.ap,so:3}),pk:{}};giveStartKit(e,{});return e.pk.fkit})()`) == 3);
ok('brought even when none lie in the woods', J(`(()=>{const e={...me,ap:cleanAp({...me.ap,so:3}),pk:{}};giveStartKit(e,{items:{fkit:false}});return e.pk.fkit||0})()`) == 3);
ok('a found one goes on the belt, up to two', J(`(()=>{const e={pk:{},mon:false},r=[];for(let i=0;i<3;i++){const it={id:1,k:'fkit'};if(beltFull(e,it))r.push('full');else{beltTake(e,it);r.push(e.pk.fkit)}}return r})()`).join() == '3,6,full');
ok('the words at it', ev(`takeTxt({k:'fkit'})`) == 'Pick up fire kit');
ok('a found one is kept in its loop', J(`takePlan(me,{k:'fkit'}).to`) == 'belt');
const kits = J(`G.items.filter(i=>i.k=='fkit').map(i=>[i.id,...i.p])`); step(1);
const kits1 = J(`G.items.filter(i=>i.k=='fkit').map(i=>[i.id,...i.p])`);
ok('each lies at a real place, near the ground or on a floor or table', kits1.every(k => k.slice(1).every(Number.isFinite)) && J(`G.items.every(i=>i.p.every(Number.isFinite))`));
ok('some lie in houses and camps', kits1.length > 0 && kits1.length < 14, kits1.length + ' at Normal'); ok('and everybody is told', J(`G.items.filter(i=>i.k=='fkit').every(i=>G.dirty.has(i.id)||G.chg.has(i.id))`));
ok('to an older page it is a tourniquet, to ours a kit again', J(`(()=>{const w=itWire({id:1,k:'fkit',p:[1,2,3]}),k=w.k;return[k,flareIn(w).k,w.fk]})()`).slice(0, 2).join() == 'tq,fkit');

/* ---- what it takes ---- */
ev('globalThis.P0=open_(0);put(P0);0');
/* the kit is a belt thing the player takes out on purpose, with a stick in the other hand */
ev('have(0,0);me.pk.fkit=2;refreshHold(me);0');
ok('the kit is taken off the belt by choice', J(`beltDo(me,beltCode('fkit'))`) && J('[me.tool.k,me.pk.fkit,beltPlan(me,1).away,me.tool.o]').join() == 'fkit,2,1,1');
ok('a press of Belt puts it away again', J(`beltDo(me,1)`) && J('[!!me.tool,me.wt,beltList(me).includes("fkit"),me.pk.fkit]').join() == 'false,,true,2');
ev('have(0,1);me.pk.fkit=2;refreshHold(me);beltDo(me,beltCode("fkit"));0');
ok('with a stick in the hand the stick waits while the kit is out', J('[me.tool.k,me.wt.k,me.tool.o]').join() == 'fkit,stick,1');
ev('beltDo(me,1);0'); ok('and comes back to the hand when the kit goes away', J('[me.tool.k,!!me.wt,me.pk.fkit]').join() == 'stick,false,2');
ev('have(3,0);me.tool={id:G.nid++,k:"fkit",o:1};refreshHold(me);0'); ok('the kit in the hand without a stick: no', act() != 'mkfire', act());
step(2); ev('G.ev.length=0;me.usedE=0;0'); step(1, {use: 1}); step(5, {use: 1}); ok('and it says what is missing', J(`G.ev.filter(e=>e.type=='mfno').map(e=>e.w)[0]`) == 'You need a stick', J(`G.ev.filter(e=>e.type=='mfno').map(e=>e.w)[0]`));
step(2); ev('me.usedE=0;have(0,1);me.pk.fkit=3;refreshHold(me);0'); ok('a kit on the belt with a stick: no, it waits to be taken', act() != 'mkfire', act()); ev('have(0,1);0'); ok('a branch alone: no', act() != 'mkfire', act());
ev('have(0,1,1);0'); ok('a torch that is out does not do', act() != 'mkfire'); ev('have(0,1,2);0'); ok('a burning one does', act() == 'mkfire');
ev('have(3,1);0'); ok('the kit in the hand with a stick: yes', act() == 'mkfire' && ev('interact(me)&&interact(me).s') == 'Hold to break the stick and make a fire', ev('interact(me)&&interact(me).s'));
ok('it is a job of its own (80b-jobs): only the control that may do it does', J(`(()=>{DEV='kb';const r=[],q=m=>{const x=interactAs(me,m);r.push(!!x&&x.a=='mkfire')};q(JALL);q(JALL&~JBIT.mkfire);q(JBIT.mkfire);return[...r,JFOR.mkfire,JFOR.feed,jobAct('mkfire'),(jobSplit('mkfire',2),jobAct('mkfire')),(jobMerge('mkfire'),jobAct('mkfire'))]})()`).join() == 'true,false,true,mkfire,mkfire,act,oMkfire,act');
ev('me.prone=true;0'); ok('not lying down', act() != 'mkfire'); ev('me.prone=false;me.vel=[4,0,0];0'); ok('not while running', act() != 'mkfire'); ev('me.vel=[0,0,0];0');
let n = 0; while (n < 300 && !J('mfAll().length')) { step(1, {use: 1}); n++ }
ok('a few seconds of work', n > 80 && n < 240, (n / 30).toFixed(1) + ' s');
ok('the branch and one fire of the kit are gone', J('[me.pk.fkit,me.tool,me.wt]').join() == '2,,'); ok('and the kit is on the belt again', J('beltList(me).includes("fkit")')); ok('it burns, where they knelt', J('[mfState(mfAll()[0]),dist2(mfAll()[0].p,me.pos)]').join().startsWith('2,') && J('dist2(mfAll()[0].p,me.pos)') < 1.6);
ok('an event for the others', J(`G.ev.some(e=>e.type=='mfire'&&e.k=='new')`)); step(20);
ev('put(open_(5));have(3,1);0'); ok('letting go keeps everything', (step(40, {use: 1}), step(5), J('[me.pk.fkit,!!me.tool]').join()) == '3,true');

/* ---- more wood ---- */
ev('put(P0);have(0,1);me.pk.fkit=3;refreshHold(me);0'); step(30); ev('me.look=me.yaw=atan2(mfAll()[0].p[0]-me.pos[0],mfAll()[0].p[2]-me.pos[2]);0');
ok('a branch goes on the fire, not into a second one', act() == 'feed', ev('interact(me).s'));
const left = () => J('mfAll()[0].end-G.t'); const l0 = left(); step(60, {use: 1}); step(10);
ok('that is two minutes more, without the kit', near(left() - l0, 120, 5) && J('[me.pk.fkit,!!me.tool]').join() == '3,false', (left() - l0).toFixed(0) + ' s');
ev('for(let i=0;i<8;i++){have(3,1);const x=mfFor(me);if(x)mfFeed(me,x)}0'); ok('never more than eight minutes', left() <= 480.01, left().toFixed(0) + ' s'); ok('then it takes no more', act() != 'feed');

/* ---- what it does ---- */
ok('it warms', J('warmAt(me)') == 2); ok('three metres off too, ten not', J(`[warmAt({pos:add(mfAll()[0].p,[3,0,0])}),warmAt({pos:add(mfAll()[0].p,[11,0,0])})]`).join() == '2,0');
ev('have(0,0,1);0'); ok('a torch is lit at it', act() == 'relight'); step(70, {use: 1}); ok('and is full', J('[me.lt.lit,me.lt.fuel>300]').join() == '1,true');
ok('it lights the ground for the eyes of the AI', J('mfLit(me.pos)') > .5 && J('mfLit(add(me.pos,[60,0,0]))') == 0); ok('and is a light of the night', J('nightLights().some(l=>l.r==MKF.R&&dist2(l.p,mfAll()[0].p)<.1)'));
ok('heals like a campfire', J(`(()=>{const h=p=>{const e={...me,pos:p,life:20,hurtT:-99,wound:[0,0,0,0],state:'ok',regen:0};healthStep(e,1,false);return e.life};return h(add(mfAll()[0].p,[1.5,0,0]))>h(add(mfAll()[0].p,[60,0,0]))})()`) === true);
ev(`me.life=100;me.pos=[...mfAll()[0].p];have(0,0);0`); step(45); const lf = J('me.life'); ok('standing in it burns', lf < 97 && lf > 60, lf.toFixed(0)); ev('put(P0);me.life=100;me.brn=me.brx=0;0'); step(40); ok('beside it does not', J('me.life') > 99);

/* ---- where not ---- */
const why = () => ev('mfNo(me,mfSpot(me))');
ev('have(3,1);0'); { ev('me.look=me.yaw=atan2(mfAll()[0].p[0]-me.pos[0],mfAll()[0].p[2]-me.pos[2])+1.8;0'); ok('not right beside another', why() == 'Too close to a fire' && act() != 'mkfire', why()); }
ev(`{const r=REGL.find(r=>r.t=='cabin')||REGL.find(r=>r.t=='house');const[x,z]=toW(r,.2,.8);globalThis.C0=[x,r.h+.05,z];C0[1]=surf(x,z,r.h+1);put(C0,r.yaw)}0`); ok('not on a floor of boards', why() == 'Not on wood', why());
step(2); ev('G.ev.length=0;me.usedE=0;0'); step(1, {use: 1}); ok('and a press of Use says so, once', act() != 'mkfire' && (step(5, {use: 1}), J(`G.ev.filter(e=>e.type=='mfno').length`)) <= 1);
ev(`{let q=null;for(let i=0;i<60000&&!q;i++){const a=i*2.4,r=20+i*.012,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null)q=[x,z]}globalThis.W0=q}0`);
if (J('W0')) ok('not in water', ev('mfNo({...me,pos:[W0[0],waterAt(W0[0],W0[1]),W0[1]]},[W0[0],terrainH(W0[0],W0[1]),W0[1]])') == 'Too wet');
ok('not through a trunk or into one', J(`(()=>{let t=null;for(let i=-12;i<12&&!t;i++)for(let j=-12;j<12&&!t;j++){const q=treeAt(i,j);if(q&&q.r>.15&&waterAt(q.x,q.z)==null)t=q}const p=[t.x,terrainH(t.x,t.z),t.z];return mfNo({...me,pos:[t.x+1,terrainH(t.x+1,t.z),t.z]},p)!=''})()`));
ok('not on somebody', J(`(()=>{const p=open_(3);A.pos=[...p];const r=mfNo({...me,pos:add(p,[.9,0,0])},p);A.pos=add(p,[300,0,0]);return r})()`) == 'No room');

/* ---- rain ---- */
const clear = () => ev('mfAll().length=0;put(open_(1));have(3,1);0');
clear(); const t0 = J('interact(me).t'); ev('WXN.force.r=.5;WXN.nowT=null;0'); const t1 = J('interact(me).t'); ok('in the rain it takes longer', t1 > t0 * 1.3, t0.toFixed(1) + ' s, ' + t1.toFixed(1) + ' s');
ev('mfLight(mfSpot(me),me.id);0'); const r0 = left(); step(300); ok('and burns shorter', r0 - left() > 15, 'ten seconds take ' + (r0 - left()).toFixed(0));
ev('WXN.force.r=1;WXN.nowT=null;0'); const c = J(`(()=>{let n=0;for(let i=0;i<400;i++)if(mfCatch(me,{g:open_(1)}))n++;return n/400})()`); ok('in heavy rain it often does not catch', c > .25 && c < .6, (c * 100).toFixed(0) + '%');
ok('and nothing is lost by that', J('[me.pk.fkit,me.tool.k,me.wt.k]').join() == '3,fkit,stick'); ev('WXN.force.r=0;WXN.nowT=null;G.ev.length=0;0');

/* ---- embers, and out ---- */
clear(); ev('mfLight(mfSpot(me),me.id);mfAll()[0].end=G.t+1;mfAll()[0].out=G.t+91;0'); step(45);
ok('burnt down it glows', J('mfState(mfAll()[0])') == 1 && J('madeFirePts().length') == 0); ok('still a little warm, close by', J('warmAt(me)') == 2 && J('warmAt({pos:add(mfAll()[0].p,[5,0,0])})') == 0);
ev('have(0,1);0'); ok('a branch alone brings it back', act() == 'feed', ev('interact(me).s')); step(60, {use: 1}); ok('and it burns again', J('mfState(mfAll()[0])') == 2);
ev('mfAll()[0].end=G.t-100;mfAll()[0].out=G.t-9;have(0,1);0'); ok('cold, a branch is not enough', act() != 'feed' && act() != 'mkfire'); ev('have(3,1);0'); step(4); n = 0; while (n++ < 240 && J('mfState(mfAll()[0])') != 2) step(1, {use: 1});
ok('with the kit the old place burns anew', J('[mfAll().length,mfState(mfAll()[0])]').join() == '1,2');

/* ---- a cold campfire takes a burning torch, or the kit out of its pouch with a stick (never spent by itself) ---- */
ok('a cold campfire takes a torch, and the kit on the belt is not touched', J(`(()=>{const r=REGL.find(r=>r.t=='camp');if(!r)return 'none';const k=[r.lit,r.cold];r.lit=null;r.cold=1;const p=fireP(r);put([p[0]+1.2,p[1]-.3,p[2]]);me.pos[1]=terrainH(me.pos[0],me.pos[2]);have(2,1);const a=!!kindleFor(me);have(0,1,2);const x=kindleFor(me);if(x)doUse(me,x);const v=[a,!!x,campLit(r),me.pk.fkit,me.lt.fuel<300];r.lit=k[0];r.cold=k[1];return v})()`).join() == 'false,true,true,0,true');
{ const v = J(`(()=>{const r=REGL.find(r=>r.t=='camp');const k=[r.lit,r.cold],its=G.items;G.items=[];r.lit=null;r.cold=1;const p=fireP(r),n=mfAll().length;let q=null;for(let i=0;i<16&&!q;i++){const a=i/16*TAU,x=p[0]+sin(a)*1.5,z=p[2]+cos(a)*1.5,t=[x,surf(x,z,p[1]+1),z];const c=[...t];collide(c,.3);if(hypot(c[0]-t[0],c[2]-t[2])<.02)q=[t,a+PI]}put(q[0],q[1]);have(3,1);me.vel=[0,0,0];const x=interact(me);globalThis.CR=[r,k,its,n];return [x&&x.a,x&&x.s,mfFor(me)==null]})()`);
  ok('with the kit in the hand and a stick it is offered', v[0] == 'mkfire' && v[1] == 'Hold to light the campfire', v.join()); step(5); let k = 0; while (k++ < 260 && !J('campLit(CR[0])')) step(1, {use: 1});
  ok('and the kit lights that very campfire: one fire of the kit and the stick are gone', J('[campLit(CR[0]),me.pk.fkit,(me.wt||me.tool||{}).k||"",mfAll().length-CR[3]]').join() == 'true,2,,0', J('[campLit(CR[0]),me.pk.fkit,(me.wt||me.tool||{}).k||"",mfAll().length-CR[3]]').join() + ' after ' + (k / 30).toFixed(1) + ' s');
  ev('CR[0].lit=CR[1][0];CR[0].cold=CR[1][1];G.items=CR[2];have(3);0'); }

/* ---- the creature ---- */
const lure = (hard, far = 55, tries = 14) => J(`(()=>{G.setup.opt.hard=${hard};let went=0,saw=0;for(let i=0;i<${tries};i++){mfAll().length=0;const p=open_(i%5);const f=mfLight(p,me.id);f.t0=G.t-20;const a=i*1.7;M.pos=[p[0]+sin(a)*${far},0,p[2]+cos(a)*${far}];M.pos[1]=terrainH(M.pos[0],M.pos[2]);M.state='ok';if(!los(add(M.pos,[0,2.8,0]),add(p,[0,.7,0]))&&!los(add(M.pos,[0,2.8,0]),add(p,[0,2.2,0])))continue;saw++;const Q={};mfLure(M,Q);if(Q.wild&&Q.wild.go)went++}G.setup.opt.hard=1;return[went,saw]})()`);
{ const a = lure(0, 30, 60), b = lure(3, 30, 60); ok('it sees a new fire and comes for it', a[0] > a[1] * .75 && a[1] > 8, a.join(' of ')); ok('on Nightmare it is fooled less easily', b[0] / b[1] < a[0] / a[1], b.join(' of ')) }
ok('not through hills and trees', J(`(()=>{let n=0,k=0;for(let i=0;i<400;i++){mfAll().length=0;const p=open_(i%5);mfLight(p,1).t0=G.t-20;const a=i*.7,R=60+i%7*12;M.pos=[p[0]+sin(a)*R,0,p[2]+cos(a)*R];M.pos[1]=terrainH(M.pos[0],M.pos[2]);const e=add(M.pos,[0,2.8,0]);if(los(e,add(p,[0,.7,0]))||los(e,add(p,[0,2.2,0])))continue;k++;const Q={};mfLure(M,Q);if(Q.wild&&Q.wild.go)n++}return[n,k]})()`)[0] === 0);
ok('fog hides it', J(`(()=>{mfAll().length=0;const f=mfLight(open_(0),1);f.t0=G.t-20;const a=mfSee(f);WXN.force.f=1;WXN.nowT=null;const b=mfSee(f);WXN.force.f=0;WXN.nowT=null;return b<a*.5})()`));
/* the whole of it: it walks there, looks round, loses interest */
{
  ev(`mfAll().length=0;G.setup.opt.hard=0;{const p=open_(0),f=mfLight(p,me.id);f.t0=G.t-20;f.end=G.t+400;f.out=f.end+90;globalThis.F=f;for(const e of hunters()){e.pos=[p[0]+420,0,p[2]-300];e.pos[1]=terrainH(e.pos[0],e.pos[2])}for(let i=0;i<80;i++){const a=i*.9,R=38;M.pos=[p[0]+sin(a)*R,0,p[2]+cos(a)*R];M.pos[1]=terrainH(M.pos[0],M.pos[2]);if(los(add(M.pos,[0,2.8,0]),add(p,[0,.7,0]))&&waterAt(M.pos[0],M.pos[2])==null)break}
    M.vel=[0,0,0];M.state='ok';M.ai=mkMonAI(0);window.__cl=99}0`);
  let cl = 99, came = 0, gone = 0, known = 0, out = 0;
  for (let i = 0; i < 150; i++) { step(12); const q = J(`[dist2(M.pos,F.p),!!(M.ai&&M.ai.mfk&&M.ai.mfk.get(F.u)===1),mfState(F),M.ai.why]`); cl = Math.min(cl, q[0]); if (q[0] < 8) came = 1; if (q[1]) known = 1; if (q[2] != 2) out = 1; if (known && q[0] > 16) { gone = 1; break } }
  ok('it comes close to it', came, cl.toFixed(1) + ' m'); ok('finds nobody, and knows it for a fire', known); ok('and goes away again', gone, out ? 'after stamping it out' : '');
}
ok('standing in it burns the creature', J(`(()=>{const f=F;f.end=G.t+100;f.out=G.t+190;f.t0=G.t-20;M.ai=null;M.state='ok';M.pos=[...f.p];const l=M.life;for(let i=0;i<30;i++){G.t+=1/30;burnStep(1/30)}return l-M.life})()`) > 1);
ok('its foot puts it out', J(`(()=>{mfStamped(F.p);return[mfState(F),F.out-G.t]})()`).join().startsWith('1,'));
ev('M.pos=[900,0,900];G.setup.opt.hard=1;0');

/* ---- AI people ---- */
{
  ev(`mfAll().length=0;{const p=open_(2);A.pos=[...p];A.vel=[0,0,0];A.state='ok';A.lt=null;A.tool={id:G.nid++,k:'stick',vr:2};A.pk.fkit=2;A.life=100;refreshHold(A);A.ai=mkHumAI(2);A.ai.mfq=0;A.ai.mfg={t:G.t}}me.pos=add(A.pos,[70,0,0]);me.pos[1]=terrainH(me.pos[0],me.pos[2]);0`);
  let i = 0; for (; i < 60 && !J('mfAll().length'); i++) step(12); ok('one of the AI makes one for itself', J('mfAll().length') == 1 && J('A.pk.fkit') == 1, (i * .4).toFixed(0) + ' s'); ev('A.ai=null;A.pos=add(A.pos,[300,0,0]);0');
}

/* ---- the others' pages, coming late, a night that is over ---- */
clear(); ev('mfLight(open_(1),me.id);mfLight(open_(4),me.id);mfAll()[1].end=G.t-5;mfAll()[1].out=G.t+60;G.ev.length=0;0');
const T = nodeSim({seed: 'FLARE1', land: 1, ai: 0, monsters: 1, hunters: 3, rand: 9});
ev('for(const[i,v]of G.dirty)G.chg.set(i,v);0'); /* (as logic() does, 85) */ const full = JSON.stringify(J('fullState()')); T.ev(`G.host=0;applyFull(${full});0`);
ok('somebody who comes late sees them as they are', T.json('mfAll().map(f=>mfState(f))').join() == '2,1' && near(T.json('mfAll()[0].end'), J('mfAll()[0].end'), .1));
ok('and the kits that lie about', T.json(`G.items.filter(i=>i.k=='fkit').length`) == J(`G.items.filter(i=>i.k=='fkit').length`), T.json(`G.items.filter(i=>i.k=='fkit').length`));
const { MF, ...old } = JSON.parse(full); ok('a host from before them: none, and nothing breaks', (T.ev(`applyFull(${JSON.stringify(old)});0`), T.json('mfAll().length')) === 0);
ev('G.ev.length=0;have(3,1);mfLight(open_(6),1);0'); const evs = JSON.stringify(J('G.ev')); T.ev(`for(const e of ${evs})fxHook(e);0`); ok('a new one arrives as an event', T.json('mfAll().length') == 1 && T.json('mfState(mfAll()[0])') == 2);
ok('nonsense from the wire does no harm', (T.ev(`for(const a of [null,5,[],[1,2],[7,['x',1,2]],[8,[1,null,3]]]){mfPut(a);fxHook({type:'mfire',k:'new',f:a})}mfUnpack({a:1});mfUnpack([null,[1]]);0`), T.json('mfAll().length')) === 0);
const kept = JSON.stringify(J('mfKeep()')); T.ev(`mfKept(${kept});G.t=5000;0`); ok('in the history of nights they burn as they did at the end', T.json('mfAll().map(f=>mfState(f))').join() == J('mfAll().map(f=>mfState(f))').join() && T.json('mfAll().some(f=>mfSize(f)>.2)'));

/* ---- how many ---- */
clear(); ev('for(let i=0;i<20;i++){mfLight([i*4,0,0],1);if(i<3){mfAll().at(-1).end=G.t-200;mfAll().at(-1).out=G.t-100}}0');
ok('twelve at most', J('mfAll().length') == 12); ok('the cold ones go first', J('mfAll().every(f=>mfState(f)==2)'));
ok('a new night begins without any', J('(()=>{const s=G.setup;G.setup={...s};const n=mfAll().length;G.setup=s;return n})()') === 0);
ev('mfAll().length=0;0'); { const q = J(`(()=>{const P=mfSpot(me),o=[10,P[0]+.3,0,P[2],.6];const o2=[1,P[0]+.2,0,P[2],.5],a=mfPlant(o2);MFB.t=null;const f=mfLight(P,0);MFB.t=null;const b=mfPlant(o2),c=mfPlant([1,P[0]+9,0,P[2],.5]);mfAll().length=0;MFB.t=null;return[a,b,c]})()`); ok('nothing grows in a fire', q.join() == '1,0,1', q.join()) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
