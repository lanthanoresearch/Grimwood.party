// The rule that keeps a weak line from falling behind (server/line.js, and the page's own Net.late in 70-net.js) against all kinds of lines,
// with a clock of its own: an ordinary phone line, also with lost packets or one that gets longer, keeps its 20 snapshots a second
// all night; a line that carries less than the game needs is never far behind. And what waits is the same in the end: every press, every
// change, in order; who takes over as host has the newest; nonsense from a changed page stops nothing. Node only, no network.
// Usage: node scripts/test-line.mjs
import {readFileSync} from 'node:fs';
import {makeLine, snapJoin} from '../server/line.js';
let bad = 0; const ok = (c, s, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + s + (x === '' ? '' : '  ' + JSON.stringify(x))) };
let T = 0, Q = []; const at = (t, f) => { let i = Q.length; while (i && Q[i - 1].t > t) i--; Q.splice(i, 0, {t, f}) }, run = to => { while (Q.length && Q[0].t <= to) { const q = Q.shift(); T = q.t; q.f() } T = to };
let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
/* one direction of a line: in order, with delay, jitter, room, and a lost packet sent again (which holds up what comes after it) */
function way(P) { let free = 0, last = 0; return (n, f) => { const p = P(); free = Math.max(free, T) + n * 8 / p.kbps; let t = free + p.ms + (R() * 2 - 1) * p.jit; if (R() < p.loss) t += 200 + 2 * p.ms; last = Math.max(last, t); at(last, f) } }
const LINES = {
  wifi: {ms: 8, jit: 6, loss: 0, kbps: 15000}, phone4g: {ms: 45, jit: 35, loss: .01, kbps: 4000}, phone150: {ms: 75, jit: 25, loss: .005, kbps: 1500}, phone3g: {ms: 110, jit: 70, loss: .02, kbps: 1600},
  longer: () => T < 60e3 ? {ms: 25, jit: 10, loss: 0, kbps: 8000} : {ms: 150, jit: 30, loss: 0, kbps: 4000}, much: () => T < 60e3 ? {ms: 25, jit: 10, loss: 0, kbps: 8000} : {ms: 260, jit: 40, loss: 0, kbps: 4000},
  weak: {ms: 40, jit: 15, loss: 0, kbps: 60}, dips: () => T % 60e3 < 15e3 && T > 60e3 ? {ms: 40, jit: 15, loss: 0, kbps: 40} : {ms: 40, jit: 15, loss: 0, kbps: 4000}};
/* the server's side: 5 minutes of snapshots to one player */
function server(name) {
  T = 0; Q = []; sd = 7; const P = typeof LINES[name] == 'function' ? LINES[name] : () => LINES[name], down = way(P), up = way(P), age = [], min = []; let got = 0, holes = 0, seq = 0, pong = null;
  const c = {readyState: 1, bufferedAmount: 0, on: (e, f) => { pong = f }, ping: d => down(16, () => up(20, () => pong(d)))};
  const L = makeLine({now: () => T, send: (w, o) => { const m = typeof o == 'string' ? JSON.parse(o) : o, n = JSON.stringify(m).length; down(n, () => { got++; (min[Math.floor(T / 60e3)] ||= []).push(1); age.push([T, T - m.at0]); if ((m.f ?? m.n) > seq + 1) holes++; seq = m.n }) }});
  L.ask(c, undefined, 1);
  for (let i = 0; i < 6000; i++) at(5000 + i * 50, () => { const k = i % 40 == 0, m = {t: 's', code: 'a', n: i + 1, gt: T / 1000, at0: T, E: Array.from({length: k ? 12 : 6}, (_, q) => ({i: q, p: [1.25, 2.5, 3.75], v: [1, 0, 1], st: 1, ...(k ? {g: 'x'.repeat(330)} : {})})), D: [], V: []}; if (k) m.k = 1; L.snapTo(c, m, JSON.stringify(m)) });
  /* (the moment a merged one stands for is its newest) */
  run(330e3); const late = age.map(a => a[1]).sort((a, b) => a - b); return {persec: +(got / 300).toFixed(1), slowest: Math.min(...min.slice(0, 5).map(x => (x || []).length / 60)), p50: Math.round(late[late.length >> 1]), max: Math.round(late[late.length - 1]), holes, last: seq};
}
/* the page's side, a host's own line: the real flow, flGot and late of 70-net.js */
const src = readFileSync(new URL('../src/js/70-net.js', import.meta.url), 'utf8'), i0 = src.indexOf(' flW:[]'), i1 = src.indexOf(' init(){const ws');
function page(name) {
  T = 0; Q = []; sd = 7; const P = typeof LINES[name] == 'function' ? LINES[name] : () => LINES[name], up = way(P), down = way(P), age = []; let got = 0;
  const N = new Function('performance', 'floor', 'min', 'max', 'return {kind:"online",sock:{bufferedAmount:0},flF:0,flA:-1e9,' + src.slice(i0, i1) + '}')({now: () => T}, Math.floor, Math.min, Math.max); N.send = (t, d) => up(90, () => down(70, () => N.flGot(d.c)));
  let acc = 0; for (let t = 0; t < 300e3; t += 1000 / 60) at(t, () => { acc += 1000 / 60; if (acc < 50) return; if (N.late(250)) { acc = 50; return } acc = Math.min(acc - 50, 50); const t0 = T; up(900, () => { got++; age.push(T - t0) }); N.flow() });
  run(330e3); age.sort((a, b) => a - b); return {persec: +(got / 300).toFixed(1), p50: Math.round(age[age.length >> 1]), max: Math.round(age[age.length - 1])};
}
/* (on 3G packets get lost all the time, and with each the line really stands still for a moment; much: twenty times as long a way as before) */
const LOW = {wifi: 19.5, phone4g: 19, phone150: 19, phone3g: 14, longer: 18.5, much: 10};
for (const n of ['wifi', 'phone4g', 'phone150', 'phone3g', 'longer', 'much']) { const s = server(n), p = page(n); ok(s.persec > LOW[n] && s.slowest > LOW[n] - 2 && !s.holes && s.last == 6000, n + ': as many as there are, every minute', s); ok(p.persec > LOW[n], n + ': and as a host', p) }
for (const n of ['weak', 'dips']) { const s = server(n), p = page(n); ok(s.max < 2600 && s.p50 < 900 && !s.holes && s.last == 6000, n + ': never far behind, nothing missing', s); ok(p.max < 1700 && p.persec > 2, n + ': and as a host', p) }

/* ---------- what waits, in order ---------- */
function rig() { const out = []; let pong = null; const c = {readyState: 1, bufferedAmount: 0, on: (e, f) => { pong = f }, ping() {}}, L = makeLine({now: () => T, send: (w, o) => out.push(typeof o == 'string' ? JSON.parse(o) : o)}); T = 0; L.ask(c, 0, 1); T = 50; pong('f1'); return {c, L, out, late() { T += 1000; L.ask(c, T, 1); T += 1000 }, pong: () => pong('f' + c.flow.n)} }
{ const q = rig(), X = {id: 'x'}, go = (I, o = {}) => { const m = {t: 'in', eid: 3, q: ++go.q, c: go.q, I: {mx: 0, mz: 0, yaw: go.q, ...I}, ...o}; q.L.inTo(q.c, X, m, JSON.stringify(m)) }; go.q = 0;
  go({}); ok(q.out.length == 1, 'a line that is not behind: the input as it came'); q.late();
  for (const I of [{jumpHeld: 1}, {jumpHeld: 1}, {jumpHeld: 1}, {jumpHeld: 0, lc: .3}, {atk: 1, at: [1, 2, 3]}, {at: [9, 9, 9]}, {at: [8, 8, 8]}, {us: 1, use: 1}, {use: 0}, {us: 1, use: 1}, {use: 0}, {mx: 1}, {mx: 1}, {mx: 1}, {mx: 1}]) go(I); ok(q.out.length == 1, 'behind: it waits'); go({hf: 1}); go({}, {pz: 1}); q.pong();
  const I = q.out.slice(1).map(m => m.I); ok(I.filter(x => x.jumpHeld).length >= 1 && I.findIndex(x => x.jumpHeld) < I.findIndex(x => x.lc), 'a short leap stays a leap'); ok(I.find(x => x.atk).at[0] == 1, 'a shot goes where they aimed');
  ok(I.filter(x => x.us).length == 2 && I.some((x, i) => i > I.findIndex(y => y.us) && x.use === 0 && i < I.map(y => !!y.us).lastIndexOf(true)), 'two taps are two, with the letting go between'); ok(I.filter(x => x.mx == 1).length == 2 && I.filter(x => x.mx == 1)[0].yaw == 13 && I.filter(x => x.mx == 1)[1].yaw == 16, 'of a long walk the start and the end');
  ok(!q.out[q.out.length - 1].I.hf && q.out[q.out.length - 1].pz == 1, 'the menu opens: nothing stays pressed'); ok(q.out.every((m, i) => !i || m.q > q.out[i - 1].q), 'all in order');
  q.late(); for (let i = 0; i < 500; i++) go({run: i % 2}); ok(q.c.flow.ins.get('x').length <= 24, 'never more than a handful waits') }
{ const q = rig(), s = (n, o) => { const m = {t: 's', code: 'a', n, gt: n, E: [], D: [], V: [], ...o}; q.L.snapTo(q.c, m, JSON.stringify(m)) }; s(1); q.late(); s(2, {D: [[5, {k: 'axe'}]], E: [{i: 1, l: 90}]}); s(3, {D: [[5, null]], E: [{i: 1, l: 0}], V: [{type: 'dead'}]}); ok(q.out.length == 1, 'snapshots wait'); q.L.before(q.c, null);
  const m = q.out[1]; ok(q.out.length == 2 && m.f == 2 && m.n == 3 && m.D.length == 1 && m.D[0][1] === null && m.E[0].l == 0 && m.V.length == 1, 'before anything else from the host goes, they go, as one', m);
  q.late(); s(4, {gt: {valueOf: 1, toString: 1}}); s(5, {gt: {valueOf: 1, toString: 1}, E: [null, 5, [1]], D: 'x', V: 7}); s(6, {k: 1, E: [null]}); q.pong(); ok(q.out.length == 3 && q.out[2].n == 6, 'nonsense stops nothing'); q.late(); s(7); q.L.drop(q.c); q.pong(); ok(q.out.length == 3, 'who left gets nothing more') }
console.log(bad ? `${bad} FAILED` : 'ALL GOOD'); process.exit(bad ? 1 : 0);
