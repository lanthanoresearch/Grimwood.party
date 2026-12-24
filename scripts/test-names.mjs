// Names above heads (src/js/52u-names-above.js), in Node: the three settings, and everything that must hide a name.
//   Off (as the game ships): nothing. When you look: one name, the person looked at, within 12 m. Always: everyone in
//   view within 40 m. Not through a wall or a trunk, not in the dark, not over somebody hiding, dead, or a monster;
//   nothing at all for the monster. No two names over each other with 16 people in one spot.
// Usage: node scripts/test-names.mjs [verbose]
import {bootNode} from './lib-node-game.mjs';
const verbose = process.argv.includes('verbose'); let bad = 0;
const ok = (c, s) => { if (!c) bad++; if (!c || verbose) console.log(c ? '  ok  ' : '  BAD ', s) };
const g = await bootNode({role: 'h', seed: 11, pre: 'SET.fill=true;SET.max=17;SET.mon=1'});
/* a page of 1280 x 720 that measures names by their letters; the camera at the eyes; a clock of our own */
await g.E(`(()=>{innerWidth=1280;innerHeight=720;window.__now=1000;performance.now=()=>__now*1000;
  const mk=()=>{const e={style:{},textContent:'',cl:new Set(),classList:{toggle:(c,v)=>{v?e.cl.add(c):e.cl.delete(c)}},setAttribute(){},append(){},remove(){e.gone=1},get offsetWidth(){return e.textContent.length*parseFloat(e.style.fontSize||13)*.55},get offsetHeight(){return parseFloat(e.style.fontSize||13)*1.15}};return e};
  NAH.box=mk();const D=document;document=new Proxy({createElement:mk,getElementById:i=>i=='hud'?{hidden:false}:D.getElementById(i)},{get:(t,k)=>t[k]||D[k]});return 0})()`);
await g.E(`(()=>{const me=G.me;window.__o=hunters().filter(h=>h!==me);__o.forEach((h,i)=>{h.ai=null;h.ia=1;h.name='Person '+(i+1);h.lt=h.tool=null;h.pos=[me.pos[0]-150-i*3,0,me.pos[2]-90];h.pos[1]=terrainH(h.pos[0],h.pos[2])});
  for(const m of monsters()){m.ai=null;m.pos=[me.pos[0]+190,0,me.pos[2]+60];m.pos[1]=terrainH(m.pos[0],m.pos[2])}
  /* an open spot: no trunk or prop within the first stretch in one direction */
  let best=null;for(const r of REGL)if(rimDist(r.x,r.z)<-60)for(let a=0;a<6.28;a+=.4){const p=[r.x,0,r.z];p[1]=terrainH(p[0],p[2])+1.6;const q=[p[0]+sin(a)*30,0,p[2]+cos(a)*30];q[1]=terrainH(q[0],q[2])+1.6;if(!propHit([p[0],p[1]-1,p[2]],.4)&&los(p,q)&&(waterAt(q[0],q[2])==null)){let c=0;for(let d=1;d<30;d+=1.5)c+=senseCover([p[0]+sin(a)*d,p[1],p[2]+cos(a)*d],1.7);if(!best||c<best.c)best={p,a,c}}}
  window.__sp=best;me.pos=[best.p[0],best.p[1]-1.6,best.p[2]];IN.yaw=me.yaw=me.look=best.a;IN.pitch=0;
  window.__put=(h,d,s)=>{const f=dirOf(IN.yaw),r=[f[2],0,-f[0]];h.pos=add(madd(me.pos,f,d),mul(r,s||0));h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=IN.yaw+PI;h.vel=[0,0,0];SENSE.L.delete(h.id)};
  window.__cam=()=>{const Y=IN.yaw,D=[sin(Y),0,cos(Y)];CAMV.pos=add(me.pos,[0,1.62,0]);CAMV.D=D;CAMV.rt=norm(cross(D,[0,1,0]));CAMV.up=[0,1,0];CAMV.hy=.6;CAMV.hx=.6*16/9};
  window.__see=n=>{for(let i=0;i<(n||40);i++){__now+=1/30;frameNo++;__cam();namesHud()}return [...NAH.L.values()].filter(n=>n.a>.9).map(n=>n.el.textContent).sort()};return best.c})()`);
const see = (n) => g.E(`__see(${n || 40})`), J = JSON.stringify;
await g.logic(2);
await g.E(`__put(__o[0],5,0);0`); await g.logic(2); await g.E(`__o[0].lt={id:900,k:'flash',lit:1};0`);
if (verbose) console.log('  the spot', await g.E(`JSON.stringify({c:__sp.c,clear:nahClear(G.me,__o[0],add(G.me.pos,[0,1.62,0])),al:alive(__o[0])})`));
ok((await see()).length == 0, 'Off is how it ships: ' + J(await g.E('[S.heads,SET0.heads]')));
await g.E(`S.heads='look';0`); let r = await see(); ok(J(r) == '["Person 1"]', 'When you look, at 5 m: ' + J(r));
r = await g.E(`(()=>{const n=[...NAH.L.values()][0];return [parseFloat(n.el.style.fontSize),askProject(headAt(__o[0]))[1]-n.y,n.o]})()`); ok(r[0] >= 11 && r[0] <= 16 && r[1] > 5 && r[1] < 90, 'small, just over the head: ' + J(r));
await g.E(`__put(__o[0],5,4);0`); await g.logic(1); ok((await see()).length == 0, 'looked past: gone');
await g.E(`__put(__o[0],14.5,0);0`); await g.logic(1); ok((await see()).length == 0, 'When you look, at 14.5 m: nothing');
await g.E(`S.heads='always';__put(__o[1],24,3);__o[1].lt={id:901,k:'flash',lit:1};__put(__o[2],9,-3);__o[2].lt={id:902,k:'flash',lit:1};0`); await g.logic(1);
r = await see(); ok(r.length >= 2 && r.includes('Person 1') && r.includes('Person 3'), 'Always: everyone in view: ' + J(r));
r = await g.E(`(()=>{const z=q=>[...NAH.L.values()].find(n=>n.e===__o[q]);return [2,0,1].map(q=>z(q)&&parseFloat(z(q).el.style.fontSize))})()`); ok(r[0] >= r[1] && (r[2] == null || r[1] >= r[2]) && Math.min(...r.filter(Boolean)) >= 11, 'smaller further off, never too small: ' + J(r));
await g.E(`__put(__o[0],44,0);0`); await g.logic(1); ok(!(await see()).includes('Person 1'), 'Always, at 44 m: nothing');
/* what hides a name; Person 1 at 6 m with a light, in turn */
const at = async (js, s, want = false) => { await g.E(`__put(__o[0],6,0);__o[0].lt={id:900,k:'flash',lit:1};__o[0].crouch=0;__o[0].prone=0;SENSE.L.clear();0`); await g.logic(1); await g.E(js + ';0'); const r = await see(50); ok(r.includes('Person 1') == want, s + ': ' + J(r)) };
await at('0', 'a light in the hand, 6 m', true);
await at(`window.__w=los;los=(a,b)=>dist(a,b)<3`, 'a wall or a trunk between').catch(() => 0);
await g.E(`try{los=__w}catch(e){}0`).catch(() => 0);
await at(`__o[0].lt=null;window.__sl=senseLight;senseLight=()=>0`, 'pitch dark'); await g.E('senseLight=__sl;0');
await at(`__o[0].lt=null;senseLight=()=>.5`, 'without a light, in good moonlight', true);
await at(`__o[0].lt=null;__o[0].crouch=1;window.__sc=senseCover;senseCover=()=>.5`, 'low in the brush'); await g.E('senseCover=__sc;0');
await at(`__o[0].lt=null;senseCover=()=>.8`, 'deep in the brush'); await g.E('senseCover=__sc;senseLight=__sl;0');
await at(`window.__wx=wxSee;wxSee=()=>.02`, 'thick fog'); await g.E('wxSee=__wx;0');
await at(`G.me.nvg=0;paused=true`, 'paused'); await g.E('paused=false;0');
await at(`killH(__o[0],'neck',1)`, 'somebody dead');
/* the monster: no name on it, and none for it */
await g.E(`window.__m=monsters()[0];__put(__m,6,0);__m.name='The Thing';0`); r = await see(); ok(!r.some(s => /Thing/.test(s)), 'a monster has no name: ' + J(r));
await g.E(`window.__me=G.me;G.me=__m;0`); ok((await see()).length == 0 && await g.E('NAH.L.size') == 0, 'the monster sees none'); await g.E('G.me=__me;__put(__m,-150,0);0');
/* 16 people in one spot (copies of those who are there, each with a head of their own) */
await g.E(`(()=>{const A=__o.filter(alive);for(let i=A.length;i<16;i++){const h=Object.assign(Object.create(Object.getPrototypeOf(A[0])),A[i%A.length],{id:7000+i,name:'Person '+(i+20),_ht:null,own:null});G.ents.push(h);A.push(h)}
  window.__c=A;A.forEach((h,i)=>{__put(h,6+(i%4)*1.6+(i>>2)*.3,((i/4|0)-1.5)*1.25+(i%4)*.3);h.lt={id:910+i,k:'flash',lit:1};h.state='ok';h.rig={k:1,w:{hea:add(h.pos,[0,1.6,0])}}});return 0})()`); r = await see(80);
const B = await g.E(`[...NAH.L.values()].filter(n=>n.a>.5).map(n=>{const m=n.t.match(/-?[\\d.]+/g).map(Number);return [m[0]-n.w/2,m[1]-n.h,m[0]+n.w/2,m[1]]})`); let over = 0, out = 0;
B.forEach((a, i) => { if (a[0] < 0 || a[1] < 0 || a[2] > 1280 || a[3] > 720) out++; for (const b of B.slice(i + 1)) if (a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1) over++ });
ok(B.length >= 9 && !over && !out, `${await g.E('__c.length')} people in one spot: ${B.length} names, ${over} over each other, ${out} past the edge`);
/* what it costs a frame */
const t0 = process.cpuUsage(); await g.E(`for(let i=0;i<300;i++){__now+=1/60;frameNo++;__cam();namesHud()}0`); const ms = process.cpuUsage(t0).user / 3e5; ok(ms < 2, `${ms.toFixed(2)} ms a frame here`);
console.log(bad ? `names: ${bad} BAD` : 'names ok'); await g.close(); process.exit(bad ? 1 : 0);
