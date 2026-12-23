// The end of the world, looked at: stands you at the rim and takes pictures (owner message 129).
// Usage: node scripts/shots-edge.mjs [outDir] [only=name,name] ; env Q=low|med|high, W, H, SEED, MAP
//   camera views are given as [angle round the world, metres inside (-) or past (+) the lip, eye height, look: turn from
//   straight out, pitch]; tp=1 uses the game's own third-person camera with you standing there, fp=1 its first person.
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const A = process.argv.slice(2), arg = (k, d) => (A.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(A.find(a => !a.includes('=')) || '.shots-edge'); mkdirSync(out, {recursive: true});
const only = arg('only', '').split(',').filter(Boolean);
const V = {
  out: {a: .6, e: -1.2, y: 1.7, t: 0, p: -.12}, down: {a: .6, e: -.6, y: 1.7, t: .15, p: -.75}, side: {a: .6, e: -1.5, y: 1.7, t: 1.15, p: -.2},
  side2: {a: 2.4, e: -1.5, y: 1.7, t: -1.2, p: -.28}, out2: {a: 2.4, e: -1.2, y: 1.7, t: .3, p: -.3}, crouch: {a: 2.4, e: -1.2, y: .9, t: -.3, p: -.2},
  fp: {a: .6, e: -1.4, t: .1, p: -.35, fp: 1}, tp: {a: .6, e: -1.4, t: .2, p: -.18, tp: 1}, tpdown: {a: 2.4, e: -1.4, t: -.3, p: -.5, tp: 1}, tpside: {a: 2.4, e: -1.6, t: 1.2, p: -.2, tp: 1},
  in8: {a: .6, e: -8, y: 1.7, t: 0, p: -.1}, in15: {a: .6, e: -15, y: 1.7, t: 0, p: -.1}, in30: {a: .6, e: -30, y: 1.7, t: 0, p: -.08}, in100: {a: .6, e: -100, y: 1.7, t: 0, p: -.05},
  mon: {a: .6, e: -1.8, t: .3, p: -.22, tp: 1}, high30: {a: .6, e: -30, y: 14, t: 0, p: -.3}, fall: {rv: 1, e: -1.2, y: 1.7, t: .5, p: -.3}, falls2: {rv: 1, off: 26, e: -1.2, y: 1.7, t: -.8, p: -.25},
};
/* more views: V='{"name":{...}}' */Object.assign(V, JSON.parse(process.env.V || '{}'));
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
try {
  const p = await b.newPage({viewport: {width: +(process.env.W || 960), height: +(process.env.H || 540)}});
  p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
  p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
  p.setDefaultTimeout(240000);
  if (process.env.SEED) await p.addInitScript(a => { Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }, +process.env.SEED);
  await p.addInitScript(q => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch {} }, process.env.Q || 'high');
  /* what is sent to the GPU is waited for every few megabytes: keeps the browser small on a crowded machine */
  await p.addInitScript(() => { let n = 0; const G = WebGL2RenderingContext.prototype;
    for (const k of ['bufferData', 'texImage2D', 'texSubImage2D', 'texSubImage3D', 'texImage3D']) { const f = G[k]; G[k] = function (...a) { const r = f.apply(this, a); for (const x of a) if (x && x.byteLength) n += x.byteLength; if (n > 6e6) { n = 0; this.finish() } return r } } });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 240000});
  await p.evaluate(q => window.__E(`Q=QUAL['${q}'];0`), process.env.Q || 'high');
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`Q=QUAL['${process.env.Q || 'high'}'];SET.role='${process.env.ROLE || 'h'}';SET.soloWho=SET.role=='m'?'me':'ai';if(${process.env.MAP || -1}>=0)SET.map=${process.env.MAP || 0};SET.max=${process.env.PEOPLE || 2};hostGame(1)`);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  console.log(new Date().toISOString().slice(11,19), 'phase', await E('G.phase'), 'seed', await E('SEED'), 'rivers over the rim', await E(`RIVERS.length`));
  await E(`$('hud').hidden=true;window.__cf=camFor;window.__me=G.me;G.ents=G.ents.filter(e=>{e.ai=null;return 1});for(const e of G.ents)if(e!==G.me)e.pos=[0,terrainH(0,0),0];`);
 const mem = async w => console.log(' ', w, new Date().toISOString().slice(14, 19), await E(`round(performance.memory.usedJSHeapSize/1e6)+' MB of script, '+round(performance.memory.totalJSHeapSize/1e6)`)); if (process.env.MEM) await mem('start');
  for (const [n, v] of Object.entries(V)) {
    if (only.length && !only.includes(n)) continue;
    const t0 = Date.now();
    await E(`(()=>{const v=${JSON.stringify(v)};G.t=G.len*.5;G.inAt=0;let a=v.a;
      if(v.rv){const R=RIVERS.find(q=>rimDist(q.X[q.n-1],q.Z[q.n-1])>-8)||RIVERS[0];a=atan2(R.Z[R.n-1],R.X[R.n-1])+(v.off??12)/WORLD_R}
      const R0=rimR(cos(a)*WORLD_R,sin(a)*WORLD_R);let R=R0-8;while(R<R0+12&&terrainH(cos(a)*R,sin(a)*R)-terrainH(cos(a)*(R+.5),sin(a)*(R+.5))<.8)R+=.25;
      const x=cos(a)*(R+v.e),z=sin(a)*(R+v.e),b=a+v.t,d=[cos(b)*cos(v.p),sin(v.p),sin(b)*cos(v.p)],y=v.abs?hFeat(cos(a)*(R-1),sin(a)*(R-1),1):terrainH(x,z);
      const me=G.me;me.pos=[x,y,z];me.vel=[0,0,0];me.yaw=atan2(d[0],d[2]);IN.yaw=me.yaw;IN.pitch=v.p;me.rig.first=1;
      if(v.tp||v.fp){camFor=__cf;S.fp=!!v.fp;if(typeof CAMV!='undefined')CAMV.force=null}else{me.pos=[cos(a)*(R-40),0,sin(a)*(R-40)];me.pos[1]=terrainH(me.pos[0],me.pos[2]);window.__cam=[x,y+v.y,z];window.__dir=d;camFor=()=>[__cam,__dir]}
      return 0})()`);
    const N = +process.env.N || (v.tp || v.fp ? 5 : 4);
    if (v.tp || v.fp) { console.log('  settling'); await E(`for(let i=0;i<9;i++){T0+=.1;logic(.1);__cf(G.me,.1)}0`) }
    for (let i = 0; i < N; i++) await E(`${i > 1 && !(v.tp || v.fp) ? 'T0+=3;' : ''}if(typeof RSK!='undefined')RSK.force=${process.env.OFF ? 0 : 1};${process.env.PRE || ''};draw(.05)`), process.env.MEM && await mem('draw ' + i);
    const url = await E(`canvas.toDataURL('image/png')`); writeFileSync(`${out}/${n}.png`, Buffer.from(url.split(',')[1], 'base64'));
    console.log('shot', n, Date.now() - t0, 'ms', await E(`JSON.stringify({k:typeof RSK!='undefined'?RSK.k:0,e:rimDist(G.me.pos[0],G.me.pos[2]),st:G.me.state})`));
  }
} catch (e) { errs.push(String(e)) }
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
console.log('shots ok');
