// Ask a teammate for their flashlight (AI decides), then be asked yourself and hand yours over.
// Usage: node scripts/test-ask.mjs [out=dir]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await boot({out: arg('out', '.shots-gp/ask'), w: 560, h: 400});
await g.E(`window.__NOPOST=1;0`);
/* a teammate with a flashlight right in front of me; I have nothing */
await g.E(`(()=>{const me=G.me,o=G.ents.find(q=>q.ai&&!q.mon);window.__o=o;me.lt=null;me.tool=null;refreshHold(me);o.lt={id:777,k:'flash',lit:1};refreshHold(o);
 const f=dirOf(me.yaw);o.pos=madd(me.pos,f,1.3);o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.yaw=me.yaw+PI;me.look=me.yaw;IN.yaw=me.yaw;IN.pitch=-.05;
 o.ai.loyal=1;G.ents.forEach(q=>{if(q!==me&&q!==o&&!q.mon){q.pos=[q.pos[0]+50,0,q.pos[2]+50];q.pos[1]=terrainH(q.pos[0],q.pos[2])}});return 0})()`);
await g.logic(10);
const st = () => g.E(`const me=G.me,o=__o;JSON.stringify({x:interact(me)&&interact(me).s,use:me.use&&me.use.k,asking:me.asking,ask:o.ask&&o.ask.t.toFixed(2),meLt:me.lt&&me.lt.k,oLt:o.lt&&o.lt.k,act:[me.act&&me.act.k,o.act&&o.act.k]})`);
await g.E(`window.__L=[];const f0=fxHook;fxHook=e=>{if(e.type=='ask'||e.type=='askr')__L.push(JSON.stringify(e)+G.t.toFixed(2));f0(e)};0`);
console.log('before', await st());
await g.E(`CAMV.force=null;S.fp=false;0`);
await g.tick(2); await g.shot('a0-hint');
await g.E(`IN.d.act=1;0`);
for (let i = 0; i < 6; i++) { await g.logic(6); console.log('hold', await st()) }
await g.E(`IN.d.act=0;0`);
for (let i = 0; i < 8; i++) { await g.logic(6); console.log('after', await st()); if (i == 1) { await g.tick(1); await g.shot('a1-give') } }
await g.tick(2); await g.shot('a2-done');
/* now the teammate asks me for it */
await g.E(`askStart(__o,G.me,'lt');0`);
await g.logic(3); await g.tick(1); await g.shot('a3-asked');
console.log('asked', await g.E(`JSON.stringify(G.me.ask)`), await g.E(`document.getElementById('askh').innerHTML`));
await g.E(`IN.d.act=1;0`); await g.logic(2); await g.E(`IN.d.act=0;0`); await g.logic(30);
console.log('gave', await st());
console.log(await g.E('__L.join()'));
await g.close();
