/* Insights › Reports & Analytics — six report tabs computed from the store for a chosen date range, CSV export, print-to-PDF, scheduled reports. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;
  const ALL_TABS = [{ id: 'recruitment', label: 'Recruitment' }, { id: 'candidates', label: 'Candidates' }, { id: 'matching', label: 'Matching performance' }, { id: 'missions', label: 'Missions' }, { id: 'utilization', label: 'Consultant utilization' }, { id: 'satisfaction', label: 'Client satisfaction' }];
  const PRESETS = [['30d', 'Last 30 days', 30], ['90d', 'Last quarter', 90], ['6m', 'Last 6 months', 182], ['12m', 'Last 12 months', 365], ['custom', 'Custom range', 0]];
  const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)'];

  function monthsBetween(from, to) { const out = []; let d = CX.parse(from); d.setDate(1); while (CX.iso(d).slice(0, 7) <= to.slice(0, 7)) { out.push(CX.iso(d).slice(0, 7)); d.setMonth(d.getMonth() + 1); } return out.slice(-12); }

  /* each builder returns { kpis, html, after(el), csv: {header, rows} } */
  const build = {
    recruitment(from, to) {
      const d = CX.db, apps = d.applications.filter(a => a.appliedAt >= from && a.appliedAt <= to), ivs = d.interviews.filter(i => i.date >= from && i.date <= to);
      const hires = apps.filter(a => a.status === 'accepted');
      const reached = (k) => apps.filter(a => a.history.some(h => h.status === k)).length;
      const funnel = [{ k: 'applied', n: apps.length }, { k: 'review', n: reached('review') }, { k: 'interview', n: reached('interview') }, { k: 'accepted', n: hires.length }];
      const ttm = hires.map(a => CX.daysBetween(a.appliedAt, (a.history.find(h => h.status === 'accepted') || { date: CX.TODAY }).date));
      const byJob = d.jobs.map(j => ({ j, n: apps.filter(a => a.jobId === j.id).length, h: apps.filter(a => a.jobId === j.id && a.status === 'accepted').length })).filter(x => x.n);
      const months = monthsBetween(from, to);
      return { kpis: [['Applications', apps.length, 'file-text'], ['Interviews', ivs.length, 'calendar'], ['Hires', hires.length, 'user-check'], ['Avg. time to hire', ttm.length ? Math.round(ttm.reduce((a, b) => a + b, 0) / ttm.length) + ' days' : '—', 'clock']],
        html: '<div class="grid g-2"><div class="card">' + CX.cardHead('Hiring funnel', 'Share of applications reaching each stage') + '<div class="col gap-12">' + funnel.map((f, i) => '<div class="col gap-4"><div class="row between t-sm"><span class="fw-500">' + CX.APP[f.k].label + '</span><span class="tnum">' + f.n + ' · ' + (apps.length ? Math.round(f.n / apps.length * 100) : 0) + '%</span></div><div class="progress" style="height:10px"><span style="width:' + (apps.length ? f.n / apps.length * 100 : 0) + '%;background:' + COLORS[i] + '"></span></div></div>').join('') + '</div></div>' +
          '<div class="card">' + CX.cardHead('Applications per month') + '<div id="r1"></div></div></div><div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('By job offer') + '</div><div id="rt"></div></div>',
        after(el) {
          CX.chart.bars(CX.$('#r1', el), { labels: months.map(m => CX.MON[+m.slice(5) - 1]), series: [{ name: 'Applications', color: 'var(--chart-1)', data: months.map(m => apps.filter(a => a.appliedAt.slice(0, 7) === m).length) }, { name: 'Interviews', color: 'var(--chart-2)', data: months.map(m => ivs.filter(i => i.date.slice(0, 7) === m).length) }] });
          CX.table(CX.$('#rt', el), { rows: byJob.map(x => Object.assign({ id: x.j.id }, x)), sort: 'n', dir: -1, noun: 'job offers', minWidth: 560, onRow: id => CX.go('#/jobs/' + id), columns: [{ key: 'title', label: 'Job offer', sortValue: x => x.j.title, render: x => '<b style="color:var(--text-primary)">' + esc(x.j.title) + '</b>' }, { key: 'status', label: 'Status', sort: false, render: x => CX.badge(x.j.status) }, { key: 'n', label: 'Applications', cls: 'num' }, { key: 'h', label: 'Hires', cls: 'num' }, { key: 'conv', label: 'Conversion', cls: 'num', sortValue: x => x.h / x.n, render: x => Math.round(x.h / x.n * 100) + '%' }] });
        },
        csv: { header: ['Job offer', 'Status', 'Applications', 'Hires', 'Conversion %'], rows: byJob.map(x => [x.j.title, x.j.status, x.n, x.h, Math.round(x.h / x.n * 100)]) } };
    },
    candidates(from, to) {
      const d = CX.db, list = d.candidates.filter(c => c.createdAt >= from && c.createdAt <= to);
      const src = ['LinkedIn', 'Careers page', 'Referral', 'Headhunter', 'University fair'].map((s, i) => ({ label: s, value: list.filter(c => c.source === s).length, color: COLORS[i] }));
      const exp = [['0–2 yrs', 0, 2], ['3–5 yrs', 3, 5], ['6–9 yrs', 6, 9], ['10+ yrs', 10, 99]].map(b => ({ label: b[0], value: list.filter(c => c.experience >= b[1] && c.experience <= b[2]).length }));
      const sk = d.skills.map(s => ({ label: s.name, value: list.filter(c => c.skills.some(x => x[0] === s.id)).length })).sort((a, b) => b.value - a.value).slice(0, 8);
      return { kpis: [['New candidates', list.length, 'user-plus'], ['Avg. experience', list.length ? (list.reduce((s, c) => s + c.experience, 0) / list.length).toFixed(1) + ' yrs' : '—', 'briefcase'], ['With an application', list.filter(c => S.appsOfCandidate(c.id).length).length, 'file-text'], ['Top source', src.slice().sort((a, b) => b.value - a.value)[0].label, 'link']],
        html: '<div class="grid g-3"><div class="card">' + CX.cardHead('Sources') + CX.chart.donut({ items: src, centerLabel: 'Candidates', size: 140 }) + '</div><div class="card">' + CX.cardHead('Experience') + CX.chart.hbars(exp.map((e, i) => Object.assign(e, { color: COLORS[i] }))) + '</div><div class="card">' + CX.cardHead('Most common skills') + CX.chart.hbars(sk) + '</div></div>',
        csv: { header: ['Name', 'Title', 'Source', 'Experience', 'Added', 'Applications'], rows: list.map(c => [CX.fullName(c), c.title, c.source, c.experience, c.createdAt, S.appsOfCandidate(c.id).length]) } };
    },
    matching(from, to) {
      const d = CX.db, apps = d.applications.filter(a => a.appliedAt >= from && a.appliedAt <= to).map(a => Object.assign({ score: S.match(CX.find('jobs', a.jobId).skills, CX.find('candidates', a.candidateId).skills).score }, a));
      const avg = (l) => l.length ? Math.round(l.reduce((s, a) => s + a.score, 0) / l.length) : 0;
      const byStatus = CX.APP_ORDER.map(k => ({ label: CX.APP[k].label, value: avg(apps.filter(a => a.status === k)), color: CX.APP[k].color }));
      const tiers = [['High ≥85', 85, 101], ['Medium 65–84', 65, 85], ['Low 40–64', 40, 65], ['Critical <40', 0, 40]].map(t => { const l = apps.filter(a => a.score >= t[1] && a.score < t[2]); return { t: t[0], n: l.length, hired: l.filter(a => a.status === 'accepted').length, rej: l.filter(a => a.status === 'rejected').length }; });
      const gaps = d.skills.map(s => ({ label: s.name, value: apps.filter(a => { const r = S.match(CX.find('jobs', a.jobId).skills, CX.find('candidates', a.candidateId).skills); return r.missing.some(m => m.skillId === s.id); }).length })).filter(x => x.value).sort((a, b) => b.value - a.value).slice(0, 6);
      return { kpis: [['Avg. match score', avg(apps) + '%', 'target'], ['Avg. score of hires', avg(apps.filter(a => a.status === 'accepted')) + '%', 'award'], ['High matches', apps.filter(a => a.score >= 85).length, 'sparkles'], ['Rejected despite ≥85%', apps.filter(a => a.score >= 85 && a.status === 'rejected').length, 'alert']],
        html: '<div class="grid g-2"><div class="card">' + CX.cardHead('Average score by stage', 'A rising score along the funnel means matching predicts hiring') + CX.chart.hbars(byStatus, { max: 100, suffix: '%' }) + '</div><div class="card">' + CX.cardHead('Most frequent skill gaps', 'Missing in applications') + (gaps.length ? CX.chart.hbars(gaps.map(g => Object.assign(g, { color: 'var(--status-danger)' }))) : '<p class="t-sm c-3">No gaps.</p>') + '</div></div>' +
          '<div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('Outcome by match tier') + '</div><div id="rt"></div></div>',
        after(el) { CX.table(CX.$('#rt', el), { rows: tiers.map((t, i) => Object.assign({ id: i + 1 }, t)), noFoot: true, minWidth: 520, columns: [{ key: 't', label: 'Tier', render: t => '<b style="color:var(--text-primary)">' + t.t + '</b>' }, { key: 'n', label: 'Applications', cls: 'num' }, { key: 'hired', label: 'Hired', cls: 'num' }, { key: 'rej', label: 'Rejected', cls: 'num' }, { key: 'rate', label: 'Hire rate', cls: 'num', sortValue: t => t.n ? t.hired / t.n : 0, render: t => t.n ? Math.round(t.hired / t.n * 100) + '%' : '—' }] }); },
        csv: { header: ['Candidate', 'Job offer', 'Status', 'Match %'], rows: apps.map(a => [CX.fullName(CX.find('candidates', a.candidateId)), CX.find('jobs', a.jobId).title, CX.APP[a.status].label, a.score]) } };
    },
    missions(from, to) {
      const d = CX.db, ms = d.missions.filter(m => CX.overlap(m.start, m.end, from, to));
      const byClient = d.clients.map(c => ({ label: c.name, value: ms.filter(m => m.clientId === c.id).length })).filter(x => x.value).sort((a, b) => b.value - a.value);
      const staffed = ms.filter(m => S.team(m.id).length >= m.consultantsRequired).length;
      return { kpis: [['Missions in period', ms.length, 'folder'], ['Active', ms.filter(m => m.status === 'Active').length, 'activity'], ['Completed', ms.filter(m => m.status === 'Completed').length, 'check-circle'], ['Fully staffed', ms.length ? Math.round(staffed / ms.length * 100) + '%' : '—', 'users']],
        html: '<div class="grid g-2"><div class="card">' + CX.cardHead('Status') + CX.chart.donut({ items: ['Planned', 'Active', 'Completed'].map((s, i) => ({ label: s, value: ms.filter(m => m.status === s).length, color: ['var(--chart-4)', 'var(--status-success)', 'var(--status-neutral)'][i] })), centerLabel: 'Missions', size: 140 }) + '</div><div class="card">' + CX.cardHead('Missions by client') + CX.chart.hbars(byClient.map((x, i) => Object.assign(x, { color: COLORS[i % 6] }))) + '</div></div>' +
          '<div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('Missions') + '</div><div id="rt"></div></div>',
        after(el) { CX.table(CX.$('#rt', el), { rows: ms, noun: 'missions', minWidth: 760, onRow: id => CX.go('#/missions/' + id), columns: [{ key: 'title', label: 'Mission', render: m => '<div class="cell-title"><b>' + esc(m.title) + '</b><span>' + esc(CX.find('clients', m.clientId).name) + '</span></div>' }, { key: 'status', label: 'Status', render: m => CX.badge(m.status) }, { key: 'start', label: 'Period', render: m => '<span class="nowrap">' + CX.fmtDate(m.start, true) + ' – ' + CX.fmtDate(m.end, true) + '</span>' }, { key: 'staff', label: 'Staffing', sortValue: m => S.team(m.id).length / m.consultantsRequired, render: m => S.team(m.id).length + '/' + m.consultantsRequired }, { key: 'budget', label: 'Budget' }] }); },
        csv: { header: ['Mission', 'Client', 'Status', 'Start', 'End', 'Consultants required', 'Assigned', 'Budget'], rows: ms.map(m => [m.title, CX.find('clients', m.clientId).name, m.status, m.start, m.end, m.consultantsRequired, S.team(m.id).length, m.budget]) } };
    },
    utilization(from, to) {
      const d = CX.db, rows = d.consultants.map(k => ({ id: k.id, k, u: S.utilization(k, from, to < CX.TODAY ? to : CX.TODAY) })).sort((a, b) => b.u - a.u);
      const avg = Math.round(rows.reduce((s, r) => s + r.u, 0) / rows.length);
      const months = monthsBetween(from, to).filter(m => m <= CX.TODAY.slice(0, 7));
      const series = months.map(m => { const s = m + '-01', e = CX.iso(new Date(+m.slice(0, 4), +m.slice(5), 0)); return Math.round(d.consultants.reduce((acc, k) => acc + S.utilization(k, s, e < CX.TODAY ? e : CX.TODAY), 0) / d.consultants.length); });
      const bySen = ['Junior', 'Confirmed', 'Senior', 'Lead'].map((s, i) => { const l = rows.filter(r => r.k.seniority === s); return { label: s, value: l.length ? Math.round(l.reduce((a, r) => a + r.u, 0) / l.length) : 0, color: COLORS[i] }; });
      return { kpis: [['Avg. utilization', avg + '%', 'pie-chart'], ['Above 85%', rows.filter(r => r.u >= 85).length, 'trending-up'], ['Below 50% (bench)', rows.filter(r => r.u < 50).length, 'trending-down'], ['Available today', d.consultants.filter(k => S.status(k) === 'Available').length, 'user-check']],
        html: '<div class="grid g-2-1"><div class="card">' + CX.cardHead('Utilization per month', 'Billable allocation of working days') + '<div id="r1"></div></div><div class="card">' + CX.cardHead('By seniority') + CX.chart.hbars(bySen, { max: 100, suffix: '%' }) + '</div></div>' +
          '<div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('Consultants') + '</div><div id="rt"></div></div>',
        after(el) {
          if (months.length) CX.chart.line(CX.$('#r1', el), { labels: months.map(m => CX.MON[+m.slice(5) - 1]), area: true, suffix: '%', series: [{ name: 'Utilization', color: 'var(--chart-1)', data: series }] }); else CX.$('#r1', el).innerHTML = '<p class="t-sm c-3">Range is in the future.</p>';
          CX.table(CX.$('#rt', el), { rows, sort: 'u', dir: -1, noun: 'consultants', pageSize: 8, minWidth: 620, onRow: id => CX.go('#/consultants/' + id), columns: [{ key: 'name', label: 'Consultant', sortValue: r => CX.fullName(r.k), render: r => CX.person(CX.fullName(r.k), r.k.title, r.k.id) }, { key: 'sen', label: 'Seniority', sortValue: r => r.k.seniority, render: r => r.k.seniority }, { key: 'u', label: 'Utilization', render: r => '<div class="row gap-8" style="min-width:140px">' + CX.progress(r.u, r.u >= 85 ? 'var(--status-success)' : r.u >= 50 ? 'var(--chart-1)' : 'var(--status-warning)') + '<span class="t-cap">' + r.u + '%</span></div>' }, { key: 'st', label: 'Today', sortValue: r => S.status(r.k), render: r => CX.badge(S.status(r.k)) }] });
        },
        csv: { header: ['Consultant', 'Seniority', 'Utilization %', 'Status today'], rows: rows.map(r => [CX.fullName(r.k), r.k.seniority, r.u, S.status(r.k)]) } };
    },
    satisfaction(from, to) {
      const d = CX.db, rv = d.reviews.filter(r => r.date >= from && r.date <= to), st = S.reviewStats(rv);
      const byClient = d.clients.map(c => { const l = rv.filter(r => r.clientId === c.id); return { id: c.id, c, n: l.length, s: S.reviewStats(l) }; }).filter(x => x.n);
      return { kpis: [['Average rating', rv.length ? st.overall.toFixed(1) + ' / 5' : '—', 'star'], ['Satisfied (≥4★)', rv.length ? st.satisfaction + '%' : '—', 'trending-up'], ['Reviews', rv.length, 'message'], ['Lowest criterion', rv.length ? S.CRITERIA.slice().sort((a, b) => st[a[0]] - st[b[0]])[0][1] : '—', 'alert']],
        html: '<div class="grid g-2"><div class="card">' + CX.cardHead('Criteria') + CX.chart.hbars(S.CRITERIA.map((c, i) => ({ label: c[1], value: st[c[0]], color: COLORS[i] })), { max: 5 }) + '</div><div class="card">' + CX.cardHead('Rating distribution') + CX.chart.hbars(st.dist.map(x => ({ label: x.n + ' ★', value: x.count, color: x.n >= 4 ? 'var(--status-success)' : x.n === 3 ? 'var(--status-warning)' : 'var(--status-danger)' })), { max: Math.max(1, ...st.dist.map(x => x.count)) }) + '</div></div>' +
          '<div class="card p0"><div style="padding:20px 20px 0">' + CX.cardHead('By client') + '</div><div id="rt"></div></div>',
        after(el) { CX.table(CX.$('#rt', el), { rows: byClient, noun: 'clients', minWidth: 640, onRow: id => CX.go('#/clients/' + id), columns: [{ key: 'name', label: 'Client', sortValue: x => x.c.name, render: x => '<b style="color:var(--text-primary)">' + esc(x.c.name) + '</b>' }, { key: 'n', label: 'Reviews', cls: 'num' }].concat(S.CRITERIA.map(c => ({ key: c[0], label: c[1].split(' ')[0], cls: 'num', sortValue: x => x.s[c[0]], render: x => x.s[c[0]].toFixed(1) }))) }); },
        csv: { header: ['Date', 'Client', 'Mission', 'Quality', 'Deadlines', 'Communication', 'Overall'], rows: rv.map(r => [r.date, CX.find('clients', r.clientId).name, CX.find('missions', r.missionId).title, r.quality, r.deadlines, r.communication, r.overall]) } };
    }
  };

  CX.route('/reports', { nav: 'reports', crumbs: [['Insights', '#/reports'], ['Reports & Analytics']], render(el, ctx) {
    const TABS = ALL_TABS.filter(t => CX.can('report.' + t.id));
    const q = ctx.query, tab = TABS.some(t => t.id === q.tab) ? q.tab : TABS[0].id, preset = q.range || '12m';
    let from = q.from, to = q.to || CX.TODAY;
    if (preset !== 'custom' || !from) { const p = PRESETS.find(x => x[0] === preset) || PRESETS[3]; from = CX.addDays(CX.TODAY, -(p[2] || 365)); to = CX.TODAY; }
    const rep = build[tab](from, to);
    const scheduled = CX.db.settings.scheduledReports || [];
    el.innerHTML = CX.pageHeader('Reports & Analytics', 'Data from ' + CX.fmtDate(from) + ' to ' + CX.fmtDate(to) + '.', CX.btn('Schedule', 'btn-outline', 'id="sch"', 'clock') + CX.btn('Print / PDF', 'btn-outline', 'id="pdf"', 'printer') + CX.btn('Export CSV', 'btn-primary', 'id="csv"', 'download')) +
      '<div class="card p16"><form class="row wrap gap-12" id="rng" novalidate style="align-items:flex-end"><div class="field" style="width:200px"><label for="f-range">Date range</label><select class="select" id="f-range" name="range">' + PRESETS.map(p => '<option value="' + p[0] + '"' + (p[0] === preset ? ' selected' : '') + '>' + p[1] + '</option>').join('') + '</select></div>' +
      '<div class="field" style="width:170px"' + (preset === 'custom' ? '' : ' hidden') + '><label for="f-from">From</label><input class="input" type="date" id="f-from" name="from" value="' + from + '" max="' + CX.TODAY + '" required><span class="err">Required.</span></div>' +
      '<div class="field" style="width:170px"' + (preset === 'custom' ? '' : ' hidden') + '><label for="f-to">To</label><input class="input" type="date" id="f-to" name="to" value="' + to + '" data-after="from" required><span class="err">Required.</span></div>' +
      (preset === 'custom' ? '<button class="btn btn-primary" type="submit">Apply</button>' : '') + '<span class="grow"></span>' + (scheduled.length ? '<span class="t-cap c-3">' + I('clock', 12) + ' ' + CX.plural(scheduled.length, 'scheduled report') + ' · <button type="button" class="link-btn" id="schl">Manage</button></span>' : '') + '</form></div>' +
      CX.tabs(TABS, tab) +
      '<div class="grid g-4">' + rep.kpis.map((k, i) => '<div class="card kpi"><div class="top"><span>' + esc(k[0]) + '</span><span class="ib tone-' + ['brand', 'accent', 'success', 'info'][i] + '">' + I(k[2], 16) + '</span></div><div class="t-kpi" style="font-size:' + (String(k[1]).length > 10 ? '18px' : '') + '">' + esc(k[1]) + '</div></div>').join('') + '</div>' + rep.html;
    if (rep.after) rep.after(el);
    const go = (o) => CX.go('#/reports?' + Object.entries(Object.assign({ tab, range: preset }, o)).filter(e => e[1]).map(e => e[0] + '=' + encodeURIComponent(e[1])).join('&'));
    CX.on(el, 'click', '[data-tab]', (e, b) => go({ tab: b.dataset.tab, from: preset === 'custom' ? from : '', to: preset === 'custom' ? to : '' }));
    const f = CX.$('#rng', el);
    f.range.onchange = () => go({ range: f.range.value, from: f.range.value === 'custom' ? from : '', to: f.range.value === 'custom' ? to : '' });
    f.addEventListener('submit', e => { e.preventDefault(); if (CX.validate(f)) go({ range: 'custom', from: f.from.value, to: f.to.value }); });
    CX.$('#csv', el).onclick = () => { CX.downloadCSV('report-' + tab + '-' + from + '_' + to + '.csv', rep.csv.header, rep.csv.rows); CX.toast('Export ready', rep.csv.rows.length + ' rows · report-' + tab + '.csv'); };
    CX.$('#pdf', el).onclick = () => window.print();
    const manage = () => CX.modal({ title: 'Scheduled reports', icon: 'clock', body: (CX.db.settings.scheduledReports || []).map((s, i) => '<div class="list-item"><div class="cell-title grow"><b>' + esc(ALL_TABS.find(t => t.id === s.tab).label) + ' · ' + esc(s.freq) + '</b><span>to ' + esc(s.email) + ' · ' + s.format + '</span></div><button type="button" class="icon-btn ghost sm" data-rm-s="' + i + '" aria-label="Delete schedule">' + I('trash', 14) + '</button></div>').join('') || '<p class="c-2" style="margin:0">No scheduled reports.</p>',
      onMount: (root, close) => CX.on(root, 'click', '[data-rm-s]', (e, b) => { CX.db.settings.scheduledReports.splice(+b.dataset.rmS, 1); CX.save(); close(); CX.toast('Schedule deleted', null, 'info'); CX.router.render(); }) });
    const ml = CX.$('#schl', el); if (ml) ml.onclick = manage;
    CX.$('#sch', el).onclick = () => CX.modal({ title: 'Schedule this report', icon: 'clock', sub: 'Sent automatically by email.', body: '<form novalidate class="form-grid">' + CX.f.select({ name: 'tab', label: 'Report', value: tab, options: TABS.map(t => ({ value: t.id, label: t.label })) }) + CX.f.select({ name: 'freq', label: 'Frequency', value: 'Weekly', options: ['Daily', 'Weekly', 'Monthly'] }) +
      CX.f.input({ name: 'email', label: 'Recipients', type: 'email', value: CX.me().email, required: true, span: 'all' }) + CX.f.select({ name: 'format', label: 'Format', value: 'CSV', options: ['CSV', 'PDF'] }) + '</form>',
      actions: [{ label: 'Cancel', close: true }, { label: 'Schedule', cls: 'btn-primary', onClick: (close, root) => { const ff = CX.$('form', root); if (!CX.validate(ff)) return; const v = CX.formData(ff); (CX.db.settings.scheduledReports = CX.db.settings.scheduledReports || []).push(v); CX.save(); close(); CX.toast('Report scheduled', TABS.find(t => t.id === v.tab).label + ' · ' + v.freq + ' to ' + v.email); CX.router.render(); } }] });
  } });
})();
