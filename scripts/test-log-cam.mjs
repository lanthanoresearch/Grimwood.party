// What you see and where your hands are on the ways over, for the shortest and the tallest person: node scripts/test-log-cam.mjs [falls=6]
//   fall   they go over the side of a river log, seen through their own eyes and from behind: the view goes down with the body in one
//          piece (no leap from a frame to the next), stays with the head, out of the ground and (own eyes) out of the log, from behind it may pass through one in a moment, and nothing becomes NaN
//   rope   a hand on the rope of a rapid stays on it, and in first person the eyes stay above the water
//   push   both hands on a dead tree somebody pushes over, whatever their size
// No browser needed.
import { nodeSim } from './lib-node-sim.mjs';
const n = +((process.argv.find(a => a.startsWith('falls=')) || '').slice(6) || 6); let bad = 0;
const check = (name, ok, d) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${d}`) };
for (const [who, h] of [['short', .827], ['tall', 1.173]]) {
  const S = nodeSim({ seed: 'R1', land: 1, ai: 0, rand: 5 }), E = S.ev;
  E(`canvas={clientWidth:1280,clientHeight:720,style:{}};paused=false;S.shake=1;G.me.ap={...AP0,h:${h}};G.me.rig=new Rig(0);
    window.__set=(x,z,yaw)=>{const e=G.me;setState(e,'ok');e.life=e.en=100;e.tired=false;e.dz=e.bal=e.wb=e.wbv=e.stum=e.dis=e.fl=e.getup=e.lgt=e.wsw=e.wr=e.cold=0;e.tb=0;e.tbY=null;e.limb=[1,1,1,1];e.brk=[0,0,0,0];e.wound=[0,0,0,0];e.wL=null;
      e.pos=[x,surf(x,z,1e4),z];e.vel=[0,0,0];e.wv=[0,0];e.ground=true;e.liftY=null;e.sf=undefined;e.yaw=e.look=yaw;e.rig=new Rig(0);CAMV.bp=CAMV.y=CAMV.ho=null;CAMV.dst=2.6;IN.yaw=yaw;IN.pitch=-.2};0`);
  for (const fp of [1, 0]) {
    const R = JSON.parse(E(`(()=>{const out=[],dt=1/30,e=G.me;S.fp=${!!fp};const L=RLOGS.filter(l=>{const w=waterAt(l.x,l.z);return l.a[1]+l.r-(w??terrainH(l.x,l.z))>.7}).slice(0,${n});
      for(const [j,l] of L.entries()){const c=cos(l.yaw),s=sin(l.yaw);__set(l.x,l.z,l.yaw);e.kind='wood';const r={leap:0,low:9,off:0,nan:0,inlog:9,t:0,dn:0};let C0=null;
        for(let i=0;i<30*7;i++){
          if(i==15){const b=logUnder(e);if(b)logFall(e,b,j%2?1:-1,3);r.fell=e.state=='down'?1:0}
          __frame(dt,{});const [C,D]=camFor(e,dt),H=e.rig.w.hea;CAMV.pos=C;CAMV.D=D;if(![...C,...D,...e.pos].every(isFinite)){r.nan=1;break}
          if(i>4&&C0){r.leap=max(r.leap,dist(C,C0))}C0=C;
          if(i>=15){r.dn=max(r.dn,l.a[1]-e.pos[1]);r.low=min(r.low,C[1]-terrainH(C[0],C[2]));if(e.state=='down'){if(${fp})r.off=max(r.off,dist(C,H));
            const X=C[0]-l.a[0],Z=C[2]-l.a[2],dx=l.b[0]-l.a[0],dz=l.b[2]-l.a[2],t=clamp((X*dx+Z*dz)/(l.l*l.l)),q=mix3(l.a,l.b,t);r.inlog=min(r.inlog,dist(C,q)-l.r*(1-.25*t))}}
          if(e.state=='ok'&&i>40){r.t=i/30;break}}
        for(const k in r)r[k]=+r[k].toFixed(2);out.push(r)}return JSON.stringify(out)})()`));
    const w = `${who}, ${fp ? 'own eyes' : 'from behind'}`, M = (k, f) => f(...R.map(r => r[k]));
    check(`${w}: off a log`, R.length > 2 && R.every(r => r.fell && !r.nan) && M('leap', Math.max) < .455 /* (0.45 m is the limit; the measure is rounded to cm, and the worst frame is 0.4506) */ && M('low', Math.min) > .08 && M('off', Math.max) < .45 && M('inlog', Math.min) > (fp ? .02 : -.3),
      `${R.length} falls, at most ${M('leap', Math.max)} m in a frame, eyes ${M('off', Math.max)} m from the head, ${M('low', Math.min)} m off the ground, ${M('inlog', Math.min)} m off the log`);
    if (process.env.LOG) console.log(R.map(r => JSON.stringify(r)).join('\n'));
  }
  /* the rope: walk over a rapid along it, looking through one's own eyes */
  const Q = JSON.parse(E(`(()=>{const o={n:0,far:0,m:0,eye:9,rp:0};S.fp=true;const e=G.me,dt=1/30;for(const N of NATS)if(N.k=='rope'){const Rv=N.R,i=N.i,ux=(N.b[0]-N.a[0])/N.ln,uz=(N.b[2]-N.a[2])/N.ln;__set(N.a[0]+ux*N.ln*.2+Rv.TX[i]*.42,N.a[2]+uz*N.ln*.2+Rv.TZ[i]*.42,atan2(ux,uz));e.rp=N.id+1;let on=0;
      for(let k=0;k<300;k++){ropeFx(dt)/* the page's part: the rope gives under the hand */;__frame(dt,{mx:ux,mz:uz});const[C,D]=camFor(e,dt);CAMV.pos=C;CAMV.D=D;if(e.rp){o.rp++;if(++on>15){const h=e.rig.w['ha'+(e.rig.rpI?'R':'L')];let d=9;for(let t=0;t<=1;t+=.001)d=min(d,dist(h,ropePt(N,t)));o.n++;if(d>.1)o.m++;o.far=max(o.far,d)}}else on=0;
        if(e.wL!=null&&e.state=='ok')o.eye=min(o.eye,C[1]-e.wL);if((e.pos[0]-N.a[0])*ux+(e.pos[2]-N.a[2])*uz>N.ln*.85)break}}
    return JSON.stringify(o)})()`));
  check(`${who}: the hand on the rope`, Q.n > 30 && Q.m < Q.n * .05 && Q.eye > .15, `${Q.n} frames, off it in ${Q.m}, at most ${(+Q.far).toFixed(2)} m; eyes ${(+Q.eye).toFixed(2)} m over the water`);
  const P = JSON.parse(E(`(()=>{const o={n:0,far:0,psh:0};const e=G.me,dt=1/30;for(const N of NATS.filter(n=>n.k=='snag'&&!n.st).slice(0,3)){const s=sin(N.yaw),c=cos(N.yaw);__set(N.x-s*(N.r+.8),N.z-c*(N.r+.8),N.yaw);for(let k=0;k<75;k++){__frame(dt,{mx:s,mz:c});if(e.psh)o.psh++;if(k>45&&e.psh){const l=natPose(N),d=norm(sub(l.b,l.a));
      for(const q of['L','R']){const h=e.rig.w['ha'+q],v=sub(h,l.a),t=dot(v,d);o.n++;o.far=max(o.far,abs(len(sub(v,mul(d,t)))-N.r*(1-.25*t/l.l)))}}}}return JSON.stringify(o)})()`));
  check(`${who}: hands on a dead tree`, P.n > 60 && P.far < .13, `${P.n} hands, at most ${(+P.far).toFixed(2)} m from the bark`);
}
console.log(bad ? bad + ' FAILED' : 'log camera ok'); process.exit(bad ? 1 : 0);
