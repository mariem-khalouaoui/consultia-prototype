/* Consultant Staffing › Assignments (dashboard, assign form with conflict prevention, details/history) and Availability Matrix (+ team calendar). */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const state = (a) => a.end < CX.TODAY ? 'Past' : a.start > CX.TODAY ? 'Upcoming' : 'Current';
  const stateBadge = (a) => ({ Past: CX.badge('Completed', 'neutral'), Upcoming: CX.badge('Upcoming', 'info'), Current: CX.badge('In progress', 'success') })[state(a)];
  const logOf = (a) => [{ date: a.createdAt, by: a.createdBy, text: 'Assigned as ' + a.role + ' (' + a.allocation + '%)' }].concat(a.log || []);

  CX.removeAssignment = (a, after) => CX.confirm({ title: 'Remove this assignment?', danger: true, confirmLabel: 'Remove', text: '<b>' + esc(CX.fullName(CX.find('consultants', a.consultantId))) + '</b> will be removed from <b>' + esc(CX.find('missions', a.missionId).title) + '</b> and become available for that period.',
    onConfirm: () => { CX.db.assignments = CX.db.assignments.filter(x => x.id !== a.id); CX.save(); CX.toast('Assignment removed', null, 'info'); after(); } });

  /* live validation panel used by the assign form and the edit modal */
  const checksHTML = (issues) => issues.length ? issues.map(x => '<div class="alert ' + (x.level === 'error' ? 'danger' : 'warning') + '">' + I(x.level === 'error' ? 'x-circle' : 'alert', 16) + '<div>' + esc(x.text) + '</div></div>').join('') : '<div class="alert success">' + I('check-circle', 16) + '<div>No conflict — the consultant is free for this period.</div></div>';

  /* ---------------- dashboard ---------------- */
  CX.route('/assignments', { nav: 'assignments', crumbs: [['Consultant Staffing', '#/consultants'], ['Assignments']], render(el, ctx) {
    const d = CX.db, tab = ctx.query.tab || 'Current';
    const by = (s) => d.assignments.filter(a => s === 'All' || state(a) === s);
    const ending = by('Current').filter(a => CX.daysBetween(CX.TODAY, a.end) <= 30).sort((a, b) => a.end.localeCompare(b.end));
    const avgUtil = Math.round(d.consultants.reduce((s, k) => s + S.utilization(k, CX.addDays(CX.TODAY, -90), CX.TODAY), 0) / d.consultants.length);
    el.innerHTML = CX.pageHeader('Assignments', 'Who works on which mission, when. Conflicting periods are blocked automatically.', CX.btn('Export', 'btn-outline', 'id="ax"', 'download') + CX.linkBtn('Availability matrix', '#/availability', 'btn-outline', 'grid') + CX.linkBtn('Assign consultant', '#/assignments/new', 'btn-primary', 'plus')) +
      '<div class="grid g-4">' + CX.kpi('In progress', by('Current').length, 'activity', '+6.3%', 'vs last month', 'success') + CX.kpi('Upcoming', by('Upcoming').length, 'calendar', null, 'Starting later', 'info') + CX.kpi('Ending in 30 days', ending.length, 'clock', null, 'Plan the next mission', 'warning') + CX.kpi('Avg. utilization', avgUtil + '%', 'pie-chart', '+2.1 pts', 'last 90 days', 'accent') + '</div>' +
      '<div class="grid g-2-1"><div class="card">' + CX.cardHead('Allocation by mission', 'Consultants currently assigned vs required') + '<div id="am"></div></div>' +
      '<div class="card">' + CX.cardHead('Ending soon', 'Consultants rolling off within 30 days') + (ending.length ? ending.map(a => { const k = CX.find('consultants', a.consultantId); return '<a class="list-item" style="color:inherit;text-decoration:none" href="#/assignments/' + a.id + '">' + CX.avatar(CX.fullName(k), 'sm', k.id) + '<div class="cell-title grow"><b class="truncate">' + esc(CX.fullName(k)) + '</b><span class="truncate">' + esc(CX.find('missions', a.missionId).title) + '</span></div><span class="chip ' + (CX.daysBetween(CX.TODAY, a.end) <= 7 ? 'danger' : '') + ' nowrap">' + CX.relDays(a.end) + '</span></a>'; }).join('') : '<p class="t-sm c-3" style="margin:0">Nobody rolls off in the next 30 days.</p>') + '</div></div>' +
      '<div class="col gap-16">' + CX.tabs(['Current', 'Upcoming', 'Past', 'All'].map(s => ({ id: s, label: s === 'Current' ? 'In progress' : s, count: by(s).length })), tab) +
      CX.toolbar({ placeholder: 'Search consultant, mission or role…', filters: [{ key: 'mission', label: 'Mission', options: d.missions.map(m => ({ value: m.id, label: m.title })) }] }) + '<div id="at"></div></div>';
    const open = d.missions.filter(m => m.status !== 'Completed');
    CX.$('#am', el).innerHTML = CX.chart.hbars(open.map(m => ({ label: m.title, value: S.team(m.id).filter(a => a.end >= CX.TODAY).length, color: S.team(m.id).length >= m.consultantsRequired ? 'var(--status-success)' : 'var(--chart-1)' })), { max: Math.max(...open.map(m => m.consultantsRequired)) }) + '<div class="t-cap c-3 mt-16">Green = fully staffed. Bar scale = largest team required (' + Math.max(...open.map(m => m.consultantsRequired)) + ').</div>';
    const filter = (s) => by(tab).filter(a => { const k = CX.find('consultants', a.consultantId), m = CX.find('missions', a.missionId); return (!s.mission || a.missionId === +s.mission) && (!s.q || (CX.fullName(k) + ' ' + m.title + ' ' + a.role).toLowerCase().includes(s.q)); });
    const t = CX.table(CX.$('#at', el), { rows: filter({}), sort: 'start', noun: 'assignments', minWidth: 880, onRow: id => CX.go('#/assignments/' + id), emptyIcon: 'link', columns: [
      { key: 'cons', label: 'Consultant', sortValue: a => CX.fullName(CX.find('consultants', a.consultantId)), render: a => { const k = CX.find('consultants', a.consultantId); return CX.person(CX.fullName(k), k.title, k.id); } },
      { key: 'mission', label: 'Mission', sortValue: a => CX.find('missions', a.missionId).title, render: a => { const m = CX.find('missions', a.missionId); return '<div class="cell-title"><b class="nowrap" style="font-size:13px">' + esc(m.title) + '</b><span>' + esc(CX.find('clients', m.clientId).name) + '</span></div>'; } },
      { key: 'role', label: 'Role', cls: 'hide-xl', render: a => '<span class="nowrap">' + esc(a.role) + '</span>' },
      { key: 'start', label: 'Period', render: a => '<span class="nowrap">' + CX.fmtDate(a.start, true) + ' – ' + CX.fmtDate(a.end, true) + '</span>' },
      { key: 'allocation', label: 'Alloc.', cls: 'num', render: a => a.allocation + '%' },
      { key: 'state', label: 'State', sortValue: a => a.start, render: stateBadge },
      { key: '', label: '', sort: false, cls: 'actions-cell', render: a => CX.menu(CX.moreBtn(), [{ label: 'View details', icon: 'eye', href: '#/assignments/' + a.id }, { label: 'Edit period', icon: 'edit', act: 'edit', id: a.id }, '-', { label: 'Remove', icon: 'trash', act: 'rm', id: a.id, danger: true }]) }] });
    const st = CX.bindToolbar(el, s => t.setRows(filter(s)));
    CX.on(el, 'click', '[data-tab]', (e, b) => CX.go('#/assignments?tab=' + b.dataset.tab));
    CX.on(el, 'click', '[data-act]', (e, b) => { const a = CX.find('assignments', b.dataset.id); if (b.dataset.act === 'rm') CX.removeAssignment(a, () => CX.router.render()); else editModal(a, () => CX.router.render()); });
    CX.$('#ax', el).onclick = () => { const rows = filter(st()); CX.downloadCSV('assignments.csv', ['Consultant', 'Mission', 'Client', 'Role', 'Start', 'End', 'Allocation %'], rows.map(a => { const m = CX.find('missions', a.missionId); return [CX.fullName(CX.find('consultants', a.consultantId)), m.title, CX.find('clients', m.clientId).name, a.role, a.start, a.end, a.allocation]; })); CX.toast('Export ready', rows.length + ' assignments exported.'); };
  } });

  function editModal(a, after) {
    const k = CX.find('consultants', a.consultantId), m = CX.find('missions', a.missionId);
    CX.modal({ title: 'Edit assignment', sub: esc(CX.fullName(k)) + ' · ' + esc(m.title), icon: 'edit', body: '<form novalidate class="form-grid">' + CX.f.input({ name: 'role', label: 'Role', value: a.role, required: true, span: 'all' }) +
      CX.f.input({ name: 'start', label: 'Start', type: 'date', value: a.start, required: true }) + CX.f.input({ name: 'end', label: 'End', type: 'date', value: a.end, required: true, attrs: ' data-after="start"' }) +
      CX.f.select({ name: 'allocation', label: 'Allocation', value: a.allocation, options: [25, 50, 75, 100].map(v => ({ value: v, label: v + '%' })) }) + '</form><div id="ec" class="col gap-8"></div>',
      actions: [{ label: 'Cancel', close: true }, { label: 'Save', cls: 'btn-primary', onClick: (close, root) => {
        const f = CX.$('form', root); if (!CX.validate(f)) return;
        const v = CX.formData(f), issues = S.checkAssignment({ consultantId: a.consultantId, missionId: a.missionId, start: v.start, end: v.end, allocation: +v.allocation }, a.id).filter(x => !/already has/.test(x.text));
        if (issues.some(x => x.level === 'error')) { CX.$('#ec', root).innerHTML = checksHTML(issues); return; }
        a.log = (a.log || []).concat([{ date: CX.TODAY, by: CX.me().name, text: 'Changed to ' + v.role + ', ' + CX.fmtRange(v.start, v.end) + ', ' + v.allocation + '%' }]);
        Object.assign(a, { role: v.role, start: v.start, end: v.end, allocation: +v.allocation }); CX.save(); close(); CX.toast('Assignment updated'); after();
      } }],
      onMount: (root) => { const f = CX.$('form', root); const upd = () => { const v = CX.formData(f); if (v.start && v.end) CX.$('#ec', root).innerHTML = checksHTML(S.checkAssignment({ consultantId: a.consultantId, missionId: a.missionId, start: v.start, end: v.end, allocation: +v.allocation }, a.id).filter(x => !/already has/.test(x.text))); }; f.addEventListener('change', upd); upd(); } });
  }

  /* ---------------- assign form ---------------- */
  CX.route('/assignments/new', { nav: 'assignments', crumbs: [['Consultant Staffing', '#/consultants'], ['Assignments', '#/assignments'], ['Assign consultant']], render(el, ctx) {
    const d = CX.db, q = ctx.query, missions = d.missions.filter(m => m.status !== 'Completed');
    el.innerHTML = CX.pageHeader('Assign consultant', 'Staff a mission. Overlapping assignments over 100% allocation and periods of leave are rejected.', '', ['#/assignments', 'Back to assignments']) +
      '<form id="af" novalidate class="grid g-main-aside"><div class="stack"><div class="card"><div class="form-section">' + CX.cardHead('Assignment') + '<div class="form-grid">' +
      CX.f.select({ name: 'missionId', label: 'Mission', required: true, placeholder: 'Select a mission', value: q.mission || '', options: missions.map(m => ({ value: m.id, label: m.title + ' — ' + CX.find('clients', m.clientId).name })), span: 'all' }) +
      CX.f.select({ name: 'consultantId', label: 'Consultant', required: true, placeholder: 'Select a consultant', value: q.consultant || '', options: d.consultants.map(k => ({ value: k.id, label: CX.fullName(k) + ' — ' + k.title + ' (' + S.status(k) + ')' })), span: 'all' }) +
      CX.f.input({ name: 'role', label: 'Role on the mission', required: true, placeholder: 'e.g. Senior .NET developer' }) + CX.f.select({ name: 'allocation', label: 'Allocation', value: 100, options: [25, 50, 75, 100].map(v => ({ value: v, label: v + '% of time' })) }) +
      CX.f.input({ name: 'start', label: 'Start date', type: 'date', required: true }) + CX.f.input({ name: 'end', label: 'End date', type: 'date', required: true, attrs: ' data-after="start"' }) +
      CX.f.textarea({ name: 'notes', label: 'Notes', rows: 2, span: 'all', placeholder: 'Onboarding details, client badge, equipment…' }) + '</div></div></div>' +
      '<div class="card" id="sugg-card">' + CX.cardHead('Suggested consultants', 'Best skill match, free over the mission period') + '<div id="sugg"></div></div></div>' +
      '<div class="stack" style="position:sticky;top:88px"><div class="card"><div class="t-h4">Conflict check</div><div id="chk" class="col gap-8 mt-16"></div></div><div class="card" id="fitc"><div class="t-h4">Skill fit</div><div id="fit" class="mt-16"></div></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="#/assignments">Cancel</a><button class="btn btn-primary" type="submit" id="asub">' + I('link', 16) + 'Assign consultant</button></div></div></form>';
    const f = CX.$('#af', el); CX.liveClear(f);
    const setMissionDefaults = () => { const m = CX.find('missions', f.missionId.value); if (!m) return; f.start.value = m.start > CX.TODAY ? m.start : CX.TODAY; f.end.value = m.end; f.start.min = m.start; f.end.max = m.end; };
    const current = () => { const v = CX.formData(f); return { consultantId: +v.consultantId, missionId: +v.missionId, start: v.start, end: v.end, allocation: +v.allocation }; };
    function refresh() {
      const a = current(), m = CX.find('missions', a.missionId), k = CX.find('consultants', a.consultantId);
      CX.$('#chk', el).innerHTML = m && k && a.start && a.end ? checksHTML(S.checkAssignment(a)) : '<p class="t-sm c-3" style="margin:0">Pick a mission, a consultant and dates.</p>';
      CX.$('#fit', el).innerHTML = m && k ? (() => { const r = S.match(m.skills, k.skills); return '<div class="row gap-12">' + CX.ring(r.score, 56, 5) + '<div class="col gap-4"><b>' + S.tierLabel(r.score) + '</b><span class="t-cap c-3">' + r.matched.length + ' met · ' + r.partial.length + ' partial · ' + r.missing.length + ' missing</span><button type="button" class="link-btn" style="text-align:left" data-fit>Score details</button></div></div>'; })() : '<p class="t-sm c-3" style="margin:0">Select both to see the match.</p>';
      CX.$('#asub', el).disabled = !!(m && k && a.start && a.end && S.checkAssignment(a).some(x => x.level === 'error'));
      if (!m) { CX.$('#sugg', el).innerHTML = '<p class="t-sm c-3" style="margin:0">Select a mission to get suggestions.</p>'; return; }
      const ranked = S.rank(m.skills, d.consultants).map(r => Object.assign(r, { ok: !S.checkAssignment({ consultantId: r.person.id, missionId: m.id, start: a.start || m.start, end: a.end || m.end, allocation: a.allocation }).some(x => x.level === 'error') })).sort((x, y) => (y.ok - x.ok) || (y.score - x.score)).slice(0, 6);
      CX.$('#sugg', el).innerHTML = '<div class="grid g-2">' + ranked.map(r => '<button type="button" class="select-card' + (r.person.id === a.consultantId ? ' active' : '') + '" data-pick="' + r.person.id + '">' + CX.avatar(CX.fullName(r.person), 'md', r.person.id) + '<span class="cell-title grow"><b class="truncate">' + esc(CX.fullName(r.person)) + '</b><span class="truncate">' + esc(r.person.title) + '</span><span class="row gap-6 mt-4">' + CX.badge(r.score + '%', r.score >= 85 ? 'success' : r.score >= 65 ? 'brand' : 'warning', true) + (r.ok ? '<span class="chip success">Free</span>' : '<span class="chip danger">Conflict</span>') + '</span></span></button>').join('') + '</div>';
    }
    if (q.mission) setMissionDefaults();
    refresh();
    f.missionId.addEventListener('change', () => { setMissionDefaults(); refresh(); });
    f.addEventListener('change', e => { if (e.target.name !== 'missionId') refresh(); });
    CX.on(el, 'click', '[data-pick]', (e, b) => { f.consultantId.value = b.dataset.pick; f.consultantId.closest('.field').classList.remove('error'); refresh(); });
    CX.on(el, 'click', '[data-fit]', () => { const a = current(), m = CX.find('missions', a.missionId); CX.scoreDetails(CX.find('consultants', a.consultantId), m.skills, m.title, '#/consultants/' + a.consultantId); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!CX.validate(f)) return CX.toast('Please fix the highlighted fields', null, 'danger');
      const a = current(), issues = S.checkAssignment(a);
      if (issues.some(x => x.level === 'error')) { refresh(); return CX.toast('Assignment blocked', issues.find(x => x.level === 'error').text, 'danger'); }
      const v = CX.formData(f), k = CX.find('consultants', a.consultantId), m = CX.find('missions', a.missionId);
      const rec = Object.assign({ id: CX.nextId(d.assignments), role: v.role, createdAt: CX.TODAY, createdBy: CX.me().name, notes: v.notes }, a);
      d.assignments.push(rec);
      d.activity.unshift({ icon: 'link', tone: 'brand', text: CX.fullName(k) + ' assigned to ' + m.title, sub: 'From ' + CX.fmtDate(a.start) + ' · just now' });
      d.notifications.unshift({ id: CX.nextId(d.notifications), aud: 'manager', icon: 'link', tone: 'success', title: CX.fullName(k) + ' assigned', text: m.title + ' · from ' + CX.fmtDate(a.start, true), time: 'just now', read: false, href: '#/assignments/' + rec.id });
      CX.save(); CX.toast('Consultant assigned', CX.fullName(k) + ' → ' + m.title + (issues.length ? ' (' + CX.plural(issues.length, 'warning') + ')' : '')); CX.go('#/assignments/' + rec.id);
    });
  } });

  /* ---------------- details ---------------- */
  CX.route('/assignments/:id', { nav: 'assignments', crumbs: c => CX.find('assignments', c.params.id) ? [['Consultant Staffing', '#/consultants'], ['Assignments', '#/assignments'], ['Assignment details']] : null, render(el, ctx) {
    const a = CX.find('assignments', ctx.params.id), k = CX.find('consultants', a.consultantId), m = CX.find('missions', a.missionId), cl = CX.find('clients', m.clientId), r = S.match(m.skills, k.skills);
    const total = CX.daysBetween(a.start, a.end) || 1, done = Math.max(0, Math.min(100, Math.round(CX.daysBetween(a.start, CX.TODAY) / total * 100)));
    el.innerHTML = CX.pageHeader(CX.fullName(k) + ' · ' + m.title, '<span class="row wrap gap-8">' + stateBadge(a) + '<span class="t-sm">' + esc(a.role) + ' · ' + a.allocation + '% allocation</span></span>',
      CX.btn('Remove', 'btn-ghost', 'id="rm"', 'trash') + (state(a) === 'Current' ? CX.btn('End early', 'btn-outline', 'id="endnow"', 'clock') : '') + CX.btn('Edit', 'btn-primary', 'id="ed"', 'edit'), ['#/assignments', 'Back to assignments']) +
      '<div class="grid g-main-aside"><div class="stack"><div class="card">' + CX.cardHead('Period') + '<div class="row between t-sm"><b>' + CX.fmtDate(a.start) + '</b><span class="c-3">' + Math.round(total / 7) + ' weeks</span><b>' + CX.fmtDate(a.end) + '</b></div><div class="mt-8">' + CX.progress(done, state(a) === 'Past' ? 'var(--status-neutral)' : null) + '</div><div class="t-cap c-3 mt-8">' + (state(a) === 'Upcoming' ? 'Starts ' + CX.relDays(a.start).toLowerCase() : state(a) === 'Past' ? 'Finished' : done + '% elapsed · ends ' + CX.relDays(a.end).toLowerCase()) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Skill fit for the mission', S.tierLabel(r.score), '<button type="button" class="link-btn" id="sd">Score details</button>') + '<div class="row gap-16 wrap">' + CX.ring(r.score, 72, 6) + '<div class="row wrap gap-6 grow">' + r.items.map(it => '<span class="chip ' + (it.status === 'match' ? 'success' : it.status === 'missing' ? 'danger' : '') + '">' + esc(CX.skillName(it.skillId)) + '</span>').join('') + '</div></div></div>' +
      '<div class="card">' + CX.cardHead('History') + '<div class="timeline">' + logOf(a).slice().reverse().map(h => '<div class="tl-item"><span class="ib ib-28 tone-brand">' + I('clock', 14) + '</span><div><div class="t-sm fw-500">' + esc(h.text) + '</div><div class="t-cap c-3">' + CX.fmtDate(h.date) + ' · ' + esc(h.by) + '</div></div></div>').join('') + '</div></div>' +
      (a.notes ? '<div class="card">' + CX.cardHead('Notes') + '<p class="t-sm c-2" style="margin:0">' + esc(a.notes) + '</p></div>' : '') + '</div>' +
      '<div class="stack"><div class="card">' + CX.cardHead('Consultant', null, '<a class="t-sm fw-500" href="#/consultants/' + k.id + '">Profile</a>') + CX.person(CX.fullName(k), k.title, k.id, 'md') + '<div class="col gap-12 mt-16">' + CX.kv('Availability today', CX.badge(S.status(k))) + CX.kv('Daily rate', k.dailyRate + ' TND') + CX.kv('Email', '<a href="mailto:' + esc(k.email) + '">' + esc(k.email) + '</a>') + '</div></div>' +
      '<div class="card">' + CX.cardHead('Mission', null, '<a class="t-sm fw-500" href="#/missions/' + m.id + '">Open</a>') + '<div class="col gap-12">' + CX.kv('Mission', esc(m.title)) + CX.kv('Client', '<a href="#/clients/' + cl.id + '">' + esc(cl.name) + '</a>') + CX.kv('Status', CX.badge(m.status)) + CX.kv('Mission period', CX.fmtRange(m.start, m.end)) + CX.kv('Team', S.team(m.id).length + ' / ' + m.consultantsRequired) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Estimated cost') + '<div class="t-kpi">' + CX.num(Math.round(total * 5 / 7 * a.allocation / 100) * k.dailyRate) + ' TND</div><div class="t-cap c-3">' + Math.round(total * 5 / 7 * a.allocation / 100) + ' working days × ' + k.dailyRate + ' TND</div></div></div></div>';
    CX.$('#rm', el).onclick = () => CX.removeAssignment(a, () => CX.go('#/assignments'));
    CX.$('#ed', el).onclick = () => editModal(a, () => CX.router.render());
    CX.$('#sd', el).onclick = () => CX.scoreDetails(k, m.skills, m.title, '#/consultants/' + k.id);
    const en = CX.$('#endnow', el); if (en) en.onclick = () => CX.confirm({ title: 'End this assignment today?', confirmLabel: 'End assignment', text: CX.esc(CX.fullName(k)) + ' will be released from ' + CX.esc(m.title) + ' as of ' + CX.fmtDate(CX.TODAY) + '.', onConfirm: () => { a.log = (a.log || []).concat([{ date: CX.TODAY, by: CX.me().name, text: 'Ended early (was ' + CX.fmtDate(a.end) + ')' }]); a.end = CX.TODAY; CX.save(); CX.toast('Assignment ended', CX.fullName(k) + ' is available from tomorrow.'); CX.router.render(); } });
  } });

  /* ---------------- availability matrix + team calendar ---------------- */
  CX.route('/availability', { nav: 'availability', crumbs: [['Consultant Staffing', '#/consultants'], ['Availability Matrix']], render(el, ctx) {
    const d = CX.db, view = ctx.query.view || 'matrix', off = +(ctx.query.offset || 0);
    const monday = (s) => { const dt = CX.parse(s); dt.setDate(dt.getDate() - (dt.getDay() + 6) % 7); return CX.iso(dt); };
    const start = CX.addDays(monday(CX.TODAY), (off - 2) * 7), WEEKS = 12, end = CX.addDays(start, WEEKS * 7 - 1), span = WEEKS * 7;
    el.innerHTML = CX.pageHeader('Availability Matrix', 'Consultant workload over time. Click a bar to open the assignment, an empty slot to assign.', CX.seg([{ id: 'matrix', icon: 'grid', label: 'Matrix' }, { id: 'calendar', icon: 'calendar', label: 'Calendar' }], view, 'data-view') + CX.linkBtn('Assign consultant', '#/assignments/new', 'btn-primary', 'plus')) +
      '<div id="av"></div>';
    const host = CX.$('#av', el);
    if (view === 'matrix') {
      host.innerHTML = '<div class="row between wrap gap-12"><div class="row gap-8"><a class="icon-btn sm" href="#/availability?offset=' + (off - 4) + '" aria-label="Previous 4 weeks">' + I('chevron-left', 16) + '</a><a class="btn btn-outline btn-sm" href="#/availability">Today</a><a class="icon-btn sm" href="#/availability?offset=' + (off + 4) + '" aria-label="Next 4 weeks">' + I('chevron-right', 16) + '</a><span class="t-sm fw-500">' + CX.fmtDate(start) + ' – ' + CX.fmtDate(end) + '</span></div>' +
        '<div class="row gap-8 wrap">' + CX.toolbar({ placeholder: 'Filter consultants…', filters: [{ key: 'status', label: 'Today', options: ['Available', 'Partially available', 'Assigned', 'On leave'] }, { key: 'seniority', label: 'Seniority', options: ['Junior', 'Confirmed', 'Senior', 'Lead'] }] }) + '</div></div>' +
        '<div class="legend"><span><span class="swatch" style="background:var(--chart-1)"></span>Assigned (100%)</span><span><span class="swatch" style="background:var(--chart-1);opacity:.55"></span>Partial allocation</span><span><span class="swatch mx-planned" style="border:1px dashed var(--chart-1)"></span>Upcoming</span><span><span class="swatch mx-off"></span>Unavailable / leave</span><span><span class="swatch" style="background:var(--bg-success)"></span>Available</span><span><span class="swatch" style="background:var(--status-danger);width:3px"></span>Today</span></div>' +
        '<div class="matrix" id="mxw"></div>';
      const draw = (s) => {
        const rows = d.consultants.filter(k => (!s.status || S.status(k) === s.status) && (!s.seniority || k.seniority === s.seniority) && (!s.q || (CX.fullName(k) + ' ' + k.title).toLowerCase().includes(s.q)));
        const weeks = Array.from({ length: WEEKS }, (_, i) => CX.addDays(start, i * 7));
        const pos = (a, b) => { const l = Math.max(0, CX.daysBetween(start, a)), r = Math.min(span, CX.daysBetween(start, b) + 1); return r <= l ? null : { left: l / span * 100, width: (r - l) / span * 100 }; };
        CX.$('#mxw', el).innerHTML = '<table><thead><tr><th class="who-col">Consultant</th>' + weeks.map(w => '<th class="' + (w <= CX.TODAY && CX.TODAY < CX.addDays(w, 7) ? 'cur' : '') + '">' + CX.fmtDate(w, true) + '</th>').join('') + '</tr></thead><tbody>' +
          (rows.length ? rows.map(k => {
            const bars = S.assignmentsOf(k.id).map(a => { const p = pos(a.start, a.end); if (!p) return ''; const m = CX.find('missions', a.missionId); return '<a href="#/assignments/' + a.id + '" class="mx-bar ' + (a.start > CX.TODAY ? 'mx-planned' : 'mx-assigned' + (m.id % 3 === 1 ? ' alt' : m.id % 3 === 2 ? ' alt2' : '')) + '" style="left:' + p.left + '%;width:' + p.width + '%;' + (a.allocation < 100 ? 'opacity:.6;' : '') + 'text-decoration:none" data-tip-c="' + esc(m.title + ' · ' + a.role + ' · ' + a.allocation + '% · ' + CX.fmtRange(a.start, a.end)) + '">' + esc(m.title) + (a.allocation < 100 ? ' · ' + a.allocation + '%' : '') + '</a>'; }).join('') +
              (k.leaves || []).map(l => { const p = pos(l[0], l[1]); return p ? '<span class="mx-bar mx-off" style="left:' + p.left + '%;width:' + p.width + '%" data-tip-c="' + esc(l[2] + ' · ' + CX.fmtRange(l[0], l[1])) + '">' + esc(l[2]) + '</span>' : ''; }).join('');
            const tl = pos(CX.TODAY, CX.TODAY);
            return '<tr><td class="who-col"><a href="#/consultants/' + k.id + '" style="color:inherit;text-decoration:none">' + CX.person(CX.fullName(k), k.title, k.id) + '</a></td><td colspan="' + WEEKS + '" class="cell" style="background:var(--bg-success)" data-free="' + k.id + '" title="Click an empty area to assign ' + esc(CX.fullName(k)) + '">' + bars + (tl ? '<span class="today-line" style="left:' + tl.left + '%"></span>' : '') + '</td></tr>';
          }).join('') : '<tr><td colspan="' + (WEEKS + 1) + '">' + CX.empty('users', 'No consultants match', 'Clear the filters.') + '</td></tr>') + '</tbody></table>';
      };
      const st = CX.bindToolbar(el, draw); draw(st());
      CX.$('#mxw', el).addEventListener('click', e => { if (e.target.closest('.mx-bar')) return; const c = e.target.closest('[data-free]'); if (!c) return; const rect = c.getBoundingClientRect(); const day = CX.addDays(start, Math.floor((e.clientX - rect.left) / rect.width * span)); const k = CX.find('consultants', c.dataset.free);
        const st2 = S.status(k, day); if (st2 !== 'Available') return CX.toast(CX.fullName(k) + ' is ' + st2.toLowerCase() + ' on ' + CX.fmtDate(day), 'Pick a free (green) slot.', 'warning');
        CX.confirm({ title: 'Assign ' + CX.fullName(k) + '?', icon: 'link', confirmLabel: 'Choose mission', text: CX.esc(CX.fullName(k)) + ' is free on ' + CX.fmtDate(day) + '. Continue to the assignment form?', onConfirm: () => CX.go('#/assignments/new?consultant=' + k.id) }); });
    } else {
      const ym = ctx.query.month || CX.TODAY.slice(0, 7), [Y, M] = ym.split('-').map(Number), first = new Date(Y, M - 1, 1), cs = new Date(Y, M - 1, 1 - (first.getDay() + 6) % 7);
      const prev = M === 1 ? (Y - 1) + '-12' : Y + '-' + String(M - 1).padStart(2, '0'), next = M === 12 ? (Y + 1) + '-01' : Y + '-' + String(M + 1).padStart(2, '0');
      let cells = '';
      for (let i = 0; i < 42; i++) {
        const dt = new Date(cs); dt.setDate(cs.getDate() + i); const iso = CX.iso(dt), we = dt.getDay() === 0 || dt.getDay() === 6;
        const free = d.consultants.filter(k => S.status(k, iso) === 'Available').length, offN = d.consultants.filter(k => S.status(k, iso) === 'On leave').length;
        cells += '<div class="day' + (dt.getMonth() !== M - 1 ? ' out' : '') + (iso === CX.TODAY ? ' today' : '') + '" ' + (we ? '' : 'data-day="' + iso + '" role="button" tabindex="0" style="cursor:pointer"') + '><span class="n">' + dt.getDate() + '</span>' +
          (we ? '<span class="t-cap c-3 hide-sm">Weekend</span>' : '<span class="chip success" style="align-self:flex-start" title="' + free + ' available">' + free + '<span class="hide-sm">&nbsp;free</span></span>' + (offN ? '<span class="chip hide-sm" style="align-self:flex-start">' + offN + ' off</span>' : '')) + '</div>';
      }
      host.innerHTML = '<div class="card p0"><div class="row between wrap" style="padding:16px 20px"><div class="row gap-8"><a class="icon-btn sm" href="#/availability?view=calendar&month=' + prev + '" aria-label="Previous month">' + I('chevron-left', 16) + '</a><a class="icon-btn sm" href="#/availability?view=calendar&month=' + next + '" aria-label="Next month">' + I('chevron-right', 16) + '</a><span class="t-h3">' + CX.MON[M - 1] + ' ' + Y + '</span></div><span class="t-cap c-3">Click a weekday to see who is available</span></div>' +
        '<div class="cal">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => '<div class="dow">' + x + '</div>').join('') + cells + '</div></div>';
      const open = (iso) => { const groups = ['Available', 'Partially available', 'Assigned', 'On leave'].map(s => [s, d.consultants.filter(k => S.status(k, iso) === s)]);
        CX.modal({ title: 'Availability on ' + CX.fmtDate(iso), icon: 'calendar', size: 'lg', body: groups.map(g => '<div><div class="row gap-8 t-overline c-3">' + CX.statusDot(g[0]) + g[0] + ' · ' + g[1].length + '</div><div class="row wrap gap-8 mt-8">' + (g[1].length ? g[1].map(k => '<a class="chip" href="#/consultants/' + k.id + '">' + esc(CX.fullName(k)) + '</a>').join('') : '<span class="t-cap c-3">Nobody</span>') + '</div></div>').join('') }); };
      CX.on(host, 'click', '[data-day]', (e, b) => open(b.dataset.day));
      CX.on(host, 'keydown', '[data-day]', (e, b) => { if (e.key === 'Enter') open(b.dataset.day); });
    }
    CX.on(el, 'click', '[data-view]', (e, b) => CX.go('#/availability?view=' + b.dataset.view));
  } });
})();
