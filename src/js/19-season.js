/* ===== The season: summer or winter =====
   One switch, chosen in the game's setup (opt.sea) beside the weather, the same for every player and for whoever joins
   late (docs/work/seasons.md). seaSet() reads it at the very start of making a world (loadWorld, 90-menu-ui); everything
   that looks, sounds or plays differently asks season() and nothing keeps a choice of its own.
   The woods stand in the same places in both seasons: trunks, rocks, houses, water and ground heights are the same
   numbers. Winter changes what they look like, what falls from the sky and how it is to be out there. */
const SUMMER = 0, WINTER = 1;
const SEA = {n: SUMMER, names: ['Summer', 'Winter'],
  /* the weathers each season has (WX_NAMES in 31b): what the setup shows, and all it lets through */
  wx: [[0, 1, 2, 3, 4], [0, 1, 5, 6, 2, 4]],
  /* the same weather under its winter name */
  wxn: [{}, {1: 'Clear and cold', 2: 'Sleet', 4: 'Freezing fog'}]};
const season = () => SEA.n;
const seaOf = o => o && +o.sea === WINTER ? WINTER : SUMMER;
/* a weather this season has, else Changing */
const seaWx = (sea, wx) => SEA.wx[sea].includes(+wx) ? +wx : 0;
const seaWxName = (sea, wx) => SEA.wxn[sea][wx] || WX_NAMES[wx] || WX_NAMES[0];
/* the setup with this season in it: the weather follows, so nobody plans a thunderstorm in the snow */
const seaPick = (o, sea) => ({...o, sea, wx: seaWx(sea, o.wx | 0)});
/* the season of the world about to be made */
function seaSet(sea) { SEA.n = sea === WINTER ? WINTER : SUMMER; ICE.on = SEA.n; iceReset(); WILS[4].k = SEA.n ? 'fox' : 'coon'/* raccoons sleep through it (34) */ }
