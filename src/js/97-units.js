/* ===== Units: every length, height and speed the game shows goes through here =====
   Feet and inches by default (a person is 5'10"); Settings -> Game -> Units switches to metric (1.78 m).
   The game itself always works in metres; only what is shown changes. */
const UNIT_OPTS = [['imp', 'Feet and inches'], ['met', 'Metric']];
const metric = () => S.units == 'met';
/* a person's height: 5'10" or 1.78 m */
function fmtHeight(m) {
  if (metric()) return m.toFixed(2) + ' m';
  const t = round(m / .0254), ft = floor(t / 12);
  return ft + '\'' + (t - ft * 12) + '"';
}
/* a short length (a jump, a reach, a distance to something close): 6 ft / 1.8 m */
function fmtLen(m) {
  if (metric()) return (m < 10 ? m.toFixed(1).replace(/\.0$/, '') : String(round(m))) + ' m';
  const f = m / .3048;
  return (f < 10 ? f.toFixed(1).replace(/\.0$/, '') : String(round(f))) + ' ft';
}
/* how far someone went: 980 ft, 1.4 mi / 300 m, 1.4 km */
function fmtDist(m) {
  if (metric()) return m >= 1000 ? (m / 1000).toFixed(1) + ' km' : round(m) + ' m';
  const mi = m / 1609.344;
  return mi >= .19 ? mi.toFixed(1) + ' mi' : round(m / .3048 / 10) * 10 + ' ft';
}
/* a speed: 12.3 mph / 5.5 m/s */
function fmtSpeed(v, dp = 1) { return metric() ? v.toFixed(dp) + ' m/s' : (v * 2.236936).toFixed(dp) + ' mph' }
/* a weight: 2.2 lb / 1 kg */
const fmtMass = kg => (metric() ? kg : kg * 2.20462).toFixed(1).replace(/\.0$/, '') + (metric() ? ' kg' : ' lb');
/* the number and unit for one of the stats (39-stats.js units are metric) */
function statVal(s, v) {
  if (s.unit == 'm/s') return metric() ? [v, ' m/s'] : [v * 2.236936, ' mph'];
  if (s.unit == 'm') return metric() ? [v, ' m'] : [v / .3048, ' ft'];
  return [v, s.unit ? (s.unit == '%' ? '%' : ' ' + s.unit) : ''];
}
