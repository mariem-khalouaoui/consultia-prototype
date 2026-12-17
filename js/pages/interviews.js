/* Recruitment › Interviews — month calendar + list, details with feedback form, schedule form. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const TYPES = ['Video', 'On-site', 'Phone'], STAGES = ['HR', 'Technical', 'Final'];
  const evCls = (i) => (i.stage === 'Final' ? 'final' : i.type === 'Video' ? 'video' : '') + (i.status !== 'Scheduled' ? ' done' : '');
  const userName = (id) => (CX.find('users', id) || { name: '—' }).name;

  CX.route('/interviews', { nav: 'interviews', crumbs: [['Recruitment', '#/jobs'], ['Interviews']], render(el, ctx) {
    const d = CX.db, view = ctx.query.view || 'calendar';
    const ym = ctx.query.month || CX.TODAY.slice(0, 7);
    const [Y, M] = ym.split('-').map(Number);
    const upcoming = d.interviews.filter(i => i.status === 'Scheduled' && i.date >= CX.TODAY);
    const fbs = d.interviews.filter(i => i.feedback);
    const avgRating = fbs.length ? (Math.round(fbs.reduce((s, i) => s + i.feedback.rating, 0) / fbs.length * 10) / 10).toFixed(1) : '—';
    el.innerHTML = CX.pageHeader('Interviews', upcoming.length + ' upcoming · ' + d.interviews.filter(i => i.status === 'Completed').length + ' completed', CX.seg([{ id: 'calendar', icon: 'calendar', label: 'Calendar' }, { id: 'list', icon: 'list', label: 'List' }], view, 'data-view') + CX.linkBtn('Schedule interview', '#/interviews/new', 'btn-primary', 'plus')) +
      '<div class="grid g-4">' + CX.kpi('This week', d.interviews.filter(i => i.date >= CX.TODAY && i.date <= CX.addDays(CX.TODAY, 6) && i.status === 'Scheduled').length, 'calendar', null, 'Scheduled') +
      CX.kpi('Awaiting feedback', d.interviews.filter(i => i.status === 'Scheduled' && i.date < CX.TODAY).length, 'clock', null, 'Past, no feedback', 'warning') +
      CX.kpi('Completed', d.interviews.filter(i => i.status === 'Completed').length, 'check-circle', null, 'All time', 'success') +
      CX.kpi('Avg. rating', avgRating + ' / 5', 'star', null, 'Interviewer feedback', 'accent') + '</div><div id="iv"></div>';
    const host = CX.$('#iv', el);
    if (view === 'calendar') {
      const first = new Date(Y, M - 1, 1), offset = (first.getDay() + 6) % 7, start = new Date(Y, M - 1, 1 - offset);
      const prev = M === 1 ? (Y - 1) + '-12' : Y + '-' + String(M - 1).padStart(2, '0'), next = M === 12 ? (Y + 1) + '-01' : Y + '-' + String(M + 1).padStart(2, '0');
      let cells = '';
      for (let k = 0; k < 42; k++) {
        const dt = new Date(start); dt.setDate(start.getDate() + k); const iso = CX.iso(dt);
        const evs = d.interviews.filter(i => i.date === iso).sort((a, b) => a.start.localeCompare(b.start));
        cells += '<div class="day' + (dt.getMonth() !== M - 1 ? ' out' : '') + (iso === CX.TODAY ? ' today' : '') + '" data-day="' + iso + '"><span class="n">' + dt.getDate() + '</span>' +
          evs.slice(0, 3).map(i => '<button type="button" class="ev ' + evCls(i) + '" data-iv="' + i.id + '" title="' + esc(i.start + ' ' + CX.fullName(CX.find('candidates', i.candidateId)) + ' · ' + i.stage) + '">' + i.start + ' ' + esc(CX.find('candidates', i.candidateId).first) + '</button>').join('') +
          (evs.length > 3 ? '<span class="t-cap c-3">+' + (evs.length - 3) + ' more</span>' : '') + '</div>';
      }
      host.innerHTML = '<div class="card p0"><div class="row between wrap" style="padding:16px 20px"><div class="row gap-8"><a class="icon-btn sm" href="#/interviews?month=' + prev + '" aria-label="Previous month">' + I('chevron-left', 16) + '</a><a class="icon-btn sm" href="#/interviews?month=' + next + '" aria-label="Next month">' + I('chevron-right', 16) + '</a>' +
        '<div class="t-h3">' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][M - 1] + ' ' + Y + '</div><a class="btn btn-ghost btn-sm" href="#/interviews">Today</a></div>' +
        '<div class="legend"><span><i style="background:var(--chart-1)"></i>On-site / phone</span><span><i style="background:var(--chart-4)"></i>Video</span><span><i style="background:var(--chart-2)"></i>Final round</span></div></div>' +
        '<div class="cal">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => '<div class="dow">' + x + '</div>').join('') + cells + '</div></div>';
      host.addEventListener('click', e => {
        const ev = e.target.closest('[data-iv]'); if (ev) return CX.go('#/interviews/' + ev.dataset.iv);
        const day = e.target.closest('[data-day]'); if (!day) return;
        const evs = d.interviews.filter(i => i.date === day.dataset.day);
        CX.modal({ title: CX.fmtDate(day.dataset.day), sub: CX.plural(evs.length, 'interview'), icon: 'calendar',
          body: evs.length ? evs.map(i => '<a class="list-item" style="color:inherit;text-decoration:none" href="#/interviews/' + i.id + '"><b class="tnum">' + i.start + '</b><div class="cell-title grow"><b>' + esc(CX.fullName(CX.find('candidates', i.candidateId))) + '</b><span>' + esc(i.stage) + ' · ' + i.type + '</span></div>' + CX.badge(i.status) + '</a>').join('') : '<p class="c-2" style="margin:0">No interviews on this day.</p>',
          actions: [{ label: 'Close', close: true }].concat(day.dataset.day >= CX.TODAY ? [{ label: 'Schedule on this day', cls: 'btn-primary', icon: 'plus', onClick: (close) => { close(); CX.go('#/interviews/new?date=' + day.dataset.day); } }] : []) });
      });
    } else {
      const tab = ctx.query.tab || 'upcoming';
      host.innerHTML = CX.tabs([{ id: 'upcoming', label: 'Upcoming', count: upcoming.length }, { id: 'past', label: 'Past & cancelled', count: d.interviews.length - upcoming.length }], tab) + '<div id="ivt" class="mt-16"></div>';
      const rows = d.interviews.filter(i => tab === 'upcoming' ? i.status === 'Scheduled' && i.date >= CX.TODAY : !(i.status === 'Scheduled' && i.date >= CX.TODAY));
      CX.table(CX.$('#ivt', host), { rows, sort: 'date', dir: tab === 'upcoming' ? 1 : -1, noun: 'interviews', minWidth: 860, onRow: id => CX.go('#/interviews/' + id), emptyIcon: 'calendar', columns: [
        { key: 'date', label: 'Date', sortValue: i => i.date + i.start, render: i => '<div class="cell-title"><b class="nowrap">' + CX.fmtDate(i.date) + '</b><span>' + i.start + ' – ' + i.end + '</span></div>' },
        { key: 'cand', label: 'Candidate', sortValue: i => CX.fullName(CX.find('candidates', i.candidateId)), render: i => { const c = CX.find('candidates', i.candidateId); return CX.person(CX.fullName(c), CX.find('jobs', i.jobId).title, c.id); } },
        { key: 'stage', label: 'Stage', render: i => CX.badge(i.stage, i.stage === 'Final' ? 'accent' : i.stage === 'Technical' ? 'brand' : 'info', true) },
        { key: 'type', label: 'Type', render: i => '<span class="row gap-6 nowrap">' + I(i.type === 'Video' ? 'video' : i.type === 'Phone' ? 'phone' : 'map-pin', 14) + i.type + '</span>' },
        { key: 'interviewers', label: 'Interviewers', sort: false, render: i => CX.avatarStack(i.interviewers.map(userName)) },
        { key: 'status', label: 'Status', render: i => CX.badge(i.status) }] });
      CX.on(host, 'click', '[data-tab]', (e, b) => CX.go('#/interviews?view=list&tab=' + b.dataset.tab));
    }
    CX.on(el, 'click', '[data-view]', (e, b) => CX.go('#/interviews?view=' + b.dataset.view));
  } });

  /* ---------------- details + feedback ---------------- */
  CX.route('/interviews/:id', { nav: 'interviews', crumbs: c => CX.find('interviews', c.params.id) ? [['Recruitment', '#/jobs'], ['Interviews', '#/interviews'], ['Interview details']] : null, render(el, ctx) {
    const i = CX.find('interviews', ctx.params.id), c = CX.find('candidates', i.candidateId), j = CX.find('jobs', i.jobId), a = CX.find('applications', i.applicationId), fb = i.feedback;
    el.innerHTML = CX.pageHeader(i.stage + ' interview — ' + CX.fullName(c), '<span class="row wrap gap-8">' + CX.badge(i.status) + '<span class="t-sm">' + esc(j.title) + '</span></span>',
      (i.status === 'Scheduled' ? CX.btn('Cancel interview', 'btn-ghost', 'id="cancel"', 'x') + CX.btn('Reschedule', 'btn-outline', 'id="resched"', 'calendar') : '') + CX.linkBtn('Candidate profile', '#/candidates/' + c.id, 'btn-outline', 'user'), ['#/interviews', 'Back to interviews']) +
      '<div class="grid g-main-aside"><div class="stack">' +
      (i.rescheduleRequest ? '<div class="alert warning">' + I('calendar', 16) + '<div><b>The candidate asked for another time</b> — prefers ' + CX.fmtDate(i.rescheduleRequest.date) + ' (' + esc(i.rescheduleRequest.slot) + '). Reason: “' + esc(i.rescheduleRequest.reason) + '”. Use <b>Reschedule</b> to set the new slot.</div></div>'
        : i.status === 'Scheduled' ? (i.candidateConfirmed ? '<div class="alert success">' + I('check-circle', 16) + '<div>The candidate confirmed attendance in their portal.</div></div>' : '<div class="alert info">' + I('clock', 16) + '<div>Waiting for the candidate to confirm attendance in their portal.</div></div>') : '') +
      (fb ? '<div class="card">' + CX.cardHead('Interview feedback', 'Submitted by ' + i.interviewers.map(userName).join(', '), CX.badge(fb.recommendation)) +
        '<div class="row gap-12">' + CX.stars(fb.rating, 20) + '<b>' + fb.rating + '.0 / 5</b></div><div class="grid g-3 mt-16">' + [['Technical', fb.technical], ['Communication', fb.communication], ['Culture fit', fb.culture]].map(x => '<div class="card flat p16"><div class="t-cap c-3">' + x[0] + '</div><div class="row gap-8 mt-8">' + CX.stars(x[1]) + '<b class="t-sm">' + x[1] + '</b></div></div>').join('') + '</div>' +
        '<div class="grid g-2 mt-16"><div><div class="t-overline c-success">Strengths</div><p class="t-sm c-2" style="margin:6px 0 0">' + esc(fb.strengths) + '</p></div><div><div class="t-overline c-warning">Concerns</div><p class="t-sm c-2" style="margin:6px 0 0">' + esc(fb.concerns) + '</p></div></div></div>'
        : i.status === 'Cancelled' ? '<div class="card">' + CX.empty('x-circle', 'Interview cancelled', 'This interview was cancelled. Schedule a new one if needed.', '<a class="btn btn-primary" href="#/interviews/new?application=' + i.applicationId + '">' + I('calendar', 16) + 'Schedule again</a>') + '</div>'
        : '<form class="card" id="fbf" novalidate><div class="form-section">' + CX.cardHead('Interview feedback', i.date > CX.TODAY ? 'Available once the interview has taken place — you can prepare notes now.' : 'Rate the candidate and add your recommendation') +
          [['rating', 'Overall rating'], ['technical', 'Technical skills'], ['communication', 'Communication'], ['culture', 'Culture fit']].map(r => '<div class="row between wrap"><span class="label">' + r[1] + ' <span class="c-danger">*</span></span><div class="stars-input" data-stars="' + r[0] + '" role="radiogroup" aria-label="' + r[1] + '">' + [1, 2, 3, 4, 5].map(n => '<button type="button" data-v="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">' + CX.starIcon(true, 22) + '</button>').join('') + '</div></div>').join('') +
          '<div class="field"><span class="label">Recommendation <span class="c-danger">*</span></span><div class="seg full" id="rec">' + ['Strong hire', 'Hire', 'On hold', 'No hire'].map(x => '<button type="button" data-rec="' + x + '">' + x + '</button>').join('') + '</div><span class="err" id="rec-err">Choose a recommendation.</span></div>' +
          '<div class="form-grid">' + CX.f.textarea({ name: 'strengths', label: 'Strengths', rows: 3, required: true }) + CX.f.textarea({ name: 'concerns', label: 'Concerns', rows: 3 }) + '</div>' +
          '<div class="form-actions"><button class="btn btn-primary" type="submit">' + I('check', 16) + 'Submit feedback</button></div></div></form>') +
      '<div class="card">' + CX.cardHead('Candidate', null, '<a class="t-sm fw-500" href="#/candidates/' + c.id + '">Open profile</a>') + CX.person(CX.fullName(c), c.title + ' · ' + c.experience + ' yrs', c.id, 'md') +
      '<div class="row wrap gap-6 mt-16">' + c.skills.map(s => CX.skillTag(s[0], s[1])).join('') + '</div></div></div>' +
      '<div class="stack"><div class="card">' + CX.cardHead('Details') + '<div class="col gap-12">' + CX.kv('Date', CX.fmtDate(i.date) + ' (' + CX.relDays(i.date) + ')') + CX.kv('Time', i.start + ' – ' + i.end) + CX.kv('Type', i.type) + CX.kv('Stage', i.stage) +
      CX.kv('Location', esc(i.location)) + CX.kv('Application', a ? CX.appBadge(a.status) : '—') + '</div>' + (i.type === 'Video' && i.status === 'Scheduled' ? '<button type="button" class="btn btn-brand btn-block mt-16" id="join">' + I('video', 16) + 'Copy meeting link</button>' : '') + '</div>' +
      '<div class="card">' + CX.cardHead('Interviewers') + i.interviewers.map(u => { const x = CX.find('users', u); return '<div class="list-item">' + CX.person(x.name, x.role, x.id) + '</div>'; }).join('') + '</div></div></div>';

    const f = CX.$('#fbf', el);
    if (f) {
      const vals = {}; let rec = '';
      CX.$$('[data-stars]', f).forEach(g => { const paint = (n) => CX.$$('button', g).forEach(b => b.classList.toggle('on', +b.dataset.v <= n)); paint(0);
        g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; vals[g.dataset.stars] = +b.dataset.v; paint(+b.dataset.v); g.closest('.row').classList.remove('c-danger'); });
        g.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b) paint(+b.dataset.v); }); g.addEventListener('mouseleave', () => paint(vals[g.dataset.stars] || 0)); });
      CX.on(f, 'click', '[data-rec]', (e, b) => { rec = b.dataset.rec; CX.$$('[data-rec]', f).forEach(x => x.classList.toggle('active', x === b)); b.closest('.field').classList.remove('error'); });
      CX.liveClear(f);
      f.addEventListener('submit', e => {
        e.preventDefault();
        let ok = CX.validate(f);
        const missing = ['rating', 'technical', 'communication', 'culture'].filter(k => !vals[k]);
        missing.forEach(k => CX.$('[data-stars="' + k + '"]', f).closest('.row').classList.add('c-danger'));
        if (!rec) { CX.$('#rec', f).closest('.field').classList.add('error'); ok = false; }
        if (missing.length || !ok) return CX.toast('Feedback incomplete', missing.length ? 'Rate every criterion.' : 'Fill in the required fields.', 'danger');
        if (i.date > CX.TODAY) return CX.toast('Interview hasn’t happened yet', 'Feedback can be submitted from ' + CX.fmtDate(i.date) + '.', 'warning');
        const v = CX.formData(f);
        i.feedback = { rating: vals.rating, technical: vals.technical, communication: vals.communication, culture: vals.culture, recommendation: rec, strengths: v.strengths, concerns: v.concerns || '—' };
        i.status = 'Completed'; CX.save(); CX.toast('Feedback submitted', CX.fullName(c) + ' · ' + rec);
        if (a && (rec === 'Strong hire' || rec === 'Hire') && i.stage === 'Final' && a.status !== 'accepted') CX.confirm({ title: 'Move to Accepted?', icon: 'check-circle', text: 'This was the final round. Mark the application for <b>' + esc(j.title) + '</b> as accepted?', confirmLabel: 'Accept candidate', onConfirm: () => { S.setAppStatus(a, 'accepted'); CX.toast('Candidate accepted', CX.fullName(c)); CX.router.render(); } });
        CX.router.render();
      });
    }
    const cancel = CX.$('#cancel', el); if (cancel) cancel.onclick = () => CX.confirm({ title: 'Cancel this interview?', danger: true, confirmLabel: 'Cancel interview', text: 'The candidate and interviewers will be notified.', onConfirm: () => { i.status = 'Cancelled'; CX.notify('c' + i.candidateId, { icon: 'x-circle', tone: 'warning', title: 'Interview cancelled', text: i.stage + ' interview · ' + CX.fmtDate(i.date) + ' — HR will contact you', href: '#/portal/interviews' }); CX.save(); CX.toast('Interview cancelled', null, 'warning'); CX.router.render(); } });
    const rs = CX.$('#resched', el); if (rs) rs.onclick = () => CX.modal({ title: 'Reschedule interview', icon: 'calendar', body: '<form novalidate class="form-grid g3">' + CX.f.input({ name: 'date', label: 'Date', type: 'date', value: i.date, required: true, min: CX.TODAY }) + CX.f.input({ name: 'start', label: 'Start', type: 'time', value: i.start, required: true }) + CX.f.input({ name: 'end', label: 'End', type: 'time', value: i.end, required: true, attrs: ' data-after="start"' }) + '</form>',
      actions: [{ label: 'Cancel', close: true }, { label: 'Save', cls: 'btn-primary', onClick: (close, root) => { const ff = CX.$('form', root); if (!CX.validate(ff, fail => { if (ff.date.value < CX.TODAY) fail(ff.date, 'Pick today or a future date.'); })) return; i.date = ff.date.value; i.start = ff.start.value; i.end = ff.end.value; delete i.rescheduleRequest; i.candidateConfirmed = false; CX.notify('c' + i.candidateId, { icon: 'calendar', tone: 'brand', title: 'Your interview has a new time', text: i.stage + ' interview · ' + CX.fmtDate(i.date) + ' at ' + i.start + ' — please confirm', href: '#/portal/interviews' }); CX.save(); close(); CX.toast('Interview rescheduled', CX.fmtDate(i.date) + ' at ' + i.start); CX.router.render(); } }] });
    const join = CX.$('#join', el); if (join) join.onclick = () => { const link = 'https://teams.microsoft.com/l/meetup-join/consultia-' + i.id; (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => CX.toast('Meeting link copied', link, 'info'), () => CX.toast('Meeting link', link, 'info')); };
  } });

  /* ---------------- schedule ---------------- */
  CX.route('/interviews/new', { nav: 'interviews', crumbs: [['Recruitment', '#/jobs'], ['Interviews', '#/interviews'], ['Schedule interview']], render(el, ctx) {
    const d = CX.db, q = ctx.query;
    const pre = q.application ? CX.find('applications', q.application) : q.candidate ? S.appsOfCandidate(+q.candidate)[0] : null;
    const active = d.applications.filter(a => a.status !== 'rejected');
    el.innerHTML = CX.pageHeader('Schedule interview', 'Pick an application, a slot and the interviewers. Conflicts are checked automatically.', '', ['#/interviews', 'Back to interviews']) +
      (q.candidate && !pre ? '<div class="alert warning">' + I('alert', 16) + '<div>' + esc(CX.fullName(CX.find('candidates', q.candidate))) + ' has no application yet. <a href="#/candidates/' + q.candidate + '">Add them to a job offer first.</a></div></div>' : '') +
      '<form id="sf" novalidate class="grid g-main-aside"><div class="card"><div class="form-section">' +
      CX.f.select({ name: 'application', label: 'Application', required: true, placeholder: 'Select candidate & job offer', value: pre ? pre.id : '', options: active.map(a => ({ value: a.id, label: CX.fullName(CX.find('candidates', a.candidateId)) + ' — ' + CX.find('jobs', a.jobId).title })) }) +
      '<div class="form-grid g3">' + CX.f.input({ name: 'date', label: 'Date', type: 'date', required: true, min: CX.TODAY, value: q.date || CX.addDays(CX.TODAY, 1) }) + CX.f.input({ name: 'start', label: 'Start time', type: 'time', required: true, value: '10:00' }) + CX.f.input({ name: 'end', label: 'End time', type: 'time', required: true, value: '11:00', attrs: ' data-after="start"' }) + '</div>' +
      '<div class="form-grid">' + CX.f.select({ name: 'stage', label: 'Stage', options: STAGES, value: 'Technical' }) + CX.f.select({ name: 'type', label: 'Type', options: TYPES, value: 'Video' }) + '</div>' +
      CX.f.input({ name: 'location', label: 'Location / meeting link', value: 'Microsoft Teams', required: true, icon: 'map-pin' }) +
      '<div class="field"><span class="label">Interviewers <span class="c-danger">*</span></span><div class="row wrap gap-16" id="ivs">' + d.users.map(u => CX.f.check('u' + u.id, u.name + ' · ' + u.role, u.id === 3)).join('') + '</div><span class="err" id="ivs-err">Select at least one interviewer.</span></div>' +
      CX.f.textarea({ name: 'notes', label: 'Notes for the candidate', rows: 3, placeholder: 'Agenda, what to prepare…' }) + '</div></div>' +
      '<div class="stack" style="position:sticky;top:88px"><div class="card"><div class="t-h4">Availability check</div><div id="chk" class="col gap-8 mt-16"></div></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="#/interviews">Cancel</a><button class="btn btn-primary" type="submit">' + I('calendar', 16) + 'Schedule interview</button></div></div></form>';
    const f = CX.$('#sf', el); CX.liveClear(f);
    const chosen = () => d.users.filter(u => f['u' + u.id].checked).map(u => u.id);
    const conflicts = () => { const v = CX.formData(f), out = [];
      if (!v.date || !v.start || !v.end) return out;
      d.interviews.filter(x => x.status === 'Scheduled' && x.date === v.date && x.start < v.end && v.start < x.end).forEach(x => {
        const shared = x.interviewers.filter(u => chosen().includes(u)); if (shared.length) out.push(shared.map(userName).join(', ') + ' already interviews ' + CX.fullName(CX.find('candidates', x.candidateId)) + ' at ' + x.start + '.');
        const app = CX.find('applications', v.application); if (app && x.candidateId === app.candidateId) out.push('The candidate already has an interview at ' + x.start + '.'); });
      return out; };
    const check = () => { const c = conflicts(), v = CX.formData(f); const dow = v.date ? CX.parse(v.date).getDay() : 1;
      CX.$('#chk', el).innerHTML = (c.length ? c.map(t => '<div class="alert danger">' + I('alert', 16) + '<div>' + esc(t) + '</div></div>').join('') : '<div class="alert success">' + I('check-circle', 16) + '<div>No conflicts for the selected interviewers.</div></div>') +
        (dow === 0 || dow === 6 ? '<div class="alert warning">' + I('alert', 16) + '<div>The selected date is a weekend.</div></div>' : ''); };
    check(); f.addEventListener('change', check); f.addEventListener('input', check);
    f.type.addEventListener('change', () => { f.location.value = f.type.value === 'Video' ? 'Microsoft Teams' : f.type.value === 'Phone' ? 'Phone call' : 'Consultia HQ — Room Carthage'; });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const ok = CX.validate(f, fail => { if (f.date.value && f.date.value < CX.TODAY) fail(f.date, 'Pick today or a future date.'); });
      const ivOk = chosen().length > 0; CX.$('#ivs', el).closest('.field').classList.toggle('error', !ivOk);
      if (!ok || !ivOk) return CX.toast('Please fix the highlighted fields', null, 'danger');
      if (conflicts().length) return CX.toast('Scheduling conflict', 'Choose another slot or interviewer.', 'danger');
      const v = CX.formData(f), app = CX.find('applications', v.application);
      const rec = { id: CX.nextId(d.interviews), applicationId: app.id, candidateId: app.candidateId, jobId: app.jobId, date: v.date, start: v.start, end: v.end, type: v.type, stage: v.stage, interviewers: chosen(), status: 'Scheduled', feedback: null, location: v.location };
      d.interviews.push(rec);
      if (app.status === 'applied' || app.status === 'review') S.setAppStatus(app, 'interview');
      CX.notify('c' + app.candidateId, { icon: 'calendar', tone: 'brand', title: 'You’re invited to a ' + v.stage.toLowerCase() + ' interview', text: CX.find('jobs', app.jobId).title + ' · ' + CX.fmtDate(v.date) + ' at ' + v.start + ' · ' + v.type, href: '#/portal/interviews' });
      d.notifications.unshift({ id: CX.nextId(d.notifications), aud: 'hr', icon: 'calendar', tone: 'brand', title: 'Interview scheduled', text: CX.fullName(CX.find('candidates', app.candidateId)) + ' · ' + CX.fmtDate(v.date) + ' ' + v.start, time: 'just now', read: false, href: '#/interviews/' + rec.id });
      CX.save(); CX.toast('Interview scheduled', 'Invitations sent to the candidate and ' + CX.plural(rec.interviewers.length, 'interviewer') + '.'); CX.go('#/interviews/' + rec.id);
    });
  } });
})();
