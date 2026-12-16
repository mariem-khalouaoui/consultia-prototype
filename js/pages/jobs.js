/* Recruitment › Job Offers — list, details, create/edit (Figma frames "Job Offers", "Job Offer Details", "Create Job Offer"). */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const DEPTS = ['Engineering', 'Data & AI', 'Cloud', 'Quality', 'Architecture', 'Consulting', 'Delivery'];
  const CONTRACTS = ['Full-time', 'Contract 6 months', 'Freelance', 'Internship'];

  function jobActions(j) {
    return [{ label: 'View details', icon: 'eye', href: '#/jobs/' + j.id }, { label: 'Edit', icon: 'edit', href: '#/jobs/' + j.id + '/edit' }, { label: 'Find matching candidates', icon: 'sparkles', href: '#/matching/results?type=job&id=' + j.id },
      { label: 'Duplicate', icon: 'copy', act: 'dup', id: j.id }, j.status === 'Published' ? { label: 'Close offer', icon: 'x-circle', act: 'close', id: j.id } : { label: 'Publish', icon: 'upload', act: 'publish', id: j.id }, '-', { label: 'Delete', icon: 'trash', act: 'del', id: j.id, danger: true }];
  }
  CX.jobActionHandler = function (root, after) {
    CX.on(root, 'click', '[data-act]', (e, b) => {
      const j = CX.find('jobs', b.dataset.id); if (!j) return;
      const act = b.dataset.act;
      if (act === 'dup') { const c = JSON.parse(JSON.stringify(j)); c.id = CX.nextId(CX.db.jobs); c.title = j.title + ' (copy)'; c.status = 'Draft'; c.publishedAt = ''; CX.db.jobs.unshift(c); CX.save(); CX.toast('Job offer duplicated', c.title + ' saved as draft.'); CX.go('#/jobs/' + c.id + '/edit'); }
      else if (act === 'publish') { if (!j.closingAt || j.closingAt < CX.TODAY) j.closingAt = CX.addDays(CX.TODAY, 30); j.status = 'Published'; j.publishedAt = CX.TODAY; CX.save(); CX.toast('Job offer published', j.title + ' is now visible on the careers page.'); after(); }
      else if (act === 'close') CX.confirm({ title: 'Close this job offer?', text: '<b>' + esc(j.title) + '</b> will stop accepting applications. Existing applications are kept.', confirmLabel: 'Close offer', danger: true, onConfirm: () => { j.status = 'Closed'; CX.save(); CX.toast('Job offer closed', j.title); after(); } });
      else if (act === 'del') CX.confirm({ title: 'Delete job offer?', text: 'This permanently deletes <b>' + esc(j.title) + '</b> and its ' + S.appsOfJob(j.id).length + ' application(s). This cannot be undone.', confirmLabel: 'Delete', danger: true,
        onConfirm: () => { CX.db.jobs = CX.db.jobs.filter(x => x.id !== j.id); const appIds = S.appsOfJob(j.id).map(a => a.id); CX.db.applications = CX.db.applications.filter(a => a.jobId !== j.id); CX.db.interviews = CX.db.interviews.filter(i => !appIds.includes(i.applicationId)); CX.save(); CX.toast('Job offer deleted', j.title, 'info'); CX.go('#/jobs'); } });
    });
  };

  /* ---------------- list ---------------- */
  CX.route('/jobs', { nav: 'jobs', crumbs: [['Recruitment', '#/jobs'], ['Job Offers']], render(el) {
    const d = CX.db, tab = CX.query().status || 'all';
    const cnt = (s) => d.jobs.filter(j => s === 'all' || j.status === s).length;
    el.innerHTML = CX.pageHeader('Job Offers', 'Create, publish and track open positions across departments.', CX.btn('Export', 'btn-outline', 'id="jx"', 'download') + CX.linkBtn('Create job offer', '#/jobs/new', 'btn-primary', 'plus')) +
      '<div class="grid g-4">' + CX.kpi('Total offers', d.jobs.length, 'briefcase', null, 'All departments') + CX.kpi('Published', cnt('Published'), 'check-circle', null, 'Accepting applications', 'success') +
      CX.kpi('Drafts', cnt('Draft'), 'edit', null, 'Not visible yet', 'warning') + CX.kpi('Applications', d.applications.length, 'file-text', '+8.1%') + '</div>' +
      '<div class="col gap-16">' + CX.tabs([{ id: 'all', label: 'All offers', count: cnt('all') }, { id: 'Published', label: 'Published', count: cnt('Published') }, { id: 'Draft', label: 'Draft', count: cnt('Draft') }, { id: 'Closed', label: 'Closed', count: cnt('Closed') }], tab) +
      CX.toolbar({ placeholder: 'Search job title, skill or location…', filters: [{ key: 'department', label: 'Department', options: DEPTS }, { key: 'contract', label: 'Contract', options: CONTRACTS }] }) + '<div id="jt"></div></div>';
    const rowsFor = (s) => d.jobs.filter(j => (tab === 'all' || j.status === tab) && (!s.department || j.department === s.department) && (!s.contract || j.contract === s.contract) &&
      (!s.q || (j.title + ' ' + j.location + ' ' + j.skills.map(x => CX.skillName(x[0])).join(' ')).toLowerCase().includes(s.q)));
    const t = CX.table(CX.$('#jt', el), { rows: rowsFor({}), noun: 'job offers', minWidth: 900, onRow: id => CX.go('#/jobs/' + id), emptyIcon: 'briefcase', columns: [
      { key: 'title', label: 'Job title', cls: 'col-jobtitle', render: j => '<div class="cell-title"><b>' + esc(j.title) + '</b><span>' + esc(j.department) + ' · ' + esc(j.location) + ' · ' + esc(j.contract) + '</span></div>' },
      { key: 'status', label: 'Status', render: j => CX.badge(j.status) },
      { key: 'apps', label: 'Applicants', sortValue: j => S.appsOfJob(j.id).length, render: j => { const a = S.appsOfJob(j.id); return a.length ? '<div class="row gap-8">' + CX.avatarStack(a.map(x => CX.fullName(CX.find('candidates', x.candidateId)))) + '<span class="t-cap">' + a.length + '</span></div>' : '<span class="c-3">0</span>'; } },
      { key: 'skills', label: 'Key skills', sort: false, render: j => '<div class="row gap-4">' + j.skills.filter(s => s[2]).slice(0, 1).map(s => '<span class="chip">' + esc(CX.skillName(s[0])) + '</span>').join('') + (j.skills.length > 1 ? '<span class="chip" title="' + esc(j.skills.slice(1).map(s => CX.skillName(s[0])).join(', ')) + '">+' + (j.skills.length - 1) + '</span>' : '') + '</div>' },
      { key: 'publishedAt', label: 'Published', cls: 'hide-xl', render: j => '<span class="nowrap">' + CX.fmtDate(j.publishedAt) + '</span>' },
      { key: 'closingAt', label: 'Closing', render: j => '<span class="nowrap' + (j.status === 'Published' && j.closingAt && CX.daysBetween(CX.TODAY, j.closingAt) <= 7 ? ' c-warning fw-500' : '') + '">' + CX.fmtDate(j.closingAt) + '</span>' },
      { key: '', label: '', sort: false, cls: 'actions-cell', render: j => CX.menu(CX.moreBtn('Actions for ' + j.title), jobActions(j)) }] });
    const st = CX.bindToolbar(el, s => t.setRows(rowsFor(s)));
    CX.on(el, 'click', '[data-tab]', (e, b) => CX.go('#/jobs' + (b.dataset.tab === 'all' ? '' : '?status=' + b.dataset.tab)));
    CX.jobActionHandler(el, () => CX.router.render());
    CX.$('#jx', el).onclick = () => { const rows = rowsFor(st()); CX.downloadCSV('job-offers.csv', ['Title', 'Department', 'Location', 'Contract', 'Status', 'Applicants', 'Published', 'Closing'], rows.map(j => [j.title, j.department, j.location, j.contract, j.status, S.appsOfJob(j.id).length, j.publishedAt, j.closingAt])); CX.toast('Export ready', rows.length + ' job offers exported to CSV.'); };
  } });

  /* ---------------- details ---------------- */
  CX.route('/jobs/:id', { nav: 'jobs', crumbs: c => { const j = CX.find('jobs', c.params.id); return j ? [['Recruitment', '#/jobs'], ['Job Offers', '#/jobs'], [j.title]] : null; }, render(el, ctx) {
    const j = CX.find('jobs', ctx.params.id), apps = S.appsOfJob(j.id), tab = ctx.query.tab || 'overview';
    const ranked = S.rank(j.skills, CX.db.candidates).slice(0, 6);
    el.innerHTML = CX.pageHeader(j.title, '<span class="row wrap gap-8">' + CX.badge(j.status) + '<span class="row gap-4 t-sm">' + I('building', 14) + esc(j.department) + '</span><span class="row gap-4 t-sm">' + I('map-pin', 14) + esc(j.location) + '</span><span class="row gap-4 t-sm">' + I('clock', 14) + esc(j.contract) + '</span></span>',
      CX.menu(CX.btn('More', 'btn-outline', 'data-dd', 'more'), jobActions(j).slice(3)) + CX.linkBtn('Edit', '#/jobs/' + j.id + '/edit', 'btn-outline', 'edit') + CX.linkBtn('Find matches', '#/matching/results?type=job&id=' + j.id, 'btn-primary', 'sparkles'), ['#/jobs', 'Back to job offers']) +
      CX.tabs([{ id: 'overview', label: 'Overview' }, { id: 'applicants', label: 'Applicants', count: apps.length }, { id: 'matching', label: 'Top matches', count: ranked.length }], tab) + '<div id="jd"></div>';
    const body = CX.$('#jd', el);
    if (tab === 'overview') {
      body.innerHTML = '<div class="grid g-main-aside"><div class="stack"><div class="card">' + CX.cardHead('Job description') + '<p class="c-2" style="margin:0;white-space:pre-wrap">' + esc(j.description) + '</p></div>' +
        '<div class="card">' + CX.cardHead('Required skills', 'Mandatory skills weigh ×2 in the match score, optional ×1') + CX.skillList(j.skills, true) + '</div>' +
        '<div class="card">' + CX.cardHead('Pipeline', apps.length + ' applications') + '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">' + CX.APP_ORDER.map(k => '<a href="#/applications?job=' + j.id + '" class="card flat p16" style="text-decoration:none;color:inherit"><div class="row gap-6 t-cap c-3"><i class="k-dot" style="background:' + CX.APP[k].color + '"></i>' + CX.APP[k].label + '</div><div class="t-h2 mt-8 tnum">' + apps.filter(a => a.status === k).length + '</div></a>').join('') + '</div></div></div>' +
        '<div class="stack"><div class="card">' + CX.cardHead('Details') + '<div class="col gap-12">' + CX.kv('Position', esc(j.position)) + CX.kv('Department', esc(j.department)) + CX.kv('Location', esc(j.location)) + CX.kv('Contract', esc(j.contract)) +
        CX.kv('Experience', esc(j.experience || '—')) + CX.kv('Salary range', esc(j.salary || '—')) + CX.kv('Published', CX.fmtDate(j.publishedAt)) + CX.kv('Closing date', CX.fmtDate(j.closingAt)) + CX.kv('Hiring manager', 'Nour Ksouri') + '</div></div>' +
        '<div class="card">' + CX.cardHead('Best candidates', 'Computed by skill matching', '<a class="t-sm fw-500" href="#/jobs/' + j.id + '?tab=matching">All</a>') + ranked.slice(0, 3).map(r => '<div class="list-item">' + CX.person(CX.fullName(r.person), r.person.title, r.person.id, 'sm', '#/candidates/' + r.person.id) + '<span class="grow"></span>' + CX.ring(r.score, 40, 4) + '</div>').join('') + '</div></div></div>';
    } else if (tab === 'applicants') {
      body.innerHTML = '<div id="ja"></div>';
      CX.table(CX.$('#ja', body), { rows: apps, noun: 'applicants', minWidth: 760, onRow: id => CX.go('#/candidates/' + CX.find('applications', id).candidateId), emptyIcon: 'users', emptyTitle: 'No applicants yet', emptyText: 'Applications for this offer will appear here.', columns: [
        { key: 'name', label: 'Candidate', sortValue: a => CX.fullName(CX.find('candidates', a.candidateId)), render: a => { const c = CX.find('candidates', a.candidateId); return CX.person(CX.fullName(c), c.title, c.id); } },
        { key: 'status', label: 'Status', sortValue: a => CX.APP_ORDER.indexOf(a.status), render: a => CX.appBadge(a.status) },
        { key: 'score', label: 'Match', sortValue: a => S.match(j.skills, CX.find('candidates', a.candidateId).skills).score, render: a => CX.matchBar(S.match(j.skills, CX.find('candidates', a.candidateId).skills).score) },
        { key: 'priority', label: 'Priority', render: a => '<span class="prio ' + a.priority.toLowerCase() + '">' + I('flag', 12) + a.priority + '</span>' },
        { key: 'appliedAt', label: 'Applied', render: a => CX.fmtDate(a.appliedAt) }] });
    } else {
      body.innerHTML = '<div class="alert info">' + I('info', 16) + '<div><b>How the score is computed</b><span class="desc">Each required skill has a weight (mandatory ×2, optional ×1). A candidate at or above the required level earns the full weight, each level below halves it, a missing skill earns 0.</span></div></div>' +
        '<div class="col gap-12 mt-16">' + ranked.map((r, i) => CX.rankCard(r, i, '#/candidates/' + r.person.id, j.skills)).join('') + '</div>';
    }
    CX.on(el, 'click', '[data-tab]', (e, b) => CX.go('#/jobs/' + j.id + (b.dataset.tab === 'overview' ? '' : '?tab=' + b.dataset.tab)));
    CX.on(el, 'click', '[data-detail]', (e, b) => CX.scoreDetails(CX.find('candidates', b.dataset.detail), j.skills, j.title, '#/candidates/' + b.dataset.detail));
    CX.jobActionHandler(el, () => CX.router.render());
  } });

  /* ---------------- create / edit ---------------- */
  function form(el, j) {
    const isNew = !j;
    j = j || { title: '', department: 'Engineering', location: '', contract: 'Full-time', position: '', experience: '', salary: '', closingAt: CX.addDays(CX.TODAY, 30), description: '', skills: [[1, 3, true]], status: 'Draft' };
    el.innerHTML = CX.pageHeader(isNew ? 'Create job offer' : 'Edit job offer', isNew ? 'Describe the role and the skills it requires — they drive candidate matching.' : esc(j.title), '', [isNew ? '#/jobs' : '#/jobs/' + j.id, isNew ? 'Back to job offers' : 'Back to offer']) +
      '<form id="jf" novalidate class="grid g-main-aside"><div class="stack"><div class="card"><div class="form-section">' + CX.cardHead('Basic information') + '<div class="form-grid">' +
      CX.f.input({ name: 'title', label: 'Job title', value: j.title, required: true, placeholder: 'e.g. Senior .NET Developer', span: 'all', minlength: 3 }) +
      CX.f.select({ name: 'department', label: 'Department', value: j.department, options: DEPTS, required: true }) + CX.f.input({ name: 'position', label: 'Position', value: j.position, required: true, placeholder: 'e.g. Software Engineer' }) +
      CX.f.input({ name: 'location', label: 'Location', value: j.location, required: true, icon: 'map-pin', placeholder: 'e.g. Tunis · Hybrid' }) + CX.f.select({ name: 'contract', label: 'Contract type', value: j.contract, options: CONTRACTS }) +
      CX.f.input({ name: 'experience', label: 'Experience', value: j.experience, placeholder: 'e.g. 5+ years' }) + CX.f.input({ name: 'salary', label: 'Salary range', value: j.salary, placeholder: 'e.g. 3,800 – 4,800 TND' }) +
      CX.f.textarea({ name: 'description', label: 'Description', value: j.description, required: true, rows: 6, minlength: 30, span: 'all', placeholder: 'Responsibilities, team, context…' }) + '</div></div></div>' +
      '<div class="card">' + CX.cardHead('Required skills', 'Mandatory skills weigh ×2 in the match score, optional skills ×1') + '<div id="sk"></div></div></div>' +
      '<div class="stack" style="position:sticky;top:88px"><div class="card"><div class="form-section">' + CX.cardHead('Publication') +
      '<div class="field"><span class="label">Status</span><div class="seg full" id="st">' + ['Draft', 'Published', 'Closed'].map(s => '<button type="button" data-s="' + s + '" class="' + (j.status === s ? 'active' : '') + '">' + s + '</button>').join('') + '</div></div>' +
      CX.f.input({ name: 'closingAt', label: 'Closing date', type: 'date', value: j.closingAt, required: true, min: CX.TODAY }) +
      '<label class="check t-sm"><input type="checkbox" name="notify" checked>Notify matching candidates (score ≥ ' + CX.db.settings.company.matchingThreshold + '%)</label></div></div>' +
      '<div class="card"><div class="t-h4">Live match preview</div><div class="t-cap c-3 mt-4">Top candidates for the current skill set</div><div id="prev" class="mt-16"></div></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="' + (isNew ? '#/jobs' : '#/jobs/' + j.id) + '">Cancel</a><button type="submit" class="btn btn-primary">' + I('check', 16) + (isNew ? 'Create job offer' : 'Save changes') + '</button></div></div></form>';
    const f = CX.$('#jf', el); CX.liveClear(f);
    let status = j.status;
    const ed = CX.skillEditor(CX.$('#sk', el), j.skills);
    const preview = () => { const r = S.rank(ed.get(), CX.db.candidates).slice(0, 3); CX.$('#prev', el).innerHTML = r.length && ed.get().length ? r.map(x => '<div class="list-item">' + CX.person(CX.fullName(x.person), x.person.title, x.person.id) + '<span class="grow"></span>' + CX.badge(x.score + '%', x.score >= 85 ? 'success' : x.score >= 65 ? 'brand' : 'warning', true) + '</div>').join('') : '<p class="t-sm c-3" style="margin:0">Add skills to preview matches.</p>'; };
    preview();
    CX.$('#sk', el).addEventListener('click', () => setTimeout(preview)); CX.$('#sk', el).addEventListener('change', () => setTimeout(preview));
    CX.on(el, 'click', '[data-s]', (e, b) => { status = b.dataset.s; CX.$$('[data-s]', el).forEach(x => x.classList.toggle('active', x === b)); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const okSk = ed.validate(1);
      if (!CX.validate(f) || !okSk) return CX.toast('Please fix the highlighted fields', null, 'danger');
      const v = CX.formData(f);
      const rec = isNew ? { id: CX.nextId(CX.db.jobs), publishedAt: '' } : j;
      Object.assign(rec, { title: v.title, department: v.department, position: v.position, location: v.location, contract: v.contract, experience: v.experience, salary: v.salary, description: v.description, closingAt: v.closingAt, skills: ed.get(), status });
      if (status === 'Published' && !rec.publishedAt) rec.publishedAt = CX.TODAY;
      if (isNew) { CX.db.jobs.unshift(rec); CX.db.activity.unshift({ icon: 'briefcase', tone: 'success', text: 'Job offer “' + rec.title + '” ' + (status === 'Published' ? 'published' : 'created'), sub: 'By ' + CX.me().name + ' · just now' }); }
      CX.save();
      CX.toast(isNew ? 'Job offer created' : 'Changes saved', rec.title + ' · ' + status);
      CX.go('#/jobs/' + rec.id);
    });
  }
  CX.route('/jobs/new', { nav: 'jobs', crumbs: [['Recruitment', '#/jobs'], ['Job Offers', '#/jobs'], ['Create job offer']], render: (el) => form(el, null) });
  CX.route('/jobs/:id/edit', { nav: 'jobs', crumbs: c => { const j = CX.find('jobs', c.params.id); return j ? [['Job Offers', '#/jobs'], [j.title, '#/jobs/' + j.id], ['Edit']] : null; }, render: (el, ctx) => form(el, CX.find('jobs', ctx.params.id)) });
})();
