// What the Pale One's sight costs with twelve people walking and running about it (87c-echo): a whole frame, its median and worst, and the part the page's own
// script takes. Software GL here, so only a comparison between two builds means anything.
// Usage: node scripts/build.mjs && node scripts/qa-echo-frames.mjs [q=low] [w=640 h=360]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await boot({out: '.shots-pale', role: 'm', w: +arg('w', 640), h: +arg('h', 360), day: false, quality: arg('q', 'low'), seed: 11, pre: `SET.mon=1;SET.max=13;SET.mk='p';SET.wake=0`});
await g.p.waitForFunction(() => window.__E('MS.pale==2'), null, {timeout: 200000, polling: 500});
console.log(await g.E(`(()=>{const m=G.me,O=[...m.pos],H=hunters();for(const o of G.ents)o.ai=null;m.yaw=m.look=0;IN.yaw=0;m.pow=1;
 H.forEach((h,i)=>{h.pos=[O[0]+sin(i)*(6+i*2),0,O[2]+10+cos(i)*(6+i*2)];h.pos[1]=terrainH(h.pos[0],h.pos[2]);setState(h,'ok')});
 const px=new Uint8Array(4),t=[],js=[],f0=echoU;let u=0;echoU=(a,b)=>{const q=performance.now(),r=f0(a,b);u+=performance.now()-q;return r};
 for(let i=0;i<75;i++){T0+=1/30;G.rin={};H.forEach((h,j)=>{h.own='x'+h.id;h.en=100;G.rin[h.id]={...IDLE,yaw:j+i*.03,mx:sin(j+i*.03),mz:cos(j+i*.03),fw:1,run:j%3?0:1}});logic(1/30);u=0;const a=performance.now();draw(1/30);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>30){t.push(performance.now()-a);js.push(u)}}
 t.sort((a,b)=>a-b);js.sort((a,b)=>a-b);const M=a=>+a[a.length>>1].toFixed(2);return JSON.stringify({people:H.length,frame:M(t),worst:+t[t.length-1].toFixed(1),script:M(js),scriptWorst:+js[js.length-1].toFixed(2),waves:ECHO.r.length})})()`));
await g.close();
