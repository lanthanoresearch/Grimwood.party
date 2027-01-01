// A picture for everything there is to pick on the character screen (src/js/93d-thing-pics.js; owner messages 144, 145):
// every choice has its picture in assets/ui/things.webp or is plainly nothing, its own short word, and stands on the page
// it belongs to: goggles with the face things, the helmet with the hats. A new hat without a picture fails here:
// run scripts/bake-thing-pics.mjs. Usage: node scripts/build.mjs && node scripts/test-thing-pics.mjs
import {bootNode} from './lib-node-game.mjs';
import {readFileSync} from 'node:fs'; import {createHash} from 'node:crypto'; import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath} from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url))), G = await bootNode({bare: true}), J = s => JSON.parse(G.ev(`JSON.stringify(${s})`));
let fails = 0; const check = (c, s) => { console.log((c ? '  ok   ' : '  FAIL ') + s); if (!c) fails++ };
const F = J(`lookFields().filter(f=>f.type=='gear').map(f=>({k:f.k,g:f.group,C:[...(f.list||f.opts.map((_,i)=>i)).map(i=>[f.k,i]),...(f.also?f.also[1].map(i=>[f.also[0],i]):[]),...((f.more||[]).flatMap(([k,a])=>a.map(i=>[k,i])))].map(([k,i])=>({i,n:APN[k][i],pic:picKeyOf(k,i),w:(THWORD[k]||[])[i]||APN[k][i]}))}))`), T = J('THPIC');
const C = F.flatMap(f => f.C.map(c => ({...c, f: f.k, first: c.i == 0 || /^(None|Nothing)/.test(c.n)})));
console.log(`  ${F.length} lists, ${C.length} choices, ${T.of.length} pictures`);
const miss = C.filter(c => c.pic ? !T.of.includes(c.pic) : !c.first); check(!miss.length, 'every choice has a picture' + miss.map(c => ` [${c.f} ${c.n}]`).join(''));
const long = C.filter(c => !c.w || c.w.length > 10 || c.w.split(' ').length > 2); check(!long.length, 'and a short word' + long.map(c => ` [${c.f} ${c.n}: ${c.w}]`).join(''));
const same = F.filter(f => new Set(f.C.map(c => c.w)).size != f.C.length || new Set(f.C.map(c => c.pic)).size != f.C.length); check(!same.length, 'no two alike in one list' + same.map(f => ' ' + f.k));
const b = readFileSync(join(root, 'assets/ui/things.webp')), W = b.readUInt16LE(b.indexOf('VP8L') > 0 ? 0 : b.indexOf(Buffer.from([0x9d, 0x01, 0x2a])) + 3) & 0x3fff, H = b.readUInt16LE(b.indexOf(Buffer.from([0x9d, 0x01, 0x2a])) + 5) & 0x3fff;
check(W == T.w * T.cols && H == T.h * Math.ceil(T.of.length / T.cols), `the file is laid out as the page expects (${W} x ${H})`);
check(createHash('sha256').update(b).digest('hex').slice(0, 6) == T.v, 'its address belongs to what is in it (else browsers keep the old one)');
/* a cell that is in the list but empty shows a blank button: every picture must have visible pixels (flare, flare gun, giant coat were blank) */
const br = await createRequire(import.meta.url)('playwright').chromium.launch();
try {
  const cover = await br.newPage().then(pg => pg.evaluate(async ({u, w, h, cols, n}) => {
    const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0); const out = [];
    for (let i = 0; i < n; i++) { const d = g.getImageData((i % cols) * w, Math.floor(i / cols) * h, w, h).data; let k = 0, soft = 0; const tones = new Set(); for (let q = 0; q < d.length; q += 4) { if (d[q + 3] > 40) { k++; tones.add((d[q] >> 3) + ',' + (d[q + 1] >> 3) + ',' + (d[q + 2] >> 3)) } if (d[q + 3] > 5 && d[q + 3] < 250) soft++ } out.push({ink: k, tones: tones.size, soft}) }
    return out;
  }, {u: 'data:image/webp;base64,' + b.toString('base64'), w: T.w, h: T.h, cols: T.cols, n: T.of.length}));
  const blank = T.of.filter((k, i) => cover[i].ink < 60); check(!blank.length, 'every picture in the sheet has visible ink' + (blank.length ? ' [blank: ' + blank.join(', ') + ']' : ''));
  const three = ['flaregun', 'flare', 'ol8'].map(k => [k, cover[T.of.indexOf(k)]]);
  check(three.every(([k, c]) => c.ink >= 200), 'the flare gun, flares and giant coat pictures are clearly drawn');
  check(three.every(([k, c]) => c.tones >= 100 && c.soft >= 100), 'and are shaded 3D renders like the older pictures' + three.map(([k, c]) => ` [${k}: ${c.tones} tones, ${c.soft} soft edges]`).join(''));
} finally { await br.close() }
const on = k => F.find(f => f.k == k);
const has = (k, L) => L.every(x => on(k).C.some(c => c.pic == x));
check(on('f').g == 'mask' && has('f', ['nvg', 'thg']) && !has('f', ['f2', 'f3', 'f4', 'f9']), 'night vision and heat goggles are in the list with the masks and glasses, not the whole-head masks');
check(on('hat').g == 'head' && has('hat', ['helm', 'hat1', 'f2', 'f3', 'f4', 'f9']) && !has('hat', ['nvg']), 'the helmet and the whole-head masks are in the list with the hats, and no goggles there');
check(on('ol').g == 'top' && has('ol', ['ol2', 'ol6']) && has('bo', ['flaregun', 'flare', 'decoy']) && !has('st', ['decoy']) && on('hp').C.map(c => c.pic).join() == 'revolver,shotgun,rifle', 'the ghillie suit and the cloak with the coats, three things to pull out on the belt, three guns');
await G.close(); console.log(fails ? `FAILED (${fails})` : 'all ok'); process.exit(fails ? 1 : 0);
