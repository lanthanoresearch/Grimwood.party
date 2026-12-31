/* ===== The page of the paper map in the shader (owner message 352; the rest of it: 36d-map-sheet) ===== */
/* the page in the shader (30-render, material 51). u: where on the sheet; back: its back; k, sd: mapTold, mapTurn. Where it is wet it is darker and lets
   more light through, and the ink has run out into the fibres; where it dried a thin brown line stays, and the ink stays a little soft */
const MAP_GLSL = `uniform sampler2D uWsp;
vec3 mapPage(vec2 u,float back,float k,float sd,inout vec3 N,inout float R,inout float sp){
 float q=floor(max(k-1.,0.)+.5),wet=mod(q,128.)/100.,st=max(floor(q/128.)/100.,wet);vec2 px=vec2(textureSize(uPap,0)),dx=dFdx(u)*px,dy=dFdy(u)*px;float lo=max(0.,.5*log2(max(1e-6,min(dot(dx,dx),dot(dy,dy)))));
 vec3 n=texture(uNo,u*2.7).rgb,c=back>.5?vec3(.86,.80,.67)*(.90+.18*texture(uNo,u*1.3).r):texture(uPap,u,-.7).rgb;if(st<.005)return c;
 vec2 p=u-.5;float t=floor(sd*8.);if(mod(t,2.)>.5)p.x=-p.x;if(mod(floor(t*.5),2.)>.5)p.y=-p.y;if(t>3.5)p=p.yx;
 float T=texture(uWsp,p+.5).r+(n.r-.5)*.05+(texture(uNo,u*9.).g-.5)*.02,w=wet-T,o=st-T,s=smoothstep(0.,.055,w)*step(.005,wet),dp=clamp(w*2.,0.,1.)*s,od=smoothstep(0.,.03,o),bl=max(s*(.35+.65*dp),od*(.25+.3*clamp(o*2.,0.,1.)));
 if(back<.5&&bl>.01){vec2 f=(vec2(texture(uNo,u*6.1).r,texture(uNo,u*6.1+.37).g)-.5)*.013*bl;vec3 a=textureLod(uPap,u+f,lo+.4).rgb,b=textureLod(uPap,u+f*.4,lo+1.2+1.5*bl).rgb,d=textureLod(uPap,u-vec2(f.x*.6,.0035+.0045*bl),lo+1.).rgb;
  c=mix(c,mix(min(c,mix(a,vec3(1.),.12)),b,.42)*mix(vec3(1.),d,.30),.9*bl);}
 c*=mix(vec3(1.),mix(vec3(.83,.812,.78),vec3(.755,.735,.695),dp),s)*(1.-.09*wet);
 float ln=smoothstep(.0,.012,w)*smoothstep(.045,.014,w)*s*.5+(1.-s)*(smoothstep(0.,.008,o)*smoothstep(.034,.010,o)+.55*smoothstep(0.,.008,o-st*.42)*smoothstep(.03,.010,o-st*.42));
 c*=1.-vec3(.13,.19,.27)*ln-vec3(.02,.045,.09)*od*(1.-s);
 N=normalize(N+(n-.5)*(.30*wet*s+.24*st*(.4+.6*od)));R=mix(R,.55,s);sp=mix(sp,.055,s);return c;}`;
