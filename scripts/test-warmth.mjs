// Warmth (39w-warmth, owner message 270): how long people last in the winter cold by clothes, body and points. The number on the
// character screen is the time the woods give; a warm enough person never gets cold; summer knows none of it; and
// characters saved before it existed are who they were. No browser.
// Usage: node scripts/test-warmth.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const check = (ok, what, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what + (x !== undefined && (!ok || typeof x == 'string') ? ': ' + (typeof x == 'string' ? x : JSON.stringify(x)) : '')) };
const F = {sp: 2, str: 2, ey: 2, tg: 2, sta: 2, ft: 2, wi: 0};
const WHO = {
  'thin, short, barefoot': {...F, t: -.8, b: -1, sh: 3},
  'thin, in a shirt': {...F, b: -1},
  'average, in a shirt': {...F},
  'heavy, in a shirt': {...F, b: 1},
  'average, 4 points': {...F, sp: 1, str: 1, ey: 1, tg: 1, wm: 4},
  'average, warm clothes': {...F, ol: 5, hat: 5, sc: 1, gl: 2, sh: 2, top: 2},
  'heavy, warm clothes': {...F, b: 1, ol: 5, hat: 5, sc: 1, gl: 2, sh: 2, top: 2, sp: 1},
  'heavy, warm clothes, 5 points': {...F, b: 1, ol: 5, hat: 5, sc: 1, gl: 2, sh: 2, top: 2, sp: 1, str: 1, ey: 1, tg: 1, sta: 1, ft: 1, wm: 5},
};
const S = nodeSim({seed: 'WARM1', sea: 1, ai: 0, hunters: 1, rand: 3}), J = S.json;
S.ev(`window.__mk=o=>{const{t=0,...a}=o;return cleanAp({...a,h:hOfTall(1+TALL_SPAN*t,{sx:a.sx||0})})};
  /* a place in the open, far from any fire */ window.__open=(()=>{for(let k=0;k<4000;k++){const a=k*2.4,d=30+k*.1,x=cos(a)*d,z=sin(a)*d;if(!wxUnder([x,terrainH(x,z),z])&&waterAt(x,z)==null&&warmFires().every(f=>hypot(f[0]-x,f[2]-z)>40))return[x,terrainH(x,z),z]}})();
  /* minutes standing still until chilled through, and until dead (60: not in an hour) */
  window.__stand=(o,wx,mode)=>{const h=G.me;h.ap=__mk(o);G.setup={...G.setup,mode:mode||'classic',ents:G.setup.ents};G.t=1;h.state='ok';h.kst=0;h.how=null;h.life=maxLife(h);h.cold=0;h.lt=null;h.wd=h.wsw=h.wet=0;h.vel=[0,0,0];h.pos=[...__open];WXN.force={r:0,w:.4,f:0,s:0,calm:0,wet:0,fl:0,sn:0,...wx};WXN.nowT=null;WXN.rt=-1;
    let a=0,b=0,mx=0;for(let t=0;t<3600&&!b;t+=.5){coldStep(h,.5);mx=max(mx,h.cold);if(!a&&h.cold>=1)a=t/60;if(h.state=='dead')b=t/60}return[a||60,b||60,mx]};0`);
const R = {}; for (const k in WHO) { const o = JSON.stringify(WHO[k]); R[k] = {say: J(`heroStats(__mk(${o}),['you']).by.warm.total`), pts: J(`ptsUsed(__mk(${o}))`), calm: J(`__stand(${o},{})`), snow: J(`__stand(${o},{sn:.8,w:.5})`), night: J(`__stand(${o},{},'night')`)} }
const m1 = v => v >= 60 ? 'never ' : v.toFixed(1).padStart(4) + ' m';
console.log('     standing still in the open:      screen | chilled, dead: calm night | steady snow | Survive the night');
for (const k in R) { const r = R[k]; console.log('     ' + k.padEnd(31) + ' ' + (r.say >= 99 ? 'all night' : r.say.toFixed(1) + ' min').padStart(9) + ' | ' + [r.calm, r.snow, r.night].map(x => m1(x[0]) + ' ' + m1(x[1])).join(' | ')) }
const N = Object.keys(R), V = N.map(k => R[k].say);
check(V.every((v, i) => !i || v > V[i - 1] || i == 5 && v > V[2]), 'thin and bare < average < warm');
check(N.every(k => R[k].say >= 60 ? R[k].calm[0] == 60 : Math.abs(R[k].calm[0] - R[k].say) < R[k].say * .03 + .02), 'the screen says what the woods do', N.map(k => [k, R[k].say, R[k].calm[0]]));
const W = R[N[7]]; check(W.say == 99 && [W.calm, W.snow, W.night].every(x => x[1] == 60 && x[2] < .35), 'warm clothes, a heavy body and points: never cold in an hour, in snow, or in Survive the night', W);
const T = R[N[0]]; check(T.calm[1] < 12 && T.calm[0] > 3, 'thin and barefoot in a shirt: a fire matters', T);
check(R[N[2]].calm[0] > 8 && R[N[2]].calm[0] < 12, 'the average person has about ten minutes');
{ const f = J(`(()=>{const h=G.me;h.ap=__mk(${JSON.stringify(WHO[N[0]])});h.state='ok';h.cold=.9;const q=fireP(FIRES()[0]);h.pos=[q[0]+2,q[1],q[2]];let t=0;for(;t<200&&h.cold>.1;t++)coldStep(h,1);return t})()`); check(f < 40, 'and a fire warms them in under a minute', f + ' s') }
{ const x = J(`(()=>{const h=G.me,d=(o)=>{h.ap=__mk({b:-.2});h.lt=null;h.wd=h.wsw=0;h.state='ok';h.pos=[...__open];h.vel=[0,0,0];h.wet=0;WXN.force={r:0,w:0,f:0,s:0,calm:0,wet:0,fl:0,sn:0};Object.assign(h,o.h||{});if(o.w)Object.assign(WXN.force,o.w);WXN.nowT=null;WXN.rt=-1;h.cold=.5;return(coldNext(h,1)-.5)*1e4};G.setup={...G.setup,mode:'classic'};return{still:d({}),walk:d({h:{vel:[0,0,1.5]}}),run:d({h:{vel:[0,0,5]}}),wet:d({h:{wet:1}}),wind:d({w:{w:1}}),snow:d({w:{sn:1}})}})()`); check(x.run < x.walk && x.walk < x.still && x.wet > x.still * 1.3 && x.wind > x.still && x.snow > x.still, 'running, walking, wet clothes, wind and snow count as before', x) }
/* ---- a burning torch is a fire (owner message 280) ---- */
{ const x = J(`(()=>{const h=G.me,o=G.ents.find(e=>e!==h&&!e.mon)||Object.assign(mkHunter0({}),{id:77,ap:cleanAp({})}),had=G.ents.includes(o);if(!had)G.ents.push(o);const items=G.items,F=G.nid||1;
    /* minutes from cold c0 until warm (or chilled through), by who it is, what burns and where, the weather, the mode, on the host or a guest's page */
    const run=q=>{h.ap=__mk(q.ap||{sp:2,str:2,ey:2,tg:2,sta:2,ft:2,wi:0});h.state='ok';h.kst=0;h.how=null;h.life=maxLife(h);h.wd=h.wsw=0;h.wet=q.wet||0;h.vel=[0,0,0];h.pos=[...__open];h.cold=.6;h.lt=q.lt||null;o.lt=q.o||null;o.state='ok';o.pos=[__open[0]+(q.d??1),__open[1],__open[2]];G.items=q.it?[{id:9e6,p:[__open[0]+(q.d??1),__open[1],__open[2]],...q.it}]:[];
      G.setup={...G.setup,mode:q.mode||'classic'};WXN.force={r:0,w:.4,f:0,s:0,calm:0,wet:0,fl:0,sn:0,...q.wx};WXN.nowT=null;WXN.rt=-1;const H=G.host;if(q.guest)G.host=0;let t=0;for(;t<3600&&h.cold>.02&&h.cold<1;t+=.5)q.guest?coldFx(.5):coldStep(h,.5);G.host=H;return[h.cold>=1?'cold':h.cold<=.02?'warm':'same',t/60]};
    const L={k:'torch',lit:1,fuel:300},thin={sp:2,str:2,ey:2,tg:2,sta:2,ft:2,wi:0,t:-.8,b:-1,sh:3},R={
     'no flame':run({}),'torch in the hand':run({lt:L}),'the same, on the page of a guest':run({lt:L,guest:1}),'torch, Survive the night':run({lt:L,mode:'night'}),'torch, steady snow':run({lt:L,wx:{sn:.8,w:.5}}),'torch, thin and barefoot':run({lt:L,ap:thin}),
     'beside somebody with a torch (1 m)':run({o:L}),'four metres from them':run({o:L,d:4}),'by a torch that lies burning (1 m)':run({it:L}),'by one stuck in the ground (1 m)':run({it:{...L,st:1}}),'four metres from it':run({it:L,d:4}),
     'a torch that is out':run({lt:{...L,lit:0}}),'a burnt-out torch':run({lt:{...L,fuel:0}}),'a flashlight that is on':run({lt:{k:'flash',lit:1,fuel:300}}),'a torch that is out, lying there':run({it:{...L,lit:0}})};
    const q=fireP(FIRES()[0]);h.cold=.6;h.lt=o.lt=null;h.pos=[q[0]+2,q[1],q[2]];let t=0;for(;t<600&&h.cold>.02;t+=.5)coldStep(h,.5);R['a camp fire']=['warm',t/60];
    G.items=items;if(!had)G.ents.pop();h.cold=0;G.setup={...G.setup,mode:'classic'};return R})()`);
  console.log('     from more than half cold (.6), an average person standing still, until warm again or chilled through:'); for (const k in x) console.log('     ' + k.padEnd(37) + x[k][0] + ' after ' + x[k][1].toFixed(1) + ' min');
  const is = (k, w) => x[k][0] == w, N0 = x['no flame'];
  check(is('torch in the hand', 'warm') && x['torch in the hand'][1] > x['a camp fire'][1] * 5, 'a torch in the hand warms, slower than a camp fire', x);
  check(['torch, Survive the night', 'torch, steady snow', 'torch, thin and barefoot'].every(k => is(k, 'warm')), 'also in the hard mode, in snow, and thin and barefoot', x);
  check(Math.abs(x['the same, on the page of a guest'][1] - x['torch in the hand'][1]) < .1 && is('the same, on the page of a guest', 'warm'), 'a guest\'s page works out the same', x);
  check(['by a torch that lies burning (1 m)', 'by one stuck in the ground (1 m)', 'beside somebody with a torch (1 m)'].every(k => is(k, 'warm') && x[k][1] > x['torch in the hand'][1]), 'and those close to one, less', x);
  check(['a torch that is out', 'a burnt-out torch', 'a flashlight that is on', 'a torch that is out, lying there', 'four metres from them', 'four metres from it'].every(k => is(k, 'cold') && Math.abs(x[k][1] - N0[1]) < .1), 'out, burnt out, a flashlight or too far away: nothing', x) }
/* ---- shelters and fires (owner message 286): five minutes in each, thin and well dressed people, from half cold ---- */
{ const x = J(`(()=>{const h=G.me,items=G.items,o0=[...__open],R={},T={'thin, barefoot':{sp:2,str:2,ey:2,tg:2,sta:2,ft:2,wi:0,t:-.8,b:-1,sh:3},'warm clothes':{sp:2,str:2,ey:2,tg:2,sta:2,ft:2,wi:0,ol:5,hat:5,sc:1,gl:2,sh:2,top:2}};
    const five=(p,q)=>{const r=[];for(const k in T)for(const m of ['classic','night']){h.ap=__mk(T[k]);h.shl=null;h.state='ok';h.kst=0;h.how=null;h.life=maxLife(h);h.wd=h.wsw=0;h.wet=q.wet||0;h.vel=[0,0,0];h.pos=[...p];h.cold=q.c??.5;h.lt=q.lt||null;h.fh=null;G.items=q.it||[];if(q.fire)WARMS.push(()=>[q.fire]);
      G.setup={...G.setup,mode:m};WXN.force={r:0,w:.8,f:0,s:0,calm:0,wet:0,fl:0,sn:.4};WXN.nowT=null;WXN.rt=-1;let t=0;for(;t<300&&h.state!='dead';t+=.5)coldStep(h,.5);if(q.fire)WARMS.pop();r.push(h.state=='dead'?'dead':+h.cold.toFixed(2),+h.wet.toFixed(2))}return r};
    const at=(r,u,w,y=.1)=>{const[a,b]=toW(r,u,w);return[a,r.h+y,b]},S=t=>REGL.find(r=>r.S&&r.t==t&&(t!='camp'||tentUp(r)&&hypot(r.x-o0[0],r.z-o0[2])>30)),L={k:'torch',lit:1,fuel:300},add=(n,p,q={})=>{R[n]=[p?shelterOf(p):'none',...(p?five(p,q):[])]};
    add('in the open, wind and snow',o0);
    const cab=S('cabin'),barn=S('barn'),wreck=S('wreck'),W=wallsOf();
    add('in a cabin',cab&&at(cab,0,0));add('in a barn',barn&&at(barn,0,0));add('in a car',wreck&&at(wreck,-.28,.1,.5));
    const sl=(()=>{for(const l of PGRID.values())for(const P of l)if(P.k=='silo')return P})();if(sl)add('in the silo',[sl.x,sl.y+.1,sl.z]);const hs=S('house');if(hs)add('in the farmhouse',at(hs,0,-2,.3));
    /* a tent, its fire out */const cs=S('camp');if(cs){const F0=WARMS[0];WARMS[0]=()=>[];add('in a tent',at(cs,0,0,.1));WARMS[0]=F0}
    if(cab){W.set(wallKey(cab),{r:cab,rf:[[-9,-8,-9,-8]],holes:[],dm:{}});add('in a cabin torn open',at(cab,0,0));W.delete(wallKey(cab))}
    /* behind a barn's wall, with the wind from the other side */if(barn){const w0=WX.wd,a=toW(barn,-9,0),b=toW(barn,0,0),l=hypot(b[0]-a[0],b[1]-a[1]);WX.wd=[(a[0]-b[0])/l,(a[1]-b[1])/l];const p=at(barn,-(HOUSE.barn.w+.6),0);p[1]=terrainH(p[0],p[2]);add('behind a wall',p);WX.wd=w0}
    add('under a car',wreck&&at(wreck,0,.1,0));
    add('in a cabin, wet through',cab&&at(cab,0,0),{wet:1});add('in a cabin, wet, chilled through',cab&&at(cab,0,0),{wet:1,c:1.05});
    add('burning torch in the hand',o0,{lt:L});add('a torch burning on the ground, 1 m',o0,{it:[{...L,id:9e6,p:[o0[0]+1,o0[1],o0[2]]}]});add('a hand flare burning on the ground, 1 m',o0,{it:[{k:'flare',lit:1,fuel:60,id:9e6,p:[o0[0]+1,o0[1],o0[2]]}]});
    const F=(n,k,d)=>add(n,o0,{fire:[o0[0]+d,o0[1],o0[2],k]});F('a lantern, 1 m',.08,1);F('a small fire, 2 m',.5,2);F('a camp fire, 2 m',1,2);F('a camp fire, 5 m',1,5);F('a big fire, 2 m',2,2);F('a big fire, 8 m',2,8);
    /* and how long from half cold to warm */
    const until=q=>{h.ap=__mk(T['thin, barefoot']);h.shl=null;h.state='ok';h.life=maxLife(h);h.wet=0;h.pos=[...o0];h.cold=.5;h.lt=q.lt||null;G.items=[];if(q.fire)WARMS.push(()=>[q.fire]);G.setup={...G.setup,mode:'classic'};let t=0;for(;t<3600&&h.cold>.02;t+=.5)coldStep(h,.5);if(q.fire)WARMS.pop();return t},f=(k,d)=>({fire:[o0[0]+d,o0[1],o0[2],k]});
    const Q={torch:until({lt:L}),small:until(f(.5,2)),camp5:until(f(1,5)),camp:until(f(1,2)),big:until(f(2,2))};G.items=items;h.lt=null;h.cold=0;h.wet=0;h.state='ok';h.life=maxLife(h);G.setup={...G.setup,mode:'classic'};return{R,Q}})()`);
  console.log('     five minutes from half cold (.5), wind and some snow: thin and barefoot | warm clothes (in brackets: Survive the night)');
  for (const k in x.R) { const v = x.R[k]; console.log('     ' + k.padEnd(40) + (v[0] == 'none' ? 'not in these woods' : `${v[1]} (${v[3]}) | ${v[5]} (${v[7]})`)) }
  console.log('     thin and barefoot, from half cold to warm: ' + Object.entries(x.Q).map(([k, v]) => k + ' ' + v + ' s').join(', '));
  const cold = k => [1, 3, 5, 7].map(i => x.R[k][i]), IN = ['in a cabin', 'in a barn', 'in a car', 'in the silo', 'in the farmhouse', 'in a tent'].filter(k => x.R[k] && x.R[k][0] != 'none'), HALF = ['in a cabin torn open', 'behind a wall', 'under a car'].filter(k => x.R[k][0] != 'none');
  check(IN.length >= 4 && IN.every(k => x.R[k][0] == 2 && cold(k).every(v => v == .5)), 'inside, dry, the cold stops for everybody, in every mode, and does not go by itself', IN.map(k => [k, x.R[k]]));
  const op = cold('in the open, wind and snow'); check(HALF.length == 3 && HALF.every(k => x.R[k][0] == 1 && cold(k).every((v, i) => v > .5 && (op[i] == 'dead' || v - .5 < (op[i] - .5) * .4))), 'half out of the wind: much slower', HALF.map(k => [k, x.R[k]]));
  const w = x.R['in a cabin, wet through'], w1 = x.R['in a cabin, wet, chilled through']; check(cold('in a cabin, wet through').every(v => v > .5 && v < .9) && [2, 4, 6, 8].every(i => w[i] == 0) && cold('in a cabin, wet, chilled through').every(v => v == 1.05), 'wet clothes cool on inside, slowly, until they are dry; and nobody dies in there', [w, w1]);
  const FI = Object.keys(x.R).filter(k => /torch|flare|lantern|fire,/.test(k)); check(FI.length == 9 && FI.every(k => cold(k).every(v => v < .5)), 'by any fire everybody gets better, whoever they are', FI.map(k => [k, x.R[k]]));
  const q = x.Q; check(q.torch > q.small * 1.5 && q.small > q.camp * 1.5 && q.camp5 > q.camp * 1.5 && q.camp > q.big * 1.5, 'the bigger and the nearer, the faster', q);
  { const z = J(`(()=>{const h=G.me;h.ap=cleanAp({});h.wet=0;h.shl=null;h.pos=[...__open];h.wd=1;for(let i=0;i<8;i++)coldStep(h,.5);const a=h.wet;h.wd=0;let t=0;for(;t<900&&h.wet>0;t++)coldStep(h,1);const q=fireP(FIRES()[0]);h.wet=1;h.pos=[q[0]+1.8,q[1],q[2]];let u=0;for(;u<900&&h.wet>0;u++)coldStep(h,1);h.wet=h.cold=0;h.life=maxLife(h);h.state='ok';return[a,t,u]})()`); check(z[0] == 1 && z[1] > 180 && z[2] < 60, 'icy water soaks clothes; they dry in the open and much sooner by a fire', `${z[1]} s, ${z[2]} s`) } }
/* ---- moving, and jumping on the spot (owner message 292): played with the keys, real jumps ---- */
{ const x = J(`(()=>{const h=G.me,A={sp:2,str:2,ey:2,tg:2,sta:2,ft:2,wi:0},R={},items=G.items;G.items=[];
    const go=(n,q)=>{G.t=1;G.winner=null;h.ap=__mk(q.ap||A);h._hsk=null;h.state='ok';h.kst=0;h.how=null;h.life=maxLife(h);h.en=enMax(h);h.tired=false;h.wk=h.wkA=0;h.wet=q.wet||0;h.wd=h.wsw=0;h.shl=null;h.lt=h.tool=null;refreshHold(h);h.vel=[0,0,0];h.ground=true;h.wkG=1;h.crouch=h.prone=false;const p=q.p||__open;h.pos=[...p];h.cold=q.c??.95;h.getup=h.jp=h.dis=0;
      G.setup={...G.setup,mode:'classic'};WXN.force={r:0,w:.4,f:0,s:0,calm:0,wet:0,fl:0,sn:0,...q.wx};WXN.nowT=null;WXN.rt=-1;const c0=h.cold;let jumps=0,was=true,t=0;const N=(q.t||60)*30;
      for(let i=0;i<N;i++){const m=monsters()[0];if(m){m.ai=null;m.pos=[h.pos[0]+330,terrainH(h.pos[0]+330,h.pos[2]),h.pos[2]]}if(q.wet)h.wet=1;if(q.tired){h.en=min(h.en,10);h.tired=true}if(q.fresh)h.en=max(h.en,60);const I=q.I?q.I(i):{};T0+=1/30;simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,...I}});if(was&&!h.ground&&h.vel[1]>2.2)jumps++;was=h.ground;if(q.v)h.vel=[h.vel[0],h.vel[1],h.vel[2]];if(q.back)h.pos=[...p];h.life=max(h.life,50)}
      R[n]={d:+((h.cold-c0)/(q.t||60)*60).toFixed(4),end:+h.cold.toFixed(3),jumps,en:+h.en.toFixed(0)}};
    const jump=()=>({jump:1}),cab=REGL.find(r=>r.S&&r.t=='cabin'),ci=(()=>{const[a,b]=toW(cab,.9,1.2);return[a,surf(a,b,cab.h+.3),b]})();
    /* (walking and running are cut to the rule alone: the way would lead out of the open) */
    const rule=(v)=>{h.ap=__mk(A);h.shl=null;h.lt=null;h.wet=h.wk=0;h.wd=h.wsw=0;h.pos=[...__open];h.vel=[0,0,v];G.setup={...G.setup,mode:'classic'};WXN.force={r:0,w:.4,f:0,s:0,calm:0,wet:0,fl:0,sn:0};WXN.nowT=null;WXN.rt=-1;h.cold=.7;const d=(coldNext(h,1)-.7)*60;h.vel=[0,0,0];return{d:+d.toFixed(4),end:0,jumps:0}};
    R.still=rule(0);R.walking=rule(1.5);R.running=rule(5);go('jumping',{I:jump,t:120});go('jumping, crouch and up again all the time',{I:i=>({jump:i%2,stance:i%4<2?1:0}),t:60});go('crouch and up again, no jump',{I:i=>({stance:i%4<2?1:0}),t:60});
    go('jumping, out of breath',{I:jump,tired:1,t:60});go('jumping in a cabin',{I:jump,p:ci,back:0,t:120});go('jumping in a blizzard',{I:jump,wx:{sn:1,w:1},t:120});go('jumping, wet',{I:jump,wet:1,t:120});go('jumping, thin and barefoot',{I:jump,ap:{...A,t:-.8,b:-1,sh:3},t:120});go('jumping for ten minutes, from chilled through',{I:jump,c:1,t:600});go('jumping when only a little cold',{I:jump,c:.3,t:60});
    G.items=items;h.cold=h.wk=0;return R})()`);
  console.log('     how the cold changes in a minute, an average person in the open:'); for (const k in x) console.log('     ' + k.padEnd(46) + (x[k].d > 0 ? '+' : '') + x[k].d.toFixed(3) + (x[k].jumps ? `   (${x[k].jumps} jumps, ends at ${x[k].end})` : ''));
  const d = k => x[k].d; check(d('still') > d('walking') && d('walking') > d('running') && d('running') > 0 && d('jumping') < 0, 'standing still, walking, running, jumping: each better than the one before; only jumping wins some back', x);
  const L = x['jumping for ten minutes, from chilled through'], T1 = (1 - .5) / -d('jumping'); check(L.end >= .5 && L.end < .7 && T1 > 3, 'slowly, and never below half', `ten minutes: 1 to ${L.end}`); check(x['jumping when only a little cold'].end >= .3 && x['jumping when only a little cold'].end < .33, 'somebody only a little cold gets no warmer by it', x['jumping when only a little cold']);
  check(d('jumping, out of breath') > 0 && !x['jumping, out of breath'].jumps, 'out of breath: nothing', x['jumping, out of breath']); check(d('jumping in a cabin') < d('jumping'), 'indoors a bit better', x); check(['jumping in a blizzard', 'jumping, wet', 'jumping, thin and barefoot'].every(k => d(k) > d('jumping') + .02 && d(k) < d('still')), 'in a blizzard, wet or badly dressed it about holds', x);
  check(d('crouch and up again, no jump') > 0 && d('jumping, crouch and up again all the time') >= d('jumping') - .01, 'nothing to be had by crouching and getting up quickly', x) }
/* ---- characters from before ---- */
const old = [{sp: 5, str: 5, ey: 2, tg: 0, sta: 0, ft: 0}, {}, {sp: 4, str: 4, ey: 4, tg: 0, sta: 0, ft: 0, h: 1.08, b: 1}, {sp: 2, str: 2, ey: 2, tg: 2, sta: 2, ft: 2, h: .85, ol: 5}];
check(J(`${JSON.stringify(old)}.every(a=>{const c=cleanAp(a),f=['sp','str','ey','tg','sta','ft'];return c.wm===0&&ptsUsed(c)==f.reduce((s,k)=>s+c[k],0)&&ptsUsed(c)<=ptsOf(c)&&(ptsUsed({...AP0,...a})>ptsOf({...AP0,...a})||f.every(k=>c[k]==(a[k]??2)))})`), 'a character saved before Warmth, or from an older page, keeps every point and has none in Warmth');
check(J(`(()=>{const a=cleanAp({sp:2,str:2,ey:2,tg:2,sta:2,ft:2,wm:5});return ptsUsed(a)<=ptsOf(a)&&a.wm<=5})()`), 'points in Warmth come out of the same twelve');
/* ---- clothes: from thin to very warm in every place, men and women, all sizes (owner message 288) ---- */
{ const P = {'on the head': ['hat', [0, 2, 3, 1, 5]], 'face': ['f', [0, 1, 4]], 'neck': ['sc', [0, 1]], 'shirt': ['top', [1, 3, 0, 2]], 'over it': ['ol', [0, 1, 4, 3, 5]], 'hands': ['gl', [0, 3, 1, 2]], 'feet': ['sh', [3, 1, 0, 2]]};
  const x = J(`(()=>{const P=${JSON.stringify(P)},R={};for(const n in P){const[k,L]=P[n];R[n]=[];for(const sx of[0,1])for(const t of[-.9,0,.9])for(const b of[-1,0,1])R[n].push(L.map(i=>heroStats(wornAp(__mk({sx,t,b,wi:0,[k]:i})),['you']).by.warm.total));R[n].names=L.map(i=>APN[k][i])}return Object.fromEntries(Object.keys(P).map(n=>[n,{v:R[n],s:R[n].names}]))})()`);
  for (const n in x) console.log('     ' + n.padEnd(12) + x[n].s.map((s, i) => s + ' ' + x[n].v[4][i].toFixed(1)).join(', '));
  check(Object.values(x).every(p => p.v.length == 18 && p.v.every(v => v.every((m, i) => !i || m > v[i - 1]))), 'every place has a choice from thin to warm, for everybody, and the screen shows it') }
/* ---- summer ---- */
{ const Z = nodeSim({seed: 'WARM1', sea: 0, ai: 0, hunters: 1, rand: 3});
  const r = Z.json(`(()=>{const o=[],P=[cleanAp({sp:0,wm:5}),cleanAp({b:-1,sh:3})],A=heroStats(cleanAp({sp:0,wm:0}),['you']).by,B=heroStats(cleanAp({sp:0,wm:5}),['you']).by;for(const k in MODES)for(const p of P){const h=G.me;h.ap=p;h.cold=0;h.life=60;G.setup={...G.setup,mode:k};modeStep(30);if(h.cold||h.life<60)o.push(k)}return{o,d:Object.keys(A).filter(k=>A[k].total!=B[k].total)}})()`);
  check(!r.o.length && r.d.join() == 'warm', 'in summer nobody gets cold, and points in Warmth change nothing else', r) }
/* ---- AI people ---- */
{ const g = J(`(()=>{const L=[];for(let i=0;i<300;i++)L.push([randAp(),0]);return[L.map(x=>heroStats(wornAp(x[0]),['you']).by.warm.total),L.map(x=>heroStats(wornAp(winterAp(x[0])),['you']).by.warm.total)].map(a=>a.sort((x,y)=>x-y)).map(a=>[a[15],a[150],a[285]])})()`);
  check(g[1][1] > g[0][1] * 1.4 && g[1][0] < 20, 'AI people dress for a winter night, not all of them well', `minutes, coldest to warmest: ${g[1].map(x => x.toFixed(0)).join(', ')} (in summer clothes ${g[0].map(x => x.toFixed(0)).join(', ')})`) }
{ /* a cold one with a torch that is out, by a fire; one with a flashlight and a burning torch lying near; one with a burning torch and a flashlight lying near */
  const A = nodeSim({seed: 'WARM2', sea: 1, ai: 1, hunters: 2, rand: 5});
  const r = A.json(`(()=>{const out={},open=(()=>{for(let k=0;k<4000;k++){const a=k*2.4,d=60+k*.1,x=cos(a)*d,z=sin(a)*d;if(!wxUnder([x,terrainH(x,z),z])&&waterAt(x,z)==null&&warmFires().every(f=>hypot(f[0]-x,f[2]-z)>60))return[x,z]}})();
    const e=hunters().find(h=>h.ai);window.__I=window.__I||{};
    const go=(name,p,lt,it,kit)=>{for(const h of G.ents){h.vel=[0,0,0];if(h===e)continue;h.pos=[p[0]+330,0,p[1]+200];h.pos[1]=terrainH(h.pos[0],h.pos[2]);if(!h.mon){h.lt=null;refreshHold(h)}}
      e.ap=__mkA({sp:2,str:2,ey:2,tg:2,sta:2,ft:2,wi:0});e._hsk=null;e.state='ok';e.life=maxLife(e);e.cold=.5;e.tool=null;e.lt=lt&&{id:G.nid++,...lt};refreshHold(e);e.pos=[p[0],terrainH(...p),p[1]];e.fw=0;if(e.ai){e.ai.goal=null;e.ai.gt=0;e.ai.warm=0;e.ai.wrm=e.ai.mfg=null}e.pk=e.pk||{};e.pk.fkit=kit|0;G.mfAI=0;
      G.items=it?[{id:G.nid++,p:[p[0]+7,terrainH(p[0]+7,p[1])+.05,p[1]],q:[0,0,0,1],...it}]:[];let t=0,min=1,lit=0,n=0,wt=0;for(;t<100&&e.state!='dead';t+=1/30){for(const m of monsters()){m.pos=[p[0]+330,terrainH(p[0]+330,p[1]+200),p[1]+200]}__frame(1/30,{});n++;if(isLit(e.lt)){lit++;if(!wt)wt=t}min=Math.min(min,e.cold)}
      out[name]={from:+wt.toFixed(0),share:+(lit/n).toFixed(2),cold:+e.cold.toFixed(2),has:e.lt&&e.lt.k}};
    window.__mkA=o=>cleanAp(o);const f=fireP(FIRES()[0]);
    go('light',[f[0]+9,f[2]],{k:'torch',fuel:300,lit:0},null);go('take',open,{k:'flash',fuel:200,lit:1},{k:'torch',fuel:300,lit:1});go('keep',open,{k:'torch',fuel:300,lit:1},{k:'flash',fuel:200,lit:0});
    /* with a fire kit and nothing else about: they make a fire, and stay at it */const n0=mfAll().length;go('kit',open,{k:'flash',fuel:200,lit:1},null,2);out.kit.made=mfAll().length-n0;return out})()`);
  const hop = A.json(`(()=>{const e=hunters().find(h=>h.ai),J=th=>{const I={},a={threat:th&&{t:G.t-5,p:[0,0,0]}};e.cold=.8;e.en=90;coldHop(e,a,I);return I.jump|0};return[J(0),J(1)]})()`);
  check(hop[0] == 1 && hop[1] == 0, 'an AI person jumps on the spot when badly cold with no fire, but not with the monster about', hop);
  console.log('     AI people, half cold (.5), after 100 s: ' + JSON.stringify(r));
  check(r.light.share > .6, 'an AI person lights a torch that is out at a fire', r.light); check(r.take.share > .5 && r.take.has == 'torch', 'takes a burning torch rather than a flashlight', r.take); check(r.keep.share > .95, 'and keeps it, whatever else lies there', r.keep); check(r.kit.made > 0 && r.kit.cold < .3, 'one with a fire kit makes a fire and gets warm at it', r.kit) }
console.log(bad ? bad + ' FAILED' : 'warmth ok'); process.exit(bad ? 1 : 0);
