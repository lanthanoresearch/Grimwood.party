// How a body lies a few seconds after it was killed (41-ragdoll), in numbers, without a browser: from standing, walking,
// running and crouching, struck from any side or bled out. A dead person may lie on the back, the front or a side with limbs any
// which way, but not folded shut like a book with the face on the shins (one in seven may curl up), nor propped up, and is still after a while.
// Usage: node scripts/test-death-lie.mjs [seed] [tries] (V=1: every body)
import {bootNode} from './lib-node-game.mjs';
const N = +(process.argv[3] || 16), V = +(process.env.V || 0);
const g = await bootNode({role: 'h', seed: +(process.argv[2] || 7), day: true});
const E = s => g.ev(s), J = s => JSON.parse(E(`JSON.stringify(${s})??'null'`));
let fails = 0;
E(`window.trial=(vel,how,crouch,push)=>{const s=G.me.pos;let X;
  while(!X){X=[s[0]+(random()-.5)*90,0,s[2]+(random()-.5)*90];X[1]=surf(X[0],X[2],500);if(X[1]>terrainH(X[0],X[2])+.05||waterAt(X[0],X[2])!=null)X=null}
  const yaw=random()*TAU,e=mkHunter({id:77,own:'p9',name:'Q',pos:[...X],yaw,ap:ME.ap,look:yaw});if(crouch)e.crouch=true;e.look=yaw;
  for(let i=0;i<24;i++){if(vel){e.vel=[sin(yaw)*vel,0,cos(yaw)*vel];e.pos=madd(e.pos,e.vel,.033);e.pos[1]=surf(e.pos[0],e.pos[2],e.pos[1]+.6)}e.rig.update(e,.033,surf)}
  /* as the game does it: a blow (46c hitHum) throws the body its way, blood loss goes through killH alone */
  G.ents.push(e);if(push){const a=random()*TAU,d=[sin(a),0,cos(a)],kn=push-1;e.fallK=[d[0]*(1+kn*1.5),.3,d[2]*(1+kn*1.5)];e.vel=add(mul(d,2+kn*2.5),[0,1+kn,0])}
  e.life=0;killH(e,how);e.deadT=0;G.ents.splice(G.ents.indexOf(e),1);
  const ang=(a,b,c)=>{const u=sub(a,b),v=sub(c,b);return round(acos(clamp(dot(u,v)/(len(u)*len(v)),-1,1))*57.3)};
  let still=0,pr=null;for(let i=0;i<200;i++){e.deadT+=.033;e.rig.update(e,.033,surf);const w=e.rig.w,q=['hea','pel','anL','anR','wrL','wrR'].map(k=>[...w[k]]);if(pr&&max(...q.map((p,k)=>dist(p,pr[k])/.033))>.12)still=(i+1)*.033;pr=q}
  const w=e.rig.w,H=k=>w[k][1]-surf(w[k][0],w[k][2],w[k][1]+.3),kn=mul(add(w.knL,w.knR),.5);
  return{hip:ang(w.che,w.pel,kn),hs:round(min(dist(w.hea,w.anL),dist(w.hea,w.anR),dist(w.hea,w.knL),dist(w.hea,w.knR))*100)/100,head:round(H('hea')*100)/100,pel:round(H('pel')*100)/100,still:round(still*10)/10}};0`);
for (const [name, ...a] of [['clawed standing', 0, 'claw', 0, 1.3], ['clawed walking', 1.6, 'claw', 0, 1.5], ['clawed running', 5, 'claw', 0, 1.5], ['hit hard', 0, 'claw', 0, 2], ['clawed crouching', 0, 'claw', 1, 1.3], ['bled out standing', 0, 'bled', 0, 0], ['bled out running', 4, 'bled', 0, 0]]) {
  const R = []; for (let i = 0; i < N; i++) R.push(J(`trial(${a.map(x => JSON.stringify(x)).join()})`)); if (V) R.forEach(r => console.log('     ', JSON.stringify(r)));
  const so = k => R.map(r => r[k]).sort((x, y) => x - y), shut = R.filter(r => r.hip < 60 || r.hs < .28).length, half = R.filter(r => r.hip < 85).length;
  const ok = shut <= R.length / 7 && half <= R.length / 5 && so('head').at(-1) < .55 && so('still').at(-1) < 5; if (!ok) fails++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + ` (${R.length}) :: folded shut ${shut}, half folded ${half}; hips ${so('hip')[0]}..${so('hip')[R.length >> 1]} deg, head to legs from ${so('hs')[0]} m, head up to ${so('head').at(-1)} m, pelvis ${so('pel').at(-1)} m, still by ${so('still').at(-1)} s`);
}
console.log(fails ? fails + ' failed' : 'deaths lie ok'); process.exit(fails ? 1 : 0);
