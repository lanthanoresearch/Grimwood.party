/* ===== Drawing the weather: rain, its splashes, drips and rings, wet things, leaves on the wind =====
   What happens when is in 31b-weather-night.js. Nothing here allocates per frame, and nothing is drawn at all on a dry,
   ordinary night. Drops and leaves are placed by the graphics card from their number alone (gl_InstanceID): each has its
   spot in a box that travels with the camera and wraps round, so there are no buffers and no popping. Splashes stand on
   a few hundred real spots of the ground, rocks and roofs near you, a handful of which are looked up anew each frame. */

/* GLSL for anything that can be wet (LIT in 30-render has it): uWf = how wet, how hard it rains, lightning, low quality */
function wxWetGLSL() {
  return `
uniform vec4 uWf,uRfA[6],uRfB[6],uRfD[6]/* a ceiling: its height, where it stops; holes: how many */,uRfH[12]/* the holes */,uRfC[6]/* missing boards: bits left, right, where they start, their width */;uniform vec3 uRl;/* how rain leans */uniform int uRfN;
/* 1 under a roof (31b wxUnder is the same test); pad: how far past the walls */
float wxRoof(vec3 P,float pad){for(int i=0;i<uRfN;i++){vec4 A=uRfA[i],b=uRfB[i],g=uRfC[i];vec2 d=P.xz-A.xy,q=vec2(d.x*A.z-d.y*A.w,d.x*A.w+d.y*A.z),a=abs(q);float y=mix(b.w,b.z,a.x/b.x);if(b.y<0.){/* round */float r=length(q);if(r<b.x&&P.y<mix(b.w,b.z,r/b.x))return 1.;continue;}if(a.x>=b.x+pad||a.y>=b.y+pad||P.y>=y-.03)continue;vec4 e=uRfD[i];if(P.y<e.x&&a.x<b.x&&a.y<b.y&&(q.y<e.y||q.y>e.z))return 1.;
 if(e.w>0.){/* caved in: it comes straight through there, blown aslant like all of it */vec2 D=d-uRl.xz*(y-P.y),h=vec2(D.x*A.z-D.y*A.w,D.x*A.w+D.y*A.z);bool op=false;for(int j=0;j<2;j++){if(float(j)>=e.w)break;vec4 H=uRfH[i*2+j];if(h.x>H.x&&h.x<H.y&&h.y>H.z&&h.y<H.w)op=true;}if(op)return 0.;}if(g.w<=0.)return 1.;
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
const wxWetU = () => ({uWf: WXN.uF, uRfA: WXN.RA, uRfB: WXN.RB, uRfC: WXN.RC, uRfD: WXN.RD, uRfH: WXN.RH, uRl: WXN.uR, uRfN: WXN.uF[0] > .004 || WXN.uF[1] > .004 || SEA.n == WINTER ? WXN.rn : 0, uSnD: SNOW.wd, uSnK: SNOW.k, uWd: WXN.uW, uWl: WXN.uL});

/* --- shared by the drops and the leaves: the lights falling on a point in the air ---
   back: how much of a lamp's light it throws every way; fwd: how much goes on towards you when you look at the lamp through it;
   amb: how much of the sky's glow it takes. The moon and lightning (uSunD: from where) shine through drops as lamps do */
const WXD_LIGHT = `${LFALL}uniform vec3 uCam,uAmU,uSunC,uMoC,uSunD;uniform int uNL;uniform vec4 uLP[8],uLD[8];uniform vec3 uLC[8];
vec3 airLight(vec3 P,float back,float fwd,float amb){vec3 V=normalize(P-uCam);float m=max(dot(V,uSunD),0.);m*=m;m*=m;vec3 c=uAmU*amb+uMoC*(.10*amb+.12*fwd*m*m*m)+uSunC*uWf.z*(.5*amb+.06*fwd*m);
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;float a=lfall(d2,uLD[i],r);vec3 l=L/sqrt(d2);
  if(uLD[i].w>-1.)a*=smoothstep(uLD[i].w,uLD[i].w+.06,dot(-l,uLD[i].xyz))*2.3/* a tight beam: what it hits stands out against the dark behind */;
  float f=max(dot(V,l),0.);f*=f;c+=uLC[i]*a*(back+fwd*f*f*f);}return c;}
float h1(int i,int k){return wxHs(i*7+k*131,i*3+k*17+5);}
`;
/* rain (uMd 0), and what drips after it and beside it (1): off the branches, off the eaves of the nearest roofs, off people.
   A falling drop is clear water (owner msg 210: "not like white lines taking up your screen. It's like it's water"). It has no
   light of its own: all you ever see of it is what a lamp, the moon or lightning sends through it, a good deal when you look
   towards the light and little with the light behind you, and a trace of the sky. So without a light the drops themselves are
   nearly nothing; the haze (31-weather), the splashes, the rings and the wet ground say that it rains. A few near ones, many
   fine ones further off; what is close to your eye is out of focus: wide, soft and faint, never a line */
const WXD_VS = () => `uniform mat4 uVP;uniform vec4 uRv/* velocity, streak seconds */,uRo/* how far they have come, pixel size at 1 m */;uniform vec3 uBx,uCv/* how the camera moves: run, and the rain comes at you */;uniform float uMd,uSt/* a storm */,uGr/* .5..1: through goggles (kept long: dim streaks, never bright grains like snow) */;uniform vec4 uDo;/* the dome about you: no weather outside it (21e) */uniform vec4 uWd,uCo/* the map of the tree tops: its middle, 1 / its width */,uPd[3]/* wet people near you: the head, how wet */;uniform sampler2D uCn;out vec2 vU;out vec3 vC;out float vA,vD;flat out float vSh,vHw/* four drops in one piece: how wide each is, in quarters of it */;
uniform float uTime;${wxGLSL()}${WXD_LIGHT}
/* how much of the rain comes down at a spot. A storm: curtains that cross the woods with the gusts (31b wxGust); rain: thinner and thicker drifts */
float front(vec2 p){float s=dot(p,vec2(-uWd.y,uWd.x)),w=uWd.w,a=sin(dot(p,uWd.xy)*.05-w*1.29+sin(s*.034+w*.32)*1.6),b=.5+.5*sin(w*.21+1.)*sin(w*.108);return smoothstep(-.5,.9,a)*min(1.,.45+b);}
void main(){int i=gl_InstanceID;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(2.,2.,2.,1.);vU=vec2(q.x*2.-1.,q.y);vC=vec3(0);vA=vD=vSh=vHw=0.;
 float h=h1(i,4),rad=mix(.0006,.0015,h*h)*(1.+.6*uWf.w)/* the drop's own half width (low quality has fewer, and larger ones) */,k=1.;vec3 P,v;bool sh=false,four=false;
 if(uMd>.5){rad=.0022;if(h1(i,13)>uSt)return;/* (uSt: how much drips) */
  int kd=i&7;if(kd<5){/* off the leaves: under the crowns, nowhere else */vec3 B=uBx,C=uCam;P=vec3(h1(i,1),h1(i,2),h1(i,3))*B+uRo.xyz*vec3(0.,.8+.3*h,0.);vec3 r=mod(P-C+B*.5,B)-B*.5;P=C+r;v=vec3(0.,-6.5,0.);
   k=smoothstep(.5,.36,max(max(abs(r.x),abs(r.z))/B.x,abs(r.y)/B.y))*smoothstep(.85,.4,textureLod(uCn,(P.xz-uCo.xy)*uCo.z+.5,0.).r);}
  else{/* off an edge: each spot lets go of a drop now and then, and it falls faster and faster */float T=uTime*(.7+.5*h)+h*31.,n=floor(T),t=(T-n)/(.7+.5*h);int m=int(n);if(h1(i+m,9)>.6)return;v=vec3(0.,-9.8*t,0.);
   if(kd<7){int j=kd-5;if(j>=uRfN)return;vec4 A=uRfA[j],b=uRfB[j];if(b.y<0.)return;vec2 e=vec2((i&8)==0?b.x+.05:-b.x-.05,(h1(i,1)*2.-1.)*b.y);P=vec3(A.x+e.x*A.z+e.y*A.w,b.z-4.9*t*t,A.y-e.x*A.w+e.y*A.z);}
   else{vec4 H=uPd[(i>>3)%3];if(h1(i-m,10)>H.w)return;float a=h1(i+m*3,1)*6.283;P=H.xyz+vec3(cos(a)*.15,-4.9*t*t,sin(a)*.15);k=.8;}}
 }else{
  int g=i%10;four=g>5&&uWf.w<.5/* the ones far off come four to a piece: many fine drops for the price of a few (low quality has too few dots on the screen to show them: there all are nearer) */;sh=i%(uWf.w>.5?22:11)==10;/* a sheet: not a drop but a strip of them, further off, blown past */
  vec3 F=normalize(vec3(uVP[0][3],uVP[1][3],uVP[2][3]))/* where you look: most of each box stands in front of you */,B=uBx*(g<1?1.:g<6||uWf.w>.5?1.65:3.3);float fall=.82+.3*h;if(sh){B=uBx*vec3(4.4,2.9,4.4);fall=1.;}
  vec3 C=uCam+F*B*.4;P=vec3(h1(i,1),h1(i,2),h1(i,3))*B+uRo.xyz*vec3(1.,fall,1.);vec3 r=mod(P-C+B*.5,B)-B*.5;P=C+r;v=uRv.xyz*vec3(1.,fall,1.);
  k=smoothstep(.5,.36,max(max(abs(r.x)/B.x,abs(r.z)/B.z),abs(r.y)/B.y));}
 if(uDo.w>0.){vec3 a=(P-vec3(0.,uDo.z,0.))/uDo.xyx;if(dot(a,a)>1.)return;}
 if(k<=0.)return;
 vec3 b=P-(v-uCv)*uRv.w*(sh?9.:mix(1.,.45,uGr)*(four?2.2:1.)),m=mix(P,b,q.y);
 /* most of them are beside the picture: done with those before anything else is worked out */
 vec4 mc=uVP*vec4(mix(P,b,.5),1.);float ml=length(P-b)*2.5+.3;if(mc.w<-ml||abs(mc.x)>abs(mc.w)+ml||abs(mc.y)>abs(mc.w)+ml)return;
 float d=length(m-uCam),px=uRo.w*d,w=sh?.16+.22*h:max(rad+.006*max(0.,1.-d/6.),px*.5);
 vA=k*(four?smoothstep(6.,10.,d):smoothstep(.4,2.6,d));
 if(uMd<.5){/* little under a thick crown (it comes off the leaves as drips), nor under a roof or through one: its lower end decides */
  float op=smoothstep(.3,.85,textureLod(uCn,(P.xz-uCo.xy)*uCo.z+.5,0.).r),fr=front(P.xz);
  if(sh)vA*=mix(.11,.17*fr*fr,uSt)*(1.+.35*uWf.w)*op*smoothstep(4.,10.,d);else{vA*=min(1.,rad/w);
   float n=wxN(P.xz*.12-uWd.xy*uTime*.5+P.y*.05);if(h1(i,9)>mix(.35+.95*n,.2+.85*fr,uSt)*mix(.2,1.,op))vA=0.;}
 }else vA*=min(1.,rad/w);
 if(vA<.002||wxRoof(P,uMd>.5?0.:.32)>.5||wxRoof(b,uMd>.5?0.:.32)>.5)return;
 /* now and then a drop is turned just so and glints */float gt=sh?1.:uGr>.5?.35:.8+3.*pow(h1(i,11),8.)*smoothstep(2.,6.,d);/* through goggles a drop is a dim streak, not a bright glint */
 vC=airLight(m,.3*gt,3.4,sh?1.3:.95);vC=mix(vC,vec3(dot(vC,vec3(.3,.5,.2))),.2);vC/=1.+3.2*max(vC.r,vC.b);/* right by a flame a drop glints, it does not blaze */
 vec3 s=normalize(cross(v-uCv,m-uCam)+1e-5);vSh=sh?1.+h*37.:four?-1.-h*37.:0.;if(four&&!sh){float W=max(.11,w*6.7);vHw=w/(W*.5);w=W;}gl_Position=uVP*vec4(m+s*vU.x*w,1.);vD=gl_Position.w;}`;
const WXD_FS = `in vec2 vU;in vec3 vC;in float vA,vD;flat in float vSh,vHw;uniform sampler2D uD;uniform vec2 uRes,uNF;uniform float uK;out vec4 o;
void main(){float d=texture(uD,gl_FragCoord.xy/uRes).r,z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));
 vec2 q=vU;float g=1.;if(vSh<0.){float s=vU.x*2.+2.,k=floor(s),e=fract(sin(k*12.9898+vSh)*43758.5),f=fract(e*57.3);q=vec2((s-k-.3-.4*f)/vHw,(vU.y-e*.54)/.46);g=.45+1.6*f*f*f;if(abs(q.x)>1.||q.y<0.||q.y>1.)discard;}
 float x=1.-q.x*q.x,y=4.*q.y*(1.-q.y),a=g*vA*x*x*y*y*(3.-2.*y)*clamp((z-vD)*9.,0.,1.);
 if(vSh>.5){float s=vU.x*11.+vSh*3.7,k=floor(s),e=fract(sin(k*12.9898+vSh)*43758.5),g=fract(e*57.3);a*=(.2+1.4*e*e)*(1.-abs(fract(s)*2.-1.))*smoothstep(0.,.4,vU.y-g*.4)*smoothstep(1.,.6,vU.y+e*.3);}
 /* it dims what is behind it a touch and lays the light over that */o=vec4(vC*a*uK,a*.22);}`;
/* splashes: a crown of droplets and a spreading ring at each spot, over and over */
const WXS_VS = () => `layout(location=4)in vec4 iP;uniform mat4 uVP;uniform vec3 uRt;uniform float uTime,uK,uSt;out vec2 vU;out vec3 vC;flat out float vS,vR,vH;out float vD,vA;${wxGLSL()}${WXD_LIGHT}
void main(){int i=gl_InstanceID;float T=uTime*(1.5+fract(iP.w))+iP.w*37.,n=floor(T),u=(T-n)*2.6;int m=int(n);bool ring=gl_VertexID>5,on=iP.w>1.;int k=gl_VertexID%6;vec2 q=vec2(k==1||k==3||k==4,k==2||k==4||k==5);
 float d=distance(iP.xyz,uCam);if(u>1.){gl_Position=vec4(2.,2.,2.,1.);return;}/* more than half of them are between two drops */bool off=ring&&on||h1(i+m,9)>uK||iP.w<=0.||d>14.||(iP.y>uCam.y&&wxRoof(uCam,0.)>.5)/* on the roof over your head */;vU=ring?q*2.-1.:vec2(q.x*2.-1.,q.y);vS=u;vR=ring?1.:0.;vH=h1(i-m,10);
 vec3 P=iP.xyz+vec3(h1(i-m,6)-.5,0.,h1(i+m,7)-.5)*(on?.05:.22);float s=(.7+.7*h1(i+m,8))*(1.+.6*uSt)*(on?.55:1.);
 if(ring){float r=(.02+.10*u)*s;P+=vec3(vU.x*r,.012,vU.y*r);}else P+=uRt*vU.x*.062*s+vec3(0.,vU.y*.085*s+.004,0.);
 vA=smoothstep(14.,8.,d)*smoothstep(.3,.7,d);vC=off?vec3(0):airLight(P,.35,1.,1.1);vC/=1.+.8*max(vC.r,vC.b);gl_Position=off?vec4(2.,2.,2.,1.):uVP*vec4(P,1.);vD=gl_Position.w;}`;
const WXS_FS = `in vec2 vU;in vec3 vC;flat in float vS,vR,vH;in float vD,vA;uniform sampler2D uD;uniform vec2 uRes,uNF;out vec4 o;
void main(){float d=texture(uD,gl_FragCoord.xy/uRes).r,z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));if(vD>z+.02)discard;float a=0.;
 if(vR>.5){float r=length(vU);a=smoothstep(1.,.2,r)*(1.-vS)*(1.-vS)*.10;/* a dim flash of spray on the ground, no drawn ring: rings are for standing water */}
 else{/* a few droplets thrown up at random, no two splashes alike, over a short thin column */for(int j=0;j<6;j++){float f=float(j),h=fract(vH*(7.3+f*3.1)),g=fract(vH*(13.7+f*5.3));float x=(h-.5)*1.7*(.25+vS),y=(1.3+1.6*g)*vS*(1.-vS*(.8+.3*h));vec2 e=(vU-vec2(x,y))*vec2(1.5,1.);e.x-=e.y*(h-.5)*1.2;a+=smoothstep(.06+.09*g,.0,length(e))*(.35+.8*h);}a+=smoothstep(.2,.0,abs(vU.x))*smoothstep(.45,.0,vU.y)*(1.-vS)*(1.-vS)*.7;a*=(1.-vS*vS);}
 o=vec4(vC*a*vA*1.5,a*vA*.12);}`;
/* leaves torn loose by a strong wind: tumbling, lit like anything else in the air */
const WXL_VS = () => `uniform mat4 uVP;uniform vec4 uRv,uRo;uniform vec3 uBx;uniform float uTime,uK,uSt;out vec2 vU;out vec3 vC;out float vD;${wxGLSL()}${WXD_LIGHT}
void main(){int i=gl_InstanceID;vec2 q=vec2(gl_VertexID==1||gl_VertexID==3||gl_VertexID==4,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)*2.-1.;float h=h1(i,4),t=uTime*(1.6+2.*h)+h*40.;
 vec3 P=vec3(h1(i,1),h1(i,2),h1(i,3))*uBx+uRo.xyz*vec3(.75+.5*h,.12+.2*h,.75+.5*h);P+=vec3(sin(t*.9),sin(t*1.3)*.8,cos(t*.7))*.7;vec3 rel=mod(P-uCam+uBx*.5,uBx)-uBx*.5;P=uCam+rel;
 vec3 a=normalize(vec3(cos(t*2.1),sin(t*1.7)*.8,sin(t*2.1))),b=normalize(cross(a,vec3(sin(t),.6,cos(t*1.4))));float s=(.024+.03*h1(i,5))*(1.+.35*uSt)*(1.-smoothstep(.38,.5,max(max(abs(rel.x)/uBx.x,abs(rel.z)/uBx.z),abs(rel.y)/uBx.y)))*step(h1(i,8),uK)*step(wxRoof(P,.3),.5)*smoothstep(.5,1.2,length(rel));
 P+=a*q.x*s*.62+b*q.y*s;vec3 al=mix(vec3(.10,.075,.03),vec3(.05,.06,.02),h1(i,6));vC=al*airLight(P,.35,.6,1.1)*1.5;vU=q;gl_Position=s>.001?uVP*vec4(P,1.):vec4(2.,2.,2.,1.);vD=gl_Position.w;}`;
const WXL_FS = `in vec2 vU;in vec3 vC;in float vD;uniform sampler2D uD;uniform vec2 uRes,uNF;out vec4 o;
void main(){float d=texture(uD,gl_FragCoord.xy/uRes).r,z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));if(vD>z||abs(vU.x)>1.-vU.y*vU.y)discard;o=vec4(vC*(abs(vU.x)<.08?.6:1.),1.);}`;

/* a stroke of lightning that falls close by, seen in the sky past the trees: one jagged line from the clouds to the ground
   with a few forks, made from the stroke's own number (the same one on every page). Only drawn while it is lit */
const WXB_SEG = 40, WXB_FK = 4, WXB_FS_ = 11;
const WXB_VS = () => `uniform mat4 uVP;uniform vec3 uCam;uniform vec4 uBo/* towards it x, z; how high the clouds are at 600 m; which one */;uniform float uPx;out float vX,vK;
float bh(float k,float o){return fract(sin(k*127.1+o*311.7+uBo.w*913.3)*43758.5453);}
float bn(float x,float o){float i=floor(x),f=x-i;return mix(bh(i,o),bh(i+1.,o),f)-.5;}
/* how far aside it has wandered t of the way down */
float off(float t){return (bn(t*3.,1.)*.62+bn(t*9.,2.)*.24+bn(t*23.,3.)*.11)*(.35+.65*t);}
vec2 at(float t){return vec2(off(t),1.-t);}
vec2 pt(int n,int f){if(f<0)return at(float(n)/${WXB_SEG}.);float a=float(f),t0=.18+.62*bh(a,7.),l=(.12+.2*bh(a,8.))*(1.-t0*.5),u=float(n)/${WXB_FS_}.,sd=bh(a,9.)>.5?1.:-1.;return at(t0)+vec2(sd*u*l*.9+(bn(u*5.,20.+a)+.5-bh(0.,20.+a))*l*.5,-u*l);}
void main(){int s=gl_VertexID/6,k=gl_VertexID%6,f=-1,n=s;if(s>=${WXB_SEG}){s-=${WXB_SEG};f=s/${WXB_FS_};n=s%${WXB_FS_};}
 vec2 q=vec2(k==1||k==3||k==4,k==2||k==4||k==5),a=pt(n,f),b=pt(n+1,f);vec3 D=vec3(uBo.x,0.,uBo.y),R=vec3(-uBo.y,0.,uBo.x),A=uCam+D*600.+R*a.x*uBo.z+vec3(0.,a.y*uBo.z-25.,0.),C=uCam+D*600.+R*b.x*uBo.z+vec3(0.,b.y*uBo.z-25.,0.);
 float w=600.*uPx*(f<0?4.6-1.6*(float(n)+q.y)/${WXB_SEG}.:2.8);vec2 e=normalize(vec2((b.x-a.x),(b.y-a.y))+1e-6);vec3 N=R*-e.y+vec3(0.,e.x,0.);vX=q.x*2.-1.;vK=f<0?1.:.55*(1.-(float(n)+q.y)/${WXB_FS_}.);
 gl_Position=uVP*vec4(mix(A,C,q.y)+N*vX*w,1.);}`;
const WXB_FS = `in float vX,vK;uniform sampler2D uD;uniform vec2 uRes;uniform vec3 uCol;out vec4 o;
void main(){if(texture(uD,gl_FragCoord.xy/uRes).r<.99999)discard;float x=abs(vX);o=vec4(uCol*vK*(smoothstep(.32,.08,x)+.05*exp(-x*4.)*(1.-x)),0.);}`;

const WXD = {b: null, p: null, s: null, l: null, va: null, vb: null, S: null, n: 0, at: 0, o: [0, 0, 0], lo: [0, 0, 0], open: 1};
/* what each of the draws sets, filled in again every frame */
const WXD_U = {rain: {uRv: null, uRo: [0, 0, 0, 0], uBx: [8.5, 8.5, 8.5], uMd: 0, uK: 1, uSt: 0}, drip: {uRv: [0, -7, 0, .018], uRo: [0, 0, 0, 0], uBx: [13, 11, 13], uMd: 1, uK: 1, uSt: 0},
  bolt: {uBo: [1, 0, 400, 0], uCol: [0, 0, 0], uPx: 0},
  leaf: {uRv: null, uRo: [0, 0, 0, 0], uBx: [26, 12, 26], uK: 1, uSt: 0}, spl: {uRt: null, uK: 1, uSt: 0}};
const wxFill = (o, a, px) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; o[3] = px };
/* the lightning as the eye takes it: eyes used to the dark are not blinded by it */
const wxFl = () => wxAt().fl * min(1, 2.2 / (WX.adapt || 1));
/* once a frame (wxTick): the numbers the shaders read */
function wxDrawTick(cam, dt, on) {
  const W = wxAt(), k = on || WXN.force || !window.DAY && (G.phase == 'rise' || G.phase == 'res')/* the morning after a wet night (31b) */ ? 1 : 0, d = WX.wd;
  WXN.uW[0] = d[0]; WXN.uW[1] = d[1]; WXN.uW[2] = W.w * (1 + .3 * W.s)/* the trees thrash */; WXN.uW[3] = W.ph;
  WXN.uF[0] = W.wet * k; WXN.uF[1] = W.r * k; WXN.uF[2] = wxFl() * k; WXN.uF[3] = Q.ms ? 0 : 1;
  WXN.uL[0] = cos(W.fa || 0) * .97; WXN.uL[1] = .22; WXN.uL[2] = sin(W.fa || 0) * .97; WXN.uL[3] = WXN.uF[2];
  if (W.wet > .004 || W.r > .004 || W.w > .5 || SEA.n == WINTER) wxRoofs(cam);
  /* how far the drops and leaves have travelled: they lean with the gust where you are */
  const g = min(1.6, wxGust(cam[0], cam[2])); WXD.g = damp(WXD.g ?? g, g, .8, dt);
  const cr = wxCarry(), fa = wxFall(); WXD.v = WXD.v || [0, 0, 0, 0]; WXD.v[0] = d[0] * WXD.g * cr; WXD.v[1] = -fa; WXD.v[2] = d[1] * WXD.g * cr; WXD.v[3] = .015 - .001 * W.s;/* (a storm's drops go faster, so their streaks are longer as it is) */
  WXN.uR[0] = WXD.v[0] / fa; WXN.uR[2] = WXD.v[2] / fa; WXD.st = W.s;
  /* where the light of the lightning comes from (30-render): high enough to get in between the trees */
  if (WXN.uF[2] > .004) { WXN.fD[0] = cos(W.fa || 0) * .8; WXN.fD[1] = .6; WXN.fD[2] = sin(W.fa || 0) * .8 } WXN.fOn = WXN.uF[2] > .004;
  for (let i = 0; i < 3; i++) WXD.o[i] += WXD.v[i] * dt;
  WXN.uG[0] += d[0] * (.12 + W.w * .8) * dt; WXN.uG[1] += d[1] * (.12 + W.w * .8) * dt;   // the fog's banks drift
  WXD.lo[0] += d[0] * WXD.g * 6 * dt; WXD.lo[1] -= 1.2 * dt; WXD.lo[2] += d[1] * WXD.g * 6 * dt;
  if (WXD.oc == null || (WXD.ot = (WXD.ot || 0) + dt) > .3) { WXD.ot = 0; WXD.oc = canopyAt(cam[0], cam[2]) }
  WXD.open = damp(WXD.open, WXD.oc, .7, dt);
}
/* how open the sky is over each spot near you (canopyAt, for the shader): 32 x 32 spots, 2 m apart. Rain falls where it is open, and it
   drips from the leaves where it is not. Made again as you move on, and every two seconds (a tree may have come down) */
const WXC = {n: 32, w: 64, F: new Float32Array(1024), B: new Uint8Array(1024), x: 1e9, z: 0, t: 0, o: [0, 0, 1 / 64, 0], tex: null};
function wxCrowns(cam) {
  const C = WXC, n = C.n, st = C.w / n, F = C.F; if (C.tex && hypot(cam[0] - C.x, cam[2] - C.z) < 4 && abs(T0 - C.t) < 2) return;
  if (!C.tex) C.tex = tex2(n, n, gl.R8);
  const cx = round(cam[0] / st) * st, cz = round(cam[2] / st) * st, h = C.w / 2, x0 = cx - h + st / 2, z0 = cz - h + st / 2; C.x = cam[0]; C.z = cam[2]; C.t = T0; C.o[0] = cx; C.o[1] = cz; F.fill(0);
  for (let b = floor((cz - h - 6) / CH); b <= floor((cz + h + 6) / CH); b++) for (let a = floor((cx - h - 6) / CH); a <= floor((cx + h + 6) / CH); a++) for (const t of chunk(a, b).trees) {
    const k = TREES[t.sp] && TREES[t.sp].dead ? .12 : .5, i0 = max(0, ceil((t.x - 6 - x0) / st)), i1 = min(n - 1, floor((t.x + 6 - x0) / st)), j0 = max(0, ceil((t.z - 6 - z0) / st)), j1 = min(n - 1, floor((t.z + 6 - z0) / st));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = hypot(x0 + i * st - t.x, z0 + j * st - t.z); if (d < 6) F[j * n + i] += k * (1 - d / 6) }
  }
  for (let i = 0; i < n * n; i++) C.B[i] = 255 * clamp(1 - F[i], .22, 1);
  gl.activeTexture(gl.TEXTURE0 + 5); gl.bindTexture(gl.TEXTURE_2D, C.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RED, gl.UNSIGNED_BYTE, C.B); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
}
/* the people near you whom the rain hits: their heads for what drips off them, and spots on head and shoulders for splashes */
const WXP = {L: [], d: new Float32Array(12)};
function wxPeople(cam) {
  const L = WXP.L, D = WXP.d; L.length = 0; D.fill(0);
  for (const e of G.ents) { if (e === CAMV.hide || e.state == 'dead' || !e.rig || !e.rig.w || !e.rig.w.hea || dist(e.rig.w.hea, cam) > 13 || wxUnder(e.pos)) continue; L.push(e); if (L.length == 3) break }
  for (let i = 0; i < L.length; i++) { const p = L[i].rig.w.hea; D[i * 4] = p[0]; D[i * 4 + 1] = p[1] + .02; D[i * 4 + 2] = p[2]; D[i * 4 + 3] = L[i].wxw ?? WXN.uF[0] }
}
/* a few splash spots looked up again each frame: the oldest first, somewhere within 11 m of the camera, more of them near */
function wxSpots(cam, N, per) {
  if (!WXD.S || WXD.n != N) {
    WXD.S = new Float32Array(N * 4); WXD.n = N; WXD.at = 0;
    if (!WXD.va) { WXD.va = gl.createVertexArray(); WXD.vb = gl.createBuffer() }
    gl.bindVertexArray(WXD.va); gl.bindBuffer(gl.ARRAY_BUFFER, WXD.vb); gl.bufferData(gl.ARRAY_BUFFER, WXD.S.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(4, 1);
    per = window.__T ? N : 40;
  }
  const S = WXD.S;
  for (let k = 0; k < per; k++) {
    const i = WXD.at++ % (N - 24), a = random() * TAU, r = .6 + 10.4 * pow(random(), .8), x = cam[0] + cos(a) * r, z = cam[2] + sin(a) * r, s = structAt(x, z), in_ = s && wxGapsOf(s) && !wxUnder([x, s.h + .3, z], 0) && ((q = toLoc(s, x, z)) => abs(q[0]) < HOUSE[s.t].w && abs(q[1]) < HOUSE[s.t].l)(), y = surf(x, z, in_ ? s.h + .3 : 1e4);
    S[i * 4] = x; S[i * 4 + 1] = y; S[i * 4 + 2] = z; S[i * 4 + 3] = surf.kind == 'water' ? 0 : .05 + .9 * random();   // (water has rings of its own: 33-water)
  }
  /* the last 24 are on people: they go where the person goes, so these are set again every frame (4th number over 1: a small one, no ring) */
  for (let k = 0; k < 24; k++) {
    const i = (N - 24 + k) * 4, e = WXP.L[k % 3]; if (!e) { S[i + 3] = 0; continue }
    const W = e.rig.w, h = W.hea, c = W.che || h, a = (k * .618 % 1) * TAU, y = e.look ?? e.yaw ?? 0, up = clamp((h[1] - c[1]) * 3.4), g = e.mon && monShown(e) ? MK : 1, j = k / 3 | 0;
    if (j < 3) { S[i] = h[0] + cos(a) * .07 * g; S[i + 1] = h[1] + (.11 + .09 * up) * g; S[i + 2] = h[2] + sin(a) * .07 * g }
    else { const s = (j & 1 ? 1 : -1) * (.12 + .07 * (k * .37 % 1)) * g, f = lerp(.35, .62, up); S[i] = lerp(c[0], h[0], f) + cos(y) * s; S[i + 1] = lerp(c[1], h[1], f) + .03 * g; S[i + 2] = lerp(c[2], h[2], f) - sin(y) * s }
    S[i + 3] = 1.05 + .9 * (k * .618 % 1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, WXD.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S);
}
/* after the composite, before the bloom: into the lit scene, hidden by what is in front (the depth texture) */
function wxDraw(S, R, VP, LU) {
  const r = WXN.uF[1], wet = WXN.uF[0], wind = !SEA.n/* no leaves on the wind in winter */ && WXD.g > .5 ? smooth(.6, .95, WXN.uW[2]) : 0, low = Q === QUAL.low, hi = Q === QUAL.high;
  const st = WXD.st || 0, drip = wet > .2 ? wet * (r < .12 ? 1 : .8) * (1 - .5 * st) : 0/* off leaves, eaves and people, while it rains and for a while after; where, the shader knows */;
  if (st > .1 && !WXD.b) WXD.b = prog(WXB_VS(), WXB_FS);/* made as the storm comes up, not in the very frame of the first stroke */
  if (WXN.fOn && wxFlash.b) fenced('lightning', wxBoltDraw, wxFlash.b, S, R, VP);
  if (r < .015 && drip < .05 && wind < .02 || WCAM.under > 0) return;
  if (r >= .015 || drip >= .05) { wxCrowns(S.cam); wxPeople(S.cam) }
  /* how the camera moves (smoothed; a jump to somewhere else is not a move) */
  const cv = WXD.cv || (WXD.cv = [0, 0, 0]), lc = WXD.lc || (WXD.lc = [...S.cam]), cdt = clamp(T0 - (WXD.ct ?? T0), 0, .1); WXD.ct = T0;
  if (cdt > .004) for (let i = 0; i < 3; i++) { const q = (S.cam[i] - lc[i]) / cdt; cv[i] = damp(cv[i], abs(q) < 14 ? clamp(q, -7, 7) : 0, 9, cdt); lc[i] = S.cam[i] }
  const px = 2 * CAMV.hy / R.h, U = WXD.U || (WXD.U = {uVP: null, uD: T(null, 4), uRes: [0, 0], uNF: [CAMN, CAMF]});
  U.uVP = VP; U.uD.x = R.d; U.uRes[0] = R.w; U.uRes[1] = R.h;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  if (r >= .015 || drip >= .05) {
    const P = WXD.p || (WXD.p = prog(WXD_VS(), WXD_FS)); gl.useProgram(P.p); setU(P, LU); setU(P, U); const X = WXD.X || (WXD.X = {uCv: cv, uCo: WXC.o, uCn: T(WXC.tex, 5), uPd: WXP.d, uGr: 0}); X.uGr = S.post.nv ? 1 : 0; X.uDo = domeU(S.cam); setU(P, X); gl.bindVertexArray(emptyVAO);
    if (r >= .015) { const u = WXD_U.rain; u.uRv = WXD.v; u.uSt = st; u.uK = lerp(.82, .8, st) * (1 - .6 * (S.post.sense || 0)) * (S.post.nv ? .3 : 1)/* cold drops hardly show in the creature's red sight; in night vision they stay dim, long streaks: water, not snow */; wxFill(u.uRo, WXD.o, px); setU(P, u);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (low ? 2000 : hi ? 15000 : 9500)/* (three in four are out of the picture and cost next to nothing) */ * min(1, .12 + r) * lerp(.55, 1, WXD.open) | 0); ST.dc++ }
    if (drip >= .05) { const u = WXD_U.drip; u.uRo[1] = WXD.o[1] * .8; u.uRo[3] = px; u.uSt = drip; setU(P, u); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, low ? 96 : 480); ST.dc++ }
  }
  if (r >= .015) {
    wxSpots(S.cam, low ? 320 : hi ? 1500 : 1000, low ? 3 : 10);
    const P = WXD.s || (WXD.s = prog(WXS_VS(), WXS_FS)); gl.useProgram(P.p); setU(P, LU); setU(P, U); WXD_U.spl.uRt = S.right; WXD_U.spl.uK = min(1, .15 + r); WXD_U.spl.uSt = st; setU(P, WXD_U.spl);
    gl.bindVertexArray(WXD.va); gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, WXD.n); ST.dc++;
  }
  if (wind >= .02) {
    const P = WXD.l || (WXD.l = prog(WXL_VS(), WXL_FS)); gl.useProgram(P.p); setU(P, LU); setU(P, U); WXD_U.leaf.uRv = WXD.v; wxFill(WXD_U.leaf.uRo, WXD.lo, px); WXD_U.leaf.uK = wind; WXD_U.leaf.uSt = st; setU(P, WXD_U.leaf); gl.bindVertexArray(emptyVAO);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, (low ? 80 : 220) * (1 + 1.6 * st) | 0); ST.dc++;
  }
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
}

/* the stroke itself, when it is near and stands above the horizon */
function wxBoltDraw(b, S, R, VP) {
  if (!WXD.b || b.d > 2600 || wxSoft()/* only the glow */) return;
  const P = WXD.b, u = WXD_U.bolt, k = 5.5 * WXN.uF[2] * (1 - .6 * smooth(1300, 2600, b.d));
  u.uBo[0] = cos(b.a); u.uBo[1] = sin(b.a); u.uBo[2] = 25 + 600 * min(1.3, WX_H / b.d); u.uBo[3] = b.s; u.uCol[0] = .8 * k; u.uCol[1] = .88 * k; u.uCol[2] = 1.15 * k; u.uPx = 2 * CAMV.hy / R.h;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  gl.useProgram(P.p); setU(P, {uVP: VP, uCam: S.cam, uD: T(R.d, 4), uRes: [R.w, R.h]}); setU(P, u); gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 6 * (WXB_SEG + WXB_FK * WXB_FS_)); ST.dc++;
}

/* how wet someone is: soaked in half a minute of rain, dry again a couple of minutes after they get under a roof */
function wxBody(e) {
  const W = WXN.uF[0]; if (W < .004 && !e.wxw) return 0;
  const tg = wxUnder(e.pos) ? 0 : W, dt = e.wxt != null ? clamp(T0 - e.wxt, 0, .5) : 0; e.wxt = T0;
  e.wxw = e.wxw == null ? tg : tg > e.wxw ? min(tg, e.wxw + dt * .035) : max(tg, e.wxw - dt * .008);
  return e.wxw;
}
