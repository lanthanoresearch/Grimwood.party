// Balance harness (docs/work/balance.md): whole nights, everyone played by the AI, logic only (no drawing), and the
// outcome: who won, when the monster died (time to kill) or how many hunters it took and how fast.
// Team sizes from teams= (default 2,4,6). Two kinds of night:
//   found  - the hunters start as they would (their starting kit), and must find weapons in the woods
//   armed  - the hunters fight back well: each starts with a weapon (axe, revolver with 6 rounds, pitchfork, shotgun
//            with 2 shells in turn: what a gun found in the woods holds),
//            the AI is brave and loyal (comes to help), the way a coordinated team plays (strategies.md)
// Every night is capped at secs= seconds of game time (default 420); a night still going then counts as 'dawn'.
// Prints one line per night and a table: monster deaths %, mean time to kill, hunters lost per night.
// Usage: node scripts/test-balance.mjs [teams=2,4,6] [nights=4] [kinds=found,armed] [secs=420] [dt=0.05]
//        [out=results.json]  (finished nights are kept there, so a run killed by a crashing browser resumes)
import {boot as bootB} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
/* node=1: the logic in Node without a browser (lib-node-game), much lighter */
const boot = process.argv.includes('node=1') ? bootNode : bootB;
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const TEAMS = arg('teams', '2,4,6').split(',').map(Number), NIGHTS = +arg('nights', 4), KINDS = arg('kinds', 'found,armed').split(','),
  SECS = +arg('secs', 420), DT = +arg('dt', .05), OUT = arg('out', '');
const done = OUT && existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const g = await boot({out: '.shots-gp/balance', role: 'h', w: 200, h: 120, day: false});
await g.E(`window.__NOPOST=1;0`);
/* a solo night starts with only a couple of hunters: bring in enough for the biggest team (as late joiners would come) */
await g.E(`(()=>{const N=${Math.max(...TEAMS)};for(let i=hunters().length;i<N;i++){const b=hunters()[0],id=G.ents.reduce((a,e)=>Math.max(a,e.id),0)+1;
  const e=mkLate({id,name:'Hunter '+id,ap:randAp()},add(b.pos,[1.6*Math.sin(i*2.1),0,1.6*Math.cos(i*2.1)]),b.yaw);e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai=mkHumAI(id);G.ents.push(e)}return hunters().length})()`);
/* the starting state of the world, to put back before every night */
await g.E(`window.__S0=G.ents.map(e=>({id:e.id,pos:[...e.pos],yaw:e.yaw}));window.__IT0=JSON.stringify(G.items);0`);
async function night(n, kind, seed) {
  return g.E(`(()=>{let s=${seed};const r=()=>(s=(s*16807)%2147483647)/2147483647;
   G.items=JSON.parse(__IT0);G.winner=null;G.t=0;G.phase='play';G.ev=[];G.blood=[];
   const H0=G.ents.filter(e=>!e.mon);for(const e of H0)e.away=false;
   /* this many hunters in the night; the rest leave */
   const keep=H0.slice(0,${n});G.ents=G.ents.filter(e=>e.mon||keep.includes(e));
   for(const e of G.ents){const s0=__S0.find(x=>x.id==e.id);e.pos=[...s0.pos];e.yaw=e.look=s0.yaw;e.vel=[0,0,0];e.anim=null;e.cd=0;e.rig.rag=null;
    if(e.mon){setState(e,'ok');e.maxLife=e.life=Math.round(monLife()*(1+monBonus(${n})));e.vic=null;e.tool=null;e.stag=0;e.slow=0;e.hitT=-99;e.gang={};e.sd=0;e.ai=mkMonAI(0)}
    else{setState(e,'ok');e.life=maxLife(e);e.en=enMax(e);e.limb=[1,1,1,1];e.brk=[0,0,0,0];e.wound=[0,0,0,0];e.cut=[0,0,0,0];e.by=null;e.kst=0;e.headless=0;e.torn=0;e.gore=0;e.dz=0;e.sd=0;e.ai=mkHumAI(e.id);
     if('${kind}'=='armed'){const k=['axe','revolver','fork','shotgun'][keep.indexOf(e)%4];e.tool={id:G.nid++,k,...(k=='shotgun'?{ammo:2}:k=='revolver'?{ammo:6}:{})};e.ai.brave=.95;e.ai.loyal=.95;e.ai.fear=0}
     refreshHold(e)}}
   G.me=G.ents.find(e=>!e.mon);
   const t0=performance.now();let dead=null,lost=[];
   while(!G.winner&&G.t<${SECS}){T0+=${DT};logic(${DT});const m=monsters()[0];if(!alive(m)&&dead==null)dead=G.t;
    for(const h of hunters())if((!alive(h)||h.kst)&&!lost.find(x=>x.id==h.id))lost.push({id:h.id,t:+G.t.toFixed(0)})}
   const m=monsters()[0];
   return {n:hunters().length,w:G.winner||'dawn',ttk:dead,lost:lost.length,lostT:lost.map(x=>x.t),mlife:Math.round(m.life),ml:m.maxLife,dmg:hunters().map(h=>Math.round(h.sd||0)),ms:Math.round(performance.now()-t0)}})()`);
}
const rows = {};
for (const kind of KINDS) for (const n of TEAMS) for (let i = 0; i < NIGHTS; i++) {
  const key = `${kind}/${n}/${i}`;
  if (!done[key]) { done[key] = await night(n, kind, 1000 + i * 7919 + n * 31); if (OUT) writeFileSync(OUT, JSON.stringify(done)) }
  const r = done[key]; (rows[`${kind}/${n}`] ||= []).push(r);
  console.log(key.padEnd(12), r.w.padEnd(8), r.ttk != null ? `monster dead at ${r.ttk.toFixed(0)} s` : `monster life ${r.mlife}/${r.ml}`, `| hunters lost ${r.lost} at ${r.lostT.join(',') || '-'} s | damage dealt ${r.dmg.join(',')} | ${(r.ms / 1000).toFixed(0)} s real`);
}
console.log('\nkind/team   monster dead   mean time to kill   hunters lost per night (of team)');
for (const k in rows) {
  const R = rows[k], d = R.filter(r => r.ttk != null), n = +k.split('/')[1];
  console.log(k.padEnd(12), `${(d.length / R.length * 100).toFixed(0)}%`.padStart(6), '      ', (d.length ? (d.reduce((s, r) => s + r.ttk, 0) / d.length).toFixed(0) + ' s' : '-').padStart(8), '          ', (R.reduce((s, r) => s + r.lost, 0) / R.length).toFixed(1), `(${n})`);
}
await g.close();
