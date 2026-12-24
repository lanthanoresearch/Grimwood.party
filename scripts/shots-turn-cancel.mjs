// Pictures: a person and the creature walking at the camera and turning into the blow, from outside; and the cancel sign
// on a touch phone, thumb on the button, slid up, let go. The touch part also checks the real pointer events.
// Usage: node scripts/shots-turn-cancel.mjs [part=turn|touch] [role=h|m] [out=dir]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const PART = arg('part', 'turn'), ROLE = arg('role', 'm'), out = arg('out', '.shots-gp/turn');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const OPEN = `(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*6,z=m.pos[2]+(floor(i/30)-15)*6;if(waterAt(x,z)!=null||structAt(x,z))continue;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<12)c++});for(let a=-8;a<=8;a+=4)for(let b=-8;b<=8;b+=4){c+=propsAt(x+a,z+b).length*3;c+=abs(terrainH(x+a,z+b)-terrainH(x,z))*1.5}if(c<bs){bs=c;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+60+o.id*3,0,best[1]+60];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}
 setState(m,'ok');m.anim=null;m.vel=[0,0,0];m.pos=[best[0],terrainH(...best),best[1]];m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.12;IN.d={};IN.e={};m.lt=null;m.tool=null;S.fp=false;S.tut=1;if(!m.mon){m.tool={id:G.nid++,k:'axe'};refreshHold(m)}return best})()`;
if (PART == 'turn') {
  /* plain eyes: its heat sight would hide the shape of it */
  const g = await boot({role: ROLE, w: 420, h: 300, day: true, quality: 'med', seed: 5, out, pre: 'SET.max=4;SET.mon=1;SET.fill=true'});
  await g.E(OPEN);
  /* someone behind its back, under the dot */
  await g.E(`IN.d.back=1;0`); await g.logic(24);
  await g.E(`(()=>{const m=G.me,T=(m.mon?hunters():monsters())[0];T.pos=[m.pos[0],0,m.pos[2]+${ROLE == 'm' ? 3 : 2.2}];T.pos[1]=terrainH(T.pos[0],T.pos[2]);T.yaw=T.look=PI;T.pin=[...T.pos];window.__T=T;const f=logic;return 0})()`);
  const look = `{const T=__T,m=G.me;T.pos=T.state=='ok'?[...T.pin]:T.pos;const c=CAMV.force;CAMV.force=null;const[p]=camFor(m,1/30);CAMV.force=c;const v=norm(sub(add(T.pos,[0,${ROLE == 'm' ? 1.2 : 1.7},0]),p));IN.yaw=atan2(v[0],v[2]);IN.pitch=asin(v[1])}`;
  const cam = `{const m=G.me,t=add(m.pos,[0,${ROLE == 'm' ? 1.5 : 1.2},.9]),D=norm([.95,-.12,.25]);CAMV.force=[madd(t,D,-${ROLE == 'm' ? 6.5 : 3.6}),D,.6]}`;
  /* the view is the outside camera's, so the point under the dot is given here as the game would find it */
  const step = async n => { for (let i = 0; i < n; i++) await g.E(`${look}${cam}window.__EX=1;0`), await g.tick(1) };
  await g.E(`{const f=aimUnder;aimUnder=e=>({p:add(__T.pos,[0,${ROLE == 'm' ? 1.2 : 1.7},0]),t:5,who:__T,open:1})}0`);
  await g.E(`document.getElementById('hud').style.opacity=0;0`);
  await g.E(`G.me.pow=0;0`); await step(2); await g.shot(ROLE + '-0-walk');
  await g.E(`useDown();0`); await step(1); await g.E(`useUp();0`);
  for (const [i, n] of [2, 2, 3, 3, 4, 6].entries()) { await step(n); await g.shot(`${ROLE}-${i + 1}`); console.log(await g.E(`(()=>{const m=G.me,a=m.anim;return [m.yaw.toFixed(2),a&&a.n,a&&a.t.toFixed(2),__T.life.toFixed(0),__T.state].join(' ')})()`)) }
  await g.close();
} else {
  for (const role of ['m', 'h'].filter(r => arg('role', r) == r)) {
    const g = await boot({role, w: 780, h: 360, day: true, quality: 'low', seed: 5, out});
    await g.E(OPEN);
    await g.E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');audioInit=()=>{};S.input='auto';setDev('touch',true);buildTouch();$('touch').hidden=false;S.tut=1;G.me.tool={id:G.nid++,k:'rock',s:.6};if(!G.me.mon)refreshHold(G.me);if(G.me.mon)G.me.tool=null;0`);
    await g.tick(3);
    await g.E(`window.__pe=(t,id,dx,dy)=>{const b=TB[id],r=window.__r=t=='pointerdown'?b.getBoundingClientRect():window.__r;b.setPointerCapture=()=>{};b.dispatchEvent(new PointerEvent(t,{pointerType:'touch',pointerId:7,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2+dy,bubbles:true,cancelable:true,buttons:t=='pointerup'?0:1,pressure:t=='pointerup'?0:.5}))};0`);
    const id = role == 'm' ? 'jump' : 'use', S = q => g.E(`JSON.stringify(${q})`).then(JSON.parse);
    const z = await S(`TB.${id}.getBoundingClientRect().height`), p0 = await S('IN.pitch');
    await g.E(`__pe('pointerdown','${id}',0,0);0`); await g.tick(18); await g.shot(role + '-hold');
    const a = await S(`({k:loadKind(G.me),sign:!!CXL.el&&!CXL.el.hidden,on:!!CXL.armed,hint:cancelHint(),pr:$('pr').textContent,hot:(()=>{const s=CXL.el.getBoundingClientRect(),o=[];for(const q of document.querySelectorAll('#hud *,.tb,#pr')){if(q===CXL.el||q.contains(CXL.el)||q.classList.contains('mkr')||!q.offsetParent)continue;const r=q.getBoundingClientRect();if(r.width&&r.width<400&&r.right>s.left&&r.left<s.right&&r.bottom>s.top&&r.top<s.bottom&&getComputedStyle(q).opacity>.05)o.push(q.id||q.className||q.tagName)}return o})()})`);
    ok(a.k && a.sign && !a.on && /up to cancel/i.test(a.pr), `${role}: holding ${id}: the X shows, not lit, with the hint "${a.pr}"`);
    ok(!a.hot.length, `${role}: nothing else is under the X (${a.hot})`);
    for (let i = 1; i <= 6; i++) { await g.E(`__pe('pointermove','${id}',0,${-z * 1.35 * i / 6});0`); await g.tick(1) }
    await g.tick(2); await g.shot(role + '-armed');
    ok(await S('!!CXL.armed'), `${role}: slid up, the X lights up`);
    await g.E(`__pe('pointerup','${id}',0,${-z * 1.35});0`); await g.tick(14); await g.shot(role + '-after');
    const b = await S(`({p:IN.pitch,air:!G.me.ground,tool:!!G.me.tool,an:G.me.anim&&G.me.anim.n,sign:!CXL.el.hidden})`);
    ok(!b.air && !b.an && !b.sign && (role == 'm' || b.tool) && Math.abs(b.p - p0) < .03, `${role}: let go there: nothing goes off and the view is back (${JSON.stringify(b)})`);
    /* sideways still turns the view and does not cancel; let go: it goes off */
    const y0 = await S('IN.yaw'); await g.E(`__pe('pointerdown','${id}',0,0);0`); await g.tick(16);
    for (let i = 1; i <= 4; i++) await g.E(`__pe('pointermove','${id}',${-22 * i},${-6 * i});0`), await g.tick(1);
    const c = await S('({y:IN.yaw,on:!!CXL.armed})'); await g.E(`__pe('pointerup','${id}',-88,-24);0`); let went = 0;
    for (let i = 0; i < 12; i++) { await g.tick(1); went = went || await S(`!G.me.ground||!!(G.me.anim&&G.me.anim.n=='throw')||!${role == 'm' ? 1 : 'G.me.tool'}`) }
    ok(Math.abs(c.y - y0) > .2 && !c.on && went, `${role}: slid sideways it turns the view, and letting go does it`);
    await g.close();
  }
}
console.log(bad ? bad + ' FAILED' : 'pictures done'); if (bad) process.exitCode = 1;
