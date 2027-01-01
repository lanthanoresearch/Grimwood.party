// The dome over the world (owner message 447; 21e-dome): nothing gets out, no tree near it, the helicopter glides through. Logic only, in Node.
// Usage: node scripts/test-dome.mjs [part=shape,walk,things,fly,trees,touch,heli] [seed=5]
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, PART = arg('part', 'shape,walk,things,fly,trees,touch,heli').split(','), P = k => PART.includes(k);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: +arg('seed', 5), day: false, pre: `SET.mon=1;SET.mk='${P('fly') ? 'f' : 'b'}';SET.wake=0;SET.wx=1`}), E = g.ev, J = s => { const r = E(`JSON.stringify(${s})`); return r === undefined ? undefined : JSON.parse(r) };
E(`G.len=1e5;window.__m=monsters()[0];window.__h=hunters().find(h=>h!==G.me);
 window.__drive=(n,I={},who=__h)=>{for(let i=0;i<n;i++){T0+=1/60;for(const o of G.ents){o.ai=null;o.own=o===G.me?Net.id:'x'+o.id;G.rin[o.id]={...IDLE,yaw:o.look||0,stance:0}}Object.assign(G.rin[who.id],typeof I=='function'?I(i,who):I);logic(1/60)}};
 window.__set=(e,p,v=[0,0,0])=>{e.pos=[...p];e.vel=[...v];e.wv=[v[0],v[2]];e.ground=true;setState(e,'ok');e.life=e.mon?e.maxLife:100;e.limb=[1,1,1,1];e.en=100;e.tired=false;e.clg=null;e.clN=0;e.anim=null;e.cd=0;e.stag=0;e.fl=0;e.getup=0;e.offEdge=0;e.fallY=null;e.by=null;e.deadT=0;e.out=0;e.dmO=null;e.prone=e.crouch=false;if(e.rig)e.rig.rag=null};
 window.__far=w=>{G.ents.forEach((e,i)=>{if(e!==w)__set(e,[200+i*6,terrainH(200+i*6,-200),-200])})};window.__at=(a,o)=>{domeLine();const[x,z]=domeAt(a,o);return[x,terrainH(x,z),z]};0`);
if (P('shape')) {
  const t0 = Date.now(), r = J(`(()=>{const L=domeLine();let lo=1e9,hi=-1e9,j=0,top=0;for(let i=0;i<4096;i++){const a=i/4096*TAU,R=domeTab(L.R,a),lip=rimR(cos(a)*WORLD_R,sin(a)*WORLD_R)+rimAt(rimLine().out,a);lo=min(lo,lip-R);hi=max(hi,lip-R);j=max(j,abs(R-domeTab(L.R,a+.0016)))}for(const p of[[0,639,0],[0,641,0],[600,500,0],[600,600,0],[0,60,0]])top=top*2+(domeS(p)>1?1:0);return[lo,hi,j,top,domeGap([0,100,0])]})()`);
  ok(r[0] > .25 && r[1] < 9 && r[2] < 1.2, `it stands ${r[0].toFixed(1)} to ${r[1].toFixed(1)} m inside the lip, all the way round`, r); ok(r[3] == 0b01010, 'over 600 m high in the middle, low at the edge', r);
  const same = J(`(()=>{const a=[...DOML.R];DOML=null;domeLine();return a.every((v,i)=>v==DOML.R[i])})()`); ok(same, 'the same dome on every page');
}
if (P('walk')) {
  const r = J(`(()=>{__far(__h);const o=[];for(let k=0;k<16;k++){const a=DOML?k/16*TAU+.1:0;domeLine();const b=k/16*TAU+.1;const p=__at(b,-7);if(waterAt(p[0],p[2])!=null||structAt(p[0],p[2]))continue;__set(__h,p);let m=-99;__drive(260,()=>({mx:cos(b),mz:sin(b),run:k&1}));o.push([+domeGap(__h.pos).toFixed(2),__h.state,__h.dmO])}return o})()`);
  ok(r.length > 8 && r.every(q => q[0] > .2 && q[1] != 'dead' && !q[2]), `${r.length} people walk and run against it all round: none gets out, nobody dies`, r); ok(r.filter(q => q[0] < .8).length > r.length * .6, 'they come right up to the glass', r);
  const m = J(`(()=>{__far(__m);const o=[];for(let k=0;k<8;k++){domeLine();const b=k/8*TAU+.3,p=__at(b,-14);__set(__m,p);__m.look=PI/2-b;__drive(200,()=>({mx:cos(b),mz:sin(b),run:1,yaw:PI/2-b,jump:0}),__m);o.push([+domeGap(__m.pos).toFixed(2),alive(__m),__m.dmO])}return o})()`);
  ok(m.every(q => q[0] > .5 && q[1] && !q[2]), 'nor does the creature, at full speed', m);
}
if (P('things')) {
  const r = J(`(()=>{__far(__h);const o=[];for(const k of ['rock','flashlight','stick','knife']){for(const b of [.9,2.2,4.1]){domeLine();const p=__at(b,-5);const n=G.items.length;const it={id:9e5+n,k,p:[p[0],p[1]+1.7,p[2]],d:[cos(b),0,sin(b)],v:[cos(b)*16,4,sin(b)*16],fly:1,thr:1,w:2};G.items.push(it);let m=9;__drive(200,()=>{m=min(m,domeGap(it.p));return{}});o.push([k,+m.toFixed(2),+domeGap(it.p).toFixed(1),it.fly?1:0])}}return o})()`);
  ok(r.every(q => q[1] > -.15 && q[2] > 0), 'nothing thrown at it gets out', r);
  const b = J(`(()=>{const o=[];for(const b of [1.3,3.3,5.2]){__far(__h);const p=__at(b,-3.5);__set(__h,[p[0],p[1]+.3,p[2]],[cos(b)*9,3,sin(b)*9]);__h.ground=false;__h.fallK=[cos(b)*9,3,sin(b)*9];setState(__h,'down');let w=9;__drive(240,()=>{w=min(w,domeGap(__h.pos));__h.rig.update(__h,1/60,(x,z,y)=>surf(x,z,y));const L=__h.rig.rag&&__h.rig.w;if(L)w=min(w,domeGap(L.pel),domeGap(L.hea));return{}});o.push([+w.toFixed(2),__h.state])}return o})()`); ok(b.every(q => q[0] > -.25 && q[1] != 'dead'), 'somebody thrown against it stays inside', b);
  const s = J(`(()=>{domeLine();let b=.9,p=null;for(;b<6;b+=.2){p=__at(b,-12);const q=__at(b,-.5);if(sweep([p[0],p[1]+2.4,p[2]],[q[0],p[1]+2.4,q[2]],.05)>=1&&q[1]<p[1]+1.5)break}DOMH.length=0;domeShot([p[0],p[1]+2.4,p[2]],[cos(b),0,sin(b)]);const n=DOMH.length,h=n&&domeGap(DOMH[0]);DOMH.length=0;domeShot([p[0],p[1]+2.4,p[2]],[-cos(b),0,-sin(b)]);return[n,h,DOMH.length]})()`); ok(s[0] == 1 && Math.abs(s[1]) < .3 && s[2] == 0, 'a shot rings it where it strikes', s);
}
if (P('fly')) {
  const r = J(`(()=>{__far(__m);const o=[];__m.human=1;for(const [b,y,up] of [[1,30,0],[2.6,200,0],[4,420,0],[0,60,1]]){domeLine();const R=domeTab(DOML.R,b),p=up?[30,terrainH(30,0)+60,0]:[cos(b)*(R*sqrt(max(0,1-(y/640)**2))-60),y,sin(b)*(R*sqrt(max(0,1-(y/640)**2))-60)];__set(__m,p);shrikeSet(__m,{air:1});wingOf(__m).k=1;__m.ground=false;let g=99,h=0;__drive(up?4200:600,()=>{g=min(g,domeGap(__m.pos));h=max(h,__m.pos[1]);return{fd:up?[0,1,0]:[cos(b),0,sin(b)],fl:1,run:1,yaw:PI/2-b,pitch:up?1.2:0}},__m);o.push([+g.toFixed(2),round(h),__m.state,wingOf(__m).air])}return o})()`);
  ok(r.every(q => q[0] > -.05 && q[2] != 'dead'), 'the flying one is held in at every height', r); ok(r.slice(0, 3).every(q => q[0] < 1.6), 'and can go right up to the glass', r); ok(r[3][1] > 560, `straight up it gets to the top: ${r[3][1]} m`, r[3]);
  const h = J(`(()=>{const f=G.setup.mode;G.setup.mode='hunt';if(modeId()!='hunt')return 'mode '+modeId();const p=[30,terrainH(30,0)+40,0];__set(__m,p);shrikeSet(__m,{air:1});wingOf(__m).k=1;let h=0;__drive(900,()=>{h=max(h,__m.pos[1]-terrainH(__m.pos[0],__m.pos[2]));return{fd:[0,1,0],fl:1,run:1,pitch:1.2}},__m);G.setup.mode=f;return h})()`); ok(h < 80, 'in Hunt it stays within reach', h);
}
if (P('trees')) {
  const r = J(`(()=>{domeLine();let n=0,worst=9,w=null;const C=new Set();for(let a=0;a<TAU;a+=.004)for(const o of[-50,-35,-20,-8,2]){const[x,z]=domeAt(a,o),i=round(x/TS),j=round(z/TS);for(let p=-2;p<=2;p++)for(let q=-2;q<=2;q++)C.add((i+p)+'_'+(j+q))}for(const k of C){const[i,j]=k.split('_').map(Number),t=treeAt(i,j);if(!t)continue;n++;const g=domeTab(DOML.R,atan2(t.z,t.x))-hypot(t.x,t.z)-t.H;if(g<worst){worst=g;w=t.sp}}let nat=9;for(const N of NATS)if(N.k=='snag'&&isFinite(N.x))nat=min(nat,domeTab(DOML.R,atan2(N.z,N.x))-hypot(N.x,N.z)-3);return[n,+worst.toFixed(2),w,+nat.toFixed(1),[...new Set(NATS.map(N=>N.k))]]})()`);
  ok(r[0] > 50 && r[1] >= 1 && r[3] >= 1, `no tree comes within a metre of it, standing or fallen (${r[0]} near it)`, r);
}
if (P('touch')) {
  const r = J(`(()=>{const w=achGet,got=[];achGet=id=>got.push(id);const me=G.me;__far(me);const p=__at(1.3,-.36);__set(me,p);me.vel=[2*cos(1.3),0,2*sin(1.3)];domeFrame(1/60);const o=[];for(let i=0;i<200;i++){__drive(1,{mx:cos(1.3),mz:sin(1.3)},me);domeFrame(1/60)}achGet=w;return[got.includes('e_dome')||got.join()+' '+me.state+' '+me.dmT+' '+domeGap(me.pos),DOMH.length,ACH.some(a=>/d_rim|x_leap/.test(a.id)),ACH.some(a=>a.id=='e_dome')]})()`.replace('achGet=id','achGet=id')); ok(r[0] === true && r[1] > 0 && !r[2] && r[3], 'touching it rings it and earns Touch the Sky; the awards for falling off the world are gone', r);
}
if (P('heli')) {
  const r = J(`(()=>{domeLine();const o=[],H=x=>({p:[x,80,50],v:[60,0,0],R:[1,0,0,0,1,0,0,0,1]}),R=domeTab(DOML.R,.05);for(const d of[-400,-90,-10,0,30,120]){const q=domeHeli(H(R+d));o.push([d,q.g?+q.g.k.toFixed(2):0,q.k])}for(const d of[300,20,0,-30,-120]){const h=H(R+d);h.v=[-60,0,0];const q=domeHeli(h);o.push([d,q.g?+q.g.k.toFixed(2):0,q.k])}return o})()`);
  ok(r[0][1] == 0 && r[2][1] == 1 && r[5][1] == 0 && r[1][2] == 1 && r[4][2] == 0, 'the glass answers the helicopter only while it glides through, and past it it is gone', r); ok(r[6][2] == 0 && r[8][1] > .9 && r[9][2] == 1 && r[10][1] == 0, 'and the same when it comes back', r);
}
console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
