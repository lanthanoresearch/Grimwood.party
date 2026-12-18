// Game size: never more than the Players number of people in a night, monsters (AI ones too) counted, and people
// coming and going in the middle of a night never grow it. One page, no server (castNight / lateJoin / botToRetire
// are called directly with made-up people).
// Usage: node scripts/test-cap.mjs     (needs node scripts/build.mjs first)
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const b = await chromium.launch({args: ['--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const p = await (await b.newContext({viewport: {width: 1024, height: 600}})).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"med"') } catch (e) {} });
await p.goto('file://' + root + '/index.html');
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);

/* a lobby of n people (the first is us, the host) with the given wishes */
const lobby = (n, role = 'h') => `LB.solo=false;LB.host=true;LB.code='WXYZ';LB.players=[...Array(${n})].map((_,i)=>({id:i?'p'+i:Net.id,pid:'pid'+i,name:'P'+i,role:'${role}'}));`;
const cast = async (cfg, n, role) => JSON.parse(await E(`${lobby(n, role)}Object.assign(SET,${cfg});const {setup}=castNight();JSON.stringify({all:setup.ents.length,mon:setup.ents.filter(d=>d.mon).length,aiMon:setup.ents.filter(d=>d.mon&&d.ai).length,bots:setup.ents.filter(d=>!d.mon&&d.ai).length,room:ROOM()})`));

let r = await cast(`{max:4,mon:1,who:'ai',fill:true}`, 3);
ok(r.room == 3 && r.all == 4 && r.aiMon == 1, `Players 4, AI monster: lets in 3 people, 4 in the night (${JSON.stringify(r)})`);
r = await cast(`{max:12,mon:2,who:'ai',fill:true}`, 10);
ok(r.room == 10 && r.all == 12 && r.aiMon == 2, `Players 12, two AI monsters: lets in 10, 12 in the night (${JSON.stringify(r)})`);
r = await cast(`{max:4,mon:1,who:'rand',fill:true}`, 4, 'h');
ok(r.all == 4 && r.mon == 1 && r.aiMon == 0, `Players 4, Random, a full table of people: one of them is the monster, 4 in the night (${JSON.stringify(r)})`);
r = await cast(`{max:6,mon:2,who:'rand',fill:true}`, 5, 'e');
ok(r.all == 6 && r.mon == 2, `Players 6, two monsters, Random, 5 people: 6 in the night (${JSON.stringify(r)})`);
r = await cast(`{max:4,mon:2,who:'me',fill:true}`, 4);
ok(r.all == 4 && r.mon == 1 && r.aiMon == 0, `Players 4, two monsters, Me, 4 people: no AI monster on top, 4 in the night (${JSON.stringify(r)})`);
r = await cast(`{max:8,mon:1,who:'rand',fill:true}`, 2, 'h');
ok(r.all == 8 && r.aiMon == 1 && r.bots == 5, `Players 8, 2 people who want to hunt: an AI monster and 5 bots (${JSON.stringify(r)})`);

/* churn: Players 4, us + 2 bots + an AI monster; B and C join (each takes a bot's place), B leaves, D joins */
const n = JSON.parse(await E(`${lobby(1)}Object.assign(SET,{max:4,mon:1,who:'ai',fill:true});startNight();G.phase='play';
  const people=()=>G.ents.length, life=()=>monsters()[0].maxLife, out=[[people(),life()]];
  const join=(id)=>{const p={id,pid:'pid-'+id,name:id,ap:randAp(),role:'h'};LB.players.push(p);lateJoin(p);out.push([people(),life()])};
  join('B');join('C');
  Net.on.bye({from:'B',code:LB.code});out.push([people(),life()]);
  join('D');JSON.stringify(out)`));
console.log('   people and monster life after: start, B, C, B left, D:', JSON.stringify(n));
ok(n.every(([k]) => k == 4), 'people coming and going never grow the night past 4');
ok(n[4][1] == n[0][1], 'and the monster\'s life stays as it was');
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
console.log(fails ? fails + ' failed' : 'cap ok');
process.exit(fails ? 1 : 0);
