// Levels (docs/work/levels.md): made-up people in order, old totals, nonsense from a page, who wins what, and that the
// server counts a night as the page does. Runs in Node, no browser, a second or two.
// Usage: node scripts/test-levels.mjs
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path'; import {tmpdir} from 'node:os'; import vm from 'node:vm';
import {makeSocial} from '../server/social.js';
const root = resolve(new URL('..', import.meta.url).pathname);
const X = vm.runInNewContext(readFileSync(join(root, 'src/js/79-levels.js'), 'utf8') + '\n;({LEVELS, levelSt, levelAdd, levelOf, levelNext, nightWin})');
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (!c && x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++ };
const J = x => JSON.stringify(x), same = (a, b) => J(a) == J(b);

/* ---------- people ---------- */
const P = {
  'nothing yet': {}, '3 games, all won': {n: 3, g: 3, v: 3, md: {hunt: {n: 3, v: 3}}}, '20 games, 90 %': {n: 20, g: 20, v: 18, md: {hunt: {n: 12, v: 11}}},
  '200 games, 35 %': {n: 200, g: 200, v: 70, md: {classic: {n: 120, v: 42}}}, '200 games, 60 %': {n: 200, g: 200, v: 120, md: {hunt: {n: 90, v: 54}}},
  '60 games, 50 %': {n: 60, g: 60, v: 30, md: {reach: {n: 30, v: 15}}}, '400 games, 65 %': {n: 400, g: 400, v: 260, md: {night: {n: 200, v: 130}}},
  '2000 games, 20 %': {n: 2000, g: 2000, v: 400, md: {obj: {n: 900, v: 180}}}, 'old: 50 nights, 30 survived': {n: 50, s: 30, k: 4, m: 5}, 'old: 7 nights, 3 survived': {n: 7, s: 3, k: 1},
};
const L = {}; for (const k in P) { const l = L[k] = X.levelOf(P[k]); console.log('     ' + k.padEnd(30) + (l.tag + (l.pct == null ? '' : ', ' + l.pct + '% of ' + l.g)).padEnd(44) + X.levelNext(l)) }
const i = k => L[k].i;
ok(i('nothing yet') == 0 && i('3 games, all won') == 0, 'nobody is anything after 3 games, however good');
ok(i('20 games, 90 %') <= 2 && i('20 games, 90 %') > i('3 games, all won') && i('20 games, 90 %') < i('200 games, 35 %'), '20 games with 90 % is a start, no more');
ok(i('200 games, 35 %') < i('60 games, 50 %') + 1 && i('200 games, 35 %') < i('200 games, 60 %') && i('200 games, 60 %') < i('400 games, 65 %'), 'as many games: whoever wins more is higher');
ok(i('2000 games, 20 %') < i('200 games, 35 %') && i('400 games, 65 %') == X.LEVELS.length - 1, 'only playing a lot does not get anybody up; the top can be reached');
ok(L['nothing yet'].pct === null && L['old: 7 nights, 3 survived'].name == 'Wanderer' && L['old: 50 nights, 30 survived'].pct == 64, 'old totals: nights survived and kills are the wins', L['old: 50 nights, 30 survived']);
{ let bad = ''; for (let g = 0; g <= 400; g += 7) for (let v = 0; v < g; v += 5) { const a = X.levelOf({n: g, g, v}).i, b = X.levelOf({n: g, g, v: v + 1}).i; if (b < a) bad += g + '/' + v + ' ' } ok(!bad, 'one more win never lowers a level', bad) }
{ let bad = ''; for (const k in P) { const l = L[k]; if (!l.need) continue; for (const mo of ['hunt', 'reach', 'classic', '']) { let st = P[k], w = l.need.w; for (let n = 0; n < l.need.g; n++) st = X.levelAdd(st, {n: 1, v: w-- > 0 ? 1 : 0, mo}); if (X.levelOf(st).i <= l.i && (!mo || !l.mode || l.mode.k == mo)) bad += k + ' ' + mo + '; ' } } ok(!bad, 'whoever does what it says gets to the next level', bad) }
{ const a = X.levelOf({n: 150, g: 150, v: 75, md: {hunt: {n: 50, v: 40}, obj: {n: 50, v: 10}}}), b = X.levelOf({n: 150, g: 150, v: 75, md: {hunt: {n: 49, v: 40}, obj: {n: 51, v: 10}}}); ok(a.i > b.i && a.mode.k == 'hunt' && b.mode.k == 'obj', 'the mode played most counts twice', [a, b]) }

{ let bad = ''; for (let g = 0; g < 600; g += 5) for (let q = 0; q <= 10; q++) { const v = Math.round(g * q / 10), l = X.levelOf({n: g, g, v}), t = X.levelNext(l), m = t.match(/It takes (\d+) games, at least (\d+)%/); if (m) { const a = +m[1], w = Math.ceil(a * m[2] / 100 + .5) + 2; if (w >= v && w - v <= a - g && X.levelOf({n: a, g: a, v: w}).i <= l.i) bad += g + '/' + v + ' ' } } ok(!bad, 'what a far level is said to take is true', bad) }
/* ---------- nonsense ---------- */
for (const st of [null, 5, 'x', [], {n: -4, s: NaN, k: 'a'}, {n: 5, g: 99, v: 99, md: {hunt: {n: 99, v: 99}}}, {n: 1e99, g: 3, v: 4}, {n: 9, g: 9, v: 1, md: {hunt: {n: 5, v: 5}, obj: {n: 5, v: 5}}}, {n: 9, g: 9, md: {hunt: null, __proto__: {n: 1}, constructor: {n: 2, v: 2}, 'A b': {n: 3}}}, {n: 3, s: 9, k: 900}]) {
  const o = X.levelSt(st), l = X.levelOf(st), M = Object.values(o.md), sum = k => M.reduce((a, x) => a + x[k], 0);
  ok([o.n, o.s, o.k, o.m, o.g, o.v, ...M.flatMap(x => [x.n, x.v])].every(v => Number.isInteger(v) && v >= 0) && o.v <= o.g && o.g <= o.n && sum('n') <= o.g && sum('v') <= o.v && l.name && !/NaN|undefined|null/.test(X.levelNext(l) + l.tag), 'cleaned: ' + J(st), o);
}

/* ---------- who won ---------- */
const R = (w, m, P, M = [{id: 9, ok: 1, k: 0}]) => ({w, md: {m}, P: P.map((p, i) => ({id: i + 1, ...p})), M}), W = (r, id = 1) => X.nightWin(r, id), up = {ok: 1}, dn = {ok: 0};
ok(W(R('dawn', 'night', [up, dn])) == 1 && W(R('dawn', 'night', [up, dn]), 2) == 0, 'dawn: who is alive');
ok(W(R('last', 'classic', [up, dn, dn, dn])) == 1 && W(R('last', 'classic', [up, dn, dn, dn], [{id: 9, ok: 1, k: 3}]), 9) == 1 && W(R('last', 'classic', [up, up, up, dn], [{id: 9, ok: 1, k: 1}]), 9) == 0, 'the last one standing; the monster when it got half of them');
ok(W(R('esc', 'reach', [{ok: 1, out: 90}, up])) == 1 && W(R('esc', 'reach', [{ok: 1, out: 90}, up]), 2) == 0, 'Escape: who is out, not who is only alive');
ok(W(R('people', 'hunt', [up, dn, {ok: 0, how: 'left'}], [{id: 9, ok: 0, k: 1}]), 2) == 1 && W(R('people', 'hunt', [up, dn, {ok: 0, how: 'left'}], [{id: 9, ok: 0, k: 3}]), 3) == 0 && W(R('people', 'hunt', [up], [{id: 9, ok: 0, k: 1}]), 9) == 0, 'the hunt: every hunter, not who left; not a dead monster');
ok(W(R('time', 'hunt', [up])) == 0 && W(R('time', 'hunt', [up]), 9) == 1 && W(R('lost', 'obj', [up])) == 0 && W(R('monster', 'classic', [dn]), 9) == 1, 'the hunt ran out, nobody got out, everybody dead: the monster');
ok(W(R('mleft', 'classic', [up], [{id: 9, ok: 0, lv: 1, k: 5}]), 9) == 0 && W(R('dawn', 'night', [up], [])) == -1 && W(R('away', 'night', [up])) == -1 && W(R('dawn', 'night', [up]), 77) == -1, 'who left as the monster lost; no monster, no game');

/* ---------- the server counts the same ---------- */
const D = mkdtempSync(join(tmpdir(), 'gw-lv-')), ds = [{n: 1, s: 1, v: 1, mo: 'hunt'}, {n: 1, s: 0, v: 0, mo: 'obj'}, {n: 1, s: 0, v: -1, mo: 'night'}, {n: 1, s: 1}, {n: 1, m: 1, k: 2}, {n: 1, m: 1, k: 1}, {n: 1, v: 7, mo: 'constructor'}, {n: 1, v: 1, mo: 'NO WAY'}, {n: 1, m: 1, k: 3, v: 0, mo: 'classic'}];
const olds = [{n: 50, s: 30, k: 4, m: 5}, {}, {n: 5, g: 99, v: 99, md: {hunt: {n: 99, v: 99}}}, P['200 games, 60 %'], {n: 9, g: 9, v: 1, md: {hunt: {n: 5, v: 5}, obj: {n: 5, v: 5}}}];
const byId = {}; olds.forEach((st, i) => ds.forEach((d, j) => { const id = 'u' + i + '_' + j; byId[id] = {id, st, toks: {}} }));
writeFileSync(join(D, 'accounts.json'), J({byId}));
const S = await makeSocial({DATA: D, send() {}, log() {}, txt: s => String(s || ''), clip: v => v, wss: {clients: new Set()}, gameOf: () => null});
const pick = o => { const q = X.levelSt(o); return {g: o.g, v: o.v, md: o.md, n: o.n, s: o.s, k: o.k, m: o.m, same: same([q.g, q.v, q.md], [o.g, o.v, o.md])} };
let bad = []; olds.forEach((st, i) => ds.forEach((d, j) => { const id = 'u' + i + '_' + j; S.credit(id, d); const a = pick(S._acc().byId[id].st), b = pick(X.levelAdd(st, {...d, v: d.v > 1 ? 1 : d.v})); if (!same(a, b) || !a.same) bad.push([st, d, a, b]) }));
ok(!bad.length, 'server and page count every kind of night alike (' + olds.length * ds.length + ')', bad.slice(0, 2));
{ const u = S._acc().byId.u1_0, d = {n: 1, s: 1, v: 1, mo: 'hunt', id: 'mabcdefgh2345'}, n = u.st.n; S.credit('u1_0', d); S.credit('u1_0', d); S.credit('u1_0', {...d, v: 0}); ok(u.st.n == n + 1 && !JSON.stringify(u.st).includes('mabc'), 'the same night told three times counts once'); }
ok(!('n' in Object), 'a mode called constructor does no harm');
await S.flush(); rmSync(D, {recursive: true, force: true});
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
