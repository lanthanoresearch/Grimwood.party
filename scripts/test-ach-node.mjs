// Achievements in Node, without a browser (fast, light on a crowded machine): the table's sanity, and the real host paths
// for the monster-kill ones (owner msg 93: what lands the last blow matters; the toughness setting), the counters,
// nothing unlocking twice, and that the AI earns nothing. The browser-only parts (the page, the toast) are in
// scripts/test-ach.mjs and scripts/shots-ach.mjs.
// Usage: node scripts/test-ach-node.mjs
import {nodeNight} from './lib-node-sim.mjs';
let fails = 0;
const ok = (c, what) => { console.log(`  ${c ? 'ok  ' : 'FAIL'} ${what}`); if (!c) fails++ };

/* a hunter's night with the given monster toughness; a fresh record of achievements */
const night = (tough = 1) => {
  const N = nodeNight({role: 'h', pre: `SET.max=3;SET.mon=1;SET.opt={...SET.opt,tough:${tough}}`, seed: 11});
  N.E(`ACHS.got={};ACHS.c={};ACHS.sets={};ACHS.N=null;achToast=()=>{};0`);
  N.E(`G.host=1;G.phase='play';achTick(.3);0`);
  return N;
};
const has = (N, id) => N.E(`achHas('${id}')`);

/* --- the table --- */
{
  const N = night();
  const T = N.E(`JSON.stringify((()=>{const ids=new Set(),bad=[];for(const a of ACH){if(ids.has(a.id))bad.push('dup '+a.id);ids.add(a.id);if(!ACH_IC[a.ic])bad.push('icon '+a.id);if(!ACH_CATS.some(c=>c[0]==a.cat))bad.push('cat '+a.id);if(a.c&&!a.n)bad.push('n '+a.id);if(!a.name||!a.desc)bad.push('words '+a.id)}return {n:ACH.length,bad}})())`);
  const t = JSON.parse(T);
  ok(t.n >= 80 && t.n <= 250, `80-250 achievements (${t.n})`);
  ok(!t.bad.length, 'every entry sound ' + t.bad.join(', '));
  ok(N.E(`ACH_BY.n_achall.n`) == t.n - 1, 'the last one counts every other');
  /* the What's new note promises a number: keep it true */
  /* "153 of them", or "more than 150 of them" while the table only grows past it */
  ok(N.E(`NEWS[0].items.filter(s=>/achievement/i.test(s)).every(s=>{const m=/(more than )?(\\d+) of them/.exec(s);return !m||(m[1]?ACH.length>+m[2]:ACH.length==+m[2])})`), 'the What\'s new note states the right number of achievements');
}

/* --- what landed the last blow --- */
const kills = {shotgun: 't_kgun', revolver: 't_krev', axe: 't_kaxe', stick: 't_kstick', none: 'x_fist'};
for (const [w, id] of Object.entries(kills)) {
  const N = night();
  N.E(`const m=monsters()[0];m.ai=null;hurtMon(m,m.life-1,G.me,'fork');0`);
  ok(!has(N, id) && !has(N, 't_kill'), `${w}: nothing before the last blow`);
  ok(has(N, 't_hit'), `${w}: hurting it counts (Fight Back)`);
  N.E(`hurtMon(monsters()[0],50,G.me,'${w}');0`);
  ok(has(N, 't_kill') && has(N, id), `${w}: the last blow unlocks Monster Slayer and ${id}`);
  const others = Object.values(kills).filter(x => x != id).filter(x => has(N, x));
  ok(!others.length, `${w}: no other weapon's ${others.join(',')}`);
}
/* someone else's kill is not yours; the AI earns nothing */
{
  const N = night();
  N.E(`const m=monsters()[0],o=hunters().find(h=>h!==G.me);m.ai=null;hurtMon(m,m.life+10,o,'shotgun');0`);
  ok(!has(N, 't_kill') && !has(N, 't_kgun'), 'an AI teammate\'s kill unlocks nothing for you');
}
/* the toughness: Against All Odds needs the Ridiculous monster and your part in it */
for (const [tough, want] of [[3, true], [1, false]]) {
  const N = night(tough);
  N.E(`const m=monsters()[0];m.ai=null;hurtMon(m,30,G.me,'axe');hurtMon(m,m.life+10,null,'fell');0`);
  N.run(1);
  ok(N.E(`G.winner`) == 'people', `toughness ${tough}: the monster down, the people win`);
  ok(has(N, 't_mob'), `toughness ${tough}: Mob Justice for helping`);
  ok(has(N, 't_ridic') == want, `toughness ${tough}: Against All Odds ${want ? 'unlocked' : 'not unlocked'}`);
}
/* counters add up, unlocks happen once */
{
  const N = night();
  let toasts = 0;
  N.E(`window.__toasts=0;achToast=()=>{window.__toasts++};0`);
  N.E(`const m=monsters()[0];m.ai=null;for(let i=0;i<4;i++){m.life=m.maxLife;hurtMon(m,100,G.me,'revolver')}0`);
  ok(N.E(`achVal('mdmg')`) >= 300 && has(N, 't_dmg'), 'damage adds up (a monster that is down takes less): Thorn in Its Side at 300 (' + N.E(`achVal('mdmg')`) + ')');
  toasts = N.E(`__toasts`);
  N.E(`hurtMon(monsters()[0],10,G.me,'revolver');0`);
  ok(N.E(`__toasts`) == toasts, 'nothing unlocks twice');
}
/* a torch lit from a teammate's: Borrowed Fire for the one lighting, Pass the Flame for the one whose torch it was */
{
  const N = night();
  N.E(`const o=hunters().find(h=>h!==G.me);fxHook({type:'ach',k:'u',a:'relight',id:G.me.id,f:o.id});0`);
  ok(has(N, 't_borrow') && !has(N, 't_lend'), 'lighting your torch from a teammate\'s: Borrowed Fire');
  N.E(`const o=hunters().find(h=>h!==G.me);fxHook({type:'ach',k:'u',a:'relight',id:o.id,f:G.me.id});0`);
  ok(has(N, 't_lend'), 'a teammate lighting theirs from yours: Pass the Flame');
  const M = night();
  M.E(`fxHook({type:'ach',k:'u',a:'relight',id:G.me.id});0`);
  ok(!has(M, 't_borrow'), 'a torch lit at a campfire is not borrowed');
  /* the host's real path: fireNear names the teammate whose torch it is */
  ok(M.E(`(()=>{const o=hunters().find(h=>h!==G.me);o.lt={k:'torch',lit:1,fuel:200};const f=fireNear({pos:o.pos},50);return !!f&&f.h===o})()`), 'fireNear says whose torch it is');
}
/* Hat Collector counts hats, not "no hat"; Specialist only for a feat the player raised */
{
  const N = night();
  N.E(`ACHS.sets={};ACHS.c={};ACHS.N=null;G.me.ap={...(G.me.ap||{}),hat:0};achNight();0`);
  ok(!N.E(`achVal('hats')`), 'no hat is not a hat');
  N.E(`ACHS.N=null;G.setup.mid='x2';G.me.ap={...G.me.ap,hat:2};achNight();0`);
  ok(N.E(`achVal('hats')`) == 1, 'a real hat counts');
  /* a new player dealt a look with a feat at 5: nothing */
  /* an in-memory store (the node stubs have no real localStorage) */
  N.E(`{const M={};store.get=(k,d)=>k in M?JSON.parse(M[k]):d;store.set=(k,v)=>{M[k]=JSON.stringify(v)};store.del=k=>{delete M[k]}}0`);
  N.E(`G.phase='menu';store.del('achap');ME.ap={...ME.ap,sp:5,str:1,ey:1,tg:1,sta:2,ft:2};achMenu();achMenu();0`);
  ok(!has(N, 'l_feat') && !has(N, 'l_look'), 'the dealt look unlocks nothing (Specialist, New Look)');
  /* a hat it is not wearing yet (the dealt look can already have any hat) */
  N.E(`ME.ap={...ME.ap,hat:(ME.ap.hat|0)==3?4:3};achMenu();0`);
  ok(has(N, 'l_look') && !has(N, 'l_feat'), 'changing something else: New Look, but no Specialist for the feat that came at 5');
  N.E(`ME.ap={...ME.ap,sp:4,str:5};achMenu();0`);
  ok(has(N, 'l_feat'), 'raising a feat to 5 yourself: Specialist');
}
/* the monster's own: every way any kind kills is a kill of its player's, the Skinwalker's as a person too; what they died of has its place */
{
  const N = nodeNight({role: 'm', pre: `SET.max=4;SET.mon=1;SET.mk='s'`, seed: 11});
  N.E(`ACHS.got={};ACHS.c={};ACHS.sets={};ACHS.N=null;achToast=()=>{};G.host=1;G.phase='play';achTick(.3);0`);
  const bad = JSON.parse(N.E(`JSON.stringify([...Object.keys(MON_DIE),'mb_axe','mb_boulder'].filter(how=>{const v=hunters()[0],n=achVal('kills');v.by=null;v.killer=null;v.lastMon=G.me.id;v.pos=[...G.me.pos];fxHook({type:'dead',id:v.id,p:[...v.pos],how});return achVal('kills')!=n+1}))`));
  ok(!bad.length, 'every way a monster kills counts as its kill ' + bad.join(', '));
  ok(has(N, 'm_bash') && has(N, 'm_crush') && has(N, 'm_ram'), 'Tool User, Death From Above and Freight Train can be had');
  N.E(`ACHS.got={};0`); N.E(`{const v=hunters()[0];v.pos=[...G.me.pos];fxHook({type:'dead',id:v.id,p:[...v.pos],how:'sk_none'});0}`);
  ok(!has(N, 'm_bash') && has(N, 'm_1'), 'bare hands are no tool');
  const H = night(); H.E(`fxHook({type:'dead',id:G.me.id,p:[...G.me.pos],how:'sk_axe'});0`);
  ok(has(H, 'd_bash'), 'struck down with an axe by a monster: Improvised');
}
console.log(fails ? `FAIL: ${fails}` : 'achievements (node) ok'); process.exit(fails ? 1 : 0);
