// Does a page that stays open for hours, over many lobbies and nights, get heavier? (owner message 387: it stood still with about
// five people.) One host and four guests, real pages on the game's own server (lib-heavy.mjs): a lobby (other looks, chat, poses, settings
// opened and closed, someone leaving and coming back, voices), a short night (every mode and every kind of monster in turn),
// the results, back to the lobby, again and again. After each round, in the lobby with the same five people in the same looks, everything is counted.
// Usage: node scripts/measure-heavier.mjs [rounds=12] [guests=4]   OUT=file.json: all numbers; DEEP=1: arrays each round
import {writeFileSync} from 'node:fs';
import {stage, wait, LOOK, inLobby} from './lib-heavy.mjs';
const N = +process.argv[2] || 12, GUESTS = +process.argv[3] || 4, t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0).padStart(4) + 's';
const S = await stage(), [H, ...Gs] = await Promise.all(['Ada', ...Array.from({length: GUESTS}, (_, i) => 'Guest' + 'BCDEFGHIJKLM'[i])].map(n => S.page(n)));
const all = [H, ...Gs], MODES = ['classic', 'hunt', 'reach', 'night', 'obj'], MK = ['b', 'p', 's', 'o', 'r'], each = f => Promise.all(all.map(f));
await each(q => q.until(`Net.kind=='online'&&ACCT.ready`)); console.log(sec(), 'five pages online');
await each(q => q.E(`S.vc={...VC0,...(S.vc||{}),voice:true,lobby:true};saveAll();chatAgeChanged&&0;0`));
const tell = `(LB.host?pushLobby():Net.send('load',{ap:lobLoadAp(),load:lobLoadName()}),0)`, look = (q, s) => q.E(LOOK(s)).then(() => q.E(`if(LB.host){meFresh()}${tell}`));
await H.E(`SET.open=false;SET.max=8;SET.fill=true;hostGame(false,false);0`); await H.until(`/^[A-Z0-9]{4}$/.test(LB.code)`); await H.E(`createLobbyNow();0`);
const code = await H.E('LB.code'), join = q => q.E(`openPlay();joinCode('${code}');0`).then(() => q.until(`LB.in&&!$('lobby').hidden`)); for (const g of Gs) await join(g);
await each(q => q.until(inLobby(all.length))); console.log(sec(), 'lobby of', all.length);
const rounds = [];
for (let r = +process.env.FROM || 0; r < N; r++) {
  /* the lobby */
  for (let k = 0; k < 2; k++) await each((q, i) => look(q, 1000 + r * 50 + k * 10 + i)); await wait(1200);
  await each((q, i) => q.E(`chatSend('round ${r} says ${i}');lobPoseSet(${(r + i) % 14});0`));
  await each(q => q.E(`for(const t of SETTABS){openSet(t[0])}closeSet();moreOpen();moreClose();chpOpen||0;openCust('head');0`)); await wait(700); await each(q => q.E(`closeCust();0`)); await each(q => q.until(`!$('lobby').hidden`));
  await each(q => q.E(`(vPttDown(),0)`).catch(e => console.log('ptt', e.message.split('\n')[0]))); await wait(1500); await each(q => q.E(`typeof vPttUp=='function'&&vPttUp();0`));
  const L = Gs[Gs.length - 1 - r % 2]; await L.E(`lobbyLeave();0`); await H.until(`LB.players.length==${all.length - 1}`); await wait(300); await join(L); await each(q => q.until(inLobby(all.length)));
  /* the night: the drop of a hat, then twelve seconds of it, everybody moved about, some killed */
  const mode = MODES[r % 5], mk = MK[(r + (r / 5 | 0)) % 5];
  await H.E(`SET.mode='${mode}';SET.mon=2;SET.mk='${mk}';SET.cast=null;SET.who='${r % 3 == 2 ? 'rand' : 'ai'}';pushLobby();startNight();0`); await each(q => q.until(`G.phase=='cut'||G.phase=='play'`));
  await each(q => q.until(`(G.phase=='cut'&&(G.ct=CUTL),G.phase=='play')`)); await each(q => q.E(`{const i0=readInput;window.__ri=i0;readInput=e=>({...i0(e),f:1,r:.6,atk:Math.random()<.1?1:0,yaw:T0*.5})}0`)); await wait(6000);
  await H.E(`{const m=monsters()[0],h=hunters().filter(h=>alive(h));for(const x of h.slice(-3)){x.killer=m.id;x.lastMon=m.id;killH(x,'half',-1);emit('blood',{p:x.pos,r:1})}}0`); await wait(5000); await each(q => q.E(`chatSend('night');readInput=window.__ri;0`));
  await H.E(`if(G.len>1e5)endGame('people');else G.t=G.len-.05;0`); await H.until(`G.winner||G.phase!='play'`); await each(q => q.until(`(!$('bSkip').hidden&&$('bSkip').click(),G.endAt=performance.now()-9000,G.phase=='res'&&!$('end').hidden)`, 60000)); await wait(1500);
  await each(q => q.E(`typeof openHow=='function'&&0;chatSend('gg');0`));
  await H.E(`$('bLobby').click();0`); await H.until(`G.phase=='menu'&&LB.stage`); await wait(400); await H.E(`createLobbyNow();0`); await each(q => q.until(`G.phase=='menu'&&` + inLobby(all.length)));
  /* and all of them as they were each time, before counting */
  await each((q, i) => look(q, 7 + i)); await each(q => q.E(`lobPoseSet(0);0`)); await wait(4500);
  const deep = process.env.DEEP || r == 1 || r == N - 1 || r == (N >> 1), a = await H.count(deep), b = await Gs[0].count(deep); rounds.push({r, mode, mk, host: a, guest: b});
  for (const [n, c] of [['host ', a], ['guest', b]]) console.log(sec(), 'round', r, mode, mk, n, `heap ${c.heap} nodes ${c.nodes} ears ${c.ears} au ${c.au} ac ${c.ac} pc ${c.pc}/${c.pcMade} ms ${c.ms} ws ${c.ws} wk ${c.wk} iv ${c.iv} to ${c.to} raf ${c.raf} gl ${JSON.stringify(c.gl).replace(/["{}]/g, '')} mb ${Object.values(c.mb).join('/')} in ${c.in}/${c.inB} out ${c.out}/${c.outB} work ${c.best}/${c.work}/${c.slow} fps ${c.fps} ${JSON.stringify(c.g).replace(/["{}]/g, '')} long ${JSON.stringify(c.long.map(x => x[1]))}`);
  if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(rounds));
}
/* what grew from the second round to the middle and on to the last */
for (const who of ['host', 'guest']) { const D = rounds.filter(r => r[who].W), A = D[0][who], Z = D[D.length - 1][who], M = D[D.length >> 1][who]; console.log('\n' + who + ': grew between round', D[0].r, D[D.length >> 1].r, D[D.length - 1].r);
  for (const k of Object.keys(Z.W).sort()) { const a = A.W[k] || 0, m = M.W[k] || 0, z = Z.W[k]; if (z > a + 2 && m >= a && z >= m) console.log(`  ${k}: ${a} ${m} ${z}`) }
  for (const k of ['ivs', 'tos', 'rafs', 'auK']) for (const x in Z[k]) if (Z[k][x] > (A[k][x] || 0)) console.log(`  ${k} ${x}: ${A[k][x] || 0} ${M[k][x] || 0} ${Z[k][x]}`) }
if (S.errs.length) console.log('page errors:\n' + [...new Set(S.errs)].slice(0, 20).join('\n'));
await S.close(); process.exit(0);
