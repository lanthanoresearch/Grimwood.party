/* Looks at the wild animals in the game itself. A solo night, everyone else sent away; a group is put where the camera
   can follow it and frames are driven by hand.
     node scripts/shots-wildlife.mjs outDir only=name,name w=640 h=420 q=med
   Frame sequences (graze, walk, bolt...) come out as name-00.png, name-01.png ...: scripts/sheet.py makes a sheet of them. */
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), A = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const out = resolve(process.argv[2] || '.shots-wildlife'), only = A('only').split(',').filter(Boolean), W = +(A('w') || 640), H = +(A('h') || 420); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: W, height: H } }), errs = []; p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() == 'error' || m.type() == 'warning' && /oops|wild/i.test(m.text())) errs.push(m.text()) });
await p.addInitScript(q => { window.__T = 1; try { const s = JSON.parse(localStorage.gw_s || '{}'); s.q = q; } catch (e) {} }, A('q') || 'med');
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, { timeout: 600000 }); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), wait = ms => new Promise(r => setTimeout(r, ms));
await E(`LB.host=true;SET.role='h';hostGame(1);0`).catch(() => 0); await wait(300); await E(`$('bGo').click();0`); await wait(1500);
await E(`G.ct=CUTL;for(let i=0;i<4;i++)tick(.05);document.querySelectorAll('#menu,#warn,.scr,#hud').forEach(x=>x.style.visibility='hidden');
 window.__away=()=>{for(const e of G.ents)if(e!==G.me){e.ai=null;e.pos=[e.pos[0]*0+260+e.id,0,260];e.pos[1]=terrainH(e.pos[0],e.pos[2])}};__away();WIL.arr=WIL.arr.map(()=>1e9);0`);
for (let i = 0; i < 40 && !(await E('!!WILM_.kinds')); i++) await wait(250);
console.log('phase', await E('G.phase'), 'meshes', await E('!!WILM_.kinds'), 'quality', await E('Q===QUAL.high?"high":Q===QUAL.med?"med":"low"'));
/* an open spot: no trunk within 5 m, 12 m of view */
await E(`window.__spot=(x0,z0,R)=>{for(let k=0;k<4000;k++){const a=k*2.4,r=8+k*.06,x=x0+sin(a)*r,z=z0+cos(a)*r;let ok=wilOk(x,z,.8);if(ok)treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<R+t.r)ok=false});if(ok)return[x,z]}return[x0,z0]};
 window.__at=(i,x,z,d,m=0)=>{const C=wilCast(i),X=[];C.forEach((c,a)=>X.push(round(x*10+sin(a*2.4)*(a?26:0)),round(z*10+cos(a*2.4)*(a?26:0))));wilSet(i,{n:(WIL.g[i]?WIL.g[i].n:0)+1,t:G.t,x:X,d:round(d*100),m,dl:0,tf:0,D:0,w:-1});return 0};
 window.__host=0;window.__cam=null;window.__run=(n,dt=1/30)=>{for(let i=0;i<n;i++){WIL.tk=9;G.t+=dt;T0+=dt;wilTick(dt);wilRigs(dt);wilLife(dt)}return 0};window.__draw=(n=1)=>{for(let i=0;i<n;i++){if(__cam)__cam();draw(1/30)}return 0};0`);
const shot = async n => { await E('__draw()'); await p.screenshot({ path: `${out}/${n}.png`, timeout: 240000 }) };
const seq = async (name, n, k, dt) => { for (let i = 0; i < n; i++) { await E(`__run(${k},${dt || 1 / 30})`); await shot(name + '-' + String(i).padStart(2, '0')) } };
const lead = `const q=WIL.g[__i].an[__a],o=q.o,y=terrainH(o.x,o.z)`;
/* the camera beside, before or behind the animal */
const follow = (i, a, ang, dist, h, fov) => E(`window.__i=${i};window.__a=${a};window.__cam=()=>{const q=WIL.g[__i].an[__a],o=q.o;if(!q.ok)return;const y=terrainH(o.x,o.z),Y=(__yw??(q.vy||0))+${ang},c=[o.x+sin(Y)*${dist},0,o.z+cos(Y)*${dist}];c[1]=max(terrainH(c[0],c[2])+.5,y+${h});CAMV.force=[c,norm(sub([o.x,y+${h * .8},o.z],c)),${fov},.5]};0`);
const S = {
  /* each kind shot where it stands: how it goes down and lies (88w-hunted) */
  async dead() { for (const [i, n, D] of [[1, 'deer', 4.6], [2, 'fox', 2.6], [3, 'rabbit', 1.7], [4, 'coon', 2.3]]) {
    await E(`window.DAY=1;window.__s=__spot(G.me.pos[0]+${i}*9,G.me.pos[2],6);window.__yw=null;__at(${i},__s[0],__s[1],1);__run(20);{const g=WIL.g[${i}],q=g.an[0],Y=(q.vy||0)+1.25,c=[q.o.x+sin(Y)*${D},0,q.o.z+cos(Y)*${D}];c[1]=terrainH(c[0],c[2])+${D}*.36;window.__dd=0;window.__cam=()=>{const d=WIL.dg&&WIL.dg.an[WIL.dg.an.length-1],o=window.__dd&&d?d.o:q.o;CAMV.force=[c,norm(sub([o.x,terrainH(o.x,o.z)+.3,o.z],c)),.6,.5]}}0`);
    await E('__draw(2);__run(12);__draw(1);__run(4)'); await shot(n + '-0'); await E(`{const g=WIL.g[${i}],q=g.an[0];wilHurt({q,g,p:[q.o.x,terrainH(q.o.x,q.o.z)+.6,q.o.z],t:3},400,G.me,[.3,0,.9]);window.__dd=1}0`);
    for (const [j, k] of [[1, 5], [2, 5], [3, 8], [4, 40]]) { await E(`__run(${k})`); await shot(n + '-' + j) } } },
  async day() { await E('window.DAY=1;0'); const s = JSON.parse(await E('JSON.stringify(__spot(G.me.pos[0],G.me.pos[2],5))')); await E(`window.__s=${JSON.stringify(s)};window.__yw=null;__at(0,__s[0],__s[1],1)`); await follow(0, 0, 1.2, 4.2, 1.1, .32); await E('__run(30)'); await seq('day', 3, 20); await follow(0, 0, .5, 1.6, 1.3, .3); await E('__run(2)'); await shot('day-close'); await E('window.DAY=0;0') },
  async walk() { await E(`window.DAY=1;window.__s=__spot(G.me.pos[0],G.me.pos[2],4);window.__yw=null;__at(0,__s[0],__s[1],1);0`); await E(`for(let k=0;k<400;k++){const q=WIL.g[0]&&WIL.g[0].an[0];__run(1,.25);if(q.o.act=='go'&&q.o.leg.P.L>5)break}`); await follow(0, 0, 1.57, 4.5, 1, .32); await E('__run(3)'); await seq('walk', 12, 4); await E('window.DAY=0;0') },
  async bolt() { await E(`window.DAY=1;window.__yw=null;window.__s=__spot(G.me.pos[0],G.me.pos[2],4);__at(0,__s[0],__s[1],1);0`); await follow(0, 0, 1.75, 6.5, 1.1, .34); await E('__run(40)'); await E(`{const g=WIL.g[0];wilRun(g,g.an,[1,.3],null)}0`); await seq('bolt', 20, 3); await E('window.DAY=0;0') },
  /* from a person's eyes at night: deer among the trees 25-35 m off, by moonlight, in a flashlight's beam, in heat sight */
  async night() {
    await E(`window.DAY=0;window.__cam=null;window.__s=__spot(G.me.pos[0]-28,G.me.pos[2],2.5);__at(0,__s[0],__s[1],1.2);window.__eye=()=>{const m=G.me,c=[m.pos[0],m.pos[1]+1.62,m.pos[2]],o=WIL.g[0].an[window.__aim||0].o;CAMV.force=[c,norm(sub([o.x,terrainH(o.x,o.z)+.9,o.z],c)),window.__fov||.5,.5]};window.__cam=()=>{const m=G.me,o=WIL.g[0].an[0].o;if(o.x!=null&&!window.__held){const a=atan2(m.pos[0]-__s[0],m.pos[2]-__s[1])}__eye()};
     /* stand 24 m off with a clear view */{const s=__s;let best=null;for(let k=0;k<200&&!best;k++){const a=k*2.4,r=window.__dist||19,x=s[0]+sin(a)*r,z=s[1]+cos(a)*r;if(wilOk(x,z,.5)&&los([x,terrainH(x,z)+1.6,z],[s[0],terrainH(s[0],s[1])+.8,s[1]]))best=[x,z]}if(best){G.me.pos=[best[0],terrainH(...best),best[1]];}}0`);
    await E('__run(60)'); await shot('night-moon');
    await E(`{const m=G.me;m.lt={k:'flash',lit:1,fuel:300,id:9001};const o=WIL.g[0].an[0].o;m.look=m.yaw=atan2(o.x-m.pos[0],o.z-m.pos[2]);IN.yaw=m.look;IN.pitch=-.03;/* the hand is not posed here: the beam is held on the deer */const aim=()=>{const o=WIL.g[0].an[window.__aim||0].o,p=[m.pos[0]+.2,m.pos[1]+1.35,m.pos[2]];return[p,norm(sub([o.x,terrainH(o.x,o.z)+.9,o.z],p))]};for(const[k,i]of[['lp',0],['ld',1]])Object.defineProperty(m,k,{get:()=>aim()[i],set(){},configurable:true})}0`);
    await E(`{const g=WIL.g[0];wilSet(0,{...wilRec(g),tf:G.t,D:12,w:G.me.id})}0`); await E(`{const c=[G.me.pos[0],G.me.pos[1]+1.6,G.me.pos[2]];window.__aim=max(0,WIL.g[0].an.findIndex(q=>q.o.x!=null&&los(c,[q.o.x,terrainH(q.o.x,q.o.z)+1,q.o.z])))}__run(50)`); await shot('night-torch'); if (A('dbg')) console.log(await E('JSON.stringify([G.me.state,G.me.lt,G.me.lp,G.me.ld,G.phase,hunters().length,WIL.g[0].an.map(q=>[q.ok,q.d,!!q.rig,q.rig&&q.rig.w.eyes&&q.rig.w.eyes[0],q.rig&&q.rig.w.fw])])')); await E('window.__fov=.14;__run(2)'); await shot('night-torch-near'); await E('window.__fov=.5;0');
    await E(`{const m=G.me;m.lt=null;for(const k of['lp','ld'])Object.defineProperty(m,k,{value:null,writable:true,configurable:true})}0`);
  },
  /* what the creature sees */
  async heat() { if (only.length && !only.includes('night')) await S.night(); await E(`{const f=renderScene;renderScene=S=>{S.post.sense=window.__hs||0;return f(S)}}window.__hs=1;window.__fov=.4;0`); await shot('heat'); await E('window.__fov=.14;0'); await shot('heat-near'); await E('window.__hs=0;window.__fov=.5;0') },
  /* the other animals beside the path: a fox trotting, a rabbit, a raccoon, side on at dusk */
  async others() { await E('window.DAY=1;window.__yw=null;0'); for (const [i, n, d] of [[2, 'fox', 2.6], [3, 'rabbit', 1.5], [4, 'coon', 2.2]]) { await E(`window.__s=__spot(G.me.pos[0],G.me.pos[2],3);WIL.g[0]=null;__at(${i},__s[0],__s[1],1);0`); await follow(i, 0, 1.4, d, .5, .3); await E('__run(20)'); await shot(n + '-still'); await E(`{const g=WIL.g[${i}];wilRun(g,g.an,[1,.3],null)}__run(24);0`); await seq(n, 3, 3) } await E('window.DAY=0;0') },
  /* the small things, each close up in daylight */
  async small() {
    await E(`window.DAY=1;__s=__spot(G.me.pos[0],G.me.pos[2],4);window.__cam=()=>{const s=__s,y=terrainH(s[0],s[1]),c=[s[0]+(window.__cd||[0,.7,1.8])[0],y+(window.__cd||[0,.7,1.8])[1],s[1]+(window.__cd||[0,.7,1.8])[2]];CAMV.force=[c,norm(sub([s[0],y+.55,s[1]],c)),.36,.1]};
      window.__only=0;const life=wilLife;0`);
    const put = l => E(`{const s=__s,y=terrainH(s[0],s[1]);WLF.list={};WLF.N=0;for(const[k,x,h,z,sz,yaw,p,a,b,c]of ${JSON.stringify(l)})wlfPut(k,[s[0]+x,y+h,s[1]+z],sz,wlfQ(yaw,p),a||0,b||0,c||0,1);__draw()}0`);
    await E(`{const s=__s,y=terrainH(s[0],s[1]);WLF.sit={p:[s[0]-.45,y+.35,s[1]+.2],y:-.2,h:.7};const O={b:WLF.sit.p,y:-.2,h:.7};WLF.sit.B=wlfSit(O)}0`); await put([['owlf', .45, .75, -.2, 1, 2.2, .1, .2]]); await p.screenshot({ path: out + '/small-owl.png', timeout: 240000 }); await E('WLF.sit=null;0');
    await put([['bird', -.55, .8, .6, 1.4, 1.2, .2, .5], ['bird', -.2, .55, .6, 1.4, 2.4, .1, -.4], ['crow', .3, .8, 0, 2.2, 1.9, .1, .35], ['bat', .15, .45, .8, 1.3, .4, .2, .5]]); await p.screenshot({ path: out + '/small-birds.png', timeout: 240000 });
    await put([['fish', -.35, .5, .8, .5, 1.4, 0, 0, 0, 1], ['fish', -.2, .75, .5, .5, 2.6, .3, 0, 0, 2.5], ['frog', .25, .42, 1, .3, .7, .1], ['frog', .45, .7, .8, .3, -1.2, .1]]); await p.screenshot({ path: out + '/small-water.png', timeout: 240000 });
    await E('window.DAY=0;0');
  },
};
for (const n in S) { if (only.length ? !only.includes(n) : false) continue; const t = Date.now(); await S[n](); console.log(n, ((Date.now() - t) / 1000).toFixed(0) + ' s') }
console.log(errs.length ? [...new Set(errs)].slice(0, 12).join('\n') : 'no errors'); await b.close();
