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
const kinds = () => J(`castNight().setup.ents.filter(d=>d.mon).map(d=>d.mtype||0).sort().join()`);

await E(`hostGame(1);partOpen.monsec=1;partFold();0`); await tap('sMode', 'classic'); await tap('sMon', 1);
ok(await on('sKind') == 'b' && await kinds() == '0', 'a new game: the Beast');
ok((await row('sKind')).join() == 'b,p,s,r', 'one monster: the Beast, the Pale One, the Skinwalker, random', await row('sKind'));
ok(await J(`[...$('sKind').querySelectorAll('button')].every(b=>b.querySelector('svg')&&b.querySelector('.tn').textContent)`), 'every choice has a picture and a name');
ok(await E(`$('pwN').textContent`) == 'Heat vision', 'its power: heat vision'); const t0 = await E(`$('toughH').textContent`);
await tap('sKind', 'p'); ok(await kinds() == '1' && await E(`$('pwN').textContent`) == 'Sound vision' && /the Pale One/i.test(await E(`$('monsec').querySelector('.osv').textContent`)), 'the Pale One: cast, its own power, and the folded line says so', await E(`$('monsec').querySelector('.osv').textContent`));
const n = t => +/\d+/.exec(t)[0], t1 = await E(`$('toughH').textContent`); ok(n(t1) < n(t0), `it takes fewer shots (${t0} / ${t1})`);
await tap('sKind', 's'); ok(await kinds() == '2' && await E(`$('pwN').textContent`) == 'Change shape' && /the Skinwalker/i.test(await E(`$('monsec').querySelector('.osv').textContent`)), 'the Skinwalker: the same', await E(`$('monsec').querySelector('.osv').textContent`));
const t2 = await E(`$('toughH').textContent`); ok(n(t2) > n(t0), `it takes more (${t2})`); await tap('sKind', 'p');
await tap('sMon', 2); ok((await row('sKind')).join() == 'b,p,s,r,o' && await kinds() == '1,1', 'two monsters: one of each can be picked too');
await tap('sMon', 3); await tap('sKind', 'o'); ok(await kinds() == '0,1,2' && /one of each/i.test(await E(`$('monsec').querySelector('.osv').textContent`)), 'three monsters, one of each: all three'); await tap('sMon', 2);
await tap('sKind', 'o'); ok(['0,1', '0,2', '1,2'].includes(await kinds()) && /(one of each|different)/i.test(await E(`$('monsec').querySelector('.osv').textContent`)), 'two of them, one of each: two different ones', await E(`$('monsec').querySelector('.osv').textContent`));
await tap('sMon', 1); ok(await on('sKind') == 'r' && ['0', '1', '2'].includes(await kinds()), 'back to one monster: any of them');
await tap('sMon', 0); ok(!await E(`$('kindRow').getBoundingClientRect().height`), 'no monster: nothing to choose'); await tap('sMon', 2); await tap('sKind', 'o');
/* saved and loaded */
ok(await E(`(()=>{const s=presetOf();SET.mk='b';presetLoad({n:'x',s});const a=SET.mk;delete s.mk;presetLoad({n:'y',s});return a+SET.mk})()`) == 'ob', 'a saved setup keeps it; one from before has the Beast');
await tap('sMon', 2); await tap('sKind', 'o');
/* it fits: no tile wider than its place, no name cut off */
for (const [w, h, tx] of [[390, 780, 0], [320, 568, 0], [360, 740, 2], [844, 390, 0], [667, 375, 2], [820, 1180, 0], [1280, 720, 0]]) {
  await p.setViewportSize({width: w, height: h}); await E(`document.documentElement.classList.remove('tx1','tx2');${tx ? `document.documentElement.classList.add('tx${tx}');` : ''}$('kindRow').scrollIntoView({block:'center'});0`); await p.waitForTimeout(120);
  const bad = await J(`(()=>{const R=$('sKind').getBoundingClientRect(),o=[];if(R.right>innerWidth+1||R.left<-1)o.push('row '+R.left+' '+R.right);for(const b of $('sKind').querySelectorAll('button')){const r=b.getBoundingClientRect(),n=b.querySelector('.tn');if(!r.width)continue;if(r.right>innerWidth+1||n.scrollWidth>n.clientWidth+1||b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)o.push([n.textContent,r.width|0,b.scrollWidth,b.clientWidth,b.scrollHeight,b.clientHeight]);if(r.height<40)o.push(n.textContent+' low '+r.height)}return o})()`);
  ok(!bad.length, `fits ${w} by ${h}${tx ? ', large text' : ''}`, bad); await shot(`kind-${w}x${h}${tx ? '-tx' : ''}`);
}
await p.setViewportSize({width: 844, height: 390});
/* playing each: the touch button, and what the first card says */
const EACH = {b: ['the Beast', 'Heat vision', /You are the monster/, /Night sight/, 'You are the monster'], p: ['the Pale One', 'Sound vision', /You are the Pale One/, /Sound sight/, 'You are the Pale One'], s: ['the Skinwalker', 'Change shape', /You are the Skinwalker/, /Change shape\. It takes a moment/, 'You are the Skinwalker']};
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
