// Share Game: one press, one method, stopping at the first that works (96-share.js).
// Stubs navigator.share / canShare / clipboard / execCommand for every branch and checks that exactly the right
// method ran (and nothing after it), plus the pause screen's shareText for a game code.
// Usage: node scripts/test-share.mjs
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true});
const errs = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
/* a fresh set of stubs: share: 'ok' | 'abort' | 'err' | null (missing); can: canShare answer; clip: 'ok' | 'err' | null; exec: true | false */
await E(`window.__stub=(o)=>{const C=window.__calls={share:0,clip:0,exec:0};
  const def=(k,v)=>Object.defineProperty(navigator,k,{value:v,configurable:true,writable:true});
  def('share',o.share==null?undefined:async d=>{C.share++;C.data=d;if(o.share=='abort'){const e=new Error('x');e.name='AbortError';throw e}if(o.share=='err')throw new Error('nope')});
  def('canShare',o.can==null?undefined:()=>o.can);
  def('clipboard',o.clip==null?undefined:{writeText:async t=>{C.clip++;C.text=t;if(o.clip=='err')throw new Error('denied')}});
  document.execCommand=()=>{C.exec++;return !!o.exec};
  if(typeof dlgClose=='function')dlgClose(true);$('toast').hidden=true;$('toast').textContent='';return 0};0`);
const state = () => E(`({how:SHARE.last,calls:{share:__calls.share,clip:__calls.clip,exec:__calls.exec},popup:!!(DLG.on&&DLG.on.o.cls=='share'),toast:$('toast').hidden?'':$('toast').textContent})`);
const fails = [];
const expect = async (label, stub, want, after) => {
  await E(`__stub(${JSON.stringify(stub)})`);
  await p.click('#bShare');
  await p.waitForTimeout(250);
  if (after) await after();
  const s = await state();
  const bad = Object.entries(want).filter(([k, v]) => JSON.stringify(s[k]) !== JSON.stringify(v));
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${label.padEnd(46)} -> ${s.how}, calls ${JSON.stringify(s.calls)}${s.popup ? ', popup' : ''}${s.toast ? ', toast "' + s.toast + '"' : ''}`);
  if (bad.length) fails.push(label + ': ' + bad.map(([k, v]) => k + ' wanted ' + JSON.stringify(v) + ' got ' + JSON.stringify(s[k])).join(', '));
};
await expect('share panel works', {share: 'ok', can: true, clip: 'ok'}, {how: 'shared', calls: {share: 1, clip: 0, exec: 0}, popup: false, toast: ''});
await expect('share panel closed by the player (AbortError)', {share: 'abort', can: true, clip: 'ok'}, {how: 'dismissed', calls: {share: 1, clip: 0, exec: 0}, popup: false, toast: ''});
await expect('share panel fails, copy works', {share: 'err', can: true, clip: 'ok'}, {how: 'copied', calls: {share: 1, clip: 1, exec: 0}, popup: false, toast: 'Link copied'});
await expect('canShare says no, copy works', {share: 'ok', can: false, clip: 'ok'}, {how: 'copied', calls: {share: 0, clip: 1, exec: 0}, popup: false, toast: 'Link copied'});
await expect('no share panel, copy works', {share: null, clip: 'ok'}, {how: 'copied', calls: {share: 0, clip: 1, exec: 0}, popup: false, toast: 'Link copied'});
await expect('no share panel, no clipboard: popup', {share: null, clip: null}, {how: 'popup', calls: {share: 0, clip: 0, exec: 0}, popup: true, toast: ''});
await expect('share fails, copy fails: popup', {share: 'err', can: true, clip: 'err'}, {how: 'popup', calls: {share: 1, clip: 1, exec: 0}, popup: true, toast: ''});
/* the popup's Copy text button: clipboard first, then the old way on the selected field */
await expect('popup: Copy text falls back to execCommand', {share: null, clip: 'err', exec: true}, {how: 'popup', calls: {share: 0, clip: 2, exec: 1}, popup: true},
  async () => { await p.click('#dlg .shbox button'); await p.waitForTimeout(150); const t = await E(`$('dlg').querySelector('.shbox button').textContent`); if (t != 'Copied') fails.push('Copy text button says ' + t); });
await expect('popup: nothing can copy', {share: null, clip: null, exec: false}, {how: 'popup', calls: {share: 0, clip: 0, exec: 1}, popup: true},
  async () => { await p.click('#dlg .shbox button'); await p.waitForTimeout(150); const t = await E(`$('dlg').querySelector('.shbox button').textContent`); if (t != 'Select it and copy') fails.push('Copy text button says ' + t); });
await p.screenshot({path: resolve('.smoke-ui-phone/share-popup.png')}).catch(() => {});
/* the popup cannot be shown at all: "Can't share right now." */
await E(`dlgClose(true);$('dlg').remove();0`);
await expect('popup cannot be shown: can\'t share', {share: null, clip: null}, {how: 'failed', calls: {share: 0, clip: 0, exec: 0}, popup: false, toast: 'Can\'t share right now.'});
/* the text that is shared */
await E(`__stub({share:'ok',can:true});shareText({title:'Grimwood.Party',text:'Join my game: ABCD',url:'https://grimwood.party/?join=ABCD'})`);
await p.waitForTimeout(100);
const d = await E(`__calls.data`);
if (!d || d.url != 'https://grimwood.party/?join=ABCD' || d.text != 'Join my game: ABCD') fails.push('shareText passed ' + JSON.stringify(d));
else console.log('ok   shareText passes title, text and url through');
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
if (fails.length) { console.error('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('share ok');
