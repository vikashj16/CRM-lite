/**
 * StyleDesk CRM - Storage Module
 * LocalStorage wrapper with version check, corruption detection, and in-memory fallback.
 */
window.CRM = window.CRM || {};

(function (CRM) {
  'use strict';

  const STORAGE_KEY = 'stylesdesk.v1';
  const CURRENT_VERSION = 1;

  let memoryStore = null;
  let isUsingMemoryFallback = false;

  function testLocalStorage() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return false;
      }
      const testKey = '__sd_test_storage__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  const storageAvailable = testLocalStorage();
  if (!storageAvailable) {
    isUsingMemoryFallback = true;
  }

  CRM.storage = {
    KEY: STORAGE_KEY,
    VERSION: CURRENT_VERSION,

    isAvailable: function () {
      return storageAvailable;
    },

    isMemoryMode: function () {
      return isUsingMemoryFallback;
    },

    /**
     * Loads CRM state.
     * Returns: { data: Object|null, isFallback: boolean, isCorrupt: boolean, error: string|null }
     */
    load: function () {
      if (isUsingMemoryFallback) {
        if (memoryStore) {
          return { data: memoryStore, isFallback: true, isCorrupt: false, error: null };
        }
        return { data: null, isFallback: true, isCorrupt: false, error: 'Using in-memory storage fallback' };
      }

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          return { data: null, isFallback: false, isCorrupt: false, error: null };
        }

        const parsed = JSON.parse(raw);

        // Version & schema verification
        if (!parsed || typeof parsed !== 'object') {
          return {
            data: null,
            isFallback: false,
            isCorrupt: true,
            error: 'Stored data is not a valid object.'
          };
        }

        if (parsed.version !== CURRENT_VERSION) {
          return {
            data: null,
            isFallback: false,
            isCorrupt: true,
            error: `Unsupported version ${parsed.version}. Expected version ${CURRENT_VERSION}.`
          };
        }

        if (
          !Array.isArray(parsed.users) ||
          !Array.isArray(parsed.leads) ||
          !Array.isArray(parsed.deals) ||
          !Array.isArray(parsed.tasks)
        ) {
          return {
            data: null,
            isFallback: false,
            isCorrupt: true,
            error: 'Stored data structure is missing required collections.'
          };
        }

        return { data: parsed, isFallback: false, isCorrupt: false, error: null };
      } catch (err) {
        return {
          data: null,
          isFallback: false,
          isCorrupt: true,
          error: `Corrupt localStorage data: ${err.message}`
        };
      }
    },

    /**
     * Saves CRM state.
     * Returns: { ok: boolean, isMemory: boolean, error?: string }
     */
    save: function (state) {
      if (!state || typeof state !== 'object') {
        return { ok: false, isMemory: isUsingMemoryFallback, error: 'Invalid state object' };
      }

      const payload = {
        version: CURRENT_VERSION,
        users: state.users || [],
        leads: state.leads || [],
        deals: state.deals || [],
        tasks: state.tasks || [],
        currentUserId: state.currentUserId || 'u-priya',
        theme: state.theme || 'default',
        lastUpdated: new Date().toISOString()
      };

      if (isUsingMemoryFallback) {
        memoryStore = JSON.parse(JSON.stringify(payload));
        return { ok: true, isMemory: true };
      }

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        return { ok: true, isMemory: false };
      } catch (err) {
        // QuotaExceededError or security restrictions -> switch to memory fallback
        isUsingMemoryFallback = true;
        memoryStore = JSON.parse(JSON.stringify(payload));
        return {
          ok: true,
          isMemory: true,
          error: `LocalStorage write failed (${err.name}). Switched to in-memory fallback.`
        };
      }
    },

    clear: function () {
      memoryStore = null;
      if (storageAvailable) {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch (e) {
          // ignore
        }
      }
    }
  };
})(window.CRM);
