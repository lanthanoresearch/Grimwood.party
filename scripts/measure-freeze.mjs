// Can the page be made to stand still? (owner message 387) A real host page and one real guest on the game's own server (lib-heavy.mjs), and a crowd of
// up to ten more people who are only connections: they come all at once, change their clothes without end, send looks that are broken or extreme,
// flood the chat, come while the ring of people is being made; the host changes settings quickly; the link goes and comes back; the tab
// lies in the background for two minutes and comes to the front. Every stop of the main thread over 0.4 s is said, and for one over a second what it was doing (the browser's own profiler).
// Usage: node scripts/measure-freeze.mjs [words of the cases]
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {stage, wait, root, LOOK} from './lib-heavy.mjs';
const WS = createRequire(join(root, 'server/package.json'))('ws'), only = process.argv.slice(2).join(' '), HID = +process.env.HIDDEN || 120, t0 = Date.now();
const S = await stage(), [H, G] = await Promise.all([S.page('Ada'), S.page('Bram')]), Q = [H, G]; await Promise.all(Q.map(q => q.until(`Net.kind=='online'&&ACCT.ready`)));
await H.E(`SET.open=false;SET.max=12;SET.fill=false;hostGame(false,false);0`); await H.until(`/^[A-Z0-9]{4}$/.test(LB.code)`); await H.E(`createLobbyNow();0`); const code = await H.E('LB.code');
await G.E(`openPlay();joinCode('${code}');0`); await G.until(`LB.in&&!$('lobby').hidden`); await wait(6000);
let seq = 0; const crowd = [];
/* somebody who is only a connection */
const person = (ap, name) => new Promise(r => { const id = 'crowd' + (++seq) + Math.random().toString(36).slice(2, 7), w = new WS(S.url.replace('http', 'ws') + 'ws'), p = {id, w, no: '', send: o => w.readyState == 1 && w.send(JSON.stringify({...o, from: id, code}))}; w.on('error', () => {}); w.on('message', d => { try { const m = JSON.parse(d); if (m.t == 'no' && (!m.to || m.to == id)) p.no = m.why } catch (e) {} }); w.on('open', () => { p.send({t: 'join', name: name || 'Crowd ' + seq, pid: id, ap, role: 'h', load: 'Mine', mk: 2, dn: 9}); crowd.push(p); r(p) }) });
const gone = async () => { for (const p of crowd.splice(0)) { p.send({t: 'bye'}); p.w.close() } await wait(1500) };
const ap = i => ({h: Math.sin(i * 7), b: Math.cos(i * 5), wi: Math.sin(i), sx: i & 1, st: i * 3 % 16, sk: i % 8, hair: i * 5 % 14, hc: i % 7, beard: i % 4, f: i % 10, hat: i * 2 % 9, tc: i % 12, top: i % 4, c1: i * 5 % 12, pc: i % 8, ol: i % 8, oc: i % 9, sh: i % 4});
const sum = [];
async function watch(what, f, after = 3000) {
  if (only && !only.split(' ').some(w => what.includes(w))) return;
  for (const q of Q) { await q.p.evaluate(() => { __leak.long.length = 0; const L = __leak; L.gap = 0; let t = performance.now(); clearInterval(L.gi); L.gi = setInterval(() => { const n = performance.now(); L.gap = Math.max(L.gap, n - t); t = n }, 20) }); await q.cdp.send('Profiler.enable'); await q.cdp.send('Profiler.setSamplingInterval', {interval: 1000}); await q.cdp.send('Profiler.start') }
  const t = Date.now(); try { await f() } catch (e) { console.log('   the case itself failed:', e.message.split('\n')[0]) } await wait(after);
  for (const q of Q) {
    const {profile: P} = await q.cdp.send('Profiler.stop'), {L, gap} = await q.p.evaluate(() => ({L: __leak.long.splice(0).map(x => x[1]), gap: Math.round(__leak.gap)})), top = Math.max(0, ...L), st = await q.J(`[G.phase,LB.players.length,G.ents.length,OOPS.size,Math.round(PACE.a)]`); sum.push([what, q.name, gap]); const fell = await q.J(`[...OOPS.values()].filter(o=>!o.said&&(o.said=1)).map(o=>o.k+' x'+o.n+': '+o.stack.split('\\n').slice(0,5).join(' | '))`); for (const x of fell) console.log('      THREW', x);
    console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + 's', what, '|', q.name, 'longest stop', gap, 'ms, stops over 0.4 s:', JSON.stringify(L), '[phase,people,ents,oops,ms a picture]', JSON.stringify(st));
    if (gap > 800) { /* what it was at, in the longest stretch without a pause */
      const N = new Map(P.nodes.map(n => [n.id, n])); for (const n of P.nodes) for (const c of n.children || []) N.get(c).up = n; let at = P.startTime, run = null, best = null; const idle = n => /^\((idle|program|root)\)$/.test(n.callFrame.functionName);
      P.samples.forEach((s, i) => { const d = P.timeDeltas[i]; at += d; const n = N.get(s); if (idle(n)) { if (!run) return; run.i = (run.i || 0) + d; if (run.i < 3000) return; if (!best || run.t > best.t) best = run; run = null; return } if (!run) run = {t: 0, m: new Map(), self: new Map()}; run.i = 0; run.t += d; const seen = new Set(); for (let x = n; x; x = x.up) { const k = x.callFrame.functionName + ':' + x.callFrame.lineNumber; if (!seen.has(k)) { seen.add(k); run.m.set(k, (run.m.get(k) || 0) + d) } } const k = n.callFrame.functionName + ':' + n.callFrame.lineNumber; run.self.set(k, (run.self.get(k) || 0) + d) }); if (run && (!best || run.t > best.t)) best = run;
      const say = (M, k) => [...M].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => n + ' ' + Math.round(v / 1e3)).join(', '); if (best) console.log(`      ${Math.round(best.t / 1e3)} ms without a pause\n      all in: ${say(best.m, 26)}\n      itself: ${say(best.self, 10)}`) }
  }
}
await watch('quiet lobby', () => wait(3000), 0);
await watch('ten come at once', async () => { await Promise.all(Array.from({length: 10}, (_, i) => person(ap(i + 1)))) }, 9000);
await watch('clothes changed without end', async () => { for (let k = 0; k < 60; k++) { crowd.forEach((p, i) => p.send({t: 'load', ap: ap(k * 13 + i), load: 'L' + k})); await wait(50) } }, 6000);
await watch('chat flood', async () => { for (let k = 0; k < 40; k++) { crowd.forEach((p, i) => { p.send({t: 'chat', x: 'line ' + k + ' of ' + i, k: 'all', n: 'c' + k + p.id}); p.send({t: 'pose', po: (k + i) % 15}) }); await wait(40) } });
/* past the server's own limits: straight into the page, a thousand lines */
await watch('flood past the server', () => Promise.all(Q.map(q => q.E(`for(let k=0;k<1000;k++){Net.rx({t:'chat',from:'${crowd[0]?.id}',code:LB.code,x:'flood '+k,k:'all',n:'f'+k});Net.rx({t:'pose',from:'${crowd[1]?.id}',code:LB.code,po:k%15});Net.rx({t:'who',from:'server',n:k,g:k})}0`))));
await gone();
const BAD = [null, 'x', 7, [], {}, {h: 1e9, b: -1e9, wi: 1 / 3}, {h: 'NaN', st: {}, f: [], hat: -5, hair: 999}, {st: 1e308, tc: -1e308, sk: '7', ol: 2.7}, {x: 'y'.repeat(9e4)}, {h: -1, b: 1, wi: 1, hair: 13, hat: 3, ol: 7, f: 9}];
await watch('broken and extreme looks', async () => { for (const [i, a] of BAD.entries()) await person(a, i == 3 ? 'W'.repeat(5000) : undefined); await wait(1500); for (const a of BAD) { crowd.forEach(p => p.send({t: 'load', ap: a, load: 'x'})); await wait(150) } }, 7000);
await gone();
await watch('people come and go while the ring is made', async () => { for (let k = 0; k < 4; k++) { await Promise.all(Q.map((q, i) => q.E(`lobSceneClear();lobSceneSync();0`))); await Promise.all(Array.from({length: 6}, (_, i) => person(ap(k * 7 + i + 40)))); await wait(120); for (const p of crowd.splice(0)) { p.send({t: 'bye'}); p.w.close() } await wait(200) } }, 5000);
await Promise.all(Array.from({length: 8}, (_, i) => person(ap(i + 90)))); await wait(5000);
await watch('the host changes settings quickly', async () => { await H.E(`editSettings();0`); await wait(500); await H.E(`{const B=[...$('hostOnly').querySelectorAll('button')].filter(b=>b.getClientRects().length&&!b.disabled&&!/leave|back|delete|remove/i.test(b.textContent+b.id));window.__B=B.length;let k=0;window.__bi=setInterval(()=>{const b=B[k++%B.length];if(b.isConnected&&!DLG.on)b.click();else if(DLG.on)dlgClose(true)},15)}0`); await wait(5000); await H.E(`clearInterval(__bi);if(DLG.on)dlgClose(true);SET.max=12;SET.fill=false;saveSet();0`); await H.E(`if(LB.stage)createLobbyNow();0`) }, 4000);
/* (the crowd first goes: a connection without a game cannot take over as host, as a page does when the host's link drops) */
await gone();
await watch('the link goes and comes back', async () => { for (let k = 0; k < 3; k++) { await Promise.all(Q.map(q => q.p.evaluate(() => __leak.sock.close()))); await wait(k ? 700 : 3000); await Promise.all(Q.map(q => q.until(`Net.kind=='online'`))) } }, 6000);
await Promise.all(Array.from({length: 8}, (_, i) => person(ap(i + 120)))); if (!await G.E(`LB.in`)) { console.log('   Bram is out of the lobby'); await G.E(`openPlay();joinCode('${code}');0`); await G.until(`LB.in&&!$('lobby').hidden`) }
/* another tab in front: no pictures, timers once a second; then this one again */
const hide = (q, on) => q.p.evaluate(on => { const L = __leak; if (on) { L.held = []; L.ra = window.requestAnimationFrame; window.requestAnimationFrame = f => { L.held.push(f); return -1 } } else { window.requestAnimationFrame = L.ra; for (const f of L.held.splice(0)) L.ra.call(window, f) } for (const [k, v] of [['hidden', on], ['visibilityState', on ? 'hidden' : 'visible']]) Object.defineProperty(document, k, {configurable: true, get: () => v}); document.dispatchEvent(new Event('visibilitychange')) }, on);
const away = f => async () => { await Promise.all(Q.map(q => hide(q, true))); for (let s = 0; s < HID; s += 2) { crowd.forEach((p, i) => { p.send({t: 'load', ap: ap(s + i), load: 'x'}); p.send({t: 'chat', x: 'away ' + s, k: 'all', n: 'a' + s + p.id}) }); await wait(2000) } await Promise.all(Q.map(q => hide(q, false))) };
await watch('in the background, the lobby', away(), 5000);
await watch('a night begins', async () => { await H.E(`SET.mon=2;SET.mk='o';SET.who='ai';SET.fill=true;startNight();0`); await Promise.all(Q.map(q => q.until(`G.phase=='cut'||G.phase=='play'`))) }, 6000);
if (await H.E(`G.phase!='menu'`)) { await Promise.all(Q.map(q => q.until(`(G.phase=='cut'&&(G.ct=CUTL),G.phase=='play')`)));
  await watch('in the background, the night', away(), 5000);
  await watch('five come late to a night', async () => { for (const p of crowd.splice(0)) { p.send({t: 'bye'}); p.w.close() } await wait(1000); await Promise.all(Array.from({length: 5}, (_, i) => person(ap(i + 60)))) }, 8000);
  await watch('the night: link lost', async () => { await G.p.evaluate(() => __leak.sock.close()); await wait(3000); await G.until(`Net.kind=='online'`) }, 6000) }
console.log('page errors:', [...new Set(S.errs)].slice(0, 12).join('\n') || 'none'); console.log('over a second:', JSON.stringify(sum.filter(s => s[2] > 1000))); await S.close(); process.exit(0);
