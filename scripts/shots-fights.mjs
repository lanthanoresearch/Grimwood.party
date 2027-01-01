// How each kind of monster fights, as strips to judge by eye: eight moments of an attack in a row, from the side, from the
// victim's eyes and from its own, the Beast's (upper rows) over the Pale One's (lower rows). The Shrike's own ends: only=spear,shroud,hack,pluck,pin,rip kinds=f
// Usage: node scripts/build.mjs && node scripts/shots-fights.mjs [only=quick,run,down,held,grab,bite,throat,shake,fling,drag,hit,leap,stab,hurl] [kinds=b,p] [views=side,vic,own] [out=.shots-gp/fights] [fov=.42] [w=300 h=270] [n=8] [q=low] [day=0: the night as it is]
//   one picture a scene: out/<scene>.png
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'quick,run,down,held,grab,bite,throat,shake,fling,drag,hit,leap,stab,hurl').split(','), KINDS = arg('kinds', 'b,p').split(','), VIEWS = arg('views', 'side,vic').split(','), W = +arg('w', 300), H = +arg('h', 270), N = +arg('n', 8), out = arg('out', '.shots-gp/fights');
/* what is pressed when (frames of 1/60 s), how it starts, and which moments are drawn: [first, last] */
const lie = `fall(h,'trip');h.fallK=[0,0,1]`;
const SC = {
  quick: {r: 2.5, at: [6, 82], I: {0: 'IN.e.atk=1', 18: 'IN.e.atk=1', 46: 'IN.e.atk=1'}},
  run: {r: 11, run: 1, at: [0, 56], I: {0: 'IN.e.atk=1'}, near: 3.1},
  down: {r: 1.9, js: lie, wait: 90, at: [6, 62], I: {0: 'IN.e.atk=1'}},
  held: {r: 2.4, at: [8, 92], I: {0: 'IN.e.atk=1;IN.d.atkh=1', 56: 'IN.d.atkh=0'}},
  grab: {r: 2.3, at: [6, 80], I: {0: 'IN.e.grab=1'}},
  bite: {r: 2.3, at: [80, 250], I: {0: 'IN.e.grab=1', 76: 'G.me.kvWant=0;IN.e.grab=1'}},
  throat: {r: 2.3, at: [80, 330], I: {0: 'IN.e.grab=1', 76: 'G.me.kvWant=2;IN.e.grab=1'}},
  shake: {r: 2.3, at: [72, 150], I: {0: 'IN.e.grab=1', 70: 'IN.e.atk=1'}},
  fling: {r: 2.3, at: [72, 135], I: {0: 'IN.e.grab=1', 70: 'IN.e.thr=1'}},
  drag: {r: 2.3, at: [66, 190], I: {0: 'IN.e.grab=1', 60: 'IN.d.fwd=1', 191: 'IN.d.fwd=0'}},
  hit: {r: 5, at: [0, 42], I: {1: `hurtMon(G.me,40,h,'revolver')`}},
  leap: {r: 9, js: lie, wait: 90, at: [18, 90], I: {0: 'IN.d.jump=1', 14: 'IN.d.jump=0'}},
  /* the finishing moves (46f): a tap or the control held down, from the front, from behind, off the ground */
  ...Object.fromEntries([['choke', 'f', 0, 110], ['swipe', 'f', 1, 105], ['pull', 'b', 0, 86], ['crush', 'b', 1, 105], ['snap', 'b', 0, 60], ['nape', 'b', 0, 90], ['knee', 'l', 0, 70], ['rend', 'l', 1, 105], ['press', 'l', 0, 90], ['spear', 'f', 0, 95], ['shroud', 'f', 1, 115], ['hack', 'b', 0, 95], ['pluck', 'b', 1, 105], ['pin', 'l', 0, 105], ['rip', 'l', 1, 105], ['lthroat', 'l', 0, 100]].map(([k, g, big, to]) =>
    [k, {r: g == 'l' ? 1.9 : 2.3, js: g == 'l' ? lie : g == 'b' ? 'h.yaw=h.look=0' : '', wait: g == 'l' ? 90 : 14, at: [80, 80 + to], I: {0: 'IN.e.grab=1', 80: `m.ai=null;IN.e.grab=1;IN.d.grab=${big}`, 110: 'IN.d.grab=0'}}])),
  dash: {r: 2.3, js: `h.yaw=h.look=PI;window.__tr={i:991,x:m.pos[0]+.1,y:m.pos[1],z:m.pos[2]+4.2}`, tree: 1, at: [66, 130], I: {0: 'IN.e.grab=1', 64: 'IN.e.atk=1'}},
  body: {r: 2.0, js: lie + `;h.life=1`, wait: 90, at: [10, 300], I: {0: `killH(h,'claw')`, 60: 'IN.e.grab=1', 130: 'IN.d.fwd=1', 200: 'IN.d.fwd=0', 230: 'IN.e.thr=1'}},
  bslam: {r: 2.0, js: lie, wait: 90, at: [100, 260], I: {0: `killH(h,'claw')`, 60: 'IN.e.grab=1', 130: 'IN.e.atk=1'}},
  stab: {r: 2.4, js: `m.tool={id:G.nid++,k:'fork'}`, at: [4, 52], I: {0: 'IN.e.atk=1'}},
  hurl: {r: 6, js: `m.tool={id:G.nid++,k:'axe'}`, at: [2, 46], I: {0: 'IN.e.thr=1'}},
};
const strips = {};
await Promise.all(KINDS.map(async kind => {
  const g = await boot({out, role: 'm', w: W, h: H, day: arg('day', '1') != '0', seed: 7, quality: arg('q', 'low'), pre: `SET.mon=1;SET.mk='${kind}';SET.wake=0`});
  if (kind == 'f') await g.p.waitForFunction(() => window.__E('MS.shr>0'), null, {timeout: 200000, polling: 300}).catch(() => {});
  if (kind == 'p') await g.p.waitForFunction(() => window.__E('MS.pale==2'), null, {timeout: 200000, polling: 300}).catch(() => {});
  await g.E(`window.__NOPOST=1;window.__O0=null;(()=>{const m=G.me;for(const h of hunters())h.ai=null;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*7,z=m.pos[2]+(floor(i/30)-15)*7;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<12)c++});const sl=abs(terrainH(x+4,z)-terrainH(x-4,z))+abs(terrainH(x,z+6)-terrainH(x,z-4));const s=c*3+sl*2+(propHit([x,terrainH(x,z)+1,z],7)?20:0)+(structAt(x,z)?50:0)-5*max(maskAt(x,z,0),maskAt(x,z,2),maskAt(x,z,3))+([[0,0],[5,0],[-5,0],[0,5],[0,-5]].some(q=>waterAt(x+q[0],z+q[1])!=null)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
    window.__cam=()=>{const m=G.me,y=IN.yaw,p=IN.pitch,f=[sin(y),0,cos(y)],lf=[cos(y),0,-sin(y)];CAMV.force=null;CAMV.pos=add(m.pos,add(add(mul(f,-5.8),mul(lf,-2.1)),[0,3.5,0]));CAMV.D=[sin(y)*cos(p),sin(p),cos(y)*cos(p)]};
    window.__step=n=>{for(let i=0;i<n;i++){__cam();T0+=1/60;logic(1/60)}};
    window.__sheet=null})();0`);
  const reset = (r, js) => g.E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.vic=null;m.tool=null;m.stag=0;m.slow=0;m.pain=0;m.vel=[0,0,0];m.ground=true;m.pos=[__O[0],terrainH(...__O),__O[1]];m.yaw=m.look=0;m.life=m.maxLife;m.combo=0;m.pow=0;m.eye=0;IN.yaw=0;IN.pitch=-.12;IN.d={};IN.e={};S.fp=0;
    for(const o of hunters()){setState(o,'ok');o.life=maxLife(o);o.limb=[1,1,1,1];o.brk=[0,0,0,0];o.wound=[0,0,0,0];o.cut=[0,0,0,0];o.by=null;o.grabT=0;o.vel=[0,0,0];o.headless=0;o.torn=0;o.kst=0;o.gore=0;o.dz=0;o.bal=0;o.an=null;o.rig.rag=null;o.pos=[__O[0]+60+o.id*3,0,__O[1]-60];o.pos[1]=terrainH(o.pos[0],o.pos[2])}
    const h=window.__h=hunters()[0];h.scarfT=1;h.helm=0;h.ap={...h.ap};h.pos=[m.pos[0],0,m.pos[2]+${r}];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=PI;${js || ''};return 0})()`);
  for (const nm of ONLY) {
    const s = SC[nm]; if (!s) continue;
    await g.E(s.tree ? `(()=>{const m=G.me;let b=null,bd=1e9;for(let i=0;i<60;i++){const x=__O[0]+(i%10-5)*9,z=__O[1]+(floor(i/10)-3)*9;treesNear(x,z,t=>{let c=0;if(t.r<.17||t.r>.4)return;treesNear(t.x,t.z,q=>{if(q!==t&&hypot(q.x-t.x,q.z-t.z)<5)c++});const s=c*5+abs(terrainH(t.x,t.z)-terrainH(t.x,t.z-6))*3+abs(terrainH(t.x+4,t.z)-terrainH(t.x-4,t.z));if(s<bd){bd=s;b=t}})}window.__O0=__O0||[...__O];__O[0]=b.x;__O[1]=b.z-3.6;return 0})()` : `if(window.__O0){__O[0]=__O0[0];__O[1]=__O0[1]}0`);
    await reset(s.r, s.js); await g.E(`__step(${s.wait || 14});0`);
    if (s.run) await g.E(`IN.d.fwd=1;IN.d.run=1;for(let i=0;i<200&&dist2(__h.pos,G.me.pos)>${s.near};i++)__step(1);0`);
    await g.E(`window.__sheet={};for(const v of ${JSON.stringify(VIEWS)}){const c=document.createElement('canvas');c.width=${W * N};c.height=${H};__sheet[v]=c.getContext('2d')}window.__c0=mix3(G.me.pos,__h.pos,.5);0`);
    const T = Array.from({length: N}, (_, i) => Math.round(s.at[0] + (s.at[1] - s.at[0]) * i / (N - 1)));
    let log = '';
    for (let i = 0, k = 0; k < N; i++) {
      if (s.I[i]) await g.E(`(()=>{const m=G.me,h=__h;${s.I[i]};return 0})()`);
      await g.E('__step(1);0');
      if (i != T[k]) continue;
      log += await g.E(`(()=>{const m=G.me,h=__h,a=m.anim;for(const v in __sheet){const P=m.rig.w,hw=h.rig.w;
        if(v=='side'){const c=mix3(m.pos,h.pos,dist2(m.pos,h.pos)>5?.25:.5),o=add(c,[6.4,1.7,-.4]);o[1]=max(o[1],terrainH(o[0],o[2])+.5);CAMV.force=[o,norm(sub(add(c,[0,1.25,0]),o)),${+arg('fov', .42)},4]}
        else if(v=='front'){const c=mix3(m.pos,h.pos,.5),f=dirOf(m.yaw),o=add(add(c,mul(f,5)),[2.6,1.4,0]);CAMV.force=[o,norm(sub(add(c,[0,1.3,0]),o)),.42,4]}
        else if(v=='vic'){const e=add(hw.hea,mul(m3v(hw.Rh||[1,0,0,0,1,0,0,0,1],[0,.08,.30]),1)),t=mix3(P.che,P.hea,.5);CAMV.force=[e,norm(sub(t,e)),.75,2]}
        else CAMV.force=null;
        const y0=IN.yaw,p0=IN.pitch;S.fp=v=='own'?1:0;if(v=='own'){/* (as a player looks at who they go for) */const e=add(m.pos,[0,2.6,0]),t=sub(add(hw.che,[0,.15,0]),e);IN.yaw=atan2(t[0],t[2]);IN.pitch=clamp(atan2(t[1],hypot(t[0],t[2])),-.75,.2);for(let q=0;q<3;q++)camFor(m,.1)}const hid=h.rig.B;draw(1/1000);S.fp=0;IN.yaw=y0;IN.pitch=p0;/* (looking must not turn the next blow) */__sheet[v].drawImage(canvas,${W * k},0,${W},${H});__sheet[v].fillStyle='#ff6';__sheet[v].fillText('${kind} ${i} '+(a?a.n+(a.v||'')+' '+a.t.toFixed(2):'-')+' '+m.state+' life '+h.life.toFixed(0),${W * k}+4,12)}
        const P=m.rig.w,low=min(P.haL[1],P.haR[1],P.elL[1],P.elR[1],P.hea[1])-m.pos[1];return ' ${i}:'+(a?a.n+a.t.toFixed(2):m.state)+' life '+h.life.toFixed(0)+' low '+low.toFixed(2)+' |'})()`);
      k++;
    }
    console.log(kind, nm, log);
    for (const v of VIEWS) strips[`${nm}/${v}/${kind}`] = await g.E(`__sheet.${v}.canvas.toDataURL('image/jpeg',.9)`);
  }
  await g.close();
}));
/* the strips, one over the other */
import {mkdirSync} from 'node:fs'; import {execFileSync} from 'node:child_process'; mkdirSync(out, {recursive: true});
for (const nm of ONLY) {
  const L = VIEWS.flatMap(v => KINDS.map(k => strips[`${nm}/${v}/${k}`])).filter(Boolean); if (!L.length) continue;
  const F = L.map((d, i) => { const f = `${out}/.${nm}-${i}.jpg`; writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); return f });
  execFileSync('python3', ['-c', 'import sys,os\nfrom PIL import Image\nF=[Image.open(f) for f in sys.argv[2:]]\nw=max(i.width for i in F);o=Image.new("RGB",(w,sum(i.height for i in F)+4*len(F)))\ny=0\nfor i in F:\n o.paste(i,(0,y));y+=i.height+4\no.save(sys.argv[1],quality=90)\nfor f in sys.argv[2:]:os.remove(f)', `${out}/${nm}.jpg`, ...F]);
  console.log('strip', `${out}/${nm}.jpg`);
}
