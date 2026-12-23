# Stream: tired people, trees that lean, rain that is really there

Owner message 156 (verbatim in docs/OWNER_REQUESTS.md). Gameplay; wanted today or tomorrow.

## 1. Energy (first commit on the branch: done, check it)
Running uses energy (40-sim), a jump costs 16, is lower the more spent you are, and there is none while you pant (e.tired) or with less than 16 left: a
puff and a small dip of the knees instead. Check how it feels and looks, for AI people and for crossing gaps (22b-spans, 49-water-ai), that the energy
bar shows it, and that swimming, climbing, a swing and a throw when spent make the same sense.

## 2. Leaning trees
"Make sure that his head doesn't glitch through slanted trees and that you can't just run through them without bunking your head or whatever. You would wipe out."
- Every leaning or curved trunk, fallen or half fallen log, ramp and snag is as solid as it looks at every height of the body: feet, chest and head
  (trunkSlice in 45-climb gives the real trunk at a height; limbHit in 20-world does branches at head height). Walking into one with the head: you stop, the head
  moves back, a small bump and sound. Running into it: you go down (the same fall a branch gives), hurt a little, by speed. Crouched, you pass under where there is room. The monster too, by its own size.
- Not by surprise in the open: AI people and the monster steer round or duck; a player sees it (it is lit like any trunk). No getting stuck between trunk and ground. The camera does not go through it either.
- A Node test walks and runs at leaning trunks of each kind from all sides at three heights of person, crouched too: the head is never inside wood.

## 3. Rain
"Make sure the rain doesn't look two-dimensional on your screen and ... still hits you."
- Look at it first (scripts/shots-weather.mjs, light and heavy, standing, walking, looking up and down, by torch and flashlight, Low and High). It is drawn in the
  world already (31c-weather-draw.js), but reads as flat lines on the screen. Make it deep: near drops few, large and fast, far ones many, fine and
  soft, sheets drifting with the wind, lit by your light; drops that pass by the camera at the right angle when you turn or look up (looking up they come at you from a
  point), none through a roof or a thick crown. No glass-of-the-camera effect: never drops or streaks on the screen.
- **Dense rain hides what is far** (message 157: "through dense rain, you're not seeing super far. It's not a cloak or something in front of you that you see
  through. It's like a whole thing, like it gets foggy, kinda, but it's rain."): the air itself fills with rain with distance, in the world: near things clear, farther ones
  greyer and softer until they are gone, by how hard it rains; lights glow in it and reach less far; uneven, in drifting sheets. It takes the place of the flat layer. What people, AI
  people and the creature can see gets shorter by the same number (53-sense), so nobody is seen through rain nobody can see through. The same on every quality setting: no advantage on Low.
- It hits people: small splashes on shoulders, head, arms and the thing you hold, cloth and hair darken and shine (e.wet exists), water runs off a hat's brim, a torch hisses; the sound of it on a hood or hat when
  you are close or in first person.
- Water in the eyes: he is not sure he wants it. Small and rare: only looking up steeply into heavy rain with a bare face, the sight goes a little soft for a moment and a blink clears it; never in a fight, nothing to press;
  hats with a brim, hoods, goggles and masks stop it; off with "Less motion".
- No slower than now on Low (measure before and after).
