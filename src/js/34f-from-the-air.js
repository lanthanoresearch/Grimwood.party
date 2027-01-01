/* ===== The night from high up (owner messages 461, 487) =====
   On the ground the night closes in a few dozen metres off. Whoever climbs away from it (the Shrike, the helicopter, a camera that flies) leaves it behind: the
   higher, the less there is to see, until everything below is one even black with the sky over it, and nothing tells the woods from the dome. Only fires and
   lamps show where the ground is. (30-render CMF upDk; the sky beyond the edge 31e) Coming down it is never darker than it was.
   k: 0 near the ground .. 1 from some 70 m up. Past the edge of the land it counts from the edge: whoever falls there falls through the colours */
const FLND = {k: 0};
function farLand(cam) {
  const g = rimDist(cam[0], cam[2]) > -6 ? rimH(cam[0], cam[2]) : terrainH(cam[0], cam[2]);
  FLND.k = /^(menu|res|rise)$/.test(G.phase) ? 0 : smooth(18, 70, cam[1] - g) * smooth(.5, .97, env.dk);
}
