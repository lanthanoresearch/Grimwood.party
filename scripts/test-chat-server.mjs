// Server tests for chat and voice (owner msg 87), no browser: starts server/server.js on a random port with a fresh
// data folder and checks:
//   - the age answer as pages from before owner msg 183 send it: minors (the day they turn 18 is kept, nothing more), a
//     minor cannot become an adult early, and an account whose day has come is adult by itself (the rest: test-young);
//   - game chat reaches the other adults in the same game only, never minors or people who have not answered, never
//     someone who blocked you (blocking works by friend code too), never another game; personal details are refused
//     (phone, email, address, link, handle), long lines are cut, a flood is slowed; nothing is kept after the game;
//   - in a night the monsters neither chat nor talk, and do not get the hunters' chat or voice (owner msg 94);
//   - a voice through the server ('vr'): the same rules, as it is and only to those it names, a flood and a too big one stopped,
//     nothing of it to a connection that cannot keep up while the game's own messages still arrive;
//   - voice signalling: offers pass between two adults in the same game and nowhere else; STUN and TURN addresses,
//     with coturn's time-limited HMAC credentials;
//   - friend messages: device keys, only friends, sealed boxes passed as they are, kept for an offline friend and
//     handed over when they come back, your other devices get a copy;
//   - a line or a message sent again with the same number (its page heard no answer) is passed on once and answered again;
//     a friend message is kept until a device says it has it ('got'), and its writer hears that;
//   - reports are written to data/reports.jsonl.
// Usage: node scripts/test-chat-server.mjs        Needs: cd server && npm install
import {spawn, execFileSync} from 'node:child_process';
import {mkdtempSync, writeFileSync, readFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {createHash, createHmac} from 'node:crypto';
const root = resolve(new URL('..', import.meta.url).pathname);
let req; try { req = createRequire(join(root, 'server/package.json')); req.resolve('ws') } catch (e) { req = createRequire('/home/user/Grimwood.party/server/package.json') }
const WebSocket = req('ws');
const port = 30000 + Math.floor(Math.random() * 20000);
const DATA = mkdtempSync(join(tmpdir(), 'gw-chat-'));
/* an account that was a minor whose 18th birthday has passed: adult now */
const H = s => createHash('sha256').update(String(s)).digest('hex');
writeFileSync(join(DATA, 'accounts.json'), JSON.stringify({byId: {ugrown: {id: 'ugrown', name: 'Grown', toks: {[H('grown-token-123')]: 1}, age: {v: 'm', at: '2001-01-01'}}}}));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA,
  GW_TURN_SECRET: 'test-secret', GW_TURN_URLS: 'turn:turn.example:3478?transport=udp,turns:turn.example:5349?transport=tcp'}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
for (let i = 0; i < 100 && !slog.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function client(id) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {id, ws, got,
    send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})),
    async wait(t, test = () => true, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(15) } return null },
    has: (t, test = () => true) => got.some(m => m.t == t && test(m)),
    clear() { got.length = 0 }};
  c.send('ping', {c: 1}); await c.wait('pong');
  return c;
}
async function device(id, name, tok) {
  const c = await client(id);
  c.send('acct', {op: 'hello', tok, name});
  const m = await c.wait('acct', m => m.op == 'hello');
  c.me = m && m.me; c.tok = m && (m.tok || tok);
  c.acct = async (op, o = {}) => { c.send('acct', {op, tok: c.tok, ...o}); return c.wait('acct', m => m.op == op) };
  return c;
}
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

const monthOf = at => { const [y, m, d] = at.split('-').map(Number); return d === 1 ? at : new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7) + '-01' };
try {
  /* ---- the age answer ---- */
  const A = await device('pa', 'Ada'), B = await device('pb', 'Bo'), C = await device('pc', 'Cy'), D = await device('pd', 'Di'), E = await device('pe', 'Ed');
  ok(A.me && A.me.age == null, 'a new account has no age answer yet');
  let r = await A.acct('age', {v: 'a'}); ok(r && r.ok && r.age.v == 'a', 'answer: 18 or older');
  await B.acct('age', {v: 'a'}); await E.acct('age', {v: 'a'});
  r = await C.acct('age', {v: 'm', at: day(400)}); ok(r && r.ok && r.age.v == 'm' && r.age.at == monthOf(day(400)) && r.age.at.endsWith('-01'), 'answer: under 18, kept only as the month they turn 18 (' + (r && r.age && r.age.at) + ')');
  r = await C.acct('age', {v: 'a'}); ok(r && r.age.v == 'm' && r.kept, 'a minor cannot switch to adult before that day');
  r = await D.acct('age', {v: 'm', at: day(-3)}); ok(r && r.err, 'a "turns 18" day in the past is refused as a minor answer');
  r = await D.acct('age', {v: 'm', at: day(20 * 366)}); ok(r && r.err, 'a "turns 18" day more than 19 years away is refused');
  const G = await device('pg', 'Grown', 'grown-token-123');
  ok(G.me && G.me.age && G.me.age.v == 'a', 'an account whose 18th birthday has come is adult by itself');
  const acc = JSON.parse(readFileSync(join(DATA, 'accounts.json'), 'utf8') || '{}');
  await sleep(3000);
  const saved = JSON.parse(readFileSync(join(DATA, 'accounts.json'), 'utf8')).byId[C.me.id];
  ok(saved && saved.age && saved.age.v == 'm' && !('birthday' in saved.age) && Object.keys(saved.age).sort().join() == 'at,set,v', 'only the answer and the day are stored: ' + JSON.stringify(saved && saved.age));

  /* ---- one game: A hosts, B, C (minor), D (no answer) join; E is in another game ---- */
  A.send('host', {key: 'hostkey-123456'}); const code = (await A.wait('code')).code;
  A.send('lob', {code, key: 'hostkey-123456', ph: 'lobby', P: [{id: 'pa', name: 'Ada', fc: A.me.fc}], cfg: {open: false, max: 6}});
  for (const c of [B, C, D, G]) c.send('join', {code, name: c.id});
  await sleep(200);
  E.send('host', {key: 'otherkey-123456'}); const code2 = (await E.wait('code')).code;
  for (const c of [A, B, C, D, E, G]) c.clear();
  A.send('chat', {code, x: 'Anyone near the barn?', n: 'n1'});
  const bGot = await B.wait('chat', m => m.from == 'pa');
  ok(bGot && bGot.x == 'Anyone near the barn?' && bGot.k == 'all', 'game chat reaches another adult in the game');
  const ack = await A.wait('chat', m => m.from == 'server' && m.n == 'n1');
  ok(ack && ack.ok && ack.got === 1, 'the sender hears that somebody got it (not how many: that would tell who cannot read it)');
  await sleep(150);
  ok(!C.has('chat', m => m.from == 'pa'), 'a minor never gets game chat');
  ok(!D.has('chat', m => m.from == 'pa'), 'someone who has not answered the age question never gets game chat');
  ok(!E.has('chat', m => m.from == 'pa'), 'another game never gets it');
  A.send('chat', {code, x: 'Anyone near the barn?', n: 'n1'}); r = await A.wait('chat', m => m.from == 'server' && m.n == 'n1'); await sleep(150);
  ok(r && r.ok && r.got === 1 && !B.has('chat', m => m.from == 'pa'), 'the same line sent again is answered again and reaches nobody twice');
  C.send('chat', {code, x: 'hi', n: 'c1'}); r = await C.wait('chat', m => m.from == 'server');
  ok(r && r.err == 'minor', 'a minor cannot send game chat');
  D.send('chat', {code, x: 'hi', n: 'd1'}); r = await D.wait('chat', m => m.from == 'server');
  ok(r && r.err == 'age', 'nor can someone who has not answered');
  await sleep(100); ok(!B.has('chat', m => m.from == 'pc' || m.from == 'pd'), 'nothing of theirs reaches anyone');
  await sleep(4000);   // let the per-socket rate limit (6 lines per 8 s) empty after the lines above
  for (const [x, k] of [['call me 555 123 4567', 'phone'], ['john at gmail dot com', 'email'], ['I live at 42 Elm Street', 'address'], ['www.example.com', 'link'], ['add me on snap: wolf99', 'contact']]) {
    await sleep(1400);
    A.send('chat', {code, x, n: 'p' + k}); r = await A.wait('chat', m => m.from == 'server' && m.n == 'p' + k);
    ok(r && r.err == 'pii' && r.k == k, 'personal details refused by the server: ' + k + (r && r.err != 'pii' ? ' (got ' + r.err + ')' : ''));
  }
  await sleep(100); ok(!B.has('chat', m => m.from == 'pa'), 'and none of them reached anyone');
  await sleep(1400);
  A.send('chat', {code, x: 'x'.repeat(400) + '\u200b<b>', n: 'long'}); r = await B.wait('chat', m => m.from == 'pa');
  ok(r && r.x.length == 160, 'a long line is cut to 160 characters');
  await sleep(8100); let n = 0;
  for (let i = 0; i < 10; i++) A.send('chat', {code, x: 'spam ' + i, n: 's' + i});
  await sleep(300); n = B.got.filter(m => m.t == 'chat' && m.from == 'pa').length; B.clear();
  ok(n == 6 && A.has('chat', m => m.err == 'no') && !A.has('chat', m => m.err == 'fast'), 'a flood is stopped, and nothing says why: ' + n + ' of 10 went through');
  /* the same words again and again (owner msg 160) */
  await sleep(8100); A.clear(); B.clear();
  for (const [i, x] of ['Over here!', 'over here', 'OVER  HERE!!!', 'Behind you'].entries()) A.send('chat', {code, x, n: 'r' + i});
  await sleep(300); n = B.got.filter(m => m.t == 'chat' && m.from == 'pa').length; B.clear();
  ok(n == 3 && A.has('chat', m => m.err == 'no' && m.n == 'r2'), 'the same words a third time stay unsent, something new goes through (' + n + ' of 4)');
  /* the dead say nothing in a night (owner msg 132): the server refuses them (the host's 'lob' says who is dead) */
  await sleep(8100);
  const lobP = [{id: 'pa', name: 'Ada', fc: A.me.fc}];
  A.send('lob', {code, key: 'hostkey-123456', ph: 'night', P: lobP, cfg: {open: false, max: 6}, dead: ['pb', 'pg']});
  await sleep(200); for (const c of [A, B, G]) c.clear();
  B.send('chat', {code, x: 'it is by the well', k: 'all', n: 'b2'}); r = await B.wait('chat', m => m.from == 'server' && m.n == 'b2'); await sleep(150);
  ok(r && r.err == 'dead' && !A.has('chat', m => m.from == 'pb') && !G.has('chat', m => m.from == 'pb'), 'in a night a dead player\'s line is refused and reaches nobody, living or dead');
  A.send('chat', {code, x: 'where?', n: 'a3'}); r = await B.wait('chat', m => m.from == 'pa');
  ok(r && r.k == 'all', 'the dead still get what the living write');
  B.send('vr', {code, to: ['pa'], q: 1, c: 0, d: ['QUJD']}); r = await B.wait('vr', m => m.from == 'server'); await sleep(100);
  ok(r && r.err == 'dead' && !A.has('vr'), 'nor is the voice of the dead passed on'); A.send('vr', {code, to: ['pb'], q: 1, c: 0, d: ['QUJD']});
  ok(await B.wait('vr', m => m.from == 'pa', 3000), 'they still hear the living');
  A.send('lob', {code, key: 'hostkey-123456', ph: 'night', P: lobP, cfg: {open: false, max: 6}, dead: ['pg']});
  await sleep(200); B.send('chat', {code, x: 'back on my feet', n: 'b3'}); r = await A.wait('chat', m => m.from == 'pb');
  ok(r && r.k == 'all', 'someone who comes back to life writes again');
  /* ---- the monsters never chat or talk in a night (owner msg 94); the host's 'lob' lists them like the dead ---- */
  await sleep(1400);
  A.send('lob', {code, key: 'hostkey-123456', ph: 'night', P: lobP, cfg: {open: false, max: 6}, dead: [], mons: ['pg']});
  await sleep(200); for (const c of [A, B, G]) c.clear();
  G.send('chat', {code, x: 'grr', n: 'm1'}); r = await G.wait('chat', m => m.from == 'server' && m.n == 'm1'); await sleep(150);
  ok(r && r.err == 'mon' && !A.has('chat', m => m.from == 'pg') && !B.has('chat', m => m.from == 'pg'), 'in a night a monster cannot send game chat (' + (r && r.err) + ')');
  A.send('chat', {code, x: 'it went past the well', n: 'a5'}); r = await A.wait('chat', m => m.from == 'server' && m.n == 'a5'); await sleep(150);
  ok(r && r.ok && r.got == 1 && B.has('chat', m => m.from == 'pa') && !G.has('chat', m => m.from == 'pa'), 'and does not read the hunters: only the other hunter got it (' + (r && r.got) + ')');
  G.send('rtc', {code, to: 'pa', d: {type: 'offer', sdp: 'v=0'}}); r = await G.wait('rtc', m => m.from == 'server'); await sleep(100);
  ok(r && r.err == 'mon' && !A.has('rtc', m => m.from == 'pg'), 'no voice offer from a monster in a night');
  A.send('rtc', {code, to: 'pg', d: {type: 'offer', sdp: 'v=0'}}); r = await A.wait('rtc', m => m.from == 'server'); await sleep(100);
  ok(r && r.err == 'peer' && !G.has('rtc', m => m.from == 'pa'), 'nor to a monster');
  G.send('vs', {code, on: 1}); A.send('vs', {code, on: 1}); await sleep(250);
  ok(!A.has('vs', m => m.from == 'pg') && !G.has('vs', m => m.from == 'pa') && B.has('vs', m => m.from == 'pa'), 'voice presence neither from nor to a monster; the hunters still have theirs');
  G.send('vr', {code, to: ['pa'], q: 1, c: 0, d: ['QUJD']}); r = await G.wait('vr', m => m.from == 'server'); A.send('vr', {code, to: ['pg', 'pb'], q: 1, c: 0, d: ['QUJD']}); await sleep(150);
  ok(r && r.err == 'mon' && !A.has('vr', m => m.from == 'pg') && !G.has('vr', m => m.from == 'pa') && B.has('vr', m => m.from == 'pa'), 'nor any voice through the server, either way');
  /* the night's setup ('go') already names the monsters, before the host's next 'lob' */
  A.send('lob', {code, key: 'hostkey-123456', ph: 'lobby', P: lobP, cfg: {open: false, max: 6}}); await sleep(200);
  G.send('chat', {code, x: 'gg', n: 'm2'}); r = await G.wait('chat', m => m.from == 'server' && m.n == 'm2');
  ok(r && r.ok, 'in the lobby the monster of last night chats again');
  A.send('go', {code, setup: {ents: [{id: 1, own: 'pa'}, {id: 2, own: 'pg'}, {id: 3, own: 'pb', mon: 1}]}}); await sleep(200); B.clear();
  B.send('chat', {code, x: 'here I come', n: 'm3'}); r = await B.wait('chat', m => m.from == 'server' && m.n == 'm3');
  ok(r && r.err == 'mon', 'from the night\'s first second ("go"), its monster cannot chat');
  A.send('lob', {code, key: 'hostkey-123456', ph: 'res', P: lobP, cfg: {open: false, max: 6}}); await sleep(200);
  B.send('chat', {code, x: 'that was close', n: 'm4'}); r = await B.wait('chat', m => m.from == 'server' && m.n == 'm4');
  ok(r && r.ok, 'on the results everyone chats again');
  A.send('lob', {code, key: 'hostkey-123456', ph: 'lobby', P: lobP, cfg: {open: false, max: 6}});
  await sleep(1400);
  /* block by friend code: neither side reaches the other */
  B.send('fr', {op: 'blk', fc: A.me.fc, v: 1}); r = await B.wait('fr', m => m.op == 'blk');
  ok(r && r.ok && r.v == 1, 'block someone met in a game by their friend code');
  await sleep(1400); A.clear(); B.clear();
  A.send('chat', {code, x: 'still there?', n: 'x1'}); await sleep(250);
  ok(!B.has('chat', m => m.from == 'pa') && G.has('chat', m => m.from == 'pa' && m.x == 'still there?'), 'blocked: they do not get your chat; others still do');
  B.send('chat', {code, x: 'hello?', n: 'x2'}); await sleep(250);
  ok(!A.has('chat', m => m.from == 'pb'), 'and you do not get theirs');

  /* ---- voice signalling ---- */
  for (const c of [A, B, C, D, E, G]) c.clear();
  G.send('rtc', {code, to: 'pa', d: {type: 'offer', sdp: 'v=0 test'}});
  r = await A.wait('rtc', m => m.from == 'pg'); ok(r && r.d && r.d.sdp == 'v=0 test', 'a voice offer passes between two adults in the game');
  G.send('rtc', {code, to: 'pc', d: {type: 'offer', sdp: 'v=0'}}); r = await G.wait('rtc', m => m.from == 'server');
  ok(r && r.err == 'peer' && !C.has('rtc'), 'never to a minor');
  C.send('rtc', {code, to: 'pa', d: {type: 'offer', sdp: 'v=0'}}); r = await C.wait('rtc', m => m.from == 'server');
  ok(r && r.err == 'minor' && !A.has('rtc', m => m.from == 'pc'), 'never from a minor');
  G.send('rtc', {code: code2, to: 'pe', d: {type: 'offer', sdp: 'v=0'}}); await sleep(200);
  ok(!E.has('rtc'), 'never into a game you are not in');
  B.send('rtc', {code, to: 'pa', d: {type: 'offer', sdp: 'v=0'}}); r = await B.wait('rtc', m => m.from == 'server');
  ok(r && r.err == 'peer' && !A.has('rtc', m => m.from == 'pb'), 'never between people who blocked each other');
  G.send('vs', {code, s: 1}); r = await A.wait('vs', m => m.from == 'pg'); ok(r && r.s == 1 && !C.has('vs'), 'talking indicators go to adults only');
  /* a voice through the server */
  for (const c of [A, B, C, E, G]) c.clear(); const d = ['QUJDRA==', 'RUZHSA==']; await sleep(1100);
  A.send('vr', {code, to: ['pg', 'pb', 'pc', 'pe', 'pa'], q: 7, c: 1, b: 1, d, x: 'extra'}); r = await G.wait('vr'); await sleep(150);
  ok(r && r.from == 'pa' && r.q == 7 && r.c == 1 && r.b == 1 && r.d.join() == d.join() && !('to' in r) && !('x' in r), 'a voice goes through the server to who it names, as it is and without saying who else');
  ok(![A, B, C, E].some(c => c.has('vr')), 'never to someone who blocked them, a minor, another game, or back');
  C.send('vr', {code, to: ['pa'], q: 1, c: 0, d}); r = await C.wait('vr'); ok(r && r.err == 'minor' && !A.has('vr'), 'never from a minor');
  G.send('vr', {code, to: [], q: 1, c: 0, d}); G.send('vr', {code, q: 1, c: 0, d}); G.send('vr', {code, to: ['pa'], c: 0, d: ['A'.repeat(1500)]}); G.send('vr', {code, to: ['pa'], c: 0, d: ['<b>']}); G.send('vr', {code, to: ['pa'], c: 0, d: 'QUJD'}); await sleep(200);
  ok(!A.has('vr'), 'nothing named, too big, or not sound: dropped');
  await sleep(1500); for (let i = 0; i < 200; i++) A.send('vr', {code, to: ['pg'], q: i, c: 0, d}); await sleep(400); n = G.got.filter(m => m.t == 'vr').length; ok(n >= 55 && n <= 75, 'a flood is cut to what a voice needs: ' + n + ' of 200');
  /* somebody whose line stands still: their socket is not read. The voice stays out of the queue, the game's own messages wait in it */
  await sleep(1600); G.clear(); G.ws._socket.pause(); const big = 'y'.repeat(200000); for (let i = 0; i < 40; i++) { A.send('zz', {code, to: 'pg', big}); if (i % 8 == 7) await sleep(100) } await sleep(400);
  for (let i = 0; i < 30; i++) A.send('vr', {code, to: ['pg'], q: i, c: 0, d}); await sleep(300); A.send('zz', {code, to: 'pg', last: 1}); await sleep(200); G.ws._socket.resume(); r = await G.wait('zz', m => m.last);
  ok(r && !G.has('vr') && G.got.filter(m => m.t == 'zz').length == 40, 'a connection that is backed up gets no voice, and every message of the game (' + G.got.filter(m => m.t == 'vr').length + ', ' + G.got.filter(m => m.t == 'zz').length + ')');
  A.send('vr', {code, to: ['pg'], q: 1, c: 0, d}); ok(await G.wait('vr', () => true, 3000), 'and voice again once it is not');
  ok(!/QUJD/.test(slog), 'nothing of a voice is in the server\'s log');
  A.send('ice'); r = await A.wait('ice'); ok(r && r.vr == 1, 'the server says that it passes voices on');
  const turn = r && r.ice && r.ice.find(s => s.username);
  ok(r && r.ice.some(s => String(s.urls).includes('stun:')), 'STUN addresses for voice');
  ok(turn && turn.credential == createHmac('sha1', 'test-secret').update(turn.username).digest('base64') && +turn.username.split(':')[0] > Date.now() / 1e3, 'TURN on our own server with a time-limited coturn credential');
  C.send('ice'); r = await C.wait('ice'); ok(r && r.err == 'minor' && !r.ice, 'no relay addresses for a minor');

  /* ---- friend messages ---- */
  const X = await device('px', 'Xia'), Y = await device('py', 'Yan'), Z = await device('pz', 'Zed');
  for (const c of [X, Y, Z]) await c.acct('age', {v: 'a'});   // messages are for adults (test-young.mjs has the rest)
  X.send('fr', {op: 'add', fc: Y.me.fc}); await X.wait('fr', m => m.op == 'add');
  const rq = await Y.wait('fr', m => m.op == 'req'); Y.send('fr', {op: 'ok', id: rq.r.id}); await Y.wait('fr', m => m.op == 'ok');
  const pub = 'B' + 'A'.repeat(86);
  X.send('dm', {op: 'key', dev: 'devx01', pub}); ok((await X.wait('dm', m => m.op == 'key')).ok, 'a device publishes its message key');
  Y.send('dm', {op: 'key', dev: 'devy01', pub: pub.replace('A', 'C')}); await Y.wait('dm', m => m.op == 'key');
  X.send('dm', {op: 'keys', id: Y.me.id}); r = await X.wait('dm', m => m.op == 'keys');
  ok(r && r.ok && r.keys.length == 1 && r.keys[0].d == 'devy01' && r.mine.length == 1, 'a friend\'s device keys (and your own devices\') can be fetched');
  Z.send('dm', {op: 'keys', id: Y.me.id}); r = await Z.wait('dm', m => m.op == 'keys'); ok(r && r.err == 'friend', 'not by someone who is not their friend');
  const box = {v: 1, s: 'devx01', iv: 'aaaaaaaaaaaaaaaa', c: 'sealed-bytes-the-server-cannot-read', w: {devy01: 'wrapped'}};
  X.send('dm', {op: 'send', id: Y.me.id, n: 'q1', box});
  r = await Y.wait('dm', m => m.op == 'msg'); ok(r && r.f == X.me.id && JSON.stringify(r.box) == JSON.stringify(box), 'a sealed friend message arrives exactly as sent');
  r = await X.wait('dm', m => m.op == 'send'); ok(r && r.ok && r.live == 1, 'the sender hears it was delivered');
  Z.send('dm', {op: 'send', id: Y.me.id, n: 'z1', box}); r = await Z.wait('dm', m => m.op == 'send'); ok(r && r.err == 'friend', 'messages only between friends');
  X.send('dm', {op: 'send', id: Y.me.id, n: 'big', box: {c: 'x'.repeat(7000)}}); r = await X.wait('dm', m => m.op == 'send'); ok(r && r.err == 'big', 'oversized boxes are refused');
  /* Y goes away; the message waits; Y comes back and pulls it */
  const ytok = Y.tok; Y.ws.close(); await sleep(250);
  X.send('dm', {op: 'send', id: Y.me.id, n: 'q2', box}); r = await X.wait('dm', m => m.op == 'send'); ok(r && r.ok && r.live == 0, 'a message for an offline friend waits');
  const Y2 = await device('py2', 'Yan', ytok); Y2.send('dm', {op: 'pull'});
  r = await Y2.wait('dm', m => m.op == 'msg'); ok(r && r.n == 'q2', 'and arrives when they come back');
  const X2 = await device('px2', 'Xia', X.tok); X2.clear();
  X.send('dm', {op: 'send', id: Y.me.id, n: 'q3', box}); r = await X2.wait('dm', m => m.op == 'msg'); ok(r && r.n == 'q3', 'your other devices get a copy of what you send');

  /* a page that says what it has: a message stays with the server until then, whatever became of the connection */
  Y2.send('dm', {op: 'key', dev: 'devy01', pub, acks: 1}); await Y2.wait('dm', m => m.op == 'key'); Y2.clear(); X.clear();
  X.send('dm', {op: 'send', id: Y.me.id, n: 'q4', box}); r = await X.wait('dm', m => m.op == 'send' && m.n == 'q4'); ok(r && r.ok && r.live == 0, 'handed over but not said to have arrived: it waits');
  X.send('dm', {op: 'send', id: Y.me.id, n: 'q4', box}); r = await X.wait('dm', m => m.op == 'send' && m.n == 'q4'); await sleep(150);
  ok(r && r.ok && Y2.got.filter(m => m.t == 'dm' && m.op == 'msg' && m.n == 'q4').length == 1, 'the same message sent again is handed over once');
  Y2.clear(); Y2.send('dm', {op: 'pull'}); r = await Y2.wait('dm', m => m.op == 'msg' && m.n == 'q4'); ok(r, 'a connection that broke at that moment: they get it with the next one');
  X.clear(); await sleep(100); Y2.send('dm', {op: 'got', ids: [r && r.mid, ...Y2.got.filter(m => m.op == 'msg').map(m => m.mid)]}); r = await X.wait('dm', m => m.op == 'send' && m.n == 'q4'); ok(r && r.live == 1, 'they have it now, and its writer hears so');
  Y2.clear(); Y2.send('dm', {op: 'pull'}); r = await Y2.wait('dm', m => m.op == 'pull'); ok(r && r.n === 0 && !Y2.has('dm', m => m.op == 'msg'), 'and nothing waits any more');
  Z.send('dm', {op: 'got', ids: ['m1', 'm2']}); Z.send('dm', {op: 'got', ids: 'x'}); await sleep(100); Z.send('dm', {op: 'pull'}); ok((await Z.wait('dm', m => m.op == 'pull')).ok, 'nonsense about what somebody has does nothing');
  X.send('dm', {op: 'send', id: Y.me.id, n: 'q5', box}); await X.wait('dm', m => m.op == 'send' && m.n == 'q5'); X.send('fr', {op: 'rm', id: Y.me.id}); await sleep(300); Y2.clear(); Y2.send('dm', {op: 'pull'}); await Y2.wait('dm', m => m.op == 'pull');
  X.send('dm', {op: 'send', id: Y.me.id, n: 'q6', box}); r = await X.wait('dm', m => m.op == 'send' && m.n == 'q6'); ok(r && r.err == 'friend' && !Y2.has('dm', m => m.op == 'msg'), 'friends no more: nothing goes, and what waited is not handed over');

  /* ---- reports ---- */
  A.send('rep', {sid: 'pg', why: 'harass', note: 'kept shouting', lines: ['Grown: line one', 'Grown: line two'], code}); r = await A.wait('rep');
  ok(r && r.ok, 'report someone in your game by their connection');
  A.send('rep', {fc: X.me.fc, why: 'spam'}); r = await A.wait('rep'); ok(r && r.ok, 'or by friend code');
  const reps = existsSync(join(DATA, 'reports.jsonl')) ? readFileSync(join(DATA, 'reports.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)) : [];
  ok(reps.length == 2 && reps[0].of == 'ugrown' && reps[0].why == 'harass' && reps[0].lines.length == 2, 'reports are written down for a person to read');
  /* the owner reads them and bans someone from chat and voice (server/reports.mjs), no restart */
  const tool = (...a) => execFileSync(process.execPath, [join(root, 'server/reports.mjs'), ...a], {env: {...process.env, DATA_DIR: DATA}}).toString();
  const list = tool();
  ok(/Grown \[ugrown/.test(list) && /kept shouting/.test(list) && /Most reported/.test(list), 'the reports tool lists them, with who is reported most');
  ok(/kept out/.test(tool('ban', 'ugrown', 'harassment')), 'the reports tool bans an account from chat and voice');
  await sleep(13000); G.clear();
  G.send('chat', {code, x: 'hello again', n: 'g9'}); r = await G.wait('chat', m => m.from == 'server' && m.n == 'g9');
  ok(r && r.err == 'banned', 'a banned account cannot send game chat (' + (r && r.err) + ')');
  G.send('ice', {}); r = await G.wait('ice', m => m.from == 'server'); ok(r && r.err == 'banned' && !r.ice, 'nor get voice relay addresses');
  tool('unban', 'ugrown');

  /* ---- nothing of a game's chat is stored ---- */
  await sleep(700);
  const disk = readFileSync(join(DATA, 'accounts.json'), 'utf8');
  ok(!disk.includes('Anyone near the barn') && !disk.includes('sealed-bytes'), 'no chat and no friend message is written to the server\'s disk');
} catch (e) { console.error(e); fails++ }
srv.kill();
if (/error/i.test(slog.replace(/chat: |push notifications are off.*/g, ''))) { console.log(slog); }
console.log(fails ? `${fails} FAILED` : 'chat server tests passed');
process.exit(fails ? 1 : 0);
