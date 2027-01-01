// The moon goes over in a timed night, its shadows with it, and the sun comes up (owner message 462). Usage: node scripts/test-moon.mjs
import {boot} from './lib-gp.mjs';
const g = await boot({out: '.shots-moon', role: 'h', w: 320, h: 180, day: false, quality: 'low', seed: 5, pre: "SET.max=4;SET.mon=1;SET.wake=0;"}), E = g.E || (s => g.p.evaluate(s)), J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
let fails = 0; const ok = (c, n, v) => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(v))) };
await E(`for(const e of G.ents)e.ai=null;WX.force={f:.1,r:0,w:.15,wet:0,shut:0,s:0};G.len=900;G.inf=false;G.hold_=1;0`);
const p = await J(`[0,.25,.5,.75,1].map(moonAt)`);
ok(p.every(d => Math.abs(Math.hypot(...d) - 1) < 1e-6 && d[1] > .5), 'the moon stays over the trees all night', p);
ok(p[0][0] > .7 && p[4][0] < -.7 && p[2][1] > p[0][1] + .2 && p[2][1] > p[4][1] + .2, 'up in the east, highest in the middle of the night, down in the west', p);
ok(await J(`(()=>{const t=G.t,i=G.inf;G.inf=true;G.t=1e6;const d=moonNow(),a=moonOff(d,moonAt(.9));G.inf=i;G.t=t;return a<1e-6})()`), 'a night without an end never gets to morning');
/* the shadows follow: play on at speed, look what is baked */
const r = await J(`(()=>{const cam=[0,terrainH(0,0)+2,0],o={n:0,big:0,mis:0,lag:0,left:0};G.phase='play';G.t=300;moonTick(cam);bakeTick(cam,1);let d=[...env.moonD];for(let i=0;i<1500;i++){G.t=300+i/30;moonTick(cam);bakeTick(cam);const s=moonOff(d,env.moonD);if(s>0){o.n++;o.big=max(o.big,s);d=[...env.moonD];if(hypot(SB.k[0]-d[0]/d[1],SB.k[1]-d[2]/d[1])>1e-6)o.mis++;o.left=max(o.left,bakeTick(cam))}o.lag=max(o.lag,moonOff(env.moonD,env.moonV))}o.id=env.lightD===env.moonD;gl.getError();return o})()`);
ok(r.n >= 4 && r.big < .02 && r.mis == 0 && r.left == 0, 'its shadows follow in steps too small to see, each set whole when it is used', r);
ok(r.lag < .03, 'the light comes from where you see it', r.lag);
ok(await J(`(()=>{G.t=880;const c=[0,terrainH(0,0)+2,0];moonTick(c);const a=moonOff(env.moonD,moonAt(880/900));G.phase='menu';moonTick(c);const b=moonOff(env.moonD,MOON0);G.phase='play';return a<1e-6&&b<1e-6})()`), 'who comes in late, or goes back to the menu, sees it in the right place at once');
ok(await J(`(()=>{const c=[0,terrainH(0,0)+2,0];G.t=300;moonTick(c);bakeTick(c,1);for(let i=0;i<40;i++){G.t=306+i/30;moonTick(c)}const on=!!(SB.b&&SB.b.d);SB.b.dirty.clear();SB.dirty.clear();bakeDirty(3,3);return on&&SB.b.dirty.size>0&&SB.dirty.size>0})()`), 'a tree that falls meanwhile loses its shadow in both');
/* dawn: nothing jumps from one step to the next */
const d = await J(`(()=>{const o=[];WX.settle=0;for(let t=840;t<900;t+=.05){G.t=t;const dn=smooth(.955,1,t/900);setEnv(1-dn*.8,lerp(-.12,HZ+.03,dn),dn>0);wxApply([0,60,0],.05);o.push([t,env.ex,env.fd*1e3,env.fogC[0]*env.ex*50,env.amU[0]*env.ex*50,WX.gf*100,env.sunD[1]])}let j=0,at=0;for(let i=1;i<o.length;i++)for(let k=1;k<6;k++){const q=abs(o[i][k]-o[i-1][k]);if(q>j){j=q;at=[k,...o[i-1],...o[i]]}}return {j,at,sun:o[o.length-1][6],dark:env.dk}})()`);
ok(d.j < .12, 'dawn comes without a jump: light, mist and eyes', d); ok(d.sun > 0 && d.dark < .25, 'at the end the sun is up', d);
ok(g.errs.length == 0, 'no errors', g.errs.slice(0, 3)); console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); await g.close(); process.exit(fails ? 1 : 0);
