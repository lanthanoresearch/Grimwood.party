/* ===== Drawing the weather: rain, its splashes, drips and rings, wet things, leaves on the wind =====
   What happens when is in 31b-weather-night.js. Nothing here allocates per frame, and nothing is drawn at all on a dry,
   ordinary night. Drops and leaves are placed by the graphics card from their number alone (gl_InstanceID): each has its
   spot in a box that travels with the camera and wraps round, so there are no buffers and no popping. Splashes stand on
   a few hundred real spots of the ground, rocks and roofs near you, a handful of which are looked up anew each frame. */

/* GLSL for anything that can be wet (LIT in 30-render has it): uWf = how wet, how hard it rains, lightning, low quality */
function wxWetGLSL() {
  return `
uniform vec4 uWf,uRfA[4],uRfB[4],uRfC[4]/* missing boards: bits left, right, where they start, their width */;uniform vec3 uRl;/* how rain leans */uniform int uRfN;
/* 1 under a roof (31b wxUnder is the same test); pad: how far past the walls */
float wxRoof(vec3 P,float pad){for(int i=0;i<uRfN;i++){vec4 A=uRfA[i],b=uRfB[i],g=uRfC[i];vec2 d=P.xz-A.xy,q=vec2(d.x*A.z-d.y*A.w,d.x*A.w+d.y*A.z),a=abs(q);float y=mix(b.w,b.z,a.x/b.x);if(a.x>=b.x+pad||a.y>=b.y+pad||P.y>=y-.03)continue;if(g.w<=0.)return 1.;
 bool in_=a.x<b.x&&a.y<b.y;d-=uRl.xz*(y-P.y);q=vec2(d.x*A.z-d.y*A.w,d.x*A.w+d.y*A.z);a=abs(q);if(a.x>=b.x||a.y>=b.y){if(in_||a.x<b.x+pad&&a.y<b.y+pad)return 1.;continue;}
 /* half in, half out at a gap's edges: drops scatter */float t=(q.y-g.z)/g.w;int m=int(q.x>0.?g.y:g.x);vec3 k3=floor(vec3(t-.35,t,t+.35));float o=0.;for(int j=0;j<3;j++){int k=int(k3[j]);if(k<0||((m>>k)&1)==0)o+=.3333;}return o>.99?1.:o;}return 0.;}
/* rings where drops land on standing water: the slope they give the surface */
vec2 wxRings(vec2 p,float t,float k){vec2 s=vec2(0);for(int i=0;i<2;i++){if(i==1&&uWf.w>.5)break;vec2 q=p*(i==0?2.3:3.7)+float(i)*17.3,c=floor(q),f=q-c-.5;int x=int(c.x),y=int(c.y);
  float h=wxHs(x+i*97,y),T=t*(1.1+.7*h)+h*9.,n=floor(T),u=T-n;int m=int(n);if(wxHs(x+m*7,y+m*3+i*31)>k)continue;
  vec2 d=f-(vec2(wxHs(x-m,y+11),wxHs(x+5,y+m))-.5)*.36;float r=length(d)+1e-4,w=(r-u*.4)*30.;s+=d/r*sin(w)*exp(-w*w*.22)*(1.-u)*(1.-u)*smoothstep(.5,.36,max(abs(f.x),abs(f.y)));}return s;}
/* wet: darker, and it shines. up: how much the surface looks at the sky; soak: how much it drinks (1 earth, .9 wood) */
void wxWetten(float W,float up,float soak,inout vec3 A,inout float R,inout float sp){float k=W*(.55+.45*up);A*=1.-.56*k*soak;R=mix(R,R*.34+.07,k);sp=mix(sp,max(sp,.04),k);/* a film of water: more, and a torch turned the ground at your feet to pale sand */}
`;
}
/* the uniforms all of it reads: with the clouds' own in wxU() */
const wxWetU = () => ({uWf: WXN.uF, uRfA: WXN.RA, uRfB: WXN.RB, uRfC: WXN.RC, uRl: WXN.uR, uRfN: WXN.uF[0] > .004 || WXN.uF[1] > .004 ? WXN.rn : 0, uWd: WXN.uW, uWl: WXN.uL});

/* --- shared by the drops and the leaves: the lights falling on a point in the air --- */
const WXD_LIGHT = `${LFALL}uniform vec3 uCam,uAmU,uSunC,uMoC;uniform int uNL;uniform vec4 uLP[8],uLD[8];uniform vec3 uLC[8];
vec3 airLight(vec3 P,float fwd){vec3 V=normalize(P-uCam),c=uAmU*1.1+uMoC*.10+uSunC*.5*uWf.z;
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;float a=lfall(d2,uLD[i],r);vec3 l=L/sqrt(d2);
  if(uLD[i].w>-1.)a*=smoothstep(uLD[i].w,uLD[i].w+.06,dot(-l,uLD[i].xyz));
  c+=uLC[i]*a*(.35+fwd*pow(max(dot(V,l),0.),6.));}return c;}
float h1(int i,int k){return wxHs(i*7+k*131,i*3+k*17+5);}
`;
/* rain (uMd 0), drips from the branches after it (1) */
const WXD_VS = () => `uniform mat4 uVP;uniform vec4 uRv/* velocity, streak seconds */,uRo/* how far they have come, pixel size at 1 m */;uniform vec3 uBx;uniform float uMd;out vec2 vU;out vec3 vC;out float vA,vD;
uniform float uTime;${wxGLSL()}${WXD_LIGHT}
void main(){int i=gl_InstanceID;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
 /* three depths of it: a few big drops close by, that are there and gone; those within a few steps; and the many, fine and
    soft, that fade into the air behind them (31f). Big drops fall faster, and each is as wide as it is near */
 int k=i&15;float nr=uMd>.5?0.:float(k<2),far=uMd>.5?0.:float(k>5),h=h1(i,4),fall=.84+.24*h+.18*nr;vec3 B=uBx*(nr>.5?.62:far>.5?2.7:1.15);
 vec3 P=vec3(h1(i,1),h1(i,2),h1(i,3))*B+uRo.xyz*vec3(1.,fall,1.);vec3 rel=mod(P-uCam+B*.5,B)-B*.5;P=uCam+rel;
 vec3 v=uRv.xyz*vec3(1.,fall,1.),b=P-v*uRv.w*(1.+.35*nr+.6*far),m=mix(P,b,q.y);
 float d=length(m-uCam),px=uRo.w*d,r0=uMd>.5?.0032:nr>.5?.0019+.0013*h:.0011+.0004*far,w=max(r0,px*(.42+.25*far));
 vA=min(1.,r0/w+.10*(1.-far))*(1.-smoothstep(.36,.5,max(max(abs(rel.x)/B.x,abs(rel.z)/B.z),abs(rel.y)/B.y)))*(nr>.5?.5*smoothstep(.35,.8,d):smoothstep(.7,1.9,d))*(.35+.65*h1(i,11));
 /* looking up into it they come at you end on, short: bigger and brighter, or on a small screen there would be nothing */float up=smoothstep(.45,.85,(m.y-uCam.y)/max(d,.01));w*=1.+(uWf.w>.5?.7:.25)*up;vA*=1.+(uWf.w>.5?1.1:.4)*up;/* it comes in sheets: thick ones and thin ones, going by with the wind */if(uMd<.5)vA*=.4+1.1*smoothstep(.3,.7,wxN((P.xz-uRo.xz*.85)*.13+P.y*.02));
 vec3 s=normalize(cross(v,m-uCam)+1e-5);P=m+s*(q.x*2.-1.)*w;
 /* no drop under a roof, nor through one: its lower end decides */
 vec4 mc=uVP*vec4(mix(uCam+rel,b,.5),1.);float ml=length(uCam+rel-b)*2.5+.3;/* most of them are behind you or beside the picture: done with those before any light is worked out */
 if(mc.w<-ml||abs(mc.x)>abs(mc.w)+ml||abs(mc.y)>abs(mc.w)+ml||wxRoof(uCam+rel,.32)>.5||wxRoof(b,.32)>.5)vA=0.;
 vC=vA>.003?airLight(m,3.2)+uAmU*(uMd<.5?1.7:.3)/* clear water shows the whole sky, upside down */:vec3(0);vC=mix(vC,vec3(dot(vC,vec3(.3,.5,.2))),.5)/* clear water, not sparks */;vC/=1.+2.6*max(vC.r,vC.b);vC*=.72;/* right by a flame a drop glints, it does not blaze */vU=vec2(q.x*2.-1.,q.y);gl_Position=vA>.003?uVP*vec4(P,1.):vec4(2.,2.,2.,1.);vD=gl_Position.w;}`;
const WXD_FS = `in vec2 vU;in vec3 vC;in float vA,vD;uniform sampler2D uD;uniform vec2 uRes,uNF;uniform float uK;out vec4 o;
void main(){float d=texture(uD,gl_FragCoord.xy/uRes).r,z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));
 float e=1.-vU.x*vU.x,a=vA*e*e*smoothstep(0.,.3,vU.y)*smoothstep(1.,.2,vU.y)*clamp((z-vD)*4.,0.,1.);o=vec4(vC*a*uK,a*.05);}`;
/* splashes: a crown of droplets and a spreading ring at each spot, over and over */
const WXS_VS = () => `layout(location=4)in vec4 iP;uniform mat4 uVP;uniform vec3 uRt;uniform float uTime,uK;out vec2 vU;out vec3 vC;flat out float vS,vR,vH;out float vD,vA;${wxGLSL()}${WXD_LIGHT}
void main(){int i=gl_InstanceID;float kd=floor(iP.w),wf=iP.w-kd/* 1: on a body, 2: falling from a brim (31g) */,T=uTime*(1.5+wf)+wf*37.,n=floor(T),u=(T-n)*(kd>1.5?1.7:2.6);int m=int(n);bool ring=gl_VertexID>5;int k=gl_VertexID%6;vec2 q=vec2(k==1||k==3||k==4,k==2||k==4||k==5);
 float d=distance(iP.xyz,uCam);bool off=u>1.||kd>.5&&ring||h1(i+m,9)>uK||iP.w<=0.||d>14.||(iP.y>uCam.y&&wxRoof(uCam,0.)>.5)/* on the roof over your head */;vU=ring?q*2.-1.:vec2(q.x*2.-1.,q.y);vS=u;vR=ring?1.:0.;vH=h1(i-m,10);
 vec3 P=iP.xyz+(kd>.5?vec3(0):vec3(h1(i-m,6)-.5,0.,h1(i+m,7)-.5)*.22);float nr=kd>.5?smoothstep(.35,2.6,d):1./* on your own hands, right by your eyes, it is a fine spray of a few millimetres */,s=(.7+.7*h1(i+m,8))*(kd>.5?mix(.18,.62,nr):1.);
 if(kd>1.5){vR=2.;P+=uRt*vU.x*.0028+vec3(0.,vU.y*(.018+.09*u)-2.6*u*u,0.);}else if(ring){float r=(.02+.10*u)*s;P+=vec3(vU.x*r,.012,vU.y*r);}else P+=uRt*vU.x*.062*s+vec3(0.,vU.y*.085*s+.004,0.);
 vA=smoothstep(14.,8.,d)*(kd>.5?mix(.5,1.,nr)*smoothstep(.12,.3,d):smoothstep(.3,.7,d));vC=off?vec3(0):airLight(P,1.);vC/=1.+.8*max(vC.r,vC.b);gl_Position=off?vec4(2.,2.,2.,1.):uVP*vec4(P,1.);vD=gl_Position.w;}`;
const WXS_FS = `in vec2 vU;in vec3 vC;flat in float vS,vR,vH;in float vD,vA;uniform sampler2D uD;uniform vec2 uRes,uNF;out vec4 o;
void main(){float d=texture(uD,gl_FragCoord.xy/uRes).r,z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));if(vD>z+.02)discard;float a=0.;
 if(vR>1.5)a=(1.-vU.x*vU.x)*smoothstep(0.,.2,vU.y)*smoothstep(1.,.3,vU.y)*.5;
 else if(vR>.5){float r=length(vU);a=max(0.,1.-r);a*=a*(1.-vS)*(1.-vS)*.13;/* a dim flash of spray on the ground, no drawn ring: rings are for standing water */}
 else{/* a few droplets thrown up at random, no two splashes alike, over a short thin column */for(int j=0;j<6;j++){float f=float(j),h=fract(vH*(7.3+f*3.1)),g=fract(vH*(13.7+f*5.3));float x=(h-.5)*1.7*(.25+vS),y=(1.3+1.6*g)*vS*(1.-vS*(.8+.3*h));vec2 e=(vU-vec2(x,y))*vec2(1.5,1.);e.x-=e.y*(h-.5)*1.2;a+=smoothstep(.06+.09*g,.0,length(e))*(.35+.8*h);}a+=smoothstep(.2,.0,abs(vU.x))*smoothstep(.45,.0,vU.y)*(1.-vS)*(1.-vS)*.7;a*=(1.-vS*vS)*smoothstep(0.,.16,vU.y)*smoothstep(1.,.8,vU.y)*smoothstep(1.,.75,abs(vU.x));/* (soft at the card's own edges) */}
 o=vec4(vC*a*vA*1.5,a*vA*.12);}`;
/* leaves torn loose by a strong wind: tumbling, lit like anything else in the air */
const WXL_VS = () => `uniform mat4 uVP;uniform vec4 uRv,uRo;uniform vec3 uBx;uniform float uTime,uK;out vec2 vU;out vec3 vC;out float vD;${wxGLSL()}${WXD_LIGHT}
void main(){int i=gl_InstanceID;vec2 q=vec2(gl_VertexID==1||gl_VertexID==3||gl_VertexID==4,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)*2.-1.;float h=h1(i,4),t=uTime*(1.6+2.*h)+h*40.;
 vec3 P=vec3(h1(i,1),h1(i,2),h1(i,3))*uBx+uRo.xyz*vec3(.75+.5*h,.12+.2*h,.75+.5*h);P+=vec3(sin(t*.9),sin(t*1.3)*.8,cos(t*.7))*.7;vec3 rel=mod(P-uCam+uBx*.5,uBx)-uBx*.5;P=uCam+rel;
 vec3 a=normalize(vec3(cos(t*2.1),sin(t*1.7)*.8,sin(t*2.1))),b=normalize(cross(a,vec3(sin(t),.6,cos(t*1.4))));float s=(.024+.03*h1(i,5))*(1.-smoothstep(.38,.5,max(max(abs(rel.x)/uBx.x,abs(rel.z)/uBx.z),abs(rel.y)/uBx.y)))*step(h1(i,8),uK)*step(wxRoof(P,.3),.5)*smoothstep(.5,1.2,length(rel));
 P+=a*q.x*s*.62+b*q.y*s;vec3 al=mix(vec3(.10,.075,.03),vec3(.05,.06,.02),h1(i,6));vC=al*airLight(P,.6)*1.5;vU=q;gl_Position=s>.001?uVP*vec4(P,1.):vec4(2.,2.,2.,1.);vD=gl_Position.w;}`;
const WXL_FS = `in vec2 vU;in vec3 vC;in float vD;uniform sampler2D uD;uniform vec2 uRes,uNF;out vec4 o;
void main(){float d=texture(uD,gl_FragCoord.xy/uRes).r,z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));if(vD>z||abs(vU.x)>1.-vU.y*vU.y)discard;o=vec4(vC*(abs(vU.x)<.08?.6:1.),1.);}`;

const WXD = {p: null, s: null, l: null, va: null, vb: null, S: null, n: 0, at: 0, o: [0, 0, 0], lo: [0, 0, 0], open: 1};
/* what each of the draws sets, filled in again every frame */
const WXD_U = {rain: {uRv: null, uRo: [0, 0, 0, 0], uBx: [9, 9, 9], uMd: 0, uK: 1}, drip: {uRv: [0, -7, 0, .02], uRo: [0, 0, 0, 0], uBx: [11, 11, 11], uMd: 1, uK: 1.2},
  leaf: {uRv: null, uRo: [0, 0, 0, 0], uBx: [26, 12, 26], uK: 1}, spl: {uRt: null, uK: 1}};
const wxFill = (o, a, px) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; o[3] = px };
/* the lightning as the eye takes it: eyes used to the dark are not blinded by it */
const wxFl = () => wxAt().fl * min(1, 2.2 / (WX.adapt || 1));
/* once a frame (wxTick): the numbers the shaders read */
function wxDrawTick(cam, dt, on) {
  const W = wxAt(), k = on || WXN.force ? 1 : 0, d = WX.wd;
  WXN.uW[0] = d[0]; WXN.uW[1] = d[1]; WXN.uW[2] = W.w; WXN.uW[3] = W.ph;
  WXN.uF[0] = W.wet * k; WXN.uF[1] = W.r * k; WXN.uF[2] = wxFl() * k; WXN.uF[3] = Q.ms ? 0 : 1;
  WXN.uL[0] = cos(W.fa || 0) * .97; WXN.uL[1] = .22; WXN.uL[2] = sin(W.fa || 0) * .97; WXN.uL[3] = WXN.uF[2];
  if (W.wet > .004 || W.r > .004 || W.w > .5) wxRoofs(cam);
  /* how far the drops and leaves have travelled: they lean with the gust where you are */
  const g = min(1.6, wxGust(cam[0], cam[2])); WXD.g = damp(WXD.g ?? g, g, .8, dt);
  WXD.v = WXD.v || [0, 0, 0, 0]; WXD.v[0] = d[0] * WXD.g * 3.4; WXD.v[1] = -8.6; WXD.v[2] = d[1] * WXD.g * 3.4; WXD.v[3] = .03;
  WXN.uR[0] = WXD.v[0] / 8.6; WXN.uR[2] = WXD.v[2] / 8.6;
  for (let i = 0; i < 3; i++) WXD.o[i] += WXD.v[i] * dt;
  WXN.uG[0] += d[0] * (.12 + W.w * .8) * dt; WXN.uG[1] += d[1] * (.12 + W.w * .8) * dt;   // the fog's banks drift
  WXD.lo[0] += d[0] * WXD.g * 6 * dt; WXD.lo[1] -= 1.2 * dt; WXD.lo[2] += d[1] * WXD.g * 6 * dt;
  if (WXD.oc == null || (WXD.ot = (WXD.ot || 0) + dt) > .3) { WXD.ot = 0; WXD.oc = canopyAt(cam[0], cam[2]) }
  WXD.open = damp(WXD.open, WXD.oc, .7, dt); rainFeel(cam, dt);
}
/* a few splash spots looked up again each frame: the oldest first, somewhere within 11 m of the camera, more of them near */
function wxSpots(cam, N, per, M, t) {
  if (!WXD.S || WXD.n != N) {
    WXD.S = new Float32Array(N * 4); WXD.n = N; WXD.at = 0;
    if (!WXD.va) { WXD.va = gl.createVertexArray(); WXD.vb = gl.createBuffer() }
    gl.bindVertexArray(WXD.va); gl.bindBuffer(gl.ARRAY_BUFFER, WXD.vb); gl.bufferData(gl.ARRAY_BUFFER, WXD.S.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(4, 1);
    per = window.__T ? N : 40;
  }
  const S = WXD.S;
  for (let k = 0; k < per; k++) {
    const i = WXD.at++ % (N - M), a = random() * TAU, r = .6 + 10.4 * pow(random(), .8), x = cam[0] + cos(a) * r, z = cam[2] + sin(a) * r, s = structAt(x, z), in_ = s && s.t == 'cabin' && !wxUnder([x, s.h + .3, z], 0) && ((q = toLoc(s, x, z)) => abs(q[0]) < HOUSE.cabin.w && abs(q[1]) < HOUSE.cabin.l)(), y = surf(x, z, in_ ? s.h + .3 : 1e4);
    S[i * 4] = x; S[i * 4 + 1] = y; S[i * 4 + 2] = z; S[i * 4 + 3] = surf.kind == 'water' ? 0 : .05 + .9 * random();   // (water has rings of its own: 33-water)
  }
  rainSpots(S, N, M, cam, t);   // the last of them are on people (31g)
  gl.bindBuffer(gl.ARRAY_BUFFER, WXD.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S);
}
/* after the composite, before the bloom: into the lit scene, hidden by what is in front (the depth texture) */
function wxDraw(S, R, VP, LU) {
  const r = WXN.uF[1], wet = WXN.uF[0], wind = smooth(.6, .95, WXN.uW[2]) * (WXD.g > .5 ? 1 : 0), low = Q === QUAL.low, hi = Q === QUAL.high;
  const drip = wet > .25 ? wet * (1 - WXD.open) : 0;/* big drops off the leaves: after the rain, and while it falls, for under a thick crown they are most of what comes through */
  if (r < .015 && drip < .05 && wind < .02 || WCAM.under > 0) return;
  const px = 2 * CAMV.hy / R.h, U = WXD.U || (WXD.U = {uVP: null, uD: T(null, 4), uRes: [0, 0], uNF: [CAMN, CAMF]});
  U.uVP = VP; U.uD.x = R.d; U.uRes[0] = R.w; U.uRes[1] = R.h;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  if (r >= .015 || drip >= .05) {
    const P = WXD.p || (WXD.p = prog(WXD_VS(), WXD_FS)); gl.useProgram(P.p); setU(P, LU); setU(P, U); gl.bindVertexArray(emptyVAO);
    if (r >= .015) { const u = WXD_U.rain; u.uRv = WXD.v; u.uK = 1 - .6 * (S.post.sense || 0)/* cold drops hardly show in the creature's red sight */; wxFill(u.uRo, WXD.o, px); setU(P, u);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (low ? 2600 : hi ? 14000 : 8500) * min(1, .12 + r) * lerp(.3, 1, WXD.open) * (low ? 1 + .8 * smooth(.45, .9, cross(S.up, S.right)[1]) : 1) | 0); ST.dc++ }
    if (drip >= .05) { const u = WXD_U.drip; u.uRo[1] = WXD.o[1] * .8; u.uRo[3] = px; setU(P, u); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 70 * drip | 0); ST.dc++ }
  }
  if (r >= .015) {
    wxSpots(S.cam, low ? 320 : hi ? 1500 : 1000, low ? 3 : 10, low ? 24 : hi ? 90 : 60, S.time);
    const P = WXD.s || (WXD.s = prog(WXS_VS(), WXS_FS)); gl.useProgram(P.p); setU(P, LU); setU(P, U); WXD_U.spl.uRt = S.right; WXD_U.spl.uK = min(1, .15 + r); setU(P, WXD_U.spl);
    gl.bindVertexArray(WXD.va); gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, WXD.n); ST.dc++;
  }
  if (wind >= .02) {
    const P = WXD.l || (WXD.l = prog(WXL_VS(), WXL_FS)); gl.useProgram(P.p); setU(P, LU); setU(P, U); WXD_U.leaf.uRv = WXD.v; wxFill(WXD_U.leaf.uRo, WXD.lo, px); WXD_U.leaf.uK = wind; setU(P, WXD_U.leaf); gl.bindVertexArray(emptyVAO);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, low ? 80 : 220); ST.dc++;
  }
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
}

/* how wet someone is: soaked in half a minute of rain, dry again a couple of minutes after they get under a roof */
function wxBody(e) {
  const W = WXN.uF[0]; if (W < .004 && !e.wxw) return 0;
  const tg = wxUnder(e.pos) ? 0 : W, dt = e.wxt != null ? clamp(T0 - e.wxt, 0, .5) : 0; e.wxt = T0;
  e.wxw = e.wxw == null ? tg : tg > e.wxw ? min(tg, e.wxw + dt * .035) : max(tg, e.wxw - dt * .008);
  return e.wxw;
}
