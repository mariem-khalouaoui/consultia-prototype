/* App shell (= _Layout.cshtml + _Sidebar / _Topbar partials), hash router, theme, command palette, notifications. */
window.CX = window.CX || {};
(function () {
  const I = (n, s) => CX.icon(n, s);
  const esc = CX.esc;

  /* ---------------- theme ---------------- */
  const THEME_KEY = 'consultia.theme';
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  CX.themePref = () => { try { return localStorage.getItem(THEME_KEY) || 'light'; } catch (e) { return 'light'; } };
  CX.applyTheme = () => { const p = CX.themePref(); document.documentElement.dataset.theme = p === 'system' ? (mq.matches ? 'dark' : 'light') : p; };
  CX.setTheme = (p) => { try { localStorage.setItem(THEME_KEY, p); } catch (e) { /* ignore */ } CX.applyTheme(); const b = CX.$('#theme-btn'); if (b) b.innerHTML = I(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', 18); };
  mq.addEventListener && mq.addEventListener('change', () => { if (CX.themePref() === 'system') CX.setTheme('system'); });

  /* ---------------- router ---------------- */
  const routes = [];
  CX.route = (pattern, def) => { const keys = []; const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$'); routes.push(Object.assign({ pattern, re, keys }, def)); };
  CX.query = () => { const q = {}; const s = location.hash.split('?')[1]; if (s) s.split('&').forEach(p => { const [k, v] = p.split('='); q[decodeURIComponent(k)] = decodeURIComponent(v || ''); }); return q; };

  const NAV = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: '#/dashboard' },
    { group: 'Recruitment' },
    { id: 'jobs', label: 'Job Offers', icon: 'briefcase', href: '#/jobs' },
    { id: 'candidates', label: 'Candidates', icon: 'users', href: '#/candidates' },
    { id: 'applications', label: 'Applications', icon: 'kanban', href: '#/applications', count: () => CX.db.applications.filter(a => a.status === 'applied' || a.status === 'review').length },
    { id: 'interviews', label: 'Interviews', icon: 'calendar', href: '#/interviews' },
    { group: 'Skills & Matching' },
    { id: 'skills', label: 'Skills Catalog', icon: 'award', href: '#/skills' },
    { id: 'matching', label: 'Candidate Matching', labels: { manager: 'Consultant Matching' }, icon: 'target', href: '#/matching' },
    { id: 'results', label: 'Matching Results', icon: 'sparkles', href: '#/matching/results' },
    { group: 'Clients & Projects' },
    { id: 'clients', label: 'Clients', icon: 'building', href: '#/clients' },
    { id: 'missions', label: 'Missions', icon: 'folder', href: '#/missions' },
    { group: 'Consultant Staffing' },
    { id: 'consultants', label: 'Consultants', icon: 'user-check', href: '#/consultants' },
    { id: 'assignments', label: 'Assignments', icon: 'link', href: '#/assignments' },
    { id: 'availability', label: 'Availability Matrix', icon: 'grid', href: '#/availability' },
    { group: 'Client Reviews' },
    { id: 'reviews', label: 'Reviews', icon: 'star', href: '#/reviews' },
    { id: 'performance', label: 'Performance Overview', icon: 'activity', href: '#/performance' },
    { group: 'Insights' },
    { id: 'reports', label: 'Reports & Analytics', icon: 'bar-chart', href: '#/reports' },
    { id: 'settings', label: 'Settings', icon: 'settings', href: '#/settings' }
  ];
  CX.NAV = NAV;

  /* Candidate portal navigation */
  const PORTAL_NAV = [
    { id: 'portal', label: 'Home', icon: 'home', href: '#/portal' },
    { group: 'My job search' },
    { id: 'pjobs', label: 'Browse jobs', icon: 'search', href: '#/portal/jobs' },
    { id: 'papps', label: 'My applications', icon: 'file-text', href: '#/portal/applications', count: () => { const s = CX.session(); return CX.db.applications.filter(a => a.candidateId === s.id && !['accepted', 'rejected'].includes(a.status)).length; } },
    { id: 'pints', label: 'My interviews', icon: 'calendar', href: '#/portal/interviews', count: () => { const s = CX.session(); return CX.db.interviews.filter(i => i.candidateId === s.id && i.status === 'Scheduled' && i.date >= CX.TODAY).length; } },
    { group: 'Account' },
    { id: 'pprofile', label: 'My profile', icon: 'user', href: '#/portal/profile' },
    { id: 'psettings', label: 'Settings', icon: 'settings', href: '#/portal/settings' }
  ];

  /* the menu for the signed-in role: items it may open, empty groups dropped */
  CX.navFor = () => {
    const role = CX.role();
    if (role === 'candidate') return PORTAL_NAV;
    const items = NAV.filter(n => n.group || CX.allowed(n.href)).map(n => n.labels && n.labels[role] ? Object.assign({}, n, { label: n.labels[role] }) : n);
    return items.filter((n, i) => !n.group || (items[i + 1] && !items[i + 1].group));
  };

  const logo = (light) => '<span class="logo"' + (light ? ' style="color:#fff"' : '') + '><span class="mark"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M17.5 7.2A7 7 0 1 0 17.5 16.8"/><circle cx="18.2" cy="12" r="1.6" fill="#fff" stroke="none"/></svg></span><span>Consultia</span></span>';
  CX.logo = logo;

  function sidebarHTML(active) {
    const me = CX.me(), portal = CX.is('candidate');
    return '<aside class="sidebar' + (portal ? ' portal' : '') + '" id="sidebar" aria-label="Main navigation"><div class="brand"><a href="' + CX.home() + '" aria-label="Consultia home" style="text-decoration:none">' + logo(true) + '</a>' +
      '<button type="button" class="icon-btn-sb collapse-btn" id="collapse-btn" aria-label="Collapse sidebar" title="Collapse sidebar">' + I('panel-left', 16) + '</button></div><nav>' +
      '<div class="role-chip">' + I(portal ? 'user' : CX.is('hr') ? 'users' : 'folder', 14) + '<span>' + esc(CX.ROLES[CX.role()].label + (portal ? ' portal' : ' workspace')) + '</span></div>' +
      CX.navFor().map(n => n.group ? '<div class="nav-group t-overline">' + esc(n.group) + '</div><div class="nav-sep"></div>' :
        '<a class="nav-item' + (n.id === active ? ' active' : '') + '" href="' + n.href + '" title="' + esc(n.label) + '"' + (n.id === active ? ' aria-current="page"' : '') + '>' + I(n.icon, 18) + '<span>' + esc(n.label) + '</span>' +
        (n.count ? '<span class="count">' + n.count() + '</span>' : '') + '</a>').join('') +
      '</nav><div class="user">' + CX.avatar(me.name, 'sm', 3) + '<div class="meta grow"><div class="name truncate">' + esc(me.name) + '</div><div class="role truncate">' + esc(me.role) + '</div></div>' +
      '<a class="icon-btn-sb" href="#/login" title="Sign out" aria-label="Sign out" data-signout>' + I('log-out', 16) + '</a></div></aside>';
  }

  function topbarHTML(crumbs) {
    const me = CX.me(), mine = CX.myNotifications(), unread = mine.filter(n => !n.read).length, dark = document.documentElement.dataset.theme === 'dark';
    const portal = CX.is('candidate'), setHref = (s) => portal ? '#/portal/' + (s === 'profile' ? 'profile' : 'settings?sec=' + s) : '#/settings/' + s;
    return '<header class="topbar"><div class="row gap-12" style="min-width:0"><button type="button" class="icon-btn menu-toggle" id="menu-toggle" aria-label="Open navigation" aria-controls="sidebar">' + I('menu', 18) + '</button>' +
      '<nav class="breadcrumbs t-sm" aria-label="Breadcrumb">' + crumbs.map((c, i) => i === crumbs.length - 1 ? '<span class="current truncate">' + esc(c[0]) + '</span>' :
        '<a class="crumb-parent" href="' + c[1] + '">' + esc(c[0]) + '</a><span class="crumb-sep">' + I('chevron-right', 14) + '</span>').join('') + '</nav></div>' +
      '<div class="actions"><button type="button" class="search-trigger" id="search-btn" aria-label="Search (Ctrl+K)">' + I('search', 16) + '<span class="lbl">Search anything…</span><span class="kbd">⌘K</span></button>' +
      '<button type="button" class="icon-btn" id="theme-btn" aria-label="Toggle dark mode" title="Toggle theme">' + I(dark ? 'sun' : 'moon', 18) + '</button>' +
      '<div class="dd" id="notif-dd"><button type="button" class="icon-btn" data-dd aria-label="Notifications (' + unread + ' unread)" aria-haspopup="true">' + I('bell', 18) + (unread ? '<span class="dot-badge"></span>' : '') + '</button>' +
      '<div class="menu notif-panel" data-keep="1"><div class="row between" style="padding:14px 16px;border-bottom:1px solid var(--border-default)"><div class="t-h4">Notifications ' + (unread ? CX.badge(unread + ' new', 'brand', true) : '') + '</div>' +
      '<button type="button" class="link-btn" data-notif-all ' + (unread ? '' : 'disabled') + '>Mark all as read</button></div><div style="max-height:380px;overflow:auto">' +
      (mine.length ? '' : CX.empty('bell', 'You’re all caught up', 'New notifications will appear here.')) +
      mine.map(n => '<div class="notif-item' + (n.read ? '' : ' unread') + '" data-notif="' + n.id + '" role="button" tabindex="0"><span class="ib ib-36 tone-' + n.tone + '">' + I(n.icon, 16) + '</span><div class="grow"><div class="t-sm fw-500">' + esc(n.title) + '</div><div class="t-cap c-3 mt-4">' + esc(n.text) + ' · ' + esc(n.time) + '</div></div>' + (n.read ? '' : '<span class="dot"></span>') + '</div>').join('') +
      '</div><div style="padding:10px 16px;text-align:center"><a class="t-sm fw-500" href="' + setHref('notifications') + '">Notification settings</a></div></div></div>' +
      '<div class="dd"><button type="button" class="profile-btn" data-dd aria-haspopup="menu" aria-label="Profile menu">' + CX.avatar(me.name, 'sm', 3) + '<span class="meta hide-md"><span class="t-sm fw-500" style="display:block">' + esc(me.name) + '</span><span class="t-cap c-3">' + esc(me.role) + '</span></span>' + I('chevron-down', 16) + '</button>' +
      '<div class="menu" role="menu"><div class="menu-label t-cap">Signed in as ' + esc(CX.ROLES[CX.role()].label) + '<br><b class="c-2">' + esc(me.email) + '</b></div><div class="menu-sep"></div>' +
      '<a class="menu-item" href="' + setHref('profile') + '">' + I('user', 16) + 'My profile</a><a class="menu-item" href="' + setHref('account') + '">' + I('settings', 16) + 'Account settings</a>' +
      '<a class="menu-item" href="' + setHref('appearance') + '">' + I('monitor', 16) + 'Appearance</a>' + (portal ? '' : '<a class="menu-item" href="' + setHref('security') + '">' + I('shield', 16) + 'Security</a>') +
      '<div class="menu-sep"></div><a class="menu-item danger" href="#/login" data-signout>' + I('log-out', 16) + 'Sign out</a></div></div></div></header>';
  }

  /* ---------------- command palette (⌘K) ---------------- */
  function palette() {
    if (CX.$('.palette')) return;
    const items = () => {
      const d = CX.db, out = [];
      CX.navFor().filter(n => !n.group).forEach(n => out.push({ g: 'Pages', icon: n.icon, label: n.label, href: n.href }));
      if (CX.is('candidate')) {
        d.jobs.filter(j => j.status === 'Published').forEach(j => out.push({ g: 'Open positions', icon: 'briefcase', label: j.title, sub: j.location, href: '#/portal/jobs/' + j.id }));
        return out;
      }
      [['Post a job offer', '#/jobs/new', 'plus'], ['Add candidate', '#/candidates/new', 'user-plus'], ['Schedule interview', '#/interviews/new', 'calendar'], ['Create mission', '#/missions/new', 'folder'], ['Assign consultant', '#/assignments/new', 'link'], ['Add client review', '#/reviews/new', 'star'], ['Run matching', '#/matching', 'target']]
        .forEach(a => out.push({ g: 'Actions', icon: a[2], label: a[0], href: a[1] }));
      d.candidates.forEach(c => out.push({ g: 'Candidates', icon: 'user', label: CX.fullName(c), sub: c.title, href: '#/candidates/' + c.id }));
      d.consultants.forEach(c => out.push({ g: 'Consultants', icon: 'user-check', label: CX.fullName(c), sub: c.title, href: '#/consultants/' + c.id }));
      d.jobs.forEach(j => out.push({ g: 'Job offers', icon: 'briefcase', label: j.title, sub: j.status, href: '#/jobs/' + j.id }));
      d.missions.forEach(m => out.push({ g: 'Missions', icon: 'folder', label: m.title, sub: CX.find('clients', m.clientId).name, href: '#/missions/' + m.id }));
      d.clients.forEach(c => out.push({ g: 'Clients', icon: 'building', label: c.name, sub: c.industry, href: '#/clients/' + c.id }));
      d.skills.forEach(s => out.push({ g: 'Skills', icon: 'award', label: s.name, sub: s.category, href: '#/skills?q=' + encodeURIComponent(s.name) }));
      return out.filter(i => CX.allowed(i.href));
    };
    const all = items();
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = '<div class="palette" role="dialog" aria-modal="true" aria-label="Search"><div class="in">' + I('search', 18) + '<input placeholder="' + (CX.is('candidate') ? 'Search pages and open positions…' : CX.is('hr') ? 'Search pages, candidates, job offers, skills…' : 'Search pages, missions, consultants, clients…') + '" aria-label="Search" autocomplete="off"><span class="kbd">Esc</span></div><div class="res" role="listbox"></div></div>';
    document.body.appendChild(ov);
    const inp = ov.querySelector('input'), res = ov.querySelector('.res');
    let sel = 0, cur = [];
    const close = () => ov.remove();
    function draw() {
      const q = inp.value.trim().toLowerCase();
      cur = (q ? all.filter(i => (i.label + ' ' + (i.sub || '') + ' ' + i.g).toLowerCase().includes(q)) : all.filter(i => i.g === 'Pages' || i.g === 'Actions')).slice(0, 40);
      sel = Math.min(sel, Math.max(0, cur.length - 1));
      let last = '';
      res.innerHTML = cur.length ? cur.map((it, i) => (it.g !== last ? '<div class="menu-label t-overline">' + esc(last = it.g) + '</div>' : '') +
        '<a class="menu-item' + (i === sel ? ' sel' : '') + '" role="option" href="' + it.href + '" data-i="' + i + '">' + I(it.icon, 16) + '<span class="grow truncate">' + esc(it.label) + '</span>' + (it.sub ? '<span class="t-cap c-3">' + esc(it.sub) + '</span>' : '') + '</a>').join('')
        : CX.empty('search', 'No matches', 'Nothing matches “' + inp.value + '”.');
    }
    inp.addEventListener('input', () => { sel = 0; draw(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { sel = Math.min(cur.length - 1, sel + 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && cur[sel]) { close(); location.hash = cur[sel].href; }
      else if (e.key === 'Escape') close();
    });
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
    res.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    draw(); inp.focus();
  }
  CX.palette = palette;

  /* ---------------- render ---------------- */
  const app = () => document.getElementById('app');
  CX.router = {
    render() {
      const path = (location.hash.slice(1) || '/dashboard').split('?')[0];
      CX.closeAll();
      let hit = null, params = {};
      for (const r of routes.slice().sort((a, b) => a.keys.length - b.keys.length)) { const m = path.match(r.re); if (m) { hit = r; r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); }); break; } }
      // access control: public pages, then a session, then the role's allowed areas
      const area = path.split('/')[1] || '';
      if (!CX.PUBLIC_AREAS.includes(area)) {
        if (!CX.user()) {
          CX.signOut();
          if (hit && hit.pattern !== '/404') sessionStorage.setItem('consultia.next', location.hash);
          location.replace('#/login'); return;
        }
        if (!hit) hit = routes.find(r => r.pattern === '/404');
        else if (!CX.allowed('#' + path)) hit = routes.find(r => r.pattern === '/403');
      }
      if (!hit) hit = routes.find(r => r.pattern === '/404');
      const ctx = { params, query: CX.query() };
      // dynamic titles/crumbs
      let crumbs = typeof hit.crumbs === 'function' ? hit.crumbs(ctx) : (hit.crumbs || [['Dashboard']]);
      if (crumbs === null) { hit = routes.find(r => r.pattern === '/404'); crumbs = hit.crumbs; }
      document.title = (crumbs && crumbs.length ? crumbs[crumbs.length - 1][0] + ' · ' : '') + 'Consultia';
      if (hit.bare) {
        app().className = '';
        app().innerHTML = '<main id="main-content"></main>';
        hit.render(CX.$('#main-content'), ctx);
      } else {
        const collapsed = !!CX.db.settings.preferences.sidebarCollapsed;
        app().className = 'app' + (collapsed ? ' collapsed' : '');
        app().innerHTML = sidebarHTML(hit.nav) + '<div class="scrim" id="scrim"></div><div class="main">' + topbarHTML(crumbs) + '<main class="content" id="main-content" tabindex="-1"></main></div>';
        hit.render(CX.$('#main-content'), ctx);
        bindShell();
      }
      window.scrollTo(0, 0);
    }
  };

  function bindShell() {
    const root = app();
    CX.$('#menu-toggle').onclick = () => root.classList.add('drawer-open');
    CX.$('#scrim').onclick = () => root.classList.remove('drawer-open');
    CX.$('#collapse-btn').onclick = () => { const p = CX.db.settings.preferences; p.sidebarCollapsed = !p.sidebarCollapsed; CX.save(); root.classList.toggle('collapsed', p.sidebarCollapsed); CX.$('#collapse-btn').title = p.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'; };
    CX.$('#search-btn').onclick = palette;
    CX.$('#theme-btn').onclick = () => CX.setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    const nd = CX.$('#notif-dd');
    CX.on(nd, 'click', '[data-notif]', (e, el) => { const n = CX.find('notifications', el.dataset.notif); n.read = true; CX.save(); location.hash = n.href; });
    CX.on(nd, 'keydown', '[data-notif]', (e, el) => { if (e.key === 'Enter') el.click(); });
    CX.on(nd, 'click', '[data-notif-all]', () => { CX.myNotifications().forEach(n => { n.read = true; }); CX.save(); CX.toast('All notifications marked as read'); CX.router.render(); });
    CX.$$('[data-signout]', root).forEach(a => a.addEventListener('click', () => { const first = CX.me().first; CX.signOut(); sessionStorage.removeItem('consultia.next'); CX.toast('Signed out', 'See you soon, ' + first + '.', 'info'); }));
  }

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!CX.$('.palette') && document.getElementById('sidebar')) palette(); }
    else if (e.key === 'Escape') {
      const pal = CX.$('.palette'); if (pal) return pal.parentElement.remove();
      if (CX.closeTop()) return;
      CX.$$('.dd.open').forEach(d => d.classList.remove('open'));
      const a = app(); if (a && a.classList.contains('drawer-open')) a.classList.remove('drawer-open');
    }
  });
  window.addEventListener('hashchange', () => CX.router.render());
  window.addEventListener('storage', (e) => { if (e.key === THEME_KEY) CX.applyTheme(); });

  CX.start = () => { CX.applyTheme(); if (CX.applyDensity) CX.applyDensity(); if (!location.hash || location.hash === '#/') location.replace(CX.user() ? CX.home() : '#/login'); CX.router.render(); };
})();
