/* ===== Gloves (docs/work/gear-rules.md): leather work gloves, wool gloves, fingerless ones =====
   A layer of cloth on the hand itself (14b bodyLayer), so it bends with every finger, grips what the hand grips and
   takes the shape of whoever wears it, and a cuff of its own round the wrist: a wide stiff one over the sleeve on work
   gloves, a turned-up ribbed one on knitted gloves; fingerless gloves end in a rolled hem round every finger.
   The skin under a glove is drawn as the glove too (gloveBake: which of the body's points lie under one; charFS), so no
   bend of the wrist or the fingers can bring bare skin out through it. Colours and seams: gloveGLSL, used by the
   character shader. Kept by kind and detail, built once (a few milliseconds). */
const GLOVEC = new Map();
/* t: how thick on the back of the hand (thinner on the palm, which holds things); wr: how much it bunches at the wrist;
   cuff: the wrist's rings [up the forearm from the wrist, out from it] from the hand up, over, and back in under */
const CUFF_HIDE = [[-.016, .002], [-.0175, .0062], [-.012, .0092], [0, .0095], [.01, .0135], [.02, .0195], [.034, .0228], [.056, .0242], [.0585, .0228], [.056, .0204], [.03, .0155]];
const CUFF_KNIT = [[-.012, .002], [-.0145, .0066], [-.011, .0096], [-.002, .0102], [.012, .0102], [.0195, .0094], [.0215, .0068], [.025, .0062], [.038, .0066], [.041, .0045], [.036, .0015]];
const GLOVES = [null, {t: .0042, mat: 31, smooth: 7, wr: .002, cuff: CUFF_HIDE}, {t: .0046, mat: 32, smooth: 8, wr: .001, cuff: CUFF_KNIT}, {t: .0034, mat: 32, smooth: 4, wr: .001, cuff: CUFF_KNIT, cut: 1}];
/* how far along its finger a point is: 0 on the palm, 1 to 3 along the joints */
const gloveFinger = (F, i) => { let s = 0; for (let k = 0; k < 4; k++) { const b = F.u8[i * 44 + 24 + k], w = F.u8[i * 44 + 20 + k] / 255; if (b >= 18) s += w * ((b - 18) % 3 + 1) } return s };
/* the middle of each finger's first bone, where fingerless gloves end (rest pose) */
function gloveEnds() {
  const L = []; for (const s of 'LR') for (const f of HFING[s]) L.push({s, a: f.j[0], d: norm(sub(f.j[1], f.j[0])), l: dist(f.j[0], f.j[1]) * .72});
  return L;
}
/* how far past the end of a fingerless glove a point is (under 0: covered). By where it is: a phone's weights do not know its fingers */
function glovePast(ends, p) { let b = 9, u = 0; for (const e of ends) { const q = sub(p, e.a), t = dot(q, e.d), r = len(sub(q, mul(e.d, clamp(t, 0, .12)))); if (r < b) { b = r; u = t - e.l } } return u }
/* how far up the forearm from the wrist */
const wristUp = (p, s) => dot(sub(p, HJ['wr' + s]), norm(sub(HJ['el' + s], HJ['wr' + s])));
/* the body's own points under a glove, into two free bytes of each (cD z: whole gloves, w: fingerless; the edge is at half) */
function gloveBake(vtx, nv) {
  const dv = new DataView(vtx.buffer, vtx.byteOffset, vtx.byteLength), ends = gloveEnds();
  for (let i = 0; i < nv; i++) {
    const o = i * HUMV; let arm = 0; for (let k = 0; k < 4; k++) { const b = vtx[o + 24 + k]; if (b >= 5 && b <= 10 || b >= 18) arm += vtx[o + 20 + k] }
    if (arm < 128) continue;
    const p = [dv.getFloat32(o, true), dv.getFloat32(o + 4, true), dv.getFloat32(o + 8, true)], c = clamp(.5 + (.05 - wristUp(p, p[0] > 0 ? 'L' : 'R')) * 10);
    vtx[o + 42] = c * 255; vtx[o + 43] = min(c, clamp(.5 - glovePast(ends, p) * 25)) * 255;
  }
}
/* the body's surface cut across at `at` along d: how far out it is at each of NA angles, and which point that is */
function limbCut(F, T, at, d, e1, e2, NA, far) {
  const r = new Float32Array(NA), id = new Int32Array(NA).fill(-1);
  for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) {
    const i = T[t + k], j = T[t + (k + 1) % 3], p = sub(bodyP(F, i), at), q = sub(bodyP(F, j), at), u = dot(p, d), v = dot(q, d); if (u * v > 0 || u == v) continue;
    const x = mix3(p, q, u / (u - v)), a = dot(x, e1), b = dot(x, e2), l = hypot(a, b); if (l > far) continue;
    const f = (atan2(b, a) / TAU + 1) % 1 * NA; for (const c of [floor(f) % NA, ceil(f) % NA]) if (l > r[c]) { r[c] = l; id[c] = abs(u) < abs(v) ? i : j }
  }
  for (let n = 0; n < NA; n++) for (let q = 0; q < NA; q++) if (id[q] < 0) for (const o of [q + 1, q + NA - 1]) if (id[o % NA] >= 0) { r[q] = r[o % NA]; id[q] = id[o % NA]; break }
  for (let n = 0; n < 2; n++) { const v = [...r]; for (let q = 0; q < NA; q++) r[q] = max(v[q], (v[(q + 1) % NA] + 2 * v[q] + v[(q + NA - 1) % NA]) / 4) }
  return id[0] < 0 ? null : {r, id};
}
/* rings round a limb: P is [along d from `at`, out from the body]; wb(along, body's point): what carries it. vr: which part (gloveGLSL) */
function limbRings(o, F, T, at, d, P, NA, mat, vr, far, wb) {
  const e1 = norm(cross(d, [.31, .1, .94])), e2 = cross(d, e1), v0 = o.mat.length, i0 = o.ix.length, C = new Map();
  for (const [j, [s, out]] of P.entries()) {
    const k = round(s * 400), c = C.get(k) || limbCut(F, T, madd(at, d, s), d, e1, e2, NA, far); if (!c) return; C.set(k, c);
    for (let q = 0; q < NA; q++) { const f = q / NA * TAU, r = c.r[q] + out, [w, b] = wb(s, c.id[q]); obV(o, add(madd(at, d, s), add(mul(e1, cos(f) * r), mul(e2, sin(f) * r))), [0, 1, 0], w, b, c.id[q], mat, 0, vr, q / NA, j / (P.length - 1), j == P.length - 1 ? .25 : j == 0 ? .5 : 1) }
  }
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < NA; i++) { const a = v0 + j * NA + i, b = v0 + j * NA + (i + 1) % NA; o.ix.push(a, b, a + NA, b, b + NA, a + NA) }
  obNormals(o, v0, i0);
  /* facing out, whichever way round it was wound */
  let k = 0; for (let v = v0; v < o.mat.length; v++) { const p = sub([o.p[v * 3], o.p[v * 3 + 1], o.p[v * 3 + 2]], at), r = madd(p, d, -dot(p, d)); k += dot(r, [o.n[v * 3], o.n[v * 3 + 1], o.n[v * 3 + 2]]) }
  if (k < 0) { for (let v = v0 * 3; v < o.n.length; v++) o.n[v] = -o.n[v]; for (let t = i0; t < o.ix.length; t += 3) { const x = o.ix[t + 1]; o.ix[t + 1] = o.ix[t + 2]; o.ix[t + 2] = x } }
}
/* lod: which of the body's levels of detail is drawn under it: on another one the skin came through between the points */
function gloveOf(A, lod) {
  const g = GLOVES[A.gl | 0]; if (!g || !HUM || !HUM.cpu) return null;
  const k = A.gl * 4 + lod; let m = GLOVEC.get(k); if (m) return m;
  const F = humFacts(), o = obNew(), [a, n] = HUM.lods[lod], all = HUM.cpu.idx, T = [], ends = gloveEnds();
  const cover = new Uint8Array(F.nv), side = i => F.P[i * 3] > 0 ? 'L' : 'R';
  for (let i = 0; i < F.nv; i++) cover[i] = (F.hand[i] > .5 || F.arm[i] > .5 && wristUp(bodyP(F, i), side(i)) < .03) && !(g.cut && glovePast(ends, bodyP(F, i)) > 0) ? 1 : 0;
  for (let t = a; t < a + n; t += 3) if (cover[all[t]] && cover[all[t + 1]] && cover[all[t + 2]]) T.push(all[t], all[t + 1], all[t + 2]);
  /* out along the faces, not the body's own shading: a few points on the back of the hand are shaded inwards */
  const N = Float32Array.from(F.N), Z = new Float32Array(F.nv * 3);
  for (let t = 0; t < T.length; t += 3) { const [x, y, z] = [T[t], T[t + 1], T[t + 2]], p = bodyP(F, x), f = cross(sub(bodyP(F, y), p), sub(bodyP(F, z), p)); for (const v of [x, y, z]) for (let k = 0; k < 3; k++) Z[v * 3 + k] += f[k] }
  for (const v of new Set(T)) { const q = norm([Z[v * 3], Z[v * 3 + 1], Z[v * 3 + 2]]); for (let k = 0; k < 3; k++) N[v * 3 + k] = q[k] }
  /* thinner where it holds things; bunched where the hand meets the wrist */
  const thick = i => { const p = bodyP(F, i), sg = sign(p[0]), palm = smooth(-.1, .5, N[i * 3] * -.75 * sg - N[i * 3 + 1] * .66), u = wristUp(p, side(i)); return g.t * (1 - .5 * palm) + g.wr * smooth(-.04, -.012, u) * smooth(.022, .008, u) };
  const it = bodyLayer(o, {...F, N}, T, i => cover[i] ? thick(i) : 0, {mat: g.mat, smooth: lod < 2 ? g.smooth : 0, rim: .3, vr: i => clamp(gloveFinger(F, i) / 3) * .6 + (g.cut ? .008 : 0)}), dl = OUTF.dl;
  OUTF.dl = Infinity; while (!it.next().done); OUTF.dl = dl;
  /* the cuff is stiff: the forearm carries it, only its mouth gives with the hand */
  const NA = lod < 2 ? 28 : 12;
  for (const s of 'LR') {
    const d = norm(sub(HJ['el' + s], HJ['wr' + s])), [bA, bH] = s == 'L' ? [6, 7] : [9, 10], W = [], p0 = HJ['wr' + s];
    for (let t = a; t < a + n; t += 3) { const i = all[t]; if (F.P[i * 3] * p0[0] > 0 && F.arm[i] > .4 && dist(bodyP(F, i), p0) < .14) W.push(i, all[t + 1], all[t + 2]) }
    limbRings(o, F, W, p0, d, g.cuff, NA, g.mat, .72, .07, up => { const h = .45 * smooth(.012, -.016, up); return [[(1 - h) * 255, h * 255, 0, 0], [bA, bH, 0, 0]] });
    if (g.cut) for (const e of ends) if (e.s == s) limbRings(o, F, W.length ? gloveNear(F, all, a, n, e) : [], madd(e.a, e.d, e.l), e.d, [[-.007, .0015], [-.0062, .0042], [-.003, .0056], [.001, .0054], [.0032, .0038], [.0034, .0005]], lod < 2 ? 14 : 8, g.mat, .9, .0145, (up, i) => bodyWB(F, i));
  }
  m = obPack(o); GLOVEC.set(k, m); return m;
}
/* the body's triangles round the end of a fingerless glove's finger */
function gloveNear(F, all, a, n, e) { const c = madd(e.a, e.d, e.l), L = []; for (let t = a; t < a + n; t += 3) if (dist(bodyP(F, all[t]), c) < .03) L.push(all[t], all[t + 1], all[t + 2]); return L }
/* what a glove looks like, for the glove and for the hand inside it. f1: along the finger (0 to .6; .72 the cuff, .9 a
   fingerless glove's hem), cf: round and along the cuff; kind: 1 leather, 2 wool, 3 fingerless */
const gloveGLSL = () => `
void gloveMat(int kind,vec3 p,float f1,vec2 cf,float f,inout vec3 A,inout float R,inout float sp,inout float tr,inout vec3 g){
 float sg=sign(p.x);vec3 nr=normalize(vNr),pn=vec3(-.75*sg,-.66,0.),dr=normalize(vec3(.12*sg,-.33,.93));float sd=dot(nr,pn),palm=smoothstep(-.1,.35,sd);bool cu=f1>.66&&f1<.8;
 float wr=dot(p-vec3(sg*${HJ.wrL[0].toFixed(4)},${HJ.wrL[1].toFixed(4)},${HJ.wrL[2].toFixed(4)}),dr);/* down the hand from the wrist */
 if(kind==1){/* work gloves: pale split hide on the back, dark worn hide on the palm, the fingertips and a strap over the knuckles; welted seams, a canvas cuff bound at its edge */
  float gr=fb(p*110.);A=vec3(.150,.108,.066);
  if(cu){float t=cf.y,ca=sin(p.y*1500.)*sin((p.x+p.z)*1500.)*FD(1500.);A=vec3(.066,.060,.047)*(1.+.3*ca)*(.7+.55*f);float bd=max(smoothstep(.60,.64,t),smoothstep(.2,.16,t));
   A=mix(A,vec3(.055,.022,.013)*(.75+.5*gr),bd);float st=smoothstep(.014,.006,abs(t-.575))+smoothstep(.014,.006,abs(t-.245));A=mix(A,vec3(.20,.16,.10),st*step(.4,fract(cf.x*42.))*.8*FD(400.));g=vec3(ca)*.3+nz3(p*90.)*.5;g.y+=(smoothstep(.56,.62,t)-smoothstep(.62,.68,t))*1.2;R=.85;sp=.03;return;}
  float kn=smoothstep(.012,.03,f1)*smoothstep(.17,.15,f1)*(1.-palm),tip=smoothstep(.40,.44,f1);float dk=max(max(palm,tip),kn);
  A=mix(A,vec3(.060,.036,.021),dk*.9);A*=(.72+.5*f)*(.85+.3*gr);float dirt=smoothstep(.45,.75,fb(p*46.+4.));A=mix(A,vec3(.05,.038,.026),dirt*.4*(.4+.6*palm));
  /* the welts: where back and palm are sewn together, round the strap, across the fingertips */
  float s1=abs(sd-.12)*.5,s2=(abs(f1-.02)+palm*.3)*.8,s3=(abs(f1-.165)+palm*.3)*.8,s4=abs(f1-.42)*.7;float sm=min(min(s1,s2),min(s3,s4));
  A*=1.-.6*smoothstep(.05,.012,sm);float row=smoothstep(.028,.018,abs(sm-.075));A=mix(A,vec3(.27,.21,.125),row*step(.45,fract((p.y*.8+p.z*.7+p.x*.4)*300.))*.55*FD(500.));
  g=nz3(p*430.)*.25+nz3(p*75.)*.65;g+=nr*smoothstep(.09,.03,sm)*.8;R=mix(.85,.7,dk);sp=mix(.02,.04,dk);}
 else{/* knitted: fat ribs along the hand and the fingers; the cuff and the hems ribbed the other way with a band of colour */
  bool fl=kind==3;vec3 c0=fl?vec3(.046,.054,.032):vec3(.060,.063,.074),c1=fl?vec3(.105,.085,.042):vec3(.155,.14,.115);
  float ac=dot(p,normalize(cross(dr,pn))),al=dot(p,dr),kf,rb,st;
  if(cu){kf=FD(1000.);rb=sin(cf.x*6.2832*30.)*.5*kf+.5;st=sin(cf.y*120.)*.5*kf+.5;A=mix(c0,c1,smoothstep(.34,.37,cf.y)*smoothstep(.55,.52,cf.y))*(.35+.95*rb)*(.85+.25*st);}
  else if(f1>.8){kf=FD(1400.);rb=sin(cf.x*6.2832*16.)*.5*kf+.5;st=.5;A=c0*.85*(.45+.85*rb);}
  else{kf=FD(1500.);float cb=smoothstep(.022,.012,abs(ac+.004*sg))*(1.-palm)*step(f1,.02)*0.;rb=sin(ac*1500.)*.5*kf+.5;st=sin(al*1300.+rb*2.4)*.5*kf+.5;A=c0*(.4+.85*rb)*(.72+.5*st);}
  A*=.8+.4*f;A*=.92+.16*v3(p*900.);g=vec3(rb-.5,st-.5,rb-.5)*.9+nz3(p*700.)*.35*FD(4400.);R=.97;sp=.012;tr=.18;}
}`;
