// Bodies on the ground, measured: a host's page and a guest's in one process (a line between them that is late and loses
// packets as a phone's does, scripts/lib-netem.mjs), people put down in every kind of place and killed in every way, and for
// each body on each page how it lies. Used by qa-bodies-lie.mjs (many seeds, pictures) and test-bodies-lie.mjs (the release list).
import {bootNode} from './lib-node-game.mjs';
import {PROFILES} from './lib-netem.mjs';

/* inside the game, on every page */
const TOOLS = `
globalThis.BL={P:['pel','che','hea'],
 /* what is under a point: the ground, a floor, a log, or another body */
 under(e,p,up=.3){const L=G.ents.filter(h=>h!==e&&h.state=='dead'&&h.rig&&h.rig.rag&&h.rig.w.pel&&!h.mon).map(bodyShape).filter(s=>hypot(s.c[0]-p[0],s.c[2]-p[2])<s.R+.4);
  const b=surf.bod,m=surf.bodM,l0=collide.low;surf.bod=null;collide.low=.06;let h=surf(p[0],p[2],p[1]+up);if(h>p[1]+.25)h=surf(p[0],p[2],p[1]-.4);collide.low=l0;surf.bod=b;if(L.length){surf.bod=L;surf.bodM=0;h=bodyTop(p[0],p[2],p[1]+up,h);surf.bod=b;surf.bodM=m}return h},
 look(e){const g=e.rig,r=g.rag,W=g.w,k=g.k||1;if(!r||r.lost)return null;const o={},w=q=>mul(r.p[q],k),at={},gap={};let lo=9,deep=0,wall=0;
  for(const q of RAGK){const p=at[q]=w(q),R=r.rad[q]*k;gap[q]=p[1]-R-BL.under(e,p);lo=min(lo,gap[q]);{const l0=collide.low;collide.low=R;let h=9e9;for(const d of[.2,0,-.2,-.4])if(h>p[1]+.25)h=surf(p[0],p[2],p[1]+d);collide.low=l0;if(h>p[1]+.25)h=terrainH(p[0],p[2]);deep=max(deep,h-p[1])}const c=[...p];collide.low=R;clearOf(c,R,1);wall=max(wall,min(hypot(c[0]-p[0],c[2]-p[2]),9))}
  /* the middles of the bones as well: a body hung over an edge touches with them */
  const B=[['pel','spi',.1],['spi','che',.11],['che','nec',.09],['hiL','knL',.07],['hiR','knR',.07],['knL','anL',.05],['knR','anR',.05],['shL','elL',.05],['shR','elR',.05]];let mid=9;
  for(const[a,b,R]of B)for(const u of[.25,.5,.75]){const p=mix3(at[a],at[b],u);mid=min(mid,p[1]-R*k-BL.under(e,p))}
  o.gap=min(lo,mid);o.deep=deep;o.wall=wall;
  /* how many parts of it something holds up */
  o.n=RAGK.filter(q=>gap[q]<.05).length;o.trunk=max(gap.pel,gap.che);o.head=gap.hea;
  /* the height of the hips and chest over the lowest part: a body that sits, kneels or stands */
  o.up=max(0,(at.nec[1]-at.pel[1]))/(dist(at.nec,at.pel)||1);
  /* limbs that stand up in the air by themselves: a hand or a foot far over what is under it and over the trunk */
  o.limb=0;o.lk='';for(const[q,s,m]of[['haL','shL','elL'],['haR','shR','elR'],['anL','hiL','knL'],['anR','hiR','knR']]){const i={haL:0,haR:1,anL:2,anR:3}[q];if(e.limb&&!e.limb[i])continue;const v=min(gap[q],gap[m]+.1,at[q][1]-at[s][1]);if(v>o.limb){o.limb=v;o.lk=q}}
  /* joints: knees and elbows by how straight or folded, the knee's side, the neck and the back */
  const an=(a,b,c)=>acos(clamp(dot(norm(sub(at[a],at[b])),norm(sub(at[c],at[b]))),-1,1))*180/PI,F=ragFrames(r.p);
  o.neck=180-an('che','nec','hea');o.back=e.torn?0:max(180-an('pel','spi','che'),180-an('spi','che','nec'));
  let kn=0;for(const S of['L','R']){const H=at['hi'+S],K=at['kn'+S],A=at['an'+S],HA=sub(A,H),u=norm(HA),off=sub(K,madd(H,u,dot(sub(K,H),u))),cx=cross(u,F.P.x),cl=len(cx);if(cl>.5)kn=max(kn,-dot(off,mul(cx,1/cl)))}o.knee=kn;o.fold=180-min(an('hiL','knL','anL'),an('hiR','knR','anR'));
  /* a head that has turned through the back or the chest */
  o.hback=e.headless?0:-dot(norm(sub(at.hea,at.nec)),F.C.y);
  /* stretched or squashed bones */
  let st=0;for(const[a,b]of[['pel','spi'],['spi','che'],['che','nec'],['nec','hea'],['shL','elL'],['elL','wrL'],['shR','elR'],['elR','wrR'],['hiL','knL'],['knL','anL'],['hiR','knR'],['knR','anR']]){if(e.torn&&a=='pel')continue;st=max(st,abs(dist(r.p[a],r.p[b])/dist(g.J[a],g.J[b])-1))}o.str=st;
  o.sl=r.sleep?1:0;o.fz=e.frozen?1:0;{const q=waterAt(at.pel[0],at.pel[2]);o.wet=q!=null&&q>at.pel[1]-.1?1:0};o.lay=e.rig.rag.at?1:0;o.nl=globalThis.LAYS?(LAYS[e.id]||[]).slice(-3):0;o.at=at.pel.map(v=>+v.toFixed(2));o.c=mix3(at.pel,at.che,.5);o.J=RAGK.map(q=>at[q]);o.fy=F.C.z[1];return o},
 /* every frame: how far any joint moved, and in the frame it was fixed */
 T:new Map(),
 track(){for(const e of G.ents){if(e.state!='dead'||!e.rig.rag||e.rig.rag.lost||!e.rig.w.pel){BL.T.delete(e.id);continue}let t=BL.T.get(e.id);const W=RAGK.map(q=>[...(e.rig.w[q]||e.rig.w.pel)]),f=e.rig.rag.sleep&&!e.rig.rag.lg||e.frozen?1:0;if(!t){BL.T.set(e.id,{W,f,mv:[],fix:0,n:0,y:W[0][1],fly:0});continue}t.fly=max(t.fly,W[0][1]-t.y);
   let m=0,j=0;W.forEach((p,i)=>{const d=dist(p,t.W[i]);if(d>m){m=d;j=i}});t.mv.push(m);t.jk=RAGK[j];if(f&&!t.f)t.fix=max(t.fix,m);t.W=W;t.f=f;t.n++}}};0`;

/* the host's page only: places, and how to put somebody there and kill them */
const PLACES = `
globalThis.BLP={};{const o=G.me.pos,rr=(a,b)=>a+(b-a)*random(),clear=(x,z,R=3)=>{let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<R+t.r)c++});return c==0&&!structAt(x,z)&&waterAt(x,z)==null&&!propHit([x,terrainH(x,z)+.7,z],R*.6)},gr=(x,z)=>hypot(...slopeAt(x,z)),solid=(x,z)=>surf(x,z,terrainH(x,z)+3)-terrainH(x,z);
 const put=(n,p,x={})=>{(BLP[n]=BLP[n]||[]).push({n,p,...x})};
 for(let i=0;i<9000;i++){const a=rr(0,TAU),R=sqrt(random())*(WORLD_R-30),x=sin(a)*R,z=cos(a)*R,y=terrainH(x,z);const g=gr(x,z);
  if(rimDist(x,z)>-14||worldAvoid(x,z))continue;
  if((BLP.flat||[]).length<8&&g<.12&&clear(x,z,3)&&solid(x,z)<.02)put('flat',[x,y,z]);
  const w=slopeAt(x,z),dn=norm([-w[0],0,-w[1]]);
  if((BLP.slope||[]).length<8&&g>.35&&g<.6&&clear(x,z,2))put('slope',[x,y,z],{k:dn});
  if((BLP.steep||[]).length<8&&g>.8&&g<1.6&&clear(x,z,1))put('steep',[x,y,z],{k:dn});
  if((BLP.tree||[]).length<8&&g<.3)treesNear(x,z,t=>{if(t.r>.16&&hypot(t.x-x,t.z-z)<4&&(BLP.tree||[]).length<8&&!structAt(t.x,t.z)){const b=rr(0,TAU),d=t.r+.55;put('tree',[t.x+sin(b)*d,terrainH(t.x+sin(b)*d,t.z+cos(b)*d),t.z+cos(b)*d],{k:[-sin(b),0,-cos(b)]})}});
  if((BLP.rock||[]).length<10||(BLP.log||[]).length<10)solids(x,z,3,c=>{
   for(const r of c.rocks)if(!r.st&&r.k[1]>.3&&max(r.k[0],r.k[2])>.5&&random()<.05&&(BLP.rock||[]).length<10&&waterAt(r.x,r.z)==null){put('rock',[r.x,surf(r.x,r.z,r.y+r.k[1]+1),r.z],{r});const b=rr(0,TAU),d=max(r.k[0],r.k[2])+.35,q=[r.x+sin(b)*d,0,r.z+cos(b)*d];q[1]=surf(q[0],q[2],terrainH(q[0],q[2])+.3);put('byrock',q,{k:[-sin(b),0,-cos(b)]})}
   for(const l of c.clogs||c.logs)if(random()<.05&&(BLP.log||[]).length<10&&l.r>.14&&l.l>1.5){const t=rr(.3,.7),X=lerp(l.a[0],l.b[0],t),Z=lerp(l.a[2],l.b[2],t),n=norm([l.b[2]-l.a[2],0,l.a[0]-l.b[0]]);if(waterAt(X,Z)!=null)continue;put('log',[X,surf(X,Z,lerp(l.a[1],l.b[1],t)+1),Z],{l,k:n});const q=[X+n[0]*(l.r+.4),0,Z+n[2]*(l.r+.4)];q[1]=surf(q[0],q[2],terrainH(q[0],q[2])+.3);put('bylog',q,{k:mul(n,-1)})}});
  if((BLP.deep||[]).length<6){const q=waterAt(x,z);if(q!=null&&q-y>1.3)put('deep',[x,q-1,z],{wet:1})}
  if((BLP.shallow||[]).length<6){const q=waterAt(x,z);if(q!=null&&q-y>.2&&q-y<.7)put('shallow',[x,y,z],{wet:1})}}
 for(let i=0;i<400&&(BLP.edge||[]).length<6;i++){const a=rr(0,TAU);for(let R=WORLD_R-60;R<WORLD_R+60;R+=.5){const x=sin(a)*R,z=cos(a)*R,d=rimDist(x,z);if(d>-1.4){put('edge',[x,terrainH(x,z),z],{k:norm([x,0,z])});break}}}
 for(const r of REGL){const H=HOUSE[r.t];if(!H)continue;const at=(u,w,y)=>{const[x,z]=toW(r,u,w);return[x,surf(x,z,y),z]},dir=(u,w)=>{const[x,z]=toW(r,u,w);return norm([x-r.x,0,z-r.z])},T=r.t;
  put('in '+T,at(rr(-.5,.5)*H.w,rr(-.5,.5)*H.l,r.h+.6));put('wall '+T,at(H.w-.5,rr(-.6,.6)*H.l,r.h+.6),{k:dir(1,0)});put('door '+T,at(0,H.l,r.h+.5),{k:dir(0,1)});
  put('outside '+T,at(-H.w-.5,rr(-.4,.4)*H.l,r.h+.6),{k:dir(1,0)});if(T!='house'||1)put('roof '+T,at(H.w*rr(.1,.8),rr(-.6,.6)*H.l,r.h+H.top+.5),{k:dir(1,0)});if(T=='house')put('porch steps',at(0,7.15,r.h+.4),{k:dir(0,1)})}
 for(const P of PROPS){const at=(u,w,y)=>{const[x,z]=pW(P,u,w);return[x,surf(x,z,P.y+y),z]};
  if(P.k=='silo'){for(const a of[1.2,2.9]){const R=(SILO.r+SILO.R)/2;put('stairs silo',at(sin(a)*R,cos(a)*R,a/SILO.a1*SILO.H+.4),{k:norm([P.c*cos(a),0,-P.s*cos(a)])})}put('roof silo',at(1.2,.4,SILO.H+2),{})}
  if(P.k=='tower')put('tower',at(3.02,0,10),{});
  if(P.k=='stand')put('stand',at(0,.2,PT.stand.col?3.4:3),{});
  if(ladderSpec(P)){const L=ladderSpec(P),h=lerp(L.y0,L.y1,.6);put('ladder',ladderPos(P,L,h),{lad:{i:P.id,h,dir:1,snd:0}})}
  if(/^(car|pickup|tractor|wagon)$/.test(P.k)){put('on '+P.k,at(rr(-.4,.4),rr(-1,1),3),{});const q=at(1.5,rr(-1,1),.4);put('by '+P.k,q,{k:norm([P.x-q[0],0,P.z-q[2]])})}
  if(/^(picnic|bench|woodpile|hay|well|table|bed|daybed)$/.test(P.k))put('on '+P.k,at(rr(-.3,.3),rr(-.15,.15),2),{P});
  if(/^(fence|grave|fire|fireCold|chair|crate)$/.test(P.k)){const q=at(0,.6,.4);put('by '+P.k,q,{k:norm([P.x-q[0],0,P.z-q[2]])})}}
 for(const S of SPANS){const w=rr(-.4,.4)*S.hl,q=spW(S,0,w);put('bridge',[q[0],surf(q[0],q[1],spY(S,w)+.5),q[1]],{S,k:[S.c,0,-S.s]})}
}0`;
const KILL = `
globalThis.BLR=()=>{BL.T.clear();for(const e of hunters()){setState(e,'ok');Object.assign(e,{life:maxLife(e),limb:[1,1,1,1],wound:[0,0,0,0],brk:[0,0,0,0],cut:[0,0,0,0],vel:[0,0,0],by:null,grabT:0,kst:0,headless:0,torn:0,tornG:0,dz:0,stun:0,anim:null,prone:false,scarfT:1,helm:0,how:null,lastHow:null,an:null,anH:0,frozen:0,deadT:0,cold:0,frz:0,chr:0,gore:0,maul:null,tagAt:null,tagNo:0,lad:null,wL:null,under:0,stir:0,flyT:0,ovT:0,out:0,taken:0,fallK:null,deadDir:1,ground:true,lft:null,seat:null,brn:0});e.rig.rag=null;e.rig.first=1}
  for(const m of monsters()){setState(m,'ok');Object.assign(m,{anim:null,vic:null,cd:0,stag:0,pain:0,life:m.maxLife,vel:[0,0,0],ground:true,fatal:false,fnT:0,vd:null,how:null,frozen:0,deadT:0});m.rig.rag=null;m.rig.first=1}G.items.forEach(i=>{i.lit=0})};
/* stand somebody there, facing some way */
globalThis.BLS=(e,q,a)=>{e.pos=[...q.p];e.vel=[0,0,0];e.yaw=e.look=a;e.ground=!q.lad&&!q.wet;e.lad=q.lad?{...q.lad}:null;e.ny=a};
globalThis.BLW={
 claw:(e,q,k)=>{e.fallK=[k[0]*2.4,.5,k[2]*2.4];blowTo(e,300,monsters()[0],'claw')},
 half:(e,q,k)=>{e.fallK=[k[0]*4,1.2,k[2]*4];e.torn=1;killH(e,'half')},
 shot:(e,q,k)=>{e.vel=[k[0],0,k[2]];shotPerson(e,'torso',300,monsters()[0])},
 head:(e,q,k)=>{e.vel=[k[0]*2,0,k[2]*2];shotPerson(e,'head',300,monsters()[0])},
 bled:(e)=>{killH(e,'bled')},
 cold:(e)=>{killH(e,'cold')},
 fell:(e,q,k)=>{e.pos[1]+=5;e.ground=false;e.vel=[k[0]*1.5,-9,k[2]*1.5];killH(e,'fell')},
 run:(e,q,k)=>{e.vel=[k[0]*5,0,k[2]*5];e.fallK=[k[0]*5,.3,k[2]*5];killH(e,'claw')},
 down:(e,q,k)=>{e.life=30;e.fallK=[k[0]*2,0,k[2]*2];fall(e,'trip');e.__k=G.t+1.6},
 crawl:(e)=>{e.prone=true;e.__k=G.t+1},
 flung:(e,q,k)=>{e.fallK=[0,0,0];killH(e,'claw');e.__f=[G.t+.12,[k[0]*8,4,k[2]*8]]},
 drowned:(e)=>{killH(e,'drowned')}};
globalThis.BLN=()=>{for(const e of hunters()){if(e.__k&&G.t>e.__k){e.__k=0;if(alive(e))killH(e,'claw')}if(e.__f&&G.t>e.__f[0]){emit('fling',{id:e.id,v:e.__f[1]});e.__f=0}}};0`;

export async function pages({seed = 1, mon = 1, net = 'phone4g', guests = 1} = {}) {
  let now = 1e6; const P = [];
  let s = seed * 7919 + 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 };
  const page = async (name, k) => {
    const g = await bootNode({role: 'h', seed: seed * 10 + k, day: false, pre: "SET.mon=1;SET.mk='b';SET.wake=0"});
    g.ev(`{const d=document;globalThis.document=new Proxy(d,{get:(t,k)=>k=='hidden'?false:k=='visibilityState'?'visible':k=='hasFocus'?()=>true:d[k],set:()=>true})}globalThis.__TM=new Map();globalThis.__tn=1;globalThis.setTimeout=(f,ms=0)=>{__TM.set(__tn,[__NOW+ms,f]);return __tn++};globalThis.clearTimeout=n=>{__TM.delete(n)};globalThis.__NOW=${now};toMenu();globalThis.__out=[];performance.now=()=>globalThis.__NOW;Net.id='page${name}xxx';Net.kind='tabs';Net.tr=m=>{__out.push(JSON.stringify(m))};ME.name='${name}';ME.dev='${name}dev';0`);
    g.name = name; g.J = q => JSON.parse(g.ev(`JSON.stringify(${q})`)); g.q = []; g.last = 0; P.push(g); return g;
  };
  /* the line: late, uneven, now and then a lost packet that holds up all behind it (in order, as TCP does) */
  const L = {on: 0};
  const deliver = () => { for (const h of P) while (h.q.length && h.q[0][0] <= now) h.ev(`Net.rx(JSON.parse(${JSON.stringify(h.q.shift()[1])}));0`) };
  const post = () => { for (let n = 0; n < 6; n++) { let any = 0; for (const g of P) for (const m of g.ev(`(()=>{const o=__out;__out=[];return o})()`)) { any = 1; for (const h of P) if (h !== g) {
    const p = L.on && PROFILES[net] && PROFILES[net][g === P[0] ? 'down' : 'up'], at = p ? Math.max(h.last, now + p.ms + rnd() * p.jit + (rnd() < p.loss * 2 ? Math.max(200, 4 * p.ms) : 0)) : now; h.last = at; h.q.push([at, m]) } } deliver(); if (!any || L.on) break } };
  const step = (each) => { now += 1000 / 30; deliver(); for (const g of P) g.ev(`globalThis.__NOW=${now};for(const [n,[t,f]] of [...__TM])if(t<=__NOW){__TM.delete(n);f()}paused=false;G.howNext=0;T0+=1/30;if(G.phase=='cut')G.ct=CUTL;if(globalThis.PRE)PRE();__aim();logic(1/30);if(globalThis.BL)BL.track();0`); post(); each && each() };
  const run = (n, each) => { for (let i = 0; i < n; i++) step(() => each && each(i)) };
  const A = await page('Ada', 0), C = guests ? await page('Cleo', 1) : null;
  A.ev(`Object.assign(SET,{mon:${mon},mk:'b',who:'none',max:12,fill:true,late:true,len:60,mode:'night',wake:0});SET.opt={...SET.opt};hostGame(0);0`);
  if (C) { C.ev(`joinCode('${A.ev('LB.code')}');0`); post() }
  A.ev(`SET.who='ai';SET.soloWho='ai';SET.cast=null;startNight();0`); post(); run(20);
  for (const g of P) { g.ev(TOOLS); if (g.ev(`G.phase`) != 'play') throw Error(g.name + ' is not in the night: ' + g.ev('G.phase')) }
  /* nobody thinks, nobody is cold, nothing burns; the host drives */
  for (const g of P) g.ev(`globalThis.LAYS={};{const f=fxHook;fxHook=e=>{if(e.type!='lay')return f(e);const h=G.ents.find(x=>x.id==e.h),r=h&&h.rig.rag;f(e);(LAYS[e.h]=LAYS[e.h]||[]).push([+G.t.toFixed(1),h?h.state:'?',r&&r.lg?+r.lg.len.toFixed(2):-1])}}0`);
  A.ev(PLACES); A.ev(KILL);
  A.ev(`for(const e of G.ents)e.ai=null;simHeld={};globalThis.DRV={};globalThis.PRE=()=>{BLN();for(const m of monsters()){const f=DRV[m.id];G.rin[m.id]=f?f(m):{...IDLE,yaw:m.look,pitch:0}}G.ents.forEach(e=>{if(!e.mon&&e.state!='dead')e.cold=0})};0`.replace('simHeld={};', ''));
  L.on = 1;
  return {A, C, P, run, step, post, L, rnd, now: () => now};
}

/* what is wrong with one body as measured: a list of [what, how much, how bad (1 = the limit)] */
export function judge(m, t) {
  const o = [], add = (n, v, lim) => { if (v > lim) o.push([n, +v.toFixed(3), v / lim]) };
  if (!m) return o;
  if (!m.wet) { add('in the air', m.gap, .05); if (t > 2) { add('held up', m.trunk, m.n > 9 ? .55 : .38); add('sits or stands', m.up, .62) } }
  add('in the ground', m.deep, .06); add('in a wall', m.wall, .06);
  if (!m.wet) add('limb up', m.limb, .3);
  add('neck', m.neck, 80); add('back', m.back, 75); add('knee', m.knee, .05); add('stretched', m.str, .08);
  return o;
}
/* the body on this page: numbers and the last frames */
export const look = (g, id) => g.J(`(()=>{const e=G.ents.find(e=>e.id==${id});if(!e||e.state!='dead'||!e.rig.rag||e.rig.rag.lost)return null;const o=BL.look(e),t=BL.T.get(e.id);if(o&&t){o.tr=max(0,...t.mv.slice(-15));o.fix=t.fix;o.fly=t.fly;o.jk=t.jk;let j=0;t.mv.slice(90).forEach(v=>j=max(j,v));o.jump=j}return o})()`);
