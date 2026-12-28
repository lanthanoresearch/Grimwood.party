// Draws the picture of everything there is to pick on the character screen (src/js/93d-thing-pics.js says which and in what
// order) with the game's own renderer, and writes them side by side into assets/ui/things.webp. What is worn is drawn on a
// grey figure: each picture is taken twice, with the thing and without it, and only what differs keeps its colours.
//   node scripts/build.mjs && node scripts/bake-thing-pics.mjs [a png of all of them, to look at]
// ADD=map,knife: only those are drawn, onto the file as it is (a new thing goes at the end of THPIC.of). ONLY=map: only a look, nothing is written.
import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url'; import {mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root = dirname(dirname(fileURLToPath(import.meta.url))), require = createRequire(import.meta.url), {chromium} = require('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 640, height: 360}}); p.setDefaultTimeout(0);
p.on('pageerror', e => { console.error('page error: ' + e.message); process.exitCode = 1 });
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto(pathToFileURL(join(root, 'index.html')).href); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`(()=>{
 const {w,h,cols,of}=THPIC,N={w,h,dpr:2},sheet=document.createElement('canvas');sheet.width=w*cols;sheet.height=h*Math.ceil(of.length/cols);window.__sheet=sheet;
 /* the figure: average, no hair, plain clothes, empty hands */
 const BASE={...AP0,hair:0,st:1,sh:3,c1:7,pc:4,sk:2};
 /* daylight-white lamps: under the portraits' warm one everything looks bronze */
 const light=portLight;portLight=(...a)=>{const u=light(...a);u.uLC.set([10.5,9.6,8.4],0);u.uLC.set([4.4,4.8,5.6],3);u.uLC.set([1.7,1.6,1.5],6);return u};
 /* what each kind is worn over, its colour there, and how it is framed (else 95a PORT_CLOSE) */
 const ON={hat:{tc:6},sc:{bc:0},f:{bc:0},top:{c1:4},ol:{oc:0},gl:{},sh:{},hair:{hc:2},beard:{hc:2}},NOT={top:{top:1,c1:7},sh:{sh:3},gl:{gl:0}};
 const FR={hair:'hat',beard:'f',top:'top'};
 /* (an own colour for each shirt: four of one colour could not be told apart) */
 const COL={top0:{c1:3},top1:{c1:0},top2:{c1:8},top3:{c1:4},hat2:{tc:2},hat3:{tc:4},hat4:{tc:6},hat7:{tc:1},hat8:{tc:2},hat1:{tc:0},hat5:{tc:9},f1:{bc:0},f8:{bc:0}};
 PORT_CLOSE.pcap={y:.93,h:.24,yaw:.62,tilt:.12};PORT_CLOSE.pface={y:.915,h:.2,yaw:.5,tilt:.03};PORT_CLOSE.pneck={y:.83,h:.27,yaw:.3,tilt:.06};PORT_CLOSE.ptop={y:.69,h:.46,yaw:.3,tilt:.05};PORT_CLOSE.pover={y:.645,h:.66,yaw:.4,tilt:.05};PORT_CLOSE.peyes={y:.935,h:.135,yaw:.45,tilt:.02};PORT_CLOSE.pfeet={y:.06,h:.27,yaw:.85,tilt:.4};PORT_CLOSE.plens={y:.925,h:.1,yaw:.42,tilt:.04};PORT_CLOSE.phand={...PORT_CLOSE.gl,h:.125,far:.055};
 const CAM={hat:'pcap',hair:'pcap',beard:'pface',f:'pface',sc:'pneck',top:'ptop',ol:'pover',sh:'pfeet',gl:'phand'};
 const THINGS={helm:['sg',2,'pcap'],nvg:['fg',1,'peyes'],thg:['fg',2,'peyes']};
 const px=c=>c.getContext('2d').getImageData(0,0,c.width,c.height);
 const worn=async(ap,cam)=>{ap=cleanAp(ap);for(let i=0;i<4000&&!kitHas(wornAp(ap));i++){kitPump(40);if(i%8==7)await new Promise(r=>setTimeout(r,0))}return px(portDraw(ap,{close:cam,...N,ex:2.6}))};
 /* the same person in the same place, dressed otherwise: nothing but the clothes may differ */
 const again=async(ap,cam)=>{ap=cleanAp(ap);const e=PORT.ent,up=e.rig.update;for(let i=0;i<4000&&!kitHas(wornAp(ap));i++){kitPump(40);if(i%8==7)await new Promise(r=>setTimeout(r,0))}e.ap=wornAp(ap);headGearOf(e);PORT.key=portKey(ap);e.rig.update=()=>{};try{return px(portDraw(ap,{close:cam,...N,ex:2.6}))}finally{e.rig.update=up;PORT.key=''}};
 /* the decoy as it stands when it is set up, not the canister it is carried in */
 const decoyPic=()=>{const W=w*2,H=h*2,F=portTarget(W,H),L=[],half=.052;decoyProps({up:1,p:[0,0,0],yaw:.35,su:1},L);
  const cam=[0,1.15,16],at=[0,.88,0],VP=M4.mul(M4.persp(half*W/H,half,1,60),M4.look(cam,at,[0,1,0]));
  gl.bindFramebuffer(gl.FRAMEBUFFER,F.ms||F.read);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.useProgram(PR.st.p);setU(PR.st,{...portLight(cam,VP,1),...wxU(),uMoss:0,uFR:0,uTreeS:0,uBend:0,uWd:WXN.uW});
  for(const q of L){iN=0;push(q.p[0],q.p[1],q.p[2],1,q.q,...(q.s||[1,1,1]),.4);gl.bindBuffer(gl.ARRAY_BUFFER,instB);gl.bufferData(gl.ARRAY_BUFFER,iA.subarray(0,IF),gl.DYNAMIC_DRAW);drawI(MS[q.m],0,1)}
  return portOut(F,W,H,{ex:4})};
 /* the map is opened out: the same sheet the woods have (36c), along its folds. Its lines are thick, for a picture this small */
 const mapPic=()=>{const run=it=>{let r;do r=it.next();while(!r.done);return r.value},n=720,L=document.createElement('canvas');L.width=L.height=n;const c=L.getContext('2d');
  const I=document.createElement('canvas');I.width=I.height=n;run(inkSheetGen(I.getContext('2d'),MAP_V,2.6));c.drawImage(run(inkPaperGen(n,n)),0,0,n,n);c.drawImage(I,0,0);
  const W=w*4,H=h*4,t=document.createElement('canvas'),g=t.getContext('2d');t.width=W;t.height=H;const pw=W*.2,ph=H*.8,x0=(W-4*pw)/2,y0=H*.12,dy=H*.055;g.imageSmoothingQuality='high';
  /* four fields side by side, each leaning the other way */
  for(let q=0;q<4;q++){const up=q%2;g.save();g.transform(1,(up?-1:1)*dy/pw,0,1,x0+q*pw,y0+(up?dy:0));g.drawImage(L,q*n/4,0,n/4,n,0,0,pw+.6,ph);const G=g.createLinearGradient(0,0,pw,0);G.addColorStop(0,up?'rgba(20,14,6,.38)':'rgba(20,14,6,.04)');G.addColorStop(1,up?'rgba(20,14,6,.16)':'rgba(20,14,6,.10)');g.fillStyle=G;g.fillRect(0,0,pw+.6,ph);g.restore()}
  return px(t)};
 window.__one=async i=>{
  const key=of[i],m=key.match(/^([a-z]+)(\\d+)$/),x=(i%cols)*w,y=Math.floor(i/cols)*h,g=sheet.getContext('2d'),t=document.createElement('canvas');let D;
  /* (a cell is replaced, never drawn over: ADD runs on the old sheet) */
  g.clearRect(x,y,w,h);
  if(!THINGS[key]&&(!m||!CAM[m[1]])){const raw=key=='map'?mapPic():key=='decoy'?decoyPic():thingDraw(CARRY_TO[key]||key,{...N,w:w*.94,h:h*.94});D=raw&&raw.data?raw:px(raw);t.width=D.width;t.height=D.height;t.getContext('2d').putImageData(D,0,0);g.imageSmoothingQuality='high';g.drawImage(t,x+w*.03,y+h*.03,w*.94,h*.94);
   /* a torch burns */
   if(key=='torch'){const fl=(X,Y,a,b,c)=>{g.save();g.translate(X,Y);g.scale(a,b);const G=g.createRadialGradient(0,.35,0,0,0,1);c.forEach((s,i)=>G.addColorStop(i/(c.length-1),s));g.fillStyle=G;g.beginPath();g.moveTo(0,-1.35);g.bezierCurveTo(.28,-.7,.85,-.3,.8,.3);g.bezierCurveTo(.76,.95,-.76,.95,-.8,.3);g.bezierCurveTo(-.82,-.15,-.3,-.5,0,-1.35);g.fill();g.restore()};const X=x+w*.505,Y=y+h*.27;g.globalCompositeOperation='lighter';const H=g.createRadialGradient(X,Y,2,X,Y,40);H.addColorStop(0,'rgba(255,140,40,.4)');H.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=H;g.fillRect(x+4,y,w-8,h*.7);g.globalCompositeOperation='source-over';fl(X,Y,16,21,['rgba(255,214,120,1)','rgba(255,150,40,.95)','rgba(232,90,20,.55)','rgba(200,60,10,0)']);fl(X,Y+5,8,12,['rgba(255,252,225,1)','rgba(255,232,150,.9)','rgba(255,190,80,0)'])}
   return key}
  const [f,n,cam]=THINGS[key]||[m[1],+m[2],/^f[567]$/.test(key)?'plens':CAM[m[1]]],none={...BASE,...(NOT[f]||{})},on={...none,...ON[f],...COL[key],[f]:n},bare=f=='gl'&&!n||f=='sh'&&n==3||f=='hair'&&!n,A=await worn(on,cam),B=f=='top'?await again({...on,c1:on.c1==11?8:11},cam):n?await again({...on,[f]:NOT[f]?NOT[f][f]:0},cam):f=='sh'?await again({...on,sh:3},cam):null;
  /* bare hands, bare feet, a shaven head: all of it is the thing. A shirt is where its colour shows */
  const W=A.width,H=A.height,M=new Float32Array(W*H);
  for(let q=0;q<W*H;q++){const o=q*4;let d=0;if(B)for(let c=0;c<4;c++)d=Math.max(d,Math.abs(A.data[o+c]-B.data[o+c]));M[q]=bare?1:Math.min(1,Math.max(0,(d-7)/16))}
  /* small holes in what differs are filled (a hat's shadow side can happen to look like the head) */
  const blur=(S,r)=>{const o=new Float32Array(W*H);for(const v of [0,1]){const I=v?o.slice():S;for(let yy=0;yy<H;yy++)for(let xx=0;xx<W;xx++){let s=0,k=0;for(let a=-r;a<=r;a++){const X=v?xx:xx+a,Y=v?yy+a:yy;if(X>=0&&X<W&&Y>=0&&Y<H){s+=I[Y*W+X];k++}}o[yy*W+xx]=s/k}}return o};
  const S=blur(M,3);
  for(let q=0;q<W*H;q++){const o=q*4,a=A.data[o+3]/255,k=bare?1:Math.min(1,Math.max(M[q]*.35+S[q]*1.3-.2,0)),l=.3*A.data[o]+.59*A.data[o+1]+.11*A.data[o+2];
   /* the figure: grey, dim, fading out towards the edges of the picture */
   const xx=q%W/W*2-1,yy=(q/W|0)/H*2-1,e=Math.max(0,1-Math.max(0,(Math.hypot(xx*.92,yy)-.62)/.42)),gr=[l*.5+14,l*.48+13,l*.45+12],edge=Math.max(0,1-Math.max(0,(Math.max(Math.abs(xx),Math.abs(yy))-.86)/.14));
   /* (glasses' lenses let the light through and sunglasses' do not; both are as good as mirrors to this lamp) */
   const lens=key=='f6'?.3+.25*(l>215):1.12;
   for(let c=0;c<3;c++)A.data[o+c]=gr[c]*(1-k)+Math.min(255,A.data[o+c]*lens)*k;A.data[o+3]=255*a*(k*edge+(1-k)*.8*e)}
  t.width=W;t.height=H;t.getContext('2d').putImageData(A,0,0);g.imageSmoothingQuality='high';g.drawImage(t,x,y,w,h);return key};
 return of.length})()`);
const add = process.env.ADD, n = await E('THPIC.of.length'), only = add ? null : process.env.ONLY ? process.env.ONLY.split(',') : null, keys = await E('THPIC.of'), of = add ? add.split(',') : only;
if (add) await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); window.__sheet.getContext('2d').drawImage(i, 0, 0) }, 'data:image/webp;base64,' + readFileSync(join(root, 'assets/ui/things.webp')).toString('base64'));
for (let i = 0; i < n; i++) { if (of && !of.some(o => add ? keys[i] == o : keys[i].startsWith(o))) continue; await p.evaluate(i => window.__one(i), i); process.stdout.write(keys[i] + ' ');
  /* (a thing whose surface is made only in the woods comes out as nothing at all: say so) */
  if (await p.evaluate(`(()=>{const w=${await E('THPIC.w')},h=${await E('THPIC.h')},c=${await E('THPIC.cols')},d=window.__sheet.getContext('2d').getImageData(${i}%c*w,Math.floor(${i}/c)*h,w,h).data;let n=0;for(let q=3;q<d.length;q+=4)n+=d[q]>40;return n<60})()`)) { console.error('\nnothing to be seen: ' + keys[i]); process.exit(1) } }
console.log();
const [webp, png] = await p.evaluate(() => [window.__sheet.toDataURL('image/webp', .86), window.__sheet.toDataURL('image/png')]);
await b.close();
const bytes = u => Buffer.from(u.split(',')[1], 'base64');
if (process.argv[2]) writeFileSync(process.argv[2], bytes(png));
if (!only) {
  mkdirSync(join(root, 'assets/ui'), {recursive: true}); writeFileSync(join(root, 'assets/ui/things.webp'), bytes(webp));
  /* its address changes with it: browsers keep assets for a day */
  const f = join(root, 'src/js/93d-thing-pics.js'), v = createHash('sha256').update(bytes(webp)).digest('hex').slice(0, 6);
  writeFileSync(f, readFileSync(f, 'utf8').replace(/(const THPIC = \{v: )[^,]+/, `$1'${v}'`));
  console.log('things.webp', bytes(webp).length, 'bytes, version', v);
}
