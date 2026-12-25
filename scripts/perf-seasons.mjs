// What a frame costs in winter against summer: the same places, the same people, low quality on a phone's screen.
// Counts the processor time of the whole browser (its software renderer included), so a busy machine does not matter; what the
// page itself does per frame, and the longest piece of work while winter is being built, are measured apart.
// Usage: node scripts/perf-seasons.mjs [Q=low] [W=844] [H=390] [frames=12]      (env)
import {createRequire} from 'node:module';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url), {chromium} = require('playwright'), env = process.env, q = env.Q || 'low', F = +(env.frames || 6);
const s = await chromium.launchServer({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']}), root = s.process().pid;
const cpu = () => { const P = {}; for (const d of readdirSync('/proc')) if (/^\d+$/.test(d)) try { const a = readFileSync(`/proc/${d}/stat`, 'utf8'), f = a.slice(a.lastIndexOf(')') + 2).split(' '); P[d] = [+f[1], +f[11] + +f[12]] } catch (e) {} let t = 0; for (const d in P) { let x = d; while (x && x != root && P[x]) x = String(P[x][0]); if (x == root) t += P[d][1] } return t * 10 };
const b = await chromium.connect(s.wsEndpoint()), p = await b.newPage({viewport: {width: +(env.W || 844), height: +(env.H || 390)}}); p.setDefaultTimeout(900000);
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() == 'error' && errs.push(m.text()));
await p.addInitScript(q => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch (e) {} let s = 7; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256 | 0; return a } }, q);
await p.goto('file://' + resolve(env.PAGE || 'index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s); await E(`Q=QUAL['${q}'];WX.settle=1;if(!$('warn').hidden)$('wY').click();0`);
/* how long the longest piece of building winter takes, once somebody picks it */
const build = JSON.parse(await E(`(()=>{winWant(1);const L=[];for(let i=0;i<4000&&WIN.want==1;i++){const n=WIN.i,t=performance.now();winTick();L.push([performance.now()-t,n])}return JSON.stringify({n:L.length,L:L.sort((a,b)=>b[0]-a[0]).slice(0,6).map(x=>[+x[0].toFixed(1),x[1]])})})()`));
console.log(`building winter: ${build.n} pieces, the longest ${build.L.map(x => x[0] + ' ms (job ' + x[1] + ')').join(', ')}`);
const R = {};
for (const sea of [0, 1]) {
  await E(`if(!window.__lw){window.__lw=loadWorld;loadWorld=(c,o)=>__lw('PERFSEASONS',o)}0`);   // the same woods both times
  await E(`SET.role='h';SET.soloWho='ai';SET.opt={...seaPick(SET.opt,${sea ? 1 : 0}),map:1};hostGame(1)`); await p.waitForTimeout(300); await E(`$('bGo').click()`);
  for (let i = 0; i < 80 && await E('G.phase') != 'play'; i++) { await E(`if(!$('hwS').hidden&&$('hwS').offsetParent)$('hwS').click();if(G.phase=='cut')G.ct=CUTL;logic(.05);0`); await p.waitForTimeout(100) }
  for (const [name, spot, wx] of [['forest', 'fir', 0], ['field', 'field', 0], ['camp', 'camp', 0], ['falling', 'field', 1]]) {
    await E(`(()=>{const r=REGL.filter(r=>r.t=='${spot}').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0]||REGL[3];for(const e of G.ents)e.ai=null;const me=G.me,x=r.x+4,z=r.z+3;/* you four metres in front of the camera, a little to the right, as in the game; nobody else near */const px=x+sin(1)*4-cos(1)*.8,pz=z+cos(1)*4+sin(1)*.8;me.pos=[px,surf(px,pz,1e4),pz];for(const e of G.ents)if(e!==me)e.pos=[x-sin(1)*150,terrainH(x-sin(1)*150,z-cos(1)*150),z-cos(1)*150];me.vel=[0,0,0];IN.yaw=me.yaw=1;IN.pitch=-.1;CAMV.force=[[x,terrainH(x,z)+1.7,z],norm([sin(1),-.08,cos(1)]),.62];WX.force=.8;WXN.force={r:${wx && !sea ? .7 : 0},sn:${wx && sea ? .8 : 0},w:.4,f:0,s:0,calm:0,wet:0,fl:0,fa:1,hush:0};G.t=200;/* all the ground there is to see is made first: else it is counted how far each has got */{const f=renderScene;renderScene=S=>{S.warm=1;f(S)};try{for(let i=0;i<3;i++){logic(1/30);draw(1/30)}}finally{renderScene=f}}for(let i=0;i<4;i++){logic(1/30);draw(1/30)}
      for(let i=0;i<300;i++)if(SEA.n)trkAdd(x+sin(1)*i*.05,z+cos(1)*i*.05,1,0,i&1?1:-1,1,.12,0);window.__px=()=>{const b=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b)};__px();return 0})()`);
    /* (it once stood inside somebody and measured the back of a coat for days: PICS=<folder> keeps what it looks at) */
    if (env.PICS) writeFileSync(`${env.PICS}/perf-${sea ? 'winter' : 'summer'}-${name}.jpg`, Buffer.from((await E(`(()=>{draw(1/30);return canvas.toDataURL('image/jpeg',.9)})()`)).split(',')[1], 'base64'));
    const far = await E(`(()=>{let d=1e9;for(const e of G.ents)d=min(d,dist2(e.pos,CAMV.pos));return d})()`); if (far < 2.5) errs.push(name + ': somebody stands in the camera, ' + far.toFixed(1) + ' m');
    /* the least of a few goes: what else the machine does only ever adds */
    let c = 1e9, js = 1e9; for (let n = 0; n < 4; n++) { const c0 = cpu(), j = await E(`(()=>{let t=0;for(let i=0;i<${F};i++){logic(1/30);const a=performance.now();draw(1/30);t+=performance.now()-a;__px()}return t/${F}})()`); c = Math.min(c, (cpu() - c0) / F); js = Math.min(js, j) }
    (R[name] ||= [])[sea] = [c, await E('ST.dc'), await E('ST.tri/1e3|0'), js, await E('G.worldCode')];
  }
  await E('toMenu()'); await p.waitForTimeout(600);
}
let S = 0, W = 0; for (const k in R) { const [a, w] = R[k]; if (a[4] != w[4]) errs.push('not the same woods: ' + a[4] + ' ' + w[4]); S += a[0]; W += w[0]; console.log(k.padEnd(8), `summer ${a[0].toFixed(0)} ms cpu, ${a[1]} calls, ${a[2]}k triangles   winter ${w[0].toFixed(0)} ms, ${w[1]} calls, ${w[2]}k   ${((w[0] / a[0] - 1) * 100).toFixed(0)} %`) }
console.log(`all: winter ${((W / S - 1) * 100).toFixed(0)} % against summer (${q})`);
await b.close(); await s.close(); if (errs.length) { console.error([...new Set(errs)].slice(0, 5).join('\n')); process.exit(1) }
