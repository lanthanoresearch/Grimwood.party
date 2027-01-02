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

/* churn, through the host's own join path (Net.on.join, as the server hands it on), by the rules of owner message 75:
   every place counts (bots, AI monsters, the dead, people who left), so only a night with empty places takes anyone
   new; someone who was in the night always gets their own person back; nobody ever grows the night past Players.
   (Calling lateJoin directly, as this test once did, skips the door: the host checks for an empty place first.) */
const churn = async fill => JSON.parse(await E(`${lobby(1)}Object.assign(SET,{max:4,hn:null,mon:1,who:'ai',fill:${fill},late:true});startNight();G.phase='play';
  const sent=[];Net.send=(t,d={})=>sent.push({t,...d});
  const people=()=>G.ents.length, life=()=>monsters()[0].maxLife, out=[[people(),life(),'start']];
  const join=(id)=>{sent.length=0;Net.on.join({t:'join',from:id,pid:'d-'+id,name:id,ap:randAp(),role:'h',dn:99,mk:9,code:LB.code});const no=sent.find(m=>m.t=='no');out.push([people(),life(),id+(no?' no:'+no.why:sent.some(m=>m.t=='resume'&&m.back)?' back':sent.some(m=>m.t=='resume')?' in':sent.some(m=>m.t=='hold')?' waits':' ?')])};
  join('B');join('C');
  Net.on.bye({from:'B',code:LB.code,drop:1});out.push([people(),life(),'B dropped']);
  join('D');join('B');JSON.stringify(out)`));
let c = await churn(false);
console.log('   Fill with bots off, Players 4 (us + AI monster): start, B, C, B drops, D, B again:', JSON.stringify(c));
ok(c.every(([k]) => k <= 4), 'people coming and going never grow the night past 4');
ok(c[1][2] == 'B in' && c[2][2] == 'C in' && c[2][0] == 4, 'B and C come into the empty places');
ok(c[4][2] == 'D no:full' && c[5][2] == 'B back' && c[5][0] == 4, 'with every place taken (B disconnected, frozen) D is turned away, and B gets their own person back');
ok(c[5][1] == c[2][1] && c[1][1] > c[0][1], 'the monster\'s life grows for each newcomer as for an extra hunter, and not for someone coming back');
c = await churn(true);
console.log('   Fill with bots on, Players 4: start, B, C, B drops, D, B again:', JSON.stringify(c));
ok(c.every(([k, l, w]) => k == 4 && l == c[0][1] && (w == 'start' || w == 'B dropped' || /no:full|waits/.test(w))), 'a night filled with bots takes nobody new, and nothing changes');
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
console.log(fails ? fails + ' failed' : 'cap ok');
process.exit(fails ? 1 : 0);
