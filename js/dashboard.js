/**
 * StyleDesk CRM - Dashboard Calculations
 * Pure mathematical and aggregation functions for CRM metrics.
 * Takes today's date explicitly to enable deterministic testing.
 */
window.CRM = window.CRM || {};

(function (CRM) {
  'use strict';

  CRM.dashboard = {
    /**
     * Sum of deal values that are not Won or Lost.
     * @param {Array} deals
     * @returns {number}
     */
    calcOpenPipelineValue: function (deals) {
      if (!Array.isArray(deals) || deals.length === 0) return 0;
      return deals
        .filter((d) => d && d.stage !== 'Won' && d.stage !== 'Lost')
        .reduce((sum, d) => sum + (Number(d.value) || 0), 0);
    },

    /**
     * Sum of deal values for deals Won in the current month.
     * @param {Array} deals
     * @param {string} todayStr - 'YYYY-MM-DD'
     * @returns {number}
     */
    calcWonThisMonth: function (deals, todayStr) {
      if (!Array.isArray(deals) || deals.length === 0 || !todayStr) return 0;
      const targetMonthPrefix = todayStr.slice(0, 7); // 'YYYY-MM'
      return deals
        .filter((d) => d && d.stage === 'Won' && d.closedAt && d.closedAt.slice(0, 7) === targetMonthPrefix)
        .reduce((sum, d) => sum + (Number(d.value) || 0), 0);
    },

    /**
     * Win rate = Won / (Won + Lost) * 100, or '—' if denominator is 0.
     * Guaranteed never to return NaN.
     * @param {Array} deals
     * @returns {string} e.g. "66.7%" or "—"
     */
    calcWinRate: function (deals) {
      if (!Array.isArray(deals) || deals.length === 0) return '—';
      const won = deals.filter((d) => d && d.stage === 'Won').length;
      const lost = deals.filter((d) => d && d.stage === 'Lost').length;
      const totalClosed = won + lost;

      if (totalClosed === 0) {
        return '—';
      }

      const rate = (won / totalClosed) * 100;
      return `${rate.toFixed(1)}%`;
    },

    /**
     * Numeric win rate for gauges/bars or null if no closed deals.
     * @param {Array} deals
     * @returns {number|null}
     */
    calcWinRateNumeric: function (deals) {
      if (!Array.isArray(deals) || deals.length === 0) return null;
      const won = deals.filter((d) => d && d.stage === 'Won').length;
      const lost = deals.filter((d) => d && d.stage === 'Lost').length;
      const totalClosed = won + lost;
      if (totalClosed === 0) return null;
      return Math.round((won / totalClosed) * 100);
    },

    /**
     * Stage distribution with counts, total values, and percentages.
     * Guarded against division by zero.
     * @param {Array} deals
     * @returns {Array<{ stage: string, count: number, totalValue: number, pct: number }>}
     */
    calcDealsByStage: function (deals) {
      const validStages = ['Prospecting', 'Proposal', 'Negotiation', 'Won', 'Lost'];
      const safeDeals = Array.isArray(deals) ? deals : [];
      const totalDeals = safeDeals.length;

      return validStages.map((stage) => {
        const matching = safeDeals.filter((d) => d && d.stage === stage);
        const count = matching.length;
        const totalValue = matching.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
        const pct = totalDeals > 0 ? Math.round((count / totalDeals) * 100) : 0;
        return {
          stage,
          count,
          totalValue,
          pct
        };
      });
    },

    /**
     * Status breakdown for leads with counts and percentages.
     * @param {Array} leads
     * @returns {Array<{ status: string, count: number, pct: number }>}
     */
    calcLeadsByStatus: function (leads) {
      const validStatuses = ['New', 'Contacted', 'Qualified', 'Unqualified', 'Converted'];
      const safeLeads = Array.isArray(leads) ? leads : [];
      const totalLeads = safeLeads.length;

      return validStatuses.map((status) => {
        const count = safeLeads.filter((l) => l && l.status === status).length;
        const pct = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
        return {
          status,
          count,
          pct
        };
      });
    },

    /**
     * Revenue and open deals grouped by product category.
     * @param {Array} deals
     * @returns {Array<{ category: string, wonValue: number, openValue: number, dealCount: number }>}
     */
    calcRevenueByCategory: function (deals) {
      const categories = ['T-shirts', 'Shirts', 'Jeans', 'Joggers', 'Hoodies', 'Accessories'];
      const safeDeals = Array.isArray(deals) ? deals : [];

      return categories.map((cat) => {
        const matching = safeDeals.filter((d) => d && (d.productCategory === cat || (!d.productCategory && cat === 'T-shirts')));
        const wonValue = matching
          .filter((d) => d.stage === 'Won')
          .reduce((sum, d) => sum + (Number(d.value) || 0), 0);
        const openValue = matching
          .filter((d) => d.stage !== 'Won' && d.stage !== 'Lost')
          .reduce((sum, d) => sum + (Number(d.value) || 0), 0);
        return {
          category: cat,
          wonValue,
          openValue,
          dealCount: matching.length
        };
      });
    },

    /**
     * Per-rep performance breakdown.
     * @param {Array} users
     * @param {Array} deals
     * @param {Array} leads
     * @returns {Array}
     */
    calcRepSummary: function (users, deals, leads) {
      const reps = (users || []).filter((u) => u.role === 'Sales Rep');
      const safeDeals = Array.isArray(deals) ? deals : [];
      const safeLeads = Array.isArray(leads) ? leads : [];

      return reps.map((rep) => {
        const repDeals = safeDeals.filter((d) => d && d.ownerId === rep.id);
        const repLeads = safeLeads.filter((l) => l && l.ownerId === rep.id);
        const openValue = repDeals
          .filter((d) => d.stage !== 'Won' && d.stage !== 'Lost')
          .reduce((sum, d) => sum + (Number(d.value) || 0), 0);
        const wonValue = repDeals
          .filter((d) => d.stage === 'Won')
          .reduce((sum, d) => sum + (Number(d.value) || 0), 0);
        const wonCount = repDeals.filter((d) => d.stage === 'Won').length;
        const lostCount = repDeals.filter((d) => d.stage === 'Lost').length;
        const totalClosed = wonCount + lostCount;
        const winRate = totalClosed > 0 ? `${((wonCount / totalClosed) * 100).toFixed(1)}%` : '—';

        return {
          user: rep,
          leadCount: repLeads.length,
          openDealsCount: repDeals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost').length,
          openValue,
          wonCount,
          wonValue,
          winRate
        };
      });
    },

    /**
     * Segregates salesperson's tasks into overdue, due today, upcoming, done.
     * @param {Array} tasks
     * @param {string} todayStr
     * @param {string} [ownerId]
     * @returns {{ overdue: Array, dueToday: Array, upcoming: Array, done: Array }}
     */
    calcSalespersonTasks: function (tasks, todayStr, ownerId) {
      const safeTasks = Array.isArray(tasks) ? tasks : [];
      const userTasks = ownerId ? safeTasks.filter((t) => t && t.ownerId === ownerId) : safeTasks;

      const overdue = [];
      const dueToday = [];
      const upcoming = [];
      const done = [];

      userTasks.forEach((t) => {
        if (!t) return;
        if (t.status === 'Done') {
          done.push(t);
        } else {
          // Open tasks
          if (t.dueDate < todayStr) {
            overdue.push(t);
          } else if (t.dueDate === todayStr) {
            dueToday.push(t);
          } else {
            upcoming.push(t);
          }
        }
      });

      // Sort open tasks by due date ascending
      const dateSort = (a, b) => (a.dueDate || '').localeCompare(b.dueDate || '');
      overdue.sort(dateSort);
      dueToday.sort(dateSort);
      upcoming.sort(dateSort);

      return { overdue, dueToday, upcoming, done };
    },

    /**
     * Combines salesperson's active deals & leads sorted by priority (High > Medium > Low), then date.
     * @param {Array} deals
     * @param {Array} leads
     * @param {string} ownerId
     * @returns {Array}
     */
    calcSalespersonClientPriority: function (deals, leads, ownerId) {
      const safeDeals = (deals || []).filter((d) => d && d.ownerId === ownerId && d.stage !== 'Won' && d.stage !== 'Lost');
      const safeLeads = (leads || []).filter((l) => l && l.ownerId === ownerId && l.status !== 'Converted' && l.status !== 'Unqualified');

      const priorityWeight = {
        High: 3,
        Medium: 2,
        Low: 1
      };

      const mappedDeals = safeDeals.map((d) => ({
        type: 'deal',
        id: d.id,
        title: d.title,
        company: d.company,
        value: d.value,
        priority: d.priority || 'Medium',
        stageOrStatus: d.stage,
        targetDate: d.expectedClose,
        weight: priorityWeight[d.priority] || 2,
        raw: d
      }));

      const mappedLeads = safeLeads.map((l) => ({
        type: 'lead',
        id: l.id,
        title: `${l.name} (${l.leadType})`,
        company: l.company,
        value: null,
        priority: l.status === 'Qualified' ? 'High' : (l.status === 'Contacted' ? 'Medium' : 'Low'),
        stageOrStatus: l.status,
        targetDate: l.createdAt,
        weight: l.status === 'Qualified' ? 3 : (l.status === 'Contacted' ? 2 : 1),
        raw: l
      }));

      const combined = [...mappedDeals, ...mappedLeads];

      // Sort: Priority descending, then targetDate ascending
      combined.sort((a, b) => {
        if (b.weight !== a.weight) {
          return b.weight - a.weight;
        }
        return (a.targetDate || '').localeCompare(b.targetDate || '');
      });

      return combined;
    }
  };
})(window.CRM);
