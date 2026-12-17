/* Candidate portal — the third actor. A candidate signs in (or registers), browses open positions with their own
   skill-match score, applies, follows each application, manages interviews and keeps their profile up to date.
   Candidates only ever see their own records; internal notes, interview feedback and reviewer names stay with HR. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const me = () => CX.user();
  const threshold = () => CX.db.settings.company.matchingThreshold;

  /* ---------------- candidate-facing helpers ---------------- */
  const myApps = () => CX.db.applications.filter(a => a.candidateId === me().id).sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  const myInterviews = () => CX.db.interviews.filter(i => i.candidateId === me().id);
  const appFor = (jobId) => myApps().find(a => a.jobId === jobId);
  const openJobs = () => CX.db.jobs.filter(j => j.status === 'Published');
  const scoreOf = (job) => S.match(job.skills, me().skills);
  const isActive = (a) => !['accepted', 'rejected'].includes(a.status);
  const canApply = (job) => job.status === 'Published' && job.closingAt >= CX.TODAY;

  /* what the candidate sees for each internal status */
  const VIEW = {
    applied: { label: 'Application sent', tone: 'neutral', step: 0, next: 'HR will review your application within 5 working days.' },
    review: { label: 'Under review', tone: 'brand', step: 1, next: 'Your profile is being reviewed against the role’s requirements.' },
    interview: { label: 'Interview stage', tone: 'accent', step: 2, next: 'You are in the interview process. Check “My interviews” for dates.' },
    accepted: { label: 'Offer received', tone: 'success', step: 3, next: 'Congratulations! HR will contact you with the offer details.' },
    rejected: { label: 'Not selected', tone: 'danger', step: 3, next: 'This position went to another profile. Keep your profile up to date — new roles open every week.' }
  };
  const view = (a) => a.withdrawn ? { label: 'Withdrawn', tone: 'neutral', step: 3, next: 'You withdrew this application.' } : VIEW[a.status];
  const statusBadge = (a) => CX.badge(view(a).label, view(a).tone, true);
  const tracker = (a) => {
    const v = view(a), end = a.withdrawn ? 'Withdrawn' : a.status === 'accepted' ? 'Offer' : a.status === 'rejected' ? 'Decision' : 'Decision';
    return '<div class="tracker" aria-label="Progress: ' + esc(v.label) + '">' + ['Applied', 'Review', 'Interview', end].map((l, i) => {
      const cls = i < v.step ? 'done' : i === v.step ? 'cur' + (i === 3 ? (a.status === 'accepted' && !a.withdrawn ? ' good' : ' bad') : '') : '';
      return '<div class="st ' + cls + '"><i></i><span class="truncate">' + l + '</span></div>';
    }).join('') + '</div>';
  };
  const chips = (job, max) => {
    const r = scoreOf(job);
    return r.items.slice(0, max || 99).map(it => '<span class="chip ' + (it.status === 'match' ? 'have' : it.status === 'partial' ? 'gap' : 'miss') + '" title="' + esc(CX.skillName(it.skillId)) + ': ' + (it.status === 'match' ? 'you meet the required level' : it.status === 'partial' ? 'your level is below ' + CX.LEVELS[it.required] : 'not on your profile') + '">' + esc(CX.skillName(it.skillId)) + '</span>').join('') +
      (r.items.length > (max || 99) ? '<span class="chip">+' + (r.items.length - max) + '</span>' : '');
  };
  const tone = (s) => s >= 85 ? 'success' : s >= 65 ? 'brand' : s >= 40 ? 'warning' : 'danger';

  /* profile completeness — what the candidate still has to fill in */
  CX.completeness = (c) => {
    const checks = [['Professional summary', !!c.summary], ['Phone number', !!c.phone], ['Location', !!c.location], ['CV uploaded', !!c.cvFile],
      ['At least 3 skills', c.skills.length >= 3], ['Work experience', (c.jobs || []).length > 0], ['Education', (c.education || []).length > 0], ['Years of experience', c.experience > 0]];
    return { pct: Math.round(checks.filter(x => x[1]).length / checks.length * 100), missing: checks.filter(x => !x[1]).map(x => x[0]) };
  };

  const download = (name, text, type) => {
    const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const toggleSave = (jobId) => {
    const c = me(); c.saved = c.saved || [];
    const i = c.saved.indexOf(jobId); if (i >= 0) c.saved.splice(i, 1); else c.saved.push(jobId);
    CX.save(); CX.toast(i >= 0 ? 'Removed from saved jobs' : 'Job saved', i >= 0 ? null : 'Find it under Browse jobs › Saved.', 'info');
  };
  const isSaved = (jobId) => (me().saved || []).includes(jobId);
  const saveBtn = (j) => '<button type="button" class="icon-btn' + (isSaved(j.id) ? ' active' : '') + '" data-save="' + j.id + '" aria-pressed="' + isSaved(j.id) + '" aria-label="' + (isSaved(j.id) ? 'Remove from saved jobs' : 'Save job') + '" title="' + (isSaved(j.id) ? 'Saved' : 'Save job') + '">' + I('bookmark', 16) + '</button>';
  const applyBtn = (j, cls) => { const a = appFor(j.id); return a ? '<a class="btn btn-outline ' + (cls || '') + '" href="#/portal/applications">' + I('check', 16) + 'Applied · ' + esc(view(a).label) + '</a>' : canApply(j) ? '<button type="button" class="btn btn-primary ' + (cls || '') + '" data-apply="' + j.id + '">' + I('send', 16) + 'Apply</button>' : '<span class="t-sm c-3">Applications closed</span>'; };

  const jobCard = (j) => {
    const r = scoreOf(j);
    return '<div class="card job-card">' + CX.ring(r.score, 56, 6) + '<div class="grow col gap-8"><div><a class="t-h3" href="#/portal/jobs/' + j.id + '">' + esc(j.title) + '</a><div class="t-sm c-3 mt-4">' + esc(j.department) + ' · ' + esc(j.location) + ' · ' + esc(j.contract) + (j.salary ? ' · ' + esc(j.salary) : '') + '</div></div>' +
      '<div class="row wrap gap-6">' + chips(j, 6) + '</div><div class="t-cap c-3">Published ' + CX.fmtDate(j.publishedAt) + ' · closes ' + CX.fmtDate(j.closingAt) + (r.mandatoryMissing.length ? ' · <span class="c-warning">' + r.mandatoryMissing.length + ' mandatory skill' + (r.mandatoryMissing.length > 1 ? 's' : '') + ' missing</span>' : '') + '</div></div>' +
      '<div class="row gap-8" style="flex:none">' + saveBtn(j) + applyBtn(j, 'btn-sm') + '</div></div>';
  };

  /* apply flow (used from the job list, job details and home) */
  function apply(jobId) {
    const j = CX.find('jobs', jobId), c = me(), r = scoreOf(j);
    if (appFor(jobId)) return CX.go('#/portal/applications');
    CX.modal({
      title: 'Apply to ' + j.title, icon: 'send', sub: esc(j.department) + ' · ' + esc(j.location),
      body: '<form novalidate class="col gap-16" id="apf"><div class="card p16" style="background:var(--bg-subtle)"><div class="row gap-12">' + CX.ring(r.score, 48, 5) + '<div class="grow"><div class="fw-500">Your profile matches ' + r.score + '% of the requirements</div><div class="t-cap c-3">' + r.matched.length + ' met · ' + r.partial.length + ' below level · ' + r.missing.length + ' missing</div></div></div></div>' +
        (c.cvFile ? '<div class="row gap-8 t-sm">' + I('paperclip', 16) + '<span class="grow truncate">' + esc(c.cvFile) + '</span><a href="#/portal/profile" class="t-sm">Change</a></div>' : '<div class="alert warning">' + I('alert', 16) + '<div>No CV on file. HR will only see your profile. <a href="#/portal/profile">Upload a CV</a></div></div>') +
        CX.f.textarea({ name: 'cover', label: 'Cover letter (optional)', rows: 5, placeholder: 'Why this role, and why you?' }) + '<div class="t-cap c-3" id="cv-count" style="margin-top:-10px">0 / 2000</div>' +
        '<div class="field"><label class="check t-sm"><input type="checkbox" name="consent">I confirm my information is accurate and agree that Consultia processes it for this application.</label><span class="err">Please confirm to send your application.</span></div></form>',
      actions: [{ label: 'Cancel', close: true }, { label: 'Send application', cls: 'btn-primary', onClick: (close, root) => {
        const f = CX.$('#apf', root);
        if (!CX.validate(f, fail => { if (f.cover.value.length > 2000) fail(f.cover, 'Keep the cover letter under 2,000 characters.'); if (!f.consent.checked) fail(f.consent); })) return;
        const d = CX.db, a = { id: CX.nextId(d.applications), candidateId: c.id, jobId: j.id, status: 'applied', priority: r.score >= 85 ? 'High' : r.score >= 65 ? 'Medium' : 'Low', appliedAt: CX.TODAY, comments: [], history: [{ status: 'applied', date: CX.TODAY, by: 'Candidate' }], coverLetter: f.cover.value.trim(), source: 'Candidate portal' };
        d.applications.push(a);
        d.activity.unshift({ icon: 'file-text', tone: 'brand', text: CX.fullName(c) + ' applied to ' + j.title, sub: r.score + '% match · just now' });
        CX.notify('hr', { icon: 'file-text', tone: 'brand', title: 'New application: ' + CX.fullName(c), text: j.title + ' · ' + r.score + '% match', href: '#/applications' });
        CX.notify('c' + c.id, { icon: 'file-text', tone: 'brand', title: 'Your application was received', text: j.title, href: '#/portal/applications' });
        CX.save(); close();
        CX.toast('Application sent', 'Follow its progress under My applications.');
        CX.go('#/portal/applications');
      } }],
      onMount: (root) => { const f = CX.$('#apf', root); f.cover.addEventListener('input', () => { CX.$('#cv-count', root).textContent = f.cover.value.length + ' / 2000'; }); }
    });
  }
  const bindJobActions = (el, redraw) => {
    CX.on(el, 'click', '[data-apply]', (e, b) => apply(+b.dataset.apply));
    CX.on(el, 'click', '[data-save]', (e, b) => { toggleSave(+b.dataset.save); redraw(); });
  };

  /* ---------------- Home ---------------- */
  CX.route('/portal', { nav: 'portal', crumbs: [['Home']], render(el) {
    const c = me(), comp = CX.completeness(c), apps = myApps(), active = apps.filter(isActive);
    const upcoming = myInterviews().filter(i => i.status === 'Scheduled' && i.date >= CX.TODAY).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const recs = openJobs().filter(j => !appFor(j.id) && canApply(j)).map(j => ({ j, s: scoreOf(j).score })).sort((a, b) => b.s - a.s);
    const good = recs.filter(x => x.s >= threshold());
    const draw = () => {
      el.innerHTML = '<div class="card portal-hero"><div class="row between wrap gap-16"><div class="col gap-8" style="max-width:620px"><div class="t-overline" style="color:rgba(255,255,255,.75)">Candidate portal</div><div class="t-display" style="font-size:28px;line-height:36px">Hello, ' + esc(c.first) + '</div>' +
        '<div class="t-body-lg" style="color:rgba(255,255,255,.85)">' + (active.length ? 'You have ' + active.length + ' application' + (active.length > 1 ? 's' : '') + ' in progress' + (upcoming.length ? ' and ' + upcoming.length + ' upcoming interview' + (upcoming.length > 1 ? 's' : '') : '') + '.' : 'Find a role that fits your skills and apply in a few clicks.') + '</div></div>' +
        '<div class="col gap-8" style="min-width:220px"><div class="row between t-sm"><span>Profile completeness</span><b>' + comp.pct + '%</b></div>' + CX.progress(comp.pct, '#fff') +
        '<a class="btn ' + (comp.pct < 100 ? 'btn-brand' : 'btn-outline') + ' btn-sm" href="' + (comp.pct < 100 ? '#/portal/profile' : '#/portal/jobs') + '" style="' + (comp.pct < 100 ? '' : 'background:#fff') + '">' + (comp.pct < 100 ? 'Complete your profile' : 'Browse jobs') + '</a></div></div></div>' +
        '<div class="grid g-4">' + CX.kpi('Applications in progress', active.length, 'file-text', '', 'awaiting a decision', 'brand') + CX.kpi('Upcoming interviews', upcoming.length, 'calendar', '', upcoming.length ? 'next on ' + CX.fmtDate(upcoming[0].date, true) : 'none scheduled', 'accent') +
        CX.kpi('Jobs matching you', good.length, 'sparkles', '', 'at ' + threshold() + '% or more', 'success') + CX.kpi('Saved jobs', (c.saved || []).length, 'bookmark', '', 'kept for later', 'info') + '</div>' +
        '<div class="grid g-2-1"><div class="card">' + CX.cardHead('My applications', apps.length + ' in total', '<a class="t-sm fw-500" href="#/portal/applications">View all</a>') +
        (apps.length ? '<div class="col gap-16">' + apps.slice(0, 4).map(a => { const j = CX.find('jobs', a.jobId); return '<div class="col gap-8"><div class="row between gap-8"><div class="cell-title" style="min-width:0"><a class="fw-500 truncate" href="#/portal/jobs/' + j.id + '">' + esc(j.title) + '</a><span>Applied ' + CX.fmtDate(a.appliedAt) + '</span></div>' + statusBadge(a) + '</div>' + tracker(a) + '</div>'; }).join('<div class="divider"></div>') + '</div>'
          : CX.empty('file-text', 'No applications yet', 'Browse open positions and apply to the ones that match you.', '<a class="btn btn-primary" href="#/portal/jobs">Browse jobs</a>')) + '</div>' +
        '<div class="card">' + CX.cardHead('Next interview', null, '<a class="t-sm fw-500" href="#/portal/interviews">All</a>') +
        (upcoming.length ? (() => { const i = upcoming[0], j = CX.find('jobs', i.jobId), dd = CX.parse(i.date); return '<div class="row gap-12"><span class="date-box"><span class="t-cap">' + CX.MON[dd.getMonth()] + '</span><b>' + dd.getDate() + '</b></span><div class="cell-title grow"><b>' + esc(i.stage) + ' interview</b><span>' + esc(j.title) + '</span></div></div>' +
          '<div class="col gap-8 mt-16">' + CX.kv('Time', i.start + ' – ' + i.end) + CX.kv('Format', esc(i.type)) + CX.kv('Where', esc(i.location)) + CX.kv('Status', i.candidateConfirmed ? CX.badge('Confirmed', 'success') : CX.badge('Please confirm', 'warning')) + '</div>' +
          '<a class="btn btn-outline btn-block mt-16" href="#/portal/interviews">Manage interview</a>'; })() : CX.empty('calendar', 'No interviews scheduled', 'When HR invites you, the interview appears here.')) + '</div></div>' +
        '<div class="col gap-12"><div class="row between wrap"><div><div class="t-h3">Recommended for you</div><div class="t-sm c-3">Open positions ranked by how well your skills match</div></div><a class="t-sm fw-500" href="#/portal/jobs?tab=recommended">See all</a></div>' +
        (recs.length ? recs.slice(0, 3).map(x => jobCard(x.j)).join('') : '<div class="card">' + CX.empty('briefcase', 'No new positions', 'You have applied to every open position. We’ll notify you when new roles open.') + '</div>') + '</div>';
    };
    draw(); bindJobActions(el, draw);
  } });

  /* ---------------- Browse jobs ---------------- */
  CX.route('/portal/jobs', { nav: 'pjobs', crumbs: [['Home', '#/portal'], ['Browse jobs']], render(el, ctx) {
    const st = { tab: ['all', 'recommended', 'saved'].includes(ctx.query.tab) ? ctx.query.tab : 'all', q: ctx.query.q || '', dept: '', contract: '', sort: 'match' };
    const jobs = openJobs();
    const depts = [...new Set(jobs.map(j => j.department))].sort(), contracts = [...new Set(jobs.map(j => j.contract))].sort();
    el.innerHTML = CX.pageHeader('Browse jobs', jobs.length + ' open positions. Your match score is computed from the skills on your profile.', CX.linkBtn('Improve my match', '#/portal/profile', 'btn-outline', 'sliders')) +
      '<div id="tabs"></div><div class="toolbar"><div class="input-icon grow" style="max-width:360px">' + I('search', 16) + '<input class="input" id="q" placeholder="Search title, skill or location…" aria-label="Search jobs" value="' + esc(st.q) + '"></div>' +
      '<select class="select" id="dept" aria-label="Department" style="width:auto"><option value="">All departments</option>' + depts.map(d => '<option>' + esc(d) + '</option>').join('') + '</select>' +
      '<select class="select" id="contract" aria-label="Contract" style="width:auto"><option value="">All contracts</option>' + contracts.map(d => '<option>' + esc(d) + '</option>').join('') + '</select>' +
      '<select class="select" id="sort" aria-label="Sort by" style="width:auto"><option value="match">Best match</option><option value="new">Newest</option><option value="closing">Closing soon</option></select></div><div class="col gap-12" id="list"></div>';
    const list = () => {
      const q = st.q.trim().toLowerCase();
      let rows = jobs.filter(j => (!q || (j.title + ' ' + j.location + ' ' + j.department + ' ' + j.skills.map(s => CX.skillName(s[0])).join(' ')).toLowerCase().includes(q)) && (!st.dept || j.department === st.dept) && (!st.contract || j.contract === st.contract));
      const counts = { all: rows.length, recommended: rows.filter(j => scoreOf(j).score >= threshold()).length, saved: rows.filter(j => isSaved(j.id)).length };
      if (st.tab === 'recommended') rows = rows.filter(j => scoreOf(j).score >= threshold()); else if (st.tab === 'saved') rows = rows.filter(j => isSaved(j.id));
      rows.sort(st.sort === 'new' ? (a, b) => b.publishedAt.localeCompare(a.publishedAt) : st.sort === 'closing' ? (a, b) => a.closingAt.localeCompare(b.closingAt) : (a, b) => scoreOf(b).score - scoreOf(a).score);
      CX.$('#tabs', el).innerHTML = CX.tabs([{ id: 'all', label: 'All open', count: counts.all }, { id: 'recommended', label: 'Recommended', count: counts.recommended }, { id: 'saved', label: 'Saved', count: counts.saved }], st.tab);
      CX.$('#list', el).innerHTML = rows.length ? rows.map(jobCard).join('') : '<div class="card">' + (st.tab === 'saved' ? CX.empty('bookmark', 'No saved jobs', 'Use the bookmark on a job to keep it for later.') : st.tab === 'recommended' ? CX.empty('sparkles', 'No strong matches yet', 'Add skills to your profile to see jobs matching ' + threshold() + '% or more.', '<a class="btn btn-primary" href="#/portal/profile">Update my skills</a>') : CX.empty('search', 'No jobs found', 'Try another keyword or clear the filters.')) + '</div>';
    };
    list();
    CX.$('#q', el).addEventListener('input', e => { st.q = e.target.value; list(); });
    ['dept', 'contract', 'sort'].forEach(k => { CX.$('#' + k, el).onchange = (e) => { st[k] = e.target.value; list(); }; });
    CX.on(el, 'click', '[data-tab]', (e, b) => { st.tab = b.dataset.tab; history.replaceState(null, '', '#/portal/jobs?tab=' + st.tab); list(); });
    bindJobActions(el, list);
  } });

  /* ---------------- Job details ---------------- */
  CX.route('/portal/jobs/:id', { nav: 'pjobs', crumbs: c => { const j = CX.find('jobs', c.params.id); return j && (j.status === 'Published' || appFor(j.id)) ? [['Browse jobs', '#/portal/jobs'], [j.title]] : null; }, render(el, ctx) {
    const j = CX.find('jobs', ctx.params.id);
    const draw = () => {
      const r = scoreOf(j), a = appFor(j.id);
      el.innerHTML = CX.pageHeader(j.title, esc(j.department) + ' · ' + esc(j.location) + ' · ' + esc(j.contract), saveBtn(j) + applyBtn(j), ['#/portal/jobs', 'Back to jobs']) +
        '<div class="grid g-main-aside"><div class="stack"><div class="card">' + CX.cardHead('About the role') + '<p class="c-2" style="margin:0;white-space:pre-line">' + esc(j.description) + '</p></div>' +
        '<div class="card">' + CX.cardHead('Required skills', 'Mandatory skills count double in your match score') + '<div class="col">' +
        r.items.map(it => '<div class="list-item"><div class="grow cell-title"><b class="truncate">' + esc(CX.skillName(it.skillId)) + '</b><span>Required: ' + CX.LEVELS[it.required] + ' · You: ' + (it.level ? CX.LEVELS[it.level] : 'not on profile') + '</span></div>' +
          (it.mandatory ? CX.badge('Mandatory', 'brand', true) : CX.badge('Optional', 'neutral', true)) + '<span class="chip ' + (it.status === 'match' ? 'have">Met' : it.status === 'partial' ? 'gap">Below level' : 'miss">Missing') + '</span></div>').join('') + '</div></div></div>' +
        '<div class="stack"><div class="card"><div class="col gap-12" style="align-items:center;text-align:center">' + CX.ring(r.score, 96, 9) + '<div><div class="t-h3">' + S.tierLabel(r.score) + '</div><div class="t-sm c-3">' + r.matched.length + ' met · ' + r.partial.length + ' below level · ' + r.missing.length + ' missing</div></div></div>' +
        (r.missing.length || r.partial.length ? '<div class="alert info mt-16">' + I('info', 16) + '<div>Have these skills? <a href="#/portal/profile">Add them to your profile</a> to raise your score.</div></div>' : '') + '</div>' +
        (a ? '<div class="card">' + CX.cardHead('Your application', 'Sent ' + CX.fmtDate(a.appliedAt)) + '<div class="col gap-12">' + statusBadge(a) + tracker(a) + '<p class="t-sm c-2" style="margin:0">' + esc(view(a).next) + '</p><a class="btn btn-outline btn-sm" href="#/portal/applications">Open my applications</a></div></div>' : '') +
        '<div class="card">' + CX.cardHead('Details') + '<div class="col gap-8">' + CX.kv('Position', esc(j.position)) + CX.kv('Experience', esc(j.experience || 'Not specified')) + CX.kv('Salary', esc(j.salary || 'Discussed during interviews')) + CX.kv('Published', CX.fmtDate(j.publishedAt)) + CX.kv('Closes', CX.fmtDate(j.closingAt)) + '</div></div></div></div>';
    };
    draw(); bindJobActions(el, draw);
  } });

  /* ---------------- My applications ---------------- */
  CX.route('/portal/applications', { nav: 'papps', crumbs: [['Home', '#/portal'], ['My applications']], render(el, ctx) {
    let tab = ['active', 'closed', 'all'].includes(ctx.query.tab) ? ctx.query.tab : 'active';
    const draw = () => {
      const all = myApps(), rows = all.filter(a => tab === 'all' || (tab === 'active' ? isActive(a) : !isActive(a)));
      el.innerHTML = CX.pageHeader('My applications', 'Follow each application from submission to decision.', CX.linkBtn('Browse jobs', '#/portal/jobs', 'btn-primary', 'search')) +
        CX.tabs([{ id: 'active', label: 'In progress', count: all.filter(isActive).length }, { id: 'closed', label: 'Closed', count: all.filter(a => !isActive(a)).length }, { id: 'all', label: 'All', count: all.length }], tab) +
        '<div class="col gap-12">' + (rows.length ? rows.map(a => {
          const j = CX.find('jobs', a.jobId), v = view(a), next = myInterviews().filter(i => i.applicationId === a.id && i.status === 'Scheduled' && i.date >= CX.TODAY).sort((x, y) => x.date.localeCompare(y.date))[0];
          return '<div class="card col gap-16"><div class="row between wrap gap-12"><div class="cell-title" style="min-width:0"><a class="t-h3" href="#/portal/jobs/' + j.id + '">' + esc(j.title) + '</a><span>' + esc(j.department) + ' · ' + esc(j.location) + ' · applied ' + CX.fmtDate(a.appliedAt) + '</span></div>' + statusBadge(a) + '</div>' + tracker(a) +
            '<div class="row gap-8 t-sm c-2">' + I(a.status === 'accepted' && !a.withdrawn ? 'check-circle' : 'info', 16) + '<span>' + esc(v.next) + '</span></div>' +
            (next ? '<div class="alert info">' + I('calendar', 16) + '<div><b>' + esc(next.stage) + ' interview</b> on ' + CX.fmtDate(next.date) + ' at ' + next.start + ' · ' + esc(next.type) + '. <a href="#/portal/interviews">Manage</a></div></div>' : '') +
            '<details><summary class="t-sm fw-500" style="cursor:pointer">Timeline (' + a.history.length + ')</summary><div class="timeline mt-8">' + a.history.slice().reverse().map(h => '<div class="tl-item"><span class="ib ib-28 tone-' + (VIEW[h.status] ? VIEW[h.status].tone : 'neutral') + '">' + I('clock', 14) + '</span><div><div class="t-sm fw-500">' + esc(h.by && h.by.indexOf('withdrawn') >= 0 ? 'Withdrawn' : VIEW[h.status].label) + '</div><div class="t-cap c-3">' + CX.fmtDate(h.date) + '</div></div></div>').join('') + '</div></details>' +
            (a.coverLetter ? '<details><summary class="t-sm fw-500" style="cursor:pointer">Your cover letter</summary><p class="t-sm c-2" style="white-space:pre-line;margin:8px 0 0">' + esc(a.coverLetter) + '</p></details>' : '') +
            '<div class="row gap-8 wrap"><a class="btn btn-outline btn-sm" href="#/portal/jobs/' + j.id + '">View job</a>' + (isActive(a) ? '<button type="button" class="btn btn-ghost btn-sm c-danger" data-withdraw="' + a.id + '">Withdraw application</button>' : '') + '</div></div>';
        }).join('') : '<div class="card">' + CX.empty('file-text', tab === 'closed' ? 'No closed applications' : 'No applications in progress', 'Applications you send appear here with their status.', '<a class="btn btn-primary" href="#/portal/jobs">Browse jobs</a>') + '</div>') + '</div>';
    };
    draw();
    CX.on(el, 'click', '[data-tab]', (e, b) => { tab = b.dataset.tab; history.replaceState(null, '', '#/portal/applications?tab=' + tab); draw(); });
    CX.on(el, 'click', '[data-withdraw]', (e, b) => {
      const a = CX.find('applications', b.dataset.withdraw), j = CX.find('jobs', a.jobId);
      CX.confirm({ title: 'Withdraw your application?', danger: true, confirmLabel: 'Withdraw', text: 'Your application for <b>' + esc(j.title) + '</b> will be closed and any scheduled interview cancelled. You can’t undo this, but you may apply again later.', onConfirm: () => {
        a.withdrawn = true; a.status = 'rejected'; a.history.push({ status: 'rejected', date: CX.TODAY, by: 'Candidate (withdrawn)' });
        CX.db.interviews.filter(i => i.applicationId === a.id && i.status === 'Scheduled').forEach(i => { i.status = 'Cancelled'; });
        CX.db.activity.unshift({ icon: 'kanban', tone: 'warning', text: CX.fullName(me()) + ' withdrew from ' + j.title, sub: 'Candidate portal · just now' });
        CX.notify('hr', { icon: 'alert', tone: 'warning', title: CX.fullName(me()) + ' withdrew an application', text: j.title, href: '#/candidates/' + me().id });
        CX.save(); CX.toast('Application withdrawn', j.title, 'info'); draw();
      } });
    });
  } });

  /* ---------------- My interviews ---------------- */
  const ics = (i) => {
    const j = CX.find('jobs', i.jobId), dt = (d, t) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Consultia//Candidate portal//EN', 'BEGIN:VEVENT', 'UID:interview-' + i.id + '@consultia.io', 'DTSTAMP:' + dt(CX.TODAY, '00:00'),
      'DTSTART:' + dt(i.date, i.start), 'DTEND:' + dt(i.date, i.end), 'SUMMARY:' + i.stage + ' interview — ' + j.title + ' (Consultia)', 'LOCATION:' + i.location, 'DESCRIPTION:' + i.type + ' interview for ' + j.title, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  };
  CX.route('/portal/interviews', { nav: 'pints', crumbs: [['Home', '#/portal'], ['My interviews']], render(el, ctx) {
    let tab = ctx.query.tab === 'past' ? 'past' : 'upcoming';
    const draw = () => {
      const all = myInterviews(), up = all.filter(i => i.status === 'Scheduled' && i.date >= CX.TODAY).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)), past = all.filter(i => !up.includes(i)).sort((a, b) => b.date.localeCompare(a.date));
      const rows = tab === 'past' ? past : up;
      el.innerHTML = CX.pageHeader('My interviews', 'Confirm your attendance, add interviews to your calendar or ask for another slot.') +
        CX.tabs([{ id: 'upcoming', label: 'Upcoming', count: up.length }, { id: 'past', label: 'Past & cancelled', count: past.length }], tab) +
        '<div class="col gap-12">' + (rows.length ? rows.map(i => {
          const j = CX.find('jobs', i.jobId), dd = CX.parse(i.date), panel = i.interviewers.map(id => CX.find('users', id)).filter(Boolean);
          const state = i.status === 'Cancelled' ? CX.badge('Cancelled', 'danger') : i.status === 'Completed' || i.date < CX.TODAY ? CX.badge('Completed', 'neutral') : i.rescheduleRequest ? CX.badge('New slot requested', 'warning') : i.candidateConfirmed ? CX.badge('Confirmed', 'success') : CX.badge('Awaiting your confirmation', 'warning');
          return '<div class="card"><div class="row top gap-16 wrap"><span class="date-box"><span class="t-cap">' + CX.MON[dd.getMonth()] + '</span><b>' + dd.getDate() + '</b></span><div class="grow col gap-8" style="min-width:220px"><div class="row between wrap gap-8"><div class="cell-title"><b>' + esc(i.stage) + ' interview</b><span>' + esc(j.title) + '</span></div>' + state + '</div>' +
            '<div class="row wrap gap-16 t-sm c-2"><span class="row gap-6">' + I('clock', 14) + CX.fmtDate(i.date) + ', ' + i.start + ' – ' + i.end + '</span><span class="row gap-6">' + I(i.type === 'Video' ? 'video' : i.type === 'Phone' ? 'phone' : 'map-pin', 14) + esc(i.type) + ' · ' + esc(i.location) + '</span></div>' +
            (panel.length ? '<div class="row gap-8 t-sm c-2">' + CX.avatarStack(panel.map(u => u.name)) + '<span>With ' + panel.map(u => esc(u.name) + ' (' + esc(u.role) + ')').join(', ') + '</span></div>' : '') +
            (i.rescheduleRequest ? '<div class="alert warning">' + I('info', 16) + '<div>You asked for another slot around <b>' + CX.fmtDate(i.rescheduleRequest.date) + ' (' + esc(i.rescheduleRequest.slot) + ')</b>. HR will confirm a new time.</div></div>' : '') +
            (tab === 'upcoming' ? '<div class="row gap-8 wrap">' + (!i.candidateConfirmed && !i.rescheduleRequest ? '<button type="button" class="btn btn-primary btn-sm" data-confirm="' + i.id + '">' + I('check', 14) + 'Confirm attendance</button>' : '') +
              '<button type="button" class="btn btn-outline btn-sm" data-ics="' + i.id + '">' + I('calendar', 14) + 'Add to calendar</button>' + (i.type === 'Video' ? '<button type="button" class="btn btn-outline btn-sm" data-link="' + i.id + '">' + I('copy', 14) + 'Copy meeting link</button>' : '') +
              (!i.rescheduleRequest ? '<button type="button" class="btn btn-ghost btn-sm" data-resched="' + i.id + '">Request another time</button>' : '') + '</div>'
              : i.status === 'Completed' ? '<p class="t-sm c-3" style="margin:0">Thanks for attending. HR shares the outcome through your application status.</p>' : '') +
            '</div></div></div>';
        }).join('') : '<div class="card">' + CX.empty('calendar', tab === 'past' ? 'No past interviews' : 'No upcoming interviews', 'When HR schedules an interview, it appears here and you get a notification.') + '</div>') + '</div>';
    };
    draw();
    CX.on(el, 'click', '[data-tab]', (e, b) => { tab = b.dataset.tab; history.replaceState(null, '', '#/portal/interviews?tab=' + tab); draw(); });
    CX.on(el, 'click', '[data-confirm]', (e, b) => {
      const i = CX.find('interviews', b.dataset.confirm); i.candidateConfirmed = true;
      CX.notify('hr', { icon: 'check-circle', tone: 'success', title: CX.fullName(me()) + ' confirmed an interview', text: i.stage + ' · ' + CX.fmtDate(i.date) + ' ' + i.start, href: '#/interviews/' + i.id });
      CX.save(); CX.toast('Attendance confirmed', 'See you on ' + CX.fmtDate(i.date) + ' at ' + i.start + '.'); draw();
    });
    CX.on(el, 'click', '[data-ics]', (e, b) => { const i = CX.find('interviews', b.dataset.ics); download('consultia-interview-' + i.date + '.ics', ics(i), 'text/calendar'); CX.toast('Calendar file downloaded', 'Open it to add the interview to your calendar.'); });
    CX.on(el, 'click', '[data-link]', (e, b) => { const link = 'https://teams.microsoft.com/l/meetup-join/consultia-' + b.dataset.link; (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => CX.toast('Meeting link copied', link, 'info'), () => CX.modal({ title: 'Meeting link', icon: 'video', body: '<p class="t-sm" style="word-break:break-all;margin:0">' + esc(link) + '</p>' })); });
    CX.on(el, 'click', '[data-resched]', (e, b) => {
      const i = CX.find('interviews', b.dataset.resched);
      CX.modal({ title: 'Request another time', icon: 'calendar', sub: esc(i.stage) + ' interview · currently ' + CX.fmtDate(i.date) + ' at ' + i.start,
        body: '<form novalidate class="form-grid" id="rs">' + CX.f.input({ name: 'date', label: 'Preferred date', type: 'date', required: true, min: CX.addDays(CX.TODAY, 1), value: CX.addDays(i.date, 2) }) + CX.f.select({ name: 'slot', label: 'Time of day', options: ['Morning', 'Afternoon', 'Any time'] }) +
          CX.f.textarea({ name: 'reason', label: 'Reason', required: true, rows: 3, span: 'all', placeholder: 'e.g. I have an exam that morning.' }) + '</form>',
        actions: [{ label: 'Cancel', close: true }, { label: 'Send request', cls: 'btn-primary', onClick: (close, root) => {
          const f = CX.$('#rs', root);
          if (!CX.validate(f, fail => { if (f.date.value && f.date.value <= CX.TODAY) fail(f.date, 'Pick a date after today.'); const dow = f.date.value ? CX.parse(f.date.value).getDay() : 1; if (dow === 0 || dow === 6) fail(f.date, 'Interviews take place Monday to Friday.'); })) return;
          i.rescheduleRequest = { date: f.date.value, slot: f.slot.value, reason: f.reason.value.trim(), at: CX.TODAY }; i.candidateConfirmed = false;
          CX.notify('hr', { icon: 'calendar', tone: 'warning', title: CX.fullName(me()) + ' asked to reschedule', text: i.stage + ' interview · prefers ' + CX.fmtDate(f.date.value) + ' (' + f.slot.value + ')', href: '#/interviews/' + i.id });
          CX.save(); close(); CX.toast('Request sent', 'HR will confirm a new time.', 'info'); draw();
        } }] });
    });
  } });

  /* ---------------- My profile ---------------- */
  CX.route('/portal/profile', { nav: 'pprofile', crumbs: [['Home', '#/portal'], ['My profile']], render(el) {
    const c = me(); let editor;
    const entries = (key) => (c[key] || []).map((x, idx) => '<div class="list-item"><div class="grow cell-title"><b>' + esc(key === 'jobs' ? x.role + ' · ' + x.company : x.degree) + '</b><span>' + esc(key === 'jobs' ? x.from + ' – ' + x.to : x.school + ' · ' + x.year) + '</span></div><button type="button" class="icon-btn ghost xs" data-rm="' + key + ':' + idx + '" aria-label="Remove">' + I('trash', 14) + '</button></div>').join('') || '<p class="t-sm c-3" style="margin:0">Nothing added yet.</p>';
    const draw = () => {
      const comp = CX.completeness(c);
      el.innerHTML = CX.pageHeader('My profile', 'This is what HR sees when you apply. Your skills drive your match score.') +
        '<div class="grid g-main-aside"><form id="pf" novalidate class="stack"><div class="card"><div class="form-section">' + CX.cardHead('Personal information') + '<div class="form-grid">' +
        CX.f.input({ name: 'first', label: 'First name', value: c.first, required: true }) + CX.f.input({ name: 'last', label: 'Last name', value: c.last, required: true }) +
        CX.f.input({ name: 'email', label: 'Email', type: 'email', value: c.email, required: true, icon: 'mail', help: 'You sign in with this email.' }) + CX.f.input({ name: 'phone', label: 'Phone', type: 'tel', value: c.phone, icon: 'phone' }) +
        CX.f.input({ name: 'location', label: 'Location', value: c.location, icon: 'map-pin', placeholder: 'e.g. Tunis, Tunisia' }) + CX.f.input({ name: 'experience', label: 'Years of experience', type: 'number', min: 0, max: 50, value: c.experience }) +
        CX.f.input({ name: 'title', label: 'Current or desired role', value: c.title, required: true, span: 'all' }) + CX.f.textarea({ name: 'summary', label: 'Professional summary', value: c.summary, rows: 4, span: 'all', placeholder: 'A few lines about your experience and what you are looking for.' }) + '</div></div></div>' +
        '<div class="card"><div class="form-section">' + CX.cardHead('Skills', 'Rate yourself honestly — your level is compared with each job’s required level') + '<div id="sk"></div></div></div>' +
        '<div class="card"><div class="form-section">' + CX.cardHead('Work experience', null, '<button type="button" class="btn btn-outline btn-sm" data-add="jobs">' + I('plus', 14) + 'Add</button>') + entries('jobs') + '</div></div>' +
        '<div class="card"><div class="form-section">' + CX.cardHead('Education', null, '<button type="button" class="btn btn-outline btn-sm" data-add="education">' + I('plus', 14) + 'Add</button>') + entries('education') + '</div></div>' +
        '<div class="row end gap-8"><button type="reset" class="btn btn-outline">Discard changes</button><button type="submit" class="btn btn-primary">' + I('check', 16) + 'Save profile</button></div></form>' +
        '<div class="stack"><div class="card">' + CX.cardHead('Profile completeness') + '<div class="row gap-12">' + CX.ring(comp.pct, 64, 7) + '<div class="t-sm c-2">' + (comp.missing.length ? 'Add the items below to stand out.' : 'Your profile is complete.') + '</div></div>' +
        (comp.missing.length ? '<ul class="col gap-6 t-sm c-2" style="padding-left:18px;margin:16px 0 0">' + comp.missing.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>' : '') + '</div>' +
        '<div class="card">' + CX.cardHead('CV', 'PDF or Word, up to 5 MB') + (c.cvFile ? '<div class="row gap-8 t-sm">' + I('paperclip', 16) + '<span class="grow truncate fw-500">' + esc(c.cvFile) + '</span><button type="button" class="icon-btn ghost xs" id="cv-rm" aria-label="Remove CV">' + I('trash', 14) + '</button></div>' : '<p class="t-sm c-3" style="margin:0">No CV uploaded yet.</p>') +
        '<label class="btn btn-outline btn-block mt-16" for="cv-in">' + I('upload', 16) + (c.cvFile ? 'Replace CV' : 'Upload CV') + '</label><input type="file" id="cv-in" accept=".pdf,.doc,.docx" hidden></div></div></div>';
      editor = CX.skillEditor(CX.$('#sk', el), c.skills, { requirement: false });
      const f = CX.$('#pf', el); CX.liveClear(f);
      f.addEventListener('reset', (e) => { e.preventDefault(); draw(); });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const ok = CX.validate(f, fail => { const other = CX.accountFor(f.email.value); if (other && !(other.role === 'candidate' && other.id === c.id)) fail(f.email, 'Another account already uses this email.'); });
        if (!ok || !editor.validate(1)) return;
        const v = CX.formData(f);
        Object.assign(c, { first: v.first.trim(), last: v.last.trim(), email: v.email.trim().toLowerCase(), phone: v.phone.trim(), location: v.location.trim(), experience: +v.experience || 0, title: v.title.trim(), summary: v.summary.trim(), skills: editor.get() });
        CX.save(); CX.toast('Profile saved', 'Match scores are updated for every open position.'); CX.router.render();
      });
      CX.$('#cv-in', el).onchange = (e) => {
        const file = e.target.files[0]; if (!file) return;
        if (!/\.(pdf|docx?)$/i.test(file.name)) return CX.toast('Unsupported file', 'Upload a PDF or Word document.', 'danger');
        if (file.size > 5 * 1024 * 1024) return CX.toast('File too large', 'The maximum size is 5 MB.', 'danger');
        c.cvFile = file.name; CX.save(); CX.toast('CV uploaded', file.name); draw();
      };
      const rm = CX.$('#cv-rm', el); if (rm) rm.onclick = () => CX.confirm({ title: 'Remove your CV?', danger: true, confirmLabel: 'Remove', text: 'Applications you already sent keep the CV they were sent with.', onConfirm: () => { c.cvFile = ''; CX.save(); draw(); } });
    };
    draw();
    CX.on(el, 'click', '[data-rm]', (e, b) => { const [k, i] = b.dataset.rm.split(':'); c[k].splice(+i, 1); CX.save(); draw(); });
    CX.on(el, 'click', '[data-add]', (e, b) => {
      const k = b.dataset.add, isJob = k === 'jobs';
      CX.modal({ title: isJob ? 'Add work experience' : 'Add education', icon: isJob ? 'briefcase' : 'graduation',
        body: '<form novalidate class="form-grid" id="ef">' + (isJob ? CX.f.input({ name: 'role', label: 'Role', required: true }) + CX.f.input({ name: 'company', label: 'Company', required: true }) + CX.f.input({ name: 'from', label: 'From (year)', type: 'number', min: 1970, max: 2026, required: true }) + CX.f.input({ name: 'to', label: 'To (year or “Present”)', required: true, value: 'Present' }) + CX.f.textarea({ name: 'desc', label: 'What you did', rows: 3, span: 'all' })
          : CX.f.input({ name: 'degree', label: 'Degree', required: true, span: 'all' }) + CX.f.input({ name: 'school', label: 'School', required: true }) + CX.f.input({ name: 'year', label: 'Graduation year', type: 'number', min: 1970, max: 2030, required: true })) + '</form>',
        actions: [{ label: 'Cancel', close: true }, { label: 'Add', cls: 'btn-primary', onClick: (close, root) => {
          const f = CX.$('#ef', root);
          if (!CX.validate(f, fail => { if (isJob && f.to.value && f.to.value !== 'Present' && (!/^\d{4}$/.test(f.to.value) || +f.to.value < +f.from.value)) fail(f.to, 'Enter a year after the start year, or “Present”.'); })) return;
          const v = CX.formData(f); (c[k] = c[k] || []).unshift(v); CX.save(); close(); draw();
        } }] });
    });
  } });

  /* ---------------- Settings ---------------- */
  CX.route('/portal/settings', { nav: 'psettings', crumbs: [['Home', '#/portal'], ['Settings']], render(el, ctx) {
    const c = me(), pr = c.prefs = c.prefs || { appUpdates: true, interviewReminders: true, jobAlerts: true, digest: 'Weekly' };
    const rules = [['At least 8 characters', v => v.length >= 8], ['One uppercase letter', v => /[A-Z]/.test(v)], ['One number', v => /\d/.test(v)]];
    const theme = CX.themePref();
    el.innerHTML = CX.pageHeader('Settings', 'Your account, notifications and privacy.') + '<div class="stack" style="max-width:760px">' +
      '<div class="card" id="sec-account">' + CX.cardHead('Account', 'Signed in as ' + esc(c.email)) + '<form id="pw" novalidate class="form-grid">' +
      CX.f.input({ name: 'cur', label: 'Current password', type: 'password', required: true, autocomplete: 'current-password', span: 'all' }) + CX.f.input({ name: 'pw', label: 'New password', type: 'password', required: true, autocomplete: 'new-password' }) + CX.f.input({ name: 'pw2', label: 'Confirm new password', type: 'password', required: true, autocomplete: 'new-password' }) +
      '<div class="span-all row between wrap gap-8"><span class="t-cap c-3">' + rules.map(r => r[0]).join(' · ') + '</span><button class="btn btn-primary btn-sm" type="submit">Update password</button></div></form></div>' +
      '<div class="card" id="sec-notifications">' + CX.cardHead('Notifications', 'Emails we send you') + '<form id="nf" class="col">' +
      [['appUpdates', 'Application updates', 'When the status of an application changes'], ['interviewReminders', 'Interview reminders', 'The day before each interview'], ['jobAlerts', 'New job alerts', 'When a new position matches your profile at ' + threshold() + '% or more']].map(x => '<div class="setting-row"><div><div class="fw-500">' + x[1] + '</div><div class="t-cap c-3">' + x[2] + '</div></div>' + CX.f.switch(x[0], '', pr[x[0]]) + '</div>').join('') +
      '<div class="setting-row"><div><div class="fw-500">Email digest</div><div class="t-cap c-3">A summary of open positions</div></div><select class="select" name="digest" style="width:140px">' + ['Daily', 'Weekly', 'Never'].map(o => '<option' + (o === pr.digest ? ' selected' : '') + '>' + o + '</option>').join('') + '</select></div></form></div>' +
      '<div class="card" id="sec-appearance">' + CX.cardHead('Appearance') + '<div class="setting-row"><div><div class="fw-500">Theme</div><div class="t-cap c-3">Light, dark, or follow your device</div></div>' + CX.seg([{ id: 'light', icon: 'sun', label: 'Light' }, { id: 'dark', icon: 'moon', label: 'Dark' }, { id: 'system', icon: 'monitor', label: 'System' }], theme, 'data-theme-set') + '</div></div>' +
      '<div class="card" id="sec-privacy">' + CX.cardHead('Privacy & data') + '<div class="setting-row"><div><div class="fw-500">Download my data</div><div class="t-cap c-3">Your profile, applications and interviews as JSON</div></div><button type="button" class="btn btn-outline btn-sm" id="dl">' + I('download', 14) + 'Download</button></div>' +
      '<div class="setting-row"><div><div class="fw-500 c-danger">Delete my account</div><div class="t-cap c-3">' + (c.deletionRequested ? 'Requested on ' + CX.fmtDate(c.deletionRequested) + ' — HR will process it within 30 days.' : 'Withdraws open applications and asks HR to erase your data.') + '</div></div>' + (c.deletionRequested ? CX.badge('Pending', 'warning') : '<button type="button" class="btn btn-danger btn-sm" id="del">Request deletion</button>') + '</div></div></div>';
    const sec = ctx.query.sec && CX.$('#sec-' + ctx.query.sec, el); if (sec) setTimeout(() => sec.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    const pw = CX.$('#pw', el); CX.liveClear(pw);
    pw.addEventListener('submit', e => { e.preventDefault(); if (CX.validate(pw, fail => { if (pw.pw.value && rules.some(r => !r[1](pw.pw.value))) fail(pw.pw, 'Use 8+ characters with an uppercase letter and a number.'); if (pw.pw2.value && pw.pw2.value !== pw.pw.value) fail(pw.pw2, 'Passwords do not match.'); if (pw.pw.value && pw.pw.value === pw.cur.value) fail(pw.pw, 'Choose a password you haven’t used.'); })) { pw.reset(); CX.toast('Password updated', 'Use it the next time you sign in.'); } });
    CX.$('#nf', el).addEventListener('change', e => { const n = e.target.name; pr[n] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; CX.save(); CX.toast('Preference saved', null, 'info'); });
    CX.on(el, 'click', '[data-theme-set]', (e, b) => { CX.setTheme(b.dataset.themeSet); CX.router.render(); });
    CX.$('#dl', el).onclick = () => {
      const apps = myApps().map(a => ({ job: CX.find('jobs', a.jobId).title, status: view(a).label, appliedAt: a.appliedAt, coverLetter: a.coverLetter || '' }));
      const ints = myInterviews().map(i => ({ job: CX.find('jobs', i.jobId).title, stage: i.stage, date: i.date, start: i.start, type: i.type, status: i.status }));
      const profile = { first: c.first, last: c.last, email: c.email, phone: c.phone, location: c.location, title: c.title, experience: c.experience, summary: c.summary, cv: c.cvFile, skills: c.skills.map(s => ({ skill: CX.skillName(s[0]), level: CX.LEVELS[s[1]] })), experienceHistory: c.jobs, education: c.education };
      download('consultia-my-data.json', JSON.stringify({ exportedAt: CX.TODAY, profile, applications: apps, interviews: ints }, null, 2), 'application/json');
      CX.toast('Your data was downloaded', 'consultia-my-data.json');
    };
    const del = CX.$('#del', el); if (del) del.onclick = () => CX.confirm({ title: 'Delete your account?', danger: true, confirmLabel: 'Request deletion', text: 'Your open applications will be withdrawn and HR will erase your data within 30 days. You will be signed out.', onConfirm: () => {
      myApps().filter(isActive).forEach(a => { a.withdrawn = true; a.status = 'rejected'; a.history.push({ status: 'rejected', date: CX.TODAY, by: 'Candidate (withdrawn)' }); CX.db.interviews.filter(i => i.applicationId === a.id && i.status === 'Scheduled').forEach(i => { i.status = 'Cancelled'; }); });
      c.deletionRequested = CX.TODAY;
      CX.notify('hr', { icon: 'alert', tone: 'danger', title: 'Data deletion request', text: CX.fullName(c) + ' asked to delete their account', href: '#/candidates/' + c.id });
      CX.save(); CX.signOut(); CX.toast('Deletion requested', 'You have been signed out.', 'info'); CX.go('#/login');
    } });
  } });
})();
