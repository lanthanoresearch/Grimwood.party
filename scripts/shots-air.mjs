// The night from the air as the flying monster sees it (34f; owner message 496): pictures at some heights and how bright it is below, which may never grow on the way up.
// Usage: node scripts/shots-air.mjs [moon=1|0: clear or overcast] [dark=0..3] [q=low] [role=m|h] [out=dir] [seed=5] [pics=0]   (after node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, moon = +arg('moon', 1), tag = `${arg('role', 'm')}-moon${moon}-dark${arg('dark', 0)}`;
const g = await boot({out: arg('out', '.shots-air'), role: arg('role', 'm'), w: 640, h: 360, day: false, quality: arg('q', 'low'), seed: +arg('seed', 5), pre: `SET.mk='f';SET.max=4;SET.mon=1;SET.wake=0;SET.opt={...SET.opt,dark:${+arg("dark", 0)},wx:${+arg("wx", 1)}};`}), E = g.E || (s => g.p.evaluate(s));
const X = arg('x', -120), Z = arg('z', 150), hs = arg('hs', '3,15,30,45,60,80,110,160,300,560').split(',').map(Number);
await E(`for(const e of G.ents)e.ai=null;coach.on=0;$('tip').hidden=true;$('hud').hidden=true;WX.force=${moon};WX.settle=1;window.__up=(h,p,yaw=.8)=>{const y=terrainH(${X},${Z})+h;G.me.pos=[${X},terrainH(${X},${Z}),${Z}];camFor=()=>{CAMV.hide=null;return[[${X},y,${Z}],norm([sin(yaw)*cos(p),sin(p),cos(yaw)*cos(p)])]}};
 window.__lum=()=>{const w=canvas.width,h=canvas.height,b=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);let s=0;for(let i=0;i<b.length;i+=4)s+=b[i]*.3+b[i+1]*.5+b[i+2]*.2;return s/(w*h)};0`);
let last = 1e9, fails = 0; await E(`__up(3,-1.5);0`); await g.tick(20);
for (const h of hs) {
  await E(`__up(${h},-1.5);0`); await g.tick(3); const d = await E('__lum()'), i = JSON.parse(await E('JSON.stringify({k:+FLND.k.toFixed(2),R:Math.round(FLND.R),trees:FLND.n,eyes:WX.eyes,vis:Math.round(WX.vis)})'));
  const ok = d < last * 1.25 + .6 || h <= 15; if (!ok) fails++; last = Math.min(last, d); if (h <= 15) last = 1e9; console.log(ok ? 'ok    ' : 'FAIL  ', tag, h + ' m up, straight down:', d.toFixed(2), JSON.stringify(i));
  if (+arg('pics', 1) && [3, 30, 60, 110, 160, 300].includes(h)) { await E(`__up(${h},-.32);0`); await g.tick(2); await g.shot(`${tag}-${String(h).padStart(3, '0')}`) }
}
console.log('errors', g.errs.length, g.errs.slice(0, 2)); await g.close(); process.exit(fails || g.errs.length ? 1 : 0);
