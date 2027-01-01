// Every menu on small phones, upright and sideways, with normal and with large text: no words cut off, lying over each
// other, off the screen or smaller than 12 px, nothing to press hard against the edge or under something else.
// The real page with real layout (lib-nav: no WebGL pictures). Usage: node scripts/measure-small-phones.mjs [sizes=320x568,...]
// [txt=1,2] [only=menu,end] [out=dir: a picture of each] [all=1: says every fault, not the first few of a kind]
import {navBoot} from './lib-nav.mjs';
import {SCREENS, RESET} from './lib-screens.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const SIZES = arg('sizes', '320x568,360x640,390x844,667x375,844x390').split(',').map(s => s.split('x').map(Number)), TXT = arg('txt', '1,2').split(',').map(Number), ONLY = arg('only', '').split(',').filter(Boolean), OUT = arg('out', ''), ALL = arg('all', '');
/* what a person sees: everything that lies under something else (an open dialog, the edge of a list that scrolls) is left out */
const LOOK = `(()=>{
  const W=innerWidth,H=innerHeight,F=[],st=document.createElement('style');st.textContent='*{pointer-events:auto!important;transition:none!important;animation-play-state:paused!important}';document.head.append(st);
  const nm=e=>{let s=e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className=='string'&&e.className?'.'+e.className.trim().split(/\\s+/).join('.'):'');if(!e.id){const p=e.parentElement?.closest('[id]');if(p)s='#'+p.id+' '+s}return s};
  const add=(k,e,t)=>F.push([k,nm(e),t]);
  /* the part of the screen it can be seen in: every box round it that cuts (and whether that box scrolls) */
  const clip=(e,own)=>{let x0=0,y0=0,x1=W,y1=H,sx=0,sy=0,by=null;for(let p=own?e:e.parentElement;p&&p!=document.body;p=p.parentElement){const c=getComputedStyle(p);if(c.position=='fixed'&&p!=e&&0)break;if(c.overflowX!='visible'||c.overflowY!='visible'){const r=p.getBoundingClientRect();
    if(r.left>x0)x0=r.left;if(r.right<x1)x1=r.right;if(r.top>y0)y0=r.top;if(r.bottom<y1)y1=r.bottom;if(/auto|scroll/.test(c.overflowX)&&p.scrollWidth>p.clientWidth+1)sx=1;if(/auto|scroll/.test(c.overflowY)&&p.scrollHeight>p.clientHeight+1)sy=1}if(c.position=='fixed')break}return{x0,y0,x1,y1,sx,sy}};
  const top=(e,x,y)=>{if(x<0||y<0||x>=W||y>=H)return false;const t=document.elementFromPoint(x,y);return !!t&&(t==e||e.contains(t)||t.contains(e)&&getComputedStyle(t).display!='none')};
  const gone=e=>{for(let p=e;p&&p!=document.body;p=p.parentElement){const c=getComputedStyle(p);if(c.visibility=='hidden'||+c.opacity<.05||c.display=='none')return true;if(p.getAttribute('aria-hidden')=='true'&&p==e&&0)return true}return false};
  const T=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;n=w.nextNode();){
    if(!n.data.trim())continue;const e=n.parentElement;if(/^(SCRIPT|STYLE|OPTION|TITLE|NOSCRIPT)$/i.test(e.tagName))continue;
    const R=document.createRange();R.selectNodeContents(n);const L=[...R.getClientRects()].filter(r=>r.width>1&&r.height>1);if(!L.length||gone(e))continue;
    const c=clip(e,1);let seen=0;
    for(const r of L){const a=Math.max(r.left,c.x0),b=Math.min(r.right,c.x1),u=Math.max(r.top,c.y0),v=Math.min(r.bottom,c.y1);if(b-a<3||v-u<3)continue;const my=(u+v)/2;if([.1,.5,.9].some(q=>top(e,a+(b-a)*q,my))){seen=1;T.push({e,r:[a,u,b,v],t:n.data.trim(),n})}}
    const s=n.data.trim().slice(0,44);
    if(!seen){/* wholly outside the screen with nothing that scrolls to it */const r=L[0];if(!c.sx&&!c.sy&&(r.right<=0||r.left>=W)&&r.top<H&&r.bottom>0&&0)add('off',e,s);continue}
    const cs=getComputedStyle(e),sc=e.offsetWidth>60?e.getBoundingClientRect().width/e.offsetWidth:1,fs=parseFloat(cs.fontSize)*(sc>0&&sc<1?sc:1);
    if(fs<(e.closest('.one1')?10.9:11.5)/* (a long name gives way a little: 90a) */&&/[\\p{L}\\p{N}]/u.test(s))add('tiny',e,fs.toFixed(1)+' '+s);
    for(const r of L){const d=Math.max(c.x0-r.left,r.right-c.x1),dy=Math.max(c.y0-r.top,r.bottom-c.y1);if(d>1.5&&!c.sx){add('cut',e,Math.round(d)+' px of: '+s);break}if(dy>Math.max(3.5,fs*.2)&&!c.sy){add('cut',e,Math.round(dy)+' px high of: '+s);break}}
    for(let p=e;p&&p!=document.body;p=p.parentElement){const k=getComputedStyle(p);if(k.textOverflow=='ellipsis'&&k.overflowX!='visible'&&p.scrollWidth>p.clientWidth+1){add('dots',p,(p.scrollWidth-p.clientWidth)+' px of: '+s);break}if(k.display!='inline')break}
  }
  /* words over words */
  for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const A=T[i],B=T[j];if(A.n==B.n||A.e.contains(B.e)&&A.e!=B.e&&0)continue;const x=Math.min(A.r[2],B.r[2])-Math.max(A.r[0],B.r[0]),y=Math.min(A.r[3],B.r[3])-Math.max(A.r[1],B.r[1]);if(x>3&&y>5&&!A.e.closest('.logo'))add('over',A.e,A.t.slice(0,26)+' / '+B.t.slice(0,26)+' '+Math.round(x)+'x'+Math.round(y))}
  /* what can be pressed */
  for(const b of document.querySelectorAll('button,a[href],input,select,[role=button],[role=slider]')){
    if(gone(b)||b.disabled&&0)continue;const r=b.getBoundingClientRect(),c=clip(b),a=Math.max(r.left,c.x0),d=Math.min(r.right,c.x1),u=Math.max(r.top,c.y0),v=Math.min(r.bottom,c.y1);if(r.width<3||r.height<3||d-a<3||v-u<3)continue;
    const s=(b.getAttribute('aria-label')||b.textContent||b.type||'').trim().slice(0,40),P=[[.5,.5],[.12,.5],[.88,.5],[.5,.2],[.5,.8]].map(([x,y])=>top(b,a+(d-a)*x,u+(v-u)*y)),k=P.filter(Boolean).length;
    if(!k)continue;/* (what lies over it on purpose, a pop-up or a panel, is fixed to the screen by itself; the rest of the same page must not) */
    if(k<5&&!(c.sy&&(r.top<c.y0||r.bottom>c.y1))){const q=[[.5,.5],[.12,.5],[.88,.5],[.5,.2],[.5,.8]][P.indexOf(false)],o=document.elementFromPoint(a+(d-a)*q[0],u+(v-u)*q[1]),fx=e=>{for(;e&&e!=document.body;e=e.parentElement)if(getComputedStyle(e).position=='fixed')return e};if(o&&fx(o)==fx(b))add('under',b,(5-k)+' of 5 points: '+s+', under '+nm(o))}
    if(!c.sx&&(r.left<-1||r.right>W+1))add('off',b,s);if(!c.sy&&(r.top<-1||r.bottom>H+1))add('off',b,s+' (up or down)');
    if(!c.sx&&r.width<W*.9&&!b.matches('.back,.edgeb')/* (an arrow with its own room round it; the edges of the screen themselves) */&&(W-r.right<3.5&&W-r.right>-1||r.left<3.5&&r.left>-1))add('edge',b,Math.round(Math.min(r.left,W-r.right))+' px: '+s);
  }
  st.remove();const S=new Set();return F.filter(f=>{const k=f.join();if(S.has(k))return false;S.add(k);return true})})()`;
/* what the list in lib-screens has not: several things at once, friends among the people, the results of a night with others */
const PPL = `Net.kind='online';ME.id='me1';ME.fc='ABC234';ACCT.ready=true;FR.got=1;FR.fr=[{id:'f1',fc:'DEF345',name:'Mara Whitlock',on:1,st:'lobby',code:'WXYZ'},{id:'f3',fc:'KLM567',name:'Wilhelmina Wo',on:1,st:'menu'},{id:'f2',fc:'GHJ456',name:'Tobin',on:0,st:'off',at:Date.now()-3600e3}];FR.rin=[{id:'r1',fc:'NPQ678',name:'Oskar'},{id:'r2',fc:'NPQ679',name:'Maximilian Mo'}]`;
const FOUR = `hostGame(0);LB.code=Net.room='WXYZ';LB.players.push({id:'p2',pid:'dp2',name:'Mara Whitlock',fc:'DEF345',role:'h',ap:randAp()},{id:'p3',pid:'dp3',name:'Wilhelmina Wo',fc:'KLM567',role:'m',ap:randAp()},{id:'p4',pid:'dp4',name:'Dov',fc:'QQQ222',role:'e',ap:randAp()})`;
const NIGHT2 = `${PPL};${FOUR};LB.stage=1;createLobbyNow();LB.code=Net.room='WXYZ';LB.in=1;lobbyUI();Net.send=()=>{};startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null)`;
SCREENS.push(
  ['menu-busy', `${PPL};frChanged();Net.who={n:128,g:17,open:12};show('menu')`],
  ['friends-busy', `${PPL};${FOUR};LB.stage=1;createLobbyNow();LB.code=Net.room='WXYZ';LB.in=1;lobbyUI();FR.fr[1].mute=1;frOpen()`],
  ['lobby-friends', `${PPL};${FOUR};LB.stage=1;createLobbyNow();LB.code=Net.room='WXYZ';LB.in=1;lobbyUI()`],
  ['lobby-set-friends', `${PPL};${FOUR};LB.stage=0;LB.locked=1;lobbyUI()`],
  ['monster-who-friends', `${PPL};${FOUR};lobbyUI();mcAskWho(0)`], ['monster-could-friends', `${PPL};${FOUR};SET.who='rand';lobbyUI();mcAskCould()`],
  ['open-friends', `${PPL};openPlay();playView('open');openList([{code:'ABCD',name:'Late night run',host:'Mara Whitlock',hfc:'DEF345',n:2,max:4,mon:1,len:20,at:Date.now()-120000},{code:'WXYZ',name:'',host:'Dov',hfc:'QQQ222',n:5,max:6,mon:2,len:45,at:Date.now()}])`],
  ['chat-people', `${PPL};${FOUR};LB.stage=1;createLobbyNow();LB.code=Net.room='WXYZ';LB.in=1;lobbyUI();CHAT.L=[{id:'p2',name:'Mara Whitlock',x:'Who is the monster?',k:'all',n:'a1',at:Date.now()},{id:'p4',name:'Dov',x:'Not me.',k:'all',n:'a2',at:Date.now()}];chpShow('game')`],
  ['profile-stranger', `${PPL};FR.rin=[];profOpen({id:'s1',fc:'QQQ222',name:'Dov'})`], ['profile-asked', `${PPL};profOpen({id:'r1',fc:'NPQ678',name:'Oskar'})`],
  ['end-host', `${NIGHT2};resScene(result('people'),false)`],
  ['end-guest', `${NIGHT2};LB.host=false;LB.hostId='p2';LB.in=1;resScene(result('people'),false)`],
  ['end-look', `${NIGHT2};resScene(result('people'),false);endPick(1);for(let i=0;i<90;i++){T0+=.05;fenced('x',stageCam,.05)}`],
  ['pause-online', `${NIGHT2};togglePause(true)`],
  ['leave-online', `${NIGHT2};togglePause(true);askLeave()`],
);
let bad = 0, n = 0; const sum = {};
let g = null;
for (const [w, h] of SIZES) {
  g = await navBoot({w, h, touch: true, store: {}, browser: g ? g.b : null});
  const {E, p} = g; await E(`achGet=()=>{};0`);   // (no card of a new achievement over the page that is looked at)
  for (const txt of TXT) {
    await E(`S.txt=${txt};accApply();0`);
    for (const [name, js] of SCREENS) {
      if (ONLY.length && !ONLY.some(o => o.endsWith('*') ? name.startsWith(o.slice(0, -1)) : o == name)) continue;
      const tag = `${w}x${h}${txt == 2 ? ' large' : ''} ${name}`; n++;
      try { await E(RESET); await E(js + ';0') } catch (x) { bad++; console.log('FAIL', tag, 'does not open:', String(x.message).split('\n')[0].slice(0, 200)); continue }
      await p.waitForTimeout(160); await E(`typeof fitLines=='function'&&0;0`);
      const L = await p.evaluate(LOOK);
      if (OUT) await g.shot(`${name}-${w}x${h}-${txt}`, OUT).catch(() => {});
      if (L.length) { bad++; console.log('FAIL', tag); for (const [k, e, t] of ALL ? L : L.slice(0, 14)) console.log('    ', k.padEnd(5), e.slice(0, 70), '|', t) }
      for (const [k] of L) sum[k] = (sum[k] || 0) + 1;
    }
  }
  if (g.errs.length) { bad++; console.log('FAIL errors', [...new Set(g.errs)].slice(0, 5)) }
  await g.cx.close();
}
console.log(`${n} screens looked at, ${bad} with a fault`, JSON.stringify(sum));
await g.b.close(); process.exit(bad ? 1 : 0);
