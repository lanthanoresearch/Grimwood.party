# The moon over the night (owner message 462)

- `src/js/32a-moon.js`. `nightGone()` 0..1 (a night without an end: the phone's clock), `moonAt(q)` its place, `moonNow()` for this phase (cut: start, play/over/rise: the time, else where it always stood).
- `env.moonV`: where it is seen (sky, dome, water, clouds). `env.moonD`: where the light and all shadows come from. It follows in steps of about a third of a degree, when a whole new set of baked shadows is ready (second cache `SB.b`, a tile every few frames, `moonSwap`).
- As bright on the ground low as high: `setEnv` (85).
- Dawn: play's last 4.5 % as before; the closing scene goes on from that light when the night ran to its end (92 riseCam). `wxApply`: haze and sky light fade with k, nothing jumps.
- Test: test-moon. Pictures: shots-moon (look=up, down, east).
