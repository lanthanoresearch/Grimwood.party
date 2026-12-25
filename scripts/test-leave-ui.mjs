// What a player reads when someone disconnects or leaves a night (94c-leave), on phone, small phone, upright phone and
// desktop: the open Friends list follows it by itself (disconnected, left, removed by the host, back), Remove is a word with
// room for a thumb, and the results say who was disconnected, fit the screen (the buttons never pushed off it) and list
// everyone once. The network is simulated. Usage: node scripts/test-leave-ui.mjs [outDir]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-leave-ui'); mkdirSync(out, {recursive: true});
let fails = 0; const errs = [], ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more == null ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const touch = {isMobile: true, hasTouch: true, deviceScaleFactor: 1};
const SIZES = [['phone', 844, 390, touch], ['small', 640, 360, touch], ['upright', 360, 740, touch], ['desk', 1280, 720, {}]];
const p = await (await b.newContext({viewport: {width: 844, height: 390}, ...touch})).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 600000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const V = n => `G.ents.filter(e=>e.name=='${n}').pop()`;
const shot = async n => { await p.waitForTimeout(700); await p.screenshot({path: `${out}/${n}.png`}); console.log('shot', n) };
const run = s => E(`for(let i=0;i<${Math.round(s * 20)};i++){for(const[n,f]of[['Mara','p2'],['Wilhelmina','p4'],['Rook','p3']]){const e=${'G.ents.filter(e=>e.name==n).pop()'};if(e&&e.own)Net.on.in({from:f,eid:e.id,I:{...IDLE,yaw:e.look,pitch:e.pitch},c:G.t,q:(window.__q=(window.__q||0)+1)})}logic(1/20)}0`);
await E(`S.tut=1;Net.tr=()=>{};Net.kind='online';ACCT.ready=true;ME.fc='MYSELF';0`);
const night = () => E(`paused=false;menuScene();LB.host=true;LB.solo=false;LB.kicked=null;LB.code='TKAB';LB.key='k';LB.in=1;reseed(21);
  LB.players=[{id:Net.id,pid:'dme',name:'Me',ap:ME.ap,role:'h'},{id:'p2',pid:'a222222',name:'Mara',ap:randAp(),role:'h',fc:'MARA22'},{id:'p4',pid:'a444444',name:'Wilhelmina',ap:randAp(),role:'h',fc:'BART44'},{id:'p3',pid:'a333333',name:'Rook',ap:randAp(),role:'m',fc:'ROOK33'}];
  SET.mon=2;SET.who='pick';SET.pick=['a333333'];SET.fill=true;SET.max=8;SET.mode='classic';SET.len=30;SET.wake=600;SET.late=true;SET.opt={...SET.opt,map:1};startNight();Net.room='TKAB';for(let i=0;i<80&&G.phase!='play';i++){G.ct=CUTL;logic(.05)}0`);
/* the row of someone in the open Friends list: the line under the name, and whether Remove is there. Nothing here redraws it */
const row = n => E(`(r=>r?{line:(r.querySelector('.frt span')||{}).textContent||'',kick:(r.querySelector('.kick')||{}).innerText||''}:null)([...document.querySelectorAll('#frL .frr')].find(r=>r.textContent.includes('${n}')))`);
const wait = () => p.waitForTimeout(4000);   // (the list looks for changes twice a second; a busy machine drawing in software gets to it later)
/* the row once it is as it should be, or as it is after 15 s (a loaded machine draws the page slowly) */
const rowTo = async (n, f) => { let r; for (let i = 0; i < 30; i++) { r = await row(n); if (r && f(r)) return r; await p.waitForTimeout(500) } return r };

await night(); await run(1);
await E(`frOpen();0`); await wait();
let r = await row('Mara'); ok(r && r.line == '' && r.kick == 'Remove', 'Friends, in a night: Mara, here, with Remove', r);
await E(`Net.on.bye({from:'p2',code:'TKAB',drop:1});0`); r = await rowTo('Mara', r => r.line == 'Disconnected'); ok(r && r.line == 'Disconnected' && r.kick == 'Remove', 'she disconnects while the list is open: it says so', r);
await E(`admitBack('p2',${V('Mara')},{pid:'a222222',fc:'MARA22'});0`); await run(.3); r = await rowTo('Mara', r => r.line == ''); ok(r && r.line == '', 'she is back: the list follows', r);
ok(await E(`(LB.players.find(p=>p.name=='Mara')||{}).fc`) == 'MARA22', 'and her friend code came back with her');
await E(`Net.on.bye({from:'p4',code:'TKAB'});0`); r = await rowTo('Wilhelmina', r => r.line == 'Left the game' && !r.kick); ok(r && r.line == 'Left the game' && !r.kick, 'Wilhelmina leaves: "Left the game", nothing to remove', r);
await E(`Net.on.bye({from:'p2',code:'TKAB',drop:1});0`); await wait();
for (const [n, w, h] of SIZES) {
  await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(400); await E('frDraw();0'); await shot('friends-' + n);
  const q = await E(`(()=>{const L=$('frL').getBoundingClientRect();return[...document.querySelectorAll('#frL .kick')].map(b=>{const r=b.getBoundingClientRect(),a=getComputedStyle(b,'::after'),row=b.closest('.frr'),t=row.querySelector('.frtw b')||row.querySelector('b'),n=t.getBoundingClientRect();return{w:r.width,h:r.height-2*parseFloat(a.top),in:r.right<=L.right+1&&r.left>=L.left,cut:[t,row.querySelector('.frtw span')].some(x=>x&&x.scrollWidth>x.clientWidth+1),over:[...row.querySelectorAll('.fra>*')].some(x=>{const q=x.getBoundingClientRect();return q.left<n.right-1&&q.top<n.bottom-1})}})})()`);
  ok(q.length == 2 && q.every(x => x.w >= 44 && x.h >= 44 && x.in && !x.cut && !x.over), `Remove, ${w}x${h}: a thumb's size, inside the list, nothing cut or covered`, q);
  const dl = await E(`[...document.querySelectorAll('#frL .frtw span')].filter(x=>x.textContent=='Disconnected').map(x=>x.getClientRects().length&&Math.round(x.getBoundingClientRect().height/parseFloat(getComputedStyle(x).lineHeight)))`);
  ok(dl.length == 1 && dl[0] == 1, `"Disconnected" in one piece, ${w}x${h}`, dl);
}
await p.setViewportSize({width: 844, height: 390});
await E(`[...document.querySelectorAll('#frL .frr')].find(r=>r.textContent.includes('Mara')).querySelector('.kick').click();0`); await shot('remove-ask');
ok(await E(`/they die where they are/.test($('dlg').innerText)`), 'Remove asks first, and says what it does');
await E(`[...$('dlg').querySelectorAll('button')].find(b=>b.textContent=='Remove').click();0`); await p.waitForTimeout(100);
r = await row('Mara'); ok(r && r.line == 'Removed' && !r.kick && await E(`${V('Mara')}.state`) == 'dead', 'removed: the list says so at once, and there is nothing left to tap', r); await shot('removed');
await E(`frClose(true);0`);

/* the results: two headlines of two lines, eight in the night, one of them left and came back */
for (const w of ['mleft', 'away']) {
  await night(); await run(.4);
  await E(`Net.on.bye({from:'p4',code:'TKAB'});Net.on.join({t:'join',from:'p4',pid:'a444444',acc:'444444',name:'Wilhelmina',ap:randAp(),fc:'BART44',code:'TKAB'});0`); await run(.4);
  await E(`Net.on.bye({from:'p2',code:'TKAB',drop:1});0`); await run(.3);
  if (w == 'mleft') await E(`Net.on.bye({from:'p3',code:'TKAB'});0`);
  await E(`G.R=result('${w}');G.R.me=G.me.id;G.winner='${w}';resScene(G.R,false);0`);
  const T = await E(`$('tbl').innerText`), L = T.split('\n').filter(Boolean);
  ok(/Mara\s+Disconnected, but alive/.test(T) && !/Mara\s+Walked/.test(T) && (w == 'mleft' || !/Walked out/.test(T)), `results (${w}): Mara reads "Disconnected, but alive"`, T);
  ok(L.filter(x => x == 'Wilhelmina').length == 1, 'left and came back: one row', L);
  for (const [n, W, H] of SIZES) {
    await p.setViewportSize({width: W, height: H}); await p.waitForTimeout(300); await shot(`results-${w}-${n}`);
    const q = await E(`['bAgain','bLobby','bMenu','et','tbl'].map(i=>{const r=$(i).getBoundingClientRect();return[i,Math.round(r.top),Math.round(r.bottom),Math.round(r.height)]})`);
    const c = await E(`[...document.querySelectorAll('#tbl .rwf')].filter(w=>{const s=w.querySelector('.ra span'),a=w.querySelector('.rwfa');if(!s||!a)return false;const g=document.createRange();g.selectNodeContents(s);const t=g.getBoundingClientRect(),r=a.getBoundingClientRect();return t.right>r.left+1&&t.bottom>r.top+3}).map(w=>w.innerText)`);
    ok(!c.length, `results (${w}), ${W}x${H}: no button over how someone ended`, c);
    /* the marks and their names stay off the heading, the list and the date's line is whole */
    const m = await E(`(()=>{const R=e=>e.getBoundingClientRect(),T=['ek','et','es','ewho'].map(i=>$(i)).filter(e=>e&&!e.hidden).map(e=>{const g=document.createRange();g.selectNodeContents(e);return R(g)}).concat(R($('tbl'))),L=[];for(const b of document.querySelectorAll('.enm'))for(const e of [b.querySelector('svg'),b.querySelector('span')].filter(Boolean)){if(getComputedStyle(e).visibility=='hidden')continue;const q=R(e);if(T.some(t=>q.left<t.right-1&&q.right>t.left+1&&q.top<t.bottom-1&&q.bottom>t.top+1))L.push(b.innerText)}return L})()`);
    ok(!m.length, `results (${w}), ${W}x${H}: no mark over the words or the list`, m);
    ok(await E(`$('ek').scrollWidth<=$('ek').clientWidth+1`), `results (${w}), ${W}x${H}: the date fits on its line`);
    ok(q.every(x => x[1] >= 0 && x[2] <= H - 8) && q[4][3] > 80, `results (${w}), ${W}x${H}: everything on the screen, with a margin`, q);
    const o = await E(`(()=>{const w=$('ewho'),t=$('tbl').getBoundingClientRect(),r=w&&!w.hidden&&w.getBoundingClientRect();return r?{line:[r.top,r.bottom].map(Math.round),list:Math.round(t.top)}:null})()`);
    ok(o && o.line[1] <= o.list + 1, `results (${w}), ${W}x${H}: who the monsters were stands above the list, not over it`, o);
  }
}
/* the same screen in an online game: Chat is there, can be tapped, and takes no height from the list on a phone held sideways */
await night(); await run(.4); await E(`G.R=result('dawn');G.R.me=G.me.id;G.winner='dawn';resScene(G.R,false);Net.kind='online';Net.room=LB.code='TKAB';LB.in=1;LB.solo=false;0`);
for (const [W, H] of [[844, 390], [740, 360], [640, 360]]) for (const h of [true, false]) {
  await p.setViewportSize({width: W, height: H}); await E(`LB.host=${h};endButtons(false);chatButtons();0`); await p.waitForTimeout(300);
  const q = await E(`(()=>{const r=$('chB').getBoundingClientRect();return{dock:!$('chDock').hidden,tap:r.width>=40&&r.height>=40&&$('chB').contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),list:$('tbl').clientHeight,all:$('tbl').scrollHeight}})()`);
  ok(q.dock && q.tap && (q.list > 150 || q.list >= q.all - 2), `online results, ${h ? 'host' : 'guest'}, ${W}x${H}: Chat can be tapped and the list keeps its height`, q);
}
/* the line about who left or hosts now, on that screen: over no button */
for (const [W, H] of [[844, 390], [740, 360], [640, 360]]) {
  await p.setViewportSize({width: W, height: H}); await E(`LB.host=true;endButtons(false);chatButtons();toast('Rook left the game. You are hosting now.',30);0`); await p.waitForTimeout(700);
  const c = await E(`(()=>{const t=$('toast').getBoundingClientRect();return[...$('end').querySelectorAll('.row button'),$('chB')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&r.left<t.right&&r.right>t.left&&r.top<t.bottom&&r.bottom>t.top}).map(b=>b.textContent)})()`);
  ok(!c.length, `online results, ${W}x${H}: the line of news covers no button`, c);
}
await shot('results-news-small'); await E(`$('toast').hidden=true;0`);
await E(`Net.kind='none';0`);
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); fails++ }
console.log(fails ? fails + ' failed' : 'leave ui ok'); process.exit(fails ? 1 : 0);
