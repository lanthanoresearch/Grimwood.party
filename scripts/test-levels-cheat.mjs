// Levels, on the real server, with somebody who makes things up (no browser): nights nobody else was in count as alone, a night is
// played with others only when the server saw them together, a host speaks once a night and only for who really was in it, and the
// lobby gets the server's totals, not what a page says of itself.
// Usage: node scripts/test-levels-cheat.mjs   (two minutes: the server takes one night a minute). Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path'; import {tmpdir} from 'node:os'; import {createRequire} from 'node:module';
const root = resolve(new URL('..', import.meta.url).pathname), WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-lvc-')), J = JSON.stringify;
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c ? '' : ' ' + J(x))); if (!c) fails++ }, sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'inherit']});
await new Promise(r => srv.stdout.on('data', d => /server on/.test(d) && r()));
async function who(id, name) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = []; await new Promise(r => ws.on('open', r)); ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {id, ws, send: (t, o = {}) => ws.send(J({t, from: id, ...o})), wait: async (t, f = () => true) => { for (let i = 0; i < 200; i++) { const m = got.find(m => m.t == t && f(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(15) } return null }};
  c.send('ping', {c: 1}); await c.wait('pong'); c.send('acct', {op: 'hello', name}); const m = await c.wait('acct', m => m.op == 'hello'); c.me = m.me; c.tok = m.tok;
  c.stat = async d => { c.send('acct', {op: 'stat', tok: c.tok, d}); return (await c.wait('acct', m => m.op == 'stat')).me.st };
  return c;
}
const rl = async id => { await sleep(900); return JSON.parse(readFileSync(join(DATA, 'accounts.json'), 'utf8')).byId[id].rl };
const WON = {n: 1, s: 1, v: 1, a: 0, l: 1, e: 1, c: 1, mo: 'hunt', t: 900}, code = 'TEST', key = 'k'.repeat(24);
try {
  const cy = await who('cy', 'Cy'), dee = await who('dee', 'Dee'), eve = await who('eve', 'Eve'), fay = await who('fay', 'Fay');
  const lob = (o = {}) => cy.send('lob', {code, key, ph: 'lobby', P: [{id: 'cy', name: 'Cy', st: {n: 999, rl: {h: {hunt: [999, 999, 0, 999, 999]}}}}], cfg: {max: 6}, ...o});
  let s = await cy.stat({...WON, id: 'madeupnight1'}); ok(J(s.rl.h) == J({hunt: [1, 1, 1, 0, 0]}), 'a made-up night with others counts as one alone', s.rl);
  lob(); await sleep(200); dee.send('join', {code, name: 'Dee', st: {n: 999, k: 999, rl: {m: {hunt: [999, 999, 0, 999, 999]}}}});
  const j = await cy.wait('join'); ok(j && j.st.n === 0 && !Object.keys(j.st.rl.m).length, 'who joins cannot bring made-up levels', j && j.st);
  fay.send('join', {code, name: 'Fay'}); await cy.wait('join'); lob();
  const l = await dee.wait('lob'); ok(l && l.P[0].st.n === 1, 'nor can the host', l && l.P[0].st);
  cy.send('go', {code, setup: {mid: 'mrealnight00001', ents: []}}); await sleep(200);
  lob({ph: 'night', mid: 'mrealnight00001', pids: {['a' + cy.me.id]: 1, ['a' + dee.me.id]: 2, ['a' + fay.me.id]: 3, ['a' + eve.me.id]: 4}}); await sleep(200);
  s = await dee.stat({...WON, id: 'mrealnight00001'}); ok(J(s.rl.h) == J({hunt: [1, 1, 0, 1, 1]}), 'a night the server saw counts in full', s.rl);
  s = await eve.stat({...WON, id: 'mrealnight00001'}); ok(J(s.rl.h) == J({hunt: [1, 1, 1, 0, 0]}), 'not for somebody who was not there', s.rl);
  fay.send('leave', {code}); fay.ws.close(); await sleep(400);
  const L = ['mrealnight00001', 'mfake0000000002', undefined].map(id => ({...WON, v: 0, l: 0, e: 0, id}));
  for (const d of L) cy.send('cred', {code, L: [{k: 'a' + fay.me.id, d}, {k: 'a' + eve.me.id, d}]});
  let f = await rl(fay.me.id), e = await rl(eve.me.id); ok(J(f.h) == J({hunt: [1, 0, 0, 0, 0]}), 'the host speaks for who left', f); ok(e.h.hunt[0] == 1, 'but not for somebody who never was in the game', e);
  await sleep(52000);
  for (const d of L) cy.send('cred', {code, L: [{k: 'a' + fay.me.id, d}]});
  f = await rl(fay.me.id); ok(f.h.hunt[0] == 1, 'and once a night, whatever it calls it', f);
  s = await cy.stat({...WON, id: 'mrealnight00001'}); ok(s.rl.h.hunt[0] == 2 && s.rl.h.hunt[2] == 1, 'the host has the night too', s.rl);
} catch (e) { fails++; console.error(e) }
srv.kill(); await new Promise(r => srv.on('exit', r)); rmSync(DATA, {recursive: true, force: true});
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
