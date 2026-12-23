# Stream: chat-voice (age check, text chat, proximity voice, voice masking, safety)

Owner message 87 (verbatim in docs/OWNER_REQUESTS.md).

## Age check (first launch, before any chat)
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
- Age: `src/js/96a-age.js` (asked once after the warning; minors keep only the month they turn 18 (stored as the 1st of
  the month after it, so never the birthday or its day); the account keeps the
  stricter answer; `acct` op `age` in `server/social.js`). Settings > Voice and chat shows it; a minor cannot change it.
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
  Report sit in plain sight: tap a name in the chat, or the People tab (Voice for adults) with Block and Report on
  each row for anyone under 18.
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
