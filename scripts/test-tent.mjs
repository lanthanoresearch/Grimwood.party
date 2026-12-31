/* The tent (message 195): running into it caves it in and nearly always trips you; walking you are kept out; crawling you get in at the
   front; the creature walks it flat; a caved-in one can be put up again; the cloth never blows up. Usage: node scripts/test-tent.mjs */
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5}); let bad = 0;
const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
g.ev(`window.tR=REGL.find(r=>r.t=='camp');window.L_=(u,w)=>{const a=toW(tR,u,w);return[a[0],surf(a[0],a[1],tR.h+.5),a[1]]};window.me=G.ents.find(e=>!e.mon&&e===G.me);
 for(const e of G.ents)if(e!==me){e.ai=null;e.pos=L_(140,20+e.id*3)}
 window.tPut=(u,w,yaw,o={})=>{Object.assign(me,{state:'ok',st:0,life:100,vel:[0,0,0],wv:[0,0],dz:0,bal:0,getup:0,stum:0,dis:0,tnT:0,willF:0,en:100,tired:false,prone:false,crouch:false,inT:null,ground:true,pos:L_(u,w)},o);if(me.rig&&me.rig.rag)me.rig.rag=null;IN.yaw=me.yaw=me.look=tR.yaw+yaw};
 window.goF=(n,d)=>{for(let i=0;i<n;i++){me.life=100;IN.d=d;T0+=1/60;__aim();logic(1/60)}IN.d={}};
 window.tAt=()=>toLoc(tR,me.pos[0],me.pos[2]).map(v=>+v.toFixed(2));0`);
const J = s => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`));
const runs = J(`const o=[];for(let i=0;i<14;i++){tR.tn=null;const a=i/14*TAU,far=5;tPut(sin(a)*far,cos(a)*far,a+PI);const F=[];let fell=0;for(let k=0;k<90;k++){goF(1,{fwd:1,run:1});if(me.state=='down')fell=1;if(fell&&tentK(tR))break}o.push([tentK(tR),fell])}return o`);
ok(runs.filter(r => r[0] == 1).length >= 12, `run into it from any side and it caves in (${runs.filter(r => r[0] == 1).length} of ${runs.length})`);
ok(runs.filter(r => r[1]).length >= 11, `and takes your legs away nearly every time (${runs.filter(r => r[1]).length} of ${runs.length})`);
const walk = J(`const o=[];for(let i=0;i<8;i++){tR.tn=null;const a=i/8*TAU;tPut(sin(a)*3.4,cos(a)*3.4,a+PI);goF(170,{fwd:1});const p=tAt();o.push([tentK(tR),abs(p[0])<1&&abs(p[1])<1.1?1:0,...p])}return o`);
ok(walk.every(r => !r[0] && !r[1]), `walking up to it you are kept out and it stays up (${JSON.stringify(walk.filter(r => r[0] || r[1]))})`);
const inn = J(`tR.tn=null;IN.st=2;tPut(0,2.6,PI);goF(420,{fwd:1});const a=tAt(),k=tentK(tR),i=!!me.inT;IN.st=0;goF(20,{});const st=!!me.prone;IN.yaw=me.yaw=me.look=tR.yaw;goF(500,{fwd:1});return{a,k,i,st,out:tAt(),inT:!!me.inT}`);
ok(!inn.k && inn.i && inn.a[1] < .6, `crawling you get in at the front (you are at ${inn.a})`); ok(inn.st, 'there is no standing up in there'); ok(inn.out[1] > 1.5 && !inn.inT, `and crawl out again (at ${inn.out})`);
const side = J(`tR.tn=null;IN.st=2;tPut(-2.4,0,PI/2);goF(300,{fwd:1});return[tentK(tR),...tAt()]`); ok(!side[0] && side[1] < -1.1, `not through its side (kept at ${side[1]})`);
const mon = J(`const m=G.ents.find(e=>e.mon);tR.tn=null;tPut(20,20,0);m.pos=L_(-4,0);m.state='ok';m.vel=[0,0,0];m.ground=true;const f=dirOf(tR.yaw+PI/2);let kk=[];for(let i=0;i<60;i++){m.pos=add(m.pos,mul(f,.12));m.vel=mul(f,3);m.pos[1]=surf(m.pos[0],m.pos[2],m.pos[1]+.6);tentsHost(1/60);const k=tentK(tR);if(kk[kk.length-1]!=k)kk.push(k)}m.pos=L_(140,0);return kk`);
ok(mon.join() == '0,1,2', `the creature caves it in and walks it flat (${mon})`);
const pt = J(`tentSet(tR,1,[1,0],-1,0);tPut(-1.7,0,PI/2);const a=pitchFor(me);goF(2,{});const hold=(()=>{for(let i=0;i<400;i++){me.life=100;IN.e.act=1;IN.d={act:1,use:1};IN.act=1;T0+=1/60;__aim();logic(1/60);if(!tentK(tR))return i}return -1})();const viaHand=hold;if(tentK(tR))pitch(me,a);const up=!tentK(tR);tentSet(tR,2,[1,0],0,0);const no=pitchFor(me);return{can:!!a,s:a&&a.s,up,no:!no,viaHand}`);
ok(pt.can && pt.up && pt.no, `a caved-in one can be put up again ("${pt.s}"), one torn flat cannot (holding Use took ${pt.viaHand} steps)`);
const wire = J(`tentSet(tR,1,[.6,.8],0,0);const LL=JSON.parse(JSON.stringify(tentsPack()));tR.tn=null;tentsUnpack(LL);const k=tentK(tR);tR.tn=null;return[LL.length,k]`); ok(wire[0] == 1 && wire[1] == 1, 'who joins later finds it the way it is');
/* (always at the same moment of the wind: how high the heap stands goes up and down with it, .93 to 1.21) */
const cl = J(`const o={},gt=G.t;G.t=20;tR.tn=null;for(const k of[0,1,2]){tR.tn=null;const t=tentNew(tR);if(k){tentSet(tR,k,[1,.2],-1,0);tentHit(t,tR.tn)}const B=k==1?[[0,.25,0,.2],[.4,.2,.1,.2]]:[];for(let i=0;i<240;i++)tentStep(t,1/60,B);let hi=0,far=0,nan=0,mv=0;const q=[...t.p];for(let i=0;i<30;i++)tentStep(t,1/60,B);t.p.forEach((v,i)=>{if(!isFinite(v))nan++;if(i%3==1)hi=max(hi,v);else far=max(far,abs(v));mv=max(mv,abs(v-q[i]))});o[k]={hi:+hi.toFixed(2),far:+far.toFixed(2),nan,mv:+mv.toFixed(3)}}tR.tn=null;G.t=gt;return o`);
ok(!cl[0].nan && !cl[1].nan && !cl[2].nan && cl[0].hi > 1.4 && cl[1].hi < 1.1 && cl[2].hi < .75 && Math.max(cl[1].far, cl[2].far) < 3.4, `the cloth stands, heaps up, lies flat (${JSON.stringify(cl)})`);
console.log(bad ? `tent: ${bad} FAILED` : 'tent ok'); process.exit(bad ? 1 : 0);
