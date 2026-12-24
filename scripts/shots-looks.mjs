// Contact sheets of people, hands and monsters in the studio (lib-studio.mjs).
// Usage: node scripts/shots-looks.mjs <out.png> <cases.json | -> [root=dir] [q=high|med|low] [cols=4] [base="look fields,"]
// cases.json: a list of shots (see lib-studio.mjs), or {"all": {...}, "shots": [...]}
import {readFileSync} from 'node:fs';
import {studio} from './lib-studio.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const j = JSON.parse(readFileSync(process.argv[3] == '-' ? 0 : process.argv[3], 'utf8')), shots = j.shots || j;
const s = await studio({root: arg("root"), q: arg("q", "high"), base: arg("base", ""), mon: +arg("mon", 1)});
if (arg('ev')) console.log('ev', JSON.stringify(await s.E(arg('ev'))));
await s.shot(process.argv[2], shots, {cols: +arg('cols', 4), all: j.all || {}});
await s.close(); process.exit(s.errs.length ? 1 : 0);
