// Screenshots of what the join-anytime stream built, at phone and desktop sizes, with an overflow check:
// game setup (main options, the map picker, Pick the monster), Advanced options, the waiting room, the waiting line,
// the "Leave the game?" dialogs, the results' buttons (host and player) and the pause card with the code.
// Usage: node scripts/shots-setup.mjs [outDir] [vp=pl740,dt1280,...] [only=create,adv,...]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-setup'); mkdirSync(out, {recursive: true});
const VP = [['pl640', 640, 360, 1], ['pl740', 740, 360, 1], ['pl844', 844, 390, 1], ['pl915', 915, 412, 1], ['pp390', 390, 844, 1], ['tab', 1024, 768, 1], ['dt1280', 1280, 720, 0], ['dt1920', 1920, 1080, 0]];
const vpOnly = arg('vp', 'pl740,pp390,dt1280').split(',').filter(Boolean), only = arg('only', '').split(',').filter(Boolean);
const PEOPLE = `LB.players.push({id:'b1',pid:'pb1',name:'Mara',role:'m'},{id:'b2',pid:'pb2',name:'Tobin',role:'e'},{id:'b3',pid:'pb3',name:'Ines',role:'h'});`;
const MANY = `for(const [i,n] of ['Mara','Tobin','Ines','Callum Fitzgerald','Ruth','Dale','Noor','Silas','June','Hale','Petra'].entries())LB.players.push({id:'x'+i,pid:'p'+i,name:n,role:'hem'[i%3]});`;
const SCREENS = [
  ['create', `Net.kind='online';hostGame(0);LB.code='WXYZ';lobbyUI()`],
  ['mode-hunt', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='hunt';SET.len=30;lobbyUI()`],
  ['hunt-arms', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='hunt';SET.opt={...SET.opt,arm:2};lobbyUI();$('armRow').scrollIntoView({block:'center'})`],
  ['hunt-adv', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='hunt';lobbyUI();openAdv();$('sKit').scrollIntoView({block:'center'})`],
  ['kit', `ME.ap=cleanAp({...ME.ap,st:0,pw:1});openCust('kit');for(let i=0;i<24;i++)tick(.05);const f=[...document.querySelectorAll('#cust [data-k]')].find(e=>/pw/.test(e.dataset.k));f&&f.scrollIntoView({block:'center'})`],
  ['mode-obj', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='obj';SET.goals=5;SET.who='me';lobbyUI()`],
  ['mode-reach', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='reach';lobbyUI()`],
  ['mix', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='classic';SET.opt={...SET.opt,nw:0,na:4};lobbyUI();$('amtRow').scrollIntoView({block:'center'})`],
  ['mon', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='classic';lobbyUI();if($('monMore').hidden)$('bMon').click();$('monsec').scrollIntoView()`],
  ['play', `Net.kind='online';Net.who={n:14,g:3,open:4,pub:3};openPlay()`],
  ['create-pick', `Net.kind='online';hostGame(0);LB.code='WXYZ';${PEOPLE}SET.who='pick';SET.mon=2;SET.pick=['pb1'];SET.opt={...SET.opt,map:4};lobbyUI()`],
  ['create-many', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.max=12;${MANY}SET.who='pick';SET.mon=2;SET.pick=['p3','p7'];lobbyUI()`],
  ['create-rand', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.max=12;${MANY}SET.who='rand';lobbyUI()`],
  ['solo', `hostGame(1)`],
  ['presets', `Net.kind='online';hostGame(0);LB.code='WXYZ';store.set('presets',[]);SET.mode='obj';SET.goals=3;presetSave('Three jobs');SET.mode='hunt';SET.len=45;presetSave('Long hunt');openPresets()`],
  ['adv', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.opt={...SET.opt,items:{revolver:false,nvg:false}};lobbyUI();openAdv()`],
  ['joined', `Net.kind='online';LB.host=false;LB.solo=false;LB.code='ABCD';LB.players=[{id:'x',name:'Mara',role:'m'},{id:Net.id,name:'You',role:'h'}];LB.cfg={ppl:8,max:8,fill:true,mon:2,who:'pick',pickIds:['x'],len:30,opt:{map:2,amt:2,obj:1},open:true,name:'Late night run'};show('lobby');lobbyUI()`],
  ['line', `Net.kind='online';LB.line={pos:3,n:7,est:150,want:{t:'join',code:'ABCD'}};showLine()`],
  ['line-first', `Net.kind='online';LB.line={pos:1,n:1,est:1200,rough:true,want:{t:'host'}};showLine()`],
  ['open', `Net.kind='online';openPlay();playView('open');openList(${JSON.stringify([['Late night run', 'Mara', 5, 8, 2, 'night', 2], ['', 'Tobin', 1, 12, 1, 'lobby', 0], ['The long dark', 'Ines', 11, 12, 2, 'res', 4], ['Woods', 'Callum', 3, 8, 1, 'night', 3]].map(([name, host, n, max, mon, ph, map], i) => ({code: 'AB' + i + 'Q', name, host, n, max, mon, len: 20, ph, map, at: Date.now() - i * 400000})))})`],
  ['leave-last', `Net.kind='online';hostGame(0);LB.code='WXYZ';lobbyUI();askLeave()`],
  ['leave-others', `Net.kind='online';hostGame(0);LB.code='WXYZ';${PEOPLE}lobbyUI();askLeave()`],
  ['end-host', `END;LB.host=true;LB.solo=false;LB.code='WXYZ';LB.gone=0;endButtons(false)`],
  ['end-member', `END;LB.host=false;LB.solo=false;LB.code='WXYZ';LB.gone=0;endButtons(false)`],
  ['pause-code', `GAME;G.setup.solo=false;G.setup.code='WXYZ';G.setup.open=true;LB.solo=false;togglePause(true)`],
];
const GAME = `if(G.phase=='menu'){SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<40&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false}`;
const END = `${GAME};resScene(result('people'),false)`;
const errs = [], bad = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
for (const mobile of [1, 0]) {
  const vps = VP.filter(v => v[3] == mobile && vpOnly.includes(v[0]));
  if (!vps.length) continue;
  const ctx = await b.newContext({viewport: {width: vps[0][1], height: vps[0][2]}, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: 1});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/favicon|ERR_FILE_NOT_FOUND|WebSocket/.test(m.text()) && errs.push('console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`Net.send=()=>{};S.tut=1;0`);
  for (const [vn, w, h] of vps) {
    await p.setViewportSize({width: w, height: h});
    for (const [sn, js] of SCREENS) {
      if (only.length && !only.includes(sn)) continue;
      const res = await E(`try{if(DLG.on)dlgClose(true);$('adv').hidden=true;LB.line=null;if(G.phase!='menu'){paused=false;menuScene()}LB.host=false;LB.players=[];if(!$('monMore').hidden)$('bMon').click();document.querySelectorAll('.scr,.lopts').forEach(e=>e.scrollTop=0);SET.who='rand';SET.mon=1;SET.pick=[];show('menu');${js.replace('GAME', GAME).replace('END', END)};for(let i=0;i<3;i++)tick(1/15);'ok'}catch(e){'ERR '+e.message}`);
      if (res != 'ok') { console.log(vn, sn, res); bad.push(vn + ' ' + sn + ' ' + res); continue }
      await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r() }))));
      await p.waitForTimeout(80);
      /* anything visible that sticks out of the screen, and any sideways scroll */
      const m = await p.evaluate(() => {
        const W = innerWidth, H = innerHeight, o = [];
        for (const e of document.querySelectorAll('button,input,h1,h2,h3,p,.seg,.card,.dlg,.pcbox,.lnbox')) {
          if (!e.offsetParent && getComputedStyle(e).position != 'fixed') continue;
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
          let s = e.parentElement, clip = false; while (s) { const cs = getComputedStyle(s); if (/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) { const q = s.getBoundingClientRect(); if (r.bottom > q.bottom + 1 || r.top < q.top - 1) clip = true; break } s = s.parentElement }
          if (!clip && (r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1)) o.push((e.id || e.className || e.tagName) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
        }
        const sc = [...document.querySelectorAll('#lobby *,#adv *')].filter(e => e.scrollHeight > e.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.offsetParent).map(e => (e.id || e.className) + ' scrolls ' + (e.scrollHeight - e.clientHeight));
        return {o: o.slice(0, 6), sc, x: document.documentElement.scrollWidth > W + 1};
      });
      if (m.o.length || m.x) bad.push(vn + ' ' + sn + ' overflow: ' + m.o.join(' | ') + (m.x ? ' sideways scroll' : ''));
      console.log(vn.padEnd(7), sn.padEnd(13), m.sc.join(', '));
      await p.screenshot({path: `${out}/${vn}-${sn}.png`});
    }
  }
  await ctx.close();
}
await b.close();
if (bad.length) console.log('PROBLEMS:\n' + bad.join('\n'));
if (errs.length) console.log('PAGE ERRORS:\n' + [...new Set(errs)].join('\n'));
console.log(errs.length ? 'page errors' : 'shots done');
process.exit(errs.length ? 1 : 0);
