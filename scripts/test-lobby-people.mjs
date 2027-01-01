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

/* ---- body sliders have room: a full line sideways, beside their word on an upright phone (so all three stay in sight) ---- */
for (const [w, h] of [[844, 390], [640, 360], [360, 740]]) {
  await p.setViewportSize({width: w, height: h});
  await E(`window.__T=1;S.calm=1;S.txt=1;accApply();menuScene();openCust('body');for(let i=0;i<8;i++)tick(1/30);
    for(const a of document.getAnimations())try{a.finish()}catch(e){};0`);
  await p.waitForTimeout(80);
  const sl = await J(`const cb=$('cbody').getBoundingClientRect(),L=[...document.querySelectorAll('#cbody .cf.sl')].map(r=>{const h=r.querySelector('.cfh').getBoundingClientRect(),i=r.querySelector('input[type=range]').getBoundingClientRect();return {k:r.dataset.k,labBottom:h.bottom,clear:[...r.querySelectorAll('.cfl,.cfv')].every(e=>{const q=e.getBoundingClientRect();return q.width>0&&(q.right<=i.left+1||q.left>=i.right-1)}),inTop:i.top,inLeft:i.left,inW:i.width,inH:i.height,wantsAbove:h.bottom<=i.top+1,full:i.width>=cb.width*.72&&i.width>=140}});
    return {n:L.length, cbW:cb.width, L}`);
  if (h > w) { ok(sl.n == 3 && sl.L.every(x => x.clear && x.inW >= 150 && x.inH >= 32), w + 'x' + h + ': each body slider is long enough, clear of its word and value', sl); continue }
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

/* ---- the open lobby: everyone as figures in the woods, ranks, no tags or loadouts floating over anyone, camera pulling back ---- */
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
  return J(`const N0=${n},st=$('lobStage').getBoundingClientRect(),pr=$('pbox').getBoundingClientRect();
    const tags=document.querySelectorAll('#lobTags,.ltag,.lnm,.lrk,.lsw,.lld,.myload').length,kids=[...$('lobStage').querySelectorAll('*')].length;
    return {inlobby:$('lobby').classList.contains('inlobby'),ents:G.ents.length,extras:G.ents.filter(e=>e._lob).length,rigs:G.ents.filter(e=>e._lob&&e.rig&&e.rig.w&&e.rig.w.pel).length,
      d:LOB_SC.d,tags,kids,plist:$('plist').textContent,
      stage:[st.left,st.top,st.width,st.height],list:[pr.left,pr.top,pr.width,pr.height],stageTxt:$('lobStage').textContent,
      R:lobRingR(N0),kx:lobRingKx(),ring:LOB_SC.L.map((q,i)=>{const e=lobScenePlayerEnt(LOB_SC.roster[i]),a=lobAt(q.x,q.z),b=lobAt(q.x+q.ox,q.z+q.oz),h=lobPx(add(e.rig.w.hea,[0,.12,0])),f=lobPx(e.pos);return {x:q.x,z:q.z,p:[e.pos[0],e.pos[2]],off:Math.hypot(e.pos[0]-b[0],e.pos[2]-b[2]),pair:!!LOB_SC.roster[i].mate,yaw:wrapA(e.yaw-menuR.yaw),h,f}}),
      noLo:!/loadout/i.test($('plist').textContent+' '+$('lobStage').textContent),
      loadRaw:/fucking/i.test($('plist').textContent+' '+$('lobStage').textContent)}`);
}
ok(await E(`levelTag({n:0},'h')=='New player' && levelTag({n:7,s:3,k:1},'h')=='Camper, hunter' && levelTag(lobStClean({n:60,g:60,v:40,rl:{c:[60,40,0,0,60],h:{hunt:[50,32,0,30,30],obj:[10,8,0,4,4]}}}),'h','hunt')=='Survivor, hunter (Hunt)'`), 'the level comes from the games of the role and the mode, also after its way over the net (the rest: test-levels)');
const one = await lobby(1280, 720, 1), few = await lobby(1280, 720, 4), many = await lobby(1280, 720, 12);
ok(one.inlobby && one.extras == 0 && one.tags == 0 && one.kids == 0 && /Camper, hunter/.test(one.plist) && one.noLo, 'one player in the lobby: your own figure in the woods, and nothing floating over it', one);
ok(few.inlobby && few.extras == 3 && few.rigs == 3 && few.tags == 0 && few.kids == 0 && /Camper, hunter/.test(few.plist) && /New player/.test(few.plist), 'four players in the lobby: everyone stands in the woods and the list shows names and ranks', few);
ok(!few.loadRaw && few.noLo && !/loadout/i.test(few.stageTxt), 'no loadout name shows in the people list or over the figures (the outfits are seen on the figures), so a rude one has nowhere to show', {plist: few.plist, stage: few.stageTxt});
/* your loadout: a button with icon and name in the sidebar (it opens the sheet); no tag over your head or anyone else's */
const lo0 = await J(`const b=$('bLobLoad'),L=lobLoadList();return {b:!!b, icon:!!(b&&b.querySelector('.loIco svg')), txt:b?b.textContent:'', n:L.length, tags:document.querySelectorAll('#lobTags,.ltag,.lsw,.lld,.myload').length, kids:[...$('lobStage').querySelectorAll('*')].length}`);
ok(lo0.b && lo0.icon && lo0.n >= 1 && lo0.txt.trim().length > 1 && lo0.tags == 0 && lo0.kids == 0, 'the lobby shows your loadout button with its icon, and no tag or control over your head', lo0);
await E(`$('bLobLoad').click();0`); await p.waitForTimeout(100);
const sheet = await J(`const s=$('lobLo'),r=s.getBoundingClientRect(),cards=[...document.querySelectorAll('#lobLoList .lobcard')];return {show:!s.hidden&&getComputedStyle(s).display!='none'&&r.width>100&&r.height>100, cards:cards.length, icons:cards.filter(c=>c.querySelector('.lobpick .loIco svg')).length, main:cards.every(c=>c.querySelectorAll('.lobm').length>=3), det:cards.every(c=>c.querySelector('.lobdet')), edits:[...s.querySelectorAll('input,select,textarea')].length, editWords:cards.some(c=>/\b(Edit|Rename|Remove|New loadout)\b/.test(c.textContent)), cur:cards.filter(c=>c.classList.contains('cur')).length}`);
ok(sheet.show && sheet.cards == lo0.n && sheet.icons == lo0.n && sheet.main && sheet.det && sheet.edits == 0 && !sheet.editWords && sheet.cur == 1, 'the loadout sheet shows every loadout with its icon, main numbers and an All details button, with no way to edit', sheet);
await E(`$('lobLoList').querySelector('.lobdet').click();0`); await p.waitForTimeout(80);
const det = await J(`const d=$('lobLoD'),r=d.getBoundingClientRect();return {show:!d.hidden&&getComputedStyle(d).display!='none'&&r.width>100&&r.height>100, rows:d.querySelectorAll('.lobdrow').length, name:$('lobLoDT').textContent, edit:[...d.querySelectorAll('input,select,textarea')].length, listHidden:$('lobLo').hidden}`);
ok(det.show && det.rows >= 8 && det.edit == 0 && det.listHidden, 'All details opens the rest of the loadout read-only, with Back to the list', det);
await E(`$('bLobLoBack').click();0`); await p.waitForTimeout(60);
const picked = await J(`const cards=[...document.querySelectorAll('#lobLoList .lobpick')],other=cards.find(b=>b.getAttribute('aria-pressed')!='true');const was=lobLoadName();if(other){other.click();for(let i=0;i<2;i++)tick(1/30)}return {was,n:cards.length}`);
await p.waitForTimeout(80);
const afterPick = await J(`const b=$('bLobLoad');return {name:lobLoadName(),btn:b?b.textContent:'',closed:$('lobLo').hidden,own:(LB.players.find(p=>p.id==Net.id)||{}).load,tags:document.querySelectorAll('#lobTags,.ltag').length}`);
ok(picked.n > 1 && afterPick.name != picked.was && afterPick.own == afterPick.name && afterPick.btn.includes(afterPick.name) && afterPick.closed && afterPick.tags == 0, 'picking a loadout in the sheet wears it, closes the sheet and updates your loadout button (nothing floats over your head)', {picked, afterPick});
/* no popups over anyone, no switch, no hidden shortcuts: the loadout sheet is the only way to pick (tested above) */
const noSw = await J(`const st=$('lobStage'),r=st.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,before=lobLoadName();
 document.activeElement&&document.activeElement.blur();
 const ev=(k,cx,cy)=>new PointerEvent(k,{bubbles:true,pointerId:7,pointerType:'touch',button:0,buttons:1,clientX:cx,clientY:cy});
 st.dispatchEvent(ev('pointerdown',x,y));st.dispatchEvent(ev('pointerup',x-80,y));
 for(const key of ['ArrowRight','ArrowLeft'])document.body.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
 for(let i=0;i<2;i++)tick(1/30);
 return {before,cycle:typeof lobLoadCycle,sw:document.querySelectorAll('#lobTags,.ltag,.lsw,.lswB,.lswI,.lswN,.lld,.myload').length}`);
await p.waitForTimeout(60);
const noSw2 = await J(`return {name:lobLoadName()}`);
ok(noSw2.name == noSw.before && noSw.cycle == 'undefined' && noSw.sw == 0, 'no popups or switches over anyone (you or other players), no arrow-key or swipe shortcut: your loadout changes only from the sheet', {before: noSw.before, after: noSw2, noSw});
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
/* up and down as in a night (owner message 336): dragging down looks down on them, up looks up; a real mouse, a real finger and
   the right stick alike, and turned round for whoever flips up and down */
{
  const look = () => J(`LOB_SC.orb.yaw=LOB_SC.orb.pitch=0;tick(1/30);return {y:CAMV.pos[1],d:MENU.camInfo.D[1]}`), now = () => J(`tick(1/30);return {y:CAMV.pos[1],d:MENU.camInfo.D[1],yaw:LOB_SC.orb.yaw}`);
  const [cx, cy] = await J(`const r=$('lobStage').getBoundingClientRect();return [r.left+r.width*.6,r.top+r.height/2]`), cdp = await p.context().newCDPSession(p);
  const mouse = async dy => { await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx, cy + dy, {steps: 5}); await p.mouse.up() };
  const finger = async dy => { const t = (type, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type == 'touchEnd' ? [] : [{x: cx, y}]}); await t('touchStart', cy); for (let i = 1; i < 6; i++) await t('touchMove', cy + dy * i / 5); await t('touchEnd') };
  const stick = async dy => { await E(`window.__gp=navigator.getGamepads;navigator.getGamepads=()=>[{id:'pad',index:0,connected:true,mapping:'standard',timestamp:1,axes:[0,0,0,${Math.sign(dy)}],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];PREST[1]={k:'0:pad',x:0,y:0,t:performance.now(),o:[0,0]};NV.mode='pad';for(let i=0;i<8;i++)tick(1/30);navigator.getGamepads=window.__gp;NV.mode='';0`) };
  for (const [who, go, dev] of [['the mouse', mouse, 'kb'], ['a finger', finger, 'touch'], ['the right stick', stick, 'pad']]) for (const flip of [0, 1]) {
    await E(`ctlSet('i','${dev}',${!!flip});0`); const a = await look(); await go(90); const down = await now(); await look(); await go(-90); const up = await now(); await E(`ctlSet('i','${dev}',null);0`);
    const s = flip ? -1 : 1; ok((down.y - a.y) * s > .1 && (down.d - a.d) * s < -.01 && (up.y - a.y) * s < -.1 && (up.d - a.d) * s > .01, `${who}${flip ? ', flipped' : ''}: down looks ${flip ? 'up at' : 'down on'} them, up the other way`, {a, down, up});
  }
  /* dragged far past the end, the way back starts at once */
  await look(); await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx, cy - 280, {steps: 6}); const lo = await now(); await p.mouse.move(cx, cy - 240, {steps: 3}); const bk = await now(); await p.mouse.up();
  ok(bk.y > lo.y + .05, 'past the end of the way, dragging back moves the view at once', {lo, bk}); await look();
}
const still = await J(`return G.ents.filter(e=>e._lob).map(e=>[e.pos[0],e.pos[1],e.pos[2],e.yaw,e.look])`);
ok(still.length == cam0.poses.length && still.every((q, i) => Math.hypot(q[0] - cam0.poses[i][0], q[2] - cam0.poses[i][2]) < .001 && Math.abs(q[3] - cam0.poses[i][3]) < .001), 'the people stay where they stand while the camera goes around them (they look about, but do not move or turn)', {before: cam0.poses, after: still});
ok(many.inlobby && many.extras == 11 && many.rigs == 11 && many.tags == 0 && many.kids == 0, 'twelve players fit in the lobby as figures (up to 12), with no tags over them', many);
/* one wide ring round the fire (docs/work/lobby-ring.md); two together stand closer to each other than the rest */
const rad = many.ring.map(q => Math.hypot(q.x / many.kx, q.z) / many.R), gaps = many.ring.flatMap((a, i) => many.ring.slice(i + 1).map(b => ({d: Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]), two: a.pair && b.pair})));
ok(Math.max(...rad) - Math.min(...rad) < .06 && many.R > 3 && many.ring.every(q => q.off < .05) && gaps.every(g => g.d > (g.two ? .38 : .8)), 'the group stands in one wide ring, each at their place, with room between them', {rad, R: many.R, off: many.ring.map(q => q.off), gaps: gaps.map(g => +g.d.toFixed(2)).sort((a, b) => a - b).slice(0, 5)});
ok(many.ring.every(q => Math.abs(q.yaw) < 1.75), 'nobody has their back to you', many.ring.map(q => q.yaw));
ok(many.d > one.d * 1.45, 'the camera pulls back as more players join (1 player d=' + one.d.toFixed(2) + ', 12 players d=' + many.d.toFixed(2) + ')', {one: one.d, many: many.d});
ok(many.tags == 0 && many.kids == 0 && many.stage[2] > 300 && many.stage[3] > 300, 'nothing floats over the people: the stage holds only the woods scene', {tags: many.tags, kids: many.kids, stage: many.stage});
ok(many.ring.every(q => q.h && q.f && q.h[0] > many.stage[0] && q.h[0] < many.stage[0] + many.stage[2] && q.h[1] > many.stage[1] && q.f[1] < many.stage[1] + many.stage[3]), 'all twelve are in the free part of the screen, from head to foot', {stage: many.stage, at: many.ring.map(q => [q.h, q.f])});
/* stats carried over the wire (make room for the two newcomers) */
await E(`LB.players.length=10;SET.max=12;Net.send=((s)=>(t,d)=>{window.__sent=window.__sent||{};window.__sent[t]=d})(Net.send);Net.on.join({from:'zz',pid:'pzz',name:'Mara',code:LB.code,t:'join',st:{n:9,s:4,k:2}});Net.on.join({from:'yy',pid:'pyy',name:'Evil',code:LB.code,t:'join',st:{n:-5,s:1e20,k:'x'}});0`);
const joined = await J(`return {a:LB.players.find(p=>p.id=='zz'),b:LB.players.find(p=>p.id=='yy'),push:(__sent.lob&&__sent.lob.P||[]).find(p=>p.id=='zz')}`);
ok(joined.a && joined.a.st.n == 9 && joined.a.st.s == 4 && joined.a.st.k == 2 && joined.b.st.n === 0 && joined.b.st.k === 0, 'a joining player\'s stats come with them and are clamped', {a: joined.a && joined.a.st, b: joined.b && joined.b.st});
ok(joined.push && joined.push.st && joined.push.st.n == 9 && !('pid' in joined.push), 'the host\'s lobby broadcast carries everyone\'s stats for ranks');
/* back to settings: the scene and its figures are cleared, and come back with the lobby */
await E(`editSettings();tick(1/30);tick(1/30);0`);
const off = await J(`return {inlobby:$('lobby').classList.contains('inlobby'), ents:G.ents.length, extras:G.ents.filter(e=>e._lob).length, tags:document.querySelectorAll('#lobTags,.ltag').length, kids:[...$('lobStage').querySelectorAll('*')].length}`);
ok(!off.inlobby && off.extras == 0 && off.ents == 2 && off.tags == 0 && off.kids == 0, 'leaving the lobby takes the people scene away and restores the menu stage', off);
const orbOff = await J(`return {yaw:LOB_SC.orb.yaw,pitch:LOB_SC.orb.pitch}`);
ok(orbOff.yaw == 0 && orbOff.pitch == 0, 'a new lobby starts with the camera in front of the group again', orbOff);
await E(`$('bStage').click();LOB_SC.d=0;for(let i=0;i<2;i++)tick(1/30);0`);
const back = await J(`return {inlobby:$('lobby').classList.contains('inlobby'), extras:G.ents.filter(e=>e._lob).length, tags:document.querySelectorAll('#lobTags,.ltag').length}`);
ok(back.inlobby && back.extras == 11 && back.tags == 0, 'coming back to the lobby brings the people back (up to 12), with no tags', back);
/* small screens: stage above or beside the list, still no tags */
const side = await lobby(844, 390, 6);
ok(side.inlobby && side.extras == 5 && side.tags == 0 && side.stage[0] >= side.list[0] + side.list[2] - 2 && side.stage[2] > 300 && side.stage[3] > 200, 'sideways phone: the people scene gets its own room beside the list', side);
const up = await lobby(360, 740, 6);
ok(up.inlobby && up.extras == 5 && up.tags == 0 && up.stage[1] + up.stage[3] <= up.list[1] + 2 && up.stage[2] > 250, 'upright phone: the people scene sits above the list', up);
/* your pose: a button for the next one, all of them when held or from its arrow, by mouse, finger and keys; remembered (docs/work/lobby-ring.md) */
await lobby(1280, 720, 6); {
  const st = () => J(`return {po:lobPo(),n:$('poseN').textContent,open:!$('poseBox').hidden,sent:0,stand:POSES[LOB_SC.roster[0].pose].name}`), a = await st();
  await p.click('#bPose'); const b1 = await st(); await p.click('#bPose'); const b2 = await st(); ok(b1.po && b2.po && b1.po != b2.po && b2.n != a.n && b2.stand == b2.n && !b2.open, 'Pose goes to the next pose, and you stand in it', {a, b1, b2}); ok(!a.po && a.n == 'Surprise me' && b1.n == 'Normal' && b1.stand == 'Normal', 'whoever never chose is told so, and the first tap stands them normally', {a, b1});
  const bx = await (await p.$('#bPose')).boundingBox(); await p.mouse.move(bx.x + 40, bx.y + 20); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.up(); const h = await st(); ok(h.open && h.po == b2.po, 'held, it shows all of them and does not go on', h); const li = await J(`return [...document.querySelectorAll('.poseb')].map(b=>b.textContent)`); ok(li[0] == 'Normal' && li[1] == 'Surprise me' && li.length > 14, 'Normal is the first of them, Surprise me the second', li);
  await p.click('#poseBox .poseb[aria-pressed=false]:nth-child(n+3)'); const c = await st(); ok(c.po && c.po != b2.po && c.open && await E(`store.get('pose',0)`) == c.po, 'one of them picked is worn and remembered', c);
  await p.keyboard.press('Escape'); await p.waitForTimeout(60); const d = await st(); ok(!d.open && await p.isVisible('#lobby'), 'Escape closes the row, not the lobby', d);
  await p.focus('#bPoseAll'); await p.keyboard.press('Enter'); await p.waitForTimeout(60); const k = await J(`return {open:!$('poseBox').hidden,in:$('poseBox').contains(document.activeElement)}`); ok(k.open && k.in, 'the keys open it and stand in it', k); await p.keyboard.press('Escape'); await p.waitForTimeout(60);
}
/* names: only where they cover nobody's face and no other name; a tap on a person is a tap on their row */
for (const [w, h, n] of [[1280, 720, 1], [1280, 720, 12], [390, 844, 12], [844, 390, 8]]) {
  await lobby(w, h, n); await p.waitForTimeout(80);
  const q = await J(`LB.players.forEach((x,i)=>{if(i)x.fc='ABCDE'+String.fromCharCode(65+i)});lobbyUI();S.calm=1;for(let i=0;i<3;i++)tick(1/30);const B=[...document.querySelectorAll('.wn.on')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,e.textContent]}),hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],s=$('lobStage').getBoundingClientRect(),F=LOB_SC.roster.map(p=>{const e=lobScenePlayerEnt(p),c=lobPx(e.rig.w.hea);return [c[0]-5,c[1]-5,c[0]+5,c[1]+5,p.name]});
    const bad=[];B.forEach((a,i)=>{B.forEach((b,k)=>{if(k>i&&hit(a,b))bad.push([a[4],b[4]])});F.forEach(f=>{if(hit(a,f))bad.push([a[4],'face '+f[4]])});if(a[0]<s.left-1||a[2]>s.right+1||a[1]<s.top-8||a[3]>s.bottom+4)bad.push([a[4],'out'])});return {n:B.length,bad}`);
  ok(q.n >= Math.min(n, 3) && !q.bad.length, `${w}x${h}, ${n} here: ${q.n} names, over no face and no other name`, q);
}
await lobby(1280, 720, 5); {
  await E(`LB.players.forEach((x,i)=>{if(i)x.fc='ABCDE'+String.fromCharCode(65+i)});lobbyUI();window.__prof=[];profOpen=o=>{__prof.push(o.name)};for(let i=0;i<3;i++)tick(1/30);0`);
  const at = await J(`const p=LOB_SC.roster.find(p=>!p.me&&!p.mate)||LOB_SC.roster[1],e=lobScenePlayerEnt(p),c=lobPx(e.rig.w.che);return {x:c[0],y:c[1],name:p.name,w:(lobWho(c[0],c[1])||{}).name}`); await p.mouse.click(at.x, at.y); await p.waitForTimeout(80);
  const t = await J(`return {p:__prof,orb:LOB_SC.orb.yaw}`); ok(t.p.length == 1 && t.p[0] == at.w && t.orb == 0, 'a click on a person opens what their row opens', {at, t});
}
/* the countdown and a line of news stand in the woods, over no list and no button, at every size and with few or many people */
for (const [w, h, n] of [[360, 640, 12], [390, 844, 2], [820, 1180, 5], [844, 390, 5], [640, 360, 12], [1280, 720, 5]]) {
  await lobby(w, h, n); await p.waitForTimeout(80);
  await E(`LOB_SC.d=0;tick(1/30);cdShow(3,true);toast('Mara joined');0`); await p.waitForTimeout(320);   // (95e-notices puts the line in its place a moment later)
  const r = await J(`const B=i=>{const r=$(i).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)},hit=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
    const c=B('cd'),t=B('toast'),o={cd:c,toast:t,stage:B('lobStage'),side:(()=>{const r=document.querySelector('#lobby .lside').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)})(),bar:B('lbar')};cdHide();$('toast').hidden=true;
    o.ok=!hit(c,t)&&[c,t].every(x=>!hit(x,o.side)&&!hit(x,o.bar)&&x[1]>=o.stage[1]-4/* (the gap under the title bar is empty) */&&x[0]>=0&&x[2]<=innerWidth);return o`);
  ok(r.ok, `${w}x${h}, ${n} here: the countdown and the news stand in the woods, over nothing else`, r);
}
} catch (e) { fails++; console.log('FAIL threw: ' + (e && e.stack || e)); }
await b.close(); if (errs.length) { fails++; console.log('FAIL page errors: ' + errs.slice(0, 4).join(' | ')) }
console.log(fails ? fails + ' failed' : 'lobby people and follow-ups ok'); process.exit(fails ? 1 : 0);
