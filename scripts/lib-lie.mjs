// Deaths of every kind on every kind of ground, for test-bodies-lie.mjs (numbers) and shots-fall.mjs (pictures): the scripts
// run inside the game's own simulation (lib-node-sim). Pair i is a person (id 2+i) and a creature (id 50+i).
export const PAIRS = 8;
/* how they die: JS on h (the person) and m (its creature), both standing where they should. pre: before (then half a second runs) */
export const HOW = {
  half: {js: `tear(1)`, w: 3},
  headoff: {js: `tear(0)`},
  halfthrown: {js: `h.torn=[0,-.02,0];h.tornG=1;h.fallK=[3*f[0],1,3*f[2]];killH(h,'half',-1)`},
  halfdown: {pre: `jolt(h,1.4,[f[0],0,f[2]])`, js: `h.torn=[0,-.02,0];h.tornG=1;killH(h,'half',-1)`},
  claw: {js: `h.fallK=[2.4*f[0],.3,2.4*f[2]];h.vel=[3*f[0],1.4,3*f[2]];blowTo(h,300,m,'claw')`},
  smash: {js: `monHitH(m,h,400,[0,-1,0],.3,'smash',[...h.rig.w.che])`},
  clawrun: {pre: `run=5`, js: `monHitH(m,h,400,[f[0],0,f[2]],1.5,'claw',[...h.rig.w.che])`},
  clawcrouch: {pre: `h.crouch=true`, js: `monHitH(m,h,400,[f[0],0,f[2]],.3,'claw',[...h.rig.w.che])`},
  headless: {js: `h.headless=1;killH(h,'shot')`},
  shot: {js: `h.fallK=[0,0,0];h.vel=[1,0,.5];shotPerson(h,'torso',200,m)`},
  bled: {js: `killH(h,'bled')`},
  cold: {pre: `h.crouch=true`, js: `killH(h,'cold')`},
  oneleg: {pre: `h.limb=[1,1,0,1];h.cut=[0,0,1,0]`, js: `monHitH(m,h,400,[f[0],0,f[2]],.8,'claw',[...h.rig.w.che])`},
  nolegs: {pre: `h.limb=[1,1,0,0];h.cut=[0,0,1,1];setState(h,'crawl')`, js: `killH(h,'bledL')`},
  noarms: {pre: `h.limb=[0,0,1,1];h.cut=[1,1,0,0]`, js: `killH(h,'bledA')`},
  slammed: {pre: `hold()`, js: `h.life=1;monRelease(m,h,'slam');h.life=0;killH(h,'slam')`},
  thrown: {pre: `hold()`, js: `h.life=1;monRelease(m,h,'throw');h.life=0;killH(h,'thrown')`},
  down: {pre: `jolt(h,1.4,[f[0],0,f[2]])`, wait: 1.2, js: `killH(h,'stomp')`},
  prone: {pre: `h.prone=true`, js: `killH(h,'claw')`},
  clubbed: {js: `h.fallK=[2*f[2],.3,-2*f[0]];blowTo(h,400,m,'m_club')`},
  fell: {pre: `h.pos[1]+=5;h.vel=[1.5*f[0],0,1.5*f[2]];h.ground=false`, js: `h.vel=[1.5*f[0],-9,1.5*f[2]];killH(h,'fell')`},
  drowned: {on: ['water', 'shore'], js: `killH(h,'drowned')`},
  creature: {mon: 1, js: `hurtMon(m,1e5,null,'claw')`},
};
export const ON = ['flat', 'slope', 'rock', 'log', 'trunk', 'wall', 'room', 'shore'];
export const COMMON = `
globalThis.__pair=i=>[G.ents.find(e=>e.id==2+i),G.ents.find(e=>e.id==50+i)];
globalThis.__fresh=()=>{G.winner=null;G.phase='play';G.gibs=[];G.blood=[];FX.parts=[];for(const e of G.ents){Object.assign(e,{state:'ok',st:0,life:e.mon?e.maxLife:maxLife(e),dz:0,bal:0,daze:0,vel:[0,0,0],ground:true,gore:0,anim:null,frozen:0,deadT:0,how:null,ai:null,away:false,fallK:null,an:null,hd2:null,landed:0,tb:0,tbY:null,over:0,kst:0,land:0,stun:0,wL:null,wd:0,wsw:0,lie:null,go:null,gp:0});
  if(e.mon)Object.assign(e,{vic:null,fatal:false,charge:0,stag:0,tool:null,carry:null,tree:null});else Object.assign(e,{limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],torn:0,tornG:0,headless:0,by:null,crouch:false,prone:false,seat:null,flyT:0,esc:0,tool:null,helm:null});
  e.rig=new Rig(e.mon)}};
/* the thickness is written down here once more, on purpose: it is what a body measures, whatever the game thinks */
globalThis.__into=e=>{const w=e.rig.w;if(!w.top)w.top=add(w.hea,mul(norm(sub(w.hea,w.nec)),.2));const T=[['spi','che',.13],['che','nec',.13],...(e.headless?[]:[['hea','top',.1]])],G=['L','R'].map((S,i)=>e.limb&&!e.limb[2+i]?[]:[['hi'+S,'kn'+S,.075,.35],['kn'+S,'an'+S,.052,0]]);let m=0;
  const at=(s,n)=>Array.from({length:7},(_,i)=>mix3(w[s[0]],w[s[1]],(s[3]||0)+(1-(s[3]||0))*i/6)),pair=(a,b)=>{const A=at(a),B=at(b);let d=9;for(const x of A)for(const y of B)d=min(d,dist(x,y));m=max(m,a[2]+b[2]-d)};
  for(const l of [...G[0],...G[1]])for(const t of T)pair(t,l);for(const a of G[0])for(const b of G[1])pair(a,b);return m};
/* the body as it lies: numbers a person would judge it by */
globalThis.__lie=e=>{const w=e.rig.w,M=e.mon?1.9:1,torn=!!e.torn,g=(p,up=.3)=>surf(p[0],p[2],p[1]+up),deg=v=>round(v*57.3),pt=k=>w[k];
  const K=['pel','spi','che','nec','hea','shL','elL','wrL','haL','shR','elR','wrR','haR','hiL','knL','anL','baL','hiR','knR','anR','baR'].filter(k=>!(e.headless&&k=='hea')&&!(!e.mon&&e.limb&&['L','R'].some((S,i)=>k.endsWith(S)&&(!e.limb[i]&&/^(el|wr|ha)/.test(k)||!e.limb[2+i]&&/^(kn|an|ba)/.test(k)))));
  /* the ground's own plane under a point */
  const nrm=c=>{const E=.45,x=terrainH(c[0]+E,c[2])-terrainH(c[0]-E,c[2]),z=terrainH(c[0],c[2]+E)-terrainH(c[0],c[2]-E);return norm([-x/2/E,1,-z/2/E])};
  /* does this part touch something solid that is not the ground? */
  const by=p=>{if(g(p)-terrainH(p[0],p[2])>.1)return 1;const q=[...p];collide.low=.2;collide(q,.2*M);collide.low=undefined;return hypot(q[0]-p[0],q[2]-p[2])>.01?1:0};
  const tilt=(a,b)=>{const d=norm(sub(pt(b),pt(a)));return deg(asin(clamp(abs(dot(d,nrm(mix3(pt(a),pt(b),.5)))),0,1)))};
  const J=e.rig.J,k=e.rig.k||1,L=(a,b)=>dist(J[a],J[b])*k,legs=[];
  const lat=norm(sub(w.hiL,w.hiR));
  for(const[S,i]of[['L',2],['R',3]]){if(!e.mon&&!e.limb[i])continue;const h=pt('hi'+S),n=pt('kn'+S),a=pt('an'+S),t=sub(n,h),s=sub(a,n),lt=len(t),ls=len(s),ben=acos(clamp(dot(t,s)/lt/ls,-1,1)),ax=cross(t,s);
    legs.push({ext:dist(h,a)/(L('hiL','knL')+L('knL','anL')),bend:deg(ben),back:ben>.45?dot(norm(ax),lat):1,hip:torn?180:deg(acos(clamp(dot(norm(sub(pt('nec'),pt('pel'))),norm(t)),-1,1)))})}
  const HL=/^(pel|hi|kn|an|ba)/,parts=torn?[K.filter(q=>!HL.test(q)),K.filter(q=>HL.test(q))]:[K],cl=q=>pt(q)[1]-g(pt(q))-(e.rig.rag?e.rig.rag.rad[q]:.05)*k;
  const lean=(torn?['spi','che','nec']:['pel','che','nec']).some(q=>by(pt(q)))||K.some(q=>/^(sh|hea|el|hi)/.test(q)&&by(pt(q)));
  const o={st:e.state,tilt:tilt(torn?'spi':'pel','nec'),lean:lean?1:0,legs,
    /* the highest part over what is under it, the lowest part of each piece, the deepest */
    up:max(...K.map(q=>cl(q)))/M,upk:K.reduce((a,b)=>cl(b)>cl(a)?b:a),gap:max(...parts.map(P=>min(...P.map(cl))))/M,/* (a hand's breadth into the side of a log or a step is not under the ground) */deep:min(...K.map(q=>pt(q)[1]-min(...[[0,0],[.1,0],[-.1,0],[0,.1],[0,-.1]].flatMap(d=>[.3,.05,-.7].map(up=>g(add(pt(q),[d[0],0,d[1]]),up))))))/M,trunk:max(...['pel','che','nec'].map(cl))/M};
  if(torn&&legs.length==2){o.feet=dist(w.anL,w.anR);o.span=max(...['knL','knR','anL','anR'].map(q=>dist(pt(q),pt('pel'))))/(L('hiL','knL')+L('knL','anL'))}
  /* how deep any two parts of them are in each other (thickness of trunk, head, thighs, shins), torn halves too */
  o.into=e.mon?0:__into(e);
  const wt=waterAt(w.che[0],w.che[2]);o.wet=wt!=null&&(typeof wt=='object'?1:wt>g(w.che)+.3)?1:0;
  return o};0`;
/* where they die, and the deed */
export const PLACES = `
/* places of each kind, near and far, a few tens of metres apart */
globalThis.__spots=(kind,n)=>{const out=[],used=globalThis.__used||(globalThis.__used=[]),far=(x,z)=>used.every(q=>hypot(q[0]-x,q[1]-z)>9);
  const slope=(x,z)=>{const h=terrainH(x,z);return max(...[[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]].map(q=>abs(terrainH(x+q[0],z+q[1])-h)))/1.2};
  const clear=(x,z,R,o)=>{let k=1;solids(x,z,R+2,c=>{for(const r of c.rocks)if(r!==o&&hypot(r.x-x,r.z-z)<R+max(r.k[0],r.k[2]))k=0;for(const l of c.clogs||c.logs)if(l!==o&&spSeg(l,x,z)<R)k=0});treesNear(x,z,t=>{if(t!==o&&hypot(t.x-x,t.z-z)<R+t.r)k=0});if(kind!='wall'&&structNear(x,z,16))k=0;return k};
  const put=(x,z,yaw)=>{if(rimDist(x,z)>-14||!far(x,z))return;used.push([x,z]);out.push([x,z,yaw])};
  for(let i=0;i<30000&&out.length<n;i++){const x=(random()-.5)*420,z=(random()-.5)*420,a=random()*TAU;if(rimDist(x,z)>-14)continue;const wt=waterAt(x,z);
    if(kind=='shore'){if(wt==null){let w=0;for(let j=0;j<8;j++)if(waterAt(x+sin(j*.785)*.9,z+cos(j*.785)*.9)!=null)w++;if(w>1&&w<6&&clear(x,z,1))put(x,z,a)}continue}
    if(kind=='water'){const h=wt==null?0:(typeof wt=='number'?wt:wt.y||0)-terrainH(x,z);if(h>.9&&h<4)put(x,z,a);continue}
    if(kind=='room'){const r=REGL.find((r,j)=>r.S&&HOUSE[r.t]&&rimDist(r.x,r.z)<-30&&random()<.3);if(r){const h=HOUSE[r.t],[X,Z]=toW(r,(random()-.5)*h.w,(random()-.5)*h.l);if(out.every(o=>hypot(o[0]-X,o[1]-Z)>2.5))out.push([X,Z,a])}continue}
    if(wt!=null)continue;const s=slope(x,z);
    if(kind=='flat'){if(s<.1&&clear(x,z,1.6))put(x,z,a)}else if(kind=='slope'){if(s>.32&&s<.62&&clear(x,z,1.4))put(x,z,a)}
    else if(kind=='rock'){let b=null;solids(x,z,8,c=>{for(const r of c.rocks)if(!r.st&&r.k[1]>.22&&r.k[1]<1&&r.k[0]>.4&&hypot(r.x-x,r.z-z)<12)b=r});if(b){const q=random()*TAU,R=max(b.k[0],b.k[2])+.25;put(b.x+sin(q)*R,b.z+cos(q)*R,random()<.6?q+PI:a)}}
    else if(kind=='log'){let b=null;solids(x,z,8,c=>{for(const l of c.logs)if(l.r>.12)b=l});if(b){const t=.2+random()*.6,X=lerp(b.a[0],b.b[0],t),Z=lerp(b.a[2],b.b[2],t),n=norm([b.b[2]-b.a[2],0,b.a[0]-b.b[0]]),g=random()<.5?1:-1;put(X+n[0]*g*(b.r+.3),Z+n[2]*g*(b.r+.3),random()<.7?atan2(-n[0]*g,-n[2]*g):a)}}
    else if(kind=='trunk'){let b=null;treesNear(x,z,t=>{if(t.r>.14)b=t});if(b){const q=random()*TAU,R=b.r+.5;put(b.x+sin(q)*R,b.z+cos(q)*R,random()<.6?q+PI:a)}}
    else if(kind=='wall'){const r=REGL.find((r,j)=>r.S&&HOUSE[r.t]&&rimDist(r.x,r.z)<-30&&random()<.4);if(r){const h=HOUSE[r.t],d=random()<.5?.5:-.5,u=(random()-.5)*h.w*1.4,sd=random()<.5?1:-1,[X,Z]=random()<.5?toW(r,u,sd*(h.l+d)):toW(r,sd*(h.w+d),(random()-.5)*h.l*1.4);const q=far;used.length=used.length;if(out.every(o=>hypot(o[0]-X,o[1]-Z)>3.5)){out.push([X,Z,a])}}}
  }return out};
globalThis.__run={};
globalThis.__place=(i,[x,z,yaw])=>{const[h,m]=__pair(i),f=[sin(yaw),0,cos(yaw)];h.pos=[x,0,z];h.pos[1]=surf(x,z,terrainH(x,z)+.4);h.yaw=h.look=yaw;const q=[x-f[0]*1.55,0,z-f[2]*1.55];q[1]=surf(q[0],q[2],terrainH(q[0],q[2])+.6);m.pos=q;m.yaw=m.look=yaw};
globalThis.__do=(i,js)=>{const[h,m]=__pair(i),yaw=m.yaw,a=yaw+(random()-.5)*1.2,f=[sin(a),0,cos(a)];
  const hold=()=>{setState(m,'hold');m.vic=h.id;h.by=m.id;setState(h,'held');h.vel=[0,0,0];m.ht=1},tear=kv=>{if(m.state!='hold')hold();h.life=50;m.kvWant=kv;monFinish(m,h)};let run=0;
  eval(js);if(run)__run[h.id]=[f[0]*run,0,f[2]*run]};0`;
