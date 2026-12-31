// Levels, live: whole nights with four real pages on server/server.js, and what arrives in the accounts: every night once for
// each player, with who won and the mode, whatever became of them.
//   1. Last man standing: a dead one, two alive, the monster with a third of them.   2. Hunt: one reloads on the way, one leaves early, the monster dies.
//   3. Escape: the host leaves, a guest goes on as the host; one is out, one dies, the monster's page is closed before the end.
//   4. The public game, two players.   5. A night offline before there is an account; the same night sent again, and from two tabs.
//   6. Two players change places: Survive to the morning, then Escape, each once a hunter and once the monster (light: for a busy machine).
// GW_ROOT=<folder>: the page of another version (the live one) on this server; part 5 only.
// Usage: node scripts/test-levels-live.mjs [1,2,3,4,5,6]   (the parts to run; after node scripts/build.mjs; cd server && npm install). 6 to 10 minutes.
import {createRequire} from 'node:module';
import {mkdtempSync, readFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const PARTS = (process.argv[2] || '1,2,3,4,5,6').replace(/^parts=/, '').split(',').map(Number), DATA = mkdtempSync(join(tmpdir(), 'gw-lvl-'));
if (!PARTS.length || PARTS.some(n => !(n >= 1 && n <= 6))) { console.error('which parts? like 1,2: ' + process.argv[2]); process.exit(2) }
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: process.env.GW_ROOT || root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const DESK = {viewport: {width: 960, height: 540}}, PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
/* the logic runs by hand (no frame loop under __T); window.__stop stands for a page the phone froze */
const DRIVE = `(function drive(){const t=performance.now();try{if(!window.__stop&&G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
const SPY = `{const t0=toast;toast=(t,...a)=>{(window.__toasts=window.__toasts||[]).push(String(t));return t0(t,...a)}}`;
async function player(name, ctxOpt = DESK, off = 0) {
  const ctx = await b.newContext(ctxOpt), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|AudioContext/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await ctx.addInitScript(n => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  if (off) await p.addInitScript(() => { const W = WebSocket; window.__off = 1; window.WebSocket = new Proxy(W, {construct: (T, a) => { if (window.__off) throw new Error('no line'); return new T(...a) }}) });
  await p.goto(url, {timeout: 180000});
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;${SPY}`); await E(DRIVE);
  const until = async (expr, what, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await E(expr)) return true } catch (e) {} await p.waitForTimeout(200) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,in:LB.in,kind:Net.kind,toasts:(window.__toasts||[]).slice(-4),screens:['menu','play','lobby','end','dlg','pause','fr'].filter(i=>$(i)&&!$(i).hidden)})`)) } catch (e) {} return false };
  if (!off) await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'online and signed in', 90000);
  return {p, ctx, E, until, name};
}
const ent = n => `G.ents.find(e=>e.name=='${n}')`;
/* what the server has written down for a name */
const J = JSON.stringify, acc = n => { try { return Object.values(JSON.parse(readFileSync(join(DATA, 'accounts.json'), 'utf8')).byId).find(a => a.name == n) } catch (e) { return null } };
const st = n => { const a = acc(n) || {}, s = {n: 0, g: 0, v: 0, s: 0, m: 0, k: 0, md: {}, ...a.st}, r = {h: {}, m: {}, ...a.rl}; return {n: s.n, g: s.g, v: s.v, s: s.s, m: s.m, k: s.k, md: s.md, h: r.h, mm: r.m} /* h, mm: by role and mode, [games, won, won alone, more, part] (79-levels) */ };
const same = (a, b) => J(a) == J(b);
/* the totals somebody should have; the server takes one night a minute, so there is time, and then a while longer in which nothing may be added */
const WANT = [];
const want = (n, v, what) => WANT.push([n, v, what]);
async function check(title) {
  const t = Date.now(), pick = (n, v) => Object.fromEntries(Object.keys(v).map(k => [k, st(n)[k]]));
  while (Date.now() - t < 100e3 && WANT.some(([n, v]) => !same(pick(n, v), v))) await sleep(500);
  for (const [n, v, what] of WANT) ok(same(pick(n, v), v), title + ', ' + n + ' (' + what + '): ' + J(st(n)) + (same(pick(n, v), v) ? '' : '  wanted ' + J(v)));
  WANT.length = 0;
}
const gone = (A, id) => A.E(`{const h=G.ents.find(e=>e.name=='${id}');h.killer=monsters()[0].id;h.lastMon=monsters()[0].id;killH(h,'claw',1);0}`);
const over = (...Ps) => Promise.all(Ps.map(P => P.until(`G.phase=='rise'||G.phase=='res'`, 'the night is over')));
async function night(host, others, set, mon) {
  await host.E(`Object.assign(SET,{open:false,max:5,fill:false,mon:1,len:30,wake:240,late:true,lives:1},${J(set)});if(!LB.code)hostGame(0);else{nextNight()}`);
  await host.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&!$('lobby').hidden`, 'a game'); const code = await host.E('LB.code');
  for (const P of others) { await P.E(`if(LB.code!='${code}'||G.phase!='menu'){if(LB.code=='${code}')nextNight();else{openPlay();playView('join');joinCode('${code}')}}`); await P.until(`LB.in&&!$('lobby').hidden`, 'in the lobby') }
  await host.until(`LB.players.length==${others.length + 1}`, 'everybody in the lobby');
  await host.E(`mcSet([{w:'p',p:LB.players.find(p=>p.name=='${mon}').pid,k:0}]);$('bGo').click()`);
  for (const P of [host, ...others]) await P.until(`G.phase=='play'&&!!G.me`, 'the night is on', 150000);
  ok(await host.E(`modeId()=='${set.mode}'&&${ent(mon)}.mon&&G.ents.length==${others.length + 1}`), set.mode + ' is on, ' + mon + ' the monster'); await sleep(1500);
}
try {
  const has = n => PARTS.includes(n); let A, B, C, D;
  if (has(1) || has(2) || has(3)) { A = await player('Ada'); B = await player('Bram', PHONE); C = await player('Cleo'); D = await player('Dora') }
  if (has(1)) {
    log('--- 1. Last man standing');
    await night(A, [B, C, D], {mode: 'classic', last: 1}, 'Cleo');
    await gone(A, 'Bram'); await sleep(1500);
    await A.E(`{const m=monsters()[0];m.life=0;setState(m,'dead');m.deadT=0;0}`); await over(A, B, C, D);
    want('Ada', {n: 1, g: 1, v: 1, s: 1, h: {classic: [1, 1, 0, 1, 0]}, mm: {}, md: {classic: {n: 1, v: 1}}}, 'alive as it died'); want('Dora', {n: 1, g: 1, v: 1, s: 1, h: {classic: [1, 1, 0, 1, 0]}, md: {classic: {n: 1, v: 1}}}, 'alive as it died');
    want('Bram', {n: 1, g: 1, v: 0, s: 0, h: {classic: [1, 0, 0, 0, 0]}, md: {classic: {n: 1, v: 0}}}, 'dead'); want('Cleo', {n: 1, g: 1, v: 0, m: 1, k: 1, h: {}, mm: {classic: [1, 0, 0, 0, 0]}, md: {classic: {n: 1, v: 0}}}, 'the monster, dead'); await check('Last man standing');
    ok(await A.E(`store.get('statq',[]).length`) == 0, 'nothing is left waiting on the device');
  }
  if (has(2)) {
    log('--- 2. Hunt'); const z = {}; for (const n of ['Ada', 'Bram', 'Cleo', 'Dora']) z[n] = st(n);
    const plus = (n, v, m = 0, k = 0, mo = 'hunt') => ({n: z[n].n + 1, g: z[n].g + 1, v: z[n].v + v, m: z[n].m + m, k: z[n].k + k, md: {...z[n].md, [mo]: {n: 1, v}}, h: m ? z[n].h : {...z[n].h, [mo]: [1, v, 0, v, 0]}, mm: m ? {...z[n].mm, [mo]: [1, v, 0, 0, 0]} : z[n].mm});
    await night(A, [B, C, D], {mode: 'hunt'}, 'Cleo');
    await D.E(`leaveGame()`); await A.until(`${ent('Dora')}.left`, 'Dora left early');
    await B.p.reload(); await B.p.waitForFunction(() => window.__E); await B.p.evaluate(() => window.__ready); await B.E(`S.tut=1`); await B.E(DRIVE);
    await B.until(`Net.kind=='online'&&ACCT.ready`, 'Bram is back online');
    { const code = await A.E('LB.code'); if (!await B.E(`G.phase=='play'`)) await B.E(`openPlay();playView('join');joinCode('${code}')`) }
    await B.until(`G.phase=='play'&&!!G.me`, 'Bram is back in the night'); await A.until(`!!${ent('Bram')}.own&&!${ent('Bram')}.left`, 'as himself');
    await A.E(`{const m=monsters()[0];m.life=0;setState(m,'dead');m.deadT=0;0}`); await over(A, B, C);
    want('Ada', plus('Ada', 1), 'a hunter'); want('Bram', plus('Bram', 1), 'back after a reload'); want('Cleo', plus('Cleo', 0, 1), 'the monster, dead'); want('Dora', plus('Dora', 0), 'left early'); await check('Hunt');
  }
  if (has(3)) {
    log('--- 3. Escape'); const z = {}; for (const n of ['Ada', 'Bram', 'Cleo', 'Dora']) z[n] = st(n);
    const plus = (n, v, m = 0, k = 0) => ({n: z[n].n + 1, g: z[n].g + 1, v: z[n].v + v, m: z[n].m + m, k: z[n].k + k, md: {...z[n].md, reach: {n: 1, v}}});
    await night(A, [B, C, D], {mode: 'reach'}, 'Cleo');
    await A.E(`leaveGame()`); await sleep(1000);
    let H = null; for (let i = 0; i < 100 && !H; i++) { for (const P of [B, C, D]) if (await P.E(`LB.host&&G.host`)) H = P; await sleep(300) }
    ok(H, 'the host left, ' + (H && H.name) + ' goes on as the host'); if (H == C) log('     (the monster hosts: its page stays)');
    await H.until(`${ent('Ada')}.left`, 'Ada left');
    if (H != C) { await C.p.close(); await H.until(`${ent('Cleo')}.away`, 'the monster is cut off') }
    await H.E(`escape(${ent('Bram')});0`); await sleep(800); await gone(H, 'Dora'); await over(B, D);
    want('Ada', plus('Ada', 0), 'the host who left'); want('Bram', plus('Bram', 1), 'out'); want('Dora', plus('Dora', 0), 'dead'); want('Cleo', plus('Cleo', 1 - 1, 1, 1), 'the monster, page closed before the end'); await check('Escape');
    /* her page comes up again: nothing is counted a second time */
    if (H != C) { const n = st('Cleo').n; C.p = await C.ctx.newPage(); await C.p.goto(url); await C.p.waitForFunction(() => window.__E); await C.p.waitForFunction(() => window.__E(`Net.kind=='online'&&ACCT.ready&&ME.st?1:0`), null, {timeout: 60000}).catch(() => {}); await C.p.waitForTimeout(8000); const m = await C.p.evaluate(() => window.__E(`ME.st&&ME.st.n`)); ok(st('Cleo').n == n && m == n, 'Cleo opens the game again: the night is there once ' + J([n, st('Cleo').n, m])) }
  }
  for (const P of [A, B, C, D]) if (P) await P.ctx.close();
  if (has(4)) {
    log('--- 4. the public game');
    const G1 = await player('Gail'), H1 = await player('Hugo', PHONE);
    for (const P of [G1, H1]) { await P.E(`$('bPlay').click()`); await P.until(`!$('cPub').disabled`, 'the public game'); await P.E(`$('cPub').click();$('pRole').querySelector('[data-v=h]').click()`); await P.until(`G.phase=='play'&&!!G.setup.pub&&!!G.me`, 'in it', 150000) }
    const md = await G1.E('G.setup.mode'), hs = async () => { for (const P of [G1, H1]) if (await P.E('LB.host')) return P; return G1 };
    await (await hs()).E(`for(const m of monsters())for(const h of hunters())if(h.own){h.life=100}if(modeId()=='night')G.t=pubEndT()-1;else for(const m of monsters()){m.life=0;m.state='dead'}0`);
    await over(G1, H1); for (const P of [G1, H1]) { const v = await P.E(`nightWin(G.R,G.R.me)`), s = await P.E(`G.R.P.find(p=>p.id==G.R.me).ok`); ok(v == s, md + ': ' + P.name + (v ? ' won' : ' lost')); want(P.name, {n: 1, g: 1, v, md: {[md]: {n: 1, v}}}, 'public') } await check('The public game');
    await G1.ctx.close(); await H1.ctx.close();
  }
  if (has(5)) {
    log('--- 5. without an account, sent again, two tabs');
    const E = await player('Finn', DESK, 1);
    ok(await E.E(`!ME.tok&&Net.kind!='online'`), 'no line, no account');
    await E.E(`Object.assign(SET,{max:3,fill:true,mon:1,mode:'night',len:15});openPlay();hostGame(1);0`); await E.until(`!$('lobby').hidden`, 'a game alone'); await E.E(`$('bGo').click()`); await E.until(`G.phase=='play'&&!!G.me`, 'a night alone', 150000);
    await E.E(`G.t=G.len-1;0`); await over(E); ok(await E.E(`store.get('statq',[]).length`) == 1, 'it waits on the device');
    const d = await E.E(`store.get('statq',[])[0]`), v = d.d.v;
    await E.E(`window.__off=0;0`); await E.until(`Net.kind=='online'&&ACCT.ready`, 'online now', 60000);
    const nm = await E.E('ME.name'); want(nm, {n: 1, g: 1, v, md: {night: {n: 1, v}}, h: {night: [1, v, v, 0, 0]}}, 'a night before there was an account'); await check('Offline');
    /* the answer was lost: it goes out again; a second tab has the same queue */
    const T = await E.ctx.newPage(); await T.goto(url); await T.waitForFunction(() => window.__E); await T.waitForFunction(() => window.__E(`Net.kind=='online'&&ACCT.ready?1:0`), null, {timeout: 60000}); await sleep(56000);
    const put = `store.set('statq',[${J(d)}]);statFlush.last=0;statFlush()`; await Promise.all([E.E(put), T.evaluate(s => window.__E(s), put)]);
    await E.until(`store.get('statq',[]).length==0`, 'the queue is empty again'); await sleep(1500); ok(st(nm).n == 1, 'sent again by two tabs: still once ' + J(st(nm)));
    /* what a page can make up */
    await sleep(52000); await E.E(`acct('stat',{d:{n:900,s:50,k:1e9,m:9,v:1e6,mo:'night',t:1e99,w:-5,x:'a',id:{}}})`); await sleep(2500);
    const x = st(nm); ok(x.n == 2 && x.g == 2 && x.v == v + 1 && x.v <= x.g && x.k <= 12 && same(x.mm, {night: [1, 1, 1, 0, 0]}), 'a made-up night is one night at most: ' + J(x));
  }
  if (has(6)) {
    log('--- 6. two players change places');
    const Q = await player('Quin'), R = await player('Rosa', PHONE), lead = async () => { for (const P of [Q, R]) if (await P.E('G.host&&LB.host')) return P; return Q };   // (a slow machine may hand the hosting over)
    await night(Q, [R], {mode: 'night', max: 3}, 'Rosa'); await (await lead()).E(`{const h=${ent('Quin')};h.life=100;h.sh=3;G.t=G.len-.5;0}`); await over(Q, R);
    want('Quin', {n: 1, g: 1, v: 1, h: {night: [1, 1, 0, 1, 1]}, mm: {}}, 'saw the morning, hit it three times'); want('Rosa', {n: 1, g: 1, v: 0, m: 1, h: {}, mm: {night: [1, 0, 0, 0, 0]}}, 'the monster, got nobody'); await check('Survive');
    await night(await lead() == R ? R : Q, [await lead() == R ? Q : R], {mode: 'reach', max: 3}, 'Quin'); const H = await lead(); await gone(H, 'Rosa'); await over(Q, R);
    want('Quin', {n: 2, g: 2, v: 2, m: 1, k: 1, h: {night: [1, 1, 0, 1, 1]}, mm: {reach: [1, 1, 0, 1, 1]}}, 'the monster, got everybody'); want('Rosa', {n: 2, g: 2, v: 0, h: {reach: [1, 0, 0, 0, 0]}, mm: {night: [1, 0, 0, 0, 0]}}, 'dead'); await check('Escape');
    for (const P of [Q, R]) { await sleep(500); const t = await P.E(`JSON.stringify([ME.st.rl.h,ME.st.rl.m,store.get('statq',[]).length,levelTag(lobStMine(),'h','night')])`); ok(t == J([st(P.name).h, st(P.name).mm, 0, 'New player']), P.name + ' has it on the page too: ' + t) }
    await Q.ctx.close(); await R.ctx.close();
  }
  ok(!errs.length, 'no errors in the pages' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
} catch (e) { fails++; console.error(e) }
await b.close().catch(() => {}); srv.kill();
log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
