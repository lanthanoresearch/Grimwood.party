// A picture for everything there is to pick on the character screen (src/js/93d-thing-pics.js; owner messages 144, 145):
// every choice has its picture in assets/ui/things.webp or is plainly nothing, its own short word, and stands on the page
// it belongs to: goggles with the face things, the helmet with the hats. A new hat without a picture fails here:
// run scripts/bake-thing-pics.mjs. Usage: node scripts/build.mjs && node scripts/test-thing-pics.mjs
import {bootNode} from './lib-node-game.mjs';
import {readFileSync} from 'node:fs'; import {createHash} from 'node:crypto'; import {dirname, join} from 'node:path'; import {fileURLToPath} from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url))), G = await bootNode({bare: true}), J = s => JSON.parse(G.ev(`JSON.stringify(${s})`));
let fails = 0; const check = (c, s) => { console.log((c ? '  ok   ' : '  FAIL ') + s); if (!c) fails++ };
const F = J(`lookFields().filter(f=>f.type=='gear').map(f=>({k:f.k,g:f.group,pow:!!f.pow,C:(f.list||f.opts.map((_,i)=>i)).map(i=>({i,n:f.opts[i],pic:picKeyOf(f.k,i),w:(THWORD[f.k]||[])[i]||f.opts[i]}))}))`), T = J('THPIC');
const C = F.flatMap(f => f.C.map(c => ({...c, f: f.k, first: c.i == 0 || /^(None|Nothing)/.test(c.n)})));
console.log(`  ${F.length} lists, ${C.length} choices, ${T.of.length} pictures`);
const miss = C.filter(c => c.pic ? !T.of.includes(c.pic) : !c.first); check(!miss.length, 'every choice has a picture' + miss.map(c => ` [${c.f} ${c.n}]`).join(''));
const long = C.filter(c => !c.w || c.w.length > 10 || c.w.split(' ').length > 2); check(!long.length, 'and a short word' + long.map(c => ` [${c.f} ${c.n}: ${c.w}]`).join(''));
const same = F.filter(f => new Set(f.C.map(c => c.w)).size != f.C.length || new Set(f.C.map(c => c.pic)).size != f.C.length); check(!same.length, 'no two alike in one list' + same.map(f => ' ' + f.k));
const b = readFileSync(join(root, 'assets/ui/things.webp')), W = b.readUInt16LE(b.indexOf('VP8L') > 0 ? 0 : b.indexOf(Buffer.from([0x9d, 0x01, 0x2a])) + 3) & 0x3fff, H = b.readUInt16LE(b.indexOf(Buffer.from([0x9d, 0x01, 0x2a])) + 5) & 0x3fff;
check(W == T.w * T.cols && H == T.h * Math.ceil(T.of.length / T.cols), `the file is laid out as the page expects (${W} x ${H})`);
check(createHash('sha256').update(b).digest('hex').slice(0, 6) == T.v, 'its address belongs to what is in it (else browsers keep the old one)');
const on = k => F.find(f => f.k == k);
check(on('fg').g == 'mask' && on('fg').pow && on('fg').C.map(c => c.pic).join() == ',nvg,thg', 'night vision and heat goggles are with the face things');
check(on('sg').g == 'head' && on('sg').C.map(c => c.pic).join() == ',helm', 'the helmet is with the hats, and no goggles there');
await G.close(); console.log(fails ? `FAILED (${fails})` : 'all ok'); process.exit(fails ? 1 : 0);
