// What carrying looks like, without a browser: each kind of thing at low, medium and high, on the game's own body, from
// the front, the side it is held on and behind, and as you see it yourself (first person, 16:9, looking ahead and down).
// One sheet per kind: rows low, medium, high. Usage: node scripts/probe-carry.mjs [only=rifle,axe] [out=.shots-gp/carry]
//   [move=1 walking | run=1 | crouch=1 | crouch=2 lying flat] [light=torch|flash] [aim=1] [zoom=3]
import {bootNode} from './lib-node-game.mjs';
import {mkdirSync, writeFileSync} from 'node:fs';
import {loadBody, skin, draw, sheet, placeItem, add, mul, norm, KINDS, ALONE, HOLD, STATE} from './lib-held-view.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const OUT = arg('out', '.shots-gp/carry'); mkdirSync(OUT, {recursive: true});
const kinds = arg('only', KINDS.join(',')).split(','), light = arg('light', ''), run = arg('run', ''), move = arg('move', '') || run, crouch = +arg('crouch', '0'), aim = arg('aim', '');
const body = loadBody(), g = await bootNode({role: 'h'}); await g.E(ALONE);
const w = +arg('w', 230), h = +arg('h', 400), fw2 = 460;
const step = n => g.E(`for(let i=0;i<${n};i++){T0+=1/30;${move ? `IN.d.fwd=1;${run ? 'IN.d.run=1;' : ''}` : ''}${aim ? 'IN.rmb=1;' : ''}__aim();logic(1/30)}0`);
for (const k of kinds) {
  const rows = [];
  for (const lv of [0, 1, 2]) {
    const row = [];
    for (const fp of [0, 1]) {
      const lit = k == 'torch' || k == 'flash';
      await g.E(HOLD(lit ? '' : k, lv, {fp, light: lit ? k : light, ltLv: lit ? lv : 1, crouch, ammo: aim})); await step(move ? 37 : 45);
      const st = JSON.parse(await g.E(STATE)), S = skin(body, st.B), its = st.its.map(placeItem);
      const f = [Math.sin(st.yaw), 0, Math.cos(st.yaw)], l = [Math.cos(st.yaw), 0, -Math.sin(st.yaw)], c = [st.pos[0], st.pos[1] + (crouch == 2 ? .3 : crouch ? .75 : 1.0), st.pos[2]];
      if (!fp) for (const D of [norm(add(mul(f, -1), mul(l, .55))), l, norm(add(f, mul(l, -.4)))]) row.push(draw(body, S, its, {w, h, D: add(D, [0, -.12, 0]), c, span: 2.0 * w / h * 1.12 / +arg('zoom', '1')}));
      else {
        const eye = add(st.J.hea, add([0, .1, 0], mul(f, .08)));
        for (const p of [0, -.9]) row.push(draw(body, S, its, {w: fw2, h, eye, D: norm(add(mul(f, Math.cos(p)), [0, Math.sin(p), 0])), hy: .62, hx: 1.1}, b => b == 4 || b == 3 || b == 17));
      }
    }
    /* one size for the sheet: narrow and wide pictures joined into one strip */
    const W = w * 3 + fw2 * 2, o = Buffer.alloc(W * h * 3); let x = 0; for (const p of row) { const pw = p.length / h / 3; for (let y = 0; y < h; y++) p.copy(o, (y * W + x) * 3, y * pw * 3, (y + 1) * pw * 3); x += pw } rows.push([o]);
  }
  writeFileSync(`${OUT}/${k}${light ? '-' + light : ''}${run ? '-run' : move ? '-walk' : ''}${['', '-crouch', '-flat'][crouch]}${aim ? '-aim' : ''}.png`, sheet(rows, w * 3 + fw2 * 2, h));
  console.log(k, 'done');
}
await g.close?.();
