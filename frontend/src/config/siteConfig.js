import gstPortalChallanImg from '../assets/screenshots/gst-portal-challan.jpg';
import gstrReconciliationImg from '../assets/screenshots/gstr-reconciliation.jpg';
import tallyprimeWorkspaceImg from '../assets/screenshots/tallyprime-workspace.jpg';
import ewayBillPracticeImg from '../assets/screenshots/eway-bill-practice.jpg';
import tdsTraces26AsImg from '../assets/screenshots/tds-traces-26as.jpg';
import incomeTaxItrPracticeImg from '../assets/screenshots/income-tax-itr-practice.jpg';

/**
 * ============================================================================
 * STEPWAY TRAININGS — SITE CONFIGURATION & COURSE DATA
 * ============================================================================
 * Update future Login / Job Portal URLs, screenshot placeholders,
 * student success stories, and student reviews in this single file.
 */

export const ACTION_LINKS = {
  /**
   * Login destination configuration:
   * - loginMode: 'builtin' (uses the project's built-in LoginPage at /login),
   *              'external' (redirects to loginUrl below), or
   *              'coming-soon' (shows an honest unavailable/coming-soon state).
   */
  loginMode: 'builtin',
  loginUrl: null,

  /**
   * Job Portal destination configuration:
   * - Leave as `null` to display an honest "Coming Soon / Not Yet Configured" state at /job-portal.
   * - Set to your live URL string (e.g. 'https://jobs.stepwaytrainings.com') when ready.
   */
  jobPortalUrl: null,
};

export const CONTACT_INFO = {
  brand: 'Stepway Trainings',
  courseName: 'Practical Accountant Training',
  phones: ['9010952291', '9985593394'],
  address: 'Pappulamill Center Road, Bundar Road, Vijayawada',
};

export const HERO_CONTENT = {
  headline: 'Build practical accounting skills for the workplace',
  supportingMessage:
    'Learn accounting, TallyPrime 7.2, GST, E-Way Bill, E-Invoice, TDS, TCS, and Income Tax through guided lessons and 346 hours of hands-on practice.',
  facts: [
    { label: 'Duration', value: '3-month course' },
    { label: 'Certification', value: 'Certified course' },
    { label: 'Career Assistance', value: '100% Job Support' },
    { label: 'Total Training', value: '538 total hours (192 class + 346 practice)' },
    { label: 'Online Access', value: '1 year of online access' },
  ],
};

export const STEPWAY_OVERVIEW = {
  tagline: '10 years of training workplace-ready accountants in Vijayawada',
  stats: [
    { value: '10 Years', label: '10 years of excellence' },
    { value: '4,500+', label: '4,500+ students trained so far' },
    { value: '538 Hrs', label: '192 class + 346 practice hours' },
    { value: '1 Year', label: 'Online access included' },
  ],
  summary:
    'Training focuses on real invoices, live software workflows, and portal practice rather than textbook theory alone.',
  trainer: {
    name: 'Gopi Naik B',
    description:
      'CA background with real-time work experience, guiding students step by step through accounting, TallyPrime 7.2, GST, TDS/TCS, and Income Tax.',
  },
};

export const COURSE_HIGHLIGHTS = [
  {
    id: 'real-invoices',
    title: 'Real Business Invoices',
    description:
      'Practice entries using real company GST invoices and business records.',
  },
  {
    id: 'tally-prime',
    title: 'TallyPrime 7.2 Mastery',
    description:
      'Cover Basic, Advanced, Technical, and Reports levels in TallyPrime 7.2.',
  },
  {
    id: 'portal-logins',
    title: 'Live Portal Logins',
    description:
      'Practice GST returns, E-Way Bill, and E-Invoice workflows using provided logins.',
  },
  {
    id: 'online-and-sunday',
    title: '1-Year Online Access & Sunday Specials',
    description:
      'Includes 1 year of online access, online Income Tax (to ITR filing), and Sunday practice sessions.',
  },
];

export const LEARNING_PATH = [
  {
    step: 1,
    title: 'Accounting Foundations',
    detail: 'Journal entries, ledgers, Trial Balance, P&L, Balance Sheet, and banking.',
  },
  {
    step: 2,
    title: 'TallyPrime 7.2',
    detail: 'Company setup, vouchers, inventory, controls, and auditor-level reports.',
  },
  {
    step: 3,
    title: 'GST Accounting',
    detail: 'Real purchase/sales invoices, RCM, composition, and credit/debit notes.',
  },
  {
    step: 4,
    title: 'Returns & Reconciliation',
    detail: 'GSTR-1, GSTR-3B, GSTR-2A/2B & IMS matching, and GST challans.',
  },
  {
    step: 5,
    title: 'E-Way, E-Invoice, TDS, TCS & ITR',
    detail: 'Compliance portals, TRACES, Form 26AS, and ITR-1 to ITR-5 filing.',
  },
];

export const BROCHURE_TOTALS = {
  classHours: 192,
  practiceHours: 346,
  totalHours: 538,
};

export const MODULE_CATEGORIES = [
  'All',
  'Accounting & Tally',
  'GST & Compliance',
  'Taxation',
];

export const COURSE_MODULES = [
  {
    number: 1,
    category: 'Accounting & Tally',
    title: 'Accounting & Financial Statements',
    shortTitle: 'Core Accounting & Financial Statements',
    summary: 'Learn the full accounting cycle from daily journal entries and banking to auditor-level financial statements.',
    skillTags: ['Journal & Ledgers', 'Trial Balance', 'P&L & Balance Sheet', 'Year-End Closing', 'Banking & NEFT/RTGS'],
    scheduleTitle: 'Accounting & Financial Statements',
    classHours: 20,
    practiceHours: 25,
    duration: '13 days (Day 1–13)',
    topics: [
      'Business accounting concepts and the accounting cycle',
      'Transaction types, debit/credit rules, and accounting principles',
      'Journal entries, ledger posting and closing, and Trial Balance',
      'Trading Account, Profit and Loss Statement, and Balance Sheet',
      'Partnership profit distribution, company profit entries, depreciation, interest, financial-year closing, and provisional Income Tax/GST payable entries',
      'Auditor-level financial statement preparation',
      'Cheques, NEFT/RTGS, net banking, beneficiaries, and mobile banking',
      'Practice assignments and requested-topic classes',
    ],
  },
  {
    number: 2,
    category: 'Accounting & Tally',
    title: 'TallyPrime 7.2: Basic',
    shortTitle: 'TallyPrime 7.2 Essentials',
    summary: 'Set up companies, manage stock items, and record everyday accounting and inventory vouchers in TallyPrime 7.2.',
    skillTags: ['Company & Ledgers', 'Stock & Units', 'Accounting Vouchers', 'Orders & Notes'],
    scheduleTitle: 'TallyPrime 7.2 — Basic',
    classHours: 35,
    practiceHours: 65,
    duration: '22 days (Day 14–35)',
    topics: [
      'Software introduction, installation, and company setup/maintenance',
      'Groups, ledgers, opening balances, and common shortcuts',
      'Inventory items, groups, categories, units, and opening stock',
      'Purchase, sales, payment, receipt, contra, journal, debit note, and credit note vouchers',
      'Purchase/sales orders, receipt/delivery notes, rejection entries, stock journal, and physical stock',
      'Practice assignments or requested topics',
    ],
  },
  {
    number: 3,
    category: 'GST & Compliance',
    title: 'GST: Theory, Accounting & Returns',
    shortTitle: 'GST Accounting, Returns & Reconciliation',
    summary: 'Master GST rules, real-invoice accounting, portal return filing, and 2A/2B/IMS reconciliation.',
    skillTags: ['GST Registration & ITC', 'Real-Invoice Accounting', 'GSTR-1, 3B, CMP-08 & 9', 'GSTR-2A/2B & IMS Matching', 'Portal & Challan Work'],
    scheduleTitle: 'GST: Theory, Accounting & Returns',
    classHours: 60,
    practiceHours: 90,
    duration: '35 days (Day 36–70)',
    topicGroups: [
      {
        groupTitle: 'GST Foundations & Registration',
        items: [
          'GST concepts, supply, GST types, time/place/value of supply, and rates',
          'Input Tax Credit, set-off, and restricted/negative credit topics',
          'Composition scheme and GST registration process',
        ],
      },
      {
        groupTitle: 'GST Accounting (Real Business Data)',
        items: [
          'GST accounting for traders, manufacturers, and service providers',
          'Purchase/sales invoices, debit/credit notes, and expense/asset bills using business data',
          'Advance receipts, adjustments, Reverse Charge Mechanism, and RCM portal practice',
          'Composition accounting, bill of supply, CMP-08, and GSTR-4',
        ],
      },
      {
        groupTitle: 'Returns & Portal Work',
        items: [
          'GSTR-1, GSTR-3B, GSTR-2A, GSTR-2B, CMP-08, and GSTR-4',
          'Portal return filing, software/offline filing methods, and challan payment',
          'GST credit, cash, and liability ledgers, ITC adjustments, DSC, portal errors, and filed forms',
          'GSTR-9, registration cancellation, GSTR-10, and registration-detail amendments',
          'Hands-on GST portal practice with provided logins',
        ],
      },
      {
        groupTitle: 'Reconciliation & IMS',
        items: [
          'Reconciliation between GSTR-2A/2B and purchase records',
          'IMS invoice review and reconciliation',
        ],
      },
    ],
    topics: [
      'GST concepts, supply, GST types, time/place/value of supply, and rates',
      'Input Tax Credit, set-off, and restricted/negative credit topics',
      'Composition scheme and GST registration process',
      'GST accounting for traders, manufacturers, and service providers',
      'Purchase/sales invoices, debit/credit notes, and expense/asset bills using business data',
      'Advance receipts, adjustments, Reverse Charge Mechanism, and RCM portal practice',
      'Composition accounting, bill of supply, CMP-08, and GSTR-4',
      'GSTR-1, GSTR-3B, GSTR-2A, GSTR-2B, CMP-08, and GSTR-4',
      'Portal return filing, software/offline filing methods, and challan payment',
      'Reconciliation between GSTR-2A/2B and purchase records',
      'IMS invoice review and reconciliation',
      'GST credit, cash, and liability ledgers, ITC adjustments, DSC, portal errors, and filed forms',
      'GSTR-9, registration cancellation, GSTR-10, and registration-detail amendments',
      'Hands-on GST portal practice with provided logins',
    ],
  },
  {
    number: 4,
    category: 'GST & Compliance',
    title: 'GST E-Way Bill',
    shortTitle: 'E-Way Bill Workflows',
    summary: 'Generate, update, and manage E-Way Bills both in TallyPrime and on the official portal.',
    skillTags: ['Applicability & Rules', 'Single & Bulk Generation', 'Part-B & Validity Extension', 'Tally-Portal Sync'],
    scheduleTitle: 'GST E-Way Bill',
    classHours: 5,
    practiceHours: 10,
    duration: '3 days (Day 71–73)',
    topics: [
      'E-Way Bill fundamentals, applicability, exemptions, and required documents',
      'Portal setup and inward/outward supply workflows',
      'Generation, validity, Bill To/Ship To, cancellation, amendment, validity extension, vehicle changes, and distance checks',
      'Tally setup, individual/bulk generation, Part-B updates, portal integration, and reports',
      'Portal practice using the provided login',
    ],
  },
  {
    number: 5,
    category: 'GST & Compliance',
    title: 'GST E-Invoice',
    shortTitle: 'E-Invoicing & API Setup',
    summary: 'Configure API access and automate E-Invoice generation and cancellation from Tally.',
    skillTags: ['E-Invoice Rules', 'API User Setup', 'Auto Generation', 'Portal Practice'],
    scheduleTitle: 'GST E-Invoice',
    classHours: 3,
    practiceHours: 6,
    duration: '2 days (Day 74–75)',
    topics: [
      'E-invoicing purpose, applicability, exemptions, benefits, and required fields',
      'Portal registration and API user setup',
      'Tally configuration, generation, and cancellation',
      'Tally/portal integration, invoice workflow, automation, and reports',
      'Portal practice using the provided login',
    ],
  },
  {
    number: 6,
    category: 'Accounting & Tally',
    title: 'TallyPrime 7.2: Advanced',
    shortTitle: 'Advanced Tally & Controls',
    summary: 'Manage multi-godown stock, bank reconciliation, bill-wise ageing, cost centres, and POS billing.',
    skillTags: ['Godowns & Batches', 'Bank Reconciliation', 'Bill-Wise Ageing', 'Cost Centres & POS'],
    scheduleTitle: 'TallyPrime 7.2 — Advanced',
    classHours: 14,
    practiceHours: 30,
    duration: '5 days',
    topics: [
      'Godowns/locations, stock movements, location reports, batches, and expired batches',
      'Price levels and price lists',
      'Cheque deposits, cheque register/book/printing, post-dated cheques, bank reconciliation, payment advice, and net banking entries',
      'Bill-wise records, receivables/payables, ageing, reminders, and confirmations',
      'Interest calculations on bills, loans, and finances',
      'Cost centres/categories, POS billing, invoice printing, discounts, inclusive GST, and MRP setup',
    ],
  },
  {
    number: 7,
    category: 'Accounting & Tally',
    title: 'TallyPrime 7.2: Technical',
    shortTitle: 'Tally Data Security & Remote Access',
    summary: 'Handle company backups, data repair, Tally Vault security, user controls, and remote browser access.',
    skillTags: ['Backup & Data Repair', 'Tally Vault & Users', 'Browser Reports & Tally.NET'],
    scheduleTitle: 'TallyPrime 7.2 — Technical',
    classHours: 3,
    practiceHours: 6,
    duration: '1 day (Sunday special)',
    topics: [
      'Backup, restore, data packaging/mailing, data paths, and data repair',
      'Tally Vault and user controls',
      'Browser reports, Tally.NET, connectivity, and remote access',
    ],
  },
  {
    number: 8,
    category: 'Accounting & Tally',
    title: 'TallyPrime 7.2: Reports',
    shortTitle: 'Business & Inventory Reporting',
    summary: 'Read, export, and print financial, outstanding, and inventory reports for day-to-day decisions.',
    skillTags: ['Day Book & Registers', 'Payables/Receivables', 'Stock Summaries', 'PDF/Excel Export'],
    scheduleTitle: 'TallyPrime 7.2 — Reports',
    classHours: null,
    practiceHours: null,
    duration: 'Day 80–81',
    topics: [
      'Day Book, ledger statements, group summaries, debtors/creditors, sales/purchase registers, cash/bank books, outstanding amounts, Trial Balance, and statistics',
      'Stock item, stock query, stock group, and stock category reports',
      'How reports are opened, exported to PDF/Excel, printed, and used',
    ],
  },
  {
    number: 9,
    category: 'Taxation',
    title: 'TDS',
    shortTitle: 'TDS Deductions & TRACES',
    summary: 'Compute salary and non-salary TDS, pay challans, file Forms 24Q/26Q, and work on TRACES.',
    skillTags: ['Sec 192 & 194B–194Q', 'Tally TDS & Challans', 'Forms 24Q, 26Q & 27A', 'TRACES, 16/16A & 26AS'],
    scheduleTitle: 'TDS',
    classHours: 16,
    practiceHours: 32,
    duration: '7 days (Day 82–88)',
    topics: [
      'TDS concepts and salary/non-salary examples',
      'Section 192, sections 194B–194J, section 194Q, and deduction workflow',
      'Tally setup, ledgers, payment types, deduction entries, challan autofill, and reconciliation',
      'Online challan payment, TAN, Forms 24Q and 26Q, due dates, fees, interest, penalties, filing tools, and Tally return files',
      'Real-time practice, Form 27A, token receipt number, TRACES, Forms 16/16A, and Form 26AS',
    ],
  },
  {
    number: 10,
    category: 'Taxation',
    title: 'TCS',
    shortTitle: 'TCS Collection & Form 27EQ',
    summary: 'Apply section 206C(1H) TCS rules in Tally, pay Form 281 challans, and issue Form 27D certificates.',
    skillTags: ['Section 206C(1H)', 'Tally TCS Entries', 'Form 281 & 27EQ', 'Form 27D Certificate'],
    scheduleTitle: 'TCS',
    classHours: 6,
    practiceHours: 12,
    duration: '3 days (Day 89–90)',
    topics: [
      'TCS fundamentals, provisions, and section 206C(1H)',
      'Tally setup, collection entries, payment nature, challan autofill, and reconciliation',
      'Online Form 281 payment, Form 27EQ filing, Form 27A, and Form 27D certificate',
    ],
  },
  {
    number: 11,
    category: 'Taxation',
    title: 'Income Tax: Basics to ITR Filing',
    shortTitle: 'Income Tax & ITR Filing (Online)',
    summary: 'Compute total income across all five heads online and file ITR-1 through ITR-5.',
    skillTags: ['5 Heads of Income', '44AD/ADA/AE & Sec 80', 'Tax Slab Computation', 'ITR-1 to ITR-5 Filing'],
    scheduleTitle: 'Income Tax',
    classHours: 30,
    practiceHours: 70,
    duration: 'Online',
    topics: [
      'Online learning module',
      'Income-tax basics, residential status, scope of total income, exemptions, and heads of income',
      'Salary, house property, business/profession, presumptive income under sections 44AD/44ADA/44AE, capital gains, section 54, and other sources',
      'Clubbing, loss set-off/carry-forward, section 80 deductions, total-income computation, slab rates, and an example computation',
      'ITR forms, client information, the Income Tax portal, Form 26AS, and ITR-1 to ITR-5 filing through official or private software',
    ],
  },
];

export const PRACTICE_AREAS = [
  {
    id: 'real-invoices',
    title: 'Real Business GST Invoices & Data',
    description:
      'Students record purchase and sales invoices, debit/credit notes, and expense or asset bills modeled on real company transactions.',
  },
  {
    id: 'tally-accounting',
    title: 'Tally Accounting & Inventory Tasks',
    description:
      'Hands-on execution across vouchers, stock groups, godowns, batches, price lists, bank reconciliation, and bill-wise ageing.',
  },
  {
    id: 'gst-returns',
    title: 'GST Returns & Portal Workflows',
    description:
      'Guided practice using provided portal logins for GSTR-1, GSTR-3B, CMP-08, GSTR-4, RCM workflows, and GST challan payments.',
  },
  {
    id: 'reconciliation-ims',
    title: 'GST Invoice Reconciliation & IMS',
    description:
      'Match Tally purchase registers against GSTR-2A/2B and review supplier invoices in IMS (accept, reject, or keep pending).',
  },
  {
    id: 'eway-einvoice',
    title: 'E-Way Bill & E-Invoice Exercises',
    description:
      'Practice portal registration, single/bulk E-Way Bill generation, Part-B vehicle updates, API user setup, and E-Invoice integration.',
  },
  {
    id: 'reports-tds-tcs',
    title: 'Reports, TDS, TCS & Sunday Specials',
    description:
      'Export auditor-ready Tally reports to PDF/Excel, run TDS/TCS challan & return files (24Q, 26Q, 27EQ), and attend special Sunday practice sessions.',
  },
];

export const PRACTICE_CATEGORIES = [
  'All',
  'GST & Portals',
  'Tally Prime',
  'TDS & ITR',
];

/**
 * Replaceable Screenshot Gallery
 * Add local images under src/assets/ or public/ and set `imageSrc` when supplied by Stepway.
 */
export const SCREENSHOT_PLACEHOLDERS = [
  {
    id: 'gst-portal-practice',
    category: 'GST & Portals',
    title: 'GST Portal Return & Challan Practice',
    caption: 'Real-time GST portal return dashboard, services, and challan creation/payment exercises.',
    imageSrc: gstPortalChallanImg,
  },
  {
    id: 'ims-reconciliation',
    category: 'GST & Portals',
    title: 'GSTR-2A/2B & IMS Reconciliation',
    caption: 'GSTR-1, GSTR-2A, and GSTR-3B return preparation and purchase invoice reconciliation.',
    imageSrc: gstrReconciliationImg,
  },
  {
    id: 'tally-prime-workspace',
    category: 'Tally Prime',
    title: 'TallyPrime 7.2 Accounting & Inventory',
    caption: 'Gateway of TallyPrime workspace for masters, vouchers, banking, and financial reports.',
    imageSrc: tallyprimeWorkspaceImg,
  },
  {
    id: 'eway-einvoice-practice',
    category: 'GST & Portals',
    title: 'E-Way Bill & E-Invoice Exercises',
    caption: 'E-Way Bill system workflow covering Part-A, Part-B vehicle details, and printing.',
    imageSrc: ewayBillPracticeImg,
  },
  {
    id: 'tds-traces-workflow',
    category: 'TDS & ITR',
    title: 'TDS, TRACES & Form 26AS Practice',
    caption: 'TDS TRACES Form 26AS annual tax statement reconciliation and deduction verification.',
    imageSrc: tdsTraces26AsImg,
  },
  {
    id: 'itr-filing-workflow',
    category: 'TDS & ITR',
    title: 'Income Tax & ITR-1 to ITR-5 Practice',
    caption: 'Income Tax e-Filing portal navigation, computation worksheets, and ITR-1 to ITR-5 filing exercises.',
    imageSrc: incomeTaxItrPracticeImg,
  },
];

/**
 * Success Stories
 * Add authentic Stepway student stories here when supplied:
 * { id: 'story-1', name: '...', role: '...', quote: '...' }
 */
export const SUCCESS_STORIES = [];

/**
 * Student Reviews & Ratings
 * Add authentic Stepway student reviews here when supplied:
 * { id: 'review-1', name: '...', rating: 5, text: '...', date: '...' }
 */
export const REVIEWS = [];
