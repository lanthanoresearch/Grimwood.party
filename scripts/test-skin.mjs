// The third monster, the Skinwalker (docs/work/skinwalker.md, docs/work/four-monsters.md): its numbers, the change into a
// person and back, what it can and cannot do as one, what gives it away and what does not. Logic only, in Node.
// Usage: node scripts/test-skin.mjs [part=cast,beast,form,world,hit,sense,ai,voice]
import {bootNode} from './lib-node-game.mjs';
const ALL = 'cast,beast,form,world,hit,sense,ai,voice', PART = ((process.argv.find(a => a.startsWith('part=')) || '').slice(5) || ALL).split(','), P = k => PART.includes(k);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5, day: false, pre: "SET.mon=3;SET.mk='o';SET.wake=0;SET.wx=1"});
const E = s => g.ev(s), J = s => JSON.parse(E(`JSON.stringify(${s})`)), near = (a, b, d) => Math.abs(a - b) <= d;

E(`for(const e of G.ents)e.ai=null;window.__b=monsters().find(m=>mtypeOf(m)==0);window.__s=monsters().find(isSkin);window.__h=hunters().find(h=>h!==G.me);
 (()=>{let best=null,bs=1e9;for(let i=0;i<900;i++){const x=(i%30-15)*8,z=(floor(i/30)-15)*8;let c=0;for(let k=0;k<9;k++){treesNear(x,z+k*5,t=>{if(abs(t.x-x)<3)c++});if(waterAt(x,z+k*5)!=null||propHit([x,terrainH(x,z+k*5)+1,z+k*5],1))c+=5;c+=abs(terrainH(x,z+k*5)-terrainH(x,z+k*5+5))*2}if(c<bs){bs=c;best=[x,z]}}window.__O=best})();
 window.__put=(e,x,z,yaw=0)=>{setState(e,'ok');e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.wv=[0,0];e.yaw=e.look=yaw;e.anim=null;e.ground=true;e.cd=0;return e};
 window.__away=e=>__put(e,__O[0]+300+G.ents.indexOf(e)*4,__O[1],0);for(const o of G.ents)__away(o);
 window.__drive=(e,n,I)=>{for(let i=0;i<n;i++){T0+=1/30;G.rin={};for(const o of G.ents){o.own=o===G.me?Net.id:'x'+o.id;G.rin[o.id]={...IDLE,yaw:o.look||0}}G.rin[e.id]={...IDLE,yaw:0,pitch:0,...I(i,e)};logic(1/30)}};
 window.__home=(m,f)=>{for(const i of G.items)i.lit=0;m.brn=0;__put(m,__O[0],__O[1],0);m.form=f;m.fm=f;m.fcN=0;m.pain=0;m.stagV=0;m.stag=0;m.tool=null;m.life=m.maxLife;skinClean(m);if(f)m.dis=skinLook();return m};0`);

if (P('cast')) {
  ok(J(`(()=>{const me=G.me,o=G.setup.opt,v=o.mnv;G.me=__s;const f=()=>[/shape of a person/.test(howGoal(true)),/like one of you/.test(howGoal(false))];o.mnv=true;const a=f();o.mnv=false;const b=f();o.mnv=v;G.me=me;return [...a,...b]})()`).join() == 'true,true,false,false', 'How to play tells of its shape, but not in a night without it');
  ok(E(`['backhand','smash','ram','crush','slam','sk_axe'].every(h=>mfHow(__s,h)==h&&!!monDieTxt(h))&&Object.values(MFIGHT).every(r=>!r[2])&&Object.keys(MFIGHT).every(k=>mfOf(__s,k)===(MFIGHT[k][2]||MFIGHT[k][0]))`), 'it fights and kills as the Beast does until it has a way of its own, in the Beast\'s words');
  ok(J(`monsters().map(mtypeOf).sort()`).join() == '0,1,2', 'one of each, with three monsters: all three');
  ok(E(`mwText(mwNight())`).includes('Skinwalker'), 'the sunset says which are about: ' + E(`mwText(mwNight())`));
  const cast = (k, n) => J(`castKinds('${k}',${n})`);
  ok(cast('s', 2).join() == '2,2' && new Set(cast('o', 2)).size == 2, 'the Skinwalker alone; one of each with two are two different ones');
  const r = Array.from({length: 600}, () => cast('r', 1)[0]), n = [0, 1, 2, 3].map(k => r.filter(x => x == k).length); ok(n.every(x => x > 105 && x < 200), `random: about a quarter each (${n.join(', ')} of 600)`);
  ok(E(`mkOf({mon:1,mk:'s'})`) == 's' && E(`mkOf({mon:1,mk:'x'})`) == 'b', 'its letter is known, an unknown one is the Beast');
  const c = J(`(()=>{const P0=LB.players,S0={...SET},so=LB.solo;LB.solo=0;SET.mk='s';SET.mon=3;SET.who='pick';SET.pick=['z1','z2','z3'];LB.players=[P0[0],{...P0[0],id:'q1',pid:'z1',name:'Old',mk:undefined},{...P0[0],id:'q2',pid:'z2',name:'Mid',mk:1},{...P0[0],id:'q3',pid:'z3',name:'New',mk:MKN}];const L=castNight().setup.ents.filter(d=>d.mon).map(d=>[d.name,d.mtype|0]);LB.players=P0;Object.assign(SET,S0);LB.solo=so;return L})()`);
  ok(c.length == 3 && c.every(([n, k]) => n == 'New' ? k == 2 : k == 0), 'somebody whose page does not know it plays the Beast', c);
}
if (P('beast')) {
  const st = J(`(()=>{const m=mkMonster({id:9931,mtype:2,pos:[...__O[0]!=null?[__O[0],terrainH(__O[0],__O[1]),__O[1]]:[0,0,0]]});G.ents.push(m);__drive(m,8,i=>({atk:i==1?1:0}));const a=m.anim&&m.anim.n;G.ents=G.ents.filter(e=>e!==m);return [a,m.fm]})()`);
  ok(st[0] == 'claw' && st[1] === 0, 'one that never changed yet strikes at the first press', st);
  ok(near(E(`__s.maxLife/__b.maxLife`), 850 / 700, .005) && E(`round(700*mtOf(__s).life)`) == 850, `life ${E(`__s.maxLife`)}, the Beast ${E(`__b.maxLife`)}`);
  const run = E(`(()=>{const m=__home(__s,0);__drive(m,60,()=>({mz:1,fw:1,run:1}));const v=hypot(m.vel[0],m.vel[2]);__away(m);return v})()`); ok(near(run, 7.8, .35), `runs ${run.toFixed(2)} m/s`);
  const leap = k => E(`(()=>{const m=__${k};if(isSkin(m))__home(m,0);__put(m,__O[0],__O[1],0);__drive(m,20,i=>({jumpHeld:1,jump:i==0?1:0,pitch:.3}));__drive(m,1,()=>({pitch:.3}));let mx=0;for(let i=0;i<60;i++){__drive(m,1,()=>({pitch:.3}));mx=max(mx,hypot(m.pos[0]-__O[0],m.pos[2]-__O[1]));if(m.ground&&i>8)break}__away(m);return mx})()`), ls = leap('s'), lb = leap('b');
  ok(ls < lb && ls > lb * .75, `leaps a little less far: ${ls.toFixed(1)} to ${lb.toFixed(1)} m`);
  ok(E(`(()=>{__home(__s,0);__drive(__s,3,i=>({q:0}));return __s.pow===0&&__s.eye<.01})()`), 'it has no other sight: its button never turns one on');
}
if (P('form')) {
  const t = J(`(()=>{const m=__home(__s,0);const o=[];let n=0;G.ev.length=0;__drive(m,1,()=>({q:1}));o.push(m.form);while(m.fm<1&&n<200){__drive(m,1,()=>({run:1,mz:1,atk:n==10?1:0}));n++;if(n==20)o.push(hypot(m.vel[0],m.vel[2]),!!m.anim)}o.push(n/30);n=0;__drive(m,1,()=>({q:1}));while(m.fm>0&&n<200){__drive(m,1,()=>({}));n++}o.push(n/30);return o})()`);
  ok(t[0] == 1 && near(t[3], 2.5, .15) && near(t[4], 2.5, .15), `the change takes ${t[3].toFixed(2)} s, and ${t[4].toFixed(2)} s back`, t);
  ok(t[1] < 2.2 && t[1] > .3 && !t[2], `while it changes it only walks (${t[1].toFixed(2)} m/s) and cannot strike`, t);
  const v = J(`(()=>{const m=__home(__s,1);__drive(m,90,()=>({mz:1,run:1}));const r=hypot(m.vel[0],m.vel[2]);__home(m,1);__drive(m,60,()=>({mz:1}));const w=hypot(m.vel[0],m.vel[2]);const h=__put(__h,__O[0],__O[1]);__away(m);__drive(h,60,()=>({mz:1}));const hw=hypot(h.vel[0],h.vel[2]);__away(h);return [r,w,hw]})()`);
  ok(near(v[0], 3.9, .35), `as a person it runs ${v[0].toFixed(2)} m/s`, v); ok(near(v[1], v[2], .35), `and walks as people do (${v[1].toFixed(2)}, they ${v[2].toFixed(2)})`, v);
  const no = J(`(()=>{const m=__home(__s,1),o={};const ev=G.ev;__drive(m,2,i=>({roar:1,f:1,grab:1,gh:1,dodge:i?null:[1,0,0]}));o.roar=m.roarT>0||!!m.anim||m.state!='ok';__home(m,1);let top=0;__drive(m,30,i=>{top=max(top,m.pos[1]-terrainH(m.pos[0],m.pos[2]));return {jumpHeld:i<12?1:0,jump:i==0?1:0}});o.top=top;o.ch=m.charge;__home(m,1);const T=(()=>{let b=null;for(let i=0;i<4000&&!b;i++){const x=(random()-.5)*300,z=(random()-.5)*300;treesNear(x,z,t=>{if(!b&&hypot(t.x-x,t.z-z)<1.1&&t.H>8)b=[x,z,t]})}return b})();__put(m,T[0],T[1]);__drive(m,20,()=>({use:1,yaw:atan2(T[2].x-T[0],T[2].z-T[1])}));o.st=m.state;__home(m,0);return o})()`);
  ok(!no.roar, 'as a person it neither roars, grabs nor dodges', no); ok(no.top > .3 && no.top < 1.2 && !no.ch, `it jumps as a person does (${no.top.toFixed(2)} m), no leap`, no); ok(no.st == 'ok', 'it does not climb trunks', no);
  const why = J(`(()=>{const m=__home(__s,0),o=[];o.push(skinNo(m));m.ground=false;o.push(skinNo(m));m.ground=true;m.state='tree';o.push(skinNo(m));m.state='hold';o.push(skinNo(m));m.state='ok';m.wsw=1;o.push(skinNo(m));m.wsw=0;return o})()`);
  ok(why[0] == '' && why.slice(1).every(w => w.length > 3 && w.split(' ').length <= 4), 'not in a leap, up a tree, holding somebody or in water, and it says why: ' + why.slice(1).join(' '), why);
  const hit = J(`(()=>{const m=__home(__s,0),o=[];__drive(m,1,()=>({q:1}));__drive(m,20,()=>({}));hurtMon(m,12,__h,'none');o.push(m.form);__home(m,1);hurtMon(m,8,__h,'none');o.push(m.form);__home(m,1);hurtMon(m,90,__h,'revolver');o.push(m.form,m.life>700);const s=skinNo(m);__home(m,1);__drive(m,1,()=>({q:1}));__drive(m,10,()=>({}));const a=m.fm;hurtMon(m,12,__h,'none');__drive(m,12,()=>({}));const b=m.fm;__drive(m,90,()=>({}));o.push(a-b,m.fm);return o})()`);
  ok(hit[0] == 0, 'a blow while it becomes a person stops that', hit); ok(hit[1] == 1 && hit[2] == 0, 'a graze leaves it a person, a hard blow throws it out of it', hit); ok(hit[4] < .06 && hit[5] == 0, 'a blow on the way back holds it up, and it still gets there', hit);
  const dis = J(`(()=>{const a=skinLook(),b=skinLook();return {same:JSON.stringify(a)==JSON.stringify(b),dull:Math.max(...CLOTH[a.c1],...CLOTH[a.tc],...TROU[a.pc])<.05,bare:!a.hat&&!a.f&&!a.hair&&!a.beard&&!a.ol&&!a.gl&&!a.h1,h:a.h}})()`);
  ok(dis.same && dis.dull && dis.bare && dis.h == 1, 'always the same figure, a person\'s size, no hair or gear; an older page dresses it in the dullest there is', dis);
  const own = J(`(()=>{const m=__home(__s,1),b=new Set(Object.keys(m));G.items.push({id:G.nid++,k:'axe',p:add(m.pos,[.4,.1,.6]),d:[1,0,0]});__drive(m,40,i=>({mz:.5,use:i>5&&i<20?1:0}));const t=m.tool&&m.tool.k;const over=Object.keys(m).filter(k=>!b.has(k));__drive(m,1,()=>({q:1}));const t2=m.tool;return {t,t2,over,st:m.state}})()`);
  ok(own.t == 'axe' && !own.t2, 'it picks up an axe as a person, and lets it fall when it changes', own); console.log('     new on it after a walk as a person: ' + own.over.join(' '));
  const gun = E(`(()=>{const m=__home(__s,1);G.items.push({id:G.nid++,k:'revolver',ammo:6,p:add(m.pos,[.4,.1,.6]),d:[1,0,0]});__drive(m,40,i=>({use:i>5&&i<20?1:0}));const t=m.tool&&m.tool.k||'';__home(m,0);__away(m);return t})()`); ok(gun != 'revolver', 'it takes no gun', gun);
}
if (P('world')) {
  /* the woods take it for a person while it is one: it flattens no tent by walking past, stands on a roof as light as anybody, and breaks no furniture */
  const w = J(`(()=>{const m=__s,o={},C=REGL.filter(r=>r.t=='camp'&&tentK(r)==0),at=(r,u,w,f)=>{__home(m,f);const [x,z]=toW(r,u,w);m.pos=[x,r.h,z];m.yaw=m.look=0;return m};
    if(C[0]){at(C[0],TENT.w+.4,0,1);__drive(m,20,()=>({}));o.t1=tentK(C[0]);at(C[0],TENT.w+.4,0,0);__drive(m,6,()=>({}));o.t0=tentK(C[0])}
    const r=REGL.find(r=>ROOF_BAY[r.t]&&HOUSE[r.t]),B=r&&HOUSE[r.t];if(r){const up=f=>{at(r,B.w*.4,0,f);m.pos[1]=r.h+roofLine(B,B.w*.4)+.1;const n=(wallOf(r)||{holes:[]}).holes.length;__drive(m,75,()=>({}));return (wallOf(r)||{holes:[]}).holes.length-n};o.r1=up(1);o.r0=up(0)}
    __away(m);return o})()`);
  ok(w.t1 === 0 && w.t0 > 0, 'as a person it walks past a tent and the tent stands; as itself it flattens it', w); ok(w.r1 === 0 && w.r0 > 0, 'a roof holds the person, not the beast', w);
  /* coming out of the person beside a wall it is not thrown aside in one frame */
  const j = E(`(()=>{const m=__s,r=REGL.find(r=>r.t=='cabin')||REGL.find(r=>HOUSE[r.t]),B=HOUSE[r.t];let mx=0;for(const [u,w] of [[B.w-.5,0],[-B.w+.5,.8],[B.w+.5,0],[0,-B.l+.5]]){__home(m,1);const [x,z]=toW(r,u,w);m.pos=[x,r.h+.1,z];__drive(m,8,()=>({}));__drive(m,1,()=>({q:1}));for(let i=0;i<80;i++){const p=[...m.pos];__drive(m,1,()=>({}));mx=max(mx,hypot(m.pos[0]-p[0],m.pos[2]-p[2]))}}__away(m);return mx})()`); ok(j < .3, `beside a wall it grows without a jump (${j.toFixed(2)} m in a frame at most)`);
}
if (P('hit')) {
  const blow = tool => J(`(()=>{const m=__home(__s,1),h=__h;h.life=100;h.wound=[0,0,0,0];h.limb=[1,1,1,1];h.brk=[0,0,0,0];h.lastMon=null;__put(h,__O[0],__O[1]+1.3,PI);if('${tool}')m.tool={id:G.nid++,k:'${tool}'};const l=h.life;let n=0;__drive(m,1,()=>({atk:1}));while(h.life==l&&n<60){__drive(m,1,()=>({}));n++}const r=[l-h.life,n/30,h.lastMon==m.id,h.state];__drive(m,30,()=>({}));__away(h);h.life=100;setState(h,'ok');return r})()`);
  const want = k => E(`WPN['${k}'].d*1.25`), a = blow(''), b = blow('bar');
  ok(near(a[0], want('none'), .6) && a[0] < 10 && a[2], `bare hands: ${a[0].toFixed(1)} life, as a person's (${want('none').toFixed(1)}), ${a[1].toFixed(2)} s after the press`, a); ok(near(b[0], want('bar'), .8) || near(b[0], want('bar') + 9, .8) /* (a blow like that can break an arm or a leg) */, `with a crowbar: ${b[0].toFixed(1)}`, b);
  const hu = J(`(()=>{const h=G.me,q=__h;__away(__s);__put(q,__O[0],__O[1]);__put(h,__O[0],__O[1]+1.3,PI);h.life=100;q.tool=null;if(q.lt)q.lt=null;refreshHold(q);const l=h.life;let n=0;__drive(q,1,()=>({atk:1}));while(h.life==l&&n<60){__drive(q,1,()=>({}));n++}const r=[l-h.life,n/30,strOf(q)];h.life=maxLife(h);__away(h);__away(q);return r})()`);
  ok(near(hu[0] / hu[2], a[0], .6) && near(hu[1], a[1], .1), `the same blow from a person: ${hu[0].toFixed(1)} life after ${hu[1].toFixed(2)} s`, hu);
  const k = J(`(()=>{const m=__home(__s,1),h=__h;h.life=3;__put(h,__O[0],__O[1]+1.2,PI);let n=0;__drive(m,1,()=>({atk:1}));while(alive(h)&&n<60){__drive(m,1,()=>({}));n++}return [h.state,h.how,h.lastMon==m.id,dieTxt(h)]})()`); ok(k[0] == 'dead' && k[2] && /^sk_/.test(k[1]), 'a kill as a person is its own, in its own words: ' + k[3], k);
  const big = E(`(()=>{const m=__home(__s,0),h=G.me;h.life=maxLife(h);setState(h,'ok');__put(h,__O[0],__O[1]+2.2,PI);const l=h.life;let n=0;__drive(m,1,()=>({atk:1}));while(h.life==l&&n<60&&alive(h)){__drive(m,1,()=>({}));n++}const d=l-h.life;h.life=maxLife(h);setState(h,'ok');h.state='ok';__away(h);return d})()`); ok(big > 12, `as itself one blow costs ${big.toFixed(0)}`);
}
if (P('sense')) {
  ok(E(`mtOf(__s).see`) == 1.6 && E(`monHeat(__s)`) == .15 && E(`monHeat(__b)`) == 1, 'it sees 1.6 times as far as people, and gives off .15 of their heat');
  const w = J(`[0,.5,1].map(f=>{const m=__home(__s,0);m.form=f?1:0;m.fm=f;m.dis=skinLook();return heatVec(skinNow(m))[3]/heatVec(__b)[3]})`); ok(w.every(x => x < .22), `to heat eyes it is as faint as itself, half way and as a person (${w.map(x => x.toFixed(2)).join(', ')} of the Beast)`, w);
  const see = f => J(`[9,20,35].map(d=>{const h=__h,m=__home(__s,${f});h.lt=null;__put(h,__O[0],__O[1]-d,0);SENSE.L.clear();return senseSee(h,m)})`), a = see(0), b = see(1), p = J(`[9,20,35].map(d=>{const h=__h,q=G.me;q.lt=null;__away(__s);__put(q,__O[0],__O[1]);__put(h,__O[0],__O[1]-d,0);SENSE.L.clear();const v=senseSee(h,q);__away(q);return v})`);
  ok(b.every((v, i) => v <= a[i] + .001) && Math.abs(b[0] - p[0]) < .45, 'as a person it is as hard to see as one', [a, b, p]);
  const r = J(`(()=>{const h=G.me,o={};__put(h,__O[0],__O[1]-6,0);const f=(m)=>{const s0=scaredOf(h);return s0};__home(__s,0);o.beast=f();__home(__s,1);o.person=f();__away(__s);o.none=f();__home(__s,1);o.shown=monShown(__s);o.near=monNear(h);__away(h);return o})()`);
  ok(r.beast > r.none && Math.abs(r.person - r.none) < .01 && !r.shown, 'nobody\'s heart beats faster next to it as a person', r);
  const v = J(`(()=>{const m0=G.me,m=__home(__s,1),o=[];const C=CAMV;for(const [f,fp] of [[0,0],[.3,0],[.7,1],[1,0],[1,1]]){m.form=f?1:0;m.fm=f;m.dis=m.dis||skinLook();G.me=m;S.fp=!!fp;let r;for(let i=0;i<60;i++)r=camFor(m,1/30);o.push([f,fp,+(r[0][1]-terrainH(r[0][0],r[0][2])).toFixed(2),m.pow,+(m.eye||0).toFixed(2),echoOn()?1:0])}S.fp=false;G.me=m0;return o})()`);
  ok(v.every(x => !x[3] && x[4] < .01 && !x[5]), 'its view stays the same through all of it: no sight comes on', v); ok(v[4][2] < 2.1 && v[4][2] > 1.3, `through its eyes as a person: ${v[4][2]} m up`, v);
  const t = J(`(()=>{const m0=G.me,m=__s,o={};__home(m,1);G.me=m;o.b=TIC?1:0;IN.d={fwd:1};IN.e={roar:1};const I=readInput(m);o.mz=hypot(I.mx,I.mz);IN.d={};IN.e={};G.me=m0;return o})()`); ok(t.mz > .5, 'its controls work as a person\'s', t);
}
if (P('ai')) {
  /* what people make of it, standing still in moonlight and looking straight at it */
  const doubt = (d, sec, o = '') => J(`(()=>{const h=__h,m=__home(__s,1);${o};h.ai=mkHumAI(h.id);h.ai.shy=globalThis.__shy||0;h.lt={k:'torch',lit:1,fuel:200};__put(h,__O[0],__O[1]-${d},0);h.lt.lit=1;const L=wxMoonAt;let n=0,k=0,th=0;for(let i=0;i<${sec}*7;i++){G.t+=.143;SENSE.L.clear();if(!skinFooled(h,m)){th=1;break}n+=.143}const B=h.ai.sws.get(m.id);h.ai=null;__away(h);return {k:+B.k.toFixed(2),n:+n.toFixed(1),th}})()`);
  const far = doubt(35, 30), mid = doubt(15, 30), near_ = doubt(6, 20), close = doubt(3, 20);
  ok(!far.th && far.k == 0, 'at 35 m nobody has any doubt, however long they look', far); ok(mid.th && mid.n > 2.5, `at 15 m something is off: known after ${mid.n} s`, mid); ok(near_.th && near_.n < 1.6 && close.n < 1, `at 6 m after ${near_.n} s, at 3 m ${close.n} s`, [near_, close]);
  const shy = (E(`globalThis.__shy=1;0`), doubt(15, 30)); E(`globalThis.__shy=0;0`); ok(shy.th && shy.n < mid.n * .7, `somebody it fooled before knows sooner (${shy.n} s)`, shy);
  const away = doubt(8, 12, `__h.x=0`), back = J(`(()=>{const h=__h,m=__home(__s,1);h.ai=mkHumAI(h.id);h.lt=null;__put(h,__O[0],__O[1]-9,PI);let f=1;for(let i=0;i<60;i++){G.t+=.143;SENSE.L.clear();if(!skinFooled(h,m))f=0}const k=h.ai.sws.get(m.id).k;h.ai=null;__away(h);return [f,k]})()`);
  ok(back[0] && back[1] < .05, 'behind somebody\'s back it is not found out', back);
  const told = J(`(()=>{const h=__h,m=__home(__s,1);h.ai=mkHumAI(h.id);__put(h,__O[0],__O[1]-18,0);const a=skinFooled(h,m);h.ai.threat={p:[...m.pos],v:[0,0,0],t:G.t,id:m.id,see:0};G.t+=.1;const b=skinFooled(h,m);h.ai=null;__away(h);return [a,b]})()`); ok(told[0] && !told[1], 'when somebody near cries out about it, they know too', told);
  const dark = J(`(()=>{const h=__h,m=__home(__s,1);h.ai=mkHumAI(h.id);const s0=h.ai.shy||0;__put(h,__O[0],__O[1]-18,PI);h.ai.threat={p:[...m.pos],v:[0,0,0],t:G.t,id:m.id,see:0};let f=0;for(let i=0;i<8;i++){G.t+=.15;SENSE.L.clear();if(skinFooled(h,m))f++}const r=[f,(h.ai.shy||0)-s0];h.ai=null;__away(h);return r})()`); ok(dark[0] == 0 && dark[1] == 1, 'told with their back to it they know it all the same, and learn it once', dark);
  /* (one time in four it goes on as it is: it is asked again) */
  let w; for (let n = 0; n < 5 && !(w && w.o.length); n++) w = J(`(()=>{const m=__s,A=m.ai=mkMonAI(0);__home(m,0);for(const h of hunters())__away(h);const h=__put(__h,__O[0]+2,__O[1]+45,0);h.lt=null;h.lft=null;h.lastMon=null;h.hurtT=-99;A.rest=20;A.mode='prowl';A.mt=0;A.lull=G.t+30;A.know.set(h.id,{p:[...h.pos],v:[0,0,0],t:G.t,q:1});let t=0,o=[],mn=99,f=0,hit=0;for(let i=0;i<30*90&&alive(h);i++){T0+=1/30;G.rin={};for(const e of G.ents){e.own=e===m?null:'x'+e.id;if(e!==m)G.rin[e.id]={...IDLE,yaw:e===h?0:0}}h.pos=[__O[0]+2,terrainH(__O[0]+2,__O[1]+45),__O[1]+45];logic(1/30);if(h.lastMon==m.id&&h.hurtT>G.t-1)hit=1;if((m.form||0)!=f){f=m.form||0;o.push([f?'person':'beast',+dist2(m.pos,h.pos).toFixed(1),+G.t.toFixed(0)])}}const r={o,dead:!alive(h),form:m.form||0,hit};m.ai=null;m.own='x';__away(m);h.life=100;h.kst=null;setState(h,'ok');h.state='ok';__away(h);return r})()`);
  ok(w.o.length >= 2 && w.o[0][0] == 'person' && w.o[0][1] > 20 && w.o[1][0] == 'beast' && w.o[1][1] > 2.5 && w.o[1][1] < 14, 'the AI takes the shape out of sight, walks up to somebody alone, and drops it a few metres off: ' + JSON.stringify(w.o), w); /* (not always to the death: 50c-left, 50d) */ ok(w.dead || w.hit || w.o.length > 2, 'and has them', w);
  /* somebody dies under its hands while it is a person: it does not turn from them at once (50d), but becomes itself over them */
  const ov = J(`(()=>{const m=__s,A=m.ai=mkMonAI(0);__home(m,1);for(const h of hunters())__away(h);const h=__put(__h,__O[0]+.9,__O[1],0);Object.assign(h,{state:'ok',kst:null,life:2,lft:null});blowTo(h,30,m,'sk_none');const dead=!alive(h),p0=[...m.pos];let mu=0,t1=null;for(let i=0;i<30*12;i++){T0+=1/30;G.winner=null;G.rin={};for(const e of G.ents){e.own=e===m?null:'x'+e.id;if(e!==m)G.rin[e.id]={...IDLE}}logic(1/30);G.winner=null;if(A.mu&&A.mu.h===h)mu++;if(t1==null&&!m.form&&!(m.fm>0))t1=i/30}const r={dead,mu,t1,far:+dist2(m.pos,p0).toFixed(1)};m.ai=null;m.own='x';h.life=100;h.kst=null;setState(h,'ok');h.state='ok';__away(h);return r})()`);
  ok(ov.dead && ov.mu > 20 && ov.t1 > 2 && ov.t1 < 5, `a kill as a person: it becomes itself over them (after ${ov.t1} s) and does not turn away at once`, ov);
}
if (P('voice')) {
  const V = J(`(()=>{const L=labAll(labParts()),n={};for(const j of L.J)if(/^sk/.test(j[0]))n[j[0]]=(n[j[0]]||0)+1;const miss=['skroar','skgrowl','skrattle','skhurt','skturn','skpain','skhum','skstep','skdrag'].filter(k=>!SND[k]||!n[SND[k][0]]);return {n,miss}})()`); ok(!V.miss.length, 'every sound of it is made', V);
  const h = J(`(()=>{const L=[],f0=fxHook;let W=null;/* (its own sounds: the other monsters of the night walk too) */fxHook=e=>{if(e.type=='snd'&&(W==null||e.id==null||e.id==W))L.push(e.n);return f0(e)};const run=(f,s)=>{L.length=0;const m=__home(__s,f);W=m.id;m.humT=f?2:null;__drive(m,s*30,()=>({mz:1}));return [...new Set(L)]};const a=run(1,5),b=run(0,5);L.length=0;const m=__home(__s,0);__drive(m,2,i=>({q:i==0}));const c=[...L];fxHook=f0;__away(m);return {a,b,c}})()`);
  ok(h.a.includes('step') && !h.a.some(n => /mstep|growl|roar|mbreath/.test(n)), 'as a person: a person\'s footsteps and nothing of the creature', h.a); ok(h.a.includes('skhum'), 'and now and then a hum'); ok(h.b.includes('mstep') && !h.b.includes('skhum'), 'as itself: its own heavy steps', h.b); ok(h.c.includes('skturn'), 'the change is heard', h.c);
  ok(E(`HEAR_R.skturn`) == 25 && E(`SKW.hear`) == 25, 'as far as 25 m');
}
await g.close(); console.log(fails ? fails + ' failed' : 'skinwalker ok'); process.exit(fails || process.exitCode ? 1 : 0);
