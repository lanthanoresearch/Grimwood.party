// Pictures of Objectives and its pieces (src/js/55f-pieces.js): the words at the start, smoke over the trees, the can burning and put out, a
// piece on the ground, the pause screen with 5 and 10, the end; and the setup's rows. The frame loop does not run under window.__T.
// Usage: node scripts/shots-pieces.mjs [outDir] [vp=pl,pp,dt] [only=start,far,...] [q=low]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const {chromium} = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-pieces'); mkdirSync(out, {recursive: true});
const vps = arg('vp', 'pl,pp,dt').split(','), only = arg('only', '').split(',').filter(Boolean), VP = {dt: [1280, 720, 0], pl: [844, 390, 1], pp: [390, 844, 1]};
const START = (n, seed, sea = 0, map = 1) => `S.fp=0;IN.d={};if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);SET.mode='obj';SET.goals=${n};SET.wake=0;SET.opt={...SET.opt,map:${map},sea:${sea},dark:0,wx:1};if(!window.__c0)window.__c0=castNight;castNight=()=>{const r=window.__c0();r.setup.seed='${seed}';return r};startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}for(const m of monsters()){m.ai=null;m.pos=[0,terrainH(0,-500),-500]}for(const h of hunters())if(h!==G.me)h.ai=null;`;
const F = n => `for(let i=0;i<${n};i++){T0+=1/15;logic(1/15)}for(let i=0;i<2;i++)tick(1/30);`;
/* stand d metres from p looking at it, where there is most to be seen */
const AT = (p, d, up = 0) => `{const p=${p},me=G.me;let b=null,bs=-9;for(let k=0;k<32;k++){const a=k/32*TAU,x=p[0]+sin(a)*${d},z=p[2]+cos(a)*${d};if(waterAt(x,z)!=null||(q=>q&&HOUSE[q.t])(structAt(x,z))||rimDist(x,z)>-20)continue;const y=terrainH(x,z),v=sweep([x,y+1.7,z],[p[0],p[1]+${up}+.8,p[2]],.12)+(y-p[1])*.01;if(v>bs){bs=v;b=[x,y,z]}}me.pos=b||[...p];me.vel=[0,0,0];me.state='ok';me.act=me.use=null;me.usedE=0;me.look=me.yaw=IN.yaw=atan2(p[0]-me.pos[0],p[2]-me.pos[2]);IN.pitch=atan2(p[1]+${up}-me.pos[1]-1.6,${d})}`;
const OUTD = `globalThis.__o=pcS().T.findIndex((x,i)=>i<pcN()&&(!x.ri||!/barn|cabin|house/.test(reg(x.ri[0],x.ri[1]).t)))`;
/* the helicopter over drop-off k with its box down, n pieces in it */
const BOX = (k, n) => `{const s=heliSite(pcAir().T[${k}]),yb=.6,h={dp:1,k:'hover',t:G.t-9,T:60,i:${k},i0:-1,rm:0,lv:[0,0,0,0,0],up:[],ab:[],q:[],n:0,rs:G.t-8,r:0,sn:1,a:[0,0],va:[0,0],b:[0,0],vb:[0,0],yb,bx:${n},last:1e9};h.a=h.b=heliOver(h);G.md.hl=h;modeDo(G.me,{i:0});modeDo(G.me,{i:1})}`;
const FAST = arg('fast', '');
const CAM = `{const p=G.me.pos,q=pcBox().p,d=norm([q[0]-p[0],0,q[2]-p[2]]),m=mix3(p,q,.5),c=[m[0]+d[2]*2.1,p[1]+1.35,m[2]-d[0]*2.1];CAMV.force=[c,norm(sub([m[0],p[1]+1.0,m[2]],c)),.85,6]}`;
const SC = [
  ['start', START(5, 'objA') + F(12)],
  ['far', AT('pcS().T[0].sg', 130, 26) + F(20)],
  ['can', OUTD + ';modeDo(G.me,{i:__o});' + AT('pcS().T[__o].sg', 2.6) + F(8) + AT('pcS().T[__o].sg', 1.5) + F(10)],
  ['out', 'modeDo(G.me,{i:__o,sm:1});' + F(20)],
  ['work', `globalThis.__o=(globalThis.__o+1)%5;` + AT('pcS().T[__o].p', 1.4) + F(10)],
  ['fell', `{const h=hunters()[1];h.pos=[...G.me.pos];h.pos[0]+=7;h.pos[1]=terrainH(h.pos[0],h.pos[2]);for(let i=0;i<2;i++)modeDo(h,{i:[0,1,2,3,4].find(i=>!G.md.d[i])});killH(h,'claw')}` + F(50) + `globalThis.__q=pcS().T.findIndex((x,i)=>i>=5&&!G.md.d[i]);` + AT('pcS().T[__q].p', 1.6) + F(12)],
  ['pause5', 'togglePause(true);' + F(3)],
  ['pause10', 'togglePause(false);' + START(8, 'objB') + F(6) + `modeDo(G.me,{i:1});modeDo(G.me,{i:4});modeDo(hunters()[1],{i:6});modeDo(hunters()[2],{i:7});killH(hunters()[2],'claw');` + F(6) + 'togglePause(true);' + F(3)],
  ['snow', 'togglePause(false);' + START(6, 'objC', 1, 3) + F(6) + AT('pcS().T[2].sg', 60, 14) + F(16)],
  ['end', `modeDo(G.me,{i:0});for(let i=1;i<6;i++)modeDo(hunters()[i%3],{i});` + F(10) + `for(let i=0;i<100;i++){T0+=.06;logic(.06)}tick(1/30);`],
  ['drop', `paused=false;togglePause(false);` + START(5, 'objD') + F(6) + AT('pcAir().T[1].p', 42, 3) + F(20)],
  ['dropfar', AT('pcAir().T[1].p', 170, 30) + F(20)],
  ['box', BOX(1, 3) + AT('[pcTin().bot[0],heliPlace(1).f[1],pcTin().bot[2]]', 2.1) + F(10) + `G.me.pitch=-.35;` + F(3)],
  ['boxoff', AT('pcBox().p', 9, 6) + `G.me.pitch=.25;` + F(4)],
  /* close by, from the side: a piece taken with both hands, over the rim, let go */
  /* close by, from the side: the bottom pulled out, two pieces in, pushed shut; then the same on a knee (canW: when it hangs so) */
  ['put', `$('hud').hidden=true;globalThis.canW=lo=>{let b=null;for(let i=0;i<400;i++){const t=G.t+i*.1,C=pcTin(t),y=C.bot[1]-terrainH(C.bot[0],C.bot[2]),v=lo?abs(y-.58):abs(y-1.2);if(!b||v<b[0])b=[v,t]}const d=b[1]-G.t-1;G.t+=d;for(const k of ['t','rs','last'])G.md.hl[k]+=d};G.me.lt=G.me.fh=G.me.tool=null;` + BOX(1, 0) + `canW(0);` + AT('[pcTin().bot[0],heliPlace(1).f[1],pcTin().bot[2]]', .72) + `IN.d.act=1;` + CAM + F(1)],
  ...[1, 2, 3, 4, 5, 6, 7].map(i => ['put' + i, `$('hud').hidden=true;for(let i=0;i<11;i++)tick(1/30);`]),
  ['kn', `$('hud').hidden=true;globalThis.canW=lo=>{let b=null;for(let i=0;i<400;i++){const t=G.t+i*.1,C=pcTin(t),y=C.bot[1]-terrainH(C.bot[0],C.bot[2]),v=lo?abs(y-.58):abs(y-1.2);if(!b||v<b[0])b=[v,t]}const d=b[1]-G.t-1;G.t+=d;for(const k of ['t','rs','last'])G.md.hl[k]+=d};G.me.lt=G.me.fh=G.me.tool=null;IN.d={};G.me.use=null;` + F(2) + BOX(1, 0) + `G.md.dl=[];canW(1);` + AT('[pcTin().bot[0],heliPlace(1).f[1],pcTin().bot[2]]', .72) + `IN.d.act=1;` + CAM + F(1)],
  ...[1, 2, 3].map(i => ['kn' + i, `$('hud').hidden=true;for(let i=0;i<20;i++)tick(1/30);`]),
  ['yank', `CAMV.force=null;$('hud').hidden=false;IN.d={};G.me.use=null;` + BOX(1, 2) + AT('[pcTin().bot[0],heliPlace(1).f[1],pcTin().bot[2]]', 5, 1.2) + `heliKick([-8,0,7],1);` + F(12)],
  ['yank2', F(5)],
  ['boxwin', `for(let i=0;i<2;i++){G.me.pitch=-.3}` + AT('[pcTin().bot[0],heliPlace(1).f[1],pcTin().bot[2]]', .72) + F(6) + `pcDo(G.me,interact(G.me));` + F(6)],
  ['setup', `paused=false;menuScene();hostGame(1);SET.mode='obj';SET.goals=6;lobbyUI();0`],
  ['setup2', `for(const q of document.querySelectorAll('.card,.osec,.lopts,.scr'))q.scrollTop=9999;$('amtRow').scrollIntoView({block:'center'});0`],
];
const errs = [], b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
for (const v of vps) {
  const [w, h, mob] = VP[v], ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: !!mob, hasTouch: !!mob, deviceScaleFactor: 1}), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(v + ' pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && !/favicon|ERR_FILE_NOT_FOUND|WebSocket/.test(m.text()) && errs.push(v + ' console: ' + m.text()));
  await p.addInitScript(q => { window.__T = 1; localStorage.setItem('gw_q', JSON.stringify(q)) }, arg('q', 'low'));
  await p.goto('file://' + ROOT + '/index.html'); await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s); if (await p.isVisible('#wY')) await E(`$('wY').click()`); await E(`Net.send=()=>{};S.tut=1;0`);
  for (const [n, js] of FAST ? [['drop0', START(5, 'objD') + F(3)], ...SC.slice(SC.findIndex(q => q[0] == (FAST == 'kn' ? 'kn' : 'put')), SC.findIndex(q => q[0] == 'boxwin'))] : SC) {
    const r = await E(`try{if(DLG.on)dlgClose(true);${js};'say: '+($('msg').style.opacity>0?$('msg').textContent:'-')+' | prompt: '+$('prt').textContent+' | '+(G.phase=='play'?JSON.stringify([G.me.hold,!!G.me.lt,!!G.me.fh,(G.me.rig.DO||{}).H?.map(q=>q.on),(interact(G.me)||{}).s,G.me.state,G.me.pos.map(r2),globalThis.__o==null?0:[pcS()&&pcS().T[__o]&&r2(dist2(pcS().T[__o].sg,G.me.pos)),pcS()&&r2(dist2(pcS().T[__o].p,G.me.pos)),!!G.me.act,!!G.me.use,G.me.look]]):'')}catch(e){'ERR '+e.message}`);
    if (only.length && !only.includes(n)) continue;
    await p.waitForTimeout(150); await p.screenshot({path: `${out}/${v}-${n}.png`, timeout: 180000}); console.log(v, n, r);
  }
  await ctx.close();
}
await b.close(); console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no errors');
