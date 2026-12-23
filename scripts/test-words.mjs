// The words on every screen (docs/DESIGN.md, "Words and symbols"): a label is a few words; a line under it is one short
// fact; nothing says how the game works or why. Walks every screen in ui-screens.mjs and fails on
//   - a banned word (server, bot, device, restart, browser, ...),
//   - two sentences in one block, or a line under a label that is too long or ends with a full stop,
//   - a "what is this" line that is too long,
//   - a row in Settings or in the setup of a game without its symbol.
// What is said in full on purpose (the blood and gore warning, age, safety, privacy, what cannot be undone) is in ALLOW.
// Usage: node scripts/test-words.mjs [page=index.html] [only=lobby,adv] [shots=dir] [vp=1280x720,844x390,390x844] [large] [list]
//   shots=dir: a picture of every screen at every size too; list: print every block of words found
import {mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openUI} from './lib-ui.mjs';
import {SCREENS, RESET} from './ui-screens.mjs';
/* the setup of a game and the lobby get their short words together with the new modes (docs/work/mode-rules.md): only when asked for by name until then */
const LATER = /^(create|solo|adv.*|lobby-.*)$/;
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const VP = arg('vp', arg('shots', '') ? '1280x720,844x390,390x844' : '1280x720').split(',').map(v => v.split('x').map(Number));
const only = arg('only', ''), re = only && new RegExp('^(' + only.split(',').join('|').replace(/\*/g, '.*') + ')$'), out = arg('shots', ''), L = SCREENS.filter(s => re ? re.test(s[0]) : !LATER.test(s[0]));
if (out) mkdirSync(resolve(out), {recursive: true});
const BAN = /\b(server|bots?|device|restart\w*|relay|browser|makes? way|reload\w*|half of (the|a) night|network|WebCrypto)\b/i;
/* [screen, words, why they stay] */
const ALLOW = [
  [/^warn$/, /./, 'the blood and gore warning, in full'],
  [/^(age|age-birthday)$/, /./, 'age, in full'],
  [/^set-voice/, /18|everyone|friends|encrypted|Never stored|numbers|not told/, 'age, safety and privacy, in full'],
  [/^chat-/, /18|block|report|encrypted|players|only you|Only|reads?|safe|told|Attach|friends|Say hello/i, 'safety and privacy, in full'],
  [/^set-account$/, /Recovery|account|sign/i, 'what a recovery code can do'],
  [/^dlg-/, /./, 'questions before something that cannot be undone, and signing in'],
  [/^fr-(me|prof)/, /only there|other players|Only friends|offline to everyone|They stop|not told|Friends see|offline/i, 'privacy, in full'],
  [/^set-graphics/, /Restart/, 'the one thing the player has to do'],
  [/^news$/, /./, 'the updates themselves'],
  [/^ach-/, /./, 'what each achievement asks for'],
  [/^fr-(me|prof)/, /^(Have|Get|Be|Make|Change|Lose|Bleed|Survive|Play|Kill|Find|Walk) .*\.$/, 'what each achievement asks for'],
  [/./, /^One of you is the thing in the trees\.$/, 'the line under the title'],
  [/./, /^Also .*, /, 'the names of achievements'],
  [/^(cust-)/, /./, 'Customize (its own rules: 93-customize)'],
];
const bad = [], seen = new Set(), ok = (n, t) => ALLOW.some(([s, w]) => s.test(n) && w.test(t));
/* in the page: every visible block of words, and what kind it is */
const read = () => {
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight * 3) return false; for (let p = e; p && p != document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.display == 'none' || s.visibility == 'hidden' || +s.opacity < .05) return false } return true };
  /* only the screen in front */
  const top = ['dlg', 'warn', 'load', 'ach', 'news', 'fr', 'how', 'adv', 'hist', 'set', 'edit', 'end', 'wait', 'pause', 'line', 'lobby', 'play', 'menu'].map(i => document.getElementById(i)).find(e => e && !e.hidden && e.getClientRects().length);
  const all = [...(top ? top.querySelectorAll('*') : []), ...document.querySelectorAll('#hud *,#mwC *,#cap *,#nc *,#toast,#stall,#achT *,.chp *,#updC *')], O = [];
  for (const e of new Set(all)) {
    if (/^(SCRIPT|STYLE|SVG|PATH|OPTION|TEXTAREA)$/i.test(e.tagName) || e.closest('svg,.wh,.logo')) continue;
    const t = [...e.childNodes].filter(n => n.nodeType == 3).map(n => n.data).join(' ').replace(/\s+/g, ' ').trim();
    if (t.length < 2 || !/[a-z]/i.test(t) || !vis(e)) continue;
    O.push([t, e.matches('small,p,.dim,.dim *,.choice span,.osd') ? 'sub' : 'label']);
  }
  const tips = [...document.querySelectorAll('[data-what]')].map(e => e.dataset.what);
  const bare = [...document.querySelectorAll('#pane .sr:not(.kr),#hostOnly .f,#advO .f,#advO .tog')].filter(e => vis(e) && !e.querySelector('.sy')).map(e => e.textContent.trim().slice(0, 40));
  return {O, tips, bare};
};
/* the words in the code that come up in a night: say('...') */
for (const f of ['55-modes', '85-fx-camera-input', '85b-announce', '90-menu-ui', '94-play-flow']) for (const m of readFileSync('src/js/' + f + '.js', 'utf8').matchAll(/\bsay\(.*/g)) for (const q of m[0].slice(0, 400).split(/;|toast\(/)[0].replace(/', *[\d.]+, .*/, "'").matchAll(/'((?:[^'\\]|\\.)*[a-z]{2,} [^']*)'/g)) if (!/[+?(){}]/.test(q[1]) && (/[.]$/.test(q[1]) || q[1].split(' ').length > 7 || BAN.test(q[1]))) bad.push(`say (${f}): ${q[1]}`);
const words = t => t.split(/ · |: /).map(x => x.split(/\s+/).filter(w => /[a-z0-9]/i.test(w)).length).reduce((a, b) => Math.max(a, b), 0);
let U = await openUI({page: arg('page', 'index.html'), w: VP[0][0], h: VP[0][1]}); const {p, E} = U;
if (process.argv.includes('large')) await E('S.txt=2;accApply();0');
let night = 0;
for (const pass of [0, 1]) for (const [w, h] of VP) {
  const S = L.filter(s => !!s[2] == !!pass); if (!S.length) continue;
  await p.setViewportSize({width: w, height: h}); const touch = Math.min(w, h) < 500;
  await E(`setDev('${touch ? 'touch' : 'kb'}',1);0`);
  for (const [name, js, n, dev] of S) {
    if (dev === 1 && !touch || dev === 0 && touch) continue;
    try {
      await E(RESET(n) + ';0'); await E(js + ';0'); await U.settle();
      if (out) await p.screenshot({path: `${resolve(out)}/${name}-${w}.png`, animations: 'disabled'});
      if (w == VP[0][0]) {
        const {O, tips, bare} = await p.evaluate(read);
        for (const [t, k] of O) {
          const key = name + '|' + t; if (seen.has(key)) continue; seen.add(key);
          if (process.argv.includes('list')) console.log(`${name.padEnd(18)} ${k.padEnd(6)} ${t}`);
          if (ok(name, t)) continue;
          if (BAN.test(t)) bad.push(`${name}: banned word: ${t}`);
          if (/[a-z][.!?] +[A-Z]/.test(t)) bad.push(`${name}: two sentences: ${t}`);
          else if (k == 'sub' && words(t) > 6) bad.push(`${name}: a long line: ${t}`);
          else if (words(t) > 8) bad.push(`${name}: a long label: ${t}`);
          if (/[a-z]\.$/.test(t)) bad.push(`${name}: a full stop: ${t}`);
        }
        for (const t of new Set(tips)) if (words(t) > 9 || /\.$|\. /.test(t) || BAN.test(t)) bad.push(`${name}: "?" line: ${t}`);
        for (const t of new Set(bare)) bad.push(`${name}: no symbol: ${t}`);
      }
      console.error(name, w);
    } catch (e) { bad.push(`${name} ${w}: ${String(e.message || e).split('\n')[0]}`) }
  }
}
bad.push(...U.errs.map(e => 'page error: ' + e)); await U.close();
if (bad.length) { console.log([...new Set(bad)].join('\n')); console.log(new Set(bad).size + ' to fix'); process.exit(1) }
console.log('words ok');
