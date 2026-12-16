/* Dashboard (Figma frame "Dashboard"). KPIs combine the Figma headline figures with live counts from the store. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc;
  CX.MONTHS12 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  CX.SERIES = {
    applications: [62, 70, 58, 84, 90, 96, 88, 104, 112, 118, 126, 140],
    interviews: [18, 22, 20, 26, 30, 31, 28, 34, 36, 38, 40, 44],
    hires: [6, 8, 7, 9, 11, 12, 10, 13, 12, 14, 13, 16]
  };

  CX.route('/dashboard', { nav: 'dashboard', crumbs: [['Dashboard']], render(el) {
    const d = CX.db, S = CX.svc, hour = new Date().getHours();
    const range = sessionStorage.getItem('consultia.dashRange') || '12m';
    const n = range === '3m' ? 3 : range === '6m' ? 6 : 12;
    const labels = CX.MONTHS12.slice(12 - n);
    const appsByStatus = CX.APP_ORDER.map(k => ({ label: CX.APP[k].label, value: d.applications.filter(a => a.status === k).length, color: CX.APP[k].color }));
    const kstat = d.consultants.map(k => S.status(k));
    const avail = kstat.filter(s => s === 'Available').length, assigned = kstat.filter(s => s === 'Assigned' || s === 'Partially available').length;
    const avgMatch = Math.round(d.applications.map(a => S.match(CX.find('jobs', a.jobId).skills, CX.find('candidates', a.candidateId).skills).score).reduce((a, b) => a + b, 0) / d.applications.length * 10) / 10;
    const skillDemand = d.skills.map(s => ({ label: s.name, value: d.candidates.filter(c => c.skills.some(x => x[0] === s.id)).length + d.consultants.filter(c => c.skills.some(x => x[0] === s.id)).length }))
      .sort((a, b) => b.value - a.value).slice(0, 7).map((s, i) => Object.assign(s, { color: ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-1)'][i] }));
    const ms = ['Planned', 'Active', 'Completed'].map(s => ({ s, n: d.missions.filter(m => m.status === s).length }));
    const upcoming = d.interviews.filter(i => i.status === 'Scheduled' && i.date >= CX.TODAY).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 4);
    const recentC = d.candidates.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    const recentM = d.missions.filter(m => m.status !== 'Completed').slice(0, 4);

    el.innerHTML = CX.pageHeader('Good ' + (hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening') + ', ' + d.settings.profile.first, 'Here’s what’s happening across recruitment and staffing today — ' + CX.fmtDate(CX.TODAY) + '.',
      CX.seg([{ id: '3m', label: '3M' }, { id: '6m', label: '6M' }, { id: '12m', label: '12M' }], range, 'data-range') + CX.btn('Export', 'btn-outline', 'id="dash-export"', 'download') + CX.linkBtn('New mission', '#/missions/new', 'btn-primary', 'plus')) +
      '<div class="grid g-4">' + [['Post a job offer', 'Publish a new opening', 'briefcase', 'brand', '#/jobs/new'], ['Add candidate', 'Create a profile from a CV', 'user-plus', 'accent', '#/candidates/new'],
        ['Create mission', 'Set up a client mission', 'folder', 'info', '#/missions/new'], ['Run matching', 'Find the best profiles', 'sparkles', 'success', '#/matching']]
        .map(q => '<a class="card clickable quick" href="' + q[4] + '" style="text-decoration:none;color:inherit"><span class="ib ib-36 tone-' + q[3] + '">' + I(q[2], 18) + '</span><span class="grow"><span class="fw-500" style="display:block">' + q[0] + '</span><span class="t-cap c-3">' + q[1] + '</span></span>' + I('chevron-right', 16) + '</a>').join('') + '</div>' +
      '<div class="grid g-4">' +
      CX.kpi('Total candidates', CX.num(1260 + d.candidates.length), 'users', '+12.4%') + CX.kpi('Active job offers', d.jobs.filter(j => j.status === 'Published').length, 'briefcase', '+3 new', 'this month') +
      CX.kpi('Applications', CX.num(288 + d.applications.length), 'file-text', '+8.1%') + CX.kpi('Under review', d.applications.filter(a => a.status === 'review').length, 'clock', '-5.2%', 'vs last month', 'warning') +
      CX.kpi('Active missions', d.missions.filter(m => m.status === 'Active').length, 'folder', '+2', 'vs last month', 'info') + CX.kpi('Available consultants', avail, 'user-check', '-3.1%', 'vs last month', 'success') +
      CX.kpi('Assigned consultants', assigned, 'link', '+6.3%', 'vs last month', 'accent') + CX.kpi('Average match score', avgMatch + '%', 'target', '+2.6 pts') + '</div>' +
      '<div class="grid g-2-1"><div class="card">' + CX.cardHead('Recruitment activity', 'Applications, interviews and hires — last ' + n + ' months', CX.chart.legend([{ name: 'Applications', color: 'var(--chart-1)' }, { name: 'Interviews', color: 'var(--chart-2)' }, { name: 'Hires', color: 'var(--chart-5)' }])) + '<div id="ch-activity"></div></div>' +
      '<div class="card">' + CX.cardHead('Applications by status', 'All open job offers', '<a class="t-sm fw-500" href="#/applications">View board</a>') + CX.chart.donut({ items: appsByStatus, centerLabel: 'Applications' }) + '</div></div>' +
      '<div class="grid g-3"><div class="card">' + CX.cardHead('Most common skills', 'Candidates + consultants', '<a class="t-sm fw-500" href="#/skills">Catalog</a>') + CX.chart.hbars(skillDemand) + '</div>' +
      '<div class="card">' + CX.cardHead('Mission status', d.missions.length + ' missions', '<a class="t-sm fw-500" href="#/missions">All missions</a>') +
      '<div class="col gap-16">' + ms.map((m, i) => '<div class="col gap-6"><div class="row between t-sm"><span class="row gap-6">' + CX.badge(m.s) + '</span><b class="tnum">' + m.n + '</b></div>' + CX.progress(m.n / d.missions.length * 100, ['var(--chart-4)', 'var(--status-success)', 'var(--status-neutral)'][i]) + '</div>').join('') +
      '<div class="divider"></div><div class="row between t-sm"><span class="c-3">Consultants required (open)</span><b>' + d.missions.filter(m => m.status !== 'Completed').reduce((s, m) => s + Math.max(0, m.consultantsRequired - S.team(m.id).length), 0) + '</b></div></div></div>' +
      '<div class="card">' + CX.cardHead('Consultant allocation', 'Assigned vs available', CX.chart.legend([{ name: 'Assigned', color: 'var(--chart-1)' }, { name: 'Available', color: 'var(--chart-track)' }])) + '<div id="ch-alloc"></div></div></div>' +
      '<div class="grid g-3"><div class="card">' + CX.cardHead('Recent candidates', null, '<a class="t-sm fw-500" href="#/candidates">View all</a>') + '<div>' +
      recentC.map(c => { const sc = S.bestScore(c); return '<div class="list-item">' + CX.person(CX.fullName(c), c.title, c.id, 'sm', '#/candidates/' + c.id) + '<span class="grow"></span>' + (sc != null ? CX.badge(sc + '%', sc >= 85 ? 'success' : sc >= 65 ? 'brand' : 'warning', true) : '<span class="t-cap c-3">No application</span>') + '</div>'; }).join('') + '</div></div>' +
      '<div class="card">' + CX.cardHead('Upcoming interviews', null, '<a class="t-sm fw-500" href="#/interviews">Calendar</a>') + '<div>' +
      (upcoming.length ? upcoming.map(i => { const c = CX.find('candidates', i.candidateId), dd = CX.parse(i.date); return '<a class="list-item" style="color:inherit;text-decoration:none" href="#/interviews/' + i.id + '"><span class="date-box"><span class="t-cap">' + CX.MON[dd.getMonth()] + '</span><b>' + dd.getDate() + '</b></span><div class="grow cell-title"><b class="truncate">' + esc(CX.fullName(c)) + '</b><span class="truncate">' + esc(CX.find('jobs', i.jobId).title) + '</span></div><span class="t-cap c-3 nowrap">' + i.start + '<br>' + i.type + '</span></a>'; }).join('') : CX.empty('calendar', 'No interviews', 'Nothing scheduled.')) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Recent activity') + '<div class="timeline">' + d.activity.slice(0, 5).map(a => '<div class="tl-item"><span class="ib ib-28 tone-' + a.tone + '">' + I(a.icon, 14) + '</span><div><div class="t-sm fw-500">' + esc(a.text) + '</div><div class="t-cap c-3">' + esc(a.sub) + '</div></div></div>').join('') + '</div></div></div>' +
      '<div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('Missions in progress', 'Staffing coverage and timeline', '<a class="t-sm fw-500" href="#/missions">View all</a>') + '</div><div id="dash-missions"></div></div>';

    CX.chart.line(CX.$('#ch-activity', el), { labels, area: true, label: 'Recruitment activity', series: [{ name: 'Applications', color: 'var(--chart-1)', data: CX.SERIES.applications.slice(12 - n) }, { name: 'Interviews', color: 'var(--chart-2)', data: CX.SERIES.interviews.slice(12 - n) }, { name: 'Hires', color: 'var(--chart-5)', data: CX.SERIES.hires.slice(12 - n) }] });
    CX.chart.bars(CX.$('#ch-alloc', el), { labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], stacked: true, label: 'Consultant allocation', series: [{ name: 'Assigned', color: 'var(--chart-1)', data: [62, 68, 72, 75, 80, 86] }, { name: 'Available', color: 'var(--chart-track)', data: [24, 20, 18, 19, 21, 23] }] });
    CX.table(CX.$('#dash-missions', el), { rows: recentM, noFoot: true, minWidth: 720, onRow: id => CX.go('#/missions/' + id), columns: [
      { key: 'title', label: 'Mission', minW: '220px', render: m => '<div class="cell-title"><b>' + esc(m.title) + '</b><span>' + esc(CX.find('clients', m.clientId).name) + '</span></div>' },
      { key: 'status', label: 'Status', render: m => CX.badge(m.status) },
      { key: 'start', label: 'Period', render: m => '<span class="nowrap">' + CX.fmtDate(m.start, true) + ' – ' + CX.fmtDate(m.end, true) + '</span>' },
      { key: 'team', label: 'Staffing', sort: false, render: m => { const t = S.team(m.id); return '<div class="row gap-12" style="min-width:160px">' + CX.progress(t.length / m.consultantsRequired * 100, t.length >= m.consultantsRequired ? 'var(--status-success)' : 'var(--chart-1)') + '<span class="t-cap nowrap">' + t.length + '/' + m.consultantsRequired + '</span></div>'; } },
      { key: 'avatars', label: 'Team', sort: false, render: m => { const t = S.team(m.id); return t.length ? CX.avatarStack(t.map(x => CX.fullName(x.consultant))) : '<span class="t-cap c-3">Not staffed</span>'; } }] });

    CX.on(el, 'click', '[data-range]', (e, b) => { sessionStorage.setItem('consultia.dashRange', b.dataset.range); CX.router.render(); });
    CX.$('#dash-export', el).onclick = () => {
      CX.downloadCSV('consultia-dashboard-' + CX.TODAY + '.csv', ['Month', 'Applications', 'Interviews', 'Hires'], labels.map((m, i) => [m, CX.SERIES.applications[12 - n + i], CX.SERIES.interviews[12 - n + i], CX.SERIES.hires[12 - n + i]]));
      CX.toast('Export ready', 'consultia-dashboard-' + CX.TODAY + '.csv downloaded.');
    };
  } });
})();
