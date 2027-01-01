/* ===== The sky below the end of the world =====
   Past the rim there is only darkness and mist, until you stand at the very edge: then the mist parts, and below the
   horizon lies another sky, with no bottom. (Owner message 129. A surprise: nothing else in the game speaks of it.)

   How it is made. Two passes, both skipped entirely while RSK.k (0..1, how much of it your eyes have taken in) is 0:
   1. the soft part at a half or a quarter of the size, into the first bloom buffer (which is not in use yet at that
      point of the frame): far clouds of colour, a galaxy that runs all the way round under the world, curtains of light
      standing in the deep at real distances (so they move against the rock when you walk), and what is left of the mist;
   2. over the finished scene, at full size: that, plus the stars and a falling star now and then. It goes where there is
      nothing (depth is far) below the horizon, and where the cliff falls away, so the rock itself is lost in it.
   What it looks like is drawn from the seed: another sky every night, the same one for everybody in that night. */

const RSK = { k: 0, q: 0, seen: 0, t: null, sd: null, U: null, au: null, force: 0 };

/* five colours and their places for each night: deep, two cool, one warm, one gold; [r,g,b] in the scene's own light */
const RSK_PAL = [
  [[.010, .020, .075], [.012, .105, .115], [.075, .030, .150], [.170, .040, .085], [.215, .110, .055]],
  [[.014, .014, .070], [.018, .070, .150], [.110, .028, .140], [.190, .055, .060], [.195, .118, .066]],
  [[.006, .026, .066], [.014, .120, .085], [.040, .046, .165], [.150, .034, .115], [.205, .098, .060]],
  [[.018, .012, .064], [.022, .088, .140], [.095, .026, .165], [.185, .035, .100], [.215, .118, .074]],
];

/* shared by both passes: the ray of this pixel, and where the galaxy's middle runs (it wanders a little up and down) */
const RSK_GL = `uniform mat4 uIV;uniform vec3 uCam;uniform float uT,uLip,uTurn;uniform sampler2D uNo;uniform vec4 uSd;
vec3 rayOf(vec2 p){vec4 a=uIV*vec4(p*2.-1.,1.,1.);return normalize(a.xyz/a.w-uCam);}
vec2 spin(vec2 p){float c=cos(uTurn),s=sin(uTurn);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
/* through the glass of the dome (21e) the same sky goes on overhead: how clear the glass is where this ray meets it. All of it close to you, nothing further along */
uniform vec4 uDo;uniform float uFgD;float seeW(vec3 d){if(uDo.w<=0.)return 0.;vec3 k=vec3(1./uDo.x,1./uDo.y,1./uDo.x),a=(uCam-vec3(0.,uDo.z,0.))*k,b=d*k;float A=dot(b,b),B=dot(a,b),C=min(dot(a,a)-1.,-1e-5),t=-C/max(B+sqrt(B*B-A*C),1e-6);/* it is always out there: the more air lies between, the less of it comes through (owner message 462) */float u=1.-clamp((t-${DOME.clr[1]}.)/${DOME.clr[0] - DOME.clr[1]}.,0.,1.);return u*u*u*exp(-max(t-${DOME.clr[1]}.,0.)*uFgD);}
/* each half of the sky laid flat: 0 straight down or up, 1 at the horizon; no seam anywhere */
vec2 flatD(vec3 d){return spin(d.xz)/(1.+abs(d.y))+vec2(.37,.61)*smoothstep(0.,.35,d.y);}
/* across the galaxy: 0 along its middle */
float across(vec3 d,vec2 q){vec2 h=normalize(spin(d.xz)+1e-5);float w=texture(uNo,q*.37+uSd.zw).r-.5;
 return ((d.y>0.?.60-d.y+.22*h.y:d.y+.43+.10*h.x)+.05*sin(h.y*2.+uSd.x*6.)+w*.34)/.15;}
`;
const RSK_SOFT = `in vec2 v;out vec4 o;uniform vec3 uPa[5];uniform float uN;uniform sampler2D uD;${RSK_GL}${RIM_LINE_GL}
void main(){vec3 d=rayOf(v);float w_=seeW(d);if(d.y>.12&&w_<=.002){o=vec4(0.,0.,0.,1.);return;}
 /* nothing to do where the land itself stands in front, and a little way round (RSK_OVER looks a few pixels about) */
 float dc=texture(uD,v).r;if(dc<1.){vec2 e=3./vec2(textureSize(uD,0))*2.;
  if(max(max(texture(uD,v+e).r,texture(uD,v-e).r),max(texture(uD,v+vec2(e.x,-e.y)).r,texture(uD,v+vec2(-e.x,e.y)).r))<1.){
   vec4 a=uIV*vec4(v*2.-1.,dc*2.-1.,1.);if(rimPast(a.xz/a.w)<-1.){o=vec4(0.,0.,0.,1.);return;}}}
 vec2 q=flatD(d);float dn=d.y>0.?d.y*w_:-d.y;
 float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 /* --- the far clouds of colour: noise folded through itself, so they billow and trail --- */
 vec2 dr=vec2(uT*.00035,-uT*.00022);
 vec2 w=vec2(texture(uNo,q*.21+uSd.xy+dr).r,texture(uNo,q*.21+uSd.zw-dr).r)-.5;
 float a=texture(uNo,q*.34+w*.55+uSd.yx).r,b=texture(uNo,q*.27-w*.6+uSd.wz).r;
 float n1=texture(uNo,q*.62+w*.95+dr+uSd.xz).r,n2=texture(uNo,q*1.55+w*1.7+uSd.yw).r,n3=texture(uNo,q*4.1+w*2.4).g;
 float cl=n1*.58+n2*.28+n3*.14;
 float dens=smoothstep(.43,.70,cl);dens*=.55+.75*smoothstep(.36,.62,texture(uNo,q*2.7-w*3.1+uSd.xw).r);
 float fil=pow(1.-min(abs(n2+n3*.35-.68)*4.2,1.),3.);
 vec3 cool=mix(uPa[1],uPa[2],smoothstep(.42,.60,a)),warm=mix(uPa[3],uPa[4],smoothstep(.50,.64,n2)*.8);
 float hot=smoothstep(.50,.66,b);
 vec3 c=uPa[0]*(.10+.30*smoothstep(.36,.66,a));
 c+=mix(cool,warm,hot)*dens*(.12+.46*dens);
 c+=mix(cool,warm,smoothstep(.40,.56,b))*fil*dens*.42;
 /* --- the galaxy --- */
 float g=across(d,q),bd=exp(-g*g*.9),co=exp(-g*g*5.);
 vec2 h=normalize(spin(d.xz)+1e-5);float bul=pow(max(dot(h,vec2(.8,.6)),0.),10.)+.7*pow(max(dot(h,vec2(-.96,.28)),0.),14.)+.55*pow(max(dot(h,vec2(.1,-.99)),0.),9.);
 float kn=texture(uNo,q*2.3+w).r*.6+n3*.4;
 float lane=smoothstep(.47,.62,texture(uNo,q*1.25+w*.8+.3).b*.55+n2*.3+n3*.15)*exp(-g*g*2.6);
 kn=smoothstep(.30,.72,kn);vec3 mw=mix(uPa[2],vec3(.045,.06,.115),.6)*bd*(.08+.28*kn)+mix(vec3(.105,.078,.066),uPa[3]*.6,.22)*co*(.08+.62*kn*kn)*(.42+1.15*bul)+mix(uPa[4],uPa[3],.3)*bul*exp(-g*g*2.2)*.30;
 c=c*(1.-.45*bd)+mw*(1.-.9*lane);c*=1.-.6*lane;
 /* --- curtains of light, standing in the deep --- */
 vec3 cu=vec3(0);float den=0.;
 if(d.y<-.012){float L=120.,H=1700.,lr=log(H/L);
  for(float i=0.;i<uN;i++){float t=L*exp(lr*(i+j)/uN);vec3 P=uCam+d*t;float dp=uLip-P.y,rr=length(P.xz)-1150.;
   float pr=smoothstep(50.,130.,dp)*smoothstep(430.,150.,dp)*smoothstep(25.,120.,rr)*smoothstep(120.,420.,t);if(pr<.004)continue;
   vec2 x=spin(P.xz)*.00072;float lod=max(log2(t*.0011),0.);
   vec2 e=textureLod(uNo,x*.55+uSd.xy+vec2(uT*.0009,0.),lod).rg-.5;
   float f=textureLod(uNo,x+e*.62+uSd.zw+vec2(0.,uT*.0012),lod).r-.5;
   float wide=(.010+t*.000035)*(.4+13./uN);float ln=exp(-f*f/(wide*wide))*smoothstep(.44,.60,textureLod(uNo,x*.31-uSd.xw,lod).g);
   if(ln<.01)continue;
   /* the long rays inside a curtain: the same all the way down, flickering slowly along it */
   float ry=textureLod(uNo,x*9.+vec2(uT*.004,-uT*.0025),max(log2(t*.004),0.)).r;ry=.35+1.5*smoothstep(.36,.68,ry);
   float u=clamp((dp-50.)/360.,0.,1.);
   t=max(t,1.);vec3 k=mix(uPa[2]*1.5+uPa[3]*.35,uPa[1]*1.75,smoothstep(.06,.34,u));k=mix(k,uPa[0]*1.6+uPa[1]*.5,smoothstep(.45,1.,u));
   cu+=k*ln*ry*pr*exp(-t*.00042);}
  cu*=16./uN*.7;}
 c+=cu*.34;
 /* --- what is left of the mist: torn banks far down, lit from beneath by all this; thick against the foot of the rock --- */
 float tr=1.;
 for(int i=1;i>=0;i--){float y=uLip-(i==0?88.:210.),t=(y-uCam.y)/min(d.y,-1e-3);if(d.y>-.004||t<0.)continue;vec3 P=uCam+d*t;float rr=length(P.xz)-1150.;if(rr<-6.)continue;
  vec2 x=P.xz*(i==0?.0024:.0013);float m=textureLod(uNo,x+vec2(uT*.0011,uT*.0006)+float(i)*.37,max(log2(t*.0016),0.)).r*.62+textureLod(uNo,x*3.3-uT*.0014,max(log2(t*.005),0.)).g*.38;
  float al=smoothstep(.50,.70,m+.20*exp(-max(rr,0.)/55.))*smoothstep(-6.,30.,rr)*smoothstep(3600.,500.,t)*(i==0?.62:.7)*smoothstep(.015,.10,dn);
  vec3 mc=c*.40+uPa[0]*.10+vec3(.0025,.0038,.0065)+(uPa[1]+uPa[2])*.045*smoothstep(.72,.52,m);
  c=mix(c,mc,al);tr*=1.-al*.85;}
 /* towards the horizon it sinks into the same night as the one above, with a thin line of far light along it */
 vec3 hz=mix(uPa[1],uPa[2],smoothstep(.40,.60,a))*.06+vec3(.0034,.0052,.0088);
 float hk=exp(-dn*dn*90.-dn*3.5);c=mix(c,hz,hk*.6);tr*=1.-hk*.55;
 c+=(uPa[1]*.035+uPa[4]*.022)*exp(-abs(d.y)*34.);
 /* deeper darks, richer lights */
 c*=mix(.95,1.75,smoothstep(.008,.085,dot(c,vec3(.33,.45,.22))));
 o=vec4(c,tr);}`;
const RSK_OVER = `in vec2 v;out vec4 o;uniform sampler2D uS,uD;uniform float uK,uHi,uGn,uLow;uniform vec3 uMD;uniform vec2 uPx;uniform vec3 uShA,uShB;uniform float uShP,uLp;uniform vec3 uPa[5];${RSK_GL}${RIM_LINE_GL}
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 tint(float t){return t<.22?vec3(1.,.66,.46):t<.45?vec3(1.,.88,.72):t<.78?vec3(.80,.89,1.):vec3(.60,.72,1.);}
/* stars at no distance: one to a cell of a grid round your eyes */
vec3 far(vec3 d,float sc,float dn,float px){vec3 q=d*sc,c=floor(q);float h=hs(c);if(h>dn)return vec3(0);
 vec3 j=vec3(hs(c+7.1),hs(c+3.3),hs(c+9.7))*.7+.15;float r=length(fract(q)-j),s=max(px*sc,.03),b=pow(hs(c+1.9),6.)*8.+.22;
 b*=.8+.2*sin(uT*(.7+2.*hs(c+4.4))+h*80.);return tint(hs(c+5.5))*b*exp(-r*r/(s*s))*(.03*.03)/(s*s);}
/* stars that hang at a depth of their own, below: they slide past each other and past the rock as you move */
vec3 hung(vec3 d,float dp,float cell,float dn){if(d.y>-.05)return vec3(0);float t=(uLip-dp-uCam.y)/d.y;if(t<0.)return vec3(0);vec3 P=uCam+d*t;if(length(P.xz)<1172.)return vec3(0);
 vec2 q=(P.xz+vec2(uT*.35,-uT*.2))/cell,c=floor(q);float h=hs(vec3(c,dp));if(h>dn)return vec3(0);vec2 j=vec2(hs(vec3(c,3.3)),hs(vec3(c,8.1)))*.6+.2;
 vec2 e=(fract(q)-j)*cell;/* measured across the line of sight, so they stay round */vec2 l=normalize(d.xz);float al=dot(e,l)*-d.y,ac=dot(e,vec2(-l.y,l.x));float r=length(vec2(al,ac))/t,s=uPx.y*1.15;
 float b=pow(hs(vec3(c,5.7)),4.)*2.6+.25;b*=.65+.35*sin(uT*(.5+1.5*h/dn)+h*90.);
 return tint(hs(vec3(c,1.3)))*b*(exp(-r*r/(s*s))+.035*exp(-r/(s*3.2)))*smoothstep(.05,.2,-d.y)*smoothstep(1500.,300.,t);}
void main(){vec3 d=rayOf(v);float w=seeW(d);if(d.y>.12&&w<=.003)discard;
 /* how much of this pixel is empty: from the depth, softened over the edge of the rock */
 float dc=texture(uD,v).r,em=0.;
 em=(step(1.,texture(uD,v+vec2(uPx.x,0.)*.75).r)+step(1.,texture(uD,v-vec2(uPx.x,0.)*.75).r)+step(1.,texture(uD,v+vec2(0.,uPx.y)*.75).r)+step(1.,texture(uD,v-vec2(0.,uPx.y)*.75).r))*.125+step(1.,dc)*.5;
 if(dc<1.){vec4 a=uIV*vec4(v*2.-1.,dc*2.-1.,1.);vec3 P=a.xyz/a.w;float dp=uLp-P.y,rr=rimPast(P.xz);
  /* the face of the cliff, going down into it; and far along the rim, into the haze */
  if(rr>-.1){float L=distance(P,uCam);float f=max(smoothstep(14.,120.,dp),smoothstep(110.,330.,L)*smoothstep(3.,26.,dp));em=max(em,f*smoothstep(-.1,1.,rr));}}
 if(em<=.003)discard;
 /* a small blur: the half-size picture is dithered */vec2 so=.8/vec2(textureSize(uS,0));vec4 s=(texture(uS,v+so)+texture(uS,v-so)+texture(uS,v+vec2(so.x,-so.y))+texture(uS,v+vec2(-so.x,so.y)))*.18+(texture(uS,v+vec2(so.x*2.2,0.))+texture(uS,v-vec2(so.x*2.2,0.))+texture(uS,v+vec2(0.,so.y*2.2))+texture(uS,v-vec2(0.,so.y*2.2)))*.07;vec2 q=flatD(d);
 /* the fine grain of the clouds, too small for the half-size picture */vec2 qw=q+(texture(uNo,q*1.3+uSd.zw).rg-.5)*.22;float n1=texture(uNo,qw*2.6+uSd.xy).g,n2=texture(uNo,qw*6.7+uSd.yz).r,n3=texture(uNo,qw*17.+uSd.zw).g;
 float fi=n1*.5+n2*.32+n3*.18,ri=1.-abs(fi-.5)*7.;vec3 c=s.rgb*(1.+(smoothstep(.36,.64,fi)-.5)*.75+max(ri,0.)*.16);float g=across(d,q),bd=exp(-g*g*.8);
 float px=length(fwidth(d));vec3 st=vec3(0);if(d.y<0.||w>0.){st=far(d,60.,.04,px*1.3)*4.+far(d.zxy,170.,.10+.28*bd,px)*1.7+far(d.yzx,340.,(.14+.60*bd)*uHi,px)*1.5;
 st+=hung(d,70.,26.,.22)*.10+hung(d,170.,30.,.30)*.09;if(uHi>.5)st+=hung(d,360.,38.,.4)*.08;}
 c+=st*s.a*max(smoothstep(.0,.11,-d.y),w*smoothstep(.0,.11,d.y));
 /* a falling star: a bright head and the line it leaves, going down and away */
 if(uShP>0.){vec3 N=normalize(cross(uShA,uShB)),M=cross(N,uShA);float L=acos(dot(uShA,uShB)),hd=smoothstep(0.,.7,uShP)*L,x=atan(dot(d,M),dot(d,uShA)),y=dot(d,N),wd=px*(.8+.5*smoothstep(hd-.05,hd,x));
  float tl=smoothstep(hd-.34,hd,x)*step(x,hd)+exp(-P2((x-hd)/(px*2.)));c+=vec3(.75,.88,1.)*tl*tl*exp(-y*y/(wd*wd))*.6*smoothstep(1.,.62,uShP)*smoothstep(0.,.06,uShP)*s.a;}
 /* there is no line where this sky meets the one above: it thins out upward, higher here and lower there, in wisps, with
    its brightest stars still showing through */
 float ab=0.;vec3 hz=vec3(0),hs_=vec3(0);
 if(d.y>-.13){vec2 hq=normalize(d.xz);float hw=texture(uNo,hq*.9+uSd.xy+uT*.0004).r*.62+texture(uNo,hq*3.7+uSd.zw+vec2(0.,d.y*1.6)).g*.38-.5;
 float up=d.y-hw*.17;ab=smoothstep(-.035,.045,up);vec3 gl=(uPa[1]*.8+uPa[2]*.45+uPa[4]*.18)*.085*exp(-max(up+.02,0.)*30.)*(1.+hw*3.);
 float wi=smoothstep(.50,.72,texture(uNo,vec2(dot(hq,vec2(.7,.7)),d.y*2.6)*2.1+uSd.wx).r)*exp(-P2((up-.02)*22.));
 hz=gl+uPa[2]*wi*.10;hs_=(far(d,60.,.04,px*1.3)*2.2+far(d.zxy,170.,.08,px)*.8)*smoothstep(.085,.0,up)*smoothstep(-.03,.03,up);}
 ab*=1.-w;hs_*=1.-w;
 /* the moon is out there, far behind the glass */if(w>0.&&uMD.y>-.05){float md=acos(min(dot(d,uMD),1.));if(md<.4){vec3 X=normalize(cross(uMD,vec3(0.,1.,0.))),Y=cross(X,uMD);vec2 mq=vec2(dot(d,X),dot(d,Y))/.0225;float mr=length(mq);
  c+=vec3(.05,.058,.07)*exp(-md*20.)+vec3(.009,.011,.015)*exp(-md*4.5);c=mix(c,vec3(.62,.61,.58)*(.86-.36*smoothstep(.45,.62,texture(uNo,mq*.27+vec2(.81,.67)).r))*sqrt(max(.15,1.-mr*mr*.6)),smoothstep(1.,.985,mr));}}
 float al=em*uK*max(uLow*smoothstep(.12,.085,d.y),w);
 o=vec4((mix(c,hz,ab)+hs_)*al*uGn,al*(1.-ab));}`;


/* ---- per frame ---- */
/* how much of it your eyes have taken in. It needs YOUR view at the very edge (or that of whoever you are watching):
   it grows over some two hundred metres, by where you are and nothing else (owner message 462) */
/* how much a foggy or a rainy night holds back of it, a metre */
const rimThick = () => { const W = wxAt(); return .035 * smooth(.3, 1, W.f) + .004 * W.r + .012 * (W.sn || 0) };
function rimSkySee(S, cam) {
  const dt = RSK.t == null ? 0 : clamp(S.time - RSK.t, 0, .1); RSK.t = S.time;
  let g = 0, up = 0, lo = 0;
  if (G.phase == 'play' && S.me && S.me.pos) {
    const ec = rimDist(cam[0], cam[2]);
    /* a camera over the shoulder stands a few metres behind (the creature's further): then it is where they stand that counts */
    if (ec > -50 && cam[1] - rimH(cam[0], cam[2]) < 40) lo = smooth(-44, -9, max(ec, min(rimDist(S.me.pos[0], S.me.pos[2]), ec + 7)));
    /* and wherever the glass of the dome is near, at any height, you see through it (owner messages 452, 453) */
    const gap = domeGap(cam); RSK.gap = gap; if (gap < DOME.clr[0]) { g = 1; up = smooth(30, 12, gap) }
    g *= smooth(.45, .9, env.dk);                        /* it goes out with the dawn */
    g *= 1 - clamp(max(S.post.sense || 0, S.post.echo || 0)); /* heat and sound sight see what they always saw */
    if (S.post.th) g *= 1 - S.post.th;
    if (S.post.nv) g *= .35;                             /* night glasses would only glare */
  }
  RSK.k = g; RSK.low = lo; RSK.kl = g * lo;   // (what you see of it depends on where you are and on nothing else: no delay, no line you cross. kl: its light on the rock and the people at the edge)
  const nr = g * max(lo * lo, up); RSK.q = clamp(RSK.q + clamp(nr - RSK.q, -dt / .8, dt / 1.6)); if (RSK.force) RSK.q = nr;   // (its sound)
  RSK.seen = nr > .6 ? RSK.seen + dt : nr > 0 ? RSK.seen : 0;
  return RSK.k;
}
/* tonight's: drawn from the seed */
function rimSkyNight() {
  if (RSK.sd === SEED && RSK.U) return RSK.U;
  const r = rng((SEED ^ 0x51d3b) >>> 0), P = RSK_PAL[floor(r() * RSK_PAL.length)], Pb = RSK_PAL[floor(r() * RSK_PAL.length)], m = r() * .5;
  RSK.sd = SEED; RSK.pal = P.map((c, i) => c.map((v, j) => lerp(v, Pb[i][j], m)));
  return RSK.U = { uSd: [r(), r(), r(), r()], uTurn: r() * TAU, uPa: new Float32Array(RSK.pal.flat()) };
}
/* its colours are set for ordinary night eyes: eyes open wide for a dark, clouded or stormy night (31-weather) would
   burn it out into neon, so it gives back what they add */
const rimGain = () => 1.15 / max(1.15, WX.adapt || 1);
/* both programs are made at the start of a night, behind the loading, never as you walk up to the edge */
function rimSkyWarm() {
  if (!RSK.p1) { RSK.p1 = prog(FSV, RSK_SOFT); RSK.p2 = prog(FSV, RSK_OVER) }
}
/* its light on the people and the rock at the edge (LIT, 30-render: edgeLit): two of the night's colours, breathing slowly.
   Off (0) everywhere else, so nothing gives the edge away from the woods */
function rimSkyLight(LU, S) {
  const cam = LU.uCam; rimSkySee(S, cam); const k = RSK.kl; rimUniforms(LU, cam); RSK.LU = LU; LU.uEdg = [0, 0];
  if (S.warm) rimSkyWarm();
  if (k <= 0) return;
  rimSkyNight();
  const P = RSK.pal, t = S.time, f = S.me.pos;
  /* each colour brought to the same strength: some nights are of darker colours than others */
  const C = (a, b, q) => { const c = a.map((v, i) => v + b[i] * .6), m = max(...c, 1e-3); return c.map(v => (.12 + .88 * v / m) * .62 * q * rimGain()) };
  LU.uEdg = [rimR(f[0], f[2]), k]; LU.uEdA = C(P[1], P[2], .84 + .16 * sin(t * .31)); LU.uEdB = C(P[3], P[4], .84 + .16 * sin(t * .42 + 2));
}
/* a falling star every ten to twenty seconds of the night, away below you: the same one for everybody on that side */
function rimSkyStar(cam) {
  const P = 13, n = floor(G.t / P), h = q => hsh(n, 77, q), u = (G.t - n * P - h(1) * (P - 1.6)) / 1.5;
  if (u <= 0 || u >= 1 || h(2) < .2) return { uShP: 0 };
  const a = round(atan2(cam[2], cam[0]) * 6 / PI) * PI / 6 + (h(3) - .5) * 1.1, e = -.16 - .22 * h(4), s = h(5) < .5 ? 1 : -1;
  const at = (a, e) => [cos(a) * cos(e), sin(e), sin(a) * cos(e)];
  return { uShP: u, uShA: at(a, e), uShB: at(a + s * (.16 + .3 * h(6)), e - .22 - .2 * h(7)) };
}
/* the passes: after the scene is put together (30-render), into its picture R.f2. Skipped entirely at 0 */
function rimSkyPass(S, R, SU, cam) {
  const k = RSK.k * (1 - FLND.k)/* from high up it goes with everything below (34f) */; rimSkySound(RSK.q, S.time);
  if (k <= .001) return;
  rimSkyWarm();
  const low = Q === QUAL.low, b = R.bl[low ? 1 : 0];
  const U = { ...rimSkyNight(), uIV: SU.uIV, uCam: cam, uT: G.t, uLip: rimH(cam[0], cam[2]), uNo: SU.uNo, uN: (n => RSK.gap > 70 ? ceil(n * .55) : n)(low ? 13 : Q === QUAL.med ? 17 : 26)/* faint from afar: fewer looks */, uFgD: rimThick(), uK: k, uHi: low ? 0 : 1, uGn: rimGain(), uPx: [1 / R.w, 1 / R.h], uDo: domeU(cam, DOME.clr[0], 1), uLow: RSK.low, uMD: SU.uMD };
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); fsq(RSK.p1, { ...U, uD: T(R.d, 4), uRimL: T(rimLineTex(), 15) });
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.f2); gl.viewport(0, 0, R.w, R.h);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  fsq(RSK.p2, { ...U, uLp: rimBy(cam[0], cam[2]).y, uRimL: T(rimLineTex(), 15), uS: T(b.x, 5), uD: T(R.d, 4), ...rimSkyStar(cam) });
  gl.disable(gl.BLEND);
  /* water pouring over the rim leaves no depth, so the sky has just covered it: it is drawn once more, in front */
  if (FALLS && FALLS.parts.some(p => hypot(p.lip[0] - cam[0], p.lip[2] - cam[2]) < 200)) {
    if (RSK.fc != R.c2) { if (RSK.fb) gl.deleteFramebuffer(RSK.fb); RSK.fb = fbo([R.c2], R.d); RSK.fc = R.c2 }
    gl.bindFramebuffer(gl.FRAMEBUFFER, RSK.fb); gl.viewport(0, 0, R.w, R.h);
    const VP = M4.mul(S.proj, S.view); fallsPass(VP, RSK.LU, cam, M4.planes(VP));
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
  }
}
/* Its sound: the forest falls away, a soft wind comes up from below, and one low, warm, airy chord swells once and sinks
   to almost nothing. Made when it is first needed and let go again when you have left */
function rimSkySound(k, time) {
  const c = AU.ctx, dt = clamp(time - (RSK.at ?? time), 0, .1); RSK.at = time;
  AUA.rimK = max(0, k);                                // leaves and the wind in the trees draw back (66-audio-amb)
  if (k <= 0 && !RSK.au || !c || c.state != 'running') return;
  let A = RSK.au;
  if (!A && k > .05) {
    A = RSK.au = { t: 0, e: 0, n: [] };
    A.g = c.createGain(); A.g.gain.value = 0; const lp = A.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = .3;
    lp.connect(A.g); A.g.connect(AU.x.mus); if (AU.rv) A.g.connect(AU.w.mus);
    /* D, A, D, E, A, C sharp, F sharp: open and warm; every note a pair a hair apart, one to each side */
    for (const [f, v] of [[73.42, 1], [110, .7], [146.83, .6], [164.81, .34], [220, .34], [277.18, .2], [369.99, .15]]) for (const s of [-1, 1]) {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = s * (3 + random() * 3); g.gain.value = v * .5; o.connect(g);
      if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = s * .55; g.connect(p); p.connect(lp) } else g.connect(lp);
      o.start(); A.n.push(o);
    }
    const w = auPick('L_wind');
    if (w) { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = w.b || w; s.loop = true; if (w.dur) { s.loopStart = w.off; s.loopEnd = w.off + w.dur } s.playbackRate.value = .62; f.type = 'lowpass'; f.frequency.value = 520; A.w = c.createGain(); A.w.gain.value = 0; s.connect(f); f.connect(A.w); A.w.connect(AU.x.bed); s.start(0, (w.off || 0) + random() * 8); A.n.push(s) }
  }
  if (!A) return;
  A.t += dt; A.e = damp(A.e, k, k > A.e ? 1.2 : 1.6, dt);
  /* one swell: up over six seconds, held for a breath, then down to a trace of itself */
  const sw = smooth(0, 6, A.t) * lerp(1, .16, smooth(9, 24, A.t)), br = .85 + .15 * sin(time * .37);
  A.g.gain.value = A.e * sw * br * .085; A.lp.frequency.value = 220 + 900 * sw * A.e;
  if (A.w) A.w.gain.value = A.e * (.20 + .08 * sin(time * .23) * sin(time * .11 + 1));
  if (k <= 0 && A.e < .004) { for (const n of A.n) try { n.stop(); n.disconnect() } catch (e) {} try { A.g.disconnect(); A.w && A.w.disconnect() } catch (e) {} RSK.au = null }
}
