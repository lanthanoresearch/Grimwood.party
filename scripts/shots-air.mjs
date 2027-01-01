// What it costs to look at the whole land from the air, and how many trees that is. Usage: node scripts/shots-air.mjs [q=low] [out=dir]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await boot({out: arg('out', '.shots-air'), role: 'h', w: 800, h: 450, day: false, quality: arg('q', 'low'), seed: +arg('seed', 5), pre: "SET.max=4;SET.mon=1;SET.wake=0;SET.opt={...SET.opt,dark:0};"}), E = g.E || (s => g.p.evaluate(s));
await E(`for(const e of G.ents)e.ai=null;$('tip').hidden=true;$('hud').hidden=true;WX.force=1;camFor=()=>{CAMV.hide=null;return[[-120,terrainH(-120,150)+(window.__h||2),150],norm([.5,-.45,.6])]};0`);
await g.tick(20); const a = JSON.parse(await E(`(()=>{const t=performance.now();tick(.016);gl.finish();return JSON.stringify({tri:ST.tri|0,dc:ST.dc})})()`));
await E(`window.__h=300;0`); const t = await E(`(()=>{const t=performance.now();for(let i=0,z=0;i<1;i++)farLand([-120,300,150]);return performance.now()-t})()`); await g.tick(6); await g.shot('1-' + arg('q', 'low'));
console.log('on the ground', a, 'looking all trees up, ms in all', Math.round(t), 'from the air', await E(`JSON.stringify({tri:ST.tri|0,dc:ST.dc,trees:FLND.n,left:FLND.q&&FLND.q.length})`), 'errors', g.errs.length, g.errs.slice(0, 2)); await g.close();
