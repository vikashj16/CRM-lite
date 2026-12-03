/**
 * StyleDesk CRM - Dashboard View
 * Pure rendering for Admin/Customer Success and Salesperson dashboards.
 * Human-crafted fashion studio metrics, tabular numerals and rep performance breakdown.
 */
window.CRM = window.CRM || {};
window.CRM.views = window.CRM.views || {};

(function (CRM) {
  'use strict';

  // Categories shown in the Apparel Category table, in display order.
  const SHOWN_CATEGORIES = ['T-shirts', 'Shirts', 'Jeans', 'Joggers', 'Hoodies', 'Accessories'];

  const AVATAR_COLORS = ['avatar-indigo', 'avatar-teal', 'avatar-rose', 'avatar-amber', 'avatar-purple', 'avatar-slate'];

  function getAvatarClass(name) {
    if (!name) return 'avatar-slate';
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const idx = Math.abs(hash) % AVATAR_COLORS.length;
    return AVATAR_COLORS[idx];
  }

  function getInitials(name) {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function kpiCard(label, value, hint, tone, extra) {
    return `
        <article class="card kpi-card ${extra || ''}">
          <div class="card-body p-3">
            <span class="kpi-label">${label}</span>
            <div class="h3 mt-2 mb-1 kpi-value tabular-nums ${tone || ''}">${value}</div>
            <small class="text-secondary micro-text">${hint}</small>
          </div>
        </article>`;
  }

  // Funnel Breakdown toggle: swaps the lead counts for their share of total.
  function bindFunnelToggle(container) {
    const btn = container.querySelector('#funnelToggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('active', on);
      container.querySelectorAll('.lead-status-row').forEach((row) => {
        const count = row.querySelector('.lead-count');
        const pct = row.querySelector('.lead-pct');
        if (!count || !pct) return;
        count.hidden = on;
        pct.hidden = !on;
      });
    });
    // Click a status to open Leads filtered to it.
    container.querySelectorAll('.lead-status-row').forEach((row) => {
      row.addEventListener('click', () => {
        CRM.pendingLeadStatusFilter = row.getAttribute('data-lead-status');
        window.location.hash = 'leads';
      });
    });
  }

  function renderAdminDashboard(container, currentUser, deals, leads, tasks, users, today) {
    const openPipeline = CRM.dashboard.calcOpenPipelineValue(deals);
    const wonThisMonth = CRM.dashboard.calcWonThisMonth(deals, today);
    const winRate = CRM.dashboard.calcWinRate(deals);
    const stageBreakdown = CRM.dashboard.calcDealsByStage(deals);
    const leadBreakdown = CRM.dashboard.calcLeadsByStatus(leads);
    const categoryRev = CRM.dashboard.calcRevenueByCategory(deals);
    const repSummary = CRM.dashboard.calcRepSummary(users, deals, leads);

    const isReadOnly = currentUser.role === 'Customer Success';

    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 class="h4 fw-bold mb-1">Performance Overview</h1>
          <p class="text-secondary small mb-0">Production drops, B2B wholesale pipelines & revenue metrics</p>
        </div>
        <div>
          ${
            isReadOnly
              ? '<span class="badge role-pill role-pill-muted px-3 py-2"><i class="bi bi-eye me-1"></i> Read-Only (Customer Success)</span>'
              : `<span class="badge role-pill px-3 py-2"><i class="bi bi-shield-check me-1"></i> ${CRM.escapeHTML(currentUser.role)}</span>`
          }
        </div>
      </div>

      <!-- Top KPI Row -->
      <section class="kpi-row mb-4" aria-label="Key performance indicators">
        ${kpiCard('Total Leads', leads.length, 'Across channels')}
        ${kpiCard('Open Deals', deals.filter(d => d.stage !== 'Won' && d.stage !== 'Lost').length, 'In negotiation')}
        ${kpiCard('Open Pipeline Value', CRM.formatCurrency(openPipeline), 'Total active orders', 'text-primary', 'kpi-currency')}
        ${kpiCard('Won This Month', CRM.formatCurrency(wonThisMonth), 'Booked in ' + CRM.formatDate(today).split(' ').slice(1).join(' '), 'text-success', 'kpi-currency')}
        ${kpiCard('Win Rate', winRate, 'Closed drops ratio')}
      </section>

      <!-- Stage Distribution & Lead Statuses Row -->
      <div class="row g-3 mb-4">
        <!-- Stage Bars -->
        <div class="col-lg-7">
          <div class="card h-100 shadow-sm border-0">
            <div class="card-header bg-transparent border-bottom d-flex justify-content-between align-items-center py-3">
              <h2 class="h6 fw-bold mb-0">Pipeline Stage Distribution</h2>
              <span class="badge bg-light text-secondary border tabular-nums">${deals.length} total deals</span>
            </div>
            <div class="card-body p-3">
              <div class="d-flex flex-column gap-3">
                ${stageBreakdown
                  .map((s) => {
                    const stageColorClass =
                      s.stage === 'Won'
                        ? 'bg-success'
                        : s.stage === 'Lost'
                        ? 'bg-danger'
                        : s.stage === 'Negotiation'
                        ? 'bg-warning'
                        : s.stage === 'Proposal'
                        ? 'bg-info'
                        : 'bg-primary';

                    return `
                      <div>
                        <div class="d-flex justify-content-between align-items-center mb-1 small">
                          <span class="fw-semibold text-dark">${CRM.escapeHTML(s.stage)} <span class="text-secondary fw-normal">(${s.count})</span></span>
                          <span class="fw-bold tabular-nums">${CRM.formatCurrency(s.totalValue)} <span class="text-secondary fw-normal">(${s.pct}%)</span></span>
                        </div>
                        <div class="progress" style="height: 6px; border-radius: 999px;">
                          <div
                            class="progress-bar ${stageColorClass}"
                            role="progressbar"
                            style="width: ${s.pct}%; border-radius: 999px;"
                            aria-valuenow="${s.pct}"
                            aria-valuemin="0"
                            aria-valuemax="100"
                            aria-label="${s.stage} deal progress">
                          </div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- Leads By Status -->
        <div class="col-lg-5">
          <div class="card h-100 shadow-sm border-0">
            <div class="card-header bg-transparent border-bottom d-flex justify-content-between align-items-center py-3">
              <h2 class="h6 fw-bold mb-0">Leads by Status</h2>
              <button type="button" class="btn btn-sm btn-outline-secondary funnel-toggle" id="funnelToggle" aria-pressed="false" title="Show share of leads per status">Funnel Breakdown</button>
            </div>
            <div class="card-body p-3">
              <div class="list-group list-group-flush">
                ${leadBreakdown
                  .map((l) => {
                    const badgeClass =
                      l.status === 'Qualified'
                        ? 'badge-qualified'
                        : l.status === 'Converted'
                        ? 'badge-converted'
                        : l.status === 'Contacted'
                        ? 'badge-contacted'
                        : l.status === 'Unqualified'
                        ? 'badge-unqualified'
                        : 'badge-new';

                    return `
                      <button type="button" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center px-0 py-2 border-bottom lead-status-row"
                              data-lead-status="${CRM.escapeHTML(l.status)}"
                              title="View ${l.count} ${CRM.escapeHTML(l.status)} lead(s) in Leads">
                        <span class="d-flex align-items-center gap-2">
                          <span class="status-badge ${badgeClass}"><span class="status-dot"></span>${CRM.escapeHTML(l.status)}</span>
                        </span>
                        <span class="text-end small">
                          <span class="fw-bold tabular-nums lead-count">${l.count} leads</span>
                          <span class="text-secondary ms-1 tabular-nums lead-pct" hidden>(${l.pct}%)</span>
                        </span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Category Revenue & Per-Rep Table Row -->
      <div class="row g-3 mb-4">
        <!-- Revenue by Product Category -->
        <div class="col-lg-6">
          <div class="card h-100 shadow-sm border-0">
            <div class="card-header bg-transparent border-bottom py-3">
              <h2 class="h6 fw-bold mb-0">Volume & Revenue by Apparel Category</h2>
            </div>
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th scope="col">Category</th>
                      <th scope="col" class="text-center">Deals</th>
                      <th scope="col" class="text-end">Won Revenue</th>
                      <th scope="col" class="text-end">Open Pipeline</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${categoryRev
                      .filter((c) => SHOWN_CATEGORIES.includes(c.category))
                      .map(
                        (c) => `
                      <tr>
                        <td class="fw-semibold">${CRM.escapeHTML(c.category)}</td>
                        <td class="text-center"><span class="badge bg-light text-secondary border tabular-nums">${c.dealCount}</span></td>
                        <td class="text-end text-success fw-bold tabular-nums">${CRM.formatCurrency(c.wonValue)}</td>
                        <td class="text-end text-primary fw-medium tabular-nums">${CRM.formatCurrency(c.openValue)}</td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <!-- Per-Rep Performance Summary -->
        <div class="col-lg-6">
          <div class="card h-100 shadow-sm border-0">
            <div class="card-header bg-transparent border-bottom py-3">
              <h2 class="h6 fw-bold mb-0">Sales Rep Performance Overview</h2>
            </div>
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th scope="col">Representative</th>
                      <th scope="col" class="text-center">Leads</th>
                      <th scope="col" class="text-center">Open Deals</th>
                      <th scope="col" class="text-end">Open Pipeline</th>
                      <th scope="col" class="text-end">Won Rev (Win %)</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${repSummary
                      .map((r) => {
                        const avatarClass = getAvatarClass(r.user.name);
                        const initials = getInitials(r.user.name);

                        return `
                      <tr>
                        <td>
                          <div class="d-flex align-items-center gap-2">
                            <span class="rep-avatar ${avatarClass}">${initials}</span>
                            <div>
                              <div class="fw-semibold text-dark">${CRM.escapeHTML(r.user.name)}</div>
                              <div class="micro-text">${CRM.escapeHTML(r.user.email)}</div>
                            </div>
                          </div>
                        </td>
                        <td class="text-center tabular-nums">${r.leadCount}</td>
                        <td class="text-center"><span class="badge bg-light text-secondary border tabular-nums">${r.openDealsCount}</span></td>
                        <td class="text-end text-primary fw-semibold tabular-nums">${CRM.formatCurrency(r.openValue)}</td>
                        <td class="text-end">
                          <div class="text-success fw-bold tabular-nums">${CRM.formatCurrency(r.wonValue)}</div>
                          <div class="micro-text tabular-nums">${r.winRate}</div>
                        </td>
                      </tr>
                    `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSalespersonDashboard(container, currentUser, deals, leads, tasks, today) {
    const taskBreakdown = CRM.dashboard.calcSalespersonTasks(tasks, today, currentUser.id);
    const clientPriorities = CRM.dashboard.calcSalespersonClientPriority(deals, leads, currentUser.id);

    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 class="h4 fw-bold mb-1">Sales Workspace &bull; ${CRM.escapeHTML(currentUser.name)}</h1>
          <p class="text-secondary small mb-0">Today's scheduled follow-ups, pending swatch dispatches & client priorities</p>
        </div>
        <div>
          <span class="badge bg-light text-dark border px-3 py-2">
            <i class="bi bi-person-badge me-1"></i> Sales Rep
          </span>
        </div>
      </div>

      <!-- Task Activity Summary -->
      <div class="row g-3 mb-4">
        <div class="col-md-3 col-6">
          <div class="card h-100 kpi-card">
            <div class="card-body p-3">
              <span class="kpi-label text-danger">Overdue Tasks</span>
              <div class="h3 mt-2 mb-1 text-danger tabular-nums">${taskBreakdown.overdue.length}</div>
              <small class="text-secondary micro-text">Requires immediate action</small>
            </div>
          </div>
        </div>

        <div class="col-md-3 col-6">
          <div class="card h-100 kpi-card">
            <div class="card-body p-3">
              <span class="kpi-label text-warning">Due Today</span>
              <div class="h3 mt-2 mb-1 text-warning tabular-nums">${taskBreakdown.dueToday.length}</div>
              <small class="text-secondary micro-text">Scheduled for today</small>
            </div>
          </div>
        </div>

        <div class="col-md-3 col-6">
          <div class="card h-100 kpi-card">
            <div class="card-body p-3">
              <span class="kpi-label">Upcoming</span>
              <div class="h3 mt-2 mb-1 tabular-nums">${taskBreakdown.upcoming.length}</div>
              <small class="text-secondary micro-text">Later this week</small>
            </div>
          </div>
        </div>

        <div class="col-md-3 col-6">
          <div class="card h-100 kpi-card">
            <div class="card-body p-3">
              <span class="kpi-label text-success">Completed</span>
              <div class="h3 mt-2 mb-1 text-success tabular-nums">${taskBreakdown.done.length}</div>
              <small class="text-secondary micro-text">Done this cycle</small>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3">
        <!-- Work Allotted (Tasks) -->
        <div class="col-lg-6">
          <div class="card h-100 shadow-sm border-0">
            <div class="card-header bg-transparent border-bottom d-flex justify-content-between align-items-center py-3">
              <h2 class="h6 fw-bold mb-0">Follow-up Queue</h2>
              <a href="#tasks" class="btn btn-outline-secondary btn-sm">View All Tasks</a>
            </div>
            <div class="card-body p-3">
              ${
                taskBreakdown.overdue.length === 0 &&
                taskBreakdown.dueToday.length === 0 &&
                taskBreakdown.upcoming.length === 0
                  ? '<p class="text-secondary text-center py-4 mb-0 small">No open follow-up tasks currently assigned.</p>'
                  : `
                <div class="list-group list-group-flush">
                  ${[...taskBreakdown.overdue, ...taskBreakdown.dueToday, ...taskBreakdown.upcoming]
                    .map((t) => {
                      const isOverdue = t.status === 'Open' && t.dueDate < today;
                      const isToday = t.status === 'Open' && t.dueDate === today;

                      return `
                        <div class="list-group-item px-0 py-3 border-bottom">
                          <div class="d-flex justify-content-between align-items-start gap-2">
                            <div>
                              <div class="fw-semibold text-dark text-break small">${CRM.escapeHTML(t.title)}</div>
                              <div class="text-secondary micro-text mt-1 d-flex align-items-center flex-wrap gap-1">
                                <span class="badge bg-light text-secondary border">${CRM.escapeHTML(t.type)}</span>
                                <span>Due: ${CRM.formatDate(t.dueDate)}</span>
                                ${
                                  isOverdue
                                    ? '<span class="badge badge-overdue ms-1">⚠️ Overdue</span>'
                                    : isToday
                                    ? '<span class="badge bg-warning-subtle text-warning border border-warning ms-1">Today</span>'
                                    : ''
                                }
                              </div>
                            </div>
                            <div>
                              <button
                                type="button"
                                class="btn btn-sm btn-subtle-success btn-complete-task"
                                data-task-id="${t.id}"
                                aria-label="Mark task done: ${CRM.escapeHTML(t.title)}">
                                <i class="bi bi-check2"></i> Done
                              </button>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              `
              }
            </div>
          </div>
        </div>

        <!-- Client Priority (Deals & Leads) -->
        <div class="col-lg-6">
          <div class="card h-100 shadow-sm border-0">
            <div class="card-header bg-transparent border-bottom d-flex justify-content-between align-items-center py-3">
              <h2 class="h6 fw-bold mb-0">Client Priority Queue</h2>
              <span class="badge bg-light text-secondary border">Priority &bull; Target Date</span>
            </div>
            <div class="card-body p-3">
              ${
                clientPriorities.length === 0
                  ? '<p class="text-secondary text-center py-4 mb-0 small">No active priority clients allotted to you.</p>'
                  : `
                <div class="list-group list-group-flush">
                  ${clientPriorities
                    .map((item) => {
                      const priorityBadgeClass =
                        item.priority === 'High'
                          ? 'badge-priority-high'
                          : item.priority === 'Medium'
                          ? 'badge-priority-medium'
                          : 'badge-priority-low';

                      const isDeal = item.type === 'deal';

                      return `
                        <div class="list-group-item px-0 py-3 border-bottom">
                          <div class="d-flex justify-content-between align-items-start gap-2">
                            <div>
                              <div class="d-flex align-items-center gap-2 flex-wrap">
                                <span class="badge ${isDeal ? 'bg-dark text-white' : 'bg-light text-dark border'}">
                                  ${isDeal ? 'DEAL' : 'LEAD'}
                                </span>
                                <span class="fw-bold small text-dark">${CRM.escapeHTML(item.company)}</span>
                                <span class="badge ${priorityBadgeClass}">${item.priority}</span>
                              </div>
                              <div class="text-secondary small mt-1">${CRM.escapeHTML(item.title)}</div>
                              <div class="text-secondary micro-text mt-1">
                                Stage: <span class="fw-semibold text-dark">${CRM.escapeHTML(item.stageOrStatus)}</span>
                                &bull; Target: ${CRM.formatDate(item.targetDate)}
                              </div>
                            </div>
                            <div class="text-end">
                              ${
                                item.value
                                  ? `<div class="fw-bold text-success small tabular-nums">${CRM.formatCurrency(item.value)}</div>`
                                  : '<div class="micro-text text-secondary">Lead Phase</div>'
                              }
                              <a href="${isDeal ? '#pipeline' : '#leads'}" class="btn btn-outline-secondary btn-sm mt-2">
                                Open
                              </a>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              `
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  CRM.views.dashboard = {
    render: function (container) {
      if (!container) return;

      const currentUser = CRM.store.getCurrentUser();
      const deals = CRM.store.getDeals();
      const leads = CRM.store.getLeads();
      const tasks = CRM.store.getTasks();
      const users = CRM.store.getUsers();
      const today = CRM.getTodayStr();

      if (currentUser.role === 'Sales Rep') {
        renderSalespersonDashboard(container, currentUser, deals, leads, tasks, today);
      } else {
        renderAdminDashboard(container, currentUser, deals, leads, tasks, users, today);
        bindFunnelToggle(container);
      }
    }
  };
})(window.CRM);

