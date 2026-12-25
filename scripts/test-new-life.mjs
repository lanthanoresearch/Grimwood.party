/* Every new life starts the way that person started the night (owner message 307): their own clothes and worn things whole again, and in
   their hands and pouches what the game gave them at the start; nothing only for whoever came with nothing. On the host, and on a
   page that hears of it over the wire. Node. */
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const g = await bootNode({role: 'h', seed: 6}), E = g.ev;
E(`globalThis.__kit=e=>JSON.stringify({ap:{...e.ap},t:e.tool&&e.tool.k,am:e.tool&&e.tool.ammo,l:e.lt&&e.lt.k,nv:!!e.nvg,he:!!e.helm,b:e.back&&e.back.k,pk:e.pk,limb:e.limb,cut:e.cut,belt:e.belt,sl:e.sleeve,tn:e.torn||e.tn||0,gore:e.gore,wd:[...e.wound]});
  globalThis.__sent=[];{const m0=modeSend;modeSend=ev=>{if(ev.e=='resp')__sent.push(JSON.parse(JSON.stringify(ev)));return m0(ev)}};0`);
const N = E('START_KIT.length'); let n = 0, wrong = [];
for (const rule of [0, 1, 5]) for (let st = 0; st < N; st++) for (const [sg, so] of [[0, 0], [1, 1], [2, 2], [2, 0]]) {
  E(`G.setup.opt={...G.setup.opt,kit:${rule}};0`);
  const r = JSON.parse(E(`(()=>{const ap=cleanAp({...G.me.ap,st:${st},sg:${sg},so:${so},bo:${(n + st) % 4},pg:${st % 2},hp:${1 + n % 2}}),h=mkLate({id:7000+${n},own:null,name:'Ruth',ap},[4,surf(4,4,99),4],0);h.late=0;h.ai=mkHumAI(h.id);G.ents.push(h);const a=__kit(h),nm=START_KIT[${st}];
    /* a bad end: everything lost, torn, cut and used up */
    h.tool=h.lt=h.nvg=h.helm=h.back=null;h.pk={med:0,rv:0,sg:0,tq:0};h.limb[0]=0;h.limb[3]=0;h.cut=[1,1,0,1];h.belt=0;h.sleeve=0;h.gore=1;refreshHold(h);killH(h,'claw');h.deadAt=G.t-60;
    __sent.length=0;respawnH(h);const e=G.ents.find(x=>x.id==h.id),b=__kit(e),ev=__sent[0];
    /* the same on a guest's page: from what went over the wire alone */
    const H=G.host,L=G.ents.length;G.ents=G.ents.filter(x=>x!==e);G.ents.push(h);G.host=false;let c='none';try{const e2=mkLate(ev.d,ev.o.p,0);e2.late=0;replaceEnt(h,e2);unpack(ev.o,1);c=__kit(e2);G.ents=G.ents.filter(x=>x!==e2)}finally{G.host=H}
    return JSON.stringify({nm,a,b,c,same:e!==h})})()`));
  n++; if (r.a != r.b || r.a != r.c || !r.same) wrong.push([rule, r.nm, sg, so, r.a == r.b ? '' : 'host ' + r.b, r.a == r.c ? '' : 'guest ' + r.c, 'was ' + r.a]);
}
for (const w of wrong.slice(0, 3)) console.log(w.join('\n     ').slice(0, 1500));
ok(!wrong.length, `${n} starts (every start thing, head gear, pouch, thing to pull out; anything, no guns and nothing): ${wrong.length} came back differently`);
await g.close(); if (g.errs.length) { bad++; console.log('FAIL ' + g.errs[0]) } console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
