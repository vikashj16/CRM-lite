# StyleDesk (B2B Studio)

A zero-build, browser-only CRM for a fast-fashion wholesale team: capture leads, convert them to deals, move deals through a Kanban pipeline, and track buyer follow-ups. Vanilla JavaScript and Bootstrap 5, with all data kept in `localStorage`. There is no backend and no build step.

## Features

| Area | What it does |
| :--- | :--- |
| **Dashboard** | Five KPI cards (₹ formatted with Indian digit grouping), pipeline stage distribution, leads-by-status with a *Funnel Breakdown* toggle (count / %), click-through to a filtered Leads view, category and rep performance tables |
| **Leads** | Search, status chips with live counts, owner filter, detail drawer (change status, edit notes), Add / Edit / Delete, *Convert to Deal* for qualified leads |
| **Pipeline** | Five-column Kanban (Prospecting, Proposal, Negotiation, Won, Lost) with per-stage totals, stage moves by drag or the stage menu, *Reopen* for closed deals |
| **Tasks & Follow-ups** | Priority tags (High / Medium / Low), due dates with overdue highlighting, linked lead or deal, complete checkbox, create form |
| **Roles** | Sales Rep, Account Manager and Customer Success see and can do different things; every check goes through one function, `CRM.can()` |
| **Themes** | Studio White (default), Slate Dark, Soft Ivory, plus four fashion-brand presets (Snitch, Bewakoof, The Souled Store, H&M) |
| **Persistence** | State is saved to `localStorage` on every change, so it survives a reload. **Reset Demo Data** in the user menu restores the seed data |

Quality work in the polish pass: tables scroll horizontally inside their own container on narrow screens (no page-level overflow at 390 px, 820 px or 1280 px), empty states on every list, a short fade on route change and on filter results (disabled when the OS asks for reduced motion), a skip-to-content link, visible keyboard focus rings, and text contrast checked against WCAG AA (4.5:1) in all seven themes.

## Demo users

Switch users from the top-right pill.

| User | Role | Access |
| :--- | :--- | :--- |
| Meera Kapoor | Account Manager | Everything: all records, delete, reopen closed deals, reset and export data |
| Priya Sharma | Sales Rep | Own leads, deals and tasks only |
| Arjun Verma | Sales Rep | Own leads, deals and tasks only |
| Kavya Nair | Customer Success | All records, strictly read-only |

## Architecture

Everything hangs off one global, `window.CRM`. Each file is an IIFE that attaches a module to it, and the scripts load as plain deferred `<script>` tags in dependency order, so there is no bundler.

```
seed.js         formatCurrency (en-IN), formatDate, escapeHTML, sample data
storage.js      localStorage wrapper (versioned key, corrupt-data fallback)
permissions.js  CRM.can(user, action, record), the single permission authority
validators.js   lead / deal / task validation
store.js        central state + subscribe/notify, all create/update/move/complete actions
dashboard.js    pure calculation helpers (KPIs, stage totals, rep and category tables)
shell.js        top bar: brand, tabs, theme dropdown, user pill
app.js          hash router, modals, event delegation, toasts, theme/user switching
views/*.js      one render(container) function per screen
```

**Data flow:** a user action calls a `CRM.store` method, which validates, updates state, saves it, then notifies subscribers. `app.js` re-renders the active view from the new state. Views never write to `localStorage` themselves.

**Routing:** hash-based (`#dashboard`, `#leads`, `#pipeline`, `#tasks`), so the browser back button works and no server rewrite rules are needed.

**Theming:** a `data-crm-theme` attribute on `<html>` switches a set of CSS custom properties (`--sd-*`) defined in `css/styles.css`. Bootstrap's colour utilities (`.text-secondary`, `.text-dark`, `.bg-light` and so on) are mapped onto those tokens, so every theme controls its own contrast in one place.

## Folder structure

```
styledesk/
├── index.html        landing page
├── app.html          CRM app shell (modals, drawer, script loading order)
├── tests.html        in-browser test runner (48 tests)
├── css/
│   ├── styles.css    tokens, themes, components, accessibility, motion
│   └── landing.css   landing page styles
└── js/
    ├── seed.js  storage.js  permissions.js  validators.js
    ├── store.js  dashboard.js  shell.js  app.js  tests.js
    └── views/
        ├── dashboard.js  leads.js  pipeline.js  tasks.js
```

## Run locally

Bootstrap and Bootstrap Icons load from the jsDelivr CDN, so you need an internet connection the first time.

**Simplest:** double-click `index.html` for the landing page, then select **Launch App**.

**Recommended:** serve the folder, which avoids `file://` quirks in some browsers:

```bash
cd styledesk
python3 -m http.server 8000     # then open http://localhost:8000
# or
npx serve .
```

**Tests:** open `tests.html` (or `/tests.html` on the server). It runs 48 checks covering permissions, validators, stage rules, dashboard maths, seed integrity and XSS escaping, and shows a pass/fail summary.

**Start over:** use *Reset Demo Data* in the user menu, or clear the site's `localStorage` entry `stylesdesk.v1`.

## Known limits

- Data lives in one browser profile; there is no sync between devices or users, and "users" are a simulation, not authentication.
- Roles are enforced in the UI and store only, which is fine for a demo but not a security boundary.
- Fonts and icons come from CDNs, so the app is not fully offline-capable without vendoring them.
