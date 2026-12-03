/**
 * StyleDesk CRM - Test Suite Runner
 * Comprehensive automated assertions for permissions, validation,
 * stage state machine, dashboard math, seed data integrity, and XSS sanitization.
 */
(function () {
  'use strict';

  const suites = [];
  let currentSuite = null;

  function describe(name, fn) {
    const suite = { name, tests: [], passed: 0, failed: 0 };
    suites.push(suite);
    currentSuite = suite;
    try {
      fn();
    } catch (e) {
      console.error(`Suite "${name}" failed to configure:`, e);
    }
    currentSuite = null;
  }

  function test(name, fn) {
    if (!currentSuite) throw new Error('test() must be called inside describe()');
    const testCase = { name, pass: false, error: null };
    currentSuite.tests.push(testCase);
    try {
      fn();
      testCase.pass = true;
      currentSuite.passed++;
    } catch (err) {
      testCase.pass = false;
      testCase.error = err.message || String(err);
      currentSuite.failed++;
    }
  }

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || 'Assertion failed');
    }
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error((message ? message + ' - ' : '') + `Expected [${expected}] but received [${actual}]`);
    }
  }

  function assertTrue(value, message) {
    if (value !== true) {
      throw new Error((message ? message + ' - ' : '') + `Expected true but got [${value}]`);
    }
  }

  function assertFalse(value, message) {
    if (value !== false) {
      throw new Error((message ? message + ' - ' : '') + `Expected false but got [${value}]`);
    }
  }

  // Define Tests
  function registerTests() {
    const CRM = window.CRM;
    if (!CRM) {
      throw new Error('CRM namespace is not available. Check script tags in tests.html');
    }

    const priya = { id: 'u-priya', name: 'Priya Sharma', role: 'Sales Rep' };
    const arjun = { id: 'u-arjun', name: 'Arjun Verma', role: 'Sales Rep' };
    const meera = { id: 'u-meera', name: 'Meera Kapoor', role: 'Account Manager' };
    const kavya = { id: 'u-kavya', name: 'Kavya Nair', role: 'Customer Success' };

    // =========================================================================
    // SUITE 1: PERMISSIONS & ROLE MATRIX (can() function)
    // =========================================================================
    describe('1. Permissions Matrix (can() evaluator)', function () {
      const priyaLead = { id: 'L-001', ownerId: 'u-priya', status: 'Qualified' };
      const arjunLead = { id: 'L-007', ownerId: 'u-arjun', status: 'Qualified' };
      const priyaNewLead = { id: 'L-005', ownerId: 'u-priya', status: 'New' };

      const priyaOpenDeal = { id: 'D-002', ownerId: 'u-priya', stage: 'Negotiation' };
      const arjunOpenDeal = { id: 'D-006', ownerId: 'u-arjun', stage: 'Prospecting' };
      const priyaWonDeal = { id: 'D-001', ownerId: 'u-priya', stage: 'Won' };
      const priyaLostDeal = { id: 'D-004', ownerId: 'u-priya', stage: 'Lost' };

      // Denied cases
      test('[Denied 1] Sales Rep cannot delete a lead', function () {
        assertFalse(CRM.can(priya, 'delete_lead', priyaLead));
      });

      test('[Denied 2] Sales Rep cannot delete a deal', function () {
        assertFalse(CRM.can(priya, 'delete_deal', priyaOpenDeal));
      });

      test('[Denied 3] Sales Rep cannot delete a task', function () {
        assertFalse(CRM.can(priya, 'delete_task', { id: 'T-001', ownerId: 'u-priya' }));
      });

      test('[Denied 4] Sales Rep cannot reset sample data', function () {
        assertFalse(CRM.can(priya, 'reset_data'));
      });

      test('[Denied 5] Sales Rep cannot export data', function () {
        assertFalse(CRM.can(priya, 'export_data'));
      });

      test('[Denied 6] Sales Rep cannot reopen a closed deal', function () {
        assertFalse(CRM.can(priya, 'reopen_deal', priyaWonDeal));
        assertFalse(CRM.can(priya, 'reopen_deal', priyaLostDeal));
      });

      test('[Denied 7] Sales Rep cannot edit another rep\'s lead', function () {
        assertFalse(CRM.can(priya, 'edit_lead', arjunLead));
      });

      test('[Denied 8] Sales Rep cannot view another rep\'s lead', function () {
        assertFalse(CRM.can(priya, 'view_lead', arjunLead));
      });

      test('[Denied 9] Sales Rep cannot move stage of another rep\'s deal', function () {
        assertFalse(CRM.can(priya, 'move_deal_stage', arjunOpenDeal));
      });

      test('[Denied 10] Sales Rep cannot convert a non-Qualified lead', function () {
        assertFalse(CRM.can(priya, 'convert_lead', priyaNewLead));
      });

      test('[Denied 11] Sales Rep cannot edit an already closed deal', function () {
        assertFalse(CRM.can(priya, 'edit_deal', priyaWonDeal));
      });

      test('[Denied 12] Customer Success cannot create leads', function () {
        assertFalse(CRM.can(kavya, 'create_lead'));
      });

      test('[Denied 13] Customer Success cannot create deals', function () {
        assertFalse(CRM.can(kavya, 'create_deal'));
      });

      test('[Denied 14] Customer Success cannot create tasks', function () {
        assertFalse(CRM.can(kavya, 'create_task'));
      });

      test('[Denied 15] Customer Success cannot edit any lead', function () {
        assertFalse(CRM.can(kavya, 'edit_lead', priyaLead));
      });

      test('[Denied 16] Customer Success cannot move any deal stage', function () {
        assertFalse(CRM.can(kavya, 'move_deal_stage', priyaOpenDeal));
      });

      test('[Denied 17] Customer Success cannot delete any record', function () {
        assertFalse(CRM.can(kavya, 'delete_lead', priyaLead));
        assertFalse(CRM.can(kavya, 'delete_deal', priyaOpenDeal));
      });

      test('[Denied 18] Account Manager cannot reopen an already open deal', function () {
        assertFalse(CRM.can(meera, 'reopen_deal', priyaOpenDeal));
      });

      // Allowed cases
      test('[Allowed] Sales Rep can edit own lead and own open deal', function () {
        assertTrue(CRM.can(priya, 'edit_lead', priyaLead));
        assertTrue(CRM.can(priya, 'edit_deal', priyaOpenDeal));
      });

      test('[Allowed] Sales Rep can convert own Qualified lead', function () {
        assertTrue(CRM.can(priya, 'convert_lead', priyaLead));
      });

      test('[Allowed] Account Manager has full delete, reopen, and reset permissions', function () {
        assertTrue(CRM.can(meera, 'delete_lead', priyaLead));
        assertTrue(CRM.can(meera, 'delete_deal', priyaOpenDeal));
        assertTrue(CRM.can(meera, 'reopen_deal', priyaWonDeal));
        assertTrue(CRM.can(meera, 'reset_data'));
        assertTrue(CRM.can(meera, 'export_data'));
      });

      test('[Allowed] Customer Success can view all leads, deals, and tasks (read-only)', function () {
        assertTrue(CRM.can(kavya, 'view_lead', priyaLead));
        assertTrue(CRM.can(kavya, 'view_lead', arjunLead));
        assertTrue(CRM.can(kavya, 'view_deal', priyaOpenDeal));
        assertTrue(CRM.can(kavya, 'view_deal', arjunOpenDeal));
      });
    });

    // =========================================================================
    // SUITE 2: VALIDATORS
    // =========================================================================
    describe('2. Field Validators (Lead, Deal, Task)', function () {
      test('Lead name validation (min 2, max 80 chars)', function () {
        const tooShort = CRM.validators.validateLead({ name: 'A', company: 'Acme', email: 'a@example.com' });
        assertFalse(tooShort.valid, 'Name of 1 char should fail');
        assertTrue(Boolean(tooShort.errors.name));

        const tooLong = CRM.validators.validateLead({ name: 'x'.repeat(81), company: 'Acme', email: 'a@example.com' });
        assertFalse(tooLong.valid, 'Name > 80 chars should fail');

        const validName = CRM.validators.validateLead({ name: 'Rohan Sharma', company: 'Acme', email: 'a@example.com' });
        assertTrue(validName.valid, 'Valid name should pass');
      });

      test('Lead requires at least one of email or phone', function () {
        const neither = CRM.validators.validateLead({ name: 'Valid Name', company: 'Acme', email: '', phone: '' });
        assertFalse(neither.valid);
        assertTrue(Boolean(neither.errors.email));
        assertTrue(Boolean(neither.errors.phone));

        const onlyEmail = CRM.validators.validateLead({ name: 'Valid Name', company: 'Acme', email: 'test@example.com', phone: '' });
        assertTrue(onlyEmail.valid);

        const onlyPhone = CRM.validators.validateLead({ name: 'Valid Name', company: 'Acme', email: '', phone: '9876543210' });
        assertTrue(onlyPhone.valid);
      });

      test('Lead email & phone format verification', function () {
        const badEmail = CRM.validators.validateLead({ name: 'Valid Name', company: 'Acme', email: 'not-an-email' });
        assertFalse(badEmail.valid);
        assertTrue(Boolean(badEmail.errors.email));

        const badPhoneShort = CRM.validators.validateLead({ name: 'Valid Name', company: 'Acme', email: 'a@b.com', phone: '123' });
        assertFalse(badPhoneShort.valid);
        assertTrue(Boolean(badPhoneShort.errors.phone));

        const validPhoneWithSpaces = CRM.validators.validateLead({ name: 'Valid Name', company: 'Acme', email: '', phone: '+91 98201 23456' });
        assertTrue(validPhoneWithSpaces.valid);
      });

      test('Deal value boundaries (>0 and <= 1,000,000,000)', function () {
        const zeroVal = CRM.validators.validateDeal({ title: 'Deal', company: 'Co', quantity: 10, value: 0, stage: 'Prospecting' });
        assertFalse(zeroVal.valid, 'Value 0 should fail');

        const negVal = CRM.validators.validateDeal({ title: 'Deal', company: 'Co', quantity: 10, value: -500, stage: 'Prospecting' });
        assertFalse(negVal.valid, 'Negative value should fail');

        const overLimit = CRM.validators.validateDeal({ title: 'Deal', company: 'Co', quantity: 10, value: 1000000001, stage: 'Prospecting' });
        assertFalse(overLimit.valid, 'Value > 1B should fail');

        const maxVal = CRM.validators.validateDeal({ title: 'Deal', company: 'Co', quantity: 10, value: 1000000000, stage: 'Prospecting' });
        assertTrue(maxVal.valid, 'Value 1B should pass');
      });

      test('Deal quantity must be positive integer', function () {
        const zeroQty = CRM.validators.validateDeal({ title: 'Deal', company: 'Co', quantity: 0, value: 5000, stage: 'Prospecting' });
        assertFalse(zeroQty.valid);

        const floatQty = CRM.validators.validateDeal({ title: 'Deal', company: 'Co', quantity: 5.5, value: 5000, stage: 'Prospecting' });
        assertFalse(floatQty.valid);

        const validQty = CRM.validators.validateDeal({ title: 'Deal', company: 'Co', quantity: 500, value: 5000, stage: 'Prospecting' });
        assertTrue(validQty.valid);
      });

      test('Task validation requires title, type, dueDate, relatedId', function () {
        const emptyTask = CRM.validators.validateTask({});
        assertFalse(emptyTask.valid);
        assertTrue(Boolean(emptyTask.errors.title));
        assertTrue(Boolean(emptyTask.errors.type));
        assertTrue(Boolean(emptyTask.errors.dueDate));
        assertTrue(Boolean(emptyTask.errors.relatedId));

        const validTask = CRM.validators.validateTask({
          title: 'Dispatch test swatches',
          type: 'Sample dispatch',
          dueDate: '2026-11-25',
          relatedId: 'D-001'
        });
        assertTrue(validTask.valid);
      });
    });

    // =========================================================================
    // SUITE 3: STAGE TRANSITIONS & PIPELINE RULES
    // =========================================================================
    describe('3. Pipeline Stage Rules & Deal Transitions', function () {
      test('Moving deal to Lost requires reason >= 3 characters', function () {
        const noReason = CRM.validators.validateDeal({
          title: 'Hoodie Drop',
          company: 'Fashion Hub',
          quantity: 100,
          value: 200000,
          stage: 'Lost',
          lostReason: ''
        });
        assertFalse(noReason.valid);
        assertTrue(Boolean(noReason.errors.lostReason));

        const shortReason = CRM.validators.validateDeal({
          title: 'Hoodie Drop',
          company: 'Fashion Hub',
          quantity: 100,
          value: 200000,
          stage: 'Lost',
          lostReason: 'No'
        });
        assertFalse(shortReason.valid);

        const validLost = CRM.validators.validateDeal({
          title: 'Hoodie Drop',
          company: 'Fashion Hub',
          quantity: 100,
          value: 200000,
          stage: 'Lost',
          lostReason: 'Client budget slashed for Q4'
        });
        assertTrue(validLost.valid);
      });

      test('Store: Moving deal to Won sets closedAt to today', function () {
        CRM.store.init();
        CRM.store.setCurrentUser('u-meera'); // Account Manager
        const deal = CRM.store.getDeal('D-002'); // Open negotiation deal
        const res = CRM.store.moveDealStage('D-002', 'Won');
        assertTrue(res.ok);
        assertEqual(deal.stage, 'Won');
        assertEqual(deal.closedAt, CRM.getTodayStr());
        assertEqual(deal.lostReason, null);
      });

      test('Store: Moving closed deal directly is refused', function () {
        CRM.store.setCurrentUser('u-priya');
        // D-001 is Won
        const res = CRM.store.moveDealStage('D-001', 'Negotiation');
        assertFalse(res.ok, 'Moving closed deal without reopening should fail');
      });

      test('Store: Account Manager can reopen closed deal into Negotiation', function () {
        CRM.store.setCurrentUser('u-meera');
        const res = CRM.store.reopenDeal('D-001');
        assertTrue(res.ok);
        const deal = CRM.store.getDeal('D-001');
        assertEqual(deal.stage, 'Negotiation');
        assertEqual(deal.closedAt, null);
        assertEqual(deal.lostReason, null);
      });

      test('Store: Lead conversion transitions lead to Converted and creates Prospecting deal', function () {
        CRM.store.setCurrentUser('u-priya');
        // L-001 is Qualified
        const res = CRM.store.convertLead('L-001', {
          title: 'Blitz Fest Bulk Tees Order',
          quantity: 1200,
          value: 480000,
          collection: 'Blitz Fest Drop 26'
        });
        assertTrue(res.ok, 'Conversion should succeed for Qualified lead');
        assertEqual(res.lead.status, 'Converted');
        assertEqual(res.deal.stage, 'Prospecting');
        assertEqual(res.deal.leadId, 'L-001');
        assertEqual(res.deal.ownerId, 'u-priya');

        // Cannot convert again
        const retry = CRM.store.convertLead('L-001', { title: 'Second order' });
        assertFalse(retry.ok, 'Converted lead cannot be converted a second time');
      });
    });

    // =========================================================================
    // SUITE 4: DASHBOARD CALCULATIONS & METRICS MATH
    // =========================================================================
    describe('4. Dashboard Math & Aggregations (Pure functions)', function () {
      const today = '2026-11-20';

      const mockDeals = [
        { id: '1', stage: 'Prospecting', value: 100000, closedAt: null },
        { id: '2', stage: 'Proposal', value: 200000, closedAt: null },
        { id: '3', stage: 'Negotiation', value: 300000, closedAt: null },
        { id: '4', stage: 'Won', value: 400000, closedAt: '2026-11-10' }, // won this month
        { id: '5', stage: 'Won', value: 500000, closedAt: '2026-10-15' }, // won previous month
        { id: '6', stage: 'Lost', value: 150000, closedAt: '2026-11-05' }
      ];

      test('calcOpenPipelineValue sums non-Won and non-Lost deals', function () {
        const val = CRM.dashboard.calcOpenPipelineValue(mockDeals);
        // 100k + 200k + 300k = 600,000
        assertEqual(val, 600000);
      });

      test('calcWonThisMonth filters strictly by current month prefix', function () {
        const won = CRM.dashboard.calcWonThisMonth(mockDeals, today);
        // Deal 4 only: 400,000
        assertEqual(won, 400000);
      });

      test('calcWinRate returns "—" when 0 closed deals (guard against NaN/division by zero)', function () {
        const openOnly = [
          { id: '1', stage: 'Prospecting', value: 100 },
          { id: '2', stage: 'Proposal', value: 200 }
        ];
        assertEqual(CRM.dashboard.calcWinRate(openOnly), '—');
        assertEqual(CRM.dashboard.calcWinRate([]), '—');
      });

      test('calcWinRate computes exact percentage for closed deals', function () {
        // 2 Won, 1 Lost => 2 / 3 = 66.666...% -> 66.7%
        const rate = CRM.dashboard.calcWinRate(mockDeals);
        assertEqual(rate, '66.7%');
      });

      test('calcDealsByStage handles empty deal list without NaN', function () {
        const breakdown = CRM.dashboard.calcDealsByStage([]);
        assertEqual(breakdown.length, 5);
        assertEqual(breakdown[0].pct, 0);
        assertEqual(breakdown[0].totalValue, 0);
      });

      test('calcRepSummary computes accurate rep statistics', function () {
        const users = [
          { id: 'u-priya', name: 'Priya', role: 'Sales Rep' },
          { id: 'u-arjun', name: 'Arjun', role: 'Sales Rep' }
        ];
        const deals = [
          { ownerId: 'u-priya', stage: 'Won', value: 200000 },
          { ownerId: 'u-priya', stage: 'Prospecting', value: 100000 },
          { ownerId: 'u-arjun', stage: 'Lost', value: 50000 }
        ];
        const leads = [
          { ownerId: 'u-priya' },
          { ownerId: 'u-priya' },
          { ownerId: 'u-arjun' }
        ];

        const summary = CRM.dashboard.calcRepSummary(users, deals, leads);
        assertEqual(summary[0].leadCount, 2);
        assertEqual(summary[0].openValue, 100000);
        assertEqual(summary[0].wonValue, 200000);
        assertEqual(summary[1].leadCount, 1);
        assertEqual(summary[1].openValue, 0);
      });
    });

    // =========================================================================
    // SUITE 5: SEED DATA INTEGRITY & INITIAL ROLE VISIBILITY
    // =========================================================================
    describe('5. Seed Data Integrity & Role Visibility', function () {
      const today = CRM.getTodayStr();
      const seed = CRM.getSeedData(today);

      test('Seed contains exactly 4 users', function () {
        assertEqual(seed.users.length, 4);
      });

      test('Seed contains exactly 12 leads with correct status distribution', function () {
        assertEqual(seed.leads.length, 12);
        const countStatus = (s) => seed.leads.filter((l) => l.status === s).length;
        assertEqual(countStatus('New'), 3, 'New leads count');
        assertEqual(countStatus('Contacted'), 2, 'Contacted leads count');
        assertEqual(countStatus('Qualified'), 2, 'Qualified leads count');
        assertEqual(countStatus('Unqualified'), 1, 'Unqualified leads count');
        assertEqual(countStatus('Converted'), 4, 'Converted leads count');
      });

      test('Seed leads are balanced 6 for Priya and 6 for Arjun', function () {
        const priyaLeads = seed.leads.filter((l) => l.ownerId === 'u-priya').length;
        const arjunLeads = seed.leads.filter((l) => l.ownerId === 'u-arjun').length;
        assertEqual(priyaLeads, 6);
        assertEqual(arjunLeads, 6);
      });

      test('Seed contains exactly 8 deals with correct stage distribution', function () {
        assertEqual(seed.deals.length, 8);
        const countStage = (s) => seed.deals.filter((d) => d.stage === s).length;
        assertEqual(countStage('Prospecting'), 2);
        assertEqual(countStage('Proposal'), 2);
        assertEqual(countStage('Negotiation'), 1);
        assertEqual(countStage('Won'), 2);
        assertEqual(countStage('Lost'), 1);
      });

      test('Seed deals: 4 for Priya, 4 for Arjun, 4 linked to converted leads, >=1 won this month', function () {
        const priyaDeals = seed.deals.filter((d) => d.ownerId === 'u-priya').length;
        const arjunDeals = seed.deals.filter((d) => d.ownerId === 'u-arjun').length;
        assertEqual(priyaDeals, 4);
        assertEqual(arjunDeals, 4);

        const linkedDeals = seed.deals.filter((d) => Boolean(d.leadId)).length;
        assertEqual(linkedDeals, 4);

        const wonThisMonth = CRM.dashboard.calcWonThisMonth(seed.deals, today);
        assertTrue(wonThisMonth > 0, 'At least one deal must be Won this month');
      });

      test('Seed contains exactly 8 tasks (2 overdue, 1 due today, 3 upcoming, 2 done)', function () {
        assertEqual(seed.tasks.length, 8);
        const tasksSeg = CRM.dashboard.calcSalespersonTasks(seed.tasks, today, null);
        assertEqual(tasksSeg.overdue.length, 2, 'Overdue tasks count');
        assertEqual(tasksSeg.dueToday.length, 1, 'Due today tasks count');
        assertEqual(tasksSeg.upcoming.length, 3, 'Upcoming tasks count');
        assertEqual(tasksSeg.done.length, 2, 'Done tasks count');
      });

      test('Initial visibility check: Priya sees 6 leads & 4 deals; Meera and Kavya see 12 leads & 8 deals', function () {
        CRM.store.setCurrentUser('u-meera');
        CRM.store.resetSampleData();

        CRM.store.setCurrentUser('u-priya');
        assertEqual(CRM.store.getLeads().length, 6, 'Priya visible leads');
        assertEqual(CRM.store.getDeals().length, 4, 'Priya visible deals');

        CRM.store.setCurrentUser('u-meera');
        assertEqual(CRM.store.getLeads().length, 12, 'Meera visible leads');
        assertEqual(CRM.store.getDeals().length, 8, 'Meera visible deals');

        CRM.store.setCurrentUser('u-kavya');
        assertEqual(CRM.store.getLeads().length, 12, 'Kavya visible leads');
        assertEqual(CRM.store.getDeals().length, 8, 'Kavya visible deals');
      });
    });

    // =========================================================================
    // SUITE 6: XSS ESCAPING & OUTPUT SANITIZATION
    // =========================================================================
    describe('6. Security & XSS Protection', function () {
      test('escapeHTML converts markup characters to safe HTML entities', function () {
        assertEqual(CRM.escapeHTML('<b>x</b>'), '&lt;b&gt;x&lt;/b&gt;');
        assertEqual(CRM.escapeHTML('<script>alert("xss")</script>'), '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
        assertEqual(CRM.escapeHTML('" onfocus="alert(1)"'), '&quot; onfocus=&quot;alert(1)&quot;');
        assertEqual(CRM.escapeHTML("O'Reilly & Sons"), 'O&#39;Reilly &amp; Sons');
      });

      test('escapeHTML safely handles null and undefined', function () {
        assertEqual(CRM.escapeHTML(null), '');
        assertEqual(CRM.escapeHTML(undefined), '');
      });
    });
  }

  // Render Test Results to UI
  function renderResults() {
    let grandTotal = 0;
    let grandPassed = 0;
    let grandFailed = 0;

    const container = document.getElementById('testSuitesContainer');
    if (!container) return;
    container.innerHTML = '';

    suites.forEach((suite) => {
      grandTotal += suite.tests.length;
      grandPassed += suite.passed;
      grandFailed += suite.failed;

      const suiteCard = document.createElement('div');
      suiteCard.className = 'test-card mb-4';

      const header = document.createElement('div');
      header.className = 'suite-header d-flex justify-content-between align-items-center';
      header.innerHTML = `
        <span class="text-white">${CRM.escapeHTML(suite.name)}</span>
        <div>
          <span class="badge badge-pass me-1">${suite.passed} passed</span>
          ${suite.failed > 0 ? `<span class="badge badge-fail">${suite.failed} failed</span>` : ''}
        </div>
      `;
      suiteCard.appendChild(header);

      const list = document.createElement('div');
      suite.tests.forEach((t) => {
        const item = document.createElement('div');
        item.className = 'test-item';
        item.innerHTML = `
          <div>
            <div class="${t.pass ? 'text-light' : 'text-danger fw-semibold'}">
              ${t.pass ? '✓' : '✗'} ${CRM.escapeHTML(t.name)}
            </div>
            ${t.error ? `<div class="test-error">${CRM.escapeHTML(t.error)}</div>` : ''}
          </div>
          <div>
            <span class="badge ${t.pass ? 'badge-pass' : 'badge-fail'}">
              ${t.pass ? 'PASS' : 'FAIL'}
            </span>
          </div>
        `;
        list.appendChild(item);
      });

      suiteCard.appendChild(list);
      container.appendChild(suiteCard);
    });

    document.getElementById('statTotal').textContent = grandTotal;
    document.getElementById('statPassed').textContent = grandPassed;
    document.getElementById('statFailed').textContent = grandFailed;

    const statStatus = document.getElementById('statOverallStatus');
    if (grandFailed === 0) {
      statStatus.textContent = 'ALL PASSED';
      statStatus.className = 'h5 fw-bold mb-0 text-success';
    } else {
      statStatus.textContent = `${grandFailed} FAILED`;
      statStatus.className = 'h5 fw-bold mb-0 text-danger';
    }
  }

  function runAll() {
    suites.length = 0;
    registerTests();
    renderResults();
  }

  window.addEventListener('DOMContentLoaded', function () {
    runAll();
    const btn = document.getElementById('btnRunTests');
    if (btn) {
      btn.addEventListener('click', runAll);
    }
  });
})();
