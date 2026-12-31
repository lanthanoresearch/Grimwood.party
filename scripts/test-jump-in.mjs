// Somebody new presses Play and wants to be in the public game (owner message 372), on the real server: how many presses
// from the first screen to the woods, on a phone with nobody else there, and on a computer with a night under way; what
// the card says is what they get; the tips of a first night for whoever comes in late; and the next game by itself.
// Usage: node scripts/test-jump-in.mjs [out=dir]     Needs: node scripts/build.mjs; cd server && npm install
import {navBoot} from './lib-nav.mjs';
import {mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const out = (process.argv.find(a => a.startsWith('out=')) || '').slice(4), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, t, x) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++ };
const root = resolve(new URL('..', import.meta.url).pathname), port = 20000 + Math.floor(Math.random() * 20000), dir = mkdtempSync(join(tmpdir(), 'gw-ji-'));
for (const f of readdirSync(root)) if (f != 'index.html' && f != '.git') symlinkSync(join(root, f), join(dir, f)); writeFileSync(join(dir, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('await buildAssets(tick)', 'await 0'));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: dir, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-jd-'))}, stdio: ['ignore', 'pipe', 'pipe']}); let sl = ''; srv.stdout.on('data', d => sl += d); srv.stderr.on('data', d => sl += d); for (let i = 0; i < 100 && !sl.includes('server on'); i++) await sleep(100);
const DRIVE = `window.__toasts=[];window.__said=[];{const t0=toast;toast=(t,s)=>{__toasts.push(String(t));return t0(t,s)};const s0=say;say=(t,s)=>{__said.push(String(t));return s0(t,s)}};(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);T0+=.05;logic(.05);specHud();coach.tick(.01)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})();0`;
const until = async (g, x, what, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await g.E(x).catch(() => 0)) { ok(true, what); return true } await sleep(100) } ok(false, what, await g.E(`JSON.stringify([G.phase,pView,LB.code,$('jn').textContent,__toasts.slice(-4)])`)); return false };
let b = null;
/* a new page, from the age question to the game: the presses are counted */
async function comes(name, o, shot) {
  const g = await navBoot({...o, warned: false, url: `http://127.0.0.1:${port}/`, browser: b}); b = b || g.b; g.p.setDefaultTimeout(12000); await g.E(DRIVE); let n = 0;
  const press = async s => { n++; o.touch ? await g.p.locator(s).first().tap() : await g.p.locator(s).first().click(); await sleep(150) }, pic = async t => { if (out) await g.shot(shot + '-' + t, out) };
  await press('#wY'); n = 0;   // (asked once, ever)
  await until(g, `Net.kind=='online'&&!!Net.who`, name + ': online'); await press('#bPlay'); await sleep(300); await pic('play');
  const card = await g.E(`$('cPub').innerText`); await press('#cPub'); await pic('role'); const t = Date.now(); await press('#pRole [data-v="h"]');
  await until(g, `(G.phase=='play'||G.phase=='cut')&&!!G.me`, name + ': in the woods'); ok(n == 3, name + ': three presses from the first screen, ' + ((Date.now() - t) / 1000).toFixed(1) + ' s after the last one');
  return {...g, card, pic};
}
try {
  const A = await comes('a phone, nobody there', {w: 390, h: 844, touch: true}, 'phone');
  ok(/Starts when you jump in/.test(A.card) && !/min left/.test(A.card) && A.card.includes(await A.E('pubTxt(pubGame(LB.pn))')), 'the card named the game they got, and said that it starts with them', A.card);
  ok(await A.E(`LB.pub&&LB.host&&G.ents.length>=5&&G.ents.filter(e=>!e.own).length>=4&&pubEndT()>=290`), 'the AI plays the others, and there is time for a whole game', await A.E(`JSON.stringify([G.ents.length,pubEndT()])`));
  await until(A, `!$('how').hidden`, 'the first night ever: how to play'); await A.pic('how'); await A.p.locator('#hwY').tap(); ok(await A.E(`coach.on==1&&!paused`), 'and the tips');
  await sleep(4500);
  const C = await comes('a computer, a night under way', {w: 1280, h: 720}, 'desk');
  ok(/1 playing/.test(C.card) && /min left/.test(C.card), 'the card says how long it still goes on, and how many are there', C.card);
  await until(C, `G.phase=='play'&&G.me.own==Net.id&&alive(G.me)`, 'straight into the night, alive'); ok(await C.E(`__said.some(t=>/You joined the night/.test(t))&&$('how').hidden`), 'told to find the others, with no page in the way', await C.E(`JSON.stringify(__said)`));
  await until(C, `coach.on==1&&!$('tip').hidden`, 'then the tips of a first night', 15000); await C.pic('tips');
  const n0 = await A.E('LB.pn'); await A.E(`G.setup.pub.end=G.t+1;0`);
  for (const [g, w] of [[A, 'the phone'], [C, 'the computer']]) await until(g, `G.phase=='res'&&!PBE.hidden&&/^Next: /.test(PBE.textContent)`, w + ': the night is over: what comes next, and when', 60000); await A.pic('next'); await C.pic('next');
  await A.E(`PB.at=performance.now()+800;0`); for (const [g, w] of [[A, 'the phone'], [C, 'the computer']]) await until(g, `(G.phase=='cut'||G.phase=='play')&&G.setup.pub&&G.setup.pub.n>${n0}`, w + ': the next one, by itself', 60000);
  const errs = [A, C].flatMap(g => g.errs).filter(e => !/WebSocket|ERR_|favicon/.test(e)); ok(!errs.length, 'no page errors', errs); await b.close();
} catch (e) { ok(false, 'the test ran: ' + e.message.slice(0, 300)) }
srv.kill(); rmSync(dir, {recursive: true, force: true}); if (/error/i.test(sl)) ok(false, 'the server had no errors', sl.split('\n').filter(l => /error/i.test(l)).slice(0, 3));
console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
