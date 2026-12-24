/* Lying in and under things (message 198): no part of a lying person ends up in a wall or a thing, you get under what has room and nowhere else,
   there is no standing up under it, and the creature's sight meets the same shapes. Usage: node scripts/test-lying.mjs */
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5}); let bad = 0;
const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
const J = s => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`));
g.ev(`window.me=G.me;for(const e of G.ents)if(e!==me){e.ai=null;e.pos=[e.pos[0]+90,e.pos[1],e.pos[2]+90]}treesNear=()=>{};sapsNear=()=>{};
 window.tPl=null;{const f=propsAt;propsAt=(x,z)=>tPl?hypot(x-tPl.x,z-tPl.z)<4?[tPl]:[]:f(x,z)}
 window.tHere=()=>{let b=null;for(let i=0;i<4000&&!b;i++){const x=(i*37%400)-200,z=(i*91%400)-200;if(structNear(x,z,16)||waterAt(x,z)!=null)continue;const h=terrainH(x,z);if([[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]].every(q=>abs(terrainH(x+q[0],z+q[1])-h)<.12)&&!f0(x,z))b=[x,z]}return b};
 window.f0=(x,z)=>{let n=0;solids(x,z,6,c=>{for(const r of c.rocks)if(hypot(r.x-x,r.z-z)<5)n++;for(const l of c.clogs||c.logs)if(hypot((l.a[0]+l.b[0])/2-x,(l.a[2]+l.b[2])/2-z)<6)n++});return n};
 window.tPut=(x,z,yaw)=>{Object.assign(me,{state:'ok',st:0,life:100,vel:[0,0,0],wv:[0,0],dz:0,bal:0,getup:0,stum:0,dis:0,en:100,prone:false,crouch:false,inT:null,und:0,seat:null,ground:true,pos:[x,surf(x,z,terrainH(x,z)+.2),z]});if(me.rig.rag)me.rig.rag=null;IN.yaw=me.yaw=me.look=yaw};
 window.goF=(n,d)=>{for(let i=0;i<n;i++){me.life=100;me.en=100;G.t=30;G.winner=null;G.phase='play';IN.d=d;T0+=1/60;__aim();logic(1/60)}IN.d={}};
 /* the parts of the drawn body against the boxes: how deep the worst is in one */
 window.tDeep=()=>{const P=me.rig.w;let m=0,w='';for(const k of['hea','che','spi','pel','anL','anR','knL','knR']){const p=P[k];if(!p)continue;boxesNear(p[0],p[2],([u,v],h,b)=>{const y=p[1]-h;if(y>b[4]||b[5]&&y<b[5])return;const d=min(b[2]-abs(u-b[0]),b[3]-abs(v-b[1]));if(d>m){m=d;w=k}})}return[+m.toFixed(2),w]};0`);
const spot = J(`return tHere()`); ok(!!spot, 'an open level place');
for(const i of [0,1,2,3,4,5])console.log(JSON.stringify(J(`const i=${i},o=[];const a=i/8*TAU+.05;tPl={k:'picnic',x:${spot[0]},z:${spot[1]},yaw:0,c:1,s:0,y:terrainH(${spot[0]},${spot[1]})};tPut(tPl.x+sin(a)*3,tPl.z+cos(a)*3,a+PI);IN.st=2;goF(70,{});for(let j=0;j<8;j++){goF(45,{fwd:1});o.push([+(me.pos[0]-tPl.x).toFixed(2),+(me.pos[2]-tPl.z).toFixed(2),me.und,+(wrapA(me.yaw-a-PI)).toFixed(1),me.state,me.stag|0])}return[G.phase,!!G.winner,G.t|0,o]`)));process.exit()
