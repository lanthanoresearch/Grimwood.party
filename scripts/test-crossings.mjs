// Bridges, fallen logs and the other ways over water (docs/work/crossings.md), checked in Node on many woods.
//   fit    every bridge rests on both banks: the step between ground and deck under 5 cm, no ground through the boards, the
//          deck clear of the water, nothing solid standing on it; every river has a sure way over each 250 m
//   walk   someone walks, runs, creeps and shuffles over the river logs many times: how often they slip off (walking under
//          5 %, running over 35 %, creeping under 1 %, astride never), and a wobble is always seen before a fall; the same in the rain, where
//          the wood is slippery
//   deck   over every bridge of a wood, whole and broken: a person walks over the whole ones without a hitch, a rail holds a
//          walk, a jump at a run clears the washed out middle, a deck too low for your head cannot be walked under
//   nat    the natural ways (22c): every dam, jam, rope, creek log and leaning tree of a wood is walked; two people push a dead tree
//          over, one cannot; it is a log everyone can use from then on, on a page that joins later too
//   dry    gullies: people get down and up the sides of one on foot, and the AI crosses them, by what lies across when it is near
//   rope   across the rapid: with a hand on the rope you wade it, without one the water takes you
//   ice    the ice-cold shallows: thin ice breaks underfoot, the cold gets into you and leaves you again
//   heavy  the creature on logs: a thin one breaks under it, a thick one holds, and a page that joins later has the same pieces;
//          an AI person comes and helps someone who is pushing a dead tree
//   break  an old bridge under the creature comes down; everyone on it and what lay on it falls; a page that joins later
//          (spansPack / spansUnpack) has the same bridge
// Usage: node scripts/test-crossings.mjs [fit] [seeds=40]
import {nodeWorld} from './lib-node-world.mjs';
import {nodeSim} from './lib-node-sim.mjs';
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').split('=')[1], want = process.argv.slice(2).filter(a => !a.includes('='));
const on = k => !want.length || want.includes(k), N = +(arg('seeds') || 40);
let bad = 0; const check = (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'FAIL '} ${n}${d ? ' - ' + d : ''}`) };

if (on('fit')) {
  const W = nodeWorld(), E = W.ev, kinds = {}, brk = {}; let step = [0, ''], poke = [0, ''], wet = [9, ''], far = [0, ''], n = 0, nb = 0, inWay = [], roads = 0, only = [];
  for (let s = 0; s < N; s++) {
    W.gen('CX' + s, 1 + s % 5); E('chunks.clear();tiles.clear();0');
    const r = JSON.parse(E(`(()=>{const o={sp:[],gap:[]};for(const S of SPANS){const g=(u,w)=>{const q=spW(S,u,w);return terrainH(q[0],q[1])};let st=0,pk=0,wt=9,ob=0;
      for(const sg of[-1,1])if(S.brk!='lean'||sg<0)for(const u of[-.3,0,.3]){const y=sg<0?S.y[0]:S.y[S.n-1];st=max(st,abs(y+u*S.hw*spRoll(S,sg*S.hl)-g(u*S.hw,sg*(S.hl+.03))))}
      for(let i=0;i<S.n;i++){const w=-S.hl+(i+.5)*S.p;if(S.brk!='lean')for(const u of[-.7,0,.7])pk=max(pk,g(u*S.hw,w)-u*S.hw*spRoll(S,w)-S.y00[i]);if(!S.b[i]&&i>1&&i<S.n-2&&!(S.lean&&i>=S.lean[0])){wt=min(wt,S.y[i]-(waterAt(...spW(S,0,w))??-99))}
        const q=spW(S,0,w);treesNear(q[0],q[1],t=>{if(hypot(t.x-q[0],t.z-q[1])<t.r+S.hw)ob=1});solids(q[0],q[1],4,c=>{for(const r of c.rocks)if(hypot(r.x-q[0],r.z-q[1])<max(r.k[0],r.k[2])*.8+.2&&r.y+r.k[1]>S.y[i]+.1)ob=2})}
      o.sp.push([S.k,S.brk,st,pk,wt,ob,S.creek?1:0,S.cr?S.cr.k:'',spOpen(S)?1:0,S.dry?1:0])}
      for(const R of RIVERS){const L=(R.n-1)*RSTEP,q=[0,...SPANS.filter(S=>S.R===R&&!S.brk).map(S=>S.cr.s),...RCROSS.filter(c=>c.R===R&&c.t=='stones').map(c=>c.s),...R.reaches.filter(r=>r.t=='ford').map(r=>(r.s0+r.s1)/2),L].sort((a,b)=>a-b);let m=0;for(let i=1;i<q.length;i++)m=max(m,q[i]-q[i-1]);o.gap.push(m);
        for(const S of SPANS)if(S.R===R&&S.brk)o.only=max(o.only||0,min(...q.map(x=>abs(x-S.cr.s))))}
      return JSON.stringify(o)})()`));
    for (const [k, b, st, pk, wt, ob, , cr, , dry] of r.sp) { n++; kinds[k] = (kinds[k] || 0) + 1; if (b) { nb++; brk[b] = (brk[b] || 0) + 1 } const at = `CX${s} ${k}${b ? ':' + b : ''}${dry ? ' (gully)' : ''}`;
      if (st > step[0]) step = [st, at]; if (pk > poke[0]) poke = [pk, at]; if (wt < wet[0]) wet = [wt, at]; if (ob) inWay.push(at + ' ' + ob); if (cr == 'road') roads++ }
    r.gap.forEach(g => { if (g > far[0]) far = [g, 'CX' + s] }); if (r.only > 125) only.push(`CX${s} ${r.only | 0} m`);
  }
  console.log(`     ${n} bridges in ${N} woods`, JSON.stringify(kinds), 'broken', JSON.stringify(brk));
  check('both ends rest on the banks (step under 5 cm)', step[0] < .05, `worst ${(step[0] * 100).toFixed(1)} cm (${step[1]})`);
  check('no ground through the boards (over 2.5 cm)', poke[0] < .025, `worst ${(poke[0] * 100).toFixed(1)} cm (${poke[1]})`);
  check('the deck stands clear of the water', wet[0] > .2, `lowest ${(wet[0] * 100).toFixed(0)} cm above it (${wet[1]})`);
  check('nothing grows or lies in the way', !inWay.length, inWay.slice(0, 5).join(', '));
  check('about a third are broken', nb / n > .2 && nb / n < .42, `${(nb / n * 100).toFixed(0)}%`);
  check('a sure way over every 250 m of river', far[0] < 256, `longest without ${far[0] | 0} m (${far[1]})`);
  check('a broken one never bars the only way (another within 125 m)', !only.length, only.join(', '));
}
const pct = v => (v * 100).toFixed(1) + '%';
if (on('walk')) {
  const S = nodeSim({seed: 'LOG' + (arg('from') || 1), land: 1, rand: 5}), E = S.ev, T = +(arg('n') || 60); E('RISK.k=0');
  E(`window.__log=(l,dir)=>{G.t=30;G.winner=null;G.phase='play';/* (the night, and with it the rain, must not end half way) */wxAt();const me=G.me,a=dir?l.b:l.a,b=dir?l.a:l.b,L=dist2(a,b),ux=(b[0]-a[0])/L,uz=(b[2]-a[2])/L;setState(me,'ok');me.state='ok';me.life=100;me.en=100;me.tired=false;me.dz=0;me.bal=0;me.wb=me.wbv=0;me.brk=[0,0,0,0];me.wound=[0,0,0,0];me.limb=[1,1,1,1];me.wet=0;me.wr=0;me.stum=0;me.dis=0;me.fl=0;me.getup=0;me.seat=null;me.wsw=0;me.tripT=0;
    const x=a[0]+ux*1.2,z=a[2]+uz*1.2;me.pos=[x,surf(x,z,1e4),z];me.vel=[0,0,0];me.wv=[0,0];me.ground=true;me.liftY=null;me.sf=undefined;me.yaw=me.look=atan2(ux,uz);me.kind='wood';me.rig=new Rig(0);return JSON.stringify([ux,uz,L])};0`);
  for (const [name, I, lim, rain = 0] of [['walking', {}, x => x < .05], ['running', {run: 1}, x => x > .35 && x < .8], ['creeping', {stance: 1, crouch: 1}, x => x < .01], ['astride', {stance: 2}, x => x == 0],
    ['walking, in the rain,', {}, x => x < .12, 1], ['running, in the rain,', {run: 1}, x => x > .7 && x < .98, 1], ['creeping, in the rain,', {stance: 1, crouch: 1}, x => x < .04, 1]]) {
    E(`Object.assign(WXN.force,{r:${rain?.8:0},wet:${rain?1:0}});wxAt();if(WXN.now.wet!=${rain?1:0})throw'no rain';0`);
    let falls = 0, runs = 0, warned = 0, wob = 0, secs = 0, stuck = 0; const n = name == 'astride' ? 6 : name.startsWith('creeping') ? T * .6 : T;
    for (let k = 0; k < n; k++) {
      const [ux, uz, L] = JSON.parse(E(`__log(RLOGS[${k}%RLOGS.length],${k >> 3 & 1})`));
      const r = JSON.parse(E(`(()=>{const me=G.me,I=${JSON.stringify(I)},L=${L};let mx=0,w1=0,t=0,p0=[...me.pos],gone=0,seen=0;for(let i=0;i<30*50;i++){t=i/30;__frame(1/30,{...I,mx:${ux},mz:${uz}});const q=Math.abs(me.wb||0);if(q>.3)seen++;mx=Math.max(mx,q);if(me.state!='ok'||me.wsw||me.wL!=null&&me.wd>.3){gone=1;break}
        const al=(me.pos[0]-p0[0])*${ux}+(me.pos[2]-p0[2])*${uz};if(al>L-2.6)return JSON.stringify({ok:1,mx,seen,t})}return JSON.stringify({ok:0,gone,mx,seen,t,s:me.state})})()`));
      runs++; secs += r.t; if (!r.ok) { if (r.gone) { falls++; if (r.seen >= 4) warned++ } else stuck++ } if (r.mx > .35) wob++;
    }
    check(`${name} over a log`, lim(falls / runs) && !stuck, `${falls} of ${runs} slipped (${pct(falls / runs)}), ${pct(wob / runs)} wobbled, ${(secs / runs).toFixed(1)} s across${stuck ? ', stuck ' + stuck : ''}`);
    if (falls) check('  and saw it coming (wobbled at least 0.13 s first)', warned == falls, `${warned} of ${falls}`);
  }
}
/* a night with me placed at a bridge: __on(S, dir, u) stands me at its end, dir 1: heading +w */
const DECK = `window.__on=(S,dir,u=0,w0)=>{const me=G.me;setState(me,'ok');me.life=100;me.en=100;me.tired=false;me.dz=me.bal=me.wb=me.wbv=0;me.brk=[0,0,0,0];me.wound=[0,0,0,0];me.limb=[1,1,1,1];me.stum=me.dis=me.fl=me.getup=me.tripT=me.lgt=me.wsw=me.wr=0;me.seat=null;me.jp=0;me.land=0;
  const w=w0??-dir*(S.hl+1),q=spW(S,u,w);me.pos=[q[0],surf(q[0],q[1],1e4),q[1]];me.vel=[0,0,0];me.wv=[0,0];me.ground=true;me.liftY=null;me.sf=undefined;me.yaw=me.look=S.yaw+(dir<0?PI:0);me.rig=new Rig(0);me.spi=-1};
 window.__go=(S,dir,I,secs,ju)=>{const me=G.me,o={fall:0,dy:0,off:0,lg:0,t:0};let y=me.pos[1];const n=secs*30;for(let i=0;i<n;i++){const[u,w]=pL(S,me.pos[0],me.pos[2]);const J=ju&&me.ground&&S.gw[spSlot(S,w+dir*(.95))]>=.5&&Math.abs(w)<S.hl?1:0;
  __frame(1/30,{mx:S.s*dir-S.c*u*.6,mz:S.c*dir+S.s*u*.6,...I,...(J?{jump:1}:{})});if(me.state!='ok')o.fall=1;if(me.lgt>0)o.lg=1;if(me.wL!=null&&me.wd>.2)o.wet=1;if(!me.ground)o.off++;o.dy=Math.max(o.dy,Math.abs(me.pos[1]-y));y=me.pos[1];o.t=i/30;const a=pL(S,me.pos[0],me.pos[2])[1]*dir;if(a>S.hl+.6){o.over=1;break}}o.u=pL(S,me.pos[0],me.pos[2])[0];return o};0`;
if (on('deck')) {
  let n = 0, hitch = [], fell = [], notOver = [], rails = [], nr = 0, jumped = [0, 0], under = [], nu = 0;
  for (const seed of (arg('seeds') ? [...Array(N)].map((_, i) => 'DK' + i) : ['DK0', 'DK1'])) {
    const S = nodeSim({seed, land: 1, rand: 5}), E = S.ev; E(DECK); E('RISK.k=0');
    for (let i = 0; i < +E('SPANS.length'); i++) {
      const [k, brk, open, hole] = JSON.parse(E(`JSON.stringify([SPANS[${i}].k,SPANS[${i}].brk,spOpen(SPANS[${i}])?1:0,SPANS[${i}].hole])`)), at = `${seed}#${i} ${k}${brk ? ':' + brk : ''}`;
      if (open) for (const dir of [1, -1]) {
        n++; const r = JSON.parse(E(`__on(SPANS[${i}],${dir}),JSON.stringify(__go(SPANS[${i}],${dir},{},40,${hole >= .5 ? 1 : 0}))`));
        if (!r.over) notOver.push(at + JSON.stringify(r)); else if (r.fall) fell.push(at); if (hole < .5 && r.dy > .13) hitch.push(`${at} ${r.dy.toFixed(2)}`);
      }
      if (!brk && k != 'log') { nr++; const r = JSON.parse(E(`(()=>{const S=SPANS[${i}];__on(S,1,0,S.wm*.5);const o=__go(S,1,{mx:S.c,mz:-S.s},2.5);return JSON.stringify(o)})()`)); if (r.fall || r.wet || Math.abs(r.u) > 3) rails.push(at + JSON.stringify(r)) }
      if (brk == 'washed') for (const dir of [1, -1]) { jumped[1]++; const r = JSON.parse(E(`(()=>{const S=SPANS[${i}];__on(S,${dir});const me=G.me;const w=[];const o={};let done=0;const J=()=>{};
        const g=S.gw;return JSON.stringify(__go(S,${dir},{run:1},12,1))})()`)); if (r.over && !r.wet) jumped[0]++; else if (process.env.LOG) console.log(at, dir, JSON.stringify(r)) }
      /* in from the side near one end, where the deck is low */
      { const r = JSON.parse(E(`(()=>{const S=SPANS[${i}];let bad=0,n=0;const me=G.me;for(const w of[-S.hl+1,-S.hl+2,S.hl-1.5]){const f=S.b[spSlot(S,w)];if(f==1)continue;const q=spW(S,S.hw+1.2,w),y=terrainH(q[0],q[1]),low=spY(S,w)-spUnder(S,w)-y;if(low>1.6||low<.45)continue;n++;__on(S,1,S.hw+1.2,w);me.pos[1]=y;for(let i=0;i<45;i++)__frame(1/30,{mx:-S.c,mz:S.s});const[u,w1]=pL(S,me.pos[0],me.pos[2]);if(Math.abs(u)<S.hw-.1&&me.pos[1]<spY(S,w1)-.5&&spY(S,w1)-spUnder(S,w1)-me.pos[1]<1.6)bad++}return JSON.stringify([n,bad])})()`)); nu += r[0]; if (r[1]) under.push(at) }
    }
  }
  check('walking over every whole bridge, both ways', !notOver.length, `${n} crossings${notOver.length ? ', not over: ' + notOver.slice(0, 4).join(' ') : ''}`);
  check('without falling', fell.length <= n * .04, fell.join(', ')); check('and without a hitch underfoot (13 cm in a 30th)', !hitch.length, hitch.slice(0, 5).join(', '));
  check('rails hold a walk', !rails.length, `${nr} tried ${rails.slice(0, 3).join(' ')}`);
  if (jumped[1]) check('the washed out middle can be jumped at a run', jumped[0] >= jumped[1] * .7, `${jumped[0]} of ${jumped[1]}`);
  check('no walking under a deck lower than your head', !under.length, `${nu} tried ${under.join(' ')}`);
}
if (on('break')) {
  const S = nodeSim({seed: 'BRK1', land: 1, ai: 0, rand: 3}), E = S.ev; E(DECK); E('RISK.k=0');
  E(`for(const k of['sp_p','sp_s0','sp_s1','sp_h','sp_ro'])MS[k]=MS[k]||1;0`);   /* (no meshes in Node: the pieces only ask whether there are any) */
  const r = JSON.parse(E(`(()=>{const o={},m=G.ents.find(e=>e.mon),S=SPANS.find(s=>(s.k=='plank'||s.k=='rope')&&!s.brk),me=G.me;S.rot=.8;S.hp=60;__on(S,1,.2,S.wm-.6);m.state='ok';m.ai=null;const q=spW(S,0,S.wm+.4);m.pos=[q[0],spY(S,S.wm),q[1]];m.vel=[0,0,0];m.ground=true;
    const it={id:99901,k:'axe',p:[...spMid(S,S.wm-.3)],v:[0,0,0]};it.p[1]+=.06;G.items.push(it);CAMV.pos=[S.x,S.y0+2,S.z];SPDEB=[];let t=0;for(;t<60*30&&!S.f;t++){m.pos[0]=q[0];m.pos[2]=q[1];__frame(1/30,{})}o.t=t/30;o.f=S.f;const D=[...SPDEB],P0=D.map(d=>[...d.p]);for(let i=0;i<240;i++)spansFx(1/30);o.deb=D.length;o.drop=D.filter((d,i)=>P0[i][1]-d.p[1]>.3).length;o.bad=D.filter(d=>d.p.some(v=>!isFinite(v))||d.p[1]<terrainH(d.p[0],d.p[2])-.05).length;o.drift=D.filter((d,i)=>hypot(d.p[0]-P0[i][0],d.p[2]-P0[i][2])>1.5).length;for(let i=0;i<60;i++)__frame(1/30,{});
    o.me=me.pos[1]-S.y0;o.it=it.p[1]-S.y0;o.mon=m.pos[1]-S.y0;const P=spansPack();o.pk=JSON.stringify(P).length;const b=[...S.b].join(''),y=[...S.y].map(v=>v.toFixed(2)).join(),ra=S.ra.map(x=>x.join('')).join();S.b.set(S.b0);S.y.set(S.y00);S.f=0;S.ra.forEach((x,i)=>x.set(S.r0[i]));spansUnpack(P);o.same=[...S.b].join('')==b&&[...S.y].map(v=>v.toFixed(2)).join()==y&&S.ra.map(x=>x.join('')).join()==ra;o.open=spOpen(S);o.nar=rvNarrows(S.R).some(n=>n.S===S);return JSON.stringify(o)})()`));
  check('an old bridge comes down under the creature', !!r.f, `after ${r.t.toFixed(1)} s`); check('and everything on it falls', r.me < -.3 && r.it < -.3 && r.mon < -.3, `me ${r.me.toFixed(2)} axe ${r.it.toFixed(2)} creature ${r.mon.toFixed(2)} m`);
  check('its pieces fall, and float away on the water', r.deb > 8 && r.drop > r.deb * .8 && !r.bad && r.drift > r.deb * .3, `${r.deb} pieces, ${r.drop} fell, ${r.drift} drifted off in 8 s, ${r.bad} under the ground`);
  const K = JSON.parse(E(`(()=>{const m=G.ents.find(e=>e.mon),o={old:[0,0,0],sound:[0,0,0]};m.ai={};aiThink=(e,dt)=>({...IDLE,yaw:e.look,...window.__mi});for(const S of SPANS.filter(s=>(s.k=='plank'||s.k=='rope')&&spOpen(s)).slice(0,8))for(const kind of['sound','old'])for(const d of[1,-1]){if(S.f)continue;S.rot=kind=='old'?.9:0;S.hp=S.hp0;S.brk=0;__on(S,1,30,S.wm);const q=spW(S,.2,-d*(S.hl+6));setState(m,'ok');m.pos=[q[0],terrainH(q[0],q[1]),q[1]];m.vel=[0,0,0];m.ground=true;m.anim=null;m.mnS=null;let on=0,ov=0;for(let i=0;i<900;i++){const[u,w]=pL(S,m.pos[0],m.pos[2]);if(w*d>S.hl+2){ov=1;break}if(m.sp_===S)on++;const c=clamp(-u*.15,-.4,.4);window.__mi={mx:S.s*d+S.c*c,mz:S.c*d-S.s*c};__frame(1/30,{})}o[kind][0]++;o[kind][1]+=on>8;o[kind][2]+=ov}return JSON.stringify(o)})()`));
  check('the creature goes round an old bridge through the water', K.old[0] > 1 && K.old[1] <= K.old[0] * .2 && K.old[2] >= K.old[0] * .8, `on it ${K.old[1]} of ${K.old[0]}, over ${K.old[2]}`); check('and uses a sound one', K.sound[1] >= K.sound[0] * .8 && K.sound[2] >= K.sound[0] * .8, `on it ${K.sound[1]} of ${K.sound[0]}, over ${K.sound[2]}`);
  check('someone who joins later has the same bridge', r.same, `${r.pk} bytes`); check('and the AI no longer takes it', !r.open && !r.nar);
}
if (on('nat')) {
  const S = nodeSim({seed: 'NAT' + (arg('from') || 1), land: 1, ai: 0, hunters: 3, rand: 4}), E = S.ev; E(DECK); E('RISK.k=0');
  const R = JSON.parse(E(`(()=>{const o={},add=(k,r)=>{(o[k]=o[k]||[]).push(r)},me=G.me;
    const walk=(a,b,I,secs)=>{__on(SPANS[0],1);const L=hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/L,z=(b[1]-a[1])/L;me.pos=[a[0],surf(a[0],a[1],1e4),a[1]];me.yaw=me.look=atan2(x,z);const y0=me.pos[1];let t=0,y=0,wet=0,hi=0;for(;t<secs*30;t++){const al=(me.pos[0]-a[0])*x+(me.pos[2]-a[1])*z,of=(me.pos[0]-a[0])*z-(me.pos[2]-a[1])*x;if(al>L-.3)break;const s=clamp(-of*.8,-.7,.7);__frame(1/30,{mx:x+z*s,mz:z-x*s,...I});if(me.state!='ok')hi++;if(me.wd>.5&&me.wL!=null)wet++}return{ok:t<secs*30?1:0,t:+(t/30).toFixed(1),y:+(me.pos[1]-y0).toFixed(2),wet:+(wet/30).toFixed(1),down:hi?1:0}};
    for(const N of NATS){if(N.k=='dam'){const e=N.hl+1.6;add('dam',walk([N.x-N.s*e,N.z-N.c*e],[N.x+N.s*e,N.z+N.c*e],{},60))}
      if(N.k=='jam')for(const l of N.ls.slice(2,5))add('jam',walk([l.a[0],l.a[2]],[l.b[0],l.b[2]],{stance:1,crouch:1},60));
      if(N.k=='ramp'){add('ramp up',walk([N.l.a[0],N.l.a[2]],[N.l.b[0],N.l.b[2]],{},40));add('ramp down',walk([N.l.b[0],N.l.b[2]],[N.l.a[0],N.l.a[2]],{},40))}
      if(N.k=='rope')add('rope',walk([N.a[0]+.4*(N.b[2]-N.a[2])/N.ln,N.a[2]-.4*(N.b[0]-N.a[0])/N.ln].map(v=>v===v?v:0),[N.b[0],N.b[2]],{},1))}
    for(const l of NLOGS)if(l.creek)add('creek log',walk([l.a[0],l.a[2]],[l.b[0],l.b[2]],{},40));
    const H=hunters().filter(h=>h!==me)[0],sn=NATS.filter(n=>n.k=='snag');let HM=null;{const f=hunterStep;hunterStep=(e,I,dt)=>f(e,e===H&&HM?{...I,mx:HM[0],mz:HM[1]}:I,dt)}const push=(N,n)=>{__on(SPANS[0],1);const d=[sin(N.yaw),cos(N.yaw)],at=(e,s)=>{e.pos=[N.x-d[0]*(N.r+.36)+d[1]*s,0,N.z-d[1]*(N.r+.36)-d[0]*s];e.pos[1]=surf(e.pos[0],e.pos[2],1e4);e.vel=[0,0,0];e.wv=[0,0];e.state='ok';e.ground=true;e.yaw=e.look=N.yaw};at(me,.12);if(n>1)at(H,-.2);let t=0;for(;t<30*8&&N.st!=2;t++){HM=n>1?d:null;if(n>1){if(t%15==0)at(H,-.2)}else H.pos=[N.x+60,0,N.z];const x=N.x-me.pos[0],z=N.z-me.pos[2],l=hypot(x,z);__frame(1/30,{mx:x/l,mz:z/l})}return{st:N.st,t:+(t/30).toFixed(1)}};
    if(sn[0]){o.one=push(sn[0],1);o.two=push(sn[0],2);const l=sn[0].l;o.log=walk([l.a[0],l.a[2]],[l.b[0],l.b[2]],{stance:1,crouch:1},60);o.nar=l.R?rvNarrows(l.R).some(n=>n.key=='l'+l.i):1;o.pk=JSON.stringify(spansPack())}
    return JSON.stringify(o)})()`));
  for (const k of ['dam', 'jam', 'ramp up', 'ramp down', 'creek log']) { const a = R[k] || []; check(k, a.length ? a.filter(r => r.ok && !(k == 'dam' && r.wet > .3)).length >= a.length * (k == 'jam' || k == 'creek log' ? .8 : 1) : k != 'creek log', a.map(r => `${r.ok ? '' : 'NOT OVER '}${r.t}s dy ${r.y}${r.wet ? ' wet ' + r.wet : ''}${r.down ? ' fell' : ''}`).join(' | ') || 'none in this wood') }
  if (R.one) { check('one person cannot push the dead tree over', R.one.st == 0); check('two can', R.two.st == 2, R.two.t + ' s'); check('and it can be crossed', R.log.ok, JSON.stringify(R.log)); check('by the AI too', R.nar); check('and it is in what a new page gets', /\],\[\d/.test(R.pk), R.pk) }
}
if (on('dry')) {
  let n = 0, ways = 0, foot = [0, 0], ai = [0, 0, 0], sec = 0, late = []; for (const seed of arg('dry') ? [arg('dry')] : ['DRY1', 'DRY2']) {
    const S = nodeSim({seed, land: 1, ai: 0, hunters: 3, rand: 4}), E = S.ev; E(DECK); E('RISK.k=0');
    const r = JSON.parse(E(`(()=>{const o={n:GULLIES.length,w:GULLIES.filter(g=>g.ways.length).length,foot:[],ai:[]},me=G.me,h=hunters().find(h=>h!==me);h.ai=mkHumAI(1);let T=null;aiThink=(e,dt)=>{const A=e.ai,I=A.I=A.I||{...IDLE,yaw:e.look};A.stT=(A.stT||0)-dt;A.unst=max(0,(A.unst||0)-dt);A.tk=(A.tk||0)-dt;Object.assign(I,{...IDLE,yaw:I.yaw});if(T){go(e,I,T,0);I.yaw=A.wy??I.yaw}return I};
      for(const m of G.ents)if(m.mon){m.pos=[0,terrainH(0,0),0];m.ai=null}
      const at=(e,p,T)=>{__on(SPANS[0],1);setState(e,'ok');e.life=e.en=100;e.pos=[p[0],surf(p[0],p[1],1e4),p[1]];e.vel=[0,0,0];e.wv=[0,0];e.ground=true;e.bal=e.wb=e.wbv=0;e.yaw=e.look=atan2(T[0]-p[0],T[2]-p[1]);e.rig=new Rig(0)};
      for(const g of GULLIES.slice(0,9)){const i=g.mid,a=g.pts[i-1],b=g.pts[i+1],p=g.pts[i],y=atan2(b[0]-a[0],b[1]-a[1])+PI/2,s=sin(y),c=cos(y);
        for(const d of[1,-1]){const A=[p[0]-s*d*13,p[1]-c*d*13],B=[p[0]+s*d*13,0,p[1]+c*d*13];
          { at(me,A,B);let t=0,lo=0,q0=null,sd=0,sg=1;const y0=me.pos[1];for(;t<30*40;t++){const x=B[0]-me.pos[0],z=B[2]-me.pos[2],l=hypot(x,z);if(l<1.5)break;/* (something in the way, a log, a post: a step to the side, like anyone) */if(t%20==0){if(q0&&hypot(me.pos[0]-q0[0],me.pos[2]-q0[1])<.15&&!(sd>t)){sd=t+45;sg=-sg}q0=[me.pos[0],me.pos[2]]}const k=sd>t?sg:0,n=hypot(1,k*2)*l;__frame(1/30,{mx:(x+z*k*2)/n,mz:(z-x*k*2)/n});lo=min(lo,me.pos[1]-y0)}o.foot.push([t<1200?1:0,t/30])}
          { at(h,A,B);h.ai=mkHumAI(1);T=B;let t=0,on=0,f=0;for(;t<30*60;t++){if(dist2(h.pos,B)<1.6)break;__frame(1/30,{});if(h.kind=='wood')on=1;if(h.state=='down')f=1}o.ai.push([t<1800?1:0,on,f,t/30,g.ways.length,h.pos.map(v=>+v.toFixed(1)),B.map(v=>+v.toFixed(1))]);T=null;h.pos=[0,terrainH(0,3),3] }}}
      return JSON.stringify(o)})()`));
    n += r.n; ways += r.w; for (const f of r.foot) { foot[1]++; foot[0] += f[0] } for (const a of r.ai) { ai[2]++; ai[0] += a[0]; ai[1] += a[1]; sec += a[3]; if (!a[0]) late.push(seed + JSON.stringify(a)) }
  }
  check('dry gullies, nearly all with something across', n > 24 && ways > n * .8, `${ways} of ${n}`); check('down one side and up the other on foot', foot[0] >= foot[1] * .97, `${foot[0]} of ${foot[1]}`);
  check('the AI gets over them', ai[0] >= ai[2] * .97, `${ai[0]} of ${ai[2]}, ${(sec / ai[2]).toFixed(1)} s each ${late.slice(0, 3).join(' ')}`); check('  often by what lies across', ai[1] > ai[2] * .4, `${ai[1]} of ${ai[2]}`);
}
if (on('rope')) {
  const o = [0, 0, 0, 0]; let n = 0, hand = [0, 0]; for (const seed of ['R1', 'R2', 'R3', 'R5', 'T7']) {
    const S = nodeSim({seed, land: 1, ai: 0, hunters: 2, rand: 9}), E = S.ev; E(DECK); E('RISK.k=0');
    const r = JSON.parse(E(`(()=>{const o=[0,0,0,0,0,0,0],me=G.me;for(const N of NATS)if(N.k=='rope'){const Rv=N.R,i=N.i;if(wPress(ROPEB,Rv.D[i],Rv.V[i])<1)continue;o[4]++;for(const off of[.45,-.45,3.5])for(const rev of[0,1]){const A=rev?N.b:N.a,B=rev?N.a:N.b,ux=(B[0]-A[0])/N.ln,uz=(B[2]-A[2])/N.ln;__on(SPANS[0],1);me.pos=[A[0]-ux+Rv.TX[i]*off,0,A[2]-uz+Rv.TZ[i]*off];me.pos[1]=surf(me.pos[0],me.pos[2],1e4);me.wL=null;me.yaw=me.look=atan2(ux,uz);let ok=0;
      const q=[...me.pos],off3=off>1;let n3=0;me.rig=new Rig(0);for(let j=0;j<900;j++){__frame(1/30,{mx:ux,mz:uz});if(!off3&&me.rp){me.rig.update(me,1/30,surf);if(++n3>15){const h=me.rig.w['ha'+(me.rig.rpI?'R':'L')];let d=9;for(let t=0;t<=1;t+=.01)d=min(d,dist(ropePt(N,t),h));if(d>.2)o[5]++;o[6]++}}if(me.state!='ok'||me.wsw)break;if((me.pos[0]-q[0])*ux+(me.pos[2]-q[2])*uz>N.ln+1){ok=1;break}}const w=off>1?2:0;o[w]+=ok;o[w+1]++}}return JSON.stringify(o)})()`));
    for (let i = 0; i < 4; i++) o[i] += r[i]; n += r[4]; hand[0] += r[5]; hand[1] += r[6];
  }
  check('ropes over water too fast to stand in', n > 1, `${n}`); check('with a hand on it you get over', o[0] >= o[1] * .9, `${o[0]} of ${o[1]}`); check('  and the hand is on the rope', hand[0] < hand[1] * .05, `off it ${(100 * hand[0] / hand[1]).toFixed(1)}% of the time`); check('  and without it the river takes you', o[2] <= o[3] * .35, `over ${o[2]} of ${o[3]}`);
  /* AI people coming at it from beside the post: they line up, take hold, and nobody is swept off */
  const a = {n: 0, ok: 0, rope: 0, off: 0};
  for (const seed of ['R1', 'R2', 'R3', 'R5', 'T7']) {
    const E = nodeSim({seed, land: 1, ai: 1, monsters: 0, hunters: 2, rand: 3}).ev;
    E(`{const me=G.me;me.pos=[0,-400,0];me.state='dead';me.out=1;G.items.length=0;globalThis.__GO=null;modeAI=(e,A,I)=>{if(!__GO)return false;A.why='task';go(e,I,__GO,0,1.1);return true}}0`);
    const r = JSON.parse(E(`(()=>{const o=[],h=hunters().find(x=>x.ai);for(const N of NATS.filter(n=>n.k=='rope'))for(const rev of[0,1]){const A=rev?N.b:N.a,B=rev?N.a:N.b,ux=(B[0]-A[0])/N.ln,uz=(B[2]-A[2])/N.ln,Rv=N.R,i=N.i,
        S=[A[0]-ux*7+Rv.TX[i]*5,A[2]-uz*7+Rv.TZ[i]*5],T=[B[0]+ux*9,0,B[2]+uz*9];if(wQ(...S)||wQ(T[0],T[2]))continue;
      setState(h,'ok');h.life=h.en=100;h.pos=[S[0],surf(S[0],S[1],1e4),S[1]];h.vel=[0,0,0];h.wv=[0,0];h.wL=null;h.wsw=0;h.ground=true;for(const k of['wx','dto','goal','nogo','wdg','wtr','wsh','wno','gx'])h.ai[k]=null;h.ai.wok=h.ai.wsok=h.ai.unst=h.ai.wck=0;
      __GO=T;let t=0,pl=0,off=0;for(;t<30*240;t++){__frame(1/30,{});if(h.ai.wx&&h.ai.wx.rope)pl=1;if(h.state!='ok'||h.wsw)off=1;if(dist2(h.pos,T)<2)break}o.push([t<7200?1:0,pl,off])}return JSON.stringify(o)})()`));
    for (const q of r) { a.n++; a.ok += q[0]; a.rope += q[1]; a.off += q[2] }
  }
  check('the AI gets over by the rope', a.ok >= a.n * .95 && a.rope > a.n * .7 && a.off <= a.n * .1, `${a.ok} of ${a.n}, ${a.rope} by the rope, ${a.off} swept off`);
}
if (on('green')) {   /* no ice in a green wood (owner, message 138) */
  const S = nodeSim({seed: 'ICE1', land: 1, ai: 0, hunters: 2, rand: 6}); check('no ice in a green wood', S.ev(`NATS.length>0&&!NATS.some(n=>n.k=='ice')`));
}
if (want.includes('ice')) {   /* by name only, until there is a winter wood to run it in: set ICE.on before the world is made */
  const S = nodeSim({seed: 'ICE1', land: 1, ai: 0, hunters: 2, rand: 6}), E = S.ev; E(DECK); E('RISK.k=0');
  const r = JSON.parse(E(`(()=>{const o={n:0,at:[0,0]},me=G.me,ice=NATS.filter(n=>n.k=='ice');o.n=ice.length;o.pl=ice.map(n=>n.pl.length);const N=ice[0];
    /* over a plate by the bank, then standing in the shallows */
    const p=N.pl.find(p=>{const d=waterAt(p[0],p[1])-terrainH(p[0],p[1]);return d>.15&&d<.6})||N.pl[0];__on(SPANS[0],1);me.pos=[p[0],surf(p[0],p[1],1e4),p[1]];me.vel=[0,0,0];me.ground=true;me.chl=0;me.en=100;
    let t=0;for(;t<30*20;t++){me.pos[0]=p[0];me.pos[2]=p[1];me.state='ok';__frame(1/30,{})}o.broke=p[4];o.chl=me.chl;o.wire=(packEnt(me).xr||[])[10];o.en=me.en;
    /* a page that joins now */ const X=JSON.parse(JSON.stringify(spansPack())),was=N.pl.map(q=>q[4]).join('');for(const q of N.pl)q[4]=0;spansUnpack(X);o.same=N.pl.map(q=>q[4]).join('')==was;
    /* out of it, away from any fire */ __on(SPANS[0],1);const S0=SPANS[0],q=spW(S0,0,S0.hl+5);me.pos=[q[0],surf(q[0],q[1],1e4),q[1]];let c=0;for(;c<30*90&&me.chl>0;c++)__frame(1/30,{});o.dry=c/30;return JSON.stringify(o)})()`));
  check('every wood has cold shallows with ice', r.n > 0 && r.pl.every(n => n > 6), `${r.n}: ${r.pl} plates`); check('ice breaks underfoot', r.broke == 1); check('the cold comes in while you stand in it', r.chl > .2 && r.wire > .2, `${r.chl.toFixed(2)} after 20 s, stamina ${r.en.toFixed(0)}`); check('  and leaves you again', r.dry < 89, `${r.dry.toFixed(0)} s`); check('someone who joins later has the same ice', r.same);
}
if (on('heavy')) {
  const S = nodeSim({seed: 'T1', land: 1, ai: 0, hunters: 3, rand: 9}), E = S.ev; E(DECK); E('RISK.k=0');
  const r = JSON.parse(E(`(()=>{const o={thin:[0,0],thick:[0,0]},m=G.ents.find(e=>e.mon);m.ai={};let I=null;const mm=monMinds,at=aiThink;monMinds=(m,I)=>I;aiThink=(e,dt)=>e.mon?{...IDLE,yaw:e.look,...I}:at(e,dt);
    for(const l of LOGID.slice(0,16)){if(l.half||l.l<7||l.r>=LOG_THIN&&l.r<LOG_SOFT)continue;const k=l.r<LOG_THIN?'thin':'thick';setState(m,'ok');m.anim=null;m.life=900;const ux=sin(l.yaw),uz=cos(l.yaw);l.st_=0;m.pos=[l.a[0]-ux*.5,0,l.a[2]-uz*.5];m.pos[1]=surf(m.pos[0],m.pos[2],1e4);m.vel=[0,0,0];m.ground=true;m.yaw=m.look=l.yaw;m.rig=new Rig(1);
      for(let j=0;j<360&&!l.brk;j++){const w=(m.pos[0]-l.a[0])*ux+(m.pos[2]-l.a[2])*uz,u=(m.pos[0]-l.a[0])*uz-(m.pos[2]-l.a[2])*ux;if(w>l.l)break;const c=clamp(-u*1.2,-.5,.5);I={mx:ux+uz*c,mz:uz-ux*c};__frame(1/30,{})}o[k][1]++;o[k][0]+=l.brk?1:0}
    const X=JSON.stringify(spansPack());o.n=JSON.parse(X)[2].length;monMinds=mm;aiThink=at;
    /* the push: me at the tree, an AI person 14 m off with nothing on their mind; the creature far away */
    m.ai=null;const me=G.me,h=hunters().find(h=>h!==me),N=NATS.filter(n=>n.k=='snag'&&!n.st)[1],s=sin(N.yaw),c=cos(N.yaw);m.pos=[N.x+300,0,N.z];for(const [e,b] of [[me,.9],[h,14]]){setState(e,'ok');e.life=e.en=100;e.pos=[N.x-s*(N.r+b),0,N.z-c*(N.r+b)];e.pos[1]=surf(e.pos[0],e.pos[2],1e4);e.vel=[0,0,0];e.wv=[0,0];e.ground=true;e.yaw=e.look=N.yaw}h.ai=mkHumAI(1);
    let t=0;for(;t<30*40&&N.st!=2;t++){m.pos=[N.x+300,0,N.z];__frame(1/30,{mx:s,mz:c})}o.push=[N.st,t/30,h.psh?1:0];o.X=X;return JSON.stringify(o)})()`));
  const J = nodeSim({seed: 'T1', land: 1, ai: 0, hunters: 3, rand: 9}), same = J.ev(`(()=>{const X=${r.X};spansUnpack(X);return JSON.stringify(spansPack()[2])==JSON.stringify(X[2])&&X[2].every(q=>!RLOGS.includes(LOGID[q[0]])&&NLOGS.filter(l=>l.half).length>=2)})()`);
  check('a thin log breaks under the creature', r.thin[1] > 1 && r.thin[0] >= r.thin[1] * .8, `${r.thin[0]} of ${r.thin[1]}`); check('  a thick one holds', r.thick[1] > 0 && r.thick[0] == 0, `${r.thick[0]} of ${r.thick[1]} broke`);
  check('someone who joins later has the same broken logs', same && r.n > 0, `${r.n}`); check('an AI person comes and helps push a dead tree', r.push[0] == 2, `${r.push[1].toFixed(0)} s`);
}
console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0);
