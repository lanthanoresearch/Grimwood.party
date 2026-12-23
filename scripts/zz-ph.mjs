// Draws the pictures of Quick build (src/js/93c-quick-art.js): the game's own people in the portrait studio (95a), each in
// the clothes and in the middle of the thing the answer is about. They are kept as small pictures inside the page, so they
// are there the moment the pop-up opens. Run it again when the bodies or the clothes change:
//   node scripts/build.mjs && node scripts/bake-quick-art.mjs [previewDir] [only=fast,tough] && node scripts/build.mjs
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync, readFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-quick-art'); mkdirSync(out, {recursive: true});
const FILE = '/tmp/claude-0/s/423425446472/scratchpad/char-simple/r1/phart.js';
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await b.newPage({viewport: {width: 300, height: 200}}); p.setDefaultTimeout(0);
p.on('pageerror', e => { console.error('page error', e.message); process.exit(1) });
/* the same dice every time, so that the same people come out */
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; localStorage.setItem('gw_q', '"med"'); let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647 });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);

/* The poses.
   ap: the look; run: metres a second, at: how far into the stride; cr: crouched; yaw: turned; look, pitch: where the head goes;
   arms: [left, right], each {t: the hand from the chest [out to its side, up, forward], p: which way the elbow points (the same
   three), g: the hand's own direction}; fist: how closed the hands are, point: this hand's first finger is straight;
   blink: how closed the eyes are; props: things they carry, at the middle of the hands
   tilt: the whole picture leans this many degrees; crop: [lowest, highest] part of the person that shows, in their own heights (none: all of them); px: how tall the picture is */
const both = a => [a, a];
const POSES = {
  woman: {ap: {sx: 1, b: -.35, hair: 3, hc: 2, top: 1, c1: 0, pc: 1, sk: 2}, yaw: .42, look: -.3, crop: [.44, 1.04], px: 400},
  man: {ap: {sx: 0, hair: 2, hc: 1, beard: 2, top: 0, c1: 6, pc: 5, sk: 2}, yaw: -.38, look: .3, crop: [.44, 1.04], px: 400},
  stand: {ap: {top: 1, c1: 4, pc: 1, hair: 5, hc: 3, sk: 1}, yaw: .25, look: -.1},
  fast: {ap: {b: -.45, sx: 1, hair: 4, hc: 2, top: 2, c1: 6, pc: 7, sh: 1, sk: 3}, run: 5.6, at: 21, yaw: .85, tilt: 9, arms: [{t: [.06, .12, .34], p: [.5, -1, -.3]}, {t: [.24, -.12, -.2], p: [.4, .3, -1]}], fist: .8},
  strong: {ap: {b: .8, hair: 1, hc: 0, beard: 1, top: 1, c1: 0, pc: 6, sk: 4}, yaw: .2, pitch: .1, arms: both({t: [.24, .62, .12], p: [1, -.1, -.1]}), fist: .2, props: [{m: 'rock1', s: [.30, .22, .26], up: .2}]},
  quiet: {ap: {b: -.3, hat: 1, tc: 3, top: 2, c1: 3, pc: 2, sk: 1, hc: 1}, cr: 1, yaw: .35, look: -.25, arms: [null, {t: [.05, .24, .26], p: [.1, -1, .5]}], fist: .95, point: 1},
  tough: {ap: {b: .75, hair: 0, beard: 3, hc: 0, top: 0, c1: 5, pc: 7, sh: 2, sk: 2}, yaw: 0, arms: both({t: [.2, -.1, .08], p: [1, .1, -.6]}), fist: .9},
  calm: {ap: {hair: 5, hc: 3, top: 1, c1: 2, pc: 1, sk: 1}, yaw: .15, pitch: .12, blink: .8, arms: both({t: [.09, .34, -.1], p: [.8, .8, .25]}), fist: .4, crop: [.56, 1.06], px: 330},
  mind: {ap: {hair: 5, hc: 3, top: 1, c1: 2, pc: 1, sk: 1}, yaw: .15, crop: [.56, 1.06], px: 330},
  alert: {ap: {hair: 5, hc: 3, top: 1, c1: 2, pc: 1, sk: 1}, yaw: .15, look: .7, arms: [null, {t: [.13, .41, .07], p: [.8, -1, -.1]}], fist: .15, crop: [.56, 1.06], px: 330},
  dark: {ap: {ol: 3, hat: 3, tc: 11, f: 4, bc: 11, pc: 2, c1: 11, top: 3, sh: 1, sk: 2}, cr: 1, run: .8, at: 10, yaw: .6, look: 0},
  warm: {ap: {ol: 5, oc: 2, hat: 5, tc: 6, sc: 1, bc: 0, hair: 2, beard: 2, hc: 2, pc: 1, sk: 1}, yaw: .25, arms: both({t: [.06, .02, .3], p: [1, -.5, 0]}), fist: .6},
  guard: {ap: {ol: 3, hat: 6, f: 2, bc: 8, top: 0, c1: 5, pc: 5, sh: 2, b: .25}, yaw: .2, arms: both({t: [.2, -.1, .08], p: [1, .1, -.6]}), fist: .9},
  thin: {ap: {b: -1, top: 1, c1: 4, pc: 1, hair: 2, hc: 1, sk: 1}, t: .8, yaw: .25, px: 300}, thick: {ap: {b: 1, top: 1, c1: 4, pc: 1, hair: 2, hc: 1, sk: 1}, t: -.6, yaw: -.25, px: 300},
  b0: {b: 0, ap: {top: 1, c1: 2, pc: 1, hair: 2, hc: 2}, yaw: .3, px: 260},
  b1: {b: 1, ap: {sx: 1, top: 3, c1: 1, pc: 5, hair: 4, hc: 1, hat: 2, tc: 4, sk: 3}, yaw: .45, run: 1.4, px: 260},
  b2: {b: 2, ap: {hair: 0, beard: 2, hc: 0, top: 0, c1: 5, pc: 7, sk: 2}, yaw: 0, arms: both({t: [.2, -.1, .08], p: [1, .1, -.6]}), fist: .9, px: 260},
  b3: {b: 3, ap: {sx: 1, top: 2, c1: 0, pc: 7, sh: 1, hair: 4, hc: 3, sk: 4}, run: 6.2, yaw: .8, px: 260},
  b4: {b: 4, ap: {hat: 3, tc: 11, c1: 11, hc: 0, ol: 3, pc: 3, f: 4, bc: 11}, cr: 1, run: .8, yaw: .6, px: 260},
  b5: {b: 5, ap: {hat: 4, tc: 6, ol: 3, pc: 1, beard: 2, hc: 1, sk: 1}, yaw: -.55, tool: 'shotgun', aim: 1, px: 260},
};
for (const k of Object.keys(POSES)) if (k!='fast') delete POSES[k]; const F0 = POSES.fast; delete POSES.fast; for (let a=0;a<40;a+=3) POSES['f' + a] = {...F0, at: a};
await E(`window.__P=null;
const _arm=crossArm,_ch=drawChars,_fi=Rig.prototype.fingers,_fa=Rig.prototype.face;
/* the hands where the pose wants them: from the chest, out to the hand's own side, up and forward */
crossArm=(rg,e,i,sg,sh,t,pole,grip,role,CR,fw,lf,c,dt)=>{const A=__P&&__P.arms&&__P.arms[i],d=v=>add(add(mul(lf,sg*v[0]),[0,v[1],0]),mul(fw,v[2]));if(!A)return _arm(rg,e,i,sg,sh,t,pole,grip,role,CR,fw,lf,c,dt);return[add(rg.w.che,d(A.t)),d(A.p),A.g?norm(d(A.g)):grip]};
Rig.prototype.face=function(e,dt){_fa.call(this,e,dt);if(__P){this.blink=__P.blink||0;this.look=[0,0,1,0]}};
Rig.prototype.fingers=function(e,dt){const P=__P;if(!P||P.fist==null)return _fi.call(this,e,dt);
  const put=v=>{this.fc=[v,v];this.fo=null;for(const s of[0,1])this.fcSet(s,v,9);_fi.call(this,e,dt)};
  let keep=null;if(P.point!=null){put(.04);const o=(18+15*P.point+3)*16;keep=[o,this.B.slice(o,o+48)]}put(P.fist);if(keep)this.B.set(keep[1],keep[0])};
/* people, and what they hold, in the same light */
drawChars=(P,VP,f,LU,cam,ents)=>{_ch(P,VP,f,LU,cam,ents);if(!LU||!__P)return;const e=ents[0],W=e.rig.w,L=[];if(e.tool||e.lt)heldProps(e,L);
  for(const q of __P.props||[])L.push({m:q.m,p:add(mix3(W.haL,W.haR,.5),[0,q.up||0,0]),q:[0,.38,0,.92],s:q.s});
  if(!L.length)return;gl.useProgram(PR.st.p);setU(PR.st,LU);setU(PR.st,{uMoss:.25,uCh:[0,0,0,0],uMs:0,uFR:0,uTreeS:0,uBend:0});iN=0;for(const q of L)push(...q.p,1,q.q,...(q.s||[1,1,1]),.4);
  gl.bindBuffer(gl.ARRAY_BUFFER,instB);gl.bufferData(gl.ARRAY_BUFFER,iA.subarray(0,iN*IF),gl.DYNAMIC_DRAW);L.forEach((q,i)=>drawI(q.m=='rock1'?MS.rock[1][0]:MS[q.m],i,1))};
portPerson=(ap,yaw)=>{const P=__P,e=mkHunter0({id:9990,ap:cleanAp(ap),name:''});e.lt=null;e.nvg=e.helm=null;e.tool=P.tool?{id:9002,k:P.tool,ammo:0}:null;
  e.yaw=yaw;e.look=yaw+(P.look||0);e.pitch=P.pitch??-.02;e.crouch=!!P.cr;e.aim=P.aim?1:0;refreshHold(e);e.seed=1;e.rig.ph=0;
  const v=P.run||0,n=80+(P.at||0);e.vel=[sin(yaw)*v,0,cos(yaw)*v];for(let i=n;i>=0;i--){e.pos=[-e.vel[0]*i/60,0,-e.vel[2]*i/60];e.rig.update(e,1/60,()=>0)}window.__ent=e;return e};0`);

const take = async P => JSON.parse(await E(`(()=>{const P=window.__P=${JSON.stringify(P)};let ap=cleanAp({...AP0,...(P.ap||{})});if(P.t!=null)ap=cleanAp({...ap,h:hOfTall(1+TALL_SPAN*P.t,ap)});if(P.b!=null)ap=apOfBuild(BUILDS[P.b],ap);
  const c0=P.crop?P.crop[0]:0,c1=P.crop?P.crop[1]:1.3,mid=(c0+c1)/2,h=(c1-c0)/2;PORT_FRAME.qb={y:P.crop?mid:.6,h:(P.crop?h:.72)/1.2,d:4.2,tilt:.02};
  const W=1000,H=1000;let cv=portDraw(ap,{frame:'qb',w:W,h:H,dpr:1,yaw:P.yaw||0,ex:P.ex||1.65});
  /* leaning into the run: the picture itself, about the feet */
  if(P.tilt){const q=document.createElement('canvas');q.width=W;q.height=H;const g=q.getContext('2d');g.translate(W/2,H*.9);g.rotate(P.tilt*PI/180);g.drawImage(cv,-W/2,-H*.9);cv=q}
  const D=cv.getContext('2d').getImageData(0,0,W,H).data;
  let x0=W,x1=0,y0=H,y1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(D[(y*W+x)*4+3]>90){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
  /* a stride: how far apart the feet are */
  const S=__ent.rig.w,gap=abs((S.anL[0]-S.anR[0])*cos(P.yaw)-(S.anL[2]-S.anR[2])*sin(P.yaw));
  if(P.crop)y1=H-1;const w=x1-x0+1,hh=y1-y0+1,k=min(1,${P.px || 420}/(P.crop?hh:H*.72)),o=document.createElement('canvas');o.width=round(w*k);o.height=round(hh*k);
  const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cv,x0,y0,w,hh,0,0,o.width,o.height);
  /* metres of picture, so that a row of them is to one scale */
  const m=2*h*0+(P.crop?(c1-c0):1.44)*tallOf(ap)*HUMAN_H*hh/H;return JSON.stringify({gap,w:o.width,h:o.height,m,url:o.toDataURL('image/webp',.72),png:o.toDataURL()})})()`));
const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
const ART = existsSync(FILE) && only.length ? Function(readFileSync(FILE, 'utf8') + ';return QB_ART')() : {}, PNG = {};
for (const [n, P] of Object.entries(POSES)) {
  if (only.length && !only.includes(n)) continue;
  /* someone who moves is taken at the widest moment of their stride */
  let r = null; for (const at of P.run && P.at == null ? [0, 5, 10, 15, 20, 25, 30] : [P.at || 0]) { const q = await take({...P, at}); if (!r || q.gap > r.gap) r = q }
  ART[n] = [r.w, r.h, +r.m.toFixed(3), r.url]; PNG[n] = r.png; console.log(n, r.w, r.h, r.m.toFixed(2) + ' m', (r.url.length / 1024).toFixed(1) + ' kB');
}
const keys = Object.keys(POSES).filter(k => ART[k]);
writeFileSync(FILE, `/* ===== The pictures of Quick build: made by scripts/bake-quick-art.mjs, do not edit =====
   The game's own people, drawn in the portrait studio. Each: [width, height, how many metres of person that height is, the
   picture]. Shown by qbArt (93d-quick-build). */
const QB_ART = {\n${keys.map(n => `  ${n}: ${JSON.stringify(ART[n])},`).join('\n')}\n};\n`);
console.log('all', (keys.reduce((s, k) => s + ART[k][3].length, 0) / 1024).toFixed(0) + ' kB');
await p.close(); const v = await b.newPage({viewport: {width: 1500, height: 1000}});
await v.setContent('<body style="margin:6px;background:#11130f;color:#ccc;font:12px sans-serif;display:flex;flex-wrap:wrap;gap:6px;align-items:end">' + keys.map(k => `<div>${k}<br><img src="${ART[k][3]}" style="height:${Math.min(300, ART[k][1])}px;background:#1d1a15"></div>`).join(''));
await v.waitForTimeout(300); await v.screenshot({path: out + '/sheet.png'}); await b.close();
