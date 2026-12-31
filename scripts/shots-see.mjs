// How well does a monster see with its plain eyes, next to a person? (docs/work/monsters.md: MTYPES.see). One place, one camera, one
// body at growing distances; only whose eyes look changes: a person's, the Beast's, the Pale One's (no special sight). Six nights and
// indoors. Prints how far off somebody standing in the open is made out (their third of the picture that changes most differs by 4
// of 255 or more, as scripts/measure-dark.mjs), how bright the whole picture is, and keeps a picture of each.
// Usage: node scripts/build.mjs && node scripts/shots-see.mjs [out=.shots-see] [w=800 h=450] [q=med] [nights=black,usual,moon,fog,storm,snow,in] [all=1: the Pale One measured too] [d=6,10,..: distances] [bright=1.8: the Brightness setting] [who=0,1,2: person, Beast, Pale One]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const NIGHTS = {usual: 'DARK.force=1;WX.force=0;WXN.force={...Z};', black: 'DARK.force=3;WX.force=0;WXN.force={...Z};', moon: 'DARK.force=1;WX.force=1;WXN.force={...Z};', fog: 'DARK.force=1;WX.force=.5;WXN.force={...Z,f:.9,w:.05};',
  storm: 'DARK.force=1;WX.force=0;WXN.force={...Z,r:.9,s:.9,w:.9,wet:1};', snow: 'DARK.force=1;WX.force=.6;WXN.force={...Z,sn:.7,w:.3};', in: 'DARK.force=1;WX.force=.6;WXN.force={...Z};'};
const list = arg('nights', 'black,usual,moon,fog,storm,snow,in').split(','), D = arg('d', '6,10,14,19,25,32,40,50,62,76').split(',').map(Number), WHO = arg('who', '0,1,2').split(',').map(Number), rows = [], errs = [];
for (const sea of [0, 1]) {
  const L = list.filter(n => (n == 'snow') == !!sea); if (!L.length) continue;
  const g = await boot({out: arg('out', '.shots-see'), role: 'm', w: +arg('w', 800), h: +arg('h', 450), day: false, quality: arg('q', 'med'), seed: 11, pre: `SET.mon=2;SET.mk='o';SET.wake=0;SET.opt={...seaPick(SET.opt,${sea}),map:1}`});
  const save = (n, d) => { writeFileSync(`${g.out}/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', n) };
  await g.p.waitForFunction(() => window.__E('MS.pale==2'), null, {timeout: 200000, polling: 500});
  console.log(await g.E(`(()=>{WX.settle=1;S.bright=${+arg('bright', 1)};window.__NOPOST=1;for(const o of G.ents)o.ai=null;$('hud').hidden=true;
    /* a fairly level line with nothing on it for 80 m, some wood at its sides */
    let best=null,bs=1e9;for(let i=0;i<700;i++){const a=i*2.4,r=30+i*.55,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null||structAt(x,z))continue;for(let q=0;q<12;q++){const t=q/12*TAU,dx=sin(t),dz=cos(t);let s=0;const h0=terrainH(x,z)+1.7,h1=terrainH(x+dx*62,z+dz*62)+1;
      for(let d=1;d<64&&s<bs;d+=2){const X=x+dx*d,Z=z+dz*d;treesNear(X,Z,t=>{const k=hypot(t.x-X,t.z-Z);if(k<1.6)s+=6});if(waterAt(X,Z)!=null||structAt(X,Z))s+=20;s+=max(0,terrainH(X,Z)+.4-lerp(h0,h1,d/62))*9}if(s<bs){bs=s;best=[x,z,dx,dz]}}}
    window.__L=best;const[x,z,dx,dz]=best;window.__c0=[[x,terrainH(x,z)+1.75,z],norm([dx,(terrainH(x+dx*30,z+dz*30)-terrainH(x,z)-.7)/30,dz]),.62];CAMV.force=__c0;
    window.__P=hunters().find(h=>alive(h));window.__M=[monsters().find(m=>!isPale(m)),monsters().find(isPale)];
    window.__far=()=>G.ents.forEach((e,i)=>{e.pos=[x-dx*(150+i*6),0,z-dz*150];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.vel=[0,0,0];e.lt=null;e.tool=null;e.nvg=null;e.pow=0;e.eye=0;setState(e,'ok')});__far();
    window.__who=k=>{const e=k?__M[k-1]:hunters().find(h=>h!==__P);G.me=e;e.pos=[x-dx*1.2,0,z-dz*1.2];e.pos[1]=terrainH(e.pos[0],e.pos[2])-40;return e};
    window.__fr=(who,d)=>{__far();const me=__who(who);__P.pos=d?[x+dx*d,0,z+dz*d]:[x-dx*300,0,z-dz*300];__P.pos[1]=terrainH(__P.pos[0],__P.pos[2]);__P.yaw=__P.look=atan2(-dx,-dz);
      me.pos[1]=terrainH(me.pos[0],me.pos[2]);const f=me.rig;S.fp=1;const at=[...__P.pos];for(let i=0;i<2;i++){G.ents.forEach(e=>{e.ai=null;e.vel=[0,0,0]});T0+=1/30;logic(1/30);__P.pos=[...at];me.pow=me.eye=0}T0=1000;draw(0);const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
      const L=new Float32Array(w*h);let s=0;for(let i=0;i<w*h;i++){L[i]=.2126*a[i*4]+.7152*a[i*4+1]+.0722*a[i*4+2];s+=L[i]}return{L,mean:s/w/h,w,h}};
    window.__ms=(who,ds)=>{const B=__fr(who,0),o=[];for(const d of ds){const A=__fr(who,d),c=CAMV.pos,pr=q=>{const v=sub(q,c),z=dot(v,CAMV.D);return[(.5+dot(v,CAMV.rt)/z/CAMV.hx*.5)*A.w,(.5+dot(v,CAMV.up)/z/CAMV.hy*.5)*A.h]},f=pr(__P.pos),t=pr(add(__P.pos,[0,1.75,0])),hh=max(1,t[1]-f[1]),df=[];
      for(let y=max(0,floor(f[1]));y<=min(A.h-1,t[1]);y++)for(let X=max(0,floor(f[0]-hh*.2));X<=min(A.w-1,f[0]+hh*.2);X++){const i=y*A.w+X;df.push(abs(A.L[i]-B.L[i]))}df.sort((a,b)=>b-a);const k=max(1,floor(df.length/3));let s=0;for(let i=0;i<k;i++)s+=df[i];o.push([d,+(s/k).toFixed(1)])}return{mean:+B.mean.toFixed(1),o}};
    return bs.toFixed(1)+' '+best.map(v=>v.toFixed(1))})()`));
  for (const n of L) {
    await g.E(`(()=>{const Z={r:0,f:0,s:0,w:.2,calm:0,shut:0,wet:0,hush:0,fl:0,sn:0};${NIGHTS[n]}WXN.nowT=null;return 0})()`);
    if (n == 'in') { const at = await g.E(`(()=>{const r=REGL.filter(r=>r.t=='house'||r.t=='cabin').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];if(!r)return '';const c=[r.x,terrainH(r.x,r.z)+1.9,r.z],a=(r.yaw||r.a||0)+.5;CAMV.force=[c,norm([sin(a),-.12,cos(a)]),.7];return r.t})()`); console.log('indoors', at); if (!at) continue }
    for (const [k, who] of [[0, 'person'], [1, 'beast'], [2, 'pale']].filter(q => WHO.includes(q[0]))) {
      if (k == 2 && !arg('all', '')) { save(`${n}-${who}`, await g.E(`(__fr(2,${n == 'in' ? 0 : 12}),canvas.toDataURL('image/png'))`)); continue }
      const m = n == 'in' ? await g.E(`({mean:+__fr(${k},0).mean.toFixed(1),o:[]})`) : await g.E(`__ms(${k},${JSON.stringify(D)})`);
      let far = 0, miss = 0; for (const [d, c] of m.o) { if (c >= 4) { far = d; miss = 0 } else if (++miss > 1) break }
      rows.push({n, who, far, mean: m.mean}); console.log(`${n.padEnd(6)} ${who.padEnd(7)} made out to ${String(far).padStart(2)} m   mean ${m.mean}   ${m.o.map(q => q.join(':')).join(' ')}`);
      save(`${n}-${who}`, await g.E(`(__fr(${k},${n == 'in' ? 0 : 12}),canvas.toDataURL('image/png'))`));
    }
  }
  errs.push(...g.errs); await g.close();
}
writeFileSync(`${arg('out', '.shots-see')}/see.json`, JSON.stringify(rows));
if (errs.length) { console.log('ERRORS', [...new Set(errs)].slice(0, 6).join('\n')); process.exit(1) }
