// The Skinwalker's two bodies and the change between them (docs/work/skinwalker-body.md), in Node: every pose of it is made of
// sound numbers, nothing of it lies under the ground, no joint jumps while it changes (there, back, turned round half way, standing,
// walking), both bodies hang on the same joints, and from far away its person is posed exactly as anybody's.
// Usage: node scripts/test-skin-body.mjs
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5}), E = g.ev; let bad = 0;
const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? '  ' + x : '')); if (!c) bad++ };
E(`treesNear=()=>{};solids=()=>{};window.__sk=o=>{const m=mkMonster({id:77,mtype:2,seed:3,wrD:50,dis:{...AP0},...o});m.pos=[0,0,0];m.vel=[0,0,0];return m};
 /* the bones as points in the world: every joint of the true form carried by its own bone, and the person's */
 window.__pts=(m,hum)=>{const J=hum?HJ:SKINJ,B=hum?m.rig.hum.B:m.rig.B,o={};for(const i in LIMB){const[a,b]=LIMB[i];o[a]=skinAt(B,+i,J[a]);o[b+'_']=skinAt(B,+i,J[b])}o.hea=skinAt(B,4,J.hea);return o};
 window.__step=(m,dt=1/30)=>{m.pos=[m.pos[0]+m.vel[0]*dt,m.ground===false?m.pos[1]+m.vel[1]*dt:m.pos[1],m.pos[2]+m.vel[2]*dt];if(m.anim){m.anim.t+=dt;if(m.anim.t>m.anim.len)m.anim=null}m.rig.update(m,dt,()=>0)};
 window.__sane=m=>{const n=CHNB>=BN?SKB.n:18;for(let i=0;i<n*16;i++)if(!isFinite(m.rig.B[i]))return false;if(m.rig.huOn)for(let i=0;i<BN*16;i++)if(!isFinite(m.rig.hum.B[i]))return false;return true};0`);
/* ---- everything it does ---- */
const states = {
  stand: 'x=>{}', walk: 'x=>{x.vel=[0,0,1.4]}', run: 'x=>{x.vel=[0,0,7.8]}', back: 'x=>{x.vel=[0,0,-1.2]}', creep: 'x=>{x.crouch=true;x.vel=[0,0,.8]}', turn: 'x=>{x.yaw+=.09}',
  claw: "x=>{x.anim=x.anim||{n:'claw',t:0,len:.9,hits:[],arm:0,dir:1,v:0}}", smash: "x=>{x.anim=x.anim||{n:'smash',t:0,len:1.2,rel:.35,hits:[]}}", grab: "x=>{x.anim=x.anim||{n:'grab',t:0,len:.85}}", barge: "x=>{x.vel=[0,0,6];x.anim=x.anim||{n:'barge',t:0,len:.8,side:1,hits:[]}}",
  bash: "x=>{x.anim=x.anim||{n:'bash',t:0,len:.8}}", stomp: "x=>{x.anim=x.anim||{n:'stomp',t:0,len:1,leg:0,pt:[0,0,1]}}", hold: "x=>{x.state='hold'}", air: "x=>{if(x.ground!==false){x.vel=[0,5,6]}x.ground=false;x.vel[1]-=.3;x.pos[1]=Math.max(.5,x.pos[1])}", stagger: 'x=>{x.stag=1}', down: "x=>{x.state='down'}", dead: "x=>{x.state='dead';x.life=0}"};
for (const [n, f] of Object.entries(states)) {
  const r = JSON.parse(E(`JSON.stringify((()=>{const f=${f},R=[];for(const fm of[0,1]){const m=__sk({fm,form:fm});for(let i=0;i<40;i++)__step(m);let low=9,sane=true;for(let i=0;i<75;i++){f(m);__step(m);sane=sane&&__sane(m);if(m.ground!==false&&i>20){const p=__pts(m,fm);for(const k in p)low=Math.min(low,p[k][1])}}R.push([sane,+low.toFixed(3)])}return R})())`));
  ok(n, r[0][0] && r[1][0] && r[0][1] > -.12 && r[1][1] > -.12, 'lowest joint ' + r[0][1] + ' / as a person ' + r[1][1]);
}
/* ---- the change ---- */
const change = (from, path, vel = 0, dt = 1 / 30) => JSON.parse(E(`JSON.stringify((()=>{const m=__sk({fm:${from},form:${from}});m.vel=[0,0,${vel}];for(let i=0;i<60;i++)__step(m,${dt});let P=null,H=null,mx=0,at='',gap=0,sane=true;const d=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  for(const goal of ${JSON.stringify(path)}){m.form=goal>m.fm?1:0;while(m.fm!==goal){m.fm=goal>m.fm?Math.min(goal,m.fm+${dt}/2.5):Math.max(goal,m.fm-${dt}/2.5);__step(m,${dt});sane=sane&&__sane(m);
   const A=__pts(m,0),B=m.rig.huOn?__pts(m,1):null;for(const[now,old,w]of[[m.fm<1?A:null,P,'beast '],[B,H,'person ']])if(now&&old)for(const k in now){const q=d(now[k],old[k])-${vel}*${dt};if(q>mx){mx=q;at=w+k+' at '+m.fm.toFixed(2)}}P=m.fm<1?A:null;H=B;
   if(B&&m.fm>.45&&m.fm<.7)for(const k of['pel','che','nec','shL','elL','wrL','hiR','knR','anR'])if(A[k]&&B[k])gap=Math.max(gap,d(A[k],B[k]))}}return{mx:+(mx/${dt}).toFixed(1),at,gap:+gap.toFixed(3),sane}})())`));
for (const [n, a] of [['into a person', [0, [1]]], ['back into itself', [1, [0]]], ['broken off half way and taken up again', [0, [.55, .2, .8, 0]]], ['while walking', [0, [1], 1.2]], ['back while walking', [1, [0], 1.2]]]) {
  const r = change(...a); ok('the change: ' + n, r.sane && r.mx < 11 && r.gap < .02, `fastest joint ${r.mx} m/s (${r.at}), the two bodies ${r.gap} m apart`);
}
/* ---- lying down, and across, up and down a slope of 22 degrees: nothing jumps, nothing goes far into the ground ---- */
for (const [n, st, gx, gz] of [['lying', 'down', 0, 0], ['up a slope', 'ok', 0, .4], ['down a slope', 'ok', 0, -.4], ['across a slope', 'ok', .4, 0]]) for (const to of [1, 0]) {
  const r = JSON.parse(E(`JSON.stringify((()=>{const H=(x,z)=>x*${gx}+z*${gz},m=__sk({fm:${1 - to},form:${to}});m.state='${st}';const st=()=>m.rig.update(m,1/30,H);for(let i=0;i<70;i++)st();let P=null,mx=0,low=9,at='',lk='',sane=true;for(let i=0;i<=75;i++){m.fm=${to}?i/75:1-i/75;st();sane=sane&&__sane(m);const A=__pts(m,0);for(const k in A){if(P&&m.fm<1){const q=hypot(A[k][0]-P[k][0],A[k][1]-P[k][1],A[k][2]-P[k][2])*30;if(q>mx){mx=q;at=k+' at '+m.fm.toFixed(2)}}const l=A[k][1]-H(A[k][0],A[k][2]);if(l<low){low=l;lk=k+' at '+m.fm.toFixed(2)}}P=m.fm<1?A:null/* (its own joints rest while it is a person) */}return{mx:+mx.toFixed(1),at,low:+low.toFixed(2),lk,sane}})())`));
  ok(`the change ${n} ${to ? 'into a person' : 'and back'}`, r.sane && r.mx < 11 && r.low > -.2, `fastest joint ${r.mx} m/s (${r.at}), lowest ${r.low} m (${r.lk})`) }
/* ---- the height goes straight from the one to the other, there and back: no ducking, no growing (owner message 375) ---- */
for (const to of [1, 0]) { const h = JSON.parse(E(`JSON.stringify((()=>{const m=__sk({fm:${1 - to},form:${to}});for(let i=0;i<60;i++)__step(m);const o=[];const n=75;for(let i=0;i<=n;i++){m.fm=${to}?i/n:1-i/n;__step(m);const W=m.rig.W;o.push(Math.max(...['che','nec','hea','shL','shR'].map(k=>W[k][1])))}return o})())`)).map(v => to ? v : -v);
  let up = 0; for (let i = 1; i < h.length; i++) up = Math.max(up, h[i] - Math.min(...h.slice(0, i))); const top = Math.abs(h[0]), end = Math.abs(h[75]); ok('its height goes one way only ' + (to ? 'into the person' : 'and back'), up < .12, `${top.toFixed(2)} to ${end.toFixed(2)} m, at most ${up.toFixed(2)} m the other way`) }
/* ---- far off it is posed as anybody ---- */
{ const r = E(`(()=>{const m=__sk({fm:1,form:1});for(let i=0;i<40;i++)__step(m);const h=m.rig.person(m),R=new Rig(false);R.ph=m.rig.hum.ph;R.clk=m.rig.hum.clk;const B0=m.rig.hum.B.slice();let q=0;__step(m,1/30);const T=m.rig.hum.w,B=m.rig.hum.B;for(const i in LIMB){const[a]=LIMB[i],p=skinAt(B,+i,HJ[a]);q=Math.max(q,hypot(p[0]-T[a][0],p[1]-T[a][1],p[2]-T[a][2]))}return q})()`); ok('50 m away its joints are the plain person\'s', r < .02, r.toFixed(4) + ' m') }
ok('what is seen of it from 40, 15 and 6 m', E(`skinWrong(40)===0&&skinWrong(15)>.2&&skinWrong(15)<.5&&skinWrong(6)>.97`), E(`[40,25,15,8,6].map(d=>d+' m '+skinWrong(d).toFixed(2)).join(', ')`));
ok('its heat is the same faint one in both forms', E(`(()=>{const a=heatVec(__sk({fm:0}))[3],b=heatVec(__sk({fm:1}))[3],c=heatVec(__sk({fm:.5}))[3],h=heatVec(mkMonster({id:3}))[3];return a===b&&a===c&&Math.abs(a/h-.15)<.01})()`));
/* ---- the size of it against the first one's ---- */
{ const r = JSON.parse(E(`JSON.stringify((()=>{const m=__sk(),b=mkMonster({id:5});b.pos=[0,0,0];b.vel=[0,0,0];for(let i=0;i<60;i++){__step(m);__step(b)}const top=e=>Math.max(e.rig.w.shL[1],e.rig.w.shR[1]);return[skinAt(m.rig.B,2,[-.24,2.34,-.30])[1],top(b)]})())`)); ok('higher than the Beast', r[0] / r[1] > 1.1, `its hump ${r[0].toFixed(2)} m, the Beast's shoulder ${r[1].toFixed(2)} m`) }
await g.close(); if (g.errs.length) bad++;
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
