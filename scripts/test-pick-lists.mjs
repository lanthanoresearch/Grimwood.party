// What people pick and what they start with (docs/work/character-lists.md, owner messages 317 to 324), in the real game
// without a browser: every look from before becomes the right new one; every rule of a game with either preference puts
// exactly one thing in the hands of people, bots and guests; a hunt always starts with the gun unless guns are off; "nothing"
// takes things and never clothes; nobody has a belt thing they did not pick; the points have a page of their own; the Gatling
// gun is there as often as its choice says, never at Off, and as it always was when nobody chose; nothing but the guns is
// called a power item anywhere.
//   node scripts/test-pick-lists.mjs
import {bootNode} from './lib-node-game.mjs'; import {readFileSync, readdirSync} from 'node:fs'; import {join, dirname} from 'node:path'; import {fileURLToPath} from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), g = await bootNode({role: 'h', seed: 5});
const J = s => JSON.parse(g.ev(`JSON.stringify(${s})`)); let fails = 0;
const ok = (v, what, more) => { console.log((v ? '  ok   ' : '  FAIL ') + what + (v || more == null ? '' : ': ' + JSON.stringify(more).slice(0, 400))); if (!v) fails++ };
const clean = a => J(`cleanAp(${JSON.stringify(a)})`), worn = (a, o = {}) => J(`wornAp(cleanAp(${JSON.stringify(a)}),${JSON.stringify(o)})`);

/* ---- 1. looks from before ---- */
/* what the game before made of a look on an ordinary night (39e-wear-rules as it was, every power item allowed) */
const OLD = `(L=>{const P={sg:['hat',null],fg:['f',null],op:['ol',[0,2,6]],hp:['st',[0,5,6,7]],bp:['so',[0,2]]},N=[['sg',a=>a.sg==2,'hat'],['sg',a=>a.sg==2,'f',[9]],['f',a=>[2,3,4,9].includes(a.f),'hat'],['fg',a=>a.fg>0,'f',[1,2,3,5,6,7,8,9]],['fg',a=>a.fg>0,'hat',[2,4,6,7]]];
 return L.map(x=>{const o={hat:0,sg:0,f:0,fg:0,ol:0,op:0,st:0,hp:0,so:0,bp:0,...x};
  if(o.sg==1||o.sg==3){if(!o.fg)o.fg=o.sg==1?1:2;o.sg=0}
  for(const f in P){const [k,as]=P[f];if(!as)continue;const i=as.indexOf(o[k]);if(i>0){if(!o[f])o[f]=i;o[k]=0}}
  const st=o.st;for(const f in P){const [k,as]=P[f];if(o[f]&&as){o[k]=as[o[f]];o[f]=0}}
  for(const [,on,off,of] of N)if(on(o)&&(!of||of.includes(o[off])))o[off]=0;return{...o,st0:st}})})`;
const cross = o => Object.entries(o).reduce((L, [k, n]) => L.flatMap(x => Array.from({length: n}, (_, i) => ({...x, [k]: i}))), [{}]);
for (const [what, L, K] of [['head and face', cross({sg: 4, fg: 3, hat: 9, f: 10}), ['sg', 'fg', 'hat', 'f']], ['over the shirt', cross({ol: 8, op: 3}), ['ol']], ['the belt', cross({so: 3, bp: 2}), ['so']]]) {
  const bad = J(`(()=>{const L=${JSON.stringify(L)},O=${OLD}(L);return L.map((x,i)=>{const w=wornAp(cleanAp(x));return ${JSON.stringify(K)}.every(k=>w[k]==O[i][k])?0:[x,O[i],w]}).filter(x=>x).slice(0,2)})()`);
  ok(!bad.length, `${what}: all ${L.length} looks from before keep what they wore`, bad);
}
{ /* hands: the same thing in them as before, but the decoy, which is on the belt now */
  const bad = J(`(()=>{const L=${JSON.stringify(cross({st: 15, hp: 4}))},O=${OLD}(L);return L.map((x,i)=>{const o=O[i],c=cleanAp(x),w=wornAp(c),dec=o.st==7,want=dec?o.st0:o.st;
   return w.st==want&&c.pg==(o.st==5||o.st==6?1:0)&&c.hp==(o.st==6?2:1)&&c.st==o.st0&&c.bo==(dec||x.st==7?3:0)?0:[x,o.st,c.st,c.hp,c.pg,c.bo,w.st]}).filter(x=>x).slice(0,3)})()`);
  ok(!bad.length, 'the hands: every pair from before: gun picked: gun preferred; decoy: on the belt, the other thing in the hands; neither: a revolver kept for hunts', bad);
}
const N = clean({}); ok(N.hp == 1 && N.pg == 0 && N.st == 0 && !N.bo && !N.so, 'somebody new: a torch rather than their revolver, nothing on the belt', N);
ok(!['op', 'bp'].some(k => k in N), 'no second list is kept for the coat or the belt');
{ const bad = J(`(()=>{const B=[];for(let i=0;i<4000;i++){const a=randAp(random,i&1),b=JSON.stringify(a);
   if(!(a.hp==1||a.hp==2||a.hp==4))B.push('no gun');if(JSON.stringify(cleanAp(JSON.parse(b)))!=b)B.push(['changes when cleaned again',b,cleanAp(JSON.parse(b))]);
   if(a.sg&&a.hat||a.fg&&a.f&&![2,3,4,9].includes(a.f))B.push(['two of a kind',b]);
   for(const o of [{},{kit:1},{kit:5},{hunt:1}]){const w=wornAp(a,o),z=wornAp(cleanAp(JSON.parse(JSON.stringify(w))),o);if(JSON.stringify(z)!=JSON.stringify(w))B.push(['a worn look sent and worn again',o,w,z])}
   for(const [k,v] of Object.entries(a))if(APN[k]&&!APN[k][v])B.push([k,v])}return B.slice(0,3)})()`);
  ok(!bad.length, '4000 people at random: always a gun, one of a kind, the same after saving and sending, also as worn', bad) }
{ /* saved, sent, undone; and through a page from before, which knows nothing of the preference */
  const a = clean({st: 8, hp: 2, pg: 1, bo: 2, so: 1}), b = clean({...a, pg: 0});
  ok(a.pg == 1 && b.pg == 0 && b.st == 8 && b.hp == 2 && b.bo == 2 && clean(JSON.parse(JSON.stringify(b))).pg == 0, 'the preference is kept beside both things');
  const {pg, bo, ...old} = a; ok(clean(old).pg == 1 && clean(old).hp == 2, 'without it (an older page) a gun counts as preferred'); const {hp, ...older} = old; ok(clean(older).pg == 0 && clean(older).hp == 1, 'and without a gun the other thing'); }
{ /* saved and sent (outAp): the same person back; and an older page, which gives anybody with an hp that gun, gives it only to who prefers it */
  const bad = J(`(()=>{const B=[];for(let i=0;i<2000;i++){const a=randAp(random,1),w=JSON.parse(JSON.stringify(outAp(a)));if(JSON.stringify(cleanAp(w))!=JSON.stringify(a))B.push([a,w]);if(JSON.stringify(outAp(w))!=JSON.stringify(w))B.push('sent twice');
   if((w.hp>0)!=(a.pg>0)||w.hp&&w.hp!=a.hp)B.push(['old page',a.hp,a.pg,w.hp]);const {pg,bo,gn,...o}=w,c=cleanAp(o);if(c.pg!=a.pg||a.pg&&c.hp!=a.hp||c.st!=a.st)B.push(['back from an old page',a,c])}return B.slice(0,3)})()`);
  ok(!bad.length, 'saved, sent, and through an older page and back: the same thing in their hands', bad) }
{ const r = J(`(()=>{const B=[],pick=(a,k,i)=>cleanAp(putOn(a,k,i));let a=cleanAp({hat:2});a=pick(a,'sg',2);B.push([a.sg,a.hat]);a=pick(a,'hat',4);B.push([a.sg,a.hat]);a=pick(a,'fg',1);B.push([a.hat,a.fg]);a=pick(a,'hat',6);B.push([a.hat,a.fg]);a=pick(a,'fg',2);a=pick(a,'f',3);B.push([a.f,a.fg]);a=pick(a,'sg',2);a=pick(a,'f',9);B.push([a.f,a.sg,a.fg]);a=pick(a,'hat',1);a=pick(a,'fg',1);B.push([a.hat,a.fg,a.f]);return B})()`);
  ok(JSON.stringify(r) == '[[2,0],[0,4],[0,1],[6,0],[3,0],[9,0,0],[1,1,0]]', 'picking one puts away the others of its kind, and what cannot be worn with it (no goggles over a mask that is over the eyes: owner message 471)', r); }

/* ---- 2. what they start with ---- */
/* one main thing at the most: [light, thing in the hands], the belt, the head */
const kit = (a, o) => J(`(()=>{const e={...G.me,id:9000,ap:cleanAp(${JSON.stringify(a)})};giveStartKit(e,${JSON.stringify(o)});return{m:[e.lt&&e.lt.k,e.tool&&e.tool.k].filter(x=>x),so:(e.pk.tq|0)+'/'+(e.pk.med|0),hd:[e.helm&&e.helm.k,e.nvg&&e.nvg.k],bo:e.ap.bo,fg:e.pk.fg??null,hf:e.pk.hf|0,w:Object.fromEntries(['hat','sg','f','ol','top','sh','gl','sc','fg'].map(k=>[k,e.ap[k]]))}})()`);
const ST = J('START_KIT'), HAND = k => ({flashlight: 'flash', none: undefined})[k] ?? (k == 'none' ? undefined : k); let bad = [];
const RULES = [[{}, 'any'], [{kit: 0}, 'any'], [{kit: 4}, 'any'], [{kit: 1}, 'no'], [{kit: 2}, 'no'], [{kit: 3}, 'no'], [{kit: 5}, 'none']];
for (const st of ST.keys()) if (st < 5 || st > 7 && st < 15) for (const hp of [1, 2, 4]) for (const pg of [0, 1]) for (const [o, r] of RULES) for (const hunt of [0, 1]) {
  const a = {st, hp, pg, so: 2, bo: st % 4, sg: 2, ol: 2, f: 0, fg: 1, gl: 1, sc: 1}, k = kit(a, {...o, hunt}), gun = [0, 'revolver', 'shotgun', 0, 'rifle'][hp];
  const want = r == 'none' ? undefined : r == 'any' && (pg || hunt) ? gun : HAND(ST[st]);
  if (k.m.length > 1 || k.m[0] !== want) bad.push([ST[st], gun, pg, o, hunt, k.m]);
  if (r != 'none' && (k.so != '0/1' || k.hd.join() != 'helm,nvg' || k.bo != st % 4)) bad.push(['the belt and the head come along', o, k]);
  if (r == 'none' && (k.so != '0/0' || k.bo || k.fg != null || k.hf || k.hd.join() != 'helm,' || k.w.sg != 2 || k.w.ol != 2 || k.w.gl != 1 || k.w.sc != 1)) bad.push(['nothing takes the things and leaves the clothes', k]);
}
ok(!bad.length, 'every thing x gun x preference x rule x hunt: exactly the one thing in the hands, the belt and the clothes as they should be', bad.slice(0, 4));
{ const k = kit({st: 3, hp: 1, pg: 0, bo: 4, so: 0}, {}), w = J(`(()=>{const e={...G.me,id:9001,ap:cleanAp({st:3,hp:1,pg:0,bo:4,so:0})};giveStartKit(e,{});return (e.hip||[]).map(x=>x.k).join()+'|'+(e.pk.map||'')})()`); ok(k.m[0] == 'rock' && k.bo == 4 && w.startsWith('map|'), 'the map of the area rides on the belt, not in the hands', [k, w]) }
{ const o = {items: Object.fromEntries(['shotgun', 'revolver', 'knife', 'med', 'helm', 'flash', 'nvg'].map(k => [k, false]))}, k = kit({hp: 2, pg: 1, so: 2, sg: 2, fg: 1}, o); ok(k.m[0] == 'shotgun' && k.so == '0/1' && k.hd.join() == 'helm,nvg', 'what does not lie in the woods can still be brought', k) }
bad = []; for (const [o] of RULES) for (const bo of [0, 1, 2, 3]) for (const so of [0, 1, 2]) for (const fg of [true, false, undefined]) { const k = kit({bo, so, pg: bo & 1}, {...o, fg}); const w = o.kit == 5 ? [0, 0] : [bo, so];
  if ((k.fg != null) != (w[0] == 1) || (k.hf > 0) != (w[0] == 2) || k.bo != w[0] || k.so != ['0/0', '1/0', '0/1'][w[1]]) bad.push([o, bo, so, fg, k]) }
ok(!bad.length, 'nobody has a belt thing they did not pick, whatever an old setup says', bad.slice(0, 3));
{ /* the host cannot choose for your power items; only no guns, or one basic thing for everybody */
  const R = J(`(()=>{const e={...G.me,id:9050},o={};for(const kit of [0,1,6,7,8,5]){e.ap=cleanAp({st:3,hp:2,pg:1,so:1,bo:2});giveStartKit(e,{kit});o[kit]=[e.lt&&e.lt.k,e.tool&&e.tool.k,e.fh&&e.fh.k,(e.pk.fg||0)>0,e.pk.tq||0]}return o})()`);
  ok(R[0][1] == 'shotgun' && R[1][1] == 'rock', 'the host can only say no guns, not pick your power item', R);
  ok(R[6][0] == 'torch' && !R[6][1] && R[7][0] == 'flash' && R[8][2] == 'flaregun' && R[8][3] && !R[5][0] && !R[5][4], 'or give everybody a torch, a flashlight, a flare gun, or nothing', R) }

/* ---- 3. whole nights: cast, joined late, a new life, saved and taken up again ---- */
const night = (mode, o) => { g.ev(`SET.mode='${mode}';SET.max=12;SET.fill=true;SET.opt=optNow({...SET.opt,...${JSON.stringify(o)}});ME.ap=cleanAp({...ME.ap,st:8,hp:2,pg:0,bo:0});{const c=JSON.parse(JSON.stringify(ME.ap)),q=splitAp(c);ME.saved=c;for(const L of [ME.savedLo,ME.loadouts])if(L)for(const l of L)l.ap=q.l}hostGame(1);startNight();for(let i=0;i<40&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}paused=false;0`);
  return J(`(()=>{const L=e=>[e.lt&&e.lt.k,e.tool&&e.tool.k].filter(x=>x),out={start:hunters().map(L)};const h=hunters().find(e=>e.ai);
   const e=mkLate({id:7001,own:null,name:'Ruth',ap:JSON.parse(JSON.stringify(cleanAp({st:9,hp:1,pg:0})))},[4,surf(4,4,99),4],0);out.late=L(e);const s=JSON.parse(JSON.stringify(G.setup));
   const u=mkLate({id:h.id,own:null,name:h.name,ap:JSON.parse(JSON.stringify(h.ap))},[4,surf(4,4,99),4],0);out.life=L(u);out.was=L(h);out.saved=s.opt.hunt;out.ai=s.ents.filter(d=>d.ai&&!d.mon).map(d=>wornAp(cleanAp(d.ap),s.opt).st);return out})()`) };
{ const n = night('hunt', {kit: 0}); ok(n.start.length > 8 && n.start.every(m => m.length == 1 && /revolver|shotgun/.test(m[0])), 'a hunt: everybody, bots too, starts with a gun', n.start); ok(n.late[0] == 'revolver' && n.life.join() == n.was.join() && n.saved == 1 && n.ai.every(s => s == 5 || s == 6), 'also who joins late or comes back, and in the night as it is saved', n);
  ok(J(`G.me.tool&&G.me.tool.k`) == 'shotgun', 'you too, though you prefer the knife') }
{ const n = night('hunt', {kit: 1}); ok(n.start.every(m => m.length < 2 && !/revolver|shotgun/.test(m[0])) && n.late[0] == 'bat', 'a hunt without guns: the other thing', n) }
{ const n = night('classic', {kit: 5}); ok(n.start.every(m => !m.length) && !n.late.length, '"nothing": nobody has anything, late or not', n) }
{ const n = night('classic', {kit: 0}); ok(n.start.every(m => m.length < 2) && n.late[0] == 'bat' && J(`G.me.tool&&G.me.tool.k`) == 'knife', 'an ordinary night: what you prefer', n) }

/* ---- 4. AI people are about who they were ---- */
{ const m = J(`(()=>{let n=6000,helm=0,gog=0,gun=0,med=0,out=0,big=0;for(let i=0;i<n;i++){const a=aiAp(),w=wornAp(cleanAp(a));helm+=w.sg==2;gog+=w.fg>0;gun+=w.st==5||w.st==6;med+=w.so>0;out+=w.bo>0;big+=w.ol==2||w.ol==6}return{helm,gog,gun,med,out:out/n,big:big/n}})()`);
  ok(!m.helm && !m.gog && !m.gun && !m.med && m.out > .1 && m.out < .2 && m.big > .1 && m.big < .18, 'no helmets, goggles or guns on every other of them; now and then something to pull out', m) }

/* ---- 5. a game's options from before, and saved setups ---- */
{ const r = J(`[undefined,0,1,2,3,4,5].map(k=>optNow({kit:k,fg:false,leg:k===undefined?undefined:k}))`);
  ok(r.map(o => o.kit).join() == '0,0,1,1,1,0,5', 'old rules become the nearest one', r.map(o => o.kit)); ok(r.every(o => o.fg === true) && r.map(o => o.leg).join() == '1,1,1,2,3,4,1' && r.map(o => (o.items || {}).lmg === false).join() == 'false,true,false,false,false,false,false', 'the flare switch of old setups changes nothing; how many legendary things keeps its choice; an old Gatling gun Off is that one switched off (owner message 479)', r.map(o => [o.leg, o.items]));
  g.ev(`SET.opt=optNow({kit:5,leg:4});window.__p=presetOf();SET.opt=optNow({});LB.host=true;try{presetLoad({n:'x',s:JSON.parse(JSON.stringify(window.__p))})}catch(e){}0`); ok(J('[SET.opt.kit,SET.opt.leg]').join() == '5,4', 'a saved setup keeps both', J('SET.opt')); ok(J('[lobCfg().opt.kit,lobCfg().opt.leg]').join() == '5,4', 'and they are sent to everybody in the lobby') }

/* ---- 6. the Gatling gun ---- */
{ const n = 20000, m = J(`(()=>{const s=SEED,R={};let sent=0;for(let i=0;i<${n};i++){const c='g'+i;SEED=codeSeed(c);const was=mgLuck({nb:2,na:2});for(const [v] of MG_ODDS)R[v]=(R[v]||0)+mgLuck({nb:2,na:2,leg:v});SEED=s;if((legNow({nb:2,na:2,leg:1},c)==2)!=was)sent++}SEED=s;return{R,sent}})()`), pc = v => +(100 * m.R[v] / n).toFixed(1);
  console.log('       of', n, 'nights: ' + J('MG_ODDS').map(([v, , t]) => t + ' ' + pc(v) + '%').join(', '));
  ok(m.R[0] === 0 && m.R[2] == n && m.R[3] > 0 && m.R[3] < m.R[1] * .5 && m.R[1] < m.R[4] * .7 && m.R[1] > n * .3 && m.R[4] < n * .75, 'each step is plainly more often than the one before; Off is none, All is every night', m.R); ok(!m.sent, 'the setup that is sent says the same', m);
  const lies = (o, n) => J(`(()=>{const out=[];for(let i=0;i<${n};i++){SET.opt=optNow(${o});const s=castNight().setup;loadWorld(s.seed,s.opt);out.push([s.opt.leg,G.items.filter(x=>x.k=='lmg').length])}return out})()`);
  const off = lies('{leg:0,lg:1}', 2), on = lies('{leg:2}', 2), mid = lies('{leg:4}', 4); ok(off.every(x => x.join() == '0,0') && on.every(x => x.join() == '2,1') && mid.every(x => x.join() == '0,0' || x.join() == '2,1'), 'and it really lies in the woods, once, on those nights and on no other', {off, on, mid});
  ok(J(`(()=>{SET.opt=optNow({kit:1,leg:2});return castNight().setup.opt.leg})()`) == 2, '"No guns" is about the start only') }

/* ---- 7. the screen ---- */
{ const T = J('CTABS.map(t=>t[0])'); ok(T[0] == 'name' && T.indexOf('points') == 2 && !T.includes('over') && T.length <= 12, 'Name is first and Points is an early page; Top and Over it are one', T); ok(J(`tabKeys('points')`).join() == J('FEATK').join() && !J(`tabKeys('body')`).some(k => J('FEATK').includes(k)), 'the points are on it, and only there');
  const F = J(`lookFields().filter(f=>f.type=='gear'||f.type=='pref').map(f=>[f.k,f.group,[...(f.list||f.opts.map((_,i)=>i)).map(i=>f.k+i),...(f.also?f.also[1].map(i=>f.also[0]+i):[]),...((f.more||[]).flatMap(([k,a])=>a.map(i=>k+i)))]])`), of = t => F.filter(f => f[1] == t).map(f => f[0]).join();
  ok(of('top') == 'top,ol' && of('head') == 'hat' && of('mask') == 'f,sc' && of('held') == 'pg,hp,st' && of('belt') == 'so,bo', 'one list per kind; two picks in the hands and which you prefer; two lists on the belt', F.map(f => f.slice(0, 2)));
  const all = new Set(F.flatMap(f => f[2])), need = J(`[...APN.hat.map((_,i)=>'hat'+i),'sg2',...APN.f.map((_,i)=>'f'+i),'fg1','fg2',...APN.ol.map((_,i)=>'ol'+i),...APN.top.map((_,i)=>'top'+i),...APN.st.map((_,i)=>'st'+i).filter((_,i)=>i<5||i>7&&i<15),'hp1','hp2','hp4',...APN.so.map((_,i)=>'so'+i),...APN.bo.map((_,i)=>'bo'+i),...APN.gl.map((_,i)=>'gl'+i),...APN.sh.map((_,i)=>'sh'+i)]`).filter(k => !all.has(k));
  ok(!need.length && !all.has('hp0'), 'everything there was to pick can still be picked, and there is no "no gun"', need) }

/* ---- 8. words ---- */
{ const L = []; const look = (f, t) => t.replace(/\/\*[^]*?\*\//g, c => c.replace(/[^\n]/g, '')).split('\n').forEach((x, i) => { if (/power item/i.test(x) && !/gun/i.test(x)) L.push(f + ':' + (i + 1) + ' ' + x.trim().slice(0, 80)); if (/flare gun and a flare for everybody|everybody has a flare gun|legendary gun:/i.test(x)) L.push(f + ':' + (i + 1) + ' ' + x.trim().slice(0, 80)) });
  for (const f of readdirSync(join(root, 'src/js'))) look(f, readFileSync(join(root, 'src/js', f), 'utf8')); look('body.html', readFileSync(join(root, 'src/html/body.html'), 'utf8'));
  ok(!L.length, 'only guns are called power items, and nobody is promised a flare gun', L) }
console.log(fails ? fails + ' failed' : 'pick lists ok'); await g.close(); process.exit(fails ? 1 : process.exitCode || 0);
