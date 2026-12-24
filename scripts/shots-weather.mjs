// Pictures of the night's weather (docs/work/weather.md): one solo night, posed views under a forced kind of weather.
// Usage: node scripts/shots-weather.mjs [outDir] [filter,filter]   env: Q=low|med|high (med), W, H (640x360), SEED
// Views: rain, storm (the blink of a flash), fog, calm, wind, wet (after the rain) in the woods, the open, by a torch in
// first and third person, `lights` (no light, flashlight, torch at the same spot), `person` (soaked and dry), from inside a cabin, on its roof, at a lake, in the creature's sight. `seq` draws 6 frames in a row.
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url), {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-weather'); mkdirSync(out, {recursive: true});
const filt = (process.argv[3] || '').split(',').filter(Boolean), want = n => !filt.length || filt.some(f => n.includes(f));
const errs = [], b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await b.newPage({viewport: {width: +(process.env.W || 640), height: +(process.env.H || 360)}});
p.setDefaultTimeout(600000);
p.on('pageerror', e => { errs.push(e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => m.type() == 'error' && (errs.push(m.text()), console.error('console: ' + m.text().slice(0, 600))));
await p.addInitScript(([seed, q]) => { window.__T = 1; try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch (e) {} let s = seed | 0; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256 | 0; return a } }, [+(process.env.SEED || 7), process.env.Q || 'med']);
await p.goto('file://' + resolve(process.env.HTML || 'index.html'));/* HTML: an older build, for before and after */
await p.waitForFunction(() => window.__E, null, {timeout: 600000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (process.env.JS) await E(process.env.JS + ';0');
await E(`Q=QUAL['${process.env.Q || 'med'}'];WX.settle=1;0`);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
const night = async role => {
  await E(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1)`); await p.waitForTimeout(300); await E(`$('bGo').click()`);
  for (let i = 0; i < 80 && await E('G.phase') != 'play'; i++) { if (await p.isVisible('#hwS')) await E(`$('hwS').click()`); await E(`if(G.phase=='cut')G.ct=CUTL;logic(.05);0`); await p.waitForTimeout(150) }
  await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');$('hud').hidden=true;0`);
};
const FN = `(()=>{const g=(x,z,h=1.65)=>[x,terrainH(x,z)+h,z],near=f=>REGL.filter(f).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z));
 const tn=(x,z)=>{let m=99;treesNear(x,z,t=>{m=min(m,hypot(t.x-x,t.z-z))});return m},free=(x,z,r)=>{for(let k=0;k<400;k++){const a=k*2.4,d=k*.35,X=x+cos(a)*d,Z=z+sin(a)*d;if(tn(X,Z)>r&&waterAt(X,Z)==null&&!structAt(X,Z))return[X,Z]}return[x,z]};
 window.__pl=n=>{
  if(n=='forest'){const r=near(r=>['thicket','fir','pine'].includes(r.t)&&hypot(r.x,r.z)>150)[0];const[x,z]=free(r.x+7,r.z+3,2.6);return{c:g(x,z),a:g(x+30,z+22,.6)}}
  if(n=='meadow'){const r=near(r=>r.t=='field')[0],a=atan2(-r.x,-r.z);return{c:g(r.x-sin(a)*30,r.z-cos(a)*30),a:g(r.x+sin(a)*90,r.z+cos(a)*90,2)}}
  if(n=='road'||n=='trail'){const P=n=='road'?ROAD.pts:TRAILS[0].pts,i=P.length*(n=='road'?.3:.5)|0,a=P[i],b=P[i+2];return{c:g(a[0],a[1],1.65),a:g(a[0]+(b[0]-a[0])*.6,a[1]+(b[1]-a[1])*.6,n=='road'?-.4:-.4)}}
  if(n=='shore'){const Q=__pl('lake'),d=norm([Q.a[0]-Q.c[0],0,Q.a[2]-Q.c[2]]);let x=Q.c[0],z=Q.c[2];for(let k=0;k<90&&waterAt(x,z)==null;k++){x+=d[0]*.4;z+=d[2]*.4}const y=waterAt(x,z)??terrainH(x,z);return{c:[x,y+1.6,z],a:[x+d[0]*4,y,z+d[2]*4]}}
  if(n=='ground'){const r=near(r=>r.t=='field')[0];const[x,z]=free(r.x+20,r.z+8,3);return{c:g(x,z,1.6),a:g(x+3.2,z+1.5,0)}}
  const r=near(r=>r.S&&r.t=='cabin')[0]||near(r=>r.S&&r.t=='barn')[0],H=HOUSE[r.t];
  if(n=='inside'){const[x,z]=toW(r,.3,-.6),[a,b]=toW(r,-.1,9);return{c:[x,r.h+1.7,z],a:[a,r.h+1.2,b]}}
  if(n=='house'){const[x,z]=toW(r,5.5,8.5),[a,b]=toW(r,0,0);return{c:[x,terrainH(x,z)+1.7,z],a:[a,r.h+1.7,b]}}
  if(n=='roof'){const[x,z]=toW(r,.5,H.l*.4),[a,b]=toW(r,6,10);return{c:[x,surf(x,z,1e4)+1.65,z],a:[a,r.h,b]}}
  if(n=='lake'){const L=window.__lk||(window.__lk=(()=>{for(let k=0;k<9e3;k++){const a=k*2.4,d=20+k*.045,x=cos(a)*d,z=sin(a)*d;if(waterAt(x,z)==null)continue;let n=0;for(let q=0;q<12;q++)if(waterAt(x+cos(q*.52)*7,z+sin(q*.52)*7)!=null)n++;if(n==12){for(let q=0;q<12;q++)for(let e=8;e<30;e+=1){const X=x+cos(q*.52)*e,Z=z+sin(q*.52)*e;if(waterAt(X,Z)==null&&tn(X,Z)>2)return[X,Z,x,z]}}}return null})());return{c:g(L[0],L[1],1.7),a:[L[2],waterAt(L[2],L[3]),L[3]]}}
  throw Error(n)};
 window.__pose=(pl,mode,wx,t)=>{const P=__pl(pl),me=G.me,c=P.c,D=norm(sub(P.a,c));G.t=t;G.warm=1;WX.force=wx.moon!=null?wx.moon:wx.r>.1||wx.f>.5?0:.12;WXN.force={r:0,w:.4,f:0,s:0,calm:0,wet:0,fl:0,fa:1,hush:0,...wx};WXN.nowT=null;WXN.rt=-1;
  WX.wd=wx.wd??=[-D[2]*.92+D[0]*.39,D[0]*.92+D[2]*.39];/* the wind from the side, so that the slant shows */
  /* gust: 1 a gust right here, 0 between two; bolt: [how far (m), how far beside where you look (rad), seconds since] */
  if(wx.gust!=null){let b=null,bs=-1e9;for(let ph=60;ph<260;ph+=.2){WXN.force.ph=ph;const g=wxGust(c[0]+D[0]*6,c[2]+D[2]*6)*(wx.gust?1:-1);if(g>bs){bs=g;b=ph}}WXN.force.ph=b}
  if(wx.bolt){delete WXN.force.fl;delete WXN.force.fa;WXN.bolts=[{t:t-(wx.bolt[2]??.0),d:wx.bolt[0],a:atan2(D[2],D[0])+wx.bolt[1],k:lerp(1.5,.3,pow(wx.bolt[0]/5200,.5)),n:1,g:.4,s:wx.bolt[3]??.37}]}
  for(const e of G.ents){e.ai=null;if(e!==me&&dist(e.pos,c)<60){e.pos=[c[0]+300,0,c[2]+300];e.pos[1]=terrainH(e.pos[0],e.pos[2])}e.wxw=null}
  const b=mode=='tp'?0:mode=='mon'?3.5:mode=='fp'?0:2.6,fx=c[0]-D[0]*b,fz=c[2]-D[2]*b;me.pos=[fx,mode=='fp'||pl=='roof'||pl=='inside'?c[1]-1.65:surf(fx,fz,c[1]),fz];me.vel=[0,0,0];IN.yaw=atan2(D[0],D[2]);IN.pitch=asin(D[1]);me.yaw=me.look=IN.yaw;Object.assign(CAMV,{bp:null,y:null,h:null,ho:null,dst:3});
  if(me.mon){me.pow=mode=='mon'?1:0;me.eye=me.pow}else{me.lt={id:7777,k:'torch',fuel:TORCH_T,lit:mode=='tp'||mode=='fp'?1:0};me.tool=null;me.nvg=null;
   /* light: what they carry instead of the torch */if(wx.light){const k=wx.light;me.lt=k=='flash'||k=='torch'?{id:7778,k,fuel:9999,lit:1}:null;if(k=='nv')me.nvg={up:0}}refreshHold(me)}
  /* other: somebody seven metres ahead, facing you with a light */if(wx.other){const e=G.ents.find(e=>!e.mon&&e!==me);e.pos=[c[0]+D[0]*7+D[2]*1.4,0,c[2]+D[2]*7-D[0]*1.4];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.vel=[0,0,0];e.yaw=e.look=atan2(-D[0],-D[2]);e.lt={id:7779,k:wx.other,fuel:9999,lit:1};e.tool=null;refreshHold(e)}
  S.fp=mode=='fp';CAMV.force=mode=='eye'||mode=='mon'?[c,D,.62]:null;const n=WXN.now;Object.assign(n,WXN.force);WXD.g=null;WXD.S=null;WXD.open=canopyAt(c[0],c[2])};return 0})()`;
let ready = '';
async function view(n, role, pl, mode, wx, frames = 1, pit = null) {
  if (!want(n)) return; const t0 = Date.now();
  if (ready != role) { if (ready) { await E('toMenu()'); await p.waitForTimeout(800) } await night(role); await E(FN); ready = role }
  await E(`__pose('${pl}','${mode}',${JSON.stringify(wx)},300);if(${pit}!=null)IN.pitch=${pit};for(let i=0;i<3;i++){G.t=300;logic(1/30)}0`);
  for (let k = 0; k < frames; k++) {
    const u = await E(`(()=>{${k ? '' : 'draw(.4);'}for(const e of G.ents)if(e!==G.me)e.ai=null;logic(1/30);draw(1/30);return canvas.toDataURL('image/jpeg',.92)})()`);
    writeFileSync(`${out}/${n}${frames > 1 ? '-' + k : ''}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
  }
  console.log("shot", n, ((Date.now() - t0) / 1000).toFixed(0) + "s", await E(`JSON.stringify(__lm())`), process.env.DBG ? await E(process.env.DBG) : "");
}
await E(`window.__lm=()=>{const c=document.createElement('canvas');c.width=160;c.height=90;const x=c.getContext('2d');x.drawImage(canvas,0,0,160,90);const d=x.getImageData(0,0,160,90).data,L=[];for(let i=0;i<d.length;i+=4)L.push(d[i]*.21+d[i+1]*.72+d[i+2]*.07);L.sort((a,b)=>a-b);const q=f=>+L[L.length*f|0].toFixed(0);return{mean:+(L.reduce((a,b)=>a+b)/L.length).toFixed(1),p10:q(.1),p50:q(.5),p90:q(.9),p99:q(.99),dc:ST.dc}};0`);
/* PERF=1: what a frame costs with and without the rain, drawn by the software renderer (only the difference counts) */
if (process.env.PERF) {
  await night('h'); await E(FN);
  for (const [n, w] of [['dry', {}], ['rain', {r: .64, w: .32, wet: 1, f: .1}], ['storm', {r: 1, w: .95, wet: 1, s: 1, gust: 1}], ['fog', {f: 1, w: .07}], ['dry again', {}]]) {
    await E(`__pose('forest','eye',${JSON.stringify(w)},300);for(let i=0;i<3;i++){logic(1/30);draw(1/30)}0`);
    console.log(n, await E(`(()=>{const px=new Uint8Array(4),L=[];for(let i=0;i<7;i++){const t=performance.now();draw(1/30);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);L.push(performance.now()-t)}L.sort((a,b)=>a-b);return L[0].toFixed(0)+' ms best, '+L[3].toFixed(0)+' ms middle'})()`));
  }
  /* the drops and splashes alone (wxDraw), drawn again and again into the same picture; HTML=an older build to compare */
  await E(`window.__wd=null;{const f=wxDraw;wxDraw=(...a)=>{window.__wd=a;f(...a)};window.__wf=f}0`);
  for (const [pl, md, l] of [['forest', 'eye', 'none'], ['meadow', 'fp', 'none'], ['meadow', 'fp', 'flash'], ['trail', 'tp', 'torch']]) for (const [n, w] of [['rain', {r: .64, w: .32, wet: 1, f: .1}], ['storm', {r: 1, w: .95, wet: 1, s: 1, gust: 1}]]) {
    await E(`__pose('${pl}','${md}',${JSON.stringify({...w, light: l})},300);for(let i=0;i<3;i++){logic(1/30);draw(1/30)}0`);
    console.log('drops', pl, l, n, await E(`(()=>{const px=new Float32Array(4),L=[],R=__wd[1],run=k=>{gl.bindFramebuffer(gl.FRAMEBUFFER,R.f2);gl.viewport(0,0,R.w,R.h);const t=performance.now();for(let i=0;i<k;i++)__wf(...__wd);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);return(performance.now()-t)/k};run(2);for(let i=0;i<15;i++)L.push(run(4));L.sort((a,b)=>a-b);return L[0].toFixed(2)+' ms best, '+L[7].toFixed(2)+' ms middle'})()`));
  }
  await b.close(); process.exit(0);
}
const rain = {r: .64, w: .32, wet: 1, f: .1, gust: 1}, storm = {r: 1, w: .95, wet: 1, s: 1, gust: 1}, strike = {...storm, bolt: [650, .25]};
/* rain and a storm side by side: the same places, the same second (cmp) */
for (const pl of ['meadow', 'forest']) for (const m of ['eye', 'tp']) for (const [n, w] of [['rain', rain], ['storm', storm], ['lull', {...storm, r: .6, w: .74, gust: 0}], ['flash', strike]]) await view(`cmp-${pl}-${m}-${n}`, 'h', pl, m, w);
await view('dry-forest-eye', 'h', 'forest', 'eye', {});
await view('dry-forest-tp', 'h', 'forest', 'tp', {});
await view('moon-meadow-eye', 'h', 'meadow', 'eye', {moon: 1});
await view('rain-forest-tp', 'h', 'forest', 'tp', rain);
await view('rain-forest-fp', 'h', 'forest', 'fp', rain);
await view('rain-forest-eye', 'h', 'forest', 'eye', rain);
await view('walk-forest', 'h', 'forest', 'eye', {});
await view('walk-road', 'h', 'road', 'eye', {});
await view('walk-trail-rain', 'h', 'trail', 'eye', rain);
await view('walk-meadow-storm', 'h', 'meadow', 'eye', storm);
await view('walk-trail-fog', 'h', 'trail', 'eye', {f: 1, w: .07});
await view('walk-meadow', 'h', 'meadow', 'eye', {});
await view('rain-road-fp', 'h', 'road', 'fp', rain);
await view('rain-road-tp', 'h', 'road', 'tp', rain);
await view('rain-trail-tp', 'h', 'trail', 'tp', rain);
await view('rain-down-fp', 'h', 'trail', 'fp', rain, 1, -.55);
await view('rain-down2-fp', 'h', 'road', 'fp', rain, 1, -.6);
await view('rain-shore-fp', 'h', 'shore', 'fp', rain);
await view('rain-shore-eye', 'h', 'shore', 'eye', {...rain, moon: .6});
await view('rain-ground-fp', 'h', 'ground', 'fp', rain);
await view('rain-inside-fp', 'h', 'inside', 'fp', rain);
await view('rain-house-tp', 'h', 'house', 'tp', rain);
await view('rain-roof-fp', 'h', 'roof', 'fp', rain);
await view('rain-lake-fp', 'h', 'lake', 'fp', rain);
await view('storm-flash-eye', 'h', 'meadow', 'eye', strike);
await view('storm-far-eye', 'h', 'meadow', 'eye', {...storm, bolt: [3600, .3]});
await view('storm-flash-fp', 'h', 'trail', 'fp', strike);
await view('storm-flash-road-tp', 'h', 'road', 'tp', strike);
await view('storm-soft-road-tp', 'h', 'road', 'tp', {...storm, bolt: [650, .25, .7]});/* with JS='S.softl=true': the middle of the slow swell */
await view('storm-flash-side-tp', 'h', 'trail', 'tp', {...storm, bolt: [500, 1.9]});
await view('storm-flash-house-tp', 'h', 'house', 'tp', {...storm, bolt: [500, -1.3]});
await view('storm-road-fp', 'h', 'road', 'fp', storm);
await view('storm-seq-meadow-eye', 'h', 'meadow', 'eye', {...storm, bolt: [500, -.2]}, 8);
await view('storm-dark-tp', 'h', 'meadow', 'tp', storm);
await view('fog-meadow-tp', 'h', 'meadow', 'tp', {f: 1, w: .07});
await view('fog-forest-eye', 'h', 'forest', 'eye', {f: 1, w: .07, moon: .5});
await view('fog-lake-eye', 'h', 'lake', 'eye', {f: 1, w: .07, moon: .6});
await view('calm-forest-tp', 'h', 'forest', 'tp', {f: .34, w: .01, calm: 1});
await view('wind-forest-tp', 'h', 'forest', 'tp', {w: .95});
await view('wet-after-tp', 'h', 'ground', 'tp', {wet: .9, w: .3, moon: .7});
await view('seq-rain-tp', 'h', 'forest', 'tp', rain, 5);
await view('mon-rain', 'm', 'forest', 'mon', rain);
await view('mon-fog', 'm', 'forest', 'mon', {f: 1, w: .07});
/* water, not white lines (owner msg 210): the same rain by every light, looking ahead, up, down, from the eyes and from outside */
const lk = (n, pl, mode, w, pit, frames) => view('look-' + n, 'h', pl, mode, w, frames || 1, pit);
for (const [wn, w] of [['rain', rain], ['storm', storm]]) for (const l of ['none', 'flash', 'torch', 'nv']) {
  await lk(`${wn}-${l}-fp`, 'trail', 'fp', {...w, light: l}, -.05); await lk(`${wn}-${l}-open-fp`, 'meadow', 'fp', {...w, light: l}, 0);
  await lk(`${wn}-${l}-up-fp`, 'meadow', 'fp', {...w, light: l}, 1.2); await lk(`${wn}-${l}-down-fp`, 'ground', 'fp', {...w, light: l}, -.75); await lk(`${wn}-${l}-tp`, 'trail', 'tp', {...w, light: l}, -.1);
}
await lk('rain-toward-tp', 'meadow', 'tp', {...rain, light: 'none', other: 'flash'}, 0); await lk('rain-camp-tp', 'meadow', 'tp', {...rain, light: 'none', other: 'torch'}, 0);
await lk('rain-moon-tp', 'meadow', 'tp', {...rain, light: 'none', moon: .9}, 0); await lk('storm-lightning-fp', 'meadow', 'fp', {...strike, light: 'none'}, .05);
await view('rain-inside-up-fp', 'h', 'inside', 'fp', rain, 1, .5);
await view('mist-lake-eye', 'h', 'lake', 'eye', {f: .35, w: .1, moon: .8});
/* the same spot with no light, a flashlight and a torch: `lights` prints the brightness of the picture and of the ground in
   its lower quarter. A light must never leave the ground in front of you darker than none does (docs/work/darkness.md) */
if (want('lights')) for (const pl of ['forest', 'trail']) for (const m of ['tp', 'fp']) {
  await view(`lights-${pl}-${m}`, 'h', pl, m, {});
  for (const k of ['', 'flash', 'torch']) {
    const u = await E(`(()=>{G.me.lt=${k ? `{id:7778,k:'${k}',fuel:9999,lit:1}` : 'null'};refreshHold(G.me);IN.pitch=-.12;for(let i=0;i<10;i++){G.t=300;for(const e of G.ents)if(e!==G.me)e.ai=null;logic(1/30)}for(let i=0;i<4;i++)draw(.3);return canvas.toDataURL('image/png')})()`);
    writeFileSync(`${out}/lights-${pl}-${m}-${k || 'none'}.png`, Buffer.from(u.split(',')[1], 'base64'));
    console.log(pl, m, k || 'none', await E(`(()=>{const c=document.createElement('canvas');c.width=160;c.height=90;const x=c.getContext('2d');x.drawImage(canvas,0,0,160,90);const m=(y,h)=>{const d=x.getImageData(0,y,160,h).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;return+(s/d.length*4).toFixed(1)};return'picture '+m(0,90)+' ground '+m(67,23)})()`));
  }
}
/* the same person soaked and dry, by the light of a torch */
if (want('person')) {
  await view('person', 'h', 'trail', 'tp', rain);
  for (const wet of [1, 0]) {
    const u = await E(`(()=>{const e=G.me,f=dirOf(e.look);CAMV.force=[add(e.pos,add(mul(f,1.9),[.4,1.5,0])),norm([-f[0]*1.9-.4,-.12,-f[2]*1.9]),.5];WXN.force={...WXN.force,r:${wet ? .8 : 0},wet:${wet}};e.wxw=${wet};for(let i=0;i<2;i++){G.t=300;logic(1/30)}draw(1/30);return canvas.toDataURL('image/png')})()`);
    writeFileSync(`${out}/person-${wet ? 'wet' : 'dry'}.png`, Buffer.from(u.split(',')[1], 'base64'));
  }
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 12).join('\n').slice(0, 3000)); process.exit(1) }
console.log('shots ok');
