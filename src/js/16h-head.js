/* ===== One person's head, on the CPU =====
   Hair, beards and brows are grown on the head they belong to (17-hair.js). The people's mesh is one shared body with
   shape morphs added in the shader; here the same shape is worked out once for a look, so what grows on a head sits
   exactly on it. HBODY: what does not depend on the look, read from the body's own vertices (12-human HUM.cpu). */
let HBODY = null;
function headFacts() {
  if (HBODY && HBODY.src === HUM) return HBODY;
  const F = humFacts(), nv = HUM.nv, u8 = HUM.cpu.vtx, i8 = new Int8Array(u8.buffer, u8.byteOffset, u8.length), L = HUM.lods[0];
  const col = (o, f) => { const a = new Float32Array(nv); for (let i = 0; i < nv; i++) a[i] = f(i * HUMV + o); return a };
  const mat = new Uint8Array(nv), headW = new Float32Array(nv); for (let i = 0; i < nv; i++) { mat[i] = u8[i * HUMV + 16]; headW[i] = F.head[i] + .5 * F.neck[i] }
  const fld = o => col(o, k => i8[k] * HUMF), frac = o => col(o, k => u8[k] / 255);
  const B = {src: HUM, nv, mat, headW, armW: F.arm, N: F.N, tri: HUM.cpu.idx.subarray(L[0], L[0] + L[1]),
    scalp: fld(31), beard: fld(32), brow: fld(33), lips: frac(36), mous: frac(38)};
  /* the skin short hair grows on (beard, moustache, brows, a buzz cut), as a small mesh of its own: which vertices */
  const on = i => mat[i] == 0 && F.head[i] > .2 && (max(B.scalp[i], B.beard[i], B.brow[i] + .004) > -.008 || B.mous[i] > .5), map = new Int32Array(nv).fill(-1), vs = [], ix = [];
  const at = i => { if (map[i] < 0) { map[i] = vs.length; vs.push(i) } return map[i] };
  for (let t = 0; t < B.tri.length; t += 3) { const a = B.tri[t], b = B.tri[t + 1], c = B.tri[t + 2]; if (on(a) || on(b) || on(c)) ix.push(at(a), at(b), at(c)) }
  B.furV = vs; B.furI = new Uint16Array(ix);
  return HBODY = B;
}
/* the lips' edges where they meet, near the middle, and what the jaw carries */
function lipRow() {
  const f = new Float32Array(HUM.cpu.vtx.buffer, HUM.cpu.vtx.byteOffset, HUM.nv * HUMV / 4), u8 = HUM.cpu.vtx, jaw = [], U = [], L = [];
  for (let i = 0; i < HUM.nv; i++) {
    let w = 0; for (let k = 0; k < 4; k++) if (u8[i * HUMV + 24 + k] == 17) w += u8[i * HUMV + 20 + k] / 255; if (w > 0) jaw.push([i, w]);
    if (u8[i * HUMV + 16] || u8[i * HUMV + 36] < 128 || abs(f[i * HUMV / 4]) > .01) continue; const y = f[i * HUMV / 4 + 1];
    if (w > .7) L.push([y, i]); else if (w < .3) U.push([y, i]);
  }
  U.sort((a, b) => a[0] - b[0]); L.sort((a, b) => b[0] - a[0]);
  return {jaw, up: U.slice(0, 6).map(q => q[1]), lo: L.slice(0, 6).map(q => q[1])};
}
/* the shape part of a look's key: people of the same shape share what is grown on them */
const shapeKey = A => [A.sx ? 1 : 0, round(shapeOf(A) * 24)/* (a millimetre of belly: the clothes are cut to the very shape) */, faceWorn(A) ? 1 : 0, A.str ?? 2, (A.ol | 0) || A.sc ? 1 : 0, faceKey(A)].join('_');
/* a shape's key (or one that ends in it) without how heavy they are */
const shapeSoft = k => { const a = k.split('_'); a[1] = ''; return a.join('_') };
/* the head and body of a look: {P positions, D dressed positions (hair falls over the clothes), N, J joints, eyes, land} */
function headShape(A) {
  const H = headFacts(), nv = H.nv, dv = new DataView(HUM.cpu.mor.buffer, HUM.cpu.mor.byteOffset), f = new Float32Array(HUM.cpu.vtx.buffer, HUM.cpu.vtx.byteOffset, nv * HUMV / 4), W = HUMV / 4;
  const [w0, b, fw, w3] = morphOf(A)/* (as the shader gets them, 12b) */, P = new Float32Array(nv * 3), D = new Float32Array(nv * 3), thick = (A.ol | 0) || A.sc ? .03 : .01, neck = HJ.nec[1];
  const ed = {L: [0, 0, 0, 0], R: [0, 0, 0, 0]}, fd = faceDelta(A);   // (16b-face)
  for (let i = 0; i < nv; i++) {
    const body = smooth(neck + .04, neck - .04, f[i * W + 1]) * thick;
    const by = b * (1 - fw * smooth(1.535, 1.56, f[i * W + 1])), w1 = max(by, 0), w2 = max(-by, 0);
    for (let k = 0; k < 3; k++) {
      const o = i * 30 + k * 2, d = (dv.getInt16(o, true) * w0 + dv.getInt16(o + 6, true) * w1 + dv.getInt16(o + 12, true) * w2 + dv.getInt16(o + 18, true) * w3) * 1e-4 + (fd ? fd[i * 3 + k] : 0);
      const x = P[i * 3 + k] = f[i * W + k] + d; D[i * 3 + k] = x + H.N[i * 3 + k] * body;
      if (H.mat[i] == 1) { const e = f[i * W] > 0 ? ed.L : ed.R; e[k] += d; if (!k) e[3]++ }
    }
  }
  /* a face's own lips can stand further apart than the plain one's: the jaw comes up to close them */
  if (fd || w0) {
    const L = H.lipRow || (H.lipRow = lipRow()), gap = Q_ => { let u = 0, l = 0; for (const i of L.up) u += Q_(i); for (const i of L.lo) l += Q_(i); return u / L.up.length - l / L.lo.length };
    const g = gap(i => P[i * 3 + 1]) - gap(i => f[i * W + 1]);
    if (g > 0) for (const [i, w] of L.jaw) { P[i * 3 + 1] += g * w; D[i * 3 + 1] += g * w }
  }
  const eye = s => HUMEYE[s].c.split(',').map((c, k) => +c + ed[s][k] / max(1, ed[s][3])), eyes = {L: eye('L'), R: eye('R')};
  return {key: shapeKey(A), P, D, N: H.N, J: HJ, eyes, land: [HUMNECK, HUMLAND.noseY + (eyes.L[1] - HUMLAND.eyeY) * .7, HUMLAND.eyeY, HUMLAND.zc]};
}
