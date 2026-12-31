/* ===== Faces: no two alike, skin up close, and what they feel =====
   assets/models/faces.bin and face.webp (scripts/human/bake_faces.py) hold, for the body's own vertices: where each lies
   on a skin map of the face, some forty shape targets for the head, and three expressions.
   Everyone has their own face: it follows from their name, their skin tone and their sex, so it is the same on every
   screen and in every picture. For people near the eye the body's shape (13-charshader's morphs) and the face are added
   up here once, with proper normals, into one small buffer per person; the four morph slots that frees carry the
   expressions. Far off, the shared body does. */
const FACES = {uv: null, w: null, T: null, tx: null, no: null, eb: null, made: new Map(), last: new Map(), n: 0, job: null};
const FACETU = 9;                          // the texture unit of the skin map
const faceT = () => T(FACES.tx || FACES.no || (FACES.no = tex2(1, 1, gl.RGBA8)), FACETU);

async function facesLoad(low) {
  Object.assign(FACES, {T: null, tx: null, no: null, eb: null, job: null}); FACES.made.clear(); FACES.last.clear();
  const v = location.protocol == 'file:' ? '' : '?v=' + HUMVER;
  try {
    const [bin, pic] = await Promise.all([loadBin('assets/models/faces.bin' + v), loadBin('assets/models/face.webp' + v)]);
    facesParse(bin);
    const img = await createImageBitmap(new Blob([pic], {type: 'image/webp'}), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'});
    FACES.tx = skinMap(img, low ? 2 : 1); img.close && img.close();
  } catch (x) { FACES.T = null; console.warn('Grimwood.Party: faces not loaded, everyone has the plain one:', x && x.message) }
}
function facesParse(buf) {
  const dv = new DataView(buf), hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), nv = H.nv;
  if (nv != HUM.nv) throw Error('faces.bin does not belong to this human.bin');
  let o = 8 + hl;
  FACES.uv = new Uint16Array(buf.slice(o, o + nv * 4)); FACES.w = new Uint8Array(buf.slice(o + nv * 4, o + nv * 5)); o += H.uv;
  /* the expressions, for every vertex (three moves of three shorts): one buffer for all people */
  const ne = H.ne, at = new Uint16Array(buf.slice(o, o + ne * 2)), ev = new Int16Array(buf.slice(o + ne * 2 + (ne * 2 % 4), o + ne * 2 + (ne * 2 % 4) + ne * 18)), E = new Int16Array(nv * 10);
  for (let i = 0; i < ne; i++) for (let k = 0; k < 9; k++) E[at[i] * 10 + k] = ev[i * 9 + k];
  o += H.ex;
  FACES.eb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, FACES.eb); gl.bufferData(gl.ARRAY_BUFFER, E, gl.STATIC_DRAW);
  FACES.T = {}; for (const [k, off, n, unit] of H.targets) FACES.T[k] = {n, unit, i: new Uint16Array(buf.slice(o + off, o + off + n * 2)), d: new Int8Array(buf.slice(o + off + n * 2, o + off + n * 5))};
}
/* a skin map as a texture: top half the slope of the skin, bottom half its colour. Phones keep it at half size */
function skinMap(img, div) {
  let w = img.width, h = img.height, src = img;
  if (div > 1) { w /= div; h /= div; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); src = c }
  const t = tex2(w, h, gl.RGBA8, {mips: 7});
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return t;
}

/* ---------- whose face ---------- */
/* a look (e.ap) remembers its face: _f, out of sight of everything that stores or sends looks */
function faceOf(e, A) {
  /* (you in the menu and at the mirror wear no name, but your own face) */
  const n = e.name || (A === ME.ap || e.id === 98 ? myName() : '');
  if (e._fn !== n || e._fa !== A) { e._fn = n; e._fa = A; if (A !== AP0) Object.defineProperty(A, '_f', {value: n ? 1 + (hashStr(n.toLowerCase()) >>> 0) % 997 : 0, writable: true, configurable: true, enumerable: false}) }
  return A._f | 0;
}
const faceKey = A => FACES.T ? [A._f | 0, A.sx > .5 ? 1 : 0, A.sk | 0, faceTight(A)].join('.') : '';
/* under a mask or a hood pulled tight the features give way */
const faceTight = A => { const f = A.f | 0; return f && f != 5 && f != 6 ? 1 : 0 };
/* how much of each target makes this face: [[name, weight]] and how old it is */
function faceRecipe(A) {
  const f = A._f | 0, w = A.sx > .5, s = w ? 'f' : 'm', r = rng32(f * 7919 + (w ? 13 : 0) + 5), R = [], put = (k, v) => { if (abs(v) > .02) R.push([k, v]) };
  if (!f) return {R, old: .12, brow: w ? [.10, .74, .1, .85] : [.02, .82, -.2, 1.05]};
  const g = () => { let q = 0; for (let i = 0; i < 4; i++) q += r(); return (q - 2) * .87 };   // about -1..1, mostly small
  /* where the family comes from goes with the skin, loosely */
  const sk = A.sk | 0, u = r(); let c = 0, a = 0, af = 0;
  if (sk <= 1) { u < .8 ? c = .9 : (c = .4, a = .5) } else if (sk <= 3) { u < .4 ? c = .8 : u < .75 ? a = .9 : (c = .3, a = .3, af = .3) } else if (sk == 4) { u < .5 ? (a = .5, af = .4) : (c = .45, af = .45) } else { af = .95; if (u < .25) { af = .6; c = .3 } }
  put('ca' + s, c); put('as' + s, a); put('af' + s, af);
  const old = r() < .22 ? .45 + .4 * r() : .28 * r() * r(); put('old' + s, old * .9);
  const pr = (k, amp, lo = -1, hi = 1) => { const v = clamp(g() * amp, lo, hi); put(k + (v < 0 ? '-' : '+'), abs(v)) };
  pr('nw', .55); pr('nb', .4, -.6, .4); pr('nl', .35, -.3, .4); pr('nd', .35, -.35, .4); pr('nh', w ? .35 : .6, -.5, .7); pr('nt', .45, -.3, .6);
  pr('mw', .45); pr('ul', .5, -.7, .5); pr('ll', .4, -.6, .4); pr('ma', .4, -.5, .5);
  pr('cw', w ? .25 : .4, -.6, w ? .15 : .4); pr('ch', .3, -.6, .3); pr('cp', .45, -.5, .5); pr('cb', .55, -.8, .6); pr('cv', .5, -.8, .5);
  pr('es', .4, -.5, .4); pr('et', .7); pr('ef', .5, -.6, .7); pr('eb', .5, -.6, .8); pr('br', w ? .2 : .3, -.6, w ? .1 : .3); pr('ba', .3, -.35, .4);
  pr('hf', .35, -.6, .4); pr('hs', .3, -.4, .4); pr('ht', .25, -.6, .3); pr('er', .5, -.6, .5);
  if (faceTight(A)) for (const q of R) q[1] *= .3;
  /* brows: how much of them grows, how dark they stand, how arched they are, how thick */
  return {R, old, brow: [clamp((w ? .11 : .0) + .13 * g(), -.03, .32), clamp((w ? .74 : .84) + .12 * g(), .42, .92), clamp((w ? .25 : -.35) + .8 * g(), -1.2, 1.2), clamp((w ? .84 : 1.08) + .3 * g(), .58, 1.45)]};
}
/* what this face adds to every vertex (metres), or null for the plain one */
function faceDelta(A) {
  if (!FACES.T || !(A._f | 0)) return null;
  const D = new Float32Array(HUM.nv * 3);
  for (const [k, w] of faceRecipe(A).R) {
    const t = FACES.T[k]; if (!t) continue; const u = t.unit * w, d = t.d, ix = t.i;
    for (let i = 0; i < t.n; i++) { const o = ix[i] * 3, q = i * 3; D[o] += d[q] * u; D[o + 1] += d[q + 1] * u; D[o + 2] += d[q + 2] * u }
  }
  return D;
}

/* ---------- one person's own shape, for the GPU ---------- */
const FACEV = 20;                          // bytes a vertex: 0 move (3 shorts, 1/10 mm) | 8 normal, AO | 12 map u, v, share, 0 (shorts)
function personShape(A) {
  if (!FACES.T || !FACES.tx) return null;
  const k = shapeKey(A), h = FACES.made.get(k); if (h) { h.used = frameNo; return h }
  /* a new face is worked out over a few frames, one step of one face a frame: a crowd walking in never stops the picture */
  const now = KITQ.now || window.__T && !window.__KITLAZY; let j = FACES.job;
  if (!now && (FACES.fr === frameNo || j && j.k != k && frameNo - j.used < 30)) return null;   // (one that nobody asks for any more makes way)
  if (!j || j.k != k) j = FACES.job = {k, g: personGen({...A, _f: A._f}, k)};
  FACES.fr = frameNo;
  j.used = frameNo; let r; do r = j.g.next(); while (!r.done && now);
  if (!r.done) return null; FACES.job = null; return r.value;
}
/* the same face at another build is kept on until this one is ready: dragging the build never shows the plain face */
const personNow = A => { const p = personShape(A); if (p) return p; const o = FACES.made.get(FACES.last.get(shapeSoft(shapeKey(A)))); if (o) o.used = frameNo; return o || null };
function* personGen(A, k) {
  const B = headShape(A); yield;
  const nv = HUM.nv, P = B.P, src = HUM.cpu.vtx, f = new Float32Array(src.buffer, src.byteOffset, nv * HUMV / 4), W = HUMV / 4, N = new Float32Array(nv * 3), I = HUM.cpu.idx, L = HUM.lods[0];
  for (let t = L[0]; t < L[0] + L[1]; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z;
  }
  yield;
  const buf = new ArrayBuffer(nv * FACEV), i16 = new Int16Array(buf), u16 = new Uint16Array(buf), i8 = new Int8Array(buf);
  for (let i = 0; i < nv; i++) {
    const o = i * FACEV, q = i * 3, l = hypot(N[q], N[q + 1], N[q + 2]);
    for (let a = 0; a < 3; a++) { i16[o / 2 + a] = clamp(round((P[q + a] - f[i * W + a]) * 1e4), -32767, 32767); i8[o + 8 + a] = l > 1e-12 ? round(N[q + a] / l * 127) : src[i * HUMV + 12 + a] << 24 >> 24 }
    i8[o + 11] = src[i * HUMV + 15]; u16[o / 2 + 6] = FACES.uv[i * 2]; u16[o / 2 + 7] = FACES.uv[i * 2 + 1]; u16[o / 2 + 8] = FACES.w[i] * 257;
  }
  yield;
  const RC = faceRecipe(A), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  const r = {b, id: ++FACES.n, used: frameNo, old: RC.old, brow: RC.brow}; FACES.made.set(k, r); FACES.last.set(shapeSoft(k), k); if (FACES.last.size > 64) FACES.last.delete(FACES.last.keys().next().value);
  if (FACES.made.size > 24) { let x = null, u = Infinity; for (const [q, o] of FACES.made) if (q != k && o.used < u) { u = o.used; x = q } gl.deleteBuffer(FACES.made.get(x).b); FACES.made.delete(x) }
  return r;
}
/* points a body's vertex array (the whole one or a cut one, 14d-cover) at a person's shape, or back at the shared one */
const SHAPED = new WeakMap();
function shapeBind(va, p) {
  const id = p ? p.id : 0; if ((SHAPED.get(va) || 0) === id) return; SHAPED.set(va, id);
  const [vb, mb] = VAOBUF.get(HUM.va), S = gl.SHORT;
  if (p) {
    gl.bindBuffer(gl.ARRAY_BUFFER, p.b); gl.vertexAttribPointer(3, 3, S, false, FACEV, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, FACEV, 8);
    gl.enableVertexAttribArray(15); gl.vertexAttribPointer(15, 4, gl.UNSIGNED_SHORT, true, FACEV, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, FACES.eb); for (let k = 0; k < 3; k++) gl.vertexAttribPointer(4 + k, 3, S, false, 20, k * 6);
  } else {
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.vertexAttribPointer(1, 4, gl.BYTE, true, HUMV, 12); gl.disableVertexAttribArray(15);
    gl.bindBuffer(gl.ARRAY_BUFFER, mb); for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 3, S, false, 30, k * 6);
  }
}

/* ---------- what a face shows ----------
   ex: [worry and fear, strain and pain, lips forward], each eased. The lids are never held wide for nothing: at rest
   they hang a little, they follow the eyes down, and only fear opens them. */
Rig.prototype.mood = function (e, dt) {
  const X = this.ex || (this.ex = [0, 0, 0]), st = e.state, c = this.clk || 0, w = [0, 0, 0];
  if (st == 'dead') { w[0] = .12; }
  else if (st == 'held' || st == 'pinned') { w[0] = .55 + .35 * sin(c * 2.3); w[1] = .75 - .5 * sin(c * 2.3) }
  else {
    const near = this.dread(e, dt);
    w[0] = near;
    const pain = max(e.hurtT != null ? smooth(2.2, .2, G.t - e.hurtT) : 0, st == 'down' ? .45 + .2 * sin(c * 1.3) : 0, st == 'crawl' ? .5 : 0);
    const effort = max(smooth(3.6, 5.6, this.sp || 0) * .35, e.anim && !e.mon ? .55 : 0, e.aim ? .4 : 0);
    w[1] = max(pain, effort); w[0] = max(w[0] * (1 - .6 * w[1]), pain * .25);
    if (e.scrT != null && G.t - e.scrT < 1.6 && G.t >= e.scrT) { w[0] = 1; w[1] = .25 }
    /* small things cross a calm face too */
    w[0] = max(w[0], .10 * max(0, sin(c * .31 + (e.seed || 0) * 9))); w[1] = max(w[1], .12 * max(0, sin(c * .23 + (e.seed || 0) * 5) - .3));
  }
  w[2] = max(this.said || 0, this.px ? this.px.b.say || 0 : 0);
  for (let k = 0; k < 3; k++) X[k] = damp(X[k], w[k], k == 2 ? 14 : 5, dt);
};
/* how frightened: the monster close by and in the open */
Rig.prototype.dread = function (e, dt) {
  this.drT = (this.drT ?? random() * .5) - dt;
  if (this.drT <= 0) {
    this.drT = .4; let v = 0;
    if (G.phase == 'play') for (const m of G.ents) if (m.mon && m.state != 'dead' && monShown(m)) v = max(v, smooth(26, 6, dist(m.pos, e.pos)));
    if ((e.life ?? 100) < 35) v = max(v, .35);
    this.dr = v;
  }
  return this.dr || 0;
};
/* what the eyes are on: the monster when it is near, else whoever is close and in front. The turn of the eye from
   straight ahead [right-left, up-down] in the head's own frame, or null (they look where the head looks) */
Rig.prototype.gaze = function (e, dt) {
  const W = this.w, Rh = this.P.Rh; if (!W || !W.hea || !Rh || e.state == 'dead' || this.rag) return null;
  this.gzT = (this.gzT ?? random() * .4) - dt;
  if (this.gzT <= 0) {
    this.gzT = .3 + random() * .5; let v = .12; this.gz = null;   // (now and then nobody is worth a look)
    for (let m of G.ents) {
      m = skinNow(m); if (m === e || !m.rig || !m.rig.w || !m.rig.w.hea) continue; const d = dist(m.pos, e.pos); if (d > (m.mon ? 30 : 9)) continue;
      const s = m.mon ? 3 - d / 15 : (1 - d / 9) * (.5 + random()); if (s > v) { v = s; this.gz = m }
    }
  }
  const m = this.gz, h = m && m.rig && m.rig.w && m.rig.w.hea; if (!h || G.ents.indexOf(m.of || m) < 0) return null;
  const q = m3v(m3t(Rh), norm(sub(h, W.hea))); if (q[2] < .55) return null;
  return [clamp(q[0] / q[2], -.6, .6), clamp(q[1] / q[2], -.4, .35)];
};
