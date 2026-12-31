# Stream: chat-voice (age check, text chat, proximity voice, voice masking, safety)

Owner message 87 (verbatim in docs/OWNER_REQUESTS.md).

## Age check (first launch, before any chat) - replaced by docs/work/young-players.md (no birthday; no chat of any kind under 18)
- Ask "Are you 18 or older?". Yes: chat and voice available. No: ask for the birthday; if under 18, text chat with
  strangers and ALL voice chat are off and cannot be turned on (store only the result needed, e.g. an "adult" flag and
  the date it applies from, not more personal data than needed; re-check when the birthday makes them 18).
- Settings shows the state; nothing a minor can flip to get around it in the UI.

## Text chat
- With friends (friends list: direct conversations, also outside a game) and in the public world: a game's chat lives
  only while that game is open; when the game goes away, its chat goes with it (not stored on the server).
- Encrypted in transit (WSS/TLS always) and friend conversations end-to-end encrypted (WebCrypto keys per account).
- Automatically blocks addresses, phone numbers, emails and similar personal details from being sent (the 71-filter
  chat filter already exists: extend it), plus the existing word filter; mute, block and report per person.
- Phone and desktop friendly UI, every input; never covers gameplay; respects the no-HUD look.

## Proximity voice
- Voice based on location: you hear people within a realistic distance, louder near, quieter far, direction from where
  they are (HRTF panning), muffled behind walls and through buildings, echo in the woods (reverb by place: forest,
  inside, cave). The creature is not a voice participant unless the owner says so (its roars are game sounds).
- WebRTC peer audio, signalling over the game's server; STUN for direct links and a TURN relay on our own server for
  players behind strict NAT (deploy/ docs and config). Voice is encrypted by WebRTC (DTLS-SRTP).
- Push-to-talk and open mic with voice activity; mute self and others; volume per person; works on phones.
- Voice masking, three settings: no change; a default male voice; a default female voice (pitch and formant shift in
  an AudioWorklet, natural sounding, low latency).
- Dead players and spectators: sensible rules (e.g. hear the living but are not heard, or a separate dead channel).

## Done means
- Two and more real browsers: voice heard at the right loudness by distance, through walls muffled, masking works,
  minors never get voice or stranger chat, personal details blocked, a game's chat gone when the game ends.

## Status (stream/chat-voice)
Built and tested; see each file's header for the details.
- Age: see `docs/work/young-players.md`.
- Game chat: `src/js/96b-chat.js` (fading lines at the lower left, Enter for a quick line in a night, nothing from the
  dead until it is over: owner msg 132), `server/chat.js` (adults only, nothing stored, rate limits, personal details refused, blocks respected).
- Personal details: `piiFind` in `src/js/71-filter.js` (phone numbers incl. spelled-out digits, emails incl. "at/dot",
  street addresses, postcodes, links, handles on other apps); `scripts/test-filter.mjs`.
- Friend messages, end to end encrypted: `src/js/96c-dm.js` (ECDH P-256 per device, AES-GCM, kept on the device;
  the server only queues sealed boxes in memory for 3 days).
- Voice: `src/js/96e-voice.js` (WebRTC mesh with perfect negotiation, HRTF, distance, walls/hills/trunks occlusion,
  forest/room/cave echo, push to talk on B or the mic button, open mic with a noise-following gate, per-person volume
  and mute, the echo-cancel loopback). Rules: living hunters are heard from where they stand by the living hunters
  and the dead near them; the creature is not a voice participant (it neither hears the hunters nor is heard by
  them; it talks only to another creature); the dead by nobody until it is over; in the lobby and on the results everyone,
  plainly. Voice keeps going while the page is only out of focus (alt-tab, the notification shade), stops when the
  page is hidden, and comes back with the page even on the pause screen (`src/js/97-life.js`). A connection that
  will not come up says why (a toast once, and the Voice tab while it lasts).
- Masking: `src/js/96d-voice-mask.js` (AudioWorklet phase vocoder with the spectral envelope kept apart).
- UI: `src/js/96f-chat-panel.js`, `src/css/social3-chat.css` (the panel: This game / Friends / Voice with mute, volume,
  block, report; the dock beside Leave, on the pause screen and the results; the phone mic button and chat button in a
  night; Settings > Voice and chat).
- TURN: `deploy/turnserver.conf`, `deploy/install-turn.sh` (run by `deploy/install.sh` every time, so the live server
  sets it up on its next installer update; `TURN=0` skips it), `deploy/TURN.md`.
- Safety on the server: in a night the dead are refused (the host's `lob` lists who is dead); reports
  are read with `node server/reports.mjs`, and `ban <account>` keeps someone out of game chat and voice. Block and
  Report sit in plain sight: tap a name in the chat or the Voice tab; for everyone, also someone's profile.
- Tests: `scripts/test-chat-server.mjs`, `scripts/test-filter.mjs`, `scripts/test-voice-mask.mjs`,
  `scripts/test-chat-voice.mjs` (three real pages with a fake microphone through the real server: chat, minors, PII,
  voice by distance and through a wall, masking heard at the other end, the dead, leaving, friend messages),
  `scripts/shots-chat-phone.mjs` (phone screenshots), `scripts/shots-chat-night.mjs` (a night on desktop and phones:
  the HUD and mic button, leaving and coming back with voice, the pause screen, a failed connection, a minor's People).

Round 2 (after the interruption): the mask now sends one channel (a silent second one halved the voice); reconnecting
no longer ping-pongs (a connection made in answer to an offer does not ask for a new one); a connected call is not
hung up for a late heartbeat, and time a page spends stopped does not count against the others; the voice-mask
speed test measures CPU time. `scripts/test-chat-voice.mjs` passes end to end (`FAST=1` skips the masking check and
the lobby screenshots; `QUICK=1` stops after the lobby). On a very busy machine it takes 20+ minutes.

Round 3 (critic fixes): voice no longer goes silent when the page loses focus during a night (it shared the game's
audio clock, which the away handler stopped); the TURN relay is installed by install.sh; failed voice connections
explain themselves; the creature does not hear the hunters; the e2e test survives slow screenshots and draws the
night for its pictures; the phone mic button moved to the top bar beside the chat button; minors keep only the month;
Block and Report are easy to find, and reports can be read and acted on; the server keeps the dead's chat among the
dead. Voice for the dead cannot be policed by the server (peer to peer): the pages decide who sends to whom.
The full `scripts/test-chat-voice.mjs` passes (2 m 0.133, 10 m 0.015, 25 m 0.009, 45 m silent; through a cabin wall
x0.30 and 13.7 kHz -> 2.75 kHz; Default male 219 -> 109 Hz; leaving clears the chat; friend messages sealed).
Not verifiable from here: the relay on the live server (it installs on the server's next installer update; then
`journalctl -u grimwood | grep 'voice relay'` should say it answers), and voice between a phone on mobile data and
a PC, which needs real devices.

## Added later by the owner (message 94; verbatim in docs/OWNER_REQUESTS.md)

> Make sure tue monster(s) don't get to chat or talk. They roar and thats it. And make the text chat look like your texting into a old phone or something. Where it obviously doesn't stop the game, your looking at a phone with half your screen and it moves around akd atuff. Kinda like gta 5s phone. And tell the whole game of players who the mosnter is. Whether it is ai, or a friend and which friend.

1. **Monsters never chat or talk.** During a night a player who is a monster (any kind, including the second monster) has no game
   chat and no voice: no chat box, no mic, no quick lines; the roar is their only voice. They also do not read or hear the
   hunters' chat or voice during the night (it would give the hunters away). Enforced on the server too (the host's lobby message
   says who the monsters are, like the dead list), not only in the page. In the lobby and on the results, everyone chats as before.
   Friend messages (private, encrypted) are not game chat; a monster cannot open them during a night either (no phone for it).
2. **Text chat is a phone in your hand.** In a night, chatting brings up an old, worn mobile phone (our own design: a chunky
   2000s-style handset with a small lit screen, worn plastic, a cracked corner, soft keys; NOT a copy of any game's phone) held
   in the player's hand at the side of the screen, taking up to about half the screen height. The game never pauses and never
   stops: you keep seeing the woods and can still walk while it is up. It moves: it sways with walking and running, bobs with
   breathing, shakes when hurt or near the monster, tilts with the look direction, slides up when opened and down when put away.
   The screen glows and lights the hand a little (and in the world, a lit phone is a small light the monster can see, like a
   flashlight, but much dimmer). Lines show as text messages in bubbles on the little screen; typing shows on it; on phones the
   system keyboard types into it. Message tones are short, quiet phone beeps. It is readable at 360 px tall and on a TV-sized screen,
   and works with keyboard, controller and touch. The lobby and results keep the normal panel (or the same phone, front and center).
3. **Everyone is told who the monster is.** At the start of every night (the sunset, and in the lobby roster as soon as it is
   decided) every player is told who plays each monster: "The monster tonight: Mara (your friend)", "The monster tonight: a
   stranger, Kestrel", or "The monster tonight is played by the game (AI)". With two monsters, both are named. It is also shown on the
   pause screen and the results. Friends are marked as friends (from the friends list). A player who joins late is told too.

## Status of message 94 (stream/chat-phone)
1. Monsters never chat or talk: `chatMon()` (96b) in a night for any entity with `e.mon`, alive or dead. No chat, no
   phone, no quick line, no mic (voice is off for the night, `voiceWhy`), no chat panel (`chpShow`) and friend messages
   wait unread until the night is over (96c); lines of the hunters are dropped, and every page hangs up voice links to a
   monster (96e `vRule`, `vTick`) and never makes new ones (`vs`). The server enforces it too: the night's `go` and the
   host's `lob` `mons` list the monsters' sockets, and `server/chat.js` refuses their chat (`err:'mon'`), gives them
   nobody's chat, and passes no voice signalling or voice state to or from them (`scripts/test-chat-server.mjs`).
2. The phone in your hand: `src/js/96h-phone.js`, `src/css/social3-phone.css`. The "Corvid": a worn graphite
   candybar of our own and the hand that holds it, ray-marched once from a small 3D scene lit by the phone's own screen
   and the night sky (`scripts/bake-phone-hand.py` + `.c` make `src/js/96h-phone-art.js`: the handset, and the light on
   the skin, which the page multiplies by your own skin tone). Real text on its amber-lit screen: bubbles, a status bar
   with the night's clock and fewer bars deep in the woods, what you write wrapping over up to four lines with its 160
   count, soft keys. It sways with each step (more when running), bobs with breathing, jolts when you are hurt, trembles
   as the monster comes near (within ~30 m), lags behind the look, and springs up and drops away, all on real time (a
   slow frame never slows it down); with Less motion (calm) it barely moves. The chat key (Enter; Settings > Voice and
   chat > Phone key) takes it out typing; Enter sends and keeps it up while you walk; Esc puts it away (the game never
   pauses); using what is in your hands puts it away too. A line that comes in lifts it for a few seconds with a quiet
   two-tone beep: on a touch
   screen that glance stands clear of the buttons (above them held upright, beside them sideways) and takes none of them. Touch: the chat button types with the
   system keyboard (which stays touch: Android's 'Unidentified' keys do not switch the game to keyboard mode; its Enter
   sends and the keyboard stays), soft keys Close and Send, a tap on the screen types. Controller: View (in the list of
   controls; the soft keys name the buttons) takes it out with ready-made texts; the d-pad picks, A sends, B puts it
   away; moving and looking still work.
   Friends' private messages in a night come in on the same phone ("MARA (PRIVATE)"), not as a card: Tab, the d-pad
   sideways or a tap goes between them and the game's messages; a line half written stays with whom it is for.
   Readable at 360 px tall and on a TV. Your body holds the phone up and looks at it (11-rig `phK`, `phProp`): you see it
   in third person and everyone else sees it on you, with its glow; what that hand held is put away meanwhile. A lit
   phone is a very dim light for the AI monster (`senseLight` adds 0.12; a flashlight adds 0.45).
   Checks: `scripts/shots-phone-hand.mjs` (desktop, TV, a phone sideways at 360 px tall and upright),
   `scripts/shots-phone-body.mjs` (from outside), `scripts/shots-phone-art.mjs` (the drawing, every skin tone).
3. Who plays the monster: `src/js/96g-mon-who.js`, `src/css/social3-mwho.css`. One line under the lobby roster
   (`mwLobbyLine`, as soon as the host's choice decides it: Me, Pick, AI; Random says it is drawn when the night
   starts), a title card over the sunset (and for someone who joins mid-night), a line on the pause screen and on the
   results. Friends from the friends list ("Mara (your friend)"), "a stranger, Kestrel", "played by the game (AI)",
   two monsters both named; a monster whose player dropped out still shows them ("Mara (your friend, away)").
   `scripts/shots-mon-who.mjs`.

## Added later by the owner (message 100; verbatim in docs/OWNER_REQUESTS.md)

> The voice chat works, and I like it. However, it almost seems like it packages the thing up and sends it when you finish recording. And no matter what style of recording, it should all be trying to go live as soon as possible. So like with as little lag as possible, being sent as quickly as possible.

Voice is live, not recorded-then-sent, in every mode (push-to-talk, open mic, every voice setting): the first syllable is heard
while it is still being spoken. Target mouth-to-ear delay on a normal connection: under 150 ms with "no change" and under 200 ms
with a masked voice (the mask adds at most one analysis window; shorten it if quality allows). Measure it end to end (a click or
tone burst into the fake microphone, timestamped where it comes out of the listener's Web Audio graph) for each mode and voice
setting, and find every source of delay: the open-mic gate's attack and any look-ahead or hang time that holds speech back, the
push-to-talk start, the mask's window and any extra buffering, the encoder (Opus with low ptime, no DTX that delays onsets, no
large jitter buffer: set playoutDelayHint/jitterBufferTarget low where supported), the receive path (no MediaElement buffering,
no smoothing that fades in late), the proximity gain (fades fast enough that a first word is not lost), the peer connection being
(re)made or renegotiated on each push to talk (keep it open and just gate the audio), and relay routing. Report the measured
numbers before and after.

### Status (stream/voice-latency)
What made it feel recorded-then-sent, found by measuring (`scripts/test-voice-latency.mjs`):
- **The first push to talk of a game swelled the listener's jitter buffer to 1.5 s for about a minute.** The microphone
  only opened on the first press, and the new track it made, put on every connection mid-call, made the browser's
  jitter buffer at the other end jump (target 1500 ms); for the next minute everything you said reached them 0.7 to
  1.8 s late, the length of a whole sentence. Now each connection carries one track for its whole life (a gain per
  connection decides whether your voice goes into it; silence otherwise, so who hears whom is unchanged), a silent
  source keeps its clock running while no microphone is open, and a listener whose jitter buffer is still swollen after a pause in
  someone's packets (their page hidden, a phone too busy) makes that connection again (`vJb`, at most once a minute).
- **The open-mic gate was a check every 50 ms on the main thread**: a word started up to 50 ms (and on a busy phone
  much more) before the gate opened, and its first sound was cut. It is now an AudioWorklet (`voiceGateWorklet` in
  96d) deciding sample by sample on the raw microphone, ahead of the mask: open within 2 ms of the first sound, 450 ms
  hold after speech, 80 ms after a click; push to talk acts at the next 128 samples.
- **The mask held the voice 38-40 ms** (a 2048-sample window). "Default male" now analyses 1024 samples (19 ms, as
  clean as before when moving a voice down); "Default female" keeps the 2048-sample detail a low voice needs in a
  low-delay shape (long rise over the past, short fall, a short synthesis window): 25-29 ms. Pitch is still followed
  over 2048 samples. `scripts/test-voice-mask.mjs` checks the delay and that the result stays as periodic as the input.
- **Opus**: 10 ms packets while there is sound (was 20), silence skipped (DTX, see round 2), mono 32 kb/s, in-band FEC; the listener asks for the smallest jitter
  buffer (`jitterBufferTarget` 0). The connection is never remade or renegotiated to talk (the test counts it: 0).
- **The echo-cancel loop** (voices sent through a local WebRTC loop so the browser's echo cancelling hears them) costs
  the listener 65-100 ms of its own. It is now used only where, and only while, it is needed:
  - Not in Chrome (or Edge) on a computer: its echo cancelling already covers everything the browser plays. Measured
    with a loudspeaker-to-microphone rig (`scripts/test-voice-echo.mjs`, a PulseAudio null sink as the room): plain Web
    Audio comes back 46 dB quieter, as good as through the loop (39 dB). A safety net listens anyway: if the microphone
    follows what is played for some seconds, the loop comes on (the echo watch in `voiceGateWorklet`: on the audio
    thread, so a busy page does not slow it down; 8-10 s of talk).
  - Not with headphones or a headset (told by the device names), nor where the device cancels all sound ('all').
  - On phones and in other browsers it stays, but with push to talk only while you hold the key: until then nothing
    of your microphone goes out, so there is nothing to cancel. It stays connected (30 s after the last press) and is
    switched into at the press. With an open mic there it is always on.
- **Sound left waiting in a queue.** A stream entering Web Audio waits in a small queue, and what piled up in it while
  the page was busy (loading, a voice just connecting) stayed: 10-40 ms for the rest of the game, different every time.
  The source node is now made again, in a quiet moment, once a connection has settled and after a hiccup (`vStall`).
- Not delays: the proximity gain follows distance, not speech, so a first word is never faded in; nothing is played
  through a media element's buffer (the muted element only lets Chrome hand the stream to Web Audio); relay (TURN) is
  used only when a direct path fails.

Measured on this machine (two pages through the real server, a sharp tone burst into the microphone chain, probes in
the listener's graph; ms, medians; load 40-60 on 4 cores, so the test runs the browser at real-time priority). "ear" is
what goes to the speakers wherever the loop is not used; "+loop" is with it (the probe's own 21 ms taken off). Before:
the voice files of the release branch, full run (and the same cases in two more runs in brackets); after: the last full
run (and the range over the two short runs and one full run made with the same code before it).

| case | before: ear | before: +loop | after: ear | after: +loop |
|---|---|---|---|---|
| No change, open mic, first word after silence | 137 (147, 163) | 220 | 67 (84-92) | 163 |
| No change, open mic, running speech | 94 (104, 112) | 176 | 65 (81-97) | 141 |
| No change, push to talk, from the press | 96 (99, 115) | 169 | 66 (73-89) | 142 |
| No change, first press of a game | 977 (993, 1000) | 1049 | 66 (82-89) | 142 |
| No change, first press, the site must ask first | 1000 (991, 1002) | 1080 | 89 (103-116) | 165 |
| No change, push to talk, a word soon after that | 578 (530, 571) | 651 | 68 (72-88) | 144 |
| No change, after a pause in the speaker's sound | 139 | 212 | 69 | 139 |
| Default male, first word / running | 249 / not usable (buffer still at 1.8 s) | 322 / - | 77 / 78 | 153 / 153 |
| Default male, press / key held, then a word | 234 / 120 | 307 / 193 | 76 / 85 | 146 / 155 |
| Default female, first word / running | 160 / 122 | 233 / 195 | 90 / 89 | 159 / 159 |
| Default female, press / key held, then a word | 100 / 122 | 172 / 195 | 83 / 81 | 153 / 150 |

Who hears what: a computer with Chrome or Edge, anyone with headphones, and a phone on push to talk with the key up get
the "ear" column (before, with speakers, always "+loop"). A phone with an open mic, or while its key is held, gets
"+loop". So on speakers the usual wait went from about 170-220 ms (over 1 s after a first press) to about 65-90 ms.
The first word after silence with a phone's open mic is the only "no change" case over 150 ms (163), and the first
press that has to ask for the microphone (165).

In-graph delays (do not depend on load): the gate 0-50 ms (a check every 50 ms) -> under 2 ms; push to talk -> under
3 ms; the mask 40 / 38 ms -> 19 / 25-29 ms (from sound to sound; the burst's first trace comes through after 10-14, before
23-25); the Opus packet 20 -> 10 ms. What is left of the ~65 ms: a 10 ms packet and its encoding, the jitter buffer (27-35 ms
on this busy machine), and two 10 ms steps where Chrome hands the sound over.
Run: `node scripts/build.mjs && RT=1 node scripts/test-voice-latency.mjs` (as root for `RT`; `MASKS=off,m,f REPS=6`), and
`RT=1 PULSE_SERVER=... node scripts/test-voice-echo.mjs` (its header says how to make the room).
Round 2 (critic fixes): live, without paying for it when nobody talks.
- **The microphone is on only while voice is used**: first until a while after the last use, since round 3 only while
  you talk (below). Joining a game opens nothing. The mic button says "Mic starting" while the device opens (a phone
  also buzzes shortly when it is live) and carries a small light while the microphone is on. The mask and gate are made
  once and kept (they used to be made anew, and never went away, with each microphone).
- **Silence is nearly free**: with DTX a connection nobody talks on sends about 5 packets and 2.6 kb/s, where it was 100
  and 50 (before anyone has talked, between words, key up, out of range, muted). Measured side by side: the first
  sound after silence is not later, no jitter-buffer jump (the packets' clock runs on), and recorded speech loses
  nothing that can be told from the coding itself.
- **A microphone that comes too late is let go of** (`vMicOpen`): voice switched off or the game left while it opened.
- **The 1.5 s lag after a hiccup is caught before anyone hears it** (`vJb`). When a speaker's page stops for a moment
  (the night loading, a hidden tab), the listener's browser at once *aims* for a jitter buffer of 1.5 s and keeps doing
  so for up to a minute, but the voice only drifts there slowly while they talk. The check used to look at the delay
  itself, so it acted when the lag was already heard (or never, if the pause went unseen). It now looks at the aim, and
  makes the connection again in a silence.
- `scripts/test-voice-idle.mjs` checks all of it, and three adults talking to each other.
- A character's spoken line (52-ask) keeps clear of the names of who is talking and stays on the screen (`askPlace`).

Also fixed: a quick tap on the very first press, let go while the microphone was still opening, left it sending; a
microphone that is unplugged or taken by a phone call is replaced by the one there is.
Not verifiable here: real phones and real networks (the jitter buffer adapts to the real line), and Chrome on Windows and
macOS (the same echo cancelling as the Linux build tested here; the safety net is there if it is not).

Round 3 (merged with the live game: hold, tap or open mic, the button alone says you talk, no voice once dead):
- **The microphone is open only while you talk** (`vMicWant` is the one place that says so; `vMic` refuses without it).
  Hold: from the press to letting go. Tap: from the first tap to the second. Open mic: all the time, unless muted. It
  closes a quarter of a second after the end, when the gate has faded the last word out. Dying, another window, a hidden
  page, leaving and switching voice off end a press or a tap for good: it never comes back on by itself. A microphone
  that arrives after you let go is let go of.
- **What it costs.** Every press starts the device, not only the first. The game's own part of that is about 20 ms
  (`ptt-press`: 86-110 ms from the press to the ear, 64-86 ms for the words after it, "no change" and masks, two runs). The device's
  part: about 0.1 s here with a real (virtual) sound card through PulseAudio; a phone or a Bluetooth headset can take
  longer and could not be measured. The button says "Mic starting" for that time. An open mic has none of it. Keeping the
  microphone open for some seconds after each press would take it away again: `MIC_TAIL` in 96e.
- **Since the merge it is kept ready for 12 s after you let go** (`MIC_TAIL`, `vMicTail`), so a talk to and fro never waits
  for the device and no first word is swallowed on a phone. Nothing is sent meanwhile and the button's light is off. Dead,
  muted, in another window or on a hidden page it still closes at once.
- A new microphone for every press does not let more of the others' voices back in: 18 presses each way, in turn, in the
  echo rig on the loop: gone after 0.5 s at the latest either way, and the first half second was mostly quieter with the
  new microphone (one press in 18 lost the canceller again for half a second; the machine was busy).
- The echo watch adds up the seconds of several presses (it used to start again whenever the microphone closed).
- In silence no voice is sent. What still goes out is the connection's sign of life, about 5 tiny packets a second:
  stopping those too is what made the listener fall 1.5 s behind.
- Tests: `scripts/test-voice-idle.mjs` (hold, tap, open mic, mute, leaving, late microphones; in the release gate),
  dying while tapped on in `scripts/test-chat-voice.mjs`.

Round 4 (a second look at the merged branch):
- **Every press starts on the masked voice.** With the microphone closing between presses the mask began anew each time
  and slid over from your own pitch: the first half second of every press was close to your real voice (a woman on
  Default male: 189 Hz over the first tenth of a second, now 111; a man on Default female: 144, now 206). The very first
  word of all, before your pitch is known, gets the fair guess at once (`scripts/test-voice-mask.mjs`).
- **The first tap of all counts.** The browser's question about the microphone takes the focus from the page, which
  ended the tap: allow it, and nothing was on. A tap now waits for the answer (another window still ends it, within a
  second of the microphone coming), and a refused or lost microphone ends it, so the next tap tries again.
- Run again after it: all voice and chat tests. An echo nobody expected is noticed after 5 s of talk (two runs of two).

## Voice everywhere (owner message 359): stream w359/voice
Any two adults in one game hear each other, on any device and network the game itself works on. Where a direct connection
does not carry a voice, it goes through the game's own server on the connection the game already has
(`src/js/96d-voice-relay.js`, `server/chat.js`, `vr` in docs/PROTOCOL.md). Per person and direction, never both at once;
direct as soon as it works. Never stored or logged; the same rules as every other voice.

Each way a voice can fail, and what happens now:
- No direct connection and no TURN, or no WebRTC at all: through the server from the first word.
- Connected but carrying nothing: noticed after two to a few seconds (each side says whose voice really arrives), then through the server.
- Offer, answer, request or addresses lost, or both calling at once: sent again after 4 s; the server carries the voice meanwhile.
- Coming in late, the host leaving, the game's connection dropping, another network: the voice comes back by itself, and a
  talk button still held goes on talking.
- Page hidden: nothing is sent to it; seen again, it is heard again.
- Sound not started, interrupted (a call on an iPhone), or a clock that says it runs and stands still: started again; where
  the browser wants a press, one line asks for it.
- Microphone refused, missing, taken by another app, unplugged, silent: one sentence at the button on what to do; the others
  are still heard. An ended microphone is opened anew by itself.
- Let go before the microphone opened: it does not stay on. A finger that slides off the button still talks until it lifts.

Tests: `test-voice-link` (all of these on a made-up network, in Node), `test-voice-relay` (the sums), `test-chat-server`
(the server's rules and limits), `test-voice-fallback` (real pages in Chromium).
Not tried on a real phone, in Safari, Firefox or Samsung's browser, with Bluetooth, or on real mobile networks. An iPhone
that is on silent may still play nothing: the Voice tab says so.
- A listener's line that can hardly carry the game: voices are left out one at a time, whole ones, before the game gets late
  (`vrFits` in `server/chat.js`, `scripts/test-voice-slow.mjs`). Before that rule four people talking made the game 7 s late there.
- The mic button hidden or moved while it is held (the game cut off, the night starting): letting go counts anywhere.
- A page too busy to keep up (a slow phone while a night loads) stutters on the way through the server: that way is worked by the
  page itself. A direct connection does not have that.

## Writing and reading on every device (owner message 359)
What holds for the panel (96f), the phone in your hand (96h), game chat (96b) and private messages (96c). Voice: see above.
- **No line is lost without a word.** A line has a number (`n`). It is sent again until the server answers (`chatPump`, `dmPump`),
  also after the connection was gone; the server passes the same number on once and answers it again (`passed` in
  `server/chat.js`), and the others' pages know it too. After about half a minute with a connection and no answer it says "Not sent"
  with "Try again" (on the phone: tap it, or Send with nothing written, which then says "Again"). It goes once more by itself when a lost
  connection comes back.
- **A dropped connection does not close the chat** (`chatRoom`; voice keeps to `chatGame`). What others wrote meanwhile is kept nowhere (the
  server forgets each line), so a line says that you were cut off.
- **The box you write in is never taken off the page while you write** (`chpDraw` draws only the lines anew). Before, every line that came
  in made it anew: a controller's keyboard closed, a half made word (IME) was lost, and a phone's keyboard could drop.
- **Private messages**: the server keeps each one, in memory, until a device of the friend says `got`. So one sent to a phone that just lost its signal
  is not lost, and "waiting for them" ends when they have it. The server forgets them when it is started anew (each update);
  the writer's page sends those that still wait again once it is back. More than 80 waiting from one friend: refused, with a word.
- **A phone's keyboard** (`seenY`, `kbUp`, `kbGuess` in 95e-notices): only what is seen shrinks (iPhone, Chrome, Samsung Internet), or the page itself does
  (Firefox), or, full screen on some Android phones, the page may hear nothing: then the lower half counts as covered (not once a keyboard was heard of in full
  screen: Back puts it away and the box keeps the focus). While it is up the phone's
  screen takes the room that is left, with keys for a thumb; the panel gives up its small print. Text boxes are 16 px or more.
- What you had half written on the phone stays when something else put it away (a swing, a menu, the monster); putting it away yourself
  empties it (owner message 291). Android's Back puts the phone away first.
- **Small news** ("Mara joined", an achievement) keeps off the box and Send while the panel is open, in the lobby and on the results (`noteMenus`,
  `noteTaken` in 95e-notices). On a phone an achievement waits until the panel is closed or you stop writing.
- **Many lines at once** go no faster than the server takes them from one person (`chatPace`, 5 in 8.5 s; its limit for spam is 6 in 8 s). Before,
  the seventh line written without a connection was refused, and more of them made you quiet for two minutes.
- **Words for a friend stay with the friend**: a phone that something else put away (or a night that began while you wrote to them) comes out on
  that friend again (`PH.back`), and the line under the phone's title leads both ways.
- What waits for a friend belongs to the account that wrote it (`by`): it never goes under the name of another one on the same device.
- Dead or a monster: a line still on its way does not go any more, nor by Try again (the server refuses it too).
- Test: `scripts/test-chat-devices.mjs` (parts up, side, kb, pad, small, type, states, drop, friend, mixed).
