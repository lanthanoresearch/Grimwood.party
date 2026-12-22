// The creature's blows: from a third-person camera with realistic aim errors, how often does a swing at a hunter
// 2.5-5 m away connect (grab into a kill, or at least a wound)? Then: how fast can it take two hunters in a row?
// Also checks the item rules: with a shotgun in its fist the attack is a club blow (no shot is fired, ammo untouched),
// a burning torch it picks up goes out, and with something in hand E offers nothing.
// Usage: node scripts/test-monster-accuracy.mjs [n=trials] [err=max aim error in degrees]
import {boot as bootB} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
/* node=1: the logic in Node without a browser (lib-node-game), much lighter (nothing here draws) */
const boot = process.argv.includes('node=1') ? bootNode : bootB;
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const N = +arg('n', '40'), ERR = +arg('err', '10');
const g = await boot({out: arg('out', '.shots-gp/accuracy'), role: 'm', w: 480, h: 320});
await g.E(`window.__NOPOST=1;for(const h of hunters())h.ai=null;0`);
/* a flat open spot */
await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(i%20-10)*6,z=m.pos[2]+(floor(i/20)-10)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<8)c++});const sl=abs(terrainH(x+4,z)-terrainH(x-4,z))+abs(terrainH(x,z+4)-terrainH(x,z-4));const s=c*3+sl*2+(propHit([x,terrainH(x,z)+1,z],6)?20:0)+(structAt(x,z)?50:0)/* not under a roof */;if(s<bs){bs=s;best=[x,z]}}window.__O=best;return best})()`);
const trial = async (r, ang, ey, ep, mode) => g.E(`(()=>{const m=G.me,H=hunters(),h=H[0];for(const o of H){o.ai=null;setState(o,'ok');o.life=maxLife(o);o.limb=[1,1,1,1];o.brk=[0,0,0,0];o.wound=[0,0,0,0];o.by=null;o.grabT=0;o.vel=[0,0,0];o.pos=[__O[0]+40+o.id,0,__O[1]];o.pos[1]=terrainH(o.pos[0],o.pos[2])}
 setState(m,'ok');m.anim=null;m.cd=0;m.vic=null;m.tool=null;m.stag=0;m.slow=0;m.vel=[0,0,0];m.ground=true;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=0;m.look=0;IN.yaw=0;
 const a=${ang};h.pos=[m.pos[0]+sin(a)*${r},0,m.pos[2]+cos(a)*${r}];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=${mode == 'face' ? 'a+PI' : 'a'};h.ground=true;
 for(let i=0;i<4;i++){T0+=1/30;logic(1/30)}
 /* the third-person camera behind and above it, aimed at the hunter's chest with an error */
 const c=add(h.pos,[0,1.25,0]),cam=[m.pos[0]-sin(0)*5.8,m.pos[1]+3.5,m.pos[2]-cos(0)*5.8];let d=norm(sub(c,cam));const y=atan2(d[0],d[2])+${ey},p=asin(d[1])+${ep};d=[sin(y)*cos(p),sin(p),cos(y)*cos(p)];
 CAMV.pos=cam;CAMV.D=d;IN.yaw=y;IN.pitch=p;IN.e.atk=1;const l0=h.life;let st='miss';
 for(let i=0;i<40;i++){T0+=1/30;logic(1/30);CAMV.pos=add(m.pos,[0,3.5,-5.8]);CAMV.D=norm(sub(add(h.pos,[0,1.25,0]),CAMV.pos));const q=norm(CAMV.D);const yy=atan2(q[0],q[2])+${ey},pp=asin(q[1])+${ep};CAMV.D=[sin(yy)*cos(pp),sin(pp),cos(yy)*cos(pp)];if(h.state=='held'||h.state=='pinned'){st='grab';break}}
 if(st!='grab'&&h.life<l0)st='hit';return st})()`);
const res = {grab: 0, hit: 0, miss: 0}, rows = [];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < N; i++) {
  const r = 2.4 + rnd() * 2.6, ang = (rnd() - .5) * 2 * 25 * Math.PI / 180, ey = (rnd() - .5) * 2 * ERR * Math.PI / 180, ep = (rnd() - .5) * 2 * ERR * .6 * Math.PI / 180;
  const s = await trial(r, ang, ey, ep, i % 2 ? 'face' : 'away'); res[s]++; rows.push([r.toFixed(1), (ang * 57.3).toFixed(0), (ey * 57.3).toFixed(1), s]);
}
console.log('swings', N, 'aim error up to', ERR, 'deg:', JSON.stringify(res), 'connect', ((res.grab + res.hit) / N * 100).toFixed(0) + '%', 'grab', (res.grab / N * 100).toFixed(0) + '%');
console.log('misses:', JSON.stringify(rows.filter(r => r[3] == 'miss')));
/* two in a row: both standing 3-4 m away, a few metres apart, looking away */
const two = await g.E(`(()=>{const m=G.me,H=hunters();for(const o of H){o.ai=null;setState(o,'ok');o.life=maxLife(o);o.limb=[1,1,1,1];o.brk=[0,0,0,0];o.wound=[0,0,0,0];o.by=null;o.grabT=0;o.vel=[0,0,0];o.pos=[__O[0]+40+o.id,0,__O[1]];o.pos[1]=terrainH(o.pos[0],o.pos[2])}
 setState(m,'ok');m.anim=null;m.cd=0;m.vic=null;m.vel=[0,0,0];m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=0;m.look=0;
 const A=H[0],B=H[1];A.pos=[m.pos[0]-1.6,0,m.pos[2]+3.6];B.pos=[m.pos[0]+2.2,0,m.pos[2]+4.2];for(const o of[A,B]){o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.yaw=o.look=0}
 let t=0,log=[];const aimAt=h=>{const c=add(h.pos,[0,1.25,0]);CAMV.pos=add(m.pos,[0,3.5,-5.8]);CAMV.D=norm(sub(c,CAMV.pos));const q=CAMV.D;IN.yaw=atan2(q[0],q[2]);IN.pitch=asin(q[1])};
 for(const h of[A,B]){let k=0;while(h.state!='dead'&&k++<300){aimAt(h);if(m.state=='ok'&&m.cd<=0&&!m.anim)IN.e.atk=1;T0+=1/30;logic(1/30);t+=1/30}log.push(h.state+'@'+t.toFixed(2)+'s')}
 return log.join(', ')})()`);
console.log('two hunters in a row:', two);
/* item rules */
const items = await g.E(`(()=>{const m=G.me,h=hunters()[0];setState(m,'ok');m.anim=null;m.cd=0;m.vic=null;const out=[];
 for(const o of hunters()){o.ai=null;setState(o,'ok');o.life=maxLife(o);o.by=null;o.grabT=0}
 h.pos=[m.pos[0],0,m.pos[2]+3];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=0;
 const gun={id:G.nid++,k:'shotgun',ammo:2};m.tool=gun;
 IN.yaw=0;IN.pitch=-.1;CAMV.pos=add(m.pos,[0,3.5,-5.8]);CAMV.D=norm(sub(add(h.pos,[0,1.2,0]),CAMV.pos));const l0=h.life;IN.e.atk=1;
 for(let i=0;i<30;i++){T0+=1/30;logic(1/30)}
 out.push('shotgun: '+(m.anim?m.anim.n:'done')+', ammo '+gun.ammo+', hunter life '+l0.toFixed(0)+' -> '+h.life.toFixed(0)+', still holding '+(m.tool&&m.tool.k));
 out.push('E with a thing in hand: '+JSON.stringify(monInteract(m)));
 m.tool=null;const tor={id:G.nid++,k:'torch',lit:1,fuel:200,p:add(m.pos,[0,.1,.8]),fly:0};G.items.push(tor);const x=monInteract(m);out.push('E near a burning torch: '+(x&&x.a));IN.d.act=1;for(let i=0;i<3;i++){T0+=1/30;logic(1/30)}IN.d.act=0;out.push('torch in its fist lit='+(m.tool&&m.tool.lit));
 return out.join('\\n')})()`);
console.log(items);
await g.close();
