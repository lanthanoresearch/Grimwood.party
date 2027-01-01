// What a choice does is told by the stats alone (docs/work/show-stats.md, owner message 108), so nothing may be left
// unseen: this plays every option of every choice in the character screen in the real simulation (runs, is looked at by
// the creature by eye and by heat, looks, hits, shoots, loads, bleeds and is bandaged, is bitten, sets a decoy down) and
// fails when something it measured changed but the stat that stands for it does not show it. It also fails when a stat
// says something the measurement does not (no made-up numbers), when a look field is read by the game's own files
// without being known here, and when a card or a stat still carries an explanation.
// Node only (no browser). Usage: node scripts/test-show-stats.mjs [table]
import {readFileSync, readdirSync} from 'node:fs';
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; if (!ok || !what.startsWith(' ')) console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what.trim()}`) };
const S = nodeSim({seed: 'GEAR', land: 1, ai: 0}), E = S.ev, J = S.json; E('RISK.k=0'); /* (what a slope does to a runner is test-slopes: here it is off) */

/* the direction from where I stand with the longest clear view (nothing in the way of being seen or of a shot) */
E(`window.__t0=G.t=G.len*.5;window.__p0=[...G.me.pos];(()=>{const h=G.me,b=add(h.pos,[0,1.2,0]);let best=0,ba=0;for(let k=0;k<72;k++){const a=k/72*TAU;let c=0;for(let d=4;d<=140;d+=4){const p=[h.pos[0]+sin(a)*d,0,h.pos[2]+cos(a)*d];p[1]=terrainH(p[0],p[2])+2.4;if(!los(p,b))break;c=d}if(c>best){best=c;ba=a}}window.__ray=ba;window.__clear=best})();0`);
console.log('  clear line for the measurements:', J('__clear'), 'm');
E(`window.__at=d=>{const p=[__p0[0]+sin(__ray)*d,0,__p0[2]+cos(__ray)*d];p[1]=terrainH(p[0],p[2]);return p};
/* the last distance at which f(d) still holds, to a tenth of a metre */
window.__far=(f,top)=>{let a=1.6,b=top;if(!f(a))return 0;if(f(b))return b;while(b-a>.05){const c=(a+b)/2;f(c)?a=c:b=c}return a};
window.__reset=ap=>{const h=G.me,m=monsters()[0];G.t=__t0;/* the same hour of the night for everyone */h.shotT=-9;G.items=[];h.ap=wornAp(cleanAp(ap));h._hsk=null;h.pos=[...__p0];h.vel=[0,0,0];h.wv=[0,0];h.state='ok';h.seat=h.use=h.act=h.anim=null;h.crouch=h.prone=false;h.wound=[0,0,0,0];h.limb=[1,1,1,1];h.brk=[0,0,0,0];h.belt=h.sleeve=1;h.dz=h.fl=h.stum=h.dis=h.gore=h.cd=h.tripT=h.getup=h.land=0;h.bal=0;h.scarfT=0;h.tired=false;h.look=h.yaw=__ray;h.pitch=0;
  giveStartKit(h,{});h.life=maxLife(h);h.en=enMax(h);if(h.lt)h.lt.lit=1;m.pos=__at(130);m.state='ok';m.life=m.maxLife=1e6;m.pow=0;m.anim=null;m.vel=[0,0,0];m.ai=null;SENSE.L.clear();return h};
/* look: only what a colour or a haircut could touch (how you are seen) */
window.__measure=(ap,look)=>{const o={},h=__reset(ap),m=monsters()[0];
  o.life=maxLife(h);o.stamina=enMax(h);o.strength=strOf(h);o.footing=footingOf(h);o.sight=heroStatsOf(h).sight.total;o.fuel=h.lt?h.lt.fuel:0;
  /* seen by the creature, by eye (light on and light off) and by heat */
  const see=d=>{m.pos=__at(d);m.look=__ray+PI;SENSE.L.clear();return senseSee(m,h)>0};
  /* their light from the side: a flashlight pointed straight at you is seen from further, but it is not always */
  h.look=h.yaw=__ray+PI/2;o.from=__far(see,__clear);h.look=h.yaw=__ray;const lt=h.lt;h.lt=null;o.seen=__far(see,__clear);m.pow=1;o.heat=__far(see,__clear);m.pow=0;h.lt=lt;
  if(look)return o;
  /* how far they see: somebody of plain looks standing out there, down the beam of a flashlight in the hand */
  h.vel=[0,0,0];
  const w=G.__w||(G.__w=Object.assign(mkHunter0({}),{id:77,ap:cleanAp({}),lt:null}));o.night=__far(d=>{w.pos=__at(d);SENSE.L.clear();return senseSee(h,w)>0},__clear);
  /* how loud a run is */
  h.vel=[0,0,5];o.noise=noiseOf(h);h.vel=[0,0,0];
  /* the blow as you set out, with the gun still empty (you start with none to load it with): hit() below plays both */
  const g0=h.tool&&h.tool.ammo;o.ammo0=h.tool&&GUNS[h.tool.k]?g0:0;
  const held=h.tool,hit=(d,gun)=>{m.pos=__at(d);m.state='ok';m.pain=0;m.life=1e6;h.pitch=gun?atan2(m.pos[1]+1.6-h.pos[1]-1.45,d):0;h.cd=0;h.en=enMax(h);h.anim={n:'swing',t:0,len:1};if(gun){h.tool.ammo=1;h.azT=1;h.aim=h.tool.k=='rifle'/* (through its glass) */;fire(h)}else{if(h.tool&&h.tool.k=='decoy')h.tool=null;else if(h.tool&&h.tool.ammo>0)throw Error('a gun you start with is loaded');melee(h);if(held){held.use=0;h.tool=held}}return 1e6-m.life};
  /* how hard on average, and from how far (the creature's own body, .75, taken off a swing) */
  const avg=gun=>{let s=0;for(let i=0;i<160;i++)s+=hit(1.8,gun);return s/160},reach=gun=>__far(d=>{for(let i=0;i<(gun?12:1);i++)if(hit(d,gun)>0)return true;return false},min(__clear,90));
  o.hit=avg(0);o.reach=reach(0)-.75;
  /* a gun loads itself from a full pouch, and then it shoots */
  if(h.tool&&GUNS[h.tool.k]){beltTake(h,{id:9e6,k:{shotgun:'shells',rifle:'rrounds'}[h.tool.k]||'rounds',n:12,p:[...h.pos]});o.cap=h.tool.ammo}else o.cap=0;
  o.shot=o.cap?avg(1):0;o.range=o.cap?reach(1):0;o.clear=__far(d=>{const a=add(h.pos,[0,1.45,0]),q=add(__at(d),[0,1.6,0]);return solidRay(a,norm(sub(q,a)),d-1)==null},min(__clear,90));h.anim=null;h.cd=0;h.pitch=0;m.pos=__at(130);
  /* a bite to the head and one to the neck: how often something turns it aside */
  let n=0;for(let i=0;i<600;i++){h.scarfT=0;const hm=h.helm;setState(m,'kill');m.vic=h.id;m.kv=0;if(scarfSave(m,h))n++;h.helm=hm}o.bite=n/600;
  /* the same rake of the claws on them and on bare skin; and what rough ground does to the feet */
  setState(m,'ok');setState(h,'ok');h.life=1000;monHitH(m,h,20,[0,0,1],.2,'claw',h.pos);o.claw=1-(1000-h.life)/20;o.feet=1-(landK(h)-.96)/.16;h.life=100;h.bal=0;setState(h,'ok');
  /* the decoy: minutes at full warmth */
  o.decoy=0;if(beltList(h).includes('decoy')){const it={k:'decoy',on:G.t},t0=G.t;while(decoyHeat(it)>.99||G.t-t0<5)G.t+=.25;o.decoy=G.t-t0;G.t=t0}
  return o};
/* played with the keys: a run of two seconds, then four bad wounds bandaged with everything there is */
window.__run2=()=>{const h=G.me,I={[h.id]:{...IDLE,yaw:__ray,mx:sin(__ray),mz:cos(__ray),run:1}},go=()=>{for(let i=0;i<30;i++)simStep(1/30,I)};go();const q=[...h.pos];go();return dist2(h.pos,q)};
window.__bind=()=>{const h=G.me;h.wound=[.5,.5,.5,.5];let t=0,first=0,n=0;const bad=()=>h.wound.filter(w=>w>.2).length;let b=bad();for(let i=0;i<30*45&&bad();i++){h.dz=h.dis=0;G.t+=1/30;useStep(h,{...IDLE,h:1},1/30);t+=1/30;if(bad()<b){b=bad();n++;if(!first)first=t;/* the limb it saved can bleed again: what is left to bandage with is what counts */h.wound=[.5,.5,.5,.5];b=4}if(n>8||!(h.belt||h.sleeve||h.pk.tq||h.pk.med))break}return{first,n}};0`);

const FIELDS = J(`lookFields().filter(f=>f.type!='slider'&&f.type!='pref').flatMap(f=>f.also?[f,{...f,k:f.also[0],list:[0,...f.also[1]],opts:APN[f.also[0]]}]:[f]).map(f=>({k:f.k,name:f.name,tab:f.group,look:f.type=='colour'||f.type=='choice',list:f.list||(f.opts||[]).map((_,i)=>i),opts:(f.opts||[]).map(o=>typeof o=='string'?o:'')}))`);
/* a colour that needs something worn to show */
const WITH = {tc: {hat: 1}, bc: {sc: 1}, oc: {ol: 1}};
/* what was measured, and the stats that must show it when it changes */
const SHOWS = {run: ['speed'], life: ['health'], stamina: ['stamina'], strength: ['strength'], footing: ['footing'], sight: ['night'], from: ['from', 'seen'], seen: ['seen'], heat: ['heat'], night: ['night'], noise: ['noise'], fuel: ['glow'], cap: ['mag'], hit: ['hit'], reach: ['far'], shot: ['shot'], range: ['range'], bite: ['guard'], claw: ['guard'], feet: ['guard'],  decoy: ['lure'], bindT: ['tie', 'hands'], bindN: ['ties']};
/* small enough to be chance or rounding: under this share of a change nobody could tell in the woods either */
const NOISE = {bite: .25, hit: .06, from: .02, seen: .02, run: .015, reach: .03, shot: .06, range: .03};
/* what the game itself counts with, everything in the hands and on the belt included */
const shown = ap => J(`(()=>{const A=wornAp(cleanAp(${JSON.stringify(ap)}));return Object.fromEntries(heroStats(A,kitOfAp(A)).list.map(s=>[s.k,{t:statShown(s,s.total).t,v:s.total}]))})()`);
/* what is on the character screen: "You", without the thing in the hands */
const seen = ap => J(`(()=>{const A=wornAp(cleanAp(${JSON.stringify(ap)})),o={};for(const s of heroStats(A,kitOfYou(A)).list)if(!s.in)o[s.k]=statShown(s,s.total).t;return o})()`);
const played = (ap, look) => { const m = J(`__measure(${JSON.stringify(ap)},${!!look})`); if (look) return m; m.run = J(`(__reset(${JSON.stringify(ap)}),__run2())`); const b = J(`(__reset(${JSON.stringify(ap)}),__bind())`); m.bindT = b.first; m.bindN = b.n; return m };
const abs = Math.abs, same = (k, a, b) => Math.abs(a - b) <= (NOISE[k] ?? .008) * Math.max(Math.abs(a), Math.abs(b), k == 'bite' ? .2 : 1e-6);

const plain = J('AP0'), M0 = played(plain), P0 = shown(plain);
let options = 0, quiet = [], moved = [];
for (const f of FIELDS) {
  /* (a gun is played as the thing you prefer to start with) */
  const base = {...plain, ...WITH[f.k], ...(f.k == 'hp' ? {pg: 1} : {})}, m0 = WITH[f.k] ? played({...base, [f.k]: 0}) : f.k == 'st' || f.k == 'hp' ? played({...plain, st: 1}) : M0, s0 = f.k == 'st' || f.k == 'hp' ? seen({...plain, st: 1}) : seen({...base, [f.k]: 0}), carried = ['st', 'hp', 'so', 'bo'].includes(f.k), held = f.k == 'st' || f.k == 'hp';
  for (const i of f.list) {
    const ap = {...base, [f.k]: i}, m = played(ap, f.look), s = shown(ap), v = seen(ap), what = `${f.name}: ${f.opts[i] || 'colour ' + (i + 1)}`; options++;
    /* (a gun or a decoy is not picked to be swung: what it does as a club is left for the woods) */
    const ch = Object.keys(SHOWS).filter(k => k in m && !same(k, m[k], m0[k]) && !((m.cap || m.decoy) && (k == 'hit' || k == 'reach'))), st = [...new Set([...Object.keys(v), ...Object.keys(s0)])].filter(k => v[k] != s0[k]);
    /* (what is held or carried says nothing on that screen: owner message 149. What the game counts with is checked below all the same) */
    /* (heat goggles make somebody warm out, and not the woods: how far one sees in the dark stays what it is, and the thing's name says the rest) */
    if (!carried) for (const k of ch) if (!(k == 'night' && f.k == 'fg' && i == 2)) check(SHOWS[k].some(q => st.includes(q)), ` ${what} changes "${k}" in the woods (${m0[k].toFixed(2)} to ${m[k].toFixed(2)}) and no stat shows it`);
    (ch.length || st.length ? moved : quiet).push(what);
    if (process.argv.includes('table') && (ch.length || st.length)) console.log('   ', what.padEnd(48), st.map(k => k + ' ' + s0[k] + '>' + v[k]).join('  '));
    /* the numbers themselves: what the stat says is what happened */
    const says = (k, got, tol, what2) => check(Math.abs(s[k].v - got) <= tol, ` ${what}: ${what2} says ${s[k].v.toFixed(2)}, the woods say ${got.toFixed(2)}`);
    says('health', m.life, .01, 'Toughness'); says('stamina', m.stamina, .01, 'Stamina'); if (f.look) continue;
    says('mag', m.cap, 0, 'Gun holds'); says('glow', m.fuel / 60, .001, 'Light lasts');
    says('hit', m.hit, s.hit.v * .06, 'Hit'); says('far', m.reach, .12, 'Reach'); says('shot', m.shot, s.shot.v * .06, 'Gun hit'); if (!(s.range.v > m.clear && m.range >= m.clear - 1)) /* (further than the open line here, up to the first trunk or rise: all of that it does reach) */ says('range', m.range, s.range.v * .05 + (s.range.v ? 1 : 0), 'Gun reach (open line ' + m.clear.toFixed(1) + ')');
    if (held) says('from', s.from.v ? m.from : 0, 1.5, 'Light shows'); says('guard', J(`guardOf(${m.claw},${m.feet},${m.bite})`), 4, 'Protection');
    says('ties', m.bindN + (f.k == 'so' && i == 2 ? 3 : 0), 0, 'Bandages'); says('tie', m.bindT, .15, 'Bandage time'); says('lure', m.decoy / 60, .05, 'Decoy lasts');
  }
}
console.log(`  ${options} options played; these change nothing in the woods and move no stat: ${quiet.join(', ')}`);
check(moved.length > 40, `${moved.length} options move a stat`);
check(!fails, 'whatever an option changes in the woods, a stat shows it');

/* the feats and the three body sliders, end to end */
for (const [k, lo, hi] of [...J('FEAT').map(f => [f[0], 0, 5]), ['h', .827, 1.173], ['b', -1, 1], ['wi', -1, 1]]) { const none = {...plain, sp: 0, str: 0, ey: 0, tg: 0, sta: 0, ft: 0}, a = shown({...none, [k]: lo}), b = shown({...none, [k]: hi}), n = Object.keys(a).filter(q => a[q].t != b[q].t); check(n.length > 0, `${k} from ${lo} to ${hi} moves ${n.join(', ') || 'nothing'}`) }
/* and the ends of the three are what the panel says they are: strength in the blow, arms in its reach, hands in a bandage */
for (const [what, o] of [['shortest', {h: .827}], ['tallest', {h: 1.173}], ['thinnest', {b: -1}], ['heaviest', {b: 1}], ['least wits', {wi: -1}], ['most wits', {wi: 1}]]) {
  const ap = {...plain, sp: 2, str: 1, ey: 2, tg: 1, sta: 2, ft: 2, wi: 0, ...o}, m = played(ap), q = shown(ap);
  for (const [k, got, tol] of [['health', m.life, .01], ['stamina', m.stamina, .01], ['hit', m.hit, q.hit.v * .06], ['far', m.reach, .12], ['tie', m.bindT, .15]]) check(Math.abs(q[k].v - got) <= tol, `${what}: "${k}" says ${q[k].v.toFixed(2)}, the woods say ${got.toFixed(2)}`);
}

/* every look field the game's own files read (not the drawing of people) is one this test plays */
const KNOWN = new Set([...FIELDS.map(f => f.k), ...J('FEAT').map(f => f[0]), 'h', 'b', 'wi', 'pg']), strange = [];
for (const f of readdirSync('src/js').filter(f => /^(3[5-9]|4\d|5\d|8[5-7])/.test(f))) for (const x of readFileSync('src/js/' + f, 'utf8').matchAll(/\bap\.([a-zA-Z]\w*)/g)) if (!KNOWN.has(x[1]) && x[1] != 'name') strange.push(f + ': ap.' + x[1]);
/* the card of a thing shows its picture, its name and the real numbers of what it does (owner request: show the
   damage of a bat or a gun, protection, warmth, weight and walking noise). The name itself has no numbers. */
for (const f of FIELDS.filter(f => !f.look)) for (const i of f.list) {
  const T = J(`thingShown(wornAp(cleanAp(${JSON.stringify({...plain, [f.k]: i})})),'${f.tab}','${f.k}')`), c = T, st = J(`thingStats(thingShown(wornAp(cleanAp(${JSON.stringify({...plain, [f.k]: i})})),'${f.tab}','${f.k}'))`);
  const none = !/^(Bare|None|Nothing|No scarf|The paper map)/.test(c.n) && !(c.f == 'st' && c.n == 'Nothing') && !(c.f == 'bo' && !c.i) && !(c.f == 'so' && !c.i);
  check(c.n && !/\d|%/.test(c.n), ` the name on the card of ${f.name} ${i} has no numbers: ${c.n}`);
  /* (a purely cosmetic option changes no number anywhere, so its card has none to show) */
  const quietOne = quiet.includes(`${f.name}: ${f.opts[i] || 'colour ' + (i + 1)}`);
  check(!none || st.length > 0 || i == 0 || quietOne, ` the card of ${f.name}: ${c.n} shows what it does` + (st.length ? ' (' + st.map(x => x.l + ' ' + x.v).join(', ') + ')' : ''));
}
check(!strange.length, 'every look field the game reads is played here' + (strange.length ? ': ' + [...new Set(strange)].join(', ') : ''));

/* names only: no number, percent or sentence in the name of an option or a stat */
const words = [...FIELDS.flatMap(f => f.opts), ...Object.keys(P0).map(k => J(`STAT_DEF.find(d=>d.k=='${k}').name`))].filter(t => /[%.:]|\d|faster|slower|harder|easier|louder|quieter/i.test(t));
check(!words.length, 'names only, no explanation in them' + (words.length ? ': ' + words.join(', ') : ''));
console.log(fails ? `FAIL: ${fails}` : 'all ok'); process.exit(fails ? 1 : 0);
