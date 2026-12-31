/* Lying in and under things (message 198): no part of a lying person ends up in a wall or a thing, you get under what has room and nowhere else,
   there is no standing up under it, and the creature's sight meets the same shapes. Usage: node scripts/test-lying.mjs */
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5}); let bad = 0;
const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
const J = s => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`));
g.ev(`window.me=G.me;for(const e of G.ents)if(e!==me){e.ai=null;e.pos=[e.pos[0]+90,e.pos[1],e.pos[2]+90]}treesNear=()=>{};sapsNear=()=>{};
 window.tPl=null;{const f=propsAt;propsAt=(x,z)=>tPl?hypot(x-tPl.x,z-tPl.z)<4?[tPl]:[]:f(x,z)}
 window.tHere=(steep)=>{let b=null;for(let i=0;i<4000&&!b;i++){const x=(i*37%400)-200,z=(i*91%400)-200;if(structNear(x,z,16)||waterAt(x,z)!=null)continue;const h=terrainH(x,z);if(((q)=>steep?q>.18&&q<.32:q<.12)(max(...[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]].map(q=>abs(terrainH(x+q[0],z+q[1])-h))))&&!f0(x,z))b=[x,z]}return b};
 window.f0=(x,z)=>{let n=0;solids(x,z,6,c=>{for(const r of c.rocks)if(hypot(r.x-x,r.z-z)<5)n++;for(const l of c.clogs||c.logs)if(hypot((l.a[0]+l.b[0])/2-x,(l.a[2]+l.b[2])/2-z)<6)n++});return n};
 window.tPut=(x,z,yaw)=>{Object.assign(me,{state:'ok',st:0,life:100,vel:[0,0,0],wv:[0,0],dz:0,bal:0,getup:0,stum:0,dis:0,en:100,prone:false,crouch:false,inT:null,und:0,seat:null,ground:true,pos:[x,surf(x,z,terrainH(x,z)+.2),z]});if(me.rig.rag)me.rig.rag=null;IN.yaw=me.yaw=me.look=yaw};
 window.goF=(n,d)=>{for(let i=0;i<n;i++){me.life=100;me.en=100;G.t=30;G.winner=null;G.phase='play';IN.d=d;T0+=1/60;__aim();logic(1/60)}IN.d={}};
 /* the parts of the drawn body against the boxes: how deep the worst is in one */
 window.tDeep=()=>{const P=me.rig.w;let m=0,w='';for(const k of['hea','che','spi','pel','anL','anR','knL','knR']){const p=P[k];if(!p)continue;boxesNear(p[0],p[2],([u,v],h,b)=>{const y=p[1]-h;if(y>b[4]){/* on top of it? nobody crawls up there */if(b[5]&&abs(u-b[0])<b[2]&&abs(v-b[1])<b[3]&&k=='pel'){m=9;w='on top'}return}if(b[5]&&y<b[5]+.04)return;const d=min(b[2]-abs(u-b[0]),b[3]-abs(v-b[1]));if(d>m){m=d;w=k+' h'+y.toFixed(2)+' box'+b.map(v=>v&&+v.toFixed(2))+' u'+(me.rig.lowU).toFixed(1)+me.state+me.prone+me.und+' y'+(me.pos[1]-h).toFixed(2)+' flat'+(me.rig.ndK||0).toFixed(2)+' hh'+(P.hea[1]-me.pos[1]).toFixed(2)+' th'+(terrainH(P.hea[0],P.hea[2])-me.pos[1]).toFixed(2)}})}return[+m.toFixed(2),w]};0`);
const spot = J(`return tHere()`); ok(!!spot, 'an open level place');
/* each thing from all sides: crawl at it; is any part in it on the way, does one get under it where there is room */
const slope = J(`return tHere(1)`); ok(!!slope, 'and a sloping one');
for (const [k, room, sp_] of [['bench', 1], ['picnic', 1], ['bench', 1, 1], ['picnic', 1, 1], ['outhouse', 0], ['woodpile', 0], ['hay', 0], ['well', 0], ['car', 1], ['car', 1, 1], ['pickup', 1]]) {
  const sp = sp_ ? slope : spot, r = J(`const o={n:0,und:0,deep:0,what:'',up:0,tr:[]};for(let i=0;i<8;i++){const tr=[];o.tr.push(tr);const a=i/8*TAU+.05;tPl={k:'${k}',x:${sp[0]},z:${sp[1]},yaw:0,c:1,s:0,y:min(...[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]].map(q=>terrainH(${sp[0]}+q[0]*.9,${sp[1]}+q[1]*.6)))-.02};tPut(tPl.x+sin(a)*3,tPl.z+cos(a)*3,a+PI);INM.prone=1;goF(70,{});let u=0;for(let j=0;j<14;j++){goF(26,{fwd:1});const d=tDeep();if(d[0]>o.deep){o.deep=d[0];o.what=d[1]+' '+i+' '+j}tr.push([+(me.pos[0]-tPl.x).toFixed(1),+(me.pos[2]-tPl.z).toFixed(1),me.und|0,me.prone|0]);if(me.und){u=1;if(j%4==1){INM.prone=0;goF(40,{});if(!me.prone&&underAt(me.pos[0],me.pos[1],me.pos[2],-.05))o.up++;INM.prone=1}}}o.n++;o.und+=u}tPl=null;INM.prone=0;return o`);
  if (process.env.TR) r.tr.forEach(t => console.log(JSON.stringify(t)));
  ok(r.deep < .08, `${k}${sp_ ? ' on a slope' : ''}: crawling at it from ${r.n} sides, no part of the body goes into it (worst ${r.deep} m ${r.what})`);
  ok(room ? r.und >= 2 : !r.und, room ? `  and there is room under it (${r.und} of ${r.n} ways)` : '  and there is no getting under it'); if (room) ok(!r.up, '  no standing up under it');
}
/* the outhouse: in at the door, sit */
const oh = J(`tPl={k:'outhouse',x:${spot[0]},z:${spot[1]},yaw:0,c:1,s:0,y:terrainH(${spot[0]},${spot[1]})};tPut(tPl.x,tPl.z+2.6,PI);INM.prone=0;goF(150,{fwd:1});const a=[me.pos[0]-tPl.x,me.pos[2]-tPl.z].map(v=>+v.toFixed(2));const s=[];propSeats(me.pos,1.2,s);tPut(tPl.x,tPl.z-2.6,0);goF(150,{fwd:1});const b=[me.pos[0]-tPl.x,me.pos[2]-tPl.z].map(v=>+v.toFixed(2));const e=[tPl.x,tPl.y+2.6,tPl.z],c=(x,z)=>covered([e[0]+x,e[1],e[2]+z],[tPl.x,tPl.y+1,tPl.z]);const v=[c(0,6),c(0,-6),c(6,0)];tPl=null;return{a,b,s:s.length,v}`);
ok(oh.a[1] < .4 && Math.abs(oh.a[0]) < .3 && oh.s == 1, `the outhouse: in at its door (${oh.a}), a seat inside`); ok(oh.b[1] < -.9, `not through its back (${oh.b})`); ok(!oh.v[0] && oh.v[1] && oh.v[2], `seen in there only through the door (${oh.v})`);
/* bed and tables indoors */
for (const [t, box] of [['cabin', 0], ['cabin', 1], ['barn', 0]]) {
  const r = J(`const R=REGL.find(r=>r.S&&r.t=='${t}');if(!R)return null;const B=BOXES.filter(b=>b[0]=='${t}'&&b[6])[${box}],o={und:0,deep:0,what:'',up:0,cov:0,n:0};for(let i=0;i<8;i++){const a=i/8*TAU+.05,u=B[1]+sin(a)*(B[3]+1.1),w=B[2]+cos(a)*(B[4]+1.1);if(abs(u)>HOUSE[R.t].w-.4||abs(w)>HOUSE[R.t].l-.4)continue;const p=toW(R,u,w);tPut(p[0],p[1],R.yaw+a+PI);me.pos[1]=surf(p[0],p[1],R.h+.2);INM.prone=1;goF(70,{});let q=0;for(let j=0;j<12;j++){goF(26,{fwd:1});const d=tDeep();if(d[0]>o.deep){o.deep=d[0];o.what=d[1]+' '+i+' '+j}if(me.und){q=1;INM.prone=0;goF(20,{});if(!me.prone&&underAt(me.pos[0],me.pos[1],me.pos[2],-.05))o.up++;INM.prone=1;const m=underAt(me.pos[0],me.pos[1],me.pos[2],-.15);if(m&&covered([me.pos[0]+.5,R.h+2.6,me.pos[2]],add(me.pos,[0,.25,0])))o.cov=1}}o.n++;o.und+=q}INM.prone=0;return o`);
  if (!r) { ok(true, `(no ${t} in this wood)`); continue }
  const nm = t == 'barn' ? 'the low table in the barn' : box ? 'the table in the cabin' : 'the bed';
  ok(r.deep < .08, `${nm}: no part of the body goes into it (worst ${r.deep} m ${r.what})`); ok(r.und >= 1 && !r.up, `  you can lie under it (${r.und} of ${r.n} ways), not stand up there`); ok(r.cov, '  and it hides you from eyes above');
}
/* turning round while lying by a wall: the head and the feet stay on this side of it */
const wall = J(`const R=REGL.find(r=>r.S&&HOUSE[r.t]),H=HOUSE[R.t],o={in:0,n:0};for(let i=0;i<6;i++){const w=-H.l+1+i*(2*H.l-2)/5,p=toW(R,-(H.w+.9),w);tPut(p[0],p[1],R.yaw+PI);INM.prone=1;goF(70,{});for(let j=0;j<40;j++){IN.yaw+=.16;goF(6,{fwd:j%3?1:0});for(const k of['hea','anL','anR','pel']){const q=toLoc(R,me.rig.w[k][0],me.rig.w[k][2]);o.n++;if(abs(q[0])<H.w-.02&&abs(q[1])<H.l-.02&&!(R.t=='barn'))o.in++}}}INM.prone=0;return{...o,t:R.t}`);
ok(wall.in <= wall.n * .01, `turning round beside a wall, nothing goes through it (${wall.in} of ${wall.n}, ${wall.t})`);
console.log(bad ? `lying: ${bad} FAILED` : 'lying ok'); process.exit(bad ? 1 : 0);
