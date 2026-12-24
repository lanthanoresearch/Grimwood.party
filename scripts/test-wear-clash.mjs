// Nothing worn comes through anything else worn (owner message 167, docs/work/face-wear.md): every pair of worn things that
// can meet, on every kind of body, standing and in the poses that pull most. Each piece is a mesh of its own (lib-wear);
// of what can be seen of the inner one, how far does it stand out through the outer one, in millimetres, and over how much?
// Usage: node scripts/test-wear-clash.mjs [table] [all: every body and pose for each pair] [only=hat:4,f:9;...] [body=man,..] [pose=stand,..] [n=30] [json=file]
import {writeFileSync} from 'node:fs';
import {wearLab, BODIES, POSES, OVER, EITHER, through} from './lib-wear.mjs';
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1), has = k => process.argv.includes(k);
const lab = await wearLab({quality: arg('q') || 'low'}), {g} = lab;
const N = await g.E('({hat:APN.hat.length,f:APN.f.length,hair:APN.hair.length,beard:APN.beard.length,ol:APN.ol.length,sc:2})'), NAME = await g.E('APN');
/* every pair of two choices from two different places, once */
const F = Object.keys(N), looks = [], parse = s => Object.fromEntries(s.split(',').map(x => x.split(':').map((v, i) => i ? +v : v)));
if (arg('only')) for (const s of arg('only').split(';')) looks.push(parse(s));
else for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) for (let a = 1; a < N[F[i]]; a++) for (let b = 1; b < N[F[j]]; b++) looks.push({[F[i]]: a, [F[j]]: b});
const say = A => Object.entries(A).map(([k, v]) => k == 'sc' ? 'scarf' : `${k}:${NAME[k][v]}`).join(' + ');
const bodies = BODIES.filter(b => !arg('body') || arg('body').split(',').includes(b[0])), poses = arg('pose') ? arg('pose').split(',') : Object.keys(POSES);
const found = new Map(), t0 = Date.now(); let n = 0;
for (let li = 0; li < looks.length; li++) {
  const A = looks[li], bs = has('all') || arg('body') ? bodies : [bodies[li % bodies.length], bodies[(li * 3 + 4) % bodies.length]];
  for (const [bn, B] of new Set(bs)) {
    if (A.beard && B.sx) continue;   // (no beards there)
    const ap = await lab.ap(B, A); if (Object.entries(A).some(([k, v]) => ap[k] != v)) continue;   // the game itself does not allow it
    const ps = await lab.pieces(ap), names = ps.map(p => p.n);
    const pn = has('all') || arg('pose') ? poses : ['stand', poses[1 + (li + bodies.findIndex(b => b[0] == bn)) % (poses.length - 1)]];
    for (const po of pn) {
      const S = await lab.posed(ps, await lab.pose(po, ap), ap), of = k => S.find(p => p.n == k); n++;
      const put = (x, y, r) => { if (r.area < .1 || r.deep < 3) return; const k = say(A) + ' | ' + x + ' > ' + y, o = found.get(k); if (!o || o.deep * Math.sqrt(o.area) < r.deep * Math.sqrt(r.area)) found.set(k, {...r, on: bn, po}) };
      for (const y in OVER) for (const x of OVER[y]) if (names.includes(x) && names.includes(y)) put(x, y, through(of(x), of(y), S));
      for (const [x, y] of EITHER) if (names.includes(x) && names.includes(y)) { const a = through(of(x), of(y), S), b = through(of(y), of(x), S); if (Math.min(a.area, b.area) > .25) put(x, y, a.area < b.area ? a : b) }
    }
  }
  if (has('table') && li % 25 == 24) console.log(`  ... ${li + 1} of ${looks.length}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
const L = [...found].map(([k, r]) => ({k, ...r})).sort((a, b) => b.deep * Math.sqrt(b.area) - a.deep * Math.sqrt(a.area));
if (arg('json')) writeFileSync(arg('json'), JSON.stringify(L));
for (const r of L.slice(0, +arg('n') || 30)) console.log(`  ${r.deep.toFixed(1).padStart(5)} mm ${r.area.toFixed(1).padStart(5)} cm2  ${r.k}  (${r.on}, ${r.po}, at ${r.at.map(v => v.toFixed(2)).join(' ')})`);
console.log(`${looks.length} pairs, ${n} looks posed and measured in ${((Date.now() - t0) / 1000).toFixed(0)} s; ${L.length} clash`);
await lab.close(); process.exit(L.length ? 1 : 0);
