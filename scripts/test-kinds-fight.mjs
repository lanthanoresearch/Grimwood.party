// Each kind of monster fights in its own way (src/js/46e-kinds-fight.js, owner messages 365, 366). Logic only, in Node.
// For every attack of the Pale One, frame by frame: the nails (or the teeth, or the feet where a leap comes down on somebody) are where the blow lands when it lands; no hand,
// elbow, knee or head goes into the ground; no arm goes through its own trunk; no joint jumps (the Beast's own quickest: 1.3 m in 1/60 s); nothing is ever not a number.
// And what it takes over time stays what it was: about 15 % less than the Beast.
// Usage: node scripts/test-kinds-fight.mjs [v=1: every number]
import {bootNode} from './lib-node-game.mjs';
const V = process.argv.includes('v=1'); let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
const R = {};
const ONLY = (process.argv.find(a => a.startsWith('only=')) || '').slice(5), KIND = (process.argv.find(a => a.startsWith('kind=')) || '').slice(5);   // (one kind, one attack: for looking closer)
const HITS = +(process.argv.find(a => a.startsWith('hits=')) || '').slice(5) || 0, N = HITS || 8;   // hits=16: only how hard it hits, over so many tries (four are too few: the Beast's vary from 80 to 560)
for (const kind of KIND ? [KIND] : ['b', 'p']) {
  const g = await bootNode({role: 'm', seed: 5, pre: `SET.mon=1;SET.mk='${kind}';SET.wake=0`}), E = s => g.ev(s);
  E(`window.__NOPOST=1;(()=>{const m=G.me;for(const e of G.ents)if(e!==m)e.ai=null;const spot=(X,Z,w)=>{let best=null,bs=1e9;for(let i=0;i<500;i++){const x=X+(random()-.5)*w,z=Z+(random()-.5)*w;let s=0;for(const[a,b]of[[6,0],[-6,0],[0,6],[0,-6],[0,12]])s+=abs(terrainH(x+a,z+b)-terrainH(x,z));treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<11)s+=3});if(waterAt(x,z)!=null||waterAt(x+6,z)!=null||structAt(x,z))s+=99;if(propHit([x,terrainH(x,z)+1,z],7))s+=20;if(s<bs){bs=s;best=[x,z]}}return best};window.__O=spot(m.pos[0],m.pos[2],300);
    /* four level places apart from each other: how hard it hits must not hang on one patch of ground */
    window.__Os=[[120,0],[-120,0],[0,120],[0,-120]].map(q=>spot(q[0],q[1],160));
    window.__reset=r=>{const m=G.me;Object.assign(m,{state:'ok',anim:null,vic:null,vel:[0,0,0],cd:0,stag:0,combo:0,qAtk:0,hs:0,tool:null,charge:0,life:m.maxLife,hitT:-99,ground:true,pow:0,eye:0,pain:0});m.pos=[__O[0],terrainH(...__O),__O[1]];m.yaw=m.look=IN.yaw=0;IN.pitch=-.1;IN.d={};IN.e={};m.rig.first=1;m.rig.F=null;
      for(const h of hunters()){Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],dz:0,bal:0,daze:0,kst:0,torn:0,headless:0,frozen:0,deadT:0,vel:[0,0,0],ground:true,by:null,grabT:0,prone:false,crouch:false,flyT:0,stun:0,fallK:null,tool:null,lt:null,hurtT:-9,scrN:0,how:null,lastMon:null,tmp:0,an:null});h.rig.rag=null;h.rig.first=1;h.ap=wornAp(cleanAp({...AP0}));h.pos=[__O[0]+300+h.id*7,0,__O[1]];h.pos[1]=terrainH(h.pos[0],h.pos[2])}
      const h=window.__h=hunters()[0];h.life=100;h.pos=[__O[0],terrainH(__O[0],__O[1]+r),__O[1]+r];h.yaw=h.look=PI;return h};
    window.__hits=[];const f=monHitH;monHitH=(m,H,d,dir,kn,how,at)=>{const l=H.life;f(m,H,d,dir,kn,how,at);__hits.push({how,at:[...at],d:l-H.life,T:T0})};
    window.__run=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);T0+=1/60;__aim();logic(1/60)}}})();0`);
  /* the worst of the body in every frame: under the ground, a jump, an arm in the trunk, a number that is none */
  E(`window.__watch=()=>{const W=G.me.rig.w,o=window.__lw,out={low:9,lowK:'',jump:0,jumpK:'',in:9,inK:'',nan:0};
    const P=G.me.pos,rel={};for(const k of ['pel','che','hea','elL','elR','wrL','wrR','haL','haR','knL','knR','anL','anR']){const p=W[k];if(!p||!p.every(isFinite)){out.nan=1;continue}rel[k]=sub(p,P);const l=p[1]-terrainH(p[0],p[2]);if(l<out.low){out.low=l;out.lowK=k}if(o&&o[k]){const j=dist(o[k],rel[k]);if(j>out.jump){out.jump=j;out.jumpK=k}}}
    for(const s of ['L','R'])for(let i=2;i<=8;i++){const p=i<5?mix3(W['el'+s],W['wr'+s],(i-2)/2):mix3(W['wr'+s],W['ha'+s],(i-5)/3);for(let j=0;j<=6;j++){const q=mix3(W.pel,W.che,j/6),d=dist(p,q);if(d<out.in){out.in=d;out.inK=(i<5?'forearm ':'hand ')+s}}}
    window.__lw=rel;return out};0`);
  const SC = {
    slash: [2.5, 110, {0: 'IN.e.atk=1', 20: 'IN.e.atk=1', 46: 'IN.e.atk=1'}], spring: [10, 90, {}, 'run'], maul: [1.9, 75, {0: 'IN.e.atk=1'}, 'lie'], fold: [2.3, 110, {0: 'IN.e.atk=1;IN.d.atkh=1', 50: 'IN.d.atkh=0'}],
    grab: [2.3, 80, {0: 'IN.e.grab=1'}], shake: [2.3, 150, {0: 'IN.e.grab=1', 70: 'IN.e.atk=1'}], sling: [2.3, 150, {0: 'IN.e.grab=1', 70: 'IN.e.thr=1'}], haul: [2.3, 170, {0: 'IN.e.grab=1', 60: 'IN.d.fwd=1', 150: 'IN.d.fwd=0'}],
    throat: [2.3, 300, {0: 'IN.e.grab=1', 70: 'G.me.kvWant=2;IN.e.grab=1'}], headb: [2.3, 300, {0: 'IN.e.grab=1', 70: 'G.me.kvWant=0;IN.e.grab=1'}], struck: [6, 60, {2: `hurtMon(G.me,40,__h,'revolver')`}], leap: [9, 110, {0: 'IN.d.jump=1', 14: 'IN.d.jump=0'}],
    stab: [2.4, 60, {0: `IN.e.atk=1`}, 'fork'], fling: [6, 60, {0: 'IN.e.thr=1'}, 'axe'],
    missed: [40, 70, {0: 'IN.e.atk=1', 20: 'IN.e.atk=1'}], cancel: [2.6, 50, {0: 'IN.e.atk=1;IN.d.atkh=1', 25: 'IN.e.canc=1;IN.d.atkh=0'}]
  };
  for (const k in SC) {
    if (HITS || ONLY && ONLY != k) continue; const [r, n, I, how] = SC[k];
    const o = JSON.parse(E(`(()=>{const h=__reset(${r}),m=G.me;${how == 'lie' ? `setState(h,'down');h.downT=30;h.stun=30;__run(80);` : how == 'fork' ? `m.tool={id:G.nid++,k:'fork'};` : how == 'axe' ? `m.tool={id:G.nid++,k:'axe'};` : ''}__run(14);${how == 'run' ? `IN.d.fwd=1;IN.d.run=1;for(let i=0;i<150&&dist2(h.pos,m.pos)>3.1;i++)__run(1);IN.e.atk=1;` : ''}
      __hits=[];window.__lw=null;const W={low:9,jump:0,in:9,nan:0,far:0,n:0,D:0,keys:{}};let q=0;
      for(let i=0;i<${n};i++){${Object.entries(I).map(([t, c]) => `if(i==${t}){${c}}`).join('')}__run(1);${how == 'run' ? 'IN.d={};' : ''}
        const o=__watch(),t=m.rig.F?m.rig.F.k:(m.anim?m.anim.n:'-');W.keys[t]=1;if(o.low<W.low){W.low=o.low;W.lowK=o.lowK+' '+t+' @'+i}if(o.jump>W.jump){W.jump=o.jump;W.jumpK=o.jumpK+' '+t+' @'+i}if(m.rig.F&&!m.rig.F.end&&o.in<W.in){W.in=o.in;W.inK=o.inK+' '+t+' @'+i}W.nan|=o.nan;
        for(;q<__hits.length;q++){const H=__hits[q],P=m.rig.w,tip=s=>madd(P['ha'+s],norm(sub(P['ha'+s],P['wr'+s])),.22),jaw=add(P.hea,m3v(P.Rh,[0,-.1,.35])),d=min(...['L','R'].map(s=>min(dist(H.at,P['ha'+s]),dist(H.at,tip(s)))),dist(H.at,jaw),.../pounce|trample/.test(H.how)?['L','R'].map(s=>dist(H.at,madd(P['an'+s],dirOf(m.yaw),.2))):[]);W.n++;W.D+=H.d;if(/claw|neck/.test(H.how)&&d>W.far){W.far=d;W.farK=H.how+' @'+i}}}
      return JSON.stringify(W)})()`));
    (R[kind] = R[kind] || {})[k] = o; if (V) console.log(kind, k.padEnd(7), JSON.stringify(o, (a, b) => typeof b == 'number' ? +b.toFixed(3) : b));
  }
  if (ONLY) continue; R[kind] = R[kind] || {};
  if (kind == 'p' && !HITS) { const w = E(`['smash','ram','slam'].map(h=>[0,1,2].map(k=>mfHow({mon:1,mtype:k},h)).join()).join(' ')`); ok(w == 'smash,pounce,smash ram,pounce,ram slam,neck,slam', 'how they died is told as it was: ' + w + ' (the Beast, the Pale One, the Skinwalker, which fights as the Beast does)') }
  /* what it takes in ten seconds of nothing but the attack button, from somebody who is stood up again each time (and never dies). A body lying
     there rolls away under the blows: it steps after it, or the number says more about the ground than about the blows */
  for (const [k, js] of [['standing', `if(h.state!='ok'&&h.state!='held'&&h.st>.7){h.state='ok';h.rig.rag=null;h.pos=add(m.pos,mul(dirOf(m.yaw),2.2));h.pos[1]=terrainH(h.pos[0],h.pos[2])}`], ['lying', `if(h.state=='ok'||h.state=='crawl')setState(h,'down');h.stun=9;h.downT=30;if(!m.anim&&dist2(h.pos,m.pos)>2.4){const q=add(h.pos,mul(dirOf(m.yaw),-2.2));m.pos=[q[0],terrainH(q[0],q[2]),q[2]]}`]])
    R[kind][k] = +E(`(()=>{let D=0;for(let s=0;s<${N};s++){__O=__Os[s%4];const h=__reset(2.2),m=G.me;${k == 'lying' ? `setState(h,'down');h.stun=9;__run(70);` : ''}__hits=[];__run(600,i=>{${js}h.life=100;h.limb=[1,1,1,1];h.wound=[0,0,0,0];h.brk=[0,0,0,0];if(i%5==0)IN.e.atk=1});const q=__hits.reduce((a,x)=>a+x.d,0);D+=q;window.__hn=(window.__hn||0)+__hits.filter(x=>x.d>1).length;(window.__each=window.__each||[]).push(Math.round(q))}const a=D/max(1,window.__hn);window.__hn=0;window.__per=a;return D/${N * 10}})()`), R[kind][k + 'Hit'] = +E('__per');
  if (V || HITS) console.log(kind, R[kind].standing, R[kind].lying, 'each time, standing then lying:', E('__each.join()'));
}
if (ONLY || KIND || HITS) process.exit(0);
const P = R.p, B = R.b;
for (const k in P) if (typeof P[k] == 'object') {
  const o = P[k]; ok(!o.nan && o.low > -.12 && o.in > .10 && o.jump < 1.3, `${k} (${Object.keys(o.keys).join(', ')}): lowest ${o.low.toFixed(2)} m (${o.lowK}), nearest its own trunk ${o.in.toFixed(2)} (${o.inK || '-'}), most in a frame ${o.jump.toFixed(2)} (${o.jumpK})${o.far ? `, nails to the wound ${o.far.toFixed(2)} (${o.farK})` : ''}`);
  if (o.far) ok(o.far < .6, `  ${k}: its ${k == 'leap' ? 'hands or its feet' : 'hands or its teeth'} are where the blow lands`);
}
ok(['slash', 'maul', 'fold', 'spring', 'shake', 'stab'].every(k => P[k].n > 0), 'every blow lands: ' + ['slash', 'maul', 'fold', 'spring', 'shake', 'stab'].map(k => `${k} ${P[k].D.toFixed(0)} (the Beast ${B[k].D.toFixed(0)})`).join(', '));
ok(Object.keys(B).every(k => typeof B[k] != 'object' || Object.keys(B[k].keys).every(x => !'rise face rake spring maul fold snatch cling'.split(' ').includes(x))), 'the Beast does none of it');
/* one blow against one blow: the Beast throws whoever it strikes far away (owner messages 425, 426), so over ten seconds it strikes less often; lying, it stamps */
for (const k of ['standing', 'lying']) { const q = P[k + 'Hit'] / B[k + 'Hit'], t = P[k] / B[k]; ok(q > .3 && q < .9 && t > .45 && t < 1.35, `somebody ${k}: a blow takes ${P[k + 'Hit'].toFixed(1)}, the Beast's ${B[k + 'Hit'].toFixed(1)} (${(q * 100).toFixed(0)} %); a second ${P[k].toFixed(1)} and ${B[k].toFixed(1)} (${(t * 100).toFixed(0)} %)`) }
console.log(bad ? bad + ' failed' : 'kinds fight ok'); process.exit(bad ? 1 : 0);
