/* ===== Depth of field for the character screen =====
   A cheap gather blur on the lit frame: each pixel's blur radius grows with how far it is behind the focus
   distance (a little for things in front). Samples on a golden-angle spiral; sharp things in front are not
   smeared into the blurred background behind them, so the character keeps a clean outline. Bright points
   (the lamp, a torch, eyes in the dark) open into soft discs. Used by the menu, and in a night for a monster
   with poor eyes (WX.poor, 31-weather): what is past itself is blurred, nothing in front.
   Hook: renderScene calls dofPass(R) after the particles, before bloom. */
const DOF = {on: 0, amt: 0, focus: 3, P: null, fb: null, fbTex: null};
const DOFF = `in vec2 v;out vec4 o;uniform sampler2D uC,uD;uniform vec2 uPx,uNF;uniform float uF,uA,uR,uN;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
float coc(float z){float b=clamp((z-uF)/(uF*1.1+.6),0.,1.);float f=clamp((uF-z)/(uF*.6),0.,1.)*uN;return max(b*b*(3.-2.*b),f)*uA*uR;}
void main(){vec3 c0=texture(uC,v).rgb;float z0=lin(texture(uD,v).r);float r0=coc(z0);
 if(r0<.6){o=vec4(c0,1.);return;}
 vec3 acc=c0;float w=1.;
 for(int i=1;i<N;i++){float t=(float(i)+.5)/float(N);float r=sqrt(t)*r0;float a=float(i)*2.39996;vec2 uv=v+vec2(cos(a),sin(a))*r*uPx;
  float zs=lin(texture(uD,uv).r);float rs=coc(zs);
  float ww=zs>=z0-.3?1.:smoothstep(r-1.5,r,rs);
  vec3 s=texture(uC,uv).rgb;ww*=1.+.6*smoothstep(1.5,6.,dot(s,vec3(.3,.5,.2)));
  acc+=s*ww;w+=ww;}
 o=vec4(acc/w,1.);}`;
function dofPass(R) {
  const poor = G.phase != 'menu' && G.me && WX.k > 0 ? WX.poor : 0;
  if (poor > .02) { DOF.on = 1; DOF.amt = 1.3 * poor; DOF.focus = fpNow(G.me) ? 3 : max(3, dist(CAMV.pos, G.me.pos) + 1.2) }
  if (!DOF.on || DOF.amt < .02 || G.phase != 'menu' && !poor) { DOF.on = 0; return }
  DOF.on = 0;
  /* fewer taps on the low setting (phones); rebuilt when the setting changes */
  if (!DOF.P || DOF.q !== Q) { DOF.q = Q; DOF.P = prog(FSV, DOFF, Q === QUAL.low ? 'N 14' : Q === QUAL.high ? 'N 32' : 'N 22') }
  if (DOF.fbTex !== R.c) { if (DOF.fb) gl.deleteFramebuffer(DOF.fb); DOF.fb = fbo([R.c]); DOF.fbTex = R.c }
  gl.bindFramebuffer(gl.FRAMEBUFFER, DOF.fb); gl.viewport(0, 0, R.w, R.h);
  fsq(DOF.P, {uC: T(R.c2, 3), uD: T(R.d, 4), uPx: [1 / R.w, 1 / R.h], uNF: [CAMN, CAMF], uF: DOF.focus, uA: DOF.amt, uR: R.h * .011, uN: poor ? 0 : .5});
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, DOF.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.f2);
  gl.blitFramebuffer(0, 0, R.w, R.h, 0, 0, R.w, R.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
