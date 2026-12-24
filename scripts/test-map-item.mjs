// The map of the area as a thing you carry (owner messages 214, 216, 223; 36d-map-item): it opens and closes with the Use button,
// you walk slowly behind it, running or a drop puts it away, it hardly slows a run, it lies about in the woods and can be
// what you set out with, everybody else sees it in your hands, and nothing on it tells you where anyone is.
// The logic, in Node; the pictures and the buttons: scripts/shots-map-item.mjs. Usage: node scripts/test-map-item.mjs
import {readFileSync} from 'node:fs';
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const g = await bootNode({role: 'h', seed: 5, pre: 'SET.max=3;SET.mon=1'}), ev = g.ev, J = s => JSON.parse(ev(`JSON.stringify((()=>{${s}})())`));
ev(`monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0];m.ai=null;m.fz=1});hunters().filter(h=>h!==G.me).forEach(h=>{h.ai=null;h.pos=[-500+h.id*3,terrainH(-500+h.id*3,-500),-500]});
  window.fwd=n=>{for(let i=0;i<n;i++){T0+=1/30;__aim();logic(1/30);monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0]})}};
  /* the flattest, emptiest straight way there is near the middle: 40 m to the north */
  window.way=(()=>{let b=null,bd=1e9;for(let i=0;i<4000;i++){const x=(random()-.5)*700,z=(random()-.5)*700;let s=0,t=0;for(let q=0;q<=40;q+=2){s+=abs(terrainH(x,z+q)-terrainH(x,z));if(waterAt(x,z+q)!=null||structNear(x,z+q,14)||propsAt(x,z+q).length)t=1}if(t||s>bd)continue;treesNear(x,z+20,T=>{if(abs(T.x-x)<1.5)t=1});solids(x,z+20,24,c=>{for(const l of c.logs||[])if(min(abs(l.a[0]-x),abs(l.b[0]-x))<4)t=1});if(!t){b=[x,z];bd=s}}return b})();
  window.put=(tool)=>{const e=G.me;e.pos=[way[0],terrainH(...way),way[1]];e.vel=[0,0,0];e.wv=[0,0];e.state='ok';e.ground=true;e.en=enMax(e);e.tired=false;e.life=maxLife(e);e.wound=[0,0,0,0];e.lt=null;e.back=null;e.tool=tool?{id:77001,k:tool}:null;e.act=e.use=e.anim=null;e.cd=0;e.stum=e.bal=e.dis=0;refreshHold(e);IN.yaw=0;IN.pitch=0;IN.d={};IN.my=IN.mx=0;IN.e={};IN.st=0;fwd(20)};
  window.speed=(run,n=60)=>{IN.my=1;IN.d.run=run;fwd(30);const a=[...G.me.pos];fwd(n);const v=hypot(G.me.pos[0]-a[0],G.me.pos[2]-a[2])/(n/30);IN.my=0;IN.d.run=0;return v};
  window.click=()=>{useDown();fwd(1);useUp();fwd(12)};0`);
ev('window.G0M=ITEMS.filter(i=>i.k=="map").map(i=>({k:i.k,p:[...i.p]}));0');
let r = J(`put('map');const o=[mapUp(G.me)];click();o.push(mapUp(G.me),G.me.anim&&G.me.anim.n);fwd(20);o.push(mapFrame&&G.me.rig.mpK>.9);click();o.push(mapUp(G.me));fwd(30);o.push(G.me.rig.mpK<.1);return o`);
ok(r[0] === false && r[1] === true && !r[2], 'the Use button opens it, and it is no blow'); ok(r[3], 'the arms bring it up'); ok(r[4] === false && r[5], 'the same button folds it again');
r = J(`put('map');click();const w=speed(0);return {w,up:mapUp(G.me)}`); ok(r.w > .7 && r.w < 1.5 && r.up, `behind it you walk slowly (${r.w.toFixed(2)} m/s)`);
r = J(`put('map');click();const v=speed(1);return {v,up:mapUp(G.me)}`); ok(!r.up && r.v > 3, `starting to run puts it away (${r.v.toFixed(2)} m/s)`);
r = J(`put(null);const a=speed(1);put('map');const b=speed(1);put('axe');return {a,b,c:speed(1)}`); ok(r.b > r.a * .97 && r.b > r.c, `with it you run as fast as with empty hands, near enough (${[r.a, r.b, r.c].map(v => v.toFixed(2)).join(', ')} with an axe)`);
r = J(`put('map');click();const it=G.me.tool;dropItem(G.me,'tool');fwd(40);return {hand:G.me.tool,open:it.open||0,there:G.items.includes(it),y:it.p[1]-surf(it.p[0],it.p[2],it.p[1]+.3)}`); ok(!r.hand && !r.open && r.there && Math.abs(r.y) < .12, 'dropped, it lies on the ground, folded');
r = J(`put(null);const p=G.me.pos;G.items.push({id:77002,k:'map',p:[p[0],p[1]+.05,p[2]+.7],yaw:0});IN.pitch=-1;fwd(3);const x=interact(G.me),s=x&&x.s;IN.d.act=1;fwd(30);IN.d.act=0;fwd(5);return {s,k:G.me.tool&&G.me.tool.k}`); ok(/map/.test(r.s || '') && r.k == 'map', `it is picked up like anything else (${r.s})`);
r = J(`put('map');click();G.me.state='ok';blowTo(G.me,20,null,'claw');fwd(6);return mapUp(G.me)`.replace("blowTo(G.me,20,null,'claw')", 'G.me.fl=1')); ok(r === false, 'knocked about, you let it fall shut');
/* everyone else: what goes over the wire says that it is open */
r = J(`put('map');click();fwd(20);const o=JSON.parse(JSON.stringify(packEnt(G.me)));return {tl:o.tl,open:!!(o.tl&&o.tl.open)}`); ok(r.tl && r.tl.k == 'map' && r.open, 'the others get to know that you have it open');
r = J(`put('map');click();fwd(20);const P=[];G.me.fpv=0;const W=G.me.rig.w;heldProps(G.me,P);const m=P.find(p=>p.m=='mapO');return {n:!!m,hl:m&&dist(W.haL,m.p),hr:m&&dist(W.haR,m.p),y:m&&m.p[1]-G.me.pos[1]}`); ok(r.n && r.hl < .5 && r.hr < .5 && r.y > .9 && r.y < 1.7, `they see an open sheet before your chest, both hands on it (${[r.hl, r.hr, r.y].map(v => v && v.toFixed(2))})`);
/* somebody playing on another machine: their click reaches the host, the host opens it, and it comes back open, on their page and on everyone's */
{ const {nodeSim} = await import('./lib-node-sim.mjs'), o = {seed: 'MAP', land: 1, monsters: 1, hunters: 3}, H = nodeSim(o), C = nodeSim(o);
  H.ev(`G.setup.solo=false;globalThis.__sent=[];Net.send=(t,d)=>{if(t=='s')__sent.push(JSON.stringify(d))};{const e=G.ents.find(e=>e.id==2);e.own='r2';e.lt=null;e.tool={id:77100,k:'map'};refreshHold(e);monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0]})}NSY.full=1;0`);
  C.ev(`G.setup.solo=false;LB.host=false;G.host=0;Net.id='r2';Net.send=()=>{};G.me=G.ents.find(e=>e.id==2);for(const e of G.ents)e.ai=null;nsReset();globalThis.__now=0;performance.now=()=>__now*1000;0`);
  let T = 0; const run = (n, I) => { for (let i = 0; i < n; i++) { T += .033; H.ev(`{const I={...IDLE,yaw:0,pitch:0,h:0,${i ? '' : I.once || ''}${I.all || ''}};T0+=.033;simStep(.033,{[G.me.id]:{...IDLE,yaw:0,pitch:0},2:I});grips();for(const e of G.ents)e.rig.update(e,.033,surf);nsSend(.033)}0`); for (const s of H.json('__sent.splice(0)')) C.ev(`__now=${T};nsRecv(${s});0`); C.ev(`__now=${T};T0+=.033;nsFrame(.033,{...IDLE,yaw:0,pitch:0,${I.all || ''}});0`) } };
  run(10, {}); run(12, {once: 'atk:1,'}); const a = [H.json('mapUp(G.ents.find(e=>e.id==2))'), C.json('mapUp(G.me)')], p0 = C.json('G.me.pos'), h0 = H.json('G.ents.find(e=>e.id==2).pos'); run(40, {all: 'mz:1,mx:0,fw:1,sd:0,'}); const p1 = C.json('G.me.pos'), h1 = H.json('G.ents.find(e=>e.id==2).pos'), v = [[p0, p1], [h0, h1]].map(([a, b]) => Math.hypot(a[0] - b[0], a[2] - b[2]) / 1.32);
  run(14, {all: 'mz:1,mx:0,fw:1,sd:0,run:1,'}); const c = [H.json('mapUp(G.ents.find(e=>e.id==2))'), C.json('mapUp(G.me)')];
  ok(a[0] && a[1] && !c[0] && !c[1], `a guest opens it and running folds it, on both pages (${a}, ${c})`); ok(Math.abs(v[0] - v[1]) < .25 && v[1] < 1.5, `and walks behind it on their own page as on the host's (${v.map(x => x.toFixed(2))} m/s)`) }
/* somebody the machine plays carries one like anything else and lets go of it to fight */
r = J(`const h=hunters().find(h=>h!==G.me);h.tool={id:77005,k:'map'};h.ai=mkAI?{}:{};refreshHold(h);attack(h,{});const k=h.tool;h.ai=null;return {k:k&&k.k,open:mapUp(h)}`.replace('mkAI?{}:{}', '{}')); ok(!r.k && !r.open, 'an AI teammate never stands there reading');
/* in the woods */
r = J(`const P=[...REGL.filter(r=>r.S).map(r=>[r.x,r.z,r.t]),...PROPS.filter(p=>/^(car|carFlip|pickup)$/.test(p.k)).map(p=>[p.x,p.z,p.k])],N=i=>P.map(q=>[hypot(q[0]-i.p[0],q[1]-i.p[2]),q[2]]).sort((a,b)=>a[0]-b[0])[0],L=G0M.map(N);
  const o={...G.setup.opt,loot:2},K=ITEMS,none=()=>{ITEMS=K.filter(i=>i.k!='map'&&i.id<LOOT_ID)},cnt=(ng,x={})=>{none();lootItems({...o,ng,...x});const n=ITEMS.filter(i=>i.k=='map').length;return n},rest=x=>{none();lootItems({...o,...x});return JSON.stringify(ITEMS.filter(i=>i.k!='map').map(i=>[i.k,i.p]))};
  const a=[0,1,2,3,4].map(v=>cnt(v)),off=cnt(4,{items:{map:false}}),old=cnt(4,{loot:1}),same=rest({ng:2})==rest({ng:2,items:{map:false}});ITEMS=K;return {n:L.length,D:L.map(q=>q[0].toFixed(1)+' '+q[1]).join(),far:Math.max(0,...L.map(q=>q[0])),a,off,old,same}`); ok(r.n >= 1 && r.n < 30 && r.far < 12.5, `${r.n} of them in these woods, all at a place: ${r.D}`);
ok(r.a[0] == 0 && r.a.every((v, i) => !i || v >= r.a[i - 1]) && r.a[4] > r.a[1], `more of them the more gear there is, none at None (${r.a})`); ok(!r.off && !r.old && r.same, 'none if the host leaves them out or runs an older night, and nothing else lies elsewhere for it');
r = J(`G.me.ap={...G.me.ap,st:START_KIT.indexOf('map')};const k=o=>{giveStartKit(G.me,o);return G.me.tool&&G.me.tool.k};return [k({}),k({items:{map:false}}),APN.st.length==START_KIT.length,APN.st[START_KIT.indexOf('map')]]`); ok(r[0] == 'map' && r[1] != 'map' && r[2] && /map/i.test(r[3]), 'you can set out with it, unless the host leaves it out');
/* one sheet, two uses; and in play nobody is on it */
const src = f => readFileSync(new URL('../src/js/' + f, import.meta.url), 'utf8'), m = src('36d-map-item.js'), n = src('92b-night-map.js'), k = src('36c-ink-map.js');
ok(/inkSheetGen\(/.test(m) && /inkSheetGen\(/.test(n) && !/inkGen\(/.test(m + n), 'the map you carry and the map at the end are drawn by one function'); const body = k.slice(k.indexOf('function* inkGen'));
ok(!/G\.(ents|me|items|blood)|hunters\(|monsters\(/.test(body) && !/inkStain|nmWays/.test(m), 'nothing on it knows where anybody is');
r = J(`return Object.keys(MODES).map(m=>[m,(MAP_NOTE[m]||[]).length&&MAP_NOTE[m].every(l=>l.length<11&&[...l].every(c=>c==' '||INK_ABC[c]))])`); ok(r.every(x => x[1]), 'every kind of night has its few words in the corner');
await g.close(); console.log(bad ? bad + ' failed' : 'the map you carry: ok'); process.exit(bad || process.exitCode ? 1 : 0);
