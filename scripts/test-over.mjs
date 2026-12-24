// Over a fence (88l-over; owner message 222): walking up to one and Jump climbs it, at a sprint Jump leaps it and may end face down;
// nobody ends inside it or in the ground; struck or with the fence gone underneath, one falls. node scripts/test-over.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const S = nodeSim({seed: 'A1', land: 4, ai: 0, monsters: 1, hunters: 1}), J = S.json;
S.ev(`{Mesh.prototype.build=()=>({n:1,va:0});RISK.k=0;globalThis.__h=G.ents.find(e=>!e.mon);globalThis.__m=G.ents.find(e=>e.mon);__h.ai=null;__m.ai=null;
 globalThis.__F=PROPS.filter(P=>P.k=='fence'&&!P.off&&!structAt(P.x,P.z)).filter((P,i)=>i%7==0);
 globalThis.__put=(P,sd,d,u=.4)=>{const e=__h,[x,z]=pW(P,u,sd*d);Object.assign(e,{pos:[x,surf(x,z,P.y+1),z],vel:[0,0,0],wv:[0,0],state:'ok',st:0,life:100,en:enMax(e),tired:false,ov:null,anim:null,act:null,use:null,dis:0,getup:0,stum:0,bal:0,fl:0,ground:true,crouch:false,prone:false,jp:0,land:0,tool:null,down:0});e.limb.fill(100);e.brk=[0,0,0,0];e.wound&&e.wound.fill(0);globalThis.__a=atan2(-sd*P.s,-sd*P.c);e.yaw=e.look=__a;__m.pos=[x+300,0,z];G.winner=null;G.phase='play';if(G.t>200)G.t=20};
 globalThis.__run=(P,sd,n,I)=>{const e=__h,o=[];for(let i=0;i<n;i++){G.winner=null;__m.pos[0]=e.pos[0]+300;simStep(1/30,{[e.id]:{...IDLE,yaw:__a,pitch:0,mx:sin(__a),mz:cos(__a),...I(e,i,P)}});if(e.ov)o.push(e.ov.k)}const[u,w]=pL(P,e.pos[0],e.pos[2]);return{w:r2(-w*sd),dy:r2(e.pos[1]-surf(e.pos[0],e.pos[2],e.pos[1]+.3)),st:e.state,life:r2(e.life),k:o[0]??null,n:o.length,own:e.ov?1:0}};0}`);
const n = S.ev('__F.length'); let up = [], tries = 0;
for (let i = 0; i < n; i++) for (const sd of [1, -1]) { const can = J(`(()=>{const P=__F[${i}];__put(P,${sd},.6);return overFor(__h,sin(__a),cos(__a))?1:0})()`); if (!can) continue; tries++; up.push(J(`(()=>{const P=__F[${i}];__put(P,${sd},1.6);let j=0;return __run(P,${sd},75,(e,i)=>({jump:i==27?1:0,...(e.ov||j?(j=1,{mx:0,mz:0}):{})}))})()`)) }
const over = up.filter(r => r.w > .3 && r.st == 'ok' && r.life > 99 && abs(r.dy) < .1 && !r.own); function abs(x) { return Math.abs(x) }
ok(tries > n, `a fence can be climbed at ${tries} of ${2 * n} places`); ok(over.length / tries > .95, `walking up and Jump: over it ${over.length} of ${tries}, unhurt, ${(up.reduce((a, r) => a + r.n, 0) / up.length / 30).toFixed(1)} s ${JSON.stringify(up.filter(r => !over.includes(r)).slice(0, 4))}`);
const sp = []; for (let i = 0; i < 60; i++) sp.push(J(`(()=>{const P=__F[${i % n}];__put(P,1,6);let d=0;return __run(P,1,70,(e,i,P)=>{const w=pL(P,e.pos[0],e.pos[2])[1];const j=!d&&w<1.7?(d=1):0;return{run:1,jump:j}})})()`));
const L = sp.filter(r => r.k), clip = L.filter(r => r.k == 2), cl = L.filter(r => r.k == 1);
ok(L.length > 40, `sprinting and Jump is a leap (${L.length} of ${sp.length})`); ok(clip.length / L.length > .15 && clip.length / L.length < .85, `some are cleared (${cl.length}), some end face down (${clip.length})`);
ok(clip.every(r => r.life < 97 && r.w > .1), 'who clips it is hurt, on the far side'); ok(cl.every(r => r.life > 99 && r.w > 1), 'who clears it runs on ' + JSON.stringify(cl.filter(r => !(r.life > 99 && r.w > 1)).slice(0, 3)));
const no = J(`(()=>{const P=__F[0];__put(P,1,6);return __run(P,1,70,()=>({run:1}))})()`); ok(no.w < 0, 'sprinting without a jump does not get over');
const hit = J(`(()=>{const P=__F[1];__put(P,1,.5);const o=__run(P,1,45,(e,i)=>{if(i==22)smashDo(P,1,0,3);return{mx:0,mz:0,jump:i==1?1:0}});return o})()`); ok(hit.st != 'ok' && hit.own == 0 && abs(hit.dy) < .3, 'the fence knocked away underneath: a fall ' + JSON.stringify(hit));
const leg = J(`(()=>{const P=__F[2];__put(P,1,.5);__h.brk=[0,0,1,0];return overFor(__h,sin(__a),cos(__a))?1:0})()`); ok(!leg, 'not with a broken leg');
const use = J(`(()=>{const P=__F[3];__put(P,1,.5);const x=interact(__h);return[x&&x.a,x&&x.s]})()`); ok(use[0] == 'over', 'the prompt: ' + use[1]);
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
