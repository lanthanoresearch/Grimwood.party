// How often somebody who runs through the real woods goes down or stumbles, by what, and how much points in footing do (owner messages
// 253, 256, 261, 262). Straight lines in every direction, a turn when something is in the way.
// node scripts/test-trip-rate.mjs [runs=40] [secs=30] [check=1]
import {nodeSim} from './lib-node-sim.mjs';
const A = n => { const a = process.argv.find(a => a.startsWith(n + '=')); return a && a.slice(n.length + 1) }, RUNS = +(A('runs') || 40), SECS = +(A('secs') || 30);
const S = nodeSim({seed: A('seed') || 'ESC1', land: 1, ai: 0, rand: 11, monsters: 1});
const go = (sx, p) => S.json(`(()=>{const h=G.me;h.ap={...cleanAp({...h.ap,sx:${sx},sh:0}),ft:${p}+2};const by={},st={n:0};let m=0,f=null;const F=fall;const keep=F;let on=0;
  const why=()=>{if(h.rush>.9||h.rsh>.9)return'(too fast downhill)';const s=(new Error().stack||'').split('\\n').map(x=>(x.match(/at (?:Object\\.)?([\\w$.]+)/)||[])[1]).filter(Boolean);return s.filter(x=>!/^(why|fall|eval|globalThis|Array|forEach)/.test(x)).slice(0,2).join('<')};
  fall=(e,w)=>{if(on&&e===h&&e.state=='ok'){const k=w+' '+why();by[k]=(by[k]||0)+1}return F(e,w)};
  const dt=1/30;const rnd=rng(77);for(let r=0;r<${RUNS};r++){let x,z,n=0;do{x=(rnd()-.5)*700;z=(rnd()-.5)*700}while((wQ(x,z)||rimDist(x,z)>-60)&&n++<200);
   Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],dz:0,bal:0,stum:0,ground:true,tripT:0,sfT:0,rush:0,ank:0,tired:false,lie:null,sld:null,use:null,act:null,anim:null,ov:null,seat:null,wL:null,wsw:0,wd:0});h.pos=[x,terrainH(x,z),z];h.vel=[0,0,0];h.wv=[0,0];let a=rnd()*TAU,b0=0,q=[x,z];h.rig=new Rig(false);on=0;
   for(let i=0;i<${SECS}*30;i++){h.en=enMax(h);h.tired=false;h.life=maxLife(h);const M=G.ents.find(e=>e.mon);M.ai=null;M.pos=[x+900,0,z];G.t=min(G.t,100);T0+=dt;h.rsh=h.rush;on=1;simStep(dt,{[h.id]:{...IDLE,yaw:a,pitch:0,mx:sin(a),mz:cos(a),run:1}});on=0;
    if((h.bal||0)>.45&&b0<=.45)st.n++;b0=h.bal||0;if(h.state!='ok'){Object.assign(h,{state:'ok',st:0,bal:0,stum:0,lie:null,sld:null,fallK:null,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0]});h.vel=[sin(a)*4,0,cos(a)*4];h.ground=true}
    if(i%15==14){const d=hypot(h.pos[0]-q[0],h.pos[2]-q[1]);m+=min(d,5);if(d<.8)a+=1+rnd()*2;q=[h.pos[0],h.pos[2]];if(rimDist(q[0],q[1])>-40||h.wL!=null&&h.wd>.4)break}}}
  fall=F;return {m,by,st:st.n,ft:footingOf(h)}})()`);
let bad = 0; const res = {};
for (const [n, sx, p] of [['a man, nothing in footing', 0, 0], ['a woman, nothing in footing', 1, 0], ['a man, poor footing (-2)', 0, -2], ['a man, two points', 0, 2], ['a woman, two points', 1, 2], ['a woman, three points', 1, 3]].slice(0, +(A('who') || 9))) {
  const r = go(sx, p), falls = Object.entries(r.by).reduce((a, [w, b]) => a + (/water|branch|bonk/i.test(w) ? 0 : b), 0) /* (not the river, nor a branch in the face) */, k = r.m / 1000; res[n] = falls / k;
  console.log(`${n} (${r.ft.toFixed(2)}): ${k.toFixed(1)} km, ${(falls / k).toFixed(1)} falls and ${(r.st / k).toFixed(1)} stumbles a km  ${JSON.stringify(r.by)}`);
}
if (A('check')) { const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
  ok(res['a man, nothing in footing'] < 1.6 && res['a woman, nothing in footing'] < 3, 'it does not happen all the time'); ok(res['a man, two points'] < .5 && res['a woman, two points'] < .8, 'with points in footing almost never'); }
process.exit(bad ? 1 : 0);
