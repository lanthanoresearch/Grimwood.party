/* Geometry: trees, rocks, logs, undergrowth, props. Vertex = pos3 nrm3 uv2 (ao,sway,layer,trans) */
class Mesh{constructor(){this.v=[];this.i=[];this.n=0}
 vt(p,n,u,v,ao=1,sw=0,l=0,tr=0){this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v,ao,sw,l,tr);return this.n++}
 tube(pts,rad,sides,layer,o={}){const R=pts.length;let prev=null,vv=0,ref=[.31,.1,.94];const base=this.n;
  /* the first tube of a tree is its trunk: keep its centreline and mean radius (root flare included) for climbing */
  if(!this.spine)this.spine={p:pts.map(q=>[...q]),r:rad.map((r,i)=>{if(!o.flare)return r;let f=0;for(let k=0;k<8;k++)f+=o.flare(i/(R-1),k/8*TAU,pts[i]);return r*f/8})};
  for(let i=0;i<R;i++){const d=norm(sub(pts[min(R-1,i+1)],pts[max(0,i-1)]));let x=norm(cross(d,ref)),z=cross(x,d);ref=z;if(i)vv+=dist(pts[i],pts[i-1]);
   for(let s=0;s<=sides;s++){const a=s/sides*TAU;let r=rad[i];if(o.flare)r*=o.flare(i/(R-1),a%TAU,pts[i]);const n=add(mul(x,cos(a)),mul(z,sin(a)));this.vt(madd(pts[i],n,r),n,s/sides*(o.ur||max(1,round(rad[0]*5))),vv*(o.vs||.45),o.ao?o.ao(i/(R-1)):1,(o.sw||0)*(o.swf?o.swf(pts[i]):1),layer)}}
  for(let i=0;i<R-1;i++)for(let s=0;s<sides;s++){const a=base+i*(sides+1)+s,b=a+sides+1;this.i.push(a,a+1,b,a+1,b+1,b)}
  if(o.cap!=null){for(const e of[0,R-1]){const d=norm(sub(pts[e],pts[e?R-2:1])),c=this.vt(pts[e],d,.5,.5,1,0,o.cap),b0=this.n;for(let s=0;s<=sides;s++){const a=s/sides*TAU,k=base+e*(sides+1)+s;this.vt(this.v.slice(k*12,k*12+3),d,.5+cos(a)*.48,.5+sin(a)*.48,1,0,o.cap)}for(let s=0;s<sides;s++)e?this.i.push(c,b0+s+1,b0+s):this.i.push(c,b0+s,b0+s+1)}}}
 /* bent card: from a along dir, width axis w, length l, droop g, segs */
 card(a,dir,w,l,hw,layer,o={}){const S=o.seg||2,b=this.n;let p=a,d=norm(dir);for(let i=0;i<=S;i++){const t=i/S;let n=norm(cross(w,d));if(n[1]<0)n=mul(n,-1);const nn=norm(add(n,o.nb||[0,.3,0]));for(const s of[-1,1])this.vt(madd(p,w,s*hw),nn,s*.5+.5,t*.99+.005,o.ao!=null?lerp(o.ao,1,t):1,(o.sw||0)*(o.sw0||0)+(o.sw||0)*t,layer,1);
   p=madd(p,d,l/S);d=norm([d[0],d[1]-(o.g||0)/S,d[2]])}for(let i=0;i<S;i++){const k=b+i*2;this.i.push(k,k+1,k+2,k+1,k+3,k+2)}}
 get floats(){return this.v}
 build(){const n=this.n,buf=new ArrayBuffer(n*28),f=new Float32Array(buf),b=new Int8Array(buf),ub=new Uint8Array(buf),v=this.v;let r=0,ymin=1e9,ymax=-1e9;for(let i=0;i<n;i++){const o=i*12,q=i*7;f[q]=v[o];f[q+1]=v[o+1];f[q+2]=v[o+2];for(let k=0;k<3;k++)b[i*28+12+k]=v[o+3+k]*127;f[q+4]=v[o+6];f[q+5]=v[o+7];ub[i*28+24]=clamp(v[o+8])*255;ub[i*28+25]=clamp(v[o+9])*255;ub[i*28+26]=v[o+10];ub[i*28+27]=v[o+11]*255;r=max(r,hypot(v[o],v[o+2]));ymin=min(ymin,v[o+1]);ymax=max(ymax,v[o+1])}
  const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,28,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,28,16);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,28,24);
  for(let k=4;k<7;k++){gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1)}
  const big=n>65535,ia=big?new Uint32Array(this.i):new Uint16Array(this.i);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ia,gl.STATIC_DRAW);gl.bindVertexArray(null);
  return{va,n:ia.length,t:big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,r,ymin,ymax,cpu:window.__T?{v,i:this.i,n}:0}}}
const trunkR=(h,H,r0)=>r0*pow(max(0,1-h/H),.75)*(1+.0)+.015;
function conifer(seed,lod,o){const r=rng(seed),m=new Mesh(),H=o.H,r0=o.r;const bx=(r()-.5)*.6,bz=(r()-.5)*.6,ph=r()*9,cx=h=>[bx*sin(h/H*2.4),h,bz*sin(h/H*2.1)];
 const N=lod?6:16,pts=[],rad=[];for(let i=0;i<=N;i++){const t=pow(i/N,1.5),h=-.6+t*(H+.6);pts.push(cx(h));rad.push(trunkR(max(0,h),H,r0))}
 m.tube(pts,rad,lod?6:14,L.PINE,{ur:3,vs:.42,flare:(t,a,p)=>1+exp(-max(0,p[1])*1.7)*(.55+.5*max(0,sin(a*5+ph))*1.2)+(lod?0:.05*sin(a*3+p[1]*.7)),ao:t=>1});
 let h=H*o.lo,k=0;const step=(lod?o.s1||1.15:.60)*o.st;
 while(h<H*.975){const t=(h/H-o.lo)/(1-o.lo),n=lod?o.n1||5:6+(r()*3|0),L0=o.w*pow(1-t,.75)*(t<.12?.6+t*3.2:1)+.35;const a0=r()*TAU;
  for(let i=0;i<n;i++){const a=a0+i/n*TAU+(r()-.5)*.6,l=L0*(.75+.45*r()),up=lerp(o.a0,.75,t*t)+(r()-.5)*.2,d=norm([cos(a),up,sin(a)]),p=cx(h+(r()-.5)*step*.6),side=norm([-sin(a),0,cos(a)]);
   if(!lod){const q=[p];let e=d,c=p;for(let j=0;j<3;j++){c=madd(c,e,l*.28);e=norm([e[0],e[1]-.14,e[2]]);q.push(c)}m.tube(q,[.028+l*.012,.024+l*.008,.014,.006],3,L.PINE,{ur:1,sw:.3})}
   const sk=.35+.3*r(),hw=l*.42*(lod?1.3:1),nb=[cos(a)*.6,.8,sin(a)*.6],ao=.35+.3*t;
   if(!lod&&l>.9){for(const q of[-1,1]){const dd=norm(add(d,mul(side,q*.85)));m.card(madd(p,d,l*(.22+.12*r())),dd,norm(add(cross(dd,[0,1,0]),[0,sk*q*.6,0])),l*.62,hw*.78,L.FROND,{seg:2,g:.4,sw:.8,sw0:.3,nb,ao:ao*.9})}}
   m.card(madd(p,d,l*.1),d,norm(add(side,[0,sk,0])),l*1.02,hw,L.FROND,{seg:lod?1:3,g:.42,sw:.8,sw0:.25,nb,ao});
   if(!lod||i%2)m.card(madd(p,d,l*.18),norm(add(d,[0,-.12,0])),norm(add(side,[0,-sk*1.3,0])),l*.9,hw*.9,L.FROND,{seg:lod?1:2,g:.5,sw:.8,sw0:.25,nb,ao})}
  /* the dark inside of the tree, so you cannot see straight through it */for(let i=0;i<(lod?1:2);i++){const a=r()*TAU,d=norm([cos(a),.35+r()*.5,sin(a)]),l=L0*.62;m.card(cx(h),d,norm([-sin(a),r()-.5,cos(a)]),l,l*.55,L.FROND,{seg:1,sw:.5,sw0:.15,nb:[cos(a)*.4,.6,sin(a)*.4],ao:.16+.12*t})}
  h+=step*(.8+.5*r())*(1-.45*t);k++}
 for(let i=0;i<2;i++)m.card(cx(H*.94),[0,1,0],[cos(i*1.6),0,sin(i*1.6)],H*.075,.35,L.FROND,{seg:1,sw:.8,sw0:.6});
 if(!lod){for(let i=0;i<o.stub;i++){const y=lerp(3.4,max(3.6,H*o.lo),r()),a=r()*TAU,l=.35+r()*1.3,p=cx(y),d=norm([cos(a),.05-r()*.35,sin(a)]);m.tube([p,madd(p,d,l*.55),madd(madd(p,d,l),[0,-1,0],l*.16)],[.035,.022,.004],4,L.PINE,{ur:1});if(r()<.5)m.card(madd(p,d,l*.4),d,norm([-sin(a),r()-.5,cos(a)]),l*.9,l*.35,L.TWIG,{seg:1})}}
 return m}
function bareTree(seed,lod,o){const r=rng(seed),m=new Mesh(),ph=r()*9;
 const br=(p,d,l,rd,dep)=>{const n=lod?2:dep==0?9:dep==1?5:3,pts=[p],rad=[rd*(dep?1:1)];let e=d,c=p;const kids=[];for(let i=1;i<=n;i++){const w=dep?.34:.13;e=norm([e[0]+(r()-.5)*w*2,e[1]+(r()-.5)*w+(dep?.07:.03),e[2]+(r()-.5)*w*2]);c=madd(c,e,l/n);pts.push(c);const t=i/n;rad.push(rd*(1-t*(dep==0?.62:.78)));if(dep<(lod?2:3)&&(dep?t>.25:t>.42))kids.push([c,e,rad[i],t])}
  m.tube(pts,rad,lod?(dep?3:6):[13,7,5,3][dep],dep>1&&o.dk?L.DEAD:o.bark??L.OAK,{ur:dep==0?3:1,vs:.5,sw:dep>1?.25:0,flare:dep?null:(t,a,q)=>1+exp(-max(0,q[1])*1.5)*(.6+.7*max(0,sin(a*4+ph)))+(lod?0:.07*sin(a*3+q[1]))});
  for(const[k,q,kr,t]of kids){const nn=dep==0?2:(r()<.8?1:2);for(let j=0;j<nn;j++){const a=r()*TAU,s=norm(cross(q,[cos(a),.2,sin(a)])),dd=norm(add(mul(q,.55),mul(s,.85+.3*r())));if(dep==(lod?1:2)||kr<.03)m.card(k,dd,norm(cross(dd,[r()-.5,1,r()-.5])),l*.6,l*.26,L.TWIG,{seg:1,sw:.6,sw0:.3});else br(k,dd,l*(.5+.22*r())*(dep==0?.72:1),kr*.62,dep+1)}}
  if(dep==0)for(let j=0;j<2;j++)br(c,norm(add(e,[r()-.5,.2,r()-.5])),l*.42,rad[n]*.8,1)};
 br([0,-.6,0],[0,1,0],o.H*.72,o.r,0);return m}
/* broadleaf trees: a real branching skeleton carrying clusters of leaves */
function leafTree(seed,lod,o){const r=rng(seed),m=new Mesh(),ph=r()*9,B=o.bark,LV=o.leaf;const br=(p,d,l,rd,dep)=>{const n=lod?2:dep==0?8:4,pts=[p],rad=[rd],kids=[];let e=d,c=p;for(let i=1;i<=n;i++){const w=dep?.26:o.bend||.07;e=norm([e[0]+(r()-.5)*w*2,e[1]+(r()-.5)*w+(dep?.06:.04),e[2]+(r()-.5)*w*2]);c=madd(c,e,l/n);pts.push(c);const t=i/n;rad.push(rd*(1-t*(dep==0?.6:.75)));if(dep<(lod?1:2)&&(dep?t>.2:t>o.lo))kids.push([c,e,rad[i],t])}
  m.tube(pts,rad,lod?(dep?3:6):[12,6,4][dep],B,{ur:dep==0?2:1,vs:o.vs||.4,flare:dep?null:(t,a,q)=>1+exp(-max(0,q[1])*1.8)*(.35+.4*max(0,sin(a*4+ph)))});
  for(const[k,q,kr]of kids){const nn=dep==0?(lod?2:3):2;for(let j=0;j<nn;j++){const a=r()*TAU,s=norm(cross(q,[cos(a),.2,sin(a)])),dd=norm(add(mul(q,o.up||.5),mul(s,.85+.3*r())));br(k,dd,l*(.42+.2*r())*(dep==0?.8:1),kr*.55,dep+1)}}
  if(dep>=(lod?1:1)){const q=lod?6:dep==2?7:5;for(let j=0;j<q;j++){const a=r()*TAU,dd=norm([e[0]+cos(a)*.9,e[1]+(r()-.25)*.8,e[2]+sin(a)*.9]),L_=(o.ls||1.5)*(lod?1.75:1)*(.75+.5*r()),at=pts[lod?n:min(n,1+floor(r()*n))];m.card(at,dd,norm(cross(dd,[r()-.5,1,r()-.5])),L_,L_*.48,LV,{seg:lod?1:2,g:.35,sw:.9,sw0:.35,ao:.28+.3*r(),nb:[dd[0]*.6,.7,dd[2]*.6]})}}};
 br([0,-.5,0],norm([o.ln||0,1,0]),o.H*.74,o.r,0);return m}
/* a trunk snapped off by a storm, splinters and a few dead limbs */
function snag(seed,lod,o){const r=rng(seed),m=new Mesh(),n=lod?4:11,pts=[],rad=[];let x=0,z=0;for(let i=0;i<=n;i++){const t=i/n;pts.push([x,-.6+t*(o.H+.6),z]);x+=(r()-.5)*.14;z+=(r()-.5)*.14;rad.push(o.r*(1-.42*t))}m.tube(pts,rad,lod?6:14,o.bark??L.OAK,{ur:3,vs:.4,cap:L.RINGS,flare:(t,a,p)=>1+exp(-max(0,p[1])*1.5)*(.6+.6*max(0,sin(a*5)))+(lod?0:.08*sin(a*3+p[1]*1.3))});const T_=pts[n];
 for(let i=0;i<(lod?3:8);i++){const a=i/8*TAU,R_=rad[n]*.75,h=.5+r()*1.5;m.tube([add(T_,[cos(a)*R_,-.4,sin(a)*R_]),add(T_,[cos(a)*R_*1.02,h*.5,sin(a)*R_*1.02]),add(T_,[cos(a)*R_*.9,h,sin(a)*R_*.9])],[.11,.07,.006],4,L.DEAD,{ur:1})}
 for(let i=0;i<(o.H<6?0:lod?4:10);i++){const y=3.3+r()*(o.H-3.9),a=r()*TAU,l=.6+r()*2.2,p=[pts[min(n,round(y/o.H*n))][0],y,pts[min(n,round(y/o.H*n))][2]],d=norm([cos(a),.2-r()*.5,sin(a)]);m.tube([p,madd(p,d,l*.5),madd(madd(p,d,l),[0,-1,0],l*.2)],[.07,.045,.008],lod?3:5,L.DEAD,{ur:1});if(!lod&&r()<.7)m.card(madd(p,d,l*.5),d,[-sin(a),.3,cos(a)],l,l*.4,L.TWIG,{seg:1})}return m}
/* a pine that died standing: grey trunk, whorls of bare limbs drooping, sometimes the top snapped off */
function deadPine(seed,lod,o){
 const r=rng(seed),m=new Mesh(),H=o.H,r0=o.r,ph=r()*9;const bx=(r()-.5)*.5,bz=(r()-.5)*.5,cx=h=>[bx*sin(h/H*2.4),h,bz*sin(h/H*2.1)];
 const top=H*(o.broke?.8:.985),N=lod?6:14,pts=[],rad=[];
 for(let i=0;i<=N;i++){const t=pow(i/N,1.4),h=-.6+t*(top+.6);pts.push(cx(h));rad.push(trunkR(max(0,h),H,r0))}
 m.tube(pts,rad,lod?6:12,L.DEAD,{ur:3,vs:.42,cap:L.RINGS,flare:(t,a,p)=>1+exp(-max(0,p[1])*1.7)*(.55+.5*max(0,sin(a*5+ph))*1.2)+(lod?0:.05*sin(a*3+p[1]*.7))});
 if(o.broke)for(let i=0;i<(lod?2:6);i++){const a=i/6*TAU+r(),R_=rad[N]*.8,h=.3+r()*.9,T_=pts[N];m.tube([add(T_,[cos(a)*R_,-.2,sin(a)*R_]),add(T_,[cos(a)*R_,h*.5,sin(a)*R_]),add(T_,[cos(a)*R_*.7,h,sin(a)*R_*.7])],[.05,.03,.004],4,L.DEAD,{ur:1})}
 let h=3.3;while(h<top*.97){const t=h/H,n=lod?3:4+(r()*3|0),L0=o.w*pow(1-t,.8)+.4,a0=r()*TAU;
  for(let i=0;i<n;i++){if(r()<.22)continue;const a=a0+i/n*TAU+(r()-.5)*.6,l=L0*(.6+.5*r())*(r()<.22?.35:1),d=norm([cos(a),-.2+r()*.25+t*.35,sin(a)]),p=cx(h+(r()-.5)*.3);
   const q=[p];let e=d,c=p;for(let j=0;j<3;j++){c=madd(c,e,l/3);e=norm([e[0],e[1]-.2,e[2]]);q.push(c)}
   m.tube(q,[.028+l*.016,.02+l*.01,.011,.003],lod?3:4,L.DEAD,{ur:1,sw:.08});
   if(!lod)for(let j=1;j<3;j++)if(r()<.65)m.card(q[j],norm(add(d,[0,-.3,0])),norm([-sin(a),.2,cos(a)]),l*.55,l*.24,L.TWIG,{seg:1,sw:.3})}
  h+=(lod?1.7:1.0)*(.8+.5*r())}
 return m}
/* young spruces of the undergrowth: as wide as they are dense, needles right down to the moss */
const SAPS=[{seed:131,H:19,r:.2,lo:.03,w:6.2,a0:.02,st:2.0,s1:.85,n1:6,stub:0},{seed:139,H:7,r:.085,lo:.03,w:2.5,a0:.12,st:.82,s1:.85,n1:6,stub:0}];
const TREES=[{seed:11,H:25,r:.36,lo:.42,w:3.3,a0:-.05,st:.86,stub:20,top:.6},{seed:23,H:19,r:.28,lo:.3,w:3.5,a0:-.12,st:.82,stub:8},{f:bareTree,seed:5,H:15,r:.33,dk:1,dead:1},{f:bareTree,seed:88,H:18,r:.42,dk:1,dead:1},
 {seed:41,H:34,r:.72,lo:.5,w:4.6,a0:-.18,st:1.15,stub:26},/* old giant */{seed:57,H:22,r:.24,lo:.28,w:2.0,a0:-.28,st:.8,stub:4},/* narrow fir */{seed:63,H:7,r:.10,lo:.22,w:1.7,a0:.05,st:.42,stub:2},/* young */
 {f:(s,l,o)=>leafTree(s,l,o),seed:71,H:17,r:.17,lo:.38,bark:L.BIRCH,leaf:L.MAPLE,vs:.5,up:.8,ls:1.25,bend:.05},/* birch */{f:(s,l,o)=>leafTree(s,l,o),seed:79,H:16,r:.46,lo:.28,bark:L.OAK,leaf:L.BUSH,up:.35,ls:1.9,bend:.11},/* oak */{f:(s,l,o)=>snag(s,l,o),seed:83,H:9,r:.4,dead:1},
 /* the dead: pine skeletons, tall snags, broken stumps, a bare young birch */
 {f:deadPine,seed:101,H:22,r:.34,w:2.4,dead:1},{f:(s,l,o)=>snag(s,l,o),seed:97,H:15,r:.46,bark:L.DEAD,dead:1},{f:(s,l,o)=>snag(s,l,o),seed:113,H:4.6,r:.52,dead:2},
 {f:bareTree,seed:31,H:11,r:.19,bark:L.BIRCH,dk:1,dead:1},{f:deadPine,seed:107,H:17,r:.28,w:2,broke:1,dead:1}];
/* one thick low branch, length 1 along +X */
function limbMesh(){const r=rng(91),m=new Mesh();m.tube([[-.06,-.05,0],[.2,.0,.015],[.5,.035,-.01],[.78,.02,.03],[1,.05,.01]],[.034,.028,.022,.015,.006],7,L.OAK,{ur:1,vs:1.6});for(const[x,s]of[[.35,1],[.55,-1],[.72,1]]){m.tube([[x,.02,0],[x+.12,.05,s*.12],[x+.2,.04,s*.24]],[.012,.008,.002],4,L.OAK,{ur:1});m.card([x+.1,.04,s*.1],[.6,.1,s*.8],[.3,.4,-.2],.3,.11,L.TWIG,{seg:1,sw:.4})}return m}
/* a small log cabin: door in front, one window, a bed, a table, half its roof gone */
const CABIN={w:2.7,l:3.3,h:2.4,top:3.9,door:.62};
/* which roof boards are missing (one bit a board, from the back; [left slope, right slope]): some here and there, and four in a
   row on one side. The mesh leaves them out, and the rain falls in through exactly these gaps (31b wxUnder, 31c wxRoof) */
const CABIN_ROOF={n:19,z0:-CABIN.l-.4,dz:(2*CABIN.l+.8)/19};CABIN_ROOF.gaps=(()=>{const r=rng(133),g=[0,0];for(let s=0;s<2;s++)for(let i=0;i<19;i++){if(r()<.1||s&&i>9&&i<14)g[s]|=1<<i;else{r();r();r()}}return g})();
function cabinMesh(){const r=rng(133),m=new Mesh(),C=CABIN,R_=.135,n=9;const lg=(a,b,q=R_)=>m.tube([a,mix3(a,b,.5),b],[q,q*.97,q*.95],8,L.OAK,{ur:2,vs:.5,cap:L.RINGS});
 for(let i=0;i<n;i++){const y=.12+i*.262,o=i%2?.28:.12;for(const s of[-1,1]){if(!(s<0&&i>3&&i<7))lg([s*C.w,y,-C.l-o],[s*C.w,y,C.l+o]);else{lg([s*C.w,y,-C.l-o],[s*C.w,y,-.5]);lg([s*C.w,y,.55],[s*C.w,y,C.l+o])}}lg([-C.w-o,y+.13,-C.l],[C.w+o,y+.13,-C.l]);if(i<8){lg([-C.w-o,y+.13,C.l],[-C.door-.05,y+.13,C.l]);lg([C.door+.05,y+.13,C.l],[C.w+o,y+.13,C.l])}else lg([-C.w-o,y+.13,C.l],[C.w+o,y+.13,C.l])}
 for(const s of[-1,1])for(let i=0;i<5;i++){const t=i/5,y=C.h+.1+t*(C.top-C.h),x=C.w*(1-t)*.98;lg([-x,y,s*C.l],[x,y,s*C.l],.12)}
 const sl=hypot(C.w+.4,C.top-C.h+.2),a=atan2(C.top-C.h,C.w);for(const s of[-1,1])for(let i=0;i<19;i++){r();if(CABIN_ROOF.gaps[s>0?1:0]>>i&1)continue;const z=-C.l-.4+(i+.5)*(2*C.l+.8)/19;box(m,[s*(C.w+.35)/2,(C.h+C.top)/2+.02+r()*.02,z],[sl/2,.018,(C.l+.4)/19-.006],rotYXZ((r()-.5)*.015,0,-s*a),L.PLANK,{ou:r(),us:.8})}
 for(const s of[-1,1])box(m,[s*(C.door+.06),1.0,C.l+.02],[.05,1.05,.16],I3,L.PLANK);box(m,[0,2.08,C.l+.02],[C.door+.12,.05,.16],I3,L.PLANK);for(let i=0;i<5;i++)box(m,[-C.door+.05-.13+sin(.9)*-.12*i-.05,1.0,C.l+.14+.12*i*.8+.06],[.012,1.0,.07],rotYXZ(.9,0,0),L.PLANK,{ou:r(),us:.8});
 box(m,[0,.015,0],[C.w,.02,C.l],I3,L.PLANK,{us:.7});box(m,[1.75,.30,-2.2],[.72,.1,.95],I3,L.PLANK);box(m,[1.75,.45,-2.2],[.7,.07,.93],I3,28);box(m,[1.75,.55,-2.85],[.4,.06,.2],rotYXZ(.1,0,0),28);box(m,[-1.8,.72,-1.2],[.55,.03,.85],I3,L.PLANK,{us:.8});for(const[x,z]of[[-2.2,-1.9],[-1.4,-1.9],[-2.2,-.5],[-1.4,-.5]])box(m,[x,.36,z],[.04,.35,.04],I3,L.PLANK);box(m,[-1.2,.25,.4],[.2,.02,.2],rotYXZ(.4,0,.9),L.PLANK);m.tube([[2.2,.0,1.9],[2.2,1.1,1.9]],[.28,.26],12,20,{ur:1,cap:20});m.tube([[2.2,1.1,1.9],[2.2,4.2,1.9]],[.09,.09],8,20,{ur:1});return m}
function mushMesh(){const r=rng(19),m=new Mesh();for(let i=0;i<7;i++){const x=(r()-.5)*.36,z=(r()-.5)*.36,h=.06+r()*.09,R_=.03+r()*.045;m.tube([[x,-.02,z],[x+.005,h,z]],[.011,.009],5,29,{ur:1});const p=[],q=[];for(let k=0;k<=4;k++){const t=k/4;p.push([x+.005,h+R_*.75*sin(t*PI/2),z]);q.push(R_*cos(t*PI/2)+.001)}m.tube(p,q,8,30,{ur:1})}return m}
function brambleMesh(lod){const r=rng(37),m=new Mesh();for(let i=0;i<(lod?4:9);i++){const a=r()*TAU,l=.8+r()*.9,h=.35+r()*.5,p=[];for(let k=0;k<=5;k++){const t=k/5;p.push([cos(a)*l*t+(r()-.5)*.08,h*sin(t*PI*.95)*1.1+.01,sin(a)*l*t+(r()-.5)*.08])}m.tube(p,[.0065,.006,.0055,.005,.004,.002],3,L.OAK,{ur:1,sw:.2});for(let k=1;k<5;k++)if(!lod||k%2)m.card(p[k],norm([r()-.5,.6,r()-.5]),norm([r()-.5,.2,r()-.5]),.34,.17,L.BUSH,{seg:1,sw:.5,ao:.5})}return m}
function icosphere(n){const t=(1+sqrt(5))/2;let v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm),f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 for(;n--;){const c={},mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;return c[k]??(c[k]=v.push(norm(add(v[a],v[b])))-1)};f=f.flatMap(([a,b,d])=>{const x=mid(a,b),y=mid(b,d),z=mid(d,a);return[[a,x,z],[b,y,x],[d,z,y],[x,y,z]]})}return[v,f]}
function rockMesh(seed,sub_){const r=rng(seed),[v,f]=icosphere(sub_),pl=[];for(let i=0;i<13;i++)pl.push([norm([r()-.5,(r()-.35),r()-.5]),.72+r()*.26]);const s=r()*50;
 const P=v.map(p=>{let k=1.06;for(const[n,d]of pl){const c=dot(p,n);if(c>0)k=min(k,d/c)}k+=.09*n3(p[0]*2+s,p[1]*2,p[2]*2)+.045*n3(p[0]*5+s,p[1]*5,p[2]*5)+.022*n3(p[0]*12+s,p[1]*12,p[2]*12);return mul(p,k)});
 const N=v.map(()=>[0,0,0]);for(const[a,b,c]of f){const n=cross(sub(P[b],P[a]),sub(P[c],P[a]));for(const i of[a,b,c])for(let k=0;k<3;k++)N[i][k]+=n[k]}
 const m=new Mesh();P.forEach((p,i)=>m.vt(p,norm(N[i]),p[0]+p[1]*.4,p[2]+p[1]*.7,smooth(-.6,.25,p[1])*.6+.4,0,L.ROCK));f.forEach(t=>m.i.push(...t));return m}
function logMesh(seed,lod){const r=rng(seed),m=new Mesh(),n=lod?4:12,s=r()*9,pts=[],rad=[];for(let i=0;i<=n;i++){const t=i/n;pts.push([.16*sin(t*5+s),.1*sin(t*4+s),t-.5]);rad.push(1-.25*t)}
 const b=m.n;m.tube(pts.map(p=>[p[0],p[1],p[2]*14]),rad,lod?7:14,L.OAK,{ur:3,vs:.16,cap:L.RINGS,flare:(t,a)=>1+.09*sin(a*3+s+t*4)+.05*sin(a*7+t*19)});
 for(let i=0;i<(lod?2:6);i++){const t=r(),a=r()*TAU,p=[cos(a)*.7,sin(a)*.7,(t-.5)*13],d=norm([cos(a),sin(a)*.8+.2,(r()-.3)]),l=1.2+r()*3;m.tube([p,madd(p,d,l*.5),madd(p,add(d,[r()*.3,.1,r()*.3]),l)],[.26,.17,.05],5,L.OAK,{ur:1,vs:.2})}
 for(let i=b;i<m.n;i++)m.v[i*12+2]/=14;return m}
function stumpMesh(){const r=rng(8),m=new Mesh(),pts=[],rad=[];for(let i=0;i<=8;i++){pts.push([0,-.5+i/8*1.45,0]);rad.push(.8)}m.tube(pts,rad,18,L.OAK,{ur:3,vs:.6,cap:L.RINGS,flare:(t,a)=>1+.5*exp(-t*5)*(1+.8*max(0,sin(a*5)))+.05*sin(a*4)});for(let i=0;i<m.n;i++)if(m.v[i*12+1]>.8)m.v[i*12+1]+=.14*n3(m.v[i*12]*3,1,m.v[i*12+2]*3);return m}
function fernMesh(lod){const r=rng(4),m=new Mesh(),n=lod?5:9;for(let i=0;i<n;i++){const a=i/n*TAU+r()*.5,l=.75+r()*.45,d=norm([cos(a),1.15+r()*.5,sin(a)]);m.card([cos(a)*.03,0,sin(a)*.03],d,[-sin(a),(r()-.5)*.5,cos(a)],l,l*.23,L.FERN,{seg:lod?2:4,g:1.9,sw:.7,ao:.25,nb:[0,1,0]})}return m}
function grassMesh(lod){const r=rng(6),m=new Mesh(),n=lod?2:4;for(let i=0;i<n;i++){const a=i/n*PI+r()*.4,o=[(r()-.5)*.3,-.03,(r()-.5)*.3];m.card(o,norm([(r()-.5)*.4,1,(r()-.5)*.4]),[cos(a),0,sin(a)],.5+r()*.2,.38,L.GRASS,{seg:2,g:.15,sw:.8,ao:.3,nb:[0,1.5,0]})}return m}
function bushMesh(lod){const r=rng(7),m=new Mesh(),n=lod?8:20;for(let i=0;i<n;i++){const a=i/n*TAU*2.6,e=.5+r()*1.2,l=.7+r()*.6;m.card([cos(a)*.08,-.05,sin(a)*.08],norm([cos(a),e,sin(a)]),norm([-sin(a),(r()-.5)*.9,cos(a)]),l,l*.48,L.BUSH,{seg:2,g:.35,sw:.6,ao:.25,nb:[cos(a)*.5,.8,sin(a)*.5]})}return m}
function stickMesh(){const r=rng(17),m=new Mesh();const p=[[-.8,.03,0],[-.3,.06,.06],[.2,.05,-.02],[.8,.03,.07]];m.tube(p,[.035,.032,.024,.008],5,L.OAK,{ur:1,vs:1});m.tube([p[1],[-.1,.12,.3],[.1,.06,.55]],[.02,.015,.004],4,L.OAK,{ur:1,vs:1});m.tube([p[2],[.4,.12,-.22],[.55,.04,-.42]],[.016,.011,.003],4,L.OAK,{ur:1,vs:1});m.card([.1,.04,0],[.9,.06,.35],[-.3,.05,.9],.8,.3,L.TWIG,{seg:1});return m}
function forkMesh(){const m=new Mesh();m.tube([[0,0,-.75],[0,.004,0],[0,0,.78]],[.018,.0185,.017],8,L.OAK,{ur:1,vs:1.5,cap:L.RINGS});const M=20;m.tube([[0,0,.7],[0,0,.83]],[.023,.02],8,M,{ur:1});m.tube([[-.115,0,.86],[0,0,.85],[.115,0,.86]],[.011,.013,.011],6,M,{ur:1});
 for(let i=0;i<4;i++){const x=-.115+i*.0767;m.tube([[x,0,.855],[x*1.04,-.012,.95],[x*1.02,-.012,1.07],[x,.004,1.22]],[.0085,.0078,.0065,.0012],6,M,{ur:1})}return m}
function torchMesh(){const m=new Mesh();m.tube([[0,-.24,0],[.004,.1,0],[0,.36,0]],[.017,.02,.023],7,L.OAK,{ur:1,vs:2,cap:L.RINGS});m.tube([[0,.28,0],[0,.31,0],[0,.36,0],[0,.43,0],[0,.46,0]],[.026,.037,.042,.038,.012],9,21,{ur:1,cap:21});return m}
function box(m,c,h,R,layer,o={}){/* oriented box, half extents h, R=mat3 */const ax=[[R[0],R[1],R[2]],[R[3],R[4],R[5]],[R[6],R[7],R[8]]];const us=o.us||.5,ou=o.ou||0;
 for(let a=0;a<3;a++)for(const s of[-1,1]){const n=mul(ax[a],s),b=(a+1)%3,d=(a+2)%3,k=m.n;for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const P=add(madd(madd(madd(c,ax[a],s*h[a]),ax[b],p*h[b]),ax[d],q*h[d]),[0,0,0]);const lb=h[b]>h[d];const U=lb?q*h[d]:p*h[b],W=lb?p*h[b]:q*h[d];m.vt(P,n,U*us+ou,W*us+ou*.7,o.ao||1,0,layer)}
  s>0?m.i.push(k,k+1,k+2,k,k+2,k+3):m.i.push(k,k+2,k+1,k,k+3,k+2)}}
const I3=[1,0,0,0,1,0,0,0,1];
const BARN={w:4.6,l:6.6,h:3.3,top:6.2,door:1.6};
/* holes in the side walls where boards have come off, wide enough for a person (not for the creature): [side, from z, to z]. Drawn
   (barnMesh), walked through (20-world SEG), and open to a blow and to voices, all from this one list */
const BARN_HOLES=[[-1,-5.28,-4.37],[1,1.29,2.21]],inHole=(s,z)=>BARN_HOLES.some(h=>h[0]==s&&z>h[1]&&z<h[2]);
/* the hay bales [x, height, z]: five on the floor, two on top of them */
const BARN_HAY=[[-2.55,.27,-4.9],[-1.42,.27,-4.9],[-.29,.27,-4.92],[-2.55,.27,-3.98],[-1.42,.27,-3.98],[-.85,.81,-4.88],[-1.95,.81,-3.98]];
function barnMesh(){const r=rng(71),m=new Mesh(),gone=new Mesh(),B=BARN,P=L.PLANK;
 const plank=(x,z,y0,y1,ry,w,none)=>{if(y1-y0<.2)return;box(none?gone:m,[x,(y0+y1)/2,z],[w,(y1-y0)/2,.02],rotYXZ(ry+(r()-.5)*.02,(r()-.5)*.02,(r()-.5)*.025),P,{ou:r(),us:.9,ao:.9})};
 const gy=x=>B.h+(B.top-B.h)*(1-abs(x)/B.w);
 for(const s of[-1,1]){for(let x=-B.w;x<=B.w;x+=.235){if(s>0&&abs(x)<B.door){plank(x,s*B.l,2.75+r()*.1,gy(x)-.05,0,.11);continue}if(r()<.07)continue;plank(x,s*B.l,-.3+(r()<.12?r()*1.2:0),gy(x)-.04-(r()<.08?r()*1.5:0),0,.112)}
  for(let z=-B.l;z<=B.l;z+=.235){if(r()<.08||(s<0&&z>1&&z<2.4))continue;plank(s*B.w,z,-.3+(r()<.15?r()*.9:0),B.h-(r()<.1?r()*1.3:0),PI/2,.112,inHole(s,z))}}
 box(m,[B.w,1.45,2.33],[.112,1.75,.02],rotYXZ(PI/2+.01,0,.012),P,{ou:.37,us:.9,ao:.9});/* the board that ends the hole on this side */
 for(const x of[-B.w+.12,0,B.w-.12])for(let z=-B.l+.15;z<=B.l;z+=B.l-.15){if(x==0&&z>1)continue;box(m,[x,(x?B.h:B.top)/2-.2,z],[.1,(x?B.h:B.top)/2+.2,.1],I3,P,{us:.7})}
 for(let z=-B.l+.15;z<=B.l;z+=(B.l-.15)/2){box(m,[0,B.h-.05,z],[B.w,.09,.08],I3,P);for(const s of[-1,1]){const a=atan2(B.top-B.h,B.w),R=rotYXZ(0,0,-s*a);box(m,[s*B.w/2,(B.h+B.top)/2-.08,z],[hypot(B.w,B.top-B.h)/2+.25,.07,.05],R,P)}}
 const sl=hypot(B.w,B.top-B.h),a=atan2(B.top-B.h,B.w);
 for(const s of[-1,1])for(let j=0;j<11;j++){const t=(j+.5)/11.2,x=s*(B.w+.35)*(1-t),y=B.h-.24+(B.top-B.h+.24)*t+.06;for(let k=0;k<5;k++){const z=-B.l-.3+(k+.5)*(2*B.l+.6)/5;if(r()<.13||(s>0&&k==3&&j>3&&j<9))continue;box(m,[x,y+r()*.02,z],[sl/21,.018,(B.l+.3)/5],rotYXZ((r()-.5)*.02,(r()-.5)*.02,-s*a-s*.03),P,{ou:r(),us:.8,ao:.9})}}
 for(const s of[-1,1])for(let i=0;i<7;i++)box(m,[s*(B.door+1.15)-s*.1+(i-3)*.23*.9,1.3,B.l+.35+(s>0?.55-(i*.12):0)],[.11,1.3,.025],rotYXZ(s>0?.5:0,0,(r()-.5)*.02),P,{ou:r(),us:.9});
 for(let i=0;i<7;i++){r();const[x,y,z]=BARN_HAY[i];box(m,[x,y,z],[.52,.27,.4],rotYXZ((r()-.5)*.16,0,0),L.GRASS+20,{us:1})}
 box(m,[2.9,.45,-3.6],[.8,.04,1.6],I3,P);for(const[x,z]of[[2.2,-5],[3.6,-5],[2.2,-2.2],[3.6,-2.2]])box(m,[x,.2,z],[.05,.26,.05],I3,P);
 for(let i=0;i<9;i++)box(m,[(r()-.5)*7,.03+r()*.05,(r()-.5)*10],[.11,.02,.5+r()*1.1],rotYXZ(r()*6,0,0),P,{ou:r(),us:.9});return m}
/* signed-distance surface nets: gives organic bodies and the car shell smooth, welded geometry */
function sdPrim(q,x,y,z){const s=q.s;if(s){x=q.a[0]+(x-q.a[0])/s[0];y=q.a[1]+(y-q.a[1])/s[1];z=q.a[2]+(z-q.a[2])/s[2]}
 if(q.box){const X=abs(x-q.a[0])-q.box[0],Y=abs(y-q.a[1]-(q.sh||0)*(z-q.a[2]))-q.box[1],Z=abs(z-q.a[2])-q.box[2];return hypot(max(X,0),max(Y,0),max(Z,0))+min(max(X,Y,Z),0)-q.ra}
 const ax=q.a[0],ay=q.a[1],az=q.a[2],bx=q.b[0]-ax,by=q.b[1]-ay,bz=q.b[2]-az,px=x-ax,py=y-ay,pz=z-az,bb=bx*bx+by*by+bz*bz;let t=bb?(px*bx+py*by+pz*bz)/bb:0;t=t<0?0:t>1?1:t;const X=px-bx*t,Y=py-by*t,Z=pz-bz*t;return(sqrt(X*X+Y*Y+Z*Z)-(q.ra+(q.rb-q.ra)*t))*(s?min(s[0],s[1],s[2]):1)}
function smin(a,b,k){if(k<=0)return min(a,b);const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
function sdAll(pr,x,y,z){let d=9;for(const q of pr){const e=sdPrim(q,x,y,z);d=q.sub?-smin(-d,e,q.k):smin(d,e,q.k)}return d}
/* nets() all at once; netsGen() the same work in slices (it yields between them) so a mesh can be built over several frames */
function nets(pr,res){const g=netsGen(pr,res);let r;while(!(r=g.next()).done);return r.value}
function* netsGen(pr,res){let lo=[9,9,9],hi=[-9,-9,-9];for(const q of pr){if(q.sub)continue;for(let k=0;k<3;k++){const s=q.s?q.s[k]:1,e=q.box?q.box[k]+q.ra+(k==1?abs(q.sh||0)*q.box[2]:0):max(q.ra,q.rb)*s,b=q.b||q.a;q.lo=q.lo||[];q.hi=q.hi||[];const B=q.a[k]+(b[k]-q.a[k])*s;q.lo[k]=min(q.a[k],B)-e-q.k*.5;q.hi[k]=max(q.a[k],B)+e+q.k*.5;lo[k]=min(lo[k],q.lo[k]);hi[k]=max(hi[k],q.hi[k])}}
 for(const q of pr)if(q.sub)for(let k=0;k<3;k++){const b=q.b||q.a;q.lo=q.lo||[];q.hi=q.hi||[];const s=q.s?q.s[k]:1,e=q.box?q.box[k]+q.ra+(k==1?abs(q.sh||0)*q.box[2]:0):max(q.ra,q.rb)*s;q.lo[k]=min(q.a[k],b[k])-e-q.k*.5;q.hi[k]=max(q.a[k],b[k])+e+q.k*.5}
 lo=lo.map(v=>v-res*2);const N=hi.map((v,k)=>ceil((v+res*2-lo[k])/res)+1),[nx,ny,nz]=N,g=new Float32Array(nx*ny*nz).fill(1);
 for(const q of pr){const a=[0,1,2].map(k=>max(0,floor((q.lo[k]-lo[k])/res)-2)),b=[0,1,2].map(k=>min(N[k]-1,ceil((q.hi[k]-lo[k])/res)+2));for(let z=a[2];z<=b[2];z++){for(let y=a[1];y<=b[1];y++){let i=(z*ny+y)*nx+a[0];for(let x=a[0];x<=b[0];x++,i++){const e=sdPrim(q,lo[0]+x*res,lo[1]+y*res,lo[2]+z*res);g[i]=q.sub?-smin(-g[i],e,q.k):smin(g[i],e,q.k)}}yield}}
 const id=new Int32Array(nx*ny*nz).fill(-1),vs=[],ix=[],sy=nx,sz=nx*ny;
 for(let z=0;z<nz-1;z++,yield)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const i=(z*ny+y)*nx+x;let m=0;for(let c=0;c<8;c++)if(g[i+(c&1)+(c>>1&1)*sy+(c>>2)*sz]<0)m|=1<<c;if(!m||m==255)continue;let n=0,X=0,Y=0,Z=0;
  for(let c=0;c<8;c++)for(const b of[1,2,4])if(!(c&b)){const d=c|b;if((m>>c&1)!=(m>>d&1)){const u=g[i+(c&1)+(c>>1&1)*sy+(c>>2)*sz],w=g[i+(d&1)+(d>>1&1)*sy+(d>>2)*sz],t=u/(u-w);X+=(c&1)+(b==1?t:0);Y+=(c>>1&1)+(b==2?t:0);Z+=(c>>2)+(b==4?t:0);n++}}
  id[i]=vs.length;vs.push([lo[0]+(x+X/n)*res,lo[1]+(y+Y/n)*res,lo[2]+(z+Z/n)*res])}
 const q4=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?ix.push(a,c,b,a,d,c):ix.push(a,b,c,a,c,d)};
 yield;for(let z=1;z<nz-1;z++,yield)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const i=(z*ny+y)*nx+x,s=g[i]<0;if(s!=g[i+1]<0)q4(id[i],id[i-sy],id[i-sy-sz],id[i-sz],!s);if(s!=g[i+sy]<0)q4(id[i],id[i-sz],id[i-sz-1],id[i-1],!s);if(s!=g[i+sz]<0)q4(id[i],id[i-1],id[i-1-sy],id[i-sy],!s)}
 return[vs,ix]}
function sdN(pr,p){const e=.003;return norm([sdAll(pr,p[0]+e,p[1],p[2])-sdAll(pr,p[0]-e,p[1],p[2]),sdAll(pr,p[0],p[1]+e,p[2])-sdAll(pr,p[0],p[1]-e,p[2]),sdAll(pr,p[0],p[1],p[2]+e)-sdAll(pr,p[0],p[1],p[2]-e)])}
const CAR={w:.92,l:2.25,h:1.42};
function carMesh(lo){const m=new Mesh(),B=(a,h,ra,o={})=>({a,box:h.map(v=>v-ra),ra,k:.05,...o});const R=L.RUST;
 const pr=[B([0,.62,0],[.86,.24,2.2],.1),B([0,.83,1.45],[.78,.09,.72],.07,{sh:-.09}),B([0,.82,-1.6],[.78,.09,.55],.07,{sh:.05}),
  {a:[0,1.12,-.25],box:[.6,.2,.72],ra:.12,k:.06},B([0,1.36,-.28],[.64,.06,.66],.05,{k:.1}),
  B([0,.44,0],[.6,.1,1.9],.05)];
 for(const s of[-1,1]){for(const z of[1.38,-1.38])pr.push({a:[s*1.0,.36,z],b:[s*.6,.36,z],ra:.41,rb:.41,k:.02,sub:1});pr.push(B([s*.56,.52,2.22],[.17,.07,.04],.02,{k:.02}))}
 pr.push(B([0,.5,2.24],[.84,.07,.06],.03,{k:.01}),B([0,.5,-2.24],[.84,.07,.06],.03,{k:.01}));
 const win=[];const W=(a,h,o={})=>{const q={a,box:h,ra:.015,k:.015,sub:1,...o};pr.push(q);win.push(q)};
 W([0,1.15,.63],[.5,.135,.17],{sh:-.0});W([0,1.15,-1.1],[.48,.125,.15]);for(const s of[-1,1]){W([s*.75,1.15,.08],[.12,.13,.3]);W([s*.75,1.15,-.6],[.12,.13,.24])}
 /* hollow cabin */pr.push({a:[0,1.0,-.25],box:[.56,.28,.72],ra:.04,k:.02,sub:1});
 for(const s of[-1,1])pr.push({a:[s*.885,.62,-.27],box:[.012,.2,.004],ra:.004,k:.008,sub:1},{a:[s*.885,.62,.5],box:[.012,.2,.004],ra:.004,k:.008,sub:1});
 pr.push({a:[0,.86,.6],box:[.6,.004,.01],ra:.004,k:.008,sub:1},{a:[.2,1.0,1.95],b:[.5,.9,2.0],ra:.16,rb:.12,k:.12,sub:1});
 const[v,ix]=nets(pr,lo?.05:.032);v.forEach(p=>{const n=sdN(pr,p);const l=p[2]>2.2&&abs(abs(p[0])-.56)<.16&&abs(p[1]-.52)<.07?25:R;const a=abs(n[0]),b=abs(n[1]),c=abs(n[2]);const uv=b>a&&b>c?[p[0],p[2]]:a>c?[p[2],p[1]]:[p[0],p[1]];m.vt(p,n,uv[0]*.45,uv[1]*.45,clamp(.35+p[1]*.7),0,l)});for(const q of ix)m.i.push(q);
 for(const s of[-1,1])for(const z of[1.38,-1.38]){const flat=s>0&&z>0?.07:0,R0=.33;const y=.34-flat,S=22;const rp=(rr,x)=>{const b=m.n;for(let i=0;i<=S;i++){const a=i/S*TAU;let Y=y+sin(a)*rr;if(rr>.28)Y=max(Y,.02);m.vt([s*x,Y,z+cos(a)*rr],norm([x>.8?s*.4:-s*.4,sin(a),cos(a)]),i/S*4,x,1,0,24)}return b};
  const r=[rp(.02,.8),rp(.18,.79),rp(.2,.84),rp(.2,.845),rp(.3,.87),rp(R0,.83),rp(R0,.67),rp(.28,.62)];for(let k=0;k<7;k++)for(let i=0;i<S;i++){const a=r[k]+i,b=r[k+1]+i;s>0?m.i.push(a,b,a+1,a+1,b,b+1):m.i.push(a,a+1,b,a+1,b+1,b)}for(let k=0;k<(S+1)*3;k++)m.v[(r[0]+k)*12+10]=12}
 box(m,[0,.62,-.75],[.55,.1,.25],I3,24);box(m,[0,.85,-.98],[.55,.2,.07],rotYXZ(0,-.2,0),24);box(m,[-.28,.64,.05],[.24,.08,.24],I3,24);box(m,[.28,.64,.05],[.24,.08,.24],I3,24);
 /* driver door hanging open */box(m,[1.28,.63,.62],[.03,.25,.4],rotYXZ(1.05,0,-.06),L.RUST,{us:.4});
 return m}
function flashMesh(){const m=new Mesh();m.tube([[0,0,-.1],[0,0,.06],[0,0,.075],[0,0,.12]],[.016,.016,.024,.027],12,20,{ur:1,cap:20});/* the lens is at its front only: the disc at its back looked like the beam came out of the wrong end */m.tube([[0,0,.11],[0,0,.1204]],[.0245,.0245],12,20,{ur:1,cap:25});return m}
function barMesh(){const m=new Mesh();m.tube([[0,0,-.22],[0,0,.36],[0,.012,.42],[0,.045,.455],[0,.075,.44]],[.0105,.0105,.0105,.010,.006],8,20,{ur:1,cap:20});m.tube([[0,0,-.22],[0,-.004,-.26],[0,-.02,-.30]],[.0105,.010,.005],8,20,{ur:1,cap:20});return m}
function clubMesh(){const r=rng(3),m=new Mesh();m.tube([[0,0,-.22],[.012,0,.1],[-.01,.012,.45],[.02,0,.8],[.01,-.01,.95]],[.019,.021,.026,.033,.026],8,L.OAK,{ur:1,vs:1.2,cap:L.RINGS});m.tube([[0,.01,.5],[.07,.04,.6]],[.015,.007],5,L.OAK,{ur:1});m.tube([[0,0,.72],[-.06,.04,.79]],[.015,.006],5,L.OAK,{ur:1});return m}
function revolverMesh(){/* a six-shot revolver: a long barrel with an ejector rod under it and a front sight, a fat fluted cylinder, the
  frame round it with a top strap, a hammer, a trigger in its guard, and a curved wooden grip */
 const m=new Mesh(),M=26;m.tube([[0,.047,.035],[0,.047,.215]],[.0085,.0078],10,M,{ur:1,cap:24});m.tube([[0,.033,.04],[0,.033,.15]],[.0042,.0042],6,M,{cap:M});box(m,[0,.058,.205],[.0018,.005,.008],I3,M);
 m.tube([[0,.036,-.012],[0,.036,.038]],[.0215,.0215],12,M,{ur:1,cap:M});for(let i=0;i<6;i++){const a=i/6*TAU+.52;box(m,[sin(a)*.0205,.036+cos(a)*.0205,.013],[.0028,.0028,.018],rotYXZ(0,0,-a),24)}
 box(m,[0,.064,.012],[.0075,.0045,.034],I3,M);box(m,[0,.026,-.026],[.0095,.026,.012],I3,M);box(m,[0,.006,.022],[.0085,.008,.03],I3,M);box(m,[0,.066,-.036],[.0042,.012,.009],rotYXZ(0,-.5,0),M);
 const g=[];for(let i=0;i<=10;i++){const a=i/10*PI*1.25-.2;g.push([0,-.002-sin(a)*.022,-.004+cos(a)*.022])}m.tube(g,g.map(()=>.0032),5,M);box(m,[0,-.008,-.004],[.002,.011,.003],rotYXZ(0,.3,0),M);
 const h=[[0,.02,-.03],[0,-.015,-.042],[0,-.05,-.055],[0,-.08,-.072],[0,-.092,-.078]];m.tube(h,[.0135,.0145,.015,.0145,.012],8,L.OAK,{ur:1,cap:L.OAK});return m}
/* a smooth shape along z: sections [z, middle y, half width, half height, how square (2 round .. 5 boxy)], closed at both ends */
function loft(m,S,layer,o={}){const N=o.n||18,ring=[];
 S.forEach(([z,y,hx,hy,q],k)=>{const A=S[max(0,k-1)],B=S[min(S.length-1,k+1)],dz=B[0]-A[0]||1e-6,b=m.n;ring.push(b);
  for(let i=0;i<=N;i++){const a=i/N*TAU,c=cos(a),d=sin(a),f=p=>Math.sign(p)*pow(abs(p),2/q),X=f(c)*hx,Y=f(d)*hy,nx=Math.sign(c)*pow(abs(c),2-2/q)/hx,ny=Math.sign(d)*pow(abs(d),2-2/q)/hy,l=hypot(nx,ny)||1,w=abs(d);
   const n=norm([nx/l,ny/l,-((B[2]-A[2])*abs(c)+(B[3]-A[3])*w+(B[1]-A[1])*Math.sign(ny)*w)/dz]);m.vt([X,y+Y,z],n,(i/N)*(o.ur||1),z*(o.vs||6),o.ao||1,0,layer)}});
 const up=S[S.length-1][0]>S[0][0];for(let k=0;k<S.length-1;k++)for(let i=0;i<N;i++){const a=ring[k]+i,b=ring[k+1]+i;up?m.i.push(a,a+1,b,a+1,b+1,b):m.i.push(a,b,a+1,a+1,b,b+1)}
 for(const e of[0,S.length-1]){const n=[0,0,(e?1:-1)*(up?1:-1)],[z,y]=S[e],c=m.vt([0,y,z],n,.5,z*(o.vs||6),1,0,o.cap??layer),b=m.n;for(let i=0;i<=N;i++){const k=(ring[e]+i)*12;m.vt([m.v[k],m.v[k+1],m.v[k+2]],n,.5+(i/N)*.1,z*(o.vs||6),1,0,o.cap??layer)}for(let i=0;i<N;i++)n[2]>0?m.i.push(c,b+i,b+i+1):m.i.push(c,b+i+1,b+i)}}
function shotgunMesh(){/* an old side-by-side: two barrels with a rib and a bead, a rounded steel frame with two hammers, a lever and two triggers in
  their guard, a walnut fore-end, and a walnut stock that narrows to a grip for the hand (GRIPS, 15g-grip) and swells to the butt */
 const m=new Mesh(),M=26,W=31;
 for(const s of[-1,1]){m.tube([[s*.0122,.030,.040],[s*.0122,.030,.12],[s*.0119,.030,.72]],[.0132,.0124,.0108],14,M,{ur:1,cap:24});m.tube([[s*.0105,.036,-.020],[s*.0115,.046,-.026],[s*.0122,.050,-.036]],[.0042,.0036,.0024],7,M,{ur:1,cap:M})}
 box(m,[0,.0405,.38],[.0032,.0016,.335],I3,M);m.tube([[0,.041,.712],[0,.0455,.712]],[.0018,.0016],6,24,{ur:1,cap:24});
 loft(m,[[-.056,.004,.0150,.0190,2.3],[-.044,.007,.0175,.0235,2.8],[-.020,.010,.0200,.0285,3.4],[.030,.011,.0208,.0300,3.8],[.066,.010,.0205,.0290,3.8],[.074,.010,.0195,.0275,3.4]],M,{n:22});
 box(m,[0,.0405,-.030],[.0036,.0022,.016],rotYXZ(0,.10,0),M);
 m.tube([[0,-.017,.026],[0,-.031,.022],[0,-.043,.004],[0,-.045,-.020],[0,-.040,-.044],[0,-.027,-.060],[0,-.021,-.072]],[.0026,.0027,.0028,.0028,.0028,.0027,.0022],7,M,{ur:1,cap:M});
 for(const z of[-.002,-.026])m.tube([[0,-.016,z],[0,-.027,z+.002],[0,-.036,z-.004]],[.0024,.0022,.0016],6,M,{ur:1,cap:M});
 loft(m,[[.076,.004,.0205,.0195,2.5],[.095,.002,.0225,.0215,2.3],[.200,.001,.0225,.0215,2.2],[.290,.003,.0205,.0195,2.2],[.335,.009,.0155,.0135,2.1],[.350,.015,.0080,.0070,2]],W,{n:20});
 loft(m,[[-.050,.003,.0150,.0190,2.2],[-.072,-.002,.0150,.0178,2.1],[-.098,-.013,.0148,.0178,2.1],[-.122,-.025,.0152,.0205,2.1],[-.146,-.032,.0160,.0255,2.2],[-.178,-.0335,.0172,.0320,2.3],[-.230,-.035,.0190,.0400,2.4],[-.290,-.038,.0204,.0490,2.5],[-.345,-.042,.0212,.0580,2.6],[-.362,-.0435,.0210,.0600,2.6]],W,{n:22});
 loft(m,[[-.361,-.0435,.0206,.0596,2.6],[-.370,-.044,.0200,.0588,2.6]],24,{n:22});return m}
function lampMesh(){const m=new Mesh(),M=20;m.tube([[0,-.4,0],[0,.25,0],[0,.3,0],[0,2,0],[0,3.6,0],[0,4.1,.12],[0,4.35,.5],[0,4.38,.95]],[.12,.11,.06,.052,.045,.04,.034,.03],10,M,{ur:1});m.tube([[0,4.42,.95],[0,4.36,.95],[0,4.22,.95]],[.03,.14,.22],12,M,{ur:1});m.tube([[0,4.31,.95],[0,4.2,.95],[0,4.14,.95]],[.07,.085,.03],10,27,{ur:1,cap:27});
 box(m,[1.6,.42,.2],[.2,.03,.85],I3,L.PLANK,{us:.8});box(m,[1.6,.2,-.45],[.17,.2,.04],I3,M);box(m,[1.6,.2,.85],[.17,.2,.04],I3,M);box(m,[1.82,.72,.2],[.03,.14,.85],rotYXZ(0,0,-.15),L.PLANK,{us:.8,ou:.3});return m}
function campMesh(){const m=new Mesh(),r=rng(44);for(const s of[-1,1])box(m,[s*.62,.72,0],[.95,.012,1.25],rotYXZ(0,0,-s*.95),28,{us:1});box(m,[0,.02,0],[1.1,.015,1.2],I3,28);for(const z of[-1.2,1.2])m.tube([[0,0,z],[0,1.5,z]],[.02,.018],6,L.OAK,{ur:1});
 for(let i=0;i<11;i++){const a=i/11*TAU,[v,f]=icosphere(1),b=m.n,k=.13+r()*.06;v.forEach(p=>m.vt([2.9+cos(a)*.6+p[0]*k,.06+p[1]*k*.8,.2+sin(a)*.6+p[2]*k],p,p[0],p[2],.8,0,L.ROCK));f.forEach(t=>m.i.push(t[0]+b,t[1]+b,t[2]+b))}
 for(let i=0;i<5;i++){const a=i*1.3;m.tube([[2.9+cos(a)*.4,.05,.2+sin(a)*.4],[2.9-cos(a)*.12,.16,.2-sin(a)*.12]],[.05,.04],6,21,{ur:1,cap:21})}
 box(m,[1.5,.2,1.7],[.35,.2,.25],rotYXZ(.4,0,0),L.PLANK,{us:1});m.tube([[3.2,.2,1.5],[4.6,.2,1.1]],[.2,.19],10,L.PINE,{ur:2,cap:L.RINGS});return m}

function axeMesh(){const m=new Mesh();m.tube([[0,0,-.3],[0,.008,.1],[0,-.004,.55]],[.019,.017,.018],8,L.OAK,{ur:1,vs:1.4,cap:L.RINGS});box(m,[0,.02,.52],[.016,.045,.035],I3,20);const b=m.n;const q=[[.012,-.06],[.012,.06]];for(const s of[-1,1])m.vt([s*.013,.06,.49],[s,0,0],0,0,1,0,20),m.vt([s*.013,.06,.55],[s,0,0],0,0,1,0,20),m.vt([0,.17,.585],[s,.1,0],0,0,1,0,20),m.vt([0,.17,.45],[s,.1,0],0,0,1,0,20);m.i.push(b,b+1,b+2,b,b+2,b+3,b+4,b+6,b+5,b+4,b+7,b+6);return m}
function tqMesh(){const m=new Mesh();const p=[];for(let i=0;i<=24;i++){const a=i/24*TAU;p.push([cos(a)*.055,.02,sin(a)*.045])}m.tube(p,p.map(()=>.014),4,24,{ur:1});m.tube([[-.05,.045,.045],[.05,.045,.045]],[.007,.007],6,20,{ur:1,cap:20});box(m,[0,.03,.05],[.025,.012,.012],I3,21);return m}
function nvgMesh(){const m=new Mesh();for(const s of[-1,1])m.tube([[s*.032,0,.03],[s*.032,0,.085],[s*.032,0,.12]],[.019,.019,.024],10,21,{ur:1,cap:26});box(m,[0,.015,.03],[.05,.022,.016],I3,21);box(m,[0,.06,.03],[.014,.035,.01],I3,26);const p=[];for(let i=0;i<=20;i++){const a=i/20*TAU;p.push([sin(a)*.088,.02+.02*cos(a)*-1,-.075+cos(a)*.1])}m.tube(p,p.map(()=>.009),5,24,{ur:1});return m}
function helmMesh(){const m=new Mesh(),N=20,K=9;const b=m.n;for(let k=0;k<=K;k++)for(let i=0;i<=N;i++){const a=i/N*TAU,e=k/K*PI*.53;const r=.113+(k==K?.016:0);const n=[sin(e)*cos(a),cos(e),sin(e)*sin(a)];m.vt([n[0]*r*.92,n[1]*r-.0+(k>K-2&&n[2]<0?-.012:0),n[2]*r*1.1],n,i/N*2,k/K,1,0,12)}for(let k=0;k<K;k++)for(let i=0;i<N;i++){const q=b+k*(N+1)+i;m.i.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)}return m}

