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
ok(tabs.labels.length == 2 && /^Person/.test(tabs.labels[0]) && /^Loadout\w/.test(tabs.labels[1]), 'the tabs have two clear group labels: the person and this loadout', tabs);
ok(tabs.p.join() == 'name,body,points,face' && tabs.l.length == 8 && tabs.n == 12, 'name, face, body and points are under Person; the gear tabs are under the loadout', tabs);
await E(`{$('loBtn').click();$('loEdit-l1').click();const i=$('loName');i.value='Winter';i.dispatchEvent(new Event('input'));$('loSet-l1').click();$('loClose').click();}0`);
ok((await E(`$('loBtnN').textContent`)) == 'Winter', 'setting a new loadout name updates the button that says which loadout this is');
await E(`menuScene();hostGame(0);LB.stage=1;LB.locked=0;lobbyUI();0`);
const pre = await J(`return {inlobby:$('lobby').classList.contains('inlobby'), dis:['sMap','sMode','sMax','sWho','tFill'].every(i=>[...$(i).querySelectorAll('button:not([hidden]),input')].every(b=>!b.disabled)), stage:!$('bStage').hidden, set:!$('bLobbySet').hidden}`);
ok(!pre.inlobby && pre.dis && pre.stage && !pre.set, 'before the lobby is opened the host can still set everything up', pre);
const preEarly = await J(`return {code:LB.code,room:Net.room,loadHidden:$('loadRow').hidden}`);
ok(!!preEarly.code && preEarly.room==preEarly.code && preEarly.loadHidden, 'the game gets its code as soon as the settings open, so it can be joined, while loadout choice waits for the lobby', preEarly);
/* joining mid-game is chosen here (it was hidden for everyone but the tests once); the name and public or private are not: Create a game asks them */
const late = await J(`const f0=SET.fill;SET.fill=false;SET.mode='classic';lobbyUI();const t=$('tLate'),r={late:!t.hidden,on:t.getAttribute('aria-pressed')};t.click();r.off=t.getAttribute('aria-pressed');t.click();SET.fill=f0;lobbyUI();return r`);
ok(late.late && late.on == 'true' && late.off == 'false', 'while setting up, joining mid-game can be turned on and off', late);
const once = await J(`const w=$('lobby').textContent+$('adv').textContent;return {name:/name of the game/i.test(w),inputs:[...document.querySelectorAll('#hostOnly input,#adv input')].filter(i=>i.type=='text').length,kind:$('lKind').textContent}`);
ok(!once.name && !once.inputs && /Public|Private/.test(once.kind), 'the name and who can join are shown, and cannot be changed in the settings', once);
{
  await E(`{const L=LB.code;hostGame(0,true,'Night owls');LB.stage=1;lobbyUI()}0`);
  const n = await J(`return {name:SET.name,open:SET.open,kind:$('lKind').textContent,cfg:[lobCfg().name,lobCfg().open],code:!!LB.code}`);
  ok(n.name == 'Night owls' && n.open === true && n.cfg[0] == 'Night owls' && n.cfg[1] === true && n.kind.startsWith('Night owls') && n.code, 'a game keeps the name and the choice it was made with, and can be joined at once', n);
  await E(`presetSave('Mine');SET.name='Night owls';presetLoad({n:'Old one',s:{name:'Hack',open:false,mode:'night'}});0`);
  const q = await J(`return {name:SET.name,open:SET.open,mode:SET.mode,kept:'name' in presets()[0].s}`);
  ok(q.name == 'Night owls' && q.open === true && q.mode == 'night' && !q.kept, 'a saved setup changes neither, an old one with a name in it included', q);
  await E(`SET.mode='classic';lobbyUI();0`);
}
await E(`$('bStage').click();0`); await p.waitForTimeout(150);
const post = await J(`const ho=$('hostOnly'), bs=[...document.querySelectorAll('#hostOnly section button,#psec button,#advO section button')];return {inlobby:$('lobby').classList.contains('inlobby'), hid:getComputedStyle(ho).display=='none', sum:getComputedStyle($('lobbySum')).display=='none', set:!$('bLobbySet').hidden, dis:bs.every(b=>b.disabled), n:bs.length, pre:$('bPre').hidden, pbox:getComputedStyle($('pbox')).display!='none', map:SET.opt.map, open:$('lobby').classList.contains('showset'), bAdv:$('bAdv').checkVisibility()?'shown':'none', bPre:$('bPre').checkVisibility()?'shown':'none'}`);
ok(post.inlobby && post.hid && post.sum && post.set && post.pbox, 'once the lobby is open the people are in front, the editable setup is put away and settings move to the sidebar button', post);
const lr0 = await J(`return {hidden:$('loadRow').hidden, n:lobLoadList().length, l:myLoadouts().length, inlobby:$('lobby').classList.contains('inlobby'), parent:$('loadRow').parentElement.className}`);
ok(!lr0.hidden || lr0.n == 0, 'the loadout picker is shown in the lobby', lr0);
ok(post.dis && post.n > 20 && post.pre, 'every setting is locked, saved setups too (' + post.n + ' controls)', post);
await E(`$('sMap').querySelector('[data-v="4"]').click();$('sMode').querySelector('[data-v=hunt]').click();$('tFill').click();0`);
const after = await J(`return {map:SET.opt.map, mode:SET.mode, fill:SET.fill, name:SET.name}`);
ok(after.map == post.map && after.mode != 'hunt' && after.fill === true && after.name != 'Hack', 'taps on the locked settings change nothing', after);
await E(`$('bLobbySet').click();0`); await p.waitForTimeout(80);
const side = await J(`const sum=$('lobbySum'),cs=getComputedStyle(sum),r=sum.getBoundingClientRect(),h=$('lobbySumT');return {show:$('lobby').classList.contains('showset'), disp:cs.display, pos:cs.position, w:r.width, vis:r.width>100&&r.height>100, head:getComputedStyle(h).display!='none', hint:$('roHint').textContent, x:getComputedStyle($('bSetX')).display!='none', host:getComputedStyle($('hostOnly')).display, bAdv:$('bAdv').checkVisibility()?'shown':'none', bPre:$('bPre').checkVisibility()?'shown':'none', rows:$('sumList').textContent, advOff:$('lobAdvSum').hidden&&getComputedStyle($('lobAdvSum')).display=='none', advBtn:getComputedStyle($('bSumAdv')).display!='none', edit:getComputedStyle($('bSumEdit')).display!='none', behind:document.querySelector('#lobby>.card').inert, hasAdv:$('sumAdv').children.length>=6, inputs:sum.querySelectorAll('input,select,textarea,.seg,.tl,[contenteditable]').length, edBtns:[...sum.querySelectorAll('button')].filter(b=>!['bSetX','bSumAdv','bSumEdit'].includes(b.id)).length}`);
ok(side.show && side.disp != 'none' && side.pos == 'fixed' && side.vis, 'the settings overview pulls up over the lobby', side);
ok(side.head && side.x && /locked/i.test(side.hint) && side.behind, 'the overview says settings are locked, and the lobby behind it waits', side);
ok(side.host == 'none' && side.bAdv == 'none' && side.bPre == 'none' && side.inputs == 0 && side.edBtns == 0, 'the sidebar is a read-only summary, not a second copy of the setup form, with no competing Advanced/Saved buttons', side);
ok(/Last man standing/.test(side.rows) && /Woodland/.test(side.rows) && /HumansUp to 7 · bots fill/.test(side.rows) && /PlayersUp to 8 can join/.test(side.rows) && /Monster/.test(side.rows), 'the overview shows the game as it is set: mode, map, players and monsters', side.rows);
ok(/When people can join/.test(side.rows) && !/anyone|only with the code|Kind of game|Public|Private/i.test(side.rows), 'the overview never shows who can join: that is chosen only when the game is made', side.rows);
ok(side.advBtn && side.advOff && side.edit && side.hasAdv, 'the host has Change settings there, and a button to the read-only advanced settings', side);
await E(`$('bSumAdv').click();0`); await p.waitForTimeout(80);
const adv = await J(`const a=$('lobAdvSum'),cs=getComputedStyle(a),r=a.getBoundingClientRect();return {show:$('lobby').classList.contains('showadv'), disp:cs.display, pos:cs.position, vis:r.width>100&&r.height>100, sumOff:getComputedStyle($('lobbySum')).display=='none', txt:$('sumAdv').textContent, n:$('sumAdv').children.length, inputs:a.querySelectorAll('input,select,textarea,.seg,.tl,[contenteditable]').length, edBtns:[...a.querySelectorAll('button')].filter(b=>b.id!='bAdvBack').length}`);
ok(adv.show && adv.disp != 'none' && adv.pos == 'fixed' && adv.vis && adv.sumOff, 'Advanced settings opens its own read-only sheet over the lobby', adv);
ok(adv.n >= 6 && /How dark/.test(adv.txt) && /Monster strength/.test(adv.txt) && adv.inputs == 0 && adv.edBtns == 0, 'Advanced settings shows the rest of the settings as rows, not controls', adv);
await E(`$('bAdvBack').click();0`); await p.waitForTimeout(60);
ok(await E(`!$('lobby').classList.contains('showadv')&&getComputedStyle($('lobbySum')).display!='none'`), 'Back returns from Advanced settings to the overview');
/* the host can go back to setup without leaving the lobby or kicking anyone; people can still join there */
const code0 = await E(`LB.code`), ppl0 = await E(`LB.players.length`);
await E(`$('bSetX').click();$('bLeave').click();0`); await p.waitForTimeout(100);
const edState = await J(`return {stage:LB.stage,code:LB.code,room:Net.room,locked:LB.locked,inlobby:$('lobby').classList.contains('inlobby'),sum:$('lobbySum').hidden,showset:$('lobby').classList.contains('showset'),bStage:!$('bStage').hidden,label:$('bStage').textContent,bGo:$('bGo').hidden,dis:$('sMap').querySelector('[data-v="4"]').disabled,note:$('lKind').textContent}`);
ok(edState.stage==1 && edState.code==code0 && edState.room==code0 && edState.locked==1 && !edState.inlobby && edState.sum && !edState.showset && edState.bStage && /Back to lobby/.test(edState.label) && edState.bGo && !edState.dis && /still open/.test(edState.note), 'Leave from the open lobby returns to the editable settings while the lobby, code and people stay', edState);
await E(`$('sMap').querySelector('[data-v="4"]').click();0`); await p.waitForTimeout(80);
ok(await E(`SET.opt.map`)==4 && await E(`LB.code`)==code0, 'the host can change settings in that setup');
const joined = await J(`const s0=Net.send;let out='';Net.send=(t,d)=>{if(t=='ok')out='ok';if(t=='no')out='no:'+d.why};Net.on.join({from:'zz',pid:'pzz',name:'Mara',code:LB.code,t:'join'});Net.send=s0;return {out,n:LB.players.length,has:LB.players.some(p=>p.name=='Mara')}`);
ok(joined.out=='ok' && joined.has && joined.n==ppl0+1, 'people can still join while the host is editing settings', joined);
await E(`$('bStage').click();0`); await p.waitForTimeout(120);
const back = await J(`return {stage:LB.stage,locked:LB.locked,code:LB.code,inlobby:$('lobby').classList.contains('inlobby'),bGo:!$('bGo').hidden,players:LB.players.length,hid:getComputedStyle($('hostOnly')).display=='none'}`);
ok(back.stage==0 && back.locked==1 && back.code==code0 && back.inlobby && back.bGo && back.players==ppl0+1 && back.hid, 'Back to lobby locks the settings again, keeps everybody and shows Start', back);
ok(await E(`LB.players.length`)==ppl0+1 && await E(`LB.code`)==code0, 'nobody was kicked and the lobby kept its code');
/* the Leave button in an open lobby goes back one step to this game's settings, not to the start of Play */
await E(`$('bLeave').click();0`);
const stepBack = await J(`return {stage:LB.stage,code:LB.code,room:Net.room,host:LB.host,inlobby:$('lobby').classList.contains('inlobby'),dis:['sMap','sMode'].every(i=>[...$(i).querySelectorAll('button:not([hidden])')].every(b=>!b.disabled))}`);
ok(stepBack.stage==1 && stepBack.code==code0 && stepBack.room==code0 && stepBack.host && !stepBack.inlobby && stepBack.dis, 'Leave from the lobby steps back to game settings with the game and its code still there', stepBack);
await E(`$('bStage').click();0`);
await E(`$('bLobbySet').click();$('bSumEdit').click();0`);
ok(await E(`LB.stage==1&&LB.code=='${code0}'&&$('lobbySum').hidden&&!document.querySelector('#lobby>.card').inert&&!$('lobby').classList.contains('inlobby')`), 'Change settings in the overview does the same');
await E(`$('bStage').click();0`);
/* Back (Esc, B, the browser's) puts a pop-up away before it leaves the lobby, one at a time */
await E(`$('bLobbySet').click();$('bSumAdv').click();$('bLeave').click();0`);
const one = await E(`!$('lobbySum').hidden&&$('lobAdvSum').hidden&&!LB.stage`); await E(`$('bLeave').click();0`);
ok(one && await E(`!lobPopOn()&&!LB.stage&&$('lobby').classList.contains('inlobby')`), 'Back closes the pop-up that is open, one at a time, and the lobby stays');
await E(`$('bLobbySet').click();$('lobby').click();0`); ok(await E(`!lobPopOn()`), 'a tap outside puts it away');
await E(`$('bLobbySet').click();0`); await p.waitForTimeout(60);
await E(`$('bSetX').click();0`);
ok(!(await E(`$('lobby').classList.contains('showset')`)), 'Close puts the settings summary away again');
/* the countdown is a small banner, the lobby stays usable while it counts, and the host can cancel it */
await E(`window.__T=0;beginCountdown();0`); await p.waitForTimeout(60);
const cd = await J(`const d=$('cd'),r=d.getBoundingClientRect(),x=$('bCdX');return {running:!!LB.cd, shown:!d.hidden, num:$('cdNum').textContent, cancel:!x.hidden, w:r.width, h:r.height, pe:getComputedStyle(d).pointerEvents, bpe:getComputedStyle(x).pointerEvents}`);
ok(cd.running && cd.shown && cd.num == '5' && cd.cancel && cd.bpe == 'auto', 'the host sees a visible start countdown with a Cancel button', cd);
ok(cd.w < 760 && cd.h < 130 && cd.pe == 'none', 'the countdown is a small banner, not a cover over the lobby, so edits stay possible', cd);
await E(`$('sRole').querySelector('[data-v=m]').click();0`);
const edit = await J(`return {role:SET.role, running:!!LB.cd, shown:!$('cd').hidden}`);
ok(edit.role == 'm' && edit.running && edit.shown, 'a player can still change their own choice while the countdown runs', edit);
await E(`$('bCdX').click();0`); await p.waitForTimeout(60);
const can = await J(`return {running:!!LB.cd, shown:!$('cd').hidden, cancel:$('bCdX').hidden, go:$('bGo').textContent}`);
ok(!can.running && !can.shown && can.cancel && can.go == 'Start the night', 'Cancel stops the countdown and the host can start again', can);
await E(`window.__T=1;0`);
const font = await J(`cdShow(3);const cs=getComputedStyle($('cd')),f=cs.fontFamily;cdHide();return {f,w:cs.fontWeight}`);
ok(/GW/.test(font.f) && !/system-ui/i.test(font.f), 'the countdown uses the site font, not the system font (' + font.f + ')', font);
/* a guest sees the same read-only summary and the countdown, without the host's Cancel button */
await E(`LB.host=false;LB.solo=false;LB.locked=1;LB.in=1;LB.cfg={...lobCfg(),name:"Maple's night"};show('lobby');lobbyUI();$('bLobbySet').click();0`);
const guest = await J(`return {sum:getComputedStyle($('lobbySum')).display!='none', rows:$('sumList').textContent, nr:$('sumList').children.length, advN:$('sumAdv').children.length, noEdit:$('bSumEdit').hidden&&getComputedStyle($('bSumEdit')).display=='none', advBtn:getComputedStyle($('bSumAdv')).display!='none', host:getComputedStyle($('hostOnly')).display, dis:[...$('hostOnly').querySelectorAll(':scope > section button')].every(b=>b.disabled), inputs:$('lobbySum').querySelectorAll('input,select,textarea,.seg,.tl').length}`);
ok(guest.sum && /Maple's night/.test(guest.rows) && /Last man standing/.test(guest.rows) && guest.noEdit && guest.advBtn && guest.host == 'none' && guest.dis && guest.inputs == 0, 'a guest can open the same read-only overview and cannot change anything there', guest);
ok(guest.nr == 7 && !/Gatling|Friendly fire|How dark/.test(guest.rows) && guest.advN >= 6, 'a guest sees only the main settings in the overview; Advanced settings has the rest', guest);
await E(`$('bSetX').click();LB.cfg={...LB.cfg,name:"Maple's night"};LB.in=1;LB.hold=null;G.phase='menu';Net.on.cd({from:LB.hostId,n:4});0`);
const gcdn = await J(`return {shown:!$('cd').hidden, num:$('cdNum').textContent, cancel:$('bCdX').hidden, pos:getComputedStyle($('cd')).position}`);
ok(gcdn.shown && gcdn.num == '4' && gcdn.cancel && gcdn.pos == 'fixed', 'a guest sees the countdown banner without a Cancel button', gcdn);
await E(`clearTimeout(Net.on.cd.t);Net.on.cd({from:LB.hostId,n:0,cancel:1});0`);
ok(await E(`$('cd').hidden`), 'the host cancelling the countdown hides the guest banner too');
await E(`LB.host=true;lobbyLeave();0`);
ok(await E(`!LB.locked&&!LB.code`), 'leaving the lobby unlocks the settings again');
} catch (e) { fails++; console.log('FAIL threw: ' + (e && e.stack || e)); }
await b.close(); if (errs.length) { fails++; console.log('FAIL page errors: ' + errs.slice(0, 3).join(' | ')) }
console.log(fails ? fails + ' failed' : 'lobby lock and tabs ok'); process.exit(fails ? 1 : 0);
