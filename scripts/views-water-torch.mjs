// Water at night by torchlight (VIEWS=scripts/views-water-torch.mjs for scripts/shots-water.mjs): what the water round 2
// review judges. A hunter's torch (a light like the one 85-fx gives a held torch) stands at the bank or in the hand:
// a ford and a rapid close by, a stone dropped into a ford and into a pond (rings over 4 frames), a hunter wading a ford
// with a torch (the V wake), the rapid from mid distance in moonlight, the bend eddies, the falls.
// __torch(x,y,z) puts the torch light there (one at a time); __notorch() removes it.
const torchAt = (lat, back, up = 1.3) => `{const R=RIVERS[r],k=Math.max(0,i-Math.round(${back}/RSTEP)),nx=-R.TZ[k],nz=R.TX[k],x=R.X[k]+nx*(${lat}),z=R.Z[k]+nz*(${lat});__torch(x,Math.max(terrainH(x,z),R.L[k])+${up},z)}`;
const stone = (lat, ahead) => `{const R=RIVERS[r],k=Math.min(R.n-1,i+Math.round(${ahead}/RSTEP)),x=R.X[k]-R.TZ[k]*(${lat}),z=R.Z[k]+R.TX[k]*(${lat});waterSplash(x,R.L[k],z,.7,0,0)}`;
export default (night, dusk) => [
  {n: 'ford-torch', t: night, set: `const [r,i]=__rv('ford',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+2,6,1.7,6,0));${torchAt('R.WL[i]+.6', 3)}`, settle: 400, frames: 3},
  {n: 'ford-stone-0', t: night, set: `const [r,i]=__rv('ford',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+2,6,1.7,6,0));${torchAt('R.WL[i]+.6', 3)};__settle(300);${stone(0, 1)}`, settle: 0, frames: 8},
  {n: 'ford-stone-1', frames: 16, settle: 0},
  {n: 'ford-stone-2', frames: 30, settle: 0},
  {n: 'rapid-torch', t: night, set: `const [r,i]=__rv('rapid|chute',0);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+1.5,4,1.6,8,0));${torchAt('R.WL[i]+.4', 2)}`, settle: 400, frames: 3},
  {n: 'rapid-moon', t: night, pre: `__notorch()`, set: `const [r,i]=__rv('rapid|chute',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+9,22,7,10,0))`, frames: 3},
  {n: 'rapid-dusk', t: dusk, set: `const [r,i]=__rv('rapid|chute',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+4,14,3,12,0))`, frames: 3},
  {n: 'pond-stone-0', t: night, set: `const P=__pond(),a=.7,x=P.x+Math.cos(a)*(P.R+3),z=P.z+Math.sin(a)*(P.R+3);__set({c:[x,Math.max(P.L,terrainH(x,z))+2.2,z],a:[P.x+Math.cos(a)*P.R*.4,P.L,P.z+Math.sin(a)*P.R*.4]});
     __torch(P.x+Math.cos(a)*(P.R+1),Math.max(P.L,terrainH(P.x+Math.cos(a)*(P.R+1),P.z+Math.sin(a)*(P.R+1)))+1.2,P.z+Math.sin(a)*(P.R+1));__settle(240);
     waterSplash(P.x+Math.cos(a)*(P.R*.7),P.L,P.z+Math.sin(a)*(P.R*.7),.7,0,0)`, settle: 0, frames: 8},
  {n: 'pond-stone-1', frames: 16, settle: 0},
  {n: 'pond-stone-2', frames: 30, settle: 0},
  {n: 'wade-torch', t: night, set: `const [r,i]=__rv('ford',0);__runner(r,i);for(let k=0;k<100;k++){logic(1/60);__settle(1)}__follow(3.6,2.1,.6);__torch(...G.me.pos.map((v,j)=>v+(j==1?1.4:0)))`, settle: 0, frames: 2, each: `logic(1/60);__follow(3.6,2.1,.6);__torch(G.me.pos[0],G.me.pos[1]+1.4,G.me.pos[2])`},
  {n: 'wade-side', frames: 2, settle: 0, each: `logic(1/60);const e=G.me;__set({c:[e.pos[0]+Math.cos(IN.yaw)*4.5,e.pos[1]+1.6,e.pos[2]-Math.sin(IN.yaw)*4.5],a:[e.pos[0],e.pos[1]+.2,e.pos[2]]});__torch(e.pos[0],e.pos[1]+1.4,e.pos[2])`},
  {n: 'bend', t: night, pre: `__notorch()`, set: `const [r,i]=__bend();const R=RIVERS[r],s=R.K[i]>0?-1:1,v=__vw(r,i,s*((s>0?R.WL[i]:R.WR[i])+3),0,7,0,-s*R.HC[i]);__set(v)`, frames: 3},
  {n: 'falls', t: night, set: `const F=FALLS.parts[0],l=F.lip,d=F.dir;__set({c:[l[0]+d[0]*16-d[1]*6,l[1]-4,l[2]+d[1]*16+d[0]*6],a:[l[0]+d[0]*2,l[1]-8,l[2]+d[1]*2]})`, frames: 3},
];
