# Better endings (owner message 403): where this stands

Paused early. **No ending has been changed yet.** `src/js/92a-endings.js` is as it was.

## Done
- `scripts/shots-endings.mjs`: a strip of pictures of any ending, for any monster (`mk=b|p|s|r cases=dawn,time,people,monster,last,lost,car`; also
  `sea`, `wx`, `map`, `place=slope`, `hurt=1`, `pub=1`, `size=270x480`). About 20 s a case. It has run for all four monsters
  (morning, killed, everybody dead) and for the Beast's others. The pictures were made but not yet looked at or judged.
- Before any change `test-endings` was green: 157 endings, 44 s. The other tests were not run.

## Found in the code, for the next step
- A monster's own behaviour in a film can be keyframed moments in `FMOV` (46e has the key to them), on each kind's own arms. Hook: wrap `wayMove` (46f);
  `fightNow` (46e) and `shrNow` (46g) both ask it first, and the Beast's rig only asks for a movement through it.
- People: the poses of 11e-poses (`e.psx = {id, r}`: kneel, sit, lean, hips, warm hands) blend and keep the feet planted; 11d-doing has helping up.
- The Shrike flies with `shrikeSet(m, {air: 1})`, `m.ground = false`, a real `m.vel`, and `wingStep(m, dt)` each frame (the film has to call it).
- The Skinwalker's shape is `m.dis = skinLook()`, `m.form`, and `skinStepF(m, dt)` each frame (2.5 s). It has one dead figure's look for everybody (19wm),
  so wearing the dead person's own clothes is not possible as things are: its stillness and stance have to do it.
- `finOut` and `finTaken` put the monster somewhere else; the results put the living back (`e.end`), so form and wings must be put back too.
- `test-together` part 3 wants the Shrike on the ground, in the picture, for the first 3 s of the morning.

## Open
1. Look at the strips and judge them.
2. Better scenes: finMorning, finGone, finKilled, finTaken (each monster its own way), finLast, finLost, finDriven. Not finFlown, finHeli, finSit.
3. Extend `test-endings`: no jumps of body or camera, nobody in the ground or in each other, every ending with every monster.
4. Look at winter, rain, slopes, an upright phone. Then test-endings, test-together, test-undef, smoke.
5. Up to six pictures in docs/work/pics-403/.
