// More to fight with (40d-arms): the hunting knife, the bat, the machete and the spear, next to what was there before.
// To start with, in the hand, thrown, into a tree, and in an AI's hands. Node only. Usage: node scripts/test-arms.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++ };
const S = nodeSim({seed: 'ARMS', land: 1, ai: 1}), E = S.ev, J = S.json, NEW = ['knife', 'bat', 'machete', 'spear'], ALL = [...NEW, 'stick', 'bar', 'fork', 'axe'];
E(`RISK.k=0;window.__set=(k,D)=>{const h=G.me,m=monsters()[0];if(!window.__p){for(let i=0;i<500&&!window.__p;i++){const a=i*2.4,r=20+i*.6,q=[Math.sin(a)*r,0,Math.cos(a)*r];q[1]=terrainH(q[0],q[2]);let ok=maskAt(q[0],q[2],2)<.2&&maskAt(q[0],q[2],0)<.2;solids(q[0],q[2],12,c=>{for(const t of c.trees||[])if(Math.hypot(t.x-q[0],t.z-q[2])<11)ok=0;for(const r of c.rocks)if(Math.hypot(r.x-q[0],r.z-q[2])<11)ok=0});for(let s=2;s<10;s+=2)if(Math.abs(terrainH(q[0],q[2]+s)-q[1])>.5)ok=0;if(ok)window.__p=q}}
 h.pos=[...__p];h.yaw=h.look=0;h.pitch=0;h.vel=[0,0,0];h.ground=true;h.wound=[0,0,0,0];h.life=100;h.en=100;h.act=h.use=h.anim=null;h.cd=0;h.stum=0;h.state='ok';h.lt=null;h.usedE=0;G.items.length=0;h.tool=k?{id:9e5+(window.__n=(window.__n||0)+1),k}:null;refreshHold(h);
 m.ai=null;m.pos=[__p[0],0,__p[2]+D];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.yaw=m.look=Math.PI;m.life=m.maxLife=5000;m.pain=0;m.state='ok';m.anim=null;return[h,m]};
window.__hold=(I,t,f)=>{const h=G.me,n=Math.round(t*30);for(let i=0;i<n;i++){simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,pitch:h.pitch,...(typeof I=='function'?I(i):I)}});if(f&&f(i))return i}return n};0`);

console.log('To start with');
for (const k of NEW) check(J(`(()=>{const e=G.me,a=START_KIT.indexOf('${k}');if(a<0)return null;const w=e.ap;e.tool=e.lt=null;e.ap=wornAp(cleanAp({...AP0,st:a}));const kept=e.ap.st==a;giveStartKit(e);const t=e.tool;e.ap=w;return kept&&t&&t.k})()`) == k, `you can start with: ${k}, and are given it`);
check(J(`START_KIT.length==APN.st.length&&START_KIT[15]=='map'&&START_KIT[16]=='rifle'`), 'as many names as things to start with, and the map on the belt');
check(J(`${JSON.stringify(NEW)}.every(k=>NAMES[k]&&WPN[k]&&THROWD[k]&&MON_MELEE[k]&&MON_THROW[k]&&ROD[k]&&CARRY[k]&&GRIPS[k]&&SWLEN[k])`), 'each has its numbers everywhere');

/* every point of each shape is a real one: a single bad number and that part is not drawn (the bat's wood was missing) */
for (const [n, f] of [['knife', 'knifeMesh'], ['machete', 'macheteMesh'], ['spear', 'spearMesh'], ['bat', 'batMesh']]) { const r = J(`(()=>{const m=${f}();let bad=0,z0=9,z1=-9;for(let i=0;i<m.v.length;i++)if(!isFinite(m.v[i]))bad++;for(let i=2;i<m.v.length;i+=12){z0=Math.min(z0,m.v[i]);z1=Math.max(z1,m.v[i])}return{bad,len:z1-z0}})()`); check(!r.bad && r.len > .2, `the ${n} is whole (${(r.len * 100).toFixed(0)} cm)`) }
{ const r = J(`(()=>{const m=new Mesh();lmgBody(m);lmgBolt(m);lmgRotor(m,MGAXIS);let bad=0;for(const x of m.v)if(!isFinite(x))bad++;return{bad,tri:m.i.length/3}})()`); check(!r.bad, `the Gatling gun is whole (${r.tri} triangles)`) }

console.log('In the hand, against the creature');
const hit = {}; for (const k of ALL) hit[k] = J(`(()=>{const [h,m]=__set('${k}',1.7);let first=0;reseed(1);__hold(i=>({hit:i%2==0?1:0,atk:i%2==0?1:0,lmb:i%2==0?1:0}),4,()=>{if(!first&&m.life<5000)first=5000-m.life});return{one:first,dps:(5000-m.life)/4}})()`);
for (const k of ALL) console.log(`  ${k.padEnd(8)} one blow ${hit[k].one.toFixed(1)}, a second ${hit[k].dps.toFixed(1)}`);
for (const k of NEW) check(hit[k].one > 3, `${k}: it hurts`);
check(NEW.every(k => hit[k].one <= hit.axe.one + .01), 'no blow is worse than the axe\'s'); check(NEW.every(k => hit[k].dps <= hit.axe.dps * 1.25), 'and none does much more in the same time');

console.log('Thrown');
E(`__set(null,60);__hold({},1);0`);
const thr = {}; for (const k of ALL) thr[k] = J(`(()=>{const [h,m]=__set('${k}',5);h.pitch=.05;__hold(i=>({thr:i==2?1:0}),2);return{d:5000-m.life,gone:!h.tool,lies:G.items.length}})()`);
for (const k of ALL) console.log(`  ${k.padEnd(8)} ${thr[k].d.toFixed(1)}${thr[k].gone ? '' : ' (not thrown)'}`);
check(NEW.every(k => thr[k].gone && thr[k].lies == 1), 'each can be thrown and then lies there to take'); check(NEW.every(k => thr[k].d > 3), 'each hurts where it lands'); check(NEW.every(k => thr[k].d <= thr.spear.d + .01), 'the spear flies best');

console.log('Lying on the ground');
for (const k of NEW) { const r = J(`(()=>{const [h]=__set('${k}',60);dropItem(h,'tool');__hold({},4);const i=G.items[0];const y=i.p[1]-terrainH(i.p[0],i.p[2]);const x=interact(h);return{y,fly:i.fly||0,flat:Math.abs(i.d[1]),say:x&&x.s}})()`); check(!r.fly && r.y > -.03 && r.y < .12 && r.flat < .35, `${k}: comes to rest on the ground, flat (${(r.y * 100).toFixed(1)} cm)`); check(/^Pick up /.test(r.say || ''), `${k}: "${r.say}"`) }

console.log('In an AI\'s hands');
{ const {nodeNight} = await import('./lib-node-sim.mjs'), N = nodeNight({role: 'h', pre: 'SET.max=3;SET.mon=1', seed: 'ARMS2'}); N.run(2);
  for (const k of NEW) {
    /* it has made up its mind to fight; the creature stands before it, awake but held where it is */
    N.E(`{const o=hunters().find(x=>x!==G.me),m=monsters()[0];window.__o=o;window.__m=m;for(const h of hunters())if(h!==o){h.pos=[o.pos[0]+70,0,o.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.ai=null}o.state='ok';o.life=100;o.wound=[0,0,0,0];o.lt=null;o.act=o.use=o.anim=null;o.tool={id:9e5+77,k:'${k}'};refreshHold(o);m.ai=null;m.life=m.maxLife=5000;window.__q=[o.pos[0]+3,0,o.pos[2]];__q[1]=terrainH(__q[0],__q[2]);0}`);
    let hit = 0; for (let i = 0; i < 40 && !hit; i++) { N.E(`__m.pos=[...__q];__m.vel=[0,0,0];__m.state='ok';__o.life=100;if(__o.ai){__o.ai.fightOn=1;__o.ai.fear=0}0`); N.run(.2); hit = N.E('5000-__m.life') }
    check(hit > 3 && N.E('__o.tool&&__o.tool.k') == k, `${k}: strikes the creature with it (${(+hit).toFixed(1)})`);
  } }
console.log(fails ? `${fails} FAILED` : 'all ok'); process.exit(fails ? 1 : 0);
