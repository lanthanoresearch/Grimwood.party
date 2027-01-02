// Who plays each monster and which kind it is (owner message 341, docs/work/monster-picker.md): the rules alone, no browser.
// The older settings and the plan of cards say the same; the draw with more people than monsters and fewer, with somebody who
// left, with those who may not or would rather not, with a full table, alone, on an older page, and with four kinds.
// Usage: node scripts/test-mon-cast.mjs
import {readFileSync} from 'node:fs'; import {dirname, join} from 'node:path'; import {fileURLToPath} from 'node:url';
const js = join(dirname(dirname(fileURLToPath(import.meta.url))), 'src/js'), src = f => readFileSync(join(js, f), 'utf8');
const rules = src('39b-monsters.js') + src('39ba-mon-cast.js') + src('39bb-mon-each.js');
const make = all => new Function(`const {min, max, floor, random} = Math, clamp = (x, a = 0, b = 1) => min(max(x, a), b), lerp = (a, b, t) => a + (b - a) * t, monName = (i, n) => n > 1 ? ['The first monster', 'The second monster', 'The third monster'][i] : 'The monster', setMon = c => c.mon ?? 1, setHn = c => c.hn ?? 7, monsters = () => [];
${all ? rules.replace(/, soon: 1/g, '') : rules} return {MTYPES, mxEach, mcPlan, mcOld, mcW, mcDraw, mcMay, mcNameless, mcNth, mcEvery, mcNo, mcNoSay, kindName, mkTxt, castKinds}`)();
const A = make(0), B = make(1);   // A: the table as it is; B: the same with nothing in it held back as not finished yet (39b soon)
let fails = 0; const ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const P = (...L) => L.map(([id, role = 'e', mk = 9]) => ({id, pid: 'p' + id, role, mk})), W = L => L.map(s => s.w + (s.p ? ':' + s.p : '') + '/' + s.k).join(' ');
const draw = (G, L, people, o = {}) => G.mcDraw(L, people, {cap: 8, bar: [], me: 'h', ...o}), who = D => D.map(d => d.p ? d.p.id : 'ai').join(), N = 400;
const many = (G, L, people, o) => { const m = {}; for (let i = 0; i < N; i++) { const k = who(draw(G, L, people, o)); m[k] = (m[k] || 0) + 1 } return m };

/* the older settings, read as a plan, and written back */
for (const [c, solo, want] of [[{who: 'rand', mk: 'b', mon: 2}, 0, 'r/b r/b'], [{who: 'me', mk: 'p', mon: 2}, 0, 'm/p a/p'], [{who: 'ai', mk: 'r', mon: 3}, 0, 'a/r a/r a/r'], [{who: 'pick', pick: ['pa'], mk: 'b', mon: 2}, 0, 'p:pa/b a/b'], [{who: 'rand', mk: 'o', mon: 3}, 0, 'r/b r/p r/s'], [{who: 'rand', soloWho: 'me', mk: 'p', mon: 1}, 1, 'm/p'], [{who: 'rand', soloWho: 'rand', mk: 'b', mon: 2}, 1, 'r/b a/b'], [{mon: 0}, 0, ''], [{mon: 1}, 0, 'r/b']]) {
  const L = A.mcPlan(c, solo); ok(W(L) == want, `${JSON.stringify(c)}${solo ? ' alone' : ''}: ${want || 'none'}`, W(L));
  const o = {...c, ...A.mcOld(L, 'ph', solo)}; if (c.mon) ok(W(A.mcPlan(o, solo)) == want, '  and back the same', o);
}
/* what they cannot say is kept beside them, until somebody changes them */
{ const L = [{w: 'p', p: 'pa', n: 'A', k: 'p'}, {w: 'r', k: 'b'}, {w: 'a', k: 'r'}], c = {mon: 3, ...A.mcOld(L, 'ph')}; c.cast = {w: A.mcW(c), k: c.mk, L};
  ok(W(A.mcPlan(c)) == 'p:pa/p r/b a/r', 'a mix is kept', W(A.mcPlan(c))); ok(c.who == 'pick' && c.pick.join() == 'pa' && c.mk == 'r', 'the older settings say the nearest there is', c);
  ok(W(A.mcPlan({...c, who: 'ai'})) == 'a/p a/b a/r', 'an older page or a saved setup that changes who only changes who'); ok(W(A.mcPlan({...c, mk: 'b'})) == 'p:pa/b r/b a/b', 'and the kinds only the kinds');
  ok(W(A.mcPlan({...c, mon: 1})) == 'p:pa/p' && A.mcPlan({...c, mon: 3}).length == 3, 'fewer monsters: the first ones stay'); ok(W(A.mcNameless(L)) == 'r/p r/b a/r', 'a saved setup has no names in it'); }

/* the draw */
const R = k => ({w: 'r', k}), AI = k => ({w: 'a', k}), IS = (p, k) => ({w: 'p', p: 'p' + p, k});
{ const m = many(A, [R('b')], P(['h'], ['a'], ['b'], ['c'])); ok(Object.keys(m).length == 4 && Object.values(m).every(x => x > N / 10) && !m.ai, 'one monster, four people: any of them, never the AI', m); }
{ const m = many(A, [R('b')], P(['h'], ['a', 'h'], ['b'], ['c']), {bar: ['pb']}); ok(Object.keys(m).sort().join() == 'c,h', 'nobody who would rather be hunted, nor whom the host took out', m); }
{ const m = many(A, [R('b')], P(['h'], ['a', 'm'], ['b'])); ok(Object.keys(m).join() == 'a', 'whoever asked for it comes first', m); }
{ const m = many(A, [R('b')], P(['h', 'h'], ['a', 'h'])); ok(Object.keys(m).join() == 'ai', 'nobody may: the AI', m); }
{ const m = many(A, [R('b'), R('b'), R('b')], P(['h'], ['a'])); ok(Object.keys(m).sort().join() == 'a,ai,ai,h,ai,ai', 'more monsters than people: somebody stays hunted, the rest is the AI', m); }
{ const m = many(A, [R('b'), R('b')], P(['h', 'm'], ['a', 'm'])); ok(Object.keys(m).sort().join() == 'a,h,h,a', 'both asked for it: both are', m); }
{ const m = many(A, [R('b')], P(['h'])); ok(m.h > N / 4 && m.ai > N / 4, 'the only one here: the toss of a coin', m); }
{ const m = many(A, [R('b')], P(['h', 'h']), {solo: 1}); ok(m.h > N / 4 && m.ai > N / 4, 'alone with the AI, either: a coin, whatever they wish in a lobby', m); }
{ const D = draw(A, [IS('b', 'p'), {w: 'm', k: 'b'}, AI('b')], P(['h'], ['a'], ['b'])); ok(who(D) == 'b,h,ai' && D.map(d => d.t).join() == '1,0,0', 'who was named is that very monster, of that very kind', D); }
{ const m = many(A, [IS('z', 'p'), IS('a', 'b')], P(['h'], ['a'], ['b'])); ok(Object.keys(m).sort().join() == 'b,a,h,a', 'named and gone: replaced by chance, the other one stays', m); }
{ const D = draw(A, [IS('a', 'b')], P(['h'], ['a', 'h'])); ok(who(D) == 'a', 'the host can name somebody all the same'); }
{ const m = many(A, [R('b'), AI('b')], P(['h'], ['a'], ['b'], ['c']), {cap: 4}); ok(Object.keys(m).every(k => !/ai/.test(k) && !/,/.test(k)), 'a full table: no place for the AI, one monster fewer', m); }
{ const m = many(A, [R('b')], P(['h', 'h'], ['a', 'h'], ['b', 'h']), {cap: 3, bar: ['pa']}); ok(!m.ai && !m.a && Object.keys(m).length == 2, 'a full table where nobody may: one of them all the same, not whom the host took out', m); }
ok(who(draw(A, [AI('b')], P(['h'], ['a']), {cap: 2})) == 'ai', 'AI means the AI, also at a full table'); ok(!draw(A, [], P(['h'])).length, 'no monster: none');
/* kinds */
{ const s = new Set(); for (let i = 0; i < N; i++) s.add(draw(B, [AI('r')], P(['h']))[0].t); ok(s.size == 4, 'a random kind is any of the table, four too', [...s]); }
{ const s = new Set(); for (let i = 0; i < N; i++) s.add(draw(B, [IS('a', 'r')], P(['h'], ['a', 'e', 1]))[0].t); ok([...s].sort().join() == '0,1', 'somebody on a page that knows two kinds is drawn one of those', [...s]); }
ok(draw(B, [IS('a', 'f')], P(['h'], ['a', 'e', 1]))[0].t == 0 && draw(B, [IS('a', 'f')], P(['h'], ['a', 'e', 3]))[0].t == 3 && draw(B, [{w: 'm', k: 's'}], P(['h', 'e', 0]))[0].t == 2, 'a kind their page does not know: the Beast instead');
ok(B.mcOld([AI('f'), AI('f')], 'ph').mk == 'f' && B.mcOld([AI('b'), AI('p'), AI('s')], 'ph').mk == 'o' && W(B.mcPlan({mon: 2, who: 'ai', mk: 'r', cast: {w: 'ai|', k: 'r', L: [AI('f'), AI('r')]}})) == 'a/f a/r', 'a new kind goes into the older setting too, and a mix is kept beside it');
{ const s = new Set(), D = P(['h', 'e', 0], ['a', 'e', 1], ['b']); for (let i = 0; i < N; i++) for (const d of draw(B, [AI('r'), IS('b', 'r')], D)) s.add(d.t); ok([...s].sort().join() == '0,1' && draw(B, [AI('f')], D)[0].t == 3, 'somebody here on a page that knows two: random is one of those for everybody, a kind that was picked stays', [...s]); }
/* Random without the ones the host does not want (owner message 399) */
{ const kinds = (L, P_, no) => { const s = new Set(); for (let i = 0; i < N; i++) for (const d of draw(B, L, P_, {no})) s.add(d.t); return [...s].sort().join() }, H = P(['h']);
  ok(kinds([AI('r')], H, ['f']) == '0,1,2' && kinds([AI('r'), AI('r')], H, ['b', 'f']) == '1,2' && kinds([AI('r')], H, ['b', 's', 'f']) == '0,1,2,3', 'random leaves out the kinds that were switched off'); ok(kinds([AI('f')], H, ['f']) == '3', 'a kind that was picked stays, switched off or not');
  ok(kinds([AI('r')], H, ['b', 'p', 's', 'f']) == '0,1,2,3' && kinds([AI('r')], H, 'x') == '0,1,2,3' && kinds([AI('r')], H, ['zz', {}]) == '0,1,2,3', 'all of them off, or nonsense, is none off');
  ok(kinds([AI('r')], P(['h'], ['a', 'e', 1]), ['b']) == '1' && kinds([AI('r')], P(['h'], ['a', 'e', 1]), ['b', 'p']) == '0,1', 'an older page here: only what it knows; if none of that is left, what it knows all the same');
  /* one level for all of them, or each its own (owner message 428) */
  { const C = x => ({mon: 3, who: 'ai', mk: 'b', cast: {L: [{w: 'a', k: 'b', x: {l: 2}}, {w: 'a', k: 'p', x: {l: 0}}, {w: 'a', k: 's'}]}, ...x}), lv = c => B.mcPlan(c).map(s => s.x ? s.x.t : '-').join();
    ok(B.mxEach(C()) && lv(C()) == '2,0,-' && !B.mxEach(C({each: false})) && lv(C({each: false})) == '2,2,2' && B.mxEach(C({each: true})), 'one level for all is the first one\'s; what does not say is read from how they are', [lv(C()), lv(C({each: false}))]); ok(!B.mxEach(C({mon: 1, each: true})), 'one monster: nothing to set apart'); }
  const say = [[], ['f'], ['p', 'f'], ['b', 'p', 's']].map(B.mcNoSay); ok(say.join('|') == 'Any of them|Any but the Shrike|Beast or Skinwalker|Any of them', 'in words', say); ok(B.mkTxt({mon: 1, who: 'ai', mk: 'r', no: ['f']}) == 'one monster, random kind, any but the Shrike', 'and in the setup\'s line', B.mkTxt({mon: 1, who: 'ai', mk: 'r', no: ['f']})); }
{ const s = new Set(B.castKinds('r', 300)); ok(s.size == 4 && B.castKinds('r', 300, Math.random, B.mcEvery(P(['h', 'e', 0], ['a', 'e', 1]), 'h')).every(k => k < 2), 'the public game draws from the whole table too, as far as everybody\'s page goes'); }
/* a kind that is not finished is never drawn, but whoever asks for it by its letter has it */
{ const no = A.MTYPES.map((t, i) => t.soon ? i : -1).filter(i => i >= 0), s = new Set([...A.castKinds('r', N), ...A.castKinds('o', 3)]); for (let i = 0; i < N; i++) for (const d of draw(A, [AI('r'), IS('a', 'r')], P(['h'], ['a']))) s.add(d.t);
  ok(no.every(i => !s.has(i)) && s.size == A.MTYPES.length - no.length && no.every(i => A.castKinds(A.MTYPES[i].k, 1)[0] == i && draw(A, [AI(A.MTYPES[i].k)], P(['h']))[0].t == i), 'not finished, not in Random or the public game: ' + (no.map(i => A.MTYPES[i].n).join(', ') || 'none left'), [...s]); }
/* the words */
ok(A.kindName(0, [0]) == 'The monster' && A.kindName(1, [0, 0]) == 'The second monster' && A.kindName(0, [1]) == 'The Pale One' && A.kindName(2, [1, 0, 1]) == 'The second Pale One' && B.kindName(1, [2, 3]) == 'The Shrike', 'one is the monster; more are the first, the second; a kind has its name');
ok(A.mcNth(0, 1) == 'The monster' && A.mcNth(1, 2) == 'The second monster', 'the cards say the same');
{ const t = L => B.mkTxt({mon: L.length, who: 'ai', mk: 'r', cast: {L: L.map(AI)}}); ok(t(['b', 'p']) == 'the Beast and the Pale One' && t(['p', 'p', 's']) == 'two Pale Ones and the Skinwalker' && t(['r', 'r']) == 'two monsters, random kinds', 'a setup in words', [t(['b', 'p']), t(['p', 'p', 's']), t(['r', 'r'])]); }
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
