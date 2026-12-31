// The creature's blows and grabs, frame by frame, seen from the side in daylight, with numeric checks.
// Scenes (only=a,b,...):
//   swipe   a combo of claw swipes at a standing hunter
//   group   one swipe at three hunters standing together: it should hit all three
//   smash   hold attack: the overhead smash
//   barge   attack while sprinting at a hunter
//   stomp   attack at a hunter lying on the ground
//   grab    the grab button: lift, carry a few steps, then finish (grab0: neck, grab: torn in two)
//   throw   grab, then throw them
//   slam    grab, then slam them into the ground
//   tree    leaps at a trunk: a good angle (it catches) and a glancing one (it flops and ragdolls)
//   swim    swimming in deep water, it swipes at a hunter in the water with it (test-monster-swim.mjs)
// Every frame it measures: the largest jump of any joint of anyone in the scene (warping), the gap between the
// creature's hands and the held body, and prints the worst. Pictures every few frames go to out/.
// Usage: node scripts/shots-monster-combat.mjs [only=swipe,grab] [out=.shots-gp/mcombat] [every=4] [shots=1] [gl=1] [pow=0]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'swipe,group,smash,barge,stomp,grab,grab0,throw,slam,tree,swim').split(','), EVERY = +arg('every', 4), SHOTS = arg('shots', '1') == '1', VERB = arg('v', '0') == '1', TRACE = arg('trace', '0') == '1';
const g = await boot({out: arg('out', '.shots-gp/mcombat'), role: 'm', w: +arg('w', 720), h: +arg('h', 420), day: arg('day', '1') == '1'});
/* gl=1: pictures read straight from the game's canvas (it keeps its drawing buffer under test) instead of a page
   screenshot, which waits on the compositor and times out on a heavily loaded machine; no HUD in them */
if (arg('gl', '') == '1') {
  const {writeFileSync} = await import('node:fs');
  g.shot = async name => { const u = await g.E(`$('c').toDataURL('image/png')`); const f = `${g.out}/${name}.png`; writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log('shot', name); return f };
}
await g.E(`window.__NOPOST=1;for(const h of hunters())h.ai=null;0`);
if (arg('pow', '') == '0') await g.E(`G.me.pow=0;0`);   // its sight off: the body itself is seen
/* a flat open spot, everyone else far away */
await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*7,z=m.pos[2]+(floor(i/30)-15)*7;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<7)c++});const sl=abs(terrainH(x+4,z)-terrainH(x-4,z))+abs(terrainH(x,z+4)-terrainH(x,z-4));const s=c*3+sl*2+(propHit([x,terrainH(x,z)+1,z],6)?20:0)+(structAt(x,z)?50:0)+([[0,0],[5,0],[-5,0],[0,5],[0,-5]].some(q=>waterAt(x+q[0],z+q[1])!=null)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+60+o.id*3,0,best[1]-60];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}return best})()`);
/* joint tracker: worst single-frame move of any joint, and of the held body from the hands */
await g.E(`window.__trk=()=>{const out={jump:0,who:'',gap:0,gapAt:''};for(const e of G.ents){const W=e.rig&&e.rig.w;if(!W||!W.pel)continue;const o=e.__lp||{};for(const k of ['pel','che','hea','haL','haR','anL','anR']){const p=W[k];if(!p)continue;if(o[k]){const d=dist(p,o[k]);if(d>out.jump){out.jump=d;out.who=(e.mon?'M':'H'+e.id)+'.'+k;out.at=(o[k].map(x=>x.toFixed(1))+'->'+p.map(x=>x.toFixed(1)))+' pos '+e.pos.map(x=>x.toFixed(1))+' '+e.state+(e.rig.rag?' rag':'')}}o[k]=[...p]}e.__lp=o}
 const m=G.me,v=m.vic!=null&&G.ents.find(x=>x.id==m.vic);if(v&&v.rig.w.che&&m.rig.w.haL&&(m.state=='hold'||m.state=='kill')){const H=mix3(m.rig.w.haL,m.rig.w.haR,.5),P=v.rig.w;let b=9,bk='';for(const k of ['che','spi','pel','nec']){const d=dist(P[k],H);if(d<b){b=d;bk=k}}out.gap=b;out.gapAt=bk}return out};0`);
/* without drawing, the camera does not follow: keep it where the default view would be (behind, above and to the right of
   the creature, looking the way IN.yaw/IN.pitch say), so its aim (and so its look) is what a player's would be */
await g.E(`window.__cam=()=>{const m=G.me,y=IN.yaw,p=IN.pitch,f=[sin(y),0,cos(y)],lf=[cos(y),0,-sin(y)];CAMV.force=null;CAMV.pos=add(m.pos,add(add(mul(f,-5.8),mul(lf,-2.1)),[0,3.5,0]));CAMV.D=[sin(y)*cos(p),sin(p),cos(y)*cos(p)]};0`);
/* every blow that lands, by whom and how hard */
await g.E(`if(!window.__H0){window.__H0=monHitH;monHitH=function(m,H,d,...r){__hits.push('H'+H.id+' '+d.toFixed(0)+' '+(r[2]||''));return __H0(m,H,d,...r)}}window.__hits=[];0`);
const reset = (r = 3, side = 0, js = '') => g.E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.vic=null;m.tool=null;m.stag=0;m.slow=0;m.vel=[0,0,0];m.ground=true;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;m.life=m.maxLife;m.combo=0;IN.yaw=0;IN.pitch=-.12;IN.d={};IN.e={};S.fp=0;
 for(const o of hunters()){o.ai=null;setState(o,'ok');o.life=maxLife(o);o.limb=[1,1,1,1];o.brk=[0,0,0,0];o.wound=[0,0,0,0];o.cut=[0,0,0,0];o.by=null;o.grabT=0;o.vel=[0,0,0];o.headless=0;o.torn=0;o.kst=0;o.gore=0;o.dz=0;o.bal=0;o.rig.rag=null;o.pos=[__O[0]+60+o.id*3,0,__O[1]-60];o.pos[1]=terrainH(o.pos[0],o.pos[2])}
 const h=hunters()[0];h.pos=[m.pos[0]+${side},0,m.pos[2]+${r}];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=PI;${js};return 0})()`);
/* the camera beside the action, looking across it */
const side = (d = 7.5) => g.E(`(()=>{const m=G.me,h=hunters()[0],c=mix3(m.pos,h.pos,.5);c[1]+=1.3;CAMV.force=[add(c,[${d},1.2,-1]),norm(sub(c,add(c,[${d},1.2,-1]))),.55];return 0})()`);
const run = async (name, frames, each = () => {}, every = EVERY) => {
  let worst = {jump: 0}, gmax = 0, gsum = 0, gn = 0;
  await g.E(`__trk();__hits=[];0`);
  for (let i = 0; i < frames; i++) {
    await each(i);
    let t;
    if (SHOTS && i % every == 0) { await side(); await g.tick(1, 1 / 30); await g.shot(`${name}-${String(i).padStart(3, '0')}`); t = await g.E(`__trk()`) }
    /* frames without a picture: sim and rigs only, in one call (drawing every frame costs the headless renderer memory) */
    else t = await g.E(`(()=>{__cam();T0+=1/30;logic(1/30);return __trk()})()`);
    if (i > 1 && t.jump > worst.jump) worst = {...t, i};
    if (TRACE) console.log(`  ${name} ${i}`, await g.E(`(()=>{const m=G.me,a=m.anim,f=dirOf(m.yaw),lf=[f[2],0,-f[0]];return (performance.memory.usedJSHeapSize/1e6|0)+'MB '+m.state+' '+(a?a.n+(a.v?a.v:'')+' t'+(a.t||0).toFixed(2)+(a.rel!=null?' rel'+a.rel.toFixed(2):''):'-')+' v'+hypot(m.vel[0],m.vel[2]).toFixed(1)+' yaw'+m.yaw.toFixed(2)+' |'+hunters().filter(h=>dist(h.pos,m.pos)<16).map(H=>{const v=sub(H.pos,m.pos);return ' H'+H.id+' r'+hypot(v[0],v[2]).toFixed(1)+' b'+atan2(v[0]*lf[0]+v[2]*lf[2],v[0]*f[0]+v[2]*f[2]).toFixed(2)+' '+H.state+' '+H.life.toFixed(0)}).join('')})()`));
    if (VERB && t.jump > .25) console.log(`  ${name} @${i}: ${t.who} moved ${t.jump.toFixed(2)} m ${t.jump>1?t.at:''} |`, await g.E(`(()=>{const m=G.me;return m.state+' '+(m.anim?m.anim.n+' t'+(m.anim.t||0).toFixed(2):'-')+' quad '+(m.rig.quad||0).toFixed(2)})()`));
    if (t.gap) { gmax = Math.max(gmax, t.gap); gsum += t.gap; gn++ }
  }
  const st = await g.E(`(()=>{const m=G.me;return 'monster '+m.state+(m.anim?' '+m.anim.n:'')+' life '+m.life.toFixed(0)+' | '+hunters().filter(h=>dist(h.pos,m.pos)<20).map(h=>'H'+h.id+' '+h.state+' '+h.life.toFixed(0)).join(', ')})()`);
  console.log(`  ${name} blows landed: ${(await g.E('__hits.join(", ")')) || 'none'}`);
  console.log(`${name}: worst joint jump ${worst.jump.toFixed(3)} m (${worst.who} @${worst.i})` + (gn ? `, hands-to-body gap max ${gmax.toFixed(2)} m mean ${(gsum / gn).toFixed(2)} m` : '') + ' | ' + st);
};
const settle = n => g.E(`for(let i=0;i<${n};i++){__cam();T0+=1/30;logic(1/30)}0`);
const press = k => g.E(`IN.e.${k}=1;0`);
if (ONLY.includes('swipe')) {
  await reset(2.6); await settle(6);
  await run('swipe', 60, async i => { if (i == 0 || i == 16 || i == 32) await press('atk') });
}
if (ONLY.includes('group')) {
  await reset(2.3, 0, `const o=hunters();for(const[i,a]of[[1,.75],[2,-.75]]){const q=o[i];if(!q)continue;q.pos=[m.pos[0]+sin(a)*2.2,0,m.pos[2]+cos(a)*2.2];q.pos[1]=terrainH(q.pos[0],q.pos[2]);q.yaw=q.look=PI}`); await settle(6);
  await run('group', 40, async i => { if (i == 0) await press('atk') });
}
if (ONLY.includes('smash')) {
  await reset(2.4); await settle(6);
  await run('smash', 54, async i => { if (i == 0) { await press('atk'); await g.E(`IN.d.atkh=1;0`) } if (i == 26) await g.E(`IN.d.atkh=0;0`) });
}
if (ONLY.includes('barge')) {
  await reset(12, 0, `const q=hunters()[1];if(q){q.pos=[m.pos[0]+.8,0,m.pos[2]+13.2];q.pos[1]=terrainH(q.pos[0],q.pos[2])}`); await settle(6);
  /* gallop at them; attack once the first is about 2.5 m ahead */
  let went = 0;
  await run('barge', 50, async i => { await g.E(`IN.d.fwd=1;IN.d.run=1;0`); if (!went && await g.E(`dist2(hunters()[0].pos,G.me.pos)<2.6`)) { went = 1; await press('atk') } });
  await g.E(`IN.d={};0`);
}
if (ONLY.includes('stomp')) {
  await reset(2.0, 0, `fall(h,'trip');h.fallK=[0,0,1]`); await settle(50);
  await run('stomp', 46, async i => { if (i == 0 || i == 24) await press('atk') });
}
for (const [nm, kv] of [['grab', 1], ['grab0', 0]]) {
  if (!ONLY.includes(nm)) continue;
  await reset(2.2); await settle(6);
  await run(nm, 160, async i => { if (i == 0) await press('grab'); if (i >= 30 && i < 60) await g.E(`IN.d.fwd=1;0`); if (i == 60) await g.E(`IN.d={};G.me.kvWant=${kv};0`); if (i == 66) await press('grab') }, 5);
}
if (ONLY.includes('throw')) {
  await reset(2.2); await settle(6);
  await run('throw', 80, async i => { if (i == 0) await press('grab'); if (i == 34) await press('thr') });
}
if (ONLY.includes('slam')) {
  await reset(2.2); await settle(6);
  await run('slam', 80, async i => { if (i == 0) await press('grab'); if (i == 34) await press('atk') });
}
if (ONLY.includes('tree')) {
  for (const [nm, off] of [['tree-good', 0], ['tree-bad', 1]]) {
    /* the nearest stout trunk, the creature 6 m out from it: straight at it, or skimming past its edge */
    await g.E(`(()=>{const m=G.me;let b=null,bd=1e9;treesNear(__O[0],__O[1],t=>{if(t.sp==null||t.r<.22)return;const d=hypot(t.x-__O[0],t.z-__O[1]);if(d<bd){bd=d;b=t}});if(!b)for(let r=10;r<80&&!b;r+=10)treesNear(__O[0]+r,__O[1],t=>{if(!b&&t.sp!=null&&t.r>.22)b=t});window.__TR=b;
     setState(m,'ok');m.anim=null;m.vel=[0,0,0];m.ground=true;const a=1.1;m.pos=[b.x-sin(a)*6.5+${off}*cos(a)*1.7,0,b.z-cos(a)*6.5-${off}*sin(a)*1.7];m.pos[1]=terrainH(m.pos[0],m.pos[2]);const yaw=atan2(b.x-m.pos[0]+${off}*cos(a)*2.6,b.z-m.pos[2]-${off}*sin(a)*2.6);m.yaw=m.look=yaw;IN.yaw=yaw;IN.pitch=.15;IN.d={};IN.e={};
     for(const o of hunters())o.pos=[b.x+60,0,b.z+60];return 0})()`);
    await settle(4);
    const sideT = () => g.E(`(()=>{const m=G.me,b=__TR,c=mix3(m.pos,[b.x,m.pos[1],b.z],.5);c[1]+=1.6;const a=atan2(b.x-m.pos[0],b.z-m.pos[2])+PI/2;const o=add(c,[sin(a)*9,2,cos(a)*9]);CAMV.force=[o,norm(sub(c,o)),.6];return 0})()`);
    let worst = 0, wAt = '';
    await g.E(`__trk();IN.d.jump=1;0`);
    for (let i = 0; i < 70; i++) {
      if (i == 18) await g.E(`IN.d.jump=0;IN.d.act=1;0`);
      if (SHOTS && i % 3 == 0) { await sideT(); await g.tick(1, 1 / 30); await g.shot(`${nm}-${String(i).padStart(3, '0')}`) }
      else await g.E(`__cam();T0+=1/30;logic(1/30);0`);
      const t = await g.E(`__trk()`); if (i > 1 && t.jump > worst) { worst = t.jump; wAt = t.who + '@' + i }
    }
    await g.E(`IN.d={};0`);
    console.log(nm, 'state', await g.E(`G.me.state+' '+(G.me.rig.rag?'ragdoll':'')`), 'worst joint jump', worst.toFixed(3), wAt);
  }
}
if (ONLY.includes('swim')) {
  /* the deepest water near: the creature swimming in it, a hunter 2.6 m in front, in the water too */
  const sp = await g.E(`(()=>{const m=G.me;let best=null,bd=0;const D=(x,z)=>{const w=waterInfo(x,z);return w?w.d:0};for(let i=0;i<40000;i++){const x=m.pos[0]+(i%200-100)*4,z=m.pos[2]+(floor(i/200)-100)*4;const d=min(D(x,z),D(x+1.5,z),D(x,z+1.5));if(d>bd){bd=d;best=[x,z]}}return best&&bd>WBODY_M.hip*WBODY_M.swimIn+.15?best:null})()`);
  if (!sp) console.log('swim: no water deep enough for it to swim on this world');
  else {
    await g.E(`(()=>{const m=G.me,h=hunters()[0],S=${JSON.stringify(sp)},L=waterInfo(S[0],S[1]).L;setState(m,'ok');m.anim=null;m.cd=0;m.combo=0;m.tool=null;m.vel=[0,0,0];m.pos=[S[0],L-2,S[1]];m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.1;
      for(const o of hunters())o.pos=[S[0]+60,0,S[1]+60];for(let i=0;i<45;i++){__cam();T0+=1/30;logic(1/30)}
      setState(h,'ok');h.life=maxLife(h);h.pos=[m.pos[0]+sin(m.yaw)*2.6,L-1.2,m.pos[2]+cos(m.yaw)*2.6];h.vel=[0,0,0];return 0})()`);
    const look = () => g.E(`(()=>{const m=G.me,h=hunters()[0];IN.yaw=atan2(h.pos[0]-m.pos[0],h.pos[2]-m.pos[2]);IN.pitch=-.1;return 0})()`);
    for (let i = 0; i < 8; i++) { await look(); await g.E(`__cam();T0+=1/30;logic(1/30);0`) }
    await run('swim', 36, async i => { await look(); if (i == 0) await press('atk') }, 3);
  }
}
await g.close();
