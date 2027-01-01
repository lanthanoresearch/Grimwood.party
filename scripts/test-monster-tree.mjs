// The creature leaping at trunks (docs/work/monster-combat.md, owner message 66), climbing, and leaping off again.
// Logic only (lib-node-game, no browser) unless browser=1. For several trees (thin, thick, leaning) and approaches
// (head-on to skimming past, slow to very fast), with Jump held in the air:
//  - it catches the trunk when it comes in slow or near head-on; at a bad angle and speed it flops off and gets up;
//    skimming past it flies on. It never latches from further away than touching the bark.
//  - nothing jumps: the body's position never moves more in a frame than its speed explains (plus a small
//    allowance), the bones never jump (worst single-frame bone move relative to the pelvis), no NaN
//  - it never ends up inside a trunk, and on the tree it hugs the bark
//  - on the tree: it climbs up, comes down, and a leap off flies clear and lands
// Usage: node scripts/test-monster-tree.mjs [trees=6] [seed=3] [browser=1]
import {bootNode} from './lib-node-game.mjs';
import {boot as bootB} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = arg('browser', '') ? await bootB({out: '.shots-gp/tree', role: 'm', w: 320, h: 200, seed: +arg('seed', 3)}) : await bootNode({role: 'm', seed: +arg('seed', 3)});
const fails = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg) };
await g.E(`window.__NOPOST=1;for(const h of hunters()){h.ai=null;h.pos=[h.pos[0]+400,0,h.pos[2]+400];h.pos[1]=terrainH(h.pos[0],h.pos[2])}for(const m of monsters())if(m!==G.me)m.ai=null;0`);
/* trees with open ground round them: thin, thick, leaning */
const trees = await g.E(`(()=>{const m=G.me,out=[];for(let gx=-150;gx<=150;gx+=9)for(let gz=-150;gz<=150;gz+=9)treesNear(m.pos[0]+gx,m.pos[2]+gz,q=>{if(q.sp==null||q.H<7||out.some(o=>o.x==q.x&&o.z==q.z))return;let c=99;treesNear(q.x,q.z,o=>{if(o!==q)c=min(c,hypot(o.x-q.x,o.z-q.z))});if(c<6)return;if(abs(terrainH(q.x+4,q.z)-terrainH(q.x-4,q.z))>1.5||abs(terrainH(q.x,q.z+4)-terrainH(q.x,q.z-4))>1.5)return;if(waterAt(q.x,q.z)!=null)return;out.push({x:q.x,z:q.z,r:q.r,tl:hypot(q.tl||0,q.tm||0)})});
 out.sort((a,b)=>a.r-b.r);return JSON.stringify(out)})()`).then(JSON.parse);
const N = +arg('trees', 6);
const pick = [];
if (trees.length) for (let i = 0; i < N; i++) pick.push(trees[Math.floor((i + .5) / N * trees.length)]);
const lean = trees.slice().sort((a, b) => b.tl - a.tl)[0]; if (lean && !pick.includes(lean)) pick.push(lean);
console.log(`${trees.length} open trees; testing ${pick.map(t => 'r' + t.r.toFixed(2) + (t.tl > .06 ? ' lean ' + t.tl.toFixed(2) : '')).join(', ')}`);
ok(pick.length > 2, 'found trees to leap at');

/* one leap: from d metres off the bark, at angle off head-on (degrees), at speed s, Jump held. Returns the outcome
   and the worst frame. */
await g.E(`window.__leap=(t,off,s,dt)=>{const m=G.me,q=treesNear0(t),T=trunkOf(q);const ang=Math.random()*TAU,v=[sin(ang),0,cos(ang)],l=[v[2],0,-v[0]],sd=Math.random()<.5?1:-1,S0=max(1,min(5,s*.3));
 /* aimed at the trunk where the leap meets it: the chest (pos + .85) at the height the arc has there (the seconds it takes to reach arm's length of the bark,
   up at 3.2 m/s, gravity 20); a leaning or crooked trunk is elsewhere, and thinner, at other heights */
 let k0=trunkNear(T,[t.x,terrainH(t.x,t.z)+2,t.z]),b,start;
 for(let it=0;it<3;it++){b=(k0.r+.9)*sin(off*PI/180)*sd;start=add(add(k0.c,mul(l,b)),mul(v,-(S0+k0.r+.9)));const rr=k0.r+.9,tt=(S0+rr-sqrt(max(0,rr*rr-b*b)))/s;k0=trunkNear(T,[k0.c[0],terrainH(start[0],start[2])+1.4+.85+3.2*tt-10*tt*tt,k0.c[2]])}
 b=(k0.r+.9)*sin(off*PI/180)*sd;start=add(add(k0.c,mul(l,b)),mul(v,-(S0+k0.r+.9)));start[1]=terrainH(start[0],start[2])+1.4;
 /* standing where the leap starts, facing the way it goes, for a moment (the rig settles there); then the leap */
 setState(m,'ok');m.tree=null;m.anim=null;m.pos=[start[0],terrainH(start[0],start[2]),start[2]];m.vel=[0,0,0];m.ground=true;m.charge=0;m.flopT=0;m.life=m.maxLife;m.downT=0;m.stag=0;m.bal=0;
 m.yaw=atan2(v[0],v[2]);m.look=m.yaw;IN.yaw=m.yaw;IN.pitch=0;IN.d={};
 for(let i=0;i<40;i++){m.pos[0]=start[0];m.pos[2]=start[2];T0+=dt;logic(dt)}
 m.pos=[...start];m.vel=[v[0]*s,3.2,v[2]*s];m.ground=false;m.noLatch=0;m.leapT=1;IN.d={jump:1};
 let st='air',far=0,jump=0,bone=0,nan=0,inside=0,minD=9,P0=[...m.pos],B0=null,B1=null,stT=-1,upT=-1,hug=0,maxD=0,meet=null;
 for(let i=0;i<Math.round(3/dt);i++){const p0=[...m.pos],v0=[...m.vel];T0+=dt;logic(dt);
  const d=dist(p0,m.pos),allow=hypot(...v0)*dt*1.6+hypot(...m.vel)*dt*.6+.06;if(m.state!='tree'&&d>allow)jump=max(jump,d-allow);
  if(m.pos.some(x=>!isFinite(x)))nan=1;
  const k=trunkNear(T,add(m.pos,[0,.85,0])),dd=k.d-k.r,near=m.state=='tree'?0:min(...[.55,1.1,1.65,2.2].map(y=>{const q=trunkNear(T,add(m.pos,[0,y,0]));return q.d-q.r}));/* (as the game asks: the bark at several heights of the body, 46c monTreeCatch: a trunk leans and bends) */minD=min(minD,dd);
  /* the angle it really meets the trunk at (the rule's own measure, the first frame within arm's reach of the bark):
     on a leaning or crooked trunk that is not quite the angle the leap was aimed at; none if it came down short) */
  if(meet==null&&(near<1||m.state=='tree')&&st=='air'&&!m.ground){const n=norm([k.c[0]-m.pos[0],0,k.c[2]-m.pos[2]]),sv=hypot(v0[0],v0[2]);meet=sv>.1?acos(clamp((v0[0]*n[0]+v0[2]*n[2])/sv,-1,1))*180/PI:0}if(dd< -.05&&m.state!='tree')inside=max(inside,-dd);
  const W=m.rig.w,pel=W&&W.pel;if(pel){const B={};for(const n in W){const b=W[n];if(Array.isArray(b)&&b.length==3&&typeof b[0]=='number'&&!/^(fw|lf|gr|up|fx|U|N|top)/.test(n))B[n]=sub(b,pel)}if(B0&&B1){for(const n in B)if(B0[n]&&B1[n]){/* a snap: how far the bone is from where its own motion was taking it */const e=len(add(sub(B[n],mul(B0[n],2)),B1[n]));if(e>bone){bone=e;window.__bn=n+'@'+i+':'+m.state+(m.rig.xfB?'/xf':'')+(st!='air'?'/'+st:'')}}}B1=B0;B0=B}
  if(st=='air'){if(m.state=='tree'){st=m.tree.x==t.x&&m.tree.z==t.z?'caught':'other';stT=i*dt;far=min(...[.55,1.1,1.65,2.2].map(y=>{const q=trunkNear(trunkOf(m.tree),add(m.pos,[0,y,0]));return q.d-q.r}))}else if(m.state=='down'){st='flop';stT=i*dt}else if(m.ground&&i*dt>.3){st='passed';stT=i*dt}}
  if(st=='flop'&&m.state=='ok'&&upT<0)upT=i*dt;
  if(st=='caught'&&m.state=='tree'&&i*dt>stT+.6){hug=max(hug,abs(dist(m.pos,trunkAt(T,m.tax).c)-(m.tr+HUG*MK)))}
  if(st=='caught'&&i*dt>stT+.8)break;if(st=='passed'&&i*dt>stT+.4)break;if(st=='flop'&&upT>=0&&i*dt>upT+.3)break}
 IN.d={};return {st,far:+far.toFixed(2),jump:+jump.toFixed(3),bone:+bone.toFixed(3),bn:window.__bn,nan,inside:+inside.toFixed(2),up:upT<0?null:+(upT-stT).toFixed(2),hug:+hug.toFixed(3),meet:meet==null?null:Math.round(meet)}};
 window.treesNear0=t=>{let r=null;treesNear(t.x,t.z,q=>{if(q.x==t.x&&q.z==t.z)r=q});return r};0`);

const DT = 1 / 60;
const rows = [];
for (const t of pick) {
  for (const [off, s] of [[0, 3], [0, 8], [0, 13], [25, 9], [45, 7], [60, 2.5], [65, 9], [72, 12], [85, 10]]) {
    const r = await g.E(`JSON.stringify(__leap(${JSON.stringify(t)},${off},${s},${DT}))`).then(JSON.parse);
    rows.push({t, off, s, ...r});
    console.log(`r${t.r.toFixed(2)} ${String(off).padStart(2)}deg (meets at ${r.meet ?? '-'}) ${String(s).padStart(4)}m/s -> ${r.st.padEnd(6)} ${r.st == 'caught' ? 'at ' + r.far + ' m from bark, hugs ' + r.hug : r.st == 'flop' ? 'up after ' + r.up + ' s' : ''}  worst frame: body ${r.jump} m, bone snap ${r.bone} m (${r.bn})${r.inside ? ' INSIDE ' + r.inside : ''}${r.nan ? ' NaN' : ''}`);
  }
}
const by = f => rows.filter(f);
const good = by(r => r.t.r >= .2 && r.off <= 45 && r.meet != null && r.meet <= 52);
ok(good.length > pick.length * 3 && good.every(r => r.st == 'caught'), `head-on, slanting or slow leaps catch the trunk (${good.length} that reach it)`);
ok(by(r => r.s >= 9 && (r.meet == null || r.meet >= 64)).every(r => r.st == 'flop' || r.st == 'passed'), 'fast leaps that meet it at a bad angle do not catch (they flop off or fly past)');
ok(by(r => r.st == 'flop').length <= 1, 'and it stays on its feet: a glancing trunk does not throw it about (owner message 434)');
ok(by(r => r.st == 'flop').every(r => r.up != null && r.up <= 1.85), 'a flop is a short tumble: up again within 1.85 s (at most 1.3 down, then it gets up)');
ok(by(r => r.st == 'caught' || r.st == 'other').every(r => r.far < 1.05), 'never latches from further off than its arms reach (about a metre from the bark)');
ok(by(r => r.st == 'caught').every(r => r.hug < .12), 'on the tree it hugs the bark');
ok(rows.every(r => !r.nan), 'no NaN');
ok(rows.every(r => r.inside < .15), 'never inside a trunk');
ok(rows.every(r => r.jump < .25), `no body jumps (worst ${Math.max(...rows.map(r => r.jump)).toFixed(3)} m beyond its speed)`);
/* half a metre in one frame is a visible snap even at 30 fps (owner message 66: nothing jumps) */
ok(rows.every(r => r.bone < .4), `no bone snaps (worst ${Math.max(...rows.map(r => r.bone)).toFixed(3)} m off its own motion in a frame, relative to the pelvis)`);

/* on a tree: up, down, and a leap off */
const climb = await g.E(`(()=>{const t=${JSON.stringify(pick[Math.floor(pick.length / 2)] || {})},q=treesNear0(t),m=G.me,T=trunkOf(q);if(!q)return null;
 setState(m,'ok');m.pos=[q.x+q.r+1.2,0,q.z];m.pos[1]=terrainH(m.pos[0],m.pos[2])+.4;m.vel=[0,0,0];latch(m,q);const dt=${DT};const out={};
 const run=(sec,d)=>{IN.d=d;let j=0;for(let i=0;i<sec/dt;i++){const p0=[...m.pos];T0+=dt;logic(dt);j=max(j,dist(p0,m.pos))}return j};
 const a0=m.tax;out.j1=run(2,{fwd:1});out.up=m.tax-a0;const a1=m.tax;out.j2=run(1,{back:1});out.dn=a1-m.tax;out.st=m.state;
 IN.yaw=m.yaw+PI;IN.pitch=.25;IN.e.jump=1;out.j3=run(.1,{});const tx=m.tax;out.left=m.state;let land=0;for(let i=0;i<3/dt&&!m.ground;i++){T0+=dt;logic(dt);land+=dt}out.land=land;out.away=trunkNear(T,m.pos).d-trunkNear(T,m.pos).r;out.fin=m.state;
 return JSON.stringify(out)})()`).then(s => s && JSON.parse(s));
if (climb) {
  console.log(`climb: up ${climb.up.toFixed(2)} m in 2 s, down ${climb.dn.toFixed(2)} m in 1 s, leap off -> ${climb.left}, lands after ${climb.land.toFixed(2)} s ${climb.away.toFixed(1)} m from the bark (${climb.fin}); worst frame moves ${climb.j1.toFixed(3)}/${climb.j2.toFixed(3)}/${climb.j3.toFixed(3)} m`);
  ok(climb.up > 1.5 && climb.dn > .5, 'it climbs up and down the trunk');
  ok(climb.left == 'ok' && climb.land > .2 && climb.away > 1.2, 'a leap off flies clear of the trunk and lands');
  const cl = await g.E(`monMul(G.me,'climb')`);   // the Pale One climbs quicker with its sight on (39b-monsters): its hands move that much more in a frame
  ok(climb.j1 < .2 * cl && climb.j2 < .2 * cl, 'climbing moves smoothly');
}
await g.close();
if (fails.length) { console.log(`${fails.length} failed`); process.exitCode = 1 } else console.log('tree ok');
