// Customize framing: at every phone size, the whole person (hat to feet) stays inside the free part of the screen
// (not under the options sheet or the stats), at the shortest and the tallest height, while the slider moves and after.
// Projects the head top and the feet through the real camera each frame and prints the margins; saves screenshots.
// Usage: node scripts/test-framing.mjs [outDir] [q=low] [vp=pp390,pl844,...]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-framing'); mkdirSync(out, {recursive: true});
const q = (process.argv.find(a => a.startsWith('q=')) || '').slice(2);
const VP = [['pp390', 390, 844, 1], ['pp360', 360, 740, 1], ['pl844', 844, 390, 1], ['pl740', 740, 360, 1], ['pl640', 640, 360, 1], ['pl915', 915, 412, 1], ['tab', 1024, 768, 1], ['dt1280', 1280, 720, 0]];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const errs = [], bad = [];
for (const mobile of [1, 0]) {
  const only = (process.argv.find(a => a.startsWith('vp=')) || '').slice(3).split(',').filter(Boolean);
  const vps = VP.filter(v => v[3] == mobile && (!only.length || only.includes(v[0]))); if (!vps.length) continue;
  const ctx = await b.newContext({viewport: {width: vps[0][1], height: vps[0][2]}, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: 1});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1 });
  if (q) await p.addInitScript(q => localStorage.setItem('gw_q', JSON.stringify(q)), q);
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`Net.send=()=>{};S.tut=1;
   /* screen position of a world point through the menu camera of the last frame (91-menu-scene MENU.camInfo) */
   window.__px=w=>{const I=MENU.camInfo,V=M4.mul(M4.persp(I.hx,I.hy,CAMN,CAMF),M4.look(I.cam,add(I.cam,I.D),[0,1,0])),x=V[0]*w[0]+V[4]*w[1]+V[8]*w[2]+V[12],y=V[1]*w[0]+V[5]*w[1]+V[9]*w[2]+V[13],c=V[3]*w[0]+V[7]*w[1]+V[11]*w[2]+V[15];return[(x/c*.5+.5)*innerWidth,(1-(y/c*.5+.5))*innerHeight]};
   /* the person's top (head plus hat), bottom (feet), and sides (hands, head, ankles) on screen, against the free part of the screen */
   window.__fr=()=>{const c=G.ents[1],W=c.rig.w,s=c.ap.h||1,top=__px([W.hea[0],W.hea[1]+.45*s,W.hea[2]]),ft=[W.anL,W.anR,W.baL,W.baR].map(a=>__px([a[0],a[1]-.06,a[2]])),bot=Math.max(...ft.map(f=>f[1])),f=menuFree(),xs=[W.haL,W.haR,W.hea,W.anL,W.anR].map(a=>__px(a)[0]);return{top:Math.round(top[1]),bot:Math.round(bot),y0:Math.round(f.y0),y1:Math.round(f.y1),mt:Math.round(top[1]-f.y0),mb:Math.round(f.y1-bot),ml:Math.round(Math.min(...xs)-f.x0),mr:Math.round(f.x1-Math.max(...xs))}};0`);
  for (const [vn, w, h] of vps) {
    await p.setViewportSize({width: w, height: h});
    await E(`dispatchEvent(new Event('resize'));if(MENU.mode=='cust')closeCust();menuScene();show('menu');for(let i=0;i<10;i++)tick(1/15);openCust('body');for(let i=0;i<45;i++)tick(1/30);0`);
    for (const [hn, hv] of [['short', .828], ['tall', 1.172]]) {
      /* move the slider the way a finger does: many small steps, a frame each */
      const R = await E(`(()=>{const i=[...document.querySelectorAll('#cbody input[type=range]')].find(x=>x.getAttribute('aria-label')=='Height');const v0=+i.value,R=[];for(let k=1;k<=12;k++){i.value=v0+(${hv}-v0)*k/12;i.dispatchEvent(new Event('input',{bubbles:true}));tick(1/30);R.push(__fr())}for(let k=0;k<45;k++){tick(1/30);if(k%5==4)R.push(__fr())}return R})()`);
      const mt = Math.min(...R.map(r => r.mt)), mb = Math.min(...R.map(r => r.mb)), ml = Math.min(...R.map(r => r.ml)), mr = Math.min(...R.map(r => r.mr)), last = R[R.length - 1];
      const ok = mt >= 0 && mb >= 0 && ml >= 0 && mr >= 0;
      console.log(`${vn.padEnd(7)} ${hn.padEnd(5)} free ${last.y0}..${last.y1}  person ${last.top}..${last.bot}  worst margin top ${mt} bottom ${mb} left ${ml} right ${mr}  ${ok ? 'ok' : 'CUT'}`);
      if (!ok) bad.push(`${vn} ${hn}`);
      await p.screenshot({path: `${out}/${vn}-${hn}.png`, timeout: 900000});
    }
  }
  await ctx.close();
}
await b.close();
if (errs.length) { console.error('ERRORS', errs.slice(0, 5)); process.exit(1) }
console.log(bad.length ? 'cut: ' + bad.join(', ') : 'framing ok');
