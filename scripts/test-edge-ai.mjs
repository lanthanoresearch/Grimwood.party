// AI people and the creature live at the rim of the world for a while and never walk off it by themselves: eight people
// and the creature are put down 8 to 20 m from the lip, all together, and the night runs. Runs in Node, no browser.
// Somebody the creature has just thrown over (rammed or struck, and still down) did not walk: that is told, not counted.
// Usage: node scripts/test-edge-ai.mjs [nights=4] [secs=60]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => +((process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d);
let bad = 0;
for (let n = 0; n < arg('nights', 4); n++) {
  const N = nodeNight({role: n % 2 ? 'm' : 'h', pre: 'SET.max=8;SET.mon=1', seed: 11 + n});
  N.E(`{paused=false;G.howNext=0;const a=${n}*1.7+.4;let k=0;for(const e of G.ents){if(e===G.me)e.ai=e.mon?mkMonAI(0):mkHumAI(e.id);const b=a+(k++-4)*3/WORLD_R,R=rimR(cos(b)*WORLD_R,sin(b)*WORLD_R)-(e.mon?20:8+(k%3)*3),x=cos(b)*R,z=sin(b)*R;e.pos=[x,surf(x,z,500),z];e.vel=[0,0,0]}
    globalThis.__O={fell:[],thrown:[],near:0,min:-99,t:0};const hit={},f0=fall,b0=blowTo;fall=(h,w,...r)=>{if(w=='ram')hit[h.id]=G.t;return f0(h,w,...r)};blowTo=(h,d,src,...r)=>{if(src&&src.mon)hit[h.id]=G.t;return b0(h,d,src,...r)};const k0=killH;killH=(v,how,...r)=>{if(how=='fell')__O[v.state=='down'&&G.t-(hit[v.id]??-99)<6?'thrown':'fell'].push([v.id,+G.t.toFixed(1),+rimDist(v.pos[0],v.pos[2]).toFixed(1),v.state,v.lastHow||'']);return k0(v,how,...r)}}0`);
  for (let s = 0; s < arg('secs', 60); s += 2) { N.run(2); N.E(`for(const e of G.ents)if(alive(e)){const d=rimDist(e.pos[0],e.pos[2]);__O.t++;if(d>-12)__O.near++;__O.min=max(__O.min,d)}0`) }
  const r = JSON.parse(N.E(`JSON.stringify({...__O,alive:G.ents.filter(alive).map(e=>e.id),mon:monsters().map(m=>[m.state,+rimDist(m.pos[0],m.pos[2]).toFixed(0)])})`));
  bad += r.fell.length; console.log(r.fell.length ? 'FELL' : 'ok  ', 'night', n, JSON.stringify(r));
}
console.log(bad ? `FAILED: ${bad} fell` : 'edge ai ok'); process.exit(bad ? 1 : 0);
