// Escape, live: server/server.js on a random port and two real browsers, a host and someone who joined on a phone.
//   - how hard it is stands in the title of the game for the one who joins, and in the list of open games
//   - nobody is told where the flares are; the host finds a place and tells: the words come on the other's phone
//   - the one who gets there first is out and has won, and watches; the night goes on for the host, also when the host
//     is the last one; when they are out too it is over, and both read the same results
// Usage: node scripts/test-escape-live.mjs [outDir]   (after node scripts/build.mjs; cd server && npm install)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const SLOW = +process.env.SLOW || 1;   // SLOW=4 on a very busy machine: every wait is that much longer
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-escape-live'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {GW_HOST_SILENT: 180000, ...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-el-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const DESK = {viewport: {width: 1280, height: 720}}, PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
/* the logic runs by hand (no frame loop under __T); bells are counted (modeTone) */
const DRIVE = `(function drive(){const t=performance.now();if(!window.__away)PB.used=t;try{if(G.phase=='rise'){capHide();resScene(G.R,false)}else if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
const SPY = `window.__tones=[];{const t0=modeTone;modeTone=(k,v)=>{__tones.push(k);t0(k,v)}}{const t0=toast;toast=(t,...a)=>{(window.__toasts=window.__toasts||[]).push(String(t));return t0(t,...a)}}`;
async function player(name, ctxOpt = DESK) {
  const ctx = await b.newContext(ctxOpt), p = await ctx.newPage(); p.setDefaultTimeout(60000 * SLOW);
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|AudioContext/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.goto(url, {timeout: 180000 * SLOW});
  await p.waitForFunction(() => window.__E, null, {timeout: 180000 * SLOW});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;${SPY}`); await E(DRIVE);
  const until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms * SLOW) { try { if (await E(expr)) return true } catch (e) {} await p.waitForTimeout(150) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,in:LB.in,kind:Net.kind,jn:$('jn')&&$('jn').textContent,toasts:(window.__toasts||[]).slice(-4),screens:['menu','play','lobby','end','dlg'].filter(i=>$(i)&&!$(i).hidden)})`)) } catch (e) {} throw new Error('stopped at: ' + what) };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'online and signed in', 60000);
  return {p, E, until, name};
}
const shot = async (P, n) => { await sleep(400); try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 60000}); log('shot', n) } catch (e) { log('shot failed', n, e.message.split('\n')[0]) } };
const close = async (...Ps) => { for (const P of Ps) try { await P.p.context().close() } catch (e) {} };

/* stand so far from a place, facing it (the host moves people; on the host's page) */
const by = (name, i, d) => `{const h=hunters().find(h=>h.name=='${name}'),F=curStage().T[${i}].p,r=hypot(F[0],F[2]),k=1-${d}/r;h.pos=[F[0]*k,terrainH(F[0]*k,F[2]*k),F[2]*k];h.vel=[0,0,0];if(h===G.me){const y=IN.yaw=h.yaw=h.look=atan2(F[0],F[2]);IN.pitch=.05;CAMV.D=[sin(y),.05,cos(y)];CAMV.pos=[h.pos[0]-3*sin(y),h.pos[1]+1.7,h.pos[2]-3*cos(y)]}}0`;   // (the camera too: nothing draws here, and a host that draws for long on a busy machine loses the game to the other)
try {
  const A = await player('Fay'), B = await player('Gus', PHONE);
  await A.E(`SET.open=true;SET.max=3;SET.fill=false;SET.who='ai';hostGame(0);modePick('reach');levelPick(2)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&!$('lobby').hidden`, 'Fay has an Escape game, Difficult'); const code = await A.E('LB.code');
  await B.E(`openPlay();playView('open')`); await B.until(`/Escape · Difficult/.test($('olist').textContent)`, 'Gus sees how hard it is in the open games'); await shot(B, '01-open-list-phone');
  await B.E(`playView('join');joinCode('${code}')`); await B.until(`LB.in&&!$('lobby').hidden&&/Difficult/.test($('lKind').textContent)&&$('sLv').querySelector('[aria-pressed=true],.on').dataset.v==2`, 'and in the game he joined'); await shot(B, '02-lobby-phone');
  await A.until(`LB.players.length==2`, 'both are there'); await A.E(`$('bGo').click()`);
  for (const P of [A, B]) await P.until(`G.phase=='play'&&!!G.me&&!!curStage()`, P.name + ' is in the woods', 90000);
  await A.E(`for(const m of monsters()){m.ai=null;m.pos=[0,terrainH(0,0),0]}paused=false;0`);
  ok(await A.E(`SET.opt.far==2&&curStage().hid&&seenTasks(curStage(),G.me).length==0`) && await B.E(`curStage().hid&&seenTasks(curStage(),G.me).length==0&&lvTxt({lv:levelOf(G.setup)})=='Difficult'`), 'neither knows a place');
  /* the host finds one and tells */
  await A.E(by('Fay', 0, 60)); await A.until(`flKnows(G.me,0)`, 'Fay sees the glow'); ok(!await B.E('flKnows(G.me,0)'), 'Gus does not know yet');
  await A.E('fnTell();0'); await B.until(`flKnows(G.me,0)&&FN.unread==1`, 'she tells: Gus has it on his phone'); ok(await B.E(`!modeNote.n||!/Flares/.test(modeNote.n.t||modeNote.n.s||'')`), '  and not across his screen');
  await B.E(`paused=false;fnButton();for(let i=0;i<4;i++)tick(1/20);0`); await shot(B, '03-told-phone'); await B.E(`$('fnT').click();0`); await sleep(1500); await B.E(`for(let i=0;i<40;i++){PH.last=performance.now()-50;phFrame(performance.now())}tick(1/20);0`); ok(await B.E(`/^Fay: Flares to the /.test($('fnM').textContent)`), '  in her words: ' + await B.E(`$('fnM').textContent`)); await shot(B, '04-finder-phone');
  /* he gets there first */
  await A.E(by('Gus', 0, 2)); await B.until(`!!G.me.out`, 'Gus is there: out'); await sleep(6000); await B.E(`for(let i=0;i<4;i++)tick(1/20);0`); await shot(B, '05-made-it-phone');
  ok(await A.E(`G.phase=='play'&&!G.winner&&!G.me.out`) && await B.E(`G.phase=='play'&&!G.winner`), 'the night goes on for Fay'); await sleep(20000); ok(await A.E(`G.phase=='play'&&!G.winner`) && await B.E(`G.phase=='play'&&!G.winner`), '  and still does twenty seconds later'); await A.E(`tick(1/20);0`); await shot(A, '06-host-goes-on');
  await A.E(by('Fay', 1, 2)); await A.until(`!!G.me.out`, 'Fay finds another place: out too');
  for (const P of [A, B]) await P.until(`G.winner=='h'||G.phase=='res'`, P.name + ': over, and won', 60000);
  for (const P of [A, B]) { await P.until(`G.phase=='res'`, P.name + ' reads the results', 90000); await shot(P, '07-results-' + P.name) }
  const R = P => P.E(`$('end').textContent.replace(/\\s+/g,' ')`); const a = await R(A), c = await R(B); ok([a, c].every(t => /Fay/.test(t) && /Gus/.test(t)), 'the results have both: ' + a.slice(0, 220));
} catch (e) { fails++; log('FAIL exception', e.stack || e) }
for (const e of errs) { fails++; log('FAIL', e) }
await b.close(); srv.kill(); log(fails ? fails + ' failed' : 'escape live ok'); process.exit(fails ? 1 : 0);
