// What stays in its place tonight stands on the map (owner message 290; src/js/36e-map-places.js): in every mode the tasks, the ways
// out, the start and the fires, the same list for the host, a guest and somebody who came late; done is struck through as far as the holder
// would know; never a person, the creature, a thing lying about, or which place holds what is looked for; and mapShows(e), which AI
// people ask too, gives nothing to somebody without a map. In Node. Usage: node scripts/test-map-places.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const S = nodeSim({seed: 'PLACES', land: 1, monsters: 1, hunters: 3}), {ev, json} = S;
/* a night of this mode in the same woods */
const night = (mode, x = {}) => ev(`Object.assign(G.setup,${JSON.stringify({mode, goals: 0, cold: 0, pcs: 0, ...x})});modeStart(G.setup);0`);
const L = (e = 'G.me') => json(`nightPlaces(${e})`), key = l => l.map(q => q.k + q.w + q.p.map(v => v.toFixed(1)) + q.done).join('|');
/* a canvas that writes down what is drawn on it, to see what the sheet gets and where */
ev(`globalThis.__sheet=(L)=>{const n=1536,c={canvas:{width:n,height:n},save(){},restore(){},beginPath(){},moveTo(x,y){__pt.push(x,y)},lineTo(x,y){__pt.push(x,y)},closePath(){},fill(){},stroke(){},arc(){},quadraticCurveTo(a,b,x,y){__pt.push(x,y)},bezierCurveTo(a,b,c,d,x,y){__pt.push(x,y)}};globalThis.__pt=[];MAPT.u=n/900;const O=mapJot(c,L);return O.map(m=>({k:m.q.k,w:m.q.w,done:m.q.done,x:m.x,y:m.y,r:m.r,at:m.at,wd:inkWide(m.q.w,MAP_H[m.q.k]*2)}))};0`);
/* Objectives as it is now (setup.pcs, 55f): two and ten of them; and one night of every kind a host from before has: radio, truck, signal fires, flares */
const nights = []; { const had = new Set(); for (const goals of [0, 1, 3, 5, 7]) for (let i = 0, n = 0; i < 12 && n < 3; i++) { const x = {seed: 'N' + i, goals}; ev('REGL.forEach(r=>{r.cold=0});0'); night('obj', x); const s = json('G.mp.S.map(s=>s.k).join()'); if (!had.has(s)) { had.add(s); nights.push(x); n++ } } ok(had.size >= 7 && [...had].some(s => /fire/.test(s)), 'Objectives nights of ' + had.size + ' kinds: ' + [...had].join(' / ')); for (const goals of [2, 10]) nights.push({seed: 'P' + goals, goals, pcs: 1}) }
for (const mode of ['classic', 'night', 'hunt', 'reach', 'obj', 'roam']) for (const x of mode == 'obj' ? nights : [{seed: 'A'}]) {
  night(mode, x); const l = L(), P = json('G.mp.S.map(s=>({k:s.k,esc:s.esc,T:(s.T||[]).filter(t=>t.k!='piece').map(t=>t.p)}))'), t = l.filter(q => q.k == 'task' || q.k == 'out');
  const all = (mode == 'roam' ? P.slice(0, 1) : P).flatMap(s => s.T), miss = all.filter(p => !t.some(q => Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < 1.6)), name = mode + (mode == 'obj' ? ' ' + json('G.mp.S.map(s=>s.k)').join('+') : '');
  ok(!miss.length && l.filter(q => q.k == 'start').length == 1 && l.every(q => q.p.every(Number.isFinite) && q.w && q.n && !q.done), `${name}: all ${all.length} task places are on it (${l.map(q => q.w).join(', ')})`);
  ok(!l.some(q => q.w == 'FIX' || q.w == 'SEARCH' && !x.pcs), `${name}: each says what it is`);
  if (P.some(s => s.esc)) ok(l.some(q => q.k == 'out' && q.w == 'WAY OUT'), `${name}: the way out too`);
  ok(!l.some(q => 'has' in q) && !/"has"/.test(JSON.stringify(l)), `${name}: not which place holds it`);
  const D = json(`__sheet(nightPlaces(G.me))`), T = D.filter(m => m.k != 'fire'), box = m => [m.at[0], m.at[1], m.wd, 1];
  ok(T.length == l.filter(q => q.k != 'fire').length && T.every(m => m.at) && T.every(m => m.x > 0 && m.x < 1536 && m.y > 0 && m.y < 1536), `${name}: each has its sign and its word on the sheet (${T.filter(m => !m.at).map(m => m.w).join() || 'all'})`);
  ok(json(`__pt.every(Number.isFinite)&&__pt.length>200`), `${name}: nothing broken in the drawing`);
}
/* nothing that moves: everybody and everything carried or lying about goes somewhere else, and the list stays what it was */
night('obj', {seed: 'B'}); const k0 = key(L()); ev(`G.ents.forEach((e,i)=>{e.pos=[40+i*9,terrainH(40+i*9,60),60]});ITEMS.forEach(i=>{i.p=[i.p[0]+30,i.p[1],i.p[2]]});0`); ok(key(L()) == k0, 'people, the creature and things may move: the map does not change');
/* what is done: for everybody, except that a place was empty: only for whoever looked */
let st = 0; for (const seed of ['A', 'B', 'C', 'D', 'E', 'F']) { night('obj', {seed}); if (json('G.mp.S[0].k') == 'search') { st = seed; break } } ok(st, 'a night that begins with a search');
ev(`globalThis.H=hunters();const S=curStage(),a=S.T.findIndex(t=>!t.has),b=S.T.findIndex(t=>t.has);globalThis.__ab=[a,b];modeDo(H[1],{i:a,st:0});modeDo(H[0],{i:b,st:0});__q=0;0`);
const at = (e, i) => json(`nightPlaces(${e}).find(q=>q.st==0&&q.i==__ab[${i}])`); ok(at('H[0]', 1).done && at('H[1]', 1).done && at('H[2]', 1).done, 'found: struck through for everybody');
ok(at('H[1]', 0).done && !at('H[0]', 0).done && !at('H[2]', 0).done, 'searched and empty: only for whoever looked');
ev(`while(G.md.st<1)stageNext();0`); ok(L().filter(q => q.st == 0).every(q => q.done) && L().some(q => q.st > 0 && !q.done), 'the next task: all of the last one is struck through, the rest is still to do');
ok(json(`__sheet(nightPlaces(G.me)).some(m=>m.done)`), 'and it is drawn so');
/* a guest or somebody who came late: only what goes over the wire, the plan made from the seed */
{ const wire = ev('JSON.stringify(modeWire())'), setup = ev('JSON.stringify(G.setup)'), C = nodeSim({seed: 'PLACES', land: 1, monsters: 1, hunters: 3}); C.ev(`Object.assign(G.setup,${setup});modeStart(G.setup);modeApply(${wire});0`);
  ok(key(C.json('nightPlaces(G.me)')) == key(L()), 'a guest who came late has the same places, the same struck through'); }
/* the public game goes on: what there is now, and the last few */
night('roam', {seed: 'R'}); ev(`for(let i=0;i<9;i++)stageNext();0`); { const l = L().filter(q => q.st != null); ok(l.length && l.every(q => q.st >= 6 && q.st <= 9) && l.some(q => !q.done) && l.filter(q => q.st < 9).every(q => q.done), `Open woods: the task there is and the last few (${[...new Set(l.map(q => q.st))]})`) }
/* who may read it */
night('obj', {seed: 'B'}); const sh = json(`(()=>{const e=H[1],o=[];e.lt=null;e.tool=null;refreshHold(e);o.push(mapShows(e).length);e.tool={id:9,k:'map'};refreshHold(e);o.push(mapShows(e).length);e.tool.open=1;o.push(mapShows(e).length);const t=e.tool;e.tool=null;refreshHold(e);H[2].tool=t;refreshHold(H[2]);o.push(mapShows(e).length,mapShows(H[2]).length);return o})()`);
ok(!sh[0] && sh[1] > 1 && sh[2] == sh[1] && !sh[3] && sh[4] == sh[1], `mapShows: with a map in the hand, open or folded, and for whoever has it next; nothing without (${sh})`);
/* winter: every campsite burns (55-modes modeStart) */
night('night', {seed: 'A'}); { const n = L().filter(q => q.k == 'fire').length, w = json(`(()=>{const c=COLD.win;COLD.win=1;const n=nightPlaces(G.me).filter(q=>q.k=='fire').length;COLD.win=c;return n})()`), c = json(`REGL.filter(r=>r.t=='camp'&&r.S).length`); ok(n > 0 && w >= n && w <= c + json('PLIGHTS.filter(p=>p.fire).length'), `the fires that burn are on it (${n}; in winter ${w}, ${c} campsites)`) }
/* Objectives, any order: what is done is struck through; what somebody dropped is on no map */
night('obj', {seed: 'P', goals: 5, pcs: 1}); ev(`for(const e of G.ents)e.ai=null;for(const i of [0,3])modeDo(H[1],{i,st:0});0`);
{ const l = L().filter(q => q.k == 'task'); ok(l.length == 5 && l.filter(q => q.done).map(q => q.i).join() == '0,3', 'pieces in any order: the first and the fourth are struck through'); ev(`killH(H[1],'claw');pcStep(pcS());0`); ok(json('G.md.cs.filter(Boolean).length') == 2 && key(L().filter(q => q.k == 'task')) == key(l), '  where the pieces of somebody dead lie it does not show') }
console.log(bad ? bad + ' failed' : 'what stands on the map: ok'); process.exit(bad ? 1 : 0);
