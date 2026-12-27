// Monster sleep at the start: random 30 s to 3 min, wakes early when a player comes close, and has only normal
// sight and no abilities until it wakes. Usage: node scripts/test-monster-sleep.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 3}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
/* ---------- the random wait and the setup choices ---------- */
ok(E('WAKE_RAND===-1&&WAKE_MIN===30&&WAKE_MAX===180&&WAKE_NEAR===5'), 'the random wait is 30 s to 3 min, and it wakes within 5 m');
ok(J('wakeTxt(WAKE_RAND)') === '1–3 min later', 'the setup calls it 1–3 min later');
ok(J('wakeChoices(0)').join() === '0,-1,30,60,120,180' && J('wakeChoices(120)').join() === '0,-1,30,60' && J('wakeChoices(300)').join() === '0,-1,30,60,120', 'the choices keep the half-night rule and add the random wait');
ok(E(`SET.wake==0 && WAKE_PICK.includes(-1) && setWake(SET)==0 && wakeTxt(0)=='At once'`), 'the setup offers 1–3 min, and At once is still the default');
ok(E(`(()=>{SET.wake=-1;const s=castNight().setup;return setWake(SET)==-1&&s.wake==-1&&wakeHold(s).wake>=30&&wakeHold(s).wake<=180})()`), 'choosing it gives a real wait between 30 s and 180 s');
const vals = J(`Array.from({length:120},(_,i)=>wakeDelay({wake:-1,len:1800,seed:'R'+i}))`);
ok(vals.every(v => v >= 30 && v <= 180) && Math.min(...vals) <= 40 && Math.max(...vals) >= 170 && new Set(vals).size > 40, 'many rounds: waits cover 30 s to 180 s (seen ' + Math.min(...vals) + ' to ' + Math.max(...vals) + ' s)');
ok(E(`wakeDelay({wake:-1,len:1800,seed:'same'})==wakeDelay({wake:-1,len:1800,seed:'same'})`), 'the same night seed gives the same wait on every page');
const short = J(`Array.from({length:120},(_,i)=>wakeDelay({wake:-1,len:120,seed:'S'+i}))`);
ok(short.every(v => v >= 30 && v <= 60), 'a two minute night: the random wait stays in its first half (30-60 s)');
ok(E(`wakeIn(WAKE_RAND,120)==WAKE_RAND && wakeIn(WAKE_RAND,0)==WAKE_RAND && wakeHold({wake:WAKE_RAND,seed:'hold',ents:[{mon:1}],len:1800}).wake>=30`), 'a night is held to the rule through the lobby and the start');
const nights = J(`(()=>{SET.mode='classic';SET.len=20;SET.wake=WAKE_RAND;const a=[];for(let i=0;i<30;i++){const r=castNight();a.push(wakeHold(r.setup).wake)}return a})()`);
const seeded = E(`wakeDelay({wake:WAKE_RAND,len:1200,seed:'aaaaaaaaaa'})`);
ok(nights.every(v => v >= 30 && v <= 180) && nights.every(v => v === seeded), 'real setups: every round gets its seeded random 30 s to 3 min wait (' + nights[0] + ' s here)');
/* ---------- asleep, timer wake, proximity wake ---------- */
E(`G.phase='menu';SET.mode='classic';SET.len=20;SET.wake=180;hostGame(1);startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}G.t=0;0`);
ok(E('monAsleep() && G.md.wk==0 && G.setup.wake==180'), 'the monster starts asleep with a 3 min wait');
ok(E(`(()=>{const m=monsters()[0];return m.pos.every(Number.isFinite)&&m.pos[1]>-50})()`), 'it is on the map at the start');
const p0 = J(`monsters()[0].pos`);
E(`for(let i=0;i<60;i++){T0+=.05;logic(.05)}0`);
const p1 = J(`monsters()[0].pos`);
ok(Math.hypot(p0[0] - p1[0], p0[2] - p1[2]) < .5 && E('monAsleep()'), 'asleep, it stays in place while players look around');
E(`(()=>{const m=monsters()[0],h=hunters()[0];h.pos=[m.pos[0]+6,terrainH(m.pos[0]+6,m.pos[2]),m.pos[2]];h.vel=[0,0,0];return 0})()`);
E(`for(let i=0;i<4;i++){T0+=.05;logic(.05)}0`);
ok(E('monAsleep() && G.md.wk==0'), 'a player 6 m away does not wake it (16 ft is the edge)');
E(`(()=>{const m=monsters()[0],h=hunters()[0];h.pos=[m.pos[0]+4,terrainH(m.pos[0]+4,m.pos[2]),m.pos[2]];h.vel=[0,0,0];return 0})()`);
E(`T0+=.05;logic(.05);0`);
ok(E('!monAsleep() && G.md.wk==1'), 'a player within 5 m (about 16 ft) wakes it early');
E(`G.phase='menu';SET.mode='classic';SET.len=20;SET.wake=WAKE_RAND;hostGame(1);startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}0`);
const w = E('G.setup.wake'); ok(w >= 30 && w <= 180, 'the random wait is put on the night: ' + w + ' s');
E(`G.t=G.setup.wake-.2; for(let i=0;i<6;i++){T0+=.05;logic(.05)}0`);
ok(E('!monAsleep() && G.md.wk==1'), 'when the timer ends, it wakes');
/* ---------- player monster: looking only, normal sight, no powers, early wake ---------- */
const mp = await bootNode({role: 'm', seed: 11, pre: `SET.mode='hunt';SET.len=20;SET.wake=180`}), M = mp.ev;
ok(M('G.me.mon && monAsleep() && G.md.wk==0'), 'a player is the monster: asleep at the start');
const r0 = JSON.parse(M('JSON.stringify({p:G.me.pos,y:G.me.look})'));
M(`G.t=40; G.inp={}; IN.d={fwd:1,run:1,act:1,jump:1,sight:1}; IN.yaw=${r0.y + .8}; CAMV.D=[Math.sin(IN.yaw),.1,Math.cos(IN.yaw)]; CAMV.pos=madd(add(G.me.pos,[0,2.9,0]),CAMV.D,-4);0`);
M(`for(let i=0;i<12;i++){T0+=.05;logic(.05)}0`);
const r1 = JSON.parse(M('JSON.stringify({p:G.me.pos,y:G.me.look,pow:G.me.pow,eye:G.me.eye,anim:!!G.me.anim,hk:G.md.hk,hw:G.me.hwN})'));
ok(Math.hypot(r0.p[0] - r1.p[0], r0.p[2] - r1.p[2]) < .05 && Math.abs(((r1.y - r0.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) > .3, 'asleep, the player can look around but cannot walk, jump or blow');
ok(r1.pow === 0 && r1.eye < .01 && !r1.anim, 'asleep: normal sight only (no night sight or heat vision) and no blow');
ok(r1.hk == null && r1.hw == null, 'asleep in a hunt: it does not howl');
M(`IN.d={}; (()=>{const m=monsters()[0],h=hunters()[0];h.pos=[m.pos[0]+4,terrainH(m.pos[0]+4,m.pos[2]),m.pos[2]];h.vel=[0,0,0]})();0`);
M(`for(let i=0;i<10;i++){T0+=.05;logic(.05)}0`);
ok(M('!monAsleep() && G.md.wk==1'), 'the player monster wakes when a hunter comes within 5 m');
ok(M('G.me.pow===0 && G.me.eye<.01'), 'once awake, its night sight still starts off');
M(`IN.e={q:1};0`); M(`for(let i=0;i<4;i++){T0+=.05;logic(.05)}0`);
ok(M('G.me.pow===1 && G.me.eye>.3'), 'pressing Night sight turns its night vision on');
await mp.close();
await g.close(); if (g.errs.length || mp.errs.length) fails++;
console.log(fails ? fails + ' failed' : 'monster sleep ok'); process.exit(fails ? 1 : 0);
