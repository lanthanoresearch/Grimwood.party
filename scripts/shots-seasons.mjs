// The same places in summer and in winter (docs/work/seasons.md, Proof): one solo night a season, posed views.
// Usage: node scripts/shots-seasons.mjs [outDir] [filter,filter]   env: MO=1 (January, default), or 7, or a list 1,7,10, Q=low|med|high (med), W, H, SEED, MAP
// Places: forest field trail camp cabin inside barn river rapids pond bridge log cliff rim wreck far edge thicket birch road.
// After the place: what the sky does (moon, dark, snow, blizzard, fog, sleet) and the light in hand (torch, flash); all in VIEWS.
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url), {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-seasons'); mkdirSync(out, {recursive: true});
const filt = (process.argv[3] || '').split(',').filter(Boolean), want = n => !filt.length || filt.some(f => f.startsWith('=') ? n == f.slice(1) : n.includes(f));
const errs = [], q = process.env.Q || 'med';
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await b.newPage({viewport: {width: +(process.env.W || 960), height: +(process.env.H || 540)}}); p.setDefaultTimeout(900000);
p.on('pageerror', e => { errs.push(e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => m.type() == 'error' && (errs.push(m.text()), console.error('console: ' + m.text().slice(0, 900))));
await p.addInitScript(([seed, q]) => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch (e) {} let s = seed | 0; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256 | 0; return a } }, [+(process.env.SEED || 7), q]);
await p.goto('file://' + resolve(process.env.PAGE || 'index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 900000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (process.env.JS) await E(process.env.JS + ';0');
await E(`Q=QUAL['${q}'];WX.settle=1;0`); if (await p.isVisible('#wY')) await E(`$('wY').click()`);
const FN = `(()=>{const g=(x,z,h=1.65)=>[x,terrainH(x,z)+h,z],near=f=>REGL.filter(f).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z));
 const tn=(x,z)=>{let m=99;treesNear(x,z,t=>{m=min(m,hypot(t.x-x,t.z-z))});return m},free=(x,z,r)=>{for(let k=0;k<500;k++){const a=k*2.4,d=k*.35,X=x+cos(a)*d,Z=z+sin(a)*d;if(tn(X,Z)>r&&waterAt(X,Z)==null&&!structAt(X,Z))return[X,Z]}return[x,z]};
 const reach=(f,back,up,ahead)=>{for(const R of RIVERS)for(let i=20;i<R.n-20;i+=3){if(!f(R,i)||hypot(R.X[i],R.Z[i])>WORLD_R-60)continue;const s=max(R.WL[i],R.WR[i])+back;for(const w of[1,-1]){const x=R.X[i]+R.TZ[i]*s*w,z=R.Z[i]-R.TX[i]*s*w;if(waterAt(x,z)==null&&tn(x,z)>1.2)return{c:g(x,z,up),a:[R.X[i]+R.TX[i]*ahead,R.L[i],R.Z[i]+R.TZ[i]*ahead]}}}return null};
 const st=(t,X,Z,h)=>{const r=near(r=>r.S&&r.t==t)[0];if(!r)return null;const[x,z]=toW(r,X,Z);return{c:g(x,z,1.7),a:[r.x,r.h+h,r.z]}};
 const P={
  forest:()=>{const r=near(r=>['fir','pine'].includes(r.t)&&hypot(r.x,r.z)>120)[0],[x,z]=free(r.x+7,r.z+3,2.4);return{c:g(x,z),a:g(x+30,z+22,1)}},
  thicket:()=>{const r=near(r=>r.t=='thicket')[0]||near(r=>r.t=='fir')[0],[x,z]=free(r.x,r.z,1.8);return{c:g(x,z),a:g(x-20,z+22,1)}},
  birch:()=>{const r=near(r=>r.t=='birch'||r.t=='oak'||r.t=='mixed')[0]||REGL[5],[x,z]=free(r.x,r.z,2.2);return{c:g(x,z),a:g(x+20,z-22,3)}},
  field:()=>{const r=near(r=>r.t=='field'||r.t=='meadow')[0],a=atan2(-r.x,-r.z);return{c:g(r.x-sin(a)*24,r.z-cos(a)*24),a:g(r.x+sin(a)*90,r.z+cos(a)*90,3)}},
  trail:()=>{const Q=TRAILS[0].pts,i=Q.length*.5|0,a=Q[i],b=Q[i+2];return{c:g(a[0],a[1]),a:g(b[0],b[1],.4)}},
  road:()=>{const Q=ROAD.pts,i=Q.length*.3|0,a=Q[i],b=Q[i+2];return{c:g(a[0],a[1]),a:g(a[0]+(b[0]-a[0])*.6,a[1]+(b[1]-a[1])*.6,.2)}},
  camp:()=>st('camp',6,4.5,.6),wreck:()=>st('wreck',4.5,4,.6),lamp:()=>st('lamp',5,5,1.4),cabin:()=>st('cabin',6,8.5,1.8),barn:()=>st('barn',10,13,2.6),
  inside:()=>{const r=near(r=>r.S&&r.t=='cabin')[0]||near(r=>r.S&&r.t=='barn')[0],[x,z]=toW(r,.3,-.6),[a,b]=toW(r,-.1,9);return{c:[x,r.h+1.7,z],a:[a,r.h+1.2,b]}},
  river:()=>reach((R,i)=>R.V[i]<1.1&&max(R.WL[i],R.WR[i])<7,1.6,1.7,9),rapids:()=>reach((R,i)=>R.V[i]>2.6,1.8,1.7,5),
  pond:()=>{for(const Q of PONDS.slice().sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z)))for(let q=0;q<40;q++){const e=Q.R+2+q*.15,X=Q.x+cos(q*2.4)*e,Z=Q.z+sin(q*2.4)*e;if(waterAt(X,Z)==null&&tn(X,Z)>1.5&&terrainH(X,Z)-Q.L<2.5)return{c:g(X,Z,1.7),a:[Q.x,Q.L,Q.z]}}return null},
  walked:()=>P.tracks(),
  bridge:()=>{const S=SPANS.slice().sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0],d=S.hl+4.5,x=S.x-S.s*d+S.c*2.2,z=S.z-S.c*d-S.s*2.2;return{c:g(x,z,1.7),a:[S.x,S.y0,S.z]}},
  log:()=>{const l=NLOGS.concat(RLOGS).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0],d=[l.b[0]-l.a[0],l.b[2]-l.a[2]],L=hypot(...d),x=l.a[0]-d[0]/L*2.5+d[1]/L*1.6,z=l.a[2]-d[1]/L*2.5-d[0]/L*1.6;return{c:g(x,z,1.7),a:[l.x,l.a[1],l.z]}},
  cliff:()=>{const C=CLIFFS[0]||null;if(!C)return null;for(let k=0;k<60;k++){const a=k*.7,x=C.x+cos(a)*(C.R+14),z=C.z+sin(a)*(C.R+14);if(abs(terrainH(x,z)-terrainH(C.x+cos(a)*(C.R-6),C.z+sin(a)*(C.R-6)))>5&&tn(x,z)>1.5)return{c:g(x,z),a:g(C.x+cos(a)*(C.R-2),C.z+sin(a)*(C.R-2),0)}}return{c:g(C.x+C.R+12,C.z),a:g(C.x,C.z)}},
  rim:()=>{for(let k=0;k<80;k++){const a=1+k*.3,R=rimR(cos(a)*WORLD_R,sin(a)*WORLD_R)-9,x=cos(a)*R,z=sin(a)*R;if(tn(x,z)>2)return{c:g(x,z,1.8),a:[x+cos(a+.9)*20,terrainH(x,z)-2,z+sin(a+.9)*20]}}},
  far:()=>{const r=near(r=>r.t=='field'||r.t=='meadow')[1]||near(r=>r.t=='field')[0];let b=[r.x,r.z],h=-99;for(let k=0;k<200;k++){const a=k*2.4,d=k*.4,x=r.x+cos(a)*d,z=r.z+sin(a)*d,y=terrainH(x,z);if(y>h&&tn(x,z)>3){h=y;b=[x,z]}}return{c:g(b[0],b[1],2.4),a:g(b[0]+60,b[1]-90,2)}},
  ground:()=>{const r=near(r=>r.t=='field'||r.t=='meadow')[0],[x,z]=free(r.x+20,r.z+8,3);return{c:g(x,z,1.6),a:g(x+3,z+1.4,0)}},
  tracks:()=>{const r=near(r=>r.t=='field'||r.t=='meadow')[0],[x,z]=free(r.x+12,r.z+8,4);return{c:g(x,z,1.7),a:g(x+4,z+3,-.4)}},
  forestfloor:()=>{const r=near(r=>['fir','pine'].includes(r.t)&&hypot(r.x,r.z)>120)[0],[x,z]=free(r.x+7,r.z+3,1.2);return{c:g(x,z,1.6),a:g(x+3.4,z+1.8,0)}}};
 window.__at=n=>{try{return P[n]()}catch(e){return String(e.stack)}};
 window.__pose=(pl,wx,lt,mode)=>{const P=__at(pl);if(!P||typeof P=='string')return'no '+pl+' '+P;const me=G.me,c=P.c,D=norm(sub(P.a,c));if(terrainH(c[0],c[2])+snowAt(c[0],c[2])>c[1]-.5)c[1]=terrainH(c[0],c[2])+1.6;G.t=300;G.warm=1;WX.force=wx.moon??.12;WXN.force={r:0,w:.4,f:0,s:0,calm:0,wet:0,fl:0,fa:1,hush:0,sn:0,...wx};WXN.nowT=null;WXN.rt=-1;
  for(const e of G.ents){e.ai=null;if(e!==me&&!(pl=='walked'&&e===hunters().filter(h=>h!==me)[0])&&dist(e.pos,c)<80){e.pos=[c[0]+300,0,c[2]+300];e.pos[1]=terrainH(e.pos[0],e.pos[2])}}
  FX.parts=[];if(window.__trk){trkReset();window.__trk=0}
  if(pl=='tracks'){window.__trk=1;const f=[D[0],D[2]],s=[D[2],-D[0]],Y=atan2(f[0],f[1]),A=(u,v,y,k,sd,z,b=0)=>{const x=c[0]+f[0]*u+s[0]*v,Z=c[2]+f[1]*u+s[1]*v;trkAdd(x,Z,Y+y,k,sd,z,snowAt(x,Z)*(k==4||k==5?.75:.88),b,0)};WXN.force.sn=wx.sn||0;const fl=TRK.fl0||0;
   for(let i=0;i<26;i++)A(1.2+i*.72,-1.1+(i&1?.1:-.1)+i*.02,i&1?.1:-.1,0,i&1?1:-1,1,i>14?.5:0);
   for(let i=0;i<14;i++){A(1.3+i*1.5,.6+(i&1?.24:-.24),0,2,i&1?1:-1,1);A(1.9+i*1.5,.6+(i&1?-.3:.3),0,3,i&1?-1:1,1)}
   for(let i=0;i<20;i++)A(2+i*.42,2.0,.1,6,i&1?1:-1,1);for(let i=0;i<22;i++)A(2+i*.26,2.6,.1,7,i&1?1:-1,1);for(let i=0;i<12;i++)A(1.4+i*.62,-2+(i&1?.09:-.09),0,1,i&1?1:-1,1);
   A(3.6,-2.9,1.3,5,1,1,.5);for(let i=0;i<14;i++)A(4.2+i*.42,-2.9-i*.05,-.1,4,i&1?1:-1,1,.4)}
  if(pl=='walked'){window.__trk=1;const s=[D[2],-D[0]],W=(e,u,v,U,V,sp,q)=>{if(!e)return;const o=[...e.pos];let x=c[0]+D[0]*u+s[0]*v,z=c[2]+D[2]*u+s[1]*v;const X=c[0]+D[0]*U+s[0]*V-x,Z=c[2]+D[2]*U+s[1]*V-z,l=hypot(X,Z);setState(e,'ok');e.crouch=false;e.vel=[X/l*sp,0,Z/l*sp];e.yaw=e.look=atan2(X,Z);e.ground=true;e.pos=[x,surf(x,z,1e4),z];e.rig=new Rig(e.mon);
    for(let i=0;i<l/sp*30;i++){e.pos[0]+=e.vel[0]/30;e.pos[2]+=e.vel[2]/30;e.pos[1]=surf(e.pos[0],e.pos[2],1e4);e.rig.update(e,1/30,surf);trkStep(1/30)}if(q){e.vel=[0,0,0];for(let i=0;i<9;i++)e.rig.update(e,1/30,surf)}else e.pos=o},O=hunters().filter(h=>h!==me);
    W(O[0],1.5,-2.2,11,1.5,1.8,1);W(O[1],16,-6,2.2,2.6,4.6,0);W(monsters()[0],1.2,3.4,15,-5,7,0)}
  const b=mode=='tp'?-2.4:.2,sx=mode=='tp'?.5:0;let x=c[0]-D[0]*b+D[2]*sx,z=c[2]-D[2]*b-D[0]*sx;me.pos=[x,surf(x,z,c[1]),z];me.vel=[0,0,0];IN.yaw=atan2(D[0],D[2]);IN.pitch=asin(D[1]);me.yaw=me.look=IN.yaw;me.lt=lt?{id:7777,k:lt,fuel:9999,lit:1}:null;me.tool=null;refreshHold(me);S.fp=mode!='tp';CAMV.force=[c,D,.62];CAMV.hide=mode=='tp'?null:me;Object.assign(WXN.now,WXN.force);WXD.g=null;WXD.S=null;WXD.open=canopyAt(c[0],c[2]);return 0}})();0`;
const SKY = {moon: {moon: 1}, dark: {}, snow: {sn: .8, w: .4, moon: 0}, blizzard: {sn: 1, w: 1, f: .52, moon: 0}, fog: {f: 1, w: .07, moon: 0}, sleet: {r: .5, sn: .3, wet: .8, moon: 0, w: .55}};
const VIEWS = ['forest-moon', 'forest-torch', 'forest-dark', 'thicket-moon', 'birch-moon', 'field-moon', 'field-dark', 'field-torch', 'trail-moon', 'trail-torch', 'road-moon', 'camp-dark', 'cabin-moon', 'cabin-torch', 'inside-torch', 'barn-moon', 'barn-torch', 'wreck-torch', 'wreck-moon', 'lamp-dark',
  'river-moon', 'river-torch', 'rapids-moon', 'pond-moon', 'pond-torch', 'bridge-moon', 'bridge-torch', 'log-moon', 'log-torch', 'cliff-moon', 'rim-moon', 'far-moon', 'ground-torch', 'ground-moon', 'forestfloor-torch', 'forestfloor-flash', 'forest-flash',
  'forest-snow', 'forest-snow-torch', 'field-snow', 'field-snow-torch', 'field-blizzard', 'forest-blizzard-torch', 'forest-fog', 'trail-fog-torch', 'trail-sleet-torch', 'forest-torch-tp', 'field-snow-torch-tp', 'trail-moon-tp', 'tracks-moon', 'tracks-torch', 'tracks-flash', 'walked-moon', 'walked-torch', 'walked-snow-torch'];
for (const mo of (process.env.MO ?? '1').split(',')) { const sea = mo == 12 || mo < 3 ? 1 : 0, nm = {1: 'winter', 7: 'summer'}[mo] || 'month' + mo;
  await E(`SET.role='h';SET.soloWho='ai';SET.opt={...moSet(SET.opt,${mo}),map:${process.env.MAP ?? 1}};hostGame(1)`); await p.waitForTimeout(300); await E(`$('bGo').click()`);
  for (let i = 0; i < 80 && await E('G.phase') != 'play'; i++) { if (await p.isVisible('#hwS')) await E(`$('hwS').click()`); await E(`if(G.phase=='cut')G.ct=CUTL;logic(.05);0`); await p.waitForTimeout(150) }
  await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');$('hud').hidden=true;0`); await E(FN);
  for (const v of VIEWS) {
    if (!want(v)) continue; const t0 = Date.now(), w = v.split('-'), wx = w.slice(1).map(k => SKY[k]).filter(Boolean)[0] || {}, lt = w.includes('torch') ? 'torch' : w.includes('flash') ? 'flash' : '';
    const r = await E(`__pose('${w[0]}',${JSON.stringify(wx)},'${lt}','${w.includes('tp') ? 'tp' : 'eye'}')`); if (r) { console.log(v, r); continue }
    await E(`for(let i=0;i<4;i++){G.t=300;logic(1/30)}draw(.4);0`);
    const u = await E(`(()=>{for(const e of G.ents)if(e!==G.me)e.ai=null;logic(1/30);draw(1/30);return canvas.toDataURL('image/jpeg',.92)})()`);
    writeFileSync(`${out}/${v}-${nm}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
    console.log('shot', v, nm, ((Date.now() - t0) / 1000).toFixed(0) + 's', await E(`(()=>{const c=document.createElement('canvas');c.width=160;c.height=90;const x=c.getContext('2d');x.drawImage(canvas,0,0,160,90);const m=(y,h)=>{const d=x.getImageData(0,y,160,h).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;return+(s/d.length*4).toFixed(1)};return'light '+m(0,90)+' ground '+m(60,30)+' calls '+ST.dc+' tris '+(ST.tri/1e3|0)+'k'})()`));
  }
  await E('toMenu()'); await p.waitForTimeout(800);
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 12).join('\n').slice(0, 3000)); process.exit(1) }
console.log('shots ok');
