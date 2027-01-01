// The second monster, the Pale One (docs/work/monsters.md): how it is chosen and cast, what makes it different, its
// senses and what is fair about them, its voice, and that old pages and saved nights still work. Logic only, in Node.
// Usage: node scripts/test-pale.mjs [part=cast,body,sense,click,voice,net,night]
import {readFileSync} from 'node:fs';
import {bootNode} from './lib-node-game.mjs';
const src = n => readFileSync(new URL(`../src/js/${n}.js`, import.meta.url), 'utf8');
const PART = ((process.argv.find(a => a.startsWith('part=')) || '').slice(5) || 'cast,body,sense,click,voice,net,night').split(','), P = k => PART.includes(k);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5, day: false, pre: "SET.mon=2;SET.mk='o';SET.wake=0"});   // (the first two kinds, one of each)
const E = s => g.ev(s), J = s => JSON.parse(E(`JSON.stringify(${s})`));

if (P('cast')) {
  ok(J(`monsters().map(m=>m.mtype?1:0).sort()`).join() == '0,1', 'one of each: a Beast and a Pale One');
  ok(J(`monsters().map(monCalled).sort()`).join() == 'The Beast,The Pale One', 'they are called by what they are', J(`monsters().map(monCalled)`));
  ok(E(`mwText(mwNight())`) == 'Monsters: the Beast and the Pale One', 'the sunset says which are about: ' + E(`mwText(mwNight())`));
  const cast = (k, n) => J(`castKinds('${k}',${n})`);
  ok(cast('b', 3).join() == '0,0,0' && cast('p', 2).join() == '1,1' && new Set(cast('o', 2)).size == 2 && new Set(cast('o', 3)).size == 3, 'the Beast, the Pale One, one of each: what was asked for');
  const r = Array.from({length: 600}, () => cast('r', 1)[0]), n = [0, 1, 2, 3].map(k => r.filter(x => x == k).length); ok(n.every(x => x > 105 && x < 200), `random: about a quarter each (${n} of 600)`);
  ok(E(`mkOf({mon:1})`) == 'b' && E(`mkOf({mon:1,mk:'x'})`) == 'b' && E(`mkOf({mon:1,mk:'o'})`) == 'r' && E(`mkOf({mon:2,mk:'o'})`) == 'o', 'no choice, or one this page does not know, is the Beast; one of each needs two');
  ok(E(`SET_DEF.mk`) == 'b', 'a new game has the Beast, as before');
  /* people on a page from before there were two */
  const c = J(`(()=>{const P0=LB.players,S0={...SET},so=LB.solo;LB.solo=0;SET.mk='p';SET.mon=2;SET.who='pick';SET.pick=['z1','z2'];LB.players=[P0[0],{...P0[0],id:'q1',pid:'z1',name:'Old',mk:undefined},{...P0[0],id:'q2',pid:'z2',name:'New',mk:1}];const L=castNight().setup.ents.filter(d=>d.mon).map(d=>[d.name,d.mtype?1:0]);LB.players=P0;Object.assign(SET,S0);LB.solo=so;return L})()`);
  ok(c.length == 2 && c.every(([n, k]) => k == (n == 'New' ? 1 : 0)), 'somebody on an older page is always the Beast, whatever was picked', c);
  ok(E(`pubOn.toString().includes('mk: PUB_MK')&&['b','p','r'].includes(PUB_MK)`), 'the public game: ' + E(`PUB_MK`));
}
E(`for(const e of G.ents)e.ai=null;window.__b=monsters().find(m=>!isPale(m));window.__p=monsters().find(isPale);0`);
if (P('body')) {
  const life = J(`[__b.maxLife,__p.maxLife]`); ok(Math.abs(life[1] / life[0] - .8) < .02, `less life: ${life[1]} to ${life[0]}`);
  ok(E(`__p.rig.po===true||__p.rig.PO===true||__p.rig!==__b.rig&&__p.rig.J!==__b.rig.J`), 'its own bones');
  /* both run the same open line */
  E(`(()=>{let best=null,bs=1e9;for(let i=0;i<900;i++){const x=(i%30-15)*8,z=(floor(i/30)-15)*8;let c=0;for(let k=0;k<9;k++){treesNear(x,z+k*5,t=>{if(abs(t.x-x)<3)c++});if(waterAt(x,z+k*5)!=null||propHit([x,terrainH(x,z+k*5)+1,z+k*5],1))c+=5;c+=abs(terrainH(x,z+k*5)-terrainH(x,z+k*5+5))*2}if(c<bs){bs=c;best=[x,z]}}window.__O=best;
   window.__put=(e,x,z,yaw)=>{setState(e,'ok');e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.yaw=e.look=yaw;e.anim=null;e.ground=true;return e};
   for(const o of G.ents)__put(o,__O[0]+300+o.id*4,__O[1],0);
   window.__drive=(e,n,I)=>{for(let i=0;i<n;i++){T0+=1/30;G.rin={};for(const o of G.ents){o.own=o===G.me?Net.id:'x'+o.id;G.rin[o.id]={...IDLE,yaw:o.look||0}}G.rin[e.id]={...IDLE,yaw:0,pitch:0,...I(i,e)};logic(1/30)}};return 0})()`);
  const pow = on => E(`__p.pow=${on};__p.eye=${on};0`); pow(0);
  const run = k => E(`(()=>{const m=__${k};__put(m,__O[0],__O[1],0);__drive(m,45,()=>({mz:1,fw:1,run:1}));const v=hypot(m.vel[0],m.vel[2]);__put(m,__O[0]+300+m.id*4,__O[1],0);return v})()`), vb = run('b'), vp = run('p');
  ok(Math.abs(vp / vb - 1.035) < .012, `with its sight off it runs as the Beast does, a touch quicker: ${vp.toFixed(2)} to ${vb.toFixed(2)} m/s`);
  pow(1); const vo = run('p'); pow(0); ok(Math.abs(vo / vb - 1.14) < .012, `with its sight on it is faster: ${vo.toFixed(2)}`);
  const walk = k => E(`(()=>{const m=__${k};__put(m,__O[0],__O[1],0);__drive(m,45,()=>({mz:1,fw:1}));const v=hypot(m.vel[0],m.vel[2]);__put(m,__O[0]+300+m.id*4,__O[1],0);return v})()`), wb = walk('b'), wp = walk('p'); pow(1); const wo = walk('p'); pow(0);
  ok(Math.abs(wp / wb - 1.035) < .02 && Math.abs(wo / wb - 1.14) < .02, `walking alike: ${wb.toFixed(2)}, ${wp.toFixed(2)}, ${wo.toFixed(2)}`);
  /* it never lurches: turned on at a run, the speed comes up over some frames */
  const L = J(`(()=>{const m=__p;__put(m,__O[0],__O[1],0);const o=[];__drive(m,40,i=>({mz:1,fw:1,run:1,q:i==22?1:0}));m.pow=0;m.eye=0;let mx=0;for(let i=0;i<40;i++){__drive(m,1,()=>({mz:1,fw:1,run:1,q:i==5?1:0}));o.push(hypot(m.vel[0],m.vel[2]))}for(let i=8;i<o.length;i++)mx=max(mx,abs(o[i]-o[i-1]));m.pow=0;m.eye=0;__put(m,__O[0]+300,__O[1],0);return [mx,o[39]/o[4]]})()`);
  ok(L[0] < .35 && L[1] > 1.07, 'turned on while it runs, the speed comes up smoothly', L);
  /* the page of whoever plays it reckons with the same numbers (72-netsync) */
  ok(['run', 'walk', 'leap'].every(k => src('72-netsync').includes(`monMul(m, '${k}')`)) && src('45-climb').includes("monMul(m, 'climb')"), 'its own page and the host use the same numbers');
  const leap = k => E(`(()=>{const m=__${k};__put(m,__O[0],__O[1],0);__drive(m,20,i=>({jumpHeld:1,jump:i==0?1:0,pitch:.3}));__drive(m,1,()=>({jumpHeld:0,pitch:.3}));let mx=0;for(let i=0;i<60;i++){__drive(m,1,()=>({pitch:.3}));mx=max(mx,hypot(m.pos[0]-__O[0],m.pos[2]-__O[1]));if(m.ground&&i>8)break}__put(m,__O[0]+300+m.id*4,__O[1],0);return mx})()`), lb = leap('b'), lp = leap('p'); pow(1); const lo = leap('p'); pow(0);
  ok(Math.abs(lp / lb - 1) < .05 && lo > lb * 1.08, `leaps as far as the Beast, with its sight on further: ${lb.toFixed(1)}, ${lp.toFixed(1)}, ${lo.toFixed(1)} m`);
  ok(E(`mtOf(__p).hit==.8&&mtOf(__p).stag>1&&mtOf(__p).climb==1&&mtOf(__p).on.climb==1.15&&['run','walk','leap','climb','life','hit'].every(k=>mtOf(__b)[k]===1)&&!mtOf(__b).on`), 'lighter blows, staggers more, climbs quicker with its sight on; the Beast is as it was');
  /* how far off it locks on to somebody: 1.3 times the Beast's with the sight on, but never to somebody it does not see */
  E(`window.__snap=(m,o={})=>{const h=hunters()[1],far=[];__put(m,__O[0],__O[1],0);let R=0;for(let d=3;d<9;d+=.1){for(let k=0;k<30;k++){T0+=1/30;__put(h,__O[0],__O[1]+d,PI);Object.assign(h,o);stirOf(h)}m.at=null;m.cd=0;if(monTarget(m,MA.range,MA.cone,0)===h)R=d}__put(h,__O[0]+300,__O[1]+20,0);__put(m,__O[0]+300+m.id*4,__O[1],0);return R}`);
  const mv = '{vel:[3,0,0]}', sb = E(`__snap(__b,${mv})`), s0 = E(`__snap(__p,${mv})`); pow(1); const s1 = E(`__snap(__p,${mv})`), s2 = E(`__snap(__p)`); pow(0);
  ok(Math.abs(sb - 5.2) < .15 && Math.abs(s0 - sb) < .05 && Math.abs(s1 - 6.76) < .15, `locks on from ${sb.toFixed(1)} m (Beast), ${s0.toFixed(1)} (sight off), ${s1.toFixed(1)} (on)`);
  ok(Math.abs(s2 - sb) < .05, `  to somebody still and quiet only from the usual ${s2.toFixed(1)} m`);
  ok(E(`(()=>{__p.pow=__p.eye=1;const h=hunters()[1];__put(__p,__O[0],__O[1],0);__put(h,__O[0],__O[1]+6.3,PI);h.vel=[3,0,0];T0+=1;stirOf(h);const w=wallCut;let a=monTarget(__p,MA.range,MA.cone,0)===h;const f=monCanTouch;monCanTouch=()=>false;const b=monTarget(__p,MA.range,MA.cone,0)===h;monCanTouch=f;__p.pow=__p.eye=0;__put(h,__O[0]+300,__O[1]+20,0);return a&&!b})()`), '  never through a wall');
}
if (P('sense')) {
  /* somebody d metres in front of it who has been like o for t seconds */
  E(`window.__h=hunters()[1];window.__at=(d,o={},t=2)=>{const h=__h;setState(h,'ok');Object.assign(h,{crouch:false,prone:false,limb:[1,1,1,1],wound:[0,0,0,0],en:100,tired:0,vel:[0,0,0],aim:0,anim:null,act:null,use:null,rl:0,yaw:0,look:0,pitch:0},o);h.ground=true;for(let i=0;i<t*30;i++){T0+=1/30;h.pos=[__p.pos[0],0,__p.pos[2]+d];h.pos[1]=terrainH(h.pos[0],h.pos[2]);if(o.turn){h.yaw+=o.turn/30;h.look=h.yaw}stirOf(h)}return h};PALE_EAR.length=0;0`);
  const see = (d, o, t) => E(`(()=>{__p.pow=1;const h=__at(${d},${o || '{}'},${t || 2});return paleSee(__p,h)})()`);
  ok(see(12, '{vel:[4.5,0,0]}') > .2 && see(40, '{vel:[4.5,0,0]}') == 0, 'its sight: somebody running near is seen, far off not');
  const st = [1.3, 2, 4, 8].map(d => see(d)); ok(st.every(v => v === 0), 'somebody still and quiet is not there, however near', st);
  ok(see(1) > 1, '  but touching is knowing');
  ok(E(`(()=>{const h=__at(4);return stirOf(h)===0&&echoAmt(stirOf(h),4)===0&&!stirred(__p,h)&&paleBlind(__p,h)})()`), '  nor in its picture, nor for its dot');
  const c = see(5, '{vel:[1,0,0],crouch:true}'), w = see(5, '{vel:[1.8,0,0]}'), r5 = see(5, '{vel:[5,0,0]}'); ok(c > 0 && c < w && w < r5 && see(12, '{vel:[1,0,0],crouch:true}') == 0, '  creeping only from close by, walking further, running furthest', [c, w, r5]);
  ok(see(4, '{turn:3}') === 0 && see(4, '{aim:1}') === 0, '  turning round or aiming makes no noise (440)'); ok(see(4, '{rl:1}') > 0 && see(4, '{use:{k:"mkfire",t:1}}') > 0 && see(4, '{en:5,tired:1}') > 0, '  reloading, working with the hands and hard breathing give away');
  const gone = J(`(()=>{const h=__at(4,{vel:[4,0,0]},2),o=[stirOf(h)];h.vel=[0,0,0];for(let i=0;i<90;i++){T0+=1/30;o.push(stirOf(h))}return o})()`);
  ok(gone[0] > .7 && gone.every((v, i) => !i || v <= gone[i - 1] + 1e-9 && gone[i - 1] - v < .12) && gone[20] > .03 && gone[75] === 0, '  who stops fades over a second or two, nobody pops out', [gone[0], gone[10], gone[20], gone[40], gone[75]]);
  ok(E(`(()=>{const h=__at(4);fxHook({type:'snd',n:'hurt',v:1,p:h.pos,id:h.id});stirNoise(h,32);T0+=.15;return stirOf(h)>.3})()`), '  a cry shows who made it');
  ok(E(`(()=>{const h=__at(4);h.state='dead';h.deadT=5;T0+=2;stirOf(h);T0+=2;const v=stirOf(h);setState(h,'ok');h.deadT=0;return v===0&&paleSee(__p,h)===0})()`), '  the dead who lie still are not there');
  /* a click at will outlines whoever its wave meets in plain view (440): still, quiet, dead; not behind a wall or a hill, not before the wave is there, and gone in about a second */
  { const pg = (d, x = '', v = 'CLICK.v') => J(`(()=>{const h=__at(${d}),l=los,w=covered;PING.m=new WeakMap();${x}const t=T0,g=G.t;STIR.m.delete(h);try{los=()=>!globalThis.__hid;covered=()=>!!globalThis.__cov;__p.pow=1;palePing({type:'snd',n:'pclick',id:__p.id,p:[...__p.pos],v:${v}});const o=[];for(let i=0;i<60;i++){T0+=.05;const k=pinged(__p,h);o.push([k,h.state=='dead'?0:paleSee(__p,h),stirred(__p,h)?1:0])}return o}finally{los=l;covered=w;globalThis.__hid=globalThis.__cov=0;T0=t;G.t=g;setState(h,'ok');PING.m=new WeakMap()}})()`);
    const a = pg(9), on = a.filter(v => v[0] > .15).length * .05, first = a.findIndex(v => v[0] > .1) * .05, b = pg(9, 'globalThis.__hid=1;'), b2 = pg(9, 'globalThis.__cov=1;'), c = pg(9, '', '.9'), e = pg(60), f = pg(9, "setState(h,'dead');h.deadT=9;"), q = pg(9, '', 'CLICK.v-CLICK.dv*5');
    ok(Math.max(...a.map(v => v[0])) > .9 && a.some(v => v[1] > .5) && a.some(v => v[2]) && first >= .25 && first <= .4 && on > .7 && on < 1.4, `a click outlines somebody still and quiet 9 m off, after ${first.toFixed(2)} s, for ${on.toFixed(2)} s`, a.map(v => +v[0].toFixed(2)).join());
    ok([b, b2, c, e].every(r => r.every(v => !v[0] && !v[1] && !v[2])), '  not behind something, not under the cloth of a tent, not by the quiet clicks of an AI one, not too far off'); ok(f.some(v => v[0] > .9), '  a body lying there as well: it says nothing about who is alive'); ok(q.filter(v => v[0] > .15).length * .05 > on + .3, '  longer for the sixth in a row'); }
  ok(!/vec3\(\.(4|5|6)\d*,\.(1|2)\d*,\.[01]/.test(E(`echoGLSL()`)), 'nothing red in the white (440)');
  ok(E(`typeof echoLife+typeof lifeFade`) == 'undefinedundefined' && !E(`echoGLSL()`).includes('uLf'), 'no monster sees hearts any more');
  ok(E(`(()=>{const h=__at(6);__p.pow=1;__p.eye=1;const K={q:2,t:G.t-2,v:[0,0,0],p:[...h.pos]};return paleLost(__p,h,K)})()`), 'its AI has lost somebody who went still, and does not strike at them');
  /* its AI's own senses, seconds on end, with somebody 6 m in front of it: still and quiet it never learns of them, walking it does */
  const kn = o => J(`(()=>{const m=__p,h=__at(6,${o}),A=mkMonAI(0),I={...IDLE},t0=G.t,a0=m.ai,y0=[m.look,m.yaw];let q=0;m.ai=A;A.tk=0;m.look=m.yaw=0;hunters().forEach(x=>{if(x!==h){x.pos=[m.pos[0]+400,0,m.pos[2]];x.pos[1]=terrainH(x.pos[0],x.pos[2])}});for(let i=0;i<150;i++){T0+=1/30;G.t+=1/30;m.pow=1;m.eye=1;A.tk-=1/30;stirOf(h);monAI(m,A,I,1/30);const K=A.know.get(h.id);if(K)q=max(q,K.q)}m.pow=0;m.eye=0;m.anim=null;m.ai=a0;[m.look,m.yaw]=y0;G.t=t0;return q})()`);
  const k0 = kn('{}'), k1 = kn('{vel:[2,0,0]}'); ok(k0 === 0 && k1 > 0, 'its AI never learns of somebody who stands still and quiet 6 m before it, of somebody walking it does', [k0, k1]);
  ok(E(`(__p.pow=1,monSees(__p,__at(3.5)))===paleSee(__p,__h)&&(__p.pow=0,monSees(__p,__h)===senseSee(__p,__h))`), 'with it off it sees by the light there is, as anybody');
  /* the plain sight of every kind: people's own times see (39b). The Pale One's is half the Beast's (owner message 363) */
  const eye = k => E(`(()=>{const m=__${k},p=m.pow,at=m.pos,n0=16;m.pow=0;WX.force=1;let sum=0;for(let a=0;a<n0;a++){let far=0;const x0=__b.pos[0],z0=__b.pos[2];m.pos=[x0,terrainH(x0,z0),z0];for(let d=5;d<90;d+=.5){const x=x0+sin(a/n0*TAU)*d,z=z0+cos(a/n0*TAU)*d;setState(__h,'ok');__h.pos=[x,terrainH(x,z),z];__h.vel=[1.8,0,0];SENSE.L.clear();if(d<seeReach(senseLight(__h))*mtOf(m).see*wxSee())far=d}sum+=far}m.pow=p;m.pos=at;WX.force=null;return round(sum/n0*10)/10})()`), e1 = eye('b'), e2 = eye('p');
  ok(E(`MTYPES[0].see==1.25&&MTYPES[1].see==.625&&senseSee.toString().includes('mtOf(v).see')`) && e2 > 4 && Math.abs(e2 / e1 - .5) < .1, `plain sight: the Pale One makes people out from half as far as the Beast (${e2} m to ${e1})`);
  /* it comes close: whoever keeps still for it holds their breath, before the Beast (or on the move) they may scream */
  const scr = (k, o) => E(`(()=>{let n=0;const f=fxHook,h=__h,e0=emit;for(let j=0;j<40;j++){for(const x of hunters())if(x!==h){x.pos=[__p.pos[0]+400,0,__p.pos[2]];x.mSeen={}}__at(6,${o},.3);STIR.m.delete(h);h.vel=${o}.vel||[0,0,0];h.mSeen={};h.scrAt=null;h.stT=0;h.scrN=0;const m=__${k},p0=m.pos;m.pos=[...__p.pos];monFright(m,1/30);if(h.scrAt!=null)n++;h.scrAt=null;m.pos=p0}return n})()`);
  const s0 = scr("p", "{}") + scr("p", "{yaw:9}"), s1 = scr('p', '{vel:[4,0,0]}'), sb = scr('b', '{}'); ok(s0 === 0 && s1 > 5 && sb > 5, 'nobody who keeps still for it screams with fright as it comes close', [s0, s1, sb]);
  /* the aiming dot does not find somebody it cannot see */
  ok(E(`(()=>{const g0=G.me,p=__p;G.me=p;p.pow=p.eye=1;const h=__at(5),k0=ECHO.k,o=add(p.pos,[0,1,0]),r=()=>aimRay(o,[0,0,1],9,p,.8,echoSees).who===h;ECHO.k=1;const a=r();__at(5,{vel:[4,0,0]},.5);const b=r();ECHO.k=0;__at(5);const c=r();ECHO.k=k0;G.me=g0;return !a&&b&&c})()`), '  and its aiming dot goes through them');
  const hear = E(`(()=>{const h=__at(60);emit('shot',{p:add(h.pos,[0,1,0]),d:[0,0,1],sg:1,id:h.id});__p.ai={};__b.ai={};fxHook({type:'shot',p:h.pos,d:[0,0,1],sg:1,id:h.id});const s=paleHeard(__p,h);__p.ai=__b.ai=null;return s?1:0})()`);
  ok(hear == 1, 'a shot gives away the spot');
  ok(E(`(()=>{PALE_EAR.length=0;__p.ai={};fxHook({type:'snd',n:'crunch',v:1,p:__p.pos,id:__p.id});fxHook({type:'snd',n:'thud',v:1,p:__p.pos});const n=PALE_EAR.length;__p.ai=null;return n})()`) == 0, 'its own noises are nobody else\'s');
  ok(E(`mtOf(__p).hear>1&&mtOf(__b).hear===1`), 'it hears further than the Beast');
  /* its ears and head go to a sound, not to its own */
  const turn = J(`(()=>{const p=__p.pos;__p.earT=null;__p.earA=0;paleTurn({type:'snd',n:'thud',v:1,p:[p[0]+8,p[1],p[2]],id:__p.id});const own=__p.earT;paleTurn({type:'snd',n:'thud',v:1,p:[p[0]+8,p[1],p[2]]});return {own,a:__p.earA,t:__p.earT!=null,b:__b.earT??null}})()`);
  ok(turn.own == null && turn.t && Math.abs(turn.a - Math.PI / 2) < .01 && turn.b == null, 'its head goes to a sound, not to its own; the Beast stays as it was', turn);
  /* the white never flashes: however fast somebody switches it, it swings less than three times a second; each body inks the ground at most every .7 s */
  const fls = [2, 4, 6, 9].map(f => J(`(()=>{const __pf=${f},m={...__p,mtype:1,pow:0,state:'ok'},o=[];let u=0,was=0,n=0,k0=0;for(let i=0;i<300;i++){if(i%__pf==0)m.pow=m.pow?0:1;const k=echoEase(m,1/30);o.push(k)}for(let i=1,d=0,b=o[0];i<o.length;i++){const e=Math.sign(o[i]-o[i-1]);if(e&&e!=d){if(abs(o[i-1]-b)>.1)n++;b=o[i-1];d=e}}ECHO.k=0;return [n/10,max(...o.map((v,i)=>i?abs(v-o[i-1]):0))]})()`)), fl = [Math.max(...fls.map(f => f[0])), Math.max(...fls.map(f => f[1]))];
  ok(fl[0] <= 2.6 && fl[1] < .11, 'the white comes and goes softly, whatever somebody does with the button (swings a second)', JSON.stringify(fls));
  ok(E(`ECHO_W[0]<.9&&ECHO_W[1]<ECHO_W[0]-.1`), '  never the screen\'s own white, and dimmer with Less motion');
  /* clicks, only with the sight on */
  const clicks = (on, ai = 1) => E(`(()=>{let n=0;const f=emit;const o=G.ev.length;const a=__p.ai;__p.ai=${ai}?a||{}:null;__p.pow=${on};__p.clk=0;for(let i=0;i<300;i++)paleClicks(__p,1/30);__p.ai=a;return G.ev.slice(o).filter(e=>e.n=='pclick').length})()`);
  const c1 = clicks(1), c0 = clicks(0), c2 = clicks(1, 0); ok(c1 >= 1 && c1 <= 4 && c0 == 0 && c2 == 0, `an AI one clicks every few seconds while it sees sound (${c1} in ten seconds, ${c0} without), its player's never by itself (${c2})`);
}
if (P('click')) {
  /* at will, on the button the Beast roars with (owner message 363) */
  E(`for(const e of G.ents)e.ai=null;window.__c=(m,I,n=1)=>{const o=G.ev.length;for(let i=0;i<n;i++)paleClicks(m,1/30,I);return G.ev.slice(o).filter(e=>e.n=='pclick')};window.__rs=(pow=0)=>{const m=__p;setState(m,'ok');m.pow=m.eye=pow;m.clk=99;m.clkR=0;m.clkQ=0;m.clkT=-99;m.clkN=0;m.roarT=0;m.ai=null;return m};0`);
  /* as fast as the button is pressed (owner message 378), up to nearly four a second, whatever is pressed */
  const c = J(`(()=>{const m=__rs(),go=(n,every)=>{let k=0;const v=[];for(let i=0;i<n;i++){G.t+=1/30;const o=__c(m,{roar:i%every==0?1:0});k+=o.length;v.push(...o.map(e=>e.v))}return {k,v}};const t=G.t,one=__c(m,{roar:1}),rest=__c(m,{},60).length;__rs();const four=go(150,8),flood=(__rs(),go(150,1)),slow=(__rs(),go(200,50));G.t=t;return {a:one.length,v:one[0]&&one[0].v,id:one[0]&&one[0].id===m.id,rest,four,flood:flood.k,slow:slow.v}})()`);
  ok(c.a == 1 && c.v == 2 && c.id && c.rest == 0, 'one hard click a press', c);
  ok(c.four.k >= 17 && c.four.k <= 19, `pressed quickly it clicks quickly (${c.four.k} in five seconds)`, c); ok(c.flood <= 20, `  never more than four a second, whatever its player's page sends (${c.flood})`);
  ok(c.four.v[0] == 2 && c.four.v[1] == 1.88 && c.four.v[9] == 1.4 && c.slow.every(v => v == 2), '  each in a row says so by how loud it is; with a pause between them each is a first one', c.four.v.slice(0, 7));
  ok(E(`(()=>{const v=n=>({v:CLICK.v-CLICK.dv*n});return [0,1,2,3,4,5].every(n=>clickN(v(n))===n)&&clickR(0)>=36&&clickR(5)>clickR(0)*1.6&&clickS(5)>clickS(0)*1.3})()`), '  and each in a row reaches further and stays longer');
  ok(E(`(()=>{const m=__rs(1);__c(m,{roar:1});return m.clk>3&&m.clk<6})()`), 'its own clicks go on after it, not on top of it');
  /* through the whole step: the Beast roars, it clicks, people do not scream at the click */
  const st = J(`(()=>{const o={};for(const k of ['b','p']){const m=k=='p'?__rs():__b;setState(m,'ok');m.roarT=0;const l=G.ev.length;monsterStep(m,{...IDLE,yaw:m.look||0,pitch:0,roar:1},1/30);o[k]=G.ev.slice(l).map(e=>e.n).filter(n=>/roar|pclick/.test(n))}let f=0;const s0=monRoar;return {...o,scr:hunters().filter(h=>h.scrAt!=null).length}})()`);
  ok(st.b.join() == 'roar' && st.p.join() == 'pclick', 'the same button: the Beast roars, the Pale One clicks', st);
  ok(E(`(()=>{const h=hunters()[1];__p.pos=add(h.pos,[4,0,0]);let n=0;for(let i=0;i<30;i++){for(const x of hunters())x.scrAt=x.gaspAt=null;const m=__rs();m.pos=add(h.pos,[4,0,0]);monsterStep(m,{...IDLE,yaw:0,pitch:0,roar:1},1/30);n+=hunters().filter(x=>x.scrAt!=null||x.gaspAt!=null).length}return n})()`) === 0, 'a click frightens no scream out of anybody');
  ok(E(`(()=>{const o=G.setup.opt.mnv,m=__rs();G.setup.opt.mnv=false;const a=__c(m,{roar:1}).length,w=callOf(m).n,l=G.ev.length;monsterStep(m,{...IDLE,yaw:0,pitch:0,roar:1},1/30);const s=G.ev.slice(l).some(e=>e.n=='roar');G.setup.opt.mnv=o;return !a&&w=='Shriek'&&s})()`), 'a night without special sight: it shrieks instead');
  ok(E(`callOf(__p).n+callOf(__b).n`) == 'ClickRoar' && E(`(()=>{const g=G.me;G.me=__p;const a=ACT.roar.n,k=tBtns(true).includes('roar'),i=howIcon('roar',1);G.me=__b;const b=ACT.roar.n,q=tBtns(true).includes('roar'),j=howIcon('roar',1);G.me=g;return [a,b,k,q,i,j].join()})()`) == 'Click,Roar,true,false,click,roar', 'its name, picture and touch button');
  /* the white comes up for one wave when its sight is off, and goes again; whoever stands still is not in it */
  const w = J(`(()=>{const g=G.me,m=__rs(),h=hunters()[1];G.me=m;ECHO.r.length=0;ECHO.k=0;ECHO.i=0;ECHO.pk=-1;h.pos=add(m.pos,[0,0,6]);h.vel=[0,0,0];T0+=9;stirOf(h);T0+=9;const l=G.ev.length;__c(m,{roar:1});const o=[],rs=ECHO.r.length,q=ECHO.r[0]&&[ECHO.r[0].R,ECHO.r[0].t0-T0,ECHO.r[0].k];let sees=0;for(let i=0;i<150;i++){T0+=1/30;o.push(+echoEase(m,1/30).toFixed(3));if(ECHO.k>.5&&(echoSees(h)||echoAmt(stirOf(h),6)>0))sees++}G.me=g;const st=max(...o.map((v,i)=>i?abs(v-o[i-1]):0));return {rs,q,full:o.filter(v=>v>.97).length/30,end:o[149],sees,st,back:o.findIndex((v,i)=>i>30&&v==0)/30,pow:m.pow}})()`);
  ok(w.rs == 1 && w.q[0] > 35 && w.q[1] > .2 && w.full > 2 && w.full < 3.6 && w.end === 0 && w.back < 4.5 && w.st < .12 && !w.pow, 'with its sight off the white comes up for the one wave, softly, and goes again', w);
  ok(w.sees === 0, '  and who stands still 6 m before it is not in it');
  /* the shriek its button had: also as it gets up after a real fall */
  ok(E(`[0,9].map(f=>{const m=__rs();setState(m,'down');m.st=2;m.lie=0;m.go=[m.pos[0],m.pos[2]];m.gwait=0;m.gp=.999;m.downT=2.2;m.flopT=f?G.t+f:0;const l=G.ev.length;monDownStep(m,1/30);m.flopT=0;return m.state+' '+G.ev.slice(l).map(e=>e.n).filter(n=>/roar|growl/.test(n))}).join()`) == 'ok roar,ok growl', 'it comes up shrieking after it was knocked down, not after a tumble');
  /* others see and hear it at the place it was made */
  ok(E(`paleSnd('pclick',__p.pos,2,__p.id)+','+paleSnd('pclick',__p.pos,.9,__p.id)`) == 'pclack,pclick', 'its own sound');
  ok(E(`[1.88,1.4].map(v=>paleSnd('pclick',__p.pos,v,__p.id)).join()`) == 'pclacks,pclacks', '  softer and never quite the same when they come fast');
  /* its AI: clicks when it has lost somebody, or looks; not when it sees them */
  const ai = J(`(()=>{const m=__rs();m.ai=mkMonAI(0);const h=hunters()[1],T=(A,K,d)=>{A={...m.ai,...A,clT:0};const I={};let n=0,l=-9;const t=G.t;for(let i=0;i<60*30;i++){G.t+=1/30;paleCalls(m,A,I,h,{v:[0,0,0],...K,t:G.t-K.age},d);if(I.click){if(G.t-l>1)n++;l=G.t}}G.t=t;return n};const o={seen:T({mode:'strike'},{q:2,age:0},9),lost:T({mode:'strike'},{q:0,age:3},9),look:T({mode:'prowl',rest:-1},{q:0,age:9},40),stalk:T({mode:'prowl',rest:-1},{q:2,age:0},20),wait:T({mode:'ambush'},{q:0,age:9},20)};m.ai=null;return o})()`);
  ok(ai.seen == 0 && ai.stalk == 0 && ai.wait == 0 && ai.lost >= 5 && ai.lost <= 9 && ai.look >= 2 && ai.look <= 5, 'its AI clicks, once or a few times in a row, when it lost somebody and now and then on a search (times a minute)', ai);
  ok(E(`(()=>{const m=__rs();m.clkP=G.t+1;const h=__at(9,{vel:[4.5,0,0]});const a=monSees(m,h)>=paleSee(m,h);m.clkP=0;return a&&monSees(m,h)===senseSee(m,h)})()`), 'and what it learns by one is what its sight would have shown it');
}
if (P('click')) {
  /* what noises leave behind (87b, 87c; owner message 378): it adds up, dries slowly and evenly, and never jumps. at(d): the ink d metres before it */
  E(`window.__in=(q,f)=>{const g=G.me,m=__rs(1);G.me=m;m.yaw=m.yaw||0;STIR.m.delete(m);for(const o of G.ents)if(o!==m){o.pos=[m.pos[0]+500,0,m.pos[2]];o.vel=[0,0,0]}WIL.g.forEach(g=>{if(g)g.awake=0});ECHO.k=1;ECHO.i=1;ECHO.r.length=0;inkClear();const w=waterFlowSources,fi=echoFires,am=echoAmbient,tx=inkTex;waterFlowSources=()=>[];echoAmbient=()=>{};inkTex=()=>null;S.post={...S.post,echo:1};S.cam=[...m.pos];S.right=[1,0,0];S.up=[0,1,0];const o=[],at=d=>EINK.a?EINK.a[inkAt(m.pos[0],m.pos[2]+d)]:0;try{for(let i=0;i<q;i++){T0+=1/30;G.t+=1/30;f(i,m,o,at);echoU(S,{})}}finally{waterFlowSources=w;echoAmbient=am;inkTex=tx;S.post.echo=0;G.me=g;ECHO.k=0}return o};0`);
  const F = (q, body) => J(`__in(${q},(i,m,o,at)=>{${body}})`), jump = a => Math.max(...a.map((v, i) => i ? a[i - 1] - v : 0));
  const row = n => F(480, `if(i%9==0&&i<${n}*9){__c(m,{roar:1});m.clkR=0}o.push(at(12))`), r1 = row(1), r5 = row(5), last = a => a.reduce((k, v, i) => v > .05 ? i : k, 0) / 30;
  ok(Math.max(...r5) > Math.max(...r1) * 2 && last(r5) > last(r1) * 1.4 && last(r1) > 1.2 && last(r1) < 2.6 && last(r5) < 5.5, `one click shows the ground 12 m off for ${last(r1).toFixed(1)} s, five quick ones darker and for ${last(r5).toFixed(1)} s`, [Math.max(...r1), Math.max(...r5)]);
  ok(jump(r1) < .05 && jump(r5) < .08 && r5[479] < .05, '  it fades slowly, never all at once', [jump(r1), jump(r5), r5[479]]);
  const wk = F(150, `m.vel=i<75?[0,0,2]:[0,0,0];o.push([at(3),at(16)])`), st = wk.map(v => v[0]), sw = st.slice(35, 74); ok(st[60] > .3 && wk[60][1] < .05 && st[149] < st[74] * .6 && jump(st) < .05 && Math.max(...sw) - Math.min(...sw) < .05, 'its own walking shows a little way round it, evenly, not foot by foot', [st[60], st[149]]);
  const fl = F(260, `if(i<60)for(let k=0;k<4;k++)echoAdd([m.pos[0]+random()*30-15,m.pos[1],m.pos[2]+random()*30-15],14,.7,0);o.push([at(5),ECHO.r.length])`); ok(jump(fl.map(v => v[0])) < .12 && Math.max(...fl.map(v => v[1])) <= 120, 'a flood of noises: nothing goes out at once', [jump(fl.map(v => v[0])), Math.max(...fl.map(v => v[1]))]);
  const dp = F(60, `if(i==0)echoAdd(m.pos,38,1,2);if(i==40)echoAdd([m.pos[0]+3,m.pos[1]-90,m.pos[2]+20],85,1.3,1);if(i==41)echoAdd([m.pos[0],m.pos[1],m.pos[2]+6],9,.7,0);const q=inkAt(m.pos[0],m.pos[2]+6);o.push([at(6),EINK.a[q]>.04?EINK.h[q]-m.pos[1]:99])`);
  ok(Math.min(...dp.slice(12).map(v => v[0])) > .2 && Math.min(...dp.map(v => v[1])) > 20 && dp[59][0] < dp[39][0] + .6, 'a shot far down below a cliff wipes nothing out up here, nor does a small noise the crown of a tree', [dp[39], dp[42], dp[59]]);
  const mv = F(230, `const h=hunters()[1];h.pos=[m.pos[0],m.pos[1],m.pos[2]+15];h.vel=i<90?[2,0,0]:[0,0,0];o.push([at(17),echoFig(h,echoAmt(stirOf(h),15))])`); ok(mv[80][0] > .2 && mv[80][1] > .5 && mv[110][0] > .1 && mv[110][1] > .2 && mv[229][1] === 0 && mv[229][0] < .08, 'somebody walking 15 m off shows with the ground round them, and both fade once they stand', [mv[80], mv[110], mv[229]]);
  const sl = F(60, `const h=hunters()[1];h.pos=[m.pos[0],m.pos[1],m.pos[2]+6];h.vel=[0,0,0];if(i==0){STIR.m.delete(h);ECHO.fig.delete(h)}o.push([at(6),echoFig(h,echoAmt(stirOf(h),6))])`); ok(sl.every(v => v[0] === 0 && v[1] === 0), 'who stands still and is quiet leaves nothing', sl[59]);
  const miss = J(`Object.keys(SND).filter(n=>!/^sting|^wph$/.test(n)&&!echoSnd(n))`); ok(!miss.length, 'every sound of the night has its echo', miss);
  /* the sounds that came with the Shrike and with bodies in its hands: a wing beat shows the ground as steps do, a body gone limp hardly any, and no more than a roar */
  const nw = J(`Object.fromEntries(['shflap','shwaft','shstoop','limp','roar','step'].map(n=>[n,echoSnd(n)]))`); ok(!!nw.limp && nw.shwaft[0] < nw.shflap[0] && ['shflap', 'shwaft', 'shstoop', 'limp'].every(k => nw[k][0] > 1 && nw[k][0] < nw.roar[0]) && nw.limp[0] < nw.shflap[0], 'wings and somebody going limp: seen, near by, never as far as a roar', nw);
  const ld = J(`(()=>{const h=hunters()[1],o=[];h.vel=[0,0,0];h.lad={h:2};for(let i=0;i<12;i++){T0+=.05;h.lad.h+=.08;o.push(stirOf(h))}for(let i=0;i<60;i++){T0+=.05;o.push(stirOf(h))}h.lad=null;const v=G.me.vic;G.me.vic=h.id;const st=h.state;h.state='held';const a=echoStir(h);h.state='dead';const b=echoStir(h);h.state=st;G.me.vic=v;return{up:max(...o.slice(0,12)),stand:o[71],held:a,dead:b}})()`); ok(ld.up > .3 && ld.stand < .06 && ld.held > .9 && ld.dead > 0 && ld.dead < .5, 'somebody on a ladder shows while they climb and not while they stand on it; who is in its own hands shows, a body in them faintly', ld);
}
if (P('voice')) {
  const S = (n, k, v = 1) => E(`paleSnd('${n}',__${k}.pos,${v},__${k}.id)`);
  ok(S('roar', 'p') == 'pshriek' && S('roar', 'b') == 'roar', 'it shrieks where the Beast roars');
  ok(['growl', 'mbreath', 'mdown', 'mhurt', 'mswing', 'mstep'].every(n => S(n, 'p') != n && S(n, 'b') == n), 'its own voice, breath, blows and steps; the Beast keeps its own');
  ok(E(`paleSnd('mbreath',__p.pos,1,null)`) == 'pwheeze' && E(`paleSnd('mbreath',__b.pos,1,null)`) == 'mbreath', 'known by where it is when no number comes with it');
  ok(S('mstep', 'p', .2) == 'pcreep' && S('mstep', 'p', 1) == 'pstep', 'creeping is quieter than running');
  /* every sound of it is made, loud enough and clean */
  const L = J(`(()=>{const L=labAll(labParts()),M=new Map();for(const [n,make,i] of L.J)if(/^(pshriek|pchit|pwheeze|pyelp|ptongue|pclack|pslash|pstep|pcreep)$/.test(n)){const x=make(i);let p=0,e=0,b=0;for(const v of x){const a=Math.abs(v);if(!(a<=1.001))b++;p=Math.max(p,a);e+=v*v}M.set(n,[...(M.get(n)||[]),[+(x.length/L.SR).toFixed(2),+p.toFixed(2),+Math.sqrt(e/x.length).toFixed(3),b]])}return [...M]})()`);
  ok(L.length == 9 && L.every(([, v]) => v.length >= 3 && v.every(([d, p, e, b]) => d > .2 && p > .4 && e > .01 && !b)), 'every sound is there in at least three takes, none silent or broken', L);
  ok(new Set(Object.values(J(`Object.fromEntries(Object.entries(SND).filter(([k])=>/^p(shriek|chit|wheeze|yelp|click|clack|slash|step|creep)$/.test(k)).map(([k,v])=>[k,v[0]]))`))).size == 9, 'and each has its place in the list of sounds');
}
if (P('net')) {
  const n = J(`(()=>{const s=JSON.parse(JSON.stringify(G.setup)),f=JSON.parse(JSON.stringify(fullState()));const k=monsters().map(m=>[m.id,mtypeOf(m)]);for(const d of s.ents)delete d.late;const was=LB.host;startMatch(s,f);const k2=monsters().map(m=>[m.id,mtypeOf(m),m.maxLife]);return {k,k2,rig:monsters().map(m=>m.rig.constructor.name)}})()`);
  ok(JSON.stringify(n.k) == JSON.stringify(n.k2.map(x => x.slice(0, 2))), 'a night taken over, or come back to, has the same kinds', n);
  const old = J(`(()=>{const s=JSON.parse(JSON.stringify(G.setup));for(const d of s.ents)delete d.mtype;startMatch(s);return monsters().map(mtypeOf)})()`);
  ok(old.length == 2 && !old.some(Boolean), 'a night from an older page, which says nothing about kinds: Beasts');
}
await g.close(); console.log(fails ? fails + ' failed' : 'pale one ok'); process.exit(fails || process.exitCode ? 1 : 0);
