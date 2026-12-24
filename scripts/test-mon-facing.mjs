/* The creature attacks where the dot is, whichever way it walks (owner: "change the dot to where it's always pretty much
   the center of the screen and walking toward the camera and attacking makes him turn around, attack where the dot is";
   until then a blow went where the body faced, owner message 180). Logic only, in Node.
   Usage: node scripts/test-mon-facing.mjs   (every weapon and blow: scripts/test-turn-attack.mjs) */
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'm', seed: 5, pre: 'SET.fill=true;SET.max=4;SET.mon=1'}), E = g.E, errs = g.errs;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
await E('S.fp=false;0');
ok(await E(`G.me.mon`) , 'playing the creature');
/* open ground, the others far off and still; the camera looks one way (+z) and the creature walks back toward it */
await E(`{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(i%20-10)*5,z=m.pos[2]+(floor(i/20)-10)*5;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<14)c++});if(waterAt(x,z)!=null||structAt(x,z))c+=99;if(c<bs){bs=c;best=[x,z]}}
 window.__O=best;m.pos=[best[0],terrainH(...best),best[1]];m.yaw=m.look=0;m.vel=[0,0,0];IN.yaw=0;IN.pitch=-.1;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+60+o.id*3,0,best[1]+60];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}
 CAMV.force=null}0`);
const step = n => E(`for(let i=0;i<${n};i++){CAMV.D=[0,-.1,.995];CAMV.pos=add(G.me.pos,[0,3.6,-5.8]);T0+=1/30;logic(1/30)}0`);
await E(`IN.d.back=1;0`); await step(40);
const s = await E(`JSON.stringify({yaw:G.me.yaw,v:hypot(G.me.vel[0],G.me.vel[2]),look:G.me.look,dot:(()=>{const a=aimPoint(G.me);return[a.p[2]-G.me.pos[2],a.p[0]-G.me.pos[0]]})()})`).then(JSON.parse);
ok(Math.abs(Math.abs(s.yaw) - Math.PI) < .5 && s.v > .9, 'walking toward the camera, it faces the camera ' + JSON.stringify(s));
ok(s.dot[0] > .5, 'the dot stays in the middle of the screen, past its back');
/* one person right in front of it, one behind its back (in the middle of the screen); then the blow */
await E(`{const m=G.me,H=hunters(),put=(h,d)=>{h.pos=[m.pos[0],0,m.pos[2]+d];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];for(let i=0;i<4;i++)h.rig.update(h,1/30,surf)};window.__F=H[0].id;window.__B=H[1].id;put(H[0],-2.6);put(H[1],2.6);window.__L=[H[0].life,H[1].life];IN.e.atk=1}0`);
await step(30);
const r = await E(`JSON.stringify([window.__F,window.__B].map((id,i)=>window.__L[i]-G.ents.find(e=>e.id==id).life))`).then(JSON.parse);
ok(r[0] <= 0 && r[1] > 0, 'it turns round and the blow lands on the one under the dot, not the one it walked at (harm ' + r.map(v => Math.round(v)) + ')');
/* going sideways past someone it looks at: the blow still goes for them */
await E(`{const m=G.me,h=G.ents.find(e=>e.id==window.__F),b=G.ents.find(e=>e.id==window.__B);IN.d.back=0;IN.d.right=1;b.pos=[m.pos[0]+70,0,m.pos[2]];b.pos[1]=terrainH(b.pos[0],b.pos[2]);h.pos=[m.pos[0]+70,0,m.pos[2]+9];m.anim=null;m.cd=0;m.pos=[__O[0],terrainH(...__O),__O[1]]}0`);
await step(40);
await E(`{const m=G.me,h=G.ents.find(e=>e.id==window.__F);h.state='ok';h.life=100;h.pos=[m.pos[0]-.4,0,m.pos[2]+2.8];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];for(let i=0;i<4;i++)h.rig.update(h,1/30,surf);window.__y=m.yaw;IN.e.atk=1}0`);
await step(30);
const q = await E(`JSON.stringify([window.__y,100-G.ents.find(e=>e.id==window.__F).life])`).then(JSON.parse);
ok(Math.abs(Math.abs(q[0]) - Math.PI / 2) < .5 && q[1] > 0, 'going sideways, the one it looks at is still hit (it faced ' + q[0].toFixed(2) + ', harm ' + Math.round(q[1]) + ')');
ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
await g.close();
console.log(bad ? 'monster facing: ' + bad + ' FAILED' : 'monster facing ok'); process.exit(bad ? 1 : 0);
