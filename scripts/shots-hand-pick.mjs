// Customize, best hand: picking Left passes what they hold across to the other hand. node scripts/shots-hand-pick.mjs [out=.shots-hand]
import {createRequire} from 'node:module'; import {resolve} from 'node:path'; import {mkdirSync} from 'node:fs';
const {chromium} = createRequire(import.meta.url)('playwright'), out = (process.argv.find(a => a.startsWith('out=')) || 'out=.shots-hand').slice(4); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await b.newPage({viewport: {width: 844, height: 390}}); p.setDefaultTimeout(900000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; localStorage.setItem('gw_q', '"low"') }); await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 0}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), T = n => E(`for(let i=0;i<${n};i++)tick(.05);0`), bad = [], need = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad.push(t) };
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`S.tut=1;menuScene();openCust('body');0`); await T(20);
/* which hand the held thing is in, and where it is: across the body from the hip on the left */
const st = () => E(`(()=>{const c=menuChar(),W=c.rig.w,P=[];heldProps(c,P);const q=P.find(q=>/torch|flash|axe|fork|gun|revolver/.test(q.m));return JSON.stringify({lh:c.ap.lh,L:q&&dist(q.p,W.haL),R:q&&dist(q.p,W.haR)})})()`).then(JSON.parse);
const click = n => E(`[...document.querySelectorAll('.hands button')].find(b=>b.getAttribute('aria-label')=='${n}').click();0`);
const a = await st(); console.log(a); await p.screenshot({path: out + '/0.png'});
await click('Left'); for (let i = 1; i <= 6; i++) { await T(4); console.log(await st()); await p.screenshot({path: `${out}/${i}.png`}) }
const c = await st(); need(a.L < .15 && c.R < .15 && c.L > .3, 'picked Left: what they hold is in the other hand'); need(await E('menuChar().ap===ME.ap&&ME.ap.lh==1&&!menuChar().act'), 'and the look is the one that is kept');
await E(`custUndo();0`); await T(24); const d = await st(); need(d.L < .15 && d.lh == 0, 'undone, it goes back');
need(!errs.length, 'no page errors ' + errs.join('; ')); await b.close(); process.exit(bad.length ? 1 : 0);
