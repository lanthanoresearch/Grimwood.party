// Strips of pictures of what falls: a tree cut and falling, one the creature runs over or beats down, a house, cabin and barn coming down.
// Usage: node scripts/shots-falling.mjs [only=cut,fall,run,beat,snag,house,cabin,barn] [out=.shots-falling]   env: SEA=0,1  Q=low|med|high  W, H, SEED, DAY=0 (by night)
import {boot} from './lib-gp.mjs';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, ONLY = arg('only', 'cut,fall,run,beat,house,cabin,barn').split(','), out = arg('out', '.shots-falling');
for (const sea of (process.env.SEA ?? '0').split(',')) {
  const nm = sea == 1 ? 'winter' : 'summer', g = await boot({out, role: 'h', w: +(process.env.W || 560), h: +(process.env.H || 380), quality: process.env.Q || 'low', seed: +(process.env.SEED || 5), day: process.env.DAY != '0', pre: `SET.opt={...seaPick(SET.opt,${sea}),map:1};SET.max=3`}), {E, p} = g;
  await E(`document.querySelectorAll('#hud,#touch').forEach(x=>x.style.visibility='hidden');window.__h=G.me;window.__m=G.ents.find(e=>e.mon);__m.ai=null;for(const e of G.ents){if(e.ai)e.ai=null;if(e!==G.me&&!e.mon)e.pos=[-300-e.id*3,0,-300]}
   window.__put=(e,x,z,yw)=>{setState(e,'ok');e.pos=[x,surf(x,z,1e4),z];e.vel=[0,0,0];e.wv=[0,0];e.yaw=e.look=yw;if(e===G.me){IN.yaw=yw;IN.pitch=0}e.life=e.mon?e.maxLife:100;e.en=100;e.ground=true;e.rig.first=1;e.anim=null;e.cd=0};
   window.__find=(r0,r1,f)=>{let b=null,bs=1e9;for(let R=25;R<330;R+=6)for(let a=0;a<TAU;a+=.15)treesNear(cos(a)*R,sin(a)*R,t=>{if(t.r<r0||t.r>r1||f&&!f(t)||structAt(t.x,t.z)||propsAt(t.x,t.z).length)return;const s=R*.01+abs(terrainH(t.x+5,t.z)-terrainH(t.x-5,t.z))+abs(terrainH(t.x,t.z+5)-terrainH(t.x,t.z-5));if(s<bs){bs=s;b=t}});return b};
   window.__cam=(c,t,fov=.75)=>{CAMV.force=[c,norm(sub(t,c)),fov]};__put(__m,-280,-280,0);IN.e={};IN.d={};G.warm=0;0`);
  /* only the frames that are looked at are drawn: a software renderer takes seconds for one */
  const tick = (n = 1, js = '') => E(`for(let i=0;i<${n};i++){${js};T0+=1/30;logic(1/30)}0`), snap = async k => { await E('CAMV.pos=[...CAMV.force[0]];tick(1/60);0'); const d = await E(`canvas.toDataURL('image/jpeg',.93)`), f = `${out}/${nm}-${k}.jpg`; writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); return f }, strip = async (name, files, cols) => { const f = `${out}/${nm}-${name}.jpg`; execFileSync('montage', [...files, '-tile', `${cols}x`, '-geometry', '+3+3', '-background', '#222', '-quality', '88', f]); execFileSync('rm', files); console.log('strip', f) };
  const warm = async () => { await E(`G.warm=1;for(let i=0;i<2;i++)tick(1/60);G.warm=0;0`) };
  const eye = (t, a, d, h) => `(()=>{let b=null,bs=1e9;for(let q=0;q<TAU;q+=.2){const x=${t}.x+sin(q)*${d},z=${t}.z+cos(q)*${d};let c=abs(wrapA(q-(${a})))*.7;for(let k=.15;k<1;k+=.1)treesNear(lerp(x,${t}.x,k),lerp(z,${t}.z,k),o=>{const l=hypot(o.x-lerp(x,${t}.x,k),o.z-lerp(z,${t}.z,k));if(o.i!=${t}.i||o.j!=${t}.j)c+=max(0,1.6-l)});if(c<bs){bs=c;b=[x,terrainH(x,z)+${h},z]}}return b})()`;
  if (ONLY.includes('cut')) {
    await E(`{const t=window.__t=__find(.22,.3,t=>!TREES[t.sp].dead);const a=.8;__put(G.me,t.x+sin(a)*(t.r+.72),t.z+cos(a)*(t.r+.72),a+PI);G.me.tool={id:9001,k:'axe'};G.me.lt=null;refreshHold(G.me);{const f=aimYaw;window.__ay=a+PI;aimYaw=e=>e===G.me?__ay:f(e)}const c=${eye('__t', 'a+1.5', 3, 1.4)};__cam(c,[t.x,t.y+.8,t.z],.62)}0`); await warm(); const F = []; let k = 0;
    for (let i = 0; i < 1200 && k < 8; i++) { await tick(1, 'G.me.en=100;if(!(G.me.cd>0)&&!G.me.anim)attack(G.me,{})'); const d = await E(`(TREEF.cut.get(treeKey(__t))||{}).d||(treeGone(__t)?1:0)`); if (d >= [.05, .18, .32, .46, .6, .74, .88, 1][k]) { await tick(3); F.push(await snap('c' + k)); k++ } }
    await strip('cut', F, 4);
  }
  if (ONLY.includes('fall') || ONLY.includes('cut')) {
    await E(`{const t=window.__t=(()=>{let b=null,bs=1e9;__find(.26,.36,t=>{if(TREES[t.sp].dead)return 0;let n=0;for(let q=0;q<TAU;q+=.3)for(const d of[6,11])treesNear(t.x+sin(q)*d,t.z+cos(q)*d,()=>n++);if(n<bs){bs=n;b=t}return 0});return b})();const a=.8;__put(G.me,t.x+sin(a)*(t.r+.72),t.z+cos(a)*(t.r+.72),a+PI);const c=${eye('__t', 'a+1.7', 14, 2.6)};__cam(c,[t.x+sin(a+PI)*6,t.y+4.5,t.z+cos(a+PI)*6],1.2)}0`); await warm(); await E(`treeHurt(__t,.97,-sin(.8),-cos(.8),G.me.id,1);0`); await tick(3); const F = [await snap('f0')]; await E(`treeHurt(__t,.97,-sin(.8),-cos(.8),G.me.id,1);0`); const T = await E(`TREEF.fell.get(treeKey(__t)).Tn`);
    for (let i = 1; i < 8; i++) { const w = i < 7 ? T * [.55, .75, .87, .95, 1, 1.12][i - 1] : T + 3; await E(`{const F=TREEF.fell.get(treeKey(__t));while(G.t-F.t0<${w}){T0+=1/30;logic(1/30)}}0`); await tick(1); F.push(await snap('f' + i)) } await strip('fall', F, 4);
    const L = []; for (const [k, [b, u, h, al]] of [[.2, 3.4, 1.6, 0], [2.4, 5, 2.2, 5], [-2.3, 5, 1.5, 9], [.1, 7, 3, 13]].entries()) { await E(`{const F=TREEF.fell.get(treeKey(__t)),d=[sin(F.y),cos(F.y)],T_=[F.B[0]+d[0]*${al},0,F.B[2]+d[1]*${al}];T_[1]=terrainH(T_[0],T_[2])+.4;const a=F.y+PI/2+${b},c=[T_[0]+sin(a)*${u},0,T_[2]+cos(a)*${u}];c[1]=terrainH(c[0],c[2])+${h};__cam(c,T_,.8)}0`); await warm(); L.push(await snap('l' + k)) } await strip('lies', L, 4);
  }
  if (ONLY.includes('run')) {
    await E(`{const t=window.__t=__find(.12,.17);const a=2;__put(__m,t.x+sin(a)*9,t.z+cos(a)*9,a+PI);__put(G.me,t.x+40,t.z,0);window.__I0=aiThink;__m.ai={};aiThink=(e,dt)=>e===__m?{...IDLE,yaw:a+PI,mx:-sin(a),mz:-cos(a),run:1}:__I0(e,dt);const c=${eye('__t', 'a+1.2', 6.5, 2.4)};__cam(c,[t.x-sin(a)*1.2,t.y+1.7,t.z-cos(a)*1.2],1)}0`); await warm(); const F = []; let n = 0;
    for (let i = 0; i < 200 && F.length < 8; i++) { await tick(1); const go = await E(`treeGone(__t)?1:hypot(__m.pos[0]-__t.x,__m.pos[2]-__t.z)<3?.5:0`); if (go && n++ % 5 == 0) F.push(await snap('r' + F.length)) } await strip('run', F, 4); await E(`aiThink=__I0;__m.ai=null;0`);
  }
  if (ONLY.includes('beat')) {
    await E(`{const t=window.__t=__find(.27,.33,t=>TREES[t.sp].dead);const a=1;__put(__m,t.x+sin(a)*(t.r+1.5),t.z+cos(a)*(t.r+1.5),a+PI);__put(G.me,t.x+40,t.z,0);window.__I0=aiThink;__m.ai={};aiThink=(e,dt)=>e===__m?{...IDLE,yaw:a+PI,atk:!e.anim&&!treeGone(__t)?1:0}:__I0(e,dt);const c=${eye('__t', 'a+1.4', 7, 2.4)};__cam(c,[t.x-sin(a)*1,t.y+2.6,t.z-cos(a)*1],.95)}0`); await warm(); const F = []; let k = 0;
    for (let i = 0; i < 700 && k < 8; i++) { await tick(1); const d = await E(`(()=>{const F=TREEF.fell.get(treeKey(__t));return F?1+(G.t-F.t0)/F.Tn:(TREEF.cut.get(treeKey(__t))||{}).d||0})()`); if (d > [.1, .4, .8, 1.3, 1.7, 1.9, 2, 2.6][k]) { F.push(await snap('b' + k)); k++ } } await strip('beat', F, 4); await E(`aiThink=__I0;__m.ai=null;0`);
  }
  for (const k of ['house', 'cabin', 'barn']) if (ONLY.includes(k)) {
    /* its walls are struck one after another, as the creature does it from outside, then it comes down */
    await E(`{const r=window.__r=REGL.filter(r=>r.t=='${k}'&&hypot(r.x,r.z)<900).sort((a,b)=>{const c=r=>{let n=0;for(let q=0;q<TAU;q+=.3)for(const d of[9,12])treesNear(r.x+sin(q)*d,r.z+cos(q)*d,()=>n++);return n};return c(a)-c(b)})[0];const B=HOUSE['${k}'];window.__see=(a,d,h,ty,f)=>{let b=null,bs=1e9;for(let q=a-.8;q<a+.8;q+=.1){let c=abs(q-a);const x=r.x+sin(q)*d,z=r.z+cos(q)*d;for(let k=.35;k<=1;k+=.08)treesNear(lerp(r.x,x,k),lerp(r.z,z,k),o=>{c+=max(0,2-hypot(o.x-lerp(r.x,x,k),o.z-lerp(r.z,z,k)))});if(c<bs){bs=c;b=[x,terrainH(x,z)+h,z]}}__cam(b,[r.x,r.h+ty,r.z],f)};__put(G.me,r.x+50,r.z,0);__put(__m,r.x+60,r.z,0);
      window.__hit=n=>{for(let i=0;i<n;i++){const L=WALL_RUN[kindWas(r)];for(let t=0;t<300;t++){const w=[3,1,0,2][floor(t/6)%4]%L.length,[k,c,a,b,out]=L[w],q=lerp(a+1,b-1,(t*.137)%1),j=k=='u'?0:1;if(!r.ru&&segR(r).some(s=>wallOn(s,k,c)&&min(s[j],s[j+2])<q&&max(s[j],s[j+2])>q)){for(let z=0;z<9&&!wallHurt(__m,[r,w,q],3,sin(r.yaw),cos(r.yaw),4);z++);break}}}};__see(r.yaw+.7,B.l+9,3.6,2.2,.95)}0`); await warm();
    const F = [], fell = () => E(`(()=>{const W=wallOf(__r);return W&&W.fall?G.t-W.fall.t0:-1})()`); F.push(await snap('h0')); for (const n of [3, 3]) { await E(`__hit(${n});0`); await tick(50); F.push(await snap('h' + F.length)) } for (let i = 0; i < 40 && await fell() < 0; i++) { await E(`__hit(1);0`); await tick(6) }
    for (const w of [1.2, 1.9, 2.15, 2.45, 2.8, 3.3, 4.6, 7]) { for (let i = 0; i < 400 && await fell() < w; i++) await tick(1); F.push(await snap('h' + F.length)) } await E(`__see(__r.yaw+2.6,9,1.9,.6,1);0`); await warm(); F.push(await snap('h11')); await strip(k, F, 4);
  }
  await g.close();
}
