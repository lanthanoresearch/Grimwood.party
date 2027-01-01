// Things that were built apart and meet in one night (found by reading them together): a house that comes down with a hole in its roof
// or a piece of the night's work on it, the Shrike on a tree that is felled, two people at one trunk, the suit of armor on the wire, a
// night of a host from before the helicopter, and how a night ends with the Shrike in the air.
// Usage: node scripts/test-together.mjs [part=1..4]
import {spawn} from 'node:child_process';
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t + (x !== '' ? '  ' + x : '')); if (!c) bad++ };
const sim = ({mode, ...o} = {}) => { const S = nodeSim({seed: 9, land: 4, ai: 0, hunters: 3, monsters: 1, rand: 3, ...o}); S.ev(`Mesh.prototype.build=()=>({n:1,va:0});for(const e of G.ents)e.ai=null;${mode ? `Object.assign(G.setup,${JSON.stringify(mode)});G.setup.opt={...G.setup.opt,...G.setup.op2};modeStart(G.setup);` : ''}0`); return S };
/* without a part: all of them side by side */
const part = +(process.argv.find(a => /^part=/.test(a)) || '').slice(5);
if (!part) {
  const R = await Promise.all([1, 2, 3, 4].map(n => new Promise(f => { const c = spawn(process.execPath, [process.argv[1], 'part=' + n]); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', x => f([x, o])) })));
  for (const [, o] of R) process.stdout.write(o); const b = R.some(r => r[0]); console.log(b ? 'together FAILED' : 'together ok'); process.exit(b ? 1 : 0);
}
const TALL = `let t=null;for(let R=30;R<300&&!t;R+=6)for(let a=0;a<TAU&&!t;a+=.1)treesNear(cos(a)*R,sin(a)*R,x=>{if(!t&&crowned(x)&&x.r>.25&&x.H>16)t=x});`;

/* a house begins to fall, then somebody goes through its roof; later somebody joins */
if (part == 1) for (const k of ['cabin', 'barn', 'house']) {
  const S = sim(), W = S.ev(`(()=>{const r=REGL.find(r=>r.t=='${k}');wallDo(r,300,G.t,1,0,1,0);for(let i=0;i<12;i++)__frame(1/30,{});roofBreak(r,1.2,-2);roofBreak(r,-1.2,2);for(let i=0;i<30*7;i++)__frame(1/30,{});return JSON.stringify({t:G.t,w:wallPack(),k:r.t})})()`);
  const J = sim({rand: 40}), e = J.ev(`(()=>{const X=${W};G.t=X.t;try{wallUnpack(X.w);return 'ok '+REGL.some(r=>r.t==X.k)}catch(e){return 'throws '+e.message}})()`);
  ok(/"k":"x/.test(W) && e == 'ok true', `the ${k} comes down while its roof breaks: whoever joins later gets it as it is`, e);
  /* and a list that was saved with the holes the wrong way round */
  const Q = sim({rand: 41}).ev(`(()=>{const X=${W};G.t=X.t;const n=JSON.stringify(X.w).length;try{const r=REGL.find(r=>r.t=='${k}');wallDo(r,300,X.t-99,1,0,1,0,1);return String(wallDo(r,200,1,2.6,0,1,3,1))}catch(e){return 'throws '+e.message}})()`);
  ok(Q == 'false', `a hole after the fall of the ${k} is passed over`, Q);
}
/* a piece dropped on a roof */
if (part == 2) for (const k of ['cabin', 'barn', 'house']) {
  const S = sim({mode: {mode: 'obj', goals: 4, pcs: 1}}), r = S.ev(`(()=>{const S=pcS(),D=G.md;if(!S)return 'no pieces';const r=REGL.find(r=>r.t=='${k}'),B=HOUSE['${k}'],[x,z]=toW(r,.9,0),c=pcRest(x,r.h+roofLine(B,.9)+.1,z,[0,0,0]);D.d[0]=1;D.cs[0]=c;pcSync();const y0=c[1];wallDo(r,300,G.t,1,0,1,0);for(let i=0;i<30*8;i++)__frame(1/30,{});const q=D.cs[0],g=surf(q[0],q[2],r.h+9);return JSON.stringify({was:+(y0-g).toFixed(2),now:+(q[1]-g).toFixed(2),shown:+(S.T[S.n].p[1]-g).toFixed(2)})})()`);
  let v = {}; try { v = JSON.parse(r) } catch (e) {} ok(v.was > .5 && Math.abs(v.now) < .3 && Math.abs(v.shown) < .3, `a piece on the roof of the ${k} lies on the heap afterwards`, r);
}
/* the Shrike on a tree top */
if (part == 3) { const r = JSON.parse(sim().ev(`(()=>{const m=G.ents.find(e=>e.mon);m.mtype=3;m.pow=1;${TALL}
  const T=[t.x,t.y+t.H*.97,t.z];m.pos=[...T];m.state='ok';m.sit=T;flyDown(m,1);__frame(1/30,{});const p0=wingOf(m).perch;treeFell(t,0,.05,G.me.id);for(let i=0;i<30*6;i++)__frame(1/30,{});return JSON.stringify({p0,perch:wingOf(m).perch,sit:!!m.sit,alive:alive(m)})})()`));
  ok(r.p0 == 1 && r.perch != 1 && !r.sit && r.alive, 'the Shrike takes wing when its tree is felled', JSON.stringify(r)); }
/* how the night ends with it in the air or on a tree */
if (part == 3) for (const sit of [0, 1]) {
  const r = JSON.parse(sim().ev(`(()=>{const m=G.ents.find(e=>e.mon);m.mtype=3;m.pow=1;${TALL}
  const T=[t.x,t.y+t.H*.97,t.z];m.state='ok';if(${sit}){m.pos=[...T];m.sit=T;flyDown(m,1)}else{m.pos=[t.x+6,t.y+22,t.z];shrikeSet(m,{air:1,perch:0});wingOf(m).k=1}
  G.winner='dawn';const R=G.R=result('dawn');RISE.t=0;const F=finPlan(R);RISE.film=F;if(!F)return '{"film":0}';let hi=0,jump=0,y=null,see=0,n=0;
  for(let i=0;i<30*3;i++){const v=finFilm(1/30,i/30);if(RISE.shot)break;const h=m.pos[1]-terrainH(m.pos[0],m.pos[2]);hi=max(hi,h);if(y!=null)jump=max(jump,abs(h-y));y=h;n++;if(dot(v.D,norm(sub(add(m.pos,[0,1.3,0]),v.cam)))>.85)see++}
  return JSON.stringify({film:F.length,hi:+hi.toFixed(2),jump:+jump.toFixed(2),see:+(see/n).toFixed(2),air:wingOf(m).air,perch:wingOf(m).perch})})()`));
  ok(r.film && r.hi < 1 && r.jump < .5 && r.see > .95 && !r.air && !r.perch, `morning with the Shrike ${sit ? 'on a tree top' : 'in the air'}: it stands on the ground and the camera sees it`, JSON.stringify(r));
}
/* two people with axes at one trunk */
if (part == 4) { const r = sim({land: 1}).json(`(()=>{RISK.k=0;let t=null;for(let R=40;R<300&&!t;R+=5)for(let a=0;a<TAU&&!t;a+=.3)treesNear(cos(a)*R,sin(a)*R,q=>{if(!t&&q.r>.22&&q.r<.3&&!TREES[q.sp].dead&&!structNear(q.x,q.z,30))t=q});
  const A=G.me,B=hunters().find(h=>h!==A),m=monsters()[0];m.pos=[-600,0,-600];const out=[];
  for(const gap of [.3,.45,.7])for(const off of [PI,PI-.5,PI-1.05]){B.life=100;setState(B,'ok');const put=()=>{for(const [e,a] of [[A,1],[B,1+off]]){e.pos=[t.x+sin(a)*(t.r+gap),0,t.z+cos(a)*(t.r+gap)];e.pos[1]=surf(e.pos[0],e.pos[2],1e4);e.vel=[0,0,0];e.ground=true;e.yaw=e.look=a+PI}};put();A.tool={id:9,k:'axe'};A.lt=null;refreshHold(A);A.en=100;A.anim=null;A.cd=0;TREEF.cut.clear();for(let i=0;i<150;i++){if(B.state=='ok')put();__frame(1/30,{atk:1,yaw:1+PI})}out.push([B.life,+((TREEF.cut.get(treeKey(t))||{}).d||0).toFixed(2)])}
  /* nobody is safe just because there are trees about: one in the open is struck as ever */
  const a=1;A.pos=[t.x+sin(a)*14,0,t.z+cos(a)*14];A.pos[1]=surf(A.pos[0],A.pos[2],1e4);B.life=100;setState(B,'ok');B.pos=add(A.pos,[1.2,0,0]);B.pos[1]=surf(B.pos[0],B.pos[2],1e4);A.yaw=A.look=PI/2;A.cd=0;A.anim=null;for(let i=0;i<40;i++)__frame(1/30,{atk:i<2?1:0,yaw:PI/2});out.push([B.life,-1]);return out})()`);
  const o = r.pop(); ok(r.every(q => q[0] >= 100 && q[1] > .04), 'two people chop one trunk: the blows go into the tree, not into each other', JSON.stringify(r)); ok(o[0] < 90, 'somebody with no tree between is struck as before', o[0]); }
/* plates of the suit: what was sent last does not change with them */
if (part == 4) { const r = sim().ev(`(()=>{const e=G.me;e.amr={id:77,k:'armor',a:[...ARM_FULL]};const a=nsWire(e);if(!a.ar||!a.ar.a)return 'not on the wire';const v=a.ar.a[0];e.amr.a[0]=0;return String(a.ar.a[0]===v)})()`);
  ok(r == 'true', 'a plate that goes is a change for the others at once', r); }
/* a night of a host from before the helicopter, and one of now */
if (part == 4) for (const [dens, heli] of [[2, false], [3, true]]) {
  const r = sim({mode: {mode: 'reach', flares: 1, op2: {dens}}}).json(`(()=>{const old=${dens}<3;if(old!==!heliNight(G.setup))return {no:G.setup.opt&&G.setup.opt.dens};const S=curStage(),p=S.T[0].p,e=G.me;e.pos=[p[0]+1,surf(p[0]+1,p[2],1e4),p[2]];for(let i=0;i<20;i++)__frame(1/30,{});return {n:S.T.length,heli:!!heliStage(),out:!!e.out,say:S.say}})()`);
  ok(heli ? r.n == 1 && r.heli && !r.out && /helicopter/.test(r.say) : r.n == 1 && !r.heli && r.out && !/helicopter/.test(r.say), heli ? 'Escape: one place with flares, and the helicopter takes them' : 'Escape with an older page in the game: one place, and reaching it is the way out', JSON.stringify(r));
}
process.exit(bad ? 1 : 0);
