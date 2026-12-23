// The heaviest and the thinnest people in every garment, in the game's own renderer, to look at (docs/work/gear.md,
// docs/work/body-build.md): five in a row by day from in front, behind and the side, and the character screen on a phone
// upright and sideways and on a computer. It also checks there that no text runs out of its box.
// Usage: node scripts/shots-bodyfit.mjs [outDir] [only=people|page] [wear=poncho,coat,cloak,...] [view=front,back,side,close]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const arg = (k, d = '') => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-bodyfit'), only = arg('only'); mkdirSync(out, {recursive: true});
const OL = {plain: 0, poncho: 1, ghillie: 2, hunting: 3, shell: 4, coat: 5, cloak: 6, vest: 7}, wear = arg('wear', only == 'people' ? 'poncho,cloak,coat,vest,hunting,shell,ghillie,plain' : 'poncho,coat,cloak').split(',');
/* the ends of the sliders: [name, a woman?, how tall -1..1, build] */
const ENDS = [['shortheavy', 1, -1, 1], ['heavy', 0, 0, 1], ['average', 0, 0, 0], ['tallheavy', 0, 1, 1], ['tallthin', 1, 1, -1]];
const errs = [], b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1100, height: 640}}); p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', JSON.stringify('low')) });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 0}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), shot = async n => { await p.screenshot({path: `${out}/${n}.png`, timeout: 0}); console.log('shot', n) };
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
const look = ([, sx, t, bd], w) => `cleanAp({...AP0,sx:${sx},b:${bd},h:hOfTall(1+TALL_SPAN*${t},{sx:${sx}}),ol:${OL[w.split('+')[0]] || 0},sc:${/scarf/.test(w) ? 1 : 0},hat:${/hat/.test(w) ? 1 : 0},c1:5,oc:${w == 'coat' ? 2 : 1},hair:${sx ? 3 : 1}})`;
let bad = 0;
if (!only || only == 'page') for (const w of wear) for (const [n, W, H] of [['up', 390, 844], ['side', 844, 390], ['pc', 1280, 720]]) {
  await p.setViewportSize({width: W, height: H});
  for (const e of [ENDS[1], ENDS[4]]) {
    await E(`ME.ap=${look(e, w)};S.calm=1;accApply();menuScene();openCust('body');for(let i=0;i<14;i++)tick(1/30);0`);
    const o = await p.evaluate(() => [...document.querySelectorAll('#cust *, #cpanel *')].filter(x => x.children.length == 0 && x.textContent.trim() && x.offsetParent && (x.scrollWidth > x.clientWidth + 1 && x.clientWidth > 0 && getComputedStyle(x).display != 'inline' || x.getBoundingClientRect().right > innerWidth + 1)).map(x => x.textContent.trim().slice(0, 40)));
    if (o.length) { bad++; console.log(`  FAIL ${n} ${e[0]} ${w}: text out of its box: ${o.join(' | ')}`) }
    await shot(`page-${w}-${n}-${e[0]}`);
  }
  await E(`closeCust();0`);
}
if (!only || only == 'people') {
  await p.setViewportSize({width: 1100, height: 640});
  await E(`ME.ap=cleanAp({});menuScene();document.querySelectorAll('#menu,#warn,.scr,#hud,#gear').forEach(x=>x.style.visibility='hidden');0`);
  const V = {front: [.6, 1.25, 4.2, .5], back: [-.6, 1.5, -4.2, .5], side: [3.6, 1.2, 2.6, .5], close: [.3, 1.9, 2.3, .55], low: [-.8, .3, -3.6, .5]};
  for (const w of wear) for (const [i, vn] of arg('view', 'front,back,close').split(',').entries()) {
    const [dx, dy, dz, fov] = V[vn];
    await E(`(()=>{const m=G.ents[0],Q=window.__P0||(window.__P0=[...G.ents[1].pos]),L=[${ENDS.map(e => look(e, w)).join(',')}],Y=window.__Y0??(window.__Y0=G.ents[1].yaw||0),f=[Math.sin(Y),0,Math.cos(Y)],r=[f[2],0,-f[0]];
      if(${i}==0)G.ents=[m,...L.map((a,i)=>{const q=madd(Q,r,(i-2)*.95),e=mkHunter({id:50+i,name:'',ap:a,pos:q,yaw:Y});q[1]=terrainH(q[0],q[2]);e.look=Y;e.lt=e.tool=e.pk=null;refreshHold(e);return e})];
      const at=madd(madd(Q,r,${dx}),f,${dz}),to=[Q[0],terrainH(Q[0],Q[2])+${vn == 'close' ? 1.35 : .98},Q[2]];at[1]=terrainH(at[0],at[2])+${dy};
      window.DAY=1;MF.t=1e9;MF.off=false;CAMV.force=[at,norm(sub(to,at)),${fov}];return 0})()`);
    await E(`for(let i=0;i<8;i++)tick(1/30);0`); await shot(`people-${w}-${vn}`);
  }
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1) }
console.log(bad ? `${bad} FAILED` : 'bodyfit shots done'); process.exit(bad ? 1 : 0);
