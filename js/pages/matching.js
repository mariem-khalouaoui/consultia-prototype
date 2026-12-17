/* Skills & Matching › Candidate Matching (setup), Matching Results (ranking + skill-gap view), Candidate Comparison. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc, S = CX.svc;

  const target = (type, id) => { const t = type === 'job' ? CX.find('jobs', id) : CX.find('missions', id); return t ? { type, id: t.id, title: t.title, skills: t.skills, obj: t, sub: type === 'job' ? t.department + ' · ' + t.status : CX.find('clients', t.clientId).name + ' · ' + t.status } : null; };
  const poolOf = (p) => p === 'consultants' ? CX.db.consultants : CX.db.candidates;
  const personHref = (p, pool) => (pool === 'consultants' ? '#/consultants/' : '#/candidates/') + p.id;
  /* role scope: HR ranks candidates for job offers, Managers rank consultants for missions */
  const scope = () => ({ types: [CX.can('match.jobs') && 'job', CX.can('match.missions') && 'mission'].filter(Boolean), pools: [CX.can('match.jobs') && 'candidates', CX.can('match.missions') && 'consultants'].filter(Boolean) });
  const pick = (val, list) => list.includes(val) ? val : list[0];
  const segIf = (opts, cur, attr) => opts.length > 1 ? CX.seg(opts, cur, attr) : '';
  const qs = (o) => '?' + Object.keys(o).filter(k => o[k] !== '' && o[k] != null).map(k => k + '=' + encodeURIComponent(o[k])).join('&');

  /* ---------------- setup ---------------- */
  CX.route('/matching', { nav: 'matching', crumbs: () => [['Skills & Matching', '#/skills'], [CX.is('manager') ? 'Consultant Matching' : 'Candidate Matching']], render(el, ctx) {
    const d = CX.db;
    const sc = scope();
    const st = { type: pick(ctx.query.type, sc.types), id: +ctx.query.id || 0, pool: ctx.query.pool && sc.pools.includes(ctx.query.pool) ? ctx.query.pool : '', min: ctx.query.min || '0', mand: ctx.query.mand === '1', avail: ctx.query.avail === '1' };
    function draw() {
      const list = st.type === 'job' ? d.jobs.filter(j => j.status !== 'Closed') : d.missions.filter(m => m.status !== 'Completed');
      if (!list.some(x => x.id === st.id)) st.id = list[0].id;
      const pool = pick(st.pool || (st.type === 'job' ? 'candidates' : 'consultants'), sc.pools);
      const t = target(st.type, st.id);
      const preview = S.rank(t.skills, poolOf(pool), { min: +st.min, mandatoryOnly: st.mand }).filter(r => !(st.avail && pool === 'consultants' && S.status(r.person) !== 'Available'));
      el.innerHTML = CX.pageHeader(CX.is('manager') ? 'Consultant Matching' : 'Candidate Matching', (CX.is('manager') ? 'Rank consultants against the skills a client mission requires.' : 'Rank candidates against the skills a job offer requires.') + ' Scores are computed locally from weighted skill levels.', CX.linkBtn('Skills catalog', '#/skills', 'btn-outline', 'award')) +
        '<div class="grid g-main-aside"><div class="stack"><div class="card"><div class="form-section">' + CX.cardHead('1 · What are you staffing?') + segIf([{ id: 'job', icon: 'briefcase', label: 'Job offer' }, { id: 'mission', icon: 'folder', label: 'Client mission' }].filter(o => sc.types.includes(o.id)), st.type, 'data-type') +
        '<div class="grid g-2">' + list.map(x => { const tt = target(st.type, x.id); return '<button type="button" class="select-card' + (x.id === st.id ? ' active' : '') + '" data-target="' + x.id + '"><span class="ib ib-36 tone-' + (st.type === 'job' ? 'brand' : 'info') + '">' + I(st.type === 'job' ? 'briefcase' : 'folder', 16) + '</span><span class="cell-title"><b class="truncate">' + esc(tt.title) + '</b><span class="truncate">' + esc(tt.sub) + ' · ' + CX.plural(tt.skills.length, 'skill') + '</span></span></button>'; }).join('') + '</div></div></div>' +
        '<div class="card"><div class="form-section">' + CX.cardHead('2 · Who should be ranked?') + (sc.pools.length > 1 ? CX.seg([{ id: 'candidates', icon: 'users', label: 'Candidates (' + d.candidates.length + ')' }, { id: 'consultants', icon: 'user-check', label: 'Consultants (' + d.consultants.length + ')' }], pool, 'data-pool') : '<div class="t-sm c-2">' + I(pool === 'candidates' ? 'users' : 'user-check', 14) + ' ' + (pool === 'candidates' ? d.candidates.length + ' candidates in the talent pool' : d.consultants.length + ' consultants on the bench and on missions') + '</div>') +
        '<div class="form-grid"><div class="field"><label for="min">Minimum score: <b id="minv">' + st.min + '%</b></label><input id="min" type="range" min="0" max="100" step="5" value="' + st.min + '" style="accent-color:var(--action-secondary)"></div>' +
        '<div class="col gap-12" style="justify-content:flex-end">' + CX.f.switch('mand', 'Only profiles meeting every mandatory skill', st.mand) + (pool === 'consultants' ? CX.f.switch('avail', 'Only consultants available today', st.avail) : '') + '</div></div></div></div>' +
        '<div class="card">' + CX.cardHead('Requirements for ' + t.title, 'Edit them on the ' + (st.type === 'job' ? 'job offer' : 'mission'), '<a class="t-sm fw-500" href="#/' + (st.type === 'job' ? 'jobs' : 'missions') + '/' + t.id + '/edit">Edit</a>') + CX.skillList(t.skills, true) + '</div></div>' +
        '<div class="stack" style="position:sticky;top:88px"><div class="card"><div class="t-h4">Preview</div><div class="t-cap c-3 mt-4">' + CX.plural(preview.length, 'profile') + ' match these criteria</div><div class="mt-16">' +
        (preview.length ? preview.slice(0, 5).map(r => '<div class="list-item">' + CX.person(CX.fullName(r.person), r.person.title, r.person.id) + '<span class="grow"></span>' + CX.badge(r.score + '%', r.score >= 85 ? 'success' : r.score >= 65 ? 'brand' : r.score >= 40 ? 'warning' : 'danger', true) + '</div>').join('') : '<p class="t-sm c-3" style="margin:0">Nobody meets these criteria. Lower the minimum score.</p>') + '</div>' +
        '<a class="btn btn-primary btn-block mt-16" href="#/matching/results' + qs({ type: st.type, id: st.id, pool, min: st.min, mand: st.mand ? 1 : '', avail: st.avail ? 1 : '' }) + '">' + I('sparkles', 16) + 'Run matching</a></div>' +
        '<div class="card"><div class="t-h4">Scoring rules</div><div class="col gap-8 mt-16 t-sm">' + CX.kv('Mandatory skill', 'weight ×2') + CX.kv('Optional skill', 'weight ×1') + CX.kv('Level ≥ required', '100% of weight') + CX.kv('1 level below', '50%') + CX.kv('2 levels below', '25%') + CX.kv('Missing', '0%') + '</div></div></div></div>';
    }
    draw();
    el.addEventListener('click', e => {
      const ty = e.target.closest('[data-type]'); if (ty) { st.type = ty.dataset.type; st.id = 0; st.pool = ''; return draw(); }
      const tg = e.target.closest('[data-target]'); if (tg) { st.id = +tg.dataset.target; return draw(); }
      const pl = e.target.closest('[data-pool]'); if (pl) { st.pool = pl.dataset.pool; return draw(); }
    });
    el.addEventListener('input', e => { if (e.target.id === 'min') { st.min = e.target.value; CX.$('#minv', el).textContent = st.min + '%'; } });
    el.addEventListener('change', e => { if (e.target.id === 'min') draw(); if (e.target.name === 'mand') { st.mand = e.target.checked; draw(); } if (e.target.name === 'avail') { st.avail = e.target.checked; draw(); } });
  } });

  /* ---------------- results ---------------- */
  CX.route('/matching/results', { nav: 'results', crumbs: [['Skills & Matching', '#/skills'], ['Matching Results']], render(el, ctx) {
    const q = ctx.query, sc = scope(), type = pick(q.type, sc.types), t = target(type, q.id || (type === 'job' ? 1 : (CX.db.missions.find(m => m.status !== 'Completed') || {}).id));
    if (!t) { el.innerHTML = '<div class="card">' + CX.empty('target', 'Nothing to match', 'This job offer or mission no longer exists.', '<a class="btn btn-primary" href="#/matching">New matching</a>') + '</div>'; return; }
    const pool = pick(q.pool || (type === 'job' ? 'candidates' : 'consultants'), sc.pools);
    let ranked = S.rank(t.skills, poolOf(pool), { min: +(q.min || 0), mandatoryOnly: q.mand === '1' });
    if (q.avail === '1' && pool === 'consultants') ranked = ranked.filter(r => S.status(r.person) === 'Available');
    const selected = new Set((sessionStorage.getItem('consultia.cmp.' + type + t.id + pool) || '').split(',').filter(Boolean).map(Number));
    const buckets = [['High ≥85', r => r.score >= 85, 'var(--status-success)'], ['Medium 65–84', r => r.score >= 65 && r.score < 85, 'var(--chart-1)'], ['Low 40–64', r => r.score >= 40 && r.score < 65, 'var(--status-warning)'], ['Critical <40', r => r.score < 40, 'var(--status-danger)']];
    const gap = t.skills.map(s => { const all = ranked.length || 1; const items = ranked.map(r => r.items.find(i => i.skillId === s[0])); return { s, met: items.filter(i => i.status === 'match').length / all * 100, part: items.filter(i => i.status === 'partial').length / all * 100, miss: items.filter(i => i.status === 'missing').length / all * 100 }; });
    const extra = (p) => pool === 'consultants' ? CX.badge(S.status(p)) : (() => { const a = S.appsOfCandidate(p.id).find(x => type === 'job' && x.jobId === t.id); return a ? CX.appBadge(a.status) : ''; })();
    el.innerHTML = CX.pageHeader('Matching results', '<span class="row wrap gap-8">' + CX.badge(type === 'job' ? 'Job offer' : 'Mission', type === 'job' ? 'brand' : 'info', true) + '<a class="fw-500" href="#/' + (type === 'job' ? 'jobs' : 'missions') + '/' + t.id + '">' + esc(t.title) + '</a><span class="c-3">· ' + CX.plural(ranked.length, pool === 'consultants' ? 'consultant' : 'candidate') + ' ranked</span></span>',
      CX.btn('Export', 'btn-outline', 'id="mx"', 'download') + CX.linkBtn('Adjust criteria', '#/matching' + qs({ type, id: t.id, pool, min: q.min, mand: q.mand, avail: q.avail }), 'btn-outline', 'sliders') +
      '<button type="button" class="btn btn-primary" id="cmp" ' + (selected.size < 2 ? 'disabled' : '') + '>' + I('scale', 16) + 'Compare (' + selected.size + ')</button>') +
      '<div class="grid g-4">' + CX.kpi('Best score', (ranked[0] ? ranked[0].score : 0) + '%', 'award', null, ranked[0] ? CX.fullName(ranked[0].person) : '—', 'success') + CX.kpi('Average score', (ranked.length ? Math.round(ranked.reduce((s, r) => s + r.score, 0) / ranked.length) : 0) + '%', 'target', null, 'Across ranked profiles') +
      CX.kpi('Meet all mandatory', ranked.filter(r => !r.mandatoryMissing.length).length, 'check-circle', null, 'of ' + ranked.length, 'accent') + CX.kpi('High matches', ranked.filter(r => r.score >= 85).length, 'sparkles', null, 'Score ≥ 85%', 'info') + '</div>' +
      '<div class="grid g-main-aside"><div class="col gap-12"><div class="row between wrap"><div class="t-h3">Ranking</div><div class="row gap-8">' + segIf([{ id: 'candidates', label: 'Candidates' }, { id: 'consultants', label: 'Consultants' }].filter(o => sc.pools.includes(o.id)), pool, 'data-pool') + '</div></div>' +
      '<div class="t-cap c-3">Tick 2–3 profiles to compare them side by side.</div>' +
      (ranked.length ? ranked.map((r, i) => CX.rankCard(r, i, personHref(r.person, pool), t.skills, { select: true, selected: selected.has(r.person.id), extra: extra(r.person),
        action: pool === 'consultants' && type === 'mission' && t.obj.status !== 'Completed' ? '<a class="btn btn-primary btn-sm" href="#/assignments/new?mission=' + t.id + '&consultant=' + r.person.id + '">Assign</a>' : '' })).join('') : '<div class="card">' + CX.empty('search', 'No profiles match', 'Lower the minimum score or relax the filters.', '<a class="btn btn-outline" href="#/matching' + qs({ type, id: t.id, pool }) + '">Adjust criteria</a>') + '</div>') + '</div>' +
      '<div class="stack"><div class="card">' + CX.cardHead('Score distribution') + CX.chart.hbars(buckets.map(b => ({ label: b[0], value: ranked.filter(b[1]).length, color: b[2] })), { max: Math.max(1, ranked.length) }) + '</div>' +
      '<div class="card">' + CX.cardHead('Skill coverage in the pool', 'Met · partial · missing at the required level') + '<div class="col gap-12">' + gap.map(g => '<div class="col gap-4"><div class="row between t-sm"><span class="truncate fw-500" title="' + esc(CX.skillName(g.s[0])) + '">' + esc(CX.skillName(g.s[0])) + (g.s[2] ? ' <span class="c-brand t-cap">×2</span>' : '') + '</span><span class="t-cap c-3 nowrap">' + Math.round(g.met) + '% met</span></div>' +
        '<div class="progress" style="display:flex"><span style="width:' + g.met + '%;background:var(--status-success);border-radius:0"></span><span style="width:' + g.part + '%;background:var(--status-warning);border-radius:0"></span><span style="width:' + g.miss + '%;background:var(--status-danger);opacity:.55;border-radius:0"></span></div></div>').join('') +
      CX.chart.legend([{ name: 'Met', color: 'var(--status-success)' }, { name: 'Partial', color: 'var(--status-warning)' }, { name: 'Missing', color: 'var(--status-danger)' }]) + '</div></div>' +
      '<div class="card">' + CX.cardHead('Most common gaps') + (() => { const g = gap.slice().sort((a, b) => b.miss - a.miss).filter(x => x.miss > 0).slice(0, 4); return g.length ? g.map(x => '<div class="list-item"><span class="ib ib-28 tone-danger">' + I('x', 14) + '</span><span class="grow t-sm fw-500 truncate">' + esc(CX.skillName(x.s[0])) + '</span><span class="t-cap c-3">' + Math.round(x.miss) + '% lack it</span></div>').join('') + '<p class="t-cap c-3" style="margin:12px 0 0">Consider training or a targeted job posting for these skills.</p>' : '<p class="t-sm c-3" style="margin:0">No gaps — every profile has every skill.</p>'; })() + '</div></div></div>';
    const save = () => sessionStorage.setItem('consultia.cmp.' + type + t.id + pool, Array.from(selected).join(','));
    el.addEventListener('change', e => {
      const cb = e.target.closest('[data-cmp]'); if (!cb) return;
      const id = +cb.dataset.cmp;
      if (cb.checked) { if (selected.size >= 3) { cb.checked = false; return CX.toast('Compare up to 3 profiles', 'Untick one first.', 'warning'); } selected.add(id); } else selected.delete(id);
      cb.closest('.rank-card').classList.toggle('selected', cb.checked); save();
      const b = CX.$('#cmp', el); b.disabled = selected.size < 2; b.lastChild.textContent = 'Compare (' + selected.size + ')';
    });
    CX.$('#cmp', el).onclick = () => CX.go('#/matching/compare' + qs({ type, id: t.id, pool, ids: Array.from(selected).join(',') }));
    CX.on(el, 'click', '[data-detail]', (e, b) => { const p = poolOf(pool).find(x => x.id === +b.dataset.detail); CX.scoreDetails(p, t.skills, t.title, personHref(p, pool)); });
    CX.on(el, 'click', '[data-pool]', (e, b) => CX.go('#/matching/results' + qs({ type, id: t.id, pool: b.dataset.pool, min: q.min, mand: q.mand })));
    CX.$('#mx', el).onclick = () => { CX.downloadCSV('matching-' + type + '-' + t.id + '.csv', ['Rank', 'Name', 'Title', 'Score %', 'Met', 'Partial', 'Missing', 'Missing mandatory'], ranked.map((r, i) => [i + 1, CX.fullName(r.person), r.person.title, r.score, r.matched.length, r.partial.length, r.missing.length, r.mandatoryMissing.map(x => CX.skillName(x.skillId)).join('; ')])); CX.toast('Export ready', ranked.length + ' ranked profiles exported.'); };
  } });

  /* ---------------- comparison ---------------- */
  CX.route('/matching/compare', { nav: 'results', crumbs: [['Skills & Matching', '#/skills'], ['Matching Results', '#/matching/results'], ['Compare']], render(el, ctx) {
    const q = ctx.query, sc = scope(), type = pick(q.type, sc.types), t = target(type, q.id || 1), pool = pick(q.pool, sc.pools);
    const people = (q.ids || '').split(',').map(Number).map(id => poolOf(pool).find(p => p.id === id)).filter(Boolean);
    if (!t || people.length < 2) { el.innerHTML = '<div class="card">' + CX.empty('scale', 'Pick profiles to compare', 'Select 2 or 3 profiles on the matching results page.', '<a class="btn btn-primary" href="#/matching/results' + qs({ type, id: q.id, pool }) + '">Back to results</a>') + '</div>'; return; }
    const res = people.map(p => S.match(t.skills, p.skills)), best = Math.max(...res.map(r => r.score));
    const cols = 'minmax(170px,1.1fr) repeat(' + people.length + ', minmax(170px,1fr))';
    const cell = (it) => '<div class="row gap-8">' + (it.status === 'match' ? '<span class="ib ib-28 tone-success">' + I('check', 14) + '</span>' : it.status === 'partial' ? '<span class="ib ib-28 tone-warning">' + I('minus', 14) + '</span>' : '<span class="ib ib-28 tone-danger">' + I('x', 14) + '</span>') +
      '<span class="col"><span class="t-sm fw-500">' + (it.level ? CX.LEVELS[it.level] : 'Missing') + '</span><span class="t-cap c-3">' + it.points + ' / ' + it.weight + ' pts</span></span></div>';
    el.innerHTML = CX.pageHeader(pool === 'consultants' ? 'Consultant comparison' : 'Candidate comparison', 'For <a class="fw-500" href="#/' + (type === 'job' ? 'jobs' : 'missions') + '/' + t.id + '">' + esc(t.title) + '</a>', CX.btn('Export', 'btn-outline', 'id="cx"', 'download'), ['#/matching/results' + qs({ type, id: t.id, pool }), 'Back to results']) +
      '<div class="card">' + CX.cardHead('Overall scores') + '<div id="cmp-ch"></div></div>' +
      '<div class="table-scroll"><div class="cmp-grid" style="grid-template-columns:' + cols + ';min-width:' + (190 + people.length * 190) + 'px"><div class="h">Profile</div>' +
      people.map((p, i) => '<div class="h col gap-8" style="align-items:flex-start">' + CX.person(CX.fullName(p), p.title, p.id, 'sm', personHref(p, pool)) + '<div class="row gap-8">' + CX.ring(res[i].score, 48, 5) + (res[i].score === best ? CX.badge('Best match', 'success') : '') + '</div></div>').join('') +
      t.skills.map(s => '<div class="col" style="align-items:flex-start;gap:2px"><span class="fw-500 truncate" style="max-width:100%" title="' + esc(CX.skillName(s[0])) + '">' + esc(CX.skillName(s[0])) + '</span><span class="t-cap c-3">' + CX.LEVELS[s[1]] + ' · ' + (s[2] ? 'Mandatory ×2' : 'Optional ×1') + '</span></div>' + res.map(r => cell(r.items.find(i => i.skillId === s[0]))).join('')).join('') +
      '<div class="h">Experience</div>' + people.map(p => '<div>' + p.experience + ' years</div>').join('') +
      '<div class="h">Location</div>' + people.map(p => '<div>' + esc(p.location) + '</div>').join('') +
      (pool === 'consultants' ? '<div class="h">Availability</div>' + people.map(p => '<div>' + CX.badge(S.status(p)) + '</div>').join('') + '<div class="h">Daily rate</div>' + people.map(p => '<div>' + p.dailyRate + ' TND</div>').join('') : '<div class="h">Other skills</div>' + people.map(p => '<div class="row wrap gap-4">' + p.skills.filter(x => !t.skills.some(s => s[0] === x[0])).slice(0, 4).map(x => '<span class="chip">' + esc(CX.skillName(x[0])) + '</span>').join('') + '</div>').join('')) +
      '<div class="h">Action</div>' + people.map((p, i) => '<div class="row gap-8 wrap"><button type="button" class="btn btn-outline btn-sm" data-detail="' + p.id + '">Details</button>' + (pool === 'consultants' && type === 'mission' ? '<a class="btn btn-primary btn-sm" href="#/assignments/new?mission=' + t.id + '&consultant=' + p.id + '">' + I('link', 14) + 'Assign</a>' : '<a class="btn btn-primary btn-sm" href="#/candidates/' + p.id + '">Profile</a>') + '</div>').join('') + '</div></div>';
    CX.chart.bars(CX.$('#cmp-ch', el), { labels: t.skills.map(s => CX.skillName(s[0]).slice(0, 12)), max: 4, height: 220, series: people.map((p, i) => ({ name: CX.fullName(p), color: 'var(--chart-' + (i + 1) + ')', data: t.skills.map(s => (p.skills.find(x => x[0] === s[0]) || [0, 0])[1]) })) });
    CX.$('#cmp-ch', el).insertAdjacentHTML('afterend', '<div class="row between wrap mt-8">' + CX.chart.legend(people.map((p, i) => ({ name: CX.fullName(p) + ' · ' + res[i].score + '%', color: 'var(--chart-' + (i + 1) + ')' }))) + '<span class="t-cap c-3">Bar height = proficiency level (1 Beginner → 4 Expert)</span></div>');
    CX.on(el, 'click', '[data-detail]', (e, b) => { const p = people.find(x => x.id === +b.dataset.detail); CX.scoreDetails(p, t.skills, t.title, personHref(p, pool)); });
    CX.$('#cx', el).onclick = () => { CX.downloadCSV('comparison-' + type + '-' + t.id + '.csv', ['Skill', 'Required', 'Mandatory'].concat(people.map(CX.fullName)), t.skills.map(s => [CX.skillName(s[0]), CX.LEVELS[s[1]], s[2] ? 'yes' : 'no'].concat(people.map(p => { const x = p.skills.find(k => k[0] === s[0]); return x ? CX.LEVELS[x[1]] : 'Missing'; }))).concat([['Score', '', ''].concat(res.map(r => r.score + '%'))])); CX.toast('Export ready'); };
  } });
})();
