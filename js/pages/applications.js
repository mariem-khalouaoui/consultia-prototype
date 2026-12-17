/* Recruitment › Applications — Kanban (drag & drop + "Move to" menu for touch/keyboard) and list view, detail drawer. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;

  function moveApp(a, to, after) {
    if (a.status === to) return;
    const c = CX.find('candidates', a.candidateId);
    const go = () => {
      S.setAppStatus(a, to);
      CX.toast('Moved to ' + CX.APP[to].label, CX.fullName(c) + ' · ' + CX.find('jobs', a.jobId).title, to === 'rejected' ? 'warning' : 'success');
      after();
      if (to === 'interview' && !CX.db.interviews.some(i => i.applicationId === a.id && i.status === 'Scheduled'))
        CX.confirm({ title: 'Schedule an interview now?', icon: 'calendar', text: CX.esc(CX.fullName(c)) + ' has no interview scheduled for this application yet.', confirmLabel: 'Schedule interview', onConfirm: () => CX.go('#/interviews/new?application=' + a.id) });
    };
    if (to === 'rejected') CX.confirm({ title: 'Reject ' + CX.fullName(c) + '?', danger: true, confirmLabel: 'Reject application', text: 'The candidate will receive a rejection email for <b>' + esc(CX.find('jobs', a.jobId).title) + '</b>.', onConfirm: go });
    else go();
  }
  CX.moveApp = moveApp;

  CX.openApplication = function (id, after) {
    const a = CX.find('applications', id), c = CX.find('candidates', a.candidateId), j = CX.find('jobs', a.jobId), r = S.match(j.skills, c.skills);
    const ivs = CX.db.interviews.filter(i => i.applicationId === a.id);
    CX.drawer({ title: 'Application', head: '<div class="row gap-12">' + CX.avatar(CX.fullName(c), 'md', c.id) + '<div class="cell-title"><b class="t-h3">' + esc(CX.fullName(c)) + '</b><span>' + esc(j.title) + '</span></div></div>',
      body: (a.withdrawn ? '<div class="alert warning">' + I('alert', 16) + '<div>The candidate withdrew this application from their portal.</div></div>' : '') +
        (a.coverLetter ? '<div class="card flat p16"><div class="t-overline c-3">Cover letter</div><p class="t-sm c-2" style="white-space:pre-line;margin:6px 0 0">' + esc(a.coverLetter) + '</p></div>' : '') +
        '<div class="row wrap gap-12"><div class="field grow"><label for="d-status">Status</label><select class="select" id="d-status">' + CX.APP_ORDER.map(k => '<option value="' + k + '"' + (k === a.status ? ' selected' : '') + '>' + CX.APP[k].label + '</option>').join('') + '</select></div>' +
        '<div class="field" style="width:140px"><label for="d-prio">Priority</label><select class="select" id="d-prio">' + ['High', 'Medium', 'Low'].map(p => '<option' + (p === a.priority ? ' selected' : '') + '>' + p + '</option>').join('') + '</select></div></div>' +
        '<div class="card flat p16"><div class="row gap-16">' + CX.ring(r.score, 64, 6) + '<div class="col gap-4 grow"><b>' + S.tierLabel(r.score) + '</b><span class="t-cap c-3">' + r.matched.length + ' met · ' + r.partial.length + ' partial · ' + r.missing.length + ' missing</span><button type="button" class="link-btn" style="text-align:left" id="d-score">View score details</button></div></div>' +
        '<div class="row wrap gap-6 mt-16">' + r.items.map(it => '<span class="chip ' + (it.status === 'match' ? 'success' : it.status === 'missing' ? 'danger' : '') + '">' + esc(CX.skillName(it.skillId)) + '</span>').join('') + '</div></div>' +
        '<div class="col gap-12">' + CX.kv('Applied', CX.fmtDate(a.appliedAt)) + CX.kv('Experience', c.experience + ' years') + CX.kv('Location', esc(c.location)) + CX.kv('Email', '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>') + '</div>' +
        '<div><div class="t-overline c-3">Interviews</div><div class="mt-8">' + (ivs.length ? ivs.map(i => '<a class="list-item" style="color:inherit;text-decoration:none" href="#/interviews/' + i.id + '"><span class="ib ib-28 tone-brand">' + I('calendar', 14) + '</span><span class="grow t-sm">' + esc(i.stage) + ' · ' + CX.fmtDate(i.date) + ' ' + i.start + '</span>' + CX.badge(i.status) + '</a>').join('') : '<p class="t-sm c-3" style="margin:0">None yet.</p>') + '</div></div>' +
        '<div><div class="t-overline c-3">History</div><div class="timeline mt-8">' + a.history.slice().reverse().map(h => '<div class="tl-item"><span class="ib ib-28 tone-' + CX.APP[h.status].tone + '">' + I('arrow-right', 14) + '</span><div><div class="t-sm fw-500">' + CX.APP[h.status].label + '</div><div class="t-cap c-3">' + CX.fmtDate(h.date) + ' · ' + esc(h.by) + '</div></div></div>').join('') + '</div></div>' +
        '<div><div class="t-overline c-3" style="margin-bottom:8px">Comments</div><div id="d-com"></div></div>',
      foot: '<a class="btn btn-outline" href="#/candidates/' + c.id + '">' + I('user', 16) + 'Profile</a><a class="btn btn-primary" href="#/interviews/new?application=' + a.id + '">' + I('calendar', 16) + 'Schedule interview</a>',
      onMount: (root, close) => {
        CX.comments(CX.$('#d-com', root), a.comments, after);
        CX.$('#d-status', root).onchange = (e) => { const to = e.target.value; e.target.value = a.status; close(); moveApp(a, to, after); };
        CX.$('#d-prio', root).onchange = (e) => { a.priority = e.target.value; CX.save(); CX.toast('Priority set to ' + a.priority); after(); };
        CX.$('#d-score', root).onclick = () => CX.scoreDetails(c, j.skills, j.title, '#/candidates/' + c.id);
      } });
  };

  CX.route('/applications', { nav: 'applications', crumbs: [['Recruitment', '#/jobs'], ['Applications']], render(el, ctx) {
    const d = CX.db, view = localStorage.getItem('consultia.appView') || 'board';
    el.innerHTML = CX.pageHeader('Applications', 'Track candidates through the hiring pipeline. Drag cards between columns or use “Move to”.', CX.seg([{ id: 'board', icon: 'kanban', label: 'Board' }, { id: 'list', icon: 'list', label: 'List' }], view, 'data-view') + CX.linkBtn('Add candidate', '#/candidates/new', 'btn-primary', 'user-plus')) +
      CX.toolbar({ placeholder: 'Search candidates…', filters: [{ key: 'job', label: 'Job offer', value: ctx.query.job || '', options: d.jobs.map(j => ({ value: j.id, label: j.title })) }, { key: 'priority', label: 'Priority', options: ['High', 'Medium', 'Low'] }] }) + '<div id="ab"></div>';
    const host = CX.$('#ab', el);
    const filter = (s) => d.applications.filter(a => { const c = CX.find('candidates', a.candidateId); return (!s.job || a.jobId === +s.job) && (!s.priority || a.priority === s.priority) && (!s.q || (CX.fullName(c) + ' ' + c.title).toLowerCase().includes(s.q)); });
    let state;
    let table = null;
    const draw = () => {
      const rows = filter(state());
      if (view === 'list') {
        if (!table) table = CX.table(host, { rows, noun: 'applications', minWidth: 860, pageSize: 10, onRow: id => CX.openApplication(id, draw), columns: [
          { key: 'cand', label: 'Candidate', sortValue: a => CX.fullName(CX.find('candidates', a.candidateId)), render: a => { const c = CX.find('candidates', a.candidateId); return CX.person(CX.fullName(c), c.title, c.id); } },
          { key: 'job', label: 'Job offer', sortValue: a => CX.find('jobs', a.jobId).title, render: a => '<span class="nowrap">' + esc(CX.find('jobs', a.jobId).title) + '</span>' },
          { key: 'status', label: 'Status', sortValue: a => CX.APP_ORDER.indexOf(a.status), render: a => CX.appBadge(a.status) },
          { key: 'score', label: 'Match', sortValue: a => S.match(CX.find('jobs', a.jobId).skills, CX.find('candidates', a.candidateId).skills).score, render: a => CX.matchBar(S.match(CX.find('jobs', a.jobId).skills, CX.find('candidates', a.candidateId).skills).score) },
          { key: 'priority', label: 'Priority', render: a => '<span class="prio ' + a.priority.toLowerCase() + '">' + I('flag', 12) + a.priority + '</span>' },
          { key: 'appliedAt', label: 'Applied', render: a => '<span class="nowrap">' + CX.fmtDate(a.appliedAt) + '</span>' }] });
        else table.setRows(rows);
        return;
      }
      host.innerHTML = '<div class="kanban">' + CX.APP_ORDER.map(k => { const list = rows.filter(a => a.status === k); return '<section class="k-col" data-col="' + k + '" aria-label="' + CX.APP[k].label + '"><div class="k-col-head"><span class="t"><i class="k-dot" style="background:' + CX.APP[k].color + '"></i>' + CX.APP[k].label + '</span><span class="n">' + list.length + '</span></div>' +
        (list.length ? list.map(a => { const c = CX.find('candidates', a.candidateId), j = CX.find('jobs', a.jobId), sc = S.match(j.skills, c.skills).score, iv = d.interviews.find(i => i.applicationId === a.id && i.status === 'Scheduled');
          return '<article class="k-card" draggable="true" data-app="' + a.id + '" tabindex="0" aria-label="' + esc(CX.fullName(c)) + ', ' + CX.APP[k].label + '"><div class="row between top"><div class="row gap-8" style="min-width:0">' + CX.avatar(CX.fullName(c), 'sm', c.id) + '<div class="cell-title"><b class="truncate">' + esc(CX.fullName(c)) + '</b><span class="truncate">' + esc(j.title) + (a.withdrawn ? ' · withdrawn' : '') + '</span></div></div>' +
            CX.menu('<button type="button" class="icon-btn ghost xs" data-dd aria-label="Move ' + esc(CX.fullName(c)) + '">' + I('more', 14) + '</button>', [{ label: 'Open details', icon: 'eye', act: 'open', id: a.id }].concat(CX.APP_ORDER.filter(x => x !== k).map(x => ({ label: 'Move to ' + CX.APP[x].label, icon: 'arrow-right', act: 'move-' + x, id: a.id })))) + '</div>' +
            CX.matchBar(sc) + '<div class="k-meta"><span class="prio ' + a.priority.toLowerCase() + '">' + I('flag', 12) + a.priority + '</span><span class="row gap-8">' + (iv ? '<span class="row gap-4 c-brand" title="Interview ' + CX.fmtDate(iv.date) + '">' + I('calendar', 12) + CX.fmtDate(iv.date, true) + '</span>' : '') +
            (a.comments.length ? '<span class="row gap-4">' + I('message', 12) + a.comments.length + '</span>' : '') + '<span>' + CX.fmtDate(a.appliedAt, true) + '</span></span></div></article>'; }).join('')
          : '<div class="t-cap c-3" style="text-align:center;padding:24px 8px;border:1px dashed var(--border-strong);border-radius:10px">Drop candidates here</div>') + '</section>'; }).join('') + '</div>';
    };
    state = CX.bindToolbar(el, () => draw());
    draw();
    // drag & drop
    let dragId = null;
    host.addEventListener('dragstart', e => { const card = e.target.closest('.k-card'); if (!card) return; dragId = +card.dataset.app; card.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragId)); });
    host.addEventListener('dragend', e => { const card = e.target.closest('.k-card'); if (card) card.classList.remove('dragging'); CX.$$('.k-col', host).forEach(c => c.classList.remove('drag-over')); });
    host.addEventListener('dragover', e => { const col = e.target.closest('.k-col'); if (!col || dragId == null) return; e.preventDefault(); CX.$$('.k-col', host).forEach(c => c.classList.toggle('drag-over', c === col)); });
    host.addEventListener('drop', e => { const col = e.target.closest('.k-col'); if (!col || dragId == null) return; e.preventDefault(); const a = CX.find('applications', dragId); dragId = null; col.classList.remove('drag-over'); moveApp(a, col.dataset.col, draw); });
    host.addEventListener('click', e => {
      const act = e.target.closest('[data-act]');
      if (act) { const a = CX.find('applications', act.dataset.id); if (act.dataset.act === 'open') CX.openApplication(a.id, draw); else moveApp(a, act.dataset.act.slice(5), draw); return; }
      const card = e.target.closest('.k-card'); if (card && !e.target.closest('.dd')) CX.openApplication(+card.dataset.app, draw);
    });
    host.addEventListener('keydown', e => { const card = e.target.closest('.k-card'); if (card && e.key === 'Enter' && e.target === card) CX.openApplication(+card.dataset.app, draw); });
    CX.on(el, 'click', '[data-view]', (e, b) => { localStorage.setItem('consultia.appView', b.dataset.view); CX.router.render(); });
  } });
})();
