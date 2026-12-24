// Leaning trunks are solid at the height of the head (owner message 156: "Make sure that his head doesn't glitch through slanted
// trees and that you can't just run through them without bunking your head"). People of three heights walk, run and crouch at
// leaning trees of every kind, dead trees over the water and logs over gullies, from all sides: the head is never in the wood
// (measured against the trunk itself, not against what stops them), running into one with the head puts them down, a walk does
// not, a crouched body gets through where there is room, nobody is stuck. People jump at them on the run too, and a torch they
// carry never goes through to the far side. The creature is measured the same way: walking and running, from all eight sides.
// Node only. Usage: node scripts/test-lean.mjs [seed=GEAR,QA77] [each=1] [all] [only=logs|torch] [verbose]   (all: people too from every one of
// the eight sides, not every other). Each seed is a wood of its own, tried in a process of its own.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {nodeSim} from './lib-node-sim.mjs';
const O = Object.fromEntries(process.argv.slice(2).map(a => a.split('=')));
const SEEDS = (O.seed || 'GEAR,QA77').split(',');
if (SEEDS.length > 1) {
  let bad = 0;
  for (const s of SEEDS) { console.log(`seed ${s}`); bad += spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2).filter(a => !a.startsWith('seed')), 'seed=' + s], {stdio: 'inherit'}).status ? 1 : 0 }
  process.exit(bad ? 1 : 0);
}
const EACH = +(O.each || 1), STEP = 'all' in O ? 1 : 2, V = 'verbose' in O;
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const S = nodeSim({seed: O.seed || 'GEAR', land: 1, ai: 0, rand: 3}), E = S.ev, J = S.json;
E(`globalThis.__trees=(()=>{const by={},cl=(t)=>{let n=0;treesNear(t.x,t.z,q=>{if(q!==t&&hypot(q.x-t.x,q.z-t.z)<4.2)n++});if(n||waterAt(t.x,t.z)!=null)return 0;
    for(let a=0;a<8;a++)for(const d of[1.5,3.2]){const x=t.x+sin(a*TAU/8)*d,z=t.z+cos(a*TAU/8)*d,y=surf(x,z,t.y+1);if(abs(y-t.y)>.55||waterAt(x,z)!=null||propHit([x,y+.5,z],.4)||rimDist(x,z)>-9)return 0}return 1};
    for(let x=-9;x<9;x++)for(let z=-9;z<9;z++)for(const t of chunk(x,z).trees){const T=trunkOf(t),k=trunkAt(T,trunkAtY(T,t.y+1.6)),o=hypot(k.c[0]-t.x,k.c[2]-t.z)+k.r-t.r*1.05;if(o<.14||t.H<3)continue;const l=by[t.sp]||(by[t.sp]=[]);if(l.length<${EACH}&&cl(t)&&!limbNear(t))l.push(t)}
    function limbNear(t){return cAt(t.x,t.z).limbs.some(b=>b.tree===t)}
    return Object.values(by).flat()})();
  /* how deep the head (its middle, a skull's radius round it) is in the real trunk: distances to the centreline itself */
  globalThis.__deep=e=>{const W=e.rig.w,q=add(W.hea,[0,.09*(e.mon?MK:sizeOf(e)),0]),r=(e.mon?.2:.1)*(e.mon?1:sizeOf(e));let m=-9;
    treesNear(q[0],q[2],t=>{const T=trunkOf(t);if(q[1]>T.p[T.p.length-1][1])return;const k=trunkNear(T,q);m=max(m,k.r+r-k.d)});
    for(const N of NATS)if(N.k=='snag'&&N.st<2&&hypot(N.x-q[0],N.z-q[2])<4){const L=natPose(N),d=sub(L.b,L.a),f=clamp(dot(sub(q,L.a),d)/dot(d,d));m=max(m,L.r*(1-.25*f)+r-dist(q,madd(L.a,d,f)))}
    solids(q[0],q[2],1,c=>{for(const l of c.clogs||c.logs){const d=sub(l.b,l.a),f=clamp(dot(sub(q,l.a),d)/dot(d,d));m=max(m,l.r*(1-.25*f)+r-dist(q,madd(l.a,d,f)))}});return m};
  /* how deep a carried torch (hand to flame) is in a trunk; and 1 when a trunk stands between the shoulder and the hand or the flame */
  globalThis.__lamp=e=>{const W=e.rig.w,i=(e.hold||[]).findIndex(h=>h&&h.r=='light');if(i<0)return[-9,0];const s=i?'R':'L',H=W['ha'+s],g=norm(W['gr'+s]||[0,1,0]),S0=W['sh'+s],F=madd(H,g,.5);let m=-9,x=0;
    treesNear(H[0],H[2],t=>{const T=trunkOf(t);for(let k=0;k<=5;k++){const q=mix3(H,F,k/5),n=trunkNear(T,q);m=max(m,n.r-n.d)}for(let k=1;k<9;k++)for(const e_ of[H,F]){const q=mix3(S0,e_,k/9),n=trunkNear(T,q);if(n.d<n.r-.03)x=1}});return[m,x]};
  /* e goes from R metres off at angle a, through c, to as far on the other side */
  globalThis.__go=(e,c,a,off,I,h,R=2.6)=>{const x0=c[0]-sin(a)*R+cos(a)*off,z0=c[2]-cos(a)*R-sin(a)*off;if(!e.mon)e.ap={...e.ap,h};
    e.pos=[x0,surf(x0,z0,c[1]+1),z0];e.vel=[0,0,0];e.wv=[0,0];e.sv=null;e.state='ok';e.st=0;e.life=maxLife(e);e.en=100;e.tired=false;e.ground=true;e.dz=e.bal=e.stum=e.bmp=e.fl=e.dis=e.getup=e.stun=e.stag=0;e.lmb=0;e.crT=0;e.wL=null;e.wsw=0;e.liftY=null;e.crouch=e.prone=false;e.yaw=e.look=a;e.anim=e.act=e.use=null;e.lie=null;e.tripT=99;e.rig.rag=null;e.rig.first=1;if(!e.mon){e.lt=I.lamp?{id:9901,k:'torch',lit:1,fuel:999}:null;refreshHold(e)}
    const F=n=>{if(e.mon){const i={mx:0,mz:0,...n};T0+=1/30;simStep(1/30,{[G.me.id]:{...IDLE},[e.id]:{...IDLE,yaw:a,pitch:0,...i}});e.rig.update(e,1/30,surf)}else __frame(1/30,n)};
    for(let i=0;i<14;i++)F({crouch:I.crouch,stance:I.stance});
    let deep=-9,lamp=-9,thruT=0,down=0,hurt=0,bump=0,vm=0,at=0;const N=I.run?50:I.crouch?130:90,L0=e.life;
    for(let i=0;i<N;i++){e.tripT=99;e.bal=0;if(!e.mon)e.look=a;F({mx:sin(a),mz:cos(a),...I,jump:I.jump&&i%12==0?1:0});vm=max(vm,hypot(e.vel[0],e.vel[2]));if(e.state!='ok'){down=1;hurt=L0-e.life;break}const d=__deep(e);if(d>deep){deep=d;at=i}if(I.lamp){const q=__lamp(e);lamp=max(lamp,q[0]);thruT+=q[1]||q[0]>.04?1:0}bump=max(bump,e.bms==2?e.bmp||0:0)}
    const u=(e.pos[0]-c[0])*sin(a)+(e.pos[2]-c[2])*cos(a);return{lamp,thruT,deep,down,hurt,bump,u,vm,at}};0`);
if (O.only == 'logs') E('__trees.length=0;0');
const n = J('__trees.length'), kinds = J('__trees.map(t=>t.sp)');
console.log(`  ${n} leaning trees of kinds ${[...new Set(kinds)].join(' ')}`);
if (n) ok(new Set(kinds).size >= 5 && n >= 8, 'enough kinds of leaning tree to try');
const WAYS = {walk: {}, run: {run: 1}, crouched: {crouch: 1, stance: 1}}, MORE = {...WAYS, 'jump on the run': {run: 1, jump: 1}, 'walk, torch': {lamp: 1}, 'run, torch': {run: 1, lamp: 1}}, st = {}, ONLY = O.only == 'torch' ? k => k.includes('torch') : () => true;
const add = (k, r) => { const q = st[k] || (st[k] = {n: 0, deep: -9, lamp: -9, thruT: 0, down: 0, hit: 0, bump: 0, hurt: 0, thru: 0, bad: []}); q.n++; if (r.deep > q.deep) q.deep = r.deep; if (r.deep > .03) q.bad.push(r); if (r.lamp > q.lamp) q.lamp = r.lamp; q.thruT += r.thruT > 3 ? 1 : 0;/* (a graze of a frame or two while the arm swings over is not going through) */ if (r.thruT > 3) (q.badT = q.badT || []).push(r); q.down += r.down; if (r.bump) q.bump++; q.hurt = Math.max(q.hurt, r.hurt); if (r.u > 1) q.thru++; };
for (let i = 0; i < n; i++) for (const [k, I] of Object.entries(MORE).filter(w => ONLY(w[0]))) for (let a = i % STEP; a < 8; a += STEP) {
  const h = [.88, 1, 1.12][(i + a) % 3], aim = `(()=>{const t=__trees[${i}],T=trunkOf(t),k=trunkAt(T,trunkAtY(T,t.y+1.6*${h}));return[k.c[0],t.y,k.c[2]]})()`;   // straight at where the trunk is at the height of the head
  const r = J(`__go(G.me,${aim},${a}*TAU/8,${(a % 3 - 1) * .12},${JSON.stringify(I)},${h})`); r.id = `tree ${i} (kind ${kinds[i]}) from ${a}, height ${h}`; add(k, r);
}
if (O.only != 'torch') for (let i = 0; i < n; i++) for (let a = 0; a < 8; a++) for (const run of [0, 1]) { const r = J(`__go(monsters()[0],[__trees[${i}].x,__trees[${i}].y,__trees[${i}].z],${a}*TAU/8,${(a % 3 - 1) * .3},{run:${run}},1,3.4)`); r.id = `tree ${i} from ${a}`; add(run ? 'creature, run' : 'creature', r) }
/* dead trees over the water, and logs over a gully or on a cliff with their underside about head high */
const W = J(`[...NATS.filter(N=>N.k=='snag').map(N=>{const L=natPose(N),f=1.55/max(.3,(L.b[1]-L.a[1])),p=mix3(L.a,L.b,f);return[p[0],terrainH(N.x,N.z),p[2],N.yaw,'snag']}),
  ...NLOGS.map(l=>{for(let t=.12;t<.9;t+=.04){const p=mix3(l.a,l.b,t),y=terrainH(p[0],p[2]),u=p[1]-l.r-y;if(u>1.3&&u<1.6&&waterAt(p[0],p[2])==null&&hypot(...slopeAt(p[0],p[2]))<.8)return[p[0],y,p[2],l.yaw,'log']}return null}).filter(Boolean)]`);
if (O.only == 'torch') W.length = 0;
console.log(`  ${W.filter(w => w[4] == 'snag').length} dead trees over water, ${W.filter(w => w[4] == 'log').length} logs at head height`);
W.forEach((w, i) => { for (const [k, I] of Object.entries(WAYS)) for (const s of [0, Math.PI]) for (const h of [.9, 1.1]) { const r = J(`__go(G.me,[${w.slice(0, 3)}],${w[3] + Math.PI / 2 + s},0,${JSON.stringify(I)},${h},1.9)`); r.id = `${w[4]} ${i} at ${w.slice(0, 3).map(Math.round)} side ${s ? 1 : 0} height ${h}`; add(w[4] + ' ' + k, r) } });
for (const [k, q] of Object.entries(st)) { console.log(`  ${k.padEnd(14)} ${q.n} times: deepest ${(q.deep * 100).toFixed(1)} cm, down ${q.down} (at most ${q.hurt.toFixed(0)} life), head bumped ${q.bump}, past it ${q.thru}${q.lamp > -9 ? `, torch in the wood ${(q.lamp * 100).toFixed(1)} cm at a graze, through it ${q.thruT} times` : ''}`); if (q.badT) for (const b of q.badT.slice(0, V ? 30 : 3)) console.log(`      torch: ${b.id}: ${(b.lamp * 100).toFixed(1)} cm, in ${b.thruT} frames`); if (V || q.bad.length) for (const b of q.bad.sort((a, b) => b.deep - a.deep).slice(0, V ? 30 : 3)) console.log(`      ${b.id}: ${(b.deep * 100).toFixed(1)} cm in frame ${b.at}`) }
for (const k in st) ok(st[k].bad.length == 0, `${k}: the head is never in the wood`);
if (n) { for (const k of ['walk, torch', 'run, torch']) ok(!st[k].badT, `${k}: the torch does not go through`); if (O.only == 'torch') process.exit(fails ? 1 : 0); ok(st.run.down >= st.run.n * .3, 'running into one with the head puts you down'); ok(st.walk.down == 0, 'a walk into one does not'); ok(st.walk.bump >= st.walk.n * .3, 'the head goes back at a walk'); ok(st.run.hurt < 25, 'it hurts a little') }
process.exit(fails ? 1 : 0);
