/**
 * StyleDesk CRM - Permissions Module
 * Single authority permission check: can(user, action, record)
 */
window.CRM = window.CRM || {};

(function (CRM) {
  'use strict';

  /**
   * Unified permission evaluator.
   * Used identically by the UI layer and the Data Store.
   *
   * @param {Object} user - The acting user { id, name, role }
   * @param {string} action - Action identifier
   * @param {Object} [record] - The entity record being acted upon (lead, deal, task)
   * @returns {boolean}
   */
  CRM.can = function (user, action, record) {
    if (!user || !user.role) {
      return false;
    }

    const role = user.role;
    const isSales = role === 'Sales Rep';
    const isAdmin = role === 'Account Manager';
    const isCS = role === 'Customer Success';

    // Quick guard: Customer Success is strictly read-only
    if (isCS) {
      if (
        action === 'view_lead' ||
        action === 'view_deal' ||
        action === 'view_task' ||
        action === 'view_dashboard'
      ) {
        return true;
      }
      return false;
    }

    switch (action) {
      // ----------------- VIEW ACTIONS -----------------
      case 'view_lead':
      case 'view_deal':
      case 'view_task':
        if (isAdmin) return true;
        if (isSales) {
          if (!record) return true; // generic listing access
          return record.ownerId === user.id;
        }
        return false;

      case 'view_dashboard':
        return true;

      // ----------------- CREATE ACTIONS -----------------
      case 'create_lead':
      case 'create_deal':
      case 'create_task':
        return isSales || isAdmin;

      // ----------------- EDIT / MUTATE ACTIONS -----------------
      case 'edit_lead':
      case 'change_lead_status':
        if (isAdmin) return true;
        if (isSales) {
          return Boolean(record && record.ownerId === user.id);
        }
        return false;

      case 'convert_lead':
        // Must be Qualified to convert
        if (!record || record.status !== 'Qualified') {
          return false;
        }
        if (isAdmin) return true;
        if (isSales) {
          return record.ownerId === user.id;
        }
        return false;

      case 'edit_deal':
        // Closed deals are read-only except via reopen
        if (record && (record.stage === 'Won' || record.stage === 'Lost')) {
          return false;
        }
        if (isAdmin) return true;
        if (isSales) {
          return Boolean(record && record.ownerId === user.id);
        }
        return false;

      case 'move_deal_stage':
        // Closed deals cannot directly transition to another stage without reopen
        if (record && (record.stage === 'Won' || record.stage === 'Lost')) {
          return false;
        }
        if (isAdmin) return true;
        if (isSales) {
          return Boolean(record && record.ownerId === user.id);
        }
        return false;

      case 'reopen_deal':
        // Only Account Manager can reopen deals, and only if they are Won or Lost
        if (!isAdmin) return false;
        if (!record) return true;
        return record.stage === 'Won' || record.stage === 'Lost';

      case 'edit_task':
      case 'complete_task':
        if (isAdmin) return true;
        if (isSales) {
          return Boolean(record && record.ownerId === user.id);
        }
        return false;

      // ----------------- DESTRUCTIVE & ADMIN ACTIONS -----------------
      case 'delete_lead':
      case 'delete_deal':
      case 'delete_task':
      case 'reset_data':
      case 'export_data':
        return isAdmin;

      default:
        return false;
    }
  };
})(window.CRM);
