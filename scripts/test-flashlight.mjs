// The flashlight held low, at the side and high (48-torch; owner message 352): the hand and the lens really go there, in your own
// eyes and from outside, short and tall; the beam goes where you look at every height, also on the way between them; no hand
// jumps; the other things the hands do are as ever; each light keeps its own height; the height travels in the input and the
// snapshot; nothing else has one. In Node, no drawing.
import {nodeSim} from './lib-node-sim.mjs';
const S = nodeSim({seed: 'HANDS', rand: 5, hunters: 2}), bad = [], need = (c, t) => { if (!c) { bad.push(t); console.log('FAIL ' + t) } else if (process.argv.includes('-v')) console.log('ok   ' + t) };
S.ev(`window.__cam=dt=>{const e=G.me;IN.yaw=e.look;IN.pitch=e.pitch||0;const [c,D]=camFor(e,dt),a=canvas.clientWidth/canvas.clientHeight;let hy=.74,hx=hy*a;if(a<1){hy=.74*1.18;hx=hy*a}
  const R=norm(cross(D,[0,1,0]));Object.assign(CAMV,{pos:c,D,hx,hy,rt:R,up:cross(R,D)})};canvas={clientWidth:1280,clientHeight:720};
 window.__side=e=>e.hold[0]&&e.hold[0].r=='light'?'L':'R';
 /* where the fist and its beam are: over the ground, out to its side and ahead of the head; how far the beam is off the way you look; how the fist lies round it (1 thumb to the lens, -1 to the tail) */
 window.__at=e=>{const W=e.rig.w,s=__side(e),h=W['ha'+s],g=norm(W['gr'+s]),y=e.look,p=e.pitch||0,L=[sin(y)*cos(p),sin(p),cos(y)*cos(p)],d=sub(h,W.hea),R=W['hR'+s],ax=m3v(R,norm(s=='L'?HGRIP.L:HGRIP.R));
  return{y:h[1]-e.pos[1],k:e.rig.k||1,out:abs(d[0]*cos(y)-d[2]*sin(y)),fwd:d[0]*sin(y)+d[2]*cos(y),up:d[1],off:acos(clamp(dot(g,L),-1,1))*57.3,fist:dot(ax,g),h:[...h],g}};0`);
const give = (k, tool = '') => S.ev(`{const e=G.me;e.vel=[0,0,0];e.pitch=0;e.lt=${k ? `{id:72,k:'${k}',fuel:300,lit:1}` : 'null'};e.tool=${tool || 'null'};refreshHold(e);torchLevel()}0`);
const lv = n => S.ev(`TQ.lv=${n};0`), at = () => S.json('__at(G.me)');
/* fw: walk the way you look */
const run = (n, I = {}) => { if (I.fw) { const y = S.json('G.me.look'); I = {...I, mx: Math.sin(y), mz: Math.cos(y)} } I = {...I, fp: S.json('S.fp?1:0')}; let j = 0, off = 0, last = null, air = 0; for (let i = 0; i < n; i++) { S.step(1, I); S.ev('__cam(1/30);0'); const q = at(), p = S.json('G.me.pos'), h = q.h.map((x, a) => x - p[a]); air = S.ev('!G.me.ground') ? 10 : air - 1;   /* (coming down off a rock the arms give, and that is not what is asked here) */ if (last && air <= 0) j = Math.max(j, Math.hypot(...h.map((x, a) => x - last[a]))); last = h; off = Math.max(off, q.off) } return {j, off} };
const W = ['low', 'side', 'raised'];
for (const fp of [false, true]) for (const [who, h] of [['average', 1], ['shortest', .827], ['tallest', 1.173]]) {
  const n0 = `${fp ? 'own eyes' : 'outside'}, ${who}`; S.ev(`S.fp=${fp};G.me.ap={...G.me.ap,h:${h}};0`); give('flash'); const r = [];
  for (const n of [0, 1, 2]) { lv(n); const m = run(60), a = at(); r[n] = a; console.log(n0, W[n], `${a.y.toFixed(2)} m up, ${a.out.toFixed(2)} out, ${a.fwd.toFixed(2)} ahead, ${a.up.toFixed(2)} from the head, beam ${a.off.toFixed(1)} deg off, fist ${a.fist.toFixed(2)}, most in a frame ${(m.j * 100).toFixed(1)} cm, ${m.off.toFixed(1)} deg`);
    need(m.off < 9, `${n0}, ${W[n]}: the beam stays on what you look at, also on the way there (${m.off.toFixed(1)} deg)`); need(m.j < .16 || !r[n - 1], `${n0}: no jump on the way to ${W[n]} (${(m.j * 100).toFixed(1)} cm)`) }
  const z = r[1].k; need(r[0].y > .74 * z && r[0].y < 1.06 * z && r[0].up < -.45 * z, `${n0}: low is at the hip (${r[0].y.toFixed(2)} m)`); need(r[2].up > .02 * z && r[2].out > .14 && r[2].fwd > -.02, `${n0}: raised is beside the head, not in it (${r[2].up.toFixed(2)} up, ${r[2].out.toFixed(2)} out)`);
  need(r[1].y > r[0].y + .15 && r[2].y > r[1].y + .15, `${n0}: three heights`); need(r[0].fist > .8 && r[1].fist > .8 && r[2].fist < -.8, `${n0}: overhand when raised, and only then (${r.map(x => x.fist.toFixed(2))})`);
}
/* your own eyes on an upright phone: a high one is beside the head as well, not in front of the face */
S.ev('S.fp=true;G.me.ap={...G.me.ap,h:1};canvas={clientWidth:390,clientHeight:844};0'); give('flash'); for (const n of [0, 1, 2]) { lv(n); run(20); const m = run(50), a = at(); console.log('upright phone', W[n], `${a.y.toFixed(2)} m up, ${a.out.toFixed(2)} out, ${a.fwd.toFixed(2)} ahead`); need(m.off < 9 && (n != 2 || a.out > .26 && a.up > .1) && (n || a.up < -.45), `upright phone, ${W[n]}: where it should be (${a.out.toFixed(2)} out, ${a.up.toFixed(2)} from the head, ${m.off.toFixed(1)} deg)`) }
S.ev('canvas={clientWidth:1280,clientHeight:720};0');
/* looking about, walking and running, high and low: on what you look at, and nothing jumps */
S.ev('S.fp=false;G.me.ap={...G.me.ap,h:1};0');
for (const fp of [false, true]) { S.ev(`S.fp=${fp};0`); for (const n of [0, 1, 2]) { give('flash'); lv(n); run(50);
  for (const p of [-1.2, -.5, .5, 1.1]) { S.ev(`G.me.pitch=${p};0`); run(45); const a = at(); need(a.off < 9, `${fp ? 'own eyes' : 'outside'}, ${W[n]}, looking ${p}: the beam is there (${a.off.toFixed(1)} deg)`) } S.ev('G.me.pitch=0;0'); run(40);
  for (const [w, I] of [['walking', {fw: 1}], ['running', {fw: 1, run: 1}], ['stopping', {}]]) { const m = run(60, I); need(m.j < .15 && m.off < 12, `${fp ? 'own eyes' : 'outside'}, ${W[n]}, ${w}: steady (${(m.j * 100).toFixed(1)} cm, ${m.off.toFixed(1)} deg)`) } } }
/* what else there is to do: a map is read by it, lying down and swimming it is where it always was; a gun, a blow */
S.ev('S.fp=false;0'); const far = (a, b) => Math.hypot(...['y', 'out', 'fwd'].map(k => a[k] - b[k]));
for (const [w, go, I] of [['reading a map', `G.me.tool={id:73,k:'map',open:1};refreshHold(G.me)`, {}], ['lying down', '0', {stance: 2}]]) {
  const r = []; for (const n of [1, 0, 2]) { give('flash'); run(70, {}); lv(n); run(50, {}); S.ev(go + ';0'); run(110, I); r[n] = at() } S.ev('G.me.tool=null;refreshHold(G.me);0');
  for (const n of [0, 2]) need(far(r[n], r[1]) < .08 && Math.abs(r[n].off - r[1].off) < 6 && r[n].fist > .7, `${w}: the same whatever height it was held at (${W[n]}: ${far(r[n], r[1]).toFixed(2)} m, ${Math.abs(r[n].off - r[1].off).toFixed(1)} deg, fist ${r[n].fist.toFixed(2)})`) }
run(70, {});
for (const n of [0, 2]) { give('flash', `{id:71,k:'revolver',ammo:6}`); lv(n); run(60); const a = at(); S.ev('0'); run(40, {aim: 1}); const b = at(); need(Math.abs(a.y - b.y) < .12, `aiming a gun, ${W[n]}: the light stays where you hold it (${a.y.toFixed(2)}, ${b.y.toFixed(2)})`) }
/* at work with the other hand (a fire kit on the ground) it is turned on the work from beside the shoulder, whatever the height */
{ const r = []; for (const n of [1, 0, 2]) { give('flash'); lv(n); run(60); S.ev('G.me.act={k:"take",t:0,len:4,w:1,p:madd(G.me.pos,[sin(G.me.look),0,cos(G.me.look)],.7)};0'); run(45); r[n] = at(); S.ev('G.me.act=null;0'); run(30) } console.log('at work', r.map(x => x.y.toFixed(2) + ' m, fist ' + x.fist.toFixed(1)).join(' | ')); for (const n of [0, 2]) need(r[n].fist > .7 && far(r[n], r[1]) < .1, `at work with the other hand: as from the side (${W[n]}: ${far(r[n], r[1]).toFixed(2)} m, fist ${r[n].fist.toFixed(2)})`) }
/* a blow with it */
for (const n of [0, 1, 2]) { give('flash'); lv(n); run(60); S.ev('attack(G.me,{});0'); let j = 0, f = 0, l = null; for (let i = 0; i < 30; i++) { run(1); const q = at(); if (l) j = Math.max(j, Math.hypot(...q.h.map((x, a) => x - l[a]))); l = q.h; f = Math.max(f, q.fwd) } need(f > .3 && j < .3, `${W[n]}, a blow: it goes out in front of you and comes back (${f.toFixed(2)} m ahead, ${(j * 100).toFixed(0)} cm in a frame)`) }
/* the controls: only for a torch or a flashlight, each with its own height; both start at the setting */
const J = S.json; S.ev(`S.torch='side';TQ.me=null;0`); give('flash'); need(J('torchLevel()') == 1, 'it starts at the setting');
S.ev('torchNudge(1);0'); need(J('torchLevel()') == 2, 'a step up'); S.ev('torchNudge(1);0'); need(J('torchLevel()') == 2, 'the wheel stops at the top'); S.ev('torchNudge(1,1);0'); need(J('torchLevel()') == 0, 'the key goes round to low');
give('torch'); need(J('torchLevel()') == 1, 'the torch is still where it was'); S.ev('torchNudge(1);0'); give('flash'); need(J('torchLevel()') == 0, 'and the flashlight still low'); give('torch'); need(J('torchLevel()') == 2, 'and the torch still high');
need(J(`holdHas('torch',G.me)`), 'a controller waits for the held press with one'); give(null, `{id:74,k:'axe'}`); S.ev('torchNudge(1);torchNudge(1,1);0'); need(J('torchLevel()') == 2 && !J(`holdHas('torch',G.me)`), 'an axe has no heights');
for (const k of ['stick', 'revolver', 'shotgun', 'map', 'decoy', 'flare']) { give(null, `{id:75,k:'${k}',ammo:1}`); S.ev('torchNudge(-1);0'); need(J('torchLevel()') == 2, k + ': no heights') }
/* it travels: in the input, on the host, in the snapshot, and somebody else's hand goes there */
give('flash'); lv(0); need(J('torchInput(G.me)') == 0, 'the input carries it'); run(2, {th: 0}); need(J('G.me.th') == 0 && J('packEnt(G.me).th') == 0, 'the host keeps it and the snapshot carries it');
for (const [v, w] of [[9, 2], [-3, 0], [[1, 2], 1], [2, 2]]) { S.ev('G.me.th=1;0'); S.step(1, {th: v}); need(J('G.me.th') == w, `a height of ${JSON.stringify(v)} from another page is ${w}`) }
S.ev(`window.__o=hunters().find(e=>e!==G.me);{const e=__o;e.pos=[G.me.pos[0]+3,0,G.me.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.vel=[0,0,0];e.lt={id:76,k:'flash',fuel:300,lit:1};e.tool=null;refreshHold(e)}0`);
const O = []; for (const n of [undefined, 0, 1, 2]) { S.ev(`__o.th=${n};0`); run(60); O.push(J('__at(__o)')) }
need(Math.abs(O[0].y - O[2].y) < .06, 'one who never said (AI people): at the side'); need(O[1].y < O[2].y - .15 && O[3].y > O[2].y + .15 && O[3].fist < -.8, `a friend's is seen at all three (${O.slice(1).map(x => x.y.toFixed(2)).join(', ')} m)`);
if (bad.length) { console.error(bad.length + ' FAILED'); process.exit(1) } console.log('flashlight ok');
