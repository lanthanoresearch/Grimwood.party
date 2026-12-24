// Young players, the server's half (owner msgs 182-183), no browser: starts server/server.js with a fresh data folder
// and tries to get round the lock the way a child (or a friend with a changed page) would.
//   - under 18 is for good: 'adult' again, no code, a made-up code, the stored hash, a second device, a replay;
//   - a parent's code opens it, on every device of the account; wrong tries are slowed, also after a restart;
//   - a code cannot be set by a child afterwards; an old page cannot lock an account a parent opened;
//   - no message goes to or from anyone under 18, nor waits for them; the sender hears only that it is closed;
//   - nothing another player gets says how old anybody is;
//   - resetting removes the account for good, and the next one starts with no answer.
// Usage: node scripts/test-young.mjs        Needs: cd server && npm install      (the page: test-young-page.mjs)
import {spawn} from 'node:child_process';
import {mkdtempSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root = resolve(new URL('..', import.meta.url).pathname);
let req; try { req = createRequire(join(root, 'server/package.json')); req.resolve('ws') } catch (e) { req = createRequire('/home/user/Grimwood.party/server/package.json') }
const WebSocket = req('ws');
const port = 30000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-young-'));
const H = s => createHash('sha256').update(String(s)).digest('hex');
/* what the page makes of a code: any 64 hex digits do here */
const keyOf = c => H('stretched ' + c), verOf = c => H(keyOf(c));
let srv = null, slog = '';
async function start() {
  slog = ''; srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
  srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
  for (let i = 0; i < 100 && !slog.includes('server on'); i++) await sleep(100);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const all = [];
async function device(id, name, tok) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  const c = {id, ws, got, log: [],
    send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})),
    async wait(t, test = () => true, ms = 6000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(15) } return null },
    has: (t, test = () => true) => got.some(m => m.t == t && test(m))};
  ws.on('message', d => { try { const m = JSON.parse(d); got.push(m); c.log.push(m) } catch (e) {} });
  c.send('ping', {c: 1}); await c.wait('pong');
  c.send('acct', {op: 'hello', tok, name});
  const m = await c.wait('acct', m => m.op == 'hello');
  c.me = m && m.me; c.tok = m && (m.tok || tok); c.fresh = m && m.fresh;
  c.acct = async (op, o = {}) => { c.send('acct', {op, tok: c.tok, ...o}); return c.wait('acct', m => m.op == op) };
  all.push(c); return c;
}
const befriend = async (a, b) => { a.send('fr', {op: 'add', fc: b.me.fc}); await a.wait('fr', m => m.op == 'add'); const q = await b.wait('fr', m => m.op == 'req'); b.send('fr', {op: 'ok', id: q.r.id}); await b.wait('fr', m => m.op == 'ok'); await a.wait('fr', m => m.op == 'yes') };
const disk = () => JSON.parse(readFileSync(join(DATA, 'accounts.json'), 'utf8')).byId;
const box = {v: 1, s: 'devx01', iv: 'aaaaaaaaaaaaaaaa', c: 'sealed', w: {}};
try {
  await start();
  /* ---- a child who answered under 18, with no parent's code ---- */
  const K = await device('kid', 'Kit');
  ok(K.me && K.me.age === null, 'a new account has no answer');
  let r = await K.acct('age', {v: 'm'});
  ok(r.ok && r.age.v == 'm' && !r.age.pin && !r.age.at, 'under 18, with nothing else asked');
  for (const [o, what] of [[{v: 'a'}, 'saying 18 or older afterwards'], [{v: 'a', key: keyOf('1234')}, 'a made-up code'], [{v: 'a', ver: verOf('1234')}, 'a hash'], [{v: 'a', pin: verOf('1234'), at: '2001-01-01'}, 'an old birthday']]) {
    r = await K.acct('age', o); ok(r.ok && r.kept && r.age.v == 'm', 'nothing opens it: ' + what);
  }
  await K.acct('age', {v: 'm', ver: verOf('mine')}); r = await K.acct('age', {v: 'a', key: keyOf('mine')});
  ok(r.kept && r.age.v == 'm' && !r.age.pin, 'nor a code the child sets afterwards');
  await K.acct('age', {v: 'm', at: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10)});
  r = await K.acct('me'); ok(r.me.age.v == 'm' && !r.me.age.at, 'nor an old page\'s "turns 18 next week"');
  K.send('acct', {op: 'save', tok: K.tok, name: 'Kit', set: {age: 'a', vc: {chat: 1}}, age: {v: 'a'}, at: Date.now()});
  const K2 = await device('kid2', 'Kit', K.tok);
  ok(K2.me.id == K.me.id && K2.me.age.v == 'm', 'a second device signed in to the account is under 18 too');
  r = await K2.acct('age', {v: 'a'}); ok(r.kept && r.age.v == 'm', 'and cannot answer again there');
  const lk = await K.acct('link'), K3 = await device('kid3', 'New');
  await K3.acct('age', {v: 'a'}); K3.send('acct', {op: 'signin', sc: lk.sc}); r = await K3.wait('acct', m => m.op == 'signin');
  ok(r.ok && r.me.age.v == 'm', 'nor does signing in from a device that said 18 or older change it'); K3.tok = r.tok;
  r = await K3.acct('age', {v: 'a'}); ok(r.kept && r.age.v == 'm', 'not even when that device says it again');

  /* ---- a parent's code ---- */
  const P = await device('par', 'Pim');
  r = await P.acct('age', {v: 'm', ver: verOf('4711')}); ok(r.ok && r.age.v == 'm' && r.age.pin === 1, 'a parent sets it up with a code');
  const Pb = await device('par2', 'Pim', P.tok);
  await sleep(800);
  const raw = JSON.stringify(disk()[P.me.id]);
  ok(!/(^|[^0-9a-z])4711([^0-9a-z]|$)/i.test(raw)/* (as a value of its own: a hash or a time can hold these digits by chance) */ && !raw.includes(keyOf('4711')) && !raw.includes(verOf('4711')), 'the code is on the server\'s disk only as a salted hash');
  r = await P.acct('age', {v: 'a', key: verOf('4711')}); ok(r.wrong && !r.ok, 'the hash that lies on the child\'s device does not open it');
  r = await P.acct('age', {v: 'a', key: {length: 64}}); ok(r.wrong, 'nor something that is not text');
  ok(!Pb.has('acct', m => m.op == 'age'), 'a wrong try is not told to the other devices');
  for (let i = 0; i < 3; i++) r = await P.acct('age', {v: 'a', key: keyOf('000' + i)});
  ok(r.wrong, 'the fifth wrong try is still answered');
  r = await P.acct('age', {v: 'a', key: keyOf('0009')}); ok(r.wait && !r.wrong, 'then it is slow: ' + r.err);
  r = await Pb.acct('age', {v: 'a', key: keyOf('0010')}); ok(r.wait, 'from another device too');
  r = await P.acct('age', {v: 'a', key: keyOf('4711')}); ok(r.wait && !r.ok, 'and the right code does not show either while it waits');
  /* a restart does not start the tries again */
  await sleep(800); for (const c of all) c.ws.close(); srv.kill(); await sleep(400); await start();
  const P2 = await device('par', 'Pim', P.tok);
  r = await P2.acct('age', {v: 'a', key: keyOf('4711')}); ok(r.wait, 'a restart of the server does not start the tries again');
  /* ten minutes later: the tries grow old (their times are moved back on disk) */
  const shift = async ms => { await sleep(800); for (const c of all) c.ws.close(); srv.kill('SIGKILL'); await sleep(400); const f = join(DATA, 'accounts.json'), j = JSON.parse(readFileSync(f, 'utf8')); j.byId[P.me.id].age.tries = j.byId[P.me.id].age.tries.map(t => t - ms); (await import('node:fs')).writeFileSync(f, JSON.stringify(j)); await start() };
  await shift(11 * 60e3);
  const P3 = await device('par', 'Pim', P.tok), P3b = await device('par2', 'Pim', P.tok);
  r = await P3.acct('age', {v: 'a', key: keyOf('4711')});
  ok(r.ok && r.age.v == 'a' && r.age.n === 1 && !r.kept, 'after ten minutes the right code opens it');
  r = await P3b.wait('acct', m => m.op == 'age'); ok(r && r.age.v == 'a' && r.age.n === 1, 'and the account\'s other devices follow at once');
  r = await P3b.acct('age', {v: 'm', at: new Date(Date.now() + 900 * 864e5).toISOString().slice(0, 10)});
  ok(r.kept && r.age.v == 'a', 'an old page that still thinks "under 18" does not lock it again');
  r = await P3.acct('age', {v: 'm', ver: verOf('22')}); ok(r.ok && r.age.v == 'm' && r.age.pin && r.age.n === 1, 'the parent can lock it again with a new code');
  r = await P3.acct('age', {v: 'a', key: keyOf('4711')}); ok(r.wrong, 'and the old code no longer opens it (nothing to replay)');

  /* ---- messages ---- */
  const A = await device('ada', 'Ada'), C = await device('cy', 'Cy'), U = await device('uma', 'Uma');
  await A.acct('age', {v: 'a'}); await C.acct('age', {v: 'a'});
  await befriend(A, C); await befriend(A, U);
  const key = c => c.send('dm', {op: 'key', dev: 'dev' + c.id.padEnd(6, 'x'), pub: 'B'.repeat(87)}); for (const c of [A, C, U]) key(c);
  const say = async (a, b, n) => { a.send('dm', {op: 'send', id: b.me.id, n, box}); return a.wait('dm', m => m.op == 'send' && m.n == n) };
  r = await say(A, C, 'm1'); ok(r.ok && await C.wait('dm', m => m.op == 'msg'), 'two adults message each other');
  r = await say(A, U, 'm2'); await sleep(150); ok(r.ok && !r.live && !U.has('dm', m => m.op == 'msg'), 'who has not answered yet gets nothing: it waits');
  U.send('dm', {op: 'pull'}); r = await U.wait('dm', m => m.op == 'pull'); ok(r.n === 0 && !U.has('dm', m => m.op == 'msg'), 'not even when their page asks for it');
  await U.acct('age', {v: 'm'}); U.send('dm', {op: 'pull'}); await sleep(200);
  ok(!U.has('dm', m => m.op == 'msg'), 'under 18: what waited is never handed over');
  r = await say(A, U, 'm3'); ok(r.err == 'closed' && Object.keys(r).sort().join() == 'err,from,n,op,t,to', 'the sender hears only "closed"');
  A.send('dm', {op: 'keys', id: U.me.id}); r = await A.wait('dm', m => m.op == 'keys' && m.id == U.me.id); ok(r.shut === 1 && !r.keys.length, 'and already when asking where to send it');
  r = await say(U, A, 'm4'); await sleep(100); ok(r.err == 'minor' && !A.has('dm', m => m.op == 'msg'), 'and they cannot write themselves');
  A.send('dm', {op: 'typing', id: U.me.id}); U.send('dm', {op: 'typing', id: A.me.id}); await sleep(150);
  ok(!A.has('dm', m => m.op == 'typing') && !U.has('dm', m => m.op == 'typing'), 'no "typing" either way');
  /* a message waiting for someone away, who comes back under 18 */
  const ctok = C.tok, cid = C.me.id; await C.acct('age', {v: 'm'}); C.ws.close(); await sleep(150);
  r = await say(A, {me: {id: cid}}, 'm5'); ok(r.err == 'closed', 'nothing is kept for someone under 18 who is away');

  /* ---- what other players get to know ---- */
  A.send('fr', {op: 'list'}); A.send('fr', {op: 'prof', id: U.me.id}); A.send('fr', {op: 'dir', q: 'uma'}); await sleep(300);
  A.send('host', {key: 'hostkey-123456'}); const code = (await A.wait('code')).code; U.send('join', {code, name: 'Uma'}); await sleep(100);
  A.send('chat', {code, x: 'hello there', n: 'g1'}); r = await A.wait('chat', m => m.from == 'server');
  ok(r.ok && r.got === 0 && !U.has('chat', m => m.from == 'ada'), 'game chat never reaches them');
  A.send('rtc', {code, to: 'uma', d: {}}); r = await A.wait('rtc', m => m.from == 'server'); ok(r.err == 'peer', 'nor a voice offer');
  await sleep(200);
  const about = A.log.filter(m => !(m.t == 'acct')).map(m => JSON.stringify(m)).filter(s => /"age"|minor|"pin"|"v":"m"/.test(s));
  ok(A.log.some(m => m.op == 'prof') && A.log.some(m => m.op == 'dir') && !about.length, 'nothing another player gets says how old anybody is' + (about[0] ? ': ' + about[0].slice(0, 200) : ''));

  /* ---- reset: the only other way out ---- */
  r = await U.acct('forget'); ok(r.ok, 'an account can be reset');
  const U2 = await device('uma', 'Uma', U.tok); ok(U2.fresh && U2.me.id != U.me.id && U2.me.age === null && !U2.me.friends, 'its token is dead: a new account, no friends, no answer yet');
  await sleep(700); ok(!disk()[U.me.id] && !JSON.stringify(disk()).includes(U.me.id), 'and nothing of the old one is left on the server');
} catch (e) { console.error(e); fails++ }
srv.kill();
if (/error/i.test(slog.replace(/chat: |push notifications are off.*/g, ''))) console.log(slog);
console.log(fails ? `${fails} FAILED` : 'young players: server tests passed');
process.exit(fails ? 1 : 0);
