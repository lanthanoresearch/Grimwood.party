// Each of the four monsters comes its own way when the AI plays it (owner message 401; docs/work/mon-ai.md; 50e, 53h, 53f). Small scenes in Node:
// the Shrike flies through the tallest wood without running into it and falls on nobody through a tree; the Beast lies in wait beside somebody's
// way and jumps up when they are close; nobody who is rested strolls about at sixty metres from somebody it hears; nobody creeps along with a
// rock for long; the Skinwalker changes before it charges. Whole nights: scripts/measure-mon-ai.mjs.
// Usage: node scripts/test-mon-ai.mjs [part=sky,fall,hide,near,rock,sly]
import {bootNode} from './lib-node-game.mjs';
const PART = ((process.argv.find(a => a.startsWith('part=')) || '').slice(5) || 'sky,fall,hide,near,rock,sly').split(','), P = k => PART.includes(k);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const night = async (mk, hard = 1, seed = 5) => { const g = await bootNode({role: 'h', seed, day: false, pre: `SET.mon=1;SET.mk='${mk}';SET.max=5;SET.wake=0;SET.opt.hard=${hard}`}), E = g.ev;
  E(`window.__m=monsters()[0];window.__h=hunters().find(h=>h!==G.me);for(const e of hunters()){e.ai=null}
   window.__put=(e,x,z,h=0)=>{e.pos=[x,terrainH(x,z)+h,z];e.vel=[0,0,0];e.wv=[0,0];e.ground=!h;setState(e,'ok');e.anim=null;e.life=e.maxLife||100;e.fz=null};
   /* the others far away and quiet; the one that counts does what I says */
   window.__go=(s,I,f)=>{const n=s*20;for(let i=0;i<n;i++){T0+=.05;hunters().forEach((h,k)=>{h.ai=null;h.own=h===G.me?Net.id:'x'+h.id;h.life=max(h.life,h===__h?60:100);G.rin[h.id]={...IDLE,yaw:h.look||0,...(h===__h?I||{}:{})}});logic(.05);if(f&&f(i*.05))return i*.05}return -1};
   window.__far=()=>hunters().forEach((h,k)=>{if(h!==__h){const a=k*1.3;for(let r=rimR?260:200;r>120;r-=10){const x=sin(a)*r,z=cos(a)*r;if(!worldAvoid(x,z)&&waterAt(x,z)==null){__put(h,x,z);break}}}});
   /* the thickest and the barest ground there is */
   window.__wood=n=>{let b=null,bs=-1e9;for(let i=0;i<260;i++){const a=i*2.399,r=30+i*.55,x=sin(a)*r,z=cos(a)*r;if(structNear(x,z,45)||waterAt(x,z)!=null||worldAvoid(x,z))continue;let c=0;for(let j=0;j<9;j++)treesNear(x+(j%3-1)*9,z+(floor(j/3)-1)*9,t=>{if(crowned(t)&&t.H>17)c++});if(c*n>bs){bs=c*n;b=[x,z]}}return b};0`); return {E, J: s => JSON.parse(E(`JSON.stringify(${s})`)), g} };

if (P('sky') || P('fall')) {
  const {E, J} = await night('f', 2);
  if (P('sky')) {
    const r = J(`(()=>{const f=flyGo;let hard=0,worst=0;flyGo=(e,dt,d)=>{const v=[...e.vel],dv=wingOf(e).dive,q=f(e,dt,d),l=hypot(v[0]-e.vel[0],q.floor?0:v[1]-e.vel[1],v[2]-e.vel[2]);if(!dv&&(q.hit||q.crown)){worst=max(worst,l);if(l>6.5)hard++}return q};
      const [x,z]=__wood(1),L=[];for(let k=0;k<6;k++){__far();const a=k*1.05;__put(__h,x+sin(a)*55,z+cos(a)*55);__put(__m,x-sin(a)*55,z-cos(a)*55,k%2?14:0);__m.wing=null;__m.ai=mkMonAI(0,__m);__m.ai.rest=0;if(k%2){shrikeSet(__m,{air:1});__m.wing.k=1}
       const t=__go(25,{mz:1,fw:1,yaw:k},()=>dist2(__m.pos,__h.pos)<22);L.push(t)}flyGo=f;return{hard,worst:+worst.toFixed(1),L}})()`);
    ok(r.hard == 0, 'through the thickest wood, low and high, it runs into nothing at speed', r); ok(r.L.filter(t => t >= 0).length >= 4, 'and gets there');
  }
  if (P('fall')) {
    const r = J(`(()=>{const [x,z]=__wood(1),[u,w]=__wood(-1);let t=null,b=99;treesNear(x,z,q=>{if(crowned(q)&&q.H>14&&hypot(q.x-x,q.z-z)<b){b=hypot(q.x-x,q.z-z);t=q}});if(!t)return null;
      __put(__h,t.x+t.r+.6,t.z);__put(__m,t.x+2,t.z,t.H+8);const under=skyFall(__m,__h);__put(__h,u,w);__put(__m,u+3,w,14);const open=skyFall(__m,__h);return{under,open,side:skySide(__h,14,0)!=null}})()`);
    ok(r && !r.under && r.open && r.side, 'it does not fall on somebody under a tree, and does in the open', r);
  }
  ok(E('OOPS.size') == 0, 'no errors');
}
if (P('hide') || P('near') || P('rock')) for (const mk of ['b', 'p', 's']) {
  if (mk != 'b' && !P('near')) continue; const {E, J} = await night(mk, 1), N = {b: 'the Beast', p: 'the Pale One', s: 'the Skinwalker'}[mk];
  if (P('near')) {
    const r = J(`(()=>{const L=[];for(let k=0;k<5;k++){const [x,z]=__wood(-1),a=k*1.2;__far();__put(__h,x,z);const X=x+sin(a)*66,Z=z+cos(a)*66;if(waterAt(X,Z)!=null||worldAvoid(X,Z)){L.push(null);continue}__put(__m,X,Z);const A=__m.ai=mkMonAI(0,__m);__m.form=0;A.rest=-5;A.swT=1e9;
      /* it hears them, and hears them again */
      L.push(__go(12,{},t=>{const K=A.know.get(__h.id);A.tg=__h.id;A.sel=G.t+5;if(K&&K.q<2){K.p=[...__h.pos];K.q=1;K.t=K.lt=G.t;K.lp=[...K.p]}return dist2(__m.pos,__h.pos)<44||A.mode=='strike'}))}return L})()`);
    ok(r.filter(t => t === null || t >= 0).length >= 4, N + ', rested, comes to somebody it hears sixty-six metres off within seconds', r);
  }
  if (mk == 'b' && P('hide')) {
    const r = J(`(()=>{const q=r01;let hid=0,up=0,near=[],n=0;MWAY.wait=[1,1,1,1];for(let k=0;k<8&&up<2;k++){const [x,z]=__wood(1),a=k*.8;__far();__put(__h,x-sin(a)*24,z-cos(a)*24);const X=x+sin(a)*12+cos(a)*6,Z=z+cos(a)*12-sin(a)*6;if(worldAvoid(X,Z))continue;__put(__m,X,Z);const A=__m.ai=mkMonAI(0,__m);A.rest=1;n++;
      let h=0;__h.yaw=__h.look=a;const t=__go(30,{mx:sin(a),mz:cos(a),yaw:a},t=>{const K=A.know.get(__h.id);if(K&&A.mode!='strike'){A.tg=__h.id;A.sel=G.t+5;K.p=[...__h.pos];K.v=[...__h.vel];K.q=2;K.t=K.lt=G.t}if(A.mode=='hide')h=1;return h&&A.mode=='strike'});hid+=h;if(t>=0){up++;near.push(round(dist(__m.pos,__h.pos)))}}return{n,hid,up,near}})()`);
    ok(r.hid >= 2 && r.up >= 2 && r.near.every(d => d < 14), 'the Beast gets down beside the way they are going, and jumps up when they are close', r);
  }
  if (mk == 'b' && P('rock')) {
    const r = J(`(()=>{const [x,z]=__wood(-1);__far();__put(__h,x,z);__put(__m,x+52,z);const A=__m.ai=mkMonAI(0,__m);A.rest=-1;A.know.set(__h.id,{p:[...__h.pos],v:[0,0,0],t:G.t,q:1,lt:G.t,lp:[...__h.pos]});__m.tool={id:G.nid++,k:'boulder'};const t=__go(20,{},()=>{const K=A.know.get(__h.id);if(K){A.tg=__h.id;A.sel=G.t+5;K.p=[...__h.pos];K.q=1;K.t=K.lt=G.t}if(dist2(__m.pos,__h.pos)<45)__h.pos[0]-=.4;return!__m.tool});return t})()`);
    ok(r >= 0 && r < 12, 'it does not follow somebody for long with a rock in its arms', r);
  }
  ok(E('OOPS.size') == 0, 'no errors', E('OOPS.size') ? J('[...OOPS.values()].map(o=>o.msg+o.stack.slice(0,200))') : undefined);
}
if (P('sly')) {
  const {E, J} = await night('s', 1), r = J(`(()=>{let n=0,p=0,seen=0;for(let k=0;k<12;k++){const [x,z]=__wood(k%2?1:-1),a=k*.9;__far();__put(__h,x,z);const X=x+sin(a)*33,Z=z+cos(a)*33;if(waterAt(X,Z)!=null||worldAvoid(X,Z))continue;__put(__m,X,Z);__m.form=0;__m.fcH=0;__m.fm=0;__m.hitT=-99;const A=__m.ai=mkMonAI(0,__m);A.rest=-5;n++;__h.look=__h.yaw=a+PI;
    let f=0;__go(5,{yaw:a+PI},()=>{const K=A.know.get(__h.id);if(K&&K.q<2){K.p=[...__h.pos];K.q=2;K.t=K.lt=G.t;K.m=1.5}if(__m.form&&!f){f=1;if(senseSee(__h,__m)>.04)seen++}return f||A.mode=='strike'&&dist(__m.pos,__h.pos)<18});p+=f}return{n,p,seen}})()`);
  ok(r.p >= r.n * .45 && !r.seen, 'the Skinwalker, thirty metres from somebody who looks the other way, mostly takes the shape of a person first, and nobody sees it do so', r);
  ok(E('OOPS.size') == 0, 'no errors');
}
console.log(fails ? fails + ' failed' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
