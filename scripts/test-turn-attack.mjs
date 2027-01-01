// Attacks go where the dot is, and a held wind-up can be called off (owner: "walking toward the camera and attacking
// makes him turn around, attack where the dot is"; "slide up to cancel ... on keyboard another key cancels and same for
// controller"). The whole game's logic in Node (lib-node-game), with the real third-person camera (camFor) and input.
// - Walking straight at the camera, then: a person's stick, bare hand, gun and thrown rock; the creature's claw, club,
//   grab, smash, loaded leap and throw. Someone stands under the dot (behind their back) and someone in front of the old
//   facing: only the first is hit. The body turns fast but never in one frame, and it is round when the blow lands.
// - Every wind-up called off by the key: nothing goes off, nothing is used up, the next one works at once.
// - The same through the net input path: a guest's page and a host agree that a leap called off is no leap.
// Usage: node scripts/test-turn-attack.mjs [only=h|m|cancel|net] [log=1]
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', ''), LOG = arg('log', '');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
/* helpers inside the game */
const LIB = `
 /* flat open ground, everyone else far away */
 (()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*6,z=m.pos[2]+(floor(i/30)-15)*6;if(waterAt(x,z)!=null||structAt(x,z))continue;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<11)c++});for(let a=-8;a<=8;a+=4)for(let b=-8;b<=8;b+=4){c+=propsAt(x+a,z+b).length;c+=abs(terrainH(x+a,z+b)-terrainH(x,z))*1.5}/* nothing to run into on the way back, where they walk, run and leap */treesNear(x,z-8,t=>{if(abs(t.x-x)<2.6&&t.z<z+3&&t.z>z-22)c+=40});treesNear(x,z-18,t=>{if(abs(t.x-x)<2.6&&t.z<z&&t.z>z-26)c+=40});if(c<bs){bs=c;best=[x,z]}}window.__O=best;window.__os=bs})();
 window.__hit=[];{const f=monHitH;monHitH=function(m,H,d,...a){window.__hit.push([H.id,d]);return f(m,H,d,...a)}}
 {const f=hurtMon;hurtMon=function(m,d,...a){window.__hit.push([m.id,d]);return f(m,d,...a)}}
 {const f=blowTo;blowTo=function(h,d,...a){window.__hit.push([h.id,d]);return f(h,d,...a)}}
 {const f=shotPerson;shotPerson=function(h,...a){window.__hit.push([h.id,1]);return f(h,...a)}}
 window.__cam=(dt)=>{const m=G.me,[c,D]=camFor(m,dt);CAMV.pos=c;CAMV.D=D;const rt=norm(cross(D,[0,1,0]));CAMV.rt=rt;CAMV.up=cross(rt,D);CAMV.hx=.66*1.6;CAMV.hy=.66};
 window.__step=(n,f)=>{const m=G.me;for(let i=0;i<n;i++){for(const e of G.ents)if(e!==m&&e.pin&&(e.state=='ok')){e.pos=[...e.pin];e.vel=[0,0,0];if(e.mon){e.anim=null;e.stag=0}}__cam(1/30);T0+=1/30;const y0=m.yaw;logic(1/30);window.__ty=max(window.__ty||0,abs(wrapA(m.yaw-y0)));if(f)f(i)}};
 window.__clear=()=>{const m=G.me;S.fp=false;IN.d={};IN.e={};IN.uk=null;IN.rmb=0;IN.thw=0;IN.mx=IN.my=0;IN.st=0;IN.cr=0;G.items=[];
  for(const o of G.ents){o.ai=null;o.anim=null;o.cd=0;o.vel=[0,0,0];o.ground=true;o.pin=null;o.life=maxLife(o);o.en=enMax(o);o.tired=false;o.stum=0;o.bal=0;o.dz=0;o.stun=0;o.grabT=0;o.by=null;o.vic=null;o.use=null;o.act=null;o.seat=null;o.prone=false;o.pr0=false;o.getup=0;o.leapT=0;o.landed=0;o.charge=0;o.qAtk=0;o.combo=0;o.stag=0;o.slow=0;o.aq=0;o.sp=0;o.dis=0;o.hs=0;o.noLatch=0;o.limb=[1,1,1,1];o.brk=[0,0,0,0];o.wound=[0,0,0,0];if(o.state!='ok')setState(o,'ok');
   if(o!==m){o.pos=[__O[0]+80+o.id*3,0,__O[1]+80];o.pos[1]=terrainH(o.pos[0],o.pos[2])}o.rig.first=1;o.rig.rag=null;o.rig.mix=0}
  m.tool=null;m.pos=[__O[0],terrainH(...__O),__O[1]];m.yaw=m.look=0;IN.yaw=0;IN.pitch=0;CAMV.bp=null;CAMV.y=null;CAMV.h=null;window.__hit=[];window.__ty=0};
 /* put e on the ray through the middle of the screen, r metres from me (level with its chest) */
 window.__under=(e,r)=>{const m=G.me;let b=null,bd=9;for(let t=1;t<40;t+=.05){const p=madd(CAMV.pos,CAMV.D,t);const d=hypot(p[0]-m.pos[0],p[2]-m.pos[2]),f=(p[0]-m.pos[0])*CAMV.D[0]+(p[2]-m.pos[2])*CAMV.D[2];if(f>0&&abs(d-r)<bd){bd=abs(d-r);b=p}}e.pos=[b[0],terrainH(b[0],b[2]),b[2]];e.yaw=e.look=PI;e.pin=[...e.pos];return [b[0]-m.pos[0],b[1]-e.pos[1],b[2]-m.pos[2]]};
 /* aim the view so that the middle of the screen is at e's chest */
 window.__look=(e,h)=>{for(let k=0;k<6;k++){__cam(1/30);const v=norm(sub(add(e.pos,[0,h,0]),CAMV.pos));IN.yaw=atan2(v[0],v[2]);IN.pitch=asin(v[1])}};
 0`;
const J = async (g, s) => JSON.parse(await g.E(`JSON.stringify(${s})`));
/* walk back at the camera, a target under the dot and another in front of the old facing; act; who was hit */
const run = async (g, {tool, dT, dF, act, sprint, wait = 45, h = 1.2, who, walk = 28}) => J(g, `(()=>{__clear();const m=G.me;${tool ? `m.tool={id:G.nid++,k:'${tool}',s:.6${/gun|revol/.test(tool) ? ',ammo:2' : ''}};refreshHold(m);` : ''}
  if(!m.mon){m.lt=null;refreshHold(m)}
  IN.d.back=1;${sprint ? 'IN.d.run=1;' : ''}__step(${walk});
  const O=${who == 'mon' ? 'monsters()' : 'hunters().filter(e=>e!==m)'},T=O[0],F=${who == 'mon' ? 'hunters().filter(e=>e!==m)' : 'O'}[${who == 'mon' ? 0 : 1}];
  const y0=m.yaw,back=abs(wrapA(m.yaw-IN.yaw)),d0=dirOf(m.yaw);
  /* straight ahead of the camera, where they will be when it lands */T.pos=[m.pos[0]-.1,0,m.pos[2]+${dT}];T.pos[1]=terrainH(T.pos[0],T.pos[2]);T.pin=[...T.pos];T.yaw=T.look=PI;__look(T,${h});
  F.pos=add(m.pos,mul(d0,${dF}));F.pos[1]=terrainH(F.pos[0],F.pos[2]);F.pin=[...F.pos];F.rig.first=1;T.rig.first=1;
  const v=hypot(m.vel[0],m.vel[2]);window.__ty=0;__step(1);window.__ty=0;const a=aimPoint(m),s=[];
  const land=[];window.__hit=[];const hold=()=>{__look(T,${h})};
  ${act}
  __step(${wait},()=>{hold();if(__hit.length&&!land.length)land.push(+abs(wrapA(m.yaw-atan2(T.pos[0]-m.pos[0],T.pos[2]-m.pos[2]))).toFixed(2))});
  return {back:+back.toFixed(2),v:+v.toFixed(1),who:a.who?a.who.id:null,T:T.id,F:F.id,hits:[...new Set(__hit.map(h=>h[0]))],tst:T.state,fst:F.state,turn:+__ty.toFixed(2),land,st:m.state,an:m.anim&&m.anim.n,ammo:m.tool&&m.tool.ammo,mv:[+(m.pos[0]-__O[0]).toFixed(1),+(m.pos[2]-__O[1]).toFixed(1)]}})()`);
const judge = (n, r, o = {}) => {
  if (LOG) console.log('  ', JSON.stringify(r));
  const got = o.got ? o.got(r) : r.hits.includes(r.T);
  ok(r.back > 2.6 && got && !r.hits.includes(r.F), `${n}: walking at the camera (facing ${(r.back * 57.3).toFixed(0)} deg off the dot, ${r.v} m/s), the one under the dot is hit${r.hits.includes(r.F) ? ' - BUT ALSO the one in front of the old facing' : ''}${got ? '' : ' - NOT'}`);
  ok(r.turn < .62, `${n}: the turn is never more than ${(r.turn * 57.3).toFixed(0)} deg in a frame`);
  if (!o.noLand) ok(r.land.length && r.land[0] < .6, `${n}: it faces them when the blow lands (${r.land.length ? (r.land[0] * 57.3).toFixed(0) : '?'} deg off)`);
};
if (!ONLY || ONLY == 'h') {
  const g = await bootNode({role: 'h', seed: 11}); await g.E(LIB); console.log('open spot, clutter', await g.E('window.__os'));
  const tap = 'useDown();__step(1,hold);useUp();';
  judge('person, stick', await run(g, {tool: 'stick', dT: 2.4, dF: 1.8, act: tap, who: 'mon', h: 1.7}));
  judge('person, bare hand', await run(g, {dT: 1.8, dF: 1.6, act: tap, who: 'mon', h: 1.7}));
  judge('person running, axe', await run(g, {tool: 'axe', dT: 1.8, dF: 1.8, act: tap, who: 'mon', h: 1.7, sprint: 1}));
  judge('person, gun', await run(g, {tool: 'revolver', dT: 9, dF: 3, act: tap, who: 'mon', h: 1.8}));
  judge('person, shotgun', await run(g, {tool: 'shotgun', dT: 7, dF: 3, act: tap, who: 'mon', h: 1.8}));
  judge('person, thrown rock', await run(g, {tool: 'rock', dT: 8, dF: 3, act: tap, who: 'mon', h: 1.8, wait: 60}), {noLand: 1});
  judge('person, thrown fork', await run(g, {tool: 'fork', dT: 8, dF: 3, act: 'IN.rmb=1;throwAimDown();__step(8,hold);IN.rmb=0;throwAimUp();', who: 'mon', h: 1.8, wait: 60}), {noLand: 1});
  /* a throw comes down on the dot, near and far, up to its range */
  for (const [d, p] of [[4, -.45], [8, -.24], [13, -.19], [70, .05]]) {
    const r = await J(g, `(()=>{__clear();const m=G.me;m.lt=null;m.tool={id:G.nid++,k:'rock',s:.6};refreshHold(m);if(${d}==70){/* (the far one: from where, and the way, nothing stands in) */let b=-1,y=IN.yaw,at=m.pos;for(let j=0;j<60&&b<.999;j++){const x=__O[0]+(j%8-4)*14,z=__O[1]+(floor(j/8)-4)*14;if(j&&(waterAt(x,z)!=null||structAt(x,z)||propsAt(x,z).length))continue;const o=[x,terrainH(x,z)+1.7,z];for(let k=0;k<24;k++){const w=k/24*TAU,v=sweep(o,[o[0]+sin(w)*80,o[1]+4,o[2]+cos(w)*80],.3);if(v>b){b=v;y=w;at=[x,o[1]-1.7,z]}}}m.pos=[...at];IN.yaw=m.yaw=m.look=y;__step(20)}IN.pitch=${p};__step(10);const a=aimPoint(m),u=aimUnder(m).p;IN.e.thr=1;let it=null,q=null,h0=0;for(let i=0;i<150&&!q;i++){__step(1);if(!it&&!m.tool)it=G.items[G.items.length-1];if(it){/* the ground, or a sudden stop */const hv=it.v?hypot(it.v[0],it.v[2]):0;if(it.p[1]<surf(it.p[0],it.p[2],it.p[1]+.25)+.2||hv<h0*.6)q=[...it.p];h0=hv}}return {d:dist(u,m.pos),e:q?hypot(q[0]-u[0],q[2]-u[2]):99,far:!!a.far}})()`);
    if (d == 70) { ok(r.far && r.e > 5, 'a dot far out of range is shown as such (fainter), and the rock flies as far as it can'); continue }
    ok(!r.far && r.e < Math.max(1, r.d * .08), `a rock thrown at the dot ${r.d.toFixed(1)} m away comes down ${r.e.toFixed(2)} m from it`);
  }
  /* the dot stays in the middle */
  const c = await J(g, `(()=>{let mx=0;for(const k of [null,'stick','rock','shotgun']){for(const fp of [0,1]){__clear();S.fp=!!fp;const m=G.me;m.tool=k&&{id:G.nid++,k,s:.6,...(k=='shotgun'?{ammo:2}:{})};refreshHold(m);IN.d.back=1;for(let i=0;i<50;i++){IN.yaw+=.09;IN.pitch=-.4+.5*sin(i*.3);__step(1);AIMD.on=1;const a=aimPoint(m),v=sub(aimUnder(m).p,CAMV.pos),z=dot(v,CAMV.D);mx=max(mx,hypot(dot(v,CAMV.rt),dot(v,CAMV.up))/z)}}}S.fp=false;return {mx,lean:AIMD.lean}})()`);
  ok(c.mx < .001 && c.lean < .08, `the point it aims at is in the middle of the screen, whatever is in hand and wherever the view turns; the dot leans at most ${(c.lean * 100).toFixed(1)} % of the screen`);
  await g.close();
}
if (!ONLY || ONLY == 'm') {
  const g = await bootNode({role: 'm', seed: 5, pre: 'SET.max=5;SET.mon=1;SET.fill=true'}); await g.E(LIB); console.log('open spot, clutter', await g.E('window.__os'));
  const tap = 'useDown();__step(1,hold);useUp();';
  judge('creature, claw', await run(g, {dT: 2.8, dF: 2.4, act: tap}));
  judge('creature, claw from further', await run(g, {dT: 4.6, dF: 2.4, act: tap}));
  judge('creature galloping, claw', await run(g, {dT: 3.4, dF: 3, act: tap, sprint: 1}));
  judge('creature, club', await run(g, {tool: 'bar', dT: 2.8, dF: 2.4, act: tap}));
  judge('creature, smash', await run(g, {dT: 2.6, dF: 3.2, act: 'useDown();__step(24,hold);useUp();'}));
  judge('creature, grab', await run(g, {dT: 2.8, dF: 2.4, act: 'throwAimDown();__step(2,hold);throwAimUp();'}), {noLand: 1, got: r => r.tst == 'held' || r.tst == 'pinned'});
  judge('creature, thrown rock', await run(g, {tool: 'rock', dT: 9, dF: 3, act: 'IN.rmb=1;throwAimDown();__step(6,hold);IN.rmb=0;throwAimUp();', wait: 60}), {noLand: 1});
  /* a leap goes the way it walks, loaded or not (owner message 436): the dot is where the claws go */
  const leap = n => J(g, `(()=>{__clear();const m=G.me;IN.d.back=1;__step(28);const p=[...m.pos],yw=IN.yaw;window.__ty=0;IN.e.jump=1;IN.d.jump=1;__step(${n});IN.d.jump=0;__step(6);return {dz:m.vel[2],vx:m.vel[0],air:!m.ground,off:abs(wrapA(m.yaw-aimYaw(m))),turn:__ty}})()`);
  const L = await leap(26), H = await leap(2);
  ok(L.air && L.dz < -6 && Math.abs(L.vx) < 1.5 && L.turn < .5, `creature, loaded leap: walking at the camera, it leaps at the camera, not for the dot (${L.dz.toFixed(1)} m/s)`);
  ok(H.air && H.dz < -2, 'creature, a quick hop still goes the way it walks');
  await g.close();
}
if (!ONLY || ONLY == 'cancel') {
  for (const role of ['h', 'm']) {
    const g = await bootNode({role, seed: 5}); await g.E(LIB);
    /* start it, hold it, call it off with the key (or not: it must go off then), let go; what happened; then do it again */
    const C = (tool, down, up, hold = 20) => J(g, `(()=>{/* the press is as old as the frames since it, however long this computer took over them (loadKind goes by the real clock) */const ripe=n=>{IN.ut=max(IN.ut||0,performance.now()-n*1000/30)};const m=G.me,out=[];for(const cancel of [1,0]){__clear();m.lt=null;m.tool=${tool ? `{id:G.nid++,k:'${tool}',s:.6${/gun|revol/.test(tool) ? ',ammo:2' : ''}}` : 'null'};if(!m.mon)refreshHold(m);__step(3);let sm=0,sh=0;const f=emit;const seen=[];emit=(t,d)=>{seen.push(t+(d&&d.n?':'+d.n:''));return f(t,d)};
      const L=[];if(cancel){${down};__step(${hold});ripe(${hold});const k=loadKind(m);const c=cancelLoad();__step(3);${up};L.push(k,c)}else{${down};__step(${hold});${up}}
      let an=[],air=0;__step(30,()=>{if(m.anim&&m.anim.cx==null)an.push(m.anim.n);if(!m.ground)air=1});emit=f;
      out.push({k:L[0]||null,c:L[1]||false,fired:seen.some(x=>/^shot|^smash/.test(x))||an.length>0||!!air||G.items.some(i=>i.fly||i.by==m.id),an:[...new Set(an)],tool:m.tool&&m.tool.k,ammo:m.tool&&m.tool.ammo,charge:m.charge||0})}
      /* cancelled, then again at once: it works */
      __clear();m.tool=${tool ? `{id:G.nid++,k:'${tool}',s:.6${/gun|revol/.test(tool) ? ',ammo:2' : ''}}` : 'null'};if(!m.mon)refreshHold(m);__step(3);${down};__step(${hold});ripe(${hold});cancelLoad();${up};__step(1);${down};__step(${hold});ripe(${hold});const k2=loadKind(m);${up};let went=0;__step(20,()=>{if(m.anim||!m.ground||m.tool==null&&${tool ? 1 : 0})went=1});out.push({k2,went});return out})()`);
    const T = role == 'h'
      ? [['a held rock', 'rock', 'useDown()', 'useUp()'], ['an aimed throw', 'axe', 'IN.rmb=1;throwAimDown()', 'IN.rmb=0;throwAimUp()'], ['a gun on the touch button', 'revolver', 'IN.touchUse=1;useDown()', 'useUp();IN.touchUse=0']]
      : [['the loaded leap', null, 'IN.e.jump=1;IN.d.jump=1', 'IN.d.jump=0'], ['the smash', null, 'useDown()', 'useUp()'], ['an aimed throw', 'rock', 'IN.rmb=1;throwAimDown()', 'IN.rmb=0;throwAimUp()'], ['the claw going back', null, 'useDown()', 'useUp()', 4], ['the club going back', 'bar', 'useDown()', 'useUp()', 4]];
    for (const [n, tool, d, u, hold] of T) {
      const [a, b, c] = await C(tool, d, u, hold); if (LOG) console.log('  ', JSON.stringify([a, b, c]));
      ok(a.k && a.c && !a.fired && a.tool == tool && (a.ammo ?? 2) == 2 && a.charge == 0, `${role == 'h' ? 'person' : 'creature'}: ${n} called off (${a.k}): nothing goes off, nothing is used up`);
      ok(b.fired, `... and not called off it goes off (${b.an.join() || 'gone'})`);
      ok(c.k2 && c.went, '... and the next one, started at once, works');
    }
    if (role == 'm') {
      /* the pose eases back: the fists come down over a few tenths of a second, no frame throws them */
      const e = await J(g, `(()=>{__clear();const m=G.me;__step(5);useDown();__step(24);const up=m.rig.w.haL[1]-m.pos[1];cancelLoad();let mx=0,p=[...m.rig.w.haL];__step(18,()=>{const q=m.rig.w.haL;mx=max(mx,dist(q,p));p=[...q]});return {up,dn:m.rig.w.haL[1]-m.pos[1],mx,cx:m.anim}})()`);
      ok(e.up > 2.6 && e.dn < 1.8 && e.mx < .75 && !e.cx, `the raised fists come down gently (from ${e.up.toFixed(1)} m to ${e.dn.toFixed(1)} m, at most ${e.mx.toFixed(2)} m a frame)`);
      /* controller: the right stick pressed in calls off a leap and does not roar; with nothing loading it roars. B is only for how
         low you are (owner message 284), also while something loads */
      const p = await J(g, `(()=>{__clear();const m=G.me,B=Array.from({length:17},()=>({pressed:false,value:0})),pad={id:'t',connected:true,buttons:B,axes:[0,0,0,0]},f=globalThis.navigator;globalThis.navigator={getGamepads:()=>[pad]};setDev('pad',true);DEV='pad';
        const press=(i,v)=>{B[i]={pressed:v,value:+v}},go=n=>{for(let i=0;i<n;i++){padPoll(1/30);__step(1)}};go(2);press(0,true);go(20);const ch=m.charge;let rr=0;press(11,true);go(1);rr=m.roarT>0;press(11,false);go(2);rr=rr||m.roarT>0;const cr=!!IN.cr;press(0,false);let air=0;for(let i=0;i<20;i++){go(1);if(!m.ground)air=1}
        press(1,true);go(1);press(1,false);go(1);const cr2=!!IN.cr;globalThis.navigator=f;DEV='kb';IN.cr=0;return {ch,cr,air,cr2,rr:!!rr}})()`);
      ok(p.ch > .5 && !p.air && !p.cr && !p.rr && p.cr2, 'controller: the right stick pressed in calls off a loaded leap and does not roar; B crouches');
    }
    const free = await J(g, `(()=>{const o=[],k0=S.kbl;for(const k in KBL){S.kbl=k;for(const t of bindsOf('kb','cancel'))if(t&&bindClash('kb','cancel',t).length)o.push(k)}S.kbl=k0;return {o,named:!!ACT.cancel.n,ptt:bindsOf('kb','talk')[0]}})()`);
    ok(!free.o.length && free.named && free.ptt != 'Tab', 'the cancel key is free in every ready-made layout and has a name in the settings');
    await g.close();
  }
}
if (!ONLY || ONLY == 'net') {
  /* a guest's leap: its page predicts it, its input crosses the net (nsSendIn), the host uses it (nsUseIn) */
  const g = await bootNode({role: 'm', seed: 5}); await g.E(LIB);
  const N = c => J(g, `(()=>{__clear();const m=G.me;__step(3);const sent=[],f=Net.send;Net.send=(t,x)=>{if(t=='in')sent.push(JSON.parse(JSON.stringify(x.I)))};
    /* the page */const own=m.own,p={...m,pos:[...m.pos],vel:[0,0,0],wv:[0,0],charge:0,ground:true};let left=0;NSY.ct=0;
    const page=(n)=>{for(let i=0;i<n;i++){__cam(1/30);const I=readInput(m);p.at=I.at;NSY.lc=null;nsMonMove(p,I,1/30);if(!p.ground)left=1;NSY.inT=1;nsSendIn(1/30,I)}};
    IN.e.jump=1;IN.d.jump=1;page(20);if(${c})cancelLoad();else IN.d.jump=0;page(3);IN.d.jump=0;page(4);Net.send=f;const canc=sent.filter(i=>i.canc).length;
    /* the host */const h=G.ents.find(e=>e===m);h.own='guest';h.charge=0;h.ground=true;h.vel=[0,0,0];let air=0,mc=0;for(const I of sent){nsUseIn(h,I,1);monsterStep(h,G.rin[h.id],1/30);mc=max(mc,h.charge||0);if(!h.ground)air=1;for(const k of EDGE)G.rin[h.id][k]=0}h.own=own;G.rin={};
    return {left,air,mc,n:sent.length,canc,at:!!sent[0].at}})()`);
  const a = await N(1), b = await N(0); if (LOG) console.log('  ', a, b);
  ok(a.mc > .5 && !a.left && !a.air && a.canc == 1, 'a guest calls off a leap: neither its own page nor the host leaps');
  ok(b.left && b.air, '... and let go, both do');
  ok(a.at, 'the dot goes to the host with the input');
  const c = await g.E(`(()=>{const I={mx:NaN,mz:'x',yaw:null,pitch:1,at:[1,NaN,2],ao:[1,2],ad:[0,0,1],lc:Infinity,atk:1};nsClean(I);const J=nsClean({mx:.5,mz:0,yaw:1,pitch:0,at:[1,2,3],ao:[1,2,3],ad:[0,0,1],jumpHeld:true});
    return !I.at&&!I.ao&&I.lc===undefined&&I.mx===0&&I.mz===0&&I.yaw===0&&I.atk===1&&J.at.length==3&&J.ao&&J.jumpHeld===true&&J.mx==.5})()`);
  ok(c, 'numbers that are none never get in from another page');
  await g.close();
}
console.log(bad ? bad + ' FAILED' : 'turn and attack ok'); if (bad) process.exitCode = 1;
