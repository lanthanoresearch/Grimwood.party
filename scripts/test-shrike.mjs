// The fourth monster, the Shrike (docs/work/shrike.md, docs/work/four-monsters.md): its numbers, who gets it, and what it is
// doing (53g wingOf) on every page. Logic only, in Node.
// Usage: node scripts/test-shrike.mjs [part=cast,state]
import {bootNode} from './lib-node-game.mjs';
const PART = ((process.argv.find(a => a.startsWith('part=')) || '').slice(5) || 'cast,state').split(','), P = k => PART.includes(k);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5, day: false, pre: "SET.mon=2;SET.mk='f';SET.wake=0;SET.wx=1"}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
E(`window.__s=monsters()[0];window.__drive=(e,n,I)=>{for(let i=0;i<n;i++){T0+=1/30;for(const o of G.ents){o.ai=null;o.own=o===G.me?Net.id:'x'+o.id;G.rin[o.id]={...IDLE,yaw:o.look||0}}G.rin[e.id]={...IDLE,yaw:0,pitch:0,...I(i,e)};logic(1/30)}};
 G.rin={};for(const h of hunters())h.pos[0]+=200;0`);

if (P('cast')) {
  ok(J('monsters().map(mtypeOf)').join() == '3,3' && E('monsters().every(m=>isShrike(m)&&!isPale(m)&&!isSkin(m))'), 'a setup that says its letter has it');
  const T = J('MTYPES[3]'), M = J('MTYPES'), v = k => Math.round(8.6 * T[k] * 10) / 10;
  ok(Math.round(700 * T.life) == 450 && E('mkMonster({mtype:3}).maxLife==round(monLife()*MTYPES[3].life)') && v('run') == 7.1 && T.fly.run == 10.7 && T.hit == .7 && T.see == 1.6, 'life 450, 7.1 m/s on foot, 10.7 flying, blows .7, sight 1.6');
  ok(M.every((t, i) => i == 3 || t.life > T.life && t.run > T.run && t.hit > T.hit), 'the weakest of them, and the slowest on foot');
  ok(E(`powerOf(__s).n=='Fly'&&powerOn(powerOf(__s))&&!!IC[powerOf(__s).ic]&&monArt('f')!=monArt('b')&&KIND_SAY.length==MTYPES.length&&MON_PWR.length==MTYPES.length&&MULL_KIND.length==MTYPES.length`), 'its power, its pictures and its words are its own');
  ok(E(`!MTYPES[3].soon||!powersIn(['r']).includes(POWERS.fly)`) && E(`powersIn(['f']).includes(POWERS.fly)`), 'the setup names its power only where it can be');
  ok(/Shrike/.test(E('mwText(mwNight())')), 'the sunset says so: ' + E('mwText(mwNight())'));
}
if (P('state')) {
  ok(J("MTYPES.map((t,i)=>powerEyes({mon:1,mtype:i}))").join() == 'true,true,false,false', 'only the Beast and the Pale One begin with a sight of their own on');
  const s0 = J('[wingOf(__s),packEnt(__s).wg===undefined]'); ok(s0[1] && !s0[0].air && !s0[0].k, 'on foot nothing about its wings goes over the network');
  E(`__drive(__s,60,i=>({mz:1,fw:1,run:1,q:i==5?1:0}));0`); const w = J('({p:__s.pow,e:__s.eye,v:hypot(__s.vel[0],__s.vel[2]),st:__s.state,fin:__s.pos.every(isFinite)})');
  ok(!w.p && w.e < .01 && w.fin && w.v < 7.3, 'it goes on foot at its own pace, and its button turns on no other sight', w);
  /* what the host says, as another page has it: the same creature, unpacked onto itself */
  const at = o => J(`(()=>{const m=__s;m.wing=null;shrikeSet(m,${o});const p=JSON.parse(JSON.stringify(packEnt(m)));m.wing=null;unpack(p,0);const a={...wingOf(m)};m.wing=null;unpack(p,1);const b=wingOf(m).k;m.wing=null;return [p.wg,a,b]})()`);
  const f = at('{air:1}'), d = at('{air:1,dive:1,from:22.4,at:4}'), n = at('{air:1,dive:1,from:9,at:null}'), p = at('{perch:3}'), h = at('{hit:1}'), u = at('{stun:1,left:1.2}');
  ok(f[0] === 1 && f[1].air == 1 && f[1].k == 0 && f[2] == 1, 'in the air: one number; the wings open on every page by themselves, and are open for whoever comes in late', f);
  ok(d[1].dive == 1 && d[1].from == 22 && d[1].at == 4 && n[1].at === null && JSON.stringify(d[0]).length < 12, 'falling on somebody: from how high, and on whom', [d, n]);
  ok(p[1].perch == 3 && h[1].hit == 1 && !h[1].air && u[1].stun == 1, 'sitting, struck out of the air, helpless');
  const c = J(`(()=>{const m={mtype:3,mon:1,vel:[0,0,0]},r=[];shrikeSet(m,{air:1});const go=(s,v)=>{m.vel=v;const n=m.wing.n;for(let i=0;i<s*60;i++)wingStep(m,1/60);r.push([m.wing.n-n,m.wing.hard,m.wing.k])};go(3,[0,0,0]);go(3,[0,5,0]);go(3,[0,-2,10.7]);shrikeSet(m,{dive:1});go(3,[0,-20,0]);shrikeSet(m,{air:0,dive:0});go(1,[0,0,0]);return r})()`);
  ok(c[0][2] == 1 && c[1][0] >= c[0][0] && c[2][1] < c[0][1] && c[3][1] < .01 && c[4][2] == 0, 'it beats hardest climbing, less gliding, not at all falling; and folds its wings on the ground', c);
}
ok(!g.errs || !g.errs.length, 'no errors', (g.errs || []).slice(0, 3));
console.log(fails ? fails + ' failed' : 'shrike ok'); process.exit(fails || process.exitCode ? 1 : 0);
