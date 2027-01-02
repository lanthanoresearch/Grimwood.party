// 0 to 12 humans and 0 to 3 monsters, in any mix with somebody in it (owner messages 498, 499): who is cast, whole nights without humans or
// without monsters in every mode, and how many players can be in it. Logic only. Usage: node scripts/test-seats.mjs [part=cast|classic|night|hunt|reach|obj]
import {bootNode} from './lib-node-game.mjs';
const PART = (process.argv.find(a => a.startsWith('part=')) || '').slice(5), on = p => !PART || PART.split(',').includes(p); let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5, day: false}), J = s => JSON.parse(g.ev(`JSON.stringify(${s})`));
/* set: the setup; n people here, the first hosts; roles of the others */
g.ev(`window.__go=(set,n,o={})=>{LB.pub=0;LB.host=true;LB.solo=!!o.solo;Object.assign(SET,{fill:true,who:'rand',soloWho:'ai',cast:null,bar:[],pick:[],sec:false,mode:'classic',mk:'b',hn:null,max:8,mon:1,each:undefined},set);
 LB.players=Array.from({length:n},(_,i)=>({id:i?'p'+i:Net.id,pid:i?'k'+i:myPid(),name:'P'+i,role:o.role||'e',ap:{},mk:9,dn:99}));
 const s=castNight().setup,H=s.ents.filter(d=>!d.mon),M=s.ents.filter(d=>d.mon);return {h:H.length,hp:H.filter(d=>d.own).length,m:M.length,mp:M.filter(d=>d.own).length,me:M.some(d=>d.own==Net.id),room:ROOM(),cap:s.max,hn:s.hn,why:nobodySet(SET),many:tooMany(),say:seatSay(SET,LB.solo),ids:new Set(s.ents.map(d=>d.id)).size}};0`);
if (on('cast')) {
{ let bad = []; for (const hn of [0, 1, 2, 5, 11, 12]) for (let mon = 0; mon <= 3; mon++) if (hn + mon) for (const who of ['rand', 'me', 'ai']) for (const fill of [true, false]) for (const role of who == 'rand' ? ['e', 'h', 'm'] : ['e']) {
    const o = `{hn:${hn},mon:${mon},who:'${who}',fill:${fill}}`, room = J(`(()=>{__go(${o},1);return ROOM()})()`);
    for (const n of new Set([1, 2, room])) if (n <= room) { const r = J(`__go(${o},${n},{role:'${role}'})`); if (r.why || r.many || r.m != mon || r.hp + r.mp != n || r.h > hn || fill && r.h != hn || !hn && !r.me || r.ids != r.h + r.m || r.room < 1) bad.push([o, n, role, r]) } }
  ok(!bad.length, 'every mix of 0-12 humans and 0-3 monsters, from 1 player to a full game: everybody gets a place, never more on a side than chosen', bad.slice(0, 3)); }
{ let bad = []; for (let hn = 0; hn <= 12; hn++) for (let mon = 0; mon <= 3; mon++) if (hn + mon) for (const w of ['ai', 'me', 'rand']) { const r = J(`__go({hn:${hn},mon:${mon},soloWho:'${w}'},1,{solo:1})`); if (r.h != hn || r.m != mon || r.hp + r.mp != 1 || !hn && !r.me || !mon && r.me) bad.push([hn, mon, w, r]) }
  ok(!bad.length, 'alone with the AI: the same, and you are always somebody', bad.slice(0, 3)); }
ok(J(`[nobodySet({hn:0,mon:0,mode:'classic'}),nobodySet({hn:0,mon:1}),nobodySet({hn:1,mon:0,mode:'classic'})]`).map(Boolean).join() == 'true,false,false', 'nobody at all is no game');
{ const r = J(`[[12,1,'rand'],[12,3,'rand'],[12,1,'ai'],[0,1,'ai'],[0,2,'ai'],[1,1,'me'],[8,0,'rand']].map(([hn,mon,who])=>{const r=__go({hn,mon,who},1);return [r.room,r.say,playTxt(1,r.room)]})`); ok(r.map(x => x[0]).join() == '13,15,12,1,1,2,8' && r[0][2] == '1 of 13 players' && /^12 humans \+ 1 monster: room for 13 players/.test(r[0][1]), 'how many players can be in it', r); for (const x of r) console.log('     ' + x[1]); }
ok(J(`(()=>{__go({hn:2,mon:0},5);return tooMany()})()`) == 'Room for 2, but 5 are here', 'made smaller than who is here: it says so');
ok(J(`[setHn({max:8,mon:1}),setHn({max:12,mon:3}),setHn({max:2,mon:3}),setHn({max:8,mon:2,hn:0}),setHn({hn:99,mon:1}),setHn({})]`).join() == '7,9,1,0,12,7', 'setups from before keep their people');
}
/* whole short nights */
for (const mode of ['classic', 'night', 'hunt', 'reach', 'obj']) if (on(mode)) for (const [hn, mon] of [[0, 1], [0, 3], [1, 0], [5, 0], [12, 3]]) {
  if (mode == 'hunt' && !mon) continue; const secs = hn > 11 ? 3 : hn ? 8 : 15;
  const r = J(`(()=>{const E0=(window.__er=window.__er||[]).length;__go({hn:${hn},mon:${mon},mode:'${mode}',soloWho:'ai',len:2,wake:0},1,{solo:1});LB.solo=true;startNight();G.ct=CUTL;logic(.02);const o={p:G.phase,h:hunters().length,m:monsters().length,mon:!!G.me.mon,goal:goalOf(G.me),w0:G.winner};
    for(let i=0;i<${secs}*30&&!G.winner;i++)logic(1/30);o.w=G.winner;o.t=G.t;if(!G.winner&&${hn}==0){G.t=G.inf?G.t:G.len-.5;for(let i=0;i<60&&!G.winner;i++)logic(1/30);o.end=G.winner;o.inf=!!G.inf;if(G.winner){const R=result(G.winner);o.head=lvHead(R);o.lv=typeof nightWin=='function'?nightWin(R,G.me.id):0}}toMenu();return o})()`);
  ok(r.p == 'play' && r.h == hn && r.m == mon && r.mon == !hn && !r.w0 && (hn ? true : !r.w && (r.inf ? !r.end : r.end == 'quiet' && /over/.test(r.head) && r.lv == -1)), `${mode}: ${hn} humans and ${mon} monsters: it plays${hn ? '' : ', and ends with the time as nobody\'s win'}`, r);
}
{ const e = typeof g.errs == 'function' ? g.errs() : g.errors || []; ok(!e.length, 'nothing went wrong on the way', e.slice(0, 4)) }
console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
