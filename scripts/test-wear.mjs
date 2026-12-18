// Interpenetration test for worn things: for each fitted item (scarf, hood, hockey mask, bandana,
// glasses, thermal poncho) on several bodies, in several animation frames (standing, head turned,
// talking, running, knocked down and lying in a heap), the item and the body are skinned on the
// CPU exactly as the shader does (dual quaternions), and every item vertex is measured against the
// skinned body surface (nearest body vertex, along its normal). An item vertex more than 4 mm inside
// the body counts as a penetration; a case fails when more than 1% of an item's vertices penetrate
// or any goes in deeper than 15 mm. Ragdoll frames (fall~, heap~) are reported but do not fail.
// Usage: node scripts/test-wear.mjs [only=scarf,hood] [v=1 verbose]
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', '').split(',').filter(Boolean), verbose = !!arg('v', ''), onlyB = arg('body', '').split(',').filter(Boolean), onlyF = arg('frames', '').split(',').filter(Boolean);
/* the menu scene's person (G.ents[1]) wears everything; frames are driven by hand (window.__T) */
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 240, height: 180}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 400000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
for (let i = 0; i < 120 && !(await E('G.ents&&G.ents[1]&&G.ents[1].rig?1:0')); i++) { await p.waitForTimeout(500); await E('tick(1/30);0').catch(() => 0) }
await E('MF.t=1e9;MF.off=false;window.__P=G.ents[1];0');
const g = {E};
/* the measuring function, installed once in the page */
await g.E(`window.__wearCheck=(item)=>{
  const e=window.__P,r=e.rig,A=e.ap,B=bodyOf(A,1);const k=dqOf(r.B),Q=_dq;
  const skinPt=(p,w,b,out,n,on)=>{let q0=b[0]*8,qr=[0,0,0,0],qd=[0,0,0,0];
    for(let j=0;j<4;j++){let ww=w[j];if(!ww)continue;const o=b[j]*8;if(Q[o]*Q[q0]+Q[o+1]*Q[q0+1]+Q[o+2]*Q[q0+2]+Q[o+3]*Q[q0+3]<0)ww=-ww;for(let c=0;c<4;c++){qr[c]+=Q[o+c]*ww;qd[c]+=Q[o+4+c]*ww}}
    const l=Math.hypot(...qr);for(let c=0;c<4;c++){qr[c]/=l;qd[c]/=l}
    const rot=v=>{const x=qr[0],y=qr[1],z=qr[2],W=qr[3];const c1=[y*v[2]-z*v[1]+W*v[0],z*v[0]-x*v[2]+W*v[1],x*v[1]-y*v[0]+W*v[2]];return[v[0]+2*(y*c1[2]-z*c1[1]),v[1]+2*(z*c1[0]-x*c1[2]),v[2]+2*(x*c1[1]-y*c1[0])]};
    const R=rot(p),t=[2*(qr[3]*qd[0]-qd[3]*qr[0]+qr[1]*qd[2]-qr[2]*qd[1]),2*(qr[3]*qd[1]-qd[3]*qr[1]+qr[2]*qd[0]-qr[0]*qd[2]),2*(qr[3]*qd[2]-qd[3]*qr[2]+qr[0]*qd[1]-qr[1]*qd[0])];
    for(let c=0;c<3;c++)out[c]=k*(R[c]+t[c]);if(n){const N=rot(n);for(let c=0;c<3;c++)on[c]=N[c]}};
  /* the skinned body (skin and clothes; not eyes, teeth, lashes) in a grid */
  const nv=BODY.nv,st=BODY.st,SP=new Float32Array(nv*3),SN=new Float32Array(nv*3),grid=new Map(),C=.02,key=(x,y,z)=>((x+4096)*8192+(y+4096))*8192+(z+4096);
  const o3=[0,0,0],n3=[0,0,0];
  for(let i=0;i<nv;i++){if(st[i*BODY_ST+8]!=0)continue;const w=[st[i*BODY_ST]/255,st[i*BODY_ST+1]/255,st[i*BODY_ST+2]/255,st[i*BODY_ST+3]/255],b=[st[i*BODY_ST+4],st[i*BODY_ST+5],st[i*BODY_ST+6],st[i*BODY_ST+7]];
    skinPt([B.P[i*3],B.P[i*3+1],B.P[i*3+2]],w,b,o3,[B.N[i*3],B.N[i*3+1],B.N[i*3+2]],n3);SP.set(o3,i*3);SN.set(n3,i*3);
    const kk=key(Math.floor(o3[0]/C),Math.floor(o3[1]/C),Math.floor(o3[2]/C));let a=grid.get(kk);if(!a)grid.set(kk,a=[]);a.push(i)}
  const W=wearOf(B,A,item,1);if(!W||!W.cpu)return{err:'no item'};
  const P=W.cpu.P,S=W.cpu.S,n=P.length/3;let bad=0,worst=0,wi=-1;
  for(let v=0;v<n;v++){const s=S[v];skinPt([P[v*3],P[v*3+1],P[v*3+2]],[s[0]/255,s[1]/255,s[2]/255,s[3]/255],[s[4],s[5],s[6],s[7]],o3);
    const cx=Math.floor(o3[0]/C),cy=Math.floor(o3[1]/C),cz=Math.floor(o3[2]/C);let bd=1e9,bi=-1;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const L=grid.get(key(cx+a,cy+b,cz+c));if(!L)continue;for(const i of L){const d=(SP[i*3]-o3[0])**2+(SP[i*3+1]-o3[1])**2+(SP[i*3+2]-o3[2])**2;if(d<bd){bd=d;bi=i}}}
    if(bi<0)continue;const dd=(o3[0]-SP[bi*3])*SN[bi*3]+(o3[1]-SP[bi*3+1])*SN[bi*3+1]+(o3[2]-SP[bi*3+2])*SN[bi*3+2];
    /* only where the body vertex is really the nearest surface (within 3 cm): a true penetration */
    if(Math.sqrt(bd)<.03&&dd<-.004){bad++;if(-dd>worst){worst=-dd;wi=v;window.__wb=[bi,[...o3],[SP[bi*3],SP[bi*3+1],SP[bi*3+2]],[SN[bi*3],SN[bi*3+1],SN[bi*3+2]],[B.P[bi*3],B.P[bi*3+1],B.P[bi*3+2]],BODY.armW[bi],BODY.headW[bi]].map(x=>x.map?x.map(y=>+y.toFixed(3)):+x.toFixed(3))}}}
  return{n,bad,frac:bad/n,worst,wb:window.__wb,wi,at:wi>=0?[P[wi*3],P[wi*3+1],P[wi*3+2]].map(x=>+x.toFixed(3)):null};
};0`);
const BASE = 'st:1,hair:2,beard:0,f:0,sf:0,hat:0,ov:0,top:1,jk:0';
const bodies = [['m', ''], ['f', 'sx:1,hair:3'], ['big', 'bw:1,mu:.6,hs:4,jw:1'], ['thin', 'bw:-1,ht:1,hs:2,es:.6'], ['f-small', 'sx:1,ht:-1,hs:6,bw:-.5']];
const items = [['scarf', 'sf:1'], ['hood', 'hat:3'], ['hood+scarf', 'hat:3,sf:1', 'hood'], ['hockey', 'f:2'], ['hockey+hat', 'f:2,hat:1', 'hockey'], ['bandana', 'f:1'], ['glasses', 'f:5'], ['shades', 'f:6'], ['poncho', 'ov:2']];
/* frames: [name, script run before measuring] (L(n): n frames of the game's logic) */
const L = n => `for(let i=0;i<${n};i++){T0+=1/30;logic(1/30)}`;
const frames = [
  /* (each item starts from the same place and a settled pose: nothing carried over from the last one) */
  ['stand', `const e=__P;if(!window.__p0)window.__p0=[...e.pos];e.pos=[...window.__p0];e.vel=[0,0,0];e.run=0;e.state='ok';if(e.rig){e.rig.rag=null;e.rig.first=1}${L(60)}`],
  ['look', `__P.rig.look=[.9,.5,1,0];${L(3)}`],
  ['run', `const e=__P;e.rig.look=[0,0,1,0];window.__r0=[...e.pos];for(let i=0;i<10;i++){e.vel=[0,0,5];e.pos[2]+=5/30;e.yaw=0;e.run=1;T0+=1/30;logic(1/30)}`],
  ['run2', `const e=__P;for(let i=0;i<7;i++){e.vel=[0,0,5];e.pos[2]+=5/30;e.yaw=0;e.run=1;T0+=1/30;logic(1/30)}`],
  ['fall~', `const e=__P;e.pos=window.__r0;e.vel=[0,0,0];e.run=0;e.state='down';${L(12)}`],
  ['heap~', `${L(40)}`],
  ['up', `const e=__P;e.state='ok';${L(45)}`],
];
let fails = 0, total = 0;
for (const [bn, bap] of bodies) for (const [iname, iap, item0] of items) {
  const item = item0 || iname.split('+')[0];
  if (only.length && !only.includes(item) && !only.includes(iname) || onlyB.length && !onlyB.includes(bn)) continue;
  await g.E(`(()=>{const e=__P;e.ap=cleanAp({${BASE},${bap ? bap + ',' : ''}${iap}});e.state='ok';Object.assign(e,{limb:[1,1,1,1],wound:[0,0,0,0],brk:[0,0,0,0],cut:[0,0,0,0],anim:null,tripT:0,crouch:false,life:100,en:100,st:0,dz:0});e.rig=new Rig(false);bodyOf(e.ap,1);return 0})()`);
  const row = [];
  for (const [fn, fs] of frames) {
    if (onlyF.length && !onlyF.includes(fn.replace('~', '')) && fn != 'stand' && fn != 'run') continue;
    await g.E(fs + ';0');
    const r = await g.E(`JSON.stringify(window.__wearCheck('${item}'))`);
    const o = JSON.parse(r); total++;
    /* knocked down and in a heap (~): reported, not failed. A ragdoll's limbs fold through a worn
       thing that has no cloth simulation of its own (an arm across the chest, thighs into the fringe) */
    const soft = fn.endsWith('~'), fail = o.err || o.frac > .01 || o.worst > .015;
    if (fail && !soft) fails++;
    row.push(`${fn}:${o.err || (o.frac * 100).toFixed(2) + '%/' + (o.worst * 1000).toFixed(0) + 'mm'}${fail ? (soft ? '?' : '!') : ''}`);
    if (process.env.DBG) console.log('   dbg', await g.E(process.env.DBG));
    if (fail && verbose) console.log('   worst at', fn, o.wi + '/' + o.n, JSON.stringify(o.at), 'body', JSON.stringify(o.wb));
  }
  console.log(`${bn.padEnd(8)} ${iname.padEnd(11)} ${row.join('  ')}`);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exitCode = 1 }
console.log(fails ? `${fails}/${total} cases penetrate` : `wear ok (${total} cases)`);
if (fails) process.exitCode = 1;
