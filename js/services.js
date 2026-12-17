/* Domain services — the client-side twin of the C# services the MVC app will expose
   (MatchingService, StaffingService, ReviewService). Pure functions over CX.db, no external APIs. */
window.CX = window.CX || {};
(function () {
  const S = CX.svc = {};

  /* ---------------- MatchingService ----------------
     weight  = mandatory ? 2 : 1
     factor  = 1 when the person's level ≥ required level (exact or above → full score)
               0.5 one level below, 0.25 two levels below, 0.125 three below (partial score)
               0 when the skill is missing
     score % = Σ(weight × factor) / Σ(weight) × 100                                       */
  S.WEIGHT = { mandatory: 2, optional: 1 };
  S.factor = (have, req) => !have ? 0 : have >= req ? 1 : Math.pow(0.5, req - have);
  S.match = function (requirements, personSkills) {
    const have = new Map(personSkills.map(([id, lvl]) => [id, lvl]));
    let total = 0, earned = 0;
    const items = requirements.map(([skillId, required, mandatory]) => {
      const weight = mandatory ? S.WEIGHT.mandatory : S.WEIGHT.optional, level = have.get(skillId) || 0, f = S.factor(level, required);
      total += weight; earned += weight * f;
      return { skillId, required, mandatory, weight, level, factor: f, points: weight * f, status: f === 1 ? 'match' : f > 0 ? 'partial' : 'missing', gap: Math.max(0, required - level) };
    });
    const score = total ? Math.round(earned / total * 100) : 0;
    return {
      score, earned: Math.round(earned * 100) / 100, total, items,
      matched: items.filter(i => i.status === 'match'), partial: items.filter(i => i.status === 'partial'), missing: items.filter(i => i.status === 'missing'),
      mandatoryMissing: items.filter(i => i.mandatory && i.status === 'missing')
    };
  };
  S.tierLabel = (p) => p >= 85 ? 'High match' : p >= 65 ? 'Medium match' : p >= 40 ? 'Low match' : 'Critical gap';

  /* rank people (candidates or consultants) against a requirement set */
  S.rank = function (requirements, people, opts) {
    opts = opts || {};
    return people.map(p => Object.assign({ person: p }, S.match(requirements, p.skills)))
      .filter(r => !opts.min || r.score >= opts.min)
      .filter(r => !opts.mandatoryOnly || r.mandatoryMissing.length === 0)
      .sort((a, b) => b.score - a.score || a.missing.length - b.missing.length);
  };

  /* Deterministic, local "explanation" — the optional AI add-on would replace this text, never the score. */
  S.explain = function (name, res, targetTitle) {
    const n = (arr) => arr.map(i => CX.skillName(i.skillId));
    const parts = [];
    parts.push(name + ' scores ' + res.score + '% for ' + targetTitle + ' (' + res.earned + ' of ' + res.total + ' weighted points).');
    if (res.matched.length) parts.push('Fully meets ' + res.matched.length + ' requirement' + (res.matched.length > 1 ? 's' : '') + ': ' + n(res.matched).join(', ') + '.');
    if (res.partial.length) parts.push('Partially meets ' + res.partial.map(i => CX.skillName(i.skillId) + ' (' + CX.LEVELS[i.level] + ' vs ' + CX.LEVELS[i.required] + ' required)').join(', ') + '.');
    if (res.mandatoryMissing.length) parts.push('Blocking gap: mandatory skill' + (res.mandatoryMissing.length > 1 ? 's ' : ' ') + n(res.mandatoryMissing).join(', ') + ' not present.');
    else if (res.missing.length) parts.push('Missing optional skill' + (res.missing.length > 1 ? 's ' : ' ') + n(res.missing).join(', ') + ' — trainable, not blocking.');
    parts.push(res.score >= 85 ? 'Recommendation: shortlist.' : res.score >= 65 ? 'Recommendation: interview and validate the gaps.' : res.score >= 40 ? 'Recommendation: consider only with an upskilling plan.' : 'Recommendation: not a fit for this need.');
    return parts;
  };

  /* ---------------- StaffingService ---------------- */
  S.assignmentsOf = (consultantId) => CX.db.assignments.filter(a => a.consultantId === consultantId);
  S.leaveOn = (k, day) => (k.leaves || []).find(l => l[0] <= day && day <= l[1]);
  S.loadOn = (consultantId, day) => S.assignmentsOf(consultantId).filter(a => a.start <= day && day <= a.end).reduce((s, a) => s + a.allocation, 0);
  S.status = function (k, day) {
    day = day || CX.TODAY;
    if (S.leaveOn(k, day)) return 'On leave';
    const load = S.loadOn(k.id, day);
    return load >= 100 ? 'Assigned' : load > 0 ? 'Partially available' : 'Available';
  };
  S.currentAssignment = (k, day) => S.assignmentsOf(k.id).find(a => a.start <= (day || CX.TODAY) && (day || CX.TODAY) <= a.end);
  S.nextFree = function (k) {
    let d = CX.TODAY;
    for (let i = 0; i < 400; i++) { if (S.status(k, d) === 'Available') return d; d = CX.addDays(d, 1); }
    return null;
  };
  S.utilization = function (k, from, to) {
    let days = 0, busy = 0, d = from;
    while (d <= to) { const dow = CX.parse(d).getDay(); if (dow && dow !== 6) { days++; busy += Math.min(100, S.loadOn(k.id, d)) / 100; } d = CX.addDays(d, 1); }
    return days ? Math.round(busy / days * 100) : 0;
  };
  /* validate a prospective assignment → list of { level:'error'|'warning', text } */
  S.checkAssignment = function (a, ignoreId) {
    const out = [], k = CX.find('consultants', a.consultantId), m = CX.find('missions', a.missionId);
    if (!k || !m) return out;
    if (a.end < a.start) out.push({ level: 'error', text: 'End date must be after the start date.' });
    if (a.start < m.start || a.end > m.end) out.push({ level: 'error', text: 'Assignment period must fall within the mission dates (' + CX.fmtRange(m.start, m.end) + ').' });
    if (m.status === 'Completed') out.push({ level: 'error', text: 'This mission is completed — consultants can no longer be assigned.' });
    S.assignmentsOf(k.id).filter(x => x.id !== ignoreId && CX.overlap(a.start, a.end, x.start, x.end)).forEach(x => {
      const xm = CX.find('missions', x.missionId);
      if (x.missionId === a.missionId) out.push({ level: 'error', text: CX.fullName(k) + ' is already on this mission (' + CX.fmtRange(x.start, x.end) + ').' });
      else if (x.allocation + (+a.allocation || 100) > 100) out.push({ level: 'error', text: 'Conflict: ' + CX.fullName(k) + ' is assigned to “' + xm.title + '” at ' + x.allocation + '% from ' + CX.fmtRange(x.start, x.end) + '.' });
      else out.push({ level: 'warning', text: 'Shared time with “' + xm.title + '” (' + x.allocation + '%) — total stays within 100%.' });
    });
    (k.leaves || []).filter(l => CX.overlap(a.start, a.end, l[0], l[1])).forEach(l => out.push({ level: 'error', text: CX.fullName(k) + ' is unavailable (' + l[2] + ') ' + CX.fmtRange(l[0], l[1]) + '.' }));
    const r = S.match(m.skills, k.skills);
    if (r.mandatoryMissing.length) out.push({ level: 'warning', text: 'Missing mandatory skill' + (r.mandatoryMissing.length > 1 ? 's' : '') + ': ' + r.mandatoryMissing.map(i => CX.skillName(i.skillId)).join(', ') + ' (match ' + r.score + '%).' });
    const team = CX.db.assignments.filter(x => x.missionId === m.id && x.id !== ignoreId).length;
    if (team >= m.consultantsRequired) out.push({ level: 'warning', text: 'Mission already has ' + team + ' of ' + m.consultantsRequired + ' consultants required.' });
    return out;
  };
  S.team = (missionId) => CX.db.assignments.filter(a => a.missionId === missionId).map(a => Object.assign({ consultant: CX.find('consultants', a.consultantId) }, a));
  S.missionProgress = function (m) {
    const total = CX.daysBetween(m.start, m.end) || 1, done = CX.daysBetween(m.start, CX.TODAY);
    return Math.max(0, Math.min(100, Math.round(done / total * 100)));
  };

  /* ---------------- Recruitment ---------------- */
  S.appsOfCandidate = (cid) => CX.db.applications.filter(a => a.candidateId === cid);
  S.appsOfJob = (jid) => CX.db.applications.filter(a => a.jobId === jid);
  S.interviewsOfCandidate = (cid) => CX.db.interviews.filter(i => i.candidateId === cid);
  S.bestScore = function (c) {
    const jobs = S.appsOfCandidate(c.id).map(a => CX.find('jobs', a.jobId)).filter(Boolean);
    if (!jobs.length) return null;
    return Math.max(...jobs.map(j => S.match(j.skills, c.skills).score));
  };
  S.setAppStatus = function (app, status, by) {
    if (app.status === status) return false;
    app.status = status;
    app.history.push({ status, date: CX.TODAY, by: by || CX.me().name });
    CX.db.activity.unshift({ icon: 'kanban', tone: CX.APP[status].tone === 'neutral' ? 'brand' : CX.APP[status].tone, text: CX.fullName(CX.find('candidates', app.candidateId)) + ' moved to ' + CX.APP[status].label, sub: CX.find('jobs', app.jobId).title + ' · just now' });
    // tell the candidate, in candidate-friendly wording (internal reviewers are not disclosed)
    const job = CX.find('jobs', app.jobId).title;
    const msg = { review: ['Your application is being reviewed', 'info', 'clock'], interview: ['You’ve been invited to interview', 'accent', 'calendar'], accepted: ['Congratulations — you’ve received an offer', 'success', 'check-circle'], rejected: ['Update on your application', 'neutral', 'info'], applied: ['Your application was received', 'brand', 'file-text'] }[status];
    if (msg && !app.withdrawn) CX.notify('c' + app.candidateId, { title: msg[0], text: job, tone: msg[1], icon: msg[2], href: '#/portal/applications' });
    CX.save();
    return true;
  };

  /* ---------------- ReviewService ---------------- */
  S.CRITERIA = [['quality', 'Work quality'], ['deadlines', 'Respect of deadlines'], ['communication', 'Communication'], ['overall', 'Overall satisfaction']];
  S.avg = (list, key) => list.length ? Math.round(list.reduce((s, r) => s + r[key], 0) / list.length * 10) / 10 : 0;
  S.reviewStats = function (list) {
    list = list || CX.db.reviews;
    const dist = [5, 4, 3, 2, 1].map(n => ({ n, count: list.filter(r => r.overall === n).length }));
    return { count: list.length, overall: S.avg(list, 'overall'), quality: S.avg(list, 'quality'), deadlines: S.avg(list, 'deadlines'), communication: S.avg(list, 'communication'), dist,
      satisfaction: list.length ? Math.round(list.filter(r => r.overall >= 4).length / list.length * 100) : 0 };
  };

})();
