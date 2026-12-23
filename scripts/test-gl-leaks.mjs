// GPU objects (and what is kept per look) must not pile up over a long session (freeze/memory), in Node without a
// browser (minutes, not the half hour of scripts/test-leaks.mjs). The game's gl is wrapped so every create* hands out a fresh object and
// every delete* of one takes it back, per kind; then:
//  1. a new world, again and again (every night and every trip to the menu loads one: terrain, far hills, water,
//     waterfalls): after the first, the live count of every kind stays flat;
//  2. many different looks (each person's worn kit is built into a GPU mesh, fine and coarse, kept in caches of 24):
//     once the caches are full, more looks must not add buffers or VAOs;
//  3. the colours worked out for each look are kept for a few hundred looks, not for every look ever drawn.
// Usage: node scripts/test-gl-leaks.mjs
import {bootNode} from './lib-node-game.mjs';
let fail = 0;
const bad = m => { console.log('FAIL', m); fail++ };
const g = await bootNode({role: 'h', seed: 5});
const E = g.ev;
E(`{const L=globalThis.__gl={},g0=gl;let n=0;
  gl=new Proxy(g0,{get(t,k){const m=typeof k=='string'&&/^(create|delete)(Buffer|Texture|VertexArray|Framebuffer|Renderbuffer|Program|Shader|Query|Sampler)$/.exec(k);
    if(!m)return g0[k];
    if(m[1]=='create')return()=>{const o={__lk:1,id:++n};L[m[2]]=(L[m[2]]||0)+1;return o};
    return o=>{if(o&&o.__lk==1){o.__lk=2;L[m[2]]--}}}})}0`);
const live = () => JSON.parse(E('JSON.stringify(__gl)'));
const grew = (a, b) => Object.keys(b).filter(k => (b[k] || 0) > (a[k] || 0)).map(k => `${k} ${a[k] || 0} -> ${b[k]}`);

/* 1: worlds */
const codes = ['DUSK7', 'AB12', 'QX9Z', 'MOSS', 'K3RN', 'PINE', 'DUSK7', 'W4TR'];
E(`loadWorld('${codes[0]}');0`);
const w1 = live();
for (const c of codes.slice(1)) E(`loadWorld('${c}');0`);
const w2 = live();
console.log('after one world', JSON.stringify(w1), 'after', codes.length, JSON.stringify(w2));
const gw = grew(w1, w2);
if (gw.length) bad('new worlds leave GPU objects behind: ' + gw.join(', '));

/* 2: looks */
/* 10 faces x 9 hats: every i below 90 is a look of its own */
const look = i => E(`{const A=randAp(rng(${i * 7919 + 13}));A.f=${i % 10};A.hat=${Math.floor(i / 10) % 9};kitLo(A);kitOf(A)}0`);
/* what the caches do not hold: a look with a bare head has fewer buffers than one with a hat, so the plain totals go up
   and down with which looks happen to be kept */
const loose = () => { const l = live(), [v, b] = E('(()=>{let v=0,b=0;for(const C of [kitCache,kitCacheC])for(const m of C.values())if(m.va){v++;b+=(VAOBUF.get(m.va)||[]).length}return v+","+b})()').split(',').map(Number); return {...l, VertexArray: l.VertexArray - v, Buffer: l.Buffer - b} };
let i = 0;
for (; i < 30; i++) look(i);
const k1 = loose(), n1 = E('kitCache.size+","+kitCacheC.size');
for (; i < 54; i++) look(i);
const k2 = loose(), n2 = E('kitCache.size+","+kitCacheC.size');
console.log(`besides the caches, after 30 looks (${n1})`, JSON.stringify(k1), `after 54 (${n2})`, JSON.stringify(k2));
if (n2 != '24,24') bad('the kit caches are not full (' + n2 + '): the test does not reach eviction');
const gk = grew(k1, k2);
if (gk.length) bad('dropped kits leave GPU objects behind: ' + gk.join(', '));
/* 3: the colours of each look (palOf) are kept per look: a session of many looks (new people every night, a
   slider dragged in the character screen) must not keep them all */
E(`for(let i=0;i<2000;i++){const A=randAp(rng(i+1));A.b=i/2000;palOf(A)}0`);
const pc = E('palCache.size');
console.log('looks coloured: 2000, kept', pc);
if (pc > 256) bad(`the colours of every look ever drawn are kept: ${pc}`);
await g.close?.();
if (fail) { console.log(fail + ' problem(s)'); process.exit(1) }
console.log('gl leaks ok');
