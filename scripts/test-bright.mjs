// The Brightness setting is not a way to see more (docs/work/clear-screen.md; owner, message 133: "you really just see
// brighter black pixels"). It works on the finished picture: the same frame at every setting must be the default frame
// put through one curve that is nowhere steeper than the default, in levels and in lightness as the eye has it, so nothing stands out more than it did, and
// black becomes a lighter, flat black. Measured on the picture as it leaves the graphics card: the whole tone curve, and a
// dark trunk against the dark ground beside it. The same check for the graphics settings and for the accessibility
// options: none of them brings a trunk out of the dark.
// Usage: node scripts/build.mjs && node scripts/test-bright.mjs [shots=dir]
import {boot} from './lib-gp.mjs';
const dir = (process.argv.find(a => a.startsWith('shots=')) || '').slice(6);
process.env.QA_NOAUDIO = '1';
/* the same wood every time: the night's random name comes out the same */
const SAME_WOOD = `crypto.getRandomValues=a=>{for(let i=0;i<a.length;i++)a[i]=(i*37+11)&255;return a}`;
let fails = 0; const ok = (c, what, got = '') => { console.log((c ? 'ok   ' : 'FAIL ') + what + (got === '' ? '' : '   (' + got + ')')); if (!c) fails++ };
const SETUP = `(()=>{$('hud').hidden=true;window.__NOPOST=1;WX.settle=1;WX.force=0;WXN.force={r:0,w:.2,f:0,s:0,calm:0,shut:0,wet:0,hush:0,fl:0};DARK.force=1;G.t=G.len*.45;for(const e of G.ents)e.ai=null;
 /* a thick trunk 5 m off with bare ground beside it, on flat land in the wood, looked at from eye height */
 let best=null;for(let cz=-4;cz<=4;cz++)for(let cx=-4;cx<=4;cx++)for(const t of chunk(cx,cz).trees){if(best||hypot(t.x,t.z)<40||PLIGHTS.some(l=>hypot(l.x-t.x,l.z-t.z)<60)||REGL.some(r=>(r.t=='lamp'||r.t=='camp')&&hypot(r.x-t.x,r.z-t.z)<70))continue;const r=t.r||0;if(r<.2)continue;
  for(let q=0;q<8&&!best;q++){const a=q/8*TAU,c=[t.x+sin(a)*5,0,t.z+cos(a)*5];c[1]=terrainH(c[0],c[2])+1.6;if(waterAt(c[0],c[2])!=null||abs(terrainH(c[0],c[2])-terrainH(t.x,t.z))>.5)continue;let clear=true;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const u of chunk(floor(t.x/CH)+i,floor(t.z/CH)+j).trees)if(u!==t&&(hypot(u.x-c[0],u.z-c[2])<2.5||hypot(u.x-t.x,u.z-t.z)<2.2))clear=false;if(clear)best={t,c}}}
 if(!best)return 'none';window.__B=best;const p=best.t,D=norm([p.x-best.c[0],terrainH(p.x,p.z)+.7-best.c[1],p.z-best.c[2]]);CAMV.force=[best.c,D,.62];S.fp=0;G.me.pos=[p.x+300,0,p.z+300];G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);
 /* a level as the eye takes it: CIE lightness, 0 to 100 */
 window.__Ls=v=>{v/=255;const y=v<=.04045?v/12.92:pow((v+.055)/1.055,2.4);return y>.008856?116*Math.cbrt(y)-16:903.3*y};
 window.__grab=()=>{T0=1000;__seed(5)/* the flame flickers the same way */;S.time=0;draw(0);const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return{a,w,h}};
 /* mean levels: the trunk in the middle of the picture, and the ground to both sides of its foot (fractions of the picture, from the bottom) */
 window.__tg=()=>{const{a,w,h}=__grab(),m=(x0,x1,y0,y1)=>{let s=0,n=0;for(let y=floor(y0*h);y<y1*h;y++)for(let x=floor(x0*w);x<x1*w;x++){const i=(y*w+x)*4;s+=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];n++}return s/n};
  const T=m(.485,.515,.48,.62),L=(m(.3,.42,.22,.36)+m(.58,.7,.22,.36))/2;let s=0;for(let i=0;i<w*h;i++)s+=.2126*a[i*4]+.7152*a[i*4+1]+.0722*a[i*4+2];return{trunk:+T.toFixed(2),ground:+L.toFixed(2),diff:+abs(T-L).toFixed(2),eye:+abs(__Ls(T)-__Ls(L)).toFixed(2),mean:+(s/w/h).toFixed(2)}};
 for(let i=0;i<4;i++){for(const e of G.ents)e.ai=null;tick(1/30)}return 'ok'})()`;
const g = await boot({out: dir || '.shots-bright', w: 640, h: 400, day: false, quality: 'low', seed: 11, pre: SAME_WOOD}); let {E} = g;
ok(await E(SETUP) == 'ok', 'a trunk in the dark was found');
const same = async () => { await E(`window.__A=__grab();0`); return E(`(()=>{const b=__grab().a,a=__A.a;let m=0;for(let i=0;i<a.length;i++)m=max(m,abs(a[i]-b[i]));return m})()`) };
ok(await same() <= 1, 'the same frame drawn twice is the same picture');
await E(`S.bright=1;window.__A=__grab();0`);
for (const lv of (process.argv.find(a => a.startsWith('dark=')) || 'dark=0,1,3').slice(5).split(',').map(Number)) for (const torch of [0, 1]) {
  await E(`DARK.force=${lv};{const me=G.me,c=__B.c;me.pos=${torch} ?[c[0],c[1]-1.6,c[2]]:[c[0]+300,c[1],c[2]];me.lt=${torch}?{id:G.nid++,k:'torch',fuel:TORCH_T,lit:1}:null;me.tool=null;refreshHold(me)};for(let i=0;i<3;i++)tick(1/60);S.bright=1;__grab();window.__A=__grab();window.__D=__tg();0`);
  const base = JSON.parse(await E(`JSON.stringify(__D)`)), nm = ['Moonlit', 'Dark', '', 'Pitch black'][lv] + (torch ? ', a torch' : ', no light');
  for (const b of [.6, .8, 1.2, 1.5, 1.8]) {
    /* the tone curve: for every level of the default picture, the mean level it became; and how far off a level ever is */
    const r = JSON.parse(await E(`(()=>{S.bright=${b};const B=__grab().a,A=__A.a,s=new Float64Array(256),n=new Float64Array(256),lo=new Float64Array(256).fill(1e9),hi=new Float64Array(256).fill(-1);for(let i=0;i<A.length;i++){if(i%4==3)continue;const v=A[i];s[v]+=B[i];n[v]++;lo[v]=min(lo[v],B[i]);hi[v]=max(hi[v],B[i])}
      const P=[];let sp=0;for(let v=0;v<256;v++)if(n[v]>20){P.push([v,s[v]/n[v]]);sp=max(sp,hi[v]-lo[v])}let st=0,se=0;for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)if(P[j][0]-P[i][0]>=6){st=max(st,(P[j][1]-P[i][1])/(P[j][0]-P[i][0]));se=max(se,(__Ls(P[j][1])-__Ls(P[i][1]))/(__Ls(P[j][0])-__Ls(P[i][0])))}return JSON.stringify({black:P[0],steep:+st.toFixed(3),eye:+se.toFixed(3),spread:sp,tg:__tg()})})()`));
    ok(r.steep <= 1.06 && r.eye <= 1.06/* (whole levels: a little over 1 is rounding) */ && r.spread <= 2, `${nm}, brightness ${b}: one curve for the whole picture, nowhere steeper`, `steepest ${r.steep}, to the eye ${r.eye}${r.spread > 2 ? ', apart by ' + r.spread : ''}, black ${r.black.map(v => +v.toFixed(1)).join(' -> ')}`);
    ok(r.tg.diff <= base.diff + .3 && r.tg.eye <= base.eye + .15 && (b > 1 ? r.tg.mean > base.mean + 1 : r.tg.mean < base.mean), `${nm}, brightness ${b}: the trunk stands out no more from the ground`, `${base.diff} -> ${r.tg.diff}, to the eye ${base.eye} -> ${r.tg.eye}, the picture ${base.mean} -> ${r.tg.mean}`);
    if (dir && b == 1.8) await g.shot(`bright-${lv}-${torch}-18`);
  }
  await E(`S.bright=1;__grab();0`); if (dir) await g.shot(`bright-${lv}-${torch}-10`);
}
/* the graphics settings that apply at once and the accessibility options, on the default night without a light; then the
   levels of detail (textures, shadows and smooth edges are built when the game loads: a start each) */
const REST = `DARK.force=1;{const me=G.me,c=__B.c;me.pos=[c[0]+300,c[1],c[2]];me.pos[1]=terrainH(me.pos[0],me.pos[2]);me.lt=null;refreshHold(me)};for(let i=0;i<3;i++)tick(1/60);0`;
await E(REST);
const tg = async () => JSON.parse(await E(`__tg();JSON.stringify(__tg())`)), d0 = await tg(), lim = d0.diff * 1.2 + 1;
const near = (r, what) => ok(r.diff <= lim && abs(r.mean - d0.mean) < 2.5, what + ': the trunk stands out no more, the picture is as dark', `${d0.diff} -> ${r.diff}, the picture ${d0.mean} -> ${r.mean}`), abs = Math.abs;
const opts = JSON.parse(await E(`JSON.stringify(GFXO.filter(o=>o[4]&&o[0]!='fps'&&o[0]!='dyn').map(o=>[o[0],o[1],o[3].map(x=>x[0])]))`));
for (const [k, name, vals] of opts) for (const v of vals) { await E(`gfxOpt('${k}',${JSON.stringify(v)});0`); near(await tg(), `graphics, ${name} ${v}`); await E(`gfxSet('low');0`) }
await E(`gfxSet('battery');0`); near(await tg(), 'graphics, Battery saver'); await E(`gfxSet('low');0`);
for (const [set, name] of [['S.shake=0', 'no camera shake'], ['S.hear=true', 'see where sounds come from'], ['S.calm=true;accApply()', 'less motion'], ['S.txt=2;accApply()', 'large text']]) { await E(set + ';0'); near(await tg(), 'accessibility, ' + name) }
await g.close();
for (const q of ['med', 'high']) {
  const h = await boot({out: dir || '.shots-bright', w: 480, h: 300, day: false, quality: q, seed: 11, pre: SAME_WOOD}); E = h.E;
  ok(await E(SETUP) == 'ok', q + ': the same trunk'); await E(REST); near(await tg(), 'graphics, detail ' + q); if (dir) await h.shot('detail-' + q); await h.close();
}
console.log(fails ? fails + ' FAILED' : 'brightness ok');
process.exit(fails ? 1 : process.exitCode || 0);
