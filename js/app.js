/**
 * StyleDesk CRM - Main Application Controller
 * Handles routing, modal workflows, theme switching, user switching,
 * toast notifications, and event delegation.
 */
window.CRM = window.CRM || {};
window.CRM.app = window.CRM.app || {};

(function (CRM) {
  'use strict';

  let activeRoute = 'dashboard';

  const THEMES = {
    default: {
      bsTheme: 'light',
      label: 'Studio White (Clean Minimalist)',
      subtitle: 'B2B STUDIO'
    },
    slatedark: {
      bsTheme: 'dark',
      label: 'Slate Dark (Deep Slate)',
      subtitle: 'B2B STUDIO &bull; Slate Dark'
    },
    softivory: {
      bsTheme: 'light',
      label: 'Soft Ivory (Warm Editorial)',
      subtitle: 'B2B STUDIO &bull; Soft Ivory'
    },
    snitch: {
      bsTheme: 'dark',
      label: 'Snitch-style (Black + Neon)',
      subtitle: 'B2B STUDIO &bull; Snitch Edition'
    },
    bewakoof: {
      bsTheme: 'light',
      label: 'Bewakoof-style (Yellow + Charcoal)',
      subtitle: 'B2B STUDIO &bull; Bewakoof Edition'
    },
    souledstore: {
      bsTheme: 'light',
      label: 'Souled Store-style (Red + White)',
      subtitle: 'B2B STUDIO &bull; Souled Store Edition'
    },
    hm: {
      bsTheme: 'light',
      label: 'H&M-style (High-Street Red + White)',
      subtitle: 'B2B STUDIO &bull; H&M Edition'
    }
  };

  function applyTheme(themeKey) {
    const config = THEMES[themeKey] || THEMES.default;
    document.documentElement.setAttribute('data-bs-theme', config.bsTheme);
    document.documentElement.setAttribute('data-crm-theme', themeKey);

    const subtitleEl = document.getElementById('navbarBrandSubtitle');
    if (subtitleEl) {
      subtitleEl.innerHTML = config.subtitle;
    }

    const currentThemeLabel = document.getElementById('currentThemeLabel');
    if (currentThemeLabel) {
      currentThemeLabel.textContent = config.label;
    }
  }

  function closeAllModals() {
    // Hide any active Bootstrap modals
    const modalEls = document.querySelectorAll('.modal.show');
    modalEls.forEach((el) => {
      const inst = bootstrap.Modal.getInstance(el);
      if (inst) inst.hide();
    });
  }

  function showToast(message, variant = 'primary') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toastEl = document.createElement('div');
    toastEl.className = `toast align-items-center text-bg-${variant} border-0 shadow-lg`;
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    toastEl.setAttribute('aria-atomic', 'true');

    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">
          ${CRM.escapeHTML(message)}
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    `;

    container.appendChild(toastEl);
    const bsToast = new bootstrap.Toast(toastEl, { delay: 4000 });
    bsToast.show();

    toastEl.addEventListener('hidden.bs.toast', () => {
      toastEl.remove();
    });
  }

  function renderStorageBanner() {
    const bannerContainer = document.getElementById('storageBannerContainer');
    if (!bannerContainer) return;

    const status = CRM.store.getStorageStatus();
    if (status.warning) {
      bannerContainer.innerHTML = `
        <div class="alert alert-warning alert-dismissible fade show shadow-sm mb-4" role="alert">
          <div class="d-flex align-items-center">
            <i class="bi bi-exclamation-triangle-fill fs-5 me-2"></i>
            <div>${CRM.escapeHTML(status.warning)}</div>
          </div>
          <button type="button" class="btn-close" id="btnDismissStorageWarning" aria-label="Close"></button>
        </div>
      `;

      const btn = document.getElementById('btnDismissStorageWarning');
      if (btn) {
        btn.addEventListener('click', () => {
          CRM.store.dismissStorageWarning();
          bannerContainer.innerHTML = '';
        });
      }
    } else {
      bannerContainer.innerHTML = '';
    }
  }

  function renderUserSwitcher() {
    const userContainer = document.getElementById('userSwitcherContainer');
    if (!userContainer) return;

    const users = CRM.store.getUsers();
    const current = CRM.store.getCurrentUser();

    userContainer.innerHTML = `
      <div class="dropdown">
        <button
          class="btn btn-outline-secondary dropdown-toggle d-flex align-items-center gap-2 user-switcher-btn user-profile-pill"
          type="button"
          id="userMenuButton"
          data-bs-toggle="dropdown"
          aria-expanded="false"
          aria-label="User profile and role switcher: ${CRM.escapeHTML(current.name)}">
          <span class="user-avatar-badge">${CRM.escapeHTML(current.avatar || current.name.slice(0, 2))}</span>
          <span class="fw-semibold text-dark">${CRM.escapeHTML(current.name)}</span>
          <span class="badge ${
            current.role === 'Account Manager'
              ? 'bg-warning-subtle text-warning border border-warning'
              : current.role === 'Customer Success'
              ? 'bg-info-subtle text-info border border-info'
              : 'bg-primary-subtle text-primary border border-primary'
          }">${CRM.escapeHTML(current.role)}</span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end shadow-sm" aria-labelledby="userMenuButton">
          <li class="dropdown-header">Switch Simulated Role & Account</li>
          ${users
            .map(
              (u) => `
            <li>
              <button
                class="dropdown-item d-flex justify-content-between align-items-center btn-switch-user ${u.id === current.id ? 'active' : ''}"
                data-user-id="${u.id}">
                <div class="d-flex align-items-center gap-2">
                  <span class="rep-avatar" style="width: 22px; height: 22px; font-size: 0.65rem;">${CRM.escapeHTML(u.avatar || u.name.slice(0, 2))}</span>
                  <div>
                    <div class="fw-bold">${CRM.escapeHTML(u.name)}</div>
                    <small class="text-secondary">${CRM.escapeHTML(u.role)}</small>
                  </div>
                </div>
                ${u.id === current.id ? '<i class="bi bi-check2 text-primary fw-bold ms-2"></i>' : ''}
              </button>
            </li>
          `
            )
            .join('')}
          ${
            CRM.can(current, 'reset_data')
              ? `
            <li><hr class="dropdown-divider"></li>
            <li>
              <button class="dropdown-item text-secondary" id="btnTriggerResetData">
                <i class="bi bi-arrow-counterclockwise me-1"></i> Reset Demo Data
              </button>
            </li>
            <li>
              <button class="dropdown-item text-primary" id="btnTriggerExportData">
                <i class="bi bi-download me-1"></i> Export Data (JSON)
              </button>
            </li>
            <li>
              <button class="dropdown-item text-primary" id="btnTriggerImportData">
                <i class="bi bi-upload me-1"></i> Import Data (JSON)
              </button>
            </li>
          `
              : ''
          }
        </ul>
      </div>
    `;

    userContainer.querySelectorAll('.btn-switch-user').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const targetUserId = btn.getAttribute('data-user-id');
        closeAllModals();
        CRM.store.setCurrentUser(targetUserId);
        showToast(`Switched user to ${CRM.store.getCurrentUser().name} (${CRM.store.getCurrentUser().role})`, 'info');
      });
    });

    const btnReset = document.getElementById('btnTriggerResetData');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        CRM.app.openResetConfirmModal();
      });
    }

    const btnImport = document.getElementById('btnTriggerImportData');
    const importFileInput = document.getElementById('importDataFileInput');
    if (btnImport && importFileInput) {
      btnImport.addEventListener('click', () => importFileInput.click());
      importFileInput.addEventListener('change', async () => {
        const file = importFileInput.files && importFileInput.files[0];
        if (!file) return;
        try {
          const parsed = JSON.parse(await file.text());
          const res = CRM.store.importData(parsed);
          if (res.ok) {
            showToast('Data imported successfully.', 'success');
          } else {
            showToast(res.error || 'Data import failed.', 'danger');
          }
        } catch (error) {
          showToast('Could not read this JSON file. Please choose a valid StyleDesk export.', 'danger');
        } finally {
          importFileInput.value = '';
        }
      });
    }

    const btnExport = document.getElementById('btnTriggerExportData');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        const res = CRM.store.exportData();
        if (res.ok) {
          const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `styledesk-crm-export-${CRM.getTodayStr()}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          showToast('Data exported successfully.', 'success');
        } else {
          showToast(res.error || 'Export denied.', 'danger');
        }
      });
    }
  }

  let lastRenderedRoute = null;

  function renderView() {
    const mainContainer = document.getElementById('viewContainer');
    if (!mainContainer) return;

    if (CRM.shell && typeof CRM.shell.setActive === 'function') {
      CRM.shell.setActive(activeRoute);
    }

    // Update active nav links
    document.querySelectorAll('.nav-link[data-route]').forEach((link) => {
      if (link.getAttribute('data-route') === activeRoute) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });

    if (activeRoute === 'dashboard') {
      CRM.views.dashboard.render(mainContainer);
    } else if (activeRoute === 'leads') {
      CRM.views.leads.render(mainContainer);
    } else if (activeRoute === 'pipeline') {
      CRM.views.pipeline.render(mainContainer);
    } else if (activeRoute === 'tasks') {
      CRM.views.tasks.render(mainContainer);
    }

    // Animate only on route change, not on every store-driven re-render
    if (lastRenderedRoute !== activeRoute) {
      lastRenderedRoute = activeRoute;
      mainContainer.classList.remove('view-enter');
      void mainContainer.offsetWidth; // restart the animation
      mainContainer.classList.add('view-enter');
    }
  }

  function navigateTo(route) {
    if (['dashboard', 'leads', 'pipeline', 'tasks'].includes(route)) {
      activeRoute = route;
      window.location.hash = route;
      renderView();
    }
  }

  // ----------------- MODAL CONTROLLERS -----------------

  function clearInlineErrors(form) {
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    form.querySelectorAll('.invalid-feedback').forEach((el) => {
      el.textContent = '';
      el.style.display = 'none';
    });
  }

  function showInlineErrors(form, errors) {
    clearInlineErrors(form);
    let firstInvalidField = null;

    Object.keys(errors).forEach((fieldName) => {
      const fieldAliases = {
        title: ['title', 'convertTitle'],
        quantity: ['quantity', 'convertQuantity'],
        value: ['value', 'convertValue'],
        expectedClose: ['expectedClose', 'convertExpectedClose']
      };
      const input = (fieldAliases[fieldName] || [fieldName])
        .map((name) => form.querySelector(`[name="${name}"]`))
        .find(Boolean);
      const errorDiv = form.querySelector(`#error-${fieldName}`) ||
        form.querySelector(`#error-deal-${fieldName}`) ||
        form.querySelector(`.error-${fieldName}`) ||
        (fieldAliases[fieldName] || []).map((name) => form.querySelector(`#error-${name.replace(/^convert/, '').replace(/^[A-Z]/, (letter) => letter.toLowerCase())}`)).find(Boolean) ||
        form.querySelector(`#error-convert-${fieldName}`);

      if (input) {
        input.classList.add('is-invalid');
        if (!firstInvalidField) {
          firstInvalidField = input;
        }
      }

      if (errorDiv) {
        errorDiv.textContent = errors[fieldName];
        errorDiv.style.display = 'block';
      }
    });

    if (firstInvalidField) {
      firstInvalidField.focus();
    }
  }

  function openLeadModal(leadToEdit = null) {
    const modalEl = document.getElementById('leadModal');
    const form = document.getElementById('leadForm');
    const modalTitle = document.getElementById('leadModalTitle');
    clearInlineErrors(form);

    const currentUser = CRM.store.getCurrentUser();
    const isEdit = Boolean(leadToEdit);

    modalTitle.textContent = isEdit ? `Edit Lead: ${leadToEdit.company}` : 'Add New Fashion Brand Lead';

    form.elements['leadId'].value = isEdit ? leadToEdit.id : '';
    form.elements['name'].value = isEdit ? leadToEdit.name : '';
    form.elements['company'].value = isEdit ? leadToEdit.company : '';
    form.elements['email'].value = isEdit ? leadToEdit.email : '';
    form.elements['phone'].value = isEdit ? leadToEdit.phone : '';
    form.elements['source'].value = isEdit ? leadToEdit.source : 'Instagram';
    form.elements['leadType'].value = isEdit ? leadToEdit.leadType : 'Bulk/Corporate order';
    form.elements['productInterest'].value = isEdit ? leadToEdit.productInterest : 'T-shirts';
    form.elements['estimatedQty'].value = isEdit && leadToEdit.estimatedQty !== undefined ? leadToEdit.estimatedQty : '';
    form.elements['status'].value = isEdit ? leadToEdit.status : 'New';

    // Owner selector for admin
    const ownerGroup = document.getElementById('leadOwnerGroup');
    const ownerSelect = form.elements['ownerId'];
    if (ownerGroup && ownerSelect) {
      if (currentUser.role === 'Account Manager') {
        ownerGroup.style.display = 'block';
        ownerSelect.innerHTML = CRM.store
          .getUsers()
          .map((u) => `<option value="${u.id}" ${(isEdit ? leadToEdit.ownerId : currentUser.id) === u.id ? 'selected' : ''}>${u.name} (${u.role})</option>`)
          .join('');
      } else {
        ownerGroup.style.display = 'none';
      }
    }

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  }

  function openDealModal(dealToEdit = null) {
    const modalEl = document.getElementById('dealModal');
    const form = document.getElementById('dealForm');
    const modalTitle = document.getElementById('dealModalTitle');
    clearInlineErrors(form);

    const currentUser = CRM.store.getCurrentUser();
    const isEdit = Boolean(dealToEdit);

    modalTitle.textContent = isEdit ? `Edit Deal: ${dealToEdit.title}` : 'Create New Apparel Deal';

    form.elements['dealId'].value = isEdit ? dealToEdit.id : '';
    form.elements['title'].value = isEdit ? dealToEdit.title : '';
    form.elements['company'].value = isEdit ? dealToEdit.company : '';
    form.elements['contactName'].value = isEdit ? dealToEdit.contactName : '';
    form.elements['productCategory'].value = isEdit ? dealToEdit.productCategory : 'Hoodies';
    form.elements['collection'].value = isEdit ? dealToEdit.collection : 'Winter 26 Drop';
    form.elements['quantity'].value = isEdit ? dealToEdit.quantity : 500;
    form.elements['value'].value = isEdit ? dealToEdit.value : 500000;
    form.elements['stage'].value = isEdit ? dealToEdit.stage : 'Prospecting';
    form.elements['priority'].value = isEdit ? dealToEdit.priority : 'Medium';
    form.elements['expectedClose'].value = isEdit ? dealToEdit.expectedClose : CRM.getTodayStr();

    // Owner selector
    const ownerGroup = document.getElementById('dealOwnerGroup');
    const ownerSelect = form.elements['ownerId'];
    if (ownerGroup && ownerSelect) {
      if (currentUser.role === 'Account Manager') {
        ownerGroup.style.display = 'block';
        ownerSelect.innerHTML = CRM.store
          .getUsers()
          .map((u) => `<option value="${u.id}" ${(isEdit ? dealToEdit.ownerId : currentUser.id) === u.id ? 'selected' : ''}>${u.name} (${u.role})</option>`)
          .join('');
      } else {
        ownerGroup.style.display = 'none';
      }
    }

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  }

  function openConvertModal(leadId) {
    const lead = CRM.store.getLead(leadId);
    if (!lead) return;

    const modalEl = document.getElementById('convertModal');
    const form = document.getElementById('convertForm');
    clearInlineErrors(form);

    form.elements['convertLeadId'].value = lead.id;
    form.elements['convertLeadDisplay'].value = `${lead.company} - ${lead.name} (${lead.leadType})`;
    form.elements['convertTitle'].value = `${lead.company} - ${lead.productInterest} Collab Order`;
    form.elements['convertProductCategory'].value = lead.productInterest || 'T-shirts';
    form.elements['convertCollection'].value = 'Season 26 Drop';
    form.elements['convertQuantity'].value = lead.estimatedQty || 500;
    form.elements['convertValue'].value = (lead.estimatedQty || 500) * 800; // sensible default calculation
    form.elements['convertPriority'].value = 'High';
    form.elements['convertExpectedClose'].value = CRM.getTodayStr();

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  }

  function openTaskModal(taskToEdit = null) {
    const modalEl = document.getElementById('taskModal');
    const form = document.getElementById('taskForm');
    clearInlineErrors(form);

    const currentUser = CRM.store.getCurrentUser();
    const leads = CRM.store.getLeads();
    const deals = CRM.store.getDeals();
    if (!taskToEdit && leads.length === 0 && deals.length === 0) {
      showToast('Add a lead or deal before creating a follow-up task.', 'warning');
      return;
    }

    form.elements['taskId'].value = taskToEdit ? taskToEdit.id : '';
    form.elements['title'].value = taskToEdit ? taskToEdit.title : '';
    form.elements['type'].value = taskToEdit ? taskToEdit.type : 'Call';
    if (form.elements['priority']) form.elements['priority'].value = taskToEdit ? taskToEdit.priority : 'Medium';
    form.elements['dueDate'].value = taskToEdit ? taskToEdit.dueDate : CRM.getTodayStr();
    document.getElementById('taskModalTitle').textContent = taskToEdit ? 'Edit Follow-up Task' : 'Schedule Follow-up Task';

    const relatedSelect = form.elements['relatedSelection'];
    relatedSelect.innerHTML = `
      <optgroup label="Active Deals">
        ${deals.map((d) => `<option value="deal:${d.id}">Deal: ${CRM.escapeHTML(d.title)} (${CRM.escapeHTML(d.company)})</option>`).join('')}
      </optgroup>
      <optgroup label="Active Leads">
        ${leads.map((l) => `<option value="lead:${l.id}">Lead: ${CRM.escapeHTML(l.company)} - ${CRM.escapeHTML(l.name)}</option>`).join('')}
      </optgroup>
    `;
    relatedSelect.value = taskToEdit ? `${taskToEdit.relatedType}:${taskToEdit.relatedId}` : relatedSelect.options[0]?.value || '';

    // Owner selector for admin
    const ownerGroup = document.getElementById('taskOwnerGroup');
    const ownerSelect = form.elements['ownerId'];
    if (ownerGroup && ownerSelect) {
      if (currentUser.role === 'Account Manager') {
        ownerGroup.style.display = 'block';
        ownerSelect.innerHTML = CRM.store
          .getUsers()
          .map((u) => `<option value="${u.id}" ${(taskToEdit ? taskToEdit.ownerId : currentUser.id) === u.id ? 'selected' : ''}>${u.name} (${u.role})</option>`)
          .join('');
      } else {
        ownerGroup.style.display = 'none';
      }
    }

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  }

  let lostReasonCallback = null;
  let submitted = false;
  CRM.app.openLostReasonModal = function (dealId, callback, onCancel) {
    const deal = CRM.store.getDeal(dealId);
    if (!deal) return;

    lostReasonCallback = callback;
    const modalEl = document.getElementById('lostReasonModal');
    const dealTitleEl = document.getElementById('lostReasonDealTitle');
    const reasonInput = document.getElementById('lostReasonInput');
    const errorEl = document.getElementById('error-lostReason');
    submitted = false;
    modalEl.addEventListener('hidden.bs.modal', () => {
      if (!submitted && typeof onCancel === 'function') onCancel();
    }, { once: true });

    dealTitleEl.textContent = `${deal.title} (${deal.company})`;
    reasonInput.value = '';
    reasonInput.classList.remove('is-invalid');
    if (errorEl) errorEl.style.display = 'none';

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
    setTimeout(() => reasonInput.focus(), 300);
  };

  CRM.app.openDeleteConfirmModal = function (entityType, id) {
    const modalEl = document.getElementById('deleteConfirmModal');
    const titleEl = document.getElementById('deleteConfirmTitle');
    const bodyEl = document.getElementById('deleteConfirmBody');
    const btnConfirm = document.getElementById('btnConfirmDelete');
    const btnCancel = document.getElementById('btnCancelDelete');

    if (entityType === 'lead') {
      const lead = CRM.store.getLead(id);
      if (!lead) return;
      const linkedDeals = CRM.store.getLinkedDealsForLead(id);

      titleEl.textContent = 'Confirm Lead Deletion';
      bodyEl.innerHTML = `
        <p>Are you sure you want to permanently delete lead <strong>${CRM.escapeHTML(lead.name)}</strong> (${CRM.escapeHTML(lead.company)})?</p>
        ${
          linkedDeals.length > 0
            ? `<div class="alert alert-warning small">
                <i class="bi bi-exclamation-circle-fill me-1"></i>
                <strong>Notice:</strong> This lead is linked to <strong>${linkedDeals.length} deal(s)</strong> (${linkedDeals.map((d) => CRM.escapeHTML(d.title)).join(', ')}).
                Deleting this lead will detach them (their lead reference will be set to None).
              </div>`
            : '<p class="small text-secondary">No deals are currently linked to this lead.</p>'
        }
      `;

      btnConfirm.onclick = () => {
        const res = CRM.store.deleteLead(id);
        bootstrap.Modal.getInstance(modalEl).hide();
        if (res.ok) {
          showToast(`Lead deleted. ${res.affectedDeals} linked deal(s) detached.`, 'success');
        } else {
          showToast(res.error || 'Failed to delete lead.', 'danger');
        }
      };
    } else if (entityType === 'deal') {
      const deal = CRM.store.getDeal(id);
      if (!deal) return;

      titleEl.textContent = 'Confirm Deal Deletion';
      bodyEl.innerHTML = `
        <p>Are you sure you want to delete deal <strong>${CRM.escapeHTML(deal.title)}</strong> (${CRM.escapeHTML(deal.company)}) worth <strong>${CRM.formatCurrency(deal.value)}</strong>?</p>
        <p class="small text-secondary mb-0">Any tasks scheduled for this deal will also be removed.</p>
      `;

      btnConfirm.onclick = () => {
        const res = CRM.store.deleteDeal(id);
        bootstrap.Modal.getInstance(modalEl).hide();
        if (res.ok) {
          showToast('Deal deleted successfully.', 'success');
        } else {
          showToast(res.error || 'Failed to delete deal.', 'danger');
        }
      };
    } else if (entityType === 'task') {
      const task = CRM.store.getTask(id);
      if (!task) return;

      titleEl.textContent = 'Confirm Task Deletion';
      bodyEl.innerHTML = `<p>Are you sure you want to delete task <strong>${CRM.escapeHTML(task.title)}</strong>?</p>`;

      btnConfirm.onclick = () => {
        const res = CRM.store.deleteTask(id);
        bootstrap.Modal.getInstance(modalEl).hide();
        if (res.ok) {
          showToast('Task deleted.', 'success');
        } else {
          showToast(res.error || 'Failed to delete task.', 'danger');
        }
      };
    }

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
    // Cancel is default focus per tech constraints
    setTimeout(() => btnCancel.focus(), 250);
  };

  CRM.app.openResetConfirmModal = function () {
    const modalEl = document.getElementById('resetConfirmModal');
    const btnConfirm = document.getElementById('btnConfirmReset');
    const btnCancel = document.getElementById('btnCancelReset');

    btnConfirm.onclick = () => {
      const res = CRM.store.resetSampleData();
      bootstrap.Modal.getInstance(modalEl).hide();
      if (res.ok) {
        showToast('Sample fast-fashion CRM data successfully restored.', 'success');
      } else {
        showToast(res.error || 'Permission denied.', 'danger');
      }
    };

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
    setTimeout(() => btnCancel.focus(), 250);
  };

  // ----------------- GLOBAL EVENT DELEGATION -----------------
  function setupDelegation() {
    // Navigation clicks
    document.querySelectorAll('[data-route]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const route = link.getAttribute('data-route');
        navigateTo(route);
      });
    });

    // Theme selector
    document.querySelectorAll('.theme-option').forEach((opt) => {
      opt.addEventListener('click', (e) => {
        e.preventDefault();
        const theme = opt.getAttribute('data-theme');
        CRM.store.setTheme(theme);
        applyTheme(theme);
      });
    });

    // View Container delegations
    const viewContainer = document.getElementById('viewContainer');
    viewContainer.addEventListener('click', (e) => {
      // Add Lead Button
      if (e.target.closest('#btnOpenNewLeadModal')) {
        openLeadModal();
        return;
      }

      // Edit Lead Button
      const editLeadBtn = e.target.closest('.btn-edit-lead');
      if (editLeadBtn) {
        const id = editLeadBtn.getAttribute('data-lead-id');
        const lead = CRM.store.getLead(id);
        if (lead) openLeadModal(lead);
        return;
      }

      // Convert Lead Button
      const convertLeadBtn = e.target.closest('.btn-convert-lead');
      if (convertLeadBtn) {
        const id = convertLeadBtn.getAttribute('data-lead-id');
        openConvertModal(id);
        return;
      }

      // Delete Lead Button
      const deleteLeadBtn = e.target.closest('.btn-delete-lead');
      if (deleteLeadBtn) {
        const id = deleteLeadBtn.getAttribute('data-lead-id');
        CRM.app.openDeleteConfirmModal('lead', id);
        return;
      }

      // Add Deal Button
      if (e.target.closest('#btnOpenNewDealModal')) {
        openDealModal();
        return;
      }

      // Edit Deal Button
      const editDealBtn = e.target.closest('.btn-edit-deal');
      if (editDealBtn) {
        const id = editDealBtn.getAttribute('data-deal-id');
        const deal = CRM.store.getDeal(id);
        if (deal) openDealModal(deal);
        return;
      }

      // Reopen Deal Button
      const reopenDealBtn = e.target.closest('.btn-reopen-deal');
      if (reopenDealBtn) {
        const id = reopenDealBtn.getAttribute('data-deal-id');
        const res = CRM.store.reopenDeal(id);
        if (res.ok) {
          showToast('Deal reopened into Negotiation.', 'success');
        } else {
          showToast(res.error || 'Failed to reopen deal.', 'danger');
        }
        return;
      }

      // Delete Deal Button
      const deleteDealBtn = e.target.closest('.btn-delete-deal');
      if (deleteDealBtn) {
        const id = deleteDealBtn.getAttribute('data-deal-id');
        CRM.app.openDeleteConfirmModal('deal', id);
        return;
      }

      // Add Task Button
      if (e.target.closest('#btnOpenNewTaskModal')) {
        openTaskModal();
        return;
      }

      // Edit Task Button
      const editTaskBtn = e.target.closest('.btn-edit-task');
      if (editTaskBtn) {
        const task = CRM.store.getTask(editTaskBtn.getAttribute('data-task-id'));
        if (task) openTaskModal(task);
        return;
      }

      // Complete Task Button (Dashboard list)
      const completeTaskBtn = e.target.closest('.btn-complete-task');
      if (completeTaskBtn) {
        const id = completeTaskBtn.getAttribute('data-task-id');
        const res = CRM.store.completeTask(id, true);
        if (res.ok) {
          showToast('Task marked as completed!', 'success');
        } else {
          showToast(res.error || 'Failed to complete task.', 'danger');
        }
        return;
      }

      // Delete Task Button
      const deleteTaskBtn = e.target.closest('.btn-delete-task');
      if (deleteTaskBtn) {
        const id = deleteTaskBtn.getAttribute('data-task-id');
        CRM.app.openDeleteConfirmModal('task', id);
        return;
      }
    });

    // View Container Change Delegation (Stage selects, Task checkboxes)
    viewContainer.addEventListener('change', (e) => {
      // Stage Select in Pipeline
      if (e.target.classList.contains('deal-stage-select')) {
        const dealId = e.target.getAttribute('data-deal-id');
        const newStage = e.target.value;
        CRM.views.pipeline.handleStageSelectChange(dealId, newStage);
        return;
      }

      // Task Checkbox
      if (e.target.classList.contains('task-complete-checkbox')) {
        const taskId = e.target.getAttribute('data-task-id');
        const isChecked = e.target.checked;
        const res = CRM.store.completeTask(taskId, isChecked);
        if (res.ok) {
          showToast(isChecked ? 'Task marked Done.' : 'Task marked Open.', 'success');
        } else {
          showToast(res.error || 'Failed to update task status.', 'danger');
          e.target.checked = !isChecked; // revert
        }
        return;
      }
    });

    // Lead Form Submit
    const leadForm = document.getElementById('leadForm');
    if (leadForm) {
      leadForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = leadForm.elements['leadId'].value;
        const payload = {
          name: leadForm.elements['name'].value,
          company: leadForm.elements['company'].value,
          email: leadForm.elements['email'].value,
          phone: leadForm.elements['phone'].value,
          source: leadForm.elements['source'].value,
          leadType: leadForm.elements['leadType'].value,
          productInterest: leadForm.elements['productInterest'].value,
          estimatedQty: leadForm.elements['estimatedQty'].value,
          status: leadForm.elements['status'].value,
          ownerId: leadForm.elements['ownerId'] ? leadForm.elements['ownerId'].value : undefined
        };

        const res = id ? CRM.store.updateLead(id, payload) : CRM.store.createLead(payload);

        if (!res.ok) {
          if (res.errors) {
            showInlineErrors(leadForm, res.errors);
          } else {
            showToast(res.error || 'Operation failed', 'danger');
          }
        } else {
          bootstrap.Modal.getInstance(document.getElementById('leadModal')).hide();
          showToast(id ? 'Lead updated successfully.' : 'New lead created.', 'success');
        }
      });
    }

    // Deal Form Submit
    const dealForm = document.getElementById('dealForm');
    if (dealForm) {
      dealForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = dealForm.elements['dealId'].value;
        const payload = {
          title: dealForm.elements['title'].value,
          company: dealForm.elements['company'].value,
          contactName: dealForm.elements['contactName'].value,
          productCategory: dealForm.elements['productCategory'].value,
          collection: dealForm.elements['collection'].value,
          quantity: dealForm.elements['quantity'].value,
          value: dealForm.elements['value'].value,
          stage: dealForm.elements['stage'].value,
          priority: dealForm.elements['priority'].value,
          expectedClose: dealForm.elements['expectedClose'].value,
          ownerId: dealForm.elements['ownerId'] ? dealForm.elements['ownerId'].value : undefined
        };

        const res = id ? CRM.store.updateDeal(id, payload) : CRM.store.createDeal(payload);

        if (!res.ok) {
          if (res.errors) {
            showInlineErrors(dealForm, res.errors);
          } else {
            showToast(res.error || 'Operation failed', 'danger');
          }
        } else {
          bootstrap.Modal.getInstance(document.getElementById('dealModal')).hide();
          showToast(id ? 'Deal updated successfully.' : 'New deal created.', 'success');
        }
      });
    }

    // Convert Form Submit
    const convertForm = document.getElementById('convertForm');
    if (convertForm) {
      convertForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const leadId = convertForm.elements['convertLeadId'].value;
        const dealPayload = {
          title: convertForm.elements['convertTitle'].value,
          productCategory: convertForm.elements['convertProductCategory'].value,
          collection: convertForm.elements['convertCollection'].value,
          quantity: convertForm.elements['convertQuantity'].value,
          value: convertForm.elements['convertValue'].value,
          priority: convertForm.elements['convertPriority'].value,
          expectedClose: convertForm.elements['convertExpectedClose'].value
        };

        const res = CRM.store.convertLead(leadId, dealPayload);
        if (!res.ok) {
          if (res.errors) {
            showInlineErrors(convertForm, res.errors);
          } else {
            showToast(res.error || 'Lead conversion failed.', 'danger');
          }
        } else {
          bootstrap.Modal.getInstance(document.getElementById('convertModal')).hide();
          showToast('Lead successfully converted into a Prospecting deal!', 'success');
          navigateTo('pipeline');
        }
      });
    }

    // Task Form Submit
    const taskForm = document.getElementById('taskForm');
    if (taskForm) {
      taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const relatedCombined = taskForm.elements['relatedSelection'].value.split(':');
        const payload = {
          title: taskForm.elements['title'].value,
          type: taskForm.elements['type'].value,
          priority: taskForm.elements['priority'] ? taskForm.elements['priority'].value : 'Medium',
          relatedType: relatedCombined[0],
          relatedId: relatedCombined[1],
          dueDate: taskForm.elements['dueDate'].value,
          ownerId: taskForm.elements['ownerId'] ? taskForm.elements['ownerId'].value : undefined
        };

        const taskId = taskForm.elements['taskId'].value;
        const res = taskId ? CRM.store.updateTask(taskId, payload) : CRM.store.createTask(payload);
        if (!res.ok) {
          if (res.errors) {
            showInlineErrors(taskForm, res.errors);
          } else {
            showToast(res.error || 'Failed to create task.', 'danger');
          }
        } else {
          bootstrap.Modal.getInstance(document.getElementById('taskModal')).hide();
          showToast(taskId ? 'Follow-up task updated.' : 'Follow-up task scheduled.', 'success');
        }
      });
    }

    // Lost Reason Form Submit
    const btnSubmitLostReason = document.getElementById('btnSubmitLostReason');
    if (btnSubmitLostReason) {
      btnSubmitLostReason.addEventListener('click', () => {
        const input = document.getElementById('lostReasonInput');
        const errorEl = document.getElementById('error-lostReason');
        const reason = (input.value || '').trim();

        if (!reason || reason.length < 3) {
          input.classList.add('is-invalid');
          if (errorEl) {
            errorEl.textContent = 'Lost reason must be at least 3 characters.';
            errorEl.style.display = 'block';
          }
          input.focus();
          return;
        }

        submitted = true;
        bootstrap.Modal.getInstance(document.getElementById('lostReasonModal')).hide();
        if (typeof lostReasonCallback === 'function') {
          lostReasonCallback(reason);
          lostReasonCallback = null;
        }
      });
    }
  }

  // ----------------- INIT -----------------
  CRM.app.init = function () {
    CRM.store.init();

    // Set initial theme
    const savedTheme = CRM.store.getTheme();
    applyTheme(savedTheme);

    // Initial route from URL hash
    const initialHash = (window.location.hash || '').replace('#', '');
    if (['dashboard', 'leads', 'pipeline', 'tasks'].includes(initialHash)) {
      activeRoute = initialHash;
    }

    // Setup UI components
    renderStorageBanner();
    renderUserSwitcher();
    setupDelegation();
    renderView();

    // Listen to store updates
    CRM.store.subscribe((state, event) => {
      renderStorageBanner();
      renderUserSwitcher();
      renderView();
    });

    // Hash change routing
    window.addEventListener('hashchange', () => {
      const h = (window.location.hash || '').replace('#', '');
      if (['dashboard', 'leads', 'pipeline', 'tasks'].includes(h) && h !== activeRoute) {
        activeRoute = h;
        renderView();
      }
    });
  };

  CRM.app.showToast = showToast;

  // Launch on DOM ready
  window.addEventListener('DOMContentLoaded', CRM.app.init);
})(window.CRM);

