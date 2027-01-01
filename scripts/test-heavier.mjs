// A page that stays open must not get heavier, nor be held up by what others send (owner message 387; measured at length by measure-heavier.mjs
// and measure-freeze.mjs). Two real pages on the game's own server, as players have them (lib-heavy.mjs), and people who are only messages:
//   1. voices: a guest leaves and comes back again and again, both talk each time: the browser never lets go of an end that a voice leaves
//      Web Audio by, so the game must use them again; and nothing else of the sound, no timer, listener or picture loop may be left over either;
//   2. somebody who leans on a shotgun, or has one on the shoulder, changes what they carry: nothing throws, nobody's body is lost for a picture;
//   3. clothes changed without end by somebody: gathered, so the list is not drawn and told to everybody hundreds of times; the last word counts.
// Usage: node scripts/test-heavier.mjs   (under a minute; after the build; needs the server's npm install)
import {stage, wait} from './lib-heavy.mjs';
let bad = 0; const t0 = Date.now(), ok = (c, t, x) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(3), c ? 'ok  ' : 'FAIL', t, c || x === undefined ? '' : JSON.stringify(x)) };
const S = await stage(), [H, G] = await Promise.all(['Ada', 'Bram'].map(n => S.page(n))), Q = [H, G], all = f => Promise.all(Q.map(f));
await all(q => q.until(`Net.kind=='online'&&ACCT.ready`)); await all(q => q.E(`S.vc={...VC0,...(S.vc||{}),voice:true,lobby:true};0`));
await H.E(`SET.open=false;SET.max=12;SET.fill=false;hostGame(false,false);0`); await H.until(`/^[A-Z0-9]{4}$/.test(LB.code)`); await H.E(`createLobbyNow();0`); const code = await H.E('LB.code');
/* 1 */
const sound = async q => { for (let i = 0; i < 2; i++) { await q.cdp.send('HeapProfiler.collectGarbage'); await wait(150) } const L = await q.p.evaluate(() => ({iv: __leak.iv.size, raf: __leak.raf.size, made: __leak.pc.length})); return {...L, ends: q.au.kinds.MediaStreamAudioDestination || 0, all: q.au.live, work: q.au.kinds.AudioWorklet || 0} };
const round = async () => {
  await G.E(`openPlay();joinCode('${code}');0`); await all(q => q.until(`LB.in&&!$('lobby').hidden&&LB.players.length==2&&VC.peers.size==1&&[...VC.peers.values()].every(P=>vConn(P.pc)=='connected')`));
  await all(q => q.E(`vPttDown();0`)); await wait(500); await all(q => q.E(`vPttUp();vMicStop();0`)); await wait(150); const at = await Promise.all(Q.map(sound)); await G.E(`lobbyLeave();0`); await H.until(`LB.players.length==1&&!VC.peers.size`); return at;
};
await round(); const a = await round(); await round(); await round(); await round(); const z = await round();
Q.forEach((q, i) => { const A = a[i], Z = z[i]; ok(Z.made >= A.made + 4, `${q.name}: a new connection each time (${A.made}, ${Z.made})`); ok(Z.ends <= A.ends, `${q.name}: but no more ends for a voice to leave by: ${A.ends}, four rounds later ${Z.ends}`);
  ok(Z.work <= A.work + 1 && Z.all <= A.all + 8, `${q.name}: nor other sound nodes (${A.all}, ${Z.all}), worklets among them (${A.work}, ${Z.work})`); ok(Z.iv <= A.iv && Z.raf <= 1, `${q.name}: nor timers (${A.iv}, ${Z.iv}) or a second loop of pictures (${Z.raf})`) });
/* 2 */
const said = t => `Net.rx(${JSON.stringify({code, ...t})})`, look = (i, st) => `cleanAp({...randAp(rng(${i + 1})),st:${st}})`;
await H.E(`for(let i=0;i<6;i++)Net.rx({t:'join',from:'z'+i,code:LB.code,name:'Zed '+i,pid:'z'+i,ap:${look(0, `START_KIT.indexOf(i%2?'shotgun':'fork')`)},role:'h',mk:2,dn:9,po:poseOfK[i<3?'lean':'shoulder']});0`);
await H.until(`LB.players.length==7&&G.ents.filter(h=>h.psx&&['lean','shoulder'].includes((POSES[h.psx.id]||{}).k)).length>=4`, 30000); const pose0 = await H.E(`G.ents.filter(h=>h.psx&&['lean','shoulder'].includes((POSES[h.psx.id]||{}).k)).length`);
for (const k of ['torch', 'none', 'map']) { await H.E(`for(let i=0;i<6;i++)Net.rx({t:'load',from:'z'+i,code:LB.code,ap:cleanAp({...LB.players.find(p=>p.id=='z'+i).ap,st:START_KIT.indexOf('${k}')}),load:'x'});0`); await wait(500);
  await H.E(`for(let i=0;i<6;i++)Net.rx({t:'load',from:'z'+i,code:LB.code,ap:cleanAp({...LB.players.find(p=>p.id=='z'+i).ap,st:START_KIT.indexOf('shotgun')}),load:'x'});0`); await wait(900) }
const oops = await H.J(`[...OOPS.values()].map(o=>o.k+': '+o.msg)`); ok(pose0 >= 4 && !oops.length, `${pose0} who lean on something or shoulder it put it away: nothing throws`, oops);
/* 3 */
const f = await H.J(`(()=>{let ui=0,lob=0;const u=lobbyUI,s=Net.send;lobbyUI=(...a)=>{ui++;return u(...a)};Net.send=function(t,d){if(t=='lob')lob++;return s.call(this,t,d)};for(let k=0;k<400;k++)Net.rx({t:'load',from:'z1',code:LB.code,ap:{...randAp(rng(k%5+1)),hat:k%9},load:'L'+k});window.__f=()=>{lobbyUI=u;Net.send=s;return {ui,lob}};return 1})()`);
await wait(700); const c = await H.J(`__f()`), last = await H.J(`[LB.players.find(p=>p.id=='z1').load,LB.players.find(p=>p.id=='z1').ap.hat]`);
ok(c.ui >= 1 && c.ui <= 6 && c.lob >= 1 && c.lob <= 7, `400 changes of clothes at once: the list drawn ${c.ui} times, told to everybody ${c.lob} times`); ok(last[0] == 'L399' && last[1] == 399 % 9, 'and the last of them is what everybody has', last);
ok(!S.errs.length, 'no errors on either page', S.errs.slice(0, 4)); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); await S.close(); process.exit(bad ? 1 : 0);
