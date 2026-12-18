// QA: the monster's mesh sizes, build times and the triangles drawMonster submits per frame, per quality
// (no frames drawn: counts follow drawMonster's own rules). Usage: node scripts/qa-monster-cost.mjs
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 320, height: 240}});
p.setDefaultTimeout(900000);
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 600000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
for (let i = 0; i < 120 && !(await E('MS.mon&&MFUR?1:0')); i++) await p.waitForTimeout(500);
for (const q of ['low', 'med', 'high']) {
  const r = await p.evaluate(async q => window.__E(`(async()=>{Q=QUAL['${q}'];const t0=performance.now();await monsterBuild();const t1=performance.now();monsterExtras();const t2=performance.now();
    const T=m=>m?m.n/3:0,hi=Q===QUAL.high,md=Q===QUAL.med;
    const top=hi?12:md?9:6,sh=d=>d>50?0:Math.min(top,Math.max(2,Math.round(top*Math.min(1,6/Math.max(d,1))**.8)));
    const F=MFUR,cnt=(a,m,b,d)=>d>70?0:d>22?m-a:d>10?m-a+Math.floor((b-m)*.5/6)*6:b-a,fur=d=>(cnt(0,F.bM,F.bN,d)+cnt(F.bN,F.hM,F.n,d))/3;
    const at=d=>Math.round((d<14&&MS.monD?T(MS.monD)+T(MS.monHD):T(MS.mon)+T(MS.monH))+(d<14?T(MS.monK)+T(MS.monKH):d<60?T(MS.monKc)+T(MS.monKHc):0)+sh(d)*(T(MS.monS)+T(MS.monSH))+fur(d));
    return JSON.stringify({q:'${q}',buildMs:Math.round(t1-t0),furMs:Math.round(t2-t1),mon:T(MS.mon),monH:T(MS.monH),monD:T(MS.monD),monHD:T(MS.monHD),monK:T(MS.monK),monKH:T(MS.monKH),monKc:T(MS.monKc),monKHc:T(MS.monKHc),monS:T(MS.monS),monSH:T(MS.monSH),cards:MFUR.count,cardTri:MFUR.n/3,tri5m:at(5),tri12m:at(12),tri30m:at(30)})})()`), q);
  console.log(r);
}
await b.close();
