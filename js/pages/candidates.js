/* Recruitment › Candidates — list/grid, profile (overview, CV, skills, applications, comments), create/edit. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const SOURCES = ['LinkedIn', 'Careers page', 'Referral', 'Headhunter', 'University fair'];

  CX.applyToJob = function (cand, after) {
    const open = CX.db.jobs.filter(j => j.status === 'Published' && !S.appsOfCandidate(cand.id).some(a => a.jobId === j.id));
    if (!open.length) return CX.toast('No open offers available', CX.fullName(cand) + ' already applied to every published offer.', 'info');
    CX.modal({ title: 'Add to job offer', sub: 'Create an application for <b>' + esc(CX.fullName(cand)) + '</b>', icon: 'briefcase',
      body: '<form novalidate class="col gap-16">' + CX.f.select({ name: 'job', label: 'Job offer', required: true, placeholder: 'Select a published offer', options: open.map(j => ({ value: j.id, label: j.title + ' — ' + S.match(j.skills, cand.skills).score + '% match' })) }) +
        CX.f.select({ name: 'priority', label: 'Priority', value: 'Medium', options: ['High', 'Medium', 'Low'] }) + CX.f.select({ name: 'status', label: 'Initial stage', value: 'applied', options: CX.APP_ORDER.slice(0, 3).map(k => ({ value: k, label: CX.APP[k].label })) }) + '</form>',
      actions: [{ label: 'Cancel', close: true }, { label: 'Create application', cls: 'btn-primary', onClick: (close, root) => {
        const f = CX.$('form', root); if (!CX.validate(f)) return;
        const a = { id: CX.nextId(CX.db.applications), candidateId: cand.id, jobId: +f.job.value, status: f.status.value, priority: f.priority.value, appliedAt: CX.TODAY, comments: [], history: [{ status: 'applied', date: CX.TODAY, by: CX.me().name }] };
        if (a.status !== 'applied') a.history.push({ status: a.status, date: CX.TODAY, by: CX.me().name });
        CX.db.applications.push(a); CX.save(); close(); CX.toast('Application created', CX.fullName(cand) + ' → ' + CX.find('jobs', a.jobId).title); after();
      } }] });
  };

  /* ---------------- list ---------------- */
  CX.route('/candidates', { nav: 'candidates', crumbs: [['Recruitment', '#/jobs'], ['Candidates']], render(el) {
    const d = CX.db, view = localStorage.getItem('consultia.candView') || 'table';
    el.innerHTML = CX.pageHeader('Candidates', d.candidates.length + ' candidates in your talent pool.', CX.btn('Export', 'btn-outline', 'id="cx"', 'download') + CX.linkBtn('Add candidate', '#/candidates/new', 'btn-primary', 'user-plus')) +
      CX.toolbar({ placeholder: 'Search name, title, skill…', filters: [{ key: 'skill', label: 'Skill', options: d.skills.map(s => ({ value: s.id, label: s.name })) }, { key: 'source', label: 'Source', options: SOURCES }, { key: 'stage', label: 'Stage', options: CX.APP_ORDER.map(k => ({ value: k, label: CX.APP[k].label })).concat([{ value: 'none', label: 'No application' }]) }],
        right: CX.seg([{ id: 'table', icon: 'list', title: 'Table view' }, { id: 'grid', icon: 'layout-grid', title: 'Grid view' }], view, 'data-view') }) + '<div id="cl"></div>';
    const lastStage = (c) => { const a = S.appsOfCandidate(c.id).sort((x, y) => y.appliedAt.localeCompare(x.appliedAt))[0]; return a ? a.status : 'none'; };
    const filter = (s) => d.candidates.filter(c => (!s.skill || c.skills.some(x => x[0] === +s.skill)) && (!s.source || c.source === s.source) && (!s.stage || (s.stage === 'none' ? lastStage(c) === 'none' : S.appsOfCandidate(c.id).some(a => a.status === s.stage))) &&
      (!s.q || (CX.fullName(c) + ' ' + c.title + ' ' + c.location + ' ' + c.skills.map(x => CX.skillName(x[0])).join(' ')).toLowerCase().includes(s.q)));
    const host = CX.$('#cl', el);
    let table = null;
    const draw = (s) => {
      const rows = filter(s);
      if (view === 'grid') {
        host.innerHTML = rows.length ? '<div class="grid g-auto">' + rows.map(c => { const sc = S.bestScore(c), st = lastStage(c); return '<a class="card clickable" href="#/candidates/' + c.id + '" style="text-decoration:none;color:inherit"><div class="row top between">' + CX.avatar(CX.fullName(c), 'lg', c.id) + (st !== 'none' ? CX.appBadge(st) : CX.badge('Talent pool', 'neutral')) + '</div>' +
          '<div class="t-h3 mt-16">' + esc(CX.fullName(c)) + '</div><div class="t-sm c-2">' + esc(c.title) + '</div><div class="row gap-12 t-cap c-3 mt-8"><span class="row gap-4">' + I('map-pin', 12) + esc(c.location) + '</span><span class="row gap-4">' + I('briefcase', 12) + c.experience + ' yrs</span></div>' +
          '<div class="row wrap gap-6 mt-16">' + c.skills.slice(0, 4).map(x => '<span class="chip">' + esc(CX.skillName(x[0])) + '</span>').join('') + (c.skills.length > 4 ? '<span class="chip">+' + (c.skills.length - 4) + '</span>' : '') + '</div>' +
          '<div class="divider mt-16"></div><div class="row between mt-16"><span class="t-cap c-3">Best match</span>' + (sc != null ? CX.matchBar(sc) : '<span class="t-cap c-3">—</span>') + '</div></a>'; }).join('') + '</div>'
          : '<div class="card">' + CX.empty('users', 'No candidates found', 'Try another search or clear the filters.') + '</div>';
        table = null;
      } else if (!table) {
        table = CX.table(host, { rows, noun: 'candidates', minWidth: 900, pageSize: 10, onRow: id => CX.go('#/candidates/' + id), emptyIcon: 'users', columns: [
          { key: 'last', label: 'Candidate', sortValue: c => CX.fullName(c), render: c => CX.person(CX.fullName(c), c.title, c.id) },
          { key: 'experience', label: 'Exp.', cls: 'num', render: c => c.experience + ' yrs' },
          { key: 'skills', label: 'Top skills', sort: false, render: c => '<div class="row gap-4">' + c.skills.slice(0, 2).map(x => '<span class="chip">' + esc(CX.skillName(x[0])) + '</span>').join('') + (c.skills.length > 2 ? '<span class="chip">+' + (c.skills.length - 2) + '</span>' : '') + '</div>' },
          { key: 'stage', label: 'Stage', sortValue: lastStage, render: c => { const st = lastStage(c); return st === 'none' ? '<span class="t-cap c-3">Talent pool</span>' : CX.appBadge(st); } },
          { key: 'score', label: 'Best match', sortValue: c => S.bestScore(c) || 0, render: c => { const sc = S.bestScore(c); return sc != null ? CX.matchBar(sc) : '<span class="c-3">—</span>'; } },
                    { key: '', label: '', sort: false, cls: 'actions-cell', render: c => CX.menu(CX.moreBtn('Actions for ' + CX.fullName(c)), [{ label: 'View profile', icon: 'eye', href: '#/candidates/' + c.id }, { label: 'Edit', icon: 'edit', href: '#/candidates/' + c.id + '/edit' }, { label: 'Add to job offer', icon: 'briefcase', act: 'apply', id: c.id }, { label: 'Schedule interview', icon: 'calendar', href: '#/interviews/new?candidate=' + c.id }, '-', { label: 'Delete', icon: 'trash', act: 'del', id: c.id, danger: true }]) }] });
      } else table.setRows(rows);
    };
    const st = CX.bindToolbar(el, draw);
    draw(st());
    CX.on(el, 'click', '[data-view]', (e, b) => { localStorage.setItem('consultia.candView', b.dataset.view); CX.router.render(); });
    CX.on(el, 'click', '[data-act]', (e, b) => {
      const c = CX.find('candidates', b.dataset.id);
      if (b.dataset.act === 'apply') CX.applyToJob(c, () => CX.router.render());
      if (b.dataset.act === 'del') CX.deleteCandidate(c);
    });
    CX.$('#cx', el).onclick = () => { const rows = filter(st()); CX.downloadCSV('candidates.csv', ['First name', 'Last name', 'Title', 'Email', 'Location', 'Experience', 'Source', 'Skills'], rows.map(c => [c.first, c.last, c.title, c.email, c.location, c.experience, c.source, c.skills.map(x => CX.skillName(x[0]) + ' (' + CX.LEVELS[x[1]] + ')').join('; ')])); CX.toast('Export ready', rows.length + ' candidates exported.'); };
  } });

  CX.deleteCandidate = (c) => CX.confirm({ title: 'Delete candidate?', danger: true, confirmLabel: 'Delete candidate', text: 'This permanently removes <b>' + esc(CX.fullName(c)) + '</b>, their ' + S.appsOfCandidate(c.id).length + ' application(s) and interviews. This cannot be undone.',
    onConfirm: () => { const d = CX.db; d.candidates = d.candidates.filter(x => x.id !== c.id); d.applications = d.applications.filter(a => a.candidateId !== c.id); d.interviews = d.interviews.filter(i => i.candidateId !== c.id); CX.save(); CX.toast('Candidate deleted', CX.fullName(c), 'info'); CX.go('#/candidates'); } });

  /* ---------------- profile ---------------- */
  CX.route('/candidates/:id', { nav: 'candidates', crumbs: c => { const x = CX.find('candidates', c.params.id); return x ? [['Recruitment', '#/jobs'], ['Candidates', '#/candidates'], [CX.fullName(x)]] : null; }, render(el, ctx) {
    const c = CX.find('candidates', ctx.params.id), tab = ctx.query.tab || 'overview', apps = S.appsOfCandidate(c.id), ivs = S.interviewsOfCandidate(c.id);
    const best = S.bestScore(c);
    el.innerHTML = '<a class="back-link" href="#/candidates">' + I('arrow-left', 16) + 'Back to candidates</a>' +
      '<div class="card p24"><div class="row top between wrap gap-16"><div class="row top gap-16" style="min-width:0">' + CX.avatar(CX.fullName(c), 'xl', c.id) + '<div class="col gap-6" style="min-width:0"><div class="row wrap gap-8"><h1 class="t-h1">' + esc(CX.fullName(c)) + '</h1>' + (apps.length ? CX.appBadge(apps[apps.length - 1].status) : CX.badge('Talent pool', 'neutral')) + '</div>' +
      '<div class="c-2">' + esc(c.title) + ' · ' + c.experience + ' years of experience</div><div class="row wrap gap-16 t-sm c-3"><span class="row gap-4">' + I('map-pin', 14) + esc(c.location) + '</span><a class="row gap-4" href="mailto:' + esc(c.email) + '">' + I('mail', 14) + esc(c.email) + '</a><span class="row gap-4">' + I('phone', 14) + esc(c.phone) + '</span><span class="row gap-4">' + I('link', 14) + 'Source: ' + esc(c.source) + '</span></div></div></div>' +
      '<div class="row wrap gap-8">' + CX.menu(CX.btn('', 'btn-outline', 'data-dd aria-label="More actions"', 'more'), [{ label: 'Edit profile', icon: 'edit', href: '#/candidates/' + c.id + '/edit' }, { label: 'View CV', icon: 'file-text', href: '#/candidates/' + c.id + '?tab=cv' }, '-', { label: 'Delete candidate', icon: 'trash', act: 'del', danger: true }]) +
      CX.linkBtn('Schedule interview', '#/interviews/new?candidate=' + c.id, 'btn-outline', 'calendar') + CX.btn('Add to job offer', 'btn-primary', 'id="apply"', 'briefcase') + '</div></div>' +
      '<div class="grid g-4 mt-24">' + [['Best match', best != null ? best + '%' : '—'], ['Applications', apps.length], ['Interviews', ivs.length], ['Added', CX.fmtDate(c.createdAt)]].map(x => '<div class="stat"><span class="t-cap c-3">' + x[0] + '</span><span class="t-h3 tnum">' + x[1] + '</span></div>').join('') + '</div></div>' +
      CX.tabs([{ id: 'overview', label: 'Overview' }, { id: 'cv', label: 'CV' }, { id: 'skills', label: 'Skills', count: c.skills.length }, { id: 'applications', label: 'Applications', count: apps.length }, { id: 'comments', label: 'Comments', count: c.comments.length }], tab) + '<div id="cb"></div>';
    const body = CX.$('#cb', el);
    if (tab === 'overview') {
      body.innerHTML = '<div class="grid g-main-aside"><div class="stack"><div class="card">' + CX.cardHead('Summary') + '<p class="c-2" style="margin:0">' + esc(c.summary) + '</p></div>' +
        '<div class="card">' + CX.cardHead('Experience') + '<div class="timeline">' + c.jobs.map(j => '<div class="tl-item"><span class="ib ib-28 tone-brand">' + I('briefcase', 14) + '</span><div><div class="fw-500">' + esc(j.role) + ' · ' + esc(j.company) + '</div><div class="t-cap c-3">' + esc(j.from) + ' – ' + esc(j.to) + '</div><div class="t-sm c-2 mt-4">' + esc(j.desc) + '</div></div></div>').join('') + '</div></div>' +
        '<div class="card">' + CX.cardHead('Education') + c.education.map(e => '<div class="list-item"><span class="ib ib-36 tone-accent">' + I('graduation', 16) + '</span><div class="cell-title"><b>' + esc(e.degree) + '</b><span>' + esc(e.school) + ' · ' + esc(e.year) + '</span></div></div>').join('') + '</div></div>' +
        '<div class="stack"><div class="card">' + CX.cardHead('Skills', null, '<a class="t-sm fw-500" href="#/candidates/' + c.id + '?tab=skills">Manage</a>') + '<div class="row wrap gap-6">' + c.skills.map(s => CX.skillTag(s[0], s[1])).join('') + '</div></div>' +
        '<div class="card">' + CX.cardHead('Match with open offers') + CX.db.jobs.filter(j => j.status === 'Published').map(j => ({ j, r: S.match(j.skills, c.skills) })).sort((a, b) => b.r.score - a.r.score).slice(0, 4).map(x => '<div class="list-item"><div class="cell-title grow"><a href="#/jobs/' + x.j.id + '"><b class="truncate">' + esc(x.j.title) + '</b></a><span>' + x.r.missing.length + ' missing skill(s)</span></div>' + CX.badge(x.r.score + '%', x.r.score >= 85 ? 'success' : x.r.score >= 65 ? 'brand' : 'warning', true) + '</div>').join('') + '</div>' +
        '<div class="card">' + CX.cardHead('Interviews', null, '<a class="t-sm fw-500" href="#/interviews/new?candidate=' + c.id + '">Schedule</a>') + (ivs.length ? ivs.map(i => '<a class="list-item" style="color:inherit;text-decoration:none" href="#/interviews/' + i.id + '"><span class="ib ib-36 tone-' + (i.status === 'Completed' ? 'success' : i.status === 'Cancelled' ? 'danger' : 'brand') + '">' + I(i.type === 'Video' ? 'video' : i.type === 'Phone' ? 'phone' : 'users', 16) + '</span><div class="cell-title grow"><b>' + esc(i.stage) + ' interview</b><span>' + CX.fmtDate(i.date) + ' · ' + i.start + '</span></div>' + CX.badge(i.status) + '</a>').join('') : '<p class="t-sm c-3" style="margin:0">No interviews yet.</p>') + '</div></div></div>';
    } else if (tab === 'cv') {
      body.innerHTML = '<div class="grid g-main-aside"><div class="cv" id="cv-doc"><div class="row between top wrap"><div><h1>' + esc(CX.fullName(c)) + '</h1><p class="muted">' + esc(c.title) + '</p></div><p class="muted" style="text-align:right">' + esc(c.email) + '<br>' + esc(c.phone) + '<br>' + esc(c.location) + '</p></div>' +
        '<h2>Profile</h2><p>' + esc(c.summary) + '</p><h2>Experience</h2>' + c.jobs.map(j => '<p><b>' + esc(j.role) + '</b> — ' + esc(j.company) + ' <span class="muted">(' + esc(j.from) + ' – ' + esc(j.to) + ')</span><br>' + esc(j.desc) + '</p>').join('') +
        '<h2>Education</h2>' + c.education.map(e => '<p><b>' + esc(e.degree) + '</b><br><span class="muted">' + esc(e.school) + ', ' + esc(e.year) + '</span></p>').join('') +
        '<h2>Skills</h2><p>' + c.skills.map(s => esc(CX.skillName(s[0])) + ' <span class="muted">(' + CX.LEVELS[s[1]] + ')</span>').join(' · ') + '</p></div>' +
        '<div class="stack"><div class="card">' + CX.cardHead('Document') + '<div class="list-item"><span class="ib ib-36 tone-danger">' + I('file-text', 16) + '</span><div class="cell-title grow"><b class="truncate">' + esc(c.cvFile) + '</b><span>PDF · uploaded ' + CX.fmtDate(c.createdAt) + '</span></div></div>' +
        '<div class="col gap-8 mt-16"><button type="button" class="btn btn-outline btn-block" id="print-cv">' + I('printer', 16) + 'Print / save as PDF</button><button type="button" class="btn btn-outline btn-block" id="replace-cv">' + I('upload', 16) + 'Replace CV</button><input type="file" id="cv-file" accept=".pdf,.doc,.docx" hidden></div></div>' +
        '<div class="alert info">' + I('info', 16) + '<div>The preview is generated from the parsed profile. In production the original file is streamed from storage.</div></div></div></div>';
      CX.$('#print-cv', el).onclick = () => { document.body.classList.add('print-cv'); window.print(); setTimeout(() => document.body.classList.remove('print-cv'), 300); };
      CX.$('#replace-cv', el).onclick = () => CX.$('#cv-file', el).click();
      CX.$('#cv-file', el).onchange = (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 5 * 1024 * 1024) return CX.toast('File too large', 'Maximum size is 5 MB.', 'danger'); c.cvFile = f.name; CX.save(); CX.toast('CV replaced', f.name); CX.router.render(); };
    } else if (tab === 'skills') {
      body.innerHTML = '<div class="grid g-main-aside"><div class="card">' + CX.cardHead('Skill management', 'Proficiency levels feed the matching engine') + '<div id="ske"></div><div class="form-actions mt-16"><button type="button" class="btn btn-primary" id="save-sk">' + I('check', 16) + 'Save skills</button></div></div>' +
        '<div class="card">' + CX.cardHead('Proficiency scale') + [1, 2, 3, 4].map(l => '<div class="list-item">' + CX.prof(l) + '<div class="cell-title"><b>' + CX.LEVELS[l] + '</b><span>' + ['Basic knowledge, needs guidance', 'Works autonomously on common tasks', 'Handles complex tasks, reviews others', 'Reference expert, defines standards'][l - 1] + '</span></div></div>').join('') + '</div></div>';
      const ed = CX.skillEditor(CX.$('#ske', el), c.skills, { requirement: false });
      CX.$('#save-sk', el).onclick = () => { if (!ed.validate(1)) return; c.skills = ed.get(); CX.save(); CX.toast('Skills updated', CX.plural(c.skills.length, 'skill') + ' saved for ' + CX.fullName(c) + '.'); };
    } else if (tab === 'applications') {
      body.innerHTML = apps.length ? '<div class="col gap-16">' + apps.map(a => { const j = CX.find('jobs', a.jobId), r = S.match(j.skills, c.skills); return '<div class="card"><div class="row between wrap gap-12"><div class="cell-title"><a href="#/jobs/' + j.id + '"><b>' + esc(j.title) + '</b></a><span>Applied ' + CX.fmtDate(a.appliedAt) + ' · ' + a.priority + ' priority</span></div>' +
        '<div class="row gap-12">' + CX.matchBar(r.score) + '<select class="select" data-app="' + a.id + '" aria-label="Application status" style="width:170px">' + CX.APP_ORDER.map(k => '<option value="' + k + '"' + (k === a.status ? ' selected' : '') + '>' + CX.APP[k].label + '</option>').join('') + '</select></div></div>' +
        '<div class="divider mt-16"></div><div class="t-overline c-3 mt-16">Application history</div><div class="timeline mt-8">' + a.history.slice().reverse().map(h => '<div class="tl-item"><span class="ib ib-28 tone-' + (CX.APP[h.status].tone === 'neutral' ? 'neutral' : CX.APP[h.status].tone) + '">' + I(h.status === 'rejected' ? 'x' : h.status === 'accepted' ? 'check' : 'arrow-right', 14) + '</span><div><div class="t-sm fw-500">' + CX.APP[h.status].label + '</div><div class="t-cap c-3">' + CX.fmtDate(h.date) + ' · ' + esc(h.by) + '</div></div></div>').join('') + '</div></div>'; }).join('') + '</div>'
        : '<div class="card">' + CX.empty('file-text', 'No applications yet', 'Add this candidate to a published job offer to start the process.', '<button type="button" class="btn btn-primary" data-apply2>' + I('briefcase', 16) + 'Add to job offer</button>') + '</div>';
      CX.$$('[data-app]', el).forEach(s => s.onchange = () => { const a = CX.find('applications', s.dataset.app); const go = () => { S.setAppStatus(a, s.value); CX.toast('Status updated', CX.fullName(c) + ' → ' + CX.APP[s.value].label); CX.router.render(); };
        if (s.value === 'rejected') CX.confirm({ title: 'Reject application?', danger: true, confirmLabel: 'Reject', text: 'The candidate will be notified by email.', onConfirm: go }); else go(); s.value = a.status; });
      const a2 = CX.$('[data-apply2]', el); if (a2) a2.onclick = () => CX.applyToJob(c, () => CX.router.render());
    } else {
      body.innerHTML = '<div class="card" style="max-width:760px"><div id="cm"></div></div>';
      CX.comments(CX.$('#cm', el), c.comments);
    }
    CX.on(el, 'click', '[data-tab]', (e, b) => CX.go('#/candidates/' + c.id + (b.dataset.tab === 'overview' ? '' : '?tab=' + b.dataset.tab)));
    CX.$('#apply', el).onclick = () => CX.applyToJob(c, () => CX.router.render());
    CX.on(el, 'click', '[data-act="del"]', () => CX.deleteCandidate(c));
  } });

  /* ---------------- create / edit ---------------- */
  function form(el, c) {
    const isNew = !c;
    c = c || { first: '', last: '', email: '', phone: '', location: '', title: '', experience: '', source: 'LinkedIn', summary: '', skills: [], education: [{ degree: '', school: '', year: '' }], jobs: [], cvFile: '' };
    el.innerHTML = CX.pageHeader(isNew ? 'Add candidate' : 'Edit candidate', isNew ? 'Create a profile manually or from an uploaded CV.' : esc(CX.fullName(c)), '', [isNew ? '#/candidates' : '#/candidates/' + c.id, isNew ? 'Back to candidates' : 'Back to profile']) +
      '<form id="cf" novalidate class="grid g-main-aside"><div class="stack">' +
      '<div class="card"><div class="form-section">' + CX.cardHead('CV upload') + '<label class="dropzone" for="cv-in"><span class="ib ib-36 tone-brand">' + I('upload', 18) + '</span><div class="grow"><div class="fw-500" id="cv-name">' + (c.cvFile ? esc(c.cvFile) : 'Drop a CV here or click to browse') + '</div><div class="t-cap c-3">PDF or Word, max 5 MB</div></div></label><input type="file" id="cv-in" accept=".pdf,.doc,.docx" hidden></div></div>' +
      '<div class="card"><div class="form-section">' + CX.cardHead('Personal information') + '<div class="form-grid">' +
      CX.f.input({ name: 'first', label: 'First name', value: c.first, required: true, autocomplete: 'given-name' }) + CX.f.input({ name: 'last', label: 'Last name', value: c.last, required: true, autocomplete: 'family-name' }) +
      CX.f.input({ name: 'email', label: 'Email', type: 'email', value: c.email, required: true, icon: 'mail' }) + CX.f.input({ name: 'phone', label: 'Phone', type: 'tel', value: c.phone, icon: 'phone', placeholder: '+216 …' }) +
      CX.f.input({ name: 'location', label: 'Location', value: c.location, required: true, icon: 'map-pin' }) + CX.f.select({ name: 'source', label: 'Source', value: c.source, options: SOURCES }) + '</div></div></div>' +
      '<div class="card"><div class="form-section">' + CX.cardHead('Professional profile') + '<div class="form-grid">' +
      CX.f.input({ name: 'title', label: 'Current title', value: c.title, required: true }) + CX.f.input({ name: 'experience', label: 'Years of experience', type: 'number', value: c.experience, required: true, min: 0, max: 50 }) +
      CX.f.textarea({ name: 'summary', label: 'Summary', value: c.summary, rows: 3, span: 'all' }) +
      CX.f.input({ name: 'degree', label: 'Highest degree', value: c.education[0].degree }) + CX.f.input({ name: 'school', label: 'School', value: c.education[0].school }) + '</div></div></div>' +
      '<div class="card">' + CX.cardHead('Skills & proficiency') + '<div id="sk"></div></div></div>' +
      '<div class="stack" style="position:sticky;top:88px"><div class="card"><div class="t-h4">Profile completeness</div><div class="mt-16" id="comp"></div></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="' + (isNew ? '#/candidates' : '#/candidates/' + c.id) + '">Cancel</a><button type="submit" class="btn btn-primary">' + I('check', 16) + (isNew ? 'Create candidate' : 'Save changes') + '</button></div></div></form>';
    const f = CX.$('#cf', el); CX.liveClear(f);
    const ed = CX.skillEditor(CX.$('#sk', el), c.skills, { requirement: false });
    let cvFile = c.cvFile;
    const comp = () => { const v = CX.formData(f); const parts = [v.first && v.last, v.email, v.location, v.title, v.experience, v.summary, ed.get().length >= 3, cvFile]; const p = Math.round(parts.filter(Boolean).length / parts.length * 100); CX.$('#comp', el).innerHTML = '<div class="row gap-12">' + CX.progress(p, p === 100 ? 'var(--status-success)' : null) + '<b class="tnum">' + p + '%</b></div><div class="t-cap c-3 mt-8">' + (p === 100 ? 'Profile complete — ready for matching.' : 'Add a summary, CV and at least 3 skills for better matches.') + '</div>'; };
    comp(); f.addEventListener('input', comp); CX.$('#sk', el).addEventListener('click', () => setTimeout(comp));
    CX.$('#cv-in', el).onchange = (e) => { const file = e.target.files[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) return CX.toast('File too large', 'Maximum size is 5 MB.', 'danger'); cvFile = file.name; CX.$('#cv-name', el).textContent = file.name; comp(); };
    f.addEventListener('submit', e => {
      e.preventDefault();
      const ok = CX.validate(f, fail => { const em = f.email.value.trim().toLowerCase(); if (em && CX.db.candidates.some(x => x.email.toLowerCase() === em && x !== c)) fail(f.email, 'A candidate with this email already exists.'); });
      if (!ok | !ed.validate(1)) return CX.toast('Please fix the highlighted fields', null, 'danger');
      const v = CX.formData(f);
      const rec = isNew ? { id: CX.nextId(CX.db.candidates), createdAt: CX.TODAY, comments: [], status: 'Active', jobs: [{ role: v.title, company: '—', from: '', to: 'Present', desc: '' }] } : c;
      Object.assign(rec, { first: v.first, last: v.last, email: v.email, phone: v.phone, location: v.location, source: v.source, title: v.title, experience: +v.experience, summary: v.summary || v.title + ' with ' + v.experience + ' years of experience.', education: [{ degree: v.degree || '—', school: v.school || '—', year: '' }], skills: ed.get(), cvFile: cvFile || 'CV_' + v.first + '_' + v.last + '.pdf' });
      if (isNew) { CX.db.candidates.unshift(rec); CX.db.activity.unshift({ icon: 'user-plus', tone: 'accent', text: 'New candidate ' + CX.fullName(rec), sub: rec.title + ' · just now' }); }
      CX.save(); CX.toast(isNew ? 'Candidate created' : 'Profile saved', CX.fullName(rec)); CX.go('#/candidates/' + rec.id);
    });
  }
  CX.route('/candidates/new', { nav: 'candidates', crumbs: [['Recruitment', '#/jobs'], ['Candidates', '#/candidates'], ['Add candidate']], render: el => form(el, null) });
  CX.route('/candidates/:id/edit', { nav: 'candidates', crumbs: c => { const x = CX.find('candidates', c.params.id); return x ? [['Candidates', '#/candidates'], [CX.fullName(x), '#/candidates/' + x.id], ['Edit']] : null; }, render: (el, ctx) => form(el, CX.find('candidates', ctx.params.id)) });
})();
