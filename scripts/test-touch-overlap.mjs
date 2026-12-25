// No two touch buttons ever on top of each other or off the screen (86c-touch-layout.js; owner: "every time I turn on
// different controls for touchscreen, they're overlapping and all kinds of stuff").
// 1. The placing itself, without a browser: every phone and tablet, upright and sideways, with and without a notch, person
//    and monster, left- and right-handed, fixed stick, every size, every set of extra buttons, the More button, the ready
//    layouts, and places a player chose: the boxes are measured against each other and the screen.
// 2. The real page, on a few phones: the real buttons, the chat, mic and menu buttons, the map and the words between them.
// Usage: node scripts/test-touch-overlap.mjs [node|page]
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const PH = [[320, 568], [360, 740], [390, 844], [430, 932], [768, 1024], [820, 1180]], only = process.argv[2];
if (only != 'page') {
  const {nodeSim} = await import('./lib-node-sim.mjs'), S = nodeSim({seed: 'GEAR', land: 1, ai: 0});
  S.ev(`globalThis.__chk=(list)=>{let n=0,bad=[],kmin=9,zmin=999,tmin=999,far=[0,''];const hit=(a,b)=>a[0]<b[2]-.6&&a[2]>b[0]+.6&&a[1]<b[3]-.6&&a[3]>b[1]+.6;
    for(const o of list){const L=tlPlace(o),I=Object.keys(L.R),nm=()=>[o.W+'x'+o.H,o.mon?'monster':'person',o.swap?'left':'',o.fixed?'fixed':'',o.size,o.ids.join(' '),Object.keys(o.pos).length?'moved':''].join(' ');n++;kmin=Math.min(kmin,L.k);let e='';
      if(I.length!=o.ids.length)e='missing '+o.ids.filter(i=>!L.R[i]);
      for(let i=0;i<I.length&&!e;i++){const r=L.R[I[i]];zmin=Math.min(zmin,r[3]-r[1]);if(r[0]<L.B[0]-.6&&r[0]<o.sl||r[1]<o.st||r[2]>o.W-o.sr+.6||r[3]>o.H-o.sb+.6)e=I[i]+' off the screen';if(r[3]-r[1]<43.9)e=I[i]+' too small';
        for(let j=0;j<i;j++)if(hit(r,L.R[I[j]]))e=I[i]+' on '+I[j];if(hit(r,L.T[0]))e=I[i]+' on the menu';if(o.mon&&hit(r,L.T[1]))e=I[i]+' on the map'}
      if(!e&&o.grp){const q=grpSpots(L.R.more,o.grp,[...L.T.filter((t,i)=>i!=2),...Object.values(L.R)],L.B)||grpSpots(L.R.more,o.grp,[L.T[0],...Object.values(L.R)],L.B);if(!q)e='no room for the shortcuts'}
      /* the things on the belt, held up to choose from (86d): big enough, clear of the walking thumb, the attack button, the middle, the menu, their own button and each other */
      if(!e&&L.R.flare&&n%5==0)for(const c of[2,6]){const q=beltSpots(c,L,()=>true),D=[L.T[0],L.T[2],L.T[3],L.R.flare,L.R.use];if(q.length!=c)e='belt: '+q.length+' of '+c;q.forEach((r,i)=>{tmin=Math.min(tmin,r[3]-r[1]);if(r[3]-r[1]<49||r[2]-r[0]<49)e='a belt thing too small';if(r[0]<0||r[1]<0||r[2]>o.W||r[3]>o.H)e='a belt thing off the screen';D.forEach((t,j)=>{if(hit(r,t))e='a belt thing on '+['the menu','the walking thumb','the middle','Belt','the attack button'][j]});for(let j=0;j<i;j++)if(hit(r,q[j]))e='belt things on each other'})}
      if(e)bad.push(nm()+': '+e)}return{n,bad:bad.slice(0,6),b:bad.length,kmin,zmin,tmin}};0`);
  const X = {h: ['drop', 'throw', 'light', 'bind', 'view'], m: ['mview', 'drop', 'roar']}, base = {h: ['use', 'act', 'jump', 'run', 'crouch', 'torch', 'gog', 'flare', 'sback'], m: ['use', 'act', 'jump', 'run', 'sight', 'throw']};
  /* the ones added later: none, or all of them, with every set of the others; and buttons of different sizes */
  const X2 = {h: ['prone', 'ask', 'dropl'], m: ['map']}, SZ = {use: [26, 30, 1.8], jump: [150, 26, .6], run: [172, 112, 1.6], act: [30, 184, 1.4], throw: [250, 60, .6]};
  const TLY = S.json(`Object.fromEntries(Object.entries(TLY).map(([k,v])=>[k,v[1].pos]))`);
  /* as the game comes: Use is the biggest, by as much as its place says (TBL), and a size of its own counts once */
  { const q = S.json(`(()=>{const o={W:844,H:390,st:0,sb:0,sl:0,sr:0,hit:46,txt:1,mon:false,swap:false,fixed:false,size:1,ids:['use','act','jump','run','crouch','torch'],pos:{}},z=p=>{const R=tlPlace({...o,pos:p}).R;return Object.fromEntries(Object.keys(R).map(k=>[k,R[k][3]-R[k][1]]))};return[z({}),z({use:[26,30,.8]})]})()`);
    ok(Math.abs(q[0].use / q[0].act - 1.32) < .01 && Math.abs(q[1].use / q[0].use - .8) < .01 && q[1].act == q[0].act, 'the sizes: ' + JSON.stringify(q)) }
  let tot = 0;
  for (const [a, b] of PH) for (const [W, H] of [[a, b], [b, a]]) {
    const list = [];
    for (const nt of [0, 1]) for (const r of ['h', 'm']) for (const swap of [false, true]) for (const fixed of [false, true]) for (const size of [.7, 1, 1.22, 1.5]) for (let m = 0; m < 1 << X[r].length; m++) for (const grp of [0, 4]) for (const pos of [{}, ...(m % 7 ? [] : [TLY.close, {use: [140, 160], act: [150, 170], jump: [10, 10], run: [300, 300], crouch: [900, 20]}, SZ])]) for (const more of m % 3 ? [0] : [0, 1]) {
      const up = H > W, n = nt ? up ? {st: 47, sb: 34, sl: 0, sr: 0} : {st: 0, sb: 21, sl: 47, sr: 47} : {st: 0, sb: 0, sl: 0, sr: 0};
      list.push({W, H, ...n, hit: min500(W, H) ? 40 : 46, txt: 1.2, mon: r == 'm', swap, fixed, size, grp, pos, ids: [...base[r], ...X[r].filter((x, i) => m >> i & 1), ...(more ? X2[r] : []), ...(grp ? ['more'] : [])]});
    }
    const q = JSON.parse(S.ev(`JSON.stringify(__chk(${JSON.stringify(list)}))`)); tot += q.n;
    ok(!q.b, `${W}x${H}: ${q.n} ways to set it up, smallest button ${q.zmin.toFixed(0)}, belt things ${q.tmin.toFixed(0)}, shrunk to ${(q.kmin * 100).toFixed(0)}% at most` + (q.b ? ' : ' + q.b + ' bad\n         ' + q.bad.join('\n         ') : ''));
  }
  console.log('  ' + tot + ' layouts');
}
function min500(W, H) { return H <= 500 || W <= 500 }
if (only != 'node') {
  const {chromium} = createRequire(import.meta.url)('playwright'), out = resolve('.shots-touch'); mkdirSync(out, {recursive: true});
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
  const c = await b.newContext({viewport: {width: 568, height: 320}, isMobile: true, hasTouch: true, deviceScaleFactor: 1}), p = await c.newPage(); p.setDefaultTimeout(150000);
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; for (const [k, v] of Object.entries({q: 'low', warn: 1, age: {v: 'a'}})) localStorage.setItem('gw_' + k, JSON.stringify(v)) });
  await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  /* a night with others and a voice line, by hand: no server */
  await E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.me=hunters()[0];Net.kind='online';LB.solo=false;LB.in=1;LB.code=CHAT.code=Net.room='TEST';VC.live=true;AGE.v='a';for(let i=0;i<3;i++){G.ct=CUTL;T0+=.05;logic(.05)}$('how').hidden=true;$('warn').hidden=true;$('touch').hidden=false;document.querySelectorAll('.scr').forEach(e=>e.hidden=true);$('hud').hidden=false;$('pz').hidden=false;$('c').style.visibility='hidden';$('mwC').style.display='none';0}`);
  await E(`globalThis.__see=asIs=>{if(!asIs)hudPack();const V=[],vis=e=>{if(!e||e.hidden)return 0;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>2&&s.display!='none'&&s.visibility!='hidden'};
    const add=(n,e)=>{if(vis(e)){const r=e.getBoundingClientRect();V.push([n,r.left,r.top,r.right,r.bottom])}};for(const k in TB)if(!TB[k].classList.contains('mkr'))add(k,TB[k]);for(const e of document.querySelectorAll('.tfb'))add('fly '+e.dataset.id,e);if(BLT.el)[...BLT.el.children].forEach((e,i)=>add('belt '+i,e));
    for(const i of['pz','chT','vB','map','mst','gup','gnd','mobj','kitr','tip','mlb','toast','stall','phP'])add(i,$(i));if($('prt').textContent)add('pr',$('pr'));if(+$('msg').style.opacity)add('msg',$('msg'));if(S.stick=='fixed'&&S.vis)add('stk',$('stk'));
    const bad=[];for(let i=0;i<V.length;i++){const a=V[i];if(a[1]<-1||a[2]<-1||a[3]>innerWidth+1||a[4]>innerHeight+1)bad.push(a[0]+' off');for(let j=0;j<i;j++){const q=V[j];if(a[1]<q[3]-1&&a[3]>q[1]+1&&a[2]<q[4]-1&&a[4]>q[2]+1&&!(/pz|chT|vB|map|mst/.test(a[0])&&/pz|chT|vB|map|mst/.test(q[0])&&0))bad.push(a[0]+' on '+q[0])}}return{n:V.length,bad}};0`);
  const SZP = {use: [26, 30, 1.8], jump: [150, 26, .6], run: [172, 112, 1.6]};
  const WAYS = [
    ['person, plain', {}, 'h', ''], ['person, every button, big', {size: 1.5, x: {drop: 1, throw: 1, light: 1, bind: 1, view: 1}}, 'h', ''], ['person, left-handed, words everywhere', {swap: true, x: {drop: 1, view: 1}}, 'h', 'words'],
    ['person, fixed stick, words, large text', {stick: 'fixed', txt: 2, x: {throw: 1, light: 1}}, 'h', 'words'], ['person, on the ground', {x: {drop: 1, bind: 1}}, 'h', 'down'], ['person, More open', {grp: {on: true, ids: ['gog', 'view', 'drop', 'phone']}}, 'h', 'more'],
    ['person, each and every button', {x: {drop: 1, throw: 1, light: 1, bind: 1, view: 1, prone: 1, ask: 1, dropl: 1}}, 'h', ''], ['person, Belt and Back behind More', {grp: {on: true, ids: ['flare', 'sback', 'gog', 'view']}}, 'h', 'more'], ['person, buttons of their own sizes', {pos: SZP, posU: SZP}, 'h', ''], ['monster, each and every button', {x: {drop: 1, view: 1, roar: 1, map: 1}}, 'm', ''],
    ['person, choosing from the belt', {}, 'h', 'belt'], ['person, choosing, left-handed, every button', {swap: true, x: {drop: 1, throw: 1, light: 1, bind: 1, view: 1, prone: 1, ask: 1, dropl: 1}}, 'h', 'belt'],
    ['monster, plain', {}, 'm', ''], ['monster, everything, big, words', {size: 1.22, x: {drop: 1, view: 1, roar: 1}}, 'm', 'words'], ['monster, left-handed, More open', {swap: true, x: {roar: 1}, grp: {on: true, ids: ['view', 'sight']}}, 'm', 'more']];
  { /* something to take at your feet: the button lights up, and does not move (it used to jump half its height onto the next one) */
    const q = await E(`G.me=hunters()[0];G.me.state='ok';G.me.use=null;buildTouch();const Y0=TB.act.getBoundingClientRect().top;actI='';const I_=G.items.find(i=>i.k=='torch'||i.k=='rock')||G.items[0];G.me.pos=[...I_.p];G.me.look=0;I_.p=[I_.p[0],I_.p[1],I_.p[2]+.6];TB.act.classList.remove('can');hud(.1);const r={lit:TB.act.classList.contains('can')||TB.act.classList.contains('hot'),d:TB.act.getBoundingClientRect().top-Y0};if(!r.lit){TB.act.classList.add('can')};JSON.stringify(r)`), r = JSON.parse(q);
    ok(r.lit && Math.abs(r.d) < .5, 'the take button lights up where it is ' + q) }
  for (const [a, bb] of PH.slice(0, 5)) for (const [W, H] of [[a, bb], [bb, a]]) {
    await p.setViewportSize({width: W, height: H}); await p.waitForTimeout(80); let bad = [], n = 0;
    for (const [name, set, who, act] of WAYS) {
      await E(`{Object.assign(S,{swap:false,stick:'float',size:1,txt:1,calm:true,x:{},pos:{},posU:undefined,grp:{on:false,ids:[]},pick:true},${JSON.stringify(set)});accApply();G.me=${who == 'm' ? 'monsters()[0]' : 'hunters()[0]'};const e=G.me;Object.assign(e,{state:'ok',life:e.maxLife||e.life,use:null,ai:null});if(!e.mon){e.nvg={k:'nvg',id:7};e.lt={k:'torch',lit:1,fuel:100};e.tool={k:'axe'};e.pk={fg:3,hf:1,med:${act == 'words' ? 2 : 0},tq:${act == 'words' ? 1 : 0}}}
        GH.el&&(GH.el.hidden=true,GH.btn.hidden=true);document.body.classList.remove('onground');grpClose();buildTouch();chatButtons();
        window.__say=${act == 'words' ? 1 : 0};$('tip').hidden=!__say;$('tip').innerHTML='<b>Drag</b> the left side to walk';$('toast').hidden=!__say;$('toast').textContent='Ash is asking for the axe in your hands';$('msg').textContent='The night has begun';$('msg').style.opacity=__say;0}`);
      await E(`hud(.1);${act == 'words' ? `$('prt').textContent='Hold: take the shotgun off your back and drop the axe';prS='x';if(!G.me.mon){let o=$('mobj');if(!o){o=document.createElement('div');o.id='mobj';$('hud').append(o)}o.hidden=false;o.innerHTML='<small>Objective 2 of 5</small><b>Search for fuel and a battery · 1 of 4</b><span>The old cabin · 420 ft</span>'}` : `$('prt').textContent='Take the crowbar';prS='x';if($('mobj'))$('mobj').hidden=true`};0`);
      if (act == 'down') await E(`G.me.tb=null;groundInfo.x=1;groundHudEls();GH.el.hidden=false;GH.btn.hidden=false;GH.el.querySelector('b').textContent='On the ground';GH.el.querySelector('span').textContent='Getting your breath back';document.body.classList.add('onground');0`);
      if (act == 'more') await E(`grpOpen();0`);
      if (act == 'belt') await E(`G.me.hip=[{k:'knife',id:71},{k:'decoy',id:72}];hud(.1);beltDown('touch');BLT.t-=999;beltTick();document.body.classList.toggle('blt',!!BLT.open);0`);
      /* lit up because there is something to take: the button stays where it is */
      await E(`if(TB.act){TB.act.classList.add('on')}hudPack(1);0`); const q = await E(`__see()`); n += q.n; if (q.bad.length) bad.push(name + ': ' + [...new Set(q.bad)].join(', '));
      /* the host falls silent: its box comes between two frames, so it is looked at before the next one places anything; then
         the mic comes to the top row while the box stands there */
      if (!act) {
        await E(`VC.live=false;chatButtons();hudPack();window.__was=[G.setup.solo,G.host,LB.host];G.setup.solo=false;G.host=false;LB.host=false;G.rxAt=performance.now()-5000;hostWatch();window.__a={...__see(1),up:!$('stall').hidden};VC.live=true;chatButtons();window.__m={...__see(1),mic:$('vB').offsetWidth};0`);
        const a = await E('__a'), m = await E('__m');
        await E(`G.rxAt=0;[G.setup.solo,G.host,LB.host]=__was;$('stall').hidden=true;0`); n += a.n + m.n;
        if (!a.up || who == 'h' && !m.mic) bad.push(name + ': the box or the mic did not show ' + [a.up, m.mic]); for (const [w, r] of [['the silent host', a], ['then the mic', m]]) if (r.bad.length) bad.push(name + ', ' + w + ': ' + r.bad.join(', '));
      }
      if (act == 'belt') { if (await E(`BLT.el?BLT.el.children.length:0`) != 4) bad.push(name + ': the things on the belt did not show'); await E(`beltShut();G.me.hip=[];0`) }
      if (act == 'more' && await E(`document.querySelectorAll('.tfb').length`) < 2) bad.push(name + ': the shortcuts did not open');
      if (W <= 430 && (a == 320 || a == 390) || H <= 430 && (a == 320 || a == 390)) await p.screenshot({path: `${out}/${W}x${H}-${name.replace(/[^a-z]+/gi, '-')}.png`});
    }
    ok(!bad.length, `${W}x${H}: ${n} things on the screen in ${WAYS.length} set-ups` + (bad.length ? '\n         ' + bad.join('\n         ') : ''));
  }
  await b.close();
}
console.log(fails ? fails + ' faults' : 'touch-overlap ok'); process.exit(fails ? 1 : 0);
