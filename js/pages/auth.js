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

  CX.route('/login', { bare: true, crumbs: [['Sign in']], render(el) {
    shell(el, '<div><h1 class="t-h1">Welcome back</h1><p class="c-2" style="margin:6px 0 0">Sign in to your Consultia workspace.</p></div>' +
      '<form class="col gap-16" novalidate id="login-form">' + CX.f.input({ name: 'email', label: 'Work email', type: 'email', required: true, icon: 'mail', value: CX.db.settings.profile.email, autocomplete: 'username' }) +
      pwField('password', 'Password', 'Enter your password', 'current-password') + '<label class="check t-sm">' + '<input type="checkbox" name="remember" checked>' + 'Keep me signed in for 30 days</label>' +
      '<button class="btn btn-primary btn-block" type="submit" style="height:40px">Sign in</button><div class="or">or</div>' +
      '<button class="btn btn-outline btn-block" type="button" id="sso" style="height:40px">' + I('shield', 16) + 'Continue with company SSO</button></form>' +
      '<div class="alert info">' + I('info', 16) + '<div>Prototype: any email and a password of 8+ characters will sign you in.</div></div>' +
      '<p class="t-sm c-3" style="margin:0;text-align:center">Don’t have an account? <a href="#/login" id="contact-admin">Contact your administrator</a></p>');
    bindReveal(el);
    const f = CX.$('#login-form', el); CX.liveClear(f);
    f.addEventListener('submit', e => { e.preventDefault(); if (CX.validate(f)) { CX.toast('Signed in', 'Welcome back, ' + CX.db.settings.profile.first + '!'); location.hash = (CX.START_PAGES || {})[CX.db.settings.preferences.startPage] || '#/dashboard'; } });
    CX.$('#sso', el).onclick = () => CX.modal({ title: 'Company single sign-on', icon: 'shield', body: CX.f.input({ name: 'domain', label: 'Company domain', value: 'consultia.io', required: true }) + '<p class="t-sm c-3" style="margin:0">You will be redirected to your identity provider (Microsoft Entra ID).</p>',
      actions: [{ label: 'Cancel', close: true }, { label: 'Continue', cls: 'btn-primary', onClick: (close, r) => { if (CX.validate(r)) { close(); CX.toast('SSO verified', 'Signed in with Microsoft Entra ID.'); location.hash = '#/dashboard'; } } }] });
    CX.$('#contact-admin', el).onclick = (e) => { e.preventDefault(); CX.modal({ title: 'Request access', icon: 'mail', body: '<p class="c-2" style="margin:0">Your workspace administrator is <b>Rami Toumi</b> (rami.toumi@consultia.io). Accounts are created by invitation.</p>' }); };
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
    el.innerHTML = '<div class="card" style="margin-top:40px">' + CX.empty('search', 'Page not found', 'The page or record you’re looking for doesn’t exist or was deleted.', '<a class="btn btn-primary" href="#/dashboard">' + I('dashboard', 16) + 'Back to dashboard</a>') + '</div>';
  } });
})();
