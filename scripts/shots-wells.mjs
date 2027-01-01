// Pictures of wells, pits and people holding on to an edge. Usage: node scripts/shots-wells.mjs [out=dir] [seed=5] [q=low] [part=well,hang,own]   (after node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, parts = arg('part', 'well,hang,own').split(',');
const g = await boot({out: arg('out', '.shots-wells'), role: 'h', w: 800, h: 450, day: true, quality: arg('q', 'low'), seed: +arg('seed', 5), pre: "SET.max=4;SET.mon=1;SET.wake=0;" + arg('pre', '')}), E = g.E || (s => g.p.evaluate(s));
await E(`for(const e of G.ents)e.ai=null;coach.on=0;$('hud').hidden=true;$('tip').hidden=true;window.__cf=camFor;window.__view=(a,b)=>{if(!a){camFor=__cf;return}window.__c=[a,norm(sub(b,a))];camFor=()=>{CAMV.hide=null;return window.__c}};window.__W=PROPS.filter(p=>p.k=='well');
 window.__p=__W.filter(p=>!propsAt(p.x+3,p.z).some(q=>q!==p)&&waterAt(p.x+3,p.z)==null).sort((a,b)=>abs(terrainH(a.x-4,a.z)-a.y)-abs(terrainH(b.x-4,b.z)-b.y))[${+arg('n', 0)}];for(const e of G.ents)if(e!==G.me)e.pos=[300,0,300];G.me.pos=[__p.x-6,terrainH(__p.x-6,__p.z),__p.z];0`);
const view = (a, b) => E(`{const p=__p,y=terrainH(p.x,p.z);__view([p.x+${a[0]},y+${a[1]},p.z+${a[2]}],[p.x+${b[0]},y+${b[1]},p.z+${b[2]}])}0`), snap = async n => { await g.tick(6); await g.shot(n) };
if (parts.includes('well')) { await view([-2.6, 1.9, 1.4], [0, .5, 0]); await snap('1-well'); await view([-1.0, 1.9, .5], [0, -2, 0]); await snap('2-into-the-well') }
await E(`smashDo(__p,1,0,3,1);0`); await g.tick(150);
if (parts.includes('well')) { await view([-4.2, 2.4, 2.4], [0, 0, 0]); await snap('3-pit'); await view([-1.9, 1.75, .9], [0, -2.5, 0]); await snap('4-into-the-pit') }
const hang = up => E(`{const h=G.me,p=__p;if(!h.clg){h.pos=[p.x-.95,terrainH(p.x-1.5,p.z)-.5,p.z];h.vel=[0,-1,0];h.ground=false;h.clN=0;const q=clingEdge(h);if(!q)throw 'no edge';clingOn(h,q,{})}h.clg.t=3;h.clg.up=${up};clingPut(h);h.en=100}0`);
const cling = async (u, n) => { await hang(u); await E(`window.__U=${u};if(!window.__ls){window.__ls=logic;logic=dt=>{const h=G.me;if(h.clg){h.clg.up=window.__U;h.clg.t=3;h.en=100;h.clg.dn=0}__ls(dt);if(h.clg){h.clg.up=window.__U}}}0`); await g.tick(20); await snap(n) };
if (parts.includes('hang')) { await view([1.1, 1.7, 1.3], [-.9, -.6, 0]); for (const [u, n] of [[0, '5-hang'], [.25, '6-up'], [.5, '7-up'], [.75, '8-up']]) await cling(u, n) }
if (parts.includes('own')) { await E(`__view();S.fp=1;IN.pitch=.3;IN.yaw=-Math.PI/2;0`); await cling(0, '10-own-eyes'); await cling(.4, '11-own-eyes-up'); await E(`S.fp=false;IN.pitch=-.2;0`); await cling(0, '12-third-person') }
console.log('errors', g.errs.length, g.errs.slice(0, 3)); await g.close?.(); process.exit(0);
