// Levels (docs/work/levels.md): made-up people play and get what they deserve, old totals, nonsense from a page, who wins what,
// and that the server counts a night as the page does. Runs in Node, no browser, a second or two.
// Usage: node scripts/test-levels.mjs
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path'; import {tmpdir} from 'node:os'; import vm from 'node:vm';
import {makeSocial} from '../server/social.js';
const root = resolve(new URL('..', import.meta.url).pathname);
const X = vm.runInNewContext('const lived = p => !!p && !!p.ok && !p.dn;' + readFileSync(join(root, 'src/js/79-levels.js'), 'utf8') + '\n;({LEVELS, LV_FEW, levelSt, levelAdd, levelOf, levelOld, levelNext, levelFor, levelTag, nightWin, nightRole})');
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (!c && x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++ };
const J = x => JSON.stringify(x), same = (a, b) => J(a) == J(b);

/* ---------- people ----------
   Each plays so many nights: [mode, games, how often they win, live on (or get half), do their part (or get all)], alone or not */
const rng = s => () => (s = s * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff;
function play(G, st = {}, seed = 7) {
  const r = rng(seed); for (let i = 0; i < 20; i++) r();
  for (const [m, mo, n, v, l, e, a] of G) for (let i = 0; i < n; i++) { const w = r() < v; st = X.levelAdd(st, {n: 1, m: m == 'm' ? 1 : 0, mo, v: w ? 1 : 0, s: m == 'h' && r() < l ? 1 : 0, k: m == 'm' ? w ? 3 : 1 : 0, a: a ? 1 : 0, l: r() < (w ? Math.min(1, l * 1.4) : l * .5) ? 1 : 0, e: r() < e ? 1 : 0}) }
  return st;
}
const M5 = ['night', 'reach', 'obj', 'hunt', 'classic'], all = (m, n, v, l, e, a) => M5.map(k => [m, k, n / 5, v, l, e, a]);
const P = {
  'one game, won': play([['h', 'night', 1, 1, 1, 1]]),
  'new and lucky: 6 games, all won': play([['h', 'night', 6, 1, 1, 1]]),
  'plays a lot and loses: 300, 15 %': play(all('h', 300, .15, .12, .2)),
  'ordinary: 60 games, 40 %': play(all('h', 60, .4, .35, .35)),
  'good hunter (60 of 100), bad monster (4 of 25)': play([...all('h', 100, .6, .5, .6), ...all('m', 25, .16, .2, .04)]),
  'only Survive: 200 games, 70 %': play([['h', 'night', 200, .7, .65, .6]]),
  'very good: 250 games, 75 %, all modes': play(all('h', 250, .75, .7, .75)),
  'very good monster: 200 games, 80 %': play(all('m', 200, .8, .75, .55)),
  'alone against AI: 400 games, 95 %': play(all('h', 400, .95, .95, .9, 1)),
  'hides: 200 games, 60 % won, never helps': play(all('h', 200, .6, .55, 0)),
  'old: 50 nights, 30 lived, 5 as the monster': {n: 50, s: 30, k: 4, m: 5},
  'old: 400 nights, 380 lived': {n: 400, s: 380},
};
const L = {}; for (const k in P) { const h = L[k] = X.levelOf(P[k], 'h'), m = X.levelOf(P[k], 'm'); L[k + '/m'] = m; for (const l of [h, m]) if (l.n) console.log('     ' + k.padEnd(48) + ((l.i < 0 ? '-' : l.name + ' (' + l.say + ')') + ', score ' + l.score + ', ' + l.pct + '% of ' + l.n).padEnd(62) + X.levelNext(l)) }
const i = k => L[k].i;
ok(i('one game, won') == -1 && X.levelTag(P['one game, won'], 'h', 'night') == 'New player' && X.levelNext(L['one game, won']) == 'Too early to tell. 4 more games.', 'one game won says nothing yet', X.levelNext(L['one game, won']));
ok(i('new and lucky: 6 games, all won') == 1, 'six games won in a row: a start, no more');
ok(i('plays a lot and loses: 300, 15 %') == 0, 'playing a lot does not get anybody up');
ok(i('ordinary: 60 games, 40 %') == 2, 'ordinary is Fair');
{ const k = 'good hunter (60 of 100), bad monster (4 of 25)'; ok(i(k) >= 4 && i(k + '/m') <= 1, 'a good hunter and a bad monster are both in one person') ; ok(/hunter/.test(X.levelTag(P[k], 'h', 'zz')) && /, monster$/.test(X.levelTag(P[k], 'm')) && / \(Hunt\)$/.test(X.levelTag(P[k], 'h', 'hunt')) && X.levelFor(P[k]).role == 'h', 'beside the name: the role and the mode of tonight, else what they play most', [X.levelTag(P[k], 'h', 'hunt'), X.levelTag(P[k])]) }
{ const k = 'only Survive: 200 games, 70 %', m = X.levelOf(P[k], 'h', 'night'); ok(i(k) == 4 && m.i > 4 && /modes/.test(X.levelNext(L[k])), 'one mode only: high in that mode, and the whole hunter waits for others', m) }
ok(i('very good: 250 games, 75 %, all modes') == 6 && i('very good monster: 200 games, 80 %/m') == 6, 'the top can be reached');
ok(i('alone against AI: 400 games, 95 %') <= 3 && i('hides: 200 games, 60 % won, never helps') < i('good hunter (60 of 100), bad monster (4 of 25)') + 1 && i('hides: 200 games, 60 % won, never helps') <= 4, 'alone against AI, or hiding: never to the top');
ok(L['old: 50 nights, 30 lived, 5 as the monster'].n == 45 && L['old: 50 nights, 30 lived, 5 as the monster'].v == 30 && i('old: 50 nights, 30 lived, 5 as the monster/m') == -1 && i('old: 400 nights, 380 lived') <= 3, 'old nights: as a hunter as they were, never to the top; as the monster nothing is made up');
{ const st = X.levelAdd(X.levelAdd(P['old: 50 nights, 30 lived, 5 as the monster'], {n: 1, m: 1, k: 3, v: 1, mo: 'hunt', a: 0, l: 1, e: 1}), {n: 1, v: 1, s: 1, mo: 'reach', a: 0, l: 1, e: 1}), o = X.levelOld(st), a = X.levelOf(st, 'h'), b = X.levelOf(st, 'h', 'reach'); ok(o.h == 45 && o.m == 5 && o.k == 4 && a.n == 46 && b.n == 1 && X.levelOf(st, 'm').n == 1, 'new nights beside old ones: the old stay what they were', [o, a.n]); const back = X.levelAdd({...st, n: st.n + 1, g: st.g + 1, s: st.s + 1, v: st.v + 1}, {n: 1, v: 0, mo: 'reach', a: 0}); ok(X.levelOld(back).h == 46, 'a night counted by a server from before (this one taken back for a while) is an old night') }
{ let bad = ''; for (const r of ['h', 'm']) for (let g = 0; g <= 300; g += 7) for (let v = 0; v < g; v += 5) { const q = v => ({n: g, g, v, rl: {c: [g, 0, 0, 0, g], [r]: {hunt: [g, v, 0, v >> 1, v >> 2]}}}), a = X.levelOf(q(v), r).i, b = X.levelOf(q(v + 1), r).i; if (b < a) bad += g + '/' + v + ' ' } ok(!bad, 'one more win never lowers a level', bad) }
/* what it says the next level takes is true: exactly that many games, that score and those modes, and it is there */
{ let bad = ''; for (const k in P) for (const r of ['h', 'm']) for (const mo of ['', 'night']) { let st = P[k], l = X.levelOf(st, r, mo); if (l.i < 0 || !l.need) continue; const was = l.i, t = l.need; let n = 0; while (n++ < 3000 && (l.n < t.g || l.score < t.score || l.many < t.modes)) { st = X.levelAdd(st, {n: 1, m: r == 'm' ? 1 : 0, v: 1, mo: mo || M5[n % 5], a: 0, l: 1, e: 1}); l = X.levelOf(st, r, mo) } if (l.i <= was) bad += k + '/' + r + mo + ' ' } ok(!bad, 'whoever has what it asks for has the next level', bad) }
{ const w = X.LEVELS.flatMap(l => l.slice(4)); ok(new Set(w).size == w.length && X.LEVELS.findIndex(l => l[4] == 'Survivor') >= 4 && X.LEVELS.every((l, i, A) => !i || l[0] >= A[i - 1][0] && l[1] > A[i - 1][1]), 'every name once; Survivor takes 40 games') }

/* ---------- nonsense ---------- */
for (const st of [null, 5, 'x', [], {n: -4, s: NaN, k: 'a'}, {n: 5, g: 99, v: 99, md: {hunt: {n: 99, v: 99}}}, {n: 1e99, g: 3, v: 4}, {n: 9, g: 9, v: 1, md: {hunt: {n: 5, v: 5}, obj: {n: 5, v: 5}}}, {n: 9, g: 9, md: {hunt: null, __proto__: {n: 1}, constructor: {n: 2, v: 2}, 'A b': {n: 3}}}, {n: 3, s: 9, k: 900}, {n: 9, g: 9, rl: 7}, {n: 9, g: 9, rl: {c: 'x', h: {hunt: [5, 9, 9, 9, 'a'], obj: 3, constructor: [1], 'A b': [2, 2]}, m: [1]}}]) {
  const o = X.levelSt(st), l = X.levelOf(st, 'h'), M = Object.values(o.md), sum = k => M.reduce((a, x) => a + x[k], 0);
  ok([o.n, o.s, o.k, o.m, o.g, o.v, ...M.flatMap(x => [x.n, x.v])].every(v => Number.isInteger(v) && v >= 0) && o.v <= o.g && o.g <= o.n && sum('n') <= o.g && sum('v') <= o.v && ['h', 'm'].every(r => Object.values(o.rl[r]).every(x => x.length == 5 && x.every(v => Number.isInteger(v) && v >= 0) && x[1] <= x[0] && x[2] <= x[1] && x[2] + x[3] <= x[0] && x[2] + x[4] <= x[0])) && !/NaN|undefined|null/.test(X.levelNext(l) + X.levelTag(st, 'h', 'hunt')), 'cleaned: ' + J(st), o);
}

/* ---------- who won ---------- */
const R = (w, m, P, M = [{id: 9, ok: 1, k: 0}]) => ({w, md: {m}, P: P.map((p, i) => ({id: i + 1, ...p})), M}), W = (r, id = 1) => X.nightWin(r, id), up = {ok: 1}, dn = {ok: 0};
ok(W(R('dawn', 'night', [up, dn])) == 1 && W(R('dawn', 'night', [up, dn]), 2) == 0, 'dawn: who is alive');
ok(W(R('last', 'classic', [up, dn, dn, dn])) == 1 && W(R('last', 'classic', [up, dn, dn, dn], [{id: 9, ok: 1, k: 3}]), 9) == 1 && W(R('last', 'classic', [up, up, up, dn], [{id: 9, ok: 1, k: 1}]), 9) == 0, 'the last one standing; the monster when it got half of them');
ok(W(R('esc', 'reach', [{ok: 1, out: 90}, up])) == 1 && W(R('esc', 'reach', [{ok: 1, out: 90}, up]), 2) == 0, 'Escape: who is out, not who is only alive');
ok(W(R('set', 'obj', [up, dn, {ok: 0, how: 'left'}])) == 1 && W(R('set', 'obj', [up, dn, {ok: 0, how: 'left'}]), 2) == 1 && W(R('set', 'obj', [up, dn, {ok: 0, how: 'left'}]), 3) == 0, 'Objectives with all the pieces: everybody, also who died for it; not who left');
ok(W(R('people', 'hunt', [up, dn, {ok: 0, how: 'left'}], [{id: 9, ok: 0, k: 1}]), 2) == 1 && W(R('people', 'hunt', [up, dn, {ok: 0, how: 'left'}], [{id: 9, ok: 0, k: 3}]), 3) == 0 && W(R('people', 'hunt', [up], [{id: 9, ok: 0, k: 1}]), 9) == 0, 'the hunt: every hunter, not who left; not a dead monster');
ok(W(R('time', 'hunt', [up])) == 0 && W(R('time', 'hunt', [up]), 9) == 1 && W(R('lost', 'obj', [up])) == 0 && W(R('monster', 'classic', [dn]), 9) == 1, 'the hunt ran out, nobody got out, everybody dead: the monster');
ok(W(R('mleft', 'classic', [up], [{id: 9, ok: 0, lv: 1, k: 5}]), 9) == 0 && W(R('dawn', 'night', [up], [])) == -1 && W(R('away', 'night', [up])) == -1 && W(R('dawn', 'night', [up]), 77) == -1, 'who left as the monster lost; no monster, no game');

/* ---------- what else counts ---------- */
{
  const N = (o, id = 1, wake = 0) => X.nightRole({t: 600, w: 'dawn', ...o}, id, wake), q = (o, id, w) => { const x = N(o, id, w); return [x.a, x.l, x.e, x.c].join('') };
  const two = {P: [{id: 1, ok: 1, sh: 3}, {id: 2, ok: 0, gd: 1}, {id: 3, ok: 1, dn: 1, ai: 1}], M: [{id: 9, k: 2, n: 'Mo'}]};
  ok(q(two) == '0111' && q(two, 2) == '0011' && q(two, 3) == '0001' && q(two, 9) == '0101', 'lived, did their part; the monster: half, not all', [1, 2, 3, 9].map(i => q(two, i)));
  ok(q({P: [{id: 1, ok: 1}, {id: 2, ai: 1}], M: [{id: 9, k: 0, n: ''}]}) == '1101' && q({P: [{id: 1, ok: 1}, {id: 2, ok: 0, how: 'left', at: 20}], M: [{id: 9, n: ''}]}) == '1101' && q({P: [{id: 1, ok: 1}, {id: 2, ok: 0, how: 'left', at: 400}], M: [{id: 9, n: ''}]}) == '0101', 'alone: only AI, or who left at once');
  ok(q({...two, t: 200}, 1, 60) == '0110' && q({...two, t: 300}, 1, 60) == '0111' && q({...two, t: 60, w: 'people'}) == '0111' && q({P: two.P, M: [{id: 9, k: 3, n: ''}]}, 9) == '0111', 'a morning that came at once is no game; a quick kill is; all of them');
  ok(q({...two, M: [{id: 9, n: ''}], opt: {tough: 0}}) == '1111' && q({...two, M: [{id: 9, n: ''}], opt: {tough: 1}}) == '0111' && q({...two, opt: {tough: 0}}) == '0111', 'AI set to Weak is as easy with friends as alone; a person is not');
  ok(q({...two, M: [{id: 9, n: '', tf: 0}], opt: {tough: 1}}) == '1111' && q({...two, M: [{id: 9, n: '', tf: 0}, {id: 8, n: '', tf: 3}], opt: {tough: 0}})[0] == '0' && q({...two, M: [{id: 9, n: '', tf: 3}], opt: {tough: 0}})[0] == '0', 'Weak on the card of each monster counts the same, and one that is not weak is enough');
  ok(q({P: [{id: 1, how: 'left', sh: 9}], M: [{id: 9, n: 'Mo'}]}) == '0001', 'who left did nothing');
}

/* ---------- the server counts the same ---------- */
const D = mkdtempSync(join(tmpdir(), 'gw-lv-')), ds = [{n: 1, s: 1, v: 1, mo: 'hunt'}, {n: 1, s: 0, v: 0, mo: 'obj'}, {n: 1, s: 0, v: -1, mo: 'night'}, {n: 1, s: 1}, {n: 1, m: 1, k: 2}, {n: 1, m: 1, k: 1}, {n: 1, v: 7, mo: 'constructor'}, {n: 1, v: 1, mo: 'NO WAY'}, {n: 1, m: 1, k: 3, v: 0, mo: 'classic'}, {n: 1, s: 1, v: 1, mo: 'hunt', a: 0, l: 1, e: 1, c: 1}, {n: 1, s: 1, v: 1, mo: 'hunt', a: 1, l: 1, e: 1}, {n: 1, s: 1, v: 1, mo: 'night', a: 0, l: 1, c: 0}, {n: 1, m: 1, k: 4, v: 1, mo: 'obj', a: 0, l: 1, e: 1}];
const olds = [{n: 50, s: 30, k: 4, m: 5}, {}, {n: 5, g: 99, v: 99, md: {hunt: {n: 99, v: 99}}}, {n: 200, g: 200, v: 120, md: {hunt: {n: 90, v: 54}}, rl: {c: [5, 1, 2, 3, 5], h: {hunt: [3, 2, 1, 1, 1]}, m: {obj: [2, 9, 0, 1]}}}, {n: 9, g: 9, v: 1, md: {hunt: {n: 5, v: 5}, obj: {n: 5, v: 5}}}];
const byId = {}; olds.forEach((st, i) => ds.forEach((d, j) => { const id = 'u' + i + '_' + j; byId[id] = {id, st: {...st, rl: undefined}, rl: st.rl, toks: {}} }));
writeFileSync(join(D, 'accounts.json'), J({byId}));
let together = true;
const S = await makeSocial({with: () => together, DATA: D, send() {}, log() {}, txt: s => String(s || ''), clip: v => v, wss: {clients: new Set()}, gameOf: () => null});
const pick = o => { const q = X.levelSt(o); return {g: o.g, v: o.v, md: o.md, n: o.n, s: o.s, k: o.k, m: o.m, rl: o.rl, same: same([q.g, q.v, q.md, q.rl], [o.g, o.v, o.md, o.rl])} };
let bad = []; olds.forEach((st, i) => ds.forEach((d, j) => { const id = 'u' + i + '_' + j; S.credit(id, d); const A = S._acc().byId[id], a = pick({...A.st, rl: A.rl}), b = pick(X.levelAdd(st, {...d, v: d.v > 1 ? 1 : d.v})); if (!same(a, b) || !a.same) bad.push([st, d, a, b]) }));
ok(!bad.length, 'server and page count every kind of night alike (' + olds.length * ds.length + ')', bad.slice(0, 2));
{ const u = S._acc().byId.u1_0, d = {n: 1, s: 1, v: 1, mo: 'hunt', id: 'mabcdefgh2345'}, n = u.st.n; S.credit('u1_0', d); S.credit('u1_0', d); S.credit('u1_0', {...d, v: 0}); ok(u.st.n == n + 1 && !JSON.stringify(u.st).includes('mabc'), 'the same night told three times counts once'); }
{ let s = {}; for (let i = 0; i < 6; i++) s = X.levelAdd(s, {n: 1, s: 1}); ok(X.levelOf(s, 'h').n == 6 && X.levelOf(s, 'h').v == 6, 'nights from a page that knows no modes still count for the hunter', s) }
{ const u = S._acc().byId.u1_1, d = {n: 1, s: 1, v: 1, a: 0, l: 1, e: 1, mo: 'reach', id: 'madeupnight1'}; together = false; S.credit('u1_1', d); ok(same(u.rl.h.reach, [1, 1, 1, 0, 0]), 'a night with others that the server knows nothing of counts as one alone', u.rl.h) }
{ const M = {}; for (const k of ['night', 'reach', 'obj', 'hunt', 'classic']) M[k] = [1234, 700, 50, 600, 600]; const z = J({c: [9999, 9999, 9999, 9999, 9999], h: M, m: M}).length; ok(z < 400, 'an account grows by little: ' + z + ' letters at most, about') }
ok(!('n' in Object), 'a mode called constructor does no harm');
await S.flush(); rmSync(D, {recursive: true, force: true});
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
