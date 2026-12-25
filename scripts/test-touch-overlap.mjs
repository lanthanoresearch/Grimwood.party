// No two touch buttons ever on top of each other or off the screen (86c-touch-layout.js; owner: "every time I turn on
// different controls for touchscreen, they're overlapping and all kinds of stuff").
// 1. The placing itself, without a browser: every phone and tablet, upright and sideways, with and without a notch, person
//    and monster, left- and right-handed, fixed stick, every size, every set of extra buttons, the More button, the ready
//    layouts, and places a player chose: the boxes are measured against each other and the screen.
// 2. The real page, on a few phones: the real buttons, the chat, mic and menu buttons, the map and the words between them.
// Usage: node scripts/test-touch-overlap.mjs [node|page [WxH ...] [ways=words in their names]]
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const PH = [[320, 568], [360, 640], [360, 740], [375, 667], [390, 844], [430, 932], [768, 1024], [820, 1180]], only = process.argv[2];
if (only != 'page') {
  const {nodeSim} = await import('./lib-node-sim.mjs'), S = nodeSim({seed: 'GEAR', land: 1, ai: 0});
  S.ev(`globalThis.__chk=(list)=>{let n=0,bad=[],kmin=9,zmin=999,far=[0,''];const hit=(a,b)=>a[0]<b[2]-.6&&a[2]>b[0]+.6&&a[1]<b[3]-.6&&a[3]>b[1]+.6;
    for(const o of list){const L=tlPlace(o),I=Object.keys(L.R),nm=()=>[o.W+'x'+o.H,o.mon?'monster':'person',o.swap?'left':'',o.fixed?'fixed':'',o.size,o.ids.join(' '),Object.keys(o.pos).length?'moved':''].join(' ');n++;kmin=Math.min(kmin,L.k);let e='';
      if(I.length!=o.ids.length)e='missing '+o.ids.filter(i=>!L.R[i]);
      for(let i=0;i<I.length&&!e;i++){const r=L.R[I[i]];zmin=Math.min(zmin,r[3]-r[1]);if(r[0]<L.B[0]-.6&&r[0]<o.sl||r[1]<o.st||r[2]>o.W-o.sr+.6||r[3]>o.H-o.sb+.6)e=I[i]+' off the screen';if(r[3]-r[1]<43.9)e=I[i]+' too small';
        for(let j=0;j<i;j++)if(hit(r,L.R[I[j]]))e=I[i]+' on '+I[j];if(hit(r,L.T[0]))e=I[i]+' on the menu';if(o.mon&&hit(r,L.T[1]))e=I[i]+' on the map'}
      if(!e&&o.grp){const q=grpSpots(L.R.more,o.grp,[...L.T.filter((t,i)=>i!=2),...Object.values(L.R)],L.B)||grpSpots(L.R.more,o.grp,[L.T[0],...Object.values(L.R)],L.B);if(!q)e='no room for the shortcuts'}
      if(e)bad.push(nm()+': '+e)}return{n,bad:bad.slice(0,6),b:bad.length,kmin,zmin}};0`);
  const X = {h: ['drop', 'throw', 'light', 'bind', 'view'], m: ['mview', 'drop', 'roar']}, base = {h: ['use', 'act', 'jump', 'run', 'crouch', 'torch', 'gog', 'flare'], m: ['use', 'act', 'jump', 'run', 'sight', 'throw']};
  /* the ones added later: none, or all of them, with every set of the others; and buttons of different sizes */
  const X2 = {h: ['prone', 'ask', 'dropl', 'hflare'], m: ['map']}, SZ = {use: [26, 30, 1.8], jump: [150, 26, .6], run: [172, 112, 1.6], act: [30, 184, 1.4], throw: [250, 60, .6]};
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
    ok(!q.b, `${W}x${H}: ${q.n} ways to set it up, smallest button ${q.zmin.toFixed(0)}, shrunk to ${(q.kmin * 100).toFixed(0)}% at most` + (q.b ? ' : ' + q.b + ' bad\n         ' + q.bad.join('\n         ') : ''));
  }
  console.log('  ' + tot + ' layouts');
}
function min500(W, H) { return H <= 500 || W <= 500 }
if (only != 'node') {
  /* the page without its pictures (lib-nav): the buttons and words are the real ones, and it takes a fraction of the memory */
  const {navBoot} = await import('./lib-nav.mjs'), out = resolve('.shots-touch'); mkdirSync(out, {recursive: true});
  const g = await navBoot({w: 568, h: 320, touch: true}), {p, E} = g, cdp = await g.cx.newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts});
  /* a night with others and a voice line, by hand: no server */
  await E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.me=hunters()[0];Net.kind='online';Net.send=()=>{};LB.solo=false;LB.in=1;LB.code=CHAT.code=Net.room='TEST';VC.live=true;AGE.v='a';for(let i=0;i<3;i++){G.ct=CUTL;T0+=.05;logic(.05)}$('how').hidden=true;$('warn').hidden=true;$('touch').hidden=false;document.querySelectorAll('.scr').forEach(e=>e.hidden=true);$('hud').hidden=false;$('pz').hidden=false;$('mwC').style.transition='none';MW.hold=1;TOUCH=true;DEV='touch';
    for(const e of G.ents)if(e!==G.me)e.ai=null;0}`);
  /* somebody at a place in the picture, asking for your torch: the two lines over them (52v) are pressed too. x, y: -1 to 1 */
  await E(`globalThis.__ask=(x,y)=>{const me=G.me,o=hunters().find(h=>h!==me&&alive(h)),h=headTop(o),D=[0,0,1],rt=[-1,0,0],z=3;CAMV.D=D;CAMV.rt=rt;CAMV.up=[0,1,0];CAMV.hy=.6;CAMV.hx=.6*innerWidth/innerHeight;CAMV.pos=[h[0]-rt[0]*x*z*CAMV.hx,h[1]-y*z*CAMV.hy,h[2]-z];
      me.ask={by:o.id,sl:'lt',k:'torch',t:0};NAH.bx=null;for(let i=0;i<3;i++){frameNo++;o._ws=null;ATP.t=0;ATP.a=1;o._wo=null;namesHud();atHud()}return ATP.off?'no room':'there'};
    globalThis.__see=asIs=>{if(!asIs)hudPack();const V=[],bad=[],vis=e=>{if(!e||e.hidden)return 0;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>2&&s.display!='none'&&s.visibility!='hidden'};
    const add=(n,e)=>{if(vis(e)){let r=e.getBoundingClientRect();/* its words count too, where they stick out of the box */if(!TB[n]&&!/^fly|^(pz|chT|vB|map|spP|spN|stk|spName|phP)$/.test(n)){const g=document.createRange();g.selectNodeContents(e);const q=g.getBoundingClientRect();if(q.width)r={left:min(r.left,q.left),top:r.top,right:max(r.right,q.right),bottom:r.bottom}}V.push([n,r.left,r.top,r.right,r.bottom,e])}};for(const k in TB)add(k,TB[k]);for(const e of document.querySelectorAll('.tfb'))add('fly '+e.dataset.id,e);const press=V.length;
    for(const i of['pz','chT','vB','gup','turnB','spP','spN'])add(i,$(i));const np=V.length;
    for(const i of['map','mst','gnd','mobj','kitr','tip','mlb','toast','stall','phP','vT','spName'])add(i,$(i));if($('prt').textContent)add('pr',$('pr'));if(+$('msg').style.opacity)add('msg',$('msg'));if($('mwC').classList.contains('on'))add('mwC',$('mwC'));add('achT',$('achT'));if(S.stick=='fixed'&&S.vis)add('stk',$('stk'));if(ATP.el&&ATP.a>.5&&!ATP.off&&G.me.ask)add('atp',ATP.el);
    /* one you press is never put away for want of room, and a finger on it (its middle, and near its edge) finds it */
    for(const i of['gup','turnB'])if($(i)&&!$(i).hidden&&!vis($(i)))bad.push(i+' has no place');
    for(const v of V.slice(0,np)){const x=(v[1]+v[3])/2,y=(v[2]+v[4])/2,a=(v[3]-v[1])*.3,b=(v[4]-v[2])*.3;for(const[p,q]of[[0,0],[-a,0],[a,0],[0,-b],[0,b]]){const t=document.elementFromPoint(x+p,y+q);if(!t||t!==v[5]&&!v[5].contains(t)){bad.push(v[0]+' is under '+(t?t.id||t.className||t.tagName:'nothing'));break}}}
    for(let i=0;i<V.length;i++){const a=V[i];if(a[1]<-1||a[2]<-1||a[3]>innerWidth+1||a[4]>innerHeight+1)bad.push(a[0]+' off');for(let j=0;j<i;j++){const q=V[j];if(a[1]<q[3]-1&&a[3]>q[1]+1&&a[2]<q[4]-1&&a[4]>q[2]+1)bad.push(a[0]+' on '+q[0])}}return{n:V.length,bad,ids:V.map(v=>v[0])}};0`);
  const SZP = {use: [26, 30, 1.8], jump: [150, 26, .6], run: [172, 112, 1.6]};
  const ALL = {x: {drop: 1, throw: 1, light: 1, bind: 1, view: 1, prone: 1, ask: 1, dropl: 1, hflare: 1}}, ALM = {x: {drop: 1, view: 1, roar: 1, map: 1}}, MOVED = {use: [150, 170, 1.7], act: [20, 20, 1.3], jump: [320, 200, 1], run: [30, 260, 1.4]};
  const WAYS = [
    ['person, plain', {}, 'h', ''], ['person, every button, big', {size: 1.5, x: {drop: 1, throw: 1, light: 1, bind: 1, view: 1}}, 'h', ''], ['person, left-handed, words everywhere', {swap: true, x: {drop: 1, view: 1}}, 'h', 'words'],
    ['person, fixed stick, words, large text', {stick: 'fixed', txt: 2, x: {throw: 1, light: 1}}, 'h', 'words'], ['person, on the ground', {x: {drop: 1, bind: 1}}, 'h', 'down'],
    /* the worst there can be: every button there is, on the ground with Get up, somebody asking for your torch, two people talking, and every
       kind of line at once. As the game comes; left-handed; some buttons moved and made big; a stick that stays put */
    ['person, everything at once', ALL, 'h', 'words down all'], ['person, everything at once, left-handed', {...ALL, swap: true}, 'h', 'words down all'], ['person, everything at once, moved and enlarged', {...ALL, pos: MOVED, posU: MOVED}, 'h', 'words down all'], ['person, everything at once, fixed stick, large text', {...ALL, stick: 'fixed', txt: 2}, 'h', 'words down all'],
    ['monster, everything at once', ALM, 'm', 'words all'], ['monster, everything at once, left-handed', {...ALM, swap: true}, 'm', 'words all'], ['monster, everything at once, moved and enlarged', {...ALM, pos: MOVED, posU: MOVED}, 'm', 'words all'],
    ['dead, and watching', {}, 'h', 'dead'], ['dead, everything at once', ALL, 'h', 'words dead all'], ['dead, left-handed', {...ALL, swap: true}, 'h', 'words dead all'], ['a dead monster', ALM, 'm', 'words dead all'], ['person, More open', {grp: {on: true, ids: ['gog', 'view', 'drop', 'phone']}}, 'h', 'more'],
    ['person, each and every button', {x: {drop: 1, throw: 1, light: 1, bind: 1, view: 1, prone: 1, ask: 1, dropl: 1, hflare: 1}}, 'h', ''], ['person, the flares behind More', {grp: {on: true, ids: ['flare', 'hflare', 'gog', 'view']}}, 'h', 'more'], ['person, buttons of their own sizes', {pos: SZP, posU: SZP}, 'h', ''], ['monster, each and every button', {x: {drop: 1, view: 1, roar: 1, map: 1}}, 'm', ''],
    /* somebody who came in the middle of it, with the More button open; the host silent all the while */
    ['person, joined late, More open', {grp: {on: true, ids: ['gog', 'view', 'drop', 'phone']}}, 'h', 'more late'], ['person, joined late, every button, More open', {...ALL, grp: {on: true, ids: ['gog', 'view', 'drop', 'phone']}}, 'h', 'more late'],
    ['monster, plain', {}, 'm', ''], ['monster, everything, big, words', {size: 1.22, x: {drop: 1, view: 1, roar: 1}}, 'm', 'words'], ['monster, left-handed, More open', {swap: true, x: {roar: 1}, grp: {on: true, ids: ['view', 'sight']}}, 'm', 'more']];
  { /* something to take at your feet: the button lights up, and does not move (it used to jump half its height onto the next one) */
    const q = await E(`G.me=hunters()[0];G.me.state='ok';G.me.use=null;buildTouch();const Y0=TB.act.getBoundingClientRect().top;actI='';const I_=G.items.find(i=>i.k=='torch'||i.k=='rock')||G.items[0];G.me.pos=[...I_.p];G.me.look=0;I_.p=[I_.p[0],I_.p[1],I_.p[2]+.6];TB.act.classList.remove('can');hud(.1);const r={lit:TB.act.classList.contains('can')||TB.act.classList.contains('hot'),d:TB.act.getBoundingClientRect().top-Y0};if(!r.lit){TB.act.classList.add('can')};JSON.stringify(r)`), r = JSON.parse(q);
    ok(r.lit && Math.abs(r.d) < .5, 'the take button lights up where it is ' + q) }
  const SZS = process.argv.slice(3).filter(a => /^\d+x\d+$/.test(a)), only1 = new RegExp((process.argv.find(a => a.startsWith('ways=')) || 'ways=').slice(5));
  /* a strip is all the room there is, at the side of a wall of buttons: a title takes it only if its longest word fits in it */
  const strip = async () => { for (const w of [118, 134, 150, 170, 200]) { const q = await E(`(()=>{const x=document.createElement('div');x.className='tb';x.style.cssText='position:absolute;border-radius:0;height:auto;width:auto;right:0;top:0;bottom:0;left:'+(${w}+8)+'px';$('touch').append(x);TB.wall=x;$('mwCE').textContent='Last man standing';$('mwCN').textContent='Monster: AI';$('mwC').hidden=false;$('mwC').classList.add('on');hudPack(1);const g=document.createRange();g.selectNodeContents($('mwC'));const r=g.getBoundingClientRect(),shown=$('mwC').style.visibility!='hidden';x.remove();delete TB.wall;$('mwC').hidden=true;$('mwC').classList.remove('on');return{shown,over:Math.round(r.right-${w}-8)}})()`); if (q.shown && q.over > 1) return `its words stick out ${q.over} px of a strip of ${w}` } return '' };
  for (const [a, bb] of PH.slice(0, 7)) for (const [W, H] of [[a, bb], [bb, a]]) { if (SZS.length && !SZS.includes(W + 'x' + H)) continue;
    await p.setViewportSize({width: W, height: H}); await p.waitForTimeout(80); let bad = [], n = 0, far = 0;
    for (const [name, set, who, act] of WAYS) { if (!only1.test(name)) continue;
      await E(`{Object.assign(S,{swap:false,stick:'float',size:1,txt:1,calm:true,x:{},pos:{},posU:undefined,grp:{on:false,ids:[]},pick:true},${JSON.stringify(set)});accApply();G.me=${who == 'm' ? 'monsters()[0]' : 'hunters()[0]'};const e=G.me;Object.assign(e,{state:'ok',life:e.maxLife||e.life,use:null,ai:null});if(!e.mon){e.nvg={k:'nvg',id:7};e.lt={k:'torch',lit:1,fuel:100};e.tool={k:'axe'};e.pk={fg:3,hf:1,med:${/words/.test(act) ? 2 : 0},tq:${/words/.test(act) ? 1 : 0}}}
        e.ask=null;document.body.classList.remove('gone');G.me.deadT=0;specHud();scrChip(null);$('achT').hidden=true;$('mwC').hidden=true;$('mwC').classList.remove('on');$('phP').hidden=true;if(window.__was)[G.setup.solo,G.host,LB.host]=__was;window.__was=null;G.rxAt=0;$('stall').hidden=true;$('vT').textContent='';$('spName').hidden=true;
        GH.el&&(GH.el.hidden=true,GH.btn.hidden=true);document.body.classList.remove('onground');grpClose();buildTouch();chatButtons();
        window.__say=${/words/.test(act) ? 1 : 0};$('tip').hidden=!__say;$('tip').innerHTML='<b>Drag</b> the left side to walk';$('toast').hidden=!__say;$('toast').textContent='Ash is asking for the axe in your hands';$('msg').textContent='The night has begun';$('msg').style.opacity=__say;0}`);
      if (/dead/.test(act)) await E(`{const h=G.me;h.state='dead';h.deadT=12;h.how='bled';const w=hunters().find(o=>o!==h);w.name='Bartholomew the Third';CAMV.who=w.id;hud(.1);specHud()}0`);
      await E(`hud(.1);${/words/.test(act) ? `$('prt').textContent='Hold: take the shotgun off your back and drop the axe';prS='x';if(!G.me.mon){let o=$('mobj');if(!o){o=document.createElement('div');o.id='mobj';$('hud').append(o)}o.hidden=false;o.innerHTML='<small>Objective 2 of 5</small><b>Search for fuel and a battery · 1 of 4</b><span>The old cabin · 420 ft</span>'}` : `$('prt').textContent='Take the crowbar';prS='x';if($('mobj'))$('mobj').hidden=true`};0`);
      if (/down/.test(act)) await E(`G.me.tb=null;groundInfo.x=1;groundHudEls();GH.el.hidden=false;GH.btn.hidden=false;GH.el.querySelector('b').textContent='On the ground';GH.el.querySelector('span').textContent='Getting your breath back';document.body.classList.add('onground');0`);
      if (/more/.test(act)) await E(`grpOpen();clearTimeout(TLAY.t);0`);   // (they close by themselves after four seconds)
      if (/late/.test(act)) await E(`$('mwCE').textContent='Last man standing';$('mwCN').textContent='Monster: AI';$('mwC').hidden=false;$('mwC').classList.add('on');window.__was=[G.setup.solo,G.host,LB.host];G.setup.solo=false;G.host=false;LB.host=false;G.rxAt=performance.now()-13000;hostWatch();$('prt').textContent='';0`);
      if (/all/.test(act)) await E(`TRN.chipNo=0;TRN.chipG=G.setup;S.ori='auto';scrChip('land');clearInterval(ACHP.pT);{const T=$('achT');T.hidden=false;T.innerHTML='<i class="achm"></i><div class="achtt"><span>Achievement unlocked</span><b>Under the Ice and Out Again</b></div>'}
        $('mwCE').textContent='Survive until dawn';$('mwCN').textContent='The monster is played by Bartholomew';$('mwC').hidden=false;$('mwC').classList.add('on');$('vT').innerHTML='<p><svg></svg>Bartholomew</p><p><svg></svg>Ash</p>';if(!G.me.mon){$('phP').innerHTML='<p class="phm1">Mara: where are you? I am by the old mill and it is right behind me</p>';$('phP').hidden=${/dead/.test(act)}}0`);
      /* lit up because there is something to take: the button stays where it is */
      await E(`if(TB.act){TB.act.classList.add('on')}hudPack(1);0`); const q = await E(`__see()`); n += q.n; if (/all/.test(act) && (!q.ids.includes('turnB') || /down/.test(act) && !q.ids.includes('gup') || /dead/.test(act) && !q.ids.includes('spN'))) bad.push(name + ': not everything showed: ' + q.ids.join(' '));
      if (/late/.test(act) && (!q.ids.includes('stall') || W > 340 && !q.ids.includes('mwC'))) bad.push(name + ': not everything showed: ' + q.ids.join(' '));
      /* somebody asking, wherever they stand in the picture, and out of it */
      if (who == 'h' && !/dead/.test(act)) for (const [x, y] of [[0, .2], [.7, -.5], [-.7, .3], [3, 0]]) { if (await E(`__ask(${x},${y})`) != 'there') far++; const z = await E(`__see(1)`); n += z.n; if (z.bad.length) bad.push(name + ', asked for your torch: ' + [...new Set(z.bad)].join(', ')) }
      await E(`G.me.ask=null;ATP.a=0;if(ATP.el){ATP.o=0;ATP.el.style.opacity=0}0`); if (q.bad.length) bad.push(name + ': ' + [...new Set(q.bad)].join(', '));
      /* the host falls silent: its box comes between two frames, so it is looked at before the next one places anything; then
         the mic comes to the top row while the box stands there */
      if (!act) {
        await E(`VC.live=false;chatButtons();hudPack();window.__was=[G.setup.solo,G.host,LB.host];G.setup.solo=false;G.host=false;LB.host=false;G.rxAt=performance.now()-5000;hostWatch();window.__a={...__see(1),up:!$('stall').hidden};VC.live=true;chatButtons();window.__m={...__see(1),mic:$('vB').offsetWidth};0`);
        const a = await E('__a'), m = await E('__m');
        await E(`G.rxAt=0;[G.setup.solo,G.host,LB.host]=__was;$('stall').hidden=true;0`); n += a.n + m.n;
        if (!a.up || who == 'h' && !m.mic) bad.push(name + ': the box or the mic did not show ' + [a.up, m.mic]); for (const [w, r] of [['the silent host', a], ['then the mic', m]]) if (r.bad.length) bad.push(name + ', ' + w + ': ' + r.bad.join(', '));
      }
      if (/more/.test(act) && await E(`document.querySelectorAll('.tfb').length`) < 2) bad.push(name + ': the shortcuts did not open');
      if (W <= 430 && (a <= 360 || a == 390) || H <= 430 && (a <= 360 || a == 390)) await p.screenshot({path: `${out}/${W}x${H}-${name.replace(/[^a-z]+/gi, '-')}.png`});
    }
    { const s = await strip(); if (s) bad.push('the late-join title: ' + s) }
    ok(!bad.length, `${W}x${H}: ${n} things on the screen in ${WAYS.length} set-ups` + (far ? ` (${far} times no room for the words over somebody)` : '') + (bad.length ? '\n         ' + bad.join('\n         ') : ''));
  }
  /* with the game's own frames running, 30 a second by a clock of the test's own (this machine may manage four), and nothing cleared by
     hand: somebody at several places before you asks for your torch, the host falls silent, a finger opens More. Words slide to a new
     place, so a quarter of a second on something is allowed; longer is a fault, and so is anything still there at the end */
  /* (not finished: only asked for by name, ways=running, until it has passed on every size) */
  const RUNS = process.argv.includes('ways=running');
  if (RUNS) await E(`renderScene=()=>{};heldProps=()=>{};window.__now=performance.now();performance.now=()=>__now;
    globalThis.__run=k=>{const R={n:0,seen:0,box:0,fly:0,worst:0,what:'',end:''};let m=0;for(let i=0;i<k;i++){__now+=1000/30;tick(1/30);hostWatch();const z=__see(1),b=[...new Set(z.bad.filter(x=>/atp|stall/.test(x)))].join(', ');R.n++;R.seen+=z.ids.includes('atp');R.box+=z.ids.includes('stall');R.fly+=z.ids.some(q=>/^fly/.test(q));m=b?m+1:0;if(m>R.worst){R.worst=m;R.what=b}R.end=b}return R};0`);
  for (const [W, H] of [[640, 360], [667, 375], [390, 844]]) { if (SZS.length && !SZS.includes(W + 'x' + H) || !RUNS) continue;
    await p.setViewportSize({width: W, height: H}); await p.waitForTimeout(80);
    await E(`Object.assign(S,{swap:false,stick:'float',size:1,txt:1,calm:true,x:{},pos:{},posU:undefined,grp:{on:true,ids:['gog','view','drop','phone']},pick:true});G.me=hunters()[0];Object.assign(G.me,{state:'ok',use:null,ai:null,nvg:{k:'nvg',id:7}});$('mwC').classList.remove('on');$('mwC').hidden=true;$('stall').hidden=true;buildTouch();chatButtons();window.__was=[G.setup.solo,G.host,LB.host];G.setup.solo=false;G.host=false;LB.host=false;0`);
    const r = [];
    for (const [ang, far] of [[0, 2], [.35, 2.5], [-.35, 2.5], [.6, 4], [-.6, 4], [0, 8]]) {
      const a = await E(`grpClose();G.rxAt=__now;$('stall').hidden=true;{const me=G.me,o=hunters().find(h=>h!==me&&alive(h)),a=(me.look||0)+${ang};o.pos=[me.pos[0]+Math.sin(a)*${far},me.pos[1],me.pos[2]+Math.cos(a)*${far}];o.ai=null;me.ask={by:o.id,sl:'lt',k:'torch',t:0}}__run(20);G.rxAt=__now-13000;__run(40)`);
      const m = await p.evaluate(() => { const r = document.querySelector('.tb[data-k=more]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] });
      await p.touchscreen.tap(...m); const b = await E(`clearTimeout(TLAY.t);__run(40)`);
      if (far == 2) await p.screenshot({path: `${out}/${W}x${H}-running.png`});
      r.push(...[['the host silent', a], ['then More', b]].map(([w, q]) => ({at: ang + '/' + far + ' ' + w, ...q})));
    }
    await E(`G.me.ask=null;[G.setup.solo,G.host,LB.host]=__was;window.__was=null;G.rxAt=0;$('stall').hidden=true;grpClose();0`);
    const bad = r.filter(x => x.worst > 8 || x.end || !x.box || /More/.test(x.at) && !x.fly);
    ok(!bad.length && r.filter(x => x.seen).length > r.length / 2, `${W}x${H}, running: asked for your torch in ${r.length} ways, the words seen in ${r.filter(x => x.seen).length}, on something for ${Math.max(...r.map(x => x.worst))} frames at most` + bad.map(x => '\n         ' + JSON.stringify(x)).join(''));
  }
  { const o = JSON.parse(await E('JSON.stringify([...OOPS.values()].map(o=>o.k+": "+o.msg))')); ok(!o.length, 'nothing threw and was caught' + o.map(x => '\n         ' + x).join('')) }
  ok(!g.errs.length, 'no errors on the page ' + [...new Set(g.errs)].slice(0, 3).join(' | '));
  await g.close();
}
console.log(fails ? fails + ' faults' : 'touch-overlap ok'); process.exit(fails ? 1 : 0);
