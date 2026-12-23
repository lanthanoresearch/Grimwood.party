// The water review views for scripts/shots-water.mjs (VIEWS=scripts/views-water-review.mjs): the shots a reviewer judges
// by eye. Rings after a dropped stone on a night pond, a pond mirroring its shore, rapids close and from mid distance,
// a ford, knee-deep in first person, a hunter running across a ford (behind and from the side), the falls, a bend.
const across = (ford, n) => `const [r,i]=__rv('ford',${ford});__runner(r,i);for(let k=0;k<${n};k++){logic(1/60);__settle(1)}`;
export default (night, dusk, SETTLE) => [
  {n: 'ring-0', t: night, set: `const P=__pond(),a=.7,x=P.x+Math.cos(a)*(P.R+3),z=P.z+Math.sin(a)*(P.R+3);__set({c:[x,Math.max(P.L,terrainH(x,z))+4.5,z],a:[P.x+Math.cos(a)*P.R*.3,P.L,P.z+Math.sin(a)*P.R*.3]});__settle(240);
     waterSplash(P.x+Math.cos(a)*(P.R*.5),P.L,P.z+Math.sin(a)*(P.R*.5),.8,0,0)`, settle: 0, frames: 6},
  {n: 'ring-1', frames: 14, settle: 0},
  {n: 'ring-2', frames: 20, settle: 0},
  {n: 'ring-3', frames: 40, settle: 0},
  {n: 'pondn', t: night, set: `const P=__pond(),a=2.4;__set(__pondView(P,a,P.R*1.15+2,1.7))`, frames: 3},
  {n: 'ponddusk', t: dusk, set: `const P=__pond(),a=2.4;__set(__pondView(P,a,P.R*1.15+2,1.7))`, frames: 3},
  {n: 'rapidc', t: night, set: `const [r,i]=__rv('rapid|chute',0);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+1.5,4,1.6,8,0))`, settle: 400, frames: 3},
  {n: 'rapidm', t: night, set: `const [r,i]=__rv('rapid|chute',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+9,22,7,10,0))`, frames: 3},
  {n: 'rapiddusk', t: dusk, set: `const [r,i]=__rv('rapid|chute',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+4,14,3,12,0))`, frames: 3},
  {n: 'ford', t: night, set: `const [r,i]=__rv('ford',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+2,6,1.7,6,0))`, settle: 400, frames: 3},
  {n: 'fpknee', t: night, set: `const [r,i]=__rv('ford',0);const R=RIVERS[r],v=__vw(r,i,0,3,0,5,0);waterSample(v.c[0],v.c[2],WQs,1);v.c[1]=R.L[i]-Math.max(WQs.d||.5,.3)+1.62;v.a[1]-=1.2;__set(v);
     window.__fp=[v.c[0],v.c[2]]`, frames: 8, each: `const f=window.__fp;waterDisturb(f[0]+.3,f[1]+.4,.5,.3)`},
  {n: 'wade-a', t: night, set: across(0, 100) + `;__follow(3.6,2.1,.6)`, settle: 0, frames: 2, each: `logic(1/60);__follow(3.6,2.1,.6)`},
  {n: 'wade-side', t: night, set: across(1, 110) + `;const e=G.me,R=RIVERS[r],tx=R.TX[i],tz=R.TZ[i];__set({c:[e.pos[0]-tx*5,e.pos[1]+1.5,e.pos[2]-tz*5],a:[e.pos[0],e.pos[1]+.3,e.pos[2]]})`, settle: 0, frames: 2, each: `logic(1/60)`},
  {n: 'fallsnear', t: night, set: `const F=FALLS.parts[0],l=F.lip,d=F.dir;__set({c:[l[0]+d[0]*16-d[1]*6,l[1]-4,l[2]+d[1]*16+d[0]*6],a:[l[0]+d[0]*2,l[1]-8,l[2]+d[1]*2]})`, frames: 3},
  {n: 'fallsfront', t: night, set: `const F=FALLS.parts[0],l=F.lip,d=F.dir;__set({c:[l[0]+d[0]*38-d[1]*12,l[1]-12,l[2]+d[1]*38+d[0]*12],a:[l[0]+d[0]*4,l[1]-20,l[2]+d[1]*4]})`, frames: 3},
  /* a sharp bend from high on its outer bank, looking across at the eddy on the inside */
  {n: 'bend', t: night, set: `const [r,i]=__bend();const R=RIVERS[r],s=R.K[i]>0?-1:1,v=__vw(r,i,s*((s>0?R.WL[i]:R.WR[i])+3),0,7,0,-s*R.HC[i]);__set(v)`, frames: 3},
  {n: 'torch', t: night, set: `const [r,i]=__rv('pool|run',2);const R=RIVERS[r],x=R.X[i]+(-R.TZ[i])*(R.WL[i]+1.2),z=R.Z[i]+R.TX[i]*(R.WL[i]+1.2);
     PLIGHTS.push({fire:1,x,z,y:terrainH(x,z),id:9999});__set(__vw(r,i,-R.WR[i]-3,-10,1.7,2,R.WL[i]))`, frames: 3},
];
