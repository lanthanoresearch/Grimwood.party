// Server test: who comes first in Friends and Find players (owner message 336: sorted by last played). No browser.
// Made-up accounts in a fresh data folder, then a real server:
//   - Find players, 'last': by when each last played, newest first, over both pages of the list, nobody twice;
//   - people who hide it (from everyone, or from all but friends) come after all of those, by nothing that gives them
//     away, and their row has no status and no time; somebody who blocked you is not in the list at all;
//   - opening the game without playing does not count as playing; a night does, at once and after it;
//   - a night played offline counts from when it was played, not from when it reached the server;
//   - the friends list carries the same times, and nothing for a friend who shows them to nobody;
//   - an account from before this was kept: the last time it was here, taken once;
//   - all of it is the same after a new connection and after a restart.
// Usage: node scripts/test-last-played.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root = resolve(new URL('..', import.meta.url).pathname), WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-last-')), H = s => createHash('sha256').update(s).digest('hex');
const now = Date.now(), HR = 3600e3, A = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
const acc = (id, name, o = {}) => { A[id] = {id, fc: id.toUpperCase().slice(0, 6), name, toks: {[H('tok-' + id)]: 1}, made: now - 900 * HR, seen: now - 2 * HR, fr: {}, rin: {}, st: {n: 3, s: 1, k: 0}, ...o} };
/* thirty people who played 1, 2, 3 ... hours ago, made in another order than they played */
const W = Array.from({length: 30}, (_, i) => 'Walker ' + String(i).padStart(2, '0'));
W.forEach((n, i) => acc('wa' + 'ABCDEFGHJKMNPQRSTUVWXYZ2345678'[i] + 'XYZ', n, {lp: now - (i + 1) * HR, made: now - ((i * 7) % 30 + 40) * HR, seen: now - ((i * 11) % 30) * 60e3}));
acc('hidall', 'Hidden Hal', {lp: now - 60e3, seen: now - 60e3, pv: {on: 'no'}});
acc('hidfri', 'Friendly Fay', {lp: now - 120e3, seen: now - 120e3, pv: {on: 'fr'}});
acc('blocks', 'Blocking Bo', {lp: now - 60e3, blk: {viewer: now}});
acc('neverp', 'Never Ned', {st: {n: 0, s: 0, k: 0}, seen: now - 30e3});
acc('oldone', 'Olden Ola', {seen: now - 4.5 * HR});   // played before "last played" was kept
acc('viewer', 'Vera', {st: {n: 0}, fr: {hidall: now, waAXYZ: now, hidfri: now}});
for (const id of ['hidall', 'waAXYZ', 'hidfri']) A[id].fr.viewer = now;
acc('strang', 'Sten', {st: {n: 0}});
writeFileSync(join(DATA, 'accounts.json'), JSON.stringify({byId: A}));

let srv, log = '', fails = 0;
const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) fails++ };
async function start() {
  log = ''; srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
  srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d); for (let i = 0; i < 200 && !log.includes('server on'); i++) await sleep(50);
}
async function on(id) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = []; await new Promise(r => ws.on('open', r)); ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const send = (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o}));
  const wait = async (t, f = () => true) => { for (let k = 0; k < 300; k++) { const i = got.findIndex(m => m.t == t && f(m)); if (i >= 0) return got.splice(i, 1)[0]; await sleep(10) } return null };
  send('ping', {c: 1}); await wait('pong'); send('acct', {op: 'hello', tok: 'tok-' + id}); await wait('acct', m => m.op == 'hello');
  const ask = async (op, o = {}) => { for (let i = got.length - 1; i >= 0; i--) if (got[i].op == op) got.splice(i, 1); send('fr', {op, ...o}); return wait('fr', m => m.op == op) };
  return {ws, send, wait, ask, off: async () => { ws.close(); await sleep(120) },
    all: async (sort, q) => { const a = await ask('dir', {sort, q}), b = await ask('dir', {sort, q, off: a.L.length}); return {n: a.n, first: a.L.length, L: [...a.L, ...b.L]} }};
}
const names = L => L.map(p => p.name), eq = (a, b) => JSON.stringify(a) == JSON.stringify(b);
try {
  await start();
  const v = await on('viewer'), s = await on('strang');
  /* ---- Find players ---- */
  const want = [...W.slice(0, 4), 'Olden Ola', ...W.slice(4)];
  let d = await v.all('last'), P = n => d.L.find(p => p.name == n);
  ok(d.first == 24 && d.L.length == d.n && new Set(names(d.L)).size == d.n, 'two pages, everybody once (' + d.n + ')');
  /* (Fay shows it to her friends, and Vera is one: 2 minutes ago, so first) */
  ok(eq(names(d.L).slice(0, 32), ['Friendly Fay', ...want]), 'last played first over both pages: ' + names(d.L).slice(0, 8).join(', ') + ' ...');
  ok(d.L.slice(0, 32).every((p, i, L) => p.pr && p.pr.lp > 0 && (!i || L[i - 1].pr.lp >= p.pr.lp)), 'each row says when, and the times only go down');
  ok(names(d.L).slice(32).sort().join() == 'Hidden Hal,Never Ned,Sten', 'then who hides it, and who has no time: ' + names(d.L).slice(32).join(', '));
  ok(P('Never Ned').pr.lp === 0 && !names(d.L).includes('Blocking Bo'), 'somebody who never played says so; somebody who blocked you is not in the list');
  const hal = JSON.stringify(P('Hidden Hal'));
  ok(!/"lp"|"seen"/.test(hal) && P('Hidden Hal').pr.st == 'off', 'a friend who shows it to nobody: offline, no time: ' + JSON.stringify(P('Hidden Hal').pr));
  d = await s.all('last');
  ok(!P('Friendly Fay').pr && !P('Hidden Hal').pr && names(d.L).indexOf('Friendly Fay') > 30 && names(d.L).indexOf('Hidden Hal') > 30, 'to a stranger both are after everybody who shows it, with nothing about when');
  ok(names(d.L).includes('Blocking Bo') && names(d.L)[0] == 'Blocking Bo', '(the one who blocked Vera is there for others, first)');
  ok(d.L.every(p => !p.pr || !('seen' in p.pr) && !('code' in p.pr)), 'nobody\'s "last here" or game reaches a stranger');
  d = await s.all('last', 'walker'); ok(eq(names(d.L), W), 'a search is in the same order');
  /* ---- opening the game is not playing ---- */
  const w9 = await on('waKXYZ'); await w9.off();
  const o1 = await on('oldone'); await o1.off();
  d = await s.all('last'); ok(eq(names(d.L).slice(1, 32), want), 'two of them opened the game and left: the order is as it was');
  /* ---- a night is ---- */
  const w20 = await on('wa' + 'ABCDEFGHJKMNPQRSTUVWXYZ2345678'[20] + 'XYZ'); w20.send('fr', {op: 'here', st: 'solo', vis: 1}); await sleep(120);
  d = await s.all('last'); ok(names(d.L)[0] == 'Walker 20' && d.L[0].pr.st == 'play', 'in a night now: first, and playing');
  await w20.off(); d = await s.all('last'); ok(names(d.L)[0] == 'Walker 20' && d.L[0].pr.st == 'off' && Date.now() - d.L[0].pr.lp < 5000, 'and just after it: first, played just now');
  /* a night from two and a half hours ago that waited on the device */
  const w25 = await on('wa' + 'ABCDEFGHJKMNPQRSTUVWXYZ2345678'[25] + 'XYZ'); w25.send('acct', {op: 'stat', tok: 'tok-wa' + 'ABCDEFGHJKMNPQRSTUVWXYZ2345678'[25] + 'XYZ', d: {n: 1, t: 600}, ago: 2.5 * HR}); await w25.wait('acct', m => m.op == 'stat'); await w25.off();
  d = await s.all('last'); const i25 = names(d.L).indexOf('Walker 25');
  ok(names(d.L)[i25 - 1] == 'Walker 01' && names(d.L)[i25 + 1] == 'Walker 02', 'a night played offline counts from when it was played: between two and three hours ago (' + names(d.L).slice(0, 7) + ')');
  /* ---- Friends ---- */
  let l = await v.ask('list'), F = n => l.fr.find(f => f.name == n);
  ok(F('Walker 00').lp == A.waAXYZ.lp && F('Friendly Fay').lp == A.hidfri.lp, 'friends: when each last played');
  ok(F('Hidden Hal').st == 'off' && !('lp' in F('Hidden Hal')) && !('seen' in F('Hidden Hal')), 'a friend who hides it: nothing');
  /* she hides it while Vera looks: the live news takes the time away too */
  const fay = await on('hidfri'); await v.wait('fr', m => m.op == 'up' && m.f.id == 'hidfri'); fay.send('fr', {op: 'pv', pv: {on: 'no'}}); const up = await v.wait('fr', m => m.op == 'up' && m.f.id == 'hidfri' && m.f.st == 'off');
  ok(up && !('lp' in up.f) && !('seen' in up.f), 'and the moment a friend turns it off, the news of them has no time either');
  /* ---- a new connection, a restart ---- */
  const before = names((await s.all('last')).L); await s.off(); const s2 = await on('strang');
  ok(eq(names((await s2.all('last')).L), before), 'after a new connection: the same order');
  for (const c of [v, fay, s2]) await c.off(); srv.kill('SIGTERM'); await new Promise(r => srv.on('exit', r)); await start();
  const s3 = await on('strang'), after = names((await s3.all('last')).L);
  ok(eq(after.slice(0, 32), before.slice(0, 32)), 'after a restart of the server: the same order' + (eq(after.slice(0, 32), before.slice(0, 32)) ? '' : ' ' + after.join() + ' / ' + before.join())); await s3.off();
  ok(!/social error|TypeError|ReferenceError/.test(log), 'the server logged no errors');
} catch (e) { console.error(e); fails++ }
srv.kill(); console.log(fails ? fails + ' failed' : 'last played ok'); process.exit(fails ? 1 : 0);
