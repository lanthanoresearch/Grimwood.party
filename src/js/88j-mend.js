/* ===== Nobody stays broken =====
   A place, a turn or a bone that is not a number spreads to all it touches and never goes away by itself: the person is
   gone from the screen, and whoever watches them sees nothing but black till the end of the night (owner messages 199,
   200, 204; there it was the creature's arm in a kill whose movement had not arrived yet, 11-rig). Every such fault is to be
   mended where it begins; this is for the one nobody has met yet. It is looked at before every step of
   the night (40 simStep: a place at Infinity, met before it was mended, held the page for good) and once a frame for everyone:
   - someone whose place is lost stands where they last were, and a bad speed or turn is dropped;
   - a body whose bones are lost is built anew at once, in the same frame (the dead go on lying);
   - a view that is lost is worked out afresh, and until then the last good one stays. */
const fin = v => v - v === 0, fin3 = p => !!p && fin(p[0] + p[1] + p[2]);
function mendEnt(e) {/* (however it was thrown) */const q_=e.vel&&hypot(e.vel[0],e.vel[1],e.vel[2]);if(q_>TERMINAL)e.vel=q_<1e9?mul(e.vel,TERMINAL/q_):[0,0,0];
  if (!Array.isArray(e.pos)) return;
  if (fin3(e.pos) && !nowhere(e.pos[0], e.pos[2])) { const o = e.okP || (e.okP = [0, 0, 0]); o[0] = e.pos[0]; o[1] = e.pos[1]; o[2] = e.pos[2] }
  else { oops('lost place', Error((e.mon ? 'monster ' : 'person ') + e.state)); e.pos = e.okP ? [...e.okP] : [0, terrainH(0, 0), 0]; e.vel = [0, 0, 0]; e.nsO = [0, 0, 0]; e.nsT = null }
  if (e.vel && !fin3(e.vel)) e.vel = [0, 0, 0];
  if (e.wv && !fin(e.wv[0] + e.wv[1])) e.wv = [0, 0];
  for (const k of ['yaw', 'look', 'pitch']) if (e[k] != null && !fin(e[k])) e[k] = 0;
  if (e.life != null && !fin(e.life)) e.life = e.state == 'dead' ? 0 : 50;
  if (e.fallK && !fin3(e.fallK)) e.fallK = null;
  if (e.an) for (const k in e.an) if (!fin3(e.an[k])) delete e.an[k];
  if (e.hd2 && !fin3(e.hd2)) e.hd2 = null;
}
const rigBad = r => { const B = r.B; let s = 0; for (let i = 0; i < B.length; i++) s += B[i]; const P = r.P; return !fin(s) || !!P.pel && !fin3(P.pel) || !!P.hea && !fin3(P.hea) };
{ const f = Rig.prototype.update;
  Rig.prototype.update = function (e, dt, G) {
    mendEnt(e); f.call(this, e, dt, G);
    if (!rigBad(this)) return;
    oops('lost body', Error((e.mon ? 'monster ' : 'person ') + e.state + ' ' + ((e.anim || {}).n || '')));
    for (const k of Object.keys(this)) delete this[k];
    Object.assign(this, rigFor(e));
    if (e.state == 'dead') { e.deadT = max(e.deadT || 0, 9); e.frozen = 0 }
    mendEnt(e); f.call(this, e, dt, G);
  } }
/* the view (85 draw): everything it remembers from frame to frame that went bad is forgotten */
function mendView(cam, D, fov) {
  if (fin3(cam) && fin3(D) && fin(fov)) return true;
  oops('lost view', Error('camera'));
  for (const k of ['y', 'h', 'ly', 'se', 'dst', 'ai', 'nf']) if (!fin(CAMV[k])) CAMV[k] = k == 'y' || k == 'h' ? null : 0;
  if (CAMV.bp && !fin(CAMV.bp[0] + CAMV.bp[1])) CAMV.bp = null;
  for (const k of ['yaw', 'pitch']) if (!fin(IN[k])) IN[k] = 0;
  return false;
}
