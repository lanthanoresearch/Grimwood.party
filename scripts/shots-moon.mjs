// The night going by: the moon over the sky, the shadows with it, the sun coming up. Usage: node scripts/shots-moon.mjs [out=dir] [q=0,.25,.5,.75,.9,.95,.97,1] [look=up|down|east] [quality=low]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, look = arg('look', 'up');
const g = await boot({out: arg('out', '.shots-moon'), role: 'h', w: 800, h: 450, day: false, quality: arg('quality', 'low'), seed: +arg('seed', 5), pre: "SET.max=4;SET.mon=1;SET.wake=0;SET.opt={...SET.opt,dark:0};"}), E = g.E || (s => g.p.evaluate(s));
await E(`for(const e of G.ents)e.ai=null;$('tip').hidden=true;$('hud').hidden=true;window.__T=1;WX.settle=1;WX.force={f:.1,r:0,w:.15,wet:0,shut:0,s:0};G.len=900;G.inf=false;{let b=null,bv=-1;for(let x=-300;x<300;x+=12)for(let z=-300;z<300;z+=12){let n=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<16)n++});const v=-n+(terrainH(x,z)>terrainH(x+30,z)?1:0);if(v>bv||!b){bv=v;b=[x,z]}}window.__p=b}0`);
const V = {up: `[cos(__a)*.8,.42,sin(__a)*.8]`, down: `[.7,-.5,-.5]`, east: `[1,.16,.25]`}[look];
await E(`camFor=()=>{CAMV.hide=null;const d=moonNow();window.__a=atan2(d[2],d[0]);const[x,z]=__p;return[[x,terrainH(x,z)+2.2,z],norm(${V})]};0`);
let i = 0; for (const q of arg('q', '0,.25,.5,.75,.9,.95,.97,.999').split(',')) { await E(`G.t=900*${q};0`); await g.tick(7); await g.shot(`${++i}-${look}-${q}`); }
console.log('errors', g.errs.length, g.errs.slice(0, 3), await E(`JSON.stringify({d:env.moonD,v:env.moonV,left:SB.b&&SB.b.d})`)); await g.close();
