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

/* ---- a winter night, played ---- */
{ const W = nodeSim({seed: 'WIN1', sea: 1, ai: 0, hunters: 3, rand: 4}), j = W.json, e = W.ev;
  check(j(`season()==1&&ICE.on==1&&WILS[4].k=='fox'`), 'a winter night is winter: ice on, no raccoons');
  /* somewhere open with deep snow, and a trail */
  e(`window.__deep=()=>{for(let k=0;k<6000;k++){const a=k*2.4,d=30+k*.03,x=cos(a)*d,z=sin(a)*d;let ok=waterAt(x,z)==null&&!structAt(x,z);for(let i=0;ok&&i<=12;i++){const Z=z+i;if(snowAt(x,Z)<.11||surf(x,Z,1e4)-terrainH(x,Z)>.01||waterAt(x,Z)!=null)ok=0;treesNear(x,Z,t=>{if(hypot(t.x-x,t.z-Z)<1.4)ok=0})}if(ok)return[x,z]}return null};
   window.__walk=(x,z,I,n)=>{const m=G.me;setState(m,'ok');m.en=100;m.life=100;m.vel=[0,0,0];m.pos=[x,surf(x,z,1e4),z];m.ground=true;m.rig=new Rig(0);m.rig.update(m,1/30,surf);const p=[...m.pos];for(let i=0;i<n;i++){__frame(1/30,{...IDLE,yaw:0,...I});trkStep(1/30)}return dist2(p,m.pos)};0`);
  const t = j(`(()=>{const o={},p=__deep();if(!p)return{};o.d=snowAt(...p);trkReset();o.run=__walk(p[0],p[1],{mz:1,run:1},60);o.n=TRK.n;const A=TRK.A;o.kinds=[...new Set(Array.from({length:TRK.n},(_,i)=>A[i*8+3]>>1))].join();o.dep=A[5];o.near=TRK.n?Math.max(...Array.from({length:TRK.n},(_,i)=>abs(A[i*8]-p[0]))):9;
   const w=wadeMul(G.me,1);o.w=w;o.loud=noiseOf({...G.me,vel:[0,0,4],pos:[p[0],terrainH(...p),p[1]],ground:true});const s=SEA.n;SEA.n=0;o.w0=wadeMul(G.me,1);o.loud0=noiseOf({...G.me,vel:[0,0,4],pos:[p[0],terrainH(...p),p[1]],ground:true});SEA.n=s;return o})()`);
  check(t.d > .1 && t.n >= 4 && t.n < 14 && t.kinds == '0', 'boots leave one print a step in deep snow', t); check(t.near < .35 && t.dep > .06, '  where the feet came down, as deep as the snow lets them', t);
  check(t.w < t.w0 && t.w > t.w0 * .8 && t.loud > t.loud0, 'deep snow is slower and louder to run in', t);
  const mk = j(`(()=>{const o={},p=__deep(),m=monsters()[0];trkReset();setState(m,'ok');m.vel=[0,0,7];m.yaw=m.look=0;m.ground=true;m.pos=[p[0],surf(...p,1e4),p[1]];m.rig=new Rig(true);for(let i=0;i<48;i++){m.pos[2]+=7/30;m.pos[1]=surf(m.pos[0],m.pos[2],1e4);m.rig.update(m,1/30,surf);trkStep(1/30)}
    const A=[...Array(TRK.n).keys()].map(i=>[...TRK.A.slice(i*8,i*8+4)]);o.k=A.map(a=>a[3]>>1).join();o.off=Math.max(...A.map(a=>abs(a[0]-p[0])));o.z=[Math.min(...A.map(a=>a[1]-p[1])),Math.max(...A.map(a=>a[1]-p[1]))];o.yaw=Math.max(...A.map(a=>abs(a[2])));trkReset();__walk(p[0],p[1],{mz:1},60);return o})()`);
  check(/2/.test(mk.k) && /3/.test(mk.k) && mk.off < 1.1 && mk.z[0] > -2 && mk.z[1] < 14, 'the creature leaves its feet and the hands it runs on, under itself', mk);
  const f = j(`(()=>{const o={};const i=0;o.a=trkLeft(i);WXN.force={...WXN.force,sn:1};o.f=snowFell(100);const t0=G.t;G.t+=120;o.b=trkLeft(i);G.t+=400;o.c=trkLeft(i);G.t=t0;WXN.force={...WXN.force,sn:0};
   const P=trkPack(),n=TRK.n,A=[...TRK.A.slice(0,n*8)];o.bytes=P.length;trkReset();trkUnpack(P);o.n=[n,TRK.n];o.err=Math.max(...A.map((v,k)=>k%8==2?abs(wrapA(v-TRK.A[k])):k%8==7?0:abs(v-TRK.A[k])));return o})()`);
  check(f.b < f.a && f.c == 0, 'falling snow fills a print, and then it is gone', f); check(f.n[0] == f.n[1] && f.err < .05, 'who joins late has the same tracks', f);
  const h = j(`(()=>{trkReset();for(let i=0;i<30000;i++)trkAdd(i*.01,0,0,0,1,1,.2,0);const P=trkPack();return{b:P.length,l:TRK.A.length/8,bad:(()=>{trkReset();try{trkUnpack('%%%');trkUnpack({});trkUnpack(0);return 0}catch(e){return 1}})()}})()`);
  check(h.l == 12000 && h.b < 36000 && !h.bad, 'the tracks have a fixed budget, and rubbish from the net is ignored', h);
  /* the pond */
  const p = j(`(()=>{const o={n:PONDS.length};let P=null;for(const Q of PONDS){const w=waterSample(Q.x,Q.z,WAo,0);if(w&&w.k==2){P=Q;break}}if(!P)return o;const m=G.me,M=monsters()[0];WICE.h.length=0;
   __walk(P.x,P.z,{},60);o.me=[m.kind,m.wL??null,r2(m.pos[1]-P.L)];o.holes=WICE.h.length;m.pos=[P.x+300,0,P.z];
   M.ai=null;setState(M,'ok');M.pos=[P.x,surf(P.x,P.z,1e4),P.z];M.vel=[0,0,0];M.ground=true;for(let i=0;i<60;i++)__frame(1/30,{});o.mon=WICE.h.length;o.wl=M.wL!=null;const X=JSON.parse(JSON.stringify(spansPack()));iceReset();spansUnpack(X);o.back=WICE.h.length;o.plan=(WICE.mon=1,waterInfo(P.x+3,P.z)!=null);WICE.mon=0;return o})()`);
  check(p.n > 0 && p.me && p.me[0] == 'ice' && p.holes == 0, 'pond ice bears a person', p); check(p.mon > 0 && p.wl, '  and not the creature', p); check(p.back == p.mon, '  the hole is there for who joins late', p); check(p.plan === true, '  the AI creature plans round it');
  const c = j(`(()=>{const m=G.me,o={},s=__deep();m.ap={...m.ap,ol:0,sc:0,hat:0,f:0,top:0};m.lt=null;m.pos=[s[0],terrainH(...s),s[1]];m.vel=[0,0,0];o.r=chillRate(m);m.ap={...m.ap,ol:1,sc:1,hat:1};o.w=chillRate(m);const r=REGL.find(r=>r.t=='camp'&&campLit(r));if(r){const q=fireP(r);m.pos=[q[0]+2,q[1],q[2]];o.f=chillRate(m)}return o})()`);
  check(c.r > 0 && c.w < c.r * .7 && (c.f == null || c.f < 0), 'the cold creeps in, warm clothes hold it off, a fire drives it out', c);
}
{ const o = J(`(()=>{seaSet(0);trkReset();return{q:snowQ(10,10),s:snowAt(10,10),i:ICE.on,k:WILS[4].k,p:trkPack()}})()`); check(o.q == 0 && o.s == 0 && o.i == 0 && o.k == 'coon' && o.p == 0, 'summer has no snow, no ice and no tracks', o) }

console.log(bad ? bad + ' FAILED' : 'seasons ok'); process.exit(bad ? 1 : 0);
