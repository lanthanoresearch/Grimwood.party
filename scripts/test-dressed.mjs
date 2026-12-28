// You on the main menu, on the character screen and on a profile are dressed as you are in the game (owner message 246:
// "it looks great in game, but when it's on the menu or you're looking at the profile, it looks wrong and it clips
// through stuff"). Runs in Node (lib-node-game: the whole game, no browser); what is worn is drawn by the small software
// renderer of the clothes test (lib-body-raster). Fails when
//   - a picture of you turned round (a profile you turn with your finger) is not the same settled person seen from another
//     side, or its light does not come along;
//   - turning yourself on the menu or the character screen, slowly or in a flick, twists you: any bone out of its place;
//   - you, or the look you just changed from, are drawn there with the light clothes and the plain body of somebody far off;
//   - a hand comes through a cloak in the poses of these screens; or
//   - the light clothes of somebody far off let the body be seen through the coat.
// Usage: node scripts/test-dressed.mjs [verbose]
import {bootNode} from './lib-node-game.mjs';
import {skin, camera, frame, draw, hangOf} from './lib-body-raster.mjs';
import {LOOK_JS, BODIES, apOf, morphW} from './lib-cloth.mjs';
const verbose = process.argv.includes('verbose');
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 7}); await g.E('window.__FIT=1;0');
const bodies = {}; for (const n of ['man', 'heavywoman', 'thinwoman']) bodies[n] = await apOf(g, BODIES.find(b => b[0] == n)[1]);
/* the farthest any bone's joint is from where it is in a, both seen in the person's own frame (metres) */
await g.E(`window.__own=(e,yaw)=>{const B=e.rig.B,o=[],s=sin(-yaw),c=cos(-yaw);for(let b=0;b<BN;b++){const j=[0,1,2].map(k=>B[b*16+k]*0+B[b*16+12+k]-(k==1?0:e.pos[k]));
  /* two points of each bone: near its middle in the resting body and beside it, so a twist shows as well */
  for(const q of [[0,1,0],[.2,1,0],[0,1,.2]]){const w=[0,1,2].map(k=>B[b*16+k]*q[0]+B[b*16+4+k]*q[1]+B[b*16+8+k]*q[2]+j[k]);o.push([w[0]*c+w[2]*s,w[1],w[2]*c-w[0]*s])}}return o};0`);
const off = (a, b) => Math.max(...a.map((p, i) => Math.hypot(...p.map((x, k) => x - b[i][k]))));

/* 1. a portrait turned */
const port = await g.E(`(()=>{const keep=[gl,portTarget,portOut,drawChars,portProps],o=[];gl=new Proxy(gl,{get:(t,k)=>k=='isContextLost'?()=>false:t[k]});portTarget=()=>({ms:0,read:0});portOut=()=>1;portProps=()=>{};
  drawChars=(P,vp,f,LU,cam,E)=>{const e=E[0],L=Object.values(LU).find(v=>v&&v.length>=16&&v.BYTES_PER_ELEMENT);o.push({cam:[...cam],own:__own(e,e.yaw),yaw:e.yaw,light:L?[...L.slice(0,3)]:null})};
  try{for(const y of [0,.55,1.57,3.14,-2,0])portDraw(${JSON.stringify(bodies.man)},{frame:'full',w:60,h:100,yaw:y,dpr:1})}finally{[gl,portTarget,portOut,drawChars,portProps]=keep}return o})()`);
{
  const yaws = [0, .55, 1.57, 3.14, -2, 0], turnOf = v => Math.atan2(v[0], v[2]), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const d = Math.max(...port.map(p => off(p.own, port[0].own)));
  ok(d < 1e-4, `a portrait turned any way is the same settled person (${(d * 1000).toFixed(2)} mm apart at most)`);
  const a = Math.max(...port.map((p, i) => Math.abs(wrap(turnOf(p.cam) - p.yaw + yaws[i]))));
  ok(a < .01, `and is seen from the side it was turned to (${a.toFixed(3)} rad off at most)`);
  ok(port[0].light && port.every(p => Math.abs(wrap(turnOf(p.light) - turnOf(port[0].light) - (turnOf(p.cam) - turnOf(port[0].cam)))) < .01), 'and its light comes along with the camera');
}

/* 2. you on the menu, turned by a finger: slowly, and in a flick. Held against the same person at the same moments left
   alone (they breathe and shift their weight) */
const poses = {};
for (const [bn, A] of Object.entries(bodies)) {
  const [o, still] = await g.E(`(()=>{const t0=T0,go=turn=>{T0=t0;__seed(5);const o=[];ME.ap={...${JSON.stringify(A)},st:0};menuScene();MENU.swap=MENU.wipe=null;MENU.spin=MENU.spinT=0;const e=G.ents[1],run=(n,sp,nm)=>{for(let i=0;i<n;i++){T0+=1/30;MENU.spin+=sp*turn/30;MENU.spinT=MENU.spin;menuCam(1/30);logic(1/30);if(nm)o.push({n:nm,own:__own(e,e.yaw)})}};
    run(60,0);const B=Float32Array.from(e.rig.B);run(12,2,'slowly');run(12,14,'in a flick');run(90,0,'after it');return{o,B}};const a=go(1),b=go(0);return[a,b]})()`);
  poses[bn] = {menu: still.B, portrait: await g.E(`Float32Array.from(portPerson(cleanAp(${JSON.stringify(A)}),0).rig.B)`)};
  /* (owner: turning the person on the menu takes real steps, not a rigid spin; once the turn ends they settle back) */
  for (const n of ['slowly', 'in a flick']) { const d = Math.max(...o.o.map((x, i) => x.n == n ? off(x.own, still.o[i].own) : 0));
    ok(d > .04 && d < 1.2, `${bn}, turned on the menu, ${n}: the feet take real steps (${(d * 100).toFixed(1)} cm of step at most)`) }
  { const all = o.o.flatMap(x => x.own), sane = all.every(p => p.every(Number.isFinite)) && all.every(p => Math.abs(p[0]) < 1.5 && Math.abs(p[1]) < 3 && Math.abs(p[2]) < 1.5);
    ok(sane, `${bn}, turned on the menu: every joint stays finite and in place`) }
}

/* 3. what they are drawn with, the camera as far back as an upright phone puts it */
for (const q of ['med', 'high']) {
  const r = await g.E(`(()=>{const kq=Q,k0=wornFor,now=KITQ.now,o={};KITQ.now=1;Q=QUAL.${q};let who='';wornFor=(e,A,near)=>{o[who]=near;return null};
    const at=(n,e)=>{if(!e)return;who=n;const c=add(e.pos,[0,1.2,9.5]);drawChars(PR.ch,M4.id?M4.id():new Float32Array(16),null,{},c,[e])};
    try{ME.ap=${JSON.stringify(bodies.man)};menuScene();at('you',G.ents[1]);at('a portrait',portPerson(ME.ap));at('somebody in the woods',mkHunter({id:5e5,ap:ME.ap,name:'',pos:[0,0,0]}))}finally{Q=kq;wornFor=k0;KITQ.now=now}return o})()`);
  ok(r.you && r['a portrait'], `${q}: you on the menu and in a portrait wear the fine clothes, from however far (${JSON.stringify(r)})`);
  ok(r['somebody in the woods'] === false, `${q}: somebody as far off in the woods still wears the light ones`);
}

/* 3b. clothes are made a few milliseconds a frame, as on a real page: nobody is shown before theirs are */
{
  const r = await g.E(`(()=>{const o={},W=window,A=${JSON.stringify(bodies.man)},cl=cleanAp({...A,ol:6,tc:0});W.__KITLAZY=1;kitReset();OUTF.pre=1e9;
    try{ME.ap=cleanAp({...A,ol:0});menuScene();MENU.swap=null;const c=G.ents[1],old=c.ap;
      /* others are waiting for theirs already */
      for(const ol of [1,5,4])outfitFor(cleanAp({...A,ol}),1);
      menuWipe(old);c.ap=wornAp(cl);const k=outfitKey(c.ap);let seen=0,n=0;const run=()=>{T0+=1/30;menuCam(1/30);logic(1/30)};
      for(let i=0;i<20;i++)run();o.held=!!(MENU.wipe&&!MENU.wipe.t&&c.part[1]>3&&MENU.ghost&&!MENU.ghost.part);
      while(!OUTF.near.has(k)&&n++<4000){run();if(MENU.wipe)MENU.wipe.wait=0;if(MENU.wipe&&MENU.wipe.t)seen++;kitPump(4)}
      o.made=OUTF.near.has(k);o.early=seen;o.others=OUTF.near.size-1;
      while(MENU.wipe&&n++<8000){run();kitPump(20)}o.done=!MENU.wipe&&!c.part&&dressed(c.ap);
    }finally{W.__KITLAZY=0;KITQ.jobs.clear();OUTF.jobs.clear();COV.jobs.clear()}return o})()`);
  ok(r.held && !r.early, 'new clothes still being made: the old ones stay on, you are not shown without');
  ok(r.made && r.others <= 0, 'and yours are made before those of anybody else');
  ok(r.done, 'and then the change goes through');
}

/* 4 and 5. cloth against the body, drawn */
await g.E(LOOK_JS);
const HU = await g.E('({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,idx:HUM.cpu.idx,lods:HUM.lods,T:COV_T,B:COV_B,F:HUMF,NECK:HUMNECK})'), n = HU.n, bf = new Float32Array(HU.u8.buffer, HU.u8.byteOffset, n * 11);
const HG = await g.E('({H:HANG,J:HJ,hand:[handEnd("L"),handEnd("R")],thumb:[thumbEnd("L"),thumbEnd("R")]})');
const hand = await g.E('(()=>{const F=humFacts();return Float32Array.from({length:F.nv},(_,i)=>F.hand[i])})()'), arm = await g.E('(()=>{const F=humFacts();return Float32Array.from({length:F.nv},(_,i)=>F.arm[i])})()');
const W = 420, H = 560, PX = 280;
async function drawn(A, ol, fine, B, dir, each) {
  const ap = {...A, ol, hat: 0, f: 0, sc: 0}, L = drawn.c.get(ap.sx + ',' + ap.b + ol + fine) || await g.E(`__look(cleanAp(${JSON.stringify(ap)}),${fine})`); drawn.c.set(ap.sx + ',' + ap.b + ol + fine, L);
  if (!L.o || L.o.idx.length < 300) { ok(false, 'nobody is wearing it'); return 0 }
  const mw = await morphW(g, ap), tuck = new Float32Array(n), bias = new Float32Array(n); if (L.c) for (let i = 0; i < n; i++) { tuck[i] = L.c.V[i * 4] / 255 * HU.T; bias[i] = L.c.V[i * 4 + 1] / 255 * HU.B }
  const lods = L.c ? L.lods : HU.lods, l = lods[fine ? 0 : 1], bix = (L.c ? L.c.ix : HU.idx).subarray(l[0], l[0] + l[1]);
  const b = skin({...HU}, B, mw, tuck), o = skin({...L.o, n: L.o.u8.length / 44}, B, mw, null, hangOf(HG)), mid = [0, 1, 2].map(k => B[k] * 0 + B[4 + k] * .95 + B[12 + k]);
  const yw = Math.atan2(B[8], B[10]), d = [dir[0] * Math.cos(yw) + dir[2] * Math.sin(yw), dir[1], dir[2] * Math.cos(yw) - dir[0] * Math.sin(yw)], len = Math.hypot(...d), C = camera(d.map(x => x / len), mid, W, H, PX), F = frame(W, H);
  draw(F, C, b.P, bix, 0, {bias}); draw(F, C, o.P, L.o.idx, 1); return each({L, F, C, o, bix});
}
drawn.c = new Map();
const V = {'in front': [0, -.05, -1], 'the left in front': [.7, -.1, -.8], 'the right in front': [-.7, -.1, -.8], 'the side': [-1, -.05, .05], 'behind': [0, -.05, 1], 'behind and beside': [-.6, -.1, .8]};
for (const [bn, P] of Object.entries(poses)) for (const [pn, B] of Object.entries(P)) {
  let worst = 0, at = '';
  for (const vn of ['in front', 'the left in front', 'the right in front', 'the side']) {
    /* the hand in sight with the outside of the cloak close behind it: it has come through (a hand below the hem or in at the front has the cloak's inside behind it) */
    const c = await drawn(bodies[bn], 6, 1, B, V[vn], ({L, F, C, o, bix}) => { const S = new Set(); draw(F, C, o.P, L.o.idx, 1, {each: (q, z, front, t) => {
      if (F.id[q] != 0 || !front) return; const v = bix[F.tri[q]], u = L.o.u8, i = L.o.idx[t]; if (hand[v] < .5 || u[i * 44 + 16] < 21 || u[i * 44 + 16] > 24 || u[i * 44 + 31] > 127) return; const d = z - F.z[q]; if (d > 0 && d < .05) S.add(q) }}); return S.size });
    if (c > worst) { worst = c; at = vn }
  }
  ok(worst < 12, `${bn}, ${pn}: the hands stay under a cloak (${worst} pixels through it${at ? ', from ' + at : ''})`);
}
for (const bn of ['man', 'heavywoman']) {
  let worst = 0, at = '';
  for (const vn of ['the side', 'behind', 'behind and beside']) {
    const c = await drawn(bodies[bn], 5, 0, poses[bn].menu, V[vn], ({F, bix}) => { let c = 0; for (let q = 0; q < W * H; q++) if (F.id[q] == 0) { const v = bix[F.tri[q]], y = bf[v * 11 + 1]; if (y > .8 && y < 1.3 && arm[v] < .2 && hand[v] < .2) c++ } return c });
    if (c > worst) { worst = c; at = vn }
  }
  ok(worst < 12, `${bn}, far off: no body seen through the wool coat (${worst} pixels${at ? ', from ' + at : ''})`);
}
console.log(fails ? fails + ' FAIL' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
