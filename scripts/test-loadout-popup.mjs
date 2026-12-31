// Loadouts live in one button and a fixed popup (owner: no resizing it; pick a loadout, or open Edit for its name and
// icon): the popup lists every loadout with its icon and name, picks one, adds up to four, removes any but the last,
// and edits a name and icon under Edit. It is usable on a desktop and on a phone held sideways. Nothing is saved until Save.
// Usage: node scripts/test-loadout-popup.mjs
import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url))), require = createRequire(import.meta.url), {chromium} = require('playwright');
let fails = 0; const ok = (c, what, extra) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (extra !== undefined && !c ? ' ' + JSON.stringify(extra) : '')); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}}), errs = []; p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto(pathToFileURL(join(root, 'index.html')).href); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify((()=>{${s}})())`));
try {
if (await p.isVisible('#wY')) await E(`$('wY').click();0`);
await E(`S.calm=1;menuScene();openCust('body');0`);
const base = await J(`return {btn:document.querySelectorAll('#loBar button').length, btnId:$('loBtn').id, popHidden:$('loPopW').hidden, groups:[...document.querySelectorAll('#ctabs .ctglabel')].map(e=>e.textContent)}`);
ok(base.btn == 1 && base.btnId == 'loBtn' && base.popHidden, 'one Loadout button sits in the bar and the popup starts closed', base);
ok(base.groups.length == 2 && /^Person/.test(base.groups[0]) && /^Loadout\w/.test(base.groups[1]), 'the Person and Loadout tab groups stay clear', base);
await E(`$('loBtn').click();0`);
const opened = await J(`return {shown:!$('loPopW').hidden, cur:document.querySelectorAll('#loPop .loPick[aria-pressed=true]').length, ics:document.querySelectorAll('#loPop .loCard .loIc').length, sizes:document.querySelectorAll('#loPop .loSizes button,#loPop [data-sz]').length, edits:document.querySelectorAll('#loPop .loEdit').length, add:!$('loNew').disabled, del:$('loDel-l1').disabled}`);
ok(opened.shown && opened.cur == 1 && opened.ics == 6 && opened.sizes == 0 && opened.edits == 1 && opened.add && opened.del, 'the popup shows one loadout marked in use, six icons, an Edit button, no size controls, Add and no Remove on the only one', opened);
/* Edit opens the name box and icons; the chosen icon and name apply together on Set name, draft only until Save */
const before = await J(`return {ic:ME.loadouts[0].ic||'', stored:(JSON.parse(localStorage.getItem('gw_loadouts'))||[])[0].ic||'', icos:getComputedStyle(document.querySelector('#loPop .loIcos')).display, form:getComputedStyle(document.querySelector('#loPop .loForm')).display}`);
ok(before.icos == 'none' && before.form == 'none', 'the name box and icon choices stay hidden until Edit is pressed');
await E(`$('loEdit-l1').click();0`);
const editOpen = await J(`return {form:getComputedStyle(document.querySelector('#loPop .loForm')).display, icos:getComputedStyle(document.querySelector('#loPop .loIcos')).display, val:$('loName').value, focus:document.activeElement==$('loName'), exp:$('loEdit-l1').getAttribute('aria-expanded')}`);
ok(editOpen.form == 'flex' && editOpen.icos == 'flex' && editOpen.val == 'Loadout 1' && editOpen.focus && editOpen.exp == 'true', 'Edit opens the name box with the current name and the icon choices', editOpen);
await E(`const n=$('loName');n.value='Winter';n.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#loIc-l1-leaf').click();0`);
const preSet = await J(`return {name:ME.loadouts[0].name, ic:ME.loadouts[0].ic, icos:getComputedStyle(document.querySelector('#loPop .loIcos')).display, dirty:!$('bCSave').disabled}`);
ok(preSet.name == 'Loadout 1' && preSet.ic == before.ic && preSet.icos == 'flex' && !preSet.dirty, 'choosing an icon with a new name still waits for Set name', preSet);
await E(`$('loSet-l1').click();0`);
const picked = await J(`return {name:ME.loadouts[0].name, ic:ME.loadouts[0].ic, pressed:document.querySelector('#loIc-l1-leaf').getAttribute('aria-pressed'), btnIcon:$('loBtn').querySelector('.loIco svg').innerHTML.includes('M5 19C5 10'), dirty:!$('bCSave').disabled, stored:(JSON.parse(localStorage.getItem('gw_loadouts'))||[])[0].ic||'', icos:getComputedStyle(document.querySelector('#loPop .loIcos')).display}`);
ok(picked.name == 'Winter' && picked.ic == 'leaf' && picked.pressed == 'true' && picked.btnIcon && picked.dirty && picked.stored == before.stored && picked.icos == 'none', 'Set name applies the new name and icon together, closes Edit, and is a draft until Save', picked);
/* one fixed window: no size controls, and the same width after closing and opening again */
const w1 = await E(`$('loPop').offsetWidth`);/* (not its rectangle: it grows a little as it opens) */
await E(`$('loClose').click();$('loBtn').click();0`);
const fixed = await J(`return {sizes:document.querySelectorAll('#loPop .loSizes button,#loPop [data-sz]').length, w:$('loPop').offsetWidth, stored:localStorage.getItem('gw_losize')}`);
ok(fixed.sizes == 0 && Math.abs(fixed.w - w1) < 1 && fixed.stored == null, 'the popup is one fixed window with no size controls (' + Math.round(w1) + 'px)', fixed);
/* add up to four: New with unsaved changes asks first, Save in that question keeps the icon and adds the loadout */
await E(`$('loNew').click();0`);
const gate = await J(`return {title:DLG.on&&$('dlgT').textContent, n:ME.loadouts.length, b:[...$('dlgR').children].map(x=>x.textContent)}`);
ok(gate.title == 'Unsaved changes' && gate.n == 1 && gate.b.join() == 'Cancel,Discard,Save', 'New with unsaved changes asks first, with Cancel, Discard and Save', gate);
await E(`[...$('dlgR').children].find(x=>x.textContent=='Save').click();$('bCSave').click();0`);
const two = await J(`return {n:ME.loadouts.length, stored:JSON.parse(localStorage.getItem('gw_loadouts')).map(l=>({ic:l.ic,name:l.name})), cur:ME.cur}`);
ok(two.n == 2 && two.stored[0].ic == 'leaf' && two.cur == 'l2', 'Save in the question keeps the icon and adds the second loadout, which is now in use', two);
for (let i = 0; i < 2; i++) await E(`$('loNew').click();$('bCSave').click();0`);
const four = await J(`return {n:ME.loadouts.length, picks:document.querySelectorAll('#loPop .loPick').length, dis:$('loNew').disabled, label:$('loNew').textContent, names:ME.loadouts.map(l=>l.name), ics:ME.loadouts.map(l=>l.ic), del:[...document.querySelectorAll('#loPop .loDel')].every(b=>!b.disabled)}`);
ok(four.n == 4 && four.picks == 4 && four.dis && /4 loadouts/.test(four.label), 'three New clicks make four loadouts and Add then says four is the most', four);
ok(new Set(four.names).size == 4 && new Set(four.ics).size == 4, 'new loadouts get different names and different icons by default', four);
ok(four.del, 'every loadout can be removed once there is more than one');
/* remove one that is not in use and one that is in use */
const ids = await J(`return ME.loadouts.map(l=>l.id)`);
await E(`$('loDel-${ids[2]}').click();0`);
const afterDel = await J(`return {n:ME.loadouts.length, cur:ME.cur, has:ME.loadouts.some(l=>l.id=='${ids[2]}')}`);
ok(afterDel.n == 3 && !afterDel.has && afterDel.cur == ids[3], 'Remove takes away the loadout that is not in use and stays on the current one', afterDel);
await E(`$('bCSave').click();0`);
await E(`$('loDel-${ids[3]}').click();0`);
const afterCur = await J(`return {n:ME.loadouts.length, cur:ME.cur, ok:ME.loadouts.some(l=>l.id==ME.cur), inuse:document.querySelector('#loPop .loPick[aria-pressed=true]').dataset.lo}`);
ok(afterCur.n == 2 && afterCur.ok && afterCur.cur != ids[3] && afterCur.inuse == afterCur.cur, 'removing the loadout in use switches to another one and marks it in use', afterCur);
await E(`$('bCSave').click();$('loDel-${ids[1]}').click();$('bCSave').click();0`);
const one = await J(`return {n:ME.loadouts.length, dis:[...document.querySelectorAll('#loPop .loDel')].every(b=>b.disabled), add:$('loNew').disabled}`);
ok(one.n == 1 && one.dis && !one.add, 'the last loadout cannot be removed, and Add comes back', one);
/* check the icon and list persist in the saved loadouts */
const saved = await J(`return {stored:JSON.parse(localStorage.getItem('gw_loadouts')).map(l=>({id:l.id,name:l.name,ic:l.ic})), dis:$('bCSave').disabled}`);
ok(saved.dis && saved.stored.length == 1 && saved.stored[0].ic == 'leaf', 'Save keeps the remaining loadout with its picked icon', saved);
/* close ways: Escape, backdrop, button */
await E(`$('loEdit-l1').click();$('loName').focus();0`);
await p.keyboard.press('Escape');
ok(await E(`$('loPopW').hidden==false&&!document.querySelector('#loPop .loCard.editing')`), 'Escape in the name box closes only the editor, not the popup');
await E(`$('loPop').focus();document.activeElement&&document.activeElement.blur();0`);
await p.keyboard.press('Escape');
ok(await E(`$('loPopW').hidden && $('loBtn').getAttribute('aria-expanded')=='false'`), 'Escape closes the popup');
await E(`$('loBtn').click();0`);
ok(await E(`!$('loPopW').hidden&&$('loBtn').getAttribute('aria-expanded')=='true'`), 'the Loadout button opens it again');
await p.mouse.click(4, 4);
ok(await E(`$('loPopW').hidden`), 'a tap outside the popup closes it');
await E(`$('loBtn').click();0`); await p.locator('#loClose').click();
ok(await E(`$('loPopW').hidden`), 'the close button puts the popup away');
/* closing the popup while Edit is open, then opening it again, shows the clean list (Edit starts closed) */
await E(`$('loBtn').click();$('loEdit-l1').click();$('loClose').click();$('loBtn').click();0`);
ok(await E(`!document.querySelector('#loPop .loCard.editing')&&getComputedStyle(document.querySelector('#loPop .loForm')).display=='none'&&document.querySelectorAll('#loPop .loEdit[aria-expanded=true]').length==0`), 'after closing the popup mid-edit, opening it again shows a clean list with Edit closed');
await E(`$('loClose').click();0`);
/* sideways phone: more room for the editor, popup fits and scrolls, controls can be tapped */
for (const [w, h] of [[844, 390], [667, 375]]) {
  await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(120);
  await E(`if(CUST.grp!='loadout')document.querySelector('#ctabs .csec [data-sec=loadout]').click();$('loBtn').click();0`); await p.waitForTimeout(80);
  const lay = await J(`const pop=$('loPop').getBoundingClientRect(), list=$('loList'), c=document.querySelector('.cpanel').getBoundingClientRect(), cb=$('cbody').getBoundingClientRect(), btn=$('loBtn').getBoundingClientRect();const all=[...document.querySelectorAll('#loPop button,#loPop input')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0});const off=all.filter(e=>{const r=e.getBoundingClientRect();const head=e.closest('.loHead'),foot=e.closest('.loFoot');if(head||foot)return r.left<0||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+.5;return false});return {vw:innerWidth,vh:innerHeight,pop:{l:pop.left,t:pop.top,r:pop.right,b:pop.bottom},fit:pop.left>=-.5&&pop.right<=innerWidth+.5&&pop.top>=-.5&&pop.bottom<=innerHeight+.5,scrollable:list.scrollHeight>list.clientHeight,listH:list.clientHeight,scrollH:list.scrollHeight,panelW:c.width,contentW:cb.width,btnIn:btn.left>=0&&btn.right<=innerWidth+.5,off:off.length,n:all.length}`);
  ok(lay.fit && lay.btnIn && lay.off == 0, w + 'x' + h + ': the popup and Loadout button fit on screen and the header controls are reachable', lay);
  ok(lay.panelW >= Math.min(w * .40, 300) - 1 && lay.panelW <= 331 && lay.contentW > 160 && lay.pop.l <= 20 && lay.pop.r <= w * .58 + 1, w + 'x' + h + ': the sideways editor stays in the small section and leaves room for the person (' + Math.round(lay.panelW) + 'px panel, ' + Math.round(lay.contentW) + 'px list)', lay);
  ok(lay.listH >= 70, w + 'x' + h + ': the loadout list keeps a usable scroll area (' + Math.round(lay.listH) + 'px tall)', lay);
  await E(`$('loClose').click();0`);
}
/* three more loadouts and check scrolling in sideways phone */
for (let i = 0; i < 3; i++) await E(`$('loNew').click();$('bCSave').click();0`);
const count4 = await E(`ME.loadouts.length`);
ok(count4 == 4, 'three more New clicks (saved each time) make four loadouts', count4);
await E(`$('loClose').click();0`);
await p.setViewportSize({width: 844, height: 390}); await p.waitForTimeout(80); await E(`if(CUST.grp!='loadout')document.querySelector('#ctabs .csec [data-sec=loadout]').click();$('loBtn').click();document.querySelector('#loPop .loEdit').click();0`); await p.waitForTimeout(80);
const scroll = await J(`const l=$('loList');l.scrollTop=l.scrollHeight;return {scrollable:l.scrollHeight>l.clientHeight, atEnd:l.scrollTop>0, last:[...l.querySelectorAll('.loCard')].pop().getBoundingClientRect().bottom<=l.getBoundingClientRect().bottom+1}`);
ok(scroll.scrollable && scroll.atEnd && scroll.last, 'with four loadouts and one open for editing, the sideways popup list scrolls to the last one', scroll);
await E(`$('loClose').click();0`);
/* upright phones: the popup fits, the list scrolls, and the editor below still has room */
for (const [w, h] of [[390, 844], [360, 640]]) {
  await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(100);
  await E(`if(CUST.grp!='loadout')document.querySelector('#ctabs .csec [data-sec=loadout]').click();$('loBtn').click();0`); await p.waitForTimeout(60);
  const lay = await J(`const pop=$('loPop').getBoundingClientRect(), list=$('loList'), cb=$('cbody').getBoundingClientRect(), btn=$('loBtn').getBoundingClientRect();const head=[...document.querySelectorAll('#loPop .loHead button')], foot=[...document.querySelectorAll('#loPop .loFoot button')];const off=[...head,...foot].filter(e=>{const r=e.getBoundingClientRect();return r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5}).length;const big=r=>r.width>=40&&r.height>=30&&r.right<=innerWidth+.5,vis=[...$('ctabs').querySelectorAll('button[data-v]')].filter(b=>b.getBoundingClientRect().width>0);return {pop:{l:pop.left,t:pop.top,r:pop.right,b:pop.bottom},fit:pop.left>=-.5&&pop.right<=innerWidth+.5&&pop.top>=-.5&&pop.bottom<=innerHeight+.5,scrollable:list.scrollHeight>list.clientHeight,allFit:list.scrollHeight<=list.clientHeight+1,listH:list.clientHeight,btnIn:btn.left>=0&&btn.right<=innerWidth+.5,off,bodyH:cb.height,bodyW:cb.width,tabs:[...$('ctabs').querySelectorAll('.csec button')].every(b=>big(b.getBoundingClientRect()))&&vis.length==8&&vis.every(b=>big(b.getBoundingClientRect())&&b.dataset.grp=='loadout')}`);
  ok(lay.fit && lay.btnIn && lay.off == 0 && lay.tabs, w + 'x' + h + ': the popup, its tools and the tabs fit an upright phone', lay);
  ok((lay.scrollable || lay.allFit) && lay.listH >= 70 && lay.bodyH >= 60 && lay.bodyW >= 250, w + 'x' + h + ': the popup list scrolls when needed and the editor keeps room (' + Math.round(lay.bodyW) + 'x' + Math.round(lay.bodyH) + 'px)', lay);
  await E(`$('loClose').click();0`);
}
} catch (e) { fails++; console.log('FAIL threw: ' + (e && e.stack || e)); }
await b.close(); if (errs.length) { fails++; console.log('FAIL page errors: ' + errs.slice(0, 3).join(' | ')) }
console.log(fails ? fails + ' failed' : 'loadout popup ok'); process.exit(fails ? 1 : 0);
