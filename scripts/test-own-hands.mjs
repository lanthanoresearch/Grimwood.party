// Your own hands in first person (15f-own-hands): a light is in the picture when you look ahead; what hangs at your side
// is not (owner message 191), and is there when you look down. On a wide screen, a phone on its side and a phone upright; the torch's flame out of it; nothing jumps. In Node, no drawing.
import {nodeSim} from './lib-node-sim.mjs';
const S = nodeSim({seed: 'HANDS', rand: 5}), bad = [], need = (c, t) => { if (!c) { bad.push(t); console.log('FAIL ' + t) } else if (process.argv.includes('-v')) console.log('ok   ' + t) };
/* the camera, as draw() sets it for your own view */
S.ev(`window.__cam=dt=>{const e=G.me;IN.yaw=e.look;IN.pitch=e.pitch||0;const [c,D]=camFor(e,dt),a=canvas.clientWidth/canvas.clientHeight;let hy=.74,hx=hy*a;if(a<1){hy=.74*1.18;hx=hy*a}
  const R=norm(cross(D,[0,1,0]));Object.assign(CAMV,{pos:c,D,hx,hy,rt:R,up:cross(R,D)})};
 window.__pr=p=>{const V=CAMV,d=sub(p,V.pos),z=dot(d,V.D);return z<.02?[9,9,z]:[dot(d,V.rt)/z/V.hx,dot(d,V.up)/z/V.hy,z]};S.fp=true;canvas={clientWidth:1280,clientHeight:720};0`);
const run = (n, I) => { let jump = 0, last = null; for (let i = 0; i < n; i++) { S.step(1, I); S.ev('__cam(1/30);0'); const q = S.json(`(()=>{const W=G.me.rig.w;return[W.haL,W.haR].map(p=>sub(p,CAMV.pos))})()`); if (last) for (let k = 0; k < 2; k++) jump = Math.max(jump, Math.hypot(...q[k].map((x, a) => x - last[k][a]))); last = q } return jump };
const at = () => S.json(`(()=>{const e=G.me,W=e.rig.w;const o={L:__pr(W.haL),R:__pr(W.haR)};if(e.lt){const g=W.grL;o.F=__pr(madd(W.haL,g,TORCH_FP.len+.1))}return o})()`), f = v => v.map(x => x.toFixed(2)).join(',');
for (const [scr, w, h] of [['wide', 1280, 720], ['phone', 844, 390], ['upright', 390, 844]]) {
  S.ev(`canvas.clientWidth=${w};canvas.clientHeight=${h};0`);
  for (const [n, tool, lt] of [['stick+torch', 'stick', 'torch'], ['axe+torch', 'axe', 'torch'], ['revolver+torch', 'revolver', 'torch'], ['shotgun', 'shotgun', ''], ['rock+flash', 'rock', 'flash'], ['nothing', '', '']]) {
    S.ev(`{const e=G.me;e.pitch=0;e.vel=[0,0,0];e.tool=${tool ? `{id:71,k:'${tool}',ammo:2}` : 'null'};e.lt=${lt ? `{id:72,k:'${lt}',fuel:300,lit:1}` : 'null'};refreshHold(e)}0`);
    run(60); const a = at(), low = -.86;
    console.log(scr, n, 'L', f(a.L), 'R', f(a.R), a.F ? 'flame ' + f(a.F) : '');
    if (lt) need(Math.abs(a.L[0]) < .97 && a.L[1] > low && a.L[1] < -.3 && a.L[2] > .25, `${scr}, ${n}: the hand with the light is in the picture (${f(a.L)})`);
    if (n != 'shotgun') need(a.R[1] < -1 || a.R[2] < .02 || Math.abs(a.R[0]) > 1, `${scr}, ${n}: the other hand hangs out of the picture (${f(a.R)})`);
    if (lt == 'torch') need(Math.abs(a.F[0]) > 1.02 || a.F[1] > 1.1, `${scr}, ${n}: the flame is out of it (${f(a.F)})`);
  }
}
/* looking down: your arms, not only the ground */
S.ev('G.me.pitch=-1.3;0'); run(40); { const a = at(); console.log('down', f(a.L), f(a.R)); need(a.R[1] > -1 && a.R[1] < .9, 'looking down you see your empty hands') }
/* the shortest and the tallest, standing, crouched and lying: the eyes are at their own height (test-eyes), the hands with them */
for (const [who, h] of [['shortest', .827], ['tallest', 1.173], ['average', 1]]) {
  S.ev(`canvas.clientWidth=1280;canvas.clientHeight=720;{const e=G.me;e.ap={...e.ap,h:${h}};e.pitch=0;e.tool={id:71,k:'axe'};e.lt={id:72,k:'torch',fuel:300,lit:1};refreshHold(e)}0`);
  for (const [n, st] of [['standing', 0], ['crouched', 1]]) {
    run(70, {stance: st}); const a = at(); console.log(who, n, 'L', f(a.L), 'R', f(a.R), 'flame', f(a.F));
    for (const k of ['L']) need(Math.abs(a[k][0]) < .97 && a[k][1] > -.9 && a[k][1] < -.25 && a[k][2] > .25, `${who}, ${n}: the ${k == 'L' ? 'left' : 'right'} hand is in the picture (${f(a[k])})`);
    need(Math.abs(a.F[0]) > 1.02 || a.F[1] > 1.1, `${who}, ${n}: the flame is out of it (${f(a.F)})`);
  }
  S.ev('G.me.pitch=-1.3;0'); run(40, {}); { const a = at(); console.log(who, 'down', f(a.L), f(a.R)); need(a.R[1] > -1 && a.R[1] < .9 && a.R[2] > .2, `${who}: looking down you see your hands`) } S.ev('G.me.pitch=0;0');
  run(90, {stance: 2}); { const a = at(); console.log(who, 'lying', f(a.L), f(a.R)); need(a.L[2] < 0 || a.L[2] > .12 || Math.abs(a.L[0]) > 1 || a.L[1] < -1, `${who}: lying, no hand lies on the lens (${f(a.L)})`) } run(70, {});
}
/* walking, running, turning: no hand jumps */
S.ev('G.me.pitch=0;G.me.tool={id:71,k:"stick"};G.me.lt={id:72,k:"torch",fuel:300,lit:1};refreshHold(G.me);0');
for (const [n, I] of [['walking', {mz: 1}], ['running', {mz: 1, run: 1}], ['stopping', {}]]) { const j = run(60, I); need(j < .145, `${n}: no hand jumps (${(j * 100).toFixed(1)} cm in a frame)`) }
if (bad.length) { console.error(bad.length + ' FAILED'); process.exit(1) } console.log('own hands ok');
