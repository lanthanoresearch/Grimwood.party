// Owner fixes: character-screen tabs are split into the shared person and this loadout; once a lobby is opened its
// settings are locked and live in a pull-up read-only sidebar, with the people in front; the countdown uses the site font.
// Usage: node scripts/test-lobby-lock.mjs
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
const tabs = await J(`return {labels:[...document.querySelectorAll('#ctabs .ctglabel')].map(e=>e.textContent), p:[...document.querySelectorAll('#ctabs button[data-grp=person]')].map(b=>b.dataset.v), l:[...document.querySelectorAll('#ctabs button[data-grp=loadout]')].map(b=>b.dataset.v), n:$('ctabs').querySelectorAll('button[data-v]').length}`);
ok(tabs.labels.length == 2 && /^Person/.test(tabs.labels[0]) && /^Loadout — /.test(tabs.labels[1]), 'the tabs have two clear group labels: the person and this loadout', tabs);
ok(tabs.p.join() == 'body,points,face' && tabs.l.length == 8 && tabs.n == 11, 'face, body and points are under Person; the gear tabs are under the loadout', tabs);
await E(`{$('loBtn').click();const i=$('loName');i.value='Winter';i.dispatchEvent(new Event('input'));$('loClose').click();}0`);
ok((await E(`document.querySelector('#ctabs .ctglabel[data-grp=loadout]').textContent`)) == 'Loadout — Winter', 'renaming the loadout updates its group label');
await E(`menuScene();hostGame(0);LB.stage=1;LB.locked=0;lobbyUI();0`);
const pre = await J(`return {inlobby:$('lobby').classList.contains('inlobby'), dis:['sMap','sMode','sMax','sWho','tFill'].every(i=>[...$(i).querySelectorAll('button:not([hidden])')].every(b=>!b.disabled)), stage:!$('bStage').hidden, set:!$('bLobbySet').hidden}`);
ok(!pre.inlobby && pre.dis && pre.stage && !pre.set, 'before the lobby is opened the host can still set everything up', pre);
await E(`$('bStage').click();0`); await p.waitForTimeout(150);
const post = await J(`const ho=$('hostOnly'), bs=[...document.querySelectorAll('#hostOnly section button,#psec button,#advO section button')];return {inlobby:$('lobby').classList.contains('inlobby'), hid:getComputedStyle(ho).display=='none', set:!$('bLobbySet').hidden, dis:bs.every(b=>b.disabled), n:bs.length, name:$('gName').disabled, pre:$('bPre').hidden, pbox:getComputedStyle($('pbox')).display!='none', map:SET.opt.map, open:$('lobby').classList.contains('showset')}`);
ok(post.inlobby && post.hid && post.set && post.pbox, 'once the lobby is open the people are in front and settings move to the sidebar button', post);
ok(post.dis && post.n > 20 && post.name && post.pre, 'every setting is locked, including the game name and saved setups (' + post.n + ' controls)', post);
await E(`$('sMap').querySelector('[data-v="4"]').click();$('sMode').querySelector('[data-v=hunt]').click();$('tFill').click();$('gName').value='Hack';$('gName').dispatchEvent(new Event('input'));0`);
const after = await J(`return {map:SET.opt.map, mode:SET.mode, fill:SET.fill, name:SET.name}`);
ok(after.map == post.map && after.mode != 'hunt' && after.fill === true && after.name != 'Hack', 'taps on the locked settings change nothing', after);
await E(`$('bLobbySet').click();0`); await p.waitForTimeout(80);
const side = await J(`const ho=$('hostOnly'),cs=getComputedStyle(ho),h=$('setHead'),r=ho.getBoundingClientRect();return {show:$('lobby').classList.contains('showset'), disp:cs.display, pos:cs.position, w:r.width, vis:r.width>100&&r.height>100, head:getComputedStyle(h).display!='none', hint:$('roHint').textContent, dis:[...ho.querySelectorAll(':scope section button:not(.osh)')].every(b=>b.disabled), x:getComputedStyle($('bSetX')).display!='none'}`);
ok(side.show && side.disp != 'none' && side.pos == 'fixed' && side.vis, 'the settings sidebar pulls up over the lobby', side);
ok(side.head && side.x && /locked/i.test(side.hint) && side.dis, 'the sidebar says settings are locked and cannot be changed there', side);
await E(`$('bSetX').click();0`);
ok(!(await E(`$('lobby').classList.contains('showset')`)), 'Close puts the settings sidebar away again');
const font = await J(`cdShow(3);const cs=getComputedStyle($('cd')),f=cs.fontFamily;cdHide();return {f,w:cs.fontWeight}`);
ok(/GW/.test(font.f) && !/system-ui/i.test(font.f), 'the countdown uses the site font, not the system font (' + font.f + ')', font);
await E(`lobbyLeave();0`);
ok(await E(`!LB.locked&&!LB.code`), 'leaving the lobby unlocks the settings again');
} catch (e) { fails++; console.log('FAIL threw: ' + (e && e.stack || e)); }
await b.close(); if (errs.length) { fails++; console.log('FAIL page errors: ' + errs.slice(0, 3).join(' | ')) }
console.log(fails ? fails + ' failed' : 'lobby lock and tabs ok'); process.exit(fails ? 1 : 0);
