// The third monster, the Skinwalker (docs/work/skinwalker.md, docs/work/four-monsters.md): its numbers, the change into a
// person and back, what it can and cannot do as one, what gives it away and what does not. Logic only, in Node.
// Usage: node scripts/test-skin.mjs [part=cast,beast,form,hit,sense,ai,voice,net]
import {bootNode} from './lib-node-game.mjs';
const ALL = 'cast,beast,form,hit,sense,ai,voice,net', PART = ((process.argv.find(a => a.startsWith('part=')) || '').slice(5) || ALL).split(','), P = k => PART.includes(k);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5, day: false, pre: "SET.mon=3;SET.mk='o';SET.wake=0;SET.wx=1"});
const E = s => g.ev(s), J = s => JSON.parse(E(`JSON.stringify(${s})`)), near = (a, b, d) => Math.abs(a - b) <= d;

E(`for(const e of G.ents)e.ai=null;window.__b=monsters().find(m=>mtypeOf(m)==0);window.__s=monsters().find(isSkin);window.__h=hunters().find(h=>h!==G.me);
 (()=>{let best=null,bs=1e9;for(let i=0;i<900;i++){const x=(i%30-15)*8,z=(floor(i/30)-15)*8;let c=0;for(let k=0;k<9;k++){treesNear(x,z+k*5,t=>{if(abs(t.x-x)<3)c++});if(waterAt(x,z+k*5)!=null||propHit([x,terrainH(x,z+k*5)+1,z+k*5],1))c+=5;c+=abs(terrainH(x,z+k*5)-terrainH(x,z+k*5+5))*2}if(c<bs){bs=c;best=[x,z]}}window.__O=best})();
 window.__put=(e,x,z,yaw=0)=>{setState(e,'ok');e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.wv=[0,0];e.yaw=e.look=yaw;e.anim=null;e.ground=true;e.cd=0;return e};
 window.__away=e=>__put(e,__O[0]+300+G.ents.indexOf(e)*4,__O[1],0);for(const o of G.ents)__away(o);
 window.__drive=(e,n,I)=>{for(let i=0;i<n;i++){T0+=1/30;G.rin={};for(const o of G.ents){o.own=o===G.me?Net.id:'x'+o.id;G.rin[o.id]={...IDLE,yaw:o.look||0}}G.rin[e.id]={...IDLE,yaw:0,pitch:0,...I(i,e)};logic(1/30)}};
 window.__home=(m,f)=>{__put(m,__O[0],__O[1],0);m.form=f;m.fm=f;m.fcN=0;m.pain=0;m.stagV=0;m.stag=0;m.tool=null;m.life=m.maxLife;skinClean(m);if(f)m.dis=skinLook();return m};0`);

if (P('cast')) {
  ok(J(`monsters().map(mtypeOf).sort()`).join() == '0,1,2', 'one of each, with three monsters: all three');
  ok(E(`mwText(mwNight())`).includes('Skinwalker'), 'the sunset says which are about: ' + E(`mwText(mwNight())`));
  const cast = (k, n) => J(`castKinds('${k}',${n})`);
  ok(cast('s', 2).join() == '2,2' && new Set(cast('o', 2)).size == 2, 'the Skinwalker alone; one of each with two are two different ones');
  const r = Array.from({length: 600}, () => cast('r', 1)[0]), n = [0, 1, 2].map(k => r.filter(x => x == k).length); ok(n.every(x => x > 140 && x < 260), `random: about a third each (${n.join(', ')} of 600)`);
  ok(E(`mkOf({mon:1,mk:'s'})`) == 's' && E(`mkOf({mon:1,mk:'x'})`) == 'b', 'its letter is known, an unknown one is the Beast');
  const c = J(`(()=>{const P0=LB.players,S0={...SET},so=LB.solo;LB.solo=0;SET.mk='s';SET.mon=3;SET.who='pick';SET.pick=['z1','z2','z3'];LB.players=[P0[0],{...P0[0],id:'q1',pid:'z1',name:'Old',mk:undefined},{...P0[0],id:'q2',pid:'z2',name:'Mid',mk:1},{...P0[0],id:'q3',pid:'z3',name:'New',mk:MKN}];const L=castNight().setup.ents.filter(d=>d.mon).map(d=>[d.name,d.mtype|0]);LB.players=P0;Object.assign(SET,S0);LB.solo=so;return L})()`);
  ok(c.length == 3 && c.every(([n, k]) => n == 'New' ? k == 2 : k == 0), 'somebody whose page does not know it plays the Beast', c);
}
if (P('beast')) {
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
  ok(near(v[0], 3.9, .25), `as a person it runs ${v[0].toFixed(2)} m/s`, v); ok(near(v[1], v[2], .35), `and walks as people do (${v[1].toFixed(2)}, they ${v[2].toFixed(2)})`, v);
  const no = J(`(()=>{const m=__home(__s,1),o={};const ev=G.ev;__drive(m,2,i=>({roar:1,f:1,grab:1,gh:1,dodge:i?null:[1,0,0]}));o.roar=m.roarT>0||!!m.anim||m.state!='ok';__home(m,1);let top=0;__drive(m,30,i=>{top=max(top,m.pos[1]-terrainH(m.pos[0],m.pos[2]));return {jumpHeld:i<12?1:0,jump:i==0?1:0}});o.top=top;o.ch=m.charge;__home(m,1);const T=(()=>{let b=null;for(let i=0;i<4000&&!b;i++){const x=(random()-.5)*300,z=(random()-.5)*300;treesNear(x,z,t=>{if(!b&&hypot(t.x-x,t.z-z)<1.1&&t.H>8)b=[x,z,t]})}return b})();__put(m,T[0],T[1]);__drive(m,20,()=>({use:1,yaw:atan2(T[2].x-T[0],T[2].z-T[1])}));o.st=m.state;__home(m,0);return o})()`);
  ok(!no.roar, 'as a person it neither roars, grabs nor dodges', no); ok(no.top > .3 && no.top < 1.2 && !no.ch, `it jumps as a person does (${no.top.toFixed(2)} m), no leap`, no); ok(no.st == 'ok', 'it does not climb trunks', no);
  const why = J(`(()=>{const m=__home(__s,0),o=[];o.push(skinNo(m));m.ground=false;o.push(skinNo(m));m.ground=true;m.state='tree';o.push(skinNo(m));m.state='hold';o.push(skinNo(m));m.state='ok';m.wsw=1;o.push(skinNo(m));m.wsw=0;return o})()`);
  ok(why[0] == '' && why.slice(1).every(w => w.length > 3 && w.split(' ').length <= 4), 'not in a leap, up a tree, holding somebody or in water, and it says why: ' + why.slice(1).join(' '), why);
  const hit = J(`(()=>{const m=__home(__s,0),o=[];__drive(m,1,()=>({q:1}));__drive(m,20,()=>({}));hurtMon(m,12,__h,'none');o.push(m.form);__home(m,1);hurtMon(m,8,__h,'none');o.push(m.form);__home(m,1);hurtMon(m,90,__h,'revolver');o.push(m.form,m.life>700);const s=skinNo(m);__home(m,1);__drive(m,1,()=>({q:1}));__drive(m,10,()=>({}));const a=m.fm;hurtMon(m,12,__h,'none');__drive(m,12,()=>({}));const b=m.fm;__drive(m,90,()=>({}));o.push(a-b,m.fm);return o})()`);
  ok(hit[0] == 0, 'a blow while it becomes a person stops that', hit); ok(hit[1] == 1 && hit[2] == 0, 'a graze leaves it a person, a hard blow throws it out of it', hit); ok(hit[4] < .06 && hit[5] == 0, 'a blow on the way back holds it up, and it still gets there', hit);
  const dis = J(`(()=>{const o=[];for(let i=0;i<20;i++){const a=skinLook();o.push([hunters().some(h=>JSON.stringify(cleanAp(h.ap))==JSON.stringify(a)),a.f|0])}return o})()`);
  ok(dis.every(d => !d[0] && !d[1]), 'what it looks like is nobody who is here, with nothing over its face', dis);
  const own = J(`(()=>{const m=__home(__s,1),b=new Set(Object.keys(m));G.items.push({id:G.nid++,k:'axe',p:add(m.pos,[.4,.1,.6]),d:[1,0,0]});__drive(m,40,i=>({mz:.5,use:i>5&&i<20?1:0}));const t=m.tool&&m.tool.k;const over=Object.keys(m).filter(k=>!b.has(k));__drive(m,1,()=>({q:1}));const t2=m.tool;return {t,t2,over,st:m.state}})()`);
  ok(own.t == 'axe' && !own.t2, 'it picks up an axe as a person, and lets it fall when it changes', own); console.log('     new on it after a walk as a person: ' + own.over.join(' '));
  const gun = E(`(()=>{const m=__home(__s,1);G.items.push({id:G.nid++,k:'revolver',ammo:6,p:add(m.pos,[.4,.1,.6]),d:[1,0,0]});__drive(m,40,i=>({use:i>5&&i<20?1:0}));const t=m.tool&&m.tool.k||'';__home(m,0);__away(m);return t})()`); ok(gun != 'revolver', 'it takes no gun', gun);
}
if (P('hit')) {
  const blow = tool => J(`(()=>{const m=__home(__s,1),h=__h;h.life=100;h.wound=[0,0,0,0];h.limb=[1,1,1,1];h.brk=[0,0,0,0];h.lastMon=null;__put(h,__O[0],__O[1]+1.3,PI);if('${tool}')m.tool={id:G.nid++,k:'${tool}'};const l=h.life;let n=0;__drive(m,1,()=>({atk:1}));while(h.life==l&&n<60){__drive(m,1,()=>({}));n++}const r=[l-h.life,n/30,h.lastMon==m.id,h.state];__drive(m,30,()=>({}));__away(h);h.life=100;setState(h,'ok');return r})()`);
  const want = k => E(`WPN['${k}'].d*1.25`), a = blow(''), b = blow('bar');
  ok(near(a[0], want('none'), .6) && a[0] < 10 && a[2], `bare hands: ${a[0].toFixed(1)} life, as a person's (${want('none').toFixed(1)}), ${a[1].toFixed(2)} s after the press`, a); ok(near(b[0], want('bar'), .8), `with a crowbar: ${b[0].toFixed(1)}`, b);
  const hu = J(`(()=>{const h=G.me,q=__h;__away(__s);__put(q,__O[0],__O[1]);__put(h,__O[0],__O[1]+1.3,PI);h.life=100;q.tool=null;if(q.lt)q.lt=null;refreshHold(q);const l=h.life;let n=0;__drive(q,1,()=>({atk:1}));while(h.life==l&&n<60){__drive(q,1,()=>({}));n++}const r=[l-h.life,n/30,strOf(q)];h.life=maxLife(h);__away(h);__away(q);return r})()`);
  ok(near(hu[0] / hu[2], a[0], .6) && near(hu[1], a[1], .1), `the same blow from a person: ${hu[0].toFixed(1)} life after ${hu[1].toFixed(2)} s`, hu);
  const k = J(`(()=>{const m=__home(__s,1),h=__h;h.life=3;__put(h,__O[0],__O[1]+1.2,PI);let n=0;__drive(m,1,()=>({atk:1}));while(alive(h)&&n<60){__drive(m,1,()=>({}));n++}return [h.state,h.how,h.lastMon==m.id,dieTxt(h)]})()`); ok(k[0] == 'dead' && k[2] && /^sk_/.test(k[1]), 'a kill as a person is its own, in its own words: ' + k[3], k);
  const big = E(`(()=>{const m=__home(__s,0),h=G.me;h.life=maxLife(h);setState(h,'ok');__put(h,__O[0],__O[1]+2.2,PI);const l=h.life;let n=0;__drive(m,1,()=>({atk:1}));while(h.life==l&&n<60&&alive(h)){__drive(m,1,()=>({}));n++}const d=l-h.life;h.life=maxLife(h);setState(h,'ok');h.state='ok';__away(h);return d})()`); ok(big > 12, `as itself one blow costs ${big.toFixed(0)}`);
}
await g.close(); console.log(fails ? fails + ' failed' : 'skinwalker ok'); process.exit(fails || process.exitCode ? 1 : 0);
