// The night's weather without a browser (docs/work/weather.md): the same seed gives the same weather, about half the
// nights stay dry, calm spells come in most nights, nothing jumps, roofs keep things dry, and hearing, sight, heat and a
// carried torch follow the weather for everyone. Runs the game's own code in Node (lib-node-sim).
// Usage: node scripts/test-weather.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0;
const check = (ok, what, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (got !== undefined ? '   (' + got + ')' : '')); if (!ok) fails++ };
const S = nodeSim({wx: 1, seed: 'WX1', ai: 0, hunters: 2}), J = S.json, E = S.ev;

check(J(`(()=>{const ph=G.phase;G.phase='menu';WXN.nowT=null;const a=wxAt(),v=a.r==0&&a.f==0&&wxEar()==1&&wxSee()==1&&wxHeat()==1;G.phase=ph;WXN.nowT=null;return v})()`), 'in the menu everything is neutral');
/* two players: one there from the start, one who joins late and knows only the setup and the clock */
check(J(`(()=>{const at=()=>[17,130.4,402.2,611,833].map(t=>{const w=wxAt(t);return[w.w,w.r,w.f,w.s,w.calm,w.wet,w.hush,w.fl,wxMoonAt([40,2,9],t)]});
 const T=G.t;wxAt(0);const a=JSON.stringify(at());WX.seed=null;WX.ev=[];WXN.T=null;WXN.bolts=[];WXN.kS=null;WXN.nowT=null;const b=JSON.stringify(at());WXN.nowT=null;return a==b&&a.length>80})()`), 'someone who joins late has the same weather as everyone else, from the setup and the clock alone');
/* 200 nights of 15 minutes */
const N = J(`(()=>{const o={wet:0,storm:0,fog:0,calm:0,two:0,jump:0,calmRain:0,calmLen:[1e9,0],shutOK:1,wetLag:0,phOK:1};
 for(let k=0;k<200;k++){wxNight('n'+k,900,0);const T=WXN.T;let mr=0,ms=0,mf=0,mc=0;
  for(let i=0;i<WXN.n;i++){const q=i*WXK,t=i*WXT;if(t>900)break;mr=max(mr,T[q+1]);ms=max(ms,T[q+3]);mf=max(mf,T[q+2]);mc=max(mc,T[q+4]);
   if(i)for(const c of[0,1,2,3,4,5,6])o.jump=max(o.jump,abs(T[q+c]-T[q+c-WXK]));if(T[q+1]>.3&&T[q+5]<.8)o.shutOK=0;if(i&&T[q+7]<=T[q+7-WXK])o.phOK=0;if(T[q+4]>.95)o.calmRain=max(o.calmRain,T[q+1],T[q])}
  if(mr>.15||mf>.6)o.heavy=(o.heavy||0)+1;if(mr>.15)o.wet++;if(ms>.5)o.storm++;if(mf>.6)o.fog++;if(mc>.9)o.calm++;if(WXN.calm.length>1)o.two++;for(const c of WXN.calm)o.calmLen=[min(o.calmLen[0],c.b-c.a),max(o.calmLen[1],c.b-c.a)]}
 return o})()`);
console.log('     of 200 nights: rain', N.wet, ' storm', N.storm, ' thick fog', N.fog, ' a calm spell', N.calm, ' two', N.two, ' biggest step in 2 s', N.jump.toFixed(2));
check(N.heavy >= 165 && N.heavy <= 192, 'about nine nights in ten have heavy weather (owner msg 161)', N.heavy);
check(N.storm >= 4 && N.storm <= 40, 'a storm is rare', N.storm);
check(N.calm >= 160, 'calm spells come in most nights', N.calm);
check(N.calmLen[0] >= 39 && N.calmLen[1] <= 121, 'a calm lasts 40 to 120 s', N.calmLen.map(Math.round).join('-'));
check(N.calmRain < .1, 'in a calm nothing moves and nothing falls', N.calmRain.toFixed(2));
check(N.jump < .24, 'nothing changes with a jump', N.jump.toFixed(3));
check(N.shutOK && N.phOK, 'rain falls from a closed sky; the gusts only move on');
check(J(`(()=>{const f=()=>{wxNight('SAME',900,0);let s='';for(let t=0;t<900;t+=37)s+=JSON.stringify(wxCh(1,t))+wxCh(0,t);return s+JSON.stringify(WXN.bolts)};return f()==f()})()`), 'the same seed gives the same night');
for (const [v, n, c] of [[1, 'Clear', 'mr<.01&&ms==0&&mf<.4'], [2, 'Rain', 'rs>.45'], [3, 'Storm', 'ms>.7&&rs>.5'], [4, 'Fog', 'mf>.8&&mr<.01']])
  check(J(`(()=>{for(let k=0;k<12;k++){wxNight('c'+k,900,${v});let mr=0,ms=0,mf=0,rs=0,m=0;for(let t=0;t<830;t+=4){const r=wxCh(1,t);mr=max(mr,r);ms=max(ms,wxCh(3,t));mf=max(mf,wxCh(2,t));if(r>.15)rs++;m++}rs/=m;if(!(${c}))return 0}return 1})()`), 'the Weather choice ' + n + ' is that');
check(J(`(()=>{wxNight('L',1e7,0);const a=wxCh(0,50000);wxInit('L',1e7);return isFinite(a)&&WX.ev.length<200&&WXN.n<4000})()`), 'an endless night has weather too, and stays small');
check(J(`(()=>{G.setup.opt.wx=3;wxInit('ST1',900);wxNight('ST1',900,3);let m=0;for(let t=60;t<800;t+=.05)m=max(m,wxFlash(t,0));let s=0;for(let t=60;t<800;t+=.05)s=max(s,wxFlash(t,1));delete G.setup.opt.wx;return WXN.bolts.length>8&&m>.5&&s<=.46})()`), 'a storm has lightning; with less motion on it is soft');

/* rain and a storm are two different things (owner: "make sure theres a difference between storm and rain") */
const D2 = J(`(()=>{const o={};for(const[n,v]of[['rain',2],['storm',3]]){let r=0,w=0,m=0,lean=0,lo=9,hi=0,bolts=0,near=0,out=0,k0=0;
 for(let k=0;k<20;k++){wxNight('d'+k,900,v);bolts+=WXN.bolts.length;near+=WXN.bolts.filter(b=>b.d<1300).length;let rw=0;
  for(let t=60;t<840;t+=2){const a=wxCh(0,t),b=wxCh(1,t),s=wxCh(3,t);rw+=2*smooth(.5,1,b)/80;if(b<.2||(v==3&&s<.8))continue;r+=b;w+=a;m++;lo=min(lo,b);hi=max(hi,b);WXN.force={r:b,w:a,s,ph:wxCh(7,t)};WXN.nowT=null;wxAt(t);lean+=wxLean(3,9)}
  WXN.force=null;WXN.nowT=null;out+=rw>1}
 o[n]={r:r/m,w:w/m,lean:lean/m,lo,hi,bolts:bolts/20,near:near/20,out}}return o})()`);
console.log('     rain and storm:', JSON.stringify(D2, (k, v) => typeof v == 'number' ? +v.toFixed(2) : v));
check(D2.storm.w > 2 * D2.rain.w && D2.storm.r > 1.2 * D2.rain.r, 'a storm blows more than twice as hard as rain, and rains harder');
check(D2.storm.lean > 3 * D2.rain.lean && D2.rain.lean < .25, 'rain falls nearly straight; a storm drives it sideways', D2.rain.lean.toFixed(2) + ' / ' + D2.storm.lean.toFixed(2) + ' m for each m it falls');
check(D2.storm.lo < .7 && D2.storm.hi > .95, 'a storm comes in squalls: it lets up and hits again');
check(D2.rain.bolts == 0 && D2.storm.bolts > 25 && D2.storm.near > 6, 'no lightning in plain rain; in a storm a third of it strikes close by', D2.storm.bolts + ' a night, near ' + D2.storm.near);
/* the flashing itself, looked at every hundredth of a second: never more than two flashes in any second, none of them a jump */
const FL = J(`(()=>{const o={max:0,rise:9,soft:0,softStep:0,same:1};for(let k=0;k<8;k++){wxNight('f'+k,900,3);const up=[];let p=0,on=0,t0=0,sp=0;
 for(let t=0;t<880;t+=.01){const v=wxFlash(t,0),s=wxFlash(t,1);if(v>p+1e-6){if(!on){on=1;t0=t;up.push(t)}}else if(on){on=0;if(p>.3)o.rise=min(o.rise,t-t0)}p=v;o.soft=max(o.soft,s);o.softStep=max(o.softStep,abs(s-sp));sp=s}
 for(let i=0;i<up.length;i++)o.max=max(o.max,up.filter(t=>t>=up[i]&&t<up[i]+1).length)}return o})()`);
check(FL.max <= 2 && FL.rise >= .035, 'lightning never flickers: at most two flashes in a second', JSON.stringify(FL));
check(FL.soft < .46 && FL.softStep < .015, 'soft lightning is a slow, dim glow');
check(J(`(()=>{S.softl=true;const a=wxSoft();S.softl=false;S.calm=true;const b=wxSoft();S.calm=false;return a&&b&&!wxSoft()})()`), 'the Soft lightning and the Less motion setting both make it soft');
check(J(`(()=>{const F=WXN.force;WXN.force=null;G.setup.opt.wx=3;wxNight(WX.seed||'x',900,3);const b=WXN.bolts[3],g=()=>{WXN.nowT=null;const w=wxAt(b.t+.05);return[w.fl,w.fg]};const a=g();S.softl=true;const c=g();S.softl=false;delete G.setup.opt.wx;WXN.force=F;WXN.T=null;WXN.kS=null;WXN.nowT=null;return a[1]==c[1]&&c[0]<a[0]})()`), 'what the AI sees by does not follow a page\'s own setting');
check(J(`WX_SAY.length==5&&/thunder/.test(WX_SAY[2])&&/[Ll]ightning/.test(WX_SAY[3])&&/torch/.test(WX_SAY[3])&&/Blizzard/.test(WX_NAMES[6])&&/cold fast/.test(WX_SAYW[6])&&WX_NAMES.length==7`), 'the setup says what each weather is like');

/* roofs (no wind: rain leans with it, and then falls in beside the gap) */
E(`WXN.force={r:.9,w:0,wet:1,f:0,calm:0};0`);
const roof = J(`(()=>{const o={n:0,in:0,out:0,top:0,gap:0,gn:0};for(const r of REGL){if(!r.S||!HOUSE[r.t])continue;o.n++;const g=r.h+1.6;const[x,z]=toW(r,.4,.5);{const[p,q]=toW(r,-.4,1.2);const[e,f]=toW(r,-.6,-2.5);o.in+=r.t=='house'?wxUnder([e,g,f]):wxUnder([r.t=='cabin'?p:x,g,r.t=='cabin'?q:z])}if(r.t=='cabin'){o.gn++;o.gap+=wxUnder([x,g,z])}const[a,b]=toW(r,HOUSE[r.t].w+1.2,0);o.out+=wxUnder([a,g,b]);const[c,d]=toW(r,.4,.5);o.top+=wxUnder([c,surf(c,d,1e4)+.05,d])}return o})()`);
check(roof.n > 0 && roof.in == roof.n && !roof.out && !roof.top && roof.gn && !roof.gap, 'inside a cabin or a barn is under a roof; beside it, on top and below the gap in the cabin\'s boards are not', JSON.stringify(roof));

/* the senses */
const ear = J(`(()=>{const o={};for(const[n,f]of[['dry',{r:0,w:.4,calm:0,f:0,fl:0}],['rain',{r:.8,w:.55,calm:0,f:0}],['storm',{r:1,w:.95,calm:0,f:0}],['calm',{r:0,w:.01,calm:1,f:.3}],['fog',{r:0,w:.08,calm:0,f:1}]]){WXN.force=f;WXN.nowT=null;wxAt();o[n]=[wxEar(),wxSee(),wxHeat()].map(v=>+v.toFixed(2))}return o})()`);
console.log('     hearing, sight, heat:', JSON.stringify(ear));
check(ear.rain[0] < .65 && ear.storm[0] < ear.rain[0] && ear.storm[0] > .25, 'rain and a storm cover sound, never all of it');
check(ear.calm[0] > 1.3, 'a calm carries sound further');
check(ear.fog[1] < .35 && ear.fog[1] > .2 && ear.dry[1] == 1, 'fog leaves about a quarter of how far anyone sees (owner msg 162)');
check(ear.rain[2] < .85 && ear.rain[2] > .6, 'rain dims heat a little');

/* a torch in the open, a flashlight, a torch under a roof */
const tor = J(`(()=>{const h=hunters()[0],go=(k,p,r,w=.6)=>{WXN.force={r,w,f:0,calm:0,fl:0};h.pos=p;h.rw=0;h.lt={id:9,k,fuel:9999,lit:1};let t=0;while(h.lt.lit&&t<400){wxTorch(h,.1);t+=.1}return Math.round(t)};
 /* (a cabin that stands so that this wind does not blow the rain in through its gap at that spot) */WXN.force={r:1,w:.6,f:0,calm:0,fl:0};const r=REGL.find(r=>r.S&&r.t=='cabin'&&(([a,b])=>wxUnder([a,r.h+.1,b]))(toW(r,-.4,1.2))),[x,z]=toW(r,-.4,1.2),[gx,gz]=toW(r,.4,.5),out=[x+25,r.h+1,z+25],inn=[x,r.h+.1,z],gap=[gx,r.h+.1,gz];return{storm:go('torch',out,1),rain:go('torch',out,.75),drizzle:go('torch',out,.3),roof:go('torch',inn,1),gap:go('torch',gap,1,0),flash:go('flash',out,1)}})()`);
console.log('     a lit light lasts (s, 400 = stays lit):', JSON.stringify(tor));
check(tor.storm > 45 && tor.storm < 150 && tor.rain > tor.storm && tor.drizzle >= 400, 'heavy rain puts a carried torch out slowly; a drizzle does not');
check(tor.roof >= 400 && tor.flash >= 400 && tor.gap < 200, 'never under a roof, never a flashlight; but under the hole in the cabin\'s roof it does');
/* the AI: what it hears and sees follows the same numbers */
const ai = J(`(()=>{const h=hunters()[0],m=monsters()[0],o={};h.lt=null;h.vel=[0,0,0];m.look=0;m.pos=[...h.pos];m.pos[2]-=8;for(const[n,f]of[['dry',{r:0,w:.4,f:0,calm:0,fl:0}],['fog',{r:0,w:.1,f:1,calm:0,fl:0}],['flash',{r:0,w:.4,f:0,calm:0,fl:1}]]){WXN.force=f;WXN.nowT=null;SENSE.L.clear();o[n]=senseWhy(m,h)}return o})()`);
check(ai.fog.see < ai.dry.see && ai.flash.see > ai.dry.see, 'the creature sees less in fog, and more in a flash of lightning', [ai.dry.see, ai.fog.see, ai.flash.see].join(' '));
console.log(fails ? fails + ' FAILED' : 'weather ok');
process.exit(fails ? 1 : 0);
