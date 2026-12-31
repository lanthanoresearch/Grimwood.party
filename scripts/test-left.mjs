// Left for dead (50c-left; owner message 264): the AI creature does not always finish somebody it brings down, each time decided once;
// whoever it leaves really has a chance (time to crawl off, tie it up, be helped); shooting it from the ground draws it back; a
// creature played by a person is not touched. And in the hunt it keeps clear of guns, but not for ever. In Node, no browser.
//   node scripts/test-left.mjs
import {nodeNight} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const N = nodeNight({role: 'h', seed: 11, pre: `SET.max=5;SET.mon=1;SET.fill=true;SET.mode='classic';SET.opt.hard=1`}), E = N.E, J = s => JSON.parse(E(`JSON.stringify(${s})`));
E(`globalThis.M=()=>monsters()[0];globalThis.hard=k=>{G.setup.opt.hard=k};globalThis.fresh=()=>{G.t=300;const m=M(),b=hunters()[0].pos;m.pos=[...b];m.state='ok';m.anim=null;m.vic=null;m.ate=0;m.life=m.maxLife;m.ai=mkMonAI(0);m.ai.mode='strike';m.ai.rest=0;m.ai.lastV=hunters().length;hunters().forEach((h,i)=>{h.ai=null;h.state='ok';h.st=0;h.life=100;h.lft=null;h.spT=0;h.lastMon=null;h.wound=[0,0,0,0];h.limb=[1,1,1,1];h.pos=[b[0]+i*7,b[1],b[2]];h.hurtT=-99;m.ai.know.set(h.id,{p:[...h.pos],v:[0,0,0],t:G.t,q:2,m:1})})};
  globalThis.downed=h=>{h.state='down';h.lastMon=M().id;h.hurtT=G.t;h.life=25;M().ai.tg=h.id};0`);
/* the decision: how often, and that it is taken once */
const R = J(`[0,1,2,3].map(k=>{hard(k);let go=0,nx=0,dark=0,n=300;for(let i=0;i<n;i++){fresh();const m=M(),A=m.ai,H=hunters(),h=H[0];downed(h);const set=(s,o)=>{A.mode=s;Object.assign(A,o||{})};leftStep(m,A,H,set);const a=h.lft.go;for(let j=0;j<20;j++){G.t+=.1;leftStep(m,A,H,set)}if(h.lft.go!==a)go=-1e9;if(a){go++;if(A.mode=='strike'&&A.tg!=h.id)nx++;else dark++}}return {go:go/n,nx,dark}})`);
console.log('     left alive: ' + R.map((r, i) => ['Easy', 'Normal', 'Hard', 'Brutal'][i] + ' ' + Math.round(r.go * 100) + ' % (' + r.nx + ' on to the next, ' + r.dark + ' into the dark)').join(', '));
ok(R.every((r, i) => Math.abs(r.go - [.72, .62, .46, .26][i]) < .1), 'about 70, 60, 45 and 25 in a hundred are left, and it does not change its mind'); ok(R[0].dark > R[0].nx * .5 && R[3].dark == 0, 'on Easy often into the dark, on Brutal straight at the next one');
/* what it does about somebody it left: nothing, for a good while; and not over them */
E(`hard(1);fresh();{const h=hunters()[0],m=M();h.lft={go:1,t:G.t+60};downed(h);m.ai.sel=0;m.ai.tg=null}0`);
const seen = J(`(()=>{const m=M(),h=hunters()[0],T={};for(let i=0;i<200;i++){G.t+=.05;m.ai.tk=1;hunters().forEach(o=>{const K=m.ai.know.get(o.id);K.t=G.t;K.p=[...o.pos]});const I={...IDLE};m.ai.sel=0;monAI(m,m.ai,I,.05);T[m.ai.tg]=(T[m.ai.tg]||0)+1}return {T,id:h.id}})()`);
ok(!seen.T[seen.id], 'it goes for the others, not for the one it left');
ok(J(`(()=>{fresh();const m=M(),h=hunters()[0];h.lft={go:1,t:G.t+60};h.state='crawl';m.ground=true;m.pos=[h.pos[0]-1.6,h.pos[1],h.pos[2]+.1];const I={mx:1,mz:0};leftRound(m,I);return [I.mx,I.mz]})()`)[0] < .8, 'and goes round them, not over them');
/* later: sometimes back, never surely */
const later = J(`(()=>{let back=0;for(let i=0;i<300;i++){fresh();const m=M(),h=hunters()[0];downed(h);h.state='crawl';h.lft={go:1,t:G.t-1};leftStep(m,m.ai,hunters(),()=>{});if(!h.lft.go)back++}return back/300})()`); ok(later > .25 && later < .6, 'long after, it may come back for one nobody helped (' + Math.round(later * 100) + ' %)');
ok(E(`{fresh();const h=hunters()[0];h.lft={go:1,t:G.t+60};for(let i=0;i<90;i++){G.t+=.1;leftStep(M(),M().ai,hunters(),()=>{})}h.lft===null}`), 'on their feet again they are prey like anybody');
/* shooting it from the ground */
ok(J(`(()=>{fresh();const m=M(),h=hunters()[0];h.state='crawl';h.lft={go:1,t:G.t+60};m.ai.tg=hunters()[1].id;hurtMon(m,30,h,'revolver');return [isLeft(h),m.ai.tg==h.id]})()`).join() == 'false,true', 'shot or stabbed from the ground, it turns back');
/* a blow that would have killed */
const sp = J(`[0,1,2,3].map(k=>{hard(k);let n=0;for(let i=0;i<200;i++){fresh();const h=hunters()[0];h.life=20;h.pos=[...M().pos];monHitH(M(),h,40,[1,0,0],1,'claw',add(h.pos,[0,1,0]));if(alive(h)&&h.life>5&&h.state=='down')n++}return n/200})`);
console.log('     a deadly blow only brings them down: ' + sp.map(v => Math.round(v * 100) + ' %').join(', ')); ok(sp[0] > .65 && sp[1] > .5 && sp[3] < .28 && sp[0] > sp[1] && sp[1] > sp[2] && sp[2] > sp[3], 'the easier the night, the oftener');
ok(E(`{hard(0);let n=0;for(let i=0;i<60;i++){fresh();M().ai=null;const h=hunters()[0];h.life=20;monHitH(M(),h,40,[1,0,0],1,'claw',add(h.pos,[0,1,0]));if(alive(h))n++}n}`) === 0, 'a creature played by a person kills as it always did');
/* bleeding: there is time */
const bl = life => E(`{fresh();G.t+=60;const h=hunters()[0];M().pos=[M().pos[0]+900,0,0];h.ai=null;h.life=${life};h.limb=[1,1,0,1];h.wound=[0,0,1,0];h.state='crawl';h.groundT=0;let t=0;while(alive(h)&&t<300){hunterStep(h,{...IDLE,yaw:0,pitch:0},.05);G.t+=.05;t+=.05}Math.round(t)}`);
const b1 = bl(25), b2 = bl(60); console.log(`     a leg gone and nothing done about it: ${b1} s from a quarter of a life, ${b2} s from 60`); ok(b1 >= 30 && b1 < 150 && b2 > b1, 'long enough to crawl off and tie it up, not for ever');
/* AI people look after themselves on the ground */
ok(E(`{fresh();const h=hunters()[0];M().pos=[M().pos[0]+900,0,0];M().ai=null;hunters().slice(1).forEach((o,i)=>{o.pos=[o.pos[0]+300+i*60,0,o.pos[2]];o.pos[1]=terrainH(o.pos[0],o.pos[2])});h.ai=mkHumAI(1);h.belt=1;h.life=30;h.limb=[1,1,0,1];h.wound=[0,0,1,0];h.state='crawl';h.st=0;for(let i=0;i<700&&bleeding(h);i++){T0+=.05;logic(.05)}alive(h)&&!bleeding(h)}`), 'an AI person left alone ties it off');
/* the hunt: guns on it, it does not walk into them; but it comes */
E(`G.setup.mode='hunt';hard(1);0`);
/* (the real steps of the night: the four stand together and never take their eyes, or their guns, off it) */
const W = J(`(()=>{const o={shy:0,came:0,wait:[],L:[]};for(let i=0;i<5;i++){fresh();const m=M(),H=hunters();m.pos=[H[0].pos[0]+Math.sin(i*1.3)*26,0,H[0].pos[2]+Math.cos(i*1.3)*26];m.pos[1]=terrainH(m.pos[0],m.pos[2]);const b=H[0].pos;const P=H.map((h,j)=>{const p=[b[0]+(j%2)*2.4,0,b[2]+(j>>1)*2.4];p[1]=terrainH(p[0],p[2]);return p});
  let t=0,shy=0,L=[];const t0=G.t;while(G.t-t0<75){H.forEach((h,j)=>{h.pos=[...P[j]];h.vel=[0,0,0];h.state='ok';h.life=100;h.tool={id:7e5+j,k:'revolver',ammo:6};h.lt=null;h.aim=true;h.look=h.yaw=Math.atan2(m.pos[0]-h.pos[0],m.pos[2]-h.pos[2]);const K=m.ai.know.get(h.id);K.t=G.t;K.q=2;K.p=[...h.pos]});T0+=.05;logic(.05);if(m.ai.why=='wary')shy=1;if((t+=.05)%4<.05)L.push(m.ai.mode+'/'+m.ai.why+'/'+Math.round(dist(m.pos,b)));if(m.ate&&m.ate>t0||m.ai.mode=='strike'&&dist(m.pos,b)<8){break}}
  if(shy)o.shy++;const w=Math.round(G.t-t0);if(w<75)o.came++;o.wait.push(w);o.L.push(L.join(' '))}return o})()`);
if (process.argv.includes('log')) console.log(W.L.join('\n'));
console.log('     four guns pointed at it: it comes after ' + W.wait.join(' ') + ' s'); ok(W.shy >= 4, 'it does not come straight at guns that point at it (' + W.shy + ' of 5)'); ok(W.came >= 4, 'and it comes all the same (' + W.came + ' of 5)');
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
