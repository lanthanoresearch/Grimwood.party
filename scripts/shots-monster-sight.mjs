// The creature's sight (docs/work/darkness.md, owner messages 67 and 69): red night vision with heat on top.
// Shoots, from the creature's eyes, with its sight off (plain night sight) and on:
//   - near: a campfire with people round it (one holding a burning torch, one wearing night-vision goggles, one dead),
//     a blood pool and a warm spot; under a clear moon and overcast
//   - far: the same people and fire from about 40 m
//   - dark forest, nobody near: overcast, to show the sight sees the dark clearly
//   - goggles: a person with night-vision goggles in the dark looking across; the infrared beam only shows in the sight
//   - glare: a torch held up 4 m away, then looking away (prints the glare as it recovers)
// Then, as a hunter, the creature's eyes (sight on) at 2, 10, 30 and 60 m: small, shrinking to pin dots.
// Prints luminance and the mean colour per shot.  Usage: node scripts/shots-monster-sight.mjs [out=dir] [w=..] [h=..]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
/* boots a solo night like scripts/shots-dark.mjs (the same world every run), skips the sunset, and lets the
   script drive frames by hand */
async function boot({out, role, w, h}) {
  out = resolve(out); mkdirSync(out, {recursive: true});
  const errs = [];
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', '--in-process-gpu']});
  const p = await b.newPage({viewport: {width: w, height: h}});
  p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
  p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
  await p.addInitScript(seed => { window.__T = 1; let s = seed | 0; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256 | 0; return a } }, +(process.env.SEED || 7));
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`Q=QUAL['${process.env.Q || 'med'}'];WX.settle=1;0`);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1)`); await p.waitForTimeout(300);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 60; i++) { await p.waitForTimeout(400); if (await p.isVisible('#hwS')) await E(`$('hwS').click()`); if (['cut', 'play'].includes(await E('G.phase'))) break }
  await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');$('hud').hidden=true;0`);
  await E(`G.ct=CUTL;0`); for (let i = 0; i < 6 && await E('G.phase') != 'play'; i++) await E(`tick(.05);0`);
  return {p, E, errs,
    tick: (n = 1, dt = 1 / 30) => E(`for(let i=0;i<${n};i++)tick(${dt});0`),
    shot: async name => { await p.screenshot({path: `${out}/${name}.png`, timeout: 400000}); },
    close: async () => { await b.close(); if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exitCode = 1 } }};
}
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = arg('out', '.shots-gp/sight'), W = +arg('w', 800), H = +arg('h', 450);
const only = arg('only', '');

const LUM = `(()=>{const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
 let s=0,r=0,g=0,b=0;const L=new Float32Array(w*h);for(let i=0;i<w*h;i++){const l=.2126*a[i*4]+.7152*a[i*4+1]+.0722*a[i*4+2];L[i]=l;s+=l;r+=a[i*4];g+=a[i*4+1];b+=a[i*4+2]}
 const S=[...L].sort((x,y)=>x-y),q=f=>+S[Math.min(S.length-1,Math.floor(f*S.length))].toFixed(1),n=w*h;
 return{mean:+(s/n).toFixed(1),p10:q(.1),p50:q(.5),p90:q(.9),p99:q(.99),rgb:[r/n,g/n,b/n].map(v=>+v.toFixed(1))}})()`;

async function shot(g, name) {
  if (only && !name.includes(only)) return;
  await g.tick(1, .001);
  await g.shot(name);
  console.log('  ', name, JSON.stringify(await g.E(LUM)), 'ir', await g.E('MSI.ir||0'), 'glare', await g.E('+(MSI.glare||0).toFixed(2)'), 'gain', await g.E('+(MSI.gain||0).toFixed(0)'));
}

/* ---------------- the creature's own view ---------------- */
if (!only || !only.includes('eyes')) {
  const g = await boot({out, role: 'm', w: W, h: H});
  await g.E(`window.__NOPOST=1;0`);
  console.log(await g.E(`(()=>{const m=G.me;const f=REGL.filter(r=>r.t=='camp').sort((a,b)=>hypot(a.x-m.pos[0],a.z-m.pos[2])-hypot(b.x-m.pos[0],b.z-m.pos[2]))[0];f.lit=1;const F=fireP(f);window.__F=F;
   const a=f.yaw||0,dir=[sin(a+1.2),0,cos(a+1.2)];window.__dir=dir;const M=madd(F,dir,13);M[1]=terrainH(M[0],M[2]);m.pos=M;m.yaw=atan2(-dir[0],-dir[2]);m.look=m.yaw;m.pitch=-.05;IN.yaw=m.yaw;IN.pitch=-.05;
   const H=hunters();const at=(s,d)=>{const p=madd(madd(F,dir,d),[dir[2],0,-dir[0]],s);p[1]=terrainH(p[0],p[2]);return p};
   const spots=[[2.4,5],[-2.2,6.5],[1.2,9],[-4.6,3]];H.forEach((h,i)=>{h.ai=null;const s=spots[i]||[8+i*2,2];h.pos=at(s[0],s[1]);h.vel=[0,0,0];h.yaw=atan2(dir[0],dir[2])+(i-1.5)*.6;h.look=h.yaw});
   if(H[0]){H[0].lt={id:G.nid++,k:'torch',fuel:TORCH_T,lit:1};H[0].tool=null;refreshHold(H[0])}
   if(H[1]){H[1].lt=null;H[1].tool=null;H[1].nvg={id:G.nid++,k:'nvg'};refreshHold(H[1]);H[1].yaw=H[1].look=atan2(dir[0],dir[2])}
   if(H[3]){setState(H[3],'dead');H[3].deadAt=G.t-20;H[3].life=0}
   G.blood.push({p:at(-1.2,7.5),r:.7,k:1});HEATS.spots.push({p:at(3.5,3.5),t:T0});
   return 'fire at '+F.map(v=>v.toFixed(1))+', '+H.length+' people'})()`));
  await g.tick(2, 1 / 30);
  const eye = `(()=>{const m=G.me;const o=add(m.pos,[0,3.2,0]);return [o,norm(sub(add(__F,[0,.4,0]),o)),.62]})()`;
  for (const w of [1, 0]) for (const on of [0, 1]) {
    await g.E(`WX.force=${w};G.me.pow=${on};G.me.eye=${on};CAMV.force=${eye};0`); await g.tick(3, 1 / 30); await g.E(`G.me.eye=${on};0`);
    await shot(g, `near-${w ? 'clear' : 'over'}-${on ? 'sight' : 'plain'}`);
  }
  /* far: about 40 m, the side with the clearest lines to the fire */
  await g.E(`WX.force=0;G.me.pow=1;G.me.eye=1;(()=>{let best=null,bs=-1;for(let k=0;k<24;k++){const a=k/24*TAU,o=add(__F,[sin(a)*40,0,cos(a)*40]);o[1]=terrainH(o[0],o[2])+3.1;
    const see=q=>!rayTree(o,q);let n=see(add(__F,[0,.5,0]))?2:0;for(const h of hunters())if(dist(h.pos,__F)<14&&see(add(h.pos,[0,1.1,0])))n++;if(n>bs){bs=n;best=o}}
    CAMV.force=[best,norm(sub(add(__F,[0,.6,0]),best)),.5];return 0})()`);
  for (const on of [0, 1]) { await g.E(`G.me.pow=${on};G.me.eye=${on};0`); await g.tick(3, 1 / 30); await g.E(`G.me.eye=${on};0`); await shot(g, `far-over-${on ? 'sight' : 'plain'}`) }
  /* the dark forest, nobody near, overcast: plain night sight vs the creature's sight */
  await g.E(`(()=>{const m=G.me;const o=add(madd(__F,__dir,-70),[0,0,0]);o[1]=terrainH(o[0],o[2])+3.1;const t=madd(o,__dir,-40);t[1]=terrainH(t[0],t[2])+1.5;CAMV.force=[o,norm(sub(t,o)),.62];return 0})()`);
  for (const on of [0, 1]) { await g.E(`WX.force=0;G.me.pow=${on};G.me.eye=${on};0`); await g.tick(3, 1 / 30); await g.E(`G.me.eye=${on};0`); await shot(g, `forest-over-${on ? 'sight' : 'plain'}`) }
  /* goggles in the dark: the person with goggles 14 m off, looking across the view; the fire put out so only the beam lights */
  await g.E(`(()=>{const H=hunters(),h=H[1];if(!h)return 0;const o=add(madd(__F,__dir,-60),[0,0,0]);const side=[__dir[2],0,-__dir[0]];h.pos=madd(o,__dir,-14);h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=atan2(side[0],side[2])+.35;h.pitch=-.1;
    for(const x of H)if(x!==h){x.pos=madd(o,__dir,300);x.pos[1]=terrainH(x.pos[0],x.pos[2])}const c=add(o,[0,3.1,0]);c[1]=terrainH(o[0],o[2])+3.1;CAMV.force=[c,norm(sub(add(h.pos,[0,1,0]),c)),.62];window.__nv=h;return 0})()`);
  for (const on of [0, 1]) { await g.E(`WX.force=0;G.me.pow=${on};G.me.eye=${on};0`); await g.tick(3, 1 / 30); await g.E(`G.me.eye=${on};0`); await shot(g, `goggles-over-${on ? 'sight' : 'plain'}`) }
  /* never through solid things: a person standing close behind the thickest trunk near the camp, 18 m off, overcast:
     only what shows round the trunk glows, nothing through it (then the same person stepped out beside it) */
  if (!only || only.includes('trunk')) {
    await g.E(`(()=>{let best=null;treesNear(__F[0],__F[2],t=>{if(t.r>.33&&(!best||t.r>best.r))best=t});for(let k=1;!best&&k<6;k++)treesNear(__F[0]+k*9,__F[2],t=>{if(t.r>.3&&(!best||t.r>best.r))best=t});
      if(!best)return 'no trunk';const h=hunters()[0];h.lt=null;h.tool=null;h.nvg=null;refreshHold(h);for(const x of hunters())if(x!==h){x.pos=madd(__F,__dir,300);x.pos[1]=terrainH(x.pos[0],x.pos[2])}
      const tp=[best.x,terrainH(best.x,best.z),best.z],dir=norm([__dir[0],0,__dir[2]]),c=madd(tp,dir,-18);c[1]=terrainH(c[0],c[2])+3.1;
      h.pos=madd(tp,dir,best.r+.3);h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.yaw=h.look=atan2(-dir[0],-dir[2]);window.__tr={tp,dir,r:best.r};
      CAMV.force=[c,norm(sub(add(tp,[0,1.1,0]),c)),.5];return 'trunk r '+best.r.toFixed(2)})()`).then(r => console.log('   ', r));
    for (const on of [0, 1]) { await g.E(`WX.force=0;G.me.pow=${on};G.me.eye=${on};0`); await g.tick(3, 1 / 30); await g.E(`G.me.eye=${on};0`); await shot(g, `trunk-behind-${on ? 'sight' : 'plain'}`) }
    await g.E(`(()=>{const h=hunters()[0],T=__tr,sd=[T.dir[2],0,-T.dir[0]];h.pos=madd(madd(T.tp,T.dir,T.r+.3),sd,1.1);h.pos[1]=terrainH(h.pos[0],h.pos[2]);return 0})()`);
    await g.tick(3, 1 / 30); await g.E(`G.me.eye=1;0`); await shot(g, 'trunk-beside-sight');
  }
  /* glare: someone holds up a burning torch 4 m in front of it, then it looks away */
  await g.E(`(()=>{const h=hunters()[0];const c=CAMV.force[0],D=CAMV.force[1];h.pos=madd(c,D,4.2);h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=atan2(-D[0],-D[2]);h.lt={id:G.nid++,k:'torch',fuel:TORCH_T,lit:1};h.tool=null;refreshHold(h);G.me.pow=1;G.me.eye=1;return 0})()`);
  await g.tick(8, 1 / 30); await shot(g, 'glare-torch');
  await g.E(`(()=>{const c=CAMV.force[0],D=CAMV.force[1];CAMV.force=[c,norm([-D[2],D[1],D[0]]),.62];return 0})()`);
  for (let i = 0; i < 4; i++) { await g.tick(9, 1 / 30); console.log('   looked away', ((i + 1) * .3).toFixed(1), 's: glare', await g.E('+MSI.glare.toFixed(2)')) }
  await shot(g, 'glare-away');
  await g.close();
}

/* ---------------- the creature's eyes, seen by a person ---------------- */
if (!only || only.includes('eyes')) {
  const g = await boot({out, role: 'h', w: W, h: H});
  await g.E(`window.__NOPOST=1;WX.force=0;0`);
  /* stand at the edge of the nearest open field, looking across it: nothing but grass between you and the creature */
  await g.E(`(()=>{const r=REGL.filter(r=>r.t=='field'||r.t=='meadow').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];const dir=norm([1,0,.3]);window.__ed=dir;const o=[r.x-dir[0]*42,0,r.z-dir[2]*42];G.me.pos=[o[0],terrainH(o[0],o[2]),o[2]];G.me.vel=[0,0,0];return 0})()`);
  for (const d of [2, 10, 30, 60]) {
    await g.E(`(()=>{const me=G.me,m=monsters()[0];m.ai=null;me.ai=null;const o=[me.pos[0],0,me.pos[2]];const dir=__ed;m.pos=madd(o,dir,${d});m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=atan2(-dir[0],-dir[2]);m.pow=1;m.eye=1;m.vel=[0,0,0];
      if(me.lt)me.lt.lit=0;for(const h of hunters())if(h!==me){h.ai=null;h.pos=madd(o,dir,-300);h.pos[1]=terrainH(h.pos[0],h.pos[2])}const c=add(o,[0,0,0]);c[1]=terrainH(o[0],o[2])+1.65;const t=add(m.pos,[0,${d < 5 ? 2.6 : 2.4},0]);CAMV.force=[c,norm(sub(t,c)),${d < 5 ? .5 : .6}];return 0})()`);
    await g.tick(3, 1 / 30); await g.E(`monsters()[0].eye=1;0`);
    await shot(g, `eyes-${d}m`);
    /* where the eyes are on screen, and how red the brightest pixel round there is */
    const P = await g.E(`(()=>{const m=monsters()[0],W=m.rig.w,q=add(W.hea,m3v(W.Rh,mul([.057,.064,.135],MK))),c=CAMV.pos,D=CAMV.D,v=sub(q,c),z=dot(v,D);return[(.5+dot(v,CAMV.rt)/z/CAMV.hx*.5),(.5-dot(v,CAMV.up)/z/CAMV.hy*.5)]})()`);
    /* the brightest, reddest pixel round the eyes: how big and how bright they are at this distance */
    const px = await g.E(`(()=>{const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
      const X=Math.round(${P[0]}*w),Y=Math.round((1-${P[1]})*h);let best=[0,0,0],n=0;for(let y=Y-14;y<=Y+14;y++)for(let x=X-14;x<=X+14;x++){if(x<0||y<0||x>=w||y>=h)continue;const i=(y*w+x)*4,r=a[i],g=a[i+1];if(r-g>best[0]-best[1])best=[r,g,a[i+2]];if(r>60&&r>g*2)n++}return{red:best,px:n}})()`);
    console.log('     eyes on screen at', P.map(v => v.toFixed(3)).join(','), 'reddest pixel', px.red.join(','), 'red pixels', px.px);
    /* up close with its sight off: only the dim natural eyeshine, nothing glowing */
    if (d == 2) { await g.E(`(()=>{const m=monsters()[0];m.pow=0;m.eye=0;return 0})()`); await g.tick(2, 1 / 30); await g.E(`monsters()[0].eye=0;0`); await shot(g, 'eyes-2m-off') }

  }
  /* a person wearing goggles: the green view, another wearer's infrared beam, and the creature at 25 m with its sight on */
  await g.E(`(()=>{const me=G.me,o=[me.pos[0],0,me.pos[2]],dir=__ed,side=[dir[2],0,-dir[0]];me.nvg={id:G.nid++,k:'nvg'};if(me.lt)me.lt.lit=0;
    const h=hunters().find(x=>x!==me);h.ai=null;h.pos=madd(madd(o,dir,9),side,-3);h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.nvg={id:G.nid++,k:'nvg'};h.lt=null;h.tool=null;refreshHold(h);h.yaw=h.look=atan2(side[0],side[2])+.5;
    const m=monsters()[0];m.pos=madd(o,dir,25);m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.pow=1;m.eye=1;
    const c=[o[0],terrainH(o[0],o[2])+1.65,o[2]];CAMV.force=[c,norm(add(dir,[0,.02,0])),.6];return 0})()`);
  await g.tick(3, 1 / 30); await g.E(`monsters()[0].eye=1;0`);
  await shot(g, 'people-goggles');
  await g.close();
}
console.log('sight shots done');
