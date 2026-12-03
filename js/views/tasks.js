/**
 * StyleDesk CRM - Tasks & Follow-ups View
 * Human-crafted sales follow-up task tracking for apparel partnerships.
 * Features dedicated activity type icons, tactile checkboxes,
 * explicit overdue alerts, and clean segmented tabs.
 */
window.CRM = window.CRM || {};
window.CRM.views = window.CRM.views || {};

(function (CRM) {
  'use strict';

  const viewState = {
    statusTab: 'ALL', // ALL, OPEN, OVERDUE, TODAY, UPCOMING, DONE
    typeFilter: 'ALL'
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

  // Priority tag for follow-ups. Tasks saved before priorities existed count as Medium.
  function getPriorityBadge(priority) {
    const p = priority || 'Medium';
    const cls =
      p === 'High'
        ? 'bg-danger-subtle text-danger border-danger'
        : p === 'Low'
        ? 'bg-light text-secondary border'
        : 'bg-warning-subtle text-warning border-warning';
    return `<span class="badge ${cls} border ms-1">${CRM.escapeHTML(p)} priority</span>`;
  }

  function getActivityTypeBadge(type) {
    switch (type) {
      case 'Call':
        return `<span class="task-type-badge task-type-call"><i class="bi bi-telephone"></i> Call</span>`;
      case 'WhatsApp':
        return `<span class="task-type-badge task-type-whatsapp"><i class="bi bi-whatsapp"></i> WhatsApp</span>`;
      case 'Email':
        return `<span class="task-type-badge task-type-email"><i class="bi bi-envelope"></i> Email</span>`;
      case 'Sample dispatch':
        return `<span class="task-type-badge task-type-sample"><i class="bi bi-box-seam"></i> Sample dispatch</span>`;
      case 'Meeting':
        return `<span class="task-type-badge task-type-meeting"><i class="bi bi-people"></i> Meeting</span>`;
      default:
        return `<span class="badge bg-light text-secondary border">${CRM.escapeHTML(type)}</span>`;
    }
  }

  CRM.views.tasks = {
    render: function (container) {
      if (!container) return;

      const currentUser = CRM.store.getCurrentUser();
      const allTasks = CRM.store.getTasks();
      const today = CRM.getTodayStr();
      const canCreateTask = CRM.can(currentUser, 'create_task');

      // Filter tasks
      let filteredTasks = [...allTasks];

      if (viewState.typeFilter !== 'ALL') {
        filteredTasks = filteredTasks.filter((t) => t.type === viewState.typeFilter);
      }

      if (viewState.statusTab === 'OPEN') {
        filteredTasks = filteredTasks.filter((t) => t.status === 'Open');
      } else if (viewState.statusTab === 'OVERDUE') {
        filteredTasks = filteredTasks.filter((t) => t.status === 'Open' && t.dueDate < today);
      } else if (viewState.statusTab === 'TODAY') {
        filteredTasks = filteredTasks.filter((t) => t.status === 'Open' && t.dueDate === today);
      } else if (viewState.statusTab === 'UPCOMING') {
        filteredTasks = filteredTasks.filter((t) => t.status === 'Open' && t.dueDate > today);
      } else if (viewState.statusTab === 'DONE') {
        filteredTasks = filteredTasks.filter((t) => t.status === 'Done');
      }

      // Counts for tabs
      const countOverdue = allTasks.filter((t) => t.status === 'Open' && t.dueDate < today).length;
      const countToday = allTasks.filter((t) => t.status === 'Open' && t.dueDate === today).length;
      const countUpcoming = allTasks.filter((t) => t.status === 'Open' && t.dueDate > today).length;
      const countOpen = allTasks.filter((t) => t.status === 'Open').length;
      const countDone = allTasks.filter((t) => t.status === 'Done').length;

      container.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 class="h4 fw-bold mb-1">Follow-ups & Outreach Tasks</h1>
            <p class="text-secondary small mb-0">Scheduled client check-ins, swatch dispatches, pricing approvals & contract calls</p>
          </div>
          <div>
            ${
              canCreateTask
                ? `<button type="button" class="btn btn-primary" id="btnOpenNewTaskModal">
                    <i class="bi bi-plus-lg me-1"></i> Schedule Task
                  </button>`
                : '<span class="badge bg-light text-secondary border px-3 py-2"><i class="bi bi-eye me-1"></i> Read-Only</span>'
            }
          </div>
        </div>

        <!-- Quick Filter Chips & Type Controls -->
        <div class="card shadow-sm border-0 mb-4">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <!-- Filter Chips -->
              <div class="filter-chip-group" role="tablist" aria-label="Task Status Filters">
                <button
                  type="button"
                  class="filter-chip task-tab-btn ${viewState.statusTab === 'ALL' ? 'active' : ''}"
                  data-tab="ALL">
                  All Tasks <span class="filter-chip-count">${allTasks.length}</span>
                </button>
                <button
                  type="button"
                  class="filter-chip task-tab-btn ${viewState.statusTab === 'OVERDUE' ? 'active' : ''}"
                  data-tab="OVERDUE">
                  ⚠️ Overdue <span class="filter-chip-count">${countOverdue}</span>
                </button>
                <button
                  type="button"
                  class="filter-chip task-tab-btn ${viewState.statusTab === 'TODAY' ? 'active' : ''}"
                  data-tab="TODAY">
                  Due Today <span class="filter-chip-count">${countToday}</span>
                </button>
                <button
                  type="button"
                  class="filter-chip task-tab-btn ${viewState.statusTab === 'OPEN' ? 'active' : ''}"
                  data-tab="OPEN">
                  Open <span class="filter-chip-count">${countOpen}</span>
                </button>
                <button
                  type="button"
                  class="filter-chip task-tab-btn ${viewState.statusTab === 'UPCOMING' ? 'active' : ''}"
                  data-tab="UPCOMING">
                  Upcoming <span class="filter-chip-count">${countUpcoming}</span>
                </button>
                <button
                  type="button"
                  class="filter-chip task-tab-btn ${viewState.statusTab === 'DONE' ? 'active' : ''}"
                  data-tab="DONE">
                  Completed <span class="filter-chip-count">${countDone}</span>
                </button>
              </div>

              <!-- Activity Type Selector -->
              <div style="min-width: 170px;">
                <label for="taskTypeFilter" class="visually-hidden">Activity Type</label>
                <select id="taskTypeFilter" class="form-select form-select-sm">
                  <option value="ALL" ${viewState.typeFilter === 'ALL' ? 'selected' : ''}>All Activities</option>
                  ${CRM.validators.VALID_TASK_TYPES.map(
                    (t) => `<option value="${t}" ${viewState.typeFilter === t ? 'selected' : ''}>${t}</option>`
                  ).join('')}
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- Task Items -->
        ${
          filteredTasks.length === 0
            ? `
          <div class="card shadow-sm border-0 py-5 text-center">
            <div class="card-body">
              <div class="text-secondary mb-3"><i class="bi bi-check2-circle fs-1"></i></div>
              <h2 class="h5 fw-bold mb-2">No follow-ups in this queue</h2>
              <p class="text-secondary small mb-3">All scheduled tasks for this filter have been completed or none match.</p>
            </div>
          </div>
        `
            : `
          <div class="card shadow-sm border-0">
            <div class="card-body p-0">
              <div class="list-group list-group-flush">
                ${filteredTasks
                  .map((task) => {
                    const isDone = task.status === 'Done';
                    const isOverdue = !isDone && task.dueDate < today;
                    const isToday = !isDone && task.dueDate === today;
                    const canComplete = CRM.can(currentUser, 'complete_task', task);
                    const canDelete = CRM.can(currentUser, 'delete_task', task);
                    const owner = CRM.store.getUser(task.ownerId);
                    const ownerName = owner ? owner.name : task.ownerId;
                    const initials = getInitials(ownerName);
                    const avatarClass = getAvatarClass(ownerName);

                    let relatedIcon = 'bi-link-45deg';
                    let relatedName = 'Unknown';
                    if (task.relatedType === 'lead') {
                      relatedIcon = 'bi-person-badge';
                      const l = CRM.store.getLead(task.relatedId);
                      relatedName = l ? `Lead: ${l.company} (${l.name})` : `Lead #${task.relatedId}`;
                    } else if (task.relatedType === 'deal') {
                      relatedIcon = 'bi-briefcase';
                      const d = CRM.store.getDeal(task.relatedId);
                      relatedName = d ? `Deal: ${d.title} (${d.company})` : `Deal #${task.relatedId}`;
                    }

                    return `
                      <div class="list-group-item p-3 ${isDone ? 'bg-body-tertiary opacity-75' : ''}">
                        <div class="d-flex align-items-center justify-content-between gap-3">
                          <!-- Completion Checkbox & Title -->
                          <div class="d-flex align-items-center gap-3 flex-grow-1">
                            <div class="form-check m-0">
                              <input
                                class="form-check-input task-complete-checkbox"
                                type="checkbox"
                                value=""
                                id="task-chk-${task.id}"
                                data-task-id="${task.id}"
                                ${isDone ? 'checked' : ''}
                                ${!canComplete ? 'disabled' : ''}
                                aria-label="Mark task done: ${CRM.escapeHTML(task.title)}">
                            </div>
                            <div class="flex-grow-1">
                              <label
                                for="task-chk-${task.id}"
                                class="fw-semibold mb-1 d-block text-dark text-break ${isDone ? 'text-decoration-line-through text-secondary' : ''}">
                                ${CRM.escapeHTML(task.title)}
                              </label>

                              <div class="d-flex align-items-center flex-wrap gap-2 text-secondary micro-text">
                                ${getActivityTypeBadge(task.type)}
                                ${getPriorityBadge(task.priority)}
                                <span class="fashion-tag">
                                  <i class="bi ${relatedIcon}"></i> ${CRM.escapeHTML(relatedName)}
                                </span>
                                <span class="d-inline-flex align-items-center gap-1">
                                  <span class="rep-avatar ${avatarClass}" style="width: 18px; height: 18px; font-size: 0.55rem;">${initials}</span>
                                  <span>${CRM.escapeHTML(ownerName.split(' ')[0])}</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          <!-- Due Date Badge & Delete -->
                          <div class="text-end d-flex align-items-center gap-3">
                            <div>
                              <div class="micro-text text-secondary mb-1">Due: ${CRM.formatDate(task.dueDate)}</div>
                              <div>
                                ${
                                  isDone
                                    ? '<span class="badge bg-success-subtle text-success border border-success"><i class="bi bi-check2"></i> Done</span>'
                                    : isOverdue
                                    ? '<span class="badge badge-overdue">⚠️ Overdue</span>'
                                    : isToday
                                    ? '<span class="badge bg-warning-subtle text-warning border border-warning">Due Today</span>'
                                    : '<span class="badge bg-light text-secondary border">Upcoming</span>'
                                }
                              </div>
                            </div>

                            ${
                              CRM.can(currentUser, 'edit_task', task)
                                ? `<button
                                    type="button"
                                    class="btn btn-subtle btn-edit-task p-1 px-2"
                                    data-task-id="${task.id}"
                                    title="Edit task"
                                    aria-label="Edit task">
                                    <i class="bi bi-pencil"></i>
                                  </button>`
                                : ''
                            }
                            ${
                              canDelete
                                ? `<button
                                    type="button"
                                    class="btn btn-subtle text-danger btn-delete-task p-1 px-2"
                                    data-task-id="${task.id}"
                                    title="Delete task (Admin only)"
                                    aria-label="Delete task">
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
            </div>
          </div>
        `
        }
      `;

      // Event handlers
      container.querySelectorAll('.task-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          viewState.statusTab = btn.getAttribute('data-tab');
          CRM.views.tasks.render(container);
        });
      });

      const typeFilter = document.getElementById('taskTypeFilter');
      if (typeFilter) {
        typeFilter.addEventListener('change', (e) => {
          viewState.typeFilter = e.target.value;
          CRM.views.tasks.render(container);
        });
      }
    }
  };
})(window.CRM);
