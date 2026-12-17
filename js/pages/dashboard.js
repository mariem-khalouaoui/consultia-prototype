/* Dashboard (Figma frame "Dashboard"). KPIs combine the Figma headline figures with live counts from the store. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc;
  CX.MONTHS12 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  CX.SERIES = {
    applications: [62, 70, 58, 84, 90, 96, 88, 104, 112, 118, 126, 140],
    interviews: [18, 22, 20, 26, 30, 31, 28, 34, 36, 38, 40, 44],
    hires: [6, 8, 7, 9, 11, 12, 10, 13, 12, 14, 13, 16]
  };

  const quick = (items) => '<div class="grid g-4">' + items.map(q => '<a class="card clickable quick" href="' + q[4] + '" style="text-decoration:none;color:inherit"><span class="ib ib-36 tone-' + q[3] + '">' + I(q[2], 18) + '</span><span class="grow"><span class="fw-500" style="display:block">' + q[0] + '</span><span class="t-cap c-3">' + q[1] + '</span></span>' + I('chevron-right', 16) + '</a>').join('') + '</div>';
  const greet = () => { const h = new Date().getHours(); return 'Good ' + (h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening') + ', ' + CX.me().first; };
  const activity = (icons) => '<div class="card">' + CX.cardHead('Recent activity') + '<div class="timeline">' + CX.db.activity.filter(a => icons.includes(a.icon)).slice(0, 5).map(a => '<div class="tl-item"><span class="ib ib-28 tone-' + a.tone + '">' + I(a.icon, 14) + '</span><div><div class="t-sm fw-500">' + esc(a.text) + '</div><div class="t-cap c-3">' + esc(a.sub) + '</div></div></div>').join('') + '</div></div>';
  const rangeCtl = (range) => CX.seg([{ id: '3m', label: '3M' }, { id: '6m', label: '6M' }, { id: '12m', label: '12M' }], range, 'data-range');
  const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-1)'];
  const topSkills = (people) => CX.db.skills.map(s => ({ label: s.name, value: people.filter(c => c.skills.some(x => x[0] === s.id)).length })).sort((a, b) => b.value - a.value).slice(0, 7).map((s, i) => Object.assign(s, { color: COLORS[i] }));

  /* ---------------- HR Manager: recruitment ---------------- */
  function hrDashboard(el) {
    const d = CX.db, S = CX.svc;
    const range = sessionStorage.getItem('consultia.dashRange') || '12m', n = range === '3m' ? 3 : range === '6m' ? 6 : 12, labels = CX.MONTHS12.slice(12 - n);
    const appsByStatus = CX.APP_ORDER.map(k => ({ label: CX.APP[k].label, value: d.applications.filter(a => a.status === k).length, color: CX.APP[k].color }));
    const avgMatch = Math.round(d.applications.map(a => S.match(CX.find('jobs', a.jobId).skills, CX.find('candidates', a.candidateId).skills).score).reduce((a, b) => a + b, 0) / d.applications.length * 10) / 10;
    const week = CX.addDays(CX.TODAY, 7);
    const upcoming = d.interviews.filter(i => i.status === 'Scheduled' && i.date >= CX.TODAY).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const recentC = d.candidates.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    const open = d.jobs.filter(j => j.status === 'Published');
    const pipeline = open.map((j, i) => ({ label: j.title, value: S.appsOfJob(j.id).length, color: COLORS[i % 6] })).sort((a, b) => b.value - a.value);
    const toReview = d.applications.filter(a => a.status === 'applied').sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)).slice(0, 5);

    el.innerHTML = CX.pageHeader(greet(), 'Your recruitment pipeline today — ' + CX.fmtDate(CX.TODAY) + '.', rangeCtl(range) + CX.btn('Export', 'btn-outline', 'id="dash-export"', 'download') + CX.linkBtn('Post a job offer', '#/jobs/new', 'btn-primary', 'plus')) +
      quick([['Post a job offer', 'Publish a new opening', 'briefcase', 'brand', '#/jobs/new'], ['Add candidate', 'Create a profile from a CV', 'user-plus', 'accent', '#/candidates/new'],
        ['Schedule interview', 'Book a slot with the panel', 'calendar', 'info', '#/interviews/new'], ['Match candidates', 'Rank profiles for a job offer', 'sparkles', 'success', '#/matching']]) +
      '<div class="grid g-4">' +
      CX.kpi('Total candidates', CX.num(1260 + d.candidates.length), 'users', '+12.4%') + CX.kpi('Published job offers', open.length, 'briefcase', '+3 new', 'this month') +
      CX.kpi('Applications', CX.num(288 + d.applications.length), 'file-text', '+8.1%') + CX.kpi('Waiting for review', d.applications.filter(a => a.status === 'applied' || a.status === 'review').length, 'clock', '-5.2%', 'vs last month', 'warning') +
      CX.kpi('Interviews next 7 days', upcoming.filter(i => i.date <= week).length, 'calendar', '+2', 'vs last week', 'info') + CX.kpi('Offers accepted', d.applications.filter(a => a.status === 'accepted').length, 'check-circle', '+1', 'this month', 'success') +
      CX.kpi('Average match score', avgMatch + '%', 'target', '+2.6 pts') + CX.kpi('Avg. time to hire', '24 days', 'activity', '-3 days', 'vs last quarter', 'accent') + '</div>' +
      '<div class="grid g-2-1"><div class="card">' + CX.cardHead('Recruitment activity', 'Applications, interviews and hires — last ' + n + ' months', CX.chart.legend([{ name: 'Applications', color: 'var(--chart-1)' }, { name: 'Interviews', color: 'var(--chart-2)' }, { name: 'Hires', color: 'var(--chart-5)' }])) + '<div id="ch-activity"></div></div>' +
      '<div class="card">' + CX.cardHead('Applications by status', 'All open job offers', '<a class="t-sm fw-500" href="#/applications">View board</a>') + CX.chart.donut({ items: appsByStatus, centerLabel: 'Applications' }) + '</div></div>' +
      '<div class="grid g-3"><div class="card">' + CX.cardHead('Applicants per job offer', open.length + ' published offers', '<a class="t-sm fw-500" href="#/jobs">Job offers</a>') + CX.chart.hbars(pipeline) + '</div>' +
      '<div class="card">' + CX.cardHead('Upcoming interviews', null, '<a class="t-sm fw-500" href="#/interviews">Calendar</a>') + '<div>' +
      (upcoming.length ? upcoming.slice(0, 4).map(i => { const c = CX.find('candidates', i.candidateId), dd = CX.parse(i.date); return '<a class="list-item" style="color:inherit;text-decoration:none" href="#/interviews/' + i.id + '"><span class="date-box"><span class="t-cap">' + CX.MON[dd.getMonth()] + '</span><b>' + dd.getDate() + '</b></span><div class="grow cell-title"><b class="truncate">' + esc(CX.fullName(c)) + '</b><span class="truncate">' + esc(CX.find('jobs', i.jobId).title) + '</span></div><span class="t-cap c-3 nowrap">' + i.start + '<br>' + i.type + '</span></a>'; }).join('') : CX.empty('calendar', 'No interviews scheduled', 'Schedule one from an application.')) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Talent pool skills', 'Most common among candidates', '<a class="t-sm fw-500" href="#/skills">Catalog</a>') + CX.chart.hbars(topSkills(d.candidates)) + '</div></div>' +
      '<div class="grid g-3"><div class="card">' + CX.cardHead('New applications to screen', toReview.length + ' waiting', '<a class="t-sm fw-500" href="#/applications">Board</a>') + '<div>' +
      (toReview.length ? toReview.map(a => { const c = CX.find('candidates', a.candidateId), sc = S.match(CX.find('jobs', a.jobId).skills, c.skills).score; return '<div class="list-item">' + CX.person(CX.fullName(c), CX.find('jobs', a.jobId).title, c.id, 'sm', '#/candidates/' + c.id) + '<span class="grow"></span>' + CX.badge(sc + '%', sc >= 85 ? 'success' : sc >= 65 ? 'brand' : 'warning', true) + '</div>'; }).join('') : CX.empty('inbox', 'Inbox zero', 'Every application has been screened.')) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Recent candidates', null, '<a class="t-sm fw-500" href="#/candidates">View all</a>') + '<div>' +
      recentC.map(c => { const sc = S.bestScore(c); return '<div class="list-item">' + CX.person(CX.fullName(c), c.title, c.id, 'sm', '#/candidates/' + c.id) + '<span class="grow"></span>' + (sc != null ? CX.badge(sc + '%', sc >= 85 ? 'success' : sc >= 65 ? 'brand' : 'warning', true) : '<span class="t-cap c-3">No application</span>') + '</div>'; }).join('') + '</div></div>' +
      activity(['kanban', 'briefcase', 'calendar', 'user-plus', 'file-text']) + '</div>' +
      '<div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('Open job offers', 'Applicants and closing dates', '<a class="t-sm fw-500" href="#/jobs">View all</a>') + '</div><div id="dash-jobs"></div></div>';

    CX.chart.line(CX.$('#ch-activity', el), { labels, area: true, label: 'Recruitment activity', series: [{ name: 'Applications', color: 'var(--chart-1)', data: CX.SERIES.applications.slice(12 - n) }, { name: 'Interviews', color: 'var(--chart-2)', data: CX.SERIES.interviews.slice(12 - n) }, { name: 'Hires', color: 'var(--chart-5)', data: CX.SERIES.hires.slice(12 - n) }] });
    CX.table(CX.$('#dash-jobs', el), { rows: open, noFoot: true, minWidth: 640, onRow: id => CX.go('#/jobs/' + id), columns: [
      { key: 'title', label: 'Job offer', render: j => '<div class="cell-title"><b>' + esc(j.title) + '</b><span>' + esc(j.department) + ' · ' + esc(j.location) + '</span></div>' },
      { key: 'apps', label: 'Applicants', sortValue: j => S.appsOfJob(j.id).length, render: j => { const a = S.appsOfJob(j.id); return a.length ? CX.avatarStack(a.map(x => CX.fullName(CX.find('candidates', x.candidateId)))) : '<span class="t-cap c-3">None yet</span>'; } },
      { key: 'interview', label: 'In interview', cls: 'num', sortValue: j => S.appsOfJob(j.id).filter(a => a.status === 'interview').length, render: j => S.appsOfJob(j.id).filter(a => a.status === 'interview').length },
      { key: 'closingAt', label: 'Closes', render: j => { const days = CX.daysBetween(CX.TODAY, j.closingAt); return '<span class="nowrap' + (days <= 7 ? ' c-danger fw-500' : '') + '">' + CX.fmtDate(j.closingAt) + '</span>'; } }] });
    bindCommon(el, labels, n);
  }

  /* ---------------- Manager: missions & staffing ---------------- */
  function managerDashboard(el) {
    const d = CX.db, S = CX.svc;
    const kstat = d.consultants.map(k => S.status(k));
    const avail = kstat.filter(s => s === 'Available').length, assigned = kstat.filter(s => s === 'Assigned' || s === 'Partially available').length, leave = kstat.filter(s => s === 'On leave').length;
    const util = Math.round(d.consultants.reduce((s, k) => s + S.utilization(k, CX.addDays(CX.TODAY, -30), CX.TODAY), 0) / d.consultants.length);
    const openSlots = d.missions.filter(m => m.status !== 'Completed').reduce((s, m) => s + Math.max(0, m.consultantsRequired - S.team(m.id).length), 0);
    const rs = S.reviewStats();
    const ms = ['Planned', 'Active', 'Completed'].map(s => ({ s, n: d.missions.filter(m => m.status === s).length }));
    const ending = d.assignments.filter(a => a.end >= CX.TODAY && a.end <= CX.addDays(CX.TODAY, 45)).sort((a, b) => a.end.localeCompare(b.end)).slice(0, 5);
    const needStaff = d.missions.filter(m => m.status !== 'Completed' && S.team(m.id).length < m.consultantsRequired).slice(0, 5);
    const reviews = d.reviews.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
    const recentM = d.missions.filter(m => m.status !== 'Completed');

    el.innerHTML = CX.pageHeader(greet(), 'Missions, staffing and client satisfaction today — ' + CX.fmtDate(CX.TODAY) + '.', CX.btn('Export', 'btn-outline', 'id="dash-export"', 'download') + CX.linkBtn('New mission', '#/missions/new', 'btn-primary', 'plus')) +
      quick([['Create mission', 'Set up a client mission', 'folder', 'info', '#/missions/new'], ['Assign consultant', 'Staff a mission with checks', 'link', 'brand', '#/assignments/new'],
        ['Availability matrix', 'Who is free, and when', 'grid', 'success', '#/availability'], ['Add client review', 'Record client feedback', 'star', 'warning', '#/reviews/new']]) +
      '<div class="grid g-4">' +
      CX.kpi('Active missions', ms[1].n, 'folder', '+2', 'vs last month', 'info') + CX.kpi('Planned missions', ms[0].n, 'calendar', '+1', 'vs last month') +
      CX.kpi('Available consultants', avail, 'user-check', '-3.1%', 'vs last month', 'success') + CX.kpi('Assigned consultants', assigned, 'link', '+6.3%', 'vs last month', 'accent') +
      CX.kpi('Utilization (30 days)', util + '%', 'activity', '+4 pts', 'vs previous 30 days') + CX.kpi('Open staffing slots', openSlots, 'alert', '', openSlots ? 'consultants still needed' : 'every mission is staffed', openSlots ? 'warning' : 'success') +
      CX.kpi('Client satisfaction', rs.overall + ' / 5', 'star', '+0.2', 'vs last quarter', 'warning') + CX.kpi('On leave today', leave, 'clock', '', 'consultants away') + '</div>' +
      '<div class="grid g-2-1"><div class="card">' + CX.cardHead('Consultant allocation', 'Assigned vs available — last 6 months', CX.chart.legend([{ name: 'Assigned', color: 'var(--chart-1)' }, { name: 'Available', color: 'var(--chart-track)' }])) + '<div id="ch-alloc"></div></div>' +
      '<div class="card">' + CX.cardHead('Mission status', d.missions.length + ' missions', '<a class="t-sm fw-500" href="#/missions">All missions</a>') +
      '<div class="col gap-16">' + ms.map((m, i) => '<div class="col gap-6"><div class="row between t-sm"><span class="row gap-6">' + CX.badge(m.s) + '</span><b class="tnum">' + m.n + '</b></div>' + CX.progress(m.n / d.missions.length * 100, ['var(--chart-4)', 'var(--status-success)', 'var(--status-neutral)'][i]) + '</div>').join('') +
      '<div class="divider"></div><div class="row between t-sm"><span class="c-3">Consultants still required</span><b>' + openSlots + '</b></div></div></div></div>' +
      '<div class="grid g-3"><div class="card">' + CX.cardHead('Missions needing staff', needStaff.length + ' under-staffed') + '<div>' +
      (needStaff.length ? needStaff.map(m => { const t = S.team(m.id).length; return '<div class="list-item"><div class="grow cell-title"><a class="fw-500" href="#/missions/' + m.id + '">' + esc(m.title) + '</a><span>' + esc(CX.find('clients', m.clientId).name) + ' · ' + t + '/' + m.consultantsRequired + ' staffed</span></div><a class="btn btn-outline btn-sm" href="#/matching/results?type=mission&id=' + m.id + '&pool=consultants">Find</a></div>'; }).join('') : CX.empty('check-circle', 'Fully staffed', 'Every open mission has its team.')) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Assignments ending soon', 'Next 45 days', '<a class="t-sm fw-500" href="#/assignments">All</a>') + '<div>' +
      (ending.length ? ending.map(a => { const k = CX.find('consultants', a.consultantId); return '<a class="list-item" style="color:inherit;text-decoration:none" href="#/assignments/' + a.id + '">' + CX.avatar(CX.fullName(k), 'sm', k.id) + '<div class="grow cell-title"><b class="truncate">' + esc(CX.fullName(k)) + '</b><span class="truncate">' + esc(CX.find('missions', a.missionId).title) + '</span></div><span class="t-cap c-3 nowrap">' + CX.fmtDate(a.end, true) + '</span></a>'; }).join('') : CX.empty('calendar', 'Nothing ending soon', 'No assignment ends in the next 45 days.')) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Latest client reviews', rs.count + ' reviews', '<a class="t-sm fw-500" href="#/reviews">All</a>') + '<div>' +
      reviews.map(r => '<a class="list-item" style="color:inherit;text-decoration:none" href="#/reviews/' + r.id + '"><div class="grow cell-title"><b class="truncate">' + esc(CX.find('clients', r.clientId).name) + '</b><span class="truncate">' + esc(CX.find('missions', r.missionId).title) + '</span></div>' + CX.stars(r.overall) + '</a>').join('') + '</div></div></div>' +
      '<div class="grid g-2"><div class="card">' + CX.cardHead('Consultant skills', 'Most common across the bench', '<a class="t-sm fw-500" href="#/consultants">Consultants</a>') + CX.chart.hbars(topSkills(d.consultants)) + '</div>' +
      activity(['folder', 'link', 'star']) + '</div>' +
      '<div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('Missions in progress', 'Staffing coverage and timeline', '<a class="t-sm fw-500" href="#/missions">View all</a>') + '</div><div id="dash-missions"></div></div>';

    CX.chart.bars(CX.$('#ch-alloc', el), { labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], stacked: true, label: 'Consultant allocation', series: [{ name: 'Assigned', color: 'var(--chart-1)', data: [62, 68, 72, 75, 80, 86] }, { name: 'Available', color: 'var(--chart-track)', data: [24, 20, 18, 19, 21, 23] }] });
    CX.table(CX.$('#dash-missions', el), { rows: recentM, noFoot: true, minWidth: 720, onRow: id => CX.go('#/missions/' + id), columns: [
      { key: 'title', label: 'Mission', minW: '220px', render: m => '<div class="cell-title"><b>' + esc(m.title) + '</b><span>' + esc(CX.find('clients', m.clientId).name) + '</span></div>' },
      { key: 'status', label: 'Status', render: m => CX.badge(m.status) },
      { key: 'start', label: 'Period', render: m => '<span class="nowrap">' + CX.fmtDate(m.start, true) + ' – ' + CX.fmtDate(m.end, true) + '</span>' },
      { key: 'team', label: 'Staffing', sort: false, render: m => { const t = S.team(m.id); return '<div class="row gap-12" style="min-width:160px">' + CX.progress(t.length / m.consultantsRequired * 100, t.length >= m.consultantsRequired ? 'var(--status-success)' : 'var(--chart-1)') + '<span class="t-cap nowrap">' + t.length + '/' + m.consultantsRequired + '</span></div>'; } },
      { key: 'avatars', label: 'Team', sort: false, render: m => { const t = S.team(m.id); return t.length ? CX.avatarStack(t.map(x => CX.fullName(x.consultant))) : '<span class="t-cap c-3">Not staffed</span>'; } }] });
    CX.$('#dash-export', el).onclick = () => {
      const rows = recentM.map(m => [m.title, CX.find('clients', m.clientId).name, m.status, m.start, m.end, S.team(m.id).length + '/' + m.consultantsRequired]);
      CX.downloadCSV('consultia-staffing-' + CX.TODAY + '.csv', ['Mission', 'Client', 'Status', 'Start', 'End', 'Staffed'], rows);
      CX.toast('Export ready', 'consultia-staffing-' + CX.TODAY + '.csv downloaded.');
    };
  }

  function bindCommon(el, labels, n) {
    CX.on(el, 'click', '[data-range]', (e, b) => { sessionStorage.setItem('consultia.dashRange', b.dataset.range); CX.router.render(); });
    CX.$('#dash-export', el).onclick = () => {
      CX.downloadCSV('consultia-recruitment-' + CX.TODAY + '.csv', ['Month', 'Applications', 'Interviews', 'Hires'], labels.map((m, i) => [m, CX.SERIES.applications[12 - n + i], CX.SERIES.interviews[12 - n + i], CX.SERIES.hires[12 - n + i]]));
      CX.toast('Export ready', 'consultia-recruitment-' + CX.TODAY + '.csv downloaded.');
    };
  }

  CX.route('/dashboard', { nav: 'dashboard', crumbs: [['Dashboard']], render(el) {
    if (CX.is('hr')) hrDashboard(el); else managerDashboard(el);
  } });
})();
