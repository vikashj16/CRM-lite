/**
 * StyleDesk CRM - Seed Data Module
 * Fast-fashion D2C B2B CRM Seed Data
 */
window.CRM = window.CRM || {};

(function (CRM) {
  'use strict';

  // Helper to format date offset relative to baseDate (YYYY-MM-DD)
  function offsetDate(baseDateStr, dayOffset) {
    const parts = baseDateStr.split('-').map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2] + dayOffset);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Helper to get a date strictly in the same month as baseDate
  function sameMonthDate(baseDateStr, preferredDayOffset) {
    const parts = baseDateStr.split('-').map(Number);
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    let targetDay = day + preferredDayOffset;
    if (targetDay < 1) targetDay = 1;
    // ensure within current month's max days
    const maxDays = new Date(year, month, 0).getDate();
    if (targetDay > maxDays) targetDay = maxDays;
    return `${year}-${String(month).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
  }

  CRM.getSeedData = function (todayStr) {
    const today = todayStr || CRM.getTodayStr();

    const users = [
      {
        id: 'u-priya',
        name: 'Priya Sharma',
        role: 'Sales Rep',
        avatar: 'PS',
        email: 'priya.sharma@example.com'
      },
      {
        id: 'u-arjun',
        name: 'Arjun Verma',
        role: 'Sales Rep',
        avatar: 'AV',
        email: 'arjun.verma@example.com'
      },
      {
        id: 'u-meera',
        name: 'Meera Kapoor',
        role: 'Account Manager',
        avatar: 'MK',
        email: 'meera.kapoor@example.com'
      },
      {
        id: 'u-kavya',
        name: 'Kavya Nair',
        role: 'Customer Success',
        avatar: 'KN',
        email: 'kavya.nair@example.com'
      }
    ];

    // 12 Leads: New 3, Contacted 2, Qualified 2, Unqualified 1, Converted 4.
    // Priya owns 6, Arjun owns 6.
    const leads = [
      // Priya's Leads (6)
      {
        id: 'L-001',
        name: 'Aakash Mehra',
        company: 'Blitz Youth College Fest',
        email: 'aakash.m@blitzfest.example.com',
        phone: '9820123456',
        source: 'Instagram',
        leadType: 'College/Campus merch',
        productInterest: 'T-shirts',
        estimatedQty: 1200,
        status: 'Qualified',
        ownerId: 'u-priya',
        createdAt: offsetDate(today, -20)
      },
      {
        id: 'L-002',
        name: 'Sunita Rao',
        company: 'NexTech Systems India',
        email: 'sunita.rao@nextech.example.com',
        phone: '9845012345',
        source: 'Website',
        leadType: 'Bulk/Corporate order',
        productInterest: 'Hoodies',
        estimatedQty: 500,
        status: 'Converted',
        ownerId: 'u-priya',
        createdAt: offsetDate(today, -35)
      },
      {
        id: 'L-003',
        name: 'Rohan Kulkarni',
        company: 'Rohan Beats Music Media',
        email: 'collab@rohanbeats.example.com',
        phone: '9819987654',
        source: 'Instagram',
        leadType: 'Creator/Influencer collab',
        productInterest: 'Joggers',
        estimatedQty: 350,
        status: 'Converted',
        ownerId: 'u-priya',
        createdAt: offsetDate(today, -28)
      },
      {
        id: 'L-004',
        name: 'Vikram Singhal',
        company: 'Metro Retail Ventures',
        email: 'v.singhal@metrotrends.example.com',
        phone: '9833098765',
        source: 'Referral',
        leadType: 'Wholesale/Retail partner',
        productInterest: 'Shirts',
        estimatedQty: 2000,
        status: 'Qualified',
        ownerId: 'u-priya',
        createdAt: offsetDate(today, -15)
      },
      {
        id: 'L-005',
        name: 'Tanvi Deshmukh',
        company: 'VibePop Live Festivals',
        email: 'tanvi@vibepoplive.example.com',
        phone: '9892011223',
        source: 'Pop-up event',
        leadType: 'Bulk/Corporate order',
        productInterest: 'T-shirts',
        estimatedQty: 800,
        status: 'New',
        ownerId: 'u-priya',
        createdAt: offsetDate(today, -5)
      },
      {
        id: 'L-006',
        name: 'Devansh Parekh',
        company: 'Pulse Fitness Studios',
        email: 'devansh@pulsefit.example.com',
        phone: '9876543210',
        source: 'Cold outreach',
        leadType: 'Bulk/Corporate order',
        productInterest: 'Accessories',
        estimatedQty: 400,
        status: 'Contacted',
        ownerId: 'u-priya',
        createdAt: offsetDate(today, -8)
      },

      // Arjun's Leads (6)
      {
        id: 'L-007',
        name: 'Nikhil Roy',
        company: 'OtakuVerse Anime Studio',
        email: 'nikhil@otakuverse.example.com',
        phone: '9920199887',
        source: 'Website',
        leadType: 'Pop-culture licensing collab',
        productInterest: 'Hoodies',
        estimatedQty: 1500,
        status: 'Converted',
        ownerId: 'u-arjun',
        createdAt: offsetDate(today, -40)
      },
      {
        id: 'L-008',
        name: 'Prof. Sandeep Joshi',
        company: 'Zenith National University',
        email: 'sandeep.j@zenithuni.example.com',
        phone: '9769012345',
        source: 'Referral',
        leadType: 'College/Campus merch',
        productInterest: 'T-shirts',
        estimatedQty: 600,
        status: 'Converted',
        ownerId: 'u-arjun',
        createdAt: offsetDate(today, -30)
      },
      {
        id: 'L-009',
        name: 'Shreya Merchant',
        company: 'UrbanChic Concept Stores',
        email: 'shreya@urbanchic.example.com',
        phone: '9821155443',
        source: 'Referral',
        leadType: 'Wholesale/Retail partner',
        productInterest: 'Shirts',
        estimatedQty: 900,
        status: 'New',
        ownerId: 'u-arjun',
        createdAt: offsetDate(today, -2)
      },
      {
        id: 'L-010',
        name: 'Karan Vlogger',
        company: 'Karan Street Diaries',
        email: 'collab@karanstreet.example.com',
        phone: '9870022334',
        source: 'Instagram',
        leadType: 'Creator/Influencer collab',
        productInterest: 'Joggers',
        estimatedQty: 450,
        status: 'Contacted',
        ownerId: 'u-arjun',
        createdAt: offsetDate(today, -12)
      },
      {
        id: 'L-011',
        name: 'Sameer Sen',
        company: 'GamerGrid Esports League',
        email: 'sameer@gamergrid.example.com',
        phone: '9830099881',
        source: 'Website',
        leadType: 'Marketplace partner',
        productInterest: 'T-shirts',
        estimatedQty: 300,
        status: 'New',
        ownerId: 'u-arjun',
        createdAt: offsetDate(today, -1)
      },
      {
        id: 'L-012',
        name: 'Rajesh Bhatia',
        company: 'Aero Lounge & Nightclub',
        email: 'rajesh@aerolounge.example.com',
        phone: '9811122334',
        source: 'Cold outreach',
        leadType: 'Bulk/Corporate order',
        productInterest: 'Shirts',
        estimatedQty: 150,
        status: 'Unqualified',
        ownerId: 'u-arjun',
        createdAt: offsetDate(today, -18)
      }
    ];

    // 8 Deals: Prospecting 2, Proposal 2, Negotiation 1, Won 2, Lost 1.
    // Priya owns 4, Arjun owns 4. 4 linked to converted leads. At least 1 won this month.
    const deals = [
      // Priya's Deals (4)
      {
        id: 'D-001',
        title: '500 Heavyweight Fleece Hoodies',
        company: 'NexTech Systems India',
        contactName: 'Sunita Rao',
        productCategory: 'Hoodies',
        collection: 'Winter 26 Drop',
        quantity: 500,
        value: 650000,
        stage: 'Won',
        ownerId: 'u-priya',
        leadId: 'L-002',
        priority: 'High',
        expectedClose: offsetDate(today, -5),
        closedAt: sameMonthDate(today, -3),
        lostReason: null
      },
      {
        id: 'D-002',
        title: 'Rohan Beats Signature Cargo Joggers',
        company: 'Rohan Beats Music Media',
        contactName: 'Rohan Kulkarni',
        productCategory: 'Joggers',
        collection: 'Spring Beats 26',
        quantity: 350,
        value: 420000,
        stage: 'Negotiation',
        ownerId: 'u-priya',
        leadId: 'L-003',
        priority: 'High',
        expectedClose: offsetDate(today, 7),
        closedAt: null,
        lostReason: null
      },
      {
        id: 'D-003',
        title: 'Cuban Collar Linen Resort Shirts',
        company: 'Coastal Living Co.',
        contactName: 'Manish Talwar',
        productCategory: 'Shirts',
        collection: 'Summer Breeze 26',
        quantity: 400,
        value: 380000,
        stage: 'Proposal',
        ownerId: 'u-priya',
        leadId: null,
        priority: 'Medium',
        expectedClose: offsetDate(today, 14),
        closedAt: null,
        lostReason: null
      },
      {
        id: 'D-004',
        title: 'Oversized Minimalist Graphic Tees',
        company: 'Starlight Dance Academy',
        contactName: 'Preeti Chandra',
        productCategory: 'T-shirts',
        collection: 'Street Core 26',
        quantity: 250,
        value: 180000,
        stage: 'Lost',
        ownerId: 'u-priya',
        leadId: null,
        priority: 'Low',
        expectedClose: offsetDate(today, -10),
        closedAt: offsetDate(today, -8),
        lostReason: 'Budget constraints; chose a lower-spec local vendor'
      },

      // Arjun's Deals (4)
      {
        id: 'D-005',
        title: 'OtakuVerse Embroidered Anime Hoodies',
        company: 'OtakuVerse Anime Studio',
        contactName: 'Nikhil Roy',
        productCategory: 'Hoodies',
        collection: 'Anime Drop Vol 2',
        quantity: 1500,
        value: 1450000,
        stage: 'Won',
        ownerId: 'u-arjun',
        leadId: 'L-007',
        priority: 'High',
        expectedClose: offsetDate(today, -2),
        closedAt: sameMonthDate(today, -1),
        lostReason: null
      },
      {
        id: 'D-006',
        title: 'Bio-Washed Campus Crewneck Tees',
        company: 'Zenith National University',
        contactName: 'Prof. Sandeep Joshi',
        productCategory: 'T-shirts',
        collection: 'Campus Edition 26',
        quantity: 600,
        value: 290000,
        stage: 'Prospecting',
        ownerId: 'u-arjun',
        leadId: 'L-008',
        priority: 'Medium',
        expectedClose: offsetDate(today, 20),
        closedAt: null,
        lostReason: null
      },
      {
        id: 'D-007',
        title: 'Heavy Denim Cargo Joggers Launch',
        company: 'Drift Club Fashion',
        contactName: 'Tanya Arora',
        productCategory: 'Joggers',
        collection: 'Autumn Drop 26',
        quantity: 450,
        value: 540000,
        stage: 'Proposal',
        ownerId: 'u-arjun',
        leadId: null,
        priority: 'High',
        expectedClose: offsetDate(today, 12),
        closedAt: null,
        lostReason: null
      },
      {
        id: 'D-008',
        title: 'Vintage Washed Raw Indigo Jeans',
        company: 'RetroDenim Retail',
        contactName: 'Kunal Kapoor',
        productCategory: 'Jeans',
        collection: 'Raw Indigo 26',
        quantity: 350,
        value: 850000,
        stage: 'Prospecting',
        ownerId: 'u-arjun',
        leadId: null,
        priority: 'Low',
        expectedClose: offsetDate(today, 25),
        closedAt: null,
        lostReason: null
      }
    ];

    // 8 Tasks: 2 overdue, 1 due today, 3 upcoming, 2 done.
    const tasks = [
      {
        id: 'T-001',
        title: 'Send fabric GSM swatches and hoodie size chart',
        type: 'Sample dispatch',
        relatedType: 'deal',
        relatedId: 'D-002',
        ownerId: 'u-priya',
        dueDate: offsetDate(today, -3), // overdue
        status: 'Open'
      },
      {
        id: 'T-002',
        title: 'Follow-up WhatsApp on denim sample feedback',
        type: 'WhatsApp',
        relatedType: 'deal',
        relatedId: 'D-008',
        ownerId: 'u-arjun',
        dueDate: offsetDate(today, -2), // overdue
        status: 'Open'
      },
      {
        id: 'T-003',
        title: 'Call event director regarding campus merch contract',
        type: 'Call',
        relatedType: 'lead',
        relatedId: 'L-001',
        ownerId: 'u-priya',
        dueDate: today, // due today
        status: 'Open'
      },
      {
        id: 'T-004',
        title: 'Review retail distributor margin structure with Metro team',
        type: 'Meeting',
        relatedType: 'lead',
        relatedId: 'L-004',
        ownerId: 'u-priya',
        dueDate: offsetDate(today, 3), // upcoming
        status: 'Open'
      },
      {
        id: 'T-005',
        title: 'Email licensing agreement draft for anime embroidery',
        type: 'Email',
        relatedType: 'deal',
        relatedId: 'D-005',
        ownerId: 'u-arjun',
        dueDate: offsetDate(today, 4), // upcoming
        status: 'Open'
      },
      {
        id: 'T-006',
        title: 'WhatsApp influencer manager for tech-pack signoff',
        type: 'WhatsApp',
        relatedType: 'lead',
        relatedId: 'L-010',
        ownerId: 'u-arjun',
        dueDate: offsetDate(today, 6), // upcoming
        status: 'Open'
      },
      {
        id: 'T-007',
        title: 'Dispatch hoodie counter-sample to NexTech office',
        type: 'Sample dispatch',
        relatedType: 'deal',
        relatedId: 'D-001',
        ownerId: 'u-priya',
        dueDate: offsetDate(today, -6),
        status: 'Done'
      },
      {
        id: 'T-008',
        title: 'Initial discovery call with OtakuVerse merchandising head',
        type: 'Call',
        relatedType: 'deal',
        relatedId: 'D-005',
        ownerId: 'u-arjun',
        dueDate: offsetDate(today, -4),
        status: 'Done'
      }
    ];

    return {
      version: 1,
      users,
      leads,
      deals,
      tasks
    };
  };

  // Helper for current date YYYY-MM-DD
  CRM.getTodayStr = function () {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // HTML escape helper to prevent XSS
  CRM.escapeHTML = function (str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  // INR Currency formatter
  CRM.formatCurrency = function (val) {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(num);
  };

  // Safe Date formatter from YYYY-MM-DD
  CRM.formatDate = function (dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return '—';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const y = parts[0];
    const m = months[parseInt(parts[1], 10) - 1] || parts[1];
    const d = parseInt(parts[2], 10);
    return `${d} ${m} ${y}`;
  };
})(window.CRM);
