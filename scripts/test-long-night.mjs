// Long nights must not pile anything up (freeze/memory), in Node without a browser (the game's simulation, AI,
// bodies, rigs, water and effects, as the frame loop runs them; lib-node-sim, lib-node-game):
//  1. whole long solo nights in both roles: every array, Map and Set reachable from the game's top-level names is
//     sized as the night goes on; anything still growing at the end (and past a small size) fails, and the effects
//     that are meant to be capped (blood, gibs, particles, lights, water events and spray) stay under their caps;
//  2. a page that is not the host (everyone else in a game): events it makes itself (a thrown thing landing) are
//     not kept all night (they used to pile up in G.ev until the next night);
//  3. a storm of effects (hundreds of blood pools, gibs, shots, particles at once) stays within the caps.
// Usage: node scripts/test-long-night.mjs [seconds per night = 900]
import {nodeNight} from './lib-node-sim.mjs';
import {bootNode} from './lib-node-game.mjs';
import {readFileSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const SECS = +(process.argv[2] || 900);
let fail = 0;
const bad = m => { console.log('FAIL', m); fail++ };
/* the game's top-level names (const/let), to find every collection they hold */
const src = join(dirname(fileURLToPath(import.meta.url)), '../src/js');
const names = new Set();
for (const f of readdirSync(src).filter(f => f.endsWith('.js') && !/^99-/.test(f))) {
  const s = readFileSync(join(src, f), 'utf8');
  for (const m of s.matchAll(/^(?:const|let|var)\s+([^;]*)/gm)) for (const n of m[1].matchAll(/(?:^|,)\s*([A-Za-z_$][\w$]*)\s*=/g)) names.add(n[1]);
}
const SIZER = `globalThis.__sizes=()=>{const out={},seen=new Set();const walk=(o,p,d)=>{if(!o||typeof o!='object'&&typeof o!='function'||seen.has(o)||d>4)return;seen.add(o);
 if(o instanceof Map||o instanceof Set){out[p]=Math.max(out[p]||0,o.size);if(o.size<3000)for(const v of o.values())walk(v,p+'.<v>',d+1);return}
 if(Array.isArray(o)){out[p]=Math.max(out[p]||0,o.length);if(o.length<400)for(let i=0;i<o.length;i++)walk(o[i],p+'[]',d+1);return}
 if(ArrayBuffer.isView(o))return;let ks;try{ks=Object.keys(o)}catch(e){return}if(ks.length>400)return;for(const k of ks){let v;try{v=o[k]}catch(e){continue}walk(v,p+'.'+k,d+1)}};
 for(const n of __names){let v;try{v=eval(n)}catch(e){continue}walk(v,n,0)}return out};0`;
/* drawn-world caches: the renderer evicts them (30-render, renderScene), and nothing draws here. The animals' places clear themselves
   at 6000 (34-wildlife). The way everybody walked is kept all night on purpose, for the map at its end: a point every 2.5 m (92b) */
const DRAWN = /^(chunks|tiles|WIL\.cells)\b|\.trail$|^G\.R\.[PM]\[\]\.tr$/;
/* the caps the game keeps */
const CAPS = {'G.blood': 110, 'G.gibs': 48, 'FX.parts': 500, 'FX.lights': 80, 'WATER_EV': 97, 'SPRAY': 160, 'SENSE.ug': 4000, 'TRUNKC': 3000};

for (const role of ['h', 'm']) {
  const N = nodeNight({role, pre: 'SET.max=10;SET.mon=1;SET.len=120', seed: role == 'h' ? 11 : 12});
  N.E(`globalThis.__names=${JSON.stringify([...names])};0`); N.E(SIZER);
  /* the night is made long enough to run to its end here */
  N.E(`G.len=${SECS + 60};0`);
  /* as the monster, the AI plays it here, so the night has kills, blood and bodies */
  if (role == 'm') N.E(`{const m=G.me;m.ai=mkMonAI(0);m.own=null;m.away=true;G.me=null}0`);
  const snaps = [], step = SECS / 6;
  let peak = {};
  for (let i = 0; i < 6; i++) {
    /* (sized every few seconds of play, so short-lived peaks of the capped effects are caught too) */
    for (let t = 0; t < step; t += 5) {
      N.run(5);
      const s = JSON.parse(N.E('JSON.stringify(__sizes())'));
      for (const k in s) peak[k] = Math.max(peak[k] || 0, s[k]);
      if (N.E('!!G.winner')) break;
    }
    snaps.push(JSON.parse(N.E('JSON.stringify(__sizes())')));
    if (N.E('!!G.winner')) break;
  }
  console.log(`night as ${role}: ${N.E('G.t|0')} s, ${N.E('G.ents.filter(alive).length')} of ${N.E('G.ents.length')} alive, winner ${N.E('G.winner')||'-'}; blood ${peak['G.blood']||0}, gibs ${peak['G.gibs']||0}, particles ${peak['FX.parts']||0}`);
  for (const [k, c] of Object.entries(CAPS)) if ((peak[k] || 0) > c) bad(`${role}: ${k} reached ${peak[k]} (cap ${c})`);
  if (snaps.length >= 4) {
    const mid = snaps[Math.floor(snaps.length / 2) - 1], end = snaps[snaps.length - 1];
    for (const k in end) {
      if (DRAWN.test(k) || CAPS[k]) continue;
      const a = mid[k] || 0, z = end[k];
      if (z > 40 && z > a * 1.5 + 10) bad(`${role}: ${k} still growing in the second half of the night: ${snaps.map(s => s[k] || 0).join(' ')}`);
    }
  } else bad(`${role}: the night ended too soon to judge (${snaps.length} samples)`);
}

/* 2: a page that is not the host */
{
  const g = await bootNode({role: 'h', seed: 3});
  g.ev(`G.host=false;LB.host=false;LB.solo=false;G.setup.solo=0;Net.send=()=>{};0`);
  for (let k = 0; k < 30; k++) g.ev(`{const it=G.items.find(i=>i.k=='rock'||i.k=='stick')||G.items[0];it.p=[G.me.pos[0]+1,G.me.pos[1]+3,G.me.pos[2]];it.v=[1,2,0];it.fly=1}for(let i=0;i<60;i++){T0+=1/30;logic(1/30)}0`);
  const n = g.ev('G.ev.length');
  console.log('not the host, after 30 throws: events kept', n);
  if (n > 8) bad(`a page that is not the host keeps its own events all night: ${n} after 30 throws`);

  /* 3: a storm of effects, on a host */
  g.ev(`G.host=true;LB.host=true;LB.solo=true;G.setup.solo=1;0`);
  g.ev(`for(let i=0;i<600;i++){const p=[G.me.pos[0]+(Math.random()-.5)*80,0,G.me.pos[2]+(Math.random()-.5)*80];p[1]=terrainH(p[0],p[2]);fxHook({type:'blood',p,r:.4});fxHook({type:'shot',p,d:[1,0,0],id:-1});fxHook({type:'burst',p,n:2})}
    for(let i=0;i<120;i++)fxHook({type:'gib',id:G.me.id,part:i%4});for(let i=0;i<30;i++){T0+=1/30;logic(1/30)}0`);
  const s = JSON.parse(g.ev(`JSON.stringify({blood:G.blood.length,gibs:G.gibs.length,parts:FX.parts.length,lights:FX.lights.length})`));
  console.log('after a storm of effects:', JSON.stringify(s));
  if (s.blood > 110 || s.gibs > 48 || s.parts > 500 || s.lights > 80) bad('effects over their caps after a storm: ' + JSON.stringify(s));
  await g.close();
}
if (fail) { console.log(fail + ' problem(s)'); process.exit(1) }
console.log('long night ok');
