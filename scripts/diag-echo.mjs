// Diagnostic: the Pale One's sound sight in a real page, step by step, with timings (finds where a frame stalls).
// Usage: node scripts/diag-echo.mjs [out]
import {boot} from './lib-gp.mjs';
const out = process.argv[2] || '.diag-echo';
const g = await boot({out, role: 'm', w: 400, h: 225, day: false, quality: 'low', pre: "SET.mon=1;SET.mk=['p','b']"});
const t0 = Date.now(), T = async (what, s) => { const r = await g.E(s); console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', what, r) };
await T('people near', `(()=>{const m=G.me;for(const o of G.ents)if(o!==m)o.ai=null;const H=hunters();H.forEach((h,i)=>{setState(h,'ok');h.vel=[0,0,0];h.pos=[m.pos[0]+(i-1)*5,0,m.pos[2]+12+i*6];h.pos[1]=terrainH(h.pos[0],h.pos[2])});IN.yaw=0;IN.pitch=-.1;m.yaw=m.look=0;return H.length})()`);
await T('emit step', `(()=>{const h=hunters()[0];emit('snd',{n:'step',p:[...h.pos],v:1,id:h.id});return ECHO.r.length})()`);
await T('logic 1', `(()=>{T0+=1/30;logic(1/30);return ECHO.r.length})()`);
const {writeFileSync} = await import('node:fs');
const still = await g.E(`(()=>{ECHO.r.length=0;tick(1/30);return canvas.toDataURL('image/png')})()`);
writeFileSync(out + '/still.png', Buffer.from(still.split(',')[1], 'base64')); console.log('saved still');
for (let k = 0; k < 3; k++) {
  await T('steps+logic', `(()=>{for(const h of hunters())emit('snd',{n:'step',p:[...h.pos],v:1,id:h.id});for(let i=0;i<4;i++){T0+=1/30;logic(1/30)}return ECHO.r.length})()`);
}
await T('shot', `(()=>{const h=hunters()[1];emit('shot',{p:add(h.pos,[0,1.4,0]),d:[0,0,-1],sg:1,id:h.id});T0+=.05;logic(.05);return 1})()`);
const d = await g.E(`(()=>{tick(1/30);return canvas.toDataURL('image/png')})()`);
writeFileSync(out + '/waves.png', Buffer.from(d.split(',')[1], 'base64')); console.log('saved waves');
await g.close();
