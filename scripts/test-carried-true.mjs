/* What people carry (owner messages 147, 327) and what a night says and starts with. No browser.
   - whoever dies, freezes or leaves, a person or an AI, leaves everything they had, with its true count; nothing is made or lost
     when somebody else takes it;
   - the more you carry the slower you are: about a quarter with everything, less for the strong; nothing small is for free, and
     nothing carried makes anybody faster;
   - a torch burns from the start in both seasons; in a hunt nobody starts with a flare gun; a saved setup keeps 'It comes back later';
   - the words of the night speak of the cold only in winter, and of the fire kit.
     node scripts/build.mjs && node scripts/test-carried-true.mjs */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (!c && more !== undefined ? ' :: ' + JSON.stringify(more) : '')); if (!c) bad++ };
const S = nodeSim({seed: 'USE', land: 1, ai: 1, hunters: 5, rand: 7}), E = S.ev, J = S.json;

/* ---- what the dead leave ---- */
E(`globalThis.fill=h=>{h.fh=h.wt=null;h.hip=[{id:G.nid++,k:'knife'},{id:G.nid++,k:'flash',fuel:77,lit:0}];h.pk={med:2,tq:1,rv:6,sg:2,fkit:5,fg:2,hf:2};h.lt={id:G.nid++,k:'torch',fuel:123,lit:1};h.tool={id:G.nid++,k:'revolver',ammo:4};h.back={id:G.nid++,k:'shotgun',ammo:1};h.nvg={id:G.nid++,k:'nvg',up:1};h.helm={id:G.nid++,k:'helm'};refreshHold(h)};
  globalThis.near_=(h,id)=>G.items.filter(i=>i.id>=id).map(i=>i.k+(i.n?'x'+i.n:i.ammo!=null?'x'+i.ammo:i.k=='torch'||i.k=='flash'?'x'+round(i.fuel):'')).sort().join();0`);
const all = 'fkitx5,flare,flare,flaregunx2,flashx77,helm,knife,med,med,nvg,revolverx4,roundsx6,shellsx2,shotgunx1,torchx123,tq';
const hs = `hunters()`, die = [['struck down', 'killH(h,"claw")', 0], ['an AI person, struck down', 'killH(h,"claw")', 1], ['an AI person, bled out', 'killH(h,"bled")', 2], ['frozen', 'killH(h,"cold")', 3], ['gone from the game', 'lvDropHum(h)', 4]];
for (const [what, how, i] of die) {
  const v = J(`(()=>{const h=${hs}[${i}];G.items=[];G.mark=0;fill(h);${how};globalThis.D${i}=h;return{left:near_(h,G.mark),on:[h.tool,h.lt,h.back,h.wt,h.nvg,h.helm,h.fh].filter(Boolean).map(t=>t.k),pk:Object.values(h.pk).filter(Boolean),hip:h.hip.length,ai:!!h.ai}})()`);
  ok(v.left == all && !v.on.length && !v.pk.length && !v.hip, what + ': everything lies there, with its true count', v);
}
/* taken by somebody else: what does not fit stays */
{ const v = J(`(()=>{const h=mkHunter({id:900,name:'T',ap:cleanAp({}),pos:[...D0.pos],yaw:0});G.ents.push(h);h.tool=h.lt=h.back=null;h.hip=[];h.pk={med:0,tq:0,fkit:3};const t={id:G.nid++,k:'fkit',n:5,p:[...h.pos]};G.items.push(t);const a=takeItem(h,t),l=G.items.find(i=>i.id==t.id);
    const g={id:G.nid++,k:'revolver',ammo:4,p:[...h.pos]};G.items.push(g);takeItem(h,g);const r={id:G.nid++,k:'rounds',n:6,p:[...h.pos]};G.items.push(r);takeItem(h,r);const q=G.items.find(i=>i.id==r.id);
    return[a,h.pk.fkit,l&&l.n,h.tool.ammo,q&&q.n]})()`);
  ok(v.join() == 'true,6,2,6,4', 'a tin of fires and a box of rounds: what does not fit stays, nothing is lost or made', v); }

/* on everybody's page as well: a second life has the same numbers in its start kit as the first, and a new host counts from the start */
{ const v = J(`(()=>{G.items=[];const d={id:910,own:'x',name:'R',ap:cleanAp({st:0,pg:0})},go=()=>{const h=mkLate(d,[...D0.pos],0);killH(h,'claw')};go();go();const a=G.items.filter(i=>i.k=='torch').length;G.nid=5000;for(const h of [mkLate({...d,id:911},[...D0.pos],0)]){fill(h);killH(h,'claw')}G.nid=5000;const h=mkLate({...d,id:912},[...D0.pos],0);fill(h);killH(h,'claw');
    return[a,G.items.length,new Set(G.items.map(i=>i.id)).size]})()`);
  ok(v[0] == 2 && v[1] > 30 && v[1] == v[2], 'two lives, two hosts: no two things on the ground share a number', v); }

/* ---- the weight ---- */
const sp = o => J(`(()=>{const h=${o.who || 'D9'};Object.assign(h,{tool:null,lt:null,back:null,wt:null,nvg:null,helm:null,hip:[],pk:{}},${o.k});const v=heroStatsOf(h).speed.total;return v})()`);
E(`globalThis.D9=mkHunter({id:901,name:'W',ap:cleanAp({}),pos:[0,0,0],yaw:0});globalThis.DS=mkHunter({id:902,name:'S',ap:{...cleanAp({}),str:5,b:.6},pos:[0,0,0],yaw:0});0`);
const T = `lt:{k:'torch',fuel:9,lit:1}`, F = `{tool:{k:'axe'},back:{k:'shotgun',ammo:2},hip:[{k:'revolver',ammo:6},{k:'flash'},{k:'decoy'}],nvg:{k:'nvg'},helm:{k:'helm'},pk:{med:2,fkit:3}}`;
const t0 = sp({k: `{${T}}`}), full = sp({k: F}), sT = sp({who: 'DS', k: `{${T}}`}), sF = sp({who: 'DS', k: F});
ok(1 - full / t0 > .21 && 1 - full / t0 < .29, `with everything about a quarter slower (${((1 - full / t0) * 100).toFixed(0)} %, ${t0.toFixed(2)} to ${full.toFixed(2)} m/s)`);
ok(sF / sT > full / t0 + .045, `less for the strong (${((1 - sF / sT) * 100).toFixed(0)} %)`);
{ const v = sp({k: `{tool:{k:'axe'},back:{k:'shotgun',ammo:2}}`}), p = 1 - v / t0; ok(p > .09 && p < .15, `an axe and a shotgun: ${(p * 100).toFixed(0)} %`) }
{ let last = t0; const steps = [["a first-aid kit", `{${T},pk:{med:1}}`], ['and a fire kit', `{${T},pk:{med:1,fkit:3}}`], ['and two flares', `{${T},pk:{med:1,fkit:3,hf:2}}`], ['and a knife', `{${T},pk:{med:1,fkit:3,hf:2},hip:[{k:'knife'}]}`], ['and a shotgun', `{${T},pk:{med:1,fkit:3,hf:2},hip:[{k:'knife'}],back:{k:'shotgun'}}`]];
  for (const [n, k] of steps) { const v = sp({k}); ok(v < last - .001, `${n}: slower (${v.toFixed(2)})`, [last, v]); last = v } }

/* ---- what they start with ---- */
for (const sea of [0, 1]) for (const k of ['0', '6']) ok(E(`(()=>{const o={...G.setup.opt,sea:${sea},kit:${k}};const h=mkHunter({id:903,name:'K',ap:cleanAp({st:0,pg:0}),pos:[0,0,0],yaw:0});giveStartKit(h,o);return h.lt&&h.lt.k=='torch'&&h.lt.lit===1})()`), `the starting torch burns (${sea ? 'winter' : 'summer'}, kit ${k})`);
ok(J(`[startRule({kit:8,hunt:1}),startRule({kit:8}),startShown({mode:'hunt',opt:{kit:8}}),startShown({mode:'hunt',opt:{kit:9}}),startShown({mode:'night',opt:{kit:9}}),startShown({mode:'hunt',opt:{kit:5}})]`).join() == '0,8,0,0,9,5', 'a hunt never starts with flare guns');
ok(E(`PRESET_KEYS.includes('monBack')`), "a saved setup keeps 'It comes back later'");

/* ---- the words ---- */
const W = nodeSim({seed: 'USE', land: 1, sea: 1}), words = (mode, sea, o = '') => (sea ? W.json : J)(`(()=>{const s=G.setup,k={...s},op=s.opt;s.mode='${mode}';s.opt={...op,sea:${sea}};${o};const r=[goalOf(G.me),howGoal(false),winterOn()];Object.assign(s,k);s.opt=op;delete s.monBack;return r})()`);
E(`globalThis.GO=G.ents.find(e=>!e.mon);G.me=GO;0`);
{ const s = words('night', 0), w = words('night', 1), b = words('night', 0, 's.monBack=true'), h = words('hunt', 0), n = words('hunt', 0, 's.opt.kit=5');
  ok(!/fire/i.test(s[0]) && !/cold/i.test(s[1]), 'a summer night says nothing of staying near fire', s); ok(w[2] && /near fire/.test(w[0]) && /cold/.test(w[1]), 'a winter night does', w);
  ok(/fire kit/.test(s[1]) && !/only comes from/.test(s[1]), 'How to play knows the fire kit'); ok(/comes back/.test(b[1]) && !/comes back/.test(s[1]), 'and whether it comes back', [s[1], b[1]]);
  ok(/your gun/.test(h[1]) && /Find weapons/.test(n[1]), 'and what a hunt starts with', [h[1], n[1]]); }
console.log(bad ? bad + ' failed' : 'carried true ok'); process.exit(bad ? 1 : 0);
