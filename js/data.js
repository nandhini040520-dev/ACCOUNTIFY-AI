/**
 * Accountify AI — Shared Sample Dataset (Phase 1 Frontend Prototype)
 * Contains realistic mock student data, 8 core accountancy subjects,
 * bilingual (English & Tamil) sample AI Tutor conversations, and Phase 2 module previews.
 */

window.AccountifyData = {
  defaultStudent: {
    fullName: 'Karthik Subramanian',
    email: 'karthik.bcom@student.edu',
    college: 'Presidency College of Commerce',
    degree: 'B.Com (Accounting & Finance)',
    academicYear: '2nd Year',
    semester: 'Semester IV',
    streakDays: 11,
    isPreviewProfile: true
  },

  dashboardMetrics: {
    totalSubjects: 8,
    completedLessons: 42,
    totalLessons: 96,
    problemsSolved: 128,
    overallProgress: 68
  },

  subjects: [
    {
      id: 'financial-accounting',
      name: 'Financial Accounting',
      yearGroup: 'year-1',
      yearLabel: '1st Year',
      semester: 'Sem I & II',
      icon: 'book-open',
      accent: '',
      shortDesc: 'Master journal entries, ledgers, trial balance, depreciation, bank reconciliation, and final accounts.',
      completedLessons: 10,
      totalLessons: 12,
      progress: 83,
      lastStudied: '2 hours ago',
      units: [
        { title: 'Double-Entry Bookkeeping & Golden Rules', done: true },
        { title: 'Trial Balance & Rectification of Errors', done: true },
        { title: 'Depreciation Accounting (SLM & WDV)', done: true },
        { title: 'Trading, P&L Account & Balance Sheet Adjustments', done: false }
      ],
      keyFormulas: [
        'Assets = Liabilities + Owner’s Equity',
        'SLM Depreciation = (Cost − Scrap Value) / Useful Life',
        'Gross Profit = Net Sales − Cost of Goods Sold'
      ],
      samplePrompt: 'Pass journal entries for credit purchase with 10% trade discount and 2% cash discount.'
    },
    {
      id: 'corporate-accounting',
      name: 'Corporate Accounting',
      yearGroup: 'year-2',
      yearLabel: '2nd Year',
      semester: 'Sem III & IV',
      icon: 'building',
      accent: 'icon-box-indigo',
      shortDesc: 'Learn issue and forfeiture of shares, debentures, redemption, amalgamation, and Schedule III statements.',
      completedLessons: 8,
      totalLessons: 12,
      progress: 67,
      lastStudied: 'Yesterday',
      units: [
        { title: 'Issue, Forfeiture & Re-issue of Equity Shares', done: true },
        { title: 'Issue & Redemption of Debentures', done: true },
        { title: 'Valuation of Goodwill & Shares', done: false },
        { title: 'Company Final Accounts (Schedule III Format)', done: false }
      ],
      keyFormulas: [
        'Capital Reserve = Forfeited Amount on Re-issued Shares − Re-issue Discount',
        'Super Profit = Average Profit − Normal Profit'
      ],
      samplePrompt: 'Explain the journal entries for forfeiture and re-issue of shares issued at par.'
    },
    {
      id: 'cost-accounting',
      name: 'Cost Accounting',
      yearGroup: 'year-2',
      yearLabel: '2nd Year',
      semester: 'Sem IV',
      icon: 'layers',
      accent: 'icon-box-amber',
      shortDesc: 'Prepare cost sheets, control material inventory (EOQ, FIFO/LIFO), allocate overheads, and reconcile profits.',
      completedLessons: 6,
      totalLessons: 12,
      progress: 50,
      lastStudied: '3 days ago',
      units: [
        { title: 'Cost Sheet & Elements of Cost', done: true },
        { title: 'Material Control: EOQ, FIFO & LIFO Stores Ledger', done: true },
        { title: 'Labour Remuneration & Overhead Absorption', done: false },
        { title: 'Process Costing & Normal/Abnormal Loss', done: false }
      ],
      keyFormulas: [
        'Prime Cost = Direct Material + Direct Labour + Direct Expenses',
        'EOQ = √(2 × Annual Demand × Ordering Cost / Carrying Cost per Unit)'
      ],
      samplePrompt: 'How do you calculate Prime Cost, Works Cost, and Cost of Production in a Cost Sheet?'
    },
    {
      id: 'management-accounting',
      name: 'Management Accounting',
      yearGroup: 'final-year',
      yearLabel: 'Final Year',
      semester: 'Sem V',
      icon: 'bar-chart',
      accent: 'icon-box-green',
      shortDesc: 'Analyze financial ratios, cash flow statements, marginal costing, break-even points, and flexible budgets.',
      completedLessons: 5,
      totalLessons: 12,
      progress: 42,
      lastStudied: '4 days ago',
      units: [
        { title: 'Ratio Analysis (Liquidity, Solvency & Profitability)', done: true },
        { title: 'Fund Flow & Cash Flow Statement (AS-3)', done: true },
        { title: 'Marginal Costing, P/V Ratio & Break-Even Analysis', done: false },
        { title: 'Budgetary Control & Variance Analysis', done: false }
      ],
      keyFormulas: [
        'P/V Ratio = (Contribution / Sales) × 100',
        'Break-Even Sales (Units) = Fixed Cost / Contribution per Unit'
      ],
      samplePrompt: 'Calculate Break-Even Point and Margin of Safety with a simple numerical example.'
    },
    {
      id: 'partnership-accounting',
      name: 'Partnership Accounting',
      yearGroup: 'year-1',
      yearLabel: '1st Year',
      semester: 'Sem II',
      icon: 'users',
      accent: '',
      shortDesc: 'Solve admission, retirement, death of a partner, goodwill treatment, revaluation, and firm dissolution.',
      completedLessons: 7,
      totalLessons: 12,
      progress: 58,
      lastStudied: '5 days ago',
      units: [
        { title: 'Profit & Loss Appropriation & Capital Accounts', done: true },
        { title: 'Admission of a Partner & Sacrificing Ratio', done: true },
        { title: 'Retirement & Death of a Partner', done: false },
        { title: 'Dissolution of Firm & Garner vs. Murray Rule', done: false }
      ],
      keyFormulas: [
        'Sacrificing Ratio = Old Profit Share − New Profit Share',
        'Gaining Ratio = New Profit Share − Old Profit Share'
      ],
      samplePrompt: 'Explain how goodwill is treated when a new partner brings cash for goodwill.'
    },
    {
      id: 'taxation-gst',
      name: 'Taxation and GST',
      yearGroup: 'final-year',
      yearLabel: 'Final Year',
      semester: 'Sem V & VI',
      icon: 'receipt',
      accent: 'icon-box-amber',
      shortDesc: 'Compute taxable income under five heads, residential status, deductions, and CGST/SGST/IGST Input Tax Credit.',
      completedLessons: 4,
      totalLessons: 12,
      progress: 33,
      lastStudied: '1 week ago',
      units: [
        { title: 'Residential Status & Scope of Total Income', done: true },
        { title: 'Income from Salary & House Property', done: true },
        { title: 'Profits & Gains of Business, Capital Gains & Deductions', done: false },
        { title: 'GST Framework: CGST, SGST, IGST & Input Tax Credit (ITC)', done: false }
      ],
      keyFormulas: [
        'Net GST Payable = Output GST Liability − Eligible Input Tax Credit (ITC)',
        'IGST Credit Set-off Order: First IGST, then CGST / SGST'
      ],
      samplePrompt: 'How does GST Input Tax Credit (ITC) set-off work between IGST, CGST, and SGST?'
    },
    {
      id: 'auditing',
      name: 'Auditing',
      yearGroup: 'final-year',
      yearLabel: 'Final Year',
      semester: 'Sem VI',
      icon: 'shield-check',
      accent: 'icon-box-indigo',
      shortDesc: 'Understand audit planning, internal control, vouching, verification of assets, and company audit reports.',
      completedLessons: 2,
      totalLessons: 12,
      progress: 17,
      lastStudied: '2 weeks ago',
      units: [
        { title: 'Objectives, Types of Audit & Audit Programme', done: true },
        { title: 'Internal Check, Internal Control & Test Checking', done: false },
        { title: 'Vouching of Cash & Trading Transactions', done: false },
        { title: 'Verification of Assets & Statutory Audit Report', done: false }
      ],
      keyFormulas: [
        'Vouching = Examining documentary evidence supporting ledger entries',
        'Verification = Confirming existence, ownership, and valuation of assets'
      ],
      samplePrompt: 'What is the difference between Vouching and Verification in Auditing?'
    },
    {
      id: 'financial-management',
      name: 'Financial Management',
      yearGroup: 'final-year',
      yearLabel: 'Final Year',
      semester: 'Sem VI',
      icon: 'trending-up',
      accent: 'icon-box-green',
      shortDesc: 'Master time value of money, cost of capital (WACC), capital budgeting (NPV, IRR), and working capital.',
      completedLessons: 0,
      totalLessons: 12,
      progress: 8,
      lastStudied: 'Not started yet',
      units: [
        { title: 'Time Value of Money & Risk-Return Trade-off', done: false },
        { title: 'Cost of Capital (Kd, Ke, Kp & WACC)', done: false },
        { title: 'Capital Budgeting: Payback, NPV & IRR', done: false },
        { title: 'Capital Structure, Leverage & Working Capital Management', done: false }
      ],
      keyFormulas: [
        'NPV = Σ [Cash Inflow / (1 + r)^t] − Initial Investment',
        'Operating Leverage = Contribution / EBIT'
      ],
      samplePrompt: 'Explain NPV vs IRR in Capital Budgeting decisions with simple formulas.'
    }
  ],

  upcomingActivities: [
    {
      id: 'act-1',
      title: 'Solve 5 Journal Entry problems with Trade & Cash Discounts',
      subject: 'Financial Accounting',
      due: 'Today • 25 mins',
      completed: false
    },
    {
      id: 'act-2',
      title: 'Revise Forfeiture & Re-issue of Shares accounting entries',
      subject: 'Corporate Accounting',
      due: 'Tomorrow • 35 mins',
      completed: false
    },
    {
      id: 'act-3',
      title: 'Complete GST Input Tax Credit (ITC) illustration worksheet',
      subject: 'Taxation and GST',
      due: 'In 2 days • 30 mins',
      completed: true
    },
    {
      id: 'act-4',
      title: 'Practice Break-Even Point & P/V Ratio semester past questions',
      subject: 'Management Accounting',
      due: 'This Weekend • 40 mins',
      completed: false
    }
  ],

  notifications: [
    {
      title: 'Supabase Auth Connected',
      detail: 'Your student session and profile are protected via Supabase Row Level Security.',
      time: 'Active'
    },
    {
      title: 'Sample Learning Metrics',
      detail: 'Course progress bars and study tasks remain sample previews until Phase 3.',
      time: 'Info'
    },
    {
      title: 'Tamil Explanations Ready',
      detail: 'Switch between English and தமிழ் (Tamil) inside the AI Accountancy Tutor.',
      time: 'Tip'
    }
  ],

  tutorExamples: [
    {
      id: 'journal-discount',
      label: 'Journal Entry: Trade & Cash Discount',
      subject: 'Financial Accounting',
      prompt: 'Pass journal entries for goods purchased Rs. 40,000 at 10% trade discount and paid cash with 2% cash discount.'
    },
    {
      id: 'depreciation',
      label: 'Depreciation: SLM vs WDV',
      subject: 'Financial Accounting',
      prompt: 'Explain Straight Line Method (SLM) vs Written Down Value (WDV) depreciation with a quick comparison.'
    },
    {
      id: 'bep-formula',
      label: 'Break-Even Point & P/V Ratio',
      subject: 'Management Accounting',
      prompt: 'How do we calculate P/V Ratio and Break-Even Point? Give a solved numerical example.'
    },
    {
      id: 'gst-itc',
      label: 'GST Input Tax Credit (ITC)',
      subject: 'Taxation and GST',
      prompt: 'Explain how Input Tax Credit (ITC) reduces net GST payable for a trader.'
    },
    {
      id: 'vouching-verification',
      label: 'Vouching vs Verification',
      subject: 'Auditing',
      prompt: 'What is the difference between Vouching and Verification in Auditing?'
    }
  ],

  tutorSampleResponses: {
    'journal-discount': {
      en: {
        title: 'Journal Entry — Trade Discount vs. Cash Discount',
        intro: 'Remember the golden rule: Trade Discount is deducted directly from the invoice price and is never recorded in the books, whereas Cash Discount is recorded when payment is settled.',
        steps: [
          'List Price = Rs. 40,000',
          'Less: 10% Trade Discount = Rs. 4,000 → Net Purchase Value = Rs. 36,000',
          'Less: 2% Cash Discount on Rs. 36,000 = Rs. 720',
          'Net Cash Paid = Rs. 36,000 − Rs. 720 = Rs. 35,280'
        ],
        table: [
          { particulars: 'Purchases A/c Dr.', dr: '36,000', cr: '' },
          { particulars: 'To Cash A/c', dr: '', cr: '35,280', indent: true },
          { particulars: 'To Discount Received A/c', dr: '', cr: '720', indent: true }
        ],
        note: 'Narration: Being goods purchased at 10% trade discount and settled immediately with 2% cash discount.'
      },
      ta: {
        title: 'குறிப்பேட்டுப் பதிவு (Journal Entry) — வணிகத் தள்ளுபடி & ரொக்கத் தள்ளுபடி',
        intro: 'முக்கிய விதி: வணிகத் தள்ளுபடி (Trade Discount) பட்டியல் விலையிலிருந்து நேரடியாகக் கழிக்கப்படும்; கணக்குப் புத்தகத்தில் தனியாகப் பதிவு செய்யப்படாது. ஆனால் ரொக்கத் தள்ளுபடி (Cash Discount) கட்டாயம் பதிவு செய்யப்படும்.',
        steps: [
          'பட்டியல் விலை (List Price) = ரூ. 40,000',
          'கழிவு: 10% வணிகத் தள்ளுபடி = ரூ. 4,000 → நிகர கொள்முதல் = ரூ. 36,000',
          'கழிவு: ரூ. 36,000 மீது 2% ரொக்கத் தள்ளுபடி = ரூ. 720',
          'செலுத்திய நிகர ரொக்கம் = ரூ. 36,000 − ரூ. 720 = ரூ. 35,280'
        ],
        table: [
          { particulars: 'கொள்முதல் கணக்கு (Purchases A/c) பற்று', dr: '36,000', cr: '' },
          { particulars: 'ரொக்கக் கணக்கு (To Cash A/c) வரவு', dr: '', cr: '35,280', indent: true },
          { particulars: 'பெற்ற தள்ளுபடி கணக்கு (To Discount Received A/c) வரவு', dr: '', cr: '720', indent: true }
        ],
        note: 'விளக்கம்: 10% வணிகத் தள்ளுபடி மற்றும் 2% ரொக்கத் தள்ளுபடியுடன் சரக்கு வாங்கியது.'
      }
    },
    'depreciation': {
      en: {
        title: 'Straight Line Method (SLM) vs. Written Down Value (WDV)',
        intro: 'Both methods allocate the cost of a fixed asset over its useful life, but the calculation base differs every year.',
        steps: [
          'SLM: Depreciation is charged at a fixed percentage on the Original Cost every year. Annual amount stays constant.',
          'WDV: Depreciation is charged on the diminishing Book Value (Cost − Accumulated Depreciation). Annual amount decreases each year.',
          'Exam Tip: WDV is recognized under the Income Tax Act, while Companies Act schedules allow systematic allocation.'
        ],
        table: [
          { particulars: 'Year 1 (Rs. 1,00,000 @ 10%) — SLM vs WDV', dr: '10,000', cr: '10,000' },
          { particulars: 'Year 2 — SLM (on 1,00,000) vs WDV (on 90,000)', dr: '10,000', cr: '9,000' },
          { particulars: 'Year 3 — SLM (on 1,00,000) vs WDV (on 81,000)', dr: '10,000', cr: '8,100' }
        ],
        note: 'Table columns above compare Annual Depreciation under SLM (left) vs WDV (right).'
      },
      ta: {
        title: 'நேர்க்கோட்டு முறை (SLM) மற்றும் குறைந்து செல் மதிப்பு முறை (WDV) வேறுபாடு',
        intro: 'நிலைச் சொத்தின் (Fixed Asset) மதிப்பு தேய்மானத்தைக் கணக்கிட இந்த இரு முறைகளும் பயன்படுகின்றன.',
        steps: [
          'நேர்க்கோட்டு முறை (SLM): ஒவ்வொரு ஆண்டும் சொத்தின் அசல் அடக்க விலையின் (Original Cost) மீது ஒரே அளவு தேய்மானம் கணக்கிடப்படும்.',
          'குறைந்து செல் மதிப்பு முறை (WDV): ஒவ்வொரு ஆண்டும் கழித்த பின் உள்ள ஏட்டு மதிப்பின் (Book Value) மீது தேய்மானம் கணக்கிடப்படும்; இதனால் ஆண்டுதோறும் தேய்மானம் குறையும்.',
          'தேர்வு குறிப்பு: வருமான வரிச் சட்டத்தின் கீழ் WDV முறை பெரிதும் பின்பற்றப்படுகிறது.'
        ],
        table: [
          { particulars: 'ஆண்டு 1 (ரூ. 1,00,000 @ 10%) — SLM / WDV', dr: '10,000', cr: '10,000' },
          { particulars: 'ஆண்டு 2 — SLM (1,00,000 மீது) / WDV (90,000 மீது)', dr: '10,000', cr: '9,000' },
          { particulars: 'ஆண்டு 3 — SLM (1,00,000 மீது) / WDV (81,000 மீது)', dr: '10,000', cr: '8,100' }
        ],
        note: 'குறிப்பு: இடது பக்கம் SLM தேய்மானமும், வலது பக்கம் WDV தேய்மானமும் காட்டப்பட்டுள்ளன.'
      }
    },
    'bep-formula': {
      en: {
        title: 'P/V Ratio & Break-Even Point (BEP) Explained',
        intro: 'Break-Even Point is the sales level where Total Revenue equals Total Cost — resulting in zero profit and zero loss.',
        steps: [
          'Suppose Selling Price = Rs. 50/unit, Variable Cost = Rs. 30/unit, and Fixed Cost = Rs. 1,00,000.',
          'Contribution per unit = Rs. 50 − Rs. 30 = Rs. 20.',
          'P/V Ratio = (Contribution / Sales) × 100 = (20 / 50) × 100 = 40%.',
          'BEP (Units) = Fixed Cost / Contribution per unit = 1,00,000 / 20 = 5,000 units.',
          'BEP (Rs.) = Fixed Cost / P/V Ratio = 1,00,000 / 40% = Rs. 2,50,000.'
        ],
        note: 'Sales above 5,000 units form the Margin of Safety and directly generate profit at 40% P/V Ratio.'
      },
      ta: {
        title: 'இலாப-நட்டமற்ற புள்ளி (Break-Even Point) மற்றும் P/V விகிதம்',
        intro: 'மொத்த விற்பனையும் மொத்த செலவும் சமமாக இருக்கும் நிலை "இலாப-நட்டமற்ற புள்ளி (BEP)" ஆகும். இங்கு இலாபமும் இல்லை, நட்டமும் இல்லை.',
        steps: [
          'எடுத்துக்காட்டு: விற்பனை விலை = ரூ. 50/அலகு, மாறும் செலவு = ரூ. 30/அலகு, நிலைச் செலவு = ரூ. 1,00,000.',
          'பங்களிப்பு (Contribution) = ரூ. 50 − ரூ. 30 = ரூ. 20/அலகு.',
          'P/V விகிதம் = (20 / 50) × 100 = 40%.',
          'BEP (அலகுகள்) = நிலைச் செலவு / ஒரு அலகுப் பங்களிப்பு = 1,00,000 / 20 = 5,000 அலகுகள்.',
          'BEP (ரூபாய்) = 1,00,000 / 40% = ரூ. 2,50,000.'
        ],
        note: '5,000 அலகுகளுக்கு மேல் விற்கப்படும் ஒவ்வொரு அலகும் 40% விகிதத்தில் நிறுவனத்திற்கு நேரடி இலாபத்தைத் தரும்.'
      }
    },
    'gst-itc': {
      en: {
        title: 'GST Input Tax Credit (ITC) Mechanism',
        intro: 'Input Tax Credit prevents cascading ("tax on tax") by allowing businesses to subtract GST paid on purchases from GST collected on sales.',
        steps: [
          'Suppose a trader buys goods for Rs. 1,00,000 + 18% GST → Input Tax Paid = Rs. 18,000.',
          'The trader sells goods for Rs. 1,40,000 + 18% GST → Output Tax Collected = Rs. 25,200.',
          'Net GST Payable to Government = Output GST (Rs. 25,200) − Input ITC (Rs. 18,000) = Rs. 7,200.'
        ],
        note: 'Always verify set-off priority: IGST credit must be exhausted first before utilizing CGST or SGST credit.'
      },
      ta: {
        title: 'சரக்கு மற்றும் சேவை வரி (GST) — உள்ளீட்டு வரி வரவு (Input Tax Credit)',
        intro: 'வணிகர்கள் சரக்கு வாங்கும் போது செலுத்திய வரியை (Input Tax), விற்கும் போது வசூலிக்கும் வரியிலிருந்து (Output Tax) கழித்துக் கொள்ளும் முறையே ITC ஆகும்.',
        steps: [
          'கொள்முதல் ரூ. 1,00,000 மீது 18% உள்ளீட்டு GST = ரூ. 18,000 (Input Tax).',
          'விற்பனை ரூ. 1,40,000 மீது 18% வெளியீட்டு GST = ரூ. 25,200 (Output Tax).',
          'அரசுக்குச் செலுத்த வேண்டிய நிகர GST = 25,200 − 18,000 = ரூ. 7,200.'
        ],
        note: 'குறிப்பு: முதலில் IGST வரியைச் சரிசெய்த பிறகே CGST மற்றும் SGST வரிகளைப் பயன்படுத்த வேண்டும்.'
      }
    },
    'vouching-verification': {
      en: {
        title: 'Vouching vs. Verification in Auditing',
        intro: 'Both are core audit procedures, yet they test completely different aspects of financial records.',
        steps: [
          'Vouching: Checking documentary evidence (invoices, receipts, bank slips) to verify the accuracy and authority of ledger entries during the year.',
          'Verification: Confirming physical existence, legal ownership, possession, and proper balance sheet valuation of assets & liabilities at year-end.',
          'Famous Maxim: "Vouching is the essence of auditing" because errors or fraud in primary entries undermine final statements.'
        ],
        note: 'Exam tip: Present this as a 4-point comparison table (Meaning, Timing, Evidence, Objective) for full marks.'
      },
      ta: {
        title: 'தணிக்கையியலில் சான்றாய்வு (Vouching) மற்றும் சரிபார்த்தல் (Verification)',
        intro: 'இவை இரண்டும் தணிக்கையின் முக்கியப் படிகள் என்றாலும், அவற்றின் நோக்கமும் கால அளவும் வேறுபட்டவை.',
        steps: [
          'சான்றாய்வு (Vouching): ஆண்டு முழுவதும் நடந்த கணக்குப் பதிவுகள் உண்மையானவையா என்பதை ரசீது, பில் போன்ற ஆதார ஆவணங்களுடன் ஒப்பிட்டுச் சரிபார்த்தல்.',
          'சரிபார்த்தல் (Verification): நிதியாண்டின் இறுதியில் சொத்துக்கள் மற்றும் பொறுப்புகள் உண்மையிலேயே உள்ளனவா, நிறுவனத்திற்குச் சொந்தமானவையா, சரியாக மதிப்பிடப்பட்டுள்ளனவா என உறுதி செய்தல்.',
          'தேர்வு குறிப்பு: பொருள், காலம், ஆவணங்கள் மற்றும் நோக்கம் என்ற 4 தலைப்புகளில் வேறுபாட்டை எழுதினால் முழு மதிப்பெண் பெறலாம்.'
        ],
        note: 'சான்றாய்வு என்பது தணிக்கையின் உயிர்நாடி (Essence of Auditing) என அழைக்கப்படுகிறது.'
      }
    }
  },

  initialTutorThreads: [
    {
      id: 'thread-journal',
      title: 'Journal Entry: Cash & Trade Discount',
      subject: 'Financial Accounting',
      updatedAt: 'Today, 4:15 PM',
      messages: [
        {
          role: 'user',
          text: 'Pass journal entries for goods purchased Rs. 40,000 at 10% trade discount and paid cash with 2% cash discount.'
        },
        {
          role: 'ai',
          responseKey: 'journal-discount'
        }
      ]
    },
    {
      id: 'thread-bep',
      title: 'Break-Even Point & P/V Ratio',
      subject: 'Management Accounting',
      updatedAt: 'Yesterday',
      messages: [
        {
          role: 'user',
          text: 'How do we calculate P/V Ratio and Break-Even Point? Give a solved numerical example.'
        },
        {
          role: 'ai',
          responseKey: 'bep-formula'
        }
      ]
    },
    {
      id: 'thread-gst',
      title: 'GST Input Tax Credit Set-off',
      subject: 'Taxation and GST',
      updatedAt: '3 days ago',
      messages: [
        {
          role: 'user',
          text: 'Explain how Input Tax Credit (ITC) reduces net GST payable for a trader.'
        },
        {
          role: 'ai',
          responseKey: 'gst-itc'
        }
      ]
    }
  ],

  comingSoonModules: {
    'question-scanner': {
      title: 'Question Scanner',
      badge: 'Phase 2 • AI Vision OCR',
      icon: 'scan',
      subtitle: 'Snap or upload university question papers and handwritten problems for instant structured solutions.',
      description: 'In Phase 2, Question Scanner will extract accounting tables, balances, and adjustment notes from textbook photos and PDFs directly into step-by-step solved guides.',
      ctaLabel: 'Try Image Upload Preview in AI Tutor',
      ctaHref: 'tutor.html',
      roadmap: [
        { title: 'Handwriting & Table OCR', desc: 'Automatically parse Trial Balances and Balance Sheet extracts from photos.' },
        { title: 'Adjustment Highlighting', desc: 'Detect closing stock, outstanding expenses, and depreciation notes automatically.' },
        { title: 'Bilingual Walkthroughs', desc: 'Translate scanned English questions into simple Tamil conceptual explanations.' }
      ]
    },
    'accounting-lab': {
      title: 'Accounting Lab',
      badge: 'Phase 2 • Interactive Sandbox',
      icon: 'calculator',
      subtitle: 'Practice interactive Dr/Cr Journal Entries, Ledger Posting, and Trial Balance balancing with instant validation.',
      description: 'Accounting Lab gives commerce students a hands-on workspace where every debit and credit entry is checked against double-entry rules in real time.',
      ctaLabel: 'Explore Financial Accounting Units',
      ctaHref: 'subjects.html?subject=financial-accounting',
      roadmap: [
        { title: 'Interactive Journal Builder', desc: 'Pick Debit/Credit accounts and verify amounts before checking the solution.' },
        { title: 'Auto Ledger & Trial Balance', desc: 'Watch T-accounts update automatically from your journal entries.' },
        { title: 'Final Accounts Validator', desc: 'Spot missing adjustments when Trading, P&L, or Balance Sheet totals do not tally.' }
      ]
    },
    'exam-preparation': {
      title: 'Exam Preparation',
      badge: 'Phase 2 • Semester Booster',
      icon: 'award',
      subtitle: 'Curated 2-mark, 5-mark, and 10-mark university exam questions mapped to semester syllabi.',
      description: 'Prepare confidently for B.Com, BBA, and M.Com semester examinations with model question banks, marking schemes, and rapid formula revision cards.',
      ctaLabel: 'Ask AI Tutor for Exam Tips',
      ctaHref: 'tutor.html',
      roadmap: [
        { title: 'Unit-Wise Question Banks', desc: 'Organized by 2-mark definitions, 5-mark short sums, and 10-mark essay problems.' },
        { title: 'Important Adjustment Checklists', desc: 'High-frequency adjustments highlighted for last-night revision.' },
        { title: 'Step-Marking Guide', desc: 'Understand how university examiners award marks for working notes and formats.' }
      ]
    },
    'notes-materials': {
      title: 'Notes & Materials',
      badge: 'Phase 2 • Study Library',
      icon: 'file-text',
      subtitle: 'Structured chapter summaries, accounting formats, and English + Tamil glossaries.',
      description: 'Downloadable and searchable revision sheets covering Golden Rules, AS/Ind AS standards, Cost Sheet templates, and GST sections.',
      ctaLabel: 'Browse All 8 Accountancy Subjects',
      ctaHref: 'subjects.html',
      roadmap: [
        { title: 'Printable Formula Sheets', desc: 'One-page cheat sheets for Cost, Management, and Financial Management formulas.' },
        { title: 'English–Tamil Accounting Glossary', desc: 'Key commerce terms translated clearly for bilingual students.' },
        { title: 'Format Templates', desc: 'Standard Schedule III Balance Sheet, Cash Flow, and Cost Sheet layouts.' }
      ]
    },
    'practice-tests': {
      title: 'Practice Tests',
      badge: 'Phase 2 • Timed Quizzes',
      icon: 'check-square',
      subtitle: 'Chapter-wise MCQs, numerical drills, and timed semester mock tests with instant feedback.',
      description: 'Test your conceptual clarity and calculation speed before exams with adaptive quizzes across all 8 accountancy subjects.',
      ctaLabel: 'Return to Student Overview',
      ctaHref: 'dashboard.html',
      roadmap: [
        { title: 'Timed 20-Minute Drills', desc: 'Build speed on ratio analysis, BEP calculations, and journal entries.' },
        { title: 'Instant Mistake Explanations', desc: 'Review why an option is wrong in English or Tamil.' },
        { title: 'Semester Mock Exams', desc: 'Full-length practice papers matching college exam patterns.' }
      ]
    },
    'performance-analytics': {
      title: 'Performance Analytics',
      badge: 'Phase 2 • Mastery Insights',
      icon: 'pie-chart',
      subtitle: 'Track accuracy by subject, identify weak topics, and monitor semester readiness.',
      description: 'Visual insights into your problem-solving accuracy, study consistency, and chapter-level mastery once live tracking is connected in Phase 2.',
      ctaLabel: 'View Current Sample Progress',
      ctaHref: 'dashboard.html',
      roadmap: [
        { title: 'Topic Strength Heatmap', desc: 'Pinpoint exact units like Amalgamation or Process Costing that need revision.' },
        { title: 'Accuracy vs. Speed Trends', desc: 'Monitor improvement across weekly practice sets.' },
        { title: 'Personalized Study Plan', desc: 'Smart recommendations on which unit to revise before your next test.' }
      ]
    },
    'settings': {
      title: 'Settings',
      badge: 'Phase 2 • Profile & Preferences',
      icon: 'settings',
      subtitle: 'Manage your student profile, preferred explanation language (English / Tamil), and study reminders.',
      description: 'In Phase 1, your profile preferences are stored only for frontend preview. Account persistence, cloud sync, and password management arrive in Phase 2.',
      ctaLabel: 'Preview Registration Profile Form',
      ctaHref: 'register.html',
      roadmap: [
        { title: 'Default AI Language', desc: 'Choose English, Tamil, or Bilingual mode across all tutor sessions.' },
        { title: 'College & Semester Mapping', desc: 'Tailor syllabus modules to your exact degree and academic year.' },
        { title: 'Notification Preferences', desc: 'Configure daily study streak reminders and exam countdown alerts.' }
      ]
    }
  }
};
