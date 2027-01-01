// Pictures of the dome over the world. Usage: node scripts/shots-dome.mjs [out=dir] [seed=5] [q=low] [part=edge,high,gate]   (after node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, parts = arg('part', 'edge,high,gate').split(',');
const g = await boot({out: arg('out', '.shots-dome'), role: 'h', w: 800, h: 450, day: false, quality: arg('q', 'low'), seed: +arg('seed', 5), pre: "SET.max=4;SET.mon=1;SET.wake=0;SET.opt={...SET.opt,dark:0};" + arg('pre', '')}), E = g.E || (s => g.p.evaluate(s));
await E(`for(const e of G.ents)e.ai=null;coach.on=0;$('tip').hidden=true;$('hud').hidden=true;RSK.force=1;WX.force=1;window.__cf=camFor;domeLine();
 window.__view=(a,d)=>{if(!a){camFor=__cf;return}window.__c=[a,norm(d)];camFor=()=>{CAMV.hide=null;return window.__c}};
 for(const e of G.ents)if(e!==G.me)e.pos=[300,terrainH(300,0),0];
 window.__a=1;for(let b=.4;b<6.2;b+=.05){const[x,z]=domeAt(b,-8),[u,w]=domeAt(b,-1);if(waterAt(x,z)==null&&!structAt(x,z)&&abs(terrainH(x,z)-terrainH(u,w))<1.2){let t=0;treesNear(x,z,()=>t++);if(t<3){window.__a=b;break}}}
 window.__me=o=>{const[x,z]=domeAt(__a,o);G.me.pos=[x,terrainH(x,z),z];G.me.vel=[0,0,0]};window.__eye=(a,o,up,yaw,p)=>{const[x,z]=domeAt(a,o),y=terrainH(x,z)+up,A=PI/2-a+yaw;__view([x,y,z],[sin(A)*cos(p),sin(p),cos(A)*cos(p)])};0`);
const snap = async (n, t = 8) => { await g.tick(t); await g.shot(n) }, eye = (o, up, yaw, p, a = '__a') => E(`__me(${Math.min(-.6, o + .8)});__eye(${a},${o},${up},${yaw},${p});0`);
if (parts.includes('edge')) { await eye(-60, 1.7, 0, .05); await snap('1-sixty-metres-off', 40); await eye(-18, 1.7, 0, .05); await snap('2-eighteen'); await eye(-4, 1.7, .0, .0); await snap('3-four', 30); await eye(-1.2, 1.7, 1.15, .1); await snap('4-along-it'); await E(`{const[x,z]=domeAt(__a,-.05);DOMH.length=0;domeHit([x,terrainH(x,z)+1.5,z],.9,0)}0`); await eye(-3.2, 1.7, .25, -.02); await snap('5-touched', 14) }
if (parts.includes('high')) {
  await E(`window.__m3=(k)=>{const D=env.moonD,t=1/hypot(hypot(D[0],D[2])/WORLD_R,D[1]/DOME.top);return mul(D,t*k)};{const p=__m3(.55);G.me.pos=[p[0],terrainH(p[0],p[2]),p[2]];__view(p,env.moonD)}0`); await snap('9-half-way-to-the-moon', 30);
  await E(`__view(__m3(.9),env.moonD);0`); await snap('10-near-the-moon'); await E(`{const p=__m3(.96);__view(p,[-.5,.25,.8])}0`); await snap('11-under-the-glass'); await E(`{const p=__m3(.9);__view(p,[-.7,-.5,-.3])}0`); await snap('12-down-on-the-world') }
if (parts.includes('gate')) {
  await E(`domeLine();window.__x=-60;heliShow=()=>{const a=__a,R=domeTab(DOML.R,a),c=cos(a),s=sin(a),r=R+__x,H={p:[c*r,terrainH(c*(R-5),s*(R-5))+34,s*r],v:[c*60,0,s*60],sp:60,yaw:PI/2-a,pitch:.12,roll:0,hov:0,R:rotYXZ(PI/2-a,.12,0)};const dm=domeHeli(H);HV.gate=dm.g;if(!dm.k)return HV.S=null;return HV.S={H,cut:dm.cut,loud:1,rope:null,beam:null,cab:0}};0`);
  for (const [x, n] of [[-60, '13-before'], [-2, '14-half-through'], [26, '15-gone']]) { await E(`window.__x=${x};0`); await eye(-46, 24, .06, .16); await snap(n) } }
console.log('errors', g.errs.length, g.errs.slice(0, 3)); await g.close?.(); process.exit(0);
