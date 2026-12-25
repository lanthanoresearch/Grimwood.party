// AI people do not know where things are until they have seen them, been told, or have a map (owner message 289;
// src/js/55h-know.js, 51-team pickGoal, 55-modes modeAI). In Node, no browser.
//   node scripts/test-ai-search.mjs                       the check: eyes, telling, maps, memory, and three nights watched
//   node scripts/test-ai-search.mjs measure [modes=obj,reach,roam,cold,objm,reachm] [seeds=10] [root=<another tree of the game>]
//      whole nights of AI people alone, one line each and a table per mode. root= measures another version (how it was
//      before) with the same eyes: what somebody could know there is worked out by this version's 55h file.
//      objm and reachm: with the monster about; the others without one.
import {readFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here = join(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), opt = (k, d) => (args.find(a => a.startsWith(k + '=')) || k + '=' + d).slice(k.length + 1);
const root = opt('root', here), measure = args.includes('measure');
const {bootNode} = await import(join(root, 'scripts/lib-node-game.mjs'));
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 1, day: false}), E = s => g.ev(s);
const old = E(`typeof knowStep!='function'`);
/* the same eyes for a version that has none of its own: a tracker that only watches */
if (old) E(`globalThis.__K=(()=>{const teamSay=()=>0,modeSend=()=>0,mapOn=()=>0;${readFileSync(join(here, 'src/js/55h-know.js'), 'utf8').replace(/const mapOn = .*/, '')};return {knowStep,knowOf,kpOpen,kpK,KN}})();0`);
else E(`globalThis.__K={knowStep:()=>0,knowOf,kpOpen,kpK,KN};0`);
/* whoever only walks on dry ground, with nothing in hand to do, is moved by the walking alone (moveBody, waterStep), and everybody
   thinks ten times a second: whole nights in seconds. Anything else (water, a fall, a job, a climb, the monster near) is the real thing */
if (measure) E(`{const H0=hunterStep,T0_=aiThink;let tick=0;
 /* (the water is where it is: looked up once for every half metre) */const memo=(f,C=new Map())=>[(k,g)=>{if(!globalThis.__on)return g();let v=C.get(k);if(v===undefined)C.set(k,v=g());return v},C],[a,A]=memo(),[b,B]=memo(),wb=wBad,wa=waterAt,kk=(x,z)=>round(x*2)*16384+round(z*2);
 wBad=(e,x,z)=>e.mon?wb(e,x,z):a(kk(x,z),()=>wb(e,x,z));waterAt=(x,z)=>b(kk(x,z),()=>wa(x,z)??null);
 /* the ground from a grid of one metre, filled in as it is walked */const HN=2600,HG=new Float32Array(HN*HN),th=terrainH,hg=(i,j)=>{const k=i*HN+j;let v=HG[k];if(!(v>-1e5))HG[k]=v=th(i-1300,j-1300);return v};
 terrainH=(x,z)=>{if(!globalThis.__on||!(abs(x)<1290&&abs(z)<1290))return th(x,z);const i=floor(x),j=floor(z),u=x-i,v=z-j,p=i+1300,q=j+1300;return (hg(p,q)*(1-u)+hg(p+1,q)*u)*(1-v)+(hg(p,q+1)*(1-u)+hg(p+1,q+1)*u)*v};
 globalThis.__fresh=on=>{A.clear();B.clear();if(!on)HG.fill(-1e6);globalThis.__on=on};
 aiThink=(e,dt)=>{const A=e.ai;if(e.mon||!A.I||e.state!='ok'||(e.id+(tick=round(G.t*20)))%2)return T0_(e,dt*(e.mon||e.state!='ok'?1:A.odd?2:1)),A.odd=1,A.I;A.I.jump=0;return A.I};
 hunterStep=(e,I,dt)=>{
  if(e.state!='ok'||e.wL!=null||e.seat||e.use||e.act||e.anim||e.ask||e.asking||e.ov||e.offs||e.brb||e.rp||e.fh||I.use||I.f||I.g||I.x||I.h||I.n||I.atk||I.thr||I.jump||I.crouch||I.stance||e.bal>.05||e.jp>0||e.getup>0||e.stum>.05||e.stun>0||e.dis>0||!e.ground||e.pr0||e.tool&&e.tool.ammo>0||bleeding(e)||monsters().some(m=>alive(m)&&dist2(m.pos,e.pos)<40))return H0(e,I,dt);
  e.st+=dt;e.cd=max(0,e.cd-dt);e.usedE=0;e.crouch=e.prone=false;if(e.lt&&e.lt.k=='torch'&&e.lt.lit){e.lt.fuel-=dt;if(e.lt.fuel<=0){e.lt.fuel=0;e.lt.lit=0}}
  if(round(G.t*20)%4==e.id%4)waterStep(e,dt*4);if(e.state!='ok'||e.wL!=null)return;
  e.look=I.yaw;e.pitch=I.pitch;let x=I.mx,z=I.mz;const l=hypot(x,z);if(l>1){x/=l;z/=l}const run=I.run&&l>.1&&!e.tired;
  if(run){e.en-=dt*9;if(e.en<=0){e.en=0;e.tired=true}}else e.en=min(enMax(e),e.en+dt*(l>.1?6:11)*restOf(e));if(e.en>28)e.tired=false;
  if(l>.1)e.yaw=dampA(e.yaw,atan2(x,z),6,dt);moveBody(e,x,z,(run?heroStatsOf(e).speed.total:(e.tired?1.5:2)*paceOf(e)),startOf(e),dt);landShock(e,e.landed);e.landed=0}}0`);
E(`globalThis.__S={
  /* a night of AI people alone: the player's own person is played by the AI too */
  start(mode,seed,o){globalThis.__fresh&&__fresh(0);__seed(seed*7919+13);paused=false;COLD.win=0;menuScene();SET.role='h';SET.soloWho='ai';SET.fill=true;SET.mon=o.mon||0;SET.max=(o.n||5)+(o.mon||0);
    hostGame(1);SET.mode=mode;SET.len=30;SET.wake=0;SET.flares=o.flares||2;SET.goals=o.goals||2;SET.opt={...SET.opt,map:o.map??[0,1,3,4,1][seed%5],hard:1};
    startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}
    globalThis.__fresh&&__fresh(1);paused=false;G.howNext=0;COLD.win=o.cold?1:0;if(o.cold)for(const r of REGL)if(r.t=='camp')campSet(r);
    G.me.ai=mkHumAI(G.me.id);this.t0=G.t;this.o=o;this.by={};this.first=null;this.foundT=null;this.doneT=null;this.aim=[0,0,0];this.idle=[0,0];this.near=0;this.wet=0;this.n=0;this.st=G.md.st;
    this.p0=hunters().map(h=>[...h.pos]);this.goals=this.open();return G.phase},
  open(){return this.o.cold?REGL.filter(r=>r.t=='camp'&&hypot(r.x,r.z)<420).map(r=>({p:fireP(r),r})):__K.kpOpen().filter((x,i)=>!G.md.d[i])},
  knows(h,x){const K=__K.knowOf(h);return x.r?K.P.has(x.r):K.T.has(__K.kpK(x.p))},
  step(dt){T0+=dt;const M=monsters();if(${old ? 1 : 0})__K.knowStep();simStep(dt,{});G.ev.length=0;
    /* the figures only where something hangs on them: whoever is down or falling, and close to the monster */
    for(const e of G.ents)if(!(e.state=='dead'&&e.frozen)&&!e.out&&(e.state!='ok'||M.some(m=>m!==e&&alive(m)&&dist2(m.pos,e.pos)<25)||e.mon&&hunters().some(h=>alive(h)&&dist2(h.pos,e.pos)<25))){e.rig.update(e,dt,surf);if(e.state=='dead'&&(e.deadT||0)>8)e.frozen=1}
    if(G.t>=(this.nx||0)||this.nx>G.t+2){this.nx=G.t+1;this.look()}},
  /* once a second: which way everybody goes, and what they could know */
  look(){const O=this.open(),D=G.md;if(!O.length)return;
    if(this.doneT==null&&!this.o.cold&&(D.st>this.st||D.d.some(v=>v)||hunters().some(h=>h.out)))this.doneT=G.t;
    for(const h of hunters()){if(!alive(h)||h.kst)continue;this.n++;const B=this.by[h.id]||(this.by[h.id]={H:[],len:0,un:0,key:''}),k=O.map(x=>__K.kpK(x.p)).join();
      const p=[h.pos[0],h.pos[2]],kn=O.some(x=>this.knows(h,x)),q=B.H[B.H.length-1];
      if(B.key!=k){B.key=k;B.s=p;B.len=B.un=0;B.H=[]}
      if(q){const d=hypot(p[0]-q[0],p[1]-q[1]);if(d<15){B.len+=d;if(!kn)B.un+=d}}
      B.H.push(p);if(B.H.length>9)B.H.shift();
      if(kn&&this.foundT==null)this.foundT=G.t;
      if(h.wsw)this.wet++;if(monsters().some(m=>alive(m)&&dist2(m.pos,h.pos)<25))this.near++;
      if(h.state=='ok'){this.idle[1]++;const a=B.H[0];if(!h.seat&&B.H.length>8&&hypot(p[0]-a[0],p[1]-a[1])<1.5)this.idle[0]++}
      /* knows none of them, and walks: how near to straight at one of them? w: how much of the compass that is by chance */
      if(!kn&&B.H.length>8){const a=B.H[0],dx=p[0]-a[0],dz=p[1]-a[1],w=12*PI/180;if(hypot(dx,dz)>6){const F=O.filter(x=>hypot(x.p[0]-p[0],x.p[2]-p[1])>15);if(F.length){this.aim[0]++;
        if(F.some(x=>abs(wrapA(atan2(dx,dz)-atan2(x.p[0]-p[0],x.p[2]-p[1])))<w))this.aim[1]++;this.aim[2]+=1-pow(1-w/PI,F.length)}}}
      /* the first to get to one: how straight they came, and how much of the way they walked without knowing it */
      const X=O.find(x=>hypot(x.p[0]-p[0],x.p[2]-p[1])<12);if(X&&!this.first&&B.s)this.first={t:G.t,eff:clamp(hypot(X.p[0]-B.s[0],X.p[2]-B.s[1])/max(1,B.len)),un:B.un/max(1,B.len),len:B.len}}},
  run(secs,stop){const end=G.t+secs;while(G.t<end&&!G.winner&&!(stop&&stop()))this.step(.05);return G.winner||''},
  res(){const H=hunters(),how={};for(const h of H)if(h.state=='dead')how[h.how||'?']=(how[h.how||'?']||0)+1;const f=this.first,R=v=>Math.round(v*100)/100;
    return {t:round(G.t-this.t0),w:G.winner||'',st:G.md.st,of:G.mp.S.length,out:H.filter(h=>h.out).length,n:H.length,how,found:this.foundT==null?null:round(this.foundT-this.t0),done:this.doneT==null?null:round(this.doneT-this.t0),
      first:f&&{t:round(f.t-this.t0),eff:R(f.eff),un:R(f.un),len:round(f.len)},aim:this.aim.map(R),idle:R(this.idle[0]/max(1,this.idle[1])),near:R(this.near/max(1,this.n)),wet:R(this.wet/max(1,this.n)),cold:H.filter(alive).map(h=>R(h.cold||0)),oops:typeof OOPS=='undefined'?[]:[...OOPS.keys()]}}};0`);
const N = (mode, seed, o = {}) => { const r = E(`__S.start('${mode}',${seed},${JSON.stringify(o)})`); if (r != 'play') throw Error('no night'); };
const J = s => JSON.parse(E(`JSON.stringify(${s})`));
const MODES = {obj: ['obj', {goals: 2}, 600], reach: ['reach', {}, 540], roam: ['roam', {}, 300], cold: ['night', {cold: 1}, 400], objm: ['obj', {goals: 2, mon: 1}, 600], reachm: ['reach', {mon: 1}, 540]};

if (measure) {
  const seeds = +opt('seeds', 10), from = +opt('from', 1), med = L => { L = L.filter(v => v != null).sort((a, b) => a - b); return L.length ? L[L.length >> 1] : '-' };
  for (const m of opt('modes', 'obj,reach,roam,cold,objm,reachm').split(',')) {
    const [mode, o, S0] = MODES[m], secs = +opt('secs', S0), L = [];
    for (let s = from; s < from + seeds; s++) {
      const t = Date.now(); N(mode, s, o); E(`__S.run(${secs},${m == 'roam' ? '()=>G.md.st>1' : m == 'cold' ? 'null' : 'null'});0`);
      const r = J('__S.res()'); L.push(r); console.log(m, 'seed', s, JSON.stringify(r), ((Date.now() - t) / 1000).toFixed(0) + ' s real');
    }
    const sum = (f, X = L) => X.reduce((a, r) => a + f(r), 0), F = L.filter(r => r.first), a = [0, 1, 2].map(i => sum(r => r.aim[i]));
    console.log(`== ${m}${old ? ' (before)' : ''}: ${L.length} nights
   the first to reach a goal came straight there without knowing it (way at least .8 straight, more than half of it unknowing): ${F.filter(r => r.first.eff >= .8 && r.first.un > .5).length} of ${F.length} nights
   walking straight at a goal they do not know: ${(100 * a[1] / Math.max(1, a[0])).toFixed(0)}% of the time (by chance ${(100 * a[2] / Math.max(1, a[0])).toFixed(0)}%)
   first goal in sight after ${med(L.map(r => r.found))} s (median; ${L.filter(r => r.found != null).length} nights), first one reached after ${med(F.map(r => r.first.t))} s (${F.length} nights), first job done after ${med(L.map(r => r.done))} s (${L.filter(r => r.done != null).length})
   nights finished ${L.filter(r => r.w == 'esc').length} of ${L.length}${m == 'cold' ? '' : ' (stages ' + L.map(r => r.w == 'esc' ? 'all' : r.st + '/' + r.of).join(' ') + ')'}, ended ${JSON.stringify(L.map(r => r.w || '-').join(' '))}, out ${sum(r => r.out)} of ${sum(r => r.n)}
   dead ${JSON.stringify(L.reduce((h, r) => { for (const k in r.how) h[k] = (h[k] || 0) + r.how[k]; return h }, {}))}; standing about ${(100 * sum(r => r.idle) / L.length).toFixed(1)}%, swimming ${(100 * sum(r => r.wet) / L.length).toFixed(2)}%, within 25 m of the monster ${(100 * sum(r => r.near) / L.length).toFixed(1)}% of the time${m == 'cold' ? ', cold at the end ' + JSON.stringify(L.map(r => Math.max(0, ...r.cold))) : ''}
   faults ${JSON.stringify([...new Set(L.flatMap(r => r.oops))])}`);
  }
  await g.close(); process.exit(0);
}

/* ---------- the check ---------- */
const t0 = Date.now();
N('obj', 4, {goals: 4, n: 7, map: 1});
E(`globalThis.__H=hunters();globalThis.__x=curStage().T[0];
/* everybody far apart, out in the woods, knowing nothing; q: at d metres from the task, looking at it (or away) */
globalThis.__clear=()=>{KN.night=null;knowNight();__H.forEach((h,i)=>{h.ai=h.ai||mkHumAI(h.id);h.ai.threat=null;h.ai.hide=0;h.state='ok';h.tool=h.back=null;const a=i*.9;h.pos=[__x.p[0]+sin(a)*(500+i*40),0,__x.p[2]+cos(a)*(500+i*40)];h.pos[1]=terrainH(h.pos[0],h.pos[2])})};
globalThis.__put=(h,p,d,a,away)=>{h.pos=[p[0]+sin(a)*d,0,p[2]+cos(a)*d];h.pos[1]=surf(h.pos[0],h.pos[2],p[1]+2);h.look=h.yaw=atan2(p[0]-h.pos[0],p[2]-h.pos[2])+(away?PI:0)};
globalThis.__look=(h,n)=>{for(let i=0;i<n;i++)knowEyes(h,knowOf(h))};0`);
{
  const near = J(`(()=>{let see=0,back=0,n=0;for(let k=0;k<12;k++){for(const away of [0,1]){__clear();__put(__H[1],taskSg(__x),12,k*.52,away);__look(__H[1],12);if(knowsTask(__H[1],__x))away?back++:see++}n++}return [see,back,n]})()`);
  ok(near[0] >= 10, `eyes: a job 12 m in front of them is seen (${near[0]} of ${near[2]} sides)`);
  ok(near[1] <= 2, `eyes: with their back to it they do not know it (${near[1]} of ${near[2]})`);
  const far = J(`[60,150,300,600,1100].map(d=>{let s=0;for(let k=0;k<24;k++){__clear();__put(__H[1],taskSg(__x),d,k*.262);__look(__H[1],3);if(knowsTask(__H[1],__x))s++}return s})`);
  console.log('      from 60, 150, 300, 600, 1100 m, all round: seen from ' + far.join(', ') + ' of 24 spots');
  ok(far[4] == 0 && far[3] <= far[0] && far[0] > 0, 'eyes: seen from fewer places the further off, and not at all from a kilometre');
  const roof = J(`(()=>{const B=KN.S.find(r=>r.t=='cabin'||r.t=='barn');return !B||!eyeSky([B.x,B.h+1.6,B.z],[B.x+60,B.h+50,B.z])})()`); ok(roof, 'eyes: no smoke in the sky from under a roof');
}
{
  const r = J(`(()=>{__clear();const [a,b,c]=__H.slice(1),k=kpK(__x.p),P=KN.S[0];knowOf(a).T.add(k);knowOf(a).P.set(P,{v:-1,lit:false});b.pos=[a.pos[0]+5,a.pos[1],a.pos[2]];const L=__H.filter(h=>h!==G.me);
    const at=G.t;for(let i=0;i<8;i++){G.t+=1;knowTalk(L)}return [knowsTask(b,__x),knowsPlace(b,P),knowsTask(c,__x),knowsPlace(c,P)]})()`);
  ok(r[0] && r[1], 'told: somebody five metres off hears of the job and the place'); ok(!r[2] && !r[3], 'told: somebody far away does not');
  const p = J(`(()=>{__clear();const a=__H[1],me=G.me,was=me.ai;me.ai=null;me.pos=[a.pos[0]+4,a.pos[1],a.pos[2]];knowOf(me).T.add(kpK(__x.p));const L=[me,a],o=[];for(let i=0;i<8;i++){G.t+=1;knowTalk(L);o.push(knowsTask(a,__x)?1:0)}me.ai=was;return o})()`);
  ok(!p[1] && p[7], 'told: a player who knows it lets them know by being with them for a few seconds (' + p.join('') + ')');
  const m = J(`(()=>{__clear();const a=__H[1];a.tool={id:9e6,k:'map'};__look(a,1);const o=[kpOpen().every(x=>knowsTask(a,x)),KN.S.every(r=>knowsPlace(a,r)),kpOpen().some(x=>knowsTask(__H[2],x))];a.tool=null;return o})()`);
  ok(m[0] && m[1] && !m[2], 'a map: whoever has one knows every job of now and every place, nobody else does');
}
{
  const s = J(`(()=>{__clear();const f=()=>JSON.stringify(__H.map(h=>{const K=knowOf(h);return [[...K.T].sort(),[...K.E].sort(),KN.S.map(r=>K.P.has(r)?K.P.get(r).v>=0?2:1:0).join('')]}));
    __H.forEach((h,i)=>{const K=knowOf(h);kpOpen().forEach((x,j)=>{if((i+j)%2)K.T.add(kpK(x.p));if((i+j)%3==1)K.E.add(kpK(x.p))});KN.S.forEach((r,j)=>{if((i*7+j)%3)K.P.set(r,{v:j%2?5:-1,lit:false})})});
    const a=f(),w=JSON.parse(JSON.stringify(modeWire())),n=JSON.stringify(w.kn).length;KN.night=null;modeApply(w);const b=f();return [a==b,n,__H.length]})()`);
  ok(s[0], 'memory: what everybody knows is the same after a change of host or a saved night'); ok(s[1] < 90 * s[2], `memory: small enough to send (${s[1]} letters for ${s[2]} people)`);
  ok(J(`(()=>{const h=__H[2],n=knowOf(h).T.size+knowOf(h).P.size;killH(h,'claw');respawnH(h);const e=G.ents.find(x=>x.id==h.id);return e!==h&&knowOf(e).T.size+knowOf(e).P.size==n&&n>0})()`), 'memory: whoever comes back from the dead still knows it');
}
/* three nights watched: where they head, and that nobody ever goes about a job they do not know of */
{
  const A = [0, 0, 0], bad = [];
  for (const [mode, seed, o] of [['obj', 5, {goals: 3}], ['reach', 6, {}], ['night', 7, {cold: 1}]]) {
    N(mode, seed, o);
    for (let t = 0; t < 110; t += 1) {
      E('__S.run(1);0');
      for (const b of J(`(()=>{const o=[];for(const h of hunters()){const A=h.ai;if(!A||!alive(h))continue;const S=curStage();
        if(A.why=='task'&&S&&S.T&&!S.T.some(x=>knowsTask(h,x)))o.push('${mode}: goes about a job unknown to them');if(A.why=='warm'&&!knownFire(h,1e4,1)&&!knownFire(h,1e4,0))o.push('${mode}: heads for a fire unknown to them')}
        for(const c of CREW.L){const L=ent(c.lead);if(L&&c.g&&c.g.r&&!c.m.some(id=>ent(id)&&knowsPlace(ent(id),c.g.r))&&c.g!==__S.lg)o.push('${mode}: a crew makes for a place nobody of it has seen: '+c.g.r.t);__S.lg=c.g}return o})()`)) bad.push(b);
    }
    const r = J('__S.res()'); r.aim.forEach((v, i) => A[i] += v); console.log('      ' + mode, JSON.stringify(r)); if (r.oops.length) bad.push(...r.oops);
  }
  ok(!bad.length, 'nobody goes where they cannot know of' + (bad.length ? ': ' + [...new Set(bad)].join('; ') : ''));
  const a = A[1] / Math.max(1, A[0]), c = A[2] / Math.max(1, A[0]); ok(a < c * 2 + .06, `walking straight at something they do not know: ${(100 * a).toFixed(0)}% of the time, by chance it would be ${(100 * c).toFixed(0)}%`);
}
await g.close();
console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (fails ? fails + ' failed' : 'ai search ok'));
process.exit(fails || process.exitCode ? 1 : 0);
