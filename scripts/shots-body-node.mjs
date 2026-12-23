// Pictures of bodies without a browser: the real body model and clothes, posed by the game's own rig and skinned as the
// shader does it, drawn by a few lines of software rendering in plain colours. No textures or night light: it is for
// judging outlines (thin and heavy, short and tall, with clothes over them) in seconds, on a machine too busy for WebGL.
// Usage: node scripts/shots-body-node.mjs <out.png> '<JS giving a list of appearances>' [views=front,side,34] [face] [pose=stand|walk]
import {writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const [out, list] = process.argv.slice(2), views = arg('views', 'front,side').split(','), face = process.argv.includes('face'), pose = arg('pose', 'stand');
const g = await bootNode({role: 'h', seed: 7});
await g.E(`window.__FIT=1;window.__skin=(u8,mor,n,B,mw,mask)=>{const f=new Float32Array(u8.buffer,u8.byteOffset,n*11),m=new Int16Array(mor.buffer,mor.byteOffset,n*15),P=new Float32Array(n*3);
  for(let i=0;i<n;i++){let x=f[i*11],y=f[i*11+1],z=f[i*11+2];const hf=mask?1-smooth(1.535,1.56,y):1;for(let k=0;k<4;k++){const w=mw[k]*(k==1||k==2?hf:1);if(!w)continue;x+=m[i*15+k*3]*1e-4*w;y+=m[i*15+k*3+1]*1e-4*w;z+=m[i*15+k*3+2]*1e-4*w}
   let px=0,py=0,pz=0;for(let k=0;k<4;k++){const w=u8[i*44+20+k]/255;if(!w)continue;const o=u8[i*44+24+k]*16;px+=w*(B[o]*x+B[o+4]*y+B[o+8]*z+B[o+12]);py+=w*(B[o+1]*x+B[o+5]*y+B[o+9]*z+B[o+13]);pz+=w*(B[o+2]*x+B[o+6]*y+B[o+10]*z+B[o+14])}
   P[i*3]=px;P[i*3+1]=py;P[i*3+2]=pz}return P};0`);
const n = +(await g.E(`window.__L=${list};__L.length`)), people = [];
for (let i = 0; i < n; i++) {
  await g.E(`{const ap=cleanAp({...AP0,...__L[${i}]}),h=G.me;h.ap=ap;h.lt=h.tool=null;refreshHold(h);if(${i}==0)for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.ai&&(e.ai.gone=1e9)}
    Object.assign(h,{state:'ok',vel:[0,0,0],crouch:0});h.rig.first=1;IN.yaw=0;IN.pitch=0;IN.d=${pose == 'walk' ? '{fwd:1}' : '{}'};for(let k=0;k<40;k++){T0+=1/30;logic(1/30)}
    const mw=[ap.sx||0,Math.max(shapeOf(ap),0),Math.max(-shapeOf(ap),0),clamp((ap.str-2)/3,-.6,1)*.7],mask=typeof faceWorn=='function'&&faceWorn(ap),y=h.rig.w.pel,Y=h.yaw,c=Math.cos(Y),s=Math.sin(Y);
    const loc=P=>{const q=new Array(P.length);for(let i=0;i<P.length;i+=3){const x=P[i]-h.pos[0],z=P[i+2]-h.pos[2];q[i]=+(x*c-z*s).toFixed(4);q[i+1]=+(P[i+1]-h.pos[1]).toFixed(4);q[i+2]=+(x*s+z*c).toFixed(4)}return q};
    const L0=HUM.lods[0],parts=[{P:loc(__skin(HUM.cpu.vtx,HUM.cpu.mor,HUM.nv,h.rig.B,mw,mask)),I:[...HUM.cpu.idx.subarray(L0[0],L0[0]+L0[1])],k:0}];
    if(hasOutfit(ap)){OUTF.dl=Infinity;const G_=outfitGen(ap,1);let r;while(!(r=G_.next()).done);const O=r.value&&r.value.cpu;if(O)parts.push({P:loc(__skin(O.u8,O.mor,O.u8.length/44,h.rig.B,mw,mask)),I:[...O.idx],k:1})}
    window.__one=JSON.stringify(parts)}0`);
  people.push(JSON.parse(await g.E('window.__one')));
}
const rest = JSON.parse(await g.E(`JSON.stringify((()=>{const f=new Float32Array(HUM.cpu.vtx.buffer,HUM.cpu.vtx.byteOffset,HUM.nv*11),q=[];for(let i=0;i<HUM.nv;i++)q.push(f[i*11+1],Math.abs(f[i*11]));return q})())`));
/* the drawing: straight-on, one metre is S pixels */
const S = face ? 900 : 300, CW = face ? 330 : 270, CH = face ? 420 : 620, W = CW * n, H = CH * views.length, px = new Uint8Array(W * H * 3).fill(38), zb = new Float32Array(W * H).fill(-9), Lt = [.45, .55, .7];
people.forEach((parts, i) => views.forEach((v, r) => {
  const a = v == 'side' ? Math.PI / 2 : v == '34' ? .75 : v == 'back' ? Math.PI : 0, ca = Math.cos(a), sa = Math.sin(a);
  let top = 0; for (let k = 1; k < parts[0].P.length; k += 3) top = Math.max(top, parts[0].P[k]);
  const y0 = face ? top - .40 : -.03, X0 = CW * (i + .5), Y0 = CH * (r + 1) - 6;
  for (const {P, I, k} of parts) {
    const N = new Float32Array(P.length), T = new Float32Array(P.length);
    for (let q = 0; q < P.length; q += 3) { T[q] = P[q] * ca - P[q + 2] * sa; T[q + 1] = P[q + 1]; T[q + 2] = P[q] * sa + P[q + 2] * ca }
    for (let q = 0; q < I.length; q += 3) { const [A, B, C] = [I[q] * 3, I[q + 1] * 3, I[q + 2] * 3], u = [0, 1, 2].map(j => T[B + j] - T[A + j]), w = [0, 1, 2].map(j => T[C + j] - T[A + j]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const o of [A, B, C]) for (let j = 0; j < 3; j++) N[o + j] += m[j] }
    for (let q = 0; q < I.length; q += 3) {
      const V = [I[q], I[q + 1], I[q + 2]], x = V.map(o => X0 + T[o * 3] * S), y = V.map(o => Y0 - (T[o * 3 + 1] - y0) * S), z = V.map(o => T[o * 3 + 2]);
      const D = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (!D) continue;
      const sh = V.map(o => { const l = Math.hypot(N[o * 3], N[o * 3 + 1], N[o * 3 + 2]) || 1; return .22 + .85 * Math.max(0, Math.abs((N[o * 3] * Lt[0] + N[o * 3 + 1] * Lt[1] + N[o * 3 + 2] * Lt[2]) / l)) });
      const ry = k ? 0 : rest[V[0] * 2], rx = k ? 0 : rest[V[0] * 2 + 1], col = k ? [120, 132, 96] : ry > 1.50 && rx < .2 || rx > .53 ? [214, 164, 134] : ry > .97 || rx > .3 ? [122, 74, 60] : ry > .2 ? [74, 86, 110] : [60, 48, 40];
      for (let Yp = Math.max(CH * r, Math.ceil(Math.min(...y))); Yp <= Math.min(CH * (r + 1) - 1, Math.max(...y)); Yp++) for (let Xp = Math.max(CW * i, Math.ceil(Math.min(...x))); Xp <= Math.min(CW * (i + 1) - 1, Math.max(...x)); Xp++) {
        const b = ((Xp - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (Yp - y[0])) / D, c = ((x[1] - x[0]) * (Yp - y[0]) - (Xp - x[0]) * (y[1] - y[0])) / D, e = 1 - b - c; if (b < 0 || c < 0 || e < 0) continue;
        const Z = e * z[0] + b * z[1] + c * z[2], o = Yp * W + Xp; if (Z <= zb[o]) continue; zb[o] = Z; const l = e * sh[0] + b * sh[1] + c * sh[2]; for (let j = 0; j < 3; j++) px[o * 3 + j] = Math.min(255, col[j] * l);
      }
    }
  }
}));
const crcT = Array.from({length: 256}, (_, k) => { for (let j = 0; j < 8; j++) k = k & 1 ? 0xedb88320 ^ k >>> 1 : k >>> 1; return k >>> 0 }), crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0 };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), h = Buffer.alloc(4), e = Buffer.alloc(4); h.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([h, b, e]) }, raw = Buffer.alloc(H * (W * 3 + 1));
for (let y = 0; y < H; y++) Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
const hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('drawn', out); process.exit(0);
