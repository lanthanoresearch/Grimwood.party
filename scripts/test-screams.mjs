// Involuntary screams and the creature's map (docs/work/monster-combat.md, owner message 72). No pictures.
//  1. roars: how often people scream by distance, alone vs in a group, and by build (heavier = steadier)
//  2. startle: the creature appearing close out of nowhere makes people scream; standing next to it all along does not
//  3. a hard blow and a grab make them scream; the face opens with it
//  4. the map: a still person is a big circle; a scream narrows it to a few metres round them for a couple of
//     seconds, then it relaxes back
// Usage: node scripts/test-screams.mjs
import {boot as bootB} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
/* node=1: the logic in Node without a browser (lib-node-game), much lighter */
const boot = process.argv.includes('node=1') ? bootNode : bootB;
const g = await boot({out: '.shots-gp/screams', role: 'm', w: 320, h: 200});
const fails = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg) };
await g.E(`window.__NOPOST=1;for(const h of hunters())h.ai=null;
 window.__scr=[];if(!window.__fx0){window.__fx0=fxHook;fxHook=e=>{if(e.type=='snd'&&e.n=='scream')__scr.push(e.id);__fx0(e)}}
 /* a quiet open spot */const m=G.me;window.__O=[m.pos[0],m.pos[2]];
 window.__put=(h,d,a)=>{h.pos=[__O[0]+sin(a)*d,0,__O[1]+cos(a)*d];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];setState(h,'ok');h.life=maxLife(h);h.scrN=0;h.scrAt=h.gaspAt=null;h.mSeen={};h.ai=null;h.scrT=h.loudT=null};
 window.__far=()=>{for(const h of hunters())__put(h,300+h.id*5,h.id)};0`);
const step = n => g.E(`for(let i=0;i<${n};i++){T0+=1/30;logic(1/30)}0`);

/* 1. roars */
const roarRate = async (d, group, build, n = 60) => g.E(`(()=>{const m=G.me,H=hunters();__far();m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];let c=0;
  const h=H[0];h.ap={...h.ap,b:${build}};
  for(let t=0;t<${n};t++){__put(h,${d},.3);if(${group})for(let i=1;i<3;i++)__put(H[i],${d}+1.5*i,.3+.05*i);else for(let i=1;i<3;i++)__put(H[i],300+i*9,2);
   for(const o of H)o.mSeen={[m.id]:G.t};/* they have been watching it: not a startle */
   __scr=[];monRoar(m);for(let i=0;i<30;i++){T0+=1/30;logic(1/30)}if(__scr.includes(h.id))c++}
  return c/${n}})()`);
const r6 = await roarRate(6, 0, 0), r20 = await roarRate(20, 0, 0), r40 = await roarRate(40, 0, 0), r60 = await roarRate(60, 0, 0, 20);
console.log(`roar, alone, average build: 6 m ${r6.toFixed(2)}, 20 m ${r20.toFixed(2)}, 40 m ${r40.toFixed(2)}, 60 m ${r60.toFixed(2)}`);
ok(r6 > .55 && r6 > r20 && r20 > r40 && r60 < r20, 'roar screams fall off with distance');
/* (owner messages 448, 450) far off: who is alone often screams, in a big group one or two now and then */
const far = await g.E(`(()=>{const m=G.me,H=hunters(),R=[];m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];for(const [n,d] of [[1,60],[2,60],[H.length,60],[H.length,12],[1,120]]){let c=0,top=0;for(let t=0;t<150;t++){H.forEach((o,i)=>{__put(o,i<n?d+i*.8:400+i*60,.3+i*.01);o.rfN=0;o.scrN=0;o.scrAt=null});monRoar(m);const k=H.slice(0,n).filter(o=>o.scrAt!=null).length;c+=k>0;top=max(top,k)}R.push([n,d,+(c/150).toFixed(2),top])}H.forEach(o=>{o.scrAt=null;o.rfN=0});return R})()`);
console.log('a roar gets a scream (how many together, how far, how often, most at once):', JSON.stringify(far));
ok(far[0][2] > .2 && far[1][2] > .2 && far[2][2] < far[0][2] * 1.3 && far[2][3] <= 2 && far[3][3] <= 2 && far[3][2] < .8, 'people alone or in pairs scream far off; of a big group two at the most, and mostly nobody');
const g6 = await roarRate(6, 1, 0), h6 = await roarRate(6, 0, 1), l6 = await roarRate(6, 0, -1);
console.log(`roar at 6 m: in a group ${g6.toFixed(2)}, alone heavy build ${h6.toFixed(2)}, alone light build ${l6.toFixed(2)}`);
ok(g6 < r6 + .08, 'people together scream less than alone');
ok(h6 < l6 + .05, 'a heavier build is steadier than a light one');

/* 2. startle */
const startle = await g.E(`(()=>{const m=G.me,H=hunters(),h=H[0];let c=0,c2=0;
  for(let t=0;t<40;t++){__far();m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];__put(h,6,0);h.yaw=h.look=PI;h.mSeen={};__scr=[];for(let i=0;i<20;i++){T0+=1/30;logic(1/30)}if(__scr.includes(h.id))c++;
   /* again straight away: it has been there all along now */__scr=[];h.scrN=0;for(let i=0;i<20;i++){T0+=1/30;logic(1/30)}if(__scr.includes(h.id))c2++}
  return [c/40,c2/40]})()`);
console.log(`startle: appears at 6 m ${startle[0].toFixed(2)}, already there ${startle[1].toFixed(2)}`);
ok(startle[0] > .35 && startle[1] < .05, 'it appearing close out of the dark startles a scream; being there all along does not');

/* 3. a hard blow, a grab; the mouth */
const blow = await g.E(`(()=>{const m=G.me,h=hunters()[0];let c=0;for(let t=0;t<30;t++){__far();__put(h,2,0);h.mSeen={[m.id]:G.t};__scr=[];monHitH(m,h,30,[0,0,1],1,'claw',add(h.pos,[0,1.2,0]));for(let i=0;i<5;i++){T0+=1/30;logic(1/30)}if(__scr.includes(h.id))c++}return c/30})()`);
console.log(`a 30-life blow makes them scream ${(blow * 100).toFixed(0)}% of the time`);
ok(blow > .45 && blow < .95, 'hard blows usually tear a scream out of them');
const grab = await g.E(`(()=>{const m=G.me,h=hunters()[0];__far();__put(h,1.5,0);h.mSeen={[m.id]:G.t};__scr=[];h.scrN=G.t+9;setState(m,'ok');m.anim=null;monSeize(m,h);T0+=1/30;logic(1/30);const mo=h.rig.mouth(h,1);T0+=1/30;logic(1/30);monRelease(m,h,'drop');return [__scr.includes(h.id),mo]})()`);
ok(grab[0], 'taken hold of: always a scream');
const mouth = await g.E(`(()=>{const h=hunters()[0];__put(h,30,0);for(let i=0;i<40;i++){T0+=1/30;logic(1/30)}const a=h.rig.mouth(h,1);h.scrN=0;scream(h);T0+=1/30;logic(1/30);const b=h.rig.mouth(h,1);return [a,b]})()`);
console.log(`mouth open: quiet ${mouth[0].toFixed(2)}, screaming ${mouth[1].toFixed(2)}`);
ok(mouth[1] > .6 && mouth[0] < .3, 'the face screams with the voice');

/* 4. the map */
/* someone unhurt (the one hit above groans now and then: a wounded person's noises give them away too) */
const map = await g.E(`(()=>{const m=G.me,h=hunters()[2];__far();__put(h,80,1);h.fz=null;h.loudT=null;const out=[];
  for(let i=0;i<300;i++){T0+=1/30;logic(1/30);fuzz(h)}out.push(h.fr);
  h.scrN=0;scream(h);for(let i=0;i<30;i++){T0+=1/30;logic(1/30);fuzz(h)}out.push(h.fr,hypot(h.fz[0]-h.pos[0],h.fz[1]-h.pos[2]));
  for(let i=0;i<60;i++){T0+=1/30;logic(1/30);fuzz(h)}out.push(h.fr);for(let i=0;i<600;i++){T0+=1/30;logic(1/30);fuzz(h)}out.push(h.fr);return out})()`);
console.log(`map circle for someone still: ${map[0].toFixed(1)} m; 1 s after a scream ${map[1].toFixed(1)} m (centre ${map[2].toFixed(1)} m off); 3 s after ${map[3].toFixed(1)} m; 23 s after ${map[4].toFixed(1)} m`);
ok(map[0] > 45, 'someone still is a big circle');
ok(map[1] < 9 && map[2] < 8, 'a scream narrows it to a few metres round them');
ok(map[3] > map[1] && map[4] > 40, 'then it relaxes back within seconds');
const shot = await g.E(`(()=>{const h=hunters()[2];__put(h,80,1);for(let i=0;i<400;i++){T0+=1/30;logic(1/30);fuzz(h)}const a=h.fr;emit('shot',{p:add(h.pos,[0,1.4,0]),d:[0,0,1],id:h.id});for(let i=0;i<30;i++){T0+=1/30;logic(1/30);fuzz(h)}return [a,h.fr]})()`);
ok(shot[1] < 6 && shot[0] > 40, `a gunshot gives them away too (${shot[0].toFixed(0)} m -> ${shot[1].toFixed(1)} m)`);
await g.close();
if (fails.length) { console.log(`${fails.length} failed`); process.exitCode = 1 } else console.log('screams ok');
