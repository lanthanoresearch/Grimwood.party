// Places and things lie as people leave them: in groups, with gaps, never as a pattern, and no place is a favourite (owner messages 491, 492;
// 20c siteThin, 39c LOOT_GE and apart, 40b gunCrates). A night with an older mark is filled as it always was. Usage: node scripts/test-natural.mjs
import {nodeWorld} from './lib-node-world.mjs';
const W = nodeWorld(), E = W.ev; E('gl=document;0'); let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++ };
const night = (seed, map, lv, dens, loot) => JSON.parse(E(`(()=>{chunks.clear();tiles.clear();GONE.clear();reseed(codeSeed('${seed}'));const o={map:${map},nb:${lv},nw:${lv},na:${lv},nm:${lv},ng:${lv},nl:${lv},loot:${loot ?? 'LOOT_V'},dens:${dens ?? 'DENS_V'},leg:1,fg:true};buildRegions(landOf(o),${map},objOf(o),${lv},o.dens);itemsFor(o);
  const P=REGL.filter(r=>r.S).map(r=>[r.t,r.x,r.z]);for(const p of PROPS)if(p.k=='silo')P.push(['silo',p.x,p.z]);
  return JSON.stringify({P,I:ITEMS.map(i=>[i.id,i.k,i.p[0],i.p[2],GUNS[i.k]?1:0]),C:GCRATES.map(c=>[c.x,c.z,rimDist(c.x,c.z)]),R:WR})})()`));
const H = {house: 1, cabin: 1, barn: 1}, d = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]), S = [];
for (const [m, lv] of [[1, 2], [3, 2], [4, 3]]) for (const s of ['SPREAD1', 'SPREAD2']) S.push({m, lv, n: night(s, m, lv), o: night(s, m, lv, 4, 3)});
const bl = w => w.P.filter(p => H[p[0]]), av = f => S.reduce((a, s) => a + f(s), 0) / S.length;
/* how many buildings stand within 220 m, looked at from all over the woods: its spread over its mean is small for a pattern, about 1 for chance (which is how it should look: neither laid out nor heaped up) */
const even = w => { const B = bl(w), L = [], R = w.R - 220; for (let x = -R; x <= R; x += 70) for (let z = -R; z <= R; z += 70) if (Math.hypot(x, z) < R) L.push(B.filter(b => Math.hypot(b[1] - x, b[2] - z) < 220).length); const m = L.reduce((a, b) => a + b) / L.length; return L.reduce((a, v) => a + (v - m) ** 2, 0) / L.length / m };
{ const a = av(s => even(s.n)), b = av(s => even(s.o)); ok(a > b * 1.2 && a > .85, `buildings: here many, there few, no longer the same everywhere (${b.toFixed(2)} -> ${a.toFixed(2)})`, [a, b]) }
ok(S.every(s => { const q = bl(s.n).length / bl(s.o).length; return q > .7 && q < 1.35 }), 'about as many of them as before', S.map(s => [bl(s.o).length, bl(s.n).length]));
{ const gap = S.map(s => { const B = bl(s.n), R = s.n.R - 80; let w = 0; for (let x = -R; x < R; x += 50) for (let z = -R; z < R; z += 50) if (Math.hypot(x, z) < R) w = Math.max(w, Math.min(...B.map(b => Math.hypot(b[1] - x, b[2] - z)))); return Math.round(w) }); ok(gap.every((g, i) => g < (S[i].lv > 2 ? 400 : 560)), 'and no gap is so wide that somebody finds nothing for minutes', gap) }
/* things */
const guns = w => w.I.filter(i => i[4]).map(i => [i[1], i[2], i[3]]), close = (w, r) => { const g = guns(w); return g.filter((a, i) => g.some((b, j) => i != j && d(a, b) < r)).length / Math.max(1, g.length) };
{ const a = av(s => close(s.n, 30)), b = av(s => close(s.o, 30)); ok(a < b * .7 && a < .25, `guns with another one within 30 m: ${(b * 100).toFixed(0)}% -> ${(a * 100).toFixed(0)}%`, [a, b]) }
{ const a = av(s => guns(s.n).length), b = av(s => guns(s.o).length); ok(a > b * .75 && a < b * 1.35, `as many guns in all (${b.toFixed(0)} -> ${a.toFixed(0)})`, [a, b]) }
{ const per = (w, t) => { const P = w.P.filter(p => t.includes(p[0])), g = guns(w); return [P.length, P.reduce((n, p) => n + g.filter(i => d(i, p) < 8.5).length, 0)] }, sum = (k, t) => { let n = 0, g = 0; for (const s of S) { const q = per(s[k], t); n += q[0]; g += q[1] } return g / Math.max(1, n) }, a = [sum('n', ['house', 'cabin']), sum('n', ['barn']), sum('n', ['silo'])], b = [sum('o', ['house', 'cabin']), sum('o', ['barn']), sum('o', ['silo'])];
  ok(a[1] < a[0] * 1.6 && a[2] < a[0] * 1.6, `guns at a house or hut, a barn, a silo: ${b.map(v => v.toFixed(2)).join(' / ')} -> ${a.map(v => v.toFixed(2)).join(' / ')}`, a) }
ok(S.every(s => s.n.C.length == 3 && s.n.C.every((c, i) => c[2] < -110 && Math.hypot(c[0], c[1]) > 185 && s.n.C.every((b, j) => i == j || Math.hypot(b[0] - c[0], b[1] - c[1]) > 250) && bl(s.n).some(b => Math.hypot(b[1] - c[0], b[2] - c[1]) < 32))), 'the old crates with the great finds: each behind a building, far from the others, never at the edge', S.map(s => s.n.C));
{ const a = night('SPREAD1', 1, 2), b = S[0].n; ok(JSON.stringify(a) == JSON.stringify(b), 'the same seed: the same on every page') }
console.log(bad ? bad + ' failed' : 'natural ok'); process.exit(bad ? 1 : 0);
