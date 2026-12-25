// The flare gun and the hand flares (owner message 230; src/js/54c-flares.js), in Node, no browser:
// three shots and a click, refilling to three, how high and how long it burns, its light, what it does to the creature and to
// people, what the AI makes of it, what guests, late joiners and older pages get, and the setup's switch.
// Usage: node scripts/test-flare-gun.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x === '' ? '' : '   ' + x)); if (!c) bad++ };
const near = (a, b, e) => Math.abs(a - b) <= e;
const S = nodeSim({seed: 'FLARE1', land: 1, ai: 0, monsters: 1, hunters: 3, rand: 5}), ev = S.ev;
const J = s => S.json(s);
ev(`globalThis.M=monsters()[0];globalThis.A=hunters()[1];globalThis.B=hunters()[2];globalThis.me=G.me;0`);
/* keep a look and put someone somewhere */
const look = (y, p) => ev(`me.look=me.yaw=${y};me.pitch=${p};0`);
const I = o => ({...o});
const frames = (n, o = {}, y = 0, p = 0) => S.step(n, {yaw: y, pitch: p, ...o});

/* ---- who picked one has it on the belt, beside what is in their hands (owner messages 318, 321; 39m-slots) ---- */
const start = (bo, o = {}) => J(`(()=>{const e={...me,ap:Object.assign(cleanAp({...AP0,st:2}),{bo:${bo}}),pk:{},rig:me.rig};giveStartKit(e,${JSON.stringify(o)});return [e.tool&&e.tool.k,fgHas(e)?e.pk.fg:-1,hfN(e)]})()`).join();
ok('nobody has one for nothing', J('hunters().every(h=>(h.ap.bo==1)==fgHas(h)&&(h.ap.bo==2)==hfN(h)>0)') && start(0) == 'stick,-1,0', start(0));
ok('the monster has neither', !J('monsters().some(m=>fgHas(m))'));
ok('the flare gun has three shots', start(1) == 'stick,3,0', start(1)); ok('or three flares', start(2) == 'stick,-1,3', start(2)); ok('and the decoy is neither', start(3) == 'stick,-1,0');
ok('an old setup that says no flare guns changes nothing', start(1, {fg: false}) == 'stick,3,0'); ok('"No guns" is not about it', start(1, {kit: 1}) == 'stick,3,0');
ev(`for(const h of hunters()){h.ap=Object.assign(cleanAp({...AP0,st:START_KIT.indexOf('stick')}),{bo:1});giveStartKit(h,{})}me.pk.hf=1;0`);

/* ---- taking it out, shooting it up ---- */
/* an open place, so that no trunk is in the way */
ev(`{let b=null,bd=-1;for(let i=0;i<400;i++){const a=i*2.4,r=20+i*.9,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null||structAt(x,z))continue;const c=canopyAt(x,z);if(c>bd){bd=c;b=[x,z]}}me.pos=[b[0],terrainH(b[0],b[1]),b[1]];me.vel=[0,0,0]}0`);
frames(3); frames(1, {sh: 1}); frames(16);
ok('Belt puts it in the hand, the stick stays theirs', J('[me.fh&&me.fh.k,me.tool.k,me.hold.map(h=>h&&h.k)]').flat().join().startsWith('flaregun,stick') && J('me.hold.some(h=>h&&h.k=="flaregun")'), ev('JSON.stringify(me.hold)'));
frames(10, {}, 0, 1.2); ev('G.ev.length=0;0');
frames(1, {atk: 1}, 0, 1.25); frames(14, {}, 0, 1.25);
ok('one shot goes', J('[me.pk.fg,skyFlares().length]').join() == '2,1', ev('me.pk.fg+" left"'));
ok('it is an event for the others', J('G.ev.some(e=>e.type=="fgun"&&e.v&&e.u)'));
const T = J('skyFlares()[0].t'), g0 = J('terrainH(me.pos[0],me.pos[2])');
let top = 0, tTop = 0, burst = null, out = null, lit = 0;
for (let i = 0; i < 20 * 30 && !out; i++) {
  frames(1, {}, 0, 1.2); const q = J('(()=>{const f=skyFlares()[0];if(!f)return null;const p=flareAt(f,G.t);return[G.t-f.t,p[1],flareLum(f,G.t),f.S[f.S.length-1][0]]})()'); if (!q) { out = 99; break }
  if (q[1] - g0 > top) { top = q[1] - g0; tTop = q[0] } if (q[3] == 1 && burst == null) burst = q[0]; if (burst && q[2] < .01 && q[0] > 5) out = q[0];
  if (burst && q[0] > burst + 2 && !lit) lit = J('[flareLit(me.pos),flareLit([me.pos[0]+90,0,me.pos[2]]),nightLights().filter(l=>l.r>300).length]');
}
ok('it climbs some 150 m', top > 115 && top < 165, top.toFixed(0) + ' m'); ok('in about three seconds', near(burst, 3, .5), burst.toFixed(1) + ' s');
ok('burns about eight more, then it is out', near(out - burst, 8, .8), (out - burst).toFixed(1) + ' s');
ok('and lights the ground for the eyes of the AI, far round', lit && lit[0] > .4 && lit[1] > .2 && lit[2] == 1, JSON.stringify(lit));
/* empty it */
for (let k = 0; k < 2; k++) { frames(45, {}, 0, 1.2); frames(1, {atk: 1}, 0, 1.2); frames(14, {}, 0, 1.2) }
ok('three shots and it is empty', J('me.pk.fg') == 0, J('skyFlares().length') + ' in the air');
ok('after the last it goes away by itself', (frames(70), J('me.fh')) == null);
frames(1, {sh: 1}); frames(16, {}, 0, 1); ev('G.ev.length=0;window.__n=skyFlares().length;0'); frames(1, {atk: 1}, 0, 1); frames(14, {}, 0, 1);
ok('empty, it clicks and nothing else', J('G.ev.some(e=>e.type=="snd"&&e.n=="click")&&!G.ev.some(e=>e.type=="fgun")'));

frames(40); if (J('!!me.fh')) { frames(1, {sh: 1}); frames(16) } frames(1, {fk: 1}); frames(16);
ok('the key of a page from before still takes it out', J('me.fh&&me.fh.k') == 'flaregun');

/* ---- shells ---- */
const give = (k, ex) => ev(`{const it={id:G.nid++,k:'${k}',p:add(me.pos,[0,.1,0]),yaw:0,...${JSON.stringify(ex)}};window.__it=it;if(!takePlan(me,it))window.__r='full';else{G.items.push(it);takeItem(me,it);window.__r='took'}}0`);
give('fshell', {n: 1}); ok('a shell fills it', J('me.pk.fg') == 1);
give('fshell', {n: 2}); give('fshell', {n: 2}); ok('never past three', J('me.pk.fg') == 3 && ev('window.__r') == 'full');
ev('me.pk.fg=2;0'); give('fshell', {n: 2}); ok('what does not fit stays there', J('me.pk.fg') == 3 && J('G.items.some(i=>i===window.__it&&i.n==1)'));
/* how many are left is to be seen on the gun, never on the screen (owner message 238) */
ok('the words at the things', J("(()=>{const e={...me,tool:{k:'shotgun',ammo:0},pk:{fg:0},hip:[],back:null,wt:null,fh:null,lt:null};return ['fshell','flare','shells','med','stick','flaregun'].map(k=>{const it={k,fuel:9,n:1,ammo:k=='flaregun'?2:null};return takeSay(e,it,takePlan(e,it))})})()").join() == 'Load the flare gun,Take flare,Load the shotgun,Take first-aid kit,Take stick,Load the flare gun', J("takeTxt({k:'flare',lit:1,fuel:9})"));
ok('no counter of shots or flares on the screen', !/fgN|hfN|flare/i.test(ev('gearHud.toString()')));
ok('somebody without the gun is not offered any', J(`beltFull({pk:{},mon:false},{k:'fshell'})`) === true);

/* ---- shot flat ---- */
ev(`skyFlares().length=0;0`); frames(50); frames(1, {atk: 1}, 0, .05); frames(14, {}, 0, .05);
{ let far = 0, d = 0, end = 0; for (let i = 0; i < 12 * 30; i++) { frames(1, {}, 0, 0); const q = J('(()=>{const f=skyFlares()[0];if(!f)return null;const p=flareAt(f,G.t);return[dist2(p,me.pos),p[1]-terrainH(p[0],p[2]),f.S.length,f.S[f.S.length-1][0],flareLum(f,G.t),G.t-f.t]})()'); if (!q) break; far = Math.max(far, q[0]); if (q[3] == 2 && !d) d = q[5]; if (q[4] < .01 && !end && q[5] > 2) end = q[5]; if (q[1] < -.6) bad++ }
  ok('shot flat it flies, bounces and lies there', far > 4 && far < 330 && d > 0, far.toFixed(0) + ' m, at rest after ' + d.toFixed(1) + ' s'); ok('and burns out on the ground', end > 5 && end < 10.5, end.toFixed(1) + ' s') }

/* ---- the creature ---- */
const line = (who, d) => ev(`skyFlares().length=0;me.pk.fg=3;{const y=${who}===M?0:0;${who}.pos=[me.pos[0],0,me.pos[2]+${d}];${who}.pos[1]=terrainH(${who}.pos[0],${who}.pos[2]);${who}.vel=[0,0,0]}0`);
/* (nothing between them, whatever grows here) */
ev(`window.__sr=solidRay;0`);
line('M', 9); frames(45); if (!J('!!me.fh')) { frames(1, {sh: J("beltCode('flaregun')")}); frames(16) }
ev('M.life=M.maxLife;M.stag=0;0'); const L0 = J('M.life'), aimAt = who => J(`(()=>{const v=sub(add(${who}.pos,[0,${who}===M?1.6:1.15,0]),add(me.pos,[0,eyeY(me,1.45),0]));return[atan2(v[0],v[2]),atan2(v[1],hypot(v[0],v[2]))]})()`);
{ const [y, p] = aimAt('M'); frames(12, {}, y, p); frames(1, {atk: 1}, y, p); let st = 0; for (let i = 0; i < 24; i++) { frames(1, {}, y, p); st = Math.max(st, J('M.stag')) }
  const l = L0 - J('M.life'); ok('it burns the creature a little, no more than a torch', l > 1 && l <= 10, l.toFixed(1) + ' of ' + L0); ok('and it flinches', st > .35, st.toFixed(2)) }
ok('an AI creature turns its head away for a moment', J(`(()=>{const m={...M,ai:{},rig:M.rig,pos:[...M.pos]};flareBurn(m,me);const I={atk:1,grab:1,mx:0,mz:0};m.ai.wy=0;flareDazed(m,m.ai,I);return !I.atk&&!I.grab&&abs(m.ai.wy)>.5||abs(wrapA(m.ai.wy-m.yaw))>1})()`) === true);
ev(`M.pos=[me.pos[0]+300,0,me.pos[2]+300];M.pos[1]=terrainH(M.pos[0],M.pos[2]);0`);

/* ---- people ---- */
for (const ff of [true, false]) {
  ev(`G.setup.opt.ff=${ff};0`); line('A', 7); ev('A.life=maxLife(A);A.wound=[0,0,0,0];setState(A,"ok");0'); frames(50); if (!J('!!me.fh')) { frames(1, {sh: J("beltCode('flaregun')")}); frames(16) }
  const l0 = J('A.life'), [y, p] = aimAt('A'); frames(12, {}, y, p); frames(1, {atk: 1}, y, p); frames(24, {}, y, p); const l = l0 - J('A.life');
  if (ff) ok('it hurts a person, without killing', l > 8 && l < 40 && J('alive(A)'), l.toFixed(0) + ' of ' + l0.toFixed(0)); else ok('with friendly fire off it does not', l < 1, l.toFixed(1));
}
ev(`G.setup.opt.ff=true;A.pos=[me.pos[0]-300,0,me.pos[2]];A.pos[1]=terrainH(A.pos[0],A.pos[2]);skyFlares().length=0;0`);

/* ---- hand flares ---- */
frames(40); ev('if(me.fh)fhAway(me);me.pk.hf=1;0'); frames(1, {sh: J("beltCode('flare')")}); frames(20);
ok('taken off the belt it is struck: burning in the hand', J('[me.fh&&me.fh.k,me.fh&&me.fh.lit,me.pk.hf]').join() == 'flare,1,0');
ok('it lights whoever holds it', J('senseLight(me)') > 1);
const n0 = J('G.items.length'); frames(1, {thr: 1}); frames(60);
ok('thrown, it lies there and burns', J('!me.fh&&G.items.some(i=>i.k=="flare"&&i.lit&&dist2(i.p,me.pos)>3)') && J('G.items.length') == n0 + 1, J('dist2(G.items.find(i=>i.k=="flare"&&i.lit).p,me.pos)').toFixed(1) + ' m off');
ev('window.__f=G.items.find(i=>i.k=="flare"&&i.lit);0');
const fu = J('__f.fuel'); frames(30); ok('for about a minute in all', near(fu - J('__f.fuel'), 1, .1) && fu > 50, fu.toFixed(0) + ' s left');
ok('a burning one is picked up in the hand', (ev('takeItem(me,__f);0'), J('me.fh===__f&&!G.items.includes(__f)')));
frames(1, {g: 1}); ok('and dropped, burning', (frames(30), J('!me.fh&&G.items.includes(__f)&&!!__f.lit')));
ev('__f.fuel=.5;0'); frames(30); ok('then it is out and nobody picks it up', J('!__f.lit&&!takePlan(me,__f)'));
give('flare', {fuel: 60, lit: 0}); give('flare', {fuel: 60, lit: 0}); give('flare', {fuel: 60, lit: 0}); give('flare', {fuel: 60, lit: 0});
ok('three on the belt at most', J('me.pk.hf') == 3 && ev('window.__r') == 'full');
{ const w = J(`(()=>{const it={id:G.nid++,k:'flare',lit:1,fuel:30,p:[0,0,0]};for(let r=20;r<800;r+=6)for(let a=0;a<6.2;a+=.2){const x=cos(a)*r,z=sin(a)*r,q=wQ(x,z);if(q&&q.L-terrainH(x,z)>.5){it.p=[x,terrainH(x,z)+.05,z];for(let i=0;i<30;i++){flareLies(it,1/30);waterItem(it,1/30)}return[it.lit,it.fuel]}}return null})()`); if (w) ok('under water it burns on', w[0] === 1 && w[1] < 29.5); else console.log('     (no water here)') }
/* the last of someone who dies with one in the hand */
ev('fhTake(A,{id:G.nid++,k:"flare",fuel:40,lit:1});killH(A,"bled");0'); ok('someone who dies lets it fall, burning', J('!A.fh&&G.items.some(i=>i.k=="flare"&&i.lit)'));

/* ---- the wire: guests, late joiners, pages from before ---- */
{
  ev('skyFlares().length=0;me.pk.fg=3;if(me.fh)fhAway(me);G.ev.length=0;0'); const L = J(`G.items.filter(i=>i.k=='flare'||i.k=='fshell').map(i=>i.k)`);
  const C = nodeSim({seed: 'FLARE1', land: 1, ai: 0, monsters: 1, hunters: 3, rand: 5}); C.ev('G.host=false;LB.host=false;0');
  ev(`for(const[i,v]of G.dirty)G.chg.set(i,v);fhTake(me,{id:G.nid++,k:'flare',fuel:33.4,lit:1});flareLaunch(add(me.pos,[0,1.6,0]),norm([.1,1,0]),me.id);0`);
  const E1 = ev('JSON.stringify(G.ev)'); frames(30 * 5, {}, 0, 0); const E2 = ev('JSON.stringify(G.ev)');
  const f = ev('JSON.stringify(fullState())');
  ok('an older page is only sent things it knows', !/"k":"(flare|fshell)"/.test(JSON.stringify(JSON.parse(f).D)) && /"hf":1/.test(f), L.join());
  C.ev(`window.__f=${f};applyFull(__f);0`);
  ok('a late joiner sees the burning flares on the ground', C.json('G.items.filter(i=>i.k=="flare"&&i.lit).length') == J('G.items.filter(i=>i.k=="flare"&&i.lit).length'), C.json('G.items.filter(i=>i.k=="flare").length') + ' flares');
  ok('and the one in a hand', C.json('G.ents.find(e=>e.id==1).fh.k') == 'flare' && C.json('G.ents.find(e=>e.id==1).hold.some(h=>h&&h.k=="flare")'));
  const at = 'flareAt(skyFlares()[0],G.t)', a = J(at), b = C.json(at); ok('and the one in the sky, in the same place', a.every((v, i) => near(v, b[i], .3)), b.map(v => v.toFixed(0)).join());
  /* a guest who was there: from the events alone */
  C.ev(`skyFlares().length=0;for(const e of ${E2})if(/^f(gun|seg|str)$/.test(e.type))fxHook(e);0`); const c = C.json(at);
  ok('a guest sees the same from the events', a.every((v, i) => near(v, c[i], .3)), c.map(v => v.toFixed(0)).join()); void E1;
  ok('the wire of a person keeps their old fields as they were', J('(()=>{const o=packEnt(me);return o.tl&&o.tl.k})()') == 'stick');
  /* an event of a kind an older page does not know does nothing there */
  ok('an unknown event is nothing', C.ev(`(()=>{try{fxHook({type:'zzz',p:[0,0,0]});return 'fine'}catch(x){return ''+x}})()`) == 'fine');
  /* a night from a page from before: nothing of it in the state */
  ok('the state of an older host is fine', C.ev(`(()=>{const f=__f;delete f.FL;for(const o of f.E){delete o.fh;if(o.pk){delete o.pk.fg;delete o.pk.hf}}applyFull(f);return [skyFlares().length,fgHas(G.me)].join()})()`) == '0,false');
}
/* ---- how many lie about ---- */
{
  const n = o => J(`(()=>{const k=ITEMS;ITEMS=[];flareItems(${JSON.stringify(o)});const r=[0,0];for(const i of ITEMS)r[i.k=='flare'?1:0]++;ITEMS=k;return r})()`), A = {nb: 2, nw: 2, na: 2, nm: 2, ng: 2, nl: 2, fg: true};
  ok('some shells and flares lie in the woods', n(A)[0] >= 4 && n(A)[1] >= 4, n(A).join(' and ')); ok('more with more, none with none', n({...A, na: 4, nl: 0})[0] > n(A)[0] && n({...A, nl: 0})[1] == 0 && n({...A, na: 0})[0] == 0);
  ok('switched off one by one', n({...A, items: {flare: false}})[1] == 0 && n({...A, fg: false})[0] == 0 && n({...A, fg: false})[1] > 0);
}
/* some guns lie about too, where only shells would have been: nobody has one for nothing, so they can be found */
{
  const n = o => J(`(()=>{const k=G.items,d=new Map(G.dirty);G.items=[...Array(7)].map((q,i)=>({id:47100+i,k:'fshell',n:1,p:[0,0,0]}));G.dirty.clear();flareLay(${JSON.stringify(o)});const g=G.items.filter(i=>i.k=='flaregun'),r=[g.length,g.every(i=>i.ammo>0&&i.n==null&&G.dirty.get(i.id)===i),G.items.length];G.items=k;G.dirty.clear();for(const [a,b] of d)G.dirty.set(a,b);return r})()`).join();
  ok('a few flare guns are found, told to every page', n({}) == '3,true,7', n({})); ok('and none where the host wants none', n({items: {flaregun: false}}) == '0,true,7');
}
/* ---- who comes ---- */
{
  ev(`G.setup.opt.hard=3;M.ai=mkMonAI?mkMonAI(0):{};0`.replace('mkMonAI?mkMonAI(0):{}', `(typeof mkMonAI=='function'?mkMonAI(0):{})`)); let come = 0, at = 0;
  for (let i = 0; i < 20; i++) { ev('M.pos=add(me.pos,[180,0,0]);M.ai.wild=null;flareNews(me.pos,"fgun",420);0'); const g = J('M.ai.wild&&M.ai.wild.go'); if (g) { come++; at = Math.max(at, Math.hypot(g.p[0] - J('me.pos[0]'), g.p[2] - J('me.pos[2]'))) } }
  ok('the creature mostly comes to look', come >= 8, come + ' of 20'); ok('roughly there, not at the person', at > 5 && at < 40, at.toFixed(0) + ' m');
  ok('it learns nothing of who', J('!M.ai.know||![...(M.ai.know.values?M.ai.know.values():[])].some(K=>K&&K.q==2)'));
  let go = 0; for (let i = 0; i < 20; i++) { ev(`B.ai=mkHumAI(1);B.ai.loyal=.9;B.pos=add(me.pos,[0,0,120]);B.state='ok';B.wound=[0,0,0,0];flareNews(me.pos,'fgun',420);0`); if (J('!!B.ai.goal&&B.ai.goal.k=="flare"')) go++ }
  ok('somebody free goes there', go >= 10, go + ' of 20');
  /* alone for a long while: they send one up, once */
  ev(`skyFlares().length=0;M.ai=null;M.pos=add(me.pos,[600,0,0]);B.ai=mkHumAI(1);B.ap.bo=1;giveStartKit(B,{});B.pos=[me.pos[0],0,me.pos[2]+3];B.pos[1]=terrainH(B.pos[0],B.pos[2]);me.pos=add(me.pos,[-400,0,0]);me.pos[1]=terrainH(me.pos[0],me.pos[2]);if(me.fh)fhAway(me);B.ai.fal=69;G.flAI=0;window.__s=0;0`);
  let n = 0, last = 3; for (let i = 0; i < 60 && !n; i++) { frames(30); const q = J('B.pk.fg'); if (q < last) n++; last = q }
  ok('one who is lost sends one up', n == 1 && last == 2, J('skyFlares().length?flareAt(skyFlares()[0],skyFlares()[0].t+2)[1]-B.pos[1]:0').toFixed(0) + ' m up after 2 s'); frames(30 * 20);
  ok('and only the one', J('B.pk.fg') == 2 && J('!B.fh'));
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
