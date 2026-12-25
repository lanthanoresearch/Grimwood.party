// Every sound of the game really sounds: each one is played through the game's own sfx() and its loudness measured at the game's own
// output (close by, and again 20 m away), in a browser. Usage: node scripts/test-sounds.mjs [folder of another build to print side by side]
import {createRequire} from 'node:module'; import {dirname, join, resolve} from 'node:path'; import {fileURLToPath} from 'node:url';
const {chromium} = createRequire(import.meta.url)('playwright'), root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = async dir => {
  const b = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files']}), p = await b.newPage({viewport: {width: 320, height: 180}}), errs = [];
  p.setDefaultTimeout(240000); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  await p.goto('file://' + dir + '/index.html'); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`audioInit();AU.ctx.resume();0`); await p.waitForFunction(() => window.__E('AU.done?1:0'), null, {polling: 500});
  const r = await E(`(async()=>{const c=AU.ctx,m=AU.m,R={},wait=t=>new Promise(r=>setTimeout(r,t)),keep=AU.m;
    /* each sound gets an output of its own, so they can be measured side by side */
    const one=(n,far)=>{const g=c.createGain();g.gain.value=1;const a=c.createAnalyser();a.fftSize=8192;g.connect(a);const z=c.createGain();z.gain.value=0;a.connect(z);z.connect(c.destination);const rv=AU.rv,X=AU.x;AU.rv=null;AU.m=g;if(X)AU.x={sfx:g,amb:g,bed:g,mus:g};const ear=AU.ear||[0,0,0];try{sfx(n,far?[ear[0]+20,ear[1],ear[2]]:null,1,{s:'earth'})}finally{AU.m=keep;AU.rv=rv;AU.x=X}return a};
    const pk=(a,t)=>{const x=new Float32Array(8192);a.getFloatTimeDomainData(x);let v=0;for(const y of x)v=Math.max(v,Math.abs(y));return v};
    const N=Object.keys(SND);for(let i=0;i<N.length;i+=6){const G=N.slice(i,i+6).flatMap(n=>[[n,0,one(n,0),0],[n,1,one(n,1),0]]);for(let k=0;k<14;k++){await wait(100);for(const g of G)g[3]=Math.max(g[3],pk(g[2]))}for(const [n,f,,v] of G)(R[n]=R[n]||[])[f]=Math.round(v*1000)/1000}
    return JSON.stringify({R,state:c.state,bufs:Object.keys(AU.b).length})})()`);
  await b.close(); return {...JSON.parse(r), errs};
};
const a = await run(root), o = process.argv[2] ? await run(resolve(process.argv[2])) : null; let bad = 0;
for (const n in a.R) { const [x, y] = a.R[n], ok = x > .004 && y > .0005 && x < 4; if (!ok) bad++; if (!ok || o) console.log((ok ? 'ok   ' : 'FAIL ') + n, x, y, o ? '| other ' + (o.R[n] || 'none') : '') }
console.log(`${Object.keys(a.R).length} sounds, ${a.bufs} recordings, ${a.state}; errors: ${a.errs.join(' | ') || 'none'}`); if (a.errs.length || a.state != 'running') bad++;
console.log(bad ? bad + ' failed' : 'sounds ok'); process.exit(bad ? 1 : 0);
