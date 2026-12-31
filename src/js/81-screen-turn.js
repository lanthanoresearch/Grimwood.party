/* ===== Full screen, and which way up the game is =====
   (owner: "if I rotate my screen and I want to play sideways, it remembers and it lets me stay sideways. It doesn't
   switch me back and forth"; msg 59: menus stay the way you hold the device; msg 123: whatever way it is held is the way
   it goes into the game, unless Settings says otherwise)
   - The game keeps ONE thing in mind: the way the player last turned the phone themselves (TRN.want, kept on this device).
     A turn the page or the browser made (full screen left, a lock let go) is never taken for one.
   - Sideways, the screen is held sideways from the start of the night until the player is out of the game's lobby again:
     the sunset, dying, the results, the lobby and the next night never turn it. Held upright it is left alone (the phone
     itself turns it when the player does).
   - While the screen is held sideways the page is not told that the phone was turned upright. The phone's own tilt says
     so: a real turn, from steadily sideways to steadily upright. Where the phone is set to never turn by itself, a small
     button offers it instead, so lying on your side changes nothing.
   - Android holds the screen only in full screen (or as an installed app); an iPhone never does, and there the phone turns
     the page by itself, so there is nothing to do. A hold that is refused is tried again only on a tap, a few times. */
const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const fsCan=()=>{const d=document.documentElement;return!!(d.requestFullscreen||d.webkitRequestFullscreen)&&document.fullscreenEnabled!==false};let fsFail=0;
const TRN = {want: null, lock: null, at: -1e9, fail: 0, last: null, turns: null, tilt: null, tk: null, tt: 0, check: 0, askAt: 0, pre: null, out: 0, chip: null, chipT: 0, chipNo: 0, listen: 0, relock: 0};
{const w=store.get('ori',null),a=store.get('oriT',null);TRN.want=w=='land'||w=='port'?w:null;TRN.turns=a===1||a===0?a:null}
const scrNow=()=>performance.now();
const scrCanLock=()=>!!(TOUCH0&&window.screen&&screen.orientation&&screen.orientation.lock);
/* installed on the home screen, Android holds the screen without full screen */
const scrApp=()=>{try{return matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: standalone)').matches}catch(e){return false}};
/* which way up the page is: the screen's own word first (a phone's keyboard makes an upright page wider than it is high) */
function scrWay(){const o=window.screen&&screen.orientation&&screen.orientation.type;if(o)return/^land/.test(o)?'land':'port';
 if(typeof window.orientation=='number')return abs(window.orientation)==90?'land':'port';return innerWidth>innerHeight?'land':'port'}
/* a night, or (once one was played) the game's results and lobby after it */
const playNow=()=>typeof G!='undefined'&&!!G.setup&&G.phase!='menu';
const scrRoom=()=>playNow()||['lobby','wait','line'].some(i=>!$(i).hidden);
/* the way it should be held now: 'landscape', 'portrait', or null (leave it to the phone) */
const scrWant=()=>S.ori=='land'?'landscape':S.ori=='port'?'portrait':TRN.want=='land'?'landscape':null;
function scrPick(w){if(TRN.want==w)return;TRN.want=w;store.set('ori',w)}
function scrLearn(v){if(TRN.turns===v)return;TRN.turns=v;store.set('oriT',v)}
function scrHold(){const w=scrWant();if(!scrCanLock())return;
 if(!w){scrFree();return}
 if(TRN.lock==w||TRN.fail>3||!fsOn()&&!scrApp())return;
 const was=TRN.lock;TRN.lock=w;TRN.at=scrNow();
 try{const p=screen.orientation.lock(w);p&&p.then&&p.then(()=>{TRN.fail=0;TRN.at=scrNow()},()=>{if(TRN.lock==w)TRN.lock=was&&was!=w?was:null;TRN.fail++})}catch(x){TRN.lock=null;TRN.fail++}}
function scrFree(){if(!TRN.lock)return;TRN.lock=null;TRN.at=scrNow();try{screen.orientation.unlock()}catch(x){}}
function fsLeave(){if(fsOn())try{const p=(document.exitFullscreen||document.webkitExitFullscreen).call(document);p&&p.catch&&p.catch(()=>{})}catch(e){}}
/* into a night: the way the phone is held goes in with it. Held upright, a player who last played sideways goes sideways */
function scrEnter(){if(!TOUCH0)return;const w=scrWay();
 /* sideways with nothing holding it: this phone turns pages by itself */if(w=='land'&&!TRN.lock)scrLearn(1);
 if(S.ori=='auto'&&TRN.want!='land')scrPick(w);
 notePre();TRN.going=1;if(!window.__T||window.__scr){if(navigator.userActivation&&navigator.userActivation.isActive)keepFull(null,1);else if(fsOn()||scrApp())scrHold()}TRN.going=0}
/* remember how the player had the device before the game took over; out of the game again, put it back */
function notePre(){if(!TRN.pre)TRN.pre={fs:fsOn()};TRN.out=0}
function restorePre(){if(!TRN.pre)return;const pre=TRN.pre;TRN.pre=null;scrChip(null);scrFree();if(!pre.fs)fsLeave()}
/* when the switch is on, every tap or click in a night tries to get back to full screen; when it is off, the game never asks */
function keepFull(e,force){if(window.__T&&!window.__scr||capt||e&&e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 /* (paused, the browser's own bar may be wanted: only the way back into the night takes full screen) */
 /* (nor on the results: the page would change its size under the finger, and that press would be lost; the next night asks again) */
 if(!force&&!TRN.going&&playNow()&&G.phase=='res'&&!fsOn())return;
 if(!playNow()&&!TRN.going||paused&&!force&&!(e&&e.target&&e.target.closest&&e.target.closest('#bRes')))return;notePre();
 if(fsOn()){scrHold();return}
 if(scrApp())scrHold();
 if(!S.full||!fsCan()||fsFail>3)return;
 const d=document.documentElement;TRN.at=scrNow();try{const p=(d.requestFullscreen||d.webkitRequestFullscreen).call(d,{navigationUI:'hide'});p&&p.then&&p.then(()=>{fsFail=0;scrHold()}).catch(()=>fsFail++)}catch(x){fsFail++}}
document.addEventListener('fullscreenchange',()=>{TRN.at=scrNow();if(!fsOn()){TRN.lock=null}else TRN.fail=0});
addEventListener('click',keepFull,true);addEventListener('touchend',keepFull,{capture:true,passive:true});
function goFull(v){if(v){if(!fsCan()){toast('This browser has no full screen. On an iPhone, use Share, then Add to Home Screen.',5);return}if(playNow())keepFull(null,1)}else fsLeave()}
/* the setting was changed */
function scrSet(v){S.ori=v;saveAll();TRN.fail=0;if(v!='auto')scrChip(null);if(TRN.pre){if(playNow())keepFull(null,1);else scrHold()}}

/* the page turned. By the player, unless the game or the browser just did something that turns it */
function scrTurned(){if(!TOUCH0)return;const w=scrWay();if(w==TRN.last)return;TRN.last=w;
 if(TRN.lock){/* held, and turned all the same (coming back from another app): held again, but never in a circle */
  if(w!=(TRN.lock=='landscape'?'land':'port')&&scrNow()-TRN.at>800&&TRN.relock<3){TRN.relock++;TRN.lock=null;scrHold()}return}
 if(scrNow()-TRN.at<2500)return;
 scrLearn(1);scrPick(w);scrChip(null);if(TRN.pre)scrHold()}
TRN.last=scrWay();
if(window.screen&&screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',scrTurned);
addEventListener('orientationchange',()=>setTimeout(scrTurned,60));addEventListener('resize',()=>setTimeout(scrTurned,60));
addEventListener('visibilitychange',()=>{if(document.hidden)return;TRN.at=scrNow();TRN.tk=null;TRN.relock=0;if(TRN.pre&&fsOn()&&TRN.lock){TRN.lock=null;scrHold()}});

/* the tilt of the phone itself (Android gives it without asking). TRN.tilt: 'land' or 'port' once it has been held so,
   clearly, for a second; lying flat or in between changes nothing */
function scrTilt(e){const g=e.accelerationIncludingGravity;if(!g||g.x==null||g.y==null)return;
 let x=abs(g.x),y=abs(g.y);const o=screen.orientation;/* a tablet whose own upright is wide */if(o&&/^land/.test(o.type)==(o.angle%180==0))[x,y]=[y,x];
 const k=x>6.8&&x>2.2*y?'land':y>6.8&&y>2.2*x?'port':null,n=scrNow();
 if(k!=TRN.tk){TRN.tk=k;TRN.tt=n;return}
 if(!k||n-TRN.tt<1100||k==TRN.tilt)return;
 const was=TRN.tilt;TRN.tilt=k;scrTilted(k,was)}
function scrTilted(k,was){if(!TRN.pre)return;
 if(S.ori!='auto')return;
 if(k=='port'&&was=='land'&&TRN.lock=='landscape'){
  /* turned upright. In the lobby the phone has its way; in a night too, where it turns pages by itself (checked: a page that
     then stays sideways means it does not, and nothing has changed) */
  if(TRN.turns===1){scrFree();TRN.check=scrNow()+1600}else if(!playNow())scrFree();else scrChip('port')}
 else if(k=='land'&&!TRN.lock&&scrWay()=='port'&&playNow())TRN.askAt=scrNow()+900;
 else if(k=='land'&&TRN.chip&&!TRN.chip.hidden)scrChip(null)}
function scrTick(){
 if(playNow()){if(TOUCH0)notePre()}else if(TRN.pre){if(scrRoom())TRN.out=0;else if(!TRN.out)TRN.out=scrNow();else if(scrNow()-TRN.out>1200)restorePre()}
 const L=!!TRN.pre&&scrCanLock();if(L!=!!TRN.listen){TRN.listen=L;TRN.tk=TRN.tilt=null;TRN.askAt=0;(L?addEventListener:removeEventListener)('devicemotion',scrTilt)}
 const n=scrNow();
 if(TRN.check&&n>TRN.check){TRN.check=0;if(!TRN.lock&&TRN.pre){if(scrWay()=='land'){scrLearn(0);scrHold();if(playNow())scrChip('port')}else{TRN.last='port';scrPick('port')}}}
 /* the phone itself has the page sideways in a night: it stays so */
 if(playNow()&&!TRN.lock&&!TRN.check&&TRN.pre&&S.ori=='auto'&&n-TRN.at>2600&&scrWay()=='land'){TRN.last='land';scrLearn(1);scrPick('land');if(fsOn()||scrApp())scrHold()}
 /* held sideways, and the page stayed upright: this phone does not turn pages by itself */
 if(TRN.askAt&&n>TRN.askAt){TRN.askAt=0;if(TRN.tilt=='land'&&scrWay()=='port'&&!TRN.lock){scrLearn(0);if(playNow()&&!paused)scrChip('land')}}
 if(TRN.chip&&!TRN.chip.hidden&&(n>TRN.chipT||!playNow()||paused||!TOUCH))scrChip(null)}
setInterval(scrTick,250);
/* 'Turn the game sideways': a button for a few seconds, only where the phone does not turn it. Two times a night at most */
function scrChip(w){let c=TRN.chip;if(!w){if(c)c.hidden=true;return}
 if(w=='land'&&scrWant()=='portrait'||TRN.chipG!==G.setup&&(TRN.chipG=G.setup,TRN.chipNo=0)||TRN.chipNo++>1)return;
 if(!c){c=TRN.chip=el('button');c.id='turnB';document.body.append(c);c.addEventListener('click',()=>{const v=c.dataset.w;scrChip(null);TRN.fail=0;scrPick(v);if(v=='land')keepFull(null,1);else{scrFree();TRN.tilt='port'}})}
 c.dataset.w=w;c.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg><span>'+(w=='land'?'Turn the game sideways':'Turn the game upright')+'</span>';c.classList.toggle('up',w=='port');c.hidden=false;TRN.chipT=scrNow()+7000}
/* where the page cannot turn itself: said once on a device, or whenever Settings asks for sideways */
function rotHint(){if(!TOUCH||scrWay()=='land'||S.ori=='port'||scrCanLock()&&S.full&&fsCan())return;if(S.ori!='land'&&(TRN.want=='port'&&store.get('oriS',0)))return;store.set('oriS',1);const r=$('rot');r.hidden=false;r.style.opacity=1;setTimeout(()=>r.style.opacity=0,3000);setTimeout(()=>r.hidden=true,3700)}
