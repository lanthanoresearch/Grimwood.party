// Every way a night ends has a scene of its own (92a-endings; owner messages 158, 159, 240), in Node, without a browser. For every mode and every
// way it can end, with none to three monsters, and with whoever it is about in the open, in the water, in a house, on a slope and at the
// rim: a scene plays (which one is counted), the camera is never in the ground, a trunk, a wall, the water or anybody, nothing jumps
// within a shot, it lasts as long as it should and the results come, with everybody back where they were. And with a scene that
// throws, the plain sunrise carries on. Usage: node scripts/test-endings.mjs
import {nodeNight} from './lib-node-sim.mjs'; import {spawn} from 'node:child_process'; import {fileURLToPath} from 'node:url'; import {cpus} from 'node:os';
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x != null ? '   (' + x + ')' : '')); if (!c) bad++ };
const CASES = [['night', 'dawn'], ['night', 'people'], ['night', 'monster'], ['night', 'lost'], ['hunt', 'time'], ['hunt', 'people'], ['hunt', 'monster'], ['classic', 'last'], ['classic', 'monster'], ['classic', 'people'], ['reach', 'esc'], ['reach', 'lost'], ['reach', 'monster'], ['obj', 'esc'], ['obj', 'lost'], ['obj', 'people']];
const PLACES = ['open', 'open2', 'water', 'house', 'slope', 'rim'], seen = {}, plain = {}, probs = [];
let n = 0; const WOODS = [['ENDA', 1, 'p'], ['ENDB', 2, 'b'], ['ENDC', 3, 's'], ['ENDD', 0, 'b'], ['ENDE', 1, 'f'], ['ENDF', 1, 's'], ['ENDG', 2, 'f'], ['ENDH', 1, 'b']], one = process.argv[2];   // (how many monsters, and which kind)
/* (each of the woods in a process of its own, side by side) */
if (one == null) {
  const Q = WOODS.map((_, i) => i), L = []; await Promise.all(Array.from({length: Math.max(2, cpus().length)}, async () => { while (Q.length) { const i = Q.shift(); L[i] = await run(i) } }));
  function run(i) { return new Promise(r => { let t = ''; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), i], {stdio: ['ignore', 'pipe', 'inherit']}); c.stdout.on('data', d => t += d); c.on('close', () => r(t)) }) }
  for (const t of L) { const i = t.lastIndexOf('@@'); process.stdout.write(t.slice(0, Math.max(0, i))); if (i < 0) { ok(0, 'one of the woods broke off', t.slice(-300)); continue } const q = JSON.parse(t.slice(i + 2)); n += q.n; bad += q.bad; probs.push(...q.probs); for (const k in q.seen) { (seen[k] ||= [0, 0]); seen[k][0] += q.seen[k][0]; seen[k][1] += q.seen[k][1] } for (const k in q.plain) (plain[k] ||= []).push(...q.plain[k]) }
} else for (const [si, [seed, mon, mk]] of WOODS.entries()) {
  if (si != one) continue;
  const N = nodeNight({role: 'h', seed, pre: `SET.opt.map=${si%5};SET.mk='${mk}';SET.mode='reach';SET.max=6;SET.mon=${mon}`}), E = N.E;
  E(`G.host=1;window.__pt=k=>{const W=WR*.6;for(let i=0;i<4000;i++){const a=i*2.4+${si},r=30+i*.21*(k=='rim'?0:1)+(k=='rim'?WR-24-i%60*.3-30:0),x=cos(a)*r,z=sin(a)*r,h=terrainH(x,z);if(!isFinite(h))continue;const w=waterAt(x,z),st=structAt(x,z);
      if(k=='water'?w!=null&&w-h>.5&&w-h<3:k=='house'?st&&HOUSE[st.t]&&hypot(x-st.x,z-st.z)<2:w==null&&!st&&(k=='slope'?abs(terrainH(x+2,z)-h)>1&&abs(terrainH(x+2,z)-h)<2.2:k=='rim'?rimDist(x,z)>-26&&rimDist(x,z)<-9:(k=='open2'?r>120:1)&&spotOK(x,z)))return [x,surf(x,z,h+1.2),z]}return null};
    window.__end=(mode,won,k)=>{const p=__pt(k);if(!p)return null;const put=(e,q)=>{e.pos=[...q];e.vel=[0,0,0];e.out=0;e.kst=0;e.hng=0;e.seat=null;e.life=80;e.deadT=0;e.how='';e.anim=null;e.rig=new Rig(e.mon?MK_RIG(e):0);e.ground=true;setState(e,'ok')};
      G.phase='play';G.shown=0;G.R=null;G.winner=null;G.setup.mode=mode;G.setup.goals=0;G.setup.len=mode=='reach'||mode=='obj'?0:900;G.t=600;modeStart(G.setup);G.t=600;if(mode=='obj'){/* (the kind that ends with the car, and the kind that ends by air) */const car=k.length%2;for(let i=0;i<60&&!!G.mp.S.some(s=>s.k=='board')!=!!car;i++){G.setup.seed='T'+i;G.mp=modePlan(G.setup)}G.md.st=G.mp.S.length-1}
      G.md.hl=null;const H=hunters(),M=monsters();H.forEach((e,i)=>{const a=i*1.1,r=1.5+i*.7;let q=[p[0]+cos(a)*r,0,p[2]+sin(a)*r];if(i>3)q=__pt('open');q[1]=surf(q[0],q[2],p[1]+1);if(k=='water')q[1]=max(q[1],waterAt(q[0],q[2])-1.2||q[1]);put(e,q)});M.forEach((m,i)=>{const q=[p[0]-2-i*3,0,p[2]+1.5];q[1]=surf(q[0],q[2],p[1]+1);put(m,q);if(m.wing)shrikeSet(m,{air:0,dive:0,perch:0,ld:0});m.fm=0;m.form=0});
      const die=(e,t)=>{e.life=0;e.how=e.mon?'shot':'claw';e.deadAt=t;if(M[0]&&!e.mon)e.lastMon=M[0].id;setState(e,'dead');e.deadT=0;e.deadDir=1};
      if(won=='monster'||won=='lost'&&mode!='reach')H.forEach((e,i)=>die(e,500+i));if(won=='people')M.forEach((e,i)=>die(e,500+i));if(won=='last')H.forEach((e,i)=>i&&die(e,500+i));
      if(won=='esc')H.forEach((e,i)=>{if(i<4){e.out=500+i;G.md.out[e.id]=e.out;e.pos[1]=-400}else if(i==4)die(e,480)});
      for(let i=0;i<70;i++){T0+=1/30;for(const e of G.ents){if(e.state=='dead')e.deadT+=1/30;e.rig.update(e,1/30,surf)}}
      const was=G.ents.map(e=>[...e.pos]);G.winner=won;G.R=result(won);startRise();const o={film:RISE.film?RISE.film.length:0,car:won=='esc'&&G.mp.S.some(s=>s.k=='board'),p:[],t:0,air:0,d:0};let L=null,sh=-2,B=new Map();
      for(let i=0;i<700&&G.phase=='rise';i++){T0+=1/30;for(const e of G.ents)if(e.state!='dead')e.rig.update(e,1/30,surf);const c=riseCam(1/30);if(G.phase!='rise')break;o.t+=1/30;const s=RISE.film?RISE.shot:-1,q=RISE.film&&RISE.film[RISE.shot],c_=c.cam;if(!RISE.film&&o.film){o.p.push('gave up');o.film=0}
        if(![...c_,...c.D,c.fov,c.fade].every(isFinite)){o.p.push('no number');break}if(q&&q.air)o.air=1;const say=t=>{const k=t.replace(/ -?[0-9][0-9.]*/g,'');if(!o.p.some(x=>x.replace(/ -?[0-9][0-9.]*/g,'')==k))o.p.push(t)};
        if(RISE.film&&c.fade>.05){const g=terrainH(c_[0],c_[2]),w=waterAt(c_[0],c_[2]);if(c_[1]<g+.2)say('in the ground');if(w!=null&&c_[1]<w)say('under water');if(!(q&&q.air)){if(sweep(c_,add(c_,[0,.05,0]),.12)<1)say('in something');for(const e of G.ents)if(!e.out){const d=hypot(e.pos[0]-c_[0],e.pos[2]-c_[2]);if(d<(e.mon?2.2:.7)&&abs(e.pos[1]-c_[1])<(e.mon?4:2.2)&&(e.state!='dead'||d<.6))say('in '+(e.mon?'a monster':'somebody'))}}else{treesNear(c_[0],c_[2],t=>{if(hypot(t.x-c_[0],t.z-c_[2])<4&&c_[1]<t.y+t.H)say('in a tree')});if(HV.S)treesNear(HV.S.H.p[0],HV.S.H.p[2],t=>{if(HV.S.H.p[1]-1.7<t.y+t.H)say('the helicopter is in a tree')})}}
        /* (on the way a monster has all four off the ground for a frame or two: a gallop, or a high step up a steep slope, as the rig walks it everywhere) */
        /* the bodies near the lens: none jumps, stands in the ground, over it, or in another (nobody is in the picture in the first moments) */
        if(RISE.film&&q&&!q.air&&!q.L&&!o.car){const near=G.ents.filter(e=>!e.out&&e.pos[1]>-300&&e.rig.w&&e.rig.w.pel&&dist(e.rig.w.pel,c_)<26),N=new Map(),kd=e=>e.mon?'bpsf'[mtypeOf(e)]:e.state;
          for(const e of near){const W=e.rig.w,pl=[...W.pel],b=B.get(e);N.set(e,pl);if(s!=sh||!b||o.t<.5||c.fade<.05)continue;const d=dist(b,pl);if(d>.34)say('the body of '+kd(e)+' jumps '+d.toFixed(2)+' at '+o.t.toFixed(1));
            if(e.state=='dead'||e.state=='crawl'||e.state=='down'||c.fade<.1)continue;const g=k=>surf(W[k][0],W[k][2],e.pos[1]+.6),k_=e.mon?1.42:1,lo=min(W.anL[1]-g('anL'),W.anR[1]-g('anR')),hi=min(lo,...['wrL','wrR'].map(k=>W[k][1]-g(k)-.15)),up=e.wing&&e.wing.air;
            /* (a foot on its way over a fallen log may press a little into the bark) */const log=['anL','anR'].some(k=>{const t=g(k);return surf.kind=='wood'&&t-terrainH(W[k][0],W[k][2])>.1&&W[k][1]-t<-.06});if(lo<(log?-.12:-.06))say(kd(e)+' in the ground '+lo.toFixed(2)+' at '+o.t.toFixed(1));if(hi>(e.mon&&hypot(e.vel[0],e.vel[2])>.3?.9:.34*k_)&&!up)say(kd(e)+' over the ground '+hi.toFixed(2)+' at '+o.t.toFixed(1));if(W.che[1]<g('che')+.2*k_)say(kd(e)+' too low at '+o.t.toFixed(1));
            for(const f of near)if(f!==e){const V=f.rig.w,d2=(a,b)=>hypot(a[0]-b[0],a[2]-b[2]);if(f.state!='dead'){if(f.id>e.id&&d2(W.pel,V.pel)<(e.mon||f.mon?.95/* (two big ones a metre apart, give or take a few cm) */:.42)&&!up)say(kd(e)+' in '+kd(f)+' '+d2(W.pel,V.pel).toFixed(2)+' at '+o.t.toFixed(1))}else if(!up&&!hypot(e.vel[0],e.vel[2]))for(const a of ['anL','anR'])for(const z of ['che','pel','hea'])if(W[a][1]-V[z][1]<.35&&d2(W[a],V[z])<(f.mon?.3:.16))say(kd(e)+' stands in the dead '+kd(f)+' at '+o.t.toFixed(1))}}B=N}
        if(L&&s==sh&&RISE.film){const d=dist(L,c_)-(q&&q.air?21/30:0);if(d>.4)say('it jumps '+d.toFixed(1)+' at '+o.t.toFixed(1)+' '+[L,c_].map(q=>q.map(v=>v.toFixed(1))).join(' > '))}L=[...c_];sh=s}
      o.res=G.phase=='res';o.hv=!!HV.S||!!HV.film;o.back=max(0,...G.ents.map((e,i)=>e.out?0:alive(e)?dist2(e.pos,was[i]):0));o.d=o.t;return o};
    window.MK_RIG=e=>e.rig?e.rig.mon:1;0`);
  for (const [mode, won] of CASES) {
    if (!mon && /people|monster|time/.test(won)) continue;
    /* (every place for one of the woods and mode, two for the rest: a minute in all) */
    for (const k of PLACES.filter((_, i) => (i + si + CASES.findIndex(c => c[0] == mode && c[1] == won)) % 3 == 0)) {
      let r; try { r = JSON.parse(E(`JSON.stringify(__end('${mode}','${won}','${k}'))`)) } catch (x) { probs.push(`${seed} ${mode} ${won} ${k}: ${x.message}`); continue }
      if (!r) continue; n++; const key = won + (r.car ? ' (by car)' : mode == 'obj' && won == 'esc' ? ' (objectives)' : ''); (seen[key] ||= [0, 0]); seen[key][r.film ? 0 : 1]++; if (!r.film) (plain[key] ||= []).push(k + mon);
      if (process.env.V) console.log(seed, mode, won, k, JSON.stringify(r));
      if (r.p.length || !r.res || r.hv || r.back > .6 || Math.abs(r.t - 12.5) > .4) probs.push(`${seed} ${mode} ${won} ${k} x${mon}: ${r.p.join(', ') || (r.res ? r.hv ? 'the helicopter stays' : r.back > .6 ? 'not back in place ' + r.back.toFixed(1) : 'lasted ' + r.t.toFixed(1) : 'no results')}`);
    }
  }
  if (si == 1) {   // a scene that throws, at the start and in the middle; and the public game's shorter one
    const a = JSON.parse(E(`(()=>{const f=FINALES.people;FINALES.people=()=>{throw Error('BOOM')};const a=__end('night','people','open');FINALES.people=R=>{const L=f(R);L[0].cam=(t,u)=>{if(t>3)throw Error('BOOM2');return {cam:[0,99,0],D:[0,-1,0],fov:.5}};return L};const b=__end('night','people','open');FINALES.people=f;G.setup.pub={};const e0=G.setup.pub;const c=__end('hunt','people','open');delete G.setup.pub;return JSON.stringify([a,b,c])})()`));
    ok(a[0].res && !a[0].film && Math.abs(a[0].t - 12.5) < .4, 'a scene that cannot start: the plain sunrise instead, then the results'); ok(a[1].res && a[1].p.includes('gave up') && Math.abs(a[1].t - 12.5) < .4, 'one that breaks in the middle: the plain one carries on'); ok(a[2].res && a[2].t < 8.5, `the public game: shorter (${a[2].t.toFixed(1)} s)`);
  }
}
if (one != null) { process.stdout.write('@@' + JSON.stringify({n, bad, probs, seen, plain})); await new Promise(r => setTimeout(r, 50)); process.exit(0) }
ok(!probs.length, `${n} endings: the camera is always free, nothing jumps, the results come and everybody is back in place`, probs.slice(0, 30).join('\n     ') || undefined);
for (const k in seen) { const [a, b] = seen[k]; ok(a >= (a + b) * .6, `${k}: its own scene ${a} times, the plain sunrise ${b} times`, plain[k] && plain[k].join(' ')) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
