// The creature and walls (owner message 84, docs/work/monster-combat.md): it never attacks, grabs or stomps anyone
// through a wall, its body never shows through one, and someone in its hands never goes through one either.
// Node only (no browser): a cabin and a barn from the world, the creature outside a wall, a hunter just inside.
//  - swipe, smash, grab, stomp at someone inside, from outside the wall: no damage, no grab
//  - the same blows through the open door (or the barn's side opening) still land (walls block, doors do not)
//  - pushing into the wall, swiping and turning against it: no joint of its body is inside the building
//  - carrying someone along a wall: no joint of theirs goes inside
// Usage: node scripts/test-monster-walls.mjs [seed=5]
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await bootNode({role: 'm', seed: +arg('seed', 5)});
const fails = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg) };
const DT = 1 / 60;
/* (this is about walls that still stand: breaking them is test-walls) */
await g.E(`for(const k in WALL_TOUGH)WALL_TOUGH[k]=1e9;window.__NOPOST=1;for(const e of G.ents)if(e!==G.me)e.ai=null;
 window.__reset=()=>{const m=G.me,H=hunters();Object.assign(m,{state:'ok',anim:null,vic:null,vel:[0,0,0],cd:0,stag:0,combo:0,qAtk:0,hs:0,tool:null,charge:0,life:m.maxLife,hitT:-99,turn:0});IN.d={};IN.e={};
  for(const h of H){Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],dz:0,bal:0,daze:0,kst:0,torn:0,headless:0,frozen:0,deadT:0,vel:[0,0,0],ground:true,by:null,grabT:0,prone:false,crouch:false,flyT:0,stun:0,fallK:null,tool:null,lt:null,hurtT:-9,scrN:0,ai:null});h.rig.rag=null;h.rig.first=1;h.pos=[m.pos[0]+300+h.id*7,0,m.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);refreshHold(h)}};
 /* a building's local spot (u across, w along) to the world, standing on the floor or the ground */
 window.__at=(s,u,w)=>{const q=toW(s,u,w);return [q[0],surf(q[0],q[1],s.h+.5),q[1]]};
 window.__place=(e,p,face)=>{e.pos=[...p];e.vel=[0,0,0];e.ground=true;if(face){e.yaw=e.look=atan2(face[0]-p[0],face[2]-p[2])}if(e===G.me){IN.yaw=e.yaw;IN.pitch=-.15}e.rig.first=1};
 window.__run=(sec,f)=>{for(let i=0;i<Math.round(sec/${DT});i++){f&&f(i);T0+=${DT};__aim();logic(${DT})}};
 /* how deep any joint of e's body is inside building s (0 = none) */
 window.__inside=(e,s)=>{const B=HOUSE[s.t],W=e.rig.w;let d=0;for(const k in W){const p=W[k];if(!Array.isArray(p)||p.length!=3||!/^(pel|spi|che|nec|hea|hi|kn|an|ba|sh|el|wr|ha)/.test(k))continue;const[u,w]=toLoc(s,p[0],p[2]),y=p[1]-s.h;if(y<0||y>B.h)continue;/* the door opening is outside */if(w>B.l-.4&&abs(u)<B.door)continue;d=max(d,min(B.w-abs(u),B.l-abs(w)))}return +d.toFixed(2)};0`);

const houses = JSON.parse(await g.E(`JSON.stringify(REGL.filter(r=>(r.t=='cabin'||r.t=='barn')&&r.h!=null).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z)).slice(0,6).map(r=>REGL.indexOf(r)))`));
let tested = 0;
for (const t of ['cabin', 'barn']) {
  const idx = houses.find(i => g.ev(`REGL[${i}].t`) == t);
  if (idx == null) { console.log(`no ${t} near the middle of this map`); continue }
  tested++;
  const S = `REGL[${idx}]`, w0 = t == 'barn' ? -4.6 : -.5;   /* a stretch of wall without a hole in it (the barn has holes people fit through: BARN_HOLES) */
  console.log(`-- ${t} at ${g.ev(`${S}.x|0`)}, ${g.ev(`${S}.z|0`)}`);
  /* the creature outside the side wall (u = +w + .95), someone just inside it (u = +w - .55), 1.5 m apart */
  const blow = (setup, act, sec = 1.6) => JSON.parse(g.ev(`(()=>{__reset();const s=${S},B=HOUSE[s.t],m=G.me,h=hunters()[0];const pm=__at(s,B.w+.95,.3),ph=__at(s,B.w-.55,.3);__place(m,pm,ph);__place(h,ph,pm);${setup};__run(.3);const l0=h.life;${act};let held=0;__run(${sec},i=>{if(h.state=='held')held++});return JSON.stringify({hurt:+(l0-h.life).toFixed(1),held,st:h.state,anim:m.anim&&m.anim.n,mi:__inside(m,s)})})()`));
  const sw = blow('', 'IN.e.atk=1');
  console.log(`  swipe at someone inside: ${sw.hurt} damage`); ok(sw.hurt == 0, `${t}: a swipe does not go through the wall`);
  const sm = blow('', 'IN.e.atk=1;IN.d.atkh=1', 1.2); g.ev('IN.d.atkh=0');
  console.log(`  smash: ${sm.hurt} damage`); ok(sm.hurt == 0, `${t}: a smash does not go through the wall`);
  const gr = blow('', 'IN.e.grab=1');
  console.log(`  grab: held ${gr.held} frames`); ok(gr.held == 0, `${t}: it cannot grab anyone through the wall`);
  const st = blow(`setState(h,'down');h.downT=30`, 'IN.e.atk=1');
  console.log(`  attack at someone lying inside: ${st.hurt} damage`); ok(st.hurt == 0, `${t}: no stomp through the wall`);
  /* through the door: the creature outside the doorway, them standing in it */
  const dr = JSON.parse(g.ev(`(()=>{__reset();const s=${S},B=HOUSE[s.t],m=G.me,h=hunters()[0];const pm=__at(s,0,B.l+2.0),ph=__at(s,0,B.l-.2);__place(m,pm,ph);__place(h,ph,pm);__run(.3);const l0=h.life;IN.e.atk=1;__run(1.4);return JSON.stringify({hurt:+(l0-h.life).toFixed(1),d:+dist(m.pos,h.pos).toFixed(2)})})()`));
  console.log(`  swipe through the open door: ${dr.hurt} damage`); ok(dr.hurt > 5, `${t}: a blow through the open doorway lands`);
  /* pushing into the wall, swiping, turning along it: its body stays outside */
  const pu = JSON.parse(g.ev(`(()=>{__reset();const s=${S},B=HOUSE[s.t],m=G.me;const pm=__at(s,B.w+2.2,${w0}),c=__at(s,0,${w0});__place(m,pm,c);let mx=0,at='';
    __run(5,i=>{IN.d.fwd=1;if(i%50==0)IN.e.atk=1;if(i>150){IN.yaw+=.012}const d=__inside(m,s);if(d>mx){mx=d;at=i+' '+(m.anim?m.anim.n:'walk')}});IN.d={};return JSON.stringify({mx,at})})()`));
  console.log(`  pushing into the wall and swiping: deepest joint inside ${pu.mx} m (${pu.at})`); ok(pu.mx < .12, `${t}: its body never goes through the wall`);
  if (t == 'barn') {   /* along the hole: a claw may reach in through it, and nothing goes through the boards beside it */
    const ho = JSON.parse(g.ev(`(()=>{__reset();const s=${S},B=HOUSE[s.t],m=G.me,H=BARN_HOLES.find(h=>h[0]>0);const w=(H[1]+H[2])/2,pm=__at(s,B.w+2.2,w-1.5),c=__at(s,0,w-1.5);__place(m,pm,c);let mx=0,at='',body=0;
      __run(6,i=>{IN.d.fwd=1;if(i%50==0)IN.e.atk=1;if(i>60)IN.yaw+=.012;const W=m.rig.w,A=[m.pos[0],m.pos[1]+1.5,m.pos[2]];const p=toLoc(s,m.pos[0],m.pos[2]);if(abs(p[0])<B.w)body=1;
       for(const k in W){const q=W[k];if(!Array.isArray(q)||q.length!=3||!/^(pel|spi|che|nec|hea|kn|an|ba|sh|el)/.test(k)||q[1]<s.h)continue;const l=toLoc(s,q[0],q[2]),d=min(B.w-abs(l[0]),B.l-abs(l[1]));if(d>mx&&wallHit(A,q)){mx=d;at=k+' '+l[1].toFixed(2)}}});IN.d={};return JSON.stringify({mx:+mx.toFixed(2),at,body})})()`));
    console.log(`  along the hole in the boards: deepest joint through boards ${ho.mx} m (${ho.at})`); ok(ho.mx < .15 && !ho.body, 'barn: at a hole made for people it does not come in, and nothing of it goes through the boards');
  }
  /* carrying someone along and into the wall */
  const ca = JSON.parse(g.ev(`(()=>{__reset();const s=${S},B=HOUSE[s.t],m=G.me,h=hunters()[0];const pm=__at(s,B.w+3.2,${w0}-.5),c=__at(s,0,${w0}-.5);__place(m,pm,c);const f=dirOf(m.yaw);__place(h,add(m.pos,mul(f,1.8)),m.pos);__run(.3);IN.e.grab=1;__run(1.2);const held=h.state=='held';let mx=0,mm=0,nf=0;
    __run(4,i=>{IN.d.fwd=1;if(i>120)IN.yaw+=.01;{const q=__inside(h,s);mx=max(mx,q);if(q>=.15)nf++}mm=max(mm,__inside(m,s))});IN.d={};return JSON.stringify({held,still:h.state=='held',mx,mm,nf})})()`));
  console.log(`  carrying someone into the wall: held ${ca.held} (still ${ca.still}); their deepest joint inside ${ca.mx} m, its own ${ca.mm} m`);
  /* (a foot that swings may dip into the boards for a frame, no more) */ ok(ca.held && ca.mx < .25 && ca.nf < 3 && ca.mm < .12, `${t}: someone in its hands never goes through the wall`);
}
ok(tested == 2, 'found a cabin and a barn to test');
await g.close();
if (fails.length) { console.log(`${fails.length} failed`); process.exitCode = 1 } else console.log('walls ok');
