/* Session, roles and permissions (= ASP.NET Core Identity roles + [Authorize(Roles = …)] policies).
   Three actors:
     hr        HR Manager — recruitment: job offers, candidates, applications, interviews, candidate matching
     manager   Manager    — delivery: clients, missions, consultants, staffing, client reviews, consultant matching
     candidate Candidate  — self-service portal: browse jobs, apply, track applications and interviews, own profile
   Prototype only: the session lives in localStorage and no password is checked. */
window.CX = window.CX || {};
(function () {
  const KEY = 'consultia.session';

  /* Which top-level areas (first URL segment) each role may open. This is the single access-control table. */
  CX.ROLES = {
    hr: {
      label: 'HR Manager', home: '#/dashboard',
      areas: ['dashboard', 'jobs', 'candidates', 'applications', 'interviews', 'skills', 'matching', 'reports', 'settings']
    },
    manager: {
      label: 'Manager', home: '#/dashboard',
      areas: ['dashboard', 'clients', 'missions', 'consultants', 'assignments', 'availability', 'reviews', 'performance', 'skills', 'matching', 'reports', 'settings']
    },
    candidate: {
      label: 'Candidate', home: '#/portal',
      areas: ['portal']
    }
  };
  /* Pages anyone can open without signing in. */
  CX.PUBLIC_AREAS = ['login', 'register', 'forgot', 'link-sent', 'reset'];

  /* Fine-grained rules inside shared pages. */
  const PERMS = {
    'match.jobs': ['hr'],              // rank candidates for job offers
    'match.missions': ['manager'],     // rank consultants for missions
    'report.recruitment': ['hr'], 'report.candidates': ['hr'], 'report.matching': ['hr', 'manager'],
    'report.missions': ['manager'], 'report.utilization': ['manager'], 'report.satisfaction': ['manager'],
    'company.team': ['hr']             // invite / remove team members
  };

  CX.session = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  CX.role = () => (CX.session() || {}).role || null;
  CX.signIn = (role, id) => { try { localStorage.setItem(KEY, JSON.stringify({ role, id, at: new Date().toISOString() })); } catch (e) { /* storage unavailable */ } };
  CX.signOut = () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } };

  /* the signed-in account: a user record (staff) or a candidate record */
  CX.user = () => {
    const s = CX.session(); if (!s || !CX.ROLES[s.role]) return null;
    if (s.role === 'candidate') return CX.find('candidates', s.id) || null;
    const u = CX.find('users', s.id);
    return u && u.access === s.role ? u : null;
  };
  CX.is = (...roles) => roles.includes(CX.role());
  CX.can = (perm) => (PERMS[perm] || []).includes(CX.role());
  CX.home = () => (CX.ROLES[CX.role()] || {}).home || '#/login';

  /* may the current role open this hash / path? */
  CX.areaOf = (href) => (href || '').replace(/^#/, '').split('?')[0].split('/')[1] || '';
  CX.allowed = (href) => { const r = CX.ROLES[CX.role()]; return !!r && r.areas.includes(CX.areaOf(href)); };

  /* staff profile (Settings › My profile), created from the user record on first use */
  CX.profile = () => {
    const u = CX.user(); if (!u || CX.role() === 'candidate') return null;
    const all = CX.db.settings.profiles = CX.db.settings.profiles || {};
    if (!all[u.id]) {
      const parts = u.name.split(' ');
      all[u.id] = { first: parts[0], last: parts.slice(1).join(' '), title: u.role, email: u.email, phone: '', location: 'Tunis, Tunisia', bio: '', language: 'English', timezone: 'Africa/Tunis (GMT+1)' };
      CX.save();
    }
    return all[u.id];
  };

  /* display identity used across the shell, comments and history */
  CX.me = () => {
    const u = CX.user();
    if (!u) return { name: 'Guest', first: 'Guest', role: '', email: '' };
    if (CX.role() === 'candidate') return { name: CX.fullName(u), first: u.first, role: 'Candidate', email: u.email };
    const p = CX.profile();
    return { name: p.first + ' ' + p.last, first: p.first, role: p.title, email: p.email };
  };

  /* notifications are addressed to a role ('hr' / 'manager') or to one candidate ('c<id>') */
  CX.audience = () => { const s = CX.session(); return !s ? '' : s.role === 'candidate' ? 'c' + s.id : s.role; };
  CX.myNotifications = () => CX.db.notifications.filter(n => n.aud === CX.audience());
  CX.notify = (aud, n) => {
    CX.db.notifications.unshift(Object.assign({ id: CX.nextId(CX.db.notifications), aud, tone: 'brand', icon: 'bell', time: 'just now', read: false, href: '#/' }, n));
    CX.save();
  };
})();
