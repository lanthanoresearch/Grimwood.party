// The fourth monster, the Shrike (docs/work/shrike.md, docs/work/four-monsters.md): its numbers, who gets it, and what it is
// doing (53g wingOf) on every page; how it flies, what stops it, the fall that crushes, the snatch, being shot down. Logic only, in Node.
// Usage: node scripts/test-shrike.mjs [part=cast,state,fly,crash,cover,edge,catch,fall,taken,carry,shot,off,each,made,secret]
import {bootNode} from './lib-node-game.mjs';
/* (it begins where its own test has room: where a night really puts it is test-mon-start's) */
const PART = ((process.argv.find(a => a.startsWith('part=')) || '').slice(5) || 'cast,state,fly,crash,cover,edge,catch,fall,taken,carry,shot,off,each,made,secret').split(','), P = k => PART.includes(k);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5, day: false, pre: "SET.mon=2;SET.mk='f';SET.wake=0;SET.wx=1;monStart=()=>null"}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
E(`window.__s=monsters()[0];window.__drive=(e,n,I)=>{for(let i=0;i<n;i++){T0+=1/30;for(const o of G.ents){o.ai=null;o.own=o===G.me?Net.id:'x'+o.id;G.rin[o.id]={...IDLE,yaw:o.look||0}}G.rin[e.id]={...IDLE,yaw:0,pitch:0,...I(i,e)};logic(1/30)}};
 G.rin={};for(const h of hunters())h.pos[0]+=200;0`);

if (P('cast')) {
  ok(J('monsters().map(mtypeOf)').join() == '3,3' && E('monsters().every(m=>isShrike(m)&&!isPale(m)&&!isSkin(m))'), 'a setup that says its letter has it');
  const T = J('MTYPES[3]'), M = J('MTYPES'), v = k => Math.round(8.6 * T[k] * 10) / 10;
  ok(Math.round(700 * T.life) == 450 && E('mkMonster({mtype:3}).maxLife==round(monLife()*MTYPES[3].life)') && v('run') == 7.1 && T.fly.run == 22 && T.fly.low == 10.7 && T.hit == .7 && T.see == 1.6, 'life 450, 7.1 m/s on foot, 22 flying, blows .7, sight 1.6');
  ok(M.every((t, i) => i == 3 || t.life > T.life && t.run > T.run && t.hit > T.hit), 'the weakest of them, and the slowest on foot');
  ok(E(`powerOf(__s).n=='Fly'&&powerOn(powerOf(__s))&&!!IC[powerOf(__s).ic]&&monArt('f')!=monArt('b')&&KIND_SAY.length==MTYPES.length&&MON_PWR.length==MTYPES.length&&MULL_KIND.length==MTYPES.length`), 'its power, its pictures and its words are its own');
  ok(E(`!MTYPES[3].soon||!powersIn(['r']).includes(POWERS.fly)`) && E(`powersIn(['f']).includes(POWERS.fly)`), 'the setup names its power only where it can be');
  ok(/Shrike/.test(E('mwText(mwNight())')), 'the sunset says so: ' + E('mwText(mwNight())'));
}
if (P('state')) {
  ok(J("MTYPES.map((t,i)=>powerEyes({mon:1,mtype:i}))").join() == 'true,true,false,false', 'only the Beast and the Pale One begin with a sight of their own on');
  E('__s.ai=null;Object.assign(wingOf(__s),{air:0,k:0,perch:0,dive:0});0'); // (its own mind has it in the air by now)
  const s0 = J('[wingOf(__s),packEnt(__s).wg===undefined]'); ok(s0[1] && !s0[0].air && !s0[0].k, 'on foot nothing about its wings goes over the network');
  E(`__drive(__s,60,i=>({mz:1,fw:1,run:1,q:i==5?1:0}));0`); const w = J('({p:__s.pow,e:__s.eye,v:hypot(__s.vel[0],__s.vel[2]),st:__s.state,a:wingOf(__s).air,fin:__s.pos.every(isFinite)})');
  ok(!w.p && w.e < .01 && w.fin && w.a == 1, 'its button turns on no other sight: it flies', w);
  /* what the host says, as another page has it: the same creature, unpacked onto itself */
  const at = o => J(`(()=>{const m=__s;m.wing=null;shrikeSet(m,${o});const p=JSON.parse(JSON.stringify(packEnt(m)));m.wing=null;unpack(p,0);const a={...wingOf(m)};m.wing=null;unpack(p,1);const b=wingOf(m).k;m.wing=null;return [p.wg,a,b]})()`);
  const f = at('{air:1}'), d = at('{air:1,dive:1,from:22.4,at:4}'), n = at('{air:1,dive:1,from:9,at:null}'), p = at('{perch:3}'), h = at('{hit:1}'), u = at('{stun:1,left:1.2}');
  ok(f[0] === 1 && f[1].air == 1 && f[1].k == 0 && f[2] == 1, 'in the air: one number; the wings open on every page by themselves, and are open for whoever comes in late', f);
  ok(d[1].dive == 1 && d[1].from == 22 && d[1].at == 4 && n[1].at === null && JSON.stringify(d[0]).length < 12, 'falling on somebody: from how high, and on whom', [d, n]);
  ok(p[1].perch == 3 && h[1].hit == 1 && !h[1].air && u[1].stun == 1, 'sitting, struck out of the air, helpless');
  const c = J(`(()=>{const m={mtype:3,mon:1,vel:[0,0,0]},r=[];shrikeSet(m,{air:1});const go=(s,v)=>{m.vel=v;const n=m.wing.n;for(let i=0;i<s*60;i++)wingStep(m,1/60);r.push([m.wing.n-n,m.wing.hard,m.wing.k])};go(3,[0,0,0]);go(3,[0,5,0]);go(3,[0,-2,10.7]);shrikeSet(m,{dive:1});go(3,[0,-20,0]);shrikeSet(m,{air:0,dive:0});go(1,[0,0,0]);return r})()`);
  ok(c[0][2] == 1 && c[1][0] >= c[0][0] && c[2][1] < c[0][1] && c[3][1] < .01 && c[4][2] == 0, 'it beats hardest climbing, less gliding, not at all falling; and folds its wings on the ground', c);
}

/* an open place, flat and clear of trees and houses, for what follows; and it put there, h metres up */
E(`window.__open=(R=16)=>{for(let i=0;i<4000;i++){const a=i*2.399,r=60+i*.2,x=r*Math.cos(a),z=r*Math.sin(a);if([0,12,24,36].some(d=>structAt(x,z+d))||waterAt(x,z)!=null||propHit([x,terrainH(x,z)+1,z],8)||SILOS.some(p=>Math.hypot(p.x-x,p.z-z)<45))continue;let n=0;for(let b=0;b<12;b++)for(const q of [.4,1])treesNear(x+Math.cos(b)*R*q,z+Math.sin(b)*R*q,()=>n++);if(!n&&Math.abs(terrainH(x+6,z)-terrainH(x-6,z))<2)return [x,z]}return null};
 window.__at=(e,x,z,h=0)=>{e.pos=[x,terrainH(x,z)+h,z];e.vel=[0,0,0];e.wv=[0,0];e.ground=!h;setState(e,'ok');e.anim=null;e.cd=0;e.stag=0;e.pain=0;e.life=e.maxLife||e.life;e.noDown=0};
 window.__air=(m,x,z,h)=>{__at(m,x,z,h);m.wing=null;shrikeSet(m,{air:1});m.wing.k=1};window.__h=m=>m.pos[1]-surf(m.pos[0],m.pos[2],m.pos[1]+.4);
 window.__P=hunters()[0];window.__vic=(x,z)=>{const h=hunters()[0];h.kst=0;h.headless=0;__at(h,x,z);h.life=100;h.limb=[1,1,1,1];h.brk=[0,0,0,0];h.prone=false;h.grabT=0;return h};
 window.__O=__open();
 /* the others stand aside, and nothing happens to them */
 window.__drv=__drive;window.__drive=(e,n,I)=>{for(let i=0;i<n;i++){hunters().forEach((h,k)=>{if(k){h.pos=[__O[0]+40+k*3,terrainH(__O[0]+40+k*3,__O[1]),__O[1]];h.vel=[0,0,0];h.life=100}});if(monsters()[1])monsters()[1].pos=[__O[0]-60,terrainH(__O[0]-60,__O[1]),__O[1]];__drv(e,1,()=>I(i,e))}};0`);
ok(J('__O') != null, 'there is an open place to fly over');
if (P('fly')) {
  const r = J(`(()=>{const m=__s,[x,z]=__O,L=[];__at(m,x,z);m.wing=null;const go=(n,I)=>{__drive(m,n,typeof I=='function'?I:()=>I);L.push({h:__h(m),v:hypot(m.vel[0],m.vel[2]),air:wingOf(m).air,x:m.pos[0]-x,z:m.pos[2]-z,vy:m.vel[1],st:m.state,y:m.yaw})};
   go(2,i=>({q:i==0?1:0}));go(60,{jumpHeld:1});go(60,{});go(60,{mz:1,fw:1,run:1});const p=[...m.pos];go(20,{});L.push({d:dist(p,m.pos)});go(90,{});go(15,{yaw:2.4});go(40,{mz:-1,fw:1,run:0,yaw:2.4});go(120,{crouch:1,yaw:2.4});go(5,{});return L})()`);
  ok(r[0].air == 1 && r[1].h > 8 && r[1].vy > 5, 'its button takes it off, Jump takes it up', r.slice(0, 2)); ok(Math.abs(r[2].h - r[1].h) < 1 && r[2].v < .05 && Math.abs(r[2].vy) < .05, 'let go it hangs still', r[2]);
  ok(r[3].v > 10.4 && r[3].v < 22.3 && r[3].z > 15, 'without a player it flies at 10.7 and more, the higher the faster', r[3]); ok(r[5].d < 1.1, 'let go at full speed it stops within a metre or so', r[5].d);
  ok(Math.abs(r[7].y - 2.4) < .1, 'it turns on the spot'); ok(Math.abs(r[8].v - 5.5) < .3, 'without running 5.5'); ok(r[9].air == 0 && r[9].h < .05 && r[9].st == 'ok', 'Crouch brings it down, and it lands', r[9]);
  const q = J(`(()=>{const m=__s,[x,z]=__O;__air(m,x,z,20);let t=0;__drive(m,1,()=>({q:1}));while(wingOf(m).air&&t++<400)__drive(m,1,()=>({}));const land={t:t/30,h:__h(m),st:m.state,life:m.life/m.maxLife};__air(m,x,z,30);__drive(m,900,i=>({jumpHeld:1}));const top=__h(m);__drive(m,900,i=>({}));return{land,top,stay:[__h(m),wingOf(m).air]}})()`);
  ok(q.land.t < 5 && q.land.h < .05 && q.land.st == 'ok' && q.land.life == 1, 'its button in the air lands it, unhurt', q.land); ok(q.top > 100 && q.top < 640 && q.stay[1] == 1 && Math.abs(q.stay[0] - q.top) < 1, 'high up toward the dome, and it stays up as long as it likes', q);
}
if (P('fly')) {
  const r = J(`(()=>{const m=__s,[x,z]=__O,R=[];__at(m,x,z);m.wing=null;__drive(m,3,()=>({}));m.anim={n:'swipe',t:0,len:.6,tg:null};__drive(m,3,()=>({}));R.push(m.anim&&m.anim.n);__drive(m,1,()=>({q:1}));R.push(wingOf(m).air);__drive(m,28,()=>({}));R.push(wingOf(m).air);__drive(m,30,()=>({}));R.push(wingOf(m).air,wingOf(m).ld);return R})()`);
  ok(r[0] && !r[1] && r[2] && r[3] && !r[4], 'its button pressed in the middle of a blow takes it off right after, once', r);
}
/* knocked out of the sky it fights for the air by itself, and tumbles all the way (owner message 480) */
if (P('catch')) {
  const r = J(`(()=>{const m=__s,[x,z]=__O,run=(h,own,ai)=>{let n=0,T=0,low=99;for(let k=0;k<14;k++){__air(m,x,z,h);shrikeSet(m,{air:0,hit:1});const w=wingOf(m);w.t=0;w.own=own;w.try=0;w.tryT=0;m.vel=[0,-1,0];m.ground=false;let i=0;while(w.hit&&i++<300)__drive(m,1,()=>({}));if(w.air){n++;T+=i/30}}return[n,+(T/max(1,n)).toFixed(1)]};
    const o={high:run(70,1),shot:run(75,0),low:run(7,1)};
    __air(m,x,z,90);shrikeSet(m,{air:0,hit:1});const w=wingOf(m);w.own=0;w.try=0;m.vel=[0,-1,0];m.ground=false;const A=[];for(let i=0;i<36&&w.hit;i++){__drive(m,1,()=>({}));m.rig.update(m,1/30,surf);const P=m.rig.P,u=norm(sub(P.shL,P.hiL)),s=norm(sub(P.shL,P.shR)),q=norm(sub(P.wrL,P.shL));A.push([u,s,q])}
    const d=k=>{let t=0,still=0;for(let i=8;i<A.length;i++){const a=acos(clamp(dot(A[i][k],A[i-1][k]),-1,1));t+=a;if(a<.01)still++}return[+t.toFixed(1),still]};o.turn=[d(0),d(1),d(2),A.length];return o})()`);
  ok(r.high[0] == 14 && r.high[1] < 2.2 && r.shot[0] == 14 && r.shot[1] < 3.2, 'from high up it always catches itself, with no key pressed; shot down it takes longer', r); ok(r.low[0] < 9, 'low over the ground it seldom does', r.low);
  ok(r.turn[0][0] > 2.5 && r.turn[1][0] > 2 && r.turn[2][0] > 2 && r.turn[0][1] < 2, 'and all the way down it turns over and twists, never one stiff pose', r.turn); console.log('   ', JSON.stringify(r));
}
/* as its player flies it (owner message 399): where they look, no up or down to press; the ability beats its wings */
if (P('fly')) {
  const r = J(`(()=>{const m=__s,[x,z]=__O,R={},go=(n,I)=>{let j=0;__drive(m,n,i=>{const o=typeof I=='function'?I(i):I,v=m.vel;if(R.v0)R.jolt=max(R.jolt||0,hypot(m.vel[0]-R.v0[0],m.vel[1]-R.v0[1],m.vel[2]-R.v0[2]));R.v0=[...v];return{ad:[0,0,1],...o}})},put=h=>{__air(m,x,z,h);R.v0=null};
   put(15);R.y0=m.pos[1];go(60,{fd:[0,0,1],run:1});R.level=[m.pos[1]-R.y0,m.vel[2]];const p=[...m.pos];go(60,{fd:[0,0,0]});R.stop=[dist(p,m.pos),len(m.vel)];
   put(12);go(45,{fd:[0,.5,.866],run:1});R.up=[__h(m),m.vel[1]];put(12);go(45,{fd:[0,.5,.866],run:1,fl:1});R.beat=[__h(m),m.vel[1],wingOf(m).fl,packEnt(m).wg];
   put(12);go(30,{fd:[0,0,0],fl:1,ad:[0,.7,.71]});R.lift=[__h(m),m.vel[2]];put(30);R.jolt=0;go(40,{fd:[0,-.7,.71],run:1});R.dn=[__h(m),-m.vel[1],wingOf(m).hard];R.j=R.jolt;
   put(8);let t=0;while(wingOf(m).air&&t++<200)go(1,{fd:[0,-.6,.8]});R.land=[t/30,m.state,m.life/m.maxLife,wingOf(m).stun];
   put(4);go(90,{fd:[0,-.2,.98]});R.low=[__h(m),wingOf(m).air];
   __at(m,x,z);m.wing=null;go(1,{q:1,fd:0});go(30,{fd:[0,0,0]});R.off=[wingOf(m).air,__h(m)];
   put(20);const at=[x+3,terrainH(x+3,z+25),z+25];go(1,{fd:[0,0,0],atk:1,at});const dv=wingOf(m).dive;t=0;while(wingOf(m).air&&t++<90)go(1,{fd:[0,0,0]});R.dive=[dv,dist2(at,m.pos),t/30,wingOf(m).stun];
   put(30);go(1,{fd:[0,0,0],atk:1,at:[x,terrainH(x,z+8),z+8]});go(12,{fd:[0,0,0]});go(1,{fd:[0,0,0],q:1});go(40,{fd:[0,.3,.95],fl:1});R.out=[wingOf(m).air,wingOf(m).dive,__h(m),m.vel[1]];
   let b=0;put(15);const n=wingOf(m).n;go(300,{fd:[0,0,0]});R.hover=(wingOf(m).n-n)/10;put(10);const n2=wingOf(m).n;go(150,{fd:[0,.3,.95],fl:1});R.work=(wingOf(m).n-n2)/5;return R})()`);
  ok(Math.abs(r.level[0]) < 1 && Math.abs(r.level[1] - 22) < .8, 'its player looks level: it flies level, at full speed', r.level); ok(r.stop[0] > 1.5 && r.stop[0] < 10 && r.stop[1] < .3, 'let go, it swings out softly and hangs there', r.stop);
  ok(r.up[0] > 15 && r.up[1] > 2.5 && r.up[1] < 5.6, 'looking up it climbs', r.up); ok(r.beat[0] > r.up[0] + 2 && r.beat[1] > r.up[1] + 1 && r.beat[2] && r.beat[3] === 129, 'and beating its wings it climbs faster', r.beat); ok(r.lift[0] > 13.5 && r.lift[1] > 1, 'a beat alone takes it up, where it looks', r.lift);
  ok(r.dn[0] < 22 && r.dn[1] > 6 && r.dn[2] < .2 && r.j < 3.2, 'looking down it glides down, without a jolt', [r.dn, r.j]); ok(r.land[0] < 3 && r.land[1] == 'ok' && r.land[2] == 1 && !r.land[3], 'flown into the ground it lands', r.land); ok(r.low[0] > .5 && r.low[1], 'looking a little down it only skims over it', r.low);
  ok(r.off[0] && r.off[1] > 1 && r.off[1] < 7, 'its button takes it off', r.off); ok(r.dive[0] && r.dive[1] < 2.5 && r.dive[2] < 2 && !r.dive[3], 'attack dives to the very dot, and it stands there', r.dive); ok(r.out[0] && !r.out[1] && r.out[2] > 5, 'its wings bring it out of a dive', r.out);
  ok(r.hover > .6 && r.hover < 1.05 && r.work > .8 && r.work < 1.3, 'its wings beat slowly, about once a second', [r.hover, r.work]);
}
if (P('crash')) {
  /* owner message 400: into a tree at full speed it loses its wings and falls; slowly it only slides round; on its feet nothing hurts */
  const r = J(`(()=>{const m=__s;let T=null;for(let i=-9;i<9&&!T;i++)for(let j=-9;j<9&&!T;j++)treesNear(i*31,j*31,t=>{if(!T&&crowned(t)&&t.H>15&&!structAt(t.x,t.z)&&Math.abs(rimDist(t.x,t.z))>60)T=t});
   const run=(o,d=7)=>{__air(m,T.x,T.z-d,T.H*.75);m.pos[1]=T.y+T.H*.75;m.vel=[0,0,o.run?22:5.5];const l=m.life;let j=0,hit=0,low=1e9;while(j++<150){__drive(m,1,()=>({fd:[0,0,1],...o}));if(wingOf(m).hit)hit=1;if(!wingOf(m).air&&m.state=='down')break}return{hit,st:m.state,air:wingOf(m).air,h:__h(m),lost:(l-m.life)/m.maxLife,t:j/30,alive:alive(m)}};
   const fast=run({run:1}),up=(__drive(m,120,()=>({})),m.state),slow=run({run:0});
   __air(m,T.x,T.z,T.H+14);m.pos[1]=T.y+T.H+14;const at=[T.x,T.y,T.z+2];__drive(m,1,()=>({fd:[0,0,0],atk:1,at}));let j=0,hit=0;while(j++<150&&m.state!='down'){__drive(m,1,()=>({fd:[0,0,0]}));if(wingOf(m).hit)hit=1}const dive={hit,st:m.state};__drive(m,120,()=>({}));
   const [x,z]=__O;__air(m,x,z,25);const l=m.life;__drive(m,1,()=>({fd:[0,0,0],atk:1,at:[x+2,terrainH(x+2,z+2),z+2]}));__drive(m,60,()=>({fd:[0,0,0]}));return{fast,up,slow,dive,feet:[l-m.life,m.state,wingOf(m).air,wingOf(m).stun]}})()`);
  ok(r.fast.hit && r.fast.st == 'down' && r.fast.lost > .02 && r.fast.lost < .5 && r.fast.alive && r.fast.h < .6, 'into a tree at full speed it crashes, falls and is hurt', r.fast); ok(r.up == 'ok', 'and gets up again', r.up); ok(!r.slow.hit && r.slow.air && !r.slow.lost, 'slowly it only slides round it', r.slow);
  const q = J(`(()=>{const m=__s,[x,z]=__O,R=[];for(const [run,y] of [[1,-.9],[1,-.4],[1,-.2],[0,-.9],[1,0]]){__air(m,x,z-(run&&y>-.5?8:2),run&&y>-.3?4:y>-.5?6:14);const l=m.life,f=[0,y,Math.sqrt(1-y*y)];let j=0,hit=0,V;while(j++<150){V=[...m.vel,__h(m)];__drive(m,1,()=>({fd:f,run}));if(wingOf(m).hit)hit=1;if(hit||!wingOf(m).air||y==0&&j>60)break}if(hit)__drive(m,25,()=>({}));R.push([hit,m.state,round((l-m.life)/m.maxLife*1000)/10,wingOf(m).air,j,V.map(v=>round(v*10)/10)]);setState(m,'ok')}return R})()`);
  ok(q[0][0] && q[1][0] && q[0][1] == 'down' && q[0][2] > q[1][2] && q[1][2] > 3, 'at full speed into the ground it is hurt and dazed, the more the steeper', q); ok(q[2][0], 'at a flat angle as well', q[2]); ok(!q[3][0] && !q[3][2] && !q[3][3] && q[3][1] == 'ok', 'slowly it comes down softly', q[3]); ok(!q[4][0] && q[4][3], 'level at full speed it keeps over the ground', q[4]);
  ok(r.dive.hit && r.dive.st == 'down', 'a dive into a tree ends the same way', r.dive); ok(!r.feet[0] && r.feet[1] == 'ok' && !r.feet[2] && !r.feet[3], 'a dive that comes down on its feet costs nothing', r.feet);
}
if (P('cover')) {
  /* over the wood, everywhere: never inside a trunk or a crown, never through the ground, never stuck */
  const r = J(`(()=>{const m=__s;let bad=0,in_=0,stuck=0,n=0,a=1;const o=[];for(let k=0;k<14;k++){const x=(k*97)%600-300,z=(k*173)%600-300;__air(m,x,z,24);let y=k;for(let i=0;i<7;i++){const p=[...m.pos];y+=1.3;__drive(m,30,j=>({mx:Math.sin(y),mz:Math.cos(y),yaw:y,run:1,crouch:i%3==1,jumpHeld:i%3==2}));if(!wingOf(m).air)__drive(m,20,j=>({q:j==0,jumpHeld:1}));n++;if(m.pos[1]<terrainH(m.pos[0],m.pos[2])-.1)bad++;const c=[m.pos[0],m.pos[1]+1.3,m.pos[2]];if(wingOf(m).air&&crownPush([...c],.2))in_++;if(dist(p,m.pos)<.6){stuck++;if(stuck>3)a=0}if(flyRoofed(m.pos)&&wingOf(m).air)bad++;if(!m.pos.every(isFinite))bad+=100}}return{bad,in_,stuck,n}})()`);
  ok(!r.bad && r.in_ < 2 && r.stuck < 8, 'through and over the woods it is stopped by crowns and trunks, and never held fast', r);
  const t = J(`(()=>{const m=__s;let T=null;for(let i=-9;i<9&&!T;i++)for(let j=-9;j<9&&!T;j++)treesNear(i*31,j*31,t=>{if(!T&&crowned(t)&&t.H>15&&!structAt(t.x,t.z)&&Math.abs(rimDist(t.x,t.z))>40)T=t});const h=__vic(T.x+T.r+.6,T.z);const cov=coverOver(h.pos),[x,z]=__O,open=coverOver([x,terrainH(x,z),z]);
   __air(m,h.pos[0],h.pos[2],T.H+12);__drive(m,2,i=>({pitch:-1.4}));const aim=!!diveAim(m);__drive(m,90,i=>({pitch:-1.5,atk:i==0,on:i==0?h.id:undefined}));const w={...wingOf(m)},life=h.life,y=m.pos[1]-T.y;
   __air(m,T.x+.3,T.z,T.H+3);__drive(m,80,()=>({crouch:1}));const p=wingOf(m).perch,py=(m.pos[1]-T.y)/T.H;__drive(m,60,()=>({}));const still=wingOf(m).perch;__drive(m,20,()=>({jumpHeld:1}));return{cov,open,aim,life,w,y,H:T.H,p,py,still,up:wingOf(m).air}})()`);
  ok(t.cov == 1 && t.open == 0 && !t.aim && t.life == 100, 'under a tree nobody can be fallen on', t); ok(t.p == 1 && t.still == 1 && t.py > .85 && t.up == 1, 'it sits on a tree top, and flies on', t);
  const b = J(`(()=>{const m=__s;let R=null;for(let i=-9;i<=9&&!R;i++)for(let j=-9;j<=9&&!R;j++){const r=reg(i,j);if(r&&r.S&&HOUSE[r.t])R=r}if(!R)return null;const h=__vic(R.x,R.z),B=HOUSE[R.t];h.pos[1]=R.h+.1;const c=coverOver(h.pos);__air(m,R.x,R.z,B.top+14);m.pos[1]=R.h+B.top+12;__drive(m,90,i=>({pitch:-1.5,atk:i==0,on:i==0?h.id:undefined}));const y=m.pos[1]-R.h;__drive(m,60,()=>({}));return{t:R.t,c,y,h:h.life,B:B.h}})()`);
  if (b) ok(b.c == 2 && b.h == 100 && b.y > b.B - .5, 'a roof stops it: whoever is under it is safe', b);
  const e = J(`(()=>{const m=__s,R=rimR(1,0);__air(m,R-20,0,14);__drive(m,240,()=>({mx:1,yaw:PI/2,run:1}));return{e:rimDist(m.pos[0],m.pos[2]),st:m.state,air:wingOf(m).air}})()`); ok(e.st == 'ok' && e.e < 0 && e.e > -14, 'the end of the world holds it (flown into at speed it falls: 452)', e);
}
if (P('edge')) {
  /* flying at the end of the world, falling on something out there, walking off it and opening its wings */
  const r = J(`(()=>{const m=__s,R=[];for(let k=0;k<12;k++){const a=k*TAU/12+.1,dx=sin(a),dz=cos(a),rr=rimR(dx*1e3,dz*1e3),st=()=>[rimJ(m.pos[0],m.pos[2],rimDist(m.pos[0],m.pos[2])),m.pos[1]-hFeat(m.pos[0],m.pos[2],1),alive(m)?1:0],put=(q,y,air)=>{const x=dx*q,z=dz*q;__at(m,x,z);m.pos[1]=hFeat(x,z,1)+y;m.wing=null;m.ground=!air;if(air)shrikeSet(m,{air:1})},b=[];
   put(rr-20,8,1);__drive(m,100,()=>({mx:dx,mz:dz,run:1}));b.push(st());put(rr-14,14,1);__drive(m,1,()=>({mx:dx,mz:dz,atk:1,yaw:a,pitch:-.5}));__drive(m,60,()=>({yaw:a}));b.push(st());
   put(rr-9,.1,0);let j=0;while(!(st()[0]>0&&st()[1]<-1)&&j++<200)__drive(m,1,()=>({mx:dx,mz:dz,run:1}));__drive(m,1,()=>({q:1}));__drive(m,110,()=>({}));b.push(st());if(b.some(s=>!s[2]||s[0]>0||s[1]<-.5))R.push([k,b])}return R})()`);
  ok(!r.length, 'at the end of the world it stays over the land, in a fall too, and off the edge its wings save it', r);
}
if (P('fall')) {
  const F = J(`(()=>{const m=__s,[x,z]=__O,R=[];for(const H of [4,8,16,25]){let n=0,d=0,k=0,t=0;for(let i=0;i<5;i++){const h=__vic(x+1,z);if(!h)break;__air(m,x-2,z,H);let j=0;__drive(m,1,()=>({atk:1,on:h.id}));while(wingOf(m).dive&&j++<200)__drive(m,1,()=>({}));t+=j/30;n++;if(!alive(h)){k++;d+=100;setState(h,'ok');h.life=100;h.kst=0}else d+=100-h.life}R.push({H,n,k,d:d/n,t:t/n,st:wingOf(m).stun})}return R})()`);
  ok(F[0].d > 20 && F[0].d < 60 && F[1].d > F[0].d && F[2].d > F[1].d + 15 && F[3].k >= 4 && !F[0].st, 'the higher the fall the worse, and from high up it is death', F);
  const s = J(`(()=>{const m=__s,[x,z]=__O,h=__vic(x+1,z),R={};__air(m,x-2,z,16);let j=0;h.hw=0;__drive(m,1,()=>({atk:1,on:h.id}));while(wingOf(m).dive&&j++<200){if(dist(m.pos,h.pos)<8){h.pos[0]+=5.5/30}__drive(m,1,()=>({}))}R.life=h.life;R.stun=wingOf(m).stun;const p=[...m.pos];__drive(m,30,()=>({mz:1,run:1,atk:1,q:1}));R.moved=dist(p,m.pos);R.h0=h.life;__drive(m,30,()=>({}));R.after=wingOf(m).stun;return R})()`);
  ok(s.life == 100 && s.stun == 1 && s.moved < .5 && s.h0 == 100 && !s.after, 'a jump aside at the last moment saves them, and it lies there helpless for a moment', s);
  const a = J(`(()=>{const m=__s,[x,z]=__O,h=__vic(x+3,z);__air(m,x-2,z,14);const d=norm(sub(add(h.pos,[0,.9,0]),add(m.pos,[0,1.3,0]))),I={yaw:Math.atan2(d[0],d[2]),pitch:Math.asin(d[1])};__drive(m,3,()=>I);const g=diveAim(m);return[g&&g.id,h.id,!!(__drive(m,1,()=>({...I,yaw:I.yaw+1.5})),diveAim(m))]})()`); ok(a[0] == a[1] && !a[2], 'it falls on whom it looks at', a);
}
if (P('taken')) {
  /* the page that runs the night goes while it falls: whoever takes over knows only what every page knows (53g wingOf) */
  const r = J(`(()=>{const m=__s,[x,z]=__O,R=[];for(const stop of [4,14]){const h=__vic(x+1,z);__air(m,x-2,z,22);__drive(m,1,()=>({atk:1,on:h.id}));__drive(m,stop,()=>({}));const p=JSON.parse(JSON.stringify(packEnt(m)));for(const k of ['dvF','dvY','dvP','dvD'])delete m[k];m.wing=null;unpack(p,0);let j=0;while(wingOf(m).dive&&j++<120)__drive(m,1,()=>({}));R.push([j,alive(h)?h.life:0,wingOf(m).stun]);setState(h,'ok')}
   __at(m,x,z);m.wing=null;shrikeSet(m,{stun:1});__drive(m,20,()=>({}));const a=wingOf(m).stun;__drive(m,40,()=>({}));return [R,a,wingOf(m).stun]})()`);
  ok(r[0].every(q => q[0] < 60 && q[1] === 0 && !q[2]) && r[1] && !r[2], 'a fall goes on, and hits as hard, when somebody else takes over the night', r);
  /* everybody pressed close, and what comes after: its feet do not trample whom it has just crushed */
  const c = J(`(()=>{const m=__s,[x,z]=__O,R=[];for(let i=0;i<4;i++){const h=__vic(x+1,z),o=hunters()[1],was=[...o.pos];o.kst=0;__at(o,x+1.7,z);o.life=100;__air(m,x-2,z,13);__drive(m,1,()=>({atk:1,on:h.id}));let j=0;while(wingOf(m).dive&&j++<120)__drive(m,1,()=>({}));const a=[h.life,o.life];__drive(m,20,()=>({mz:1}));R.push([...a,h.life,o.life].map(round));setState(h,'ok');setState(o,'ok');o.pos=was}return R})()`);
  ok(c.every(q => q[0] > 5 && q[0] < 60 && q[1] > 50 && q[2] > q[0] - 12 && q[3] > q[1] - 12), 'whom it falls on takes it all, somebody close by half, and nobody is trampled on top of it', c);
}
if (P('carry')) {
  const c = J(`(()=>{const m=__s,[x,z]=__O,h=__vic(x,z+4),R={};__air(m,x,z,3);let j=0;__drive(m,1,()=>({grab:1}));while(m.state!='hold'&&j++<40)__drive(m,1,()=>({}));R.t=j/30;R.st=m.state;R.air=wingOf(m).air;let top=0;__drive(m,75,()=>({jumpHeld:1}));R.h=__h(m);R.held=h.state;R.d=dist(h.pos,m.pos);__drive(m,1,()=>({atk:1}));R.rel=h.state;h.life=100;__drive(m,90,()=>({}));R.life=h.life;R.how=h.lastHow;R.al=alive(h);R.v=wingOf(m).air;if(!alive(h)){setState(h,'ok');h.life=100;h.kst=0}return R})()`);
  ok(c.st == 'hold' && c.air == 1 && c.t < .8, 'it snatches somebody up on the wing', c); ok(c.h > 5 && c.h < 9 && c.held == 'held' && c.d < 3, 'and lifts them a short way', c); ok(c.rel == 'down' && c.life < 60 && c.how == 'dropped', 'let go, they fall, and that is its doing', c);
  const k = J(`(()=>{const m=__s,[x,z]=__O,h=__vic(x,z+3);__air(m,x,z,2.5);let j=0;__drive(m,1,()=>({grab:1}));while(m.state!='hold'&&j++<40)__drive(m,1,()=>({}));__drive(m,250,i=>({jumpHeld:i<30}));const r=[m.state,h.state];if(!alive(h)){setState(h,'ok');h.life=100}__air(m,x,z,2.5);__at(h,x,z+3);h.grabT=0;j=0;__drive(m,1,()=>({grab:1}));while(m.state!='hold'&&j++<40)__drive(m,1,()=>({}));h.esc=1.2;__drive(m,2,()=>({}));r.push(m.state,h.state);return r})()`);
  ok(k[0] == 'ok' && k[1] != 'held', 'it cannot hold them for ever', k); ok(k[2] == 'ok' && k[3] != 'held', 'they fight free as from any grab', k);
}
if (P('shot')) {
  /* (now and then it catches itself on the way down, owner message 480: then once more) */
  let r; for (let k = 0; k < 6 && !(r && r.st == 'down'); k++) r = J(`(()=>{const m=__s,[x,z]=__O,h=__vic(x+9,z),R={};m.life=m.maxLife||maxLife(m);__air(m,x,z,20);__drive(m,2,()=>({}));hurtMon(m,18,h,'revolver');R.small=wingOf(m).air;hurtMon(m,120,h,'revolver');R.air=wingOf(m).air;R.hit=wingOf(m).hit;const l=m.life;let j=0;while(m.state!='down'&&j++<120)__drive(m,1,()=>({q:1}));R.t=j/30;R.st=m.state;R.h=__h(m);R.lost=l-m.life;R.w={...wingOf(m)};__drive(m,90,()=>({}));R.up=m.state;__drive(m,1,()=>({q:1}));R.again=wingOf(m).air;return R})()`);
  ok(r.small == 1 && r.air == 0 && r.hit == 1 && r.st == 'down' && r.h < .3 && r.t < 2.5 && r.lost < 60, 'a hard shot takes it out of the air; a light one does not', r); ok(r.up == 'ok' && r.again == 1, 'it gets up, and can fly again', r);
}
if (P('off')) {
  const r = J(`(()=>{const m=__s,[x,z]=__O,R={},o=G.setup.opt,was=o.mnv;o.mnv=false;R.on=monSightOn();__at(m,x,z);m.wing=null;__drive(m,10,i=>({q:i==0}));R.air=wingOf(m).air;const h=__vic(x,z);__at(m,x,z,9);m.pos[0]+=.3;m.ground=false;let j=0;while(!m.ground&&j++<90)__drive(m,1,()=>({}));R.life=h.life;R.st=m.state;o.mnv=was;return R})()`);
  ok(!r.air && r.life < 70 && r.st == 'ok', 'without its power it stays on foot, and still comes down on people', r);
}
/* its own difficulty (39bb): in the air as on foot */
if (P('each')) {
  const r = J(`(()=>{const m=__s,[x,z]=__O,mx=m.mx,R={L:[],hit:[],fall:[],foot:[],air:[],up:[]};for(const l of [0,1,3]){m.mx=mxClean({l});R.L.push(mkMonster({mtype:3,mx:mxClean({l})}).maxLife);
    let h=__vic(x,z+2);monHitH(m,h,20,[0,0,1],.3,'claw',[...h.pos]);R.hit.push(100-h.life);/* (the middle one of seven: now and then a bone breaks as well, and that costs more) */const Q=[];for(let n=0;n<7;n++){h=__vic(x,z);h.life=1e4;__air(m,x,z,9);m.pos[0]+=.3;__drive(m,1,()=>({atk:1,on:h.id}));let j=0;while(wingOf(m).dive&&j++<120)__drive(m,1,()=>({}));Q.push((1e4-h.life)/lerp(...MTYPES[3].fly.hurt,clamp((9-3)/17)))}R.fall.push(Q.sort((a,b)=>a-b)[3]);h.pos[0]+=60;
    __at(m,x,z);m.wing=null;let v=0;for(let i=0;i<50;i++){__drive(m,1,()=>({mz:1,run:1}));v=max(v,hypot(m.vel[0],m.vel[2]))}R.foot.push(v);__air(m,x,z,20);v=0;let u=0;for(let i=0;i<40;i++){__drive(m,1,()=>({mz:1,run:1}));v=max(v,hypot(m.vel[0],m.vel[2]))}for(let i=0;i<20;i++){__drive(m,1,()=>({jumpHeld:1}));u=max(u,m.vel[1])}R.air.push(v);R.up.push(u);setState(h,'ok');h.life=100}m.mx=mx;return R})()`);
  const q = (a, i) => a[i] / a[1], near = (v, w, e = .06) => Math.abs(v - w) < e; ok(r.L[0] < r.L[1] && r.L[2] / r.L[1] > 3.4, 'its own difficulty: life', r.L); const same = (a, e) => near(q(a, 0), 1, e) && near(q(a, 2), 1, e);
  ok(same(r.hit, .03) && same(r.fall, .2) && same(r.foot, .03) && same(r.air, .03) && same(r.up, .03), 'and nothing else: blows, falls and speed are the same whatever is set (438)', r);
  const o = J(`(()=>{const m=__s,[x,z]=__O,mx=m.mx,me=G.me,R={said:[]},s0=say;say=t=>{R.said.push(t)};m.mx={p:0};__at(m,x,z);m.wing=null;__drive(m,20,i=>({q:i<3?1:0,jumpHeld:i>10?1:0}));R.air=wingOf(m).air;R.other=monSightOn(monsters()[1]);const ai=mkMonAI(0,m);R.ai=shrikeAI(m,ai,{...IDLE},.05);G.me=m;R.how=howGoal(1);R.row=HOWM.map(([a,t])=>powerKey(a)?typeof t=='function'?t():t:'').join(' ');R.btn=typeof tBtns=='function'?tBtns(1).includes('sight'):0;R.aria=callOf(m).n;R.see=shrikeSay(m);G.me=me;const met=[...MW.met];G.setup.sec=1;MW.met.clear();R.un=howGoal(0);MW.met.add(m.id);R.met=howGoal(0);m.mx=mx;R.fly=howGoal(0);G.setup.sec=0;MW.met=new Set(met);say=s0;return R})()`);
  ok(!o.air && o.other && o.ai === false, 'its own ability off: it stays on the ground, played by the AI too; the other one still flies', o); ok(!/fly|wing|air|sky|above/i.test(o.how + o.row + o.see) && !o.btn && /jump down on people/.test(o.how), 'and nothing on its own screen says that it could', o);
  ok(!/Shrike|wings|flies|jumps down/.test(o.un) && /The Shrike jumps down on people/.test(o.met) && /The Shrike flies/.test(o.fly), 'a secret night: How to play names it once it is met, and then as it is tonight', o);
}
/* its body is made whether or not any other monster's is: alone, after the Skinwalker's, and the Skinwalker's after it (an invisible Shrike, once) */
if (P('made')) {
  const r = JSON.parse(await g.ev(`(async()=>{const o=[],n0=OOPS.size,see=()=>o.push([MS.shr|0,MS.skin|0,['body','head','hair','clawsC','mouthC'].every(k=>SHN[k])]);await shrikeBuild();see();await skinMake();see();await shrMake();see();return JSON.stringify({o,e:[...OOPS.values()].slice(n0).map(x=>x.k+' '+x.msg)})})()`));
  ok(r.o[0].join() == '2,0,true' && r.o[1].join() == '2,2,true' && r.o[2].join() == '2,2,true' && !r.e.length, 'its body is made, with no other monster about and after another', r);
}
/* a secret night: until somebody has met it no word on their screen, and nothing anybody says, gives it away */
if (P('secret')) {
  const r = J(`(()=>{const said=[],me=G.me,keep=[say,toast,atAnswer],hear=S.hear;S.hear=1;say=t=>{said.push(['say',t])};toast=t=>{said.push(['toast',t])};atAnswer=(h,k,l)=>{if(l)said.push(['answer',l])};G.setup.sec=1;MW.met.clear();me.lastMon=null;
    const [x,z]=__O,H=hunters();setState(me,'ok');me.life=100;H.forEach((h,i)=>{h.own=h===me?Net.id:null;if(h!==me){setState(h,'ok');h.life=100;h.kst=0;h.ai=mkHumAI(h.id);__at(h,x+i*2,z+3)}});me.ai=null;__at(me,x+30,z+30);monsters().forEach((m,i)=>{__at(m,x+20*i,z-24);m.wing=null;m.ai=mkMonAI(i,m);m.own=null});G.rin={};let t=0,dead=0;
    for(;t<1500;t++){T0+=1/20;me.life=100;if(me.state=='ok')G.rin[me.id]={...IDLE,yaw:me.look};logic(1/20);const L=ASKUI.msg&&ASKUI.msg.line;if(L&&said[said.length-1]?.[1]!=L)said.push(['line',L]);mwMeet();if(MW.met.size||!alive(me))break;if(t%100==0){said.push(['how',howGoal(0)],['who',mwText(mwNight())]);if(t%500==0){howDraw();said.push(['page',$('hwK')?.textContent||''])}}}
    dead=H.filter(h=>!alive(h)).length;[say,toast,atAnswer]=keep;S.hear=hear;G.setup.sec=0;return {t:r2(t/20),dead,met:MW.met.size,al:alive(me),said:[...new Set(said.map(x=>x.join(': ')))]}})()`);
  const bad = r.said.filter(x => /Shrike|\bwings?\b|\bfl(y|ies|ying)\b|\bsky\b|from above|talon|beak/i.test(x)); ok(r.t > 5 && r.said.length > 1 && !bad.length, `a secret night, ${r.t} s with two of them about${r.dead ? ', ' + r.dead + ' dead' : ''}: not a word of it (${r.said.length} different things said)`, bad); if (process.argv.includes('say=1')) console.log(r.said.join('\n'));
}
ok(!g.errs || !g.errs.length, 'no errors', (g.errs || []).slice(0, 3));
console.log(fails ? fails + ' failed' : 'shrike ok'); process.exit(fails || process.exitCode ? 1 : 0);
