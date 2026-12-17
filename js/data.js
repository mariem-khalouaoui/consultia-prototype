/* Seed data + persistent store. Entities mirror the planned EF Core model:
   Skill, Candidate(+CandidateSkill), JobOffer(+JobOfferSkill), Application, Interview,
   Client, Mission(+MissionSkill), Consultant(+ConsultantSkill), Assignment, Review, User.
   Skill levels: 1 Beginner · 2 Intermediate · 3 Advanced · 4 Expert. */
window.CX = window.CX || {};
(function () {
  const TODAY = '2026-12-15';
  CX.TODAY = TODAY;
  CX.LEVELS = ['', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];

  function seed() {
    const categories = ['Programming languages', 'Frameworks', 'Front-end', 'Databases', 'Cloud & DevOps', 'Data & AI', 'Quality', 'Methodology & Business'];
    const S = (id, name, cat, desc) => ({ id, name, category: cat, description: desc });
    const skills = [
      S(1, 'C#', 'Programming languages', 'Object-oriented language of the .NET platform.'),
      S(2, 'Java', 'Programming languages', 'JVM language for enterprise back-ends.'),
      S(3, 'Python', 'Programming languages', 'Scripting, data engineering and ML.'),
      S(4, 'TypeScript', 'Programming languages', 'Typed superset of JavaScript.'),
      S(5, 'JavaScript', 'Programming languages', 'Language of the web platform.'),
      S(6, 'ASP.NET Core', 'Frameworks', 'Cross-platform web framework for .NET.'),
      S(7, 'Entity Framework Core', 'Frameworks', 'ORM for .NET data access.'),
      S(8, 'Spring Boot', 'Frameworks', 'Opinionated Java application framework.'),
      S(9, 'Node.js', 'Frameworks', 'JavaScript runtime for server-side apps.'),
      S(10, 'Angular', 'Front-end', 'Component-based SPA framework.'),
      S(11, 'React', 'Front-end', 'Declarative UI library.'),
      S(12, 'HTML / CSS', 'Front-end', 'Markup and styling foundations.'),
      S(13, 'SQL Server', 'Databases', 'Microsoft relational database.'),
      S(14, 'PostgreSQL', 'Databases', 'Open-source relational database.'),
      S(15, 'MongoDB', 'Databases', 'Document-oriented NoSQL database.'),
      S(16, 'Azure', 'Cloud & DevOps', 'Microsoft cloud platform.'),
      S(17, 'AWS', 'Cloud & DevOps', 'Amazon Web Services cloud platform.'),
      S(18, 'Docker', 'Cloud & DevOps', 'Container packaging and runtime.'),
      S(19, 'Kubernetes', 'Cloud & DevOps', 'Container orchestration.'),
      S(20, 'Azure DevOps', 'Cloud & DevOps', 'CI/CD pipelines, boards and repos.'),
      S(21, 'Terraform', 'Cloud & DevOps', 'Infrastructure as code.'),
      S(22, 'Power BI', 'Data & AI', 'Business intelligence dashboards.'),
      S(23, 'Machine Learning', 'Data & AI', 'Predictive modelling and ML pipelines.'),
      S(24, 'Apache Spark', 'Data & AI', 'Distributed data processing.'),
      S(25, 'Selenium', 'Quality', 'Browser test automation.'),
      S(26, 'Unit testing', 'Quality', 'xUnit / JUnit / Jest test practices.'),
      S(27, 'Scrum', 'Methodology & Business', 'Agile delivery framework.'),
      S(28, 'BPMN', 'Methodology & Business', 'Business process modelling notation.'),
      S(29, 'Business analysis', 'Methodology & Business', 'Requirements elicitation and specification.'),
      S(30, 'Jira', 'Methodology & Business', 'Work tracking and agile boards.')
    ];

    const users = [
      // access = which interface the user signs in to: 'hr' (HR Manager) or 'manager' (Manager)
      { id: 1, name: 'Sarah Mansour', role: 'Project Manager', access: 'manager', email: 'sarah.mansour@consultia.io' },
      { id: 2, name: 'Nour Ksouri', role: 'HR Manager', access: 'hr', email: 'nour.ksouri@consultia.io' },
      { id: 3, name: 'Hichem Ben Salah', role: 'Technical Lead', access: 'manager', email: 'hichem.bensalah@consultia.io' },
      { id: 4, name: 'Asma Kefi', role: 'HR Specialist', access: 'hr', email: 'asma.kefi@consultia.io' },
      { id: 5, name: 'Rami Toumi', role: 'Administrator', access: 'manager', email: 'rami.toumi@consultia.io' }
    ];

    // id, first, last, title, location, years, skills, status, source, created
    const C = (id, first, last, title, location, years, sk, source, created, extra) => Object.assign({
      id, first, last, title, location, experience: years, skills: sk, source, createdAt: created,
      email: (first + '.' + last).toLowerCase().replace(/\s+/g, '').replace(/[^a-z.]/g, '') + '@mail.com',
      phone: '+216 ' + (20 + (id * 7) % 79) + ' ' + String(100 + (id * 37) % 899) + ' ' + String(100 + (id * 53) % 899),
      status: 'Active', comments: [], cvFile: 'CV_' + first.replace(/\s/g, '_') + '_' + last.replace(/\s/g, '_') + '.pdf'
    }, extra || {});
    const candidates = [
      C(1, 'Ahmed', 'Ben Ali', 'Full-stack .NET Engineer', 'Tunis, Tunisia', 7, [[1, 4], [6, 3], [7, 3], [13, 3], [10, 2], [20, 2], [18, 2], [26, 3]], 'LinkedIn', '2026-11-28', {
        summary: 'Full-stack engineer with 7 years building banking and retail platforms on .NET. Comfortable owning services end-to-end, from API design to CI/CD.',
        education: [{ degree: 'Engineering degree, Software Engineering', school: 'INSAT — Institut National des Sciences Appliquées et de Technologie', year: '2019' }],
        jobs: [{ role: 'Senior .NET Developer', company: 'FinCore Systems', from: '2022', to: 'Present', desc: 'Lead developer of a payments gateway (ASP.NET Core, SQL Server, Azure). Mentors 3 developers.' },
          { role: '.NET Developer', company: 'Vermeg', from: '2019', to: '2022', desc: 'Built back-office modules for insurance products with EF Core and Angular.' }],
        comments: [{ author: 'Nour Ksouri', date: '2026-12-09', text: 'Strong technical screening — very clear on EF Core performance trade-offs.' }, { author: 'Hichem Ben Salah', date: '2026-12-11', text: 'Recommend fast-tracking to the final interview.' }]
      }),
      C(2, 'Yasmine', 'Trabelsi', 'Data Engineer', 'Sfax, Tunisia', 5, [[3, 4], [13, 3], [14, 3], [24, 3], [16, 2], [22, 3], [23, 2]], 'Careers page', '2026-11-30', {
        summary: 'Data engineer specialised in batch and streaming pipelines, with strong SQL and Spark skills.',
        education: [{ degree: 'Master, Data Science', school: 'ENSI — École Nationale des Sciences de l’Informatique', year: '2021' }],
        jobs: [{ role: 'Data Engineer', company: 'Ooredoo Data Lab', from: '2021', to: 'Present', desc: 'Designed a Spark lakehouse ingesting 2 TB/day; Power BI executive reporting.' }],
        comments: [{ author: 'Nour Ksouri', date: '2026-12-10', text: 'Great communication. Salary expectations within range.' }]
      }),
      C(3, 'Karim', 'Haddad', 'DevOps Engineer', 'Remote', 6, [[16, 3], [18, 3], [19, 3], [21, 3], [20, 3], [3, 2], [17, 2]], 'Referral', '2026-11-22', {
        summary: 'DevOps engineer automating cloud infrastructure and delivery pipelines for regulated industries.',
        education: [{ degree: 'Licence, Computer Networks', school: 'ISI — Institut Supérieur d’Informatique', year: '2018' }],
        jobs: [{ role: 'DevOps Engineer', company: 'CloudNord', from: '2020', to: 'Present', desc: 'Terraform + AKS platform for 40 micro-services.' }]
      }),
      C(4, 'Leila', 'Mansouri', 'Angular Developer', 'Sousse, Tunisia', 3, [[10, 3], [4, 3], [5, 3], [12, 3], [11, 1], [26, 2]], 'LinkedIn', '2026-12-02', {
        summary: 'Front-end developer focused on accessible, performant Angular applications.',
        education: [{ degree: 'Licence, Computer Science', school: 'ISITCom Hammam Sousse', year: '2022' }],
        jobs: [{ role: 'Front-end Developer', company: 'Digit Studio', from: '2022', to: 'Present', desc: 'Angular design system and dashboards for SaaS clients.' }]
      }),
      C(5, 'Omar', 'Belhaj', 'Solution Architect', 'Tunis, Tunisia', 9, [[1, 3], [2, 3], [16, 4], [19, 3], [6, 3], [29, 3]], 'Headhunter', '2026-11-12', {
        summary: 'Architect designing cloud-native systems for banks and telcos.',
        education: [{ degree: 'Engineering degree, Computer Science', school: 'ENIT — École Nationale d’Ingénieurs de Tunis', year: '2016' }],
        jobs: [{ role: 'Solution Architect', company: 'Telnet Holding', from: '2020', to: 'Present', desc: 'Target architecture for a core banking modernisation.' }]
      }),
      C(6, 'Mehdi', 'Gharbi', 'Senior .NET Developer', 'Tunis, Tunisia', 8, [[1, 4], [6, 4], [7, 3], [13, 2], [10, 3], [16, 2]], 'Careers page', '2026-12-04', {
        summary: 'Senior .NET developer, API-first, with strong Angular experience.',
        education: [{ degree: 'Master, Software Engineering', school: 'FST — Faculté des Sciences de Tunis', year: '2018' }],
        jobs: [{ role: 'Senior Developer', company: 'Sopra HR', from: '2019', to: 'Present', desc: 'Payroll engine APIs and Angular portals.' }]
      }),
      C(7, 'Ines', 'Jaziri', 'QA Automation Engineer', 'Remote', 4, [[25, 4], [1, 2], [26, 3], [5, 2], [20, 2], [30, 3]], 'LinkedIn', '2026-12-08', {
        summary: 'QA automation engineer building Selenium and API test suites in CI.',
        education: [{ degree: 'Licence, Software Engineering', school: 'ISET Rades', year: '2021' }],
        jobs: [{ role: 'QA Engineer', company: 'Expensya', from: '2021', to: 'Present', desc: 'Automated 1,200 regression scenarios.' }]
      }),
      C(8, 'Rania', 'Ayari', 'Business Analyst', 'Tunis, Tunisia', 6, [[29, 4], [28, 3], [27, 3], [30, 3], [13, 2], [22, 2]], 'Referral', '2026-11-19', {
        summary: 'Business analyst bridging banking operations and engineering teams.',
        education: [{ degree: 'Master, Information Systems', school: 'IHEC Carthage', year: '2019' }],
        jobs: [{ role: 'Business Analyst', company: 'Amen Bank', from: '2019', to: 'Present', desc: 'Specified credit workflows in BPMN.' }]
      }),
      C(9, 'Sami', 'Bouazizi', 'Java Developer', 'Monastir, Tunisia', 5, [[2, 4], [8, 3], [14, 3], [18, 2], [11, 2]], 'Careers page', '2026-12-01'),
      C(10, 'Hela', 'Chaabane', 'Scrum Master', 'Hybrid', 7, [[27, 4], [30, 4], [29, 3], [28, 2]], 'LinkedIn', '2026-12-05'),
      C(11, 'Youssef', 'Masmoudi', 'React Developer', 'Sfax, Tunisia', 4, [[11, 4], [4, 3], [5, 3], [9, 2], [12, 3]], 'Careers page', '2026-12-06'),
      C(12, 'Amira', 'Ferchichi', 'Data Scientist', 'Tunis, Tunisia', 3, [[3, 3], [23, 3], [22, 2], [14, 2], [24, 1]], 'University fair', '2026-12-03'),
      C(13, 'Bilel', 'Hamdi', '.NET Developer', 'Bizerte, Tunisia', 2, [[1, 2], [6, 2], [13, 2], [12, 2]], 'Careers page', '2026-12-10'),
      C(14, 'Salma', 'Riahi', 'Cloud Engineer', 'Remote', 5, [[17, 4], [16, 2], [18, 3], [21, 3], [3, 2]], 'LinkedIn', '2026-11-26'),
      C(15, 'Walid', 'Sassi', 'Full-stack JS Developer', 'Tunis, Tunisia', 6, [[9, 4], [11, 3], [4, 3], [15, 3], [18, 2]], 'Referral', '2026-11-21'),
      C(16, 'Fatma', 'Zouari', 'BI Consultant', 'Sousse, Tunisia', 5, [[22, 4], [13, 3], [29, 2], [3, 1]], 'Careers page', '2026-11-30'),
      C(17, 'Anis', 'Baccouche', 'Angular / .NET Developer', 'Tunis, Tunisia', 4, [[10, 3], [1, 3], [6, 2], [4, 3], [13, 2]], 'LinkedIn', '2026-12-07'),
      C(18, 'Mariem', 'Dridi', 'QA Analyst', 'Nabeul, Tunisia', 2, [[25, 2], [26, 2], [30, 2]], 'University fair', '2026-12-11'),
      C(19, 'Hamza', 'Jebali', 'Kubernetes Engineer', 'Remote', 7, [[19, 4], [18, 4], [17, 3], [21, 3], [16, 3]], 'Headhunter', '2026-11-15'),
      C(20, 'Sarra', 'Mejri', 'Product Owner', 'Tunis, Tunisia', 8, [[27, 3], [29, 4], [30, 3], [28, 3]], 'Referral', '2026-11-18'),
      C(21, 'Aymen', 'Khelifi', 'Python Developer', 'Sfax, Tunisia', 3, [[3, 3], [14, 2], [18, 2], [26, 2]], 'Careers page', '2026-12-09'),
      C(22, 'Dorra', 'Hammami', 'UX / Front-end Developer', 'Tunis, Tunisia', 5, [[12, 4], [11, 3], [10, 2], [5, 3]], 'LinkedIn', '2026-12-12'),
      C(23, 'Khalil', 'Mbarki', 'Spring Boot Developer', 'Sousse, Tunisia', 4, [[2, 3], [8, 3], [13, 2], [17, 1]], 'Careers page', '2026-12-13'),
      C(24, 'Nadia', 'Saidi', 'Database Administrator', 'Tunis, Tunisia', 10, [[13, 4], [14, 3], [16, 2], [3, 2]], 'Headhunter', '2026-11-10')
    ];
    candidates.forEach(c => {
      if (!c.summary) c.summary = c.title + ' with ' + c.experience + ' years of experience, available for consulting missions.';
      if (!c.education) c.education = [{ degree: 'Engineering / Master degree', school: 'Tunisian university', year: String(2026 - c.experience - 1) }];
      if (!c.jobs) c.jobs = [{ role: c.title, company: ['Telnet', 'Vermeg', 'Sofrecom', 'Proxym', 'Focus Corp'][c.id % 5], from: String(2026 - c.experience), to: 'Present', desc: 'Delivered client projects as ' + c.title.toLowerCase() + '.' }];
    });

    const J = (id, title, dept, location, contract, position, status, pub, close, sk, desc) => ({ id, title, department: dept, location, contract, position, status, publishedAt: pub, closingAt: close, skills: sk, description: desc, salary: '', experience: '' });
    const jobs = [
      J(1, 'Senior .NET Developer', 'Engineering', 'Tunis · Hybrid', 'Full-time', 'Senior Software Engineer', 'Published', '2026-12-01', '2027-01-15', [[1, 4, true], [6, 3, true], [13, 2, true], [10, 2, false], [20, 1, false]], 'We are looking for a Senior .NET Developer to join our consulting teams delivering enterprise platforms for banking and retail clients. You will design and build scalable services with ASP.NET Core, lead code reviews and mentor junior developers.'),
      J(2, 'Data Engineer', 'Data & AI', 'Remote', 'Full-time', 'Data Engineer', 'Published', '2026-11-24', '2027-01-05', [[3, 3, true], [13, 3, true], [24, 2, true], [22, 2, false], [16, 1, false]], 'Build and operate data pipelines for our clients’ analytics platforms.'),
      J(3, 'DevOps Engineer', 'Cloud', 'Tunis', 'Full-time', 'DevOps Engineer', 'Published', '2026-11-18', '2026-12-31', [[16, 3, true], [18, 2, true], [19, 2, true], [21, 2, false], [20, 2, false]], 'Automate infrastructure and delivery pipelines across Azure and AWS.'),
      J(4, 'Angular Front-end Developer', 'Engineering', 'Sousse', 'Contract 6 months', 'Front-end Developer', 'Published', '2026-11-10', '2026-12-20', [[10, 3, true], [4, 3, true], [12, 2, false], [26, 1, false]], 'Develop rich Angular interfaces for a healthcare client.'),
      J(5, 'QA Automation Engineer', 'Quality', 'Remote', 'Full-time', 'QA Engineer', 'Published', '2026-12-12', '2027-02-01', [[25, 3, true], [1, 2, false], [26, 3, true], [20, 1, false]], 'Own automated regression suites for client projects.'),
      J(6, 'Solution Architect', 'Architecture', 'Tunis', 'Full-time', 'Solution Architect', 'Draft', '', '', [[16, 4, true], [19, 3, true], [1, 3, false], [29, 2, false]], 'Define target architectures for cloud migrations.'),
      J(7, 'Business Analyst — Banking', 'Consulting', 'Tunis', 'Full-time', 'Business Analyst', 'Closed', '2026-10-02', '2026-11-15', [[29, 3, true], [28, 3, true], [13, 1, false]], 'Elicit and document banking requirements.'),
      J(8, 'Scrum Master', 'Delivery', 'Hybrid', 'Freelance', 'Scrum Master', 'Published', '2026-12-05', '2027-01-20', [[27, 4, true], [30, 3, true], [29, 2, false]], 'Coach two delivery squads through Scrum.')
    ];
    jobs[0].salary = '3,800 – 4,800 TND'; jobs[0].experience = '5+ years';

    // applications: id, cand, job, status, prio, appliedAt
    const A = (id, c, j, st, pr, at) => ({ id, candidateId: c, jobId: j, status: st, priority: pr, appliedAt: at, comments: [], history: [] });
    const applications = [
      A(1, 1, 1, 'accepted', 'High', '2026-11-28'), A(2, 6, 1, 'interview', 'High', '2026-12-04'), A(3, 17, 1, 'review', 'Medium', '2026-12-07'), A(4, 13, 1, 'applied', 'Low', '2026-12-10'),
      A(5, 2, 2, 'interview', 'High', '2026-11-30'), A(6, 12, 2, 'review', 'Medium', '2026-12-03'), A(7, 21, 2, 'applied', 'Low', '2026-12-09'), A(8, 16, 2, 'rejected', 'Low', '2026-11-30'),
      A(9, 3, 3, 'interview', 'High', '2026-11-22'), A(10, 19, 3, 'review', 'High', '2026-11-25'), A(11, 14, 3, 'applied', 'Medium', '2026-11-26'),
      A(12, 4, 4, 'applied', 'Medium', '2026-12-02'), A(13, 22, 4, 'review', 'Medium', '2026-12-12'), A(14, 11, 4, 'rejected', 'Low', '2026-12-06'),
      A(15, 7, 5, 'interview', 'Medium', '2026-12-08'), A(16, 18, 5, 'applied', 'Low', '2026-12-11'),
      A(17, 8, 7, 'accepted', 'High', '2026-10-12'), A(18, 20, 7, 'rejected', 'Medium', '2026-10-20'),
      A(19, 10, 8, 'review', 'High', '2026-12-05'), A(20, 5, 1, 'rejected', 'Low', '2026-12-01'),
      A(21, 9, 3, 'applied', 'Low', '2026-12-01'), A(22, 15, 4, 'applied', 'Medium', '2026-11-21'), A(23, 23, 1, 'applied', 'Low', '2026-12-13'), A(24, 24, 2, 'review', 'Medium', '2026-11-28')
    ];
    const order = ['applied', 'review', 'interview', 'accepted', 'rejected'];
    applications.forEach(a => {
      const idx = order.indexOf(a.status);
      a.history.push({ status: 'applied', date: a.appliedAt, by: 'Candidate' });
      const d = new Date(a.appliedAt);
      const step = (n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
      if (a.status === 'rejected') a.history.push({ status: 'review', date: step(2), by: 'Nour Ksouri' }, { status: 'rejected', date: step(4), by: 'Nour Ksouri' });
      else for (let i = 1; i <= idx; i++) a.history.push({ status: order[i], date: step(i * 2), by: i === 2 ? 'Hichem Ben Salah' : 'Nour Ksouri' });
    });
    applications[1].comments.push({ author: 'Hichem Ben Salah', date: '2026-12-12', text: 'Technical interview booked for Dec 16.' });
    applications[4].comments.push({ author: 'Nour Ksouri', date: '2026-12-11', text: 'Candidate available from February.' });

    const I = (id, app, date, start, end, type, stage, interviewers, status, feedback, location) => {
      const a = applications.find(x => x.id === app);
      return { id, applicationId: app, candidateId: a.candidateId, jobId: a.jobId, date, start, end, type, stage, interviewers, status, feedback: feedback || null, location: location || (type === 'Video' ? 'Microsoft Teams' : 'Consultia HQ — Room Carthage') };
    };
    const interviews = [
      I(1, 1, '2026-12-03', '10:00', '11:00', 'On-site', 'Technical', [3], 'Completed', { rating: 5, recommendation: 'Strong hire', technical: 5, communication: 4, culture: 5, strengths: 'Deep .NET knowledge, pragmatic architecture choices.', concerns: 'Limited Kubernetes exposure.' }),
      I(2, 1, '2026-12-08', '14:00', '14:45', 'Video', 'Final', [1, 2], 'Completed', { rating: 5, recommendation: 'Strong hire', technical: 5, communication: 5, culture: 4, strengths: 'Leadership, mentoring experience.', concerns: 'None.' }),
      I(3, 5, '2026-12-16', '10:00', '10:45', 'Video', 'Technical', [3], 'Scheduled'),
      I(4, 2, '2026-12-16', '14:30', '15:15', 'On-site', 'HR', [4], 'Scheduled'),
      I(5, 15, '2026-12-17', '09:30', '10:30', 'Video', 'Technical', [3], 'Scheduled'),
      I(6, 9, '2026-12-18', '11:00', '11:30', 'On-site', 'Final', [1, 3], 'Scheduled'),
      I(7, 9, '2026-12-09', '15:00', '16:00', 'Video', 'Technical', [3], 'Completed', { rating: 4, recommendation: 'Hire', technical: 4, communication: 4, culture: 4, strengths: 'Solid Terraform modules, clear explanations.', concerns: 'Few AWS references.' }),
      I(8, 5, '2026-12-10', '11:00', '11:30', 'Phone', 'HR', [4], 'Completed', { rating: 4, recommendation: 'Hire', technical: 3, communication: 5, culture: 4, strengths: 'Motivated, communicates clearly.', concerns: 'Notice period of 2 months.' }),
      I(9, 2, '2026-12-22', '10:00', '11:00', 'On-site', 'Technical', [3], 'Scheduled'),
      I(10, 19, '2026-12-21', '16:00', '16:45', 'Video', 'HR', [2], 'Scheduled'),
      I(11, 10, '2026-12-23', '09:00', '10:00', 'Video', 'Technical', [3], 'Scheduled'),
      I(12, 17, '2026-10-22', '10:00', '11:00', 'On-site', 'Final', [1], 'Completed', { rating: 4, recommendation: 'Hire', technical: 3, communication: 5, culture: 5, strengths: 'Banking domain expertise.', concerns: 'Limited SQL.' }),
      I(13, 6, '2027-01-06', '10:00', '10:45', 'Video', 'Technical', [3], 'Scheduled'),
      I(14, 15, '2026-12-12', '13:00', '13:30', 'Phone', 'HR', [4], 'Cancelled')
    ];

    const clients = [
      { id: 1, name: 'TechNova Solutions', industry: 'Technology', contact: 'Mourad Ben Youssef', role: 'CTO', email: 'm.benyoussef@technova.tn', phone: '+216 71 234 567', address: 'Les Berges du Lac 2, Tunis', city: 'Tunis', country: 'Tunisia', website: 'technova.tn', since: '2023-03-14', status: 'Active', notes: 'Strategic account — 3 missions per year on average.' },
      { id: 2, name: 'Banque Atlas', industry: 'Banking', contact: 'Imen Sfaxi', role: 'Head of IT Delivery', email: 'imen.sfaxi@banqueatlas.tn', phone: '+216 71 845 220', address: 'Avenue Mohamed V, Tunis', city: 'Tunis', country: 'Tunisia', website: 'banqueatlas.tn', since: '2022-06-01', status: 'Active', notes: 'Strict security onboarding (2 weeks).' },
      { id: 3, name: 'MediCare Group', industry: 'Healthcare', contact: 'Dr. Lotfi Gaaloul', role: 'Digital Director', email: 'l.gaaloul@medicare.tn', phone: '+216 73 220 114', address: 'Rue de la Santé, Sousse', city: 'Sousse', country: 'Tunisia', website: 'medicare-group.tn', since: '2024-01-20', status: 'Active', notes: '' },
      { id: 4, name: 'Retail Plus', industry: 'Retail', contact: 'Olfa Mzoughi', role: 'Data Manager', email: 'olfa.mzoughi@retailplus.tn', phone: '+216 74 300 900', address: 'Zone Industrielle, Sfax', city: 'Sfax', country: 'Tunisia', website: 'retailplus.tn', since: '2024-05-02', status: 'Active', notes: '' },
      { id: 5, name: 'Horizon Telecom', industry: 'Telecom', contact: 'Slim Ayadi', role: 'VP Engineering', email: 'slim.ayadi@horizon-telecom.com', phone: '+216 70 111 333', address: 'Centre Urbain Nord, Tunis', city: 'Tunis', country: 'Tunisia', website: 'horizon-telecom.com', since: '2021-09-10', status: 'Active', notes: '' },
      { id: 6, name: 'GreenEnergy SA', industry: 'Energy', contact: 'Hanen Labidi', role: 'CIO', email: 'h.labidi@greenenergy.fr', phone: '+33 1 84 88 20 10', address: '12 rue de la République, Lyon', city: 'Lyon', country: 'France', website: 'greenenergy.fr', since: '2025-02-11', status: 'Active', notes: 'Nearshore — invoices in EUR.' },
      { id: 7, name: 'LogiTrans', industry: 'Logistics', contact: 'Fares Chebbi', role: 'Operations Director', email: 'fares.chebbi@logitrans.tn', phone: '+216 72 456 789', address: 'Port de Radès', city: 'Radès', country: 'Tunisia', website: 'logitrans.tn', since: '2025-07-01', status: 'Prospect', notes: 'Proposal sent for TMS modernisation.' },
      { id: 8, name: 'EduSmart', industry: 'Education', contact: 'Khaoula Romdhani', role: 'Founder', email: 'khaoula@edusmart.tn', phone: '+216 98 765 432', address: 'Technopole El Ghazala, Ariana', city: 'Ariana', country: 'Tunisia', website: 'edusmart.tn', since: '2024-10-15', status: 'Inactive', notes: '' }
    ];

    const M = (id, title, client, start, end, status, required, sk, desc, budget) => ({ id, title, clientId: client, start, end, status, consultantsRequired: required, skills: sk, description: desc, budget, manager: 'Sarah Mansour' });
    const missions = [
      M(1, 'ERP Cloud Migration', 1, '2027-01-06', '2027-06-30', 'Planned', 4, [[1, 3, true], [6, 3, true], [13, 2, true], [10, 2, false], [16, 2, false]], 'Migrate the legacy ERP to a cloud-native .NET 8 platform hosted on Azure, with an Angular back-office.', '420,000 TND'),
      M(2, 'Core Banking Upgrade', 2, '2026-11-02', '2027-03-28', 'Active', 3, [[1, 3, true], [13, 3, true], [29, 2, true], [28, 2, false]], 'Upgrade the core banking platform and modernise credit workflows.', '610,000 TND'),
      M(3, 'Patient Portal Redesign', 3, '2027-02-01', '2027-05-15', 'Planned', 3, [[10, 3, true], [4, 3, true], [12, 3, false], [6, 2, false]], 'Redesign the patient portal for appointments and medical records.', '185,000 TND'),
      M(4, 'E-commerce Data Platform', 4, '2026-06-01', '2026-11-30', 'Completed', 4, [[3, 3, true], [24, 2, true], [22, 2, false], [16, 2, false]], 'Lakehouse and BI dashboards for sales and stock.', '260,000 TND'),
      M(5, '5G Network Analytics', 5, '2026-09-15', '2027-02-28', 'Active', 3, [[3, 3, true], [23, 3, true], [24, 3, true], [17, 2, false]], 'Real-time analytics on 5G network events.', '340,000 TND'),
      M(6, 'Kubernetes Platform', 5, '2026-10-01', '2027-01-31', 'Active', 2, [[19, 3, true], [18, 3, true], [21, 2, true], [16, 2, false]], 'Internal developer platform on AKS.', '150,000 TND'),
      M(7, 'Smart Metering Portal', 6, '2026-04-01', '2026-09-30', 'Completed', 3, [[2, 3, true], [8, 3, true], [11, 2, false]], 'Customer portal for smart meter consumption.', '210,000 TND'),
      M(8, 'Test Automation Factory', 2, '2026-12-01', '2027-04-30', 'Active', 2, [[25, 3, true], [26, 3, true], [20, 2, false]], 'Industrialise regression testing across banking apps.', '120,000 TND'),
      M(9, 'Learning Platform MVP', 8, '2026-01-10', '2026-05-30', 'Completed', 3, [[11, 3, true], [9, 3, true], [15, 2, false]], 'MVP of an adaptive learning platform.', '95,000 TND'),
      M(10, 'Agile Transformation', 1, '2026-08-01', '2026-12-20', 'Active', 2, [[27, 4, true], [30, 3, true], [29, 2, false]], 'Coach 6 squads through Scrum adoption.', '80,000 TND'),
      M(11, 'Fleet Tracking TMS', 7, '2027-03-01', '2027-08-31', 'Planned', 4, [[2, 3, true], [8, 3, true], [14, 2, true], [17, 2, false], [11, 2, false]], 'Transport management system with real-time fleet tracking.', '390,000 TND'),
      M(12, 'Customer 360 BI', 2, '2026-03-01', '2026-07-31', 'Completed', 2, [[22, 3, true], [13, 3, true], [29, 2, false]], 'Unified customer dashboards in Power BI.', '70,000 TND')
    ];

    const K = (id, first, last, title, level, location, years, sk, rate, leaves) => ({ id, first, last, title, seniority: level, location, experience: years, skills: sk, dailyRate: rate, leaves: leaves || [],
      email: (first + '.' + last).toLowerCase().replace(/\s+/g, '').replace(/[^a-z.]/g, '') + '@consultia.io', phone: '+216 ' + (50 + id) + ' ' + (200 + id * 11) + ' ' + (300 + id * 7), joinedAt: String(2026 - Math.min(years, 6)) + '-0' + (1 + id % 9) + '-01' });
    const consultants = [
      K(1, 'Ahmed', 'Ben Ali', 'Senior .NET Engineer', 'Senior', 'Tunis', 7, [[1, 4], [6, 3], [7, 3], [13, 3], [10, 2], [20, 2], [18, 2]], 520),
      K(2, 'Rania', 'Ayari', 'Business Analyst', 'Senior', 'Tunis', 6, [[29, 4], [28, 3], [27, 3], [30, 3], [13, 2]], 450),
      K(3, 'Nizar', 'Bouslama', 'Lead .NET Developer', 'Lead', 'Tunis', 11, [[1, 4], [6, 4], [13, 4], [16, 3], [7, 4]], 650),
      K(4, 'Sonia', 'Hachicha', 'Data Engineer', 'Confirmed', 'Sfax', 5, [[3, 4], [24, 3], [13, 3], [22, 3], [16, 2]], 480),
      K(5, 'Firas', 'Trabelsi', 'DevOps Engineer', 'Senior', 'Remote', 8, [[19, 4], [18, 4], [21, 3], [16, 3], [20, 3]], 560),
      K(6, 'Meriem', 'Saidane', 'Angular Developer', 'Confirmed', 'Sousse', 4, [[10, 4], [4, 3], [12, 3], [26, 2]], 400),
      K(7, 'Tarek', 'Ghodbane', 'Java Architect', 'Lead', 'Tunis', 12, [[2, 4], [8, 4], [14, 3], [17, 3], [11, 2]], 680),
      K(8, 'Olfa', 'Kammoun', 'Data Scientist', 'Senior', 'Tunis', 7, [[3, 4], [23, 4], [24, 3], [22, 2]], 590),
      K(9, 'Rym', 'Ben Amor', 'QA Automation Engineer', 'Confirmed', 'Remote', 5, [[25, 4], [26, 3], [1, 2], [20, 2]], 380),
      K(10, 'Wassim', 'Jlassi', 'Full-stack .NET Developer', 'Confirmed', 'Tunis', 4, [[1, 3], [6, 3], [10, 3], [13, 2]], 420, [['2027-01-18', '2027-01-29', 'Annual leave']]),
      K(11, 'Houda', 'Mabrouk', 'Agile Coach', 'Lead', 'Hybrid', 13, [[27, 4], [30, 4], [29, 3]], 600),
      K(12, 'Skander', 'Ferjani', 'Cloud Engineer', 'Confirmed', 'Remote', 5, [[16, 3], [17, 3], [18, 3], [21, 2]], 460),
      K(13, 'Lina', 'Bejaoui', 'React Developer', 'Junior', 'Tunis', 2, [[11, 3], [5, 3], [4, 2], [9, 2]], 300),
      K(14, 'Mohamed', 'Kchaou', 'SQL / BI Developer', 'Confirmed', 'Sfax', 6, [[13, 4], [22, 4], [3, 2]], 430, [['2026-12-21', '2027-01-03', 'Training — Azure Data']]),
      K(15, 'Yosra', 'Hamza', 'Spring Boot Developer', 'Confirmed', 'Sousse', 5, [[2, 3], [8, 3], [14, 3], [18, 2]], 410),
      K(16, 'Ghassen', 'Toumi', 'Junior .NET Developer', 'Junior', 'Tunis', 1, [[1, 2], [6, 2], [13, 1], [12, 2]], 250)
    ];

    const AS = (id, k, m, role, start, end, alloc) => ({ id, consultantId: k, missionId: m, role, start, end, allocation: alloc || 100, createdAt: start, createdBy: 'Sarah Mansour' });
    const assignments = [
      AS(1, 3, 2, 'Technical lead', '2026-11-02', '2027-03-28'), AS(2, 2, 2, 'Business analyst', '2026-11-02', '2027-03-28'), AS(3, 14, 2, 'SQL developer', '2026-11-16', '2027-02-26'),
      AS(4, 8, 5, 'Lead data scientist', '2026-09-15', '2027-02-28'), AS(5, 4, 5, 'Data engineer', '2026-09-15', '2027-02-28'),
      AS(6, 5, 6, 'Platform engineer', '2026-10-01', '2027-01-31'), AS(7, 12, 6, 'Cloud engineer', '2026-10-01', '2027-01-31'),
      AS(8, 9, 8, 'QA lead', '2026-12-01', '2027-04-30'), AS(9, 11, 10, 'Agile coach', '2026-08-01', '2026-12-20'),
      AS(10, 1, 1, 'Senior .NET developer', '2027-01-06', '2027-06-30'), AS(11, 10, 1, '.NET developer', '2027-02-01', '2027-06-30'),
      AS(12, 6, 3, 'Front-end lead', '2027-02-01', '2027-05-15'),
      AS(13, 4, 4, 'Data engineer', '2026-06-01', '2026-11-30'), AS(14, 8, 4, 'Data scientist', '2026-06-01', '2026-09-30'), AS(15, 14, 4, 'BI developer', '2026-06-01', '2026-11-13'),
      AS(16, 7, 7, 'Architect', '2026-04-01', '2026-09-30'), AS(17, 15, 7, 'Java developer', '2026-04-01', '2026-09-30'),
      AS(18, 13, 9, 'React developer', '2026-01-10', '2026-05-30'), AS(19, 14, 12, 'BI developer', '2026-03-01', '2026-05-29'), AS(20, 2, 12, 'Business analyst', '2026-03-01', '2026-07-31')
    ];

    const R = (id, client, mission, overall, q, d, c, date, by, text) => ({ id, clientId: client, missionId: mission, overall, quality: q, deadlines: d, communication: c, date, reviewer: by, comment: text });
    const reviews = [
      R(1, 4, 4, 5, 5, 4, 5, '2026-12-05', 'Olfa Mzoughi', 'The team delivered a robust lakehouse and dashboards our managers use daily. Excellent communication throughout.'),
      R(2, 6, 7, 4, 4, 4, 5, '2026-10-12', 'Hanen Labidi', 'Solid architecture and very responsive team. A few features slipped by one sprint.'),
      R(3, 8, 9, 4, 5, 3, 4, '2026-06-15', 'Khaoula Romdhani', 'Great quality MVP; the scope grew and delivery moved by two weeks.'),
      R(4, 2, 12, 5, 5, 5, 4, '2026-08-20', 'Imen Sfaxi', 'Dashboards adopted by all branch managers. On time and on budget.'),
      R(5, 2, 2, 4, 4, 4, 4, '2026-12-01', 'Imen Sfaxi', 'Mid-mission review: steady progress, good risk reporting.'),
      R(6, 5, 5, 4, 5, 4, 3, '2026-11-20', 'Slim Ayadi', 'Impressive models. Weekly reporting could be more concise.'),
      R(7, 5, 6, 5, 5, 5, 5, '2026-12-10', 'Slim Ayadi', 'Platform team exceeded expectations — developer onboarding down from 5 days to 1.'),
      R(8, 1, 10, 4, 4, 5, 4, '2026-11-28', 'Mourad Ben Youssef', 'Squads are now autonomous; coaching was pragmatic.'),
      R(9, 4, 4, 5, 5, 5, 5, '2026-11-30', 'Olfa Mzoughi', 'Final delivery review: everything handed over with documentation.'),
      R(10, 6, 7, 3, 4, 2, 3, '2026-08-01', 'Hanen Labidi', 'Integration delays with the metering provider impacted the timeline.'),
      R(11, 3, 3, 4, 4, 4, 5, '2026-11-02', 'Dr. Lotfi Gaaloul', 'Discovery workshops were excellent — looking forward to the build phase.')
    ];

    // aud = who sees the notification: 'hr', 'manager' or 'c<candidateId>'
    const notifications = [
      { id: 1, aud: 'hr', icon: 'kanban', tone: 'accent', title: 'Yasmine Trabelsi moved to Interview', text: 'Data Engineer · by Nour Ksouri', time: '12 min ago', read: false, href: '#/applications' },
      { id: 2, aud: 'hr', icon: 'calendar', tone: 'brand', title: 'Interview tomorrow at 10:00', text: 'Yasmine Trabelsi · Technical · Video', time: '1 h ago', read: false, href: '#/interviews/3' },
      { id: 3, aud: 'hr', icon: 'alert', tone: 'warning', title: 'Job offer closing in 5 days', text: 'Angular Front-end Developer', time: '3 h ago', read: false, href: '#/jobs/4' },
      { id: 4, aud: 'manager', icon: 'star', tone: 'warning', title: 'Horizon Telecom left a 5★ review', text: 'Kubernetes Platform', time: '5 d ago', read: false, href: '#/reviews/7' },
      { id: 5, aud: 'manager', icon: 'link', tone: 'success', title: 'Ahmed Ben Ali assigned', text: 'ERP Cloud Migration · from Jan 06', time: '6 d ago', read: true, href: '#/assignments' },
      { id: 6, aud: 'manager', icon: 'folder', tone: 'info', title: 'Mission “ERP Cloud Migration” created', text: 'TechNova Solutions', time: '1 w ago', read: true, href: '#/missions/1' },
      { id: 7, aud: 'manager', icon: 'alert', tone: 'warning', title: 'Mission “Core Banking Upgrade” needs 1 more consultant', text: 'Banque Atlas · starts staffing review', time: '2 h ago', read: false, href: '#/missions' },
      { id: 8, aud: 'c2', icon: 'calendar', tone: 'brand', title: 'Technical interview tomorrow at 10:00', text: 'Data Engineer · Video call (Microsoft Teams)', time: '1 h ago', read: false, href: '#/portal/interviews' },
      { id: 9, aud: 'c2', icon: 'kanban', tone: 'accent', title: 'Your application moved to Interview', text: 'Data Engineer', time: '2 d ago', read: false, href: '#/portal/applications' },
      { id: 10, aud: 'c2', icon: 'sparkles', tone: 'success', title: 'New job that matches your profile', text: 'Data Engineer · 100% skill match', time: '5 d ago', read: true, href: '#/portal/jobs' }
    ];

    const activity = [
      { icon: 'kanban', tone: 'accent', text: 'Yasmine Trabelsi moved to Interview', sub: 'Data Engineer · 12 min ago' },
      { icon: 'folder', tone: 'info', text: 'New mission “ERP Cloud Migration”', sub: 'Created by Sarah Mansour · 1 h ago' },
      { icon: 'link', tone: 'brand', text: 'Ahmed Ben Ali assigned to ERP Cloud Migration', sub: 'From Jan 06, 2027 · 3 h ago' },
      { icon: 'star', tone: 'warning', text: 'Horizon Telecom left a 5★ review', sub: 'Kubernetes Platform · Dec 10' },
      { icon: 'briefcase', tone: 'success', text: 'Job offer “QA Automation Engineer” published', sub: 'By Nour Ksouri · Dec 12' }
    ];

    const settings = {
      // staff profiles, keyed by user id (CX.profile() creates the others on first sign-in)
      profiles: {
        1: { first: 'Sarah', last: 'Mansour', title: 'Project Manager', email: 'sarah.mansour@consultia.io', phone: '+216 22 418 905', location: 'Tunis, Tunisia', bio: 'Project manager staffing consulting missions for banking and technology clients.', language: 'English', timezone: 'Africa/Tunis (GMT+1)' },
        2: { first: 'Nour', last: 'Ksouri', title: 'HR Manager', email: 'nour.ksouri@consultia.io', phone: '+216 98 512 330', location: 'Tunis, Tunisia', bio: 'HR manager leading recruitment for engineering and data roles.', language: 'English', timezone: 'Africa/Tunis (GMT+1)' }
      },
      company: { name: 'Consultia Consulting', legal: 'Consultia SARL', taxId: '1789456/A/M/000', industry: 'IT Consulting', size: '51–200 employees', address: 'Immeuble Carthage, Les Berges du Lac 1, Tunis', website: 'consultia.io', currency: 'TND', weekStart: 'Monday', matchingThreshold: 70 },
      notifications: { email_apps: true, email_interviews: true, email_assign: true, email_reviews: false, push_apps: true, push_interviews: true, push_assign: false, push_reviews: true, digest: 'Daily' },
      security: { twoFactor: true, sessions: [{ device: 'Chrome · Fedora Linux', where: 'Tunis, TN', when: 'Current session', current: true }, { device: 'Safari · iPhone 15', where: 'Tunis, TN', when: '2 hours ago' }, { device: 'Edge · Windows 11', where: 'Sousse, TN', when: 'Dec 10, 2026' }] },
      preferences: { aiExplanations: true, density: 'Comfortable', dateFormat: 'MMM DD, YYYY', startPage: 'Dashboard', sidebarCollapsed: false }
    };

    return { version: 4, skills, categories, users, candidates, jobs, applications, interviews, clients, missions, consultants, assignments, reviews, notifications, activity, settings };
  }

  const KEY = 'consultia.db.v4';
  CX.seed = seed;
  CX.load = function () {
    try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); if (d && d.version === 4) return d; } } catch (e) { /* storage unavailable */ }
    return seed();
  };
  CX.db = CX.load();
  CX.save = function () { try { localStorage.setItem(KEY, JSON.stringify(CX.db)); } catch (e) { /* ignore quota / private mode */ } };
  CX.resetData = function () { CX.db = seed(); CX.save(); };
  CX.nextId = (list) => list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  CX.find = (type, id) => CX.db[type].find(x => x.id === Number(id));
})();
