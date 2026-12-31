// Hair, beards and what people wear stay on them (owner message 375: "lines in front of their faces stretching for infinity").
// In Node, no browser. Fails when
//   1. a point of any hair or beard, for every beard, hair, hat and face covering on many builds, is farther than 45 cm from the
//      head it belongs to, is no number, hangs on no bone, or a triangle of it is longer than 15 cm;
//   2. a point of anything worn faces nowhere (a normal of no length): the graphics card makes "no number" of it, and that is a line
//      from the face to the end of the world;
//   3. the spring that swings hair and beards leaves its bounds or stays no number after a jump, a sleep, a tiny frame or a head
//      that was no number for one frame.
// What the graphics card makes of it all: scripts/test-far-points.mjs. Usage: node scripts/test-hair-still.mjs [verbose]
import {bootNode} from './lib-node-game.mjs';
const verbose = process.argv.includes('verbose'); let bad = 0;
const ok = (c, s) => { if (!c) bad++; if (!c || verbose) console.log(c ? '  ok  ' : '  BAD ', s) };
for (const quality of ['low', 'high']) {
  const g = await bootNode({role: 'h', seed: 7, quality, bare: true});
  /* 1 */
  const looks = JSON.parse(await g.E(`(()=>{const R=rng32(5),L=[],r=n=>floor(R()*n);
    for(let hair=0;hair<10;hair++)for(let hat=0;hat<9;hat++)L.push({sx:0,beard:3,b:R()*2-1,wi:R()*2-1,hair,hat,f:r(3)?0:r(10),_f:1+r(1e6)});
    for(let hair=2;hair<10;hair++)for(const b of [-1,1])L.push({sx:1,b,hair,hat:r(9),f:r(10),gog:r(2)});
    for(const beard of [0,1,2,3])for(let f=0;f<10;f++)L.push({sx:0,beard,f,b:R()*2-1,hair:r(10),helm:r(4)?0:1});
    return JSON.stringify(L)})()`));
  let far = [0], edge = [0], nan = 0, loose = 0, cards = 0; const t0 = Date.now();
  for (const l of looks) {
    const o = await g.E(`(()=>{const l=${JSON.stringify(l)},A=cleanAp({...AP0,...l});A._f=l._f;if(l.gog)A.gog=1;if(l.helm)A.helm=1;const cap=[],cv=cardVAO;cardVAO=(b,i)=>{cap.push([b,i]);return {va:{},vb:{},ib:{}}};
      try{const L=hairLook(A),G_=hairGen(A,L);let q;while(!(q=G_.next()).done);}finally{cardVAO=cv}
      const H=headShape(A).J.hea,o={far:0,edge:0,nan:0,loose:0,n:0};
      for(const [b,ix] of cap){const f=new Float32Array(b),u=new Uint8Array(b),W=HAIRV/4,n=b.byteLength/HAIRV;o.n+=n;
        for(let v=0;v<n;v++){const d=hypot(f[v*W]-H[0],f[v*W+1]-H[1],f[v*W+2]-H[2]);if(d<1e9)o.far=max(o.far,d);else o.nan++;let s=0;for(let k=0;k<4;k++){const w=u[v*HAIRV+20+k];s+=w;if(w&&u[v*HAIRV+24+k]>=BN)o.loose++}if(s!=255)o.loose++}
        for(let t=0;t<ix.length;t++){const a=ix[t],c=ix[t%3==2?t-2:t+1];if(a>=n){o.loose++;continue}o.edge=max(o.edge,hypot(f[a*W]-f[c*W],f[a*W+1]-f[c*W+1],f[a*W+2]-f[c*W+2]))}}
      return o})()`);
    if (o.far > far[0]) far = [o.far, l]; if (o.edge > edge[0]) edge = [o.edge, l]; nan += o.nan; loose += o.loose; cards += o.n;
  }
  ok(cards > 1e6 / 4, `${quality}: ${looks.length} looks, ${cards} points (${Date.now() - t0} ms)`);
  ok(far[0] < .45, `${quality}: the farthest point of hair or beard is ${far[0].toFixed(2)} m from its head: ${JSON.stringify(far[1])}`);
  ok(edge[0] < .15, `${quality}: the longest side of a card is ${edge[0].toFixed(3)} m: ${JSON.stringify(edge[1])}`);
  ok(!nan, `${quality}: ${nan} points are no number`); ok(!loose, `${quality}: ${loose} points on no bone, with too little or too much weight, or outside the list`);
  /* 2 */
  const worn = JSON.parse(await g.E(`(()=>{const out=[],cv=charVAO;let cur=[];charVAO=(v,i,m)=>{cur.push([v,i]);return {}};
    try{const go=(l,o)=>{cur=[];const A=cleanAp({...AP0,...o});kitOf(A);kitLo(A);wornFor({ap:A},A,true);let z=0,w=0,n=0;
      for(const [v,ix] of cur){const u=new Uint8Array(v.buffer||v,v.byteOffset||0,v.byteLength),used=new Set(ix);for(const k of used){const q=k*HUMV;n++;if(!u[q+12]&&!u[q+13]&&!u[q+14])z++;let s=0;for(let j=0;j<4;j++){s+=u[q+20+j];if(u[q+20+j]&&u[q+24+j]>=BN)w++}if(s!=255)w++}}out.push([l,n,z,w])};
      for(const sx of [0,1])for(let f=0;f<10;f++)go('sx '+sx+' face '+f,{sx,f});for(const f of [0,1])for(let hat=1;hat<9;hat++)go('hat '+hat+' face '+f,{hat,f});
      for(const hat of [0,3])for(let ol=1;ol<9;ol++)for(const sc of [0,1])go('hat '+hat+' coat '+ol+' scarf '+sc,{hat,ol,sc})}finally{charVAO=cv}
    return JSON.stringify(out)})()`));
  for (const [l, n, z, w] of worn) if (z || w) ok(false, `${quality}: ${l}: ${z} of ${n} points face nowhere, ${w} hang wrong`);
  ok(worn.reduce((a, x) => a + x[1], 0) > 1e5, `${quality}: ${worn.length} outfits looked at`);
  /* 3 */
  const S = await g.E(`(()=>{const keep=performance.now;let t=1000;performance.now=()=>t;const R=rng32(9);let worst=0,nan=0;
    const e={rig:{w:{hea:[0,1.6,0]}}},step=(dt,h)=>{t+=dt*1000;e.rig.w.hea=h;const s=hairSway(e);return s};
    try{for(let i=0;i<20000;i++){const h=e.rig.w.hea.every(isFinite)?e.rig.w.hea:[0,1.6,0],k=R(),dt=k<.05?1e-7:k<.1?30:k<.2?.1:1/(20+R()*220),v=R()<.02?1e3:R()<.3?8:1;
      const s=step(dt,R()<.004?[NaN,NaN,NaN]:R()<.004?[Infinity,0,0]:h.map((x,j)=>x+(R()-.5)*v*min(dt,.1)));if(!s.every(isFinite))nan++;else worst=max(worst,hypot(s[0],s[1],s[2]))}
      let after=0;step(.02,[NaN,1,0]);for(let i=0;i<3;i++){const s=step(.02,[0,1.6,0]);if(!s.every(isFinite))after++}
      e._hairSw.o=[1e5,0,0];const q=step(.02,[0,1.6,0]);return {worst,nan,after,far:hypot(q[0],q[1],q[2])}}finally{performance.now=keep}})()`);
  ok(S.worst < .12 && !S.nan, `${quality}: the spring: at most ${S.worst.toFixed(3)} m, ${S.nan} times no number`); ok(!S.after, 'after a head that was no number it starts again at rest'); ok(S.far < .12, 'a spring far out starts again at rest');
  await g.close();
}
console.log(bad ? `hair still: ${bad} BAD` : 'hair still ok'); process.exit(bad ? 1 : process.exitCode || 0);
