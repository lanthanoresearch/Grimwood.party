// AI teammates with minds of their own (docs/work/ai.md), measured over long solo nights in Node:
//   default    12 people, the player wandering: how much of the time AIs follow the player (must stay low), how many
//              groups the AI forms and how far apart they are, groups splitting and merging, what the AIs do, nobody stuck
//   commands   tap Use at a teammate: "Follow me" starts following within seconds, the follower keeps a respectful
//              distance and stays out of the way; tap again: "Go on your own" stops it within seconds
//   runaway    two told to follow, then the player keeps running off: after ~60-90 s the player is alone
//   nights     ordinary nights with the creature: low following, several activities, nobody stuck
// Prints a table per part; exits non-zero on a failure.
// Usage: node scripts/test-ai-teammates.mjs [--only part] [--seed n]
import {night, analyse, F} from './lib-ai-sample.mjs';

const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1] };
const only = arg('--only'), seed0 = +(arg('--seed') ?? 11);
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++ };
const pct = x => (100 * x).toFixed(0) + '%';

/* the creature parked far away and idle: group behaviour without anyone dying */
const CALM = `for(const m of monsters()){m.ai=null;const a=random()*TAU;m.pos=[sin(a)*700,0,cos(a)*700];m.pos[1]=surf(m.pos[0],m.pos[2],500)}`;

/* walk up to an AI teammate (placed 2.2 m in front of it), look at it and tap Use */
function tap(g, id) {
  g.E(`{const X=G.ents.find(x=>x.id==${id}),m=G.me,f=dirOf(X.yaw);m.pos=[X.pos[0]+f[0]*2.2,0,X.pos[2]+f[2]*2.2];m.pos[1]=surf(m.pos[0],m.pos[2],X.pos[1]+2);m.vel=[0,0,0];__AIT.face=${id}}0`);
  g.run(.7);
  const before = g.E(`(()=>{const X=G.ents.find(x=>x.id==${id});return teamFor(G.me)===X?teamVerb(G.me,X):'not facing: '+(teamFor(G.me)&&teamFor(G.me).id)})()`);
  g.E(`__AIT.tapT=G.t+.12;0`);
  g.run(.5);
  g.E(`__AIT.face=null;0`);
  return before;
}
const aiIds = g => g.E(`hunters().filter(h=>h.ai&&alive(h)&&h.state=='ok').map(h=>h.id)`);

/* group stats from samples (AI hunters only) */
function groups(S, from) {
  const H = S.filter(s => !s[F.mon] && !s[F.me] && s[F.t] >= from);
  const byT = new Map();
  for (const s of H) { const k = Math.round(s[F.t]); if (!byT.has(k)) byT.set(k, []); byT.get(k).push(s) }
  let nC = 0, nT = 0, spread = 0, nS = 0;
  const seen = new Set(), born = [], gone = [];
  let prev = null;
  for (const [t, L] of [...byT].sort((a, b) => a[0] - b[0])) {
    const C = new Map();
    for (const s of L) { if (!C.has(s[F.crew])) C.set(s[F.crew], []); C.get(s[F.crew]).push(s) }
    nC += C.size; nT++;
    const cen = [...C.values()].map(M => [M.reduce((a, s) => a + s[F.x], 0) / M.length, M.reduce((a, s) => a + s[F.z], 0) / M.length]);
    for (let i = 0; i < cen.length; i++) for (let j = i + 1; j < cen.length; j++) { spread += Math.hypot(cen[i][0] - cen[j][0], cen[i][1] - cen[j][1]); nS++ }
    const ids = new Set(C.keys());
    if (prev) { for (const c of ids) if (!prev.has(c) && !seen.has(c)) born.push(t); for (const c of prev) if (!ids.has(c)) gone.push(t) }
    for (const c of ids) seen.add(c);
    prev = ids;
  }
  return {crews: nC / Math.max(1, nT), spread: nS ? spread / nS : 0, splits: born.length, merges: gone.length};
}
const followFrac = S => { const H = S.filter(s => !s[F.mon] && !s[F.me] && s[F.st] == 'ok'); return H.filter(s => s[F.fol]).length / Math.max(1, H.length) };
const whyMix = S => { const c = {}; for (const s of S) if (!s[F.mon] && !s[F.me]) c[s[F.why] || '-'] = (c[s[F.why] || '-'] || 0) + 1; const n = Object.values(c).reduce((a, b) => a + b, 0); return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / n)}`).join(', ') };

/* a cold campsite (54-fires), and a spot beside its fire ring */
const COLD = `REGL.filter(r=>campCold(r)&&rimDist(r.x,r.z)<-60).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0]`;

const PARTS = {
  fires() {
    const g = night({role: 'h', pre: 'SET.max=4;SET.mon=1;SET.opt.hard=1;SET.len=15', me: 'idle', seed: seed0 + 7, post: CALM});
    g.run(3, 1);
    const has = g.E(`!!(${COLD})`);
    check(has, 'the land has a cold campsite');
    if (!has) return;
    /* the player, a burning torch in hand, at the fire ring: the prompt, then holding Use lights it */
    g.E(`{const r=${COLD},p=fireP(r),m=G.me;globalThis.__R=r;m.lt={id:9e5,k:'torch',lit:1,fuel:200};refreshHold(m);const a=atan2(p[0]-r.x,p[2]-r.z);m.pos=[p[0]+sin(a)*1.6,0,p[2]+cos(a)*1.6];m.pos[1]=surf(m.pos[0],m.pos[2],p[1]+2);m.vel=[0,0,0];m.look=m.yaw=atan2(p[0]-m.pos[0],p[2]-m.pos[2])}0`);
    g.run(.3);
    const pr = g.E(`(()=>{const x=interact(G.me);return x?x.a+': '+x.s:'none'})()`);
    check(/^kindle/.test(pr), `the prompt at a cold fire with a burning torch (${pr})`);
    g.E(`{const f=readInput;readInput=e=>({...f(e),use:1})}0`);
    g.run(3);
    check(g.E(`campLit(__R)`), 'holding Use lights the campfire');
    check(g.E(`campsLit().length`) == 1, 'a new joiner is told about it (full state)');
    /* a friend with a dying torch between you and the fire: the fire is still what you light yours from, and it fills it */
    g.E(`{const m=G.me,h=hunters().find(h=>h.ai),p=fireP(__R);m.lt.fuel=60;m.use=null;h.ai=null;h.lt={id:9e5+1,k:'torch',lit:1,fuel:50};refreshHold(h);h.pos=m.pos.map((v,i)=>v+(p[i]-v)*(i==1?0:.4));h.vel=[0,0,0]}0`);
    g.run(.2);
    const rf = g.E(`(()=>{const x=interact(G.me);return x?x.a+(x.full?' full':''):'none'})()`);
    check(rf == 'relight full' || g.E(`G.me.lt.fuel`) > 200, `at a campfire beside a friend's weak torch, yours is filled at the fire (${rf})`);
    /* the AI with torches burned out round the same fire: each gets a full one and goes on */
    const g3 = night({role: 'h', pre: 'SET.max=5;SET.mon=1;SET.opt.hard=1;SET.len=15', me: 'idle', seed: seed0 + 8, post: CALM});
    g3.run(3, 1);
    g3.E(`{const r=FIRES().filter(r=>r.t=='camp'&&rimDist(r.x,r.z)<-60)[0]||${COLD};campSet(r);globalThis.__R=r;globalThis.__full={};const p=fireP(r);for(const [k,h] of hunters().filter(h=>h.ai).entries()){const a=k*1.5;h.pos=[p[0]+sin(a)*9,0,p[2]+cos(a)*9];h.pos[1]=surf(h.pos[0],h.pos[2],p[1]+3);h.vel=[0,0,0];h.lt={id:9e5+10+k,k:'torch',lit:0,fuel:0};refreshHold(h);h.ai.goal=null;h.ai.gt=0}}0`);
    let all = -1; const nAI = g3.E(`hunters().filter(h=>h.ai).length`);
    for (let t = 0; t < 80 && all < 0; t += 2) { g3.run(2); g3.E(`for(const h of hunters())if(h.ai&&(!h.lt||h.lt.k!='torch'||h.lt.fuel>TORCH_T*.8))__full[h.id]=1;0`); if (g3.E(`Object.keys(__full).length`) >= nAI) all = t + 2 }
    check(all > 0, `${nAI} AI with torches burned out all fill them at one fire, or take up something else (${all < 0 ? 'only ' + g3.E(`Object.keys(__full).length`) : 'after ' + all + ' s'})`);
    /* an AI with a burning torch near another cold camp lights it on its own */
    const g2 = night({role: 'h', pre: 'SET.max=6;SET.mon=1;SET.opt.hard=1;SET.len=15', me: 'idle', seed: seed0 + 8, post: CALM});
    g2.run(3, 1);
    g2.E(`{const r=${COLD};globalThis.__R=r;const p=fireP(r);const H=hunters().filter(h=>h.ai);for(const [k,h] of H.entries()){const a=k*1.3;h.pos=[p[0]+sin(a)*14,0,p[2]+cos(a)*14];h.pos[1]=surf(h.pos[0],h.pos[2],p[1]+3);h.vel=[0,0,0];h.ai.goal=null;h.ai.gt=0}const h=H[0];h.lt={id:9e5+1,k:'torch',lit:1,fuel:200};refreshHold(h);G.me.pos=[p[0]+200,0,p[2]];G.me.pos[1]=surf(G.me.pos[0],G.me.pos[2],500)}0`);
    let lit = -1;
    for (let t = 0; t < 90 && lit < 0; t += 2) { g2.run(2); if (g2.E(`campLit(__R)`)) lit = t + 2 }
    check(lit > 0, `an AI teammate with a torch lights a cold campfire near it (${lit < 0 ? 'never' : 'after ' + lit + ' s'})`);
  },
  default() {
    const g = night({role: 'h', pre: 'SET.max=12;SET.mon=1;SET.opt.hard=1;SET.opt.comp=1;SET.len=15', me: 'wander', seed: seed0, post: CALM});
    g.run(720, 1);
    const S = g.samples(), G1 = groups(S, 150), ff = followFrac(S), iss = analyse(S);
    console.log(`  following the player ${pct(ff)} of the time; ${G1.crews.toFixed(2)} groups on average after 150 s, ${G1.spread.toFixed(0)} m apart; ${G1.splits} splits, ${G1.merges} merges`);
    console.log(`  doing: ${whyMix(S)}`);
    check(ff < .3, 'most teammates do not follow the player (< 30% of the time)');
    check(G1.crews >= 1.8 && G1.crews <= 3.6, '11 AI form 2-3 groups of their own');
    check(G1.spread > 30, 'the groups spread over the map (> 30 m apart on average)');
    check(G1.splits >= 1 && G1.merges >= 1, 'groups split and merge over the night');
    check(iss.length == 0, `nobody stuck (${iss.length}: ${iss.slice(0, 4).map(q => q.kind + ' ' + q.id + '@' + q.t + ' ' + q.span + 's ' + q.why).join(' | ')})`);
  },
  commands() {
    const g = night({role: 'h', pre: 'SET.max=6;SET.mon=1;SET.opt.hard=1;SET.opt.comp=1;SET.len=15', me: 'idle', seed: seed0 + 1, post: CALM});
    g.run(40, 1);
    const X = aiIds(g)[0];
    const v1 = tap(g, X);
    let fw = 0; for (let i = 0; i < 6 && !fw; i++) { g.run(.5); fw = g.E(`G.ents.find(x=>x.id==${X}).fw==G.me.id`) }
    check(v1 == 'Follow me', `the prompt offers "Follow me" (${v1})`);
    check(fw, '"Follow me": the teammate follows within 3 s');
    /* walk with them: how close, how often in the way */
    g.E(`__AIT.me='walk';__AIT.ra=null;0`);
    const D = [];
    let inWay = 0;
    for (let t = 0; t < 45; t += .5) {
      g.run(.5);
      const [d, ahead] = g.E(`(()=>{const X=G.ents.find(x=>x.id==${X}),m=G.me,v=sub(X.pos,m.pos),d=hypot(v[0],v[2]),f=dirOf(m.look);return[d,d<3&&(v[0]*f[0]+v[2]*f[2])/max(d,.1)>.6?1:0]})()`);
      if (t > 8) { D.push(d); inWay += ahead }
    }
    D.sort((a, b) => a - b);
    const med = D[D.length >> 1], still = g.E(`G.ents.find(x=>x.id==${X}).fw==G.me.id`);
    console.log(`  following: distance median ${med.toFixed(1)} m, closest ${D[0].toFixed(1)} m, in front within 3 m ${pct(inWay / D.length)} of the time`);
    check(still && med > 2.5 && med < 9, 'a follower keeps up at a respectful distance (median 2.5-9 m)');
    check(D[0] > 1.1 && inWay / D.length < .06, 'a follower never body-blocks (never closer than 1.1 m, rarely in front)');
    /* stop, turn to them, tap again */
    g.E(`__AIT.me='idle';0`); g.run(2);
    const v2 = g.E(`(()=>{const X=G.ents.find(x=>x.id==${X});__AIT.face=${X};return 0})()`);
    g.run(.8);
    const verb = g.E(`(()=>{const X=G.ents.find(x=>x.id==${X});return teamFor(G.me)===X?teamVerb(G.me,X):'not facing'})()`);
    g.E(`__AIT.tapT=G.t+.12;0`); g.run(.5); g.E(`__AIT.face=null;0`);
    let off = 0; for (let i = 0; i < 6 && !off; i++) { g.run(.5); off = g.E(`!G.ents.find(x=>x.id==${X}).fw`) }
    check(verb == 'Go on your own', `the prompt then offers "Go on your own" (${verb})`);
    check(off, '"Go on your own": it stops following within 3 s');
    g.E(`__AIT.me='walk';__AIT.ra=null;0`); g.run(40);
    const d2 = g.E(`dist(G.ents.find(x=>x.id==${X}).pos,G.me.pos)`), again = g.E(`G.ents.find(x=>x.id==${X}).fw==G.me.id`);
    check(!again && d2 > 20, `and it goes its own way (${d2.toFixed(0)} m off after 40 s)`);
    const iss = analyse(g.samples());
    check(iss.length == 0, `nobody stuck (${iss.length}: ${iss.slice(0, 4).map(q => q.kind + " " + q.id + "@" + q.t + " " + q.span + "s " + q.why).join(" | ")})`);
  },
  runaway() {
    const g = night({role: 'h', pre: 'SET.max=8;SET.mon=1;SET.opt.hard=1;SET.opt.comp=1;SET.len=15', me: 'idle', seed: seed0 + 2, post: CALM});
    g.run(35, 1);
    const ids = aiIds(g).slice(0, 2);
    for (const id of ids) tap(g, id);
    const n0 = g.E(`hunters().filter(h=>h.fw==G.me.id).length`);
    check(n0 == 2, `two teammates told to follow (${n0})`);
    g.E(`__AIT.me='walk';__AIT.ra=null;0`); g.run(15);
    g.E(`__AIT.me='run';0`);
    let alone = -1;
    for (let t = 0; t < 120; t += 2) {
      g.run(2);
      const [nf, near] = g.E(`[hunters().filter(h=>h.fw==G.me.id).length,min(99,...hunters().filter(h=>h!==G.me&&alive(h)).map(h=>dist(h.pos,G.me.pos)))]`);
      if (alone < 0 && nf == 0 && near > 30) alone = t + 2;
    }
    const near = g.E(`min(99,...hunters().filter(h=>h!==G.me&&alive(h)).map(h=>dist(h.pos,G.me.pos)))`);
    console.log(`  running off: alone (nobody following, nobody within 30 m) after ${alone < 0 ? 'never' : alone + ' s'}; nearest teammate ${near.toFixed(0)} m at the end`);
    check(alone >= 20 && alone <= 90 && near > 30, 'a player who keeps running off gets away and is on their own (after 20-90 s: followers do try to keep up)');
  },
  nights() {
    for (const [k, pre] of [['8 people', 'SET.max=8;SET.mon=1;SET.opt.hard=1;SET.opt.comp=1;SET.len=10'], ['12, two monsters', 'SET.max=12;SET.mon=2;SET.opt.hard=2;SET.opt.comp=2;SET.len=10']]) {
      const g = night({role: 'h', pre, me: 'wander', seed: seed0 + 3 + k.length});
      g.run(300, 1);
      const S = g.samples(), ff = followFrac(S), iss = analyse(S), kinds = new Set(S.filter(s => !s[F.mon] && s[F.why]).map(s => s[F.why]));
      console.log(`  ${k}: following ${pct(ff)}, ${kinds.size} activities: ${whyMix(S)}`);
      check(ff < .3, `${k}: following stays low`);
      check(kinds.size >= 5, `${k}: the AI does many different things (${[...kinds].join(' ')})`);
      check(iss.length == 0, `${k}: nobody stuck (${iss.length}: ${iss.slice(0, 4).map(q => q.kind + ' ' + q.id + '@' + q.t + ' ' + q.span + 's ' + q.why).join(' | ')})`);
    }
  },
};

for (const [k, f] of Object.entries(PARTS)) {
  if (only && k != only) continue;
  const t0 = Date.now();
  console.log(`\n== ${k}`);
  f();
  console.log(`  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
console.log(fails ? `\nFAIL: ${fails}` : '\nall teammate checks pass');
if (fails) process.exitCode = 1;
