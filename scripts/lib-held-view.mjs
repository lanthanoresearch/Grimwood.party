// Seeing and checking what people hold, without a browser: the game's own body mesh (assets/models/human.bin, skinned
// by the rig's bones, as the shader does) and the item's own mesh, drawn by a small software renderer, and tests of
// where the item goes through the body. Used by probe-carry.mjs (pictures) and test-carry.mjs (numbers).
import {readFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync} from 'node:zlib';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- maths ---------- */
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
export const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)) };

/* ---------- PNG ---------- */
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
const crc = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 };
export function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const ch = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
}
/* pictures of one size side by side, rows of them */
export function sheet(rows, w, h) {
  const W = w * Math.max(...rows.map(r => r.length)), H = h * rows.length, o = Buffer.alloc(W * H * 3);
  rows.forEach((r, j) => r.forEach((p, i) => { for (let y = 0; y < h; y++) p.copy(o, ((j * h + y) * W + i * w) * 3, y * w * 3, (y + 1) * w * 3) }));
  return png(W, H, o);
}

/* ---------- the body ---------- */
const HV = 44;
export function loadBody() {
  const b = readFileSync(join(root, 'assets/models/human.bin')), hl = b.readUInt32LE(4), H = JSON.parse(b.subarray(8, 8 + hl).toString());
  let o = 8 + hl; const nv = H.nv, V = b.subarray(o, o + nv * HV); o += nv * HV;
  const M = b.subarray(o, o + nv * 30); o += nv * 30;
  const nl = (H.lods[1] || H.lods[0]), idx = new Uint16Array(nl[1]); for (let i = 0; i < nl[1]; i++) idx[i] = b.readUInt16LE(o + (nl[0] + i) * 2);
  return {nv, V, M, idx, used: [...new Set(idx)], unit: H.morphUnit || H.fieldUnit};
}
/* skinned by the rig's bones B (48 matrices, or 18): {p, n: Float32Array xyz per vertex, bone: the strongest bone} */
export function skin(body, B) {
  const p = new Float32Array(body.nv * 3), n = new Float32Array(body.nv * 3), bone = new Uint8Array(body.nv), nb = B.length / 16;
  for (const i of body.used) {
    const o = i * HV, x = body.V.readFloatLE(o), y = body.V.readFloatLE(o + 4), z = body.V.readFloatLE(o + 8), nx = body.V.readInt8(o + 12), ny = body.V.readInt8(o + 13), nz = body.V.readInt8(o + 14);
    let bw = -1;
    for (let k = 0; k < 4; k++) {
      const w = body.V[o + 20 + k] / 255; if (!w) continue; let j = body.V[o + 24 + k]; if (j >= nb) j = j < 33 ? 7 : 10; const m = j * 16;
      if (w > bw) { bw = w; bone[i] = j }
      for (let r = 0; r < 3; r++) { p[i * 3 + r] += w * (B[m + r] * x + B[m + 4 + r] * y + B[m + 8 + r] * z + B[m + 12 + r]); n[i * 3 + r] += w * (B[m + r] * nx + B[m + 4 + r] * ny + B[m + 8 + r] * nz) }
    }
  }
  return {p, n, bone};
}
/* how deep a point is inside the body (metres, 0 outside), by the nearest skin and which side of it the point is on;
   skip(bone): parts that may touch the thing (the hands that hold it) */
export function depthIn(body, S, pt, skip = () => false) {
  let best = 1e9, bi = -1;
  for (const i of body.used) { if (skip(S.bone[i])) continue; const dx = pt[0] - S.p[i * 3], dy = pt[1] - S.p[i * 3 + 1], dz = pt[2] - S.p[i * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < best) { best = d; bi = i } }
  const v = [pt[0] - S.p[bi * 3], pt[1] - S.p[bi * 3 + 1], pt[2] - S.p[bi * 3 + 2]], s = v[0] * S.n[bi * 3] + v[1] * S.n[bi * 3 + 1] + v[2] * S.n[bi * 3 + 2];
  /* the nearest skin says inside: made sure by how much of the skin surrounds the point (a sharp edge far off can lie) */
  let inn = s < 0 && best < .04;
  if (inn) {
    let W = 0; const V = i => [S.p[i * 3] - pt[0], S.p[i * 3 + 1] - pt[1], S.p[i * 3 + 2] - pt[2]];
    for (let t = 0; t < body.idx.length; t += 3) { const a = V(body.idx[t]), b = V(body.idx[t + 1]), c = V(body.idx[t + 2]), A = len(a), B = len(b), C = len(c); W += 2 * Math.atan2(dot(a, cross(b, c)), A * B * C + dot(a, b) * C + dot(b, c) * A + dot(c, a) * B) }
    inn = Math.abs(W) > 2 * Math.PI;
  }
  return {d: inn ? Math.sqrt(best) : 0, gap: Math.sqrt(best), bone: S.bone[bi], i: bi};
}

/* ---------- drawing ---------- */
const COL = l => l == 1 || l == 11 ? [150, 100, 58] : l == 20 ? [150, 150, 150] : l == 21 || l == 22 || l == 24 ? [48, 46, 46] : l == 23 ? [170, 135, 90] : l == 25 ? [225, 225, 215] : l == 26 ? [80, 84, 96] : l == 29 ? [215, 190, 145] : l == 30 ? [150, 60, 30] : [170, 170, 170];
/* v: {w, h, eye, D (view direction), up, hx, hy (perspective, tan of the half angles)} or {..., c (centre), span (metres across)} */
export function draw(body, S, items, v, hide = () => false) {
  const {w, h} = v, img = Buffer.alloc(w * h * 3), zb = new Float32Array(w * h).fill(1e9);
  const F = norm(v.D), R = norm(cross(F, v.up || [0, 1, 0])), U = cross(R, F), o = v.eye || v.c, sc = w / (v.span || 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 3; img[i] = 30 + 22 * y / h; img[i + 1] = 36 + 22 * y / h; img[i + 2] = 44 + 16 * y / h }
  const P = p => { const q = sub(p, o), z = dot(q, F), x = dot(q, R), y = dot(q, U); return v.eye ? [w / 2 * (1 + x / (z * v.hx)), h / 2 * (1 - y / (z * v.hy)), z] : [w / 2 + x * sc, h / 2 - y * sc, z] };
  const Lt = norm(add(add(mul(F, -.7), mul(U, .75)), mul(R, -.45)));
  const tri = (a, b, c, col, nrm) => {
    const A = P(a), B = P(b), C = P(c); if (v.eye && (A[2] < .06 || B[2] < .06 || C[2] < .06)) return;
    let n = nrm || norm(cross(sub(b, a), sub(c, a))); if (dot(n, F) > 0) n = mul(n, -1);
    const k = .28 + .72 * Math.max(0, dot(n, Lt)), d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(d) < 1e-9) return;
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const p = ((B[1] - C[1]) * (x + .5 - C[0]) + (C[0] - B[0]) * (y + .5 - C[1])) / d, q = ((C[1] - A[1]) * (x + .5 - C[0]) + (A[0] - C[0]) * (y + .5 - C[1])) / d, r = 1 - p - q;
      if (p < -.001 || q < -.001 || r < -.001) continue; const z = p * A[2] + q * B[2] + r * C[2], i = y * w + x; if (z >= zb[i]) continue;
      zb[i] = z; img[i * 3] = Math.min(255, col[0] * k); img[i * 3 + 1] = Math.min(255, col[1] * k); img[i * 3 + 2] = Math.min(255, col[2] * k);
    }
  };
  /* clothes by bone: trousers, a jacket, bare hands and head */
  const g = i => [S.p[i * 3], S.p[i * 3 + 1], S.p[i * 3 + 2]], cb = b => b == 4 || b == 3 || b == 7 || b == 10 || b >= 17 ? [205, 160, 130] : b == 0 || b == 11 || b == 12 || b == 14 || b == 15 ? [70, 78, 98] : b == 13 || b == 16 ? [60, 48, 40] : [112, 120, 92];
  for (let t = 0; t < body.idx.length; t += 3) { const a = body.idx[t], b = body.idx[t + 1], c = body.idx[t + 2]; if (hide(S.bone[a])) continue; tri(g(a), g(b), g(c), cb(S.bone[a])) }
  for (const it of items) for (let t = 0; t < it.i.length; t += 3) { const q = k => it.w[it.i[t + k]]; tri(q(0), q(1), q(2), COL(Math.round(it.v[it.i[t] * 12 + 10]))) }
  return img;
}
/* an item's own vertices in the world */
export const placeItem = it => { const w = []; for (let o = 0; o < it.v.length; o += 12) w.push(add(qrot(it.q, [it.v[o] * it.s[0], it.v[o + 1] * it.s[1], it.v[o + 2] * it.s[2]]), it.p)); return {...it, w} };

/* ---------- the game side: one person alone, holding k (and a light), at height lv ---------- */
export const MESHES = `{knife:knifeMesh,hatchet:hatchetMesh,machete:macheteMesh,spear:spearMesh,bat:batMesh,shovel:shovelMesh,sledge:sledgeMesh,pan:panMesh,rifle:rifleMesh,axe:axeMesh,fork:forkMesh,shotgun:shotgunMesh,revolver:revolverMesh,bar:barMesh,stick:clubMesh,torch:torchMesh,flash:flashMesh,rock1:()=>{const m=new Mesh();m.tube([[0,0,-.85],[0,0,-.4],[0,0,.4],[0,0,.85]],[.4,.85,.85,.4],8,20,{cap:20});return m},tq:()=>{const m=new Mesh();m.tube([[-.05,0,0],[.05,0,0]],[.03,.03],8,24,{cap:24});return m}}`;
export const KINDS = ['shotgun', 'rifle', 'revolver', 'fork', 'spear', 'axe', 'shovel', 'sledge', 'bat', 'bar', 'stick', 'knife', 'machete', 'hatchet', 'pan', 'rock', 'tq'];
/* alone on flat ground: everyone else far away and without a mind */
export const ALONE = `window.__NOPOST=1;(()=>{const m=G.me;for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[m.pos[0]+80+o.id*3,0,m.pos[2]+80];o.pos[1]=terrainH(o.pos[0],o.pos[2])}return 0})()`;
export const HOLD = (k, lv, o = {}) => `(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.aq=0;m.act=null;m.use=null;m.en=100;m.life=maxLife(m);m.bal=0;m.stum=0;m.vel=[0,0,0];m.yaw=m.look=0;m.pitch=0;IN.yaw=0;IN.pitch=0;IN.d={};IN.e={};IN.rmb=0;IN.thw=0;IN.st=INM.st=0;INM.taps=[];INM.prone=${o.crouch == 2 ? 1 : 0};IN.d.crouch=${o.crouch == 1 ? 1 : 0};m.getup=m.gdn=0;S.fp=${o.fp ? 'true' : 'false'};CAMV.hide=null;m.fpv=${o.fp ? 1 : 0};m.limb=[1,1,1,1];
  m.lt=${o.light ? `{id:G.nid++,k:'${o.light}',fuel:200,lit:1}` : 'null'};m.tool=${k ? `{id:G.nid++,k:'${k}',ammo:${o.ammo ? 2 : 0},dry:1}` : 'null'};refreshHold(m);
  carryNight();CQ.lv={};${k ? `CQ.lv['${k}']=${lv};` : ''}${o.light ? `CQ.lv['${o.light}']=${o.ltLv ?? 1};` : ''}return 0})()`;
/* the state to draw or measure, as JSON */
export const STATE = `(()=>{const m=G.me,W=m.rig.w,J={};for(const q in W)if(Array.isArray(W[q])&&W[q].length==3&&typeof W[q][0]=='number')J[q]=W[q];const p=[];heldProps(m,p);const M=${MESHES};
  return JSON.stringify({J,B:Array.from(m.rig.B),yaw:m.yaw,pos:m.pos,gr:(()=>{const[x,,z]=m.pos;return[(terrainH(x+.7,z)-terrainH(x-.7,z))/1.4,(terrainH(x,z+.7)-terrainH(x,z-.7))/1.4]})(),vel:m.vel,off:m.tool?carryOff(m.rig,m,m.tool.k):0,free:m.rig.cyFr||0,two:(m.hold||[]).some(h=>h&&h.r=="off")?1:0,hold:m.hold,its:p.filter(x=>M[x.m]).map(x=>{const ms=M[x.m]();return{m:x.m,v:Array.from(ms.v),i:ms.i,p:x.p,q:x.q,s:x.s||[1,1,1]}})})})()`;
/* how the thing sits: {deep: the deepest any of it goes into the body (the hands and sleeves that hold it aside), where,
   off: how far the second palm is from the handle's middle, right: the same for the holding palm} */
export function fit(body, st) {
  const S = skin(body, st.B), it = st.its.map(placeItem)[0]; if (!it) return null;
  const J = st.J, hR = J.haR, ax = norm(qrot(it.q, it.m == 'torch' ? [0, 1, 0] : [0, 0, 1])), hand = b => b == 7 || b == 10 || b >= 17;
  const line = p => { const d = sub(p, it.p); return len(sub(d, mul(ax, dot(d, ax)))) };
  let deep = 0, at = '';
  const n = it.w.length, st1 = Math.max(1, Math.floor(n / 260));
  for (let i = 0; i < n; i += st1) {
    const p = it.w[i]; if (len(sub(p, hR)) < .13 || !st.free && st.two && len(sub(p, J.haL)) < .11) continue;
    /* in a hand is where it belongs: what counts is the rest of the body */
    const r = depthIn(body, S, p); if (!hand(r.bone) && r.d > deep) { deep = r.d; at = r.bone + '@' + dot(sub(p, it.p), ax).toFixed(2) }
  }
  return {deep, at, right: line(hR), off: st.two && !(st.free > .5) ? line(J.haL) : 0, tip: Math.min(...it.w.map(p => p[1] - st.gr[0] * (p[0] - st.pos[0]) - st.gr[1] * (p[2] - st.pos[2]))) - st.pos[1]};
}
