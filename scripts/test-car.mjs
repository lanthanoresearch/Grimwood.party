/* The old car (message 195): shots and thrown things go through its open windows and stop at its metal; what lands inside
   lies inside; you stand on it, never in it. Usage: node scripts/test-car.mjs */
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 4}); let bad = 0;
const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
const R = JSON.parse(g.ev(`(()=>{const out={};const s=REGL.find(r=>r.t=='wreck');if(!s)return '{"no":1}';out.road=PROPS_CARS().length;
 const W=(u,y,w)=>{const[x,z]=toW(s,u,w);return[x,s.h+y,z]};
 const ray=(a,b)=>{const A=W(...a),B=W(...b),d=sub(B,A),l=len(d);return solidRay(A,mul(d,1/l),l)};
 out.win=[[-3,1.12,-.6],[-3,1.15,.1],[-3,1.18,-.1]].map(a=>ray(a,[3,a[1],a[2]]));            /* straight across */
 out.front=ray([-.05,1.24,4],[-.05,1.18,-4]);
 out.metal=[[-3,.6,-.6],[-3,.7,.4],[-3,.5,2.0],[-3,.7,-1.9]].map(a=>ray(a,[3,a[1],a[2]]));
 out.roof=ray([0,4,-.3],[0,.5,-.3]);
 /* rocks thrown at the window and at the door, from the far side */
 const me=G.me;const thr=(a,b,v,k='rock')=>{const A=W(...a),B=W(...b),d=norm(sub(B,A));const it={k,id:90000+(thr.n=(thr.n||0)+1),p:[...A],v:mul(d,v),thr:1,by:me.id,w:2,fly:1,d:[1,0,0]};G.items.push(it);let through=0;for(let i=0;i<900&&it.fly;i++){bodyStep(it,1/60);const[u,w]=toLoc(s,it.p[0],it.p[2]);if(u>1.3)through=1}const[u,w]=toLoc(s,it.p[0],it.p[2]);G.items.pop();return{u:+u.toFixed(2),y:+(it.p[1]-s.h).toFixed(2),w:+w.toFixed(2),through,fly:it.fly}};
 out.thru=[-.7,.12,.2].map(w=>thr([-2.6,1.16,w],[0,1.26,w],18));out.in=[-.7,.1].map(w=>thr([-1.5,1.25,w],[-.2,1.2,w],4.2));out.door=[-.6,.3].map(w=>thr([-3,.75,w],[0,.72,w],14));out.axe=thr([-2.6,1.16,.2],[0,1.26,.2],18,'axe');
 /* a person stands on it at the right heights, and is kept out of its side */
 const st=(u,w,y)=>+(surf(...(([x,,z])=>[x,z])(W(u,0,w)),s.h+y)-s.h).toFixed(2);out.st=[st(0,1.6,1.2),st(0,-.3,1.8),st(0,-1.9,1.2)];
 const c=collide(W(-.8,.1,-.4),.3),[cu]=toLoc(s,c[0],c[2]);out.cu=+cu.toFixed(2);return JSON.stringify(out)})()`.replace('PROPS_CARS()', "[...PGRID.values()].flat().filter(p=>p.k=='car')")));
if (R.no) console.log('no old car on this map'); else {
  ok(R.win.every(t => t == null) && R.front == null, `shots go through the open windows, across and from the front (${JSON.stringify([...R.win, R.front])})`);
  ok(R.metal.every(t => t != null && t < 2.6) && R.roof != null && R.roof < 2.8, `and stop at doors, wings, boot and roof (${R.metal.map(t => t && t.toFixed(2))}, roof ${R.roof && R.roof.toFixed(2)})`);
  ok(R.thru.every(q => q.through) && R.axe.through, `a rock or an axe thrown through a window comes out of the other side (${JSON.stringify(R.thru)} ${JSON.stringify(R.axe)})`);
  ok(R.in.every(q => Math.abs(q.u) < .85 && q.w > -1.25 && q.w < .8 && q.y > .25 && q.y < 1 && !q.fly), `one tossed in stays lying inside (${JSON.stringify(R.in)})`);
  ok(R.door.every(q => !q.through && q.u < -.85), `one thrown at the door bounces off (${JSON.stringify(R.door)})`);
  ok(R.st[0] > .85 && R.st[0] < 1 && R.st[1] > 1.35 && R.st[1] < 1.45 && R.st[2] > .8 && R.st[2] < 1, `you stand on the bonnet, the roof and the boot (${R.st})`);
  ok(R.cu < -1.1, `nobody walks into its side (kept at ${R.cu})`);
}
console.log(bad ? `car: ${bad} FAILED` : 'car ok'); process.exit(bad ? 1 : 0);
