// The walkie-talkie (owner message 371; docs/work/walkie.md), src/js/96d-voice-walkie.js and 39o-walkie.js.
//   sound  the very code of the audio thread on a spoken test voice: its band, its level, silence without a voice, bad reception
//   rules  a real night in Node: who hears whom and how, near, far and in between, bad ground, the dead, the monster, mute; what is sent
//   thing  picking it, finding it, putting it down, the dead, the wire, an older page, AI people
//   page   (needs a build, and a browser) the whole chain of the game: how loud it is beside a plain voice
// Usage: node scripts/test-walkie.mjs [sound|rules|thing|page ...]     nothing named: the first three
import {readFileSync, writeFileSync} from 'node:fs'; import {join} from 'node:path';
import {ROOT, speech, kFilter, loudIn, peakOf, soundPage} from './lib-sound.mjs';
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok    ' : 'FAIL  ') + t + (x === '' ? '' : '   ' + x)); if (!c) bad++ }, n1 = x => (+x).toFixed(1), SR = 48000;
const want = process.argv.slice(2).filter(a => !/=/.test(a)), has = k => want.length ? want.includes(k) : k != 'page', out = (process.argv.find(a => a.startsWith('wav=')) || '').slice(4);

/* ---------- the sound ---------- */
if (has('sound')) {
  const Core = new Function(readFileSync(join(ROOT, 'src/js/96d-voice-walkie.js'), 'utf8').match(/function vwCore\(\)[\s\S]*?\n}\n/)[0] + ';return vwCore()')();
  const Lev = new Function(readFileSync(join(ROOT, 'src/js/96d-voice-level.js'), 'utf8').split('/* once: whoever')[0] + ';const C=vLevelCore();return x=>{const c=new C(48000,VLEV.to,VLEV.guess,null),y=new Float32Array(x.length);for(let i=0;i+128<=x.length;i+=128){const g=c.step(c.weigh(x.subarray(i,i+128)),128/48000);for(let k=0;k<128;k++)y[i+k]=x[i+k]*g}return y}')();
  const run = (x, q, seed = 5, sr = SR) => { const c = new Core(sr, seed), y = new Float32Array(x.length); c.q = q; for (let i = 0; i + 128 <= x.length; i += 128) c.run(x.subarray(i, i + 128), y.subarray(i, i + 128)); return y };
  /* the power in bands, by many short spectra */
  const band = (x, a, b, sr = SR) => { const N = 2048; let s = 0; for (let o = 0; o + N <= x.length; o += N * 2) for (let f = a; f < b; f += 60) { const w = 2 * Math.PI * f / sr; let re = 0, im = 0; for (let i = 0; i < N; i++) { const v = x[o + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); re += v * Math.cos(w * i); im += v * Math.sin(w * i) } s += re * re + im * im } return 10 * Math.log10(s + 1e-12) };
  const L = (y, sp) => loudIn(kFilter([y], SR), SR, sp), rms = (y, a, b) => { let s = 0; for (let i = a * SR | 0; i < (b * SR | 0); i++) s += y[i] * y[i]; return Math.sqrt(s / ((b - a) * SR)) };
  const V = speech(9, -26, 125, 3), x = new Float32Array(12 * SR); x.set(V.x, SR); const T = L => L.map(q => [q[0] + 1, q[1] + 1]), words = T(V.words).filter(w => w[0] > 3 && w[1] < 9.9), v = Lev(x), good = run(v, .95), mid = run(v, .5), poor = run(v, .25), none = run(v, .04);
  const all = band(good, 60, 9000), low = band(good, 60, 260), high = band(good, 4200, 9000), inn = band(v, 60, 260) - band(v, 60, 9000);
  ok(low - all < -17 && high - all < -20, `a thin band: under 260 Hz ${n1(low - all)} dB, over 4200 Hz ${n1(high - all)} dB of the whole (the voice itself ${n1(inn)} dB down there)`);
  const lv = [good, mid, poor].map(y => L(y, words)), plain = L(v, words); ok(Math.max(...lv) - Math.min(...lv) < 7 && Math.abs(lv[0] - plain) < 5, `as loud wherever it gets through: ${lv.map(n1).join(', ')} LUFS, the plain voice beside you ${n1(plain)}`);
  const loudV = speech(4, -8, 125, 3).x.map(q => q * 3); ok([good, mid, poor, none, run(loudV, .9), run(loudV, .2)].every(y => peakOf([y]) < .63), 'never a sample over .63, whatever comes in'); 
  const mics = [-40, -26, -12].map(d => { const s = speech(8, d, 125, 3); return L(run(Lev(s.x), .9), s.words.filter(w => w[0] > 3)) }); ok(Math.max(...mics) - Math.min(...mics) < 3, `the same from every microphone: ${mics.map(n1).join(', ')} LUFS`);
  ok(rms(good, 0, .95) == 0 && rms(good, 11, 12) == 0 && rms(none, 11, 12) == 0, 'before the first word and after the last one: silence to the last digit'); ok(rms(run(new Float32Array(SR * 2), .1), 0, 2) == 0, 'nobody talks: no sound at all');
  const on = good.findIndex(q => q != 0) / SR, first = v.findIndex(q => Math.abs(q) > .015) / SR; ok(on - first < .02, `it opens ${Math.round((on - first) * 1e3)} ms after the first sound`); const end = good.findLastIndex(q => q != 0) / SR, lastW = T(V.words).at(-1)[1]; ok(end - lastW > .2 && end - lastW < .8, `and shuts with its click ${Math.round((end - lastW) * 1e3)} ms after the last word`);
  /* what is not the voice: the same voice with and without the woods in between (what the clear one says, taken out) */
  const parts = y => { let g = 0, n = 0; for (const [a, b] of words) for (let t = a; t < b - .04; t += .04) { n++; let c = 0, e = 0, f = 0; const i0 = t * SR | 0; for (let i = i0; i < i0 + 1920; i++) { c += y[i] * good[i]; e += good[i] ** 2; f += y[i] ** 2 } if (e / 1920 > 1e-3 && c / Math.sqrt(e * f + 1e-12) < .35) g++ } return g / n };
  const lost = [mid, poor, none].map(parts); ok(lost[0] < .35 && lost[1] > lost[0] + .1 && lost[2] > .5, `words lost: fair ${Math.round(lost[0] * 100)} %, bad ${Math.round(lost[1] * 100)} %, the worst ${Math.round(lost[2] * 100)} % of the time`);
  ok(L(none, words) < lv[0] - 6, `in the worst places nearly nothing is left: ${n1(L(none, words))} LUFS`);
  let nan = 0; for (const sr of [16000, 44100, 96000]) for (const q of [0, .5, 1]) { const y = run(v.subarray(0, 4 * SR), q, 3, sr); if (y.some(z => !Number.isFinite(z))) nan++ } ok(!nan, 'at every sample rate a sound card has');
  const t0 = performance.now(); run(v, .5); ok((performance.now() - t0) / 120 < 3, `${n1((performance.now() - t0) / 120)} % of one core while somebody talks`);
  if (out) { const all = [v, good, mid, poor, none], N = all.reduce((a, b) => a + b.length, 0), b = Buffer.alloc(44 + N * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 2, 40); let k = 44; for (const y of all) for (const s of y) { b.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767, k); k += 2 } writeFileSync(out, b) }
}

/* ---------- a real night ---------- */
if (has('rules') || has('thing')) {
  const {bootNode} = await import('./lib-node-game.mjs'), g = await bootNode({role: 'h', seed: 7, pre: 'SET.max=6'}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
  E(`window.A=G.me;window.B=G.ents.find(e=>!e.mon&&e!==A);window.C=G.ents.find(e=>!e.mon&&e!==A&&e!==B);window.Mo=G.ents.find(e=>e.mon);for(const e of G.ents)if(e!==A){e.ai=null}0`);
  /* open, level ground a long way in every direction, and a hollow and a hill, made here so that the numbers mean something; the real land after that */
  E(`window.landR=terrainH;window.land0=()=>{terrainH=()=>20};window.sA=structAt;window.wat=(e,x,z)=>{e.pos=[x,terrainH(x,z),z];e.state='ok';e.life=100};0`);
  if (has('rules')) {
    const q = (a, b) => E(`vwQ(${JSON.stringify(a)},${JSON.stringify(b)})`);
    E('land0();structAt=()=>null;SILOS=[];0');
    const d = [50, 100, 200, 300, 380, 430].map(z => q([0, 21.4, 0], [0, 21.4, z])); ok(d[0] > .95 && d[2] > .85 && d[3] > .4 && d[3] < .85 && d[4] < .35 && d[5] < .1, `how it gets through at 50, 100, 200, 300, 380, 430 m: ${d.map(x => x.toFixed(2)).join(', ')}`);
    E('terrainH=(x,z)=>20+22*exp(-((z-100)**2)/900);0'); const hill = q([0, 21.4, 0], [0, 21.4, 200]); ok(hill < d[2] - .35, `a hill between them: ${hill.toFixed(2)} instead of ${d[2].toFixed(2)}`);
    E('terrainH=(x,z)=>20-16*exp(-(x*x+z*z)/1200);0'); const pit = q([0, 5.4, 0], [0, 21.4, 200]), pit2 = q([0, 5.4, 0], [12, 6, 0]); ok(pit < .25 && pit2 > .9, `one of them down in a deep hollow: ${pit.toFixed(2)}; both down there together: ${pit2.toFixed(2)}`);
    E('land0();SILOS=[{x:0,z:0,y:20}];0'); ok(q([0, 21.4, 0], [0, 21.4, 200]) < d[2] - .25, 'inside a silo of sheet iron it is bad', q([0, 21.4, 0], [0, 21.4, 200]).toFixed(2)); E('SILOS=[];terrainH=landR;structAt=sA;0');
    const real = J(`(()=>{const o=[],r=rng(5);for(let i=0;i<400;i++){const p=()=>{const a=r()*TAU,d=sqrt(r())*380,x=cos(a)*d,z=sin(a)*d;return[x,terrainH(x,z)+1.4,z]},a=p(),b=p(),u=vwQ(a,b),v=vwQ(b,a);o.push([hypot(a[0]-b[0],a[2]-b[2]),u,abs(u-v)])}return o})()`), inn = real.filter(r => r[0] > 60 && r[0] < 280), sh = f => Math.round(inn.filter(f).length / inn.length * 100);
    ok(real.every(r => r[2] < .02), 'the same for both of them, wherever they stand'); ok(sh(r => r[1] > .6) > 45 && sh(r => r[1] < .3) >= 1 && sh(r => r[1] < .3) < 30, `in the real woods, 60 to 280 m apart: good in ${sh(r => r[1] > .6)} % of places, bad in ${sh(r => r[1] <= .6 && r[1] >= .3)} %, next to nothing in ${sh(r => r[1] < .3)} %`);
    ok(E(`(()=>{const a=[10,21,30],b=[200,22,90],t=Date.now();for(let i=0;i<2000;i++)vwQ(a,b);return (Date.now()-t)/2000})()`) < .3, 'cheap: well under a third of a millisecond, once a second for each person');
    /* the real tick (96e vTick) with a stand-in for the sound card: every gain remembers what it was told */
    E(`land0();structAt=()=>null;vPlace=()=>'forest';treesNear=()=>{};
     {const par=v=>({value:v,setTargetAtTime(x){this.value=x},cancelScheduledValues(){},setValueAtTime(x){this.value=x}}),node=k=>({k,out:[],gain:par(1),frequency:par(0),Q:par(0),offset:par(0),threshold:par(0),knee:par(0),ratio:par(0),attack:par(0),release:par(0),positionX:par(0),positionY:par(0),positionZ:par(0),port:null,connect(n){this.out.push(n)},disconnect(n){this.out=n?this.out.filter(q=>q!==n):[]},start(){},stop(){},getFloatTimeDomainData(b){for(let i=0;i<b.length;i++)b[i]=window.TALK?.12*Math.sin(i*.21):0}});
     window.CTX=new Proxy({currentTime:0,sampleRate:48000,state:'running',destination:node('out'),listener:node('l'),createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)})},{get:(o,k)=>k in o?o[k]:typeof k=='string'&&k.startsWith('create')?(()=>node(k)):undefined})}
     AU.ctx=CTX;window.SENT=[];Net.kind='online';Net.id='aa';Net.room=LB.code='ABCD';LB.in=true;LB.host=false;LB.solo=false;LB.players=[{id:'aa',name:'A'},{id:'bb',name:'B'},{id:'cc',name:'C'},{id:'mm',name:'M'}];Net.send=(t,o)=>SENT.push([t,o]);
     A.own='aa';B.own='bb';C.own='cc';Mo.own='mm';for(const e of[A,B,C])e.pk={med:0,tq:0};voiceWhy=()=>'';vClock=vMicTick=vRoute=vStall=vJb=()=>{};VC.live=true;VR.ok=true;VC.mic=null;VC.ctx=null;VC.bus=null;vBus();
     const say_=id=>{VC.vs[id]={on:1,r:1,at:Date.now()+1e6,d:[]};vPeer(id,true).at=Date.now()+1e6};window.join_=()=>{for(const id of['bb','cc'])if(!VC.peers.has(id))say_(id)};join_();
     window.ear_=()=>{AU.ear=[A.pos[0],A.pos[1]+1.55,A.pos[2]]};
     window.wgo=(n=40)=>{for(const P of VC.peers.values())P.talkAt=0;for(let i=0;i<n;i++){ear_();for(const v of Object.values(VC.vs))v.at=Date.now();for(const P of VC.peers.values())P.wqT=0;CTX.currentTime+=.05;vTick()}const f=id=>{const P=VC.peers.get(id);return P?{plain:+P.vol.gain.value.toFixed(3),wk:P.wn?+P.wv.gain.value.toFixed(3):0,talk:P.talk,to:P.sending,far:!!P.far,wn:!!P.wn}:null};return{b:f('bb'),c:f('cc')}};0`);
    const go = s => { E(s + ';0'); return J('wgo()') }, W = (a, b, c) => `A.pk.walkie=${a};B.pk.walkie=${b};C.pk.walkie=${c}`; let r;
    E('TALK=1;wat(A,0,0);wat(B,0,200);wat(C,5,200);0');
    r = go(W(1, 1, 0)); ok(r.b.wk > .5 && !r.b.plain && r.b.talk && r.b.to, 'far off, both have one: heard over it, and only over it; my voice goes out to them'); ok(!r.c.wk && !r.c.plain && !r.c.to && !r.c.talk, 'far off without one: nothing, and nothing is sent to them');
    r = go(W(0, 1, 1)); ok(!r.b.wk && !r.b.plain && !r.b.to, 'far off, only they have one: nothing'); r = go(W(1, 1, 1)); ok(r.b.wk > .5 && r.c.wk > .5, 'three with one: both the others');
    E('wat(B,0,10);wat(C,6,8);0'); r = go(W(1, 1, 0)); const d0 = go(W(0, 0, 0)); ok(r.b.plain > .5 && !r.b.wk && r.b.plain == d0.b.plain && r.c.plain == d0.c.plain, 'close by: the plain voice and nothing else, exactly as loud as without one', r.b.plain);
    /* walking away and back, a metre at a time */
    E(W(1, 1, 0) + ';wat(B,0,8);wgo();window.WALK=[];for(const s of[1,-1])for(let i=0;i<=40;i++){wat(B,0,s>0?8+i:48-i);wat(C,3,s>0?8+i:48-i);const r=wgo(20);WALK.push([B.pos[2],r.b.plain,r.b.wk,r.c.plain])}0');
    const walk = J('WALK'), outW = walk.slice(0, 41), back = walk.slice(41), chg = L => L.slice(1).filter((w, i) => (w[2] > w[1]) != (L[i][2] > L[i][1])), a1 = chg(outW), b1 = chg(back); ok(a1.length == 1 && b1.length == 1 && a1[0][0] > b1[0][0] + 3, `walking off it changes once, at ${a1[0]?.[0]} m, and coming back once, at ${b1[0]?.[0]} m`);
    ok(a1[0]?.[2] < .48 && outW.at(-1)[2] > .7, 'where it takes over it is softer, so that nobody suddenly shouts', `${a1[0]?.[2]} there, ${outW.at(-1)[2]} at ${outW.at(-1)[0]} m`);
    ok(outW.every(w => w[1] + w[2] > .2), 'never a hole between the two'); ok(walk.every(w => w[3] > 0 && Math.abs(w[3] - E(`voiceNear(hypot(3,${w[0]}))`)) < .03), 'and somebody without one is heard at every step as ever');
    E('wat(B,0,20);wgo();window.FL=0;window.F0=VC.peers.get("bb").far;for(let i=0;i<200;i++){wat(B,0,20+3.4*sin(i*.9));wgo(2);const f=VC.peers.get("bb").far;if(f!=F0){FL++;F0=f}}0'); ok(E('FL') <= 1, 'stepping to and fro at the edge: no flipping', E('FL') + ' changes in 200 steps');
    E('wat(B,0,14);vOcc=()=>({walls:2,hill:0,trees:0});0'); r = go(''); ok(r.b.wk > .5 && !r.b.plain, 'fourteen metres off but behind two walls: over the walkie-talkie'); E('vOcc=()=>({walls:0,hill:0,trees:0});0');
    r = J('(wat(B,0,30),wgo(),B.pos[2]=8,wgo(2))'), r = {m: r, e: J('wgo()')}; ok(r.m.b.plain > .02 && r.m.b.wk > .02 && r.e.b.plain > .5 && !r.e.b.wk, 'the change itself is soft: a moment of both', `${r.m.b.plain} and ${r.m.b.wk}, then ${r.e.b.plain} and ${r.e.b.wk}`);
    E('wat(B,0,30);window.vq=vwQ;vwQ=()=>.12;0'); r = go(''); ok(r.b.plain > .2 && !r.b.wk, 'where it hardly gets through but the plain voice does, that one stays', JSON.stringify(r.b)); E('vwQ=vq;0');
    /* mute, the slider of one person */
    E('wat(B,0,150);0'); go(''); E('pplSet("bb","mv",1);0'); r = go(''); ok(!r.b.wk && !r.b.plain && !r.b.talk && !r.b.to, 'muted: not over it either, and nothing goes to them'); E('pplSet("bb","mv",0);pplSet("bb","vol",.5);0'); r = go(''); const full = E('VW.vol'); ok(Math.abs(r.b.wk - full / 2) < .02, 'their own slider counts'); E('pplSet("bb","vol",1);0');
    /* the dead and the monster */
    go(''); E('B.state="dead";0'); r = go(''); ok(!r.b.wk && !r.b.plain, 'the dead say nothing over it'); E('B.state="ok";A.state="dead";0'); r = go(''); ok(!r.b.wk && !r.b.to, 'nor do they hear it, or talk: only what they heard before'); E('A.state="ok";0');
    E('Mo.pk={walkie:1};0'); ok(!E('vwHas(Mo)') && E('vRule("mm","aa")==""&&vRule("aa","mm")==""'), 'a monster has none, whatever its page says'); E('Mo.pk=null;B.mon=1;0'); E('wgo(3);0'); ok(!E('VC.peers.has("bb")'), 'and the line to one is hung up'); E('B.mon=0;join_();0');
    /* the way through the server: it names exactly those who may hear */
    r = go('wat(B,0,150);wat(C,0,160);' + W(1, 1, 0)); ok(J('VR.to').join() == 'bb', 'through the server only to those it is for', J('VR.to').join()); go('wat(B,0,480)'); ok(J('VR.to').length == 0, 'out of reach: nothing is sent'); E('TALK=0;wat(B,0,150);0');
    r = go(''); ok(!r.b.talk && r.b.wk > .5, 'nobody talks: no light'); go('B.pk.walkie=0'); E('wgo(300);0'); ok(!E('VC.peers.get("bb").wn'), 'put away again when it is no longer needed'); E('terrainH=landR;structAt=sA;Net.kind="off";VC.live=false;0');
  }
  if (has('thing')) {
    E('terrainH=landR;structAt=sA;window.kit=o=>{const e={...A,ap:cleanAp({...AP0,...o}),pk:{},ai:null};giveStartKit(e,{});return e};0');
    ok(E('kit({so:4}).pk.walkie') == 1 && !E('kit({so:3}).pk.walkie') && !E('kit({so:4}).pk.fkit'), 'picked for the chest, in the place of a tourniquet, a first-aid kit or a fire kit'); ok(!E('(()=>{const e={...A,ap:cleanAp({...AP0,so:4}),pk:{},ai:null};giveStartKit(e,{kit:START_NONE});return e.pk.walkie})()'), 'a game where everybody starts with nothing takes it too');
    ok(E('(()=>{for(let i=0;i<3000;i++){const a=aiAp();if(a.so==4)return 1}return 0})()') == 0, 'no AI person spends their pick on it'); ok(E("loadoutT=0,cleanAp(JSON.parse(JSON.stringify({...AP0,so:4}))).so") == 4, 'it is saved and shared with the rest of a look');
    E('A.state="ok";A.pk={med:1,tq:1,hf:2,fkit:2};A.hip=[{id:1,k:"knife"}];A.back=A.wt=A.tool=A.lt=A.fh=null;window.I0=()=>({id:G.nid++,k:"walkie",p:[...A.pos],yaw:0});0'); ok(E('loopsOf(A)') == 5 && E('takeItem(A,(window.it=I0(),G.items.push(it),it))') && E('A.pk.walkie') == 1 && E('loopsOf(A)') == 5, 'found with a full belt: it goes on the chest, nothing is given up for it');
    ok(E('takePlan(A,I0())') === null, 'a second one is not offered'); ok(E('takeTxt({k:"walkie"})') == 'Pick up walkie-talkie' && J('carryList(A)').some(l => l[0] == 'Chest' && l[1][0][0] == 'walkie'), 'its words, and its place on the pause screen');
    ok(E('beltList(A).includes("walkie")') === false, 'never among the things to pull out'); ok(E('(()=>{const a=heroStatsOf(A).speed.total;A.pk.walkie=0;const b=heroStatsOf(A).speed.total;A.pk.walkie=1;return b-a})()') >= 0, 'it weighs a little');
    ok(E('(()=>{const n=G.items.length;A.wkHt=G.t;if(wkCanDrop(A))return 0;A.wkHt=-9;if(!wkCanDrop(A))return 0;const t=wkDrop(A);return !A.pk.walkie&&G.items.length==n+1&&t.k=="walkie"&&G.items.includes(t)})()'), 'put down with Drop and empty hands, but not by the press after another one');
    ok(E('(()=>{A.pk={walkie:1};const n=G.items.filter(i=>i.k=="walkie").length;slotsLeave(A);const m=G.items.filter(i=>i.k=="walkie").length;slotsLeave(A);return m==n+1&&G.items.filter(i=>i.k=="walkie").length==m&&!A.pk.walkie})()'), 'the dead leave it, once'); ok(E('(()=>{let n=0;for(let i=0;i<2000;i++){A.pk={walkie:1};A.hip=[];A.back=null;const t=slotTorn(A,[1,0,0]);if(t){n++;G.items=G.items.filter(x=>x!==t)}}return n/2000})()') > .06, 'a hard blow can tear it off');
    ok(J('(()=>{const w=itWire({id:1,k:"walkie",p:[1,2,3]}),k=w.k;return[k,flareIn(w).k,w.wk]})()').join() == 'tq,walkie,', 'an older page sees a thing it knows, ours the walkie-talkie'); ok(E('(()=>{A.pk={med:0,walkie:1};const o=JSON.parse(JSON.stringify(packEnt(A)));A.pk={};unpack(o);return A.pk.walkie})()') == 1, 'every page sees who has one');
    E('G.items=G.items.filter(i=>i.k!="walkie");0'); E('wkLay();0'); ok(!E('G.items.some(i=>i.k=="walkie")'), 'none lie about when you play alone'); const n = [1, 2, 3, 4].map(v => E(`(G.items=G.items.filter(i=>i.k!="walkie"),G.setup.opt={...G.setup.opt,ng:${v}},wkLay(1),G.items.filter(i=>i.k=="walkie").length)`)); ok(n[1] >= 2 && n[1] < 14 && n[0] <= n[1] && n[1] <= n[2] && n[2] < n[3], `lying about at Few, Normal, Many, A lot: ${n.join(', ')}`);
    ok(E('G.items.filter(i=>i.k=="walkie").every(i=>G.dirty.has(i.id)&&i.p.every(Number.isFinite))'), 'and everybody is told'); ok(E('(G.items=G.items.filter(i=>i.k!="walkie"),G.setup.opt={...G.setup.opt,items:{walkie:false}},wkLay(1),G.items.some(i=>i.k=="walkie"))') === false, 'the host can leave them out');
    ok(E('(()=>{const L=[];A.pk={walkie:1};A.ap=cleanAp(AP0);A.state="ok";const c=CAMV.hide;CAMV.hide=null;logic(1/30);carriedProps(A,A.rig.w,L);CAMV.hide=c;return L.filter(p=>p.m=="walkie").length})()') == 1, 'seen on the chest'); ok(E('ITEM_GROUPS.some(g=>g[1].some(i=>i[0]=="walkie"))&&THPIC.of.includes(picKeyOf("so",4))&&THWORD.so.length==APN.so.length&&APN.so.length==BELT_KIT.length'), 'in the lists: things to find, the character screen, its picture');
  }
  if (g.errs.length) ok(false, 'no errors', [...new Set(g.errs)].slice(0, 3).join(' | '));
}

/* ---------- the chain of the game, with the browser's own sound ---------- */
if (has('page')) {
  const S = await soundPage(), base = {quiet: 1, set: 'terrainH=()=>0;SILOS=[];0'}, wk = {tick: 'for(const e of G.ents)e.pk={walkie:1}'}, near = await S.run({...base, dur: 6, voices: [{db: -26, d: 2}]}), nearW = await S.run({...base, ...wk, dur: 6, voices: [{db: -26, d: 2}]}), far0 = await S.run({...base, dur: 6, voices: [{db: -26, d: 120}]}), far = await S.run({...base, ...wk, dur: 7, voices: [{db: -26, d: 120}]});
  ok(![near, nearW, far0, far].some(r => r.err), 'the chain runs', [near, nearW, far0, far].map(r => r.err).join('')); ok(Math.abs(near.words - nearW.words) < .3, `beside you, with and without one: ${n1(near.words)} and ${n1(nearW.words)} LUFS`);
  ok(far0.words < -65 && Math.abs(far.words - near.words) < 6, `120 m off: ${n1(far0.words)} LUFS without, ${n1(far.words)} with one; peak ${far.voicePk.toFixed(2)}`);
  const lr = await S.p.evaluate(() => { const [a, b] = window.__last.v; let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m }); ok(lr < 1e-3, 'from no direction: the same in both ears', lr.toFixed(5)); ok(!S.errs.length, 'no errors', S.errs.join(' | ')); await S.close();
}
console.log(bad ? bad + ' failed' : 'walkie-talkie ok'); process.exit(bad ? 1 : 0);
