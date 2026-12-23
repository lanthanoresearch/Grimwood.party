/* ===== The hair strands' texture, painted on the GPU at load =====
   HAIRT: a strand atlas for hair cards: four columns (straight, wavy, curly, sparse flyaways), root at v=0,
        r = strand shade, g = a random number per strand, b = depth inside the clump, a = coverage. */
let HAIRT = null;
function hairTexture() {
  if (HAIRT) gl.deleteTexture(HAIRT.x || HAIRT);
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
  const fb_ = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb_); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, HAIRT, 0); gl.viewport(0, 0, HW, HH);
  fsq(PH, {});
  gl.bindTexture(gl.TEXTURE_2D, HAIRT); gl.generateMipmap(gl.TEXTURE_2D);
  gl.deleteProgram(PH.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb_); gl.enable(gl.DEPTH_TEST);
}
