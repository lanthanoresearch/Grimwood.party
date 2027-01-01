// Monster sleep at the start: the host picks 30 s, 1, 3, 4 or 5 min (or at once); it wakes early when a player comes
// close, and has only normal sight and no abilities until it wakes. Usage: node scripts/test-monster-sleep.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 3}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
/* ---------- the setup choices ---------- */
ok(E('WAKES.join()==="0,30,60,180,240,300" && WAKE_PICK.join()==="0,30,60,180,240,300" && WAKE_NEAR===5'), 'the waits are at once, 30 s, 1, 3, 4 and 5 min; it wakes within 5 m');
ok(J('wakeTxt(0)')==='At once' && J('wakeTxt(30)')==='30 s later' && J('wakeTxt(60)')==='1 min later' && J('wakeTxt(240)')==='4 min later' && J('wakeTxt(300)')==='5 min later', 'each wait is named plainly');
ok(J('wakeChoices(0)').join() === '0,30,60,180,240,300' && J('wakeChoices(120)').join() === '0,30,60' && J('wakeChoices(360)').join() === '0,30,60,180' && J('wakeChoices(600)').join() === '0,30,60,180,240,300', 'the choices keep the half-night rule: only waits that leave half the night are offered');
ok(E(`WAKE_PICK.indexOf(-1)<0 && WAKE_PICK.indexOf(120)<0`), 'there is no random 1-3 min wait and no 2 min choice');
ok(E(`SET.wake==0 && WAKE_PICK.includes(0) && setWake(SET)==0 && wakeTxt(0)=='At once'`), 'At once is still the default');
ok(E(`(()=>{SET.wake=300;const s=castNight().setup;return setWake(SET)==300&&s.wake==300})()`), 'choosing 5 min puts a five minute wait on the night');
ok(E(`wakeIn(-1,1800)==0 && wakeIn(120,1800)==60 && wakeIn(240,300)==60 && wakeHold({wake:300,ents:[{mon:1}],len:1800}).wake==300 && wakeHold({wake:300,ents:[{mon:1}],len:300}).wake==60`), 'old or too-long waits fall back to the nearest wait that fits the night');
/* ---------- asleep, timer wake, proximity wake ---------- */
E(`G.phase='menu';SET.mode='classic';SET.len=20;SET.wake=180;hostGame(1);startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}G.t=0;0`);
ok(E('monAsleep() && G.md.wk==0 && G.setup.wake==180'), 'the monster starts asleep with a 3 min wait');
ok(E(`(()=>{const m=monsters()[0];return m.pos.every(Number.isFinite)&&m.pos[1]>-50})()`), 'it is on the map at the start');
const p0 = J(`monsters()[0].pos`);
E(`for(let i=0;i<60;i++){T0+=.05;logic(.05)}0`);
const p1 = J(`monsters()[0].pos`);
ok(Math.hypot(p0[0] - p1[0], p0[2] - p1[2]) < .5 && E('monAsleep()'), 'asleep, it stays in place while players look around');
E(`(()=>{const m=monsters()[0],h=hunters()[0];h.pos=[m.pos[0]+6,terrainH(m.pos[0]+6,m.pos[2]),m.pos[2]];h.vel=[0,0,0];return 0})()`);
E(`for(let i=0;i<4;i++){T0+=.05;logic(.05)}0`);
ok(E('monAsleep() && G.md.wk==0'), 'a player 6 m away does not wake it (16 ft is the edge)');
E(`(()=>{const m=monsters()[0],h=hunters()[0];h.pos=[m.pos[0]+4,terrainH(m.pos[0]+4,m.pos[2]),m.pos[2]];h.vel=[0,0,0];return 0})()`);
E(`T0+=.05;logic(.05);0`);
ok(E('!monAsleep() && G.md.wk==1'), 'a player within 5 m (about 16 ft) wakes it early');
E(`G.phase='menu';SET.mode='classic';SET.len=20;SET.wake=300;hostGame(1);startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}0`);
const w = E('G.setup.wake'); ok(w === 300, 'a five minute wait is put on the night: ' + w + ' s');
E(`G.t=G.setup.wake-.2; for(let i=0;i<6;i++){T0+=.05;logic(.05)}0`);
ok(E('!monAsleep() && G.md.wk==1'), 'when the timer ends, it wakes');
/* ---------- player monster: looking only, normal sight, no powers, early wake ---------- */
const mp = await bootNode({role: 'm', seed: 11, pre: `SET.mode='hunt';SET.len=20;SET.wake=180`}), M = mp.ev;
ok(M('G.me.mon && monAsleep() && G.md.wk==0'), 'a player is the monster: asleep at the start');
const r0 = JSON.parse(M('JSON.stringify({p:G.me.pos,y:G.me.look})'));
M(`G.t=40; G.inp={}; IN.d={fwd:1,run:1,act:1,jump:1,sight:1}; IN.yaw=${r0.y + .8}; CAMV.D=[Math.sin(IN.yaw),.1,Math.cos(IN.yaw)]; CAMV.pos=madd(add(G.me.pos,[0,2.9,0]),CAMV.D,-4);0`);
M(`for(let i=0;i<12;i++){T0+=.05;logic(.05)}0`);
const r1 = JSON.parse(M('JSON.stringify({p:G.me.pos,y:G.me.look,pow:G.me.pow,eye:G.me.eye,anim:!!G.me.anim,hk:G.md.hk,hw:G.me.hwN})'));
const turned = Math.abs(((r1.y - r0.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
ok(Math.hypot(r0.p[0] - r1.p[0], r0.p[2] - r1.p[2]) < .05 && turned < .01 && M('abs(wrapA(IN.yaw-G.me.look))>.5'), 'asleep, its player looks round, and it neither walks, jumps, strikes nor turns');
const lies = () => M(`(()=>{const m=G.me,P=m.rig.w;for(let i=0;i<3;i++)m.rig.update(m,1/30,surf);const g=q=>P[q][1]-terrainH(P[q][0],P[q][2]);return max(g('pel'),g('che'),g('hea'))<1.15&&dist(P.hea,P.pel)<2.6&&dist(P.knL,P.che)<1.9})()`);
ok(lies(), 'it lies curled up on the ground');
ok(r1.pow === 0 && r1.eye < .01 && !r1.anim, 'asleep: normal sight only (no night sight or heat vision) and no blow');
ok(r1.hk == null && r1.hw == null, 'asleep in a hunt: it does not howl');
M(`IN.d={}; (()=>{const m=monsters()[0],h=hunters()[0];h.pos=[m.pos[0]+4,terrainH(m.pos[0]+4,m.pos[2]),m.pos[2]];h.vel=[0,0,0]})();0`);
M(`for(let i=0;i<10;i++){T0+=.05;logic(.05)}0`);
ok(M('!monAsleep() && G.md.wk==1'), 'the player monster wakes when a hunter comes within 5 m');
ok(M(`G.me.state=='down'`), 'awake, it has to get up first');
M(`for(let i=0;i<50&&G.me.state!='ok';i++){T0+=.05;logic(.05)}0`); { const t = M('G.t'); ok(M(`G.me.state=='ok'`) && M(`(()=>{const P=G.me.rig.w;for(let i=0;i<40;i++){T0+=.025;logic(.025)}return P.che[1]-terrainH(P.che[0],P.che[2])>1.2})()`), 'and is on its feet within two seconds and a half') }
ok(M('G.me.pow===0 && G.me.eye<.01'), 'once awake, its night sight still starts off');
M(`IN.e={q:1};0`); M(`for(let i=0;i<4;i++){T0+=.05;logic(.05)}0`);
if (process.env.MK == 's') ok(M('G.me.pow===0 && G.me.form===1 && G.me.fm>0'), 'pressing it starts the change (the Skinwalker has no other sight)');
else if (process.env.MK == 'f') ok(M('G.me.pow===0 && G.me.eye<.01'), 'pressing it turns on no other sight (the Shrike has none)');
else ok(M('G.me.pow===1 && G.me.eye>.3'), 'pressing Night sight turns its night vision on');
/* on the page of a guest who plays it (it predicts its own movement): the body keeps still there too, in third and in first person */
for (const fp of [0, 1]) {
  const q = await bootNode({role: 'm', seed: 13, pre: `SET.mode='hunt';SET.len=20;SET.wake=180`}), Q = q.ev;
  Q(`S.fp=${!!fp};G.t=20;for(let i=0;i<4;i++){T0+=.05;logic(.05)}G.host=false;window.__y0=G.me.yaw;window.__iy=IN.yaw;window.__mx=0;window.__turn=0;for(let i=0;i<160;i++){T0+=1/60;if(!${fp})IN.yaw=wrapA(IN.yaw+.03);const a=IN.yaw;if(${fp}){G.me.rig.update(G.me,1/60,surf);sleepLook(G.me,[0,0,1])}logic(1/60);window.__turn+=abs(wrapA(IN.yaw-a));window.__mx=max(window.__mx,abs(wrapA(G.me.yaw-window.__y0)))}0`);
  ok(Q('monAsleep()') && Q('window.__mx') < .02 && (!fp || Q('window.__turn-abs(wrapA(IN.yaw-window.__iy))') < .1)/* (once round to where its head lies, the short way, and then still) */, `a guest's own sleeping monster does not turn either, ${fp ? 'nor does its view spin (first person)' : 'however they look round it'}`); await q.close();
}
{ const q = await bootNode({role: 'm', seed: 14, pre: `SET.mode='hunt';SET.len=20;SET.wake=180`}), Q = q.ev;
  Q(`S.fp=true;for(let i=0;i<4;i++){T0+=.05;logic(.05)}for(let i=0;i<30;i++)sleepView(G.me,1/30);0`); ok(Q(`SLV.on==1&&SLV.o<.9`), 'asleep in first person: the lids are there');
  ok(Q(`(()=>{const m=G.me;for(let i=0;i<4;i++)m.rig.update(m,1/30,surf);const a=[m.pos[0]-8,m.pos[1]+2.6,m.pos[2]],b=[m.pos[0]-8,m.pos[1]+.6,m.pos[2]];return !monRay(m,a,[1,0,0],.62)[0]&&monRay(m,b,[1,0,0],.62)[0]})()`), 'a shot well over it passes, a low one meets it');
  Q(`G.phase='menu';for(let i=0;i<60;i++){try{draw(1/30)}catch(e){}}0`); ok(Q(`!SLV.on`), 'the night left while it sleeps: the lids are gone'); await q.close(); }
const hp = await bootNode({role: 'm', seed: 12, pre: `SET.mode='hunt';SET.len=20;SET.wake=180`}); hp.ev(`for(let i=0;i<4;i++){T0+=.05;logic(.05)}hurtMon(G.me,20,hunters()[0],'bullet');for(let i=0;i<2;i++){T0+=.05;logic(.05)}0`);
ok(hp.ev('!monAsleep()'), 'struck in its sleep, it wakes'); await hp.close();
await mp.close();
await g.close(); if (g.errs.length || mp.errs.length) fails++;
console.log(fails ? fails + ' failed' : 'monster sleep ok'); process.exit(fails ? 1 : 0);
