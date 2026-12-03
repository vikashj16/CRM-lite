/**
 * StyleDesk CRM - Leads View
 * Human-crafted editorial fashion aesthetic for B2B brand partnerships & inquiries.
 * Features instant filter chips, contact avatar chips, tabular metrics, and refined action triggers.
 */
window.CRM = window.CRM || {};
window.CRM.views = window.CRM.views || {};

(function (CRM) {
  'use strict';

  // Local view filters state
  const viewState = {
    search: '',
    statusFilter: 'ALL',
    typeFilter: 'ALL',
    ownerFilter: 'ALL',
    sortBy: 'created_desc'
  };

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

  function getFilteredLeads(leads) {
    let result = [...leads];

    // Search query
    if (viewState.search.trim()) {
      const q = viewState.search.trim().toLowerCase();
      result = result.filter((l) => {
        const name = (l.name || '').toLowerCase();
        const company = (l.company || '').toLowerCase();
        const email = (l.email || '').toLowerCase();
        return name.includes(q) || company.includes(q) || email.includes(q);
      });
    }

    // Status filter
    if (viewState.statusFilter !== 'ALL') {
      result = result.filter((l) => l.status === viewState.statusFilter);
    }

    // Assigned rep filter
    if (viewState.ownerFilter !== 'ALL') {
      result = result.filter((l) => l.ownerId === viewState.ownerFilter);
    }

    // Type filter
    if (viewState.typeFilter !== 'ALL') {
      result = result.filter((l) => l.leadType === viewState.typeFilter);
    }

    // Sorting
    result.sort((a, b) => {
      switch (viewState.sortBy) {
        case 'name_asc':
          return (a.name || '').localeCompare(b.name || '');
        case 'name_desc':
          return (b.name || '').localeCompare(a.name || '');
        case 'created_asc':
          return (a.createdAt || '').localeCompare(b.createdAt || '');
        case 'created_desc':
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        case 'owner':
          return (a.ownerId || '').localeCompare(b.ownerId || '');
        default:
          return 0;
      }
    });

    return result;
  }

  function getStatusBadge(status) {
    const badgeClass =
      status === 'Qualified'
        ? 'badge-qualified'
        : status === 'Converted'
        ? 'badge-converted'
        : status === 'Contacted'
        ? 'badge-contacted'
        : status === 'Unqualified'
        ? 'badge-unqualified'
        : 'badge-new';

    return `<span class="status-badge ${badgeClass}"><span class="status-dot"></span>${CRM.escapeHTML(status)}</span>`;
  }

  // ---------------------------------------------------------------------------
  // Lead detail drawer (slide-over): inspect a lead, update status and notes.
  // ---------------------------------------------------------------------------
  const DRAWER_STATUSES = ['New', 'Contacted', 'Qualified', 'Unqualified', 'Converted'];

  function openLeadDrawer(leadId) {
    const lead = CRM.store.getLead(leadId);
    const drawerEl = document.getElementById('leadDrawer');
    if (!lead || !drawerEl || typeof bootstrap === 'undefined') return;

    const user = CRM.store.getCurrentUser();
    const canEdit = CRM.can(user, 'edit_lead', lead);
    const canChangeStatus = CRM.can(user, 'change_lead_status', lead);
    const owner = CRM.store.getUser(lead.ownerId);
    const esc = CRM.escapeHTML;

    // Conversion to a deal goes through the Convert flow, so the drawer does not offer it.
    const statusOptions = DRAWER_STATUSES.filter((st) => st !== 'Converted' || lead.status === 'Converted');

    document.getElementById('leadDrawerTitle').textContent = lead.name;
    document.getElementById('leadDrawerBody').innerHTML = `
      <div class="d-flex align-items-center gap-2 mb-3">
        <span class="contact-avatar ${getAvatarClass(lead.name)}">${getInitials(lead.name)}</span>
        <div>
          <div class="fw-semibold text-primary">${esc(lead.company)}</div>
          <div class="small text-secondary">${getStatusBadge(lead.status)}</div>
        </div>
      </div>

      <dl class="row small mb-4">
        <dt class="col-5 text-secondary">Partnership</dt><dd class="col-7">${esc(lead.leadType)}</dd>
        <dt class="col-5 text-secondary">Interest</dt><dd class="col-7">${esc(lead.productInterest || 'General')}</dd>
        <dt class="col-5 text-secondary">Est. volume</dt><dd class="col-7 tabular-nums">${lead.estimatedQty ? Number(lead.estimatedQty).toLocaleString('en-IN') + ' pcs' : '—'}</dd>
        <dt class="col-5 text-secondary">Email</dt><dd class="col-7 text-break">${lead.email ? esc(lead.email) : '—'}</dd>
        <dt class="col-5 text-secondary">Phone</dt><dd class="col-7">${lead.phone ? esc(lead.phone) : '—'}</dd>
        <dt class="col-5 text-secondary">Owner</dt><dd class="col-7">${owner ? esc(owner.name) : esc(lead.ownerId)}</dd>
      </dl>

      <form id="leadDrawerForm" novalidate>
        <div class="mb-3">
          <label for="leadDrawerStatus" class="form-label small fw-semibold">Status</label>
          <select id="leadDrawerStatus" class="form-select form-select-sm" ${canChangeStatus ? '' : 'disabled'}>
            ${statusOptions
              .map((st) => `<option value="${st}" ${st === lead.status ? 'selected' : ''}>${st}</option>`)
              .join('')}
          </select>
        </div>
        <div class="mb-3">
          <label for="leadDrawerNotes" class="form-label small fw-semibold">Notes</label>
          <textarea id="leadDrawerNotes" class="form-control form-control-sm" rows="5" maxlength="1000"
                    placeholder="Call summary, next step, what the buyer asked for…" ${canEdit ? '' : 'disabled'}>${esc(lead.notes || '')}</textarea>
          <div class="form-text">Visible to everyone who can open this lead.</div>
        </div>
        ${canEdit || canChangeStatus ? '' : '<p class="small text-secondary mb-3">You can view this lead but not change it.</p>'}
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-sm btn-outline-secondary" data-bs-dismiss="offcanvas">Close</button>
          ${canEdit || canChangeStatus ? '<button type="submit" class="btn btn-sm btn-primary" id="leadDrawerSave">Save changes</button>' : ''}
        </div>
      </form>`;

    const form = document.getElementById('leadDrawerForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const updates = {};
      if (canChangeStatus) updates.status = document.getElementById('leadDrawerStatus').value;
      if (canEdit) updates.notes = document.getElementById('leadDrawerNotes').value.trim();

      const result = CRM.store.updateLead(lead.id, updates);
      if (!result.ok) {
        if (CRM.app && CRM.app.showToast) CRM.app.showToast(result.error || 'Could not save this lead.', 'danger');
        return;
      }
      if (CRM.app && CRM.app.showToast) CRM.app.showToast(`Saved ${lead.name}.`, 'success');
      bootstrap.Offcanvas.getOrCreateInstance(drawerEl).hide();
    });

    bootstrap.Offcanvas.getOrCreateInstance(drawerEl).show();
  }

  CRM.views.leads = {
    render: function (container) {
      if (!container) return;

      // Arrived from a dashboard status click: apply that status filter once.
      if (CRM.pendingLeadStatusFilter) {
        viewState.statusFilter = CRM.pendingLeadStatusFilter;
        CRM.pendingLeadStatusFilter = null;
      }

      const currentUser = CRM.store.getCurrentUser();
      if (currentUser.role === 'Sales Rep') viewState.ownerFilter = 'ALL';
      const allVisibleLeads = CRM.store.getLeads();
      const filteredLeads = getFilteredLeads(allVisibleLeads);
      const canCreateLead = CRM.can(currentUser, 'create_lead');

      const isFiltered =
        viewState.search.trim() !== '' ||
        viewState.statusFilter !== 'ALL' ||
        viewState.typeFilter !== 'ALL';

      // Status counts for quick filter chips
      const countAll = allVisibleLeads.length;
      const countNew = allVisibleLeads.filter((l) => l.status === 'New').length;
      const countContacted = allVisibleLeads.filter((l) => l.status === 'Contacted').length;
      const countQualified = allVisibleLeads.filter((l) => l.status === 'Qualified').length;
      const countConverted = allVisibleLeads.filter((l) => l.status === 'Converted').length;
      const countUnqualified = allVisibleLeads.filter((l) => l.status === 'Unqualified').length;

      container.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 class="h4 fw-bold mb-1">Leads & Brand Inquiries</h1>
            <p class="text-secondary small mb-0">Incoming partnership proposals, college fest sponsorships & wholesale distribution leads</p>
          </div>
          <div>
            ${
              canCreateLead
                ? `<button type="button" class="btn btn-primary" id="btnOpenNewLeadModal">
                    <i class="bi bi-plus-lg me-1"></i> Add Lead
                  </button>`
                : '<span class="badge bg-light text-secondary border px-3 py-2"><i class="bi bi-eye me-1"></i> Read-Only</span>'
            }
          </div>
        </div>

        <!-- Quick Status Filter Chips (Human-Designed Fast Navigation) -->
        <div class="mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div class="filter-chip-group" role="tablist" aria-label="Quick Status Filters">
            <button
              type="button"
              class="filter-chip ${viewState.statusFilter === 'ALL' ? 'active' : ''}"
              data-status="ALL">
              All Leads <span class="filter-chip-count">${countAll}</span>
            </button>
            <button
              type="button"
              class="filter-chip ${viewState.statusFilter === 'New' ? 'active' : ''}"
              data-status="New">
              New <span class="filter-chip-count">${countNew}</span>
            </button>
            <button
              type="button"
              class="filter-chip ${viewState.statusFilter === 'Contacted' ? 'active' : ''}"
              data-status="Contacted">
              Contacted <span class="filter-chip-count">${countContacted}</span>
            </button>
            <button
              type="button"
              class="filter-chip ${viewState.statusFilter === 'Qualified' ? 'active' : ''}"
              data-status="Qualified">
              Qualified <span class="filter-chip-count">${countQualified}</span>
            </button>
            <button
              type="button"
              class="filter-chip ${viewState.statusFilter === 'Converted' ? 'active' : ''}"
              data-status="Converted">
              Converted <span class="filter-chip-count">${countConverted}</span>
            </button>
            <button
              type="button"
              class="filter-chip ${viewState.statusFilter === 'Unqualified' ? 'active' : ''}"
              data-status="Unqualified">
              Unqualified <span class="filter-chip-count">${countUnqualified}</span>
            </button>
          </div>

          <span class="small text-secondary tabular-nums">
            Showing <strong>${filteredLeads.length}</strong> of ${allVisibleLeads.length}
          </span>
        </div>

        <!-- Filter & Search Controls Toolbar -->
        <div class="card shadow-sm border-0 mb-4">
          <div class="card-body p-3">
            <div class="row g-2 align-items-center">
              <!-- Search -->
              <div class="col-lg-3 col-md-6 col-12">
                <label for="leadSearchInput" class="visually-hidden">Search Leads</label>
                <div class="input-group input-group-sm">
                  <span class="input-group-text bg-transparent border-end-0 text-secondary">
                    <i class="bi bi-search"></i>
                  </span>
                  <input
                    type="search"
                    id="leadSearchInput"
                    class="form-control border-start-0 ps-0"
                    placeholder="Search contact, brand, email..."
                    value="${CRM.escapeHTML(viewState.search)}"
                    autocomplete="off">
                </div>
              </div>

              <!-- Status Filter Select (Synced) -->
              <div class="col-lg-2 col-md-3 col-6">
                <label for="leadStatusFilter" class="visually-hidden">Filter by Status</label>
                <select id="leadStatusFilter" class="form-select form-select-sm">
                  <option value="ALL" ${viewState.statusFilter === 'ALL' ? 'selected' : ''}>All Statuses</option>
                  <option value="New" ${viewState.statusFilter === 'New' ? 'selected' : ''}>New</option>
                  <option value="Contacted" ${viewState.statusFilter === 'Contacted' ? 'selected' : ''}>Contacted</option>
                  <option value="Qualified" ${viewState.statusFilter === 'Qualified' ? 'selected' : ''}>Qualified</option>
                  <option value="Unqualified" ${viewState.statusFilter === 'Unqualified' ? 'selected' : ''}>Unqualified</option>
                  <option value="Converted" ${viewState.statusFilter === 'Converted' ? 'selected' : ''}>Converted</option>
                </select>
              </div>

              <!-- Type Filter -->
              <div class="col-lg-3 col-md-3 col-6">
                <label for="leadTypeFilter" class="visually-hidden">Filter by Lead Type</label>
                <select id="leadTypeFilter" class="form-select form-select-sm">
                  <option value="ALL" ${viewState.typeFilter === 'ALL' ? 'selected' : ''}>All Partnership Types</option>
                  ${CRM.validators.VALID_LEAD_TYPES.map(
                    (t) => `<option value="${CRM.escapeHTML(t)}" ${viewState.typeFilter === t ? 'selected' : ''}>${CRM.escapeHTML(t)}</option>`
                  ).join('')}
                </select>
              </div>

              <!-- Assigned Rep Filter -->
              <div class="col-lg-2 col-md-3 col-6">
                <label for="leadOwnerFilter" class="visually-hidden">Filter by Assigned Rep</label>
                <select id="leadOwnerFilter" class="form-select form-select-sm">
                  <option value="ALL" ${viewState.ownerFilter === 'ALL' ? 'selected' : ''}>All Reps</option>
                  ${CRM.store
                    .getUsers()
                    .filter((u) => u.role !== 'Customer Success')
                    .map(
                      (u) => `<option value="${CRM.escapeHTML(u.id)}" ${viewState.ownerFilter === u.id ? 'selected' : ''}>${CRM.escapeHTML(u.name)}</option>`
                    )
                    .join('')}
                </select>
              </div>

              <!-- Sort -->
              <div class="col-lg-2 col-md-12 col-12">
                <label for="leadSortBy" class="visually-hidden">Sort Leads</label>
                <select id="leadSortBy" class="form-select form-select-sm">
                  <option value="created_desc" ${viewState.sortBy === 'created_desc' ? 'selected' : ''}>Date: Newest</option>
                  <option value="created_asc" ${viewState.sortBy === 'created_asc' ? 'selected' : ''}>Date: Oldest</option>
                  <option value="name_asc" ${viewState.sortBy === 'name_asc' ? 'selected' : ''}>Name: A to Z</option>
                  <option value="name_desc" ${viewState.sortBy === 'name_desc' ? 'selected' : ''}>Name: Z to A</option>
                  <option value="owner" ${viewState.sortBy === 'owner' ? 'selected' : ''}>Sort by Owner</option>
                </select>
              </div>
            </div>

            ${
              isFiltered
                ? `
              <div class="d-flex align-items-center justify-content-between mt-2 pt-2 border-top">
                <span class="small text-secondary">Filtered result: <strong>${filteredLeads.length}</strong> leads</span>
                <button type="button" id="btnClearLeadFilters" class="btn btn-sm btn-link text-secondary text-decoration-none p-0">
                  <i class="bi bi-x-circle me-1"></i> Clear filters
                </button>
              </div>
            `
                : ''
            }
          </div>
        </div>

        <!-- Leads List Container -->
        ${
          filteredLeads.length === 0
            ? `
          <div class="card shadow-sm border-0 py-5 text-center">
            <div class="card-body">
              <div class="text-secondary mb-3"><i class="bi bi-funnel fs-1"></i></div>
              <h2 class="h5 fw-bold mb-2">No leads match your criteria</h2>
              <p class="text-secondary small mb-4">Try clearing your search query or switching active status filters.</p>
              <button type="button" id="btnClearLeadFiltersEmpty" class="btn btn-outline-secondary btn-sm">
                Clear all filters
              </button>
            </div>
          </div>
        `
            : `
          <!-- Desktop Table (>= 768px) -->
          <div class="card shadow-sm border-0 d-none d-md-block">
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th scope="col" style="min-width: 220px;">Contact & Brand</th>
                      <th scope="col" style="min-width: 170px;">Company / Fest</th>
                      <th scope="col">Partnership & Category</th>
                      <th scope="col" class="text-center">Status</th>
                      <th scope="col" class="text-end">Est. Volume</th>
                      <th scope="col">Owner</th>
                      <th scope="col" class="text-end" style="min-width: 180px;">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredLeads
                      .map((lead) => {
                        const canEdit = CRM.can(currentUser, 'edit_lead', lead);
                        const canConvert = CRM.can(currentUser, 'convert_lead', lead);
                        const canDelete = CRM.can(currentUser, 'delete_lead', lead);
                        const owner = CRM.store.getUser(lead.ownerId);
                        const avatarClass = getAvatarClass(lead.name);
                        const initials = getInitials(lead.name);

                        return `
                        <tr>
                          <td>
                            <div class="d-flex align-items-center gap-2">
                              <span class="contact-avatar ${avatarClass}">${initials}</span>
                              <div>
                                <button type="button" class="btn btn-link p-0 fw-bold text-dark text-decoration-none text-start btn-open-lead-drawer" data-lead-id="${CRM.escapeHTML(lead.id)}" title="Open lead details">${CRM.escapeHTML(lead.name)}</button>
                                <div class="micro-text d-flex align-items-center gap-2 mt-0.5">
                                  ${lead.email ? `<span><i class="bi bi-envelope"></i> ${CRM.escapeHTML(lead.email)}</span>` : ''}
                                  ${lead.phone ? `<span><i class="bi bi-telephone"></i> ${CRM.escapeHTML(lead.phone)}</span>` : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div class="fw-semibold text-dark">${CRM.escapeHTML(lead.company)}</div>
                            <span class="micro-text text-secondary">
                              <i class="bi bi-arrow-up-right-square me-1"></i>${CRM.escapeHTML(lead.source || 'Website')}
                            </span>
                          </td>
                          <td>
                            <div class="small fw-medium">${CRM.escapeHTML(lead.leadType)}</div>
                            <span class="fashion-tag mt-1">${CRM.escapeHTML(lead.productInterest || 'General')}</span>
                          </td>
                          <td class="text-center">
                            ${getStatusBadge(lead.status)}
                          </td>
                          <td class="text-end">
                            ${
                              lead.estimatedQty
                                ? `<span class="fw-bold tabular-nums">${lead.estimatedQty.toLocaleString('en-IN')}</span> <span class="micro-text">pcs</span>`
                                : '<span class="text-secondary">—</span>'
                            }
                          </td>
                          <td>
                            <span class="badge bg-light text-secondary border">
                              <i class="bi bi-person me-1"></i>${owner ? CRM.escapeHTML(owner.name) : CRM.escapeHTML(lead.ownerId)}
                            </span>
                          </td>
                          <td class="text-end">
                            <div class="d-inline-flex align-items-center gap-1">
                              ${
                                canConvert
                                  ? `<button
                                      type="button"
                                      class="btn btn-sm btn-subtle-success btn-convert-lead"
                                      data-lead-id="${lead.id}"
                                      title="Convert Qualified lead into an active Deal">
                                      Convert <i class="bi bi-arrow-right-short"></i>
                                    </button>`
                                  : ''
                              }
                              ${
                                canEdit
                                  ? `<button
                                      type="button"
                                      class="btn btn-sm btn-subtle btn-edit-lead"
                                      data-lead-id="${lead.id}"
                                      title="Edit lead details">
                                      <i class="bi bi-pencil me-1"></i> Edit
                                    </button>`
                                  : ''
                              }
                              ${
                                canDelete
                                  ? `<button
                                      type="button"
                                      class="btn btn-sm btn-subtle text-danger btn-delete-lead"
                                      data-lead-id="${lead.id}"
                                      title="Delete lead (Admin only)">
                                      <i class="bi bi-trash"></i>
                                    </button>`
                                  : ''
                              }
                            </div>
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

          <!-- Mobile Cards (< 768px) -->
          <div class="d-md-none d-flex flex-column gap-3">
            ${filteredLeads
              .map((lead) => {
                const canEdit = CRM.can(currentUser, 'edit_lead', lead);
                const canConvert = CRM.can(currentUser, 'convert_lead', lead);
                const canDelete = CRM.can(currentUser, 'delete_lead', lead);
                const owner = CRM.store.getUser(lead.ownerId);
                const avatarClass = getAvatarClass(lead.name);
                const initials = getInitials(lead.name);

                return `
                <div class="card shadow-sm border-0">
                  <div class="card-body p-3">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                      <div class="d-flex align-items-center gap-2">
                        <span class="contact-avatar ${avatarClass}">${initials}</span>
                        <div>
                          <h2 class="h6 fw-bold mb-0"><button type="button" class="btn btn-link p-0 fw-bold text-dark text-decoration-none text-start btn-open-lead-drawer" data-lead-id="${CRM.escapeHTML(lead.id)}">${CRM.escapeHTML(lead.name)}</button></h2>
                          <div class="fw-semibold text-primary small">${CRM.escapeHTML(lead.company)}</div>
                        </div>
                      </div>
                      <div>
                        ${getStatusBadge(lead.status)}
                      </div>
                    </div>

                    <div class="text-secondary small mb-3">
                      <div><strong>Type:</strong> ${CRM.escapeHTML(lead.leadType)}</div>
                      <div><strong>Interest:</strong> ${CRM.escapeHTML(lead.productInterest || 'General')} (${lead.estimatedQty ? lead.estimatedQty.toLocaleString('en-IN') + ' pcs' : '—'})</div>
                      ${lead.email ? `<div><strong>Email:</strong> ${CRM.escapeHTML(lead.email)}</div>` : ''}
                      ${lead.phone ? `<div><strong>Phone:</strong> ${CRM.escapeHTML(lead.phone)}</div>` : ''}
                      <div><strong>Owner:</strong> ${owner ? CRM.escapeHTML(owner.name) : CRM.escapeHTML(lead.ownerId)}</div>
                    </div>

                    <div class="d-flex gap-2 justify-content-end pt-2 border-top">
                      ${
                        canConvert
                          ? `<button type="button" class="btn btn-sm btn-subtle-success btn-convert-lead" data-lead-id="${lead.id}">
                              Convert to Deal &rarr;
                            </button>`
                          : ''
                      }
                      ${
                        canEdit
                          ? `<button type="button" class="btn btn-sm btn-subtle btn-edit-lead" data-lead-id="${lead.id}">
                              <i class="bi bi-pencil me-1"></i> Edit
                            </button>`
                          : ''
                      }
                      ${
                        canDelete
                          ? `<button type="button" class="btn btn-sm btn-subtle text-danger btn-delete-lead" data-lead-id="${lead.id}">
                              <i class="bi bi-trash"></i>
                            </button>`
                          : ''
                      }
                    </div>
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
        `
        }
      `;

      // Subtle fade on the results area after a filter/search re-render
      container.querySelectorAll('.table-responsive').forEach((el) => el.classList.add('sd-fade-in'));

      // Quick Filter Chip Click Handlers
      container.querySelectorAll('.filter-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const status = chip.getAttribute('data-status');
          viewState.statusFilter = status;
          CRM.views.leads.render(container);
        });
      });

      // Event Listeners for Filters
      const searchInput = document.getElementById('leadSearchInput');
      if (searchInput) {
        searchInput.addEventListener('input', (e) => {
          viewState.search = e.target.value;
          const pos = e.target.selectionStart;
          CRM.views.leads.render(container);
          const el = document.getElementById('leadSearchInput');
          if (el) { el.focus(); el.setSelectionRange(pos, pos); }
        });
      }

      const statusFilter = document.getElementById('leadStatusFilter');
      if (statusFilter) {
        statusFilter.addEventListener('change', (e) => {
          viewState.statusFilter = e.target.value;
          CRM.views.leads.render(container);
        });
      }

      const ownerFilter = document.getElementById('leadOwnerFilter');
      if (ownerFilter) {
        ownerFilter.addEventListener('change', (e) => {
          viewState.ownerFilter = e.target.value;
          CRM.views.leads.render(container);
        });
      }

      container.querySelectorAll('.btn-open-lead-drawer').forEach((btn) => {
        btn.addEventListener('click', () => openLeadDrawer(btn.getAttribute('data-lead-id')));
      });

      const typeFilter = document.getElementById('leadTypeFilter');
      if (typeFilter) {
        typeFilter.addEventListener('change', (e) => {
          viewState.typeFilter = e.target.value;
          CRM.views.leads.render(container);
        });
      }

      const sortBy = document.getElementById('leadSortBy');
      if (sortBy) {
        sortBy.addEventListener('change', (e) => {
          viewState.sortBy = e.target.value;
          CRM.views.leads.render(container);
        });
      }

      const btnClearFilters = document.getElementById('btnClearLeadFilters');
      if (btnClearFilters) {
        btnClearFilters.addEventListener('click', () => {
          viewState.search = '';
          viewState.statusFilter = 'ALL';
          viewState.typeFilter = 'ALL';
          viewState.ownerFilter = 'ALL';
          CRM.views.leads.render(container);
        });
      }

      const btnClearEmpty = document.getElementById('btnClearLeadFiltersEmpty');
      if (btnClearEmpty) {
        btnClearEmpty.addEventListener('click', () => {
          viewState.search = '';
          viewState.statusFilter = 'ALL';
          viewState.typeFilter = 'ALL';
          viewState.ownerFilter = 'ALL';
          CRM.views.leads.render(container);
        });
      }
    }
  };
})(window.CRM);
