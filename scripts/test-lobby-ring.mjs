// The lobby as a ring of people round a fire (docs/work/lobby-ring.md), without a browser: the places of 1 to 12 people on every shape of
// screen, who stands in which pose, what of it goes over the net, and the poses themselves in the game's own rig: hands clear of the
// body, feet that stay where they stand, nothing that jumps, people who walk in and off on their own feet.
// Usage: node scripts/test-lobby-ring.mjs [part=ring|who|net|poses|walk]
import {bootNode} from './lib-node-game.mjs';
import {skin} from './lib-body-raster.mjs';
import {morphW} from './lib-cloth.mjs';
const part = (process.argv.find(a => a.startsWith('part=')) || '').slice(5), on = k => !part || part == k;
let fails = 0; const ok = (c, what, extra) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (extra !== undefined && !c ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 7}), E = s => g.ev(s), J = s => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`));
E(`window.__sent=[];Net.send=(t,d)=>{__sent.push([t,d])};lobSceneActive=()=>true;lobStageBox=()=>({left:__st[0],top:__st[1],width:__st[2],height:__st[3],bottom:__st[1]+__st[3]});
  menuScene();hostGame(0);LB.stage=0;LB.locked=1;LB.code='KP7Q';window.__r=k=>{let h=k*7919+13;return ()=>{h=Math.imul(h^h>>>15,2246822507)+0x6D2B79F5|0;return ((h^h>>>13)>>>0)/4294967296}};
  window.__look=(r,st)=>cleanAp({st:st??r()*16|0,h:r()*2-1,b:(r()*5|0)-1,sx:r()<.5?1:0,ol:r()*9|0,hat:r()*5|0,sh:r()*4|0});
  window.__people=(n,seed,po,st)=>{const r=__r(seed);LB.players=[{id:Net.id,pid:'me',name:'Ada',ap:__look(r,st&&st[0]),role:'h',st:{},po:0}];store.set('pose',po&&po[0]||0);for(let i=1;i<n;i++)LB.players.push({id:'p'+seed+'_'+i,pid:'x'+i,name:'P'+i,ap:__look(r,st&&st[i]),role:'h',st:{},po:po?po[i]||0:0})};
  window.__screen=(w,h,b)=>{innerWidth=w;innerHeight=h;window.__st=b};
  window.__step=(n,dt=1/30,each)=>{for(let i=0;i<n;i++){T0+=dt;lobCamTick(dt);for(const e of G.ents)if(e._w){e.rig.update(e,dt,surf);e.rig.first=0}if(each)each(i)}};0`);
const SCREENS = {desk: [1280, 720, [356, 70, 910, 540]], upright: [390, 844, [8, 60, 374, 330]], sideways: [844, 390, [290, 50, 544, 250]], small: [640, 360, [200, 46, 430, 220]]};

/* ---------- one ring, everybody in it seen ---------- */
if (on('ring')) for (const [sn, S] of Object.entries(SCREENS)) {
  const bad = []; for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) for (const seed of [1, 2, 3]) {
    const q = J(`S.calm=true;__screen(${JSON.stringify(S)}[0],${S[1]},${JSON.stringify(S[2])});lobSceneClear();LOB_PLC.k='';LOB_PLC.n=0;LOB_SC.ep=${seed * 1000};__people(${n},${seed});lobSceneSync();__step(2);const kx=lobRingKx();
      return {R:lobRingR(${n}),fire:lobPx(lobAt(0,0)),top:lobPx(add(lobAt(0,0),[0,1.5,0])),P:LOB_SC.roster.map((p,i)=>{const h=lobScenePlayerEnt(p),q=LOB_SC.L[i],e=h.rig.w.hea;return {me:p.me,a:wrapA(q.a),r:Math.hypot(q.x/kx,q.z*Math.sqrt(kx)),z:q.z+q.oz,x:q.x+q.ox,two:!!p.mate,yaw:wrapA(q.face??q.yaw),low:q.low,head:lobPx([e[0],e[1]+.13,e[2]]),face:lobPx(e),foot:lobPx(h.pos),pos:h.pos}})}`), P = q.P, b = S[2], say = w => bad.push([n, seed, w]);
    if (P.some(p => Math.abs(p.r - q.R) > .02)) say('not on the ring');
    if (!P[0].me || n > 2 && (Math.abs(P[0].a) > 1.06 || P.filter(p => p.z > P[0].z).length > (P[0].two ? 3 : 2))) say('you are not in front');
    if (P.some(p => !p.head || p.head[0] < b[0] || p.head[0] > b[0] + b[2] || p.head[1] < b[1] || p.foot[1] > b[1] + b[3])) say('out of the picture');
    if (P.some(p => Math.abs(p.yaw) > 1.75)) say('a back turned to you');
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const d = Math.hypot(P[i].x - P[k].x, P[i].z - P[k].z), t = P[i].two && P[k].two; if (d < (t ? .38 : .8)) say('too near ' + d.toFixed(2)) }
    /* a face behind the fire: the flames are a metre wide and half as high again */
    P.forEach((c, k) => { if (c.face[2] > q.fire[2] && Math.abs(c.face[0] - q.fire[0]) < (q.fire[1] - q.top[1]) * .33 && c.face[1] > q.top[1]) say('face of ' + k + ' behind the fire') });
    /* a face behind somebody nearer: their body is a box half a metre wide and as high as their head */
    P.forEach((a, i) => P.forEach((c, k) => { if (i == k || a.face[2] >= c.face[2] - .25) return; const w = (a.foot[1] - a.head[1]) * .125; if (Math.abs(c.face[0] - a.face[0]) < w && c.face[1] > a.head[1] + 2) say('face of ' + k + ' behind ' + i) }));
  }
  ok(!bad.length, `${sn}: 1 to 12 people stand in one ring, all in the picture, none too close, no face hidden, no back turned`, bad.slice(0, 12));
}

/* two who pose together in a small ring stand beside the fire, never before it, and in their places from the first moment; who is alone is offered no pose for two */
if (on('ring')) {
  const bad = []; for (const [sn, S] of Object.entries(SCREENS)) for (const n of [2, 3, 4, 5]) for (const po of [13, 14]) for (const at of [0, 1]) {
    const L = Array(n).fill(0); L[at] = po; const q = J(`S.calm=false;__screen(${S[0]},${S[1]},${JSON.stringify(S[2])});lobSceneClear();LOB_PLC.k='';LOB_PLC.n=0;__people(${n},4,${JSON.stringify(L)},${JSON.stringify(Array(n).fill(1))});lobSceneSync();__step(2);const f=lobPx(lobAt(0,0)),t=lobPx(add(lobAt(0,0),[0,1.5,0]));
      return {f,h:f[1]-t[1],P:LOB_SC.roster.map((p,i)=>{const h=lobScenePlayerEnt(p),a=lobPx(add(h.pos,[0,1,0])),q=LOB_SC.L[i],b=lobAt(q.x+q.ox,q.z+q.oz);return {two:!!p.mate,x:a[0],z:a[2],off:Math.hypot(h.pos[0]-b[0],h.pos[2]-b[2])}})}`);
    if (q.P.filter(p => p.two).length != 2) bad.push([sn, n, po, 'no pair']); if (q.P.some(p => p.off > .02)) bad.push([sn, n, po, 'not in their places']);
    if (q.P.some(p => p.two && p.z < q.f[2] && Math.abs(p.x - q.f[0]) < q.h * .28)) bad.push([sn, n, po, 'before the fire']);
  }
  ok(!bad.length, 'two together stand beside the fire, not before it, from the first moment', bad.slice(0, 8));
  const g_ = J(`__people(1,4);const a=lobPoseList('none').filter(i=>POSES[i].pair).length;__people(2,4);return {a,b:lobPoseList('none').filter(i=>POSES[i].pair).length}`); ok(!g_.a && g_.b == 2, 'who is alone is offered no pose for two', g_);
  const l = J(`S.calm=true;__people(12,4,null,Array(12).fill(0));lobSceneClear();lobSceneSync();__step(2);const LC=[];for(let i=0;i<12;i++)LC.push({p:[0,1,0],c:[19,9,3],r:29,i,tor:1});lobLights(LC);const fire=LC.find(l=>l.i==771);return {keep:LC.filter(l=>l.keep).length,t:LC[0].c[0]/fire.c[0],fire:!fire.f,glade:lobGlade(LOB_SC.at[0]+8,LOB_SC.at[2]),in0:lobPlant([0,LOB_SC.at[0]+1,0,LOB_SC.at[2]]),out:lobPlant([0,LOB_SC.at[0]+8,0,LOB_SC.at[2]])}`);
  ok(l.keep == 4 && l.t < .8 && l.fire && l.glade && l.in0 == 0 && l.out == 1, 'twelve torches do not outshine the fire nor push out the lights on the faces; nothing grows where people stand', l);
  const n = J(`lobSceneSync();const p=G.phase,a=[LOB_SC.at[0]+8,LOB_SC.at[2]],m=!!lobGlade(...a);G.phase='play';const g=!!lobGlade(...a);G.phase=p;return {m,g}`); ok(n.m && !n.g, 'in a night the trees by the fire stand, whatever is left of the lobby', n);
  const m = J(`lobSceneSync();const was=lobSceneActive;const a=G.ents.length;lobSceneActive=()=>false;menuCam(1/30);const b=G.ents.length;lobSceneActive=was;return {a,b,on:LOB_SC.on}`); ok(m.a > 3 && m.b == 2 && !m.on, 'after Leave the main menu has only its own person, at once', m);
  const o = J(`lobSceneClear();return {g:!!lobGlade(0,0),p:MFB.L.length||mfPlant([0,LOB_SC.at[0],0,LOB_SC.at[2],1])}`); ok(!o.g && o.p, 'when the lobby closes the woods are as they were', o);
}

/* ---------- who stands how ---------- */
if (on('who')) {
  const r = J(`const o={n:0,alike:[],unfit:[],two:0,same:[],kinds:{},lone:0,seats:0};S.calm=true;
    for(let s=1;s<=400;s++){const n=2+s%11;LOB_SC.ep=s*977;const po=s%3?null:[...Array(n)].map((_,i)=>(s*7+i*5)%POSES.length*(i%2));__people(n,s,po);const mk=()=>LB.players.map((p,i)=>({...p,me:p.id==Net.id,li:i,po:po?po[i]:0}));const P=mk();lobAssign(P);const Q=mk();lobAssign(Q);
      if(P.map(p=>p.pose).join()!=Q.map(p=>p.pose).join())o.same.push(s);
      P.forEach((p,i)=>{o.n++;const D=POSES[p.pose];o.kinds[D&&D.k]=1;if(!D||!poseFits(lobKit(p),p.pose))o.unfit.push([s,i,p.pose]);const q=P[(i+1)%n];if(n>1&&q.pose==p.pose&&p.mate!=q&&[p,q].some(a=>!poseN(a.po)&&!(a.mate&&poseN(a.mate.po))))o.alike.push([s,i,D&&D.k,p.po,q.po]);if(p.mate){o.two++;if(p.mate.mate!=p||p.mate.pose!=p.pose)o.lone++}else if(D&&D.pair)o.lone++;if(D&&D.k=='sit'&&!po&&n>2)o.seats++})}return o`);
  ok(!r.alike.length, 'nobody stands like the one beside them (unless both chose it, or their partners did)', r.alike.slice(0, 8));
  ok(!r.unfit.length, 'every pose fits what they carry', r.unfit.slice(0, 8)); ok(r.two > 100 && !r.lone, 'a pose for two always has two', r); ok(!r.same.length, 'the same lobby gives the same poses on every page', r.same);
  ok(Object.keys(r.kinds).length >= 20, 'over many lobbies ' + Object.keys(r.kinds).length + ' different poses are seen', r.kinds); ok(J(`return POSES.filter(Boolean).length`) >= 14, 'there are at least 14 poses');
  const c = J(`__people(6,5,[0,10,0,0,0,0],[1,1,1,1,1,1]);S.calm=true;lobSceneSync();return {a:LOB_SC.roster.find(p=>p.li==1).pose,b:LB.players.map(p=>p.po)}`); ok(c.a == 10, 'who chose a pose stands in it', c);
}

/* who chose Normal stands as the menu's own person does, whatever goes on around them */
if (on('who')) {
  const n = J(`const o={bad:[],pairs:0};S.calm=true;for(let s=1;s<=200;s++){const n=2+s%11,k=s%n;LOB_SC.ep=s*977;const po=[...Array(n)].map((_,i)=>i==k?P_NORMAL:s%2?0:[13,14,0][i%3]);__people(n,s,po);const P=LB.players.map((p,i)=>({...p,me:p.id==Net.id,li:i,po:po[i]}));lobAssign(P);if(P[k].pose!=P_NORMAL||P[k].mate)o.bad.push([s,k,P[k].pose]);if(P.some((p,i)=>i!=k&&!p.po&&p.pose==P_NORMAL))o.bad.push([s,'not asked'])}return o`);
  ok(!n.bad.length, 'who chose Normal is never given another pose nor a partner, and nobody else is given it', n.bad.slice(0, 8));
  const c = J(`S.calm=false;__screen(1280,720,[356,70,910,540]);lobSceneClear();LOB_PLC.k='';LOB_PLC.n=0;__people(5,3,[P_NORMAL,0,P_NORMAL,0,0],[0,1,4,6,0]);lobSceneSync();__step(30);LOB_SC.cheer=T0+3;const ids=new Set(),o=new Set();__step(60,1/30,()=>LOB_SC.roster.forEach(p=>(p.po==P_NORMAL?ids:o).add(lobScenePlayerEnt(p).psx.id)));
    const h=lobScenePlayerEnt(LOB_SC.roster[0]);return {ids:[...ids],o:[...o],px:!!h.rig.px,kit:!!h.lt}`);
  ok(c.ids.join() == '24' && c.o.includes(19), 'the others cheer, they stand on', c); ok(!c.px && c.kit, 'as on the main screen: no pose in the rig at all, their things in their hands', c);
}

/* ---------- over the net ---------- */
if (on('net')) {
  ok(J(`return [undefined,null,'x','7',7.9,-3,999,NaN,{},[5],Infinity,1e9].map(poseN)`).join() == '0,0,0,7,7,0,0,0,0,5,0,0', 'what comes from others is only ever a known pose', J(`return [undefined,null,'x','7',7.9,-3,999,NaN,{},[5],Infinity,1e9].map(poseN)`));
  const a = J(`__people(3,9);SET.max=12;Net.room=LB.code;__sent.length=0;Net.on.join({from:'zz',pid:'pz',name:'Mara',code:LB.code,t:'join',st:{},po:6});Net.on.join({from:'yy',pid:'py',name:'Old',code:LB.code,t:'join',st:{}});Net.on.join({from:'ww',pid:'pw',name:'Bad',code:LB.code,t:'join',st:{},po:{a:1}});Net.on.pose({from:'p9_1',po:15});Net.on.pose({from:'nobody',po:3});Net.on.pose({from:'p9_2',po:'<b>'});pushLobby();
    const l=__sent.filter(x=>x[0]=='lob').pop();return {P:LB.players.map(p=>[p.id,p.po]),l:l&&l[1].P.map(p=>[p.id,p.po])}`), m = Object.fromEntries(a.P);
  ok(m.zz == 6 && !m.yy && !m.ww && m.p9_1 == 15 && !m.p9_2, 'a joiner brings their pose, a change arrives, nonsense is no pose', a); ok(a.l && Object.fromEntries(a.l).zz == 6 && Object.fromEntries(a.l).p9_1 == 15, 'the host tells everybody', a.l);
  const b = J(`const was=LB.host;LB.host=false;LB.in=1;LOBPO.clear();Net.on.lob({from:'h',P:[{id:'h',name:'Hale',ap:{},po:3},{id:Net.id,name:'Ada',ap:{}},{id:'q',name:'Q',ap:{},po:77}],cfg:{}});const g=Object.fromEntries(LB.players.map(p=>[p.id,p.po||0]));Net.on.pose({from:'h',po:18});Net.on.lob({from:'h',P:[{id:'h',name:'Hale',ap:{}},{id:Net.id,name:'Ada',ap:{}}],cfg:{}});const o=Object.fromEntries(LB.players.map(p=>[p.id,p.po||0]));LB.host=was;return {g,o}`);
  ok(b.g.h == 3 && b.g.q == 0, 'a guest takes only known poses from the host', b); ok(b.o.h == 18, 'with a host page that knows no poses, what somebody said themselves counts', b);
  const kp = J(`const was=LB.players;LB.players=[{id:'k1',name:'K',ap:{},po:20}];const r=[lobPoOf({id:'k1'}),lobPoOf({id:'k1',po:0}),lobPoOf({id:'k2'})];LB.players=was;return r`); ok(kp.join() == '20,0,0', 'and when such a page takes the game over, the poses known before stay', kp);
  const c = J(`__people(3,9);__sent.length=0;Net.room=LB.code;LOB_SC.poT=0;LOB_SC.poAt=-1e9;for(let i=1;i<9;i++)lobPoseSet(i);const s=__sent.filter(x=>x[0]=='pose');return {n:s.length,first:s[0]&&s[0][1],kept:store.get('pose',0)}`);
  ok(c.n == 1 && c.kept == 8, 'tapping on and on says it once, not every time, and the last one is kept', c);
  E(`LOB_SC.poT=0;0`); const d = J(`__people(2,9,[1,0],[1,1]);LB.players[0].ap.st=1;const s=[];for(let i=0;i<POSES.length;i++){lobPoseNext(1);s.push(lobPo())}return s`); ok(new Set(d).size >= 18 && d.filter(v => !v).length == 1, 'Pose goes round all the poses that fit what you carry, and Surprise me once', d);
  /* Normal: the stand of the main screen. A page from before knows its number as no choice at all */
  const n = J(`const N=P_NORMAL;__people(3,9,[0,0,0],[1,1,1]);const L=lobPoseList('none'),first=lobPoseNow();LOB_SC.poT=0;lobPoseNext(1);const tap=lobPo();
    LOBPO.clear();Net.on.pose({from:'p9_1',po:N});const o={i:N,last:N==POSES.findIndex(D=>D&&D.k=='normal'),first,tap,l0:L[0],hold:[lobPoOf({id:'p9_1',po:N})]};LOBPO.get('p9_1').t=-1e9;o.old=lobPoOf({id:'p9_1',po:0});Net.on.pose({from:'p9_1',po:0});LOBPO.get('p9_1').t=-1e9;o.back=lobPoOf({id:'p9_1',po:0});
    __sent.length=0;LOB_SC.told='';const P=[{id:Net.id},{id:'q'}];lobPoseTell(P);lobPoseTell(P);o.say=__sent.map(x=>x[0]+x[1].po);__sent.length=0;P[0].po=N;LOB_SC.told='';lobPoseTell(P);o.quiet=__sent.length;store.set('pose',0);return o`);
  ok(n.last && n.i == 24 && n.first === 0 && n.tap == n.i && n.l0 == n.i, 'Normal is first in the list and the first tap of whoever never chose', n);
  ok(n.hold[0] == n.i && n.old == n.i && n.back == 0, 'a host page from before Normal does not take it from anybody, and they can choose again', n); ok(n.say.join() == 'pose' + n.i && !n.quiet, 'behind such a page we say it ourselves to whoever is new, once', n);
}

if (on('net')) {
  const f = J(`__screen(1280,720,[356,70,910,540]);__people(4,9);const was=LB.host;LB.host=false;LB.cfg={ppl:4,max:4};S.calm=false;lobSceneClear();lobSceneSync();__step(20);const a=LOB_SC.full;LB.cfg={ppl:8};__step(3);const b=LOB_SC.full;LB.host=was;return {a,b}`); ok(f.a == 1 && !f.b, 'a guest knows a full lobby too', f);
}

/* ---------- the poses: hands clear of the body, feet still, nothing jumps ---------- */
if (on('poses')) {
  const HU = await g.E(`({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv})`), f = new Float32Array(HU.u8.buffer, HU.u8.byteOffset, HU.n * 11), keep = [];
  const tb = J(`return ['pel','spi','che','abd','bel'].map(k=>BN.indexOf?BN.indexOf(k):-1).filter(i=>i>=0)`); for (let i = 0; i < HU.n; i++) if (Math.abs(f[i * 11]) < .2 && f[i * 11 + 1] > .86 && f[i * 11 + 1] < 1.42) keep.push(i);
  const sub = {u8: new Uint8Array(keep.length * 44), mor: new Int16Array(keep.length * 15), n: keep.length}, mor = new Int16Array(HU.mor.buffer, HU.mor.byteOffset, HU.n * 15); keep.forEach((v, k) => { sub.u8.set(HU.u8.subarray(v * 44, v * 44 + 44), k * 44); sub.mor.set(mor.subarray(v * 15, v * 15 + 15), k * 15) });
  E(`window.__one=(ap,id,kit)=>{const h=mkHunter({id:9100+(__one.n=(__one.n||0)+1),ap:cleanAp({...ap,st:kit}),name:''});h.state='ok';h.ground=true;h.vel=[0,0,0];h.pos=[0,0,0];h.yaw=h.look=0;menuEquip(h,h.ap.st,true);refreshHold(h);h.kit0={lt:h.lt,tool:h.tool};h.psx={id,r:.3};poseHold(h,id);h.seat=POSES[id].seat?Object.assign([0,.415,0,0],{bk:.42}):null;h.rig.first=1;return window.__h=h};
    window.__up=(n,dt,to)=>{const h=__h,o=[];for(let i=0;i<n;i++){T0+=dt;h.rig.update(h,dt,()=>0);h.rig.first=0;const W=h.rig.w;o.push([...W.wrL,...W.wrR,...W.anL,...W.anR,...W.hea,...W.pel])}return o};0`);
  const BOD = [['a man', {}], ['a woman', {sx: 1, h: -.6}], ['a heavy man', {b: 3, h: .8}], ['in a coat', {ol: 5}], ['a slim woman in a vest', {sx: 1, b: -1, ol: 7}]], names = J(`return POSES.map(p=>p&&p.name)`), inside = [], slide = [], jump = [];
  const deep = async (ap) => { const mw = await morphW(g, J(`return __h.ap`)), B = Float32Array.from(await g.E('Array.from(__h.rig.B)')), s = skin({...sub}, B, mw), H = J(`const W=__h.rig.w,B=__h.rig.B;return ['L','R'].map(s=>{const w=W['wr'+s],e=W['el'+s],d=norm(sub(w,e));return [w,madd(w,d,.05)]})`); let worst = 0; const low = J(`return __h.rig.w.pel[1]`) - .10; for (const h of H) for (const p of h) { if (p[1] < low) continue;   /* (hanging beside the thigh: below the part of the body kept here) */ let b = 9, bi = -1; for (let i = 0; i < s.P.length; i += 3) { const d = (s.P[i] - p[0]) ** 2 + (s.P[i + 1] - p[1]) ** 2 + (s.P[i + 2] - p[2]) ** 2; if (d < b) { b = d; bi = i } } const n = [0, 1, 2].map(k => (p[k] - s.P[bi + k]) * s.N[bi + k]).reduce((a, x) => a + x, 0); if (n < 0 && b < .04) worst = Math.max(worst, Math.sqrt(b))   /* (no body is deeper than that: a hand high over the cut-off shoulders) */ } return worst };
  for (const [bi, [bn, ap]] of BOD.entries()) for (let id = 1; id < names.length; id++) {
    const kit = J(`return [0,1,4,5,6,8,9,14,12,13].filter(k=>poseFits(START_KIT[k],${id}))`), k = kit[(id + bi) % kit.length]; E(`__one(${JSON.stringify(ap)},${id},${k});0`);
    const a = J(`return __up(75,1/30)`), dx = (o, p, q) => Math.hypot(o[p] - o[q]); void dx; const d = await deep(ap); if (d > .025) inside.push([bn, names[id], 'kit ' + k, (d * 100).toFixed(1) + ' cm']);
    /* standing: from the second second on no foot moves; no part of the body goes faster than a quick hand */
    for (const [w, o] of [['left foot', 6], ['right foot', 9]]) { let m = 0; for (let i = 45; i < 75; i++) m = Math.max(m, Math.hypot(a[i][o] - a[44][o], a[i][o + 2] - a[44][o + 2])); if (m > .012) slide.push([bn, names[id], w, m.toFixed(3)]) }
    /* and from here to another pose: how far anything goes in one frame */
    const to = id % (names.length - 1) + 1, st = J(`const h=__h,k=${k},to=poseFits(START_KIT[k],${to})?${to}:1;const T=h.lt,L=h.tool;h.psx.id=to;h.psx.key='x'+to;poseHold(h,to);h.seat=POSES[to].seat?Object.assign([0,.415,0,0],{bk:.42}):null;return {to,o:__up(60,1/30)}`);
    let m = 0, w = ''; const all = [a[74], ...st.o]; for (let i = 1; i < all.length; i++) for (const [n, o] of [['left hand', 0], ['right hand', 3], ['head', 12], ['hips', 15]]) { const v = Math.hypot(all[i][o] - all[i - 1][o], all[i][o + 1] - all[i - 1][o + 1], all[i][o + 2] - all[i - 1][o + 2]) * 30, lim = o < 6 ? 6.5 : 2.5; if (v / lim > m) { m = v / lim; w = n + ' ' + v.toFixed(1) + ' m/s' } }
    if (m > 1) jump.push([bn, names[id] + ' -> ' + names[st.to], w]);
  }
  ok(!inside.length, `no hand inside a body in ${names.length - 1} poses on ${BOD.length} bodies`, inside); ok(!slide.length, 'feet stay where they stand', slide); ok(!jump.length, 'from pose to pose nothing jumps', jump);
}

/* ---------- somebody comes, somebody goes ---------- */
if (on('walk')) {
  E(`S.calm=false;__screen(${JSON.stringify(SCREENS.desk)}[0],720,${JSON.stringify(SCREENS.desk[2])});lobSceneClear();LOB_PLC.k='';LOB_PLC.n=0;LOB_SC.ep=5e3;__people(5,3);lobSceneSync();__step(60);0`);
  const watch = (ev, n) => J(`${ev};const T=new Map(),o={jump:0,slide:0,ba:!!G.ents[1].rig.w.baL,who:'',far:0,turn:0};__step(${n},1/30,()=>{for(const h of G.ents){if(!h._w)continue;const W=h.rig.w,F=h.rig.ft,q={hip:W.pel[1]-h.pos[1],p:[...h.pos],a:[[...(W.baL||W.anL)],[...(W.baR||W.anR)]],s:F.map(f=>f.s<0),y:h.yaw},b=T.get(h);o.hip=Math.max(o.hip||0,q.hip);if(b){const d=Math.hypot(q.p[0]-b.p[0],q.p[2]-b.p[2])*30;if(d>o.jump)o.jump=d;o.turn=Math.max(o.turn,Math.abs(wrapA(q.y-b.y))*30);
      for(const i of [0,1]){const on=q.s[i]&&b.s[i]&&q.a[i][1]<h.pos[1]+.06&&b.a[i][1]<h.pos[1]+.06;if(!on){q['c'+i]=null;continue}const c=q['c'+i]=b['c'+i]||b.a[i],m=Math.hypot(q.a[i][0]-c[0],q.a[i][2]-c[2]);if(m>o.slide){o.slide=m;o.who=[h.id,h._w.v.toFixed(2),h.psx.id,h.rig.px&&h.rig.px.id].join(' ')}}}T.set(h,q)}});
    o.at=LOB_SC.roster.map((p,i)=>{const h=lobScenePlayerEnt(p),q=LOB_SC.L[i],a=lobAt(q.x+q.ox,q.z+q.oz);return +Math.hypot(h.pos[0]-a[0],h.pos[2]-a[2]).toFixed(2)});o.n=G.ents.filter(e=>e._w).length;o.id=LOB_SC.roster.map(p=>[p.pose,lobScenePlayerEnt(p).psx.id]);return o`);
  /* the page's own frame, from the opening of the lobby on */
  const op = J(`lobSceneClear();lobSceneSync();let m=0;for(let i=0;i<6;i++){tick(1/20);for(const h of G.ents)if(h._w)m=Math.max(m,h.rig.w.pel[1]-h.pos[1])}return {m,n:G.ents.length}`); ok(op.m < 1.25 && op.n == 6, 'everybody stands on the ground from the first frame on', op); E('__step(60);0');
  const st = J(`LB.players.push({id:'new',pid:'n',name:'New',ap:__look(__r(77),1),role:'h',st:{}});lobSceneSync();const h=LOB_SC.ents.get('new');return {k:h._w.k,come:h._w.come}`); ok(st.come && st.k > 2, 'a joiner starts out in the dark', st);
  const a = watch('', 330); ok(a.hip < 1.25 && a.jump < 2.6 && a.at.every(d => d < .15) && a.n == 6, 'they walk to their place and the others make room, nobody jumps', a); ok(a.slide < .06, 'a foot stays where it is put down on the way (' + (a.slide * 100).toFixed(1) + ' cm at most)', a); ok(a.id.every(q => q[1] > 0), 'then everybody stands in a pose', a.id);
  const b = watch(`LB.players=LB.players.filter(p=>p.id!='p3_2');lobSceneSync()`, 60), c = watch('', 330); ok(b.n == 6 && b.jump < 2.6, 'who leaves walks off', b); ok(c.n == 5 && c.at.every(d => d < .1), 'and is gone in the dark; the ring closes', c);
  const e = J(`lobSceneClear();return {n:G.ents.length,o:G.ents[1]&&['_w','_p','_i','psx','kit0'].filter(k=>k in G.ents[1]),seat:G.ents[1].seat,on:LOB_SC.on,L:LOB_SC.L}`); ok(e.n == 2 && !e.o.length && !e.seat && !e.on && !e.L, 'when the lobby closes the menu has its own person back', e);
}
if (g.errs.length) { fails++; console.log('FAIL errors: ' + [...new Set(g.errs)].slice(0, 4).join(' | ').slice(0, 1200)) }
console.log(fails ? fails + ' failed' : 'the ring is ok'); process.exit(fails ? 1 : 0);
