// Customize with keys and a controller: the Stats button of a phone, the loadouts pop-up and the menu behind the three dots
// are reached, pressed and left without a mouse, and one press of B or Escape closes one thing.
//   node scripts/test-cust-keys.mjs
import {navBoot} from './lib-nav.mjs';
let fails = 0; const ok = (v, what, extra) => { console.log((v ? 'ok   ' : 'FAIL ') + what + (extra !== undefined && !v ? ' ' + JSON.stringify(extra) : '')); if (!v) fails++ };
for (const [w, h, name] of [[1280, 720, 'computer'], [390, 844, 'upright'], [844, 390, 'sideways']]) {
  const g = await navBoot({w, h, store: {name: 'Ada'}}), {p, E, pad} = g, wait = ms => p.waitForTimeout(ms), at = () => E(`document.activeElement&&document.activeElement.id||document.activeElement.className||''`);
  await E(`S.calm=1;menuScene();show('menu');0`); await pad('Down'); await E(`openCust('head');0`); await wait(120);
  ok(await E(`$('ctabs').contains(document.activeElement)`), name + ': a controller starts on the kinds');
  /* everything that can be pressed can be reached with the stick */
  const seen = new Set(), all = await E(`navTop().list.filter(e=>e.closest('#cust')&&!e.closest('#cbody')).map(e=>e.id||e.dataset.v||e.dataset.sec||e.className)`);
  const name1 = () => E(`(e=>e.id||e.dataset.v||e.dataset.sec||e.className)(document.activeElement)`);
  for (const d of ['Up', 'Right', 'Down', 'Left', 'Down', 'Right', 'Up', 'Left']) for (let i = 0; i < 14; i++) { seen.add(await name1()); const a = await name1(); await pad(d); if (await name1() == a) break }
  for (const id of ['bCDone', 'bMore', ...(name == 'computer' ? [] : ['stBtn', 'thOpen'])]) ok(all.includes(id) && seen.has(id), name + ': the stick reaches ' + id, [...seen]);
  if (name != 'computer') {
    await E(`$('stBtn').focus();0`); await pad('A'); ok(await E(`$('cust').dataset.stats=='open'&&$('stBtn').getAttribute('aria-expanded')=='true'`) && await at() == 'stBtn', name + ': A opens the stats and stays on the button');
    await pad('A'); ok(await E(`$('cust').dataset.stats=='shut'`), name + ': A closes them again');
  }
  await E(`$('loBtn').focus();0`); await pad('A'); await wait(80);
  ok(await E(`!$('loPopW').hidden&&$('loPop').contains(document.activeElement)`), name + ': A on the loadout opens the pop-up, with the focus in it', await at());
  ok(await E(`navTop().list.every(e=>$('loPop').contains(e)||e.id=='gear')`), name + ': nothing behind the pop-up can be reached', await E(`navTop().list.map(e=>e.id||e.className)`));
  await pad('B'); await wait(60); ok(await E(`$('loPopW').hidden&&!$('cust').hidden`) && await at() == 'loBtn', name + ': B closes only the pop-up', await at());
  await p.keyboard.press('Enter'); await wait(80); ok(await E(`!$('loPopW').hidden`), name + ': Enter opens it');
  await p.keyboard.press('Escape'); await wait(60); ok(await E(`$('loPopW').hidden&&!$('cust').hidden`) && await at() == 'loBtn', name + ': Escape closes only the pop-up', await at());
  await E(`loPopOpen();navStep();0`); ok(await E(`$('loPopW').hidden&&!$('cust').hidden`), name + ': and so does Back of the phone');
  await E(`$('bMore').focus();0`); await pad('A'); await wait(60); ok(await E(`!$('cMore').hidden&&$('cMore').contains(document.activeElement)`), name + ': the three dots open their menu');
  await pad('B'); await wait(60); ok(await E(`$('cMore').hidden&&!$('cust').hidden`) && await at() == 'bMore', name + ': B closes only the menu', await at());
  await pad('B'); await wait(80); ok(await E(`$('cust').hidden`), name + ': B again leaves');
  if (g.errs.length) { fails++; console.log('FAIL page errors: ' + g.errs.slice(0, 3).join(' | ')) }
  await g.close();
}
console.log(fails ? fails + ' failed' : 'customize keys ok'); process.exit(fails ? 1 : 0);
