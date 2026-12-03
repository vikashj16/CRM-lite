/**
 * StyleDesk CRM - Shared Application Shell
 * Renders the persistent top bar (brand, primary navigation, theme selector,
 * user profile pill) into #appShell. The shell is rendered once and never
 * torn down by view changes; views only render into #viewContainer.
 *
 * app.js keeps wiring behaviour via the same hooks:
 *   [data-route] links, .theme-option buttons, #currentThemeLabel,
 *   #navbarBrandSubtitle and #userSwitcherContainer (user pill + switcher).
 */
window.CRM = window.CRM || {};

(function (CRM) {
  'use strict';

  const ROUTES = [
    { route: 'dashboard', label: 'Dashboard', icon: 'bi-grid-1x2' },
    { route: 'leads', label: 'Leads', icon: 'bi-people' },
    { route: 'pipeline', label: 'Pipeline Board', icon: 'bi-kanban' },
    { route: 'tasks', label: 'Tasks & Follow-ups', icon: 'bi-check2-square' }
  ];

  const THEME_GROUPS = [
    {
      header: 'Brand Style Presets',
      themes: [
        { key: 'default', label: 'Studio White (Clean Minimalist)', bg: '#18181b', border: '#71717a' },
        { key: 'slatedark', label: 'Slate Dark', bg: '#0f172a', border: '#38bdf8' },
        { key: 'softivory', label: 'Soft Ivory', bg: '#fdfbf7', border: '#e7e2d7' }
      ]
    },
    {
      header: 'Fashion Brand Collab Presets',
      themes: [
        { key: 'snitch', label: 'Snitch-style (Black + Neon)', bg: '#00f59b', border: '#000' },
        { key: 'bewakoof', label: 'Bewakoof-style (Yellow + Charcoal)', bg: '#facc15', border: '#ca8a04' },
        { key: 'souledstore', label: 'Souled Store-style (Crimson + White)', bg: '#e11d48', border: '#be123c' },
        { key: 'hm', label: 'H&M-style (High-Street Red + White)', bg: '#e50010', border: '#c4000e' }
      ]
    }
  ];

  const DEFAULT_THEME_LABEL = 'Studio White (Clean Minimalist)';

  function esc(s) {
    return typeof CRM.escapeHTML === 'function' ? CRM.escapeHTML(s) : String(s);
  }

  function navItems(activeRoute) {
    return ROUTES.map((r) => {
      const active = r.route === activeRoute;
      return `
        <li class="nav-item">
          <a class="nav-link${active ? ' active' : ''}" ${active ? 'aria-current="page"' : ''}
             href="#${r.route}" data-route="${r.route}">
            <i class="bi ${r.icon} me-1"></i> ${esc(r.label)}
          </a>
        </li>`;
    }).join('');
  }

  function themeMenu() {
    return THEME_GROUPS.map((g, i) => `
      ${i > 0 ? '<li><hr class="dropdown-divider"></li>' : ''}
      <li><h6 class="dropdown-header">${esc(g.header)}</h6></li>
      ${g.themes.map((t) => `
        <li>
          <button type="button" class="dropdown-item theme-option" data-theme="${t.key}">
            <span class="theme-color-dot" style="background-color: ${t.bg}; border: 1px solid ${t.border};"></span>${esc(t.label)}
          </button>
        </li>`).join('')}
    `).join('');
  }

  // Placeholder pill shown until app.js renders the live user switcher.
  function defaultUserPill() {
    return `
      <div class="dropdown">
        <button class="btn btn-outline-secondary dropdown-toggle d-flex align-items-center gap-2 user-switcher-btn user-profile-pill"
                type="button" id="userMenuButton" data-bs-toggle="dropdown" aria-expanded="false"
                aria-label="User profile: Meera Kapoor (Account Manager)">
          <span class="user-avatar-badge">MK</span>
          <span class="fw-semibold">Meera Kapoor</span>
          <span class="badge bg-warning-subtle text-warning border border-warning">Account Manager</span>
        </button>
      </div>`;
  }

  function currentRoute() {
    const h = (window.location.hash || '').replace('#', '');
    return ROUTES.some((r) => r.route === h) ? h : 'dashboard';
  }

  function markup(activeRoute) {
    return `
      <nav class="navbar navbar-expand-lg border-bottom sticky-top shadow-sm" aria-label="Main Navigation">
        <div class="container-fluid px-3 px-lg-4">
          <a class="navbar-brand d-flex align-items-center gap-2" href="#dashboard" data-route="dashboard">
            <span class="brand-logo-mark">SD</span>
            <span class="brand-title">StyleDesk</span>
            <span class="navbar-brand-badge" id="navbarBrandSubtitle">B2B STUDIO</span>
          </a>

          <button class="navbar-toggler" type="button" data-bs-toggle="collapse"
                  data-bs-target="#navbarMainCollapse" aria-controls="navbarMainCollapse"
                  aria-expanded="false" aria-label="Toggle navigation menu">
            <span class="navbar-toggler-icon"></span>
          </button>

          <div class="collapse navbar-collapse" id="navbarMainCollapse">
            <ul class="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-3">${navItems(activeRoute)}</ul>

            <div class="d-flex align-items-center flex-wrap gap-2 pt-2 pt-lg-0">
              <a href="index.html" class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                 title="View StyleDesk B2B Landing Page">
                <i class="bi bi-box-arrow-up-left"></i>
                <span class="d-none d-sm-inline">Overview</span>
              </a>

              <div class="dropdown">
                <button class="btn btn-sm btn-outline-secondary dropdown-toggle d-flex align-items-center gap-1 theme-switcher-btn"
                        type="button" id="brandThemeDropdown" data-bs-toggle="dropdown" aria-expanded="false">
                  <i class="bi bi-palette"></i>
                  <span id="currentThemeLabel">${esc(DEFAULT_THEME_LABEL)}</span>
                </button>
                <ul class="dropdown-menu dropdown-menu-end shadow-sm" aria-labelledby="brandThemeDropdown">
                  ${themeMenu()}
                </ul>
              </div>

              <div id="userSwitcherContainer">${defaultUserPill()}</div>
            </div>
          </div>
        </div>
      </nav>`;
  }

  CRM.shell = {
    ROUTES: ROUTES.map((r) => r.route),

    /** Render the shell once into #appShell (idempotent). */
    mount: function () {
      const host = document.getElementById('appShell');
      if (!host || host.getAttribute('data-mounted') === 'true') return;
      host.innerHTML = markup(currentRoute());
      host.setAttribute('data-mounted', 'true');
    },

    /** Update the active tab without re-rendering the shell. */
    setActive: function (route) {
      document.querySelectorAll('#appShell .nav-link[data-route]').forEach((link) => {
        const on = link.getAttribute('data-route') === route;
        link.classList.toggle('active', on);
        if (on) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    }
  };

  // Deferred scripts run after parsing, so the mount point exists and the
  // shell is in the DOM before app.js initialises on DOMContentLoaded.
  CRM.shell.mount();
})(window.CRM);
