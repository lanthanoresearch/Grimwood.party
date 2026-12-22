// Your own body and the things in your hands, drawn by a real browser with the game's own shaders, meshes and textures,
// in first person (view=fp) or from beside you (view=out). The night itself runs in Node (lib-own-body.mjs), and the page
// holds only the people, the creature and the items: a fraction of the game's memory, so it works on a busy machine
// where the full game's page is killed. It does NOT show the wood, shadows, torch light, fog, glow or final grading.
// Usage: node scripts/view-studio.mjs [role=h|m] [only=stand,run] [held=knife,spear] [view=fp|out] [looks=[[pitch,side],..]]
//        [w=320] [h=180] [out=.shots-gp/studio] [ap=sx:1,b:1] [skins=0,1] [cut=1 the old way: nothing hidden or closed]
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {bootOwn, sheet} from './lib-own-body.mjs';
import {STATES} from './own-body-states.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const R = arg('role', 'h'), W = +arg('w', 320), H = +arg('h', 180), OUT = arg('out', '.shots-gp/studio'), VIEWS = arg('view', 'fp').split(',');
const ONLY = arg('only', 'stand').split(','), HELD = arg('held', '').split(',').filter(Boolean), TAG = arg('tag', '');
const LOOKS = JSON.parse(arg('looks', '[[-0.05,0],[-0.8,0],[-1.42,0],[-0.6,1],[-0.6,-1]]')), SKINS = arg('skins', '0').split(',').map(Number);
mkdirSync(OUT, {recursive: true});

/* the night, in Node: what to draw, picture by picture */
const g = await bootOwn({role: R}), jobs = [];
if (arg('ap', '')) g.E(`Object.assign(G.me.ap,{${arg('ap', '')}});0`);
g.E(`window.__snap=()=>{const e=G.me,r=e.rig,p=[];heldProps(e,p);return JSON.stringify({e:{mon:e.mon,pos:e.pos,ap:e.ap,cut:e.cut,gore:e.gore,eye:e.eye,fpv:e.fpv,skin:e.skin,state:e.state,rig:{B:[...r.B],k:r.k,w:r.w,look:r.look,blink:r.blink}},p:p.map(x=>({m:x.m,p:x.p,q:x.q,s:x.s})),c:__cam,gy:terrainH(e.pos[0],e.pos[2])})};0`);
for (const s of STATES[R].filter(s => ONLY.includes(s.n))) for (const k of HELD.length ? HELD : [s.held || null]) for (const view of VIEWS) for (const skin of R == 'm' ? SKINS : [0]) {
  const at = s.at || [s.f || 16], ims = [];
  for (const [pitch, side] of view == 'out' ? [[0, -1.35], [0, -.5], [0, .6]] : LOOKS) for (const x of at) {
    const sl = /torch|flash/.test(k || '') ? 'lt' : 'tool';
    g.E(`S.fp=${view == 'fp' ? 1 : 0};0`); g.reset(k, sl); g.run(`IN.pitch=${view == 'out' ? 0 : pitch};${s.go || ''}`);
    if (R == 'm') g.E(`G.me.skin=${skin};0`);
    for (let i = 0; i < x; i++) { if (s.each) g.run(s.each); if (s.lock !== 1 && view == 'fp') g.run(`IN.pitch=${pitch};IN.yaw=wrapA(${s.turn ?? 0}+${side}*1.5)`); g.frame(1, W / H) }
    const J = JSON.parse(g.E('__snap()'));
    if (view == 'out') { const mon = R == 'm', y = g.E('G.me.yaw') + side, D = [-Math.sin(y), -.12, -Math.cos(y)], l = Math.hypot(...D), d = D.map(v => v / l), t = [J.e.pos[0], J.e.pos[1] + (mon ? 1.4 : 1), J.e.pos[2]], q = mon ? 5.2 : 2.7;
      const rt = [-d[2], 0, d[0]], rl = Math.hypot(...rt), r = rt.map(v => v / rl), up = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
      J.c = {o: t.map((v, i) => v - d[i] * q), D: d, rt: r, up, hx: .45 * W / H, hy: .45, near: .07, hide: false}; J.e.fpv = false }
    ims.push(J);
  }
  jobs.push({f: `${OUT}/${R}-${s.n}${k ? '-' + k : ''}${skin ? '-skin' + skin : ''}${TAG && '-' + TAG}-${view}.png`, ims, cols: at.length > 1 ? at.length : Math.min(5, ims.length)});
}

/* the page: the game's script without its boot, and only what is drawn here */
const html = readFileSync('index.html', 'utf8').replace('window.__ready=boot();', '').replace(/<head>/i, `<head><base href="file://${resolve('.')}/">`);
const page = resolve(OUT, `studio-${process.pid}.html`); writeFileSync(page, html);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
let bad = 0;
try {
  const p = await b.newPage({viewport: {width: W, height: H}}); p.setDefaultTimeout(0);
  p.on('pageerror', e => { bad++; console.error('pageerror:', e.message) }); p.on('console', m => { if (m.type() == 'error') { bad++; console.error('console:', m.text().slice(0, 400)) } });
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1 });
  await p.goto('file://' + page); const E = s => p.evaluate(s => window.__E(s), s);
  await E(`(async()=>{const n=async()=>{};QUAL.low.tex=${+arg('tex', 128)};Q=QUAL.low;initGL(document.createElement('canvas'));await bakeTextures(Q.tex,n);PR={st:prog(SVS,SFS,'')};MS={};instB=gl.createBuffer();SH.sun=tex2(64,64,gl.DEPTH_COMPONENT24,{cmp:1});SH.tor=tex2(64,64,gl.DEPTH_COMPONENT24,{cmp:1});sbInit();await buildCharacters(n);return 0})()`);
  console.log('built, gl error', await E('gl.getError()'));
  await E(`window.__MF={torch:'torchMesh',flash:'flashMesh',knife:'knifeMesh',hatchet:'hatchetMesh',machete:'macheteMesh',spear:'spearMesh',bat:'batMesh',shovel:'shovelMesh',sledge:'sledgeMesh',pan:'panMesh',rifle:'rifleMesh',axe:'axeMesh',fork:'forkMesh',shotgun:'shotgunMesh',revolver:'revolverMesh',bar:'barMesh',stick:'clubMesh',rock1:null};
   window.__shoot=J=>{const W=${W},H=${H},c=J.c,e=J.e;e.rig.B=new Float32Array(e.rig.B);
    if(!window.__F){const x=tex2(W,H,gl.RGBA16F),o=tex2(W,H,gl.RGBA8),d=gl.createRenderbuffer(),f=gl.createFramebuffer(),of=gl.createFramebuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);gl.bindFramebuffer(gl.FRAMEBUFFER,of);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,o,0);
     window.__F={x,f,of,tm:prog(FSV,PORT_TM),fl:prog(FSV,'uniform mat4 uIV;uniform vec3 uCam;uniform float uG;out vec4 o;uniform vec2 uR;void main(){vec2 q=gl_FragCoord.xy/uR*2.-1.;vec4 p=uIV*vec4(q,1.,1.);vec3 d=normalize(p.xyz/p.w-uCam);if(d.y<0.){vec2 x=uCam.xz+d.xz*(uG-uCam.y)/d.y;float k=mod(floor(x.x*2.)+floor(x.y*2.),2.);o=vec4(mix(vec3(.10,.12,.08),vec3(.15,.17,.12),k),1.);}else o=vec4(.3,.37,.45,1.);}')}}
    const F=window.__F,VP=M4.mul(M4.persp(c.hx,c.hy,c.near,60),M4.look(c.o,add(c.o,c.D),c.up)),z8=new Float32Array(32),zc=new Float32Array(24),sun=norm(add(mul(c.D,-.5),[.35,.8,.1]));
    iN=0;const B=[];for(const q of J.p){if(!MS[q.m]){const fn=__MF[q.m];if(fn)MS[q.m]=eval(fn)().build();else if(q.m=='rock1')MS.rock1=rockMesh(10,2).build()}if(!MS[q.m]){(window.__miss=window.__miss||{})[q.m]=1;continue}const a=iN;push(q.p[0],q.p[1],q.p[2],1,q.q,...(q.s||[1,1,1]),.4);B.push([MS[q.m],a,iN-a])}
    gl.bindBuffer(gl.ARRAY_BUFFER,instB);gl.bufferData(gl.ARRAY_BUFFER,iA.subarray(0,max(1,iN)*IF),gl.DYNAMIC_DRAW);
    const LU={uNR:e.mon?3.1:1.15,uCam:c.o,uSunD:sun,uSunC:[2.2,2.05,1.85],uAmU:[.55,.55,.6],uAmD:[.3,.28,.26],uNL:0,uLP:z8,uLC:zc,uLD:z8,uTL:-1,uTS:0,uSM:VP,uTM:VP,uShT:T(SH.sun,3),uToT:T(SH.tor,4),uTime:1,uSunS:0,...sbUniforms(false),uMk:T(MASKTEX,8),uMW:MASK_W,uA:T(TA,0,gl.TEXTURE_2D_ARRAY),uN:T(TN,1,gl.TEXTURE_2D_ARRAY),uNo:T(TNoise,2),uVP:VP,uFl:1};
    gl.bindFramebuffer(gl.FRAMEBUFFER,F.f);gl.viewport(0,0,W,H);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);fsq(F.fl,{uIV:M4.inv(VP),uCam:c.o,uG:J.gy,uR:[W,H]});
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);
    KITQ.now=1;CAMV.hide=c.hide&&!${+arg('cut', 0)}?e:null;drawChars(PR.ch,VP,null,LU,c.o,[e]);
    gl.useProgram(PR.st.p);setU(PR.st,LU);setU(PR.st,{uMoss:0,uFR:0,uTreeS:0,uBend:0});for(const[m,o,n]of B)drawI(m,o,n);
    gl.bindFramebuffer(gl.FRAMEBUFFER,F.of);gl.disable(gl.DEPTH_TEST);fsq(F.tm,{uC:T(F.x,0),uEx:1.1});
    const px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);let s='';for(let i=0;i<px.length;i+=8190)s+=String.fromCharCode(...px.subarray(i,i+8190));return btoa(s)};0`);
  for (const j of jobs) {
    const out = [];
    for (const J of j.ims) {
      const a = Buffer.from(await E(`__shoot(${JSON.stringify(J)})`), 'base64'), rgb = Buffer.alloc(W * H * 3); let s = 0;
      for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) s += rgb[i * 3 + c] = a[i * 4 + c];
      if (s < W * H * 3) { bad++; console.error('black picture', j.f) }
      out.push({W, H, rgb});
    }
    writeFileSync(j.f, sheet(out, j.cols)); console.log('drew', j.f, 'gl error', await E('gl.getError()'), 'no mesh for', await E('Object.keys(window.__miss||{}).join()') || 'none');
  }
} finally { await b.close().catch(() => {}); writeFileSync(page, '') }
process.exit(bad ? 1 : 0);
