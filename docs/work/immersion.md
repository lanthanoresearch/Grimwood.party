# Stream: immersion (a clean screen, a Realistic switch, touch symbols people know at once)

## Owner's words (message 121, verbatim; also in docs/OWNER_REQUESTS.md)
"and then kind of reevaluate the icons for the touchscreen controls or whatever. They need to reflect like the more classic approach, like the modern approach to how those symbols would be portrayed. Also, try to minimize how much pops up on your screen. Like whenever someone's chatting, voice chatting or whatever, you shouldn't see a pop-up. If you can't hear it, you can't hear it. As for like different pop-ups, like at the beginning of the game, at the end of the game, certain things are just on by default and can't be turned off, and that's going to be the game notifications. One thing that you have turned on by default but can turn off is the pop-up that prompts you to pick up stuff when you can. That's really useful. It's going to be needed. There should be a realistic toggle you can turn on, and that will show bare minimum pop-ups and anything on screen or stuff. Like maybe even like move the phone to a control button or something and completely hide it. Well, whatever. You just know what I mean. I'm saying pretty much just to make it a really good immersive experience."

Goes with controls (message 103: remapping, touch layouts for upright and sideways) and docs/work/simple-ui.md (message 112: symbols).

## 1. What may appear over the game
Write one list of everything that can show during a night (grep say(, toast(, coach, prt, tip, cards, badges, bars, dots) and give each one class:
| Class | What | Can it be turned off |
|---|---|---|
| Game | the opening (what the night is, who the monster is), the end and results, a lost connection, you are leaving | never |
| Pick up | the prompt that you can pick up, use, help | on by default, a switch turns it off |
| Learning | first-night tips | each shows once, a switch turns them off |
| Yours | your message number, achievements (own setting) | as today |
| Everything else | who is talking, what others do, remarks | **gone** |
- No name or sign when someone talks: you hear them or you do not. (Done for the night on fix/chat-badge.) Only your own open microphone has a small light.
- Never two at once, never over the middle of the view, never the same thing twice in a minute, each gone as soon as it has served.
- What a message told in words, the game shows instead where it can: a limp, blood, breath, a flickering torch, the sound of a full pouch.

## 2. Realistic
- One switch in Settings, on its own near the top, off by default, also offered in the pause screen: **Realistic**, with a symbol. For yourself only.
- On: only the Game class remains. No dot, no pick-up prompt (a hand reaches a little toward what it can take, in view), no bars, no numbers, no
  chat button and no number on it: the phone only buzzes and beeps, and opens with its key.
- Touch: the buttons fade away until a thumb is near, then show faintly; the phone is one of the control buttons that can be placed like the rest; the
  monster keeps what it cannot play without, drawn as faintly as possible.
- Nothing becomes impossible: every action still works the same way. Turning it off brings back exactly the settings from before.

## 3. Touch symbols
- Redraw every control symbol as one family that a player of any modern game knows without reading: solid white glyphs with one clear shape, same weight and optical size,
  no thin lines, no letters. Attack: a fist, or the weapon in hand; aim: a reticle; jump: a figure leaping; sprint: a running figure; stance: standing, crouching, lying
  figure showing the one you are in; pick up: an open hand; throw: an arm throwing; light: torch or flashlight as held; heal: a cross or bandage; drop: a hand letting go;
  the monster's roar, grab, climb and its sense (eye of heat, sound waves, outline) to match.
- The button shows what it will do right now (the weapon held, the thing in reach), and pressed, unavailable and waiting states are plain without colour alone.
- Look at them at true size on a phone (about 9 mm), over dark woods and bright fire, next to each other, and have a fresh reviewer name each one with no labels: all
  must be named right. The same set in Settings, How to play and the layout editor.

## Proof
- A test that plays a night with everything happening and lists all that appeared, by class: nothing outside the table; Realistic: only Game.
- Pictures of a minute of play at 844x390, 390x844 and 1280x720, normal and Realistic, first and third person, hunter and all monsters.

## Built: the switch (message 121, part 2)
Settings, Game, Realistic (`80r-realistic.js`, `S.realistic`), off by default, kept on the device. A hunter's screen then has no pick-up hint, no words at a person, no names, no belt words, no bar while something is done, no line about
what is in the hands. Left on purpose: the aim dot, what the game itself says, the first night's lessons, somebody asking for your thing, the sound arcs of Accessibility. The touch buttons stay as they are (each can be faded or
moved in Controls); fading them away by themselves is not built. The monster's display never changes. Test: `scripts/test-realistic.mjs`.
