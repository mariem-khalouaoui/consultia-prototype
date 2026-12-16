# Consultia Figma build — state ledger (paused 2026-12-15: Figma Starter MCP call limit reached)

File: https://www.figma.com/design/EyYLI6MqaBieXXfhi4wtuK  (fileKey EyYLI6MqaBieXXfhi4wtuK)
Figma session id: 82d1f49f-d3f6-45fd-9542-ff3dcced42e4
Helper library for screen scripts: lib.js (same folder) — paste at top of every use_figma call.

## Plan constraints (Starter)
- Max 3 pages per file -> pages: 0:1 "01 - Design System", 4:2 "02→11 - App Screens & Prototype" (one Section per module), 4:3 "12 - Responsive".
- 1 mode per variable collection -> "Theme · Light" (VariableCollectionId:4:70) and "Theme · Dark" (VariableCollectionId:4:121) with identical token names; dark screens = clone + rebind by name.
- Spacing & Radius collection VariableCollectionId:4:172; Primitives collection exists.
- MCP tool-call limit hit after ~25 calls.

## Done
- Foundations: 16 text styles, 6 effect styles, color/type/spacing/elevation docs, 73 icon components (Icon/*).
- Components: Button, Badge, Avatar, Proficiency, Skill Tag, Control (checkbox/radio/toggle), Tab, Match Bar, Field (text/select/textarea × states),
  Search Field, Dropdown Menu, Pagination, Rating, Logo, Nav Item, Sidebar (expanded/collapsed), Topbar, KPI Card, Kanban Card, Candidate Card,
  Alert, Toast, Tooltip, Modal, Confirm Dialog, State / Empty|Loading|Error, Table example, Chart examples.
- Screens page sections:
  - 02 — Authentication (13:1276): Login 13:722, Forgot 13:866, Link sent 13:998, Reset 13:1116, brand panel component 13:628
  - 03 — Dashboard (14:2103): Dashboard 14:1117
  - 04 — Recruitment (17:3324) row 1: Job Offers 17:1520, Job Offer Details 17:2246, Create Job Offer 17:2757

## Known defects to fix first
1. Job offers table (17:1520): title column squeezed. Set cell widths [fill,100,210,90,96,96,116,32]; keep 1 skill tag + "+N" chip.
2. Create job offer (17:2757): skill names wrap. Segmented -> 300px, replace Mandatory/Optional radios with Toggle ("Mandatory ×2"/"Optional ×1"), 150px.
   (A fix script was prepared but blocked by the limit.)

## Remaining
- 04 Recruitment rows 2–3: Candidates table + grid + profile; Applications Kanban (5 columns, drag state, details panel, history, comments); Interviews calendar, schedule modal, feedback.
- 05 Skills & Matching: Skills catalog (+create/edit modal, categories, levels), Candidate Matching (select mission/offer, requirements, compare), Matching Results (ranking, breakdown, why-score, optional AI explanation panel).
- 06 Clients & Projects: Clients directory/table, client profile, add/edit form; Missions dashboard/table/cards, create/edit form, mission details.
- 07 Staffing: Consultants directory/profile; Assignments (+assign modal, overlap/unavailable/incompatible validation); Availability Matrix.
- 08 Reviews: dashboard, list, add review form, details.
- 09 Reports & Analytics (6 report areas, filters, date range, export). 10 Settings (account/profile/company/notifications/security/theme) + User Profile.
- Dark theme variants (Dashboard, Kanban, Matching Results). Responsive page (1280/768/390). Prototype reactions (setReactionsAsync) + flow starts. Final consistency review.
