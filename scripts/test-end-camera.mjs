// The end of the night (owner message 158): the monster walks off beside the camera, never through it, and nobody else stands in it either.
// Node only, several woods and places. Usage: node scripts/test-end-camera.mjs
import {nodeNight} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
for (const seed of ['ENDA', 'ENDB']) {
  const N = nodeNight({role: 'h', seed, pre: "SET.opt.mode='esc';SET.max=4;SET.mon=1"}), E = N.E;
  const run = (won, k) => JSON.parse(E(`{const m=G.ents.find(e=>e.mon),a=${k}*2.1,r=70+30*${k};let x=sin(a)*r,z=cos(a)*r;for(let i=0;i<40&&worldAvoid(x,z);i++){x+=5;z+=3}
    G.phase='play';G.shown=0;G.R=null;G.winner='${won}';m.state='ok';m.pos=[x,terrainH(x,z),z];m.yaw=m.look=a;let j=0;
    for(const e of G.ents)if(!e.mon){if('${won}'=='monster')e.state='dead';else{e.state='ok';e.life=90;const b=j++*1.6;e.pos=[x+sin(b)*(2+j),0,z+cos(b)*(2+j)];e.pos[1]=terrainH(e.pos[0],e.pos[2])}}
    startRise();let mn=99,pn=99,walk=[...m.pos],jump=0,L=null;for(let i=0;i<360;i++){const c=riseCam(1/30);if(G.phase!='rise')break;const d=hypot(c.cam[0]-m.pos[0],c.cam[2]-m.pos[2]);mn=min(mn,d);for(const e of G.ents)if(!e.mon&&alive(e))pn=min(pn,hypot(c.cam[0]-e.pos[0],c.cam[2]-e.pos[2]));if(L)jump=max(jump,dist(L,c.cam));L=c.cam}
    JSON.stringify({mn,pn,go:dist2(walk,m.pos),jump})}`));
  for (let k = 0; k < 3; k++) { const a = run('monster', k), b = run('people', k);
    ok(a.mn > 2.5, `${seed} ${k}: the monster won: it stays ${a.mn.toFixed(1)} m from the camera`); ok(a.go > 2.5, `${seed} ${k}: and walks off a little, then stands (92aa; ${a.go.toFixed(1)} m)`);
    ok(b.mn > 2.5 && b.pn > .75, `${seed} ${k}: people live: monster ${b.mn.toFixed(1)} m, nearest person ${b.pn.toFixed(1)} m`); ok(a.jump < .35, `${seed} ${k}: the camera moves smoothly (${a.jump.toFixed(2)} m a frame)`); }
}
process.exit(fails ? 1 : 0);
