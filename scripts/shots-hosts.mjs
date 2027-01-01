// Who hosts a game, at the sizes people play at (owner message 99): the open games list, the code preview, friend and
// invite cards and the line after leaving, with ordinary and very long names, on a phone (both ways up) and a desktop.
// One page, no server: the lists and cards are filled by hand. Checks that no text runs outside its box.
// Usage: node scripts/build.mjs && node scripts/shots-hosts.mjs [outDir]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = resolve(process.argv[2] || '.shots-hosts'); mkdirSync(out, {recursive: true});
const file = 'file://' + resolve(new URL('../index.html', import.meta.url).pathname);
let fails = 0; const ok = (c, w) => { console.log(c ? 'ok  ' : 'FAIL', w); if (!c) fails++ };
const log = console.log;
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
try {
  const p = await (await b.newContext({viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1})).newPage();
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', '"Ada"') } catch (e) {} });
  await p.goto(file, {timeout: 240000});
  await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await p.waitForTimeout(3000);
  /* two friends (one with the longest name there is), and games with the same name */
  await E(`Net.kind='online';clearInterval(netUI.t);FR.fr=[{id:'u1',fc:'BRAM22',name:'Bram',st:'lobby',code:'AAAA'},{id:'u2',fc:'WWWW22',name:'WWWWWWWWWWWWWW',st:'night',code:'BBBB'}];
    window.G_=[{code:'AAAA',name:'Night owls',host:'Bram',hfc:'BRAM22',n:3,max:8,cap:7,ph:'lobby',mode:'classic',map:0,mon:1,len:20,at:Date.now()-60e3},
     {code:'CCCC',name:'Night owls',host:'Dov',hfc:'DOVV22',n:1,max:8,cap:7,ph:'lobby',mode:'hunt',map:1,mon:2,len:30,at:Date.now()-9e5},
     {code:'BBBB',name:'WWWWWWWWWWWWWWWWWWWWWWWW',host:'WWWWWWWWWWWWWW',hfc:'WWWW22',n:9,max:12,cap:11,ph:'night',mode:'survive',map:2,mon:2,len:30,late:0,taken:9,places:12,at:Date.now()-4e6},
     {code:'QQ22',name:'',host:'Sam',n:1,max:8,cap:7,ph:'lobby',mode:'classic',map:0,mon:1,len:20,at:Date.now()},{code:'WW33',name:'',host:'Sam',n:2,max:8,cap:7,ph:'lobby',mode:'classic',map:0,mon:1,len:20,at:Date.now()}];0`);
  const spill = () => E(`JSON.stringify([...document.querySelectorAll('#olist *,#jn *,#nc *,#toast')].filter(e=>e.offsetParent!==null||e.id=='toast').filter(e=>{const r=e.getBoundingClientRect(),q=(e.closest('.og,.ncard,.gcard')||e).getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1||r.right>q.right+1||r.bottom>q.bottom+1||getComputedStyle(e).overflowX=='visible'&&getComputedStyle(e).display!='inline'&&e.scrollWidth>e.clientWidth+1)}).map(e=>e.className+':'+e.textContent.slice(0,40)))`);
  await E(`openPlay()`); await p.waitForTimeout(4000);   // the first screen fades in from black
  for (const [n, w, h] of [['phone-side', 740, 360], ['phone-small', 640, 360], ['phone-up', 360, 740], ['desktop', 1280, 720]]) {
    await p.setViewportSize({width: w, height: h});
    const snap = async k => { await p.waitForTimeout(900); await p.screenshot({path: `${out}/${n}-${k}.png`, timeout: 90000}); const s = JSON.parse(await spill()); ok(!s.length, n + ' ' + k + ': nothing outside its box ' + s.join(' | ')) };
    await E(`NC.list.slice().forEach(n=>ncDrop(n.id));FR.fr.length=2;Net.kind='online';openPlay();playView('open');openList(G_);0`);
    await E(`toast('You left. Bram is hosting now.',60)`); await snap('list-and-line');
    await E(`$('toast').hidden=true;playView('join');$('codeIn').value='BBBB';joinMsg('Found it.','ok',G_[2]);0`); await snap('preview');
    await E(`toMenu();NC.list.slice().forEach(n=>ncDrop(n.id));FR.fr[0].code=FR.fr[1].code='CCCC';FR.fr[0].g=FR.fr[1].g={...G_[1],full:false};frGameCard('CCCC',true,'u1');0`); await snap('card');
    await E(`NC.list.slice().forEach(n=>ncDrop(n.id));frInvIn({id:'u2',fc:'WWWW22',name:'WWWWWWWWWWWWWW',code:'BBBB',g:G_[2]});0`); await snap('invite-long');
    await E(`NC.list.slice().forEach(n=>ncDrop(n.id));frInvIn({id:'u1',fc:'BRAM22',name:'Bram',code:'AAAA',g:G_[0]});0`); await snap('invite');
    /* games nobody named: a friend's own, by card and by invite */
    await E(`NC.list.slice().forEach(n=>ncDrop(n.id));FR.fr[0].code='AAAA';FR.fr[1].code='BBBB';FR.fr[0].g={...G_[0],name:'',full:false};frGameCard('AAAA',true,'u1');0`); await snap('card-unnamed');
    ok(await E(`NC.list[0].o.title`) == 'Bram opened a game', 'a friend\'s own unnamed game: ' + await E(`NC.list[0].el.textContent`));
    await E(`NC.list.slice().forEach(n=>ncDrop(n.id));frInvIn({id:'u1',fc:'BRAM22',name:'Bram',code:'AAAA',g:{...G_[0],name:''}});0`); await snap('invite-unnamed');
    ok(await E(`NC.list[0].o.title`) == 'Bram invited you to their game', 'an invite into it: ' + await E(`NC.list[0].el.textContent`));
    /* the Friends panel: who hosts is readable in every row */
    await E(`NC.list.slice().forEach(n=>ncDrop(n.id));FR.inv=[];ACCT.ready=true;ME.fc='ADAA22';for(const f of FR.fr)f.seen=Date.now();
      FR.fr[2]={id:'u3',fc:'CLEO22',name:'Cleo',st:'lobby',code:'AAAA',g:{...G_[0],full:false}};FR.fr[3]={id:'u4',fc:'DOVV22',name:'Dov',st:'lobby',code:'DDDD',g:{...G_[0],name:'',host:'WWWWWWWWWWWWWW',hfc:'WWWW22',full:false}};
      FR.fr[1].g={...G_[2],full:false};frOpen();0`); await snap('friends');
    const cut = JSON.parse(await E(`JSON.stringify([...$('frL').querySelectorAll('.frt span')].filter(s=>s.scrollWidth>s.clientWidth+1||s.scrollHeight>s.clientHeight+2).map(s=>s.textContent))`));
    ok(!cut.length, n + ' friends: nothing is cut off ' + cut.join(' | '));
    log(n, 'friends:', await E(`[...$('frL').querySelectorAll('.frt span')].map(s=>s.textContent).join(' || ')`));
    /* a lobby just taken over, with the line that says so */
    await E(`frClose(true);SET.name='';SET.open=true;hostGame(0);LB.code='LBBY';Net.room='LBBY';LB.players.push({id:'b',pid:'b',name:'Bram',role:'h',fc:'BRAM22'},{id:'c',pid:'c',name:'WWWWWWWWWWWWWW',role:'h',fc:'WWWW22'},{id:'d',pid:'d',name:'Dov',role:'m'});lobbyUI();chatButtons();toast('Cleo left. You are hosting now.',60);0`); await snap('lobby');
    ok(await E(`(()=>{const b=$('chB'),s=b.querySelector('span').getBoundingClientRect(),r=b.getBoundingClientRect();return !b.offsetParent||s.right<=r.right-4})()`), n + ' lobby: the Chat label is inside its button');
    const over = JSON.parse(await E(`JSON.stringify([...$('plist').children].flatMap(li=>{const k=[...li.children].filter(e=>e.getBoundingClientRect().width).map(e=>{const g=document.createRange();g.selectNodeContents(e);const r=(e.classList.contains('kick')?e.querySelector('svg'):e).getBoundingClientRect(),t=/* (the cross itself: the room to tap round it may reach over) */e.classList.contains('dim')&&!e.querySelector('svg')/* (on a phone an icon stands for the word) */?g.getBoundingClientRect():r;return [e.className,t.left,t.right]}).sort((a,b)=>a[1]-b[1]);return k.slice(1).filter((x,i)=>x[1]<k[i][2]-1).map(x=>li.textContent+' at '+x[0])}))`));
    ok(!over.length, n + ' lobby: nothing in a row runs into the next thing ' + over.join(' | '));
    ok(await E(`(()=>{const t=$('toast').getBoundingClientRect(),g=$('bGo').getBoundingClientRect();return t.bottom<=g.top||t.top>=g.bottom||t.left>=g.right||t.right<=g.left})()`), n + ' lobby: the line of news is not over Start');
    ok(await E(`(h=>h.scrollWidth<=h.clientWidth+1)($('pcount'))`), n + ' lobby: how many are here, whole');
    /* a private game: its code, with Copy and Share */
    await E(`$('toast').hidden=true;SET.open=false;lobbyUI();0`); await snap('lobby-private');
    const cb = JSON.parse(await E(`JSON.stringify(['bCopy','bShareG'].map(i=>{const r=$(i).getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)}))`)), one = Math.abs(cb[0][0] - cb[1][0]) > 5;
    ok(one ? cb[0][1] == cb[1][1] && cb[0][3] == cb[1][3] : cb[0][0] == cb[1][0] && cb[0][2] == cb[1][2], n + ' private lobby: Copy and Share line up ' + JSON.stringify(cb));
    ok(await E(`(()=>{const k=$('lKind').getBoundingClientRect(),h=$('soloH'),t=h.getBoundingClientRect();return h.scrollWidth<=h.clientWidth+1&&(!k.width||k.right<=t.left||k.bottom<=t.top+4||t.bottom<=k.top+4/* (above them) */)})()`), n + ' private lobby: the game\'s name is whole, and clear of the words before it');
    await E(`$('toast').hidden=true;LB.host=false;LB.code='';Net.room=null;0`);
  }
} catch (e) { console.error(e); fails++ }
await b.close();
console.log(fails ? fails + ' FAILED' : 'hosts shots ok'); process.exit(fails ? 1 : 0);
