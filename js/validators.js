/**
 * StyleDesk CRM - Validators Module
 * Pure validation functions returning structured validation errors.
 */
window.CRM = window.CRM || {};

(function (CRM) {
  'use strict';

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

  const VALID_SOURCES = ['Website', 'Instagram', 'Referral', 'Pop-up event', 'Cold outreach', 'Other'];
  const VALID_LEAD_TYPES = [
    'Bulk/Corporate order',
    'Creator/Influencer collab',
    'Wholesale/Retail partner',
    'College/Campus merch',
    'Pop-culture licensing collab',
    'Marketplace partner'
  ];
  const VALID_PRODUCT_CATEGORIES = ['T-shirts', 'Shirts', 'Jeans', 'Joggers', 'Hoodies', 'Accessories'];
  const VALID_LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Unqualified', 'Converted'];
  const VALID_DEAL_STAGES = ['Prospecting', 'Proposal', 'Negotiation', 'Won', 'Lost'];
  const VALID_TASK_TYPES = ['Call', 'WhatsApp', 'Email', 'Sample dispatch', 'Meeting'];

  CRM.validators = {
    VALID_SOURCES,
    VALID_LEAD_TYPES,
    VALID_PRODUCT_CATEGORIES,
    VALID_LEAD_STATUSES,
    VALID_DEAL_STAGES,
    VALID_TASK_TYPES,

    /**
     * Validates a Lead record.
     * @param {Object} data
     * @returns {{ valid: boolean, errors: Object }}
     */
    validateLead: function (data) {
      const errors = {};

      // Name: 2 - 80 chars
      const name = (data.name || '').trim();
      if (!name) {
        errors.name = 'Contact name is required.';
      } else if (name.length < 2 || name.length > 80) {
        errors.name = 'Contact name must be between 2 and 80 characters.';
      }

      // Company: required
      const company = (data.company || '').trim();
      if (!company) {
        errors.company = 'Company name is required.';
      } else if (company.length > 100) {
        errors.company = 'Company name cannot exceed 100 characters.';
      }

      // At least one of email / phone
      const email = (data.email || '').trim();
      const rawPhone = (data.phone || '').trim();
      const phoneDigits = rawPhone.replace(/[\s\-\+\(\)]/g, '');

      if (!email && !rawPhone) {
        errors.email = 'At least one of Email or Phone must be provided.';
        errors.phone = 'At least one of Email or Phone must be provided.';
      } else {
        if (email && !EMAIL_REGEX.test(email)) {
          errors.email = 'Please enter a valid email address.';
        }
        if (rawPhone) {
          if (!/^\d+$/.test(phoneDigits) || phoneDigits.length < 7 || phoneDigits.length > 15) {
            errors.phone = 'Phone number must be between 7 and 15 digits.';
          }
        }
      }

      // Lead Type
      if (data.leadType && !VALID_LEAD_TYPES.includes(data.leadType)) {
        errors.leadType = 'Select a valid fashion lead type.';
      }

      // Product Interest
      if (data.productInterest && !VALID_PRODUCT_CATEGORIES.includes(data.productInterest)) {
        errors.productInterest = 'Select a valid product interest category.';
      }

      // Estimated Quantity: optional, >= 0
      if (data.estimatedQty !== undefined && data.estimatedQty !== '' && data.estimatedQty !== null) {
        const qty = Number(data.estimatedQty);
        if (isNaN(qty) || qty < 0 || !Number.isInteger(qty)) {
          errors.estimatedQty = 'Estimated quantity must be a non-negative whole number.';
        }
      }

      // Status
      if (data.status && !VALID_LEAD_STATUSES.includes(data.status)) {
        errors.status = 'Invalid lead status.';
      }

      return {
        valid: Object.keys(errors).length === 0,
        errors
      };
    },

    /**
     * Validates a Deal record.
     * @param {Object} data
     * @returns {{ valid: boolean, errors: Object }}
     */
    validateDeal: function (data) {
      const errors = {};

      // Title: 2 - 100 chars
      const title = (data.title || '').trim();
      if (!title) {
        errors.title = 'Deal title is required.';
      } else if (title.length < 2 || title.length > 100) {
        errors.title = 'Deal title must be between 2 and 100 characters.';
      }

      // Company: required
      const company = (data.company || '').trim();
      if (!company) {
        errors.company = 'Company name is required.';
      }

      // Quantity: > 0
      const qty = Number(data.quantity);
      if (isNaN(qty) || qty <= 0 || !Number.isInteger(qty)) {
        errors.quantity = 'Quantity must be a positive integer.';
      }

      // Value: INR, > 0, <= 1,000,000,000
      const val = Number(data.value);
      if (isNaN(val) || val <= 0) {
        errors.value = 'Deal value must be greater than 0.';
      } else if (val > 1000000000) {
        errors.value = 'Deal value cannot exceed ₹1,00,00,00,000.';
      }

      // Stage
      if (!data.stage || !VALID_DEAL_STAGES.includes(data.stage)) {
        errors.stage = 'Select a valid pipeline stage.';
      }

      // Lost Reason: required and >= 3 chars if stage is Lost
      if (data.stage === 'Lost') {
        const reason = (data.lostReason || '').trim();
        if (!reason || reason.length < 3) {
          errors.lostReason = 'A lost reason of at least 3 characters is required.';
        }
      }

      // Expected Close date
      if (data.expectedClose && !DATE_REGEX.test(data.expectedClose)) {
        errors.expectedClose = 'Expected close date must be in YYYY-MM-DD format.';
      }

      return {
        valid: Object.keys(errors).length === 0,
        errors
      };
    },

    /**
     * Validates a Task record.
     * @param {Object} data
     * @returns {{ valid: boolean, errors: Object }}
     */
    validateTask: function (data) {
      const errors = {};

      const title = (data.title || '').trim();
      if (!title) {
        errors.title = 'Task title is required.';
      } else if (title.length < 2 || title.length > 120) {
        errors.title = 'Task title must be between 2 and 120 characters.';
      }

      if (!data.type || !VALID_TASK_TYPES.includes(data.type)) {
        errors.type = 'Select a valid task activity type.';
      }

      const dueDate = (data.dueDate || '').trim();
      if (!dueDate) {
        errors.dueDate = 'Due date is required.';
      } else if (!DATE_REGEX.test(dueDate)) {
        errors.dueDate = 'Due date must be in YYYY-MM-DD format.';
      }

      if (!data.relatedId) {
        errors.relatedId = 'A related lead or deal must be selected.';
      }

      return {
        valid: Object.keys(errors).length === 0,
        errors
      };
    }
  };
})(window.CRM);
