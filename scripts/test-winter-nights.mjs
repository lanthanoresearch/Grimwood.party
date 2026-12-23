// Is winter as fair as summer? Whole AI nights in both seasons, logic only, in Node (docs/work/seasons.md, How it plays):
// how many hunters are lost and how fast, and how often the creature dies. Same woods, same starts, same seeds.
// Usage: node scripts/test-winter-nights.mjs [nights=6] [team=4] [secs=300] [dt=0.05] [wx=0] [seas=01] [out=file.json]
// Fails only on what is wrong for sure: an error, or a season where people do not survive at all while they do in the other.
import {bootNode} from './lib-node-game.mjs';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const N = +arg('nights', 6), TEAM = +arg('team', 4), SECS = +arg('secs', 300), DT = +arg('dt', .05), WX = +arg('wx', 0), OUT = arg('out', ''), R = OUT && existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
for (let i = 0; i < N; i++) for (const sea of arg('seas', '01')) {
  const key = `${sea}/${i}`; if (R[key]) continue;
  const g = await bootNode({role: 'h', seed: 100 + i, pre: `SET.max=${TEAM};SET.mon=1;SET.opt={...seaPick(SET.opt,${sea}),wx:${WX},map:2}`});
  const r = await g.E(`(()=>{const me=G.me;me.ai=mkHumAI(me.id);const lost=[],H0=hunters().length;let cold=0,trk=0,run=0,n=0;while(!G.winner&&G.t<${SECS}){T0+=${DT};logic(${DT});n++;for(const h of hunters()){if((!alive(h)||h.kst)&&!lost.find(x=>x[0]==h.id))lost.push([h.id,G.t|0]);if(alive(h)){cold=max(cold,h.cld||0);run+=hypot(h.vel[0],h.vel[2])>3?1:0}}const m=monsters()[0];if(m&&m.ai)for(const K of m.ai.know.values())if(K.trk>G.t-.1){trk++;break}}
   const m=monsters()[0];return{H0,w:G.winner||'on',t:G.t|0,lost:lost.map(x=>x[1]),ml:+(m.life/m.maxLife).toFixed(2),cold:+cold.toFixed(2),trk,prints:TRK.n,sea:season()}})()`);
  R[key] = r; if (OUT) writeFileSync(OUT, JSON.stringify(R)); console.log(key, JSON.stringify(r)); await g.close(); if (g.errs.length) { console.error(g.errs.slice(0, 3).join('\n')); process.exit(1) }
}
const S = [...'01'].map(s => { const L = Object.keys(R).filter(k => k[0] == s).map(k => R[k]); return {n: L.length, lost: L.reduce((a, r) => a + r.lost.length / r.H0, 0) / (L.length || 1), first: L.reduce((a, r) => a + (r.lost[0] ?? r.t), 0) / (L.length || 1), dead: L.filter(r => r.ml <= 0).length} });
for (const s of [0, 1]) if (S[s].n) console.log(['summer', 'winter'][s].padEnd(8), `${S[s].n} nights, ${(S[s].lost * 100).toFixed(0)}% of people lost, the first after ${S[s].first.toFixed(0)} s, creature dead in ${S[s].dead}`);
if (S[0].n && S[1].n && S[0].lost < .8 && S[1].lost > .99) { console.error('winter is a massacre'); process.exit(1) }
console.log('winter nights ok');
