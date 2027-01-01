// The public game that moves on by the clock (src/js/55d-public.js, 94e-public.js), in Node without a browser: which
// game is on is the same sum everywhere, with variety; a game is started with the time it has left, never nearly over;
// after a game that ended early the next comes, never the same again; each mode ends at its time in its own way; nobody
// new comes into the last moments; whoever dies comes back, and once somebody is out it is soon over; the host casts it with
// its own woods; the setup you had comes back afterwards.
// Usage: node scripts/test-public-clock.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));

/* ---------- the rotation ---------- */
const N0 = Math.floor(Date.now() / 1000 / 900), L = J(`Array.from({length:500},(_,i)=>pubGame(${N0}+i))`), L2 = J(`Array.from({length:500},(_,i)=>pubGame(${N0}+i))`);
ok(JSON.stringify(L) == JSON.stringify(L2), 'the same games every time it is worked out');
for (const k of ['mode', 'map']) {
  ok(L.every((x, i) => !i || x[k] !== L[i - 1][k]), `never the same ${k} twice running`);
  const c = {}; for (const x of L) c[x[k]] = (c[x[k]] || 0) + 1; ok(Object.keys(c).length == 5 && Object.values(c).every(n => n > 90 && n < 110), `every ${k} as often as the others: ` + JSON.stringify(c));
}
ok(new Set(L.map(x => x.mode + x.map)).size == 25, 'every mode on every land in the end');
ok(L.every((x, i) => !L.slice(Math.max(0, i - 10), i).some(y => y.mode == x.mode && y.map == x.map)), 'never the same mode on the same land within ten games');
ok(new Set(L.map(x => x.wx)).size == 5 && new Set(L.map(x => x.mon)).size == 2 && new Set(L.map(x => x.tough)).size == 3, 'weather, the number of monsters and their strength change too');
console.log('     the next eight: ' + J(`Array.from({length:8},(_,i)=>pubTxt(pubGame(${N0}+i)))`).join(', '));

/* ---------- which one is started, and for how long ---------- */
const S = (t, k) => J(`pubStartAt(${t}${k == null ? '' : ',' + k})`), B = 900 * 1000;
ok(S(B).n == 1000 && S(B).len == 855, 'at the start of a quarter: that game, all of it');
ok(S(B + 300).n == 1000 && S(B + 300).len == 555, 'five minutes in: the same game, with what is left');
ok(S(B + 700).n == 1001 && S(B + 700).len == 855, 'nearly over and nobody in it: the next one is started');
ok(S(B + 200, 1000).n == 1001, 'it ended early: the next one, at once'); ok(S(B + 200, 1001).n == 1002, '  and the one after that');
ok(S(B + 890, 1000).n == 1001, 'it ended at its time: the clock\'s next one');
let k = 1000, bad = 0; for (let t = B; t < B + 90000;) { const q = S(t, k); if (q.n <= k || q.len < 300 || q.len > 855) bad++; k = q.n; t += 60 + (q.len * 7919 % 700) + 45 }
ok(!bad, 'a day of games of any length: always on to a later one, always five to fifteen minutes long');

/* ---------- in the night ---------- */
const night = (m, left = 600) => E(`(()=>{paused=false;G.phase='menu';LB.solo=false;hostGame(1);SET.max=6;if(!window.__c0)window.__c0=castNight;castNight=()=>{const r=window.__c0(),s=r.setup;s.mode='${m}';s.pub={n:1000,end:${left}};s.len=modeOf(s).own=='len'?${left}:0;s.last=1;s.goals=3;return r};startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}for(const m of monsters())m.ai=null;return G.phase})()`);
const run = s => E(`(()=>{for(let i=0;i<${s}*10&&!G.winner;i++){T0+=.1;for(const h of hunters())if(alive(h))h.life=100;logic(.1)}return G.winner||''})()`);
for (const [m, w] of [['classic', 'last'], ['hunt', 'time'], ['reach', 'lost'], ['night', 'dawn'], ['obj', 'lost']]) {
  night(m); ok(run(3) == '' && E('modeLateOK()'), `${m}: on, and people may come in (${E('modeClock()')})`);
  E(`G.t=pubEndT()-60`); ok(E('modeLateOK()'), '  and with a minute left'); E(`G.t=pubEndT()-30`); ok(!E('modeLateOK()') && run(1) == '', '  not in its last moments');
  E(`G.t=pubEndT()-1`); const r = run(3); ok(r == w, `  over at its time: ${E('riseHead(G.R)')} / ${E('riseLine(G.R)')} (${r})`);
}
/* unlimited lives, in every mode (owner message 293): dead, and back a few seconds later, again and again; everybody dead at once too */
for (const m of ['classic', 'night', 'obj', 'reach', 'hunt']) {
  night(m); let n = 0; for (let i = 0; i < 4; i++) { E(`killH(G.me,'claw')`); const w = run(3); if (w || E('alive(G.me)')) break; if (run(12) || !E('alive(G.me)')) break; n++ }
  ok(n == 4, `${m}: dead four times, back four times`); E(`for(const h of hunters())if(alive(h))killH(h,'claw')`); ok(run(2) == '' && !E('hunters().some(alive)') && run(14) == '' && E('hunters().every(alive)'), '  everybody dead at once: all of them come back');
  E(`G.t=pubEndT()-1`); run(3); const R = J('G.R.P.find(p=>p.id==G.me.id)'); ok(R.dn == 5 && !E('lived(G.R.P.find(p=>p.id==G.me.id))'), `  and the results say how often: ${R.dn}`);
}
for (const m of ['reach']) { night(m); E('escape(G.me)'); run(1); const l = E('pubLeft()'); ok(l > 100 && l <= 121, `${m}: somebody got out, the next game is ${Math.round(l)} s away`); E(`hunters().find(h=>h!==G.me).own='x1'`); ok(run(40) == '' , '  the others may still try'); ok(run(90) == 'esc', '  then it is over') }
night('reach', 90); E('escape(G.me)'); ok(run(1) == '' && E('pubEndT()') == 90, 'nearly over anyway: its end stays');

/* Objectives: nobody gets out of it, it is over when the living have every piece */
night('obj'); E(`for(let i=0;i<pcN();i++)modeDo(hunters()[i%2],{i});{const f=heliSite(pcAir().T[1]).f;G.md.hl={dp:1,k:'hover',t:G.t-9,T:60,i:1,i0:-1,rm:0,lv:[0,0,0,0,0],up:[],ab:[],q:[],n:0,rs:G.t-8,r:0,sn:0,a:[f[0],f[2]],va:[0,0],b:[f[0],f[2]],vb:[0,0],yb:0,last:G.t};for(const h of hunters())if(alive(h)&&pcLoad(h).length){h.pos=[f[0]+.7,f[1],f[2]];for(let k=0;k<80&&pcWhy(h,pcBox());k++)G.t+=.25;const x=interact(h);if(x&&x.bx)modeDo(h,x)}}`); ok(run(1) == 'set', 'obj: all the pieces are in the box: over at once, the next game begins'); 

/* ---------- the host casts it ---------- */
E(`castNight=window.__c0;G.phase='menu';SET.mode='obj';SET.name='Mine';hostGame(0);PB.off=0;0`);
const c = J(`(()=>{const n=pubStartAt(pubTime()).n;pubOn(n);LB.code='PUBX';const s=castNight().setup,g=pubGame(n);return{ok:s.mode==g.mode&&s.opt.map==g.map&&s.seed==g.seed&&s.pub.n==n,end:s.pub.end,len:s.len,own:modeOf(s).own||'',mon:s.ents.filter(e=>e.mon&&e.ai).length,ppl:s.ents.length,cfg:lobCfg()}})()`);
ok(c.ok && c.mon >= 1 && c.ppl == 8, 'cast as the clock says: ' + JSON.stringify([c.cfg.mode, c.cfg.map, c.end, c.ppl])); ok(c.end >= 300 && c.end <= 855 && (c.own == 'len' ? c.len == c.end : c.len == 0), 'with an end');
ok(c.cfg.pub == 1 && c.cfg.pn >= 0 && c.cfg.left > 0, 'and the lobby line says which one and how long: ' + c.cfg.pn + ', ' + c.cfg.left + ' s');
E('pubOff()'); ok(E(`SET.mode=='obj'&&SET.name=='Mine'&&!LB.pub`), 'your own setup comes back afterwards');
await g.close(); if (g.errs.length) fails++;
console.log(fails ? fails + ' failed' : 'public clock ok'); process.exit(fails ? 1 : 0);
