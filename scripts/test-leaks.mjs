// A long session in one page must not pile anything up (freeze/memory): several nights in a row, both roles, through
// every way out of the results (Play again, Change settings, Main menu), the settings, the play screen and the
// character screen, with the whole game loop drawing. At the same point of each round (the main menu, where the world is the menu's own and
// built afresh) it counts live WebGL objects per kind (created minus deleted), live Web Audio nodes, running
// intervals and pending timeouts, event listeners, DOM nodes and the JS heap after a full GC (scripts/lib-leak.mjs).
// After the first round (first-time things: shaders, caches, the audio graph) every count must stay flat.
// Usage: node scripts/test-leaks.mjs [rounds=4]      (one headless browser; a few minutes per round)
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {leakInit, leakCdp, leakCounts} from './lib-leak.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const ROUNDS = +(process.argv[2] || 4), PLAY = +(process.env.PLAY || 150);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', '--in-process-gpu']});
let fail = 0;
const bad = m => { console.log('FAIL', m); fail++ };
try {
  const p = await b.newPage({viewport: {width: 480, height: 300}});
  const errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.error('pageerror', e.message, e.stack) });
  p.on('console', m => { if (m.type() == 'error') { errs.push(m.text()); console.error('console', m.text()) } });
  p.on('crash', () => console.error('page crashed (out of memory on this machine?)'));
  await leakInit(p);
  /* low quality keeps the headless renderer small; S.tut: no first-night controls dialog */
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', JSON.stringify('low')) });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 120000});
  await p.evaluate(() => window.__ready);
  const cd = await leakCdp(p);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`Q=QUAL.low;S.warn=1;S.tut=1;0`);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
  /* what piles up inside the game, for the log */
  const X = `JSON.stringify({blood:G.blood.length,gibs:G.gibs.length,parts:FX.parts.length,lights:FX.lights.length,wev:WATER_EV.length,spray:SPRAY.length,kits:kitCache.size+kitCacheC.size,hist:$('hl').getElementsByTagName('*').length})`;
  const frames = async (n, every = 5) => { for (let k = 0; k < n; k += 30) await E(`for(let i=0;i<30;i++){if(i%${every}==0)tick(1/30);else{T0+=1/30;logic(1/30)}}0`) };
  const role = r => E(`SET.role='${r}';SET.soloWho='${r}'=='m'?'me':'ai';0`);
  const night = async (tag, start) => {
    await start();
    for (let i = 0; i < 80 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
    if (await E('G.phase') != 'play') bad(tag + ': no night (' + await E('G.phase') + ')');
    await frames(PLAY);
    /* dawn, the sunrise (skipped with its button, as a player can) and the results */
    await E(`G.t=G.len-.05;0`);
    for (let i = 0; i < 300 && !await E('G.winner||G.phase=="rise"||G.phase=="res"'); i++) await E(`T0+=1/30;logic(1/30);0`);
    await E(`G.endAt=performance.now()-6000;0`);
    for (let i = 0; i < 200 && await E('G.phase') != 'res'; i++) { if (await E(`!$('bSkip').hidden`)) await E(`$('bSkip').click()`); await E(`tick(1/30);0`) }
    if (await E('G.phase') != 'res') bad(tag + ': no results (' + await E('G.phase') + ')');
    await frames(30, 3);
    console.log(tag, sec(), 'night over', await E(X));
  };
  const rounds = [];
  for (let r = 0; r < ROUNDS; r++) {
    const A = r % 2 ? 'm' : 'h', B = r % 2 ? 'h' : 'm';
    /* from the menu: Play, host a night alone, Go */
    await night(`round ${r} night 1 (${A})`, async () => { await role(A); await E(`openPlay();hostGame(1);0`); await frames(15, 3); await E(`$('bGo').click()`) });
    /* the second night: Play again on even rounds, Change settings then Go on odd ones */
    await night(`round ${r} night 2 (${B})`, async () => {
      await role(B);
      if (r % 2 == 0) await E(`$('bAgain').click()`);
      else { await E(`$('bLobby').click()`); await frames(15, 3); await E(`$('bGo').click()`) }
    });
    /* Main menu, then every settings tab, the history of nights and the play screen, and back */
    await E(`$('bMenu').click()`); await frames(30, 3);
    await E(`for(const t of SETTABS)openSet(t[0]);closeSet();openHist();$('hb').click();playView('join');show('menu');0`);
    await frames(30, 3);
    /* and the character screen (its tabs, the portrait), and back */
    await E(`for(const t of Object.keys(TAB_CAM))openCust(t);0`); await frames(30, 3); await E(`closeCust();0`);
    await frames(30, 3);
    /* the list of earlier nights grows by design (up to 40 nights, a button each): it is emptied before counting */
    await E(`store.del('hist');$('hl').textContent='';0`);
    const c = await leakCounts(p, cd, X);
    /* the worn-kit caches fill up by design (24 looks each, 14-kit): the meshes they hold are left out of the WebGL
       count, so what is counted is what they dropped and did not free */
    const kv = JSON.parse(await E(`JSON.stringify((()=>{let v=0,b=0;for(const m of[...kitCache.values(),...kitCacheC.values()])if(m.va){v++;b+=(VAOBUF.get(m.va)||[]).length}return{v,b}})())`));
    c.gl.VertexArray -= kv.v; c.gl.Buffer -= kv.b;
    rounds.push(c);
    console.log(`round ${r} menu`, sec(), JSON.stringify(c));
  }
  /* round 0 builds the first-time things; from round 1 on nothing may grow */
  const a = rounds[1], z = rounds[rounds.length - 1];
  if (rounds.length < 3) bad('need at least 3 rounds');
  else {
    for (const k of new Set([...Object.keys(a.gl), ...Object.keys(z.gl)])) if ((z.gl[k] || 0) > (a.gl[k] || 0)) bad(`WebGL ${k}: ${a.gl[k] || 0} -> ${z.gl[k] || 0}`);
    if (z.iv > a.iv) bad(`intervals ${a.iv} -> ${z.iv}`);
    if (z.to > a.to + 8) bad(`pending timeouts ${a.to} -> ${z.to}`);
    if (z.listeners > a.listeners) bad(`event listeners ${a.listeners} -> ${z.listeners}`);
    if (z.nodes > a.nodes + 30) bad(`DOM nodes ${a.nodes} -> ${z.nodes}`);
    if (z.au > a.au + 24) bad(`audio nodes ${a.au} -> ${z.au}`);
    if (z.heapMB > a.heapMB + 12) bad(`JS heap ${a.heapMB} -> ${z.heapMB} MB`);
    if (z.docs > 1) bad(`documents ${z.docs}`);
  }
  if (errs.length) bad('page errors: ' + [...new Set(errs)].slice(0, 5).join(' | '));
} finally { await b.close() }
if (fail) { console.log(fail + ' problem(s)'); process.exit(1) }
console.log('leaks ok');
