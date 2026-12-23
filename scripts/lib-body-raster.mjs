// A small software renderer for people, for tests and pictures without a browser: it skins the game's own meshes with
// the game's own bone matrices exactly as the vertex shader does (13-charshader charVS: shape morphs, cover tuck,
// bones), draws them orthographically into a depth buffer, and says for every pixel which mesh and triangle is seen.
import {deflateSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';

/* positions and normals after morphs, tuck and skinning. m: {u8, mor (or null), n}, B: bone matrices, mw: morph
   weights (uMorph as five numbers), cov: per-vertex [tuck, ...] bytes (or null), T: tuck at full cover, metres */
export function skin(m, B, mw, tuck = null) {
  const n = m.n, f = new Float32Array(m.u8.buffer, m.u8.byteOffset, n * 11), i8 = new Int8Array(m.u8.buffer, m.u8.byteOffset, n * 44), u8 = m.u8;
  const mo = m.mor ? new Int16Array(m.mor.buffer, m.mor.byteOffset, n * 15) : null, P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = f[i * 11], y = f[i * 11 + 1], z = f[i * 11 + 2];
    if (mo) for (let k = 0; k < 5; k++) { const w = mw[k]; if (!w) continue; x += mo[i * 15 + k * 3] * 1e-4 * w; y += mo[i * 15 + k * 3 + 1] * 1e-4 * w; z += mo[i * 15 + k * 3 + 2] * 1e-4 * w }
    const nx = i8[i * 44 + 12] / 127, ny = i8[i * 44 + 13] / 127, nz = i8[i * 44 + 14] / 127;
    if (tuck && tuck[i]) { const t = tuck[i]; x -= nx * t; y -= ny * t; z -= nz * t }
    let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
    for (let k = 0; k < 4; k++) {
      const w = u8[i * 44 + 20 + k] / 255; if (!w) continue; const o = u8[i * 44 + 24 + k] * 16;
      px += w * (B[o] * x + B[o + 4] * y + B[o + 8] * z + B[o + 12]); py += w * (B[o + 1] * x + B[o + 5] * y + B[o + 9] * z + B[o + 13]); pz += w * (B[o + 2] * x + B[o + 6] * y + B[o + 10] * z + B[o + 14]);
      qx += w * (B[o] * nx + B[o + 4] * ny + B[o + 8] * nz); qy += w * (B[o + 1] * nx + B[o + 5] * ny + B[o + 9] * nz); qz += w * (B[o + 2] * nx + B[o + 6] * ny + B[o + 10] * nz);
    }
    const l = Math.hypot(qx, qy, qz) || 1; P[i * 3] = px; P[i * 3 + 1] = py; P[i * 3 + 2] = pz; N[i * 3] = qx / l; N[i * 3 + 1] = qy / l; N[i * 3 + 2] = qz / l;
  }
  return {P, N};
}

/* a camera looking along D (unit) at C, orthographic, px pixels per metre, w x h pixels */
export function camera(D, C, w, h, px) {
  const l = Math.hypot(D[0], D[2]), R = l > 1e-4 ? [-D[2] / l, 0, D[0] / l] : [1, 0, 0];
  const U = [R[1] * D[2] - R[2] * D[1], R[2] * D[0] - R[0] * D[2], R[0] * D[1] - R[1] * D[0]];
  return {D, C, R, U, w, h, px};
}
/* a frame: nearest depth, which mesh, which triangle, and its winding (1: seen from its front) */
export const frame = (w, h) => ({w, h, z: new Float32Array(w * h).fill(1e9), id: new Int8Array(w * h).fill(-1), tri: new Int32Array(w * h), fr: new Int8Array(w * h), u: new Float32Array(w * h), v: new Float32Array(w * h)});
/* draws triangles idx[from..to) of P into F as mesh number id. bias: per-vertex extra depth (metres; the shader's
   depth bias) or null. keep(front): draw this side? each(pixel, depth, front, triangle): called for every covered pixel
   instead of the depth test, for tests that need all layers */
export function draw(F, cam, P, idx, id, {bias = null, keep = null, each = null} = {}) {
  const n = P.length / 3, S = new Float32Array(n * 3), {D, C, R, U, w, h, px} = cam;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3] - C[0], y = P[i * 3 + 1] - C[1], z = P[i * 3 + 2] - C[2];
    S[i * 3] = w / 2 + (x * R[0] + y * R[1] + z * R[2]) * px; S[i * 3 + 1] = h / 2 - (x * U[0] + y * U[1] + z * U[2]) * px; S[i * 3 + 2] = x * D[0] + y * D[1] + z * D[2] + (bias ? bias[i] : 0);
  }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ax = S[a], ay = S[a + 1], bx = S[b], by = S[b + 1], cx = S[c], cy = S[c + 1];
    const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (ar > -1e-9 && ar < 1e-9) continue;
    const front = ar < 0; if (keep && !keep(front, t)) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((cx - bx) * (y - by) - (cy - by) * (x - bx)) / ar, v = ((ax - cx) * (y - cy) - (ay - cy) * (x - cx)) / ar, s = 1 - u - v;
      if (u < 0 || v < 0 || s < 0) continue;
      const z = u * S[a + 2] + v * S[b + 2] + s * S[c + 2], q = y * w + x;
      if (each) { each(q, z, front, t); continue }
      if (z < F.z[q]) { F.z[q] = z; F.id[q] = id; F.tri[q] = t; F.fr[q] = front ? 1 : 0; F.u[q] = u; F.v[q] = v }
    }
  }
}
/* a PNG from an RGB byte array */
export function png(path, w, h, rgb) {
  const crcT = png.T || (png.T = Int32Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? -306674912 ^ (n >>> 1) : n >>> 1; return n }));
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  const raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
