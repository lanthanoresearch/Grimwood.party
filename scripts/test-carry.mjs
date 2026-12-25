/* Carrying (owner messages 171, 175, 190, 191), in Node: standing, walking, running, turning, stopping, with each thing in hand.
   Not aimed, a gun points at the ground, never ahead; the elbows and forearms stay out of the gun; the thing moves (its angle
   changes with the steps) and swings on after a stop, then settles; aiming brings it up onto the line you look along within
   a third of a second, letting go lowers it. node scripts/test-carry.mjs [v] */
import {bootNode} from './lib-node-game.mjs';
const V = process.argv.includes('v'); let bad = 0;
const ok = (c, t) => { if (!c) bad++; if (!c || V) console.log((c ? 'ok   ' : 'FAIL ') + t) };
const g = await bootNode({role: 'h', seed: 5}), J = s => JSON.parse(g.ev(`JSON.stringify(${s})`));
g.ev(`surf=()=>300;{const h=G.me;window.__X=[h.pos[0],300,h.pos[2]];window.h0=__X;for(const e of G.ents)if(e!==h){e.ai=null;e.pos=[h.pos[0]+300+e.id*5,300,h.pos[2]+200]}monsters().forEach(m=>{m.ai=null;m.pos=[h0[0]+140,300,h0[2]+140]})}
  window.__run=(n,k,f)=>{const o=[];IN.d=k;for(let i=0;i<n;i++){if(f)f(i);T0+=1/60;__aim();logic(1/60);const e=G.me,W=e.rig.w,s=(e.hold[1]||{}).r=='tool'?'R':'L',a=W['ha'+s],d=norm(W['gr'+s]);
    /* how near the things (butt to muzzle) come to the elbows and the middle of the upper arms */
    const L=ROD[e.tool.k][0]+ROD[e.tool.k][2],A=madd(a,d,-(ROD[e.tool.k][0]-ROD[e.tool.k][2])),near=p=>{let m=9;for(let u=0;u<=1;u+=.05){const q=madd(A,d,u*(ROD[e.tool.k][0]*2));m=min(m,dist(q,p))}return m};
    o.push({d,a:sub(a,W.pel),el:min(near(W.elR),near(W.elL)),ua:min(near(mix3(W.shR,W.elR,.6)),near(mix3(W.shL,W.elL,.6))),fw:d[0]*sin(e.yaw)+d[2]*cos(e.yaw),up:d[1],on:dot(d,aimDir(e))})}return o};0`);
const S = {};
for (const k of ['shotgun', 'revolver', 'stick', 'bar', 'axe', 'fork', 'spear', 'machete', 'knife', 'bat']) for (const lt of [0, 1]) {
  if (lt && (k == 'fork' || k == 'spear')) continue;
  g.ev(`{const h=G.me;Object.assign(h,{state:'ok',pos:[...__X],vel:[0,0,0],yaw:0,look:0,en:enMax(h),tired:false,tool:{id:G.nid++,k:'${k}',ammo:2},lt:${lt ? `{id:G.nid++,k:'torch',lit:1,fuel:300}` : 'null'}});refreshHold(h);h.rig.first=1;IN.yaw=0;IN.pitch=0;IN.rmb=0;__run(60,{})}0`);
  const n = k + (lt ? '+torch' : ''), gun = /gun|rev/.test(k), r = {stand: J('__run(60,{})'), walk: J('__run(100,{fwd:1})'), run: J('__run(100,{fwd:1,run:1})'), turn: J('__run(70,{fwd:1,run:1},i=>{IN.yaw=i<35?1.8:0})'), stop: J('__run(110,{})')};
  for (const [m, F] of Object.entries(r)) {
    const up = Math.max(...F.map(f => f.up)), el = Math.min(...F.map(f => f.el)), ua = Math.min(...F.map(f => f.ua)), rng = q => Math.max(...F.map(q)) - Math.min(...F.map(q)), mv = Math.max(rng(f => f.d[1]), rng(f => f.d[0]), rng(f => f.d[2]));
    if (V) console.log(n.padEnd(15), m.padEnd(6), 'up', up.toFixed(2), 'elbow', (el * 100).toFixed(0), 'arm', (ua * 100).toFixed(0), 'moves', mv.toFixed(2));
    if (gun) ok(up < (m == 'turn' ? .15 : .06), `${n} ${m}: it points at the ground (${up.toFixed(2)})`);
    if (/gun|axe|fork/.test(k)) ok(el > .055 && ua > .06, `${n} ${m}: the arms stay out of it (elbow ${(el * 100).toFixed(1)} cm, arm ${(ua * 100).toFixed(1)} cm)`);
    if (m == 'walk' || m == 'run') ok(rng(f => f.d[1]) + rng(f => f.d[0]) > .10, `${n} ${m}: its angle moves with the steps`);
  }
  const T = r.stop, late = T.slice(90), l = Math.max(...late.map(f => Math.hypot(...f.d.map((v, i) => v - late[0].d[i])))); ok(l < .06, `${n}: it settles after a stop (${l.toFixed(3)})`);
  if (gun) {
    const a = J('__run(45,{},()=>{IN.rmb=1})'), up = a.findIndex(f => f.on > .985); ok(up >= 3 && up < 24, `${n}: aimed, it comes up onto your line in ${up} frames`);
    const b = J('__run(60,{},()=>{IN.rmb=0})'); ok(b[4].on > .5 && b[55].up < .05, `${n}: let go, it goes down again over a moment (${b[4].on.toFixed(2)}, ${b[55].up.toFixed(2)})`);
  }
}
if (g.errs.length) { bad++; console.log('FAIL ' + g.errs[0].slice(0, 300)) }
console.log(bad ? bad + ' FAILED' : 'carry ok'); process.exit(bad ? 1 : 0);
