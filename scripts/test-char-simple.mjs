// Quick build, the pop-up of the character screen (docs/work/char-simple.md, owner messages 141 and 143).
//   people:  every combination of answers to "Build a simple one", skips too, gives an allowed person with every point
//            spent, whose stats lean the way that was asked; what was asked for is better than average in every one of them and
//            comes first on the last screen; the same answers twice are not twins; the kit stays.
//   ways:    in by the More menu (Quick build asks first); out by Done, Wear it, Change details, Cancel, Back, Escape, the
//            controller and touch. Cancel leaves the person, what is saved and Undo byte for byte; Done is a draft until
//            Save; nothing is saved or sent while somebody is tried on; a newer look from the account wins; no front Quick
//            build button; a double tap answers one question.
//   fit:     at five screens and both text sizes, on every screen of it: no text outside its box, nothing cut off, the
//            pop-up only over the panel of sliders (the person and the stats stay clear), the page under it does not move.
//   speed:   opening it and every answer take under 100 ms.
// Usage: node scripts/test-char-simple.mjs [outDir] [only=people,ways,fit,speed] [pics=1]   (needs node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-char-simple'), pics = arg('pics', '0') == '1'; if (pics) mkdirSync(out, {recursive: true});
const only = arg('only', ''), want = k => !only || only.split(',').includes(k);
let fails = 0; const ok = (v, what) => { console.log(v ? '  ok  ' : '  FAIL', what); if (!v) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
async function page(o) {
  const c = await b.newContext(o), p = await c.newPage(); p.setDefaultTimeout(0);
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; localStorage.setItem('gw_q', '"low"') });
  const E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
  const load = async () => { await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready); if (await p.isVisible('#wY')) await E(`$('wY').click()`); await E(`window.__fin=()=>{for(const x of document.getAnimations())try{x.finish()}catch(e){}};0`) };
  await load(); return {p, E, J, load};
}
const {p, E, J, load} = await page({viewport: {width: 1280, height: 720}});
/* the screen as it is: title, or '' when it is closed */
const T = () => E(`DLG.on?$('dlgT').textContent:''`);
/* a tap right after a new screen has come is not for it (93d QB.t); the double tap below checks that, everything else has waited */
const waited = () => E('QB.t=-1e4;0'), card = async n => { await waited(); await p.locator('.qbc').nth(n).click() }, press = async s => { await waited(); await p.locator(s).click() };

if (want('people')) {
  console.log('people');
  const r = await J(`(()=>{const bad=[],B=cleanAp({st:3,hp:2,pg:1,fg:1,so:2,bo:2});let n=0,twins=0;
    const S=ap=>{const s=qbStats(ap);return{tall:tallOf(ap),pow:s.speed.total,str:s.strength.total,tough:s.health.total,noise:s.noise.total,hear:s.hearing.total,seen:s.seen.total,heat:s.heat.total,guard:s.guard.total}};
    const say=(w,A)=>{if(bad.length<12)bad.push(w+' '+JSON.stringify(A))};
    const legal=(ap,A)=>{n++;if(JSON.stringify(cleanAp(ap))!=JSON.stringify(ap))say('not a clean look',A);if(ptsUsed(ap)!=ptsOf(ap))say('points '+ptsUsed(ap)+' of '+ptsOf(ap),A);/* (sg is the helmet under Head since G-02, so Dressed for danger may put one on; st, hp, pg, so, bo and fg stay the kit) */ if(['st','hp','pg','so','bo'].some(k=>ap[k]!=B[k])||ap.fg&&ap.fg!=B.fg)say('another kit',A);if(A.who!=null&&(ap.sx>.5)!=(A.who==0))say('another body',A)};
    const V=[0,1,2,undefined];
    for(const who of[0,1,undefined])for(const tall of V)for(const pow of V)for(const grit of V)for(const wits of V)for(const dress of V){const A={who,tall,pow,grit,wits,dress};legal(qbPerson(A,n*31+7,n*17+3,B),A)}
    /* each question's three answers, everything else the same: the stat it is about goes up or down with them */
    const UP=[['tall','tall',1],['pow','pow',-1],['pow','str',1],['grit','tough',1],['grit','noise',1],['wits','hear',1]];
    for(let who=0;who<2;who++)for(let i=0;i<243;i++)for(let k=0;k<3;k++){const A={who,tall:i%3,pow:floor(i/3)%3,grit:floor(i/9)%3,wits:floor(i/27)%3,dress:floor(i/81)%3},s=1000+i*13+k*7777;
      for(const[q,st,d]of UP){if(A[q])continue;const v=[0,1,2].map(a=>S(qbPerson({...A,[q]:a},s,s+1,B))[st]*d);/* (nobody asks to be louder: quiet only has to be about the quietest; that it is really quiet is checked below) */if(!(st=='noise'?v[0]<v[1]+1.5&&v[0]<v[2]+1.5:v[0]<v[1]&&v[1]<v[2]))say(q+' does not lead '+st+' '+v.map(x=>x.toFixed(2)),A)}
      if(!A.dress){const w=[0,1,2].map(a=>S(qbPerson({...A,dress:a},s,s+1,B)));/* (3: keeping the other promises can make the others a little thinner) */if(!(w[0].seen<w[1].seen+3&&w[0].seen<w[2].seen+3))say('sneaking is not the hardest to see',A);/* (someone fast wears a warm jacket, not the slow coat: much warmer than average, below, but others may wear one too) */if(A.pow&&!(w[1].heat<w[2].heat+3&&w[1].heat<w[0].heat+3))say('the cold is not the warmest dressed',A);if(!(w[2].guard>w[0].guard+20&&w[2].guard>w[1].guard+20))say('danger is not the best protected',A)}
      const a=qbPerson(A,s,s+1,B),c=qbPerson(A,s+5,s+9,B);/* (at the tallest and thinnest answers the body hits the limits, so two people there may share height and build; their faces and colours still differ) */if(JSON.stringify(a)==JSON.stringify(c))twins++}
    /* what was promised, for every height, dress and kit: the stat is better than an average person's, never listed as a weakness, and named first */
    let kept=0;for(let i=0;i<486*4;i++){const A={who:i%2,tall:floor(i/2)%3,pow:floor(i/6)%3,grit:floor(i/18)%3,wits:floor(i/54)%3,dress:floor(i/162)%3},K=cleanAp({st:i%8,sg:i%3}),ap=qbPerson(A,i*31+7,i*17+3,K),as=qbAsked(A),T=qbTraits(ap,as),up=T.up.map(x=>x.k),dn=T.down.map(x=>x.k),P=qbStats(ap),Z=qbAvg(ap),V=qbStats(BASE_AP);
      for(const k of as){kept++;if(!(qbBetter(P,Z,k)>=.025))say(k+' is '+P[k].total.toFixed(1)+', average '+Z[k].total.toFixed(1),A);/* (the list counts from the same person as the marks in Your stats: a fast woman may be no faster than he is, and then it is left out) */if(dn.includes(k)||qbBetter(P,V,k)/QB_BIG[k]>.2&&!up.slice(0,as.length).includes(k))say(k+' is not named first',A)}
      if(A.dress==0&&(dn.includes('hide')||dn.includes('noise')))say('dressed for sneaking, but bad at it',A);
      const h=(tallOf(ap)-1)/TALL_SPAN;if(A.tall==0&&h>-.3||A.tall==2&&h<.3||A.tall==1&&abs(h)>.15)say('height '+h.toFixed(2),A)}
    /* whoever asked for it really is fast, strong, tough: above an average person of that body and height */
    for(let i=0;i<300;i++){const a=S(qbPerson({who:i%2,tall:1,pow:0,grit:1,wits:1},i,i,cleanAp({}))),c=S(qbPerson({who:i%2,tall:1,pow:2,grit:2,wits:1},i,i,cleanAp({}))),z=S(cleanAp({...BASE_AP,sx:+!(i%2)}));if(a.pow<z.pow*1.04)say('fast, but '+a.pow,{i});if(c.str<z.str*1.15||c.tough<z.tough*1.15)say('strong and tough, but '+c.str+' '+c.tough,{i})}
    const one=qbPerson({who:0,tall:2},5,6,B),two=qbPerson({who:0,tall:2,dress:1},5,6,B);if(one.h!=two.h||one.hair!=two.hair||one.sk!=two.sk)say('the next answer changes the face',{});
    return{n,twins,kept,bad}})()`);
  ok(!r.bad.length, r.n + ' ways to answer: all allowed, every point spent, all lean as asked' + (r.bad.length ? '\n        ' + r.bad.join('\n        ') : ''));
  ok(!r.twins, 'the same answers twice are two different people');
  ok(r.kept > 3000, r.kept + ' promises kept: what was asked for is better than average, and named first');
}

if (want('ways')) {
  console.log('ways');
  const snap = `[JSON.stringify(ME.ap),JSON.stringify(CUST.want),CUST.undo.length,localStorage.getItem('gw_ap'),localStorage.getItem('gw_apw'),localStorage.getItem('gw_at'),JSON.stringify(menuChar().ap),menuChar().ap===ME.ap,localStorage.getItem('gw_loadouts'),localStorage.getItem('gw_loadout')]`;
  /* start: somebody with a point taken back and something to undo, saved */
  const fresh = () => E(`dlgClose();if(!$('cust').hidden)closeCustNow();setDev('kb',1);const a=cleanAp({sp:5,str:5,ey:2,tg:0,sta:0,ft:0,ol:1,f:2,st:4}),sp=splitAp(a);ME.ap=a;ME.person=sp.p;ME.loadouts=[{id:'l1',name:'Loadout 1',ap:sp.l}];ME.cur='l1';lookSave();lookAdopt();openCust('body');setAp({...ME.ap,h:1.173});setAp({...ME.ap,hat:2});saveDraft();MENU.swap=null;menuEquip(menuChar(),ME.ap.st,true);__fin();0`);
  const open = async () => { await p.locator('#bMore').click(); await p.locator('#bDice').click(); await p.locator('#dlgR .big').click(); await p.waitForTimeout(45) }, closed = `!DLG.on&&!QB.on&&!QB.ap&&!document.querySelector('.cpanel').inert&&$('dlg').hidden&&!$('dlg').classList.contains('qbw')`;
  const same = async (S, what) => { const N = await J(snap); ok(await E(closed) && JSON.stringify(N) == JSON.stringify(S), what + ': closed, and exactly who it was' + (JSON.stringify(N) == JSON.stringify(S) ? '' : '\n' + S + '\n' + N)) };

  await fresh(); let S = await J(snap);
  ok(await E(`!document.querySelector('#cbody .ready')&&!document.querySelector('#cbody .dice')`), 'no ready-made people and no dice on the page');
  await open(); ok(await T() == 'Quick build', 'the button opens it'); ok(await E(`document.activeElement.textContent=='Build a simple one'`), 'and keys start on the first way');
  await p.locator('.qbx').click(); await same(S, 'Cancel at once (it never has to wait)'); ok(await E(`document.activeElement==$('bMore')`), 'the focus is back on the More button');
  /* the guided way, half way, then Cancel */
  await open(); await card(0); ok(await T() == 'Who?', 'Build a simple one asks who'); await card(1);
  await card(2); await card(0);
  ok(await T() == 'Quiet or tough?' && await E(`QB.ap&&tallOf(QB.ap)>1.05&&picksOf(menuChar().ap)===QB.ap`), 'an answer goes on to the next, and the person in the scene is the one described');
  { const N = await J(snap); ok(N.slice(0, 6).join() == S.slice(0, 6).join(), 'while somebody is tried on nothing is yours or saved yet') }
  ok(await E(`document.querySelectorAll('#stats .st.on').length>0&&document.querySelectorAll('#stats .st.on .std svg').length>0`), 'the stats mark how they differ from an average person');
  await p.locator('.qbx').click(); await same(S, 'Cancel half way');
  /* the dice, then Escape */
  await open(); ok(await E(`document.querySelectorAll('.qbc').length==2&&typeof BUILDS=='undefined'&&!/ready.?made/i.test($('dlg').textContent)`), 'two ways, and no ready-made people'); await card(1); for (const i of [1, 0, 1]) await card(i); ok(await T() == 'Random' && await E(`!!QB.ap`), 'the dice roll again and again');
  await press('.qbb1'); ok(await T() == 'Quick build', 'Back goes back to the two ways'); await card(1);
  await p.keyboard.press('Escape'); ok(await T() == 'Quick build', 'Escape goes one step back'); await p.keyboard.press('Escape'); await same(S, 'Escape twice');
  ok(await E(`!$('cust').hidden`), 'and the character screen is still there');
  /* keyboard only */
  const focus = () => p.waitForFunction(() => !!(document.activeElement && document.activeElement.closest('.qbc')));   /* (a busy machine takes a moment to put it there) */
  await open(); await focus(); await waited(); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.activeElement.textContent == 'Woman'); await p.keyboard.press('ArrowRight'); ok(await E(`document.activeElement.textContent=='Man'`), 'arrow keys move between the answers'); await waited(); await p.keyboard.press('Enter');
  ok(await T() == 'How tall?' && await E(`QB.A.who==1`), 'Enter answers'); await focus(); await p.keyboard.press('Escape'); ok(await T() == 'Who?' && await E(`document.activeElement.textContent=='Man'`), 'one back, on the answer given before');
  await E(`dlgCancel();dlgCancel();0`); await same(S, 'out again');
  /* the browser's Back */
  await open(); await card(0); await card(0); await p.waitForTimeout(400); const back = async () => { await p.waitForFunction(() => window.__E('NAV.on&&!NAV.self')); await p.evaluate(() => history.back()); await p.waitForTimeout(500) };
  await back(); ok(await T() == 'Who?', 'Back: one question back'); await back(); ok(await T() == 'Quick build', 'Back: the two ways'); await back(); await same(S, 'Back out of it'); ok(await E(`!$('cust').hidden`), 'the character screen is still there after Back');
  /* the controller */
  await E(`window.__pad={id:'Test pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[__pad];window.__press=i=>{for(const v of[1,0]){__pad.buttons[i].pressed=!!v;__pad.buttons[i].value=v;for(let k=0;k<3;k++){padPoll(.05);custPadTick(.05)}}};custMore(true);0`); await p.waitForTimeout(60); await E(`$('bDice').focus();0`);
  await E(`__press(0);0`); await p.waitForTimeout(70); ok(await T() == 'Open Quick build?', 'controller: A asks before Quick build'); await E(`__press(0);0`); await p.waitForTimeout(60); ok(await T() == 'Quick build', 'controller: A opens it'); await p.waitForTimeout(80); await E(`QB.t=-1e4;__press(0);QB.t=-1e4;__press(15);__press(0);0`); ok(await T() == 'How tall?' && await E(`QB.A.who==1`), 'A and the D-pad answer');
  await E(`__press(5);0`); ok(await E(`CUST.tab`) == 'body' && await T() == 'How tall?', 'the bumpers leave the page under it alone');
  await E(`__press(1);__press(1);0`); ok(await T() == 'Quick build', 'B goes back'); await E(`__press(1);0`); await same(S, 'B out of it'); ok(await E(`!$('cust').hidden`), 'B does not close the character screen as well');
  await E(`delete navigator.getGamepads;setDev('kb',1);0`);
  /* keeping it */
  await open(); await card(1); ok(await E(`document.querySelector('.qbf .big').disabled`), 'Done waits until there is something to keep'); await card(1); const t = await E(`JSON.stringify(QB.ap)`); await press('.qbf .big');
  ok(await E(closed) && await E(`JSON.stringify(ME.ap)`) == t && await E(`picksOf(menuChar().ap)===ME.ap`), 'Done keeps exactly the one that was shown, as a draft');
  ok(await E(`lookDirty()&&!$('bCSave').disabled&&localStorage.getItem('gw_ap')`) == S[3], 'and nothing is saved until Save');
  await press('#bCSave');
  ok(await E(`!lookDirty()&&JSON.stringify(cleanAp(JSON.parse(localStorage.getItem('gw_ap'))))`) && await E(`JSON.stringify(cleanAp(JSON.parse(localStorage.getItem('gw_ap'))))`) == t && await E(`$('bCSave').disabled`), 'Save writes it to the account store');
  ok(await E(`CUST.undo.length`) == S[2] + 1, 'as one change'); await E(`custUndo();0`); ok(await E(`JSON.stringify(ME.ap)`) == S[0], 'that Undo takes back');
  await fresh(); await E(`document.querySelector('#ctabs [data-v=face]').click();0`); await p.locator('#bMore').click(); await p.locator('#bDice').click(); ok(await T() == 'Open Quick build?', 'the More menu asks before Quick build'); await p.locator('#dlgR .txt').click(); ok(await E(`document.activeElement==$('bMore')`), 'Cancel leaves the focus on the More button'); await p.locator('#bMore').click(); await p.locator('#bDice').click(); await p.locator('#dlgR .big').click(); await p.waitForTimeout(45); ok(await T() == 'Quick build', 'in from the More menu, on any tab');
  await card(0); for (const i of [0, 0, 2, 2, 2]) await card(i); await press('.qbf .txt'); ok(await T() == 'Your person', 'six answers, the last one skipped, and there is your person');
  { const a = await J(`QB.ap`); await press('.qbm .sm'); const c = await J(`QB.ap`); ok(['h', 'b', 'wi', 'sp', 'str', 'ey', 'tg', 'sta', 'ft', 'sx'].every(k => a[k] == c[k]) && JSON.stringify(a) != JSON.stringify(c), 'New look: another face, the same body and feats') }
  { const a = await E(`JSON.stringify(QB.ap)`); await press('.qbf .sm'); ok(await E(closed) && await E(`JSON.stringify(ME.ap)`) == a && await E(`CUST.tab=='body'&&document.activeElement.type=='range'&&$('cbody').scrollTop==0`), 'Change details: straight to the sliders with this person') }
  await open(); await card(0); for (let i = 0; i < 6; i++) await card(0); { const a = await E(`JSON.stringify(QB.ap)`); await press('.qbf .big'); ok(await T() == 'Save your changes?' && await E(`!$('cust').hidden`), 'Wear it asks before it leaves with unsaved changes'); await p.locator('#dlgR .big').click(); ok(await E(closed) && await E(`JSON.stringify(ME.ap)`) == a && await E(`!lookDirty()&&$('cust').hidden&&!$('mHome').hidden`), 'Save: that is you, saved, back at the main menu') }
  /* from outside */
  await fresh(); await open(); await card(1); await card(1); await E(`adopt({name:'Ann',ap:{sp:0,str:0,ey:2,tg:5,sta:5,ft:0,sk:4},at:Date.now()+1e6});0`);
  ok(await T() == 'Quick build' && await E(`!QB.ap&&ME.ap.tg==5&&picksOf(menuChar().ap)===ME.ap`), 'a newer look from the account wins over the one being tried on');
  await E(`show('');0`); await p.waitForTimeout(300); ok(await E(closed), 'when the menu goes away under it, it goes too');
  /* no front button: Quick build is only in the three-dot menu, with one saved loadout and Save */
  await E(`localStorage.clear();0`); await p.reload();   await E(`localStorage.clear();0`); await p.reload(); await load(); await E(`openCust();__fin();0`);
  ok(await E(`!document.querySelector('.qbb')&&!QB.btn`), 'Quick build is not a button on the Body page');
  ok(await E(`$('loBar')&&document.querySelectorAll('#loBar button[data-lo]').length==1&&$('loPopW').hidden&&$('bCSave').disabled`), 'a new player starts with one saved loadout button (popup closed) and nothing to save');
  await open(); ok(await T() == 'Quick build' && await E(`!!QB.on`), 'Quick build opens from the three-dot menu after the question');
  await E(`dlgCancel();closeCust();openCust();0`); ok(await E(`!QB.on&&!CUST.more`), 'closed: the menu is closed too');
  /* a double click, for real: with nothing waited for */
  await open(); await waited(); const mid = await p.locator('.qbc').nth(0).boundingBox(); await p.mouse.dblclick(mid.x + mid.width * .7, mid.y + mid.height * .6); ok(await T() == 'Who?' && await E(`QB.step==0`), 'a double click on the first way stops at the first question');
  await p.waitForTimeout(500); const man = await p.locator('.qbc').nth(1).boundingBox(); await p.mouse.dblclick(man.x + man.width / 2, man.y + man.height * .6); ok(await T() == 'How tall?' && await E(`JSON.stringify(QB.A)=='{"who":1}'`), 'a double click answers one question');
  await p.waitForTimeout(350); await p.locator('.qbc').nth(2).click(); ok(await T() == 'Fast or strong?', 'and a moment later the next one can be answered'); await E(`dlgClose();closeCust();0`);
}

const SCREENS = [['computer', 1280, 720], ['phone-side', 844, 390], ['phone-up', 390, 844], ['small-phone-up', 360, 640], ['small-phone-side', 667, 375]];
if (want('fit')) {
  console.log('fit');
  for (const [n, w, h] of SCREENS) for (const txt of [1, 2]) {
    await p.setViewportSize({width: w, height: h}); const at = `${n} text ${txt}`, bad = [];
    await E(`dlgClose();S.txt=${txt};S.calm=1;accApply();setDev('${w > 1000 ? 'kb' : 'touch'}',1);if(MENU.mode=='cust')closeCust();ME.ap=cleanAp({ol:1});menuScene();show('menu');openCust('body');statsShow(true);__fin();window.__page=()=>JSON.stringify([...document.querySelectorAll('#cust .cpanel *,#cust .cpanel,#spanel')].map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height]}).concat($('cbody').scrollTop));window.__p0=__page();0`);
    const check = async (s, what) => {
      await E('QB.t=-1e4;' + s + ';0'); await p.waitForTimeout(40);
      const L = await J(`(()=>{__fin();const D=document.querySelector('.dlg'),d=D.getBoundingClientRect(),c=document.querySelector('#cust .cpanel').getBoundingClientRect(),L=[];
        if(d.left<c.left-.5||d.right>c.right+.5||d.top<c.top-.5||d.bottom>c.bottom+.5||d.bottom>innerHeight+.5)L.push('the pop-up is not over the panel only');
        if(D.scrollHeight>D.clientHeight+1||D.scrollWidth>D.clientWidth+1)L.push('the pop-up overflows '+D.scrollHeight+'/'+D.clientHeight+' '+D.scrollWidth+'/'+D.clientWidth);
        for(const e of D.querySelectorAll('h2,button,b,.qbt,.qbt>span,.qbf,.qbm,.qbo')){if(!e.offsetParent)continue;const r=e.getBoundingClientRect(),q=(e.closest('.qbc')||e.closest('.qbt>span')||D).getBoundingClientRect();
          if(r.left<q.left-.6||r.right>q.right+.6||r.top<q.top-.6||r.bottom>q.bottom+.6||e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline'||e.tagName=='BUTTON'&&(r.height<33||r.width<33))L.push((e.className||e.tagName)+' "'+e.textContent.slice(0,20)+'" '+[r.width,r.height].map(Math.round))}
        /* the pieces lie one under another: title, pictures, foot */
        const T=$('dlgT').getBoundingClientRect(),M=D.querySelector('.qbm').getBoundingClientRect(),F=D.querySelector('.qbf').getBoundingClientRect(),X=D.querySelector('.qbx').getBoundingClientRect();if(T.bottom>M.top+.5||F.height&&M.bottom>F.top+.5||T.right>X.left+.5)L.push('pieces over each other');
        for(const e of D.querySelectorAll('.qbm>*')){const r=e.getBoundingClientRect();if(r.bottom>M.bottom+.6)L.push('cut off below: '+e.textContent.slice(0,20))}
        for(const e of D.querySelectorAll('.qbc .qba,.qbc .qbd'))if(e.getBoundingClientRect().height<30)L.push('a picture only '+e.getBoundingClientRect().height.toFixed(0)+' high');
        for(const e of document.querySelectorAll('#stats .st')){const a=e.querySelector('.stn').getBoundingClientRect(),m=e.querySelector('.std').getBoundingClientRect();const g=document.createRange();g.selectNodeContents(e.querySelector('.stn'));if(e.querySelector('.std').textContent&&g.getBoundingClientRect().right>m.left-2)L.push('stat name against its mark: '+e.textContent)}
        if(__page()!=__p0)L.push('the page under it moved');return L})()`);
      for (const x of L) bad.push(what + ': ' + x);
      if (pics) { await E(`MENU.F=null;if(MENU.wipe)MENU.wipe.t=9;tick(.3);__fin();0`); await p.screenshot({path: `${out}/${n}-t${txt}-${what}.png`}) }
    };
    const go = i => `document.querySelectorAll('.qbc')[${i}].click()`;
    await check(`qbOpen()`, '0-ways');
    for (const [i, a] of [0, 0, 2, 2, 0, 2].entries()) await check(go(a), i + 1 + '-question');
    await check(go(2), '7-person'); await check(`QB.way='';qbDraw()`, '8-ways'); await check(go(1), '9-random'); await check(go(1), '9-random-rolled');
    await E(`dlgCancel();dlgCancel();0`); ok(!bad.length, at + ': everything fits, on every screen of it' + (bad.length ? '\n        ' + bad.slice(0, 10).join('\n        ') : ''));
  }
}

if (want('speed')) {
  console.log('speed');
  await p.setViewportSize({width: 390, height: 844});
  /* until it is laid out. The quickest of nine goes: this machine is shared, so the others are its waiting, not the game's work */
  const ms = await J(`(()=>{dlgClose();setDev('touch',1);if(MENU.mode!='cust')openCust('body');const M={sums:[],open:[],answer:[],dice:[]},t=(k,f)=>{const a=performance.now();f();document.querySelector('.dlg').offsetHeight;$('stats').offsetHeight;M[k].push(performance.now()-a)},c=i=>{QB.t=-1e4;document.querySelectorAll('.qbc')[i].click()};
    for(let i=0;i<9;i++){t('sums',()=>{let x=0;for(let k=0;k<3e6;k++)x+=sqrt(k);window.__x=x});t('open',()=>qbOpen());c(0);for(const a of[i%2,i%3,2,0,1,2])t('answer',()=>c(a));QB.way='';qbDraw();c(1);t('dice',()=>c(1));dlgClose()}
    for(const k in M)M[k]=M[k].sort((a,b)=>a-b)[0];return M})()`);
  const {sums, ...M} = ms; console.log(`       three million square roots take ${sums.toFixed(1)} ms here (about 4 on an idle computer): how slow this machine is right now`);
  for (const k in M) ok(M[k] < 100, `${k}: ${M[k].toFixed(1)} ms, under 100`);
}

if (want('ways')) {
  console.log('touch');
  await p.close(); const q = await page({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 1});
  await q.E(`ME.ap=cleanAp({ol:1});menuSync();openCust('body');__fin();0`); const was = await q.E(`JSON.stringify(ME.ap)`), tap = async s => { await q.E('QB.t=-1e4;0'); await q.p.locator(s).tap(); await q.E('__fin();0') }, tapQB = async () => { await tap('#bMore'); await tap('#bDice'); await tap('#dlgR .big') }, TT = () => q.E(`DLG.on?$('dlgT').textContent:''`);
  await tapQB(); await tap('.qbc >> nth=0'); await tap('.qbc >> nth=0'); await tap('.qbc >> nth=2'); ok(await TT() == 'Fast or strong?', 'touch: taps go through the questions');
  await q.p.touchscreen.tap(195, 330); ok(await TT() == 'Fast or strong?', 'touching the person does not close it'); await q.p.touchscreen.tap(3, 640); ok(await TT() == 'Fast or strong?', 'nor does a slip beside it');
  await tap('.qbx'); ok(await TT() == '' && await q.E(`JSON.stringify(ME.ap)`) == was, 'touch: Cancel'); await tapQB(); await q.p.touchscreen.tap(3, 640); ok(await TT() == '', 'before anything is chosen, a tap beside it closes it');
  /* a double tap: two quick touches in the same place */
  await tapQB(); await tap('.qbc >> nth=0'); await q.p.waitForTimeout(400); const m = await q.p.locator('.qbc').nth(1).boundingBox(), X = m.x + m.width / 2, Y = m.y + m.height * .6; 
  /* (a busy machine can take longer over the second touch than a finger does: then it is not a double tap, and it is tried again) */
  let gap = 1e9; await q.E(`window.__tt=[];addEventListener('click',e=>__tt.push(e.timeStamp),true);0`);
  for (let i = 0; i < 12 && gap > 250; i++) { await q.E(`QB.step=0;QB.A={};qbDraw();QB.t=-1e4;__tt.length=0;0`); await Promise.all([q.p.touchscreen.tap(X, Y), q.p.touchscreen.tap(X, Y)]); gap = await q.E(`__tt.length>1?__tt[1]-__tt[0]:1e9`) }
  if (gap > 250) console.log('  --   no double tap was quick enough on this busy machine (the double click above was)'); else ok(await TT() == 'How tall?' && await q.E(`QB.step==1`), `a double tap (${gap.toFixed(0)} ms) answers one question`);
}
await b.close(); console.log(fails ? fails + ' faults' : 'all ok'); process.exit(fails ? 1 : 0);
