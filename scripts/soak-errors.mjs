// Soak test: whole solo nights in Node (no browser) under scripted chaos, hunting for exceptions thrown from logic()
// (scripts/lib-soak.mjs). In the browser an exception that repeats every frame is a frozen screen, so any exception
// at all fails this test. Covers every map (opt.map 0-4), 1 and 2 monsters, 2-12 people, both roles, the player's
// own person run by an AI or by chaos input, many seeds.
// With --draw every frame is also drawn (camera, lights, HUD, sound, the renderer's JavaScript; WebGL is a stub),
// at low and high quality, first and third person, the monster's night sight on and off.
// Usage: node scripts/soak-errors.mjs [--mins 2] [--jobs 3] [--only text] [--seeds 1,2] [--nochaos] [--draw]
// Prints each exception once (stack, first frame, how often, the longest run of frames in a row); exits 1 on any.
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {soakNight, soakDraw} from './lib-soak.mjs';

const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1] };

if (args[0] == '--one') {
  const sc = JSON.parse(args[1]);
  const t0 = Date.now();
  let res = [], st = '', sv = null, log = [];
  try {
    const g = sc.draw ? await soakDraw(sc) : soakNight(sc); sv = g.survey;
    /* a night that ends goes on to the next one (lib-soak) */
    for (let left = sc.secs; left > 0; left -= 30) g.run(min(30, left));
    res = g.errs(); st = g.state(); log = g.log();
  } catch (e) { res = [{w: 'boot', msg: String(e.message), stack: String(e.stack).split('\n').slice(0, 8).join('\n'), n: 1, run: 1, f: 0, t: 0}] }
  process.send({sc, res, st, sv, log, real: (Date.now() - t0) / 1000});
  process.exit(0);
}
function min(a, b) { return a < b ? a : b }

const mins = +arg('--mins') || 2, jobs = +arg('--jobs') || 3, only = arg('--only'), nochaos = args.includes('--nochaos'), draw = args.includes('--draw');
const seeds = (arg('--seeds') || '1,2').split(',').map(Number);
const SC = [];
let k = 0;
for (const seed of seeds) for (let map = 0; map < 5; map++) {
  /* per map: both roles, 1 and 2 monsters, few and many people, the player's person by AI or by chaos */
  const v = [
    {role: 'h', mon: 1, max: 2 + (seed + map) % 4, me: 'ai'},
    {role: 'm', mon: 1, max: 6 + (seed * 3 + map) % 7, me: 'chaos'},
    {role: 'h', mon: 2, max: 8 + (seed + map * 2) % 5, me: 'chaos'},
    {role: 'm', mon: 2, max: 12, me: 'ai'},
  ];
  /* with --draw, the whole draw too (lib-soak's soakDraw): low and high quality */
  if (draw) v.forEach((o, i) => { o.draw = 1; o.quality = (i + seed) % 2 ? 'high' : 'low' });
  for (const o of v) SC.push({...o, map, seed: seed * 100 + k++, obj: (seed + map) % 4, hard: (seed + map + o.max) % 4, comp: (seed + o.max) % 3, len: 20, secs: mins * 60, chaos: nochaos ? 0 : 1,
    name: `map${map}-${o.role}-${o.mon}mon-${o.max}p-${o.me}${o.draw ? '-draw-' + o.quality : ''}-s${seed}`});
}
const todo = SC.filter(s => !only || s.name.includes(only));
console.log(`${todo.length} nights of ${mins} min, ${jobs} at a time`);
const all = new Map();
let fails = 0, done = 0;
const self = fileURLToPath(import.meta.url);
async function worker() {
  while (todo.length) {
    const sc = todo.shift();
    const r = await new Promise(res => {
      const c = fork(self, ['--one', JSON.stringify(sc)], {execArgv: ['--max-old-space-size=1500'], stdio: ['ignore', 'inherit', 'inherit', 'ipc']});
      let got = null; c.on('message', m => { got = m }); c.on('exit', code => res(got || {sc, res: [{w: 'crash', msg: 'worker exited ' + code, stack: '', n: 1, run: 1, f: 0, t: 0}], st: '', real: 0}));
    });
    done++;
    console.log(`[${done}] ${sc.name}: ${r.real | 0}s real, ${r.st}, ${r.res.length} errors${r.sv ? ' water ' + Object.keys(r.sv.water).length + ' kinds' : ''}`);
    for (const e of r.res) {
      const key = e.w + ':' + e.msg + ':' + (e.stack.split('\n')[1] || '');
      const a = all.get(key);
      if (a) { a.n += e.n; a.run = Math.max(a.run, e.run); a.in.push(sc.name) }
      else { all.set(key, {...e, in: [sc.name], log: r.log}); console.log(`  NEW ${e.w}: ${e.msg} (frame ${e.f}, t ${e.t}s, ${e.n} frames, ${e.run} in a row, after ${e.ctx})\n    ${e.stack.split('\n').slice(1, 5).join('\n    ')}`) }
      fails++;
    }
  }
}
await Promise.all(Array.from({length: jobs}, worker));
console.log('\nSUMMARY');
for (const e of all.values()) console.log(`${e.w}: ${e.msg}  x${e.n} (max ${e.run} frames in a row) in ${e.in.length} nights: ${e.in.slice(0, 3).join(', ')}\n  ${e.stack.split('\n').slice(1, 4).join('\n  ')}\n  chaos before: ${(e.log || []).slice(-4).join(' ; ')}`);
if (all.size) { console.log(`FAIL: ${all.size} distinct exceptions`); process.exitCode = 1 } else console.log('no exceptions');
