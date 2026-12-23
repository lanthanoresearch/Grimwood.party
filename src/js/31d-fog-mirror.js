/* ===== Mist that lies in the land, and what puddles mirror =====
   Both are read by the composite (30-render CMF), which has the finished scene and its depth.

   Mist: a map of the world (fogMap, once a night) says how high the ground or the water stands and how much mist gathers
   there: in hollows, along creeks, over ponds. The composite walks along each line of sight in a few steps through that
   layer, whose banks drift with the wind, so from inside it you see trunks one behind the other going pale, gaps and
   thick places, the lake's surface under it and clearer air above; never one flat colour.
   Puddles: the ground shader (30-render TFS) writes how much of a pixel is standing water into the scene's alpha (1 +
   that); there the composite looks up the mirrored ray in the picture: trunks, the cabin, people, a fire, or the sky. */

const FOGM = {tex: null, N: 160};
function fogMap() {
  if (!gl) return;
  const N = FOGM.N, W = MASK_W, px = W / N, H = new Float32Array(N * N), A = new Float32Array(N * N), B = new Float32Array(N * N), o = new Float32Array(N * N * 4), m = MASK_N / N;/* (a sixth of a second on a slow phone, once a night) */
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    H[j * N + i] = baseH((i + .5) * px - W / 2, (j + .5) * px - W / 2);
  }
  /* the land round about, wide and soft: ground below it is a hollow */
  const blur = (a, b, dx, dy) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += a[clamp(j + dy * k, 0, N - 1) * N + clamp(i + dx * k, 0, N - 1)]; b[j * N + i] = s / 5 } };
  blur(H, A, 1, 0); blur(A, B, 0, 1);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i; let wet = 0;
    if (MASK) for (let b = 1; b < m; b += 3) for (let a = 1; a < m; a += 3) wet = max(wet, MASK[(((j * m | 0) + b) * MASK_N + (i * m | 0) + a) * 4 + 1] || 0);
    const x = (i + .5) * px - W / 2, z = (j + .5) * px - W / 2, wl = wet > 40 ? waterAt(x, z) : null, h = wl != null ? max(H[k], wl) : H[k];
    o[k * 4] = h; o[k * 4 + 1] = clamp(.85 * smooth(-.8, 5, B[k] - h) + .7 * smooth(20, 128, wet)); o[k * 4 + 3] = 1;
  }
  if (!FOGM.tex) FOGM.tex = tex2(N, N, gl.RGBA16F);
  gl.bindTexture(gl.TEXTURE_2D, FOGM.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, o); gl.bindTexture(gl.TEXTURE_2D, null);
}
const fogU = () => ({uFg: T(FOGM.tex || TNoise, 7), uFgW: MASK_W});

/* GLSL. uGf: density of the thickest mist, how much of the land it covers (0 only the deepest hollows, 1 everywhere) */
function fogGLSL() {
  return `uniform sampler2D uFg;uniform float uFgW,uFgN;
/* mist at a place, 0..about 2: hugging the ground or the water, in drifting banks with clear lanes between them */
float fogD(vec3 P){vec2 m=textureLod(uFg,P.xz/uFgW+.5,0.).rg;float h=max(P.y-m.r,0.),pool=mix(m.g*m.g,.62+.38*m.g,uGf.y);
 float n=textureLod(uNo,(P.xz-uGw)*.017,0.).r*.6+textureLod(uNo,(P.xz-uGw*1.7)*.0061+vec2(.3,.6),0.).g*.4;
 float b=smoothstep(.38,.64,n+(m.g-.5)*.1);/* the top of a bank is not flat: it heaps up where it is thick */
 float H=.55+(1.35+2.2*m.g)*(.45+.9*b)*(.5+.5*uGf.y);return pool*(.05+1.7*b)*exp(-h*h/(H*H*1.6)-h*.12);}
/* the mist along the line of sight: rgb its light, a how much of the scene behind comes through */
vec4 fogWalk(vec3 r,float F,float jit,vec3 C){float T=1.,far=min(F,95.),t0=0.;vec3 o=vec3(0);
 for(int i=0;i<12;i++){if(float(i)>=uFgN)break;float x=(float(i)+1.)/uFgN,t1=far*x*x*(.35+.65*x),t=mix(t0,t1,.2+.6*jit);vec3 P=uCam+r*t;
  float a=1.-exp(-uGf.x*fogD(P)*(t1-t0));o+=T*a*C*(.72+.4*smoothstep(0.,1.,t/30.))*(.78+.4*smoothstep(0.,3.5,P.y-textureLod(uFg,P.xz/uFgW+.5,0.).r));/* lighter near its top, where the night sky gets in */T*=1.-a;t0=t1;}
 return vec4(o,T);}
`;
}
/* the mirrored ray, marched through the scene's own depth in a few growing steps */
function mirrorGLSL() {
  return `uniform mat4 uMVP;uniform float uMirN;
vec3 mirror(vec3 P,vec3 q,float jit,vec3 sky){float t=.12+.1*jit;
 for(int i=0;i<22;i++){if(float(i)>=uMirN)break;vec3 X=P+q*t;vec4 c=uMVP*vec4(X,1.);if(c.w<.1)break;vec2 s=c.xy/c.w*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)break;
  float z=lz(textureLod(uD,s,0.).r),d=c.w-z;if(d>.03&&d<.35+t*.5){vec2 e=min(s,1.-s);return mix(sky,min(textureLod(uC,s,0.).rgb,vec3(6.)),smoothstep(0.,.05,min(e.x,e.y)));}
  t*=1.+7.5/uMirN;t+=.02;}
 return sky;}
`;
}
