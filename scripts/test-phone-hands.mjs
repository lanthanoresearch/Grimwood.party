// The map, or what the hand holds, goes away first, then the phone comes up (owner message 457). Usage: node scripts/test-phone-hands.mjs [out=folder for pictures]
import {boot} from './lib-gp.mjs';
const out = (process.argv.find(a => a.startsWith('out=')) || '').slice(4);
let bad = 0; const ok = (c, t, v) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c || v === undefined ? '' : ' ' + JSON.stringify(v))); if (!c) bad++ };
const g = await boot({out: out || '.shots-gp/hands', role: 'h', w: 640, h: 360, day: true, quality: 'low', seed: 5, pre: 'SET.max=3;SET.mon=1'}), {E, p} = g, J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
await E(`G.ents.forEach(e=>{if(e!==G.me)e.ai=null});monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0]});$('tip').hidden=true;
window.run=(tool,fp,light)=>{S.fp=!!fp;const e=G.me;PH.st='down';PH.slide=1;PH.sv=0;$('ph').hidden=true;phLit(0);PH.wt=0;e.tool=tool?{...tool}:null;e.lt=light?{k:'torch',on:true,fuel:300,b:1}:null;refreshHold(e);cancelAnimationFrame(PH.raf);PH.raf=1;for(let i=0;i<40;i++){logic(.033);draw(.033)}};
window.step=(n,dt=1/30)=>{const o=[];for(let i=0;i<n;i++){logic(dt);PH.last=performance.now()-dt*1000;phFrame(performance.now());cancelAnimationFrame(PH.raf);PH.raf=1;const e=G.me,R=e.rig;o.push([+PH.slide.toFixed(2),+(R.mpK||0).toFixed(2),+(R.phD||0).toFixed(2),+(R.phK||0).toFixed(2),mapUp(e)?1:0])}draw(dt);return o};0`);
for (const fp of [1, 0]) for (const [n, t, l] of [['the map', `{k:'map',open:1}`, 1], ['a shotgun', `{k:'shotgun',ammo:5}`, 0], ['an axe and a torch', `{k:'axe'}`, 1], ['nothing', 'null', 0]]) {
  await E(`run(${t},${fp},${l});0`); const was = await J(`[mapUp(G.me),G.me.rig.mpK||0]`); if (n == 'the map') ok(was[0] && was[1] > .9, 'the map is up', was);
  await E(`phOpen('up');0`); let T = []; for (let i = 0; i < 5; i++) { T.push(...await J(`step(9)`)); if (out) await p.screenshot({path: `${out}/${fp ? 'own' : 'behind'}-${n.replace(/ /g, '-')}-${i}.png`}) }
  const first = T.findIndex(q => q[0] < .97), last = T[T.length - 1], held = n != 'nothing' && !(n == 'an axe and a torch' && 0);
  ok(last[0] < .1, `${fp ? 'first' : 'third'} person, ${n}: the phone is up in the end`, last);
  if (held) ok(first >= 8 && T.slice(0, first).every(q => q[3] < .2) && T[first][1] < .1 && !T[first][4], `... and only when that is away (after ${(first / 30).toFixed(1)} s)`, T.slice(0, first + 2)); else ok(first < 6, '... at once, the hand is free', first);
  await E(`phClose();0`); const C = await J(`step(36)`), e = C[C.length - 1]; ok(e[0] > .97 && e[2] == 0 && e[3] < .1, '... put away, and the hand has its own thing again', e);
}
ok(g.errs.length == 0, 'no errors', g.errs.slice(0, 3)); console.log(bad ? bad + ' failed' : 'ALL GOOD'); await g.close(); process.exit(bad ? 1 : 0);
