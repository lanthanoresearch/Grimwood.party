// A person crawling at things, for test-crawl-things (and for looking at one case closely): the whole game in Node, one person,
// one thing (or two) put down on open ground, and the drawn skin and clothes measured against what stands there.
import {bootNode} from './lib-node-game.mjs';
import {skin, hangOf} from './lib-body-raster.mjs';
import {LOOK_JS, BODIES, apOf, morphW} from './lib-cloth.mjs';

/* the things: a case is {T: trees [[u,w,r]], R: rocks [[u,w,kx,ky,kz,sunk]], S: stumps [[u,w,s,h]], L: logs [[u,w,length,r,turn]], P: props [[kind,u,w,yaw]]} */
const PARTS = 'hips waist chest neck head armL foreL handL armR foreR handR thighL shinL footL thighR shinR footR jaw'.split(' ');
export async function crawlLab({seed = 5} = {}) {
  const g = await bootNode({role: 'h', seed}); await g.E('window.__FIT=1;0'); await g.E(LOOK_JS);
  const HU = await g.E('({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,idx:HUM.cpu.idx,lods:HUM.lods,T:COV_T})');
  const HG = await g.E('({H:HANG,J:HJ,hand:[handEnd("L"),handEnd("R")],thumb:[thumbEnd("L"),thumbEnd("R")]})');
  g.ev(`window.me=G.me;G.ents=[me];G.items=[];window.lab=null;window.wild=0;SET.mon=0;
  {const T=treesNear,Sd=solids,Pp=propsAt,Sa=sapsNear,Ss=structAt,cp=spanCollide;const empty={rocks:[],logs:[],limbs:[],br:[],trees:[],props:[]};
   treesNear=(x,z,f)=>{if(wild)return T(x,z,f);if(lab)for(const t of lab.trees)if(hypot(t.x-x,t.z-z)<5)f(t)};solids=(x,z,R,f)=>{if(wild)return Sd(x,z,R,f);f(lab||empty)};
   propsAt=(x,z)=>wild?Pp(x,z):lab?lab.props:[];sapsNear=(x,z,f)=>{if(wild)Sa(x,z,f)}}
  /* open places: how much the ground rises over a metre there */
  window.spotOf=(lo,hi)=>{for(let i=0;i<9000;i++){const x=(i*37%500)-250,z=(i*91%500)-250;if(structNear(x,z,18)||waterAt(x,z)!=null||spNear(x,z,9)||natNear(x,z,9)||rimDist(x,z)>-20)continue;const h=terrainH(x,z),d=(a,b)=>terrainH(x+a,z+b)-h;let gx=(d(1,0)-d(-1,0))/2,gz=(d(0,1)-d(0,-1))/2,s=hypot(gx,gz);if(s<lo||s>hi)continue;let q=1;for(let a=0;a<6.28&&q;a+=.52)for(const r of[1,2,3])if(abs(d(sin(a)*r,cos(a)*r)-(gx*sin(a)+gz*cos(a))*r)>.07*r||waterAt(x+sin(a)*r,z+cos(a)*r)!=null){q=0;break}if(q)return{x,z,up:atan2(gx,gz),s}}return null};
  /* put a case down with its front toward yaw: u to the left, w ahead */
  window.setLab=(sp,yaw,C)=>{const at=(u,w)=>[sp.x+cos(yaw)*u+sin(yaw)*w,sp.z-sin(yaw)*u+cos(yaw)*w],L={trees:[],rocks:[],logs:[],limbs:[],br:[],props:[]};
   for(const[u,w,r]of C.T||[]){const[x,z]=at(u,w);L.trees.push({x,z,y:terrainH(x,z),r,H:14,sp:0,i:1,j:1})}
   for(const[u,w,a,b,c,sk,yw=.4]of C.R||[]){const[x,z]=at(u,w);L.rocks.push({x,z,y:terrainH(x,z)-b*sk,k:[a,b,c],yaw:yw,v:0,c:cos(yw),s:sin(yw)})}
   for(const[u,w,s,h]of C.S||[]){const[x,z]=at(u,w);L.rocks.push({x,z,y:terrainH(x,z),k:[s,h,s],yaw:1,v:3,c:1,s:0,st:1})}
   for(const[u,w,l,r,t,up=0]of C.L||[]){const[x,z]=at(u,w),y=yaw+t,dx=sin(y)*l/2,dz=cos(y)*l/2,ya=terrainH(x-dx,z-dz)+r*.62,yb=terrainH(x+dx,z+dz)+r*.62,ym=terrainH(x,z)+r*.4,lift=max(0,ym-(ya+yb)/2)+up;L.logs.push({x,z,l,r,yaw:y,a:[x-dx,ya+lift,z-dz],b:[x+dx,yb+lift,z+dz]})}
   for(const[k,u,w,t]of C.P||[]){const[x,z]=at(u,w),y=yaw+t;L.props.push({k,x,z,yaw:y,c:cos(y),s:sin(y),y:terrainH(x,z)-.02,id:1,mk:k})}
   L.clogs=L.logs;return lab=L};
  window.putMe=(x,z,yaw,st)=>{Object.assign(me,{state:st==3?'crawl':'ok',st:0,life:100,vel:[0,0,0],wv:[0,0],dz:0,bal:0,getup:0,stum:0,dis:0,en:100,tv:0,turn:false,prone:st==2,pr0:st==2,crouch:false,gdn:0,inT:null,und:0,seat:null,ground:true,anim:null,act:null,use:null,tool:null,lt:null,wsw:0,wL:null,lieU:st?1:0,lieS:st?{u:1}:null,limb:st==3?[1,1,0,1]:[1,1,1,1],cut:[0,0,0,0],wound:[0,0,0,0],bmp:0,crT:0,pos:[x,surf(x,z,terrainH(x,z)+.2),z],yaw,look:yaw,pitch:0});TR={};me.rig=new Rig(false);me.rig.first=1;refreshHold(me)};
  window.goF=(n,I)=>{const dt=I.dt||1/30,o=[];for(let i=0;i<n;i++){me.life=100;me.en=100;me.gore=0;G.t=30;G.winner=null;G.phase='play';T0+=dt;const yaw=typeof I.yaw=='function'?I.yaw(i):I.yaw??me.look;const m=I.go==null?[0,0]:[sin(I.go),cos(I.go)];
    simStep(dt,{[me.id]:{...IDLE,yaw,pitch:0,mx:m[0],mz:m[1],stance:me.state=='crawl'?0:I.st??2,fp:I.fp||0}});me.rig.update(me,dt,surf);track();if(!I.every||i%I.every==I.every-1)o.push(snapMe())}return o};
  /* the unrest of the joints: the most any changes its speed in a frame, seen from the body (m), and how far body and view shake on the spot */
  window.TR={};window.track=()=>{const W=me.rig.w,q={};for(const k of['hea','che','elL','elR','wrL','wrR','knL','knR','anL','anR'])q[k]=sub(W[k],me.pos);const A=TR.a,B=TR.b;if(A&&B)for(const k in q){const d=hypot(...[0,1,2].map(i=>q[k][i]-2*B[k][i]+A[k][i]));if(d>(TR.m||0)){TR.m=d;TR.k=k;TR.f=TR.n}}TR.a=B;TR.b=q;TR.n=(TR.n||0)+1;(TR.p||(TR.p=[])).push([...me.pos,me.yaw])};
  window.snapMe=()=>{const W=me.rig.w,J={};for(const k in W)if(Array.isArray(W[k])&&W[k].length==3)J[k]=[...W[k]];return{B:Float32Array.from(me.rig.B),J,pos:[...me.pos],yaw:me.yaw,v:hypot(me.vel[0],me.vel[2]),pr:me.prone?1:0,st:me.state,gr:[...hangGround(me.rig)]}};0`);
  const looks = {};
  async function look(bn, A = {}) {
    const key = bn + JSON.stringify(A); if (looks[key]) return looks[key];
    const ap = await apOf(g, BODIES.find(b => b[0] == bn)[1], A), L = await g.E(`__look(cleanAp(${JSON.stringify(ap)}),0)`), mw = await morphW(g, ap), n = HU.n, tuck = new Float32Array(n);
    if (L.c) for (let i = 0; i < n; i++) tuck[i] = L.c.V[i * 4] / 255 * HU.T;
    const lods = L.c ? L.lods : HU.lods, bix = (L.c ? L.c.ix : HU.idx).subarray(lods[1][0], lods[1][0] + lods[1][1]);
    const M = [{m: HU, ix: bix, tuck}]; if (L.o) M.push({m: {...L.o, n: L.o.u8.length / 44}, ix: L.o.idx, hang: 1});
    const I = new Float32Array(16 * 40); for (let b = 0; b < 40; b++) I[b * 16] = I[b * 16 + 5] = I[b * 16 + 10] = I[b * 16 + 15] = 1;
    for (const q of M) {   /* the points used, and the edges with their resting length */
      const used = new Set(q.ix), E = new Set(), P = skin(q.m, I, mw, q.tuck || null, null).P; q.pts = [...used]; q.e = [];
      for (let t = 0; t < q.ix.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const i = q.ix[t + a], j = q.ix[t + b], k = i < j ? i * 1e6 + j : j * 1e6 + i; if (E.has(k)) continue; E.add(k); q.e.push([i, j, Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2])]) }
    }
    return looks[key] = {ap, mw, M, size: await g.E(`sizeOf({ap:${JSON.stringify(ap)}})`)};
  }
  const wear = (Lk) => g.E(`me.ap=${JSON.stringify(Lk.ap)};0`);
  /* the skin and clothes as drawn in one snapshot */
  const drawn = (Lk, s) => Lk.M.map(q => skin(q.m, Float32Array.from(s.B), Lk.mw, q.tuck || null, q.hang ? hangOf(HG, s.gr) : null).P);
  /* how deep a point is in what stands there (metres; 0: outside) */
  g.ev(`window.deepIn=(L,p)=>{let m=0,w='';const hit=(d,n)=>{if(d>m){m=d;w=n}};
   for(const t of L.trees)hit(t.r-hypot(p[0]-t.x,p[2]-t.z),'trunk');
   for(const r of L.rocks){const dx=p[0]-r.x,dz=p[2]-r.z;if(r.st){const h=p[1]-r.y,t=max(0,(h/r.k[1]+.5)/1.45),a=atan2(dz,dx),top=.95*r.k[1];if(h<top)hit(min(top-h,r.k[0]*(.8*(1+.5*exp(-t*5)*(1+.8*max(0,sin(a*5)))+.05*sin(a*4)))-hypot(dx,dz)),'stump')}
    else{const u=(dx*r.c-dz*r.s)/r.k[0],v=(dx*r.s+dz*r.c)/r.k[2],y=(p[1]-r.y)/r.k[1],q=hypot(u,v,y);if(q<.9)hit((.9-q)*min(r.k[0],r.k[2],r.k[1])*1,'rock')}}
   for(const l of L.logs){const ab=sub(l.b,l.a),t=clamp(dot(sub(p,l.a),ab)/dot(ab,ab)),R=l.r*(1-.25*t);if(t>0&&t<1)hit(min(R-len(sub(p,madd(l.a,ab,t))),min(t,1-t)*l.l),'log')}
   for(const P of L.props){const[u,w]=pL(P,p[0],p[2]),Y=propY(P,u,w);for(const c of carCol(P)){if(Array.isArray(c)){const y=p[1]-Y;if(y>c[4]||c[7]&&y<c[7]||c[5]==2)continue;hit(min(c[2]-abs(u-c[0]),c[3]-abs(w-c[1]),c[4]-y,c[7]?y-c[7]:9),P.k)}else if(p[1]-Y<q_(c))hit(c.r-hypot(u-c.c[0],w-c.c[1]),P.k)}}
   return[m,w]};window.q_=c=>c.top;0`);
  const deepF = g.ev('deepIn');
  /* one snapshot: [deepest point, in what, on what (0 skin 1 clothes)], the longest an edge is pulled beyond its resting length, how many edges are pulled more than 5 cm */
  function measure(Lk, s, lab, near = true) {
    const PP = drawn(Lk, s), o = {deep: 0, in: '', on: 0, n: 0, pull: 0, pulled: 0, by: {}};
    Lk.M.forEach((q, k) => {
      const P = PP[k]; if (near && lab) for (const i of q.pts) { const d = deepF(lab, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); if (d[0] > .02) o.n++; if (d[0] > o.deep) { o.deep = d[0]; o.in = d[1]; o.on = k; o.at = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; o.i = i } if (d[0] > .03) { const w = q.m.u8, b = PARTS[w[i * 44 + 24]] || 'x'; o.by[b] = Math.max(o.by[b] || 0, d[0]) } }
      for (const [a, b, l] of q.e) { const d = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) / Lk.size - l; if (d > o.pull) { o.pull = d; o.pon = k } if (d > .05) o.pulled++ }
    });
    return o;
  }
  return {g, look, wear, drawn, measure, HU, ev: g.ev, J: s => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`))};
}
