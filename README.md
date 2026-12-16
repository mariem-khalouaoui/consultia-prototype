# Consultia — clickable prototype

A complete, interactive prototype of **Consultia**, a smart recruitment and talent-management SaaS for consulting firms. It carries the Figma design system (Inter, navy primary, indigo/violet accents, the same tokens, radius and shadows) into a working front end, covering every module the Figma file could not finish.

It is static HTML/CSS/JavaScript with **no build step and no dependencies**. It is separate from any production backend.

## Run it

Option 1: open `index.html` directly in a browser. Everything works from `file://`.

Option 2: serve the folder (recommended, so URLs look normal):

```bash
cd Consultia-Prototype
python3 -m http.server 8080
```

Then open <http://localhost:8080>. Sign in with any email and a password of 8+ characters. Authentication is mocked.

To restore the demo data, go to **Settings → Data → Reset demo data**.

## Structure

```
index.html            App entry: loads styles, then scripts in dependency order
css/tokens.css        Design tokens: light and dark themes, spacing, radius, shadows
css/app.css           Components, layout, responsive rules (1360 / 1180 / 1023 / 767)
js/icons.js           Inline SVG icon set
js/data.js            Seed data + localStorage persistence (key consultia.db.v3)
js/ui.js              UI kit: formatting, badges, forms, validation, table, modal, drawer, toast, charts, CSV export
js/services.js        Business rules: matching, staffing conflicts, recruitment workflow, review stats
js/components.js      Shared composites: skill editor, rank card, score details, comments
js/app.js             Theme, router, sidebar, topbar, notifications, command palette
js/pages/*.js         One file per module; each registers its routes with CX.route()
FIGMA-NOTES.md        Ids of the Figma file and frames, plus known Figma defects
```

### Mapping to ASP.NET Core MVC 8

| Prototype | MVC equivalent |
|---|---|
| `js/pages/<module>.js` route | Controller action + Razor view (`Views/<Module>/<Action>.cshtml`) |
| `CX.route('/missions/:id', …)` | `MissionsController.Details(int id)` |
| `js/ui.js`, `js/components.js` | Partial views / View Components / Tag Helpers |
| `js/services.js` (`CX.svc`) | Application services (`IMatchingService`, `IStaffingService`, …) |
| `js/data.js` seed | EF Core entities + `DbInitializer` seed |
| `CX.validate` + `data-*` rules | DataAnnotations + unobtrusive validation |
| `css/tokens.css` | `wwwroot/css/tokens.css` (unchanged) |

## Business rules implemented

**Matching** (`CX.svc.match`)

- weight = 2 for a mandatory skill, 1 for an optional skill
- factor = 1 when the level is equal or higher; 0.5^(levels short) when lower; 0 when the skill is missing
- score = round(Σ weight·factor / Σ weight × 100)
- Tiers: High ≥ 85, Medium 65–84, Low 40–64, Critical < 40
- Levels: Beginner → Intermediate → Advanced → Expert
- "Generate explanation" is a deterministic local summary, not an AI call. It can be turned off in Settings → Preferences.

**Staffing** (`CX.svc.checkAssignment`). Each of these **blocks** saving an assignment:

- end date before start date
- period outside the mission dates
- mission already completed
- consultant already on that mission
- overlapping assignments totalling more than 100%
- overlap with leave

These produce **warnings** only:

- shared time within 100%
- missing mandatory skills
- mission already fully staffed

Consultant status for a day: Available / Partially available / Assigned / On leave. It is shown with distinct colours across the directory, profiles, matrix and calendar.

## Modules and pages

- **Auth:** sign in, SSO, forgot password, link sent, reset password, 404
- **Dashboard:** KPIs, charts, quick actions, activity, range filter, export
- **Recruitment**
  - Job offers: list, details, create/edit
  - Candidates: table/grid, profile with CV preview, skills, applications, comments, history, create/edit
  - Applications: Kanban with drag-and-drop and list view
  - Interviews: calendar and list, details with feedback, scheduling with conflict check
- **Skills & Matching:** skills catalog with categories, matching setup, results, comparison, score breakdown, missing skills
- **Clients & Projects**
  - Clients: directory, details, create/edit
  - Missions: dashboard with timeline, table, details, team, suggestions, create/edit, status Planned / Active / Completed
- **Consultant Staffing:** consultants directory and profiles with availability calendar, assignments dashboard/form/details/history, 12-week allocation matrix, availability calendar
- **Client Reviews:** review list, details, create/edit (quality, deadlines, communication, overall), performance overview
- **Reports:** recruitment, candidates, matching, missions, utilization, satisfaction. Date presets and a custom range, CSV export, print/PDF, scheduled reports.
- **Settings:** profile, account, company and team, notifications, security (password, 2FA, sessions), appearance (light/dark/system, density), preferences, data

The two Figma defects (narrow job-title column, wrapping skill names in the job-offer form) are fixed here.

## Responsive and themes

- Checked at 1440, 1280, 768 and 390 px wide.
- Below 1024 px the sidebar becomes a drawer opened from the menu button.
- Wide tables scroll horizontally with a sticky first column.
- The Kanban board becomes swipeable columns.
- The theme (light / dark / system) is saved and applied before first paint. Charts follow the theme.

## Limitations

- No backend. Data lives in the browser's localStorage, and authentication is simulated.
- File uploads (CV, logo) record the file name and size only. The CV preview is generated from profile data.
- Emails, invitations and scheduled reports are stored and listed, not sent.
- "Today" is fixed at 2026-12-15 so the mock data stays consistent.
- The Inter font loads from Google Fonts. Offline, it falls back to the system UI font.
- Avatars use initials, not photos.
- The Figma file itself still stops at Job Offers and keeps its two defects. This prototype is the complete reference.
