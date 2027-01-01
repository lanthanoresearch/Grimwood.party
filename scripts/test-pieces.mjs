// Objectives: the pieces of a recorder (owner messages 227 to 230, 289, 383, 412; src/js/55f-pieces.js). The whole game in Node, about a minute.
//   node scripts/test-pieces.mjs [parts=rules,lands,winter,net,ai,ai2]
// Without parts= they run side by side, each in a process of its own.
import {spawn} from 'node:child_process';
import {nodeNight} from './lib-node-sim.mjs';
if (!process.argv.some(a => a.startsWith('parts='))) {
  const t0 = Date.now(), L = await Promise.all(['ai', 'ai2', 'lands', 'winter', 'rules', 'net'].map(k => new Promise(res => { let o = ''; const c = spawn(process.execPath, [process.argv[1], 'parts=' + k]); c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', x => { console.log(o.trimEnd()); res(x) }) })));
  console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (L.some(Boolean) ? 'FAILED' : 'pieces ok')); process.exit(L.some(Boolean) ? 1 : 0);
}
const ONLY = process.argv.find(a => a.startsWith('parts=')).slice(6).split(','), t00 = Date.now();
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
/* n people, the first is the player (nobody at the keys); the others stand still unless ai */
const night = (goals, seed, o = {}) => {
  const S = nodeNight({role: 'h', seed: 'PC' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed * 91})};SET.fill=true;SET.max=${(o.n || 3) + (o.mon ?? 1)};SET.mon=${o.mon ?? 1};SET.mode='obj';SET.wake=0;SET.goals=${goals};SET.mk='b';Object.assign(SET.opt,{hard:1,lives:1,map:${o.map ?? 1},sea:${o.sea || 0}${o.nb != null ? ',nb:' + o.nb : ''}})`});
  S.J = s => JSON.parse(S.E(`JSON.stringify(${s})`));
  S.E(`{let s=${seed}*7919+1;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}paused=false;G.howNext=0;globalThis.__I={};globalThis.__said=[];{const f=say;say=(t,s)=>{__said.push(t);f(t,s)}}readInput=e=>({...IDLE,yaw:e.look,pitch:0,...__I});globalThis.H=k=>hunters()[k];
    if(!${o.ai ? 1 : 0}){for(const e of G.ents)e.ai=null;for(const m of monsters()){m.pos=[0,0,-420];m.pos[1]=terrainH(0,-420)}hunters().forEach((h,i)=>{if(i)h.own='p'+i})}
    globalThis.__step=(secs,stop)=>{const end=G.t+secs;while(G.t<end&&!G.winner&&!(stop&&stop())){T0+=.05;const me=G.me;simStep(.05,me&&!me.ai?{[me.id]:readInput(me)}:{});for(const v of G.ev)if(v.type=='mode')try{modeFx(v)}catch(x){globalThis.__err=x.stack}globalThis.__evs?.push(...G.ev);G.ev.length=0;for(const e of G.ents)if(e.state!='ok'&&!e.out&&!e.frozen||monsters().some(m=>alive(m)&&m!==e&&dist2(m.pos,e.pos)<20))e.rig.update(e,.05,surf)}return G.t};
    /* somebody right at p, looking at it */
    globalThis.put=(e,p,R=1)=>{let q=null;for(let r=R;r<1.8&&!q;r+=.25)for(let k=0;k<16&&!q;k++){const a=k*.393,x=p[0]+sin(a)*r,z=p[2]+cos(a)*r,y=surf(x,z,p[1]+.6);if(abs(y-p[1])<1.3&&waterAt(x,z)==null)q=[x,y,z]}e.pos=q||[...p];e.vel=[0,0,0];e.state='ok';e.life=100;e.act=e.use=null;e.usedE=0;e.look=e.yaw=atan2(p[0]-e.pos[0],p[2]-e.pos[2])};
    globalThis.doIt=(e,i,sm)=>{const S=pcS();put(e,sm?S.T[i].sg:S.T[i].p);const q=interact(e);if(!q||q.a!='mode'||q.i!==i||!!q.sm!=!!sm)return q&&q.s||'nothing';doUse(e,q);return ''};
    /* the helicopter's box stands at drop-off k; somebody puts in what they have */
    globalThis.boxAt=k=>{const s=heliSite(pcAir().T[k]);G.md.hl={dp:1,k:'hover',t:G.t-9,T:60,i:k,i0:-1,rm:0,lv:[0,0,0,0,0],up:[],ab:[],q:[],n:0,rs:G.t-8,r:0,sn:0,a:[s.f[0],s.f[2]],va:[0,0],b:[s.f[0],s.f[2]],vb:[0,0],yb:0,last:G.t}};
    /* (it drifts up and down: they wait until it hangs so that it opens) */
    globalThis.give=(e,k=0)=>{boxAt(k);for(let n=0;n<80;n++){const B=pcBox();put(e,[B.p[0],terrainH(B.p[0],B.p[2]),B.p[2]],.7);if(!pcWhy(e,B))break;G.t+=.25}const q=interact(e);if(!q||!q.bx)return q&&q.s||'nothing';doUse(e,q);return ''};0`);
  return S;
};
const part = async (k, f) => { if (ONLY.includes(k)) { const t = Date.now(); await f(); console.log(`     (${k}: ${((Date.now() - t) / 1000).toFixed(0)} s)`) } };

await part('rules', () => {
  const S = night(5, 1, {n: 3}), {E, J} = S;
  ok(E('goalsOf()') == 5 && E('G.mp.S.length') == 1 && J('kpOpen().filter((x,i)=>!G.md.d[i]&&!x.dp).length') == 5, 'five objectives, all of them open from the start');
  ok(J('new Set(pcS().T.slice(0,5).map(x=>x.pc)).size') == 5, 'five different pieces: ' + J('pcS().T.slice(0,5).map(x=>x.j+" gives "+x.pc)').join(', '));
  ok(J('[1,0,2,9,10,11,"7",undefined].map(goals=>setGoals({goals}))').join() == '1,4,2,8,8,8,7,4', 'how many: 1 to 8, more from before becomes 8, nothing chosen is 4');
  const smoke = () => J(`pcS().T.map((x,i)=>{const P=[],c=[x.sg[0]+60,x.sg[1]+30,x.sg[2]],S=pcS();pcLights({...S,T:S.T.map((y,k)=>k==i?y:{...y,sg:[9e4,0,9e4],p:[9e4,0,9e4]})},c,[],P,null);return P.filter(p=>p.t==3&&p.c[2]>p.c[0]*1.5).length})`);
  ok(smoke().slice(0, 5).every(n => n > 5) && smoke().slice(5).every(n => !n), 'blue smoke over each: ' + smoke().slice(0, 5).join(' '));
  /* any order, two at once, held for as long as it takes */
  ok(E('doIt(H(0),3,1)') != '' && !J('G.md.sm.some(Boolean)'), 'the smoke cannot be put out before the work is done');
  E('put(H(0),pcS().T[3].p);__I={use:1};0'); E('__step(1)'); ok(E('pcDone()') == 0 || J('pcS().T[3].t<1.5'), 'a moment is not enough'); E('__step(12)'); ok(E('!!G.md.d[3]') && E('pcHave()') == 1 && E('!!H(0).usedE'), 'held: the fourth one first. ' + J('__said').pop());
  E('__I={};__step(.3)'); ok(E('doIt(H(1),0)') == '' && E('doIt(H(2),4)') == '', 'somebody else the first and the fifth'); E('__step(.2)'); ok(E('pcHave()') == 3 && J('G.md.by').filter(Boolean).length == 3, 'three of five, everybody\'s together: ' + J('__said').slice(-2).join(' / '));
  ok(smoke().slice(0, 5).every(n => n > 5), 'the smoke goes on where the work is done');
  E('put(H(0),pcS().T[3].sg);__I={use:1};0'); E('__step(1)'); ok(!E('G.md.sm[3]'), 'one second at the can is not enough'); E('__step(3)'); ok(E('G.md.sm[3]') == 1, 'two are: ' + J('__said').pop()); E('__I={};__step(.2)');
  E(`G.t+=30`); ok(smoke()[3] == 0 && smoke()[0] > 5, 'its smoke is gone, the others are not'); ok(E('pcHave()') == 3, '  and the piece is still theirs');
  /* dead: the pieces lie there */
  E(`globalThis.p0=[...H(1).pos];killH(H(1),'claw');__step(1)`); const F = J(`pcS().T.slice(5,10).filter((x,i)=>!G.md.d[5+i]).map(x=>dist2(x.p,p0))`);
  ok(F.length == 1 && F[0] < 4 && E('pcHave()') == 2, `who had one dies: it lies there, ${(F[0] || 0).toFixed(1)} m from where they stood. ` + J('__said').pop()); ok(smoke().slice(5).every(n => !n) && /No smoke/.test(J('__said').pop()), '  and no smoke shows where');
  E('doIt(H(0),1);doIt(H(0),2);__step(.2)'); ok(!E('G.winner') && J('G.md.d.slice(0,5)').every(Boolean), 'all the work is done, one piece still on the ground: not over');
  ok(E('doIt(H(2),5+0)') == '', 'somebody picks it up'); E('__step(.5)'); ok(!E('G.winner') && E('pcHave()') == 5 && E('pcIn()') == 0, 'the living have all five: that is half of it');
  ok(J('pcAir().T.length') == 5 && E('hunters().filter(alive).every(h=>!interact(h)?.bx)'), 'five drop-offs, and no box there by itself');
  ok(E('give(H(2),3)') == '' && E('pcIn()') == 2, 'who has two puts both in at once: ' + (E('__step(.2)'), J('__said').pop())); ok(/2 pieces in the canister. 2 of 5 delivered/.test(J('__said').pop()), '  everybody is told'); ok(E('pcLoad(H(2)).length') == 0 && E('pcHeld(0)===null') && E('give(H(2),3)') != '', '  they have them no more, and nobody puts in nothing');
  ok(J('pcRows()').filter(r => r.t == 'Delivered' && r.d).length == 2, '  and the list says so'); ok(E('give(H(0),1)') == '', 'the other three at another one'); ok(E('__step(.5)') && E('G.winner') == 'set', 'all in the box: won, though somebody died');
  const R = J(`(()=>{const R=G.R||result('set');return{a:riseHead(R),b:riseLine(R),ok:R.P.map(p=>p.ok),lv:R.P.map(p=>lvWon?lvWon(R,p.id):1)}})()`.replace('lvWon?lvWon(R,p.id):1', '1')); ok(R.ok.filter(Boolean).length == 2 && /All 5/.test(R.b), `the end: "${R.a}. ${R.b}"`);
  /* the body at each kind of work, at a can, at a fallen piece, at the box */ const kinds = new Set();
  const pose = [6, 7, 8].flatMap(sd => { const Q = night(8, sd, {n: 1}); for (const j of Q.J('pcS().T.slice(0,8).map(x=>x.j)')) kinds.add(j); return Q.J(`(()=>{const e=G.me,S=pcS(),o=[];G.items.length=0;const at=(p,i,sm)=>{put(e,p);const q=interact(e);if(!q||q.i!==i){o.push('no prompt at '+i);return}e.use={key:'mode',k:'mode',t:0,len:q.t,limb:0};for(let k=0;k<30;k++){T0+=.05;e.use.t+=.03;e.useP=q.p;e.rig.update(e,.05,surf)}e.use=null;e.useP=null};for(let i=0;i<S.n;i++){at(S.T[i].p,i);G.md.d[i]=1;G.md.cr[i]=e.id;at(S.T[i].sg,i,1);G.md.sm[i]=1}G.md.cs[2]=[...S.T[2].sg];pcSync();at(S.T[10].p,10);boxAt(2);at(pcBox().p,2*S.n+2);return o.concat(typeof OOPS=='undefined'?[]:[...OOPS.keys()])})()`) });
  ok(!pose.length && kinds.size == 10, 'hands and body at all ten kinds of work, a can, a fallen piece and the box ' + pose.join('; '));
  ok(!E('globalThis.__err'), 'no fault in the words ' + (E('globalThis.__err') || ''));
});

await part('rules', () => {
  /* one person alone with two; everybody dead; the monster dead; leaving the game; nowhere to be reached */
  const S = night(2, 2, {n: 1}), {E, J} = S; ok(E('hunters().length') == 1 && E('doIt(H(0),1)') == '' && E('doIt(H(0),0)') == '', 'one person alone, two objectives'); E('__step(.3)'); ok(!E('G.winner') && E('give(H(0))') == '', '  and both into the box'); E('__step(.3)'); ok(E('G.winner') == 'set', '  won: ' + E('modeLine(result("set"))'));
  const O = night(1, 9, {n: 1}); ok(O.J('pcS().n') == 1 && O.E('doIt(H(0),0)') == '', 'only one: ' + O.E('goalOf(G.me)')); O.E('__step(.3)'); ok(!O.E('G.winner') && O.E('give(H(0),4)') == '' && (O.E('__step(.3)'), O.E('G.winner')) == 'set', '  two steps at the least: get it, bring it. ' + O.E('modeLine(result("set"))'));
  const T = night(4, 3, {n: 3}); T.E('doIt(H(0),0);doIt(H(1),1);doIt(H(1),2);H(1).left=1;killH(H(1),"left");__step(.5)');
  ok(T.E('pcHave()') == 1 && T.J('G.md.cs.filter(Boolean).length') == 2, 'who leaves the game leaves theirs behind (' + T.J('__said').pop() + ')');
  const lost = T.J(`(()=>{const out=[],home=pcS().T[0].sg;let w=null;for(let r=20;r<WR&&!w;r+=5)for(let a=0;a<TAU;a+=.08){const x=cos(a)*r,z=sin(a)*r,l=waterAt(x,z);if(l!=null&&l-terrainH(x,z)>1.5){w=[x,l,z];break}}for(const p of[[WR+60,-50,0],w,[NaN,0,NaN],[3e6,0,3e6]]){if(!p){out.push('none');continue}const q=pcRest(...p,home);out.push(q.every(Number.isFinite)&&rimDist(q[0],q[2])<0&&!((waterAt(q[0],q[2])??-1e9)-terrainH(q[0],q[2])>.8))}return out})()`);
  ok(lost.every(v => v === true || v == 'none'), 'over the edge, in deep water, nowhere at all: it lies where somebody can get at it ' + lost.join(' '));
  T.E('H(0).own="x";G.me=H(1);G.ents=G.ents.filter(e=>e!==H(0));__step(.2)'); ok(T.J('G.md.cs.filter(Boolean).length') == 3, 'somebody who is not in the game any more, from one moment to the next: the same');
  T.E(`for(const h of hunters())if(alive(h))killH(h,'claw');__step(1)`); ok(T.E('G.winner') == 'monster', 'everybody dead: ' + T.E('G.winner') + '. ' + T.E('modeLine(result("monster"))'));
});

for (const [name, L] of [['lands', [[0, 0, 8], [1, 0, 1], [2, 0, 8], [3, 0, 8], [4, 0, 2]]], ['winter', [[0, 1, 2], [1, 1, 8, 0], [2, 1, 2], [3, 1, 8], [4, 1, 8]]]]) await part(name, () => {
  /* every land, few and many, also with no buildings: all of them can be walked to and done, and it is won */
  const kinds = {};
  for (const [map, sea, n, nb] of L) {
    const S = night(n, 20 + map * 7 + n, {n: 1, map, sea, nb, mon: 0}), {E, J} = S, T = J('pcS().T.slice(0,pcN()).map(x=>[x.j,x.p,x.sg,x.pc])'); for (const t of T) kinds[t[0]] = 1;
    const why = J(`pcS().T.slice(0,pcN()).map((x,i)=>doIt(H(0),i)||doIt(H(0),i,1)&&x.j+': smoke: '+doIt(H(0),i,1)).filter(Boolean)`), gap = Math.min(...T.flatMap((a, i) => T.slice(i + 1).map(b => Math.hypot(a[1][0] - b[1][0], a[1][2] - b[1][2])))), far = Math.max(...T.map(a => Math.hypot(a[1][0], a[1][2]))); E('__step(.3)');
    const A = J('pcAir().T.map((x,i)=>{const s=heliSite(x);return[x.p[0],x.p[2],s.y-s.f[1],rimDist(x.p[0],x.p[2])<-40&&waterAt(x.p[0],x.p[2])==null,min(...pcS().T.slice(0,pcN()).map(j=>dist2(j.p,x.p)))]})'), ag = Math.min(...A.flatMap((a, i) => A.slice(i + 1).map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))));
    ok(A.length == 5 && A.every(a => a[3] && a[4] > 20) && ag > 90, `  five drop-offs, the nearest two ${ag.toFixed(0)} m apart, ${A.map(a => Math.hypot(a[0], a[1]).toFixed(0)).join(' ')} m out, the box comes down ${Math.max(...A.map(a => a[2])).toFixed(0)} m at the most`); E('give(H(0),2)'); E('__step(.3)');
    ok(T.length == n && !why.length && E('G.winner') == 'set' && gap > 30 && new Set(T.map(t => t[3])).size == n, `land ${map} ${sea ? 'winter' : 'summer'}${nb === 0 ? ', no buildings' : ''}, ${n}: all done and won; the nearest two ${gap.toFixed(0)} m apart, the farthest ${far.toFixed(0)} m out ${why.join('; ')}`);
  }
});

await part('net', () => {
  const A = night(6, 5, {n: 3}), B = night(6, 5, {n: 3}), {E, J} = A;
  ok(JSON.stringify(J('pcS().T.map(x=>[x.j,x.p,x.sg])')) == JSON.stringify(B.J('pcS().T.map(x=>[x.j,x.p,x.sg])')), 'a second page makes the same list by itself');
  E(`doIt(H(0),0);doIt(H(1),1);doIt(H(1),2);doIt(H(2),4);doIt(H(2),4,1);give(H(0),1);killH(H(1),'claw');__step(.5)`);
  const w = J('modeWire()'); B.E(`G.host=0;killH(H(1),'claw');modeApply(${JSON.stringify(w)});0`);
  E('box_=0;boxAt(3);{const B=pcBox();put(H(2),[B.p[0],terrainH(B.p[0],B.p[2]),B.p[2]],.7)}0'.replace('box_=0;','')); B.E(`G.t=${E('G.t')};modeApply(${JSON.stringify(J('modeWire()'))});{const B=pcBox();put(H(2),[B.p[0],terrainH(B.p[0],B.p[2]),B.p[2]],.7)}0`); ok(B.E('(interact(H(2))||{}).bx') == 1 && B.E('pcBox().i') == 3, 'a guest sees the box stand there and may use it'); E('G.md.hl=null;0');
  const see = S => JSON.stringify(S.J('[pcHave(),pcIn(),G.md.dl,G.md.d,G.md.sm,G.md.cr,G.md.cs,pcS().T.slice(6).map((x,i)=>G.md.d[6+i]?0:x.p),pcRows().map(r=>[r.n,r.d])]'));
  ok(see(A) == see(B), 'who comes in late sees the same: ' + B.E('pcCount()') + ' delivered, two on the ground, one smoke out'); ok(w.st == 99, '  a page from before is sent past its last stage');
  /* the host leaves: the other page goes on from there */
  B.E(`G.host=1;0`); ok([1, 2].every(i => B.E(`doIt(H(2),6+${i})`) == '') && [3, 5].every(i => B.E(`doIt(H(0),${i})`) == ''), 'the host leaves, another page takes over'); B.E('give(H(2),0);give(H(0),0);__step(.4)'); ok(B.E('G.winner') == 'set', '  and the night is won there');
  /* a host with the page from before update 3: won when the living have them, blue smoke over the fallen */
  ok(J(`(()=>{const S=modePlan({seed:'old',mode:'obj',goals:10,pcs:1}).S[0];return[S.n,S.T.length,!!S.air]})()`).join() == '10,20,false', 'a host from just before: no drop-offs there');
  /* a host with the page from before */
  ok(J(`modePlan({seed:'old',mode:'obj',goals:4}).S.length`) > 3 && J(`modePlan({seed:'old',mode:'obj',goals:1}).S.length`) >= 1, 'a host with the older page: its rules hold');
  ok(E('modeLateOK()'), 'people may come in while more than one is left'); E('doIt(H(0),3);doIt(H(2),5);give(H(0),1);give(H(2),1);doIt(H(2),8);give(H(2),1)'); ok(!E('modeLateOK()'), '  not for the last one only');
});

await part('ai', () => {
  /* nobody real among the hunted: the AI people do all of it, sharing it out. With a player who only stands there: they leave most of it */
  for (const [n, h, seed, map] of [[8, 7, 32, 3]]) {
    const S = night(n, seed, {ai: 1, n: h, map, mon: 0}), {E, J} = S; E(`G.me.ai=mkHumAI(G.me.id);HELP.any=0;globalThis.__most=0;globalThis.__bad=0;0`); const log = []; let d = 0;
    while (E('G.t') < 1500 && !E('G.winner')) { E(`__step(5);__most=max(__most,new Set(hunters().filter(h=>h.ai&&h.ai.why=='task').map(h=>{const C=MODE_CREW;return Object.keys(C?C.by:{}).find(k=>C.by[k].includes(h.id)&&!G.md.d[k])})).size);for(const h of hunters())if(h.ai&&alive(h)&&h.ai.why=='task'&&!pcS().T.some(x=>knowsTask(h,x)))__bad++`); const q = E('pcDone()'); if (q != d) { d = q; log.push(Math.round(E('G.t'))) } }
    ok(E('G.winner') == 'set', `${n} objectives, ${h} AI people: ${E('G.winner') || 'still on, ' + E('pcCount()')} after ${Math.round(E('G.t'))} s (done at ${log.join(' ')}), brought in by themselves, ${J('G.md.sm').filter(Boolean).length} smokes put out by them`); ok(!E('__bad'), '  nobody goes for what they cannot know of'); if (n > 2) ok(E('__most') > 2, `  shared out: up to ${E('__most')} at once`);
  }
});
await part('ai2', () => {
  const S = night(6, 33, {ai: 1, n: 5, mon: 0}), {E} = S; E('__step(240)'); ok(E('pcDone()') <= 2, `a player who stands there: after four minutes the others have done ${E('pcDone()')} of 6, not all of it`);
  /* nobody real left and nothing found for four minutes: a rough idea for one of them, never while a player is in the woods */
  const r = S.J(`(()=>{const T=()=>hunters().some(h=>h.ai&&kpOpen().some((x,i)=>!G.md.d[i]&&knowsTask(h,x)));for(const h of hunters())knowOf(h).T.clear();HELP.la=G.t-300;const L=hunters().filter(alive);pcHelpEnd(L);const a=T();HELP.in=0;pcHelpEnd(L);const b=T(),q=L.flatMap(h=>[...knowOf(h).T.values()])[0];return[a,b,q&&q.sure]})()`);
  ok(!r[0] && r[1] && !r[2], 'found nothing for minutes with no player left: one of them gets a rough idea of where; with a player there nobody does');
});
console.log(((Date.now() - t00) / 1000).toFixed(0) + ' s; ' + (bad ? bad + ' FAILED' : 'pieces ok')); process.exit(bad ? 1 : 0);
