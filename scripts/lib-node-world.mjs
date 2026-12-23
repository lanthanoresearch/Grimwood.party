// Loads the game's world code (terrain, layout, rivers, water queries, props) into Node without a browser,
// for fast, light numerical tests of the land and the water. Every browser object is a do-nothing stub;
// the boot script is left out. Usage: const W = await nodeWorld(); W.gen(seedCode, land); W.ev('terrainH(0,0)')
import {readFileSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export function nodeWorld({seed, keep} = {}) {
  /* seed: a number makes Math.random repeatable (the AI tests replay a night exactly) */
  let M = Math;
  if (seed != null) { let a = seed >>> 0; M = Object.create(Math); M.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  const files = readdirSync(join(root, 'src/js')).filter(f => f.endsWith('.js') && !/^99-/.test(f)).sort();
  const js = files.map(f => readFileSync(join(root, 'src/js', f), 'utf8')).join('\n');
  /* a stub that is every object, function and value at once */
  const stub = new Proxy(function () {}, {
    get: (t, k) => k == Symbol.toPrimitive ? () => 0 : k == Symbol.iterator ? function* () {} : k == 'then' ? undefined : k == 'length' ? 0 : stub,
    set: () => true, apply: () => stub, construct: () => stub, has: () => true,
  });
  const ctx = {console, Math: M, Date, JSON, Map, Set, WeakMap, Array, Object, Number, String, Boolean, Symbol, Error, Promise, RegExp, Proxy, Reflect,
    Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Uint8ClampedArray, ArrayBuffer, DataView,
    setTimeout: () => 0, clearTimeout: () => 0, setInterval: () => 0, clearInterval: () => 0, requestAnimationFrame: () => 0, performance: {now: () => Date.now()},
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'),
    TextEncoder, TextDecoder, URL, URLSearchParams};
  for (const k of ['document', 'navigator', 'localStorage', 'sessionStorage', 'location', 'history', 'screen', 'AudioContext', 'webkitAudioContext', 'WebSocket', 'Image', 'fetch', 'matchMedia', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'Event', 'CustomEvent', 'indexedDB', 'caches', 'visualViewport', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'getComputedStyle', 'ResizeObserver', 'MutationObserver', 'OffscreenCanvas', 'crypto']) ctx[k] = stub;
  /* keep: what this device remembers, by its real key: {'gw_lobby': {...}} (else nothing is remembered) */
  if (keep) { const m = new Map(Object.entries(keep).map(([k, v]) => [k, typeof v == 'string' ? v : JSON.stringify(v)])); ctx.localStorage = {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)) }, removeItem: k => { m.delete(k) }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size }} }
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  /* expose an eval inside the script's block scope */
  vm.runInContext('{' + js + '\n;globalThis.__E=s=>eval(s)}', ctx, {filename: 'game.js'});
  const ev = s => ctx.__E(s);
  return {ctx, ev, gen: (code = "TEST", land = 1) => ev(`reseed(codeSeed(${JSON.stringify(code)}));buildRegions(${land});applyOpts({});RIVERS.length`)};
}
