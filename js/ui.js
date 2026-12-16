/* UI kit — the code equivalent of the Figma component library (and of Razor partials in the MVC target).
   Every builder returns an HTML string; interactive widgets take a host element. All user text goes through esc(). */
window.CX = window.CX || {};
(function () {
  const I = (n, s, c) => CX.icon(n, s, c);

  /* ---------- basics ---------- */
  const esc = CX.esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  CX.$ = (sel, root) => (root || document).querySelector(sel);
  CX.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  CX.on = (root, evt, sel, fn) => root.addEventListener(evt, e => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); });
  CX.go = (hash) => { if (location.hash === hash) CX.router.render(); else location.hash = hash; };
  CX.initials = (name) => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  CX.fullName = (p) => p ? p.first + ' ' + p.last : '—';
  CX.plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  CX.num = (n) => Number(n).toLocaleString('en-US');
  CX.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 150); }; };

  /* ---------- dates (formatted with the user's date-format preference) ---------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  CX.MON = MON;
  CX.parse = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  CX.iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  CX.addDays = (s, n) => { const d = CX.parse(s); d.setDate(d.getDate() + n); return CX.iso(d); };
  CX.daysBetween = (a, b) => Math.round((CX.parse(b) - CX.parse(a)) / 864e5);
  CX.fmtDate = (s, short) => {
    if (!s) return '—';
    const d = CX.parse(s), dd = String(d.getDate()).padStart(2, '0'), mm = String(d.getMonth() + 1).padStart(2, '0');
    if (short) return MON[d.getMonth()] + ' ' + dd;
    const f = (CX.db.settings.preferences || {}).dateFormat;
    if (f === 'DD/MM/YYYY') return dd + '/' + mm + '/' + d.getFullYear();
    if (f === 'YYYY-MM-DD') return s;
    return MON[d.getMonth()] + ' ' + dd + ', ' + d.getFullYear();
  };
  CX.fmtRange = (a, b) => CX.fmtDate(a) + ' → ' + CX.fmtDate(b);
  CX.relDays = (s) => {
    const n = CX.daysBetween(CX.TODAY, s);
    if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
    return n > 0 ? 'In ' + n + ' days' : Math.abs(n) + ' days ago';
  };
  CX.overlap = (a1, a2, b1, b2) => a1 <= b2 && b1 <= a2; // ISO strings compare lexically

  /* ---------- status vocab (single source of truth, mirrors the Figma badge mapping) ---------- */
  CX.APP = {
    applied: { label: 'Applied', tone: 'neutral', color: 'var(--status-neutral)' },
    review: { label: 'Under review', tone: 'brand', color: 'var(--chart-1)' },
    interview: { label: 'Interview', tone: 'accent', color: 'var(--chart-2)' },
    accepted: { label: 'Accepted', tone: 'success', color: 'var(--status-success)' },
    rejected: { label: 'Rejected', tone: 'danger', color: 'var(--status-danger)' }
  };
  CX.APP_ORDER = ['applied', 'review', 'interview', 'accepted', 'rejected'];
  CX.TONES = {
    Published: 'success', Draft: 'neutral', Closed: 'danger',
    Planned: 'info', Active: 'success', Completed: 'neutral', Inactive: 'neutral', Prospect: 'warning',
    Available: 'success', 'Partially available': 'warning', Assigned: 'brand', 'On leave': 'neutral',
    Scheduled: 'brand', Cancelled: 'danger',
    'Strong hire': 'success', Hire: 'brand', 'No hire': 'danger', 'On hold': 'warning'
  };
  CX.badge = (label, tone, nodot) => '<span class="badge b-' + (tone || CX.TONES[label] || 'neutral') + (nodot ? ' nodot' : '') + '">' + esc(label) + '</span>';
  CX.appBadge = (st) => CX.badge(CX.APP[st].label, CX.APP[st].tone);

  /* ---------- people ---------- */
  CX.avatar = (name, size, id) => '<span class="avatar av-' + (size || 'sm') + ' av-' + (1 + ((id || name.length) % 6)) + '" aria-hidden="true">' + esc(CX.initials(name)) + '</span>';
  CX.person = (name, sub, id, size, href) => '<div class="row gap-12" style="min-width:0">' + CX.avatar(name, size || 'sm', id) +
    '<div class="cell-title">' + (href ? '<a href="' + href + '"><b>' + esc(name) + '</b></a>' : '<b>' + esc(name) + '</b>') + (sub ? '<span class="truncate">' + esc(sub) + '</span>' : '') + '</div></div>';
  CX.avatarStack = (names) => '<span class="avatar-stack">' + names.slice(0, 4).map((n, i) => CX.avatar(n, 'xs', i + 1)).join('') +
    (names.length > 4 ? '<span class="avatar av-xs av-1">+' + (names.length - 4) + '</span>' : '') + '</span>';

  /* ---------- skills / scores ---------- */
  CX.skillName = (id) => (CX.find('skills', id) || { name: 'Unknown skill' }).name;
  CX.prof = (level, sm) => '<span class="prof l' + level + (sm ? ' sm' : '') + '" title="' + CX.LEVELS[level] + '"><i></i><i></i><i></i><i></i></span>';
  CX.skillTag = (id, level, extra) => '<span class="skill-tag ' + (extra || '') + '" title="' + esc(CX.skillName(id)) + ' · ' + CX.LEVELS[level] + '">' + esc(CX.skillName(id)) +
    (level ? '<span class="sep"></span>' + CX.prof(level, true) : '') + '</span>';
  CX.matchTier = (p) => p >= 85 ? 'high' : p >= 65 ? 'med' : p >= 40 ? 'low' : 'crit';
  CX.matchBar = (p) => '<span class="match ' + CX.matchTier(p) + '"><span class="track"><span class="fill" style="width:' + p + '%"></span></span><span class="val">' + p + '%</span></span>';
  CX.ring = (p, size, stroke) => {
    size = size || 64; stroke = stroke || 6; const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    const col = { high: 'var(--status-success)', med: 'var(--chart-1)', low: 'var(--status-warning)', crit: 'var(--status-danger)' }[CX.matchTier(p)];
    return '<span class="score-ring" style="width:' + size + 'px;height:' + size + 'px"><svg width="' + size + '" height="' + size + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r +
      '" fill="none" style="stroke:var(--chart-track)" stroke-width="' + stroke + '"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" style="stroke:' + col +
      '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + (c * p / 100) + ' ' + c + '"/></svg><span class="v" style="font-size:' + Math.round(size / 4.2) + 'px">' + p + '%</span></span>';
  };
  CX.stars = (n, size) => '<span class="stars" aria-label="' + n + ' out of 5">' + [1, 2, 3, 4, 5].map(i => CX.starIcon(i <= Math.round(n), size || 14)).join('') + '</span>';
  CX.progress = (p, color, thin) => '<span class="progress' + (thin ? ' thin' : '') + '"><span style="width:' + Math.max(0, Math.min(100, p)) + '%;' + (color ? 'background:' + color : '') + '"></span></span>';

  /* ---------- layout snippets ---------- */
  CX.pageHeader = (title, sub, actions, back) => '<div class="page-header"><div class="col gap-4">' + (back ? '<a class="back-link" href="' + back[0] + '">' + I('arrow-left', 16) + esc(back[1]) + '</a>' : '') +
    '<h1 class="t-h1">' + esc(title) + '</h1>' + (sub ? '<div class="c-2">' + sub + '</div>' : '') + '</div>' + (actions ? '<div class="actions">' + actions + '</div>' : '') + '</div>';
  CX.btn = (label, cls, attrs, icon) => '<button type="button" class="btn ' + (cls || 'btn-outline') + '" ' + (attrs || '') + '>' + (icon ? I(icon, 16) : '') + (label ? '<span>' + esc(label) + '</span>' : '') + '</button>';
  CX.linkBtn = (label, href, cls, icon) => '<a class="btn ' + (cls || 'btn-outline') + '" href="' + href + '">' + (icon ? I(icon, 16) : '') + '<span>' + esc(label) + '</span></a>';
  CX.kpi = (label, value, icon, delta, sub, tone) => '<div class="card kpi"><div class="top"><span>' + esc(label) + '</span><span class="ib ' + (tone ? 'tone-' + tone : '') + '">' + I(icon, 16) + '</span></div>' +
    '<div class="t-kpi">' + value + '</div><div class="row gap-6">' + (delta ? '<span class="delta ' + (delta[0] === '-' ? 'down' : 'up') + '">' + I(delta[0] === '-' ? 'trending-down' : 'trending-up', 12) + esc(delta) + '</span>' : '') +
    '<span class="t-cap c-3">' + esc(sub || 'vs last month') + '</span></div></div>';
  CX.empty = (icon, title, text, action) => '<div class="empty"><span class="ib tone-brand">' + I(icon, 24) + '</span><div class="t-h3">' + esc(title) + '</div><p>' + esc(text) + '</p>' + (action || '') + '</div>';
  CX.cardHead = (title, sub, right) => '<div class="card-head"><div><div class="t-h3">' + esc(title) + '</div>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div>' + (right || '') + '</div>';
  CX.kv = (k, v) => '<div class="kv"><span>' + esc(k) + '</span><span>' + v + '</span></div>';
  CX.tabs = (items, active, attr) => '<div class="tabs" role="tablist">' + items.map(t => '<button type="button" role="tab" class="tab' + (t.id === active ? ' active' : '') + '" ' + (attr || 'data-tab') + '="' + t.id + '">' +
    esc(t.label) + (t.count != null ? '<span class="count">' + t.count + '</span>' : '') + '</button>').join('') + '</div>';
  CX.seg = (items, active, attr) => '<div class="seg">' + items.map(t => '<button type="button" class="' + (t.id === active ? 'active' : '') + '" ' + (attr || 'data-seg') + '="' + t.id + '" ' + (t.title ? 'title="' + t.title + '" aria-label="' + t.title + '"' : '') + '>' +
    (t.icon ? I(t.icon, 14) : '') + (t.label ? esc(t.label) : '') + '</button>').join('') + '</div>';
  CX.menu = (trigger, items, cls) => '<div class="dd">' + trigger + '<div class="menu ' + (cls || '') + '" role="menu">' + items.map(it => it === '-' ? '<div class="menu-sep"></div>' :
    it.href ? '<a class="menu-item' + (it.danger ? ' danger' : '') + '" role="menuitem" href="' + it.href + '">' + I(it.icon || 'arrow-right', 16) + esc(it.label) + '</a>' :
      '<button type="button" class="menu-item' + (it.danger ? ' danger' : '') + '" role="menuitem" data-act="' + it.act + '"' + (it.id != null ? ' data-id="' + it.id + '"' : '') + '>' + I(it.icon || 'arrow-right', 16) + esc(it.label) + '</button>').join('') + '</div></div>';
  CX.moreBtn = (label) => '<button type="button" class="icon-btn ghost sm" data-dd aria-label="' + esc(label || 'More actions') + '" aria-haspopup="menu">' + I('more', 16) + '</button>';

  /* ---------- form builders (= Razor editor templates) ---------- */
  const fieldWrap = (o, control) => '<div class="field ' + (o.span ? 'span-' + o.span : '') + '"' + (o.hidden ? ' hidden' : '') + '>' + (o.label ? '<label for="f-' + o.name + '">' + esc(o.label) + (o.required ? ' <span class="c-danger">*</span>' : '') + '</label>' : '') +
    control + (o.help ? '<span class="help">' + esc(o.help) + '</span>' : '') + '<span class="err">' + esc(o.err || (o.label ? o.label + ' is required.' : 'This field is required.')) + '</span></div>';
  CX.f = {
    input: (o) => fieldWrap(o, (o.icon ? '<div class="input-icon">' + I(o.icon, 16) : '') + '<input class="input" id="f-' + o.name + '" name="' + o.name + '" type="' + (o.type || 'text') + '" value="' + esc(o.value == null ? '' : o.value) + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + (o.required ? ' required' : '') + (o.min != null ? ' min="' + o.min + '"' : '') + (o.max != null ? ' max="' + o.max + '"' : '') +
      (o.minlength ? ' minlength="' + o.minlength + '"' : '') + (o.autocomplete ? ' autocomplete="' + o.autocomplete + '"' : '') + (o.disabled ? ' disabled' : '') + (o.attrs || '') + '>' + (o.icon ? '</div>' : '')),
    select: (o) => fieldWrap(o, '<select class="select" id="f-' + o.name + '" name="' + o.name + '"' + (o.required ? ' required' : '') + (o.attrs || '') + '>' + (o.placeholder ? '<option value="">' + esc(o.placeholder) + '</option>' : '') +
      o.options.map(op => { const v = typeof op === 'object' ? op.value : op, l = typeof op === 'object' ? op.label : op; return '<option value="' + esc(v) + '"' + (String(v) === String(o.value) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>'),
    textarea: (o) => fieldWrap(o, '<textarea class="textarea" id="f-' + o.name + '" name="' + o.name + '" rows="' + (o.rows || 4) + '"' + (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + (o.required ? ' required' : '') + (o.minlength ? ' minlength="' + o.minlength + '"' : '') + '>' + esc(o.value || '') + '</textarea>'),
    check: (name, label, checked) => '<label class="check"><input type="checkbox" name="' + name + '"' + (checked ? ' checked' : '') + '>' + esc(label) + '</label>',
    switch: (name, label, checked) => '<label class="switch"><input type="checkbox" name="' + name + '"' + (checked ? ' checked' : '') + ' role="switch">' + (label ? '<span>' + esc(label) + '</span>' : '') + '</label>'
  };

  /* validate(form, extra) → true/false. Handles required, email, minlength, min/max dates (data-after="otherName"). */
  CX.validate = function (form, extra) {
    let firstBad = null;
    CX.$$('.field', form).forEach(f => f.classList.remove('error'));
    const fail = (el, msg) => { const fld = el.closest('.field'); if (fld) { fld.classList.add('error'); if (msg) fld.querySelector('.err').textContent = msg; } if (!firstBad) firstBad = el; };
    CX.$$('input, select, textarea', form).forEach(el => {
      if (el.disabled || el.closest('[hidden]')) return;
      const v = (el.value || '').trim();
      const label = (el.closest('.field') && el.closest('.field').querySelector('label') || { textContent: 'This field' }).textContent.replace('*', '').trim();
      if (el.required && !v) return fail(el, label + ' is required.');
      if (v && el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return fail(el, 'Enter a valid email address.');
      if (v && el.minLength > 0 && v.length < el.minLength) return fail(el, label + ' must be at least ' + el.minLength + ' characters.');
      if (v && el.type === 'number' && ((el.min !== '' && +v < +el.min) || (el.max !== '' && +v > +el.max))) return fail(el, label + ' must be between ' + el.min + ' and ' + el.max + '.');
      if (v && el.dataset.after) { const other = form.elements[el.dataset.after]; if (other && other.value && v < other.value) return fail(el, label + ' must be after ' + (other.closest('.field').querySelector('label').textContent.replace('*', '').trim()).toLowerCase() + '.'); }
      if (v && el.type === 'url' && !/^https?:\/\/|^[\w-]+(\.[\w-]+)+/.test(v)) return fail(el, 'Enter a valid website.');
    });
    if (extra) extra(fail);
    if (firstBad) { firstBad.focus(); return false; }
    return true;
  };
  CX.formData = (form) => { const o = {}; new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); CX.$$('input[type=checkbox]', form).forEach(c => { if (c.name) o[c.name] = c.checked; }); return o; };
  CX.liveClear = (form) => form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f) f.classList.remove('error'); });

  /* ---------- overlays ---------- */
  let openLayers = [];
  function layer(html, cls, onClose) {
    const ov = document.createElement('div');
    ov.className = 'overlay ' + (cls || '');
    ov.innerHTML = html;
    document.body.appendChild(ov);
    const prev = document.activeElement;
    const close = () => { if (!ov.isConnected) return; ov.remove(); openLayers = openLayers.filter(l => l.ov !== ov); if (onClose) onClose(); if (prev && prev.focus && prev.isConnected) prev.focus(); };
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
    CX.on(ov, 'click', '[data-close]', close);
    openLayers.push({ ov, close });
    setTimeout(() => { const f = ov.querySelector('[autofocus], input:not([type=hidden]), select, textarea, button:not([data-close])'); if (f) f.focus(); }, 30);
    return { root: ov, close };
  }
  CX.closeTop = () => { const l = openLayers[openLayers.length - 1]; if (l) { l.close(); return true; } return false; };
  CX.closeAll = () => openLayers.slice().forEach(l => l.close());

  /* modal({ title, sub, body, size, actions:[{label, cls, icon, onClick(close, root)}], onMount(root, close), icon, tone }) */
  CX.modal = function (o) {
    const acts = o.actions || [{ label: 'Close', cls: 'btn-outline', close: true }];
    const { root, close } = layer('<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="m-title">' +
      '<div class="modal-head"><div class="row top gap-12">' + (o.icon ? '<span class="ib ib-36 tone-' + (o.tone || 'brand') + '">' + I(o.icon, 18) + '</span>' : '') +
      '<div><div class="t-h2" id="m-title">' + esc(o.title) + '</div>' + (o.sub ? '<div class="c-2 t-sm mt-4">' + o.sub + '</div>' : '') + '</div></div>' +
      '<button type="button" class="icon-btn ghost sm" data-close aria-label="Close">' + I('x', 18) + '</button></div>' +
      '<div class="modal-body">' + (o.body || '') + '</div>' +
      (acts.length ? '<div class="modal-foot">' + acts.map((a, i) => '<button type="button" class="btn ' + (a.cls || 'btn-outline') + '" data-mact="' + i + '">' + (a.icon ? I(a.icon, 16) : '') + esc(a.label) + '</button>').join('') + '</div>' : '') +
      '</div>');
    CX.on(root, 'click', '[data-mact]', (e, b) => { const a = acts[+b.dataset.mact]; if (a.close || !a.onClick) return close(); a.onClick(close, root); });
    if (o.onMount) o.onMount(root, close);
    return { root, close };
  };
  CX.confirm = function (o) {
    return CX.modal({
      title: o.title, size: 'sm', icon: o.icon || (o.danger ? 'alert' : 'info'), tone: o.danger ? 'danger' : 'brand',
      body: '<p class="c-2" style="margin:0">' + o.text + '</p>',
      actions: [{ label: 'Cancel', close: true }, { label: o.confirmLabel || 'Confirm', cls: o.danger ? 'btn-danger' : 'btn-primary', onClick: (close) => { close(); o.onConfirm(); } }]
    });
  };
  CX.drawer = function (o) {
    const { root, close } = layer('<aside class="drawer" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '"><div class="drawer-head"><div class="grow">' + (o.head || '<div class="t-h2">' + esc(o.title) + '</div>') + '</div>' +
      '<button type="button" class="icon-btn ghost sm" data-close aria-label="Close">' + I('x', 18) + '</button></div><div class="drawer-body">' + o.body + '</div>' + (o.foot ? '<div class="drawer-foot">' + o.foot + '</div>' : '') + '</aside>', 'drawer-overlay');
    if (o.onMount) o.onMount(root, close);
    return { root, close };
  };

  CX.toast = function (title, text, tone) {
    let host = CX.$('.toasts');
    if (!host) { host = document.createElement('div'); host.className = 'toasts'; host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    tone = tone || 'success';
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<span class="ib ib-28 tone-' + tone + '">' + I(tone === 'danger' ? 'x-circle' : tone === 'warning' ? 'alert' : tone === 'success' ? 'check' : 'info', 16) + '</span>' +
      '<div class="grow"><div class="fw-500">' + esc(title) + '</div>' + (text ? '<div class="t-sm c-2 mt-4">' + esc(text) + '</div>' : '') + '</div>' +
      '<button type="button" class="icon-btn ghost xs" aria-label="Dismiss">' + I('x', 14) + '</button>';
    t.querySelector('button').onclick = () => t.remove();
    host.appendChild(t);
    setTimeout(() => t.remove(), 4200);
  };

  /* ---------- dropdowns (delegated; any [data-dd] inside .dd toggles its .menu) ---------- */
  document.addEventListener('click', e => {
    const trg = e.target.closest('[data-dd]');
    const inMenu = e.target.closest('.menu');
    CX.$$('.dd.open').forEach(d => { if (!trg || d !== trg.closest('.dd')) { if (!(inMenu && d.contains(inMenu) && inMenu.dataset.keep)) d.classList.remove('open'); } });
    if (trg) { e.preventDefault(); const dd = trg.closest('.dd'); dd.classList.toggle('open'); trg.setAttribute('aria-expanded', dd.classList.contains('open')); }
    else if (inMenu && !inMenu.dataset.keep && e.target.closest('.menu-item')) { const d = inMenu.closest('.dd'); if (d) d.classList.remove('open'); }
  });

  /* ---------- data table: sort + paginate + row click; filtering is done by the page then setRows() ---------- */
  CX.table = function (host, o) {
    const st = { rows: o.rows || [], sort: o.sort || null, dir: o.dir || 1, page: 1, size: o.pageSize || 8 };
    function sorted() {
      if (!st.sort) return st.rows;
      const col = o.columns.find(c => c.key === st.sort);
      const val = col && col.sortValue ? col.sortValue : (r) => r[st.sort];
      return st.rows.slice().sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; });
    }
    function draw() {
      const all = sorted(), pages = Math.max(1, Math.ceil(all.length / st.size));
      if (st.page > pages) st.page = pages;
      const slice = all.slice((st.page - 1) * st.size, st.page * st.size);
      const from = all.length ? (st.page - 1) * st.size + 1 : 0, to = Math.min(all.length, st.page * st.size);
      const pg = [];
      for (let p = 1; p <= pages; p++) { if (p === 1 || p === pages || Math.abs(p - st.page) <= 1) pg.push(p); else if (pg[pg.length - 1] !== '…') pg.push('…'); }
      host.innerHTML = '<div class="table-card">' + (o.head || '') + '<div class="table-scroll"><table class="tbl"' + (o.minWidth ? ' style="min-width:' + o.minWidth + 'px"' : '') + '><thead><tr>' +
        o.columns.map(c => '<th' + (c.width ? ' style="width:' + c.width + (c.minW ? ';min-width:' + c.minW : '') + '"' : c.minW ? ' style="min-width:' + c.minW + '"' : '') + ' class="' + (c.cls || '') + (c.sort !== false && c.key ? ' sortable' : '') + (st.sort === c.key ? ' sorted' : '') + '"' +
          (c.sort !== false && c.key ? ' data-sort="' + c.key + '" tabindex="0" aria-sort="' + (st.sort === c.key ? (st.dir > 0 ? 'ascending' : 'descending') : 'none') + '"' : '') + '>' + esc(c.label || '') +
          (c.sort !== false && c.key ? '<span class="sort">' + I(st.sort === c.key ? (st.dir > 0 ? 'chevron-up' : 'chevron-down') : 'chevrons-up-down', 12) + '</span>' : '') + '</th>').join('') + '</tr></thead><tbody>' +
        (slice.length ? slice.map(r => '<tr' + (o.onRow ? ' class="clickable" data-row="' + r.id + '"' : '') + '>' + o.columns.map(c => '<td class="' + (c.cls || '') + (c.strong ? ' strong' : '') + '">' + (c.render ? c.render(r) : esc(r[c.key])) + '</td>').join('') + '</tr>').join('')
          : '<tr><td colspan="' + o.columns.length + '">' + CX.empty(o.emptyIcon || 'search', o.emptyTitle || 'No results', o.emptyText || 'Try adjusting your search or filters.') + '</td></tr>') +
        '</tbody></table></div>' + (o.noFoot ? '' : '<div class="table-foot"><span class="t-sm c-3">Showing <b class="c-2">' + from + '–' + to + '</b> of <b class="c-2">' + all.length + '</b> ' + (o.noun || 'results') + '</span>' +
          '<div class="pager"><button type="button" class="edge" data-pg="prev" ' + (st.page === 1 ? 'disabled' : '') + '>' + I('chevron-left', 14) + '<span class="hide-sm">Previous</span></button>' +
          pg.map(p => p === '…' ? '<span class="c-3 t-sm" style="padding:0 4px">…</span>' : '<button type="button" data-pg="' + p + '" class="' + (p === st.page ? 'active' : '') + '"' + (p === st.page ? ' aria-current="page"' : '') + '>' + p + '</button>').join('') +
          '<button type="button" class="edge" data-pg="next" ' + (st.page === pages ? 'disabled' : '') + '><span class="hide-sm">Next</span>' + I('chevron-right', 14) + '</button></div></div>') + '</div>';
    }
    host.addEventListener('click', e => {
      const th = e.target.closest('th[data-sort]');
      if (th) { const k = th.dataset.sort; st.dir = st.sort === k ? -st.dir : 1; st.sort = k; return draw(); }
      const pg = e.target.closest('[data-pg]');
      if (pg) { const v = pg.dataset.pg; st.page = v === 'prev' ? st.page - 1 : v === 'next' ? st.page + 1 : +v; return draw(); }
      const tr = e.target.closest('tr[data-row]');
      if (tr && o.onRow && !e.target.closest('a, button, input, select, .dd')) o.onRow(+tr.dataset.row, e);
    });
    host.addEventListener('keydown', e => { const th = e.target.closest('th[data-sort]'); if (th && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); th.click(); } });
    draw();
    return { setRows(rows) { st.rows = rows; st.page = 1; draw(); }, redraw: draw, get rows() { return st.rows; } };
  };

  /* Shared toolbar: search input + selects; calls onChange(state) */
  CX.toolbar = function (o) {
    return '<div class="toolbar"><div class="search">' + I('search', 16) + '<input class="input" type="search" data-q placeholder="' + esc(o.placeholder || 'Search…') + '" aria-label="Search" value="' + esc(o.q || '') + '"></div>' +
      (o.filters || []).map(f => '<select class="select" data-filter="' + f.key + '" aria-label="' + esc(f.label) + '"><option value="">' + esc(f.label) + ': All</option>' +
        f.options.map(op => { const v = typeof op === 'object' ? op.value : op, l = typeof op === 'object' ? op.label : op; return '<option value="' + esc(v) + '"' + (String(f.value) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>').join('') +
      '<span class="spacer"></span>' + (o.right || '') + '</div>';
  };
  CX.bindToolbar = function (root, onChange) {
    const state = () => { const s = { q: (CX.$('[data-q]', root) || { value: '' }).value.trim().toLowerCase() }; CX.$$('[data-filter]', root).forEach(el => { s[el.dataset.filter] = el.value; }); return s; };
    const q = CX.$('[data-q]', root);
    if (q) q.addEventListener('input', CX.debounce(() => onChange(state()), 120));
    CX.$$('[data-filter]', root).forEach(el => el.addEventListener('change', () => onChange(state())));
    return state;
  };

  /* ---------- CSV export (real download, generated client-side) ---------- */
  CX.downloadCSV = function (filename, header, rows) {
    const q = (v) => { const s = String(v == null ? '' : v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const csv = '﻿' + [header].concat(rows).map(r => r.map(q).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* ---------- charts (SVG, theme-aware through CSS variables, redrawn on resize) ---------- */
  const charts = new Map();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(entries => entries.forEach(en => { const c = charts.get(en.target); if (c && en.target.isConnected) { const w = Math.round(en.contentRect.width); if (w && w !== c.w) { c.w = w; c.draw(); } } else if (c) { ro.unobserve(en.target); charts.delete(en.target); } })) : null;
  function mount(el, draw) { const c = { w: el.clientWidth, draw: () => draw(el.clientWidth || 600) }; charts.set(el, c); if (ro) ro.observe(el); c.draw(); }
  const tip = document.createElement('div'); tip.className = 'chart-tip'; tip.hidden = true;
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(tip));
  document.addEventListener('mousemove', e => { const t = e.target.closest && e.target.closest('[data-tip-c]'); if (t) { tip.hidden = false; tip.textContent = t.dataset.tipC; tip.style.left = (e.clientX + 12) + 'px'; tip.style.top = (e.clientY - 30) + 'px'; } else tip.hidden = true; });
  const nice = (m) => { const p = Math.pow(10, Math.floor(Math.log10(m || 1))); const n = m / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  const tipAttr = (s) => ' data-tip-c="' + esc(s) + '"';

  CX.chart = {
    /* line/area: { labels, series:[{name,color,data}], height, area, suffix } */
    line(el, o) {
      mount(el, (W) => {
        const H = o.height || 240, L = 36, R = 12, T = 12, B = 28, w = W - L - R, h = H - T - B;
        const max = nice(Math.max(...o.series.flatMap(s => s.data)) * 1.1), n = o.labels.length;
        const x = (i) => L + (n === 1 ? w / 2 : i * w / (n - 1)), y = (v) => T + h - v / max * h;
        const step = Math.ceil(n / Math.max(2, Math.floor(w / 56)));
        let s = '<svg class="chart" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.label || 'Line chart') + '">';
        for (let k = 0; k <= 4; k++) { const v = max * k / 4; s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" style="stroke:var(--chart-grid)" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v) + (o.suffix || '') + '</text>'; }
        o.labels.forEach((lb, i) => { if (i % step === 0 || i === n - 1) s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(lb) + '</text>'; });
        o.series.forEach((se, si) => {
          const pts = se.data.map((v, i) => [x(i), y(v)]);
          const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
          if (o.area && si === 0) s += '<path d="' + d + ' L' + x(n - 1) + ' ' + (T + h) + ' L' + x(0) + ' ' + (T + h) + 'Z" style="fill:' + se.color + ';opacity:.10"/>';
          s += '<path d="' + d + '" fill="none" style="stroke:' + se.color + '" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>';
          pts.forEach((p, i) => { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="transparent"' + tipAttr(se.name + ' · ' + o.labels[i] + ': ' + se.data[i] + (o.suffix || '')) + '/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.5" style="fill:var(--bg-surface);stroke:' + se.color + '" stroke-width="2" pointer-events="none"/>'; });
        });
        el.innerHTML = s + '</svg>';
      });
    },
    /* grouped/stacked vertical bars: { labels, series:[{name,color,data}], stacked, height, suffix } */
    bars(el, o) {
      mount(el, (W) => {
        const H = o.height || 240, L = 36, R = 8, T = 12, B = 28, w = W - L - R, h = H - T - B, n = o.labels.length;
        const totals = o.labels.map((_, i) => o.stacked ? o.series.reduce((a, s) => a + s.data[i], 0) : Math.max(...o.series.map(s => s.data[i])));
        const max = o.max || nice(Math.max(...totals) * 1.1), band = w / n, bw = Math.min(o.stacked ? 36 : 18, band * (o.stacked ? .55 : .7 / o.series.length));
        const y = (v) => T + h - v / max * h;
        let s = '<svg class="chart" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.label || 'Bar chart') + '">';
        for (let k = 0; k <= 4; k++) { const v = max * k / 4; s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" style="stroke:var(--chart-grid)"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v) + (o.suffix || '') + '</text>'; }
        o.labels.forEach((lb, i) => {
          const cx = L + band * i + band / 2;
          s += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(lb) + '</text>';
          if (o.stacked) {
            let acc = 0;
            o.series.forEach((se, si) => { const v = se.data[i], y0 = y(acc + v), hh = y(acc) - y(acc + v); acc += v; s += '<rect x="' + (cx - bw / 2) + '" y="' + y0 + '" width="' + bw + '" height="' + Math.max(0, hh - (si ? 1.5 : 0)) + '" rx="' + (si === o.series.length - 1 ? 4 : 0) + '" style="fill:' + se.color + '"' + tipAttr(se.name + ' · ' + lb + ': ' + v + (o.suffix || '')) + '/>'; });
          } else {
            const gw = bw * o.series.length + 4 * (o.series.length - 1);
            o.series.forEach((se, si) => { const v = se.data[i]; s += '<rect x="' + (cx - gw / 2 + si * (bw + 4)) + '" y="' + y(v) + '" width="' + bw + '" height="' + (T + h - y(v)) + '" rx="3" style="fill:' + se.color + '"' + tipAttr(se.name + ' · ' + lb + ': ' + v + (o.suffix || '')) + '/>'; });
          }
        });
        el.innerHTML = s + '</svg>';
      });
    },
    /* donut: { items:[{label,value,color}], size, center, centerLabel } → returns html (no resize needed) */
    donut(o) {
      const size = o.size || 160, sw = o.stroke || 22, r = (size - sw) / 2, c = 2 * Math.PI * r, total = o.items.reduce((a, b) => a + b.value, 0) || 1;
      let off = 0, arcs = '';
      o.items.forEach(it => { const len = c * it.value / total; arcs += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke-width="' + sw + '" style="stroke:' + it.color + '" stroke-dasharray="' + Math.max(0, len - 2) + ' ' + c + '" stroke-dashoffset="' + (-off) + '"' + tipAttr(it.label + ': ' + it.value + ' (' + Math.round(it.value / total * 100) + '%)') + '/>'; off += len; });
      return '<div class="donut-wrap"><div style="position:relative;width:' + size + 'px;height:' + size + 'px;flex:none"><svg width="' + size + '" height="' + size + '" style="transform:rotate(-90deg)" role="img" aria-label="' + esc(o.label || 'Donut chart') + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke-width="' + sw + '" style="stroke:var(--chart-track)"/>' + arcs + '</svg>' +
        '<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><div class="t-h2 tnum">' + (o.center != null ? o.center : total) + '</div><div class="t-cap c-3">' + esc(o.centerLabel || 'Total') + '</div></div></div></div>' +
        '<div class="donut-legend">' + o.items.map(it => '<div class="row"><span class="row gap-6"><i class="k-dot" style="background:' + it.color + '"></i><span class="c-2">' + esc(it.label) + '</span></span><span class="fw-500 tnum">' + it.value + ' <span class="c-3">· ' + Math.round(it.value / total * 100) + '%</span></span></div>').join('') + '</div></div>';
    },
    /* horizontal bars: [{label,value,color}] */
    hbars(items, o) {
      o = o || {}; const max = o.max || Math.max(...items.map(i => i.value)) || 1;
      return '<div class="hbars">' + items.map(it => '<div class="hbar"><span class="lab truncate" title="' + esc(it.label) + '">' + esc(it.label) + '</span>' + CX.progress(it.value / max * 100, it.color || 'var(--chart-1)') + '<span class="v">' + it.value + (o.suffix || '') + '</span></div>').join('') + '</div>';
    },
    legend: (series) => '<div class="legend">' + series.map(s => '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>').join('') + '</div>'
  };
})();
