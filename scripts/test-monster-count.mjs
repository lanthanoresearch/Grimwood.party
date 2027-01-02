// A night with no monster and a night with three (docs/work/monster-setup.md, owner message 154), in every mode, the
// whole game run in Node without a browser: a whole short night each. Without one: nothing spawns, wakes, howls or is
// waited for, nobody is made the monster, the AI is afraid of nothing, and each mode still ends rightly (the last one
// against the growing cold, dawn, the way out). With three: each somewhere else, with a name and a coat of its own, they
// hunt together, and only all three dead is a win.
// Usage: node scripts/test-monster-count.mjs [0|3]
import {heliTakes} from './lib-heli.mjs';
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const only = process.argv[2], ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 11}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
E(`window.__ev=[];{const e0=emit;emit=(t,o)=>{__ev.push(t+':'+(o&&(o.n||o.m&&o.e||o.e)||''));return e0(t,o)}}0`);
/* a night with these settings, played from the moment the sunset is over */
const night = set => E(`(()=>{paused=false;G.phase='menu';LB.solo=false;SET.soloWho='ai';hostGame(1);Object.assign(SET,{len:2,last:1,goals:2,wake:0,max:6,fill:true},${JSON.stringify(set)});const r=castNight();G.pids=r.pids;__ev.length=0;startMatch(r.setup);for(let i=0;i<80&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}return G.phase})()`);
/* s seconds of it; keep: nobody dies of anything but the night itself */
const run = (s, keep = 0) => E(`(()=>{for(let i=0;i<${s}*10&&!G.winner;i++){T0+=.1;if(${keep})for(const h of hunters())if(alive(h))h.life=100;logic(.1)}return G.winner||''})()`);
const MODES = J('MODE_LIST'), noise = () => J(`__ev.filter(x=>/roar|howl|wake|mresp|hitm|mdead/.test(x))`);
/* do what the mode asks for, by hand: each job, then to the way out */
const work = () => { for (let c = 0; c < 40 && !E('G.winner'); c++) {
  const k = E(`curStage()?curStage().k:''`); if (!k) break;
  E(`(()=>{const S=curStage(),me=G.me;if(S.k=='search'||S.k=='fix'||S.k=='call')S.T.forEach((x,i)=>{if(!G.md.d[i]&&curStage()===S)modeDo(me,{i})});else if(S.k=='jobs'){for(let i=0;i<S.n;i++)modeDo(me,{i});const f=heliSite(pcAir().T[1]).f;G.md.hl={dp:1,k:'hover',t:G.t-9,T:60,i:1,i0:-1,rm:0,lv:[0,0,0,0,0],up:[],ab:[],q:[],n:0,rs:G.t-8,r:0,sn:0,a:[f[0],f[2]],va:[0,0],b:[f[0],f[2]],vb:[0,0],yb:0,last:G.t};me.pos=[f[0]+.7,f[1],f[2]];for(let k=0;k<80&&pcWhy(me,pcBox());k++)G.t+=.25;const x=interact(me);if(x&&x.bx)modeDo(me,x)}else if(S.k=='fire')for(const x of S.T)reg(x.ri[0],x.ri[1]).lit=G.setup;else if(S.k=='reach'||S.k=='board')for(const h of hunters())if(alive(h)){h.pos=[...S.T[0].p];h.pos[1]=surf(h.pos[0],h.pos[2],500)}})()`);
  if (E('!!heliStage()')) E(heliTakes()); run(.3, 1); if (k == 'board' || E(`curStage()&&curStage().k=='wait'`)) { run(.2, 1); E('G.t=G.md.wt+.01'); run(.2, 1) }
} };

if (only != '3') {
  console.log('--- no monster');
  for (const n of [0, 1, 2, 3, 4, -1, 'x', null]) { const want = n === null || n === 'x' || n < 0 ? 1 : Math.min(3, n); if (E(`setMon({mode:'night',mon:${JSON.stringify(n)}})`) !== want) ok(false, `asked for ${n}: ${E(`setMon({mode:'night',mon:${JSON.stringify(n)}})`)}`) }
  ok(E(`setMon({mode:'hunt',mon:0})`) == 1 && E(`setMon({mode:'hunt',mon:3})`) == 3, 'the hunt has at least one');
  ok(J(`[0,1,2,3].map(n=>monTxt(n))`).join() == 'no monster,one monster,two monsters,three monsters' && E(`monTxt(2,'tough')`) == 'two tough monsters', 'in words: ' + J(`[0,1,2,3].map(n=>monTxt(n))`).join(', '));
  /* nobody can be made the monster */
  for (const who of ['me', 'rand', 'pick', 'ai']) ok(E(`(()=>{LB.host=true;LB.solo=false;LB.players=[1,2,3].map(i=>({id:'p'+i,pid:'q'+i,name:'P'+i,ap:ME.ap,role:'m'}));Object.assign(SET,{mode:'night',mon:0,who:'${who}',pick:['q1','q2'],wake:60,len:5});const ph=G.phase;G.phase='menu'/* (in the lobby: no night of its own is running) */;const s=castNight().setup,c=lobCfg();G.phase=ph;return !s.ents.some(d=>d.mon)&&s.ents.length==CAP()&&s.wake===0&&c.mon===0&&c.cap==CAP()&&!LB.players.some(p=>monWill(p))&&mwText(mwLobby())=='No monster tonight'})()`), `with others, "${who}": nobody is the monster, every place is somebody's`);
  E(`LB.solo=true;SET.who='rand';SET.pick=[];LB.players=[{id:Net.id,pid:myPid(),name:myName(),ap:ME.ap,role:'m'}];0`);
  for (const m of MODES) {
    night({mode: m, mon: 0});
    if (m == 'hunt') { ok(E('monsters().length') == 1, 'hunt asked for with none: there is one'); continue }
    ok(E(`!monsters().length&&noMon()&&hunters().length==6&&G.setup.wake===0`), `${m}: six people, nothing else (${E(`$('modeD')?MODES['${m}'].d0||MODES['${m}'].d:''`)})`);
    ok(!/hear|kill|hunt/i.test(J(`G.mp.S.map(s=>s.say||'').join(' ')`)), '  no task speaks of it');
    let w;
    if (m == 'night') w = run(130, 1); else if (m == 'reach' || m == 'obj') { ok(run(60) == '', '  it goes on by itself'); work(); w = E('G.winner') }
    else { /* outside winter nobody gets cold: it just goes on (owner messages 255, 256) */ ok(run(60) == '' && E('!coldOn()&&(G.t=1500,1)') && run(60) == '' && E('hunters().every(h=>alive(h)&&!h.cold)'), '  a summer night: nobody gets cold, nobody freezes'); E('SEA.n=1;G.t=120;0');
      E(`window.__left=[];window.__ff=0;0`); for (let i = 0; i < 26 && !E('G.winner'); i++) { run(60); E(`__left.push(hunters().filter(alive).length);0`) } w = E('G.winner'); E('SEA.n=0;0') }
    const T = Math.round(E('G.t') / 6) / 10, want = {night: 'dawn', reach: 'esc', obj: 'set', classic: 'last'}[m];
    ok(w == want, `  over after ${T} min: ${w} (${E('riseHead(G.R)')} / ${E('riseLine(G.R)')})${m == 'classic' ? ', left each minute: ' + J('__left') : ''}`);
    ok(!noise().length, '  nothing roared, howled or woke ' + noise().slice(0, 3)); ok(!E('hunters().some(h=>h.ai&&(h.ai.threat||h.ai.fear>.01&&hunters().every(alive)))'), '  no bot was afraid of anything');   // (somebody's dying cries may frighten the others)
    if (m == 'classic') continue;
    ok(E(`(()=>{const n=Object.keys((store.get('ach',{})||{})).length;return !monWon(G.R)&&!G.R.M.length})()`), '  a result without a monster');
  }
  /* everyone dead of the cold: the night has them, no monster does */
  for (const m of ['classic', 'night', 'reach', 'obj']) { night({mode: m, mon: 0, max: 3}); E(`for(const h of hunters())killH(h,'cold');0`); const w = run(.5); ok(w == 'lost' && !/It took|trees|killed/.test(E('riseHead(G.R)+riseLine(G.R)')), `${m}, all dead at once: ${w} (${E('riseHead(G.R)')} / ${E('riseLine(G.R)')})`) }
  /* alone in it */
  night({mode: 'classic', mon: 0}); E(`G.ents=G.ents.filter(e=>e===G.me);0`); ok(run(60) == '' && E('!coldOn()') && (E('G.t=1500'), run(5)) == '', 'one person alone: free to walk, no end and no cold');
  /* someone whose page is gone does not hold it up; and the totals do not count it */
  night({mode: 'night', mon: 0, max: 2, len: 2}); E(`G.setup.solo=false;for(const h of hunters())h.away=1;G.t=5;0`); const w = run(130, 1); ok(w == "away" || w == "dawn", 'everyone disconnected: it ends (' + w + ' after ' + Math.round(E('G.t')) + ' s)');
  ok(E(`(()=>{store.set('statq',[]);const R={me:1,P:[{id:1,ok:1,wl:5}],M:[],t:60,opt:{map:1}};acctStat(R);const a=store.get('statq',[])[0].d.s;R.M=[{id:2}];store.set('statq',[]);acctStat(R);const b=store.get('statq',[])[0].d.s;store.set('statq',[]);return a===0&&b===1})()`), 'a night with nothing in it is no night survived in the totals');
}

if (only != '0') {
  console.log('--- three monsters');
  ok(E(`(()=>{LB.host=true;LB.solo=false;LB.players=[1,2,3,4].map(i=>({id:'p'+i,pid:'q'+i,name:'P'+i,ap:ME.ap,role:'h'}));Object.assign(SET,{mode:'classic',mon:3,who:'pick',pick:['q2','q3','q4'],max:8});const s=castNight().setup,m=s.ents.filter(d=>d.mon);return m.length==3&&m.every(d=>d.own&&!d.ai)&&s.ents.length==8})()`), 'three people picked: all three play one');
  ok(E(`mwText(mwLobby())`) == 'Monsters: P2, P3 and P4' && E(`(()=>{SET.pick=['q2'];return mwText(mwLobby())})()`) == 'Monsters: P2 and 2 AI', 'said in the lobby: ' + E(`mwText(mwLobby())`));
  E(`LB.solo=true;SET.who='rand';SET.pick=[];LB.players=[{id:Net.id,pid:myPid(),name:myName(),ap:ME.ap,role:'h'}];0`);
  for (const m of MODES) {
    night({mode: m, mon: 3, max: 8, wake: 30});
    const M = J(`monsters().map(m=>({n:m.name,k:m.skin,p:[m.pos[0],m.pos[2]],pal:!!PALM[m.skin]}))`), gap = Math.min(...[[0, 1], [0, 2], [1, 2]].map(([a, b]) => Math.hypot(M[a].p[0] - M[b].p[0], M[a].p[1] - M[b].p[1]))), far = Math.min(...M.map(x => Math.hypot(...x.p)));
    ok(M.length == 3 && new Set(M.map(x => x.n)).size == 3 && new Set(M.map(x => x.k)).size == 3 && M.every(x => x.pal) && E('hunters().length') == 5, `${m}: ${M.map(x => x.n).join(', ')}; eight in it with the people`);
    ok(gap > 90 && far > 120, `  far apart (${gap | 0} m) and far from the people (${far | 0} m)`);
    run(20, 1); ok(E('monAsleep()&&monsters().every(m=>!(m.wl>1))'), '  all asleep at first'); run(15, 1); ok(E('!monAsleep()') && noise().filter(x => /roar/.test(x)).length >= 3, '  and all three wake');
    const w0 = m == 'night' || m == 'hunt' ? '' : 'x'; run(60, 1); ok(E('monsters().every(m=>alive(m)&&m.wl>5)'), '  they are all about: ' + J('monsters().map(m=>Math.round(m.wl))').join(', ') + ' m');
    if (E('G.winner')) { ok(false, '  over too soon: ' + E('G.winner')); continue }
    /* two of them dead: still on */
    const kill = i => E(`{const m=monsters()[${i}];m.life=0;m.state='dead'}0`);
    kill(0); kill(1); ok(run(.5) == '', '  two of them dead: it is not over');
    if (m == 'night') { E('G.t=G.len-1'); ok(run(3, 1) == 'dawn', '  only dawn ends this one') }
    else { kill(2); ok(run(.5) == 'people', `  all three: ${E('riseHead(G.R)')} / ${E('riseLine(G.R)')}`) }
    ok(E('G.R.M.length') == 3, '  all three are in the results');
  }
  /* a whole night left to itself */
  night({mode: 'hunt', mon: 3, max: 8, len: 2}); let w = ''; for (let i = 0; i < 5 && !w; i++) w = run(30); ok(w == 'time' || w == 'people', `a whole hunt of three, nobody helping: ${w} after ${Math.round(E('G.t'))} s, ${E('G.R.M.reduce((a,m)=>a+m.k,0)')} kills, ${J('G.R.M.map(m=>m.wl)').join('/')} m walked`);
}
await g.close(); if (g.errs.length) { fails++; console.log(g.errs.slice(0, 5)) }
console.log(fails ? fails + ' failed' : 'monster count ok'); process.exit(fails ? 1 : 0);
