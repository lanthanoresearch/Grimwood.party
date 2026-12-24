// What people wear, measured: every piece of a look (body, coat, scarf, hat, hood, face cloth, mask, glasses, hair, beard) as
// its own mesh, posed as the game poses it, and how far one piece comes through another. Node only, no browser.
// Used by test-wear-clash.mjs (numbers) and wear-pics.mjs (quick pictures).
import {bootNode} from './lib-node-game.mjs';
import {skin, hangOf} from './lib-body-raster.mjs';
import {LOOK_JS, BODIES, apOf, morphW} from './lib-cloth.mjs';

/* poses made by the rig alone on flat empty ground (as the studio does it): no night, a few seconds */
const POSE_JS = `for(const f of ['terrainH=()=>0','groundH=()=>0','baseH=()=>0','treesNear=()=>[]','propsAt=()=>[]','branchesNear=()=>[]','waterAt=()=>null','collide=p=>p','terrainN=()=>[0,1,0]'])try{eval(f)}catch(x){}
Object.assign(G,{t:10,ents:[],items:[],dirty:new Map(),nid:100,phase:'menu',setup:null});
window.__pose=(ap,pre,each,n)=>{const e=mkHunter0({id:2,ap,name:'R'});e.lt=null;e.tool=null;e.pos=[0,0,0];e.vel=[0,0,0];e.yaw=e.look=0;e.pitch=-.04;G.ents=[e];G.me=e;eval(pre||'');refreshHold(e);
  for(let i=0;i<n;i++){G.t+=1/30;if(each)eval(each);e.rig.update(e,1/30,()=>0)}return Float32Array.from(e.rig.B)};0`;
export const POSES = {
  stand: ['', '', 24], lookdown: ['e.pitch=-1.2', '', 30], lookup: ['e.pitch=1.1', '', 30], side: ['e.look=1.1;e.pitch=-.2', '', 30],
  run: ['e.vel=[0,0,5.4]', 'e.pos[2]+=5.4/30', 40], crouch: ['e.st=1;e.crouch=1', '', 40], crawl: ['e.st=2;e.prone=true;e.vel=[0,0,.6]', 'e.pos[2]+=.02', 60],
  light: ['e.lt={id:5,k:"torch",fuel:99,lit:1};', '', 40],
};

export async function wearLab({quality = 'low'} = {}) {
  const g = await bootNode({bare: true, quality});
  await g.E('window.__FIT=1;0'); await g.E(LOOK_JS); await g.E(POSE_JS);
  /* the hair's cards are kept as they are handed to the graphics card */
  await g.E(`{const c0=cardVAO;cardVAO=(b,i)=>{window.__card={b:new Uint8Array(b.slice?b.slice(0):b),i:i.slice()};return c0(b,i)}};hairTexture=()=>{};
    window.__hair=A=>{const L=hairLook(A);if(L.hs<2&&!L.bd)return null;window.__card=null;HAIRC_.done.delete(L.key);const o=furSkin;furSkin=()=>({va:null,n:0});try{hairFor(A)}finally{furSkin=o}return window.__card};
    window.__keep={};
    /* the coat, the hat and the cut body of one look are the same for many looks */
    window.__lookK=(ap,fine=1)=>{const k=[outfitKey(ap),kitKey(ap),hasHeadKit(ap)?1:0,fine].join('|');let L=__keep[k];if(!L)L=__keep[k]=__look(ap,fine);return L};0`);
  const HU = await g.E('({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,idx:HUM.cpu.idx,lods:HUM.lods,FCz:FC.z,FCy:FC.y,F:HUMF,NECK:HUMNECK})'), HG = await g.E('({H:HANG,J:HJ,hand:[handEnd("L"),handEnd("R")]})');
  const poseC = new Map();
  const lab = {
    g, HU,
    /* a legal look on a body (what the game itself would make of it) */
    ap: (B, A) => apOf(g, B, {hat: 0, f: 0, ol: 0, sc: 0, hair: 1, beard: 0, ...A}),
    async pose(name, ap) {
      const k = name + [ap.h, ap.b, ap.sx, ap.str].join(); if (poseC.has(k)) return poseC.get(k);
      const [pre, each, n] = POSES[name], B = await g.E(`__pose(${JSON.stringify(ap)},${JSON.stringify(pre)},${JSON.stringify(each)},${n})`); poseC.set(k, B); return B;
    },
    /* the pieces of a look at rest (far: as drawn beyond a few metres): [{n: which, u8, mor, ix, two: sheet seen from both sides}] */
    async pieces(ap, {raw = false, far = false} = {}) {
      const J = JSON.stringify(ap), L = await g.E(`__lookK(${J},${far ? 0 : 1})`), H = await g.E(`__hair(${J})`), P = [];
      const split = (m, what) => { const by = {}; for (let t = 0; t < m.idx.length; t += 3) { const w = what(m.u8, m.idx[t]); (by[w] = by[w] || []).push(m.idx[t], m.idx[t + 1], m.idx[t + 2]) } for (const w in by) P.push({n: w, u8: m.u8, mor: m.mor, ix: Uint32Array.from(by[w])}) };
      const [i0, ni] = (L.c ? L.lods : HU.lods)[far ? 2 : 1]; P.push({n: 'body', u8: HU.u8, mor: HU.mor, ix: Uint32Array.from((L.c ? L.c.ix : HU.idx).subarray(i0, i0 + ni)), cov: L.c && L.c.V, lods: 1});
      if (L.o) split(L.o, (u, v) => { const m = u[v * 44 + 16]; return m == 22 || m == 23 ? 'scarf' : m == 17 && u[v * 44 + 18] > 0 && u[v * 44 + 41] + u[v * 44 + 40] > 0 ? 'strips' : 'coat' });
      if (L.k) split(L.k, (u, v) => { const m = u[v * 44 + 16], y = new DataView(u.buffer, u.byteOffset).getFloat32(v * 44 + 4, true);
        return m == 1 ? 'hood' : [5, 6].includes(m) || m == 9 && ap.hat == 4 || m >= 50 ? 'hat' : m == 25 || m == 26 || m == 27 ? 'cloth' : (m == 11 || m == 12) && [5, 6, 8].includes(ap.f) && y < 1.735 ? 'glasses' : ap.f == 2 || ap.f == 3 || ap.f == 7 ? (ap.hat && y > 1.742 && ![12, 13, 14].includes(m) ? 'hat' : 'mask') : 'hat' });
      if (H) {
        const n = H.b.length / 36, u8 = new Uint8Array(n * 44); for (let v = 0; v < n; v++) { u8.set(H.b.subarray(v * 36, v * 36 + 28), v * 44); u8[v * 44 + 28] = 0; for (let k = 28; k < 44; k++) u8[v * 44 + k] = 0 }
        const M = {u8, mor: null, idx: H.i}; split(M, (u, v) => u[v * 44 + 16] == 21 ? 'beard' : 'hair');
      }
      /* what of a hat or a mask lies inside the head only closes its shape: it is never seen, and covers nothing */
      for (const p of P) if (['hat', 'mask', 'hood'].includes(p.n)) p.ix = lab.outside(p);
      return raw ? {P, L} : P;
    },
    outside(p) {
      const head = lab.bare || (lab.bare = (() => { const n = HU.n, f = new Float32Array(HU.u8.buffer, HU.u8.byteOffset, n * 11), P = new Float32Array(n * 3), N = new Float32Array(n * 3), i8 = new Int8Array(HU.u8.buffer, HU.u8.byteOffset, n * 44), ix = [], [a, m] = HU.lods[1];
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = f[i * 11 + k]; N[i * 3 + k] = i8[i * 44 + 12 + k] } for (let t = a; t < a + m; t += 3) if (P[HU.idx[t] * 3 + 1] > 1.45) ix.push(HU.idx[t], HU.idx[t + 1], HU.idx[t + 2]); return new Tris({P, N, ix}) })());
      const f = new Float32Array(p.u8.buffer, p.u8.byteOffset, p.u8.length >> 2), out = [];
      for (let t = 0; t < p.ix.length; t += 3) { const q = [0, 1, 2].map(k => (f[p.ix[t] * 11 + k] + f[p.ix[t + 1] * 11 + k] + f[p.ix[t + 2] * 11 + k]) / 3), up = Math.max(0, q[1] - HU.FCy), l = Math.hypot(q[0], up, q[2] - HU.FCz) || 1; if (!head.hit(q, [q[0] / l, up / l, (q[2] - HU.FCz) / l], .08)) out.push(p.ix[t], p.ix[t + 1], p.ix[t + 2]) }
      return Uint32Array.from(out);
    },
    /* which way is out, for each vertex, at rest: from the axis of the head for what is on it, else the way it faces */
    outward(p) {
      if (p.out) return p.out; const n = p.u8.length / 44, f = new Float32Array(p.u8.buffer, p.u8.byteOffset, n * 11), i8 = new Int8Array(p.u8.buffer, p.u8.byteOffset, n * 44), u8 = Uint8Array.from(p.u8), o8 = new Int8Array(u8.buffer);
      for (let i = 0; i < n; i++) {
        const y = f[i * 11 + 1], x = f[i * 11], z = f[i * 11 + 2] - HU.FCz; if (y < 1.5 && p.n != 'beard' && p.n != 'hair' && p.n != 'cloth') continue;
        const l = Math.hypot(x, y > HU.FCy ? y - HU.FCy : 0, z) || 1; o8[i * 44 + 12] = x / l * 127; o8[i * 44 + 13] = y > HU.FCy ? (y - HU.FCy) / l * 127 : 0; o8[i * 44 + 14] = z / l * 127;
      } void i8;
      return p.out = u8;
    },
    /* a piece in a pose: P positions, N the way it faces, O the way out */
    async posed(ps, B, ap, bre = 0) {
      const mw = {...await morphW(g, ap), bre}, W0 = {w: [0, 0, 0, 0, 0]}, hang = hangOf(HG, null);
      return ps.map(p => {
        const n = p.u8.length / 44, m = {u8: p.u8, mor: p.mor, n, lods: p.lods}, w = p.n == 'hair' || p.n == 'beard' ? W0 : mw; let tuck = null;
        if (p.cov) { tuck = new Float32Array(n); for (let i = 0; i < n; i++) tuck[i] = p.cov[i * 4] / 255 * .04 }
        const h = p.n == 'coat' || p.n == 'scarf' || p.n == 'strips' ? hang : null, {P, N} = skin(m, B, w, tuck, h), O = skin({...m, u8: lab.outward(p)}, B, w, null, null).N; return {...p, P, N, O};
      });
    },
    close: () => g.close(),
  };
  return lab;
}
export {BODIES};

/* a grid over triangles, to ask what a short ray meets */
export class Tris {
  constructor(p, c = .012) {
    this.p = p; this.c = c; const g = this.g = new Map(), {P, ix} = p;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, d = ix[t + 2] * 3, lo = [0, 1, 2].map(k => Math.floor(Math.min(P[a + k], P[b + k], P[d + k]) / c)), hi = [0, 1, 2].map(k => Math.floor(Math.max(P[a + k], P[b + k], P[d + k]) / c));
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = (x + 512) * 1048576 + (y + 512) * 1024 + z + 512; let L = g.get(k); if (!L) g.set(k, L = []); L.push(t) }
    }
  }
  /* the nearest hit from o along unit d within far whose surface faces along want*d (want 0: any): [t, triangle] or null */
  hit(o, d, far, want = 0, min = 1e-4) {
    const {c, g} = this, {P, N, ix} = this.p; let best = null, last = null;
    for (let s = 0; s <= far + c; s += c * .5) {
      const q = Math.min(s, far), k = (Math.floor((o[0] + d[0] * q) / c) + 512) * 1048576 + (Math.floor((o[1] + d[1] * q) / c) + 512) * 1024 + Math.floor((o[2] + d[2] * q) / c) + 512; if (k == last) continue; last = k;
      const L = g.get(k); if (!L) continue;
      for (const t of L) {
        const a = ix[t] * 3, b = ix[t + 1] * 3, e = ix[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[a], vy = P[e + 1] - P[a + 1], vz = P[e + 2] - P[a + 2];
        const hx = d[1] * vz - d[2] * vy, hy = d[2] * vx - d[0] * vz, hz = d[0] * vy - d[1] * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-14) continue;
        const sx = o[0] - P[a], sy = o[1] - P[a + 1], sz = o[2] - P[a + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue;
        const w = (vx * qx + vy * qy + vz * qz) / det; if (w < min || w > far || best && w >= best[0]) continue;
        if (want) { const n = [0, 1, 2].map(k => N[a + k] + N[b + k] + N[e + k]); if (want * (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) < .3) continue }
        best = [w, t];
      }
      if (best && best[0] < s - c) break;
    }
    return best;
  }
}
/* who is worn over whom, inside first. Two in one list: either may be outside, but not both in turn */
export const OVER = {
  hat: ['body', 'hair', 'beard', 'cloth', 'mask', 'glasses'], hood: ['body', 'hair', 'beard', 'cloth', 'mask', 'glasses'],
  cloth: ['body', 'beard', 'glasses'], mask: ['body', 'beard', 'hair'], scarf: ['body', 'coat', 'hood', 'cloth'], coat: ['body'],
};
export const EITHER = [['coat', 'hood'], ['coat', 'cloth'], ['coat', 'mask'], ['scarf', 'mask'], ['scarf', 'beard'], ['hair', 'cloth'], ['coat', 'hat'], ['scarf', 'hat']];
/* how much of piece X that can be seen stands out through piece Y, which lies under it there: {area cm2, deep mm, at} */
export function through(X, Y, all, {far = .035, least = .0025} = {}) {
  const T = Y.T || (Y.T = new Tris(Y)), {P, O, N, ix} = X, step = X.n == 'hair' || X.n == 'beard' ? 9 : ix.length > 60000 ? 9 : 3, hits = []; let area = 0;
  const box = Y.box || (Y.box = (() => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const i of Y.ix) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], Y.P[i * 3 + k]); hi[k] = Math.max(hi[k], Y.P[i * 3 + k]) } return [lo, hi] })());
  for (let t = 0; t < ix.length; t += step) {
    const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, p = [0, 1, 2].map(k => (P[a + k] + P[b + k] + P[c + k]) / 3); if (p.some((v, k) => v < box[0][k] - far || v > box[1][k] + far)) continue;
    if (X.cov && Math.min(X.cov[ix[t] * 4 + 1], X.cov[ix[t + 1] * 4 + 1], X.cov[ix[t + 2] * 4 + 1]) < 40) continue;   // of the body only what is meant to be covered
    let d = [0, 1, 2].map(k => O[a + k] + O[b + k] + O[c + k]); const l = Math.hypot(...d) || 1; d = d.map(v => v / l);
    if (X.n != 'hair' && X.n != 'beard') { let s = 0; for (let k = 0; k < 3; k++) s += (N[a + k] + N[b + k] + N[c + k]) * d[k]; if (s < .3) continue }   // its inside is not what is seen
    const h = T.hit(p, d.map(v => -v), far, -1); if (!h || h[0] < least) continue;
    const q = p.map((v, k) => v + d[k] * .002); let hid = false; for (const Z of all) if (Z.n != 'hair' && Z.n != 'beard' && Z.n != 'strips' && (Z.T || (Z.T = new Tris(Z))).hit(q, d, .09, 0, .001)) { hid = true; break } if (hid) continue;
    const u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]), ar = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2 * 1e4 * step / 3;
    area += ar; hits.push([h[0], ar, p]);
  }
  if (!hits.length) return {area: 0, deep: 0};
  hits.sort((a, b) => b[0] - a[0]); let s = 0, m = hits[0]; for (const h of hits) { s += h[1]; m = h; if (s > .15 || s > area * .1) break }   // (the depth a patch of 15 square millimetres reaches: one stray corner is nothing)
  return {area, deep: m[0] * 1000, at: m[2]};
}
