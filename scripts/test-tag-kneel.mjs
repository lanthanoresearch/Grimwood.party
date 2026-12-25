// The tag of the dead (owner message 277): it is read down on one knee with the tag in the hand, for as long as one stays like
// that. A step, a jump, a blow, aiming, another stance: up again and the tag is let go. Usage: node scripts/test-tag-kneel.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const g = await bootNode({role: 'h', seed: 5}), J = s => JSON.parse(g.ev(s));
g.ev(`window.__n=(k,I)=>{for(let i=0;i<k;i++){T0+=1/30;G.t+=1/30;G.life=1;G.phase='play';const h=G.me;h.rin=null;Object.assign(h,{ai:null});const J={mx:0,mz:0,yaw:__a,pitch:-.7,stance:0,use:0,...I};h.look=h.yaw=h.use?h.yaw:__a;h.look=__a;h.pitch=-.7;if(!J.use)h.usedE=0;h.dis=max(0,(h.dis||0)-1/30);h.ground=true;h.rig.B&&0;h.vel=[0,0,0];useStep(h,J,1/30);h.rig.update(h,1/30,surf);tagLookTick()}};
 window.__set=(hold)=>{const h=G.me,d=hunters().find(e=>e!==h);for(const e of G.ents){e.ai=null;if(e!==h&&e!==d)e.pos=[h.pos[0]+90,h.pos[1],h.pos[2]+90]}d.name='Robin';if(d.state!='dead'){d.pos=[h.pos[0]+.9,h.pos[1],h.pos[2]+.3];killH(d,'t_kill',0);for(let i=0;i<90;i++){T0+=1/30;d.rig.update(d,1/30,surf)}}
  d.tagK={};d.tagAt=null;Object.assign(h,{state:'ok',tool:hold?{id:G.nid++,k:hold,ammo:2}:null,lt:null,use:null,act:null,useP:null,usedE:0,dis:0,fnd:null,stum:0,wound:[0,0,0,0]});refreshHold(h);TAG.look=null;const p=tagPos(d);const q=[p[0]-.75,0,p[2]-.35];h.pos=[q[0],surf(q[0],q[2],p[1]+1),q[2]];window.__a=atan2(p[0]-q[0],p[2]-q[2]);window.__d=d};0`);
const st = () => J(`(()=>{const h=G.me,l=TAG.look,W=h.rig.w,t=tagHolder(__d);return JSON.stringify({use:h.use?h.use.k:null,kn:+(h.rig.kn||0).toFixed(2),read:!!l&&!l.t1,fnd:!!h.fnd,holder:!!t,hand:+dist(W['ha'+(tagHand(h)?'R':'L')],h.useP||[0,99,0]).toFixed(2),eye:+dist(W['ha'+(tagHand(h)?'R':'L')],W.hea).toFixed(2)})})()`);
for (const hold of ['', 'shotgun', 'stick']) {
  g.ev(`__set('${hold}');__n(3,{});0`); ok(g.ev(`(interact(G.me)||{}).a`) == 'tag', `with ${hold || 'empty hands'}: at the body it offers the tag`);
  g.ev('__n(12,{use:1});0'); let a = st(); ok(a.use == 'tag' && a.kn > .5 && !a.read, 'they go down on one knee first ' + JSON.stringify(a));
  g.ev('__n(30,{use:1});0'); a = st(); ok(a.read && a.kn > .9 && a.fnd, 'then it is in the hand and can be read');
  g.ev('__n(150,{});0'); a = st(); ok(a.read && a.use == 'tag' && a.kn > .9, 'Use let go, five seconds on: still there, still kneeling'); ok(a.hand < .13 && a.eye > .22 && a.eye < .62, `the hand holds it before the eyes (${a.hand} m off, ${a.eye} m from the head)`);
}
for (const [n, I] of [['a step', '{mz:1}'], ['a jump', '{jump:1}'], ['a blow', '{atk:1}'], ['aiming', '{aim:1}'], ['crouching', '{stance:1}'], ['a throw', '{thr:1}']]) {
  g.ev(`__set('');__n(40,{use:1});__n(10,{});0`); const a = st(); g.ev(`__n(1,${I});__n(20,{});0`); const b = st(); ok(a.read && !b.read && b.use == null && b.kn < .2, `${n}: up again, the tag is let go (${b.kn})`);
}
g.ev(`__set('');__n(40,{use:1});__n(8,{});0`); ok(g.ev(`(interact(G.me)||{}).a`) == 'tell', 'with it in the hand, Use tells the others'); g.ev('__n(1,{use:1});0'); ok(g.ev('!!(G.me.fnd&&G.me.fnd.told)') && !g.ev('!!G.me.use'), 'one press tells them, and they get up');
g.ev(`__set('');__n(40,{use:1});__n(8,{});G.me.pos[0]+=9;__n(2,{});0`); ok(!st().read, 'taken away from the body: gone');
const o = J(`(()=>{__set('');__n(40,{use:1});return JSON.stringify(packEnt(G.me).u)})()`); ok(o && o.k == 'tag' && o.t > 1, 'the others are told that it is in the hand');
if (g.errs.length) { bad++; console.log('FAIL ' + String(g.errs[0]).slice(0, 400)) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
