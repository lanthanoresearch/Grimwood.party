// Height and build shape the live stats (docs/work/balance.md item 1, 39-stats.js bodyMul). No browser: it loads
// 00-core.js, the character defaults from 10-characters.js and 39-stats.js into a sandbox and checks:
// - the middle (height 1, build 0) changes nothing;
// - each slider end moves the stats the documented way (thicker: stronger, tougher, slower, more stamina drain, louder;
//   taller: faster, sees further, less sure-footed, a little less strong; shorter/lighter: quieter, less strong);
// - no stat moves more than about 8% at any corner;
// - the live cache (heroStatsOf) changes when the height or build changes, and when the kit changes.
// Prints a table of the corners. Exit code 1 on any failure.
// Usage: node scripts/test-body-stats.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src = f => readFileSync(new URL('../src/js/' + f, import.meta.url), 'utf8');
const ch = src('10-characters.js').split('\n').filter(l => /^const (AP0|FEAT)\b/.test(l)).join('\n');
const code = src('00-core.js') + '\n' + ch + '\n' + src('39-stats.js') + '\nglobalThis.__x={bodyMul,heroStats,heroStatsOf,AP0};';
const ctx = {console, Math, performance: {now: () => 0}};
vm.createContext(ctx); vm.runInContext(code, ctx);
const {bodyMul, heroStats, heroStatsOf, AP0} = ctx.__x;
let fail = 0;
const ok = (c, msg) => { if (!c) { fail++; console.log('FAIL', msg) } };
const tot = ap => { const s = heroStats(ap).by, o = {}; for (const k in s) o[k] = s[k].total; return o };
const mid = tot({...AP0, h: 1, b: 0}), base = tot(AP0);
for (const k in mid) ok(Math.abs(mid[k] - base[k]) < 1e-9, `middle body changes ${k}`);
const rel = ap => { const t = tot(ap), o = {}; for (const k in t) o[k] = t[k] / mid[k] - 1; return o };
const C = {tall: {h: 1.08, b: 0}, short: {h: .92, b: 0}, thick: {h: 1, b: 1}, thin: {h: 1, b: -1}, 'tall+thick': {h: 1.08, b: 1}, 'short+thin': {h: .92, b: -1}, 'tall+thin': {h: 1.08, b: -1}, 'short+thick': {h: .92, b: 1}};
const R = {};
for (const n in C) R[n] = rel({...AP0, ...C[n]});
const keys = Object.keys(mid);
console.log('change from the middle body, % (' + keys.join(', ') + ')');
for (const n in R) console.log(n.padEnd(12), keys.map(k => ((R[n][k] >= 0 ? '+' : '') + (R[n][k] * 100).toFixed(1)).padStart(6)).join(' '));
for (const n in R) for (const k of keys) ok(Math.abs(R[n][k]) <= .081, `${n} moves ${k} by ${(R[n][k] * 100).toFixed(1)}% (over 8%)`);
const sg = (n, k, s) => ok(Math.sign(R[n][k]) == s, `${n}: ${k} should go ${s > 0 ? 'up' : 'down'} (got ${(R[n][k] * 100).toFixed(1)}%)`);
sg('thick', 'strength', 1); sg('thick', 'health', 1); sg('thick', 'speed', -1); sg('thick', 'stamina', -1); sg('thick', 'noise', 1);
sg('tall', 'speed', 1); sg('tall', 'sight', 1); sg('tall', 'footing', -1); sg('tall', 'strength', -1);
sg('short', 'noise', -1); sg('short', 'footing', 1); sg('thin', 'strength', -1); sg('thin', 'noise', -1); sg('thin', 'speed', 1);
/* the live stats of a person in the woods follow the sliders and the kit */
const e = {ap: {...AP0}, tool: null, lt: null};
const s0 = heroStatsOf(e).strength.total;
e.ap = {...e.ap, b: 1}; const s1 = heroStatsOf(e).strength.total;
ok(s1 > s0, 'live stats do not follow the build slider');
e.ap = {...e.ap, h: 1.08}; const v1 = heroStatsOf(e).speed.total;
e.tool = {k: 'axe'}; const v2 = heroStatsOf(e).speed.total;
ok(v2 != v1, 'live stats do not follow the kit (an axe picked up)');
e.tool = null; ok(Math.abs(heroStatsOf(e).speed.total - v1) < 1e-9, 'live stats do not come back when the kit is dropped');
console.log(fail ? 'BODY STATS FAIL' : 'body stats ok');
if (fail) process.exitCode = 1;
