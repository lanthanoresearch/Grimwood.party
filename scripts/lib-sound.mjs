// Sound measured without a speaker and without waiting: the game's own sound code (60-audio, 96e, 96d) built on an
// OfflineAudioContext in a page of the built game, so half a minute of a night renders in seconds and comes out the same
// every time. Voices go through the real vPeer and vTick; only the network in between is left out.
// By default the real recordings are in it, as they are a few seconds after a page has opened; {rec: false}: only the lab's.
//   const S = await soundPage(dir); await S.run({dur, scene, voices: [...]}) -> loudness of the game and of the voices
// scripts/test-voice-loud.mjs and scripts/test-sound-sliders.mjs use it.
import {createRequire} from 'node:module'; import {dirname, join, resolve} from 'node:path'; import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto'; import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs'; import {tmpdir} from 'node:os';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ---- in the page (and in Node: speech() and loud() are plain code) ---- */
/* somebody talking: syllables of about a quarter second with their own vowel, hisses, words, a breath in each pause.
   db: the level over the words (RMS, dBFS). Returns {x, words: [[from, to]...], pauses: [[from, to]...]} in seconds */
export function speech(dur, db, f0 = 125, seed = 1, sr = 48000) {
  let a = seed >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
  const N = Math.round(dur * sr), x = new Float32Array(N), words = [], pauses = [], V = [[730, 1090, 2440], [530, 1840, 2480], [270, 2290, 3010], [570, 840, 2410], [300, 870, 2240], [640, 1190, 2390]], k = f0 > 170 ? 1.17 : 1;
  /* two poles ringing at f */
  const res = (f, bw) => { const r = Math.exp(-Math.PI * bw / sr), c = 2 * r * Math.cos(2 * Math.PI * f / sr), g = 1 - r; let y1 = 0, y2 = 0; return v => { const y = g * v + c * y1 - r * r * y2; y2 = y1; y1 = y; return y } };
  let t = .5, ph = 0;
  while (t < dur - 1) {
    const w0 = t, n = 5 + Math.floor(rnd() * 7);
    for (let s = 0; s < n && t < dur - .6; s++) {
      const len = .13 + rnd() * .13, lv = Math.pow(10, (rnd() * 8 - 4) / 20), F = V[Math.floor(rnd() * 6)], R = [res(F[0] * k, 90), res(F[1] * k, 110), res(F[2] * k, 170)], pitch = f0 * (1.12 - .2 * s / n) * (.95 + .1 * rnd()), i0 = Math.round(t * sr), m = Math.round(len * sr), hiss = rnd() < .35;
      let lp = 0, pz = 0;
      for (let i = 0; i < m && i0 + i < N; i++) {
        const u = i / m; ph += pitch / sr; let e = 0; if (ph >= 1) { ph -= 1; e = 1 } lp += (e * 30 - lp) * .12; const src = lp + (rnd() - .5) * .04;
        const env = Math.min(1, u * 9) * Math.min(1, (1 - u) * 6), y = (R[0](src) + .6 * R[1](src) + .35 * R[2](src)) * env;
        x[i0 + i] += y * lv;
        if (hiss && u < .4) { const z = rnd() - .5; x[i0 + i] += (z - pz) * .05 * Math.sin(Math.PI * u / .4) * lv; pz = z }
      }
      t += len + .02 + rnd() * .05 + (rnd() < .3 ? .09 : 0);
    }
    words.push([w0, t]); const p = .55 + rnd() * .9; pauses.push([t + .12, t + p - .05]);
    t += p;
  }
  let s = 0, c = 0; for (const [p, q] of words) for (let i = Math.round(p * sr); i < q * sr && i < N; i++) { s += x[i] * x[i]; c++ }
  const g = Math.pow(10, db / 20) / Math.sqrt(s / c); for (let i = 0; i < N; i++) x[i] *= g;
  /* the breath drawn in each pause, 24 dB under the words, and the microphone's own hiss */
  for (const [p, q] of pauses) { let y = 0; const A = Math.round(p * sr), B = Math.min(N, Math.round(q * sr)); for (let i = A; i < B; i++) { y += ((rnd() * 2 - 1) - y) * .35; x[i] += y * Math.pow(10, (db - 24) / 20) * 2.6 * Math.sin(Math.PI * (i - A) / (B - A)) } }
  const h = Math.pow(10, Math.max(db - 38, -78) / 20) * 1.7; for (let i = 0; i < N; i++) x[i] += (rnd() * 2 - 1) * h;
  return {x, words, pauses};
}
/* how loud it is for the ear (ITU-R BS.1770 K-weighting, ungated) over stretches of seconds: LUFS; and the highest sample */
export function kFilter(ch, sr) {
  const bi = (x, b0, b1, b2, a1, a2) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o } return y };
  const K1 = Math.tan(Math.PI * 1681.9744509555319 / sr), Q1 = .7071752369554193, Vh = Math.pow(10, 3.99984385397 / 20), Vb = Math.pow(Vh, .4996667741545416), a0 = 1 + K1 / Q1 + K1 * K1;
  const K2 = Math.tan(Math.PI * 38.13547087613982 / sr), Q2 = .5003270373253953, d0 = 1 + K2 / Q2 + K2 * K2;
  return ch.map(x => bi(bi(x, (Vh + Vb * K1 / Q1 + K1 * K1) / a0, 2 * (K1 * K1 - Vh) / a0, (Vh - Vb * K1 / Q1 + K1 * K1) / a0, 2 * (K1 * K1 - 1) / a0, (1 - K1 / Q1 + K1 * K1) / a0), 1, -2, 1, 2 * (K2 * K2 - 1) / d0, (1 - K2 / Q2 + K2 * K2) / d0));
}
export function loudIn(k, sr, spans) { let s = 0, n = 0; for (const [a, b] of spans) { const A = Math.max(0, Math.round(a * sr)), B = Math.min(k[0].length, Math.round(b * sr)); for (let i = A; i < B; i++) { for (const c of k) s += c[i] * c[i]; n++ } } return n ? Math.max(-120, -.691 + 10 * Math.log10(s / n + 1e-13)) : -120 }
export const peakOf = ch => { let m = 0; for (const c of ch) for (const v of c) m = Math.max(m, Math.abs(v)); return m };

/* the rig, evaluated in the game's scope */
const RIG = `(()=>{
  const SR=48000,real=window.AudioContext;
  vTick0=vTick;vTick=()=>{};
  /* the browser reads its model of a head when the first sound is placed with it and forgets it with the last: an offline
     rendering stops for good over that. So one is always there */
  const hc=new OfflineAudioContext(2,128,SR);window.__head=[hc,hc.createPanner()];window.__head[1].panningModel='HRTF';window.__head[1].connect(hc.destination);
  /* a connection that is always up and carries nothing */
  window.RTCPeerConnection=class{constructor(){this.connectionState='connected';this.signalingState='stable'}addTransceiver(){return{sender:{replaceTrack:async()=>{}}}}close(){}getStats(){return Promise.resolve(new Map())}setConfiguration(){}createOffer(){return new Promise(()=>{})}addTrack(){}addIceCandidate(){return Promise.resolve()}};
  /* o: {dur, sc: what the weather is forced to, torch, steps, snd: [[t, name, pos|null, vol, opts]], voices: [{db, d, f0, seed, vol, from}], vol, set: code run first,
     tick: code run at every step, trees, raw: give the samples back} */
  window.__snd=async o=>{
    const dur=o.dur||20,c=new OfflineAudioContext(4,Math.round(dur*SR),SR),mg=c.createChannelMerger(4);mg.connect(c.destination);
    c.destination.channelInterpretation='discrete';
    const sink=k=>{const g=c.createGain();g.channelCount=2;g.channelCountMode='explicit';const s=c.createChannelSplitter(2);g.connect(s);s.connect(mg,0,k);s.connect(mg,1,k+1);return g},sg=sink(0),sv=sink(2);let out=sg;
    Object.defineProperty(c,'destination',{get:()=>out});Object.defineProperty(c,'state',{get:()=>'running'});c.resume=async()=>{};c.suspend0=OfflineAudioContext.prototype.suspend;c.resume0=OfflineAudioContext.prototype.resume;c.suspend=async()=>{};
    const V=(o.voices||[]).map((v,i)=>({id:'zz'+i,...v,sp:v.x?v:speech(dur,v.db,v.f0||125,v.seed||i+1,SR)}));
    let who=null;c.createMediaStreamDestination=()=>{const g=c.createGain();g.stream={getAudioTracks:()=>[{stop(){},clone(){return this}}]};return g};
    c.createMediaStreamSource=st=>{const b=c.createBuffer(1,st.x.length,SR);b.copyToChannel(st.x,0);const s=c.createBufferSource();s.buffer=b;s.start(c.currentTime,c.currentTime);return s};
    /* everything from the start */
    window.AudioContext=function(){return c};window.__seed&&window.__seed(o.seed||7);
    Object.assign(AU,{ctx:null,rv:null,vs:[],m:null,ear:null,hushed:0,irBusy:0});if(typeof AUA!='undefined'){for(const k in AU_LAST)delete AU_LAST[k];AU.probeT=0;auOccI=0;Object.assign(AUE,{dens:.4,w:{open:1},rimD:1e9,cliffD:1e9,cliffP:null,rimP:null,inside:null,region:null});Object.assign(AUA,{hush:0,gustT:8,beds:[],bedT:0,roof:0,rimK:0,tt:undefined});Object.assign(AUM,{match:null,ten:0,sT:0,seen:0,st:-1e9,wph:20,mb:0,bed:1.5,deep:14,air:26,note:18,pair:0});Object.assign(AUB,{under:0,mb:0,next:0,hnext:0,ex:0,fear:0,hurt:0,dz:0,ring:0,deadT:0})}else Object.assign(AU,{L:{},hw:null,mb:0,st:0,wp:20,rf:0,tt:undefined});if(typeof WAU!='undefined')Object.assign(WAU,{ready:-1,bus:null,voices:[]});if(typeof RSK!='undefined')RSK.au=null;
    G.setup=null;G.phase='menu';G.me=null;G.ents=[];
    if(o.set)(0,window.__E)(o.set);
    audioInit();
    if(V.length||o.bus){out=sv;Net.kind='online';Net.id='aa';Net.room=LB.code='ABCD';LB.in=true;LB.host=false;LB.solo=false;LB.players=[{id:'aa',name:'A'},...V.map(v=>({id:v.id,name:v.id}))];Net.send=()=>{};
      for(const P of VC.peers.values())try{P.pc.close()}catch(e){}VC.peers.clear();if(!o.keep&&VC.lev)VC.lev={};Object.assign(VC,{bus:null,ctx:null,out:null,lim:null,worklet:null,loop:null,live:true,mic:null,ptt:false,env:'none',vs:{},wLoaded:false});
      G.setup={};vBus();if(VC.worklet)await VC.worklet.catch(()=>{});await new Promise(r=>setTimeout(r,60));
      for(const v of V){VC.vs[v.id]={on:1,at:Date.now()+1e7};const P=vPeer(v.id,true);P.up=Date.now();P.st=v.sp;P.at=Date.now()}
      await new Promise(r=>setTimeout(r,30));for(const v of V){const P=VC.peers.get(v.id);vSrcIn(P)}out=sg}
    const ear=[0,1.6,0],me={id:1,own:'aa',pos:[0,0,0],state:'ok'},ents=[me,...V.map((v,i)=>({id:2+i,own:v.id,pos:[0,0,0],state:'ok'}))];
    WXN.force=o.sc?{w:.42,r:0,f:0,s:0,calm:0,shut:0,wet:0,hush:0,fl:0,...o.sc}:null;
    const oc=vOcc,op=vPlace;vPlace=()=>o.place||'forest';let nt=o.trees;canopyAt=()=>.6;vOcc=(a,b)=>({walls:o.walls||0,hill:o.hill||0,trees:nt!=null?nt:Math.min(10,Math.round(dist(a,b)/9))});
    let at=-1;const st=o.st||.1,n=Math.floor(dur/st),N0=n,Q=[...(o.snd||[])];let T=0,vt=0;const pump=i=>{
      T=c.currentTime;
      if(!o.quiet){G.phase='menu';G.me=null;G.ents=[];WXN.now.ph=T*.66;if(o.sc)WXN.force.ph=T*(.5+o.sc.w||.42);audioTick(st,{ear,fwd:[0,0,-1],time:T,torch:o.torch||0,dread:o.dread||0,live:o.live!==false,mons:null})}
      else{AU.ear=ear;const l=c.listener;l.positionY.value=1.6;}
      while(Q.length&&Q[0][0]<=T){const q=Q.shift();if(typeof q[1]=='string')sfx(q[1],q[2],q[3]??1,q[4]||{});else q[1]()}
      if(o.tick)(0,window.__E)('(T=>{'+o.tick+'})('+T+')');
      if((V.length||o.bus)&&T>=vt){vt=T+.049;G.setup={};G.phase='play';G.winner=null;G.me=me;G.ents=ents;V.forEach((v,k)=>{const d=v.at?v.at[Math.min(v.at.length-1,Math.floor(T/v.each))]:v.d,a=v.a??.4;ents[k+1].pos=[Math.sin(a)*d,0,-Math.cos(a)*d];if(o.volOf)0});for(const P of VC.peers.values())P.stalls=vLag.stalls;out=sv;vTick0();out=sg}
    };
    for(let i=0;i<n;i++)c.suspend0(Math.ceil(i*st*SR/128)*128/SR).then(async()=>{at=i;try{pump(i)}catch(e){window.__err=e.message+' '+(e.stack||'').slice(0,300)}if(o.wait&&i%15==0)await new Promise(r=>setTimeout(r,o.wait));c.resume0()});
    const live=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state').get,clock=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'currentTime').get;
    const B=await new Promise((yes,no)=>{let was=-1,n=0;const w=setInterval(()=>{if(at!=was){was=at;n=0}else if(++n>40){clearInterval(w);yes({stuck:'step '+at+' of '+N0+', '+live.call(c)+' at '+clock.call(c)})}},1000);c.startRendering().then(b=>{clearInterval(w);yes(b)},e=>{clearInterval(w);no(e)})});vOcc=oc;vPlace=op;WXN.force=null;G.setup=null;G.phase='menu';G.me=null;G.ents=[];window.AudioContext=real;AU.ctx=null;if(B.stuck)return B;
    const ch=[0,1,2,3].map(i=>B.getChannelData(i)),g=ch.slice(0,2),v=ch.slice(2),R={err:window.__err||''};window.__err='';
    window.__last={g,v,sp:V.map(q=>q.sp)};
    const kg=kFilter(g,SR),kv=kFilter(v,SR),W=V.length?V[0].sp.words:[[0,dur]],P=V.length?V[0].sp.pauses:[[0,dur]],s0=o.from??2,cut=L=>L.filter(q=>q[0]>=s0);
    R.game=loudIn(kg,SR,[[s0,dur]]);R.gamePk=peakOf(g);R.voicePk=peakOf(v);R.words=loudIn(kv,SR,cut(W));R.pauses=loudIn(kv,SR,cut(P));R.gameIn=loudIn(kg,SR,cut(W));
    const vv=V[0];if(vv&&vv.at)R.at=vv.at.map((_,i)=>loudIn(kv,SR,W.map(q=>[Math.max(q[0],i*vv.each+.5),Math.min(q[1],(i+1)*vv.each)]).filter(q=>q[1]>q[0]+.05)));R.first=W.slice(0,6).map(q=>Math.round(loudIn(kv,SR,[q])*10)/10);R.wordsAll=W.map(q=>[+q[0].toFixed(2),Math.round(loudIn(kv,SR,[q])*10)/10]);
    let m=0,over=0;for(let i=0;i<g[0].length;i++)for(const q of[0,1]){const z=Math.abs(g[q][i]+v[q][i]);if(z>m)m=z;if(z>1)over++}R.sumPk=m;R.over=over;
    if(o.raw)R.raw=1;return R};
  return 1})()`;

/* the game's sound bank (soundLab, 60-audio), made here and kept until its code changes: in the page it takes a minute */
function soundBank(html) {
  const a = html.indexOf('function soundLab('), old = html.indexOf('function labAll(') < 0,    // (the other monsters' voices have files of their own: 69p, 69q)
     src = html.slice(a, html.indexOf(old ? 'const AU=' : 'const AU_CFG = [', a)) + ['labPale', 'labSkin', 'labShrike', 'labHeli'].map(n => html.indexOf('function ' + n + '(')).map(p => p < 0 ? '' : html.slice(p, html.indexOf('\n}', p) + 3)).join(''),   // (old: a build from before the lab had parts)
     dir = join(tmpdir(), 'grimwood-sounds'), f = join(dir, createHash('sha256').update(src).digest('hex').slice(0, 20) + '.bin');
  if (existsSync(f)) return readFileSync(f);
  const head = [], data = []; const [L, hash] = new Function(src + (old ? ';return [soundLab()]' : ';return [labAll(labParts()),labHash]'))();
  for (const [n, make, i, , sr = 32000] of L.J) { if (!old) { L.rate(sr); L.seed(hash(n) + i * 7919) } const x = old ? make(i) : L.trim(n, make(i)), ch = x.ch || [x]; head.push([n, ch[0].length, sr, ch.length, i]); for (const q of ch) data.push(Buffer.from(q.buffer, q.byteOffset, q.byteLength)) }
  const h = Buffer.from(JSON.stringify(head)), z = Buffer.alloc(4 + h.length + (4 - h.length % 4) % 4, 32); z.writeUInt32LE(z.length - 4, 0); h.copy(z, 4); const out = Buffer.concat([z, ...data]);
  mkdirSync(dir, {recursive: true}); writeFileSync(f + '.' + process.pid, out); renameSync(f + '.' + process.pid, f); return out;
}
/* a page with the built game's code in it, but not started: no world, no pictures (that takes a busy machine minutes) */
export async function soundPage(dir = ROOT, {init = '', log = () => {}, rec = true} = {}) {
  const {chromium} = createRequire(import.meta.url)('playwright'), html = readFileSync(join(resolve(dir), 'index.html'), 'utf8'), bank = soundBank(html); log('sound bank');
  const b = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']}), p = await b.newPage({viewport: {width: 320, height: 180}}), errs = [];
  p.setDefaultTimeout(400000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (process.env.DBG) console.log('[page]', m.text()) });
  await p.addInitScript(i => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', JSON.stringify({v: 'a'})) } catch (e) {}
    let a = 7; window.__seed = n => { a = n >>> 0 }; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; if (i) (0, eval)(i) }, init);
  const page = html.replace('window.__ready=boot()', 'window.__ready=0'); if (page == html) throw new Error('99-boot.js starts the game in another way now');
  await p.route('**/*', r => { const u = new URL(r.request().url()); return u.protocol == 'blob:' ? r.continue() : u.pathname == '/' ? r.fulfill({body: page, contentType: 'text/html; charset=utf-8'}) : u.pathname.startsWith('/assets/audio/') ? r.fulfill({path: join(ROOT, u.pathname)}) : u.pathname == '/bank' ? r.fulfill({body: bank, contentType: 'application/octet-stream'}) : r.fulfill({status: 404, body: ''}) });
  await p.goto('http://localhost/', {waitUntil: 'domcontentloaded'}); await p.waitForFunction(() => window.__E, null, {polling: 200}); log('page');
  await p.evaluate(`for(const [n,f] of Object.entries({${[speech, kFilter, loudIn].map(f => f.name + ':' + f).join(',')},peakOf:${peakOf}}))window[n]=f;0`);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`(async()=>{const q=await(await fetch('/bank')).arrayBuffer(),n=new Uint32Array(q,0,1)[0];let at=4+n;for(const[k,l,sr,ch,i]of JSON.parse(new TextDecoder().decode(new Uint8Array(q,4,n)))){const C=[];for(let j=0;j<ch;j++){C.push(new Float32Array(q,at,l));at+=l*4}const x=ch>1?{ch:C}:C[0];x.sr=sr;(AU.raw[k]=AU.raw[k]||[])[i]=x}window.__noRec=1;AU.done=1})()`);
  if (rec) await E(`(async()=>{if(typeof AU_REC!='undefined')for(const g in AU_REC)await auRecLoad(g)})()`);
  await E(`window.vTick0=0;${RIG}`); await p.waitForTimeout(1500); log('ready');
  /* (and should a rendering stop all the same: again, from the start) */
  const run = async o => { for (let k = 0; ; k++) { const r = await p.evaluate(o => window.__snd(o), o); if (!r.stuck) return r; console.log('      rendering stopped: ' + r.stuck); if (k == 3) throw new Error('it never finishes') } };
  return {p, E, errs, run, close: () => b.close()};
}
