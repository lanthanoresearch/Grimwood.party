// The real models of the held things (02d-gear): they load, each is as long and lies where the plain one did (hands and muzzles
// depend on it), the pictures are in the last texture layers; and without the files the plain ones are held and nothing breaks.
// Usage: node scripts/test-gear-models.mjs
import {boot} from './lib-gp.mjs';
let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
const g = await boot({out: '.shots-gp/gear-models', role: 'h', w: 320, h: 200, quality: 'low'}), errs = []; g.p.on('pageerror', e => errs.push(e.message));
for (let i = 0; i < 40 && !(await g.E('MS.shotgun.gear||(MS.shotgun.n>6000)')); i++) await new Promise(r => setTimeout(r, 250));
const r = JSON.parse(await g.E(`(()=>{const plain={shotgun:shotgunMesh,revolver:revolverMesh,axe:axeMesh,bar:barMesh,fork:forkMesh,flash:flashMesh,torch:torchMesh},o={};for(const k in plain){const a=plain[k](),box=v=>{const l=[9,9,9],h=[-9,-9,-9];for(let i=0;i<v.length;i+=12)for(let q=0;q<3;q++){l[q]=min(l[q],v[i+q]);h[q]=max(h[q],v[i+q])}return[l,h]};o[k]=[box(a.v),MS[k].box||null,MS[k].n]}return JSON.stringify(o)})()`));
for (const [k, [a, b, n]] of Object.entries(r)) { const ax = k == 'torch' ? 1 : 2, d = b ? Math.max(Math.abs(a[0][ax] - b[0][ax]), Math.abs(a[1][ax] - b[1][ax])) : 9; ok(b && d < .06, `${k}: the real one, ${n / 3 | 0} triangles, its ends within ${(d * 100).toFixed(1)} cm of the plain one`) }
const px = JSON.parse(await g.E(`(()=>{const f=gl.createFramebuffer(),o=[];gl.bindFramebuffer(gl.FRAMEBUFFER,f);const S=Q.tex;for(let p=0;p<GEARL;p++)for(const t of[TA,TN]){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,0,L.N+p);const b=new Uint8Array(S*S*4);gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,b);const s=[0,0,0,0];for(let i=0;i<b.length;i++)s[i&3]+=b[i];o.push(s.map(v=>v/(S*S)|0))}gl.bindFramebuffer(gl.FRAMEBUFFER,null);return JSON.stringify(o)})()`));
ok(px.every((q, i) => i % 2 ? q[0] > 115 && q[0] < 140 && q[1] > 115 && q[1] < 140 : q[0] > 30), 'the pictures are painted: ' + JSON.stringify(px));
/* the files never come */
await g.E(`MS.axe=axeMesh().build();GEARB=null;window.__lb=loadBin;loadBin=()=>Promise.reject(Error('gone'));gearLoad(Q.tex).then(()=>window.__done=1);0`); await new Promise(r => setTimeout(r, 300));
await g.E(`G.me.tool={id:9,k:'axe'};refreshHold(G.me);0`); await g.tick(3, 1 / 30); ok(await g.E('window.__done==1&&!MS.axe.box'), 'without the files the plain tools are held');
ok(!errs.length, 'no errors ' + errs.join(' | ')); await g.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
