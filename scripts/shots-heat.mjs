// The creature's heat vision: a campfire, people (one with a burning torch, one dead, one half hidden in the trees),
// a fresh blood pool and a warm spot, seen with the sight off and on, from the creature's eyes and from behind it.
// Usage: node scripts/shots-heat.mjs [out=dir] [w=..] [h=..]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await boot({out: arg('out', '.shots-gp/heat'), role: 'm', w: +arg('w', 800), h: +arg('h', 450), day: false});
await g.E(`window.__NOPOST=1;0`);
/* a lit campfire with some open ground in front of it */
console.log(await g.E(`(()=>{const m=G.me;/* the nearest campfire, lit for the shot if it is not */const f=REGL.filter(r=>r.t=='camp').sort((a,b)=>hypot(a.x-m.pos[0],a.z-m.pos[2])-hypot(b.x-m.pos[0],b.z-m.pos[2]))[0];if(!f)return 'no fire';f.lit=1;const F=fireP(f);window.__F=F;
 const a=f.yaw||0,dir=[sin(a+1.2),0,cos(a+1.2)];const M=madd(F,dir,13);M[1]=terrainH(M[0],M[2]);m.pos=M;m.yaw=atan2(-dir[0],-dir[2]);m.look=m.yaw;m.pitch=-.05;m.pow=1;m.eye=1;IN.yaw=m.yaw;IN.pitch=-.05;
 const H=hunters();const at=(k,s,d)=>{const p=madd(madd(F,dir,d),[dir[2],0,-dir[0]],s);p[1]=terrainH(p[0],p[2]);return p};
 const spots=[[0,2.4,5],[1,-2.2,6.5],[2,1.2,9],[3,-4.6,3]];for(const[i,s,d]of spots){const h=H[i];if(!h)continue;h.ai=null;h.pos=at(i,s,d);h.vel=[0,0,0];h.yaw=atan2(dir[0],dir[2])+(i-1.5)*.6;h.look=h.yaw}
 if(H[1]){H[1].lt=null;H[1].tool=null}
 if(H[3]){setState(H[3],'dead');H[3].deadAt=G.t-20;H[3].life=0}
 G.blood.push({p:at(0,-1.2,7.5),r:.7,k:1});
 /* a warm spot where somebody sat */HEATS.spots.push({p:at(0,3.5,3.5),t:T0});
 return 'fire at '+F.map(v=>v.toFixed(1))})()`));
await g.tick(1, 1 / 30);
const eye = `(()=>{const m=G.me,P=m.rig.w;return add(m.pos,[0,3.1,0])})()`;
const views = [
  ['eye', `(()=>{const m=G.me;const o=add(m.pos,[0,3.2,0]);return [o,norm(sub(add(__F,[0,.4,0]),o)),.62]})()`],
  ['wide', `(()=>{const m=G.me;const d=norm(sub(__F,m.pos));const o=add(madd(m.pos,d,-5),[0,4.2,0]);return [o,norm(sub(add(__F,[0,.2,0]),o)),.7]})()`],
];
/* the heat views first (a loaded test machine may not survive many frames), then the same views without the sight */
for (const on of [1, 0]) for (const [n, v] of [...views].reverse()) {
  await g.E(`G.me.pow=${on};G.me.eye=${on};CAMV.force=${v};0`);
  await g.E(`G.me.eye=${on};0`); await g.tick(1, .001);
  await g.shot(`${n}-${on ? 'heat' : 'plain'}`);
}
/* far: people and the fire from about 40 m, from the side with the clearest lines through the trees to them (the
   trunks still hide whoever is behind one: heat does not go through wood) */
console.log('far view', await g.E(`G.me.pow=1;G.me.eye=1;(()=>{let best=null,bs=-1;for(let k=0;k<24;k++)for(const R of [38,44]){const a=k/24*TAU,o=add(__F,[sin(a)*R,0,cos(a)*R]);o[1]=terrainH(o[0],o[2])+3.1;
  const see=q=>{const v=sub(q,o),L=len(v),t=solidRay(o,mul(v,1/L),L);return t==null||t>L-.6};let n=see(add(__F,[0,.5,0]))?2:0;for(const h of hunters())if(dist(h.pos,__F)<14&&see(add(h.pos,[0,1.1,0])))n++;if(n>bs){bs=n;best=o}}
  CAMV.force=[best,norm(sub(add(__F,[0,.6,0]),best)),.5];return 'clear lines '+bs+' of '+(2+hunters().filter(h=>dist(h.pos,__F)<14).length)})()`));
await g.tick(2, 1 / 30); await g.tick(1, .001); await g.shot('far-heat');
await g.close();
