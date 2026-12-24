// The aim dot: does it show where the action really lands?
// - Throws: the dot's predicted landing point against where the thrown thing actually comes down (hunter rock, the
//   creature's rock and boulder), at several pitches. Error must stay small next to the throw distance.
// - Guns: the dot's ray against the direction the shot really travels.
// - Screenshots of the dot in play: hunter third person with a shotgun (dot + spread ring), hunter first person with a
//   rock (the dot on the arc's landing point), the creature aiming a throw, the creature with claws locked on a person,
//   and the touch layout where the creature gets a Throw button (which grabs when its hands are empty).
// Usage: node scripts/test-aim-dot.mjs [out=dir] [shots=0 to skip screenshots] [role=h|m]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const SHOTS = arg('shots', '1') != '0', ONLY = arg('role', '');
let fails = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++ };

/* a flat open spot near the start, with the other people moved out of the way */
const OPEN = `(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(i%20-10)*6,z=m.pos[2]+(floor(i/20)-10)*6;if(waterAt(x,z)!=null)continue;/* a lake is flat and open too */let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<16)c++});const sl=abs(terrainH(x+8,z)-terrainH(x-8,z))+abs(terrainH(x,z+8)-terrainH(x,z-8));const s=c*3+sl*2+(propHit([x,terrainH(x,z)+1,z],10)?20:0)+(structAt(x,z)?50:0)/* not under a roof */;if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+60+o.id*3,0,best[1]+60];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}return best})()`;
/* put me at the open spot, facing +z, with a fresh item in my hands */
const place = (k, extra = '') => `(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.use=null;m.act=null;m.vel=[0,0,0];m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;IN.yaw=0;IN.d={};IN.e={};IN.rmb=0;IN.thw=0;
 if(m.lt)m.lt=null;m.tool=${k ? `{id:G.nid++,k:'${k}',s:.6${k == 'shotgun' ? ',ammo:2' : ''}}` : 'null'};refreshHold&&!m.mon&&refreshHold(m);${extra};return 0})()`;

/* the third-person camera without drawing a frame (drawing is only needed for screenshots) */
const CAM = `(()=>{const m=G.me,y=IN.yaw,p=IN.pitch,D=[sin(y)*cos(p),sin(p),cos(y)*cos(p)];CAMV.D=D;CAMV.pos=add(m.pos,[-sin(y)*(m.mon?5.8:3.2),m.mon?3.6:2.1,-cos(y)*(m.mon?5.8:3.2)]);return 0})()`;
const logic = (g, n) => g.E(`for(let i=0;i<${n};i++){${CAM.replace('return 0', '')};T0+=1/30;logic(1/30)}0`);
for (const role of ['h', 'm'].filter(r => !ONLY || r == ONLY)) {
  const g = await boot({out: arg('out', '.shots-gp/aim-dot'), role, w: 640, h: 400});
  await g.E(`window.__NOPOST=1;0`);
  console.log('open spot', await g.E(OPEN));
  const kinds = role == 'h' ? ['rock'] : ['rock', 'boulder'];
  for (const k of kinds) for (const pitch of [-.15, .05, .25]) {
    await g.E(place(k));
    /* aim: hold the aim button (the creature, or anything a hunter throws with Aim); a hunter's rock throws on Use */
    await g.E(`IN.pitch=${pitch};${role == 'm' || k != 'rock' ? 'IN.rmb=1;throwAimDown();' : ''}0`);
    await logic(g, 6);
    const pred = await g.E(`(()=>{const a=aimPoint(G.me);return a.p})()`);
    /* let go: the throw */
    await g.E(role == 'm' ? `IN.rmb=0;throwAimUp();0` : `IN.e.thr=1;0`);
    /* follow it: the dot promises where it first comes down (it may bounce or roll on from there) */
    const r = await g.E(`(()=>{const m=G.me;let it=null,first=null,n=0;for(let i=0;i<600;i++){if(!it&&!m.tool)it=G.items[G.items.length-1];
      if(it&&!first){const R=flyRad(it),gy=surf(it.p[0],it.p[2],it.p[1]+.25);const hv=it.v?hypot(it.v[0],it.v[2]):0;/* the ground, or a sudden stop against a trunk */if(n>2&&(it.p[1]<gy+R+.12||hv<it.hv0*.6))first=[...it.p];it.hv0=hv;n++}
      if(it&&!it.fly)break;T0+=1/60;logic(1/60)}
      return it?{k:it.k,p:first||it.p,rest:it.p,fly:it.fly,from:m.pos}:null})()`);
    if (!r) { check(false, `${role} ${k} pitch ${pitch}: nothing was thrown`); continue }
    const e = Math.hypot(r.p[0] - pred[0], r.p[2] - pred[2]), d = Math.hypot(pred[0] - r.from[0], pred[2] - r.from[2]);
    const roll = Math.hypot(r.rest[0] - r.p[0], r.rest[2] - r.p[2]);
    check(e < Math.max(1.2, d * .08), `${role} ${r.k} pitch ${pitch}: dot ${d.toFixed(1)} m away, came down ${e.toFixed(2)} m from it, then went on ${roll.toFixed(1)} m${r.fly ? ' (still moving)' : ''}`);
  }
  if (role == 'h') {
    /* a gun: the dot's ray and the shot's direction */
    await g.E(place('shotgun'));
    for (const pitch of [-.1, .08]) {
      await g.E(`IN.pitch=${pitch};IN.rmb=1;0`); await logic(g, 4);
      const r = await g.E(`(()=>{const m=G.me,a=aimPoint(m),o=add(m.pos,[0,1.45,0]),d=norm(sub(a.p,o));const I=readInput(m);T0+=1/30;logic(1/30);const s=aimFrom(m,o);/* the way the shot really goes */return {ang:acos(clamp(dot(d,s),-1,1))*57.3,dist:a.t,ring:a.ring}})()`);
      check(r.ang < 2.5, `shotgun pitch ${pitch}: dot vs shot direction ${r.ang.toFixed(2)} deg (dot at ${(+r.dist).toFixed(1)} m, ring ${(+r.ring).toFixed(2)} m)`);
    }
    await g.E(`IN.rmb=0;0`);
  }
  if (SHOTS) {
    const shotDot = async (name, setup, frames = 8) => {
      await g.E(setup); await g.tick(frames, 1 / 30);
      const st = await g.E(`(()=>{const d=document.getElementById('aimdot'),r=document.getElementById('aimring');return {dot:d&&d.style.opacity,tf:d&&d.style.transform,bg:d&&d.style.backgroundColor,ring:r&&r.style.opacity}})()`);
      console.log(name, JSON.stringify(st));
      await g.shot(name);
      return st;
    };
    if (role == 'h') {
      await g.E(`window.DAY=0;0`);
      /* a tree to aim the shotgun at */
      await g.E(`(()=>{const m=G.me;let q=null,b=1e9;for(let gx=-18;gx<=18;gx+=TS)for(let gz=-18;gz<=18;gz+=TS)treesNear(m.pos[0]+gx,m.pos[2]+gz,t=>{const d=hypot(t.x-m.pos[0],t.z-m.pos[2]);if(t.sp!=null&&d>6&&d<b){b=d;q=t}});window.__tr=q||{x:m.pos[0],z:m.pos[2]+20};return 0})()`);
      let st = await shotDot('h-3p-shotgun', place('shotgun', `S.fp=0;const t=__tr;m.yaw=m.look=IN.yaw=atan2(t.x-m.pos[0],t.z-m.pos[2]);IN.pitch=0;IN.rmb=1`));
      check(st.dot >= .45, /* .5: fainter, out of reach */ 'dot visible with a shotgun in third person');
      st = await shotDot('h-1p-rock', place('rock', `S.fp=1;IN.yaw=.3;IN.pitch=-.05`));
      check(st.dot >= .45, /* .5: fainter, out of reach */ 'dot visible with a rock in first person');
      st = await shotDot('h-1p-hands', place(null, `S.fp=1;IN.yaw=.3;IN.pitch=-.3`));
      check(st.dot >= .45, /* .5: fainter, out of reach */ 'dot visible bare handed (reach)');
      await g.E(`S.fp=0;IN.rmb=0;0`);
    } else {
      await g.E(`window.DAY=0;0`);
      let st = await shotDot('m-aim-rock', place('rock', `IN.pitch=.05;IN.rmb=1;throwAimDown()`));
      check(st.dot >= .45, /* .5: fainter, out of reach */ 'creature: dot visible while aiming a throw');
      /* a hunter in front: claws lock on, the dot turns ember */
      st = await shotDot('m-claw-lock', place(null, `const h=hunters()[0];h.pos=[m.pos[0]+.6,0,m.pos[2]+3.2];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=0;h.state='ok';IN.pitch=-.1`));
      check(st.dot > .5 && /232, 105, 43/.test(st.bg || ''), 'creature: dot locks on a hunter in reach (ember) ' + st.bg);
      /* touch: Throw appears only with something in its fist */
      await g.E(`S.input='auto';setDev('touch',true);buildTouch();0`);
      await g.E(place(null)); await g.tick(2, 1 / 30);
      await g.E(place('rock')); await g.tick(2, 1 / 30);
      const t1 = await g.E(`!!TB.throw&&!TB.throw.hidden`);
      check(t1, `touch Throw button: shown holding a rock ${t1} (empty-handed the same button grabs)`);
      await g.shot('m-touch-throw');
    }
  }
  await g.close();
}
console.log(fails ? `${fails} FAILED` : 'aim dot ok');
if (fails) process.exitCode = 1;
