/* ===== The gorilla: the big, thickly furred monster (owner message 177: "like it used to be") =====
   Its own shape, skin and coat, and a small program for each pass, apart from the people's (13-charshader) and from the
   thin one's (19-monster, 19f, 19m, 19p, 19s), which is kept for the second monster. The skeleton (MJ, 10-characters), the
   way it moves (11-rig) and what it can do are the same as ever. */
function beastBody(){const{p,c,m}=prims(),J=MJ;
 c([0,1.06,0],[0,1.16,-.02],.19,.19,0,0,.08,{s:[1.2,1,.95]});c([0,1.2,.01],[0,1.42,.02],.205,.225,1,0,.09,{s:[1.1,1,.95]});c([0,1.5,-.02],[0,1.76,-.05],.27,.30,2,0,.1,{s:[1.2,1,.92]});
 for(let i=0;i<3;i++)m([.05,1.2+i*.1,.205+i*.012],[.11,1.21+i*.1,.19+i*.012],.05,.045,1,0,.02);
 m([.11,1.66,.21],[.31,1.76,.13],.125,.11,2,0,.04);m([.2,1.36,-.1],[.36,1.68,-.1],.10,.15,2,0,.08);m([.08,1.95,-.06],[.34,1.9,-.06],.14,.15,2,0,.08);m([.1,1.8,-.2],[.28,1.6,-.2],.1,.1,2,0,.07);
 for(let i=0;i<9;i++){const y=1.15+i*.095,z=-.19-.11*sin(min(1,i/6)*PI*.5)+(i>6?(i-6)*.05:0);c([0,y,z],[0,y+.01,z-.035],.04,.018,i<2?1:2,0,.03)}
 m(J.shL,[.46,1.80,-.03],.185,.18,5,0,.07);m([.45,1.78,-.03],[.60,1.42,-.06],.15,.135,5,0,.06);m([.52,1.62,.04],[.60,1.42,.0],.095,.09,5,0,.05);m([.53,1.62,-.12],[.63,1.36,-.15],.10,.08,5,0,.05);m([.60,1.42,-.06],J.elL,.125,.11,5,0,.05);m([.70,1.24,-.16],[.70,1.24,-.16],.05,.05,6,0,.04);
 m(J.elL,[.735,1.02,-.04],.125,.155,6,0,.05);m([.74,1.06,.04],[.78,.84,.03],.10,.08,6,0,.05);m([.735,1.02,-.04],J.wrL,.15,.088,6,0,.05);for(let i=0;i<3;i++)m([.70+i*.035,1.08,.07-i*.09],[.80,.68,.05-i*.045],.028,.018,6,0,.03);
 m(J.wrL,J.haL,.092,.10,7,0,.04,{});m([.87,.43,-.02],[.88,.41,.14],.06,.058,7,0,.03);for(let i=0;i<4;i++){const z=-.045+i*.066,f=i==0?.85:1,a=[.885,.41,z],b=[.925,.29*1,z+(i-1.5)*.012+.02],d=[.905,.19+(i==0?.03:0),z+(i-1.5)*.02+.05],e=[.875,.09+(i==0?.03:0),z+(i-1.5)*.022+.085];m(a,b,.039*f,.034*f,7,0,.015);m(b,d,.035*f,.028*f,7,0,.008);m(d,e,.026*f,.0016,7,11,.004)}m([.84,.50,.10],[.82,.37,.19],.042,.033,7,0,.02);m([.82,.37,.19],[.80,.26,.235],.028,.0016,7,11,.004);
 m(J.hiL,[.225,.82,.07],.165,.135,11,0,.08);m([.21,.9,-.08],[.23,.75,-.02],.10,.08,11,0,.06);m([.225,.82,.07],J.knL,.135,.085,11,0,.05);m([.25,.61,.2],[.25,.59,.2],.045,.045,11,0,.03);m(J.knL,[.255,.43,-.02],.085,.095,12,0,.03);m([.255,.43,-.02],J.anL,.09,.052,12,0,.04);
 m([.25,.24,-.15],[.25,.2,-.13],.05,.05,13,0,.03);m(J.anL,[.26,.08,.06],.055,.062,13,0,.03);for(let i=0;i<4;i++){const x=.2+i*.04,q=(i-1.5)*.024;m([x,.06,.08],[x+q,.04,.19],.036,.026,13,0,.018);m([x+q,.04,.19],[x+q*1.3,.012,.26],.021,.002,13,11,.004)}
 /* the neck: its upper end goes with the neck, and stays behind and under the head (tied to the chest it came forward as a bare ball between the teeth whenever it stooped: owner message 393) */c([0,1.82,-.05],[0,1.9,.01],.17,.14,2,0,.08);c([0,1.9,.01],[0,1.97,.06],.14,.105,3,0,.08);return p}
/* how far the jaw hangs open in the sculpt (radians): what the rig takes off for a shut mouth */
const BJAW=.43;
function beastHead(){const{p,c,m}=prims(),H=4,W=17;
 c([0,2.0,-.02],[0,2.17,.03],.11,.085,3,0,.04);m([.04,2.33,.05],[.09,2.28,.02],.03,.035,H,0,.04);
 c([0,2.29,.05],[0,2.27,.13],.098,.085,H,0,.05,{s:[.84,1,1.1]});c([0,2.235,.17],[0,2.2,.29],.062,.042,H,0,.05,{s:[.95,.9,1]});m([.03,2.292,.19],[.082,2.275,.12],.03,.028,H,0,.025);m([.062,2.22,.14],[.06,2.2,.07],.02,.024,H,0,.03);
 m([.045,2.252,.222],[.047,2.252,.215],.024,.026,H,12,.012,{sub:1});m([.044,2.251,.192],[.044,2.251,.192],.0145,.0145,H,8,.001);m([.012,2.222,.325],[.014,2.215,.315],.008,.009,H,12,.006,{sub:1});
 c([0,2.165,.19],[0,2.15,.27],.034,.028,H,12,.02,{sub:1});
 m([.05,2.175,.09],[.043,2.09,.15],.02,.018,W,0,.02);m([.043,2.09,.15],[.018,2.06,.285],.018,.014,W,0,.02);c([0,2.062,.285],[0,2.065,.28],.018,.018,W,0,.015);c([0,2.085,.15],[0,2.07,.25],.026,.018,W,12,.015);
 for(let i=0;i<7;i++){const t=i/6,x=.009+.038*t,z=.318-.15*t,l=(i%2?.032:.05)*(1-t*.45);m([x,2.178+.004*t,z],[x*.95,2.178-l,z+.004],.0052,.0007,H,11,.003);const z2=.288-.13*t,l2=(i%2?.04:.027)*(1-t*.4);m([.006+.034*t,2.075+.016*t,z2],[.006+.033*t,2.075+.016*t+l2,z2+.004],.0048,.0007,W,11,.003)}
 m([.08,2.27,.04],[.125,2.31,-.04],.018,.004,H,0,.01,{s:[.5,1,1]});
 /* the flesh at the back of the mouth: without it one saw the wood between its teeth */c([0,2.19,.07],[0,2.15,.115],.05,.042,H,12,.02);m([.05,2.185,.085],[.047,2.15,.11],.02,.018,H,0,.02);
 /* the jaw is laid out hanging open, so that no tooth grows together with one across from it; the rig (11-rig, jaw) shuts it. A little shorter than the snout */
 const h=MJ.hea,f=1.24,t=v=>[(v[0])*f+h[0],(v[1]-2.2)*f+h[1],(v[2]-.09)*f+h[2]];const zz=v=>v[2]>.165?[v[0]*(1+min(.22,(v[2]-.165)*1.6)),v[1],.165+(v[2]-.165)*.6]:v;for(const q of p){q.a=zz(q.a);q.b=zz(q.b);if(q.bone==W)for(const v of[q.a,q.b])v[2]=.09+(v[2]-.09)*.92;if(q.mat==11)q.ra*=1.35;q.a=t(q.a);q.b=t(q.b);q.ra*=f;q.rb*=f;q.k*=f}return p}
const beastVS = nb => `
layout(location=0)in vec3 cP;layout(location=1)in vec4 cN;layout(location=2)in vec4 cM;layout(location=7)in vec4 cW;layout(location=8)in uvec4 cI;
uniform mat4 uVP,uB[${nb}];uniform float uSh,uTime;out vec3 vP,vN,vR;out vec4 vM;out float vAO,vHd;
void main(){
 float hd=0.,jw=0.;mat4 m=mat4(0);
 for(int k=0;k<4;k++){uint b=cI[k];float w=cW[k];if(b==17u)jw+=w;if(b==4u||b==17u)hd+=w;else if(b==3u)hd+=.35*w;m+=uB[b]*w;}
 vec4 P=m*vec4(cP,1.);vN=normalize(mat3(m)*cN.xyz);vHd=hd;
 if(uSh>0.){/* monster fur shells */float l=.082*smoothstep(.10,.5,cP.y)*(1.-smoothstep(.79,.86,abs(cP.x))*.8);float hd=smoothstep(1.85,1.95,cP.y);/* bare face: muzzle, cheeks, round the eyes; shorter, stiffer fur on the head */l*=1.-smoothstep(.16,.24,cP.z)*hd*(1.-smoothstep(2.13,2.2,cP.y)*.7);l*=1.-.35*hd;l*=1.-.88*jw;/* (a bare chin with short bristles: it wore the coat of the chest) *//* where there is no hair its layers stay under the skin: they lay in it and swayed out of it, so the bare face was furred one moment and not the next */float bare=1.-smoothstep(.003,.010,l);P.xyz+=vN*(l*uSh*1.1-.012*bare)+vec3(sin(uTime*1.7+cP.y*5.)*.006*(1.-bare),-l*.75*uSh*uSh*(1.-.6*hd),0.);}
 vP=P.xyz;vR=cP;vAO=cN.w;vM=cM;gl_Position=uVP*P;}`;
const beastFS = () => `in vec3 vP,vN,vR;in vec4 vM;in float vAO,vHd;out vec4 o;
uniform vec3 uPal[16];uniform float uSh,uBlood,uEye,uRw,uLess;uniform sampler2D uNo;uniform vec4 uSee[3];
#define EDGE_K 2.6
${LIT}${GLN}
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fb(vec3 p){return v3(p)*.55+v3(p*2.1+3.)*.28+v3(p*4.3+7.)*.17;}
vec3 nz3(vec3 p){return vec3(v3(p),v3(p+3.1),v3(p+7.7))-.5;}
void main(){
 vec3 p=vR;if(uSh>0.&&int(vM.x*255.+.5)!=0)discard;
 /* your own creature, see-through where it would hide what you aim at (87-aim-dot seeThrough): dithered, soft edged */
 for(int i=0;i<3;i++){if(uSee[i].w<=0.)continue;float e=(1.-dot(normalize(vP-uCam),uSee[i].xyz))/uSee[i].w;if(e<1.){float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));if(n>mix(.2,1.,smoothstep(.3,1.,e)))discard;}}
#ifdef DEPTH
#elif defined(MASK)
 o=vec4(1);
#else
 vec3 Ng=normalize(vN);bool gore=!gl_FrontFacing;int M=int(vM.x*255.+.5);vec3 N=Ng,gN=Ng;
 vec3 A=vec3(.1);float R=.8,sp=.045,ao=mix(.3,1.,vAO),tr=0.;vec3 em=vec3(0),g=vec3(0);
 {int Mm=M;float eR=length(vec3(abs(vR.x)-.0546,vR.y-2.083,vR.z-.274));/* (measured on the sculpt as it is worn, 1.24 times its first size: with the old numbers it had no eyes at all) */if(Mm==8&&eR>.032)Mm=11;
  /* round the sockets and the nostrils the numbers run from the hide (0) to dark flesh (12) through all the others: a rim the colour of teeth */if(Mm>0&&Mm<12&&!(Mm==8&&eR<.022)&&(eR<.055||length(vec3(abs(vR.x)-.016,vR.y-2.047,vR.z-.372))<.026))Mm=12;/* only its eyes glow: between a claw or a fang (11) and the skin (0) the numbers run through the eyes' (8), which lit a red band on every one (owner msg 168) */
  if(uSh>0.){vec3 q=vR*vec3(250.,70.,250.);q.x+=sin(vR.y*40.)*1.5;float n=v3(q)*.75+v3(vR*vec3(90.,30.,90.))*.45;if(n<.30+uSh*.62)discard;float cl=fb(vR*9.);A=mix(vec3(.030,.021,.015),vec3(.115,.082,.056),uSh*uSh)*(.5+1.*cl);A=mix(A,vec3(.17,.15,.13),smoothstep(.62,.8,cl)*.35*uSh);R=.55;sp=.06;ao=mix(.25,1.,uSh)*mix(.5,1.,vAO);tr=.35;g=nz3(q)*.9;gore=false;}
  else if(Mm==0){A=uPal[0]*.24;float f=fb(p*9.),f2=fb(p*34.),vn=abs(fb(p*vec3(13.,6.,13.)+2.)-.5);A=mix(A*.55,A*1.25,f);A=mix(A,vec3(.20,.09,.09),smoothstep(.05,.0,vn)*.5);A*=.65+.6*f2;A=mix(A,vec3(.07,.03,.025),smoothstep(.55,.9,1.-vAO)*.8);R=.42+.25*f2;sp=.09;g=nz3(p*60.)*.28+nz3(p*21.)*.35;tr=.15;float lim=smoothstep(.5,.1,p.y)+smoothstep(.7,.85,abs(p.x));A=mix(A,A*vec3(.35,.3,.3),clamp(lim,0.,1.)*.75);
   /* wet: the muzzle and lips glisten, the hide has a greasy sheen in patches */float wet=smoothstep(2.0,2.12,p.y)*smoothstep(.16,.3,p.z);float gr=smoothstep(.55,.8,fb(p*4.+7.));R=mix(R-.14*gr,.1,wet);sp=mix(sp+.08*gr,.4,wet);A*=1.-.25*wet;}
  else if(Mm==11){A=uPal[11]*(.6+.6*v3(p*50.));R=.3;sp=.2;}else if(Mm==12){A=vec3(.028,.008,.007)*(.5+v3(p*70.));R=.22;sp=.2;}else if(Mm==8){/* eyeshine: the light comes back toward whoever looks at it */vec3 V=normalize(uCam-vP);float fa=max(dot(N,V),0.);A=vec3(.018,.012,.008);em=vec3(1.,.09,.035)*uEye*8.*(.3+.7*fa*fa)/* its eyes glow red while its sight is on */+vec3(.9,.8,.5)*pow(fa,40.)*1.5;R=.08;sp=.5;}
  {/* rim: fur edges catch the sky and lamps behind */vec3 V=normalize(uCam-vP);float ri=pow(1.-abs(dot(Ng,V)),3.);em+=vec3(.42,.46,.55)*uAmU*ri*(uSh>0.?.55*uSh:.25)*ao;}}
 if(gore){N=-N;gN=N;float f=fb(p*60.);A=mix(vec3(.055,.004,.004),vec3(.15,.025,.018),f);A=mix(A,vec3(.34,.27,.2),smoothstep(.026,.018,length(p.xz+vec2(0,.05))));R=.2;sp=.15;g=vec3(f-.5);if(uLess>.5){A=mix(vec3(.030,.017,.015),vec3(.058,.031,.027),f);R=.92;sp=.01;g*=.4;}tr=0.;}
 float bl=smoothstep(.98-uBlood*.5,1.04-uBlood*.42,fb(p*8.+3.)*.8+fb(p*31.)*.22)*step(.01,uBlood);{A=mix(A,vec3(.040,.0028,.0022)*(.6+.8*v3(p*30.)),bl*.94);R=mix(R,.38,bl);sp=mix(sp,.06,bl);}
 g-=N*dot(g,N);N=normalize(N+g*.6);
 /* soaked by the rain (31c wxBody) */
 if(uRw>.004){/* it comes from above: shoulders and hat first, then it creeps down in patches until everything clings */
  float k=smoothstep(0.,.3,uRw*1.35-.3*(1.-clamp(N.y*.5+.5,0.,1.))-.28*fb(p*5.+2.)),wv=fb(vec3(p.x*52.,p.y*6.+uTime*.35*uWf.y,p.z*52.)),dr=smoothstep(.56,.68,wv)*k;
  A*=1.-.58*k;R=mix(R,min(R,.46),k);sp=mix(sp,max(sp,.17),k);
  /* threads of water running down it, and drops standing on it */
  float bd=smoothstep(.72,.82,v3(p*170.))*k;dr=max(dr*.8,bd);R=mix(R,.17,dr);sp=mix(sp,.6,dr);N=normalize(N+(nz3(p*170.)*.7+vec3(wv-.5)*.8)*k*.4);}
 o=vec4(lit(vP,N,gN,A,R,ao,tr,sp)+em,1.);
#endif
}`;
/* through the heat sight (35-heat): warm-blooded, not as hot as a person */
const beastHeatFS = () => `in vec3 vP,vN,vR;in vec4 vM;in float vAO,vHd;out vec4 o;
uniform vec4 uHeat;uniform vec3 uCam;uniform sampler2D uDp;uniform float uThru;uniform vec2 uRs,uNF;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){float zf=lin(gl_FragCoord.z);float zs=lin(texture(uDp,gl_FragCoord.xy/uRs).r);if(zs>uThru&&zf>zs+.16+zf*.004)discard;/* (its fur stands off its skin) */
 float head=clamp(vHd,0.,1.),h=(.5+.08*head)*(.78+.22*abs(dot(normalize(vN),normalize(uCam-vP))));
 o=vec4(h*mix(uHeat.y,uHeat.x,head)*uHeat.w,0.,0.,1.);if(uHeat.w<0.)o=vec4(-uHeat.w,-uHeat.w*abs(dot(normalize(vN),normalize(uCam-vP))),0.,1.);}`;

/* its programs, one for each pass of the people's (lit, depth, mask, heat) */
const BEASTP = new Map();
const beastPrograms = low => { BEASTP.clear(); for (const [k, d] of [['ch', low], ['chD', 'DEPTH'], ['chM', 'MASK']]) BEASTP.set(PR[k], prog(beastVS(CHNB), beastFS(), d)) };
function beastOf(P) { let F = BEASTP.get(P); if (!F && P === PR.chH) BEASTP.set(P, F = prog(beastVS(CHNB), beastHeatFS())); return F }
/* the coarse sculpt carries the fur, the shadows and the distance; a finer one is for close up */
async function beastBuild() {
  MS.beast = sdfMesh(beastBody(), Q.res * 1.5); MS.beastH = sdfMesh(beastHead(), Q === QUAL.high ? .0085 : .0105); MS.beastD = MS.beastHD = null;
  if (Q === QUAL.low) return;
  $('lt').textContent = 'Waking the thing in the woods'; await new Promise(r => setTimeout(r, 0));
  MS.beastD = sdfMesh(beastBody(), Q.res * (Q === QUAL.high ? .95 : 1.1)); MS.beastHD = sdfMesh(beastHead(), Q === QUAL.high ? .0062 : .0075);
}
/* K: this pass's common uniforms (as 19p withFur) */
function drawBeast(e, P, K, main, d) {
  const F = beastOf(P); if (!F || !MS.beast) return;
  gl.useProgram(F.p);
  try {
    if (K.bfr !== F) { K.bfr = F; if (K.LU) setU(F, K.LU); if (K.heat) setU(F, K.heat); setU(F, {uVP: K.vp}) }
    setU(F, {uB: CHNB >= BN ? e.rig.B : e.rig.B.subarray(0, CHNB * 16), uSh: 0});
    if (main) setU(F, {uPal: PALM[e.skin || 0], uBlood: (e.gore || 0) * goreK('skin'), uLess: lessGore() ? 1 : 0, uEye: e.eye || 0, uSee: seeU(e), uRw: wxBody(e)});   // (uSee: see-through where it hides your target, 87-aim-dot)
    const part = m => { gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); ST.dc++; ST.tri += m.n / 3 };
    const head = !e.noHead && !(main && e === CAMV.hide), fine = main && d < 14 && MS.beastD;
    part(fine ? MS.beastD : MS.beast); if (head) part(fine ? MS.beastHD : MS.beastH);
    if (main) {
      const n = d < 9 ? (Q === QUAL.high ? 14 : Q === QUAL.med ? 9 : 6) : d < 24 ? 6 : d < 50 ? 3 : 0;
      for (let i = 1; i <= n; i++) { setU(F, {uSh: i / n}); part(MS.beast); if (head) part(MS.beastH) }
    }
  } finally { gl.useProgram(P.p) }
}
