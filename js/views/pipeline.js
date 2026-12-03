/**
 * StyleDesk CRM - Pipeline Kanban Board View
 * Human-crafted 5-stage apparel deal pipeline inspired by Linear and Attio.
 * Features drag-and-drop, accessible stage selects, fashion drop tags,
 * tabular INR values, rep avatar chips, and Account Manager reopen flows.
 */
window.CRM = window.CRM || {};
window.CRM.views = window.CRM.views || {};

(function (CRM) {
  'use strict';

  const STAGES = ['Prospecting', 'Proposal', 'Negotiation', 'Won', 'Lost'];

  const STAGE_DOT_CLASSES = {
    Prospecting: 'dot-prospecting',
    Proposal: 'dot-proposal',
    Negotiation: 'dot-negotiation',
    Won: 'dot-won',
    Lost: 'dot-lost'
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

  CRM.views.pipeline = {
    render: function (container) {
      if (!container) return;

      const currentUser = CRM.store.getCurrentUser();
      const deals = CRM.store.getDeals();
      const canCreateDeal = CRM.can(currentUser, 'create_deal');

      const totalOpenPipeline = deals
        .filter((d) => d.stage !== 'Won' && d.stage !== 'Lost')
        .reduce((sum, d) => sum + (Number(d.value) || 0), 0);

      container.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 class="h4 fw-bold mb-1">Deal Pipeline Board</h1>
            <p class="text-secondary small mb-0">Production runs, drop timelines & order value across deal stages</p>
          </div>
          <div class="d-flex align-items-center gap-2">
            <span class="badge bg-light text-dark border px-3 py-2 tabular-nums">
              Open Pipeline: <strong>${CRM.formatCurrency(totalOpenPipeline)}</strong>
            </span>
            ${
              canCreateDeal
                ? `<button type="button" class="btn btn-primary" id="btnOpenNewDealModal">
                    <i class="bi bi-plus-lg me-1"></i> Create Deal
                  </button>`
                : '<span class="badge bg-light text-secondary border px-3 py-2"><i class="bi bi-eye me-1"></i> Read-Only</span>'
            }
          </div>
        </div>

        <!-- Kanban Board Grid -->
        <div class="pipeline-board-container">
          <div class="pipeline-columns-row">
            ${STAGES.map((stage) => {
              const stageDeals = deals.filter((d) => d.stage === stage);
              const stageValue = stageDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
              const dotClass = STAGE_DOT_CLASSES[stage] || 'dot-prospecting';

              return `
                <div class="pipeline-column" data-stage="${CRM.escapeHTML(stage)}">
                  <!-- Column Header -->
                  <div class="pipeline-column-header">
                    <div class="d-flex justify-content-between align-items-center">
                      <div class="d-flex align-items-center gap-2">
                        <span class="stage-header-dot ${dotClass}"></span>
                        <h2 class="h6 fw-bold mb-0 text-uppercase tracking-wider small">${CRM.escapeHTML(stage)}</h2>
                      </div>
                      <span class="badge bg-light text-secondary border rounded-pill tabular-nums">${stageDeals.length}</span>
                    </div>
                    <div class="pipeline-column-value mt-1 tabular-nums">
                      ${CRM.formatCurrency(stageValue)}
                    </div>
                  </div>

                  <!-- Column Drop Zone / Card List -->
                  <div class="pipeline-card-list" data-stage="${CRM.escapeHTML(stage)}" role="region" aria-label="${CRM.escapeHTML(stage)} deals">
                    ${
                      stageDeals.length === 0
                        ? `<div class="pipeline-empty-zone">No deals in ${CRM.escapeHTML(stage)}</div>`
                        : stageDeals
                            .map((deal) => {
                              const isClosed = deal.stage === 'Won' || deal.stage === 'Lost';
                              const canMove = CRM.can(currentUser, 'move_deal_stage', deal);
                              const canEdit = CRM.can(currentUser, 'edit_deal', deal);
                              const canDelete = CRM.can(currentUser, 'delete_deal', deal);
                              const canReopen = CRM.can(currentUser, 'reopen_deal', deal);
                              const owner = CRM.store.getUser(deal.ownerId);
                              const ownerName = owner ? owner.name : deal.ownerId;
                              const ownerInitials = getInitials(ownerName);
                              const avatarClass = getAvatarClass(ownerName);

                              const priorityBadge =
                                deal.priority === 'High'
                                  ? 'badge-priority-high'
                                  : deal.priority === 'Medium'
                                  ? 'badge-priority-medium'
                                  : 'badge-priority-low';

                              return `
                        <div
                          class="card deal-card shadow-sm border-0 ${isClosed ? 'deal-closed' : ''}"
                          id="deal-${deal.id}"
                          data-deal-id="${deal.id}"
                          ${canMove && !isClosed ? 'draggable="true"' : 'draggable="false"'}>
                          <div class="card-body p-3">
                            <!-- Header: Title & Priority -->
                            <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                              <h3 class="h6 fw-bold mb-0 text-dark text-break" style="font-size: 0.9rem;">
                                ${CRM.escapeHTML(deal.title)}
                              </h3>
                              <span class="badge ${priorityBadge}">${CRM.escapeHTML(deal.priority || 'Medium')}</span>
                            </div>

                            <!-- Company -->
                            <div class="text-secondary small fw-medium mb-2 d-flex align-items-center gap-1">
                              <i class="bi bi-buildings"></i>
                              <span>${CRM.escapeHTML(deal.company)}</span>
                            </div>

                            <!-- Apparel Specs / Drop Tags -->
                            <div class="d-flex flex-wrap gap-1 mb-2">
                              <span class="fashion-tag">
                                <i class="bi bi-tag"></i> ${CRM.escapeHTML(deal.productCategory || 'Apparel')}
                              </span>
                              ${
                                deal.collection
                                  ? `<span class="fashion-tag">${CRM.escapeHTML(deal.collection)}</span>`
                                  : ''
                              }
                              ${
                                deal.quantity
                                  ? `<span class="fashion-tag tabular-nums">${deal.quantity.toLocaleString('en-IN')} pcs</span>`
                                  : ''
                              }
                            </div>

                            <!-- Value & Dates -->
                            <div class="d-flex justify-content-between align-items-baseline mb-2 pt-1 border-top">
                              <div class="h6 fw-bold text-success mb-0 tabular-nums">
                                ${CRM.formatCurrency(deal.value)}
                              </div>
                              <div class="micro-text text-secondary">
                                ${
                                  isClosed
                                    ? `Closed: ${CRM.formatDate(deal.closedAt)}`
                                    : `Target: ${CRM.formatDate(deal.expectedClose)}`
                                }
                              </div>
                            </div>

                            <!-- Lost Reason callout if lost -->
                            ${
                              deal.stage === 'Lost' && deal.lostReason
                                ? `
                              <div class="alert alert-danger p-2 micro-text mb-2 rounded-2">
                                <strong>Reason:</strong> ${CRM.escapeHTML(deal.lostReason)}
                              </div>
                            `
                                : ''
                            }

                            <!-- Card Footer: Owner & Stage Selector -->
                            <div class="d-flex justify-content-between align-items-center pt-2 border-top mt-2">
                              <!-- Owner Avatar Chip -->
                              <div class="d-flex align-items-center gap-1" title="Owner: ${CRM.escapeHTML(ownerName)}">
                                <span class="rep-avatar ${avatarClass}">${ownerInitials}</span>
                                <span class="micro-text text-secondary">${CRM.escapeHTML(ownerName.split(' ')[0])}</span>
                              </div>

                              <!-- Stage Selector -->
                              <div>
                                <label for="select-stage-${deal.id}" class="visually-hidden">Stage</label>
                                <select
                                  id="select-stage-${deal.id}"
                                  class="form-select deal-stage-select stage-select-pill"
                                  data-deal-id="${deal.id}"
                                  ${!canMove || isClosed ? 'disabled' : ''}
                                  title="Change stage">
                                  ${STAGES.map(
                                    (s) => `<option value="${s}" ${deal.stage === s ? 'selected' : ''}>${s}</option>`
                                  ).join('')}
                                </select>
                              </div>
                            </div>

                            <!-- Actions Row (Reopen, Edit, Delete) -->
                            ${
                              canReopen || canEdit || canDelete
                                ? `
                              <div class="d-flex justify-content-between align-items-center mt-2 pt-1 border-top">
                                <div>
                                  ${
                                    canReopen
                                      ? `<button
                                          type="button"
                                          class="btn btn-subtle text-warning btn-reopen-deal p-1 px-2"
                                          data-deal-id="${deal.id}">
                                          <i class="bi bi-arrow-counterclockwise me-1"></i> Reopen
                                        </button>`
                                      : ''
                                  }
                                </div>
                                <div class="d-flex align-items-center gap-1">
                                  ${
                                    canEdit && !isClosed
                                      ? `<button
                                          type="button"
                                          class="btn btn-subtle btn-edit-deal p-1 px-2"
                                          data-deal-id="${deal.id}"
                                          title="Edit deal">
                                          <i class="bi bi-pencil"></i>
                                        </button>`
                                      : ''
                                  }
                                  ${
                                    canDelete
                                      ? `<button
                                          type="button"
                                          class="btn btn-subtle text-danger btn-delete-deal p-1 px-2"
                                          data-deal-id="${deal.id}"
                                          title="Delete deal (Admin only)">
                                          <i class="bi bi-trash"></i>
                                        </button>`
                                      : ''
                                  }
                                </div>
                              </div>
                            `
                                : ''
                            }
                          </div>
                        </div>
                      `;
                            })
                            .join('')
                    }
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      // Setup Drag and Drop Handlers
      setupDragAndDrop(container);
    }
  };

  function setupDragAndDrop(container) {
    let draggedDealId = null;

    const cards = container.querySelectorAll('.deal-card[draggable="true"]');
    cards.forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        draggedDealId = card.getAttribute('data-deal-id');
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', draggedDealId);
        e.dataTransfer.effectAllowed = 'move';
      });

      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        draggedDealId = null;
        container.querySelectorAll('.pipeline-card-list').forEach((zone) => {
          zone.classList.remove('drag-over');
        });
      });
    });

    const dropZones = container.querySelectorAll('.pipeline-card-list');
    dropZones.forEach((zone) => {
      zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        zone.classList.add('drag-over');
      });

      zone.addEventListener('dragleave', (e) => {
        if (!zone.contains(e.relatedTarget)) {
          zone.classList.remove('drag-over');
        }
      });

      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        const dealId = e.dataTransfer.getData('text/plain') || draggedDealId;
        const targetStage = zone.getAttribute('data-stage');

        if (dealId && targetStage) {
          handleStageTransition(dealId, targetStage);
        }
      });
    });
  }

  function handleStageTransition(dealId, newStage) {
    const deal = CRM.store.getDeal(dealId);
    if (!deal) return;

    if (deal.stage === newStage) return;

    if (newStage === 'Lost') {
      // Trigger Lost Reason Modal
      CRM.app.openLostReasonModal(dealId, (reason) => {
        const res = CRM.store.moveDealStage(dealId, 'Lost', reason);
        if (!res.ok) {
          CRM.app.showToast(res.error || 'Failed to update deal to Lost', 'danger');
        } else {
          CRM.app.showToast('Deal moved to Lost.', 'warning');
        }
      }, () => {
        const stageSelect = document.getElementById('select-stage-' + dealId);
        if (stageSelect) stageSelect.value = deal.stage;
      });
    } else {
      const res = CRM.store.moveDealStage(dealId, newStage);
      if (!res.ok) {
        CRM.app.showToast(res.error || 'Stage change rejected', 'danger');
      } else {
        CRM.app.showToast(`Deal moved to ${newStage}.`, 'success');
      }
    }
  }

  // Export helper for select change
  CRM.views.pipeline.handleStageSelectChange = function (dealId, newStage) {
    handleStageTransition(dealId, newStage);
  };
})(window.CRM);
