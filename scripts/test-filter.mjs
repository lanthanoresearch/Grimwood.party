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
const F = vm.runInContext(src + '\n;({cleanText, ffFilter, limitText, cleanName, cleanTitle, piiFind})', ctx);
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
const F2 = vm.runInContext(src + '\n;({cleanText, cleanChat, cleanName})', ctx2);
eq(F2.cleanText(' ' + r('shpx') + '\u200B '), r('shpx'), 'family-friendly off: only limits apply');
eq(F2.cleanText(r('xvxr') + ' x'), '---- x', 'hate speech stays hidden with the switch off');
/* names and chat have a switch each (owner msg 151) */
ctx2.S = {ff: true, ffc: false};
eq(F2.cleanChat(r('shpx')), r('shpx'), 'Clean up chat off: swearing in chat shows');
eq(F2.cleanChat(r('xvxr')), '----', 'Clean up chat off: hate speech still does not');
eq(F2.cleanName(r('shpx')), '----', 'names keep their own switch');
ctx2.S = {ff: false, ffc: true};
eq(F2.cleanChat(r('shpx')), '----', 'Clean up chat on: swearing in chat shows as dashes');
eq(F2.cleanName(r('shpx')), r('shpx'), 'names off: as written');
eq(F.cleanText(r('shpx')), '----', 'family-friendly on by default');

/* --- personal details are never sent (piiFind: chat and friend messages, page and server) --- */
const pii = (s, k) => { n++; const o = F.piiFind(s); if (!o || o.k !== k) { fail++; console.error(`FAIL personal detail not caught: ${JSON.stringify(s)} -> ${JSON.stringify(o)} (want ${k})`); } };
const fine = s => { n++; const o = F.piiFind(s); if (o) { fail++; console.error(`FAIL chat blocked for nothing: ${JSON.stringify(s)} -> ${o.k}`); } };
for (const s of ['call me 555 123 4567', '(555) 123-4567', '+44 7700 900123', '555.123.4567', 'five five five one two three four', 'five 5 5 one 2 three 4',
  '5 5 5 1 2 3 4', '555-O1O1-222', '4111 1111 1111 1111', '123-45-6789', '192.168.1.20', 'my number is 07700900123', '５５５１２３４５６７']) pii(s, 'phone');
for (const s of ['john.smith@gmail.com', 'mail me: a_b+c@mail.example.org', 'john at gmail dot com', 'john (at) gmail (dot) com', 'john [at] yahoo [dot] co [dot] uk',
  'j o h n @ g m a i l . c o m', 'johnny at hotmail', 'ｊｏｈｎ＠ｇｍａｉｌ．ｃｏｍ']) pii(s, 'email');
for (const s of ['I live at 42 Elm Street', '123 main st', '1600 Pennsylvania Avenue', '221b Baker Street', 'apt 4', 'SW1A 1AA', 'K1A 0B1', 'zip code 90210', 'my address is 12 oak']) pii(s, 'address');
for (const s of ['check www.example.com', 'go to evil.gg/abc', 'https://x.y', 'discord.gg/abcd', 'site dot com', 'bit.ly/xyz']) pii(s, 'link');
for (const s of ['add me on snap: dark_wolf99', 'my discord is wolf#1234', '@wolfy99', 'insta: wolf.girl_22', 'hmu on kik', 'add me on snapchat']) pii(s, 'contact');
for (const s of ['I have 3 guns and 4 knives', 'meet at the barn', 'the monster is at the cabin', 'b4 3am lets go', 'grimwood.party is cool', 'join grimwood.party/?join=ABCD',
  'my phone died', 'he is 200 meters north', 'room 2 of 12', 'I can not add you on steam lol', 'see you at 10 pm', 'the 2nd barn', 'follow me', 'dont text me',
  'press 1 2 3', 'run to the 3rd house on the left', 'shotgun at the car', 'at least 2 of us', 'it is at 50 health', 'look at me', 'lol', 'gg', 'nice shot', 'one two three go',
  'the big road', 'wait at the old lane', 'I am at 12 percent', 'got 2 shells and 1 axe']) fine(s);

console.log(`${n - fail}/${n} filter tests passed`);
if (fail) process.exit(1);
