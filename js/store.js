/**
 * StyleDesk CRM - Store Module
 * Central state container enforcing permissions, validation, and persistence.
 */
window.CRM = window.CRM || {};

(function (CRM) {
  'use strict';

  let state = {
    users: [],
    currentUserId: 'u-priya',
    leads: [],
    deals: [],
    tasks: [],
    theme: 'default',
    storageWarning: null,
    isMemoryMode: false
  };

  const listeners = [];

  function notify(event) {
    listeners.forEach((fn) => {
      try {
        fn(state, event);
      } catch (e) {
        console.error('Store listener error:', e);
      }
    });
  }

  function generateId(prefix, list) {
    let max = 0;
    list.forEach((item) => {
      if (item.id && item.id.startsWith(prefix + '-')) {
        const num = parseInt(item.id.replace(prefix + '-', ''), 10);
        if (!isNaN(num) && num > max) max = num;
      }
    });
    return `${prefix}-${String(max + 1).padStart(3, '0')}`;
  }

  function persist() {
    const res = CRM.storage.save({
      users: state.users,
      leads: state.leads,
      deals: state.deals,
      tasks: state.tasks,
      currentUserId: state.currentUserId,
      theme: state.theme
    });

    if (res.isMemory) {
      state.isMemoryMode = true;
    }
    return res;
  }

  CRM.store = {
    /**
     * Initializes the store from storage or seed.
     */
    init: function () {
      const loadRes = CRM.storage.load();
      const today = CRM.getTodayStr();

      if (loadRes.isCorrupt) {
        state.storageWarning = `Stored data was corrupt or incompatible (${loadRes.error || 'version mismatch'}). Loaded fresh sample data.`;
        const seed = CRM.getSeedData(today);
        state.users = seed.users;
        state.leads = seed.leads;
        state.deals = seed.deals;
        state.tasks = seed.tasks;
        state.currentUserId = 'u-meera';
        state.theme = 'default';
        persist();
      } else if (!loadRes.data) {
        // First load
        const seed = CRM.getSeedData(today);
        state.users = seed.users;
        state.leads = seed.leads;
        state.deals = seed.deals;
        state.tasks = seed.tasks;
        state.currentUserId = 'u-meera';
        state.theme = 'default';
        if (loadRes.isFallback) {
          state.isMemoryMode = true;
          state.storageWarning = 'LocalStorage is unavailable in this environment. Running in-memory (changes will not persist across reloads).';
        }
        persist();
      } else {
        // Loaded cleanly
        state.users = loadRes.data.users || [];
        state.leads = loadRes.data.leads || [];
        state.deals = loadRes.data.deals || [];
        state.tasks = loadRes.data.tasks || [];
        state.currentUserId = loadRes.data.currentUserId || 'u-meera';
        state.theme = loadRes.data.theme || 'default';
        if (loadRes.isFallback) {
          state.isMemoryMode = true;
          state.storageWarning = 'Running in in-memory mode. Changes will not be saved across sessions.';
        }
      }

      notify({ type: 'init' });
      return state;
    },

    subscribe: function (fn) {
      if (typeof fn === 'function') {
        listeners.push(fn);
      }
      return function unsubscribe() {
        const idx = listeners.indexOf(fn);
        if (idx !== -1) listeners.splice(idx, 1);
      };
    },

    getState: function () {
      return state;
    },

    getStorageStatus: function () {
      return {
        warning: state.storageWarning,
        isMemoryMode: state.isMemoryMode
      };
    },

    dismissStorageWarning: function () {
      state.storageWarning = null;
      notify({ type: 'warning_dismissed' });
    },

    // ----------------- USER CONTEXT -----------------
    getCurrentUser: function () {
      const user = state.users.find((u) => u.id === state.currentUserId);
      return user || state.users[0] || { id: 'u-priya', name: 'Priya Sharma', role: 'Sales Rep' };
    },

    setCurrentUser: function (userId) {
      const found = state.users.find((u) => u.id === userId);
      if (!found) {
        return { ok: false, error: 'User not found.' };
      }
      state.currentUserId = userId;
      persist();
      notify({ type: 'user_switched', user: found });
      return { ok: true, user: found };
    },

    getUsers: function () {
      return [...state.users];
    },

    getUser: function (id) {
      return state.users.find((u) => u.id === id) || null;
    },

    // ----------------- THEME -----------------
    getTheme: function () {
      return state.theme || 'default';
    },

    setTheme: function (themeName) {
      state.theme = themeName;
      persist();
      notify({ type: 'theme_changed', theme: themeName });
      return { ok: true, theme: themeName };
    },

    // ----------------- LEADS -----------------
    /**
     * Gets leads visible to the current active user.
     */
    getLeads: function () {
      const user = this.getCurrentUser();
      return state.leads.filter((lead) => CRM.can(user, 'view_lead', lead));
    },

    getAllLeads: function () {
      return [...state.leads];
    },

    getLead: function (id) {
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return null;
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'view_lead', lead)) return null;
      return lead;
    },

    getLinkedDealsForLead: function (leadId) {
      return state.deals.filter((d) => d.leadId === leadId);
    },

    createLead: function (leadInput) {
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'create_lead')) {
        return { ok: false, error: 'Permission denied: Cannot create leads.' };
      }

      // Assign owner: Sales Rep assigns to self; Account Manager can assign or default to self
      const ownerId = user.role === 'Sales Rep' ? user.id : (leadInput.ownerId || user.id);

      const candidate = {
        name: leadInput.name,
        company: leadInput.company,
        email: leadInput.email || '',
        phone: leadInput.phone || '',
        source: leadInput.source || 'Website',
        leadType: leadInput.leadType || 'Bulk/Corporate order',
        productInterest: leadInput.productInterest || 'T-shirts',
        estimatedQty: leadInput.estimatedQty !== '' && leadInput.estimatedQty !== undefined ? Number(leadInput.estimatedQty) : 0,
        status: leadInput.status || 'New',
        ownerId: ownerId,
        createdAt: leadInput.createdAt || CRM.getTodayStr()
      };

      const validation = CRM.validators.validateLead(candidate);
      if (!validation.valid) {
        return { ok: false, error: 'Validation failed', errors: validation.errors };
      }

      candidate.id = generateId('L', state.leads);
      state.leads.push(candidate);
      persist();
      notify({ type: 'lead_created', lead: candidate });
      return { ok: true, lead: candidate };
    },

    updateLead: function (id, updates) {
      const user = this.getCurrentUser();
      const idx = state.leads.findIndex((l) => l.id === id);
      if (idx === -1) {
        return { ok: false, error: 'Lead not found.' };
      }

      const existing = state.leads[idx];
      if (!CRM.can(user, 'edit_lead', existing)) {
        return { ok: false, error: 'Permission denied: Cannot edit this lead.' };
      }

      const merged = {
        ...existing,
        ...updates,
        id: existing.id,
        createdAt: existing.createdAt
      };

      // Sales rep cannot reassign ownership
      if (user.role === 'Sales Rep') {
        merged.ownerId = existing.ownerId;
      }

      const validation = CRM.validators.validateLead(merged);
      if (!validation.valid) {
        return { ok: false, error: 'Validation failed', errors: validation.errors };
      }

      state.leads[idx] = merged;
      persist();
      notify({ type: 'lead_updated', lead: merged });
      return { ok: true, lead: merged };
    },

    deleteLead: function (id) {
      const user = this.getCurrentUser();
      const idx = state.leads.findIndex((l) => l.id === id);
      if (idx === -1) {
        return { ok: false, error: 'Lead not found.' };
      }

      const target = state.leads[idx];
      if (!CRM.can(user, 'delete_lead', target)) {
        return { ok: false, error: 'Permission denied: Only Account Managers can delete leads.' };
      }

      // Detach linked deals
      let affectedDealsCount = 0;
      state.deals.forEach((deal) => {
        if (deal.leadId === id) {
          deal.leadId = null;
          affectedDealsCount++;
        }
      });

      // Remove any related tasks
      state.tasks = state.tasks.filter((t) => !(t.relatedType === 'lead' && t.relatedId === id));

      state.leads.splice(idx, 1);
      persist();
      notify({ type: 'lead_deleted', leadId: id, affectedDeals: affectedDealsCount });
      return { ok: true, affectedDeals: affectedDealsCount };
    },

    /**
     * Converts a Qualified lead to a new Prospecting Deal atomically.
     */
    convertLead: function (leadId, dealData) {
      const user = this.getCurrentUser();
      const lead = state.leads.find((l) => l.id === leadId);
      if (!lead) {
        return { ok: false, error: 'Lead not found.' };
      }

      if (!CRM.can(user, 'convert_lead', lead)) {
        if (lead.status !== 'Qualified') {
          return { ok: false, error: 'Only leads with "Qualified" status can be converted into deals.' };
        }
        return { ok: false, error: 'Permission denied: Cannot convert this lead.' };
      }

      // Candidate deal
      const candidateDeal = {
        title: dealData.title || `${lead.company} - ${lead.productInterest} Order`,
        company: lead.company,
        contactName: lead.name,
        productCategory: dealData.productCategory || lead.productInterest || 'T-shirts',
        collection: dealData.collection || 'General Capsule 26',
        quantity: dealData.quantity !== undefined ? Number(dealData.quantity) : (lead.estimatedQty || 100),
        value: dealData.value !== undefined ? Number(dealData.value) : 100000,
        stage: 'Prospecting',
        ownerId: lead.ownerId,
        leadId: lead.id,
        priority: dealData.priority || 'Medium',
        expectedClose: dealData.expectedClose || CRM.getTodayStr(),
        closedAt: null,
        lostReason: null
      };

      const dealVal = CRM.validators.validateDeal(candidateDeal);
      if (!dealVal.valid) {
        return { ok: false, error: 'Validation failed on new deal', errors: dealVal.errors };
      }

      candidateDeal.id = generateId('D', state.deals);

      // Mutate lead status to Converted atomically
      lead.status = 'Converted';
      state.deals.push(candidateDeal);

      persist();
      notify({ type: 'lead_converted', lead, deal: candidateDeal });
      return { ok: true, lead, deal: candidateDeal };
    },

    // ----------------- DEALS -----------------
    getDeals: function () {
      const user = this.getCurrentUser();
      return state.deals.filter((deal) => CRM.can(user, 'view_deal', deal));
    },

    getAllDeals: function () {
      return [...state.deals];
    },

    getDeal: function (id) {
      const deal = state.deals.find((d) => d.id === id);
      if (!deal) return null;
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'view_deal', deal)) return null;
      return deal;
    },

    createDeal: function (dealInput) {
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'create_deal')) {
        return { ok: false, error: 'Permission denied: Cannot create deals.' };
      }

      const ownerId = user.role === 'Sales Rep' ? user.id : (dealInput.ownerId || user.id);

      const candidate = {
        title: dealInput.title,
        company: dealInput.company,
        contactName: dealInput.contactName || '',
        productCategory: dealInput.productCategory || 'T-shirts',
        collection: dealInput.collection || 'General 26',
        quantity: Number(dealInput.quantity) || 0,
        value: Number(dealInput.value) || 0,
        stage: dealInput.stage || 'Prospecting',
        ownerId: ownerId,
        leadId: dealInput.leadId || null,
        priority: dealInput.priority || 'Medium',
        expectedClose: dealInput.expectedClose || CRM.getTodayStr(),
        closedAt: dealInput.stage === 'Won' || dealInput.stage === 'Lost' ? CRM.getTodayStr() : null,
        lostReason: dealInput.stage === 'Lost' ? (dealInput.lostReason || '').trim() : null
      };

      const validation = CRM.validators.validateDeal(candidate);
      if (!validation.valid) {
        return { ok: false, error: 'Validation failed', errors: validation.errors };
      }

      candidate.id = generateId('D', state.deals);
      state.deals.push(candidate);
      persist();
      notify({ type: 'deal_created', deal: candidate });
      return { ok: true, deal: candidate };
    },

    updateDeal: function (id, updates) {
      const user = this.getCurrentUser();
      const idx = state.deals.findIndex((d) => d.id === id);
      if (idx === -1) {
        return { ok: false, error: 'Deal not found.' };
      }

      const existing = state.deals[idx];
      if (!CRM.can(user, 'edit_deal', existing)) {
        if (existing.stage === 'Won' || existing.stage === 'Lost') {
          return { ok: false, error: 'Closed deals are read-only. Reopen the deal to make changes.' };
        }
        return { ok: false, error: 'Permission denied: Cannot edit this deal.' };
      }

      const merged = {
        ...existing,
        ...updates,
        id: existing.id
      };

      if (user.role === 'Sales Rep') {
        merged.ownerId = existing.ownerId;
      }

      const validation = CRM.validators.validateDeal(merged);
      if (!validation.valid) {
        return { ok: false, error: 'Validation failed', errors: validation.errors };
      }

      state.deals[idx] = merged;
      persist();
      notify({ type: 'deal_updated', deal: merged });
      return { ok: true, deal: merged };
    },

    /**
     * Moves deal stage with strict workflow guards.
     */
    moveDealStage: function (id, newStage, lostReason) {
      const user = this.getCurrentUser();
      const deal = state.deals.find((d) => d.id === id);
      if (!deal) {
        return { ok: false, error: 'Deal not found.' };
      }

      // Check move permission
      if (!CRM.can(user, 'move_deal_stage', deal)) {
        if (deal.stage === 'Won' || deal.stage === 'Lost') {
          return { ok: false, error: 'Deal is closed and read-only. An Account Manager must reopen it first.' };
        }
        return { ok: false, error: 'Permission denied: Cannot move this deal stage.' };
      }

      if (deal.stage === newStage) {
        return { ok: true, deal };
      }

      const today = CRM.getTodayStr();

      // Guard Lost reason
      if (newStage === 'Lost') {
        const reason = (lostReason || '').trim();
        if (!reason || reason.length < 3) {
          return { ok: false, error: 'A lost reason of at least 3 characters is required to mark a deal as Lost.' };
        }
        deal.stage = 'Lost';
        deal.closedAt = today;
        deal.lostReason = reason;
      } else if (newStage === 'Won') {
        deal.stage = 'Won';
        deal.closedAt = today;
        deal.lostReason = null;
      } else {
        deal.stage = newStage;
        deal.closedAt = null;
        deal.lostReason = null;
      }

      persist();
      notify({ type: 'deal_stage_moved', deal });
      return { ok: true, deal };
    },

    reopenDeal: function (id) {
      const user = this.getCurrentUser();
      const deal = state.deals.find((d) => d.id === id);
      if (!deal) {
        return { ok: false, error: 'Deal not found.' };
      }

      if (!CRM.can(user, 'reopen_deal', deal)) {
        return { ok: false, error: 'Permission denied: Only Account Managers can reopen closed deals.' };
      }

      deal.stage = 'Negotiation';
      deal.closedAt = null;
      deal.lostReason = null;

      persist();
      notify({ type: 'deal_reopened', deal });
      return { ok: true, deal };
    },

    deleteDeal: function (id) {
      const user = this.getCurrentUser();
      const idx = state.deals.findIndex((d) => d.id === id);
      if (idx === -1) {
        return { ok: false, error: 'Deal not found.' };
      }

      const target = state.deals[idx];
      if (!CRM.can(user, 'delete_deal', target)) {
        return { ok: false, error: 'Permission denied: Only Account Managers can delete deals.' };
      }

      // Detach any tasks related to this deal
      state.tasks = state.tasks.filter((t) => !(t.relatedType === 'deal' && t.relatedId === id));

      state.deals.splice(idx, 1);
      persist();
      notify({ type: 'deal_deleted', dealId: id });
      return { ok: true };
    },

    // ----------------- TASKS -----------------
    getTasks: function () {
      const user = this.getCurrentUser();
      return state.tasks.filter((task) => CRM.can(user, 'view_task', task));
    },

    getAllTasks: function () {
      return [...state.tasks];
    },

    getTask: function (id) {
      const task = state.tasks.find((t) => t.id === id);
      if (!task) return null;
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'view_task', task)) return null;
      return task;
    },

    createTask: function (taskInput) {
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'create_task')) {
        return { ok: false, error: 'Permission denied: Cannot create tasks.' };
      }

      const ownerId = user.role === 'Sales Rep' ? user.id : (taskInput.ownerId || user.id);

      const candidate = {
        title: taskInput.title,
        type: taskInput.type || 'Call',
        priority: ['High', 'Medium', 'Low'].includes(taskInput.priority) ? taskInput.priority : 'Medium',
        relatedType: taskInput.relatedType || 'lead',
        relatedId: taskInput.relatedId,
        ownerId: ownerId,
        dueDate: taskInput.dueDate || CRM.getTodayStr(),
        status: taskInput.status || 'Open'
      };

      const validation = CRM.validators.validateTask(candidate);
      if (!validation.valid) {
        return { ok: false, error: 'Validation failed', errors: validation.errors };
      }

      candidate.id = generateId('T', state.tasks);
      state.tasks.push(candidate);
      persist();
      notify({ type: 'task_created', task: candidate });
      return { ok: true, task: candidate };
    },

    updateTask: function (id, updates) {
      const user = this.getCurrentUser();
      const existing = state.tasks.find((task) => task.id === id);
      if (!existing) {
        return { ok: false, error: 'Task not found.' };
      }

      if (!CRM.can(user, 'edit_task', existing)) {
        return { ok: false, error: 'Permission denied: Cannot edit this task.' };
      }

      const merged = {
        ...existing,
        ...updates,
        id: existing.id,
        ownerId: user.role === 'Sales Rep' ? existing.ownerId : (updates.ownerId || existing.ownerId)
      };
      const validation = CRM.validators.validateTask(merged);
      if (!validation.valid) {
        return { ok: false, error: 'Validation failed', errors: validation.errors };
      }

      Object.assign(existing, merged);
      persist();
      notify({ type: 'task_updated', task: merged });
      return { ok: true, task: merged };
    },

    completeTask: function (id, isDone) {
      const user = this.getCurrentUser();
      const task = state.tasks.find((t) => t.id === id);
      if (!task) {
        return { ok: false, error: 'Task not found.' };
      }

      if (!CRM.can(user, 'complete_task', task)) {
        return { ok: false, error: 'Permission denied: Cannot modify this task.' };
      }

      task.status = isDone ? 'Done' : 'Open';
      persist();
      notify({ type: 'task_status_changed', task });
      return { ok: true, task };
    },

    deleteTask: function (id) {
      const user = this.getCurrentUser();
      const idx = state.tasks.findIndex((t) => t.id === id);
      if (idx === -1) {
        return { ok: false, error: 'Task not found.' };
      }

      const task = state.tasks[idx];
      if (!CRM.can(user, 'delete_task', task)) {
        return { ok: false, error: 'Permission denied: Only Account Managers can delete tasks.' };
      }

      state.tasks.splice(idx, 1);
      persist();
      notify({ type: 'task_deleted', taskId: id });
      return { ok: true };
    },

    // ----------------- SYSTEM & EXPORT -----------------
    resetSampleData: function () {
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'reset_data')) {
        return { ok: false, error: 'Permission denied: Only Account Managers can reset sample data.' };
      }

      const seed = CRM.getSeedData(CRM.getTodayStr());
      state.users = seed.users;
      state.leads = seed.leads;
      state.deals = seed.deals;
      state.tasks = seed.tasks;
      state.storageWarning = null;
      persist();
      notify({ type: 'data_reset' });
      return { ok: true };
    },

    importData: function (parsed) {
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'reset_data')) {
        return { ok: false, error: 'Permission denied: Only Account Managers can import data.' };
      }
      if (!parsed || parsed.version !== 1) {
        return { ok: false, error: 'Unsupported or missing data version. Expected version 1.' };
      }

      const arrayNames = ['users', 'leads', 'deals', 'tasks'];
      for (const name of arrayNames) {
        if (!Array.isArray(parsed[name])) {
          return { ok: false, error: `Import data must include a ${name} array.` };
        }
      }

      const validRoles = ['Sales Rep', 'Account Manager', 'Customer Success'];
      if (parsed.users.some((item) => !item || typeof item !== 'object' || !item.id || !item.name || !validRoles.includes(item.role))) {
        return { ok: false, error: 'Imported users contain an invalid record.' };
      }
      const validators = [
        ['leads', CRM.validators.validateLead],
        ['deals', CRM.validators.validateDeal],
        ['tasks', CRM.validators.validateTask]
      ];
      for (const [name, validate] of validators) {
        const invalidIndex = parsed[name].findIndex((item) => !item || typeof item !== 'object' || !item.id || !validate(item).valid);
        if (invalidIndex !== -1) {
          return { ok: false, error: `Imported ${name} contain an invalid record at row ${invalidIndex + 1}.` };
        }
      }

      const importedUserIds = new Set(parsed.users.map((item) => item.id));
      const ownerRecords = [...parsed.leads, ...parsed.deals, ...parsed.tasks];
      if (ownerRecords.some((item) => !importedUserIds.has(item.ownerId))) {
        return { ok: false, error: 'Imported records reference a user that is not included in the users array.' };
      }

      state.users = parsed.users;
      state.leads = parsed.leads;
      state.deals = parsed.deals;
      state.tasks = parsed.tasks;
      if (!importedUserIds.has(state.currentUserId)) {
        state.currentUserId = parsed.users.find((item) => item.role === 'Account Manager')?.id || parsed.users[0]?.id;
      }
      state.storageWarning = null;
      persist();
      notify({ type: 'data_imported' });
      return { ok: true };
    },

    exportData: function () {
      const user = this.getCurrentUser();
      if (!CRM.can(user, 'export_data')) {
        return { ok: false, error: 'Permission denied: Only Account Managers can export data.' };
      }

      return {
        ok: true,
        data: {
          version: 1,
          exportedAt: new Date().toISOString(),
          users: state.users,
          leads: state.leads,
          deals: state.deals,
          tasks: state.tasks
        }
      };
    }
  };
})(window.CRM);
