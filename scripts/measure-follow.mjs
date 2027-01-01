// "Follow": does an AI person who is asked come along, and stay along? Whole nights; every little while the player walks up to one of
// them who is in the middle of something, looks at them and holds Use like a person does, then walks on for half a minute. Told: whether the
// asking worked, how long until they were on their way, and what they did instead.
//   node scripts/measure-follow.mjs [seeds=1-3] [asks=8] [mode=classic,hunt,obj,night] [mon=1] [show=0]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const range = s => s.split(',').flatMap(q => { const [a, b] = q.split('-').map(Number); return b ? Array.from({length: b - a + 1}, (_, i) => a + i) : [a] });
const SHOW = +arg('show', 0), ASKS = +arg('asks', 8);
for (const mode of arg('mode', 'classic,hunt,obj').split(',')) {
  const T = [];
  for (const seed of range(arg('seeds', '1-3'))) {
    const S = nodeNight({role: 'h', seed: 'FOL' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed})};SET.max=8;SET.mon=${+arg('mon', 1)};SET.mode='${mode}';SET.len=60;Object.assign(SET.opt,{hard:1,lives:1})`});
    T.push(...JSON.parse(S.E(`(()=>{let s=${seed}*7919+5;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;paused=false;G.howNext=0;const me=G.me,R=[];let I={};
      readInput=e=>({...IDLE,yaw:e.look,pitch:0,...I});const st=n=>{for(let i=0;i<n;i++){T0+=1/30;me.life=maxLife(me);me.en=enMax(me);for(const m of monsters())if(dist(m.pos,me.pos)<25&&m.ai)m.ai.rest=max(m.ai.rest||0,8);logic(1/30);if(G.winner)G.winner=null}};
      const saw=(h,T)=>{const A=h.ai||{};return h.state!='ok'?h.state:A.threat&&G.t-A.threat.t<7&&dist(A.threat.p,h.pos)<27?'danger':A.hide>0?'hide':A.gone>G.t?'gone':A.mad?'mad':A.lo?'ladder':A.mfg?'fire':A.goal?'goal '+A.goal.k:h.seat?'seat':A.why||'-'};
      st(30*25);
      for(let n=0;n<${ASKS};n++){st(30*(6+floor(random()*10)));const C=hunters().filter(h=>h.ai&&alive(h)&&!h.kst&&h.state=='ok'&&h.fw!=me.id);if(!C.length)break;const h=C[floor(random()*C.length)];for(const o of hunters())if(o.fw==me.id)letGo(o,0);
        /* beside them, a few steps off */let ok=0;for(let k=0;k<40&&!ok;k++){const a=random()*TAU,x=h.pos[0]+sin(a)*2.6,z=h.pos[2]+cos(a)*2.6;if(!worldAvoid(x,z,h.pos[1])&&waterAt(x,z)==null&&abs(surf(x,z,h.pos[1]+.5)-h.pos[1])<.8){const c=[x,0,z];collide(c,.3);if(dist2(c,[x,0,z])<.05){me.pos=[x,surf(x,z,h.pos[1]+.5),z];ok=1}}}if(!ok)continue;
        me.vel=[0,0,0];me.ground=true;me.state='ok';me.usedE=0;me.use=me.act=null;me.tool=null;me.lt=me.lt||{id:1,k:'flash',fuel:300,lit:1};const was=saw(h);let t=0,x=null,off='';
        const look=()=>I={yaw:atan2(h.pos[0]-me.pos[0],h.pos[2]-me.pos[2])};for(let i=0;i<8;i++){look();st(1)}
        {const q=interact(me);off=q?q.a+(q.tm===h?'':'!'):'nothing'}
        /* Use held for most of a second, as somebody does who reads "hold" */for(let i=0;i<24;i++){look();I.use=1;st(1)}look();st(2);const yes=h.fw===me.id;
        /* and on: away from there, at a walk; it is looked at every half second what they do */let a=random()*TAU;const W={};let on=-1,away=0,stay=0,end=0;
        for(let i=0;i<60;i++){for(let k=0;k<14;k++){const X=me.pos[0]+sin(a)*6,Z=me.pos[2]+cos(a)*6;if(!worldAvoid(X,Z,me.pos[1])&&!wBad(me,X,Z)&&abs(terrainH(X,Z)-me.pos[1])<3)break;a+=.45}I={yaw:a,mx:sin(a),mz:cos(a)};st(15);if(!alive(h))break;
          const w=saw(h);if(h.fw===me.id&&h.ai.why=='follow'){if(on<0)on=i/2;stay++}else{const k=h.fw===me.id?w:'let go';W[k]=(W[k]||0)+.5}end=dist(h.pos,me.pos)}
        R.push({was,off,yes,on,stay:stay/2,end:Math.round(end),W,t:Math.round(G.t)})}
      return JSON.stringify(R)})()`)));
  }
  const A = T.filter(r => r.off.startsWith('team')), no = A.filter(r => !r.yes), late = A.filter(r => r.yes && !(r.on >= 0 && r.on <= 3)), lost = A.filter(r => r.yes && r.stay < 20), sum = {};
  for (const r of A) for (const k in r.W) sum[k] = (sum[k] || 0) + r.W[k];
  console.log(`${mode}: asked ${T.length} times, "Follow" offered ${A.length} (else ${JSON.stringify(T.filter(r => !r.off.startsWith('team')).reduce((o, r) => (o[r.off] = (o[r.off] || 0) + 1, o), {}))}); not taken ${no.length}; not on their way within 3 s ${late.length}; with the player less than 20 of 30 s ${lost.length}; seconds spent on other things ${JSON.stringify(sum)}`);
  if (SHOW) for (const r of T) console.log('   ', JSON.stringify(r));
}
