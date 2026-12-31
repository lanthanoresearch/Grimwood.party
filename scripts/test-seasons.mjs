// The seasons (docs/work/seasons.md), in Node without a browser: the switch and the weathers each season has, the same
// world in both, winter weather that fits.
// Usage: node scripts/test-seasons.mjs [filter]
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const check = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (x !== undefined && !c ? ': ' + JSON.stringify(x) : '')); if (!c) bad++ };
const S = nodeSim({seed: 'SEA1', wx: 1, ai: 0, hunters: 2}), J = S.json, E = S.ev;

/* ---- the switch ---- */
check(J(`season()==SUMMER&&[null,{},{sea:0},{sea:2},{sea:-1},{sea:'x'},{sea:null},{sea:[]}].every(o=>seaOf(o)==0)&&seaOf({sea:1})==1&&seaOf({sea:'1'})==1`), 'summer unless winter is asked for, and nothing else can be asked for');
check(J(`SEA.names.join()`) == 'Summer,Winter' && J(`[lookOf(0),lookOf(1)===WIN]`).join() == ',true' && J(`[0,1,2,7,-1].map(n=>(seaSet(n),SEA.n)).join('')`) == '01000' && J(`(seaSet(0),1)`), 'there are only the two');
check((await import('node:fs')).readFileSync(new URL('../src/html/body.html', import.meta.url), 'utf8').match(/id="sSea".*?<\/div>/)[0].match(/data-v/g).length == 2, 'the setup offers two, and no month');
/* setups, nights and codes saved while there were months */
check(J(`[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>seaOf({mo:m})).join('')`) == '110000000001' && J(`[{mo:0,md:1},{mo:0,md:7},{mo:0},{mo:'12'},{mo:13},{mo:'x'},{sea:0,mo:1}].map(seaOf).join('')`) == '1001001', 'an old month: December, January and February are winter, everything else summer');
check(J(`(()=>{const a=seaPick({sea:0,mo:1,md:3,wx:5,map:2},seaOf({mo:1}));return a.sea==1&&!('mo' in a)&&!('md' in a)&&a.wx==5&&a.map==2})()`), '  and it is saved as a season from then on');
check(J(`(()=>{const D=Date,L=[];try{for(const m of[0,6,11]){Date=class extends D{getMonth(){return m}};L.push(seaOf({}),seaOf({sea:1}),seaOf({mo:0}))}}finally{Date=D}return L.join('')})()`) == '010010010', 'the date of the day changes nothing');
check(J(`(()=>{const g=pubGame(5),o={...SET_DEF.opt};return seaOf(o)==0&&seaOf({...o,...g})==0})()`), 'the public game is summer');
check(J(`SEA.wx[0].join()`) == '0,1,2,3,4', 'summer has today\'s five weathers');
check(J(`SEA.wx[1].map(i=>seaWxName(1,i))`).join() == 'Changing,Clear,Snow,Blizzard,Sleet,Icy fog', 'winter has its own six', J(`SEA.wx[1].map(i=>seaWxName(1,i))`));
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
  /* somebody dead lies in their own hollow, wherever they rolled */
  const lie = j(`(()=>{const m=G.me,s=__deep(),T=trkAdd,L=[],A0=[m.state,m.life];m.state='ok';m.life=maxLife(m);m.pos=[s[0],terrainH(...s),s[1]];m.vel=[2.5,0,1];for(let i=0;i<20;i++){__frame(1/30,{mz:1,run:1});trkStep(1/30)}trkAdd=(x,z,a,k,...r)=>{if(k==TK.fall)L.push([x,z]);T(x,z,a,k,...r)};killH(m,'cold');for(let i=0;i<30*8;i++){__frame(1/30,{});trkStep(1/30)}trkAdd=T;
   const p=m.rig.w.pel,h=m.rig.w.hea,l=L[L.length-1],o={n:L.length,off:l?hypot((p[0]+h[0])/2-l[0],(p[2]+h[2])/2-l[1]):9,first:L[0]?hypot((p[0]+h[0])/2-L[0][0],(p[2]+h[2])/2-L[0][1]):9};m.how=null;m.kst=0;m.frozen=0;m.deadT=0;m.rig=new Rig(m.mon);setState(m,'ok');m.life=maxLife(m);return o})()`);
  check(lie.n >= 1 && lie.n < 5 && lie.off < .25, '  a body lies in the hollow it made', `${lie.off.toFixed(2)} m off at rest, ${lie.first.toFixed(2)} m where it first went down`);
  /* ---- the cold ---- */
  const c = j(`(()=>{const m=G.me,o={},s=__deep(),d=()=>{m.cold=.5;return (coldNext(m,1)-.5)*1000};m.ap=wornAp(cleanAp({...AP0}));m.lt=null;m.fh=null;m.shl=null;m.wet=m.wd=m.wsw=0;m.pos=[s[0],terrainH(...s),s[1]];m.vel=[0,0,0];o.r=d();m.vel=[0,0,1.5];o.walk=d();m.vel=[0,0,0];m.lt={k:'torch',lit:1,fuel:99};o.torch=d();m.lt=null;m.wd=1;o.icy=d();m.wd=0;
   m.ap=wornAp(cleanAp({...AP0,ol:5,hat:5,gl:2,sc:1}));o.w=d();const h=REGL.find(r=>r.t=='cabin');const[X,Z]=toW(h,0,0);m.pos=[X,h.h+.1,Z];o.hut=shelterOf(m.pos)==2?d():null;const q=fireP(FIRES()[0]);m.pos=[q[0]+2,q[1],q[2]];o.f=d();
   WARMS.push(()=>[[s[0]+1,terrainH(...s),s[1]]]);m.pos=[s[0],terrainH(...s),s[1]];o.mine=[warmAt(m),!!nearWarm(m.pos,5)];WARMS.pop();o.no=warmAt(m);return o})()`);
  check(c.r > 0 && c.w < c.r * .8 && c.walk < c.r * .7 && c.torch < c.r * .5 && c.icy > c.r * 5, 'the cold creeps in; warm clothes, walking and a torch hold it off; icy water is far worse', c);
  check(c.f < -20 && c.hut === 0, '  a fire drives it out, inside a hut it stops', c); check(c.mine[0] == 2 && c.mine[1] && c.no == 0, '  another fire on the list of warm things warms as well', c);
  /* the frost at the edge of the view: hardly there at first, never far in before it is dangerous, and a flame melts it */
  const fr = j(`[frostFor(.3,0),frostFor(.5,0),frostFor(.75,0),frostFor(.9,0),frostFor(1,0),frostFor(1.2,0),frostFor(.9,3.2),frostFor(.9,18)].map(v=>+v.toFixed(3))`);
  check(fr[0] == 0 && fr[1] < .12 && fr[3] < .45 && fr[4] < .65 && fr[5] > .9 && fr[6] < fr[3] * .45 && fr[7] < fr[3] * .2, '  the frost is a breath at the edge first, closes in only when it is dangerous, and a torch or a fire melts it', fr);
  /* what it does, how long it takes, and how it ends */
  const z = j(`(()=>{const m=G.me,s=__deep(),o={ev:[],say:[]},E0=emit,S0=say;m.ap=wornAp(cleanAp({...AP0}));m.lt=null;m.wd=m.wsw=m.wet=0;m.wound=[0,0,0,0];m.gore=0;m.state='ok';m.life=maxLife(m);m.en=enMax(m);m.vel=[0,0,0];m.cold=0;m.pos=[s[0],terrainH(...s),s[1]];o.w0=wadeMul(m,1);o.cap0=coldCap(m);
    const b0=G.blood.length;emit=(k,a)=>{o.ev.push(k+(a&&a.n?':'+a.n:''));};say=t=>{o.say.push(t)};let t=0;try{for(;t<3000&&m.state!='dead';t+=.25){G.t+=.25;const c0=m.cold;coldStep(m,.25);coldFx(.25);if(c0<.35&&m.cold>=.35)o.shiver=t;if(c0<1&&m.cold>=1){o.one=t;o.w1=wadeMul(m,1);o.cap1=coldCap(m);o.foot=1;o.see=[COLDV.f,COLDV.p,COLDV.q]}if(m.cold>=1&&m.life<20&&!o.red){o.red=[m.life,lifeSeen(m),m.frz]}}}finally{emit=E0;say=S0}
    o.t=t;o.how=m.how;o.gore=m.gore;o.blood=G.blood.length-b0;o.pack=packEnt(m).hw;o.frost=frostOn({...m,deadT:60});return o})()`);
  check(z.shiver > 150 && z.one > 480 && z.t > z.one + 150 && z.t < 1500, 'standing still in a shirt: shivers after minutes, chilled through after ten, dead minutes after that', z);
  check(z.w1 < z.w0 * .85 && z.cap1 < z.cap0 * .75 && z.see[0] > .5 && z.see[1] > .5, '  legs and breath give out, frost grows in, the view pales', z);
  check(z.say.length == 0, '  and nothing is ever said about it', z); check(z.red && z.red[0] < 20 && z.red[1] > 60, '  the view does not go red', z);
  check(z.how == 'cold' && !z.blood && z.gore == 0 && !z.ev.some(e => /blood|grunt|scream|die|hit/.test(e)) && z.ev.includes('dead') && z.pack == 'cold' && z.frost > .5, '  they die without blood, wound or cry, and frost lies on them', z);
}
/* the same night a second time on one page (somebody leaves and comes back): the snow is counted anew, not lost with the tracks */
{ const o = J(`(()=>{seaSet(1);const F=WXN.force;WXN.force=null;wxNight('again',900,5);const a=snowFell(300);trkReset();let b;try{b=snowFell(300)}catch(e){b=e.message}WXN.force=F;return{a,b}})()`); check(o.a > 0 && o.b === o.a, 'the same winter night again on one page keeps its snowfall', o) }
{ const o = J(`(()=>{seaSet(0);trkReset();return{q:snowQ(10,10),s:snowAt(10,10),i:ICE.on,k:WILS[4].k,p:trkPack()}})()`); check(o.q == 0 && o.s == 0 && o.i == 0 && o.k == 'coon' && o.p == 0, 'summer has no snow, no ice and no tracks', o) }

/* ---- in summer there is none of it, in any mode ---- */
for (const sea of [1, 0]) {
  const W = nodeSim({seed: 'SUM' + sea, sea, ai: 0, hunters: 3, rand: 4});
  const r = W.json(`(()=>{const o={};for(const k in MODES)for(const mon of[1,0]){G.setup={...G.setup,mode:k,len:0,last:1,ents:G.setup.ents.filter(e=>mon||!e.mon)};G.inf=1;G.t=2000;let c=0;for(const h of hunters()){h.cold=0;h.life=60}try{modeStep(5)}catch(e){o['error '+k+mon]=e.message}coldFx(5);for(const h of hunters())c=max(c,h.cold||0,60-h.life,h.state=='dead'?1:0);if(c||coldOn()||COLDV.f||COLDV.p)o[k+mon]=c}
    G.t=5;const e=G.me;e.state='ok';e.life=100;e.cold=0;env.amU=env.amU||[.1,.1,.1];FX.parts.length=0;const n=0;for(let i=0;i<300;i++){__frame(1/30,{});CAMV.pos=[e.pos[0],e.pos[1]+1.5,e.pos[2]+3];winterBreath(1/30,[])}
    return{o,on:coldOn(),br:FX.parts.length-n,snow:snowAt(20,20)+snowQ(20,20),ice:ICE.on,sn:wxAt().sn||0,h:Object.keys(MODES).length}})()`);
  if (sea) { check(Object.keys(r.o).filter(k => /^\w+$/.test(k)).length == r.h * 2 && r.on && r.br > 0 && r.ice, 'winter: cold in every mode, breath and ice (the same check, turned round)', r); continue }
  check(!Object.keys(r.o).length && !r.on && r.br == 0 && !r.snow && !r.ice && !r.sn && r.h >= 5, 'summer: no cold, no breath, no snow, no ice, in every mode', r);
}

console.log(bad ? bad + ' FAILED' : 'seasons ok'); process.exit(bad ? 1 : 0);
