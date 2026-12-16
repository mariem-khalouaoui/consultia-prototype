/* Consultant Staffing › Consultants — directory (cards / table) with availability status, profile with availability calendar & history. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const SENIORITY = ['Junior', 'Confirmed', 'Senior', 'Lead'];
  const STATUS = ['Available', 'Partially available', 'Assigned', 'On leave'];
  const dot = (st) => '<span class="k-dot" style="background:' + { Available: 'var(--status-success)', 'Partially available': 'var(--status-warning)', Assigned: 'var(--chart-1)', 'On leave': 'var(--status-neutral)' }[st] + '"></span>';
  CX.statusDot = dot;

  CX.route('/consultants', { nav: 'consultants', crumbs: [['Consultant Staffing', '#/consultants'], ['Consultants']], render(el, ctx) {
    const d = CX.db, view = localStorage.getItem('consultia.consView') || 'grid';
    const counts = STATUS.map(s => d.consultants.filter(k => S.status(k) === s).length);
    el.innerHTML = CX.pageHeader('Consultants', d.consultants.length + ' consultants · availability as of ' + CX.fmtDate(CX.TODAY), CX.btn('Add consultant', 'btn-outline', 'id="addk"', 'user-plus') + CX.linkBtn('Assign consultant', '#/assignments/new', 'btn-primary', 'link')) +
      '<div class="grid g-4">' + STATUS.map((s, i) => '<button type="button" class="card clickable kpi" style="text-align:left" data-quick="' + s + '"><div class="top"><span class="row gap-6">' + dot(s) + s + '</span><span class="ib tone-' + CX.TONES[s] + '">' + I(['user-check', 'clock', 'link', 'calendar'][i], 16) + '</span></div><div class="t-kpi">' + counts[i] + '</div><div class="t-cap c-3">' + Math.round(counts[i] / d.consultants.length * 100) + '% of the bench</div></button>').join('') + '</div>' +
      CX.toolbar({ placeholder: 'Search name, title or skill…', filters: [{ key: 'status', label: 'Availability', value: ctx.query.status || '', options: STATUS }, { key: 'seniority', label: 'Seniority', options: SENIORITY }, { key: 'skill', label: 'Skill', options: d.skills.map(s => ({ value: s.id, label: s.name })) }],
        right: CX.seg([{ id: 'grid', icon: 'layout-grid', title: 'Card view' }, { id: 'table', icon: 'list', title: 'Table view' }], view, 'data-view') }) + '<div id="kt"></div>';
    const filter = (s) => d.consultants.filter(k => (!s.status || S.status(k) === s.status) && (!s.seniority || k.seniority === s.seniority) && (!s.skill || k.skills.some(x => x[0] === +s.skill)) &&
      (!s.q || (CX.fullName(k) + ' ' + k.title + ' ' + k.skills.map(x => CX.skillName(x[0])).join(' ')).toLowerCase().includes(s.q)));
    const host = CX.$('#kt', el); let t = null;
    const draw = (s) => {
      const rows = filter(s);
      if (view === 'grid') {
        t = null;
        host.innerHTML = rows.length ? '<div class="grid g-auto">' + rows.map(k => { const st = S.status(k), cur = S.currentAssignment(k), nf = S.nextFree(k); return '<a class="card clickable" href="#/consultants/' + k.id + '" style="text-decoration:none;color:inherit;border-top:3px solid ' + { Available: 'var(--status-success)', 'Partially available': 'var(--status-warning)', Assigned: 'var(--chart-1)', 'On leave': 'var(--status-neutral)' }[st] + '">' +
          '<div class="row between top">' + CX.avatar(CX.fullName(k), 'lg', k.id) + CX.badge(st) + '</div><div class="t-h3 mt-16">' + esc(CX.fullName(k)) + '</div><div class="t-sm c-2">' + esc(k.title) + ' · ' + k.seniority + '</div>' +
          '<div class="row wrap gap-6 mt-16">' + k.skills.slice(0, 4).map(x => CX.skillTag(x[0], x[1])).join('') + '</div><div class="divider mt-16"></div>' +
          '<div class="t-cap c-3 mt-16">' + (cur ? 'On <b class="c-2">' + esc(CX.find('missions', cur.missionId).title) + '</b> until ' + CX.fmtDate(cur.end, true) : st === 'On leave' ? esc(S.leaveOn(k, CX.TODAY)[2]) + ' until ' + CX.fmtDate(S.leaveOn(k, CX.TODAY)[1], true) : 'Free now') + (st !== 'Available' && nf ? ' · free from ' + CX.fmtDate(nf, true) : '') + '</div></a>'; }).join('') + '</div>'
          : '<div class="card">' + CX.empty('user-check', 'No consultants found', 'Try another filter.') + '</div>';
      } else if (!t) t = CX.table(host, { rows, noun: 'consultants', minWidth: 980, pageSize: 10, onRow: id => CX.go('#/consultants/' + id), emptyIcon: 'user-check', columns: [
        { key: 'last', label: 'Consultant', sortValue: CX.fullName, render: k => CX.person(CX.fullName(k), k.email, k.id) },
        { key: 'title', label: 'Title', render: k => '<div class="cell-title"><b class="nowrap" style="font-size:13px">' + esc(k.title) + '</b><span>' + k.seniority + ' · ' + k.experience + ' yrs</span></div>' },
        { key: 'status', label: 'Availability', sortValue: k => STATUS.indexOf(S.status(k)), render: k => CX.badge(S.status(k)) },
        { key: 'mission', label: 'Current mission', sortValue: k => { const c = S.currentAssignment(k); return c ? CX.find('missions', c.missionId).title : 'zz'; }, render: k => { const c = S.currentAssignment(k); return c ? '<div class="cell-title"><b class="nowrap" style="font-size:13px">' + esc(CX.find('missions', c.missionId).title) + '</b><span>until ' + CX.fmtDate(c.end, true) + '</span></div>' : '<span class="c-3">—</span>'; } },
        { key: 'util', label: 'Utilization (90d)', sortValue: k => S.utilization(k, CX.addDays(CX.TODAY, -90), CX.TODAY), render: k => { const u = S.utilization(k, CX.addDays(CX.TODAY, -90), CX.TODAY); return '<div class="row gap-8" style="min-width:120px">' + CX.progress(u, u >= 85 ? 'var(--status-success)' : u >= 50 ? 'var(--chart-1)' : 'var(--status-warning)') + '<span class="t-cap">' + u + '%</span></div>'; } },
        { key: 'dailyRate', label: 'Daily rate', cls: 'num', render: k => k.dailyRate + ' TND' },
        { key: '', label: '', sort: false, cls: 'actions-cell', render: k => CX.menu(CX.moreBtn(), [{ label: 'View profile', icon: 'eye', href: '#/consultants/' + k.id }, { label: 'Assign to mission', icon: 'link', href: '#/assignments/new?consultant=' + k.id }, { label: 'Add leave', icon: 'calendar', act: 'leave', id: k.id }]) }] });
      else t.setRows(rows);
    };
    const st = CX.bindToolbar(el, draw); draw(st());
    CX.on(el, 'click', '[data-view]', (e, b) => { localStorage.setItem('consultia.consView', b.dataset.view); CX.router.render(); });
    CX.on(el, 'click', '[data-quick]', (e, b) => { const sel = CX.$('[data-filter=status]', el); sel.value = sel.value === b.dataset.quick ? '' : b.dataset.quick; draw(st()); });
    CX.on(el, 'click', '[data-act="leave"]', (e, b) => CX.leaveModal(CX.find('consultants', b.dataset.id), () => CX.router.render()));
    CX.$('#addk', el).onclick = () => CX.consultantModal(null, (k) => CX.go('#/consultants/' + k.id));
  } });

  CX.consultantModal = function (k, after) {
    const isNew = !k;
    CX.modal({ title: isNew ? 'Add consultant' : 'Edit consultant', icon: 'user-check', size: 'lg', body: '<form novalidate class="form-grid">' +
      CX.f.input({ name: 'first', label: 'First name', value: k ? k.first : '', required: true }) + CX.f.input({ name: 'last', label: 'Last name', value: k ? k.last : '', required: true }) +
      CX.f.input({ name: 'email', label: 'Email', type: 'email', value: k ? k.email : '', required: true }) + CX.f.input({ name: 'phone', label: 'Phone', type: 'tel', value: k ? k.phone : '' }) +
      CX.f.input({ name: 'title', label: 'Title', value: k ? k.title : '', required: true }) + CX.f.select({ name: 'seniority', label: 'Seniority', value: k ? k.seniority : 'Confirmed', options: SENIORITY }) +
      CX.f.input({ name: 'location', label: 'Location', value: k ? k.location : 'Tunis', required: true }) + CX.f.input({ name: 'experience', label: 'Years of experience', type: 'number', value: k ? k.experience : 3, min: 0, max: 50, required: true }) +
      CX.f.input({ name: 'dailyRate', label: 'Daily rate (TND)', type: 'number', value: k ? k.dailyRate : 400, min: 50, max: 5000, required: true }) + '</form>' + (isNew ? '<p class="t-cap c-3" style="margin:0">Add skills from the profile after creating the consultant.</p>' : ''),
      actions: [{ label: 'Cancel', close: true }, { label: isNew ? 'Add consultant' : 'Save', cls: 'btn-primary', onClick: (close, root) => {
        const f = CX.$('form', root); if (!CX.validate(f)) return;
        const v = CX.formData(f), rec = k || { id: CX.nextId(CX.db.consultants), skills: [], leaves: [], joinedAt: CX.TODAY };
        Object.assign(rec, { first: v.first, last: v.last, email: v.email, phone: v.phone, title: v.title, seniority: v.seniority, location: v.location, experience: +v.experience, dailyRate: +v.dailyRate });
        if (isNew) CX.db.consultants.push(rec);
        CX.save(); close(); CX.toast(isNew ? 'Consultant added' : 'Consultant saved', CX.fullName(rec)); after(rec);
      } }] });
  };

  CX.leaveModal = function (k, after) {
    CX.modal({ title: 'Add unavailability', sub: esc(CX.fullName(k)), icon: 'calendar', body: '<form novalidate class="form-grid">' + CX.f.input({ name: 'from', label: 'From', type: 'date', value: CX.addDays(CX.TODAY, 7), required: true }) + CX.f.input({ name: 'to', label: 'To', type: 'date', value: CX.addDays(CX.TODAY, 11), required: true, attrs: ' data-after="from"' }) +
      CX.f.select({ name: 'reason', label: 'Reason', options: ['Annual leave', 'Sick leave', 'Training', 'Internal project', 'Other'], span: 'all' }) + '</form><div id="lv-warn"></div>',
      actions: [{ label: 'Cancel', close: true }, { label: 'Add', cls: 'btn-primary', onClick: (close, root) => {
        const f = CX.$('form', root);
        if (!CX.validate(f)) return;
        const clash = S.assignmentsOf(k.id).filter(a => CX.overlap(f.from.value, f.to.value, a.start, a.end));
        if (clash.length && !root.dataset.ack) { root.dataset.ack = '1'; CX.$('#lv-warn', root).innerHTML = '<div class="alert warning">' + I('alert', 16) + '<div>Overlaps ' + clash.map(a => '“' + esc(CX.find('missions', a.missionId).title) + '”').join(', ') + '. Click Add again to confirm — the mission manager will be notified.</div></div>'; return; }
        k.leaves.push([f.from.value, f.to.value, f.reason.value]); CX.save(); close(); CX.toast('Unavailability added', CX.fmtRange(f.from.value, f.to.value)); after();
      } }] });
  };

  CX.route('/consultants/:id', { nav: 'consultants', crumbs: c => { const k = CX.find('consultants', c.params.id); return k ? [['Consultant Staffing', '#/consultants'], ['Consultants', '#/consultants'], [CX.fullName(k)]] : null; }, render(el, ctx) {
    const k = CX.find('consultants', ctx.params.id), st = S.status(k), asg = S.assignmentsOf(k.id).slice().sort((a, b) => b.start.localeCompare(a.start)), tab = ctx.query.tab || 'overview';
    const util = S.utilization(k, CX.addDays(CX.TODAY, -90), CX.TODAY), cur = S.currentAssignment(k), nf = S.nextFree(k);
    el.innerHTML = '<a class="back-link" href="#/consultants">' + I('arrow-left', 16) + 'Back to consultants</a>' +
      '<div class="card p24"><div class="row between top wrap gap-16"><div class="row top gap-16">' + CX.avatar(CX.fullName(k), 'xl', k.id) + '<div class="col gap-6"><div class="row wrap gap-8"><h1 class="t-h1">' + esc(CX.fullName(k)) + '</h1>' + CX.badge(st) + '</div><div class="c-2">' + esc(k.title) + ' · ' + k.seniority + ' · ' + k.experience + ' years</div>' +
      '<div class="row wrap gap-16 t-sm c-3"><span class="row gap-4">' + I('map-pin', 14) + esc(k.location) + '</span><a class="row gap-4" href="mailto:' + esc(k.email) + '">' + I('mail', 14) + esc(k.email) + '</a><span class="row gap-4">' + I('phone', 14) + esc(k.phone) + '</span></div></div></div>' +
      '<div class="row wrap gap-8">' + CX.btn('Edit', 'btn-outline', 'id="edk"', 'edit') + CX.btn('Add leave', 'btn-outline', 'id="lvk"', 'calendar') + CX.linkBtn('Assign to mission', '#/assignments/new?consultant=' + k.id, 'btn-primary', 'link') + '</div></div>' +
      '<div class="grid g-4 mt-24">' + [['Current mission', cur ? '<a href="#/missions/' + cur.missionId + '">' + esc(CX.find('missions', cur.missionId).title) + '</a>' : '—'], ['Next available', nf ? (nf === CX.TODAY ? 'Now' : CX.fmtDate(nf)) : '—'], ['Utilization (90 days)', util + '%'], ['Daily rate', k.dailyRate + ' TND']].map(x => '<div class="stat"><span class="t-cap c-3">' + x[0] + '</span><span class="t-h3">' + x[1] + '</span></div>').join('') + '</div></div>' +
      CX.tabs([{ id: 'overview', label: 'Overview' }, { id: 'availability', label: 'Availability calendar' }, { id: 'history', label: 'Assignment history', count: asg.length }, { id: 'skills', label: 'Skills', count: k.skills.length }], tab) + '<div id="kb"></div>';
    const body = CX.$('#kb', el);
    if (tab === 'overview') {
      const fit = CX.db.missions.filter(m => m.status !== 'Completed').map(m => ({ m, r: S.match(m.skills, k.skills) })).sort((a, b) => b.r.score - a.r.score).slice(0, 4);
      body.innerHTML = '<div class="grid g-main-aside"><div class="stack"><div class="card">' + CX.cardHead('Upcoming & current assignments') + (asg.filter(a => a.end >= CX.TODAY).length ? asg.filter(a => a.end >= CX.TODAY).map(a => '<a class="list-item" style="color:inherit;text-decoration:none" href="#/assignments/' + a.id + '"><span class="ib ib-36 tone-brand">' + I('folder', 16) + '</span><div class="cell-title grow"><b>' + esc(CX.find('missions', a.missionId).title) + '</b><span>' + esc(a.role) + ' · ' + CX.fmtRange(a.start, a.end) + ' · ' + a.allocation + '%</span></div>' + (a.start <= CX.TODAY ? CX.badge('In progress', 'success') : CX.badge('Upcoming', 'info')) + '</a>').join('') : '<p class="t-sm c-3" style="margin:0">No current or upcoming assignment.</p>') + '</div>' +
        '<div class="card">' + CX.cardHead('Best-fit open missions', 'Skill match against mission requirements') + fit.map(x => '<div class="list-item"><div class="cell-title grow"><a href="#/missions/' + x.m.id + '"><b>' + esc(x.m.title) + '</b></a><span>' + esc(CX.find('clients', x.m.clientId).name) + ' · ' + CX.fmtRange(x.m.start, x.m.end) + '</span></div>' + CX.matchBar(x.r.score) + '</div>').join('') + '</div></div>' +
        '<div class="stack"><div class="card">' + CX.cardHead('Skills', null, '<a class="t-sm fw-500" href="#/consultants/' + k.id + '?tab=skills">Manage</a>') + '<div class="row wrap gap-6">' + k.skills.map(s => CX.skillTag(s[0], s[1])).join('') + '</div></div>' +
        '<div class="card">' + CX.cardHead('Unavailability') + ((k.leaves || []).length ? k.leaves.map((l, i) => '<div class="list-item"><span class="ib ib-28 tone-neutral">' + I('calendar', 14) + '</span><div class="cell-title grow"><b style="font-size:13px">' + esc(l[2]) + '</b><span>' + CX.fmtRange(l[0], l[1]) + '</span></div><button type="button" class="icon-btn ghost xs" data-rm-leave="' + i + '" aria-label="Remove">' + I('trash', 14) + '</button></div>').join('') : '<p class="t-sm c-3" style="margin:0">No leave planned.</p>') + '</div></div></div>';
    } else if (tab === 'availability') {
      const ym = ctx.query.month || CX.TODAY.slice(0, 7), [Y, M] = ym.split('-').map(Number);
      const first = new Date(Y, M - 1, 1), start = new Date(Y, M - 1, 1 - (first.getDay() + 6) % 7);
      const prev = M === 1 ? (Y - 1) + '-12' : Y + '-' + String(M - 1).padStart(2, '0'), next = M === 12 ? (Y + 1) + '-01' : Y + '-' + String(M + 1).padStart(2, '0');
      let cells = '';
      for (let i = 0; i < 42; i++) {
        const dt = new Date(start); dt.setDate(start.getDate() + i); const iso = CX.iso(dt), s = S.status(k, iso), we = dt.getDay() === 0 || dt.getDay() === 6;
        const a = S.currentAssignment(k, iso), lv = S.leaveOn(k, iso);
        cells += '<div class="day ' + (dt.getMonth() !== M - 1 ? 'out ' : '') + (iso === CX.TODAY ? 'today ' : '') + (we ? '' : s === 'Available' ? 'free' : s === 'On leave' ? 'off' : 'busy') + '" title="' + CX.fmtDate(iso) + ': ' + s + '"><span class="n">' + dt.getDate() + '</span>' +
          (we ? '' : lv ? '<span class="t-cap c-3 truncate">' + esc(lv[2]) + '</span>' : a ? '<span class="t-cap c-brand truncate">' + esc(CX.find('missions', a.missionId).title) + '</span>' : '<span class="t-cap c-success">Free</span>') + '</div>';
      }
      body.innerHTML = '<div class="card p0"><div class="row between wrap" style="padding:16px 20px"><div class="row gap-8"><a class="icon-btn sm" href="#/consultants/' + k.id + '?tab=availability&month=' + prev + '" aria-label="Previous month">' + I('chevron-left', 16) + '</a><a class="icon-btn sm" href="#/consultants/' + k.id + '?tab=availability&month=' + next + '" aria-label="Next month">' + I('chevron-right', 16) + '</a><span class="t-h3">' + CX.MON[M - 1] + ' ' + Y + '</span></div>' +
        '<div class="legend"><span><i style="background:var(--status-success)"></i>Available</span><span><i style="background:var(--chart-1)"></i>Assigned</span><span><i style="background:var(--status-neutral)"></i>Unavailable</span></div></div>' +
        '<div class="cal">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => '<div class="dow">' + x + '</div>').join('') + cells + '</div></div>';
    } else if (tab === 'history') {
      body.innerHTML = '<div id="kh"></div>';
      CX.table(CX.$('#kh', body), { rows: asg, noun: 'assignments', minWidth: 760, onRow: id => CX.go('#/assignments/' + id), emptyIcon: 'link', emptyTitle: 'No assignments yet', emptyText: 'Assign this consultant to a mission.', columns: [
        { key: 'mission', label: 'Mission', sortValue: a => CX.find('missions', a.missionId).title, render: a => { const m = CX.find('missions', a.missionId); return '<div class="cell-title"><b>' + esc(m.title) + '</b><span>' + esc(CX.find('clients', m.clientId).name) + '</span></div>'; } },
        { key: 'role', label: 'Role' },
        { key: 'start', label: 'Period', render: a => '<span class="nowrap">' + CX.fmtRange(a.start, a.end) + '</span>' },
        { key: 'allocation', label: 'Allocation', render: a => a.allocation + '%' },
        { key: 'state', label: 'State', sortValue: a => a.end, render: a => a.end < CX.TODAY ? CX.badge('Completed', 'neutral') : a.start > CX.TODAY ? CX.badge('Upcoming', 'info') : CX.badge('In progress', 'success') }] });
    } else {
      body.innerHTML = '<div class="card" style="max-width:860px">' + CX.cardHead('Skill management', 'Levels are used to match this consultant to missions') + '<div id="kse"></div><div class="form-actions mt-16"><button type="button" class="btn btn-primary" id="kss">' + I('check', 16) + 'Save skills</button></div></div>';
      const ed = CX.skillEditor(CX.$('#kse', el), k.skills, { requirement: false });
      CX.$('#kss', el).onclick = () => { if (!ed.validate(1)) return; k.skills = ed.get(); CX.save(); CX.toast('Skills updated', CX.fullName(k)); };
    }
    CX.on(el, 'click', '[data-tab]', (e, b) => CX.go('#/consultants/' + k.id + (b.dataset.tab === 'overview' ? '' : '?tab=' + b.dataset.tab)));
    CX.$('#edk', el).onclick = () => CX.consultantModal(k, () => CX.router.render());
    CX.$('#lvk', el).onclick = () => CX.leaveModal(k, () => CX.router.render());
    CX.on(el, 'click', '[data-rm-leave]', (e, b) => CX.confirm({ title: 'Remove this unavailability?', confirmLabel: 'Remove', danger: true, text: esc(k.leaves[+b.dataset.rmLeave][2]) + ' · ' + CX.fmtRange(k.leaves[+b.dataset.rmLeave][0], k.leaves[+b.dataset.rmLeave][1]), onConfirm: () => { k.leaves.splice(+b.dataset.rmLeave, 1); CX.save(); CX.toast('Unavailability removed', null, 'info'); CX.router.render(); } }));
  } });
})();
