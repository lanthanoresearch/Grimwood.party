// In-game screenshots of the game modes (modes stream, fix round): Hunt's HUD (its life bar, where it howled, the
// countdown while dead), getting out in Escape (watching the others, no play buttons), the lanterns at the tasks in
// Objectives (third and first person, near and far), a cold signal fire without a torch, the task notes in the corner,
// the monster's first view. The frame loop does not run under window.__T: frames are driven by hand.
// Usage: node scripts/shots-modes-play.mjs [outDir] [vp=pl,dt] [only=hunt,esc-after,...]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-modes-play'); mkdirSync(out, {recursive: true});
const vps = arg('vp', 'pl,dt').split(','), only = arg('only', '').split(',').filter(Boolean);
const VP = {dt: [1280, 720, 0], pl: [844, 390, 1]};
const START = (mode, role = 'h', seed = 'qa1', extra = '') => `S.fp=0;IN.d={};if(G.phase!='menu'){paused=false;menuScene()}SET.role='${role}';SET.soloWho=SET.role=='m'?'me':'ai';hostGame(1);${extra}SET.mode='${mode}';SET.len=20;SET.wake=0;if(!window.__c0)window.__c0=castNight;castNight=()=>{const r=window.__c0();r.setup.seed='${seed}';return r};lobbyUI();$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;`;
/* stand d metres from the current task, facing it */
const NEAR = (d, k = 0) => `{const me=G.me,x=curStage().T[${k}].p,a=Math.atan2(x[0]-me.pos[0],x[2]-me.pos[2]);me.pos=[x[0]-Math.sin(a)*${d},0,x[2]-Math.cos(a)*${d}];me.pos[1]=surf(me.pos[0],me.pos[2],500);me.vel=[0,0,0];me.look=me.yaw=IN.yaw=a;IN.pitch=-.12}`;
/* look at the task's lantern from d metres (on the side away from the stake) */
const LAN = d => `{const me=G.me,x=curStage().T[0],L=lanternAt(x).L,a=Math.atan2(L[0]-x.p[0],L[2]-x.p[2])+Math.PI*.75;me.pos=[L[0]+Math.sin(a)*${d},0,L[2]+Math.cos(a)*${d}];me.pos[1]=surf(me.pos[0],me.pos[2],500);me.vel=[0,0,0];const b=Math.atan2(L[0]-me.pos[0],L[2]-me.pos[2]);me.look=me.yaw=IN.yaw=b;IN.pitch=-.15}`;
const F = n => `for(let i=0;i<${n};i++){T0+=1/15;logic(1/15)}for(let i=0;i<2;i++)tick(1/30);`;
const NOAI = `for(const m of monsters())m.ai=null;`;
const SC = [
  ['hunt', START('hunt') + NOAI + F(30)],
  ['hunt-howl', `{const m=monsters()[0];m.hwN=G.t}` + F(20)],
  ['hunt-shotmon', `{const m=monsters()[0],me=G.me;me.pos=[m.pos[0]-8,0,m.pos[2]];me.pos[1]=surf(me.pos[0],me.pos[2],500);me.look=me.yaw=IN.yaw=Math.PI/2;IN.pitch=0;m.life=m.maxLife*.4;hurtMon(m,140,me,'revolver')}` + F(4)],
  ['hunt-dead', `killH(G.me,'claw');` + F(45)],
  ['hunt-back', F(120)],
  ['classic-hit', START('classic') + NOAI + `{const m=monsters()[0],me=G.me;me.pos=[m.pos[0]-6,0,m.pos[2]];me.pos[1]=surf(me.pos[0],me.pos[2],500);me.look=me.yaw=IN.yaw=Math.PI/2;IN.pitch=0;hurtMon(m,45,me,'axe')}` + F(6)],
  ['reach', START('reach') + NOAI + F(30)],
  ['esc-after', `{const p=curStage().T[0].p;G.me.pos=[p[0]+1,p[1]+.1,p[2]+1];G.me.vel=[0,0,0]}` + F(30)],
  ['esc-after2', F(60)],
  ['obj-start', START('obj', 'h', 'qa2') + NOAI + F(30)],
  ['obj-lan12', LAN(12) + F(20)],
  ['obj-lan4-fp', 'S.fp=1;' + LAN(4) + F(20)],
  ['obj-fp4', 'S.fp=1;' + NEAR(4) + F(20)],
  ['obj-prompt', 'S.fp=1;' + NEAR(1.3) + F(15)],
  ['obj-far40', 'S.fp=0;' + NEAR(40) + F(20)],
  ['fires-start', START('obj', 'h', 'qa1') + NOAI + F(30)],
  ['fires-cold', `if(G.me.lt){G.me.lt.lit=0}` + NEAR(1.5) + F(20)],
  ['fires-lan', LAN(5) + F(20)],
  ['mon-reach', START('reach', 'm', 'qa1') + F(8)],
  ['mon-hunt', START('hunt', 'm', 'qa1') + F(8)],
  ['mon-hunt-later', F(45)],
  ['mon-obj2', START('obj', 'm', 'qa2') + F(8)],
];
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
for (const v of vps) {
  const [w, h, mob] = VP[v];
  const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: !!mob, hasTouch: !!mob, deviceScaleFactor: 1});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(v + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/favicon|ERR_FILE_NOT_FOUND|WebSocket/.test(m.text()) && errs.push(v + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
  await p.goto('file://' + ROOT + '/index.html');
  await p.waitForFunction(() => window.__E, null, {timeout: 300000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`Net.send=()=>{};S.tut=1;0`);
  for (const [n, js] of SC) {
    if (only.length && !only.some(o => n.startsWith(o))) continue;
    const t0 = Date.now();
    const r = await E(`try{if(DLG.on)dlgClose(true);${js};'ok '+(G.setup?G.setup.sc||'':'')+' | '+($('mobj')&&!$('mobj').hidden?$('mobj').textContent:'-')+' | bar:'+($('mlb')&&!$('mlb').hidden?$('mlb').textContent:'-')+' | say:'+(($('msg')||{}).style.opacity>0?$('msg').textContent:'')+' | prompt:'+$('prt').textContent+' | gone:'+document.body.classList.contains('gone')}catch(e){'ERR '+e.message+e.stack}`);
    await p.waitForTimeout(100);
    try { await p.screenshot({path: `${out}/${v}-${n}.png`, timeout: 180000}) } catch (e) { console.log('shot fail', n, e.message.slice(0, 80)) }
    console.log(v, n, ((Date.now() - t0) / 1000).toFixed(0) + 's', r);
  }
  await ctx.close();
}
await b.close();
console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no errors');
