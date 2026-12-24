// Nobody goes on a hunt without a gun (owner message 152, src/js/39j-power-weapon.js), in Node, no browser:
//   kits    - what everyone starts with, in every mode, for every pick for the hand, and every choice of the host
//   people  - someone new, someone saved before power weapons, a look from an old page or a bad one
//   again   - coming back after dying in a hunt, coming in late, a bot: the same kit, and no two things with one number
//   use     - an AI person with the shotgun on the back or the revolver in the holster takes it in hand when it comes
// nights=N: then N whole hunts of six AI people against the AI monster, to see how they go (balance; minutes each):
//   node scripts/test-hunt-arms.mjs nights=6 [arm=0] [len=20] [ppl=6] [life=2.5]
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await bootNode({role: 'h', seed: +arg('seed', 5), day: false, pre: "SET.mode='hunt';SET.max=6;SET.fill=true;SET.opt={...SET.opt,map:1}"});
const E = s => g.ev(s), J = s => JSON.parse(E(`JSON.stringify(${s})`));
let fails = 0; const ok = (c, w) => { console.log((c ? 'ok   ' : 'FAIL ') + w); if (!c) fails++ };

if (!arg('nights')) {
  /* ---- kits ---- */
  const START = J('START_KIT'), GUNKEYS = J('PW_KEYS'), MODES_ = J('Object.keys(MODES)');
  ok(GUNKEYS.length == J('APN.pw').length && GUNKEYS.every(k => J(`!!GUNS['${k}']&&HUNT_SPARE['${k}']>0`)), 'every power weapon is a gun with spare ammo: ' + J('APN.pw').join(', '));
  /* give a person a kit in this mode with these choices, and say what they hold */
  const kit = (mode, st, pw, arm, more = '{}') => J(`(()=>{const s=G.setup;G.setup={...s,mode:'${mode}',opt:{kit:0,arm:${arm},...${more}}};const e=hunters()[0];e.ap=cleanAp({...AP0,st:${st},pw:${pw}});giveStartKit(e);G.setup=s;
    return {lt:e.lt&&e.lt.k,tool:e.tool&&e.tool.k,back:e.back&&e.back.k,ammo:(e.tool&&GUNS[e.tool.k]?e.tool.ammo:0)+(e.back?e.back.ammo:0),pk:e.pk,ids:[e.lt,e.tool,e.back].filter(Boolean).map(i=>i.id),hold:e.hold.map(h=>h&&h.k)}})()`);
  const guns = k => [k.tool, k.back].filter(x => GUNKEYS.includes(x)), CAP = J('Object.fromEntries(Object.entries(GUNS).map(([k,v])=>[k,v.cap]))'), PKO = J('PK_OF'), SPARE = J('HUNT_SPARE');
  let bad = [], n = 0;
  for (let st = 0; st < START.length; st++) for (let pw = 0; pw < GUNKEYS.length; pw++) for (let arm = 0; arm < 4; arm++) for (const kr of [0, 1, 2, 3]) for (const off of ['{}', '{revolver:false,shotgun:false}']) {
    const k = kit('hunt', st, pw, arm, `{kit:${kr},items:${off}}`), want = arm == 3 ? null : GUNKEYS[arm ? arm - 1 : pw], G_ = guns(k); n++;
    const why = want ? G_.length != 1 || G_[0] != want ? 'has ' + (G_ || 'no gun') : k.ammo != CAP[want] ? 'not loaded' : k.pk[PKO[want]] != SPARE[want] ? 'no spare ammo' : '' : G_.length || k.pk.rv || k.pk.sg ? 'has a gun' : '';
    const free = START[st] == 'none' && kr < 3;   // empty hands (unless everyone gets a torch): the gun is in them
    if (why) bad.push([START[st], want, 'kit ' + kr, why].join(' '));
    else if (!k.lt && !k.tool) { if (want || START[st] != 'none') bad.push(START[st] + ': empty hands') }
    else if (want && free && k.tool != want) bad.push(START[st] + ': the gun is not in the hand');
    else if (k.tool == 'shotgun' && k.lt) bad.push(START[st] + ': shotgun and a light in the hands');
    if (new Set(k.ids).size != k.ids.length) bad.push('two things with one number');
  }
  ok(!bad.length, `hunt: all ${n} mixes of hand, gun and host's choices give exactly the gun meant, loaded, with spares` + (bad.length ? ': ' + bad.slice(0, 6).join('; ') : ''));
  const a = kit('hunt', 0, 0, 0), b = kit('hunt', 0, 1, 0), c = kit('hunt', 5, 1, 0), d = kit('hunt', 1, 1, 0), s = kit('hunt', 2, 0, 0);
  ok(a.lt == 'torch' && a.tool == 'revolver', 'torch and revolver: one in each hand');
  ok(b.lt == 'torch' && b.back == 'shotgun' && !b.tool, 'torch and shotgun: the shotgun over the back');
  ok(c.lt == 'torch' && c.back == 'shotgun', 'an empty revolver for the hand makes room for a torch in a hunt');
  ok(d.tool == 'shotgun' && !d.lt && !d.back, 'nothing in the hand: the shotgun is in it');
  ok(s.tool == 'stick' && s.back == 'revolver', 'a stick in the hand: the revolver in its holster');
  bad = [];
  for (const m of MODES_) if (m != 'hunt') for (let st = 0; st < START.length; st++) for (let arm = 0; arm < 4; arm++) {
    const k = kit(m, st, 1, arm), g0 = GUNKEYS.includes(START[st]);
    if (k.back || guns(k).length != (g0 ? 1 : 0) || k.ammo || k.pk.rv || k.pk.sg || START[st] == 'none' && (k.tool || k.lt)) bad.push(m + ' ' + START[st]);
  }
  ok(!bad.length, 'every other mode: as before, no power weapon and guns empty' + (bad.length ? ': ' + bad.join('; ') : ''));

  /* ---- people ---- */
  const R = J(`Array.from({length:400},()=>{const a=newAp();return [a.st,a.pw,a.so,a.sg]}).concat(Array.from({length:400},()=>{const a=randAp();return [a.st,a.pw,a.so,a.sg]}))`);
  ok(R.every(r => START[r[0]] != 'none'), 'someone new never starts with empty hands');
  ok(GUNKEYS.every((_, i) => R.filter(r => r[1] == i).length > 800 / GUNKEYS.length * .7), 'power weapons are given out evenly');
  ok([0, 1, 2].every(i => R.slice(0, 400).some(r => r[2] == i) && R.slice(0, 400).some(r => r[3] == i)), 'and the belt and head gear of someone new are random too');
  const old = J(`Array.from({length:60},()=>cleanAp(pwGive({st:0,h:1})).pw)`);
  ok(old.includes(0) && old.includes(1), 'saved before power weapons: one is given at random');
  ok(E(`cleanAp(pwGive({st:0,pw:1})).pw`) == 1 && E(`cleanAp(pwGive({st:0},1)).pw`) == 1 && E('pwGive(null)') === null, 'one already picked stays; this device\'s stays for an account that has none');
  ok(J(`[{},{pw:'x'},{pw:99},{pw:-4},{pw:null}].map(a=>cleanAp(a).pw)`).every(v => v >= 0 && v < GUNKEYS.length), 'a look from an old page, or a bad one, always has a power weapon');

  /* ---- again: back after dying, late, bots ---- */
  ok(E('G.setup.mode') == 'hunt' && E('hunters().length') >= 4, 'a night of Hunt with bots: ' + E('hunters().length') + ' people');
  ok(E(`hunters().slice(1).every(h=>{const k=PW_KEYS[h.ap.pw];return [h.tool,h.back].some(t=>t&&t.k==k&&t.ammo==GUNS[k].cap)})`), 'every bot has its own power weapon, loaded');
  const r = J(`(()=>{const h=hunters()[1],id=h.id;h.ap=cleanAp({...h.ap,st:0,pw:1});G.items.push({id:46000+id,k:'shotgun',ammo:0,p:[0,0,0]});respawnH(h);const e=hunters().find(x=>x.id==id);
    const L=[e.lt,e.tool,e.back,e.nvg,e.helm].filter(Boolean);return {back:e.back&&e.back.k,ammo:e.back&&e.back.ammo,sg:e.pk.sg,twice:L.filter(i=>G.items.some(x=>x.id==i.id)).length}})()`);
  ok(r.back == 'shotgun' && r.ammo == 2 && r.sg == SPARE.shotgun, 'back after dying: armed the same way again');
  ok(r.twice == 0, 'and nothing they carry has the number of something lying about');
  const l = J(`(()=>{const e=mkLate({id:77,name:'Late',ap:cleanAp({...AP0,pw:0})},[0,0,0],0);return {t:e.tool&&e.tool.k,a:e.tool&&e.tool.ammo,rv:e.pk.rv,lit:e.lt&&e.lt.lit}})()`);
  ok(l.t == 'revolver' && l.a == 6 && l.rv == SPARE.revolver && l.lit, 'someone coming in late: armed too');

  /* ---- use: it comes, they take the gun in hand ---- */
  for (const [st, pw, w] of [[0, 1, 'shotgun off the back'], [2, 0, 'revolver out of the holster']]) {
    const u = J(`(()=>{const h=hunters()[1],m=monsters()[0];h.ap=cleanAp({...h.ap,st:${st},pw:${pw}});giveStartKit(h);h.act=null;h.use=null;h.st=0;setState(h,'ok');h.pos=[...h.pos];h.life=maxLife(h);
      for(let i=0;i<40&&h.back;i++){h.ai.threat={p:[...m.pos],v:[0,0,0],t:G.t,id:m.id,see:1};gearStep(h,.05)}return {tool:h.tool&&h.tool.k,ammo:h.tool&&h.tool.ammo,lt:!!h.lt}})()`);
    ok(u.tool == (pw ? 'shotgun' : 'revolver') && u.ammo > 0, 'an AI person takes the ' + w + ' when it comes');
  }
  ok(E(`(()=>{const h=hunters()[1];h.ap=cleanAp({...h.ap,st:2,pw:0});giveStartKit(h);h.lt=null;const a=slingFor(h);return a&&a.a=='sling'&&/revolver/.test(a.s)&&/stick/.test(a.s)})()`), 'the prompt says which gun is drawn and what is dropped');
  /* a shot from a friend: they run from whoever did it, and go on (a missing direction once froze them, and the monster beside them, for good) */
  E(`(()=>{const [a,b]=hunters();setState(b,'ok');b.anim=null;b.act=null;b.st=0;b.life=maxLife(b);b.ai.gone=0;b.ai.fear=.3;friendly(a,b)})()`);
  ok(E(`(()=>{const b=hunters()[1],p=[...b.pos];for(let i=0;i<60;i++){T0+=.05;logic(.05)}return okNum(b.vel[0]+b.look+b.pos[0]+b.ai.ga)&&dist2(b.pos,p)>1})()`), 'shot by a friend: they run off, never frozen');
  ok(E(`(()=>{const m=monsters()[0];m.look=NaN;m.vel=[NaN,0,NaN];T0+=.05;logic(.05);return okNum(m.look+m.vel[0]+m.pos[0])})()`), 'one bad number never holds the monster still');
  ok(E(`(()=>{const s=G.setup;G.setup={...s,opt:{...s.opt,tough:1,arm:0}};const a=monLife();G.setup={...s,opt:{...s.opt,tough:1,arm:3}};const b=monLife();G.setup={...s,mode:'classic'};const c=monLife();G.setup=s;return a==Math.round(b*HUNT_LIFE)&&b==c})()`), 'the monster is stronger only in a hunt with guns');
} else {
  /* ---- how hunts go ---- */
  const N = +arg('nights'), LEN = +arg('len', 20), rows = [];
  for (let i = 0; i < N; i++) {
    E(`paused=false;menuScene();window.__seed(${i * 7919 + 11});SET.role='h';SET.soloWho='ai';SET.mon=1;SET.fill=true;SET.max=${+arg('ppl', 6)};hostGame(1);SET.mode='hunt';SET.len=${LEN};SET.wake=0;SET.opt={...SET.opt,map:1,tough:1,arm:${+arg('arm', 0)},hard:${+arg('hard', 1)}};startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}paused=false;G.me.ai=mkHumAI(G.me.id);0`);
    if (arg('life')) E(`for(const m of monsters())m.life=m.maxLife=Math.round(${+arg('life')}*700*1.1)`);
    const t0 = Date.now(); let first = null, low = 1;
    for (let k = 0; k < LEN * 60 * 20 && !E('G.winner'); k += 20) { E(`for(let i=0;i<20&&!G.winner;i++){T0+=.05;logic(.05)}0`); const m = J(`(()=>{const m=monsters()[0];return [G.t,m.life/m.maxLife]})()`); if (m[1] < 1 && first == null) first = m[0]; low = Math.min(low, m[1]); if (arg('log') && k % 1200 == 0) console.log('  ' + (m[0] / 60).toFixed(1) + ' min', (m[1] * 100 | 0) + '%', J('hunters().map(h=>{const g=[h.tool,h.back].find(x=>x&&GUNS[x.k]),m=monsters()[0];return (g?g.ammo:"-")+"+"+h.pk.rv+"/"+h.pk.sg+(alive(h)?"":"x")+" "+(h.ai&&h.ai.why||"")+" "+Math.round(dist2(h.pos,m.pos))+"m"})').join(' | '), J('monsters().map(m=>m.state+" "+(m.ai&&m.ai.mode||m.ai&&m.ai.why||""))').join()) }
    const r = J(`({t:G.t,w:G.winner||'?',ml:monsters()[0].maxLife,dn:Object.values(G.md.dn).reduce((a,b)=>a+b,0),sd:hunters().map(h=>Math.round(h.sd||0)),rv:hunters().map(h=>h.pk.rv+'/'+h.pk.sg)})`);
    rows.push({...r, first}); console.log(`night ${i}: ${r.w} at ${(r.t / 60).toFixed(1)} min (first hit ${first == null ? '-' : (first / 60).toFixed(1)}), life ${r.ml}, lowest ${(low * 100) | 0}%, people died ${r.dn} times, harm ${r.sd.join(' ')}, left ${r.rv.join(' ')} [${((Date.now() - t0) / 1000) | 0} s]`);
  }
  console.log(`winners: ${rows.map(r => r.w).join(', ')}; mean end ${(rows.reduce((s, r) => s + r.t, 0) / rows.length / 60).toFixed(1)} min`);
}
await g.close();
if (!arg('nights')) console.log(fails ? fails + ' FAILED' : 'hunt arms ok');
process.exit(fails || process.exitCode ? 1 : 0);
