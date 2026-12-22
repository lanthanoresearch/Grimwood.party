// Pictures of the controls screens at phone and desktop sizes, and what must hold in each (docs/work/controls.md, owner
// message 103): the job lists, the touch layout editor (both layouts, the panel, an overlap, More, Try it).
// Nothing may be wider than its box, no text cut off, no button off the screen.
// Usage: node scripts/shots-controls.mjs [only=640x360,390x844]   (out: .shots-gp/controls2)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve('.shots-gp/controls2'); mkdirSync(out, {recursive: true});
const sizes = arg('only', '640x360,844x390,390x844,360x740,1280x720').split(',').map(s => s.split('x').map(Number)), what = arg('what', 'kb,pad,touch,edit').split(',');
let fails = 0; const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await b.newPage({viewport: {width: sizes[0][0], height: sizes[0][1]}}); p.setDefaultTimeout(180000);
p.on('pageerror', e => { errs.push(e.message); console.log('pageerror: ' + e.message) });
await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', JSON.stringify('low')) } catch (e) {} });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`canvas.style.display='none';document.querySelectorAll('#warn').forEach(x=>x.hidden=true);0`); if (await p.isVisible('#wY')) await E(`$('wY').click()`);
/* text wider than its box, or a control outside the screen, in what is shown */
const bad = root => E(`(()=>{const o=[];for(const x of document.querySelectorAll('${root} *')){const r=x.getBoundingClientRect();if(!r.width||!x.offsetParent||x.closest('svg,.stabs,#tabs'))continue;const c=getComputedStyle(x);if(x.children.length==0&&x.textContent.trim()&&c.display!='inline'&&x.scrollWidth>x.clientWidth+1&&c.textOverflow!='ellipsis')o.push('cut: '+x.className+' "'+x.textContent.slice(0,40)+'"');if((r.left<-1||r.right>innerWidth+1)&&!x.closest('#edStage'))o.push('off the side: '+x.className+' "'+x.textContent.slice(0,30)+'" '+round(r.left)+'..'+round(r.right))}return JSON.stringify([...new Set(o)].slice(0,8))})()`);
let tag = '';
const shot = async (n, root) => { const q = JSON.parse(await bad(root)); if (q.length) { fails++; console.log('FAIL ' + tag + ' ' + n + ': ' + q.join('; ')) } await p.screenshot({path: `${out}/${tag}-${n}.png`}); console.log('shot', tag, n) };
for (const [w, h] of sizes) {
  tag = w + 'x' + h; await p.setViewportSize({width: w, height: h}); const o = h > w ? 'P' : 'L', o2 = o == 'P' ? 'L' : 'P';
  await E(`S.sep={};S.kb={};S.pb={};S.x={};S.posL={};S.posP={};S.tly='std';S.ctlAdv=false;touchPosSync();JUI.open={};TOUCH=${w < 1000};S.input='auto';setDev('${w < 1000 ? 'touch' : 'kb'}',1);openSet('controls');0`);
  if (what.includes('kb')) {
    await E(`ctlTab='kb';JUI.open={use:1};S.sep={fire:1,sight:1};setBind('kb','oFire',0,'KeyR');drawSet();$('pane').scrollTop=0;0`); await shot('kb', '#pane');
    await E(`document.querySelector('.jobs').scrollIntoView({block:'start'});0`); await shot('kb-jobs', '#pane');
    await E(`setBind('kb','aim',0,null);drawSet();S.sep.sight=2;drawSet();$('pane').scrollTop=0;document.querySelector('.bcon')&&document.querySelector('.bcon').scrollIntoView();0`); await shot('kb-missing', '#pane');
  }
  if (what.includes('pad')) { await E(`S.sep={};S.kb={};ctlTab='pad';JUI.open={act:1};drawSet();document.querySelector('.jobs').scrollIntoView({block:'start'});0`); await shot('pad-jobs', '#pane') }
  if (what.includes('touch')) {
    await E(`S.sep={};S.kb={};JUI.open={};ctlTab='touch';drawSet();$('pane').scrollTop=0;0`); await shot('touch', '#pane');
    await E(`JUI.open={use:1};S.sep={fire:1,punch:1};tbShow('oFire',true);drawSet();document.querySelector('.jr').scrollIntoView({block:'start'});0`); await shot('touch-jobs', '#pane');
  }
  if (what.includes('edit')) {
    await E(`S.sep={};S.x={};S.posL={};S.posP={};touchPosSync();ctlTab='touch';drawSet();openEdit();0`); await shot('edit', '#edit');
    const ov = await E(`(()=>{const o=[];for(const ori of ['L','P'])for(const m of [0,1]){ED.ori=ori;ED.mon=m;ED.V=layView(ori);for(const [a,b] of edCheck())o.push(ori+(m?' monster ':' hunter ')+a.id+'+'+b.id)}ED.ori='${o}';ED.mon=0;edDraw();return o.join(', ')})()`);
    if (ov) { fails++; console.log(`FAIL ${tag}: the default layouts overlap: ${ov}`) }
    const box = async id => { const r = JSON.parse(await E(`JSON.stringify(document.querySelector('#edStage [data-id="${id}"]').getBoundingClientRect())`)); return [r.x + r.width / 2, r.y + r.height / 2] };
    const [ux, uy] = await box('jump'); await p.mouse.move(ux, uy); await p.mouse.down(); await p.mouse.move(ux - 40, uy - 22, {steps: 3}); await shot('edit-drag', '#edit'); await p.mouse.up();
    await shot('edit-panel', '#edit');
    const [ax, ay] = await box('act'), [jx, jy] = await box('jump'); await p.mouse.move(jx, jy); await p.mouse.down(); await p.mouse.move(ax - 16, ay + 14, {steps: 4}); await p.mouse.up(); await shot('edit-overlap', '#edit');
    await E(`document.querySelector('#edMsg button').click();0`); const left = await E('edCheck().length'); if (left) { fails++; console.log('FAIL ' + tag + ': Make room left ' + left) } await E(`ED.sel=null;edDraw();0`); await shot('edit-room', '#edit');
    await E(`ED.mon=1;ED.ori='${o2}';ED.sel=null;edDraw();0`); await shot('edit-other', '#edit');
    await E(`edSheet(1);0`); await shot('edit-more', '#edSheet'); await E(`edSheet(0);ED.mon=0;ED.ori='${o}';edDraw();edTry(true);0`); await p.waitForTimeout(400); await shot('edit-try', '#edTry');
    await E(`TRY.aim='gun';0`); await p.waitForTimeout(500); await shot('edit-try-aim', '#edTry'); await E(`edTry(false);edPut(ED.base);edClose();0`);
  }
  await E('closeSet();0');
}
await b.close(); if (errs.length) fails++;
console.log(`\ncontrols pictures: ${fails} problems`); process.exit(fails ? 1 : 0);
