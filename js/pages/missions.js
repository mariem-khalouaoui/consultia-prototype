/* Clients & Projects › Missions — dashboard + table, details (team, requirements, status tracking, staffing suggestions), create/edit. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const STATUSES = ['Planned', 'Active', 'Completed'];

  function setStatus(m, to, after) {
    if (to === m.status) return;
    const go = () => { m.status = to; CX.db.activity.unshift({ icon: 'folder', tone: to === 'Active' ? 'success' : 'info', text: 'Mission “' + m.title + '” is now ' + to, sub: 'By ' + CX.me().name + ' · just now' }); CX.save(); CX.toast('Mission ' + to.toLowerCase(), m.title); after(); };
    if (to === 'Completed') CX.confirm({ title: 'Complete this mission?', icon: 'check-circle', confirmLabel: 'Mark completed', text: 'Consultants will no longer be assignable to <b>' + esc(m.title) + '</b>. You can then request a client review.', onConfirm: () => { go(); CX.confirm({ title: 'Request a client review?', icon: 'star', confirmLabel: 'Add review', text: 'Capture the client’s satisfaction while the mission is fresh.', onConfirm: () => CX.go('#/reviews/new?mission=' + m.id) }); } });
    else if (to === 'Active' && S.team(m.id).length === 0) CX.confirm({ title: 'Start without a team?', icon: 'alert', confirmLabel: 'Start anyway', text: 'No consultant is assigned to this mission yet.', onConfirm: go });
    else go();
  }

  CX.route('/missions', { nav: 'missions', crumbs: [['Clients & Projects', '#/clients'], ['Missions']], render(el, ctx) {
    const d = CX.db, tab = ctx.query.status || 'all';
    const cnt = (s) => d.missions.filter(m => s === 'all' || m.status === s).length;
    const open = d.missions.filter(m => m.status !== 'Completed');
    const understaffed = open.filter(m => S.team(m.id).length < m.consultantsRequired);
    el.innerHTML = CX.pageHeader('Missions', 'Plan, staff and track client missions.', CX.btn('Export', 'btn-outline', 'id="mx"', 'download') + CX.linkBtn('Create mission', '#/missions/new', 'btn-primary', 'plus')) +
      '<div class="grid g-4">' + CX.kpi('Planned', cnt('Planned'), 'calendar', null, 'Starting soon', 'info') + CX.kpi('Active', cnt('Active'), 'activity', '+2', 'vs last month', 'success') + CX.kpi('Completed', cnt('Completed'), 'check-circle', null, 'This year') +
      CX.kpi('Understaffed', understaffed.length, 'alert', null, 'Open missions lacking consultants', 'warning') + '</div>' +
      '<div class="grid g-2-1"><div class="card">' + CX.cardHead('Timeline', 'Open missions · ' + CX.fmtDate(CX.TODAY) + ' marked in red') + '<div id="tl"></div></div>' +
      '<div class="card">' + CX.cardHead('Needs staffing', CX.plural(understaffed.length, 'mission')) + (understaffed.length ? understaffed.map(m => { const t = S.team(m.id).length; return '<a class="list-item" style="color:inherit;text-decoration:none" href="#/missions/' + m.id + '?tab=team"><div class="cell-title grow"><b class="truncate">' + esc(m.title) + '</b><span>' + esc(CX.find('clients', m.clientId).name) + ' · starts ' + CX.fmtDate(m.start, true) + '</span></div><span class="chip danger">' + (m.consultantsRequired - t) + ' missing</span></a>'; }).join('') : '<p class="t-sm c-3" style="margin:0">All open missions are fully staffed.</p>') + '</div></div>' +
      '<div class="col gap-16">' + CX.tabs([{ id: 'all', label: 'All', count: cnt('all') }].concat(STATUSES.map(s => ({ id: s, label: s, count: cnt(s) }))), tab) +
      CX.toolbar({ placeholder: 'Search missions or clients…', filters: [{ key: 'client', label: 'Client', options: d.clients.map(c => ({ value: c.id, label: c.name })) }] }) + '<div id="mt"></div></div>';
    // timeline (gantt-like)
    const from = open.reduce((a, m) => m.start < a ? m.start : a, CX.TODAY), to = open.reduce((a, m) => m.end > a ? m.end : a, CX.TODAY), span = CX.daysBetween(from, to) || 1;
    const pct = (s) => CX.daysBetween(from, s) / span * 100;
    CX.$('#tl', el).innerHTML = '<div class="col gap-8" style="position:relative">' + open.map(m => '<div class="row gap-12"><a class="t-sm fw-500 truncate" style="width:170px;flex:none;color:var(--text-primary)" href="#/missions/' + m.id + '" title="' + esc(m.title) + '">' + esc(m.title) + '</a><div class="grow" style="position:relative;height:26px;background:var(--bg-subtle);border-radius:6px">' +
      '<a href="#/missions/' + m.id + '" class="mx-bar ' + (m.status === 'Active' ? 'mx-assigned' : 'mx-planned') + '" style="left:' + pct(m.start) + '%;width:' + Math.max(2, pct(m.end) - pct(m.start)) + '%;top:3px;bottom:3px;text-decoration:none"' + ' data-tip-c="' + esc(m.title + ' · ' + CX.fmtRange(m.start, m.end)) + '">' + CX.fmtDate(m.start, true) + '</a></div></div>').join('') +
      '<div style="position:absolute;top:0;bottom:0;left:calc(182px + (100% - 182px) * ' + pct(CX.TODAY) / 100 + ');width:2px;background:var(--status-danger);border-radius:2px" title="Today"></div></div>' +
      '<div class="row between t-cap c-3 mt-8" style="padding-left:182px"><span>' + CX.fmtDate(from, true) + '</span><span>' + CX.fmtDate(to, true) + '</span></div>';
    const filter = (s) => d.missions.filter(m => (tab === 'all' || m.status === tab) && (!s.client || m.clientId === +s.client) && (!s.q || (m.title + ' ' + CX.find('clients', m.clientId).name).toLowerCase().includes(s.q)));
    const t = CX.table(CX.$('#mt', el), { rows: filter({}), noun: 'missions', minWidth: 880, onRow: id => CX.go('#/missions/' + id), emptyIcon: 'folder', columns: [
      { key: 'title', label: 'Mission', render: m => '<div class="cell-title" style="min-width:200px"><b>' + esc(m.title) + '</b><span>' + esc(CX.find('clients', m.clientId).name) + '</span></div>' },
      { key: 'status', label: 'Status', sortValue: m => STATUSES.indexOf(m.status), render: m => CX.badge(m.status) },
      { key: 'start', label: 'Period', render: m => '<span class="nowrap">' + CX.fmtDate(m.start, true) + ' – ' + CX.fmtDate(m.end) + '</span>' },
      { key: 'progress', label: 'Progress', sortValue: S.missionProgress, render: m => '<div class="row gap-8" style="min-width:120px">' + CX.progress(S.missionProgress(m), m.status === 'Completed' ? 'var(--status-neutral)' : null) + '<span class="t-cap">' + S.missionProgress(m) + '%</span></div>' },
      { key: 'team', label: 'Team', sortValue: m => S.team(m.id).length / m.consultantsRequired, render: m => { const tm = S.team(m.id); return '<div class="row gap-8">' + (tm.length ? CX.avatarStack(tm.map(x => CX.fullName(x.consultant))) : '') + '<span class="t-cap nowrap ' + (tm.length < m.consultantsRequired && m.status !== 'Completed' ? 'c-warning' : '') + '">' + tm.length + '/' + m.consultantsRequired + '</span></div>'; } },
      { key: '', label: '', sort: false, cls: 'actions-cell', render: m => CX.menu(CX.moreBtn('Actions for ' + m.title), [{ label: 'View details', icon: 'eye', href: '#/missions/' + m.id }, { label: 'Edit', icon: 'edit', href: '#/missions/' + m.id + '/edit' }, { label: 'Assign consultant', icon: 'link', href: '#/assignments/new?mission=' + m.id }, { label: 'Find consultants', icon: 'sparkles', href: '#/matching/results?type=mission&id=' + m.id + '&pool=consultants' }, '-', { label: 'Delete', icon: 'trash', act: 'del', id: m.id, danger: true }]) }] });
    const st = CX.bindToolbar(el, s => t.setRows(filter(s)));
    CX.on(el, 'click', '[data-tab]', (e, b) => CX.go('#/missions' + (b.dataset.tab === 'all' ? '' : '?status=' + b.dataset.tab)));
    CX.on(el, 'click', '[data-act="del"]', (e, b) => CX.deleteMission(CX.find('missions', b.dataset.id)));
    CX.$('#mx', el).onclick = () => { const rows = filter(st()); CX.downloadCSV('missions.csv', ['Title', 'Client', 'Status', 'Start', 'End', 'Consultants required', 'Assigned', 'Budget'], rows.map(m => [m.title, CX.find('clients', m.clientId).name, m.status, m.start, m.end, m.consultantsRequired, S.team(m.id).length, m.budget])); CX.toast('Export ready', rows.length + ' missions exported.'); };
  } });

  CX.deleteMission = (m) => CX.confirm({ title: 'Delete ' + m.title + '?', danger: true, confirmLabel: 'Delete mission', text: 'This removes the mission, its ' + S.team(m.id).length + ' assignment(s) and its reviews. This cannot be undone.',
    onConfirm: () => { const d = CX.db; d.missions = d.missions.filter(x => x.id !== m.id); d.assignments = d.assignments.filter(a => a.missionId !== m.id); d.reviews = d.reviews.filter(r => r.missionId !== m.id); CX.save(); CX.toast('Mission deleted', m.title, 'info'); CX.go('#/missions'); } });

  CX.route('/missions/:id', { nav: 'missions', crumbs: c => { const m = CX.find('missions', c.params.id); return m ? [['Clients & Projects', '#/clients'], ['Missions', '#/missions'], [m.title]] : null; }, render(el, ctx) {
    const m = CX.find('missions', ctx.params.id), cl = CX.find('clients', m.clientId), team = S.team(m.id), tab = ctx.query.tab || 'overview';
    const suggestions = S.rank(m.skills, CX.db.consultants).filter(r => !team.some(t => t.consultantId === r.person.id)).slice(0, 5);
    const idx = STATUSES.indexOf(m.status);
    el.innerHTML = CX.pageHeader(m.title, '<span class="row wrap gap-8">' + CX.badge(m.status) + '<a class="row gap-4 t-sm" href="#/clients/' + cl.id + '">' + I('building', 14) + esc(cl.name) + '</a><span class="row gap-4 t-sm">' + I('calendar', 14) + CX.fmtRange(m.start, m.end) + '</span></span>',
      CX.menu(CX.btn('', 'btn-outline', 'data-dd aria-label="More actions"', 'more'), [{ label: 'Find consultants', icon: 'sparkles', href: '#/matching/results?type=mission&id=' + m.id + '&pool=consultants' }, { label: 'Add client review', icon: 'star', href: '#/reviews/new?mission=' + m.id }, '-', { label: 'Delete mission', icon: 'trash', act: 'del', danger: true }]) +
      CX.linkBtn('Edit', '#/missions/' + m.id + '/edit', 'btn-outline', 'edit') + (m.status !== 'Completed' ? CX.linkBtn('Assign consultant', '#/assignments/new?mission=' + m.id, 'btn-primary', 'link') : ''), ['#/missions', 'Back to missions']) +
      '<div class="card"><div class="row between wrap gap-16"><div class="row gap-8 grow" style="max-width:640px">' + STATUSES.map((s, i) => '<div class="row gap-8 grow"><span class="ib ib-28 ' + (i < idx ? 'tone-success' : i === idx ? 'tone-brand' : 'tone-neutral') + '">' + (i < idx ? I('check', 14) : '<b class="t-cap">' + (i + 1) + '</b>') + '</span><span class="t-sm step-lbl ' + (i === idx ? 'fw-600 cur' : 'c-3') + '">' + s + '</span>' + (i < 2 ? '<span class="grow" style="height:2px;background:' + (i < idx ? 'var(--status-success)' : 'var(--border-default)') + ';min-width:16px"></span>' : '') + '</div>').join('') + '</div>' +
      '<div class="row gap-8">' + (idx < 2 ? '<button type="button" class="btn btn-' + (idx === 0 ? 'brand' : 'primary') + ' btn-sm" data-status="' + STATUSES[idx + 1] + '">' + I(idx === 0 ? 'zap' : 'check-circle', 14) + (idx === 0 ? 'Start mission' : 'Mark completed') + '</button>' : '') +
      CX.menu('<button type="button" class="btn btn-outline btn-sm" data-dd>Change status' + I('chevron-down', 14) + '</button>', STATUSES.filter(s => s !== m.status).map(s => ({ label: 'Set to ' + s, icon: 'arrow-right', act: 'status-' + s }))) + '</div></div>' +
      '<div class="row gap-12 mt-16"><span class="t-cap c-3 nowrap">Timeline ' + S.missionProgress(m) + '%</span>' + CX.progress(S.missionProgress(m), m.status === 'Completed' ? 'var(--status-success)' : null) + '<span class="t-cap c-3 nowrap">' + (m.status === 'Completed' ? 'Finished' : CX.daysBetween(CX.TODAY, m.end) > 0 ? CX.daysBetween(CX.TODAY, m.end) + ' days left' : 'Ended') + '</span></div></div>' +
      CX.tabs([{ id: 'overview', label: 'Overview' }, { id: 'team', label: 'Team', count: team.length + '/' + m.consultantsRequired }, { id: 'suggestions', label: 'Staffing suggestions' }], tab) + '<div id="md"></div>';
    const body = CX.$('#md', el);
    if (tab === 'overview') {
      body.innerHTML = '<div class="grid g-main-aside"><div class="stack"><div class="card">' + CX.cardHead('Description') + '<p class="c-2" style="margin:0">' + esc(m.description) + '</p></div>' +
        '<div class="card">' + CX.cardHead('Skill requirements', 'Used to rank consultants for this mission') + CX.skillList(m.skills, true) + '</div></div>' +
        '<div class="stack"><div class="card">' + CX.cardHead('Details') + '<div class="col gap-12">' + CX.kv('Client', '<a href="#/clients/' + cl.id + '">' + esc(cl.name) + '</a>') + CX.kv('Start date', CX.fmtDate(m.start)) + CX.kv('End date', CX.fmtDate(m.end)) + CX.kv('Duration', Math.round(CX.daysBetween(m.start, m.end) / 7) + ' weeks') +
        CX.kv('Consultants required', m.consultantsRequired) + CX.kv('Budget', esc(m.budget || '—')) + CX.kv('Mission manager', esc(m.manager)) + '</div></div>' +
        '<div class="card">' + CX.cardHead('Team', team.length + ' of ' + m.consultantsRequired, '<a class="t-sm fw-500" href="#/missions/' + m.id + '?tab=team">Manage</a>') + (team.length ? team.map(a => '<div class="list-item">' + CX.person(CX.fullName(a.consultant), a.role, a.consultant.id, 'sm', '#/consultants/' + a.consultant.id) + '</div>').join('') : '<p class="t-sm c-3" style="margin:0">No consultant assigned yet.</p>') + '</div></div></div>';
    } else if (tab === 'team') {
      body.innerHTML = '<div id="mtm"></div>';
      CX.table(CX.$('#mtm', body), { rows: team, noun: 'assignments', minWidth: 760, onRow: id => CX.go('#/assignments/' + id), emptyIcon: 'users', emptyTitle: 'No team yet', emptyText: 'Assign consultants or check the staffing suggestions.', columns: [
        { key: 'name', label: 'Consultant', sortValue: a => CX.fullName(a.consultant), render: a => CX.person(CX.fullName(a.consultant), a.consultant.title, a.consultant.id) },
        { key: 'role', label: 'Role on mission' },
        { key: 'start', label: 'Period', render: a => '<span class="nowrap">' + CX.fmtDate(a.start, true) + ' – ' + CX.fmtDate(a.end, true) + '</span>' },
        { key: 'allocation', label: 'Allocation', render: a => a.allocation + '%' },
        { key: 'score', label: 'Skill match', sortValue: a => S.match(m.skills, a.consultant.skills).score, render: a => CX.matchBar(S.match(m.skills, a.consultant.skills).score) },
        { key: '', label: '', sort: false, cls: 'actions-cell', render: a => CX.menu(CX.moreBtn(), [{ label: 'Assignment details', icon: 'eye', href: '#/assignments/' + a.id }, { label: 'Consultant profile', icon: 'user', href: '#/consultants/' + a.consultantId }, '-', { label: 'Remove from mission', icon: 'trash', act: 'unassign', id: a.id, danger: true }]) }] });
      if (m.status !== 'Completed') body.insertAdjacentHTML('beforeend', '<div class="row end mt-16"><a class="btn btn-primary" href="#/assignments/new?mission=' + m.id + '">' + I('link', 16) + 'Assign consultant</a></div>');
    } else {
      body.innerHTML = '<div class="alert info">' + I('info', 16) + '<div>Consultants ranked by skill match for this mission’s requirements. Availability is checked over the mission period when you assign.</div></div><div class="col gap-12 mt-16">' +
        (suggestions.length ? suggestions.map((r, i) => { const conflict = S.checkAssignment({ consultantId: r.person.id, missionId: m.id, start: CX.TODAY > m.start ? CX.TODAY : m.start, end: m.end, allocation: 100 }).some(x => x.level === 'error');
          return CX.rankCard(r, i, '#/consultants/' + r.person.id, m.skills, { extra: CX.badge(S.status(r.person)) + (conflict ? ' <span class="chip danger">Conflicts with period</span>' : ' <span class="chip success">Free for the period</span>'),
            action: m.status !== 'Completed' ? '<a class="btn btn-sm ' + (conflict ? 'btn-outline' : 'btn-primary') + '" href="#/assignments/new?mission=' + m.id + '&consultant=' + r.person.id + '">Assign</a>' : '' }); }).join('') : CX.empty('users', 'Everyone is already on the team', '')) + '</div>';
    }
    CX.on(el, 'click', '[data-tab]', (e, b) => CX.go('#/missions/' + m.id + (b.dataset.tab === 'overview' ? '' : '?tab=' + b.dataset.tab)));
    CX.on(el, 'click', '[data-status]', (e, b) => setStatus(m, b.dataset.status, () => CX.router.render()));
    CX.on(el, 'click', '[data-act]', (e, b) => {
      const a = b.dataset.act;
      if (a.startsWith('status-')) setStatus(m, a.slice(7), () => CX.router.render());
      else if (a === 'del') CX.deleteMission(m);
      else if (a === 'unassign') CX.removeAssignment(CX.find('assignments', b.dataset.id), () => CX.router.render());
    });
    CX.on(el, 'click', '[data-detail]', (e, b) => CX.scoreDetails(CX.find('consultants', b.dataset.detail), m.skills, m.title, '#/consultants/' + b.dataset.detail));
  } });

  function form(el, m, q) {
    const isNew = !m;
    m = m || { title: '', clientId: +(q.client || 0) || '', start: CX.addDays(CX.TODAY, 21), end: CX.addDays(CX.TODAY, 180), status: 'Planned', consultantsRequired: 2, skills: [], description: '', budget: '', manager: CX.me().name };
    el.innerHTML = CX.pageHeader(isNew ? 'Create mission' : 'Edit mission', isNew ? 'Define the client need, period and required skills.' : esc(m.title), '', [isNew ? '#/missions' : '#/missions/' + m.id, isNew ? 'Back to missions' : 'Back to mission']) +
      '<form id="mf" novalidate class="grid g-main-aside"><div class="stack"><div class="card"><div class="form-section">' + CX.cardHead('Mission') + '<div class="form-grid">' +
      CX.f.input({ name: 'title', label: 'Mission title', value: m.title, required: true, span: 'all', minlength: 3 }) +
      CX.f.select({ name: 'clientId', label: 'Client', value: m.clientId, required: true, placeholder: 'Select a client', options: CX.db.clients.filter(c => c.status !== 'Inactive' || c.id === m.clientId).map(c => ({ value: c.id, label: c.name })) }) +
      CX.f.input({ name: 'manager', label: 'Mission manager', value: m.manager, required: true }) +
      CX.f.input({ name: 'start', label: 'Start date', type: 'date', value: m.start, required: true }) + CX.f.input({ name: 'end', label: 'End date', type: 'date', value: m.end, required: true, attrs: ' data-after="start"' }) +
      CX.f.input({ name: 'consultantsRequired', label: 'Consultants required', type: 'number', value: m.consultantsRequired, required: true, min: 1, max: 30 }) + CX.f.input({ name: 'budget', label: 'Budget', value: m.budget, placeholder: 'e.g. 250,000 TND' }) +
      CX.f.textarea({ name: 'description', label: 'Description', value: m.description, rows: 4, required: true, span: 'all', minlength: 20 }) + '</div></div></div>' +
      '<div class="card">' + CX.cardHead('Skill requirements', 'Mandatory ×2 · optional ×1 — used for consultant matching') + '<div id="msk"></div></div></div>' +
      '<div class="stack" style="position:sticky;top:88px"><div class="card"><div class="form-section">' + CX.cardHead('Status') + '<div class="seg full" id="mst">' + STATUSES.map(s => '<button type="button" data-s="' + s + '" class="' + (m.status === s ? 'active' : '') + '">' + s + '</button>').join('') + '</div>' +
      '<p class="t-cap c-3" style="margin:0">Planned → Active → Completed. Completed missions accept no new assignments.</p></div></div>' +
      '<div class="card"><div class="t-h4">Best available consultants</div><div id="mprev" class="mt-16"></div></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="' + (isNew ? '#/missions' : '#/missions/' + m.id) + '">Cancel</a><button class="btn btn-primary" type="submit">' + I('check', 16) + (isNew ? 'Create mission' : 'Save changes') + '</button></div></div></form>';
    const f = CX.$('#mf', el); CX.liveClear(f);
    let status = m.status;
    const ed = CX.skillEditor(CX.$('#msk', el), m.skills);
    const prev = () => { const r = S.rank(ed.get(), CX.db.consultants).slice(0, 4); CX.$('#mprev', el).innerHTML = ed.get().length ? r.map(x => '<div class="list-item">' + CX.person(CX.fullName(x.person), S.status(x.person), x.person.id) + '<span class="grow"></span>' + CX.badge(x.score + '%', x.score >= 85 ? 'success' : x.score >= 65 ? 'brand' : 'warning', true) + '</div>').join('') : '<p class="t-sm c-3" style="margin:0">Add skills to see suggestions.</p>'; };
    prev(); ['click', 'change'].forEach(ev => CX.$('#msk', el).addEventListener(ev, () => setTimeout(prev)));
    CX.on(el, 'click', '[data-s]', (e, b) => { status = b.dataset.s; CX.$$('[data-s]', el).forEach(x => x.classList.toggle('active', x === b)); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const team = isNew ? [] : S.team(m.id);
      const ok = CX.validate(f, fail => { if (f.end.value && f.start.value && f.end.value <= f.start.value) fail(f.end, 'End date must be after the start date.');
        if (team.length && team.some(a => a.start < f.start.value || a.end > f.end.value)) fail(f.start, 'Some assignments fall outside these dates — adjust them first.');
        if (+f.consultantsRequired.value < team.length) fail(f.consultantsRequired, team.length + ' consultants are already assigned.'); });
      if (!ok | !ed.validate(1)) return CX.toast('Please fix the highlighted fields', null, 'danger');
      const v = CX.formData(f), rec = isNew ? { id: CX.nextId(CX.db.missions) } : m;
      Object.assign(rec, { title: v.title, clientId: +v.clientId, manager: v.manager, start: v.start, end: v.end, consultantsRequired: +v.consultantsRequired, budget: v.budget, description: v.description, skills: ed.get(), status });
      if (isNew) { CX.db.missions.unshift(rec); CX.db.activity.unshift({ icon: 'folder', tone: 'info', text: 'New mission “' + rec.title + '”', sub: 'Created by ' + CX.me().name + ' · just now' }); }
      CX.save(); CX.toast(isNew ? 'Mission created' : 'Mission saved', rec.title); CX.go('#/missions/' + rec.id + (isNew ? '?tab=suggestions' : ''));
    });
  }
  CX.route('/missions/new', { nav: 'missions', crumbs: [['Clients & Projects', '#/clients'], ['Missions', '#/missions'], ['Create mission']], render: (el, ctx) => form(el, null, ctx.query) });
  CX.route('/missions/:id/edit', { nav: 'missions', crumbs: c => { const m = CX.find('missions', c.params.id); return m ? [['Missions', '#/missions'], [m.title, '#/missions/' + m.id], ['Edit']] : null; }, render: (el, ctx) => form(el, CX.find('missions', ctx.params.id), ctx.query) });
})();
