// Interpenetration test for worn things: for each fitted item (scarf, hood, hockey mask, bandana,
// glasses, thermal poncho) on several bodies, in several animation frames (standing, head turned,
// talking, running, knocked down and lying in a heap), the item and the body are skinned on the
// CPU exactly as the shader does (dual quaternions), and every item vertex is measured against the
// skinned body surface (nearest body vertex, along its normal). An item vertex more than 4 mm inside
// the body counts as a penetration; a case fails when more than 1% of an item's vertices penetrate
// or any goes in deeper than 12 mm.
// Usage: node scripts/test-wear.mjs [only=scarf,hood] [v=1 verbose]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', '').split(',').filter(Boolean), verbose = !!arg('v', '');
const g = await boot({out: '.shots-wear', role: 'h', w: 320, h: 240});
await g.E(`G.ents.forEach(e=>{if(e!==G.me){e.pos=[e.pos[0]+80,0,e.pos[2]+80];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9,e.ai.ga=0)}});0`);
await g.logic(10);
/* the measuring function, installed once in the page */
await g.E(`window.__wearCheck=(item)=>{
  const e=G.me,r=e.rig,A=e.ap,B=bodyOf(A,1);const k=dqOf(r.B),Q=_dq;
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
    if(Math.sqrt(bd)<.03&&dd<-.004){bad++;if(-dd>worst){worst=-dd;wi=v}}}
  return{n,bad,frac:bad/n,worst,at:wi>=0?[P[wi*3],P[wi*3+1],P[wi*3+2]].map(x=>+x.toFixed(3)):null};
};0`);
const BASE = 'st:1,hair:2,beard:0,f:0,sf:0,hat:0,ov:0,top:1,jk:0';
const bodies = [['m', ''], ['f', 'sx:1,hair:3'], ['big', 'bw:1,mu:.6,hs:4,jw:1'], ['thin', 'bw:-1,ht:1,hs:2,es:.6'], ['f-small', 'sx:1,ht:-1,hs:6,bw:-.5']];
const items = [['scarf', 'sf:1'], ['hood', 'hat:3'], ['hood+scarf', 'hat:3,sf:1', 'hood'], ['hockey', 'f:2'], ['hockey+hat', 'f:2,hat:1', 'hockey'], ['bandana', 'f:1'], ['glasses', 'f:5'], ['shades', 'f:6'], ['poncho', 'ov:2']];
/* frames: [name, script run before measuring] */
const frames = [
  ['stand', `G.me.vel=[0,0,0];for(let i=0;i<20;i++){T0+=1/30;logic(1/30)}`],
  ['look', `G.me.rig.look=[.9,.5,1,0];for(let i=0;i<4;i++){T0+=1/30;logic(1/30)}`],
  ['run', `IN.d.fwd=1;IN.d.run=1;for(let i=0;i<24;i++){T0+=1/30;logic(1/30)}`],
  ['run2', `for(let i=0;i<7;i++){T0+=1/30;logic(1/30)};IN.d.fwd=0;IN.d.run=0`],
  ['fall', `const e=G.me;const f=dirOf(e.yaw);e.fallK=mul(f,-2);e.vel=add(mul(f,-3),[0,1,0]);e.ground=false;if(typeof knock=='function')knock(e,mul(f,-1),.9);for(let i=0;i<14;i++){T0+=1/30;logic(1/30)}`],
  ['down', `for(let i=0;i<40;i++){T0+=1/30;logic(1/30)}`],
];
let fails = 0, total = 0;
for (const [bn, bap] of bodies) for (const [iname, iap, item0] of items) {
  const item = item0 || iname.split('+')[0];
  if (only.length && !only.includes(item) && !only.includes(iname)) continue;
  await g.E(`(()=>{const e=G.me;e.ap=cleanAp({...e.ap,${BASE},${bap ? bap + ',' : ''}${iap}});e.life=100;e.state='ok';e.dz=0;if(e.rig){e.rig.rag=null;e.rig.first=1}bodyOf(e.ap,1);return 0})()`);
  const row = [];
  for (const [fn, fs] of frames) {
    await g.E(fs + ';0');
    const r = await g.E(`JSON.stringify(window.__wearCheck('${item}'))`);
    const o = JSON.parse(r); total++;
    const fail = o.err || o.frac > .01 || o.worst > .012;
    if (fail) fails++;
    row.push(`${fn}:${o.err || (o.frac * 100).toFixed(2) + '%/' + (o.worst * 1000).toFixed(0) + 'mm'}${fail ? '!' : ''}`);
    if (fail && verbose) console.log('   worst at', o.at);
  }
  console.log(`${bn.padEnd(8)} ${iname.padEnd(11)} ${row.join('  ')}`);
}
await g.close();
console.log(fails ? `${fails}/${total} cases penetrate` : `wear ok (${total} cases)`);
if (fails) process.exitCode = 1;
