// The seasons (docs/work/seasons.md), in Node without a browser: the switch and the weathers each season has, the same
// world in both, winter weather that fits.
// Usage: node scripts/test-seasons.mjs [filter]
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const check = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (x !== undefined && !c ? ': ' + JSON.stringify(x) : '')); if (!c) bad++ };
const S = nodeSim({seed: 'SEA1', wx: 1, ai: 0, hunters: 2}), J = S.json, E = S.ev;

/* ---- the switch ---- */
check(J(`season()==SUMMER&&seaOf(null)==0&&seaOf({})==0&&seaOf({sea:1})==1&&seaOf({sea:'1'})==1&&seaOf({sea:7})==0`), 'summer unless winter is asked for');
check(J(`SEA.wx[0].join()`) == '0,1,2,3,4', 'summer has today\'s five weathers');
check(J(`SEA.wx[1].map(i=>seaWxName(1,i))`).join() == 'Changing,Clear and cold,Snow,Blizzard,Sleet,Freezing fog', 'winter has its own six', J(`SEA.wx[1].map(i=>seaWxName(1,i))`));
check(J(`[seaPick({wx:3,map:2},1),seaPick({wx:4},1),seaPick({wx:6,sea:1},0),seaPick({wx:1,sea:1},0)]`).map(o => o.sea + '/' + o.wx).join() == '1/0,1/4,0/0,0/1', 'a weather the other season lacks becomes Changing, the others stay');
check(J(`(()=>{const L=[];for(const s of[0,1])for(const w of[0,1,2,3,4,5,6,9,'x',null]){seaSet(s);G.setup.opt.wx=w;L.push(wxChoice())}seaSet(0);delete G.setup.opt.wx;return L})()`).join() == '0,1,2,3,4,0,0,0,0,0,0,1,2,0,4,5,6,0,0,0', 'an old or odd setup never brings a weather the season lacks');

/* ---- winter weather: snow falls, no thunder, and the same for everyone ---- */
const wx = c => J(`(()=>{seaSet(1);const o={sn:0,r:0,st:0,b:0,f:0,w:0,t:0,n:0};for(let k=0;k<30;k++){wxNight('w'+k,900,${c});for(let t=0;t<830;t+=4){o.n++;o.sn=max(o.sn,wxCh(9,t));o.r=max(o.r,wxCh(1,t));o.st=max(o.st,wxCh(3,t));o.f=max(o.f,wxCh(2,t));if(wxCh(9,t)>.15)o.t++;if(wxCh(9,t)>.85&&wxCh(0,t)>.8)o.b++}o.b0=(o.b0||0)+WXN.bolts.length}seaSet(0);o.t/=o.n;o.b/=o.n;return o})()`);
{ const a = wx(5), b = wx(6), c = wx(1), d = wx(2), e = wx(4), f = wx(0);
  check(a.sn > .6 && a.t > .75 && a.r == 0, 'Snow: it snows most of the night, and never rains', a);
  check(b.b > .4 && b.r == 0, 'Blizzard: thick snow in a hard wind', b);
  check(c.sn == 0 && c.r == 0, 'Clear and cold: nothing falls', c);
  check(d.r > .3 && d.sn > .15, 'Sleet: cold rain with snow in it', d);
  check(e.f > .8 && e.sn == 0, 'Freezing fog', e);
  check(f.t > .15 && f.t < .7, 'Changing: snow for a good part of the nights', f);
  check([a, b, c, d, e, f].every(q => q.st == 0 && q.b0 == 0), 'no thunder in the snow'); }
check(J(`(()=>{let m=0;for(let k=0;k<30;k++){wxNight('w'+k,900,k%5);for(let t=0;t<900;t+=9)m=max(m,wxCh(9,t))}return m})()`) == 0, 'no snow in summer');

/* ---- the same woods in both seasons ---- */
const world = s => J(`(()=>{loadWorld('SAMEWOODS',{map:1,obj:1,sea:${s}});let h=0;const mix=v=>{h=(h*31+Math.round(v*1000))|0};for(let x=-300;x<=300;x+=37)for(let z=-300;z<=300;z+=41){mix(terrainH(x,z));treesNear(x,z,t=>{mix(t.x);mix(t.z);mix(t.r);mix(t.h||0)});mix(surf(x,z,500))}for(const r of REGL)mix(r.x+r.z);for(const i of ITEMS)mix(i.pos?i.pos[0]:i.x||0);return[season(),h]})()`);
{ const a = world(0), b = world(1), c = world(0); check(a[0] == 0 && b[0] == 1 && a[1] == b[1] && a[1] == c[1], 'trunks, ground, houses and things lie in the same places in both seasons', [a, b, c]) }

console.log(bad ? bad + ' FAILED' : 'seasons ok'); process.exit(bad ? 1 : 0);
