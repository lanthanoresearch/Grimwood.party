// The search helicopter (54h-heli, 54j-heli-ride; owner messages 159, 227, 230, 383), in Node, without a browser:
// - over several woods and lands: there is one place with flares, dry and open; it is there from early on, goes round it, comes down over
//   it and flies off over the forest between; it never comes near a tree, a building or the ground, never jumps, and there is only one;
// - it takes only whom it sees: not under a roof, in the dark beside the flares or under a thick crown; with a light a little way off, yes;
// - whoever waits at any of the flares, alone and from any moment on, is found in good time: a night can always be won;
// - it waits while it sees more coming, takes four at a time, flies far out and goes down behind the world before it is gone, and comes back;
// - nobody is out before they have been drawn up, 6 to 10 seconds each; without a leg and lying too; AI people wait and get out by themselves;
// - what hunts them can still get whoever waits or hangs low; whoever is hit falls, and nobody high up can be reached;
// - another page and the next host work out the same place for it and for everybody on the rope; nobody can be watched up there.
// Usage: node scripts/test-heli.mjs
import {nodeSim} from './lib-node-sim.mjs';
import {Worker, isMainThread, workerData, parentPort} from 'node:worker_threads'; import {fileURLToPath} from 'node:url';
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x != null ? '   (' + x + ')' : '')); if (!c) bad++ };
const night = (seed, land, o = {}) => { const S = nodeSim({seed, land, ai: 0, rand: 5, ...o}); S.ev(`G.setup.mode='reach';G.setup.flares=${o.far || 1};modeStart(G.setup);window.__at=(i,n=99)=>{const f=heliSite(curStage().T[i]).f;hunters().filter(h=>!h.out).slice(0,n).forEach((h,j)=>{const a=j*1.2;h.pos=[f[0]+cos(a)*2.2,0,f[2]+sin(a)*2.2];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.ai=null})};
  /* it comes to place i and finds whoever is there, without the search before it */
  window.__come=i=>{if(!G.md.hl)heliStep(.01);const h=G.md.hl;Object.assign(h,{k:'hover',i,i0:-1,t:G.t-2,T:9,rs:0,r:0,go:0,yb:.3,sn:0,up:[],ab:[]})};0`); return S };
const only = isMainThread ? null : workerData.part;
const part = async (n, f) => { if (only == n) await f() };

/* ---------- where it flies ---------- */
const flight = (seed, land, far) => {
  const S = night(seed, land, {far});
  const p = S.json(`curStage().T.map(t=>{const s=heliSite(t);return {p:t.p,dry:waterAt(s.f[0],s.f[2])==null&&!structAt(s.f[0],s.f[2]),h:s.y-s.f[1],d:dist2(t.p,s.f)}})`);
  ok(p.length == 1 && p.every(q => q.dry && q.d < 5), `${seed}: one place with flares, dry, it hovers ${p.map(q => Math.round(q.h)).join(', ')} m up`);
  /* 25 minutes of it; in the second half somebody is seen there now and then and it flies off with them (they stay: only the flight is looked at) */
  const r = S.json(`(()=>{const o={blade:99,tree:99,gnd:99,v:0,a:0,k:{},turn:0,lk:{},first:0,gap:0,gone:[],in:0};let L=null,Lv=null,last=0;const me=hunters()[0];escape=()=>{};
    for(let i=0;i<15000;i++){G.t+=.1;const j=i>7500&&floor(G.t/130)%2?floor(G.t/130)%curStage().T.length:-1,f=j>=0&&heliSite(curStage().T[j]).f;me.state='ok';me.pos=f?[f[0]+2,f[1],f[2]]:[0,terrainH(0,0),0];heliStep(.1);const h=G.md.hl,H=heliAt(G.t);o.k[h.k]=(o.k[h.k]||0)+1;
      if(h.k=='look'||h.k=='hover'){if(!o.first)o.first=G.t;o.lk[h.i]=1;if(i<7500)o.gap=max(o.gap,G.t-(last||G.t));last=G.t}
      if(!H){if(L&&G.t>9){let d=1e9;for(let a=0;a<6.28;a+=.05)d=min(d,hypot(L.p[0]-cos(a)*WR,L.p[2]-sin(a)*WR));o.gone.push([d,L.p[1]])}L=null;continue}
      const lo=H.p[1]+HC.hull[1];if(rimDist(H.p[0],H.p[2])<0){o.in++;o.gnd=min(o.gnd,lo-surf(H.p[0],H.p[2],1e3));const near=[];solids(H.p[0],H.p[2],16,c=>{for(const t of c.trees){const d=hypot(t.x-H.p[0],t.z-H.p[2]);if(d<15)near.push(t);if(d<11.2)o.tree=min(o.tree,lo-t.y-t.H)}});
        /* every blade, tilted as it is: the rim of the main rotor, the tail rotor, the nose and the skids */
        const B=[HC.tail.slice(0,3).map((v,j)=>v-(j?HC.tail[3]:0)),[0,HC.hull[1],2.9],[0,0,HC.hull[3]]];for(let a=0;a<6.2;a+=.52)B.push([cos(a)*HC.rotor,HC.mast,sin(a)*HC.rotor]);if(near.length)for(const b of B){const q=heliW(H,b);for(const t of near)if(hypot(t.x-q[0],t.z-q[2])<1.2+t.H*.1)o.blade=min(o.blade,q[1]-t.y-t.H)}}
      if(L){const v=dist(L.p,H.p)/.1;if(rimDist(H.p[0],H.p[2])<0)o.v=max(o.v,v);o.turn=max(o.turn,abs(wrapA(H.yaw-L.yaw))/.1);if(Lv!=null)o.a=max(o.a,abs(v-Lv)/.1);Lv=v}else Lv=null;L=H}
    return o})()`);
  ok(r.tree > .3 && r.gnd > 8, `${seed}: always clear of the trees (${r.tree.toFixed(1)} m) and the ground (${r.gnd.toFixed(1)} m)`);
  ok(r.blade > 1, `${seed}: no blade, tail or skid ever near a crown (${r.blade > 90 ? 'none that close' : r.blade.toFixed(1) + ' m over the nearest'})`);
  ok(r.v < 112 && r.a < 95 && r.turn < 3.2, `${seed}: it never jumps: at most ${r.v.toFixed(0)} m/s, changing by ${r.a.toFixed(0)} m/s2, turning ${r.turn.toFixed(1)} rad/s`);
  ok(r.first < 75 && Object.keys(r.lk).length >= p.length && r.gap < 150, `${seed}: over the flares after ${r.first.toFixed(0)} s, and over them again and again, away for ${r.gap.toFixed(0)} s at most`, JSON.stringify(r.k));
  ok(r.gone.length > 0 && r.gone.every(q => q[0] > 1100 && q[1] < -200), `${seed}: with somebody aboard it is gone only ${Math.round(Math.min(...r.gone.map(q => q[0])))} m from the nearest edge of the world and ${-Math.round(Math.max(...r.gone.map(q => q[1])))} m below it`);
};
await part(0, () => { flight('HELA', 0, 1); flight('HELB', 1, 2); flight('HELE', 4, 1) });
await part(1, () => { flight('HELC', 2, 3); flight('HELD', 3, 2) });

/* ---------- can one alone always win? They come to any of the flares at any moment and stand there ---------- */
await part(2, () => {
  const W = []; let lost = 0;
  for (const [seed, land, far] of [['HWA', 0, 1], ['HWB', 1, 2], ['HWC', 2, 4], ['HWD', 3, 3], ['HWE', 4, 2]]) { const S = night(seed, land, {far}), n = S.json('curStage().T.length');
    for (let i = 0; i < n; i++) for (let k = 0; k < 18; k++) { const w = S.json(`(()=>{const me=hunters()[0];me.out=0;G.md.out={};G.md.hl=null;G.t=${k * 500};setState(me,'ok');me.life=100;me.lt=me.fh=null;me.pos=[0,terrainH(0,0),0];const from=G.t+${100 + k * 61 + i * 23};me.left=1/* (not to be found in the woods before that: 410) */;while(G.t<from){G.t+=.1;heliStep(.1)}me.left=0;const f=heliSite(curStage().T[${i}]).f;me.pos=[f[0]+3,f[1],f[2]+1];while(G.t<from+400&&!G.md.hl.up.length){G.t+=.1;heliStep(.1)}return G.t-from})()`); W.push(w); if (w > 399) lost++ } }
  W.sort((a, b) => a - b); ok(!lost && W[W.length - 1] < 170, `one person alone at any of the flares, ${W.length} times: on the rope after ${W[W.length >> 1].toFixed(0)} s as a rule, ${W[0].toFixed(0)} at the least and ${W[W.length - 1].toFixed(0)} at the most`);
  ok(W[W.length >> 1] > 25, 'and as a rule not at once'); });

/* ---------- whom it sees ---------- */
await part(3, () => {
  const S = night('HELP', 1, {hunters: 2, far: 1}); S.ev(`__come(0);window.__e=hunters()[1];hunters()[0].pos=[0,terrainH(0,0),0];
    window.__see=(x,z,o={})=>{const e=__e;e.pos=[x,terrainH(x,z),z];e.lt=o.lt?{k:'torch',lit:1,fuel:99}:null;e.fh=null;setState(e,'ok');const a=heliAim;if(!o.beam)heliAim=()=>[1e4,0,0];const u=wxUnder;if(o.roof)wxUnder=()=>true;const v=heliSees(heliAt(G.t),G.md.hl,e);heliAim=a;wxUnder=u;return v};
    /* open ground 24 m off, and a place under a living tree there */window.__f=heliSite(curStage().T[0]).f;window.__open=window.__thick=null;for(let i=0;i<900;i++){const a=i*2.4,r=18+i%19,x=__f[0]+cos(a)*r,z=__f[2]+sin(a)*r;if(!spotOK(x,z))continue;const v=__see(x,z,{lt:1});if(v&&!__open)__open=[x,z];if(!v&&!__thick)__thick=[x,z]}0`);
  const r = S.json(`{at:__see(__f[0]+2,__f[2]),roof:__see(__f[0]+2,__f[2],{roof:1}),open:!!__open,light:__see(...__open,{lt:1}),dark:__see(...__open),thick:__thick?__see(...__thick,{lt:1}):null}`);
  ok(r.at && !r.roof, 'it sees whoever stands at the flares, but not under a roof'); ok(r.open && r.light && !r.dark, 'a little way off in the open: with a light, not in the dark', JSON.stringify(r)); ok(r.thick !== true, 'not through the crown of a living tree', r.thick == null ? 'none there' : undefined);
  /* seen beside the flares: it takes them from there */
  const b = S.json(`(()=>{const e=__e;__see(...__open,{lt:1});e.ai=null;e.out=0;const p=[...e.pos];__come(0);for(let i=0;i<1500&&!e.out;i++){e.life=100;if(!heliUp(e)){e.lt=e.lt||{k:'torch',lit:1,fuel:99};if(!e.lt.lit)e.lt.lit=1}__frame(1/30,{});if(heliUp(e)&&!window.__v){G.me=e;const v=heliView(.03);window.__v=!!v&&[...v.cam,...v.D].every(isFinite)&&v.cam[1]>terrainH(v.cam[0],v.cam[2])}if(heliUp(e)&&!window.__b)window.__b=[G.md.hl.i,dist2(heliPlace(G.md.hl.i).f,p),dist2(heliPlace(G.md.hl.i).f,__f)]}return {out:!!e.out,b:window.__b,v:!!window.__v}})()`);
  ok(b.v, 'and there too you see yourself being drawn up'); ok(b.out && b.b && b.b[0] == 9 && b.b[1] < 9, `it takes them from beside the flares too (${b.b && b.b[2].toFixed(0)} m from there)`, JSON.stringify(b));
});

/* ---------- picked up ---------- */
await part(3, () => {
  const S = night('HELP', 1, {hunters: 5, far: 1}); S.ev('__at(0);__come(0);window.__lim=hunters()[3];for(const h of hunters())h.own="p"+h.id;__lim.limb[2]=0;setState(__lim,"crawl");0');   // (one of them has lost a leg)
  const r = S.json(`(()=>{const o={out:[],up:0,late:0,k:[],spec:1};let was='',t0={};for(let i=0;i<9000&&!G.winner;i++){for(const e of hunters())if(!e.out){e.life=100;e.gore=0;e.wound=e.wound.map(()=>0)}__frame(1/30,{});const h=G.md.hl;if(h.k!=was){o.k.push([h.k,r1(G.t)]);was=h.k}
      for(const x of h.up){t0[x[0]]??=x[1];const e=G.ents.find(e=>e.id==x[0]);if(e.out)o.late=1;if(heliRise(x,G.t).u>.5&&specList().includes(e)&&e!==G.me)o.spec=0}o.up=max(o.up,h.up.length);
      for(const e of hunters())if(e.out&&!o.out.some(q=>q[0]==e.id)){o.out.push([e.id,r1(G.t),r1(G.t-t0[e.id]),h.i]);if(!t0[e.id])o.late=1}}
    o.w=G.winner;o.t=r1(G.t);return o})()`), t = r.out.map(q => q[1]);
  ok(r.out.length == 5 && r.w == 'esc' && !r.late, 'all five get out, each by the rope: the night ends as an escape', JSON.stringify(r.out));
  ok(r.out.every(q => q[2] >= 6 && q[2] <= 10), 'every one of them is drawn up in 6 to 10 seconds', r.out.map(q => q[2]).join(', '));
  ok(t[3] - t[0] < 25 && t[4] - t[3] > 60 && t[4] - t[3] < 240, `four together (${(t[3] - t[0]).toFixed(0)} s), the fifth waits until it is back (${(t[4] - t[3]).toFixed(0)} s later)`);
  ok(r.up > 1, 'several hang on the rope at once', r.up); ok(r.spec == 1, 'whoever is half way up can no longer be watched');
});
/* ---------- in at the door, whoever it is, to each of the four places ---------- */
await part(5, () => {
  const S = night('HELP', 1, {hunters: 4, far: 1}); S.ev('__come(0);0');
  const L = S.json(`(()=>{const C=HC.cab,all=[];for(const [nm,tall,limb] of [['average',1],['tall',1.17],['small',.83],['no left leg',1,[1,1,0,1]],['no right leg',1,[1,1,1,0]],['no left arm',1,[0,1,1,1]],['no right arm',1,[1,0,1,1]]])for(let n=0;n<4;n++){
    const e=hunters()[0],hl=G.md.hl,f=heliSite(curStage().T[0]).f;e.ap={...(e.ap||{})};e.ap.h=hOfTall(tall,e.ap);e.limb=limb||[1,1,1,1];e.back={k:'shotgun',id:9};e.tool=e.lt=e.fh=null;refreshHold(e);setState(e,'ok');e.rig=new Rig(0);const x=[e.id,G.t,f[0]+2,f[2]+1];hl.ab=[901,902,903].slice(0,n);hl.up=[x];
    const m={nm,n,skid:9,head:-9,foot:9,v:0,sill:9,bar:9,end:0,wall:0};let P0=null,r=null;const dt=1/60;for(let i=0;i<700;i++){G.t+=dt;hl.t=G.t-20;hl.rs=G.t-18;const q=heliRise(x,G.t);if(q.q>=q.T)break;r=q;heliPut(e,r);e.rig.update(e,dt,surf);if(r.g<1)continue;
      const H=heliAt(G.t),W=e.rig.w,P={};for(const k of ['pel','che','hea','knL','knR','anL','anR','baL','baR','elL','elR','haL','haR'])P[k]=m3v(m3t(H.R),sub(W[k],H.p));
      if(P0)for(const k in P)m.v=max(m.v,dist(P[k],P0[k])/dt);P0=P;const legs=['L','R'].filter((_,i)=>e.limb[2+i]),hands=['L','R'].filter((_,i)=>e.limb[i]);
      for(const k in P)if(P[k][0]>1.1&&P[k][1]>HC.hull[1]-.1&&P[k][1]<C.step[1]+.3){const d=hypot(max(0,P[k][0]-HC.hull[0]),max(0,P[k][1]-C.step[1]));if(d<m.skid){m.skid=d;m.at=k+' '+r.s.toFixed(2)+' '+P[k].map(v=>v.toFixed(2))}}
      if(r.in>0){const t=P.hea[1]+.17*tall,X=P.hea[0];if(X<1.32)m.head=max(m.head,t-(X>1.05?C.door[2]:C.roof));for(const k of legs)for(const j of ['an','ba'])if(P[j+k][0]<1.08)m.foot=min(m.foot,P[j+k][1]-C.floor);
        if(r.s>.5&&r.s<.9)for(const k of legs)m.sill=min(m.sill,hypot(P['an'+k][0]-C.sill+.06,P['an'+k][1]-C.floor-.095*tall));if(r.s>.76&&r.s<.95)for(const k of hands)m.bar=min(m.bar,hypot(P['ha'+k][0]-1.345,P['ha'+k][2]-1.245));
        for(const k in P)if(P[k][0]<-1.15||P[k][2]<-1.34||P[k][2]>1.46||P[k][0]<1.1&&(P[k][2]<C.door[0]-.7||0))m.wall=1}}
    m.end=hypot(P0.pel[0]-C.sx,P0.pel[2]-C.z[n],P0.pel[1]-C.seat-.105*tall);m.T=r.T;all.push(m);G.t+=3}return all})()`);
  const w = (k, f = Math.max) => f(...L.map(m => m[k])), who = (k, f) => L.filter(m => f(m[k])).map(m => m.nm + ' ' + m.n).join(', ') || undefined;
  ok(L.length == 28 && w('skid', Math.min) > .1, `on the rope everybody comes up clear of the skid and the step (${w('skid', Math.min).toFixed(2)} m)`, who('skid', v => v < .1) && L.filter(m => m.skid < .1).map(m => m.nm + ' ' + m.at).join('; '));
  ok(w('sill') < .05 && L.filter(m => m.nm != 'no left arm').every(m => m.bar < .09), 'a foot on the sill and a hand round the bar beside the door', `${(w('sill') * 100).toFixed(1)} cm` + L.filter(m => m.bar > .09 && m.nm != 'no left arm').map(m => ' ' + m.nm + m.bar.toFixed(2)).join(''));
  ok(w('head') < .05 && w('foot', Math.min) > -.05 && !w('wall'), `no head through the roof (${(-w('head') * 100).toFixed(0)} cm), no foot through the floor (${(w('foot', Math.min) * 100).toFixed(0)} cm), nobody through a wall`, who('head', v => v > .05));
  ok(w('v') < 15, `nothing of them jumps (${w('v').toFixed(1)} m/s at the most)`, who('v', v => v >= 15)); ok(w('end') < .03 && w('T') <= 10, `and each sits in a place of their own on the bench when the time is up (${(w('end') * 100).toFixed(1)} cm, ${w('T').toFixed(1)} s)`);
  /* seen there while it flies off, and in the woods for nobody */
  const r = S.json(`(()=>{const H_=hunters(),h=G.md.hl;H_.forEach((e,i)=>{e.out=5;e.back=null;e.limb=[1,1,1,1];e.rig=new Rig(0)});Object.assign(h,{up:[],ab:H_.map(e=>e.id)});heliAway(h);const o={d:9,off:0,home:1};for(let i=0;i<90;i++){G.t+=1/30;CAMV.pos=add(heliAt(G.t).p,[9,0,3]);heliHome();o.home=min(o.home,+H_.every(e=>e.pos[1]==-400||!i));heliFrame();for(const e of H_)e.rig.update(e,1/30,surf);const H=heliAt(G.t),P=H_.map(e=>m3v(m3t(H.R),sub(e.rig.w.pel,H.p)));P.forEach((p,i)=>{o.off=max(o.off,hypot(p[0]-HC.cab.sx,p[2]-HC.cab.z[i]));P.forEach((q,j)=>{if(j>i)o.d=min(o.d,dist(p,q))})})}heliHome();return o})()`);
  ok(r.off < .03 && r.d > .5 && r.home, `four aboard are seen in their places as it flies off (${r.d.toFixed(2)} m apart), and are not in the woods for anything else`, JSON.stringify(r));
});
/* it sees another one coming: it waits, and takes both */
await part(4, () => { const S = night('HELQ', 1, {hunters: 2, far: 1}); S.ev(`__at(0,1);__come(0);{const f=heliSite(curStage().T[0]).f,h=hunters()[1];h.ai=null;for(let a=0;a<6.3;a+=.3){const x=f[0]+cos(a)*52,z=f[2]+sin(a)*52;if(spotOK(x,z)&&sweep([x,terrainH(x,z)+1,z],[f[0],f[1]+1,f[2]],.4)>.97){h.pos=[x,terrainH(x,z),z];break}}}0`);
  const r = S.json(`(()=>{const h=hunters()[1],f=heliSite(curStage().T[0]).f,o={};for(let i=0;i<1800&&!G.winner;i++){if(!heliUp(h)&&!h.out&&dist2(h.pos,f)>3){const u=norm([f[0]-h.pos[0],0,f[2]-h.pos[2]]);h.pos=madd(h.pos,u,2.6/30);h.pos[1]=surf(h.pos[0],h.pos[2],h.pos[1]+1)}__frame(1/30,{});if(G.me.out&&!o.a)o.a=r1(G.t);if(h.out&&!o.b)o.b=r1(G.t);if(G.md.hl.k=='fly'&&!o.f)o.f=r1(G.t)}o.w=G.winner;return o})()`);
  ok(r.a && r.b && (!r.f || r.f > r.b) && r.b - r.a > 3, 'one more is on the way as the first is drawn up: it waits and takes both', JSON.stringify(r)) });
/* nobody there any more: it does not wait for ever, and nobody is taken who does not stand there */
await part(4, () => { const S = night('HELR', 1, {hunters: 2, far: 1}); S.ev('__at(0);__come(0);0'); S.ev(`for(let i=0;i<400&&!G.md.hl.rs;i++)__frame(1/30,{});for(const h of hunters())h.pos=[h.pos[0]+120,h.pos[1],h.pos[2]];0`); const t = S.json('G.t'), k = S.json('!!G.md.hl.rs'); S.ev(`for(let i=0;i<1500&&G.md.hl.k=='hover';i++)__frame(1/30,{});0`); const d = S.json('G.t') - t; ok(k && d > 4 && d < 25 && S.json('hunters().every(h=>!h.out)'), `they have gone again: it leaves after ${d.toFixed(0)} s with nobody`) });
/* AI people by themselves, with nothing after them: they go there, wait, and get out */
await part(5, () => { const S = nodeSim({seed: 'HAI', land: 1, ai: 1, rand: 3, hunters: 4, monsters: 1}); S.ev(`G.setup.mode='reach';G.setup.flares=1;modeStart(G.setup);for(const m of monsters()){m.ai=null;m.pos=[-900,terrainH(-900,0),0]}G.me.ai=mkHumAI(G.me.id);0`);
  const r = S.json(`(()=>{const at={};for(let i=0;i<8400&&!G.winner;i++){for(const e of hunters())e.life=100;__frame(1/20,{});for(const e of hunters())if(!at[e.id]&&heliFlares(e.pos)[1]<12&&!e.out)at[e.id]=r1(G.t)}return {at,out:G.md.out,w:G.winner,t:r1(G.t)}})()`);
  ok(r.w == 'esc' && Object.keys(r.out).length == 4, 'four AI people find the flares, wait there and all get out', JSON.stringify(r)) });

/* ---------- hit on the rope ---------- */
await part(4, () => {
  const S = night('HELS', 1, {hunters: 2, far: 1}); S.ev('__at(0);__come(0);0'); S.ev(`for(let i=0;i<5000&&!(G.md.hl&&G.md.hl.up.length);i++)__frame(1/30,{});window.__x=G.md.hl.up[0];window.__e=G.ents.find(e=>e.id==__x[0]);0`);
  S.ev('for(let i=0;i<9;i++)__frame(1/30,{});0'); ok(S.json('hunters().some(e=>e.fr<=5)'), 'the noise tells what hunts them where they wait');
  /* the creature under the rope strikes at them again and again: which heights can it reach? */
  const at = h => S.json(`(()=>{const e=__e,m=monsters()[0],f=heliSite(curStage().T[0]).f,o=e.life;e.life=100;let hit=0;const x=G.md.hl.up.find(q=>q[0]==e.id)||(G.md.hl.up.push([e.id,G.t,f[0]+1,f[2]]),G.md.hl.up[G.md.hl.up.length-1]);setState(e,'ok');e.fl=0;
    /* (the moment they are at that height) */let q=0;while(q<12&&heliRise(x,x[1]+q).p[1]-f[1]<${h})q+=.02;const T=q;m.ai=null;setState(m,'ok');m.anim=null;m.cd=0;for(let i=0;i<45&&!hit;i++){x[1]=G.t-T;G.md.hl.t=G.t-20;G.md.hl.rs=G.t-18;G.md.hl.r=0;m.pos=[f[0]-1.5,f[1],f[2]];m.yaw=m.look=PI/2;m.vel=[0,0,0];simStep(1/30,{[m.id]:{...IDLE,yaw:PI/2,pitch:.4,atk:i%25==0?1:0}});for(const e of G.ents)e.rig.update(e,1/30,surf);if(e.life<99||e.state!='ok'||!heliUp(e))hit=1}if(hit)simStep(1/30,{});
    return {hit,s:e.state,on:!!heliUp(e),hng:e.hng||0}})()`);
  const lo = at(.4), hi = at(7); ok(lo.hit && !lo.on, 'somebody hanging low is hit, and is off the rope', JSON.stringify(lo));
  S.ev(`{const h=hunters()[1];__x=null;__e=h;0}`); const h2 = at(7); ok(!h2.hit && h2.on, 'seven metres up nothing reaches them', JSON.stringify(h2));
  S.ev(`{const e=__e;e.fl=1;const y=e.pos[1];__frame(1/30,{});window.__y=[y,e.hng,e.ground];for(let i=0;i<60;i++)__frame(1/30,{});window.__y.push(e.pos[1])}0`); const y = S.json('__y'); ok(y[1] == 0 && y[3] < y[0] - 4, 'knocked off up there they fall to the ground', JSON.stringify(y));
});
/* ---------- another page, and the next host ---------- */
await part(4, () => {
  const S = night('HELT', 1, {hunters: 3, far: 1}); S.ev('__at(0);__come(0);0'); S.ev(`for(let i=0;i<5000&&!(G.md.hl&&G.md.hl.up.length>1);i++)__frame(1/30,{});0`);
  const r = S.json(`(()=>{const w=JSON.parse(JSON.stringify(modeWire())),h=heliTold(w.hl),t=G.t,o=[];for(let k=0;k<20;k++){const a=heliAt(t+k*.1),b=heliPose(t+k*.1,h);o.push(dist(a.p,b.p));for(const x of G.md.hl.up){const y=h.up.find(q=>q[0]==x[0]);o.push(dist(heliRise(x,t+k*.1).p,heliRise(y,t+k*.1,h).p))}}
    /* the next host has only what was sent */const keep=G.md;G.md={};modeApply(w);const n=G.md.hl.up.length;for(let i=0;i<900&&hunters().some(e=>!e.out)&&!G.winner;i++)__frame(1/30,{});return {far:Math.max(...o),n,size:JSON.stringify(w.hl).length,out:hunters().filter(e=>e.out).length,w:G.winner}})()`);
  ok(r.far < .02, `a guest sees it and those on the rope where the host does (${(r.far * 1000).toFixed(1)} mm apart, ${r.size} bytes)`); ok(r.n == 2 && r.out == 3 && r.w == 'esc', 'the host leaves in the middle: the next one draws them all up', JSON.stringify(r));
  ok(S.json(`(()=>{const o=G.md;G.md={};modeApply({...modeWire(),st:0,d:{}});const h={k:'look',t:G.t,T:9,i:2,i0:1,rm:1,lv:[1,2,3],up:[],ab:[],q:[[2,G.t,G.t]],n:0,rs:0,r:0,a:heliFar(1),va:[0,0],b:[90,90],vb:[1,1],w:1,a0:1};G.md.hl=h;for(const e of hunters())e.out=0;G.winner=null;for(let i=0;i<900;i++){G.t+=.1;heliStep(.1);const H=heliAt(G.t);if(H&&!H.p.every(isFinite))return false}G.md=o;return true})()`), 'a night kept from when there were three places goes on with the one');
  ok(S.json(`[null,{},{k:1},{k:'fly'},'x'].every(h=>!heliTold(h))&&modeApply({st:0,hl:'x'})===undefined&&G.md.hl===null`), 'a broken message leaves no broken helicopter');
});
/* ---------- the clock runs out while somebody hangs there ---------- */
await part(4, () => { const S = night('HELU', 1, {hunters: 1, far: 1}); S.ev(`__at(0);__come(0);0`); S.ev(`for(let i=0;i<5000&&!(G.md.hl&&G.md.hl.up.length);i++)__frame(1/30,{});G.inf=false;G.len=G.t+1;for(let i=0;i<600&&!G.winner;i++)__frame(1/30,{});0`); ok(S.json('G.winner') == 'esc', 'the time is up while the last one is on the rope: they still get out') });
/* ---------- before the flares (owner messages 500, 502): somebody alone wanders in the woods, with a light and without. It is rare that it comes over them at all; once it does, the chance is good ---------- */
const TALLY = []; for (const [n_, seed, land] of [[6, 'HWB', 1], [7, 'HWD', 3], [8, 'HWA', 0]]) await part(n_, () => {
  const S = night(seed, land, {far: 1, hunters: 1}), o = {1: [], 0: []}; let tree = 99; S.ev(`{const f=heliSees;heliSees=(H,h,e)=>{const v=f(H,h,e);if(v)window.__sn=1;return v}}0`);
  for (let n = 0; n < 24; n++) for (const l of [1, 0]) { const r = S.json(`(()=>{const me=hunters()[0];me.out=0;G.md.out={};G.md.hl=null;G.t=${n * 900 + 50};setState(me,'ok');me.life=100;me.fh=null;me.lt=${l ? "{k:'torch',lit:1,fuel:999}" : 'null'};me.hsn=0;const f=heliSite(curStage().T[0]).f;
    let x,z,i=${n * 37};do{i++;const a=i*2.4,r=60+(i*67)%430;x=cos(a)*r;z=sin(a)*r}while(!spotOK(x,z)||hypot(x-f[0],z-f[2])<120);let yaw=i,tree=99;window.__sn=0;const from=G.t;me.pos=[x,0,z];
    while(G.t<from+400&&!G.md.hl?.up.length){G.t+=.1;const h=G.md.hl,near=h&&h.i==9&&(h.go||h.k=='hover')?heliPlace(9).f:null;if(near){const d=hypot(near[0]-me.pos[0],near[2]-me.pos[2]);if(d>1)me.pos=[me.pos[0]+(near[0]-me.pos[0])/d*.3,0,me.pos[2]+(near[2]-me.pos[2])/d*.3];
        const H=heliAt(G.t);if(H)solids(H.p[0],H.p[2],13,c=>{for(const t of c.trees)if(hypot(t.x-H.p[0],t.z-H.p[2])<11)tree=min(tree,H.p[1]+HC.hull[1]-t.y-t.H)})}
      else{if(random()<.01)yaw+=random()*2-1;me.pos=[me.pos[0]+sin(yaw)*.15,0,me.pos[2]+cos(yaw)*.15];if(hypot(me.pos[0],me.pos[2])>480)yaw=atan2(-me.pos[0],-me.pos[2])}me.pos[1]=terrainH(me.pos[0],me.pos[2]);heliStep(.1)}
    return [G.t-from,window.__sn,tree]})()`); o[l].push(r); tree = Math.min(tree, r[2]) }
  const A = [...o[1], ...o[0]], up = L => L.filter(r => r[0] < 400).length, sn = A.filter(r => r[1]);
  TALLY.push(...[1, 0].map(l => `${up(o[l])} of ${o[l].length}`), `${up(sn)} of ${sn.length}`);
  ok(up(o[1]) <= 12, `${seed}: with a light in the woods it is no sure thing (${TALLY[0]} in 400 s; in the dark ${TALLY[1]})`); ok(up(o[0]) <= 6, `${seed}: in the dark it is rare`);
  ok(sn.length < 4 || up(sn) >= sn.length * .5, `${seed}: whoever comes under it with a light, or into its light, has a good chance (${TALLY[2]})`); ok(tree > .3, `${seed}: and coming down for them it keeps clear of the trees`, tree.toFixed(1) + ' m');
});
/* the parts side by side */
if (!isMainThread) parentPort.postMessage(bad);
else {
  const run = i => new Promise(r => { let t = '', b = 1; const w = new Worker(fileURLToPath(import.meta.url), {workerData: {part: i}, stdout: true}); w.stdout.on('data', d => t += d); w.on('message', m => { b = m }); w.on('error', x => { t += 'FAIL ' + (x.stack || x) + '\n' }); w.on('exit', () => setTimeout(() => { process.stdout.write(t); bad += b; r() }, 50)) });
  const L = process.argv[2] ? process.argv[2].split(',').map(Number) : [2, 0, 3, 1, 4, 5, 6, 7, 8]; await Promise.all([0, 1, 2, 3].map(async () => { while (L.length) await run(L.shift()) }));
  console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
}
