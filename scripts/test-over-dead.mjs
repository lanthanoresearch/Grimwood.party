// The AI monster and whoever it has struck down (50d-over-the-dead.js; owner message 360): it cannot tell the dead from the still.
// It stays from no time at all to far too long, does different things there, never one thing twice running, and always goes in
// the end; it goes on at the dead and walks off from the living; whoever moves or cries out has it back; the others can call it
// off; hit, it turns on whoever did it; nobody left, and the night ends as before. In Node, no browser.
//   node scripts/test-over-dead.mjs part=stay hard=0..3 [n=24] [log]    many deaths, one difficulty: about a minute each
//   node scripts/test-over-dead.mjs part=still|wits|end|line|places|tells|hands   the rest, each on its own
import {nodeNight, nodeSim} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d }, LOG = process.argv.includes('log');
const PART = arg('part', 'stay'), HARD = +arg('hard', 1), SEED = +arg('seed', 11), NAME = ['Easy', 'Normal', 'Hard', 'Brutal'];
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const pct = (L, p) => { const s = [...L].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0 };
/* one scene: it stands before somebody and strikes. o.life: what they have left before the blow; o.far: how far off the others are;
   o.each: run every step; o.max: how long to look. Written down: how long it was at it, every change of what it does */
const SCENE = `globalThis.HEARD=[];{const f=emit;emit=(t,d)=>{if(t=='snd'&&d&&/growl|roar|mbreath|sniff|clicks/.test(d.n))HEARD.push(d.n);return f(t,d)}}globalThis.M=()=>monsters()[0];globalThis.V=()=>hunters()[0];globalThis.put=(e,x,z)=>{e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0]};
globalThis.B0=[...hunters()[0].pos];{let bs=1e9,o=[...B0];for(let i=0;i<400;i++){const x=o[0]+(i%20-10)*8,z=o[2]+(floor(i/20)-10)*8;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<8)c++});const s=c+3*(abs(terrainH(x+4,z)-terrainH(x-4,z))+abs(terrainH(x,z+4)-terrainH(x,z-4)))+(propHit([x,terrainH(x,z)+1,z],4)?20:0)+(structAt(x,z)?20:0)+(worldAvoid(x,z)?20:0);if(s<bs){bs=s;B0=[x,0,z]}}}
globalThis.scene=(o={})=>{const m=M(),H=hunters(),h=H[0];G.winner=null;G.t=o.t||300;G.setup.opt.hard=o.hard??1;Object.assign(m,{state:'ok',anim:null,vic:null,life:m.maxLife,cd:0,hitT:-99,lastBy:null,ate:0,ai:mkMonAI(0)});m.ai.mode='strike';m.ai.rest=0;
 H.forEach((q,j)=>{put(q,B0[0]+(j?sin(j*2)*(o.far||160):0),B0[2]+(j?cos(j*2)*(o.far||160):0));Object.assign(q,{state:'ok',st:0,kst:0,life:100,lft:null,limb:[1,1,1,1],cut:[0,0,0,0],wound:[0,0,0,0],headless:0,torn:null,maul:null,deadT:0,frozen:0,anH:0,an:null,by:null,muB:0,muF:0,hurtT:-99,loudT:-99,lastMon:null,ai:null,prone:false,grabT:0});q.rig.rag=null;if(q.lt)q.lt.lit=0});
 put(m,B0[0]+1.7,B0[2]);m.yaw=m.look=-PI/2;if(rimDist(B0[0],B0[2])>-6){const k=1-1.7/hypot(B0[0],B0[2]);put(m,B0[0]*k,B0[2]*k);m.yaw=m.look=atan2(B0[0],B0[2])}for(let q=0;q<6;q++){T0+=.05;logic(.05)}
 if(o.kill){h.lastMon=m.id;h.hurtT=G.t;killH(h,'claw')}else{h.life=o.life??5;h.spT=G.t+(o.life?-1:99);monHitH(m,h,o.dmg||40,[-1,0,0],1,'claw',add(h.pos,[0,1,0]))}m.ate=G.t;m.ai.tg=h.id;
 const t0=G.t,L=[],S=[];let pa=null,was=null,out=0,stay=null;G.ev=[];
 while(G.t-t0<(o.max||110)&&out<(o.after||2)){T0+=.05;G.winner=null;if(o.each)o.each(m,h,G.t-t0,H);logic(.05);G.winner=null;const A=m.ai,q=A.mu;if(q&&was!==q.act+q.n){was=q.act+q.n;if(q.act)L.push([+(G.t-t0).toFixed(1),q.act])}
  if(m.anim&&m.anim!==pa&&q)S.push(m.anim.n);pa=m.anim;for(const n of HEARD)if(q)S.push('~'+n);HEARD.length=0;G.ev=[];
  if(q)out=0,stay=null;else if(m.state=='ok'){if(stay==null)stay=G.t-t0;out+=.05}}
 const c=bodyMid(h);return {stay:+(stay??G.t-t0).toFixed(1),L,S,moved:+dist2(c,B0).toFixed(1),maul:h.maul?Object.keys(h.maul).filter(k=>k!='dir'):[],limbs:h.limb.reduce((a,b)=>a+b,0),head:h.headless|0,st:h.state,life:Math.round(h.life),mode:m.ai.mode,tg:m.ai.tg,note:(m.ai.mum||[]).length,lft:h.lft&&h.lft.go||0}};0`;
const night = (n = 4, mode = 'classic', role = 'h') => { const N = nodeNight({role, seed: SEED, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${SEED})};SET.max=${n};SET.mon=1;SET.fill=true;SET.mode='${mode}';SET.opt.hard=${HARD}`}); N.E(`{let s=${SEED}*7919+${HARD}*131+1;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}0`); N.E(SCENE); N.J = s => JSON.parse(N.E(`JSON.stringify(${s})`)); return N };

if (PART == 'stay') {
  const N = night(2), n = +arg('n', 24), R = [];
  for (let i = 0; i < n; i++) { const r = N.J(`scene({hard:${HARD},t:${200 + i * 17}})`); R.push(r); if (LOG) console.log(String(r.stay).padStart(5), 's ', r.L.map(a => a.join(' ')).join(' | '), ' [' + r.S.join(' ') + ']') }
  const st = R.map(r => r.stay), acts = {}; for (const r of R) for (const [, a] of r.L) acts[a] = (acts[a] || 0) + 1;
  const did = {}; for (const r of R) for (const a of r.S) did[a] = (did[a] || 0) + 1;
  console.log(`     ${NAME[HARD]}, ${n} deaths: it stayed ${[.1, .25, .5, .75, .9, 1].map(p => pct(st, p).toFixed(0)).join(' / ')} s (10, 25, 50, 75, 90 in a hundred, the longest); gone within 2.5 s ${st.filter(t => t < 2.5).length}, over 30 s ${st.filter(t => t > 30).length}`);
  console.log('     what it did: ' + Object.entries(acts).sort((a, b) => b[1] - a[1]).map(a => a.join(' ')).join(', ') + '; to be seen and heard: ' + Object.entries(did).sort((a, b) => b[1] - a[1]).map(a => a.join(' ')).join(', '));
  console.log(`     bodies it struck again: ${R.filter(r => r.maul.length).length}, pulled or thrown more than 3 m: ${R.filter(r => r.moved > 3).length}, limbs lost: ${R.filter(r => r.limbs < 4).length}; means to look again: ${R.filter(r => r.note).length}`);
  ok(st.some(t => t < 3) && pct(st, .9) > [22, 18, 10, 4.5][HARD], 'sometimes off at once, sometimes far too long');
  ok(Math.max(...st) <= [122, 104, 68, 40][HARD], 'and never without end');
  const lg = st.filter(t => t >= 2.5); ok(new Set(lg).size > lg.length * .6, 'no two alike as a rule');
  ok(R.every(r => r.L.every((a, i) => !i || a[1] != r.L[i - 1][1])), 'never the same thing twice running');
  ok(R.every(r => r.L.every((a, i) => (r.L[i + 1] ? r.L[i + 1][0] : r.stay) - a[0] < 24)), 'never at one thing without end');
  ok(new Set(R.filter(r => r.L.length > 2).map(r => r.L.slice(0, 3).map(a => a[1]).join())).size > R.filter(r => r.L.length > 2).length * .6, 'no order it keeps to');
  if (HARD < 3) ok(Object.keys(acts).length >= 8, 'and plenty of things to do (' + Object.keys(acts).length + ')');
  ok(R.every(r => !r.head), 'it never takes the head off a body');
}
if (PART == 'still') {
  const N = night(2);
  /* struck down with half a life left, and not to be spared: whether they lie still or crawl is all the difference */
  const run = (hard, still, n = 10) => { const o = {killed: 0, fooled: 0, spared: 0, st: []}; for (let i = 0; i < n; i++) {
    const r = N.J(`(()=>{let fool=0;const r=scene({hard:${hard},t:${200 + i * 13},life:92,dmg:60,max:11,after:4,each:(m,h,t)=>{if(alive(h)){if(h.state=='ok'&&!h.prone||h.state=='down'||h.state=='crawl'){h.state=h.state=='ok'?'crawl':h.state;if(!(h.lft&&h.lft.bel))h.lft={go:0,t:G.t+99}}h.wound=[0,0,0,0];if(${still ? 1 : 0}){h.stT=99;h.scrAt=0;if(h.ai&&t>.5){h.ai.husN=h.ai.hus=G.t+9}}else if(t>1){h.vel[0]=.9;h.pos[0]+=.045;if(random()<.02)h.loudT=G.t}}if(m.ai.mu&&alive(h))fool=1}});return {...r,fool}})()`);
    if (r.st == 'dead') o.killed++; if (r.fool) o.fooled++; if (r.st != 'dead' && r.fool) o.spared++; o.st.push(r.st[0] + r.stay) } return o };
  const a = run(1, 1), b = run(1, 0, 6), c = run(3, 1, 8); if (LOG) console.log(a, b, c);
  console.log(`     lying still (Normal): it stopped to look at ${a.fooled} of 10, ${a.killed} killed all the same, ${a.spared} it let be; crawling on and crying: ${b.fooled}, ${b.killed}, ${b.spared} of 6; lying still on Brutal: ${c.fooled}, ${c.killed}, ${c.spared} of 8`);
  /* taken for dead, with a third of a life left, lying still: gone from them, or going on at them till they are */
  const f = N.J(`(()=>{let n=0,k=0,L=[];for(let i=0;i<16;i++){const r=scene({t:300+i*21,life:92,dmg:1,max:26,after:.3,each:(m,h,t)=>{if(!alive(h))return;const A=m.ai;h.wound=[0,0,0,0];h.loudT=-99;h.vel=[0,0,0];h.stT=99;h.scrAt=0;if(h.ai)h.ai.husN=h.ai.hus=G.t+9;if(t<.1){h.life=32;h.state='crawl';h.lft={go:0,t:G.t+99};A.mode='over';mullStart(m,A,h,0,0)}}});if(r.st=='dead')k++;else n++;L.push(r.st[0]+r.stay)}return [n,k,L]})()`);
  console.log(`     taken for dead 16 times: ${f[0]} it left alive, ${f[1]} it killed all the same (${f[2].join(' ')})`);
  ok(a.fooled > 0 && a.fooled < 10, 'whoever lies still is sometimes taken for dead and sometimes not'); ok(f[0] > 1 && f[1] > 1, 'and then it goes from them alive, or goes on at them');
  /* it stands over somebody alive it takes for dead, and would for a while yet: how soon it is at them again */
  const back = still => N.J(`(()=>{const R=[];for(let i=0;i<12;i++){let t1=null;scene({t:${still ? 300 : 500}+i*9,life:92,dmg:1,max:9,after:99,each:(m,h,t)=>{const A=m.ai;h.life=90;h.wound=[0,0,0,0];h.state='crawl';if(t<.1){h.lft={go:0,t:G.t+99};A.mode='over';mullStart(m,A,h,0,0)}if(A.mu){A.mu.end=G.t+30;A.mu.hits=0;if(A.mu.act=='hit')A.mu.act=''}else if(t1==null&&t>.3)t1=+t.toFixed(1);if(${still ? 1 : 0}){h.loudT=-99;h.vel=[0,0,0];h.stT=99;h.scrAt=0;if(h.ai){h.ai.husN=h.ai.hus=G.t+9}}else if(t>1){h.vel[0]=.9;h.pos[0]+=.045;if(random()<.02)h.loudT=G.t}}});R.push(t1)}return R})()`);
  const s1 = back(true), s2 = back(false), nn = L => L.filter(t => t != null).length; console.log(`     over somebody alive for 9 s: lying still it knew after ${s1.map(t => t ?? 'no').join(' ')} s; crawling and crying ${s2.map(t => t ?? 'no').join(' ')} s`);
  const soon = L => L.filter(t => t != null && t < 2.5).length; ok(nn(s2) >= 8 && nn(s1) < nn(s2) - 2 && soon(s1) < soon(s2) / 2, 'whoever moves and cries out has it back sooner'); ok(c.fooled / 8 <= a.fooled / 10 + .2 /* few cases: chance */, 'on Brutal it is not fooled oftener');
  /* the living and the dead are the same to it: how long it stays and what it does do not say which. (No fault of chance: many starts, no steps) */
  const len = J => N.J(`(()=>{const L=[];for(let i=0;i<4000;i++){G.setup.opt.hard=1;const m=M(),h=V();h.state='${J}';h.how=h.lastHow='claw';m.hitT=-99;G.t=300;m.ai.mum=[];mullStart(m,m.ai,h,0,0);L.push(m.ai.mu.end-G.t)}L.sort((a,b)=>a-b);m=0;return [L[400],L[2000],L[3600]]})()`.replace('m=0;', ''));
  const d1 = len('dead'), d2 = len('down'); ok(d1.every((v, i) => Math.abs(v - d2[i]) < v * .2 + .3), `it means to stay just as long over the living: ${d1.map(v => v.toFixed(1)).join(' / ')} and ${d2.map(v => v.toFixed(1)).join(' / ')} s`);
  ok(!/alive\(|\.state == 'dead'/.test(N.E(`mullStart.toString()+mullPick.toString()+mullAct.toString()+mullCall.toString()`)), 'nothing that chooses for it asks whether they live');
  /* a death it had no hand in, or that comes long after: it does nothing about it */
  const el = N.J(`(()=>{let n=0;for(let i=0;i<12;i++){const r=scene({life:95,dmg:1,max:.1});const m=M(),h=V(),A=m.ai;h.state='down';h.lastMon=m.id;h.hurtT=G.t-20;h.lft={go:1,t:G.t+99};A.mu=null;put(m,B0[0]+14,B0[2]);A.mode='prowl';A.tg=null;for(let j=0;j<10;j++){T0+=.05;logic(.05)}const a=A.mode;killH(h,'bled');for(let j=0;j<40;j++){T0+=.05;G.winner=null;logic(.05);if(A.mu)n++}}return n})()`);
  ok(el === 0, 'somebody bleeding to death a way off tells it nothing');
}
if (PART == 'wits') {
  const N = night(3), many = (n, o) => N.J(`(()=>{const R=[];for(let i=0;i<${n};i++){const m=M();R.push((()=>{let t1=null;const o=${o};const r=scene({...o,t:300+i*9,each:(m,h,t,H)=>{if(m.ai.mu&&t<4)m.ai.mu.end=G.t+60;o.each(m,h,t,H);if(t>4&&t1==null&&!m.ai.mu)t1=t-4}});return {...r,t1}})())}return R})()`);
  const hit = many(8, `{max:9,far:12,hard:i%4,each:(m,h,t,H)=>{const o=H[1];if(t<4){o._w=0;put(o,B0[0]+160,B0[2]);return}if(!o._w||o._w>t){put(o,B0[0]-9,B0[2]+3);o._w=t;hurtMon(m,30,o,'revolver')}}}`);
  if (LOG) console.log(hit.map(r => [r.t1, r.mode, r.tg])); ok(hit.every(r => r.t1 != null && r.t1 < .6), 'shot, it leaves them that instant (' + hit.map(r => r.t1 == null ? '-' : r.t1.toFixed(1)).join(' ') + ' s)');
  const near = d => many(9, `{max:14,hard:1,each:(m,h,t,H)=>{const o=H[1];if(t<4){put(o,B0[0]+160,B0[2]);return}const a=(t-4)*4/${d};put(o,B0[0]+sin(a)*${d},B0[2]+cos(a)*${d});o.vel=[cos(a)*5,0,-sin(a)*5];if(m.ai.mu)m.ai.mu.end=G.t+30}}`);
  const a = near(9), b = near(30), f = L => L.map(r => r.t1 == null ? 'no' : r.t1.toFixed(1)).join(' '), md = L => pct(L.map(r => r.t1 == null ? 99 : r.t1), .5);
  console.log(`     somebody running about 9 m off calls it away after ${f(a)} s; 30 m off: ${f(b)} s`);
  ok(a.filter(r => r.t1 != null).length >= 7 && md(a) < md(b), 'somebody running close by gets it off them, mostly; far off, less so'); ok(new Set(a.map(r => Math.round((r.t1 ?? 99) * 2))).size > 3, 'not always at once, not always the same');
  const cry = many(12, `{max:19,hard:1,each:(m,h,t,H)=>{const o=H[1];if(m.ai.mu)m.ai.mu.end=G.t+30;put(o,B0[0]+40,B0[2]);if(t>4&&t%4<.06){o.loudT=G.t;o.loudR=90}}}`);
  console.log(`     screams 40 m off: away after ${f(cry)} s; looked up in ${cry.filter(r => r.L.some(a => a[1] == 'look')).length} of 12`); ok(cry.some(r => r.t1 != null) && cry.some(r => r.t1 == null || r.t1 > 4), 'a scream may fetch it, or only make it look up');
}
if (PART == 'end') {
  /* a mode where the dead come back: the body goes from under it, whoever comes back is somebody else to it */
  const N = night(3), L = N.J(`(()=>{const R=[];for(let i=0;i<8;i++){scene({max:1.2});const m=M(),h=V();if(!m.ai.mu)mullStart(m,m.ai,h,0,0);m.ai.mu.end=G.t+60;if(i%2){m.anim={n:'hang',t:0,len:3,k:1,vid:h.id}}for(let j=0;j<16;j++){T0+=.05;G.winner=null;logic(.05)}const e=mkLate({id:h.id,name:h.name,ap:h.ap},[B0[0]+70,terrainH(B0[0]+70,B0[2]),B0[2]],0);replaceEnt(h,e);let t=0,held=0;while(t<12&&m.ai.mu){T0+=.05;G.winner=null;logic(.05);t+=.05;if(e.anH||e.state!='ok')held++}R.push([+t.toFixed(1),held,e.state,G.ents.includes(h)?1:0])}return R})()`);
  console.log('     ', JSON.stringify(L)); ok(L.every(a => a[0] < 11 && !a[1] && a[2] == 'ok'), 'the body gone from under it, it looks about and leaves; whoever came back is not dragged into it');
  /* a monster somebody plays, and people played by the AI: nothing of this */
  ok(N.J(`(()=>{const m=M();killH(V(),'claw');m.ai=null;return canStrike(m,V())===!!bodyThere(V())})()`) && N.J(`(()=>{const h=hunters()[1];h.ai={};return !!canStrike(h,V())})()`) === false, 'a monster played by somebody does as it likes, AI people leave the dead alone');
  /* (last: after it the night stands still) the last one alive falls: the night is over at once, as ever, with it still busy there */
  const r = N.J(`(()=>{scene({max:.1});const m=M(),H=hunters();put(H[1],B0[0]+1.6,B0[2]);put(m,B0[0],B0[2]);G.winner=null;m.ai.mu=null;m.ai.mode='strike';H[1].life=1;H[1].spT=G.t+99;monHitH(m,H[1],60,[1,0,0],1,'claw',add(H[1].pos,[0,1,0]));let t=0,busy=0,seen=0;while(t<12){T0+=.05;logic(.05);t+=.05;if(G.winner&&!seen)seen=t;if(m.ai.mu)busy+=.05}return {w:G.winner,seen,busy,nan:m.pos.some(v=>v!==v),st:H[1].state}})()`);
  console.log('     ', JSON.stringify(r)); ok(r.st == 'dead' && r.w && r.seen < 1.5, 'nobody left: the night ends as it did'); ok(!r.nan, 'and it goes on being somewhere');
}
if (PART == 'places') {
  /* somebody dies by deep water, by the edge of the world, by a house, in a wood, on a slope: it never falls in or over, the body is not flung about, and it gets away from there */
  const N = night(2); const P = N.J(`(()=>{const o=B0,R={water:[],rim:[],house:[],trees:[],slope:[]};for(let a=.3;a<6;a+=2){let r=100;while(rimDist(sin(a)*r,cos(a)*r)<-2.2)r+=.5;R.rim.push([sin(a)*r,cos(a)*r])}const ok=(k,x,z)=>{if(R[k].length<3&&!R[k].some(q=>hypot(q[0]-x,q[1]-z)<30))R[k].push([x,z])};
    for(let i=0;i<60000&&Object.values(R).some(l=>l.length<3);i++){const a=i*2.39996,r=5+sqrt(i)*4.2,x=sin(a)*r,z=cos(a)*r;if(rimDist(x,z)>-12||waterAt(x,z)!=null||worldAvoid(x,z)||rimOver([x,0,z]))continue;
      const W=[[3,0],[-3,0],[0,3],[0,-3]].filter(([u,v])=>waterAt(x+u,z+v)!=null&&waterAt(x+u,z+v)-terrainH(x+u,z+v)>1.2);if(W.length)ok('water',x,z);
      if(!structAt(x,z)&&[[2.6,0],[-2.6,0],[0,2.6],[0,-2.6]].some(([u,v])=>structAt(x+u,z+v)))ok('house',x,z);let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<4.5)c++});if(c>4)ok('trees',x,z);const g=hypot(terrainH(x+2,z)-terrainH(x-2,z),terrainH(x,z+2)-terrainH(x,z-2))/4;if(g>.55&&g<.9)ok('slope',x,z)}return R})()`);
  const ONLY = arg('only', ''); for (const k in P) { if (ONLY && k != ONLY) continue; const R = N.J(`${JSON.stringify(P[k])}.flatMap((q,j)=>[0,1].map(u=>{B0=[q[0],0,q[1]];let fast=0,swim=0,over=0,pb=null,far=0,fall=0;const r=scene({kill:1,t:260+j*31+u*7,hard:1,max:60,after:16,each:(m,h,t)=>{if(m.ai.mu&&t<9&&m.ai.mu.end<G.t+3)m.ai.mu.end=G.t+9;if(m.ai.mu&&t>38&&m.ai.mu.end>G.t)m.ai.mu.end=G.t;const c=bodyMid(h);if(pb&&t>2.5&&!rimOver(c))fast=max(fast,dist(c,pb)/.05);pb=[...c];if(m.wsw)swim+=.05;if(rimOver(m.pos))over+=.05;if(!m.ai.mu)far=max(far,dist2(c,m.pos));if(c.some(v=>v!==v)||m.pos.some(v=>v!==v))fall=1}});return [r.stay,+fast.toFixed(1),+swim.toFixed(1),+over.toFixed(1),+far.toFixed(0),r.moved,fall,r.L.map(a=>a[1]).join('+')]}))`);
    console.log(`     ${k}, ${P[k].length} places: ` + R.map(r => r.slice(0, 6).join('/')).join('  ') + ' (stayed s / body at most m a s / swam s / over the edge s / then how far off m / body moved m)'); if (LOG) R.forEach(r => console.log('        ', r[7]));
    ok(R.length && R.every(r => !r[6] && !r[3]), k + ': never over the edge'); ok(R.every(r => r[1] < 9), k + ': the body is not flung about'); ok(R.every(r => r[4] > 7), k + ': and it gets away from there'); }
}
if (PART == 'hands') {
  /* a body in its hands, taken hold of from all sides, lying on its face or its back: it hangs, is driven down with the hands, is pulled along; its legs never go over the top, and nothing flings it when it is let go */
  const N = night(2);
  for (const [n, k, len] of [['shake', 1, 4], ['slam', 2, 4.2], ['drag', 0, 4]]) { const an = n == 'drag' ? n : 'hang';
    const R = N.J(`[0,1,2,3,4,5,6,7].map(q=>{scene({max:.1,t:300+q*37,life:100,dmg:.1});const m=M(),h=V(),st=()=>{T0+=1/30;G.winner=null;logic(1/30)};m.ai=null;m.anim=null;h.state='ok';h.fallK=null;h.vel=[sin(h.yaw)*(q%2?2:-2),0,cos(h.yaw)*(q%2?2:-2)];killH(h,'claw',q%2?1:-1);for(let i=0;i<110;i++)st();
      const c=bodyMid(h),a=q*TAU/8;put(m,c[0]+sin(a)*1.35,c[2]+cos(a)*1.35);for(let i=0;i<20;i++){m.yaw=m.look=atan2(c[0]-m.pos[0],c[2]-m.pos[2]);st()}
      let b='anL',bd=9;for(const j of ['anL','anR']){const e=dist2(h.rig.w[j],m.pos);if(e<bd){bd=e;b=j}}m.anim={n:'${an}',t:0,len:${len},k:${k},vid:h.id,pt:b};
      let up=-9,gap=0,sp=0,sd=0,pp=null;for(let i=0;i<${Math.round((len + 1) * 30)};i++){st();const W=h.rig.w,H=m.rig.w,A=m.anim;if(i>60)up=max(up,min(W.anL[1],W.anR[1])-W.che[1]);if(h.anH&&A&&A.t>1&&A.t<A.len-.5)gap=max(gap,dist('${an}'=='drag'?H.haR:mix3(H.haL,H.haR,.5),W['${an}'=='drag'?b:'che']));if(pp&&i>32&&!h.anH)sp=max(sp,dist(pp,W.pel)*30);if(pp&&A&&h.anH&&A.t>A.len-.8)sd=max(sd,dist2(pp,W.pel)*30);pp=[...W.pel]}return [+up.toFixed(1),+gap.toFixed(2),+sp.toFixed(1),+sd.toFixed(1)]})`);
    console.log(`     ${n}: (both feet over the chest by at most m / hands to body m / fastest once let go m a s / fastest to a side with the hands as they come down m a s) ` + R.map(r => r.join('/')).join('  '));
    ok(R.every(r => r[0] < .45), n + ': never feet up'); ok(R.every(r => r[1] < (n == 'shake' ? .4 : .75)), n + ': in its hands'); ok(R.every(r => r[2] < 7.5), n + ': let go, it only falls');
    if (n == 'slam') ok(R.every(r => r[3] < 5), n + ': down into the ground, whichever way it faces, not off to a side'); }
}
if (PART == 'tells') {
  const N = night(3);
  /* one it left, who bleeds to death near by while it goes: it must not turn round, whatever it did to them before */
  const a = N.J(`(()=>{let n=0;for(let i=0;i<16;i++){scene({life:95,dmg:1,max:.1,t:300+i*9});const m=M(),h=V(),A=m.ai;h.state='down';h.lastMon=m.id;h.by=m.id;h.hurtT=G.t-1;h.lft={go:1,t:G.t+99};A.mu=null;put(m,B0[0]+9,B0[2]);A.mode='flee';A.pt=null;A.fa=PI/2;A.tg=hunters()[1].id;for(let j=0;j<8;j++){T0+=.05;logic(.05)}killH(h,'bled');for(let j=0;j<30;j++){T0+=.05;G.winner=null;logic(.05);if(A.mu){n++;break}}}return n})()`);
  ok(a === 0, `one it let go of who bleeds to death close by: it does not turn round (${a} of 16)`);
  /* taken for dead, and then they do die while it stands there: what it had in mind stays as it was */
  const b = N.J(`(()=>{let n=0;for(let i=0;i<16;i++){scene({life:95,dmg:1,max:.1,t:300+i*9});const m=M(),h=V(),A=m.ai;h.state='down';h.lastMon=m.id;h.hurtT=G.t-3;h.lft={go:0,t:G.t+99};A.mode='over';mullStart(m,A,h,0,0);A.mu.end=G.t+20;const V0=A.mu,e0=V0.end;for(let j=0;j<4;j++){T0+=.05;h.loudT=-99;h.vel=[0,0,0];logic(.05)}if(A.mu!==V0)continue;killH(h,'bled');for(let j=0;j<20;j++){T0+=.05;G.winner=null;logic(.05)}if(A.mu!==V0||V0.end!==e0)n++}return n})()`);
  ok(b === 0, `they die under it: it goes on as it was (${b} of 16 changed its mind)`);
  /* a push looks and sounds the same on the living and the dead. (Nobody steers the monster meanwhile: it seizes them now and then, before the push) */
  const c = N.J(`[0,1].map(d=>{let n=0;for(let i=0;i<8;i++){scene({life:95,dmg:1,max:.1,t:300+i*9});const m=M(),h=V();Object.assign(m,{ai:null,anim:null,state:'ok',vic:null});if(h.state=='held')Object.assign(h,{state:'ok',by:null});if(d)killH(h,'claw');else fall(h,'hit');for(let j=0;j<40;j++){T0+=.05;G.winner=null;put(m,h.pos[0]+9,h.pos[2]);logic(.05)}const c=bodyMid(h);put(m,c[0]+1.4,c[2]);m.yaw=m.look=-PI/2;if(!d&&h.state!='down')setState(h,'down');G.ev=[];m.anim={n:'paw',t:0,len:1.2,vid:h.id,arm:1,k:1};let r=0;const E=[];const f=emit;emit=(t,o)=>{if(t=='bhit')r=1;return f(t,o)};for(let j=0;j<20;j++){T0+=.05;G.winner=null;logic(.05)}emit=f;n+=r}return n})`);
  ok(c[0] >= 7 && c[1] >= 7, `a push of its hand moves the living and the dead alike (${c.join(' and ')} of 8)`);
  /* no mode of that kind left behind when something else took it off them (water, a fall) */
  const d = N.J(`(()=>{let n=0;for(let i=0;i<6;i++){scene({kill:1,max:1,t:300+i*9});const m=M(),A=m.ai;if(!A.mu)mullStart(m,A,V(),0,0);if(i%2){m.wsw=1;m.ground=false}else A.mu=null;const I={mx:0,mz:0};A.tk=1;monAI(m,A,I,.05);if(A.mode=='over'||A.mu)n++;m.wsw=0;m.ground=true}return n})()`);
  ok(d === 0, 'taken off them by something else, it is not left with nothing to do');
}
if (PART == 'line') {
  /* a guest sees the same: the monster at the same thing, and the body in its hands and where it is let go */
  const o = {seed: 'OVL', land: 1, ai: 1, monsters: 1, hunters: 3, rand: +arg('rand', 7)}, H = nodeSim(o), C = nodeSim(o); H.ev(SCENE); C.ev(`globalThis.M=()=>monsters()[0];globalThis.V=()=>hunters()[0];0`);
  H.ev(`G.setup.solo=false;globalThis.__sent=[];globalThis.__evs=[];Net.send=(t,d)=>{if(t=='s')__sent.push(JSON.stringify(d))};NSY.full=1;G.ents.find(e=>e.id==2).own='r2';0`);
  C.ev(`G.setup.solo=false;LB.host=false;G.host=0;Net.id='r2';Net.send=()=>{};G.me=G.ents.find(e=>e.id==2);for(const e of G.ents)e.ai=null;nsReset();globalThis.__now=0;performance.now=()=>__now*1000;0`);
  let T = 0; const rows = [], Q = [];
  const step = (dt = .033) => { T += dt; H.ev(`__frame(${dt},{});G.winner=null;grips();0`); H.ev(`for(const e of G.ents)e.rig.update(e,${dt},surf);nsSend(${dt});0`); for (const s of H.json('__sent.splice(0)')) Q.push([T + .06, s]);
    C.ev(`__now=${T};0`); while (Q.length && Q[0][0] <= T) C.ev(`nsRecv(${Q.shift()[1]});0`); C.ev(`T0+=${dt};nsFrame(${dt},null);grips();for(const e of G.ents){if(e.ap)e.fat=e.ap.b;e.rig.update(e,${dt},surf)}0`) };
  H.ev(`{const m=M(),h=V();hunters().forEach((q,j)=>{q.ai=null;put(q,B0[0]+(j?90+j*4:0),B0[2])});put(m,B0[0]+1.6,B0[2]);m.yaw=m.look=-PI/2;m.ai=null}0`); for (let i = 0; i < 20; i++) step(); H.ev(`killH(V(),'claw');0`); for (let i = 0; i < 90; i++) step();
  for (const a of [`{n:'hang',len:3.6,k:1}`, `{n:'hang',len:4.2,k:2}`, `{n:'drag',len:3.4,pt:'anL'}`, `{n:'paw',len:1.2,arm:1,k:1}`]) {
    H.ev(`{const m=M(),h=V(),c=bodyMid(h);put(m,c[0]+1.3,c[2]);m.yaw=m.look=-PI/2;m.anim=null}0`); for (let i = 0; i < 8; i++) step(); H.ev(`M().anim={t:0,vid:V().id,...${a}};0`);
    let seen = 0, up = 0, gap = 0, k = 0; for (let i = 0; i < 175; i++) { step(); const s = C.json(`(()=>{const m=M(),h=V(),W=m.rig.w;return [m.anim?m.anim.n:'',h.anH?1:0,h.anH&&m.anim&&m.anim.t>1.7&&m.anim.t<m.anim.len-.9?dist(m.anim.n=='drag'?W.haR:mix3(W.haL,W.haR,.5),h.rig.w[m.anim.n=='drag'?m.anim.pt:'che']):0,bodyMid(h)[1]-terrainH(bodyMid(h)[0],bodyMid(h)[2])]})()`); if (s[0]) seen++; if (s[1]) k++; gap = Math.max(gap, s[2]); up = Math.max(up, s[3]) }
    /* (a moment longer, till it has come to rest and the guest's has gone where it lies) */
    const off = () => { const d = H.json('bodyMid(V())'), e = C.json('bodyMid(V())'); return Math.hypot(d[0] - e[0], d[2] - e[2]) }; let w = 0; while (off() > .05 && w < 150) { step(); w++ }
    rows.push([a.slice(4, 8), seen, k, +gap.toFixed(2), +up.toFixed(2), +off().toFixed(2), +(w * .033).toFixed(1)]);
  }
  console.log('      (what, steps the guest saw it, steps the body hung there, hands to body, how high, bodies apart at the end, how much longer that took s)', JSON.stringify(rows));
  ok(rows.every(r => r[1] > 20), 'a guest sees each of them'); ok(rows.slice(0, 3).every(r => r[2] > 25 && r[3] < .4), 'with the body in its hands'); ok(rows.every(r => r[5] < .05), 'and it lies in the same place on both pages, with the monster standing right over it too');
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
