// The rules of every mode (docs/work/mode-rules.md), the whole game run in Node without a browser: what each mode lets
// you choose, Last man standing with 1, 2 and 3 left, with fewer people than chosen and with one alone, Hunt the
// monster failing when the night is up, Objectives with 1 to 8 of them played through by hand over several seeds, who
// may still come in, old setups, a night from a host with the older game.
// Usage: node scripts/test-mode-rules.mjs
import {bootNode} from './lib-node-game.mjs';
import {BRING} from './lib-objectives.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5}), E = g.ev; E(BRING);
/* a fresh night with these settings; ents: how many of the hunted (the rest are taken away) */
const night = (set, hunted = 0) => E(`(()=>{paused=false;G.phase='menu';LB.solo=false;SET.soloWho='ai';hostGame(1);Object.assign(SET,${JSON.stringify(set)});if(!window.__c0)window.__c0=castNight;castNight=()=>{const r=window.__c0();${set.seed ? `r.setup.seed='${set.seed}';` : ''}${set.old ? 'delete r.setup.mis;' : ''}${hunted ? `r.setup.ents=r.setup.ents.filter((e,i)=>e.mon||i<${hunted});` : ''}return r};startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}for(const m of monsters())m.ai=null;return G.phase})()`);
const run = s => E(`(()=>{for(let i=0;i<${s}*10&&!G.winner;i++){T0+=.1;logic(.1)}return G.winner||''})()`);
const kill = n => E(`(()=>{let k=${n};for(const h of hunters())if(k&&h!==G.me&&alive(h)){killH(h,'claw');k--}return hunters().filter(alive).length})()`);

/* ---------- what can be chosen ---------- */
ok(E(`MODE_LIST.map(m=>MODES[m].n+':'+(MODES[m].own||'-')).join()`) == 'Last man standing:last,Survive the night:len,Hunt the monster:len,Escape:flares,Objectives:goals', 'each mode has its own choice: ' + E(`MODE_LIST.map(m=>MODES[m].n+' ('+(MODES[m].own||'none')+')').join(', ')`));
for (const [m, len, want] of [['classic', 20, 0], ['classic', 0, 0], ['reach', 30, 0], ['obj', 20, 0], ['night', 0, 1200], ['night', 45, 2700], ['hunt', 0, 1200], ['hunt', 10, 600]]) ok(E(`SET.mode='${m}';SET.len=${len};castNight().setup.len`) == want, `${m} set to ${len || 'no limit'} (also from an old setup): the night is ${want ? want / 60 + ' min' : 'without a length'}`);
ok(E(`ownTxt({mode:'classic',last:2})+'|'+ownTxt({mode:'obj',goals:5})+'|'+ownTxt({mode:'hunt',len:30})+'|'+ownTxt({mode:'reach'})`) == 'last 2 win|5 objectives|30 min|', 'in a few words: ' + E(`ownTxt({mode:'classic',last:2})+', '+ownTxt({mode:'obj',goals:5})+', '+ownTxt({mode:'hunt',len:30})`));

/* ---------- Last man standing ---------- */
for (const n of [1, 2, 3]) {
  night({mode: 'classic', last: n, max: 8, mon: 1});
  const H = E('hunters().length'); ok(E(`G.inf&&modeEnd()===false&&!G.winner`), `last ${n}: on with ${H} hunted`);
  kill(H - n - 1); ok(run(.5) == '', `last ${n}: ${n + 1} left, still on (${E('modeClock()')})`);
  kill(1); const w = run(.5); ok(w == 'last' && E(`G.R.P.filter(p=>p.ok).length`) == n, `last ${n}: ${n} left, they win: ${E('modeHead(G.R)')} / ${E('modeLine(G.R)')}`);
  ok(!E(`monWon(G.R)`), '  and it is not the monster\'s night');
}
night({mode: 'classic', last: 3}, 2); ok(E('hunters().length') == 2 && run(1) == '', 'last 3 with two people: it does not end at once'); kill(1); ok(run(.5) == 'last', '  one of them outlasts the other');
night({mode: 'classic', last: 1}, 1); ok(E('hunters().length') == 1 && run(30) == '', 'one alone: nothing to outlast, the night goes on'); E(`for(const m of monsters()){m.life=0;m.state='dead'}`); ok(run(.5) == 'people', '  killing it wins');
night({mode: 'classic', last: 1}, 1); E(`killH(G.me,'claw')`); ok(run(.5) == 'monster', '  and dying loses');
night({mode: 'classic', last: 2}); E(`for(const m of monsters()){m.life=0;m.state='dead'}`); ok(run(.5) == 'people' && E(`G.R.P.every(p=>p.ok)`), 'killing the monster wins it for everyone alive');
night({mode: 'classic', last: 1}, 3); E(`{const L=hunters().filter(h=>h!==G.me);for(const h of L){h.left=1;killH(h,'left');h.how='left'}}0`); ok(run(.5) != 'last', 'people who leave the game are nobody\'s win');
night({mode: 'classic', last: 1}); ok(E('modeLateOK()'), 'joining: open at the start'); kill(4); ok(!E('modeLateOK()'), '  closed once half of them are gone (' + E('lastLeft()') + ' left)');
for(const n of [1,2,3,5]){night({mode:'classic',last:1},n);ok(E('hunters().length')==n&&E('modeLateOK()'),`joining: open at the start with ${n} hunted`)}
night({mode:'classic',last:1},2);kill(1);ok(!E('modeLateOK()')||E('G.winner'),'  closed once one of two is gone');
/* the public game is there to be jumped into: late in it somebody new takes over from a bot that is still up */
night({mode: 'classic', last: 1}); E(`G.setup.pub={n:1,end:800};G.setup.pubT=1`); kill(E('hunters().length') - 3);
ok(E('modeLateOK()&&lateBot()') && E(`(()=>{const h=G.ents.find(e=>e.id==botToFade());return !!h&&alive(h)&&h.ai&&!h.own})()`), 'the public game, ' + E('lastLeft()') + ' left: open, and a bot that is up makes way');
E(`for(const h of hunters())if(alive(h)&&h!==G.me){h.ai=null;h.own='x'+h.id}0`); ok(!E('modeLateOK()'), '  no bot left up: closed, until the next one');
E(`for(const h of hunters())if(h!==G.me)h.ai={};endGame('monster')`); ok(!/first light|dawn/i.test(E('riseLine(G.R)')), 'the monster wins a night without a dawn: ' + E('riseLine(G.R)'));
ok(E(`(()=>{G.t=1200;const a=nightQ();G.t=0;return a})()`) == 1, 'an endless night grows as bold as a twenty-minute one');

/* ---------- Hunt the monster ---------- */
night({mode: 'hunt', len: 5}); ok(E('!G.inf&&G.len') == 300 && E('modeLateOK()'), 'hunt: five minutes, open to joiners');
E('G.t=G.len-20'); ok(!E('modeLateOK()'), '  not in its last moments'); E('G.t=G.len-.2'); ok(run(1) == 'time' && E('modeHead(G.R)') == 'The hunt failed' && E('monWon(G.R)'), '  the night is up: ' + E('modeHead(G.R)') + ' / ' + E('modeLine(G.R)'));
night({mode: 'hunt', len: 5}); E(`for(const m of monsters()){m.life=0;m.state='dead'}`); ok(run(.5) == 'people', '  killed before then: ' + E('modeHead(G.R)'));

/* ---------- Objectives: as many as chosen, all there from the start, done in any order (test-missions has the rest) ---------- */
const jk = {};
for (const n of [1, 2, 3, 4, 5, 6, 8]) for (const seed of ['oa', 'ob', 'oc', 'od']) {
  night({mode: 'obj', goals: n, seed: seed + n, opt: {...E('({...SET.opt})'), map: n % 5}});
  const L = JSON.parse(E(`JSON.stringify(jobsOf().T.map(x=>[x.j,x.ri?x.ri.join():'',x.p.every(isFinite)&&x.sg.every(isFinite)]))`)), places = L.map(x => x[1]).filter(Boolean); for (const x of L) jk[x[0]] = (jk[x[0]] || 0) + 1;
  ok(n < 2 || E('modeLateOK()'), `  (${n}: joiners may come in at the start)`);
  let bad = L.every(x => x[2]) ? '' : 'nowhere '; const order = L.map((x, i) => i).sort((a, b) => (a * 7 + 3) % n - (b * 7 + 3) % n || a - b);
  for (const i of order) { const b4 = E('goalsDone()'); E(`for(const h of hunters())h.life=100;${L[i][0] == 'fire' && n % 2 ? `reg(...jobsOf().T[${i}].ri).lit=G.setup;jobsStep(jobsOf())` : ''};bring(G.me,${i})`); if (i != order[n - 1]) { run(.3); if (E('goalsDone()') != b4 + 1 || E('G.winner')) bad += L[i][0] + ' stuck ' } }
  run(.3); ok(E('goalsOf()') == n && !bad && E('G.winner') == 'jobs' && new Set(places).size == places.length, `objectives ${n} (${seed}): ${order.map(i => L[i][0]).join(', ')}: ${E('G.winner')}, ${E('G.R?modeLine(G.R):""')} ${bad}`);
}
ok(E('Object.keys(JOBS)').every(k => jk[k]), 'over all of them every kind of job came up: ' + JSON.stringify(jk));
for (const [n, nb] of [[8, 0], [6, 1], [8, 2]]) {
  night({mode: 'obj', goals: n, seed: 'few' + n + nb, opt: {...E('({...SET.opt})'), map: (n + nb) % 5, nb}});
  const L = E(`jobsOf().T.map(x=>x.j)`), work = L.filter(k => k != 'case'); ok(L.length == n && work.length >= n / 2 - 1, `objectives ${n}, ${E('AMT_N')[nb].toLowerCase()} buildings: ${L.join(', ')}`);
}
night({mode: 'obj', goals: 3, seed: 'late'}); E('bring(G.me,0);bring(G.me,2)'); ok(!E('modeLateOK()'), 'objectives: nobody comes in for the last one only');
night({mode: 'obj', goals: 3, seed: 'late'}); E(`G.inf=0;G.len=G.t+1`); run(3); ok(E('G.winner') == 'lost' && /0 of 3/.test(E('modeLine(G.R)')) && E('monWon(G.R)'), '  time up with work left: ' + E('modeHead(G.R)') + ' / ' + E('modeLine(G.R)'));

/* ---------- a host with the page from before: its objectives one after the other, by its own rules ---------- */
const kinds = {};
for (const n of [1, 3, 4, 6, 8]) for (const seed of ['oa', 'ob', 'oc', 'od']) {
  night({mode: 'obj', goals: n, old: 1, seed: seed + n, opt: {...E('({...SET.opt})'), map: n % 5}});
  const tot = E('goalsOf()'), plan = E(`G.mp.S.map(s=>s.k).join('>')`), twice = E(`(()=>{const L=G.mp.S.filter(s=>s.T&&s.k=='search'||s.k=='fix'&&!s.x).flatMap(s=>s.T.filter(t=>t.ri).map(t=>t.ri.join()));return L.length-new Set(L).size})()`);
  for (const k of plan.split('>')) kinds[k] = (kinds[k] || 0) + 1;
  let bad = '', c = 0; ok(!E('modeLateOK()') == (n > 1 ? false : false) || n > 1, `  (${n}: joiners ${E('modeLateOK()') ? 'may' : 'may not'} come in at the start)`);
  for (; c < 40 && !E('G.winner'); c++) {
    const k = E(`curStage()?curStage().k:''`); if (!k) break;
    const before = E('goalsDone()');
    E(`(()=>{const S=curStage(),me=G.me;for(const h of hunters())h.life=100;if(S.k=='search'||S.k=='fix'||S.k=='call')S.T.forEach((x,i)=>{if(!G.md.d[i]&&curStage()===S)modeDo(me,{i})});else if(S.k=='fire')for(const x of S.T)reg(x.ri[0],x.ri[1]).lit=G.setup;else if(S.k=='reach'||S.k=='board'){const p=S.T[0].p;for(const h of hunters())if(alive(h)){h.pos=[p[0]+Math.random(),p[1]+.1,p[2]+Math.random()];h.vel=[0,0,0]}}})()`);
    run(.3); if (k == 'board' || E(`curStage()&&curStage().k=='wait'`)) { run(.2); E('G.t=G.md.wt+.01'); run(.2) }
    if (E('!G.winner&&!!curStage()&&curStage().k') == k && E('goalsDone()') == before && k != 'wait' && k != 'board') bad += k + ' stuck ';
  }
  ok(tot == n && !bad && E('G.winner') == 'esc' && twice <= 0, `objectives ${n} (${seed}): ${plan}: ${E('G.winner')}, ${E('G.R?modeLine(G.R):""')} ${bad}${twice > 0 ? ' a place used twice' : ''}`);
}
ok(['search', 'fix', 'fire', 'reach', 'call', 'board', 'wait'].every(k => kinds[k]), 'over all of them every kind of job came up: ' + JSON.stringify(kinds));
/* few buildings or none: the jobs go out into the woods, and the same one never comes twice running */
for (const [n, nb] of [[8, 0], [6, 1], [8, 2]]) {
  night({mode: 'obj', goals: n, old: 1, seed: 'few' + n + nb, opt: {...E('({...SET.opt})'), map: (n + nb) % 5, nb}});
  const L = JSON.parse(E(`JSON.stringify(G.mp.S.filter(s=>s.k!='wait').map(s=>[s.k,s.say]))`)), same = L.filter((x, i) => i && x[1] == L[i - 1][1]).length, fl = L.filter(x => /Check them/.test(x[1])).length;
  ok(L.length == n && !same && fl <= n / 2, `objectives ${n}, ${E('AMT_N')[nb].toLowerCase()} buildings: ${L.map(x => x[0]).join('>')}, never the same twice running (${fl} times the flares)`);
}
night({mode: 'obj', goals: 3, old: 1, seed: 'late'}); E('G.md.st=G.mp.S.length-1'); ok(!E('modeLateOK()'), 'objectives: nobody comes in for the last one only');

/* ---------- Escape, no length: over when everyone real is done ---------- */
night({mode: 'reach'}); ok(E('G.inf'), 'escape has no length'); E(`escape(G.me)`); ok(run(30) == '', 'you are out, bots still in the woods: it goes on for a while'); E(`for(const h of hunters())h.life=100`); run(40); ok(E('G.winner') == 'esc', '  and is over a minute later (' + E('G.winner') + ')');

/* ---------- the monster's power, on and off ---------- */
for (const on of [true, false]) {
  E(`castNight=window.__c0;G.phase='menu';SET.mode='classic';SET.opt={...SET.opt,mnv:${on}};hostGame(1);startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}0`);
  const lit = E(`(()=>{let n=0;for(let i=0;i<120*20&&!G.winner;i++){T0+=.05;for(const h of hunters())h.life=100;logic(.05);if(monsters().some(m=>m.pow>0))n++}return n})()`);
  ok(on ? lit > 0 : lit == 0, `heat vision ${on ? 'on: the AI monster uses it' : 'off: the AI monster never does'} (${lit} steps of ${120 * 20})`);
  ok(E(`tBtns(1).includes('sight')`) == on && E(`powerKey('sight')`) == on && E(`powerKey('roar')`), '  the button, How to play and the first lessons ' + (on ? 'have it' : 'leave it out'));
  E(`SET.opt={...SET.opt};delete SET.opt.mnv;0`);
}

/* ---------- a host with the older game ---------- */
E(`G.phase='menu';castNight=()=>{const r=window.__c0();delete r.setup.last;delete r.setup.goals;r.setup.mode='classic';r.setup.len=1200;return r};hostGame(1);startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}for(const m of monsters())m.ai=null;0`);
ok(E('!G.inf&&/until dawn/.test(modeClock())') && E('mwGame()') == 'Survive until dawn', 'a night from the older game keeps its dawn: ' + E('modeClock()')); E('G.t=G.len-.1'); ok(run(1) == 'dawn', '  and ends at dawn');
await g.close(); if (g.errs.length) fails++;
console.log(fails ? fails + ' failed' : 'mode rules ok'); process.exit(fails ? 1 : 0);
