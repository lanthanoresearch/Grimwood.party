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
- Game chat: `src/js/96b-chat.js` (fading lines at the lower left, Enter for a quick line in a night, the dead talk to
  the dead), `server/chat.js` (adults only, nothing stored, rate limits, personal details refused, blocks respected).
- Personal details: `piiFind` in `src/js/71-filter.js` (phone numbers incl. spelled-out digits, emails incl. "at/dot",
  street addresses, postcodes, links, handles on other apps); `scripts/test-filter.mjs`.
- Friend messages, end to end encrypted: `src/js/96c-dm.js` (ECDH P-256 per device, AES-GCM, kept on the device;
  the server only queues sealed boxes in memory for 3 days).
- Voice: `src/js/96e-voice.js` (WebRTC mesh with perfect negotiation, HRTF, distance, walls/hills/trunks occlusion,
  forest/room/cave echo, push to talk on B or the mic button, open mic with a noise-following gate, per-person volume
  and mute, the echo-cancel loopback). Rules: living hunters are heard from where they stand by the living hunters
  and the dead near them; the creature is not a voice participant (it neither hears the hunters nor is heard by
  them; it talks only to another creature); the dead only by the dead; in the lobby and on the results everyone,
  plainly. Voice keeps going while the page is only out of focus (alt-tab, the notification shade), stops when the
  page is hidden, and comes back with the page even on the pause screen (`src/js/97-life.js`). A connection that
  will not come up says why (a toast once, and the Voice tab while it lasts).
- Masking: `src/js/96d-voice-mask.js` (AudioWorklet phase vocoder with the spectral envelope kept apart).
- UI: `src/js/96f-chat-panel.js`, `src/css/social3-chat.css` (the panel: This game / Friends / Voice with mute, volume,
  block, report; the dock beside Leave, on the pause screen and the results; the phone mic button and chat button in a
  night; Settings > Voice and chat).
- TURN: `deploy/turnserver.conf`, `deploy/install-turn.sh` (run by `deploy/install.sh` every time, so the live server
  sets it up on its next installer update; `TURN=0` skips it), `deploy/TURN.md`.
- Safety on the server: in a night the dead's chat reaches only the dead (the host's `lob` lists who is dead); reports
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
