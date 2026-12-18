// Debug views for scripts/shots-water.mjs (VIEWS=scripts/views-water-debug.mjs): where the water is drawn (magenta;
// bright = the near grid, dark = the far mesh), what screen-space reflection finds (red = a hit), and the foam channels.
const pondRing = `const P=__pond(),a=.7,x=P.x+Math.cos(a)*(P.R+3),z=P.z+Math.sin(a)*(P.R+3);__set({c:[x,Math.max(P.L,terrainH(x,z))+4.5,z],a:[P.x+Math.cos(a)*P.R*.3,P.L,P.z+Math.sin(a)*P.R*.3]})`;
export default (night) => [
  {n: 'dbg6-ring', t: night, pre: 'WW.dbg=6', set: pondRing, settle: 30, frames: 2},
  {n: 'dbg5-ring', t: night, pre: 'WW.dbg=5', set: pondRing, settle: 30, frames: 2},
  {n: 'dbg0-ring', t: night, pre: 'WW.dbg=0', set: pondRing, settle: 30, frames: 2},
  {n: 'dbg0-pond', t: night, pre: 'WW.dbg=0', set: `const P=__pond(),a=2.4;__set(__pondView(P,a,P.R*1.15+2,1.7))`, settle: 30, frames: 2},
  {n: 'dbg6-pond', t: night, pre: 'WW.dbg=6', set: `const P=__pond(),a=2.4;__set(__pondView(P,a,P.R*1.15+2,1.7))`, settle: 30, frames: 2},
  {n: 'dbg5-pond', t: night, pre: 'WW.dbg=5', set: `const P=__pond(),a=2.4;__set(__pondView(P,a,P.R*1.15+2,1.7))`, settle: 30, frames: 2},
  {n: 'dbgx-off', pre: 'WW.dbg=0', frames: 0, settle: 0},
];
