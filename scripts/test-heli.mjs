// The rescue helicopter (54h-heli, 54j-heli-ride; owner messages 159, 227, 230), in Node, without a browser:
// - over several woods and lands: the flare places are dry, open and apart; on its way about, coming in, hovering and leaving it never comes
//   near a tree, a building or the ground, never jumps, and there is only ever one;
// - it comes when somebody waits (never at once), first come first served, takes four at a time, leaves, and comes back for the rest;
// - nobody is out before they have hung on the rope and been drawn up, 6 to 10 seconds each; without a leg and lying too;
// - what hunts them can still get whoever waits or hangs low; whoever is hit falls, and nobody high up can be reached;
// - another page and the next host work out the same place for it and for everybody on the rope; nobody can be watched up there.
// Usage: node scripts/test-heli.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x != null ? '   (' + x + ')' : '')); if (!c) bad++ };
const night = (seed, land, o = {}) => { const S = nodeSim({seed, land, ai: 0, rand: 5, ...o}); S.ev(`G.setup.mode='reach';G.setup.flares=${o.far || 1};modeStart(G.setup);window.__at=(i,n=99)=>{const f=heliSite(curStage().T[i]).f;hunters().filter(h=>!h.out).slice(0,n).forEach((h,j)=>{const a=j*1.2;h.pos=[f[0]+cos(a)*2.2,0,f[2]+sin(a)*2.2];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.ai=null})};0`); return S };

/* ---------- where it flies ---------- */
for (const [seed, land, far] of [['HELA', 0, 1], ['HELB', 1, 2], ['HELC', 2, 3], ['HELD', 3, 2], ['HELE', 4, 1]]) {
  const S = night(seed, land, {far});
  const p = S.json(`curStage().T.map(t=>{const s=heliSite(t);return {p:t.p,dry:waterAt(s.f[0],s.f[2])==null&&!structAt(s.f[0],s.f[2]),h:s.y-s.f[1],d:dist2(t.p,s.f)}})`);
  let near = 1e9; p.forEach((a, i) => p.forEach((b, j) => { if (j > i) near = Math.min(near, Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2])) }));
  ok(p.length >= 2 && p.every(q => q.dry && q.d < 5) && near > 100, `${seed}: ${p.length} places, dry, ${Math.round(near)} m or more apart, it hovers ${p.map(q => Math.round(q.h)).join(', ')} m up`);
  /* 12 minutes of flying about, with somebody waiting now and then (they never get on: only the flight is looked at) */
  const r = S.json(`(()=>{const o={tree:99,gnd:99,v:0,a:0,k:{},turn:0,seen:0};let L=null,Lv=null;const w0=heliWho,who=hunters()[0];heliWho=i=>(floor(G.t/70)%3==1&&i==floor(G.t/70)%2)?[who]:[];const c0=heliHover;heliHover=(h)=>{if(h.r){if(G.t-h.r>3.1)heliAway(h)}else if(G.t-h.t>12)heliSet(h,{t:h.t,r:G.t})};
    for(let i=0;i<7200;i++){G.t+=.1;heliStep(.1);const h=G.md.hl,H=heliAt(G.t);o.k[h.k]=(o.k[h.k]||0)+1;if(!H){L=null;continue}
      const lo=H.p[1]-1.75;if(rimDist(H.p[0],H.p[2])<0){o.seen++;o.gnd=min(o.gnd,lo-surf(H.p[0],H.p[2],1e3));solids(H.p[0],H.p[2],10,c=>{for(const t of c.trees)if(hypot(t.x-H.p[0],t.z-H.p[2])<7)o.tree=min(o.tree,lo-t.y-t.H)})}
      if(L){const v=dist(L.p,H.p)/.1;o.v=max(o.v,v);o.turn=max(o.turn,abs(wrapA(H.yaw-L.yaw))/.1);if(Lv!=null)o.a=max(o.a,abs(v-Lv)/.1);Lv=v}else Lv=null;L=H}
    heliWho=w0;heliHover=c0;return o})()`);
  ok(r.tree > .3 && r.gnd > 8, `${seed}: always clear of the trees (${r.tree.toFixed(1)} m) and the ground (${r.gnd.toFixed(1)} m)`);
  ok(r.v < 95 && r.a < 90 && r.turn < 3.2, `${seed}: it never jumps: at most ${r.v.toFixed(0)} m/s, changing by ${r.a.toFixed(0)} m/s2, turning ${r.turn.toFixed(1)} rad/s`);
  ok(['off', 'fly', 'look', 'hover'].every(k => r.k[k] > 20), `${seed}: away, on its way, looking about, hovering: ${JSON.stringify(r.k)}`);
}

/* ---------- picked up ---------- */
{
  const S = night('HELP', 1, {hunters: 5, far: 1}); S.ev('__at(0);window.__lim=hunters()[3];for(const h of hunters())h.own="p"+h.id;__lim.limb[2]=0;setState(__lim,"crawl");0');   // (one of them has lost a leg)
  const r = S.json(`(()=>{const o={out:[],up:0,hov:0,n:0,late:0,back:0,k:[],spec:1,rise:[]};let was='',t0={};for(let i=0;i<8000&&!G.winner;i++){for(const e of hunters())if(!e.out){e.life=100;e.gore=0;e.wound=e.wound.map(()=>0)}__frame(1/30,{});const h=G.md.hl;if(h.k!=was){o.k.push([h.k,r1(G.t)]);was=h.k}
      for(const x of h.up){t0[x[0]]??=x[1];const e=G.ents.find(e=>e.id==x[0]);if(e.out)o.late=1;if(heliRise(x,G.t).u>.5&&specList().includes(e)&&e!==G.me)o.spec=0}o.up=max(o.up,h.up.length);
      for(const e of hunters())if(e.out&&!o.out.some(q=>q[0]==e.id)){o.out.push([e.id,r1(G.t),r1(G.t-t0[e.id]),h.i]);if(!t0[e.id])o.late=1}}
    o.w=G.winner;o.t=r1(G.t);return o})()`);
  const first = r.k.find(q => q[0] == 'hover'), t = r.out.map(q => q[1]);
  ok(first && first[1] > 24 && first[1] < 75, `it is there after ${first && first[1]} s, not at once`);
  ok(r.out.length == 5 && r.w == 'esc' && !r.late, 'all five get out, each by the rope: the night ends as an escape', JSON.stringify(r.out));
  ok(r.out.every(q => q[2] >= 6 && q[2] <= 10), 'every one of them is drawn up in 6 to 10 seconds', r.out.map(q => q[2]).join(', '));
  ok(t[3] - t[0] < 25 && t[4] - t[3] > 40, `four together (${(t[3] - t[0]).toFixed(0)} s), the fifth waits until it is back (${(t[4] - t[3]).toFixed(0)} s later)`);
  ok(r.up > 1, 'several hang on the rope at once', r.up); ok(r.spec == 1, 'whoever is half way up can no longer be watched');
}
/* two places: first come, first served, and with room left it goes straight on to the others */
{
  const S = night('HELQ', 1, {hunters: 3, far: 1}); S.ev(`__at(0);{const f=heliSite(curStage().T[1]).f,h=hunters()[2];h.pos=[f[0]+40,terrainH(f[0]+40,f[2]),f[2]]}0`);
  S.step(300); S.ev(`{const f=heliSite(curStage().T[1]).f,h=hunters()[2];h.pos=[f[0]+2,f[1],f[2]]}0`);
  const r = S.json(`(()=>{const L=[],k=[];let w='';for(let i=0;i<8000&&!G.winner;i++){__frame(1/30,{});const h=G.md.hl,q=h.k+h.i;if(q!=w){k.push(q);w=q}for(const e of hunters())if(e.out&&!L.some(q=>q[0]==e.id))L.push([e.id,h.i])}return {L,k,w:G.winner}})()`);
  ok(r.L.length == 3 && r.L[0][1] == 0 && r.L[2][1] == 1 && r.w == 'esc', 'two at one place, one at another: the first place first, then the other', JSON.stringify(r));
  ok(!r.k.slice(r.k.indexOf('hover0')).includes('off-1'), 'and it goes there without flying off first'); }
/* nobody there any more: it does not wait for ever, and nobody is taken who does not stand there */
{ const S = night('HELR', 1, {hunters: 2, far: 1}); S.ev('__at(0);0'); S.ev(`for(let i=0;i<4000&&G.md.hl?.k!='hover'||i<5;i++)__frame(1/30,{});for(const h of hunters())h.pos=[h.pos[0]+120,h.pos[1],h.pos[2]];0`); const t = S.json('G.t'); S.ev(`for(let i=0;i<1500&&G.md.hl.k=='hover';i++)__frame(1/30,{});0`); const d = S.json('G.t') - t; ok(d > 5 && d < 25 && S.json('hunters().every(h=>!h.out)'), `the place is empty: it leaves after ${d.toFixed(0)} s with nobody`) }

/* ---------- hit on the rope ---------- */
{
  const S = night('HELS', 1, {hunters: 2, far: 1}); S.ev('__at(0);0'); S.ev(`for(let i=0;i<5000&&!(G.md.hl&&G.md.hl.up.length);i++)__frame(1/30,{});window.__x=G.md.hl.up[0];window.__e=G.ents.find(e=>e.id==__x[0]);0`);
  ok(S.json('__e.fr<=5'), 'the noise tells what hunts them where they wait');
  /* the creature under the rope strikes at them again and again: which heights can it reach? */
  const at = h => S.json(`(()=>{const e=__e,m=monsters()[0],f=heliSite(curStage().T[0]).f,o=e.life;e.life=100;let hit=0;const x=G.md.hl.up.find(q=>q[0]==e.id)||(G.md.hl.up.push([e.id,G.t,f[0]+1,f[2]]),G.md.hl.up[G.md.hl.up.length-1]);setState(e,'ok');e.fl=0;
    /* (the moment they are at that height) */let q=0;while(q<12&&heliRise(x,x[1]+q).p[1]-f[1]<${h})q+=.02;const T=q;m.ai=null;setState(m,'ok');m.anim=null;m.cd=0;for(let i=0;i<45&&!hit;i++){x[1]=G.t-T;G.md.hl.t=G.t-20;G.md.hl.r=0;m.pos=[f[0]-1.5,f[1],f[2]];m.yaw=m.look=PI/2;m.vel=[0,0,0];simStep(1/30,{[m.id]:{...IDLE,yaw:PI/2,pitch:.4,atk:i%25==0?1:0}});for(const e of G.ents)e.rig.update(e,1/30,surf);if(e.life<99||e.state!='ok'||!heliUp(e))hit=1}if(hit)simStep(1/30,{});
    return {hit,s:e.state,on:!!heliUp(e),hng:e.hng||0}})()`);
  const lo = at(.4), hi = at(7); ok(lo.hit && !lo.on, 'somebody hanging low is hit, and is off the rope', JSON.stringify(lo));
  S.ev(`{const h=hunters()[1];__x=null;__e=h;0}`); const h2 = at(7); ok(!h2.hit && h2.on, 'seven metres up nothing reaches them', JSON.stringify(h2));
  S.ev(`{const e=__e;e.fl=1;const y=e.pos[1];__frame(1/30,{});window.__y=[y,e.hng,e.ground];for(let i=0;i<60;i++)__frame(1/30,{});window.__y.push(e.pos[1])}0`); const y = S.json('__y'); ok(y[1] == 0 && y[3] < y[0] - 4, 'knocked off up there they fall to the ground', JSON.stringify(y));
}
/* ---------- another page, and the next host ---------- */
{
  const S = night('HELT', 1, {hunters: 3, far: 1}); S.ev('__at(0);0'); S.ev(`for(let i=0;i<5000&&!(G.md.hl&&G.md.hl.up.length>1);i++)__frame(1/30,{});0`);
  const r = S.json(`(()=>{const w=JSON.parse(JSON.stringify(modeWire())),h=heliTold(w.hl),t=G.t,o=[];for(let k=0;k<20;k++){const a=heliAt(t+k*.1),b=heliPose(t+k*.1,h);o.push(dist(a.p,b.p));for(const x of G.md.hl.up){const y=h.up.find(q=>q[0]==x[0]);o.push(dist(heliRise(x,t+k*.1).p,heliRise(y,t+k*.1,h).p))}}
    /* the next host has only what was sent */const keep=G.md;G.md={};modeApply(w);const n=G.md.hl.up.length;for(let i=0;i<900&&hunters().some(e=>!e.out)&&!G.winner;i++)__frame(1/30,{});return {far:Math.max(...o),n,size:JSON.stringify(w.hl).length,out:hunters().filter(e=>e.out).length,w:G.winner}})()`);
  ok(r.far < .02, `a guest sees it and those on the rope where the host does (${(r.far * 1000).toFixed(1)} mm apart, ${r.size} bytes)`); ok(r.n == 2 && r.out == 3 && r.w == 'esc', 'the host leaves in the middle: the next one draws them all up', JSON.stringify(r));
  ok(S.json(`[null,{},{k:1},{k:'fly'},'x'].every(h=>!heliTold(h))&&modeApply({st:0,hl:'x'})===undefined&&G.md.hl===null`), 'a broken message leaves no broken helicopter');
}
/* ---------- the clock runs out while somebody hangs there ---------- */
{ const S = night('HELU', 1, {hunters: 1, far: 1}); S.ev(`__at(0);0`); S.ev(`for(let i=0;i<5000&&!(G.md.hl&&G.md.hl.up.length);i++)__frame(1/30,{});G.inf=false;G.len=G.t+1;for(let i=0;i<600&&!G.winner;i++)__frame(1/30,{});0`); ok(S.json('G.winner') == 'esc', 'the time is up while the last one is on the rope: they still get out') }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
