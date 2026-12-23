/* ===== Gloves (docs/work/gear-rules.md): leather work gloves, wool gloves, fingerless ones =====
   A layer of cloth on the hand itself (14b bodyLayer), so it bends with every finger, grips what the hand grips and
   takes the shape of whoever wears it; its cuff goes up under the sleeve. Colours and seams: gloveGLSL, used by the
   character shader. Kept by kind and detail, built once (a few milliseconds). */
const GLOVEC = new Map();
const GLOVES = [null, {t: .0026, mat: 31, smooth: 3}, {t: .0034, mat: 32, smooth: 6}, {t: .0024, mat: 32, smooth: 2, cut: 1}];
/* how far along its finger a point is: 0 on the palm, 1 to 3 along the joints */
const fingerAt = (F, i) => { let s = 0; for (let k = 0; k < 4; k++) { const b = F.u8[i * 44 + 24 + k], w = F.u8[i * 44 + 20 + k] / 255; if (b >= 18) s += w * ((b - 18) % 3 + 1) } return s };
/* the middle of each finger's first bone, where fingerless gloves end (rest pose) */
function gloveEnds() {
  const L = []; for (const s of 'LR') for (const f of HFING[s]) L.push({a: f.j[0], d: norm(sub(f.j[1], f.j[0])), l: dist(f.j[0], f.j[1]) * .72});
  return L;
}
/* lod: which of the body's levels of detail is drawn under it: on another one the skin came through between the points */
function gloveOf(A, lod) {
  const g = GLOVES[A.gl | 0]; if (!g || !HUM || !HUM.cpu) return null;
  const k = A.gl * 4 + lod; let m = GLOVEC.get(k); if (m) return m;
  const F = humFacts(), o = obNew(), [a, n] = HUM.lods[lod], all = HUM.cpu.idx, T = [], ends = gloveEnds();
  /* fingerless: nothing past the middle of a finger's first bone. (By where the point is: a phone's weights do not know its fingers) */
  const past = i => { const p = bodyP(F, i); let b = 9, u = 0; for (const e of ends) { const q = sub(p, e.a), t = dot(q, e.d), r = len(sub(q, mul(e.d, clamp(t, 0, .12)))); if (r < b) { b = r; u = t - e.l } } return u };
  const cover = new Uint8Array(F.nv);
  for (let i = 0; i < F.nv; i++) cover[i] = (F.hand[i] > .5 || F.arm[i] > .5 && F.aT[i] > .915) && !(g.cut && past(i) > 0) ? 1 : 0;
  for (let t = a; t < a + n; t += 3) if (cover[all[t]] && cover[all[t + 1]] && cover[all[t + 2]]) T.push(all[t], all[t + 1], all[t + 2]);
  /* out along the faces, not the body's own shading: a few points on the back of the hand are shaded inwards */
  const N = Float32Array.from(F.N), Z = new Float32Array(F.nv * 3);
  for (let t = 0; t < T.length; t += 3) { const [x, y, z] = [T[t], T[t + 1], T[t + 2]], p = bodyP(F, x), f = cross(sub(bodyP(F, y), p), sub(bodyP(F, z), p)); for (const v of [x, y, z]) for (let k = 0; k < 3; k++) Z[v * 3 + k] += f[k] }
  for (const v of new Set(T)) { const q = norm([Z[v * 3], Z[v * 3 + 1], Z[v * 3 + 2]]); for (let k = 0; k < 3; k++) N[v * 3 + k] = q[k] }
  const it = bodyLayer(o, {...F, N}, T, i => cover[i] ? g.t : 0, {mat: g.mat, smooth: lod < 2 ? g.smooth : 0, rim: g.cut ? .5 : .3, vr: i => g.cut ? .9 : F.hand[i] > .5 ? clamp(fingerAt(F, i) / 3) * .8 : 0}), dl = OUTF.dl;
  OUTF.dl = Infinity; while (!it.next().done); OUTF.dl = dl;
  m = obPack(o); GLOVEC.set(k, m); return m;
}
const gloveGLSL = () => `else if(M==31||M==32){float f1=vM.z,sg=sign(p.x);vec3 nr=normalize(vNr);float palm=smoothstep(-.1,.35,dot(nr,vec3(-.75*sg,-.66,.0)));
   if(M==31){/* work gloves: pale tan split hide on the back, darker worn hide on the palm and the fingertips, stitched seams */
    A=mix(vec3(.17,.115,.06),vec3(.095,.058,.03),max(palm*.8,smoothstep(.45,.75,f1)*.7));A*=(.72+.5*f)*(.88+.24*fb(p*110.));float gr=smoothstep(.45,.75,fb(p*46.+4.));A=mix(A,vec3(.05,.038,.026),gr*.4*(.4+.6*palm));
    float ed=smoothstep(.09,.03,abs(dot(nr,vec3(-.75*sg,-.66,0.))-.12));A*=1.-.45*ed;float st=ed*step(.5,fract((p.y+p.z*.7)*330.));A=mix(A,vec3(.42,.33,.2),st*.35*FD(330.));
    g=nz3(p*430.)*.3+nz3(p*85.)*.4;R=.62;sp=.06;}
   else{/* knitted: ribs along the fingers, a tighter cuff */
    bool fl=f1>.85;A=fl?vec3(.043,.05,.032):vec3(.052,.054,.062);vec3 dr=normalize(vec3(.12*sg,-.33,.93));float ac=dot(p,normalize(cross(dr,vec3(-.75*sg,-.66,0.)))),al=dot(p,dr);
    float kf=FD(1700.),rb=sin(ac*1700.)*.5*kf+.5,st=sin(al*1500.+rb*2.)*.5*kf+.5;A*=(.55+.6*rb)*(.8+.35*st)*(.8+.4*f);g=vec3(rb-.5,st-.5,rb-.5)*.5+nz3(p*800.)*.3*FD(5000.);R=.97;sp=.012;tr=.15;}}
  `;
