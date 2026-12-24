// The chat box is empty the moment a line is sent, and when the chat is closed (owner message 291), in the panel (game and
// friends), on the phone in a night and in the quick line; what could not be sent stays to be put right. Typed with real keys.
// Usage: node scripts/build.mjs && node scripts/test-chat-empty.mjs
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright'), root = resolve(new URL('..', import.meta.url).pathname);
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']}), errs = [];
for (const [tag, touch, vp] of [['keyboard', 0, {width: 900, height: 600}], ['phone', 1, {width: 390, height: 700}]]) {
  const ctx = await b.newContext({viewport: vp, ...(touch ? {isMobile: true, hasTouch: true} : {})}), p = await ctx.newPage(); p.on('pageerror', e => errs.push(tag + ': ' + e.message));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') }); await p.goto('file://' + join(root, 'index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 120000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s), wait = ms => p.waitForTimeout(ms); if (await p.isVisible('#wY')) await E(`$('wY').click()`); if (touch) await E(`setDev('touch',1);0`);
  await E(`window.requestAnimationFrame=()=>0;Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.host=false;LB.solo=false;LB.players=[{id:'me1',name:'You'},{id:'p2',name:'Hollis'}];CHAT.code='K7QX';Net.send=()=>1;
    window.__own=chatSend;window.__no=0;window.__sent=[];chatSend=t=>{if(__no)return 'Not now.';__sent.push(t);chatAdd({me:1,id:'me1',name:'You',x:t,k:'all',n:'n'+__sent.length,st:'ok'});return ''};
    dmSend=async(id,t)=>{if(__no)return 'Not now.';__sent.push(t);dmPut(id,{me:1,x:t,at:Date.now(),mid:'m'+__sent.length,st:'ok'});await new Promise(r=>setTimeout(r,120));return ''};
    FR.fr=[{id:'f2',fc:'QRSTUV',name:'Wren',st:'on'}];ACCT.ready=true;0`);
  for (const [n, open, shut] of [['the game chat', `chpShow('game');0`, 'chpClose();0'], ['a friend', `chpShow('dm','f2');0`, 'chpClose();0']]) {
    await E(open); await wait(300); const box = p.locator('#chPB input.chin'), v = () => box.inputValue();
    for (const [how, go] of [['Enter', () => p.keyboard.press('Enter')], ['the Send button', () => p.click('#chPB .chsend')]]) {
      const k = await E('__sent.length'); await box.click(); await p.keyboard.type('over here'); await go(); await wait(500);
      ok(await E('__sent.length') == k + 1 && await E('__sent[__sent.length-1]') == 'over here', `${tag}, ${n}, ${how}: sent once`); ok(await v() === '', `and the box is empty (${JSON.stringify(await v())})`);
    }
    await box.click(); await p.keyboard.type('second'); await E(n == 'a friend' ? `dmPut('f2',{me:0,x:'hey',at:Date.now(),mid:'x${tag}',st:'ok'});chpDraw();0` : `chatAdd({id:'p2',name:'Hollis',x:'hey',k:'all',n:'x${tag}',st:'ok'});0`); await wait(200); ok(await v() == 'second', 'a line of somebody else coming in leaves what is being typed');
    await E('__no=1;0'); await box.click(); await p.keyboard.press('Enter'); await wait(400); ok(await v() == 'second', 'what could not be sent stays'); await E('__no=0;0');
    await E(shut); await wait(200); await E(open); await wait(300); ok(await v() === '', 'closed and opened again: empty'); await E(shut);
  }
  /* the phone in the hand and the quick line, without a night around them */
  await E(`phOpen=()=>{};phTo(null);$('phI').value='at the barn';$('phC').requestSubmit();0`); await wait(350); ok(await E(`$('phI').value`) === '', `${tag}, the phone in a night: empty after sending`);
  await E(`PH.st='up';$('phI').value='wait';phClose();0`); ok(await E(`$('phI').value+JSON.stringify(PH.drafts)`) == '{}', 'and when it is put away');
  await E(`$('chQ').hidden=false;CHAT.quick=true;$('chQi').value='hello';$('chQ').requestSubmit();0`); await wait(200); ok(await E(`$('chQi').value`) === '', 'the quick line: empty');
  await ctx.close();
}
await b.close(); if (errs.length) { bad++; console.log('FAIL ' + errs[0]) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
