// The person's body in numbers (docs/work/body-build.md; 39-stats.js, 10-characters.js cleanAp and randAp). No browser:
// the stats, the appearance rules and the clothes are loaded into a sandbox. Checked:
// - an average person (and one with nothing said about height, build or wits) is changed by nothing;
// - every end of every slider goes the documented way, gives something and costs something;
// - the same true height, build and wits give a man and a woman the same numbers times FEM_B (docs/work/gear-rules.md: a
//   woman is slower, weaker, less sure-footed and gives off far less heat; nothing else), and it runs from 4'9" to 6'9";
// - points: 12 in the middle, 10 to 14 at the ends, hard bodies get more, and too many are taken back predictably;
// - whatever is sent in comes out as a legal person (hostile values, old saves, missing values);
// - random people are legal, use all their points, are mostly near average, and very short ones are rare;
// - the heat the creature sees, its AI's number and the page's number are the same;
// - the six bodies of the balance test (lib-bodies.mjs) are legal and use exactly their points;
// - the live numbers follow the body and the kit. Prints the ends as a table. Exit code 1 on any failure.
// Usage: node scripts/test-body-stats.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {BODIES_SRC} from './lib-bodies.mjs';
const src = f => readFileSync(new URL('../src/js/' + f, import.meta.url), 'utf8');
/* 10-characters: only the appearance part (from SKINC to the palette), not the sculpting */
const ch = src('10-characters.js'), look = ch.slice(ch.indexOf('const SKINC='), ch.indexOf('const palCache='));
const femK = src('12-human.js').match(/const FEM_K = [\d.]+;/)[0];
const gear = src('39b-gear.js'), wear = gear.slice(0, gear.indexOf('/* ---------- the start kit'));
const code = src('00-core.js') + '\n' + look + '\n' + femK + '\nfunction kitStats(){}\nconst MC={scarf:.09};\n' + src('39-stats.js') + '\n' + wear + '\n' + src('39e-wear-rules.js') + '\n' + src('39h-wear-guard.js') + '\nconst COLD={t:' + src('55e-cold.js').match(/\bt: (\d+)/)[1] + '};\n' + src('39w-warmth.js') + '\nglobalThis.__x={FEM_B,bodyMul,bodyPts,ptsOf,ptsUsed,trimFeats,tallOf,hOfTall,TALL_SPAN,BODY_K,cleanAp,randAp,randBody,rng,heroStats,heroStatsOf,heatOf,heatAllOf,wearOf,AP0,APN,FEAT};' + BODIES_SRC;
const ctx = {console, Math, performance: {now: () => 0}};
vm.createContext(ctx); vm.runInContext(code, ctx);
const X = ctx.__x, {AP0, cleanAp, tallOf, hOfTall, bodyMul, ptsOf, ptsUsed, heroStats, heroStatsOf} = X;
let fail = 0;
const ok = (c, msg) => { if (!c) { fail++; console.log('FAIL', msg) } };
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;
const person = (t, b, wi, sx = 0) => cleanAp({sx, h: hOfTall(1 + X.TALL_SPAN * t, {sx}), b, wi});
const tot = ap => { const s = heroStats(ap).by, o = {}; for (const k in s) o[k] = s[k].total; return o };
const mid = tot(AP0);

/* average: a man's body is changed by nothing, a woman's by FEM_B and nothing else */
const fem = k => X.FEM_B[k] ?? 1;
for (const sx of [0, 1]) { const M = bodyMul(cleanAp({sx})); for (const k in M) ok(near(M[k], sx ? fem(k) : 1), `average (sx ${sx}): ${k} is ${M[k]}`) }
{ /* what the owner asked for: clearly slower, weaker and less agile, and far less body heat; and no extra points for it */
  const F = X.FEM_B, m = heroStats(cleanAp({})).by, w = heroStats(cleanAp({sx: 1})).by, r = k => w[k].total / m[k].total;
  ok(Object.keys(F).sort().join() == 'footing,heat,speed,strength', 'a woman differs in ' + Object.keys(F));
  ok(r('speed') <= .87 && r('speed') >= .8 && r('strength') <= .76 && r('footing') <= .82 && r('heat') <= .5, 'a woman: ' + ['speed', 'strength', 'footing', 'heat'].map(k => k + ' x' + r(k).toFixed(2)));
  ok(heroStats(cleanAp({sx: 1, sh: 3})).by.footing.total < m.footing.total, 'bare feet give a woman back all of a man\'s footing');
  ok(ptsOf(cleanAp({sx: 1})) == ptsOf(cleanAp({})), 'a woman gets other points') }
/* an old look (no wits) keeps its height and build */
{ const a = cleanAp({h: 1.08, b: .6}), w = cleanAp({sx: 1, h: .92, b: -.4}); const s = b => b * (1 + .7 * Math.abs(b));
  ok(a.h == 1.08 && near(s(a.b), .6, 1e-6) && a.wi === 0 && w.h == .92 && near(s(w.b), -.4, 1e-6), 'an old look changed: ' + JSON.stringify([a, w])) }

/* the ends */
const ends = {tall: [1, 0, 0], short: [-1, 0, 0], heavy: [0, 1, 0], thin: [0, -1, 0], sharp: [0, 0, 1], unwary: [0, 0, -1]};
const keys = Object.keys(X.BODY_K), R = {};
console.log('change from average, %'.padEnd(12)); console.log(''.padEnd(10), keys.map(k => k.slice(0, 8).padStart(8)).join(' '));
for (const n in ends) {
  const m = bodyMul(person(...ends[n])); R[n] = m;
  console.log(n.padEnd(10), keys.map(k => ((m[k] >= 1 ? '+' : '') + ((m[k] - 1) * 100).toFixed(0)).padStart(8)).join(' '), ' points', ptsOf(person(...ends[n])));
  const low = {noise: 1, seen: 1, heat: 1}, d = keys.map(k => (m[k] - 1) * (low[k] ? -1 : 1));
  ok(d.some(v => v > .02) && d.some(v => v < -.02), n + ' only gives or only costs');
  const f = bodyMul(person(...ends[n], 1)); for (const k of keys) ok(near(f[k], m[k] * fem(k), 1e-6), `${n}: a woman of the same height differs in ${k} by something else than FEM_B`);
}
const sg = (n, k, s) => ok(Math.sign(R[n][k] - 1) == s, `${n}: ${k} should go ${s > 0 ? 'up' : 'down'}`);
sg('heavy', 'strength', 1); sg('heavy', 'health', 1); sg('heavy', 'speed', -1); sg('heavy', 'stamina', -1); sg('heavy', 'noise', 1); sg('heavy', 'heat', 1); sg('thin', 'heat', -1); sg('thin', 'speed', 1);
sg('tall', 'speed', 1); sg('tall', 'reach', 1); sg('tall', 'sight', 1); sg('tall', 'footing', -1); sg('tall', 'heat', 1); sg('tall', 'hide', -1); sg('tall', 'seen', 1); sg('tall', 'noise', 1);
sg('short', 'speed', -1); sg('short', 'reach', -1); sg('short', 'strength', -1); sg('short', 'sight', -1); sg('short', 'hide', 1); sg('short', 'heat', -1); sg('short', 'noise', -1); sg('short', 'seen', -1);
for (const k of ['hearing', 'calm', 'hands']) { sg('sharp', k, 1); sg('unwary', k, -1) } for (const k of ['strength', 'stamina', 'health']) { sg('sharp', k, -1); sg('unwary', k, 1) }
ok(R.short.speed < .86 && R.short.hide > 1.35, 'very short should be much slower and hide far better');
/* the range: two feet, 4'9" to 6'9" */
const inch = ap => Math.round(tallOf(ap) * 1.76 / .0254);
for (const sx of [0, 1]) { ok(inch(cleanAp({sx, h: 0})) == 57, 'shortest is ' + inch(cleanAp({sx, h: 0})) + ' in'); ok(inch(cleanAp({sx, h: 9})) == 81, 'tallest is ' + inch(cleanAp({sx, h: 9})) + ' in') }

/* points */
ok(ptsOf(AP0) == 12, 'average gets ' + ptsOf(AP0));
let lo = 99, hi = 0; for (let t = -1; t <= 1.001; t += .1) for (let b = -1; b <= 1.001; b += .1) for (let w = -1; w <= 1.001; w += .25) { const n = ptsOf(person(t, b, w)); lo = Math.min(lo, n); hi = Math.max(hi, n) }
ok(lo == 10 && hi == 14, `points run ${lo} to ${hi}, not 10 to 14`);
ok(ptsOf(person(-1, 0, 0)) == 14 && ptsOf(person(1, 0, 0)) == 11, 'very short should get 14 and very tall 11');
{ const a = cleanAp({sp: 5, str: 5, ey: 2, tg: 0, sta: 0, ft: 0, h: 1.173}); ok(ptsUsed(a) == 11 && a.sp == 5 && a.str == 4, 'one too many should come off the highest, the later of equals: ' + JSON.stringify(a)) }
{ const a = cleanAp({sp: 5, str: 5, ey: 5, tg: 5, sta: 5, ft: 5}); ok(ptsUsed(a) == 12 && X.FEAT.every(f => a[f[0]] == (f[0] == 'wm' ? 0 : 2)), 'all fives become all twos (and nothing in Warmth, which a look without it has none of)') }

/* anything sent in */
const bad = [null, 5, 'x', {}, {h: NaN, b: 'a', wi: Infinity, sp: 99}, {h: -4, b: 40, wi: -40, sx: 7}, {h: '1.1', wi: '0.5'}, {h: null, b: null, wi: null, sx: 1}, {wi: {}, h: []}];
for (const q of bad) { const a = cleanAp(q); ok(Object.keys(AP0).every(k => typeof a[k] == 'number' && isFinite(a[k])) && Math.abs(a.b) <= 1 && Math.abs(a.wi) <= 1 && tallOf(a) >= 1 - X.TALL_SPAN - 1e-9 && tallOf(a) <= 1 + X.TALL_SPAN + 1e-9 && ptsUsed(a) <= ptsOf(a), 'not a legal person from ' + JSON.stringify(q) + ': ' + JSON.stringify(a)); ok(JSON.stringify(cleanAp(a)) == JSON.stringify(a), 'cleaning twice changes ' + JSON.stringify(q)) }

/* hair and beard go with the body: whatever is sent in, whatever the dice give (owner message 174) */
{ const N = [...Array(X.APN.hair.length).keys()], got = sx => [...new Set(N.map(h => cleanAp({sx, hair: h, beard: 3}).hair))].sort((a, b) => a - b).join();
  ok(got(1) == '2,3,4,5,6,7,8,9', 'a woman has no shaved head and no buzz cut: ' + got(1)); ok(got(0) == '0,1,2,4,5,6,7,8,9', 'a man has no long hair: ' + got(0));
  ok(N.every(h => cleanAp({sx: 1, hair: h, beard: 3}).beard == 0) && cleanAp({sx: 0, beard: 3}).beard == 3, 'a woman never has a beard');
  const r = X.rng(5), seen = [{}, {}]; for (let i = 0; i < 4000; i++) { const a = X.randAp(r, i & 1); seen[a.sx][a.hair] = (seen[a.sx][a.hair] || 0) + 1; ok(!(a.sx && (a.hair < 2 || a.beard)) && !(!a.sx && a.hair == 3), 'random: hair ' + a.hair + ', beard ' + a.beard + ' on sx ' + a.sx) }
  for (const s of seen) { const v = Object.values(s); ok(Math.max(...v) < 1.6 * Math.min(...v), 'the dice favour one style: ' + JSON.stringify(s)) } }

/* random people */
for (const wide of [0, 1]) {
  const r = X.rng(11 + wide), N = 6000; let vs = 0, vt = 0, avg = 0, unspent = 0, big = 0;
  for (let i = 0; i < N; i++) { const a = X.randAp(r, wide), t = (tallOf(a) - 1) / X.TALL_SPAN; if (t < -.7) vs++; if (t > .7) vt++; if (Math.abs(t) < .4) avg++; if (Math.abs(a.b) > .8 || Math.abs(a.wi) > .8) big++; if (ptsUsed(a) != ptsOf(a)) unspent++; ok(JSON.stringify(cleanAp(a)) == JSON.stringify(a), 'a random person is not legal') }
  console.log(wide ? 'the dice on the page:' : 'AI people:', `very short ${(100 * vs / N).toFixed(1)}%, very tall ${(100 * vt / N).toFixed(1)}%, near average ${(100 * avg / N).toFixed(0)}%, far ends of build or wits ${(100 * big / N).toFixed(1)}%`);
  ok(!unspent, unspent + ' random people with points unspent or overspent');
  if (!wide) ok(vs / N > .002 && vs / N < .02 && vt / N < .04 && avg / N > .75 && vs < vt, 'AI bodies are not mostly near average with rare ends');
}

/* heat: the drawn sight (heatOf, per part), the AI (heatAllOf) and the page (stat) agree */
for (const q of [[1, 1, 0], [-1, -1, 0], [0, .5, 0], [.4, -.7, 1]]) for (const ol of [0, 5, 6]) {
  const ap = {...person(...q), ol}, e = {ap}, h = X.heatOf(e), page = heroStats(ap).by.heat.total / 100;
  ok(near(.25 * h[0] + .5 * h[1] + .25 * h[2], page, 1e-6) && near(X.heatAllOf(e), page, 1e-6), `heat differs: sight ${h}, page ${page}`);
}

/* the six bodies of test-builds: legal, every point spent */
for (const B of ctx.BODIES) for (const sx of [0, 1]) { const a = ctx.apOfBody(B, {...AP0, sx}); ok(X.FEAT.every(f => a[f[0]] == (B.f[f[0]] ?? 0)) && ptsUsed(a) == ptsOf(a), `${B.n}: spends ${Object.values(B.f).reduce((s, v) => s + v, 0)} of ${ptsOf(a)}`) }

/* live */
const e = {ap: cleanAp({}), tool: null, lt: null}, v = k => heroStatsOf(e)[k].total;
const s0 = v('strength'); e.ap = {...e.ap, b: 1}; ok(v('strength') > s0, 'live stats do not follow the build slider');
const c0 = v('calm'); e.ap = {...e.ap, wi: 1}; ok(v('calm') > c0, 'live stats do not follow the wits slider');
e.ap = {...e.ap, h: 1.08}; const v1 = v('speed'); e.tool = {k: 'axe'}; ok(v('speed') != v1, 'live stats do not follow the kit'); e.tool = null; ok(near(v('speed'), v1), 'live stats do not come back when the kit is dropped');
{ const w = {ap: person(-1, -1, 0), tool: {k: 'shotgun'}}, s = {ap: person(0, 1, 0), tool: {k: 'shotgun'}}, r = q => { const a = heroStatsOf(q).speed.total; const t = q.tool; q.tool = {k: 'tq'}; const b = heroStatsOf(q).speed.total; q.tool = t; return a / b }; ok(r(w) < r(s) - .01, 'a heavy gun should slow a weak person more than a strong one') }
console.log(fail ? 'BODY STATS FAIL' : 'body stats ok');
if (fail) process.exitCode = 1;
