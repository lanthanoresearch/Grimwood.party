// The closing scene of every way a night ends (92a), as a strip of pictures: node scripts/shots-endings.mjs mk=b cases=dawn,monster,people [t=1,3.5,6,8.5,11]
// [size=480x270] [sea=0|1] [wx=..] [map=0..4] [place=open|slope] [seed=3] [pub=1] [hurt=1] [q=low] [out=.shots-endings] [v=1: where things are]
// cases: dawn set time people monster last lost cold car. One strip a case: out/<mk>-<case><tag>.png
import {boot} from './lib-gp.mjs';
import {execFileSync} from 'node:child_process';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const [w, h] = arg('size', '480x270').split('x').map(Number), mk = arg('mk', 'b'), CS = arg('cases', 'dawn,time,people,monster').split(','), T = arg('t', '1,3.5,6,8.5,11').split(',').map(Number), tag = arg('tag', ''), V = arg('v', ''), ty = 'bpsf'.indexOf(mk);
process.env.QA_NOAUDIO = '1';
const g = await boot({out: arg('out', '.shots-endings'), role: 'h', w, h, day: false, quality: arg('q', 'low'), seed: +arg('seed', 3), dpr: +arg('dpr', 1),
  pre: `SET.opt={...SET.opt,sea:${arg('sea', 0)},map:${arg('map', 1)}${arg('wx', '') ? ',wx:' + arg('wx', '') : ''}};SET.max=${arg('ppl', 5)};SET.mon=${arg('mon', 1)};SET.mk='${mk}'`});
const {E, p} = g;
await E(`window.__mk=(won,car)=>{const C=${+arg('k', 0)};let P=null;for(let i=C;i<6000&&!P;i++){const a=i*2.4,r=25+i*.05,x=cos(a)*r,z=sin(a)*r,h=terrainH(x,z),s=max(abs(terrainH(x+2,z)-h),abs(terrainH(x,z+2)-h));
    if(waterAt(x,z)==null&&!structAt(x,z)&&spotOK(x,z)&&('${arg('place', 'open')}'=='slope'?s>.7&&s<1.4:s<.5))P=[x,h,z]}
  const put=(e,q)=>{e.pos=[...q];e.vel=[0,0,0];e.out=0;e.kst=0;e.seat=null;e.life=80;e.deadT=0;e.how='';e.anim=null;e.ai=null;e.rig.rag=null;e.rig.first=1;e.ground=true;e.fm=0;e.form=0;setState(e,'ok')};
  G.phase='play';G.shown=0;G.R=null;G.winner=null;RISE.film=null;const H=hunters(),M=monsters(),mode=car||won=='esc'?'obj':won=='last'?'classic':won=='lost'?'night':won=='time'?'hunt':'night';
  G.setup.mode=mode;G.setup.goals=0;G.setup.pub=${arg('pub', '') ? '{}' : 'undefined'};modeStart(G.setup);G.t=600;if(car){for(let i=0;i<80&&!G.mp.S.some(s=>s.k=='board');i++){G.setup.seed='T'+i;G.mp=modePlan(G.setup)}G.md.st=G.mp.S.length-1}
  H.forEach((e,i)=>{const a=i*1.9,r=1.2+i*.8,q=[P[0]+cos(a)*r,0,P[2]+sin(a)*r];q[1]=surf(q[0],q[2],P[1]+1);put(e,q);e.yaw=e.look=a});M.forEach((m,i)=>{const q=[P[0]-4-i*5,0,P[2]+2.5];q[1]=surf(q[0],q[2],P[1]+1);put(m,q);m.yaw=m.look=1.9});
  for(let i=0;i<20;i++){T0+=1/30;for(const e of G.ents)e.rig.update(e,1/30,surf)}
  const die=(e,t,i)=>{e.deadAt=t;if(e.mon){e.life=0;setState(e,'dead');e.deadDir=1}else{e.fallK=[1.4,.3,.8];if(M[0]){e.lastMon=M[0].id;blowTo(e,400,M[0],'claw')}if(e.state!='dead'){e.life=0;setState(e,'dead')}e.deadAt=t;emit('blood',{p:e.pos,r:.8})}};
  if(${+arg('hurt', 0)}){H[1].wound[2]=1;H[1].life=30;if(H[2]){H[2].limb[1]=0;H[2].life=40}}
  if(won=='monster'||won=='lost')H.forEach((e,i)=>die(e,500+i,i));if(won=='people')M.forEach((e,i)=>die(e,500+i,i));if(won=='last')H.forEach((e,i)=>i&&die(e,500+i,i));
  if(car)H.forEach((e,i)=>{if(i<4){e.out=500+i;G.md.out[e.id]=e.out;e.pos[1]=-400}});
  for(let i=0;i<110;i++){T0+=1/30;for(const e of G.ents){if(e.state=='dead')e.deadT+=1/30;e.rig.update(e,1/30,surf)}for(const e of G.ents)if(e.state=='dead'&&!e.out&&e.rig.w.pel){const c=e.rig.w.pel;e.pos=[c[0],surf(c[0],c[2],c[1]+.4),c[2]]}}
  G.winner=won;G.R=result(won);startRise();return RISE.film?RISE.film.length:0};0`);
/* (the bodies of some kinds are made a while after the page is there: seen once first) */
await E(`__mk('dawn',0);tick(1/30);0`); await new Promise(r => setTimeout(r, mk == 's' ? 15000 : 2500)); await E(`tick(1/30);0`);
for (const c of CS) {
  const car = c == 'car', won = car ? 'esc' : c; if (c == 'set') await E(`0`);
  const t0 = Date.now(), n = await E(`__mk('${won}',${car ? 1 : 0})`); const L = []; let last = 0;
  for (const t of T) {
    await E(`while(RISE.t<${t}-.07&&G.phase=='rise'){T0+=1/30;logic(1/30);stageCam(1/30)}tick(1/30);tick(1/30);0`);
    if (V) console.log(t, await E(`JSON.stringify(G.ents.filter(e=>!e.out).map(e=>[e.id,e.state,...e.pos.map(v=>+v.toFixed(1)),+e.yaw.toFixed(1)]))`));
    L.push(await g.shot(`f-${mk}-${c}${tag}-${t}`));
  }
  const o = `${g.out}/${mk}-${c}${tag}.png`; execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\nI=[Image.open(f).convert('RGB') for f in sys.argv[2:]];w,h=I[0].size;c=${w > h ? 2 : 4};S=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))\nfor i,m in enumerate(I):S.paste(m,((i%c)*w,(i//c)*h))\nS.save(sys.argv[1])`, o, ...L]);
  console.log(c, mk, 'shots of the scene:', n, 'in', Math.round((Date.now() - t0) / 1000), 's', o);
}
await g.close();
