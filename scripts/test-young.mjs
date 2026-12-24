// Young players, the server's half (owner msgs 182-183), no browser: starts server/server.js with a fresh data folder
// and tries to get round the lock the way a child (or a friend with a changed page) would.
//   - under 18 is for good: 'adult' again, no code, a made-up code, the stored hash, a second device, a replay;
//   - a parent's code opens it, on every device of the account; wrong tries are slowed, also after a restart;
//   - a code cannot be set by a child afterwards; an old page cannot lock an account a parent opened;
//   - no message goes to or from anyone under 18, nor waits for them; the sender hears only that it is closed;
//   - nothing another player gets says how old anybody is;
//   - resetting removes the account for good, and the next one starts with no answer;
//   - the page's own code (80b-age, 96a-age) against the server, both as they are now and as they were before the codes:
//     no endless talk, no code that is not one, whichever of the two is the newer.
// Usage: node scripts/test-young.mjs        Needs: cd server && npm install      (the page: test-young-page.mjs)
import {spawn, execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, symlinkSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {createHash, webcrypto} from 'node:crypto';
const root = resolve(new URL('..', import.meta.url).pathname);
let req; try { req = createRequire(join(root, 'server/package.json')); req.resolve('ws') } catch (e) { req = createRequire('/home/user/Grimwood.party/server/package.json') }
const WebSocket = req('ws');
const port = 30000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-young-'));
const H = s => createHash('sha256').update(String(s)).digest('hex');
/* what the page makes of a code: any 64 hex digits do here */
const keyOf = c => H('stretched ' + c), verOf = c => H(keyOf(c));
let srv = null, slog = '';
async function start(from = root) {
  slog = ''; srv = spawn(process.execPath, [join(from, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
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
  ok(r.err && !r.age && (await P3b.acct('me')).me.age.v == 'a', 'an old page that still thinks "under 18" does not lock it again, and hears nothing it would answer');
  r = await P3.acct('age', {v: 'm', ver: verOf('22')}); ok(r.ok && r.age.v == 'm' && r.age.pin && r.age.n === 1, 'the parent can lock it again with a new code');
  r = await P3.acct('age', {v: 'a', key: keyOf('4711')}); ok(r.wrong, 'and the old code no longer opens it (nothing to replay)');

  /* ---- messages ---- */
  const A = await device('ada', 'Ada'), C = await device('cy', 'Cy'), U = await device('uma', 'Uma');
  await A.acct('age', {v: 'a'}); await C.acct('age', {v: 'a'});
  await befriend(A, C); await befriend(A, U);
  const key = c => c.send('dm', {op: 'key', dev: 'dev' + c.id.padEnd(6, 'x'), pub: 'B'.repeat(87)}); for (const c of [A, C, U]) { key(c); await c.wait('dm', m => m.op == 'key') }
  const say = async (a, b, n) => { a.send('dm', {op: 'send', id: b.me.id, n, box}); return a.wait('dm', m => m.op == 'send' && m.n == n) };
  r = await say(A, C, 'm1'); ok(r.ok && await C.wait('dm', m => m.op == 'msg'), 'two adults message each other');
  r = await say(A, U, 'm2'); await sleep(150); ok(r.ok && !r.live && !U.has('dm', m => m.op == 'msg'), 'who has not answered yet gets nothing: it waits');
  U.send('dm', {op: 'pull'}); r = await U.wait('dm', m => m.op == 'pull'); ok(r.n === 0 && !U.has('dm', m => m.op == 'msg'), 'not even when their page asks for it');
  await U.acct('age', {v: 'm'}); U.send('dm', {op: 'pull'}); await sleep(200);
  ok(!U.has('dm', m => m.op == 'msg'), 'under 18: what waited is never handed over');
  r = await say(A, U, 'm3'); ok(r.err == 'closed' && Object.keys(r).sort().join() == 'err,from,n,op,t,to', 'the sender hears only "closed"');
  A.send('dm', {op: 'keys', id: U.me.id}); r = await A.wait('dm', m => m.op == 'keys' && m.id == U.me.id); ok(r.shut === 1 && JSON.stringify(r.keys) == JSON.stringify(r.mine), 'and already when asking where to send it (nobody\'s keys but the asker\'s own)');
  const kidKeys = r;
  r = await say(U, A, 'm4'); await sleep(100); ok(r.err == 'minor' && !A.has('dm', m => m.op == 'msg'), 'and they cannot write themselves');
  A.send('dm', {op: 'typing', id: U.me.id}); U.send('dm', {op: 'typing', id: A.me.id}); await sleep(150);
  ok(!A.has('dm', m => m.op == 'typing') && !U.has('dm', m => m.op == 'typing'), 'no "typing" either way');
  /* a message waiting for someone away, who comes back under 18 */
  const ctok = C.tok, cid = C.me.id; await C.acct('age', {v: 'm'}); C.ws.close(); await sleep(150);
  r = await say(A, {me: {id: cid}}, 'm5'); ok(r.err == 'closed', 'nothing is kept for someone under 18 who is away');

  /* the same answers from an adult who switched messages off: 'closed' says nothing about age */
  const O = await device('ola', 'Ola'); await O.acct('age', {v: 'a'}); await befriend(A, O); key(O);
  const dmSet = async (c, vc) => { c.send('acct', {op: 'save', tok: c.tok, name: c.me.name, set: {vc}, at: Date.now()}); await c.acct('me') };
  const bare = m => JSON.stringify({...m, id: 0, n: 0}), askKeys = async id => { A.send('dm', {op: 'keys', id}); return A.wait('dm', m => m.op == 'keys' && m.id == id) };
  const kidSend = await say(A, U, 'm6');
  await dmSet(O, {chat: 1}); r = await say(A, O, 'm7'); ok(r.ok && r.live, 'an adult who never touched the switch gets messages'); await O.wait('dm', m => m.op == 'msg');
  await dmSet(O, {dm: 0}); r = await say(A, O, 'm8'); await sleep(100);
  ok(bare(r) == bare(kidSend) && !O.has('dm', m => m.op == 'msg'), 'an adult with messages off: the sender gets the very same answer as for someone under 18');
  ok(bare(await askKeys(O.me.id)) == bare(kidKeys), 'and the very same when asking where to send it');
  A.send('dm', {op: 'typing', id: O.me.id}); await sleep(120); ok(!O.has('dm', m => m.op == 'typing'), 'and no "typing" reaches them either');
  await dmSet(O, {dm: 1}); r = await say(A, O, 'm9'); ok(r.ok && r.live && await O.wait('dm', m => m.op == 'msg'), 'switched on again, messages come');

  /* a grown-up's account on a child's locked device (it never gives a key): messages wait for a device that takes them */
  const T = await device('tab', 'Ola', O.tok); O.ws.close(); await sleep(150);
  r = await say(A, O, 'w1'); await sleep(100); ok(r.ok && !r.live && !T.has('dm', m => m.op == 'msg'), 'only a locked device is online: the message waits, and the sender is told so');
  const O2 = await device('ola2', 'Ola', O.tok); O2.send('dm', {op: 'key', dev: 'devola2', pub: 'B'.repeat(87)}); O2.send('dm', {op: 'pull'});
  ok(await O2.wait('dm', m => m.op == 'msg' && m.n == 'w1'), 'and comes to their own phone later');
  r = await say(A, O, 'w2'); ok(r.live && await O2.wait('dm', m => m.op == 'msg' && m.n == 'w2') && !T.has('dm', m => m.op == 'msg'), 'with both online it goes to the phone only');
  /* a connection that gave a key and then changes to another account */
  const V = await device('viv', 'Viv'); await V.acct('age', {v: 'a'}); key(V); const ol = await O2.acct('link'); O2.ws.close(); await sleep(100);
  V.send('acct', {op: 'signin', sc: ol.sc}); await V.wait('acct', m => m.op == 'signin'); r = await say(A, O, 'w3'); await sleep(100);
  ok(r.ok && !r.live && !V.has('dm', m => m.op == 'msg'), 'the key given for another account does not count for this one');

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

  /* ---- the page's own code against the server ---- */
  const NOW = ['80b-age.js', '96a-age.js'].map(n => readFileSync(join(root, 'src/js', n), 'utf8')).join('\n');
  /* the page: its real code for the age, with a real connection and a page around it that does nothing */
  async function page(name, src, {tok, kept} = {}) {
    const c = await device(name, name, tok), kv = {...kept}, any = new Proxy(function () {}, {get: (t, k) => k == Symbol.toPrimitive ? () => '' : any, set: () => true, apply: () => any, construct: () => any});
    const Net = {kind: 'online', on: {}, n: 0, send: (t, o) => { Net.n++; if (Net.n < 200 && Net.kind == 'online') c.send(t, o) }}, ME = {id: '', tok: ''}, ACCT = {ready: false}, toasts = [];
    const env = {Net, ME, ACCT, S: {}, DEV: 'kb', store: {get: (k, d) => k in kv ? JSON.parse(kv[k]) : d, set: (k, v) => { kv[k] = JSON.stringify(v) }, del: k => { delete kv[k] }},
      $: () => any, el: () => any, svg: any, show: any, dlgOpen: any, btnCtl: any, setHead: any, setRow: any, drawSet: any, rid: () => 'x', toast: t => toasts.push(t), window: {crypto: webcrypto}, crypto: webcrypto};
    const api = new Function(...Object.keys(env), src + `;return {AGE, ageState, ageTell, ageFrom, ageSet: typeof ageSet == 'function' ? ageSet : null, ageOpen: typeof ageOpen == 'function' ? ageOpen : null, ageKey: typeof ageKey == 'function' ? ageKey : null, ageHash: typeof ageHash == 'function' ? ageHash : null}`)(...Object.values(env));
    c.ws.on('message', d => { const m = JSON.parse(d); if (m.t != 'acct' || Net.kind != 'online') return; if (m.me) { ME.id = m.me.id; ME.tok = m.tok || ME.tok; ACCT.ready = true } Net.on.acct(m) });
    const X = {...api, c, Net, ME, kv, toasts, hello: async t => { if (t) c.tok = t; ME.tok = c.tok; c.send('acct', {op: 'hello', tok: c.tok, name}); await sleep(250) },
      calm: async () => { await sleep(300); const a = Net.n; await sleep(400); return Net.n == a && Net.n < 12 },
      code: async t => api.ageSet('m', await api.ageHash(await api.ageKey(t)))};
    await X.hello(); return X;
  }
  const who = async X => (await X.c.acct('me')).me.age;
  /* 0: opened with the code while there was no connection, then an account that is under 18 without a code */
  const S0 = await device('sib', 'Sib'); await S0.acct('age', {v: 'm'});
  const Q = await page('q0', NOW); Q.Net.kind = 'off'; await Q.code('blue42'); ok(await Q.ageOpen('blue42') === '' && Q.ageState() == 'a', 'page: the parent\'s code opens it without a connection');
  Q.AGE.acc = ''; Q.Net.kind = 'online'; Q.Net.n = 0; await Q.hello(S0.tok);
  ok(await Q.calm(), 'page: signed in to an account under 18 without a code it does not ask for ever (' + Q.Net.n + ' sent)');
  ok(Q.ageState() == 'm' && !Q.AGE.o && !JSON.parse(Q.kv.age).o, 'and is locked again, for good'); ok(Q.toasts.some(t => /without a code/.test(t)), 'and says why');
  /* 1: the code set on this device first, then signed in to that account */
  const Q1 = await page('q1', NOW); await Q1.code('blue42'); await sleep(200); ok((await who(Q1)).pin === 1 && Q1.AGE.k && !Q1.toasts.length, 'page: a code set here is the account\'s');
  await Q1.hello(S0.tok); ok(!Q1.AGE.k && !Q1.AGE.p && Q1.ageState() == 'm' && Q1.toasts.filter(t => /Your code does not open it/.test(t)).length == 1, 'signing in to an account under 18 without a code says at once that the code does not open it');
  await Q1.hello(); ok(Q1.toasts.length == 1, 'once'); Q1.Net.kind = 'off'; ok(/No code was ever set/.test(await Q1.ageOpen('blue42')) && Q1.ageState() == 'm', 'and it opens nothing without a connection either');
  /* a page and an account that agree: the code opens both, a wrong one nothing */
  const Q2 = await page('q2', NOW); await Q2.code('blue42'); await sleep(200); ok(/not the code/.test(await Q2.ageOpen('zzzz')) && Q2.ageState() == 'm', 'page: a wrong code');
  ok(await Q2.ageOpen('Blue 42') === '' && Q2.ageState() == 'a' && (await who(Q2)).v == 'a', 'page: the right one opens the account');

  /* ---- before and after: the page is new some time before the server is, and an open page stays old after it ---- */
  const WAS = 'bc16c41'/* the last release that asked for a birthday */, git = (...a) => execFileSync('git', ['-C', root, ...a], {maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore']});
  let OLD = ''; try { OLD = String(git('show', WAS + ':src/js/96a-age.js')) } catch (e) { console.log('SKIPPED: old page and old server (this copy of the repository does not reach back to ' + WAS + ')') }
  if (OLD) {
    /* 4: an old page still open when the parent's code opens the account */
    const N = await page('n4', NOW); await N.code('blue42'); await sleep(200);
    const L = await page('l4', OLD, {tok: N.c.tok}); await L.hello(N.c.tok); ok(L.ageState() == 'm', 'old page, new server: it hears that the account is under 18');
    L.Net.n = 0; ok(await N.ageOpen('blue42') === '', 'the parent opens it on the new page');
    ok(await L.calm(), 'the old page does not ask for ever (' + L.Net.n + ' sent)'); ok((await who(N)).v == 'a' && N.ageState() == 'a', 'and the account stays open');
    const L2 = await page('l5', OLD); L2.AGE.v = 'a'; L2.ageTell(); await sleep(150); ok((await who(L2)).v == 'a' && await L2.calm(), 'old page, new server: 18 or older as before');
    const L3 = await page('l6', OLD), at = new Date().getFullYear() + 5 + '-03-01'; L3.AGE.v = 'm'; L3.AGE.at = at; L3.ageTell(); await sleep(150); r = await who(L3); ok(r.v == 'm' && r.at == at && await L3.calm(), 'old page, new server: under 18 with its month as before');
    /* 5: the new page with the server from before */
    const was = mkdtempSync(join(tmpdir(), 'gw-young-was-')); execFileSync('tar', ['-x', '-C', was], {input: git('archive', WAS, 'server', 'src/js/71-filter.js')});
    if (!existsSync(join(was, 'server/node_modules'))) symlinkSync(existsSync(join(root, 'server/node_modules')) ? join(root, 'server/node_modules') : '/home/user/Grimwood.party/server/node_modules', join(was, 'server/node_modules'));
    await sleep(700); for (const c of all) c.ws.close(); srv.kill(); await sleep(500); await start(was);
    const E = await page('e5', NOW); await E.code('blue42'); await sleep(200);
    ok(!(await who(E)) && E.ageState() == 'm' && E.AGE.d && await E.calm(), 'new page, old server: locked here, though that server does not know the code yet');
    ok(/not the code/.test(await E.ageOpen('zzzz')) && E.ageState() == 'm' && E.AGE.k, 'any four letters do not open it');
    const E2 = await page('e6', NOW); E2.ageSet('m'); await sleep(150); ok(/No code/.test(await E2.ageOpen('zzzz')) && E2.ageState() == 'm', 'nor when no code was set');
    const E3 = await page('e7', NOW); E3.ageSet('a'); await sleep(150); ok((await who(E3)).v == 'a' && E3.ageState() == 'a' && await E3.calm(), 'new page, old server: 18 or older works');
    const E4 = await page('e8', NOW); await E4.code('green7'); await sleep(150); ok(await E4.ageOpen('green7') === '' && E4.ageState() == 'a', 'and the right code opens the page');
    /* the server is new as well now: what the page could not tell before, it tells now */
    const et = E.c.tok, ek = E.kv; await sleep(700); for (const c of all) c.ws.close(); srv.kill(); await sleep(500); await start();
    const F = await page('e5', NOW, {tok: et, kept: ek}); await F.hello(et); r = await who(F); ok(r && r.v == 'm' && r.pin === 1 && !F.AGE.d && await F.calm(), 'once the server is new too, the account gets the lock and the code');
    ok(await F.ageOpen('blue42') === '' && (await who(F)).v == 'a', 'and the code opens it');
  }
} catch (e) { console.error(e); fails++ }
srv.kill();
if (/error/i.test(slog.replace(/chat: |push notifications are off.*/g, ''))) console.log(slog);
console.log(fails ? `${fails} FAILED` : 'young players: server tests passed');
process.exit(fails ? 1 : 0);
