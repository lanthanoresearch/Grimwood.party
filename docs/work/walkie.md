# Walkie-talkie (owner message 371)

A thing you carry without using it: clipped high on the chest, by the shoulder. No animation, no button of its own. Whoever talks
as they always do (hold to talk, tap, open mic) is heard by everybody else with one, up to ten times as far as a voice carries.

- Only between two living people who both have one. Everybody close by hears the plain voice as now, with or without one.
- Close by (where you really hear the person) there is only the plain voice, never both. Everywhere further off: only the walkie.
  The change from one to the other is soft, and doesn't flip back and forth at the edge.
- Sounds like a walkie-talkie: thin (about 350-3000 Hz), a little crushed, crackle under the words, a short click and hiss as
  somebody starts and stops. From your own chest, not from where they stand.
- Reach: ten times a voice (about 400 m), falling apart towards the end. Low ground, deep valleys, caves, and hills between the two
  make it worse: more crackle, words drop out, in the worst places almost nothing gets through.
- The rules for voice stay: adults only, never to or from a monster, the dead say nothing in a night (they may go on hearing what
  they could hear), mute and volume per person work the same. The server must hold to them too.
- It is a thing like the others: in loadouts, on the ground, taken from the dead, dropped, torn off or lost as chest things are.
- Works over both ways a voice travels (straight, and through the server), and costs little when nobody talks.

## How it is built

| Where | What |
|---|---|
| `39o-walkie.js` | having one (`e.pk.walkie`, so it goes to everybody with the rest of what is carried), putting it down, which are laid about, its place on the chest (`WKP`, measured per coat), its shape |
| `96d-voice-walkie.js` | how well it gets through (`vwQ`: distance, the hill between, low ground and walls at both ends; the same both ways), near or far (`vwStep`), the sound (`vwCore`, on the audio thread) |
| `96e-voice.js` | sends to somebody far off when `vwSends`; mixes the two ways of hearing them |
| `54c-flares.js` | on the ground it is sent to older pages as a tourniquet with the mark `wk` |
| `96f-chat-panel.js` | a small walkie-talkie before the words of somebody who comes over it now |

- It takes no loop on the belt. In a loadout it stands in the place of a tourniquet, a first-aid kit or a fire kit (`so: 4`): that is what it costs.
- Everybody starts a night with what they picked; some lie about in houses, cabins, barns, camps and wrecks (`WK_AMT`, by the
  amount of gear; often two together, one alone is no use), but only in online games.
- AI people never pick or look for one, and what they carry is not changed.
- Drop with empty hands puts it down. A hard blow can tear it off (1 in 10). The dead leave it.
- It changes over at about 24 m in the open going away and at 16 m coming back; through walls sooner. There it is about as loud as the plain
  voice was, and grows to its full strength by about 50 m (`vwEase`), so walking apart never makes anybody louder at one step. It shuts half a
  second after the last sound: a breath between two sentences makes no click. If it hardly gets through
  and the plain voice still does, the plain voice stays: nobody is worse off for having one.
- No names of talkers in a night (owner message 121), so nothing on the screen says who it is; the Voice page's list does.
- The server's limits did not change: it already lets everybody in a game talk to everybody (the lobby does).

Tests: `scripts/test-walkie.mjs` (`sound`, `rules`, `thing`, `page`; `wav=out.wav` to listen). Pictures: `scripts/shots-walkie.mjs`,
`scripts/shots-slots.mjs load=walkie`.
