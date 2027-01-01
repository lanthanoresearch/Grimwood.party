/* ===== Voice through the game's own server =====
   Voices go straight between two players (96e, WebRTC). Some networks do not let them (a phone on mobile data, an office,
   a school, a browser without WebRTC), and a connection takes a moment to come up or can die. For as long as a pair has no
   direct connection that is known to carry sound, the voice goes over the websocket the game itself uses: wherever the game
   works, this works. 96e (vWay) decides for each person which of the two carries it, never both.
   - Your voice is taken where it goes out to everybody (VC.sendBus: after the mask and the gate), cut into pieces of 20 ms,
     and sent two at a time as {t:'vr', to, q, c, b, d} (docs/PROTOCOL.md), only while there is sound in it.
   - c 1: Opus, by the browser's own encoder (WebCodecs), about 7 kB a second. c 0: IMA ADPCM at 16 kHz, worked out here,
     about 13 kB a second: every browser can. Which one goes by what everybody it is meant for can play ('r' in their 'vs').
   - It comes in to the same place as a direct voice (P.inn), so distance, walls, volume and mute work the same.
   - The jitter buffer: pieces are lined up to play 60 ms ahead, more on a line that turns out to be bumpy, less again when it
     is calm. What piled up behind a hiccup is let go of in the next quiet moment (or at once, if it is a lot), so a voice
     never stays behind.
   - Dropped first: when this page's own socket is backed up nothing of it is sent, and the server does the same (server/chat.js).
   - Sums only, no page: vrCore. scripts/test-voice-relay.mjs runs it in Node; scripts/test-voice-fallback.mjs in two browsers. */
function vrCore() {
  const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
  const NEXT = [-1, -1, -1, -1, 2, 4, 6, 8], lim = (x, a, b) => x < a ? a : x > b ? b : x;
  const move = (s, n) => { const st = STEP[s.i]; let d = st >> 3; if (n & 4) d += st; if (n & 2) d += st >> 1; if (n & 1) d += st >> 2; s.p = lim(s.p + (n & 8 ? -d : d), -32768, 32767); s.i = lim(s.i + NEXT[n & 7], 0, 88) };
  /* four bits a sample. Every piece starts with where it stands (2 bytes) and its step (1), so a lost one harms no other */
  const adpcm = (x, s) => {
    const o = new Uint8Array(3 + (x.length >> 1)); s.p = lim(Math.round(x[0] * 32767), -32768, 32767); o[0] = s.p & 255; o[1] = s.p >> 8 & 255; o[2] = s.i;
    for (let k = 0; k < x.length >> 1 << 1; k++) {
      let d = Math.round(x[k] * 32767) - s.p, n = d < 0 ? 8 : 0, st = STEP[s.i]; d = Math.abs(d);
      if (d >= st) { n |= 4; d -= st } if (d >= st >> 1) { n |= 2; d -= st >> 1 } if (d >= st >> 2) n |= 1;
      move(s, n); o[3 + (k >> 1)] |= k & 1 ? n << 4 : n;
    }
    return o;
  };
  const unAdpcm = u => {
    const n = Math.max(0, u.length - 3) * 2, x = new Float32Array(n), s = {p: (u[0] | u[1] << 8) << 16 >> 16, i: lim(u[2], 0, 88)};
    for (let k = 0; k < n; k++) { move(s, u[3 + (k >> 1)] >> (k & 1 ? 4 : 0) & 15); x[k] = s.p / 32768 }
    return x;
  };
  /* from one sample rate to another, piece after piece without a seam (a windowed sinc, looked up in a table) */
  class Rate {
    constructor(from, to) {
      this.step = from / to; this.same = from == to; if (this.same) return;
      const cut = Math.min(1, to / from) * .92, h = this.h = Math.ceil(9 / cut), F = this.F = 96, T = this.T = [];
      for (let f = 0; f <= F; f++) {
        const t = new Float32Array(2 * h); let s = 0;
        for (let i = 0; i < 2 * h; i++) { const d = i - h + 1 - f / F, a = Math.PI * d * cut, w = Math.abs(d) >= h ? 0 : .5 + .5 * Math.cos(Math.PI * d / h); s += t[i] = (Math.abs(a) < 1e-6 ? 1 : Math.sin(a) / a) * w }
        for (let i = 0; i < 2 * h; i++) t[i] /= s; T.push(t);
      }
      this.x = new Float32Array(2 * h); this.at = h;   // at: where the next sample is taken, in x
    }
    push(a) {
      if (this.same) return a.slice();
      const h = this.h, x = new Float32Array(this.x.length + a.length), o = []; x.set(this.x); x.set(a, this.x.length);
      let at = this.at; for (; Math.floor(at) + h < x.length; at += this.step) {
        const i = Math.floor(at), t = this.T[Math.round((at - i) * this.F)]; let s = 0; for (let k = 0, j = i - h + 1; k < 2 * h; k++, j++) s += x[j] * t[k]; o.push(s);
      }
      const cut = Math.max(0, Math.floor(at) - h + 1); this.x = x.slice(cut); this.at = at - cut; return Float32Array.from(o);
    }
  }
  /* your voice into pieces of 20 ms: give(piece, first). Nothing at all while the gate is shut (silence to the last digit),
     and nothing more after 300 ms of next to nothing with the key held; end() when it stops */
  class Cut {
    constructor(from, to, give, end) { this.r = new Rate(from, to); this.n = Math.round(to / 50); this.b = new Float32Array(this.n); this.k = 0; this.on = false; this.low = 0; this.give = give; this.end = end }
    push(a) {
      const y = this.r.push(a); let i = 0;
      while (i < y.length) { const m = Math.min(y.length - i, this.n - this.k); this.b.set(y.subarray(i, i + m), this.k); this.k += m; i += m; if (this.k == this.n) { this.k = 0; this.cut() } }
    }
    cut() {
      let p = 0; for (const v of this.b) { const a = v < 0 ? -v : v; if (a > p) p = a }
      this.low = p > .002 ? 0 : this.low + 1;
      if (p < 2e-5 || this.low > 15) { if (this.on) { this.on = false; this.end() } return }
      const first = !this.on; this.on = true; this.give(this.b.slice(), first);
    }
  }
  /* when a piece is to be played. now, len: seconds; quiet: there is next to nothing in it. Gives the time to start it, or -1: leave it out */
  class Line {
    constructor() { this.at = 0; this.ahead = .06; this.good = 0; this.gap = false }
    put(now, len, first, quiet) {
      const lead = this.at - now; this.gap = false;
      if (lead > this.ahead + (quiet ? .08 : .22)) return -1;   // (also the first of a stretch: nobody gets a queue of their own)
      if (first || lead < -.25) { this.at = Math.max(this.at, now + this.ahead); this.gap = true }
      else if (lead < .004) { this.ahead = Math.min(.24, this.ahead + .03); this.at = now + Math.max(.03, this.ahead / 2); this.gap = true; this.good = now }   // it ran dry
      if (now - this.good > 8) { this.good = now; this.ahead = Math.max(.05, this.ahead - .01) }
      const t = this.at; this.at += len; return t;
    }
  }
  return {adpcm, unAdpcm, Rate, Cut, Line};
}
/* the piece that takes your voice, on the audio thread (in the module of the mask and the gate, 96d-voice-mask) */
function voiceTapWorklet(core) {
  class GWTap extends AudioWorkletProcessor {
    constructor(o) { super(o); this.set(o.processorOptions.rate); this.port.onmessage = e => { if (e.data.end) this.off = true; else this.set(e.data.rate) } }
    set(rate) { this.C = new core.Cut(sampleRate, rate, (x, b) => this.port.postMessage({x, b, rate}, [x.buffer]), () => this.port.postMessage({end: 1})) }
    process(I) { if (I[0] && I[0][0]) this.C.push(I[0][0]); return !this.off }
  }
  registerProcessor('gw-tap', GWTap);
}
const voiceTapSrc = () => '(' + voiceTapWorklet + ')((' + vrCore + ')());';

/* ok: the server takes voices ('ice' says so). cap: what this browser plays (1 ADPCM, 2 Opus too), 0 not known yet */
const VR = {ok: false, C: vrCore(), cap: 1, opus: false, tap: null, rate: 0, to: [], q: 0, out: [], b: 0, c: 0, st: {p: 0, i: 0}, idle: 0, sent: 0, lost: 0, got: 0, bad: 0};
const OPUS_R = 48000, ADPCM_R = 16000, VR_FULL = 4096;   // VR_FULL: bytes this page's socket may still have waiting (vrFlush)
const vrOpusCfg = {codec: 'opus', sampleRate: OPUS_R, numberOfChannels: 1};
/* what this browser can do, asked once */
async function vrProbe() {
  if (VR.asked) return; VR.asked = 1;
  try { if (window.AudioDecoder && window.EncodedAudioChunk && (await AudioDecoder.isConfigSupported(vrOpusCfg)).supported) { VR.cap = 2; if (VC.live) vSay(true) } } catch (e) {}
  try { VR.opus = !!(window.AudioEncoder && window.AudioData && (await AudioEncoder.isConfigSupported({...vrOpusCfg, bitrate: 28000})).supported) } catch (e) {}
}
const vrTo64 = u => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s) };
const vrOf64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u };

/* ---------- your voice, to those who need it this way (VR.to, vWay in 96e) ---------- */
function vrTick() {
  const L = []; let opus = VR.opus;
  for (const P of VC.peers.values()) if (P.sending && P.way == 's') { L.push(P.id); if (((VC.vs[P.id] || {}).r || 0) < 2) opus = false }
  VR.to = L; if (L.length) VR.idle = Date.now(); VR.c = opus ? 1 : 0;
  const need = VC.live && !!VC.mic && Date.now() - VR.idle < 5000;
  if (need) vrTapOn(VR.c ? OPUS_R : ADPCM_R); else if (VR.tap) vrTapOff();
}
function vrTapOn(rate) {
  const c = VC.ctx; if (!c || !VC.sendBus) return;
  if (VR.tap && VR.tap.c === c) { if (VR.rate != rate) { VR.rate = rate; VR.tap.set(rate) } return }
  VR.rate = rate; let n, set;   // (what comes out of either is silence: not every browser runs one that leads nowhere)
  if (VC.wOk) try { n = new AudioWorkletNode(c, 'gw-tap', {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: {rate}}); n.port.onmessage = e => e.data.end ? vrEnd() : vrPiece(e.data.x, e.data.b, e.data.rate); set = rate => n.port.postMessage({rate}); n.connect(c.destination) } catch (e) { n = null }
  if (!n) {   // no AudioWorklet: the old way, on the page
    const cut = r => new VR.C.Cut(c.sampleRate, r, (x, b) => vrPiece(x, b, r), vrEnd); let C = cut(rate); set = r => { C = cut(r) };
    n = c.createScriptProcessor(1024, 1, 1); n.onaudioprocess = e => C.push(e.inputBuffer.getChannelData(0)); n.connect(c.destination);
  }
  VC.sendBus.connect(n); VR.tap = {c, n, set};
}
function vrTapOff() { const T = VR.tap; if (!T) return; VR.tap = null; VR.out = []; try { VC.sendBus.disconnect(T.n) } catch (e) {} try { T.n.disconnect() } catch (e) {} if (T.n.port) { T.n.port.postMessage({end: 1}); T.n.port.onmessage = null /* (or the two hold each other for good: one more left behind each time somebody talks) */ } else T.n.onaudioprocess = null; vrEncOff() }
function vrPiece(x, first, rate) {
  if (!VR.to.length || rate != VR.rate) return;
  if (first) { VR.b = 1; VR.out = [] }
  if (rate == ADPCM_R) { vrPack(VR.C.adpcm(x, VR.st), 0); return }
  try {
    if (!VR.enc) {
      const E = VR.enc = {e: null, t: 0, buf: new Uint8Array(1500)};
      E.e = new AudioEncoder({output: k => { if (VR.enc !== E) return; if (k.byteLength > E.buf.length) return; k.copyTo(E.buf); vrPack(E.buf.subarray(0, k.byteLength), 1) }, error: () => { if (VR.enc === E) vrNoOpus() }});
      E.e.configure({...vrOpusCfg, bitrate: 28000, bitrateMode: 'variable', opus: {application: 'voip', frameDuration: 20000}});
    }
    if (VR.enc.e.encodeQueueSize > 60) { VR.lost++; return }
    const a = new AudioData({format: 'f32-planar', sampleRate: OPUS_R, numberOfFrames: x.length, numberOfChannels: 1, timestamp: VR.enc.t, data: x}); VR.enc.t += 20000; VR.enc.e.encode(a); a.close();
  } catch (e) { vrNoOpus() }
}
function vrEncOff() { const E = VR.enc; VR.enc = null; if (E) try { E.e.close() } catch (e) {} }
/* its encoder does not do it after all: the other way from now on */
function vrNoOpus() { VR.opus = false; vrEncOff(); vrTick() }
function vrPack(u, c) {
  if (VR.out.length && VR.outC != c) VR.out = [];
  VR.outC = c; VR.out.push(vrTo64(u)); clearTimeout(VR.t); if (VR.out.length >= 2) vrFlush(); else VR.t = setTimeout(vrFlush, 45);   // (the last one goes out alone)
}
const vrEnd = () => {};   // (nothing to do: what is left goes out by its timer)
function vrFlush() {
  const d = VR.out, s = Net.sock; VR.out = []; if (!d.length || !VR.to.length || Net.kind != 'online') return;
  /* the line is full: the game's own messages come first. (Full for a quarter of a second, or very full: after a hiccup of this
     page a second of voice goes out at once, and that is no slow line) */
  const w = s ? s.bufferedAmount : 0; if (w <= VR_FULL) VR.full = 0; else if (w > 3 * VR_FULL || Date.now() - (VR.full = VR.full || Date.now()) > 250) { VR.lost++; return }
  Net.send('vr', {to: VR.to, q: VR.q = VR.q + 1 & 65535, c: VR.outC, b: VR.b || undefined, d}); VR.b = 0; VR.sent++;
}

/* ---------- theirs ---------- */
Net.on.vr = m => {
  if (!VC.live) return;
  if (m.from == 'server') { if (m.err == 'banned') { VC.banned = 1; voiceStop() } else if (m.err == 'busy' && Date.now() - (VR.busyAt || 0) > 20e3) { VR.busyAt = Date.now(); vTip('Too many people are talking at once. Try again in a moment.') } return }
  const P = VC.peers.get(m.from); if (!P || !Array.isArray(m.d) || !vRule(m.from, Net.id) || pplGet(m.from, 'mv') || VC.ctx.state != 'running') return;
  VR.got++; let first = !!m.b;
  try { for (const s of m.d.slice(0, 4)) { const u = vrOf64(String(s).slice(0, 2000)); if (m.c == 1) vrOpusIn(P, u, first); else vrPlay(P, VR.C.unAdpcm(u), ADPCM_R, first); first = false } } catch (e) { VR.bad++ }
};
function vrOpusIn(P, u, first) {
  if (first) P.vrB = true;
  if (!P.dec) {
    if (VR.cap < 2 || P.vrBad > 5) return;
    const D = P.dec = {t: 0, d: new AudioDecoder({
      output: a => { try { const x = new Float32Array(a.numberOfFrames); a.copyTo(x, {planeIndex: 0, format: 'f32-planar'}); if (P.dec === D) { VR.dec = 1; P.vrBad = 0; vrPlay(P, x, a.sampleRate, P.vrB); P.vrB = false } } catch (e) { vrNoDec(P, D) } finally { a.close() } },
      error: () => vrNoDec(P, D)})};
    D.d.configure(vrOpusCfg);
  }
  P.dec.d.decode(new EncodedAudioChunk({type: 'key', timestamp: P.dec.t, data: u})); P.dec.t += 20000;
}
/* a decoder that gives up is made again. One that never worked: the third time everybody is asked for the other kind. One that
   did: it is what this person sends, and after a few times nothing of theirs is taken any more */
function vrNoDec(P, D) { if (P.dec === D) P.dec = null; try { D.d.close() } catch (e) {} VR.bad++; P.vrBad = (P.vrBad || 0) + 1; if (++VR.fails == 3 && !VR.dec) { VR.cap = 1; vSay(true) } }
VR.fails = 0;
function vrPlay(P, x, sr, first) {
  const c = VC.ctx, J = P.vj && P.vj.sr == sr ? P.vj : P.vj = {sr, r: new VR.C.Rate(sr, c.sampleRate), L: new VR.C.Line()}, y = J.r.push(x), n = y.length; if (!n) return;
  let p = 0; for (let i = 0; i < n; i += 3) p = Math.max(p, Math.abs(y[i]));
  const t = J.L.put(c.currentTime, n / c.sampleRate, first, p < .01); if (t < 0) { J.skip = 1; return }
  const k = Math.min(n, Math.round(c.sampleRate * .003)); if (J.L.gap || J.skip) for (let i = 0; i < k; i++) y[i] *= i / k;   // (no click where it does not follow on)
  J.skip = 0; const b = c.createBuffer(1, n, c.sampleRate), s = c.createBufferSource(); b.getChannelData(0).set(y); s.buffer = b; s.connect(P.inn); s.onended = () => s.disconnect(); s.start(Math.round(t * c.sampleRate) / c.sampleRate);
}
function vrGone(P) { const D = P.dec; P.dec = null; P.vj = null; if (D) try { D.d.close() } catch (e) {} }
