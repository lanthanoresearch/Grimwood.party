/* GL helpers */
let gl;
/* what some graphics cards do with a sum the standard leaves open (a power of a negative number, however slightly) is hand
   back 'not a number', and one such dot goes through the glow and blacks out half the screen. So: no pow() of anything
   below nothing, squares by multiplying (P2), and badF: is this number none, or endless? (asked of its bits: a card told
   to hurry may skip isnan) */
const SAFE='float P2(float x){return x*x;}bool badF(float x){return(floatBitsToUint(x)&0x7f800000u)==0x7f800000u;}\n#define pow(a,b) pow(max(a,1e-20),b)\n';
/* progStart hands a program to the driver, progDone waits for it (30b-winter lets some frames pass between the two) */
const prog=(vs,fs,defs)=>progDone(progStart(vs,fs,defs));
function progStart(vs,fs,defs=''){const h='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;\n'+defs.split(',').filter(Boolean).map(d=>'#define '+d+'\n').join('')+SAFE;
 const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,h+s);gl.compileShader(o);gl.attachShader(p,o);p['s'+t]=o}
 ['aP','aN','aU','aE','iP','iQ','iS','aW','aI','aR'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));
 gl.linkProgram(p);return p}
function progDone(p){if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)+gl.getShaderInfoLog(p['s'+gl.VERTEX_SHADER])+gl.getShaderInfoLog(p['s'+gl.FRAGMENT_SHADER]));
 const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]={l:gl.getUniformLocation(p,a.name),t:a.type,n:a.size}}
 /* the shadow maps have units of their own (30-render LU), from the start: a program that first draws in a pass without lights read them from unit 0, where a picture lies (the hair of the first frame was refused) */
 const S0=Object.entries({uShT:3,uToT:4,uSB:7}).filter(([k])=>u[k]);if(S0.length){const c=gl.getParameter(gl.CURRENT_PROGRAM);gl.useProgram(p);for(const[k,n]of S0)gl.uniform1i(u[k].l,n);gl.useProgram(c)}
 return{p,u}}
function setU(P,o){for(const k in o){const u=P.u[k];if(!u)continue;const v=o[k];switch(u.t){
 case 0x1406:typeof v=='number'?gl.uniform1f(u.l,v):gl.uniform1fv(u.l,v);break;case 0x8B50:gl.uniform2fv(u.l,v);break;case 0x8B51:gl.uniform3fv(u.l,v);break;case 0x8B52:gl.uniform4fv(u.l,v);break;
 case 0x8B5C:gl.uniformMatrix4fv(u.l,false,v);break;case 0x1404:gl.uniform1i(u.l,v);break;default:gl.uniform1i(u.l,v.u);gl.activeTexture(gl.TEXTURE0+v.u);gl.bindTexture(v.t||gl.TEXTURE_2D,v.x)}}}
const T=(x,u,t)=>({x,u,t});
function tex2(w,h,ifmt,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,o.mips||1,ifmt,w,h);const f=o.near?gl.NEAREST:gl.LINEAR,c=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mips?gl.LINEAR_MIPMAP_LINEAR:f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,c);
 if(o.cmp){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)}return t}
function fbo(cols,dep){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);cols.forEach((c,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,c,0));
 if(dep)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dep,0);if(cols.length>1)gl.drawBuffers(cols.map((_,i)=>gl.COLOR_ATTACHMENT0+i));if(!cols.length){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}return f}
let emptyVAO;const FSV='out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}';
function fsq(P,u){gl.useProgram(P.p);setU(P,u);gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3)}

/* Every texture is painted at load: leaves, needles and twigs on canvas, bark/rock/soil in shaders, then normal-mapped on the GPU */
const L={PINE:0,OAK:1,ROCK:2,LITTER:3,MOSS:4,DIRT:5,FROND:6,FERN:7,GRASS:8,TWIG:9,BUSH:10,RINGS:11,RUST:12,PLANK:13,BIRCH:14,MAPLE:15,DEAD:16,GRAVEL:17,STONE:18,PAINT:19,CRAG:20,CORN:21,N:22};
const GLN=`
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
vec2 h2(vec2 p){return vec2(h1(p+3.7),h1(p.yx+91.3));}
float pn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+vec2(1,1),per)),f.x),f.y);}
float pna(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+vec2(1,1),per)),f.x),f.y);}
/* fbm with separate periods in u and v: fibres, grain */
float pa(vec2 u,vec2 per,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*pna(u*per+float(i)*17.,per);per*=2.;a*=.5;}return s;}
float pf(vec2 u,float per,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*pn(u*per+float(i)*17.,per);per*=2.;a*=.5;}return s;}
vec3 vor(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,per);vec2 r=g+.15+.7*h2(c)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h1(c+7.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}`;
function cv(S){const c=document.createElement('canvas');c.width=c.height=S;return[c,c.getContext('2d',{willReadFrequently:false})]}
function leafPath(g,l,w,k){g.beginPath();g.moveTo(0,0);if(k==0){g.bezierCurveTo(l*.25,-w,l*.7,-w*.9,l,0);g.bezierCurveTo(l*.7,w*.9,l*.25,w,0,0)}
 else{const n=4;for(let s=-1;s<=1;s+=2){const a=s<0?0:1;for(let i=0;i<n;i++){const t=s<0?i/n:1-i/n,t2=s<0?(i+.55)/n:1-(i+.45)/n,t3=s<0?(i+1)/n:1-(i+1)/n;const b=sin(min(1,t2*1.1)*PI)*w*1.5+w*.15;g.quadraticCurveTo(l*t2,s*b*1.25,l*(t2+.06),s*b*.7);g.lineTo(l*t3,s*w*.22*(t3<.98&&t3>.02?1:0))}}}g.closePath()}
function paintLitter(S){const[a,A]=cv(S),[h,H]=cv(S),r=rng(77),k=S/1024;H.fillStyle='#000';H.fillRect(0,0,S,S);
 const put=(x,y,R,f)=>{for(const dx of[0,-S,S])for(const dy of[0,-S,S]){if(x+dx<-R||x+dx>S+R||y+dy<-R||y+dy>S+R)continue;for(const g of[A,H]){g.save();g.translate(x+dx,y+dy);f(g,g===H);g.restore()}}};
 const needles=n=>{for(let i=0;i<n;i++){const x=r()*S,y=r()*S,t=r()*TAU,l=(16+r()*26)*k,c=r(),b=r()*.5+.5;put(x,y,l,(g,ht)=>{g.rotate(t);g.lineWidth=1.5*k;g.strokeStyle=ht?`rgba(255,255,255,${.25+.3*b})`:`rgb(${70+70*b|0},${42+38*b|0},${20+14*c|0})`;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.5,(c-.5)*9*k,l,0);g.stroke()})}};
 needles(2600);
 for(let i=0;i<620;i++){const x=r()*S,y=r()*S,t=r()*TAU,l=(38+r()*52)*k,w=l*(.2+r()*.16),kd=r()<.45?1:0,c=r(),b=.45+.55*r(),z=.3+.6*i/620,sk=.6+.4*r();
  const col=c<.35?[120,74,34]:c<.6?[92,54,28]:c<.8?[138,98,48]:c<.93?[70,52,36]:[128,52,24];
  put(x,y,l*1.3,(g,ht)=>{g.rotate(t);g.scale(1,sk);if(!ht){g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=7*k;g.shadowOffsetX=3*k;g.shadowOffsetY=3*k}
   leafPath(g,l,w,kd);const q=g.createLinearGradient(0,-w,0,w);const f=(m)=>ht?`rgb(${255*z*m|0},${255*z*m|0},${255*z*m|0})`:`rgb(${col.map(v=>v*b*m|0).join()})`;
   q.addColorStop(0,f(1.05));q.addColorStop(.48,f(.72));q.addColorStop(.52,f(.6));q.addColorStop(1,f(.95));g.fillStyle=q;g.fill();g.shadowColor='transparent';
   g.strokeStyle=ht?'rgba(255,255,255,.35)':'rgba(30,16,8,.5)';g.lineWidth=1.6*k;g.beginPath();g.moveTo(-l*.15,0);g.lineTo(l*.95,0);g.stroke();g.lineWidth=.8*k;g.beginPath();for(let j=1;j<6;j++){const u=l*j/7;g.moveTo(u,0);g.lineTo(u+l*.14,-w*.6);g.moveTo(u,0);g.lineTo(u+l*.14,w*.6)}g.stroke()})}
 needles(900);
 for(let i=0;i<34;i++){const x=r()*S,y=r()*S,t=r()*TAU,l=(70+r()*150)*k,w=(3+r()*5)*k,c=r();put(x,y,l,(g,ht)=>{g.rotate(t);if(!ht){g.shadowColor='#000';g.shadowBlur=8*k;g.shadowOffsetY=4*k}const q=g.createLinearGradient(0,-w,0,w);q.addColorStop(0,ht?'#bbb':'rgb(50,38,28)');q.addColorStop(.4,ht?'#fff':`rgb(${104+30*c|0},${84+20*c|0},62)`);q.addColorStop(1,ht?'#777':'rgb(36,26,18)');g.strokeStyle=q;g.lineCap='round';g.lineWidth=w;g.beginPath();g.moveTo(0,0);g.lineTo(l*.5,(c-.5)*16*k);g.lineTo(l,0);g.stroke();g.lineWidth=w*.5;g.beginPath();g.moveTo(l*.5,(c-.5)*16*k);g.lineTo(l*.72,-l*.16);g.stroke()})}
 return[a,h]}
function paintFrond(S){const[a,g]=cv(S),r=rng(5),k=S/1024;g.lineCap='round';
 const twig=(x,y,t,l,d)=>{const n=l/(5*k)|0;for(let i=0;i<n;i++){const u=i/n,px=x+sin(t)*l*u,py=y-cos(t)*l*u,nl=(34-12*u)*k*(.7+.5*r());for(const s of[-1,1]){const q=t+s*(.75+.35*r())*(1-u*.35),b=.45+.75*r();g.strokeStyle=`rgb(${30*b+14*u|0},${62*b+20*u|0},${34*b|0})`;g.lineWidth=(1.9+r()*1.1)*k;g.beginPath();g.moveTo(px,py);g.lineTo(px+sin(q)*nl,py-cos(q)*nl);g.stroke()}}
  g.strokeStyle='rgb(58,40,26)';g.lineWidth=(d?3.5:8)*k;g.beginPath();g.moveTo(x,y);g.lineTo(x+sin(t)*l*.96,y-cos(t)*l*.96);g.stroke()};
 for(let i=0;i<17;i++){const u=i/17,y=S-(40*k+u*S*.82),l=S*(.43-.3*u)*(.8+.3*r())*(i<2?.6:1);for(const s of[-1,1])twig(S/2,y+(s>0?14*k:0),s*(1.0-.25*u+.15*(r()-.5)),l,1)}
 twig(S/2,S,0,S*.95,0);return[a]}
function paintFern(S){const[a,g]=cv(S),r=rng(9),k=S/1024;g.lineCap='round';const n=25;
 for(let i=0;i<n;i++){const u=i/n,y=S-(70*k+u*S*.9),l=S*.47*pow(sin(PI*min(1,.2+u*.8)),.8)*(1-u*.35)*(.92+.16*r());for(const s of[-1,1]){const an=.30+.35*u+(r()-.5)*.08;g.save();g.translate(S/2,y);if(s<0)g.scale(-1,1);g.rotate(-an);const m=max(5,l/(15*k)|0),b=.5+.6*r(),dry=r()<.12;
  for(let j=0;j<m;j++){const v=j/m,x=l*v,w=(27*(1-v*.85)*(1-u*.45)+3)*k,c=b*(.8+.4*r());for(const z of[-1,1]){g.save();g.translate(x,0);g.rotate(z*(1.05-.35*v));g.fillStyle=dry?`rgb(${92*c|0},${70*c|0},${34*c|0})`:`rgb(${40*c|0},${66*c|0},${27*c|0})`;g.beginPath();g.moveTo(0,-3.4*k);g.quadraticCurveTo(w*.7,-5.2*k,w*1.15,0);g.quadraticCurveTo(w*.6,5*k,0,3.4*k);g.fill();g.restore()}}
  g.strokeStyle=dry?'rgb(80,62,34)':'rgb(58,70,30)';g.lineWidth=2.6*k;g.beginPath();g.moveTo(0,0);g.lineTo(l,0);g.stroke();g.restore()}}
 g.strokeStyle='rgb(74,60,32)';g.lineWidth=8*k;g.beginPath();g.moveTo(S/2,S);g.lineTo(S/2,S*.04);g.stroke();return[a]}
function paintGrass(S){const[a,g]=cv(S),r=rng(13),k=S/1024;for(let i=0;i<110;i++){const x=S*(.12+.76*r()),h=S*(.35+.6*r()),b=.5+.6*r(),lean=(r()-.5)*S*.42,w=(7+r()*9)*k,dry=r()<.45;const q=g.createLinearGradient(0,S,0,S-h);const c=dry?[112,94,52]:[50,74,30];q.addColorStop(0,`rgb(${c.map(v=>v*b*.4|0)})`);q.addColorStop(1,`rgb(${c.map(v=>min(255,v*b*1.15)|0)})`);g.fillStyle=q;g.beginPath();g.moveTo(x-w,S);g.quadraticCurveTo(x-w*.6+lean*.2,S-h*.6,x+lean,S-h);g.quadraticCurveTo(x+w*.9+lean*.2,S-h*.55,x+w,S);g.fill()}return[a]}
function paintTwig(S){const[a,g]=cv(S),r=rng(21),k=S/1024;g.lineCap='round';const br=(x,y,t,l,w,d)=>{let n=5;for(let i=0;i<n;i++){const X=x+sin(t)*l/n,Y=y-cos(t)*l/n,b=.6+.5*r();g.strokeStyle=`rgb(${74*b|0},${60*b|0},${48*b|0})`;g.lineWidth=max(1.4*k,w*(1-i/n*.5));g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=X;y=Y;t+=(r()-.5)*.35;if(d<4&&i>0)br(x,y,t+(r()<.5?-1:1)*(.45+.5*r()),l*(.5+.2*r()),w*.5,d+1)}};br(S/2,S,0,S*.85,15*k,0);return[a]}
function paintBush(S){const[a,g]=cv(S),r=rng(31),k=S/1024;g.lineCap='round';const tip=[];const br=(x,y,t,l,w,d)=>{for(let i=0;i<4;i++){const X=x+sin(t)*l/4,Y=y-cos(t)*l/4;g.strokeStyle='rgb(58,44,32)';g.lineWidth=max(2*k,w);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=X;y=Y;t+=(r()-.5)*.4;tip.push([x,y,t]);if(d<3)br(x,y,t+(i%2?1:-1)*(.5+.4*r()),l*.6,w*.6,d+1)}};br(S/2,S,0,S*.7,11*k,0);
 for(const[x,y,t]of tip){if(y>S*.95)continue;for(let j=0;j<2;j++){const b=.5+.6*r();g.save();g.translate(x,y);g.rotate(t-PI/2+(j?1:-1)*(.6+r()*.6));const l=(46+30*r())*k;leafPath(g,l,l*.34,0);g.fillStyle=r()<.2?`rgb(${104*b|0},${72*b|0},${32*b|0})`:`rgb(${44*b|0},${66*b|0},${32*b|0})`;g.fill();g.strokeStyle='rgba(120,130,80,.35)';g.lineWidth=1.5*k;g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()}}return[a]}
function paintMaple(S){const[a,g]=cv(S),r=rng(57),k=S/1024;g.lineCap='round';const tip=[];const br=(x,y,t,l,w,d)=>{for(let i=0;i<4;i++){const X=x+sin(t)*l/4,Y=y-cos(t)*l/4;g.strokeStyle='rgb(52,42,34)';g.lineWidth=max(2*k,w);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=clamp(X,S*.08,S*.92);y=clamp(Y,S*.06,S);t+=(r()-.5)*.35;tip.push([x,y,t]);if(d<3)br(x,y,t+(i%2?1:-1)*(.45+.45*r()),l*.6,w*.6,d+1)}};br(S/2,S,0,S*.72,10*k,0);
 for(const[x,y,t]of tip){if(y>S*.93)continue;for(let j=0;j<2;j++){const b=.5+.6*r(),c=r();g.save();g.translate(x,y);g.rotate(t-PI/2+(j?1:-1)*(.5+r()*.8));const l=(42+26*r())*k;leafPath(g,l,l*.42,1);const C=c<.4?[120,62,22]:c<.7?[96,44,20]:c<.88?[128,92,30]:[70,64,30];g.fillStyle=`rgb(${C.map(v=>v*b|0)})`;g.fill();g.strokeStyle='rgba(40,20,10,.4)';g.lineWidth=1.6*k;g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()}}return[a]}
let TA,TN,TNoise,ANI;
async function bakeTextures(S,tick){
 const src=tex2(S,S,gl.RGBA16F,{rep:1}),sf=fbo([src]);const mips=floor(Math.log2(S))+1;
 const arr=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,mips,gl.RGBA8,S,S,L.N+GEARL/* (the held things' own: 02d) */);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(ANI)gl.texParameterf(gl.TEXTURE_2D_ARRAY,ANI.TEXTURE_MAX_ANISOTROPY_EXT,4);return t};
 TA=arr();TN=arr();
 const P1=prog(FSV,`in vec2 v;out vec4 o;uniform int uL;uniform sampler2D uC,uH;uniform vec3 uAvg;${GLN}
 void main(){vec2 u=v;vec3 c=vec3(.5);float h=.5;float f1=pf(u,8.,6),f2=pf(u+.37,24.,5),f3=pf(u+.71,90.,3);
 if(uL==0){vec2 w=u+vec2(pf(u,6.,4)-.5,pf(u+.3,4.,4)-.5)*vec2(.09,.16);vec3 a=vor(w*vec2(7,3),vec2(7,3));vec3 b=vor(w*vec2(18,9)+3.,vec2(18,9));float e=smoothstep(.02,.34,a.y-a.x),e2=smoothstep(0.,.22,b.y-b.x);
  float fl=pf(u*vec2(1,1),40.,4);h=e*(.62+.3*a.z*e2+.12*e2)+fl*.18*e;c=mix(vec3(.055,.034,.024),mix(vec3(.27,.165,.11),vec3(.33,.27,.225),a.z*.6+fl*.5),e*(.45+.55*e2));c*=.55+.9*fl;c=mix(c,vec3(.22,.24,.19),smoothstep(.56,.7,f1)*.4*e);}
 else if(uL==1){vec2 w=u+vec2(pf(u,5.,5)-.5)*vec2(.12,.05);float r=1.-abs(2.*pf(w*vec2(1,.25)*1.,1.*16.,4)-1.)*2.2;vec3 a=vor(w*vec2(14,3),vec2(14,3));float e=smoothstep(.0,.3,a.y-a.x);h=clamp(e*.75+.25*r*e+f3*.12,0.,1.);c=mix(vec3(.04,.034,.03),mix(vec3(.2,.17,.145),vec3(.3,.275,.25),f2),h);c=mix(c,vec3(.3,.33,.28),smoothstep(.53,.66,pf(u+.5,10.,5))*.55*e);}
 else if(uL==2){vec2 w=u+(pf(u,4.,5)-.5)*.2;vec3 a=vor(w*5.,vec2(5));vec3 b=vor(w*13.+2.,vec2(13));float cr=smoothstep(0.,.07,a.y-a.x)*.6+.4;float cb=smoothstep(0.,.1,b.y-b.x)*.35+.65;h=(f1*.8+f2*.4+a.z*.25)*cr*cb;c=mix(vec3(.13,.13,.135),vec3(.36,.345,.32),h*.9);c*=.75+.5*f3;float li=smoothstep(.55,.62,pf(u+.2,14.,5));c=mix(c,vec3(.42,.43,.36),li*.5);c=mix(c,vec3(.3,.22,.12),smoothstep(.6,.7,pf(u+.8,9.,4))*.3);}
 else if(uL==5||uL==3){vec3 a=vor(u*22.,vec2(22));float st=smoothstep(.42,.2,a.x)*step(.86,a.z);h=f1*.35+f2*.3+f3*.2+st*.35;c=mix(vec3(.045,.032,.022),vec3(.16,.115,.078),f2*.8+f1*.3);c*=.6+.8*f3;c=mix(c,vec3(.2,.19,.175)*(.6+a.z*.5),st*.8);h*=.6;
  if(uL==3){vec4 q=texture(uC,u);float hh=texture(uH,u).r;vec3 lc=q.a>.01?pow(q.rgb,vec3(2.2)):c;lc*=.7+.6*f3;c=mix(c,lc,q.a);h=mix(h*.35,.2+hh*.65+f3*.06,q.a);}}
 else if(uL==4){vec2 w=u+(vec2(pf(u,20.,4),pf(u+.5,20.,4))-.5)*.05;vec3 b=vor(w*110.,vec2(110));float m=(1.-b.x)*.30+pf(w,150.,3)*.5+f2*.25;float cl=f1;h=m*.55+cl*.6+f3*.15;c=mix(vec3(.022,.032,.012),mix(vec3(.070,.105,.034),vec3(.115,.118,.050),f2),clamp(m*m*1.3,0.,1.));c*=.5+.9*cl+.3*f3;c=mix(c,vec3(.1,.07,.045),smoothstep(.56,.66,pf(u+.6,12.,5))*.6);}
 else if(uL==11){vec2 q=u-.5;float r=length(q)*(1.+.14*(pf(u,3.,4)-.5));float g=.5+.5*sin(r*190.+f1*6.);h=.5+.2*g-.4*smoothstep(.02,0.,abs(fract(atan(q.y,q.x)*1.1+f1*.2)-.5)*r);c=mix(vec3(.22,.14,.075),vec3(.42,.3,.17),g*.6+f2*.4);c*=mix(1.,.3,smoothstep(.4,.49,r));c*=.6+.5*f1;}
 else if(uL==12){float rs=smoothstep(.47,.6,f1*.75+f2*.3);float sc=smoothstep(.55,.75,pf(u*vec2(1,1)+.15,12.,5));h=.5-.25*rs+.12*f3*rs;c=mix(vec3(.10,.17,.17)*(.8+.4*f1),mix(vec3(.12,.045,.02),vec3(.30,.13,.05),f3),rs);c=mix(c,vec3(.10,.08,.06),sc*.6);}
 else if(uL==13){float b=u.x*6.,id=floor(b);float e=min(fract(b),1.-fract(b));float g=pf(vec2(u.x*1.+id*.13,u.y*.12+id*.37),48.,4),g2=pf(vec2(u.x+id*.2,u.y*.25),16.,4);float k=smoothstep(0.,.05,e);h=k*(.5+.4*g)+.1*g2;c=mix(vec3(.09,.07,.055),vec3(.27,.235,.2),g*.7+g2*.35+.12*h1(vec2(id,3.)))*k;c*=.55+.7*f1;float nl=length((fract(vec2(b,u.y*3.))-vec2(.5,.5))*vec2(.17,.33));c=mix(c,vec3(.05,.025,.015),smoothstep(.012,.006,nl));}
 else if(uL==14){vec2 w=u+vec2(pf(u,5.,4)-.5)*.03;float pl=pf(w*vec2(1,1),7.,5);c=mix(vec3(.50,.47,.42),vec3(.72,.69,.63),pl)*(.75+.4*f3);float ln=0.;vec3 q=vor(w*vec2(5.,26.),vec2(5,26));ln=smoothstep(.30,.12,abs(fract(w.y*26.)-.5)*1.6+q.x*.35)*step(.5,q.z);vec3 k=vor(w*vec2(3.,4.)+1.,vec2(3,4));float kn=smoothstep(.30,.12,k.x)*step(.62,k.z);h=.6+.2*pl-.3*ln-.45*kn;c=mix(c,vec3(.05,.042,.036),max(ln*.85,kn));c=mix(c,vec3(.42,.24,.13),smoothstep(.6,.72,pf(w+.4,6.,4))*.35);}
 else if(uL==16){/* weathered dead wood: silver fibres, long cracks, scraps of bark and lichen */
  vec2 w=u+vec2(pa(u,vec2(3.,1.),3)-.5,0.)*.05;float fib=pa(w,vec2(96.,3.),4),fib2=pa(w+.4,vec2(220.,6.),3);
  float crk=smoothstep(.045,.0,abs(pa(w+.3,vec2(14.,1.),3)-.5))*smoothstep(.35,.6,pf(u+.1,3.,3));
  float bk=smoothstep(.56,.62,pf(u+.2,4.,5)+f3*.08);vec3 kn=vor(w*vec2(3.,2.),vec2(3,2));float knot=smoothstep(.16,.04,kn.x)*step(.7,kn.z);
  h=.5+.22*fib+.1*fib2-.5*crk-.25*knot;c=mix(vec3(.25,.24,.22),vec3(.47,.45,.41),fib*.8+fib2*.35)*(.72+.45*f2);c*=1.-.8*crk;c=mix(c,vec3(.12,.09,.07),knot*.8);
  c=mix(c,vec3(.075,.058,.045)*(.6+.8*f3),bk);h=mix(h,.65+.25*f3,bk);c=mix(c,vec3(.34,.37,.29),smoothstep(.62,.72,pf(u+.9,9.,5))*.45*(1.-bk));}
 else if(uL==17){/* packed gravel and dirt: two sizes of stone pressed into the track */
  vec2 w=u+(vec2(f1,f2)-.5)*.035;vec3 a=vor(w*30.,vec2(30)),b=vor(w*74.+5.,vec2(74));
  float p1=smoothstep(.4,.24,a.x+(f3-.5)*.12)*step(.62,a.z),p2=smoothstep(.4,.2,b.x+(f1-.5)*.15)*step(.5,b.z)*smoothstep(.3,.6,f2);
  vec3 dt=mix(vec3(.075,.062,.05),vec3(.16,.135,.11),f2*.8+f1*.3)*(.6+.55*f3);float tn=fract(a.z*7.),tn2=fract(b.z*5.);
  vec3 pc=mix(vec3(.13,.125,.12),vec3(.27,.255,.235),tn)*(.65+.45*f3),pc2=mix(vec3(.1,.095,.085),vec3(.22,.2,.18),tn2);
  c=mix(dt,pc2,p2*.75);c=mix(c,pc,p1*.9);c*=.85+.3*smoothstep(.0,.3,a.x);h=.25+.25*f2+p1*(.5-a.x*.6)+p2*(.3-b.x*.4);}
 else if(uL==18){/* dressed stone blocks in mortar */
  vec2 q=u*vec2(4.,8.);q.x+=step(1.,mod(floor(q.y),2.))*.5;vec2 id=floor(q),fq=fract(q);float e=min(min(fq.x,1.-fq.x)*.5,min(fq.y,1.-fq.y));
  float m=smoothstep(.025,.07,e+(f2-.5)*.05);float rn=h1(mod(id,vec2(4,8))+3.);c=mix(vec3(.10,.095,.09),mix(vec3(.27,.26,.245),vec3(.43,.41,.38),rn)*(.7+.5*f2),m);
  c=mix(c,vec3(.24,.28,.2),smoothstep(.58,.7,pf(u+.4,6.,5))*.5*m);c*=.85+.3*f3;h=m*(.55+.25*f2+.1*smoothstep(0.,.2,e))+.08*f3;}
 else if(uL==20){/* broken rock of the rim (21b, 21c): flat plates that lie in beds, each snapped off at its own level, chipped along the breaks */
  vec2 w=u+(vec2(pf(u,3.,4),pf(u+.4,3.,4))-.5)*.16+(vec2(f2,pf(u+.8,24.,5))-.5)*.035;vec3 a=vor(w*vec2(3.,6.),vec2(3,6)),b=vor(w*vec2(7.,15.)+3.,vec2(7,15)),d=vor(w*vec2(19.,34.)+7.,vec2(19,34));
  float br=smoothstep(.0,.05+.10*f2,a.y-a.x),cn=smoothstep(.62,.30,b.y-b.x+f3*.5)*step(.55,b.z);
  h=a.z*.42+b.z*.20*step(.35,a.z)+d.z*.07+f1*.18+f2*.16+f3*.10-(1.-br)*.10-cn*.06;
  c=mix(vec3(.105,.104,.108),vec3(.25,.24,.225),a.z*.45+f1*.35+f2*.25)*(.62+.38*b.z)*(.6+.8*f3)*mix(.6,1.,br);
  c=mix(c,vec3(.20,.145,.09),smoothstep(.56,.72,pf(u+.8,7.,5))*.40);c=mix(c,vec3(.27,.29,.23),smoothstep(.60,.68,pf(u+.2,11.,5)+f3*.06)*.45);}
 else if(uL==19){/* painted boards: faded paint flaking off grey wood */
  float b=u.x*6.,id=floor(b),e=min(fract(b),1.-fract(b));float k=smoothstep(0.,.05,e);float g=pa(vec2(u.x+id*.13,u.y),vec2(48.,3.),4);
  vec3 wd=mix(vec3(.2,.185,.165),vec3(.36,.33,.29),g);float pl=smoothstep(.5,.55,pf(u+id*.17,6.,5)*.75+f3*.35);
  vec3 pt=mix(vec3(.46,.44,.39),vec3(.38,.41,.36),h1(vec2(id,9.)))*(.82+.25*f2)*(.9+.1*g);c=mix(pt,wd,pl)*k;c*=1.-.25*smoothstep(.6,.9,f1);h=k*(.5+.12*g)+(1.-pl)*.1;}
 else{vec4 q=texture(uC,u);float a=q.a;vec3 k=pow(q.rgb,vec3(2.2));vec3 bl=pow(textureLod(uC,u,3.).rgb/max(textureLod(uC,u,3.).a,.05),vec3(2.2));c=a>.3?k:mix(uAvg,bl,step(.06,textureLod(uC,u,3.).a));o=vec4(c,a);return;}
 o=vec4(c,h);}`);
 const P2=prog(FSV,`in vec2 v;layout(location=0)out vec4 a;layout(location=1)out vec4 n;uniform sampler2D uS;uniform float uK,uF,uPx;float H(vec2 u){vec4 t=texture(uS,u);return uF>.5?dot(t.rgb,vec3(1.5,3.,1.))*t.a:t.a;}
 void main(){vec4 t=texture(uS,v);float e=uPx;float l=H(v-vec2(e,0)),r=H(v+vec2(e,0)),d=H(v-vec2(0,e)),u=H(v+vec2(0,e));vec3 N=normalize(vec3((l-r)*uK,(d-u)*uK,1.));float h=H(v),av=0.;for(int i=0;i<8;i++){float q=float(i)*.785;av+=H(v+vec2(cos(q),sin(q))*e*7.);}float ao=clamp(1.-(av/8.-h)*2.2,.25,1.);
 a=vec4(sqrt(clamp(t.rgb,0.,1.)),t.a);n=vec4(N.xy*.5+.5,h,uF>.5?1.:ao);}`);
 const blank=tex2(1,1,gl.RGBA8),f2=gl.createFramebuffer();
 const up=(c)=>{const m=floor(Math.log2(c.width))+1,t=tex2(c.width,c.width,gl.RGBA8,{mips:m,rep:1});gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);return t};
 const paint={3:paintLitter,6:paintFrond,7:paintFern,8:paintGrass,9:paintTwig,10:paintBush,15:paintMaple,21:paintCorn},avg={6:[.012,.03,.012],7:[.03,.07,.012],8:[.08,.08,.025],9:[.05,.035,.025],10:[.02,.04,.012],15:[.09,.035,.01],21:[.13,.085,.03]};
 const K={0:5,1:5,2:4.5,3:3.4,4:2.1,5:4,6:5,7:4,8:3,9:5,10:5,11:2,12:2,13:4,14:2.4,15:5,16:4.5,17:3.6,18:3,19:3,20:5.5,21:4};
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
 for(let i=0;i<L.N;i++){let c=blank,h=blank;if(paint[i]){const r=paint[i](S);c=up(r[0]);if(r[1])h=up(r[1])}
  gl.viewport(0,0,S,S);gl.bindFramebuffer(gl.FRAMEBUFFER,sf);fsq(P1,{uL:i,uC:T(c,0),uH:T(h,1),uAvg:avg[i]||[0,0,0]});
  gl.bindFramebuffer(gl.FRAMEBUFFER,f2);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,TA,0,i);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,TN,0,i);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  fsq(P2,{uS:T(src,0),uK:K[i]*S/1024*1.1,uF:i>=6&&i<=10||i==15||i==21?1:0,uPx:1/S});if(c!==blank)gl.deleteTexture(c);if(h!==blank)gl.deleteTexture(h);await tick('Painting bark, leaves and stone',i/L.N)}
 for(const t of[TA,TN]){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)}
 TNoise=tex2(256,256,gl.RGBA8,{mips:9,rep:1});gl.bindFramebuffer(gl.FRAMEBUFFER,fbo([TNoise]));gl.viewport(0,0,256,256);
 fsq(prog(FSV,`in vec2 v;out vec4 o;${GLN}void main(){o=vec4(pf(v,4.,6),pf(v+.3,8.,5),pf(v+.6,16.,4),h1(gl_FragCoord.xy));}`),{});gl.bindTexture(gl.TEXTURE_2D,TNoise);gl.generateMipmap(gl.TEXTURE_2D);
 gl.deleteTexture(src);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}

