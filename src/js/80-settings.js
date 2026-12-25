/* ===== Settings, profile and account ===== */
const $=i=>document.getElementById(i),TOUCH0=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window&&innerWidth<1100;let TOUCH=TOUCH0,DEV=TOUCH0?'touch':'kb';
/* a kept value that is not the kind asked for (a list or a record: 'null', a number, an older or damaged entry) is not
   used: the default is. A night's end once added to the kept list of nights with H.unshift: a 'hist' that was not a
   list threw there, and the night never went on to the sunrise and the results (scripts/test-store-kinds.mjs) */
const storeKind=(d,v)=>Array.isArray(d)?Array.isArray(v):d&&typeof d=='object'?!!v&&typeof v=='object'&&!Array.isArray(v):true;
const store={get(k,d){try{const v=localStorage.getItem('gw_'+k);if(v==null)return d;const o=JSON.parse(v);return storeKind(d,o)?o:d}catch(e){return d}},set(k,v){try{localStorage.setItem('gw_'+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem('gw_'+k)}catch(e){}}};
const KEYS0={fwd:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',run:'ShiftLeft',jump:'Space',crouch:'KeyC',act:'KeyE',light:'KeyF',drop:'KeyG',dropl:'KeyX',bind:'KeyH',head:'KeyN',view:'KeyV',sight:'KeyQ',roar:'KeyR',torch:'KeyT',cancel:'Tab'/* free in every layout below */,
 flare:'Digit1',flare2:'Digit2'};
const KEYN={fwd:'Forward',back:'Back',left:'Left',right:'Right',run:'Run',jump:'Jump (monster: hold to load a leap)',crouch:'Crouch',act:'Pick up, climb, help someone',light:'Flashlight on or off, put a torch out (monster: grab)',drop:'Drop what you hold',dropl:'Drop your light',bind:'Tie off your wound',head:'Take off goggles or helmet',view:'First or third person',sight:'Goggles on or off. Monster: night sight',roar:'Monster: roar',torch:'Torch higher or lower (mouse wheel too)',cancel:'Cancel a throw, leap or smash you are holding',
 flare:'Flare gun: take it out, put it away',flare2:'Strike a flare, again to throw it'};
/* ready-made layouts */
const KBL={wasd:['W A S D',{}],esdf:['E S D F',{fwd:'KeyE',back:'KeyD',left:'KeyS',right:'KeyF',run:'KeyA',act:'KeyR',light:'KeyG',drop:'KeyT',dropl:'KeyB',bind:'KeyH',sight:'KeyW',roar:'KeyY',crouch:'KeyZ',torch:'KeyQ'}],ijkl:['I J K L',{fwd:'KeyI',back:'KeyK',left:'KeyJ',right:'KeyL',run:'ShiftRight',act:'KeyU',light:'KeyH',drop:'KeyO',dropl:'KeyP',bind:'KeyY',head:'KeyN',view:'KeyM',sight:'Semicolon',roar:'BracketLeft',crouch:'Period',torch:'Comma',flare:'Digit9',flare2:'Digit0'}],arrows:['Arrows',{fwd:'ArrowUp',back:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',run:'ShiftRight',act:'Enter',light:'Slash',drop:'Period',dropl:'Comma',bind:'KeyM',head:'KeyN',view:'KeyB',sight:'Quote',roar:'Semicolon',crouch:'ControlRight',torch:'Backslash',flare:'Digit9',flare2:'Digit0'}]};
const TLY={std:['Standard',{size:1,swap:false,stick:'float',pos:{}}],close:['Close together',{size:.9,swap:false,stick:'float',pos:{use:[20,24],act:[24,118],jump:[112,20],run:[108,98],sight:[30,196]}}],big:['Big',{size:1.22,swap:false,stick:'float',pos:{}}],fixed:['Fixed stick',{size:1,swap:false,stick:'fixed',pos:{}}],left:['Left-handed',{size:1,swap:true,stick:'float',pos:{}}]};
const PLY={std:['Standard',{}],bump:['Bumpers',{use:5,aim:4,bind:7,drop:6}],south:['Sticks swapped',{swap:1}],lefty:['Left trigger',{use:6,aim:7,bind:4,drop:5}]};
const PAD0={use:7,aim:6,jump:0,crouch:1,act:2,light:3,cancel:1/* while something is loading (85b-cancel) */,drop:4,bind:5,run:10,roar:11,view:12,head:13,dropl:14,gog:15,menu:9,phone:8};/* phone: View/Share, the phone in your hand in a night (96h) */
/* pick: the prompt at things you can pick up, on unless you turn it off (owner msg 121). It was 'hint', off, and that
   was kept with everyone's settings: the new name turns it on for them too */
const SET0={tut:0,less:false/* less blood and gore (80b-age) */,pick:true,kitw:false/* what is on the belt and the back, in words in a corner (owner msg 308) */,heads:'close',hear:false,units:'imp',bright:1,input:'auto',full:true,land:true,kbl:'wasd',tly:'std',ply:'std',fp:false,q:null,sens:1,inv:false,vol:.9,mono:false,txt:1,calm:false,softl:false,shake:1,stick:'float',vis:true,runToggle:false,aimToggle:false,swap:false,size:1,op:1,x:{},pos:{},keys:{...KEYS0},torch:'side',vc:{}};
/* what an account takes along to every device. The rest (what you play with, touch buttons, screen, sound, the prompts you
   see, how the camera turns) belongs to the device it was set on (owner msg 149) */
const SET_ACC=['tut','less','units','kbl','keys','ply','fp','torch','calm','hear','heads'];
const S=Object.assign({},SET0,store.get('set',{}));S.keys={...KEYS0,...S.keys};S.pos=S.pos||{};S.x=S.x||{};
/* the feats as they were saved, before the points of the body are checked: what the check takes back is shown on the
   character screen, never lost in silence (93-customize wantFeats) */
{const a=store.get('ap',null);if(a&&store.get('apw',null)==null)store.set('apw',a)}
const ME={name:store.get('name',''),ap:cleanAp(store.get('ap',null)||randAp()),tok:store.get('tok',null),rc:store.get('rc',null),id:store.get('id',null),fc:store.get('fc',''),st:store.get('acst',null),at:store.get('at',0),dev:store.get('dev',null)||rid(16),devices:0};store.set('dev',ME.dev);store.set('ap',ME.ap);
/* stays the same for one player on every device, so a match can recognise them when they return */
const myPid=()=>ME.id?'a'+ME.id:'d'+ME.dev;
/* ME.at: when the name, look or settings last changed here, so a device that was away a while takes the account's newer ones (95-friends) */
let svT=0;function saveAll(){ME.at=Date.now();store.set('at',ME.at);store.set('set',S);store.set('name',ME.name);store.set('ap',ME.ap);clearTimeout(svT);svT=setTimeout(()=>{if(ME.tok)acct('save',{name:ME.name,ap:ME.ap,set:S,at:ME.at})},900)}
function acct(op,d={}){Net.send('acct',{op,tok:ME.tok||undefined,...d})}
function toast(t,s=3){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,s*1000)}
/* the account (made automatically for every device), friends and notifications: 95-friends.js */
Net.up=()=>{acctHello();netUp()};Net.down=()=>netDown();
/* --- icons --- */
const IC={gear:'<path d="M18.8 13.1L21.2 14.4L20.2 16.8L17.6 16A6.9 6.9 0 0 1 16 17.6L16.8 20.2L14.4 21.2L13.1 18.8A6.9 6.9 0 0 1 10.9 18.8L9.6 21.2L7.2 20.2L8 17.6A6.9 6.9 0 0 1 6.4 16L3.8 16.8L2.8 14.4L5.2 13.1A6.9 6.9 0 0 1 5.2 10.9L2.8 9.6L3.8 7.2L6.4 8A6.9 6.9 0 0 1 8 6.4L7.2 3.8L9.6 2.8L10.9 5.2A6.9 6.9 0 0 1 13.1 5.2L14.4 2.8L16.8 3.8L16 6.4A6.9 6.9 0 0 1 17.6 8L20.2 7.2L21.2 9.6L18.8 10.9A6.9 6.9 0 0 1 18.8 13.1z"/><circle cx="12" cy="12" r="3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',gfx:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20.5h6M12 16.5v4M7.5 13l3-3.5 2.5 2.5 1.8-2 2.2 3"/>',moon:'<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/>',snd:'<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.7a7.5 7.5 0 0 1 0 10.6"/>',
 pad:'<path d="M7.2 7.5h9.6a4.2 4.2 0 0 1 4.2 4.5l-.4 3.6a2.4 2.4 0 0 1-4.2 1.2L14.8 15H9.2l-1.6 1.8a2.4 2.4 0 0 1-4.2-1.2L3 12a4.2 4.2 0 0 1 4.2-4.5z"/><path d="M7.5 10.2v3.2M5.9 11.8h3.2M15.6 11.2h.01M17.6 12.8h.01" />',bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',acc:'<circle cx="12" cy="4.6" r="1.9"/><path d="M4.8 8.6 12 10l7.2-1.4M12 10v4.6M12 14.6 9 21M12 14.6 15 21"/>',user:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3.1"/><path d="M6.6 18.4c1.3-2 3.2-3 5.4-3s4.1 1 5.4 3"/>',
 gog:'<path d="M3 9.500h18v6.500h-6.300L12 13.300 9.300 16H3zM7.500 9.500V6.700h9v2.800"/><circle cx="7" cy="12.700" r="1.200"/><circle cx="17" cy="12.700" r="1.200"/>',
 back:'<path d="M15 5 8 12l7 7"/>',callof:'<path d="M8.500 2.500l7 7M15.500 2.500l-7 7M12 21.500v-8M8.500 17 12 13.500l3.500 3.500"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" stroke-width="2.6"/>',
 run:'<circle cx="15.5" cy="4.2" r="1.9"/><path d="M13.6 8.2 9.6 12l3.8 2.6-1.6 5.6M13.6 8.2l2.6 3 3.4.4M13.6 8.2 9.4 7.4 6.6 10M9.8 14.4 8 17.2H4"/>',jump:'<path d="M12 15V4M7.5 8.5 12 4l4.500 4.500M5 19.500c2-1.700 4.400-2.500 7-2.500s5 .8 7 2.500"/>',
 hit:'<path d="M4 20 14.500 9.500M12.500 6.500l5 5M14 5l5 5 1.500-1.500-5-5z"/><path d="M4 9.500c.6-2.600 2.200-4.600 4.600-5.600M3 14c0-.5 0-1 .1-1.500"/>',throw:'<path d="M4 17c1.500-6.500 6.500-10.500 13-10.500"/><path d="M13 3.500 17.500 6.500 14.500 11"/><circle cx="5" cy="19" r="2.200"/>',gun:'<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>',claw:'<path d="M6 4c-1 6 0 11 3 16M11.500 3c-1 6.500 0 12 3 17.500M17 4c-1 5.500 0 10.500 2.500 15"/>',
 signal:'<path d="M4 14.500h9V11H4zM8 14.500 6.500 20h3l1.500-5.500M18 9.500V13M18 2v2.500M14.500 6.500H12M24 6.500h-2.500"/><circle cx="18" cy="6.500" r="1.800"/>',
 torchlv:'<path d="M12 21v-8.500M10 12.500h4l-.700-3.500h-2.600zM12 9c1.300-1.300 1.300-2.800 0-4.500-1.300 1.700-1.300 3.200 0 4.500zM4.500 8 6.500 6l2 2M6.500 6v6M15.500 16l2 2 2-2M17.500 18v-6"/>',bulb:'<path d="M8 3h8l-1.500 6v11a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V9zM9.500 9h5M12 13v2"/>',snuff:'<path d="M12 3c3.500 4 5.500 6.500 5.500 10a5.500 5.500 0 0 1-11 0C6.500 10.500 8 9 9 7c1 1 1.500 2 1.500 3C12 8 12.500 6 12 3z"/><path d="M4 20 20 4"/>',flame:'<path d="M12 3c3.500 4 5.500 6.500 5.500 10a5.500 5.500 0 0 1-11 0C6.500 10.500 8 9 9 7c1 1 1.500 2 1.500 3C12 8 12.500 6 12 3z"/>',
 grab:'<path d="M8 12V6.500a1.500 1.500 0 0 1 3 0V11M11 10.500V5a1.500 1.500 0 0 1 3 0v5.500M14 10.500V6.500a1.500 1.500 0 0 1 3 0V14c0 4-2.200 6.500-5.500 6.500-2.800 0-4.200-1.300-5.500-3.700L4.200 13.500a1.400 1.400 0 0 1 2.400-1.400L8 14"/>',drop:'<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14"/>',aid:'<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',climb:'<path d="M12 21v-5M7 16h10l-3-4h2l-4-8-4 8h2z"/><path d="M19.500 10V4M17.500 6l2-2 2 2"/>',view:'<circle cx="12" cy="10" r="3"/><path d="M6.500 19.500c.8-3 3-4.500 5.500-4.500s4.700 1.500 5.500 4.500M3 7.500V3h4.500M21 7.500V3h-4.500M3 16.500V21h4.500M21 16.500V21h-4.500"/>',goggles:'<circle cx="7.500" cy="13" r="4"/><circle cx="16.500" cy="13" r="4"/><path d="M11.500 13h1M3.500 12L2 8.500M20.500 12L22 8.500"/>',eye:'<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',stand:'<circle cx="12" cy="4.500" r="2"/><path d="M12 7.500v7M8.500 9.500 12 8l3.500 1.500M12 14.500 9.500 20.500M12 14.500l2.500 6"/>',prone:'<circle cx="19" cy="13" r="1.900"/><path d="M16.500 14.500 10 15.500 3 16.500M14.500 15l1.500 3.500M10 15.500l-3-2.500H3.500M2 20.500h20"/>',crouch:'<circle cx="14" cy="6.500" r="2"/><path d="M12.500 10 8 13l5 2v5M12.500 10l3 3.500M8 13l-2 6"/>',roar:'<path d="M4 9v6h3l5 4V5L7 9zM15.500 8.500a5 5 0 0 1 0 7M18 6a8.500 8.500 0 0 1 0 12"/>'};
const svg=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>';
/* --- settings screen --- */
let setTab='game',capt=null;const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
/* Settings rows. Every option is one row: its name on the left, its control on the right, the same height and the
   same hairline under it, so every tab reads as one tidy list (two columns of rows on a phone held sideways).
   What an option does (data-hint) shows in the line under the list when you touch, hover or focus it.
   Choices are a segmented control on big screens; more than two become a stepper (< value >) on phones (stepify in 94-play-flow). */
function setRow(label,ctl,hint,cls){const r=el('div','sr'+(cls?' '+cls:''));r.append(el('span','srl',label),ctl);if(hint)r.dataset.hint=hint;return r}
function segCtl(label,opts,val,on,hint){const s=el('div','seg');s.setAttribute('role','group');s.setAttribute('aria-label',label);for(const[v,t]of opts){const b=el('button',null,t);b.dataset.v=String(v);b.setAttribute('aria-pressed',v===val);b.onclick=()=>{if(v!==val)on(v);drawSet()};s.append(b)}if(opts.length>2)stepify(s);return setRow(label,s,hint,'sg')}
function togCtl(label,val,on,hint){const b=el('button','tog sr');b.append(el('span','srl',label),el('i'));b.setAttribute('aria-pressed',!!val);if(hint)b.dataset.hint=hint;b.onclick=()=>{on(!val);drawSet()};return b}
function sldCtl(label,lo,hi,st,val,on,fmt,hint){const c=el('div','srs'),v=el('b');const show=x=>v.textContent=fmt?fmt(x):round((x-lo)/(hi-lo)*100)+'%';const i=el('input');i.type='range';i.min=lo;i.max=hi;i.step=st;i.value=val;i.setAttribute('aria-label',label);i.oninput=()=>{on(+i.value);show(+i.value)};show(val);c.append(i,v);return setRow(label,c,hint,'sl')}
function btnCtl(label,text,fn,hint,ic){const b=el('button','sm'+(ic?' ico':''));if(ic)b.innerHTML=ic;b.append(el('span',null,text));b.onclick=fn;return setRow(label,b,hint,'sb')}
const setHead=t=>el('h3','sh',t);
const setNote=t=>el('p','dim note',t);
const keyName=c=>c.replace(/^Key|^Digit/,'').replace('ShiftLeft','Left Shift').replace('ShiftRight','Right Shift').replace('ControlLeft','Left Ctrl').replace(/^Arrow/,'Arrow ');
const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
/* when the switch is on, every tap or click tries to get back to full screen; when it is off, the game never asks */
const fsCan=()=>{const d=document.documentElement;return!!(d.requestFullscreen||d.webkitRequestFullscreen)&&document.fullscreenEnabled!==false};let fsFail=0;
/* Full screen and sideways belong to gameplay only.
   - Menus, customizing and the lobby are left exactly as the player has the device (upright or sideways, full screen or not).
   - When the player goes into a night, the game remembers how the device was, then (if the settings are on) goes full screen
     and, on phones, turns sideways. During play (not while paused) a tap brings full screen back if it was lost.
   - Back in the menus, the game puts things back the way the player had them before: if they were not in full screen, it
     leaves full screen; the screen is no longer held sideways, so an upright phone goes upright again. */
let landLocked=false,fsPre=null;
const playNow=()=>typeof G!='undefined'&&!!G.setup&&G.phase!='menu';
const wantLand=()=>S.land!==false&&typeof TOUCH!='undefined'&&TOUCH&&!!(screen.orientation&&screen.orientation.lock);
function lockLand(){if(!wantLand()||landLocked||!fsOn())return;try{const p=screen.orientation.lock('landscape');landLocked=true;p&&p.catch&&p.catch(()=>{landLocked=false})}catch(x){}}
function unlockLand(){if(!landLocked)return;landLocked=false;try{screen.orientation.unlock()}catch(x){}}
/* remember how the player had the device before the game took over */
function notePre(){if(!fsPre)fsPre={fs:fsOn()}}
function restorePre(){if(!fsPre)return;const pre=fsPre;fsPre=null;unlockLand();
 if(!pre.fs&&fsOn())try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(x){}}
function keepFull(e,force){if(window.__T||capt||e&&e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(!playNow()||(paused&&!force))return;notePre();
 if(fsOn()){lockLand();return}
 if(!S.full||!fsCan()||fsFail>3)return;
 const d=document.documentElement;try{const p=(d.requestFullscreen||d.webkitRequestFullscreen).call(d,{navigationUI:'hide'});p&&p.then&&p.then(()=>{fsFail=0;lockLand()}).catch(()=>fsFail++)}catch(x){fsFail++}}
document.addEventListener('fullscreenchange',()=>{if(!fsOn())landLocked=false});
/* entering play: note the device state; leaving play for the menus: put it back */
setInterval(()=>{if(playNow())notePre();else restorePre()},500);
addEventListener('click',keepFull,true);addEventListener('touchend',keepFull,{capture:true,passive:true});
function goFull(v){if(v){if(!fsCan()){toast('This browser has no full screen. On an iPhone, use Share, then Add to Home Screen.',5);return}if(playNow())keepFull(null,1)}else if(fsOn())try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}}
function openSet(tab){setTab=tab||setTab;if(!setTabs().some(t=>t[0]==setTab))setTab='game';$('set').hidden=false;drawSet();gearSync();if(DEV!='touch')setTimeout(()=>{const b=$('tabs').querySelector('[aria-selected=true]');b&&b.focus({preventScroll:true})},30)}
/* which part of the controls is showing: 'gen' (for everything) or one way to play */
let ctlTab=null;
/* the categories, each with its icon, and what each one is for (the line under the list until you touch an option) */
const SETTABS=[['game','Game','moon'],['graphics','Graphics','gfx'],['display','Display','sun'],['sound','Audio','snd'],['controls','Controls','pad'],['access','Accessibility','acc'],['notify','Notifications','bell'],['account','Account','user']];
const SETHINT={game:'How the game looks to you and how it measures things.',graphics:'Quality and speed. Lower settings keep a phone cool and the battery full.',display:'Brightness, full screen and turning your phone sideways.',sound:'How loud the woods are, and how sound reaches you.',controls:'Touch, keyboard and mouse, and controllers each keep their own setup.',access:'Make the game easier to watch and kinder to read.',notify:'What friends and achievements tell you, in the game and when it is closed.',account:'Your account, your friend code, and using it on another device.'};
function setHint(t){const h=$('shint');if(h&&h.textContent!=t)h.textContent=t}
{const P=$('pane');const pick=e=>{const r=!P.dataset.one&&e.target.closest&&e.target.closest('[data-hint]');setHint(r?r.dataset.hint:SETHINT[setTab]||'')};P.addEventListener('focusin',pick);P.addEventListener('pointerover',pick);P.addEventListener('pointerdown',pick)}
/* nobody under 18 sees a tab about chat (80b-age) */
const setTabs=()=>ageMinor()?SETTABS.filter(t=>t[0]!='voice'):SETTABS;
function drawSet(){if(!setTabs().some(t=>t[0]==setTab))setTab='game';const t=$('tabs');t.textContent='';for(const[v,n,ic]of setTabs()){const b=el('button');b.setAttribute('role','tab');b.setAttribute('aria-selected',v==setTab);b.innerHTML=svg(ic);b.append(el('span',null,n));b.onclick=()=>{if(setTab==v)return;setTab=v;drawSet();$('pane').scrollTop=0};t.append(b)}
 const p=$('pane');
 /* the whole list is rebuilt on every change: keep the keyboard or controller focus on the same control */
 const fl=[...p.querySelectorAll('button,input')],fi=fl.indexOf(document.activeElement),st=p.scrollTop;
 p.textContent='';p.dataset.tab=setTab;p.removeAttribute('data-two');p.removeAttribute('data-one');const sv=f=>v=>{f(v);saveAll()};
 if(setTab=='game'){p.append(
  segCtl('View',[[false,'Third person'],[true,'First person']],!!S.fp,sv(v=>S.fp=v),'Third person shows your whole body. First person sees through your eyes. Change it in a night with the view button.'),
  segCtl('Units',[['imp','Feet and inches'],['met','Metric']],S.units=='met'?'met':'imp',sv(v=>{S.units=v;if(typeof menuSync=='function')menuSync()}),'Heights and distances: 5\'10" and 300 ft, or 1.78 m and 90 m.'),
  /* names over people (52u); everybody wears theirs on a tag anyway */segCtl('Names above heads',[['close','When close'],['look','When you look'],['always','Always'],['off','Off']],headsVal(),sv(v=>S.heads=v),'Only over somebody you can see, never over somebody hiding. The monster never sees names. Everybody wears a name tag too.'),
  togCtl('Show what you can pick up',S.pick,sv(v=>S.pick=v),'Shows when you can pick up, climb or use something.'),
  togCtl('Show what is on your belt',S.kitw,sv(v=>S.kitw=v),'In words in a corner: what you carry on your belt and your back. Off, you look down at yourself.'),
  segCtl('Torch position',[['raised','Raised'],['side','Side'],['low','Low']],S.torch,sv(v=>{S.torch=v;TQ.lv=null}),'How high you carry a torch. T, the mouse wheel or the D-pad change it in a night.'),
  btnCtl('How to play','Show',()=>openHow(0),'What to do, and every control for the way you play.'))}
 if(setTab=='graphics'){const o=gfxCur(),pr=gfxPre();
  /* the preset, across the whole list, with what it is for under its name */
  const q=segCtl('Quality',[...GFXP,...(pr=='custom'?[['custom','Custom']]:[])],pr,v=>gfxSet(v),'Pick a preset, or change any option below.');q.classList.add('wide');q.firstChild.append(el('small',null,GFXP_HINT[pr]||''));p.append(q);
  if(gfxPending()){const r=btnCtl('Some changes need a restart','Restart now',gfxRestart,'Detail, shadow detail and smooth edges are built when the game loads. A night in progress carries on after the restart.');r.classList.add('warn');p.append(r)}
  for(const[k,n,h,opts]of GFXO)p.append(opts===GFX_ON?togCtl(n,o[k],v=>gfxOpt(k,v),h):segCtl(n,opts,o[k],v=>gfxOpt(k,v),h))}
 if(setTab=='display'){p.append(
  sldCtl('Brightness',.6,1.8,.05,S.bright||1,sv(v=>S.bright=v),x=>(x>=1?'+':'')+round((x-1)*100)+'%','The night should be dark, but you should still make out the ground and the trees without a light.'),
  togCtl('Full screen when playing',S.full,v=>{S.full=v;saveAll();fsFail=0;goFull(v)},'Menus stay the way you hold your device. Full screen only takes over while you play, and goes back afterwards.'),
  ...(TOUCH0?[togCtl('Turn sideways when playing',S.land!==false,v=>{S.land=v;saveAll();if(!v)unlockLand();else if(playNow())lockLand()},'A phone turns sideways when a night starts, and is free again in the menus.')]:[]))}
 if(setTab=='sound'){p.append(
  sldCtl('Volume',0,1,.05,S.vol,sv(v=>{S.vol=v;if(AU.m&&!(typeof LIFE!='undefined'&&LIFE.muted))AU.m.gain.value=v}),null,'Everything you hear: the woods, footsteps, the monster.'),
  togCtl('Mono sound',!!S.mono,sv(v=>{S.mono=v;accApply()}),'Both ears hear everything. For one earbud, or hearing on one side.'),
  btnCtl('Test the sound','Play',()=>accTestSound(),'A knock on wood, to set the volume.',svg('snd')),
  setNote('The game goes quiet when you switch to another app or lock your phone.'))}
 if(setTab=='access'){p.append(
  sldCtl('Camera shake',0,1,.1,S.shake,sv(v=>S.shake=v),null,'How much the camera shakes and sways when you run, fall or get hit. Lower it if it makes you dizzy.'),
  ...(ageMinor()?[]:[togCtl('Family friendly',S.ff!==false,sv(v=>{S.ff=v;npSay()}),'Hides rude words in names, game names and chat.')/* 71-filter.js */,
   togCtl('Less blood and gore',!!S.less,sv(v=>S.less=v),'Less blood on people and on the ground, and no bone.')/* 80b-age.js */]),
  segCtl('Text size',[[1,'Normal'],[2,'Large']],S.txt==2?2:1,sv(v=>{S.txt=v;accApply()}),'Bigger words in the menus and on screen.'),
  togCtl('See where sounds come from',!!S.hear,sv(v=>S.hear=v),'A soft arc on the side a noise of the monster came from. For playing without sound, or hard of hearing.')/* 88-hear-cue.js */,
  togCtl('Less motion',!!S.calm,sv(v=>{S.calm=v;accApply()}),'Screens and buttons change at once, without sliding or fading. Lightning is soft, too.'),
  togCtl('Soft lightning',!!S.softl,sv(v=>{S.softl=v}),'Lightning in a storm is a slow, dim glow, never a flash.'))}
 if(setTab=='controls'){const dev=inputNow()=='auto'?DEV:S.input,c=ctlTab||dev;
  /* sub-tabs: what is common to every way of playing, then each one's own setup */
  const sb=el('div','stabs');sb.setAttribute('role','tablist');sb.setAttribute('aria-label','Controls');for(const[v,n]of[['gen','General'],['touch','Touch'],['kb','Keyboard'],['pad','Controller']]){const b=el('button',null,n);b.setAttribute('role','tab');b.setAttribute('aria-selected',c==v);if(v==dev)b.append(el('i','now'));b.onclick=()=>{ctlTab=v;drawSet()};sb.append(b)}p.append(sb);
  if(c=='gen'){p.append(
   segCtl('Play with',[['auto','Auto'],['touch','Touch'],['kb','Keyboard'],['pad','Controller']],S.input,sv(v=>{S.input=v;fsFail=0;setDev(v=='auto'?(TOUCH0?'touch':padOf()?'pad':'kb'):v,1)}),'For this device only. Auto uses whatever you last touched, and so does any other choice while that thing is not connected.'),
   sldCtl('Look speed',.3,2.5,.05,S.sens,sv(v=>S.sens=v),x=>x.toFixed(1)+'x','How fast the camera turns with a mouse, a finger or a stick.'),
   togCtl('Flip up and down',S.inv,sv(v=>S.inv=v),'Push up to look down, like a flight stick.'),
   togCtl('Hold to run',!S.runToggle,sv(v=>S.runToggle=!v),'On: run while you hold the run button. Off: tap it once to run, again to stop.'),
   togCtl('Tap to crouch',S.crouchToggle??!!TOUCH0,sv(v=>S.crouchToggle=v),'On: each tap goes stand, crouch, lie down. Off: hold to crouch, tap twice quickly to lie down.'),
   togCtl('Hold to aim',!S.aimToggle,sv(v=>S.aimToggle=!v),'On: aim a gun while you hold aim. Off: tap aim once to raise it, again to lower it.'))}
  else if(c=='touch'){const x=(k,n)=>togCtl(n,S.x[k],sv(v=>{S.x[k]=v;buildTouch()}),'A button of its own for this. The main buttons already work out what you mean.');
   p.append(segCtl('Layout',Object.entries(TLY).map(([k,v])=>[k,v[0]]),S.tly,sv(v=>{S.tly=v;Object.assign(S,JSON.parse(JSON.stringify(TLY[v][1])));buildTouch()}),'Ready-made button layouts. Left-handed puts the stick on the right.'),
    btnCtl('Buttons','Move and resize',()=>openEdit(),'Drag each button where your thumbs want it, and make them bigger or smaller.'),
    togCtl('Show the thumb stick',S.vis,sv(v=>{S.vis=v;buildTouch()}),'The ring under your left thumb. It works the same when hidden.'),
    sldCtl('Button visibility',.25,1,.05,S.op,sv(v=>{S.op=v;buildTouch()}),null,'Fainter buttons show more of the woods.'),
    setHead('Extra buttons'),x('drop','Drop'),x('throw','Throw'),x('light','Torch or flashlight'),x('bind','Tie off your wound'),x('view','First or third person'),x('roar','Roar'))}
  else if(c=='kb'){p.dataset.two=1;p.append(segCtl('Layout',Object.entries(KBL).map(([k,v])=>[k,v[0]]),S.kbl,sv(v=>{S.kbl=v;S.keys={...KEYS0,...KBL[v][1]}}),'Ready-made key layouts. Pick one, then change any key below.'),
    setNote('Left mouse uses what is in your hands. Right mouse aims a gun or throws. With only a light in hand, hold left mouse to put it out.'));
   for(const a in KEYN){const b=el('button','key'+(capt==a?' w':''),capt==a?'Press a key':keyName(S.keys[a]));b.onclick=()=>{capt=a;drawSet()};p.append(setRow(KEYN[a],b,capt==a?'Press the key you want. Esc keeps the old one.':'Select, then press the key you want.','kr'))}}
  else{const g=padOf();p.dataset.two=1;p.append(setNote(g?'Connected: '+g.id.replace(/\(.*$/,'').trim().slice(0,40):'Connect a controller and press any button on it.'),segCtl('Layout',Object.entries(PLY).map(([k,v])=>[k,v[0]]),S.ply,sv(v=>S.ply=v),'Ready-made button layouts for a controller.'));const M=padMap();for(const[a,n]of[['use','Use what is in your hands'],['aim','Aim a gun, throw'],['act','Pick up, climb, help, drop'],['jump','Jump'],['run','Run'],['crouch','Crouch'],['cancel','Cancel a throw, leap or smash you are holding'],['light','Light. Monster: night sight'],['drop','Drop'],['bind','Tie off your wound'],['roar','Monster: roar'],['view','First or third person. Hold: flare gun'],['dropl','Drop your light. Hold: strike a flare'],['gog','Goggles on or off'],['head','Goggles on or off (hold: take off goggles or helmet)'],['phone','Phone (text chat in a night). While it is up: d-pad picks a text, A sends, B puts it away'],['menu','Menu']])if(a!='phone'||!ageMinor())p.append(setRow(n,el('b','key',padName(M[a])),null,'kr'))}}
 if(setTab=='account')drawAccount(p);
 if(setTab=='voice')drawVoiceSet(p);/* 96f-chat-panel.js */
 if(setTab=='notify')drawNotify(p);
 /* the short tabs: one column, each option with what it does under its name (last: the rows of Account, Voice
    and Notifications are only there now) */
 if(/^(game|display|sound|access|notify|account|voice)$/.test(setTab)){p.dataset.one=1;for(const r of p.querySelectorAll('.sr[data-hint]')){const l=r.querySelector('.srl');if(l&&!l.querySelector('small'))l.append(el('small',null,r.dataset.hint))}}
 setHint(SETHINT[setTab]||'');
 if(fi>=0){p.scrollTop=st;const nl=[...p.querySelectorAll('button,input')],n=nl[min(fi,nl.length-1)];n&&n.focus({preventScroll:true})}}
addEventListener('keydown',e=>{if(!capt)return;e.preventDefault();e.stopImmediatePropagation();if(e.code!='Escape'){for(const k in S.keys)if(S.keys[k]==e.code)S.keys[k]=S.keys[capt];S.keys[capt]=e.code;saveAll()}capt=null;drawSet()},true);

/* --- controllers --- */
const padOf=()=>{try{return[...navigator.getGamepads()].find(g=>g&&g.connected&&g.buttons.length>9)||null}catch(e){return null}};
const padMap=()=>({...PAD0,...(PLY[S.ply]||PLY.std)[1]});
const padName=i=>{const g=padOf(),ps=g&&/054c|dualsense|dualshock|playstation/i.test(g.id);return(ps?['Cross','Circle','Square','Triangle','L1','R1','L2','R2','Share','Options','L3','R3']:['A','B','X','Y','LB','RB','LT','RT','View','Menu','Press left stick','Press right stick'])[i]||['D-pad up','D-pad down','D-pad left','D-pad right'][i-12]||'?'};
/* 'Play with' can never lock anyone out (owner msg 149: an account set to Controller on the computer left the phone with
   nothing that worked). The choice counts only while that thing is here, and a finger on the glass always works */
const devHas=d=>d=='pad'?!!padOf():d=='touch'?TOUCH0||navigator.maxTouchPoints>0:true;
const inputNow=()=>S.input!='auto'&&devHas(S.input)?S.input:'auto';
function setDev(d,force){const c=inputNow();if(c!='auto'&&d!=c&&d!='touch')return;if(DEV==d&&!force)return;DEV=d;TOUCH=d=='touch';/* another thing in the hands: what the last one held is let go of (86d) */if(typeof G!='undefined')handsOff();document.body.classList.toggle('tc',TOUCH);document.body.classList.toggle('pd',d=='pad');if(typeof G!='undefined'&&G.me&&G.phase!='menu'){buildTouch();$('touch').hidden=!(TOUCH&&$('pause').hidden&&$('set').hidden&&$('end').hidden)}}
addEventListener('pointerdown',e=>setDev(e.pointerType=='touch'||e.pointerType=='pen'?'touch':'kb'),true);addEventListener('keydown',e=>{/* a phone's own on-screen keyboard is not a keyboard: Android reports its keys as 'Unidentified' (keyCode 229), and any key typed into a text field on a touch screen stays touch (96h-phone) */if(e.isComposing||e.keyCode==229||e.key=='Unidentified'||DEV=='touch'&&e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;setDev('kb')},true);addEventListener('mousemove',e=>{if(abs(e.movementX)+abs(e.movementY)>6&&!e.sourceCapabilities?.firesTouchEvents&&DEV=='pad')setDev('kb')},true);addEventListener('gamepadconnected',()=>{setDev('pad');toast('Controller connected')});addEventListener('gamepaddisconnected',()=>{if(!padOf())setDev(TOUCH0?'touch':'kb')});
if(S.input!='auto')setTimeout(()=>{if(inputNow()!='auto')setDev(S.input,1)},0);

