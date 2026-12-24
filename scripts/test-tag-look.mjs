// Who was it? Looking at the tag of the dead (src/js/52t-tag-look.js), in Node.
//   1. Somebody dies: nothing that is said, noted or listed gives their name or that they are dead to the living.
//   2. Close to the body, holding Use reads the tag (host, event 'tag'); one press after it tells the others ('found').
//      Something on the ground that is looked at more directly still comes first. A living person has no such thing.
//   3. AI people who come upon a body go to it, look and tell; one goes, once.
//   4. A monster is offered nothing and told nothing.
// Usage: node scripts/test-tag-look.mjs [verbose]
import {bootNode} from './lib-node-game.mjs';
const verbose = process.argv.includes('verbose'); let bad = 0;
const ok = (c, s) => { if (!c) bad++; if (!c || verbose) console.log(c ? '  ok  ' : '  BAD ', s) };
const g = await bootNode({role: 'h', seed: 11});
/* (in third person one looks where the camera looks: behind them, along IN.yaw and IN.pitch) */
g.logic = async n => { await g.E(`for(let i=0;i<${n};i++){__aim();T0+=1/30;logic(1/30)}0`) };
await g.E(`window.__EV=[];window.__SAID=[];{const f=fxHook;fxHook=e=>{if(e.type=='tag'||e.type=='found')__EV.push({...e,t:G.t});f(e)};
  const s=say,t=toast,c=chatAdd,m=modeNote;say=(...a)=>{__SAID.push(a[0]);return s(...a)};toast=(...a)=>{__SAID.push(a[0]);return t(...a)}}0`).catch(async () => {
  /* (say or toast is a const here: only the events are watched) */
  await g.E(`{const f=fxHook;fxHook=e=>{if(e.type=='tag'||e.type=='found')__EV.push({...e,t:G.t});f(e)}}0`); console.log('  (say not watched)') });
/* the monster far away and asleep, everybody else out of the way; Sam next to me */
await g.E(`(()=>{const me=G.me,A=hunters().filter(h=>h!==me);window.__sam=A[0];window.__bo=A[1];__sam.name='Samantha Q';__bo.name='Bo';
  for(const m of monsters()){m.ai=null;m.pos=[me.pos[0]+190,0,me.pos[2]+60];m.pos[1]=terrainH(m.pos[0],m.pos[2])}
  A.forEach((h,i)=>{h.pos=[me.pos[0]-60-i*4,0,me.pos[2]-50];h.pos[1]=terrainH(h.pos[0],h.pos[2])});
  __sam.pos=[me.pos[0]+1.1,me.pos[1],me.pos[2]+.2];__sam.pos[1]=terrainH(__sam.pos[0],__sam.pos[2]);__sam.lt=__sam.tool=null;IN.yaw=atan2(1.1,.2);IN.pitch=-.6;return 0})()`);
await g.logic(5);
ok(await g.E(`!tagFor(G.me)`), 'nobody living has a tag to look at');
await g.E(`G.items=G.items.filter(i=>dist2(i.p,G.me.pos)>4);killH(__sam,'neck',1);__sam.deadAt=G.t;0`); await g.logic(60);
const near = await g.E(`(()=>{const p=__sam.rig.w.che;IN.yaw=atan2(p[0]-G.me.pos[0],p[2]-G.me.pos[2]);IN.pitch=-.9;return dist2(p,G.me.pos)})()`); await g.logic(20);
const said = await g.E('__SAID'); ok(![...said].some(s => /Samantha/.test(s)), 'no line names the dead: ' + JSON.stringify([...said]));
ok(await g.E(`(()=>{const p=G.ents.indexOf(__sam)>=0&&aiProf(__sam.id,aiGame());return !p||p.fate=='Somewhere out there'&&p.ok})()`), 'the profile of an AI player does not say they are dead');
ok(await g.E(`aiPeople().some(p=>p.ai==__sam.id)==aiPeople().some(p=>p.ai==__bo.id)`), 'the list of who is here is the same for the living and the dead');
ok(!/watch/.test(await g.E(`backTxt(__sam)`)), 'coming back says nothing of being dead');
let x = await g.E(`(()=>{const x=interact(G.me);return x&&{a:x.a,s:x.s,b:x.b&&x.b.id==__sam.id}})()`);
ok(x && x.a == 'tag' && x.b, `at the body (${near.toFixed(1)} m): ${JSON.stringify(x)}`);
/* a thing lying right where one looks */
x = await g.E(`(()=>{const f=dirOf(G.me.look),i={id:9e6,k:'flash',p:[G.me.pos[0]-f[0]*0+f[0]*.9,0,G.me.pos[2]+f[2]*.9],d:[1,0,0]};i.p[1]=terrainH(i.p[0],i.p[2])+.05;G.items.push(i);const q=G.me.pitch,y=G.me.look;const e0=[G.me.pos[0],G.me.pos[1]+1.6,G.me.pos[2]],v=sub(i.p,e0);G.me.pitch=atan2(v[1],hypot(v[0],v[2]));const a=interact(G.me);G.me.pitch=q;G.items.pop();return a&&a.a})()`);
ok(x == 'take' || x == 'tag', 'an item beside a body: ' + x);
await g.E('IN.d={act:1};0'); await g.logic(20);
ok(await g.E(`G.me.use&&G.me.use.k=='tag'&&!!G.me.useP`), 'the hand goes to the tag');
/* the page of a guest: what the host sends is enough to lift the right tag, and after 'tag' the guest may tell */
ok(await g.E(`(()=>{const me=G.me,keep=me.use,f=me.fnd,o=JSON.parse(JSON.stringify(packEnt(me)));G.host=false;me.use=null;unpack(o);const a=!!me.use&&me.use.k=='tag'&&me.use.b==__sam.id;TAG.look=null;tagLookTick();const l=!!TAG.look&&TAG.look.id==__sam.id;
  tagFx({type:'tag',a:me.id,b:__sam.id});me.use=null;const t=(interact(me)||{}).a;me.fnd=f;me.use=keep;TAG.look=null;G.host=true;return [a,l,t].join()})()`) == 'true,true,tell', 'an online guest sees the same');
await g.logic(40);
let ev = await g.E('__EV'); ok(ev.length == 1 && ev[0].type == 'tag', 'held: read once (' + ev.length + ')');
await g.E('IN.d={};0'); await g.logic(5);
ok(await g.E(`(interact(G.me)||{}).a`) == 'tell', 'then: tell the others');
ok(!(await g.E('__bo.tagK||__sam.tagK[__bo.id]')), 'the others do not know yet');
await g.E('IN.d={act:1};0'); await g.logic(3); await g.E('IN.d={};0'); await g.logic(3);
ev = await g.E('__EV'); ok(ev.length == 2 && ev[1].type == 'found' && ev[1].b === ev[0].b, 'one press: told');
ok(await g.E('!!__sam.tagK[__bo.id]'), 'now they know'); ok(await g.E(`(interact(G.me)||{}).a`) != 'tell', 'not twice');

/* 3 */
await g.E(`(()=>{__EV.length=0;const me=G.me,A=hunters().filter(h=>h!==me&&alive(h));window.__v=A[0];window.__a=A.slice(1,4);const c=[me.pos[0]+45,0,me.pos[2]-20];
  A.forEach((h,i)=>{h.fw=null;h.ai.threat=null;h.pos=[c[0]+i*3-4,0,c[2]+(i%2)*3];h.pos[1]=terrainH(h.pos[0],h.pos[2])});
  G.items=G.items.filter(i=>dist2(i.p,c)>14);return 0})()`); await g.logic(10); await g.E(`killH(__v,'neck',1);0`);
let t = 0; for (; t < 60; t++) { await g.logic(30); if ((await g.E('__EV')).some(e => e.type == 'found')) break }
ev = await g.E('__EV'); ok(ev.some(e => e.type == 'tag') && ev.some(e => e.type == 'found'), `AI people look and tell (after ${t} s): ${JSON.stringify(ev.map(e => e.type))}`);
await g.logic(30 * 25); ev = await g.E('__EV'); ok(ev.filter(e => e.type == 'found').length == 1, 'once is enough: ' + ev.map(e => e.type).join());

/* 4 */
ok(await g.E(`(()=>{const m=monsters()[0],p=__v.rig.w.che;m.pos=[p[0]+.6,p[1],p[2]];const x=tagFor(m);const me=G.me;G.me=m;ASKUI.msg=null;tagFx({type:'found',a:me.id,b:__v.id});G.me=me;return !x&&!ASKUI.msg})()`), 'a monster is offered nothing and told nothing');
console.log(bad ? `tag look: ${bad} BAD` : 'tag look ok'); await g.close(); process.exit(bad ? 1 : 0);
