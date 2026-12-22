// Freeze test: the worn things (hats, hair, masks: 14-kit.js) are never built all at once in the middle of a night.
// Building one look's kit costs a tenth of a second (coarse) to a second or more (fine) on a phone. Before the fix:
//  1. the slices kitPump runs "a few ms a frame" were bigger than that budget (256 vertices, or the mesher's whole
//     last pass, per step: up to tens of ms on a phone for one step);
//  2. someone joining in the middle of a night had their coarse kit built at once on every page (mkLate);
//  3. a portrait (friends list, profiles: also open from the pause menu in a night) built the fine kit at once;
//  4. the kit cache dropped the FIRST kit made when full, so in a long night with people coming and going the kit of
//     someone still there was dropped and built again at once in the middle of a frame.
// Work is counted in distance evaluations (sdPrim calls), not milliseconds, so the test does not depend on how busy
// the machine is. Runs in Node (no browser). Usage: node scripts/test-stall-kit.mjs
import {nodeNight} from './lib-node-sim.mjs';
const N = nodeNight({role: 'h', pre: 'SET.max=4;SET.mon=1', seed: 3});
const E = N.E, J = s => JSON.parse(E(`JSON.stringify(${s})`));
let bad = 0;
const fail = m => { console.log('FAIL: ' + m); bad = 1 };
/* count the mesher's distance evaluations */
E(`globalThis.__n=0;{const f=sdPrim;sdPrim=function(a,b,c,d){__n++;return f(a,b,c,d)}}0`);

/* 1. every step of a kit build is small */
const looks = [{f: 3, hat: 4, hair: 3, beard: 0}, {f: 0, hat: 4, hair: 0, beard: 0}, {f: 6, hat: 6, hair: 1, beard: 0}];
for (const A of looks) for (const res of ['KIT_RESC', '.0042']) {
  const r = J(`(()=>{const pr=kitPrims(${JSON.stringify(A)});const g=sdfGen(pr,${res},kitWarp);let r,mx=0,tot=0,n=0;do{__n=0;r=g.next();mx=Math.max(mx,__n);tot+=__n;n++}while(!r.done);return {mx,tot,n}})()`);
  console.log(`kit ${JSON.stringify(A)} res ${res}: ${r.n} steps, biggest step ${r.mx} of ${r.tot} evaluations`);
  /* 8192 evaluations: about half a millisecond on a desktop, a couple on a phone */
  if (r.mx > 8192) fail(`one step of building ${JSON.stringify(A)} at ${res} is ${r.mx} evaluations (kitPump cannot keep it to a few ms a frame)`);
}

/* 2. someone joining mid-night: nothing built on the spot, they are shown once kitPump has built their kit */
E(`window.__T=0;0`);
const ap = {f: 8, hat: 7, hair: 2, beard: 1, sk: 3};
const late = J(`(()=>{__n=0;const e=mkLate({id:77,own:'x',name:'Late',ap:${JSON.stringify(ap)}},[...G.me.pos],0);G.ents.push(e);const now=__n;
  const wait=typeof kitWait=='function'?kitWait(e.ap):false;let pumps=0,mx=0;while(typeof kitWait=='function'&&kitWait(e.ap)&&pumps<5000){__n=0;kitPump(1);mx=Math.max(mx,__n);pumps++}
  return {now,wait,pumps,mx,ready:kitCacheC.has(kitKey(e.ap))}})()`);
console.log('joiner:', JSON.stringify(late));
if (late.now > 0) fail(`a person joining mid-night had their kit built at once (${late.now} evaluations in one go, on every page)`);
if (!late.wait) fail('a person joining mid-night was not held back until their kit was ready');
if (!late.ready) fail('the joiner\'s kit was never built by kitPump');

/* 3. a portrait asks for the fine kit and waits for it (kitHas), instead of building it at once */
const port = J(`(()=>{if(typeof kitHas!='function')return {missing:1};const A=cleanAp({f:5,hat:2,hair:5,beard:2,sk:1});__n=0;const first=kitHas(A),now=__n;let pumps=0,mx=0;
  while(!kitHas(A)&&pumps<20000){__n=0;kitPump(1);mx=Math.max(mx,__n);pumps++}return {first,now,pumps,mx,ready:kitCache.has(kitKey(A))}})()`);
console.log('portrait:', JSON.stringify(port));
if (port.missing || port.first || port.now > 0 || !port.ready) fail('a portrait\'s fine kit is built at once (or never)');

/* 4. a long night with people coming and going: the kit of someone who stays is never dropped and built again */
const churn = J(`(()=>{const keep={f:2,hat:5,hair:1,beard:2};kitLo(keep);let rebuilt=0;
  for(let i=0;i<40;i++){KITQ.fr++;__n=0;kitLo(keep);if(__n)rebuilt++;kitLo({f:i%10,hat:(i*3)%9,hair:(i>>1)%6,beard:i%4,scarfOff:i>=20})}return {rebuilt}})()`);
console.log('long night:', JSON.stringify(churn));
if (churn.rebuilt) fail(`the kit of someone drawn every frame was dropped and built again at once ${churn.rebuilt} time(s) as others came and went`);

if (bad) process.exit(1);
console.log('ok: kits are built in small steps, joiners wait for theirs, kits in use are kept');
