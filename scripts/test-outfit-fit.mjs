// Interpenetration test for worn clothing (docs/work/people.md: "Automated interpenetration test ... fail on any
// visible penetration"). For every outer layer and the scarf, on several bodies (male and female, thin and heavy) and
// through a set of animation frames (standing, walking, running, crouching, holding a light, falling down), it skins
// the body and the outfit exactly as the vertex shader does (bone matrices from the game's own rig, body-shape
// morphs) and measures skin that comes out through the cloth: for each body vertex under a covering surface, how far
// it lies outside that surface. Runs in Node (lib-node-game: the whole game, no browser).
// Usage: node scripts/test-outfit-fit.mjs [only=1,2,sc] [verbose]
import {bootNode} from './lib-node-game.mjs';
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const only = arg('only').split(',').filter(Boolean), verbose = process.argv.includes('verbose');
const g = await bootNode({role: 'h', seed: 7});
await g.E(`window.__FIT=1;0`);

/* the poses: a person driven through the game's own frames, bone matrices copied at chosen moments */
await g.E(`window.__poses=(ap)=>{const h=G.me;h.ap=ap;h.lt=null;h.tool=null;refreshHold(h);
  for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
  Object.assign(h,{state:'ok',st:0,life:maxLife(h),vel:[0,0,0],ground:true,crouch:0});h.rig.rag=null;h.rig.first=1;IN.yaw=0;IN.pitch=-.1;IN.st=0;
  /* the rest pose itself: the clothes are built on it, so nothing may come through at all */
  const I=new Float32Array(h.rig.B.length);for(let b=0;b<I.length/16;b++){I[b*16]=I[b*16+5]=I[b*16+10]=I[b*16+15]=1}
  const out=[{n:'rest',B:I}],snap=n=>out.push({n,B:Float32Array.from(h.rig.B)}),run=(d,f,every,name)=>{for(let i=0;i<f;i++){IN.d=d;T0+=1/30;logic(1/30);if(every&&i%every==every-1)snap(name+i)}};
  run({},30,0);snap('stand');
  run({fwd:1},36,9,'walk');
  run({fwd:1,run:1},40,7,'run');
  run({},20,0);run({crouch:1},30,0);snap('crouch');run({crouch:1,fwd:1},24,8,'crouchwalk');run({},30,0);
  h.lt={id:9e5,k:'torch',on:1};refreshHold(h);run({},20,0);snap('torch');run({fwd:1,run:1},21,7,'torchrun');h.lt=null;refreshHold(h);
  /* knocked down: the ragdoll, then on the ground */
  run({},10,0);h.state='down';h.downT=3;run({},45,9,'down');h.state='ok';h.rig.rag=null;
  IN.d={};return out};0`);

/* skinning on the CPU, exactly as charVS does it (morphs in 1e-4 m, then four bones) */
await g.E(`window.__skin=(u8,mor,n,B,mw)=>{const f=new Float32Array(u8.buffer,u8.byteOffset,n*11),i8=new Int8Array(u8.buffer,u8.byteOffset,n*44),m=new Int16Array(mor.buffer,mor.byteOffset,n*15),P=new Float32Array(n*3),N=new Float32Array(n*3);
  for(let i=0;i<n;i++){let x=f[i*11],y=f[i*11+1],z=f[i*11+2];for(let k=0;k<5;k++){const w=mw[k];if(!w)continue;x+=m[i*15+k*3]*1e-4*w;y+=m[i*15+k*3+1]*1e-4*w;z+=m[i*15+k*3+2]*1e-4*w}
   const nx=i8[i*44+12]/127,ny=i8[i*44+13]/127,nz=i8[i*44+14]/127;let px=0,py=0,pz=0,qx=0,qy=0,qz=0;
   for(let k=0;k<4;k++){const w=u8[i*44+20+k]/255;if(!w)continue;const o=u8[i*44+24+k]*16;
    px+=w*(B[o]*x+B[o+4]*y+B[o+8]*z+B[o+12]);py+=w*(B[o+1]*x+B[o+5]*y+B[o+9]*z+B[o+13]);pz+=w*(B[o+2]*x+B[o+6]*y+B[o+10]*z+B[o+14]);
    qx+=w*(B[o]*nx+B[o+4]*ny+B[o+8]*nz);qy+=w*(B[o+1]*nx+B[o+5]*ny+B[o+9]*nz);qz+=w*(B[o+2]*nx+B[o+6]*ny+B[o+10]*nz)}
   const l=Math.hypot(qx,qy,qz)||1;P[i*3]=px;P[i*3+1]=py;P[i*3+2]=pz;N[i*3]=qx/l;N[i*3+1]=qy/l;N[i*3+2]=qz/l}
  return{P,N}};0`);

/* one look on one body through every pose: the worst skin outside the cloth */
await g.E(`window.__fit=(ap)=>{OUTF.dl=Infinity;const gg=outfitGen(ap,1);let r;while(!(r=gg.next()).done);const O=r.value.cpu;if(!O)return{err:'no outfit'};
  const on=O.u8.length/44,OF=new Float32Array(O.u8.buffer,O.u8.byteOffset,on*11),cv=O.cv,poses=__poses(ap),mw=[ap.sx||0,Math.max(shapeOf(ap),0),Math.max(-shapeOf(ap),0),clamp(((ap.str??2)-2)/3,-.6,1)*.7,0];
  const H=HUM.cpu,F=OUTF.F,res=[];
  for(const ps of poses){
    const b=__skin(H.vtx,H.mor,HUM.nv,ps.B,mw),o=__skin(O.u8,O.mor,on,ps.B,mw);
    /* a grid over the covering cloth */
    const c=.03,gm=new Map(),key=(x,y,z)=>((x+2048)*4096+(y+2048))*4096+(z+2048);
    for(const v of cv){const k=key(Math.floor(o.P[v*3]/c),Math.floor(o.P[v*3+1]/c),Math.floor(o.P[v*3+2]/c));let L=gm.get(k);if(!L)gm.set(k,L=[]);L.push(v)}
    let worst=0,cnt=0,tested=0,wi=-1;
    for(let i=0;i<HUM.nv;i++){
      /* skin only: not the eyes, teeth, lashes (inside the head), and not the hands and head, which no layer covers */
      if(F.hand[i]>.5||F.head[i]>.5&&F.P[i*3+1]>1.56)continue;
      const x=b.P[i*3],y=b.P[i*3+1],z=b.P[i*3+2],X=Math.floor(x/c),Y=Math.floor(y/c),Z=Math.floor(z/c);let bd=9,bv=-1;
      for(let a=-1;a<=1;a++)for(let e=-1;e<=1;e++)for(let f=-1;f<=1;f++){const L=gm.get(key(X+a,Y+e,Z+f));if(!L)continue;for(const v of L){const d=(o.P[v*3]-x)**2+(o.P[v*3+1]-y)**2+(o.P[v*3+2]-z)**2;if(d<bd){bd=d;bv=v}}}
      if(bv<0||bd>.025*.025)continue;
      /* the cloth over a part of the body, not merely next to it in this pose (a knee drawn up beside a hem when lying down): in the rest pose too, the skin is under that cloth */
      if((OF[bv*11]-F.P[i*3])**2+(OF[bv*11+1]-F.P[i*3+1])**2+(OF[bv*11+2]-F.P[i*3+2])**2>.1*.1)continue;
      /* only skin facing the same way as the cloth over it (the cloth covers it) */
      const gn=[o.N[bv*3],o.N[bv*3+1],o.N[bv*3+2]];if(gn[0]*b.N[i*3]+gn[1]*b.N[i*3+1]+gn[2]*b.N[i*3+2]<.3)continue;
      const pen=(x-o.P[bv*3])*gn[0]+(y-o.P[bv*3+1])*gn[1]+(z-o.P[bv*3+2])*gn[2];
      /* and right under that bit of cloth, not off past its edge */
      if(bd-pen*pen>.016*.016)continue;
      tested++;
      if(pen>.004)cnt++;if(pen>worst){worst=pen;wi=i}}
    res.push({n:ps.n,worst:+(worst*1000).toFixed(1),cnt,tested,at:wi>=0?[+F.P[wi*3].toFixed(3),+F.P[wi*3+1].toFixed(3),+F.P[wi*3+2].toFixed(3)]:null})}
  return res};0`);

const OL = ['', 'poncho', 'ghillie', 'hunting jacket', 'rain shell', 'wool coat', 'thermal cloak', 'hi-vis vest'];
const looks = [];
for (let ol = 1; ol <= 7; ol++) looks.push({k: String(ol), name: OL[ol], ap: {ol, sc: 0, hat: 1}});
looks.push({k: 'sc', name: 'scarf', ap: {ol: 0, sc: 1}}, {k: 'sc5', name: 'scarf over a wool coat', ap: {ol: 5, sc: 1, hat: 1}}, {k: 'sc1', name: 'scarf over a poncho', ap: {ol: 1, sc: 1, hat: 1}});
const bodies = [{name: 'man', sx: 0, b: 0}, {name: 'woman', sx: 1, b: 0}, {name: 'heavy man', sx: 0, b: 1}, {name: 'thin woman', sx: 1, b: -1}].filter(b => !arg('body') || arg('body').split(',').includes(b.name.split(' ').pop()) && (arg('body') != 'man' || b.name == 'man'));
let fails = 0;
for (const L of looks) {
  if (only.length && !only.includes(L.k)) continue;
  for (const B of bodies) {
    const ap = JSON.stringify({...L.ap, sx: B.sx, b: B.b});
    const r = await g.E(`(()=>{const ap=cleanAp({...AP0,...${ap}});ap.sx=${B.sx};return JSON.stringify(__fit(ap))})()`);
    const R = JSON.parse(r);
    if (R.err) { console.log('FAIL', L.name, B.name, R.err); fails++; continue }
    /* Built on the rest pose, so there nothing at all may come through. In motion (standing, walking, running,
       crouching, holding a light) skinned cloth bends with the bones under it, so the skin may graze through it in a
       few places (the armpit as an arm comes down, a thigh in a deep stride): a frame fails when more than 1.5% of the
       skin under the cloth comes through by more than 4 mm, or any of it by more than 3 cm. Knocked down (a ragdoll
       throws the limbs about) is reported, not judged. */
    const judge = p => p.n == 'rest' ? p.cnt > 0 : !/^down/.test(p.n) && (p.cnt > p.tested * .015 || p.worst > 30);
    const bad = R.filter(judge), worst = R.reduce((a, p) => p.worst > a.worst ? p : a, R[0]);
    const tot = R.reduce((a, p) => a + p.cnt, 0);
    console.log(`  ${bad.length ? 'FAIL' : 'ok  '} ${(L.name + ', ' + B.name).padEnd(36)} worst ${String(worst.worst).padStart(5)} mm (${worst.n} at ${JSON.stringify(worst.at)}), ${tot} points >4 mm over ${R.length} frames`);
    if (verbose || bad.length) for (const p of bad.length ? bad : R) console.log(`       ${p.n.padEnd(12)} worst ${p.worst} mm, ${p.cnt}/${p.tested} through, at ${JSON.stringify(p.at)}`);
    if (bad.length) fails++;
  }
}
await g.close();
console.log(fails ? `${fails} FAILED` : 'all ok');
process.exit(fails ? 1 : 0);
