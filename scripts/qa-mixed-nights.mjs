// Whole nights of AIs with any monsters together, in every mode, in Node: errors that were swallowed, broken numbers, people or
// monsters in one place for long, and what happens to people who are up on something when the Shrike comes.
// Usage: node scripts/qa-mixed-nights.mjs [cpu=60 seconds of computing] [kinds=bpsf, one letter a monster] [mode=night,obj,reach,hunt,classic2] [seed=1] [land=1] [role=h|m] [close=1: the monsters start near the people]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const cpu = +arg('cpu', 60), kinds = arg('kinds', 'f'), modes = arg('mode', 'night').split(','), seed0 = +arg('seed', 1), land = arg('land', ''), role = arg('role', 'h'), near = +arg('close', 0);
let bad = 0;
for (const [i, mode] of modes.entries()) {
  const seed = seed0 + i, t0 = Date.now(), n = kinds.length;
  const N = nodeNight({role, seed, pre: `SET.fill=true;SET.max=${6 + n};SET.mon=${n};SET.len=20;SET.wake=0;SET.mode='${mode}';SET.mk='${kinds[0]}';SET.cast={L:[${[...kinds].map((k, j) => `{k:'${k}',w:'${role == 'm' && !j ? 'm' : 'a'}'}`)}]};SET.opt.hard=${1 + seed % 3}${land ? ';SET.opt.land=' + land : ''}`});
  const J = s => JSON.parse(N.E(`JSON.stringify(${s})`));
  N.E(`paused=false;G.howNext=0;{const me=G.me;if(!me.ai)me.ai=me.mon?mkMonAI(monsters().indexOf(me)):mkHumAI(me.id)}
    monsters().forEach((m,i)=>{const k='${kinds}'[i];if(k&&mtOf(m).k!=k)globalThis.__cast='monster '+i+' is '+mtOf(m).k});
    if(${near}){const H=hunters();monsters().forEach((m,i)=>{const h=H[i%H.length],a=i*2+1;for(let k=0;k<20;k++){const x=h.pos[0]+sin(a+k)*(26+k),z=h.pos[2]+cos(a+k)*(26+k);if(worldAvoid(x,z)||waterAt(x,z)!=null)continue;m.pos=[x,surf(x,z,h.pos[1]+3),z];break}})}
    globalThis.__q={bad:new Map(),st:new Map(),log:[],up:0,snatch:0,falls:0};
    globalThis.__num=(o,w)=>{for(const k in o){const v=o[k];if(typeof v=='number'?!(v-v===0)&&v!==Infinity&&v!==-Infinity:Array.isArray(v)&&v.length<5&&v.some(x=>typeof x=='number'&&!isFinite(x)))__q.bad.set(w+'.'+k,G.t)}};
    globalThis.__chk=()=>{const Q=__q;for(const e of G.ents){__num(e,e.mon?'mon':'hum');if(e.ai)__num(e.ai,'ai');
      if(!alive(e)||e.out)continue;const s=Q.st.get(e.id)||{p:[...e.pos],t:G.t};Q.st.set(e.id,s);
      if(dist(e.pos,s.p)>2.5||e.state=='held'||e.state=='pinned'){s.p=[...e.pos];s.t=G.t;s.said=0}
      const T=G.t-s.t,W=e.ai&&e.ai.why||'';if(T>40&&!s.said&&(e.mon||!/cover|hide|guard|help|treat|lookout|warm|fire|still|task/.test(W)||T>90)){s.said=1;Q.log.push([round(G.t),e.mon?mtOf(e).k:'person '+e.id,'in one place',round(T),e.state,W,e.lad?'ladder':'',e.pos.map(r2),r2(e.pos[1]-terrainH(e.pos[0],e.pos[2]))])}
      if(!e.mon){const on=highOn(e);if(on)Q.up++}}};0`);
  const c = N.E('globalThis.__cast||""'); let win = '';
  while (Date.now() - t0 < cpu * 1000 / modes.length && !win) win = N.E(`{for(let i=0;i<20&&!G.winner;i++){T0+=.05;logic(.05);if(i%10==0)__chk()}}G.winner||''`);
  const r = J(`({t:round(G.t),bad:[...__q.bad.entries()],log:__q.log,up:__q.up,oops:[...OOPS.values()].map(o=>o.k+' '+o.msg+' x'+o.n+' '+o.stack.split('\\n').slice(1,4).join(' | ')),dead:hunters().filter(h=>!alive(h)).map(h=>h.how||h.lastHow),out:hunters().filter(h=>h.out).length,mon:monsters().map(m=>[mtOf(m).k,round(m.life/m.maxLife*100),round(m.sd||0)].join(' ')),st:G.md&&G.md.st})`);
  const f = r.bad.length || r.oops.length || r.log.length || c; if (f) bad++;
  console.log((f ? 'LOOK ' : 'ok   ') + kinds + ' ' + mode + ' seed ' + seed, `${r.t} s of night${win ? ', ' + win : ''}; dead: ${r.dead.join(' ')}; monsters ${r.mon.join(', ')}; stage ${r.st}; up high ${r.up}`, c, r.bad.length ? 'NUMBERS ' + JSON.stringify(r.bad) : '', r.oops.length ? '\n  ERR ' + r.oops.join('\n  ERR ') : '', r.log.length ? '\n  ' + r.log.map(x => JSON.stringify(x)).join('\n  ') : '');
}
process.exit(bad ? 1 : 0);
