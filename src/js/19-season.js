/* ===== The season: summer or winter (owner message 313) =====
   One choice in the game's setup (opt.sea: 0 Summer, 1 Winter), the same for every player and for whoever joins late
   (docs/work/seasons.md). Without it: summer, the woods as they always were. seaSet() takes it at the very start of making a
   world (loadWorld, 90-menu-ui); everything that looks, sounds or plays differently asks season() and keeps no choice of its own.
   In winter there is snow, bare trees, ice, tracks, breath, and the cold (55e); in summer none of it, at no cost.
   The woods stand in the same places in both: trunks, rocks, houses, water and ground heights are the same numbers. */
const SUMMER = 0, WINTER = 1;
const SEA = {n: SUMMER, names: ['Summer', 'Winter'],
  /* the weathers each season has (WX_NAMES in 31b): what the setup shows, and all it lets through */
  wx: [[0, 1, 2, 3, 4], [0, 1, 5, 6, 2, 4]],
  /* the same weather under its winter name */
  wxn: [{}, {2: 'Sleet', 4: 'Icy fog'}]};
const season = () => SEA.n;
/* the season a setup names. (One saved while there were months has the month in it, opt.mo, or opt.md for the real date it was
   played on: December, January and February are winter, everything else summer) */
const seaOf = o => { if (!o) return SUMMER; if (o.mo != null) { const m = +o.mo || +o.md; return m == 12 || m == 1 || m == 2 ? WINTER : SUMMER } return +o.sea === WINTER ? WINTER : SUMMER };
/* a weather this season has, else Changing */
const seaWx = (sea, wx) => SEA.wx[sea].includes(+wx) ? +wx : 0;
const seaWxName = (sea, wx) => SEA.wxn[sea][wx] || WX_NAMES[wx] || WX_NAMES[0];
/* the setup with this season in it: the weather follows, so nobody plans a thunderstorm in the snow */
const seaPick = (o, sea) => { const p = {...o, sea: +sea === WINTER ? WINTER : SUMMER}; delete p.mo; delete p.md; p.wx = seaWx(p.sea, p.wx | 0); return p };
/* the season of the world about to be made */
function seaSet(n) { SEA.n = n === WINTER ? WINTER : SUMMER; ICE.on = SEA.n; iceReset(); WILS[4].k = SEA.n ? 'fox' : 'coon'/* raccoons sleep through it (34) */ }
