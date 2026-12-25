// A trip is a fall on your face where you are, not a leap (owner message 260): how far the body goes after the foot is caught, whether it
// ever rises, and how it lies. Every kind of trip at a sprint, on the flat and downhill.
// node scripts/test-trip.mjs [n=12]
import {readFileSync} from 'node:fs';
import {nodeSim} from './lib-node-sim.mjs';
const N = +((process.argv.find(a => a.startsWith('n=')) || 'n=12').slice(2));
const S = nodeSim({seed: 'ESC1', land: 1, ai: 0, rand: 7, monsters: 1});
/* the bare slope of test-slopes */
const src = readFileSync(new URL('./test-slopes.mjs', import.meta.url), 'utf8'), a = src.indexOf("window.__g=0;t('terrainH'"), b = src.indexOf('window.__trial=');
S.ev(`(()=>{const o=[];const t=(n,f)=>{try{f();o.push(n+' ok')}catch(e){o.push(n+' '+e.message)}};\n${src.slice(a, b)};return o.join()})()`);
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const run = (g, v, how, fem) => S.json(`(()=>{const h=G.me;__g=${g};RISK.k=0;const o=[];for(let n=0;n<${N};n++){h.ap={...h.ap,sx:${fem ? 1 : 0}};setState(h,'ok');Object.assign(h,{life:maxLife(h),bal:0,stum:0,land:0,dz:0,tripT:0,sfT:0,rush:0,ank:0,ground:true,crouch:false,prone:false,lie:null,sld:null,fallK:null,use:null,act:null,anim:null,willF:0});h.pos=[0,terrainH(0,0),0];h.vel=[0,0,-${v}];h.wv=[0,0];h.yaw=h.look=PI;h.rig=new Rig(false);
  for(const m of G.ents)if(m.mon){m.ai=null;m.pos=[300,terrainH(300,0),0]}const dt=1/60,step=()=>{h.en=enMax(h);const m=G.ents.find(e=>e.mon);G.t=min(G.t,100);T0+=dt;simStep(dt,{[h.id]:{...IDLE,yaw:PI,pitch:0,mx:0,mz:-1,run:1}});h.rig.update(h,dt,surf)};
  for(let i=0;i<40+n*3;i++)step();if(h.state!='ok'){n--;if(o.g=(o.g||0)+1,o.g>40)break;continue}h.vel=[0,0,-${v}];const p0=[...h.pos],q0=h.rig.P.pel,top0=(q0?q0[1]*(h.rig.k||1):1)-terrainH(0,p0[2]);
  ${how};let up=0,t=0,far=0,at35=0,al=null,f1=0;if(h.state!='down'){o.push(null);continue}
  for(let i=0;i<150&&h.state=='down';i++){step();const R=h.rig.rag;if(!R)continue;const k=h.rig.k||1,p=R.p.pel,x=p[0]*k,y=p[1]*k,z=p[2]*k;up=max(up,y-terrainH(x,z)-top0);far=hypot(x-p0[0],z-p0[2]);if(i==21)at35=far;if(i==60){al=h.rig.lieInfo().a;f1=far}if(R.still>.2&&!t)t=i*dt}
  o.push({far:f1,at35,up,a:al==null?null:abs(wrapA(al)),lie:h.lie})}return o})()`).filter(Boolean);
const mean = L => L.reduce((a, b) => a + b, 0) / Math.max(1, L.length);
const K = {
  'a foot caught (a log, a root, a tent)': [0, 5.5, `fall(h,'trip')`, 1.6],
  'the same at a jog': [0, 3.5, `fall(h,'trip')`, 1.3],
  'over somebody lying there': [0, 5.5, `{const F=BODF.trip,R=RISK.k;BODF.trip=1e6;RISK.k=1;h.onB=1;h.sfT=0;for(let i=0;i<400&&h.state=='ok';i++){h.onB=1;h.sfT=0;h.vel=[0,0,-5.5];slopeFoot(h,1/60)}BODF.trip=F;RISK.k=R}`, 1.6],
  'downhill, much too fast': [.3, 7.5, `{h.rush=1.35;h.sfT=0;RISK.wait=0;for(let i=0;i<900&&h.state=='ok';i++){h.rush=1.35;h.vel=[0,0,-7.5];slopeFoot(h,1/60)}}`, 2.8],
};
for (const [n, [g, v, how, max]] of Object.entries(K)) {
  let L; try { L = run(g, v, how) } catch (e) { console.log('FAIL ' + n + ': ' + String(e.message).slice(0, 160)); bad++; continue }
  const face = L.filter(x => x.a != null && x.a < 1).length;
  ok(L.length > N / 2 && mean(L.map(x => x.far)) < max && Math.max(...L.map(x => x.up)) < .12 && face >= L.length * .7, `${n}, at ${v} m/s: lies ${mean(L.map(x => x.far)).toFixed(1)} m on (at most ${Math.max(...L.map(x => x.far)).toFixed(1)}; after a third of a second ${mean(L.map(x => x.at35)).toFixed(1)}), rose ${Math.max(...L.map(x => x.up)).toFixed(2)} m, a second later on their face ${face} of ${L.length}${process.argv.includes('v') ? ' ' + L.map(x => (x.a ?? 9).toFixed(1) + '/' + x.lie).join(' ') : ''}`);
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
