/* Animals are heat, life and noise (owner message 115; docs/work/wildlife.md), without a browser:
   - a deer is in the creature's list of warm things and has a heart; small ones fainter and faster; fish and frogs are neither;
   - its steps are rings on the map of a creature a person plays, as people's are;
   - they reach the AI creature's ears: it goes to look, sees it is an animal, lets it go and leaves it alone afterwards;
   - animals somebody scared give that somebody away; birds going up make AI hunters look and worry;
   - a stone that lands by them, or somebody with a hand on one, sends them off.
     node scripts/test-wildlife-senses.mjs [trials] */
import { nodeSim } from './lib-node-sim.mjs';
const N = +(process.argv[2] || 6); let bad = 0;
const check = (ok, s) => { console.log((ok ? 'ok   ' : 'FAIL ') + s); if (!ok) bad++ };
/* an open spot r metres from p, and a group put there */
const HELP = `window.__put=(i,p,r,m=0,d=0)=>{for(let k=0;k<4000;k++){const a=k*2.4,R=r+(k%60)*.1,x=p[0]+sin(a)*R,z=p[2]+cos(a)*R;if(!wilOk(x,z,.8))continue;if(__los&&!los([p[0],p[1]+2.6,p[2]],[x,terrainH(x,z)+1,z]))continue;const X=[];wilCast(i).forEach((c,a)=>X.push(round(x*10+sin(a*2.4)*(a?26:0)),round(z*10+cos(a*2.4)*(a?26:0))));wilSet(i,{n:(WIL.g[i]?WIL.g[i].n:0)+1,t:G.t,x:X,d:round(d*100),m,dl:0,tf:0,D:0,w:-1});return[x,z]}return null};window.__los=0;
 window.__quiet=()=>{WIL.g=[];WIL.arr=WIL.arr.map(()=>1e9);WLF.bT=1e9;WLF.oT=1e9;WLF.owl=null};sfx=()=>{};0`;

/* --- heat, life, rings --- */
{
  const S = nodeSim({ seed: 'SENS1', monsters: 1, hunters: 1 }); S.ev(HELP + `;wilFresh();__quiet();CAMV.pos=[...G.me.pos];0`);
  S.ev(`{const p=G.me.pos;for(const[i,r]of[[0,25],[3,12],[2,20]])__put(i,p,r);for(let k=0;k<60;k++){WIL.tk=9;G.t+=1/30;wilTick(1/30);wilLife(1/30)}}0`);
  const H = S.json(`(()=>{const o=[];wilHeat((p,r,k)=>o.push([p[0],p[1],p[2],r,k]),G.me.pos);const q=WIL.g[0].an[0].o;return{n:o.length,d:min(...o.map(p=>hypot(p[0]-q.x,p[2]-q.z))),y:o[0][1]-terrainH(o[0][0],o[0][2])}})()`);
  check(H.n >= 1 && H.d < .1 && H.y > .4 && H.y < 1.2, `a deer 25 m off is in the heat list (${H.n} warm things, chest ${H.y.toFixed(2)} m up)`);
  const L = S.json(`(()=>{const L=q=>lifeOf(q),d=L(WIL.g[0].an[0]),r=L(WIL.g[3].an[0]),f=L(WIL.g[2].an[0]),m=L(G.me);const near=[];lifeNear(G.me,40,(x,l,D)=>near.push(x.c?x.c.k:x.owl?'owl':'person'));G.me.state='dead';const dead=L(G.me);G.me.state='ok';return{d,r,f,m,near,dead}})()`);
  console.log(`     hearts: person ${L.m.bpm.toFixed(0)} (${L.m.k.toFixed(2)}), deer ${L.d.bpm.toFixed(0)} (${L.d.k.toFixed(2)}), fox ${L.f.bpm.toFixed(0)} (${L.f.k.toFixed(2)}), rabbit ${L.r.bpm.toFixed(0)} (${L.r.k.toFixed(2)})`);
  check(L.r.bpm > L.f.bpm && L.f.bpm > L.d.bpm && L.r.k < L.f.k && L.f.k < L.d.k && L.dead === null, 'the smaller the faster and fainter; the dead have none');
  check(['deer', 'rabbit', 'fox'].every(k => L.near.includes(k)), 'one list of what lives near: ' + [...new Set(L.near)].join(', '));
  /* the creature is me now: a deer that runs draws rings on my map, and so does a person who runs */
  const R = S.json(`(()=>{const m=G.ents.find(e=>e.mon),h=G.me;m.pos=[h.pos[0],terrainH(h.pos[0],h.pos[2]),h.pos[2]];h.pos=[h.pos[0]+300,0,h.pos[2]];G.me=m;NOISE.rings=[];const all=[];let far=0;const g=WIL.g[0];wilRun(g,g.an.filter(q=>q.ok),[1,.2],null);
    for(let k=0;k<150;k++){WIL.tk=9;G.t+=1/30;NOISE.rings=[];wilTick(1/30);for(const r of NOISE.rings){const d=min(...WIL.g.flatMap(g=>g?g.an.map(q=>q.ok?hypot(q.o.x-r.p[0],q.o.z-r.p[1]):99):[]));all.push(d);far=max(far,d)}}
    NOISE.rings=[{p:[m.pos[0]+5,m.pos[2]],t:G.t-.5}];let arcs=0;noiseMap({beginPath(){},arc(){arcs++},stroke(){}},p=>[p[0],p[2]],.7);
    const deer=all.length;h.pos=[m.pos[0]+20,0,m.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[4.5,0,0];NOISE.rings=[];G.t+=1;noiseSteps();const p=NOISE.rings.length;h.vel=[0,0,0];G.t+=1;NOISE.rings=[];noiseSteps();const q=NOISE.rings.length;G.me=h;return{deer,far,arcs,p,q}})()`);
  check(R.deer >= 4 && R.far < 9 && R.arcs == 1, `a running deer makes rings on the creature's map (${R.deer} in 5 s, at most ${R.far.toFixed(1)} m beside it)`);
  check(R.p == 1 && R.q == 0, 'and so does a running person, not one who stands still');
}

/* --- the AI creature --- */
{
  let heard = 0, went = 0, knew = 0, left = 0, near = [], t = [];
  for (let n = 0; n < N; n++) {
    const S = nodeSim({ seed: 'SENS' + n, ai: 1, monsters: 1, hunters: 1 }); S.ev(HELP + `;wilFresh();__quiet();0`);
    /* me 60 m off, hidden and still; the creature in the woods with a deer about 42 m off. (Every second night the deer do not mind it) */
    S.ev(`{const m=G.ents.find(e=>e.mon),h=G.me;h.pos=[m.pos[0]+62,0,m.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.crouch=true;m.ai.rest=1e9;m.ai.sel=1e9;m.ai.tg=h.id;window.__m=m;WILM.deer.mon=${n % 2 ? 9 : 42};__put(1,m.pos,40);for(let k=0;k<20;k++){WIL.tk=9;G.t+=1/30;wilTick(1/30)};window.__log={h:0,w:0,k:0,near:99,t:0,again:0,run:0}}0`);
    S.ev(`window.__one=()=>{h_=G.me;h_.life=100;h_.state='ok';__frame(1/30,{stance:1,crouch:1});CAMV.pos=[..._m().pos];wilTick(1/30);const A=__m.ai,W=A.wild,L=__log;if(!W)return;if(W.gl&&!L.h)L.h=G.t;if(A.why=='noise'){L.w=L.w||G.t;L.run++;if(L.k&&G.t>L.k+1)L.again++}const g=WIL.g[1];if(g)for(const q of g.an)if(q.ok)L.near=min(L.near,hypot(q.o.x-__m.pos[0],q.o.z-__m.pos[2]));if(W.known.has(1)&&!L.k)L.k=G.t};window._m=()=>__m;window.h_=null;0`);
    /* they make a noise now and then */
    S.ev(`for(let k=0;k<30*45;k++){if(k%240==0&&!__log.k&&WIL.g[1]){const g=WIL.g[1];if(!g.an.some(q=>q.o.act=='flee'))noiseMade([g.an[0].o.x,terrainH(g.an[0].o.x,g.an[0].o.z),g.an[0].o.z],55,'steps',{g:1})}__one()}0`);
    const L = S.json('__log'); heard += L.h > 0 || L.k > 0; went += L.w > 0; knew += L.k > 0; left += L.k > 0 && !L.again; near.push(L.near.toFixed(0)); t.push((L.run / 30).toFixed(0));
  }
  console.log(`     ${N} nights: heard ${heard}, went to look ${went}, knew it for an animal ${knew}, left it alone after ${left}; nearest ${near.join(' ')} m; seconds spent on it ${t.join(' ')}`);
  /* (now and then it loses interest before it has seen what it was: most looks must end in knowing, not all) */
  check(heard == N, 'it hears them (or sees them first)'); check(went >= N * .4, 'it goes to look, not every time'); check(knew >= went * .6 && knew > 0 && left == knew, 'it finds out, lets it go, and does not fall for the same ones again'); check(Math.max(...t) < 30, 'and never spends long on one');
}
/* --- somebody scared them --- */
{
  let hint = 0, own = 0;
  for (let n = 0; n < N; n++) {
    const S = nodeSim({ seed: 'SENT' + n, ai: 1, monsters: 1, hunters: 1 }); S.ev(HELP + `;wilFresh();__quiet();0`);
    const r = S.json(`(()=>{const m=G.ents.find(e=>e.mon),A=m.ai,K={q:0,t:-9,p:[0,0,0],v:[0,0,0]},p=[m.pos[0]+40,m.pos[1],m.pos[2]],face=()=>{},I={};const run=by=>{A.wild=null;K.lt=null;K.lp=null;for(let k=0;k<9&&!(A.wild&&A.wild.go);k++){A.wild&&A.wild.dice.clear();noiseMade(p,62,'fright',{g:1,by})}m.pos=A.wild&&A.wild.go?[...A.wild.go.p]:[p[0]+1,p[1],p[2]];for(let k=0;k<120;k++){G.t+=1/30;m.look=0;wildCurio(m,A,I,K,face)}m.pos=[p[0]-40,p[1],p[2]];return K.lp?dist2(K.lp,p):-1};return[run(G.me.id),run(m.id)]})()`);
    hint += r[0] >= 0 && r[0] < 5; own += r[1] < 0;
  }
  check(hint == N && own == N, `where a person scared them it starts to search (${hint}/${N}); what it scared itself tells it nothing (${own}/${N})`);
}
{
  const S = nodeSim({ seed: 'SENH', ai: 1, monsters: 1, hunters: 3 }); S.ev(HELP + ';wilFresh();__quiet();0');
  const r = S.json(`(()=>{const e=G.ents.find(e=>!e.mon&&e.ai),A=e.ai;A.threat=null;A.gz=null;A.nzT=0;const f=A.fear;fxHook({type:'wl',i:21,r:[G.t,round(e.pos[0]*10+200),round(e.pos[1]*10+90),round(e.pos[2]*10),0,9,0,G.me.id]});return{gz:A.gz&&dist2(A.gz.p,e.pos),df:A.fear-f}})()`);
  check(r.gz > 15 && r.gz < 25 && r.df > 0, `birds going up 20 m away: an AI hunter looks there, a little more afraid (+${r.df.toFixed(2)})`);
}
/* --- a stone, a hand --- */
{
  const S = nodeSim({ seed: 'SENR', monsters: 1, hunters: 1 }); S.ev(HELP + ';wilFresh();__quiet();window.__ev=[];{const f=fxHook;fxHook=e=>{if(e.type=="wl")__ev.push(e);f(e)}}0');
  const far = S.json(`(()=>{const o={};G.me.pos=[G.me.pos[0]+3,G.me.pos[1],G.me.pos[2]];for(const[n,r,ev]of[['near',9,'thud'],['far',26,'thud'],['knock',14,'knock']]){WIL.g=[];const p=__put(0,G.me.pos,60);CAMV.pos=[p[0],0,p[1]];for(let k=0;k<45;k++){G.t+=1/30;WIL.tk=k<44?9:0;wilTick(1/30)}__ev=[];const a=WIL.g[0].an[0].o;fxHook({type:'snd',n:ev,p:[a.x+r,0,a.z],v:1});WIL.tk=0;G.t+=.15;wilTick(.05);const e=__ev[0];o[n]=e?[e.r.m,Array.isArray(e.r.w)]:0}return o})()`);
  check(far.near && far.near[0] == 1 && far.knock && far.knock[0] == 1, 'a stone that lands 9 m from them, or knocks on a trunk 14 m away, sends them off');
  check(far.far && far.far[0] == 0 && far.far[1], 'at 26 m they only lift their heads and look there');
  /* what it does, not how fast this machine works out the way: all the time it needs */
  S.ev('WIL.ms=WIL.rush=1e6;0');
  const k = S.json(`(()=>{WIL.g=[];const p=__put(0,G.me.pos,60);CAMV.pos=[p[0],0,p[1]];for(let k=0;k<30;k++){G.t+=1/30;WIL.tk=9;wilTick(1/30)}const q=WIL.g[0].an[0],me=G.me;me.pos=[q.o.x+.6,terrainH(q.o.x,q.o.z),q.o.z];__ev=[];WIL.tk=0;wilTick(.02);const e=__ev[0]&&__ev[0].r;let d=[];for(let k=0;k<45;k++){G.t+=1/30;WIL.tk=9;wilTick(1/30);const o=WIL.g[0].an[0].o;d.push(+hypot(o.x-me.pos[0],o.z-me.pos[2]).toFixed(2))}return{e,d}})()`);
  check(k.e && k.e.k == 1 && k.d[20] > 2 && k.d[44] > 8 && Math.min(...k.d) > .45, `a hand on it: it kicks out and is gone (${k.d[10]} m after a third of a second, ${k.d[44]} m after 1.5 s, never through them: ${Math.min(...k.d)} m)`);
}
process.exit(bad ? 1 : 0);
