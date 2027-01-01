// Whoever runs from a monster and is struck goes flying, whichever monster it is (owner message 424): a player as each of the four runs after somebody who sprints
// away, strikes as often as it can, and it is measured after how many blows they are off their feet, how far they are thrown, and that no blow carries them on.
// Logic only, in Node. Usage: node scripts/test-hit-runners.mjs [b,p,s,f]
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t) }, K = (process.argv[2] || 'b,p,s,f').split(','), NM = {b: 'the Beast', p: 'the Pale One', s: 'the Skinwalker', f: 'the Shrike'};
for (const mk of K) {
  const g = await bootNode({role: 'm', w: 480, h: 320, seed: 3, pre: `SET.mk='${mk}';SET.mon=1;SET.max=5;`});
  await g.E(`globalThis.__NOPOST=1;for(const h of hunters())h.ai=null;0`);
  await g.E(`(()=>{let best=null,bs=1e9;for(let i=0;i<1600;i++){const x=(i%40-20)*18,z=(floor(i/40)-20)*18;let c=0;for(let k=-4;k<72;k+=4){treesNear(x,z+k,t=>{if(abs(t.x-x)<2.2)c++});if(waterAt(x,z+k)!=null||structAt(x,z+k)||rimDist(x,z+k)>-20)c+=50;if(propHit([x,terrainH(x,z+k)+1,z+k],1.5))c+=5;c+=max(0,abs(terrainH(x,z+k)-terrainH(x,z+k+4))-.8)*3}if(c<bs){bs=c;best=[x,z]}}globalThis.__O=best;globalThis.__c=bs;const f=simStep;simStep=(dt,I)=>{if(globalThis.__ri)I[__ri[0]]={...IDLE,...__ri[1]};return f(dt,I)};return bs})()`);
  const T = []; for (let n = 0; n < 12; n++) T.push(JSON.parse(await g.E(`(()=>{const m=G.me,H=hunters(),h=H[0];G.phase='play';G.winner=null;
   for(const o of H){o.ai=null;setState(o,'ok');o.life=maxLife(o);o.limb=[1,1,1,1];o.brk=[0,0,0,0];o.wound=[0,0,0,0];o.by=null;o.grabT=0;o.vel=[0,0,0];o.bal=0;o.dz=0;o.stum=0;o.en=100;o.prone=false;o.pos=[__O[0]+60+o.id*3,0,__O[1]-60];o.pos[1]=terrainH(o.pos[0],o.pos[2])}
   setState(m,'ok');m.anim=null;m.cd=0;m.vic=null;m.tool=null;m.stag=0;m.slow=0;m.life=m.life>1?maxLife(m):m.life;m.vel=[0,0,6];m.ground=true;m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];m.yaw=m.look=0;IN.yaw=0;
   h.pos=[__O[0]+${(n % 3 - 1) * .5},0,__O[1]+${3 + n % 4}];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=0;h.ground=true;h.vel=[0,0,5];h.ai=null;__ri=[h.id,{mz:1,mx:0,run:1,fw:1}];
   const o={r0:dist2(h.pos,m.pos),ev:[],L0:h.life};let dz=0;let l=h.life,st=h.state,up=0,z0=h.pos[2],next=0,fl=0;
   for(let i=0;i<330;i++){const c=add(h.pos,[0,1.2,0]);CAMV.pos=add(m.pos,[1,3.2,-5.5]);CAMV.D=norm(sub(c,CAMV.pos));IN.yaw=atan2(CAMV.D[0],CAMV.D[2]);IN.pitch=asin(CAMV.D[1]);IN.d.fwd=1;IN.d.run=1;
     const r=dist2(h.pos,m.pos);if(r<4.2&&m.cd<=0&&!m.anim&&i>=next&&alive(h)){IN.e.atk=1;next=i+6}
     T0+=1/30;logic(1/30);if(h.life<l-.9){o.ev.push([+(i/30).toFixed(1),+(l-h.life).toFixed(0),h.state,+hypot(...h.vel).toFixed(1),+h.pos[2].toFixed(1),m.anim&&m.anim.n||'']);}l=h.life;if(h.state!=st){if(h.state!='ok')o.ev.push([+(i/30).toFixed(1),h.state,+(h.pos[1]-terrainH(h.pos[0],h.pos[2])).toFixed(1)]);st=h.state}fl=max(fl,h.state!='ok'?h.pos[1]-terrainH(h.pos[0],h.pos[2]):0);if(h.state=='dead'&&!o.dead)o.dead=+(i/30).toFixed(1);if(h.state=='down'&&o.d0==null){o.d0=h.pos.slice();o.t0=i}if(o.d0&&i<o.t0+45){o.fly=max(o.fly||0,+hypot(h.pos[0]-o.d0[0],h.pos[2]-o.d0[2]).toFixed(1))}}
   __ri=null;o.end=+h.life.toFixed(0);o.ran=+(h.pos[2]-z0).toFixed(0);o.mran=+(m.pos[2]-__O[1]).toFixed(0);o.mst=m.state;return JSON.stringify(o)})()`)));
  const fd = T.filter(o => o.t0 != null), hb = T.map(o => { const n = o.ev.findIndex(e => /down|held|pinned|dead/.test(e.join(' '))); return n < 0 ? 9 : o.ev.slice(0, n + 1).filter(e => typeof e[1] == 'number').length }), far = fd.map(o => o.fly || 0).sort((a, b) => a - b);
  const on = T.flatMap(o => o.ev.filter(e => e[2] == 'ok' && e[5] == 'claw').map(e => e[3]));
  ok(T.filter(o => o.ev.length).length >= 11 && hb.filter(n => n <= 1).length >= 8 && Math.max(...hb) <= 3, `${NM[mk]}: off their feet after ${hb.join(' ')} blows`);
  ok(far[far.length >> 1] > 2 && far[far.length - 1] > 4.5 && far[far.length - 1] < 14, `  thrown ${far.join(' ')} m`); ok(on.every(v => v < 3.2), `  who only stumbles is slowed (${on.join(' ') || 'nobody'} m/s)`);
  ok(T.every(o => o.end < o.L0 - 10), `  and it hurts: ${T.map(o => Math.round(o.L0 - o.end)).join(' ')} of ${Math.round(T[0].L0)}`);
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
