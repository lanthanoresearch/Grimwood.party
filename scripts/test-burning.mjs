// Whoever steps into a fire burns (owner message 272; src/js/54e-burning.js), in Node, no browser: running past, staying in it,
// clothes that go on burning, rolling, water and rain, fires that are out, the dead, the creature, the AI going round, and the
// same on a guest's page and in the history of nights.
// Usage: node scripts/test-burning.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x === '' ? '' : '   ' + x)); if (!c) bad++ };
const S = nodeSim({seed: 'FLARE1', land: 1, ai: 0, monsters: 1, hunters: 3, rand: 5}), ev = S.ev, J = s => S.json(s);
ev(`globalThis.M=monsters()[0];globalThis.A=hunters()[1];globalThis.me=G.me;
  /* a flat, dry, open place, clear for r metres */
  globalThis.open_=(n=0,r=4)=>{let k=0;for(let i=0;i<9000;i++){const a=i*2.4,d=30+i*.05,x=cos(a)*d,z=sin(a)*d;if(waterAt(x,z)!=null||structNear(x,z,18)||lootSlope(x,z)>.14)continue;let ok=1;for(let j=0;j<60&&ok;j++){const u=j*2.4,w=r*sqrt(j/60),q=[x+sin(u)*w,0,z+cos(u)*w];q[1]=terrainH(q[0],q[2]);const c=[...q];collide(c,.5);if(hypot(c[0]-q[0],c[2]-q[2])>.01||abs(surf(q[0],q[2],q[1]+.6)-q[1])>.05||waterAt(q[0],q[2])!=null)ok=0}if(ok&&k++==n)return[x,terrainH(x,z),z]}};
  globalThis.at=(p,x,z)=>[p[0]+x,terrainH(p[0]+x,p[2]+z),p[2]+z];
  globalThis.P0=open_(0);
  globalThis.light=(left=300)=>{mfAll().length=0;const f=mfLight(P0,0);f.t0=G.t-60;f.end=G.t+left;f.out=f.end+90;BRF.t=null;return f};
  globalThis.fresh=(e,p)=>{Object.assign(e,{pos:[...p],vel:[0,0,0],state:'ok',life:maxLife(e),brx:0,brn:0,chr:0,brT:0,gore:0,crouch:false,prone:false,use:null,act:null,anim:null,wd:0,hurtT:-99,scrN:0,stum:0,en:100,how:null,deadT:0,frozen:0,seat:null});e.wound=[0,0,0,0];e.rig=new Rig(e.mon);G.winner=null;e.look=e.yaw=0};
  globalThis.endGame=()=>{};0`);
const st = (n, o = {}) => S.step(n, {yaw: ev('me.look'), pitch: 0, ...o});
const max = J('maxLife(me)');

/* ---- running past, staying ---- */
ev('light();fresh(me,at(P0,0,-3.2));0'); let n = 0; while (n++ < 90 && J('me.pos[2]-P0[2]') < 2.2) st(1, {mz: 1, run: 1}); st(10);
let q = J('[me.life,me.brn,me.chr,me.state]'); ok('running straight through singes a little', max - q[0] > 1 && max - q[0] < 9 && q[3] == 'ok', (max - q[0]).toFixed(1) + ' of ' + max); ok('and does not set anybody alight', q[1] == 0);
ev('light();fresh(me,at(P0,.5,-3.2));0'); n = 0; while (n++ < 90 && J('me.pos[2]-P0[2]') < 2.2) st(1, {mz: 1, run: 1}); st(10); ok('brushing past its edge: hardly anything', max - J('me.life') < 5, (max - J('me.life')).toFixed(1));
ev('light();fresh(me,at(P0,1.1,0));0'); st(150); ok('beside it nothing at all', J('[me.life,me.chr]').join() == max + ',0');
ev('light();fresh(me,P0);G.ev.length=0;0'); let t = 0, dead = 0, caught = 0, h1 = 0; while (t < 20 * 30 && !dead) { ev('me.pos=[...P0];me.vel=[0,0,0];0'); st(1); t++; if (!caught && J('me.brn') > 0) caught = t; if (t == 30) h1 = max - J('me.life'); if (J('me.state') == 'dead') dead = t }
ok('staying in it kills within some seconds', dead > 90 && dead < 270, (dead / 30).toFixed(1) + ' s'); ok('the longer the worse', h1 < max / 5, h1.toFixed(0) + ' in the first second'); ok('the clothes catch after a moment', caught > 5 && caught < 20, (caught / 30).toFixed(2) + ' s');
ok('they scream', J(`G.ev.some(e=>e.n=='scream'&&e.id==me.id)`)); ok('no blood from it', !J(`G.ev.some(e=>e.type=='blood'||e.type=='mhit'||e.type=='burst')`) && J('me.gore') < .05); ok('the end says burned', J('[me.how,dieTxt({how:me.how})]').join() == 'burn,Burned'); ok('and shows it', J('me.chr') == 1);

/* ---- out of it, still burning ---- */
const after = (setup, o = {}) => { ev(`light();fresh(me,P0);0`); for (let i = 0; i < 45; i++) { ev('me.pos=[...P0];me.vel=[0,0,0];0'); st(1) } ev(`me.pos=at(P0,2.2,0);me.brn=4;globalThis.L0=me.life;${setup};0`); let i = 0; while (i < 300 && J('me.brn') > 0 && J('me.state') == 'ok') { st(1, o); i++ } return [i / 30, J('L0-me.life')] };
const a = after(''), b = after('me.prone=true', {stance: 2}), c = after('me.wd=.6;me.__w=1;{const f=burnStep;burnStep=dt=>{if(me.__w)me.wd=.6;f(dt)}}'); ev('me.__w=0;0');
ok('one goes on burning after stepping out', a[0] > 3 && a[0] < 5 && a[1] > 10, a.map(v => v.toFixed(1)).join(' s, ')); ok('rolling on the ground puts it out sooner', b[0] < a[0] * .55 && b[1] < a[1] * .6, b.map(v => v.toFixed(1)).join(' s, ')); ok('water at once', c[0] < .1, c[0].toFixed(2) + ' s');
ev('WXN.force.r=1;WXN.nowT=null;0'); const d = after(''); ev('WXN.force.r=0;WXN.nowT=null;0'); ok('heavy rain sooner too', d[0] < a[0] * .5, d[0].toFixed(1) + ' s');
ev('fresh(me,at(P0,20,0));me.chr=.5;0'); st(60); ok('the scorch marks stay', J('me.chr') == .5);

/* ---- which fires ---- */
const stand = p => { ev(`fresh(me,${p});BRF.t=null;globalThis.__p=[...me.pos];0`); for (let i = 0; i < 40; i++) { ev('me.pos=[...__p];me.vel=[0,0,0];0'); st(1) } return max - J('me.life') };
ev('light();mfAll()[0].end=G.t-1;0'); ok('embers do nothing', stand('P0') == 0); ev('mfAll()[0].out=G.t-1;0'); ok('nor does a cold one', stand('P0') == 0);
const camp = J(`(()=>{const r=REGL.find(r=>r.t=='camp');return r?REGL.indexOf(r):-1})()`);
if (camp >= 0) { ev(`globalThis.R0=REGL[${camp}];globalThis.CP=()=>{const p=fireP(R0);return[p[0],p[1]-.35,p[2]]};R0.lit=1;0`); const h = stand('CP()'); ok('a campfire burns', h > 8, h.toFixed(0)); ev('R0.lit=null;R0.cold=1;0'); ok('a cold campfire does not', stand('CP()') == 0) }
if (J('PLIGHTS.some(q=>q.fire)')) { const h = stand('(q=>[q.x,q.y,q.z])(PLIGHTS.find(q=>q.fire))'); ok('the small fires in the woods burn', h > 8, h.toFixed(0)) }
ev(`mfAll().length=0;/* (one they let fall before, on fire, burns beside them) */for(const i of G.items)i.lit=0;G.items.push({id:G.nid++,k:'torch',lit:1,fuel:200,p:[P0[0],P0[1]+.04,P0[2]],yaw:0,__t:1});0`); { const h = stand('at(P0,0,.4)'); ok('a burning torch on the ground a little', h > 1 && h < 12, h.toFixed(1)); ok('beside it nothing', stand('at(P0,.5,.4)') == 0); ev('G.items=G.items.filter(i=>!i.__t);0') }

/* ---- the dead, the creature ---- */
ev(`light();fresh(A,at(P0,0,0));killH(A,'bled');A.chr=0;0`); st(150); { const v = J('[A.brn,A.chr,Math.min(...burnPts(A).map(p=>hypot(p[0]-P0[0],p[2]-P0[2])))]'); ok('a body that falls into it burns and is scorched', v[0] > 0 && v[1] > .1, v.map(x => x.toFixed(2)).join(' ')) } ev('A.pos=at(P0,300,0);A.state="ok";A.rig=new Rig(false);0');
ev('light();fresh(M,P0);M.life=M.maxLife;M.ai=null;G.ev.length=0;0'); for (let i = 0; i < 60; i++) { ev('M.pos=[...P0];0'); st(1) } { const v = J('[M.maxLife-M.life,M.brn,M.stag]'); ok('the creature burns too, and flinches', v[0] > 8 && v[1] > 0 && J(`G.ev.some(e=>e.n=='growl')`), v[0].toFixed(0) + ' in two seconds') }

ev('fresh(M,P0);M.life=2;G.ev.length=0;0'); for (let i = 0; i < 30; i++) { ev('M.pos=[...P0];0'); st(1) } ok('hurt badly enough it dies of it', J(`M.state=='dead'&&M.life==0&&G.ev.some(e=>e.type=='mdead')`)); ev('M.life=M.maxLife;M.state="ok";M.rig=new Rig(true);0');

/* ---- nobody walks into one of their own will ---- */
const walk = (who, mon, far, run) => { ev(`light();{const e=${who};fresh(e,at(P0,.12,-${far}));if(e.mon)e.life=e.maxLife;e.ai=${mon ? 'mkMonAI(0)' : 'mkHumAI(3)'};window.__sav=[aiThink];aiThink=(q,dt)=>{const I={...IDLE,yaw:0,stance:0};if(q!==e)return I;go(q,I,at(P0,0,${far}),${run},.5);const A=q.ai;A.clk=(A.clk||0)+dt;burnRound(q,I);I.yaw=atan2(I.mx,I.mz);return I}}0`); let near = 99, i = 0; for (; i < 420; i++) { st(1); const v = J(`[dist2(${who}.pos,P0),${who}.pos[2]-P0[2],${who}.maxLife?${who}.maxLife-${who}.life:maxLife(${who})-${who}.life]`); near = Math.min(near, v[0]); if (v[1] > far * .75) break } const hurt = J(`${who}.brx||0`); ev(`aiThink=window.__sav[0];${who}.ai=null;${who}.pos=at(P0,300,0);0`); return [near, i / 30, hurt] };
for (const [n, w, m, f, r] of [['somebody of the AI walks round it', 'A', 0, 5, 0], ['and runs round it', 'A', 0, 7, 1], ['the creature goes round it, chasing', 'M', 1, 9, 1]]) { ev('me.pos=at(P0,60,0);0'); const v = walk(w, m, f, r); ok(n, v[0] > (m ? .85 : .62) && v[1] < 13.5 && v[2] == 0, v[0].toFixed(2) + ' m from it, ' + v[1].toFixed(1) + ' s') }
/* their own heads: the creature after somebody who stands behind a fire, and somebody of the AI running from it */
{ let near = 99, hurt = 0, got = 0; for (let n = 0; n < 6; n++) { ev(`light();fresh(me,at(P0,${(n - 2.5) * .12},3));fresh(M,at(P0,0,-7));M.life=M.maxLife;M.cd=0;M.ai=mkMonAI(0);M.ai.tgt=me.id;M.ai.mode='strike';0`); for (let i = 0; i < 330; i++) { ev(`me.pos=at(P0,${(n - 2.5) * .12},3);me.life=100;if(me.state!='ok'){me.state='ok';me.by=null;M.__got=1}0`); st(1); const v = J('[dist2(M.pos,P0),M.brx||0,dist2(M.pos,me.pos),M.state]'); near = Math.min(near, v[0]); if (v[1]) hurt = 1; if (v[2] < 2.6) { got++; break } } } ok('the creature after somebody behind a fire gets there, round it', got >= 3 && !hurt, got + ' of 6, ' + near.toFixed(2) + ' m from it') } ev('M.ai=null;0');
ev(`G.items=G.items.filter(i=>!i.lit);0`); { let hurt = 0, near = 99, away = 0; for (let n = 0; n < 6; n++) { ev(`light();fresh(me,at(P0,60,0));fresh(A,at(P0,${(n - 2.5) * .1},-3));A.ai=mkHumAI(1);fresh(M,at(P0,0,-9));M.ai=null;0`); for (let i = 0; i < 150; i++) { ev('M.pos=at(A.pos,0,-6);0'); st(1); const v = J('[dist2(A.pos,P0),A.brx||0]'); near = Math.min(near, v[0]); if (v[1]) hurt = 1; if (v[0] > 5) { away++; break } } } ok('somebody of the AI in flight does not run through it', !hurt, near.toFixed(2) + ' m from it, away ' + away + ' of 6') } ev('A.ai=null;0');
ev(`light();fresh(M,at(P0,200,0));fresh(A,at(P0,.1,0));A.ai=mkHumAI(4);A.brn=3;A.brx=.5;0`); { let low = 0; for (let i = 0; i < 90; i++) { st(1); if (J('A.prone')) low = 1 } ok('one of the AI on fire gets out and rolls', low && J('dist2(A.pos,P0)') > .6 && J('A.brn') == 0, J('A.life').toFixed(0) + ' left') } ev('A.ai=null;0');

/* ---- everybody sees it ---- */
ev('light();fresh(me,P0);0'); for (let i = 0; i < 40; i++) { ev('me.pos=[...P0];me.vel=[0,0,0];0'); st(1) }
const T = nodeSim({seed: 'FLARE1', land: 1, ai: 0, monsters: 1, hunters: 3, rand: 9}); const o = JSON.stringify(J('packEnt(me)')); T.ev(`G.host=0;unpack(${o},1);0`);
ok('a guest sees them burn and scorched', Math.abs(T.json('G.me.brn') - J('me.brn')) < .02 && Math.abs(T.json('G.me.chr') - J('me.chr')) < .02, T.json('[G.me.brn,G.me.chr]').join(' ')); ok('an older host sends neither: nothing breaks', (T.ev(`{const o=${o};delete o.bu;delete o.cx;unpack(o,1)}0`), T.json('[G.me.brn,G.me.chr]')).join() == '0,0');
ok('the same fires burn on both pages', (T.ev(`mfUnpack(${JSON.stringify(J('mfPack()'))});G.t=${J('G.t')};BRF.t=null;0`), T.json('flamesNow().filter(f=>f.f).length')) == 1 && J('(BRF.t=null,flamesNow().filter(f=>f.f).length)') == 1);
/* ---- winter: breath at the mouth sets nobody alight (owner message 354) ---- */
{ const W = nodeSim({seed: 'FLARE1', land: 1, ai: 0, monsters: 1, hunters: 3, rand: 7, sea: 1}), w = s => W.ev(s), R = s => W.json(s);
  w(`G.items=G.items.filter(i=>!i.lit);globalThis.PF=0;env.amU=[.1,.1,.1];env.lightC=[1,1,1];env.lightI=.1;G.ents.forEach((e,i)=>{e.pos=[G.me.pos[0]+i*2.5,0,G.me.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2]);if(e!==G.me)e.ai=null;if(!e.mon)e.lt={id:900+i,k:'torch',fuel:300,lit:1}});globalThis.L0=G.ents.map(e=>e.life);globalThis.HOT=0;0`);
  for (let i = 0; i < 20; i++) { w(`for(let k=0;k<30;k++){__frame(1/30,{});CAMV.pos=add(G.me.pos,[3,1.6,3]);Q=QUAL.med;FX.parts.length=0;winterBreath(1/30,[]);PF+=FX.parts.length;if(G.ents.some(e=>e.brn>0||e.brx>0||e.chr>0))HOT++}0`) }
  ok('in winter one can see them breathe', R('PF') > 20, R('PF') + ' clouds in 20 s'); ok('and nobody burns from it, person or creature', !R('HOT') && R('G.ents.every((e,i)=>e.life>=L0[i]-.01)'), R('[HOT,G.ents.map((e,i)=>+(L0[i]-e.life).toFixed(1))]').join(' ')) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
