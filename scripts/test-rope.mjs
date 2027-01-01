// The helicopter's rope and box are physical, and never wild (owner messages 415, 416; 54h heliSway, 54k heliTouch). The whole game in Node, about a minute.
//   node scripts/test-rope.mjs   (shared set-up with test-pieces.mjs)
import {nodeNight} from './lib-node-sim.mjs';
const ONLY = ['x'], t00 = Date.now();
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
/* n people, the first is the player (nobody at the keys); the others stand still unless ai */
const night = (goals, seed, o = {}) => {
  const S = nodeNight({role: 'h', seed: 'PC' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed * 91})};SET.fill=true;SET.max=${(o.n || 3) + (o.mon ?? 1)};SET.mon=${o.mon ?? 1};SET.mode='obj';SET.wake=0;SET.goals=${goals};SET.mk='b';Object.assign(SET.opt,{hard:1,lives:1,map:${o.map ?? 1},sea:${o.sea || 0}${o.nb != null ? ',nb:' + o.nb : ''}})`});
  S.J = s => JSON.parse(S.E(`JSON.stringify(${s})`));
  S.E(`{let s=${seed}*7919+1;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}paused=false;G.howNext=0;globalThis.__I={};globalThis.__said=[];{const f=say;say=(t,s)=>{__said.push(t);f(t,s)}}readInput=e=>({...IDLE,yaw:e.look,pitch:0,...__I});globalThis.H=k=>hunters()[k];
    if(!${o.ai ? 1 : 0}){for(const e of G.ents)e.ai=null;for(const m of monsters()){m.pos=[0,0,-420];m.pos[1]=terrainH(0,-420)}hunters().forEach((h,i)=>{if(i)h.own='p'+i})}
    globalThis.__step=(secs,stop)=>{const end=G.t+secs;while(G.t<end&&!G.winner&&!(stop&&stop())){T0+=.05;const me=G.me;simStep(.05,me&&!me.ai?{[me.id]:readInput(me)}:{});for(const v of G.ev)if(v.type=='mode')try{modeFx(v)}catch(x){globalThis.__err=x.stack}globalThis.__evs?.push(...G.ev);G.ev.length=0;for(const e of G.ents)if(e.state!='ok'&&!e.out&&!e.frozen||monsters().some(m=>alive(m)&&m!==e&&dist2(m.pos,e.pos)<20))e.rig.update(e,.05,surf)}return G.t};
    /* somebody right at p, looking at it */
    globalThis.put=(e,p,R=1)=>{let q=null;for(let r=R;r<1.8&&!q;r+=.25)for(let k=0;k<16&&!q;k++){const a=k*.393,x=p[0]+sin(a)*r,z=p[2]+cos(a)*r,y=surf(x,z,p[1]+.6);if(abs(y-p[1])<1.3&&waterAt(x,z)==null)q=[x,y,z]}e.pos=q||[...p];e.vel=[0,0,0];e.state='ok';e.life=100;e.act=e.use=null;e.usedE=0;e.look=e.yaw=atan2(p[0]-e.pos[0],p[2]-e.pos[2])};
    globalThis.doIt=(e,i,sm)=>{const S=pcS();put(e,sm?S.T[i].sg:S.T[i].p);const q=interact(e);if(!q||q.a!='mode'||q.i!==i||!!q.sm!=!!sm)return q&&q.s||'nothing';doUse(e,q);return ''};
    /* the helicopter's box stands at drop-off k; somebody puts in what they have */
    globalThis.boxAt=k=>{const s=heliSite(pcAir().T[k]);G.md.hl={dp:1,k:'hover',t:G.t-9,T:60,i:k,i0:-1,rm:0,lv:[0,0,0,0,0],up:[],ab:[],q:[],n:0,rs:G.t-8,r:0,sn:0,a:[s.f[0],s.f[2]],va:[0,0],b:[s.f[0],s.f[2]],vb:[0,0],yb:0,last:G.t}};
    globalThis.give=(e,k=0)=>{boxAt(k);put(e,pcBox().p);const q=interact(e);if(!q||!q.bx)return q&&q.s||'nothing';doUse(e,q);return ''};0`);
  return S;
};
const S = night(5, 1, {n: 3}), {E, J} = S;
E(`give0=i=>{pcGot(i,H(0))};give0(0);give0(2);give0(3);boxAt(1);G.md.hl.a=G.md.hl.b=heliOver(G.md.hl);{const B=pcBox();put(H(0),[B.p[0],terrainH(B.p[0],B.p[2]),B.p[2]],.7)};globalThis.foot=()=>pcTin().bot;globalThis.hl=()=>G.md.hl;0`.replace('give0=', 'globalThis.give0='));
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* struck by v at the end: how it goes, a hundredth of a second at a time */
const run = (v, n = 1, gap = 0) => J(`(()=>{const h=hl(),t0=G.t,f0=foot(),o=[];h.kk=null;let k=0;for(let i=0;i<1600;i++){const t=t0+i*.01;G.t=t;if(k<${n}&&t>=t0+k*${gap}){heliKick(${v},1);k++}const f=pcTin(t).bot,B=pcBox();o.push([f[0]-f0[0],f[1]-f0[1],f[2]-f0[2],heliStill(h,t)?1:0,B.b,pcWhy(H(0),B)])}G.t=t0;h.kk=null;return o})()`);
const look = o => { let far = 0, up = 0, v = 0, acc = 0, lo = 9, still = 0; for (let i = 0; i < o.length; i++) { far = Math.max(far, Math.hypot(o[i][0], o[i][2])); up = Math.max(up, o[i][1]); lo = Math.min(lo, o[i][4]); if (i) v = Math.max(v, d3(o[i], o[i - 1]) * 100); if (!o[i][3]) still = i / 100 } return {far, up, v, lo, still, end: d3(o[o.length - 1], [0, 0, 0])} };
const say = r => `${r.far.toFixed(1)} m aside, ${r.up.toFixed(1)} m up, at most ${r.v.toFixed(1)} m/s, still after ${r.still.toFixed(1)} s`;
for (const [nm, v] of [['a deer', '[4,0,2]'], ['a monster that runs into it', '[7,0,-3]'], ['its blow', '[0,0,11]'], ['the Shrike at full speed', '[24,-6,9]']]) { const r = look(run(v)); ok(r.far > .5 && r.far < 4.5 && r.up < 5.4 && r.v < 13 && r.lo > -.02 && r.end < 1.1 && r.still < 8, `${nm}: ${say(r)}`); if (nm[0] == 'i') ok(r.up > 1.9, '  yanked up over their heads') }
{ const r = look(run('[24,0,9]', 40, .3)); ok(r.far < 4.5 && r.up < 4.8 && r.v < 20 && r.lo > -.02, `struck again and again for twelve seconds: never further (${say(r)})`) }
{ const r = look(run('[1e5,0,-1e5]')); ok(r.far < 4.5 && r.up < 4.8 && r.v < 20, `an impossible blow: no further either (${say(r)})`) }
/* somebody has the prompt; a monster strikes: no prompt until the box stands again, and what they were putting in is not lost */
ok(E('(interact(H(0))||{}).bx') == 1, 'the canister hangs there: ' + E('interact(H(0)).s'));
E(`__I={use:1};__step(.5);globalThis.__u=!!H(0).use;0`); ok(E('__u'), 'pieces are being put in');
E(`{const m=monsters()[0],f=foot();m.pos=[f[0]-1.6,f[1],f[2]-1];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.yaw=m.look=atan2(f[0]-m.pos[0],f[2]-m.pos[2]);m.anim={n:'claw',t:.3,len:.7,v:0,arm:0,dir:1,tg:null,rt:0,hits:[]};heliTouch(hl(),.05)}0`);
ok(E('(hl().kk||[]).length') == 1 && E('monsters()[0].anim.rk') == 1, 'a monster strikes at it: it swings'); E(`{const m=monsters()[0];m.anim=null;m.pos=[0,terrainH(0,-420),-420]}__step(.3);heliFrame();T0+=.3;heliFrame();0`);
ok(/swinging|high/.test(E('pcWhy(H(0),pcBox())'))&&E('!interact(H(0))?.bx&&pcIn()==0&&pcLoad(H(0)).length==3'), 'out of reach: nothing can be put in, all pieces are still there', E('foot()[1]-terrainH(foot()[0],foot()[2])'));
{ const w = J(`(()=>{const h=hl(),t0=G.t,o={},k=h.kk;h.kk=null;heliKick([0,0,11],1);for(let i=0;i<700;i++){G.t=t0+i*.01;const e=H(0),B=pcBox(),p=e.pos;e.pos=[B.p[0]+.7,terrainH(B.p[0]+.7,B.p[2]),B.p[2]];const y=(pcWhy(e,B).match(/fast|low|ground|high/)||['opens'])[0];o[y]=(o[y]||0)+1;if(!!interact(e)?.bx!=(y=='opens'))o.bad=1;e.pos=p}G.t=t0;h.kk=k;return o})()`);
  ok(w.fast > 20 && w.opens > 100 && !w.bad, 'in the seven seconds after a blow, for who goes along with it: ' + JSON.stringify(w)); }
{ const w = J(`(()=>{const e=H(0),h=hl(),k=h.kk,B={p:[e.pos[0]+.6,0,e.pos[2]],v:.1};return[.2,.39,.41,1,1.7,1.8,2.5].map(b=>{B.b=b;B.p[1]=e.pos[1]+b*(b>1?sizeOf(e):1);return pcWhy(e,B)?0:1}).join('')})()`); ok(w == '0011100', 'by height: too close to the ground, kneeling, standing, out of reach: ' + w) }
{ const w = J(`(()=>{const h=hl(),t0=G.t,k=h.kk,o=[];h.kk=null;for(let i=0;i<1200;i++){G.t=t0+i*.1;const B=pcBox();o.push([B.b,B.v,pcWhy(H(1),B)?0:1])}G.t=t0;h.kk=k;return o})()`), b = w.map(x => x[0]); ok(Math.min(...b) < .7 && Math.max(...b) > 1.3 && Math.max(...w.map(x => x[1])) < .5 && w.filter(x => x[2]).length > 1080, `left alone it drifts between ${Math.min(...b).toFixed(2)} and ${Math.max(...b).toFixed(2)} m over the ground: on a knee or standing, open to them ${(w.filter(x => x[2]).length / 12).toFixed(0)} % of the time`) }
const t = E('G.t'); E(`__I={use:1};__step(14,()=>{const e=H(0),B=pcBox();if(B&&!e.use){e.pos=[B.p[0]+.7,terrainH(B.p[0]+.7,B.p[2]),B.p[2]]}return pcIn()>0})`); ok(E('pcIn()') == 3, `down again, and they go in: ${(E('G.t') - t).toFixed(1)} s later. ${J('__said').slice(-2).join(' / ')}`); ok(J('__said').some(s => /canister (is|hangs)/.test(s)), 'they were told to wait');
/* run into, by a monster, a deer, and brushed by people */
const meet = (who) => J(`(()=>{const h=hl();h.kk=null;h.rs=G.t-8;h.r=0;h.k='hover';const f=foot();${who};heliTouch(h,.05);const k=(h.kk||[])[0]||null;h.kk=null;return k&&hypot(k[1],k[2])})()`);
ok(meet(`const m=monsters()[0];m.anim=null;m.pos=[f[0]+.2,terrainH(f[0],f[2]),f[2]];m.vel=[6,0,0]`) > 2, 'a monster that runs through it'); ok(!meet(`const m=monsters()[0];m.pos=[f[0]+2.5,terrainH(f[0],f[2]),f[2]];m.vel=[6,0,0]`), 'not one that passes two and a half metres off'); E('monsters()[0].pos=[0,0,-420];monsters()[0].vel=[0,0,0];0');
ok(meet(`wilFresh();WIL.g[0]={an:[{k:'deer',o:{x:f[0]+.1,z:f[2],yaw:PI/2,v:9}}]}`) > 1, 'a deer that bolts through it'); E('WIL.g=[];0');
{ const v = meet(`const e=H(1);e.pos=[f[0]+.1,terrainH(f[0],f[2]),f[2]];e.vel=[5,0,0]`); ok(v > .05 && v < .6, `somebody who brushes past: a small nudge (${v && v.toFixed(2)})`); E('H(1).pos=[40,0,40];H(1).vel=[0,0,0];0') }
/* a guest's page works out the same from what it is told */
{ E(`hl().kk=null;heliKick([9,0,4],1);0`); const w = J('heliWire(hl())'); ok(d3(J('heliRope(G.t+1.3).foot'), J(`heliRope(G.t+1.3,heliTold(${JSON.stringify(w)})).foot`)) < .02, 'every page sees it swing the same way') }
/* the escape: somebody on the rope. a light blow swings them, a hard one near them throws them off; nobody jumps */
E(`G.md.hl.kk=null;globalThis.up=(q)=>{const h=hl(),e=H(1),f=heliPlace(h.i).f;h.dp=0;h.kk=null;h.rs=G.t-20;h.up=[[e.id,G.t-q,f[0]+1,f[2]]];e.state='ok';e.life=100;e.fl=0;heliPut(e,heliRise(h.up[0],G.t));return e.pos[1]-f[1]};0`);
{ const o = J(`(()=>{const h=hl(),t0=G.t,L=[];up(0);for(let i=0;i<1000;i++){const t=t0+i*.01;G.t=t;if(i==350||i==520)heliKick([10,0,5],.8);L.push(heliRise(h.up[0],t).p)}G.t=t0;h.kk=null;return L})()`); let v = 0, far = 0; for (let i = 1; i < o.length; i++) { v = Math.max(v, d3(o[i], o[i - 1]) * 100); far = Math.max(far, Math.hypot(o[i][0] - o[0][0], o[i][2] - o[0][2])) } ok(v < 9 && far < 7, `they swing with it, without a jump: at most ${v.toFixed(1)} m/s, ${far.toFixed(1)} m`) }
for (const [nm, v, off] of [['a light blow: they hold on', '[3,0,1]', 0], ['a hard one beside them: they fall', '[11,0,5]', 1]]) { const r = J(`(()=>{const y=up(5),e=H(1),h=hl();heliJerk(h,monsters()[0],e.pos,${v});return{y,up:!!heliUp(e),vel:e.vel}})()`); ok(r.y > 1 && r.up == !off, `${nm} (${r.y.toFixed(1)} m up)`) }
{ const r = J(`(()=>{const h=hl(),e=H(2);h.up=[];h.kk=null;h.rs=G.t-20;h.last=G.t;h.dp=0;const f=heliPlace(h.i).f;e.pos=[f[0]+1.2,f[1],f[2]];e.fl=0;h.ab=[];heliKick([11,0,0],1);const o=[];for(let i=0;i<220;i++){G.t+=.05;e.pos=[f[0]+1.2,f[1],f[2]];e.state='ok';if(!h.up.length)heliHover(h,heliStage());o.push(h.up.length)}return o.indexOf(1)*.05})()`); ok(r > 3 && r < 9, `nobody takes hold of it while it swings: after ${r.toFixed(1)} s`) }
ok(!E('globalThis.__err'), 'no errors ' + (E('globalThis.__err') || '')); console.log(`${((Date.now() - t00) / 1000).toFixed(0)} s; ` + (bad ? bad + ' FAILED' : 'ALL GOOD')); process.exit(bad ? 1 : 0);
