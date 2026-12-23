// Draws the pictures of Quick build (src/js/93c-quick-art.js) from the game's own people: each pose is rendered by the
// portrait studio (95a), and its light is cut into three flat tones, traced and written down as small vector shapes.
// So they are sharp at any size, there the moment the pop-up opens, and never out of proportion with the real bodies.
// Run it again when the ready-made people (39-stats BUILDS), the body or the clothes change:
//   node scripts/build.mjs && node scripts/bake-quick-art.mjs [previewDir] && node scripts/build.mjs
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = resolve(process.argv[2] || '.shots-quick-art'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await b.newPage({viewport: {width: 500, height: 400}}); p.setDefaultTimeout(0);
p.on('pageerror', e => { console.error('page error', e.message); process.exit(1) });
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; localStorage.setItem('gw_q', '"low"') });
/* the same dice every time, so that the same people come out */
await p.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647 });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);

/* the poses. b: a ready-made body; ap: the look; run: metres a second; cr: crouched; lt, tool: in their hands; yaw: turned;
   someone who moves is taken at the moment of their stride with the most room between the legs, no wider than a card */
const plain = {sx: 0, hat: 0, f: 0, ol: 0, sc: 0, hair: 2, beard: 0, top: 2, c1: 3, pc: 4, sk: 1, tc: 11};
const POSES = {
  woman: {ap: {sx: 1, hair: 3, hc: 2}, yaw: .5}, man: {ap: {}, yaw: .35},
  short: {t: -.9, ap: {hair: 1}, yaw: .3}, middle: {t: 0, ap: {}, yaw: .3}, tall: {t: .9, ap: {}, yaw: .3},
  fast: {t: .1, ap: {b: -.4}, run: 5.5, yaw: 1.05}, both: {ap: {}, yaw: .7, run: 1.7}, strong: {ap: {b: .85}, tool: 'axe', yaw: .4},
  quiet: {ap: {b: -.4, hat: 1}, cr: 1, run: .8, yaw: .9}, tough: {ap: {b: .75, hair: 0, beard: 2}, yaw: .05},
  dark: {ap: {ol: 3, hat: 3, f: 4}, cr: 1, yaw: .6}, warm: {ap: {ol: 5, oc: 2, hat: 5, sc: 1, bc: 8, hair: 3}, yaw: .3}, guard: {ap: {hat: 6, f: 0, top: 0, sh: 2, b: .2}, yaw: .3},
  b0: {b: 0, yaw: .35}, b1: {b: 1, yaw: .6, lt: 'flash', run: 1.4}, b2: {b: 2, ap: {hair: 0, beard: 2}, yaw: .1}, b3: {b: 3, run: 5.2, yaw: 1.05}, b4: {b: 4, cr: 1, run: .8, yaw: .8, ap: {hat: 3}}, b5: {b: 5, yaw: .85, tool: 'shotgun', aim: 1, ap: {hat: 4}},
};
await E(`window.__plain=${JSON.stringify(plain)};window.__pose=null;
portPerson=function(ap,yaw){const P=window.__pose,e=mkHunter0({id:9990,ap:cleanAp(ap),name:''});
  e.lt=P.lt?{id:9001,k:P.lt,lit:0,fuel:9}:null;e.tool=P.tool?{id:9002,k:P.tool,ammo:0}:null;e.yaw=e.look=yaw;e.pitch=-.03;e.crouch=!!P.cr;e.aim=P.aim?1:0;refreshHold(e);window.__ent=e;
  const n=60+(P.at||0),v=P.run||0;e.seed=1;e.vel=[sin(yaw)*v,0,cos(yaw)*v];
  for(let i=n;i>=0;i--){e.pos=[-e.vel[0]*i/60,0,-e.vel[2]*i/60];e.rig.update(e,1/60,()=>0)}return e};
/* one tone: the outline of everything over a level, as closed loops, simplified */
window.__trace=(F,W,H,lv,minA,eps)=>{
  const at=(x,y)=>x<0||y<0||x>=W||y>=H?0:F[y*W+x],seg=new Map(),K=(x,y)=>x.toFixed(2)+','+y.toFixed(2);
  const add=(a,b)=>{const k=K(...a);(seg.get(k)||seg.set(k,[]).get(k)).push([a,b])};
  for(let y=-1;y<H;y++)for(let x=-1;x<W;x++){
    const a=at(x,y),b=at(x+1,y),c=at(x+1,y+1),d=at(x,y+1),m=(a>lv?8:0)|(b>lv?4:0)|(c>lv?2:0)|(d>lv?1:0);if(!m||m==15)continue;
    const f=(p,q)=>(lv-p)/(q-p||1e-6),T=[x+f(a,b),y],R=[x+1,y+f(b,c)],B=[x+f(d,c),y+1],L=[x,y+f(a,d)];
    const S={1:[[B,L]],2:[[R,B]],3:[[R,L]],4:[[T,R]],5:[[T,L],[B,R]],6:[[T,B]],7:[[T,L]],8:[[L,T]],9:[[B,T]],10:[[L,B],[R,T]],11:[[R,T]],12:[[L,R]],13:[[B,R]],14:[[L,B]]}[m];
    for(const s of S)add(...s)}
  const loops=[];
  for(const [k,L] of seg)while(L.length){let s=L.pop();const P=[s[0]];let g=0;while(g++<20000){P.push(s[1]);const N=seg.get(K(...s[1]));if(!N||!N.length)break;s=N.pop()}loops.push(P)}
  const area=P=>{let s=0;for(let i=0;i<P.length-1;i++)s+=P[i][0]*P[i+1][1]-P[i+1][0]*P[i][1];return s/2};
  const rdp=(P,i,j,keep)=>{const[a,b]=[P[i],P[j]],l=hypot(b[0]-a[0],b[1]-a[1]);let m=0,mi=0;for(let k=i+1;k<j;k++){const q=P[k],d=l<1e-6?hypot(q[0]-a[0],q[1]-a[1]):abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/l;if(d>m){m=d;mi=k}}if(m>eps){keep.add(mi);rdp(P,i,mi,keep);rdp(P,mi,j,keep)}};
  return loops.filter(P=>abs(area(P))>minA).map(P=>{const keep=new Set([0,P.length-1]);const h=P.length>>1;keep.add(h);rdp(P,0,h,keep);rdp(P,h,P.length-1,keep);return[...keep].sort((a,b)=>a-b).slice(0,-1).map(i=>P[i])});
};0`);
const take = async (n, P) => {
  return JSON.parse(await E(`(()=>{const P=window.__pose=${JSON.stringify(P)};let ap=cleanAp({...window.__plain,...(P.ap||{})});if(P.t!=null)ap=cleanAp({...ap,h:hOfTall(1+TALL_SPAN*P.t,ap)});if(P.b!=null)ap=apOfBuild(BUILDS[P.b],ap);
    KITQ.now=1;const W=520,H=520,cv=portDraw(ap,{frame:'full',w:W,h:H,dpr:1,yaw:P.yaw||0,ex:1.6}),D=cv.getContext('2d').getImageData(0,0,W,H).data;
    let A=new Float32Array(W*H),L=new Float32Array(W*H);for(let i=0;i<W*H;i++){A[i]=D[i*4+3]/255;L[i]=A[i]*(.35*D[i*4]+.5*D[i*4+1]+.15*D[i*4+2])/255}
    const blur=(F,r)=>{for(let k=0;k<2;k++)for(const [dx,dy] of [[1,0],[0,W]]){const G=new Float32Array(F.length),s=dx||dy;for(let i=0;i<F.length;i++){let t=0,c=0;for(let j=-r;j<=r;j++){const v=F[i+j*s];if(v!=null){t+=v;c++}}G[i]=t/c}F=G}return F};
    const A1=blur(A,1),L1=blur(L,2);
    const v=[...L1].filter((x,i)=>A1[i]>.6).sort((a,b)=>a-b),q=t=>v[floor(v.length*t)];
    const k=tallOf(ap)*HUMAN_H/(.58*1.2*.42*2)/1; // for scale
    /* what they hold (the studio draws people only): flat shapes along the grip of the hand, seen by the same camera */
    const held=[];if(P.tool){const w=__ent.rig.w,k=sizeOf(__ent)*HUMAN_H,ty=.53*k,hy=.58*1.2,cam=[0,ty+4.2*.03*4,4.2*k/1.76+.1],VP=M4.mul(M4.persp(hy*.42,hy*.42,.1,30),M4.look(cam,[0,ty,0],[0,1,0]));
      const px=q=>{const v=[0,1,3].map(i=>VP[i]*q[0]+VP[4+i]*q[1]+VP[8+i]*q[2]+VP[12+i]);return[(v[0]/v[2]*.5+.5)*W,(.5-v[1]/v[2]*.5)*H]};
      const h=w.haR,g=norm(w.grR),A=px(h),B=px(add(h,g)),l=hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0]),(B[1]-A[1])],n=[-u[1]/l,u[0]/l],q=(a,b)=>[A[0]+u[0]*a+n[0]*b,A[1]+u[1]*a+n[1]*b];
      /* axe: a shaft and a head at its far end; gun: the stock at the shoulder, the barrel ahead */
      held.push(...(P.tool=='axe'?[[1,[q(-.38,-3.2),q(.52,-3.2),q(.52,3.2),q(-.38,3.2)]],[2,[q(.38,-6),q(.36,-17),q(.40,-30),q(.55,-29),q(.55,-15),q(.53,8),q(.40,8)]]]:
        [[1,[q(-.34,2),q(-.32,14),q(-.08,7),q(.05,6),q(.05,-1),q(-.1,-2)]],[2,[q(.02,-3),q(.62,-3),q(.62,3),q(.02,3)]],[1,[q(.12,3),q(.38,3),q(.38,7),q(.12,7)]]]))}
    return JSON.stringify({held,k:tallOf(ap),w:W,h:H,url:cv.toDataURL(),tones:[__trace(A1,W,H,.5,60,.9),__trace(L1,W,H,q(.52),70,1),__trace(L1,W,H,q(.84),46,.9)]})})()`));
};
/* only=fast,b3: draw these again, keep the rest as they are */
const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
const ART = only.length ? Function(readFileSync(resolve('src/js/93c-quick-art.js'), 'utf8') + ';return QB_ART')() : {};
/* a stride: the widest gap between two parts of the figure at shin and knee height, in the units of the picture */
const stride = r => {
  const L = r.tones[0], q = L.flat(), k = .5 * r.k, xs = q.map(v => v[0]), ys = q.map(v => v[1]), y1 = Math.max(...ys), h = y1 - Math.min(...ys); let g = 0;
  if ((Math.max(...xs) - Math.min(...xs)) * k > 100) return -1;
  for (const f of [.12, .18, .24, .3]) { const y = y1 - h * f + .013, X = []; for (const P of L) P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (a[1] > y != b[1] > y) X.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) }); X.sort((a, b) => a - b); for (let i = 1; i + 1 < X.length; i += 2) g += Math.max(0, X[i + 1] - X[i]) * k }
  return g;
};
for (const [n, P] of Object.entries(POSES)) {
  if (only.length && !only.includes(n)) continue;
  let r = null, best = -2;
  for (let at = 0; at < (P.run ? 44 : 1); at += 4) { const q = await take(n, {...P, at}), v = stride(q); if (v > best) { r = q; best = v } }
  /* metres to one scale for all: the picture is 1.0 person high whatever their height, so it is scaled by it. The feet stand on y = 0 */
  for (const [i, P] of r.held) { r.tones[0].push(P); r.tones[i].push(P) }
  const S = .5 * r.k, all = r.tones[0].flat(), y1 = Math.max(...all.map(q => q[1])), xs = all.map(q => q[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const path = L => L.map(P => { let s = '', px, py; for (const [x, y] of P) { const X = Math.round((x - cx) * S), Y = Math.round((y - y1) * S); if (!s) s = `M${X} ${Y}`; else if (X != px || Y != py) s += `l${X - px} ${Y - py}`; px = X; py = Y } return s.replace(/ -/g, '-') + 'z' }).join('');
  const tones = r.tones.map(path), w = Math.round((Math.max(...xs) - Math.min(...xs)) * S), h = Math.round((y1 - Math.min(...all.map(q => q[1]))) * S);
  ART[n] = [w, h, ...tones]; writeFileSync(`${out}/${n}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(n, w, h, tones.map(t => t.length).join(' '));
}
writeFileSync(resolve('src/js/93c-quick-art.js'), `/* ===== The pictures of Quick build: made by scripts/bake-quick-art.mjs, do not edit =====
   The game's own people, traced. Each: [width, height, the whole figure, its lit side, its brightest edges], feet at y = 0,
   the middle at x = 0, all to one scale (so a short person is a short picture). Drawn by qbArt (93d-quick-build). */
const QB_ART = {\n${Object.entries(ART).map(([n, a]) => `  ${n}: ${JSON.stringify(a)},`).join('\n')}\n};\n`);
const cell = ([w, h, a, m, l]) => `<svg viewBox="-70 -215 140 225" width="210" height="337" style="background:#0e110f"><path d="${a}" fill="#4a4338"/><path d="${m}" fill="#8f7c62" /><path d="${l}" fill="#f0c79a"/></svg>`;
await p.close(); const v = await b.newPage({viewport: {width: 1300, height: 1060}}); await v.setContent('<body style="margin:6px;background:#060807">' + Object.values(ART).map(cell).join(''));
await v.screenshot({path: out + '/sheet.png'}); await b.close();
