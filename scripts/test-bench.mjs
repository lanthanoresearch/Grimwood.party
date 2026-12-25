/* Nobody sits on a bench the wrong way (owner message 306): the back of whoever sits is at the seat's back, benches by a trail face the
   trail, the one at the overlook faces the sunset, and nobody sits down through the backrest. Node. */
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
for (const seed of [3, 8]) {
  const g = await bootNode({role: 'h', seed}), E = g.ev;
  const r = JSON.parse(E(`(()=>{const o={};for(const k of ['bench','chair','rocker','daybed']){const T=PT[k];if(!T||!T.seats)continue;
    let n=0,behind=0,front=0;for(const P of PROPS){if(P.k!=k||PROPS.broke&&PROPS.broke.has(P.id))continue;n++;for(const s of T.seats){const [x,z]=pW(P,s[0],s[2]),a=P.yaw+s[3],at=d=>{const L=[];propSeats([x+sin(a)*d,P.y,z+cos(a)*d],1.3,L);return L.some(l=>hypot(l[1][0]-x,l[1][2]-z)<.05)};if(at(.8))front++;if(at(-.8))behind++}}
    o[k]={n,front,behind,seats:n*T.seats.length}}
    const B=PROPS.filter(P=>P.k=='bench'),dir=P=>dirOf(P.yaw+PT.bench.seats[0][3]);let tr=0,to=0;for(const P of B){let b=null,bd=9;for(const T of TRAILS)for(let i=0;i+1<T.pts.length;i++){const A=T.pts[i],C=T.pts[i+1],dx=C[0]-A[0],dz=C[1]-A[1],t=clamp(((P.x-A[0])*dx+(P.z-A[1])*dz)/(dx*dx+dz*dz)),q=[A[0]+dx*t,A[1]+dz*t],d=hypot(q[0]-P.x,q[1]-P.z);if(d<bd){bd=d;b=q}}
      if(!b||bd>3.6||hypot(P.x-10.5,P.z-6.5)<1)continue;tr++;const f=dir(P);if((b[0]-P.x)*f[0]+(b[1]-P.z)*f[2]>0)to++}
    const O=B.find(P=>hypot(P.x-10.5,P.z-6.5)<1);return JSON.stringify({o,tr,to,west:O?dir(O)[0]:null,backAt:PT.bench.seats[0][3]})})()`));
  console.log('seed', seed, JSON.stringify(r));
  ok(r.backAt === 0, 'the seat of a bench looks away from its back (at -z in benchMesh)');
  ok(r.west < -.8, 'the bench at the overlook looks at the sunset'); ok(r.tr > 0 && r.to >= r.tr * .9, `benches by a trail face it: ${r.to} of ${r.tr}`);
  for (const k in r.o) if (r.o[k].n) ok(r.o[k].behind == 0 && r.o[k].front > 0, `${k}: sat on from the front (${r.o[k].front} of ${r.o[k].seats}), never through its back`);
  ok(E(`(()=>{const P=PROPS.find(P=>P.k=='bench'),e=G.me,a=P.yaw;for(const o of G.ents)if(o!==e)o.pos=[o.pos[0]+400,0,o.pos[2]];e.pos=[P.x+sin(a)*.9,surf(P.x+sin(a)*.9,P.z+cos(a)*.9,99),P.z+cos(a)*.9];const s=seatNear(e.pos,1.3);if(!s)return 0;e.seat=s;return cos(s[3]-a)>.99})()`), 'and whoever sits down on one looks out of it');
  await g.close();
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
