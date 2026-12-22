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
  ok(t.n >= 80 && t.n <= 150, `80-150 achievements (${t.n})`);
  ok(!t.bad.length, 'every entry sound ' + t.bad.join(', '));
  ok(N.E(`ACH_BY.n_achall.n`) == t.n - 1, 'the last one counts every other');
  /* the What's new note promises a number: keep it true */
  ok(N.E(`NEWS[0].items.some(s=>s.includes(ACH.length+' of them'))`) || !N.E(`NEWS[0].items.some(s=>/\\d+ of them/.test(s))`), 'the What\'s new note states the right number of achievements');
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
console.log(fails ? `FAIL: ${fails}` : 'achievements (node) ok'); process.exit(fails ? 1 : 0);
