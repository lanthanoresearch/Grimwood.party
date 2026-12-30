// The recordings are five megabytes: a new version of the game must not make every player download them again. Runs the
// service worker (src/sw.js) with a small stand-in for the browser's caches: a second version finds the sounds of the first,
// a recording that did change is fetched and takes the old one's place, and everything else is still thrown away.
// Usage: node scripts/test-sound-cache.mjs
import {readFileSync} from 'node:fs'; import {dirname, join} from 'node:path'; import {fileURLToPath} from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), src = readFileSync(join(root, 'src/sw.js'), 'utf8'), O = 'https://grimwood.party';
let bad = 0; const need = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what) };
const full = u => typeof u == 'string' ? new URL(u, O + '/').href : u.url;
class Store { constructor() { this.m = new Map() } async match(q) { return this.m.get(full(q)) } async put(q, r) { this.m.set(full(q), r) } async delete(q) { return this.m.delete(full(q)) } async keys() { return [...this.m.keys()].map(url => ({url})) } async addAll() {} }
const stores = new Map(), caches = {open: async n => stores.get(n) || (stores.set(n, new Store()), stores.get(n)), keys: async () => [...stores.keys()], delete: async n => stores.delete(n), match: async q => { for (const s of stores.values()) { const r = await s.match(q); if (r) return r } }};
let net = []; const fetch_ = async q => { net.push(full(q)); return {ok: true, status: 200, clone() { return this }} };
function worker(version) {
  const on = {}, self = {addEventListener: (k, f) => on[k] = f, skipWaiting() {}, clients: {claim() {}}, registration: {scope: O + '/'}};
  new Function('self', 'caches', 'fetch', 'location', 'Request', src.replace('__VERSION__', version).replace('/*__FILTER__*/', ''))(self, caches, fetch_, {origin: O}, class { constructor(u) { this.url = full(u) } });
  return {activate: async () => { let p; on.activate({waitUntil: q => p = q}); await p }, get: async u => { let p; on.fetch({request: {url: O + u, method: 'GET', mode: 'cors'}, respondWith: q => p = q}); const r = await p; await new Promise(r => setTimeout(r, 5)); return r }};
}
const a = worker('one'); await a.activate(); await a.get('/assets/audio/men.mp3?v=11'); await a.get('/assets/audio/women.mp3?v=11'); await a.get('/assets/models/human.bin');
net = []; await a.get('/assets/audio/men.mp3?v=11'); need(!net.length, 'the second time a sound comes from the cache');
const b = worker('two'); await b.activate(); net = [];
await b.get('/assets/audio/men.mp3?v=11'); need(!net.length, 'a new version of the game keeps the sounds that are the same');
await b.get('/assets/models/human.bin'); need(net.length == 1, 'everything else is fetched again');
net = []; await b.get('/assets/audio/women.mp3?v=22'); need(net.length == 1, 'a sound that changed is fetched');
const left = (await (await caches.open('grimwood-sound')).keys()).map(k => k.url.split('audio/')[1]).sort().join(' '); need(left == 'men.mp3?v=11 women.mp3?v=22', 'and takes the old one\'s place (' + left + ')');
need(![...stores.keys()].includes('grimwood-one'), 'the old version\'s own cache is gone');
console.log(bad ? bad + ' failed' : 'sound cache ok'); process.exit(bad ? 1 : 0);
