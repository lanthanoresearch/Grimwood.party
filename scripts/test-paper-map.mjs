// The paper map (88-paper-map), in Node: every world has maps to find; taken, the use button raises it (and the
// person slows to a walk, cannot run or strike), again lowers it; dropping it or being knocked down lowers it.
// Usage: node scripts/test-paper-map.mjs
import {nodeSim} from './lib-node-sim.mjs';
const S = nodeSim({seed: 'MAPT', land: 1, ai: 0});
const E = S.ev, J = S.json;
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++ };
for (const [code, map, obj] of [['MAPA', 0, 0], ['MAPB', 2, 1], ['MAPC', 4, 1], ['MAPD', 1, 3]]) {
  E(`loadWorld('${code}',{map:${map},obj:${obj}});0`);
  const n = J(`G.items.filter(i=>i.k=='pmap').length`);
  ok(n >= 2, `world ${code} (map ${map}, objects ${obj}): ${n} paper maps to find`);
}
/* take one: put it at my feet */
E(`(()=>{const me=G.me;const it=G.items.find(i=>i.k=='pmap');it.p=[me.pos[0]+.4,me.pos[1]+.05,me.pos[2]];takeItem(me,it);refreshHold(me);return 1})()`);
ok(J(`G.me.tool&&G.me.tool.k`) == 'pmap', 'the map is in the hand');
ok(J(`useKind(G.me)`) == 'map', 'the use button looks at the map');
S.step(1, {rd: 1}); S.step(5);
ok(J(`!!G.me.rdm`), 'pressing it raises the map');
const p0 = J('G.me.pos'); S.step(60, {mz: 1, run: 1}); const p1 = J('G.me.pos');
const v = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) / 2;
ok(v < 1.3, `walking with the map raised is slow: ${v.toFixed(2)} m/s, no running`);
S.step(1, {rd: 1}); S.step(3);
ok(!J(`!!G.me.rdm`), 'pressing again lowers it');
S.step(1, {rd: 1}); S.step(3);
E(`dropItem(G.me,'tool');0`); S.step(3);
ok(!J(`!!G.me.rdm`), 'dropping the map lowers it');
ok(J(`G.items.some(i=>i.k=='pmap'&&dist(i.p,G.me.pos)<3)`), 'the dropped map lies on the ground by me');
console.log(fail ? `${fail} FAILED` : 'paper map ok');
process.exit(fail ? 1 : 0);
