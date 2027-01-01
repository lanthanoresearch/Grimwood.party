// A person crawling (lying down, or hurt) never goes into what stands there: trunks, stumps, rocks, logs, corners, hay, fences,
// benches; straight at them, turning beside them and backwards, on the flat and on a slope. Measured on the drawn skin and
// clothes: how deep any point of them is in a thing, and how far two neighbouring points are pulled apart. The joints move
// without jumps, a body held against something lies still, it goes round a trunk, and it can always get away again. A guest's
// own page moves the same person the same way as the host.
// Usage: node scripts/test-crawl-things.mjs [part of a name] [v=1 for the numbers of every case]
import {crawlLab} from './lib-crawl.mjs';
const only = process.argv.slice(2).find(a => !a.includes('=')), V = process.argv.includes('v=1');
const C = await crawlLab(), {ev} = C, flat = ev('spotOf(0,.04)'), slope = ev('spotOf(.25,.4)');
let fails = 0; const ok = (c, t, x = '') => { if (!c) fails++; if (!c || V) console.log((c ? 'ok   ' : 'FAIL ') + t + (x ? '  ' + x : '')) };
const THINGS = {
  open: {}, trunk: {T: [[.1, 2, .35]]}, 'thin trunk': {T: [[.05, 2, .14]]}, stump: {S: [[.1, 2, .6, .7]]}, 'low stump': {S: [[0, 2, .5, .5]]}, 'big stump': {S: [[-.3, 2.2, 1, 1]]},
  rock: {R: [[.1, 2, .7, .6, .8, .2]]}, boulder: {R: [[.3, 2.6, 1.6, 1.4, 1.5, .2]]}, log: {L: [[0, 2, 6, .3, 1.5]]}, 'log end': {L: [[.1, 4, 5, .3, .1]]},
  corner: {T: [[.55, 2, .3]], S: [[-.6, 2.1, .6, .7]]}, hay: {P: [['hay', 0, 2.4, .3]]}, fence: {P: [['fence', 0, 2, .2]]}, bench: {P: [['bench', 0, 2, .3]]},
};
/* the most that is allowed: deep (m), points inside by more than 2 cm, stretch beyond the same person's in the open (m), a joint's jump in one frame (m), mm a frame while it is held */
const HAND = {deep: .15, pts: 280}; /* (turning on the spot against a stump, the fingers of a hand in the air sweep past it: for one frame they may be in) */
const LIM = {deep: .095/* (the one spot in the woods they all crawl on changes with the land) */, pts: 130, more: .035, jerk: .4, shake: 5, long: .07};
/* cloth that hangs (a coat's skirt, a poncho): how many of its edges are pulled to over 3.5 times their length, as a share of all of them */
const torn = (L, s) => { const M = L.M[1], P = C.drawn(L, s)[1], h = new Int8Array(M.m.u8.buffer, M.m.u8.byteOffset); let n = 0, t = 0; for (const [a, b, l] of M.e) { if (!h[a * 44 + 31] && !h[b * 44 + 31]) continue; n++; if (Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) / L.size > 3.5 * Math.max(l, .02)) t++ } return n ? t / n : 0 };
const L0 = await C.look('man', {ol: 0}), coat = await C.look('heavywoman', {ol: 5}), poncho = await C.look('man', {ol: 1});
const shake = p => { let r = 0; for (let i = 2; i < p.length; i++) r += Math.hypot(p[i][0] - 2 * p[i - 1][0] + p[i - 2][0], p[i][2] - 2 * p[i - 1][2] + p[i - 2][2]); return r / p.length * 1000 };
const open = new Map(); let worst = {deep: 0, pull: 0, jerk: 0, shake: 0}, n = 0;
async function run(name, L, st, mv, sp, sn, dt = 1 / 30) {
  const yaw = sn == 'slope' ? sp.up + .5 : 1.1, F = Math.round(1 / dt / 30), D = `dt:${dt}`; await C.wear(L); ev(`setLab(${JSON.stringify(sp)},${yaw},${JSON.stringify(THINGS[name])})`);
  let S = [];
  if (mv == 'back') { ev(`putMe(${sp.x},${sp.z},${yaw + Math.PI},${st})`); S = ev(`goF(8,{yaw:${yaw + Math.PI}});goF(${130 * F},{yaw:${yaw + Math.PI},go:${yaw},fp:1,every:${8 * F},${D}})`) }
  else { ev(`putMe(${sp.x},${sp.z},${yaw},${st});goF(8,{yaw:${yaw}})`); if (mv == 'ahead') S = ev(`goF(${110 * F},{yaw:${yaw},go:${yaw},every:${7 * F},${D}})`); else S = [...ev(`goF(${70 * F},{yaw:${yaw},go:${yaw},every:${14 * F},${D}})`), ...ev(`goF(${64 * F},{yaw:i=>${yaw}+i*.05/${F},every:${5 * F},${D}})`)] }
  const T = ev('TR'), w = {deep: 0, pts: 0, pull: 0, by: ''}; for (const s of S) { const m = C.measure(L, s, ev('lab')); if (m.deep > w.deep) { w.deep = m.deep; w.by = Object.keys(m.by).join() } w.pts = Math.max(w.pts, m.n); w.pull = Math.max(w.pull, m.pull) }
  w.jerk = (T.m || 0) / F; w.shake = shake(T.p.slice(-30)); const k = L.ap.ol + sn; if (name == 'open') open.set(k, Math.max(open.get(k) || 0, w.pull)); const base = open.get(k) ?? .14;
  n++; for (const q of ['deep', 'pull', 'jerk', 'shake']) worst[q] = Math.max(worst[q], w[q]);
  const t = `${sn} ${name}, ${st == 2 ? 'lying' : 'hurt'}, ${mv}${L === L0 ? '' : L === coat ? ', coat' : ', poncho'}${F > 1 ? ', 60 fps' : ''}`, x = `deep ${(w.deep * 100).toFixed(1)} cm (${w.pts} points${w.by ? ', ' + w.by : ''}), pulled ${(w.pull * 100).toFixed(1)} cm, jump ${(w.jerk * 100).toFixed(0)} cm ${T.k}, shake ${w.shake.toFixed(1)} mm`;
  const M_ = mv == 'turning' && /^hand[LR]$/.test(w.by) ? HAND : LIM; ok(w.deep < M_.deep && w.pts < M_.pts && w.pull < base + (L === L0 ? LIM.more : LIM.long) && w.jerk < LIM.jerk && w.shake < LIM.shake && isFinite(w.deep + w.pull), t, x);
  if (L === poncho) { const r = S.reduce((q, s) => q + torn(L, s), 0) / S.length; ok(r < .006, t + ': the cloth lies whole', (r * 100).toFixed(2) + '% torn wide') }
  /* and away again: turned round and off, and at least a metre further from there in seven seconds */
  if (name != 'open' && mv != 'back') { const a = ev('[...me.pos]'); ev(`goF(210,{yaw:${yaw + Math.PI},go:${yaw + Math.PI}})`); const b = ev('[...me.pos]'), d = Math.hypot(b[0] - a[0], b[2] - a[2]); ok(d > 1, t + ': gets away again', d.toFixed(2) + ' m') }
}
const has = s => !only || s.includes(only);
for (const k in THINGS) if (has(k) || k == 'open') for (const mv of ['ahead', 'turning', 'back']) await run(k, L0, 2, mv, flat, 'flat');
for (const k of ['open', 'trunk', 'stump', 'rock', 'log', 'corner']) if (has(k) || k == 'open') { await run(k, L0, 2, 'turning', slope, 'slope'); await run(k, L0, 3, 'turning', flat, 'flat') }
for (const L of [coat, poncho]) for (const k of ['open', 'stump', 'trunk', 'log']) if (has(k) || k == 'open') await run(k, L, 2, 'turning', flat, 'flat');
for (const k of ['trunk', 'stump']) if (has(k)) await run(k, L0, 2, 'turning', flat, 'flat', 1 / 60);
if (!only) {
  await C.wear(L0);
  /* a trunk straight ahead is gone round, not lain against */
  for (const [k, far] of [['trunk', 3.2], ['stump', 3.2], ['rock', 3.2]]) { ev(`setLab(${JSON.stringify(flat)},1.1,${JSON.stringify(THINGS[k])});putMe(${flat.x},${flat.z},1.1,2);goF(8,{yaw:1.1});goF(420,{yaw:1.1,go:1.1})`); const p = ev('[...me.pos]'), d = (p[0] - flat.x) * Math.sin(1.1) + (p[2] - flat.z) * Math.cos(1.1); ok(d > far, `round the ${k} and on`, d.toFixed(1) + ' m on') }
  /* a gap too narrow for the shoulders is no way through, one wide enough is */
  for (const [g, through] of [[.52, false], [1.3, true]]) { ev(`setLab(${JSON.stringify(flat)},1.1,{T:[[${g / 2 + .3},2,.3],[${-g / 2 - .3},2,.3],[${g / 2 + .95},2,.35],[${-g / 2 - .95},2,.35]]});putMe(${flat.x},${flat.z},1.1,2);goF(8,{yaw:1.1});goF(200,{yaw:1.1,go:1.1})`); const p = ev('[...me.pos]'), d = (p[0] - flat.x) * Math.sin(1.1) + (p[2] - flat.z) * Math.cos(1.1), m = C.measure(L0, ev('snapMe()'), ev('lab')); ok((d > 2.6) == through && m.deep < LIM.deep, `a gap of ${g} m: ${through ? 'through' : 'not through'}`, `${d.toFixed(1)} m on, deep ${(m.deep * 100).toFixed(1)} cm`) }
  /* a guest's own page (72-netsync): the same moves from the same start end in the same place */
  const same = ev(`(()=>{const r=[],I=i=>({...IDLE,yaw:1.1+(i>70?1.6:0),pitch:0,mx:sin(1.1+(i>70?1.6:0)),mz:cos(1.1+(i>70?1.6:0)),stance:2});for(const guest of[0,1]){setLab(${JSON.stringify(flat)},1.1,${JSON.stringify(THINGS.stump)});putMe(${flat.x},${flat.z},1.1,2);
   if(guest){me.lieS=null;NSY.W.set(me.id,{p:[...me.pos],v:[0,0,0],g:1,y:1.1});NSY.pr=null;const c0=nsCanPredict;nsCanPredict=()=>true;for(let i=0;i<140;i++){NSY.ct=(NSY.ct||0)+1/30;NSY.dct=1/30;me.prone=true;nsOwn(me,I(i),1/30)}nsCanPredict=c0}
   else for(let i=0;i<140;i++){G.t=30;G.phase='play';me.life=me.en=100;simStep(1/30,{[me.id]:I(i)})}r.push([...me.pos,me.yaw])}return r})()`);
  ok(Math.hypot(same[0][0] - same[1][0], same[0][2] - same[1][2]) < .25 && Math.abs(Math.sin(same[0][3] - same[1][3])) < .2, 'a guest crawls round a stump as the host does', JSON.stringify(same.map(a => a.map(v => +v.toFixed(2)))));
  /* what it costs: one lying person beside a stump, against the same person in the open */
  const cost = k => ev(`(()=>{setLab(${JSON.stringify(flat)},1.1,${JSON.stringify(THINGS[k])});putMe(${flat.x},${flat.z},1.1,2);goF(60,{yaw:1.1,go:1.1})})()`) ?? (() => { const a = process.cpuUsage(); ev(`goF(400,{yaw:1.1,go:1.1})`); const b = process.cpuUsage(a); return (b.user + b.system) / 400e3 })();
  const c0 = cost('open'), c1 = cost('stump'); if (V) console.log(`     cost per frame here: ${c0.toFixed(3)} ms in the open, ${c1.toFixed(3)} ms against a stump`); ok(c1 < c0 + 1.5, 'cheap enough', `${c0.toFixed(2)} and ${c1.toFixed(2)} ms`);
}
console.log((fails ? fails + ' FAILED, ' : 'crawl ok, ') + `${n} ways; the worst: ${(worst.deep * 100).toFixed(1)} cm deep, pulled ${(worst.pull * 100).toFixed(1)} cm, a joint's jump ${(worst.jerk * 100).toFixed(0)} cm, shake ${worst.shake.toFixed(1)} mm`);
await C.g.close(); process.exit(fails || process.exitCode ? 1 : 0);
