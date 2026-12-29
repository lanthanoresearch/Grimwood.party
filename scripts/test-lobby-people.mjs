// Owner follow-ups: sliders get a full line of their own on squeezed screens; the name flow is plain and opens on
// your current name; the random-name pool is large and numbers are added when it runs out; the open lobby is a
// people area (characters in the woods, ranks, no loadout names around the people, camera pulling back as
// more join); the torch swap in the menu no longer ignites aloud; and the first tap anywhere starts the sound.
// Usage: node scripts/test-lobby-people.mjs
import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
import {NAME_POOL, numberName} from '../server/social.js';
const root = dirname(dirname(fileURLToPath(import.meta.url))), require = createRequire(import.meta.url), {chromium} = require('playwright');
let fails = 0; const ok = (c, what, extra) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (extra !== undefined && !c ? ' ' + JSON.stringify(extra) : '')); if (!c) fails++ };
/* ---- the name pool and the numbered fallback, straight from the server code ---- */
const poolN = NAME_POOL.A.length * NAME_POOL.B.length;
ok(NAME_POOL.A.length >= 50 && NAME_POOL.B.length >= 50 && poolN >= 3000, 'the random-name pool is large (' + NAME_POOL.A.length + ' x ' + NAME_POOL.B.length + ' = ' + poolN + ')');
ok(NAME_POOL.A.every(a => NAME_POOL.B.every(b => (a + ' ' + b).length <= 14)), 'every name in the pool fits 14 letters');
for (const [base, n] of [['Quiet Heron', 2], ['Silver Willow', 12], ['Kestrel Thistle', 1234], ['Silver Willow', 1234567]]) {
  const s = numberName(base, n, 14);
  ok(s.length <= 14 && s.endsWith(' ' + n) && s != base, 'a taken name gets a number on the end: ' + base + ' -> ' + s);
}
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}}), errs = []; p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; localStorage.setItem('gw_q', '"low"'); });
await p.goto(pathToFileURL(join(root, 'index.html')).href); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify((()=>{${s}})())`));
try {
/* ---- the first tap anywhere starts the sound ---- */
if (await p.isVisible('#wY')) await E(`$('wY').click();0`);
await E(`dynScale=.3;0`);
const beforeTap = await E(`!!(typeof AU=='object'&&AU&&AU.ctx)`);
await p.mouse.click(4, 4); await p.waitForTimeout(350);
const afterTap = await J(`return {ctx:!!(AU.ctx), state:AU.ctx&&AU.ctx.state}`);
ok(!beforeTap && afterTap.ctx && afterTap.state == 'running', 'the first tap anywhere in the app starts the sound', afterTap);
if (await E(`!$('cust').hidden`)) await E(`closeCustNow();menuScene();show('menu');0`);
if (await E(`!$('dlg').hidden`)) await E(`dlgCancel();0`);

/* ---- body sliders get their own full line on squeezed screens ---- */
for (const [w, h] of [[844, 390], [640, 360], [360, 740]]) {
  await p.setViewportSize({width: w, height: h});
  await E(`window.__T=1;S.calm=1;S.txt=1;accApply();menuScene();openCust('body');for(let i=0;i<8;i++)tick(1/30);
    for(const a of document.getAnimations())try{a.finish()}catch(e){};0`);
  await p.waitForTimeout(80);
  const sl = await J(`const cb=$('cbody').getBoundingClientRect(),L=[...document.querySelectorAll('#cbody .cf.sl')].map(r=>{const h=r.querySelector('.cfh').getBoundingClientRect(),i=r.querySelector('input[type=range]').getBoundingClientRect();return {k:r.dataset.k,labBottom:h.bottom,inTop:i.top,inLeft:i.left,inW:i.width,inH:i.height,wantsAbove:h.bottom<=i.top+1,full:i.width>=cb.width*.72&&i.width>=140}});
    return {n:L.length, cbW:cb.width, L}`);
  ok(sl.n == 3 && sl.L.every(x => x.wantsAbove), w + 'x' + h + ': the label and value sit above each body slider', sl);
  ok(sl.L.every(x => x.full && x.inH >= 26), w + 'x' + h + ': each body slider has a full line of its own (not squeezed)', sl);
  await E(`closeCustNow();0`);
}

/* ---- the name flow: plain words, current name in the box, says it is taken by you ---- */
await p.setViewportSize({width: 1280, height: 720});
await E(`S.calm=1;menuScene();show('menu');ME.name='Quiet Heron';store.set('name',ME.name);openNameFlow();0`); await p.waitForTimeout(120);
const nm = await J(`const i=$('dlgB').querySelector('[data-k=nmi]');return {title:$('dlgT').textContent, p:$('dlgP')?$('dlgP').textContent:'', val:i.value, stat:$('dlgB').querySelector('[data-k=nmstat]').textContent, extra:$('dlgB').querySelectorAll('.nmrule,.nmnote2').length, btns:[...$('dlgR').children].map(b=>b.textContent)}`);
ok(nm.title == 'Please enter your name' && !nm.p, 'the name flow just says Please enter your name, with no developer explanation', nm);
ok(nm.val == 'Quiet Heron' && /taken by you/i.test(nm.stat) && nm.extra == 0 && nm.btns.join() == 'Cancel,OK', 'the box opens with your current name and says that name is taken by you', nm);
await E(`const i=$('dlgB').querySelector('[data-k=nmi]');i.value='Mossy Wren';i.dispatchEvent(new Event('input',{bubbles:true}));0`); await p.waitForTimeout(400);
const nm2 = await J(`return {stat:$('dlgB').querySelector('[data-k=nmstat]').textContent}`);
ok(/available/i.test(nm2.stat) && !/left today|first day|unique/i.test(nm2.stat), 'another free name just says it is available', nm2);
await E(`dlgCancel();0`);

/* ---- switching to a torch in the main menu makes no ignite sound ---- */
const tor = await J(`menuScene();show('menu');const c=G.ents[1];c.lt=null;c.tool=null;refreshHold(c);
  const st=+Object.keys(START_KIT).find(k=>START_KIT[k]=='torch');MENU.swap={st,from:'none',to:'torch',stage:1,t:.78,done:false};
  window.__sfx=[];const o=sfx;sfx=function(n){__sfx.push(n);return o.apply(this,arguments)};
  for(let i=0;i<6;i++)swapTick(c,.05);
  sfx=o;const r={lit:!!(c.lt&&c.lt.lit&&c.lt.k=='torch'),snd:__sfx.slice()};return r`);
ok(tor.lit && !tor.snd.includes('ignite'), 'lighting a torch from the loadout arrows in the menu stays silent', tor);

/* ---- the open lobby: everyone as figures in the woods, ranks, censored loadouts, camera pulling back ---- */
const names = ['Ada', 'Mara', 'Tobin', 'Ines', 'Callum', 'Ruth', 'Dale', 'Noor', 'Silas', 'June', 'Hale', 'Petra'];
async function lobby(w, h, n) {
  await p.setViewportSize({width: w, height: h});
  await E(`window.__T=1;S.calm=1;S.ff=true;menuScene();hostGame(0);LB.stage=0;LB.locked=1;
    const N=${n},NM=${JSON.stringify(names)};
    if(N>1){ME.savedLo=[{id:'lt1',name:'Summer',ic:'leaf',ap:{}},{id:'lt2',name:'Winter',ic:'snow',ap:{ol:8}}];ME.savedCur='lt1';LB.loadId='';}
    LB.players=[{id:Net.id,pid:'me',name:ME.name||'Ada',ap:cleanAp({}),role:'h',load:'My Loadout',st:{n:7,s:3,k:1}}];
    for(let i=1;i<N;i++)LB.players.push({id:'p'+i,pid:'p'+i,name:NM[i-1],ap:cleanAp({ol:i%9,st:i%5,hat:i%4,sh:i%3}),role:i==1?'m':'h',load:'Loadout '+i,st:{n:(i-1)*12,s:(i-1)*7,k:i%3}});
    if(N>1)LB.players[1].load='Fucking Loadout';
    lobbyUI();LOB_SC.d=0;
    for(let i=0;i<2;i++){tick(1/30)}
    0`);
  await p.waitForTimeout(100);
  return J(`const st=$('lobStage').getBoundingClientRect();const tags=[...document.querySelectorAll('#lobTags .ltag')];
    const vis=tags.filter(d=>d.style.display!='none'&&d.textContent);
    const xs=vis.map(d=>{const r=d.getBoundingClientRect();return r.left+r.width/2}).filter(x=>x>0);
    return {inlobby:$('lobby').classList.contains('inlobby'),ents:G.ents.length,extras:G.ents.filter(e=>e._lob).length,rigs:G.ents.filter(e=>e._lob&&e.rig&&e.rig.w&&e.rig.w.pel).length,
      cols:LOB_SC.cols,rows:LOB_SC.rows,d:LOB_SC.d,tags:tags.length,vis:vis.length,tagTxt:tags.map(d=>d.textContent),plist:$('plist').textContent,
      stage:[st.left,st.top,st.width,st.height],tagCx:xs.length?Math.min(...xs):0,tagCx2:xs.length?Math.max(...xs):0,
      mid:[menuAt(0,LOB_RINGZ)[0],menuAt(0,LOB_RINGZ)[2]], kx:lobRingKx(), poses:G.ents.filter(e=>e._lob).map(e=>[e.pos[0],e.pos[2],e.yaw,e.look]),
      overlap:(()=>{const L=[...tags].filter(d=>d.style.display!='none').map(d=>d.getBoundingClientRect());let bad=0;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(L[i].left<L[j].right-2&&L[j].left<L[i].right-2&&L[i].top<L[j].bottom-2&&L[j].top<L[i].bottom-2){bad++;if(bad>4)return bad}return bad})(),
      noLo:!/loadout/i.test($('plist').textContent+' '+tags.map(d=>d.textContent).join(' ')),
      loadRaw:/fucking/i.test($('plist').textContent+' '+tags.map(d=>d.textContent).join(' '))}`);
}
ok(await E(`lobRankName({n:0})=='Newcomer' && lobRankName({n:7,s:3,k:1})=='Wanderer' && lobRank({n:50,s:30,k:4}).pts > lobRank({n:7,s:3,k:1}).pts`), 'the rank grows with nights played, survived and monster kills');
ok(await E(`lobRankName({n:500,s:500,k:500})=='Legend' && lobRank({n:1}).name=='Newcomer'`), 'ranks have a top tier and a starting tier');
const one = await lobby(1280, 720, 1), few = await lobby(1280, 720, 4), many = await lobby(1280, 720, 12);
ok(one.inlobby && one.extras == 0 && one.tags == 1 && one.tagTxt[0].includes('Wanderer') && one.noLo, 'one player in the lobby: your own figure and a tag with your name and rank only', one);
ok(few.inlobby && few.extras == 3 && few.rigs == 3 && few.tags == 4 && few.vis == 4 && /Wanderer/.test(few.plist) && /Newcomer/.test(few.plist), 'four players in the lobby: everyone stands in the woods and the list shows names and ranks', few);
ok(few.tagTxt.every(t => /Newcomer|Wanderer|Woodsman|Tracker|Nightwatch|Survivor|Old Hand|Legend/.test(t) && !/loadout/i.test(t)) && few.noLo, 'every tag shows a name and a rank, with no loadout on it', few.tagTxt);
ok(!few.loadRaw && few.noLo, 'no loadout name shows in the people list or over the figures (the outfits are seen on the figures), so a rude one has nowhere to show', {plist: few.plist, tags: few.tagTxt});
/* your loadout: a button with icon and name in the sidebar (it opens the sheet); nothing on your tag */
const lo0 = await J(`const b=$('bLobLoad'),L=lobLoadList(),t=$('lobTags').querySelector('.ltag.me');return {b:!!b, icon:!!(b&&b.querySelector('.loIco svg')), txt:b?b.textContent:'', n:L.length, tagSw:!!(t&&t.querySelector('.lsw,.lswB,.lswI,.lswN,.lld')), tagTxt:t?t.textContent:'', aria:t?t.getAttribute('aria-label'):null, pe:!!(t&&t.querySelector('button'))}`);
ok(lo0.b && lo0.icon && lo0.n >= 1 && lo0.txt.trim().length > 1 && !lo0.tagSw && !lo0.pe && !lo0.aria && !/loadout/i.test(lo0.tagTxt), 'the lobby shows your loadout button with its icon, and no loadout control or name over your head', lo0);
await E(`$('bLobLoad').click();0`); await p.waitForTimeout(100);
const sheet = await J(`const s=$('lobLo'),r=s.getBoundingClientRect(),cards=[...document.querySelectorAll('#lobLoList .lobcard')];return {show:!s.hidden&&getComputedStyle(s).display!='none'&&r.width>100&&r.height>100, cards:cards.length, icons:cards.filter(c=>c.querySelector('.lobpick .loIco svg')).length, main:cards.every(c=>c.querySelectorAll('.lobm').length>=3), det:cards.every(c=>c.querySelector('.lobdet')), edits:[...s.querySelectorAll('input,select,textarea')].length, editWords:cards.some(c=>/\b(Edit|Rename|Remove|New loadout)\b/.test(c.textContent)), cur:cards.filter(c=>c.classList.contains('cur')).length}`);
ok(sheet.show && sheet.cards == lo0.n && sheet.icons == lo0.n && sheet.main && sheet.det && sheet.edits == 0 && !sheet.editWords && sheet.cur == 1, 'the loadout sheet shows every loadout with its icon, main numbers and an All details button, with no way to edit', sheet);
await E(`$('lobLoList').querySelector('.lobdet').click();0`); await p.waitForTimeout(80);
const det = await J(`const d=$('lobLoD'),r=d.getBoundingClientRect();return {show:!d.hidden&&getComputedStyle(d).display!='none'&&r.width>100&&r.height>100, rows:d.querySelectorAll('.lobdrow').length, name:$('lobLoDT').textContent, edit:[...d.querySelectorAll('input,select,textarea')].length, listHidden:$('lobLo').hidden}`);
ok(det.show && det.rows >= 8 && det.edit == 0 && det.listHidden, 'All details opens the rest of the loadout read-only, with Back to the list', det);
await E(`$('bLobLoBack').click();0`); await p.waitForTimeout(60);
const picked = await J(`const cards=[...document.querySelectorAll('#lobLoList .lobpick')],other=cards.find(b=>b.getAttribute('aria-pressed')!='true');const was=lobLoadName();if(other){other.click();for(let i=0;i<2;i++)tick(1/30)}return {was,n:cards.length}`);
await p.waitForTimeout(80);
const afterPick = await J(`const t=$('lobTags').querySelector('.ltag.me'),b=$('bLobLoad');return {name:lobLoadName(),tag:t?t.textContent:'',btn:b?b.textContent:'',closed:$('lobLo').hidden,own:(LB.players.find(p=>p.id==Net.id)||{}).load}`);
ok(picked.n > 1 && afterPick.name != picked.was && afterPick.own == afterPick.name && afterPick.btn.includes(afterPick.name) && !/loadout/i.test(afterPick.tag) && afterPick.closed, 'picking a loadout in the sheet wears it, closes the sheet and updates your loadout button (the tag stays name and rank)', {picked, afterPick});
/* no switch over your head and no hidden shortcuts: the loadout sheet is the only way to pick (tested above) */
const noSw = await J(`const t=$('lobTags').querySelector('.ltag.me'),r=t.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+5,before=lobLoadName();
 document.activeElement&&document.activeElement.blur();
 const ev=(k,cx)=>new PointerEvent(k,{bubbles:true,pointerId:7,pointerType:'touch',clientX:cx,clientY:y});
 t.dispatchEvent(ev('pointerdown',x));t.dispatchEvent(ev('pointerup',x-80));
 for(const key of ['ArrowRight','ArrowLeft'])document.body.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
 for(let i=0;i<2;i++)tick(1/30);
 return {before,cycle:typeof lobLoadCycle,sw:document.querySelectorAll('#lobTags .lsw, #lobTags .lswB, #lobTags .lswI, #lobTags .lswN, #lobTags .lld, #lobTags .myload').length,pe:getComputedStyle(t).pointerEvents}`);
await p.waitForTimeout(60);
const noSw2 = await J(`return {name:lobLoadName()}`);
ok(noSw2.name == noSw.before && noSw.cycle == 'undefined' && noSw.sw == 0 && noSw.pe == 'none', 'no switch over your head, no arrow-key or swipe shortcut: your loadout changes only from the sheet', {before: noSw.before, after: noSw2, noSw});
/* the camera walks around the group, so you can look at everybody from every side */
const cam0 = await J(`return {pos:CAMV.pos.slice(),yaw:LOB_SC.orb.yaw,pitch:LOB_SC.orb.pitch,poses:G.ents.filter(e=>e._lob).map(e=>[e.pos[0],e.pos[1],e.pos[2],e.yaw,e.look])}`);
const orb = await J(`const st=$('lobStage'),r=st.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 const ev=(k,dx,dy)=>new PointerEvent(k,{bubbles:true,pointerId:9,pointerType:'touch',button:0,buttons:1,clientX:x+dx,clientY:y+dy});
 st.dispatchEvent(ev('pointerdown',0,0));st.dispatchEvent(ev('pointermove',-220,80));st.dispatchEvent(ev('pointerup',-220,80));
 tick(1/30);return {yaw:LOB_SC.orb.yaw,pitch:LOB_SC.orb.pitch,pos:CAMV.pos.slice()}`);
ok(Math.abs(orb.yaw) > .6 && Math.abs(orb.pitch) > .1 && Math.hypot(orb.pos[0] - cam0.pos[0], orb.pos[2] - cam0.pos[2]) > .8, 'dragging the people area turns the camera around the group', {cam0, orb});
const orb2 = await J(`const st=$('lobStage'),r=st.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;const ev=(k,dx)=>new PointerEvent(k,{bubbles:true,pointerId:9,pointerType:'touch',button:0,buttons:1,clientX:x+dx,clientY:y});
 st.dispatchEvent(ev('pointerdown',0));st.dispatchEvent(ev('pointermove',520));st.dispatchEvent(ev('pointerup',520));tick(1/30);return {yaw:LOB_SC.orb.yaw,pos:CAMV.pos.slice()}`);
ok(Math.abs(orb2.yaw - orb.yaw) > 1, 'the drag can go on around the whole group, not only a little way', {first: orb.yaw, second: orb2.yaw});
const still = await J(`return G.ents.filter(e=>e._lob).map(e=>[e.pos[0],e.pos[1],e.pos[2],e.yaw,e.look])`);
ok(still.length == cam0.poses.length && still.every((q, i) => Math.hypot(q[0] - cam0.poses[i][0], q[2] - cam0.poses[i][2]) < .001 && Math.abs(q[3] - cam0.poses[i][3]) < .001 && Math.abs(q[4] - cam0.poses[i][4]) < .001), 'the people hold their pose while the camera goes around them (they do not move or turn)', {before: cam0.poses, after: still});
ok(many.inlobby && many.extras == 11 && many.rigs == 11 && many.tags == 12 && many.vis >= 8, 'twelve players fit in the lobby as figures and tags (up to 12)', many);
const ring = {rad: many.poses.map(q => Math.hypot((q[0] - many.mid[0]) / many.kx, q[1] - many.mid[1])), face: many.poses.map(q => Math.atan2((q[0] - many.mid[0]) / many.kx, q[1] - many.mid[1])), yaw: many.poses.map(q => q[2])};
const radMin = Math.min(...ring.rad), radMax = Math.max(...ring.rad), gap = Math.min(...ring.rad.map((r, i) => ring.rad.map((s, j) => i == j ? 9 : Math.hypot(many.poses[i][0] - many.poses[j][0], many.poses[i][1] - many.poses[j][1]))).flat());
ok(radMax - radMin < .06 && radMin > 1.5 && gap > .8, 'the group poses in one circle, spread out with room between each person', {radMin, radMax, gap});
ok(ring.face.every((f, i) => Math.abs(Math.atan2(Math.sin(f - ring.yaw[i]), Math.cos(f - ring.yaw[i]))) < .01), 'each person faces out of the circle', ring);
ok(many.d > one.d * 1.45, 'the camera pulls back as more players join (1 player d=' + one.d.toFixed(2) + ', 12 players d=' + many.d.toFixed(2) + ')', {one: one.d, many: many.d});
ok(many.vis >= 8 && many.tagCx > many.stage[0] && many.tagCx2 < many.stage[0] + many.stage[2] && many.overlap <= 2, 'the labels sit inside the stage over the figures, without piling up', many);
const ctr = await J(`const st=$('lobStage').getBoundingClientRect(),mp=menuAt(0,LOB_RINGZ),q=nahPix([mp[0],terrainH(mp[0],mp[2])+.9,mp[2]]);
  const f=Math.min(.78,Math.max(.58,.38+LOB_SC.rows*46/st.height));return {dx:q[0]-(st.left+st.width/2),dy:q[1]-(st.top+st.height*f),f}`);
ok(Math.abs(ctr.dx) < 6 && Math.abs(ctr.dy) < 6 && ctr.f >= .58, 'the group sits in the stage area with room above the heads for the labels', ctr);
/* stats carried over the wire (make room for the two newcomers) */
await E(`LB.players.length=10;SET.max=12;Net.send=((s)=>(t,d)=>{window.__sent=window.__sent||{};window.__sent[t]=d})(Net.send);Net.on.join({from:'zz',pid:'pzz',name:'Mara',code:LB.code,t:'join',st:{n:9,s:4,k:2}});Net.on.join({from:'yy',pid:'pyy',name:'Evil',code:LB.code,t:'join',st:{n:-5,s:1e20,k:'x'}});0`);
const joined = await J(`return {a:LB.players.find(p=>p.id=='zz'),b:LB.players.find(p=>p.id=='yy'),push:(__sent.lob&&__sent.lob.P||[]).find(p=>p.id=='zz')}`);
ok(joined.a && joined.a.st.n == 9 && joined.a.st.s == 4 && joined.a.st.k == 2 && joined.b.st.n === 0 && joined.b.st.k === 0, 'a joining player\'s stats come with them and are clamped', {a: joined.a && joined.a.st, b: joined.b && joined.b.st});
ok(joined.push && joined.push.st && joined.push.st.n == 9 && !('pid' in joined.push), 'the host\'s lobby broadcast carries everyone\'s stats for ranks');
/* back to settings: the scene and its figures are cleared, and come back with the lobby */
await E(`editSettings();tick(1/30);tick(1/30);0`);
const off = await J(`return {inlobby:$('lobby').classList.contains('inlobby'), ents:G.ents.length, extras:G.ents.filter(e=>e._lob).length, tags:$('lobTags').childElementCount}`);
ok(!off.inlobby && off.extras == 0 && off.ents == 2 && off.tags == 0, 'leaving the lobby takes the people scene away and restores the menu stage', off);
const orbOff = await J(`return {yaw:LOB_SC.orb.yaw,pitch:LOB_SC.orb.pitch}`);
ok(orbOff.yaw == 0 && orbOff.pitch == 0, 'a new lobby starts with the camera in front of the group again', orbOff);
await E(`$('bStage').click();LOB_SC.d=0;for(let i=0;i<2;i++)tick(1/30);0`);
const back = await J(`return {inlobby:$('lobby').classList.contains('inlobby'), extras:G.ents.filter(e=>e._lob).length, tags:$('lobTags').childElementCount}`);
ok(back.inlobby && back.extras == 11 && back.tags == 12, 'coming back to the lobby brings the people and labels back (up to 12)', back);
/* small screens: stage above or beside the list, labels still inside the stage */
const side = await lobby(844, 390, 6);
ok(side.inlobby && side.vis >= 5 && side.tags == 6 && side.tagCx2 <= side.stage[0] + side.stage[2] + 1, 'sideways phone: the people scene gets its own room beside the list', side);
const up = await lobby(360, 740, 6);
ok(up.inlobby && up.vis >= 5 && up.tags == 6 && up.tagCx >= up.stage[0] - 1 && up.tagCx2 <= up.stage[0] + up.stage[2] + 1, 'upright phone: the people scene sits above the list', up);
} catch (e) { fails++; console.log('FAIL threw: ' + (e && e.stack || e)); }
await b.close(); if (errs.length) { fails++; console.log('FAIL page errors: ' + errs.slice(0, 4).join(' | ')) }
console.log(fails ? fails + ' failed' : 'lobby people and follow-ups ok'); process.exit(fails ? 1 : 0);
