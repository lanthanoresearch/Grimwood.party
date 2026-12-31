// Server tests for accounts, friends, presence, invites and push (no browser). Starts server/server.js on a random
// port with a fresh data folder and a local push service (GW_PUSH_TEST lets the server push to http://127.0.0.1),
// then checks:
//   - every device gets an account by just saying hello (no sign-up); the token brings the same account back;
//     accounts made by hand before (op 'new') still work and get a friend code;
//   - a sign-in code moves the account to another device, once, and a recovery code does too;
//   - friend requests by code: accept, decline, asking each other at once, own code, unknown code, rate limits;
//   - presence: online, in a lobby (with the code), in the woods, offline;
//   - invites: friends only, from inside your game, not into a full game, not twice in a row;
//   - push: a closed app gets "wants to be friends", "invited you" and "is playing" as real Web Push messages
//     (VAPID signed, aes128gcm encrypted: decrypted here with the subscription's own keys), and "is online" when a
//     friend comes back after a while away (here the while is shortened to 1.5 s), but not after a quick reload;
//     "is playing" is one notification per game (a second friend going in replaces it quietly), names who hosts it,
//     and never comes for a game you just left.
// Usage: node scripts/test-social.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import http from 'node:http';
import {createRequire} from 'node:module';
import {createECDH, createHmac, createDecipheriv, randomBytes} from 'node:crypto';
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000), pport = port + 1;
const DATA = mkdtempSync(join(tmpdir(), 'gw-soc-'));
/* an account made by hand before accounts were automatic: it must keep working */
const tokOf = async t => ({[(await import('node:crypto')).createHash('sha256').update(t).digest('hex')]: 1});
/* and Hal, who has 36 friends (for inviting all of them at once): Fay 0 to Fay 35 */
const HAL = Array.from({length: 36}, (_, i) => 'ufay' + i), many = {uhal: {id: 'uhal', name: 'Hal', toks: await tokOf('hal-token'), fr: Object.fromEntries(HAL.map(id => [id, 1]))}};
for (const [i, id] of HAL.entries()) many[id] = {id, name: 'Fay ' + i, toks: await tokOf('fay-token-' + i), fr: {uhal: 1}};
writeFileSync(join(DATA, 'accounts.json'), JSON.stringify({byId: {uold: {id: 'uold', name: 'Oldtimer', toks: await tokOf('old-token-123')}, ...many}}));

/* ---- a local push service: records what it is sent ---- */
const pushed = [];
const ps = http.createServer((req, res) => { const ch = []; req.on('data', d => ch.push(d)); req.on('end', () => { pushed.push({path: req.url, headers: req.headers, body: Buffer.concat(ch)}); res.writeHead(201).end() }) });
await new Promise(r => ps.listen(pport, '127.0.0.1', r));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA, GW_PUSH_TEST: '1', GW_ON_AWAY_MS: '1500', GW_ON_WAIT_MS: '300', GW_BOOT_QUIET_MS: '0'}, stdio: ['ignore', 'pipe', 'pipe']});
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
    async wait(t, test = () => true, ms = 3000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(20) } return null },
    clear() { got.length = 0 }};
  c.send('ping', {c: 1}); await c.wait('pong');
  return c;
}
/* hello: an account for this device (a new one without a token) */
async function device(id, name, tok) {
  const c = await client(id);
  c.send('acct', {op: 'hello', tok, name});
  const m = await c.wait('acct', m => m.op == 'hello');
  c.me = m && m.me; c.tok = m && (m.tok || tok); c.rc = m && m.code;
  c.fr = (op, o = {}) => c.send('fr', {op, ...o});
  return c;
}
/* the push message as the browser would read it: RFC 8291 (aes128gcm) decrypted with the subscription's keys */
function decrypt(body, sub) {
  const salt = body.subarray(0, 16), idlen = body[20], asPub = body.subarray(21, 21 + idlen), ct = body.subarray(21 + idlen);
  const hmac = (k, d) => createHmac('sha256', k).update(d).digest();
  const secret = sub.ecdh.computeSecret(asPub);
  const ikm = hmac(hmac(sub.auth, secret), Buffer.concat([Buffer.from('WebPush: info\0'), sub.ecdh.getPublicKey(), asPub, Buffer.from([1])]));
  const prk = hmac(salt, ikm);
  const cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);
  const d = createDecipheriv('aes-128-gcm', cek, nonce); d.setAuthTag(ct.subarray(ct.length - 16));
  const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  let e = pt.length - 1; while (e > 0 && pt[e] == 0) e--;   // padding, then the delimiter (2)
  return JSON.parse(pt.subarray(0, e).toString());
}
function newSub(path) { const ecdh = createECDH('prime256v1'); ecdh.generateKeys(); const auth = randomBytes(16); return {ecdh, auth, json: {endpoint: `http://127.0.0.1:${pport}/${path}`, keys: {p256dh: ecdh.getPublicKey().toString('base64url'), auth: auth.toString('base64url')}}} }
const waitPush = async (path, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const i = pushed.findIndex(p => p.path == '/' + path); if (i >= 0) return pushed.splice(i, 1)[0]; await sleep(30) } return null };

try {
  /* ---- accounts are automatic ---- */
  const a = await device('a1', 'Ada');
  ok(a.me && /^[A-Z0-9]{6}$/.test(a.me.fc) && a.tok && /^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/.test(a.rc), 'hello without a token makes an account: friend code ' + (a.me && a.me.fc) + ', a token and a recovery code');
  const a2 = await device('a2', 'Ada', a.tok);
  ok(a2.me && a2.me.id == a.me.id && !a2.rc, 'hello with the token brings the same account back (no new one)');
  a2.ws.close();
  const old = await device('o1', '', 'old-token-123');
  ok(old.me && old.me.id == 'uold' && /^[A-Z0-9]{6}$/.test(old.me.fc) && old.me.name == 'Oldtimer', 'an account made by hand before keeps working and gets a friend code');
  old.ws.close();
  const b = await device('b1', 'Bram'), c = await device('c1', 'Cleo');

  /* ---- signing in on another device ---- */
  a.send('acct', {op: 'link', tok: a.tok});
  const link = await a.wait('acct', m => m.op == 'link');
  ok(link && /^[A-Z0-9]{8}$/.test(link.sc) && link.ms == 600000, 'a sign-in code for another device: ' + (link && link.sc) + ', ten minutes');
  const phone = await device('p1', 'Stranger');
  ok(phone.me.id != a.me.id, 'the other device has an account of its own first');
  phone.send('acct', {op: 'signin', sc: link.sc.slice(0, 4) + '-' + link.sc.slice(4).toLowerCase()});
  const si = await phone.wait('acct', m => m.op == 'signin');
  ok(si && si.ok && si.me.id == a.me.id && si.me.name == 'Ada' && si.tok, 'the sign-in code (any case, with a dash) signs that device in as Ada');
  const fresh = {tok: phone.tok};
  phone.send('acct', {op: 'signin', sc: link.sc});
  const si2 = await phone.wait('acct', m => m.op == 'signin');
  ok(si2 && si2.err, 'a sign-in code works once');
  phone.send('acct', {op: 'forget', tok: fresh.tok});   // the device's own fresh account is no longer wanted
  ok(!!(await phone.wait('acct', m => m.op == 'forget' && m.ok)), 'the device can discard its own fresh account');
  phone.send('acct', {op: 'me', tok: si.tok});
  const me2 = await phone.wait('acct', m => m.op == 'me');
  ok(me2 && me2.ok && me2.me.id == a.me.id, 'and stays signed in as Ada');
  phone.send('acct', {op: 'hello', tok: fresh.tok});
  const gone = await phone.wait('acct', m => m.op == 'hello');
  ok(gone && gone.fresh && gone.me.id != phone.me.id, 'the discarded account is gone for good');
  phone.send('acct', {op: 'hello', tok: si.tok}); await phone.wait('acct', m => m.op == 'hello');
  const rc = await device('r1', 'X');
  rc.send('acct', {op: 'login', rc: a.rc.toLowerCase()});
  const lr = await rc.wait('acct', m => m.op == 'login');
  ok(lr && lr.ok && lr.me.id == a.me.id, 'the recovery code signs in too');
  rc.ws.close(); phone.ws.close();

  /* ---- friend requests ---- */
  a.fr('add', {fc: a.me.fc}); ok(/own/.test((await a.wait('fr', m => m.op == 'add')).err || ''), 'your own code is refused');
  a.fr('add', {fc: 'ZZZZZZ'}); ok(/No one/.test((await a.wait('fr', m => m.op == 'add')).err || ''), 'an unknown code is refused');
  a.fr('add', {fc: b.me.fc.slice(0, 3) + '-' + b.me.fc.slice(3)});
  const sent = await a.wait('fr', m => m.op == 'add');
  const req = await b.wait('fr', m => m.op == 'req');
  ok(sent && sent.ok && req && req.r.name == 'Ada' && req.r.id == a.me.id, 'Ada asks Bram by friend code; Bram gets the request live');
  b.fr('ok', {id: a.me.id});
  const yes = await a.wait('fr', m => m.op == 'yes');
  ok(yes && yes.f.name == 'Bram' && yes.f.st == 'on', 'Bram accepts; Ada hears it, and sees Bram online');
  b.fr('list'); const bl = await b.wait('fr', m => m.op == 'list' && m.fr.length);
  ok(bl && bl.fr[0].id == a.me.id && bl.fr[0].st == 'on' && !bl.rin.length, 'Bram\'s list: Ada, online, no requests left');
  c.fr('add', {fc: a.me.fc}); await c.wait('fr', m => m.op == 'add');
  await a.wait('fr', m => m.op == 'req');
  a.clear(); a.fr('no', {id: c.me.id}); const al = await a.wait('fr', m => m.op == 'list');
  c.clear(); c.fr('list'); const cl = await c.wait('fr', m => m.op == 'list');
  ok(al && !al.rin.length && cl && !cl.fr.length && cl.rout.length == 1 && cl.rout[0].id == a.me.id, 'Ada declines Cleo: it leaves her list, quietly (Cleo still sees "Asked")');
  /* both ask at once: that is a yes */
  c.fr('add', {fc: b.me.fc}); await c.wait('fr', m => m.op == 'add');
  b.fr('add', {fc: c.me.fc}); const both = await b.wait('fr', m => m.op == 'ok');
  ok(both && both.ok, 'Bram adding Cleo who already asked him makes them friends at once');

  /* ---- presence ---- */
  a.clear(); b.clear();
  a.send('host', {key: 'keyA-123456'}); const code = (await a.wait('code')).code;
  a.send('lob', {code, key: 'keyA-123456', ph: 'lobby', P: [{id: 'a1', name: 'Ada', fc: a.me.fc}], cfg: {ppl: 4, cap: 2, mon: 1, open: false, name: 'Owls'}});
  const up = await b.wait('fr', m => m.op == 'up' && m.f.id == a.me.id && m.f.st == 'lobby');
  ok(up && up.f.code == code && up.f.g.n == 1 && up.f.g.cap == 2 && !up.f.g.full, 'Bram sees Ada in a lobby, with its code (a private game too: friends can join)');
  a.send('lob', {code, key: 'keyA-123456', ph: 'night', P: [{id: 'a1', name: 'Ada'}], cfg: {ppl: 4, cap: 2, mon: 1, name: 'Owls'}});
  ok(!!(await b.wait('fr', m => m.op == 'up' && m.f.st == 'night')), 'then in the woods');

  /* ---- invites ---- */
  c.fr('inv', {id: a.me.id, code}); ok(/friends/.test((await c.wait('fr', m => m.op == 'inv')).err || ''), 'only friends can be invited (Cleo is not Ada\'s friend)');
  b.fr('inv', {id: a.me.id, code}); ok(/Join or make/.test((await b.wait('fr', m => m.op == 'inv')).err || ''), 'an invite must come from inside the game');
  a.fr('inv', {id: b.me.id, code});
  const iv = await b.wait('fr', m => m.op == 'inv' && m.inv);
  ok(iv && iv.inv.code == code && iv.inv.name == 'Ada' && iv.inv.g.name == 'Owls', 'Ada invites Bram: he gets it live with the code and the game\'s name');
  a.fr('inv', {id: b.me.id, code}); await a.wait('fr', m => m.op == 'inv' && m.ok);
  a.fr('inv', {id: b.me.id, code}); ok(/just invited/.test((await a.wait('fr', m => m.op == 'inv')).err || ''), 'not twice in a row');
  a.fr('uninv', {id: b.me.id, code});
  const un = await b.wait('fr', m => m.op == 'uninvd'); ok(un && un.code == code, 'Ada takes the invite back: Bram hears it at once (it leaves his notifications)');
  ok(!!(await a.wait('fr', m => m.op == 'uninv' && m.ok)), 'and Ada is told it is done');
  a.clear(); b.clear(); a.fr('inv', {id: b.me.id, code});
  const iv2 = await b.wait('fr', m => m.op == 'inv' && m.inv); ok(iv2 && iv2.inv.code == code, 'taken back by mistake: Ada can invite Bram again at once');
  a.fr('uninv', {id: b.me.id, code}); await b.wait('fr', m => m.op == 'uninvd');
  b.send('join', {code, name: 'Bram'}); await a.wait('join');
  a.send('lob', {code, key: 'keyA-123456', ph: 'night', P: [{id: 'a1', name: 'Ada'}, {id: 'b1', name: 'Bram'}], cfg: {ppl: 4, cap: 2, mon: 1, name: 'Owls'}});
  await sleep(200);
  c.fr('add', {fc: a.me.fc}); await c.wait('fr', m => m.op == 'add');
  const a3 = await device('a3', 'Ada', a.tok); a3.fr('ok', {id: c.me.id}); await a3.wait('fr', m => m.op == 'ok');
  a.clear(); a.fr('inv', {id: c.me.id, code}); const fu = await a.wait('fr', m => m.op == 'inv' && (m.err || m.ok)); ok(/full/.test(fu && fu.err || ''), 'not into a full game (2 of 2) ' + JSON.stringify(fu));

  /* ---- removed from a game: only its host can ask them back in ---- */
  { const h = await device('h1', 'Hana'), g = await device('g1', 'Gus'), x = await device('x1', 'Xena');
    for (const [p, q] of [[h, x], [g, x]]) { p.fr('add', {fc: q.me.fc}); await p.wait('fr', m => m.op == 'add'); await sleep(100); q.fr('ok', {id: p.me.id}); await q.wait('fr', m => m.op == 'ok') }
    h.send('host', {key: 'keyH-123456'}); const hc = (await h.wait('code')).code;
    h.send('lob', {code: hc, key: 'keyH-123456', ph: 'lobby', P: [{id: 'h1', name: 'Hana'}], cfg: {ppl: 6, cap: 6, mon: 1, open: true}});
    for (const p of [g, x]) { p.send('join', {code: hc, name: p === g ? 'Gus' : 'Xena', pid: 'd' + (p === g ? 'g1' : 'x1')}); await h.wait('join') }
    h.send('kick', {code: hc, to: 'x1'}); ok(!!(await x.wait('kicked')), 'the host removes Xena');
    x.send('list', {pid: 'dx1'}); const L = await x.wait('list', m => m.rooms.some(r => r.code == hc)); ok(L && L.rooms.find(r => r.code == hc).out == 1, 'her list marks that game as one she cannot go back into');
    g.send('list'); const L2 = await g.wait('list', m => m.rooms.some(r => r.code == hc)); ok(L2 && !L2.rooms.find(r => r.code == hc).out, 'nobody else\'s does');
    g.fr('inv', {id: x.me.id, code: hc}); const gi = await g.wait('fr', m => m.op == 'inv' && (m.ok || m.err)); ok(gi && /^Xena cannot join this game/.test(gi.err || ''), 'another player cannot invite her back in: ' + (gi && gi.err));
    h.fr('inv', {id: x.me.id, code: hc}); const hi = await h.wait('fr', m => m.op == 'inv' && (m.ok || m.err)); ok(hi && hi.ok, 'the host can');
    x.send('join', {code: hc, name: 'Xena', pid: 'dx1'}); ok(!!(await h.wait('join', m => m.from == 'x1')), 'and then she gets in again');
    /* the same for someone removed while their connection was gone: the host names them by account */
    h.fr('add', {fc: g.me.fc}); await h.wait('fr', m => m.op == 'add'); await sleep(100); g.fr('ok', {id: h.me.id}); await g.wait('fr', m => m.op == 'ok');
    g.ws.terminate(); await h.wait('bye', m => m.from == 'g1' && m.drop == 1); h.send('kick', {code: hc, to: '', pid: 'a' + g.me.id}); await sleep(100);
    const g2 = await device('g2', 'Gus', g.tok); g2.send('join', {code: hc, name: 'Gus', pid: 'a' + g.me.id}); const gn = await g2.wait('no'); ok(gn && gn.why == 'kicked', 'removed while disconnected: kept out when he is back');
    h.fr('inv', {id: g.me.id, code: hc}); const hg = await h.wait('fr', m => m.op == 'inv' && m.id == g.me.id); ok(hg && hg.ok, 'the host asks him back in');
    g2.send('join', {code: hc, name: 'Gus', pid: 'a' + g.me.id}); ok(!!(await h.wait('join', m => m.from == 'g2')), 'and he gets in again');
    for (const p of [h, g2, x]) p.ws.close(); await sleep(200) }

  /* ---- push, when the app is closed ---- */
  a.fr('vapid'); const vk = await a.wait('fr', m => m.op == 'vapid');
  ok(vk && vk.key && Buffer.from(vk.key, 'base64url').length == 65, 'the server has push keys (VAPID, made on first run)');
  const subD = newSub('dave'), d = await device('d1', 'Dave');
  d.fr('sub', {sub: subD.json}); ok(!!(await d.wait('fr', m => m.op == 'sub' && m.ok)), 'Dave turns notifications on (his push subscription is stored)');
  d.fr('sub', {sub: {...subD.json, endpoint: 'http://10.0.0.1/x'}}); ok(!!(await d.wait('fr', m => m.op == 'sub' && m.err)), 'push addresses that are not https (or the local test service) are refused');
  d.send('fr', {op: 'here', vis: 0});   // his app goes to the background
  await sleep(100);
  a.fr('add', {fc: d.me.fc}); await a.wait('fr', m => m.op == 'add');
  let p = await waitPush('dave');
  ok(p && /^vapid t=.+, k=/.test(p.headers.authorization || '') && p.headers['content-encoding'] == 'aes128gcm', 'a request reaches Dave\'s phone as a signed, encrypted push');
  let msg = p && decrypt(p.body, subD);
  ok(msg && msg.k == 'req' && msg.n == 'Ada' && msg.ff === true, 'it says: Ada wants to be friends (family-friendly filter on): ' + JSON.stringify(msg));
  d.ws.close(); await sleep(200);
  const d2 = await device('d2', 'Dave', d.tok); d2.fr('ok', {id: a.me.id}); await d2.wait('fr', m => m.op == 'ok'); d2.ws.close(); await sleep(300);
  a.fr('inv', {id: d.me.id, code}); const ia = await a.wait('fr', m => m.op == 'inv' && (m.ok || m.err));
  ok(ia && /full/.test(ia.err || ''), '(the game is full, so that invite is refused: make room)');
  a.send('lob', {code, key: 'keyA-123456', ph: 'night', P: [{id: 'a1', name: 'Ada'}, {id: 'b1', name: 'Bram'}], cfg: {ppl: 6, cap: 6, mon: 1}}); await sleep(150);
  a.fr('inv', {id: d.me.id, code}); await a.wait('fr', m => m.op == 'inv' && m.ok);
  p = await waitPush('dave'); msg = p && decrypt(p.body, subD);
  ok(msg && msg.k == 'inv' && msg.c == code && msg.n == 'Ada', 'Dave, offline, gets "Ada invited you" with the code to join');
  /* is playing: Bram (friend of Dave? no) ... make Cleo Dave's friend, then Cleo opens a lobby while Dave is away */
  const d3 = await device('d3', 'Dave', d.tok); c.fr('add', {fc: d.me.fc}); await c.wait('fr', m => m.op == 'add'); await sleep(100); d3.fr('ok', {id: c.me.id}); await d3.wait('fr', m => m.op == 'ok'); d3.ws.close(); await sleep(300);
  pushed.length = 0;
  c.send('host', {key: 'keyC-123456'}); const code2 = (await c.wait('code')).code;
  c.send('lob', {code: code2, key: 'keyC-123456', ph: 'lobby', P: [{id: 'c1', name: 'Cleo'}], cfg: {ppl: 4, cap: 4, mon: 1, open: true}});
  p = await waitPush('dave'); msg = p && decrypt(p.body, subD);
  ok(msg && msg.k == 'play' && msg.n == 'Cleo' && msg.c == code2, 'Dave gets "Cleo is playing" when she opens a lobby');
  c.send('lob', {code: code2, key: 'keyC-123456', ph: 'night', P: [{id: 'c1', name: 'Cleo'}], cfg: {ppl: 4, cap: 4, mon: 1, open: true}});
  ok(!(await waitPush('dave', 800)), 'and not again when her night starts (at most once per half hour)');
  ok(msg && msg.own == 1 && msg.gn === '', 'and that it is her own game, with no name typed for it');
  ok(msg && msg.h == 'Cleo' && !msg.more, 'the push names who hosts the game (Cleo) and that she is the only friend there');
  /* one notification per game: another friend going into the same game replaces it quietly ("Cleo and 1 other") */
  const e = await device('e1', 'Eve'); e.fr('add', {fc: d.me.fc}); await e.wait('fr', m => m.op == 'add');
  const d5 = await device('d5', 'Dave', d.tok); d5.fr('ok', {id: e.me.id}); await d5.wait('fr', m => m.op == 'ok'); d5.ws.close(); await sleep(300);
  pushed.length = 0;
  e.send('join', {code: code2, name: 'Eve'}); await c.wait('join', m => m.from == 'e1');
  c.send('lob', {code: code2, key: 'keyC-123456', ph: 'night', P: [{id: 'c1', name: 'Cleo'}, {id: 'e1', name: 'Eve'}], cfg: {ppl: 4, cap: 4, mon: 1, open: true}});
  p = await waitPush('dave'); msg = p && decrypt(p.body, subD);
  ok(msg && msg.k == 'play' && msg.c == code2 && msg.more == 1 && msg.quiet == 1 && msg.h == 'Cleo', 'Eve going into the same game: the same notification again, quietly, now "Eve and 1 other": ' + JSON.stringify(msg));
  /* a friend coming back into the game they were just in (a reload, a dropped link) is no news */
  e.send('bye', {code: code2}); await sleep(300); pushed.length = 0;
  e.send('join', {code: code2, name: 'Eve'}); await c.wait('join', m => m.from == 'e1');
  ok(!(await waitPush('dave', 1200)), 'Eve dropping out and back into the same game: no notification');
  /* never about the game you just left: Dave goes in and out of Cleo's game; Finn going in tells him nothing */
  const fi = await device('f1', 'Finn'); fi.fr('add', {fc: d.me.fc}); await fi.wait('fr', m => m.op == 'add');
  const d6 = await device('d6', 'Dave', d.tok); d6.send('fr', {op: 'here', vis: 0});
  d6.fr('ok', {id: fi.me.id}); await d6.wait('fr', m => m.op == 'ok');
  d6.send('join', {code: code2, name: 'Dave'}); await c.wait('join', m => m.from == 'd6');
  d6.send('bye', {code: code2}); await sleep(300);
  pushed.length = 0;
  fi.send('join', {code: code2, name: 'Finn'}); await c.wait('join', m => m.from == 'f1');
  ok(!(await waitPush('dave', 1200)), 'Dave just left that game: Finn going in sends him nothing that invites him back into it');
  d6.ws.close(); await sleep(200);
  /* in a game: nothing rings, on any device, even with that page in the background (owner msg 135) */
  for (const where of ['alone with AI', 'with others']) {
    const g = await device('dg' + where.length, 'Dave', d.tok); await sleep(20500); pushed.length = 0;
    if (where == 'alone with AI') g.fr('here', {st: 'solo'});
    else { g.send('host', {key: 'keyD-123456'}); const cd = (await g.wait('code')).code; g.send('lob', {code: cd, key: 'keyD-123456', ph: 'night', P: [{id: 'dg', name: 'Dave'}], cfg: {ppl: 4, cap: 4, mon: 1}}) }
    g.send('fr', {op: 'here', vis: 0, ...(where == 'alone with AI' ? {st: 'solo'} : {})}); await sleep(200);
    a.clear(); a.fr('inv', {id: d.me.id, code}); const r = await a.wait('fr', m => m.op == 'inv' && (m.ok || m.err));
    ok(r && r.ok && !(await waitPush('dave', 1500)), 'playing ' + where + ': an invite does not ring his phone ' + JSON.stringify(r));
    g.ws.close(); await sleep(400);
  }
  /* turned off */
  const d4 = await device('d4', 'Dave', d.tok); d4.fr('np', {np: {inv: 0}}); await d4.wait('fr', m => m.op == 'np'); d4.ws.close(); await sleep(300);
  await sleep(20500);   // past the "not twice in a row" limit
  a.fr('inv', {id: d.me.id, code}); await a.wait('fr', m => m.op == 'inv' && (m.ok || m.err));
  ok(!(await waitPush('dave', 1000)), 'with "Friend invites me" off, no invite push');

  /* ---- offline ---- */
  b.clear(); a.ws.close(); a3.ws.close();
  ok(!!(await b.wait('fr', m => m.op == 'up' && m.f.id == a.me.id && m.f.st == 'off')), 'Ada closing the game: Bram sees her offline');
  /* back after a while away: her friends who are away get "Ada is online"; a quick reload says nothing */
  pushed.length = 0; await sleep(1700);
  const a5 = await device('a5', 'Ada', a.tok);
  p = await waitPush('dave', 3000); msg = p && decrypt(p.body, subD);
  ok(msg && msg.k == 'on' && msg.n == 'Ada', 'Dave, away, gets "Ada is online" when she comes back after a while: ' + JSON.stringify(msg));
  a5.ws.close(); await sleep(150); const a6 = await device('a6', 'Ada', a.tok);
  ok(!(await waitPush('dave', 1200)), 'and nothing when she reloads the game a moment later');
  a6.ws.close(); await sleep(200);
  /* ---- one night at a time (owner msg 149): the newest device plays, the other is told, and can take it back ---- */
  {
    const n1 = await device('n1', 'Nora'), n2 = await device('n2', 'Nora', n1.tok), other = m => m.op == 'play' && m.other;
    const told = (x, ms = 1500) => x.wait('acct', other, ms).catch(() => null), quiet = async (x, ms = 500) => { await sleep(ms); return !x.got.some(m => m.t == 'acct' && other(m)) };
    n1.send('acct', {op: 'play', tok: n1.tok, on: 1}); ok(await quiet(n1) && await quiet(n2, 0), 'a night on one device: nobody is told anything');
    n2.send('acct', {op: 'play', tok: n1.tok, on: 1}); ok(!!(await told(n1)) && await quiet(n2), 'a night on a second device: the first is told, the newest plays on');
    n1.send('acct', {op: 'play', tok: n1.tok, on: 1}); ok(!!(await told(n2)) && await quiet(n1), 'taking it back: now the second one is told');
    const n3 = await device('n1', 'Nora', n1.tok); n3.send('acct', {op: 'play', tok: n1.tok, on: 1, again: 1}); ok(await quiet(n3) && await quiet(n1, 0), 'the same page with a new connection is not another device');
    n1.ws.close(); await sleep(200); n2.send('acct', {op: 'play', tok: n1.tok, on: 1, again: 1}); ok(!!(await told(n2)) && await quiet(n3), 'a lost connection that comes back never takes the night from the one playing');
    n3.send('acct', {op: 'play', tok: n1.tok, on: 0}); await sleep(100); n2.send('acct', {op: 'play', tok: n1.tok, on: 1}); ok(await quiet(n2) && await quiet(n3, 0), 'that night over: the other device plays, and nobody is asked');
    n2.ws.close(); n3.ws.close(); await sleep(200);
  }
  /* ---- a private game: all friends at once ---- */
  { const h = await device('hal', 'Hal', 'hal-token'), F = []; for (let i = 0; i < 6; i++) F.push(await device('fay' + i, 'Fay ' + i, 'fay-token-' + i));
    const [f0, f1, f2, f3, f4, f5] = F, lot = async (op, o = {}) => { h.clear(); h.fr(op, {code: hc, ...o}); return h.wait('fr', m => m.op == op) }, got = async (f, op = 'inv') => { await sleep(120); const n = f.got.filter(m => m.t == 'fr' && m.op == op && (m.inv ? m.inv.code == hc : m.code == hc)).length; f.clear(); return n };
    const sub = newSub('fay3'); f3.fr('sub', {sub: sub.json}); await f3.wait('fr', m => m.op == 'sub'); f3.ws.close();   // Fay 3: offline, with notifications
    f4.fr('blk', {id: 'uhal', v: 1}); await f4.wait('fr', m => m.op == 'blk');                                            // Fay 4 blocked Hal
    let hc = 'ZZZZ'; ok(/Join or make/.test((await lot('invall')).err || ''), 'all friends: not without a game');
    h.send('host', {key: 'keyHal-12345', lv: 'code'}); hc = (await h.wait('code')).code;
    const lob = (n, open) => h.send('lob', {code: hc, key: 'keyHal-12345', ph: 'lobby', P: [{id: 'hal', name: 'Hal'}, ...(n > 1 ? [{id: 'fay2', name: 'Fay 2'}] : [])], cfg: {ppl: 6, cap: 6, mon: 1, open, name: 'Owls'}}); lob(1);
    f2.send('join', {code: hc, name: 'Fay 2', pid: 'dfay2'}); await h.wait('join'); lob(2);                                                                           // Fay 2 is in it already
    f5.send('join', {code: hc, name: 'Fay 5', pid: 'dfay5'}); await h.wait('join', m => m.from == 'fay5'); h.send('kick', {code: hc, to: 'fay5'}); await f5.wait('kicked');   // Fay 5 was removed
    f2.fr('invall', {code: hc}); ok(/Only the host/.test((await f2.wait('fr', m => m.op == 'invall')).err || ''), 'only the host can invite all');
    h.fr('inv', {id: f0.me.id, code: hc}); await h.wait('fr', m => m.op == 'inv' && m.ok); ok(await got(f0) == 1, 'Fay 0 was invited by hand before'); for (const f of F) f.clear(); pushed.length = 0;
    const r = await lot('invall');
    ok(r.ok && r.ids.length == 33 && r.n == 32 && r.no.length == 1 && r.no[0] == f5.me.id, 'all friends at once: 36, without one who blocked the host, one here, one removed; one had an invite: ' + JSON.stringify([r.n, r.ids.length, r.no]));
    ok(await got(f1) == 1 && await got(f0) == 0 && await got(f2) == 0 && await got(f4) == 0 && await got(f5) == 0, 'the usual invite, once, only to who has none and may come in');
    const pw = await waitPush('fay3'), pm = pw && decrypt(pw.body, sub); ok(pm && pm.k == 'inv' && pm.c == hc && pm.n == 'Hal', 'the one who is offline gets it on the phone');
    const r2 = await lot('invall'); ok(r2.ok && r2.n == 0 && r2.ids.length == 33 && await got(f1) == 0, 'asked again: nobody gets it twice');
    f1.send('join', {code: hc, name: 'Fay 1', pid: 'dfay1'}); await sleep(100); f1.clear();
    ok((await lot('uninvall')).ok && await got(f0, 'uninvd') == 1 && await got(f1, 'uninvd') == 0 && await got(f4, 'uninvd') == 0, 'taken back from everybody who did not come');
    pushed.length = 0; const r3 = await lot('invall'); ok(r3.n == 32 && await got(f0) == 1 && !(await waitPush('fay3', 600)), 'and sent again, without a second ring on the phone');
    f0.ws.close(); const sub0 = newSub('fay0'), f0b = await device('fay0', 'Fay 0', 'fay-token-0'); f0b.fr('sub', {sub: sub0.json}); await f0b.wait('fr', m => m.op == 'sub'); f0b.ws.close(); await sleep(150);
    await lot('uninvall'); pushed.length = 0; await lot('invall'); ok(!!(await waitPush('fay0')), 'who had only a card before and has the game closed now does get a notification');
    h.clear(); h.fr('inv', {id: f5.me.id, code: 'ZZZZ'}); const bad = await h.wait('fr', m => m.op == 'inv'); ok(bad.err && bad.id == f5.me.id, 'an invite that cannot be sent says whose it was');
    await lot('invall'); ok(/a lot of invites/.test((await lot('invall')).err || ''), 'five lots in ten minutes, no more');
    for (const f of [h, ...F]) f.ws.close(); await sleep(200) }
  /* remove */
  b.fr('rm', {id: c.me.id}); ok(!!(await c.wait('fr', m => m.op == 'gone' && m.id == b.me.id)), 'Bram removes Cleo: she hears it');
} catch (e) { console.error(e); fails++ }
srv.kill(); ps.close();
if (fails) { console.error(fails + ' failed\n' + slog.split('\n').slice(-30).join('\n')); process.exit(1) }
console.log('social ok');
process.exit(0);
