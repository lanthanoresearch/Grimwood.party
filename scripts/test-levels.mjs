// How hard a night is (src/js/55f-levels.js, docs/work/hard-find.md), in Node: every level of every mode sets what the
// table says and is known again by its settings, a changed setting makes it Custom and Custom remembers it, switching the
// mode keeps the level, the night really gets those numbers, and older setups are Normal.
// (That the levels differ in play: scripts/measure-levels.mjs.)
// Usage: node scripts/test-levels.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
const press = (id, v) => E(id == 'sLv' ? `levelPick('${v}');0` : id == 'sMode' ? `modePick('${v}');0` : `SET.opt={...SET.opt,${id.slice(1).toLowerCase()}:${v}};0`);
const N = J('LV_N'), modes = J('MODE_LIST');
E(`Object.assign(SET,JSON.parse(JSON.stringify(SET_DEF)));hostGame(1);0`);
for (const m of modes) ok(E(`levelOf({...SET_DEF,mode:'${m}'})`) == 1, `${E(`MODES['${m}'].n`)}: the settings as they come are Normal`);
ok(E(`levelOf({mode:'classic',opt:{map:1}})`) == 1 && E(`levelOf({mode:'reach',opt:{}})`) == 1, 'and so is a setup from before this');
for (const m of modes) {
  E(`SET.mode='${m}';0`); const seen = new Set();
  for (let l = 0; l < 5; l++) {
    press('sLv', l); const s = J('castNight().setup'), T = J(`lvNums('${m}',${l})`);
    seen.add(JSON.stringify(T));
    const bad = Object.entries(T).filter(([k, v]) => (k == 'wake' || k == 'goals' ? s[k] ?? 0 : s.opt[k]) != v);
    ok(E('levelOf(SET)') == l && !bad.length && (!l || Object.keys(T).every(k => { const L = J(`lvTable('${m}')`)[k], up = L[4] >= L[0]; return up ? L[l] >= L[l - 1] : L[l] <= L[l - 1] })), `${E(`MODES['${m}'].n`)}, ${N[l]}: ${Object.entries(T).map(([k, v]) => k + ' ' + v).join(', ')}${bad.length ? '; not so in the night: ' + bad : ''}`);
  }
  ok(seen.size == 5, '  five different ones, each setting going one way only');
}
/* Custom */
E(`SET.mode='classic';0`); press('sLv', 2); press('sTough', 0); ok(E('levelOf(SET)') == -1, 'one setting changed: Custom'); E('lobbyUI();0');
press('sLv', 4); ok(E('levelOf(SET)') == 4 && E('SET.opt.tough') == 3, '  another level sets it all again'); press('sLv', 'x'); ok(E('SET.opt.tough') == 0 && E('SET.opt.hard') == 2, '  and Custom brings your own numbers back');
press('sLv', 3); press('sMode', 'reach'); ok(E('levelOf(SET)') == 3 && E('SET.opt.far') == 2 && E('SET.opt.way') == 3, 'another mode: as hard as before, in its own way');
press('sLv', 'x'); ok(E('levelOf(SET)') == 3, '  with nothing of your own in this mode, Custom only opens the options');
ok(/Gut-wrenching/.test(E('gameMeta({mode:SET.mode,map:1,n:1,mon:1,lv:lobCfg().lv})')) && !/undefined|Custom/.test(E('gameMeta({mode:"reach",map:1,n:1,mon:1,lv:-1})')), 'in a title and the list: ' + E('gameMeta({mode:SET.mode,map:1,n:1,mon:1,lv:lobCfg().lv})'));
/* what the settings do */
const night = (mode, l, x = '') => E(`(()=>{G.phase='menu';hostGame(1);SET.mode='${mode}';lvPut(SET,lvNums('${mode}',${l}));${x};const c=castNight;castNight=()=>{const r=c();r.setup.seed='lv1';return r};startNight();castNight=c;for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}return 1})()`);
const far = l => { night('obj', l, 'SET.goals=4'); return E(`(()=>{const T=G.mp.S.flatMap(s=>(s.T||[]).map(t=>hypot(t.p[0],t.p[2])));return Math.max(...T)})()`) }; const f0 = far(0), f1 = far(1), f4 = far(4);
ok(f0 < f1 && f1 < f4 && f0 <= 350, `objectives: at most ${Math.round(f0)}, ${Math.round(f1)} and ${Math.round(f4)} m out`);
const cold = l => { night('night', l); return E(`coldRate(0,1)`) }; const c0 = cold(0), c1 = cold(1), c4 = cold(4); ok(c0 < c1 && c1 < c4, `the cold: frozen through in ${Math.round(1 / c0 / 60)}, ${Math.round(1 / c1 / 60)} and ${(1 / c4 / 60).toFixed(1)} min in the open`);
console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
