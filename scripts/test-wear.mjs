// Interpenetration test for worn things: for each fitted item (scarf, hood, hockey mask, bandana,
// glasses, thermal poncho, balaclava, sack, gas mask, goggles, every hat, and the default look with its
// beanie, bandana and scarf together) on several bodies, in several frames (standing, head turned,
// talking, screaming, blinking, running, knocked down, lying limp in a heap, getting up, holding on to a
// trunk), the item and the body are skinned on the CPU exactly as the shader does (dual quaternions,
// the blink offsets, and the limp body's worn things following the torso), and every item vertex is
// measured against the skinned body: the four nearest body vertices within 8 cm, inside only when it is
// behind all four of them (so a vertex deep inside counts, not only those near the skin). An item vertex
// more than 4 mm inside counts as a penetration; a case fails when more than 1% of an item's vertices
// penetrate or any goes in deeper than 15 mm. Every frame counts, the ragdoll ones included.
// Usage: node scripts/test-wear.mjs [only=scarf,hood] [body=m,f] [frames=run,heap] [v=1 verbose]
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
  /* the limp body's worn things follow the torso (as the shader's uRag) */
  const rag=!!r.rag,rm=(b,kit)=>!(rag&&kit)?b:(b>=5&&b<=10||b>=18)?2:(b>=11&&b<=16)?0:b;
  const skinPt=(p,w,b0,out,n,on,kit,sk)=>{const b=b0.map(x=>rm(x,kit));let q0=b[0]*8,qr=[0,0,0,0],qd=[0,0,0,0];
    /* a shirt's skirt follows the hips (as the shader, cG2.w) */
    const add=(o,ww)=>{if(Q[o]*Q[q0]+Q[o+1]*Q[q0+1]+Q[o+2]*Q[q0+2]+Q[o+3]*Q[q0+3]<0)ww=-ww;for(let c=0;c<4;c++){qr[c]+=Q[o+c]*ww;qd[c]+=Q[o+4+c]*ww}};
    for(let j=0;j<4;j++){let ww=w[j];if(!ww)continue;if(sk&&(b[j]==11||b[j]==14)){add(0,ww*sk);ww*=1-sk}const o=b[j]*8;if(Q[o]*Q[q0]+Q[o+1]*Q[q0+1]+Q[o+2]*Q[q0+2]+Q[o+3]*Q[q0+3]<0)ww=-ww;for(let c=0;c<4;c++){qr[c]+=Q[o+c]*ww;qd[c]+=Q[o+4+c]*ww}}
    const l=Math.hypot(...qr);for(let c=0;c<4;c++){qr[c]/=l;qd[c]/=l}
    const rot=v=>{const x=qr[0],y=qr[1],z=qr[2],W=qr[3];const c1=[y*v[2]-z*v[1]+W*v[0],z*v[0]-x*v[2]+W*v[1],x*v[1]-y*v[0]+W*v[2]];return[v[0]+2*(y*c1[2]-z*c1[1]),v[1]+2*(z*c1[0]-x*c1[2]),v[2]+2*(x*c1[1]-y*c1[0])]};
    const R=rot(p),t=[2*(qr[3]*qd[0]-qd[3]*qr[0]+qr[1]*qd[2]-qr[2]*qd[1]),2*(qr[3]*qd[1]-qd[3]*qr[1]+qr[2]*qd[0]-qr[0]*qd[2]),2*(qr[3]*qd[2]-qd[3]*qr[2]+qr[0]*qd[1]-qr[1]*qd[0])];
    for(let c=0;c<3;c++)out[c]=k*(R[c]+t[c]);if(n){const N=rot(n);for(let c=0;c<3;c++)on[c]=N[c]}};
  /* the skinned body (skin and clothes; not eyes, teeth, lashes) in a grid */
  const nv=BODY.nv,st=BODY.st,SP=new Float32Array(nv*3),SN=new Float32Array(nv*3),grid=new Map(),C=.04,key=(x,y,z)=>((x+4096)*8192+(y+4096))*8192+(z+4096);
  const o3=[0,0,0],n3=[0,0,0];
  for(let i=0;i<nv;i++){if(st[i*BODY_ST+8]!=0)continue;const w=[st[i*BODY_ST]/255,st[i*BODY_ST+1]/255,st[i*BODY_ST+2]/255,st[i*BODY_ST+3]/255],b=[st[i*BODY_ST+4],st[i*BODY_ST+5],st[i*BODY_ST+6],st[i*BODY_ST+7]];
    const bk=(r.blink||0)*BODY.H.blinkUnit,K=[(st[i*BODY_ST+28]<<24>>24)*bk,(st[i*BODY_ST+29]<<24>>24)*bk,(st[i*BODY_ST+30]<<24>>24)*bk];
    skinPt([B.P[i*3]+K[0],B.P[i*3+1]+K[1],B.P[i*3+2]+K[2]],w,b,o3,[B.N[i*3],B.N[i*3+1],B.N[i*3+2]],n3,0,B.skirt?B.skirt[i]/127:0);SP.set(o3,i*3);SN.set(n3,i*3);
    const kk=key(Math.floor(o3[0]/C),Math.floor(o3[1]/C),Math.floor(o3[2]/C));let a=grid.get(kk);if(!a)grid.set(kk,a=[]);a.push(i)}
  const W=wearOf(B,A,item,1);if(!W||!W.cpu)return{err:'no item'};
  const P=W.cpu.P,S=W.cpu.S,n=P.length/3;let bad=0,worst=0,wi=-1;
  const U=W.cpu.U||[],caps0=ponchoCaps(e,A),caps=caps0&&[Float32Array.from(caps0[0]),Float32Array.from(caps0[1])];for(let v=0;v<n;v++){const s=S[v],u=U[v];
    /* a limp body's poncho settles onto the trunk (as the shader) */
    const pv=[P[v*3],P[v*3+1],P[v*3+2]],cl=r._cloth&&u&&Math.abs(u[2])>2.5&&r._cloth.mix>.5;
    /* a fallen body's poncho is simulated cloth (16y-cloth.js): placed from the grid as the shader does */
    if(cl)clothVert(r._cloth,u,k,o3);else skinPt(pv,[s[0]/255,s[1]/255,s[2]/255,s[3]/255],[s[4],s[5],s[6],s[7]],o3,null,null,1);
    /* the poncho pushed out by the arms (as the shader) */
    if(caps&&!cl&&u&&Math.abs(u[2])>2.5)for(let q=0;q<6;q++){const A_=caps[0].subarray(q*4,q*4+4),B_=caps[1].subarray(q*4,q*4+3),ab=[B_[0]-A_[0],B_[1]-A_[1],B_[2]-A_[2]];
      const t=Math.max(0,Math.min(1,((o3[0]-A_[0])*ab[0]+(o3[1]-A_[1])*ab[1]+(o3[2]-A_[2])*ab[2])/Math.max(1e-6,ab[0]**2+ab[1]**2+ab[2]**2)));
      const d=[o3[0]-A_[0]-ab[0]*t,o3[1]-A_[1]-ab[1]*t,o3[2]-A_[2]-ab[2]*t],l=Math.hypot(...d),R=A_[3]+(u[2]>0?.013:.008)*k,sk=.03*k,h=Math.max(sk-Math.abs(l-R),0)/sk,nl=Math.max(l,R)+h*h*sk*.25;
      if(nl>l+1e-5&&l>1e-5)for(let c=0;c<3;c++)o3[c]+=d[c]/l*(nl-l)}
    /* the four nearest body vertices within 8 cm */
    const cx=Math.floor(o3[0]/C),cy=Math.floor(o3[1]/C),cz=Math.floor(o3[2]/C),best=[];
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){const L=grid.get(key(cx+a,cy+b,cz+c));if(!L)continue;for(const i of L){const d=(SP[i*3]-o3[0])**2+(SP[i*3+1]-o3[1])**2+(SP[i*3+2]-o3[2])**2;if(d>.0064)continue;if(best.length<4||d<best[3][0]){best.push([d,i]);best.sort((x,y)=>x[0]-y[0]);if(best.length>4)best.pop()}}}
    if(best.length<4)continue;let dd=0,all=true;
    for(const[,bi]of best){const q=(o3[0]-SP[bi*3])*SN[bi*3]+(o3[1]-SP[bi*3+1])*SN[bi*3+1]+(o3[2]-SP[bi*3+2])*SN[bi*3+2];if(q>=0)all=false;dd+=q/4}
    const bi=best[0][1];
    if(all&&dd<-.004){bad++;if(-dd>worst){worst=-dd;wi=v;window.__wb=[bi,[...o3],[SP[bi*3],SP[bi*3+1],SP[bi*3+2]],[SN[bi*3],SN[bi*3+1],SN[bi*3+2]],[B.P[bi*3],B.P[bi*3+1],B.P[bi*3+2]],BODY.armW[bi],BODY.headW[bi]].map(x=>x.map?x.map(y=>+y.toFixed(3)):+x.toFixed(3))}}}
  return{n,bad,frac:bad/n,worst,wb:window.__wb,wi,at:wi>=0?[P[wi*3],P[wi*3+1],P[wi*3+2]].map(x=>+x.toFixed(3)):null};
};0`);
const BASE = 'st:1,hair:2,beard:0,f:0,sf:0,hat:0,ov:0,top:1,jk:0';
const bodies = [['m', ''], ['f', 'sx:1,hair:3'], ['big', 'bw:1,mu:.6,hs:4,jw:1'], ['thin', 'bw:-1,ht:1,hs:2,es:.6'], ['f-small', 'sx:1,ht:-1,hs:6,bw:-.5']];
const items = [['scarf', 'sf:1'], ['scarfup', 'sf:2'], ['scarfup+scarf', 'sf:2', 'scarf'], ['hood', 'hat:3'], ['hood+scarf', 'hat:3,sf:1', 'hood'], ['hockey', 'f:2'], ['hockey+hat', 'f:2,hat:1', 'hockey'], ['bandana', 'f:1'], ['glasses', 'f:5'], ['shades', 'f:6'], ['poncho', 'ov:2'],
  ['balac', 'f:4'], ['sack', 'f:9'], ['gasmask', 'f:3'], ['goggles', 'f:7'], ['hat1', 'hat:1'], ['hat2', 'hat:2'], ['hat4', 'hat:4'], ['hat5', 'hat:5'], ['hat6', 'hat:6'], ['hat7', 'hat:7'], ['hat8', 'hat:8'],
  /* the default look: beanie, bandana and scarf at once (each measured) */
  ['ap0:scarf', 'hat:1,f:1,sf:1', 'scarf'], ['ap0:bandana', 'hat:1,f:1,sf:1', 'bandana'], ['ap0:hat1', 'hat:1,f:1,sf:1', 'hat1']];
/* frames: [name, script run before measuring] (L(n): n frames of the game's logic) */
/* (the poncho's cloth is stepped as drawing would, once a frame) */
const L = n => `for(let i=0;i<${n};i++){T0+=1/30;logic(1/30);frameNo++;if(ponchoOn(__P.ap)&&(__P.rig.rag||__P.rig._cloth)){const B=bodyOf(__P.ap,1),W=wearOf(B,__P.ap,'poncho',1);dqOf(__P.rig.B);ponchoCloth(__P,__P.ap,W)}}`;
const frames = [
  /* (each item starts from the same place and a settled pose: nothing carried over from the last one) */
  ['stand', `Rig.prototype.mouth=window.__mouth||(window.__mouth=Rig.prototype.mouth);const e=__P;if(!window.__p0)window.__p0=[...e.pos];e.pos=[...window.__p0];e.vel=[0,0,0];e.run=0;e.state='ok';e.tree=null;if(e.rig){e.rig.rag=null;e.rig.first=1}${L(60)}`],
  ['look', `__P.rig.look=[.9,.5,1,0];${L(3)}`],
  ['talk', `Rig.prototype.mouth=()=>.45;__P.rig.look=[-.6,.2,1,0];${L(4)}`],
  ['scream', `Rig.prototype.mouth=()=>1;${L(4)}`],
  ['blink', `Rig.prototype.mouth=window.__mouth;${L(1)};__P.rig.blink=1`],
  ['run', `const e=__P;e.rig.look=[0,0,1,0];window.__r0=[...e.pos];for(let i=0;i<10;i++){e.vel=[0,0,5];e.pos[2]+=5/30;e.yaw=0;e.run=1;T0+=1/30;logic(1/30)}`],
  ['run2', `const e=__P;for(let i=0;i<7;i++){e.vel=[0,0,5];e.pos[2]+=5/30;e.yaw=0;e.run=1;T0+=1/30;logic(1/30)}`],
  ['fall', `const e=__P;e.pos=window.__r0;e.vel=[0,0,0];e.run=0;e.state='down';${L(12)}`],
  ['heap', `${L(40)}`],
  ['up', `const e=__P;e.state='ok';${L(45)}`],
  /* holding on to a trunk (a stand-in tree beside the person) */
  ['climb', `const e=__P;try{latch(e,{x:e.pos[0]+.42,z:e.pos[2],y:e.pos[1]-1,r:.24,H:14});${L(20)}}catch(x){}`],
];
let fails = 0, total = 0;
for (const [bn, bap] of bodies) for (const [iname, iap, item0] of items) {
  const item = item0 || iname.split('+')[0].split(':')[0];
  if (only.length && !only.includes(item) && !only.includes(iname) || onlyB.length && !onlyB.includes(bn)) continue;
  await g.E(`(()=>{const e=__P;e.ap=cleanAp({${BASE},${bap ? bap + ',' : ''}${iap}});e.state='ok';e.tree=null;Object.assign(e,{limb:[1,1,1,1],wound:[0,0,0,0],brk:[0,0,0,0],cut:[0,0,0,0],anim:null,tripT:0,crouch:false,life:100,en:100,st:0,dz:0});e.rig=new Rig(false);bodyOf(e.ap,1);return 0})()`);
  const row = [];
  for (const [fn, fs] of frames) {
    if (onlyF.length && !onlyF.includes(fn) && fn != 'stand' && fn != 'run') continue;
    await g.E(fs + ';0');
    const r = await g.E(`JSON.stringify(window.__wearCheck('${item}'))`);
    const o = JSON.parse(r); total++;
    const fail = o.err || o.frac > .01 || o.worst > .015;
    if (fail) fails++;
    row.push(`${fn}:${o.err || (o.frac * 100).toFixed(2) + '%/' + (o.worst * 1000).toFixed(0) + 'mm'}${fail ? '!' : ''}`);
    if (process.env.DBG) console.log('   dbg', await g.E(process.env.DBG));
    if (fail && verbose) console.log('   worst at', fn, o.wi + '/' + o.n, JSON.stringify(o.at), 'body', JSON.stringify(o.wb));
  }
  console.log(`${bn.padEnd(8)} ${iname.padEnd(11)} ${row.join('  ')}`);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exitCode = 1 }
console.log(fails ? `${fails}/${total} cases penetrate` : `wear ok (${total} cases)`);
if (fails) process.exitCode = 1;
