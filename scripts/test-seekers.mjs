// AI people have to find what the night is about, tell each other, and leave the goals to the player; and they use ladders (owner messages 164,
// 226, 265, 289; src/js/55h-know.js, 55i-help.js, 51b-lookout.js). In Node, about a minute.  node scripts/test-seekers.mjs [parts=know,help,high,sky,night]
import {nodeNight} from './lib-node-sim.mjs';
const ONLY = (process.argv.find(a => a.startsWith('parts=')) || 'parts=know,help,high,sky,night').slice(6).split(','), t0 = Date.now();
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const night = (mode, seed, o = {}) => {
  const S = nodeNight({role: 'h', seed: 'SEEK' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed * 91})};SET.fill=true;SET.max=${(o.n || 5) + (o.mon || 0)};SET.mon=${o.mon || 0};SET.mode='${mode}';SET.len=20;SET.wake=0;SET.goals=${o.goals || 4};SET.flares=2;SET.mk='${o.mk || 'b'}';Object.assign(SET.opt,{hard:1${o.land != null ? ',land:' + o.land : ''}})`});
  S.J = s => JSON.parse(S.E(`JSON.stringify(${s})`));
  S.E(`{let s=${seed}*7919+1;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}paused=false;G.howNext=0;globalThis.__I={};readInput=e=>({...IDLE,yaw:e.look,pitch:0,...__I});
    globalThis.__step=(secs,stop)=>{const end=G.t+secs;while(G.t<end&&!G.winner&&!(stop&&stop())){T0+=.05;const me=G.me;simStep(.05,me&&!me.ai?{[me.id]:readInput(me)}:{});globalThis.__evs?.push(...G.ev);G.ev.length=0;for(const e of G.ents)if(e.state!='ok'&&!e.out&&!e.frozen||monsters().some(m=>alive(m)&&m!==e&&dist2(m.pos,e.pos)<20))e.rig.update(e,.05,surf)}return G.t};
    globalThis.__clear=()=>{KN.night=null;knowNight();hunters().forEach((h,i)=>{if(h.ai){h.ai.threat=null;h.ai.hide=0;h.ai.lo=null;h.ai.goal=null}h.state='ok';const x=kpOpen()[0].p,a=i*1.1;h.pos=[x[0]+sin(a)*(520+i*40),0,x[2]+cos(a)*(520+i*40)];h.pos[1]=terrainH(h.pos[0],h.pos[2])})};
    globalThis.__put=(h,p,d,a,away)=>{h.pos=[p[0]+sin(a)*d,0,p[2]+cos(a)*d];h.pos[1]=surf(h.pos[0],h.pos[2],p[1]+2);h.vel=[0,0,0];h.look=h.yaw=atan2(p[0]-h.pos[0],p[2]-h.pos[2])+(away?PI:0);if(h.ai&&h.ai.I)h.ai.I.yaw=h.look};0`);
  return S;
};
const part = async (k, f) => { if (ONLY.includes(k)) { const t = Date.now(); await f(); console.log(`     (${k}: ${((Date.now() - t) / 1000).toFixed(0)} s)`) } };

/* ---------- eyes, telling, maps, being wrong ---------- */
await part('know', () => {
  const S = night('obj', 3, {n: 6}), J = S.J; S.E(`globalThis.__H=hunters();globalThis.__a=__H.find(h=>h.ai);globalThis.__b=__H.filter(h=>h.ai)[1];globalThis.__x=kpOpen()[0];globalThis.__look=(h,n)=>{for(let i=0;i<n;i++){knowOf(h).sk=0;knowEyes(h,knowOf(h))}};0`);
  /* (the night has run one step: somebody may have seen smoke in it already, as a player might; that is a guess, never the place itself from afar) */
  ok(J(`hunters().filter(h=>h.ai).every(h=>kpOpen().every(x=>{const q=knowOf(h).T.get(kpK(x.p));return !q||(q.sure?dist2(x.p,h.pos)<150:q.off>5)}))`), 'after the first moment they know at most what smoke in sight shows, and that only roughly');
  ok(J(`(()=>{KN.night=null;knowNight();return hunters().filter(h=>h.ai).every(h=>!kpOpen().some(x=>knowsTask(h,x)))})()`), 'before anybody has looked, nobody knows where anything is');
  const n = J(`(()=>{let see=0,back=0;for(let k=0;k<12;k++)for(const w of[0,1]){__clear();__put(__a,taskSg(__x),12,k*.52,w);__look(__a,8);const q=knowOf(__a).T.get(kpK(__x.p));if(w?q&&dist2(__a.pos,__x.p)>7:q)w?back++:see++}return[see,back]})()`);
  ok(n[0] >= 10, `a job 12 m in front of them is seen (${n[0]} of 12 sides)`); ok(n[1] <= 3, `with their back to it, it is not (${n[1]} of 12)`);
  const far = J(`[60,150,300,600,1100].map(d=>{let s=0;for(let k=0;k<24;k++){__clear();__put(__a,taskSg(__x),d,k*.262);__look(__a,2);if(knowsTask(__a,__x))s++}return s})`);
  ok(far[4] == 0 && far[0] > far[3], `from 60, 150, 300, 600, 1100 m: from ${far.join(', ')} of 24 spots`);
  const g = J(`(()=>{let n=0,off=0,sure=0;for(let k=0;k<60;k++){__clear();__put(__a,taskSg(__x),250,k*.105);__look(__a,2);const q=knowOf(__a).T.get(kpK(__x.p));if(q){n++;off+=dist2(q.p,__x.p);sure+=q.sure}}return[n,off/max(1,n),sure]})()`);
  if (g[0]) ok(g[1] > 6 && !g[2], `smoke 250 m off gives a guess, ${g[1].toFixed(0)} m out on average, not the place`);
  const w = J(`(()=>{__clear();const K=knowOf(__a),p=[__x.p[0]+300,0,__x.p[2]];p[1]=terrainH(p[0],p[2]);K.T.set(kpK(__x.p),{p,sure:0,off:40,w:0});__a.pos=[...p];for(let i=0;i<9;i++)knowMiss(K,__x,__a,1);return knowsTask(__a,__x)})()`); ok(!w, 'got there and it was not there: they drop it and look elsewhere');
  const t = J(`(()=>{__clear();const c=__H.filter(h=>h.ai)[2];knowOf(__a).T.set(kpK(__x.p),{p:__x.p,sure:1,off:0,w:0});__b.pos=[__a.pos[0]+5,__a.pos[1],__a.pos[2]];const L=__H.filter(h=>h.ai);for(let i=0;i<6;i++){G.t+=1;knowTalk(L)}const q=knowOf(__b).T.get(kpK(__x.p));return[!!q,q?q.sure:9,knowsTask(c,__x)]})()`);
  ok(t[0] && t[1] === 0 && !t[2], 'told: somebody five metres off hears roughly where, somebody far away nothing');
  const p = J(`(()=>{__clear();const me=G.me;__evs=[];me.pos=[__b.pos[0]+3,__b.pos[1],__b.pos[2]];const f=()=>{__evs.length=0;const e0=emit;__b.fw=0;teamCmd(me,__b);const r=G.ev.filter(e=>e.type=='team'||e.k).map(e=>[e.k,e.w,e.q]);G.ev.length=0;letGo(__b,0);G.ev.length=0;return r};const a=f();knowOf(__b).T.set(kpK(__x.p),{p:[__b.pos[0],__b.pos[1],__b.pos[2]-200],sure:1,off:0,w:0});const b=f();return[a,b]})()`);
  ok(p[0].some(e => e[0] == 'none') && p[1].some(e => e[0] == 'told' && e[1] === 0 && e[2]), 'a player who asks is told what that one knows and no more (nothing: "' + p[0].map(e => e[0]) + '", north of them: "' + p[1].map(e => e[0] + ' ' + e[1]) + '")');
  const m = J(`(()=>{__clear();const o=[];__a.tool={id:G.nid++,k:'map'};__a.hip=[];__a.ai.I=null;__a.vel=[0,0,0];const none=kpOpen().some(x=>knowsTask(__a,x));let op=0;const A=__a.ai,I={...IDLE};for(let i=0;i<140;i++){const r=mapAI(__a,A,I,()=>0,.05);if(__a.tool&&__a.tool.open)op++}knowEyes(__a,knowOf(__a));const all=kpOpen().every(x=>knowsTask(__a,x)),oth=kpOpen().some(x=>knowsTask(__b,x)),shut=!__a.tool.open;__a.tool=null;return[none,op,all,oth,shut]})()`);
  ok(!m[0] && m[1] > 60 && m[2] && !m[3] && m[4], `a paper map: they stop, open it, read for ${(m[1] / 20).toFixed(1)} s, fold it, and know the marked places; nobody else does`);
});

/* ---------- the goals are the player's ---------- */
await part('help', () => {
  const S = night('obj', 5, {n: 5, goals: 4}), J = S.J;
  S.E(`__step(2);globalThis.__a=hunters().find(h=>h.ai);globalThis.__may=()=>{const S=curStage(),i=0;return helpMay(__a,S,S.T[i],i)};globalThis.__know=()=>{for(const h of hunters())kpOpen().forEach(x=>knowOf(h).T.set(kpK(x.p),{p:x.p,sure:1,off:0,w:0}))};__know();0`);
  ok(!J('__may()'), 'a player in the woods: an AI person who knows of a job leaves it');
  ok(J(`(()=>{const k=HELP.t0;HELP.t0=G.t-HELP_T.left[1]-1;const r=[__may(),HELP.own];HELP.ownSt=HELP.ownI=-1;const again=__may();HELP.t0=k;return r[0]&&r[1]==1&&!again})()`), 'left for minutes they do one by themselves, and with four goals no second');
  ok(J(`(()=>{HELP.ownSt=HELP.ownI=-1;HELP.me=1;HELP.ai=0;const a=__may();HELP.ai=2;const b=__may();HELP.me=HELP.ai=0;return a&&!b})()`), 'a player did a part: they do one too, not all the rest');
  ok(J(`(()=>{HELP.near.set(0,HELP_T.near);const a=__may();HELP.near.clear();return a})()`), 'a player stands at it doing nothing: they lend a hand');
  ok(J(`(()=>{const o=G.me.own,b=HELP.any;HELP.any=0;const a=__may();HELP.any=b;return a})()`), 'nobody real among the hunted: they do what the night asks');
  ok(J(`(()=>{const f=HELP.far;HELP.far=200;const a=__may();HELP.aT=1;const b=__may();HELP.mT=1;const c=__may();HELP.mT=2;const d=__may();Object.assign(HELP,{far:f,aT:0,mT:0});return a&&!b&&!c&&d})()`), 'a player out looking, AI people set to Decent: as many parts as the players did, never more (but the first)');
  ok(J(`(()=>{const f=HELP.far,o=SET.opt.comp,s=G.setup.opt&&G.setup.opt.comp,set=v=>{SET.opt.comp=v;if(G.setup.opt)G.setup.opt.comp=v};HELP.far=200;set(0);HELP.mT=3;HELP.aT=1;const a=__may();set(2);HELP.aT=3;const b=__may();SET.opt.comp=o;if(G.setup.opt)G.setup.opt.comp=s;Object.assign(HELP,{far:f,aT:0,mT:0});return !a&&b})()`), 'Clueless: half of what the players did; Capable: they just go on');
  const g = J(`(()=>{const me=G.me,x=curStage().T.find(x=>/search|fix/.test(x.k)&&!lanternAt(x).in)||curStage().T[0];const[sx,,sz]=x.p;let q=null;for(let k=0;k<16&&!q;k++){const a=k*.4,X=sx+sin(a)*1.2,Z=sz+cos(a)*1.2;if(!worldAvoid(X,Z))q=[X,surf(X,Z,x.p[1]+.5),Z]}me.pos=q||[...x.p];const L=hunters().filter(h=>h.ai);L.forEach((h,i)=>{h.pos=[me.pos[0]+8+i*2,0,me.pos[2]+9];h.pos[1]=surf(h.pos[0],h.pos[2],me.pos[1]+2);h.state='ok';h.ai.goal=null;h.ai.gt=G.t+99});const keep=me.use;const end=G.t+9;__I={use:1};for(const x of curStage().T)x.t=99;while(G.t<end)__step(.05);__I={};const G_=L.filter(h=>h.ai.why=='guard').map(h=>[dist2(h.pos,me.pos),abs(wrapA(h.look-atan2(h.pos[0]-me.pos[0],h.pos[2]-me.pos[2])))]);me.use=null;return G_})()`);
  ok(g.length >= 1 && g.length <= 2 && g.every(q => q[0] < 6), `a player at work: ${g.length} of them stand guard beside them (${g.map(q => q[0].toFixed(1) + ' m').join(', ')})`);
  const d = J(`(()=>{const m={mon:1,life:1000,maxLife:1000};const a=helpMon(m,__a);m.life=300;const b=helpMon(m,__a),me=helpMon(m,G.me);const any=HELP.any;HELP.any=0;const c=helpMon(m,__a);HELP.any=any;return[a,b,me,c]})()`);
  ok(d[0] == 1 && d[1] < .15 && d[2] == 1 && d[3] == 1, 'the last third of the monster\'s life takes a player (an AI blow counts ' + d.map(v => v.toFixed(2)).join(', ') + ': whole, last third, the player\'s, and with nobody real there)');
});

/* ---------- up a stand, a tower, a silo, and down again ---------- */
await part('high', () => {
  const S = night('obj', 7, {n: 3, land: 4}), J = S.J;
  S.E('globalThis.__a=hunters().find(h=>h.ai);RISK.k=0;for(const h of hunters())if(h!==__a){h.pos=[h.pos[0]-200,0,h.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2])}0');
  for (const k of ['stand', 'tower', 'silo']) {
    const r = J(`(()=>{const P=highSpots().find(P=>P.k=='${k}');if(!P)return null;const a=__a,f=highFoot(P);let q=null;for(let i=0;i<20&&!q;i++){const t=atan2(f[0]-P.x,f[2]-P.z)+(i%2?1:-1)*i*.15,x=f[0]+sin(t)*7,z=f[2]+cos(t)*7;if(!worldAvoid(x,z)&&waterAt(x,z)==null)q=[x,surf(x,z,P.y+1),z]}
      Object.assign(a,{pos:q,vel:[0,0,0],life:100,state:'ok',lad:null,en:90,use:null,act:null});a.ai.goal=null;a.ai.gt=G.t+999;a.ai.bad=null;a.ai.lo={P,up:1,t0:G.t,t1:G.t+22};const o={k:P.k,t0:G.t};let hi=0,turn=new Set();
      __step(100,()=>{a.ai.gt=G.t+999;const y=a.pos[1]-P.y;hi=max(hi,y);if(o.up==null&&!a.lad&&y>(P.k=='silo'?SILO.H:ladderSpec(P).y1)-.6)o.up=r2(G.t-o.t0);if(o.up!=null&&o.down==null){turn.add(floor(((a.look%TAU+TAU)%TAU)/TAU*8));if(y<1.2&&!a.lad)o.down=r2(G.t-o.t0)}return o.down!=null&&G.t-o.t0>o.down+6});
      o.hi=r2(hi);o.life=a.life;o.st=a.state;o.off=r2(dist2(a.pos,f));o.look=turn.size;o.lo=!!a.ai.lo;return o})()`);
    if (!r) { ok(k != 'stand', `no ${k} in this wood`); continue }
    ok(r.up != null && r.down != null && r.st == 'ok' && r.life > 90, `${k}: up in ${r.up} s, back down at ${r.down} s, unhurt (${JSON.stringify(r)})`); ok(r.look >= 5, `  looked round up there (${r.look} of 8 sides)`); ok(!r.lo && r.off > .9, `  and does not stay at its foot (${r.off} m off)`);
  }
  /* half way up the silo's stairs for a thing that is gone, and wanted far away: down by the stairs, not over the edge */
  const w = J(`(()=>{const P=PROPS.find(P=>P.k=='silo');if(!P)return null;const a=__a,p=siloPt(P,2.6,2.98,siloStair(2.6)),far=[P.x+180,0,P.z+90];Object.assign(a,{pos:p,vel:[0,0,0],life:100,state:'ok',lad:null,use:null,act:null});a.ai.lo=null;a.ai.goal=null;const v=siloVia(a,far);const q=v&&pL(P,v[0],v[2]);return v&&[r2(hypot(q[0],q[1])),r2(v[1]-P.y),r2(p[1]-P.y)]})()`);
  if (w) ok(w[0] > 2.4 && w[0] < 3.6 && w[1] < w[2] && w[1] > 1, `on a silo's stairs and wanted 200 m off: the next step is down the stairs (${w.join(', ')})`); else ok(!J(`PROPS.some(P=>P.k=='silo')`), 'on a silo\'s stairs and wanted 200 m off: down by the stairs');
  const fl = J(`(()=>{let n=0,u=0,b=0;const a_=__a;for(let k=0;k<40;k++){const P=highSpots().find(P=>P.k=='stand'),f=highFoot(P),a=__a;a.pos=[f[0]+P.s*6,f[1],f[2]+P.c*6];a.state='ok';a.tired=false;a.ai.lo=null;a.ai.hiN=0;a.ai.bad=null;a.tool=k%2?{id:900000+k,k:'revolver',ammo:6}:null;const th={p:[a.pos[0]+P.s*30,a.pos[1],a.pos[2]+P.c*30],t:G.t};highFlee(a,a.ai,th,30,0);n++;if(a.ai.lo&&a.ai.lo.flee)a.tool?u++:b++}a_.tool=null;a=__a;a.ai.lo=null;return[n/2,u,b]})()`.replace('a=__a;a.ai.lo=null;return', '__a.ai.lo=null;return'));
  ok(fl[1] > 4 && fl[1] < 20 && !fl[2], `chased with a stand at hand and a loaded gun, ${fl[1]} of ${fl[0]} times they go up it; with nothing to shoot, never (${fl[2]}): it is no higher than the monster can reach`);
  const d = J(`(()=>{const a=__a,P=highSpots().find(P=>P.k=='stand'),f=highFoot(P);a.pos=[...f];a.vel=[0,0,0];a.ai.lo=null;a.ai.sc=0;const I=a.ai.I={...IDLE,yaw:0};let t=0;for(;t<200;t++){I.mx=I.mz=0;I.use=0;standClear(a,a.ai,I,.05);if(I.mx||I.mz)break;G.t+=.05}return r2(t*.05)})()`);
  ok(d > 3 && d < 9, `standing at the foot of a ladder with nothing to do they step aside after ${d} s`);
});

/* ---------- up there when the monster that flies comes ---------- */
await part('sky', () => {
  const S = night('obj', 7, {n: 3, land: 4, mon: 1, mk: 'f'}), J = S.J;
  S.E(`globalThis.__a=hunters().find(h=>h.ai);globalThis.__m=monsters()[0];RISK.k=0;for(const h of hunters())if(h!==__a){h.pos=[h.pos[0]-200,0,h.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2])}
    globalThis.__up=(P,how)=>{const a=__a,L=ladderSpec(P),p=how=='rung'?ladderPos(P,L,L.y1*.6):highTop(P);Object.assign(a,{pos:[...p],vel:[0,0,0],life:100,limb:[1,1,1,1],wound:[0,0,0,0],brk:[0,0,0,0],state:'ok',lad:how=='rung'?{i:P.id,h:L.y1*.6,dir:1,snd:0}:null,en:90,use:null,act:null,ground:true,tool:null,kst:0,headless:0,by:null,grabT:0,stun:0,dz:0,fl:0,flT:0,anim:null});a.fallY=a.pos[1];const A=a.ai;A.goal=null;A.gt=G.t+999;A.bad=null;A.sky=null;A.threat=null;A.shW=0;A.dare=0;A.mad=null;A.gone=0;A.lo={P,up:1,t0:G.t,t1:G.t+30};return a};
    globalThis.__fly=(P,h,d)=>{const m=__m;m.pos=[P.x+P.s*d,P.y+h,P.z+P.c*d];m.vel=[0,0,0];m.wv=[0,0];m.anim=null;m.cd=0;m.stag=0;m.pain=0;m.vic=null;m.life=m.maxLife;setState(m,'ok');m.wing=null;shrikeSet(m,{air:1});m.wing.k=1;m.ai.sk=null;return m};0`);
  for (const k of ['stand', 'tower', 'silo']) {
    if (!J(`highSpots().some(P=>P.k=='${k}')`)) { ok(k != 'stand', `no ${k} in this wood`); continue }
    const P = `highSpots().find(P=>P.k=='${k}')`;
    /* it hangs there and does nothing: they hear it, and come down as they went up */
    const c = J(`(()=>{const P=${P},a=__up(P,'top'),m=__fly(P,22,14),b=m.ai;m.ai=null;const y0=a.pos[1]-P.y,t0=G.t;let y=y0,fall=0;__step(60,()=>{m.pos=[P.x+P.s*14,P.y+22,P.z+P.c*14];m.vel=[0,6,0];wingOf(m).hard=1;const q=a.pos[1]-P.y;fall=max(fall,y-q);y=q;a.ai.gt=G.t+999;return y<1.2&&!a.lad||coverNow(a)&&G.t-t0>4});m.ai=b;return{t:r2(G.t-t0),y0:r2(y0),y:r2(y),fall:r2(fall),life:a.life,st:a.state,cov:coverNow(a),why:a.ai.why}})()`);
    ok((c.y < 1.2 || c.cov) && c.life == 100 && c.st == 'ok' && c.fall < 1.5, `${k}: it is in the air over them: they ${c.y < 1.2 ? 'come down in ' + c.t + ' s, on their feet' : 'stay under its roof'} (${JSON.stringify(c)})`);
    for (const how of k == 'silo' ? ['top'] : ['top', 'rung']) {
      /* snatched, and fallen on, by its own hand */
      const g = J(`(()=>{const P=${P},a=__up(P,'${how}'),m=__fly(P,a.pos[1]-P.y+3,5),b=m.ai;m.ai=null;a.ai.lo=null;const ai=a.ai;a.ai=null;const o={};m.yaw=m.look=atan2(a.pos[0]-m.pos[0],a.pos[2]-m.pos[2]);G.rin=G.rin||{};let t0=G.t;for(let i=0;i<60&&m.state!='hold';i++){T0+=1/30;simStep(1/30,{[m.id]:{...IDLE,yaw:m.look,pitch:-.4,grab:i==1?1:0,on:a.id}});G.ev.length=0}o.st=m.state;o.lad=!!a.lad;for(let i=0;i<30&&m.state=='hold';i++){T0+=1/30;simStep(1/30,{[m.id]:{...IDLE,yaw:m.look,jumpHeld:1}});G.ev.length=0;for(const e of[m,a])e.rig.update(e,1/30,surf)}o.off=r2(dist2(a.pos,m.pos));o.fin=a.pos.every(isFinite);for(let i=0;i<150;i++){T0+=1/30;simStep(1/30,{[m.id]:{...IDLE,yaw:m.look,atk:i==1?1:0,mx:P.s,mz:P.c}});G.ev.length=0;for(const e of[m,a])e.rig.update(e,1/30,surf)}o.end=a.state;o.h=r2(a.pos[1]-surf(a.pos[0],a.pos[2],a.pos[1]+.4));o.how=a.lastHow;m.ai=b;a.ai=ai;return o})()`);
      ok(g.st == 'hold' && !g.lad && g.off < 3 && g.fin && g.h < .7, `  snatched ${how == 'top' ? 'from the top' : 'off the ladder'}: off it with them, and they fall when it lets go (${JSON.stringify(g)})`);
      const d = J(`(()=>{const P=${P},a=__up(P,'${how}'),m=__fly(P,a.pos[1]-P.y+13,5),b=m.ai;m.ai=null;const ai=a.ai;a.ai=null;const o={};o.cov=coverOver(a.pos);for(let i=0;i<260&&!(i>110&&a.pos[1]-surf(a.pos[0],a.pos[2],a.pos[1]+.4)<.5);i++){T0+=1/30;simStep(1/30,{[m.id]:{...IDLE,yaw:m.look,atk:i==1?1:0,on:a.id}});G.ev.length=0;for(const e of[m,a])e.rig.update(e,1/30,surf);if(o.t==null&&i>3&&!wingOf(m).dive){o.t=i;o.stun=wingOf(m).stun;o.my=r2(m.pos[1]-P.y)}}o.life=round(a.life);o.st=a.state;o.lad=!!a.lad;o.h=r2(a.pos[1]-surf(a.pos[0],a.pos[2],a.pos[1]+.4));o.mh=r2(m.pos[1]-surf(m.pos[0],m.pos[2],m.pos[1]+.4));o.air=wingOf(m).air;o.fin=a.pos.every(isFinite)&&m.pos.every(isFinite);m.ai=b;a.ai=ai;return o})()`);
      ok(d.fin && (d.cov || d.life < 80) && (!d.lad || d.life == 100) && d.h < .7 && (d.mh < .7 || d.air), `  fallen on ${how == 'top' ? 'up there' : 'on the ladder'}: ${d.cov ? 'something is over them' : 'it hurts, and nobody hangs in the air'} (${JSON.stringify(d)})`);
    }
    /* its own mind: it goes for them up there */
    const m = J(`(()=>{const P=${P};let hit=0,n=0,seen=[];for(let k=0;k<3;k++){const a=__up(P,'top'),m=__fly(P,20,22);const ai=a.ai;a.ai=null;const cov=coverOver(a.pos);if(cov){a.ai=ai;return{cov}}n++;const K=()=>{const A=m.ai;A.rest=0;if(A.sk)A.sk.n=0;A.know&&A.know.set(a.id,{p:[...a.pos],lp:[...a.pos],t:G.t,lt:G.t,q:2,v:[0,0,0]})};__step(35,()=>{K();return a.life<99||m.state=='hold'||a.state!='ok'});if(a.life<99||m.state=='hold'||a.state!='ok')hit++;seen.push(m.ai.sk&&m.ai.sk.k,m.state);a.ai=ai;if(m.state=='hold')monRelease(m,a,'drop')}return{n,hit,seen}})()`);
    ok(m.cov || m.hit >= 2, `  left to itself it gets them up there ${m.cov ? '(under a roof: it waits)' : m.hit + ' of ' + m.n + ' times'} ${JSON.stringify(m)}`);
  }
  const fl = J(`(()=>{let n=0;const P=highSpots().find(P=>P.k=='tower')||highSpots().find(P=>P.k=='stand'),f=highFoot(P),a=__a;for(let k=0;k<40;k++){a.pos=[f[0]+P.s*6,f[1],f[2]+P.c*6];a.state='ok';a.tired=false;a.ai.lo=null;a.ai.hiN=0;a.ai.bad=null;a.tool={id:900000+k,k:'revolver',ammo:6};a.ai.threat={p:[a.pos[0]+P.s*30,a.pos[1],a.pos[2]+P.c*30],t:G.t,id:__m.id,v:[0,0,0]};highFlee(a,a.ai,a.ai.threat,30,0);if(a.ai.lo)n++}a.tool=null;a.ai.lo=null;return n})()`);
  ok(fl == 0, `hunted by one that flies nobody goes up a ladder to get away (${fl} of 40)`);
  ok(!J(`[...OOPS.values()].map(o=>o.k+' '+o.msg)`).length, 'no errors on the way');
  /* the hunt: it sits on a tree right over them and their guns are empty: they do not stand under it for ever, and it does not sit there for ever */
  const H = night('hunt', 9, {n: 4, mon: 1, mk: 'f'}), h = H.J(`(()=>{const m=monsters()[0],L=hunters().filter(h=>h.ai);let t=null;for(let i=0;i<60&&!t;i++){const a=i*2.4,r=20+i*4;treesNear(L[0].pos[0]+sin(a)*r,L[0].pos[2]+cos(a)*r,q=>{if(!t&&crowned(q)&&q.H>14&&!structNear(q.x,q.z,20)&&waterAt(q.x,q.z)==null)t=q})}
    L.forEach((h,i)=>{h.pos=[t.x+sin(i*2)*2.5,0,t.z+cos(i*2)*2.5];h.pos[1]=surf(h.pos[0],h.pos[2],t.y+1);h.tool={id:910000+i,k:'revolver',ammo:0};h.hip=[];h.belt={};h.ai.goal=null});m.sit=[t.x,t.y+t.H*.97,t.z];m.pos=[...m.sit];m.wing=null;shrikeSet(m,{perch:1});setState(m,'ok');const o={under:0,up:0};
    for(let i=0;i<70;i++){__step(1);o.under+=L.filter(h=>alive(h)&&h.ai.why=='fight'&&h.tool&&!h.tool.ammo&&dist2(h.pos,m.pos)<5&&m.pos[1]-h.pos[1]>3.5).length;if(dist2(m.pos,[t.x,0,t.z])<1&&wingOf(m).perch)o.up++}return o})()`);
  ok(h.under < 12 && h.up < 45, `the hunt, it sits over them on a tree and their guns are empty: they go for something better, and it goes too (${JSON.stringify(h)})`);
});

/* ---------- a whole stretch of night with a player who does nothing ---------- */
await part('night', () => {
  for (const [mode, seed] of [['obj', 11], ['reach', 12]]) {
    const S = night(mode, seed, {n: 5, goals: 4}), J = S.J;
    S.E(`globalThis.__bad=[];globalThis.__go=0;0`);
    for (let t = 0; t < 230; t++) S.E(`__step(1);for(const h of hunters()){const A=h.ai;if(A&&alive(h)&&!h.out&&A.why=='task'){__go++;const S=curStage();if(S&&S.T&&!S.T.some((x,i)=>knowsTask(h,x)))__bad.push('goes about a job unknown to them')}}0`);
    const r = J(`({bad:[...new Set(__bad)],st:G.md.st,d:pcS()?pcDone():G.md.d.filter(v=>v==1).length,out:hunters().filter(h=>h.out).length,know:hunters().filter(h=>h.ai&&kpOpen().some(x=>knowsTask(h,x))).length,oops:typeof OOPS=='undefined'?[]:[...OOPS.keys()]})`);
    ok(!r.bad.length && !r.oops.length, `${mode}: nobody goes for what they cannot know of ${JSON.stringify(r)}`); ok(r.st + r.out <= 1 && (mode != 'obj' || r.d <= 1), `${mode}: with a player who only stands there, nearly nothing is done after four minutes`);
  }
});
console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (bad ? bad + ' failed' : 'seekers ok')); process.exit(bad ? 1 : 0);
