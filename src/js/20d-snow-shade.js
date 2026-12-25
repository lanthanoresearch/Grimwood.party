/* ===== What snow looks like (winter's shaders) =====
   The winter programs are the summer ones with WINTER defined (30b-winter compiles them), so a summer night runs exactly
   the shaders it always did. Snow is a dull, slightly blue white: the ground's own light at night is a fraction of
   daylight, and eyes are open for it, so real snow's whiteness would glow like a lamp. */
const SNOW_GLSL = `
#ifdef WINTER
uniform vec4 uSnK;/* x: how white snow is (1 on an ordinary night) */
float snCov=0.;/* how much of this spot is under snow */
vec3 snowC(vec3 P){vec3 n=texture(uNo,P.xz*.37+P.y*.21).rgb;return mix(vec3(.165,.184,.218),vec3(.25,.258,.275),n.r)*(.86+.28*n.g)*uSnK.x;}
/* eyes know snow is white and take part of the light's colour out of it: by a flame it is warm, not sand; by the moon not neon */
vec3 snowSees(vec3 c,float k){float g=dot(c,vec3(.34,.5,.16));return mix(c,g*vec3(1.08,1.,.93),.42*k*step(c.b,c.r)+.16*k);}
#ifndef NOWOOD
uniform float uSnw;uniform vec2 uSnD;
/* what the snow left of a thing (30-render SFS): trees, rocks, houses, brush. l: texture layer; fo: leaves, needles, twigs */
void winterWood(float l,bool fo,float sd,vec3 P,vec3 G,float up,inout vec3 A,inout vec3 N,inout float R,inout float sp,inout float ao){
 float g=dot(A,vec3(.3,.5,.2));
 /* nothing is green: needles hang on brown, grass and fern are straw, the bark's lichen has gone grey */
 if(fo){if(l<6.5)A=g*mix(vec3(1.15,.93,.66),vec3(1.5,.98,.5),fract(sd*5.7))*.8;else if(l<7.5)A=g*vec3(1.62,.96,.46)*.95;else if(l<8.5)A=g*vec3(1.42,1.06,.80)*1.15/* straw: pale enough that the blue moon does not turn it green */;else if(l<9.5)A=g*vec3(1.05,.98,.9);else A=g*vec3(1.4,.9,.5)*.7;}
 else if(l>3.5&&l<4.5)A=g*vec3(1.35,1.04,.7);/* dead moss */else A=mix(vec3(g),A,l<2.5||l>13.5&&l<16.5||l>17.5&&l<18.5?.45:.8);
 /* whatever it is, it has no green left in it: old paint, canvas, algae */A.g=min(A.g,max(A.r,A.b)*1.01);
 if(uSnw<=0.)return;
 vec2 q=P.xz+P.y*vec2(.41,.27);float a=texture(uNo,q*.23+sd).r,b=texture(uNo,q*1.35).g,k;
 if(fo){/* it lies in pads along the boughs, and only whitens the thin twigs */float c=texture(uNo,q*3.1).b;k=l<6.5?smoothstep(.40,.60,a*.42+b*.45+c*.18+.05*G.y):l<9.5&&l>8.5?.62*smoothstep(.36,.62,b*.6+c*.4+.06*G.y):.8*smoothstep(.50,.66,a*.3+b*.4+c*.3);if(l>7.5&&l<8.5){float h=smoothstep(.40,.16,up+(b-.5)*.34+(c-.5)*.2);/* its foot stands in the snow */k=max(k,h);G=normalize(mix(G,vec3(0,1,0),h));}}
 else{k=smoothstep(.30,.60,G.y+(a-.5)*.7+(b-.5)*.35);
  if(l<1.5||l>13.5&&l<16.5){float h=length(G.xz);if(h>.3){/* blown onto one side of the trunks, and banked at their feet */float w=dot(G.xz/h,-uSnD);k=max(k,.92*smoothstep(.62,.95,w*.8+(a-.5)*1.3+(b-.5)*.7)*smoothstep(.75,.3,abs(G.y)));k=max(k,smoothstep(.42,.05,up+(b-.5)*.5)*.9*step(.0,w+.9));}}}
#ifndef BAKE
 if(uRfN>0)k*=1.-wxRoof(P,.02);
#endif
 if(sd>32.)k*=smoothstep(.03,.2,up-(sd-64.));/* (rocks in a river: 20c snowRock) */
 k*=uSnw;snCov=k;
 A=mix(A,snowC(P),k);N=normalize(mix(N,G,k*.65));R=mix(R,.8,k);sp=mix(sp,.05,k);ao=mix(ao,max(ao,.75),k*.6);}
/* layer 51: the snow lying on roofs, bridges, cars (snowCap, 30b); 52: ice hanging from the eaves */
void snowPart(float l,vec3 P,inout vec3 A,inout float R,inout float sp,inout float ao){
 if(l<51.5){A=snowC(P);R=.8;sp=.05;snCov=1.;}else{A=vec3(.10,.125,.145);R=.16;sp=.5;}}
#endif
#endif
`;
/* the ground. a, b: its broad and fine noise; low: trails and the road; returns how much of it is snow */
const SNOW_GROUND = `
#ifdef WINTER
#define NOWOOD
#endif
${SNOW_GLSL}
#ifdef WINTER
in float vSn;uniform vec2 uSnD;uniform sampler2D uTk,uTf;uniform vec4 uTw,uTv;
/* the tracks (20f): height in metres of the trodden snow against the untouched, blood, how trodden */
vec4 tkAt(vec2 p){vec4 t=texture(uTk,(p-uTw.xy)/uTw.z+.5);return vec4(t.g*.028*(1.-t.r)-t.r*.4,t.r*.4,t.b,t.a);}
/* how much of this spot the snow covers, 0..1. First of all: where it covers everything the ground under it is not even looked up,
   which is what makes snow hardly dearer than leaves. p moves with the track that is looked down into */
float snowCover(inout vec2 p,vec3 G,float D,vec3 b,out vec4 tk,out vec2 tg,out float q){
 tk=vec4(0);tg=vec2(0);
 if(uTw.w>.5){vec2 w=abs(p-uTw.xy)/uTw.z;float e=uTv.w*1.2,nr=smoothstep(.49,.44,max(w.x,w.y));
  vec4 f=texture(uTf,(p-uTv.xy)/uTv.z+.5);if(nr>0.&&f.g>0.){tk=tkAt(p);if(tk.w>0.||tk.y>0.){/* you look down into it: the far wall shows sooner than the near one */vec3 V=(vP-uCam)/max(D,.01);p+=V.xz/max(-V.y,.35)*tk.y*.55;tk=max(tkAt(p),tk*vec4(0,.35,.5,.3));}
   vec4 a_=tkAt(p+vec2(e,0.)),b_=tkAt(p+vec2(0.,e));tg=clamp(vec2(tk.x-a_.x,tk.x-b_.x)/e,-1.9,1.9)*nr;tk*=nr;}
  vec2 v=abs(p-uTv.xy)/uTv.z;if(nr<1.&&f.g>0.&&max(v.x,v.y)<.49){float s=(.55+.9*texture(uNo,p*1.3).g)*(1.-nr);tk=max(tk,vec4(0.,f.r*.16,f.b*.8,f.a*.55)*s);tg+=(texture(uNo,p*.9).rg-.5)*f.a*1.3*(1.-nr);}}
 q=texture(uNo,p*.83).g*.5+texture(uNo,p*2.9).r*.32+b.r*.18;float d=vSn-(q-.36)*.085-tk.y*.96;
 float k=smoothstep(.008,.042,d)*smoothstep(.60,.80,G.y+(b.b-.5)*.22)*(1.-wxRoof(vP,.02));return k>.995?1.:k;}
float snowGround(float k,vec4 tk,vec2 tg,float q,vec2 p,vec3 G,float D,float wr,float low,vec3 a,vec3 b,inout vec3 A,inout vec3 N,inout float R,inout float sp,inout float ao){
 /* the bare ground is frozen: its colours are gone */A=mix(vec3(dot(A,vec3(.35,.45,.2))),A,.42)*vec3(.98,1.,1.05);
 if(k<=0.)return 0.;
 vec3 S=snowC(vP);
 /* its skin: soft lumps, and in the open small waves across the wind */
 vec3 n1=texture(uNo,p*.29).rgb,n2=texture(uNo,p*1.07).rgb;vec2 t=(n1.rg-.5)*.55+(n2.gb-.5)*.34;float f=smoothstep(60.,8.,D),o=smoothstep(.07,.14,vSn);
 float w=dot(p,uSnD)*4.2+(a.g+b.g)*7.;t+=uSnD*cos(w)*.13*o*f*smoothstep(.45,.6,a.b);
 S*=.87+.25*smoothstep(.30,.70,n1.b*.6+n2.r*.4);vec3 M=normalize(G+vec3(t.x,0.,t.y)*mix(.45,1.35,f));
 /* trodden and dirty where people walked, needles and bark fallen on it under the trees */
 S=mix(S,vec3(.135,.115,.095)*(.7+.6*b.g),low*.62*smoothstep(.62,.38,q));
 if(D<26.&&vAO<.98)S*=1.-.62*smoothstep(.66,.74,texture(uNo,p*4.3).b*.6+texture(uNo,p*1.3).r*.4)*smoothstep(1.,.45,vAO)*smoothstep(26.,12.,D);
 /* pressed snow: denser, bluer, darker down in the hole; blood soaks in and spreads pink */
 M=normalize(M+vec3(tg.x,0.,tg.y)*.85);S*=(1.-.52*smoothstep(.01,.11,tk.y))*(1.-.16*tk.w);
 if(tk.z>.01){float z=tk.z*smoothstep(.22,.66,texture(uNo,p*1.9).g*.6+texture(uNo,p*.6).r*.4)*1.7;S=mix(S,mix(vec3(.17,.020,.018),vec3(.060,.004,.004),smoothstep(.25,.8,z)),.94*smoothstep(.03,.5,z));}
 float r=.8,s=.05;
 /* a crystal here and there catches a light */
 if(D<9.){vec2 c=floor(p*52.);int x=int(c.x),y=int(c.y);if(wxHs(x,y)>.965){vec3 V=(uCam-vP)/D;float g=fract(wxHs(x+7,y)*7.+dot(V,vec3(wxHs(x,y+3),wxHs(x+5,y),wxHs(x,y+9)))*5.);S*=1.+2.6*smoothstep(.90,1.,g)*smoothstep(9.,3.,D)*smoothstep(.5,.15,length(fract(p*52.)-.5));}}
 A=mix(A,S,k);N=normalize(mix(N,M,k));R=mix(R,r,k);sp=mix(sp,s,k);ao=mix(ao,1.,k*.8)*(1.-.52*smoothstep(.02,.20,tk.y));return k;}
#endif
`;
/* the frost growing over the view (55e-cold), in the last pass's winter build */
const FROST_GLSL = `
#ifdef WINTER
uniform vec2 uFrs;uniform sampler2D uFrT;
/* c: the finished picture (as the eye gets it); how bright it is there decides how bright the ice is: it never glows */
vec3 frost(vec3 c,vec2 v,float r){
 float l=dot(c,vec3(.33,.45,.22));c=mix(c,vec3(l)*vec3(.95,1.,1.06),.62*uFrs.y);
 if(uFrs.x<=0.)return c;
 vec2 e=vec2(1.5)/vec2(textureSize(uFrT,0));vec4 t=texture(uFrT,v);float n=texture(uNo,v*1.7).r-.5,got=smoothstep(.0,.12,t.g-(1.-uFrs.x*.86)+n*.08);got*=mix(.3,1.,smoothstep(.04,.45,uFrs.x));/* a breath at first */
 float hx=texture(uFrT,v+vec2(e.x,0.)).r-texture(uFrT,v-vec2(e.x,0.)).r,hy=texture(uFrT,v+vec2(0.,e.y)).r-texture(uFrT,v-vec2(0.,e.y)).r;
 float k=t.r*got;
 /* what is behind it blurs, and the light there gets into the ice */
 vec3 b=texture(uB,v+vec2(hx,hy)*.02).rgb*uEx;b=b/(1.+b);b=pow(max(b,0.),vec3(1./2.2));float bl=dot(b,vec3(.33,.45,.22));
 c=mix(c,mix(vec3(bl),b,.35),clamp(.80*got*smoothstep(.03,.45,t.r),0.,1.));
 float li=.055+.85*min(bl,.55)+.10*l;c+=vec3(.80,.92,1.05)*k*li*(.8+1.5*clamp(hx*.8-hy*.9,-.4,.9));
 return c;}
#endif
`;
