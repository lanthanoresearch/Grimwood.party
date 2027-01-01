// The map at the end of an online night, on a phone, by real touches (owner message 363: "make sure that you can use the map at the
// end of the game. On phones, it's still not working"). The other tests of the end build a night played alone, which has no chat
// buttons, and nobody reads How to play in them; so they never saw what lay over the results. This one runs the game's own server
// and frame loop, lets a hosted night end by itself with a finger on the stick and How to play open, and then, whichever way the
// phone is held: what is seen is what a finger meets; one finger moves the map, two bring it nearer (the second one on the list),
// the plain buttons work, the list scrolls, a lost finger spoils nothing, a name goes there and the view turns, and the way on answers.
// Usage: node scripts/test-end-online.mjs [folder for pictures]   (needs the build and the server's npm install; ROOT=another copy's folder; SIZES=390x664,844x390)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {END_SCENE} from './lib-end-night.mjs';
const {chromium} = createRequire(import.meta.url)('playwright'), root = resolve(new URL('..', import.meta.url).pathname), game = resolve(process.env.ROOT || root), out = process.argv[2];
if (out) mkdirSync(out, {recursive: true});
const wait = ms => new Promise(r => setTimeout(r, ms)), port = 20000 + Math.floor(Math.random() * 20000), t0 = Date.now();
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(3), c ? 'ok  ' : 'FAIL', t) };
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: game, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-end-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d); for (let i = 0; i < 100 && !log.includes('server on'); i++) await wait(100);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--autoplay-policy=no-user-gesture-required']});
const p = await (await b.newContext({viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block'})).newPage(), errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => /over the results/.test(m.text()) && console.log('    ' + m.text())); const E = s => p.evaluate(s => window.__E(s), s);
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
await p.goto(`http://127.0.0.1:${port}/`, {timeout: 90000}); await p.waitForFunction(() => window.__E, null, {timeout: 90000}); await p.evaluate(() => window.__ready);
const until = async (s, n = 150) => { for (let i = 0; i < n; i++) { if (await E(s)) return true; await wait(100) } return false };
const c = await p.context().newCDPSession(p), T = (type, ...P) => c.send('Input.dispatchTouchEvent', {type, touchPoints: P.map(([x, y], id) => ({x, y, id}))});
const at = async s => JSON.parse(await E(`(()=>{const r=${s}.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2,r.width,r.height])})()`));
const tap = async (x, y) => { await T('touchStart', [x, y]); await wait(40); await T('touchEnd') }, tapOn = async s => { const r = await at(s); await tap(r[0], r[1]) };
const swipe = async (x, y, dx, dy, x2) => { const q = x2 ? [[x2, y]] : []; await T('touchStart', [x, y]); for (let i = 1; i <= 8; i++) { await T('touchMove', [x + dx * i / 8, y + dy * i / 8]); await wait(16) } await T('touchEnd'); await wait(350) };
/* a game with a code, by the game's own way; the woods are not drawn (that has nothing to do with it) */
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await until(`Net.kind=='online'`); await E(`S.tut=1;SET.max=9;SET.mon=1;hostGame(false,false);0`); ok(await until(`!!LB.code`), 'an online game with a code');
await E(`if(LB.stage)$('bStage').click();0`); await wait(300); await E(`startNight();0`); await until(`G.phase=='cut'`);
for (let i = 0; i < 60 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
await E(END_SCENE); await E(`G.howNext=0;__end.make({});TOUCH=true;DEV='touch';renderScene=()=>{};buildTouch();$('touch').hidden=false;running=true;last=performance.now();requestAnimationFrame(frame);0`);
await T('touchStart', [170, 270]); await T('touchMove', [180, 240]); await E(`openHow(0);G.t=G.len+1;0`);
ok(await until(`G.phase=='rise'`, 300), 'the night ends by itself'); await wait(1500); await E(`RISE.t=max(RISE.t,RISEL-2);0`);
ok(await until(`G.phase=='res'&&!$('end').hidden&&!!EN.V`, 300), 'the results open'); await T('touchEnd');
ok(await E(`$('how').hidden`), 'How to play, open as the night ended, does not lie over them'); await E(`$('how').hidden=true;0`);
ok(await until(`!$('chDock').hidden&&$('end').contains($('chDock'))`, 30), 'with the chat buttons of an online game');   // (they come with their own tick, a moment after the results)
const V = async () => JSON.parse(await E(`JSON.stringify([EN.V.k/EN.V0.k,EN.V.X(0),EN.V.Y(0),$('tbl').scrollTop,EN.mode])`));
/* what a finger meets: every button, the first name, and all over the map */
const hits = () => E(`(()=>{const o=[],P=(x,y)=>document.elementFromPoint(x,y),n=e=>e?e.id||e.className:'none';
  for(const b of [...document.querySelectorAll('#end button')]){if(!b.getClientRects().length||b.closest('#tbl'))continue;const r=b.getBoundingClientRect(),e=P(r.x+r.width/2,r.y+r.height/2);if(!b.contains(e))o.push((b.id||b.textContent)+' under '+n(e));if(r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1)o.push(b.id+' off the screen')}
  if(EN.mode=='map'){const r=document.querySelector('#tbl .rw').getBoundingClientRect(),e=P(r.x+40,r.y+r.height/2);if(!e||!e.closest('#tbl'))o.push('the first name under '+n(e));const F=EN.V.F;for(const u of [.1,.35,.6])for(const v of [.3,.5,.7]){const e=P(F.x+F.w*u,F.y+F.h*v);if(!$('enS').contains(e))o.push('the map under '+n(e))}}
  return [...new Set(o)].join(', ')})()`);
let first = 1;
for (const [w, h] of process.env.SIZES ? process.env.SIZES.split(',').map(s => s.split('x').map(Number)) : [[844, 390], [667, 331], [390, 664], [360, 640], [412, 892]]) {
  const S = w + 'x' + h + ': '; await p.setViewportSize({width: w, height: h}); if (!first) await until(`EN.V.W==${w}&&EN.V.H==${h}`, 30); first = 0; await wait(400);
  if (out) { await until(`NMAP.land==2&&$('enM').inkV===EN.V`, 200); await wait(300); await p.screenshot({path: `${out}/${w}x${h}-map.png`}) }
  const H = await hits(); ok(!H, S + 'what is seen is what a finger meets' + (H ? ' (' + H + ')' : ''));
  const F = JSON.parse(await E('JSON.stringify(EN.V.F)')), cx = F.x + F.w * .45, cy = F.y + F.h * .5; let v0 = await V(), v;
  /* closer first (the whole night does not move much), by the button and by click alone */
  if (await E(`!!$('enQi')`)) { await tapOn(`$('enQi')`); await wait(500); v = await V(); ok(v[0] > v0[0] * 1.4, S + 'the button brings it closer: ' + v[0].toFixed(2)); await tapOn(`$('enQo')`); await wait(500); ok((await V())[0] < v[0] * .7, S + 'and further') } else ok(0, S + 'there is a button to bring it closer');
  await E(`endWhole();0`); v0 = await V();
  await T('touchStart', [cx - 20, cy], [cx + 20, cy]); for (let i = 1; i <= 6; i++) { await T('touchMove', [cx - 20 - i * 6, cy], [cx + 20 + i * 6, cy]); await wait(16) } await T('touchEnd'); await wait(100); v = await V(); ok(v[0] > v0[0] * 1.8, S + 'two fingers bring it nearer: ' + v[0].toFixed(2));
  v0 = v; await swipe(cx, cy, -60, -40); v = await V(); ok(Math.abs(v[1] - v0[1] + 60) < 12 && Math.abs(v[2] - v0[2] + 40) < 12, S + `one finger moves it with it: ${(v[1] - v0[1]).toFixed(0)}, ${(v[2] - v0[2]).toFixed(0)}`);
  /* a finger that never came up (its lift got lost) */
  await E(`endWhole();endZoom(2,${cx},${cy});0`); v0 = await V();
  await E(`{const e=document.elementFromPoint(${cx},${cy}+20);e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:90,pointerType:'touch',isPrimary:true,buttons:1,clientX:${cx},clientY:${cy}+20}))}0`);
  await swipe(cx, cy, -50, 0); v = await V(); ok(Math.abs(v[0] / v0[0] - 1) < .02 && Math.abs(v[1] - v0[1] + 50) < 12, S + `a lost finger does not make a pinch of the next drag: x${(v[0] / v0[0]).toFixed(2)}, ${(v[1] - v0[1]).toFixed(0)}`); await E(`EN.pts.clear();EN.g=null;EH.on=0;0`);
  /* the second finger beside the map, on the list */
  await E(`endWhole();0`); const L = await at(`$('tbl')`); v0 = await V(); { const y2 = h > w ? Math.min(L[1], F.y + F.h + 40) : cy, x2 = h > w ? cx : L[0], u = h > w ? [0, -1] : [-1, 0];
    await T('touchStart', [cx, cy]); await wait(40); await T('touchStart', [cx, cy], [x2, y2]); for (let i = 1; i <= 6; i++) { await T('touchMove', [cx + u[0] * i * 12, cy + u[1] * i * 12], [x2, y2]); await wait(16) } await T('touchEnd'); await wait(500); v = await V(); ok(v[0] > v0[0] * 1.08 && v[4] == 'map', S + 'the second finger may lie beside the map: ' + v[0].toFixed(2)) }
  await E(`endWhole();$('tbl').scrollTop=0;0`); await swipe(L[0] - 30, L[1] + L[3] * .3, 0, -Math.min(120, L[3] * .55)); v = await V(); ok(v[3] > 25 && v[4] == 'map', S + 'the list scrolls: ' + v[3]); await E(`$('tbl').scrollTop=0;0`);
  /* a name, the view round them, and back */
  await wait(700); const r = await at(`document.querySelector('#tbl .rw')`); await tap(r[0] - r[2] / 4, r[1]); ok(await until(`EN.mode=='look'`, 200), S + 'a name goes to them'); await wait(200);
  const G = await hits(); ok(!G, S + 'there too every button can be hit' + (G ? ' (' + G + ')' : '')); const y0 = await E('OC.yT'); await swipe(w * .5, h * .4, -90, 0); ok(Math.abs(await E('OC.yT') - y0) > .15, S + 'and a finger turns the view');
  if (out && w == 667) await p.screenshot({path: `${out}/${w}x${h}-look.png`});
  await tapOn(`$('enB')`); ok(await until(`EN.mode=='map'`, 200), S + 'the Map button goes back'); await wait(500); if (await E(`EN.mode!='map'`)) await E(`endHome();0`);
}
await tapOn(`$('bMenu')`); ok(await until(`DLG.on`, 30), 'Leave game asks'); await E(`dlgCancel();0`); await wait(500);
await tapOn(`$('bLobby')`); ok(await until(`$('end').hidden&&!$('lobby').hidden`, 60), 'and the lobby opens');
if (errs.length) { bad++; console.log(errs.slice(0, 4).join('\n')) } console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); await b.close(); srv.kill(); process.exit(bad ? 1 : 0);
