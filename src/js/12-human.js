/* People: the body is the CC0 MakeHuman base mesh, baked by scripts/human/bake_human.py into
   assets/models/human.bin (skinned to 48 bones, morphs, clothing/hair region fields, 4 levels of detail).
   This file loads it, builds the GPU buffers, and draws every character (people, their kit, the monster). */
let HUM = null;                      // {va, lods:[[offset,count]], nv, head}
let HUMF = .002, HUMNECK = 1.45, HUMSPLIT = 1.05, HUMEYE = null, HUMLAND = null;
const HUMV = 44;                     // bytes per vertex (see the bake for the layout)
const HUMVER = 1;                    // bump whenever human.bin is re-baked (assets are cached for a day)
const HGRIP = {L: [0, 0, 1], R: [0, 0, 1]};  // rest-pose direction a held rod runs through each fist
let HFING = null;                    // finger chains per hand, rest pose: [{j:[3 joints], a:[3 axes]}] x5
/* Your own body in first person (owner message 95: never the inside of the head, a cut neck, or 'the meaty part'). The
   head and neck are not drawn; cutting them off left a hole you looked down into. Instead the vertex shader (charVS)
   draws them, and any limb you have lost, in to a point under the collar (in the armhole, in the hip), so the body
   stays a closed surface. caps: [bone, rest-pose point] for the neck, left arm, right arm, left leg, right leg; nk, lk:
   the share of neck and head (of limb) weight over which a vertex is drawn in. */
const OWNB = {caps: null, nk: [.1, .5], lk: [.3, .7], U: new Float32Array(20)};
function ownU(r, cut) {
  const U = OWNB.U, B = r.B;
  OWNB.caps.forEach(([b, p], i) => { const o = b * 16; for (let k = 0; k < 3; k++) U[i * 4 + k] = B[o + k] * p[0] + B[o + 4 + k] * p[1] + B[o + 8 + k] * p[2] + B[o + 12 + k]; U[i * 4 + 3] = i ? (cut ? cut[i - 1] : 0) : 1 });
  return U;
}
let CHNB = BN;                       // bone matrices the shader gets (18 on GPUs with few vertex uniforms)

/* fetch with progress; file:// pages (tests) fall back to XHR */
function loadBin(url, prog) {
  const xhr = () => new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer';
    x.onprogress = e => e.total && prog && prog(e.loaded / e.total);
    x.onload = () => x.response && (x.status == 200 || x.status == 0) ? res(x.response) : rej(Error('could not load ' + url));
    x.onerror = () => rej(Error('could not load ' + url)); x.send();
  });
  if (location.protocol == 'file:') return xhr();
  return (async () => {
    const r = await fetch(url); if (!r.ok) throw Error('could not load ' + url + ' (' + r.status + ')');
    const n = +r.headers.get('content-length') || 0; if (!r.body || !n) return r.arrayBuffer();
    const rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length; prog && prog(min(1, got / n)) }
    const o = new Uint8Array(got); let k = 0; for (const p of parts) { o.set(p, k); k += p.length } return o.buffer;
  })();
}

/* one vertex layout for every character mesh. The buffers behind each VAO are remembered (VAOBUF), so a mesh dropped
   from a cache (the worn-kit caches, 14-kit) frees them with delVAO: deleting only the VAO left its buffers behind */
const VAOBUF = new WeakMap();
function delVAO(va) { if (!va) return; for (const b of VAOBUF.get(va) || []) gl.deleteBuffer(b); VAOBUF.delete(va); gl.deleteVertexArray(va) }
function charVAO(vtx, idx, morph) {
  const va = gl.createVertexArray(), bufs = [], buf = () => { const b = gl.createBuffer(); bufs.push(b); return b }; VAOBUF.set(va, bufs); gl.bindVertexArray(va);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, vtx, gl.STATIC_DRAW);
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, HUMV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, HUMV, 24);
  at(9, 4, gl.BYTE, false, 28); at(10, 4, gl.BYTE, false, 32); at(11, 4, gl.UNSIGNED_BYTE, true, 36); at(14, 4, gl.UNSIGNED_BYTE, true, 40);
  if (morph) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, morph, gl.STATIC_DRAW);
    [3, 4, 5, 6, 13].forEach((l, k) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.SHORT, false, 30, k * 6) });
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null); return va;
}
/* fingers ride the hand when the shader only has the 18 main bones */
function fold18(vtx, nv) { if (CHNB >= BN) return; for (let i = 0; i < nv; i++) for (let k = 0; k < 4; k++) { const o = i * HUMV + 24 + k; if (vtx[o] >= 18) vtx[o] = vtx[o] < 33 ? 7 : 10 } }

/* The boots' toes. The bake melts the bare toes toward a boot, but the ends of the toes stay behind as five claws with
   their inside showing (a hunter looking down at their own feet sees them). Those ends are drawn back into the boot and
   a closed, rounded toe box is put over them, in every level of detail. Returns the grown arrays. */
const BOOTTOE = {z0: .150, z: .130, len: .097, cx: .2127, hx: .0556, top: .0915};
function bootToes(vtx, mor, idx, lods, nv) {
  const B = BOOTTOE, T = [], f = new Float32Array(vtx.buffer, vtx.byteOffset, nv * HUMV / 4), F = HUMV / 4, don = {};
  for (let i = 0; i < nv; i++) {
    const x = f[i * F], y = f[i * F + 1], z = f[i * F + 2], sg = x > 0 ? 1 : -1;
    if (y > .1) continue;
    /* a plain leather vertex on top of the foot, for everything the new ones share with the boot (weights, regions) */
    if (y > .07 && z > .11 && z < B.z0 && vtx[i * HUMV + 20] > 250) don[sg] = i;
    if (z <= B.z0) continue;
    const k = min(1, (z - B.z0) / .012); f[i * F] = sg * B.cx + (x - sg * B.cx) * (1 - .3 * k); f[i * F + 1] = .042 + (y - .042) * (1 - .3 * k); f[i * F + 2] = B.z0 + (z - B.z0) * .3;
  }
  if (don[1] == null || don[-1] == null) return {vtx, mor, idx, lods, nv};
  const dense = [7, 18], coarse = [3, 8], V = [];   /* [donor, x, y, z, nx, ny, nz] */
  const cap = ([R, S], sg) => {
    const at = (r, a) => { const t = r / R * PI / 2, w = pow(cos(t), .75), c = cos(a), s = sin(a), sq = q => Math.sign(q) * pow(abs(q), .82);
      return [sg * (B.cx - .004 * sin(t) + B.hx * w * sq(c)), max(0, B.top * (1 - .28 * sin(t)) * (.5 + .5 * sq(s) * w)) * (r == R ? .8 : 1), B.z + B.len * sin(t)] };
    const base = V.length, tri = [];
    for (let r = 0; r <= R; r++) for (let q = 0; q < S; q++) {
      const a = q / S * TAU, e = .02, p = at(r, a), u = sub(at(r, a + e), at(r, a - e)), v = sub(at(min(R, r + .1), a), at(max(0, r - .1), a));
      let n = r > R - .5 ? [0, .1, 1] : cross(u, v); if (dot(n, [p[0] - sg * B.cx, p[1] - .04, .03 + p[2] - B.z]) < 0) n = mul(n, -1); n = norm(n);
      V.push([don[sg], ...p, ...n]);
      if (r < R) { const i = base + r * S + q, j = base + r * S + (q + 1) % S, k = i + S, l = j + S; tri.push(...(sg > 0 ? [i, j, l, i, l, k] : [i, l, j, i, k, l])) }
    }
    return tri;
  };
  const sets = [dense, coarse].map(d => [...cap(d, 1), ...cap(d, -1)].map(i => i + nv));
  const N = nv + V.length, v2_ = new Uint8Array(N * HUMV), m2 = new Uint8Array(N * 30); v2_.set(vtx); m2.set(mor);
  const g = new Float32Array(v2_.buffer), i8 = new Int8Array(v2_.buffer);
  V.forEach(([d, x, y, z, a, b, c], k) => { const i = nv + k, o = i * HUMV; v2_.set(vtx.subarray(d * HUMV, (d + 1) * HUMV), o); m2.set(mor.subarray(d * 30, (d + 1) * 30), i * 30); g[i * F] = x; g[i * F + 1] = y; g[i * F + 2] = z; i8[o + 12] = a * 127; i8[o + 13] = b * 127; i8[o + 14] = c * 127; i8[o + 15] = 127 * clamp(.35 + y * 12) });
  const out = [], L = []; lods.forEach(([o, n], k) => { L.push([out.length, 0]); for (let i = 0; i < n; i++) out.push(idx[o + i]); for (const i of sets[k < 2 ? 0 : 1]) out.push(i); L[k][1] = out.length - L[k][0] });
  return {vtx: v2_, mor: m2, idx: new Uint16Array(out), lods: L, nv: N};
}

/* The woman's shape (morph 0) in human.bin also moves the skeleton: the whole body some 12 cm shorter, the shoulders
   lower and narrower with the arms swung in. Skinned on the rig's joints (one skeleton for everyone, 11-rig) that put
   the arms inside the body. So each part's own mean shift (the bone carrying it) is taken out of the morph, leaving only
   shape (breasts, waist, hips, a softer face, slimmer limbs), and a woman's rig is scaled down instead (FEM_K, 11-rig). */
const FEM_K = .935;
function femFix(vtx, mor, nv) {
  const dv = new DataView(mor.buffer, mor.byteOffset, mor.byteLength), bn = b => b < 18 ? b : b < 33 ? 7 : 10;
  const M = Array.from({length: 18}, () => [0, 0, 0, 0]);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 4; k++) {
    const w = vtx[i * HUMV + 20 + k] / 255; if (w < .5) continue; const m = M[bn(vtx[i * HUMV + 24 + k])];
    for (let a = 0; a < 3; a++) m[a] += w * dv.getInt16(i * 30 + a * 2, true); m[3] += w;
  }
  for (const m of M) if (m[3] > 0) for (let a = 0; a < 3; a++) m[a] /= m[3];
  for (let i = 0; i < nv; i++) {
    const d = [0, 0, 0]; let ws = 0;
    for (let k = 0; k < 4; k++) { const w = vtx[i * HUMV + 20 + k] / 255; if (!w) continue; const m = M[bn(vtx[i * HUMV + 24 + k])]; ws += w; for (let a = 0; a < 3; a++) d[a] += w * m[a] }
    if (ws > 0) for (let a = 0; a < 3; a++) dv.setInt16(i * 30 + a * 2, clamp(round(dv.getInt16(i * 30 + a * 2, true) - d[a] / ws), -32767, 32767), true);
  }
}
function parseHuman(buf) {
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) != 'GWH1') throw Error('human.bin: bad file');
  const hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  let o = 8 + hl; let nv = H.nv;
  let vtx = new Uint8Array(buf.slice(o, o + nv * HUMV)); o += nv * HUMV;
  let mor = new Uint8Array(buf.slice(o, o + nv * 30)); o += nv * 30;
  if (!H.femFixed) femFix(vtx, mor, nv);   /* before the toes, which copy it */
  const ni = H.lods.reduce((s, l) => s + l[1], 0), B0 = bootToes(vtx, mor, new Uint16Array(buf.slice(o, o + ni * 2)), H.lods, nv), idx = B0.idx;
  ({vtx, mor, nv} = B0);
  /* the rig's rest pose comes from the mesh */
  for (const k in H.joints) HJ[k] = H.joints[k];
  HGRIP.L = H.hand.L.grip; HGRIP.R = H.hand.R.grip; HFING = {L: H.hand.L.f, R: H.hand.R.f};
  const f3 = v => v.map(x => x.toFixed(5)).join(',');
  HUMEYE = {L: {c: f3(H.eye.L.c), ax: f3(H.eye.L.ax)}, R: {c: f3(H.eye.R.c), ax: f3(H.eye.R.ax)}};
  HUMF = H.fieldUnit; HUMNECK = H.joints.nec[1] - .06;
  { const s = HJ.shL, h = HJ.hiL; OWNB.caps = [[2, [0, HJ.nec[1] - .056, .008]], [2, [s[0] - .03, s[1], s[2]]], [2, [.03 - s[0], s[1], s[2]]], [0, [h[0], h[1] - .06, h[2]]], [0, [-h[0], h[1] - .06, h[2]]]] }
  HUMLAND = {...H.land, hipX: HJ.hiL[0], ankX: HJ.anL[0], ankZ: HJ.anL[2]};
  fold18(vtx, nv);
  HUM = {va: charVAO(vtx, idx, mor), lods: B0.lods, nv, head: H};
}

/* builds every character mesh and program; called from buildAssets */
async function buildCharacters(tick) {
  const maxV = gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS);
  CHNB = maxV >= BN * 4 + 48 ? BN : 18;
  await tick('Waking people', .55);
  const buf = await loadBin('assets/models/human.bin' + (location.protocol == 'file:' ? '' : '?v=' + HUMVER), f => { $('lt').textContent = 'Waking people ' + round(f * 100) + '%' });
  parseHuman(buf);
  const low = Q === QUAL.low ? 'LOWQ' : '';
  PR.ch = prog(charVS(CHNB), charFS(), low); PR.chD = prog(charVS(CHNB), charFS(), 'DEPTH'); PR.chM = prog(charVS(CHNB), charFS(), 'MASK');
  kitReset();
  await tick('Waking something else', .85);
  MS.mon = sdfMesh(monsterBody(), Q.res * 1.5); MS.monH = sdfMesh(monsterHead(), Q === QUAL.high ? .0085 : .0105);
  /* a finer sculpt for close up (the coarse one carries the fur shells, shadows and distance) */
  if (Q !== QUAL.low) { $('lt').textContent = 'Waking the thing in the woods'; await new Promise(r => setTimeout(r, 0)); MS.monD = sdfMesh(monsterBody(), Q.res * (Q === QUAL.high ? .95 : 1.1)); MS.monHD = sdfMesh(monsterHead(), Q === QUAL.high ? .0062 : .0075) }
  else MS.monD = MS.monHD = null;
}

/* what an appearance asks of the body shader */
function hairOf(A) {
  const ht = A.hat | 0, fc = A.f | 0, hr = A.hair | 0, bd = A.beard | 0;
  const covered = ht == 3 || fc == 4 || fc == 9, hat = ht > 0 && ht != 3;
  let t = [0, .0028, .0085, .0095, .0065, .0105][hr];
  if (hat) t = min(t, .0022);
  const masked = fc == 2 || fc == 3 || fc == 4 || fc == 9;
  const beard = masked ? 0 : bd >= 2 ? (bd == 3 ? .0075 : .0048) : 0;
  const mous = masked ? 0 : bd >= 1 ? .0038 : 0;
  return [covered ? 0 : t, beard, mous, covered || hr == 0 ? 0 : 1];
}
const coverOf = A => [A.f == 1 || A.f == 8 ? 1 : 0, A.f == 4 ? 1 : 0, 0, 0];
const IRIS = [[.055, .028, .012], [.032, .016, .007], [.07, .05, .02], [.03, .05, .07], [.035, .055, .03], [.02, .012, .006]];
/* eye colour is not a choice: it follows from the rest of the look, darker eyes with darker skin */
const irisOf = A => A.sk > 4 ? IRIS[1] : IRIS[(A.sk * 7 + A.hc * 3 + (A.c1 || 0)) % 6];

/* draws characters for one pass. P is PR.ch (lit) or PR.chD (depth only); LU are the lighting uniforms */
function drawChars(P, vp, f, LU, cam, ents) {
  gl.useProgram(P.p); if (LU) setU(P, LU); setU(P, {uVP: vp, uSh: 0});
  for (const l of [3, 4, 5, 6, 13]) gl.vertexAttrib3f(l, 0, 0, 0);
  const main = !!LU, hq = Q === QUAL.high;
  for (const e of ents) try {
    if (f && !f(e)) continue;
    const r = e.rig; if (!r || !r.B) continue;
    const d = cam ? dist(e.pos, cam) : 0;
    /* only your own first-person view hides your head, and only once the camera is inside it */
    const W = r.w, hide = main && e === CAMV.hide && W && W.hea && (e.fpv || dist(cam, W.hea) < .5 * (r.k || 1)) ? 1 : 0;
    setU(P, {uB: CHNB >= BN ? r.B : r.B.subarray(0, CHNB * 16), uHide: hide, uCut: e.cut || [0, 0, 0, 0], uOnly: e.only ?? -1, uTorn: 0, uPart: e.part || [0, 0, 0, 0]});
    if (hide && !e.mon) setU(P, {uOwn: ownU(r, e.cut)});
    if (e.mon) { drawMonster(e, P, main, d, hide); continue }
    const A = e.ap || AP0, fem = A.sx ? 1 : 0;
    /* just arrived: shown once their worn things are built (a moment; 14-kit kitSoon) */
    if (!KITQ.now && kitWait(A)) continue;
    if (main) setU(P, {uPal: palOf(A), uTop: A.top, uBlood: e.gore || 0, uIris: irisOf(A), uLook: r.look || [0, 0, 1, 0], uFem: fem});
    setU(P, {uKind: 0, uMorph: [fem, A.b || 0, 0, clamp(((A.str ?? 2) - 2) / 3, -.6, 1) * .7], uBlink: r.blink || 0, uHair: hairOf(A), uCover: coverOf(A)});
    let lod = main ? (d < (hq ? 6 : 3.5) ? 0 : d < 15 ? 1 : d < 38 ? 2 : 3) : (d < 9 ? 2 : 3);
    if (main && Q === QUAL.low) lod = max(lod, 1);
    const body = () => { const L = HUM.lods[lod]; gl.bindVertexArray(HUM.va); gl.drawElements(gl.TRIANGLES, L[1], gl.UNSIGNED_SHORT, L[0] * 2); ST.dc++; ST.tri += L[1] / 3 };
    const kit = () => { if (!main && d > 14 || hide) return;/* all of it is on the head and neck */ const k = kitFor(A, d < (hq ? 8 : 5)); if (!k.n) return; setU(P, {uKind: 1}); gl.bindVertexArray(k.va); gl.drawElements(gl.TRIANGLES, k.n, k.t, 0); ST.dc++; ST.tri += k.n / 3; setU(P, {uKind: 0}) };
    if (e.only >= 0) { body(); continue }
    if (e.gib == 'head') { setU(P, {uPart: [2, 0, 0, 0]}); body(); kit(); continue }
    if (e.headless) { setU(P, {uPart: [-2, 0, 0, 0]}); body(); continue }
    if (e.torn) { setU(P, {uTorn: 1, uPart: [1, HUMSPLIT + .01, .05, 0]}); body(); setU(P, {uPart: [-1, HUMSPLIT - .01, .05, 0]}); body(); setU(P, {uTorn: 0, uPart: [0, 0, 0, 0]}); kit(); continue }
    body(); kit();
  } catch (x) { oops('person draw', x) }/* one figure that fails is skipped, never the rest (00-core) */
}
function drawMonster(e, P, main, d, hide) {
  if (main) setU(P, {uPal: PALM[e.skin || 0], uTop: 0, uBlood: e.gore || 0, uEye: e.eye || 0, uSee: seeU(e)});/* see-through where it hides your target (87-aim-dot) */
  setU(P, {uKind: 2, uMorph: [0, 0, 0, 0], uBlink: 0, uHair: [0, 0, 0, 0], uCover: [0, 0, 0, 0]});
  const part = m => { gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); ST.dc++; ST.tri += m.n / 3 };
  if (main && d < 14 && MS.monD) { part(MS.monD); if (!hide) part(MS.monHD) } else { part(MS.mon); if (!hide) part(MS.monH) }/* in its own first person the head (a mesh of its own) is not drawn; the neck ends closed */
  if (main) {
    const n = d < 9 ? (Q === QUAL.high ? 14 : Q === QUAL.med ? 9 : 6) : d < 24 ? 6 : d < 50 ? 3 : 0;
    for (let i = 1; i <= n; i++) { setU(P, {uSh: i / n}); part(MS.mon); if (!hide) part(MS.monH) }
    setU(P, {uSh: 0});
  }
}
