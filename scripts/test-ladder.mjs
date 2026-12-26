// Ladders on hunting stands and the water tower (45b-ladder): the prompt, climb up, auto get off at the top,
// climb back down, auto get off at the foot, standing on top, and the network field.
// node scripts/test-ladder.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const S = nodeSim({seed: 'A1', land: 4, ai: 0, monsters: 1, hunters: 1});
S.ev(`{Mesh.prototype.build=()=>({n:1,va:0});RISK.k=0;globalThis.__me=G.ents.find(e=>!e.mon);0}`);
const res = S.json(`(()=>{
 const e=__me, out=[];
 const reset=(P,L)=>{
  Object.assign(e,{pos:[0,0,0],vel:[0,0,0],wv:[0,0],state:'ok',st:0,life:100,en:enMax(e),tired:false,ov:null,anim:null,act:null,use:null,dis:0,getup:0,stum:0,bal:0,fl:0,ground:true,crouch:false,prone:false,jp:0,land:0,lad:null,seat:null,offs:null,brb:null,ask:null,ai:null,wound:[0,0,0,0],limb:[1,1,1,1],tool:null,lt:null,fh:null,nvg:null,helm:null,back:null,hip:[],wt:null,dbg:0,usedE:0,snd:0});
  const [x,z]=pW(P,L.exBot[0],L.exBot[1]); e.pos=[x,surf(x,z,P.y+.6),z];
  e.yaw=atan2(-P.s,-P.c); e.look=e.yaw; e.pitch=0;
 };
 const frame=I=>{G.winner=null;__frame(1/30,{...I,yaw:e.look,pitch:0,mx:I.fw?sin(e.look)*I.fw:0,mz:I.fw?cos(e.look)*I.fw:0})};
 for(const P of PROPS){ if(!PT[P.k]||!PT[P.k].ladder) continue; const L=PT[P.k].ladder, r={k:P.k,id:P.id};
  reset(P,L);
  const pr=interact(e); r.prompt=pr&&pr.a; r.say=pr&&pr.s;
  frame({use:1}); frame({use:1}); frame({});
  r.attached=!!e.lad; r.h0=e.lad&&r2(e.lad.h);
  let n=0; while(e.lad&&n<500){frame({fw:1});n++} r.upN=n; r.upT=r2(n/30);
  const topY=P.y+L.y1, [tx,tz]=pW(P,L.exTop[0],L.exTop[1]);
  r.top={lad:!!e.lad,ok:e.state=='ok',ground:e.ground,y:r2(e.pos[1]),wantTop:r2(topY),d:r2(hypot(e.pos[0]-tx,e.pos[2]-tz)),surf:r2(surf(e.pos[0],e.pos[2],e.pos[1])),life:e.life};
  if(P.k=='tower'){ /* walk into the tank: the tank wall stops you, still on the walkway */
   e.look=Math.atan2(-P.s,-P.c); for(let k=0;k<22;k++) frame({fw:1});
   const [uu,ww]=pL(P,e.pos[0],e.pos[2]); r.tank={ok:e.state=='ok',ground:e.ground,y:r2(e.pos[1]),r:r2(hypot(uu,ww)),life:e.life};
  }
  const pr2=interact(e); r.downPrompt=pr2&&pr2.a; r.downSay=pr2&&pr2.s;
  frame({use:1}); frame({use:1}); frame({});
  r.attTop=!!e.lad; r.hTop=e.lad&&r2(e.lad.h);
  // network field while on the ladder
  const pk=packEnt(e).ld; r.pack=Array.isArray(pk)&&pk[0]==P.id&&pk[1]>0;
  const e2={}; unpackLad(e2,pk); r.unpack=!!(e2.lad&&e2.lad.i==P.id&&abs(e2.lad.h-(pk&&pk[1]))<1e-6);
  let m=0; while(e.lad&&m<500){frame({fw:-1});m++} r.dnN=m; r.dnT=r2(m/30);
  const [bx,bz]=pW(P,L.exBot[0],L.exBot[1]);
  r.bot={lad:!!e.lad,ok:e.state=='ok',ground:e.ground,y:r2(e.pos[1]),wantBot:r2(surf(bx,bz,P.y+.6)),d:r2(hypot(e.pos[0]-bx,e.pos[2]-bz)),surf:r2(surf(e.pos[0],e.pos[2],e.pos[1])),life:e.life};
  const pr3=interact(e); r.again=pr3&&pr3.a;
  out.push(r);
 }
 const tower = PROPS.find(P => PT[P.k] && PT[P.k].ladder && P.k == 'tower');
 const LT = PT.tower.ladder; reset(tower, LT);
 const r2s = {};
 r2s.predFree = nsCanPredict(e); frame({use:1}); frame({use:1}); frame({});
 r2s.ladAttached = !!e.lad; r2s.predOnLad = nsCanPredict(e);
 r2s.hs = []; let prevH = -1, mono = true, stay = true;
 for (let k = 0; k < 40 && e.lad; k++) {
  frame({fw:1});
  const pk2 = packEnt(e).ld; if (!pk2) { stay = false; break }
  const ex = {}; unpackLad(ex, pk2);
  if (!ex.lad || ex.lad.i != tower.id) stay = false;
  const hh = ex.lad ? ex.lad.h : -1; if (hh + 1e-6 < prevH) mono = false; prevH = hh;
  r2s.hs.push(hh);
 }
 r2s.syncStays = stay; r2s.syncMono = mono; r2s.n = r2s.hs.length;
 let guard = 0; while (e.lad && guard++ < 500) frame({fw:1});
 r2s.syncTop = !e.lad && e.state == 'ok' && e.ground;
 out.push({k: 'sync', sync: r2s});
 return out;
})()`);
console.log(JSON.stringify(res.map(r => r.k), null, 0));
const hasTower = res.some(r => r.k == 'tower'), hasStand = res.some(r => r.k == 'stand');
ok(hasTower, 'the water tower has a ladder'); ok(hasStand, 'hunting stands have a ladder');
for (const r of res) {
  if (r.k == 'sync') continue;
  const m = r.k + '#' + r.id;
  ok(r.prompt == 'ladder' && /Climb/.test(r.say || ''), `${m}: prompt at the foot (${r.say})`);
  ok(r.attached, `${m}: use takes hold of the ladder`);
  ok(r.top.lad == false && r.top.ok && r.top.ground, `${m}: steps off by itself at the top`);
  ok(abs(r.top.y - r.top.wantTop) < .06 && r.top.d < .75 && abs(r.top.surf - r.top.wantTop) < .06, `${m}: stands on the top (y ${r.top.y}/${r.top.wantTop}, d ${r.top.d}, surf ${r.top.surf})`);
  ok(r.top.life > 99, `${m}: not hurt getting off at the top`);
  if(r.tank) ok(r.tank.ok && r.tank.ground && abs(r.tank.y-r.top.wantTop)<.06 && r.tank.r>=2.75 && r.tank.life>99, `${m}: tank wall holds you on the walkway (r ${r.tank.r}, y ${r.tank.y})`);
  ok(r.downPrompt == 'ladder' && /down/.test(r.downSay || ''), `${m}: prompt at the top (${r.downSay})`);
  ok(r.attTop, `${m}: use takes hold to climb down`);
  ok(r.pack && r.unpack, `${m}: ladder state packs and unpacks over the net`);
  ok(r.bot.lad == false && r.bot.ok && r.bot.ground, `${m}: steps off by itself at the foot`);
  ok(abs(r.bot.y - r.bot.wantBot) < .08 && r.bot.d < .8 && r.bot.life > 99, `${m}: lands safely at the foot (y ${r.bot.y}/${r.bot.wantBot}, d ${r.bot.d})`);
  ok(r.again == 'ladder', `${m}: prompt is back at the foot`);
  ok(r.upN > 5 && r.upN < 400 && r.dnN > 5 && r.dnN < 400, `${m}: climbs up in ${r.upT}s and down in ${r.dnT}s`);
}
const sync = res.find(r => r.k == 'sync');
ok(sync && sync.sync.predFree, 'sync: walking is predicted before the ladder');
ok(sync && sync.sync.ladAttached && !sync.sync.predOnLad, 'sync: prediction is off on the ladder');
ok(sync && sync.sync.syncStays, 'sync: every tick keeps the climber on the same ladder');
ok(sync && sync.sync.syncMono && sync.sync.n > 10, 'sync: height never jumps back down between ticks (' + (sync && sync.sync.n) + ' ticks)');
ok(sync && sync.sync.syncTop, 'sync: holding forward still steps off cleanly at the top after sync ticks');
function abs(x) { return Math.abs(x) }
console.log(bad ? bad + ' FAILED' : 'ladder ok');
process.exit(bad ? 1 : 0);
