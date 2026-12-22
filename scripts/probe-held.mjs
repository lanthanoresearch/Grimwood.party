// Held things without a browser: how each weapon or tool sits in a hunter's hands, at rest and through a swing, drawn
// by a tiny software renderer in Node (the body as capsules between the rig's joints, the item from its real mesh, flat
// shaded by its material). For checking grip and orientation (blade edge leading, knife edge down, spear point forward,
// shovel blade down) when the machine is too loaded for headless Chromium. Not the game's look: shapes and directions.
// Usage: node scripts/probe-held.mjs [only=knife,spear] [out=.shots-gp/held] [frames=0,8,11,14,17]
import {bootNode} from './lib-node-game.mjs';
import {mkdirSync, writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const OUT = arg('out', '.shots-gp/held'); mkdirSync(OUT, {recursive: true});
const KINDS = arg('only', 'knife,hatchet,machete,spear,bat,shovel,sledge,pan,rifle,axe,fork,rock').split(',');
const FR = arg('frames', '0,6,9,12,15,20').split(',').map(Number), FP = arg('fp', '0') == '1';

/* --- PNG --- */
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
const crc = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 };
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3) }
  const ch = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
}
/* --- maths --- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const qrot = (q, v) => { const [x, y, z, w] = q, u = [x, y, z], t = mul(cross(u, v), 2); return add(add(v, mul(t, w)), cross(u, t)) };
/* material colours by mesh layer (30-render's prop shader, roughly) */
const COL = l => l == 1 || l == 11 ? [120, 82, 50] : l == 20 ? [130, 128, 125] : l == 21 || l == 22 || l == 24 ? [40, 38, 36] : l == 23 ? [150, 120, 80] : l == 25 ? [215, 215, 205] : l == 26 ? [70, 72, 80] : l == 29 ? [200, 180, 140] : l == 30 ? [120, 50, 25] : [160, 160, 160];

const W = 360, H = 360;
function render(view) {
  const {J, items, right, up, fwd, c} = view, img = Buffer.alloc(W * H * 3), zb = new Float32Array(W * H).fill(-1e9), S = W / (view.span || 2.3);
  for (let i = 0; i < W * H; i++) { const y = floor(i / W); img[i * 3] = 26 + y / H * 20; img[i * 3 + 1] = 30 + y / H * 20; img[i * 3 + 2] = 36 + y / H * 16 }
  /* orthographic, or (view.eye) a first-person perspective from the eyes along -fwd */
  const F = W * .75;
  const P = view.eye ? p => { const v = sub(p, view.eye), z = Math.max(.02, -dot(v, fwd)); return [W / 2 + dot(v, right) / z * F, H / 2 - dot(v, up) / z * F, -z, F / z] }
    : p => { const v = sub(p, c); return [W / 2 + dot(v, right) * S, H / 2 - dot(v, up) * S, dot(v, fwd), S] };
  const L = norm(add(add(mul(fwd, .6), mul(up, .7)), mul(right, -.3)));
  /* the body: discs along capsules, shaded as spheres */
  const caps = [['pel', 'spi', .13], ['spi', 'che', .14], ['che', 'nec', .07], ['nec', 'hea', .06], ['hea', 'hea', .11]];
  for (const s of 'LR') caps.push(['sh' + s, 'el' + s, .05], ['el' + s, 'wr' + s, .04], ['wr' + s, 'ha' + s, .035], ['hi' + s, 'kn' + s, .075], ['kn' + s, 'an' + s, .055], ['an' + s, 'ba' + s, .045], ['che', 'sh' + s, .06]);
  for (const [a, b, r] of caps) {
    if (!J[a] || !J[b] || view.eye && /hea|nec/.test(a + b)) continue;
    for (let t = 0; t <= 1.0001; t += .05) {
      const p = P(add(mul(J[a], 1 - t), mul(J[b], t))), R = r * p[3]; if (view.eye && p[2] > -.05) continue;
      for (let y = Math.max(0, floor(p[1] - R)); y < Math.min(H, p[1] + R); y++) for (let x = Math.max(0, floor(p[0] - R)); x < Math.min(W, p[0] + R); x++) {
        const dx = (x - p[0]) / R, dy = (y - p[1]) / R, q = dx * dx + dy * dy; if (q > 1) continue;
        const dz = Math.sqrt(1 - q), z = p[2] + dz * r, i = y * W + x; if (z <= zb[i]) continue;
        zb[i] = z; const n = add(add(mul(right, dx), mul(up, -dy)), mul(fwd, dz)), k = .35 + .65 * Math.max(0, dot(n, L));
        img[i * 3] = 150 * k; img[i * 3 + 1] = 138 * k; img[i * 3 + 2] = 128 * k;
      }
    }
  }
  /* the items: real triangles */
  for (const it of items) {
    const v = it.v, N = v.length / 12, pts = [], cols = [];
    for (let i = 0; i < N; i++) { const o = i * 12, w = add(qrot(it.q, [v[o] * it.s[0], v[o + 1] * it.s[1], v[o + 2] * it.s[2]]), it.p); pts.push(P(w)); cols.push(v[o + 10]) }
    for (let t = 0; t < it.i.length; t += 3) {
      const A = pts[it.i[t]], B = pts[it.i[t + 1]], C = pts[it.i[t + 2]];
      if (view.eye && (A[2] > -.03 || B[2] > -.03 || C[2] > -.03)) continue;
      const wA = add(qrot(it.q, [v[it.i[t] * 12], v[it.i[t] * 12 + 1], v[it.i[t] * 12 + 2]]), it.p), wB = add(qrot(it.q, [v[it.i[t + 1] * 12], v[it.i[t + 1] * 12 + 1], v[it.i[t + 1] * 12 + 2]]), it.p), wC = add(qrot(it.q, [v[it.i[t + 2] * 12], v[it.i[t + 2] * 12 + 1], v[it.i[t + 2] * 12 + 2]]), it.p);
      let n = norm(cross(sub(wB, wA), sub(wC, wA))); if (dot(n, fwd) < 0) n = mul(n, -1);
      const k = .3 + .7 * Math.abs(dot(n, L)), col = COL(Math.round(cols[it.i[t]]));
      const x0 = Math.max(0, floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
      const y0 = Math.max(0, floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      const d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(d) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const a = ((B[1] - C[1]) * (x + .5 - C[0]) + (C[0] - B[0]) * (y + .5 - C[1])) / d, b = ((C[1] - A[1]) * (x + .5 - C[0]) + (A[0] - C[0]) * (y + .5 - C[1])) / d, cc = 1 - a - b;
        if (a < -.01 || b < -.01 || cc < -.01) continue;
        const z = a * A[2] + b * B[2] + cc * C[2] + .02, i = y * W + x; if (z <= zb[i]) continue;
        zb[i] = z; img[i * 3] = col[0] * k; img[i * 3 + 1] = col[1] * k; img[i * 3 + 2] = col[2] * k;
      }
    }
  }
  return img;
}
const floor = Math.floor;

const g = await bootNode({role: 'h'});
await g.E(`window.__NOPOST=1;(()=>{const m=G.me;for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[m.pos[0]+80+o.id*3,0,m.pos[2]+80];o.pos[1]=terrainH(o.pos[0],o.pos[2])}return 0})()`);
const meshOf = `{knife:knifeMesh,hatchet:hatchetMesh,machete:macheteMesh,spear:spearMesh,bat:batMesh,shovel:shovelMesh,sledge:sledgeMesh,pan:panMesh,rifle:rifleMesh,axe:axeMesh,fork:forkMesh,shotgun:shotgunMesh,revolver:revolverMesh,bar:barMesh,stick:clubMesh,torch:torchMesh,flash:flashMesh}`;
for (const k of KINDS) {
  await g.E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.act=null;m.use=null;m.en=100;m.vel=[0,0,0];m.yaw=m.look=0;m.pitch=0;IN.yaw=0;IN.pitch=0;IN.d={};IN.e={};S.fp=${FP ? 1 : 0};m.fpv=${FP ? 1 : 0};m.rig.first=${FP ? 1 : 0};m.lt=null;m.tool={id:G.nid++,k:'${k}'${k == 'rifle' ? ',ammo:0,dry:1' : ''}};refreshHold(m);for(let i=0;i<30;i++){T0+=1/30;logic(1/30)}return 0})()`);
  let f = 0;
  for (const want of FR) {
    if (want > 0 && f == 0) await g.E(`IN.e.atk=1;0`);
    while (f < want) { await g.E(`T0+=1/30;logic(1/30);0`); f++ }
    const st = JSON.parse(await g.E(`(()=>{const m=G.me,W=m.rig.w,J={};for(const q in W)if(Array.isArray(W[q])&&W[q].length==3)J[q]=W[q];const p=[];heldProps(m,p);const M=${meshOf};const its=p.filter(x=>x.m!='torch').map(x=>{const f=M[x.m]||(x.m=='rock1'?null:null);if(!f)return null;const ms=f();return{v:Array.from(ms.v),i:ms.i,p:x.p,q:x.q,s:x.s||[1,1,1]}}).filter(Boolean);return JSON.stringify({J,its,yaw:m.yaw})})()`));
    const fw = [Math.sin(st.yaw), 0, Math.cos(st.yaw)], lf = [Math.cos(st.yaw), 0, -Math.sin(st.yaw)], c = add(st.J.che, [0, -.25, 0]);
    /* the camera looking along vd (level): from the person's right side, and from their front-right */
    const mk = vd => ({J: st.J, items: st.its, right: norm(cross(vd, [0, 1, 0])), up: [0, 1, 0], fwd: mul(vd, -1), c});
    if (FP) {
      /* what you see: from the eyes, looking ahead and a little down, and looking well down */
      const eye = add(st.J.hea, add(mul(fw, .09), [0, .03, 0]));
      const lk = p => { const d = norm(add(fw, [0, p, 0])); return {J: st.J, items: st.its, eye, fwd: mul(d, -1), right: norm(cross(d, [0, 1, 0])), up: norm(cross(norm(cross(d, [0, 1, 0])), d)), c} };
      const ps = [render(lk(-.15)), render(lk(-1.2))], both = Buffer.alloc(W * 2 * H * 3);
      for (let y = 0; y < H; y++) ps.forEach((q, j) => q.copy(both, (y * W * 2 + W * j) * 3, y * W * 3, (y + 1) * W * 3));
      writeFileSync(`${OUT}/${k}-fp-f${String(want).padStart(2, '0')}.png`, png(W * 2, H, both)); continue;
    }
    const a = render(mk(lf)), b = render(mk(norm(add(mul(fw, -1), mul(lf, .9)))));
    /* close up on the hand that holds it, from the front-right and from above-front */
    const hd = st.J.haR, zc = {...mk(norm(add(mul(fw, -1), mul(lf, .9)))), c: add(hd, mul(fw, .25)), span: .9};
    const z2 = render(zc), D = norm([0, -1, .0001]), z3 = render({J: st.J, items: st.its, right: [-Math.cos(st.yaw), 0, Math.sin(st.yaw)], up: fw, fwd: [0, 1, 0], c: add(hd, mul(fw, .3)), span: 1.3});
    const ps = [a, b, z2, z3], n = ps.length, both = Buffer.alloc(W * n * H * 3);
    for (let y = 0; y < H; y++) ps.forEach((q, j) => q.copy(both, (y * W * n + W * j) * 3, y * W * 3, (y + 1) * W * 3));
    writeFileSync(`${OUT}/${k}-f${String(want).padStart(2, '0')}.png`, png(W * n, H, both));
  }
  console.log(k, 'done');
}
await g.close?.();
