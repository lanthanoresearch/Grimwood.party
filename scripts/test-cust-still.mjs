// The Customize page holds still (owner message 105): nothing you change there may move the page. For every tab and
// section, on a computer, a phone upright and a phone sideways, at both text sizes and in feet and metres, this drags
// each slider end to end and presses every choice, and fails if any row, card, line of text or button changes its
// place or its size, or if the page's height or scroll place changes.
// Also checks the loadout bar and Save flow: changes are drafts until Save, New adds a loadout, switching with unsaved
// changes asks first, and Save persists the named loadouts.
// Usage: node scripts/test-cust-still.mjs [outDir] [only=<part of a screen's name>] [tab=body,feats] [shots=0]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-cust-still'); mkdirSync(out, {recursive: true});
const SCREENS = [['computer', 1280, 720, 1], ['big-computer', 1920, 1080, 1], ['phone-up', 390, 844, 1], ['small-phone-up', 360, 640, 2], ['phone-side', 844, 390, 1], ['small-phone-side', 667, 375, 2]].filter(s => s[0].includes(arg('only', '')));
const errs = [], bad = [];
let fails = 0; const ok = (v, what) => { console.log(v ? '  ok  ' : '  FAIL', what); if (!v) { fails++; bad.push(what) } };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 0});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
/* ---------- loadout bar and Save: drafts, naming, adding, switching and saving ---------- */
await E(`S.txt=1;S.units='imp';S.calm=1;accApply();dlgClose();if(!$('cust').hidden)closeCustNow();const a=cleanAp({}),sp=splitAp(a);ME.ap=a;ME.name='';ME.person=sp.p;ME.loadouts=[{id:'l1',name:'Loadout 1',ap:sp.l}];ME.cur='l1';lookSave();openCust('body');0`);
ok(await E(`!!$('loBar')&&document.querySelectorAll('#loBar button[data-lo]').length==1&&$('loPopW').hidden&&$('loBtnN').textContent=='Loadout 1'&&$('loBtn').getAttribute('aria-label').startsWith('Loadout: Loadout 1')&&$('bCSave').disabled`), 'a saved player starts with one loadout button and nothing to save');
await E(`$('loBtn').click();0`);
ok(await E(`!$('loPopW').hidden&&document.querySelectorAll('#loPop .loPick[data-lo]').length==1&&$('loName').value=='Loadout 1'&&document.querySelectorAll('#loPop .loIc').length==6&&getComputedStyle(document.querySelector('#loPop .loIcos')).display=='none'&&getComputedStyle(document.querySelector('#loPop .loForm')).display=='none'&&$('loEdit-l1').getAttribute('aria-expanded')=='false'&&$('loDel-l1').disabled`), 'the loadout button opens a popup with the list, an Edit button hiding the name box and icons, and no Remove on the only loadout');
await E(`$('loEdit-l1').click();const n=$('loName');n.focus();n.value='Winter';n.dispatchEvent(new Event('input',{bubbles:true}));0`);
ok(await E(`$('loBtnN').textContent=='Loadout 1'&&document.querySelector('#loPop .loPick[data-lo=l1] .loPickN').textContent=='Loadout 1'&&$('bCSave').disabled&&getComputedStyle(document.querySelector('#loPop .loIcos')).display=='flex'&&$('loEdit-l1').getAttribute('aria-expanded')=='true'`), 'Edit shows the name box and icon choices; typing a new name changes nothing until Set name');
await E(`$('loSet-l1').click();0`);
ok(await E(`$('loBtnN').textContent=='Winter'&&$('loBtn').getAttribute('aria-label').startsWith('Loadout: Winter')&&document.querySelector('#loPop .loPick[data-lo=l1] .loPickN').textContent=='Winter'&&!$('bCSave').disabled&&!JSON.parse(localStorage.getItem('gw_loadouts')).some(l=>l.name=='Winter')&&getComputedStyle(document.querySelector('#loPop .loIcos')).display=='none'`), 'Set name applies the new name as a draft, not yet saved, and closes Edit');
/* empty and repeated names are refused and leave the name as it was */
await E(`$('loEdit-l1').click();const n=$('loName');n.value='   ';n.dispatchEvent(new Event('input',{bubbles:true}));$('loSet-l1').click();0`);
ok(await E(`$('loErr-l1').textContent=='Type a loadout name first.'&&!$('loErr-l1').hidden&&document.querySelector('#loPop .loPick[data-lo=l1] .loPickN').textContent=='Winter'`), 'an empty loadout name is refused with a clear reason');
await E(`const n=$('loName');n.value='winter';n.dispatchEvent(new Event('input',{bubbles:true}));$('loSet-l1').click();0`);
ok(await E(`$('loErr-l1').textContent.includes('already this loadout')&&document.querySelector('#loPop .loPick[data-lo=l1] .loPickN').textContent=='Winter'`), 'the same name in other capitals is refused');
await E(`$('bCSave').click();0`);
ok(await E(`JSON.parse(localStorage.getItem('gw_loadouts')).some(l=>l.name=='Winter')&&$('bCSave').disabled`), 'Save keeps the loadout name');
await E(`$('loNew').click();0`);
ok(await E(`ME.loadouts.length==2&&document.querySelectorAll('#loPop .loPick[data-lo]').length==2&&!$('loPopW').hidden&&!$('bCSave').disabled`), 'New adds a second loadout as a draft inside the popup');
await E(`$('bCSave').click();0`);
ok(await E(`JSON.parse(localStorage.getItem('gw_loadouts')).length==2&&$('bCSave').disabled`), 'Save keeps the second loadout');
await E(`document.querySelector('#loPop .loPick[data-lo=l1]').click();const v=(ME.ap.hat|0)==1?2:1;setAp({...ME.ap,hat:v});0`);
ok(await E(`ME.cur=='l1'&&$('loPopW').hidden&&$('loBtnN').textContent=='Winter'&&lookDirty()`), 'picking a loadout closes the popup and shows it on the button');
await E(`$('loBtn').click();0`);
ok(await E(`!$('loPopW').hidden&&document.querySelector('#loPop .loPick[data-lo=l1]').getAttribute('aria-pressed')=='true'`), 'the popup marks the loadout in use');
await E(`document.querySelector('#loPop .loPick[data-lo=l2]').click();0`);
ok(await E(`DLG.on&&$('dlgT').textContent=='Unsaved changes'&&ME.cur=='l1'`), 'switching loadout with unsaved changes asks first');
await E(`[...$('dlgR').children].find(b=>b.textContent=='Cancel').click();0`);
ok(await E(`!DLG.on&&ME.cur=='l1'&&lookDirty()&&!$('loPopW').hidden`), 'Cancel stays on the draft with the popup still open');
await E(`document.querySelector('#loPop .loPick[data-lo=l2]').click();0`);
await E(`[...$('dlgR').children].find(b=>b.textContent=='Discard').click();0`);
ok(await E(`!DLG.on&&ME.cur=='l2'&&!lookDirty()&&$('loPopW').hidden`), 'Discard throws the draft away, switches and puts the popup away');
/* one clean loadout again for the stillness runs */
await E(`const a=cleanAp({}),sp=splitAp(a);ME.ap=a;ME.name='';ME.person=sp.p;ME.loadouts=[{id:'l1',name:'Loadout 1',ap:sp.l}];ME.cur='l1';lookSave();openCust('body');0`);

/* runs in the page: where everything is, and what changed since */
await E(`window.__still = {
  /* the parts whose job is to move: the filled bars, the mark of what a change did (between the name and the number,
     within the line), the slider's own knob; what the card of the picked thing says (the card itself holds still) */
  skip: '.sbar *, .std, .std *, #cMore, #cMore *, #thPic *, #thS, #thS *',/* (the thing's stats text changes with the pick; the card itself holds still) */
  /* text may change its width inside its line; places and heights may not */
  snap() {
    const M = new Map();
    for (const e of document.querySelectorAll('#cust *')) {
      if (e.matches(this.skip) || e.closest('svg') && e.tagName != 'svg') continue;
      const r = e.getBoundingClientRect();
      const inline = e.matches('.stv,.cfv,.stn,.fv,i');
      M.set(e, inline ? [0, r.top, 0, r.height] : [r.left, r.top, r.width, r.height]);
    }
    const c = $('cbody'), s = $('spanel');
    return {M, page: [c.scrollTop, c.scrollHeight, s.scrollTop, s.scrollHeight]};
  },
  name: e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && e.className.baseVal === undefined ? '.' + e.className.trim().split(/\\s+/).join('.') : '') + ' in ' + ((e.closest('[data-k]') || {dataset: {}}).dataset.k || '-') + ' "' + (e.textContent || '').slice(0, 40) + '"',
  diff(a, b) {
    const L = [];
    a.page.forEach((v, i) => { if (v != b.page[i]) L.push(['list scroll', 'list height', 'stats scroll', 'stats height'][i] + ' ' + v + ' -> ' + b.page[i]) });
    for (const [e, r] of b.M) { const q = a.M.get(e); if (!q) { L.push('new: ' + this.name(e)); continue } if (!(r[2] || r[3]) != !(q[2] || q[3])) continue; /* (a hair style that does not go with the other body: not there to pick, 93-customize) */ if (r.some((v, i) => Math.abs(v - q[i]) > .6)) L.push(this.name(e) + ' [' + q.map(v => v.toFixed(1)) + '] -> [' + r.map(v => v.toFixed(1)) + ']') }
    for (const e of a.M.keys()) if (!b.M.has(e)) L.push('gone: ' + this.name(e));
    return L;
  },
  /* everything that can be changed on the page as it is now, one after the other */
  run() {
    const c = $('cbody'), res = [];
    c.scrollTop = Math.min(60, c.scrollHeight - c.clientHeight);
    const S0 = this.snap(); let n = 0;
    const check = what => { n++; const d = this.diff(S0, this.snap()); if (d.length && res.length < 8) res.push(what + ': ' + d.slice(0, 3).join(' | ')) };
    for (const i of [...c.querySelectorAll('input[type=range]')]) {
      const lab = i.getAttribute('aria-label'), lo = +i.min, hi = +i.max;
      for (let q = 0; q <= 40; q++) { i.value = lo + (hi - lo) * (q <= 20 ? q / 20 : (40 - q) / 20); i.dispatchEvent(new Event('input', {bubbles: true})); check('drag ' + lab + ' to ' + i.value) }
    }
    const B = [...c.querySelectorAll('.cf button, .feat button')];
    for (const x of B) { if (x.disabled || x.closest('[inert]')) continue; x.click(); check('press ' + (x.getAttribute('aria-label') || x.textContent).slice(0, 30)) }
    /* the whole look at random, and back */
    for (let k = 0; k < 12; k++) { setAp(randAp()); custUI(); check('randomize') }
    custUndo(); check('undo');
    /* Save turns the draft into the saved one and the button goes quiet, without moving anything */
    const sv = $('bCSave'); if (sv && !sv.disabled) { sv.click(); check('press Save') }
    return {n, res};
  }};0`);
for (const [name, w, h, txt] of SCREENS) {
  await p.setViewportSize({width: w, height: h});
  for (const units of w > 1000 ? ['imp'] : ['imp', 'met']) {
    await E(`S.txt=${txt};S.units='${units}';S.calm=1;accApply();ME.ap=cleanAp({});menuScene();openCust('body');window.__me=G.ents;G.ents=[];0`); // only the page is on trial: without the person in the scene every change is quick
    await p.addStyleTag({content: '#cust *{animation:none!important;transition:none!important}'});
    const tabs = JSON.parse(await E(`JSON.stringify([...$('ctabs').querySelectorAll('button[data-v]')].map(b=>b.dataset.v))`)).filter(t => !arg('tab', '') || arg('tab', '').split(',').includes(t));
    for (const t of tabs) {
      await E(`document.querySelector('#ctabs [data-v=${t}]').click();0`);
      {
        const r = JSON.parse(await E(`setAp(cleanAp({}));JSON.stringify(__still.run())`)), at = `${name} ${units} ${t}`;
        console.log(r.res.length ? 'MOVED' : 'still', at, r.n + ' changes');
        for (const x of r.res) { bad.push(at + ': ' + x); console.log('   ', x) }
        if (arg('shots', '1') != '0' && units == 'imp' && (t == 'body' || t == 'head' || t == 'held')) { await E(`G.ents=window.__me;setAp(cleanAp({}));tick(.05);G.ents=[];0`); await p.screenshot({path: `${out}/${name}-${t}.png`, timeout: 0}) }
      }
    }
    await E(`dlgCancel();if(!$('cust').hidden)closeCustNow();0`);
  }
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1) }
if (bad.length) { console.error(fails + ' failed checks, ' + bad.length + ' problems'); process.exit(1) }
console.log('the page holds still');
