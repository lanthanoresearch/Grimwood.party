/* ===== Settings, Controls: what each control really does, and giving a job a control of its own (80b-jobs) =====
   Every row in the key and button lists says under its name what that control does. A control with several jobs opens
   to a list of them: each with what it is and when, and 'Give it its own control' (which at once asks for the key or
   button) or 'Put it back'. A job that has its own control also gets a row of its own under the shared one.
   For the keyboard and mouse and for a controller; on a touch screen every button keeps all its jobs.
   Anything that would leave a job a night needs without any control asks first, and what is already missing is said on
   top of the list with a way to fix it. */
const JUI = {open: {}, pend: null};
const devName = d => d == 'kb' ? 'keyboard and mouse' : 'controller';
const ctlName = a => ACT[a].n;
/* what a control is called on this device: the key or button too, when it has one */
const ctlTag = (a, dev) => { /* an action made for the job: just its key */ if (ACT[a] && ACT[a].job) return bindsOf(dev, a).filter(Boolean).map(t => tokName(dev, t)).join(' or '); const t = bindsOf(dev, a).find(Boolean); return ctlName(a, dev) + (t ? ' (' + tokName(dev, t) + ')' : '') };
const jobWho = j => j.r == 'm' ? 'The monster' : j.r == 'a' ? 'Everyone' : 'People';

/* ---------- jobs without a control ---------- */
/* the ones a night needs that nothing on this device does */
const jobsDead = dev => JOBS.filter(j => j.need && !jobOwn(j, dev) && !(jobHere(j.id, dev) && jobOf(j).some(a => bindsOf(dev, a).some(Boolean))));
/* do f, unless it leaves such a job with nothing: then ask first */
function jobGuard(dev, f) {
  const keep = JSON.stringify([S.kb, S.pb, S.sep]), was = new Set(jobsDead(dev)); f();
  const lost = jobsDead(dev).filter(j => !was.has(j)); if (!lost.length) return;
  [S.kb, S.pb, S.sep] = JSON.parse(keep); bindSync(); saveAll();
  const n = lost.map(j => j.n.charAt(0).toLowerCase() + j.n.slice(1));
  dlgOpen({title: 'Then nothing does this', text: `With ${devName(dev)} you could no longer ${n.slice(0, 3).join('; ')}${n.length > 3 ? '; and ' + (n.length - 3) + ' more' : ''}. You can set another control for it any time.`,
    buttons: [['Leave it as it was', 'big'], ['Do it anyway', 'txt', () => { f(); drawSet() }]], focus: 0});
}
/* the line on top when something is missing already */
function jobMissing(p, dev) {
  const L = jobsDead(dev); if (!L.length) return;
  const w = el('div', 'bcon'); w.setAttribute('role', 'alert'); w.append(el('p', null, 'Nothing does this now: ' + L.map(j => j.n.charAt(0).toLowerCase() + j.n.slice(1)).join('; ') + '.'));
  const r = el('div', 'row'), b = el('button', 'sm', 'Fix it'); b.onclick = () => { for (const j of L) { if (S.sep[j.id]) jobMerge(j.id); if (!jobOf(j).some(a => bindsOf(dev, a).some(Boolean))) bindReset(dev, jobOf(j)[0]) } drawSet() };
  r.append(b); w.append(r); p.append(w);
}

/* ---------- giving and putting back ---------- */
function jobGive(id, dev) {
  const j = JOB[id], was = S.sep[id]; JUI.open[jobOf(j)[0]] = 1;
  jobSplit(id);
  if (jobOwn(j, dev)) { toast(`${j.s} is only on ${tokName(dev, bindsOf(dev, j.own).find(Boolean))} now.`); drawSet(); return }
  /* asks for its key at once; backing out leaves everything as it was (jobPend) */
  JUI.pend = {id, dev, was}; BCAP = null; bindCapture(dev, j.own, 0); if (!BCAP) { jobPend(); drawSet() }/* no controller there */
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
  /* on one input with another, which has the tap (81-binds HOLD_OF) */
  if (bindsOf(dev, a).some(k => bindHeld(dev, a, k))) c.append(el('small', null, 'Hold it. A tap: ' + ACT[HOLD_OF[a][0]].n.toLowerCase() + '.'));
  if (!jobMany(a, dev)) return c;
  const b = el('button', 'jbt'), on = !!JUI.open[a], k = jobsOf(a, dev).length; b.append(el('span', null, on ? 'Hide' : k + ' jobs')); b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>');
  b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', `${n}: ${on ? 'hide' : 'show'} its ${k} jobs`); b.onclick = () => { JUI.open[a] = !on; drawSet() }; c.append(b); return c;
}
/* the open list of a control's jobs */
function jobList(a, dev) {
  const w = el('div', 'jobs'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'What ' + ctlName(a, dev) + ' does');
  for (const j of jobsOf(a, dev)) {
    const r = el('div', 'job'), here = j.fix || jobHere(j.id, dev), own = !j.fix && jobOwn(j, dev), sep = !j.fix && S.sep[j.id], c = el('div', 'jt'), on = j.own;
    c.append(el('b', null, j.n));
    const where = j.fix ? 'Stays here.' : !here ? (own ? `Only on ${ctlTag(on, dev)}.` : 'Nothing does it.') : own ? `Here, and on ${ctlTag(on, dev)}.` : sep ? `No control of its own on ${devName(dev)} yet, so it is still here.` : 'Only here.';
    c.append(el('small', null, `${jobWho(j)}. ${j.w ? j.w + ' ' : ''}`), el('small', 'jw' + (here ? '' : own ? ' ok' : ' no'), where)); r.append(c);
    if (!j.fix) {
      const q = el('div', 'jb'), mk = (t, cls, f, l) => { const b = el('button', cls, t); b.setAttribute('aria-label', t + ': ' + j.n + (l || '')); b.onclick = f; q.append(b) }, give = 'Give it its own control';
      if (!sep) mk(own ? 'Take it off here' : give, 'sm', () => jobGive(j.id, dev), own ? `. It stays on ${ctlTag(on, dev)}` : '');
      else {
        if (!own) mk('Set it', 'sm', () => jobGive(j.id, dev));
        mk('Put it back', own ? 'sm' : 'txt', () => { jobMerge(j.id); toast(`${j.s} is back on ${ctlName(jobOf(j)[0], dev)}.`); drawSet() });
        if (!own && sep != 2) mk('Take it off here anyway', 'txt', () => { jobGuard(dev, () => jobSplit(j.id, 2)); drawSet() });
      }
      r.append(q);
    }
    w.append(r);
  }
  return w;
}
/* the rows of jobs that have an action made for them, right under the control they came from */
const jobRows = (a, dev) => ACTS.filter(A => A.job && jobShown(A) && jobOf(JOB[A.job])[0] == a);

