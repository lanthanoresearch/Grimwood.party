// Six bodies that differ as much as a night cares about, for the checks that need a fixed set of people (test-builds: is
// there a best build; shots-body). They are only in the checks: the game has no ready-made people (owner message 143).
// t: size as the slider place (-1 shortest .. 1 tallest), b: build, wi: wits, f: every feat point spent. In older notes
// they are called All-rounder, Scout, Tank, Runner, Ghost and Hunter, in this order.
export const BODIES = [
  {n: 'average', t: 0, b: 0, wi: 0, f: {sp: 2, str: 2, ey: 2, tg: 2, sta: 2, ft: 2}},
  {n: 'thin, sharp', t: -.15, b: -.45, wi: .45, f: {sp: 2, str: 0, ey: 4, tg: 1, sta: 3, ft: 2}},
  {n: 'big, heavy', t: .35, b: .9, wi: -.4, f: {sp: 1, str: 4, ey: 1, tg: 4, sta: 0, ft: 1}},
  {n: 'tall, thin', t: .5, b: -.5, wi: 0, f: {sp: 4, str: 0, ey: 1, tg: 1, sta: 4, ft: 2}},
  {n: 'short, thin', t: -.7, b: -.4, wi: .2, f: {sp: 3, str: 1, ey: 3, tg: 1, sta: 3, ft: 3}},
  {n: 'solid, sharp', t: .15, b: .35, wi: .25, f: {sp: 1, str: 3, ey: 4, tg: 1, sta: 1, ft: 1}},
];
/* run this inside the game: BODIES, and apOfBody(one of them, a look to keep) */
export const BODIES_SRC = `globalThis.BODIES=${JSON.stringify(BODIES)};globalThis.apOfBody=(B,ap)=>cleanAp({...(ap||AP0),h:hOfTall(1+TALL_SPAN*B.t,ap),b:B.b,wi:B.wi,...B.f});`;
