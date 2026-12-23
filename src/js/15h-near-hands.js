/* ===== Hands seen from close by =====
   The body's own hands are a few hundred triangles: fine across a clearing, poor when they fill your view. Near the eye
   (always for your own in first person) they are drawn instead as a mesh of their own, baked by scripts/human/bake_hands.py
   from the same body at four times the detail, with a skin map: creases, knuckles, tendons, veins, nails.
   Same bones, same shape morphs, same shader (material 5 in 13-charshader). The body's skin below the cuff is left out
   then (uHnd), and the wrist runs a few centimetres up inside the sleeve, so no join is ever in sight. */
const HANDS = {va: null, n: 0, tx: null, no: null, info: null};
const HANDTU = 10;                         // the texture unit of the skin map
const handT = () => T(HANDS.tx || HANDS.no || (HANDS.no = tex2(1, 1, gl.RGBA8)), HANDTU);

async function handsLoad(low) {
  HANDS.va = null; HANDS.tx = null; HANDS.no = null;   // (a lost picture context took the old ones with it)
  const v = location.protocol == 'file:' ? '' : '?v=' + HUMVER;
  try {
    const [mesh, pic] = await Promise.all([loadBin('assets/models/hands.bin' + v), loadBin('assets/models/hands.webp' + v)]);
    handsMesh(mesh);
    const img = await createImageBitmap(new Blob([pic], {type: 'image/webp'}), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'});
    handsMap(img, low ? 2 : 1); img.close && img.close();
  } catch (x) { HANDS.va = null; console.warn('Grimwood.Party: near hands not loaded, the plain ones are used:', x && x.message) }
}

function handsMesh(buf) {
  const dv = new DataView(buf), hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), nv = H.nv;
  let o = 8 + hl;
  const L = new Uint8Array(buf, o, nv * HUMV), LM = new Int16Array(buf.slice(o + nv * HUMV, o + nv * (HUMV + 30))); o += nv * (HUMV + 30); o += -(nv * 74) & 3;
  const I = new Uint16Array(buf.slice(o, o + H.ni * 2));
  /* the right hand mirrors the left: across x, with its own bones, wound the other way */
  const V = new Uint8Array(nv * 2 * HUMV), M = new Int16Array(nv * 2 * 15), X = new Uint16Array(H.ni * 2);
  V.set(L); V.set(L, nv * HUMV); M.set(LM); M.set(LM, nv * 15); X.set(I);
  const f = new Float32Array(V.buffer), s = new Int8Array(V.buffer);
  for (let i = nv; i < nv * 2; i++) {
    f[i * HUMV / 4] *= -1; s[i * HUMV + 12] *= -1;
    for (let k = 0; k < 4; k++) { const b = i * HUMV + 24 + k; V[b] += V[b] >= 18 ? 15 : 3 }
    for (let k = 0; k < 5; k++) M[i * 15 + k * 3] *= -1;
  }
  for (let i = 0; i < H.ni; i += 3) { X[H.ni + i] = I[i] + nv; X[H.ni + i + 1] = I[i + 2] + nv; X[H.ni + i + 2] = I[i + 1] + nv }
  fold18(V, nv * 2);
  HANDS.va = charVAO(V, X, M); HANDS.n = H.ni; HANDS.info = H;
  gripAxes(H);   // 15g-grip.js
}
/* the skin map: top half the slope of the skin, bottom half its colour. Phones keep it at half size */
function handsMap(img, div) {
  let w = img.width, h = img.height, src = img;
  if (div > 1) { w /= div; h /= div; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); src = c }
  HANDS.tx = tex2(w, h, gl.RGBA8, {mips: 7});
  gl.bindTexture(gl.TEXTURE_2D, HANDS.tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
}
/* from how far this person's hands are the near ones; your own always, in first person */
const nearHands = (e, d) => HANDS.va && HANDS.tx && !e.mon && (d < (Q === QUAL.high ? 7 : Q === QUAL.med ? 4 : 1.6) || e === CAMV.hide);
/* one hand (0 left, 1 right) or both */
function drawHands() {
  gl.bindVertexArray(HANDS.va); gl.drawElements(gl.TRIANGLES, HANDS.n * 2, gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += HANDS.n * 2 / 3;
}
/* where the near hands start on the arm: a point and the direction down the forearm, for the shaders (rest pose, left) */
const handsGLSL = () => { const d = norm(sub(HJ.wrL, HJ.elL)), v = a => 'vec3(' + a.map(x => x.toFixed(5)).join(',') + ')'; return `dot(vec3(abs(p.x),p.yz)-${v(HJ.wrL)},${v(d)})>-.055&&abs(p.x)>.3` };
