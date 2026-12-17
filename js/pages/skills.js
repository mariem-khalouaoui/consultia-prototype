/* Skills & Matching › Skills Catalog — categories, search, create/edit/delete skills, usage stats. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc;
  const usage = (s) => {
    const d = CX.db;
    return { cand: d.candidates.filter(c => c.skills.some(x => x[0] === s.id)).length, cons: d.consultants.filter(c => c.skills.some(x => x[0] === s.id)).length,
      jobs: d.jobs.filter(j => j.skills.some(x => x[0] === s.id)).length, missions: d.missions.filter(m => m.skills.some(x => x[0] === s.id)).length };
  };

  function skillModal(s, after) {
    const isNew = !s;
    CX.modal({ title: isNew ? 'Add skill' : 'Edit skill', icon: 'award', sub: isNew ? 'New skills become available for job offers, missions and profiles.' : esc(s.name),
      body: '<form novalidate class="col gap-16">' + CX.f.input({ name: 'name', label: 'Skill name', value: s ? s.name : '', required: true, placeholder: 'e.g. GraphQL' }) +
        CX.f.select({ name: 'category', label: 'Category', value: s ? s.category : (CX.query().cat || CX.db.categories[0]), options: CX.db.categories, required: true }) +
        CX.f.textarea({ name: 'description', label: 'Description', value: s ? s.description : '', rows: 3, placeholder: 'What does this skill cover?' }) + '</form>',
      actions: [{ label: 'Cancel', close: true }, { label: isNew ? 'Add skill' : 'Save changes', cls: 'btn-primary', onClick: (close, root) => {
        const f = CX.$('form', root);
        if (!CX.validate(f, fail => { const n = f.name.value.trim().toLowerCase(); if (n && CX.db.skills.some(x => x.name.toLowerCase() === n && x !== s)) fail(f.name, 'This skill already exists in the catalog.'); })) return;
        const v = CX.formData(f);
        if (isNew) CX.db.skills.push({ id: CX.nextId(CX.db.skills), name: v.name, category: v.category, description: v.description });
        else Object.assign(s, { name: v.name, category: v.category, description: v.description });
        CX.save(); close(); CX.toast(isNew ? 'Skill added' : 'Skill updated', v.name + ' · ' + v.category); after();
      } }] });
  }

  CX.route('/skills', { nav: 'skills', crumbs: [['Skills & Matching', '#/skills'], ['Skills Catalog']], render(el, ctx) {
    const d = CX.db, cat = ctx.query.cat || '';
    el.innerHTML = CX.pageHeader('Skills Catalog', d.skills.length + ' skills in ' + d.categories.length + ' categories. Skills drive job requirements, profiles and matching.', CX.btn('Manage categories', 'btn-outline', 'id="cats"', 'layers') + CX.btn('Add skill', 'btn-primary', 'id="add"', 'plus')) +
      '<div class="grid g-skills"><div class="card p16"><div class="t-overline c-3" style="padding:4px 8px 8px">Categories</div><div class="settings-nav" style="position:static">' +
      '<button type="button" data-cat="" class="' + (!cat ? 'active' : '') + '">' + I('layers', 16) + '<span class="grow" style="text-align:left">All skills</span><span class="t-cap c-3">' + d.skills.length + '</span></button>' +
      d.categories.map(c => '<button type="button" data-cat="' + esc(c) + '" class="' + (cat === c ? 'active' : '') + '"><span class="grow truncate" style="text-align:left">' + esc(c) + '</span><span class="t-cap c-3">' + d.skills.filter(s => s.category === c).length + '</span></button>').join('') + '</div></div>' +
      '<div class="col gap-16">' + CX.toolbar({ placeholder: 'Search skills…', q: ctx.query.q || '', filters: [{ key: 'use', label: 'Usage', options: [{ value: 'demand', label: 'Required by jobs/missions' }, { value: 'unused', label: 'Not used yet' }] }] }) + '<div id="st"></div></div></div>';
    const filter = (s) => d.skills.filter(x => (!cat || x.category === cat) && (!s.q || (x.name + ' ' + x.description).toLowerCase().includes(s.q)) &&
      (!s.use || (s.use === 'demand' ? usage(x).jobs + usage(x).missions > 0 : Object.values(usage(x)).every(v => v === 0))));
    const st = () => ({ q: (CX.$('[data-q]', el).value || '').trim().toLowerCase(), use: CX.$('[data-filter=use]', el).value });
    const t = CX.table(CX.$('#st', el), { rows: filter(st()), noun: 'skills', pageSize: 10, minWidth: 720, sort: 'name', emptyIcon: 'award', columns: [
      { key: 'name', label: 'Skill', render: s => '<div class="cell-title" style="min-width:180px"><b class="nowrap">' + esc(s.name) + '</b><span class="truncate" style="max-width:200px">' + esc(s.description || '—') + '</span></div>' },
      { key: 'category', label: 'Category', render: s => '<span class="chip nowrap">' + esc(s.category) + '</span>' },
      { key: 'people', label: 'Profiles', cls: 'num', sortValue: s => usage(s).cand + usage(s).cons, render: s => { const u = usage(s); return '<span title="' + u.cand + ' candidates · ' + u.cons + ' consultants">' + (u.cand + u.cons) + '</span>'; } },
      { key: 'demand', label: 'Demand', cls: 'hide-xl', sortValue: s => usage(s).jobs + usage(s).missions, render: s => { const u = usage(s); return '<span class="t-cap nowrap">' + u.jobs + ' jobs · ' + u.missions + ' missions</span>'; } },
      { key: '', label: '', sort: false, cls: 'actions-cell', render: s => CX.menu(CX.moreBtn('Actions for ' + s.name), [{ label: 'Edit', icon: 'edit', act: 'edit', id: s.id }, { label: 'Find people with this skill', icon: 'search', act: 'who', id: s.id }, '-', { label: 'Delete', icon: 'trash', act: 'del', id: s.id, danger: true }]) }] });
    CX.bindToolbar(el, s => t.setRows(filter(s)));
    CX.on(el, 'click', '[data-cat]', (e, b) => CX.go('#/skills' + (b.dataset.cat ? '?cat=' + encodeURIComponent(b.dataset.cat) : '')));
    CX.$('#add', el).onclick = () => skillModal(null, () => CX.router.render());
    CX.on(el, 'click', '[data-act]', (e, b) => {
      const s = CX.find('skills', b.dataset.id), u = usage(s);
      if (b.dataset.act === 'edit') skillModal(s, () => CX.router.render());
      else if (b.dataset.act === 'who') {
        const people = (CX.allowed('#/candidates') ? d.candidates.map(c => ({ c, t: 'Candidate', h: '#/candidates/' + c.id })) : []).concat(CX.allowed('#/consultants') ? d.consultants.map(c => ({ c, t: 'Consultant', h: '#/consultants/' + c.id })) : []).filter(x => x.c.skills.some(k => k[0] === s.id))
          .map(x => Object.assign(x, { lvl: x.c.skills.find(k => k[0] === s.id)[1] })).sort((a, b2) => b2.lvl - a.lvl);
        CX.modal({ title: 'People with ' + s.name, sub: people.length + ' profiles', icon: 'users', body: people.length ? people.map(x => '<a class="list-item" style="color:inherit;text-decoration:none" href="' + x.h + '">' + CX.person(CX.fullName(x.c), x.t + ' · ' + x.c.title, x.c.id) + '<span class="grow"></span><span class="t-cap c-3">' + CX.LEVELS[x.lvl] + '</span>' + CX.prof(x.lvl) + '</a>').join('') : '<p class="c-2" style="margin:0">Nobody has this skill yet.</p>' });
      } else if (b.dataset.act === 'del') {
        const used = u.cand + u.cons + u.jobs + u.missions;
        if (u.jobs + u.missions) return CX.modal({ title: 'Skill in use', icon: 'alert', tone: 'warning', body: '<p class="c-2" style="margin:0"><b>' + esc(s.name) + '</b> is required by ' + u.jobs + ' job offer(s) and ' + u.missions + ' mission(s). Remove it from those requirements before deleting it.</p>' });
        CX.confirm({ title: 'Delete ' + s.name + '?', danger: true, confirmLabel: 'Delete skill', text: used ? 'It will be removed from ' + (u.cand + u.cons) + ' profile(s). This cannot be undone.' : 'This skill is not used anywhere.',
          onConfirm: () => { d.skills = d.skills.filter(x => x.id !== s.id); d.candidates.concat(d.consultants).forEach(p => { p.skills = p.skills.filter(k => k[0] !== s.id); }); CX.save(); CX.toast('Skill deleted', s.name, 'info'); CX.router.render(); } });
      }
    });
    CX.$('#cats', el).onclick = () => {
      const draw = (root) => { CX.$('#cat-list', root).innerHTML = d.categories.map((c, i) => '<div class="list-item"><span class="grow fw-500">' + esc(c) + '</span><span class="t-cap c-3">' + CX.plural(d.skills.filter(s => s.category === c).length, 'skill') + '</span><button type="button" class="icon-btn ghost sm" data-rm="' + i + '" aria-label="Delete category ' + esc(c) + '">' + I('trash', 14) + '</button></div>').join(''); };
      CX.modal({ title: 'Skill categories', icon: 'layers', body: '<div id="cat-list"></div><form class="row gap-8 top" novalidate><div class="grow">' + CX.f.input({ name: 'cat', placeholder: 'New category name', required: true, err: 'Enter a category name.' }) + '</div><button class="btn btn-primary" type="submit">' + I('plus', 16) + 'Add</button></form>',
        actions: [{ label: 'Done', cls: 'btn-primary', onClick: (close) => { close(); CX.router.render(); } }],
        onMount: (root) => { draw(root);
          CX.$('form', root).addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (!CX.validate(f, fail => { if (d.categories.some(c => c.toLowerCase() === f.cat.value.trim().toLowerCase())) fail(f.cat, 'This category already exists.'); })) return; d.categories.push(f.cat.value.trim()); CX.save(); f.reset(); draw(root); CX.toast('Category added'); });
          CX.on(root, 'click', '[data-rm]', (e, b) => { const c = d.categories[+b.dataset.rm]; if (d.skills.some(s => s.category === c)) return CX.toast('Category not empty', 'Move or delete its skills first.', 'warning'); d.categories.splice(+b.dataset.rm, 1); CX.save(); draw(root); CX.toast('Category deleted', c, 'info'); }); } });
    };
  } });
})();
