/* A dot of the picture that comes out as 'not a number' must stay a dot nobody sees (owner messages 199 and 200: people who
   were hurt went black, for everyone who looked at them, till the end of the night). One bad dot in the picture goes through
   the glow into a blob over half the person. Two things are asked here:
   1. every shader the game makes is given the guards (01-gl-textures SAFE), and nowhere is a square made with pow(): the
      standard leaves a power of a negative number open, and many cards give 'not a number';
   2. with a real one forced into the open mouth of someone hurt, and with whole people made of them, no such dot is left
      in the picture or in its glow, and a person is still drawn.
   Usage: node scripts/test-bad-dots.mjs */
import fs from 'fs'; import {createRequire} from 'module';
const require = createRequire(import.meta.url), pw = require('playwright');
let bad = 0; const ok = (c, t, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (x !== '' ? ' (' + x + ')' : '')) };
{ const F = fs.readdirSync('src/js').filter(f => f.endsWith('.js')), hit = [];
  for (const f of F) { const s = fs.readFileSync('src/js/' + f, 'utf8');
    for (const m of s.matchAll(/(?<![\w.])pow\(/g)) { let i = m.index + 4, d = 1, c = -1;
      while (d && i < s.length) { const q = s[i]; if ('(['.includes(q)) d++; else if (')]'.includes(q)) d--; else if (q == ',' && d == 1) c = i; i++ }
      if (c > 0 && s.slice(c + 1, i - 1).trim() == '2.' && !/^\s*(max|clamp|abs|length|1\.-max)\(/.test(s.slice(m.index + 4, c))) hit.push(f + ' ' + s.slice(m.index, i)) } }
  ok(!hit.length, 'no square is made with pow() in a shader', hit.slice(0, 3).join('; ')) }
const INJ = () => { window.__bare = 0; const P = WebGL2RenderingContext.prototype, ss = P.shaderSource;
  P.shaderSource = function (s, src) { if (!/badF\(float/.test(src)) window.__bare++;
    if (/uBlood/.test(src) && src.includes('p.x/.0014')) { window.__inj = (window.__inj || 0) + 1;
      src = src.replace(/exp\(-(pow\(p\.x\/\.0014,2\.\)|P2\(p\.x\/\.0014\))\)/, '(p.x<0.?uintBitsToFloat(0x7fc00000u):.5)') }
    return ss.call(this, s, src) } };
const L = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async o => { const b = await L(o), n = b.newPage.bind(b); b.newPage = async a => { const p = await n(a); await p.addInitScript(INJ); return p }; return b };
const {boot} = await import('./lib-gp.mjs');
const g = await boot({role: 'h', w: 420, h: 300, day: 0, quality: 'high', seed: 7, pre: 'SET.max=3'});
ok(await g.E('window.__bare') === 0, 'every shader has the guards'); ok(await g.E('window.__inj|0') > 0, 'the bad dot is in the body shader');
await g.E(`{const o=G.me,h=window.h=hunters().find(x=>x!==o);if(o.lt)o.lt.lit=1;for(const e of G.ents){e.ai=null;if(e!==h&&e!==o){e.pos=[200,0,200];e.pos[1]=terrainH(200,200)}}h.pos=add(o.pos,mul(dirOf(o.yaw),2.2));h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=o.yaw+PI}0`); await g.tick(6);
await g.E(`h.life=60;fall(h,'hit');0`); await g.tick(7, .05);
const look = async () => { await g.E(`{const W=h.rig.w,y=h.yaw+.35,D=norm([-sin(y),-.12,-cos(y)]);CAMV.force=[madd(mix3(W.pel,W.hea,.85),D,-1.5),D,.5]}0`); await g.tick(1);
  return g.E(`(()=>{const rd=(f,w,h)=>{const F=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,F);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,f,0);const a=new Float32Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,a);gl.deleteFramebuffer(F);let n=0,m=0;for(let i=0;i<a.length;i+=4){const v=a[i]+a[i+1]+a[i+2];if(!isFinite(v))n++;else m=Math.max(m,v)}return[n,m]};
   const R=RTs,b=R.bl[0];return JSON.stringify({raw:rd(R.c,R.w,R.h),pic:rd(R.c2,R.w,R.h),glow:rd(b.x,b.w,b.h)})})()`) };
const r = JSON.parse(await look()); console.log('  ', JSON.stringify(r));
ok(r.raw[0] === 0, 'no bad dot leaves the body shader', r.raw[0]); ok(r.pic[0] === 0, 'none is in the picture the glow is made of', r.pic[0]); ok(r.glow[0] === 0, 'none is in the glow', r.glow[0]); ok(r.pic[1] < 40, 'and nothing burns white', r.pic[1].toFixed(1));
await g.close(); console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
