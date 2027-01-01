/* People: the body is the CC0 MakeHuman base mesh, baked by scripts/human/bake_human.py into
   assets/models/human.bin (skinned to 48 bones, morphs, clothing/hair region fields, 4 levels of detail).
   This file loads it, builds the GPU buffers, and draws every character (people, their kit, the monster). */
let HUM = null;                      // {va, lods:[[offset,count]], nv, head}
let HUMF = .002, HUMNECK = 1.45, HUMSPLIT = 1.05, HUMEYE = null, HUMLAND = null;
const HUMV = 44;                     // bytes per vertex (see the bake for the layout)
const HUMVER = 5;                    // bump whenever human.bin is or hands.bin, faces.bin is re-baked (assets are cached for a day)
const HGRIP = {L: [0, 0, 1], R: [0, 0, 1]};  // rest-pose direction a held rod runs through each fist
let HFING = null;                    // finger chains per hand, rest pose: [{j:[3 joints], a:[3 axes]}] x5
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
  gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, vtx, gl.STATIC_DRAW); charAttr();
  if (morph) { gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, morph, gl.STATIC_DRAW); morphAttr() }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null); return va;
}
/* the layout itself, for the buffer bound now (the body's buffers are shared by every cut body, 14d-cover) */
function charAttr() {
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, HUMV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, HUMV, 24);
  at(9, 4, gl.BYTE, false, 28); at(10, 4, gl.BYTE, false, 32); at(11, 4, gl.UNSIGNED_BYTE, true, 36); at(14, 4, gl.UNSIGNED_BYTE, true, 40);
}
const morphAttr = () => [3, 4, 5, 6, 13].forEach((l, k) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.SHORT, false, 30, k * 6) });
/* fingers ride the hand when the shader only has the 18 main bones */
function fold18(vtx, nv) { if (CHNB >= BN) return; for (let i = 0; i < nv; i++) for (let k = 0; k < 4; k++) { const o = i * HUMV + 24 + k; if (vtx[o] >= 18) vtx[o] = vtx[o] < 33 ? 7 : 10 } }

/* The woman's shape (morph 0) in human.bin also moves the skeleton: the whole body some 12 cm shorter, the shoulders
   lower and narrower with the arms swung in. Skinned on the rig's joints (one skeleton for everyone, 11-rig) that put
   the arms inside the body. So each part's own mean shift (the bone carrying it) is taken out of the morph, leaving only
   shape (breasts, waist, hips, a softer face, slimmer limbs), and a woman's rig is scaled down instead (FEM_K, 11-rig). */
const FEM_K = .935;
function femFix(vtx, mor, nv) {
  const dv = new DataView(mor.buffer, mor.byteOffset, mor.byteLength), bn = b => b == 17 ? 4 : b < 18 ? b : b < 33 ? 7 : 10;   // (the jaw goes with the head: a shift of its own hung every woman's mouth open)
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
/* the same bake moved the woman's jaw on its own, about a centimetre down from the rest of her face: her mouth hung open.
   Her lower lip is brought back to meet the upper one (the jaw's vertices by how much the jaw carries them). */
function jawFix(vtx, mor, nv) {
  const dv = new DataView(mor.buffer, mor.byteOffset, mor.byteLength), f = new Float32Array(vtx.buffer, vtx.byteOffset, nv * HUMV / 4), up = [0, 0, 0, 0], lo = [0, 0, 0, 0];
  const jaw = i => { let w = 0; for (let k = 0; k < 4; k++) if (vtx[i * HUMV + 24 + k] == 17) w += vtx[i * HUMV + 20 + k] / 255; return w };
  const W = new Float32Array(nv); for (let i = 0; i < nv; i++) W[i] = jaw(i);
  for (let i = 0; i < nv; i++) {
    if (vtx[i * HUMV + 36] < 128 || abs(f[i * HUMV / 4]) > .012 || W[i] > .1 && W[i] < .8) continue;   // (the lips, near the middle)
    const m = W[i] < .5 ? up : lo; for (let a = 0; a < 3; a++) m[a] += dv.getInt16(i * 30 + a * 2, true); m[3]++;
  }
  if (!up[3] || !lo[3]) return;
  const d = [0, 1, 2].map(a => up[a] / up[3] - lo[a] / lo[3]);
  for (let i = 0; i < nv; i++) if (W[i] > 0) for (let a = 0; a < 3; a++) { const o = i * 30 + a * 2; dv.setInt16(o, clamp(round(dv.getInt16(o, true) + d[a] * W[i]), -32767, 32767), true) }
}
/* the mouth's inside as the base mesh has it: the upper teeth end where the lips meet, so an open mouth showed none, and
   the tongue is a block that stands higher than the lower teeth. The upper row comes down a few millimetres (its edge
   lies behind the lower lip while the mouth is closed), the tongue lies flat between the lower teeth, its tip behind
   them. Byte 17 says which row a tooth is in, for its shape (13-charshader material 2). */
function mouthFix(vtx, nv) {
  const W = HUMV / 4, f = new Float32Array(vtx.buffer, vtx.byteOffset, nv * W);
  for (let i = 0; i < nv; i++) {
    const m = vtx[i * HUMV + 16], q = i * W;
    if (m == 2) { let j = 0; for (let k = 0; k < 4; k++) if (vtx[i * HUMV + 24 + k] == 17) j += vtx[i * HUMV + 20 + k]; const up = j < 128; vtx[i * HUMV + 17] = up ? 255 : 0; if (up) { f[q + 1] -= .0036; f[q + 2] += .0006 } else f[q + 1] -= .0012 }
    else if (m == 3) { const z = clamp((f[q + 2] - .0693) / .0714), y = f[q + 1] - 1.5819; f[q] *= .84 - .14 * z * z; f[q + 1] = 1.5795 + y * (.66 - .16 * z); f[q + 2] = .0693 + (f[q + 2] - .0693) * .90 }
  }
}
/* the seat moves as one piece from hip to hip: every point at the same height gets the same bone weights
   (the average across the whole width of the seat), so a stride or a bend cannot make one side pull away
   and leave a crease in the middle */
let SEATW=null;
function seatRegion(vtx,i,y,z,x){return vtx[i*HUMV+16]==0&&y>=.80&&y<=1.04&&z<.02&&z>-.25&&Math.abs(x)<.18}
function seatAvg(vtx,nv){
  const f=new Float32Array(vtx.buffer,vtx.byteOffset,nv*11),acc=new Float64Array(18);let cnt=0;
  for(let i=0;i<nv;i++){const o=i*HUMV,y=f[i*11+1],z=f[i*11+2],x=f[i*11];if(!seatRegion(vtx,i,y,z,x)||y<.835||y>1.025)continue;cnt++;for(let j=0;j<4;j++){const w=vtx[o+20+j];if(w)acc[vtx[o+24+j]]+=w}}
  if(cnt){const avg=Array.from(acc,v=>v/cnt);SEATW=[];for(let k=0;k<18;k++)if(avg[k]>.5)SEATW.push([avg[k],k]);SEATW.sort((a,c)=>c[0]-a[0]);SEATW=SEATW.slice(0,4);while(SEATW.length<4)SEATW.push([0,0])}
}
function seatEven(vtx,nv){
  if(!SEATW)return;const sm=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  const f=new Float32Array(vtx.buffer,vtx.byteOffset,nv*11);const sw=SEATW.reduce((s,q)=>s+q[0],0)||1;
  for(let i=0;i<nv;i++){const o=i*HUMV,y=f[i*11+1],z=f[i*11+2],x=f[i*11];if(!seatRegion(vtx,i,y,z,x))continue;
    const k=sm(.80,.835,y)*(1-sm(1.025,1.045,y));if(k<=.001)continue;
    const wt=new Float64Array(18);for(const [w,b] of SEATW)wt[b]+=w/sw*255*k;
    for(let j=0;j<4;j++){const w=vtx[o+20+j],bn=vtx[o+24+j];if(w)wt[bn]+=w*(1-k)}
    const T=[];for(let kk=0;kk<18;kk++)if(wt[kk]>.5)T.push([wt[kk],kk]);T.sort((a,c)=>c[0]-a[0]);const top=T.slice(0,4);while(top.length<4)top.push([0,0]);
    const sum=top.reduce((s,q)=>s+q[0],0)||1;let left=255;
    for(let j=3;j>=0;j--){const w=j?Math.round(top[j][0]/sum*255):left;left-=w;vtx[o+20+j]=Math.max(0,w);vtx[o+24+j]=top[j]?top[j][1]:0}
  }
}

function parseHuman(buf) {
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) != 'GWH1') throw Error('human.bin: bad file');
  const hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  let o = 8 + hl; const nv = H.nv;
  const vtx = new Uint8Array(buf.slice(o, o + nv * HUMV)); o += nv * HUMV;
  const mor = new Uint8Array(buf.slice(o, o + nv * 30)); o += nv * 30;
  const ni = H.lods.reduce((s, l) => s + l[1], 0), idx = new Uint16Array(buf.slice(o, o + ni * 2));
  /* the rig's rest pose comes from the mesh */
  for (const k in H.joints) HJ[k] = H.joints[k];
  HGRIP.L = H.hand.L.grip; HGRIP.R = H.hand.R.grip; HFING = {L: H.hand.L.f, R: H.hand.R.f};
  const f3 = v => v.map(x => x.toFixed(5)).join(',');
  HUMEYE = {L: {c: f3(H.eye.L.c), ax: f3(H.eye.L.ax)}, R: {c: f3(H.eye.R.c), ax: f3(H.eye.R.ax)}};
  HUMF = H.fieldUnit; HUMNECK = H.joints.nec[1] - .06;
  HUMLAND = {...H.land, hipX: HJ.hiL[0], ankX: HJ.anL[0], ankZ: HJ.anL[2]};
  if (!H.femFixed) femFix(vtx, mor, nv);
  buildShape(vtx, mor, nv);   // what thin and heavy look like (12b-build-shape)
  seatAvg(vtx, nv); seatEven(vtx, nv);
  jawFix(vtx, mor, nv);
  mouthFix(vtx, nv);
  gloveBake(vtx, nv);         // which of its points lie under gloves (14h)
  fold18(vtx, nv);
  /* the body's vertices stay on the CPU too: clothing layers are built on them (14b-outfit) */
  HUM = {va: charVAO(vtx, idx, mor), lods: H.lods, nv, head: H, cpu: {vtx, mor: new Uint8Array(mor), idx}}; OUTF.F = null;
}

/* builds every character mesh and program; called from buildAssets */
async function buildCharacters(tick) {
  const maxV = gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS);
  CHNB = maxV >= BN * 4 + 48 ? BN : 18;
  await tick('Waking people', .55);
  const buf = await loadBin('assets/models/human.bin' + (location.protocol == 'file:' ? '' : '?v=' + HUMVER), f => { $('lt').textContent = 'Waking people ' + round(f * 100) + '%' });
  parseHuman(buf);
  parseFeet(await loadBin('assets/models/feet.bin' + (location.protocol == 'file:' ? '' : '?v=' + HUMVER)));   // (14g-feet)
  const low = Q === QUAL.low ? 'LOWQ' : '';
  PR.ch = prog(charVS(CHNB), charFS(), low); PR.chD = prog(charVS(CHNB), charFS(), 'DEPTH'); PR.chM = prog(charVS(CHNB), charFS(), 'MASK');
  await Promise.all([handsLoad(low), facesLoad(low)]);   // 15h-near-hands.js, 16b-face.js
  beastPrograms(low);   // 19a-gorilla.js
  furPrograms(low, Q.ms ? 'A2C' : '');   // 19p-fur-shader.js: the monster, hair and beards
  tagProg();   // 14t-tags.js: the name tags people wear
  hairTexture();
  kitReset();
  await tick('Waking something else', .85);
  await beastBuild();   // 19a-gorilla.js
  { const had = paleP; await had; MS.pale = 0; paleP = null; if (had) await paleBuild() }   // 19-monster.js: the Pale One, when something shows it
  { const had = shrP; await had; MS.shr = 0; shrP = null; if (had) await shrikeBuild() }   // 19t: the Shrike, the same
  { const had = skinP; await had; MS.skin = 0; skinP = null; if (had || MS.skinW) await skinBuild() }   // 19w: the Skinwalker, the same
}

/* what an appearance asks of the body shader */
function hairOf(A) {
  const ht = A.hat | 0, fc = A.f | 0, hr = A.hair | 0, bd = A.beard | 0;
  const covered = ht == 3 || fc == 4 || fc == 9 || ghHood(A), hat = A.helm || ht > 0 && ht != 3;
  let t = [0, .0028, .0085, .0095, .0065, .0105, .0065, .013, .0095, .0085][hr];
  if (hat) t = min(t, .0022);
  const masked = fc == 2 || fc == 3 || fc == 4 || fc == 9;
  const beard = masked ? 0 : bd >= 2 ? (bd == 3 ? .0075 : .0048) : 0;
  const mous = masked ? 0 : bd >= 1 ? .0038 : 0;
  return [covered ? 0 : t, beard, mous, covered || hr == 0 ? 0 : 1];
}
/* the same with hair grown on the head: the skin under it only takes its colour, thin (.0004: painted, not padded) */
const grownOf = L => [0, L.bd >= 2 ? .0004 : 0, L.bd >= 1 ? .0004 : 0, L.hs > 1 ? 1 : 0];
const coverOf = A => [A.f == 1 || A.f == 8 ? 1 : 0, A.f == 4 ? 1 : 0, 0, 0];
const IRIS = [[.055, .028, .012], [.032, .016, .007], [.07, .05, .02], [.038, .05, .062], [.042, .05, .028], [.02, .012, .006]];
/* eye colour is not a choice: it follows from the rest of the look, darker eyes with darker skin */
const irisOf = A => A.sk > 4 ? IRIS[1] : IRIS[(A.sk * 7 + A.hc * 3 + (A.c1 || 0)) % 6];

const SHOWN_D = 2.5;   // metres: nearer than any distance below at which medium and high quality start to leave things out (low keeps its own savings)
/* draws characters for one pass. P is PR.ch (lit) or PR.chD (depth only); LU are the lighting uniforms */
function drawChars(P, vp, f, LU, cam, ents) {
  gl.useProgram(P.p); if (LU) setU(P, LU); setU(P, {uVP: vp, uSh: 0, uHnd: 0, uHandT: handT(), uFaceT: faceT(), uFace: 0});
  for (const l of [3, 4, 5, 6, 13]) gl.vertexAttrib3f(l, 0, 0, 0);
  gl.vertexAttrib4f(15, 0, 0, 0, 1);
  gl.vertexAttrib2f(12, 0, 0);   // nothing covered, unless a cut body says so (14d-cover)
  const main = !!LU, hq = Q === QUAL.high, K = {LU, vp, heat: P === PR.chH ? FURP.heat : null, cam};   // K: what the fur program needs once a pass (19p)
  for (const e of typeof drawSkinwalker == 'function' ? ents : ents.map(skinNow)/* (until its body is there, a Skinwalker as a person is drawn as one: 53e) */) try {
    if (f && !f(e.of || e)) continue; if (main && SCP.on && (e.of || e) === G.me) continue;   // (your eye is at the glass: 40g)
    const r = e.rig; if (!r || !r.B) continue;
    /* someone the picture is about (your person on the menu and the character screen, a portrait: e.show) is drawn as they
       are from close by in the woods, however far back a long lens puts the camera: beyond a few metres the plain body,
       the light clothes with their open seams, the plain hands and shoes were all that showed (owner message 246) */
    const far = cam ? dist(e.pos, cam) * (main && SCP.on ? SCP.z : 1) : 0, d = e.show ? min(far, SHOWN_D) : far;
    /* only your own first-person view hides your head, and only once the camera is inside it */
    const W = r.w, hide = main && (e.of || e) === CAMV.hide && W && W.hea && dist(cam, W.hea) < (e.fpv && r.DO && r.DO.w > .02 ? .9 /* bent over something, the eyes a little above the head */ : .5) * (r.k || 1) ? 1 : 0;
    setU(P, {uB: CHNB >= BN ? r.B : r.B.subarray(0, CHNB * 16), uHide: hide, uCut: e.cut || [0, 0, 0, 0], uOnly: e.only ?? -1, uTorn: 0, uPart: e.part || [0, 0, 0, 0]});
    K.hide = hide;
    if (main) setU(P, {uRw: wxBody(e)});
    if (e.mon) { if (isPale(e)) { if (MS.pale) withFur(P, K, e, F => drawMonster(e, F, main, d)); else paleBuild() } else if (isSkin(e)) { if (MS.skin) drawSkinwalker(P, K, e, main, d); else skinBuild() } else if (isShrike(e)) drawShrike(P, K, e, main, d); else drawBeast(e, P, K, main, d); continue }
    const A = apOn(e) || AP0, fem = A.sx ? 1 : 0;
    /* just arrived: shown once their worn things are built (a moment; 14-kit kitSoon) */
    if (!KITQ.now && kitWait(A)) continue;
    if (main) setU(P, {uPal: palOf(A), uTop: A.top, uBlood: (e.gore || 0) * goreK('skin'), uChr: e.chr || 0, uNose: lessGore() ? 0 : e.nos || 0, uLess: lessGore() ? 1 : 0, uWet: skinState(e), uIris: irisOf(A), uLook: r.look || [0, 0, 1, 0], uFem: fem, uGlv: A.gl | 0, uOut: OUTC[A.oc | 0] || OUTC[0]});
    /* hair, beard and brows grown on the head (17-hair) up to some way off; beyond that, and until they are ready, the
       skin's own painted ones */
    faceOf(e, A);
    const HL = hairLook(A), grown = P !== PR.chH && d < (main ? (hq ? 32 : Q === QUAL.low ? 14 : 22) : 14) ? hairNow(A) : null;
    setU(P, {uKind: 0, uMorph: morphOf(A), uBlink: r.blink || 0, uHair: grown ? grownOf(HL) : hairOf(A), uCover: coverOf(A)});
    let lod = main ? (d < (hq ? 6 : 3.5) ? 0 : d < 15 ? 1 : d < 38 ? 2 : 3) : (d < 9 ? 2 : 3);
    /* phones: the coarser body, but a face at talking distance keeps its lids and lips */
    if (main && Q === QUAL.low && (d > 2 || hide)) lod = max(lod, 1);
    /* what is worn, and the body without the parts it covers (14d-cover): always together, so skin is never drawn under
       cloth. Someone with a lost limb, torn or in pieces also gets the inside of the covered parts (never their outside) */
    const ends = main || d < 14 ? feetOf(A, main && d < (hq ? 7 : 3.5)) : null;   // the feet in what they wear (14g-feet)
    const near = d < (hq ? 9 : 6), hurt = e.only >= 0 || e.gib && e.gib != 'wipe' || e.headless || e.torn || (e.cut && e.cut.some(x => x)), wn = wornFor(e, A, near);
    if (wn && wn.b) lod = clamp(lod, wn.b.l0, wn.b.l1);
    setU(P, {uCov: wn && wn.b && !hurt ? 1 : 0});
    /* their own face, near enough to know them by it (16b-face) */
    const ps = d < (hq ? 12 : Q === QUAL.low ? 6 : 8) && P !== PR.chH ? personNow(A) : null, X = r.ex || [0, 0, 0];
    setU(P, {uBr: r.bre || 0, uEx: [X[0], X[1], X[2], r.mo || 0], uAged: ps ? ps.old : .12, uBrw: ps && HL.brows ? ps.brow : [2, 0, 0, 1]});
    const bodyVA = va => { gl.bindVertexArray(va); shapeBind(va, ps); setU(P, {uFace: ps ? 1 : 0}) };
    const glove = A.gl && (main || d < 9) ? gloveOf(A, lod) : null;
    /* (a hand in a glove is the glove's own shape: the fine bare hand would stand out through it) */
    const nh = P === PR.ch && !glove && nearHands(e, d);
    const mesh = m => { gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); ST.dc++; ST.tri += m.n / 3 };
    const feet = () => {
      if (glove && glove.n) { setU(P, {uKind: 1}); mesh(glove); setU(P, {uKind: 0}) }
      if (!ends) return;
      mesh(ends.skin); if (ends.shoe) { setU(P, {uKind: 1}); mesh(ends.shoe); setU(P, {uKind: 0}) } };
    const body = () => {
      feet(); if (ends) setU(P, {uEnds: [1, ends.cut]});
      if (nh) setU(P, {uHnd: 1}); body1(); if (nh) setU(P, {uHnd: 0, uFace: 0});
      if (ends) setU(P, {uEnds: [0, 0]}); if (nh) drawHands();
    };
    const body1 = () => {
      if (!wn || !wn.b) { const L = HUM.lods[lod]; bodyVA(HUM.va); gl.drawElements(gl.TRIANGLES, L[1], gl.UNSIGNED_SHORT, L[0] * 2); ST.dc++; ST.tri += L[1] / 3; setU(P, {uFace: 0}); return }
      const L = wn.b.lods[lod], I = wn.b.inner[lod]; bodyVA(wn.b.va); gl.drawElements(gl.TRIANGLES, L[1], gl.UNSIGNED_SHORT, L[0] * 2); ST.dc++; ST.tri += L[1] / 3;
      if (hurt && main && I[1]) { const c = gl.isEnabled(gl.CULL_FACE); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, I[1], gl.UNSIGNED_SHORT, I[0] * 2); gl.cullFace(gl.BACK); if (!c) gl.disable(gl.CULL_FACE) }
      setU(P, {uFace: 0});
    };
    const kit = () => { if (!main && d > 14) return; const k = kitFor(A, d < (hq ? 8 : 5)); if (k.n) { setU(P, {uKind: 1}); gl.bindVertexArray(k.va); gl.drawElements(gl.TRIANGLES, k.n, k.t, 0); ST.dc++; ST.tri += k.n / 3; setU(P, {uKind: 0}) } };
    /* clothing layers and the scarf (14b-outfit): drawn with the body's cuts, morphs and bones, so they part and fall with it */
    const outfit = () => { const o = wn && wn.o; if (!o || !o.n) return; setU(P, {uKind: 1, uSway: swayOf(e), uGr: hangGround(r)}); gl.bindVertexArray(o.va); gl.drawElements(gl.TRIANGLES, o.n, o.t, 0); ST.dc++; ST.tri += o.n / 3; setU(P, {uKind: 0}) };
    const hair = part => { if (grown && !hide) withFur(P, K, e, F => drawHair(e, A, grown, F, main, d, HL.hs, HL.bd, HL.brows), part) };
    if (e.only >= 0) { body(); outfit(); continue }
    if (e.gib == 'head') { setU(P, {uPart: [2, 0, 0, 0]}); body(); outfit(); kit(); hair([2, 0, 0, 0]); continue }
    if (e.headless && !lessGore()/* less gore: the head stays on, 80b-age */) { setU(P, {uPart: [-2, 0, 0, 0]}); body(); outfit(); continue }
    if (e.torn) { setU(P, {uTorn: 1, uPart: [1, HUMSPLIT + .01, .05, 0]}); body(); outfit(); setU(P, {uTorn: -1, uPart: [-1, HUMSPLIT - .01, .05, 0]}); body1(); outfit(); /* (the near hands once, with the chest) */ setU(P, {uTorn: 0, uPart: [0, 0, 0, 0]}); kit(); hair(); continue }
    body(); outfit(); kit(); hair();
  } catch (x) { oops('person draw', x) }/* one figure that fails is skipped, never the rest (00-core) */
}
/* loose cloth (ghillie strips, scarf ends, hems) swings with how fast someone moves: [velocity, speed 0..1] */
function swayOf(e) { const v = e.vel || [0, 0, 0], p = e.pos || v, w = wxUnder(p) ? 0 : wxGust(p[0], p[2]), g = 2.2 * w/* loose cloth and fur stream in the wind too (31b) */, x = v[0] - WX.wd[0] * g, z = v[2] - WX.wd[1] * g; return [x, v[1], z, clamp(hypot(x, v[1], z) / 6)] }
