// The whole game (simulation, rigs, ragdolls, AI) in Node without a browser, for frame-by-frame motion tests that
// only need the logic: no WebGL, no page, a fraction of the memory and time of a headless browser. Every browser
// object is a do-nothing stub (as in lib-node-world.mjs); the human model is read from disk. It has the same E()
// as lib-gp's boot(), so a test can run here or in a browser: const g = await bootNode({role: 'h', seed: 7}).
// Pictures still need the browser (lib-gp.mjs).
import {readFileSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export async function bootNode({role = 'h', seed = 0, quality = 'low', day = true, pre = '', bare = false} = {}) {
  const files = readdirSync(join(root, 'src/js')).filter(f => f.endsWith('.js') && !/^99-/.test(f)).sort();
  const js = files.map(f => readFileSync(join(root, 'src/js', f), 'utf8')).join('\n');
  const stub = new Proxy(function () {}, {
    get: (t, k) => k == Symbol.toPrimitive ? () => 0 : k == Symbol.iterator ? function* () {} : k == 'then' ? undefined : k == 'length' ? 0 : stub,
    set: () => true, apply: () => stub, construct: () => stub, has: () => true,
  });
  /* the game's own Math, so a seeded random (seed=N, re-seeded with window.__seed(n)) does not touch Node's */
  const M = Object.create(null); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k];
  let a = seed >>> 0;
  if (seed) M.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
  const errs = [];
  const ctx = {console: {log: (...x) => { if (String(x[0]).startsWith('[t]')) console.log(...x) }, warn: () => {}, error: (...x) => errs.push(x.join(' ')), info: () => {}}, Math: M, Date, JSON, Map, Set, WeakMap, WeakRef, Array, Object, Number, String, Boolean, Symbol, Error, TypeError, Promise, RegExp, Proxy, Reflect,
    Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Uint8ClampedArray, ArrayBuffer, DataView,
    setTimeout: () => 0, clearTimeout: () => 0, setInterval: () => 0, clearInterval: () => 0, requestAnimationFrame: () => 0, performance: {now: () => Date.now()},
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'),
    TextEncoder, TextDecoder, URL: class extends URL { static createObjectURL() { return 'blob:node' } }, URLSearchParams, structuredClone};
  for (const k of ['document', 'navigator', 'localStorage', 'sessionStorage', 'location', 'history', 'screen', 'AudioContext', 'webkitAudioContext', 'WebSocket', 'Image', 'fetch', 'matchMedia', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'Event', 'CustomEvent', 'indexedDB', 'caches', 'visualViewport', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'getComputedStyle', 'ResizeObserver', 'MutationObserver', 'OffscreenCanvas', 'crypto', 'XMLHttpRequest', 'BroadcastChannel', 'Notification']) ctx[k] = stub;
  /* a working storage, so what the game keeps between nights (the history of nights, settings) behaves */
  const mkStore = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)) }, removeItem: k => { m.delete(k) }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size }} };
  ctx.localStorage = mkStore(); ctx.sessionStorage = mkStore();
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.__T = 1;
  ctx.window.__seed = n => { a = n >>> 0 };
  /* the model file the game asks for (human.bin, wild.bin); HUMAN_BIN: another bake of the people */
  ctx.__bin = url => { const u = url.split('?')[0], b = readFileSync(/human\.bin$/.test(u) && process.env.HUMAN_BIN || join(root, u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  vm.createContext(ctx);
  vm.runInContext('{' + js + '\n;globalThis.__E=s=>eval(s)}', ctx, {filename: 'game.js'});
  const ev = s => ctx.__E(s);
  /* bare: only people and what they wear, no world and no night (pictures of clothes start in a moment) */
  if (bare) { ev(`Q=QUAL['${quality}'];initGL(document);CHNB=BN;parseHuman(__bin('assets/models/human.bin'));parseFeet(__bin('assets/models/feet.bin'));0`); return {E: async s => ev(s), ev, errs, close: async () => {}} }
  ev(`loadBin=async u=>__bin(u);Q=QUAL['${quality}'];initGL(document);0`);
  await ev(`(async()=>{reseed(7);await buildAssets(()=>Promise.resolve());return 0})()`);
  if (process.env.MK) pre = `SET.mk='${process.env.MK}';` + pre;   // MK=p: with the Pale One (39b-monsters)
  ev(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';${pre};hostGame(1);startNight();for(let i=0;i<40&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}0`);
  /* nothing here ever un-pauses (no page to see the game) */
  ev('paused=false;TOUCH=false;DEV="kb";try{S.crouchToggle=false}catch(e){}0');
  if (day) ev('window.DAY=1');
  /* as in lib-gp: logic-only frames look along IN.yaw / IN.pitch */
  ev(`window.__aim=()=>{const h=G.me,Y=IN.yaw,P=IN.pitch,D=[Math.sin(Y)*Math.cos(P),Math.sin(P),Math.cos(Y)*Math.cos(P)];CAMV.D=D;CAMV.pos=madd(add(h.pos,[0,1.6,0]),D,-3)};0`);
  if (ev(`G.phase`) != 'play') throw Error('no night: ' + ev('G.phase'));
  return {
    E: async s => { const r = ev(s); return r && typeof r.then == 'function' ? await r : r },
    ev, errs,
    logic: async (frames = 1, dt = 1 / 30) => ev(`for(let i=0;i<${frames};i++){T0+=${dt};logic(${dt})}0`),
    close: async () => { if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exitCode = 1 } },
  };
}
