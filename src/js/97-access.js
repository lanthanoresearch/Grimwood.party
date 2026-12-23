/* ===== Accessibility and sound options that live outside the renderer =====
   Text size (S.txt 1|2): the type scale grows a step (html.tx2, main.css).
   Less motion (S.calm): screens and buttons change without sliding or fading (html.calm, main.css).
   Mono sound (S.mono): the output is mixed down to one channel, so one earbud hears everything.
   The audio graph itself (60-audio.js) is untouched: mono is set on the context's output only. */
function accApply() {
  const h = document.documentElement;
  h.classList.toggle('tx2', S.txt == 2);
  h.classList.toggle('calm', !!S.calm);
  accMono();
}
/* the audio context is made at the first tap or key, so mono is (re)applied whenever it exists and differs */
function accMono() {
  try {
    const c = typeof AU != 'undefined' && AU && AU.ctx;
    if (!c || !c.destination) return;
    const want = S.mono ? 1 : Math.min(2, c.destination.maxChannelCount || 2);
    if (c.destination.channelCount != want) { c.destination.channelCount = want; c.destination.channelInterpretation = 'speakers' }
  } catch (e) {}
}
/* a knock on wood, to set the volume by */
function accTestSound() {
  try { if (typeof audioInit == 'function') audioInit() } catch (e) {}
  accMono();
  /* the context may still be starting: give it a moment */
  setTimeout(() => { try { sfx('knock', null, 1) } catch (e) {} }, 80);
}
accApply();
setInterval(accMono, 1000);
