/* ===== The months between summer and winter (19-season) =====
   March, April, May, September, October, November: summer in everything that plays, and the same woods in other colours.
   Each month is four numbers for the shaders (uBt) and whether the leafy trees and the brush stand bare (30b makes those):
     x  the leaves: 0 as in summer, up to 1 autumn's colours, below 0 the light green of new leaves
     y  how many of the leaves still hang (or are out yet)
     z  how dead the grass, the ferns and the moss are
     w  leaves fallen on the ground
   June, July and August have no entry: they run the summer programs. */
const BETW = {
  3: {u: [.75, .25, .85, .16], bare: 1, fly: .4}, 4: {u: [-.8, .5, .45, .06], fly: .3}, 5: {u: [-.45, .9, .1, 0], fly: .5},
  9: {u: [.35, .9, .15, .12], fly: 1.3}, 10: {u: [1, .62, .4, .8], fly: 2.4}, 11: {u: [1, .2, .75, 1], bare: 1, fly: 1.6},
};
const BETW_GLSL = `
#ifdef BETW
uniform vec4 uBt;
/* the crowns and the brush: leaves turn, each tree in its own way, and go in patches; the twigs they hung on stay */
void betwLeaf(float l,float sd,vec2 u,inout vec3 A,inout float al){
 float g=dot(A,vec3(.3,.5,.2));
 if(l>9.5&&l<10.5||l>14.5&&l<15.5){float lf=smoothstep(1.,1.08,A.g/max(A.r,1e-4)),h=fract(sd*7.7),q=fract(sd*3.1);
  /* the birches' leaves are red-brown all summer: they are leaves too */if(l>14.5)lf=max(lf,smoothstep(2.3,3.3,A.r/max(A.b,1e-4)));
  if(lf>.4&&texture(uNo,u*1.7+sd*3.).r*.55+texture(uNo,u*4.6+sd).g*.45>mix(.36,.68,uBt.y))al=0.;
  vec3 c=uBt.x<0.?vec3(1.15,1.28,.42):mix(mix(vec3(1.75,1.12,.22),vec3(1.95,.80,.20),smoothstep(.25,.8,h)),vec3(1.35,.62,.30),smoothstep(.6,1.,q));
  A=mix(A,g*c*(uBt.x<0.?1.25:1.15),lf*min(1.,abs(uBt.x)*(.75+.5*q)));}
 else if(l>6.5&&l<8.5)A=mix(A,g*(l<7.5?vec3(1.62,.96,.46):vec3(1.5,1.08,.62)),uBt.z*.92);}
/* the ground: moss and grass go brown, and leaves lie on it, thicker in some places. L: the litter's own picture, n: noise */
void betwGround(vec2 p,vec3 L,vec3 a,vec3 b,float ms,float rock,inout vec3 A){
 float g=dot(A,vec3(.35,.45,.2));A=mix(A,g*vec3(1.32,1.03,.66),uBt.z*ms*.9);
 float k=uBt.w*(1.-rock)*smoothstep(.62,.38,a.b*.5+b.g*.5+(1.-uBt.w)*.12),c=texture(uNo,p*2.3).r,d=texture(uNo,p*.21).g,e=dot(L,vec3(.4,.4,.2));
 A=mix(A,e*mix(mix(vec3(1.95,1.02,.28),vec3(1.7,.68,.24),smoothstep(.40,.60,c)),vec3(1.1,.72,.45),smoothstep(.42,.62,d+(1.-uBt.x)*.2))*1.25,.72*k);}
#endif
`;
