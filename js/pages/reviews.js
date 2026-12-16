/* Client Reviews — dashboard + list, details, add review, Performance Overview. Criteria: work quality, respect of deadlines, communication, overall satisfaction. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const CRIT = S.CRITERIA;
  const score = (v) => '<span class="row gap-6 nowrap">' + CX.stars(v, 12) + '<span class="t-cap fw-500">' + v + '</span></span>';

  function critCards(st) {
    return '<div class="grid g-4">' + CRIT.map((c, i) => '<div class="card kpi"><div class="top"><span>' + c[1] + '</span><span class="ib tone-' + ['brand', 'info', 'accent', 'warning'][i] + '">' + I(['award', 'clock', 'message', 'star'][i], 16) + '</span></div><div class="t-kpi">' + st[c[0]].toFixed(1) + '<span class="t-sm c-3"> / 5</span></div>' + CX.stars(st[c[0]]) + '</div>').join('') + '</div>';
  }

  CX.route('/reviews', { nav: 'reviews', crumbs: [['Client Reviews', '#/reviews'], ['Reviews']], render(el, ctx) {
    const d = CX.db, st = S.reviewStats();
    el.innerHTML = CX.pageHeader('Client Reviews', st.count + ' reviews · average satisfaction ' + st.overall + ' / 5 · ' + st.satisfaction + '% of clients rate us 4★ or more', CX.btn('Export', 'btn-outline', 'id="rx"', 'download') + CX.linkBtn('Performance', '#/performance', 'btn-outline', 'activity') + CX.linkBtn('Add review', '#/reviews/new', 'btn-primary', 'plus')) +
      critCards(st) +
      '<div class="grid g-2-1"><div class="col gap-16">' + CX.toolbar({ placeholder: 'Search comments, clients, missions…', filters: [{ key: 'client', label: 'Client', value: ctx.query.client || '', options: d.clients.map(c => ({ value: c.id, label: c.name })) }, { key: 'rating', label: 'Rating', options: [5, 4, 3, 2, 1].map(n => ({ value: n, label: n + ' stars' })) }] }) + '<div id="rt"></div></div>' +
      '<div class="stack"><div class="card">' + CX.cardHead('Rating distribution', 'Overall satisfaction') + '<div class="row gap-16" style="align-items:center"><div class="col" style="align-items:center"><div class="t-display tnum">' + st.overall.toFixed(1) + '</div>' + CX.stars(st.overall, 16) + '<div class="t-cap c-3 mt-4">' + st.count + ' reviews</div></div><div class="grow">' +
      CX.chart.hbars(st.dist.map(x => ({ label: x.n + ' ★', value: x.count, color: x.n >= 4 ? 'var(--status-success)' : x.n === 3 ? 'var(--status-warning)' : 'var(--status-danger)' })), { max: Math.max(1, ...st.dist.map(x => x.count)) }) + '</div></div></div>' +
      '<div class="card">' + CX.cardHead('Needs attention', 'Reviews below 4★') + (d.reviews.filter(r => r.overall < 4).length ? d.reviews.filter(r => r.overall < 4).map(r => '<a class="list-item" style="color:inherit;text-decoration:none" href="#/reviews/' + r.id + '"><span class="ib ib-28 tone-warning">' + I('alert', 14) + '</span><div class="cell-title grow"><b class="truncate">' + esc(CX.find('missions', r.missionId).title) + '</b><span>' + esc(CX.find('clients', r.clientId).name) + ' · ' + CX.fmtDate(r.date, true) + '</span></div>' + score(r.overall) + '</a>').join('') : '<p class="t-sm c-3" style="margin:0">Every review is 4★ or above.</p>') + '</div></div></div>';
    const filter = (s) => d.reviews.filter(r => (!s.client || r.clientId === +s.client) && (!s.rating || r.overall === +s.rating) && (!s.q || (r.comment + ' ' + CX.find('clients', r.clientId).name + ' ' + CX.find('missions', r.missionId).title).toLowerCase().includes(s.q)));
    const stt = () => ({ q: CX.$('[data-q]', el).value.trim().toLowerCase(), client: CX.$('[data-filter=client]', el).value, rating: CX.$('[data-filter=rating]', el).value });
    const t = CX.table(CX.$('#rt', el), { rows: filter(stt()), sort: 'date', dir: -1, noun: 'reviews', minWidth: 620, onRow: id => CX.go('#/reviews/' + id), emptyIcon: 'star', columns: [
      { key: 'client', label: 'Client / mission', sortValue: r => CX.find('clients', r.clientId).name, render: r => '<div class="row gap-12">' + CX.clientLogo(CX.find('clients', r.clientId)) + '<div class="cell-title"><b class="nowrap">' + esc(CX.find('clients', r.clientId).name) + '</b><span class="nowrap">' + esc(CX.find('missions', r.missionId).title) + '</span></div></div>' },
      { key: 'overall', label: 'Overall', render: r => score(r.overall) },
      { key: 'quality', label: 'Quality · Deadl. · Comm.', render: r => '<span class="tnum nowrap">' + r.quality + ' · ' + r.deadlines + ' · ' + r.communication + '</span>' },
      { key: 'date', label: 'Date', render: r => '<span class="nowrap">' + CX.fmtDate(r.date, true) + '</span>' }] });
    CX.bindToolbar(el, s => t.setRows(filter(s)));
    CX.$('#rx', el).onclick = () => { const rows = filter(stt()); CX.downloadCSV('client-reviews.csv', ['Date', 'Client', 'Mission', 'Reviewer', 'Work quality', 'Deadlines', 'Communication', 'Overall', 'Comment'], rows.map(r => [r.date, CX.find('clients', r.clientId).name, CX.find('missions', r.missionId).title, r.reviewer, r.quality, r.deadlines, r.communication, r.overall, r.comment])); CX.toast('Export ready', rows.length + ' reviews exported.'); };
  } });

  CX.route('/reviews/:id', { nav: 'reviews', crumbs: c => CX.find('reviews', c.params.id) ? [['Client Reviews', '#/reviews'], ['Reviews', '#/reviews'], ['Review details']] : null, render(el, ctx) {
    const r = CX.find('reviews', ctx.params.id), c = CX.find('clients', r.clientId), m = CX.find('missions', r.missionId), team = S.team(m.id);
    const others = CX.db.reviews.filter(x => x.clientId === c.id && x.id !== r.id);
    el.innerHTML = CX.pageHeader('Review — ' + m.title, '<span class="row wrap gap-8">' + CX.stars(r.overall, 16) + '<span class="t-sm">' + esc(c.name) + ' · ' + CX.fmtDate(r.date) + '</span></span>', CX.btn('Delete', 'btn-ghost', 'id="del"', 'trash') + CX.btn('Edit', 'btn-outline', 'id="edit"', 'edit'), ['#/reviews', 'Back to reviews']) +
      '<div class="grid g-main-aside"><div class="stack"><div class="card"><div class="row top gap-16">' + CX.avatar(r.reviewer, 'md', r.id) + '<div class="col gap-8 grow"><div><b>' + esc(r.reviewer) + '</b><div class="t-cap c-3">' + esc(c.contact === r.reviewer ? c.role : 'Client representative') + ' · ' + esc(c.name) + '</div></div><blockquote class="t-body-lg" style="margin:0;padding-left:16px;border-left:3px solid var(--chart-2)">“' + esc(r.comment) + '”</blockquote></div></div></div>' +
      '<div class="card">' + CX.cardHead('Scores by criterion') + '<div class="col gap-16">' + CRIT.map(cr => '<div class="row wrap gap-16"><span class="t-sm fw-500 crit-lbl">' + cr[1] + '</span>' + CX.progress(r[cr[0]] / 5 * 100, r[cr[0]] >= 4 ? 'var(--status-success)' : r[cr[0]] === 3 ? 'var(--status-warning)' : 'var(--status-danger)') + score(r[cr[0]]) + '</div>').join('') + '</div></div></div>' +
      '<div class="stack"><div class="card">' + CX.cardHead('Mission', null, '<a class="t-sm fw-500" href="#/missions/' + m.id + '">Open</a>') + '<div class="col gap-12">' + CX.kv('Client', '<a href="#/clients/' + c.id + '">' + esc(c.name) + '</a>') + CX.kv('Status', CX.badge(m.status)) + CX.kv('Period', CX.fmtRange(m.start, m.end)) + '</div>' +
      '<div class="t-overline c-3 mt-16">Team</div>' + (team.length ? team.map(a => '<div class="list-item">' + CX.person(CX.fullName(a.consultant), a.role, a.consultant.id, 'sm', '#/consultants/' + a.consultant.id) + '</div>').join('') : '<p class="t-sm c-3">No team recorded.</p>') + '</div>' +
      '<div class="card">' + CX.cardHead('Other reviews from ' + c.name) + (others.length ? others.map(x => '<a class="list-item" style="color:inherit;text-decoration:none" href="#/reviews/' + x.id + '"><div class="cell-title grow"><b class="truncate">' + esc(CX.find('missions', x.missionId).title) + '</b><span>' + CX.fmtDate(x.date) + '</span></div>' + score(x.overall) + '</a>').join('') : '<p class="t-sm c-3" style="margin:0">This is the only review.</p>') + '</div></div></div>';
    CX.$('#del', el).onclick = () => CX.confirm({ title: 'Delete this review?', danger: true, confirmLabel: 'Delete review', text: 'The review from ' + esc(c.name) + ' will be permanently removed.', onConfirm: () => { CX.db.reviews = CX.db.reviews.filter(x => x.id !== r.id); CX.save(); CX.toast('Review deleted', null, 'info'); CX.go('#/reviews'); } });
    CX.$('#edit', el).onclick = () => CX.go('#/reviews/' + r.id + '/edit');
  } });

  function form(el, r, q) {
    const d = CX.db, isNew = !r;
    const preM = q.mission ? CX.find('missions', q.mission) : null;
    r = r || { clientId: preM ? preM.clientId : +(q.client || 0) || '', missionId: preM ? preM.id : '', quality: 0, deadlines: 0, communication: 0, overall: 0, reviewer: '', comment: '', date: CX.TODAY };
    el.innerHTML = CX.pageHeader(isNew ? 'Add client review' : 'Edit review', 'Rate the mission on the four satisfaction criteria.', '', [isNew ? '#/reviews' : '#/reviews/' + r.id, isNew ? 'Back to reviews' : 'Back to review']) +
      '<form id="rf" novalidate class="grid g-main-aside"><div class="stack"><div class="card"><div class="form-section">' + CX.cardHead('Mission') + '<div class="form-grid">' +
      CX.f.select({ name: 'clientId', label: 'Client', required: true, placeholder: 'Select a client', value: r.clientId, options: d.clients.map(c => ({ value: c.id, label: c.name })) }) +
      CX.f.select({ name: 'missionId', label: 'Mission', required: true, placeholder: 'Select a client first', value: r.missionId, options: [] }) +
      CX.f.input({ name: 'reviewer', label: 'Reviewer (client side)', value: r.reviewer, required: true }) + CX.f.input({ name: 'date', label: 'Review date', type: 'date', value: r.date, required: true, max: CX.TODAY }) + '</div></div></div>' +
      '<div class="card"><div class="form-section">' + CX.cardHead('Ratings', 'Click the stars — 1 (poor) to 5 (excellent)') +
      CRIT.map(c => '<div class="setting-row"><div><div class="fw-500">' + c[1] + ' <span class="c-danger">*</span></div><div class="t-cap c-3">' + { quality: 'Technical quality of the deliverables', deadlines: 'Milestones delivered on time', communication: 'Reporting, responsiveness, transparency', overall: 'Would the client work with us again?' }[c[0]] + '</div></div>' +
        '<div class="row gap-8"><div class="stars-input" data-stars="' + c[0] + '" role="radiogroup" aria-label="' + c[1] + '">' + [1, 2, 3, 4, 5].map(n => '<button type="button" data-v="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">' + CX.starIcon(true, 24) + '</button>').join('') + '</div><span class="t-sm fw-500 tnum" data-val="' + c[0] + '" style="width:28px">—</span></div></div>').join('') +
      '<div class="err c-danger t-cap" id="st-err" hidden>Rate all four criteria.</div>' + CX.f.textarea({ name: 'comment', label: 'Client comment', value: r.comment, rows: 4, required: true, minlength: 10 }) + '</div></div></div>' +
      '<div class="stack" style="position:sticky;top:88px"><div class="card"><div class="t-h4">Summary</div><div id="sum" class="mt-16"></div></div>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="' + (isNew ? '#/reviews' : '#/reviews/' + r.id) + '">Cancel</a><button class="btn btn-primary" type="submit">' + I('check', 16) + (isNew ? 'Submit review' : 'Save changes') + '</button></div></div></form>';
    const f = CX.$('#rf', el); CX.liveClear(f);
    const vals = { quality: r.quality, deadlines: r.deadlines, communication: r.communication, overall: r.overall };
    const fillMissions = () => { const cid = +f.clientId.value, ms = d.missions.filter(m => m.clientId === cid && m.status !== 'Planned'); f.missionId.innerHTML = '<option value="">' + (cid ? (ms.length ? 'Select a mission' : 'No active or completed mission') : 'Select a client first') + '</option>' + ms.map(m => '<option value="' + m.id + '"' + (m.id === +r.missionId ? ' selected' : '') + '>' + esc(m.title) + ' (' + m.status + ')</option>').join(''); f.missionId.disabled = !ms.length;
      const c = CX.find('clients', cid); if (c && !f.reviewer.value) f.reviewer.value = c.contact; };
    const sum = () => { const set = Object.values(vals).filter(Boolean); const avg = set.length ? Math.round(set.reduce((a, b) => a + b, 0) / set.length * 10) / 10 : 0; CX.$('#sum', el).innerHTML = '<div class="row gap-12"><span class="t-display tnum">' + (avg ? avg.toFixed(1) : '—') + '</span>' + CX.stars(avg, 16) + '</div><div class="t-cap c-3 mt-8">Average of the ' + set.length + ' criteria rated</div>' + (avg && avg < 3 ? '<div class="alert warning mt-16">' + I('alert', 16) + '<div>Low score — the account manager will be alerted to follow up.</div></div>' : ''); };
    CX.$$('[data-stars]', f).forEach(g => { const k = g.dataset.stars; const paint = (n) => { CX.$$('button', g).forEach(b => b.classList.toggle('on', +b.dataset.v <= n)); CX.$('[data-val="' + k + '"]', f).textContent = vals[k] ? vals[k] + '/5' : '—'; }; paint(vals[k]);
      g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; vals[k] = +b.dataset.v; paint(vals[k]); sum(); CX.$('#st-err', f).hidden = true; });
      g.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b) CX.$$('button', g).forEach(x => x.classList.toggle('on', +x.dataset.v <= +b.dataset.v)); }); g.addEventListener('mouseleave', () => paint(vals[k])); });
    fillMissions(); sum();
    f.clientId.addEventListener('change', () => { r.missionId = ''; f.reviewer.value = ''; fillMissions(); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const ok = CX.validate(f, fail => { if (!f.missionId.value) fail(f.clientId.value ? f.missionId : f.clientId, f.clientId.value ? 'Select a mission (only active or completed missions can be reviewed).' : 'Client is required.'); }), starsOk = Object.values(vals).every(Boolean);
      CX.$('#st-err', f).hidden = starsOk;
      if (!ok || !starsOk) return CX.toast('Please complete the review', null, 'danger');
      const v = CX.formData(f), rec = isNew ? { id: CX.nextId(d.reviews) } : r;
      Object.assign(rec, { clientId: +v.clientId, missionId: +v.missionId, reviewer: v.reviewer, date: v.date, comment: v.comment }, vals);
      if (isNew) { d.reviews.unshift(rec); d.activity.unshift({ icon: 'star', tone: 'warning', text: CX.find('clients', rec.clientId).name + ' left a ' + rec.overall + '★ review', sub: CX.find('missions', rec.missionId).title + ' · just now' }); }
      CX.save(); CX.toast(isNew ? 'Review submitted' : 'Review saved', CX.find('clients', rec.clientId).name + ' · ' + rec.overall + '★'); CX.go('#/reviews/' + rec.id);
    });
  }
  CX.route('/reviews/new', { nav: 'reviews', crumbs: [['Client Reviews', '#/reviews'], ['Reviews', '#/reviews'], ['Add review']], render: (el, ctx) => form(el, null, ctx.query) });
  CX.route('/reviews/:id/edit', { nav: 'reviews', crumbs: c => CX.find('reviews', c.params.id) ? [['Client Reviews', '#/reviews'], ['Review', '#/reviews/' + c.params.id], ['Edit']] : null, render: (el, ctx) => form(el, CX.find('reviews', ctx.params.id), ctx.query) });

  /* ---------------- performance overview ---------------- */
  CX.route('/performance', { nav: 'performance', crumbs: [['Client Reviews', '#/reviews'], ['Performance Overview']], render(el) {
    const d = CX.db, st = S.reviewStats();
    const months = []; for (let i = 11; i >= 0; i--) { const dt = CX.parse(CX.TODAY); dt.setDate(1); dt.setMonth(dt.getMonth() - i); months.push(CX.iso(dt).slice(0, 7)); }
    // rolling 6-month average per month (reviews are sparse)
    const roll = (key) => months.map(mo => { const list = d.reviews.filter(r => r.date.slice(0, 7) <= mo && r.date.slice(0, 7) > CX.iso(new Date(+mo.slice(0, 4), +mo.slice(5) - 7, 1)).slice(0, 7)); return list.length ? Math.round(S.avg(list, key) * 10) / 10 : 0; });
    const clients = d.clients.filter(c => d.reviews.some(r => r.clientId === c.id));
    const missionRows = d.missions.filter(m => d.reviews.some(r => r.missionId === m.id)).map(m => { const rs = S.reviewStats(d.reviews.filter(r => r.missionId === m.id)); return Object.assign({ id: m.id, m }, rs); });
    const consScores = d.consultants.map(k => { const ms = S.assignmentsOf(k.id).map(a => a.missionId); const rv = d.reviews.filter(r => ms.includes(r.missionId)); return { k, n: rv.length, avg: rv.length ? S.avg(rv, 'overall') : 0 }; }).filter(x => x.n).sort((a, b) => b.avg - a.avg || b.n - a.n).slice(0, 6);
    el.innerHTML = CX.pageHeader('Performance Overview', 'Client satisfaction across missions, clients and consultants.', CX.linkBtn('All reviews', '#/reviews', 'btn-outline', 'star') + CX.linkBtn('Add review', '#/reviews/new', 'btn-primary', 'plus')) +
      '<div class="grid g-4">' + CX.kpi('Average satisfaction', st.overall.toFixed(1) + ' / 5', 'star', '+0.2', 'vs last quarter', 'warning') + CX.kpi('Satisfied clients', st.satisfaction + '%', 'trending-up', '+4 pts', 'rated 4★ or more', 'success') + CX.kpi('Reviews collected', st.count, 'message', null, 'Last 12 months') + CX.kpi('On-time delivery score', st.deadlines.toFixed(1) + ' / 5', 'clock', null, 'Respect of deadlines', 'info') + '</div>' +
      '<div class="grid g-2-1"><div class="card">' + CX.cardHead('Satisfaction trend', 'Rolling 6-month average', CX.chart.legend([{ name: 'Overall', color: 'var(--chart-1)' }, { name: 'Quality', color: 'var(--chart-2)' }, { name: 'Deadlines', color: 'var(--chart-4)' }, { name: 'Communication', color: 'var(--chart-5)' }])) + '<div id="pt"></div></div>' +
      '<div class="card">' + CX.cardHead('Criteria averages') + CX.chart.hbars(CRIT.map((c, i) => ({ label: c[1], value: st[c[0]], color: 'var(--chart-' + (i + 1) + ')' })), { max: 5 }) + '<div class="divider mt-16"></div><div class="t-cap c-3 mt-16">Weakest criterion: <b class="c-2">' + CRIT.slice().sort((a, b) => st[a[0]] - st[b[0]])[0][1] + '</b></div></div></div>' +
      '<div class="card">' + CX.cardHead('Satisfaction by client', 'Average per criterion', CX.chart.legend(CRIT.map((c, i) => ({ name: c[1], color: 'var(--chart-' + (i + 1) + ')' })))) + '<div id="pc"></div></div>' +
      '<div class="grid g-2-1"><div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('Mission performance') + '</div><div id="pm"></div></div>' +
      '<div class="card">' + CX.cardHead('Top consultants', 'By average client rating of their missions') + consScores.map((x, i) => '<a class="list-item" style="color:inherit;text-decoration:none" href="#/consultants/' + x.k.id + '"><span class="rank-no' + (i === 0 ? ' top' : '') + '" style="width:24px;height:24px;font-size:12px">' + (i + 1) + '</span>' + CX.person(CX.fullName(x.k), x.k.title, x.k.id) + '<span class="grow"></span>' + score(x.avg) + '</a>').join('') + '</div></div>';
    const lab = months.map(m => CX.MON[+m.slice(5) - 1]);
    CX.chart.line(CX.$('#pt', el), { labels: lab, label: 'Satisfaction trend', series: [{ name: 'Overall', color: 'var(--chart-1)', data: roll('overall') }, { name: 'Quality', color: 'var(--chart-2)', data: roll('quality') }, { name: 'Deadlines', color: 'var(--chart-4)', data: roll('deadlines') }, { name: 'Communication', color: 'var(--chart-5)', data: roll('communication') }] });
    CX.chart.bars(CX.$('#pc', el), { labels: clients.map(c => c.name.split(' ')[0]), max: 5, label: 'Satisfaction by client', series: CRIT.map((c, i) => ({ name: c[1], color: 'var(--chart-' + (i + 1) + ')', data: clients.map(cl => S.avg(d.reviews.filter(r => r.clientId === cl.id), c[0])) })) });
    CX.table(CX.$('#pm', el), { rows: missionRows, sort: 'overall', dir: -1, noun: 'missions', minWidth: 640, onRow: id => CX.go('#/missions/' + id), columns: [
      { key: 'title', label: 'Mission', sortValue: x => x.m.title, render: x => '<div class="cell-title"><b>' + esc(x.m.title) + '</b><span>' + esc(CX.find('clients', x.m.clientId).name) + '</span></div>' },
      { key: 'count', label: 'Reviews', cls: 'num' }, { key: 'quality', label: 'Quality', cls: 'num hide-xl' }, { key: 'deadlines', label: 'Deadlines', cls: 'num hide-xl' }, { key: 'communication', label: 'Comm.', cls: 'num hide-xl' },
      { key: 'overall', label: 'Overall', render: x => score(x.overall) }] });
  } });
})();
