// What people carry (docs/work/slots.md, src/js/39m-slots.js): hands, back, belt. First every rule by name, then thousands of random
// orders of taking, swapping, belt in and out, throwing, using, dropping, being hurt, losing an arm, being held, knocked down, dying,
// saving and taking up again; after every one of them everything must be in exactly one place, on the host and as a guest's page has it.
// Node only. Usage: node scripts/test-slots.mjs [orders=1500] [seed=1]
import {nodeSim} from './lib-node-sim.mjs';
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').split('=')[1];
const N = +arg('orders') || 1500, SEED = +arg('seed') || 1, only = arg('only');
let fails = 0;
const check = (ok, what, more) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${ok || more === undefined ? '' : '   ' + JSON.stringify(more)}`); if (!ok) fails++ };
const S = nodeSim({seed: 'USE', land: 1, ai: 0, rand: SEED}), E = S.ev, J = S.json;
E(`{let p=null;const hit=q=>{const c=collide([...q],.6);if(Math.hypot(c[0]-q[0],c[2]-q[2])>.01)return 1;let n=0;solids(q[0],q[2],4,c=>{for(const r of c.rocks)if(Math.hypot(r.x-q[0],r.z-q[2])<4)n=1});for(const i of G.items)if(dist2(i.p,q)<4)n=1;treesNear(q[0],q[2],t=>{if(Math.hypot(t.x-q[0],t.z-q[2])<3)n=1});return n};
 for(let i=0;i<900&&!p;i++){const a=i*2.4,r=20+i*.5,q=[Math.sin(a)*r,0,Math.cos(a)*r];q[1]=terrainH(q[0],q[2]);if(maskAt(q[0],q[2],2)<.2&&maskAt(q[0],q[2],0)<.2&&waterAt(q[0],q[2])==null&&!hit(q))p=q}window.__P=p}
G.items.length=0;looseFor=()=>null;branchFor=()=>null;
/* one person, just as the order says, with nothing lying about */
window.__set=o=>{const h=G.me;G.items=[];Object.assign(h,{pos:[...__P],vel:[0,0,0],ground:true,wound:[0,0,0,0],brk:[0,0,0,0],limb:[1,1,1,1],cut:[0,0,0,0],headless:0,torn:null,life:100,en:100,seat:null,sore:0,bal:0,stum:0,act:null,use:null,anim:null,dis:0,cd:0,usedE:0,wL:null,wsw:false,by:null,kst:0,dz:0,fl:0,look:0,yaw:0,pitch:0,tool:null,lt:null,back:null,wt:null,hip:[],fh:null,nvg:null,helm:null,belt:1,sleeve:1,jp:0,aq:0,prone:false,crouch:false,ask:null,asking:null,frozen:0});h.rig.rag=null;
 h.pk={med:0,rv:0,sg:0,tq:0,hf:0};h.ap=wornAp(cleanAp({...AP0}));setState(h,'ok');for(const k in o)k=='pk'?Object.assign(h.pk,o.pk):h[k]=o[k];refreshHold(h);__step(2);return h};
window.__n=8e5;window.__mk=(k,x)=>({id:__n++,k,...(k=='revolver'?{ammo:6}:k=='shotgun'?{ammo:2}:k=='lmg'?{ammo:90}:k=='flaregun'?{ammo:3}:k=='torch'?{fuel:200,lit:0}:k=='flash'?{fuel:200,lit:0}:k=='flare'?{fuel:HFL.T,lit:0}:{}),...x});
/* a thing on the ground beside them */
window.__lay=(k,x,d=.6)=>{const h=G.me,a=random()*TAU,i=__mk(k,x);i.p=[h.pos[0]+Math.sin(a)*d,0,h.pos[2]+Math.cos(a)*d];i.p[1]=surf(i.p[0],i.p[2],h.pos[1]+1)+.05;i.yaw=0;G.items.push(i);return i};
window.__step=(n=1,I={})=>{const h=G.me;for(let i=0;i<n;i++)simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,...I,...(i&&n>1?{sb:0,sh:0,g:0,x:0,f:0,thr:0,atk:I.hold?I.atk:0}:{})}});return 0};
/* what they have, by place: the kinds */
window.__is=()=>{const h=G.me,k=t=>t?t.k:'';return{hands:k(h.fh)||k(h.tool),tool:k(h.tool),lt:k(h.lt),back:k(h.back),wait:k(h.wt),belt:[...h.hip.map(k),...(fgHas(h)?['flaregun:'+fgN(h)]:[]),...(hfN(h)?['flare:'+hfN(h)]:[]),...(h.pk.med?['med:'+h.pk.med]:[]),...(pkTq(h)?['tq:'+pkTq(h)]:[])].sort().join(' '),ground:G.items.filter(i=>dist2(i.p,h.pos)<6).map(k).sort().join(' '),loops:loopsOf(h)}};
window.__say=()=>{const x=interact(G.me);return x&&x.a=='take'?x.s:null};
/* walk up and take it */
window.__take=(k,x)=>{__lay(k,x);const s=__say();G.me.usedE=0;__step(1,{use:1});__step(26);return s};
window.__swim=f=>{const h=G.me,w=waterStep;waterStep=()=>{};Object.defineProperty(h,'wsw',{get:()=>true,set(){},configurable:true,enumerable:true});try{f()}finally{waterStep=w;delete h.wsw;h.wsw=false}};
window.__back=()=>{__step(1,{sb:1});__step(24)};window.__belt=(c=1)=>{__step(1,{sh:typeof c=='string'?beltCode(c):c});__step(20)};
/* everything there is, counted: by kind, and every number once */
window.__all=()=>{const C={},id=new Set(),dbl=[];let am=0,sh=0;const add=(t,w)=>{if(!t)return;if(t.k!='flaregun'||w!='fh')C[t.k]=(C[t.k]||0)+1;if(t.id!=null){if(id.has(t.id))dbl.push(t.k+'#'+t.id+' '+w);id.add(t.id)}if(GUNS[t.k])am+=t.ammo|0;if(t.k=='flaregun'&&w!='fh')sh+=t.ammo|0};
 for(const i of G.items)add(i,'ground');for(const e of G.ents)if(!e.mon){for(const s of['tool','lt','back','wt','fh','nvg','helm'])add(e[s],s);for(const t of e.hip||[])add(t,'hip');const p=e.pk||{};if(p.fg!=null){C.flaregun=(C.flaregun||0)+1;sh+=p.fg}for(const[a,b]of[['hf','flare'],['med','med'],['tq','tq']])if(p[a]>0)C[b]=(C[b]||0)+p[a]}
 return{C,dbl,am,sh}};
/* the rules that hold at any moment */
window.__bad=()=>{const h=G.me,b=[],T=[h.tool,h.back,h.wt,...h.hip];if(!alive(h))return b;
 if(T.filter(t=>t&&GUN1[t.k]).length>1)b.push('two rifles');if(h.back&&!LONGT[h.back.k])b.push('back '+h.back.k);for(const t of h.hip)if(!SMALLT[t.k])b.push('belt '+t.k);if(new Set(h.hip.map(t=>t.k)).size<h.hip.length)b.push('two of a kind on the belt');
 if(loopsOf(h)>BELT_N)b.push('loops '+loopsOf(h));if(h.tool&&TWO[h.tool.k]&&h.lt)b.push('a light and both hands');if(h.tool&&TWO[h.tool.k]&&arms(h)<2)b.push('two hands with one arm');if(arms(h)<2&&(h.tool||h.fh)&&h.lt)b.push('two things in one hand');
 if(h.fh&&h.fh.k=='flaregun'&&!fgHas(h))b.push('a flare gun that is not there');for(const i of h.hold)if(i&&i.r=='tool'&&!inHand(h))b.push('holds nothing');return b};
/* the same as a guest's page has it */
window.__guest=()=>{const h=G.me,o=JSON.parse(JSON.stringify(packEnt(h))),E=G.ents,m=G.me,t=mkHunter({id:h.id,ap:h.ap,pos:[...h.pos]});G.ents=[t];G.me=null;try{unpack(o)}finally{G.ents=E;G.me=m}const v=e=>JSON.stringify([...['tool','lt','back','wt','fh','nvg','helm'].map(s=>e[s]?[e[s].k,e[s].id,e[s].ammo,e[s].o|0]:0),(e.hip||[]).map(t=>[t.k,t.id,t.ammo]),e.pk&&[e.pk.med|0,e.pk.tq|0,e.pk.hf|0,e.pk.fg??-1],e.hold.map(q=>q&&q.r+q.k)]);return v(t)==v(h)?'':v(t)+' / '+v(h)};0`);
const is = () => J('__is()'), run = (o, s) => (E(`__set(${o});${s};0`), is());
const same = (a, b) => Object.keys(b).every(k => a[k] === b[k]);
const rule = (o, s, want, what) => { const a = run(o, s); check(same(a, want), what, a) };
const mk = (k, x = '') => `__mk('${k}'${x ? ',' + x : ''})`;

if (!only) {
console.log('Taking something up');
rule(`{tool:${mk('axe')}}`, `__take('shotgun')`, {tool: 'axe', back: 'shotgun', ground: ''}, 'an axe in the hands: the shotgun goes on the back');
rule(`{}`, `__take('axe')`, {tool: 'axe', back: ''}, 'empty hands: a weapon comes into them');
rule(`{tool:${mk('shotgun')},back:${mk('axe')}}`, `__take('bat')`, {tool: 'bat', back: 'axe', ground: 'shotgun'}, 'hands and back full: traded with what is in the hands, which lies there now');
rule(`{tool:${mk('shotgun', '{ammo:0}')}}`, `__take('shotgun')`, {tool: 'shotgun', back: '', ground: 'shotgun'}, 'a second shotgun is traded for the first in the hands');
rule(`{tool:${mk('axe')},back:${mk('shotgun', '{ammo:0}')}}`, `__take('shotgun')`, {tool: 'axe', back: 'shotgun', ground: 'shotgun'}, 'and for the one on the back, wherever it is');
rule(`{tool:${mk('shotgun')}}`, `__take('lmg')`, {tool: 'lmg', back: '', ground: 'shotgun'}, 'the Gatling gun is a rifle too: never both');
{ E(`__set({tool:${mk('axe')},back:${mk('shotgun', '{ammo:1}')}})`); const at = J(`(()=>{const i=__lay('shotgun');const p=[...i.p];const s=__say();__step(1,{use:1});__step(30);const o=G.items.find(i=>i.k=='shotgun');return{s,d:dist2(p,o.p),am:G.me.back.ammo,o:o.ammo}})()`); check(at.d < .7 && at.am == 2 && at.o == 1, 'what is given up lies where the new one lay', at); check(at.s == 'Pick up shotgun (2), drop shotgun', 'the prompt: Pick up shotgun (2), drop shotgun', at.s) }
{ const s = J(`(()=>{const r=[];__set({tool:__mk('bat')});r.push(__take('axe'));__set({tool:__mk('bat'),back:__mk('spear')});r.push(__take('axe'));__set({tool:__mk('axe'),back:__mk('shotgun')});__lay('shotgun',{ammo:1});r.push(__say());return r})()`); check(s[0] == 'Pick up axe' && s[1] == 'Pick up axe, drop bat' && s[2] === null, 'Pick up axe, Pick up axe and drop bat, and nothing for a gun with fewer shots than yours', s) }
for (const [k, b] of [['decoy', 'decoy'], ['med', 'med:1'], ['tq', 'tq:1'], ['flare', 'flare:1'], ['flaregun', 'flaregun:3'], ['revolver', 'revolver'], ['knife', 'knife']]) rule(`{tool:${mk('shotgun')}}`, `__take('${k}')`, {tool: 'shotgun', belt: b, ground: ''}, `${k}: straight to the belt, whatever is in the hands`);
rule(`{tool:${mk('shotgun')}}`, `__take('flash')`, {tool: 'shotgun', lt: '', belt: 'flash'}, 'a flashlight with both hands full: to the belt');
rule(`{tool:${mk('revolver')}}`, `__take('flash')`, {tool: 'revolver', lt: 'flash', belt: ''}, 'a flashlight with a hand free: in it, and it is light');
rule(`{lt:${mk('torch', '{lit:1}')}}`, `__take('axe')`, {lt: 'torch', back: 'axe', tool: ''}, 'a torch in the hand and an axe found: the axe on the back, the torch stays');
rule(`{tool:${mk('axe')}}`, `__take('torch')`, {lt: 'torch', back: 'axe', tool: ''}, 'an axe in the hands and a torch found: the axe on the back');
rule(`{tool:${mk('axe')},back:${mk('bat')}}`, `__take('torch')`, {lt: 'torch', back: 'bat', tool: '', ground: 'axe'}, 'no room on the back: traded');
{ const full = `{tool:${mk('axe')},hip:[${mk('knife')},${mk('decoy')}],pk:{med:1,tq:1,fg:2}}`;
  rule(full, `__take('revolver')`, {tool: 'axe', belt: 'flaregun:2 knife med:1 revolver tq:1', ground: 'decoy', loops: 5}, 'a full belt trades with the thing last put there');
  rule(`{pk:{med:1,tq:1,fg:2},hip:[${mk('decoy')}],tool:${mk('axe')}}`, `__take('knife');__take('flare')`, {belt: 'decoy flare:1 flaregun:2 med:1 tq:1', ground: 'knife'}, 'the last one put there, whatever it is');
  rule(`{pk:{med:1,tq:1,fg:2,hf:1,l:'med'},hip:[${mk('decoy')}],tool:${mk('axe')}}`, `__take('knife')`, {belt: 'flare:1 flaregun:2 knife med:1 tq:1', ground: 'decoy'}, 'never a medical thing');
  rule(`{pk:{med:1,hf:2}}`, `__take('med');__take('med');__take('flare');__take('flare')`, {belt: 'flare:3 med:2', ground: 'flare med'}, 'two kits and three flares to a loop, and no more') }
rule(`{tool:${mk('axe')}}`, `takeItem(G.me,${mk('rock')})`, {tool: 'rock', wait: 'axe'}, 'a stone in the hand: the axe hangs meanwhile');
rule(`{tool:${mk('axe')}}`, `takeItem(G.me,${mk('rock')});__step(1,{thr:1});__step(45)`, {tool: 'axe', wait: '', ground: ''}, 'thrown: the axe is back in the hands by itself');
rule(`{tool:${mk('stick')},pk:{fg:3}}`, `__belt()`, {hands: 'flaregun', wait: ''}, 'with a stick in the hand: it is not thrown away for the flare gun');
rule(`{tool:${mk('stick')},hip:[${mk('knife')}]}`, `__belt();__belt()`, {tool: 'stick', wait: '', belt: 'knife', ground: ''}, 'the knife out and away again: the stick is back');
rule(`{tool:${mk('stick')},back:${mk('axe')}}`, `__back()`, {tool: 'axe', back: '', ground: 'stick'}, 'an axe on the back and a stick in the hand: the stick falls');
rule(`{tool:${mk('stick')}}`, `__take('axe')`, {tool: 'axe', back: '', ground: 'stick'}, 'a stick gives way to a weapon');
rule(`{tool:${mk('knife')},back:${mk('axe')}}`, `__take('bat')`, {tool: 'bat', back: 'axe', belt: 'knife', ground: ''}, 'a knife in the hands and the back full: the knife goes to the belt');
rule(`{tool:${mk('revolver', '{ammo:2}')},pk:{fg:1}}`, `__take('rounds',{n:3});__take('fshell',{n:3})`, {tool: 'revolver', belt: 'flaregun:3', ground: 'fshell'}, 'rounds and shells go into the gun they fit, the rest stays');
check(J(`(()=>{__set({tool:__mk('axe'),hip:[__mk('revolver',{ammo:1})]});__take('rounds',{n:3});return G.me.hip[0].ammo})()`) == 4, 'also into the revolver on the belt');

console.log('Back');
rule(`{tool:${mk('shotgun')},back:${mk('axe')}}`, `__back()`, {tool: 'axe', back: 'shotgun'}, 'hands and back change places');
rule(`{back:${mk('axe')}}`, `__back()`, {tool: 'axe', back: ''}, 'empty hands: it comes into them');
rule(`{tool:${mk('axe')}}`, `__back()`, {tool: '', back: 'axe'}, 'empty back: what is in the hands goes there');
rule(`{tool:${mk('revolver')}}`, `__back()`, {tool: '', belt: 'revolver'}, 'a small thing goes to the belt');
rule(`{tool:${mk('revolver')},back:${mk('axe')}}`, `__back()`, {tool: 'axe', back: '', belt: 'revolver'}, 'a small thing in the hands and an axe on the back');
rule(`{tool:${mk('axe')},hip:[${mk('knife')}],back:${mk('bat')}}`, `__belt();__back()`, {tool: 'axe', back: 'bat', belt: 'knife'}, 'with something off the belt out: the main weapon comes back');
rule(`{lt:${mk('flash', '{lit:1}')},back:${mk('axe')}}`, `__back()`, {tool: 'axe', lt: '', belt: 'flash'}, 'an axe takes both hands: the flashlight goes to the belt');
{/* (a first start, so that both begin alike) */E(`__set({tool:__mk('shotgun')});G.me.look=0;__step(19,{mz:1,run:1});0`); const a = J(`(()=>{const h=__set({tool:__mk('shotgun'),back:__mk('axe')});h.look=0;const p=[...h.pos];__step(1,{sb:1,mz:1,run:1});__step(18,{mz:1,run:1});const d=dist2(p,h.pos),t=h.tool.k;__set({tool:__mk('shotgun'),back:__mk('axe')});__step(19,{mz:1,run:1});return{d,d0:dist2(p,h.pos),t}})()`); check(a.d > a.d0 * .97 && a.t == 'axe', 'nobody stops for it', a) }

console.log('Belt');
rule(`{tool:${mk('shotgun')},hip:[${mk('knife')},${mk('decoy')}],pk:{fg:3,med:1}}`, `__belt()`, {hands: 'flaregun', tool: 'shotgun'}, 'a press: the first there is');
rule(`{tool:${mk('shotgun')},hip:[${mk('knife')},${mk('decoy')}],pk:{fg:3,med:1}}`, `__belt('knife')`, {hands: 'knife', wait: 'shotgun', belt: 'decoy flaregun:3 med:1'}, 'the belt code pulls that thing out');
rule(`{tool:${mk('shotgun')},hip:[${mk('knife')},${mk('decoy')}],pk:{fg:3,med:1}}`, `__belt('knife');__belt()`, {hands: 'decoy', wait: 'shotgun', belt: 'flaregun:3 knife med:1'}, 'a plain press then steps on to the next thing on the belt');
rule(`{tool:${mk('shotgun')},hip:[${mk('knife')},${mk('decoy')}],pk:{fg:3,med:1}}`, `__belt('knife');__belt();__belt();__belt()`, {hands: 'knife', wait: 'shotgun', belt: 'decoy flaregun:3 med:1'}, 'and keeps stepping through every one of them, round the belt');
rule(`{tool:${mk('shotgun')},hip:[${mk('knife')}]}`, `__belt();__belt()`, {hands: 'shotgun', wait: '', belt: 'knife'}, 'the next press puts it away, and the main weapon is back');
rule(`{tool:${mk('shotgun')},hip:[${mk('knife')},${mk('decoy')}],pk:{fg:1}}`, `__belt('knife');__belt('decoy');__belt('flaregun')`, {hands: 'flaregun', tool: 'shotgun', belt: 'decoy flaregun:1 knife'}, 'from one to the other: the first goes back by itself');
rule(`{tool:${mk('shotgun')},hip:[${mk('flash')}]}`, `__belt()`, {hands: '', lt: 'flash', wait: 'shotgun'}, 'the flashlight: the shotgun hangs while it is out');
rule(`{tool:${mk('shotgun')},hip:[${mk('flash')}]}`, `__belt();__belt()`, {hands: 'shotgun', lt: '', belt: 'flash'}, 'and is back when it is put away');
rule(`{tool:${mk('knife')},hip:[${mk('flash')}]}`, `__belt()`, {tool: 'knife', lt: 'flash'}, 'with a knife in the hand the flashlight takes the other one');
rule(`{tool:${mk('axe')},pk:{hf:2}}`, `__belt()`, {hands: 'flare', tool: 'axe', belt: 'flare:1'}, 'a flare comes out unlit');
check(J(`(()=>{const h=__set({tool:__mk('axe'),pk:{hf:2}});__belt();return{lit:h.fh&&h.fh.lit,fuel:h.fh&&h.fh.fuel}})()`).lit === 0, 'pulling a flare from the belt does not light it');
rule(`{tool:${mk('axe')},pk:{hf:2}}`, `__belt();__step(1,{atk:1});__step(20)`, {hands: 'flare', tool: 'axe', belt: 'flare:1'}, 'using it lights it in the hand');
check(J(`(()=>{const h=__set({tool:__mk('axe'),pk:{hf:2}});__belt();__step(1,{atk:1});__step(20);return!!(h.fh&&h.fh.lit)})()`) === true, 'the flare burns only after Use');
rule(`{tool:${mk('axe')},pk:{hf:2}}`, `__belt();__step(1,{atk:1});__step(20);__step(1,{thr:1});__step(30)`, {hands: 'axe', belt: 'flare:1'}, 'a burning flare thrown, and the axe is back');
rule(`{tool:${mk('axe')},hip:[${mk('knife')}]}`, `__belt();__step(1,{thr:1});__step(30)`, {hands: 'axe', wait: '', belt: ''}, 'a knife thrown: the axe is back');
rule(`{tool:${mk('axe')},hip:[${mk('knife')}]}`, `__belt();__step(1,{g:1});__step(16)`, {hands: 'axe', wait: '', belt: '', ground: 'knife'}, 'dropped: the axe is back');
rule(`{tool:${mk('axe')},hip:[${mk('decoy')}]}`, `__belt();G.me.usedE=0;for(let i=0;i<260;i++)__step(1,{use:1});__step(4)`, {hands: 'axe', wait: '', belt: '', ground: 'decoy'}, 'the decoy is set up with Use, and the axe is back');
rule(`{tool:${mk('axe')},hip:[${mk('decoy')}]}`, `__belt();G.me.usedE=0;__step(50,{use:1});__step(4)`, {hands: 'axe', ground: 'decoy'}, 'let go half way: the decoy stays there, the axe is back');
rule(`{tool:${mk('axe')},pk:{med:1,tq:2}}`, `__belt()`, {hands: 'axe', belt: 'med:1 tq:2'}, 'medical things are never among them');
check(J(`(()=>{__set({tool:__mk('axe'),pk:{med:1,tq:1,fg:3,hf:1},hip:[__mk('knife')]});return beltList(G.me).join()})()`) == 'flaregun,knife,flare', 'nor shown');
rule(`{tool:${mk('axe')},pk:{med:1},wound:[1,0,0,0]}`, `__step(180,{h:1})`, {hands: 'axe', belt: ''}, 'they are used by their own button, when somebody bleeds');
rule(`{tool:${mk('shotgun')},pk:{fg:1}}`, `__belt();__step(20,{aim:1});__step(1,{atk:1});__step(80)`, {hands: 'shotgun', belt: 'flaregun:0'}, 'the flare gun shoots like any gun; after the last one it is put away');
rule(`{tool:${mk('shotgun')},hip:[${mk('revolver')}]}`, `__step(1,{fk:1});__step(20)`, {hands: 'shotgun'}, 'the flare key of an older page, without a flare gun, does nothing');
rule(`{tool:${mk('shotgun')},pk:{fg:1,hf:1}}`, `__step(1,{fk:1});__step(20)`, {hands: 'flaregun'}, 'with one it takes it out');

console.log('Hurt, held, in the water, dead');
rule(`{tool:${mk('fork')}}`, `wound(G.me,0);__step(8)`, {tool: '', ground: 'fork'}, 'an arm torn off: a pitchfork falls');
rule(`{tool:${mk('axe')},pk:{fg:2}}`, `__belt();breakLimb(G.me,1);__step(8)`, {hands: '', back: 'axe', belt: 'flaregun:2'}, 'the hand with the flare gun is hurt: it is in its loop again, the axe on the back');
rule(`{tool:${mk('shotgun')},back:${mk('axe')},hip:[${mk('knife')}]}`, `breakLimb(G.me,0);__step(40)`, {tool: '', back: 'axe', belt: 'knife', ground: 'shotgun'}, 'a broken arm: what takes two hands falls, back and belt stay');
rule(`{tool:${mk('axe')},hip:[${mk('knife')}]}`, `__belt();breakLimb(G.me,0);__step(40)`, {hands: 'knife', wait: 'axe'}, 'with the knife out the axe goes on hanging');
rule(`{tool:${mk('axe')},hip:[${mk('knife')}]}`, `__belt();breakLimb(G.me,0);__step(40);__belt()`, {hands: '', back: 'axe', belt: 'knife'}, 'and goes on the back when the knife is away');
rule(`{back:${mk('axe')},limb:[0,1,1,1]}`, `__back()`, {tool: '', back: 'axe'}, 'one arm does not take the axe off the back');
rule(`{limb:[0,1,1,1]}`, `__take('axe')`, {tool: '', back: 'axe'}, 'one arm: an axe goes straight on the back');
rule(`{limb:[0,1,1,1],lt:${mk('torch', '{lit:1}')},hip:[${mk('knife')}]}`, `__belt()`, {hands: 'knife', lt: '', ground: 'torch'}, 'one arm: the torch goes down for the knife');
rule(`{tool:${mk('shotgun')},back:${mk('axe')},hip:[${mk('knife')}],pk:{med:1}}`, `random_=Math.random;fall(G.me,'hit');__step(1,{sb:1});__step(12,{sh:1})`, {tool: 'shotgun', back: 'axe', belt: 'knife med:1'}, 'knocked down: back and belt stay, and the buttons do nothing');
rule(`{tool:${mk('axe')},hip:[${mk('knife')}],back:${mk('bat')}}`, `{const h=G.me;setState(h,'held');__step(1,{sb:1});__step(6,{sh:1});setState(h,'ok')}`, {tool: 'axe', back: 'bat', belt: 'knife'}, 'held: only what is in the hands');
rule(`{tool:${mk('axe')},hip:[${mk('knife')}]}`, `__swim(()=>{__step(3);__step(1,{sh:1});__step(20)})`, {tool: '', back: 'axe', belt: 'knife'}, 'swimming: the axe goes on the back, the belt waits');
rule(`{tool:${mk('shotgun')},hip:[${mk('knife')}]}`, `{const h=G.me;h.limb=[1,1,0,1];setState(h,'crawl');__step(4);__belt()}`, {hands: 'knife', wait: 'shotgun'}, 'crawling: the belt is there as ever');
{ const a = J(`(()=>{const h=__set({tool:__mk('knife'),lt:__mk('flash',{lit:1,o:1}),wt:__mk('axe'),back:__mk('shotgun'),hip:[__mk('revolver'),__mk('decoy')],pk:{med:2,tq:1,fg:2,hf:0}});h.tool.o=0;killH(h,'claw');__step(30);return{g:G.items.map(i=>i.k).sort().join(' '),left:[h.tool,h.lt,h.wt,h.back,h.fh].filter(Boolean).length+h.hip.length+(h.pk.med|0)+(h.pk.tq|0)+(fgHas(h)?1:0),am:G.items.find(i=>i.k=='flaregun').ammo}})()`); check(a.g == 'axe decoy flaregun flash knife med med revolver shotgun tq' && !a.left && a.am == 2, 'the dead leave everything they had', a) }
{ const a = J(`(()=>{const h=__set({tool:__mk('axe'),back:__mk('shotgun'),hip:[__mk('knife')]});let n=0;for(let i=0;i<400;i++){if(!h.back)h.back=__mk('shotgun');if(!h.hip.length)h.hip.push(__mk('knife'));const q=G.items.length;slotTorn(h,[0,0,1]);n+=G.items.length-q}return n})()`); check(a > 40 && a < 200, `the creature tears something off the back or the belt now and then (${a} of 400 full blows)`) }

console.log('Older pages, older nights');
{ const a = J(`(()=>{const h=__set({tool:__mk('decoy'),pk:{fg:2,hf:1}});const f=JSON.parse(JSON.stringify(fullState()));for(const o of f.E)if(o.i==h.id){delete o.hp;delete o.wt}applyFull(f);__step(2);return __is()})()`); check(same(a, {tool: '', belt: 'decoy flare:1 flaregun:2'}), 'a night saved with a decoy in the hands and a flare gun in the holster: both on the belt', a) }
{ const a = J(`(()=>{const h=__set({tool:__mk('tq')});const f=JSON.parse(JSON.stringify(fullState()));applyFull(f);__step(2);return __is()})()`); check(same(a, {tool: '', belt: 'tq:1'}), 'a tourniquet in the hands: on the belt', a) }
check(J(`(()=>{const i=__lay('flaregun'),w=JSON.parse(JSON.stringify(itWire(i)));return[w.k,flareIn({...w}).k,flareIn({...w}).fg]})()`).join() == 'revolver,flaregun,', 'a flare gun on the ground is a revolver to an older page, and a flare gun to one of today');
{ const a = J(`(()=>{const r=[];for(const ap of[{st:14,bo:1,so:2},{st:6,bo:2,so:1},{st:0,bo:3},{st:7},{st:1}]){const h=__set({});h.ap={...AP0,...ap};const w=wornAp;wornAp=a=>a;try{giveStartKit(h,{})}finally{wornAp=w}const s=__is();r.push([s.hands||s.lt,s.back,s.belt,s.loops].join('|'))}return r})()`); check(a.join() == ['axe||flaregun:3 med:1|2', 'shotgun||flare:3 tq:1|2', 'torch||decoy|1', '||decoy|1', '||||0'.slice(1)].join(), 'you start with your weapon in the hands, one of each on the belt, nothing on the back', a) }
}

console.log(`${N} random orders`);
E(`window.__log=[];window.__use=0;{const f=doUse;doUse=(e,x)=>{const a=pkTq(e)+medN(e);const r=f(e,x);if(x.a=='self'||x.a=='treat')__use+=a-pkTq(e)-medN(e);return r}}
window.__order=(len)=>{const pick=a=>a[floor(random()*a.length)],T=['axe','shotgun','shotgun','lmg','bat','bar','fork','spear','machete','revolver','revolver','knife','flash','torch','decoy','med','tq','flare','flaregun','helm','stick','rock','med','tq','flare'],L=[];
 const h=__set({});h.limb=[1,1,1,1];const n0=2+floor(random()*10);for(let i=0;i<n0;i++)__lay(pick(T),null,.3+random()*.9);__use=0;let A=__all(),cb=0,hurtN=0;
 const act={take:()=>{h.usedE=0;__step(1,{use:1});__step(floor(random()*26))},back:()=>{__step(1,{sb:1});__step(floor(random()*24))},belt:()=>{__step(1,{sh:random()<.5?1:2+floor(random()*6)});__step(floor(random()*20))},both:()=>__step(1,{sb:1,sh:1,g:random()<.3?1:0}),
  thr:()=>{__step(1,{thr:1});__step(floor(random()*30))},drop:()=>{__step(1,{g:1});__step(floor(random()*14))},light:()=>{__step(1,{x:1});__step(floor(random()*14))},f:()=>__step(3,{f:1}),use:()=>{h.usedE=0;__step(floor(random()*70),{use:1})},atk:()=>{__step(1,{atk:1});__step(floor(random()*20))},
  swim:()=>__swim(()=>{__step(4,{sh:1});__step(4)}),walk:()=>__step(10,{mx:random()-.5,mz:random()-.5}),wait:()=>__step(floor(random()*30)),
  held:()=>{if(h.state=='ok'){setState(h,'held');h.act=h.use=h.anim=null;__step(5,{sb:1,sh:1});setState(h,'ok')}},down:()=>{if(h.state=='ok'){fall(h,random()<.5?'trip':'hit');__step(20,{sh:1});if(h.state=='down')setState(h,'ok')}},
  arm:()=>{if(random()<.4)breakLimb(h,floor(random()*2));else if(random()<.3)wound(h,floor(random()*2));h.wound=[0,0,0,0];h.life=100;if(h.state!='dead')setState(h,'ok');__step(3)},heal:()=>{h.limb=[1,1,1,1];h.brk=[0,0,0,0];refreshHold(h)},bleed:()=>{h.wound=[.6,0,0,0];__step(150,{h:1});h.life=100},torn:()=>slotTorn(h,[0,0,1]),
  save:()=>{const f=JSON.parse(JSON.stringify(fullState())),D=new Map(G.items.map(i=>[i.id,JSON.parse(JSON.stringify(itWire(i)))]));G.items=[];for(const[i,v]of D)putItem(i,v);G.ents.forEach(e=>{const o=f.E.find(o=>o.i==e.id);o&&unpack(o,1)});__step(2)},
  give:()=>{G.items.length&&takeItem(h,pick(G.items))},die:()=>{if(random()<.25){killH(h,'claw');__step(3)}}};
 const K=Object.keys(act),W=[...K,'take','take','take','take','take','back','back','belt','belt','belt','belt','thr','drop','save'];
 for(let i=0;i<len&&h.state!='dead';i++){const a=pick(W);L.push(a);const u0=__use;act[a]();h.life=100;h.en=100;for(const t of G.items){if(t.fly&&dist2(t.p,h.pos)>3){t.p=[...h.pos];t.p[1]+=.3;t.v=[0,0,0];t.q=null;t.thr=0}if(t.lit&&t.k=='flare')t.fuel=HFL.T;t.wf=0}if(h.fh&&h.fh.fuel)h.fh.fuel=HFL.T;h.pos=[...__P];h.vel=[0,0,0];h.en=100;if(h.state=='crawl'&&legs(h)==2&&random()<.5)setState(h,'ok');
  const B=__all();cb+=0;let bad=[...B.dbl.map(d=>'twice: '+d),...__bad()];const k0={...A.C},k1={...B.C};const used=__use-u0;for(const k of new Set([...Object.keys(k0),...Object.keys(k1)])){const d=(k1[k]||0)-(k0[k]||0);if(d&&!(k=='stick'&&d==-1)&&!((k=='med'||k=='tq')&&used>0&&d>=-used))bad.push((d>0?'more ':'lost ')+k)}
  if(B.am>A.am)bad.push('more rounds');if(B.sh>A.sh)bad.push('more flare shells');const g=__guest();if(g)bad.push('guest: '+g);if(bad.length)return{L,bad,is:__is()};A=B}
 if(h.state!='dead'){/* nothing stays stuck: both arms, a moment, and the main weapon is there again */h.limb=[1,1,1,1];h.brk=[0,0,0,0];setState(h,'ok');h.act=h.use=h.anim=null;__step(20);for(let i=0;i<3&&(h.fh||h.wt);i++){__back();if(h.fh)__belt();__step(4)}if(h.wt||h.fh)return{L,bad:['stuck'],is:__is()}}
 return{n:L.length,c:0}};0`);
let done = 0, acts = 0, bad = [];
for (let i = 0; i < N && bad.length < 6; i++) { const r = J(`__order(${8 + i % 26})`); if (r.bad) bad.push(r); else { done++; acts += r.n } }
check(!bad.length, `${acts} moves in ${done} orders: everything always in exactly one place, the same on a guest's page, and nothing stuck`);
for (const b of bad) console.log('   ' + b.bad.join('; ') + '\n      after ' + b.L.join(' ') + '\n      ' + JSON.stringify(b.is));
const er = S.W && S.W.errs ? S.W.errs : []; if (er.length) { console.log(er.slice(0, 4).join('\n')); fails++ }
console.log(fails ? `FAILED (${fails})` : 'all ok'); process.exit(fails ? 1 : 0);
