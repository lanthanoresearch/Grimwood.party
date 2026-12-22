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
