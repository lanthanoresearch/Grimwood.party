// Who cannot stand is told so for a moment, not all the time (owner message 478); trying to get up says it again, briefly.
// Usage: node scripts/test-crawl-note.mjs
import {createRequire} from 'node:module'; import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright'); let bad = 0; const ok = (c, s, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + s + (x === '' ? '' : '  ' + JSON.stringify(x))) };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']}), p = await b.newPage({viewport: {width: 480, height: 300}}); p.setDefaultTimeout(200000);
await p.addInitScript(() => { window.__T = 1; window.__KITLAZY = 1 }); await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready); const E = s => p.evaluate(s => window.__E(s), s);
await E(`LB.host=true;SET.role='h';hostGame(1);0`).catch(() => 0); await p.waitForTimeout(300); await E(`$('bGo').click();0`); await p.waitForTimeout(1200);
const r = await E(`(()=>{G.ct=CUTL;G.phase='play';const me=G.me,o=[],see=()=>GH.el&&!GH.el.hidden?GH.el.querySelector('b').textContent:'';me.tb=0;me.lie=null;me.gtf=null;me.state='ok';groundHud(me);o.push(see());
  me.limb.legL=0;me.state='crawl';const go=s=>{for(let i=0;i<s*10;i++){G.t+=.1;groundHud(me)}};go(.5);o.push(see());go(1.5);o.push(see());go(1);o.push(see(),document.body.classList.contains('onground'));go(20);o.push(see());
  me.gtf={t:0,why:'leg'};go(.5);o.push(see());me.gtf=null;go(.2);o.push(see());me.state='ok';go(.2);me.state='crawl';go(.3);o.push(see());go(3);o.push(see());return o})()`);
ok(!r[0] && r[1] && r[2], 'told for a couple of seconds', r); ok(!r[3] && !r[4] && !r[5], 'then the screen stays clear while crawling'); ok(r[6] && !r[7], 'told again only while trying to get up'); ok(r[8] && !r[9], 'and once more the next time it happens');
await b.close(); console.log(bad ? `${bad} FAILED` : 'ALL GOOD'); process.exit(bad ? 1 : 0);
