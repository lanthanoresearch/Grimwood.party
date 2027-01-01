/* ===== Full screen, and which way up the game is =====
   (owner message 487: "It should keep your screen the orientation you have it ... It doesn't switch your screen unless you turn on the toggle and tell it
   you want it to switch you into one or another orientation")
   - As the game comes it never turns the screen and never holds it: the page is the way the phone has it, upright or sideways, in the menus and in a night,
     and turns only when the player turns the phone. Nothing is remembered and nothing is offered.
   - Settings, Display, "Turn my screen for me" (S.turn), with the way they like best (S.ori 'land' or 'port'): then a night is held that way, from its start
     until the player is out of the game's lobby again.
   - Android holds the screen only in full screen (or as an installed app); an iPhone never does: there the phone turns the page. A hold that is refused is
     tried again only on a tap, a few times. */
const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const fsCan=()=>{const d=document.documentElement;return!!(d.requestFullscreen||d.webkitRequestFullscreen)&&document.fullscreenEnabled!==false};let fsFail=0;
const TRN = {lock: null, at: -1e9, fail: 0, pre: null, out: 0, relock: 0};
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
/* the way the player asked for, or null: the phone's own affair */
const scrLike=()=>S.ori=='port'?'port':'land',scrWant=()=>S.turn!==true?null:scrLike()=='port'?'portrait':'landscape';
function scrHold(){const w=scrWant();if(!scrCanLock())return;
 if(!w){scrFree();return}
 if(TRN.lock==w||TRN.fail>3||!fsOn()&&!scrApp())return;
 const was=TRN.lock;TRN.lock=w;TRN.at=scrNow();
 try{const p=screen.orientation.lock(w);p&&p.then&&p.then(()=>{TRN.fail=0;TRN.at=scrNow()},()=>{if(TRN.lock==w)TRN.lock=was&&was!=w?was:null;TRN.fail++})}catch(x){TRN.lock=null;TRN.fail++}}
function scrFree(){if(!TRN.lock)return;TRN.lock=null;TRN.at=scrNow();try{screen.orientation.unlock()}catch(x){}}
function fsLeave(){if(fsOn())try{const p=(document.exitFullscreen||document.webkitExitFullscreen).call(document);p&&p.catch&&p.catch(()=>{})}catch(e){}}
/* into a night */
function scrEnter(){if(!TOUCH0)return;
 notePre();TRN.going=1;if(!window.__T||window.__scr){if(navigator.userActivation&&navigator.userActivation.isActive)keepFull(null,1);else if(fsOn()||scrApp())scrHold()}TRN.going=0}
/* remember how the player had the device before the game took over; out of the game again, put it back */
function notePre(){if(!TRN.pre)TRN.pre={fs:fsOn()};TRN.out=0}
function restorePre(){if(!TRN.pre)return;const pre=TRN.pre;TRN.pre=null;scrFree();if(!pre.fs)fsLeave()}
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
/* the settings were changed: the switch, and the way they like best */
function scrSet(on,way){S.turn=on===true;if(way)S.ori=way;saveAll();TRN.fail=0;if(TRN.pre){if(S.turn&&playNow())keepFull(null,1);else scrHold()}}
/* held, and turned all the same (coming back from another app): held again, but never in a circle */
function scrTurned(){if(!TOUCH0||!TRN.lock||scrWay()==(TRN.lock=='landscape'?'land':'port')||scrNow()-TRN.at<800||TRN.relock>2)return;TRN.relock++;TRN.lock=null;scrHold()}
if(window.screen&&screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',scrTurned);
addEventListener('orientationchange',()=>setTimeout(scrTurned,60));addEventListener('resize',()=>setTimeout(scrTurned,60));
addEventListener('visibilitychange',()=>{if(document.hidden)return;TRN.at=scrNow();TRN.relock=0;if(TRN.pre&&fsOn()&&TRN.lock){TRN.lock=null;scrHold()}});
setInterval(()=>{if(playNow()){if(TOUCH0)notePre()}else if(TRN.pre){if(scrRoom())TRN.out=0;else if(!TRN.out)TRN.out=scrNow();else if(scrNow()-TRN.out>1200)restorePre()}},250);
/* where the page cannot turn itself: said only to whoever asked for a game that is held sideways */
function rotHint(){if(!TOUCH||S.turn!==true||scrLike()!='land'||scrWay()=='land'||scrCanLock()&&S.full&&fsCan())return;const r=$('rot');r.hidden=false;r.style.opacity=1;setTimeout(()=>r.style.opacity=0,3000);setTimeout(()=>r.hidden=true,3700)}
/* (what was kept on this device about how the phone was held last) */
for(const k of['ori','oriT','oriS'])store.del(k);
