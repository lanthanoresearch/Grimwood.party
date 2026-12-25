// What you can do with somebody, shown at them (src/js/52v-at-person.js), in Node.
//   1. Each action offers its line: the key (keyboard, controller, touch), Hold or Tap, two or three words, no name in it,
//      and nothing of it at the bottom of the screen. The ring fills while the key is held.
//   2. Follow / Unfollow / a yes / a no: a nod or a shake of the head and a voice, no words on the screen
//      unless 'See where sounds come from' is on.
//   3. A hand gets somebody who was knocked down up sooner, and only while it is held.
//   4. A monster gets nothing; the switch turns it off, being asked for a thing still shows.
// Usage: node scripts/test-at-person.mjs [verbose]
import {bootNode} from './lib-node-game.mjs';
const verbose = process.argv.includes('verbose'); let bad = 0;
const ok = (c, s) => { if (!c) bad++; if (!c || verbose) console.log(c ? '  ok  ' : '  BAD ', s) };
const g = await bootNode({role: 'h', seed: 11}), J = JSON.stringify;
g.logic = async n => { await g.E(`for(let i=0;i<${n};i++){__aim();T0+=1/30;logic(1/30)}0`) };
await g.E(`(()=>{const me=G.me,A=hunters().filter(h=>h!==me);window.__o=A[0];window.__p=A[1];A.forEach((h,i)=>{h.name=['Zebulon','Quentin','Xanthe','Wilfred','Ottoline','Barnaby'][i]||'Yorick'+i});
  window.__sfx=[];window.__S=[];const s0=sfx;sfx=(n,...a)=>{__S.push(n);return s0(n,...a)};
  for(const m of monsters()){m.ai=null;m.pos=[me.pos[0]+190,0,me.pos[2]+60];m.pos[1]=terrainH(m.pos[0],m.pos[2])}
  A.forEach((h,i)=>{if(h!==__o){h.pos=[me.pos[0]-90-i*4,0,me.pos[2]-60];h.pos[1]=terrainH(h.pos[0],h.pos[2])}h.lt=h.tool=null;h.belt=0;h.sleeve=0});
  window.__put=(d)=>{const f=dirOf(IN.yaw);__o.pos=madd(me.pos,f,d);__o.pos[1]=terrainH(__o.pos[0],__o.pos[2]);__o.yaw=__o.look=IN.yaw+PI;__o.vel=[0,0,0];G.items=G.items.filter(i=>dist2(i.p,me.pos)>5)};
  me.lt=me.tool=null;me.belt=me.sleeve=0;me.pk={};IN.yaw=me.look=me.yaw;IN.pitch=-.1;S.pick=true;
  /* the lines as they stand there: 'Hold E Follow' */
  window.__L=()=>{const x=me.use||me.act?null:interact(me);const l=atLines(me,x);return l?{who:l.who.id===__o.id||l.who.id===(window.__d&&__d.id),at:l.at,rows:l.rows.map(r=>{const k=atKey(r);return (k.touch?'['+k.s+'] ':(r.hold?'Hold ':'')+k.s+' ')+r.t}),k:l.rows[0].k}:null};
  window.__dev=d=>{DEV=d=='touch'?'touch':d;TOUCH=d=='touch'};return 0})()`);
const lines = async (s, want, tail = '') => {
  const all = {}; for (const d of ['kb', 'pad', 'touch']) { await g.E(`__dev('${d}')`); all[d] = await g.E('__L()') } await g.E(`__dev('kb')`);
  const t = d => all[d] ? all[d].rows : []; ok(all.kb && all.kb.who && J(t('kb')) == J(want), `${s}: ${J(t('kb'))}`);
  ok(want.every((w, i) => (t('pad')[i] || '').endsWith(w.replace(/^(Hold |Tap )?\S+ /, '')) && !/undefined|\?/.test(t('pad')[i])), `${s}, controller: ${J(t('pad'))}`);
  ok(t('touch').length && t('touch').every(l => /^\[(Hold|Drop|)\] /.test(l) && !/\bTap\b/i.test(l) && (!/follow/i.test(l) || /^\[\] (Follow|Unfollow)$/.test(l))), `${s}, touch: ${J(t('touch'))}`);
  ok(!/Zebulon|Quentin|Xanthe|Wilfred|Ottoline|Barnaby|Yorick/.test(J(all)), `${s}: no name in it`); return all.kb;
};
/* 1 */
await g.E('__put(1.6);__o.ai.lg={};0'); await g.logic(2); await g.E('__put(1.6);0');
await lines('beside an AI teammate', ['Hold E Follow']);
await g.E(`IN.d.act=1;__S.length=0;ASKUI.msg=null;0`); await g.logic(14); await g.E('IN.d.act=0;0'); await g.logic(4);
ok(await g.E('__o.fw===G.me.id'), 'they follow'); ok(await g.E(`!!__o.nod&&__o.nod.k=='yes'&&__S.includes('yes')`), 'answered with a nod and a voice: ' + J(await g.E('[__o.nod,__S]')));
ok(await g.E('!ASKUI.msg||ASKUI.msg.until<T0||ASKUI.msg.id!==__o.id'), 'and no words on the screen');
const nod = await g.E(`(()=>{let m=0;const t=__o.nod.t;const T=G.t;for(let i=0;i<40;i++){G.t=t+i/30;const q=nodOf({nod:{k:'yes',t}});m=max(m,abs(q[0]))}G.t=T;return m})()`); ok(nod > .1 && nod < .4, 'the head goes down ' + (nod * 57.3).toFixed(0) + ' degrees');
await g.E('__put(1.6);0'); await lines('beside your follower', ['Hold E Unfollow']);
await g.E(`__o.lt={id:777,k:'flash',lit:1};refreshHold(__o);__o.fw=null;0`); await lines('they carry a flashlight', ['Hold E Follow', 'E Ask for the flashlight']);
await g.E('__put(1.5);IN.d.act=1;0'); await g.logic(5); let k = await g.E('__L()'); ok(k && k.k > .1 && k.k < 1 && k.rows.length == 1, 'the ring fills while it is held: ' + J(k)); await g.logic(8); await g.E('IN.d.act=0;0'); await g.logic(12);
ok(await g.E('__o.fw===G.me.id&&!__o.ask'), 'held: they follow, and nothing was asked for'); await g.E('letGo(__o,0);__o.fw=null;__put(1.5);IN.d.act=1;0'); await g.logic(3); await g.E('IN.d.act=0;0'); await g.logic(2);
ok(await g.E('!!(__o.ask&&__o.ask.by===G.me.id)&&!__o.fw'), 'a short press: asked for the light they carry');
/* asking with a key of its own (80b-jobs): the words name it, and the short press on the shared key is no question any more */
await g.E(`G.me.asking=null;__o.ask=null;__o.fw=null;G.me.use=null;jobSplit('ask');setBind('kb','ask',0,'KeyO');__put(1.5);0`);
{ const a = await g.E('__L()'); ok(a && J(a.rows) == J(['Hold E Follow', 'O Ask for the flashlight']), 'asking on O: ' + J(a && a.rows)) }
await g.logic(12); await g.E('__put(1.5);IN.jd=null;actDown(1);0'); await g.logic(3); await g.E('actUp();0'); await g.logic(2); ok(await g.E('__o.fw===G.me.id&&!__o.ask'), 'a short press on E: they follow'); await g.E(`__o.fw=null;__put(1.5);jobOn('ask');0`); await g.logic(24); await g.E(`jobOff('ask');0`); ok(await g.E('!!(__o.ask&&__o.ask.by===G.me.id)&&!__o.fw'), 'O asks');
await g.E(`jobMerge('ask');setBind('kb','ask',0,null);IN.jd=null;G.me.asking=null;__o.ask=null;G.me.use=null;__put(1.5);askStart(G.me,__o,'lt');__S.length=0;ASKUI.msg=null;askEnd(__o,0);0`); await g.logic(1);
ok(await g.E(`__o.nod&&__o.nod.k=='no'&&__S.includes('no')`), 'a no: a shake of the head and a voice'); ok(await g.E('!ASKUI.msg||ASKUI.msg.id!==__o.id||ASKUI.msg.until<T0'), 'no words');
await g.E(`S.hear=true;askStart(G.me,__o,'lt');askEnd(__o,0);0`); await g.logic(1); ok(await g.E(`ASKUI.msg&&ASKUI.msg.line=='I need that.'`), 'with the sounds shown: the words too'); await g.E('S.hear=false;ASKUI.msg=null;0');
const own = h => g.E(`(()=>{S.hear=${h};ASKUI.msg=null;teamFx({type:'team',id:__o.id,to:0,k:'scout',n:1});const m=ASKUI.msg;S.hear=false;ASKUI.msg=null;return m&&m.line})()`);
ok(await own(false) == null && await own(true) == "Let's keep moving.", 'what they say themselves: written only with the sounds shown');
await g.E(`G.me.lt={id:778,k:'torch',lit:1,fuel:200};refreshHold(G.me);__o.lt=null;refreshHold(__o);__put(1.5);askStart(__o,G.me,'lt');0`); await lines('asked for your torch', ['E Give your torch', 'G Keep it']);
await g.E('S.pick=false;0'); ok(await g.E('!!atLines(G.me,null)'), 'being asked shows with the prompts off'); await g.E('S.pick=true;askEnd(G.me,0);0'); await g.logic(1);
await g.E(`__o.fw=null;__o.wound=[.8,0,0,0];__o.limb[0]=1;G.me.belt=1;__put(1.4);0`); await lines('bleeding, and you have a belt', ['Hold E Tie off the wound']);
await g.E(`G.me.pk={med:1};0`); await lines('bleeding, and you have a first-aid kit', ['Hold E Bandage them']);
await g.E(`IN.d.act=1;0`); await g.logic(10); k = await g.E('__L()'); ok(k && k.rows[0].includes('Bandage them') && k.k > .02, 'while you do it: ' + J(k)); await g.E('IN.d.act=0;0'); await g.logic(30);
await g.E(`__o.wound=[0,0,0,0];__o.limb[0]=0;G.me.pk={};G.me.belt=0;0`);
/* 3: knocked down, with and without a hand */
const down = async help => {
  await g.E(`__seed(5);IN.d={};__o.ai=__o.ai||null;__put(1.2);downStart0()`);
  let t = 0, seen = null, t0 = null; for (; t < 400; t++) { await g.E(`if(__o.state=='down'){const p=tagBodyPos(__o);IN.yaw=atan2(p[0]-G.me.pos[0],p[2]-G.me.pos[2]);const f=dirOf(IN.yaw);if(dist2(p,G.me.pos)>1.3||${t}==0){G.me.pos=[p[0]-f[0]*.9,0,p[2]-f[2]*.9];G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2])}}0`); await g.logic(1);
    if (!seen && (await g.E(`(interact(G.me)||{}).a`)) == 'help') { seen = 1; if (help) await lines('knocked down', ['Hold E Help up']); if (help) await g.E('IN.d.act=1;0') }
    /* (each fall ends its own way: from where they start to get up, both begin alike) */
    if (t0 == null && await g.E(`__o.state=='down'&&__o.lie!=null&&__o.gwait<=.05`)) { t0 = t; await g.E(`window.__lie=window.__lie||__o.lie;__o.lie=__lie;__o.dz=.4;__o.gp=0;__o.gtry=0;__o.gmk=-1;__seed(9);0`) }
    if (await g.E(`__o.state!='down'`)) break } await g.E('IN.d.act=0;0'); await g.logic(5); return {t: t - (t0 || 0), seen, by: await g.E('__o.helpBy')};
};
await g.E(`window.downStart0=()=>{const h=__o;h.life=100;h.dz=.8;h.stun=0;setState(h,'ok');fall(h,'');return h.state}`);
const st = await g.E('downStart0()'); if (st != 'down') ok(false, 'could not knock them down: ' + st);
else { const a = await down(false); await g.logic(30); const b = await down(true); ok(a.seen && b.seen, 'a hand is offered'); ok(b.t < a.t, `up after ${(b.t / 30).toFixed(1)} s with a hand, ${(a.t / 30).toFixed(1)} s without`); ok(b.by == null, 'the hand is let go') }
/* the dead: look, then tell */
await g.E(`window.__d=__o;__put(1.1);killH(__o,'neck',1);0`); await g.logic(60); await g.E(`G.items=G.items.filter(i=>dist2(i.p,G.me.pos)>5);const p=tagBodyPos(__d);IN.yaw=atan2(p[0]-G.me.pos[0],p[2]-G.me.pos[2]);IN.pitch=-.8;0`); await g.logic(5);
await lines('somebody dead', ['Hold E Look at the tag']); await g.E('IN.d.act=1;0'); await g.logic(45); await g.E('IN.d.act=0;0'); await g.logic(5); await lines('having read it', ['E Tell the others']);
/* 4 */
ok(await g.E(`(()=>{const m=monsters()[0];return atLines(m,{a:'team',tm:__p})===null&&!helpFor(m)})()`), 'a monster gets nothing');
console.log(bad ? `at a person: ${bad} BAD` : 'at a person ok'); await g.close(); process.exit(bad ? 1 : 0);
