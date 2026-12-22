// Your own body in first person, without a browser: the whole game runs in Node (lib-node-game), the skinned people and
// creature meshes are caught on their way to the graphics card, posed with the rig's bones exactly as the vertex shader
// does it (13-charshader charVS, first-person closing of the neck and of lost limbs included), and drawn from the
// game's own first-person camera (85 camFor) into a small picture with a depth buffer.
// For every picture it says what a player must never see: how much of it is the back side of their own surface (the
// inside of the head, a cut neck, the inside of the jacket), how much is closer than the near plane, and how close the
// nearest part comes to the eye. Used by scripts/test-own-body.mjs (pass or fail) and scripts/view-own-body.mjs (to look).
import {deflateSync} from 'node:zlib';
import {bootNode} from './lib-node-game.mjs';

const HUMV = 44;
export async function bootOwn({role = 'h', seed = 5, quality = 'low', pre = ''} = {}) {
  /* the vertex arrays, kept as the meshes are built */
  const g = await bootNode({role, seed, quality, pre, hook: `charVAO=function(vtx,idx,morph){return {vtx,idx,morph}};0`});
  const E = g.ev;
  E(`window.__NOPOST=1;S.fp=true;S.shake=1;canvas.clientWidth;0`);
  /* an open, level spot; everyone else far away and idle */
  E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<300;i++){const x=m.pos[0]+(i%15-7)*7,z=m.pos[2]+(floor(i/15)-10)*7;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<5)c++});const sl=abs(terrainH(x+4,z)-terrainH(x-4,z))+abs(terrainH(x,z+4)-terrainH(x,z-4));const s=c*4+sl*3+(structAt(x,z)?50:0)+(propHit([x,terrainH(x,z)+1,z],4)?20:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
    for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+70+o.id*3,0,best[1]+70];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}return 0})()`);
  /* one frame: the game, then the camera as draw() works it out */
  E(`window.__cam=null;window.__fr=(n,asp)=>{for(let i=0;i<n;i++){T0+=1/30;logic(1/30);const e=G.me,[o,D]=camFor(e,1/30);
     CAMV.pos=o;CAMV.D=CAMV.Da=D;let fov=e.mon?lerp(.72,.82,e.rig.quad):lerp(.74,.56,CAMV.ai||0)+.05*smooth(3,5.5,e.rig.sp);
     let hx=fov*asp,hy=fov;if(asp<1){hy=fov*1.18;hx=hy*asp}const rt=norm(cross(D,[0,1,0])),up=cross(rt,D);CAMV.hx=hx;CAMV.hy=hy;CAMV.up=up;CAMV.rt=rt;
     __cam={o,D,rt,up,hx,hy,near:CAMN,hide:CAMV.hide===e}}return 0};0`);
  const meshes = {};
  /* the arrays of a mesh, copied into this realm's typed arrays once */
  const arr = (name, expr) => meshes[name] || (meshes[name] = (() => { const o = E(expr), v = o.va; const u8 = new Uint8Array(v.vtx.buffer || v.vtx, v.vtx.byteOffset || 0, v.vtx.byteLength), b = u8.slice().buffer;
    return {f: new Float32Array(b), i8: new Int8Array(b), u8: new Uint8Array(b), mo: v.morph ? new Int16Array(v.morph.buffer.slice(v.morph.byteOffset, v.morph.byteOffset + v.morph.byteLength)) : null, idx: v.idx, n: u8.length / HUMV} })());
  const lin = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a))), smooth = (a, b, x) => { const t = lin(a, b, x); return t * t * (3 - 2 * t) };
  /* the vertex shader: skinned positions, and how far each vertex was pulled into a closing cap (0..1) */
  function skin(M, st, kind) {
    const N = M.n, P = new Float32Array(N * 3), K = new Float32Array(N), B = st.B, F = HUMV / 4;
    const mk = [st.fem, Math.max(st.b, 0), Math.max(-st.b, 0), st.mus];
    const cap = (bone, r) => { const o = bone * 16; return [0, 1, 2].map(a => B[o + a] * r[0] + B[o + 4 + a] * r[1] + B[o + 8 + a] * r[2] + B[o + 12 + a]) };
    const C = st.own ? st.own.map(q => q && cap(q[0], q[1])) : null;
    for (let i = 0; i < N; i++) {
      let x = M.f[i * F], y = M.f[i * F + 1], z = M.f[i * F + 2];
      if (M.mo && kind == 0) for (let k = 0; k < 4; k++) if (mk[k]) { const o = i * 15 + k * 3; x += M.mo[o] * mk[k] * 1e-4; y += M.mo[o + 1] * mk[k] * 1e-4; z += M.mo[o + 2] * mk[k] * 1e-4 }
      let X = 0, Y = 0, Z = 0, nk = 0; const L = [0, 0, 0, 0], q = i * HUMV;
      for (let k = 0; k < 4; k++) {
        const w = M.u8[q + 20 + k] / 255; if (!w) continue; const b = M.u8[q + 24 + k], o = b * 16;
        X += w * (B[o] * x + B[o + 4] * y + B[o + 8] * z + B[o + 12]); Y += w * (B[o + 1] * x + B[o + 5] * y + B[o + 9] * z + B[o + 13]); Z += w * (B[o + 2] * x + B[o + 6] * y + B[o + 10] * z + B[o + 14]);
        if (b == 3 || b == 4 || b == 17) nk += w;
        if (b >= 5 && b <= 7 || b >= 18 && b < 33) L[0] += w; else if (b >= 8 && b <= 10 || b >= 33) L[1] += w; else if (b >= 11 && b <= 13) L[2] += w; else if (b >= 14 && b <= 16) L[3] += w;
      }
      let k = 0;
      if (C && kind == 0) {
        const pull = (c, a) => { X += (c[0] - X) * a; Y += (c[1] - Y) * a; Z += (c[2] - Z) * a; k = Math.max(k, a) };
        if (C[0]) pull(C[0], smooth(st.nk[0], st.nk[1], nk));
        for (let j = 0; j < 4; j++) if (st.cut[j] > .5 && C[j + 1]) pull(C[j + 1], smooth(st.lk[0], st.lk[1], L[j]));
      }
      P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; K[i] = k;
    }
    return {P, K};
  }
  const hdw = (M, i) => { let h = 0; for (let k = 0; k < 4; k++) { const b = M.u8[i * HUMV + 24 + k], w = M.u8[i * HUMV + 20 + k] / 255; if (b == 4 || b == 17) h += w; else if (b == 3) h += .35 * w } return h };
  const COL = {skin: [205, 150, 120], jacket: [120, 60, 50], pants: [60, 75, 110], boots: [70, 52, 38], cap: [90, 45, 40], mon: [95, 75, 60], claw: [190, 175, 150], dark: [60, 25, 22], item: [150, 140, 120], back: [255, 0, 220]};
  /* draws one mesh into the picture */
  function draw(R, mesh, col, own) {
    const {P, tri, n} = mesh, c = R.cam, W = R.W, H = R.H, S = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const x = P[i * 3] - c.o[0], y = P[i * 3 + 1] - c.o[1], z = P[i * 3 + 2] - c.o[2];
      S[i * 4] = (x * c.rt[0] + y * c.rt[1] + z * c.rt[2]) / c.hx; S[i * 4 + 1] = (x * c.up[0] + y * c.up[1] + z * c.up[2]) / c.hy; S[i * 4 + 2] = x * c.D[0] + y * c.D[1] + z * c.D[2]; S[i * 4 + 3] = Math.hypot(x, y, z) }
    const nr = own && R.clampNear ? .002 : c.near;
    const poly = [];
    for (let t = 0; t < tri.length; t += 3) {
      const I = [tri[t], tri[t + 1], tri[t + 2]]; let inn = 0; for (const i of I) if (S[i * 4 + 2] > nr) inn++; if (!inn) continue;
      /* clip against the near plane (z > nr), as the card does */
      poly.length = 0;
      for (let k = 0; k < 3; k++) { const a = I[k] * 4, b = I[(k + 1) % 3] * 4, za = S[a + 2], zb = S[b + 2]; if (za > nr) poly.push([S[a], S[a + 1], za]); if (za > nr != zb > nr) { const u = (nr - za) / (zb - za); poly.push([S[a] + (S[b] - S[a]) * u, S[a + 1] + (S[b + 1] - S[a + 1]) * u, nr]) } }
      const Q = poly.map(p => [(p[0] / p[2] * .5 + .5) * W, (.5 - p[1] / p[2] * .5) * H, 1 / p[2]]);
      for (let k = 1; k + 1 < Q.length; k++) {
        const A = Q[0], B = Q[k], C = Q[k + 1];
        const d = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(d) < 1e-9) continue;
        const front = d < 0;   /* y down here: counter-clockwise on screen is negative */
        const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
        let cc = null;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + .5, py = y + .5, w1 = ((px - A[0]) * (C[1] - A[1]) - (py - A[1]) * (C[0] - A[0])) / d, w2 = ((B[0] - A[0]) * (py - A[1]) - (B[1] - A[1]) * (px - A[0])) / d, w0 = 1 - w1 - w2;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const iz = w0 * A[2] + w1 * B[2] + w2 * C[2], i = y * W + x; if (iz <= R.z[i]) continue;
          if (!cc) { const p = I.map(j => [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]), e1 = p[1].map((v, j) => v - p[0][j]), e2 = p[2].map((v, j) => v - p[0][j]); let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...nn) || 1, s = (nn[0] * .3 + nn[1] * .8 + nn[2] * .35) / l * (front ? 1 : -1); cc = [col(I), .35 + .65 * Math.max(0, .5 + .5 * s)] }
          R.z[i] = iz; const bk = own && !front && cc[0] !== COL.boots; /* (a boot's overlapping leather is drawn as leather) */ R.id[i] = own ? (bk ? 2 : 1) : 3; const q = bk ? COL.back : cc[0]; for (let j = 0; j < 3; j++) R.px[i * 3 + j] = q[j] * cc[1];
        }
      }
    }
  }
  /* a picture from where the player's eyes are now. raw=1: as it was before the neck was closed (to compare) */
  function look({W = 128, H = 80, items = true, lod = 1, raw = 0, cam = null} = {}) {
    const c = cam || JSON.parse(E(`JSON.stringify(__cam)`)), st = E(`(()=>{const e=G.me,A=e.ap||AP0;return{B:e.rig.B,mon:!!e.mon,fem:A.sx?1:0,b:A.b||0,mus:clamp(((A.str??2)-2)/3,-.6,1)*.7,cut:[...(e.cut||[0,0,0,0])],own:OWNB.caps,nk:OWNB.nk,lk:OWNB.lk,noH:!!e.fpv}})()`);
    const R = {W, H, cam: c, z: new Float32Array(W * H), id: new Uint8Array(W * H), px: new Uint8Array(W * H * 3), clampNear: st.noH && !raw};
    for (let i = 0; i < W * H; i++) { /* sky and ground, so the picture reads */ const y = 1 - (Math.floor(i / W) + .5) / H * 2, x = ((i % W) + .5) / W * 2 - 1, d = [0, 1, 2].map(j => c.D[j] + c.rt[j] * x * c.hx + c.up[j] * y * c.hy), g = d[1] < 0; let t = [150, 165, 175]; if (g) { const h = c.o[1] - (st.gy ?? (st.gy = E(`G.me.pos[1]`))), k = h / -d[1], u = Math.floor((c.o[0] + d[0] * k) * 2) + Math.floor((c.o[2] + d[2] * k) * 2); t = u & 1 ? [92, 98, 78] : [104, 110, 88] } R.px.set(t, i * 3) }
    if (!st.mon) {
      const M = arr('hum', 'HUM'), L = E(`HUM.lods[${lod}]`), {P, K} = skin(M, raw ? {...st, own: null} : st, 0);
      let tri = M.idx.subarray(L[0], L[0] + L[1]);
      /* before: the head was cut off where its weight passes .42, and the hole stayed open */
      if (raw) tri = tri.filter((v, i) => { const t = i - i % 3; let s = 0; for (let k = 0; k < 3; k++) s += hdw(M, tri[t + k]); return s / 3 < .42 });
      const F = HUMV, col = I => { const i = I[0], q = i * F, f = k => M.i8[q + 28 + k]; if (K[i] > .3) return COL.cap; if (f(2) > 0) return COL.boots; if (f(0) > 0) return COL.jacket; if (f(1) > 0) return COL.pants; return COL.skin };
      draw(R, {P, tri, n: M.n}, col, true);
      if (!st.noH) { const k = arr('kit' + E(`kitKey(G.me.ap)`), `kitLo(G.me.ap)`); const s = skin(k, st, 1); draw(R, {P: s.P, tri: k.idx, n: k.n}, () => COL.cap, true) }
    } else {
      const M = arr('mon', 'MS.mon'), s = skin(M, st, 2), col = m => I => { const t = m.u8[I[0] * HUMV + 16]; return t == 11 ? COL.claw : t == 12 ? COL.dark : COL.mon };
      draw(R, {P: s.P, tri: M.idx, n: M.n}, col(M), true);
      if (raw || !st.noH) { const h = arr('monH', 'MS.monH'), t = skin(h, st, 2); draw(R, {P: t.P, tri: h.idx, n: h.n}, col(h), true) }
    }
    if (items) for (const it of props()) draw(R, it, () => COL.item, false);
    /* what a player must never see */
    let back = 0, near = 0, own = 0, item = 0, mz = 0; for (let i = 0; i < W * H; i++) { const d = R.id[i]; if (d == 2) back++; if (d == 1 || d == 2) { own++; if (R.z[i] > mz) mz = R.z[i]; if (R.z[i] > 1 / c.near) near++ } if (d == 3) item++ }
    const T = W * H; return {R, back: back / T, near: near / T, own: own / T, item: item / T, min: mz ? 1 / mz : 9, W, H, rgb: Buffer.from(R.px)};
  }
  /* the things in your hands, with their real meshes */
  const IM = {};
  function props() {
    const ps = JSON.parse(E(`(()=>{const p=[];heldProps(G.me,p);return JSON.stringify(p.map(x=>({m:x.m,p:x.p,q:x.q,s:x.s||1})))})()`)), o = [];
    for (const p of ps) {
      if (!(p.m in IM)) { const s = E(`(()=>{const f={torch:'torchMesh',flash:'flashMesh',knife:'knifeMesh',hatchet:'hatchetMesh',machete:'macheteMesh',spear:'spearMesh',bat:'batMesh',shovel:'shovelMesh',sledge:'sledgeMesh',pan:'panMesh',rifle:'rifleMesh',axe:'axeMesh',fork:'forkMesh',shotgun:'shotgunMesh',revolver:'revolverMesh',bar:'barMesh',club:'clubMesh',stick:'clubMesh'}['${p.m}'];if(!f)return null;const m=eval(f)();return{v:Float32Array.from(m.v),i:Uint32Array.from(m.i)}})()`); IM[p.m] = s && {v: s.v, i: s.i} }
      const m = IM[p.m]; if (!m) continue; const n = m.v.length / 12, P = new Float32Array(n * 3), [qx, qy, qz, qw] = p.q, s = Array.isArray(p.s) ? p.s : [p.s, p.s, p.s];
      for (let i = 0; i < n; i++) { const x = m.v[i * 12] * s[0], y = m.v[i * 12 + 1] * s[1], z = m.v[i * 12 + 2] * s[2], a = 2 * (qy * z - qz * y), b = 2 * (qz * x - qx * z), d = 2 * (qx * y - qy * x); P[i * 3] = x + qw * a + qy * d - qz * b + p.p[0]; P[i * 3 + 1] = y + qw * b + qz * a - qx * d + p.p[1]; P[i * 3 + 2] = z + qw * d + qx * b - qy * a + p.p[2] }
      o.push({P, tri: m.i, n});
    }
    return o;
  }
  /* back to standing in the open, holding k (sl: 'tool' or 'lt'), looking a new way */
  const reset = (k = null, sl = 'tool') => E(`(()=>{const m=G.me;for(const o of G.ents)if(o!==m){o.ai=null;o.anim=null;o.vic=null;if(alive(o))setState(o,'ok');o.pos=[__O[0]+90+o.id*3,0,__O[1]+90];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}WB.fake=null;setState(m,'ok');m.rig.rag=null;m.anim=null;m.cd=0;m.use=null;m.act=null;m.vel=[0,0,0];m.life=maxLife(m);m.dz=0;m.daze=0;m.fallK=null;m.vic=null;m.by=null;m.seat=0;m.tree=null;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;m.ground=true;IN.yaw=0;IN.pitch=-.05;IN.d={};IN.e={};IN.st=0;IN.cr=0;IN.rmb=0;IN.thw=0;INM.prone=0;INM.st=0;INM.taps=[];INM.aim=0;m.prone=m.crouch=false;m.pr0=false;m.gdn=0;m.getup=0;FPV.lk=0;m.en=100;
    if(!m.mon){m.lt=null;m.tool=null;m.limb=[1,1,1,1];m.wound=[0,0,0,0];m.brk=[0,0,0,0];m.cut=[0,0,0,0];m.gore=0;${k ? (sl == 'lt' ? `m.lt={id:G.nid++,k:'${k}',fuel:300,lit:1};` : `m.tool={id:G.nid++,k:'${k}',ammo:GUN['${k}']?2:undefined};`) : ''}refreshHold(m)}
    m.rig.first=1;CAMV.y=null;CAMV.bp=null;CAMV.ho=null;CAMV.fk=null;CAMV.ep=null;return 0})()`);
  /* a new person with this build, made the way the game makes one (a living body never changes its build) */
  const build = ap => E(`(()=>{const o=G.me,n=mkHunter({id:o.id,own:o.own,name:o.name,ap:{...o.ap,${ap}}});refreshHold(n);G.ents[G.ents.indexOf(o)]=n;G.me=n;return 0})()`);
  return {...g, E, ev: E, look, build, reset, frame: (n = 1, asp = 1.6) => E(`__fr(${n},${asp})`), run: s => E(`(()=>{${s};return 0})()`)};
}

/* a picture file from the drawn pixels (several side by side) */
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
const crc = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 };
export function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const ch = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
}
/* pictures in rows of cols, w x h each */
export function sheet(ims, cols) {
  const {W, H} = ims[0], rows = Math.ceil(ims.length / cols), g = 3, TW = cols * (W + g), TH = rows * (H + g), out = Buffer.alloc(TW * TH * 3);
  ims.forEach((m, k) => { const ox = k % cols * (W + g), oy = Math.floor(k / cols) * (H + g); for (let y = 0; y < H; y++) m.rgb.copy(out, ((oy + y) * TW + ox) * 3, y * W * 3, (y + 1) * W * 3) });
  return png(TW, TH, out);
}
