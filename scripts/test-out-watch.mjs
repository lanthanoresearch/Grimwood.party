// Getting out and watching the others, in Node (no browser). Escape is over only for the one who gets out: the night goes
// on until each of the others is out or dead, whoever gets out first (the host, someone else), with real people or only
// AI left; the results say who got out and who did not. Watching: one fixed order, both ways, past whoever is gone, a
// moment longer on somebody who dies, and the same person still when they come back in Hunt.
// Usage: node scripts/test-out-watch.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 11, pre: `SET.mode='reach';SET.max=6;SET.mon=1;SET.fill=true`}), ev = g.ev;
/* a night of Escape with n people, the first r of them real; the monster and everyone stand still where they are put */
const night = (r, mode = 'reach') => {
  ev(`SET.mode='${mode}';hostGame(1);startNight();for(let i=0;i<40&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}paused=false;MADE.on=0;0`);
  ev(`{let k=0;const H=hunters();for(const h of H){h.ai=null;h.aiWas=1;if(h!==G.me&&k<${r - 1}){k++;h.own='p'+k;h.name='Real'+k}h.pos=[30+h.id*4,0,-20];h.pos[1]=terrainH(h.pos[0],h.pos[2])}
    for(const m of monsters()){m.ai=null;m.pos=[-300,terrainH(-300,-250),-250];m.away=false}G.setup.solo=${r < 2 ? 1 : 0};CAMV.who=null;OC.on=0}0`);
  /* the leavers' rules (94c) watch for silent pages: none of these is one */
  ev(`lvHost=()=>{};0`);
};
try { ev('lvHost=()=>{}') } catch (e) { /* a const: the solo flag below keeps it quiet */ }
const run = s => ev(`{const end=G.t+${s};while(G.t<end&&!G.winner){T0+=.1;simStep(.1,{})}}G.winner||''`);
const out = i => ev(`{const h=hunters()[${i}],F=curStage().T[0].p;h.pos=[F[0]+1,F[1],F[2]];h.vel=[0,0,0]}0`);
const die = i => ev(`killH(hunters()[${i}],'neck',-1);0`);
const R = () => JSON.parse(ev(`JSON.stringify({w:G.winner,P:result(G.winner).P.map(p=>({n:p.n,out:p.out||0,ok:p.ok,f:fate(p,Object.assign(result(G.winner),{me:G.me.id}))}))})`));
const n = () => ev('hunters().length');
const guard = f => { try { f() } catch (e) { ok(false, e.stack.split('\n').slice(0, 3).join(' | ')) } };

guard(() => {   // only you are real
  night(1); const N = n(); ok(N >= 4, N + ' people in the woods');
  out(0); run(1); ok(ev('!!G.me.out&&!G.winner'), 'you are out, and the night goes on');
  ok(run(200) == '', 'only AI are left: still going on more than three minutes later');
  for (let i = 1; i < N - 1; i++) i % 2 ? die(i) : out(i);
  run(1); ok(ev('G.winner||""') == '', 'one is left in the woods: still going on');
  out(N - 1); run(1); const r = R();
  ok(r.w == 'esc', 'the last one is out: it ends (' + r.w + ')');
  ok(r.P.filter(p => p.out).length == r.P.filter(p => /^Got out at/.test(p.f)).length && r.P.some(p => !p.out && !/Got out/.test(p.f)), 'the results say who got out and who did not: ' + r.P.map(p => p.n + ': ' + p.f).join('; '));
});
guard(() => {   // the host first, then one of two others dies, then the last one gets out
  night(3); const N = n(); for (let i = 3; i < N; i++) die(i);
  out(0); run(1); ok(ev('!!G.me.out') && run(100) == '', 'the host is out first: the night goes on for the two others');
  die(1); ok(run(100) == '', 'one of them dies: it goes on for the last one');
  out(2); run(1); const r = R(); ok(r.w == 'esc' && r.P[0].out && !r.P[1].ok && r.P[2].out, 'the last one gets out: over, with two out and the dead one dead');
});
guard(() => {   // someone else first, the host last and dead
  night(2); const N = n(); for (let i = 2; i < N; i++) die(i);
  out(1); run(1); ok(run(100) == '' && ev('alive(G.me)'), 'someone else is out first: the host plays on');
  die(0); run(1); const r = R(); ok(r.w == 'esc' && r.P[1].out && !r.P[0].ok, 'the host dies: over, and the one who got out did');
});
guard(() => { night(2); const N = n(); for (let i = 0; i < N; i++) die(i); run(1); ok(ev('G.winner') == 'monster', 'nobody got out and all are dead: the monster has won') });
guard(() => {   // leaving with the win
  night(1); out(0); run(1); const h0 = ev(`(store.get('hist',[])||[]).length`); ev('outKeep();0');
  const h = JSON.parse(ev(`JSON.stringify(store.get('hist',[])[0]||null)`));
  ok(h && ev(`store.get('hist',[]).length`) == h0 + 1 && h.P.find(p => p.id == h.me).out && h.P.find(p => p.id == h.me).ok, 'leaving after getting out keeps the night, as a win');
});
guard(() => {   // watching
  night(1); const N = n(); ev('killH(G.me,"neck",-1);G.me.deadT=5;CAMV.who=null;0');
  const who = () => ev('specOf().id'), go = k => { ev(`specGo(${k});0`); return who() };
  ok(who() == ev('G.me.id'), 'your own body first');
  const L = []; for (let i = 0; i < N; i++) L.push(go(1)); const M = ev('monsters()[0].id');
  ok(new Set(L).size == N && L[N - 1] == M, 'right goes through everyone once, the monster last: ' + L);
  const B = []; for (let i = 0; i < N; i++) B.push(go(1)); ok(B.join() == L.join(), 'and again in the same order');
  const K = [who()]; for (let i = 1; i < N; i++) K.push(go(-1)); ok(K.join() == [...L].reverse().join(), 'left is the same order backwards');
  while (who() != L[1]) go(1);
  ev(`{const h=G.ents.find(h=>h.id==${L[1]});killH(h,'neck',-1)}specOf();T0+=2;0`); ok(who() == L[1], 'they die: watched a moment longer');
  ev('T0+=2.2;0'); ok(who() == L[2], 'then the next one');
  ok(go(-1) == L[0], 'left skips the dead one'); ok(go(1) == L[2], 'and so does right');
  ev(`{const h=G.ents.find(h=>h.id==${L[2]});h.out=1;h.pos[1]=-400}specOf();0`); ok(who() == L[2], 'someone who gets out: a moment longer'); ev('T0+=4;0'); ok(who() == L[3], 'then the next one');
  ok(JSON.stringify(ev('specList().map(x=>x.id)')) == JSON.stringify([...L.slice(0, 1), ...L.slice(3)]), 'the count is of those still there');
  ev('G.setup.solo=0;G.setup.opt.specM=false;0'); ok(ev('!specList().some(x=>x.mon)'), 'no monster in it when the host does not allow it');
});
guard(() => {   // the last one out: the view stays where you left the woods, never on the monster far away
  night(1); const N = n(); for (let i = 1; i < N; i++) die(i);
  ev('CAMV.pos=[0,0,0];0'); out(0); ev(`{const p=G.me.pos;CAMV.pos=[p[0]-3,p[1]+2,p[2]];IN.yaw=1.5}0`); run(1);
  const q = JSON.parse(ev(`{const F=curStage().T[0].p;let d=0,m=0;for(let i=0;i<120;i++){T0+=.05;const e=specOf(),[c]=specCam(e,.05);d=max(d,hypot(c[0]-F[0],c[2]-F[2]));m+=!!e.mon}JSON.stringify({d,m,w:G.winner})}`));
  ok(q.w == 'esc' && q.d < 9 && !q.m, 'the last one out: the view stays by the flares to the end (at most ' + q.d.toFixed(1) + ' m from them)');
});
guard(() => {   // it does not take someone getting out for a kill of its own
  night(1); ev(`{const m=monsters()[0],F=curStage().T[0].p;m.ai=mkMonAI(0);m.pos=[F[0]+18,terrainH(F[0]+18,F[2]),F[2]]}0`); run(.5); const a = ev('monsters()[0].ai.mode'); out(1); run(.4);
  ok(ev('!monsters()[0].ai.body'), 'the monster does not take someone who got out for somebody who died (' + a + ', ' + ev('monsters()[0].ai.mode') + ')');
});
guard(() => {   // Hunt: whoever you watch comes back
  night(1, 'hunt'); ev('killH(G.me,"neck",-1);G.me.deadT=5;specOf();specGo(1);0'); const a = ev('specOf().id');
  ev(`respawnH(G.ents.find(e=>e.id==${a}));0`); ok(ev('specOf().id') == a && ev('alive(specOf())'), 'someone you watch who comes back is still the one you watch');
});
guard(() => {   // the lens never stands inside the creature
  night(1); let bad = 0, n_ = 0;
  for (let i = 0; i < 200; i++) { const r = ev(`{const m=monsters()[0],a=${i}*.31,e=hunters()[1];m.pos=[e.pos[0]+cos(a)*${(i % 7) * .55 + .6},e.pos[1],e.pos[2]+sin(a)*${(i % 7) * .55 + .6}];IN.yaw=${i}*.17;IN.pitch=-.15;OC.on=${i ? 1 : 0};CAMV.who=e.id;const[c]=specCam(e,.033);hypot(c[0]-m.pos[0],c[2]-m.pos[2])-1.5+(c[1]-m.pos[1]>3.6?9:0)}`); n_++; if (r < -.12) bad++ }
  ok(bad < n_ * .02, 'the view never goes into the monster beside them (' + bad + ' of ' + n_ + ' frames)');
});
guard(() => {   // zoom, and through their eyes (message 163)
  night(1); ev('killH(G.me,"neck",-1);G.me.deadT=5;CAMV.who=null;IN.yaw=1;IN.pitch=-.2;WTCH.rise=0;for(const m of monsters())m.pos[0]+=60;specOf();specGo(1);0');
  const f = (n = 60) => JSON.parse(ev(`{let v;for(let i=0;i<${n};i++){T0+=.033;logic(.033);const e=specOf();WTCH.rise=0;v=specCam(e,.033);OC.e=e}const e=specOf(),W=e.rig.w,D=v[1],a=wrapA(atan2(D[0],D[2])-(e.look??e.yaw));JSON.stringify({d:OC.dT,h:len(sub(v[0],W.hea)),a:abs(a),fpv:G.ents.filter(q=>q.fpv).map(q=>q.id),id:e.id,mon:!!e.mon,hide:CAMV.hide&&CAMV.hide.id,fov:specFov(),y:IN.yaw,fp:!!S.fp})}`));
  const a = f(); ev('for(let i=0;i<30;i++)specZoom(.87);0'); const b = f(); ok(b.d < 1.3 && a.d > 2.4, 'zoom: from ' + a.d.toFixed(1) + ' m to ' + b.d.toFixed(2) + ' m from a person');
  ev('specGo(1);0'); const c = f(); ok(c.id != b.id && c.d < 1.3, 'the next one is as close: ' + c.d.toFixed(2) + ' m'); ev('for(let i=0;i<60;i++)specZoom(1.15);0'); const d = f(); ok(d.d > 8, 'and out again: ' + d.d.toFixed(1) + ' m'); ev('WTCH.z=1;OC.dT=OC.sd;0');
  ev('for(let i=0;i<9&&!specOf().mon;i++)specGo(1);for(let i=0;i<30;i++)specZoom(.87);0'); const m = f(); ok(m.mon && m.d > 2 && m.d < 2.8, 'the monster: down to ' + m.d.toFixed(2) + ' m'); ev('WTCH.z=1;OC.dT=OC.sd;0');
  ev('specGo(1);specView();0'); const e = f(); ok(e.h < .45 && e.a < .06 && e.hide == e.id && e.fpv.join() == '' + e.id && !e.fp, 'the view key: through their eyes, their head out of the way, looking where they look (' + e.h.toFixed(2) + ' m, ' + e.a.toFixed(3) + ')');
  ev('specZoom(.6);0'); const z = f(5); ok(z.fov < e.fov * .7, '  zoomed there it looks closer'); ev('specGo(1);0'); const n = f(); ok(n.id != e.id && n.h < .45 && n.fov == z.fov && n.fpv.join() == '' + n.id, '  the next one: also through their eyes, as close');
  ev('for(let i=0;i<9&&!specOf().mon;i++)specGo(1);0'); const q = f(); ok(q.mon && q.h < 1.6 && q.a < .06, '  the monster too (' + q.h.toFixed(2) + ' m)'); ev('specGo(1);0'); f();
  ev('specView();0'); const o = f(); ok(o.h > 1.8 && !o.fpv.length && !o.hide && Math.abs(o.d - a.d) < .6, '  and back outside, as far off as before: ' + o.d.toFixed(1) + ' m');
});
await g.close(); console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : process.exitCode || 0);
