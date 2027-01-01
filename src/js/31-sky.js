/* ===== The night sky =====
   Stars that twinkle (more near the horizon), the band of the galaxy with dark dust lanes, thin clouds
   that the moon silvers, a faint glow along the horizon, and a detailed moon (maria, craters, a slight
   gibbous phase) inside a soft halo and a faint 22-degree ring. The dusk sky of the opening is kept. */
const SKF2 = `in vec2 v;out vec4 o;uniform vec4 uWl;/* lightning behind the deck: where, how bright (31b) */uniform mat4 uIV;uniform float uTime,uSunR;uniform sampler2D uNo;uniform vec3 uCam;${GLN}${SKY}${wxGLSL()}
float hs3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
/* one layer of stars: a jittered point per cell of a cube grid around the viewer */
vec3 stars(vec3 d,float sc,float dens,float px){vec3 q=d*sc,c=floor(q);float h=hs3(c);if(h>dens)return vec3(0);
 vec3 j=vec3(hs3(c+7.1),hs3(c+3.3),hs3(c+9.7))*.7+.15;float r=length(fract(q)-j);float s=max(px*sc,.035);
 float b=pow(hs3(c+1.9),7.)*5.+.12;float tw=.65+.35*sin(uTime*(2.3+6.*hs3(c+4.4))+h*80.)*sin(uTime*(1.1+3.*h)+h*30.);
 b*=mix(1.,tw,smoothstep(.55,.05,d.y)*.9+.15);float t=hs3(c+5.5);vec3 col=t<.25?vec3(1.,.72,.5):t<.55?vec3(1.,.9,.78):t<.85?vec3(.85,.9,1.):vec3(.65,.78,1.);
 return col*b*exp(-r*r/(s*s))*(.035*.035)/(s*s);}
/* (how high up you are, the sky turns into what it is: the stars and the clouds are on the dome, and you come nearer to them; the moon is far outside. uDm: how much of that, the dome's radius and top; 21e) */
uniform vec4 uDm;float gDt;vec3 dmap(vec3 d){if(uDm.x<=0.)return d;vec3 S=vec3(1./uDm.y,1./uDm.z,1./uDm.y),a=uCam*S,b=d*S;float A=dot(b,b),B=dot(a,b),C=dot(a,a)-1.;float t=(-B+sqrt(max(B*B-A*C,0.)))/A;gDt=t;return normalize(uCam+d*t-uCam*(1.-uDm.x));}
void main(){vec4 a=uIV*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);vec3 c=skyG(d),e=dmap(d);float px=length(fwidth(e));
 float hz=smoothstep(-.02,.22,d.y);
 /* --- night --- */
 vec3 n=vec3(0);
 if(d.y>-.05){
  /* the galaxy: a tilted band with a brighter core and dark rifts */
  vec3 G=normalize(vec3(.32,.5,-.8)),X=normalize(cross(G,vec3(0,1,0))),Y=cross(G,X);float gb=dot(e,G);vec2 gp=vec2(atan(dot(e,Y),dot(e,X))*1.6,gb*3.);
  float core=exp(-gb*gb/.018),wide=exp(-gb*gb/.07);float cl=texture(uNo,gp*.5+.1).r*.6+texture(uNo,gp*1.7).g*.4;
  float rift=smoothstep(.5,.72,texture(uNo,gp*vec2(.9,2.2)+.4).b*.7+cl*.4)*exp(-gb*gb/.008);
  float bulge=exp(-pow(length(vec2(gp.x-1.1,gb*4.)),2.)*.8);
  vec3 mw=(vec3(.55,.6,.75)*wide*.5+vec3(.9,.82,.7)*core*(.6+.9*cl)+vec3(1.,.85,.65)*bulge*.5)*(1.-.85*rift);
  n+=mw*.0065*smoothstep(.0,.3,d.y);
  /* stars: three sizes, many more inside the band */
  n+=stars(e,95.,.04,px)*1.6+stars(e.zxy,210.,.06+.14*wide,px)*.95+stars(e.yzx,420.,.1+.3*core,px)*.55;
  n*=hz;
  /* thin clouds drifting, lit from the moon's side */
  vec2 p=e.xz/(max(e.y,0.)+.09);float f=texture(uNo,p*.022+uTime*vec2(.0005,.0002)).r*.6+texture(uNo,p*.07-uTime*.0006).g*.28+texture(uNo,p*.25+uTime*.0011).b*.14;
  float k=smoothstep(.5,.74,f)*smoothstep(.0,.18,d.y)*.9;float mm=max(dot(d,uMD),0.);
  vec3 cn=vec3(.007,.0095,.014)*(.7+.6*f)+vec3(.09,.1,.12)*pow(mm,24.)*(1.25-f)+vec3(.02,.024,.032)*pow(mm,3.)*(1.1-f*.6);
  /* the moon */
  vec3 MX=normalize(cross(uMD,vec3(0,1,0))),MY=cross(MX,uMD);vec2 mq=vec2(dot(d,MX),dot(d,MY))/.0225;float mr=length(mq);
  float md=acos(min(dot(d,uMD),1.));
  if(mr<1.08){vec3 sn=vec3(mq,sqrt(max(0.,1.-mr*mr)));vec2 su=mq*.5+.5;
   float mar=smoothstep(.45,.62,texture(uNo,su*.55+vec2(.31,.17)).r*.7+texture(uNo,su*1.3+.5).g*.35);
   vec3 cr=vor(su*7.+1.3,vec2(97.)),cr2=vor(su*19.+4.,vec2(97.));float rim=smoothstep(.07,.0,abs(cr.x-.28))*step(.8,cr.z)+smoothstep(.06,.0,abs(cr2.x-.22))*step(.75,cr2.z)*.6;float pit=smoothstep(.28,.1,cr.x)*step(.8,cr.z);
   float alb=.78-.36*mar+.25*rim-.12*pit+.08*(texture(uNo,su*4.).r-.5);float ray=smoothstep(.75,1.,texture(uNo,su*.8+.9).b)*.15;
   float lam=max(0.,dot(sn,normalize(vec3(-.42,.12,.9))));float lit_=pow(lam,.6)*mix(.82,1.,sn.z);
   vec3 mc=vec3(.66,.65,.62)*(alb+ray)*lit_+vec3(.004,.005,.007);
   n=mix(n,mc,smoothstep(1.,.985,mr));k*=smoothstep(.9,1.2,mr)*.6+.4;}
  n+=vec3(.05,.058,.07)*exp(-md*20.)+vec3(.009,.011,.015)*exp(-md*4.5)+vec3(.0016,.0018,.0022)*smoothstep(.03,.0,abs(md-.384));
  /* the night's weather (31-weather): the same cloud field that shades the land. Overcast is a thick, mottled
     deck with the moon a faint smudge behind it; in a break the moon and stars show through a hole whose edges
     the moon silvers. Near the horizon the deck flattens into an even haze. */
  if(uWc.w>.5){float dy=max(d.y,.035);vec2 X=uCam.xz+d.xz*max(uWm.z-uCam.y,1.)/dy;if(uDm.x>0.&&d.y>-.1)X=mix(X,uCam.xz+d.xz*gDt,uDm.x);vec2 o=X-uWo.xy;
   /* billows drifting with the wind; they also break the edge of the deck up into ragged pieces */
   float f=texture(uNo,o*.00085+vec2(.13,.71)).r*.55+texture(uNo,o*.0021+vec2(.4,.2)+uTime*.00025).g*.3+texture(uNo,o*.0062-uTime*.0006).b*.15;f=mix(.5,f,smoothstep(.015,.09,d.y));/* flat into the haze: drawn out along the horizon it stood there as columns, seen when lightning lit it */
   float cv0=wxCovAt(X)*uWm.w,cv=wxCovAt(X+(vec2(texture(uNo,o*.0013+.3).g,texture(uNo,o*.0013+.6).b)-.5)*160.)*uWm.w;
   float base=max(cv,.17),den=clamp((f-(1.-base)*.6-.17)*2.4,0.,1.);den=mix(cv,den,smoothstep(.04,.2,d.y));
   float th=(1.-den)*(1.-cv*.85);/* how thin the cloud is here: a deck that covers the moon stays thick */
   vec3 cc=vec3(.0015,.0021,.0031)*(.25+1.5*f)*(.6+.4*uWm.w)
    +vec3(.008,.0095,.012)*pow(mm,5.)*(.3+th*1.5)*(.4+1.2*f)
    +vec3(.04,.045,.055)*pow(mm,36.)*(.06+th*1.8)
    +vec3(.07,.075,.085)*pow(mm,8.)*den*(1.-den)*4.*smoothstep(.97,.4,cv)/* silver edges only where the deck breaks */
    +vec3(.10,.12,.17)*uWl.w*(.12+f*f*1.7)*(.22+2.4*pow(max(dot(d,uWl.xyz),0.),7.));
   /* the deck only once the dusk has gone (the same ramp as the night's light levels, WX.k): the sunset of the
      opening keeps its own sky, with no half-dark deck banding over it */
   float wk=smoothstep(.6,1.,uDk);
   cn=mix(cn,cc-c*.6,wk);k=mix(k,max(den,min(1.,cv0*1.04))/* the moon itself goes by the same cover as its light on the land */*smoothstep(-.05,.02,d.y),wk);}
  n=mix(n,cn,k);
 }
 /* airglow and a faint pale band along the horizon */
 n+=vec3(.0028,.0042,.0058)*exp(-max(d.y,0.)*14.)+vec3(.002,.0026,.003)*exp(-abs(d.y)*40.);
 c=mix(c,c+n,uDk);
 /* --- dusk: the sun and its clouds --- */
 if(uDk<1.&&d.y>0.){vec2 p=d.xz/(d.y+.10);float f=texture(uNo,p*.028+uTime*.0005).r*.6+texture(uNo,p*.083-uTime*.0008).g*.28+texture(uNo,p*.31).b*.14;float k=smoothstep(.5,.72,f)*smoothstep(.0,.16,d.y);
  float s=max(dot(d,uSD),0.);vec3 cd=mix(vec3(.11,.075,.10),vec3(1.5,.42,.13),pow(s,6.)*.9+.12);cd*=.45+smoothstep(.75,.5,f)*1.1;c=mix(c,cd,k*.88*(1.-uDk));}
 float sd=acos(clamp(dot(d,uSD),-1.,1.));float r=uSunR;c+=(vec3(11.,2.1,.22)*smoothstep(r,r*.95,sd)+vec3(1.5,.30,.04)*exp(-sd*18.)+vec3(.6,.13,.02)*exp(-sd*5.))*(1.-uDk);
 o=vec4(c*uSkM,1.);}`;
