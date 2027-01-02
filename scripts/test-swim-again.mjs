// Whoever has been in the water can always swim again (owner message 497): climbed out onto a bank, knocked down halfway out, dived in from the
// sky, hurt and got up under water; and nobody walks along the bottom with the head under. Logic only. Usage: node scripts/test-swim-again.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'm', seed: 5, day: false, pre: "SET.mon=1;SET.mk='f';SET.wake=0;SET.opt={...SET.opt,wx:1}"}), J = s => JSON.parse(g.ev(`JSON.stringify(${s})`));
g.ev(`{let C=null;for(let i=0;i<6000&&!C;i++){const a=i*2.399,r=60+i*.15,x=r*Math.cos(a),z=r*Math.sin(a);if(structAt(x,z)||waterAt(x,z)!=null||Math.abs(terrainH(x+15,z)-terrainH(x-15,z))>1.5||Math.abs(terrainH(x,z+15)-terrainH(x,z-15))>1.5)continue;let n=0;for(let b=0;b<12;b++)for(const q of [.3,.6,1])treesNear(x+Math.cos(b)*20*q,z+Math.sin(b)*20*q,()=>n++);if(!n)C=[x,z]}
 /* a flat piece of ground with a pond 12 m wide, its bed D under a bank .5 m above the water */
 const y0=terrainH(...C)+2;window.__C=C;window.__D=3;const inP=(x,z)=>Math.hypot(x-C[0],z-C[1])<6,T=terrainH,near=(x,z)=>Math.hypot(x-C[0],z-C[1])<45;
 terrainH=(x,z)=>!near(x,z)?T(x,z):inP(x,z)?y0-.5-__D:y0;WB.fake=(x,z)=>inP(x,z)?{L:y0-.5,vx:0,vz:0,spd:0,turb:0,d:__D}:null;const wa=waterAt;waterAt=(x,z)=>inP(x,z)?y0-.5:near(x,z)?null:wa(x,z);surf=Object.assign((x,z,y)=>terrainH(x,z),{});collide=Object.assign(p=>{collide.n=null;return p},{});
 window.__L=y0-.5;window.__bank=y0;const H=hunters()[0],M=monsters()[0];for(const e of G.ents){e.ai=null;if(e!==H&&e!==M)e.pos=[0,T(0,0),0]}window.__e=(k)=>{const e=k<0?H:M;if(k>=0){e.mtype=k;e.life=e.maxLife}else{e.life=100;e.en=100}if(e.rk!==k){e.rig=rigFor(e);e.rk=k}e.rig.first=1;e.rig.rag=null;Object.assign(e,{state:'ok',st:0,lie:null,go:null,gp:0,anim:null,wsw:0,wclb:null,wing:null,wtum:0,brth:null,under:0,drown:0,vel:[0,0,0],wv:[0,0],fallY:null,tb:0,tbY:null,ground:true,tree:null,bal:0,stag:0,dz:0,getup:0,pos:[C[0],y0-.5-__D,C[1]]});const o=e===H?M:H;o.pos=[C[0]+300,T(C[0]+300,C[1]),C[1]];return e};
 window.__st=(e,I={})=>{T0+=1/60;G.t+=1/60;G.rin={};const i={...IDLE,yaw:0,...I};(e.mon?monsterStep:hunterStep)(e,i,1/60);e.rig.update(e,1/60,surf);e.life=max(e.life,40);if(!e.mon)e.en=100}}0`);
const WHO = {'-1': 'a person', 0: 'the Beast', 1: 'the Pale One', 2: 'the Skinwalker', 3: 'the Shrike'};
for (const k of [-1, 0, 1, 2, 3]) {
  const r = J(`(()=>{__D=3;const e=__e(${k}),o={};for(let i=0;i<90;i++)__st(e);o.swims=e.wsw;let c=0;for(let i=0;i<900&&!(e.ground&&!e.wsw&&e.pos[1]>__bank-.1);i++){__st(e,{mx:1,fw:1});if(e.wclb)c=1}o.out=e.pos[1]>__bank-.1&&e.ground;o.climbed=c;o.clb=!!e.wclb;for(let i=0;i<30;i++)__st(e,{mx:1,fw:1});
    e.pos=[__C[0],__L-__D,__C[1]];e.ground=true;e.vel=[0,0,0];for(let i=0;i<60;i++)__st(e);o.again=e.wsw;o.at=Math.hypot(e.pos[0]-__C[0],e.pos[2]-__C[1]);return o})()`);
  ok(r.swims && r.out && !r.clb && r.again && r.at < 3, WHO[k] + ' swims, climbs out onto the bank, and swims again', r);
  const d = J(`(()=>{__D=3;const e=__e(${k});for(let i=0;i<90;i++)__st(e);for(let i=0;i<900&&!(e.wclb&&e.wclb.t>.2);i++)__st(e,{mx:1,fw:1});const c=!!e.wclb;setState(e,'down');e.downT=1;e.fallK=[-1,0,0];for(let i=0;i<10;i++)__st(e);e.pos=[__C[0],__L-2.4,__C[1]];for(let i=0;i<420;i++)__st(e);return {c,w:e.wsw,s:e.state,y:e.pos[1]-__L,at:Math.hypot(e.pos[0]-__C[0],e.pos[2]-__C[1])}})()`);
  ok(d.w && !d.y || d.w && d.y < 0 && d.at < 6, WHO[k] + ' knocked down halfway out comes up swimming', d);
}
for (const k of [0, 1, 2, 3]) {   // wading in, and getting up from a fall on the bottom, at every depth: the face is never long under
  const L = J(`[1.2,1.4,1.6,1.7,1.8,1.9,2,2.1,2.2,2.5].map(D=>{__D=D;const go=dn=>{const e=__e(${k});if(dn){setState(e,'down');e.downT=1.7;e.fallK=[1,0,0]}let n=0,u=0;for(let i=0;i<480;i++){__st(e,i>150?{mx:Math.sin(i*.05),mz:Math.cos(i*.05),fw:1}:{});if(i>300&&e.state=='ok'){n++;const P=e.rig.w;if(P.hea[1]<__L-.12&&!e.wsw)u++}}return n?+(u/n).toFixed(2):1};return [D,go(0),go(1)]})`);
  ok(L.every(q => q[1] < .12 && q[2] < .12), WHO[k] + ' never goes along the bottom with its head under, waded in or up from a fall', L);
}
{ const L = J(`[1.2,1.8,2.2,3,5].map(D=>{__D=D;return ['dive','hit','fast'].map(w=>{const e=__e(3);e.pos[1]=__L+14;e.ground=false;e.vel=[0,-12,0];e.fallY=e.pos[1];if(w=='dive')shrikeSet(e,{air:1,dive:1,from:14,at:null});else if(w=='hit'){shrikeSet(e,{air:1});flyCrash(e,20,[0,-20,0])}else{shrikeSet(e,{air:1});e.vel=[0,-21,0]}e.wing.k=1;for(let i=0;i<60*8;i++)__st(e,w=='fast'&&i<60?{fd:[0,-1,0],fl:1,run:1}:{});const u=e.rig.w.hea[1]-__L;return [D,w,e.state,e.wsw?1:0,+u.toFixed(2),!!wingOf(e).air]})}).flat()`);
  ok(L.every(q => q[5] || q[2] == 'ok' && q[4] > -.3 && (q[0] < 2 || q[3] == 1)), 'the Shrike from the sky into the water, however it goes in: it comes up, and swims where it is deep', L) }
console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
