// The two monsters (docs/work/monsters.md): game setup's choice reaches the night, the Pale One is faster and frailer,
// its AI is nearly blind and hears far (a still person close by goes unnoticed, a runner or a shot does not), its sound
// sight gets waves from noises, roars narrow the map's circles, loud noises narrow a person's circle, and the night's
// result carries starts, paths and deaths for the map of the night. Node only (no browser).
// Usage: node scripts/test-monsters.mjs
import {nodeNight} from './lib-node-sim.mjs';
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++ };

/* 1. setup: which monster, per monster, and Random draws either */
{
  const N = nodeNight({role: 'm', pre: `SET.max=4;SET.mon=2;SET.who='me';SET.mk=['p','b']`, seed: 3});
  const r = N.E(`JSON.stringify(monsters().map(m=>({mt:mtypeOf(m),life:m.maxLife,name:m.name,title:monTitle(m)})))`);
  const M = JSON.parse(r);
  console.log('  two monsters:', r);
  check(M.length == 2 && M[0].mt == 1 && M[1].mt == 0, 'first monster the Pale One, second the Beast, as set up');
  check(M[0].life < M[1].life * .9 && M[0].life > 450, 'the Pale One is frailer than the Beast, but not a pushover (about 580 at Normal)');
  check(/Pale/.test(M[0].title) && /Beast/.test(M[1].title), 'each is named for its kind with two in the night');
  const kinds = new Set();
  for (let s = 1; s < 12; s++) { const n = nodeNight({role: 'h', pre: `SET.max=3;SET.mon=1;SET.who='ai';SET.mk=['r','b']`, seed: s}); kinds.add(n.E('mtypeOf(monsters()[0])')) }
  check(kinds.size == 2, 'Random gives either monster over a few nights');
}
/* 1b. game setup options round the monsters: toughness (owner message 93), Reset to defaults, the Beast without heat sight */
{
  const N = nodeNight({role: 'm', pre: `SET.max=3;SET.mon=1;SET.who='me';SET.mk=['b','b'];SET.opt={...SET.opt,mnv:false,tough:3}`, seed: 3});
  const o = JSON.parse(N.E(`JSON.stringify({life:G.me.maxLife,tb:tBtns(true),how:howM().map(a=>a[0]),coach:(coach.start(),coach.L.map(a=>a[0]))})`));
  console.log('  heat off, Ridiculous:', JSON.stringify(o));
  check(o.life >= 2500, 'Ridiculous toughness gives the monster about 2500 life');
  check(!o.tb.includes('sight') && !o.how.includes('sight') && !o.coach.includes('sight'), 'without heat sight: no sight button, no How to play line, no tip waiting for it');
  const r = JSON.parse(N.E(`(()=>{LB.host=1;const a=sameOpts(SET,SET_DEF);advReset();return JSON.stringify({before:a,after:sameOpts(SET,SET_DEF),tough:SET.opt.tough,heat:SET.opt.mnv})})()`));
  check(!r.before && r.after && r.tough == 1 && r.heat === undefined, 'Reset to defaults sees the toughness and puts it back to Normal');
  const L = [0, 1, 2, 3].map(t => nodeNight({role: 'm', pre: `SET.max=2;SET.mon=1;SET.who='me';SET.mk=['b','b'];SET.opt={...SET.opt,tough:${t}}`, seed: 4}).E('G.me.maxLife'));
  console.log('  Beast life by toughness (1 hunter):', L.join(' / '));
  check(L[0] < L[1] && L[1] < L[2] && L[2] < L[3] && L[1] >= 600 && L[1] <= 820, 'toughness levels rise, Normal in the 600-800 range');
  const P = nodeNight({role: 'm', pre: `SET.max=2;SET.mon=1;SET.who='me';SET.mk=['p','b']`, seed: 4});
  check(P.E(`tBtns(true).includes('sight')&&tIc('sight')=='echo'&&!!IC.echo`), "the Pale One's click button has its own icon");
}
/* 2. speed: the Pale One runs much faster */
{
  const run = mk => {
    const N = nodeNight({role: 'm', pre: `SET.max=2;SET.mon=1;SET.who='me';SET.mk=['${mk}','b']`, seed: 5});
    N.E(`for(const e of G.ents)if(e!==G.me){e.ai=null;e.pos=[e.pos[0]+400,0,e.pos[2]+400];e.pos[1]=terrainH(e.pos[0],e.pos[2])}IN.yaw=0;0`);
    N.E(`G.me.pos=[0,terrainH(0,0),0];G.me.vel=[0,0,0];window.__sp=[];0`);
    /* hold run straight ahead for 4 s on the host's input path */
    return N.E(`(()=>{const m=G.me;for(let i=0;i<150;i++){T0+=1/30;simStep(1/30,{[m.id]:{...IDLE,mz:1,run:1,yaw:0,pitch:0}});m.rig.update(m,1/30,surf);if(i==29)window.__p0=[...m.pos]}return hypot(m.pos[0]-__p0[0],m.pos[2]-__p0[2])/4})()`);
  };
  const b = run('b'), p = run('p');
  console.log(`  run speed: Beast ${b.toFixed(1)} m/s, Pale One ${p.toFixed(1)} m/s`);
  check(p > b * 1.12 && p < b * 1.3, 'the Pale One is a little faster (about 1.2 times)');
}
/* 3. the Pale One's AI senses */
{
  const N = nodeNight({role: 'h', pre: `SET.max=2;SET.mon=1;SET.who='ai';SET.mk=['p','b']`, seed: 9});
  const r = JSON.parse(N.E(`(()=>{const m=monsters()[0],h=hunters()[0];const P=[...m.pos];const at=(d,v)=>{h.pos=[P[0],P[1],P[2]+d];h.vel=[0,0,v];m.look=0;return senseSee(m,h)};
    const o={still5:at(5,0),still2:at(1.5,0),walk8:at(8,1.5),run14:at(14,5),run30:at(30,5),creep6:(h.crouch=true,at(6,1))};h.crouch=false;
    /* the same while it runs itself: its own noise buries a heart (53c-life; more in test-pale-life.mjs) */
    {const pm=paleMess;paleMess=()=>1;o.still5r=at(5,0);h.crouch=true;o.creep6r=at(6,1);h.crouch=false;paleMess=pm}
    /* hearing: a shot 150 m off, a footstep 40 m off */
    h.pos=[P[0]+150,P[1],P[2]];PALE_EAR.length=0;paleEar({type:'shot',p:[...h.pos],id:h.id});o.shot150=paleHeard(m,h,150);
    h.pos=[P[0]+40,P[1],P[2]];h.vel=[5,0,0];o.hear40run=40<noiseOf(h)*mtOf(m).hear;h.vel=[0,0,0];o.hear40still=40<noiseOf(h)*mtOf(m).hear;
    const b={...m,mtype:0};o.beastRun40=40<noiseOf({...h,vel:[5,0,0]})*mtOf(b).hear;return JSON.stringify(o)})()`));
  console.log('  Pale One senses:', JSON.stringify(r));
  check(r.still5r == 0 && r.still5 > 0, 'a still person 5 m away: nothing while it runs, a heartbeat once it is still itself');
  check(r.still2 > 0, 'it feels someone right beside it');
  check(r.run14 > 0 && r.run30 == 0, 'a runner is felt to ~15 m, not at 30 m');
  check(r.creep6r == 0, 'a slow crouched creep at 6 m goes unnoticed while it moves');
  check(r.shot150, 'it hears a gunshot 150 m away');
  check(r.hear40run && !r.hear40still, 'a runner is heard at 40 m, someone still is not');
}
/* 4. the map: a roar shrinks the circles for a while, a scream narrows that person's */
{
  const N = nodeNight({role: 'm', pre: `SET.max=2;SET.mon=1;SET.who='me';SET.mk=['b','b']`, seed: 4});
  const r = JSON.parse(N.E(`(()=>{const m=G.me,h=hunters()[0];h.ai=null;const o={};o.before=mapShrink(m);emit('snd',{n:'roar',p:m.pos,id:m.id});o.at=mapShrink(m);
    G.t+=8;o.easing=mapShrink(m);G.t+=4;o.after=mapShrink(m);
    h.vel=[0,0,0];for(let i=0;i<60;i++){G.t+=.5;fuzz(h)}o.stillR=h.fr;emit('snd',{n:'scream',p:h.pos,id:h.id});for(let i=0;i<6;i++){G.t+=.25;fuzz(h)}o.screamR=h.fr;return JSON.stringify(o)})()`));
  console.log('  map:', JSON.stringify(r));
  check(r.before == 1 && r.at < .7 && r.easing > r.at && r.after == 1, 'a roar narrows the circles, then they ease back');
  check(r.screamR < r.stillR * .5, 'a scream narrows that person\'s circle');
}
/* 5. the night's result carries the map of the night */
{
  const N = nodeNight({role: 'h', pre: `SET.max=3;SET.mon=1;SET.who='ai';SET.mk=['p','b']`, seed: 6});
  N.run(40);
  N.E(`(()=>{const h=hunters()[1]||hunters()[0];h.life=0;killH(h,'claw');return 0})()`);
  N.run(8);
  const R = JSON.parse(N.E(`JSON.stringify(result('dawn'))`));
  const P = R.P, M = R.M;
  console.log(`  result: ${P.length} people, ${M.length} monster; path points ${P.map(p => p.tr.length / 2).join(',')}; size ${JSON.stringify(R).length} bytes`);
  check(P.every(p => p.p0 && p.tr.length >= 4) && M.every(m => m.p0 && m.tr.length >= 2), 'everyone has a start and a path');
  check(P.some(p => !p.ok && p.dp), 'the dead have the place they died');
  check(M[0].mt == 1, 'the result knows which monster it was');
  check(JSON.stringify(R).length < 20000, 'the result stays small enough to send and keep');
  /* the path is kept apart from e.tr (the trunk radius while a creature climbs, which is also sent over the net) */
  check(N.E(`(()=>{const m=monsters()[0];m.tr=.4;G.trT=0;trailStep(.1);G.trT=0;trailStep(.1);return Array.isArray(m.trail)&&m.tr===.4})()`), 'a creature on a tree keeps its path and its trunk radius apart');
  const box = N.E(`JSON.stringify(nmBox(${JSON.stringify(R)}))`);
  check(!!JSON.parse(box), 'the map of the night finds its square of woods ' + box);
}
console.log(fails ? `FAIL: ${fails}` : 'all ok'); process.exit(fails ? 1 : 0);
