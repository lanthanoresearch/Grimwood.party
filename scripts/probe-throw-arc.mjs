// Probe: the aim dot's predicted throw landing vs the thrown thing's real path, at random spots in the forest.
// For any throw that comes down far from the dot, prints where the two paths part and why (aim direction at release,
// or what the flying item touched). Logic only.
// Usage: node scripts/probe-throw-arc.mjs [role=m|h] [n=40] [k=rock|boulder]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const role = arg('role', 'm'), N = +arg('n', 40);
const g = await boot({out: '.shots-gp/arc', role, w: 320, h: 200});
await g.E(`window.__NOPOST=1;for(const o of G.ents)if(o!==G.me){o.ai=null;o.pos=[o.pos[0]+400,0,o.pos[2]+400];o.pos[1]=terrainH(o.pos[0],o.pos[2])}0`);
const CAM = `{const y=IN.yaw,p=IN.pitch,D=[sin(y)*cos(p),sin(p),cos(y)*cos(p)];CAMV.D=D;CAMV.pos=add(m.pos,[-sin(y)*(m.mon?5.8:3.2),m.mon?3.6:2.1,-cos(y)*(m.mon?5.8:3.2)]);}`;
let bad = 0; const errs = [];
for (let i = 0; i < N; i++) {
  const k = arg('k', '') || (role == 'm' ? (i % 3 == 2 ? 'boulder' : 'rock') : 'rock'), pitch = [-.15, .05, .25, -.05][i % 4];
  const r = await g.E(`(()=>{const m=G.me;const S0=window.__S0||(window.__S0=[...m.pos]);let x,z;for(let t=0;t<50;t++){x=S0[0]+(random()-.5)*300;z=S0[2]+(random()-.5)*300;if(!structAt(x,z)&&!propHit([x,terrainH(x,z)+1,z],1.5)){let c=0;treesNear(x,z,q=>{if(hypot(q.x-x,q.z-z)<1.5)c++});if(!c)break}}
   setState(m,'ok');m.anim=null;m.cd=0;m.use=null;m.vel=[0,0,0];m.pos=[x,terrainH(x,z),z];m.ground=true;const yaw=random()*6.28;m.yaw=m.look=yaw;IN.yaw=yaw;IN.d={};IN.e={};IN.rmb=0;IN.thw=0;m.lt=null;
   m.tool={id:G.nid++,k:'${k}',s:.6};if(!m.mon)refreshHold(m);IN.pitch=${pitch};IN.rmb=1;throwAimDown();
   for(let i=0;i<6;i++){${CAM}T0+=1/30;logic(1/30)}
   const a=aimPoint(m),pred=a.p,aimD=aimNowDir(m),pos0=[...m.pos];
   IN.rmb=0;if(m.mon)throwAimUp();else IN.e.thr=1;
   let it=null,L=null,first=null,n=0,trace=[];
   for(let i=0;i<600;i++){if(!it&&!m.tool){it=G.items[G.items.length-1];L={p:[...it.p],v:[...it.v],pos:[...m.pos],d:aimDir(m)};it.hv0=m.mon?('${k}'=='boulder'?20:29)*hypot(aimD[0],aimD[2]):hypot(L.v[0],L.v[2]);n=1/* a trunk right in front can turn it back before the first look */}
     if(it&&!first){const R=it.k=='boulder'?(it.s||.7)*.62:(ROD[it.k]||[0,.08])[1],gy=surf(it.p[0],it.p[2],it.p[1]+.25);const hv=it.v?hypot(it.v[0],it.v[2]):0;if(n>0&&(it.p[1]<gy+R+.03||hv<it.hv0*.6))first=[...it.p];it.hv0=hv;n++;trace.push(it.p.map(v=>+v.toFixed(2)))}
     if(it&&!it.fly)break;T0+=1/60;logic(1/60)}
   if(!it)return {none:1};
   first=first||it.p;
   const e=hypot(first[0]-pred[0],first[2]-pred[2]),d=hypot(pred[0]-x,pred[2]-z);
   const out={k:'${k}',pitch:${pitch},e:+e.toFixed(2),dotAt:+d.toFixed(1),landAt:+hypot(first[0]-x,first[2]-z).toFixed(1),landH:+(first[1]-terrainH(first[0],first[2])).toFixed(2),pos:[+x.toFixed(2),+z.toFixed(2)],yaw};
   if(e>max(1.2,d*.08)){
     /* where do they part? replay the dot's arc from the real launch state and step the item again */
     const dA=acos(clamp(dot(aimD,L.d),-1,1))*57.3;out.aimVsRelease=+dA.toFixed(2);out.moved=+dist(pos0,L.pos).toFixed(2);
     const arc=aimArc(L.p,L.v,'${k}'=='boulder'?.6*.62:(ROD['${k}']||[0,.1])[1],m.id,!m.mon);out.arcFromLaunch=arc.p.map(v=>+v.toFixed(2));out.first=first.map(v=>+v.toFixed(2));out.pred=pred.map(v=>+v.toFixed(2));
     out.trace=trace.slice(0,12);
     const near=[];treesNear(first[0],first[2],t=>{const s=trunkSlice(t,first,.5);if(hypot(t.x-first[0],t.z-first[2])<6)near.push({d:+hypot(t.x-first[0],t.z-first[2]).toFixed(2),sl:s?+(hypot(first[0]-s.c[0],first[2]-s.c[2])-s.r).toFixed(2):null,y:+(first[1]-t.y).toFixed(1),H:+t.H.toFixed(1)})});out.trees=near;
     out.struct=!!structAt(first[0],first[2]);out.surf=+(surf(first[0],first[2],first[1]+.25)-terrainH(first[0],first[2])).toFixed(2);out.ents=G.ents.filter(e=>dist(e.pos,first)<5).map(e=>e.id+(e===m?'me':'')+(e.mon?'M':''));
   }
   return out})()`);
  errs.push(r.e);
  if (r.aimVsRelease != null) { bad++; console.log('BAD', JSON.stringify(r)) }
}
console.log(role, 'throws', N, 'bad', bad, 'errors', errs.sort((a, b) => a - b).join(' '));
await g.close();
