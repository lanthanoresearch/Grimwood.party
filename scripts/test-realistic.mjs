/* Owner message 383: realistic mode leaves nothing over the woods, in every state of a night; the monster keeps its display (239); the touch
   controls stay, without words; pausing shows it all; what you just took is said once and never piled up; things that light up do so on
   their own surface, only with their switch on. node scripts/build.mjs && node scripts/test-realistic.mjs [up|desk|mon] (about a minute) */
import {boot} from './lib-gp.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
/* everything on the page that can be seen, as a person would see it: words, pictures, boxes; not the picture of the woods itself */
const SEE = `[...document.body.querySelectorAll('*')].filter(x=>{
  if(x.closest('#c,script,style,#load')||x.closest('.scr')||['#touch','#hud','#nah'].includes('#'+x.id))return false;const r=x.getBoundingClientRect();if(r.width<2||r.height<2||r.right<1||r.bottom<1||r.left>innerWidth-1||r.top>innerHeight-1)return false;
  for(let p=x;p&&p!=document.body;p=p.parentElement){const s=getComputedStyle(p);if(s.display=='none'||s.visibility=='hidden'||+s.opacity<.03)return false}
  const own=[...x.childNodes].some(n=>n.nodeType==3&&n.textContent.trim()),s=getComputedStyle(x);return own||/^(svg|canvas|img|button)$/i.test(x.tagName)||s.backgroundImage!='none'||!/^rgba\\(0, 0, 0, 0\\)$/.test(s.backgroundColor)})`;
const top_ = `x=>{let p=x;while(p.parentElement&&!['hud','touch'].includes(p.parentElement.id)&&p.parentElement!=document.body)p=p.parentElement;return (p.dataset.k?'tb:'+p.dataset.k:p.id||p.className||p.tagName)}`;
async function run(name, o, f) {
  const g = await boot({out: '.shots-real', w: 960, h: 540, day: true, seed: 5, pre: 'S.realistic=true;', ...o}), E = g.E;
  const seen = async () => [...new Set(await E(`${SEE}.map(${top_})`))], words = () => E(`${SEE}.map(x=>[...x.childNodes].filter(n=>n.nodeType==3).map(n=>n.textContent.trim()).join('')).filter(Boolean)`);
  /* (nothing half faded in while it is looked at) */await E(`{const s=document.createElement('style');s.textContent='*{animation:none!important;transition:none!important}';document.head.append(s)}0`);
  try { await f({...g, seen, words, name}) } catch (e) { ok(0, name + ': ' + e.message.split('\n')[0]) }
  ok(!g.errs.length, name + ': no errors ' + (g.errs[0] || '')); await g.b?.close?.(); await g.close();
}
const SET_UP = `(()=>{const e=G.me;coach.on=0;$('how').hidden=true;for(const m of monsters())if(m!==e){m.ai=null;m.pos=[260,terrainH(260,0),0]}window.__o=G.ents.filter(h=>!h.mon&&h!==e);__o.forEach((h,i)=>{h.ai=null;h.pos=[150+i*4,0,0];h.pos[1]=terrainH(h.pos[0],0)});
  window.__near=h=>{const y=IN.yaw;h.pos=[e.pos[0]+sin(y)*1.5,0,e.pos[2]+cos(y)*1.5];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=y+PI};
  window.__put=(k,f)=>{const y=IN.yaw,it={id:8e5+(__put.n=(__put.n||0)+1),k,p:[e.pos[0]+sin(y)*f,0,e.pos[2]+cos(y)*f],yaw:.7,d:norm([.8,.02,.5]),ammo:2,fuel:200};it.p[1]=surf(it.p[0],it.p[2],e.pos[1]+1)+.05;G.items.push(it);return it};return 0})()`;
/* the states of a night for a person: what is there besides what may be */
async function person(q, may) {
  const {E, seen, tick, logic, name} = q, look = async (what, n = 2) => { await logic(n); await tick(1); const L = (await seen()).filter(x => !may.test(x)), W = may.words ? [] : await q.words(); ok(!L.length && !W.length, `${name}, ${what}: nothing on the screen ${[...L, ...W].join(' | ')}`) };
  await tick(2); await look('at the start, when the night says what it is about'); await E(SET_UP);
  await E(`{const e=G.me;e.back={id:7e5,k:'shotgun',ammo:2};e.tool={id:7e5+1,k:'knife'};e.wt=null;e.lt=null;e.hip=[{id:7e5+2,k:'revolver',ammo:3}];e.pk={med:1,rv:0,sg:0,tq:1,hf:2,fg:1};refreshHold(e);G.items=[];IN.d.fwd=1}0`); await look('walking', 8);
  await E(`IN.d.fwd=0;IN.e.sb=1;0`); await logic(30); ok(await E(`G.me.tool&&G.me.tool.k=='shotgun'`), name + ': the shotgun comes off the back'); await look('just after');
  await E(`IN.e.sh=1;0`); await look('something off the belt', 26); ok(await E(`BLT.on=1,BLT.dev='kb',BLT.t=performance.now()-900,BLT.L=beltList(G.me),beltTick(),!BLT.open`), name + ': the belt held shows no pictures'); await E('beltUp();0');
  await E(`__put('axe',1.1);0`); await logic(16)/* (the belt's reach is over) */; await tick(1); await look('near a thing', 8); ok(await E(`!!interactAs(G.me,JALL)`), name + ': and it could be taken'); ok(await E(`!!RLM.look`), name + ': the head turns to it');
  await E(`G.items=[];G.me.lt=null;__o[0].lt={id:7e5+9,k:'flash',lit:1,fuel:200};refreshHold(__o[0]);__near(__o[0]);0`); await look('near a person', 6);
  await E(`{const h=__o[0];h.pos=[150,terrainH(150,0),0];const e=G.me;e.life=maxLife(e)*.3;e.wound=[.6,0,0,0];e.gore=.6;e.en=3;e.tired=true}0`); await look('hurt, bleeding, out of breath', 4);
  ok(await E(`bloodView(G.me)>0`), name + ': the blood is at the edges of the picture');
  /* the news of others, and the one thing that is said */
  await E(`toast('Mara joined');say('Something woke up');if(typeof ncCard=='function')ncCard({id:'t',k:'yes',title:'A friend',ttl:9});0`); await look('while others come and go', 1);
  await E(`toast('Your game stopped for a while, so someone else hosts it now.',60,1);0`); await tick(1); ok((await seen()).includes('toast'), name + ': a lost connection is said'); await E(`$('toast').hidden=true;0`);
  /* the pause page has it all, and the page it lies on comes back clean */
  await E(`togglePause(true);0`); await tick(2); const P = await E(`[...$('pcar').querySelectorAll('.pcy,b,.pcn')].map(x=>x.textContent).join(' ')`); ok(!await E(`document.body.classList.contains('real')`) && /You/.test(P) && /bleeding/i.test(P) && /out of breath/i.test(P) && /Belt/.test(P) && /Revolver/.test(P) && /Shotgun/.test(P) && /\dshell|shell/.test(P) && /First-aid kit/.test(P), name + ': paused it says all of it: ' + P.replace(/\s+/g, ' ')); await E(`togglePause(false);0`); await look('after the pause', 1);
  await E(`{const e=G.me;e.wound=[0,0,0,0];e.life=maxLife(e);e.gore=0;e.en=enMax(e);e.tired=false;fall(e,'trip')}0`); await look('knocked down', 50);
  await E(`{G.setup.solo=true;killH(G.me,'claw')}0`); await look('dead', 10); await logic(90); await E(`specGo(1);0`); await look('watching somebody else', 4);
}
const part = process.argv[2], J = [];
if (!part || part == 'desk') J.push(() => run('computer', {}, async q => {
  await person(q, {test: () => false});
}));
if (!part || part == 'up') J.push(() => run('phone', {w: 390, h: 844, touch: 1}, async q => {
  await person(q, /^(tb:|pz|chT|stk|gup|spP|spN)/); const {E} = q; ok(await E(`Object.keys(TB).length>4||!alive(G.me)`), 'phone: the touch controls are there');
}));
if (!part || part == 'mon') J.push(() => run('monster', {role: 'm'}, async q => {
  const {E, seen, tick, logic} = q; await tick(2); await E(SET_UP); await E(`G.setup.wake=0;G.t=max(G.t,5);0`); await logic(4); await tick(2);
  const L = await seen(); ok(L.includes('map') && L.includes('mst') && L.includes('aimdot'), 'monster: its radar, its life and its dot stay (' + L.join() + ')'); ok(L.every(x => /^(map|mst|aimdot|aimring|hitf)$/.test(x)), 'monster: and nothing else, no words of help ' + L.join()); 
  await E(`{const m=G.me;fxHook({type:'hitm',p:[...m.pos],d:10,id:m.id,from:[m.pos[0]+8,m.pos[1],m.pos[2]]})}0`); await tick(1); ok(await E(`!!$('hitf')&&getComputedStyle($('hitf')).display!='none'`), 'monster: where it was hit from is shown');
}), () => run('without it', {pre: 'S.realistic=false;'}, async q => {
  /* the same night without realistic mode: what you took, once, and gone; things that light up */
  const {E, tick, logic} = q; await tick(2); await E(SET_UP); await E(`{const e=G.me;e.back={id:7e5,k:'shotgun',ammo:2};e.tool={id:7e5+1,k:'knife'};e.wt=e.lt=null;e.hip=[{id:7e5+2,k:'revolver',ammo:3}];e.pk={med:0,rv:0,sg:0,tq:0};refreshHold(e);G.items=[]}0`); await tick(2);
  await E(`IN.e.sb=1;0`); await logic(24); await tick(1); const t = () => E(`$('grb')&&!$('grb').hidden?$('grb').textContent:''`); ok(await t() == 'Shotgun', 'the shotgun off the back is named: ' + await t()); await logic(14);
  for (const k of [2, 1, 2]) { await E(`IN.e.sh=${k};0`); await logic(18); await tick(1) } ok(await E(`document.querySelectorAll('#grb').length==1`), 'changed quickly: one card, never two'); const b = await E(`(()=>{const r=$('grb').getBoundingClientRect();return[...$('hud').children].filter(x=>x.id!='grb'&&!x.hidden&&(x.textContent.trim())&&+getComputedStyle(x).opacity>.05).filter(x=>{const q=(x.id=='pr'?$('prt'):x).getBoundingClientRect();return q.width&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top}).map(x=>x.id)})()`); ok(!b.length, 'over nothing else ' + b);
  await E(`GRB.t-=2100;0`); await tick(1); ok(await t() == '', 'gone after two seconds'); await E(`S.grab=false;IN.e.sb=1;0`); await logic(26); await tick(1); ok(await t() == '', 'its switch off: never there'); await E('S.grab=true;0');
  await E(`G.me.back=null;G.me.tool=null;G.me.wt=null;G.me.lt=null;G.me.hip=[];refreshHold(G.me);window.__it=__put('axe',2);0`); const G_ = on => E(`(()=>{S.glow=${on};let m=0,z=0;const t=T0;for(let i=0;i<90;i++){T0=t+i/30;const g=glowNow(__it,G.me);m=max(m,g);z+=g==0}T0=t;return[m,z]})()`);
  ok((await E('SET0.glow')) === false && (await E('SET0.realistic')) === false && (await E('SET0.grab')) === true, 'as the game comes: no lighting up, no realistic mode, what you took is shown'); let r = await G_(true); ok(r[0] > .8 && r[1] > 15, 'on: it brightens and is dark again in between ' + r); r = await G_(false); ok(r[0] == 0, 'off: never');
  await E('S.glow=true;__it.p[0]+=9;0'); r = await G_(true); ok(r[0] == 0, 'from far: never'); ok(await E(`!('glt' in __it)&&Object.keys(__it).every(k=>!/^gl/.test(k))`), 'and nothing of it is written on the thing, which others get'); ok(await E(`(()=>{const e=G.me,b=e.brk;e.brk=[0,0,1,0];const t=howYouAre(e);e.brk=b;return /leg/.test(t)})()`), 'a broken leg is named'); ok(await E(`S.realistic=true,tells('glow')===false&&tells('pick')===false&&S.pick===true&&(S.realistic=false,tells('pick')===true)`), 'realistic mode goes before the switches and leaves them as they were');
  await E(`S.realistic=true;openSet('game');0`); ok(await E(`[...$('pane').querySelectorAll('.sr.over')].length==4&&[...$('pane').querySelectorAll('.sr.over')].every(b=>b.getAttribute('aria-disabled')=='true')`), 'the settings show them as overruled'); await E(`[...$('pane').querySelectorAll('.sr.over')][0].click();0`); ok(await E('S.pick===true'), 'and pressing one changes nothing');
}));
/* three pages at a time */
const Q = [...J]; await Promise.all([0, 1, 2].map(async () => { while (Q.length) await Q.shift()() }));
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
