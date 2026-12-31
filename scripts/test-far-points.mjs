// Nobody has a point drawn far from their body: what the graphics card itself makes of every person (owner message 375: "lines in
// front of their faces stretching for infinity"). In the browser: every draw of people (body, clothes, hats, hair, beards) is run
// once more with its points read back (transform feedback), with the same numbers. Fails when a drawn point is no number, is farther
// than 2.2 m from the hips, or a triangle has a side longer than 1 m (30 cm for hair; a long cloak in a heap has sides of 85 cm). People in twelve looks at a time stand, run, jump far, are
// new, lie dead, are headless and torn, after slow and very fast frames, and after a frame in which their head was no number.
// The meshes themselves: scripts/test-hair-still.mjs. Usage: node scripts/test-far-points.mjs [low|high] [rounds] [state,...]
import {boot} from './lib-gp.mjs';
import {writeFileSync} from 'node:fs';
const Qn=process.argv[2]||'low',rounds=+process.argv[3]||2,only=(process.argv[4]||'').split(',').filter(Boolean),out='.shots-gp/far-points';
const g=await boot({out,role:'h',w:240,h:180,day:true,quality:Qn,seed:7,pre:'SET.max=12'});
const {E}=g;
await E(`(()=>{window.__tf={on:0,e:null,rep:{},n:0};
 const map=new WeakMap(),T=window.__tf;
 /* re-link the people's and fur programs with vP captured */
 const tfOf=pr=>{let q=map.get(pr);if(q!==undefined)return q;q=null;const sh=gl.getAttachedShaders(pr);if(sh&&sh.length){const src=gl.getShaderSource(sh.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)==gl.VERTEX_SHADER));
   if(/out vec3 vP/.test(src)){q=gl.createProgram();for(const s of sh)gl.attachShader(q,s);['aP','aN','aU','aE','iP','iQ','iS','aW','aI','aR'].forEach((n,i)=>gl.bindAttribLocation(q,i,n));gl.transformFeedbackVaryings(q,['vP'],gl.SEPARATE_ATTRIBS);gl.linkProgram(q);
     if(!gl.getProgramParameter(q,gl.LINK_STATUS)){T.err=gl.getProgramInfoLog(q);q=null}else{const n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS),u=[];for(let i=0;i<n;i++){const a=gl.getActiveUniform(pr,i);const l=gl.getUniformLocation(pr,a.name),m=gl.getUniformLocation(q,a.name);u.push([a,l,m])}q.u=u}}}
   map.set(pr,q);return q};
 const cp=(pr,q)=>{gl.useProgram(q);for(const [a,l,m] of q.u){if(!m)continue;const N=a.size,ba=a.name.replace(/\\[0\\]$/,'');for(let i=0;i<N;i++){const L=N>1?gl.getUniformLocation(pr,ba+'['+i+']'):l,M=N>1?gl.getUniformLocation(q,ba+'['+i+']'):m;if(!M||!L)continue;const v=gl.getUniform(pr,L);
   switch(a.type){case gl.FLOAT:gl.uniform1f(M,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(M,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(M,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(M,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(M,false,v);break;case gl.INT:case gl.BOOL:gl.uniform1i(M,v);break;default:gl.uniform1i(M,v)}}}};
 const buf=gl.createBuffer(),tf=gl.createTransformFeedback();let cap=0;const ix=new WeakMap();
 const de=gl.drawElements.bind(gl);
 gl.drawElements=(mode,n,t,off)=>{de(mode,n,t,off);if(!T.on||!T.e||T.busy)return;const pr=gl.getParameter(gl.CURRENT_PROGRAM),q=tfOf(pr);if(!q)return;
  const va=gl.getParameter(gl.VERTEX_ARRAY_BINDING),key=T.tag;T.busy=1;const e0=gl.getError();if(e0)T.pre=(T.pre||'')+' '+e0+key;
  try{const ab=gl.getParameter(gl.ARRAY_BUFFER_BINDING),vb=gl.getVertexAttrib(0,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),st=gl.getVertexAttrib(0,gl.VERTEX_ATTRIB_ARRAY_STRIDE);gl.bindBuffer(gl.ARRAY_BUFFER,vb);const nv=floor(gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)/st);gl.bindBuffer(gl.ARRAY_BUFFER,ab);
   cp(pr,q);{const e1=gl.getError();if(e1)T.pre=(T.pre||'')+' cp'+e1}if(nv*12>cap){gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buf);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,cap=nv*24,gl.DYNAMIC_READ);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,null)}
   gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,tf);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf);gl.enable(gl.RASTERIZER_DISCARD);gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,nv);gl.endTransformFeedback();gl.disable(gl.RASTERIZER_DISCARD);
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);
   const P=new Float32Array(nv*3);gl.bindBuffer(gl.COPY_READ_BUFFER,buf);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,P);gl.bindBuffer(gl.COPY_READ_BUFFER,null);
   const er=gl.getError();if(er)T.gle=(T.gle||'')+' '+er;
   const eb=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);let I=ix.get(eb);const big=t==gl.UNSIGNED_INT;if(!I){const sz=gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE);I=big?new Uint32Array(sz/4):new Uint16Array(sz/2);gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,I);ix.set(eb,I)}
   const s=off/(big?4:2),k=key+'|'+(gl.getUniformLocation(pr,'uShL')?'fur':'body')+(gl.getUniformLocation(pr,'uKind')?gl.getUniform(pr,gl.getUniformLocation(pr,'uKind')):'');
   const c=T.e.rig.w.pel,R=T.rep[k]||(T.rep[k]={d:0,e:0,nan:0,oob:0,n:0,x:null});R.n++;T.n++;
   for(let i=s;i+2<s+n;i+=3){for(let a=0;a<3;a++){const u=I[i+a],w=I[i+(a+1)%3];if(u>=nv){R.oob++;continue}const x=P[u*3],y=P[u*3+1],z=P[u*3+2];const d=hypot(x-c[0],y-c[1],z-c[2]),e=hypot(x-P[w*3],y-P[w*3+1],z-P[w*3+2]);if(!(d<1e9)){if(!R.nan++)R.x=JSON.stringify(T.e.ap)}else if(d>R.d){R.d=d;if(d>2.2&&!R.nan)R.x=JSON.stringify(T.e.ap)}if(e>R.e){R.e=e;if(e>1&&!R.nan)R.x=JSON.stringify(T.e.ap)}}}
  }finally{gl.useProgram(pr);T.busy=0}};
 const dc=drawChars;drawChars=(P,vp,f,LU,cam,L)=>{if(!T.on)return dc(P,vp,f,LU,cam,L);if(P!==PR.ch)return dc(P,vp,f,LU,cam,L);for(const e of L||G.ents){T.e=e;T.tag=T.sc+(e.mon?' mon':'');dc(P,vp,f,LU,cam,[e])}T.e=null};
 0})()`);
await E(`window.__line=()=>{const me=G.me;let i=0;for(const h of G.ents)if(h!==me&&!h.mon){if(h.state!='ok'){Object.assign(h,{state:'ok',deadT:0,life:maxLife(h),headless:0,torn:null,cut:[0,0,0,0]});h.rig=new Rig(false)}h.pos=[me.pos[0]+(i%4-1.5)*1.1,0,me.pos[2]-3-floor(i/4)*1.2];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.ai&&(h.ai.gone=1e9);i++}for(const m of monsters()){m.pos=[me.pos[0]+150,0,me.pos[2]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ai=null}};
window.__cam=()=>{const t=add(G.me.pos,[0,1.4,-3.6]);const D=norm([0,-.12,-1]);CAMV.force=[madd(t,D,-2.6),D,.9]};
window.__dress=(s)=>{const R=rng32(s);for(const h of G.ents)if(!h.mon){h.ap=cleanAp({...AP0,sx:0,beard:R()<.75?3:floor(R()*4),b:R()*2-1,wi:R()*2-1,hair:floor(R()*10),hat:R()<.4?0:floor(R()*9),f:R()<.6?0:floor(R()*10),ol:floor(R()*8),sc:R()<.5?1:0,gl:floor(R()*4),sh:1,hc:floor(R()*7)});h.ap._f=1+floor(R()*1e6);const k=G.ents.indexOf(h)%4;if(k==1)Object.assign(h.ap,{hat:3,b:.6,wi:.4});if(k==2)Object.assign(h.ap,{hair:6,hat:1+floor(R()*2)});if(k==3)Object.assign(h.ap,{f:[2,7][floor(R()*2)],hat:0,b:.5})}};0`);
const sc={
 stand:`__go(6,1/30)`, slow:`__go(4,1/8)`, fast:`__go(20,1/240)`,
 run:`for(const h of G.ents)if(!h.mon){h.vel=[3,0,1]}__go(8,1/30)`,
 jump:`for(const h of G.ents)if(!h.mon&&h!==G.me){h.pos[0]+=40;h.rig.update(h,1/30,(x,z,y)=>terrainH(x,z));h.pos[0]-=40}__go(2,1/30)`,
 newrig:`for(const h of G.ents)if(!h.mon){h.rig=new Rig(false)}__go(2,1/30)`,
 nonum:`__go(2,1/30);for(const h of G.ents)if(!h.mon&&h._hairSw){h._hairSw.o=[NaN,NaN,NaN];h._hairSw.p=[NaN,0,0]}__go(1,1/30)`,
 sleep:`__go(1,.1);for(const h of G.ents)if(h._hairSw)h._hairSw.t-=6e4;__go(1,1/30)`,
 dead:`for(const h of G.ents)if(!h.mon&&h!==G.me){killH(h,'neck',1)}__go(20,1/30)`,
 hurt:`{let i=0;for(const h of G.ents)if(!h.mon&&h!==G.me){i++;if(i%3==0)h.headless=1;if(i%3==1)h.torn=1;h.cut=[i%2,0,1,0]}}__go(3,1/30)`,
};
await E(`window.__go=(n,dt)=>{for(let i=0;i<n;i++){__cam();T0+=dt;logic(dt)}};0`);
let bad=0;
for(let s=1;s<=rounds;s++){await E(`__line();__dress(${s*77});0`);
 for(const [k,js] of Object.entries(sc)){if(only.length&&!only.includes(k))continue;
  await E(`${k=='dead'||k=='hurt'?'':'__line();'}${js};__tf.sc='${k}';__tf.on=1;__cam();try{tick(1/60)}finally{__tf.on=0};0`);
  if(s==1){const u=await E(`(()=>{window.__NOPOST=1;tick(1/1000);return $('c').toDataURL('image/png')})()`);writeFileSync(`${g.out}/${Qn}-${k}.png`,Buffer.from(u.split(',')[1],'base64'))}}}
const [n,er,gle,rep,pre]=JSON.parse(await E(`JSON.stringify([__tf.n,__tf.err,__tf.gle,__tf.rep,__tf.pre])`));
const what=(k,c,t)=>{if(!c)bad++;console.log(c?'  ok  ':'  BAD ',k.padEnd(16),t)};
if(pre)console.log('before:',pre.slice(0,200));what('draws',n>100&&!er,n+' draws read back'+(er?' '+er:'')+(gle?' (gl errors:'+[...new Set(gle.trim().split(' '))]+')':''));what('hair',Object.keys(rep).some(k=>/fur3/.test(k)),'hair and beards among them');
for(const [k,o] of Object.entries(rep))what(k,!o.nan&&!o.oob&&o.d<2.2&&o.e<(/fur/.test(k)?.3:1),`${o.n} draws, farthest ${o.d.toFixed(2)} m, longest side ${o.e.toFixed(2)} m, ${o.nan} no number, ${o.oob} outside `+(o.x||''));
console.log(bad?`far points: ${bad} BAD`:'far points ok');await g.close();process.exit(bad?1:0);
