// Red flares nobody is told about (src/js/55e-flares.js, docs/work/hard-find.md), the whole game run in Node:
// where they are for every distance and land, who knows a place and when, telling the others, what the corner of the
// screen says, the signal the finder has, old setups, and AI nights in which they find a way out by the same rules.
// Usage: node scripts/test-flares.mjs [nights]   (nights: AI nights for each way of finding, 1)
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`)), NIGHTS = +process.argv[2] || 1;
const night = (opt, seed = 'fl1', mode = 'reach', more = '') => E(`(()=>{paused=false;G.phase='menu';LB.solo=false;SET.soloWho='ai';hostGame(1);Object.assign(SET,{mode:'${mode}',max:8,mon:1,goals:3,opt:{...SET_DEF.opt,wx:1,...${JSON.stringify(opt)}}});if(!window.__c0)window.__c0=castNight;castNight=()=>{const r=window.__c0();r.setup.seed='${seed}';${more}return r};startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}return G.phase})()`);
const run = s => E(`(()=>{for(let i=0;i<${s}*10&&!G.winner;i++){T0+=.1;logic(.1)}return G.winner||''})()`);

/* ---------- where they are ---------- */
for (let far = 0; far < 4; far++) for (const map of [[0, 4], [1, 3], [2, 1], [3, 0]][far]) {
  night({far, map}, 'pl' + far + map);
  const [, r0, r1] = J('FARS')[far], T = J('G.mp.S[0].T.map(x=>x.p)'), D = T.map(p => Math.hypot(p[0], p[2])), gap = Math.min(...T.flatMap((p, i) => T.slice(0, i).map(q => Math.hypot(p[0] - q[0], p[2] - q[2]))));
  const again = J(`modePlan(G.setup).S[0].T.map(x=>x.p)`), dry = E('G.mp.S[0].T.every(x=>waterAt(x.p[0],x.p[2])==null&&rimDist(x.p[0],x.p[2])<-60)'), wet = J('G.mp.S[0].T.map(x=>wetWay(x.p[0],x.p[2]))');
  ok(T.length == 3 + far && D.every(d => d > r0 - 1 && d < r1 + 1), `${J('FARS')[far][0]}, ${E(`MAP_TYPES[${map}][0]`)}: ${T.length} places, ${D.map(Math.round).join(', ')} m out`);
  ok(gap > r0 * .7 && dry && JSON.stringify(again) == JSON.stringify(T), `  at least ${Math.round(gap)} m from each other, on dry land, the same on every machine (deep water on the straight way: ${wet.join(', ')} m)`);
  ok(E(`G.mp.S[0].T.every(x=>/^Flares to the [a-z-]+(, (by|past) the [a-z ]+)?, [\\d,.]+ (ft|m|mi|km) from where we started\\.$/.test(cleanText(flareWords(x),CHAT_MAX)))`), '  in words: ' + E('G.mp.S[0].T.map(flareWords).join(" / ")'));
}
ok(E(`dir8(0,-1)+dir8(1,0)+dir8(0,1)+dir8(-1,0)+dir8(1,-1)`) == 'northeastsouthwestnorth-east', 'north is up on the map');

/* ---------- who knows ---------- */
night({far: 1, way: 1}, 'kn'); E(`for(const h of hunters())h.ai=h===G.me?null:h.ai;for(const m of monsters()){m.ai=null;m.pos=[-20,0,-20]}0`);
ok(run(1) == '' && !E('hunters().some(h=>G.mp.S[0].T.some((x,i)=>flKnows(h,i)))'), 'at the start nobody knows a place');
ok(E('goalLine(curStage())') == 'Find a way out' && E('goalShown(curStage(),"play")') && !E('seenTasks(curStage(),G.me).length'), 'the corner says what to do, and points nowhere');
const put = (d, face) => E(`(()=>{const p=G.mp.S[0].T[0].p,r=hypot(p[0],p[2]),k=1-${d}/r,x=p[0]*k,z=p[2]*k,e=G.me;e.pos=[x,terrainH(x,z)+(${face}?0:0),z];e.vel=[0,0,0];e.look=e.yaw=atan2(p[0],p[2])+(${face}?0:PI);IN.yaw=e.look;G.md.flt=0;flareStep(curStage(),1);return flKnows(e,0)})()`);
const hill = E('glowR()');
ok(hill > 125, `on a clear night the glow can be told from ${Math.round(hill)} m`);
ok(!put(260, 1), 'too far away: not yet'); ok(!put(60, 0), 'near, with your back to it: not yet');
E(`WXN.force={f:1,r:0,s:0}`); ok(E('glowR()') < 60 && !put(100, 1), `thick fog, 100 m: not yet (${Math.round(E('glowR()'))} m in fog)`); E('WXN.force=null');
ok(put(40, 1), 'close by and facing it: you know it');
ok(!E('hunters().some(h=>h!==G.me&&flKnows(h,0))'), '  and nobody else does'); ok(E('fnCanTell()') && E('goalLine(curStage())') == 'Get to the flares', '  you can tell them; the goal is to get there now');
const w = J('modeWire()'); ok(w.kn && Object.keys(w.kn).length == 1 && !w.tl, 'it goes out with the night (someone who comes back still knows)');
E(`(()=>{const I={...IDLE,tell:1};G.inp[G.me.id]=I;flareStep(curStage(),.1)})()`);
ok(E('hunters().every(h=>flKnows(h,0))') && !E('fnCanTell()') && !E('hunters().some(h=>flKnows(h,1))'), 'one press: everyone knows that place, and only that one'); ok(E('FN.L.length') == 1 && /^Flares to the/.test(E('FN.L[0].x')), '  in words on the phone: ' + E('FN.L[0].name+": "+FN.L[0].x'));
E(`(()=>{const m=modeWire();modeApply({...m,kn:null,tl:0});modeApply(m)})()`); ok(E('hunters().every(h=>flKnows(h,0))'), '  and again from what the host sends');
E(`(()=>{const h=hunters().find(h=>h.ai),p=G.mp.S[0].T[1].p;h.pos=[p[0]*.92,terrainH(p[0]*.92,p[2]*.92),p[2]*.92];h.look=h.yaw=atan2(p[0],p[2]);G.md.flt=0;flareStep(curStage(),1);window.__h=h.id})()`);
ok(E('flKnows(ent(__h),1)') && !E('flKnows(G.me,1)'), 'an AI person finds another: you do not know it yet'); run(10); ok(E('flKnows(G.me,1)'), '  a few seconds later they have told you');
ok(E('FN.L.length') == 2 && E('FN.unread') == 1, '  on the phone, with a number on its button: ' + E('FN.L[1].name+": "+FN.L[1].x'));
E(`(()=>{const p=G.mp.S[0].T[2].p;G.me.pos=[p[0]+2,terrainH(p[0],p[2]),p[2]]})()`); run(.5); ok(E('!!G.me.out') && !E('G.winner'), 'a place nobody told you about is a way out all the same');

/* ---------- how the way is shown ---------- */
for (let way = 0; way < 4; way++) {
  night({way}, 'obj3', 'obj'); run(1);
  const S = E('curStage().k'), early = E('goalShown(curStage(),"play")'); E('T0+=30;modeNote.n=null'); const late = E('goalShown(curStage(),"play")');
  E('modeNote.n=null;modeTell(1)'); const t = E('modeNote.n?modeNote.n.t:""'); E('modeNote.n=null;modeTell(0)'); const again = E('modeNote.n?modeNote.n.t:""');
  ok(early && late == (way == 0) && (way ? !/ahead|behind|your (left|right)/.test(t) && !again : /ahead|behind|your (left|right)/.test(t) && again), `${E('WAYS')[way]}: the goal ${late ? 'stays on the screen' : 'goes from the screen after a few seconds'} (${S}: "${t}")`);
}
/* ---------- the signal ---------- */
const sig = (way, f = '') => E(`(()=>{G.setup.opt.way=${way};${f};let s=0,n=0;for(let i=0;i<60;i++){const a=i*2.4,r=60+i*7;s+=sigAt([cos(a)*r,0,sin(a)*r]);n++}return s/n})()`);
E('for(const m of monsters())m.pos=[0,0,-900];WXN.force={f:0,r:0,s:0}');
const s0 = sig(0), s1 = sig(1), s2 = sig(2), s3 = sig(3), rain = (E('WXN.force={f:0,r:1,s:1}'), sig(1)); E('WXN.force={f:0,r:0,s:0}');
ok(s0 == s1 && s1 > s2 + .15 && s2 > .05 && s3 == 0, `signal, on average over the woods: strong ${s1.toFixed(2)}, weak ${s2.toFixed(2)}, none ${s3}`); ok(rain < s1 - .15, `  worse in a storm (${rain.toFixed(2)})`);
const near = E(`(()=>{G.setup.opt.way=1;const p=[80,0,60],a=sigAt(p);monsters()[0].pos=[90,0,60];return [a,sigAt(p)]})()`); ok(near[1] < near[0] - .3 || near[1] <= .04, `  and near the monster (${near[0].toFixed(2)} to ${near[1].toFixed(2)})`);
const hl = E(`(()=>{monsters()[0].pos=[0,0,-900];let hi=null,lo=null;for(let i=0;i<900;i++){const a=i*2.4,r=40+i*.6,x=cos(a)*r,z=sin(a)*r;let s=0;for(let k=0;k<6;k++)s+=terrainH(x+cos(k)*70,z+sin(k)*70);const d=terrainH(x,z)-s/6;if(!hi||d>hi[0])hi=[d,x,z];if(!lo||d<lo[0])lo=[d,x,z]}return [sigAt([hi[1],0,hi[2]]),sigAt([lo[1],0,lo[2]]),hi[0],lo[0]]})()`);
ok(hl[0] > hl[1] + .2, `  best high up (${hl[0].toFixed(2)}, ${hl[2].toFixed(0)} m over the land round it), worst in a hollow (${hl[1].toFixed(2)})`); E('WXN.force=null');

/* ---------- a night from before this ---------- */
night({}, 'old', 'reach', 'delete r.setup.opt.far;delete r.setup.opt.way;');
ok(E('G.mp.S[0].T.length') == 1 && !E('G.mp.S[0].hid') && E('wayOf()') == 0, 'a night set up by the older game: one place, everyone knows it, with the arrow');

/* ---------- AI nights: they find a way out by themselves, later the less they are told ---------- */
for (const [far, way] of [[1, 1], [1, 3]]) for (let n = 0; n < NIGHTS; n++) {
  night({far, way}, 'ai' + n); E(`for(const m of monsters())m.ai=null;G.me.ai=mkHumAI(G.me.id);0`);
  const r = J(`(()=>{let first=0,told=0;for(let i=0;i<15*60*10&&!G.winner;i++){T0+=.1;for(const h of hunters())h.life=100;logic(.1);if(!first&&G.md.kn)first=G.t;if(!told&&G.md.tl)told=G.t}return {first,told,w:G.winner,t:G.t,out:hunters().filter(h=>h.out).length,n:hunters().length,bad:hunters().filter(h=>!h.pos.every(isFinite)).length}})()`);
  ok(r.first > 15 && r.told && r.out >= r.n - 1 && !r.bad, `AI, ${E('FARS')[far][0].toLowerCase()}, ${E('WAYS')[way].toLowerCase()}: the first saw a place after ${Math.round(r.first)} s, told the others at ${Math.round(r.told)} s; ${r.out} of ${r.n} out after ${Math.round(r.t)} s`);
}
console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
