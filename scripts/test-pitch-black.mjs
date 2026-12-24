// Pitch black (docs/work/clear-screen.md; owner, message 133: "you can't hardly see 5 feet in front of your guy. Like,
// it should be black"). On a phone sized screen, through your own eyes and from behind: without a light the one in front
// of you is a shade at a metre, hardly there at 5 feet and gone beyond; and a torch, a flashlight, a fire, lightning,
// goggles and the monster's own sight show what they show on any night. What shows is measured as in measure-dark: the
// frame with somebody standing there minus the same frame without them, over the part of them that differs most, in
// levels of 255 on the picture as it leaves the graphics card.
// Usage: node scripts/build.mjs && node scripts/test-pitch-black.mjs [shots=dir] [w=844] [h=390]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
process.env.QA_NOAUDIO = '1';
/* the same wood every time: the night's random name comes out the same */
const SAME_WOOD = `crypto.getRandomValues=a=>{for(let i=0;i<a.length;i++)a[i]=(i*37+11)&255;return a}`;
const dir = arg('shots', ''), g = await boot({out: dir || '.shots-pitch', w: +arg('w', 844), h: +arg('h', 390), day: false, quality: 'low', seed: 11, pre: SAME_WOOD});
const {E} = g; let fails = 0;
const ok = (c, what, got) => { console.log((c ? 'ok   ' : 'FAIL ') + what + '   (' + got + ')'); if (!c) fails++ };
await E(`$('hud').hidden=true;window.__NOPOST=1;WX.settle=1;WX.force=0;WXN.force={r:0,w:.2,f:0,s:0,calm:0,shut:0,wet:0,hush:0,fl:0};DARK.force=3;G.t=G.len*.45;0`);
await E(`(()=>{
 const treeNear=(x,z)=>{let m=1e9;const cx=floor(x/CH),cz=floor(z/CH);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const t of chunk(cx+i,cz+j).trees)m=min(m,hypot(t.x-x,t.z-z));return m};
 /* a clear flat line of 24 m among the trees, away from any lamp or fire; and one 9 m short of a campfire */
 const line=(ok0)=>{for(let k=0;k<900;k++){const a=k*2.4,r=30+k*.7,x=cos(a)*r,z=sin(a)*r;if(!ok0(x,z))continue;for(let q=0;q<12;q++){const t=q/12*TAU,D=[sin(t),0,cos(t)];let g=true;const h0=terrainH(x,z);for(let d=-4;d<=24&&g;d+=1){const X=x+D[0]*d,Z=z+D[2]*d;if(treeNear(X,Z)<(d>-1&&d<9?1.9:1.1)||waterAt(X,Z)!=null||structAt(X,Z)||abs(terrainH(X,Z)-h0)>.35+abs(d)*.05)g=false}if(g)return{o:[x,z],D}}}return null};
 const lamps=[...REGL.filter(r=>r.t=='lamp'||r.t=='camp').map(r=>[r.x,r.z]),...PLIGHTS.map(p=>[p.x,p.z])];
 const P=window.__P=line((x,z)=>lamps.every(l=>hypot(l[0]-x,l[1]-z)>90)&&treeNear(x,z)<6);
 if(!P)return 'no line';
 for(const e of G.ents)e.ai=null;
 window.__T1=hunters().find(h=>h!==G.me);
 window.__stand=(e,d)=>{const x=P.o[0]+P.D[0]*d,z=P.o[1]+P.D[2]*d;e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.state='ok'};
 window.__set=(fp,light)=>{for(const e of G.ents)if(e!==G.me&&e!==__T1){e.pos=[P.o[0]+400,0,P.o[1]+400];e.pos[1]=terrainH(e.pos[0],e.pos[2])}
  const me=G.me;__stand(me,0);IN.yaw=me.yaw=me.look=atan2(P.D[0],P.D[2]);IN.pitch=-.08;S.fp=!!fp;CAMV.force=null;CAMV.bp=null;CAMV.y=null;CAMV.h=null;CAMV.dst=2.6;
  if(!me.mon){me.tool=null;me.nvg=null;me.lt=light?{id:G.nid++,k:light,fuel:light=='torch'?TORCH_T:200,lit:1}:null;refreshHold(me)}
  __T1.lt=null;__T1.tool=null;__T1.nvg=null;refreshHold(__T1);return 0};
 window.__frame=d=>{const T=__T1;if(d)__stand(T,d);else __stand(T,-200);T.yaw=T.look=atan2(-P.D[0],-P.D[2]);for(let i=0;i<2;i++){for(const e of G.ents)e.ai=null;G.t=G.len*.45;const k=G.me.pos;tick(1/30);__stand(G.me,0)}T0=1000;draw(0);
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);const L=new Float32Array(w*h);let s=0;for(let i=0;i<w*h;i++){L[i]=.2126*a[i*4]+.7152*a[i*4+1]+.0722*a[i*4+2];s+=L[i]}return{L,mean:s/w/h,w,h}};
 window.__box=(d,w,h)=>{const c=CAMV.pos,D=CAMV.D,pr=q=>{const v=sub(q,c),z=max(.2,dot(v,D));return[(.5+dot(v,CAMV.rt)/z/CAMV.hx*.5)*w,(.5+dot(v,CAMV.up)/z/CAMV.hy*.5)*h]};const X=P.o[0]+P.D[0]*d,Z=P.o[1]+P.D[2]*d,y=terrainH(X,Z),f=pr([X,y,Z]),t=pr([X,y+1.75,Z]),hh=max(4,t[1]-f[1]);return[floor(f[0]-hh*.2),floor(f[1]),ceil(f[0]+hh*.2),ceil(t[1])]};
 window.__see=d=>{const A=__frame(d),b=__box(d,A.w,A.h),B=__frame(0),q=[];for(let y=max(0,b[1]);y<=min(A.h-1,b[3]);y++)for(let x=max(0,b[0]);x<=min(A.w-1,b[2]);x++)q.push(abs(A.L[y*A.w+x]-B.L[y*A.w+x]));q.sort((a,b)=>b-a);const k=max(1,floor(q.length/3));let s=0;for(let i=0;i<k;i++)s+=q[i];/* the brightest patch of 16 by 16 without anybody there */let top=0;for(let y=0;y+16<=A.h;y+=16)for(let x=0;x+16<=A.w;x+=16){let m=0;for(let j=0;j<16;j++)for(let i=0;i<16;i++)m+=B.L[(y+j)*A.w+x+i];top=max(top,m/256)}return{c:+(s/k).toFixed(1),mean:+B.mean.toFixed(1),top:+top.toFixed(1)}};
 return 0})()`);
const see = async (ds, name) => { const o = {}; for (const d of ds) { const r = await E(`__see(${d})`); o[d] = r.c; o.mean = r.mean; o.top = r.top; if (dir && name) { await E(`__frame(${d});0`); await g.shot(name + '-' + d) } } return o };
const s = o => Object.entries(o).map(([k, v]) => k + (k == 'mean' || k == 'top' ? ' ' : ' m: ') + v).join('  ');

for (const fp of [1, 0]) {
  const nm = fp ? 'through your eyes' : 'from behind', f = fp ? 'fp' : 'tp';
  await E(`__set(${fp},null)`);
  const o = await see([1, 1.5, 2.5, 4, 7], f + '-dark');
  ok(o[1] > o[1.5] - .3 && o[1.5] >= .8 && o[1.5] < 9, nm + ', no light: somebody 5 feet off is hardly there', s(o));
  ok(o[4] < 1.2 && o[7] < 1.2, nm + ', no light: beyond that it is black', s(o));
  ok(o.mean < 3.5 && (fp ? o.top < 9 : true)/* (from behind the brightest thing is your own shirt) */, nm + ', no light: the picture is black, trees against the sky too', 'mean ' + o.mean + ', brightest patch ' + o.top);
  await E(`__set(${fp},'torch')`); const t = await see([4, 8], f + '-torch'); ok(t[4] > 14 && t[8] > 5, nm + ', a torch lights the ground and people round you', s(t));
  await E(`__set(${fp},'flash')`); const q = await see([6, 14], f + '-flash'); ok(q[6] > 14 && q[14] > (fp ? 3 : 1.8), nm + ', a flashlight shows what it points at', s(q));
}
/* a light shows no more in the darkest night than one step up: the same places and the same view, patch by patch (12 by 12
   dots, a third of a trunk far off), nothing on Pitch black is brighter than on Very dark, and somebody there shows less */
await E(`window.__two=light=>{const R=[];for(const turn of[0,2.1,4.2]){__set(1,light);G.me.yaw=G.me.look=IN.yaw=atan2(__P.D[0],__P.D[2])+turn;const F=[2,3,2].map(v=>{DARK.force=v;__frame(0);return __frame(0)}),A=F[0],B=F[1],C=F[2];/* (the hand sways and grass blows between the pictures: the very dark night just before and just after, and the brightest of the patches round it) */const W=floor(A.w/12),H=floor(A.h/12),bl=q=>{const o=new Float32Array(W*H);for(let y=0;y<H*12;y++)for(let x=0;x<W*12;x++)o[floor(y/12)*W+floor(x/12)]+=q.L[y*A.w+x]/144;return o},oa=bl(A),ob=bl(B),oc=bl(C);let worst=-99,at='',n=0,lit=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(x+i>=0&&x+i<W&&y+j>=0&&y+j<H)a=max(a,oa[(y+j)*W+x+i],oc[(y+j)*W+x+i]);const b=ob[y*W+x];if(b-a>worst){worst=b-a;at=x*12+','+y*12+' '+oa[y*W+x].toFixed(0)+' '+b.toFixed(0)+' '+oc[y*W+x].toFixed(0)}if(b>a+4)n++;if(b>12)lit++}R.push({worst:+worst.toFixed(1),at,n,lit})}DARK.force=3;return JSON.stringify(R)};0`);
for (const l of ['torch', 'flash']) {
  const R = JSON.parse(await E(`__two('${l}')`)); ok(R.every(r => r.worst < 7 && r.n <= 6), 'with a ' + (l == 'flash' ? 'flashlight' : l) + ', pitch black shows nothing that a very dark night does not', R.map(r => `brightest over ${r.worst} (at ${r.at}), ${r.n} of ${r.lit} lit patches`).join('; '));
  await E(`__set(1,'${l}')`); const D = [8, 12, 16], G3 = [], G2 = [];
  /* (each the middle one of three, taken in turns: a gust or a swaying hand between two frames is not somebody showing) */
  for (let k = 0; k < 3; k++) { await E(`DARK.force=3;__frame(0);0`); G3.push(await see(D)); await E(`DARK.force=2;__frame(0);0`); G2.push(await see(D)) }
  await E(`DARK.force=3;__frame(0);0`);
  const mid = L => Object.fromEntries(Object.keys(L[0]).map(k => [k, L.map(o => o[k]).sort((a, b) => a - b)[1]])), p3 = mid(G3), p2 = mid(G2);
  ok(D.every(d => p3[d] <= p2[d] * 1.25 + 1.5), 'and nobody shows better in it', 'pitch black ' + s(p3) + ' | very dark ' + s(p2));
}
/* somebody by a burning torch on the ground, 16 m off in the dark; lightning; goggles */
await E(`__set(1,null);{const p=[__P.o[0]+__P.D[0]*17+.6,0,__P.o[1]+__P.D[2]*17];p[1]=terrainH(p[0],p[2]);window.__it={id:G.nid++,k:'torch',p,lit:1,fuel:TORCH_T,y:0};G.items.push(__it)};0`);
const fi = await see([16], 'fp-fire'); ok(fi[16] > 8, 'somebody by a fire shows from far off', s(fi)); await E(`G.items=G.items.filter(i=>i!==__it);0`);
await E(`WXN.force.fl=1;0`); const li = await see([14], 'fp-lightning'); ok(li[14] > 5, 'lightning shows the wood for a moment', s(li)); await E(`WXN.force.fl=0;0`);
await E(`G.me.nvg={k:'nvg'};0`); const nv = await see([10], 'fp-goggles'); ok(nv[10] > 8, 'night vision goggles see in it', s(nv)); await E(`G.me.nvg=null;0`);
/* the same darkness one step up, for scale: unlit people show further there */
await E(`DARK.force=1;0`); const d1 = await see([2.5, 7], 'fp-default'); ok(d1[7] > 2, 'on a default night the same person shows at 7 m (nothing changed there)', s(d1));
await g.close();
/* the monster and its sight */
const m = await boot({out: dir || '.shots-pitch', role: 'm', w: +arg('w', 844), h: +arg('h', 390), day: false, quality: 'low', seed: 11, pre: SAME_WOOD});
const r = await m.E(`(()=>{$('hud').hidden=true;WX.settle=1;WX.force=0;DARK.force=3;window.__NOPOST=1;const me=G.me,h=hunters()[0];for(const e of G.ents)e.ai=null;me.pow=1;me.eye=1;S.fp=1;const L=[];
 for(let k=0;k<400&&!L.length;k++){const a=k*2.4,x=me.pos[0]+cos(a)*k*.3,z=me.pos[2]+sin(a)*k*.3;if(waterAt(x,z)!=null)continue;for(let q=0;q<8&&!L.length;q++){const t=q/8*TAU;if(los([x,terrainH(x,z)+2.4,z],[x+sin(t)*18,terrainH(x+sin(t)*18,z+cos(t)*18)+1.2,z+cos(t)*18]))L.push(x,z,t)}}
 me.pos=[L[0],terrainH(L[0],L[1]),L[1]];IN.yaw=me.yaw=me.look=L[2];IN.pitch=-.05;const go=on=>{const X=L[0]+sin(L[2])*(on?18:-200),Z=L[1]+cos(L[2])*(on?18:-200);h.pos=[X,terrainH(X,Z),Z];h.lt=null;h.state='ok';for(let i=0;i<3;i++){for(const e of G.ents)e.ai=null;tick(1/30);me.pos=[L[0],terrainH(L[0],L[1]),L[1]]}T0=900;draw(0);const w=gl.drawingBufferWidth,q=gl.drawingBufferHeight,a=new Uint8Array(w*q*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,q,gl.RGBA,gl.UNSIGNED_BYTE,a);let s=0,n=0,mx=0;for(let y=floor(q*.3);y<q*.7;y++)for(let x=floor(w*.4);x<w*.6;x++){const v=a[(y*w+x)*4]+a[(y*w+x)*4+1]+a[(y*w+x)*4+2];s+=v/3;n++;mx=max(mx,v/3)}return{mean:+(s/n).toFixed(1),max:+mx.toFixed(0)}};const B=go(0),A=go(1);return JSON.stringify({with:A,without:B})})()`);
if (dir) await m.shot('monster-sight');
const R = JSON.parse(r); ok(R.with.max > R.without.max + 40 && R.without.mean > 8, "the monster's own sight sees the wood, and somebody warm 18 m off, in pitch black", r);
await m.close();
console.log(fails ? fails + ' FAILED' : 'pitch black ok'); process.exit(fails ? 1 : process.exitCode || 0);
