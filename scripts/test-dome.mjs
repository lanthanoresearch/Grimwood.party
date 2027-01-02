// The dome over the world (owner message 447; 21e-dome): nothing gets out, no tree near it, the helicopter glides through. Logic only, in Node.
// Usage: node scripts/test-dome.mjs [part=shape,glass,walk,things,fly,smack,claws,strike,camera,trees,touch,heli] [seed=5]
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, PART = arg('part', 'shape,glass,walk,things,fly,smack,claws,strike,camera,trees,touch,heli,air').split(','), P = k => PART.includes(k);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: +arg('seed', 5), day: false, pre: `SET.mon=1;SET.mk='${P('fly') || P('smack') ? 'f' : 'b'}';SET.wake=0;SET.wx=1`}), E = g.ev, J = s => { const r = E(`JSON.stringify(${s})`); return r === undefined ? undefined : JSON.parse(r) };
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
  ok(r.every(q => q[0] > -.05 && q[2] != 'dead'), 'the flying one is held in at every height', r); ok(r.slice(0, 3).every(q => q[0] < 3.4), 'and can go right up to the glass', r); ok(r[3][1] > 560, `straight up it gets to the top: ${r[3][1]} m`, r[3]);
  const h = J(`(()=>{const f=G.setup.mode;G.setup.mode='hunt';if(modeId()!='hunt')return 'mode '+modeId();const p=[30,terrainH(30,0)+40,0];__set(__m,p);shrikeSet(__m,{air:1});wingOf(__m).k=1;let h=0;__drive(900,()=>{h=max(h,__m.pos[1]-terrainH(__m.pos[0],__m.pos[2]));return{fd:[0,1,0],fl:1,run:1,pitch:1.2}},__m);G.setup.mode=f;return h})()`); ok(h < 80, 'in Hunt it stays within reach', h);
}
if (P('trees')) {
  const r = J(`(()=>{domeLine();let n=0,worst=9,w=null;const C=new Set();for(let a=0;a<TAU;a+=.004)for(const o of[-50,-35,-20,-8,2]){const[x,z]=domeAt(a,o),i=round(x/TS),j=round(z/TS);for(let p=-2;p<=2;p++)for(let q=-2;q<=2;q++)C.add((i+p)+'_'+(j+q))}for(const k of C){const[i,j]=k.split('_').map(Number),t=treeAt(i,j);if(!t)continue;n++;const g=domeTab(DOML.R,atan2(t.z,t.x))-hypot(t.x,t.z)-t.H;if(g<worst){worst=g;w=t.sp}}let nat=9;for(const N of NATS)if(N.k=='snag'&&isFinite(N.x))nat=min(nat,domeTab(DOML.R,atan2(N.z,N.x))-hypot(N.x,N.z)-3);return[n,+worst.toFixed(2),w,+nat.toFixed(1),[...new Set(NATS.map(N=>N.k))]]})()`);
  ok(r[0] > 50 && r[1] >= 1 && r[3] >= 1, `no tree comes within a metre of it, standing or fallen (${r[0]} near it)`, r);
}
if (P('touch')) {
  const r = J(`(()=>{const w=achGet,got=[];achGet=id=>got.push(id);const me=G.me;__far(me);const p=__at(1.3,-.36);__set(me,p);me.vel=[2*cos(1.3),0,2*sin(1.3)];domeFrame(1/60);const o=[];for(let i=0;i<200;i++){__drive(1,{mx:cos(1.3),mz:sin(1.3)},me);domeFrame(1/60)}achGet=w;return[got.includes('e_dome')||got.join()+' '+me.state+' '+me.dmT+' '+domeGap(me.pos),DOMH.length,ACH.some(a=>/d_rim|x_leap/.test(a.id)),ACH.some(a=>a.id=='e_dome')]})()`.replace('achGet=id','achGet=id')); ok(r[0] === true && r[1] > 0 && !r[2] && r[3], 'touching it rings it and earns Touch the Sky; the awards for falling off the world are gone', r);
}
if (P('glass')) {   // what is drawn is where it stands: the flat pieces of the picture against the real one, at every height
  const r = J(`(()=>{domeLine();const N=DOME.n,pt=(i,j)=>{const a=i/N*TAU,f=lerp(-.0065,PI/2,j/DOM.RN),R=DOML.R[i%N]*cos(f),y=DOML.Y[i%N];return[cos(a)*R,y+sin(f)*(DOME.top-y),sin(a)*R]};let w=0,o=0;for(let n=0;n<40000;n++){const i=n*37%N,j=1+n*11%(DOM.RN-1),p=mix3(mix3(pt(i,j),pt(i+1,j),.5),mix3(pt(i,j+1),pt(i+1,j+1),.5),.5),g=domeGap(p);if(j>3){w=max(w,g);o=min(o,g)}}return[w,o]})()`);
  ok(r[0] < .05 && r[1] > -.05, `the glass you see is within ${(Math.max(r[0], -r[1]) * 100).toFixed(1)} cm of the glass you touch, everywhere`, r);
}
if (P('smack')) {
  E(`window.__fl=(b,y,off)=>{domeLine();const R=domeTab(DOML.R,b)*sqrt(max(0,1-(y/640)**2));__far(__m);__m.human=1;__set(__m,[cos(b)*(R-off),y,sin(b)*(R-off)]);shrikeSet(__m,{air:1,hit:0,stun:0});wingOf(__m).k=1;__m.ground=false;__m.yaw=__m.look=PI/2-b};0`);
  const a = J(`[[1,60],[2.6,200],[4,420],[5.2,560]].map(([b,y])=>{__fl(b,y,45);let g=9,hit=0,v=0;DOMH.length=0;__drive(300,()=>{const w=wingOf(__m);if(!hit){v=len(__m.vel);g=min(g,domeGap(domeMid(__m)))}if(w.hit)hit=1;domeFrame(1/60);return hit?{}:{fd:[cos(b),0,sin(b)],fl:1,run:1,yaw:PI/2-b}},__m);return[hit,+g.toFixed(2),round(v),DOMH.length,alive(__m)]})`);
  ok(a.every(q => q[0] && q[4]), 'flown into at full speed it falls, at every height', a); ok(a.every(q => q[1] > .85), 'and its body never was in the glass', a); 
  const s = J(`[[1,60],[2.6,200],[4,420]].map(([b,y])=>{__fl(b,y,9);let hit=0,g=9,k=0;__drive(260,i=>{if(wingOf(__m).hit)hit=1;if(i>200){g=min(g,domeGap(domeMid(__m)));k=max(k,domeGap(domeMid(__m)))}return{fd:[cos(b)*.9,0,sin(b)*.9],yaw:PI/2-b}},__m);return[hit,+g.toFixed(2),+k.toFixed(2)]})`);
  ok(s.every(q => !q[0] && q[1] > 1.2 && q[2] < 3.6), 'flown up to slowly it hangs there with its beak at the glass', s);
  const t = J(`[[30,0],[30,1],[14,1],[300,1]].map(([h,press])=>{let n=0,low=0;for(let k=0;k<24;k++){__fl(1,20,500);__m.pos[1]=terrainH(__m.pos[0],__m.pos[2])+h;shrikeSet(__m,{air:1});flyCrash(__m,9,[9,0,0]);let c=0;for(let i=0;i<900&&!c;i++){__drive(1,{q:press&&i%10==0?1:0},__m);if(wingOf(__m).air)c=1;else if(__m.ground)break}n+=c}return n})`);
  ok(t[0] > 5 && t[1] >= t[0] && t[2] < t[1] && t[3] > 21, `beating its wings as it falls: from 30 m it catches itself ${t[1]} times in 24, from 14 m ${t[2]}, from 300 m ${t[3]}; without a press ${t[0]} (it fights for the air by itself: owner message 480)`, t);
}
if (P('claws')) {
  const c = J(`(()=>{domeLine();const o=[];for(const b of [.9,2.2,4.1]){const R=domeAt(b,-2),q=domeAt(b,2),y=terrainH(...R)+1.5,h=wallHit([R[0],y,R[1]],[q[0],y,q[1]]);o.push(h?[+h.t.toFixed(2),+(h.n[0]*cos(b)+h.n[2]*sin(b)).toFixed(1)]:0)}const k=domeAt(1,-9);return[o,wallHit([k[0]*.9,9,k[1]*.9],[k[0]*.91,9,k[1]*.91])]})()`);
  ok(c[0].every(q => q && Math.abs(q[0] - .5) < .05 && q[1] < -.7) && !c[1], 'for claws and arms the glass is a wall', c);
}
if (P('strike')) {   // a blow at it rings it: people's, and each kind of monster's
  const b = J(`(()=>{domeLine();const o=[];const go=(e,atk,d,t)=>{const a=1.3,[x,z]=domeAt(a,-d);e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.state='ok';e.ground=true;e.cd=0;e.anim=null;e.yaw=e.look=PI/2-a;for(const q of G.ents)if(q!==e)q.pos=[300,terrainH(300,0),0];__drive(40,()=>{domeFrame(1/60);return{yaw:PI/2-a}},e);DOMH.length=0;let best=0;__drive(t,i=>{domeFrame(1/60);best=max(best,0,...DOMH.map(h=>h[4]));return{yaw:PI/2-a,atk:i<2?1:0}},e);return +best.toFixed(2)};
   __h.tool=null;o.push(go(__h,1,1.1,70));o.push(go(__m,1,2,110));return o})()`);
  ok(b.every(v => v >= .5), 'struck, it rings (a person, a monster)', b);
}
if (P('camera')) {
  const c = J(`(()=>{domeLine();G.phase='play';const o=[];for(const [a,d,y] of [[1,-.1,3],[1,4,3],[2,30,8],[3,-20,3],[4,-.5,2]]){const [x,z]=domeAt(a,d),p=domeCam([x,terrainH(x,z)*0+DOML.Y[0]+y,z]);o.push(+domeGap(p).toFixed(2))}const t=domeCam([10,700,5]);o.push(+domeGap(t).toFixed(2));return o})()`);
  ok(c.every(v => v > .35), 'no camera gets out of it, or nearer than 40 cm', c);
}
if (P('heli')) {
  const r = J(`(()=>{domeLine();const o=[];for(const[a,y,v] of[[.05,80,[60,0,0]],[2,300,[0,0,0]],[3.3,500,[0,-3,10]],[5,40,[-30,0,9]]]){const R=domeTab(DOML.R,a)*sqrt(1-(y/640)**2),H=d=>({p:[cos(a)*(R+d),y,sin(a)*(R+d)],v,R:[1,0,0,0,1,0,0,0,1]}),q=[];for(const d of[-300,-60,-6,0,6,60,400]){const m=domeHeli(H(d));q.push([m.g?+m.g.k.toFixed(2):0,+m.k.toFixed(2)])}o.push(q)}return o})()`);
  ok(r.every(q => q[0][0] == 0 && q[0][1] == 1 && q[3][0] > .95 && q[3][1] == 1 && q[6][1] == 0), 'the glass answers the helicopter as it goes through, anywhere and whichever way it goes', r);
  ok(r.every(q => q[2][1] == 1 && q[4][1] > .9 && q[5][1] > .2 && q[5][1] < 1), 'no hole and no cut: past the glass it only grows dim, and then it is gone', r);
}
if (P('air')) {
  const H = [2, 15, 20, 30, 45, 60, 75, 110, 160, 300, 560], a = J(`(()=>{env.dk=1;G.phase='play';farTrees=()=>0;const g=terrainH(-120,150),run=(vis,fd)=>{WX.vis=vis;WX.fd2=1/fd/fd;return ${JSON.stringify(H)}.map(h=>{farLand([-120,g+h,150]);return [+FLND.k.toFixed(2),+(1/sqrt(WX.fd2*FLND.far)).toFixed(1)]})},o={moon:run(62,62),cloud:run(12,12),eyes:run(62,95),black:run(5,9)};const e=domeAt(.8,4),y=rimH(...e);farLand([e[0],y-40,e[1]]);o.off=[FLND.k,FLND.far];env.dk=.3;WX.fd2=0;farLand([-120,g+300,150]);o.off.push(FLND.k,FLND.far);env.dk=1;farLand([-120,g+2,150]);return o})()`);
  const see = (q, i) => Math.exp(-((H[i] / q[i][1]) ** 2));
  ok(['moon', 'cloud', 'eyes', 'black'].every(n => H.every((h, i) => !i || see(a[n], i) <= see(a[n], i - 1) + 1e-6)), 'climbing, the ground below never shows brighter than it did, whatever the night', a.moon);
  ok(H.every((h, i) => h < 20 || see(a.cloud, i) < .07) && H.every((h, i) => h < 20 || see(a.black, i) < .01), 'under clouds or on the blackest night it is dark below', a.cloud);
  ok(see(a.moon, 7) > .6 && see(a.moon, 8) > .4 && see(a.moon, 9) < .3 && see(a.moon, 10) < .01, 'under a clear moon the woods lie there moonlit, and go with the distance', H.map((h, i) => +see(a.moon, i).toFixed(2)));
  ok(a.off[0] == 0 && a.off[1] == 1 && a.off[2] == 0 && a.off[3] == 1, 'not for whoever falls past the edge, and not by day', a.off);
  const s = J(`(()=>{const o=[];G.phase='play';for(const d of [-400,-245,-200,-100,-40,-10,-3]){const[x,z]=domeAt(.8,d);const p=[x,terrainH(x,z)+1.7,z];RSK.t=null;rimSkySee({time:1,me:G.me,post:{}},p);o.push([d,RSK.k])}return o})()`);
  ok(s[0][1] == 0 && s.slice(2).every(q => q[1] === s[6][1] && q[1] > .9), 'what you see of the sky beyond depends on where you are, at once, with no line to cross', s);
}
console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
