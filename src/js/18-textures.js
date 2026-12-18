/* ===== Character textures, painted on the GPU at load =====
   FAB: a texture array of tileable close-up surfaces, mipmapped so they never shimmer at a distance.
        Each layer: rg = surface normal (xy), b = height (cavities read dark), a = fibre brightness
        (denim: 1 = indigo warp, 0 = white weft). The character shader maps them in the body's rest space.
   HAIRT: a strand atlas for hair cards: four columns (straight, wavy, curly, sparse flyaways), root at v=0,
        r = strand shade, g = a random number per strand, b = depth inside the clump, a = coverage. */
const FABL = {CANVAS: 0, DENIM: 1, KNIT: 2, FLANNEL: 3, JERSEY: 4, RIB: 5, LEATHER: 6, FLEECE: 7, SKIN: 8, RIPSTOP: 9, NYLON: 10, N: 11};
let FABT = null, HAIRT = null;

function makeCharTextures() {
  const S = Q === QUAL.low ? 256 : 512, mips = floor(Math.log2(S)) + 1;
  /* fabrics */
  FABT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, FABT);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, mips, gl.RGBA8, S, S, FABL.N);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  if (ANI) gl.texParameterf(gl.TEXTURE_2D_ARRAY, ANI.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  const P = prog(FSV, `in vec2 v;out vec4 o;uniform int uL;uniform float uS;${GLN}
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
/* a thread's round profile across its width (0..1 inside the cell) */
float prof(float f,float w){float d=abs(f-.5)/w;return sqrt(sat(1.-d*d));}
/* distance to a segment */
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=sat(dot(pa,ba)/dot(ba,ba));return length(pa-ba*h);}
vec2 cellPt(vec2 c,float per){return h2(mod(c,per))*.8+.1;}
/* periodic cellular: x = nearest distance, y = second nearest */
vec2 worley(vec2 u,float per){vec2 p=u*per,i=floor(p),f=fract(p);float d1=9.,d2=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float d=length(g+cellPt(i+g,per)-f);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return vec2(d1,d2);}
/* a woven cloth: N threads per tile, over(i,j) says whether the warp (running along v) is on top */
float weave(vec2 u,float N,int kind,out float warp){vec2 p=u*N,i=floor(p),f=fract(p);
 bool ov;if(kind==0)ov=mod(i.x+i.y,2.)<.5;else if(kind==1)ov=mod(i.x-i.y,4.)<2.5;else ov=mod(i.x-i.y,4.)<1.5;
 float fib=pa(u,vec2(N*.5,N*6.),3)*.35;
 float pw=prof(f.x,.46+.04*pn(u*N*.5,N*.5)),pf=prof(f.y,.46);
 /* the thread on top bulges; under it only its edges show */
 float hw=pw*(ov?1.:.55)*(.85+.3*sin(PI*f.y)),hf=pf*(ov?.55:1.)*(.85+.3*sin(PI*f.x));
 warp=hw>hf?1.:0.;return max(hw,hf)*.8+fib*.2;}
/* knitted V stitches: Nc columns, Nr rows */
float knit(vec2 u,float Nc,float Nr,out float al){vec2 p=vec2(u.x*Nc,u.y*Nr),i=floor(p),f=fract(p);float h=0.;
 for(int k=0;k<2;k++){float s=k==0?-1.:1.;vec2 a=vec2(.5+s*.38,1.05),b=vec2(.5+s*.05,-.05);float d=seg(f,a,b);float leg=sqrt(sat(1.-pow(d/.24,2.)));
  /* the yarn twists: slanted ridges along each leg */
  float tw=.82+.18*sin((f.y*3.+f.x*s*2.)*PI*2.+pn(i,Nc)*6.);h=max(h,leg*tw);}
 al=.75+.25*pn(i+.5,Nc)+.15*h;return h*.9+pf(u,Nc*.5,3)*.1;}
float H(vec2 u,out float al){al=.6;
 if(uL==0){/* canvas duck: heavy plain weave, slubs */float w;float h=weave(u,64.,0,w);al=.72+.18*pa(u,vec2(4.,40.),3)+.1*w;return h;}
 if(uL==1){/* denim: 3/1 twill, warp indigo, weft white, vertical slubs */float w;float h=weave(u,72.,1,w);al=w*(.82+.3*pa(u,vec2(3.,48.),3));if(w<.5)al=0.;return h;}
 if(uL==2){/* sweater stockinette */return knit(u,10.,14.,al);}
 if(uL==3){/* flannel: brushed 2/2 twill */float w;float h=weave(u,56.,2,w);float fz=pf(u,40.,4);al=.75+.25*fz;return h*.55+fz*.45;}
 if(uL==4){/* jersey: fine knit */return knit(u,28.,40.,al);}
 if(uL==5){/* 1x1 rib */float x=fract(u.x*12.),k=step(.5,x);float al2;float h=knit(u,24.,28.,al2);h=mix(h*.5,h,k);h*=.6+.4*prof(fract(x*2.),.5);al=mix(.78,1.,k)*al2;return h;}
 if(uL==6){/* leather: pebble grain, fine creases */vec2 w=worley(u,22.);float c=sat((w.y-w.x)*3.);float cr=pa(u+vec2(pf(u,3.,3)*.3),vec2(6.,50.),3);
  float h=c*.75+.1*pf(u,90.,3)-.18*smoothstep(.55,.75,cr);al=.75+.25*c-.15*smoothstep(.55,.75,cr);return h;}
 if(uL==7){/* fleece pile */float a=pf(u,24.,5),b=pf(u+.3,70.,3);al=.7+.3*a;return a*.7+b*.3;}
 if(uL==8){/* skin: pores and fine criss-cross lines */vec2 w=worley(u,46.);float pore=smoothstep(.16,.04,w.x);vec2 r1=vec2(u.x+u.y,u.x-u.y);
  float l1=abs(fract(r1.x*28.+pf(u,8.,3)*1.5)-.5),l2=abs(fract(r1.y*24.+pf(u+.5,8.,3)*1.5)-.5);float ln=smoothstep(.06,.0,l1)*.5+smoothstep(.05,.0,l2)*.4;
  al=.85+.15*pf(u,16.,4)-pore*.2;return .7-pore*.55-ln*.18+pf(u,120.,2)*.12;}
 if(uL==9){/* ripstop drill: a fine weave with a stronger grid */float w;float h=weave(u,80.,2,w);vec2 g=fract(u*10.);float gr=max(smoothstep(.06,.0,abs(g.x-.5)-.43),smoothstep(.06,.0,abs(g.y-.5)-.43));al=.8+.15*pa(u,vec2(5.,30.),3)+.05*gr;return h*.8+gr*.25;}
 /* nylon: tight fine weave, barely there */float w;float h=weave(u,110.,0,w);al=.9+.1*pf(u,6.,3);return h*.4+.3;}
void main(){float al;float h=H(v,al);float e=1./uS,a1,a2,a3,a4;
 float hx=H(v+vec2(e,0.),a1)-H(v-vec2(e,0.),a2),hy=H(v+vec2(0.,e),a3)-H(v-vec2(0.,e),a4);
 float k=uL==8?5.:uL==10?3.:8.;vec3 n=normalize(vec3(-hx*k*uS/512.,-hy*k*uS/512.,1.));
 o=vec4(n.xy*.5+.5,h,al);}`);
  const fb_ = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb_); gl.viewport(0, 0, S, S);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  for (let l = 0; l < FABL.N; l++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, FABT, 0, l);
    fsq(P, {uL: l, uS: S});
  }
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, FABT); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.deleteProgram(P.p);
  /* hair strands */
  const HW = 512, HH = 512;
  HAIRT = tex2(HW, HH, gl.RGBA8, {mips: floor(Math.log2(HW)) + 1});
  gl.bindTexture(gl.TEXTURE_2D, HAIRT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  const PH = prog(FSV, `in vec2 v;out vec4 o;${GLN}
const float PI=3.14159265;
void main(){float col=floor(v.x*4.),x=fract(v.x*4.),y=v.y;float cov=0.,sh=0.,rid=0.,dep=0.;
 /* three layers of strands, back to front; each strand: where it sits, how it waves, how long it is */
 for(int L=0;L<3;L++){float N=col==3.?7.:(col==2.?16.:19.)+float(L)*6.;float fl=float(L);
  float k0=floor(x*N);
  for(int dk=-3;dk<=3;dk++){float k=k0+float(dk);vec2 sd=vec2(k*1.37+fl*11.1+col*31.7,fl*7.3+col);float r1=h1(sd),r2=h1(sd+5.3),r3=h1(sd+9.1),r4=h1(sd+13.7);
   float len=col==3.?.35+.6*r2:.72+.28*r2;/* (ends spread over the last part only: card tips never end in a row of ledges) */if(y>len)continue;
   float amp=col==0.?.002+.004*r3:col==1.?.012+.02*r3:col==2.?.03+.02*r3:.03*r3;float fq=col==2.?16.+8.*r4:col==1.?3.+3.*r4:2.+2.*r4;
   float bx=(k+.5+(r1-.5)*.8)/N+amp*sin(y*fq*PI+r4*6.28)+(col==3.?(r1-.5)*.4*y*y:0.);
   float w=(col==3.?.9:1.1+.7*r3)/128.*(1.-.8*smoothstep(len*.3,len,y))*(col==3.?1.:1.+.5*(1.-smoothstep(0.,.25,y)));/* (fuller at the root: no scalp shows through near it) */
   float d=abs(x-bx);float c=smoothstep(w,w*.35,d);
   if(c>.01){float s=.62+.38*r1;s*=.94+.06*sin(y*(9.+8.*r3)+r2*20.);/* (no fine bands along the strands: they line up across neighbours as stripes) */if(c>cov*.8){sh=s;rid=r4;dep=fl/2.;}cov=1.-(1.-cov)*(1.-c);}}}
 /* soft fade at the root so cards blend into the scalp, and toward the card's sides, where the strands thin
    out into single hairs: no straight card edge shows as a step or a block */
 cov*=smoothstep(.0,.03,y);cov*=mix(.25,1.,smoothstep(.0,.2,x)*smoothstep(1.,.8,x));
 o=vec4(sh,rid,dep,cov);}`);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, HAIRT, 0); gl.viewport(0, 0, HW, HH);
  fsq(PH, {});
  gl.bindTexture(gl.TEXTURE_2D, HAIRT); gl.generateMipmap(gl.TEXTURE_2D);
  gl.deleteProgram(PH.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb_);
}

/* ---- name tags: each nearby person's name, embroidered into a small atlas the chest patch samples ----
   Slots of 256 x 92 px; the text is drawn once per name and kept while that person stays close. */
let TAGT = null, TAG = null;
const TAG_W = 512, TAG_H = 512, TAG_SW = 256, TAG_SH = 92, TAG_N = 10, TAG_NEAR = 4, TAG_FADE = 2.5;   // only up close: names above heads (spectate) do the rest
function tagInit() {
  if (!TAGT) TAGT = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, TAGT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TAG_W, TAG_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  const cv = document.createElement('canvas'); cv.width = TAG_SW; cv.height = TAG_SH;
  TAG = {cv, cx: cv.getContext('2d', {willReadFrequently: true}), slots: Array.from({length: TAG_N}, () => ({name: null, used: -1})), dirty: 0};
}
function tagFrameStart() {
  if (TAG && TAG.dirty) { gl.bindTexture(gl.TEXTURE_2D, TAGT); gl.generateMipmap(gl.TEXTURE_2D); TAG.dirty = 0 }
}
const tagText = n => { n = String(n || ''); if (typeof cleanText == 'function') n = cleanText(n); return n.replace(/\s+/g, ' ').trim().slice(0, 14) };
/* writes a name into a slot: block capitals, sized to fill it */
function tagDraw(i, name) {
  const {cv, cx} = TAG, W = TAG_SW, H = TAG_SH;
  cx.clearRect(0, 0, W, H);
  const t = name.toUpperCase();
  let fs = 64; cx.font = `700 ${fs}px "Arial Narrow", Arial, sans-serif`;
  const w = cx.measureText(t).width; if (w > W * .86) { fs = floor(fs * W * .86 / w); cx.font = `700 ${fs}px "Arial Narrow", Arial, sans-serif` }
  cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText(t, W / 2, H / 2 + fs * .04);
  const x = (i % 2) * W, y = floor(i / 2) * H;
  gl.bindTexture(gl.TEXTURE_2D, TAGT);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, W, H, gl.RGBA, gl.UNSIGNED_BYTE, cx.getImageData(0, 0, W, H));
  gl.generateMipmap(gl.TEXTURE_2D);
}
/* the tag for a person seen from cam at distance d this frame: {a: fade, uv: [u0, v0, u1, v1]} or null */
function tagOf(e, d, cam) {
  if (!TAG || e.mon || !cam || d > TAG_NEAR) return null;
  if (e === CAMV.hide || e.state == 'dead' && e.headless) return null;   // not on yourself in first person
  const name = tagText(e.name); if (!name) return null;
  const a = 1 - smooth(TAG_FADE, TAG_NEAR, d); if (a <= .01) return null;
  let s = TAG.slots.findIndex(q => q.name === name);
  if (s < 0) {
    s = 0; for (let i = 1; i < TAG_N; i++) if (TAG.slots[i].used < TAG.slots[s].used) s = i;
    if (TAG.slots[s].used == frameNo) return null;   // every slot taken this frame
    TAG.slots[s].name = name; tagDraw(s, name);
  }
  TAG.slots[s].used = frameNo;
  const x = (s % 2) * TAG_SW, y = floor(s / 2) * TAG_SH;
  return {a, uv: [x / TAG_W, y / TAG_H, (x + TAG_SW) / TAG_W, (y + TAG_SH) / TAG_H]};
}
