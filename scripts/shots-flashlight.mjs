// Pictures of the flashlight at its three heights at night: your own eyes (standing, looking down, running), and from outside
// (whole person from the front quarter, the side and behind, and the hand close up). Prints where the hand and the lens are.
// Usage: node scripts/shots-flashlight.mjs [out=.shots-gp/flashlight] [only=fp,tp,hand,odd] [lv=0,1,2] [w=960] [h=600]
//        plain=1: without a browser, plain colours, no night, in seconds (lib-draw-node): for the pose itself
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'fp,tp,hand').split(','), LV = arg('lv', '0,1,2').split(',').map(Number), L = ['low', 'side', 'raised'];
const plain = !!+arg('plain', '0'), g = plain ? await plainG() : await boot({out: arg('out', '.shots-gp/flashlight'), role: 'h', w: +arg('w', 960), h: +arg('h', 600), day: false, quality: 'med', seed: 7});
await g.E(`window.__NOPOST=1;(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
  h.lt={id:777,k:'flash',fuel:FLASH_T,lit:1};h.tool=null;refreshHold(h);h.yaw=0;IN.yaw=${arg('yaw', '0')};IN.pitch=-.05;G.t=G.len*.3;WX.force=.4;h.ap={...h.ap,ol:0,bp:0};window.__P0=[...h.pos];return 0})()`);
/* the same calls as lib-gp's, drawn in Node */
async function plainG() {
  const {bootNode} = await import('./lib-node-game.mjs'), {drawer} = await import('./lib-draw-node.mjs'), {mkdirSync} = await import('node:fs'), n = await bootNode({role: 'h', seed: 7}), out = arg('out', '.shots-gp/flashlight'), D = await drawer(n), w = +arg('w', 330), h = +arg('h', 340); mkdirSync(out, {recursive: true}); let v = null;
  await n.E(`window.__aim=()=>{const h=G.me,Y=IN.yaw,P=IN.pitch,D=[Math.sin(Y)*Math.cos(P),Math.sin(P),Math.cos(Y)*Math.cos(P)];CAMV.D=D;CAMV.pos=madd(add(h.pos,[0,1.6,0]),D,-3)};0`);
  return {E: s => n.E(s), camFree: () => { v = null }, tick: async () => {}, shot: async m => { await D.shot(`${out}/${m}.png`, v ? {...v, w, h} : {own: 1, w, h}) }, close: async () => {},
    camAt: async (t, y, d, fov = .5, p = -.15) => { v = await n.E(`(()=>{const t=${t},y=${y},D=norm([-Math.sin(y),${p},-Math.cos(y)]);return{from:madd(t,D,-${d}),at:t,fov:${fov}}})()`) }};
}
const set = (lv, fp, pitch, keys, pre = '') => g.E(`${pre};{const h=G.me;h.pos=[...__P0];h.vel=[0,0,0];h.state='ok';h.st=0;h.use=h.act=null;h.en=enMax(h);h.life=maxLife(h);h.yaw=h.look=IN.yaw}S.fp=${fp};torchLevel();TQ.lv=${lv};IN.pitch=${pitch};IN.d=${keys};IN.rmb=!!IN.d.aim;CAMV.force=null;for(let i=0;i<${/run/.test(keys)?34:70};i++){T0+=1/30;{const[c,D]=camFor(G.me,1/30);CAMV.pos=c;CAMV.D=D}if(!S.fp)__aim();logic(1/30)}0`);
const at = async n => console.log(n, await g.E(`(()=>{const e=G.me,W=e.rig.w,s=e.hold[0]&&e.hold[0].r=='light'?'L':'R',f=v=>v.map(x=>+x.toFixed(2)).join(' ');return 'hand over the ground '+(W['ha'+s][1]-e.pos[1]).toFixed(2)+', out and ahead of the head '+f(sub(W['ha'+s],W.hea))+', shines '+f(W['gr'+s])+(S.fp?', in view '+f((()=>{const d=sub(W['ha'+s],CAMV.pos),z=dot(d,CAMV.D);return[dot(d,CAMV.rt)/z/CAMV.hx,dot(d,CAMV.up)/z/CAMV.hy,z]})()):'')})()`));
for (const lv of LV) {
  if (ONLY.includes('fp')) for (const [n, p, k] of [['ahead', -.05, '{}'], ['down', -.95, '{}'], ['up', .5, '{}'], ['walk', -.05, '{fwd:1}'], ['run', -.05, '{fwd:1,run:1}']]) {
    await set(lv, true, p, k); await g.camFree(); await g.tick(2, 1 / 30); await g.shot(`own-${lv}-${L[lv]}-${n}`); await at(`${L[lv]} own ${n}`);
  }
  if (ONLY.includes('tp')) for (const [n, a, k] of [['front', 'G.me.yaw+.7', '{}'], ['side', 'G.me.yaw+1.6', '{}'], ['back', 'G.me.yaw+2.6', '{}'], ['run', 'G.me.yaw+1.2', '{fwd:1,run:1}']]) {
    await set(lv, false, -.05, k); await g.camAt(`add(G.me.pos,[0,1.05,0])`, a, 3, .5, -.1); await g.tick(1, .0001); await at(`${L[lv]} ${n}`); await g.shot(`out-${lv}-${L[lv]}-${n}`);
  }
  if (ONLY.includes('hand')) { await g.E('window.DAY=1;0'); await set(lv, false, -.05, '{}'); for (const [n, a] of [['a', 'G.me.yaw+.9'], ['b', 'G.me.yaw+1.9']]) { await g.camAt(`G.me.rig.w[G.me.hold[0]&&G.me.hold[0].r=='light'?'haL':'haR']`, a, .8, .5, -.12); await g.tick(1, .0001); await g.shot(`hand-${lv}-${L[lv]}-${n}`) } await g.E('window.DAY=0;0') }
}
if (ONLY.includes('odd')) {
  const gun = `G.me.tool={id:71,k:'revolver',ammo:6};refreshHold(G.me)`;
  for (const lv of LV) { await set(lv, false, -.05, '{aim:1}', gun); await g.camAt(`add(G.me.pos,[0,1.1,0])`, 'G.me.yaw+.8', 2.8, .5, -.1); await g.tick(1, .0001); await g.shot(`gun-${lv}-${L[lv]}-out`);
    await set(lv, true, -.05, '{aim:1}'); await g.camFree(); await g.tick(2, 1 / 30); await g.shot(`gun-${lv}-${L[lv]}-own`) }
  for (const lv of [0, 2]) { await set(lv, false, -.05, '{}', `IN.d={};G.me.tool=null;refreshHold(G.me);IN.st=1`); await g.camAt(`add(G.me.pos,[0,.8,0])`, 'G.me.yaw+.9', 2.8, .5, -.1); await g.tick(1, .0001); await g.shot(`crouch-${lv}-${L[lv]}`) }
  await g.E('IN.st=0;0');
}
await g.close();
