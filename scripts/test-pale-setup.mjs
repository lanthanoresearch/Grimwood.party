// Choosing the monster in the setup, in the browser (docs/work/monsters.md): the tiles, what they say and cast, what fits
// on phones, a saved setup, the touch button and the lists of controls as each kind.
// Usage: node scripts/test-pale-setup.mjs [outDir]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = process.argv[2] && resolve(process.argv[2]); if (out) mkdirSync(out, {recursive: true});
let fails = 0; const errs = [], ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await (await b.newContext({viewport: {width: 390, height: 780}, hasTouch: true, isMobile: true})).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 600000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), J = s => E(`JSON.stringify(${s})`).then(JSON.parse);
await E(`Net.tr=()=>{};if(!$('warn').hidden)$('warn').hidden=true;0`);
await p.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
const tap = (row, v) => E(`$('${row}').querySelector('[data-v="${v}"]').click();0`), shot = n => out && p.screenshot({path: `${out}/${n}.png`});
const row = r => J(`[...$('${r}').querySelectorAll('button[data-v]')].filter(b=>b.getBoundingClientRect().width).map(b=>b.dataset.v)`), on = r => J(`[...$('${r}').querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.v).join()`);
/* the kind of one monster: its card's button, then the list (94l-mon-pick) */
const NM = {b: 'The Beast', p: 'The Pale One', s: 'The Skinwalker', f: 'The Shrike', r: 'Random'}, list = i => J(`(()=>{mcAskKind(${i});const L=[...$('dlgB').querySelectorAll('.mcl button')].map(b=>[b.querySelector('b').textContent,!!b.querySelector('svg'),b.getAttribute('aria-pressed')]);dlgClose(1);return L})()`), kind = (k, i = 0) => E(`mcAskKind(${i});[...$('dlgB').querySelectorAll('.mcl button')].find(b=>b.querySelector('b').textContent=='${NM[k]}').click();0`), is = async i => (await list(i)).filter(x => x[2] == 'true').map(x => x[0]).join();
const kinds = () => J(`castNight().setup.ents.filter(d=>d.mon).map(d=>d.mtype||0).sort().join()`);

await E(`hostGame(1);partOpen.monsec=1;partFold();0`); await tap('sMode', 'classic'); await tap('sMon', 1);
ok(await is(0) == 'The Beast' && await kinds() == '0', 'a new game: the Beast');
ok((await list(0)).map(x => x[0]).join() == 'The Beast,The Pale One,The Skinwalker,The Shrike,Random', 'one monster: each kind there is, and random', await list(0));
ok((await list(0)).every(x => x[1]), 'every choice has a picture and a name');
ok(await E(`$('pwN').textContent`) == 'Heat vision', 'its power: heat vision'); const t0 = await E(`$('toughH').textContent`);
await kind('p'); ok(await kinds() == '1' && await E(`$('pwN').textContent`) == 'Sound vision' && /the Pale One/i.test(await E(`$('monsec').querySelector('.osv').textContent`)), 'the Pale One: cast, its own power, and the folded line says so', await E(`$('monsec').querySelector('.osv').textContent`));
const n = t => +/\d+/.exec(t)[0], t1 = await E(`$('toughH').textContent`); ok(n(t1) < n(t0), `it takes fewer shots (${t0} / ${t1})`);
await kind('s'); ok(await kinds() == '2' && await E(`$('pwN').textContent`) == 'Change shape' && /the Skinwalker/i.test(await E(`$('monsec').querySelector('.osv').textContent`)), 'the Skinwalker: the same', await E(`$('monsec').querySelector('.osv').textContent`));
const t2 = await E(`$('toughH').textContent`); ok(n(t2) > n(t0), `it takes more (${t2})`);
await kind('f'); ok(await kinds() == '3' && await E(`$('pwN').textContent`) == 'Fly' && /the Shrike/i.test(await E(`$('monsec').querySelector('.osv').textContent`)), 'the Shrike: the same', await E(`$('monsec').querySelector('.osv').textContent`));
const t3 = await E(`$('toughH').textContent`); ok(n(t3) <= n(t1), `it takes no more than the Pale One (${t3})`); await kind('p');
await tap('sMon', 2); ok(await E(`$('mcSet').querySelectorAll('.mcard').length`) == 2 && await kinds() == '1,1', 'two monsters: a card for each, the new one like the first');
await kind('b'); ok(await kinds() == '0,1' && /The Beast and the Pale One/.test(await E(`$('monsec').querySelector('.osv').textContent`)), 'one of each: one of each');
await tap('sMon', 3); await kind('s', 2); ok(await kinds() == '0,1,2' && /The Beast, the Pale One and the Skinwalker/.test(await E(`$('monsec').querySelector('.osv').textContent`)) && await E(`$('monStr').textContent`) == 'Normal, powers on', 'three monsters: one of each kind, said in one line', await J(`[$('monsec').querySelector('.osv').textContent,$('monStr').textContent]`));
await tap('sMon', 1); ok(await is(0) == 'The Beast' && await kinds() == '0', 'back to one monster: the first one stays');
await tap('sMon', 0); ok(!await E(`$('castRow').getBoundingClientRect().height`), 'no monster: nothing to choose');
/* saved and loaded */
await tap('sMon', 2); await kind('p', 0); await kind('r', 1);
ok(await E(`(()=>{const s=JSON.parse(JSON.stringify(presetOf())),k=()=>mcKinds(SET).join('');SET.mk='b';presetLoad({n:'x',s});const a=k();delete s.mk;delete s.cast;presetLoad({n:'y',s});const b=k();s.mk='o';presetLoad({n:'z',s});return a+' '+b+' '+k()})()`) == 'pr bb bp', 'a saved setup keeps the kinds; one from before has the Beast, or one of each');
/* it fits: no tile wider than its place, no name cut off, with all the kinds */
await tap('sMon', 3); await kind('f', 0); await kind('p', 1); await kind('s', 2);
for (const [w, h, tx] of [[390, 780, 0], [320, 568, 0], [360, 740, 2], [844, 390, 0], [667, 375, 2], [820, 1180, 0], [1280, 720, 0]]) {
  await p.setViewportSize({width: w, height: h}); await E(`document.documentElement.classList.remove('tx1','tx2');${tx ? `document.documentElement.classList.add('tx${tx}');` : ''}$('castRow').scrollIntoView({block:'center'});0`); await p.waitForTimeout(120);
  const bad = await J(`(()=>{const R=$('mcSet').getBoundingClientRect(),o=[];if(R.right>innerWidth+1||R.left<-1)o.push('row '+R.left+' '+R.right);for(const b of $('mcSet').querySelectorAll('.mcb')){const r=b.getBoundingClientRect(),n=b.querySelector('.mcn');if(!r.width)continue;if(r.right>innerWidth+1||n.scrollWidth>n.clientWidth+1||b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)o.push([n.textContent,r.width|0,b.scrollWidth,b.clientWidth,b.scrollHeight,b.clientHeight]);if(r.height<40)o.push(n.textContent+' low '+r.height)}return o})()`);
  ok(!bad.length, `fits ${w} by ${h}${tx ? ', large text' : ''}`, bad); await shot(`kind-${w}x${h}${tx ? '-tx' : ''}`);
}
await p.setViewportSize({width: 844, height: 390});
/* playing each: the touch button, and what the first card says */
const EACH = {b: ['the Beast', 'Heat vision', /You are the monster/, /Night sight/, 'You are the monster'], p: ['the Pale One', 'Sound vision', /You are the Pale One/, /Sound sight/, 'You are the Pale One'], s: ['the Skinwalker', 'Change shape', /You are the Skinwalker/, /Change shape\. It takes a moment/, 'You are the Skinwalker'], f: ['the Shrike', 'Fly', /You are the Shrike/, /You fly where you look/, 'You are the Shrike']};
for (const [k, [name, pw, a, b_, w]] of Object.entries(EACH)) {
  await E(`SET.mon=1;SET.mk='${k}';SET.role='m';SET.soloWho='me';SET.wake=0;lobbyUI();$('bGo').click();0`);
  for (let i = 0; i < 60 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
  await E(`TOUCH=true;document.documentElement.classList.add('tch');buildTouch();0`);
  const r = await J(`(()=>{openHow(0);const t=$('hwT').textContent+' | '+$('hwK').textContent;closeHow();return {k:MTYPES[mtypeOf(G.me)].k,b:TB.sight&&TB.sight.getAttribute('aria-label'),ic:TB.sight&&TB.sight.innerHTML.length,t,w:mwText(mwNight())}})()`);
  ok(r.k == k && r.b == pw && r.ic > 60, `as ${name}: its button is its own`, r.b);
  ok(a.test(r.t) && b_.test(r.t) && r.w == w, '  the first card and the sunset say what you are: ' + r.w, r.t.slice(0, 200));
  await E(`toMenu();hostGame(1);0`);
}
ok(!errs.length, 'no page errors', errs.slice(0, 5));
await b.close(); console.log(fails ? fails + ' failed' : 'choosing the monster ok'); process.exit(fails ? 1 : 0);
