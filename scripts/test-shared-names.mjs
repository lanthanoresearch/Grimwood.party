// Two parts of the game never use one name for two things. It happened: the breath in the cold kept its count in the field
// that says how long somebody burns, and people burned to death from breathing. This reads the source only:
//   - nothing that draws or sounds writes what the night's rules keep about somebody (their life, state, wounds, burning);
//   - no two @keyframes share a name (the later file wins everywhere, also for what the other file moves with it);
//   - the small picture in the corner of a gear button is only that: other bars are called .bar too.
// Usage: node scripts/test-shared-names.mjs
import {readdirSync, readFileSync} from 'node:fs'; import {dirname, join} from 'node:path'; import {fileURLToPath} from 'node:url';
const src = join(dirname(dirname(fileURLToPath(import.meta.url))), 'src'), bare = s => s.replace(/\/\*[^]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
const files = (d, x) => readdirSync(join(src, d)).filter(f => f.endsWith(x)).sort().map(f => [f, bare(readFileSync(join(src, d, f), 'utf8'))]);
let fails = 0; const check = (c, s) => { console.log((c ? '  ok   ' : '  FAIL ') + s); if (!c) fails++ };

/* 36d: opening the map takes your hands for a moment (e.cd), on purpose. 11e poseHold: only the figures round the lobby fire (94k), nobody in a night */
const RULES = 'life state brn brx chr wound gore dz bal cold wL wd limb brk sore stum stun dis cd vic en esc tool lt pk deadT deadAt how killer fallK pow blood'.split(' '), MAY = ['36d-map-item.js e.cd', '11e-poses.js e.lt', '11e-poses.js e.tool'];
const DRAWS = /^(1[1-9]|20f|3[0-8]|48-water-look|6[4-9]|8[67]|88n)/, W = new RegExp(`(?<![.\\w])((?:e|m|h|me|G\\.me)\\.(?:${RULES.join('|')}))\\s*(?:[-+*/|&?]{0,2}=(?![=>])|\\+\\+|--)`, 'g'), bad = [];
const D = files('js', '.js').filter(([f]) => DRAWS.test(f));
for (const [f, s] of D) for (const m of s.matchAll(W)) if (!MAY.includes(f + ' ' + m[1])) bad.push(`${f}:${s.slice(0, m.index).split('\n').length} ${m[1]}`);
check(D.length > 40 && !bad.length, `${D.length} files that draw or sound leave what the rules keep alone` + bad.map(b => ` [${b}]`).join(''));

/* nwPulse: the same small glow on the same small dot, twice */
const css = files('css', '.css'), K = new Map(); for (const [f, s] of css) for (const m of s.matchAll(/@keyframes\s+([\w-]+)/g)) K.set(m[1], [...K.get(m[1]) || [], f]);
const two = [...K].filter(([k, a]) => a.length > 1 && k != 'nwPulse'); check(K.size > 10 && !two.length, `${K.size} moves in the style sheets, each with its own name` + two.map(([k, a]) => ` [${k}: ${a.join(', ')}]`).join(''));

const loose = css.filter(([, s]) => /(^|[{},;])\s*\.bar(?![\w-])/.test(s)).map(([f]) => f); check(!loose.length, 'the picture in a button\'s corner styles no other bar' + loose.map(f => ` [${f}]`).join(''));
console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
