// How the body of someone who left ends up (94c-leave, 41-ragdoll), in numbers, without a browser: people and monsters,
// from standing, walking, running, crouching and from every kind of campfire seat, on the host's page and as another page
// sees it (through the wire). Each must end lying out along the ground, not folded up on its knees or with its head
// propped in the air, be still in a few seconds, and never lie in the fire.
// Usage: node scripts/test-leave-lie.mjs [seed] [tries]
import {bootNode} from './lib-node-game.mjs';
const N = +(process.argv[3] || 14);
const g = await bootNode({role: 'h', seed: +(process.argv[2] || 7), day: true});
const E = s => g.ev(s), J = s => JSON.parse(E(`JSON.stringify(${s})??'null'`));
let fails = 0; const ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (more ? ' :: ' + more : '')); if (!c) fails++ };
E(`Net.tr=()=>{};{const d0=document;globalThis.document=new Proxy(d0,{get:(t,k)=>k=='hidden'?false:d0[k]})}0`);
E(`LB.host=true;LB.solo=false;LB.code='TKAB';LB.key='k';LB.in=1;LB.players=[{id:Net.id,pid:'dme',name:'Me',ap:ME.ap,role:'h'},{id:'p2',pid:'a2',name:'Mara',ap:randAp(),role:'h'},{id:'p3',pid:'a3',name:'Rook',ap:randAp(),role:'m'}];
  SET.mon=1;SET.who='pick';SET.pick=['a3'];SET.fill=false;SET.max=4;SET.mode='classic';SET.len=30;SET.wake=0;SET.opt={...SET.opt,map:1};startNight();Net.room='TKAB';for(let i=0;i<80&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}0`);
/* one body on two pages: the host's own, and the same person after packEnt -> JSON -> unpack on a fresh body. at: a seat [x,y,z,yaw] */
E(`window.trial=(mon,vel,at,crouch)=>{const s=G.me.pos;let X=at&&[at[0]+sin(at[3])*.1,at[1]-.43,at[2]+cos(at[3])*.1];
  while(!X){X=[s[0]+(random()-.5)*90,0,s[2]+(random()-.5)*90];X[1]=surf(X[0],X[2],500);if(X[1]>terrainH(X[0],X[2])+.05||waterAt(X[0],X[2])!=null)X=null}
  const yaw=at?at[3]:random()*TAU,st={id:77,own:'p9',name:'Q',pos:[...X],yaw};
  const mk=()=>{const e=mon?mkMonster({...st,pos:[...X],skin:random()<.5?0:1,life:600,maxLife:600}):mkHunter({...st,pos:[...X],ap:ME.ap,look:yaw});if(at)e.seat=[...at];if(crouch)e.crouch=true;return e};
  const h=mk(),c=mk();c.skin=h.skin;for(const e of [h,c]){e.look=yaw;for(let i=0;i<24;i++){if(vel){e.vel=[sin(yaw)*vel,0,cos(yaw)*vel];e.pos=madd(e.pos,e.vel,.033);e.pos[1]=surf(e.pos[0],e.pos[2],e.pos[1]+.6)}e.rig.update(e,.033,surf)}}
  G.setup.ents.push({id:77,name:'Q'});G.ents.push(h);lvDie(h);G.ents=G.ents.filter(e=>e!==h);G.setup.ents=G.setup.ents.filter(d=>d.id!=77);
  const o=JSON.parse(JSON.stringify(packEnt(h)));G.ents.push(c);unpack(o,1);G.ents=G.ents.filter(e=>e!==c);
  const ang=(a,b,c_)=>{const u=sub(a,b),v=sub(c_,b);return round(acos(clamp(dot(u,v)/(len(u)*len(v)),-1,1))*57.3)};
  const run=e=>{let still=0,pr=null,mx=0;for(let i=0;i<240;i++){e.deadT=(e.deadT||0)+.033;e.rig.update(e,.033,surf);const w=e.rig.w,q=['hea','pel','anL','anR','wrL','wrR'].map(k=>[...w[k]]);if(pr){const v=max(...q.map((p,k)=>dist(p,pr[k])/.033));mx=max(mx,v);if(v>.12)still=(i+1)*.033}pr=q}
    const w=e.rig.w,H=k=>w[k][1]-surf(w[k][0],w[k][2],w[k][1]+.3),F=firesBy(w.pel,5),kn=mul(add(w.knL,w.knR),.5);
    return{hip:ang(w.che,w.pel,kn),kn:min(ang(w.hiL,w.knL,w.anL),ang(w.hiR,w.knR,w.anR)),kn2:max(ang(w.hiL,w.knL,w.anL),ang(w.hiR,w.knR,w.anR)),head:round(H('hea')*100)/100,pel:round(H('pel')*100)/100,still:round(still*10)/10,mx:round(mx*10)/10,
      fire:F.length?round(min(...F.flatMap(f=>['hea','che','pel','knL','knR','anL','anR','wrL','wrR'].map(q=>hypot(w[q][0]-f[0],w[q][2]-f[2]))))*100)/100:9}};
  return[run(h),run(c)]};0`);
const V = +(process.env.V || 0);
/* (a monster now and then comes to rest on its side, a shoulder under its head: one in ten may, never more) */
/* (someone who sank down over the log they sat on hangs over it: hips folded a little more than on flat ground, and one
   leg may lie bent against the log, the other never) */
const PART = process.env.PART;   // PART=run: only the groups whose name has it
const group = (name, n, f, mon, log) => {
  if (PART && !name.includes(PART)) return;
  const R = []; for (let i = 0; i < n; i++) R.push(...J(f(i))); if (V) R.forEach((r, i) => console.log('     ', i % 2 ? 'other' : 'host ', JSON.stringify(r)));
  const lo = k => Math.min(...R.map(r => r[k])), hi = k => Math.max(...R.map(r => r[k])), med = k => R.map(r => r[k]).sort((a, b) => a - b)[R.length >> 1];
  /* people lie open and slack, flat on the ground. Counted body by body: one in ten may come to rest otherwise, as people do (on a
     side with a leg under, hung over the log they sat on, a head against a root), but nobody folded shut or propped upright */
  const odd = R.filter(r => r.hip < (log ? 75 : 105) || r[log ? 'kn2' : 'kn'] < 85 || r.head > .4 || r.pel > .35).length;
  /* (at most one person of a group, seen on two pages: there are spots against a rock where four in ten end up leaning on it,
     in every version so far; docs/work/polish.md) */
  const shut = R.filter(r => r.hip < 50 || r.kn2 < 65 || r.head > .8).length;
  const lies = mon ? hi('head') < .9 && med('head') < .3 && R.filter(r => r.head > .6).length <= R.length / 10 && hi('pel') < .6
    : odd <= R.length / 10 && shut <= 2 && lo('hip') > 45 && hi('head') < 1.1 && hi('pel') < (log ? .9 : .7);
  ok(lies && hi('still') < (mon ? 4.5 : 3.6) && lo('fire') > .6, name + ' (' + R.length + ')',
    (mon ? '' : `${odd} lie oddly; `) + `hips open ${lo('hip')}..${med('hip')} deg, knees ${lo('kn')}..${med('kn')} (the straighter one ${lo('kn2')}), head up to ${hi('head')} m, pelvis ${hi('pel')} m, still by ${hi('still')} s, fastest part ${hi('mx')} m/s` + (lo('fire') < 9 ? `, nearest the fire ${lo('fire')} m` : ''));
};
group('standing', N, () => 'trial(0,0)');
group('walking', N, () => 'trial(0,1.6)');
group('running', N, () => 'trial(0,5)');
group('crouched', N, () => 'trial(0,0,null,1)');
const seats = J(`(()=>{const L=[];for(const r of REGL)if(r.t=='camp')for(const s of [[3.65,.42,1.36,PI],[4.25,.42,1.2,PI]]){const[x,z]=toW(r,s[0],s[2]);L.push([x,r.h+s[1],z,r.yaw+s[3]])}
  for(const p of PLIGHTS)if(p.fire){const s=seatNear([p.x,p.y,p.z],2.2);if(s)L.push(s)}return L})()`);
group(`from a campfire seat, ${seats.length} seats`, Math.max(N * 2, seats.length), i => `trial(0,0,${JSON.stringify(seats[i % seats.length])})`, 0, 1);
group('a monster standing', N, () => 'trial(1,0)', 1);
group('a monster walking', N, () => 'trial(1,3)', 1);
await g.close(); console.log(fails ? fails + ' failed' : 'lie ok'); process.exit(fails || process.exitCode ? 1 : 0);
