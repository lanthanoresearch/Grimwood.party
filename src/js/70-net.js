SND.sting=['sting',.5,1,1];

/* ===== Networking =====
   Works offline. Windows of the same browser find each other with BroadcastChannel (for testing).
   Online: server/server.js serves this page, passes messages between players and keeps accounts.
   It fills in the <meta name="grimwood-server"> tag with "auto". If the page is hosted somewhere else,
   put the address of your server in that tag: wss://your-server.example/ws */
const NET_SERVER=(()=>{const m=document.querySelector('meta[name=grimwood-server]'),v=m?m.content.trim():'';const same=()=>(location.protocol=='https:'?'wss://':'ws://')+location.host+'/ws';return v=='auto'||!v&&/(^|\.)grimwood\.party$/.test(location.hostname)?same():/^wss?:\/\//.test(v)?v:''})();
const rid=n=>{const a=new Uint8Array(n);try{crypto.getRandomValues(a)}catch(e){for(let i=0;i<n;i++)a[i]=random()*256}return[...a].map(v=>'abcdefghijkmnpqrstuvwxyz23456789'[v%32]||'x').join('')};
const Net={id:rid(9),tr:null,kind:'offline',on:{},room:null,
 send(t,d={}){if(this.tr)try{this.tr({...d,t,from:this.id,code:d.code||this.room})}catch(e){}},
 rx(m){if(!m||typeof m!='object'||typeof m.t!='string'||m.from==this.id||m.to&&m.to!=this.id)return;
  /* the server's own answers (list, peek, pong, an instant 'no', who is online) are not tied to the room we are in */
  if(m.from=='server'||m.t=='acct'||m.t=='dup'||m.t=='who'){const f=this.on[m.t];f&&f(m);return}const f=this.on[m.t];if(f&&m.code==this.room)f(m)},
 /* round trip to the server in ms (Net.rtt), measured now and then */
 ping(){if(this.kind=='online')this.send('ping',{c:performance.now()})},
 init(){const ws=()=>{let s;try{s=new WebSocket(NET_SERVER)}catch(e){setTimeout(ws,5000);return}this.sock=s;this.rxAt=this.atO=Date.now();s.onopen=()=>{this.rxAt=Date.now();this.nf=0;this.kind='online';this.tr=m=>s.readyState==1&&s.send(JSON.stringify(m));netUI();this.up&&this.up()};s.onmessage=e=>{this.rxAt=Date.now();try{this.rx(JSON.parse(e.data))}catch(x){console.error(x)}};s.onclose=()=>{if(this.sock!==s)return;this.sock=null;const was=this.kind=='online';this.tr=null;this.kind='offline';this.tried=1;this.who=null;netUI();if(was&&this.down)this.down();setTimeout(ws,was?1200:5000)}};
  /* a link that is not there any more without saying so (a phone that changed masts or networks): the server speaks at
     least every 4 s ('who'), so an open connection silent for 20 s is closed here and opened again, instead of the page
     waiting for the system to notice (minutes). One that is still opening is given time, more each try (20 s, 40 s,
     then a minute: a slow phone on a weak signal must get there in the end, not be cut off again and again). A page
     that was frozen or busy for seconds (in the background, building the woods) starts counting afresh. */
  let wd=Date.now();setInterval(()=>{const now=Date.now(),s=this.sock;if(now-wd>6000){this.rxAt=now;this.atO=now}wd=now;if(!s)return;
   const open=s.readyState==1,late=open?this.kind=='online'&&now-this.rxAt>20000:s.readyState==0&&now-this.atO>min(60000,20000*2**(this.nf||0));
   if(late){if(!open)this.nf=(this.nf||0)+1;this.rxAt=this.atO=now;const f=s.onclose;s.onopen=s.onmessage=null;try{s.close()}catch(e){}if(this.sock===s)f()}},2000);
  if(NET_SERVER){ws();return}try{const b=new BroadcastChannel('grimwood-v2');b.onmessage=e=>this.rx(e.data);this.tr=m=>b.postMessage(JSON.parse(JSON.stringify(m)));this.kind='tabs'}catch(e){}}};
const codeSeed=c=>{let h=2166136261;for(const x of String(c))h=Math.imul(h^x.charCodeAt(0),16777619);return h>>>0};
/* four characters, no look-alikes (0/O, 1/I/L) */
const newCode=()=>Array.from({length:4},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[floor(random()*31)]).join('');
const r2=v=>round(v*100)/100,v2=a=>a.map(r2);
const packAct=e=>{const a=e.act;return a?{k:a.k,t:r2(a.t),len:a.len,w:a.w,y:a.y&&r2(a.y),p:a.p&&v2(a.p)}:0},packUse=e=>{const u=e.use;return u?{k:u.k,t:r2(u.t),len:u.len,limb:u.limb,h:u.h}:0};
function packEnt(e){const o={i:e.id,p:v2(e.pos),v:v2(e.vel),y:r2(e.yaw),l:r2(e.look),q:r2(e.pitch),s:e.state,st:r2(e.st),g:e.ground?1:0,a:e.anim&&{...e.anim,t:r2(e.anim.t)},f:r2(e.life),go:r2(e.gore||0),tl:itWire(e.tool),kst:e.kst,rt:r2(e.roarT||0),bm:r2(e.bmp||0),bs:e.bms,sm:r2(e.stum||0),sn:e.stun?1:0,pn:e.prone?1:0,se:e.seat,aw:e.away?e.afk?2:1:0,tm:packTeam(e),fk:e.fallK&&v2(e.fallK),wa:packWater(e)};if(e.mon)Object.assign(o,{m:1,tn:e.tn,tr:e.tr,kv:e.kv,vic:e.vic,kp:e.kp,ft:e.fatal,sg:e.stag,bl:r2(e.blood),pw:e.pow,ey:r2(e.eye),sl:r2(e.slow),cl:e.climb,cp:e.cp,ch:e.charge,jw:e.jaw,ca:e.carry,tree:e.tree,ta:e.ta,mb:e.bal>.02?[r2(e.bal),r2(e.balA||0)]:0,ml:r2(e.land||0),tx:e.tax!=null?r2(e.tax):null,hw:e.how=='left'?e.how:undefined/* its player left: the soft fall, on every page (41-ragdoll) */});else Object.assign(o,{lt:itWire(e.lt),nv:itWire(e.nvg),hm:itWire(e.helm),lb:e.limb,kl:e.killer,hw:e.how,bk:e.brk,es:r2(e.esc||0),sk:r2(e.sk||0),tr:r2(e.thr||0),by:e.by,w:e.wound,en:r2(e.en),c:e.crouch?1:0,d:e.deadDir,dz:r2(e.dz),hl:e.headless,to:e.torn,b:e.belt,sv:e.sleeve,pk:e.pk,bs:itWire(e.back),u:packUse(e),ac:packAct(e),up:e.useP&&v2(e.useP),am:e.aim?1:0,ti:e.tired?1:0,how:e.how,da:e.deadAt,fl:r2(e.fl||0),ln:r2(e.land||0),gu:r2(e.getup||0),jp:r2(e.jp||0),ds:r2(e.dis||0),gd:packDown(e),ba:e.bal>.02?[r2(e.bal),r2(e.balA||0)]:0,ak:e.ask?[e.ask.by,e.ask.k,r2(e.ask.t)]:0,as:e.asking||0,th:e.th,oe:e.offEdge?1:0,bb:e.brb?[e.brb.ph,r2(e.brb.t),...v2(e.brb.g),...v2(e.brb.dir)]:0});return o}
function unpack(o,full){const e=G.ents.find(x=>x.id==o.i);if(!e)return;e.np=o.p;e.vel=o.v;if(full||dist(e.pos,o.p)>5)e.pos=[...o.p];e.ny=o.y;if(full)e.yaw=o.y;if(full||e!==G.me||e.look==null||o.aw){e.look=o.l;e.pitch=o.q}e.state=o.s;e.st=o.st;e.ground=!!o.g;e.anim=o.a;e.life=o.f;e.gore=o.go;e.tool=o.tl;e.kst=o.kst;e.roarT=o.rt;e.bmp=o.bm;e.bms=o.bs;e.stum=o.sm;e.prone=!!o.pn;e.seat=o.se;e.away=!!o.aw;e.afk=o.aw==2?1:0;unpackTeam(e,o.tm);e.fallK=o.fk;unpackWater(e,o.wa);if(e.mon)Object.assign(e,{tn:o.tn,tr:o.tr,kv:o.kv,vic:o.vic,kp:o.kp,fatal:o.ft,stag:o.sg,blood:o.bl,pow:o.pw,eye:o.ey,slow:o.sl,climb:o.cl,cp:o.cp,charge:o.ch,jaw:o.jw,carry:o.ca,carryBig:o.ca=='boulder',tree:o.tree,ta:o.ta,bal:o.mb?o.mb[0]:0,balA:o.mb?o.mb[1]:e.balA,land:o.ml||0,tax:o.tx,how:o.hw});else{Object.assign(e,{lt:o.lt,nvg:o.nv,helm:o.hm,limb:o.lb,killer:o.kl,how:o.hw,brk:o.bk,esc:o.es,sk:o.sk,thr:o.tr,by:o.by,wound:o.w,en:o.en,crouch:!!o.c,deadDir:o.d,dz:o.dz,headless:o.hl,torn:o.to,belt:o.b,sleeve:o.sv,pk:o.pk,back:o.bs,use:o.u||null,act:o.ac||null,useP:o.up,aim:!!o.am,tired:!!o.ti,how:o.how,deadAt:o.da,fl:o.fl,land:o.ln,getup:o.gu,jp:o.jp,dis:o.ds});unpackGame(e,o);e.cut=e.limb.map(v=>v?0:1);refreshHold(e)}}
/* whole match in one object: for someone coming back, or the host reopening the page */
const fullState=()=>({t:r2(G.t),E:G.ents.map(e=>{const o=packEnt(e);if(e.state=='dead'){const b=bodyJoints(e,o.p);if(b)o.lj=b}return o}),GB:gibsPack(),D:[...G.chg].map(([i,v])=>[i,v&&itWire(v)]),R:[...GONE],B:G.blood.slice(-110).map(b=>[...v2(b.p),r2(b.r)]),C:campsLit(),W:wilState(),M:typeof modeWire=='function'?modeWire():null,X:spansPack()/* what has become of the bridges (88-crossings) */});
function putItem(i,v){const x=G.items.findIndex(q=>q.id==i);if(x>=0)G.items.splice(x,1);if(v)G.items.push(v)}
function applyFull(f){G.t=f.t;f.E.forEach(o=>unpack(o,1));for(const[i,v]of f.D){putItem(i,v);G.chg.set(i,v)}for(const k of f.R){const[x,z]=k.split('_').map(v=>v/20);takeRock(x,z)}G.blood=f.B.map(b=>({p:[b[0],b[1],b[2]],r:b[3],k:1}));spansUnpack(f.X);campsApply(f.C);wilApply(f.W);modeApply(f.M);for(const e of G.ents){e.rig=new Rig(e.mon);e.frozen=0;/* a new rig is posed afresh */if(e.state=='dead')e.deadT=9}bodiesBack(f)}
/* the dead lie as they lay: built anew, a body would stand up and fall again (owner msg 178), and cut limbs would be gone */
function bodiesBack(f){for(const o of f.E){const e=G.ents.find(x=>x.id==o.i);if(e&&e.state=='dead'&&Array.isArray(o.lj)&&o.lj.length==RAGK.length*3)fenced('body laid',()=>{if(e.torn)e.tornG=1;bodyLay(e,o.p,o.lj)})}
 if(Array.isArray(f.GB))fenced('limbs laid',()=>{for(const a of f.GB){const e=G.ents.find(x=>x.id==a[0]);if(e&&!e.rig.k)e.rig.update(e,.033,surf)}keptThings({P:f.GB})})}

