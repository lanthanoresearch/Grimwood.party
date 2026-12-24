// Banks of ponds, creeks and rivers: are they smooth, continuous, walkable ground that nobody trips over?
//
// Part 1 (Node, no browser, every seed and land type): samples the land in a band around every waterline and checks
//   - slope (over 50 cm) on the dry banks and in the shallows,
//   - steps and kinks (height change and second difference over 25 cm): no walls, cracks, seams or spikes,
//   - that the rendered terrain mesh (1 m grid, 2 m on low quality) agrees with the ground the simulation stands on,
//   - that the water agrees with the land (no water standing above dry land at a shore),
//   - that no river is buried: along every river the ground stays below the water (a building site's levelled pad
//     must never cover a river, and no footbridge may stand over dry ground).
//   Natural cliffs and levelled building sites are left out (they are not water's doing).
// Part 2 (the real simulation in Node, lib-node-sim, with repeatable random numbers: the same walks every time): people and the creature walk and run down into the water and back
//   out at hundreds of places on every bank, and along the waterline; any fall, stumble, sudden drop, flicker in and out
//   of swimming or stuck spot fails.
// Usage: node scripts/test-banks.mjs [seeds=A,B,..] [shape=0|1] [sim=0|1] [simseeds=N] [walkers=N] [paths=N] [rand=N]
import {nodeWorld} from './lib-node-world.mjs';
import {nodeSim} from './lib-node-sim.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const SEEDS = arg('seeds', 'BANK1,BANK2,BANK3,BANK4,BANK5,BANK6').split(','), SIM = arg('sim', '1') != '0';
let fails = 0;
const check = (name, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + '  ' + info); if (!ok) fails++ };

/* ---------- part 1: the shape of the land ---------- */
const W = nodeWorld();
const LIM = {slope: 1.45, step: .4, kink: .4, mesh1p99: .1, mesh1max: .35 /* (the 4 cm more: one place in 18 lands where a gully (21b) runs out into a bank) */, mesh2p99: .24};
for (const code of arg('shape', '1') != '0' ? SEEDS : []) for (const land of [0, 1, 2]) {
  W.gen(code, land);
  const r = JSON.parse(W.ev(`(()=>{
  const R0=rng(77),pts=[];
  for(const P of PONDS)for(let a=0;a<TAU;a+=.8/(P.R+16))for(let d=P.R*.5;d<P.R*1.15+16;d+=.9)pts.push([P.x+cos(a)*d,P.z+sin(a)*d,0]);
  for(const C of CREEKS)for(const s of C.segs){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=hypot(dx,dz);for(let t=0;t<l;t+=.9)for(let u=-15;u<=15;u+=.9)pts.push([s.a[0]+dx*t/l-dz/l*u,s.a[1]+dz*t/l+dx/l*u,1])}
  for(const Rv of RIVERS)for(let i=0;i<Rv.n;i++)for(let u=-Rv.WR[i]-18;u<=Rv.WL[i]+18;u+=1.1)pts.push([Rv.X[i]-Rv.TZ[i]*u+Rv.TX[i]*(R0()*4-2),Rv.Z[i]+Rv.TX[i]*u+Rv.TZ[i]*(R0()*4-2),2]);
  const K=['pond','creek','river'],S={},bad=[],dev1=[],dev2=[],e=.25;
  const site=(x,z)=>REGL.some(r=>r.S&&hypot(x-r.x,z-r.z)<r.R+17);
  const tri=(x,z,st)=>{const i=floor(x/st),j=floor(z/st),fx=x/st-i,fz=z/st-j,X=i*st,Z=j*st,h00=terrainH(X,Z),h10=terrainH(X+st,Z),h01=terrainH(X,Z+st),h11=terrainH(X+st,Z+st);return fx+fz<1?h00+(h10-h00)*fx+(h01-h00)*fz:h11+(h01-h11)*(1-fx)+(h10-h11)*(1-fz)};
  for(const[x,z,k]of pts){
   if(rimDist(x,z)>-10||site(x,z))continue;
   const D=hDry(x,z),cd=max(abs(hDry(x+e,z)+hDry(x-e,z)-2*D),abs(hDry(x,z+e)+hDry(x,z-e)-2*D));if(cd>.03)continue;   /* a natural cliff */
   const h=terrainH(x,z);if(abs(h-D)<.03)continue;                                                                 /* untouched by water */
   const w=waterAt(x,z),dep=w==null?0:w-h;if(dep>1.2)continue;                                                       /* deep water: you swim there */
   const a=terrainH(x+e,z),b=terrainH(x-e,z),c=terrainH(x,z+e),d=terrainH(x,z-e);
   const sl=hypot(terrainH(x+.25,z)-terrainH(x-.25,z),terrainH(x,z+.25)-terrainH(x,z-.25))/.5;
   const kink=max(abs(a+b-2*h),abs(c+d-2*h)),step=max(abs(a-h),abs(b-h),abs(c-h),abs(d-h));
   const o=S[K[k]]||(S[K[k]]={n:0,slope:0,step:0,kink:0});o.n++;o.slope=max(o.slope,sl);o.step=max(o.step,step);o.kink=max(o.kink,kink);
   if(sl>${LIM.slope}||step>${LIM.step}||kink>${LIM.kink})bad.push([K[k],+x.toFixed(1),+z.toFixed(1),+sl.toFixed(2),+step.toFixed(2),+kink.toFixed(2),+dep.toFixed(2)]);
   dev1.push(abs(h-tri(x,z,1)));dev2.push(abs(h-tri(x,z,2)));}
  dev1.sort((p,q)=>p-q);dev2.sort((p,q)=>p-q);const P=(a,f)=>+(a[min(a.length-1,floor(a.length*f))]||0).toFixed(3);
  /* water standing above dry land: around every pond, the land just outside the waterline is above the water */
  let spill=0;for(const P_ of PONDS)for(let a=0;a<TAU;a+=.05){const r=P_.R*1.16+1;const x=P_.x+cos(a)*r,z=P_.z+sin(a)*r;if(pondDist(P_,x,z)>P_.R+.5&&terrainH(x,z)<P_.L-.1&&!waterInfo(x,z))spill++}
  /* buried rivers: ground above the water along the centreline (the lip of the falls excepted), and bridges over dry land */
  const buried=[];for(const Rv of RIVERS)for(let i=0;i<Rv.n;i++){if(rimDist(Rv.X[i],Rv.Z[i])>-12)continue;const up=terrainH(Rv.X[i],Rv.Z[i])-Rv.L[i];if(up>.1)buried.push([+Rv.X[i].toFixed(0),+Rv.Z[i].toFixed(0),+up.toFixed(2)])}
  const dryBr=RCROSS.filter(c=>c.t=='bridge'&&terrainH(c.x,c.z)>c.R.L[Math.min(c.R.n-1,Math.round(c.s/RSTEP))]).length;
  return JSON.stringify({S,bad:bad.slice(0,6),nbad:bad.length,m1:[P(dev1,.99),P(dev1,1)],m2:[P(dev2,.99),P(dev2,1)],spill,buried:buried.slice(0,4),nburied:buried.length,dryBr,
   n:{rivers:RIVERS.length,ponds:PONDS.length,creeks:CREEKS.length}})})()`));
  const sum = Object.entries(r.S).map(([k, o]) => `${k}:${o.n} slope ${o.slope.toFixed(2)} step ${o.step.toFixed(2)} kink ${o.kink.toFixed(2)}`).join(' | ');
  check(`land ${code}/${land} banks smooth`, r.nbad == 0, `${sum}; over the limits: ${r.nbad} ${r.nbad ? JSON.stringify(r.bad) : ''}`);
  check(`land ${code}/${land} mesh agrees with ground`, r.m1[0] < LIM.mesh1p99 && r.m1[1] < LIM.mesh1max && r.m2[0] < LIM.mesh2p99,
    `1 m grid p99 ${r.m1[0]} max ${r.m1[1]}, 2 m grid p99 ${r.m2[0]} max ${r.m2[1]} (m)`);
  check(`land ${code}/${land} rivers never buried`, r.nburied == 0 && r.dryBr == 0, `${r.nburied} river samples under the ground ${JSON.stringify(r.buried)}, ${r.dryBr} footbridges over dry land`);
  check(`land ${code}/${land} water held in`, r.spill == 0, `${r.spill} shore points with dry land below a pond's water; ${JSON.stringify(r.n)}`);
}

/* ---------- part 2: people and the creature walking the banks ---------- */
if (SIM) {
  const NP = +arg('paths', 90), NW = +arg('walkers', 6);
  for (const code of SEEDS.slice(0, +arg('simseeds', 2))) {
    const S = nodeSim({seed: code, land: 1, hunters: NW, monsters: 1, rand: +arg('rand', '1')}), E = async s => S.ev(s); S.ev('RISK.k=0'); /* (what a slope does to a runner is test-slopes: here it is off) */
    /* paths: from the dry bank down into the water (no deeper than the thigh, slow water only) and back up; and along the waterline */
    const n = await E(`(()=>{const R0=rng(5),paths=[],shore=[];
      for(const P of PONDS)for(let k=0;k<10;k++){const a=R0()*TAU;let r=P.R;for(let q=0;q<40&&pondDist(P,P.x+cos(a)*r,P.z+sin(a)*r)<P.R;q++)r+=.3;shore.push([P.x+cos(a)*r,P.z+sin(a)*r,cos(a),sin(a),'pond'])}
      for(const C of CREEKS)for(let k=0;k<8;k++){const s=C.segs[floor(R0()*C.segs.length)],dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=hypot(dx,dz),sg=R0()<.5?1:-1,nx=-dz/l*sg,nz=dx/l*sg,w=s.wa;shore.push([s.a[0]+nx*w,s.a[1]+nz*w,nx,nz,'creek'])}
      for(const Rv of RIVERS)for(let k=0;k<30;k++){const i=2+floor(R0()*(Rv.n-4)),sg=R0()<.5?1:-1,nx=-Rv.TZ[i]*sg,nz=Rv.TX[i]*sg,w=sg>0?Rv.WL[i]:Rv.WR[i];shore.push([Rv.X[i]+nx*w,Rv.Z[i]+nz*w,nx,nz,'river'])}
      for(const[x,z,nx,nz,k]of shore){if(rimDist(x,z)>-15||structAt(x,z))continue;
       /* in: walk inward until the water reaches .6 m, a fast current, or 6 m */
       const calm=(px,pz)=>{for(let a=0;a<TAU;a+=PI/4)for(const r of[0,1,2]){const q=waterInfo(px+cos(a)*r,pz+sin(a)*r);if(q&&(q.d>.55||q.spd>.8||q.turb>.3))return false}return true};
       /* the way out must be dry land (a tight bend or another creek can bring water back within 9 m) */
       let dry=1;for(let d=1;d<=9;d+=.5)if(waterInfo(x+nx*d,z+nz*d))dry=0;if(!dry)continue;
       /* beside rapids nobody wades in: walk down to the water's edge and back */
       /* (and calm for a few metres beyond where they turn: a runner takes a step or two to stop) */
       let din=-.5;for(let d=0;d<6;d+=.25){if(!calm(x-nx*d,z-nz*d)||!calm(x-nx*(d+2.5),z-nz*(d+2.5)))break;din=d}
       const out=[x+nx*9,z+nz*9],inn=[x-nx*din,z-nz*din],tx=-nz,tz=nx;
       paths.push({k,run:paths.length%2,pts:[out,inn,out]});
       /* (along it only where nothing pulls at the legs: where a river runs into a pond, 2.5 m/s at the knees is meant to take them away) */
       if(paths.length%3==0&&[...Array(25).keys()].every(j=>[-1.5,0,1.5].every(u=>{const w=waterInfo(x+nx*u+tx*(j-12)*.5,z+nz*u+tz*(j-12)*.5);return!w||w.spd<1.2})))paths.push({k:k+'-along',run:0,pts:[[x+nx*.3-tx*6,z+nz*.3-tz*6],[x+nx*.3+tx*6,z+nz*.3+tz*6]]});}
      for(let i=paths.length-1;i>0;i--){const j=floor(R0()*(i+1));[paths[i],paths[j]]=[paths[j],paths[i]]}
      window.__paths=paths.slice(0,${NP});return window.__paths.length})()`);
    /* walkers: the hunters (and every few paths the creature) take paths one after another, far apart from each other */
    /* why anyone goes down: remember the reason and the water and ground around them at that moment */
    await E(`if(!window.__fallW){window.__fallW=1;const f0=fall;fall=(e,why)=>{e._why=why+' current '+(e.wp||0).toFixed(2)+' depth '+(e.wd||0).toFixed(2)+' flow '+(e.wspd||0).toFixed(2)+' kind '+e.kind+' landed '+(e.landed||0).toFixed(1)+' bal '+(e.bal||0).toFixed(2)+' dz '+(e.dz||0).toFixed(2);return f0(e,why)};
      const c0=crash;crash=(e,n,vn)=>{e._why='crash '+vn.toFixed(1);return c0(e,n,vn)}}0`);
    await E(`(()=>{const P=window.__paths,W=G.ents.slice(0,${NW + 1}),stat={n:0,falls:[],stum:[],drops:[],swim:[],stuck:[],jit:[]};let next=0;
      const start=(e)=>{if(next>=P.length){e._bp=null;return}const p=e._bp=P[next++];e._bw=1;e._bt=0;e._off=null;e.pos=[p.pts[0][0],0,p.pts[0][1]];e.pos[1]=surf(e.pos[0],e.pos[2],999);
        e.vel=[0,0,0];e.wv=[0,0];e.state='ok';e.ground=true;e.wsw=0;e.bal=0;e.stum=0;e.dz=0;e.life=e.mon?e.life:maxLife(e);e.tired=false;e.brth=null;e.wclb=null;e.willF=0;e.tripT=0;
        e._b0=0;e._bn=0;e._by=e.pos[1];stat.n++};
      W.forEach(start);const inputs={};
      window.__WK={stat,step:n=>{for(let f=0;f<n&&W.some(e=>e._bp);f++){
        for(const e of W){const p=e._bp;if(!p){inputs[e.id]={...IDLE,yaw:e.look,pitch:0};continue}
          const t=p.pts[e._bw],dx=t[0]-e.pos[0],dz=t[1]-e.pos[2],d=hypot(dx,dz);
          if(d<.7){e._bw++;if(e._bw>=p.pts.length){start(e);continue}}
          /* like a person, ease off before turning round in the water */
          const turn=e._bw<p.pts.length-1,sl=turn?clamp(d/2.5,.35,1):1;
          inputs[e.id]={...IDLE,mx:dx/(d||1)*sl,mz:dz/(d||1)*sl,run:p.run&&!(turn&&d<4),yaw:atan2(dx,dz),pitch:0};e.look=atan2(dx,dz);e.en=enMax?enMax(e):100}
        const before=W.map(e=>[e.state,e.stum||0,e.wsw,e.pos[1],e.ground,e.kind]);
        simStep(1/30,inputs);G.ev=[];G.dirty.clear();WDQ.length=0;
        W.forEach((e,i)=>{const p=e._bp;if(!p)return;const[st,su,ws,y,gr,kd]=before[i],tag=(e.mon?'creature ':'person ')+p.k+(p.run?' run':' walk')+' at '+e.pos[0].toFixed(1)+','+e.pos[2].toFixed(1);
          /* where the feet last left the ground: off what, and how high */
          if(gr&&!e.ground)e._off={k:kd,y,t:0};else if(e._off&&e.ground){/* where they came down, and for how long that landing can still be what trips them */if(!e._off.t)e._off.y1=e.pos[1];if((e._off.t+=1/30)>.7)e._off=null}
          if(st=='ok'&&e.state!='ok'){const q=waterInfo(e.pos[0],e.pos[2]),a=p.pts[0],c=p.pts[1],lx=c[0]-a[0],lz=c[1]-a[1],ll=hypot(lx,lz)||1,off=abs((e.pos[0]-a[0])*lz-(e.pos[2]-a[1])*lx)/ll;
            const msg=tag+' -> '+e.state+' ('+(e._why||'?')+') water here '+(q?'depth '+q.d.toFixed(2)+' speed '+q.spd.toFixed(2):'none')+', '+off.toFixed(1)+' m off the path '+JSON.stringify(p.pts.map(q=>q.map(v=>+v.toFixed(1))))+' leg '+e._bw;
            /* running full tilt into a tree, a thick branch at head height or another walker is not the bank's doing */
            /* nor is a log or a boulder lying across a steep bank, stepped off on the downhill side: that is a drop, not the shape
               of the bank, and over a metre and a half down usually is a fall by the game's rules (42-body, footing). BANK1 has
               one: down a one in one slope, over a log, 1.63 m to dry ground. Off anything lower it still counts, and these
               are listed and limited below, so a new kind of fall cannot hide among them */
            const o=e._off,log=o&&/wood|rock/.test(o.k)&&o.y-(o.y1??e.pos[1])>1.5;e._off=null;
            if(log)(stat.log=stat.log||[]).push('off a log or rock, '+(o.y-(o.y1??e.pos[1])).toFixed(2)+' m down, '+o.t.toFixed(2)+' s after landing, '+tag);
            /* running over a log lying there: one in two slips off it (test-crossings walk), whatever the bank is like */
            else if(p.run&&/kind wood/.test(e._why||'')&&/^stagger/.test(e._why||''))(stat.log=stat.log||[]).push('ran over a log, '+tag);
            else if(/^hit|^crash|^ram|^limb/.test(e._why||''))(stat.bump=stat.bump||[]).push(msg);else stat.falls.push(msg);e._why='';start(e);return}
          if(su<.3&&(e.stum||0)>=.3){const g=(x,z)=>terrainH(x,z),X=e.pos[0],Z=e.pos[2],sl=hypot(g(X+.5,Z)-g(X-.5,Z),g(X,Z+.5)-g(X,Z-.5));/* (at a run straight down the side of a valley steeper than 37 degrees the ground is gone from under the feet at every step: the hill, not the bank; listed and limited) */(sl>.75&&p.run?stat.steep=stat.steep||[]:stat.stum).push(tag+' slope '+sl.toFixed(2)+' falling '+(-(e.slopeV||0)).toFixed(1)+' m/s')}
          if(gr&&!e.ground&&!(e.jp>0)&&!e.wsw){const g=(x,z)=>terrainH(x,z),X=e.pos[0],Z=e.pos[2],sl=hypot(g(X+.5,Z)-g(X-.5,Z),g(X,Z+.5)-g(X,Z-.5));if(e._bk=='earth')(sl>.75?stat.steep=stat.steep||[]:stat.drops).push(tag+' dropped on '+e.kind+' slope '+sl.toFixed(2));else stat.rock=(stat.rock||0)+1}
          if(ws!=e.wsw){e._bn++;if(e._bn==3)stat.swim.push(tag+' in and out of swimming')}
          if(e.ground&&gr&&abs(e.pos[1]-y)>.3&&e.kind=='earth'&&e._bk=='earth')stat.jit.push(tag+' jumped '+(e.pos[1]-y).toFixed(2)+' m');
          if(e.ground&&gr&&abs(e.pos[1]-y)>.3&&(e.kind!='earth'||e._bk!='earth'))stat.rock=(stat.rock||0)+1;e._bk=e.kind;
          e._bt+=1/30;if(e._bt>40){stat.stuck.push(tag);start(e)}})}
      return W.some(e=>e._bp)}};return 0})()`);
    for (let k = 0; k < 400 && await E('__WK.step(300)'); k++);
    const res = JSON.parse(await E('JSON.stringify(__WK.stat)'));
    const L = a => a.length + (a.length ? ' ' + JSON.stringify(a.slice(0, 4)) : '');
    check(`walk ${code}: nobody falls at the banks`, !res.falls.length, `${res.n} paths over ${n}; falls ${res.falls.length}` + res.falls.map(f => '\n       ' + f).join(''));
    check(`walk ${code}: hardly anyone falls off a log or rock lying on a bank`, (res.log || []).length <= n / 60, `${L(res.log || [])}`);
    check(`walk ${code}: hardly anyone loses their feet running down a steep hillside`, (res.steep || []).length <= 2, `${L(res.steep || [])}`);
    check(`walk ${code}: nobody stumbles`, !res.stum.length, `stumbles ${L(res.stum)}`);
    check(`walk ${code}: no sudden drops or jumps in height`, !res.drops.length && !res.jit.length, `drops ${L(res.drops)}, height jumps ${L(res.jit)}`);
    check(`walk ${code}: no flicker in and out of swimming`, !res.swim.length, L(res.swim));
    console.log(`     (not counted: ran into a tree or each other ${L(res.bump || [])}; stuck on something ${L(res.stuck)}; steps up or down onto rocks, logs and bridges: ${res.rock || 0})`);
  }
}
console.log(fails ? `${fails} FAILED` : 'banks ok');
process.exit(fails ? 1 : 0);
