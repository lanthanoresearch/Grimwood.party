/* ===== What you carry (docs/work/clear-screen.md) =====
   Nothing on the screen says what you hold, wear or have in your pouches: you remember what you picked up, and you see
   it on your own body. Settings, Game, 'Show what you carry' (off until you turn it on, and apart from the prompts for
   picking things up) puts a small list on the screen: a line a thing, its name and how many. What is in the gun counts
   first, with what is left for it in the pouch; then what else is there to shoot with or to treat a wound. */
let carryS = null;
/* [name, count, note] for everything there is a number to know about. Loading: the count blinks softly */
function carryList(me) {
  const L = [], p = me.pk || {}, cap = s => s[0].toUpperCase() + s.slice(1), used = {};
  const gun = (t, load) => {
    const g = t && GUNS[t.k]; if (!g) return;
    const k = PK_OF[t.k], n = p[k] | 0, first = !used[k]; used[k] = 1;
    L.push([cap(NAMES[t.k]), (t.ammo | 0) + ' / ' + g.cap, first && n ? '+ ' + n : '', load]);
  };
  gun(me.tool, me.rl > 0); gun(me.back);
  if (p.rv > 0 && !used.rv) L.push([p.rv == 1 ? 'Revolver round' : 'Revolver rounds', p.rv]);
  if (p.sg > 0 && !used.sg) L.push([p.sg == 1 ? 'Shotgun shell' : 'Shotgun shells', p.sg]);
  if (p.med > 0) L.push([p.med == 1 ? 'First-aid kit' : 'First-aid kits', p.med]);
  const tq = (p.tq | 0) + (me.tool && me.tool.k == 'tq' ? 1 : 0);
  if (tq) L.push([tq == 1 ? 'Tourniquet' : 'Tourniquets', tq]);
  return L;
}
/* each frame, from hud() (86); the list is built again only when something in it changed */
function gearHud(me, al) {
  const L = S.carry && al && me && !me.mon ? carryList(me) : [], k = JSON.stringify(L);
  if (k === carryS) return; carryS = k;
  let d = $('kitr'); if (!d) { if (!L.length) return; d = el('div'); d.id = 'kitr'; d.setAttribute('role', 'status'); d.setAttribute('aria-label', 'What you carry'); $('hud').append(d) }
  d.textContent = ''; d.hidden = !L.length;
  for (const [n, c, more, ld] of L) { const b = el('b', ld ? 'ld' : null, String(c)); if (more) b.append(el('small', null, ' ' + more)); d.append(el('span', null, n), b) }
}
