# The dome over the world (owner messages 447 to 449)
- `21e-dome.js`. The line it stands on (`domeLine`): the lip of the world (21c) less the deepest notch near by, smoothed, so it always stands on rock. Everybody has the same one; nothing goes over the wire.
- `domeS(p)` 1 on the glass; `domeGap(p)` metres to it; `domeKeep` puts something back inside; `domeBody` also takes the speed toward it. Called from moveBody, flyMove, worldFall, the ragdoll's particles, loose items and the camera.
- Look: `DOM_FS`, drawn over the finished picture only when the camera is near (62 m on the ground, 260 m high up). Colors from the night's own palette (31e). Ripples: `domeHit`, the last four. Cost: nothing at all anywhere else.
- Sky (31-sky `dmap`): from 70 m up the stars and clouds turn into a picture on the dome; the moon and sun do not (they are far outside). On the ground nothing changed.
- Helicopter: `domeGate`, `domeHeli`. What is past the glass is cut away (uCut in 54i).
- Trees: none so near that it would touch the glass even if it fell that way (20-world treeAt); none lean over the edge any more.
- No crack (the owner took that back). Achievement `e_dome`; `d_rim` and `x_leap` are gone.
- Tests: test-dome (parts). Pictures: shots-dome.
