/* ===== Settings, Controls: what each control really does, and giving a job a control of its own (80b-jobs) =====
   Every row in the key and button lists says under its name what that control does. A control with several jobs opens
   to a list of them: each with what it is and when, and 'Give it its own control' (which at once asks for the key or
   button) or 'Put it back'. A job that has its own control also gets a row of its own under the shared one.
   Touch has the same lists, for its buttons; there a job gets a button of its own, placed where there is room.
   Anything that would leave a job a night needs without any control asks first, and what is already missing is said on
   top of the list with a way to fix it. */
const JUI = {open: {}, pend: null};
const devName = d => d == 'kb' ? 'keyboard and mouse' : d == 'pad' ? 'controller' : 'touch';
const ctlName = (a, dev) => dev == 'touch' ? (TBT[a] || [])[1] || ACT[a].n : ACT[a].n.replace(/^Monster: (.)/, (m, c) => c.toUpperCase());
/* what a control is called on this device: the key or button too, when it has one */
const ctlTag = (a, dev) => { /* an action made for the job: just its key */ if (ACT[a] && ACT[a].job) return dev == 'touch' ? 'its own button' : bindsOf(dev, a).filter(Boolean).map(t => tokName(dev, t)).join(' or '); const t = dev == 'touch' ? null : bindsOf(dev, a).find(Boolean); return ctlName(a, dev) + (t ? ' (' + tokName(dev, t) + ')' : '') };
const jobWho = j => j.r == 'm' ? 'The monster' : j.r == 'a' ? 'Everyone' : 'Hunters';

/* ---------- jobs without a control ---------- */
/* the ones a night needs that nothing on this device does */
const jobsDead = dev => JOBS.filter(j => j.need && !jobOwn(j, dev) && !(jobHere(j.id, dev) && (dev == 'touch' || jobOf(j, dev).some(a => bindsOf(dev, a).some(Boolean)))));
/* do f, unless it leaves such a job with nothing: then ask first */
function jobGuard(dev, f) {
  const keep = JSON.stringify([S.kb, S.pb, S.sep, S.x, S.posL, S.posP]), was = new Set(jobsDead(dev)); f();
  const lost = jobsDead(dev).filter(j => !was.has(j)); if (!lost.length) return;
  [S.kb, S.pb, S.sep, S.x, S.posL, S.posP] = JSON.parse(keep); touchPosSync(); bindSync(); saveAll();
  const n = lost.map(j => j.n.charAt(0).toLowerCase() + j.n.slice(1));
  dlgOpen({title: 'Then nothing does this', text: `With ${devName(dev)} you could no longer ${n.slice(0, 3).join('; ')}${n.length > 3 ? '; and ' + (n.length - 3) + ' more' : ''}. You can set another control for it any time.`,
    buttons: [['Leave it as it was', 'big'], ['Do it anyway', 'txt', () => { f(); drawSet() }]], focus: 0});
}
/* the line on top when something is missing already */
function jobMissing(p, dev) {
  const L = jobsDead(dev); if (!L.length) return;
  const w = el('div', 'bcon'); w.setAttribute('role', 'alert'); w.append(el('p', null, 'Nothing does this now: ' + L.map(j => j.n.charAt(0).toLowerCase() + j.n.slice(1)).join('; ') + '.'));
  const r = el('div', 'row'), b = el('button', 'sm', 'Fix it'); b.onclick = () => { for (const j of L) { if (S.sep[j.id]) jobMerge(j.id); if (dev != 'touch' && !jobOf(j, dev).some(a => bindsOf(dev, a).some(Boolean))) bindReset(dev, jobOf(j, dev)[0]) } drawSet() };
  r.append(b); w.append(r); p.append(w);
}

/* ---------- giving and putting back ---------- */
function jobGive(id, dev) {
  const j = JOB[id], was = S.sep[id]; JUI.open[jobOf(j, dev)[0]] = 1;
  if (dev == 'touch') { jobSplit(id); tbShow(j.tb || j.own, true); toast(`${j.s} has its own button now. Move and resize puts it where you like.`); drawSet(); return }
  jobSplit(id);
  if (jobOwn(j, dev)) { toast(`${j.s} is only on ${tokName(dev, bindsOf(dev, j.own).find(Boolean))} now.`); drawSet(); return }
  /* asks for its key at once; backing out leaves everything as it was (jobPend) */
  JUI.pend = {id, dev, was}; BCAP = null; bindCapture(dev, j.own, 0);
}
/* the list is drawn again with nothing listening any more: was a key given? */
function jobPend() {
  const q = JUI.pend; if (!q || BCAP || BCON) return; JUI.pend = null;
  if (!jobOwn(JOB[q.id], q.dev) && !q.was) jobMerge(q.id);
}

/* ---------- the rows ---------- */
/* what a control does, short, under its name */
function jobLine(a, dev) {
  const L = jobsOf(a, dev), here = L.filter(j => j.fix || jobHere(j.id, dev)); if (!L.length) return null;
  return here.length ? here.map(j => j.s).filter((s, i, A) => A.indexOf(s) == i).join(', ') : 'Nothing now: each of its jobs has its own control';
}
/* can its list be opened: only when there is something in it to choose */
const jobMany = (a, dev) => jobsOf(a, dev).length > 1;
/* the name cell of a row, with what it does and the arrow that opens its jobs */
function jobHead(a, dev, n) {
  const c = el('div', 'srl'), t = jobLine(a, dev), D = ACT[a] && ACT[a].d; c.append(el('span', 'jnm', n)); if (t || D) c.append(el('small', null, t && t != n ? t : D || ''));
  if (!jobMany(a, dev)) return c;
  const b = el('button', 'jbt'), on = !!JUI.open[a], k = jobsOf(a, dev).length; b.append(el('span', null, on ? 'Hide' : k + ' jobs')); b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>');
  b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', `${n}: ${on ? 'hide' : 'show'} its ${k} jobs`); b.onclick = () => { JUI.open[a] = !on; drawSet() }; c.append(b); return c;
}
/* the open list of a control's jobs */
function jobList(a, dev) {
  const w = el('div', 'jobs'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'What ' + ctlName(a, dev) + ' does');
  for (const j of jobsOf(a, dev)) {
    const r = el('div', 'job'), here = j.fix || jobHere(j.id, dev), own = !j.fix && jobOwn(j, dev), sep = !j.fix && S.sep[j.id], c = el('div', 'jt'), on = dev == 'touch' ? j.tb || j.own : j.own;
    c.append(el('b', null, dev == 'touch' && j.t || j.n));
    const where = jobFixed(j, a, dev) ? 'Stays here.' : !here ? (own ? `Only on ${ctlTag(on, dev)}.` : 'Nothing does it.') : own ? `Here, and on ${ctlTag(on, dev)}.` : sep ? `No ${dev == 'touch' ? 'button' : 'control'} of its own on ${devName(dev)} yet, so it is still here.` : 'Only here.';
    c.append(el('small', null, `${jobWho(j)}. ${j.w ? j.w + ' ' : ''}`), el('small', 'jw' + (here ? '' : own ? ' ok' : ' no'), where)); r.append(c);
    if (!jobFixed(j, a, dev)) {
      const q = el('div', 'jb'), mk = (t, cls, f, l) => { const b = el('button', cls, t); b.setAttribute('aria-label', t + ': ' + j.n + (l || '')); b.onclick = f; q.append(b) }, give = dev == 'touch' ? 'Give it its own button' : 'Give it its own control';
      if (!sep) mk(own && dev != 'touch' ? 'Take it off here' : give, 'sm', () => jobGive(j.id, dev), own ? `. It stays on ${ctlTag(on, dev)}` : '');
      else {
        if (!own) mk(dev == 'touch' ? 'Add its button' : 'Set it', 'sm', () => jobGive(j.id, dev));
        mk('Put it back', own ? 'sm' : 'txt', () => { jobMerge(j.id); toast(`${j.s} is back on ${ctlName(jobOf(j, dev)[0], dev)}.`); drawSet() });
        if (!own && sep != 2) mk('Take it off here anyway', 'txt', () => { jobGuard(dev, () => jobSplit(j.id, 2)); drawSet() });
      }
      r.append(q);
    }
    w.append(r);
  }
  return w;
}
/* the rows of jobs that have an action made for them, right under the control they came from */
const jobRows = (a, dev) => ACTS.filter(A => A.job && jobShown(A) && jobOf(JOB[A.job], dev)[0] == a);

/* ---------- touch ---------- */
/* the buttons that do more than one thing, with their jobs */
function drawTouchJobs(p) {
  p.append(setHead('What each button does'), setNote('A button works out what you mean from what you hold and what is in front of you. Open one to see all it does, and give any of it a button of its own.'));
  jobMissing(p, 'touch');
  for (const a of ['use', 'act', 'throw', 'jump', 'run', 'crouch', 'drop', 'light', 'head', 'grab']) {
    if (!TB_BASE.h.includes(a) && !tX(a)) continue; if (!jobsOf(a, 'touch').length) continue;
    const r = el('div', 'sr jr'), i = el('i', 'ic2'); i.innerHTML = svg(TBT[a][0]); r.append(i, jobHead(a, 'touch', TBT[a][1])); r.dataset.hint = TBT[a][3]; p.append(r);
    if (JUI.open[a] && jobMany(a, 'touch')) p.append(jobList(a, 'touch'));
  }
}
/* the two layouts, as they look, each opens the editor */
function drawLayouts() {
  const w = el('div', 'lays');
  for (const o of touchOri() == 'P' ? ['P', 'L'] : ['L', 'P']) {
    const b = el('button', 'lay'), t = el('span', 'lt'); b.append(layThumb(o, o == 'P' ? 104 : 74)); t.append(el('b', null, o == 'P' ? 'Phone upright' : 'Phone sideways'), el('small', null, o == touchOri() ? 'How you hold it now' : 'The other way'), el('span', 'go', 'Move and resize'));
    b.append(t); b.setAttribute('aria-label', 'Move and resize the buttons, phone ' + oriName(o)); b.dataset.hint = 'Drag the buttons where your thumbs want them, line them up, resize them, try them. Each way of holding the phone keeps its own layout.'; b.onclick = () => openEdit(o); w.append(b);
  }
  return w;
}
/* one of the ready-made starts, for both ways of holding the phone */
function layPick(k) {
  const go = () => { S.tly = k; for (const o of ['P', 'L']) layStart(k, o); saveAll(); buildTouch(); drawSet() };
  if (S.tly != 'own') return go();
  dlgOpen({title: 'Use ' + LAYS[k][0].toLowerCase() + '?', text: 'It takes the place of the layouts you made, upright and sideways. The three saved ones in the editor stay.', buttons: [['Keep mine', 'txt'], ['Use it', 'big', go]]});
}
function drawExtras() {
  const w = el('div', 'chips'); w.dataset.hint = 'A button of its own for this. The main buttons already work out what you mean.';
  for (const id of new Set([...tbExtras(0), ...tbExtras(1)])) {
    if (id == 'mview') continue; const on = tX(id), b = edBtn('sm chip', TBT[id][0], TBT[id][1], () => { jobGuard('touch', () => tbShow(id, !on)); drawSet() }); b.setAttribute('aria-pressed', on); b.title = TBT[id][3]; w.append(b);
  }
  return w;
}
