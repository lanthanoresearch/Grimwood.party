// What a full night costs on the wire: a 12-person night (AI hunters walking about, the monster hunting) hosted in
// one page with the snapshots caught instead of sent. Prints the average snapshot (keyframes and deltas together),
// the keyframe, and bytes a second down to each player. scripts/load-test.mjs uses the average.
// Usage: node scripts/net-size.mjs [seconds=20]     (needs node scripts/build.mjs first)
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), secs = +process.argv[2] || 20;
const b = await chromium.launch({args: ['--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const p = await b.newPage({viewport: {width: 640, height: 360}});
await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"med"') } catch (e) {} });
await p.goto('file://' + root + '/index.html');
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`S.tut=1;SET.fill=true;SET.max=12;SET.mon=1;SET.soloWho='ai';hostGame(1);startNight();G.ct=CUTL;logic(.02);G.setup.solo=false;
  window.__sz=[];window.__k=[];{const S=Net.send;Net.send=(t,d)=>{if(t=='s'){const n=JSON.stringify({...d,t:'s',from:Net.id,code:'ABCD'}).length;__sz.push(n);if(d.k)__k.push(n)}else S.call(Net,t,d)}}0`);
/* the night, in steps of 1/30 s (the host at 30 frames a second); nobody may die and end it */
for (let t = 0; t < secs; t += 1) await E(`for(let i=0;i<30;i++){for(const h of hunters())h.life=max(h.life,50);logic(1/30)}0`);
const r = JSON.parse(await E(`JSON.stringify({n:__sz.length,avg:__sz.reduce((a,b)=>a+b,0)/__sz.length,key:__k.reduce((a,b)=>a+b,0)/__k.length,people:G.ents.length,alive:G.ents.filter(alive).length})`));
console.log(`${r.people} people (${r.alive} alive), ${r.n} snapshots in ${secs} s: average ${Math.round(r.avg)} B, keyframe ${Math.round(r.key)} B, ${(r.avg * r.n / secs / 1024).toFixed(1)} KB/s down to each player`);
await b.close();
