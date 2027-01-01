/* ===== Proximity voice (owner msg 87) =====
   Talk to the people near you in the woods. Straight from player to player where that works (WebRTC, encrypted with
   DTLS-SRTP): the server passes the connection offers on, between adults in the same game, and hands out STUN and TURN
   addresses (server/chat.js). While it does not work, through the game's own server (96d-voice-relay), so whoever can play can
   talk. Which of the two carries your voice is decided for each person and each direction (vWay): straight only once their
   page says that it really gets something from yours ('d' in its 'vs', vHear), so a connection that was lost, never came up,
   or says it is up and carries nothing is not relied on for more than two or three seconds.
   - Where you hear people: in a night, from where they stand, louder near and quieter far (gone past ~40 m), with
     direction (HRTF), muffled and quieter through walls, a hill or a lot of trunks, and with the echo of the place
     you are in (the forest, inside a cabin or barn, a cave). In the lobby and on the results everyone hears everyone,
     plainly (a setting).
   - Who hears whom in a night: the living hunters are heard by the other people near them; a monster (any kind,
     alive or dead) is not a voice participant at all (owner msg 94: "they roar and that's it"): its voice is off for
     the night, it does not hear the hunters, and every page hangs up on it until the results (the server also
     refuses voice signalling to and from it); the dead say nothing until the night is over (owner msg 132) and still
     hear the living from where they watch. Two living people who both carry a walkie-talkie
     hear each other much farther, thin and crackling (96d-voice-walkie); close by it is the plain voice as ever.
   - Hold to talk (default; B, or the mic button on a phone), tap to start and tap to stop (owner msg 130), or an open
     mic that sends while you speak. Mute yourself,
     mute anyone, set anyone's volume (96f). Masking (96d) changes your voice before it leaves the device.
   - What you would not be heard by is not even sent (that connection carries silence).
   - Live, not recorded then sent (owner msg 100): the connection and the track stay up the whole game and only the
     gate (an AudioWorklet, 96d) turns your voice up and down, sample by sample. Each connection carries one track
     for its whole life (its own gain decides whether your voice goes into it): a track that appeared or changed
     mid-call (the old way, on the first press of push to talk) made the listener's jitter buffer jump to 1.5 s and
     hold the voice back a second or more for a long time after (and so did any pause in the packets: a silent
     source keeps them coming; a listener that still sees its jitter buffer swollen after a pause from the other side,
     a hidden page say, makes the connection again, vJb). Opus goes out in 10 ms packets while you talk and
     skips silence (about 5 tiny packets a second then, so a full game of quiet players costs next to nothing);
     the listener asks for the smallest jitter buffer; push to talk acts within 3 ms.
   - Everybody is equally loud, whatever their microphone (96d-voice-level): a leveller for each voice as it comes in, a
     limiter for all of them together. The distance, walls and sliders work between the two. While somebody near you talks
     the wind and the music step back a little (60-audio auDuck).
   - The microphone is open only while you talk (vMicWant, vMicTick): from the press to letting go (or to the second
     tap), or all the time with an open mic that is not muted. Never by itself, never when dead, away or out of the
     game. An open microphone shows the recording light, and on a phone (or a Bluetooth headset) it turns all sound
     into call sound.
     The echo-cancel loop (vOut), which costs the listener 65-100 ms, runs only where and while it is needed.
     scripts/test-voice-latency.mjs measures it end to end. */
const VC = {live: false, peers: new Map(), mic: null, micAsk: null, micGen: 0, usedAt: 0, chain: null, talk: false, ptt: false, selfMute: false, level: 0, floor: .004,
  ice: null, iceAt: 0, err: '', fail: {}, ctx: null, bus: null, wetIn: null, conv: null, env: 'none', vs: {}, saidAt: 0, worklet: null, loop: null, out: null, lim: null, wOk: false, lev: {}};
const VOICE_R = 90;                       // metres: beyond this you hear nobody
/* how loud a voice is at d metres (owner message 268: louder close by, fading off, and farther): right beside you stronger than
   you hear yourself, half of that nine metres off, a call from fifty still made out, then it sinks away to nothing at VOICE_R */
const voiceNear = d => d >= VOICE_R ? 0 : 1.35 / (1 + max(0, d - 1.5) / 7.5) * (1 - smooth(VOICE_R * .45, VOICE_R, d));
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
  if (ageState() != 'a') return 'Answer one question first: are you 18 or older?';
  if (VC.banned) return 'Voice chat is closed to you after reports from other players.';
  if (!vcs('voice')) return 'Voice chat is off.';
  if (!window.RTCPeerConnection && VC.iceAt && !VR.ok) return 'This browser has no voice chat. Try another one.';
  return '';
}

/* a connection's state, also where the browser does not say it itself (Firefox before 113) */
const vConn = pc => pc.connectionState || ({checking: 'connecting', completed: 'connected'}[pc.iceConnectionState] || pc.iceConnectionState);

/* ---------- Opus as live as it goes (applied to the other side's description: it sets how we encode) ----------
   10 ms packets (ptime; half the default's wait per packet and a shorter encoder look-ahead), in-band FEC for lost
   packets. DTX (usedtx): while the gate is shut the encoder sends only a sign of life now and then (2.6 kb/s where
   the full rate was 50). The clock of the packets runs on, so the listener's jitter buffer stays small, and the first
   sound after silence goes out at once: measured as fast as without it. Voices are mono at 32 kb/s; the echo-cancel
   loop keeps stereo (the directions) at a high rate and runs without DTX (it never leaves the device, and the echo
   canceller likes an even stream). */
function vOpus(sdp, loop) {
  const m = /a=rtpmap:(\d+) opus\/48000/i.exec(sdp); if (!m) return sdp;
  const pt = m[1], want = {minptime: 10, useinbandfec: 1, usedtx: loop ? 0 : 1, stereo: loop ? 1 : 0, 'sprop-stereo': loop ? 1 : 0, maxaveragebitrate: loop ? 192000 : 32000};
  const fm = new RegExp('a=fmtp:' + pt + ' ([^\\r\\n]*)');
  const set = cur => { const o = {}; for (const kv of cur.split(';')) { const [k, v] = kv.split('='); if (k && k.trim()) o[k.trim()] = v } Object.assign(o, want); return Object.entries(o).map(([k, v]) => k + '=' + v).join(';') };
  sdp = fm.test(sdp) ? sdp.replace(fm, (a, cur) => 'a=fmtp:' + pt + ' ' + set(cur)) : sdp.replace(m[0], m[0] + '\r\na=fmtp:' + pt + ' ' + set(''));
  /* the packet length for the audio section (a media-level line) */
  sdp = sdp.replace(/a=ptime:\d+\r?\n/g, '').replace('a=fmtp:' + pt + ' ', 'a=ptime:10\r\na=fmtp:' + pt + ' ');
  return sdp;
}
const vSdp = (d, loop) => d && d.sdp ? {type: d.type, sdp: vOpus(d.sdp, loop)} : d;
/* the listener's side: the smallest jitter buffer the network allows (the browser still grows it on a bad line) */
function vFast(r) { if (!r) return; try { if ('jitterBufferTarget' in r) r.jitterBufferTarget = 0; else if ('playoutDelayHint' in r) r.playoutDelayHint = 0 } catch (e) {} }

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
/* all the voices' volume: their slider and the one for everything (1: normal) */
const vVol = () => clamp(+vcs('vol') || 0, 0, 2) * S.vol / VOL_ALL;
/* the last step before the speakers: no sample too loud. The worklet as soon as it is there; until then, and where there is
   none, the browser's own compressor (what it adds by itself is taken off again) with a hard stop behind it */
function vLimSet() {
  const c = VC.ctx, old = VC.lim; let a, z;
  if (VC.wOk) try { a = z = new AudioWorkletNode(c, 'gw-lim', {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', processorOptions: {top: VLEV.top}}) } catch (e) { VC.wOk = false }
  if (!a) {
    a = c.createDynamicsCompressor(); a.threshold.value = -8; a.knee.value = 0; a.ratio.value = 20; a.attack.value = .002; a.release.value = .12;
    const g = c.createGain(); g.gain.value = Math.pow(10, -.6 * 7.6 / 20); a.connect(g); g.connect(z = c.createWaveShaper());
    z.curve = new Float32Array(201).map((_, i) => clamp(i / 100 - 1, -VLEV.top, VLEV.top));
  }
  VC.bus.connect(a); z.connect(VC.out); VC.lim = {a, z}; if (old) try { VC.bus.disconnect(old.a); old.z.disconnect() } catch (e) {}
}
/* the leveller of one voice, in front of everything else in its chain. How loud they talk is remembered (VC.lev) */
function vLevSet(P) {
  const c = VC.ctx, old = P.lev, k = pplKey(P.id), o = {to: VLEV.to, guess: VLEV.guess, known: VC.lev[k] ?? null}; P.lc = null; P.lev = null;
  if (VC.wOk) try {
    P.lev = new AudioWorkletNode(c, 'gw-level', {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: o});
    P.lev.port.onmessage = e => { VC.lev[k] = e.data.L };
  } catch (e) { P.lev = null }
  if (!P.lev) { P.lc = new (vLevelCore())(c.sampleRate, o.to, o.guess, o.known); P.lev = c.createGain(); P.lev.gain.value = P.lc.out }
  P.an.fftSize = P.lc ? 2048 : 512; P.buf = new Float32Array(P.an.fftSize);
  P.lev.connect(P.lp); if (P.wn) P.lev.connect(P.wn); P.inn.connect(P.lev); vLevEnd(P, old);
}
function vLevEnd(P, n) { if (!n) return; try { P.inn.disconnect(n) } catch (e) {} try { n.disconnect(); if (n.port) { n.port.postMessage({end: 1}); n.port.onmessage = null } } catch (e) {} }
function vBus() {
  if (VC.bus || !AU.ctx) return VC.bus;
  const c = VC.ctx = AU.ctx;
  VC.bus = c.createGain(); VC.bus.gain.value = vVol(); VC.out = c.createGain(); VC.lim = null; VC.wOk = false; vLimSet();
  try { vWorklet(c).then(() => { if (VC.ctx !== c) return; VC.wOk = true; vLimSet(); if (VC.wOk) for (const P of VC.peers.values()) vLevSet(P) }, () => {}) } catch (e) {}
  /* your voice on its way out (the gate feeds it; every connection takes it through its own gain, vSendOne) */
  VC.sendBus = c.createGain();
  /* a source that never stops, so the connections keep running (on silence) while no microphone is open: a pause
     in the sound itself makes the listener's jitter buffer jump to 1.5 s when they start again */
  try { VC.keep = c.createConstantSource(); VC.keep.offset.value = 0; VC.keep.connect(VC.sendBus); VC.keep.start() } catch (e) {}
  VC.wetIn = c.createGain();
  /* forest: trunks scattered around (sparse echoes), a long soft tail; a cabin or barn: close walls, short and bright; a cave: stone, long and dense */
  const R = (n, a, b, g) => Array.from({length: n}, () => [a + Math.random() * (b - a), g * (.4 + Math.random() * .6)]);
  VC.conv = {
    forest: [vIR(c, 1.7, R(14, .012, .11, .35), 2.2, .55), 0],
    room: [vIR(c, .5, R(18, .002, .022, .6), 5, .8), 0],
    cave: [vIR(c, 2.9, R(22, .01, .08, .5), 1.2, .4), 0]};
  for (const k in VC.conv) { const cv = c.createConvolver(); cv.buffer = VC.conv[k][0]; const g = c.createGain(); g.gain.value = 0; VC.wetIn.connect(g); g.connect(cv); cv.connect(VC.bus); VC.conv[k] = {cv, g} }
  /* the way out: straight to the speakers unless the echo-cancel loop takes over (vRoute) */
  VC.direct = c.createGain(); VC.out.connect(VC.direct); VC.direct.connect(c.destination);
  vOut();
  return VC.bus;
}
/* where the voices come out: straight to the speakers, or through a local WebRTC loop so the browser's echo cancelling
   hears them and keeps them out of your microphone. The loop costs time (65-85 ms: a second encode and jitter buffer),
   so it is used only where, and only while, it is needed (vLoopNeed, vRoute):
   - not where the browser's echo cancelling already covers everything it plays: Chrome on a computer (VC.ecAll;
     scripts/test-voice-echo.mjs: plain Web Audio comes back 46 dB quieter, as good as through the loop). Should the
     others' voices be heard in the microphone all the same, the loop comes on (the echo watch, voiceGateWorklet);
   - not with headphones (VC.hp: nothing from the speakers reaches the microphone);
   - with push to talk only while you hold the key: until then nothing of your microphone goes out. The loop stays
     connected for a while after you last talked and is switched into, so the next press loses nothing (the echo
     canceller has it within 0.3 s). */
/* where a voice leaves Web Audio for a connection. A browser never lets go of one of these before the page closes, however it is
   ended, and everybody who came, left or connected anew took another: so those no longer needed are kept and used again */
const vDst = c => { const L = VC.dsts || (VC.dsts = []), i = L.findIndex(d => d.context === c); return i < 0 ? c.createMediaStreamDestination() : L.splice(i, 1)[0] };
const vDstOff = d => { if (d) (VC.dsts || (VC.dsts = [])).push(d) };
const LOOP_WARM = 30e3;
const vLoopNeed = () => !!(vcs('ec') && VC.live && (VC.mic || Date.now() - VC.usedAt < LOOP_WARM) && window.RTCPeerConnection && (VC.echo || !(VC.ecAll || VC.hp)));
function vOut() {
  const c = VC.ctx; if (!c || !VC.bus) return;
  const need = vLoopNeed();
  if (need == !!VC.loop) { vRoute(); return }
  if (!need) { vLoopOff(); return }
  const L = VC.loop = {a: new RTCPeerConnection(), b: new RTCPeerConnection(), dst: vDst(c), inn: c.createGain(), el: new Audio(), on: false};
  L.el.autoplay = true; L.inn.gain.value = 0; VC.out.connect(L.inn); L.inn.connect(L.dst); if (VC.keep) VC.keep.connect(L.dst);
  L.a.onicecandidate = e => e.candidate && L.b.addIceCandidate(e.candidate).catch(() => {});
  L.b.onicecandidate = e => e.candidate && L.a.addIceCandidate(e.candidate).catch(() => {});
  L.a.onconnectionstatechange = () => { if (VC.loop === L) { if (L.a.connectionState == 'failed') { L.dead = true; vRoute(true) } else vRoute() } };
  L.b.ontrack = e => { vFast(e.receiver); L.el.srcObject = e.streams[0] || new MediaStream([e.track]); L.el.play().catch(() => {}) };
  L.a.addTrack(L.dst.stream.getAudioTracks()[0], L.dst.stream);
  /* keep it stereo (the direction of voices) and clear, in 10 ms packets */
  const st = s => vOpus(s, true);
  (async () => { try { const o = await L.a.createOffer(); await L.a.setLocalDescription(o); await L.b.setRemoteDescription({type: 'offer', sdp: st(o.sdp)}); const a = await L.b.createAnswer(); await L.b.setLocalDescription(a); await L.a.setRemoteDescription({type: 'answer', sdp: st(a.sdp)}) } catch (e) { L.dead = true; if (VC.loop === L) vRoute(true) } })();
}
function vLoopOff() {
  const L = VC.loop; if (!L) return;
  VC.loop = null; VC.direct.gain.setTargetAtTime(1, VC.ctx.currentTime, .004);
  try { VC.out.disconnect(L.inn); L.inn.disconnect(); if (VC.keep) VC.keep.disconnect(L.dst) } catch (e) {}
  L.a.close(); L.b.close(); L.el.srcObject = null; vDstOff(L.dst);
}
/* straight out, or through the loop, right now. Into the loop at once (what was said up to now has been heard, the
   rest follows through the loop); back out of it when nobody is heard, so no word is heard twice. */
function vRoute(now) {
  const L = VC.loop; if (!L || !VC.direct) return;
  const want = !L.dead && L.a.connectionState == 'connected' && vMicWant();
  if (want == L.on) { L.offAt = 0; return }
  if (!want && !now && !L.dead) {
    L.offAt = L.offAt || Date.now();
    if (Date.now() - L.offAt < 4000 && [...VC.peers.values()].some(P => P.talk)) return;
  }
  L.on = want; L.offAt = 0;
  const t = VC.ctx.currentTime; L.inn.gain.setTargetAtTime(want ? 1 : 0, t, .004); VC.direct.gain.setTargetAtTime(want ? 0 : 1, t, .004);
}
/* Chrome on a computer cancels the echo of everything it plays, not only of calls (it says which kinds it knows since
   the version that lets a page ask, which is newer than that). Phones do not say, so they keep the loop. */
function vEcWide(kinds) {
  if (!Array.isArray(kinds)) return false;
  const u = navigator.userAgentData;
  return kinds.includes('remote-only') && !!u && !u.mobile && /^(Windows|macOS|Linux)$/.test(u.platform || '');
}
/* the safety net while the voices go straight out: does the microphone hear them? The gate worklet compares what is
   played with what the microphone hears (96d, the echo watch), on the audio thread; if it is an echo, the loop is used
   from then on. (People talking over each other do not match.) */
const vEchoWatch = () => !!(vcs('ec') && !VC.echo && !(VC.loop && VC.loop.on));

/* headphones or a headset in use (by the names of the default output and of the microphone; only names that cannot
   be a loudspeaker: a phone's "Speakerphone" and "Headset earpiece" are not taken as headphones) */
const vHpRe = /head ?phones?|head ?set|ear ?phones?|ear ?buds?|airpods|earpods|in-ear|\bbuds|arctis|kraken|hyperx cloud|astro a\d/i;
const vIsHp = l => !!l && vHpRe.test(l) && !/speaker|earpiece/i.test(l);
async function vPhones() {
  try {
    const ds = await navigator.mediaDevices.enumerateDevices(), outs = ds.filter(d => d.kind == 'audiooutput');
    const out = outs.find(d => d.deviceId == 'default') || (outs.length == 1 ? outs[0] : null), mic = VC.mic && VC.mic.st.getAudioTracks()[0];
    const hp = vIsHp(out && out.label) || vIsHp(mic && mic.label);
    if (hp != !!VC.hp) { VC.hp = hp; vOut() }
  } catch (e) {}
}
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => { const m = VC.mic; if (!m) return; vPhones(); if (m.st.getAudioTracks()[0].readyState == 'ended') vMicStop() });   // (a headset that went away without saying so: the next one is opened by itself, vMicTick)

/* ---------- the microphone ---------- */
/* the audio clock may have been stopped (the page was hidden, 97-life; 'interrupted' on an iPhone by a call): run it again while the page is seen.
   The game's own sound stays down until Resume (its master volume, not this clock). */
function vWake() {
  const c = VC.ctx || (typeof AU != 'undefined' && AU.ctx);
  if (c && c.state != 'running' && c.state != 'closed' && !document.hidden) try { c.resume().catch(() => {}) } catch (e) {}
}
/* the voice chain: the mask, then the gate. Made once and kept; a microphone is plugged into it and out again, so
   opening one costs no more than the device itself needs. */
function vWorklet(c) { return VC.worklet = VC.worklet || c.audioWorklet.addModule(URL.createObjectURL(new Blob([voiceMaskSrc()], {type: 'text/javascript'}))) }
function vChain() { return VC.chain = VC.chain || vChainMake() }
async function vChainMake() {
  const c = AU.ctx, C = {mask: null, gate: null, an: null, gw: false}; vBus();
  const node = (name, ins, o) => new AudioWorkletNode(c, name, {numberOfInputs: ins, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: o});
  const high = () => { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 85; return f };
  C.hp = high(); C.hpD = high();
  try {
    await vWorklet(c);
    /* masking runs on your own voice before anything is sent */
    C.mask = node('gw-mask', 1, {mode: vcs('mask')}); C.mask.connect(C.hp);
    /* the gate: on the audio thread, listening to the raw microphone (ahead of the mask), and to what is played */
    C.gate = node('gw-gate', 3, vGateSet()); C.hp.connect(C.gate, 0, 0); C.hpD.connect(C.gate, 0, 1); VC.out.connect(C.gate, 0, 2);
    C.gate.port.onmessage = e => vGateMsg(e.data); C.gw = true;
  } catch (e) {   // no AudioWorklet: no mask, and the old way (a check every 50 ms)
    if (C.mask) try { C.mask.disconnect() } catch (_) {}
    C.mask = null; C.gate = c.createGain(); C.gate.gain.value = 0; C.hp.connect(C.gate); C.an = c.createAnalyser(); C.an.fftSize = 1024; C.hp.connect(C.an);
  }
  C.head = C.mask || C.hp; VC.maskNode = C.mask;
  C.gate.connect(VC.sendBus);
  return C;
}
/* why there is no microphone, and what to do about it here: one sentence */
const MIC_TAKEN = 'Another app is using the microphone. Close it, then try again.';
function vMicWhy(e) {
  const u = navigator.userAgent, n = e && e.name || '', msg = e && e.message || '', ios = /iP(hone|ad|od)/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1, and = /Android/.test(u), ff = /Firefox|FxiOS/.test(u);
  const app = /FBAN|FBAV|Instagram|Snapchat|Twitter|musical_ly|BytedanceWebview|Line\/|; wv\)/.test(u);
  if (n == 'NotFoundError' || n == 'OverconstrainedError') return 'No microphone found. Plug one in, or use headphones that have one.';
  if (n == 'NotReadableError' || n == 'AbortError') return MIC_TAKEN;
  if (app) return 'The microphone is blocked in this app. Open the game in ' + (ios ? 'Safari' : 'Chrome') + ' to talk.';
  if (!navigator.mediaDevices || n != 'NotAllowedError' && n != 'SecurityError') return 'This browser gives the game no microphone. Try another browser to talk.';
  if (/dismissed/i.test(msg)) return 'The microphone is still blocked. Press again, and pick Allow.';
  if (/system/i.test(msg)) return 'The microphone is blocked for this browser. Allow it in your ' + (and ? 'phone' : 'computer') + '\'s privacy settings.';
  if (ios && /CriOS|FxiOS|EdgiOS/.test(u)) return 'The microphone is blocked. Open Settings, find this browser, switch Microphone on, then try again.';
  if (ios && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) return 'The microphone is blocked. Close the game, open it again, and pick Allow.';
  if (ios) return 'The microphone is blocked. Tap the button beside the address, then Website Settings, and allow it.';
  if (/^((?!Chrome|Chromium|Edg|Android).)*Safari/.test(u)) return 'The microphone is blocked. In the Safari menu open Settings for this website, and allow it.';
  if (matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches && and) return 'The microphone is blocked. Open ' + location.hostname + ' in the browser, tap the icon beside the address, and allow it.';
  return 'The microphone is blocked. ' + (and ? 'Tap' : 'Click') + ' the ' + (ff ? 'lock' : 'icon') + ' beside the address and allow it, then try again.';
}
async function vMic() {
  vWake();
  if (VC.mic) return true;
  if (!VC.live || !vMicWant()) return false;   // nobody is about to talk: it stays closed
  if (VC.micAsk) return VC.micAsk;
  const ask = VC.micAsk = vMicOpen(VC.micGen).catch(() => false);
  vMeUI();
  const r = await ask;
  if (VC.micAsk === ask) { VC.micAsk = null; vMeUI() }
  return r;
}
/* gen: opening can take long (the browser asks first, a slow phone). If voice was switched off or the game left in
   the meantime (vMicStop counts VC.micGen up), or the key let go of, the microphone is let go of the moment it comes. */
async function vMicOpen(gen) {
  audioInit(); const c = AU.ctx; if (!c) { VC.err = 'No sound on this device.'; return false }
  const chain = vChain(), off = () => gen != VC.micGen || !VC.live, gone = () => off() || !vMicWant();
  let st;
  try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1}}) }
  catch (e) { if (off()) return false; VC.micNo = true; VC.ptt = VC.down = false; VC.err = vMicWhy(e); vTip(VC.err); return false }
  const drop = () => { for (const t of st.getTracks()) t.stop(); return false };
  if (gone()) return drop();
  let C, src;
  try { C = await chain; if (gone()) return drop(); src = c.createMediaStreamSource(st); src.connect(C.head); src.connect(C.hpD) }
  catch (e) { if (!C) VC.chain = null; VC.micNo = true; VC.ptt = VC.down = false; VC.err = 'The microphone could not be started. Try again.'; vTip(VC.err); return drop() }
  /* unplugged, or taken by a phone call: let go of it (the next use opens the one there is then) */
  const tr = st.getAudioTracks()[0]; tr.onended = () => { if (VC.mic && VC.mic.st === st) vMicStop() };
  /* (a call, or another app, can take it without ending it: it only goes silent) */
  tr.onmute = () => setTimeout(() => { if (tr.muted && VC.mic && VC.mic.st === st && vMicWant()) vTip(VC.err = MIC_TAKEN) }, 1200);
  tr.onunmute = () => { if (VC.err == MIC_TAKEN) { VC.err = ''; vMeUI() } };
  if (vcs('mask') != 'off' && !C.mask) vTip('This browser cannot change your voice. They hear your own.');
  /* echo cancelling that covers every sound the browser or the device plays makes the loop (vOut) unnecessary. Asking
     for it takes a moment, so your voice is not held up for it. */
  VC.ecAll = false; let all = false;
  try { const ec = tr.getCapabilities && tr.getCapabilities().echoCancellation; all = Array.isArray(ec) && ec.includes('all'); VC.ecAll = all || vEcWide(ec) } catch (e) {}
  if (all) tr.applyConstraints({echoCancellation: 'all', noiseSuppression: true, autoGainControl: true}).then(() => tr.getSettings().echoCancellation == 'all', () => false)
    .then(ok => { if (!ok && VC.mic && VC.mic.st === st) { VC.ecAll = vEcWide(['remote-only']); vOut() } });
  VC.mic = {st, src, an: C.an, gate: C.gate, gw: C.gw, hp: C.hp, hpD: C.hpD, head: C.head, at: Date.now(), buf: new Float32Array(1024), sent: ''};
  VC.err = ''; VC.usedAt = Date.now();
  vTalkTick(); vOut(); vSendAll(); vPhones(); vMeUI();
  return true;
}
/* the microphone off: the track is stopped (the recording light goes out), and one still being opened is not taken */
function vMicStop() {
  VC.micGen++; VC.micAsk = null;
  const m = VC.mic; if (!m) return;
  const said = VC.talk; VC.mic = null; VC.talk = false; VC.level = 0; if (said) vSay(true);
  for (const t of m.st.getTracks()) t.stop();
  try { m.src.disconnect() } catch (e) {}
  if (m.gw) m.gate.port.postMessage(vGateSet()); else m.gate.gain.setTargetAtTime(0, m.gate.context.currentTime, .02);
  vOut(); vSendAll(); vMeUI();
}
/* may the microphone be on right now: while you talk (the key or the button held, or tapped on), or with an open mic
   that is not muted. Never on a page nobody sees, nor for the dead (owner msg 132). */
const vMicWant = () => !document.hidden && !chatDead() && (vcs('mode') == 'open' ? !VC.selfMute : VC.ptt);
/* every tick: an open mic opens by itself (a refused one waits for a tap on the mic button); push to talk opens it on
   the press (vPttDown; here only if it was unplugged while you talk). It stays ready for some seconds after you let go, with nothing
   sent, so an answer never waits for the device to start again (on a phone or a Bluetooth headset that can swallow a
   first word). When you may not be heard at all (dead, muted, another window) it closes as soon as the gate has faded
   your last word out. */
let MIC_TAIL = 12000;
const vMicTail = () => VC.selfMute || chatDead() || !document.hasFocus() || vcs('mode') == 'open' ? 250 : MIC_TAIL;
function vMicTick() {
  /* the key is down and the microphone gives nothing at all, not even the hiss of the room: its own switch, or another device */
  if (VC.mic && VC.talk && VC.mic.gw && VC.level < 1e-6) { VC.mic.none = (VC.mic.none || 0) + 1; if (VC.mic.none == 80) vTip('No sound from your microphone. Is it muted or switched off?') } else if (VC.mic && VC.level > 1e-6) VC.mic.none = 0;
  if (VC.ptt && chatDead()) vPttEnd();   // dying ends it (tapped on, it would go on by itself when the night is over)
  if (VC.askOut && VC.mic && Date.now() - VC.mic.at > 1000) { if (!document.hasFocus()) vPttEnd(); VC.askOut = false }   // it was another window after all
  const want = vMicWant(), now = Date.now();
  if (want) VC.usedAt = now;
  if (VC.mic && !want && now - VC.usedAt > vMicTail()) vMicStop();
  else if (want && !VC.mic && !VC.micAsk && !VC.micNo) vMic();
  if (VC.loop && !VC.mic) vOut();        // the echo-cancel loop goes a while after it
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { vPttEnd(); if (VC.mic || VC.micAsk) vMicStop() } if (VC.live) vSay(true) });
/* another network (Wi-Fi to mobile data): look for a new way at once, instead of waiting for the old one to be given up */
{ const n = navigator.connection; let was = n && n.type; const go = () => { if (VC.live) for (const P of VC.peers.values()) if (P.on && P.up) try { P.pc.restartIce() } catch (e) {} };
  if (n && n.addEventListener) n.addEventListener('change', () => { if (n.type != was) { was = n.type; go() } }); addEventListener('online', go) }
function vMaskSet(v) { vcSet('mask', v); if (VC.maskNode) VC.maskNode.port.postMessage({mode: v}) }
/* talking: push to talk held, or an open mic hearing your voice. The gate worklet decides (96d); this tells it the
   mode and whether you may be heard at all, and hears back when you start and stop. */
function vGateSet() { return {mode: vcs('mode') == 'open' ? 'open' : 'ptt', ptt: !!VC.ptt, en: !!(VC.live && VC.mic && !VC.selfMute && !document.hidden && !chatDead()), sens: +vcs('sens'), ew: vEchoWatch()} }
function vGateMsg(d) {
  if ('lv' in d) VC.level = VC.mic ? d.lv : 0;
  if (d.echo && vEchoWatch()) { VC.echo = true; vOut() }
  if (d.talk && !VC.mic) return;   // said just before the microphone was closed
  if ('talk' in d && d.talk != VC.talk) { VC.talk = d.talk; vSay(true); vMeUI() }
}
function vLevel() {
  const m = VC.mic; if (!m || !m.an) return VC.level || 0;
  m.an.getFloatTimeDomainData(m.buf); let s = 0; for (const v of m.buf) s += v * v; return Math.sqrt(s / m.buf.length);
}
let vHold = 0;
function vTalkTick() {
  const m = VC.mic; let talk = false;
  if (m && m.gw) {
    /* only what changed goes to the audio thread */
    const o = vGateSet(), k = JSON.stringify(o);
    if (k != m.sent) { m.sent = k; m.gate.port.postMessage(o) }
    return;
  }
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

/* a stream on its way into Web Audio waits in a small queue. What piles up in it while the page is busy (loading, a
   voice just connecting) stays: the voice is late by that much from then on (measured: 10-40 ms). A new source node
   starts with an empty queue, so one is made once a connection has settled, and again after the audio clock was held
   up (vStall: a hiccup, a page that was hidden), in a quiet moment so nobody hears it. */
function vSrcIn(P) { const n = VC.ctx.createMediaStreamSource(P.st), old = P.src; n.connect(P.inn); P.src = n; if (old) try { old.disconnect() } catch (e) {} }
function vMicSrc() {
  const m = VC.mic, n = m.gate.context.createMediaStreamSource(m.st), old = m.src;
  n.connect(m.head || m.hp); n.connect(m.hpD); m.src = n; try { old.disconnect() } catch (e) {}
}
const vLag = {min: 1e12, was: 1e12, n: 0, at: 0, stalls: 1};
function vStall() {
  /* how far the audio clock is behind the real one: the least in 2 seconds, against the 2 seconds before */
  const L = vLag; L.min = Math.min(L.min, performance.now() - VC.ctx.currentTime * 1000);
  if (++L.n >= 40) { if (L.min > L.was + 8) { L.stalls++; L.at = Date.now() } L.was = L.min; L.min = 1e12; L.n = 0 }
  const m = VC.mic;
  if (Date.now() - L.at < 3000) return;
  if (m && m.gw && !VC.talk && m.stalls != L.stalls && Date.now() - m.at > 3000) { m.stalls = L.stalls; vMicSrc() }
}

/* ---------- connections, one per person (perfect negotiation: the one with the larger id gives way) ---------- */
/* A person's place here (P) is there as long as they are, whatever becomes of the connection to them: their voice's way through
   the leveller, the walls and the distance to the speakers, where it comes in straight or through the server (P.inn). The
   connection in it (P.pc) is made, dropped and made again (vLink, vUnlink); P.on says that there is one. */
const V_NONE = {connectionState: 'none', signalingState: 'closed', getStats: async () => new Map(), close() {}};
/* wait: whoever calls makes the connection */
function vPeer(id, wait) {
  let P = VC.peers.get(id); if (P) return P;
  const c = vBus() && VC.ctx; if (!c) return null;
  P = {id, pc: V_NONE, on: false, polite: Net.id > id, at: Date.now(), up: 0, talk: false, g: 0, rule: '', send: null, way: '', tries: 0, nextAt: 0, sid: '', rsid: ''};
  VC.peers.set(id, P);
  /* sound in: the voice, its leveller, its filter (distance and walls), its volume, then flat or from where they stand, plus echo */
  P.inn = c.createGain();
  P.lp = c.createBiquadFilter(); P.lp.type = 'lowpass'; P.lp.frequency.value = 16000; P.lp.Q.value = .5;
  P.vol = c.createGain(); P.vol.gain.value = 0;
  P.pan = c.createPanner(); P.pan.panningModel = 'HRTF'; P.pan.distanceModel = 'linear'; P.pan.rolloffFactor = 0; P.pan.refDistance = 1; P.pan.maxDistance = 1e4;
  P.spat = c.createGain(); P.spat.gain.value = 0; P.flat = c.createGain(); P.flat.gain.value = 0; P.wet = c.createGain(); P.wet.gain.value = 0;
  P.lp.connect(P.vol); P.vol.connect(P.pan); P.pan.connect(P.spat); P.spat.connect(VC.bus); P.vol.connect(P.flat); P.flat.connect(VC.bus); P.vol.connect(P.wet); P.wet.connect(VC.wetIn);
  P.an = c.createAnalyser(); P.an.fftSize = 512; P.inn.connect(P.an); vLevSet(P);   // (P.an hears them as they come in: the talking light and vStall do not go by how loud they are played)
  if (!wait && vIceIn()) vLink(P);
  vSendOne(P);
  return P;
}
/* the addresses to connect through are here (or do not come): a connection made without them could not use the relay */
const vIceIn = () => !!VC.ice || Date.now() - (VC.iceAsk || 0) > 3000;
/* asked: made in answer to their offer, so it does not ask for one (asking back would make them start over, and
   them us, for ever) */
function vLink(P, asked) {
  vUnlink(P); if (!window.RTCPeerConnection) return;
  const c = VC.ctx, id = P.id; let pc;
  try { pc = new RTCPeerConnection({iceServers: VC.ice || [{urls: 'stun:stun.l.google.com:19302'}]}) } catch (e) { P.nextAt = Date.now() + 60e3; return }   // (switched off in this browser)
  Object.assign(P, {pc, on: true, sid: rid(6), rsid: '', making: false, ignore: false, up: 0, downAt: 0, linkAt: Date.now(), offAt: Date.now(), jb: null, jbHigh: 0, gapAt: 0, hear: undefined, rx: null, miss: 0, sd1: false});
  /* sound out: this connection's own track for its whole life, your voice through its gain (0: they get silence) */
  P.sg = c.createGain(); P.sg.gain.value = 0; P.sd = vDst(c); VC.sendBus.connect(P.sg); P.sg.connect(P.sd);
  P.trk = P.sd.stream.getAudioTracks()[0];
  pc.ontrack = e => {
    if (P.pc !== pc) return;
    vFast(e.receiver);
    const st = e.streams[0] || new MediaStream([e.track]);
    /* Chrome only lets a remote stream into Web Audio while a media element plays it (muted) */
    P.el = P.el || new Audio(); P.el.muted = true; P.el.srcObject = st; P.el.play().catch(() => {});
    P.st = st; vSrcIn(P);
  };
  pc.onicecandidate = e => { if (P.pc === pc) vSig(P, {c: e.candidate ? e.candidate.toJSON() : null}) };
  pc.onnegotiationneeded = async () => { try { P.making = true; VC.negs = (VC.negs || 0) + 1; await pc.setLocalDescription(); if (P.pc === pc) vOffer(P) } catch (e) {} finally { P.making = false } };
  pc.onconnectionstatechange = pc.oniceconnectionstatechange = () => {
    const s = vConn(pc); if (P.pc !== pc || s == P.was) return; P.was = s;
    if (s == 'connected') { P.up = Date.now(); P.tries = 0; if (VC.fail[id]) { delete VC.fail[id]; vListUI() } }
    if (s == 'failed') { try { pc.restartIce() } catch (e) { vRelink(P, 'failed') } }
    vSendOne(P);
  };
  /* the impolite side starts: one two-way audio line */
  if (!P.polite) { P.tr = pc.addTransceiver(P.trk, {direction: 'sendrecv', streams: [P.sd.stream]}); P.send = P.tr.sender }
  else if (!asked) vSig(P, {hi: 1});     // the polite side asks for an offer (and replaces a stale connection over there)
  vSendOne(P);
}
const vOffer = P => { P.offAt = Date.now(); vSig(P, {sdp: P.pc.localDescription.toJSON ? P.pc.localDescription.toJSON() : {type: P.pc.localDescription.type, sdp: P.pc.localDescription.sdp}}) };
function vUnlink(P) {
  if (!P.on) return;
  const pc = P.pc; P.on = false; P.pc = V_NONE; P.was = ''; P.send = P.tr = null; P.st = null; P.hear = false;
  try { pc.close() } catch (e) {}
  if (P.src) { try { P.src.disconnect() } catch (e) {} P.src = null }
  try { VC.sendBus.disconnect(P.sg); P.sg.disconnect() } catch (e) {}
  vDstOff(P.sd);
  P.sg = P.sd = P.trk = null; if (P.el) { P.el.srcObject = null; P.el = null }
}
/* the last few hang-ups and why, for looking into a voice that would not stay up */
function vNote(P, why) { (VC.drops = VC.drops || []).push([P.id, why || '', Math.round((Date.now() - (P.linkAt || P.at)) / 1e3)]); if (VC.drops.length > 12) VC.drops.shift() }
/* the connection again from the start, now or after a while. Their place here stays, and what comes through the server goes on */
function vRelink(P, why, wait, asked) { vNote(P, why); if (wait) { vUnlink(P); P.nextAt = Date.now() + wait } else vLink(P, asked); vSendOne(P) }
/* every connection has its own id (s): a message from a connection the other side has since replaced starts afresh */
function vSig(P, d) { if (Net.kind == 'online') Net.send('rtc', {to: P.id, d: {...d, s: P.sid}}) }
async function vSignal(m) {
  if (!VC.live || !m.d || !LB.players.some(p => p.id == m.from)) return;
  /* only an offer or a request for one starts a connection; stray candidates of an old one are ignored */
  const d = m.d, offer = !!(d.sdp && d.sdp.type == 'offer'), start = offer || !!d.hi;
  let P = VC.peers.get(m.from); if (!P && !start) return;
  P = P || vPeer(m.from, 1); if (!P) return;
  if (P.on && d.s && P.rsid && P.rsid != d.s) { if (!start) return; vRelink(P, 'renew', 0, offer) }
  else if (!P.on) { if (!start) return; vLink(P, offer); if (!P.on) return }
  /* (which connection of theirs this is, told by an offer, an answer or a request; a late network address of their old
     one must not be taken for it: the answer that follows would then be refused) */
  if (!P.rsid) { if (d.s && (d.sdp || d.hi)) P.rsid = d.s; else if (d.s) return }
  const pc = P.pc;
  /* a fresh connection on their side: ours (made just now if needed) offers; one that went out before they could hear it goes out again */
  if (d.hi) { if (pc.signalingState == 'have-local-offer' && Date.now() - P.offAt > 1000) vOffer(P); return }
  try {
    if (d.sdp) {
      if (!offer && pc.signalingState != 'have-local-offer') return;   // the answer to an offer sent twice
      const clash = offer && (P.making || pc.signalingState != 'stable');
      P.ignore = !P.polite && clash; if (P.ignore) return;
      await pc.setRemoteDescription(vSdp(d.sdp));
      if (offer) {
        /* the polite side answers with its own voice on the same line */
        if (!P.send) { const tr = pc.getTransceivers().find(t => t.receiver.track && t.receiver.track.kind == 'audio'); if (tr) { tr.direction = 'sendrecv'; P.tr = tr; P.send = tr.sender; vSendOne(P) } }
        await pc.setLocalDescription(); vOffer(P);
      }
    } else if ('c' in d) { try { await pc.addIceCandidate(d.c || null) } catch (e) { if (!P.ignore) throw e } }
  } catch (e) { if (P.pc === pc) console.warn('voice', e && e.message) }
}
function vDrop(id, why) {
  const P = VC.peers.get(id); if (!P) return;
  VC.peers.delete(id); vNote(P, why); vUnlink(P); vrGone(P);
  vwOff(P); vLevEnd(P, P.lev);
  for (const n of [P.inn, P.lp, P.vol, P.pan, P.spat, P.flat, P.wet, P.an]) if (n) try { n.disconnect() } catch (e) {}
  vListUI();
}
/* a connection that is not there yet, once a second: what was lost on the way is said again (an offer without an answer, a
   request without an offer: the game's connection was gone just then), and the next try is made when its time has come */
function vNudge(P, now) {
  if (!P.on) { if (now >= P.nextAt && vIceIn() && window.RTCPeerConnection) vLink(P); return }
  if (vConn(P.pc) == 'connected' || now - P.offAt < 4000) return;
  if (P.pc.signalingState == 'have-local-offer') vOffer(P); else if (P.polite && !P.pc.remoteDescription) { P.offAt = now; vSig(P, {hi: 1}) }
}
/* does their voice really come in straight? Packets come all the time on a connection that works (about five a second in
   silence): none for two or three seconds, and we say so ('vs'), and they send it through the server. x: the browser's own count */
function vHear(P, x) {
  const n = x ? x.packetsReceived || 0 : 0, on = !!x && vConn(P.pc) == 'connected', got = on && P.rx != null && n > P.rx;
  P.rx = on ? n : null; P.miss = got ? 0 : (P.miss || 0) + 1;
  /* sound comes out of the decoder and none of it gets here: taken in anew, and if that does not help the connection is made again */
  const e = x && x.totalAudioEnergy || 0, loud = P.en != null && e - P.en > 5e-4; P.en = e;
  if (loud && P.top < 1e-5 && VC.ctx.state == 'running') { P.deaf = (P.deaf || 0) + 1; if (P.deaf == 2 && P.st) { vSrcIn(P); if (P.el) P.el.play().catch(() => {}) } else if (P.deaf >= 5 && !(P.deafTill > Date.now())) { P.deaf = 0; P.deafTill = Date.now() + 60e3; vSay(true); vRelink(P, 'deaf'); return } } else P.deaf = 0;
  P.top = 0;
  const h = !on || P.miss >= 2 ? false : got ? true : P.hear, was = !!P.hear;
  P.hear = !!h && !(P.deafTill > Date.now()); if (P.hear != was) { vSay(true); vListUI() }
}
/* a swollen jitter buffer. After a pause in someone's sound (their page was hidden or too busy: the night loading, a
   phone doing something else) the browser decides it needs a jitter buffer of 1.5 s, and keeps thinking so for up to
   a minute of calm: their voice then comes later and later, up to a second and more. It says so at once, as its
   target, long before the voice is late. So once a second (vTick) each connection is looked at: a target over half a
   second twice in a row, on a line that is itself steady (or after a pause we saw), makes the connection again. That
   takes a second or two, so it is done while they are not talking; if they talk on and on, once their voice really is
   late. Not more than once a minute per person: a bad line is not hung up on again and again. */
async function vJb(P) {
  if (P.jbBusy || !P.on) return;
  const pc = P.pc; if (vConn(pc) != 'connected') { if (P.hear) { P.hear = false; vSay(true) } return }
  P.jbBusy = 1;
  try {
    const st = await pc.getStats(); let x = null;
    st.forEach(r => { if (r.type == 'inbound-rtp' && (r.kind || r.mediaType) == 'audio') x = r });
    if (P.pc !== pc || VC.peers.get(P.id) !== P) return;
    vHear(P, x); if (!x || P.pc !== pc) return;
    const now = Date.now(), L = P.jb;
    P.jb = {pk: x.packetsReceived, em: x.jitterBufferEmittedCount || 0, d: x.jitterBufferDelay || 0, tg: x.jitterBufferTargetDelay, cs: x.concealedSamples || 0, ts: x.totalSamplesReceived || 0, at: now};
    if (!L) return;
    /* a pause we saw: no packet for a second (in silence there are still a few), or more than 150 ms of this second
       made up by the decoder. It counts for the next 20 seconds. */
    const dts = P.jb.ts - L.ts;
    if (x.packetsReceived == L.pk || dts > 0 && P.jb.cs - L.cs > .15 * dts * 1000 / Math.max(1, now - L.at)) P.gapAt = now;
    const de = P.jb.em - L.em; if (de <= 0) return;
    /* how late they are, and how late the browser means to have them (not every browser says) */
    const ms = P.jbMs = 1000 * (P.jb.d - L.d) / de, aim = P.jb.tg == null ? ms : 1000 * (P.jb.tg - L.tg) / de;
    const steady = x.jitter != null && x.jitter < .06 && P.jb.tg != null;
    P.jbHigh = aim > 500 && (steady || now - (P.gapAt || 0) < 20e3) ? (P.jbHigh || 0) + 1 : 0;
    VC.resyncAt = VC.resyncAt || {};
    if (P.jbHigh >= 2 && (!P.talk || ms > 400) && now - (VC.resyncAt[P.id] || 0) > 60e3) {
      VC.resyncAt[P.id] = now; vRelink(P, 'resync');
    }
  } catch (e) {} finally { P.jbBusy = 0 }
}
/* a connection that would not come up: say why, once per person (the Voice tab keeps saying it while it lasts) */
const vRelay = () => !!(VC.ice && VC.ice.some(s => s.username));
function vFailWhy(id) {
  const f = VC.fail[id], P = VC.peers.get(id); if (!f || P && vReach(P)) return '';
  const n = chatWho(id).name;
  if (f.lost) return 'The voice connection to ' + n + ' was lost. Reconnecting...';
  return 'Voice could not reach ' + n + '. ' + (vRelay() ? 'A network in between blocks it, even through the game\'s relay.' : 'Some phone networks and strict Wi-Fi block calls straight between players.') + ' Trying again; switching to Wi-Fi often helps.';
}
function vFail(P) {
  const was = VC.fail[P.id];
  VC.fail[P.id] = {n: (was ? was.n : 0) + 1, at: Date.now(), lost: !!P.up};
  if (!was && chatGame() && vFailWhy(P.id)) toast(vFailWhy(P.id), 6);
}
/* send my voice on a connection only if that person may hear me now (and is not too far to); otherwise silence on
   the same track (never a change of track: see the top) */
function vSendOne(P) {
  if (P.send && P.trk && P.send.track !== P.trk) P.send.replaceTrack(P.trk).catch(() => {});
  const r = vRule(Net.id, P.id);
  let ok = !!(r && !pplGet(P.id, 'mv'));
  if (ok && r == 'near') { const a = vEnt(Net.id), b = vEnt(P.id); if (a && b && dist(a.pos, b.pos) > VOICE_R + 15 && !vwSends(P)) ok = false }
  const was = P.way; P.sending = ok; P.way = vWay(P); const d = ok && P.way == 'd'; if (!P.sg) return;
  if (d != !!P.sd1) { const t = P.sg.context.currentTime, g = P.sg.gain; P.sd1 = d; g.cancelScheduledValues(t); g.setTargetAtTime(d ? 1 : 0, t + (d && was == 's' && VC.talk ? .06 : 0), .01) }   // (in the middle of a word: what is still on its way through the server is that much later)
}
function vSendAll() { for (const P of VC.peers.values()) vSendOne(P) }
/* can it go through the server: ours takes voices, and their page plays them (one from before does not say so) */
const vSrv = P => VR.ok && Net.kind == 'online' && !!(VC.vs[P.id] || {}).r;
/* how my voice gets to them: 'd' straight, 's' through the server. Straight only while they say they get something from it. It
   moves to the server at once, and back in a pause (or after some seconds, if there is none) */
function vWay(P) {
  const v = VC.vs[P.id] || {}, good = P.on && vConn(P.pc) == 'connected' && !!v.d && v.d.includes(Net.id);
  if (!vSrv(P)) return 'd';
  if (!good) { P.goodAt = 0; return 's' }
  P.goodAt = P.goodAt || Date.now();
  return P.way == 's' && VC.talk && Date.now() - P.goodAt < 4000 ? 's' : 'd';
}
/* do we hear each other, one way or the other */
const vReach = P => vConn(P.pc) == 'connected' && P.hear !== false || vSrv(P);
Net.on.rtc = m => {
  if (m.from == 'server') { if (m.err == 'banned') { VC.banned = 1; voiceStop(); return } if ((m.err == 'peer' || m.err == 'mon') && m.peer) { vDrop(m.peer, 'refused'); VC.vs[m.peer] = {on: 0, at: Date.now(), no: Date.now()} } return }
  vSignal(m);
};
/* who has voice on: tiny messages ('vs'), and the talking lights */
function vSay(now) {
  if (!VC.live || Net.kind != 'online') return;
  if (!now && Date.now() - VC.saidAt < 2500) return;
  /* k: talking (it was once called t, which every message already has: it never arrived). r: voices through the server this page
     plays (none while nobody sees it: its sound stands still). d: whose voice really comes in straight */
  VC.saidAt = Date.now(); Net.send('vs', {on: 1, k: VC.talk ? 1 : 0, r: document.hidden ? 0 : VR.cap, d: [...VC.peers.values()].filter(P => P.hear).map(P => P.id)});
}
Net.on.vs = m => {
  const was = VC.vs[m.from] || {};
  VC.vs[m.from] = {on: m.on ? 1 : 0, k: m.k ? 1 : 0, r: +m.r || 0, d: Array.isArray(m.d) ? m.d.slice(0, 16) : null, at: Date.now(), no: was.no};
  if (!m.on) { vDrop(m.from, 'off'); return }
  if (VC.live) vMeet(m.from);
  const P = VC.peers.get(m.from); if (P) { vSendOne(P); vrTick() }
  vListUI();
};
/* somebody in this game with voice on: they get their place here, and hear at once that we are there too. (Asked again every
   tick: they may say so before the host's list has them) */
function vMeet(id) {
  const v = VC.vs[id]; if (VC.peers.has(id) || !v || !v.on || Date.now() - v.at > 12e3 || v.no && Date.now() - v.no < 60e3) return;
  if (!LB.players.some(p => p.id == id) || chatNight() && (vEnt(id) || {}).mon) return;   // never a voice link with a monster in a night
  if (vPeer(id)) vSay(true);
}
Net.on.ice = m => { if (m.from != 'server') return; if (m.err == 'banned') { VC.banned = 1; voiceStop(); return } VR.ok = !!m.vr; if (m.ice) { VC.ice = m.ice; VC.iceAt = Date.now(); for (const P of VC.peers.values()) if (P.on) try { P.pc.setConfiguration({iceServers: VC.ice}) } catch (e) {} } };

/* addresses to connect through, and whether the server takes voices itself: asked on starting, and again if no answer came or
   the relay's password (6 hours) is getting old */
function vIceAsk() { VC.iceAsk = Date.now(); Net.send('ice') }

/* ---------- on and off ---------- */
function voiceStart() {
  if (VC.live) return;
  audioInit(); if (!AU.ctx) return;
  VC.live = true; VR.ok = false; vBus();   // (another server may be there now: 'ice' says whether it takes voices)
  /* someone who has talked here before (the site may use the microphone): have the voice chain ready, so the first
     press waits for nothing but the microphone itself (which stays off until then) */
  if (!VC.permQ && navigator.permissions && navigator.permissions.query) { VC.permQ = 1; navigator.permissions.query({name: 'microphone'}).then(s => { if (s.state == 'granted') vChain() }).catch(() => {}) }
  vIceAsk(); vrProbe();
  if (VC.down && vcs('mode') == 'ptt') VC.ptt = true;   // the game's connection was gone for a moment and the button is still held
  vSay(true);
  vMic();   // (an open mic; with push to talk it waits for the press)
  vMeUI();
}
function voiceStop() {
  if (!VC.live) return;
  VC.live = false;
  if (Net.kind == 'online' && gameCode()) Net.send('vs', {on: 0});
  for (const id of [...VC.peers.keys()]) vDrop(id);
  VC.vs = {}; VC.fail = {}; VC.ptt = false; vMicStop(); VC.talk = false; vrTapOff(); VR.to = []; vOut(); vMeUI(); vListUI();
}
/* the key or the mic button: held to talk; tapped to start and tapped to stop (mode 'tap'); with an open mic the button mutes you */
async function vPttDown() {
  if (ageMinor()) return;
  if (vcs('mode') == 'tap' && VC.ptt) { vPttEnd(); return }
  if (chatDead()) { vTip(CHAT_OUT); return }
  VC.micNo = false; VC.down = vcs('mode') == 'ptt';
  if (VC.mic && VC.mic.st.getAudioTracks()[0].muted) vMicStop();   // (another app has had it: ask for it anew)
  /* the usual case first, with nothing in between: the microphone is open, tell the gate now */
  if (VC.live && VC.mic && vcs('mode') != 'open') { VC.ptt = true; vTalkTick(); vRoute(); vWake(); return }
  if (!VC.live) { const w = voiceWhy(); if (w) { vTip(w); return } voiceStart() }
  if (vcs('mode') == 'open') { VC.selfMute = !VC.selfMute; if (!VC.selfMute) await vMic(); vMeUI(); return }
  /* held from now: letting go while the microphone is still opening counts (it must not stay on by itself) */
  VC.ptt = true; VC.askOut = false; const press = VC.press = {}; vRoute();   // (the echo-cancel loop has the time the device takes)
  if (!await vMic()) { if (VC.press === press) { VC.ptt = false; vMeUI() } return }
  vTalkTick(); vRoute();
  /* on a phone a short buzz says it is live now (the button shows it too) */
  if (VC.ptt && DEV == 'touch') try { navigator.vibrate && navigator.vibrate(15) } catch (e) {}
}
function vPttUp() { if (vcs('mode') == 'ptt') vPttEnd() }
/* the button went away while it was held (the game cut off) and another one took its place: lifting the finger is no press of that one */
addEventListener('click', e => { if (VC.eat > Date.now()) { VC.eat = 0; e.preventDefault(); e.stopImmediatePropagation() } }, true);
function vPttEnd() { if (VC.down && !VC.live) VC.eat = Date.now() + 400; VC.down = false; if (!VC.ptt) return; VC.ptt = false; vTalkTick(); vRoute(); vMeUI() }
/* (its key or button: 81-binds 'talk'. With an open mic it mutes you, and the next press ends that) */
/* away from the game: never left talking. But the browser's own question about the microphone takes the focus too: a tap
   waits for its answer, and goes on only if the page has the focus back then (vMicTick) */
addEventListener('blur', () => { if (!VC.ptt) { VC.down = false; return } if (vcs('mode') == 'tap' && VC.micAsk) VC.askOut = true; else vPttEnd() });
addEventListener('focus', () => { VC.askOut = false });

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
    for (const [x0, z0, x1, z1] of segR(s)) {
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
  if (VC.live) vClock(tnow);
  /* on when it may be, off when it may not */
  const why = voiceWhy();
  if (!why && !VC.live) voiceStart(); else if (why && VC.live) voiceStop();
  if (!VC.live) { auDuck(0); return }
  vMicTick(); vTalkTick(); vSay(false); vRoute(); vStall();
  if (!VC.ice && tnow - VC.iceAsk > 6000 || VC.ice && tnow - VC.iceAt > 3 * 3600e3 && tnow - VC.iceAsk > 60e3) vIceAsk();
  if (VC.ticks % 5 == 0) for (const id in VC.vs) vMeet(id);
  const c = VC.ctx, now = c.currentTime, ear = vEar(), night = chatNight();
  if (VC.bus) VC.bus.gain.setTargetAtTime(vVol(), now, .1);
  let near = 0;
  /* the echo of the place */
  const place = night ? vPlace(ear) : 'none';
  if (place != VC.env) { VC.env = place; for (const k in VC.conv) VC.conv[k].g.gain.setTargetAtTime(k == place ? 1 : 0, now, .4) }
  const occNow = (vOccT += 50) >= 250; if (occNow) vOccT = 0;
  for (const P of VC.peers.values()) {
    /* gone from the game, or silent for long: hang up */
    const vs = VC.vs[P.id];
    /* (a live connection is proof enough that they are there: a busy phone can go quiet for a while, so only a
       connection that is not up is hung up after 12 s without news; a connected one after 45 s) */
    const quiet = Date.now() - Math.max(vs ? vs.at : 0, P.at, VC.wokeAt || 0), up = vConn(P.pc) == 'connected';
    if (!LB.players.some(p => p.id == P.id)) { vDrop(P.id, 'left'); continue }
    /* a monster in this night: no voice link at all until the night is over */
    if (night) { const e = vEnt(P.id); if (e && e.mon) { vDrop(P.id, 'monster'); continue } }
    if (quiet > (up ? 45e3 : 12e3)) { vDrop(P.id, 'quiet'); continue }
    /* not connected for 20 s (never came up, or lost and ICE could not restart): hang up, try again in 10 s; less and less often
       (up to every two minutes) while the voice gets there through the server */
    if (up || !P.on) P.downAt = 0; else if (!P.downAt) P.downAt = Date.now();
    if (P.downAt && Date.now() - P.downAt > 20e3) { vFail(P); vRelink(P, 'down', 10e3 * (vSrv(P) ? Math.min(12, 2 ** P.tries++) : 1)) }
    if (VC.ticks % 20 == 0) vNudge(P, tnow);
    const r = vRule(P.id, Net.id), vol = pplGet(P.id, 'mv') ? 0 : pplGet(P.id, 'vol') ?? 1;
    let g = 0, fc = 16000, wet = 0, sp = 0;
    if (r == 'flat') g = 1;
    else if (r == 'near') {
      const e = vEnt(P.id);
      if (e) {
        const h = vHead(e), d = dist(ear, h);
        if (P.pan.positionX) { P.pan.positionX.setTargetAtTime(h[0], now, .04); P.pan.positionY.setTargetAtTime(h[1], now, .04); P.pan.positionZ.setTargetAtTime(h[2], now, .04) } else P.pan.setPosition(...h);
        /* louder near, quieter far (like a real voice), gone past the range */
        g = voiceNear(d);
        /* air and leaves take the highs away with distance; walls, a hill and trunks muffle */
        if (occNow || !P.occ) P.occ = vOcc(ear, h);
        const o = P.occ;
        g *= Math.pow(.42, o.walls) * (o.hill ? .45 : 1) * (1 - Math.min(.35, o.trees * .035));
        fc = clamp(16000 * Math.exp(-d / 55), 2400, 16000) * Math.pow(.2, o.walls) * (o.hill ? .25 : 1) * (1 - Math.min(.5, o.trees * .05));
        fc = Math.max(260, fc);
        wet = (place == 'room' ? .42 : place == 'cave' ? .6 : .14 + .3 * Math.min(1, d / 30)) * (1 + .4 * o.walls);
        sp = 1;
      }
    }
    /* over the walkie-talkie (96d-voice-walkie): then not the plain one, and the change from one to the other is soft */
    const wk = vwStep(P, r, g), ow = 1 - wk * wk; if (P.wn) P.wv.gain.setTargetAtTime(VW.vol * vwEase(g) * vol * wk, now, .04);
    P.g = Math.max(g * ow, wk * Math.min(.6, (P.wqs || 0) * 2)) * vol; P.rule = r;
    P.vol.gain.setTargetAtTime(g * ow * vol, now, .05);
    P.lp.frequency.setTargetAtTime(fc, now, .08);
    P.spat.gain.setTargetAtTime(sp, now, .05); P.flat.gain.setTargetAtTime(sp ? 0 : 1, now, .05);
    P.wet.gain.setTargetAtTime(sp ? wet : 0, now, .1);
    vSendOne(P);
    if (VC.ticks % (P.hear ? 20 : 10) == 0) vJb(P);
    /* talking light: what actually comes in */
    P.an.getFloatTimeDomainData(P.buf);
    if (P.lc) { P.lc.z.fill(0); P.lev.gain.setTargetAtTime(P.lc.step(P.lc.weigh(P.buf), clamp(now - (P.lcAt ?? now - .05), .01, .2)), now, .012); P.lcAt = now; if (P.lc.n > .3) VC.lev[pplKey(P.id)] = P.lc.L } let s = 0; for (let i = 0; i < P.buf.length; i += 4) s += P.buf[i] * P.buf[i];
    const lv = Math.sqrt(s / (P.buf.length / 4)), talk = lv > .003 && P.g > .03; if (!(P.top > lv)) P.top = lv;
    if (talk) P.talkAt = Date.now();
    if (lv < .002 && P.src && P.stalls != vLag.stalls && P.up && Date.now() - Math.max(P.up, vLag.at) > 3000) { P.stalls = vLag.stalls; vSrcIn(P) }
    const t2 = Date.now() - (P.talkAt || 0) < 350;
    if (t2 != P.talk) { P.talk = t2; vListUI() }
    if (t2) near = Math.max(near, Math.min(1, P.g / .6));
    if (night) { const e = vEnt(P.id); if (e && e.rig) e.rig.vo = t2 ? lv * Math.pow(10, (VLEV.guess - (VC.lev[pplKey(P.id)] ?? VLEV.guess)) / 20) : 0 }   // their mouth moves with it (15-hands-face mouth)
  }
  vrTick();
  auDuck(vVol() > 0 ? near : 0);
}
/* the audio clock, while voices are on and the page is seen: one that was stopped or interrupted runs again, one that says it
   runs and stands still (an iPhone after a call) is stopped and started, and if the browser wants a press for it we ask for one */
function vClock(now) {
  const c = VC.ctx, L = VC.clk = VC.clk || {t: -1, at: now, kick: 0}; if (!c || !c.close) return;   // (not on the tests' offline one)
  if (document.hidden || c.currentTime != L.t || now - (L.tick || 0) > 1500) { L.t = c.currentTime; L.at = now }
  L.tick = now; if (document.hidden) return;
  if (c.state != 'running') { if (now - (VC.wakeAt || 0) > 1000) { VC.wakeAt = now; vWake() } }
  else if (now - L.at > 2000 && now - L.kick > 6000) { L.kick = now; try { c.suspend().then(() => c.resume()).catch(() => {}) } catch (e) {} }
  if (now - L.at < 3000) L.told = 0; else if (!L.told && VC.peers.size && document.hasFocus()) { L.told = 1; vTip(DEV == 'touch' ? 'Tap the screen to hear the others.' : 'Click, or press a key, to hear the others.') }
}
setInterval(() => { try { vTick() } catch (e) { console.warn('voice tick', e) } }, 50);
