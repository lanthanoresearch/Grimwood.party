
const {sin,cos,abs,min,max,sqrt,PI,floor,atan2,exp,hypot,random,pow,acos,asin,tan,round,ceil}=Math;
const TAU=PI*2,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const damp=(a,b,k,dt)=>lerp(a,b,1-exp(-k*dt)),frac=x=>x-floor(x);
const wrapA=a=>{a=(a+PI)%TAU;return a<0?a+PI:a-PI},dampA=(a,b,k,dt)=>a+wrapA(b-a)*(1-exp(-k*dt));
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const madd=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>hypot(a[0],a[1],a[2]);
const norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const dist2=(a,b)=>hypot(a[0]-b[0],a[2]-b[2]);
function rng(s){s=s>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* mat3 column-major */
function rotYXZ(y,p,r){const a=sin(y),b=cos(y),c=sin(p),d=cos(p),e=sin(r),f=cos(r);
 return[b*f+a*c*e,d*e,-a*f+b*c*e, -b*e+a*c*f,d*f,a*e+b*c*f, a*d,-c,b*d]}
const m3v=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
const m3t=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
const m3m=(a,b)=>[...m3v(a,[b[0],b[1],b[2]]),...m3v(a,[b[3],b[4],b[5]]),...m3v(a,[b[6],b[7],b[8]])];
/* columns x,y,z with y=dir exactly, z as close to hint as possible */
function basis(dir,hint){const y=norm(dir);let x=cross(y,hint);const l=len(x);x=l>1e-4?mul(x,1/l):norm(cross(y,[.3,.1,.9]));const z=cross(x,y);return[...x,...y,...z]}
function m3q(m){const t=m[0]+m[4]+m[8];let s,q;if(t>0){s=sqrt(t+1)*2;q=[(m[5]-m[7])/s,(m[6]-m[2])/s,(m[1]-m[3])/s,s/4]}
 else if(m[0]>m[4]&&m[0]>m[8]){s=sqrt(1+m[0]-m[4]-m[8])*2;q=[s/4,(m[3]+m[1])/s,(m[6]+m[2])/s,(m[5]-m[7])/s]}
 else if(m[4]>m[8]){s=sqrt(1+m[4]-m[0]-m[8])*2;q=[(m[3]+m[1])/s,s/4,(m[7]+m[5])/s,(m[6]-m[2])/s]}
 else{s=sqrt(1+m[8]-m[0]-m[4])*2;q=[(m[6]+m[2])/s,(m[7]+m[5])/s,s/4,(m[1]-m[3])/s]}return q}
const M4={
 persp(hx,hy,n,f){const o=new Float32Array(16);o[0]=1/hx;o[5]=1/hy;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o},
 ortho(w,h,n,f){const o=new Float32Array(16);o[0]=1/w;o[5]=1/h;o[10]=2/(n-f);o[14]=(f+n)/(n-f);o[15]=1;return o},
 look(e,t,u){const z=norm(sub(e,t)),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])},
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
 inv(m){const inv=new Float64Array(16),o=new Float32Array(16);const a=m;
  const b00=a[0]*a[5]-a[1]*a[4],b01=a[0]*a[6]-a[2]*a[4],b02=a[0]*a[7]-a[3]*a[4],b03=a[1]*a[6]-a[2]*a[5],b04=a[1]*a[7]-a[3]*a[5],b05=a[2]*a[7]-a[3]*a[6],
  b06=a[8]*a[13]-a[9]*a[12],b07=a[8]*a[14]-a[10]*a[12],b08=a[8]*a[15]-a[11]*a[12],b09=a[9]*a[14]-a[10]*a[13],b10=a[9]*a[15]-a[11]*a[13],b11=a[10]*a[15]-a[11]*a[14];
  let d=1/(b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
  o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d;o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d;o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d;o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;
  o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d;o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d;o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d;o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;
  o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d;o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d;o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d;o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;
  o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d;o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d;o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d;o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d;return o},
 planes(m){const p=[];for(const[i,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const q=[m[3]+s*m[i],m[7]+s*m[4+i],m[11]+s*m[8+i],m[15]+s*m[12+i]],l=hypot(q[0],q[1],q[2]);p.push(q[0]/l,q[1]/l,q[2]/l,q[3]/l)}return p}};
const inFr=(p,x,y,z,r)=>{for(let i=0;i<24;i+=4)if(p[i]*x+p[i+1]*y+p[i+2]*z+p[i+3]<-r)return false;return true};
/* noise: reseeded per match so every game code is a different forest */
const PERM=new Uint8Array(512);let SEED=1;
function reseed(s){SEED=s;const r=rng(s),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PERM[i]=p[i&255]}
const GX=[],GZ=[];for(let i=0;i<256;i++){GX.push(cos(i/256*TAU*37));GZ.push(sin(i/256*TAU*37))}
function n2(x,z){const X=floor(x),Z=floor(z);x-=X;z-=Z;const a=X&255,b=Z&255,u=x*x*x*(x*(x*6-15)+10),v=z*z*z*(z*(z*6-15)+10);
 const g=(h,x,z)=>GX[h]*x+GZ[h]*z;const A=PERM[a]+b,B=PERM[a+1&255]+b;
 const p=g(PERM[A&511],x,z),q=g(PERM[B&511],x-1,z),r=g(PERM[A+1&511],x,z-1),s=g(PERM[B+1&511],x-1,z-1);
 const l=p+(q-p)*u,m=r+(s-r)*u;return(l+(m-l)*v)*1.5}
function hsh(x,z,k=0){let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^Math.imul(k+SEED|0,1274126177);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,0x85ebca6b);return((h^h>>>16)>>>0)/4294967296}
function h3(x,y,z){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,2147483647-5);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function n3(x,y,z){const X=floor(x),Y=floor(y),Z=floor(z);x-=X;y-=Y;z-=Z;const u=x*x*(3-2*x),v=y*y*(3-2*y),w=z*z*(3-2*z);
 const l=(a,b,t)=>a+(b-a)*t;return l(l(l(h3(X,Y,Z),h3(X+1,Y,Z),u),l(h3(X,Y+1,Z),h3(X+1,Y+1,Z),u),v),l(l(h3(X,Y,Z+1),h3(X+1,Y,Z+1),u),l(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),u),v),w)*2-1}
/* the last line of defence against a frozen screen. The frame loop (85-fx-camera-input) asks for the next frame before
   it runs one, so an exception thrown every frame used to stop everything after it, every frame: no drawing, no input,
   a frozen screen. Each piece of a frame (one person's or monster's step, one draw pass, the sound, the HUD) now runs
   fenced off: a piece that throws is skipped for that frame and the rest of the frame still runs and draws. Never
   silent: each distinct error is logged once with its stack (console.error) and counted in OOPS, so the bug behind it
   is seen and fixed (scripts/soak-errors.mjs and scripts/test-fenced.mjs fail on any). */
const OOPS=new Map();
function oops(k,x){const m=String(x&&x.message||x),key=k+'|'+m,o=OOPS.get(key)||OOPS.size>60&&OOPS.get('more');if(o){o.n++;return}
 OOPS.set(OOPS.size>60?'more':key,{k,n:1,at:Date.now(),msg:m,stack:String(x&&x.stack||x)});console.error('Grimwood.Party: '+k+' threw and was skipped this frame, the game goes on: '+(x&&x.stack||x))}
function fenced(k,f,a,b,c,d){try{return f(a,b,c,d)}catch(x){oops(k,x)}}
