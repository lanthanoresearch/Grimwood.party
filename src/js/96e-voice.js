/* ===== Proximity voice (owner msg 87) =====
   Talk to the people near you in the woods. Peer to peer (WebRTC, encrypted with DTLS-SRTP); the server only passes
   the connection offers on, between adults in the same game, and hands out STUN and TURN addresses (server/chat.js).
   - Where you hear people: in a night, from where they stand, louder near and quieter far (gone past ~40 m), with
     direction (HRTF), muffled and quieter through walls, a hill or a lot of trunks, and with the echo of the place
     you are in (the forest, inside a cabin or barn, a cave). In the lobby and on the results everyone hears everyone,
     plainly (a setting).
   - Who hears whom in a night: the living hunters are heard by the other people near them; a monster (any kind,
     alive or dead) is not a voice participant at all (owner msg 94: "they roar and that's it"): its voice is off for
     the night, it does not hear the hunters, and every page hangs up on it until the results (the server also
     refuses voice signalling to and from it); the dead say nothing until the night is over (owner msg 132) and still
     hear the living from where they watch.
   - Hold to talk (default; B, or the mic button on a phone), tap to start and tap to stop (owner msg 130), or an open
     mic that sends while you speak. Mute yourself,
     mute anyone, set anyone's volume (96f). Masking (96d) changes your voice before it leaves the device.
   - What you would not be heard by is not even sent (the track is taken off that connection). */
const VC = {live: false, peers: new Map(), mic: null, micAsk: null, track: null, talk: false, ptt: false, open: false, selfMute: false, level: 0, floor: .004,
  ice: null, iceAt: 0, err: '', fail: {}, ctx: null, bus: null, wetIn: null, conv: null, env: 'none', vs: {}, saidAt: 0, worklet: null, loop: null};
const VOICE_R = 40;                       // metres: beyond this you hear nobody
const vEnt = id => id == Net.id ? (G.me || null) : (G.ents ? G.ents.find(e => e.own == id) || null : null);
/* may speaker s be heard by listener l right now: 'flat' (lobby, results), 'near' (in the woods) or '' */
function vRule(s, l) {
  if (!chatNight()) return vcs('lobby') ? 'flat' : '';
  const es = vEnt(s), et = vEnt(l), sDead = !es || !alive(es);
  if (es && es.mon || et && et.mon) return '';   // monsters neither talk nor hear (owner msg 94)
  if (sDead) return '';
  return 'near';
}
const vHead = e => [e.pos[0], e.pos[1] + (e.mon ? 2.0 : e.state == 'crawl' || e.state == 'down' ? .5 : 1.55), e.pos[2]];
const vEar = () => AU.ear || (G.me ? vHead(G.me) : [0, 0, 0]);
/* why voice is not on (empty: it is) */
function voiceWhy() {
  if (!chatGame()) return 'Voice is for games with other people.';
  if (chatMon()) return 'Monsters do not talk. Your roar is your only voice tonight.';
  const a = ageState();
  if (a == 'm') return 'Voice chat is for players 18 and over.';
  if (!a) return 'Answer one question first: are you 18 or older?';
  if (VC.banned) return 'Voice chat is closed to you after reports from other players.';
  if (!vcs('voice')) return 'Voice chat is off.';
  if (!window.RTCPeerConnection) return 'This browser has no voice chat.';
  return '';
}
const pttKey = () => vcs('key') || ['KeyB', 'KeyZ', 'CapsLock', 'Backquote'].find(k => !Object.values(S.keys).includes(k)) || 'KeyB';

/* ---------- sound out: a bus with the echo of the place ---------- */
/* an impulse response: early reflections, then a decaying, darkening tail */
function vIR(c, sec, early, damp, bright) {
  const n = Math.floor(sec * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = 0; i < n; i++) { const t = i / c.sampleRate, k = Math.min(.95, bright * Math.exp(-t * damp)); lp += (Math.random() * 2 - 1 - lp) * k; d[i] = lp * Math.exp(-t * 6.9 / sec) * (t < .004 ? t / .004 : 1) }
    for (const [t, g] of early) { const i = Math.floor((t + (ch ? .0013 : 0)) * c.sampleRate); if (i < n) d[i] += g * (ch ? .9 : 1) * (Math.random() < .5 ? -1 : 1) }
  }
  return b;
}
function vBus() {
  if (VC.bus || !AU.ctx) return VC.bus;
  const c = VC.ctx = AU.ctx;
  VC.bus = c.createGain(); VC.bus.gain.value = vcs('vol');
  VC.wetIn = c.createGain();
  /* forest: trunks scattered around (sparse echoes), a long soft tail; a cabin or barn: close walls, short and bright; a cave: stone, long and dense */
  const R = (n, a, b, g) => Array.from({length: n}, () => [a + Math.random() * (b - a), g * (.4 + Math.random() * .6)]);
  VC.conv = {
    forest: [vIR(c, 1.7, R(14, .012, .11, .35), 2.2, .55), 0],
    room: [vIR(c, .5, R(18, .002, .022, .6), 5, .8), 0],
    cave: [vIR(c, 2.9, R(22, .01, .08, .5), 1.2, .4), 0]};
  for (const k in VC.conv) { const cv = c.createConvolver(); cv.buffer = VC.conv[k][0]; const g = c.createGain(); g.gain.value = 0; VC.wetIn.connect(g); g.connect(cv); cv.connect(VC.bus); VC.conv[k] = {cv, g} }
  vOut();
  return VC.bus;
}
/* where the voices come out: straight to the speakers, or (with an open mic) through a local WebRTC loop so the
   browser's echo cancelling hears them and keeps them out of your microphone (it ignores plain Web Audio output) */
function vOut() {
  const c = VC.ctx; if (!c || !VC.bus) return;
  const loop = !!(vcs('ec') && VC.mic && window.RTCPeerConnection);
  if (loop == !!VC.loop) return;
  try { VC.bus.disconnect() } catch (e) {}
  if (!loop) { VC.bus.connect(c.destination); if (VC.loop) { VC.loop.a.close(); VC.loop.b.close(); VC.loop.el.srcObject = null; VC.loop = null } return }
  const L = VC.loop = {a: new RTCPeerConnection(), b: new RTCPeerConnection(), dst: c.createMediaStreamDestination(), el: new Audio()};
  L.el.autoplay = true; VC.bus.connect(L.dst);
  L.a.onicecandidate = e => e.candidate && L.b.addIceCandidate(e.candidate).catch(() => {});
  L.b.onicecandidate = e => e.candidate && L.a.addIceCandidate(e.candidate).catch(() => {});
  L.b.ontrack = e => { L.el.srcObject = e.streams[0] || new MediaStream([e.track]); L.el.play().catch(() => {}) };
  L.a.addTrack(L.dst.stream.getAudioTracks()[0], L.dst.stream);
  /* keep it stereo (the direction of voices) and clear */
  const st = s => s.replace(/(a=fmtp:\d+ .*useinbandfec=1)/g, '$1;stereo=1;sprop-stereo=1;maxaveragebitrate=192000');
  (async () => { try { const o = await L.a.createOffer(); await L.a.setLocalDescription(o); await L.b.setRemoteDescription({type: 'offer', sdp: st(o.sdp)}); const a = await L.b.createAnswer(); await L.b.setLocalDescription(a); await L.a.setRemoteDescription({type: 'answer', sdp: st(a.sdp)}) } catch (e) { try { VC.bus.disconnect() } catch (x) {} VC.bus.connect(c.destination); VC.loop = null } })();
}

/* ---------- the microphone ---------- */
/* the audio clock may have been stopped (the page was hidden, 97-life): run it again while the page is seen.
   The game's own sound stays down until Resume (its master volume, not this clock). */
function vWake() {
  const c = VC.ctx || (typeof AU != 'undefined' && AU.ctx);
  if (c && c.state == 'suspended' && !document.hidden) try { c.resume().catch(() => {}) } catch (e) {}
}
async function vMic() {
  vWake();
  if (VC.mic) return true;
  if (VC.micAsk) return VC.micAsk;
  VC.micAsk = (async () => {
    audioInit(); const c = AU.ctx; if (!c) { VC.err = 'No sound on this device.'; return false }
    let st;
    try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1}}) }
    catch (e) { VC.micNo = true; VC.err = e && e.name == 'NotAllowedError' ? 'The microphone is blocked. Allow it for this site in the browser, then try again.' : 'No microphone found.'; toast(VC.err, 5); return false }
    const src = c.createMediaStreamSource(st), hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 85;
    let head = src;
    /* masking runs on your own voice before anything is sent */
    try { if (!VC.worklet) { const u = URL.createObjectURL(new Blob([voiceMaskSrc()], {type: 'text/javascript'})); VC.worklet = c.audioWorklet.addModule(u) } await VC.worklet; const m = new AudioWorkletNode(c, 'gw-mask', {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: {mode: vcs('mask')}}); src.connect(m); head = m; VC.maskNode = m } catch (e) { VC.maskNode = null }
    head.connect(hp);
    const an = c.createAnalyser(); an.fftSize = 1024; hp.connect(an);
    const gate = c.createGain(); gate.gain.value = 0; hp.connect(gate);
    const dst = c.createMediaStreamDestination(); gate.connect(dst);
    VC.mic = {st, src, an, gate, dst, buf: new Float32Array(1024)}; VC.track = dst.stream.getAudioTracks()[0]; VC.err = '';
    vOut(); vSendAll();
    return true;
  })();
  const r = await VC.micAsk; VC.micAsk = null; return r;
}
function vMicStop() {
  const m = VC.mic; if (!m) return;
  VC.mic = null; VC.track = null; VC.talk = false;
  for (const t of m.st.getTracks()) t.stop();
  try { m.src.disconnect(); m.gate.disconnect() } catch (e) {} if (VC.maskNode) { try { VC.maskNode.disconnect() } catch (e) {} VC.maskNode = null }
  vOut(); vSendAll();
}
function vMaskSet(v) { vcSet('mask', v); if (VC.maskNode) VC.maskNode.port.postMessage({mode: v}) }
/* talking: push to talk held, or an open mic hearing your voice */
function vLevel() {
  const m = VC.mic; if (!m) return 0;
  m.an.getFloatTimeDomainData(m.buf); let s = 0; for (const v of m.buf) s += v * v; return Math.sqrt(s / m.buf.length);
}
let vHold = 0;
function vTalkTick() {
  const m = VC.mic; let talk = false;
  if (m && VC.live && !VC.selfMute && !document.hidden && !chatDead()) {
    const lv = VC.level = vLevel();
    if (vcs('mode') == 'open') {
      VC.floor = lv < VC.floor ? VC.floor * .85 + lv * .15 : Math.min(.03, VC.floor * 1.0012);   // the room's own noise: drops at once, creeps up (so talking on and on never mutes you)
      const thr = Math.max(VC.floor * 2.6, .025 - .022 * vcs('sens'));
      if (lv > thr) vHold = 450; else vHold -= 50;
      talk = vHold > 0;
    } else talk = VC.ptt;
  }
  if (m) m.gate.gain.setTargetAtTime(talk ? 1 : 0, m.gate.context.currentTime, talk ? .005 : .06);
  if (G.me && G.me.rig) G.me.rig.vo = talk && m ? VC.level || .04 : 0;
  if (talk != VC.talk) { VC.talk = talk; vSay(true); vMeUI() }
}

/* ---------- connections, one per person (perfect negotiation: the one with the larger id gives way) ---------- */
/* asked: made in answer to their offer, so it does not ask for one (asking back would make them start over, and
   them us, for ever) */
function vPeer(id, asked) {
  let P = VC.peers.get(id); if (P) return P;
  const c = vBus() && VC.ctx; if (!c) return null;
  const pc = new RTCPeerConnection({iceServers: VC.ice || [{urls: 'stun:stun.l.google.com:19302'}]});
  P = {id, pc, sid: rid(6), rsid: '', polite: Net.id > id, making: false, ignore: false, at: Date.now(), up: 0, talk: false, g: 0, rule: '', send: null};
  VC.peers.set(id, P);
  /* sound in: the voice, its filter (distance and walls), its volume, then flat or from where they stand, plus echo */
  P.lp = c.createBiquadFilter(); P.lp.type = 'lowpass'; P.lp.frequency.value = 16000; P.lp.Q.value = .5;
  P.vol = c.createGain(); P.vol.gain.value = 0;
  P.pan = c.createPanner(); P.pan.panningModel = 'HRTF'; P.pan.distanceModel = 'linear'; P.pan.rolloffFactor = 0; P.pan.refDistance = 1; P.pan.maxDistance = 1e4;
  P.spat = c.createGain(); P.spat.gain.value = 0; P.flat = c.createGain(); P.flat.gain.value = 0; P.wet = c.createGain(); P.wet.gain.value = 0;
  P.lp.connect(P.vol); P.vol.connect(P.pan); P.pan.connect(P.spat); P.spat.connect(VC.bus); P.vol.connect(P.flat); P.flat.connect(VC.bus); P.vol.connect(P.wet); P.wet.connect(VC.wetIn);
  P.an = c.createAnalyser(); P.an.fftSize = 512; P.vol.connect(P.an); P.buf = new Float32Array(512);
  pc.ontrack = e => {
    const st = e.streams[0] || new MediaStream([e.track]);
    /* Chrome only lets a remote stream into Web Audio while a media element plays it (muted) */
    P.el = P.el || new Audio(); P.el.muted = true; P.el.srcObject = st; P.el.play().catch(() => {});
    if (P.src) try { P.src.disconnect() } catch (x) {}
    P.src = c.createMediaStreamSource(st); P.src.connect(P.lp);
  };
  pc.onicecandidate = e => vSig(P, {c: e.candidate ? e.candidate.toJSON() : null});
  pc.onnegotiationneeded = async () => { try { P.making = true; await pc.setLocalDescription(); vSig(P, {sdp: pc.localDescription.toJSON()}) } catch (e) {} finally { P.making = false } };
  pc.onconnectionstatechange = () => {
    const s = pc.connectionState;
    if (s == 'connected') { P.up = Date.now(); if (VC.fail[id]) { delete VC.fail[id]; vListUI() } }
    if (s == 'failed') { try { pc.restartIce() } catch (e) { vDrop(id, 'failed') } }
  };
  /* the impolite side starts: one two-way audio line */
  if (!P.polite) { P.tr = pc.addTransceiver('audio', {direction: 'sendrecv'}); P.send = P.tr.sender }
  else if (!asked) vSig(P, {hi: 1});     // the polite side asks for an offer (and replaces a stale connection over there)
  vSendOne(P);
  return P;
}
/* every connection has its own id (s): a message from a connection the other side has since replaced starts afresh */
function vSig(P, d) { if (Net.kind == 'online') Net.send('rtc', {to: P.id, d: {...d, s: P.sid}}) }
async function vSignal(m) {
  if (!VC.live || !m.d || !LB.players.some(p => p.id == m.from)) return;
  const d = m.d;
  let P = VC.peers.get(m.from);
  if (P && d.s && P.rsid && P.rsid != d.s) { if (!d.hi && (!d.sdp || d.sdp.type != 'offer')) return; vDrop(m.from, 'renew'); P = null }
  /* only an offer or a request for one starts a connection; stray candidates of an old one are ignored */
  const offer = !!(d.sdp && d.sdp.type == 'offer');
  if (!P && !offer && !d.hi) return;
  P = P || vPeer(m.from, offer); if (!P) return;
  if (d.s && !P.rsid) P.rsid = d.s;
  if (d.hi) return;            // a fresh connection on their side: ours (made just now if needed) offers
  const pc = P.pc;
  try {
    if (d.sdp) {
      const clash = offer && (P.making || pc.signalingState != 'stable');
      P.ignore = !P.polite && clash; if (P.ignore) return;
      await pc.setRemoteDescription(d.sdp);
      if (offer) {
        /* the polite side answers with its own voice on the same line */
        if (!P.send) { const tr = pc.getTransceivers().find(t => t.receiver.track && t.receiver.track.kind == 'audio'); if (tr) { tr.direction = 'sendrecv'; P.tr = tr; P.send = tr.sender; vSendOne(P) } }
        await pc.setLocalDescription(); vSig(P, {sdp: pc.localDescription.toJSON()});
      }
    } else if ('c' in d) { try { await pc.addIceCandidate(d.c || null) } catch (e) { if (!P.ignore) throw e } }
  } catch (e) { console.warn('voice', e && e.message) }
}
function vDrop(id, why) {
  const P = VC.peers.get(id); if (!P) return;
  VC.peers.delete(id);
  /* the last few hang-ups and why, for looking into a voice that would not stay up */
  (VC.drops = VC.drops || []).push([id, why || '', Math.round((Date.now() - P.at) / 1e3)]); if (VC.drops.length > 12) VC.drops.shift();
  try { P.pc.close() } catch (e) {}
  for (const n of [P.src, P.lp, P.vol, P.pan, P.spat, P.flat, P.wet, P.an]) if (n) try { n.disconnect() } catch (e) {}
  if (P.el) { P.el.srcObject = null; P.el = null }
  vListUI();
}
/* a connection that would not come up: say why, once per person (the Voice tab keeps saying it while it lasts) */
const vRelay = () => !!(VC.ice && VC.ice.some(s => s.username));
function vFailWhy(id) {
  const f = VC.fail[id]; if (!f) return '';
  const n = chatWho(id).name;
  if (f.lost) return 'The voice connection to ' + n + ' was lost. Reconnecting...';
  return 'Voice could not reach ' + n + '. ' + (vRelay() ? 'A network in between blocks it, even through the game\'s relay.' : 'Some phone networks and strict Wi-Fi block calls straight between players.') + ' Trying again; switching to Wi-Fi often helps.';
}
function vFail(P) {
  const was = VC.fail[P.id];
  VC.fail[P.id] = {n: (was ? was.n : 0) + 1, at: Date.now(), lost: !!P.up};
  if (!was && chatGame()) toast(vFailWhy(P.id), 6);
}
/* send my voice on a connection only if that person may hear me now (and is not too far to) */
function vSendOne(P) {
  if (!P.send) return;
  const r = vRule(Net.id, P.id);
  let ok = !!(VC.track && r && !pplGet(P.id, 'mv'));
  if (ok && r == 'near') { const a = vEnt(Net.id), b = vEnt(P.id); if (a && b && dist(a.pos, b.pos) > VOICE_R + 15) ok = false }
  const want = ok ? VC.track : null;
  if (P.send.track !== want) P.send.replaceTrack(want).catch(() => {});
}
function vSendAll() { for (const P of VC.peers.values()) vSendOne(P) }
Net.on.rtc = m => {
  if (m.from == 'server') { if (m.err == 'banned') { VC.banned = 1; voiceStop(); return } if ((m.err == 'peer' || m.err == 'mon') && m.peer) { vDrop(m.peer, 'refused'); VC.vs[m.peer] = {on: 0, at: Date.now(), no: Date.now()} } return }
  vSignal(m);
};
/* who has voice on: tiny messages ('vs'), and the talking lights */
function vSay(now) {
  if (!VC.live || Net.kind != 'online') return;
  if (!now && Date.now() - VC.saidAt < 2500) return;
  VC.saidAt = Date.now(); Net.send('vs', {on: 1, t: VC.talk ? 1 : 0});
}
Net.on.vs = m => {
  const was = VC.vs[m.from] || {};
  VC.vs[m.from] = {on: m.on ? 1 : 0, t: m.t ? 1 : 0, at: Date.now(), no: was.no};
  if (!m.on) { vDrop(m.from, 'off'); return }
  const mon = chatNight() && (vEnt(m.from) || {}).mon;   // never a voice link with a monster in a night
  if (VC.live && !mon && !VC.peers.has(m.from) && LB.players.some(p => p.id == m.from) && !(was.no && Date.now() - was.no < 60e3)) { const P = vPeer(m.from); if (P && !P.polite) vSay(true) }
  vListUI();
};
Net.on.ice = m => { if (m.from != 'server') return; if (m.err == 'banned') { VC.banned = 1; voiceStop(); return } if (m.ice) { VC.ice = m.ice; VC.iceAt = Date.now(); for (const P of VC.peers.values()) try { P.pc.setConfiguration({iceServers: VC.ice}) } catch (e) {} } };

/* ---------- on and off ---------- */
function voiceStart() {
  if (VC.live) return;
  audioInit(); if (!AU.ctx) return;
  VC.live = true; vBus();
  if (!VC.ice || Date.now() - VC.iceAt > 3 * 3600e3) Net.send('ice');
  vSay(true);
  if (vcs('mode') == 'open' && !VC.selfMute) vMic();
  vMeUI();
}
function voiceStop() {
  if (!VC.live) return;
  VC.live = false;
  if (Net.kind == 'online' && chatGame()) Net.send('vs', {on: 0});
  for (const id of [...VC.peers.keys()]) vDrop(id);
  VC.vs = {}; VC.fail = {}; vMicStop(); VC.ptt = false; VC.talk = false; vMeUI(); vListUI();
}
/* the key or the mic button: held to talk; tapped to start and tapped to stop (mode 'tap'); with an open mic the button mutes you */
async function vPttDown() {
  if (vcs('mode') == 'tap' && VC.ptt) { vPttEnd(); return }
  if (chatDead()) { toast(CHAT_OUT, 4); return }
  VC.micNo = false;
  if (!VC.live) { const w = voiceWhy(); if (w) { toast(w, 4); return } voiceStart() }
  if (vcs('mode') == 'open') { VC.selfMute = !VC.selfMute; if (!VC.selfMute) await vMic(); vMeUI(); return }
  if (!await vMic()) return;
  VC.ptt = true; vTalkTick();
}
function vPttUp() { if (vcs('mode') == 'ptt') vPttEnd() }
function vPttEnd() { VC.ptt = false; vTalkTick(); vMeUI() }
addEventListener('keydown', e => {
  if (e.code != pttKey() || e.repeat) return;
  const t = e.target; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) || capt) return;
  if (!chatGame() || chatMon()) return;
  if (vcs('mode') == 'open') return;   // the key does nothing with an open mic (mute is in the chat panel and on the phone button)
  vPttDown();
}, true);
addEventListener('keyup', e => { if (e.code == pttKey()) vPttUp() }, true);
addEventListener('blur', () => { if (VC.ptt) vPttEnd() });   // away from the game: never left talking

/* ---------- every 50 ms: who may hear whom, from where, through what ---------- */
/* walls between two points: the barn and cabin walls they cross (each structure's wall segments, in its own frame) */
function vOcc(a, b) {
  let walls = 0, hill = 0, trees = 0, inA = null;
  const seen = new Set();
  const D = Math.hypot(b[0] - a[0], b[2] - a[2]);
  for (let i = 0, n = Math.max(1, Math.ceil(D / 60)); i <= n; i++) {
    const t = i / n, s = typeof structAt == 'function' ? structAt(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t) : null;
    if (!s || seen.has(s) || !HOUSE[s.t] || !SEG[s.t]) continue;
    seen.add(s);
    const [u0, w0] = toLoc(s, a[0], a[2]), [u1, w1] = toLoc(s, b[0], b[2]), B = HOUSE[s.t];
    for (const [x0, z0, x1, z1] of SEG[s.t]) {
      /* do the two segments cross (in plan), below the roof? */
      const dx = u1 - u0, dz = w1 - w0, ex = x1 - x0, ez = z1 - z0, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
      const t1 = ((x0 - u0) * ez - (z0 - w0) * ex) / den, t2 = ((x0 - u0) * dz - (z0 - w0) * dx) / den;
      if (t1 > 0 && t1 < 1 && t2 >= 0 && t2 <= 1) { const y = a[1] + (b[1] - a[1]) * t1 - s.h; if (y < B.h + .3) walls++ }
    }
    /* the roof: one inside, the other outside and well above */
    const ins = (u, w) => Math.abs(u) < B.w && Math.abs(w) < B.l;
    if (ins(u0, w0) != ins(u1, w1) && Math.max(a[1], b[1]) - s.h > B.h) walls++;
  }
  /* a hill in between, and the trunks along the way */
  if (typeof terrainH == 'function') for (let i = 1; i < 6; i++) { const t = i / 6, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; if (terrainH(x, z) > a[1] + (b[1] - a[1]) * t + .15) { hill = 1; break } }
  if (typeof treesNear == 'function' && D > 3) for (let i = 1, n = Math.min(12, Math.ceil(D / 3)); i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; treesNear(x, z, q => { if (Math.hypot(q.x - x, q.z - z) < q.r + .35) trees++ }) }
  return {walls: Math.min(3, walls), hill, trees: Math.min(10, trees)};
}
/* the place the listener is in */
function vPlace(p) {
  if (typeof caveAt == 'function' && caveAt(p[0], p[2])) return 'cave';
  const s = typeof structAt == 'function' ? structAt(p[0], p[2]) : null;
  if (s && HOUSE[s.t]) { const [u, w] = toLoc(s, p[0], p[2]), B = HOUSE[s.t]; if (Math.abs(u) < B.w && Math.abs(w) < B.l && p[1] - s.h < B.top) return 'room' }
  return 'forest';
}
let vOccT = 0;
function vTick() {
  VC.ticks = (VC.ticks || 0) + 1;
  /* a page that was itself stopped for a while (a busy phone, a hidden tab) does not blame the others for the
     silence: time spent stopped does not count towards hanging up */
  const tnow = Date.now(), gap = tnow - (VC.lastTick || tnow); VC.lastTick = tnow;
  if (gap > 1500) { VC.wokeAt = tnow; for (const P of VC.peers.values()) if (P.downAt) P.downAt += gap }
  /* a stopped audio clock (the page was hidden) runs again once the page is seen */
  if (VC.live && VC.ctx && VC.ctx.state == 'suspended' && !document.hidden && tnow - (VC.wakeAt || 0) > 1000) { VC.wakeAt = tnow; vWake() }
  /* on when it may be, off when it may not */
  const why = voiceWhy();
  if (!why && !VC.live) voiceStart(); else if (why && VC.live) voiceStop();
  if (!VC.live) return;
  /* an open mic starts by itself (once allowed); a refused microphone waits for a tap on the mic button */
  if (vcs('mode') == 'open' && !VC.selfMute && !VC.mic && !VC.micAsk && !VC.micNo) vMic();
  vTalkTick(); vSay(false);
  const c = VC.ctx, now = c.currentTime, ear = vEar(), night = chatNight();
  if (VC.bus) VC.bus.gain.setTargetAtTime(vcs('vol'), now, .1);
  /* the echo of the place */
  const place = night ? vPlace(ear) : 'none';
  if (place != VC.env) { VC.env = place; for (const k in VC.conv) VC.conv[k].g.gain.setTargetAtTime(k == place ? 1 : 0, now, .4) }
  const occNow = (vOccT += 50) >= 250; if (occNow) vOccT = 0;
  for (const P of VC.peers.values()) {
    /* gone from the game, or silent for long: hang up */
    const vs = VC.vs[P.id];
    /* (a live connection is proof enough that they are there: a busy phone can go quiet for a while, so only a
       connection that is not up is hung up after 12 s without news; a connected one after 45 s) */
    const quiet = !vs ? 1e9 : Date.now() - Math.max(vs.at, VC.wokeAt || 0), up = P.pc.connectionState == 'connected';
    if (!LB.players.some(p => p.id == P.id)) { vDrop(P.id, 'left'); continue }
    /* a monster in this night: no voice link at all until the night is over */
    if (night) { const e = vEnt(P.id); if (e && e.mon) { vDrop(P.id, 'monster'); continue } }
    if (quiet > (up ? 45e3 : 12e3)) { vDrop(P.id, 'quiet'); continue }
    /* not connected for 20 s (never came up, or lost and ICE could not restart): hang up, try again in 10 s */
    if (P.pc.connectionState == 'connected') P.downAt = 0; else if (!P.downAt) P.downAt = Date.now();
    if (P.downAt && Date.now() - P.downAt > 20e3) { vFail(P); vDrop(P.id, 'down'); VC.vs[P.id].no = Date.now() - 50e3; continue }
    const r = vRule(P.id, Net.id), vol = pplGet(P.id, 'mv') ? 0 : pplGet(P.id, 'vol') ?? 1;
    let g = 0, fc = 16000, wet = 0, sp = 0;
    if (r == 'flat') g = 1;
    else if (r == 'near') {
      const e = vEnt(P.id);
      if (e) {
        const h = vHead(e), d = dist(ear, h);
        if (P.pan.positionX) { P.pan.positionX.setTargetAtTime(h[0], now, .04); P.pan.positionY.setTargetAtTime(h[1], now, .04); P.pan.positionZ.setTargetAtTime(h[2], now, .04) } else P.pan.setPosition(...h);
        /* louder near, quieter far (like a real voice), gone past the range */
        g = d < 1.5 ? 1 : 1.5 / (1.5 + .85 * (d - 1.5));
        g *= d > VOICE_R ? 0 : d > VOICE_R * .7 ? 1 - smooth(VOICE_R * .7, VOICE_R, d) : 1;
        /* air and leaves take the highs away with distance; walls, a hill and trunks muffle */
        if (occNow || !P.occ) P.occ = vOcc(ear, h);
        const o = P.occ;
        g *= Math.pow(.42, o.walls) * (o.hill ? .45 : 1) * (1 - Math.min(.35, o.trees * .035));
        fc = clamp(16000 * Math.exp(-d / 40), 2200, 16000) * Math.pow(.2, o.walls) * (o.hill ? .25 : 1) * (1 - Math.min(.5, o.trees * .05));
        fc = Math.max(260, fc);
        wet = (place == 'room' ? .42 : place == 'cave' ? .6 : .14 + .3 * Math.min(1, d / 30)) * (1 + .4 * o.walls);
        sp = 1;
      }
    }
    P.g = g * vol; P.rule = r;
    P.vol.gain.setTargetAtTime(P.g, now, .05);
    P.lp.frequency.setTargetAtTime(fc, now, .08);
    P.spat.gain.setTargetAtTime(sp, now, .05); P.flat.gain.setTargetAtTime(sp ? 0 : 1, now, .05);
    P.wet.gain.setTargetAtTime(sp ? wet : 0, now, .1);
    vSendOne(P);
    /* talking light: what actually comes through */
    P.an.getFloatTimeDomainData(P.buf); let s = 0; for (let i = 0; i < P.buf.length; i += 4) s += P.buf[i] * P.buf[i];
    const lv = Math.sqrt(s / (P.buf.length / 4)), talk = lv > .006 && P.g > .03;
    if (talk) P.talkAt = Date.now();
    const t2 = Date.now() - (P.talkAt || 0) < 350;
    if (t2 != P.talk) { P.talk = t2; vListUI() }
    if (night) { const e = vEnt(P.id); if (e && e.rig) e.rig.vo = t2 ? lv : 0 }   // their mouth moves with it (15-hands-face mouth)
  }
}
setInterval(() => { try { vTick() } catch (e) { console.warn('voice tick', e) } }, 50);
