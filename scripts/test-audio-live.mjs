// Boots the game headlessly with sound on, checks that the lab finishes and that the menu and a night
// run the audio engine without errors. Prints what is playing.
// Usage: node scripts/test-audio-live.mjs
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 640, height: 360}});
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror', e.message) });
p.on('console', m => { if (m.type() == 'error') { errs.push('console: ' + m.text()); console.error(m.text()) } else if (process.env.LOG) console.log('>', m.text()) });
await p.addInitScript(() => { window.__T = 1; });
const t0 = Date.now();
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
console.log('booted', Date.now() - t0, 'ms');
await p.waitForFunction(() => window.__E('AU.done'), null, {timeout: 120000});
console.log('lab done', Date.now() - t0, 'ms', await E(`Object.keys(AU.raw).length+' banks'`));
await E('audioInit()');
await p.waitForTimeout(300);
console.log('ctx', await E('AU.ctx.state+" "+AU.ctx.sampleRate'), 'buffers', await E('Object.values(AU.b).reduce((s,a)=>s+a.length,0)'));
const st = () => E(`JSON.stringify({vs:AU.vs.length,em:[...AU.em.keys()].join(' '),rooms:AU.slots.map(s=>s.name+':'+s.lvl.toFixed(2)).join(' '),dens:AUE.dens.toFixed(2),hr:AU.vs.filter(v=>v.hr).length})`);
for (let i = 0; i < 20; i++) await E('draw(.05)');
console.log('menu', await st());
await E(`SET.role='h';hostGame(1)`); await E(`$('bGo').click()`);
for (let i = 0; i < 30 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
console.log('phase', await E('G.phase'));
for (let i = 0; i < 40; i++) { await E('IN.d.KeyW=1;IN.d.ShiftLeft=1;tick(.05)'); }
console.log('play', await st());
/* what the audio costs per frame: audioTick alone, timed over many calls against the frame's own inputs */
console.log('audioTick cost', await E(`(()=>{const at=audioTick;let S0=null;audioTick=(dt,S)=>{S0=S};draw(.016);audioTick=at;if(!S0)return 'no tick';const ts=[];for(let i=0;i<240;i++){S0.time+=.016;const a=performance.now();audioTick(.016,S0);ts.push(performance.now()-a)}ts.sort((a,b)=>a-b);return 'median '+ts[120].toFixed(3)+' ms, p95 '+ts[228].toFixed(3)+' ms'})()`));
await E('IN.d={}');
await E(`sfx('roar',add(G.me.pos,[20,0,0]));sfx('shot',add(G.me.pos,[3,0,0]),1,{sg:1});sfx('snap',G.me.pos,1);sfx('howl',add(G.me.pos,[300,0,0]))`);
for (let i = 0; i < 10; i++) await E('tick(.05)');
console.log('after events', await st());
await E('toMenu()'); for (let i = 0; i < 5; i++) await E('draw(.05)');
console.log('menu again', await st());
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].join('\n')); process.exit(1) }
console.log('audio live ok');
