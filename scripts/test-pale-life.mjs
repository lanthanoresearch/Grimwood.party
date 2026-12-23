// The Pale One senses life while it is still and quiet, and its own noise blinds it (docs/work/three-monsters.md 2b,
// src/js/53c-life.js), in Node without a browser: hearts (who has one, how fast), how its own steps, leaps, clicks and
// roars and loud things close by bury them, how long it takes to settle, walls and distance, and the AI living by the
// same rule: it finds a still person only near and only when it stands still itself.
// Usage: node scripts/test-pale-life.mjs
import {nodeNight} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (x === undefined ? '' : '   (' + JSON.stringify(x) + ')')); if (!c) fails++ };
const N = nodeNight({role: 'h', pre: `SET.max=4;SET.mon=1;SET.mk=['p','b'];SET.fill=true`, seed: 11}), E = N.E, J = s => JSON.parse(E(`JSON.stringify(${s})`));
/* an open flat place; the Pale One at its middle, one person d metres away; everyone else far off, nobody thinking */
E(`{const C=[];for(let x=-150;x<150;x+=8)for(let z=-150;z<150;z+=8){let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<9)c+=2});if(structNear(x,z,25)||waterInfo(x,z))c+=50;for(const q of [[8,0],[0,8],[-8,0],[0,-8]])c+=abs(terrainH(x+q[0],z+q[1])-terrainH(x,z));C.push([c,x,z])}C.sort((a,b)=>a[0]-b[0]);window.__O=C[0]}
  window.__M=monsters()[0];window.__h=hunters()[0];G.setup.wake=0;for(const e of G.ents)e.ai=null;
  window.__put=(d)=>{const m=__M,h=__h;for(const e of G.ents)if(e!==m&&e!==h){e.pos=[__O[1]+300,0,__O[2]+300];e.vel=[0,0,0]}
    setState(m,'ok');m.anim=null;m.pos=[__O[1],0,__O[2]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.ground=true;m.yaw=m.look=0;m.mess=null;
    setState(h,'ok');h.pos=[__O[1],0,__O[2]+d];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.life=100;h.en=100;h.pain=0;h.wound=h.wound.map(()=>0);h.lt=null;HEARTS.h.delete(h)};
  /* t seconds with this input for the Pale One, everyone else idle (the real host step) */
  window.__go=(t,I)=>{for(let i=0;i<t*30;i++){T0+=1/30;simStep(1/30,{[__M.id]:{...IDLE,yaw:0,pitch:0,...I}});for(const e of [__M,__h])e.rig.update(e,1/30,surf)}};0`);
const mess = () => +E('paleMess(__M)').toFixed(2), see = () => +E('paleSee(__M,__h)').toFixed(2);

console.log('-- hearts');
E('__put(6);__go(.2,{});0'); const calm = J('lifeOf(__h)');
ok(calm && calm.k < .45 && calm.bpm < 80 && Math.abs(calm.p[1] - E('__h.pos[1]') - 1.25) < .35, 'someone still and calm: a slow, faint beat at the chest', [calm.k, calm.bpm]);
E('__h.vel=[0,0,5];for(let i=0;i<60;i++){G.t+=1/30;lifeOf(__h)}__h.vel=[0,0,0];0'); const ran = J('lifeOf(__h)');
E('for(let i=0;i<150;i++){G.t+=1/30;lifeOf(__h)}0'); const after5 = J('lifeOf(__h)'); E('for(let i=0;i<1200;i++){G.t+=1/30;lifeOf(__h)}0'); const after45 = J('lifeOf(__h)');
ok(ran.bpm > calm.bpm + 40 && ran.k > calm.k + .3 && after5.k > calm.k + .15 && after45.k < after5.k - .1, 'running beats faster and stronger, and takes a while to calm down', [ran.k, after5.k, after45.k]);
E('HEARTS.h.delete(__h);__h.life=30;0'); const hurt = J('lifeOf(__h)'); ok(hurt.k > calm.k + .2, 'wounded: stronger', hurt.k); E('HEARTS.h.delete(__h);__h.life=100;0');
ok(E(`(()=>{const s=__h.state;__h.state='dead';const r=lifeOf(__h);__h.state=s;return r===null})()`), 'the dead show nothing'); ok(J('lifeOf(__M)').bpm < 60, 'a monster has a heart too, a slow one');
ok(E(`(()=>{const a={life:()=>({p:add(__M.pos,[0,.5,4]),bpm:130,k:.3})},L=[a];const S=()=>L;LIFE_SRC.push(S);let n=0;lifeNear(__M,35,x=>{if(x===a)n++});LIFE_SRC.pop();return n==1})()`), 'an animal only has to add itself to LIFE_SRC');

console.log('-- its own noise');
E('__put(6);__go(1,{});0'); ok(mess() < .02 && E('lifeClear(__M)') > .95, 'still and quiet: clear', mess());
E('__go(1.2,{mz:1});0'); const wv = E('hypot(__M.vel[0],__M.vel[2])'); const wm = mess(); ok(wm > .3 && wm < .8 && E('lifeClear(__M)') < .1, 'walking blurs it and buries the hearts', [wm, +wv.toFixed(1)]);
E('__put(6);__go(1.5,{mz:1,run:1});0'); ok(mess() > .95 && E('lifeClear(__M)') == 0, 'running: nothing but itself', mess());
{ const m0 = E('hypot(__M.vel[0],__M.vel[2])'); let t = 0, half = 0; for (; t < 5 && mess() > .06; t += .1) { E('__go(.1,{});0'); if (!half && mess() < .5) half = t } ok(m0 > 5 && t > 1 && t < 2.4, 'it settles in about a second and a half after stopping', [+half.toFixed(1), +t.toFixed(1)]) }
E('__put(6);__go(.5,{});__go(1/30,{q:1});__go(.1,{});0'); const cm = mess(); E('__go(1.7,{});0'); ok(cm > .7 && mess() < .1, 'a click costs the hearts for a moment', [cm, mess()]);
E('__put(6);__go(.5,{});__go(1/30,{roar:1});__go(.1,{});0'); ok(mess() > .85, 'a roar tears it', mess());

console.log('-- loud things close by');
for (const [n, d, lo, hi, what] of [['shot', 10, .8, 1, 'a shot 10 m away washes it out'], ['shot', 60, 0, .05, 'a shot 60 m away does not'], ['scream', 9, .5, 1, 'a scream close by'], ['knock', 3, .3, 1, 'someone banging right there'], ['knock', 20, 0, .05, 'banging 20 m away does not'], ['step', 3, 0, .05, 'footsteps do not']]) {
  E(`__put(30);__go(.6,{});__M.mess&&(__M.mess.veil=0);${n == 'shot' ? `emit('shot',{p:add(__M.pos,[0,1,${d}]),d:[0,0,-1],sg:1,id:__h.id})` : `emit('snd',{n:'${n}',p:add(__M.pos,[0,0,${d}]),v:1,id:__h.id})`};0`);
  E('__go(1/30,{});0'); const v = mess(); ok(v >= lo && v <= hi, what, v);
}
E('__go(1.8,{});0'); ok(mess() < .05, 'and it clears again');

console.log('-- who it can make out without hearing them');
E('__put(6);__go(2,{});0'); ok(see() > .3, 'still person 6 m away, itself still: yes', see());
E('__put(20);__go(2,{});0'); ok(see() == 0, '20 m away: no');
E('__put(6);__go(1.2,{mz:-1,run:1});__h.pos=add(__M.pos,[0,0,6]);__h.vel=[0,0,0];0'); ok(see() == 0, 'the same person, itself running: no', [see(), mess()]);
E(`__put(6);__go(2,{});emit('shot',{p:add(__M.pos,[4,1,8]),d:[0,0,-1],sg:1,id:__h.id});__go(1/30,{});0`); ok(see() == 0, 'right after a shot close by: no', see());
E('__go(2,{});0'); ok(see() > .3, '... and yes again once it is quiet');
{ /* a house: it outside, the person in the middle of the room, the wall between */
  const r = J(`(()=>{let s=null;for(let x=-420;x<420&&!s;x+=12)for(let z=-420;z<420&&!s;z+=12){const q=structAt(x,z);if(q&&HOUSE[q.t]&&SEG[q.t])s=q}if(!s)return null;const B=HOUSE[s.t],[x,z]=toW(s,0,0),[X,Z]=toW(s,B.w+3,0);__M.pos=[X,s.h,Z];__M.vel=[0,0,0];__M.mess=null;__h.pos=[x,s.h,z];__h.vel=[0,0,0];return [paleSee(__M,__h),+dist(__M.pos,__h.pos).toFixed(1)]})()`);
  if (r) ok(r[0] == 0 && r[1] < 12, 'behind the wall of a house: no', r); else ok(false, 'a house to try it with'); }
console.log('-- the AI');
const hunt = (secs, I, d) => { /* its own mind's eye: does it get sure of them (K.m, q 2) in this time? */
  E(`__put(${d});__M.ai=mkMonAI(0);__M.ai.rest=99;__M.ai.know.clear();window.__f=0;0`);
  return J(`(()=>{const m=__M,A=m.ai;for(let i=0;i<${secs}*30;i++){T0+=1/30;m.ai=null;simStep(1/30,{[m.id]:{...IDLE,yaw:0,pitch:0,...${I}}});m.ai=A;${I == '{}' ? '' : '__h.pos=add(m.pos,[3,0,5]);__h.pos[1]=terrainH(__h.pos[0],__h.pos[2]);__h.vel=[0,0,0];'}A.tk=(A.tk||0)-1/30;const X={...IDLE};if(A.tk<=0)monAI(m,A,X,1/30);const K=A.know.get(__h.id);if(K&&K.q==2){window.__f=i/30;break}}return __f})()`) };
const a = hunt(6, '{}', 6), b = hunt(5, '{mz:1,run:1}', 6), c = hunt(6, '{}', 22);
ok(a > 0 && a < 5, 'standing still it finds a silent, still person 6 m away', a); ok(b === 0, 'running it goes right past someone 6 m away', b); ok(c === 0, 'it never feels someone still 22 m away', c);
{ /* looking for somebody: it stops on the way, long enough to be quiet inside, and clicks only while it moves */
  E(`__put(60);__M.ai=mkMonAI(0);__M.ai.rest=0;__M.ai.know.clear();0`);
  const r = J(`(()=>{const m=__M;let L=0,quiet=0,was=0,mv=0,clk=0,badc=0,n=0;const f0=fxHook;fxHook=e=>{if(e.type=='snd'&&e.n=='pclick'){clk++;if(m.ai.why=='listen')badc++}f0(e)};
    for(let i=0;i<90*30&&alive(m);i++){T0+=1/30;__h.pos=[__O[1],terrainH(__O[1],__O[2]+60),__O[2]+60];__h.vel=[0,0,0];simStep(1/30,{});for(const e of [m,__h])e.rig.update(e,1/30,surf);const w=m.ai.why=='listen'||m.ai.why=='search'&&hypot(m.vel[0],m.vel[2])<.2;if(w&&!was){L++}if(w&&lifeClear(m)>.8){if(!n)quiet++;n=1}if(!w){n=0;mv++}was=w}
    fxHook=f0;return {stops:L,quiet,moving:+(mv/30).toFixed(0),clicks:clk,badc,why:m.ai.why}})()`);
  ok(r.stops >= 4 && r.quiet >= r.stops * .6, 'searching, it stops, gets quiet inside and listens', r); ok(!r.badc, 'and does not click while it listens'); }
console.log(fails ? 'FAIL: ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
