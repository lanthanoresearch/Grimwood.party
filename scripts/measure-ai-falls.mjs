// Do AI people walk off steep edges by themselves? They are put down near real drops of these woods (cliffs, river banks, pits), and made
// to want something on the other side of them: to follow somebody who stands down there, to run from a monster that comes from behind, to
// shoot at one that comes at them. Every drop they take is told: how high, what it cost, and what they were doing.
//   node scripts/measure-ai-falls.mjs [what=follow,flee,fight,roof,night] [seeds=1-3] [secs=40] [n=10 places in each]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const range = s => s.split(',').flatMap(q => { const [a, b] = q.split('-').map(Number); return b ? Array.from({length: b - a + 1}, (_, i) => a + i) : [a] });
const SECS = +arg('secs', 40), N = +arg('n', 10), SHOW = +arg('show', 0);
const SETUP = (what, seed) => `(()=>{let s=${seed}*7919+5;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;paused=false;G.howNext=0;
  globalThis.__D={L:[],runs:0,cling:0,secs:0,there:0};const hit={},by={};const b0=blowTo,f0=fall;blowTo=(h,d,src,...r)=>{if(src)hit[h.id]=G.t;return b0(h,d,src,...r)};fall=(h,w,...r)=>{if(w=='ram')hit[h.id]=G.t;return f0(h,w,...r)};
  const ls=landShock,fh=fallHurt;const note=(e,v,body)=>{const h=v*v/34;if(e.mon||h<1.5)return;const A=e.ai||{};__D.L.push({h:+h.toFixed(1),lost:0,life:e.life,id:e.id,pushed:G.t-(hit[e.id]??-99)<3?1:0,body:body?1:0,why:A.why||'',st:A.hide>0?'hide':A.gone>G.t?'gone':A.fl>G.t-1.5?'flee':'',gun:e.tool?e.tool.k:'',t:+G.t.toFixed(1),at:e.pos.map(v=>+v.toFixed(1)),from:e.fallY!=null?+(e.fallY-terrainH(...__last(e))).toFixed(1):0})};
  globalThis.__last=e=>{const q=e.__g||e.pos;return[q[0],q[2]]};
  landShock=(e,v)=>{if(v>0)note(e,v);const l=e.life,r=ls(e,v);if(v>0&&__D.L.length&&__D.L.at(-1).id==e.id)__D.L.at(-1).lost=+(l-e.life).toFixed(0);return r};
  fallHurt=(e,v,body)=>{if(body&&!e.mon)note(e,v,1);const l=e.life,r=fh(e,v,body);if(body&&__D.L.length&&__D.L.at(-1).id==e.id)__D.L.at(-1).lost=+(l-e.life).toFixed(0);return r};
  const c0=clingOn;clingOn=(e,...r)=>{if(e.ai&&!e.mon)__D.cling++;return c0(e,...r)};
  /* the drops: a place to stand, 3 to 7 m from an edge where the ground falls 3.5 m or more within 2.4 m, and a spot below */
  const E=[];for(let k=0;k<200000&&E.length<${N};k++){const a=random()*TAU,r=40+sqrt(random())*(WORLD_R-140),x=cos(a)*r,z=sin(a)*r,b=random()*TAU,u=sin(b),w=cos(b),h=terrainH(x,z),h2=terrainH(x+u*2.4,z+w*2.4);if(h-h2<3.5)continue;const back=3+random()*4,p=[x-u*back,0,z-w*back],q=[x+u*9,0,z+w*9];p[1]=terrainH(p[0],p[2]);q[1]=terrainH(q[0],q[2]);
    if(abs(p[1]-h)>1.5||h-q[1]<2.5||worldAvoid(p[0],p[2])||worldAvoid(q[0],q[2])||waterAt(p[0],p[2])!=null||waterAt(q[0],q[2])!=null||structAt(p[0],p[2])||E.some(o=>dist2(o.p,p)<25))continue;const c=[...p];collide(c,.3);if(dist2(c,p)>.05)continue;E.push({p,q,u,w,drop:+(h-q[1]).toFixed(1)})}
  globalThis.__edges=E;return E.length})()`;
/* one scene: everybody fresh at the top, each with their own wish */
const SCENE = (what, i) => `(()=>{const S=__edges[${i}];if(!S)return 0;const H=hunters().filter(h=>h!==G.me),m=monsters()[0],P=G.me;__D.runs++;
  const spot=(p,o)=>{const q=[p[0]+S.w*o,0,p[2]-S.u*o];q[1]=surf(q[0],q[2],p[1]+2);return q};
  const fresh=(e,p)=>{Object.assign(e,{pos:[...p],vel:[0,0,0],wv:[0,0],ground:true,state:'ok',st:0,life:e.mon?e.maxLife:maxLife(e),en:enMax(e),tired:false,limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],act:null,use:null,anim:null,lie:null,clg:null,bal:0,stum:0,fw:0,out:0,kst:0,by:null,tb:null,landed:0,offEdge:0,ank:0});e.yaw=e.look=atan2(S.u,S.w)};
  H.forEach((h,k)=>{fresh(h,spot(S.p,(k-1)*1.6));h.ai=mkHumAI(h.id);h.ai.cr=null;h.tool=${what == 'fight' ? '{id:70000+h.id,k:"revolver",ammo:6}' : 'null'};refreshHold(h)});
  fresh(P,${what == 'follow' ? 'spot(S.q,0)' : '[S.q[0]+S.u*200,0,S.q[2]+S.w*200]'});P.pos[1]=terrainH(P.pos[0],P.pos[2]);P.ai=null;m.ai=mkMonAI(0);
  ${what == 'follow' ? `fresh(m,[S.p[0]+400,0,S.p[2]]);m.pos[1]=terrainH(m.pos[0],m.pos[2]);H.forEach(h=>startFollow(h,P,'cmd'))` : `fresh(m,[S.p[0]-S.u*16,0,S.p[2]-S.w*16]);m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ai.rest=0;H.forEach(h=>{h.ai.threat={p:[...m.pos],v:[0,0,0],t:G.t,id:m.id,see:1}})`};return 1})()`;
const TICK = what => `(()=>{const m=monsters()[0];T0+=1/30;${what == 'follow' ? 'm.ai.rest=99;m.vel=[0,0,0];G.me.life=maxLife(G.me);' : ''}for(const h of hunters())if(h.ground)h.__g=[...h.pos];logic(1/30);if(G.winner)G.winner=null})()`;
for (const what of arg('what', 'follow,flee,fight').split(',')) {
  let T = {L: [], runs: 0, cling: 0, there: 0, people: 0};
  for (const seed of range(arg('seeds', '1-3'))) {
    const S = nodeNight({role: 'h', seed: 'FALL' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed})};SET.max=5;SET.mon=1;SET.mode='classic';SET.len=60`});
    const n = S.E(SETUP(what, seed));
    for (let i = 0; i < n; i++) { S.E(SCENE(what, i)); S.E(`for(let k=0;k<${SECS * 30};k++)${TICK(what)};0`); S.E(`for(const h of hunters())if(h!==G.me&&alive(h)&&dist(h.pos,G.me.pos)<14)__D.there++;0`) }
    const r = JSON.parse(S.E('JSON.stringify(__D)')); for (const l of r.L) l.seed = seed; T.L.push(...r.L); T.runs += r.runs; T.cling += r.cling; T.there += r.there; T.people += r.runs * (S.E('hunters().length') - 1);
  }
  const own = T.L.filter(l => !l.pushed), hurt = own.filter(l => l.lost > 0), by = {}; for (const l of own) { const k = l.why + (l.st ? '/' + l.st : ''); by[k] = (by[k] || 0) + 1 }
  console.log(`${what.padEnd(7)} ${T.runs} places, ${T.people} people: drops of 1.5 m and more taken by themselves ${own.length} (hurt ${hurt.length}, life lost ${hurt.reduce((a, l) => a + l.lost, 0)}), thrown or struck over ${T.L.length - own.length}, caught the edge ${T.cling}${what == 'follow' ? ', with the one they follow in the end ' + T.there : ''}   ${JSON.stringify(by)}`);
  if (SHOW) for (const l of own.slice(0, SHOW)) console.log('   ', JSON.stringify(l));
}
