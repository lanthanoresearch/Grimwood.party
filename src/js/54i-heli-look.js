/* ===== The helicopter: what it looks like (54h says where it is) =====
   A black utility helicopter of our own making, the kind that flies at night (owner message 406), unarmed, in real metres (HC in 54h: 14 m of hull and
   tail, a cabin people stoop in): a blunt nose under a sloped windscreen in panes, an open door with a dim red light inside, an engine housing on each side of
   the mast, a tail boom with a swept fin and a wide tailplane, skids with a step along them, a bench for four, a hoist on an arm over the door. Matte black, worn and sooty.
   It has a small shader program of its own, lit like everything else (LIT, 30-render); what is glass, paint or a stripe is
   painted by the place on the hull, so no picture is loaded. The rotors are blurred discs and the searchlight's beam is a soft
   strip, both drawn over the finished picture, one draw each: cheap on a phone. HV.S is what is drawn this frame: the night's (heliShow)
   or one in a film at the end (92a-endings). x is the side of the door, y up, z forward. */
const HV = {S: null, P: null, PB: null, va: null, n: 0, bva: null, tex: null, aim: null, spin: 0, t: 0, fail: 0};

/* ---------- the model ---------- */
/* how far out the side of the cabin is at height y (along the door it is the same all the way) */
const heliSide = y => 1.30 * max(0, 1 - abs((y + .01) / 1.07) ** 4.2) ** (1 / 4.2);
function heliModel() {
  const v = [], ix = []; let n = 0;
  const vt = (p, q, m) => { v.push(p[0], p[1], p[2], q[0], q[1], q[2], m); return n++ };
  const quad = (a, b, c, d, m, N) => { const q = N || norm(cross(sub(b, a), sub(c, a))), k = vt(a, q, m); vt(b, q, m); vt(c, q, m); vt(d, q, m); ix.push(k, k + 1, k + 2, k, k + 2, k + 3) };
  /* a skin over cross-sections S: [z, half width, top, bottom, squareness]; skip(p): a hole */
  const loft = (S, sd, sub_, m, skip, ox = 0) => {
    const at = u => { const i = min(S.length - 2, floor(u)), f = u - i, g = k => S[clamp(k, 0, S.length - 1)]; return S[0].map((_, j) => { const [a, b, c, d] = [g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j]]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) }) };
    const R = (S.length - 1) * sub_, P = (u, s) => { const [z, w, t, b, e] = at(u), a = s / sd * TAU, c = cos(a), q = sin(a), k = 2 / max(2, e); return [ox + Math.sign(c) * abs(c) ** k * max(w, .01), (t + b) / 2 + Math.sign(q) * abs(q) ** k * max((t - b) / 2, .01), z] };
    const base = n;
    for (let r = 0; r <= R; r++) for (let s = 0; s <= sd; s++) { const u = r / sub_, p = P(u, s), du = sub(P(min(S.length - 1, u + .04), s), P(max(0, u - .04), s)), ds = sub(P(u, s + .1), P(u, s - .1)); let q = cross(ds, du); q = len(q) > 1e-9 ? norm(q) : [0, 0, r ? -1 : 1]; if (q[0] * (p[0] - ox) + q[1] * (p[1] - (at(u)[2] + at(u)[3]) / 2) < 0) q = mul(q, -1); vt(p, q, m) }
    for (let r = 0; r < R; r++) for (let s = 0; s < sd; s++) { const a = base + r * (sd + 1) + s, b = a + sd + 1; if (skip) { const o = (a) * 7, o2 = (b + 1) * 7; if (skip([(v[o] + v[o2]) / 2, (v[o + 1] + v[o2 + 1]) / 2, (v[o + 2] + v[o2 + 2]) / 2])) continue } ix.push(a, b, a + 1, a + 1, b, b + 1) }
  };
  const tube = (L, r, m, sd = 8) => { const base = n; let x = null; L.forEach((p, i) => { const d = norm(sub(L[min(L.length - 1, i + 1)], L[max(0, i - 1)])); x = norm(x ? madd(x, d, -dot(x, d)) : cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); const z = cross(d, x), q = Array.isArray(r) ? r[i] : r; for (let s = 0; s <= sd; s++) { const a = s / sd * TAU, k = add(mul(x, cos(a)), mul(z, sin(a))); vt(madd(p, k, q), k, m) } }); for (let i = 0; i < L.length - 1; i++) for (let s = 0; s < sd; s++) { const a = base + i * (sd + 1) + s, b = a + sd + 1; ix.push(a, a + 1, b, a + 1, b + 1, b) } };
  /* a thin plate from a to b along its span, chord c0 to c1 (along z, going back), t thick */
  const plate = (a, b, c0, c1, t, side, m) => { const s = mul(side, t / 2), A = add(a, s), B = add(b, s), C = sub(a, s), D = sub(b, s), k0 = [0, 0, -c0], k1 = [0, 0, -c1]; quad(A, B, add(B, k1), add(A, k0), m, side); quad(C, D, add(D, k1), add(C, k0), m, mul(side, -1)); quad(B, D, add(D, k1), add(B, k1), m, norm(sub(b, a))); quad(A, C, D, B, m, [0, 0, 1]); quad(add(A, k0), add(C, k0), add(D, k1), add(B, k1), m, [0, 0, -1]) };
  const box = (c, h, m, inn) => { for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const q = [0, 0, 0]; q[a] = s; const u = (a + 1) % 3, w = (a + 2) % 3, P = (i, j) => { const p = [...c]; p[a] += s * h[a]; p[u] += i * h[u]; p[w] += j * h[w]; return p }; if (inn && a == 0 && s > 0) continue; quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), m, inn ? mul(q, -1) : q) } };
  /* the hull: nose, cabin, and the boom it runs out into. The door: a hole on the +x side */
  const C = HC.cab, [D0, D1, DT] = C.door, cab = [1.30, 1.06, -1.08, 4.2], door = p => p[0] > .5 && p[2] < D1 && p[2] > D0 && p[1] < DT && p[1] > C.floor - .02;
  loft([[4.27, .34, -.34, -.76, 2.6], [4.17, .64, -.14, -.92, 2.8], [3.80, .90, .03, -1.01, 3.2], [3.32, 1.06, .16, -1.05, 3.6], [2.88, 1.15, .55, -1.06, 3.8], [2.44, 1.22, .93, -1.07, 4.0], [2.05, 1.27, 1.03, -1.08, 4.2], [1.70, ...cab], [D1, ...cab], [.3, ...cab], [D0, ...cab], [-1.9, ...cab], [-2.95, 1.25, 1.05, -.99, 3.6], [-3.9, .86, 1.0, -.44, 3], [-4.9, .48, .96, .10, 3], [-6.6, .34, .90, .28, 2.8], [-8.3, .25, .86, .38, 2.6], [-9.35, .17, .98, .50, 2.4]], 48, 5, 0, door);
  /* inside: the lining round the cabin from the floor up over the roof, its two ends, the floor; a bench along the far side with its back of webbing */
  { const Z0 = -1.34, Z1 = 1.46, F = C.floor, R = C.roof, L = [[1.10, F], [-1.07, F], [-1.19, -.55], [-1.22, .3], [-1.10, R - .06], [-.95, R], [1.02, R], [1.20, DT + .01]], wall = (a, b, z0, z1, m) => quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], m, norm([b[1] - a[1], a[0] - b[0], 0]));
    for (let i = 0; i < 7; i++) wall(L[i], L[i + 1], Z0, Z1, i ? 2 : 8); for (const [a, b] of [[Z0, D0], [D1, Z1]]) { const M = [[1.20, DT + .01], [1.22, .2], [1.19, -.55], [1.10, F]]; for (let i = 0; i < 3; i++) wall(M[i], M[i + 1], a, b, 2) }
    for (const [z, s] of [[Z0, 1], [Z1, -1]]) { const M = [...L, [1.22, .2], [1.19, -.55]], k = vt([0, 0, z], [0, 0, s], 2); for (const q of M) vt([q[0], q[1], z], [0, 0, s], 2); for (let i = 0; i < M.length; i++) ix.push(k, k + 1 + i, k + 1 + (i + 1) % M.length) }
    /* the sill: between the floor and the skin */quad([1.10, F, D0], [heliSide(F) + .01, F, D0], [heliSide(F) + .01, F, D1], [1.10, F, D1], 1, [0, 1, 0]); }
  box([-.66, C.seat - .03, -.02], [.20, .03, 1.22], 7); box([-1.13, C.seat + .36, -.02], [.015, .27, 1.22], 7);
  for (const z of [-1.18, -.62, -.02, .58, 1.14]) { tube([[-.50, C.floor, z], [-.50, C.seat - .05, z]], .014, 3, 6); tube([[-.50, C.seat - .05, z], [-1.16, C.seat - .05, z]], .014, 3, 6) } tube([[-.475, C.seat - .03, -1.24], [-.475, C.seat - .03, 1.20]], .018, 3, 6);
  /* the door's frame, its rail along the hull, the bar to hold on to beside it, the rail under the roof inside; the door itself slid back */
  const post = z => [C.floor - .01, -.6, -.2, .2, .5, DT].map(y => [heliSide(y) + .005, y, z]); for (const z of [D0, D1]) tube(post(z), .026, 1); tube([[heliSide(C.floor) + .005, C.floor - .012, D0 - .02], [heliSide(C.floor) + .005, C.floor - .012, D1 + .02]], .026, 1); tube([[heliSide(DT) + .01, DT + .015, D1 + .03], [heliSide(DT) + .01, DT + .015, D0], [heliSide(DT) - .02, DT + .03, -2.9]], .026, 1);
  tube([[1.29, -.34, 1.245], [1.345, -.30, 1.245], [1.345, .38, 1.245], [1.29, .42, 1.245]], .014, 3, 7); tube([[.80, C.roof, 1.2], [.80, .60, 1.15], [.80, .60, -1.05], [.80, C.roof, -1.1]], .013, 3, 7);
  { const P = (y, z) => [heliSide(y) + .05 - .10 * max(0, -2.3 - z), y, z], N = y => norm([1, .5 * Math.sign(y) * abs(y) ** 3, 0]), Z = [D0 - .05, -1.3, -1.8, -2.3, -2.78], Y = [C.floor + .01, -.75, -.5, -.2, .2, .48, DT - .02]; for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const a = P(Y[j], Z[i]), b = P(Y[j], Z[i + 1]), c = P(Y[j + 1], Z[i + 1]), d = P(Y[j + 1], Z[i]), k = n; vt(a, N(Y[j]), 6); vt(b, N(Y[j]), 6); vt(c, N(Y[j + 1]), 6); vt(d, N(Y[j + 1]), 6); ix.push(k, k + 1, k + 2, k, k + 2, k + 3) }
    for (let j = 0; j < 6; j++) { const a = P(Y[j], Z[0]), b = P(Y[j + 1], Z[0]); quad(a, b, [b[0] - .045, b[1], b[2]], [a[0] - .045, a[1], a[2]], 1, [0, 0, 1]) } }
  /* engine: cowling, intakes, exhausts, mast and hub */
  loft([[2.0, .10, 1.04, .94, 2], [1.6, .40, 1.22, .88, 2.6], [.7, .56, 1.56, .88, 3], [-.8, .60, 1.64, .88, 3], [-2.2, .52, 1.48, .88, 2.8], [-3.2, .34, 1.20, .86, 2.4], [-3.9, .08, 1.0, .88, 2]], 28, 4, 5);
  for (const s of [-1, 1]) { loft([[1.02, .25, 1.53, 1.03, 2], [.86, .31, 1.58, .97, 2.2], [.2, .34, 1.61, .92, 2.5], [-1.2, .34, 1.60, .92, 2.5], [-2.1, .27, 1.52, .98, 2.2], [-2.5, .20, 1.46, 1.08, 2]], 20, 4, 5, null, s * .72);
    tube([[s * .72, 1.28, .80], [s * .72, 1.28, 1.02], [s * .72, 1.28, 1.06]], [.20, .245, .262], 1, 14); { const k = vt([s * .72, 1.28, .90], [0, 0, 1], 1); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; vt([s * .72 + cos(a) * .24, 1.28 + sin(a) * .24, .90], [0, 0, 1], 1); if (i) ix.push(k, k + i, k + i + 1) } }
    tube([[s * .74, 1.28, -2.3], [s * .80, 1.30, -2.6], [s * .96, 1.34, -2.92], [s * .945, 1.337, -2.89], [s * .86, 1.31, -2.72]], [.165, .17, .18, .155, .01], 1, 12) }
  tube([[0, 1.5, 0], [0, 1.85, 0], [0, HC.mast - .04, 0]], [.24, .11, .095], 1, 12); tube([[0, 2.16, 0], [0, 2.24, 0], [0, 2.38, 0], [0, 2.43, 0]], [.06, .30, .26, .06], 9, 14);   // (9: what turns with the rotor)
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4, c = cos(a), q = sin(a), y = HC.mast - .01; tube([[c * .15, 2.30, q * .15], [c * .80, y, q * .80]], [.085, .06], 9, 6); const P = (u, v) => [c * u - q * v, y + v * .08, q * u + c * v]; for (const d of [.018, -.018]) quad(...[P(.7, -.10), P(1.75, -.20), P(1.75, .24), P(.7, .12)].map(p => [p[0], p[1] + d, p[2]]), 9, [0, Math.sign(d), 0]); tube([[c * .45 - q * .2, 2.14, q * .45 + c * .2], [c * .5 - q * .2, 2.30, q * .5 + c * .2]], .016, 9, 5) }
  /* tail: fin, a keel under it, the level plane with its ends, the tail rotor's gearbox */
  plate([0, .68, -8.2], [0, 2.45, -9.33], 1.4, .75, .11, [1, 0, 0], 0); plate([0, .60, -8.55], [0, -.24, -9.2], .95, .48, .09, [1, 0, 0], 0);
  plate([-1.95, .60, -7.45], [0, .60, -7.35], .62, .90, .09, [0, 1, 0], 0); plate([1.95, .60, -7.45], [0, .60, -7.35], .62, .90, .09, [0, 1, 0], 0);
  tube([[.16, 1.55, -9.45], [.14, 1.55, -9.45], [-.28, 1.55, -9.45], [-.30, 1.55, -9.45]], [.01, .14, .08, .01], 1, 10);
  /* skids, and the step along them on both sides, for feet */
  for (const s of [-1, 1]) {
    tube([[s * 1.31, -1.46, 2.86], [s * 1.33, -1.68, 2.52], [s * 1.33, -1.77, 2.05], [s * 1.33, -1.77, -2.1], [s * 1.33, -1.75, -2.4]], [.032, .046, .05, .05, .034], 3, 8); for (const z of [1.50, -1.35]) tube([[s * .6, -1.02, z], [s * 1.0, -1.20, z], [s * 1.33, -1.75, z]], .048, 3, 8);
    const [x, y] = C.step; box([s * x, y - .014, .28], [.105, .014, 1.06], 3); for (const z of [1.28, .28, -.72]) { tube([[s * 1.33, -1.74, z], [s * (x - .02), y - .03, z]], .016, 3, 6); tube([[s * .95, -1.07, z], [s * (x - .09), y - .02, z]], .016, 3, 6) } }
  /* the hoist on its arm over the door, a stay under it; wipers, a pitot, the wire cutter, aerials, the searchlight under the nose */
  { const [x, y, z] = HC.hook; box([1.04, 1.06, z], [.13, .09, .16], 1); tube([[.98, 1.15, z], [1.25, 1.22, z], [x, y + .20, z]], [.055, .05, .042], 1, 8); tube([[1.235, .80, z], [1.60, 1.19, z]], .018, 3, 6); box([1.52, 1.31, z], [.17, .09, .11], 1); tube([[x, y + .24, z], [x, y + .08, z]], [.055, .05], 1, 10); tube([[x, y + .08, z], [x, y - .03, z]], .016, 3, 6) }
  for (const s of [-1, 1]) tube([[s * .22, .20, 3.33], [s * .50, .60, 2.88]], .009, 1, 4); tube([[.70, -.40, 3.85], [.82, -.42, 4.02], [.82, -.42, 4.40]], .016, 1, 5); tube([[0, .90, 2.50], [0, 1.24, 2.74]], [.034, .014], 1, 5); tube([[0, 1.0, -4.6], [0, 1.46, -5.0]], .012, 1, 4); tube([[.12, -1.0, -1.3], [.12, -1.32, -1.6]], .014, 1, 4);
  tube([[0, -1.04, 2.45], [0, -1.22, 2.50]], [.05, .05], 1, 8); tube([[0, -1.25, 2.28], [0, -1.26, 2.46], [0, -1.29, 2.74]], [.10, .18, .215], 1, 14); { const c = [0, -1.29, 2.73], k = vt(c, [0, 0, 1], 4); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; vt([cos(a) * .195, c[1] + sin(a) * .195, c[2]], [0, 0, 1], 4); if (i) ix.push(k, k + i, k + i + 1) } }
  return {v: new Float32Array(v), ix: new Uint16Array(ix), n: ix.length};
}
/* where its lamps are: [place, colour, kind] 0 steady (the two at the sides, the tail, a landing light in the nose), 1 flashing red, 2 white double flash */
const HLAMP = [[[1.27, -.10, 1.95], [6, .35, .2], 0], [[-1.27, -.10, 1.95], [.3, 5, 1.2], 0], [[0, 1.05, -10.0], [4, 4, 3.6], 0], [[.42, -.62, 4.24], [2.6, 2.5, 2.2], 0], [[0, 1.72, -1.6], [16, .9, .5], 1], [[0, -1.13, -.6], [16, .9, .5], 1], [[0, 2.52, -9.75], [26, 26, 28], 2]];

/* ---------- the programs ---------- */
const HELI_VS = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aM;uniform mat4 uVP;uniform vec3 uRx,uRy,uRz,uO;uniform float uTurn;out vec3 vP,vN,vO,vQ;flat out float vM;
void main(){mat3 uR=mat3(uRx,uRy,uRz);vec3 p=aP,n=aN;if(aM>8.5){float c=cos(uTurn),s=sin(uTurn);p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z);}vO=p;vQ=n;vM=aM;vP=uR*p+uO;vN=uR*n;gl_Position=uVP*vec4(vP,1.);}`;
const HELI_FS = () => `in vec3 vP,vN,vO,vQ;flat in float vM;out vec4 o;uniform sampler2D uLet,uNo;uniform float uIn,uLamp;uniform vec4 uCut;/* the glass of the dome beside it (21e): what is past it is seen through it, dimmer and dimmer the further out it is */
#define EDGE_K 1.6
${LIT}
float rb(vec2 p,vec2 c,vec2 h,float r){vec2 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){float cut=uCut.w!=0.?dot(vP,uCut.xyz)-uCut.w:99.,far_=smoothstep(-16.,-140.,cut);if(far_>.001&&far_>fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*.98+.01)discard;vec3 N=normalize(vN),V=normalize(uCam-vP);vec3 p=vO;float R=.42,sp=1.1,gl=0.,ao=1.;vec3 A=vec3(.5),E=vec3(0);
 float n=texture(uNo,p.zy*.37+p.x*.11).r*.6+texture(uNo,p.zy*1.9).g*.4,px=length(fwidth(p.zy))+.002;
 float fw=0.;if(vM>8.5){A=vec3(.030,.031,.033)*(.7+.6*n);R=.55;sp=.8;fw=1.;}
 else if(vM<.5||vM>4.5&&vM<6.5){/* matte black paint, a little greener where the sun has had it */fw=1.;
  A=mix(vec3(.019,.0195,.021),vec3(.030,.031,.029),smoothstep(-.4,1.2,p.y)*n);R=.74;sp=.45;
  /* glass: the windscreen in its panes, the pilots' doors, the windows low in the nose, those of the cabin on the far side, one in the slid door and one behind */
  float g=9.,x=abs(p.x);if(vM<.5){if(vQ.z>.30&&p.y>.12&&p.z>2.2){g=max(abs(p.y-.55)-.31,x-1.02);g=max(g,.035-x);g=max(g,.022-abs(x-.56));}
   else if(abs(vQ.x)>.5){g=min(rb(p.zy,vec2(2.30,.42),vec2(.36,.33),.08),max(rb(p.zy,vec2(3.02,.10),vec2(.30,.36),.08),(p.y-.02)+(p.z-3.2)*.86));g=min(g,rb(p.zy,vec2(3.46,-.56),vec2(.30,.19),.08));}
   if(p.x<0.)g=min(g,min(rb(p.zy,vec2(.86,.22),vec2(.42,.33),.11),rb(p.zy,vec2(-.14,.22),vec2(.42,.33),.11)));g=min(g,rb(p.zy,vec2(-2.28,.28),vec2(.30,.27),.1)+step(.5,-abs(vQ.x)+.6)*9.);}
  if(vM>5.5)g=min(rb(p.zy,vec2(-1.32,.18),vec2(.34,.30),.09),rb(p.zy,vec2(-2.16,.18),vec2(.34,.30),.09));
  gl=smoothstep(px,-px,g);float seal=smoothstep(px,-px,abs(g)-.022);
  /* plates: seams with their rivets; worn to the metal at the door, along the sill and the edges, soot behind the exhausts, a small dull number on the boom */
  float s=1.;if(vM<.5){s=min(min(min(abs(p.z+.96),abs(p.z+3.05)),min(abs(p.z+4.95),abs(p.z+6.5))),min(abs(p.z+7.9),abs(p.z-3.36)));s=min(s,abs(p.z-1.72)+step(1.0,p.y));s=min(s,abs(p.y+.55)+step(2.9,abs(p.z)));}
  else if(vM<5.5)s=min(min(abs(p.z-.15),abs(p.z+1.05)),abs(p.y-1.26)+step(.4,-x+.9));vec2 rv=vec2((fract((abs(vQ.y)>.7?p.x:p.y)/.075)-.5)*.075,s-.032);A+=.035*smoothstep(.008,.004,length(rv))*smoothstep(.014,.003,px);A*=mix(.35,1.,smoothstep(0.,.010+px,s));A+=.014*smoothstep(.030,.012,s)*smoothstep(.0,.012,s)*n;
  float w=0.;if(vM<.5)w=max(smoothstep(.16,.0,max(abs(p.z-.29)-1.01,abs(p.y+.12)-.79))*step(.9,p.x),smoothstep(.12,.0,abs(p.z-3.3))*.5);w=max(w,smoothstep(.10,.0,abs(p.z+.77))*step(5.5,vM));A=mix(A,vec3(.13,.128,.12),smoothstep(.62,.80,n*.7+w*.42)*w*.8);
  A*=.66+.55*n;A=mix(A,vec3(.007),smoothstep(-2.5,-3.0,p.z)*smoothstep(-6.4,-3.2,p.z)*smoothstep(.25,.9,p.y)*(.45+.5*n));A=mix(A,vec3(.040,.036,.030),clamp(smoothstep(-.62,-1.1,p.y)*n*.7,0.,.6));
  if(vM<.5&&p.z<-5.3&&p.z>-6.3&&abs(vQ.x)>.6){vec2 u=vec2((p.z+6.3)/1.0,(p.y-.62)/.16+.5);if(p.x>0.)u.x=1.-u.x;if(u.y>0.&&u.y<1.)A=mix(A,vec3(.075,.075,.072),texture(uLet,vec2(u.x,1.-u.y)).r*.8);}
  A=mix(A,vec3(.011),seal);
 }else if(vM<1.5||vM>2.5&&vM<3.5){A=vec3(.028,.028,.030)*(.7+.6*n);R=.6;sp=.9;fw=.7;if(vM>2.5){/* black paint worn through where feet and hands go */float w=smoothstep(.35,.9,vQ.y)*step(abs(p.y+1.35),.05)+.35*step(-1.,p.y);A=mix(A*1.3,vec3(.17,.168,.16),smoothstep(.45,.75,n*.75+w*.3)*min(1.,w+.25));}}
 else if(vM<2.5||vM>6.5){/* inside: grey quilted lining with its seams, a ribbed floor, an olive bench with its webbing, a dim red lamp on the ceiling */
  if(vM>7.5)A=vec3(.085,.088,.09)*(.75+.5*smoothstep(.35,.5,abs(fract(p.x*14.)-.5))*smoothstep(.05,.01,px));
  else if(vM>6.5){float w=min(abs(fract(p.z*5.)-.5),p.y>-.4?abs(fract(p.y*5.)-.5):1.);A=vec3(.105,.098,.062)*mix(.45,1.,smoothstep(.02,.06+px*5.,w));}
  else{vec2 q=abs(fract(vec2(p.z*2.8,(abs(vQ.y)>.7?p.x:p.y)*2.8))-.5);A=vec3(.085,.092,.082)*mix(.55,1.,smoothstep(.5,.44-px*2.,max(q.x,q.y)));if(p.x<-1.1){float w=min(rb(p.zy,vec2(.86,.22),vec2(.40,.31),.11),rb(p.zy,vec2(-.14,.22),vec2(.40,.31),.11));A=mix(A,vec3(.012,.014,.018),smoothstep(px,-px,w));E=uAmU*.5*smoothstep(px,-px,w);}}
  A*=.8+.3*n;R=.85;sp=.2;vec3 L=vec3(.1,.74,.2)-p;E+=A*vec3(1.,.20,.11)*uIn*3.2*max(dot(normalize(L),normalize(vQ)),.12)/(.45+dot(L,L));}
 else{A=vec3(.3);E=vec3(9.,8.6,7.4)*uLamp;R=.2;}
 if(!gl_FrontFacing&&vM>.5)N=dot(N,V)<0.?-N:N;
 vec3 c;if(gl>.01){/* dark glass that shows the sky, a little light from the instruments through it */vec3 G=vec3(.012,.014,.017);vec3 r=reflect(-V,N);float f=.05+.95*pow(1.-max(dot(N,V),0.),5.);vec3 gc=lit(vP,N,N,G,.12,1.,0.,3.)+mix(uAmD*.4,uAmU*1.8,smoothstep(-.1,.5,r.y))*(.10+f)+vec3(.006,.011,.007)*uIn*smoothstep(1.8,3.4,p.z)*smoothstep(.1,-.2,p.y);c=mix(lit(vP,N,N,A,R,ao,0.,sp),gc,gl);}
 else c=lit(vP,N,N,A,R,ao,0.,sp);
/* the sky along its edges, so that black still stands out against the night */c+=fw*(1.-gl)*min(uAmU*1.3+uAmD,vec3(.032,.034,.042))*pow(1.-max(dot(N,V),0.),4.);
 /* the ground it lights up shines back at its belly */o=vec4(c+E+A*(uAmU*.8+vec3(.011,.0105,.0095)*uLamp*(.65-.35*N.y))+(uCut.w!=0.?vec3(.30,.38,.80)*(exp(-abs(cut)*3.5)*.9+exp(-abs(cut)*.8)*.16):vec3(0)),1.);}`;
/* the blurred rotors and the beam. uK: 0 a rotor's disc, 1 the beam, 2 the rope */
const HELI_BV = `layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uA,uX,uY,uB,uC;uniform vec4 uW;uniform int uK;out vec2 vU;out vec3 vP;
void main(){vU=aP;if(uK==0)vP=uA+uX*aP.x+uY*aP.y+cross(normalize(uX),normalize(uY))*-.05*dot(aP,aP)*uW.x;
 else{float t=aP.y*.5+.5;vec3 m=mix(uA,uB,t);m+=uC*4.*t*(1.-t);vec3 s=normalize(cross(uB-uA+uC*4.*(1.-2.*t),uX-m));vP=m+s*aP.x*mix(uW.x,uW.y,t);}
 gl_Position=uVP*vec4(vP,1.);}`;
const HELI_BF = `in vec2 vU;in vec3 vP;out vec4 o;uniform int uK;uniform vec4 uCol,uW;uniform vec3 uX;uniform float uTime;uniform sampler2D uNo;
void main(){if(uK==0){float r=length(vU);if(r>1.||r<.05)discard;float a=atan(vU.y,vU.x),n=uW.y,s=0.;
  /* a film's shutter: every blade smeared along a piece of the circle, over an even haze */
  float q=fract(a/6.2832*n+uW.z);s=smoothstep(.62,1.,q)+.7*smoothstep(.12,.0,q);float e=smoothstep(1.,.985,r)*smoothstep(.05,.14,r);float tip=smoothstep(.93,.95,r);
  float k=(.10+.40*s*(.45+.55*(1.-r*.55)))*e*uCol.a;o=vec4(mix(uCol.rgb,uCol.rgb*vec3(3.2,2.6,.8)+vec3(.004,.003,0.),tip)*k,k);}
 else if(uK==1){float x=abs(vU.x),t=vU.y*.5+.5;float d=length(uX-vP);float n=texture(uNo,vP.xz*.021+vP.y*.017+vec2(uTime*.021,-uTime*.013)).r;float k=pow(max(0.,1.-x*x),1.6)*(1.-.72*t)*(.55+.75*n)*smoothstep(1.,6.,d)*smoothstep(1.,.93,t)*uCol.a;o=vec4(uCol.rgb*k,0.);}
 else{float t=vP.y*9.;float s=.6+.4*sin(t*6.2832+vU.x*2.2);float k=sqrt(max(0.,1.-vU.x*vU.x));o=vec4(uCol.rgb*(.35+.65*k)*s*uCol.a,uCol.a);}}`;
function heliInit() {
  if (HV.P || HV.fail) return !HV.fail;
  try {
    HV.P = prog(HELI_VS, HELI_FS()); HV.PB = prog(HELI_BV, HELI_BF);
    const M = heliModel(), va = HV.va = gl.createVertexArray(); HV.n = M.n; gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, M.v, gl.STATIC_DRAW);
    for (const [i, c, o] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, 28, o) }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.ix, gl.STATIC_DRAW);
    const f = [], N = 12; for (let i = 0; i < N; i++) { const a = i / N * 2 - 1, b = (i + 1) / N * 2 - 1; f.push(-1, a, 1, a, -1, b, -1, b, 1, a, 1, b) }
    HV.bva = gl.createVertexArray(); gl.bindVertexArray(HV.bva); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); HV.bn = N * 6; gl.bindVertexArray(null);
    /* the number on the boom */
    const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#fff'; g.font = '900 58px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2 7 4 1 6', 256, 35);
    const D = g.getImageData(0, 0, 512, 64).data, B = new Uint8Array(512 * 64); for (let i = 0; i < B.length; i++) B[i] = D[i * 4];
    HV.tex = tex2(512, 64, gl.R8, {mips: 6}); gl.bindTexture(gl.TEXTURE_2D, HV.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 512, 64, gl.RED, gl.UNSIGNED_BYTE, B); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D);
  } catch (x) { HV.fail = 1; oops('helicopter', x) }
  return !HV.fail;
}
/* how much of it is still seen at p: all of it this side of the glass */
const heliPast = (V, p) => V.cut ? smooth(-140, -16, dot(V.cut, p) - V.cut[3]) : 1;
const heliSeen = (S, far) => { const V = HV.S; return V && dist(V.H.p, S.cam) < far ? V : null };
/* the hull, with everything solid (30-render, main pass) */
function heliDraw(LU, S, cam, fr) {
  const V = heliSeen(S, 1500); if (!V || !inFr(fr, ...V.H.p, 11.5) || !heliInit()) return; const H = V.H, P = HV.P;
  gl.useProgram(P.p); setU(P, {...LU, uKp: 0, uRx: H.R.slice(0, 3), uRy: H.R.slice(3, 6), uRz: H.R.slice(6, 9), uO: H.p, uLet: T(HV.tex, 9), uIn: V.dim ?? 1, uLamp: V.beam ? 1 : .05, uCut: V.cut || [0, 0, 0, 0], uTurn: -HV.spin * 1.9 * PI / 2 % TAU/* (with the blur of the blades) */}); gl.bindVertexArray(HV.va); gl.drawElements(gl.TRIANGLES, HV.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); ST.dc++;
}
/* what one sees through: the rotors, the beam, and the rope (30-render, over the finished scene before the mist) */
function heliBlur(S, R, VP) {
  const V = heliSeen(S, 1500); if (!V || !heliInit()) return; const H = V.H, P = HV.PB, M = H.R, ax = o => m3v(M, o), d = dist(H.p, S.cam);
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); gl.viewport(0, 0, R.w, R.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
  gl.useProgram(P.p); gl.bindVertexArray(HV.bva); const draw = u => { setU(P, {uVP: VP, uTime: S.time, uNo: T(TNoise, 2), uC: [0, 0, 0], uX: S.cam, uY: [0, 1, 0], uB: [0, 0, 0], ...u}); gl.drawArrays(gl.TRIANGLES, 0, HV.bn); ST.dc++ }, sky = env.amU.map((v, i) => v * .10 + (env.fogC || [0, 0, 0])[i] * .3 + .0012);
  if (V.rope) { const Q = V.rope, l = dist(Q.top, Q.foot); if (l > .3) { gl.depthMask(true); draw({uK: 2, uA: Q.top, uB: Q.foot, uC: Q.bow || [0, 0, 0], uW: [max(.016, d * .0009), max(.016, dist(Q.foot, S.cam) * .0009), 0, 0], uCol: [...env.amU.map((v, i) => v * [.6, .5, .36][i] + .006 + (V.beam ? .10 : 0) * [1, .9, .7][i]), 1]}); gl.depthMask(false) } }
  const in_ = o => heliPast(V, heliW(H, o));   // (past the glass of the dome it grows dim)
  if (in_([0, HC.mast, 0]) > .02) draw({uK: 0, uA: heliW(H, [0, HC.mast, 0]), uX: mul(ax([1, 0, 0]), HC.rotor), uY: mul(ax([0, 0, 1]), HC.rotor), uW: [1, 4, frac(HV.spin * 1.9), 0], uCol: [...sky, .95 * in_([0, HC.mast, 0])]});
  if (in_(HC.tail.slice(0, 3)) > .02) draw({uK: 0, uA: heliW(H, HC.tail.slice(0, 3)), uX: mul(ax([0, 1, 0]), HC.tail[3]), uY: mul(ax([0, 0, 1]), HC.tail[3]), uW: [0, 2, frac(HV.spin * 5.3), 0], uCol: [...sky, .9 * in_(HC.tail.slice(0, 3))]});
  if (V.beam) { const B = V.beam, l = dist(B.p, B.to), e = wxAt(), k = (V.bk ?? 1) * (.55 + 1.1 * max(e.f, e.r * .7)); gl.blendFunc(gl.ONE, gl.ONE); draw({uK: 1, uA: B.p, uB: B.to, uW: [.15, l * .115, 0, 0], uCol: [1.0 * k, .97 * k, .86 * k, .05 * (V.day ?? 1)]}) }
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}

/* ---------- its lights, and what its wind does ---------- */
/* where the searchlight looks, from the clock: over the ground round the place, at whoever waits there, ahead of it on the way */
function heliAim(H, h, t) {
  /* (somebody it has found: the light stays on them) */
  if (h.tr != null && h.k == 'fly') { const e = G.ents.find(e => e.id === h.tr); if (e && alive(e) && !e.out && hypot(H.p[0] - e.pos[0], H.p[2] - e.pos[2]) < HC.far_ + 15) return add(e.pos, [0, .4, 0]) }
  const s = heliPlace(h.i, h), g = (x, z) => [x, terrainH(x, z) + .3, z];
  if (s && (h.k != 'fly' || H.hov > .5 || hypot(H.p[0] - s.f[0], H.p[2] - s.f[2]) < 55)) {
    const W = h.rs || h.sn ? hunters().filter(e => alive(e) && !e.out && dist2(e.pos, s.f) < HC.near + 5 && !(e.hng > 0)) : [];
    if (h.k == 'hover' && h.up.length) { const e = G.ents.find(e => e.id === h.up[0][0]); if (e && e.hng > 0 && e.pos[1] - s.f[1] < 9) return g(s.f[0], s.f[2]) }
    if (W.length) return W.reduce((a, e) => add(a, mul(e.pos, 1 / W.length)), [0, .4, 0]);
    const r = h.k == 'hover' ? h.rs ? 2 : 17 : 24; return g(s.f[0] + sin(t * .53) * r * (.6 + .4 * sin(t * .19)), s.f[2] + cos(t * .41 + 1) * r);
  }
  const d = H.p[1] - terrainH(H.p[0], H.p[2]), f = [sin(H.yaw), cos(H.yaw)], q = sin(t * .6) * 16, k = d * .8 + 8 * sin(t * .37); return g(H.p[0] + f[0] * k + f[1] * q, H.p[2] + f[1] * k - f[0] * q);
}
/* the night's helicopter, as the frame shows it */
function heliShow(dt) {
  if (HV.film) { if (G.phase != 'rise') { HV.film = 0; HV.S = null } return HV.S }
  const h = G.md && G.md.hl, H = G.phase == 'play' ? heliAt(G.t) : null; if (!H) { HV.aim = HV.gate = null; return HV.S = null }
  /* (the dome: it glides through the glass; out there it grows dim and quiet, and then there is nothing of it) */
  const dm = domeHeli(H); HV.gate = dm.g; if (!dm.k) { HV.aim = null; return HV.S = null }
  const w = heliAim(H, h, G.t); HV.aim = !HV.aim || dist(HV.aim, w) > 90 ? w : mix3(w, HV.aim, exp(-2.4 * dt));
  const Q = heliRope(G.t, h, H); if (Q && Q.q > .02) { const s = sin(G.t * .7) * .18, l = HV.slack = damp(HV.slack ?? 1, h.up.length ? 0 : 1, 3, dt); Q.bow = [s * l, 0, .2 * l * cos(G.t * .57)];
    for (const k of h.kk || []) { const q = G.t - k[0]; if (q > 0 && q < 3) { const b = .16 * l * exp(-2 * q) * sin(7 * q); Q.bow[0] += k[1] * b; Q.bow[2] += k[2] * b } }   /* (a blow runs along it) */ }
  return HV.S = {H, cut: dm.cut, loud: 1.2 * dm.k, out: dm.k, rope: Q && Q.q > .02 ? Q : null, beam: heliBeam(H, HV.aim), cab: h.ab.length || h.up.length ? 1 : 0};
}
const heliBeam = (H, to) => { const p = heliW(H, [0, -1.29, 2.55]), d = norm(sub(to, p)); return {p: madd(p, d, .3), to: madd(to, d, 1.5), d} };
/* called with the other lights of the frame (55 modeLights; the films at the end: 92a) */
function heliLights(cam, LC, parts, dt) {
  const V = heliShow(dt); HV.spin += dt; if (!V) return; const H = V.H, d = dist(H.p, cam), t = T0; if (d > 1600) return;
  const day = (V.day ?? 1) * (V.out ?? 1) * smooth(1450, 620, d)/* (far out it is lost in the dark) */; if (S.hear && !(HV.cue > T0 && HV.cue < T0 + 9)) { HV.cue = T0 + 1.3; hearNote({type: 'snd', n: 'heli', p: H.p}) }   // (for those who cannot hear it: 88)
  if (V.beam) {
    const B = V.beam, l = dist(B.p, B.to), k = day * clamp(l * l / 900, .35, 3.2);
    if (d < 160 || dist(B.to, cam) < 110) LC.push({p: B.p, c: [430 * k, 415 * k, 370 * k], r: max(60, l * 1.9), d: B.d, cw: .966, keep: 1, i: 9});
    /* looking up into it: the lamp glares */
    const f = smooth(.72, .995, dot(norm(sub(cam, B.p)), B.d)); parts.push({p: B.p, s: .35 + d * .008 * (1 + 2 * f), t: 0, c: [(1.6 + 16 * f) * day, (1.55 + 15.5 * f) * day, (1.4 + 13.5 * f) * day, 1]});
    if (d > 60) { const g = clamp((d - 60) / 100) * .5 * day; parts.push({p: add(B.to, [0, 1, 0]), s: 7, t: 0, c: [.20 * g, .19 * g, .16 * g, 1]}) }
  }
  /* the lamp under the cabin's roof, on whoever sits there */
  if (V.cab && d < 60) LC.push({p: heliW(H, [.1, .66, .2]), c: [3.6 * V.cab, 1.15 * V.cab, .72 * V.cab], r: 5.5, keep: d < 30 ? 1 : 0, i: 78});
  if (V.rope && V.cab && d < 60) LC.push({p: heliW(H, [2.5, 1.35, 1.75]), c: [2.6, 2.45, 2.2], r: 6, keep: d < 30 ? 1 : 0, i: 80});   // (the hoist's own lamp, on whoever hangs under it)
  if (V.sky > .01) LC.push({p: heliW(H, [3.8, .6, -1.3]), c: [6.5 * V.sky, 5.4 * V.sky, 4.9 * V.sky], r: 11, keep: 1, i: 79});   // (in the film: the soft light of the open sky on those in the door)
  for (const [o, c, k] of HLAMP) {
    const b = k == 1 ? pow(max(0, sin(t * 4.4 + (o[1] > 0 ? 0 : 1.6))), 6) : k == 2 ? (frac(t * .8) < .045 || frac(t * .8 - .13) < .045 ? 1 : 0) : 1; if (b < .02) continue;
    const p = heliW(H, o); if (b * heliPast(V, p) < .02) continue; parts.push({p, s: (k ? .30 : .13) + d * (k ? .0048 : .0026), t: 0, c: [c[0] * b * day, c[1] * b * day, c[2] * b * day, 1]});
    if (k == 1 && d < 60 && !(V.cab && d < 13)/* (close by it would shine into the cabin, through the hull) */) LC.push({p, c: [26 * b, 2.2 * b, 1.2 * b], r: 26, i: 77});
  }
  /* the wind from its rotor: dust and leaves blown out along the ground, low mist torn round */
  const g = terrainH(H.p[0], H.p[2]), lo = H.p[1] - g, w = clamp(1.42 - lo / 72) * (H.hov ?? 0), near = hypot(H.p[0] - cam[0], H.p[2] - cam[2]); HV.wind = w * clamp(1.45 - near / 85);
  if (w > .05 && near < 80) for (let n = 0; n < 3; n++) if (random() < dt * 26 * w) {
    const a = random() * TAU, r = 3 + random() * 9.5, x = H.p[0] + cos(a) * r, z = H.p[2] + sin(a) * r, v = (5 + random() * 5) * w, y = terrainH(x, z), wet = wxAt().r > .15 || SEA.n;
    if (n && !wet) part({p: [x, y + .1 + random() * .4, z], v: [cos(a + .5) * v, .7 + random() * 1.6, sin(a + .5) * v], g: 1.6, life: 1.1 + random(), s: .022 + random() * .02, t: 4, c: [.05, .036, .018, .9]});
    else part({p: [x, y + .3, z], v: [cos(a + .4) * v * .8, .5, sin(a + .4) * v * .8], life: 1.7, s: .6, gr: 1.5, t: 3, c: [env.fogC[0] * 1.5 + .004, env.fogC[1] * 1.5 + .004, env.fogC[2] * 1.5 + .004, .16 * w]});
  }
}
/* how its wind takes the smoke of the flares at p: {w how much, x, z which way: out from under it, away from the rope}, or null */
function heliBlow(p) {
  const V = HV.S, H = V && V.H; if (!H || H.p[1] < p[1]) return null; const d = hypot(H.p[0] - p[0], H.p[2] - p[2]), w = (H.hov ?? 0) * smooth(31, 11, d); if (w < .01) return null;
  const s = G.md && G.md.hl && !HV.film && heliPlace(G.md.hl.i), a = s ? [p[0] - s.f[0], p[2] - s.f[2]] : [p[0] - H.p[0], p[2] - H.p[2]], l = hypot(...a) || 1; return {w, x: a[0] / l, z: a[1] / l};
}
/* the trees and the grass move under it, the rain is driven aside: the wind near the camera, for the shaders (after 31c set the night's) */
function heliWind(dt) { const V = HV.S, k = HV.windE = damp(HV.windE || 0, V ? HV.wind || 0 : 0, 2.5, dt); HV.blow = (HV.blow || 0) + dt * k; if (k > .01) WXN.uW[2] += .95 * k; WXN.uW[3] += 2.2 * HV.blow }
