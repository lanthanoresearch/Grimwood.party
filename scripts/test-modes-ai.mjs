// Do the AI actually play every mode? In Node (no browser): you are the monster and stand still, AI hunters play the
// night; or you are hunted and stand still while AI play beside you and the AI monster hunts. Per mode it checks what
// a person would expect to see happen by itself: the AI hunters work through the Objectives stages and get out, run
// for the flares in Escape, come back after dying in Hunt, find warmth in Survive the night; with two monsters both
// start far away and apart. Usage: node scripts/test-modes-ai.mjs [modes=obj,reach,hunt,night,classic2] [seed]
import {bootNode} from './lib-node-game.mjs';
const ONLY = (process.argv[2] || 'obj,reach,hunt,night,classic2').split(','), SEED = +(process.argv[3] || 3);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'm', seed: SEED, day: false});
const E = s => g.ev(s);
/* a new night in this mode: role 'm' (you are the monster, standing still) or 'h' */
function night(mode, role, extra = '') {
  E(`paused=false;menuScene();SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';SET.mon=1;SET.fill=true;SET.max=6;hostGame(1);SET.mode='${mode}';SET.len=30;SET.wake=0;SET.opt={...SET.opt,map:1};${extra}startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}paused=false;0`);
  return E('G.phase');
}
/* n seconds of the night; the person stands still (logic reads no input under Node) */
function run(sec, every = 0, fn = null) {
  const steps = Math.round(sec * 20);
  for (let i = 0; i < steps; i++) { E(`T0+=.05;logic(.05)`); if (E('!!G.winner')) return E('G.winner'); if (fn && every && i % (every * 20) == 0) fn(i / 20) }
  return E('G.winner||""');
}
const t0 = Date.now();
if (ONLY.includes('obj')) {
  /* you are the monster and do nothing: the AI hunters should get through the stages on their own */
  ok(night('obj', 'm') == 'play', 'objectives: a night as the monster, AI hunters');
  const sc = E('G.setup.sc'), n = E('G.mp.S.length');
  let best = 0;
  const w = run(14 * 60, 30, t => { const s = E('G.md.st'); if (s > best) { best = s; console.log(`      ${Math.round(t)} s: stage ${s} of ${n} (${E('curStage()&&curStage().k')})`) } });
  best = Math.max(best, E('G.md.st'));
  ok(best >= 2, `objectives (${sc}): the AI hunters work through the stages by themselves (${best} of ${n} done, ${w || 'still on'})`);
  ok(w == 'esc' || best >= n - 1, 'objectives: they reach the last stage or get out: ' + (w || 'on'));
}
if (ONLY.includes('reach')) {
  ok(night('reach', 'm') == 'play', 'escape: as the monster, AI hunters');
  const d0 = E(`Math.min(...hunters().map(h=>dist2(h.pos,curStage().T[0].p)))`);
  run(60);
  const d1 = E(`Math.min(...hunters().filter(h=>alive(h)||h.out).map(h=>h.out?0:dist2(h.pos,curStage().T[0].p)))`);
  ok(d1 < d0 - 60, `escape: the AI head for the flares (nearest ${Math.round(d0)} m, a minute later ${Math.round(d1)} m)`);
  const w = run(8 * 60);
  ok(w == 'esc' || E('hunters().some(h=>h.out)'), 'escape: someone gets out (' + (w || 'on') + ', ' + E('hunters().filter(h=>h.out).length') + ' out)');
}
if (ONLY.includes('hunt')) {
  ok(night('hunt', 'h', 'SET.opt.lives=0;') == 'play', 'hunt: hunted, AI monster');
  const id = E(`(()=>{const h=hunters().find(h=>h!==G.me);killH(h,'claw');return h.id})()`);
  run(12);
  ok(E(`alive(hunters().find(h=>h.id==${id}))&&G.md.dn[${id}]==1`), 'hunt: an AI hunter killed comes back');
  ok(E(`Math.min(...monsters().map(m=>dist2(m.pos,hunters().find(h=>h.id==${id}).pos)))`) > 35, 'hunt: away from the monster');
  const l0 = E('monsters()[0].life'); run(120);
  ok(E('monsters()[0].maxLife') <= 1300, 'hunt: the monster\'s life is in reach (' + E('monsters()[0].maxLife') + ')');
  console.log('      the monster after 2 min: ' + Math.round(E('monsters()[0].life')) + ' of ' + l0 + ', hunters died ' + E('Object.values(G.md.dn).reduce((a,b)=>a+b,0)') + ' times');
}
if (ONLY.includes('night')) {
  ok(night('night', 'm') == 'play', 'survive the night: as the monster, AI hunters');
  E('SEA.n=1;0'); /* (a winter night) */
  /* six minutes from warm to frozen in the open: half cold they set out for a fire, and sit by it until warm */
  let warmed = 0, coldest = 0;   // (with a torch in the hand nobody gets cold, and nobody has to go to a fire)
  run(420, 10, () => { warmed = Math.max(warmed, E(`hunters().filter(h=>alive(h)&&warmAt(h)==2).length`)); coldest = Math.max(coldest, E(`Math.max(0,...hunters().filter(alive).map(h=>h.cold||0))`)) });
  const c = E(`hunters().filter(alive).map(h=>h.cold||0)`);
  ok(warmed > 0 || coldest < .3, 'survive the night: AI hunters reach a fire to warm up, or are never cold (' + warmed + ' at once, the coldest ' + coldest.toFixed(2) + ')');
  ok(c.length && c.every(v => v < 1), 'survive the night: after 7 min nobody is frozen through (' + c.map(v => v.toFixed(2)).join(' ') + ')');
}
if (ONLY.includes('classic2')) {
  ok(night('classic', 'h', `SET.mon=2;SET.max=8;`) == 'play', 'classic with two monsters');
  ok(E('monsters().length') == 2, 'two monsters');
  ok(E(`Math.min(...monsters().map(m=>Math.min(...hunters().map(h=>dist2(h.pos,m.pos)))))`) > 150, 'both start far from everyone: ' + Math.round(E(`Math.min(...monsters().map(m=>Math.min(...hunters().map(h=>dist2(h.pos,m.pos)))))`)) + ' m');
  ok(E(`dist2(monsters()[0].pos,monsters()[1].pos)`) > 60, 'and apart: ' + Math.round(E(`dist2(monsters()[0].pos,monsters()[1].pos)`)) + ' m');
}
await g.close();
console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (fails ? fails + ' failed' : 'modes ai ok'));
process.exit(fails || process.exitCode ? 1 : 0);
