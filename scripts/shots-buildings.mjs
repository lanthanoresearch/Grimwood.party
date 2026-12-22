// Buildings, close up: boots the game headlessly, starts a solo night in a world with every kind of building,
// and photographs each kind from outside and inside, whole and broken into, as a person and as the creature.
// Usage: node scripts/shots-buildings.mjs [outDir] [only-these-shots,comma,separated]
//   env: RESUME=1 skips shots already in outDir, BOOTQ detail tier (default med), NOCLOTH=1 leaves the cloth out,
//   T (night fraction, default .08 = dusk light so the work can be judged; .5 = deep night), W, H, Q (quality)
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-buildings'); mkdirSync(out, {recursive: true});
const only = process.argv[3] ? process.argv[3].split(',') : null;
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: +(process.env.W || 960), height: +(process.env.H || 540)}});
p.on('crash', () => console.error('the page crashed (out of memory on a loaded machine?)'));
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => (m.type() == 'error' || process.env.LOG) && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
/* the detail tier to build with (BOOTQ=high for full textures; medium keeps the page under the memory a loaded test machine allows) */
await p.addInitScript(q => { try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch (e) {} }, process.env.BOOTQ || 'med');
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const T0 = Date.now(), lg = m => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', m);
const E = s => p.evaluate(s => window.__E(s), s);
lg('booted');
await p.waitForTimeout(1500);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
if (process.env.Q) await E(`Q=QUAL['${process.env.Q}']`);
await E(`SET.role='${process.env.ROLE || 'h'}';SET.soloWho=SET.role=='m'?'me':'ai';SET.opt={...SET.opt,obj:3};hostGame(1)`);
await p.waitForTimeout(500); lg('hosted');
await E(`$('bGo').click()`); lg('game started');
for (let i = 0; i < 30 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
/* the world with every kind of building (scripts: found with lib-node-world) */
/* (the night's own world, made with Objects: Lots, has every kind; set WORLD=1 to load the test world BLD1 instead: slow) */
if (process.env.WORLD) await E(`loadWorld('BLD1',{land:2,obj:3});0`);
await E(`G.ents.forEach(e=>{e.ai=null;e.pos=[e.pos[0]+400,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])});0`);
lg('kinds: ' + await E(`[...new Set(BLD.list.map(b=>b.k))].join(' ')`));
await E(`window.__cam=[0,60,0];window.__dir=[1,0,0];camFor=(e,dt)=>[window.__cam,window.__dir];$('hud').hidden=true;0`);
/* a view of building B: from (u, w, y) local to it, looking at (u, w, y) local */
await E(`window.__bv=(k,n,from,to)=>{const B=BLD.list.filter(b=>b.k==k)[n||0];if(!B)return null;const f=bW(B,from[0],from[1]),t=bW(B,to[0],to[1]);return[[f[0],B.y+from[2],f[1]],[t[0],B.y+to[2],t[1]]]};0`);
if (process.env.NOCLOTH) await E(`clothBatches=()=>{};clothTick=()=>{};0`);
lg('world loaded, heap ' + await E(`(performance.memory?performance.memory.usedJSHeapSize/1e6|0:0)+' MB'`));
const kinds = ['cabin', 'shed', 'barn', 'church', 'ranger', 'trailer', 'ruin'];
const views = [];
for (const k of kinds) {
  const P = await E(`(()=>{const P=bldPlan('${k}',BLD.list.find(b=>b.k=='${k}')?.P.v||0);return{w:P.w,l:P.l,h:P.h,top:P.top}})()`);
  const D = Math.max(P.w, P.l) * 2.1 + 4;
  views.push({n: k + '-front', v: [k, 0, [P.w * .9, P.l + D * .85, 1.7], [0, 0, P.h * .6]]});
  views.push({n: k + '-back', v: [k, 0, [-P.w - D * .6, -P.l - D * .6, 2.2], [0, 0, P.h * .5]]});
  views.push({n: k + '-inside', v: [k, 0, [P.w * .55, P.l * .75, 1.6], [-P.w * .3, -P.l * .7, 1.0]]});
}
views.push({n: 'cabin-broken', pre: `{const B=BLD.list.find(b=>b.k=='cabin');for(const o of B.P.br)bldBreak(B,o.id,null,0);B.P.rf.forEach((q,i)=>bldRoofBreak(B,i,0));for(const f of B.fur)if(f.hp)furBreak(f,null,0);for(let i=0;i<90;i++)bldFx(1/30)}`, v: ['cabin', 0, [-6, 7, 2.2], [0, 0, 1.2]]});
views.push({n: 'cabin-broken-in', v: ['cabin', 0, [1.5, 2.4, 1.6], [-1, -2, .9]]});
views.push({n: 'barn-broken', pre: `{const B=BLD.list.find(b=>b.k=='barn');for(const o of B.P.br)bldBreak(B,o.id,null,0);for(let i=0;i<90;i++)bldFx(1/30)}`, v: ['barn', 0, [9, -12, 2.5], [0, 0, 2]]});
/* cloth: washing by a cabin, the ranger's flag, a camp's tent and tarp (26-cloth), after a few seconds of wind */
const settle = `for(let i=0;i<120;i++)clothTick(1/60)`;
await E(`window.__cv=(n,from,to)=>{const r=REGL.filter(r=>r.t=='camp')[n||0];if(!r)return null;const f=toW(r,from[0],from[1]),t=toW(r,to[0],to[1]);return[[f[0],r.h+from[2],f[1]],[t[0],r.h+to[2],t[1]]]};0`);
{
  const lu = await E(`(()=>{const B=BLD.list.find(b=>b.k=='cabin');return B.P.line[0][0]})()`);
  views.push({n: 'cabin-wash', pre: settle, v: ['cabin', 0, [lu + Math.sign(lu) * 5, -4.5, 1.8], [lu, 0, 1.3]]});
  views.push({n: 'ranger-flag', pre: settle, v: ['ranger', 0, [-2, 14, 2.5], [3, 6, 5.5]]});
  views.push({n: 'camp-tent', pre: settle, cv: [0, [4.2, 4.5, 1.7], [-.3, -.8, .7]]});
  views.push({n: 'camp-tarp', pre: settle, cv: [1, [-4, 2.5, 1.8], [-.6, -3.4, .6]]});
}
for (const v of views) {
  if (only && !only.includes(v.n)) continue;
  if (process.env.RESUME && existsSync(`${out}/${v.n}.png`)) continue;   /* after a crash: only what is missing */
  const t0 = Date.now();
  if (v.pre) await E(v.pre);
  const ok = await E(`(()=>{const q=${v.cv ? `__cv(...${JSON.stringify(v.cv)})` : `__bv(...${JSON.stringify(v.v)})`};if(!q)return 0;G.t=G.len*${process.env.T ?? .08};G.warm=1;window.__cam=q[0];window.__dir=norm(sub(q[1],q[0]));return 1})()`);
  if (!ok) { console.log('no', v.n); continue }
  for (let i = 0; i < 4; i++) { await E(`draw(.016);gl.finish();0`); lg('  frame ' + i + ' heap ' + await E(`(performance.memory?performance.memory.usedJSHeapSize/1e6|0:0)+' MB'`)) }
  /* the canvas itself (kept under __T): cheaper than a page screenshot on a machine short of memory */
  const url = await E(`canvas.toDataURL('image/png')`);
  writeFileSync(`${out}/${v.n}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log('shot', v.n, Date.now() - t0, 'ms', await E(`JSON.stringify({tri:ST.tri,dc:ST.dc})`));
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
console.log('shots ok');
