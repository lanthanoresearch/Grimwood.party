/* ===== Updates: always run the newest game =====
   The page carries its build id (<meta name="gw-build">). On opening, on coming back to the tab, every few minutes,
   and whenever the server says so, the game compares it with version.json. A newer build installs at once from the
   menus (with a progress bar) or, during a night, when you leave its results (Play again alone too: the page starts anew
   and goes on with the next night by itself). Which build this is, and a button to get the newest: Settings, Game. If the server announces a restart ('maint'),
   everyone sees "The game is updating" with a time bar; if it takes longer, "The game is down for an update". */
const GW_BUILD=(document.querySelector('meta[name=gw-build]')||{}).content||'';
const GWUPD={busy:0,pending:null,told:0,down:null,el:null};
const updOnline=()=>/^https?:$/.test(location.protocol)&&!window.__T;
const updInMatch=()=>typeof G!='undefined'&&G.phase&&G.phase!='menu';
function updEl(){
 if(GWUPD.el)return GWUPD.el;
 const st=document.createElement('style');
 st.textContent=`#upd{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#121a18,#030504) #030504;color:#ece5d6;font:17px/1.4 var(--sans,system-ui);text-align:center;padding:24px;transition:opacity .4s}
#upd.banner{inset:auto 0 0 0;top:auto;background:linear-gradient(0deg,rgba(3,5,4,.92),rgba(3,5,4,0));padding:22px 20px calc(18px + var(--sb,0px));pointer-events:none}
#upd .lg{font:400 54px/.9 var(--serif,Georgia,serif);color:#ece5d6;-webkit-text-stroke:.04em #0d0907;paint-order:stroke fill;text-shadow:0 3px 30px #000}
#upd .lg em{display:block;font-style:normal;font-size:.62em;color:#e8692b;margin:.08em 0 0 .12em}
#upd.banner .lg{display:none}#upd h2{font:400 28px/1.15 var(--serif,Georgia,serif);margin:22px 0 6px}#upd.banner h2{font-size:21px;margin:0 0 4px}
#upd p{margin:0;color:#aca493}#upd .bar{width:min(340px,80vw);height:3px;margin:20px auto 0;background:rgba(236,229,214,.16);border-radius:2px;overflow:hidden}
#upd.banner .bar{margin-top:10px}#upd .bar i{display:block;height:100%;width:0;background:#e8692b;transition:width .25s linear}`;
 document.head.append(st);
 const d=document.createElement('div');d.id='upd';d.hidden=true;d.setAttribute('role','status');
 d.innerHTML='<div><div class="lg">Grimwood<em>Party</em></div><h2></h2><p></p><div class="bar"><i></i></div></div>';
 document.body.append(d);return GWUPD.el=d;
}
function updShow(title,text,frac,banner){const d=updEl();d.hidden=false;d.classList.toggle('banner',!!banner);d.querySelector('h2').textContent=title;d.querySelector('p').textContent=text;updBar(frac)}
function updBar(f){const d=updEl();d.querySelector('.bar').hidden=f==null;if(f!=null)d.querySelector('.bar i').style.width=(clamp(f)*100).toFixed(1)+'%'}
function updHide(){if(GWUPD.el)GWUPD.el.hidden=true}
async function updCheck(){
 if(!updOnline()||GWUPD.busy)return;
 try{const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=await r.json();if(v.build)updSaw(v.build)}catch(e){}
}
function updSaw(b){
 if(!b||!GW_BUILD||GW_BUILD.startsWith('__')||b==GW_BUILD)return;
 GWUPD.pending=b;
 if(updInMatch()){if(!GWUPD.told){GWUPD.told=1;try{toast(LB.solo?'A new version of the game is ready. It installs after this night.':'A new version of the game is ready. It installs when you are back in the lobby or the menu.')}catch(e){}}return}
 updInstall();
}
/* download the new page (showing real progress), refresh the service worker, then restart into it */
async function updInstall(){
 if(GWUPD.busy)return;GWUPD.busy=1;
 updShow('Updating the game','Getting the newest version. This only takes a moment.',.02);
 const est=document.documentElement.outerHTML.length||6e5;
 try{
  const r=await fetch('./?update='+Date.now(),{cache:'no-store'});
  if(!r.ok)throw 0;
  if(r.body&&r.body.getReader){const rd=r.body.getReader();let got=0;for(;;){const{done,value}=await rd.read();if(done)break;got+=value.length;updBar(.05+.8*min(1,got/est))}}
  else await r.text();
  updBar(.9);
  const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
  if(reg)await reg.update().catch(()=>{});
  updBar(1);
 }catch(e){}
 setTimeout(reloadIn,350);
}
/* alone, on Play again: the new version first, then the next night. (With others the host's next night would stand still for
   everyone, so there it waits for the lobby or the menu) */
{const p0=playAgain;playAgain=()=>{if(GWUPD.pending&&LB.host&&LB.solo&&!GWUPD.busy&&updOnline()){store.set('again',Date.now());updInstall();return}p0()};
 const at=+store.get('again',0)||0;if(at)store.del('again');
 if(at&&Date.now()-at<3*60e3){let n=0;const iv=setInterval(()=>{if(++n>600||G.phase!='menu'||LB.code||LB.joining||LB.in){clearInterval(iv);return}if(!$('load').hidden||$('menu').hidden||DLG.on)return;clearInterval(iv);hostGame(1);startNight()},200)}}
/* Settings, Game: which build this page is, and the newest one now (a night goes on where it was: reloadIn) */
async function updGet(b){
 if(GWUPD.busy)return;b.disabled=true;let v='';
 try{const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});v=r.ok&&(await r.json()).build||''}catch(e){}
 b.disabled=false;
 if(!v){toast('The game could not be reached. Try again in a moment.');return}
 if(v==GW_BUILD){toast('You have the newest version.');return}
 GWUPD.pending=v;if(updInMatch()&&!playing()){toast('The newest version installs when you leave the results.');return}
 updInstall();
}
/* the server is about to restart for an update */
function updMaint(eta){
 GWUPD.down={at:performance.now(),eta:max(5,+eta||30)};
 updTick();clearInterval(GWUPD.t);GWUPD.t=setInterval(updTick,250);
}
function updTick(){
 const D=GWUPD.down;if(!D){clearInterval(GWUPD.t);return}
 const s=(performance.now()-D.at)/1000,left=D.eta-s,banner=updInMatch();
 if(left>-25)updShow('The game is updating',left>1?'Back in about '+ceil(left)+(ceil(left)==1?' second.':' seconds.'):'Almost there.',s/D.eta,banner);
 else updShow('The game is down for an update','It will be back shortly. This page will reconnect by itself.',null,banner);
}
function updBack(){if(!GWUPD.down)return;GWUPD.down=null;clearInterval(GWUPD.t);if(!GWUPD.busy)updHide();updCheck()}
/* listen to the server: 'ver' (the current build) and 'maint' (a restart is coming) */
{const rx0=Net.rx;Net.rx=function(m){if(m&&m.from=='server'&&(m.t=='ver'||m.t=='maint')){if(m.t=='ver'){updBack();updSaw(m.build)}else updMaint(m.eta);return}return rx0.call(this,m)};
 const up0=Net.up;Net.up=function(){updBack();return up0&&up0.apply(this,arguments)}}
if(updOnline()){
 updCheck();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updCheck()});
 setInterval(updCheck,4*60e3);
 setInterval(()=>{if(GWUPD.pending&&!updInMatch()&&!GWUPD.busy)updInstall()},3000);
}
