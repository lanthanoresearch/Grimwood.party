// The Shrike played in the browser with the game's own keys, picture by picture (docs/work/shrike.md): on the ground, taking off, high up from
// behind and through its own eyes, looking straight down, the fall on somebody, carrying. touch=1: a phone, with the buttons it has then.
// Usage: node scripts/shots-shrike-play.mjs [out=dir] [w=960 h=540] [touch=1] [fp=0] [only=ground,up,down,fall,carry] [q=low] [seed=5]   (after node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = arg('out', '.shots-shrike-play'), P = k => arg('only', 'ground,up,down,fall,carry').split(',').includes(k), T = +arg('touch', 0);
const g = await boot({out, role: 'm', w: +arg('w', 960), h: +arg('h', 540), touch: !!T, mobile: !!T, day: false, quality: arg('q', 'low'), seed: +arg('seed', 5), pre: `SET.mk='f';SET.max=4;SET.mon=1;SET.wake=0;SET.opt={...SET.opt,dark:0,wx:1};S.fp=${+arg('fp', 0)}`});
const E = g.E, J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
await E(`globalThis.__m=G.me;for(const e of G.ents)if(e!==__m){e.ai=null}coach.on=0;$('tip').hidden=true;globalThis.__q=(()=>{const m=__m;for(let i=0;i<6000;i++){const a=i*2.4,r=12+i*.1,x=m.pos[0]*.5+sin(a)*r,z=m.pos[2]*.5+cos(a)*r,p=[x,terrainH(x,z),z];if(rimDist(x,z)>-60||deepAt(p)||coverOver(p))continue;let f=1;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<7)f=0});if(f&&!structNear(x,z,14))return p}})();
 hunters().forEach((h,i)=>{h.pos=[__q[0]+(i?250+i*9:1),0,__q[2]+(i?0:7)];h.pos[1]=terrainH(h.pos[0],h.pos[2])});__m.pos=[...__q];__m.vel=[0,0,0];IN.yaw=0;IN.pitch=-.1;0`);
const step = async (n, d = '{}') => { await E(`Object.assign(IN.d,${d});0`); await g.tick(n) }, say = async w => console.log(w, JSON.stringify(await J(`({h:+(__m.pos[1]-terrainH(__m.pos[0],__m.pos[2])).toFixed(1),air:wingOf(__m).air,st:__m.state,dive:wingOf(__m).dive,v:hunters().map(h=>h.state+':'+round(h.life)),pr:$('prt').textContent,msg:$('msg').textContent,say:shrikeSay(__m)})`)));
await step(20); if (P('ground')) { await g.shot('1-ground'); await say('ground') }
await E(`IN.e.q=1;0`); await step(14); if (P('up')) { await g.shot('2-off'); await say('off') } await step(75, '{jump:1}'); await step(20, '{jump:0}'); if (P('up')) { await g.shot('3-high'); await say('high') }
await E(`{const h=hunters()[0],d=sub(add(h.pos,[0,.9,0]),add(__m.pos,[0,3.6,0]));IN.yaw=atan2(d[0],d[2]);IN.pitch=-1.1}0`); await step(12); if (P('down')) { await g.shot('4-down'); await say('down') }
if (P('fall')) { for (let i = 0; i < 12 && !await E(`+(SHP.s=='d')`); i++) { await E(`IN.pitch=-.7-${i}*.045;0`); await step(5) } await g.shot('5-aim'); await say('aim'); await E(`IN.e.atk=1;0`); await step(12); await g.shot('6-falling'); await say('falling'); await step(18); await g.shot('7-landed'); await say('landed'); await step(60) }
if (P('carry')) { await E(`{const h=hunters()[1]||hunters()[0];wingOf(__m).air||(IN.e.q=1);h.life=100;setState(h,'ok');__m.pos=[__q[0],__q[1]+3,__q[2]];__m.vel=[0,0,0];h.pos=[__m.pos[0]+sin(IN.yaw)*4,0,__m.pos[2]+cos(IN.yaw)*4];h.pos[1]=terrainH(h.pos[0],h.pos[2])}IN.pitch=-.4;0`); await step(24); await g.shot('8-near'); await say('near'); await E(`IN.e.grab=1;0`); await step(24); await say('snatch'); await step(20, '{jump:1}'); await g.shot('9-carry'); await say('carry') }
await g.close();
