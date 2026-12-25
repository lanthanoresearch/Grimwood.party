// Ladders (88q-ladder; owner messages 226, 265): walk to its foot, Climb, then forward is up, back is down, let go and you hold on;
// pushing on at the top carries you on to the platform, pulling back at the bottom puts you on the ground; Jump or Use lets go.
// Hands and feet are on the rungs for people of every height, nothing of the body is in the boards, nothing pops. The rail stops a step
// too far. The computer's creature gets whoever is up there. A guest's own page works it out as the host does.
//   node scripts/test-ladder.mjs [only=feel,pops,...] [show=1]
import {nodeSim} from './lib-node-sim.mjs';
const O = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))), want = k => !O.only || O.only.split(',').includes(k);
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ }, t0 = Date.now(), {abs, max, min, hypot, round} = Math;
const S = nodeSim({seed: 'A1', land: 1, ai: 0, monsters: 1, hunters: 2, rand: 3}), J = S.json;
S.ev(`{Mesh.prototype.build=()=>({n:1,va:0});RISK.k=0;endGame=()=>{};globalThis.__h=G.me;globalThis.__m=G.ents.find(e=>e.mon);globalThis.__o=G.ents.find(e=>!e.mon&&e!==__h);__o.pos=[900,terrainH(900,900),900];
 /* every stand of a few lands, on whatever slope it stands */globalThis.__S=PROPS.filter(P=>P.k=='stand'&&!P.off);globalThis.__L=ladOf(__S.find(P=>ladOf(P)));
 globalThis.__clean=e=>Object.assign(e,{vel:[0,0,0],wv:[0,0],state:'ok',st:0,life:100,en:enMax(e),tired:false,ov:null,lad:null,anim:null,act:null,use:null,usedE:0,dis:0,getup:0,stum:0,bal:0,fl:0,ground:true,crouch:false,prone:false,jp:0,land:0,tool:null,back:null,lt:null,fh:null,dz:0,down:0,ank:0,limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],lastHow:null,grabT:0,stun:0,frozen:0,deadT:0});
 globalThis.__foot=(L,d=.8,sd=0)=>{const e=__clean(__h);e.pos=ladAt(L,L.G,d,sd);e.pos[1]=surf(e.pos[0],e.pos[2],L.G+.5);e.yaw=e.look=atan2(-L.n[0],-L.n[2]);e.pitch=0;refreshHold(e);e.rig.rag=null;e.rig.first=1;return 0};
 globalThis.__top=L=>{const e=__clean(__h);e.pos=[...L.end];e.yaw=e.look=atan2(L.n[0],L.n[2]);refreshHold(e);e.rig.rag=null;e.rig.first=1;return 0};
 globalThis.__st=L=>{const e=__h;return{k:e.lad?e.lad.k:-1,q:e.lad?r2(e.lad.q):0,h:r2(e.pos[1]-L.G),up:r2(e.pos[1]-L.H),out:r2((e.pos[0]-L.T[0])*L.n[0]+(e.pos[2]-L.T[2])*L.n[2]),st:e.state,life:r2(e.life),g:e.ground?1:0,hold:(e.hold||[]).map(x=>x?x.k:0)}};
 /* the way across the line of the ladder (how far out from it), and how high */
 globalThis.__rel=(L,p)=>[(p[0]-L.T[0])*L.n[0]+(p[2]-L.T[2])*L.n[2],p[1]-L.H,(p[0]-L.T[0])*L.l[0]+(p[2]-L.T[2])*L.l[2]];
 /* from the nearest rung or pole */
 globalThis.__wood=(L,p)=>{let b=9;for(let y=L.H-LADR;y>L.H-L.K.H-L.K.deep;y-=LADR){const a=ladAt(L,y,0,clamp(__rel(L,p)[2],-L.K.hw,L.K.hw));b=min(b,dist(a,p))}for(const s of[1,-1])for(let y=L.G;y<L.H+L.K.over;y+=.03){const x=L.K.hw+.06*clamp((y-L.H)/L.K.over);b=min(b,dist(ladAt(L,y,0,s*x),p))}return b};0}`);
const st = () => J('__st(__L)'), go = (I, n) => S.step(n, I), use = () => { S.step(1, {use: 1}); S.step(1) };

if (want('feel')) {
  const all = J(`__S.map(P=>{const L=ladOf(P);return L?r2(L.G-P.y):null})`), n = all.filter(v => v != null).length; ok(all.length > 1 && n >= all.length * .7, `${n} of ${all.length} stands have a ladder one can get to; its foot is ${min(...all.filter(v => v != null))} to ${max(...all)} m from the middle of the ground under it`);
  S.ev('__foot(__L);0'); go({}, 10); const x = J('(x=>[x.a,x.s])(interact(__h))'); ok(x[0] == 'lad' && x[1] == 'Climb', 'at its foot the prompt says ' + x[1]); use(); go({}, 30);
  let a = st(); ok(a.k == 1 && a.h < .05, 'Use takes hold of it'); go({fw: 1}, 45); a = st(); ok(a.k == 1 && a.h > .9 && a.h < 1.6, `pushing forward climbs: ${a.h} m after 1.5 s`);
  go({}, 30); a = st(); go({yaw: 2, mx: 1, mz: 1}, 60); let b = st(); ok(a.h == b.h && b.k == 1, `letting go holds still at ${a.h} m, and looking round moves nothing`);
  go({fw: -1}, 15); b = st(); ok(b.h < a.h - .3 && b.k == 1, 'pulling back climbs down'); const s0 = b.h; let n1 = 0; while (n1++ < 200 && st().k == 1) go({fw: 1}, 1); a = st(); ok(a.k == 2, 'at the top it goes over'); let n2 = 0; while (n2++ < 90 && st().k == 2) go({}, 1); a = st();
  ok(a.k == -1 && a.st == 'ok' && abs(a.up) < .02 && a.out < -.4 && a.life == 100, `and on to the platform by itself: ${(n1 / 30).toFixed(1)} s from ${s0} m, ${(n2 / 30).toFixed(1)} s over the edge`);
  S.ev('__h.look=atan2(__L.n[0],__L.n[2]);0'); go({}, 30); ok(J('(x=>x&&x.s)(interact(__h))') == 'Climb', 'up there, at the ladder, the prompt is there again'); use(); go({}, 45); a = st(); ok(a.k >= 1 && a.k != 3 && abs(J('wrapA(__h.yaw-atan2(-__L.n[0],-__L.n[2]))')) < .1, 'they turn round and go down backwards'); go({}, 60); a = st(); ok(a.k == 1 && a.up < -.4, 'and hold on once they are on the rungs');
  let n3 = 0; while (n3++ < 220 && st().k == 1) go({fw: -1}, 1); a = st(); ok(a.k == -1 && a.st == 'ok' && a.life == 100 && abs(a.h) < .1, `pulling back at the bottom steps off (${(n3 / 30).toFixed(1)} s)`); go({}, 10); ok(st().h < .15 && st().g, 'and stands');
  /* over the edge and back */ S.ev('__foot(__L);0'); use(); go({}, 30); while (st().k == 1) go({fw: 1}, 1); go({fw: 1}, 12); a = st(); go({fw: -1}, 40); b = st(); ok(a.k == 2 && b.k == 1, 'pulling back while going over the edge turns it round');
}
if (want('fall')) {
  const at = (h, I) => { S.ev('__foot(__L);0'); use(); go({}, 30); while (st().h < h && st().k == 1) go({fw: 1}, 1); go(I, 1); const a = st(); let n = 0; while (n++ < 90 && !(st().g && n > 3)) go({}, 1); go({}, 10); return [a, st()] };
  let [a, b] = at(1.2, {use: 1}); ok(a.k == -1 && b.st == 'ok' && b.life > 97 && b.h < .3, `Use lets go: down from 1.2 m, unhurt (${b.life})`); [a, b] = at(2.7, {jump: 1}); ok(a.k == -1 && b.h < .4 && b.out > 1, `Jump pushes off: from 2.7 m, ${b.life} left, ${b.st}`);
  S.ev('__foot(__L);0'); use(); go({}, 30); go({fw: 1}, 60); S.ev('globalThis.__B=PROPS.broke;PROPS.broke=new Set([__L.P.id]);0'); go({}, 1); a = st(); go({}, 60); b = st(); S.ev('PROPS.broke=__B;0'); ok(a.k == -1 && a.st != 'ok' && b.h < .5, `the stand knocked away under them: they fall (${b.life} left)`);
  S.ev('__foot(__L);0'); use(); go({}, 30); go({fw: 1}, 60); S.ev(`blowTo(__h,20,null,'fall');0`); go({}, 60); b = st(); ok(b.k == -1 && b.h < .6, 'struck: down they go');
}
if (want('rules')) {
  const can = c => J(`(()=>{__foot(__L);const e=__h;${c};refreshHold(e);return interact(e)?1:0})()`), sp = c => J(`(()=>{__foot(__L);const e=__h;${c};refreshHold(e);return r2(ladSpeed(e))})()`);
  ok(can('0') && !can('e.brk=[0,0,1,0]') && !can('e.limb=[0,0,1,1]') && can('e.limb=[0,1,1,1]') && !can('e.prone=true'), 'not with a broken leg, without arms or lying down; one arm will do'); ok(sp('0') == 1 && sp('e.limb=[0,1,1,1]') < .6 && sp('e.tired=true') < .75 && sp('e.life=30') < .8, `slower with one arm (${sp('e.limb=[0,1,1,1]')}), tired (${sp('e.tired=true')}), hurt (${sp('e.life=30')})`);
  S.ev(`__foot(__L);__h.tool={id:9001,k:'shotgun',ammo:2};__h.lt={k:'flash',lit:1,b:1,id:9002};refreshHold(__h);0`); use(); go({}, 30); let a = st(); ok(a.hold.every(x => !x), 'a gun and a flashlight are put away'); ok(J(`(()=>{const p=[];heldProps(__h,p);return p.length&&__h.lp?1:0})()`), 'and seen on the body, the light on'); go({fw: -1}, 5); a = st(); ok(a.k == -1 && a.hold.join() == 'flash,shotgun', 'back in the hands at the bottom');
  S.ev(`__foot(__L);__h.lt={k:'torch',lit:1,b:1,id:9002,t:300};refreshHold(__h);0`); use(); go({}, 30); a = st(); ok(a.hold[0] == 'torch' && !a.hold[1], 'a burning torch stays in its hand');
}
/* the body, frame by frame, at 60 a second */
S.ev(`globalThis.__walk=(ap,I,o={})=>{const e=__h,L=o.L||__L;e.ap=ap;if(!o.keep){e.rig=new Rig(0,ap);o.top?__top(L):__foot(L,.7)}if(o.pre)o.pre(e);const F=[];
   for(let i=0;i<I.length;i++){__frame(1/60,I[i]);const W=e.rig.w,C=e.rig.ldG||[0,0],f={k:e.lad?e.lad.k:-1,y:e.pos[1]-L.H,q:e.lad?e.lad.q:0,K:e.rig.ldK||0,p:{}};for(const q of['pel','che','hea','shL','shR','elL','elR','wrL','wrR','haL','haR','hiL','hiR','knL','knR','anL','anR','baL','baR'])if(W[q])f.p[q]=[...W[q]];f.in=[C[0],C[1]];
    f.hw=[0,1].map(i=>C[i]?r2(__wood(L,W[i?'haR':'haL'])*100):null);F.push(f)}return F};
 /* what is in the boards: a joint between the top and the underside of the platform, or a bone right through it */
 globalThis.__inside=(L,F)=>{let n=0,w='';const B=[['hiL','knL'],['hiR','knR'],['knL','anL'],['knR','anR'],['pel','che'],['shL','elL'],['shR','elR'],['elL','wrL'],['elR','wrR'],['anL','baL'],['anR','baR']];for(const f of F)for(const[a,b]of B){if(!f.p[a]||!f.p[b])continue;for(let t=0;t<=1;t+=.125){const p=mix3(f.p[a],f.p[b],t),[u,x]=pL(L.P,p[0],p[2]),y=p[1]-L.P.y;if(y<3.40&&y>3.36&&abs(u)<.85&&abs(x)<.9){n++;w=w||a+'-'+b+' at '+r2(y)+','+r2(x)+' k'+f.k+' q'+r2(f.q);break}}}return[n,w]};0`);
const I = (o, s) => Array.from({length: round(s * 60)}, () => o), seq = (...a) => [].concat(...a), U = [{}, {}, {}, {}, {}, {}, {use: 1}, {}], TO = seq(U, I({}, .9));
const LOOK = [['1.76 m', {h: 1, b: .5}], ['tallest', {h: 1.2, b: .5}], ['shortest', {h: .8, b: .5}], ['small woman', {h: .86, b: .4, f: 1, g: 1}], ['tall woman', {h: 1.1, b: .8, f: 1, g: 1}], ['heavy', {h: 1, b: 1}]];
if (want('body')) for (const [n, ap] of LOOK) {
  const F = J(`__walk(${JSON.stringify(ap)},${JSON.stringify(seq(TO, I({fw: 1}, 1.4), I({}, 1), I({fw: 1}, .8), I({}, 1), I({fw: 1}, 4.5)))})`), on = F.filter(f => f.k == 1 && f.K > .97), wr = on.reduce((b, f) => Math.max(...f.hw) > Math.max(...b.hw) ? f : b), cl = on.flatMap(f => f.hw).filter(v => v != null), held = on.filter(f => f.in[0] || f.in[1]).length / on.length;
  if (O.show > 1) F.forEach((f, i) => f.k >= 0 && i < 100 && i % 3 == 0 && console.log((i / 60).toFixed(2), f.k, f.K.toFixed(2), f.y.toFixed(2), f.in, f.hw));
  const ins = J(`__inside(__L,__walk(${JSON.stringify(ap)},${JSON.stringify(seq(TO, I({fw: 1}, 7)))}))`), two = on.filter(f => f.in[0] && f.in[1]).length / on.length;
  ok(max(...cl) < 6 && held > .98 && two > .3 && F.at(-1).k == -1 && abs(F.at(-1).y) < .03, `${n}: a closed hand is never more than ${max(...cl).toFixed(1)} cm from the wood, one hand always holds (${(held * 100).toFixed(0)}%), both ${(two * 100).toFixed(0)}% of the time${O.show ? ` (${wr.hw} at ${wr.y.toFixed(2)})` : ''}`); ok(!ins[0], `${n}: nothing in the boards ${ins[0] ? ins : ''}`);
}
/* nothing pops: a joint that goes somewhere in one frame, far more than in the frame before and after */
const pops = F => { const out = [], len = Math.hypot, d = (a, b) => len(a[0] - b[0], a[1] - b[1], a[2] - b[2]); for (let i = 2; i < F.length - 1; i++) for (const q in F[i].p) { const a = F[i - 2].p[q], b = F[i - 1].p[q], c = F[i].p[q], e = F[i + 1].p[q]; if (!a || !b || !e) continue; const s = (d(c, b) - max(d(b, a), d(e, c))) * 100; if (s > 8) out.push([s, `${q} ${s.toFixed(0)} cm at ${(i / 60).toFixed(2)} s, k${F[i - 1].k}>${F[i].k} q${F[i].q.toFixed(2)}`]) } return out.sort((a, b) => b[0] - a[0]) };
const fast = F => { let m = 0, w = ''; for (let i = 1; i < F.length; i++) for (const q in F[i].p) { const a = F[i - 1].p[q], c = F[i].p[q]; if (!a) continue; const v = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) * 60; if (v > m) { m = v; w = `${q} at ${(i / 60).toFixed(2)} s, k${F[i].k} q${F[i].q.toFixed(2)}` } } return [m, w] };
if (want('pops')) for (const [n, inp, o] of [
  ['up and over', seq(TO, I({fw: 1}, 6.5)), ''], ['stopping and going', seq(TO, I({fw: 1}, .7), I({}, .4), I({fw: 1}, .25), I({}, .2), I({fw: -1}, .5), I({}, .5), I({fw: 1}, .9), I({fw: -1}, .6), I({}, .6), I({fw: 1}, 5)), ''],
  ['down from the top', seq(U, I({}, 1.6), I({fw: -1}, 5), I({}, .5)), 'top:1'], ['over and back again', seq(TO, I({fw: 1}, 3.7), I({fw: -1}, 1), I({fw: 1}, 1), I({}, 1.5)), ''],
  ['with a shotgun and a flashlight', seq(TO, I({fw: 1}, 6)), `pre:e=>{e.tool={id:9001,k:'shotgun',ammo:2};e.lt={k:'flash',lit:1,b:1,id:9002};refreshHold(e)}`], ['a torch in hand', seq(TO, I({fw: 1}, 7.5)), `pre:e=>{e.lt={k:'torch',lit:1,b:1,id:9002,t:300};refreshHold(e)}`],
  ['let go in the middle', seq(TO, I({fw: 1}, 1.2), [{use: 1}], I({}, 1.2)), '']]) {
  const F = J(`__walk({h:1,b:.5},${JSON.stringify(inp)},{${o}})`), p = pops(F.slice(8)), v = fast(F.slice(8)); ok(!p.length && v[0] < 11, `no pops: ${n}${p.length ? ' ' + p.length + ': ' + p.slice(0, 4).map(x => x[1]).join('; ') : ''} (fastest ${v[0].toFixed(1)} m/s ${v[1]})`);
}
if (want('slopes')) {
  const R = J(`__S.filter(P=>ladOf(P)).map(P=>{const L=ladOf(P);__foot(L,.8);let n=0;__frame(1/30,{});__frame(1/30,{use:1});const on=!!__h.lad;for(;n<330&&(n<9||__h.lad);n++)__frame(1/30,{fw:1});return{g:r2(L.G-P.y),on,up:r2(__h.pos[1]-L.H),n,st:__h.state}})`); ok(R.every(r => r.on && abs(r.up) < .03 && r.st == 'ok'), `every one of them can be climbed, wherever its ground is: ${R.map(r => r.g + ' m ' + (r.n / 30).toFixed(1) + ' s').join(', ')}`);
}
if (want('rail')) {
  const r = J(`(()=>{let off=0;__top(__L);for(let i=0;i<360;i++){const a=i*.11+(i>>5);__frame(1/30,{mx:sin(a),mz:cos(a),run:i%60>30?1:0,yaw:a});if(__h.pos[1]<__L.H-.2)off++}return off})()`); ok(!r, 'running about up there nobody falls off');
  const g = J(`[1,-1,2,-2].map(sd=>{const P=__L.P;__top(__L);const n=railN(P,sd),a=atan2(n[0],n[2]);if(sd==-1){const q=pW(P,.5,0);__h.pos=[q[0],__L.H,q[1]]}for(let i=0;i<25;i++)__frame(1/30,{mx:n[0],mz:n[2],yaw:a});const y=__h.pos[1];__frame(1/30,{mx:n[0],mz:n[2],yaw:a,jump:1});let ov=0;for(let i=0;i<110;i++){__frame(1/30,{yaw:a});ov=ov||(__h.ov?1:0)}return[ov,r2(y-__L.H),r2(__h.pos[1]-surf(__h.pos[0],__h.pos[2],__h.pos[1]+.4)),r2(__h.life),__h.state]})`); ok(g.every(x => x[0] && abs(x[1]) < .05 && abs(x[2]) < .4 && x[3] > 5), `Jump at the rail climbs over it, and it is a long way down: ${JSON.stringify(g)}`);
  const h = J(`(()=>{const P=__L.P,b=pW(P,0,-.45),e=pW(P,1,-14),f=pW(P,8,14),E=q=>[q[0],P.y+1.6,q[1]],B=y=>[b[0],__L.H+y,b[1]];return[covered(E(e),B(.6)),covered(E(e),B(1.5)),covered(E(f),B(.5))]})()`); ok(h[0] && !h[1] && h[2], 'crouched behind the cloth one is not seen from below, standing one is');
}
if (want('wire')) {
  const w = J(`(()=>{__foot(__L);__h.tool={id:9001,k:'axe'};refreshHold(__h);__frame(1/30,{use:1});for(let i=0;i<90;i++)__frame(1/30,{fw:1});const o=JSON.parse(JSON.stringify(packEnt(__h)));const k=o.lad,p=[...__h.pos];const full=JSON.parse(JSON.stringify(fullState()));__h.lad=null;refreshHold(__h);unpack(o);const a=[!!__h.lad,__h.hold.map(x=>!!x),dist(p,__h.pos)<.02];const q={...o};delete q.lad;unpack(q);const b=[!!__h.lad,!!__h.hold[1]];applyFull(full);const x=G.ents.find(e=>e.id==1);return[k,a,b,!!x.lad,r2(x.pos[1]-p[1])]})()`);
  ok(w[1][0] && !w[1][1][0] && !w[1][1][1] && w[1][2] && !w[2][0] && w[2][1] && w[3] && abs(w[4]) < .02, `a guest, one who joins late and a saved night all know who is on a ladder: ${JSON.stringify(w)}`); S.ev('globalThis.__h=G.me;0');
  /* a guest's own page against the host, the same keys, 90 ms apart */
  const g = J(`(()=>{const e=__h,H=[],Q=[];__foot(__L);__frame(1/30,{use:1});while(e.lad&&e.lad.k!=1)__frame(1/30,{});const R=Object.create(e);Object.assign(R,{pos:[...e.pos],vel:[...e.vel],wv:[0,0],ground:true,lad:{...e.lad},usedE:0,lat:1});const I=i=>i<50?{fw:1}:i<70?{}:i<90?{fw:-1}:i<230?{fw:1}:i<260?{}:{};
    for(let i=0;i<260;i++){__frame(1/30,I(i));H.push([...e.pos,e.lad?1:0]);for(let j=0;j<2;j++)nsHunMove(R,{...IDLE,yaw:e.look,...I(i)},1/60);Q.push([...R.pos,R.lad?1:0])}let m=0,d=0;for(let i=0;i<260;i++){m=max(m,dist(H[i],Q[i]));if(H[i][3]!=Q[i][3])d++}return[r2(m),d,r2(R.pos[1]-__L.H)]})()`); ok(g[0] < .12 && g[1] < 4 && abs(g[2]) < .03, `a guest's own page climbs as the host does: ${(g[0] * 100).toFixed(0)} cm apart at most, on it ${g[1]} frames longer or shorter`);
}
/* people the game plays: something worth having lies up there */
if (want('people')) {
  const R = J(`__S.filter(P=>ladOf(P)).map((P,k)=>{const L=ladOf(P),e=__clean(__h),a=k*2.4+.5;__m.pos=[900,0,900];__m.ai=null;e.ai=mkHumAI(0);e.pos=[P.x+sin(a)*9,0,P.z+cos(a)*9];e.pos[1]=terrainH(e.pos[0],e.pos[2]);refreshHold(e);const q=pW(P,.4,-.3);G.items.length=0;const it={id:7000+k,k:'axe',p:[q[0],L.H+.02,q[1]],y:0,v:[0,0,0]};G.items.push(it);e.ai.gt=0;let up=-1,got=-1,dn=-1,ts=0,tr=[];
    for(let i=0;i<120*30&&dn<0;i++){__frame(1/30,null);if(got<0&&!e.ai.goal&&!(e.ai.bad&&e.ai.bad.get(it.id)>G.t)&&G.items.includes(it)){e.ai.goal={k:'item',it};e.ai.gt=G.t+25}if(up<0&&e.lad)up=i/30;if(got<0&&e.tool&&e.tool.k=='axe')got=i/30;if(got>=0&&!e.lad&&e.pos[1]<L.H-2)dn=i/30;if(i%60==0)tr.push([e.ai.why,r2(dist2(e.pos,L.foot)),r2(e.pos[1]-L.H),e.state,e.lad?e.lad.k:-1])}const o={up:r2(up),got:r2(got),dn:r2(dn),st:e.state,life:r2(e.life)};if(dn<0)o.tr=tr.filter((x,i)=>i%4==0);e.ai=null;return o})`.replace('__frame(1/30,null)', `(()=>{T0+=1/30;simStep(1/30,{});e.rig.update(e,1/30,surf)})()`));
  ok(R.every(r => r.dn > 0 && r.st == 'ok'), `people the game plays go up for an axe and come down again: ${JSON.stringify(R)}`);
}
/* the creature: up the ladder after them, or it takes the legs away; and one that somebody plays climbs it as well */
if (want('creature')) {
  S.ev(`globalThis.__hunt=(up,rnd,secs,on)=>{const L=ladOf(__S.filter(P=>ladOf(P))[rnd])||__L,e=on?(__foot(L),__h):(__top(L),__h),m=__m;if(on){e.pos=ladAt(L,L.H-1.2,LAD_D);e.lad={i:L.P.id,j:0,k:1,q:0,dn:0,a:[...e.pos],y:0,T:1}}m.mon=true;const q=ladAt(L,L.G,14,3);Object.assign(m,{pos:[q[0],terrainH(q[0],q[2]),q[2]],vel:[0,0,0],wv:[0,0],state:'ok',st:0,life:m.maxLife,anim:null,cd:0,stag:0,slow:0,tool:null,vic:null,tree:null,climb:0,rfIn:null,ground:true,blocked:0,down:0,leapT:0});m.ai=mkMonAI(0);m.ai.rest=0;m.yaw=m.look=atan2(e.pos[0]-q[0],e.pos[2]-q[2]);PROPS.broke&&PROPS.broke.delete(L.P.id);
    let hi=0,way='',how='',t=0;const o=r01;for(;t<secs*30;t++){const K=m.ai.know.get(e.id);if(K&&t%15==0){K.p=[...e.pos];K.v=[0,0,0];K.t=G.t;K.q=2;K.m=1.6}if(m.ai.ldX&&up!=null&&!m.ai.ldX.set){m.ai.ldX.set=1;m.ai.ldX.up=up}T0+=1/30;simStep(1/30,{[e.id]:{...IDLE,yaw:e.look}});m.rig.update(m,1/30,surf);if(t%4==0)e.rig.update(e,1/30,surf);if(m.ai.why&&/way/.test(m.ai.why)&&!way.includes(m.ai.why))way+=m.ai.why+' '+(t/30).toFixed(0)+' s, ';hi=max(hi,m.pos[1]-L.G);if(e.state=='held'){how='held';break}if(e.life<100||e.state!='ok'){how=e.state+' '+(e.lastHow||'');break}}
    const w=m.tree&&m.tree.wl;PROPS.broke&&PROPS.broke.delete(L.P.id);return{t:how?r2(t/30):-1,how,hi:r2(hi),way,w}};0`);
  const R = [['up the ladder', 1, 0], ['the other ways', 0, 0], ['somebody on the rungs', 1, 1]].map(([n, u, on], i) => [n, J(`__hunt(${u},${i},45,${on})`)]); ok(R.every(r => r[1].t > 0), 'the creature gets them: ' + R.map(r => `${r[0]} ${r[1].t} s (${r[1].how}; it was ${r[1].hi} m up; ${r[1].way})`).join(' | ')); ok(R[0][1].hi > 2 && /ladder/.test(R[0][1].way), 'and it can come up the ladder for it');
  const S2 = nodeSim({seed: 'A1', land: 1, ai: 0, monsters: 1, hunters: 2, rand: 3}), J2 = S2.json;
  /* (its weight may bring the whole thing down when it lands: that is the end of whoever is up there too) a wood of its own: nothing is broken yet */
  S2.ev('Mesh.prototype.build=()=>({n:1,va:0});endGame=()=>{};globalThis.__h=G.me;globalThis.__m=G.ents.find(e=>e.mon);globalThis.__L=ladOf(PROPS.find(P=>ladOf(P)));globalThis.__rel=(L,p)=>[(p[0]-L.T[0])*L.n[0]+(p[2]-L.T[2])*L.n[2]];0');
  const p = J2(`(()=>{const L=__L,m=__m,q=ladAt(L,L.G,1.2);__h.pos=[900,terrainH(900,900),900];Object.assign(m,{pos:[q[0],terrainH(q[0],q[2]),q[2]],vel:[0,0,0],wv:[0,0],state:'ok',st:0,anim:null,cd:0,tree:null,climb:0,ground:true,vic:null,tool:null});m.ai=null;m.yaw=m.look=atan2(-L.n[0],-L.n[2]);const k=ladMon(m);let hi=-9;const st=[];for(let i=0;i<220;i++){const up=m.state=='ok'&&m.ground&&i>5?0:1;T0+=1/30;simStep(1/30,{[m.id]:{...IDLE,yaw:m.look,pitch:.4,mx:-L.n[0]*up,mz:-L.n[2]*up,fw:m.state=='ok'&&i>5?0:1,use:i==1?1:0}});m.rig.update(m,1/30,surf);hi=max(hi,m.pos[1]-L.H);if(i%10==0&&i<150)st.push(m.state+' '+r2(m.pos[1]-L.G)+' '+r2(__rel(L,m.pos)[0]))}return{k,st,y:r2(hi),d:r2(dist2(m.pos,[L.P.x,0,L.P.z]))}})()`);
  ok(p.k && p.st.some(x => /climb|latch|tree/.test(x)) && p.y > 0, 'a creature somebody plays goes up it on Use: ' + JSON.stringify(p));
}
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
