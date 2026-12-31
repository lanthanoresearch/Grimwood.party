/* ===== Realistic (owner messages 121, 239; docs/work/immersion.md) =====
   A switch in Settings, Game, off unless somebody turns it on, for this device: nothing helps you on the screen any more. No word about what
   you can pick up or do (at the edge, 86, or at a person, 52v), no names over heads (52u), no words about your belt (39b), no bar while you do
   something, no line about what came into your hands. The aim dot stays (87: it is how one aims), and so does what the game itself has to say
   (how the night begins and ends, a lost connection), the first night's lessons while they run, and somebody asking you for something.
   Everything works as before; only the telling is gone. The monster's own display never changes by it (message 239). */
const realOn = () => !!S.realistic && !(G.me && G.me.mon);
/* a setting that has nothing to say while Realistic is on: there, but not to be pressed */
function realRow(r) { if (S.realistic) { r.classList.add('soff'); for (const b of r.matches('button') ? [r] : r.querySelectorAll('button')) b.disabled = true } return r }
