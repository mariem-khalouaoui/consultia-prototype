/* Clients & Projects › Clients — directory (table / cards), details, add/edit. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const INDUSTRIES = ['Technology', 'Banking', 'Healthcare', 'Retail', 'Telecom', 'Energy', 'Logistics', 'Education', 'Insurance', 'Public sector'];
  const missionsOf = (id) => CX.db.missions.filter(m => m.clientId === id);
  const reviewsOf = (id) => CX.db.reviews.filter(r => r.clientId === id);
  const logo = (c, size) => '<span class="ib ' + (size || 'ib-36') + ' tone-' + ['brand', 'accent', 'info', 'success', 'warning'][c.id % 5] + '" style="font-weight:600;font-size:13px">' + esc(CX.initials(c.name)) + '</span>';
  CX.clientLogo = logo;

  CX.route('/clients', { nav: 'clients', crumbs: [['Clients & Projects', '#/clients'], ['Clients']], render(el) {
    const d = CX.db, view = localStorage.getItem('consultia.clientView') || 'table';
    el.innerHTML = CX.pageHeader('Clients', d.clients.length + ' client accounts · ' + d.clients.filter(c => c.status === 'Active').length + ' active', CX.btn('Export', 'btn-outline', 'id="clx"', 'download') + CX.linkBtn('Add client', '#/clients/new', 'btn-primary', 'plus')) +
      '<div class="grid g-4">' + CX.kpi('Active clients', d.clients.filter(c => c.status === 'Active').length, 'building', '+2', 'this year') + CX.kpi('Active missions', d.missions.filter(m => m.status === 'Active').length, 'folder', null, 'In delivery', 'info') +
      CX.kpi('Avg. satisfaction', S.reviewStats().overall + ' / 5', 'star', '+0.2', 'vs last quarter', 'warning') + CX.kpi('Prospects', d.clients.filter(c => c.status === 'Prospect').length, 'trending-up', null, 'In pipeline', 'accent') + '</div>' +
      CX.toolbar({ placeholder: 'Search clients, contacts, cities…', filters: [{ key: 'industry', label: 'Industry', options: INDUSTRIES }, { key: 'status', label: 'Status', options: ['Active', 'Prospect', 'Inactive'] }],
        right: CX.seg([{ id: 'table', icon: 'list', title: 'Table view' }, { id: 'grid', icon: 'layout-grid', title: 'Card view' }], view, 'data-view') }) + '<div id="clt"></div>';
    const filter = (s) => d.clients.filter(c => (!s.industry || c.industry === s.industry) && (!s.status || c.status === s.status) && (!s.q || (c.name + ' ' + c.contact + ' ' + c.city + ' ' + c.industry).toLowerCase().includes(s.q)));
    const host = CX.$('#clt', el); let t = null;
    const draw = (s) => {
      const rows = filter(s);
      if (view === 'grid') {
        host.innerHTML = rows.length ? '<div class="grid g-auto">' + rows.map(c => { const ms = missionsOf(c.id), rs = S.reviewStats(reviewsOf(c.id)); return '<a class="card clickable" href="#/clients/' + c.id + '" style="text-decoration:none;color:inherit"><div class="row between top">' + logo(c, 'ib-48') + CX.badge(c.status) + '</div>' +
          '<div class="t-h3 mt-16">' + esc(c.name) + '</div><div class="t-sm c-2">' + esc(c.industry) + ' · ' + esc(c.city) + '</div><div class="divider mt-16"></div>' +
          '<div class="grid g-3 mt-16">' + [['Missions', ms.length], ['Active', ms.filter(m => m.status === 'Active').length], ['Rating', rs.count ? rs.overall : '—']].map(x => '<div class="stat"><span class="t-cap c-3">' + x[0] + '</span><b class="tnum">' + x[1] + '</b></div>').join('') + '</div>' +
          '<div class="row gap-8 mt-16 t-sm c-2">' + CX.avatar(c.contact, 'xs', c.id) + esc(c.contact) + '</div></a>'; }).join('') + '</div>' : '<div class="card">' + CX.empty('building', 'No clients found', 'Try another search.') + '</div>';
        t = null;
      } else if (!t) t = CX.table(host, { rows, noun: 'clients', minWidth: 900, onRow: id => CX.go('#/clients/' + id), emptyIcon: 'building', columns: [
        { key: 'name', label: 'Client', render: c => '<div class="row gap-12">' + logo(c) + '<div class="cell-title"><b class="nowrap">' + esc(c.name) + '</b><span>' + esc(c.website) + '</span></div></div>' },
        { key: 'industry', label: 'Industry' },
        { key: 'contact', label: 'Main contact', render: c => '<div class="cell-title"><b class="nowrap" style="font-size:13px">' + esc(c.contact) + '</b><span>' + esc(c.role) + '</span></div>' },
        { key: 'city', label: 'Location', cls: 'hide-xl', render: c => esc(c.city) + ', ' + esc(c.country) },
        { key: 'missions', label: 'Missions', cls: 'num', sortValue: c => missionsOf(c.id).length, render: c => { const m = missionsOf(c.id); return m.length + (m.filter(x => x.status === 'Active').length ? ' <span class="t-cap c-success">(' + m.filter(x => x.status === 'Active').length + ' active)</span>' : ''); } },
        { key: 'rating', label: 'Satisfaction', sortValue: c => S.reviewStats(reviewsOf(c.id)).overall, render: c => { const r = S.reviewStats(reviewsOf(c.id)); return r.count ? '<span class="row gap-6">' + CX.stars(r.overall, 12) + '<span class="t-cap">' + r.overall + '</span></span>' : '<span class="c-3 t-cap">No reviews</span>'; } },
        { key: 'status', label: 'Status', render: c => CX.badge(c.status) },
        { key: '', label: '', sort: false, cls: 'actions-cell', render: c => CX.menu(CX.moreBtn('Actions for ' + c.name), [{ label: 'View details', icon: 'eye', href: '#/clients/' + c.id }, { label: 'Edit', icon: 'edit', href: '#/clients/' + c.id + '/edit' }, { label: 'New mission', icon: 'folder', href: '#/missions/new?client=' + c.id }, { label: 'Add review', icon: 'star', href: '#/reviews/new?client=' + c.id }, '-', { label: 'Delete', icon: 'trash', act: 'del', id: c.id, danger: true }]) }] });
      else t.setRows(rows);
    };
    const st = CX.bindToolbar(el, draw); draw(st());
    CX.on(el, 'click', '[data-view]', (e, b) => { localStorage.setItem('consultia.clientView', b.dataset.view); CX.router.render(); });
    CX.on(el, 'click', '[data-act="del"]', (e, b) => CX.deleteClient(CX.find('clients', b.dataset.id)));
    CX.$('#clx', el).onclick = () => { const rows = filter(st()); CX.downloadCSV('clients.csv', ['Name', 'Industry', 'Contact', 'Role', 'Email', 'Phone', 'City', 'Country', 'Status', 'Missions'], rows.map(c => [c.name, c.industry, c.contact, c.role, c.email, c.phone, c.city, c.country, c.status, missionsOf(c.id).length])); CX.toast('Export ready', rows.length + ' clients exported.'); };
  } });

  CX.deleteClient = (c) => {
    const ms = missionsOf(c.id);
    if (ms.some(m => m.status !== 'Completed')) return CX.modal({ title: 'Client has open missions', icon: 'alert', tone: 'warning', body: '<p class="c-2" style="margin:0"><b>' + esc(c.name) + '</b> has ' + ms.filter(m => m.status !== 'Completed').length + ' planned or active mission(s). Complete or delete them before deleting the client, or mark the client as inactive.</p>',
      actions: [{ label: 'Close', close: true }, { label: 'Mark as inactive', cls: 'btn-primary', onClick: (close) => { c.status = 'Inactive'; CX.save(); close(); CX.toast('Client marked inactive', c.name); CX.router.render(); } }] });
    CX.confirm({ title: 'Delete ' + c.name + '?', danger: true, confirmLabel: 'Delete client', text: 'This removes the client, its ' + ms.length + ' completed mission(s), their assignments and ' + reviewsOf(c.id).length + ' review(s). This cannot be undone.',
      onConfirm: () => { const d = CX.db, ids = ms.map(m => m.id); d.clients = d.clients.filter(x => x.id !== c.id); d.missions = d.missions.filter(m => m.clientId !== c.id); d.assignments = d.assignments.filter(a => !ids.includes(a.missionId)); d.reviews = d.reviews.filter(r => r.clientId !== c.id); CX.save(); CX.toast('Client deleted', c.name, 'info'); CX.go('#/clients'); } });
  };

  CX.route('/clients/:id', { nav: 'clients', crumbs: c => { const x = CX.find('clients', c.params.id); return x ? [['Clients & Projects', '#/clients'], ['Clients', '#/clients'], [x.name]] : null; }, render(el, ctx) {
    const c = CX.find('clients', ctx.params.id), ms = missionsOf(c.id), rv = reviewsOf(c.id), rs = S.reviewStats(rv);
    const consultants = new Set(CX.db.assignments.filter(a => ms.some(m => m.id === a.missionId)).map(a => a.consultantId));
    el.innerHTML = '<a class="back-link" href="#/clients">' + I('arrow-left', 16) + 'Back to clients</a>' +
      '<div class="card p24"><div class="row between top wrap gap-16"><div class="row gap-16">' + logo(c, 'ib-48') + '<div class="col gap-4"><div class="row gap-8 wrap"><h1 class="t-h1">' + esc(c.name) + '</h1>' + CX.badge(c.status) + '</div><div class="c-2">' + esc(c.industry) + ' · client since ' + CX.fmtDate(c.since) + '</div></div></div>' +
      '<div class="row wrap gap-8">' + CX.menu(CX.btn('', 'btn-outline', 'data-dd aria-label="More actions"', 'more'), [{ label: 'Add review', icon: 'star', href: '#/reviews/new?client=' + c.id }, '-', { label: 'Delete client', icon: 'trash', act: 'del', danger: true }]) + CX.linkBtn('Edit', '#/clients/' + c.id + '/edit', 'btn-outline', 'edit') + CX.linkBtn('New mission', '#/missions/new?client=' + c.id, 'btn-primary', 'plus') + '</div></div>' +
      '<div class="grid g-4 mt-24">' + [['Missions', ms.length], ['Active missions', ms.filter(m => m.status === 'Active').length], ['Consultants involved', consultants.size], ['Satisfaction', rs.count ? rs.overall + ' / 5' : '—']].map(x => '<div class="stat"><span class="t-cap c-3">' + x[0] + '</span><span class="t-h3 tnum">' + x[1] + '</span></div>').join('') + '</div></div>' +
      '<div class="grid g-main-aside"><div class="stack"><div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('Missions', CX.plural(ms.length, 'mission'), '<a class="t-sm fw-500" href="#/missions/new?client=' + c.id + '">Add mission</a>') + '</div><div id="cm"></div></div>' +
      '<div class="card">' + CX.cardHead('Reviews', rs.count ? rs.count + ' reviews · ' + rs.satisfaction + '% satisfied' : 'No reviews yet', '<a class="t-sm fw-500" href="#/reviews/new?client=' + c.id + '">Add review</a>') +
      (rv.length ? rv.slice(0, 3).map(r => '<a class="list-item" style="color:inherit;text-decoration:none;align-items:flex-start" href="#/reviews/' + r.id + '"><div class="col gap-4 grow"><div class="row gap-8">' + CX.stars(r.overall) + '<span class="t-cap c-3">' + CX.fmtDate(r.date) + ' · ' + esc(CX.find('missions', r.missionId).title) + '</span></div><div class="t-sm c-2">“' + esc(r.comment) + '”</div></div></a>').join('') : '<p class="t-sm c-3" style="margin:0">Collect feedback once a mission is underway.</p>') + '</div></div>' +
      '<div class="stack"><div class="card">' + CX.cardHead('Main contact') + CX.person(c.contact, c.role, c.id, 'md') + '<div class="col gap-12 mt-16">' + CX.kv('Email', '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>') + CX.kv('Phone', esc(c.phone)) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Company') + '<div class="col gap-12">' + CX.kv('Industry', esc(c.industry)) + CX.kv('Address', esc(c.address)) + CX.kv('City', esc(c.city) + ', ' + esc(c.country)) + CX.kv('Website', '<a href="https://' + esc(c.website) + '" target="_blank" rel="noopener noreferrer">' + esc(c.website) + '</a>') + CX.kv('Client since', CX.fmtDate(c.since)) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Notes') + '<p class="t-sm c-2" style="margin:0">' + (c.notes ? esc(c.notes) : 'No notes.') + '</p></div></div></div>';
    CX.table(CX.$('#cm', el), { rows: ms, noFoot: ms.length <= 8, minWidth: 480, onRow: id => CX.go('#/missions/' + id), emptyIcon: 'folder', emptyTitle: 'No missions yet', emptyText: 'Create the first mission for this client.', columns: [
      { key: 'title', label: 'Mission', render: m => '<b class="c-1" style="color:var(--text-primary)">' + esc(m.title) + '</b>' },
      { key: 'status', label: 'Status', render: m => CX.badge(m.status) },
      { key: 'start', label: 'Period', render: m => '<span class="nowrap">' + CX.fmtDate(m.start, true) + ' – ' + CX.fmtDate(m.end, true) + '</span>' },
      { key: 'team', label: 'Team', sort: false, render: m => { const t = S.team(m.id); return '<span class="t-cap">' + t.length + '/' + m.consultantsRequired + '</span>'; } }] });
    CX.on(el, 'click', '[data-act="del"]', () => CX.deleteClient(c));
  } });

  function form(el, c, q) {
    const isNew = !c;
    c = c || { name: '', industry: 'Technology', contact: '', role: '', email: '', phone: '', address: '', city: '', country: 'Tunisia', website: '', status: 'Active', notes: '' };
    el.innerHTML = CX.pageHeader(isNew ? 'Add client' : 'Edit client', isNew ? 'Register a new client account.' : esc(c.name), '', [isNew ? '#/clients' : '#/clients/' + c.id, isNew ? 'Back to clients' : 'Back to client']) +
      '<form id="clf" novalidate class="stack" style="max-width:880px"><div class="card"><div class="form-section">' + CX.cardHead('Company') + '<div class="form-grid">' +
      CX.f.input({ name: 'name', label: 'Company name', value: c.name, required: true, span: 'all' }) + CX.f.select({ name: 'industry', label: 'Industry', value: c.industry, options: INDUSTRIES }) + CX.f.select({ name: 'status', label: 'Status', value: c.status, options: ['Active', 'Prospect', 'Inactive'] }) +
      CX.f.input({ name: 'website', label: 'Website', value: c.website, icon: 'globe', placeholder: 'company.com' }) + CX.f.input({ name: 'address', label: 'Address', value: c.address }) +
      CX.f.input({ name: 'city', label: 'City', value: c.city, required: true }) + CX.f.input({ name: 'country', label: 'Country', value: c.country, required: true }) + '</div></div></div>' +
      '<div class="card"><div class="form-section">' + CX.cardHead('Main contact') + '<div class="form-grid">' +
      CX.f.input({ name: 'contact', label: 'Full name', value: c.contact, required: true }) + CX.f.input({ name: 'role', label: 'Role', value: c.role, placeholder: 'e.g. CTO' }) +
      CX.f.input({ name: 'email', label: 'Email', type: 'email', value: c.email, required: true, icon: 'mail' }) + CX.f.input({ name: 'phone', label: 'Phone', type: 'tel', value: c.phone, icon: 'phone' }) +
      CX.f.textarea({ name: 'notes', label: 'Internal notes', value: c.notes, rows: 3, span: 'all' }) + '</div></div></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="' + (isNew ? '#/clients' : '#/clients/' + c.id) + '">Cancel</a><button class="btn btn-primary" type="submit">' + I('check', 16) + (isNew ? 'Create client' : 'Save changes') + '</button></div></form>';
    const f = CX.$('#clf', el); CX.liveClear(f);
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!CX.validate(f, fail => { const n = f.name.value.trim().toLowerCase(); if (n && CX.db.clients.some(x => x.name.toLowerCase() === n && x !== c)) fail(f.name, 'A client with this name already exists.'); })) return CX.toast('Please fix the highlighted fields', null, 'danger');
      const v = CX.formData(f), rec = isNew ? { id: CX.nextId(CX.db.clients), since: CX.TODAY } : c;
      Object.assign(rec, v, { website: v.website.replace(/^https?:\/\//, '') });
      if (isNew) CX.db.clients.unshift(rec);
      CX.save(); CX.toast(isNew ? 'Client created' : 'Client saved', rec.name); CX.go('#/clients/' + rec.id);
    });
  }
  CX.route('/clients/new', { nav: 'clients', crumbs: [['Clients & Projects', '#/clients'], ['Clients', '#/clients'], ['Add client']], render: (el, ctx) => form(el, null, ctx.query) });
  CX.route('/clients/:id/edit', { nav: 'clients', crumbs: c => { const x = CX.find('clients', c.params.id); return x ? [['Clients', '#/clients'], [x.name, '#/clients/' + x.id], ['Edit']] : null; }, render: (el, ctx) => form(el, CX.find('clients', ctx.params.id)) });
})();
