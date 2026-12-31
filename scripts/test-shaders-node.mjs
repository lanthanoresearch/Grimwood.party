// Compiles the game's big shaders with glslangValidator, no browser and no graphics card needed: a quick check that a
// change to the shared lighting (LIT), the weather or the water still compiles. (apt install glslang-tools)
// Usage: node scripts/test-shaders-node.mjs
import {nodeWorld} from './lib-node-world.mjs';
import {writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const W = nodeWorld(), dir = mkdtempSync(join(tmpdir(), 'glsl-'));
const H = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;\n';
/* what 01-gl-textures puts before every shader */
const SAFE = W.ev('SAFE');
const L = [['st', 'SVS', 'SFS', ['', 'A2C', 'DEPTH', 'BAKE', 'WINTER', 'A2C,WINTER', 'BAKE,WINTER']], ['te', 'TVS', 'TFS', ['', 'DEPTH', 'WINTER']], ['cliff', 'RIMC_V', 'RIMC_F()', ['', 'WINTER']], ['im', 'IVS', 'IFS', ['', 'A2C']], ['cm', 'FSV', 'CMF', ['']], ['pa', 'PVS', 'PFS', ['']], ['fn', 'FSV', 'FNF', ['', 'WINTER']],
  ['sky', 'FSV', 'SKF2', ['']], ['ch', 'charVS(41)', 'charFS()', ['', 'LOWQ', 'DEPTH']], ['wat', 'WVS_NEAR', 'WFS', ['', 'WINTER']], ['fall', 'WFALLV', 'WFALLF', ['', 'WINTER']], ['wfar', 'WVS_FAR', 'WFS', ['', 'WINTER']],
  ['rain', 'WXD_VS()', 'WXD_FS', ['']], ['splash', 'WXS_VS()', 'WXS_FS', ['']], ['tracks', 'TRK_VS', 'TRK_FS', ['']], ['flake', 'WXN_VS()', 'WXN_FS', ['']], ['leaf', 'WXL_VS()', 'WXL_FS', ['']], ['bolt', 'WXB_VS()', 'WXB_FS', ['']]];
L.push(['skin', 'skinVS(41)', 'skinFS()', ['', 'LOWQ', 'A2C', 'DEPTH', 'MASK']], ['skinheat', 'skinVS(41)', 'skinHeatFS()', ['']], ['skinman', 'skinCharVS()', 'skinCharFS()', ['', 'LOWQ,SKW', 'SKW']], ['skinfur', 'skinFurVS()', 'skinFurFS()', ['', 'LOWQ', 'A2C']]);
L.push(['shrike', 'skinVS(41)', 'shrFS()', ['', 'LOWQ', 'A2C', 'DEPTH', 'MASK']], ['shrikeheat', 'skinVS(41)', 'shrHeatFS()', ['']], ['shrikewing', 'shrWingVS', 'shrWingFS()', ['', 'LOWQ', 'A2C', 'DEPTH', 'MASK']], ['shrikewingheat', 'shrWingVS', 'shrWingHeatFS()', ['']]);
/* stand-ins for what the baked people bring along */
W.ev(`HUMLAND=new Proxy({},{get:()=>1.5});HUMEYE={L:{c:'.03,1.6,.08',ax:'0.,0.,1.'},R:{c:'-.03,1.6,.08',ax:'0.,0.,1.'}};0`);
let bad = 0;
for (const [n, v, f, defs] of L) for (const d of defs) {
  const src = [v, f].map(x => { try { return W.ev(`typeof (${x})=='string'?(${x}):null`) } catch (e) { console.log(String(e).slice(0, 160)); return null } });
  if (!src[0] || !src[1]) { console.log('skip ' + n + ' (' + (src[0] ? f : v) + ')'); continue }
  const fs_ = src.map((s, i) => { const p = join(dir, `${n}${d}.${i ? 'frag' : 'vert'}`); writeFileSync(p, H + d.split(',').filter(Boolean).map(q => `#define ${q}\n`).join('') + SAFE + s); return p });
  const r = spawnSync('glslangValidator', ['-l', ...fs_], {encoding: 'utf8'});
  if (r.error) { console.log('no glslangValidator here'); process.exit(0) }
  if (r.status) { bad++; console.log('FAIL', n, d, '\n' + r.stdout.split('\n').filter(x => /ERROR/.test(x)).slice(0, 8).join('\n')) } else console.log('ok  ', n, d);
}
process.exit(bad ? 1 : 0);
