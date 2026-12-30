// Browser soak for errors that repeat every frame: whole solo nights in headless Chromium with real WebGL drawing
// (lib-gp boot), under the same scripted chaos as the Node soak (lib-soak CHAOS: random input, water, cliffs, trees,
// grabs, wounds, deaths, items, fires, joins and leaves), switching first and third person and the monster's heat
// sight. Every exception from logic() or draw(), and every one the game's own fences catch (00-core oops), is
// recorded once with its stack, the frame it first happened and its longest run of frames in a row; page errors and
// console errors too. Any at all fails. ONE browser at a time (memory).
// Usage: node scripts/soak-browser.mjs [--mins 3] [--only text]   (cases: both roles x low/high quality, maps 0-4)
import {boot} from './lib-gp.mjs';
import {CHAOS, preOf} from './lib-soak.mjs';

const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1] };
const mins = +arg('--mins') || 3, only = arg('--only');
const CASES = [
  {role: 'h', quality: 'low', map: 0, mon: 1, max: 6, me: 'ai'},
  {role: 'm', quality: 'high', map: 1, mon: 1, max: 8, me: 'chaos'},
  {role: 'h', quality: 'high', map: 2, mon: 2, max: 10, me: 'chaos'},
  {role: 'm', quality: 'low', map: 3, mon: 2, max: 12, me: 'ai'},
  {role: 'h', quality: 'med', map: 4, mon: 1, max: 4, me: 'chaos'},
].map(c => ({...c, name: `map${c.map}-${c.role}-${c.quality}-${c.mon}mon-${c.max}p-${c.me}`})).filter(c => !only || c.name.includes(only));
let bad = 0, crashed = 0;
for (const c of CASES) {
  const t0 = Date.now();
  let g;
  for (let k = 0; k < 3 && !g; k++) try { g = await boot({out: '.soak-browser', role: c.role, quality: c.quality, day: false, pre: preOf({...c, obj: 1, hard: 1, comp: 1, len: 20})}) } catch (x) { console.log('boot failed (' + x.message.split('\n')[0] + '), retrying in a minute'); await new Promise(r => setTimeout(r, 60000)) }
  if (!g) { console.log(`${c.name}: could not boot`); bad++; continue }
  const E = g.E;
  await E(CHAOS + ';0');
  /* the sound plays along (64-audio-engine), and must not pile up: what is sounding, what lasts, what is still held */
  await E(`audioInit();window.__au={vs:0,em:0,kept:0,mov:0};{const t=audioTick;audioTick=(...a)=>{t(...a);const m=__au;m.vs=max(m.vs,AU.vs.length);m.em=max(m.em,AU.em.size);m.kept=max(m.kept,AU.kept.length);m.mov=max(m.mov,AU.mov.length)}}0`);
  await E(`if(typeof oops=='function'&&!oops.soak){const o=oops;oops=(k,x)=>{__SK.rec(x,'fenced '+k);return o(k,x)};oops.soak=1}0`);
  await E(`readInput=e=>{const s=__SK.F.get(e.id);return s?__SK.fuzz(e,s):{...IDLE,yaw:e.look,pitch:e.pitch||0}};0`);
  const setup = async () => { await E(`paused=false;G.howNext=0;__SK.chaosOn=1;document.querySelectorAll('#how,.scr').forEach(x=>x.style.visibility='hidden');0`); if (c.me == 'ai') await E(`{const m=G.me;if(m)m.ai=m.mon?mkMonAI(0):mkHumAI(m.id)}0`); return E('JSON.stringify(__SK.survey())') };
  console.log(`${c.name}: ${await setup()}`);
  /* 5 s of frames per call (each call is one evaluate), a night that ends goes on to the next. The page's heap is
     logged each minute (a leak would show). A renderer the machine kills for memory ('Target crashed') is reported,
     not counted as an error of the game: the case is not finished, run it again when the machine is quieter. */
  try {
    for (let s = 0; s < mins * 60; s += 5) {
      const r = await E(`__SK.run(5,1/30,1)`);
      if (r != 'ok') { await E('__SK.again()'); await setup() }
      if (s % 60 == 0) console.log(`  ${s}s: ${await E(`JSON.stringify({f:__SK.f,ph:G.phase,heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):-1,au:{...__au,now:AU.vs.length,loops:AU.vs.filter(v=>v.o.loop).length,state:AU.ctx&&AU.ctx.state,rec:Object.keys(AU.recOn||{}).length},fp:S.fp,n:G.ents.length})`)}`);
    }
  } catch (x) {
    if (!/Target crashed|Target closed|has been closed/.test(x.message)) throw x;
    console.log(`  ${c.name}: renderer crashed after ${((Date.now() - t0) / 1000) | 0}s (machine memory?), case not finished`); crashed++;
    try { await g.close() } catch (y) {} await new Promise(r => setTimeout(r, 60000)); continue;
  }
  /* a look at the end (a screenshot can crash a starved headless renderer: not an error of the game) */
  try { await g.shot(c.name) } catch (x) { console.log('  no screenshot: ' + x.message.split('\n')[0]) }
  const errs = JSON.parse(await E('JSON.stringify(__SK.out())')), st = await E(`JSON.stringify({t:+G.t.toFixed(1),ph:G.phase,w:G.winner,n:G.ents.length,alive:G.ents.filter(alive).length,f:__SK.f,fp:S.fp,ends:__SK.ends||0,phases:Object.keys(__SK.ph||{}).join()})`);
  const log = JSON.parse(await E('JSON.stringify(__SK.log)'));
  console.log(`${c.name}: ${((Date.now() - t0) / 1000) | 0}s real, ${st}, ${errs.length} exceptions, ${g.errs.length} page/console errors`);
  for (const e of errs) console.log(`  ${e.w}: ${e.msg} (frame ${e.f}, t ${e.t}s, ${e.n} frames, ${e.run} in a row, after ${e.ctx})\n    ${e.stack.split('\n').slice(1, 6).join('\n    ')}\n  chaos before: ${log.slice(-4).join(' ; ')}`);
  for (const e of [...new Set(g.errs)].slice(0, 10)) console.log('  page: ' + e.slice(0, 600));
  bad += errs.length + g.errs.length;
  g.errs.length = 0; await g.close();
}
console.log((bad ? `FAIL: ${bad}` : 'no exceptions') + (crashed ? `, ${crashed} cases cut short by a renderer crash` : ''));
process.exitCode = bad ? 1 : 0;
