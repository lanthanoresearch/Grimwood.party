// Darkness without a browser (docs/work/darkness.md): the night's clouds, the one darkness knob, what the AI can see
// in that light, the opening's torches, the creature's sight on by default and foliage holding heat back.
// Runs the game's own code in Node (lib-node-sim), so it is fast and light on a crowded machine.
// Usage: node scripts/test-darkness.mjs
import {nodeSim} from './lib-node-sim.mjs';

let fails = 0;
const check = (ok, what, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (got !== undefined ? '   (' + got + ')' : '')); if (!ok) fails++ };

const S = nodeSim({wx: 1, seed: 'DARK1', ai: 0, hunters: 2});
const J = S.json, E = S.ev;
/* the clouds start with the first frame drawn; here by hand, from the match seed */
E(`wxInit(G.setup.seed,G.len);WX.force=null;DARK.force=null;0`);

/* ---- the knob ---- */
check(J('darkLevel()') == 1, 'the default night is "Dark" (level 1)', J('darkLevel()'));
E(`G.setup.opt.dark=3;0`); check(J('darkLevel()') == 3, 'the setup option sets it (opt.dark=3: Pitch black)');
E(`G.setup.opt.dark='x';0`); check(J('darkLevel()') == 1, 'a bad value falls back to the default');
E(`G.setup.opt.dark=2;DARK.force=0;0`); check(J('darkLevel()') == 0, 'tests can force it (DARK.force)');
E(`DARK.force=null;delete G.setup.opt.dark;0`);

/* ---- the night's sky: mostly overcast, with breaks; the same for everyone (only the seed and the match time) ---- */
const sky = J(`(()=>{const out=[];for(const lv of [0,1,2,3]){DARK.force=lv;let open=0,n=0,min=1,max=0;
  for(const seed of ['A1','B2','C3','D4','E5','F6','G7','H8']){wxInit(seed,900);for(let t=0;t<900;t+=3){const v=wxMoonAt([10,20,30],t);n++;if(v>.5)open++;min=Math.min(min,v);max=Math.max(max,v)}}
  out.push({lv,open:+(open/n).toFixed(2),min:+min.toFixed(2),max:+max.toFixed(2)})}DARK.force=null;wxInit(G.setup.seed,G.len);return out})()`);
for (const r of sky) console.log(`     level ${r.lv}: moon out ${Math.round(r.open * 100)}% of the night, moonlight ${r.min}..${r.max}`);
check(sky[1].open > .08 && sky[1].open < .45, 'a default night is mostly overcast, the moon out now and then', sky[1].open);
check(sky[0].min > .4, 'Moonlit: even overcast lets a good part of the moon through', sky[0].min);
check(sky[2].open < sky[1].open, 'Very dark: the moon is out less than on a default night', sky[2].open);
check(sky[3].max < .01, 'Pitch black: the moon never comes out', sky[3].max);
check(J(`(()=>{wxInit('SAME',900);const a=wxMoonAt([5,0,5],300);wxInit('SAME',900);return a==wxMoonAt([5,0,5],300)})()`), 'the same seed and time give the same sky');
E(`wxInit(G.setup.seed,G.len);0`);

/* ---- the light on the ground, and how far the AI can see someone in it ---- */
/* an open spot: the fewest trees round it among a few candidates */
E(`(()=>{let best=null,bc=-1;for(let k=0;k<60;k++){const a=k*2.4,r=40+k*6,x=Math.cos(a)*r,z=Math.sin(a)*r;if(waterAt(x,z)!=null||structAt&&structAt(x,z))continue;const c=canopyAt(x,z);if(c>bc){bc=c;best=[x,z]}}window.__open=best;return 0})()`);
const light = J(`(()=>{const p=[__open[0],terrainH(__open[0],__open[1]),__open[1]],o=[];for(const lv of [0,1,2,3]){DARK.force=lv;WX.force=0;o.push(+nightLight(p).toFixed(3))}WX.force=null;DARK.force=null;return o})()`);
console.log('     light on open ground, overcast, levels 0-3:', light.join(' '));
check(light[0] > light[1] && light[1] > light[2] && light[2] > light[3], 'the darker the setting, the darker the ground', light.join(' > '));
/* the creature (no heat sight) looking at a still, unlit person in the open: the farthest it notices them */
const see = J(`(()=>{const m=monsters()[0],h=hunters().find(x=>x!==G.me)||G.me;const o=[__open[0],0,__open[1]];const out={};
  h.lt=null;h.tool=null;h.vel=[0,0,0];h.crouch=false;h.state='ok';m.pow=0;m.vel=[0,0,0];m.crouch=false;
  for(const [w,wn] of [[1,'clear'],[0,'over']])for(const lv of [0,1,3]){DARK.force=lv;WX.force=w;let far=0;
   for(let d=4;d<=90;d+=2){const dir=[1,0,0];m.pos=[o[0]-d,0,o[2]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);h.pos=[o[0],terrainH(o[0],o[2]),o[2]];m.look=m.yaw=Math.atan2(1,0);SENSE.L.clear();if(senseSee(m,h)>0)far=d}
   out[wn+lv]=far}
  DARK.force=null;WX.force=null;return out})()`);
console.log('     the creature notices a still, unlit person in the open to (m):', JSON.stringify(see));
check(see.over1 < see.clear1, 'overcast it sees less far than under a clear moon', `${see.over1} < ${see.clear1}`);
check(see.over1 <= 30, 'overcast on a default night it has to come close (the little bubble)', see.over1);
check(see.over3 <= see.over1 && see.over0 >= see.over1, 'the AI follows the darkness setting', `${see.over0} >= ${see.over1} >= ${see.over3}`);
/* Pitch black (docs/work/clear-screen.md): the AI, person or monster, makes out as little as a player does without a
   light; a light, goggles, lightning and the monster's own sight reach as far as on any other night */
const pit = J(`(()=>{const m=monsters()[0],H=hunters(),h=H.find(x=>x!==G.me)||G.me,v=H.find(x=>x!==h)||null;const o=[__open[0],0,__open[1]],out={};
  const far=(a,b)=>{let far=0;for(let d=1;d<=90;d+=d<8?.5:2){a.pos=[o[0]-d,0,o[2]];a.pos[1]=terrainH(a.pos[0],a.pos[2]);b.pos=[o[0],terrainH(o[0],o[2]),o[2]];a.look=a.yaw=Math.atan2(1,0);b.look=b.yaw=Math.atan2(-1,0);a.vel=[0,0,0];b.vel=[0,0,0];SENSE.L.clear();if(senseSee(a,b)>0)far=d}return far};
  for(const e of G.ents){e.crouch=false;e.lt=null;if(!e.mon)e.tool=null}h.state='ok';if(v){v.state='ok';v.nvg=null;v.pos=[o[0]+300,0,o[2]]}m.pow=0;WX.force=0;DARK.force=3;WXN.force={r:0,w:.2,f:0,s:0,calm:0,shut:0,wet:0,hush:0,fl:0};
  out.mon=far(m,h);m.pow=1;out.monSight=far(m,h);m.pow=0;h.lt={k:'torch',lit:1,fuel:99};out.monTorch=far(m,h);h.lt=null;WXN.force.fl=1;out.monFlash=far(m,h);WXN.force.fl=0;
  m.pos=[o[0]+300,0,o[2]];if(v){m.eye=0;out.man=far(v,h);v.nvg={k:'nvg'};out.manNvg=far(v,h);v.nvg=null}out.stat=+nightReach(0).toFixed(1);out.statNvg=+nightReach(1).toFixed(1);out.fl=DARK.force=1;out.stat1=+nightReach(0).toFixed(1);
  DARK.force=null;WX.force=null;WXN.force=null;return out})()`);
console.log('     pitch black, how far (m):', JSON.stringify(pit));
check(pit.mon <= 5 && (pit.man ?? 0) <= 2.5, 'Pitch black: an AI, monster or person, makes out a still, unlit person only right in front of them', `${pit.mon}, ${pit.man}`);
check(pit.monSight >= 15 && pit.monTorch >= 40 && pit.monFlash >= 15 && (pit.manNvg ?? 99) >= 10, "Pitch black: the monster's sight, a burning torch, lightning and goggles work", [pit.monSight, pit.monTorch, pit.monFlash, pit.manNvg].join(', '));
check(pit.stat < 3 && pit.statNvg > 10 && pit.stat1 > 5, 'Pitch black: the numbers for what you wear say the same', [pit.stat, pit.statNvg, pit.stat1].join(', '));

/* ---- the opening: every torch already burning in the first frame ---- */
E(`hunters().forEach(h=>{h.lt={id:G.nid++,k:'torch',fuel:TORCH_T,lit:0}});cutStart(G.setup);0`);
check(J(`hunters().every(h=>!h.lt||h.lt.k!='torch'||h.lt.lit)`), 'the opening starts with every torch lit');

/* ---- the creature's night sight: on by default for a player's monster, off if the host turns it off ---- */
const mon = opt => {
  const s = nodeSim({wx: 1, seed: 'DARK2', ai: 0, hunters: 1, monsters: 0});
  s.ev(`startMatch({seed:'DARK2',opt:${JSON.stringify(opt)},solo:1,len:900,a:0,humans:1,ents:[{id:1,own:'me',name:'Me',mon:1},{id:2,ai:1,name:'H',ap:{}}]});0`);
  return s.json(`(()=>{const m=G.ents.find(e=>e.mon);return{pow:m.pow,eye:m.eye}})()`);
};
check(mon({}).pow == 1, "a player's monster starts the night with its night sight on");
check(!mon({mnv: false}).pow, 'with night sight switched off in setup it starts without it');

/* ---- foliage holds back heat: someone in thick bushes or tall grass glows less ---- */
const cov = J(`(()=>{let best=null,bc=0;for(let k=0;k<400&&bc<.5;k++){const a=k*2.4,r=20+k*1.5,x=Math.cos(a)*r,z=Math.sin(a)*r;const c=senseCover([x,0,z],1.75);if(c>bc){bc=c;best=[x,z]}}
  const h=hunters()[0];const keep=h.pos;h.pos=[best[0],terrainH(best[0],best[1]),best[1]];const inB=heatCover(h);h.pos=[__open[0],terrainH(__open[0],__open[1]),__open[1]];const out=heatCover(h);h.pos=keep;return{cover:+bc.toFixed(2),inB:+inB.toFixed(2),out:+out.toFixed(2)}})()`);
check(cov.inB < cov.out && cov.inB >= .5, 'in the bushes the heat shows dimmer, never less than half', JSON.stringify(cov));

console.log(fails ? `${fails} FAILED` : 'darkness ok');
process.exit(fails ? 1 : 0);
