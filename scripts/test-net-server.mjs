// Server tests for who can join and who someone is (no browser):
//   - a night whose host says every place is taken (bots count) answers 'full' at once, shows "full" in the open list
//     and lets nobody new in; the same game with empty places takes people
//   - 'join' and 'back' carry the joiner's account id, stamped by the server (a page cannot claim someone else's)
//   - a keyframe request ('kf') reaches the host only
//   - who hosts a game: the open list and a peek name the host (and its friend code), same-named games told apart,
//     and a hand-over shows the new host at once
// Usage: node scripts/test-net-server.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-nsrv-'))}, stdio: ['ignore', 'pipe', 'pipe']});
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
    async wait(t, test = () => true, ms = 3000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(20) } return null }};
  c.send('ping', {c: 1}); await c.wait('pong');
  return c;
}
const lob = (c, code, key, P, cfg, ph = 'night') => c.send('lob', {code, key, ph, P: P.map(id => ({id, name: id})), cfg: {ppl: 6, max: 6, mon: 1, len: 20, open: true, name: 'T', cap: 6, ...cfg}});
try {
  const host = await client('host1'), b = await client('b1'), c = await client('c1'), d = await client('d1');
  host.send('host', {key: 'keyH-123456'});
  const code = (await host.wait('code')).code;
  /* a night of 6 places: the host and five bots (the host's count: taken 6 of 6) */
  lob(host, code, 'keyH-123456', ['host1'], {taken: 6, full: true});
  await sleep(100);
  b.send('list'); const L = await b.wait('list'); const row = L && L.rooms.find(r => r.code == code);
  ok(row && row.full == 1 && row.taken == 6 && row.places == 6, 'the open list shows the night as full (6 of 6 places, bots count)');
  b.send('peek', {code}); const pk = await b.wait('no', m => m.code == code);
  ok(pk && pk.why == 'full', 'a peek at a full night says full at once');
  b.send('join', {code, name: 'b'}); const no = await b.wait('no', m => m.code == code);
  ok(no && no.why == 'full', 'joining a night full of bots is refused at once');
  ok(!(await host.wait('join', m => m.from == 'b1', 400)), 'and the host never hears of it');
  /* the host leaves places empty: people can come in */
  lob(host, code, 'keyH-123456', ['host1'], {taken: 3, full: false});
  await sleep(100);
  /* c has an account (made for it on hello): its join carries the account id, whatever the page says */
  c.send('acct', {op: 'hello', name: 'Cleo'}); const hi = await c.wait('acct', m => m.op == 'hello');
  ok(hi && hi.ok && hi.me && hi.me.id, 'c has an account: ' + (hi && hi.me && hi.me.id));
  c.send('join', {code, name: 'c', pid: 'dFAKE', acc: 'someone-else'});
  const j = await host.wait('join', m => m.from == 'c1');
  ok(j && j.acc == hi.me.id, 'the host sees c by its account (stamped by the server, not the page)');
  /* someone without an account cannot claim one */
  d.send('join', {code, name: 'd', acc: hi.me.id});
  const jd = await host.wait('join', m => m.from == 'd1');
  ok(jd && !jd.acc, 'a page without an account cannot pass for one');
  /* back after a reload: also carries the account */
  c.send('back', {code, pid: 'dFAKE'});
  const bk = await host.wait('back', m => m.from == 'c1');
  ok(bk && bk.acc == hi.me.id, "'back' carries the account too");
  /* a keyframe request goes to the host only */
  d.send('kf', {code, to: 'host1'});
  ok(!!(await host.wait('kf', m => m.from == 'd1')), 'a keyframe request reaches the host');
  ok(!(await c.wait('kf', () => true, 300)), 'and nobody else');
  /* friends see a full game as full (presence); the host's count says full again */
  lob(host, code, 'keyH-123456', ['host1', 'c1', 'd1'], {taken: 6, full: true});
  await sleep(100);
  const e = await client('e1'); e.send('join', {code, name: 'e'}); const ne = await e.wait('no', m => m.code == code);
  ok(ne && ne.why == 'full', 'full again: refused');
  /* who hosts a game (owner message 99): two open games with the same name are told apart by their hosts' names (and
     friend codes); after a hand-over the list and a peek show the new host at once */
  const h1 = await client('hostA'), h2 = await client('hostB'), m1 = await client('memA'), v = await client('viewer');
  for (const [c, n] of [[h1, 'Mara'], [h2, 'Kestrel'], [m1, 'Bram']]) { c.send('acct', {op: 'hello', name: n}); await c.wait('acct', m => m.op == 'hello') }
  const named = (c, code, key, P, ph = 'lobby') => c.send('lob', {code, key, ph, P, cfg: {ppl: 8, max: 8, mon: 1, len: 20, open: true, name: 'Night owls', cap: 8, mode: 'hunt'}});
  h1.send('host', {key: 'keyA-1234567'}); const cA = (await h1.wait('code')).code;
  h2.send('host', {key: 'keyB-1234567'}); const cB = (await h2.wait('code')).code;
  named(h1, cA, 'keyA-1234567', [{id: 'hostA', name: 'Mara'}]);
  named(h2, cB, 'keyB-1234567', [{id: 'hostB', name: 'Kestrel'}]);
  m1.send('join', {code: cA, name: 'Bram'}); await h1.wait('join', m => m.from == 'memA');
  named(h1, cA, 'keyA-1234567', [{id: 'hostA', name: 'Mara'}, {id: 'memA', name: 'Bram'}]);
  await sleep(100);
  v.send('list'); let VL = await v.wait('list');
  const ra = VL && VL.rooms.find(r => r.code == cA), rb = VL && VL.rooms.find(r => r.code == cB);
  ok(ra && rb && ra.name == rb.name && ra.host == 'Mara' && rb.host == 'Kestrel', 'two games named the same are told apart by their hosts: ' + (ra && ra.host) + ', ' + (rb && rb.host));
  ok(ra && /^[A-Z0-9]{6}$/.test(ra.hfc || '') && rb && rb.hfc && ra.hfc != rb.hfc, "and each carries its host's friend code (a friend is marked as one)");
  ok(ra && ra.mode == 'hunt', 'the list says the mode: ' + (ra && ra.mode));
  /* the host's own row names the host, wherever it is in the list */
  named(h1, cA, 'keyA-1234567', [{id: 'memA', name: 'Bram'}, {id: 'hostA', name: 'Mara'}]);
  await sleep(100); v.send('peek', {code: cA}); let pv = await v.wait('peek');
  ok(pv && pv.meta.host == 'Mara' && pv.meta.name == 'Night owls', 'a peek shows the name and who hosts it, from the host\'s own row');
  /* the host leaves: Bram hosts, and the list says so before Bram's page has said anything */
  const m2 = await client('memB'); m2.send('join', {code: cA, name: 'Cleo', pid: 'dMEMB22'}); await h1.wait('join', m => m.from == 'memB');   // (no account)
  h1.send('bye', {code: cA, host: 1}); const mg = await m1.wait('mig'), mg2 = await m2.wait('mig');
  ok(mg && mg.who && /^a[a-z0-9]{6,}$/i.test(mg.who.memA || '') && mg.who.memB == 'dMEMB22', 'the new host hears who everyone is, by account or device: ' + JSON.stringify(mg && mg.who));
  ok(mg2 && mg2.host == 'memA' && !mg2.who, 'and nobody else does');
  const lf = await h1.wait('left');
  ok(lf && lf.code == cA && lf.host == 'Bram' && lf.hfc, 'the host that left hears who hosts now: ' + (lf && lf.host));
  v.send('peek', {code: cA}); pv = await v.wait('peek');
  ok(pv && pv.meta.host == 'Bram' && pv.meta.hfc && pv.meta.hfc != ra.hfc, 'after a hand-over the shown host is the new one at once: ' + (pv && pv.meta.host));
  /* someone who was passed over while their page stood still, and leaves now, is not the host any more: still told */
  h1.send('join', {code: cA, name: 'Mara'}); await sleep(150); h1.send('bye', {code: cA});
  const lf2 = await h1.wait('left');
  ok(lf2 && lf2.code == cA && lf2.host == 'Bram', 'whoever leaves hears who hosts: ' + (lf2 && lf2.host));
} catch (err) { fails++; console.error(err) }
srv.kill();
console.log(fails ? fails + ' failed' : 'net server ok');
process.exit(fails ? 1 : 0);
