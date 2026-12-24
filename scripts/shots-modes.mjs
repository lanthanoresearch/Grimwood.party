// Screenshots of the game modes' setup (modes stream), at phone and desktop sizes, with an overflow check: the mode
// and length, Advanced (when it wakes, how dark), Saved setups, Remove, someone joining, the play screen and the menu
// with the open woods. Based on shots-setup.mjs.
// Usage: node scripts/shots-modes.mjs [outDir] [vp=pl740,dt1280,...] [only=create,adv,...]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-modes'); mkdirSync(out, {recursive: true});
const VP = [['pl640', 640, 360, 1], ['pl740', 740, 360, 1], ['pl844', 844, 390, 1], ['pl915', 915, 412, 1], ['pp390', 390, 844, 1], ['tab', 1024, 768, 1], ['dt1280', 1280, 720, 0], ['dt1920', 1920, 1080, 0]];
const vpOnly = arg('vp', 'pl740,pp390,dt1280').split(',').filter(Boolean), only = arg('only', '').split(',').filter(Boolean);
const PEOPLE = `LB.players.push({id:'b1',pid:'pb1',name:'Mara',role:'m'},{id:'b2',pid:'pb2',name:'Tobin',role:'e'},{id:'b3',pid:'pb3',name:'Ines',role:'h'});`;
const MANY = `for(const [i,n] of ['Mara','Tobin','Ines','Callum Fitzgerald','Ruth','Dale','Noor','Silas','June','Hale','Petra'].entries())LB.players.push({id:'x'+i,pid:'p'+i,name:n,role:'hem'[i%3]});`;
const SCREENS = [
  ['create', `Net.kind='online';hostGame(0);LB.code='WXYZ';lobbyUI()`],
  ['create-hunt', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='hunt';SET.len=0;${PEOPLE}lobbyUI()`],
  ['create-night', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='night';SET.len=120;${PEOPLE}lobbyUI()`],
  ['create-escape', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='reach';SET.opt={...SET.opt,far:2};${PEOPLE}lobbyUI();$('farRow').scrollIntoView({block:'center'})`],
  ['adv-way', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.mode='obj';SET.opt={...SET.opt,way:2};lobbyUI();openAdv();$('wayRow').scrollIntoView({block:'center'})`],
  ['create-level', `Net.kind='online';hostGame(0);LB.code='WXYZ';modePick('hunt');levelPick(3);${PEOPLE}lobbyUI();$('lvRow').scrollIntoView({block:'center'})`],
  ['joined-level', `Net.kind='online';hostGame(0);LB.code='WXYZ';modePick('obj');levelPick(4);${PEOPLE}LB.cfg=JSON.parse(JSON.stringify(lobCfg()));LB.host=false;LB.hostId='b1';lobbyUI();$('lvRow').scrollIntoView({block:'center'})`],
  ['joined-fresh', `Net.kind='online';hostGame(0);LB.code='WXYZ';lobbyUI();LB.players.push({id:'b9',pid:'pb9',name:'Mara',role:'h'});lobbyUI()`],
  ['adv', `Net.kind='online';hostGame(0);LB.code='WXYZ';SET.wake=60;SET.opt={...SET.opt,dark:2};lobbyUI();openAdv()`],
  ['presets', `Net.kind='online';hostGame(0);LB.code='WXYZ';store.set('presets',[{n:'Long hunt',at:1,s:{...presetOf(),mode:'hunt',len:45}},{n:'Quick escape',at:2,s:{...presetOf(),mode:'reach',len:10,mon:2}},{n:'Friday night',at:3,s:{...presetOf(),mode:'night',len:60}}]);lobbyUI();openPresets()`],
  ['kick', `Net.kind='online';hostGame(0);LB.code='WXYZ';${PEOPLE}lobbyUI();kickAsk(LB.players[1])`],
  ['play', `Net.kind='online';Net.who={n:30,g:3,open:2,act:20,cap:120,line:0,pub:7};openPlay()`],
  ['menu', `Net.kind='online';Net.who={n:30,g:3,open:2,act:20,cap:120,line:0,pub:7};show('menu');netUI()`],
  ['g-obj', `if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='obj';SET.len=20;SET.wake=0;$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;{const me=G.me,x=curStage().T[0].p,a=Math.atan2(x[0]-me.pos[0],x[2]-me.pos[2]);me.pos=[x[0]-Math.sin(a)*9,terrainH(x[0]-Math.sin(a)*9,x[2]-Math.cos(a)*9),x[2]-Math.cos(a)*9];me.look=me.yaw=IN.yaw=Math.atan2(x[0]-me.pos[0],x[2]-me.pos[2]);IN.pitch=0}for(let i=0;i<20;i++)tick(1/15)`],
  ['g-reach', `if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='reach';SET.len=20;SET.wake=0;$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;{const me=G.me,x=curStage().T[0].p,a=Math.atan2(x[0]-me.pos[0],x[2]-me.pos[2]);const d=Math.hypot(x[0]-me.pos[0],x[2]-me.pos[2]),k=(d-70)/d;me.pos=[me.pos[0]+(x[0]-me.pos[0])*k,0,me.pos[2]+(x[2]-me.pos[2])*k];me.pos[1]=terrainH(me.pos[0],me.pos[2]);me.look=me.yaw=IN.yaw=a;IN.pitch=0}for(let i=0;i<20;i++)tick(1/15)`],
  ['g-night', `if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='night';SET.len=20;SET.wake=0;$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;G.me.cold=1.1;for(let i=0;i<30;i++)tick(1/15)`],
  /* the flares from 30 m in the open, and how dark the night is (Moonlit, Normal, Very dark, Pitch black) from one spot */
  ['g-flare', `if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='reach';SET.len=20;SET.wake=0;$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;{const me=G.me,x=curStage().T[0].p;let b=null;for(let k=0;k<24;k++){const a=k/24*TAU,px=x[0]+Math.sin(a)*30,pz=x[2]+Math.cos(a)*30;let t=0;treesNear(lerp(px,x[0],.5),lerp(pz,x[2],.5),q=>{if(Math.hypot(q.x-lerp(px,x[0],.5),q.z-lerp(pz,x[2],.5))<12)t++});if(!b||t<b[0])b=[t,px,pz]}me.pos=[b[1],terrainH(b[1],b[2]),b[2]];me.look=me.yaw=IN.yaw=Math.atan2(x[0]-b[1],x[2]-b[2]);IN.pitch=-.05}for(let i=0;i<40;i++)tick(1/15)`],
  ['g-dark0', `if(G.phase!='play'||!G.setup||G.setup.mode!='classic'){if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='classic';SET.len=20;SET.wake=0;$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0)}paused=false;show(null);$('hud').hidden=false;G.t=G.len*.5;G.setup.opt.dark=0;for(let i=0;i<6;i++)tick(1/15)`],
  ['g-dark1', `if(G.phase!='play'||!G.setup||G.setup.mode!='classic'){if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='classic';SET.len=20;SET.wake=0;$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0)}paused=false;show(null);$('hud').hidden=false;G.t=G.len*.5;G.setup.opt.dark=1;for(let i=0;i<6;i++)tick(1/15)`],
  ['g-dark2', `if(G.phase!='play'||!G.setup||G.setup.mode!='classic'){if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='classic';SET.len=20;SET.wake=0;$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0)}paused=false;show(null);$('hud').hidden=false;G.t=G.len*.5;G.setup.opt.dark=2;for(let i=0;i<6;i++)tick(1/15)`],
  ['g-dark3', `if(G.phase!='play'||!G.setup||G.setup.mode!='classic'){if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='classic';SET.len=20;SET.wake=0;$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0)}paused=false;show(null);$('hud').hidden=false;G.t=G.len*.5;G.setup.opt.dark=3;for(let i=0;i<6;i++)tick(1/15)`],
  ['joined', `Net.kind='online';LB.host=false;LB.solo=false;LB.code='ABCD';LB.players=[{id:'x',name:'Mara',role:'m'},{id:Net.id,name:'You',role:'h'}];LB.cfg={ppl:8,max:8,fill:true,mon:2,who:'pick',pickIds:['x'],len:30,mode:'obj',wake:30,opt:{map:2,amt:2,obj:1},open:true,late:true,name:'Late night run'};show('lobby');lobbyUI()`],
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
      const res = await E(`try{if(DLG.on)dlgClose(true);$('adv').hidden=true;LB.line=null;if(G.phase!='menu'){paused=false;menuScene()}LB.host=false;LB.players=[];SET.who='rand';SET.mon=1;SET.pick=[];show('menu');${js.replace('GAME', GAME).replace('END', END)};for(let i=0;i<3;i++)tick(1/15);'ok'}catch(e){'ERR '+e.message}`);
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
