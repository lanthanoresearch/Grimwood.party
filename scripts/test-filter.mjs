// Unit tests for the family-friendly display filter (src/js/71-filter.js).
// Usage: node scripts/test-filter.mjs     (exits 1 on any failure)
// Offensive test words are written in rot13 (r('...')) so this file stays readable.
import {readFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'src/js/71-filter.js'), 'utf8');
const ctx = vm.createContext({atob, Buffer});
const F = vm.runInContext(src + '\n;({cleanText, ffFilter, limitText, cleanName, cleanTitle})', ctx);
const r = s => s.replace(/[a-z]/gi, c => String.fromCharCode((c <= 'Z' ? 65 : 97) + (c.toLowerCase().charCodeAt(0) - 97 + 13) % 26));
let fail = 0, n = 0;
const eq = (got, want, what) => { n++; if (got !== want) { fail++; console.error(`FAIL ${what}\n   got:  ${JSON.stringify(got)}\n   want: ${JSON.stringify(want)}`); } };
const blocked = (s, what = s) => { n++; const o = F.ffFilter(s); if (!/-/.test(o) || o === s) { fail++; console.error(`FAIL not caught: ${JSON.stringify(what)} -> ${JSON.stringify(o)}`); } };
const clean = (s) => { n++; const o = F.ffFilter(s); if (o !== s) { fail++; console.error(`FAIL false positive: ${JSON.stringify(s)} -> ${JSON.stringify(o)}`); } };

/* --- limits --- */
eq(F.limitText('  Ada\u200B  \u200DLove\u2060lace  ', 24), 'Ada Lovelace', 'zero-width and whitespace');
eq(F.limitText('a\tb\nc\u0007d', 24), 'a b cd', 'controls');
eq(F.limitText('abcdefghijklmnopqrstuvwxyz', 14), 'abcdefghijklmn', 'name limit 14');
eq(F.cleanName('abcdefghijklmnopqrstuvwxyz'), 'abcdefghijklmn', 'cleanName limit');
eq(F.cleanTitle('x'.repeat(40)).length, 24, 'title limit 24');
eq(F.limitText('😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀', 14), '😀'.repeat(14), 'limit counts characters, not code units');
eq(F.limitText('Z\u0301\u0302\u0303\u0304\u0305alg', 24), 'Z\u0301\u0302alg', 'stacked accents trimmed');
eq(F.limitText('<b>hi</b>', 24), 'bhi/b', 'angle brackets');
eq(F.limitText(null), '', 'null');

/* --- straightforward --- */
const F1 = r('shpx'), S1 = r('fuvg'), C1 = r('phag'), N1 = r('avttre'), N2 = r('avttn'), NZ = r('anmv'), HT = r('uvgyre'), KK = r('xxx'), FG = r('snttbg');
eq(F.ffFilter(F1), '----', 'plain word');
eq(F.ffFilter('oh ' + F1 + ' off'), 'oh ---- off', 'inside a sentence');
eq(F.ffFilter(S1 + 'head'), '----head', 'embedded at start');
for (const w of [F1, S1, C1, N1, N2, NZ, HT, KK, FG, r('ovgpu'), r('juber'), r('fyhg'), r('pbpxfhpxre'), r('zbgureshpxre'), r('jrgonpx'), r('xvxr'), r('ergneq'), r('nffubyr'), r('gjng'), r('jnax')]) blocked(w);
/* whole-word entries */
for (const w of [r('pbpx'), r('pbbaf'), r('fcvp'), r('puvax'), r('tbbx'), r('snt'), r('snttbgf'), r('nff'), r('phz'), r('encr'), r('urvy')]) blocked(w);
eq(F.ffFilter('big ' + r('nff')), 'big ---', 'whole word in text');

/* --- tricks --- */
blocked(r('SHPX'), 'upper case');
blocked(r('ShPx'), 'mixed case');
blocked(r('shhhhhhpppx'), 'repeated letters');
blocked(r('s.h.p.x'), 'dots between letters');
blocked(r('s h p x'), 'spaces between letters');
blocked(r('s_h_p_x'), 'underscores');
blocked(r('s-h-p-x'), 'dashes');
blocked(r('S H P X'), 'spaces upper');
blocked('$' + r('uvg'), '$ for s');
blocked(r('fu') + '!' + r('g'), '! for i');
blocked(r('a') + '1' + r('ttre'), '1 for i');
blocked(r('a') + '|' + r('ttre'), '| for i');
blocked(r('a') + '1' + r('tt') + '3' + r('e'), 'mixed digits');
blocked('h1tl3r', '3 for e');
blocked('n4z1', '4 for a');
blocked('@' + r('ff') + 'h0' + r('yr'), '@ and 0');
blocked(r('sp') + 'v' + r('x'), 'v for u');
blocked(r('s') + 'ü' + r('px'), 'accent');
blocked(Array.from(r('shpx')).map(c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0)).join(''), 'full-width');
blocked(r('sh') + '\u0441' + r('x'), 'Cyrillic c');
blocked(r('a') + '\u0456' + r('ttre'), 'Cyrillic i');
blocked('\u043D' + r('vgyre').replace(/^h/, ''), 'Cyrillic h-like');
blocked(r('anm') + '\u03B9', 'Greek iota');
blocked(r('sh') + '\u200B' + r('px'), 'zero-width inside');
blocked(r('s') + '\u200D' + r('h') + '\u200C' + r('px'), 'zero-width joiners');
blocked(r('s') + '\u00AD' + r('hpx'), 'soft hyphen');
blocked('xX' + r('anmv') + 'Xx', 'decorated');
blocked('ilove' + r('uvgyre') + '88', 'embedded in run-on text');
blocked('1488', 'hate number');
blocked('14 88', 'hate number spaced');
blocked(r('fvrt') + ' ' + r('urvy'), 'two-word phrase');
blocked('w h i t e p o w e r', 'spaced phrase');
blocked(r('xxx') + 'Fan', 'kkk embedded');
blocked('\u1D00' + 'ss', 'small caps');
eq(F.cleanText('Hi ' + r('shpx') + 'er!', 40), 'Hi ------!', 'cleanText marks the ending too');

/* --- innocent words (Scunthorpe problem) --- */
for (const w of ['Scunthorpe', 'Cockpit', 'peacock', 'Hancock', 'cocktail', 'Cocky', 'assassin', 'Class', 'Cass', 'Bass player', 'grasshopper', 'Massachusetts', 'passage', 'classic', 'Assume',
  'therapist', 'analysis', 'canal', 'Titan', 'title', 'spice', 'spicy', 'Spicer', 'Hello', 'shell', 'button', 'butter', 'cucumber', 'cumin', 'document', 'Circumstance', 'accumulate', 'Cummings',
  'shiitake', 'Penistone', 'happiness', 'Mississippi', 'swanky', 'grape', 'drape', 'scraped', 'Arsenal', 'arsenic', 'snigger', 'niggle', 'niggling', 'Niger', 'Nigeria', 'Ashkenazi', 'Nazir',
  'Fukushima', 'retardant', 'blackcurrant', 'backcountry', 'bookkeeper', 'jackknife', 'Dickens', 'Pissarro', 'Hitchcock', 'Sussex', 'Essex', 'Middlesex', 'skunk', 'shitake', 'Wes', 'Mara',
  'Tobin', 'Ines', 'Callum', 'Ruth', 'Dale', 'Noor', 'Silas', 'June', 'The monster', 'Room 101', 'Grimwood', 'Party at 8', 'Late night 1-4', 'Cocker spaniel', 'Pass the torch', 'Glass house',
  'is it shut', 'if u can keep', 'Shift key', 'Kunta', 'Wankel engine', 'Spick and span', 'tit for tat', 'Hell or high water', 'damn good', 'crap shoot']) clean(w);

/* --- setting --- */
const ctx2 = vm.createContext({atob, Buffer, S: {ff: false}});
const F2 = vm.runInContext(src + '\n;({cleanText})', ctx2);
eq(F2.cleanText(' ' + r('shpx') + '\u200B '), r('shpx'), 'family-friendly off: only limits apply');
eq(F.cleanText(r('shpx')), '----', 'family-friendly on by default');

console.log(`${n - fail}/${n} filter tests passed`);
if (fail) process.exit(1);
