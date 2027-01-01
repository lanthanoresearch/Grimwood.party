/* ===== The helicopter: what it looks like (54h says where it is) =====
   A small rescue helicopter of our own making: a rounded hull with a glass nose, an open door with a dim light inside, the
   engine under its cowling, a tail with a fin, skids, a hoist over the door. White with a red belly, dirty from work.
   It has a small shader program of its own, lit like everything else (LIT, 30-render); what is glass, paint or a stripe is
   painted by the place on the hull, so no picture is loaded. The rotors are blurred discs and the searchlight's beam is a soft
   strip, both drawn over the finished picture, one draw each: cheap on a phone. HV.S is what is drawn this frame: the night's (heliShow)
   or one in a film at the end (92a-endings). x is the side of the door, y up, z forward. */
const HV = {S: null, P: null, PB: null, va: null, n: 0, bva: null, tex: null, aim: null, spin: 0, t: 0, fail: 0};

/* ---------- the model ---------- */
function heliModel() {
  const v = [], ix = []; let n = 0;
  const vt = (p, q, m) => { v.push(p[0], p[1], p[2], q[0], q[1], q[2], m); return n++ };
  const quad = (a, b, c, d, m, N) => { const q = N || norm(cross(sub(b, a), sub(c, a))), k = vt(a, q, m); vt(b, q, m); vt(c, q, m); vt(d, q, m); ix.push(k, k + 1, k + 2, k, k + 2, k + 3) };
  /* a skin over cross-sections S: [z, half width, top, bottom, squareness]; skip(p): a hole */
  const loft = (S, sd, sub_, m, skip) => {
    const at = u => { const i = min(S.length - 2, floor(u)), f = u - i, g = k => S[clamp(k, 0, S.length - 1)]; return S[0].map((_, j) => { const [a, b, c, d] = [g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j]]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) }) };
    const R = (S.length - 1) * sub_, P = (u, s) => { const [z, w, t, b, e] = at(u), a = s / sd * TAU, c = cos(a), q = sin(a), k = 2 / max(2, e); return [Math.sign(c) * abs(c) ** k * max(w, .01), (t + b) / 2 + Math.sign(q) * abs(q) ** k * max((t - b) / 2, .01), z] };
    const base = n;
    for (let r = 0; r <= R; r++) for (let s = 0; s <= sd; s++) { const u = r / sub_, p = P(u, s), du = sub(P(min(S.length - 1, u + .04), s), P(max(0, u - .04), s)), ds = sub(P(u, s + .1), P(u, s - .1)); let q = cross(ds, du); q = len(q) > 1e-9 ? norm(q) : [0, 0, r ? -1 : 1]; if (q[0] * p[0] + q[1] * (p[1] - (at(u)[2] + at(u)[3]) / 2) < 0) q = mul(q, -1); vt(p, q, m) }
    for (let r = 0; r < R; r++) for (let s = 0; s < sd; s++) { const a = base + r * (sd + 1) + s, b = a + sd + 1; if (skip) { const o = (a) * 7, o2 = (b + 1) * 7; if (skip([(v[o] + v[o2]) / 2, (v[o + 1] + v[o2 + 1]) / 2, (v[o + 2] + v[o2 + 2]) / 2])) continue } ix.push(a, b, a + 1, a + 1, b, b + 1) }
  };
  const tube = (L, r, m, sd = 8) => { const base = n; let x = null; L.forEach((p, i) => { const d = norm(sub(L[min(L.length - 1, i + 1)], L[max(0, i - 1)])); x = norm(x ? madd(x, d, -dot(x, d)) : cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); const z = cross(d, x), q = Array.isArray(r) ? r[i] : r; for (let s = 0; s <= sd; s++) { const a = s / sd * TAU, k = add(mul(x, cos(a)), mul(z, sin(a))); vt(madd(p, k, q), k, m) } }); for (let i = 0; i < L.length - 1; i++) for (let s = 0; s < sd; s++) { const a = base + i * (sd + 1) + s, b = a + sd + 1; ix.push(a, a + 1, b, a + 1, b + 1, b) } };
  /* a thin plate from a to b along its span, chord c0 to c1 (along z, going back), t thick */
  const plate = (a, b, c0, c1, t, side, m) => { const s = mul(side, t / 2), A = add(a, s), B = add(b, s), C = sub(a, s), D = sub(b, s), k0 = [0, 0, -c0], k1 = [0, 0, -c1]; quad(A, B, add(B, k1), add(A, k0), m, side); quad(C, D, add(D, k1), add(C, k0), m, mul(side, -1)); quad(B, D, add(D, k1), add(B, k1), m, norm(sub(b, a))); quad(A, C, D, B, m, [0, 0, 1]); quad(add(A, k0), add(C, k0), add(D, k1), add(B, k1), m, [0, 0, -1]) };
  const box = (c, h, m, inn) => { for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const q = [0, 0, 0]; q[a] = s; const u = (a + 1) % 3, w = (a + 2) % 3, P = (i, j) => { const p = [...c]; p[a] += s * h[a]; p[u] += i * h[u]; p[w] += j * h[w]; return p }; if (inn && a == 0 && s > 0) continue; quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), m, inn ? mul(q, -1) : q) } };
  /* the hull: nose, cabin, and the boom it runs out into. The door: a hole on the +x side */
  const door = p => p[0] > .5 && p[2] < .98 && p[2] > -.72 && p[1] < .74 && p[1] > -.8;
  loft([[2.95, .03, -.30, -.36, 2], [2.86, .34, -.06, -.62, 2.1], [2.55, .62, .20, -.80, 2.3], [2.1, .83, .52, -.90, 2.5], [1.55, .97, .86, -.95, 2.8], [.95, 1.03, 1.02, -.97, 3.2], [.2, 1.05, 1.08, -.97, 3.4], [-.6, 1.04, 1.08, -.95, 3.3], [-1.25, 1.0, 1.06, -.93, 3.1], [-1.85, .84, 1.0, -.72, 2.7], [-2.5, .48, .94, -.05, 2.3], [-3.3, .27, .86, .30, 2], [-4.6, .20, .79, .39, 2], [-6.0, .15, .75, .46, 2], [-6.55, .11, .73, .50, 2]], 48, 5, 0, door);
  /* inside: a box open to the door, a bench along the back wall */
  box([.18, -.03, .13], [.80, .80, .86], 2, 1); box([-.34, -.62, .13], [.24, .2, .8], 7); box([-.55, -.1, .13], [.05, .36, .8], 7);
  /* the door's frame and sill, the door itself slid back along the hull */
  tube([[1.0, -.80, -.74], [1.035, -.80, 1.0]], .035, 1); tube([[1.0, .76, 1.3], [1.045, .76, .2], [.93, .78, -1.8]], .03, 1);
  { const P = (y, z) => [1.10 - .05 * max(0, y) - .02 * y * y - (z < -1.25 ? (-1.25 - z) * .24 : 0), y, z], Z = [-.78, -1.02, -1.26, -1.5, -1.74], Y = [-.74, -.35, .05, .4, .72]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = P(Y[j], Z[i]), b = P(Y[j], Z[i + 1]), c = P(Y[j + 1], Z[i + 1]), d = P(Y[j + 1], Z[i]); quad(a, b, c, d, 6, norm([1, .08, -.1])) } }
  /* engine: cowling, intakes, exhausts, mast and hub */
  loft([[1.25, .06, 1.06, .98, 2], [1.0, .34, 1.26, .9, 2.2], [.45, .50, 1.50, .9, 2.6], [-.5, .54, 1.56, .9, 2.8], [-1.4, .46, 1.44, .9, 2.4], [-2.1, .26, 1.18, .88, 2.1], [-2.6, .05, .98, .9, 2]], 28, 4, 5);
  for (const s of [-1, 1]) { tube([[s * .42, 1.28, .86], [s * .44, 1.27, .55]], [.15, .17], 1, 12); tube([[s * .34, 1.30, -1.35], [s * .50, 1.33, -1.75], [s * .60, 1.35, -2.0]], [.12, .125, .13], 1, 12) }
  tube([[0, 1.45, 0], [0, 1.72, 0], [0, 2.04, 0]], [.20, .09, .08], 1, 12); tube([[0, 1.90, 0], [0, 1.98, 0], [0, 2.10, 0], [0, 2.14, 0]], [.05, .25, .22, .05], 1, 14);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4; tube([[cos(a) * .12, 2.02, sin(a) * .12], [cos(a) * .62, 2.05, sin(a) * .62]], [.07, .045], 1, 6) }
  /* tail: fin, a keel under it, the level plane with its ends, the tail rotor's gearbox */
  plate([0, .62, -5.75], [0, 1.95, -6.55], 1.0, .55, .09, [1, 0, 0], 0); plate([0, .55, -6.0], [0, -.12, -6.5], .7, .35, .07, [1, 0, 0], 0);
  plate([-1.15, .66, -4.75], [1.15, .66, -4.75], .52, .52, .06, [0, 1, 0], 0); for (const s of [-1, 1]) plate([s * 1.15, .34, -4.7], [s * 1.15, 1.04, -4.86], .66, .5, .04, [1, 0, 0], 5);
  tube([[.02, 1.12, -6.62], [-.30, 1.12, -6.62]], [.11, .07], 1, 10);
  /* skids */
  for (const s of [-1, 1]) { tube([[s * 1.10, -1.45, 2.05], [s * 1.12, -1.66, 1.78], [s * 1.12, -1.72, 1.4], [s * 1.12, -1.72, -1.5], [s * 1.12, -1.70, -1.75]], [.03, .042, .045, .045, .03], 3, 8); for (const z of [1.05, -.95]) tube([[s * .5, -.93, z], [s * .86, -1.1, z], [s * 1.12, -1.70, z]], .04, 3, 8); tube([[s * 1.15, -1.36, .75], [s * 1.15, -1.36, -.6]], .03, 3, 6); for (const z of [.7, -.55]) tube([[s * 1.15, -1.36, z], [s * 1.0, -1.40, z]], .02, 3, 5) }
  /* the hoist over the door, wipers, a pitot, the wire cutter, aerials, the searchlight under the nose */
  box([.92, 1.10, .15], [.16, .13, .2], 1); tube([[.85, 1.14, .15], [1.25, 1.16, .15], [1.46, 1.06, .15]], [.06, .055, .045], 1, 8); tube([[1.42, 1.08, .15], [1.42, .92, .15]], [.07, .05], 1, 10);
  tube([[.5, -.42, 2.62], [.5, -.44, 3.05]], .014, 1, 5); tube([[0, .56, 2.1], [0, .86, 2.32]], [.03, .012], 1, 5); tube([[0, 1.0, -3.2], [0, 1.42, -3.5]], .012, 1, 4); tube([[.1, -.9, -.9], [.1, -1.15, -1.15]], .014, 1, 4);
  tube([[0, -.98, 1.75], [0, -1.12, 1.78]], [.05, .05], 1, 8); tube([[0, -1.13, 1.60], [0, -1.14, 1.74], [0, -1.17, 1.98]], [.09, .16, .19], 1, 14); { const c = [0, -1.17, 1.97], k = vt(c, [0, 0, 1], 4); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; vt([cos(a) * .17, c[1] + sin(a) * .17, c[2]], [0, 0, 1], 4); if (i) ix.push(k, k + i, k + i + 1) } }
  return {v: new Float32Array(v), ix: new Uint16Array(ix), n: ix.length};
}
/* where its lamps are: [place, colour, kind] 0 steady, 1 flashing red, 2 white double flash */
const HLAMP = [[[1.10, -.05, 1.35], [6, .35, .2], 0], [[-1.10, -.05, 1.35], [.3, 5, 1.2], 0], [[0, 1.0, -7.0], [4, 4, 3.6], 0], [[0, 1.62, -1.1], [16, .9, .5], 1], [[0, -1.02, -.4], [16, .9, .5], 1], [[0, 2.02, -6.95], [26, 26, 28], 2]];

/* ---------- the programs ---------- */
const HELI_VS = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aM;uniform mat4 uVP;uniform vec3 uRx,uRy,uRz,uO;out vec3 vP,vN,vO,vQ;flat out float vM;
void main(){mat3 uR=mat3(uRx,uRy,uRz);vO=aP;vQ=aN;vM=aM;vP=uR*aP+uO;vN=uR*aN;gl_Position=uVP*vec4(vP,1.);}`;
const HELI_FS = () => `in vec3 vP,vN,vO,vQ;flat in float vM;out vec4 o;uniform sampler2D uLet,uNo;uniform float uIn,uLamp;
#define EDGE_K 1.6
${LIT}
float rb(vec2 p,vec2 c,vec2 h,float r){vec2 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);vec3 p=vO;float R=.42,sp=1.1,gl=0.,ao=1.;vec3 A=vec3(.5),E=vec3(0);
 float n=texture(uNo,p.zy*.37+p.x*.11).r*.6+texture(uNo,p.zy*1.9).g*.4,px=length(fwidth(p.zy))+.002;
 if(vM<.5||vM>4.5&&vM<6.5){/* paint: white above, red below, a dark line between, along a slope that rises to the tail */
  float y=p.y-(-.30+.16*max(0.,-p.z-.6)-.02*p.z);A=mix(vec3(.46,.035,.022),vec3(.62,.61,.58),smoothstep(-px,px,y));A=mix(A,vec3(.05,.05,.055),smoothstep(px,-px,abs(y-.05)-.035));
  if(vM>4.5&&vM<5.5)A=vec3(.46,.035,.022);
  /* glass: the nose, the pilots' doors, a window in the slid door and behind */
  float g=9.;if(vM<.5){float x=abs(p.x);g=max(max(1.18-p.z,-(p.y+.18-(p.z-1.9)*.25)),p.y-.93+max(0.,1.5-p.z)*.3);g=max(g,.035-x);/* the post in the middle */
   if(vQ.x*vQ.x>.25)g=min(g,rb(p.zy,vec2(1.36,.22),vec2(.0,.0),.0)+.0);float post=abs(p.z-1.62-(p.y-.2)*.25)-.05;if(x>.62)g=max(g,-post);
   if(p.x<0.)g=min(g,rb(p.zy,vec2(.12,.28),vec2(.62,.32),.12));g=min(g,rb(p.zy,vec2(-1.22,.34),vec2(.24,.24),.1)+step(.5,-abs(vQ.x)+.6)*9.);}
  if(vM>5.5)g=rb(p.zy,vec2(-1.26,.26),vec2(.32,.27),.1);
  gl=smoothstep(px,-px,g);float seal=smoothstep(px,-px,abs(g)-.022);
  /* seams, rivets, dirt running back from the engine, the word on the boom */
  float s=1.;if(vM<.5){s=min(min(abs(p.z+.85),abs(p.z+2.45)),abs(p.z+4.5));s=min(s,abs(p.z-1.12)+step(.95,p.y));}A*=mix(.45,1.,smoothstep(0.,.012+px,s));
  A*=.72+.4*n;A=mix(A,vec3(.035,.033,.03),clamp(smoothstep(-.6,-3.,p.z)*smoothstep(.4,1.1,p.y)*(.3+n)*.8+smoothstep(-.55,-1.,p.y)*n*.6,0.,.75));
  if(vM<.5&&p.z<-2.55&&p.z>-4.45&&abs(vQ.x)>.6){vec2 u=vec2((p.z+4.42)/1.85,(p.y-.36-(p.z+3.5)*-.015)/.42);if(p.x>0.)u.x=1.-u.x;if(u.y>0.&&u.y<1.)A=mix(A,vec3(.40,.03,.02),texture(uLet,vec2(u.x,1.-u.y)).r*.9);}
  A=mix(A,vec3(.02),seal);R=mix(R,.6,n*.5);
 }else if(vM<1.5||vM>2.5&&vM<3.5){A=vec3(.075,.075,.08)*(.7+.6*n);R=.45;sp=1.8;if(vM>2.5)A*=1.5;}
 else if(vM<2.5||vM>6.5){/* inside: grey quilted lining, an orange bench, a dim lamp on the ceiling */A=vM>6.5?vec3(.42,.10,.02):vec3(.16,.165,.16)*(.8+.3*step(.5,fract(p.z*4.))*step(.5,fract(p.y*4.)));R=.85;sp=.2;vec3 L=vec3(.3,.72,.1)-p;E=A*vec3(1.,.72,.42)*uIn*max(dot(normalize(L),normalize(vQ)),.12)/(.35+dot(L,L));}
 else{A=vec3(.3);E=vec3(9.,8.6,7.4)*uLamp;R=.2;}
 if(!gl_FrontFacing&&vM>.5)N=dot(N,V)<0.?-N:N;
 vec3 c;if(gl>.01){/* dark glass that shows the sky, a little light from the instruments through it */vec3 G=vec3(.012,.014,.017);vec3 r=reflect(-V,N);float f=.05+.95*pow(1.-max(dot(N,V),0.),5.);vec3 gc=lit(vP,N,N,G,.12,1.,0.,3.)+mix(uAmD*.4,uAmU*1.6,smoothstep(-.1,.5,r.y))*(.07+f)+vec3(.02,.05,.03)*uIn*smoothstep(1.2,2.4,p.z)*smoothstep(.1,-.2,p.y);c=mix(lit(vP,N,N,A,R,ao,0.,sp),gc,gl);}
 else c=lit(vP,N,N,A,R,ao,0.,sp);
 /* the ground it lights up shines back at its belly */o=vec4(c+E+A*(uAmU*.8+vec3(.011,.0105,.0095)*uLamp*(.65-.35*N.y)),1.);}`;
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
    /* the word on the boom */
    const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#fff'; g.font = '900 58px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('R E S C U E', 256, 35);
    const D = g.getImageData(0, 0, 512, 64).data, B = new Uint8Array(512 * 64); for (let i = 0; i < B.length; i++) B[i] = D[i * 4];
    HV.tex = tex2(512, 64, gl.R8, {mips: 6}); gl.bindTexture(gl.TEXTURE_2D, HV.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 512, 64, gl.RED, gl.UNSIGNED_BYTE, B); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D);
  } catch (x) { HV.fail = 1; oops('helicopter', x) }
  return !HV.fail;
}
const heliSeen = (S, far) => { const V = HV.S; return V && dist(V.H.p, S.cam) < far ? V : null };
/* the hull, with everything solid (30-render, main pass) */
function heliDraw(LU, S, cam, fr) {
  const V = heliSeen(S, 1500); if (!V || !inFr(fr, ...V.H.p, 8) || !heliInit()) return; const H = V.H, P = HV.P;
  gl.useProgram(P.p); setU(P, {...LU, uKp: 0, uRx: H.R.slice(0, 3), uRy: H.R.slice(3, 6), uRz: H.R.slice(6, 9), uO: H.p, uLet: T(HV.tex, 9), uIn: V.dim ?? 1, uLamp: V.beam ? 1 : .05}); gl.bindVertexArray(HV.va); gl.drawElements(gl.TRIANGLES, HV.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); ST.dc++;
}
/* what one sees through: the rotors, the beam, and the rope (30-render, over the finished scene before the mist) */
function heliBlur(S, R, VP) {
  const V = heliSeen(S, 1500); if (!V || !heliInit()) return; const H = V.H, P = HV.PB, M = H.R, ax = o => m3v(M, o), d = dist(H.p, S.cam);
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); gl.viewport(0, 0, R.w, R.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
  gl.useProgram(P.p); gl.bindVertexArray(HV.bva); const draw = u => { setU(P, {uVP: VP, uTime: S.time, uNo: T(TNoise, 2), uC: [0, 0, 0], uX: S.cam, uY: [0, 1, 0], uB: [0, 0, 0], ...u}); gl.drawArrays(gl.TRIANGLES, 0, HV.bn); ST.dc++ }, sky = env.amU.map((v, i) => v * .10 + (env.fogC || [0, 0, 0])[i] * .3 + .0012);
  if (V.rope) { const Q = V.rope, l = dist(Q.top, Q.foot); if (l > .3) { gl.depthMask(true); draw({uK: 2, uA: Q.top, uB: Q.foot, uC: Q.bow || [0, 0, 0], uW: [max(.016, d * .0009), max(.016, dist(Q.foot, S.cam) * .0009), 0, 0], uCol: [...env.amU.map((v, i) => v * [.6, .5, .36][i] + .006 + (V.beam ? .10 : 0) * [1, .9, .7][i]), 1]}); gl.depthMask(false) } }
  draw({uK: 0, uA: heliW(H, [0, 2.06, 0]), uX: mul(ax([1, 0, 0]), 5.3), uY: mul(ax([0, 0, 1]), 5.3), uW: [1, 4, frac(HV.spin * 1.9), 0], uCol: [...sky, .95]});
  draw({uK: 0, uA: heliW(H, [-.32, 1.12, -6.62]), uX: mul(ax([0, 1, 0]), .92), uY: mul(ax([0, 0, 1]), .92), uW: [0, 2, frac(HV.spin * 5.3), 0], uCol: [...sky, .9]});
  if (V.beam) { const B = V.beam, l = dist(B.p, B.to), e = wxAt(), k = (V.bk ?? 1) * (.55 + 1.1 * max(e.f, e.r * .7)); gl.blendFunc(gl.ONE, gl.ONE); draw({uK: 1, uA: B.p, uB: B.to, uW: [.15, l * .115, 0, 0], uCol: [1.0 * k, .97 * k, .86 * k, .05 * (V.day ?? 1)]}) }
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}

/* ---------- its lights, and what its wind does ---------- */
/* where the searchlight looks, from the clock: over the ground round the place, at whoever waits there, ahead of it on the way */
function heliAim(H, h, t) {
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
  const h = G.md && G.md.hl, H = G.phase == 'play' ? heliAt(G.t) : null; if (!H) { HV.aim = null; return HV.S = null }
  const w = heliAim(H, h, G.t); HV.aim = !HV.aim || dist(HV.aim, w) > 90 ? w : mix3(w, HV.aim, exp(-2.4 * dt));
  const Q = heliRope(G.t, h, H); if (Q && Q.q > .02) { const s = sin(G.t * .7) * .18, l = HV.slack = damp(HV.slack ?? 1, h.up.length ? 0 : 1, 3, dt); Q.bow = [s * l, 0, .2 * l * cos(G.t * .57)] }
  return HV.S = {H, rope: Q && Q.q > .02 ? Q : null, beam: heliBeam(H, HV.aim)};
}
const heliBeam = (H, to) => { const p = heliW(H, [0, -1.17, 1.8]), d = norm(sub(to, p)); return {p: madd(p, d, .3), to: madd(to, d, 1.5), d} };
/* called with the other lights of the frame (55 modeLights; the films at the end: 92a) */
function heliLights(cam, LC, parts, dt) {
  const V = heliShow(dt); HV.spin += dt; if (!V) return; const H = V.H, d = dist(H.p, cam), t = T0; if (d > 1600) return;
  const day = (V.day ?? 1) * smooth(1450, 620, d)/* (far out it is lost in the dark) */; if (S.hear && !(HV.cue > T0 && HV.cue < T0 + 9)) { HV.cue = T0 + 1.3; hearNote({type: 'snd', n: 'heli', p: H.p}) }   // (for those who cannot hear it: 88)
  if (V.beam) {
    const B = V.beam, l = dist(B.p, B.to), k = day * clamp(l * l / 900, .35, 3.2);
    if (d < 160 || dist(B.to, cam) < 110) LC.push({p: B.p, c: [430 * k, 415 * k, 370 * k], r: max(60, l * 1.9), d: B.d, cw: .966, keep: 1, i: 9});
    /* looking up into it: the lamp glares */
    const f = smooth(.72, .995, dot(norm(sub(cam, B.p)), B.d)); parts.push({p: B.p, s: .35 + d * .008 * (1 + 2 * f), t: 0, c: [(1.6 + 16 * f) * day, (1.55 + 15.5 * f) * day, (1.4 + 13.5 * f) * day, 1]});
    if (d > 60) { const g = clamp((d - 60) / 100) * .5 * day; parts.push({p: add(B.to, [0, 1, 0]), s: 7, t: 0, c: [.20 * g, .19 * g, .16 * g, 1]}) }
  }
  for (const [o, c, k] of HLAMP) {
    const b = k == 1 ? pow(max(0, sin(t * 4.4 + (o[1] > 0 ? 0 : 1.6))), 6) : k == 2 ? (frac(t * .8) < .045 || frac(t * .8 - .13) < .045 ? 1 : 0) : 1; if (b < .02) continue;
    const p = heliW(H, o); parts.push({p, s: (k ? .30 : .13) + d * (k ? .0048 : .0026), t: 0, c: [c[0] * b * day, c[1] * b * day, c[2] * b * day, 1]});
    if (k == 1 && d < 60) LC.push({p, c: [26 * b, 2.2 * b, 1.2 * b], r: 26, i: 77});
  }
  /* the wind from its rotor: dust and leaves blown out along the ground, low mist torn round */
  const g = terrainH(H.p[0], H.p[2]), lo = H.p[1] - g, w = clamp(1.35 - lo / 62) * (H.hov ?? 0), near = hypot(H.p[0] - cam[0], H.p[2] - cam[2]); HV.wind = w * clamp(1.4 - near / 75);
  if (w > .05 && near < 70) for (let n = 0; n < 3; n++) if (random() < dt * 26 * w) {
    const a = random() * TAU, r = 2.5 + random() * 7, x = H.p[0] + cos(a) * r, z = H.p[2] + sin(a) * r, v = (5 + random() * 5) * w, y = terrainH(x, z), wet = wxAt().r > .15 || SEA.n;
    if (n && !wet) part({p: [x, y + .1 + random() * .4, z], v: [cos(a + .5) * v, .7 + random() * 1.6, sin(a + .5) * v], g: 1.6, life: 1.1 + random(), s: .022 + random() * .02, t: 4, c: [.05, .036, .018, .9]});
    else part({p: [x, y + .3, z], v: [cos(a + .4) * v * .8, .5, sin(a + .4) * v * .8], life: 1.7, s: .6, gr: 1.5, t: 3, c: [env.fogC[0] * 1.5 + .004, env.fogC[1] * 1.5 + .004, env.fogC[2] * 1.5 + .004, .16 * w]});
  }
}
/* how its wind takes the smoke of the flares at p: {w how much, x, z which way: out from under it, away from the rope}, or null */
function heliBlow(p) {
  const V = HV.S, H = V && V.H; if (!H || H.p[1] < p[1]) return null; const d = hypot(H.p[0] - p[0], H.p[2] - p[2]), w = (H.hov ?? 0) * smooth(26, 9, d); if (w < .01) return null;
  const s = G.md && G.md.hl && !HV.film && heliPlace(G.md.hl.i), a = s ? [p[0] - s.f[0], p[2] - s.f[2]] : [p[0] - H.p[0], p[2] - H.p[2]], l = hypot(...a) || 1; return {w, x: a[0] / l, z: a[1] / l};
}
/* the trees and the grass move under it, the rain is driven aside: the wind near the camera, for the shaders (after 31c set the night's) */
function heliWind(dt) { const V = HV.S, k = HV.windE = damp(HV.windE || 0, V ? HV.wind || 0 : 0, 2.5, dt); HV.blow = (HV.blow || 0) + dt * k; if (k > .01) WXN.uW[2] += .95 * k; WXN.uW[3] += 2.2 * HV.blow }
