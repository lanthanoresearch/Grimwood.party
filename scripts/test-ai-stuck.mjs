// Long headless nights that look for AI that gets stuck (docs/work/ai.md).
// Runs several solo nights (player as a hunter, idle or AI-driven; player as the monster, AI-driven) with
// different team sizes, monster counts and difficulties, samples every AI every 0.5 s of game time and flags:
//   monster: holding a 2 m spot > 6 s while living hunters exist (unless its AI says it is deliberately
//            waiting, A.why, and then only up to that design's limit), facing a dead or downed body > 4 s
//            (outside a kill, and outside what 50d does over them: A.why 'over'), switching between two modes back and forth, pushing into something, circling
//   hunters: pushing into something, circling, standing with no goal and nobody to be with for long
// Prints a summary table, exits non-zero on failures.
// Usage: node scripts/test-ai-stuck.mjs [--quick] [--only name] [--secs n]
import {night, analyse} from './lib-ai-sample.mjs';

const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1] };
const quick = args.includes('--quick'), only = arg('--only'), secsArg = +arg('--secs') || 0, seedArg = arg('--seed');

/* two bodies where the night starts, the creature beside them, everyone else (the player too) hiding without lights */
const HIDE = `const H=hunters().filter(h=>h!==G.me);killH(H[0],'claw');killH(H[1],'claw');
for(const h of [...H.slice(2),G.me]){h.ai=null;if(h.lt)h.lt.lit=0;const a=random()*TAU,r=40+random()*30;const x=h.pos[0]+sin(a)*r,z=h.pos[2]+cos(a)*r;h.pos=[x,surf(x,z,500),z];h.crouch=1}
const m=monsters()[0];m.pos=[H[0].pos[0]+3,0,H[0].pos[2]+2];m.pos[1]=surf(m.pos[0],m.pos[2],500)`;
/* me: 'ai' gives the local player's character an AI too, 'idle' leaves it standing, 'run' walks it away from everyone */
const SCEN = [
  {name: 'hunt-4-idle', role: 'h', pre: 'SET.max=4;SET.mon=1;SET.opt.hard=1;SET.opt.comp=1;SET.len=10', me: 'idle', secs: 300},
  {name: 'hunt-6-ai-hard', role: 'h', pre: 'SET.max=6;SET.mon=1;SET.opt.hard=3;SET.opt.comp=0;SET.len=5', me: 'ai', secs: 300},
  {name: 'mon-6-ai', role: 'm', pre: 'SET.max=6;SET.mon=1;SET.opt.hard=2;SET.opt.comp=1;SET.len=6', me: 'ai', secs: 300},
  {name: 'hunt-12-2mon', role: 'h', pre: 'SET.max=12;SET.mon=2;SET.opt.hard=2;SET.opt.comp=2;SET.len=8', me: 'ai', secs: 300},
  {name: 'mon-10-2mon-scatter', role: 'm', pre: 'SET.max=10;SET.mon=2;SET.opt.hard=3;SET.opt.comp=1;SET.len=5', me: 'ai', scatter: 1, secs: 300},
  {name: 'hunt-8-easy-scatter', role: 'h', pre: 'SET.max=8;SET.mon=1;SET.opt.hard=0;SET.opt.comp=2;SET.len=20', me: 'idle', scatter: 1, secs: 240},
  /* the owner's report: the creature beside fresh bodies while the living hide, still and dark, 40-70 m off */
  {name: 'bodies-hide', role: 'h', pre: 'SET.max=6;SET.mon=1;SET.opt.hard=1;SET.len=12', me: 'idle', secs: 200, post: HIDE},
  {name: 'hunt-12-run', role: 'h', pre: 'SET.max=12;SET.mon=1;SET.opt.hard=1;SET.opt.comp=1;SET.len=10', me: 'run', secs: 300},
  {name: 'mon-12-2mon', role: 'm', pre: 'SET.max=12;SET.mon=2;SET.opt.hard=1;SET.opt.comp=2;SET.len=10', me: 'ai', secs: 300},
];


const all = [];
for (const sc of SCEN) {
  if (only && !sc.name.includes(only)) continue;
  const secs = secsArg || (quick ? 90 : sc.secs);
  const seed = seedArg != null ? +seedArg : all.length + 1;
  const g = night({role: sc.role, pre: sc.pre, me: sc.me, scatter: sc.scatter, seed, post: sc.post});
  const t0 = Date.now();
  let res = 'ok';
  for (let t = 0; t < secs && res == 'ok'; t += 15) res = g.run(15);
  const S = g.samples();
  const iss = analyse(S);
  const st = g.E(`JSON.stringify({t:Math.round(G.t),dead:hunters().filter(h=>!alive(h)).length,n:hunters().length,mon:monsters().map(m=>m.state+':'+Math.round(m.life))})`);
  console.log(`\n== ${sc.name} (seed ${seed}): ${(Date.now() - t0) / 1000 | 0}s real, ${res}, ${st}, ${S.length} samples, ${iss.length} issues`);
  for (const k of ['hold', 'stare', 'push', 'flip', 'circle']) {
    const L = iss.filter(q => q.kind == k);
    if (L.length) console.log(`  ${k.padEnd(6)} ${String(L.length).padStart(3)}  ` + L.slice(0, 6).map(q => `${q.mon ? 'M' : 'h'}${q.id}@${q.t}s ${q.span}s ${q.mode || ''}${q.why ? '(' + q.why + ')' : ''}`).join(' | '));
  }
  all.push({sc: sc.name, iss});
  if (process.env.DUMP) (await import('node:fs')).writeFileSync(`.smoke-ai/${sc.name}.json`, JSON.stringify(S));
}
console.log('\nSUMMARY');
console.log('scenario'.padEnd(24) + ['hold', 'stare', 'push', 'flip', 'circle'].map(k => k.padStart(7)).join(''));
let fail = 0;
for (const r of all) {
  const c = k => r.iss.filter(q => q.kind == k).length;
  const mc = k => r.iss.filter(q => q.kind == k && q.mon).length;
  console.log(r.sc.padEnd(24) + ['hold', 'stare', 'push', 'flip', 'circle'].map(k => `${mc(k)}/${c(k)}`.padStart(7)).join(''));
  fail += r.iss.length;
}
console.log('(monster/all)');
if (fail) { console.log(`FAIL: ${fail} stuck states`); process.exitCode = 1 } else console.log('no stuck AI');
