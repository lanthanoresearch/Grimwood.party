// Pictures of the body page and of people at the ends of the sliders (docs/work/body-build.md), to look at.
// Usage: node scripts/shots-body.mjs [outDir] [only=ui|people] [set=heights,women,builds,clothes]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {BODIES_SRC} from './lib-bodies.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-body'), only = arg('only', ''); mkdirSync(out, {recursive: true});
const errs = [], b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}}); p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', JSON.stringify('low')) });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 0}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), shot = async n => { await p.screenshot({path: `${out}/${n}.png`, timeout: 0}); console.log('shot', n) };
await E(BODIES_SRC + '0');
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
if (!only || only == 'ui') {
  for (const [n, w, h, txt] of [['pc', 1280, 720, 1], ['up', 390, 844, 1], ['side', 844, 390, 1], ['up2', 360, 640, 2]]) {
    await p.setViewportSize({width: w, height: h});
    for (const t of ['body', 'feats']) {
      await E(`S.txt=${txt};S.calm=1;accApply();ME.ap=cleanAp({});menuScene();openCust('${t}');${t == 'body' ? "setAp(apOfBody(BODIES[2],ME.ap))" : "setAp(apOfBody(BODIES[4],ME.ap))"};if(!window.__w){window.__w=1;for(let i=0;i<6;i++)tick(.1)}MENU.F=null;for(let i=0;i<3;i++)tick(.1);0`);
      await shot(`ui-${n}-${t}`);
      if (t == 'body') { await E(`$('cbody').scrollTop=9999;0`); await shot(`ui-${n}-${t}-end`) }
    }
    await E(`closeCust();0`);
  }
}
if (!only || only == 'people') {
  /* four people in a row on the character screen's ground: the shortest, average, tallest; then builds; clothed */
  await p.setViewportSize({width: 1000, height: 640});
  await E(`S.txt=1;accApply();ME.ap=cleanAp({});menuScene();document.querySelectorAll('#menu,#warn,.scr,#hud,#gear').forEach(x=>x.style.visibility='hidden');0`);
  for (const [n, L] of Object.entries({
    heights: `[1-TALL_SPAN,1-TALL_SPAN/2,1,1+TALL_SPAN/2,1+TALL_SPAN].map((t,i)=>({h:hOfTall(t,{sx:0}),sx:0,b:0,fs:i%3}))`,
    women: `[1-TALL_SPAN,1-TALL_SPAN/2,1,1+TALL_SPAN/2,1+TALL_SPAN].map((t,i)=>({h:hOfTall(t,{sx:1}),sx:1,b:0,fs:i%3}))`,
    builds: `[[1-TALL_SPAN,-1],[1-TALL_SPAN,1],[1,0],[1+TALL_SPAN,-1],[1+TALL_SPAN,1]].map(([t,b])=>({h:hOfTall(t,{sx:0}),sx:0,b}))`,
    clothes: `[1-TALL_SPAN,1-TALL_SPAN,1,1+TALL_SPAN,1+TALL_SPAN].map((t,i)=>({h:hOfTall(t,{sx:i%2}),sx:i%2,b:i%2?1:-1,ol:[1,3,5,2,6][i],hat:1+i,sc:i%2}))`})) {
    if (arg('set', '') && !arg('set', '').split(',').includes(n)) continue;
    for (const [view, dx, dy, dz, fov] of [['front', 0, 1.15, 4.4, .5], ['side', 3.4, 1.3, 3.4, .5]]) {
      await E(`(()=>{const m=G.ents[0],Q=window.__P0||(window.__P0=[...G.ents[1].pos]),L=${L},Y=window.__Y0??(window.__Y0=G.ents[1].yaw||0),f=[Math.sin(Y),0,Math.cos(Y)],r=[f[2],0,-f[0]];
        if(${JSON.stringify(view)}=='front')G.ents=[m,...L.map((a,i)=>{const q=madd(Q,r,(i-2)*1.0),e=mkHunter({id:50+i,name:'',ap:cleanAp({...AP0,...a}),pos:q,yaw:Y});q[1]=terrainH(q[0],q[2]);e.look=Y;e.lt=e.tool=e.pk=null;refreshHold(e);return e})];
        const at=madd(madd(Q,r,${dx}),f,${dz}),to=[Q[0],terrainH(Q[0],Q[2])+.98,Q[2]];at[1]=terrainH(at[0],at[2])+${dy};
        window.DAY=1;MF.t=1e9;MF.off=false;CAMV.force=[at,norm(sub(to,at)),${fov}];return 0})()`);
      await E(`for(let i=0;i<8;i++)tick(1/30);0`); await shot(`people-${n}-${view}`);
    }
  }
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1) }
console.log('body shots done');
