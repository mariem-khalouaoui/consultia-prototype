/* Auth area: Login, Forgot password, Link sent, Reset password (Figma section "01 · Authentication"). Prototype only — no credentials are checked or stored. */
(function () {
  const I = (n, s) => CX.icon(n, s), esc = CX.esc;

  const brand = () => '<section class="auth-brand" aria-hidden="true">' + CX.logo(true) +
    '<div style="margin-top:72px;max-width:460px"><div class="t-overline" style="color:#A0A8FB">Smart recruitment & staffing</div><div class="t-display" style="font-size:36px;line-height:44px;margin-top:12px">Match the right consultant to every mission.</div>' +
    '<p class="t-body-lg" style="color:#9AA3B2;margin:16px 0 0">Recruit, assess skills, staff missions and measure client satisfaction — in one workspace built for consulting firms.</p></div>' +
    '<div class="row gap-24" style="margin-top:40px">' + [['2,400+', 'consultants placed'], ['92%', 'match accuracy'], ['38%', 'faster staffing']].map(s => '<div><div class="t-h1" style="color:#fff">' + s[0] + '</div><div class="t-cap" style="color:#9AA3B2">' + s[1] + '</div></div>').join('') + '</div>' +
    '<div class="auth-ill"><div class="card" style="left:0;bottom:56px;width:300px"><div class="row gap-12">' + CX.avatar('Ahmed Ben Ali', 'md', 1) + '<div class="grow"><div class="fw-600">Ahmed Ben Ali</div><div class="t-cap" style="color:#6B7487">Senior .NET Developer</div></div>' + CX.ring(92, 48, 5) + '</div>' +
    '<div class="row wrap gap-6 mt-16"><span class="chip success">C# · Expert</span><span class="chip success">ASP.NET Core</span><span class="chip">Angular</span></div></div>' +
    '<div class="card" style="left:240px;bottom:170px;width:220px;padding:14px"><div class="t-cap" style="color:#6B7487">Skill coverage</div><div class="mt-8">' + CX.chart.hbars([{ label: 'C#', value: 4, color: '#8B5CF6' }, { label: 'SQL Server', value: 3, color: '#5B5FEF' }, { label: 'Azure', value: 2, color: '#0BA5EC' }], { max: 4 }) + '</div></div>' +
    '<div class="card" style="left:300px;bottom:24px;padding:10px 14px;border-radius:999px"><div class="row gap-8"><span class="ib ib-28 tone-success">' + I('check', 14) + '</span><span class="t-sm fw-500">Assigned to ERP Cloud Migration</span></div></div></div></section>';

  const shell = (el, inner) => { el.innerHTML = '<div class="auth">' + brand() + '<section class="auth-form"><div class="inner">' + CX.logo() + inner + '</div></section></div>'; };
  const pwField = (name, label, ph, auto) => '<div class="field"><div class="row between"><label for="f-' + name + '">' + label + '</label>' + (name === 'password' ? '<a class="t-sm fw-500" href="#/forgot">Forgot password?</a>' : '') + '</div>' +
    '<div class="input-icon">' + I('lock', 16) + '<input class="input" id="f-' + name + '" name="' + name + '" type="password" placeholder="' + ph + '" required minlength="8" autocomplete="' + auto + '" style="padding-right:44px">' +
    '<span class="trail"><button type="button" class="icon-btn ghost xs" data-reveal aria-label="Show password">' + I('eye', 16) + '</button></span></div><span class="err"></span></div>';
  const bindReveal = (el) => CX.on(el, 'click', '[data-reveal]', (e, b) => { const inp = b.closest('.input-icon').querySelector('input'); const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; b.innerHTML = I(show ? 'eye-off' : 'eye', 16); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });

  /* demo accounts — one per actor */
  const DEMO = [
    { role: 'hr', email: 'nour.ksouri@consultia.io', name: 'Nour Ksouri', what: 'Recruitment: jobs, candidates, interviews', icon: 'users', tone: 'brand' },
    { role: 'manager', email: 'sarah.mansour@consultia.io', name: 'Sarah Mansour', what: 'Delivery: missions, staffing, reviews', icon: 'folder', tone: 'info' },
    { role: 'candidate', email: 'yasmine.trabelsi@mail.com', name: 'Yasmine Trabelsi', what: 'Portal: jobs, applications, interviews', icon: 'user', tone: 'accent' }
  ];
  /* find the account behind an email: a staff user (HR Manager / Manager) or a candidate */
  CX.accountFor = (email) => {
    email = (email || '').trim().toLowerCase();
    const u = CX.db.users.find(x => x.email.toLowerCase() === email && x.access);
    if (u) return { role: u.access, id: u.id };
    const c = CX.db.candidates.find(x => (x.email || '').toLowerCase() === email && x.status !== 'Deleted');
    return c ? { role: 'candidate', id: c.id } : null;
  };
  /* after sign-in: the page the user was trying to open, else their start page */
  const landing = () => {
    const next = sessionStorage.getItem('consultia.next'); sessionStorage.removeItem('consultia.next');
    if (next && CX.allowed(next)) return next;
    if (CX.is('candidate')) return '#/portal';
    const start = (CX.START_PAGES || {})[CX.db.settings.preferences.startPage];
    return start && CX.allowed(start) ? start : CX.home();
  };
  CX.completeSignIn = (acc) => { CX.signIn(acc.role, acc.id); CX.toast('Signed in as ' + CX.ROLES[acc.role].label, 'Welcome back, ' + CX.me().first + '!'); location.hash = landing(); };

  CX.route('/login', { bare: true, crumbs: [['Sign in']], render(el) {
    if (CX.user()) { location.replace(CX.home()); return; }
    shell(el, '<div><h1 class="t-h1">Welcome back</h1><p class="c-2" style="margin:6px 0 0">Sign in to Consultia. Your account decides which workspace opens.</p></div>' +
      '<form class="col gap-16" novalidate id="login-form">' + CX.f.input({ name: 'email', label: 'Email', type: 'email', required: true, icon: 'mail', placeholder: 'name@company.com', autocomplete: 'username' }) +
      pwField('password', 'Password', 'Enter your password', 'current-password') + '<label class="check t-sm">' + '<input type="checkbox" name="remember" checked>' + 'Keep me signed in for 30 days</label>' +
      '<button class="btn btn-primary btn-block" type="submit" style="height:40px">Sign in</button><div class="or">or</div>' +
      '<button class="btn btn-outline btn-block" type="button" id="sso" style="height:40px">' + I('shield', 16) + 'Staff: continue with company SSO</button></form>' +
      '<div class="col gap-8"><div class="t-overline c-3">Demo accounts — click to fill</div>' +
      DEMO.map(a => '<button type="button" class="select-card demo-acc" data-demo="' + a.role + '"><span class="ib ib-36 tone-' + a.tone + '">' + I(a.icon, 18) + '</span><span class="grow" style="text-align:left;min-width:0"><span class="row gap-8"><b class="t-sm">' + esc(CX.ROLES[a.role].label) + '</b><span class="t-cap c-3 truncate">' + esc(a.name) + '</span></span><span class="t-cap c-3" style="display:block">' + esc(a.what) + '</span></span>' + I('arrow-right', 16) + '</button>').join('') +
      '<div class="t-cap c-3">Prototype: any password of 8+ characters is accepted.</div></div>' +
      '<p class="t-sm c-3" style="margin:0;text-align:center">Looking for a job? <a href="#/register">Create a candidate account</a> · Staff? <a href="#/login" id="contact-admin">Request access</a></p>');
    bindReveal(el);
    const f = CX.$('#login-form', el); CX.liveClear(f);
    CX.on(el, 'click', '[data-demo]', (e, b) => { const a = DEMO.find(x => x.role === b.dataset.demo); f.email.value = a.email; f.password.value = 'Demo@2026'; CX.$$('.demo-acc', el).forEach(x => x.classList.toggle('active', x === b)); f.querySelector('[type=submit]').focus(); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      let acc = null;
      if (CX.validate(f, fail => { if (f.email.value && !(acc = CX.accountFor(f.email.value))) fail(f.email, 'No account uses this email. Candidates can create one below.'); })) CX.completeSignIn(acc);
    });
    CX.$('#sso', el).onclick = () => CX.modal({ title: 'Company single sign-on', icon: 'shield', sub: 'For HR managers and managers.', body: '<form novalidate>' + CX.f.input({ name: 'email', label: 'Work email', type: 'email', value: f.email.value, required: true, placeholder: 'name@consultia.io' }) + '</form><p class="t-sm c-3" style="margin:0">You will be redirected to your identity provider (Microsoft Entra ID).</p>',
      actions: [{ label: 'Cancel', close: true }, { label: 'Continue', cls: 'btn-primary', onClick: (close, r) => { const ff = CX.$('form', r); let acc = null; if (CX.validate(ff, fail => { acc = CX.accountFor(ff.email.value); if (ff.email.value && (!acc || acc.role === 'candidate')) fail(ff.email, 'SSO is available for Consultia staff accounts only.'); })) { close(); CX.completeSignIn(acc); } } }] });
    CX.$('#contact-admin', el).onclick = (e) => { e.preventDefault(); CX.modal({ title: 'Request staff access', icon: 'mail', body: '<p class="c-2" style="margin:0">HR manager and manager accounts are created by invitation. Ask your administrator, <b>Rami Toumi</b> (rami.toumi@consultia.io), or an HR manager to invite you from Settings › Company &amp; team.</p>' }); };
  } });

  /* candidate self-registration */
  CX.route('/register', { bare: true, crumbs: [['Create account']], render(el) {
    const rules = [['At least 8 characters', v => v.length >= 8], ['One uppercase letter', v => /[A-Z]/.test(v)], ['One number', v => /\d/.test(v)]];
    shell(el, '<a class="back-link" href="#/login">' + I('arrow-left', 16) + 'Back to sign in</a><div><h1 class="t-h1">Create your candidate account</h1><p class="c-2" style="margin:6px 0 0">Apply to open positions, follow your applications and manage your interviews.</p></div>' +
      '<form class="form-grid" novalidate id="reg">' + CX.f.input({ name: 'first', label: 'First name', required: true, autocomplete: 'given-name' }) + CX.f.input({ name: 'last', label: 'Last name', required: true, autocomplete: 'family-name' }) +
      CX.f.input({ name: 'email', label: 'Email', type: 'email', required: true, icon: 'mail', autocomplete: 'email', span: 'all' }) +
      CX.f.input({ name: 'title', label: 'Current or desired role', required: true, placeholder: 'e.g. Data Engineer', span: 'all' }) +
      '<div class="span-all">' + pwField('pw', 'Password', 'Create a password', 'new-password') + '<div class="t-cap c-3 mt-4">' + rules.map(r => r[0]).join(' · ') + '</div></div>' +
      '<label class="check t-sm span-all"><input type="checkbox" name="terms" required>I accept the terms of use and the processing of my data for recruitment purposes.</label><span class="err span-all" id="terms-err"></span>' +
      '<button class="btn btn-primary btn-block span-all" type="submit" style="height:40px">Create account</button></form>');
    bindReveal(el);
    const f = CX.$('#reg', el); CX.liveClear(f);
    f.addEventListener('submit', e => {
      e.preventDefault();
      CX.$('#terms-err', el).textContent = '';
      const ok = CX.validate(f, fail => {
        if (f.email.value && CX.accountFor(f.email.value)) fail(f.email, 'An account already uses this email. Sign in instead.');
        if (f.pw.value && rules.some(r => !r[1](f.pw.value))) fail(f.pw, 'Password must have 8+ characters, an uppercase letter and a number.');
      });
      if (!f.terms.checked) { CX.$('#terms-err', el).textContent = 'Please accept the terms to continue.'; return; }
      if (!ok) return;
      const d = CX.db, c = { id: CX.nextId(d.candidates), first: f.first.value.trim(), last: f.last.value.trim(), title: f.title.value.trim(), location: '', experience: 0, skills: [], source: 'Careers page', createdAt: CX.TODAY,
        email: f.email.value.trim().toLowerCase(), phone: '', status: 'Active', comments: [], cvFile: '', summary: '', education: [], jobs: [], selfRegistered: true };
      d.candidates.unshift(c);
      d.activity.unshift({ icon: 'user-plus', tone: 'accent', text: CX.fullName(c) + ' created a candidate account', sub: c.title + ' · just now' });
      CX.notify('hr', { icon: 'user-plus', tone: 'accent', title: 'New candidate registered', text: CX.fullName(c) + ' · ' + c.title, href: '#/candidates/' + c.id });
      CX.signIn('candidate', c.id); CX.save();
      CX.toast('Account created', 'Complete your profile so we can match you to the right jobs.');
      location.hash = '#/portal/profile';
    });
  } });

  CX.route('/forgot', { bare: true, crumbs: [['Forgot password']], render(el) {
    shell(el, '<a class="back-link" href="#/login">' + I('arrow-left', 16) + 'Back to sign in</a><div><span class="ib ib-48 tone-brand">' + I('key', 22) + '</span><h1 class="t-h1 mt-16">Forgot your password?</h1><p class="c-2" style="margin:6px 0 0">Enter your work email and we’ll send you a secure reset link.</p></div>' +
      '<form class="col gap-16" novalidate id="fp">' + CX.f.input({ name: 'email', label: 'Work email', type: 'email', required: true, icon: 'mail', placeholder: 'name@company.com' }) + '<button class="btn btn-primary btn-block" type="submit" style="height:40px">Send reset link</button></form>');
    const f = CX.$('#fp', el); CX.liveClear(f);
    f.addEventListener('submit', e => { e.preventDefault(); if (CX.validate(f)) { sessionStorage.setItem('consultia.resetEmail', f.email.value.trim()); location.hash = '#/link-sent'; } });
  } });

  CX.route('/link-sent', { bare: true, crumbs: [['Check your email']], render(el) {
    const email = sessionStorage.getItem('consultia.resetEmail') || 'your inbox';
    shell(el, '<div><span class="ib ib-48 tone-success">' + I('mail', 22) + '</span><h1 class="t-h1 mt-16">Check your email</h1><p class="c-2" style="margin:6px 0 0">We sent a password reset link to <b>' + esc(email) + '</b>. The link expires in 30 minutes.</p></div>' +
      '<a class="btn btn-primary btn-block" style="height:40px" href="#/reset">Open reset link (demo)</a><button type="button" class="btn btn-outline btn-block" id="resend" style="height:40px">Resend email</button>' +
      '<a class="back-link" href="#/login" style="justify-content:center">' + I('arrow-left', 16) + 'Back to sign in</a>');
    let cd = 0;
    CX.$('#resend', el).onclick = (e) => { if (cd) return; CX.toast('Email sent again', 'Check ' + email + '.', 'info'); cd = 30; const b = e.currentTarget; b.disabled = true; const t = setInterval(() => { cd--; b.textContent = cd ? 'Resend in ' + cd + 's' : 'Resend email'; if (!cd) { clearInterval(t); b.disabled = false; } }, 1000); };
  } });

  CX.route('/reset', { bare: true, crumbs: [['Reset password']], render(el) {
    const rules = [['len', 'At least 8 characters', v => v.length >= 8], ['up', 'One uppercase letter', v => /[A-Z]/.test(v)], ['num', 'One number', v => /\d/.test(v)], ['sym', 'One special character', v => /[^A-Za-z0-9]/.test(v)]];
    shell(el, '<div><span class="ib ib-48 tone-accent">' + I('lock', 22) + '</span><h1 class="t-h1 mt-16">Set a new password</h1><p class="c-2" style="margin:6px 0 0">Choose a strong password you haven’t used before.</p></div>' +
      '<form class="col gap-16" novalidate id="rp">' + pwField('pw', 'New password', 'Create a password', 'new-password') +
      '<div class="col gap-6"><div class="strength" id="str"><i></i><i></i><i></i><i></i></div><div class="t-cap c-3" id="str-l">Password strength</div></div>' +
      '<ul class="col gap-6 t-sm" style="list-style:none;padding:0;margin:0" id="reqs">' + rules.map(r => '<li class="row gap-6 c-3" data-r="' + r[0] + '">' + I('check-circle', 14) + r[1] + '</li>').join('') + '</ul>' +
      pwField('pw2', 'Confirm password', 'Repeat the password', 'new-password') + '<button class="btn btn-primary btn-block" type="submit" style="height:40px">Reset password</button></form>');
    bindReveal(el);
    const f = CX.$('#rp', el); CX.liveClear(f);
    f.pw.addEventListener('input', () => {
      const v = f.pw.value; let n = 0;
      rules.forEach(r => { const ok = r[2](v); if (ok) n++; const li = CX.$('[data-r="' + r[0] + '"]', el); li.className = 'row gap-6 ' + (ok ? 'c-success' : 'c-3'); });
      CX.$('#str', el).className = 'strength s' + n; CX.$('#str-l', el).textContent = ['Password strength', 'Weak', 'Fair', 'Good', 'Strong'][n];
    });
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (CX.validate(f, fail => { if (f.pw.value && rules.some(r => !r[2](f.pw.value))) fail(f.pw, 'Password does not meet all requirements.'); if (f.pw2.value && f.pw2.value !== f.pw.value) fail(f.pw2, 'Passwords do not match.'); })) {
        CX.toast('Password updated', 'Sign in with your new password.'); location.hash = '#/login';
      }
    });
  } });

  CX.route('/404', { crumbs: [['Page not found']], render(el) {
    el.innerHTML = '<div class="card" style="margin-top:40px">' + CX.empty('search', 'Page not found', 'The page or record you’re looking for doesn’t exist or was deleted.', '<a class="btn btn-primary" href="' + CX.home() + '">' + I('home', 16) + 'Back to home</a>') + '</div>';
  } });

  CX.route('/403', { crumbs: [['Access denied']], render(el) {
    el.innerHTML = '<div class="card" style="margin-top:40px">' + CX.empty('lock', 'You don’t have access to this page', 'Your ' + esc(CX.ROLES[CX.role()].label) + ' account can’t open this area. Ask an administrator if you need it.', '<a class="btn btn-primary" href="' + CX.home() + '">' + I('home', 16) + 'Back to home</a>') + '</div>';
  } });
})();
