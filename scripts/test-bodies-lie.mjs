// The dead lie as bodies do (owner: "bodies float in the air and act unnaturally"). A host's page and a guest's over a phone's line,
// people killed beside walls and eaves, on a roof, a slope, a log and on furniture; then the furniture is smashed; then somebody
// joins late. On every page: nobody is flung up by the edge of a thing beside them, nobody hangs in the air, no neck or bone goes further
// than it can, all pages show the same pose, and what lay on a thing that is gone lies on the ground.
//   node scripts/test-bodies-lie.mjs [seed=3]      about half a minute; many more places and ways: qa-bodies-lie.mjs
import {pages, look} from './lib-bodies-lie.mjs';
const seed = +((process.argv.find(a => a.startsWith('seed=')) || '').slice(5) || 3);
let bad = 0; const ok = (c, m, x = []) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (c || !x.length ? '' : ': ' + x.join('; '))) };
const {A, C, run} = await pages({seed}), ids = A.J('hunters().map(e=>e.id)').slice(1);
const L = [['wall cabin', 'bled', 0], ['wall cabin', 'shot', 3], ['wall cabin', 'bled', 6], ['outside cabin', 'bled', 2], ['on table', 'bled', 1], ['roof barn', 'shot', 1], ['steep', 'bled', 2], ['on picnic', 'bled', 3], ['on bed', 'bled', 4], ['log', 'bled', 5]].slice(0, ids.length).map(([n, w, i], j) => ({id: ids[j], n, w, i}));
const E = id => `G.ents.find(e=>e.id==${id})`;
A.ev(`BLR();{const q=BLP.flat[7].p;hunters()[0].pos=[...q];monsters()[0].pos=[q[0]+9,q[1],q[2]]}0`);
for (const x of L) A.ev(`{const e=${E(x.id)},Q=BLP[${JSON.stringify(x.n)}],q=e.__q=Q[${x.i}%Q.length];BLS(e,q,${x.i})}0`); run(45);
for (const x of L) A.ev(`{const e=${E(x.id)},q=e.__q;BLS(e,q,e.yaw);BLW.${x.w}(e,q,q.k||[0,0,0])}0`);
const see = () => L.map(x => [look(A, x.id), look(C, x.id)]), P = ['host', 'guest'];
const say = (R, f) => R.flatMap((r, i) => r.map((m, p) => { const v = m ? f(m, L[i]) : 'no body'; return v ? `${L[i].n} (${P[p]}) ${v === true ? '' : typeof v == 'number' ? v.toFixed(2) : v}` : 0 }).filter(Boolean));
const apart = R => R.map((r, i) => { const d = r[0] && r[1] ? Math.max(...r[0].J.map((a, j) => Math.hypot(...a.map((v, q) => v - r[1].J[j][q])))) : 9; return d > .05 && !(r[0] && r[0].wet) ? `${L[i].n} ${d.toFixed(2)} m` : 0 }).filter(Boolean);
const lies = (R, t) => { let q = say(R, m => !m.wet && m.gap > .06 && m.gap); ok(!q.length, `${t}: every body touches what is under it, on both pages`, q);
  q = say(R, m => (m.str > .3 || m.neck > 90) && `neck ${m.neck.toFixed(0)}, bones ${(m.str * 100).toFixed(0)}% off`); ok(!q.length, '  no bone drawn out, no neck folded over', q); q = apart(R); ok(!q.length, '  and it lies the same on both pages', q) };
run(390);/* (who slides off a thing first takes a while) */ let R = see(), q = say(R, (m, x) => m.fly > .7 && m.fly); ok(!q.length, 'nobody is shot up into the air by the edge of what is beside them', q); lies(R, 'thirteen seconds later');
q = say(R, m => !m.wet && !(m.sl && m.fz) && 'awake'); ok(!q.length, '  all of them at rest', q); q = say(R, m => m.tr > .002 && m.tr); ok(!q.length, '  none trembles', q);
/* what they lie on goes */
const T = L.filter(x => A.ev(`(q=>{if(!q.P)return 0;const y=bodyMid(${E(x.id)})[1];smashHurt(q.P,99,1,0,2,monsters()[0]);return y>q.p[1]-.05?1:0})(${E(x.id)}.__q)`)); ok(T.length > 0, `${T.length} of them lie up on something that is smashed now`);
const y0 = R.map(r => r[0] && r[0].c[1]); run(210); R = see(); lies(R, 'smashed, seven seconds later'); q = T.filter(x => !(y0[L.indexOf(x)] - R[L.indexOf(x)][0].c[1] > .15)).map(x => x.n); ok(!q.length, '  they came down with it', q);
/* somebody who joins late, and then hosts */
C.ev(`BL.T.clear();for(const e of G.ents){e.rig=new Rig(!!e.mon);e.rig.first=1;e.frozen=0;e._bs=null}applyFull(${JSON.stringify(A.J('fullState()'))});0`); run(30); R = see(); q = apart(R); ok(!q.length, 'whoever joins late sees them lie just so', q);
C.ev('Net.tr=()=>{};LB.host=true;G.host=1;for(const e of G.ents)e.ai=null;0'); const was = R; run(45); R = was.map((r, i) => [r[1], look(C, L[i].id)]); q = apart(R); ok(!q.length, 'and with another host nobody stirs', q);
for (const g of [A, C]) ok(!g.ev('[...OOPS.keys()].join()') && !g.errs.length, g.name + ': nothing went wrong inside', [g.ev('[...OOPS.keys()].join()'), ...g.errs.slice(0, 3)]);
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
