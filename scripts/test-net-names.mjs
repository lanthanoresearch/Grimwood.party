// What a guest is told about somebody is what the host has (owner messages 271, 283: whoever had a gun on the back was invisible
// to everybody but the host, because two things went over the line under one name). Every name in packEnt is used once, and
// somebody with every kind of thing in hand and on the back still has a whole body after the trip. Usage: node scripts/test-net-names.mjs
import fs from 'fs';
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const s = fs.readFileSync(new URL('../src/js/70-net.js', import.meta.url), 'utf8'), i = s.indexOf('function packEnt'), body = s.slice(i, s.indexOf('return o}', i));
const names = t => { const out = []; let d = 0, st = true; for (let j = 0; j < t.length; j++) { const c = t[j]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (!d && c == ',') { st = true; continue } if (!d && st) { const m = /^\s*(?:\/\*.*?\*\/)?\s*([A-Za-z_]\w*)\s*:/.exec(t.slice(j)); if (m) { out.push(m[1]); st = false; j += m[0].length - 1 } } } return out };
const cut = (a, b) => { const k = body.indexOf(a); return k < 0 ? '' : body.slice(k + a.length, body.indexOf(b, k)) };
const A = names(cut('{const o={', '};if(e.mon)')), M = names(cut('Object.assign(o,{', '});else')), H = names(cut('});else Object.assign(o,{', '});return'));
ok(A.length > 15 && M.length > 15 && H.length > 30, `names read: ${A.length} for all, ${M.length} for monsters, ${H.length} for people`);
for (const [n, K] of [['monsters', [...A, ...M]], ['people', [...A, ...H]]]) { const two = [...new Set(K.filter((k, j) => K.indexOf(k) != j))]; ok(!two.length, n + ': every name is used once ' + two.join(' ')) }
const g = await bootNode({role: 'h', seed: 5});
const r = JSON.parse(g.ev(`(()=>{const h=hunters()[1],L=[];for(const e of G.ents)if(e!==h){e.ai=null;e.pos=[h.pos[0]+60,h.pos[1],h.pos[2]+60]}h.ai=null;
 for(const back of [null,'shotgun'])for(const tool of [null,'stick','axe','shotgun','revolver'])for(const lt of [null,'torch','flash'])for(const b of [0,1]){
  Object.assign(h,{state:'ok',tool:tool&&{id:G.nid++,k:tool,ammo:2},back:back&&{id:G.nid++,k:back,ammo:2},lt:lt&&{id:G.nid++,k:lt,lit:1,fuel:200},bmp:b,bms:-1});
  unpack(JSON.parse(JSON.stringify(packEnt(h))),1);const same=h.bms==-1&&(h.back?h.back.k:null)==back&&(h.tool?h.tool.k:null)==tool&&(h.lt?h.lt.k:null)==lt;
  for(let i=0;i<4;i++){T0+=1/30;h.rig.update(h,1/30,surf)}let whole=true;for(const v of h.rig.B)if(!isFinite(v)){whole=false;break}L.push([[tool||'nothing',back?'gun on the back':'',lt||'',b?'bumped':''].filter(Boolean).join(', '),same,whole])}return JSON.stringify(L)})()`));
const x = r.filter(q => !q[1]), y = r.filter(q => !q[2]);
ok(!x.length, `${r.length} ways to be loaded: the guest has what the host has` + (x.length ? ': not with ' + x.slice(0, 3).map(q => q[0]).join(' | ') : ''));
ok(!y.length, 'and the body is whole every time' + (y.length ? `: GONE in ${y.length}, first with ` + y.slice(0, 3).map(q => q[0]).join(' | ') : ''));
if (g.errs.length) { bad++; console.log('FAIL ' + String(g.errs[0]).slice(0, 300)) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
