/* ===== Where worn things lie on a dressed body, and the thin things that are drawn there =====
   (docs/work/names.md section 1, docs/work/worn-gear.md section 1)
   A necklace, a sling, a belt or a pouch lies on whatever is outermost at its place: skin, a shirt, a coat, a poncho.
   So a look's surface (the coarse body and the coarse outfit, 14b-outfit, in the wearer's own shape) is asked with rays
   from outside, once per look. What comes back is a point of that surface with its own skin weights, so it moves with
   the bones exactly as the cloth under it does, in every pose, also lying dead.
   Straps, chains and small tags of everyone are then written into one buffer each frame and drawn with one call. */
const WORNF = {fits: new Map(), surf: new Map()};

/* ---------- the surface of a look ---------- */
/* a mesh in the character layout as positions in the wearer's shape, with its triangles sorted by height */
const WBIN = .03, WY0 = .7, WYN = 32;
function wornMesh(src, mw, keep) {
  const n = src.u8.length / HUMV, f = new Float32Array(src.u8.buffer, src.u8.byteOffset, n * HUMV / 4), W = HUMV / 4, mo = src.mor ? new Int16Array(src.mor.buffer, src.mor.byteOffset, n * 15) : null;
  const w1 = max(mw[1], 0), w2 = max(-mw[1], 0), P = new Float32Array(n * 3), ok = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const y = f[i * W + 1]; if (y < WY0 || y > 1.62 || !keep(src.u8, i, f)) continue; ok[i] = 1;
    for (let k = 0; k < 3; k++) { let v = f[i * W + k]; if (mo) { const q = i * 15 + k; v += (mo[q] * mw[0] + mo[q + 3] * w1 + mo[q + 6] * w2 + mo[q + 9] * mw[3]) * 1e-4 } P[i * 3 + k] = v }
  }
  const bins = Array.from({length: WYN}, () => []), ix = src.ix;
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t], b = ix[t + 1], c = ix[t + 2]; if (!ok[a] || !ok[b] || !ok[c]) continue;
    const ya = P[a * 3 + 1], yb = P[b * 3 + 1], yc = P[c * 3 + 1], j0 = max(0, floor((min(ya, yb, yc) - WY0) / WBIN)), j1 = min(WYN - 1, floor((max(ya, yb, yc) - WY0) / WBIN));
    for (let j = j0; j <= j1; j++) bins[j].push(a, b, c);
  }
  return {src, P, f, bins};
}
/* the arms and the head are not looked for (nothing is slung round them); a tent's cloth (poncho, cloak) lies over the
   arms and all of it counts; the loose strips of a ghillie suit and a scarf are not what a strap lies on */
const wornBody = (u8, i) => { let w = 0; for (let k = 0; k < 4; k++) { const b = u8[i * HUMV + 24 + k]; if (b == 4 || b == 17 || b == 6 || b == 7 || b == 9 || b == 10 || b >= 18) w += u8[i * HUMV + 20 + k]; else if (b == 5 || b == 8) w += u8[i * HUMV + 20 + k] * .7 } return w < 150 && u8[i * HUMV + 16] == 0 };
const wornCloth = (u8, i) => { const m = u8[i * HUMV + 16]; if (m == 22 || m == 23) return false; if (m == 17 && u8[i * HUMV + 41] > 0) return false; return m == 21 || m == 24 ? true : wornArm(u8, i) < 170 };
const wornArm = (u8, i) => { let w = 0; for (let k = 0; k < 4; k++) { const b = u8[i * HUMV + 24 + k]; if (b >= 5 && b <= 10 || b >= 18) w += u8[i * HUMV + 20 + k] } return w };
/* from o along d (unit): the first surface met. {p: there, in the wearer's shape; r: the same at rest without it (what
   the character shader calls vR); n, w, b: normal, weights, bones; cloth: on the outfit, not the body; hang} */
function wornRay(S, o, d, far = .6) {
  let best = far, hit = null;
  const y0 = min(o[1], o[1] + d[1] * far), y1 = max(o[1], o[1] + d[1] * far), j0 = clamp(floor((y0 - WY0) / WBIN), 0, WYN - 1), j1 = clamp(floor((y1 - WY0) / WBIN), 0, WYN - 1);
  for (const M of S) for (let j = j0; j <= j1; j++) {
    const T_ = M.bins[j], P = M.P;
    for (let t = 0; t < T_.length; t += 3) {
      const a = T_[t] * 3, b = T_[t + 1] * 3, c = T_[t + 2] * 3;
      const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
      const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (abs(det) < 1e-12) continue;
      const tx = o[0] - P[a], ty = o[1] - P[a + 1], tz = o[2] - P[a + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue;
      const s = (e2x * qx + e2y * qy + e2z * qz) / det; if (s < 0 || s >= best) continue;
      best = s; hit = [M, T_[t], T_[t + 1], T_[t + 2], u, v];
    }
  }
  if (!hit) return null;
  const [M, a, b, c, u, v] = hit, W = HUMV / 4, u8 = M.src.u8, i8 = new Int8Array(u8.buffer, u8.byteOffset), g = [1 - u - v, u, v], L = [a, b, c], mixv = f => [0, 1, 2].map(k => g[0] * f(a, k) + g[1] * f(b, k) + g[2] * f(c, k));
  let n = norm(mixv((i, k) => i8[i * HUMV + 12 + k])); if (dot(n, d) > 0) n = mul(n, -1);
  const [w, bo] = wbMix(L.map((i, j) => [g[j], [0, 1, 2, 3].map(k => u8[i * HUMV + 20 + k]), [0, 1, 2, 3].map(k => u8[i * HUMV + 24 + k])]));
  return {p: madd(o, d, best), r: mixv((i, k) => M.f[i * W + k]), n, w: w.map(x => x / 255), b: bo.map(x => x < BN && CHNB < BN && x >= 18 ? (x < 33 ? 7 : 10) : x), cloth: M.cloth, hang: M.cloth ? max(...L.map(i => abs(i8[i * HUMV + 31]))) / 127 : 0};   // (hang: how much of it the shader lets fall, 13b-hang)
}
/* the surface of a look, or null while its outfit is still being built (14b-outfit builds the coarse ones first) */
function wornSurf(A) {
  if (!HUM || !HUM.cpu) return null;
  const mw = morphOf(A), k = outfitKey(A) + '|' + mw.map(x => round(x * 40)).join(); let S = WORNF.surf.get(k); if (S) return S;
  const L = HUM.lods[0], body = {u8: HUM.cpu.vtx, mor: HUM.cpu.mor, ix: HUM.cpu.idx.subarray(L[0], L[0] + L[1])};
  let o = null; if (hasOutfit(A)) { o = OUTF.far.get(outfitKey(A)); if (!o) { outfitFor(A, 0); return null } }
  S = [wornMesh(body, mw, wornBody)]; S[0].cloth = 0;
  if (o && o.srf) { const M = wornMesh(o.srf, mw, wornCloth); M.cloth = 1; S.push(M) }
  S.key = k; WORNF.surf.set(k, S); if (WORNF.surf.size > 3) WORNF.surf.delete(WORNF.surf.keys().next().value);   // (big, and only asked while a look is fitted)
  return S;
}
/* what is worked out once for a look: name -> f(S, A). Kept for a few dozen looks */
function wornFit(A, name, f) {
  const k = name + '|' + outfitKey(A) + '|' + morphOf(A).map(x => round(x * 40)).join(); let r = WORNF.fits.get(k); if (r !== undefined) return r;
  const S = wornSurf(A); if (!S) return null;
  r = f(S, A); WORNF.fits.set(k, r); if (WORNF.fits.size > 160) WORNF.fits.delete(WORNF.fits.keys().next().value); return r;
}
function wornReset() { WORNF.fits.clear(); WORNF.surf.clear() }

/* ---------- a fitted point on the living body ---------- */
/* the breath lifts cloth and what lies on it alike (the vertex shader's own sum, 13-charshader) */
function wornBreath(p, br) {
  if (!(br > 0)) return p;
  const k = smooth(1.02, 1.2, p[1]) * smooth(1.46, 1.33, p[1]) * smooth(.23, .16, abs(p[0])) * br;
  return k ? [p[0] + p[0] * 5 * k, p[1] + .3 * k, p[2] + (.25 + .75 * smooth(-.03, .09, p[2])) * k] : p;
}
/* where fitted point q (lifted off the surface by h) is now, for a rig with bone matrices B */
function wornAt(B, q, h = 0, br = 0) {
  const p = wornBreath(h ? madd(q.p, q.n, h) : q.p, br), o = [0, 0, 0];
  for (let k = 0; k < 4; k++) { const w = q.w[k]; if (!w) continue; const m = q.b[k] * 16; for (let a = 0; a < 3; a++) o[a] += w * (B[m + a] * p[0] + B[m + 4 + a] * p[1] + B[m + 8 + a] * p[2] + B[m + 12 + a]) }
  return o;
}
/* a direction at that point */
function wornDir(B, q, v) {
  const o = [0, 0, 0];
  for (let k = 0; k < 4; k++) { const w = q.w[k]; if (!w) continue; const m = q.b[k] * 16; for (let a = 0; a < 3; a++) o[a] += w * (B[m + a] * v[0] + B[m + 4 + a] * v[1] + B[m + 8 + a] * v[2]) }
  return norm(o);
}

/* ---------- laces: chains, straps and small tags of everyone, in one buffer and one draw ----------
   a vertex: place 3, normal 3, along 3, u, v, material, extra a, extra b (14 floats). Materials: 0 ball chain, 1 the
   stamped tag, 2 webbing, 3 leather, 4 torn webbing (frayed at its end) */
const LACE = {F: 14, V: new Float32Array(14 * 3000), n: 0, I: new Uint16Array(3000 * 3), m: 0, P: null, va: null, vb: null, ib: null};
function laceRoom(v, i) {
  if (LACE.n + v > 65000) return false;
  if ((LACE.n + v) * LACE.F > LACE.V.length) { const a = new Float32Array(LACE.V.length * 2); a.set(LACE.V); LACE.V = a }
  if (LACE.m + i > LACE.I.length) { const a = new Uint16Array(LACE.I.length * 2); a.set(LACE.I); LACE.I = a }
  return true;
}
function laceV(p, n, t, u, v, mat, a = 0, b = 0) {
  const V = LACE.V, o = LACE.n * LACE.F;
  V[o] = p[0]; V[o + 1] = p[1]; V[o + 2] = p[2]; V[o + 3] = n[0]; V[o + 4] = n[1]; V[o + 5] = n[2]; V[o + 6] = t[0]; V[o + 7] = t[1]; V[o + 8] = t[2]; V[o + 9] = u; V[o + 10] = v; V[o + 11] = mat; V[o + 12] = a; V[o + 13] = b;
  return LACE.n++;
}
const laceT = (a, b, c) => { const I = LACE.I; I[LACE.m++] = a; I[LACE.m++] = b; I[LACE.m++] = c };
/* a thin round thing that always shows its face: a chain along points P, hw half its width */
function laceChain(P, hw, cam) {
  if (P.length < 2 || !laceRoom(P.length * 2, P.length * 6)) return;
  let s = 0, a0 = -1, a1 = -1;
  for (let i = 0; i < P.length; i++) {
    const t = norm(sub(P[min(P.length - 1, i + 1)], P[max(0, i - 1)])), e = sub(cam, P[i]), d = len(e), v = mul(e, 1 / (d || 1)), x = norm(cross(t, v)), w = max(hw, d * .00042); if (i) s += dist(P[i], P[i - 1]);
    const b0 = laceV(madd(P[i], x, -w), v, t, -1, s / (hw * 2.1), 0, d), b1 = laceV(madd(P[i], x, w), v, t, 1, s / (hw * 2.1), 0, d);
    if (i) { laceT(a0, a1, b0); laceT(a1, b1, b0) } a0 = b0; a1 = b1;
  }
}
/* a flat strap along points P with the outward direction N at each, hw half its width, th its thickness */
function laceStrap(P, N, hw, th, mat, o = {}) {
  const n = P.length; if (n < 2 || !laceRoom(n * 6, n * 30)) return;
  let s = o.s || 0, pr = null;
  for (let i = 0; i < n; i++) {
    const t = norm(sub(P[min(n - 1, i + 1)], P[max(0, i - 1)])), nn = norm(madd(N[i], t, -dot(N[i], t))), x = cross(nn, t), w = o.w ? hw * o.w(i / (n - 1)) : hw; if (i) s += dist(P[i], P[i - 1]);
    const top = madd(P[i], nn, th), e = o.end ? (n - 1 - i) / (n - 1) : 1;
    /* the upper face, and its two edges down to what it lies on */
    const q = [laceV(madd(top, x, -w), nn, t, -1, s, mat, w, e), laceV(madd(top, x, w), nn, t, 1, s, mat, w, e), laceV(madd(top, x, -w), mul(x, -1), t, -1, s, mat, w, e), laceV(madd(P[i], x, -w), mul(x, -1), t, -1, s, mat, w, e), laceV(madd(top, x, w), x, t, 1, s, mat, w, e), laceV(madd(P[i], x, w), x, t, 1, s, mat, w, e)];
    if (pr) for (const [a, b] of [[0, 1], [3, 2], [4, 5]]) { laceT(pr[a], pr[b], q[a]); laceT(pr[b], q[b], q[a]) }
    pr = q;
  }
}
const LACE_VS = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aA;layout(location=3)in vec2 aU;layout(location=4)in vec3 aM;uniform mat4 uVP;
out vec3 vP,vN,vA;out vec2 vU;out vec2 vM;flat out int vK;void main(){vP=aP;vN=aN;vA=aA;vU=aU;vM=aM.yz;vK=int(aM.x+.5);gl_Position=uVP*vec4(aP,1.);}`;
const laceFS = () => `in vec3 vP,vN,vA;in vec2 vU,vM;flat in int vK;out vec4 o;uniform sampler2D uNo,uTagT;
${LIT}
float h1_(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP),T=normalize(vA);vec3 A;float R=.5,sp=.05,ao=1.,tr=0.;vec3 env_=vec3(0.);float ink_=0.;
 vec3 X=normalize(cross(N,T));
 if(vK==0){/* a ball chain: beads with a thread of wire between them; too far off to tell them apart, one dull line */
  float fv=fwidth(vU.y),far_=smoothstep(.35,.8,fv);vec2 q=vec2(vU.x,(fract(vU.y)-.5)*2.);float r=length(q);
  if(far_<.5&&r>1.&&abs(vU.x)>.32)discard;vec2 w=r<1.?q:vec2(q.x/.32*.7,0.);w=mix(w,vec2(vU.x*.8,0.),far_);
  N=normalize(X*w.x+T*w.y+V*sqrt(max(.02,1.-dot(w,w))));A=vec3(.16,.155,.145)*mix(1.,.55,smoothstep(.55,1.,r)*(1.-far_));R=.32;sp=1.1*mix(1.,.45,far_);}
 else if(vK==1){float rd=max(0.,vM.y-1.);/* (rd: held up to be read: enough of the night's light on it for the name) *//* the tag: steel, worn at the rim, the name struck into it */
  vec2 q=vU;float slot=vM.x;const vec2 hs=vec2(${TAGN.w.toFixed(4)},${TAGN.h.toFixed(4)});vec2 b=abs(q)-(hs-.006);float sd=length(max(b,0.))+min(max(b.x,b.y),0.)-.006;if(sd>0.)discard;
  if(length(q-vec2(0.,hs.y-.0042))<.0016)discard;/* the hole the ring goes through */
  float px=length(fwidth(q))*.7;A=vec3(.062,.060,.057);R=.30;sp=1.2;vec2 g=vec2(0.);
  float rim=smoothstep(-.0024,-.0012,sd)*smoothstep(-.0002,-.0010,sd);g+=normalize(q+1e-5)*(smoothstep(-.0024,-.0016,sd)-smoothstep(-.0016,-.0006,sd))*.6;
  float sc=h1_(floor(vec2(q.x*2300.+q.y*900.,q.y*160.)));A*=.82+.3*texture(uNo,q*9.).r;R+=.16*texture(uNo,q*21.+.3).g;A*=.94+.1*sc*smoothstep(.0006,.0002,px);
  if(slot>-.5&&vM.y>.5){${TAGN.glsl('q/vec2(hs.x*.90,hs.y*.62)-vec2(0.,-.18)', 'slot', 'px/(hs.x*.90)')}
   /* struck in: dark at the bottom, lit on the edge that faces the light */
   ink_=smoothstep(.15,.7,tx);A=mix(A,vec3(.006,.005,.004),ink_);sp*=1.-.9*ink_;R=mix(R,.7,ink_);g+=vec2(tx-txr,tx-txu)*1.6*smoothstep(.0009,.0003,px);}
  N=normalize(N+X*g.x-T*g.y);
  /* steel shows what is round it: the sky above, the dark ground below */vec3 rf=reflect(-V,N);env_=mix(uAmD,uAmU,smoothstep(-.35,.6,rf.y))*.9*(1.-.95*ink_)*(.4+.9*texture(uNo,q*vec2(3.,40.)).r);R=mix(R,.46,rd*(1.-ink_));sp*=1.-.6*rd;env_=env_*(1.-.4*rd)+rd*(1.-ink_)*vec3(.018,.0185,.019);}
 else{/* webbing, leather */float w=vM.x,x=vU.x*w,s=vU.y,px=max(fwidth(s),fwidth(x));
  if(vK==4&&vM.y<.12+.10*h1_(vec2(floor(x*900.),3.)))discard;
  if(vK==3){float g_=texture(uNo,vec2(x,s)*7.).r;A=vec3(.060,.034,.019)*(.6+.75*g_);R=.5;sp=.09;float st=smoothstep(.0011,.0005,abs(abs(x)-w+.0035))*step(.42,fract(s*170.))*smoothstep(.0016,.0006,px);A=mix(A,vec3(.15,.12,.08),st*.8);}
  else{/* a plain weave, ribbed along its length, thicker at the edge */float fd=smoothstep(.0016,.0005,px);float ri=sin(x*2600.)*sin(s*1900.);A=vec3(.036,.038,.030)*(1.+.35*ri*fd);A*=.72+.5*texture(uNo,vec2(x,s)*5.).r;A*=1.-.35*smoothstep(w-.0022,w,abs(x));
   float st=smoothstep(.0009,.0003,abs(abs(x)-w*.62))*step(.35,fract(s*230.))*fd;A=mix(A,vec3(.085,.085,.07),st*.6);R=.82;sp=.03;N=normalize(N+T*cos(s*1900.)*.10*fd);tr=.05;}}
 o=vec4(lit(vP,N,normalize(vN),A,R,ao,tr,sp)+env_,1.);}`;
function laceInit() {
  LACE.P = prog(LACE_VS, laceFS()); LACE.va = gl.createVertexArray(); LACE.vb = gl.createBuffer(); LACE.ib = gl.createBuffer(); gl.bindVertexArray(LACE.va); gl.bindBuffer(gl.ARRAY_BUFFER, LACE.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, LACE.ib);
  [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36], [4, 3, 44]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, LACE.F * 4, o) }); gl.bindVertexArray(null);
}
/* everyone's, this pass (12-human drawChars, the lit one only) */
function laceDraw(LU, vp, cam, ents, f) {
  LACE.n = LACE.m = 0;
  for (const e of ents) if (!f || f(e)) fenced('worn laces', () => wornLaces(e, cam));
  if (!LACE.m) return;
  if (!LACE.P) laceInit();
  gl.useProgram(LACE.P.p); setU(LACE.P, LU); setU(LACE.P, {uVP: vp, uTagT: tagTex()}); gl.bindVertexArray(LACE.va);
  gl.bindBuffer(gl.ARRAY_BUFFER, LACE.vb); gl.bufferData(gl.ARRAY_BUFFER, LACE.V.subarray(0, LACE.n * LACE.F), gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, LACE.I.subarray(0, LACE.m), gl.DYNAMIC_DRAW);
  gl.drawElements(gl.TRIANGLES, LACE.m, gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += LACE.m / 3; gl.bindVertexArray(null);
}
/* the thin things one person wears */
function wornLaces(e, cam) {
  const r = e.rig; if (e.mon || e.gib || !e.ap || !r || !r.W || !r.W.che) return;
  const d = dist(r.W.che, cam); if (d > 34) return;
  if (d < 16) neckDraw(e, cam, d);   // 15t-name-tags
  if (typeof gearLaces == 'function') gearLaces(e, cam, d);
}
