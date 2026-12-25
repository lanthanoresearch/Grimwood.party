// Somebody on the ladder of a hunters' stand (88q-ladder), frame by frame, without a browser: the game's own body, clothes, pose and
// stand, drawn by a few lines of software rendering in plain colours. For judging the movement on a machine too busy for WebGL.
//   node scripts/shots-ladder.mjs <out.png> [what=up|down|start|over|rest|letgo] [views=side,back] [n=12] [ap='{h:1.1,g:1,f:1}'] [tool=shotgun] [lt=flash]
import {writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = process.argv[2], what = arg('what', 'up'), views = arg('views', 'side,back').split(','), ap = arg('ap', '{}'), tool = arg('tool', ''), lt = arg('lt', '');
/* [frames of 1/30 s before the first picture, then between pictures], pictures, input */
const P0 = {start: [2, 3, 12], up: [36, 3, 12], over: [0, 4, 14], down: [2, 5, 14], rest: [60, 1, 1], letgo: [45, 3, 10]}[what], N = +arg('n', P0[2]), CW = +arg('w', 230), CH = +arg('h', 380), W = CW * N, H = CH * views.length;
const g = await bootNode({role: 'h', seed: 7});
await g.E(`window.__FIT=1;window.__skin=(u8,mor,n,B,mw)=>{const f=new Float32Array(u8.buffer,u8.byteOffset,n*11),m=new Int16Array(mor.buffer,mor.byteOffset,n*15),P=[];
  for(let i=0;i<n;i++){let x=f[i*11],y=f[i*11+1],z=f[i*11+2];for(let k=0;k<4;k++){const w=mw[k];if(!w)continue;x+=m[i*15+k*3]*1e-4*w;y+=m[i*15+k*3+1]*1e-4*w;z+=m[i*15+k*3+2]*1e-4*w}
   let px=0,py=0,pz=0;for(let k=0;k<4;k++){const w=u8[i*44+20+k]/255;if(!w)continue;const o=u8[i*44+24+k]*16;px+=w*(B[o]*x+B[o+4]*y+B[o+8]*z+B[o+12]);py+=w*(B[o+1]*x+B[o+5]*y+B[o+9]*z+B[o+13]);pz+=w*(B[o+2]*x+B[o+6]*y+B[o+10]*z+B[o+14])}
   P.push(px,py,pz)}return P};
 {const e=G.me,S=PROPS.filter(P=>P.k=='stand'&&ladOf(P));window.__P=S[0];window.__L=ladOf(__P);e.ap=cleanAp({...AP0,...${ap}});e.rig=new Rig(0,e.ap);for(const o of G.ents)if(o!==e){o.pos=[e.pos[0]+90,0,e.pos[2]+90+o.id*3];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.ai=null}G.items.length=0;
  e.tool=${tool ? `{id:9001,k:'${tool}',ammo:2}` : 'null'};e.lt=${lt ? `{id:9002,k:'${lt}',lit:1,b:1,fuel:200}` : 'null'};e.life=100;
  const top=${what == 'down' ? 1 : 0};e.pos=top?[...__L.end]:ladAt(__L,__L.G,.8);if(!top)e.pos[1]=terrainH(e.pos[0],e.pos[2]);IN.yaw=e.yaw=e.look=atan2(-__L.n[0],-__L.n[2])+(top?PI:0);IN.pitch=0;refreshHold(e);e.rig.first=1;S0=0}
 window.__st=(n,k,act)=>{for(let i=0;i<n;i++){__aim();IN.d={fwd:k>0?1:0,back:k<0?1:0,act:act&&i<2?1:0};T0+=1/30;logic(1/30)}IN.d={};return G.me.lad?G.me.lad.k:-1};
 {const m=standMesh();window.__SM=[m.v.filter((_,i)=>i%12<3),m.i]}0`.replace('S0=0', '0')).catch(e => { console.log(e.message); process.exit(1) });
const stand = JSON.parse(await g.E(`JSON.stringify({v:(()=>{const P=__P,v=__SM[0],o=[];for(let i=0;i<v.length;i+=3){const[x,z]=pW(P,v[i],v[i+2]);o.push(x,P.y+v[i+1],z)}return o})(),i:__SM[1]})`));
const L = JSON.parse(await g.E(`JSON.stringify({T:__L.T,n:__L.n,l:__L.l,G:__L.G,H:__L.H})`));
const grab = () => g.E(`{const h=G.me,ap=h.ap,mw=[ap.sx||0,max(shapeOf(ap),0),max(-shapeOf(ap),0),clamp((ap.str-2)/3,-.6,1)*.7],L0=HUM.lods[0],r=a=>a.map(v=>r2(v*10)/10);const parts=[{P:__skin(HUM.cpu.vtx,HUM.cpu.mor,HUM.nv,h.rig.B,mw),I:[...HUM.cpu.idx.subarray(L0[0],L0[0]+L0[1])],k:0}];
  if(hasOutfit(ap)){OUTF.dl=Infinity;const G_=outfitGen(ap,1);let r;while(!(r=G_.next()).done);const O=r.value&&r.value.cpu;if(O)parts.push({P:__skin(O.u8,O.mor,O.u8.length/44,h.rig.B,mw),I:[...O.idx],k:1})}const QR=(q,v)=>{const t=cross(q,v);for(let i=0;i<3;i++)t[i]+=q[3]*v[i];const c=cross(q,t);return[v[0]+2*c[0],v[1]+2*c[1],v[2]+2*c[2]]};const pr=[];CAMV.hide=null;heldProps(h,pr);
  window.__one=JSON.stringify({parts,props:pr.filter(q=>q.p&&q.q).map(q=>{return{m:q.m,p:q.p,z:QR(q.q,[0,0,1]),y:QR(q.q,[0,1,0])}}),pos:h.pos,k:h.lad?h.lad.k:-1})}0`).then(() => g.E('window.__one')).then(JSON.parse);
let mid = 0; const px = new Uint8Array(W * H * 3).fill(46), zb = new Float32Array(W * H).fill(-1e9), Lt = [.35, .6, .72];
const rest = JSON.parse(await g.E(`JSON.stringify((()=>{const f=new Float32Array(HUM.cpu.vtx.buffer,HUM.cpu.vtx.byteOffset,HUM.nv*11),q=[];for(let i=0;i<HUM.nv;i++)q.push(f[i*11+1],Math.abs(f[i*11]));return q})())`));
const box = (p, z, y, a, b, r) => { const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], V = [], I = []; for (const t of [a, b]) for (const [s, u] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let j = 0; j < 3; j++) V.push(p[j] + z[j] * t + x[j] * s * r + y[j] * u * r); for (let q = 0; q < 4; q++) { const n = (q + 1) % 4; I.push(q, n, q + 4, n, n + 4, q + 4) } I.push(0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7); return [V, I] };
function draw(col, row, P, I, view, cy, S, color) {
  /* right-handed view of the plane: x across the picture, y up, z towards the eye */
  const n = L.n, l = L.l, A = {side: [[-n[0], -n[2]], [l[0], l[2]]], other: [[n[0], n[2]], [-l[0], -l[2]]], back: [[-l[0], -l[2]], [n[0], n[2]]], q: [[(-l[0] - n[0]) * .707, (-l[2] - n[2]) * .707], [(n[0] - l[0]) * .707, (n[2] - l[2]) * .707]]}[view], X0 = CW * (col + .5), Y0 = CH * (row + .5), cen = [L.T[0] + n[0] * mid, L.T[2] + n[2] * mid];
  const nV = P.length / 3, X = new Float32Array(nV), Y = new Float32Array(nV), Z = new Float32Array(nV), tilt = .12; for (let i = 0; i < nV; i++) { const a = P[i * 3] - cen[0], b = P[i * 3 + 2] - cen[1], h = P[i * 3 + 1] - cy, z = a * A[1][0] + b * A[1][1]; X[i] = X0 + (a * A[0][0] + b * A[0][1]) * S; Y[i] = Y0 - (h - z * tilt) * S; Z[i] = z + h * tilt }
  for (let q = 0; q < I.length; q += 3) {
    const a = I[q], b = I[q + 1], c = I[q + 2], x0 = X[a], y0 = Y[a], x1 = X[b], y1 = Y[b], x2 = X[c], y2 = Y[c], D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (!D || !isFinite(D)) continue;
    const u = [x1 - x0, y0 - y1, (Z[b] - Z[a]) * S], w = [x2 - x0, y0 - y2, (Z[c] - Z[a]) * S], m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], ml = Math.hypot(...m) || 1, sg = m[2] < 0 ? -1 : 1, sh = .3 + .8 * Math.max(0, sg * (m[0] * Lt[0] + m[1] * Lt[1] + m[2] * Lt[2]) / ml), C = typeof color == 'function' ? color(a) : color;
    for (let Yp = Math.max(CH * row, Math.ceil(Math.min(y0, y1, y2))); Yp <= Math.min(CH * (row + 1) - 1, Math.max(y0, y1, y2)); Yp++) for (let Xp = Math.max(CW * col, Math.ceil(Math.min(x0, x1, x2))); Xp <= Math.min(CW * (col + 1) - 1, Math.max(x0, x1, x2)); Xp++) {
      const B = ((Xp - x0) * (y2 - y0) - (x2 - x0) * (Yp - y0)) / D, G = ((x1 - x0) * (Yp - y0) - (Xp - x0) * (y1 - y0)) / D, E = 1 - B - G; if (B < 0 || G < 0 || E < 0) continue; const z = E * Z[a] + B * Z[b] + G * Z[c], o = Yp * W + Xp; if (z <= zb[o]) continue; zb[o] = z; for (let j = 0; j < 3; j++) px[o * 3 + j] = Math.min(255, C[j] * sh);
    }
  }
}
await g.E(`__st(8,0)`); await g.E(`__st(2,0,1)`); if (what == 'over') { let n = 0; while (n++ < 90 && +(await g.E('__st(2,1)')) != 2); console.log('over after', n) } else if (what == 'letgo') { await g.E(`__st(${P0[0]},1)`); await g.E('__st(2,0,1)') } else if (what == 'rest') { await g.E(`__st(${P0[0]},1)`); await g.E('__st(30,0)') } else await g.E(`__st(${P0[0]},${what == 'up' ? 1 : 0})`);
for (let i = 0; i < N; i++) {
  const o = await grab(), S = +arg('s', 170), cy = o.pos[1] + +arg('cy', .85); mid = (o.pos[0] - L.T[0]) * L.n[0] + (o.pos[2] - L.T[2]) * L.n[2] - .15;
  views.forEach((v, r) => { draw(i, r, stand.v, stand.i, v, cy, S, [128, 104, 74]); for (const {P, I, k} of o.parts) draw(i, r, P, I, v, cy, S, k ? [104, 128, 150] : a => { const y = rest[a * 2], x = rest[a * 2 + 1]; return y > 1.5 && x < .2 || x > .53 ? [230, 176, 140] : y > .97 || x > .3 ? [150, 84, 66] : y > .2 ? [84, 98, 130] : [70, 50, 38] }); for (const q of o.props) { const lg = /shotgun|axe|bat|lmg|fork|spear/.test(q.m); draw(i, r, ...box(q.p, q.z, q.y, lg ? -.35 : -.06, lg ? .6 : .14, .022), v, cy, S, [60, 220, 90]) } });
  await g.E(`__st(${P0[1]},${what == 'letgo' || what == 'rest' ? 0 : what == 'down' ? -1 : 1})`);
}
const crcT = Array.from({length: 256}, (_, k) => { for (let j = 0; j < 8; j++) k = k & 1 ? 0xedb88320 ^ k >>> 1 : k >>> 1; return k >>> 0 }), crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0 };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), h = Buffer.alloc(4), e = Buffer.alloc(4); h.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([h, b, e]) }, raw = Buffer.alloc(H * (W * 3 + 1));
for (let y = 0; y < H; y++) Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
const hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); console.log('drawn', out, await g.E('typeof HFING+!!HFING+G.me.rig.fc')); process.exit(0);
