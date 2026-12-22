// The Pale One's sound sight, drawn cheaply: the menu's woods (no night started, which a loaded test machine cannot
// draw for long), the menu monster made the Pale One and "you", and sounds made round it by hand: nothing (a still
// person is dark), a runner's steps (a wave and the runner glowing where they stand), a gunshot.
// Usage: node scripts/shots-echo-menu.mjs [outDir]
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = resolve(process.argv[2] || '.shots-echo-menu'); mkdirSync(out, {recursive: true});
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 640, height: 360}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 300000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud').forEach(x=>x.style.visibility='hidden');MF.t=1e9;MF.off=false;0`);
/* the menu monster becomes the Pale One and is "you" (echoOn: alive, the Pale One, window.__ECHO under tests) */
await E(`(()=>{const m=G.ents[0];m.mtype=1;G.me=m;window.__ECHO=1;window.__bh=madd(m.pos,[Math.sin(m.yaw||0),0,Math.cos(m.yaw||0)],14);__bh[1]=terrainH(__bh[0],__bh[2]);return 0})()`);
/* the camera behind and above it, looking where it faces */
const cam = `(()=>{const m=G.me,y=m.yaw||0,D=norm([Math.sin(y),-.18,Math.cos(y)]);CAMV.force=[add(madd(m.pos,D,-3.2),[0,2.4,0]),D,.62];return 0})()`;
const shot = async n => { await E(cam); const d = await E(`(()=>{tick(1/30);return canvas.toDataURL('image/png')})()`); writeFileSync(`${out}/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', n) };
/* a person standing 14 m ahead, still (the menu's woods have people of their own: one is borrowed if there is one) */
await E(`(()=>{const h=G.ents.find(e=>!e.mon);if(h){h.pos=[...__bh];h.vel=[0,0,0];h.yaw=h.look=(G.me.yaw||0)+Math.PI;h.state='ok'}return !!h})()`);
await E(`ECHO.r.length=0;0`); await shot('1-quiet');
/* a runner 14 m ahead: steps every third of a second, the waves caught a moment after the last */
await E(`(()=>{for(let i=0;i<4;i++){echoAdd(add(__bh,[i*1.6,0,0]),24,.9,0);ECHO.r[ECHO.r.length-1].t0=T0-(3-i)*.33-.05}return ECHO.r.length})()`);
await shot('2-runner');
await E(`(()=>{ECHO.r.length=0;echoAdd(add(__bh,[-6,1.4,4]),110,1.3,1);ECHO.r[0].t0=T0-.12;return 0})()`);
await shot('3-shot');
await b.close();
if (errs.length) { console.error(errs.join('\n')); process.exit(1) }
console.log('echo menu shots ok');
