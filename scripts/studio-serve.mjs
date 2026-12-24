// Keeps one studio page open while you work: POST a JSON {out, all, cols, shots, ev} to its port and it writes the sheet.
// The page is loaded again by itself when index.html has changed. Stops after `idle` minutes without a request.
// Usage: node scripts/studio-serve.mjs [root=dir] [q=high] [port=7391] [idle=8] [mon=0: people only, quicker]
//   curl -s 127.0.0.1:7391 -d '{"out":"/tmp/a.png","cols":4,"shots":[{"ap":"hair:4","d":0.8}]}'
import http from 'node:http';
import {statSync} from 'node:fs';
import {resolve} from 'node:path';
import {studio} from './lib-studio.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const root = resolve(arg('root', '.')), q = arg('q', 'high'), idle = +arg('idle', 8) * 6e4;
let s = null, at = 0, timer;
const stamp = () => statSync(resolve(root, 'index.html')).mtimeMs;
const rest = () => { clearTimeout(timer); timer = setTimeout(async () => { s && await s.close(); process.exit(0) }, idle) };
const logs = []; const cl = console.log; console.log = (...a) => { logs.push(a.join(' ')); cl(...a) };
let line = Promise.resolve();
http.createServer((rq, rs) => {
  let b = ''; rq.on('data', d => b += d); rq.on('end', () => { line = line.then(async () => {
    clearTimeout(timer); logs.length = 0;
    try {
      const j = JSON.parse(b);
      if (j.quit) { rs.end('bye'); s && await s.close(); process.exit(0) }
      if (!s || at != stamp()) { if (s) await s.close(); s = null; at = stamp(); s = await studio({root, q, base: j.base || '', mon: +arg('mon', 1)}) }
      if (j.ev) logs.push('ev ' + JSON.stringify(await s.E(j.ev)));
      if (j.shots) await s.shot(j.out, j.shots, {cols: j.cols || 4, all: j.all || {}});
    } catch (e) { logs.push('FAILED ' + (e.stack || e)); try { s && await s.close() } catch (x) {} s = null }
    rs.end(logs.join('\n')); rest();
  }) });
}).listen(+arg('port', 7391), '127.0.0.1');
rest();
