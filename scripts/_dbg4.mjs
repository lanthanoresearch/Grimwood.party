import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 160, height: 100}});
p.on('pageerror', e => { console.error('pageerror: ' + e.message + '\n' + e.stack); process.exit(1) });
p.on('crash',()=>{console.log('CRASH');process.exit(1)});
p.on('console', m => { if(m.text().startsWith('#')) console.log(m.text().slice(0,300))});
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 300000});
await p.evaluate(() => window.__ready);
const cdp=await p.context().newCDPSession(p);await cdp.send('Debugger.enable');cdp.on('Debugger.paused',e=>{if(!e.callFrames[0].functionName){console.log('idle pause');cdp.send('Debugger.resume');return}console.log('PAUSED\n'+e.callFrames.slice(0,14).map(f=>f.functionName+':'+(f.location.lineNumber+1)).join('\n'));process.exit(0)});
const E = async s => {const to=setTimeout(()=>cdp.send('Debugger.pause'),30000);const r=await p.evaluate(s => window.__E(s), s);clearTimeout(to);return r};
for (let k = 0; k < +(process.argv[2]||8); k++) {
  await E(`SET.role='h';hostGame(1);console.log('#host '+JSON.stringify(LB.setup?LB.setup.seed:0))`);
  await E(`window.__ow=window.__ow||loadWorld;loadWorld=(c,o)=>{console.log('#world '+c);window.__ow(c,o)};$('bGo').click()`);
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) console.log(i, await E(`(()=>{const t=performance.now();G.ct=CUTL;tick(.05);return G.phase+' '+(performance.now()-t|0)+' heap '+(performance.memory.usedJSHeapSize/1e6|0)})()`));
  for (let i = 0; i < 5; i++) await E(`T0+=.05;logic(.05)`);
  console.log('match', k, 'ok', await E(`(performance.memory.usedJSHeapSize/1e6|0)+' cam '+G.me.pos.map(v=>v|0)`));
  await E(`G.phase='end';try{leaveGame&&leaveGame()}catch(e){}`);
}
await b.close();
