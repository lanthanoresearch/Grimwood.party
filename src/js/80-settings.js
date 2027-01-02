/* ===== Settings, profile and account ===== */
const $=i=>document.getElementById(i),TOUCH0=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window&&innerWidth<1100;let TOUCH=TOUCH0,DEV=TOUCH0?'touch':'kb';
/* a kept value that is not the kind asked for (a list or a record: 'null', a number, an older or damaged entry) is not
   used: the default is. A night's end once added to the kept list of nights with H.unshift: a 'hist' that was not a
   list threw there, and the night never went on to the sunrise and the results (scripts/test-store-kinds.mjs) */
const storeKind=(d,v)=>Array.isArray(d)?Array.isArray(v):d&&typeof d=='object'?!!v&&typeof v=='object'&&!Array.isArray(v):true;
const store={get(k,d){try{const v=localStorage.getItem('gw_'+k);if(v==null)return d;const o=JSON.parse(v);return storeKind(d,o)?o:d}catch(e){return d}},set(k,v){try{localStorage.setItem('gw_'+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem('gw_'+k)}catch(e){}}};
const KEYS0={fwd:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',run:'ShiftLeft',jump:'Space',crouch:'KeyC',act:'KeyE',light:'KeyF',drop:'KeyG',dropl:'KeyX',bind:'KeyH',head:'KeyN',view:'KeyV',sight:'KeyQ',roar:'KeyR',torch:'KeyT',cancel:'Tab'/* free in every layout below */,
 flare:'Digit1',hflare:'Digit2'};
/* ready-made layouts */
/* (a: the first key of an action, a2 the second; the rest as the actions themselves have it: 81-binds) */
const KBL={wasd:['W A S D',{}],esdf:['E S D F',{fwd:'KeyE',back:'KeyD',left:'KeyS',right:'KeyF',run:'KeyA',act:'KeyR',light:'KeyG',drop:'KeyT',dropl:'KeyB',bind:'KeyH',sight:'KeyW',roar:'KeyY',crouch:'KeyZ',prone:'KeyC',talk:'CapsLock',torch:'KeyQ',flare:'KeyU',sback:'KeyO',ask:'KeyI'}],ijkl:['I J K L',{fwd:'KeyI',back:'KeyK',left:'KeyJ',right:'KeyL',run:'ShiftRight',act:'KeyU',light:'KeyH',drop:'KeyO',dropl:'KeyP',bind:'KeyY',head:'KeyN',view:'KeyM',sight:'Semicolon',roar:'BracketLeft',crouch:'Period',torch:'Comma',flare:'Digit9',hflare:'Digit0',aim2:'Quote',map:'BracketRight',pause:'Backslash',sback:'KeyR',ask:'KeyG'}],arrows:['Arrows',{fwd:'ArrowUp',back:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',run:'ShiftRight',act:'Enter',light:'Slash',drop:'Period',dropl:'Comma',bind:'KeyM',head:'KeyN',view:'KeyB',sight:'Quote',roar:'Semicolon',crouch:'ControlRight',torch:'Backslash',flare:'Digit9',hflare:'Digit0',use2:'KeyE',aim2:'KeyQ',lookL:'KeyA',lookR:'KeyD',lookU:'KeyW',lookD:'KeyS',phone:'KeyY',talk:'KeyZ',prone:'KeyX',map:'BracketRight',sback:'KeyR',ask:'KeyF'}]};
const TLY={std:['Standard',{size:1,swap:false,stick:'float',pos:{}}],close:['Close together',{size:.9,swap:false,stick:'float',pos:{use:[20,24],act:[24,118],jump:[112,20],run:[108,98],sight:[30,196]}}],big:['Big',{size:1.22,swap:false,stick:'float',pos:{}}],fixed:['Fixed stick',{size:1,swap:false,stick:'fixed',pos:{}}],left:['Left-handed',{size:1,swap:true,stick:'float',pos:{}}]};
const PLY={std:['Standard',{}],bump:['Bumpers',{use:5,aim:4,bind:7,drop:6,grab:7}],south:['Sticks swapped',{swap:1}],lefty:['Left trigger',{use:6,aim:7,bind:4,drop:5,grab:4}]};
/* pick: the prompt at things you can pick up, on unless you turn it off (owner msg 121). It was 'hint', off, and that
   was kept with everyone's settings: the new name turns it on for them too */
const SET0={tut:0,less:false/* less blood and gore (80b-age) */,pick:true,kitw:false/* what is on the belt and the back, in words in a corner (owner msg 308) */,realistic:false,glow:false,grab:true/* nothing on the screen; things that light up; what you just took: 86f-realistic */,heads:'close',hear:false,units:'imp',bright:1,zoomp:1,zoomm:1/* how far off the camera is from a person, and from a monster: 85 camFor */,input:'auto',full:true,turn:false,ori:'land'/* does the game turn the screen, and which way: 81-screen-turn */,kbl:'wasd',tly:'std',ply:'std',fp:false,q:null,sens:1,inv:false,vol:.9,mono:false,txt:1,calm:false,softl:false,shake:1,stick:'float',vis:true,runToggle:false,aimToggle:false,swap:false,size:1,op:1,x:{},pos:{},grp:{on:false,ids:[]}/* calm buttons behind one (86c) */,keys:{...KEYS0},/* 81-binds, 80b-jobs */kb:{},pb:{},sep:{},vib:1,torch:'side',vc:{}};
/* what an account takes along to every device. The rest (what you play with, touch buttons, screen, sound, the prompts you
   see, how the camera turns) belongs to the device it was set on (owner msg 149) */
const SET_ACC=['tut','less'];
const S=Object.assign({},SET0,store.get('set',{}));S.keys={...KEYS0,...S.keys};S.pos=S.pos||{};S.x=S.x||{};
/* the feats as they were saved, before the points of the body are checked: what the check takes back is shown on the
   character screen, never lost in silence (93-customize wantFeats) */
{const a=store.get('ap',null);if(a&&store.get('apw',null)==null)store.set('apw',a)}
const PERSON_KEYS=new Set(['lh','h','b','wi','sx','sk','hair','hc','beard',...(typeof FEAT!='undefined'?FEAT.map(f=>f[0]):[])]);
function splitAp(ap){const a=outAp(ap)||{},p={},l={};for(const k in a)(PERSON_KEYS.has(k)?p:l)[k]=a[k];return {p,l}}
function joinAp(p,l){return cleanAp({...p,...l})}
const _bootAp=cleanAp(store.get('ap',null)||randAp());
const LO_MOST=4;   /* loadouts somebody can have */
let _los=store.get('loadouts',null),_person=store.get('person',null),_cur=store.get('loadout',null);
if(!Array.isArray(_los)||!_los.length||!_person){const sp=splitAp(_bootAp);_los=[{id:'l1',name:'Loadout 1',ap:sp.l}];_person=sp.p;_cur='l1';store.set('loadouts',_los);store.set('person',_person);store.set('loadout',_cur)}
/* loadouts from anywhere (kept here, or the account's), as they may be */
function losOf(L){L=(Array.isArray(L)?L:[]).slice(0,LO_MOST).filter(l=>l&&typeof l=='object').map((l,i)=>({id:String(l.id||('l'+(i+1))),name:String(l.name||('Loadout '+(i+1))).slice(0,TITLE_MAX),ic:String(l.ic||'').slice(0,12),ap:(l.ap&&typeof l.ap=='object')?l.ap:{},on:l.on/* when it comes on by itself: 93e */}));loOnClean(L);return L.length?L:[{id:'l1',name:'Loadout 1',ap:{}}]}
_los=losOf(_los);
if(!_los.some(l=>l.id==_cur))_cur=_los[0].id;
const ME={name:store.get('name',''),ap:joinAp(_person,(_los.find(l=>l.id==_cur)||_los[0]).ap),saved:null,savedSnap:'',savedName:'',savedLo:null,savedCur:'',cur:_cur,person:_person,loadouts:_los,tok:store.get('tok',null),rc:store.get('rc',null),id:store.get('id',null),fc:store.get('fc',''),st:store.get('acst',null),at:store.get('at',0),lat:store.get('lat',0),loWait:null,dev:store.get('dev',null)||rid(16),devices:0,nm:store.get('nm',null)};
/* stays the same for one player on every device, so a match can recognise them when they return */
const myPid=()=>ME.id?'a'+ME.id:'d'+ME.dev;
/* ME.at: when the name, look or settings last changed here, so a device that was away a while takes the account's newer ones (95-friends) */
/* ME.lat: when the person or a loadout last changed (here, or on another device of this account: 95a-same-look). Apart from ME.at, or
   a phone that only turned its sound down would send its older person over the newer one (owner message 394) */
let svT=0;function saveAll(){ME.at=Date.now();store.set('at',ME.at);store.set('set',S);store.set('name',ME.name);lookStore();const k=lookSig();if(k!=ME.lks){ME.lks=k;/* not before this device and the account were put together once: 95a lookJoin */if(ME.lat){ME.lat=Date.now();store.set('lat',ME.lat)}}clearTimeout(svT);svT=setTimeout(acctSave,900)}
function lookStore(){store.set('ap',outAp(ME.saved||ME.ap));store.set('loadouts',ME.savedLo||ME.loadouts);store.set('loadout',ME.savedCur||ME.cur);store.set('person',ME.person)}
const lookAll=()=>({p:splitAp(ME.saved||ME.ap).p,L:ME.savedLo||ME.loadouts,cur:ME.savedCur||ME.cur}),lookSig=()=>JSON.stringify(lookAll());
/* until the account has answered for the first time since there is one set of loadouts for all devices (ME.lat), nothing is said of them:
   it may have others, from another device, and this one's would take their place */
function acctSave(){clearTimeout(svT);if(ME.tok)acct('save',{name:ME.name,...(ME.lat?{ap:outAp(ME.saved||ME.ap),lo:{at:ME.lat,...lookAll()}}:{}),set:S,at:ME.at})}
/* ---- the person and the loadouts: drafts stay in memory until Save (93-customize) ---- */
ME.saved=cleanAp(ME.ap);ME.savedName=ME.name;ME.savedCur=ME.cur;ME.savedLo=JSON.parse(JSON.stringify(ME.loadouts));
const snapLook=()=>JSON.stringify({a:outAp(ME.ap),c:ME.cur,l:ME.loadouts});   /* (the name changes on its own, never part of a look draft) */
function syncSavedSnap(){ME.savedSnap=snapLook()}
syncSavedSnap();ME.lks=lookSig();
function lookDirty(){return snapLook()!=ME.savedSnap}
function lookSave(){const sp=splitAp(ME.ap);ME.person=sp.p;const lo=ME.loadouts.find(l=>l.id==ME.cur);if(lo)lo.ap=sp.l;ME.saved=cleanAp(ME.ap);ME.savedName=ME.name;ME.savedCur=ME.cur;ME.savedLo=JSON.parse(JSON.stringify(ME.loadouts));syncSavedSnap();clearTimeout(svT);saveAll();return true}
function lookRestore(){const L=JSON.parse(JSON.stringify(ME.savedLo||ME.loadouts));const sp=splitAp(ME.saved||ME.ap);ME.loadouts=L;ME.cur=(L.find(l=>l.id==ME.savedCur)||L[0]).id;ME.person=sp.p;ME.ap=joinAp(sp.p,(L.find(l=>l.id==ME.cur)||L[0]).ap);syncSavedSnap()}
function lookAdopt(){const sp=splitAp(ME.ap);ME.person=sp.p;const lo=ME.loadouts.find(l=>l.id==ME.cur);if(lo)lo.ap=sp.l;ME.saved=cleanAp(ME.ap);ME.savedName=ME.name;ME.savedCur=ME.cur;ME.savedLo=JSON.parse(JSON.stringify(ME.loadouts));syncSavedSnap()}
/* the lobby and the join flow use these: one entry per loadout, and pick the one for the next match */
function myLoadouts(){const sp=splitAp(ME.saved||ME.ap),L=ME.savedLo||ME.loadouts;return L.map(l=>({id:l.id,name:l.name,ic:l.ic||'',ap:joinAp(sp.p,l.ap),on:l.on}))}
function loadoutUse(id){const L=ME.savedLo||ME.loadouts,l=L.find(x=>x.id==id);if(!l)return false;const sp=splitAp(ME.saved||ME.ap);ME.loadouts=JSON.parse(JSON.stringify(L));ME.cur=id;ME.person=sp.p;ME.ap=joinAp(sp.p,l.ap);ME.saved=cleanAp(ME.ap);ME.savedCur=id;ME.savedLo=JSON.parse(JSON.stringify(ME.loadouts));syncSavedSnap();saveAll();return true}
function acct(op,d={}){Net.send('acct',{op,tok:ME.tok||undefined,...d})}
/* must: it is shown in realistic mode too (a connection lost, nothing else) */
function toast(t,s=3,must){const e=$('toast');e.classList.toggle('must',!!must);e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,s*1000)}
/* the account (made automatically for every device), friends and notifications: 95-friends.js */
Net.up=()=>{acctHello();netUp()};Net.down=()=>netDown();
/* --- icons (those of the controls: 80i-control-icons.js) --- */
const IC={gear:'<path d="M18.8 13.1L21.2 14.4L20.2 16.8L17.6 16A6.9 6.9 0 0 1 16 17.6L16.8 20.2L14.4 21.2L13.1 18.8A6.9 6.9 0 0 1 10.9 18.8L9.6 21.2L7.2 20.2L8 17.6A6.9 6.9 0 0 1 6.4 16L3.8 16.8L2.8 14.4L5.2 13.1A6.9 6.9 0 0 1 5.2 10.9L2.8 9.6L3.8 7.2L6.4 8A6.9 6.9 0 0 1 8 6.4L7.2 3.8L9.6 2.8L10.9 5.2A6.9 6.9 0 0 1 13.1 5.2L14.4 2.8L16.8 3.8L16 6.4A6.9 6.9 0 0 1 17.6 8L20.2 7.2L21.2 9.6L18.8 10.9A6.9 6.9 0 0 1 18.8 13.1z"/><circle cx="12" cy="12" r="3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',gfx:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20.5h6M12 16.5v4M7.5 13l3-3.5 2.5 2.5 1.8-2 2.2 3"/>',moon:'<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/>',snd:'<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.7a7.5 7.5 0 0 1 0 10.6"/>',
 pad:'<path d="M7.2 7.5h9.6a4.2 4.2 0 0 1 4.2 4.5l-.4 3.6a2.4 2.4 0 0 1-4.2 1.2L14.8 15H9.2l-1.6 1.8a2.4 2.4 0 0 1-4.2-1.2L3 12a4.2 4.2 0 0 1 4.2-4.5z"/><path d="M7.5 10.2v3.2M5.9 11.8h3.2M15.6 11.2h.01M17.6 12.8h.01" />',bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',acc:'<circle cx="12" cy="4.6" r="1.9"/><path d="M4.8 8.6 12 10l7.2-1.4M12 10v4.6M12 14.6 9 21M12 14.6 15 21"/>',user:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3.1"/><path d="M6.6 18.4c1.3-2 3.2-3 5.4-3s4.1 1 5.4 3"/>',
 more:'<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3.600"/>',back:'<path d="M15 5 8 12l7 7"/>',undo:'<path d="M5 12a7 7 0 1 0 2.100-5M5 4v4h4"/>',callof:'<path d="M8.500 2.500l7 7M15.500 2.500l-7 7M12 21.500v-8M8.500 17 12 13.500l3.500 3.500"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" stroke-width="2.6"/>',
 gun:'<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>',
 snuff:'<path d="M12 3c3.500 4 5.500 6.500 5.500 10a5.500 5.500 0 0 1-11 0C6.500 10.500 8 9 9 7c1 1 1.500 2 1.500 3C12 8 12.500 6 12 3z"/><path d="M4 20 20 4"/>',flame:'<path d="M12 3c3.500 4 5.500 6.500 5.500 10a5.500 5.500 0 0 1-11 0C6.500 10.500 8 9 9 7c1 1 1.500 2 1.500 3C12 8 12.500 6 12 3z"/>',
 grab:'<path d="M8 12V6.500a1.500 1.500 0 0 1 3 0V11M11 10.500V5a1.500 1.500 0 0 1 3 0v5.500M14 10.500V6.500a1.500 1.500 0 0 1 3 0V14c0 4-2.200 6.500-5.500 6.500-2.800 0-4.200-1.300-5.500-3.700L4.200 13.500a1.400 1.400 0 0 1 2.400-1.400L8 14"/>'};
/* a fire to make, a folded map */
Object.assign(IC,{campfire:'<path d="M12 3c2.800 3.200 4.300 5.200 4.300 7.800a4.300 4.300 0 0 1-8.600 0c0-1.800 1.100-3 1.900-4.500.8.800 1.200 1.500 1.200 2.300C12 7 12.400 5.300 12 3z"/><path d="M4 17.500 20 21M20 17.500 4 21"/>',map:'<path d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20zM9 4v13.500M15 6.500V20"/>'});
const svg=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>';
/* --- settings screen --- */
let setTab='game',capt=null;const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
/* Settings rows. Every option is one row: its name on the left, its control on the right, the same height and the
   same hairline under it, so every tab reads as one tidy list, always one column.
   What an option does (data-hint) stands under its name in every tab.
   Choices are a segmented control on big screens; more than two become a stepper (< value >) on phones (stepify in 94-play-flow). */
function setRow(label,ctl,hint,cls){const r=el('div','sr'+(cls?' '+cls:''));r.append(el('span','srl',label),ctl);if(hint)r.dataset.hint=hint;return r}
function segCtl(label,opts,val,on,hint){const s=el('div','seg');s.setAttribute('role','group');s.setAttribute('aria-label',label);for(const[v,t]of opts){const b=el('button',null,t);b.dataset.v=String(v);b.setAttribute('aria-pressed',v===val);b.onclick=()=>{if(v!==val)on(v);drawSet()};s.append(b)}if(opts.length>2)stepify(s);return setRow(label,s,hint,'sg'+(opts.length<3&&opts[0][1].length+opts[1][1].length>16?' long':''))}
/* hint: [what it does while on, while off]: only what goes for it as it stands is said, and it changes with the switch (owner message 422) */
function togCtl(label,val,on,hint){if(Array.isArray(hint))hint=hint[val?0:1];const b=el('button','tog sr');b.append(el('span','srl',label),el('i'));b.setAttribute('aria-pressed',!!val);if(hint)b.dataset.hint=hint;b.onclick=()=>{on(!val);drawSet()};return b}
function sldCtl(label,lo,hi,st,val,on,fmt,hint){const c=el('div','srs'),v=el('b');const show=x=>v.textContent=fmt?fmt(x):round((x-lo)/(hi-lo)*100)+'%';const i=el('input');i.type='range';i.min=lo;i.max=hi;i.step=st;i.value=val;i.setAttribute('aria-label',label);const n=round((hi-lo)/st)+1;if(n<15){c.classList.add('stp');i.style.setProperty('--n',n)}/* (few steps: a block for each, ui-slider.css) */i.oninput=()=>{on(+i.value);show(+i.value);sldFill(i);sldTick(i)};show(val);sldFill(i);sldTick(i,1);c.append(i,v);return setRow(label,c,hint,'sl')}
/* a little click for every block it passes, heard and felt (quiet: a row that is heard anyway, or only drawn) */
function sldTick(i,quiet){const a=+i.min||0,b=i.max===''?100:+i.max,n=+i.style.getPropertyValue('--n')||14,k=round((+i.value-a)/(b-a)*(n-1)),was=i._k;i._k=k;if(quiet||k===was)return;if(typeof stepClick=='function')stepClick()}
/* the part of the track up to the knob is lit (ui-pages.css) */
function sldFill(i){const a=+i.min||0,b=i.max===''?100:+i.max;const v=(+i.value-a)/(b-a),n=+i.style.getPropertyValue('--n');i.style.setProperty('--v',v);if(n)i.style.setProperty('--k',round(v*(n-1)))}
function btnCtl(label,text,fn,hint,ic){const b=el('button','sm'+(ic?' ico':''));if(ic)b.innerHTML=ic;b.append(el('span',null,text));b.onclick=fn;return setRow(label,b,hint,'sb')}
const setHead=t=>el('h3','sh',t);
const setNote=t=>el('p','dim note',t);
const KEYNM={ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt',MetaLeft:'Left Meta',MetaRight:'Right Meta',CapsLock:'Caps Lock',Slash:'/',Backslash:'\\',Quote:"'",Semicolon:';',Comma:',',Period:'.',BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',PageUp:'Page up',PageDown:'Page down',NumpadEnter:'Num Enter'};
const keyName=c=>!c?'Not set':KEYNM[c]||c.replace(/^Key|^Digit/,'').replace(/^Arrow(.*)/,(m,d)=>'Arrow '+d.toLowerCase()).replace(/^Numpad/,'Num ');
/* full screen, and which way up the game is: 81-screen-turn.js */
function openSet(tab){setTab=tab||setTab;if(!setTabs().some(t=>t[0]==setTab))setTab='game';$('set').hidden=false;drawSet();$('pane').scrollTop=0;gearSync();/* the focus is on the tab at once; later only if it got lost, never away from where somebody has moved to meanwhile */if(DEV!='touch'){const f=()=>{const b=$('tabs').querySelector('[aria-selected=true]');b&&b.focus({preventScroll:true})};f();setTimeout(()=>{if(!$('set').hidden&&!$('set').contains(document.activeElement))f()},30)}}
/* which part of the controls is showing: one way to play, or null: the one you use now */
let ctlTab=null;
/* the categories, each with its icon, and what each one is for (at the right of the header, where there is room) */
const SETTABS=[['game','Game','moon'],['graphics','Graphics','gfx'],['display','Display','sun'],['sound','Audio','snd'],['controls','Controls','pad'],['access','Accessibility','acc'],['notify','Notifications','bell'],['account','Account','user']];
const SETHINT={game:'How the game looks to you and how it measures things.',graphics:'Quality and speed. Lower keeps a device cool.',display:'Brightness, full screen, and which way up the game is.',sound:'How loud each kind of sound is.',controls:'What you play with, and every key and button.',access:'Make the game easier to watch and kinder to read.',notify:'What friends and achievements tell you, in the game and when it is closed.',account:'Your account, your friend code, and using it on another device.'};
/* nobody under 18 sees a tab about chat (80b-age) */
const setTabs=()=>ageMinor()?SETTABS.filter(t=>t[0]!='voice'):SETTABS;
function drawSet(){if(!setTabs().some(t=>t[0]==setTab))setTab='game';const t=$('tabs');t.textContent='';for(const[v,n,ic]of setTabs()){const b=el('button');b.setAttribute('role','tab');b.setAttribute('aria-selected',v==setTab);b.innerHTML=svg(ic);b.append(el('span',null,n));b.onclick=()=>{if(setTab==v)return;setTab=v;drawSet();$('pane').scrollTop=0};t.append(b)}
 const p=$('pane');
 /* the whole list is rebuilt on every change: keep the keyboard or controller focus on the same control */
 const fl=[...p.querySelectorAll('button,input')],fi=fl.indexOf(document.activeElement),st=p.scrollTop;
 p.textContent='';p.dataset.tab=setTab;const sv=f=>v=>{f(v);saveAll()};
 if(setTab=='game'){p.append(
  realRow(sv),/* before every switch that shows something: 86f-realistic */
  segCtl('Hand you use',[[false,'Right-handed'],[true,'Left-handed']],lefty(),handSet),/* 80e */
  segCtl('View',[[false,'Third person'],[true,'First person']],!!S.fp,sv(v=>S.fp=v),(S.fp?'You see through your eyes.':'You see your whole body.')+' Change it in a night with the view button.'),
  ...(S.fp?[]:[['zoomp','','How far behind you the camera is. 100% is normal. Aiming always looks the same.'],['zoomm',' as a monster','The same, while you play a monster.']].map(([k,n,h])=>sldCtl('Camera distance'+n,...ZOOM,.05,zoomOf(k),sv(v=>S[k]=v),x=>round(x*100)+'%',h))),
  segCtl('Units',[['imp','Feet and inches'],['met','Metric']],S.units=='met'?'met':'imp',sv(v=>{S.units=v;if(typeof menuSync=='function')menuSync()}),'Heights and distances: 5\'10" and 300 ft, or 1.78 m and 90 m.'),
  ...realRows(sv),/* 86f */
  segCtl('Torch and flashlight position',[['raised','Raised'],['side','Side'],['low','Low']],S.torch,sv(v=>{S.torch=v;TQ.lv=TQ.ot=null}),'How high you hold them. '+(DEV=='touch'?'Their button changes':'T, the mouse wheel or the D-pad change')+' it in a night.'),
  btnCtl('How to play','Show',()=>openHow(0),'What to do, and every control for the way you play.'));
  if(GW_BUILD){const v=btnCtl('Version '+GW_BUILD,'Get the newest',e=>updGet(e.currentTarget),'The game gets new versions by itself. This looks for one now.');v.querySelector('button').hidden=!updOnline();p.append(v)}p.append(...resetRows())/* 94o */}
 if(setTab=='graphics'){const o=gfxCur(),pr=gfxPre();
  /* the preset, across the whole list, with what it is for under its name */
  const q=segCtl('Quality',[...GFXP,...(pr=='custom'?[['custom','Custom']]:[])],pr,v=>gfxSet(v),'Pick a preset, or change any option below.');q.classList.add('wide');q.firstChild.append(el('small',null,GFXP_HINT[pr]||''));p.append(q);
  if(gfxPending()){const r=btnCtl('Some changes need a restart','Restart now',gfxRestart,'Detail, shadow detail and smooth edges are built when the game loads. A night in progress carries on after the restart.');r.classList.add('warn');p.append(r)}
  for(const[k,n,h,opts]of GFXO){if(GFXH[k])p.append(setHead(GFXH[k]));p.append(opts===GFX_ON?togCtl(n,o[k],v=>gfxOpt(k,v),h):segCtl(n,opts,o[k],v=>gfxOpt(k,v),h))}const fz=frozeLine();if(fz)p.append(setNote(fz))}
 if(setTab=='display'){p.append(
  sldCtl('Brightness',.6,1.8,.05,S.bright||1,sv(v=>S.bright=v),x=>(x>=1?'+':'')+round((x-1)*100)+'%','The night should be dark, but you should still make out the ground and the trees without a light.'),
  togCtl('Full screen when playing',S.full,v=>{S.full=v;saveAll();fsFail=0;goFull(v)},['The game fills the screen while you play. Menus stay the way you hold your device.','The game stays inside the browser while you play.']),
  /* names over people (52u); everybody wears theirs on a tag anyway */realOver(segCtl('Names above heads',[['close','When close'],['look','When you look'],['always','Always'],['off','Off']],headsVal(),sv(v=>S.heads=v),'Only over somebody you can see, never over somebody hiding. The monster never sees names. Everybody wears a name tag too.')),
  ...(TOUCH0?[togCtl('Turn my screen for me',S.turn===true,v=>scrSet(v),[scrCanLock()?'While you play, your screen goes the way you picked and stays there.':'This phone does not let a page turn its screen: it turns when you turn it.','Your screen stays the way you hold it, upright or sideways. The game never turns it.']),
   ...(S.turn===true?[segCtl('Turn it',[['land','Sideways'],['port','Upright']],scrLike(),v=>scrSet(true,v))]:[])]:[]))}
 if(setTab=='sound'){p.append(
  ...mixRows(),/* 80c-sound-mix.js */
  togCtl('Mono sound',!!S.mono,sv(v=>{S.mono=v;accApply()}),['Both ears hear everything. For one earbud, or hearing on one side.','You hear which side a sound comes from.']),
  setNote('The game goes quiet when you switch to another app or lock your phone.'))}
 if(setTab=='access'){p.append(
  setHead('Reading and hearing'),
  segCtl('Text size',[[1,'Normal'],[2,'Large']],S.txt==2?2:1,sv(v=>{S.txt=v;accApply()}),'Bigger words in the menus and on screen.'),
  togCtl('See where sounds come from',!!S.hear,sv(v=>S.hear=v),['A soft arc shows the side a noise of the monster came from.','Nothing on your screen shows where a noise came from.'])/* 88-hear-cue.js */,
  setHead('Motion and light'),
  sldCtl('Camera shake',0,1,.1,S.shake,sv(v=>S.shake=v),null,'How much the camera shakes and sways when you run, fall or get hit. Lower it if it makes you dizzy.'),
  togCtl('Less motion',!!S.calm,sv(v=>{S.calm=v;accApply()}),['Screens and buttons change at once, without sliding or fading. Lightning is soft, too.','Screens and buttons slide and fade.']),
  togCtl('Soft lightning',!!S.softl,sv(v=>{S.softl=v}),['Lightning in a storm is a slow, dim glow, never a flash.',S.calm?'Lightning is soft already, with Less motion.':'Lightning in a storm flashes brightly.']),
  ...(ageMinor()?[]:[setHead('Words and blood'),togCtl('Family friendly',S.ff!==false,sv(v=>{S.ff=v;npSay()}),['Rude words in names, game names and chat are hidden.','Rude words in names, game names and chat are not hidden.'])/* 71-filter.js */,
   togCtl('Less blood and gore',!!S.less,sv(v=>S.less=v),['Less blood on people and on the ground, and no bone.','Blood and wounds show in full.'])/* 80b-age.js */]))}
 if(setTab=='controls'){const dev=devShown(),c=/^(touch|kb|pad)$/.test(ctlTab)?ctlTab:dev;
  /* what you play with, then each way of playing with its own setup */
  p.append(ctypeRow());
  const sb=el('div','stabs');sb.setAttribute('role','tablist');sb.setAttribute('aria-label','Controls');for(const[v,n]of CTYPES.slice(1)){const b=el('button',null,v=='kb'?null:n);if(v=='kb'){const w=el('span',null,'Keyboard');w.append(el('span','kbm',' and mouse'));b.append(w)}/* (no room for it on an upright phone) */b.setAttribute('role','tab');b.setAttribute('aria-selected',c==v);if(v==dev)b.append(el('i','now'));b.onclick=()=>{ctlTab=v;bindStop();drawSet()};sb.append(b)}p.append(sb);
  if(c=='touch')drawTouchSet(p,sv);/* 86c-touch-layout.js */
  else(c=='kb'?drawKb:drawPad)(p)}/* 81-binds */
 if(setTab=='account')drawAccount(p);
 if(setTab=='voice')drawVoiceSet(p);/* 96f-chat-panel.js */
 if(setTab=='notify')drawNotify(p);
 /* what each option does, under its name (last: the rows of Account, Voice and Notifications are only there now) */
 for(const r of p.querySelectorAll('.sr[data-hint]')){const l=r.querySelector('.srl');if(l&&!l.querySelector('small'))l.append(el('small',null,r.dataset.hint))}
 $('shint').textContent=SETHINT[setTab]||'';
 if(fi>=0){p.scrollTop=st;const nl=[...p.querySelectorAll('button,input')],n=nl[min(fi,nl.length-1)];n&&n.focus({preventScroll:true})}}

/* --- controllers --- */
/* the controller in use: with several there (a wheel, a pad left on, a second one for a friend), the one last touched */
let padIx=-1;
const padOf=()=>{try{const L=[...navigator.getGamepads()].filter(g=>g&&g.connected&&g.buttons.length>9);if(L.length>1)for(const g of L)if(g.buttons.some(b=>b.pressed)||g.axes.slice(0,4).some(v=>abs(v)>.7&&abs(v)<=1)){if(g.index!=padIx&&!(L.find(q=>q.index==padIx)?.buttons.some(b=>b.pressed)))padIx=g.index}return L.find(g=>g.index==padIx)||L[0]||null}catch(e){return null}};
const padSwap=()=>!!(ctlOf('swap','pad')??(PLY[S.ply]||PLY.std)[1].swap);   // which stick walks. The buttons: 81-binds
/* a controller input ('b0', 'a4+', or a button's number) in the words printed on that controller */
const padName=t=>{if(t==null||t==='')return'Not set';if(typeof t=='number')t='b'+t;const g=padOf(),id=g?g.id:'',ps=/054c|dualsense|dualshock|playstation/i.test(id),nx=/057e|nintendo|joy-con/i.test(id),a=/^a(\d+)([+-])$/.exec(t);
 if(a){const i=+a[1],u=a[2]=='+';return i<4?(i<2?'Left':'Right')+' stick '+(i%2?u?'down':'up':u?'right':'left'):'Stick '+(i+1)+(u?' +':' -')}
 const i=+t.slice(1);return(ps?['Cross','Circle','Square','Triangle','L1','R1','L2','R2','Share','Options','L3','R3']:nx?['B','A','Y','X','L','R','ZL','ZR','Minus','Plus','Press left stick','Press right stick']:['A','B','X','Y','LB','RB','LT','RT','View','Menu','Press left stick','Press right stick'])[i]||['D-pad up','D-pad down','D-pad left','D-pad right','Home'][i-12]||'Button '+(i+1)};
/* which of them is in use, and the choice between them: 80d-control-type */

