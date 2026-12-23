/* Looks at the wild animals without a browser: poses them with the game's own rig and draws contact sheets in software.
     node scripts/wildlife/view.mjs out.png kind action view frames cols size [lod] [buck|fawn]
   action: rest stand walk trot run bolt graze stare turn; view: side front back quarter top head
   Frames follow the animal (the ground marks show how far it moved: a foot that slides shows against them). */
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import { wildLib } from './lib.mjs';
const L = wildLib(), { norm, sub, add, mul, dot, cross, WildRig, WILD_SP } = L;
const [out, kind = 'deer', act = 'stand', view = 'side', nf = 1, cols = 1, size = 420, lod = 0, sex = ''] = process.argv.slice(2);
const buf = fs.readFileSync(process.env.BIN || new URL('../../assets/models/wild.bin', import.meta.url)), jl = buf.readUInt32LE(0), J = JSON.parse(buf.subarray(4, 4 + jl)), D0 = 4 + jl;
const part = i => { const [vo, vn, io, n] = J.parts[i], V = [], I = []; for (let k = 0; k < vn; k++) { const o = D0 + vo + k * 28; V.push({ p: [0, 4, 8].map(q => buf.readFloatLE(o + q)), n: [12, 13, 14].map(q => buf.readInt8(o + q) / 127), ao: buf.readInt8(o + 15) / 127, c: [16, 17, 18].map(q => (buf.readUInt8(o + q) / 255) ** 2), f: buf.readUInt8(o + 19) / 255, b: [0, 1, 2, 3].map(q => [buf.readUInt8(o + 20 + q), buf.readUInt8(o + 24 + q) / 255]) }) } for (let k = 0; k < n; k++) I.push(buf.readUInt16LE(D0 + io + k * 2)); return { V, I } };
const kd = J.kinds[kind], parts = [part(kd.lod[+lod])]; if (sex == 'buck' && kd.ant) parts.push(part(kd.ant[+lod ? 1 : 0]));
const o = sex == 'buck' ? { sc: 1.08, big: BIG('buck') } : sex == 'fawn' ? { sc: .66, leg: 1.1, big: BIG('fawn') } : {};
function BIG(k) { return k == 'buck' ? { 3: [1.35, 1, 1.18], 4: [1.28, 1, 1.14] } : { 3: [.9, .86, .9], 4: [.95, .84, .95], 5: [1.16, 1.06, 1.16], 7: [1.1, 1.1, 1.1], 8: [1.1, 1.1, 1.1] } }
if (kind == 'owl') WILD_SP.owl = { nk: [[0, .32, 0]] };
const rig = kind == 'owl' ? { B: new Float32Array(360) } : new WildRig(kind, o), S = +size, W = S, H = Math.round(S * (view == 'side' ? .82 : 1)), N = +nf, k = WILD_SP[kind].nk[0][1] / .8 * (o.sc || 1);
const slope = +(process.env.SLOPE || 0), gy = (x, z) => slope * z + (process.env.BUMP ? .06 * k * Math.sin(x * 2 / k) * Math.cos(z * 1.7 / k) : 0);
const SP = { walk: +(process.env.V || 1.2) * Math.sqrt(k), trot: 3.2 * Math.sqrt(k), run: +(process.env.V || 11) * Math.sqrt(k), bolt: 0 };
const I = { x: 0, z: 0, yaw: 0, v: 0, yr: 0, feed: 0, alert: 0, look: null, flag: 0, chew: 0, gy };
const step = dt => { I.x += Math.sin(I.yaw) * I.v * dt; I.z += Math.cos(I.yaw) * I.v * dt; I.yaw += I.yr * dt; rig.update(I, dt) };
let dtF = 1 / 12, warm = 1.5;
if (SP[act]) { I.v = SP[act]; if (act != 'walk') warm = 2; dtF = (act == 'walk' ? 1.05 : act == 'trot' ? .62 : 1.38) * Math.sqrt(k) / N * (process.env.CYC || 1); if (act == 'run') I.flag = 1 }
if (act == 'graze') { I.feed = 1; I.chew = 1; dtF = .25; warm = +(process.env.WARM || 2) } if (act == 'stare') { I.alert = 1; I.look = [3 * k, 1.5, 6 * k]; dtF = .2; warm = 1.5 }
if (act == 'turn') { I.v = 1 * Math.sqrt(k); I.yr = .9; dtF = .12 } if (act == 'bolt') dtF = 1 / 15;
if (act != 'rest') for (let i = 0; i < warm * 60; i++) step(1 / 60); else rest();
function rest() { rig.K; for (let b = 0; b < 30; b++) { const B = rig.B, q = b * 12; B.fill(0, q, q + 12); B[q] = B[q + 5] = B[q + 10] = 1 } }
const img = new Uint8Array(W * +cols * H * Math.ceil(N / +cols) * 3), TW = W * +cols;
for (let f = 0; f < N; f++) {
  if (f && act != 'rest') { const n = Math.max(1, Math.round(dtF * 60)); for (let i = 0; i < n; i++) { if (act == 'bolt') { I.v = Math.min({ deer: 11.5, fox: 9.5, rabbit: 8.5, coon: 5.2 }[kind], I.v + { deer: 8, fox: 9, rabbit: 14, coon: 6 }[kind] / 60); I.flag = 1; I.alert = .6; I.flee = 1 } step(dtF / n) } }
  const c = add([I.x, gy(I.x, I.z), I.z], [0, (view == 'head' ? 1.2 : .72) * k, (view == 'head' ? (kind == 'owl' ? 0 : .72) : .1) * k]), Q = { side: [1, .08, 0], front: [.12, .1, 1], back: [-.15, .15, -1], quarter: [.75, .3, .8], top: [.01, 1, .05], head: [.8, .15, .75] }[view], z = norm(Q), x = norm(cross([0, 1, 0], z)), y = cross(z, x), sc = (process.env.Z || 1) * S / ((view == 'head' ? .62 : view == 'side' ? 2.05 : 1.9) * k);
  const zb = new Float32Array(W * H).fill(-1e9), px = (f % +cols) * W, py = Math.floor(f / +cols) * H, sun = norm(add(add(mul(z, .55), mul(x, -.45)), [0, .75, 0])), at = P => { const d = sub(P, c); return [W / 2 + dot(d, x) * sc, H * (view == 'side' ? .5 : .5) - dot(d, y) * sc, dot(d, z)] };
  const put = (X, Y, Zz, col) => { const i = Y * W + X; if (Zz <= zb[i]) return; zb[i] = Zz; const q = ((py + Y) * TW + px + X) * 3; for (let j = 0; j < 3; j++) img[q + j] = 255 * Math.min(1, Math.max(0, col[j])) ** (1 / 2.2) };
  for (let i = 0; i < W * H; i++) { const q = ((py + (i / W | 0)) * TW + px + i % W) * 3; img[q] = 108; img[q + 1] = 116; img[q + 2] = 122 }
  const tri = (p, sh) => { const [a, b, d] = p, ar = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (Math.abs(ar) < 1e-6) return; const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], d[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], d[1]))); for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const u = ((b[0] - X) * (d[1] - Y) - (b[1] - Y) * (d[0] - X)) / ar, v = ((d[0] - X) * (a[1] - Y) - (d[1] - Y) * (a[0] - X)) / ar, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; put(X, Y, u * a[2] + v * b[2] + w * d[2], sh(u, v, w)) } };
  /* ground: squares fixed in the world */
  const g0 = .25 * k, gx = Math.round(I.x / g0), gz = Math.round(I.z / g0); if (view != 'head') for (let i = -7; i < 7; i++) for (let j = -7; j < 7; j++) { const X = (gx + i) * g0, Z = (gz + j) * g0, q = [[X, Z], [X + g0, Z], [X + g0, Z + g0], [X, Z + g0]].map(([a, b]) => at([a, gy(a, b), b])), cc = (gx + i + gz + j) & 1 ? [.10, .105, .08] : [.135, .14, .11]; tri([q[0], q[1], q[2]], () => cc); tri([q[0], q[2], q[3]], () => cc) }
  for (const m of parts) { const B = rig.B, V = m.V.map(v => { const p = [0, 0, 0], n = [0, 0, 0]; for (const [b, w] of v.b) { if (!w) continue; const q = b * 12; for (let r = 0; r < 3; r++) { p[r] += w * (B[q + r * 4] * v.p[0] + B[q + r * 4 + 1] * v.p[1] + B[q + r * 4 + 2] * v.p[2] + B[q + r * 4 + 3]); n[r] += w * (B[q + r * 4] * v.n[0] + B[q + r * 4 + 1] * v.n[1] + B[q + r * 4 + 2] * v.n[2]) } } return { s: at(p), n: norm(n), v } });
    for (let i = 0; i < m.I.length; i += 3) { const t = [0, 1, 2].map(j => V[m.I[i + j]]); tri(t.map(v => v.s), (a, b, d) => { const n = norm(add(add(mul(t[0].n, a), mul(t[1].n, b)), mul(t[2].n, d))), ao = t[0].v.ao * a + t[1].v.ao * b + t[2].v.ao * d, fur = t[0].v.f; const l = Math.max(0, dot(n, sun)) * 1.9 + (.55 + .35 * n[1]) * ao, sp = (1 - fur) * Math.max(0, dot(n, norm(add(z, sun)))) ** 60 * 1.5; return [0, 1, 2].map(j => (t[0].v.c[j] * a + t[1].v.c[j] * b + t[2].v.c[j] * d) * l + sp) }) } }
}
const raw = out + '.rgb'; fs.writeFileSync(raw, img);
execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.frombytes('RGB',(${TW},${img.length / 3 / TW}),open(sys.argv[1],'rb').read()).save(sys.argv[2])`, raw, out]); fs.unlinkSync(raw);
