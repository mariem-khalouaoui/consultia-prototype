/* Composite components shared by several modules (= reusable Razor partials / view components). */
window.CX = window.CX || {};
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc;

  /* Skill requirement editor — used by Create job offer, Create mission, Candidate & Consultant skill management.
     items: [[skillId, level, mandatory]] ; opts.requirement=false hides Mandatory/Optional + weight (person skills).
     Long skill names never wrap: the skill column has a fixed min width and truncates with a tooltip (Figma fix #2). */
  CX.skillEditor = function (host, items, opts) {
    opts = opts || {};
    const req = opts.requirement !== false;
    let rows = (items || []).map(x => ({ id: x[0], level: x[1], mandatory: !!x[2] }));
    const options = (sel, taken) => CX.db.categories.map(cat => {
      const list = CX.db.skills.filter(s => s.category === cat && (s.id === sel || !taken.includes(s.id)));
      return list.length ? '<optgroup label="' + esc(cat) + '">' + list.map(s => '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</optgroup>' : '';
    }).join('');
    function draw() {
      const taken = rows.map(r => r.id);
      const tw = rows.reduce((s, r) => s + (r.mandatory ? 2 : 1), 0);
      host.innerHTML = '<div class="sk-editor' + (req ? '' : ' no-req') + '">' + (rows.length ? '<div class="sk-row head t-cap"><span>Skill</span><span>Required level</span>' + (req ? '<span>Requirement</span><span>Weight</span>' : '') + '<span></span></div>' : '') +
        rows.map((r, i) => '<div class="sk-row" data-i="' + i + '"><select class="select" data-k="id" aria-label="Skill" title="' + esc(CX.skillName(r.id)) + '">' + options(r.id, taken) + '</select>' +
          '<div class="row gap-8"><select class="select" data-k="level" aria-label="Level">' + [1, 2, 3, 4].map(l => '<option value="' + l + '"' + (l === r.level ? ' selected' : '') + '>' + CX.LEVELS[l] + '</option>').join('') + '</select>' + CX.prof(r.level) + '</div>' +
          (req ? '<div class="seg full"><button type="button" data-req="1" class="' + (r.mandatory ? 'active' : '') + '">Mandatory</button><button type="button" data-req="0" class="' + (r.mandatory ? '' : 'active') + '">Optional</button></div>' +
            '<span class="chip ' + (r.mandatory ? 'brand' : '') + '" title="Matching weight">×' + (r.mandatory ? 2 : 1) + '</span>' : '') +
          '<button type="button" class="icon-btn ghost sm" data-del aria-label="Remove ' + esc(CX.skillName(r.id)) + '">' + I('trash', 16) + '</button></div>').join('') +
        (rows.length ? '' : '<div class="empty" style="padding:24px"><p>No skills yet. Add the skills ' + (req ? 'this role requires' : 'this person has') + '.</p></div>') +
        '<div class="row between wrap mt-8"><button type="button" class="btn btn-outline btn-sm" data-add ' + (taken.length >= CX.db.skills.length ? 'disabled' : '') + '>' + I('plus', 14) + 'Add skill</button>' +
        (req ? '<span class="t-cap c-3">' + rows.filter(r => r.mandatory).length + ' mandatory · ' + rows.filter(r => !r.mandatory).length + ' optional · total weight ' + tw + '</span>' : '<span class="t-cap c-3">' + CX.plural(rows.length, 'skill') + '</span>') + '</div>' +
        '<div class="err t-cap c-danger" data-sk-err hidden></div></div>';
    }
    host.addEventListener('change', e => {
      const row = e.target.closest('.sk-row'); if (!row) return;
      const r = rows[+row.dataset.i];
      if (e.target.dataset.k === 'id') r.id = +e.target.value; else if (e.target.dataset.k === 'level') r.level = +e.target.value;
      draw();
    });
    host.addEventListener('click', e => {
      const row = e.target.closest('.sk-row');
      if (e.target.closest('[data-add]')) { const free = CX.db.skills.find(s => !rows.some(r => r.id === s.id)); if (free) { rows.push({ id: free.id, level: 2, mandatory: req }); draw(); const sels = CX.$$('.sk-row select[data-k=id]', host); sels[sels.length - 1].focus(); } }
      else if (row && e.target.closest('[data-del]')) { rows.splice(+row.dataset.i, 1); draw(); }
      else if (row && e.target.closest('[data-req]')) { rows[+row.dataset.i].mandatory = e.target.closest('[data-req]').dataset.req === '1'; draw(); }
    });
    draw();
    return {
      get: () => rows.map(r => req ? [r.id, r.level, r.mandatory] : [r.id, r.level]),
      validate(min) {
        const err = CX.$('[data-sk-err]', host);
        const bad = rows.length < (min || 1) ? 'Add at least ' + (min || 1) + ' skill.' : req && !rows.some(r => r.mandatory) ? 'At least one skill must be mandatory.' : '';
        err.hidden = !bad; err.textContent = bad;
        if (bad) CX.$('[data-add]', host).focus();
        return !bad;
      }
    };
  };

  /* Skills list for read-only display (requirements or person skills) */
  CX.skillList = (items, req) => '<div class="col">' + items.map(s => '<div class="list-item"><span class="grow truncate fw-500" title="' + esc(CX.skillName(s[0])) + '">' + esc(CX.skillName(s[0])) + '</span>' +
    (req ? (s[2] ? CX.badge('Mandatory · ×2', 'brand', true) : CX.badge('Optional · ×1', 'neutral', true)) : '') + '<span class="t-cap c-3 nowrap" style="width:84px;text-align:right">' + CX.LEVELS[s[1]] + '</span>' + CX.prof(s[1]) + '</div>').join('') + '</div>';

  /* Comments thread (candidate profile, application drawer) */
  CX.comments = function (host, list, onAdd) {
    function draw() {
      host.innerHTML = '<div class="col gap-16">' + (list.length ? list.map(c => '<div class="comment">' + CX.avatar(c.author, 'sm') + '<div class="bubble"><div class="row between"><b class="t-sm">' + esc(c.author) + '</b><span class="t-cap c-3">' + CX.fmtDate(c.date) + '</span></div><div class="t-sm c-2 mt-4" style="white-space:pre-wrap">' + esc(c.text) + '</div></div></div>').join('')
        : '<p class="t-sm c-3" style="margin:0">No comments yet.</p>') +
        '<form class="comment" novalidate>' + CX.avatar(CX.me().name, 'sm', 3) + '<div class="grow col gap-8"><div class="field"><textarea class="textarea" name="text" rows="2" placeholder="Add a comment… (visible to the hiring team)" required aria-label="Comment" style="min-height:64px"></textarea><span class="err">Write a comment first.</span></div>' +
        '<div class="row end"><button class="btn btn-primary btn-sm" type="submit">' + I('message', 14) + 'Post comment</button></div></div></form></div>';
      const f = CX.$('form', host); CX.liveClear(f);
      f.addEventListener('submit', e => { e.preventDefault(); if (!CX.validate(f)) return; list.push({ author: CX.me().name, date: CX.TODAY, text: f.text.value.trim() }); CX.save(); if (onAdd) onAdd(); draw(); CX.toast('Comment posted'); });
    }
    draw();
  };
  /* Ranked match row (matching results, job "Top matches", mission staffing suggestions) */
  CX.rankCard = function (r, i, href, requirements, opts) {
    opts = opts || {};
    const p = r.person, chips = r.items.map(it => '<span class="skill-tag ' + (it.status === 'missing' ? 'missing' : '') + '" title="' + esc(CX.skillName(it.skillId)) + ': ' + (it.level ? CX.LEVELS[it.level] : 'missing') + ' / ' + CX.LEVELS[it.required] + ' required' + (it.mandatory ? ' (mandatory)' : '') + '">' +
      (it.status === 'match' ? '<span class="c-success" style="display:inline-flex">' + I('check', 12) + '</span>' : it.status === 'partial' ? '<span class="c-warning" style="display:inline-flex">' + I('minus', 12) + '</span>' : I('x', 12)) + esc(CX.skillName(it.skillId)) + '</span>').join('');
    return '<div class="card rank-card' + (opts.selected ? ' selected' : '') + '">' + (opts.select ? '<label class="check" title="Select for comparison"><input type="checkbox" data-cmp="' + p.id + '"' + (opts.selected ? ' checked' : '') + ' aria-label="Compare ' + esc(CX.fullName(p)) + '"></label>' : '<span class="rank-no' + (i === 0 ? ' top' : '') + '">' + (i + 1) + '</span>') +
      '<div class="row gap-12" style="min-width:0">' + CX.avatar(CX.fullName(p), 'md', p.id) + '<div class="cell-title"><a href="' + href + '"><b>' + esc(CX.fullName(p)) + '</b></a><span class="truncate">' + esc(p.title) + ' · ' + p.experience + ' yrs</span>' +
      (opts.extra ? '<span class="mt-4">' + opts.extra + '</span>' : '') + '</div></div>' +
      '<div class="row wrap gap-6 rank-skills">' + chips + '</div>' +
      '<div class="row gap-12 end">' + CX.ring(r.score, 52, 5) + '<div class="col gap-4" style="min-width:96px"><span class="t-sm fw-500">' + CX.svc.tierLabel(r.score) + '</span><span class="t-cap c-3">' + r.matched.length + ' met · ' + r.partial.length + ' partial · ' + r.missing.length + ' missing</span>' +
      '<button type="button" class="link-btn" style="text-align:left" data-detail="' + p.id + '">Score details</button></div>' + (opts.action || '') + '</div></div>';
  };

  /* Score breakdown modal — explains every point of a match */
  CX.scoreDetails = function (person, requirements, targetTitle, href) {
    const r = CX.svc.match(requirements, person.skills);
    const aiOn = CX.db.settings.preferences.aiExplanations;
    CX.modal({ title: 'Score details — ' + CX.fullName(person), sub: 'for ' + esc(targetTitle), size: 'lg',
      body: '<div class="row gap-16 wrap">' + CX.ring(r.score, 88, 8) + '<div class="col gap-4 grow"><div class="t-h3">' + CX.svc.tierLabel(r.score) + '</div><div class="t-sm c-2">' + r.earned + ' of ' + r.total + ' weighted points · ' + r.matched.length + ' met, ' + r.partial.length + ' partial, ' + r.missing.length + ' missing</div>' +
        (r.mandatoryMissing.length ? '<div class="alert danger mt-8">' + I('alert', 16) + '<div>Missing mandatory: ' + r.mandatoryMissing.map(x => esc(CX.skillName(x.skillId))).join(', ') + '</div></div>' : '') + '</div></div>' +
        '<div><div class="bd-row head"><span>Skill</span><span>Required</span><span>Candidate</span><span>Contribution</span><span style="text-align:right">Points</span></div>' +
        r.items.map(it => '<div class="bd-row"><span class="row gap-6" style="min-width:0"><span class="truncate fw-500" title="' + esc(CX.skillName(it.skillId)) + '">' + esc(CX.skillName(it.skillId)) + '</span>' + (it.mandatory ? CX.badge('×2', 'brand', true) : CX.badge('×1', 'neutral', true)) + '</span>' +
          '<span class="row gap-6">' + CX.prof(it.required, true) + '<span class="t-cap">' + CX.LEVELS[it.required] + '</span></span><span class="row gap-6">' + (it.level ? CX.prof(it.level, true) + '<span class="t-cap">' + CX.LEVELS[it.level] + '</span>' : '<span class="t-cap c-danger">Missing</span>') + '</span>' +
          CX.progress(it.factor * 100, it.status === 'match' ? 'var(--status-success)' : it.status === 'partial' ? 'var(--status-warning)' : 'var(--status-danger)') + '<span class="tnum fw-500" style="text-align:right">' + it.points + ' / ' + it.weight + '</span></div>').join('') + '</div>' +
        '<div class="alert info">' + I('info', 16) + '<div><b>Formula</b><span class="desc">Score = Σ(weight × level factor) ÷ Σ(weight). Weight: mandatory 2, optional 1. Factor: 1 at or above the required level, ×0.5 per level below, 0 if missing. Computed locally — no external AI.</span></div></div>' +
        '<div class="card ai-panel p16"><div class="row between wrap"><div class="row gap-8">' + I('sparkles', 16) + '<b class="t-sm">Explanation</b>' + CX.badge('Optional add-on', 'accent', true) + '</div>' +
        (aiOn ? '' : '<a class="t-sm fw-500" href="#/settings/preferences">Enable in settings</a>') + '</div><div id="xpl" class="t-sm c-2 mt-8">' + (aiOn ? '<button type="button" class="btn btn-outline btn-sm" id="xpl-btn">' + I('sparkles', 14) + 'Generate explanation</button>' : 'Explanations are turned off. The score above never depends on them.') + '</div></div>',
      actions: [{ label: 'Close', close: true }].concat(href ? [{ label: 'Open profile', cls: 'btn-primary', icon: 'user', onClick: (close) => { close(); CX.go(href); } }] : []),
      onMount: (root) => { const b = CX.$('#xpl-btn', root); if (b) b.onclick = () => { const x = CX.$('#xpl', root); x.innerHTML = '<div class="skeleton" style="height:14px;width:90%"></div><div class="skeleton mt-8" style="height:14px;width:70%"></div>'; setTimeout(() => { x.innerHTML = '<ul style="margin:0;padding-left:18px" class="col gap-4">' + CX.svc.explain(CX.fullName(person), r, targetTitle).map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>'; }, 500); }; } });
  };
})();
