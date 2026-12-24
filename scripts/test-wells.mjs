// Wells (22g-well, 88l-over, 88m-well; owner message 222): a real shaft with water in it; nobody gets in by walking, running or jumping at it,
// climbing in works, there is no way out and one drowns when the endurance is spent; bodies and things fall in whole; the creature never does.
// node scripts/test-wells.mjs [places people drown things creature]   (all of them without an argument; one by one on a busy machine)
import {nodeSim} from './lib-node-sim.mjs';
const only = process.argv.slice(2), want = k => !only.length || only.includes(k);
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const S = nodeSim({seed: 'W1', land: 1, rand: 3}), J = S.json;
S.ev(`{Mesh.prototype.build=()=>({n:1,va:0});RISK.k=0;globalThis.__W=[...WELLS].sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];globalThis.__m=G.ents.find(e=>e.mon);__m.ai=null;
 /* me, at an angle a round the well and a distance d from its middle, looking at it */
 globalThis.__put=(a,d,o={})=>{const e=G.me,W=__W,x=W.x+cos(a)*d,z=W.z+sin(a)*d;setState(e,'ok');e.rig.rag=null;Object.assign(e,{pos:[x,surf(x,z,W.rim+2),z],vel:[0,0,0],wv:[0,0],life:maxLife(e),en:enMax(e),tired:false,ov:null,anim:null,act:null,use:null,dis:0,getup:0,stum:0,bal:0,fl:0,ground:true,crouch:false,prone:false,jp:0,land:0,brth:null,wsw:0,wsk:0,usedE:0,wclb:null,frozen:0,deadT:0,seat:null,...o});e.look=e.yaw=atan2(W.x-x,W.z-z);G.winner=null;__m.pos=[x+300,terrainH(x+300,z),z];return 0};
 globalThis.__at=()=>{const e=G.me,W=__W;return{t:r2(G.t),r:r2(hypot(e.pos[0]-W.x,e.pos[2]-W.z)),h:r2(e.pos[1]-W.y),st:e.state,sw:e.wsw?1:0,life:r2(e.life),en:r2(e.en),br:r2(e.brth??60),un:r2(e.under||0),how:e.how||'',ov:e.ov?e.ov.k:-1,q:e.ov?r2(e.ov.q):0}};0}`);
const to = (n, f = 1, o = {}) => S.ev(`{const e=G.me;for(let i=0;i<${n};i++){const a=e.look;__frame(1/30,{mx:sin(a)*${f},mz:cos(a)*${f},...${JSON.stringify(o)}});}}0`), at = () => J('__at()');

if (want('places')) {
  let n = 0, wrong = [], cov = 0, gaps = 0;
  for (const [seed, land] of [['W1', 1], ['W1', 0], ['QX7', 2], ['K9', 3]]) {
    S.ev(`reseed(codeSeed('${seed}'));buildRegions(${land},1,1,null);0`);
    const L = J(`WELLS.map(W=>{let lo=1e9,hi=-1e9;for(let i=0;i<16;i++){const h=terrainH(W.x+cos(i*PI/8),W.z+sin(i*PI/8));lo=min(lo,h);hi=max(hi,h)}const mx=((W.x%64)+64)%64,mz=((W.z%64)+64)%64;return{s:'${seed}${land}',spr:r2(hi-lo),up:r2(W.rim-hi),foot:r2(lo-W.y+1.55),b:mx>1&&mx<63&&mz>1&&mz<63,top:!!W.top,dry:waterAt(W.x,W.z)==null,wat:waterInfo(W.x,W.z).d,out:waterInfo(W.x+1.3,W.z)==null}})`);
    n += L.length; wrong.push(...L.filter(q => q.up < .5 || q.foot < .05 || !q.b || !q.top || !q.dry || q.wat != 4.5 || !q.out));
    /* the ground with the hole in it, at every fineness: it covers the piece but for the hole, with every triangle the right way up */
    for (const m of [64, 32, 16]) { const [w, b] = J(`(()=>{let worst=0,bad=0;for(const W of WELLS){const cx=floor(W.x/CH),cz=floor(W.z/CH),n=${m},st=CH/n,w=n+3,ox=cx*CH,oz=cz*CH,{A,pts}=wellCut([W],n,ox,oz,w*w),P=i=>i>=w*w?[pts[i-w*w][0]-ox,pts[i-w*w][2]-oz]:[(clamp(i%w,1,w-2)-1)*st,(clamp(floor(i/w),1,w-2)-1)*st];
      let area=0;for(let i=0;i<A.length;i+=3){const a=P(A[i]),b=P(A[i+1]),c=P(A[i+2]),s=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;if(s>1e-9)bad++;area+=abs(s)}worst=max(worst,abs(area+12*.64*sin(TAU/24)-CH*CH))}return[worst,bad]})()`); cov++; if (w > .002 || b) gaps++ }
  }
  ok(n > 6 && !wrong.length, `${n} wells: rim over the ground, foot in it, 4.5 m of water, their roof on ${JSON.stringify(wrong)}`); ok(!gaps, `the hole in the ground closes up to the ring at every fineness (${cov} checks)`);
  const a = J(`WELLS.map(W=>[W.x,W.y,W.z])`); S.ev(`reseed(codeSeed('W1'));buildRegions(1,1,1,null);reseed(codeSeed('K9'));buildRegions(3,1,1,null);0`); ok(JSON.stringify(a) == JSON.stringify(J(`WELLS.map(W=>[W.x,W.y,W.z])`)), 'the same wells from the same seed');
  S.ev(`reseed(codeSeed('W1'));buildRegions(1,1,1,null);__W=[...WELLS].sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];chunks.clear();0`);
}
if (want('people')) {
  let near = 9, inn = 0;
  for (let i = 0; i < 8; i++) for (const o of [{}, {run: 1}]) { S.ev(`__put(${i * Math.PI / 4 + .2},4)`); to(60, 1, o); const q = at(); near = Math.min(near, q.r); if (q.h < -.9 || q.r < .95) inn++ }
  ok(!inn, `walking and running at it from 8 sides: never in it, no nearer than ${near} m`);
  /* a jump that is no climb: the way in is taken away for this, only the wall is left */
  inn = 0; S.ev('globalThis.__f=wellFor;wellFor=()=>null;0'); for (let i = 0; i < 8; i++) for (const run of [0, 1]) { S.ev(`__put(${i * Math.PI / 4},3.2);G.me.en=999`); for (let j = 0; j < 80; j++) to(1, 1, {run, jump: j > 8 && j % 24 < 2 ? 1 : 0}); const q = at(); if (q.r < .95) inn++ } S.ev('wellFor=__f;0'); ok(!inn, 'jumping at it does not get in either');
  let T = [], sit = [], b = [], odd = 0;
  for (let i = 0; i < 8; i++) {
    S.ev(`__put(${i * Math.PI / 4},2.4)`); to(40, 1); to(2, 1, {jump: 1}); const t0 = at().t; let s = 0; for (let j = 0; j < 120 && !s; j++) { to(1, 0); const q = at(); if (q.ov == 3 && q.q >= .6) s = q.t - t0; if (q.h < -1.2 || q.h > 1) odd++ }
    sit.push(s); to(60, 0); const h = at(); if (h.ov != 3) odd++;
    if (i % 2) { to(60, -1); const q = at(); b.push(q.r > 1.2 && Math.abs(q.h) < .8 && q.st == 'ok' ? 1 : 0) } else { to(40, 1); for (let j = 0; j < 90; j++) to(1, 0); const q = at(); T.push(q.sw && q.h < -5 && q.st == 'ok' && q.life > 99 ? 1 : JSON.stringify(q)) }
  }
  ok(sit.every(s => s > .8 && s < 3.2) && !odd, `Jump at the stone: sitting on the rim after ${Math.min(...sit).toFixed(1)} to ${Math.max(...sit).toFixed(1)} s, and staying there`);
  ok(b.every(x => x), 'back: off it on the outside, unhurt'); ok(T.every(x => x == 1), 'a push forward: down the shaft and swimming, unhurt ' + T.filter(x => x != 1));
  let head = 0, up = 0, wrong = 0; for (let i = 0; i < 24; i++) { S.ev(`__put(${i * .7},6)`); let d = 0, k = 0; for (let j = 0; j < 150; j++) { const r = at(); const jump = !d && r.r < 2 ? (d = 1) : 0; to(1, d && !jump ? 0 : 1, {run: 1, jump}); const q = at(); if (q.ov > 2) k = q.ov } const q = at(); if (k == 4) { head++; if (!(q.h < -4)) wrong++ } else if (k == 3) { up++; if (q.ov != 3) wrong++ } else wrong++ }
  ok(head > 3 && up > 3 && !wrong, `sprint and Jump: ${head} went in head first, ${up} got onto the rim, ${wrong} neither`);
  ok(J(`(()=>{__put(0,1.25);const x=interact(G.me);return x&&x.a=='over'&&x.o.W?x.s:0})()`), 'the prompt: ' + J(`(()=>{const x=interact(G.me);return x&&x.s})()`));
  ok(J(`(()=>{const e=G.me;__put(.3,1.25);overStart(e,wellFor(e,sin(e.look),cos(e.look)),0);e.ov.q=.44;const w=JSON.parse(JSON.stringify(packOver(e))),o=e.ov,g={};unpackOver(g,w);const d=dist(g.ov.r,o.r)+dist(g.ov.n,o.n);e.ov=null;return d<.05&&g.ov.k==3&&!!g.ov.W})()`), 'a guest is told where they sit');
}
if (want('drown')) {
  /* swimming down there until it is over: treading water, then pushing at the wall with half the energy */
  const drown = (en, push) => { S.ev(`__put(0,2.4);G.me.pos=[__W.x+.1,__W.L-1.3,__W.z];G.me.ground=false;G.me.wsw=1;G.me.en=${en};0`); const t0 = at().t; let tired = 0, dead = 0, mr = 0; for (let j = 0; j < 1500 && !dead; j++) { to(3, push, {jump: j % 20 == 0 ? 1 : 0}); const q = at(); mr = Math.max(mr, q.r); if (!tired && q.en <= 0) tired = q.t - t0; if (q.st == 'dead') dead = q.t - t0; if (q.h > -5) return {out: q} } return {tired: +tired.toFixed(0), dead: +dead.toFixed(0), mr, how: at().how} };
  const full = drown('enMax(G.me)', 0), half = drown('enMax(G.me)/2', 1); ok(full.tired >= 35 && full.tired <= 60 && full.dead > full.tired + 15 && full.dead <= 110 && full.how == 'drowned', 'no way out: tired and then drowned ' + JSON.stringify(full)); ok(half.dead < full.dead - 8, 'half the energy is less time ' + JSON.stringify(half)); ok(full.mr < .9, 'never into the wall');
  { for (let j = 0; j < 160; j++) to(3, 0); const h = J(`wellHips(G.me)`), r = J(`[hypot(wellHips(G.me)[0]-__W.x,wellHips(G.me)[2]-__W.z),wellHips(G.me)[1]-__W.L,G.me.frozen?1:0]`); ok(h && r[0] < 1 && r[1] < .3 && r[1] > -1.2, 'the body floats up there, near the surface ' + JSON.stringify(r)) }
}
if (want('things')) {
  let R = []; for (const k of ['rock', 'torch', 'flash', 'axe', 'bar']) for (const off of [0, .4]) { S.ev(`__put(0,6);window.__it={id:G.nid++,k:'${k}',p:[__W.x+${off},__W.rim+1.2,__W.z],v:[.5,0,.3],d:[1,0,0],lit:1,fuel:300};G.items.push(__it);launchItem(__it,0);0`); S.step(150); const q = J(`{r:r2(hypot(__it.p[0]-__W.x,__it.p[2]-__W.z)),h:r2(__it.p[1]-__W.y),lit:__it.lit||0}`); R.push([k, q]); S.ev('G.items.pop();0') }
  ok(R.every(([k, q]) => q.r < 1.05 && (k == 'torch' ? q.h > -6.3 && q.h < -5.7 && !q.lit : q.h < -9.8)), 'things dropped in lie on the bottom, a torch floats, out ' + JSON.stringify(R.filter(([k, q]) => q.r >= 1.05 || q.h > -5.7)));
  R = []; for (let i = 0; i < 12; i++) { S.ev(`__put(0,6);window.__it={id:G.nid++,k:'${['rock', 'flash', 'axe'][i % 3]}',p:[__W.x+cos(${i})*3,__W.y+.5,__W.z+sin(${i})*3],v:[-cos(${i})*${6 + i},.6,-sin(${i})*${6 + i}],d:[1,0,0]};G.items.push(__it);launchItem(__it,0);0`); S.step(120); R.push(J(`[r2(hypot(__it.p[0]-__W.x,__it.p[2]-__W.z)),r2(__it.p[1]-terrainH(__it.p[0],__it.p[2]))]`)); S.ev('G.items.pop();0') }
  ok(R.every(q => q[0] > .8 && q[1] > -.3 && q[1] < 1), 'thrown at the stone from outside they stay outside, or on the rim ' + JSON.stringify(R.filter(q => !(q[0] > .8 && q[1] > -.3 && q[1] < 1))));
  R = []; for (const st of ['down', 'dead']) for (const off of [0, .3, .55]) { S.ev(`__put(0,4);0`); to(3, 0); S.ev(`{const e=G.me;e.pos=[__W.x+${off},__W.rim+.9,__W.z];e.ground=false;0}`); to(1, 0); S.ev(`{const e=G.me;${st == 'down' ? `e.fallY=e.pos[1];fall(e,'stagger')` : `killH(e,'claw')`}}0`); let far = 0, t = 0; for (let j = 0; j < 100; j++) { to(1, 0); const q = J(`(R=>{if(!R)return 0;const k=G.me.rig.k||1;let m=0;for(const q of RAGK){const p=R.p[q];if(p[1]*k<__W.rim-.3)m=max(m,hypot(p[0]*k-__W.x,p[2]*k-__W.z))}return[m,wellHips(G.me)[1]-__W.y]})(G.me.rig.rag)`); if (q) { far = Math.max(far, q[0]); if (!t && q[1] < -4) t = j / 30 } } R.push({st, off, far: +far.toFixed(2), t: +t.toFixed(1), end: at().st + at().h}) }
  ok(R.every(q => q.far < 1.15 && q.t && q.t < 2.8), 'bodies fall in whole, inside the wall ' + JSON.stringify(R));
}
if (want('creature')) {
  let inn = 0, stuck = 0, T = [];
  S.ev(`globalThis.__mon=(a,d,h,v)=>{const m=__m,W=__W,x=W.x+cos(a)*d,z=W.z+sin(a)*d;setState(m,'ok');m.anim=null;m.climb=null;m.stag=0;m.ground=!h;m.pos=[x,(h?W.rim+h:terrainH(x,z)),z];m.vel=[-cos(a)*v,h?-2:0,-sin(a)*v];m.wv=[m.vel[0],m.vel[2]];m.look=m.yaw=atan2(-cos(a),-sin(a));G.me.pos=[W.x+200,terrainH(W.x+200,W.z),W.z];G.winner=null;0};
   globalThis.__mrun=(n,I)=>{const m=__m,W=__W;let lo=9,nr=9,on=0;for(let i=0;i<n;i++){T0+=1/30;simStep(1/30,{[m.id]:{...IDLE,yaw:m.look,pitch:0,mx:sin(m.look),mz:cos(m.look),...I}});grips();for(const e of G.ents)e.rig.update(e,1/30,surf);const r=hypot(m.pos[0]-W.x,m.pos[2]-W.z);lo=min(lo,m.pos[1]-terrainH(m.pos[0],m.pos[2]));nr=min(nr,r);on=r<1.6?on+1:0}return[r2(lo),r2(nr),on/30,wellGo]};0`);
  for (let i = 0; i < 20; i++) { const kind = i % 4, a = i * .9; if (kind == 0) S.ev(`__mon(${a},${i % 8 ? .4 : .01},2.5,0)`); else if (kind == 1) S.ev(`__mon(${a},6,0,7)`); else if (kind == 2) S.ev(`__mon(${a},4,1.5,8)`); else S.ev(`__mon(${a},1.2,1,2)`); const r = J(`__mrun(90,${kind == 1 ? '{run:1}' : '{mx:0,mz:0}'})`); if (r[0] < -.6 || r[3]) inn++; if (r[2] > 1) stuck++; T.push(r) }
  ok(!inn, 'the creature dropped on it, running and leaping at it, 20 times: never in it'); ok(!stuck, 'and never stuck there ' + JSON.stringify(T.filter(r => r[2] > 1)));
  S.ev(`__mon(0,2.2,0,0);G.ents.forEach(e=>e.ai=null);__put(0,2);G.me.pos=[__W.x,__W.L-1.3,__W.z];G.me.wsw=1;G.me.ground=false;0`); S.ev(`__m.pos=[__W.x+2,terrainH(__W.x+2,__W.z),__W.z];__m.look=__m.yaw=-PI/2;0`); const l0 = J('G.me.life'); for (let j = 0; j < 8; j++) S.ev(`{for(let i=0;i<30;i++){T0+=1/30;simStep(1/30,{[__m.id]:{...IDLE,yaw:-PI/2,atk:i<2?1:0,grab:i==15?1:0},[G.me.id]:{...IDLE}});for(const e of G.ents)e.rig.update(e,1/30,surf)}}0`); ok(J('G.me.state') == 'ok' && J('G.me.life') >= l0 - .1, 'from the rim it cannot reach somebody in the water');
  S.ev(`{const P=__W.top;smashHurt(P,9,1,0,3);globalThis.__b=[!!BREAKS.well,PROPS.broke.has(P.id),wellAt(__W.x,__W.z)===__W]}0`); ok(JSON.stringify(J('__b')) == '[false,true,true]', 'its posts and roof break, the stone and the shaft stay');
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
