// Look at your own body in first person, drawn in Node without a browser (lib-own-body.mjs): one sheet of pictures per
// state, looking ahead, down 45 degrees, straight down and to each side. Pink is the back side of a surface: never there.
// Usage: node scripts/view-own-body.mjs [role=h|m] [only=stand,run] [out=.shots-gp/own] [w=200] [h=125] [raw=1] [lod=1] [held=knife,torch]
import {mkdirSync, writeFileSync} from 'node:fs';
import {bootOwn, sheet} from './lib-own-body.mjs';
import {STATES} from './own-body-states.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const R = arg('role', 'h'), ONLY = arg('only', '').split(',').filter(Boolean), OUT = arg('out', '.shots-gp/own-' + R), W = +arg('w', 200), H = +arg('h', 125), HELD = arg('held', '').split(',').filter(Boolean);
mkdirSync(OUT, {recursive: true});
const g = await bootOwn({role: R});
if (arg('ap', '')) g.E(`Object.assign(G.me.ap,{${arg('ap', '')}});0`);
const st = STATES[R].filter(s => !ONLY.length || ONLY.includes(s.n));
for (const s of st) for (const k of HELD.length ? HELD : [s.held || null]) {
  const ims = [];
  for (const [pitch, side] of (arg("looks", "") ? JSON.parse(arg("looks", "")) : [[-.05, 0], [-.8, 0], [-1.42, 0], [-.6, 1], [-.6, -1]])) for (const x of s.at || [s.f || 16]) {
    g.reset(k, /torch|flash/.test(k || '') ? 'lt' : 'tool'); g.run(`IN.pitch=${pitch};${s.go || ''}`);
    for (let i = 0; i < x; i++) { if (s.each) g.run(s.each); if (s.lock !== 1) g.run(`IN.pitch=${pitch};IN.yaw=wrapA(${s.turn ?? 0}+${side}*1.5)`); g.frame(1, W / H) }
    const p = g.look({W, H, lod: +arg('lod', 1), raw: +arg('raw', 0)}); ims.push(p);
    console.log(s.n, k || '', 'pitch', pitch, 'side', side, 'f', x, 'back', (p.back * 100).toFixed(2) + '%', 'near', (p.near * 100).toFixed(2) + '%', 'own', (p.own * 100).toFixed(0) + '%', 'closest', p.min.toFixed(3), 'shove', g.E('len(CAMV.ep||[0,0,0])').toFixed(3));
  }
  writeFileSync(`${OUT}/${s.n}${k ? '-' + k : ''}.png`, sheet(ims, (s.at || [0]).length > 1 ? s.at.length : 5));
}
await g.close();
