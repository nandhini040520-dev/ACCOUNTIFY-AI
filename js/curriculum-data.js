/**
 * Accountify AI — Bilingual Curriculum Catalog (Phase 2)
 * Provides structured initial curriculum content across School (11th & 12th),
 * College (B.Com / BBA / B.Com CA / M.Com), and Accounting Professionals.
 * When Supabase content tables have admin-managed records, ContentService loads from PostgreSQL.
 */

window.AccountifyCurriculum = {
  notes: [
    {
      id: 'note-golden-rules-2m',
      subject_id: 'financial-accounting',
      chapter_name: 'Chapter 1: Double-Entry Bookkeeping',
      unit_label: 'Unit 1',
      topic: 'Golden Rules of Accounting',
      title: 'Three Golden Rules & Classification of Accounts (2 Marks)',
      title_ta: 'கணக்கியலின் மூன்று பொன் விதிகள் & கணக்குகளின் வகைப்பாடு (2 மதிப்பெண்)',
      note_type: 'important',
      marks_weightage: 2,
      audience: 'school',
      is_premium: false,
      content_en:
        '1. Personal Account (Persons, Firms, Debtors, Creditors): Debit the Receiver, Credit the Giver.\n' +
        '2. Real Account (Tangible & Intangible Assets like Cash, Machinery, Goodwill): Debit what comes in, Credit what goes out.\n' +
        '3. Nominal Account (Expenses, Losses, Incomes, Gains like Salary, Rent, Sales): Debit all expenses and losses, Credit all incomes and gains.\n\n' +
        'Exam Key Point (2 Marks): Always state the three account classes followed by the exact Debit and Credit rule.',
      content_ta:
        '1. ஆள்சார் கணக்கு (Personal A/c): பெறுபவரைப் பற்று வை; தருபவரை வரவு வை.\n' +
        '2. சொத்து கணக்கு (Real A/c): உள்வருவதைப் பற்று வை; வெளிச்செல்வதை வரவு வை.\n' +
        '3. பெயரளவு கணக்கு (Nominal A/c): அனைத்து செலவு மற்றும் நட்டங்களைப் பற்று வை; அனைத்து வருமானம் மற்றும் இலாபங்களை வரவு வை.\n\n' +
        'தேர்வுக் குறிப்பு (2 மதிப்பெண்): மூன்று கணக்கு வகைகளையும் அவற்றின் பற்று-வரவு விதிகளையும் தெளிவாக எழுதவும்.',
      pdf_url: ''
    },
    {
      id: 'note-brs-5m',
      subject_id: 'financial-accounting',
      chapter_name: 'Chapter 4: Bank Reconciliation Statement',
      unit_label: 'Unit 2',
      topic: 'Causes of Difference Between Cash Book & Pass Book',
      title: 'Bank Reconciliation Statement (BRS) — Causes & Format (5 Marks)',
      title_ta: 'வங்கிச் சரிக்கட்டுப் பட்டியல் (BRS) — வேறுபாட்டுக் காரணங்கள் (5 மதிப்பெண்)',
      note_type: 'text',
      marks_weightage: 5,
      audience: 'school',
      is_premium: false,
      content_en:
        'A Bank Reconciliation Statement explains why the Bank column balance of a trader’s Cash Book differs from the Bank Pass Book / Statement on a given date.\n\n' +
        'Key Causes (Write any 5 for 5 Marks):\n' +
        '• Cheques issued by trader but not yet presented to bank for payment (Add to Cash Book Dr. balance).\n' +
        '• Cheques deposited into bank but not yet cleared/collected (Deduct from Cash Book Dr. balance).\n' +
        '• Bank charges / locker rent debited directly by bank (Deduct).\n' +
        '• Interest or dividend collected directly by bank (Add).\n' +
        '• Direct deposit by customers into the bank account (Add).',
      content_ta:
        'குறிப்பிட்ட நாளில் ரொக்க ஏட்டின் வங்கிப் பத்தி இருப்பிற்கும் வங்கிச் செல்லேட்டின் (Pass Book) இருப்பிற்கும் இடையே உள்ள வேறுபாட்டை விளக்குவதே வங்கிச் சரிக்கட்டுப் பட்டியல் ஆகும்.\n\n' +
        'முக்கியக் காரணங்கள்:\n' +
        '• விடுத்த காசோலை வங்கியில் பணத்திற்காகத் தாக்கல் செய்யப்படாதது (+).\n' +
        '• வங்கியில் செலுத்திய காசோலை இன்னும் வசூலாகாதது (−).\n' +
        '• வங்கிச் செலவுகள் / கட்டணம் வங்கியால் பற்று வைக்கப்பட்டது (−).\n' +
        '• வாடிக்கையாளர் நேரடியாக வங்கியில் செலுத்தியது (+).\n' +
        '• வங்கி வழங்கிய வட்டி வரவு வைக்கப்பட்டது (+).',
      pdf_url: ''
    },
    {
      id: 'note-depreciation-handwritten-10m',
      subject_id: 'financial-accounting',
      chapter_name: 'Chapter 6: Depreciation Accounting',
      unit_label: 'Unit 3',
      topic: 'SLM vs WDV Method & Asset Disposal',
      title: 'Handwritten Study Sheet: SLM vs WDV Ledger Preparation (10 Marks)',
      title_ta: 'கையெழுத்து ஆய்வுக் குறிப்பு: SLM vs WDV தேய்மானக் கணக்கு (10 மதிப்பெண்)',
      note_type: 'handwritten',
      marks_weightage: 10,
      audience: 'college',
      is_premium: false,
      content_en:
        'Step-by-Step 10-Mark Exam Guide:\n' +
        '1. Calculate exact months used in year of purchase/sale (e.g., Oct 1 to Mar 31 = 6 months).\n' +
        '2. Pass Depreciation Entry: Depreciation A/c Dr. To Machinery A/c.\n' +
        '3. Transfer Depreciation: Profit & Loss A/c Dr. To Depreciation A/c.\n' +
        '4. On Sale of Machinery: Compare Book Value on sale date vs Sale Proceeds to identify Profit/Loss on Sale.\n' +
        '5. Always verify closing WDV balance brought down (To Balance b/d) for the next financial year.',
      content_ta:
        '10 மதிப்பெண் வினாவிற்கான படிப்படியான வழிகாட்டி:\n' +
        '1. சொத்து வாங்கிய மற்றும் விற்ற மாதங்களைச் சரியாகக் கணக்கிடவும்.\n' +
        '2. தேய்மானப் பதிவு: தேய்மானக் கணக்கு பற்று — இயந்திரக் கணக்கு வரவு.\n' +
        '3. ஆண்டு இறுதியில் தேய்மானத்தை இலாப நட்டக் கணக்கிற்கு மாற்றவும்.\n' +
        '4. சொத்து விற்கும் நாளின் ஏட்டு மதிப்பை விற்பனை விலையுடன் ஒப்பிட்டு இலாபம் அல்லது நட்டத்தைக் கண்டறியவும்.',
      pdf_url: ''
    },
    {
      id: 'note-forfeiture-pyq-16m',
      subject_id: 'corporate-accounting',
      chapter_name: 'Chapter 2: Issue & Forfeiture of Shares',
      unit_label: 'Unit 1',
      topic: 'Pro-Rata Allotment, Forfeiture & Capital Reserve',
      title: 'University PYQ Solution: Pro-Rata Allotment & Re-issue (16 Marks)',
      title_ta: 'முந்தைய ஆண்டு வினா: பங்கு ஒதுக்கீடு, பறிமுதல் & மறுவெளியீடு (16 மதிப்பெண்)',
      note_type: 'pyq',
      marks_weightage: 16,
      audience: 'college',
      is_premium: true,
      content_en:
        'Full 16-Mark Working Note Structure:\n' +
        '1. Analytical Table: Shares Applied, Shares Allotted, Application Money Received, Adjusted to Allotment, Excess Refunded.\n' +
        '2. Calls-in-Arrears Calculation on Pro-rata Defaulter.\n' +
        '3. Forfeiture Entry: Share Capital A/c Dr. (Called-up) To Calls-in-Arrears A/c To Share Forfeiture A/c.\n' +
        '4. Re-issue Entry: Bank A/c Dr. Share Forfeiture A/c Dr. (Discount) To Share Capital A/c.\n' +
        '5. Capital Reserve Transfer (Only on re-issued shares): Share Forfeiture A/c Dr. To Capital Reserve A/c.',
      content_ta:
        '16 மதிப்பெண் முழுத் தீர்வு அமைப்பு:\n' +
        '1. விகிதாச்சார ஒதுக்கீட்டு அட்டவணை: விண்ணப்பித்த பங்குகள், ஒதுக்கிய பங்குகள் மற்றும் மிகுதித் தொகை சரிசெய்தல்.\n' +
        '2. செலுத்தப்படாத அழைப்புத் தொகை கணக்கீடு.\n' +
        '3. பங்குப் பறிமுதல் மற்றும் மறுவெளியீட்டுக் குறிப்பேட்டுப் பதிவுகள்.\n' +
        '4. மறுவெளியிடப்பட்ட பங்குகளுக்கான இலாபத்தை முதலீட்டுக் காப்புக் கணக்கிற்கு (Capital Reserve) மாற்றவும்.',
      pdf_url: ''
    },
    {
      id: 'note-gst-itc-pdf',
      subject_id: 'taxation-gst',
      chapter_name: 'Chapter 5: Input Tax Credit (ITC)',
      unit_label: 'Unit 4',
      topic: 'IGST, CGST & SGST Set-off Order',
      title: 'Complete GST Input Tax Credit Rules & Practitioner Guide (PDF Pack)',
      title_ta: 'GST உள்ளீட்டு வரி வரவு (ITC) முழுமையான விதிகள் & வழிகாட்டி',
      note_type: 'pdf',
      marks_weightage: 10,
      audience: 'professional',
      is_premium: true,
      content_en:
        'Mandatory GST Credit Utilization Order (Section 49A / Rule 88A):\n' +
        '1. Exhaust IGST Input Credit completely first: First against IGST output, then in any proportion against CGST and SGST.\n' +
        '2. CGST Input Credit: First against CGST output, remaining against IGST output (NEVER against SGST).\n' +
        '3. SGST Input Credit: First against SGST output, remaining against IGST output (NEVER against CGST).\n' +
        '4. Always verify GSTR-2B matching and Blocked Credits under Section 17(5) before claiming ITC.',
      content_ta:
        'GST உள்ளீட்டு வரி வரவு பயன்படுத்தும் வரிசை:\n' +
        '1. முதலில் IGST உள்ளீட்டு வரி முழுவதையும் IGST, CGST மற்றும் SGST வெளியீட்டு வரிகளுக்குச் சரிசெய்ய வேண்டும்.\n' +
        '2. CGST வரவை முதலில் CGST-க்கும், மீதியை IGST-க்கும் மட்டுமே பயன்படுத்தலாம் (SGST-க்குப் பயன்படுத்தக் கூடாது).\n' +
        '3. SGST வரவை முதலில் SGST-க்கும், மீதியை IGST-க்கும் மட்டுமே பயன்படுத்தலாம் (CGST-க்குப் பயன்படுத்தக் கூடாது).',
      pdf_url: ''
    },
    {
      id: 'note-partnership-goodwill-5m',
      subject_id: 'partnership-accounting',
      chapter_name: 'Chapter 3: Admission of a Partner',
      unit_label: 'Unit 2',
      topic: 'Valuation & Treatment of Goodwill',
      title: 'Goodwill Methods & Admission Accounting Entries (5 Marks)',
      title_ta: 'நற்பெயர் மதிப்பீட்டு முறைகள் & கூட்டாளி சேர்க்கைப் பதிவுகள் (5 மதிப்பெண்)',
      note_type: 'important',
      marks_weightage: 5,
      audience: 'school',
      is_premium: false,
      content_en:
        'Three Standard Valuation Methods:\n' +
        '1. Average Profit Method = Average Adjusted Profit × Years of Purchase.\n' +
        '2. Super Profit Method = (Average Profit − Normal Profit) × Years of Purchase.\n' +
        '3. Capitalisation Method = Capitalised Value of Business − Net Tangible Assets.\n\n' +
        'When incoming partner brings goodwill in cash: Credit Old Partners’ Capital Accounts in their Sacrificing Ratio.',
      content_ta:
        'நற்பெயர் மதிப்பீட்டின் மூன்று முறைகள்:\n' +
        '1. சராசரி இலாப முறை = சராசரி இலாபம் × கொள்முதல் ஆண்டுகள்.\n' +
        '2. உயர் இலாப முறை = (சராசரி இலாபம் − சாதாரண இலாபம்) × கொள்முதல் ஆண்டுகள்.\n' +
        '3. மூலதனமாக்கல் முறை.\n' +
        'புதிய கூட்டாளி கொண்டு வரும் நற்பெயர் தியாக விகிதத்தில் (Sacrificing Ratio) பழைய கூட்டாளிகளுக்குப் பகிரப்படும்.',
      pdf_url: ''
    }
  ],

  formulas: [
    {
      id: 'f-accounting-equation',
      category: 'Basic Accounting',
      audience: 'school',
      name_en: 'Fundamental Accounting Equation',
      name_ta: 'அடிப்படைக் கணக்கியல் சமன்பாடு',
      expression: 'Assets = Liabilities + Capital (Owner’s Equity)',
      variables_json: [
        { symbol: 'Assets', meaning: 'Resources owned by the business (Cash, Bank, Debtors, Stock, Machinery)' },
        { symbol: 'Liabilities', meaning: 'Amounts owed to outsiders (Creditors, Bank Loan, Bills Payable)' },
        { symbol: 'Capital', meaning: 'Owner’s claim / net investment plus retained profits minus drawings' }
      ],
      explanation_en: 'Every business transaction affects at least two items so the Balance Sheet always stays balanced.',
      explanation_ta: 'ஒவ்வொரு வணிக நடவடிக்கையும் குறைந்தது இரு கூறுகளைப் பாதிக்கும்; இதனால் சொத்துக்கள் எப்போதும் பொறுப்புகள் மற்றும் முதலின் கூட்டுத்தொகைக்குச் சமமாக இருக்கும்.',
      worked_example: 'If Capital = Rs. 3,00,000 and Creditors = Rs. 1,20,000, then Total Assets = 3,00,000 + 1,20,000 = Rs. 4,20,000.',
      practice_question: 'A business has Total Assets of Rs. 5,40,000 and Outside Liabilities of Rs. 1,90,000. Calculate Owner’s Capital (in Rs.).',
      practice_answer: 350000,
      practice_unit: 'Rs.',
      practice_solution: 'Capital = Assets − Liabilities = 5,40,000 − 1,90,000 = Rs. 3,50,000.',
      is_premium: false
    },
    {
      id: 'f-cogs',
      category: 'Financial Accounting',
      audience: 'school',
      name_en: 'Cost of Goods Sold (COGS)',
      name_ta: 'விற்பனை செய்யப்பட்ட சரக்கின் அடக்கவிலை',
      expression: 'COGS = Opening Stock + Net Purchases + Direct Expenses − Closing Stock',
      variables_json: [
        { symbol: 'Opening Stock', meaning: 'Inventory value at the start of the accounting period' },
        { symbol: 'Net Purchases', meaning: 'Total Purchases minus Purchase Returns' },
        { symbol: 'Direct Expenses', meaning: 'Wages, Carriage Inwards, Factory Fuel & Power' },
        { symbol: 'Closing Stock', meaning: 'Unsold inventory remaining at period end' }
      ],
      explanation_en: 'Measures the direct cost of inventory actually sold during the accounting year.',
      explanation_ta: 'ஒரு நிதியாண்டில் விற்கப்பட்ட சரக்கிற்கான நேரடி உற்பத்தி மற்றும் கொள்முதல் செலவைக் கணக்கிடுகிறது.',
      worked_example: 'Opening Stock Rs. 40,000 + Net Purchases Rs. 2,10,000 + Wages Rs. 20,000 − Closing Stock Rs. 50,000 = Rs. 2,20,000.',
      practice_question: 'Opening Stock = Rs. 30,000, Net Purchases = Rs. 1,50,000, Carriage Inwards = Rs. 10,000, Closing Stock = Rs. 25,000. Find COGS (in Rs.).',
      practice_answer: 165000,
      practice_unit: 'Rs.',
      practice_solution: 'COGS = 30,000 + 1,50,000 + 10,000 − 25,000 = Rs. 1,65,000.',
      is_premium: false
    },
    {
      id: 'f-gross-profit',
      category: 'Profit and Loss',
      audience: 'all',
      name_en: 'Gross Profit & Net Profit Formulas',
      name_ta: 'மொத்த இலாபம் & நிகர இலாபச் சூத்திரம்',
      expression: 'Gross Profit = Net Sales − COGS   |   Net Profit = Gross Profit + Indirect Income − Indirect Expenses',
      variables_json: [
        { symbol: 'Net Sales', meaning: 'Total Sales minus Sales Returns (Returns Inwards)' },
        { symbol: 'COGS', meaning: 'Cost of Goods Sold from Trading Account' },
        { symbol: 'Indirect Expenses', meaning: 'Office, administrative, selling, and financial expenses' }
      ],
      explanation_en: 'Gross Profit reflects trading efficiency, while Net Profit reflects final bottom-line earnings after operating expenses.',
      explanation_ta: 'வியாபாரத்தின் நேரடி இலாபத்தை மொத்த இலாபமும், அனைத்து அலுவலக மற்றும் விற்பனைச் செலவுகளுக்குப் பிந்தைய இறுதி இலாபத்தை நிகர இலாபமும் காட்டுகின்றன.',
      worked_example: 'If Net Sales = Rs. 4,50,000 and COGS = Rs. 3,10,000, Gross Profit = Rs. 1,40,000. After Indirect Expenses of Rs. 65,000, Net Profit = Rs. 75,000.',
      practice_question: 'Net Sales = Rs. 6,00,000, COGS = Rs. 4,20,000, and Indirect Expenses = Rs. 55,000 (no indirect income). Calculate Net Profit (in Rs.).',
      practice_answer: 125000,
      practice_unit: 'Rs.',
      practice_solution: 'Gross Profit = 6,00,000 − 4,20,000 = 1,80,000; Net Profit = 1,80,000 − 55,000 = Rs. 1,25,000.',
      is_premium: false
    },
    {
      id: 'f-slm-depreciation',
      category: 'Depreciation',
      audience: 'all',
      name_en: 'Straight Line Method (SLM) Annual Depreciation',
      name_ta: 'நேர்க்கோட்டு முறை (SLM) ஆண்டு தேய்மானம்',
      expression: 'Annual Depreciation = (Original Cost − Scrap Value) / Useful Life (Years)',
      variables_json: [
        { symbol: 'Original Cost', meaning: 'Purchase price plus installation and freight charges to put asset to use' },
        { symbol: 'Scrap Value', meaning: 'Estimated residual realizable value at the end of useful life' },
        { symbol: 'Useful Life', meaning: 'Expected working lifespan of the fixed asset in years' }
      ],
      explanation_en: 'Charges an equal fixed amount of depreciation in every full year of the asset’s useful life.',
      explanation_ta: 'சொத்தின் பயன்பாட்டுக் காலம் முழுவதும் ஒவ்வொரு ஆண்டும் ஒரே நிலையான தொகை தேய்மானமாகக் கணக்கிடப்படும்.',
      worked_example: 'Machinery Cost Rs. 1,20,000, Scrap Value Rs. 12,000, Life 9 years → Annual Depreciation = (1,20,000 − 12,000) / 9 = Rs. 12,000/year.',
      practice_question: 'An asset costs Rs. 2,50,000 with an estimated scrap value of Rs. 25,000 and useful life of 5 years. Find annual SLM depreciation (in Rs.).',
      practice_answer: 45000,
      practice_unit: 'Rs.',
      practice_solution: 'Annual Depreciation = (2,50,000 − 25,000) / 5 = 2,25,000 / 5 = Rs. 45,000.',
      is_premium: false
    },
    {
      id: 'f-eoq',
      category: 'Cost Accounting',
      audience: 'college',
      name_en: 'Economic Order Quantity (EOQ)',
      name_ta: 'சிக்கனக் கொள்முதல் அளவு (EOQ)',
      expression: 'EOQ = √((2 × A × O) / C)',
      variables_json: [
        { symbol: 'A', meaning: 'Annual demand / consumption of raw material in units' },
        { symbol: 'O', meaning: 'Ordering cost per purchase order' },
        { symbol: 'C', meaning: 'Carrying / holding cost per unit per annum' }
      ],
      explanation_en: 'Determines the optimal order quantity that minimizes combined annual ordering and inventory holding costs.',
      explanation_ta: 'ஆண்டு கொள்முதல் ஆர்டர் செலவு மற்றும் சரக்கு சேமிப்பு செலவு ஆகிய இரண்டையும் மிகக் குறைந்த அளவில் வைத்திருக்கும் சரியான ஆர்டர் அளவைக் கண்டறிய உதவுகிறது.',
      worked_example: 'A = 8,000 units, O = Rs. 100/order, C = Rs. 4/unit → EOQ = √((2 × 8,000 × 100) / 4) = √4,00,000 ≈ 632 units.',
      practice_question: 'Annual demand A = 1,800 units, Ordering cost O = Rs. 50/order, Carrying cost C = Rs. 2/unit. Calculate EOQ (in units).',
      practice_answer: 300,
      practice_unit: 'units',
      practice_solution: 'EOQ = √((2 × 1,800 × 50) / 2) = √90,000 = 300 units.',
      is_premium: false
    },
    {
      id: 'f-bep',
      category: 'Management Accounting',
      audience: 'college',
      name_en: 'Break-Even Point (Units) & P/V Ratio',
      name_ta: 'இலாப-நட்டமற்ற புள்ளி (BEP) & பங்களிப்பு விகிதம்',
      expression: 'BEP (Units) = Fixed Cost / (Selling Price − Variable Cost)   |   P/V Ratio = (Contribution / Sales) × 100',
      variables_json: [
        { symbol: 'Fixed Cost', meaning: 'Costs invariant to output volume (Factory rent, fixed salaries)' },
        { symbol: 'Contribution/unit', meaning: 'Selling Price per unit minus Variable Cost per unit' }
      ],
      explanation_en: 'Identifies the minimum sales volume required to cover all fixed and variable costs with zero profit or loss.',
      explanation_ta: 'நிறுவனம் இலாபமோ நட்டமோ இன்றி அனைத்து நிலை மற்றும் மாறும் செலவுகளையும் ஈடுசெய்ய வேண்டிய குறைந்தபட்ச விற்பனை அளவைக் குறிக்கிறது.',
      worked_example: 'Fixed Cost Rs. 80,000, SP Rs. 60, VC Rs. 40 → Contribution = Rs. 20 → BEP = 80,000 / 20 = 4,000 units.',
      practice_question: 'Fixed Cost = Rs. 1,50,000, Selling Price = Rs. 75/unit, Variable Cost = Rs. 50/unit. Calculate Break-Even Point (in units).',
      practice_answer: 6000,
      practice_unit: 'units',
      practice_solution: 'Contribution = 75 − 50 = Rs. 25/unit; BEP = 1,50,000 / 25 = 6,000 units.',
      is_premium: false
    },
    {
      id: 'f-current-ratio',
      category: 'Ratio Analysis',
      audience: 'professional',
      name_en: 'Current Ratio & Quick Ratio',
      name_ta: 'நடப்பு விகிதம் & விரைவு விகிதம்',
      expression: 'Current Ratio = Current Assets / Current Liabilities   |   Quick Ratio = (Current Assets − Inventory) / Current Liabilities',
      variables_json: [
        { symbol: 'Current Assets', meaning: 'Cash, Bank, Debtors, Short-term Investments, Stock' },
        { symbol: 'Current Liabilities', meaning: 'Creditors, Bills Payable, Short-term Provisions due within 12 months' }
      ],
      explanation_en: 'Evaluates short-term liquidity—whether the business can comfortably pay obligations falling due within one year.',
      explanation_ta: 'ஓராண்டிற்குள் செலுத்த வேண்டிய குறுகிய காலக் கடன்களை நிறுவனம் எளிதாகத் திருப்பிச் செலுத்த முடியுமா என்பதை அளவிடுகிறது.',
      worked_example: 'Current Assets Rs. 3,00,000, Inventory Rs. 80,000, Current Liabilities Rs. 1,50,000 → Current Ratio = 2.00; Quick Ratio = (3,00,000 − 80,000) / 1,50,000 = 1.47.',
      practice_question: 'Current Assets = Rs. 4,50,000 and Current Liabilities = Rs. 1,80,000. Calculate the Current Ratio (as a decimal, e.g. 2.5).',
      practice_answer: 2.5,
      practice_unit: ': 1',
      practice_solution: 'Current Ratio = 4,50,000 / 1,80,000 = 2.5 : 1.',
      is_premium: false
    },
    {
      id: 'f-wacc',
      category: 'Financial Management',
      audience: 'college',
      name_en: 'Weighted Average Cost of Capital (WACC)',
      name_ta: 'எடையிட்ட சராசரி மூலதனச் செலவு (WACC)',
      expression: 'Ko = (Ke × We) + (Kd × Wd) + (Kp × Wp)',
      variables_json: [
        { symbol: 'Ke, Kd, Kp', meaning: 'After-tax cost of Equity, Debt, and Preference Share Capital' },
        { symbol: 'We, Wd, Wp', meaning: 'Proportionate market/book weights summing to 1.0' }
      ],
      explanation_en: 'Represents the minimum hurdle rate a company must earn on new projects to satisfy all capital providers.',
      explanation_ta: 'பங்குதாரர்கள் மற்றும் கடன் வழங்குநர்களின் எதிர்பார்ப்புகளை நிறைவு செய்ய நிறுவனம் புதிய திட்டங்களில் ஈட்ட வேண்டிய குறைந்தபட்ச வருவாய் விகிதமாகும்.',
      worked_example: 'Equity 60% @ 14% + Debt 40% (after-tax) @ 8% → WACC = (14 × 0.60) + (8 × 0.40) = 8.4 + 3.2 = 11.6%.',
      practice_question: 'A firm has 70% Equity costing 12% and 30% Debt (after-tax) costing 6%. Calculate WACC (in %, e.g. 10.2).',
      practice_answer: 10.2,
      practice_unit: '%',
      practice_solution: 'WACC = (12 × 0.70) + (6 × 0.30) = 8.4 + 1.8 = 10.2%.',
      is_premium: true
    }
  ],

  videos: [
    {
      id: 'vid-tamil-golden-rules',
      subject_id: 'financial-accounting',
      chapter_name: 'Unit 1: Rules of Debit & Credit',
      playlist_name: 'Tamil Financial Accounting Basics',
      title: 'Journal, Ledger & Trial Balance in Tamil — Complete Introduction',
      title_en: 'Journal, Ledger & Trial Balance in Tamil — Complete Introduction',
      title_ta: 'கணக்கியலின் பொன் விதிகள் — குறிப்பேடு, பேரேடு & இருப்பாய்வு (தமிழ் பாடம்)',
      description: 'Step-by-step Tamil explanation of journal entries, ledger accounts, and trial balance by Dr. J Kauser.',
      description_en: 'Step-by-step Tamil explanation of journal entries, ledger accounts, and trial balance by Dr. J Kauser.',
      description_ta: 'ஆள்சார், சொத்து மற்றும் பெயரளவு கணக்குகளின் பற்று-வரவு விதிகளுக்கான எளிய தமிழ் விளக்கம்.',
      language: 'ta',
      audience: 'school',
      level: 'Beginner',
      video_category: 'Concept',
      channel_name: 'Kauserwise Tamil',
      youtube_video_id: 'A-QHNnOytwY',
      youtube_url: 'https://www.youtube.com/watch?v=A-QHNnOytwY',
      playlist_url: 'https://www.youtube.com/playlist?list=PL-5Eej82WrSiJRuxjTbLL7oHNpZIfAW7I',
      thumbnail_url: 'https://i.ytimg.com/vi/A-QHNnOytwY/hqdefault.jpg',
      duration_label: '16:20',
      is_premium: false
    },
    {
      id: 'vid-en-income-statement',
      subject_id: 'financial-accounting',
      chapter_name: 'Unit 4: Final Accounts',
      playlist_name: 'Financial Statements Mastery (English)',
      title: 'Introduction to the Income Statement (Profit & Loss)',
      title_en: 'Introduction to the Income Statement (Profit & Loss)',
      title_ta: 'வருமான அறிக்கை (இலாப நட்டக் கணக்கு) அறிமுகம் — ஆங்கிலப் பாடம்',
      description: 'Understand how revenue, cost of goods sold, operating expenses, and net income flow through an income statement.',
      description_en: 'Understand how revenue, cost of goods sold, operating expenses, and net income flow through an income statement.',
      description_ta: 'வருமானம், செலவுகள் மற்றும் நிகர இலாபம் எவ்வாறு கணக்கிடப்படுகின்றன என்பதைப் புரிந்துகொள்ளுங்கள்.',
      language: 'en',
      audience: 'college',
      level: 'Beginner',
      video_category: 'Concept',
      channel_name: 'Khan Academy',
      youtube_video_id: 'Z7C4cz2HkeY',
      youtube_url: 'https://www.youtube.com/watch?v=Z7C4cz2HkeY',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/Z7C4cz2HkeY/hqdefault.jpg',
      duration_label: '10:15',
      is_premium: false
    },
    {
      id: 'vid-en-balance-sheet',
      subject_id: 'financial-accounting',
      chapter_name: 'Unit 4: Final Accounts',
      playlist_name: 'Financial Statements Mastery (English)',
      title: 'Introduction to Balance Sheets (Assets, Liabilities & Equity)',
      title_en: 'Introduction to Balance Sheets (Assets, Liabilities & Equity)',
      title_ta: 'இருப்புநிலைக் குறிப்பு அறிமுகம் — சொத்துக்கள் & பொறுப்புகள்',
      description: 'Learn how Assets, Liabilities, and Equity form the snapshot of a company’s financial position.',
      description_en: 'Learn how Assets, Liabilities, and Equity form the snapshot of a company’s financial position.',
      description_ta: 'நிறுவனத்தின் நிதி நிலையைக் காட்டும் சொத்துக்கள் மற்றும் பொறுப்புகள் அமைப்பைப் பாருங்கள்.',
      language: 'en',
      audience: 'school',
      level: 'Beginner',
      video_category: 'Concept',
      channel_name: 'Khan Academy',
      youtube_video_id: 'mxsYHiDVNlk',
      youtube_url: 'https://www.youtube.com/watch?v=mxsYHiDVNlk',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/mxsYHiDVNlk/hqdefault.jpg',
      duration_label: '09:45',
      is_premium: false
    },
    {
      id: 'vid-en-bs-is-link',
      subject_id: 'banking-finance',
      chapter_name: 'Unit 1: Financial Statement Linkages',
      playlist_name: 'Statement Linkages & Analysis',
      title: 'How Balance Sheet & Income Statement Connect',
      title_en: 'How Balance Sheet & Income Statement Connect',
      title_ta: 'இருப்புநிலைக் குறிப்பு மற்றும் வருமான அறிக்கை தொடர்பு',
      description: 'Essential conceptual bridge for college students and accounting professionals connecting period earnings to retained equity.',
      description_en: 'Essential conceptual bridge for college students and accounting professionals connecting period earnings to retained equity.',
      description_ta: 'நிகர இலாபம் எவ்வாறு இருப்புநிலைக் குறிப்பில் உள்ள முதலுடன் இணைகிறது என்பதைப் பாருங்கள்.',
      language: 'en',
      audience: 'professional',
      level: 'Beginner',
      video_category: 'Concept',
      channel_name: 'Khan Academy',
      youtube_video_id: 'hZvjH3Az87A',
      youtube_url: 'https://www.youtube.com/watch?v=hZvjH3Az87A',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/hZvjH3Az87A/hqdefault.jpg',
      duration_label: '08:30',
      is_premium: false
    },
    {
      id: 'vid-kauser-tamil-journal24',
      subject_id: 'financial-accounting',
      title_en: 'How to Make Journal Entries for 24 Transactions (Tamil)',
      title_ta: '24 வணிக நடவடிக்கைகளுக்கான குறிப்பேட்டுப் பதிவுகள் (தமிழ்)',
      description_en: 'Step-by-step solved walkthrough of 24 essential business journal entries for 11th & B.Com students.',
      description_ta: 'மாணவர்களுக்கான 24 முக்கிய குறிப்பேட்டுப் பதிவுகளின் படிப்படியான செய்முறை விளக்கம்.',
      language: 'ta',
      audience: 'school',
      level: 'Beginner',
      video_category: 'Problem Solving',
      channel_name: 'Kauserwise Tamil',
      duration_label: '32 min',
      youtube_video_id: 'wlE5npUfCfU',
      youtube_url: 'https://www.youtube.com/watch?v=wlE5npUfCfU',
      playlist_url: 'https://www.youtube.com/playlist?list=PL-5Eej82WrSiJRuxjTbLL7oHNpZIfAW7I',
      thumbnail_url: 'https://i.ytimg.com/vi/wlE5npUfCfU/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-tamil-golden',
      subject_id: 'financial-accounting',
      title_en: 'Rules of Debit & Credit — Golden Rules of Accounting (Tamil)',
      title_ta: 'பற்று & வரவு விதிகள் — கணக்கியலின் பொன் விதிகள் (தமிழ்)',
      description_en: 'Master Personal, Real, and Nominal account debit/credit rules cleanly in Tamil.',
      description_ta: 'ஆள்சார், சொத்து மற்றும் பெயரளவு கணக்குகளின் பற்று-வரவு பொன் விதிகளைத் தமிழில் கற்றுக்கொள்ளுங்கள்.',
      language: 'ta',
      audience: 'all',
      level: 'Beginner',
      video_category: 'Formula',
      channel_name: 'Kauserwise Tamil',
      duration_label: '16 min',
      youtube_video_id: '20aCebwmJZc',
      youtube_url: 'https://www.youtube.com/watch?v=20aCebwmJZc',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/20aCebwmJZc/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-tamil-fa-exam',
      subject_id: 'financial-accounting',
      title_en: 'Financial Accounting I — University Question Paper Solved (Tamil)',
      title_ta: 'நிதி கணக்கியல் 1 — பல்கலைக்கழக வினாத்தாள் தீர்வு (தமிழ்)',
      description_en: 'Exam preparation walkthrough solving previous university Financial Accounting exam problems.',
      description_ta: 'முந்தைய ஆண்டு பல்கலைக்கழக வினாத்தாள் கணக்குகளைத் தீர்க்கும் தேர்வு வழிகாட்டி.',
      language: 'ta',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Exam Prep',
      channel_name: 'Kauserwise Tamil',
      duration_label: '28 min',
      youtube_video_id: 'd96RqZ7Yl6k',
      youtube_url: 'https://www.youtube.com/watch?v=d96RqZ7Yl6k',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/d96RqZ7Yl6k/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-tamil-partnership',
      subject_id: 'partnership-accounting',
      title_en: 'Memorandum Revaluation Account — Admission of Partner (Tamil)',
      title_ta: 'நினைவு மறுமதிப்பீட்டுக் கணக்கு — கூட்டாளி சேர்ப்பு (தமிழ்)',
      description_en: 'Detailed Tamil solution for Memorandum Revaluation A/c and partner capital adjustments.',
      description_ta: 'கூட்டாளி சேர்ப்பின்போது நினைவு மறுமதிப்பீட்டுக் கணக்கு தயாரிக்கும் முறை.',
      language: 'ta',
      audience: 'all',
      level: 'Intermediate',
      video_category: 'Problem Solving',
      channel_name: 'Kauserwise Tamil',
      duration_label: '25 min',
      youtube_video_id: 'R9iRtlSx_Ag',
      youtube_url: 'https://www.youtube.com/watch?v=R9iRtlSx_Ag',
      playlist_url: 'https://www.youtube.com/playlist?list=PL-5Eej82WrSgRLM0glkc-4k8vZijg0Hvv',
      thumbnail_url: 'https://i.ytimg.com/vi/R9iRtlSx_Ag/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-tamil-reval',
      subject_id: 'partnership-accounting',
      title_en: 'Revaluation Account Solved Problem [#1] (Tamil)',
      title_ta: 'மறுமதிப்பீட்டுக் கணக்கு — தீர்க்கப்பட்ட கணக்கு [#1] (தமிழ்)',
      description_en: 'Fundamental revaluation profit/loss sharing calculation for partnership admission and retirement.',
      description_ta: 'கூட்டாண்மை சொத்து மற்றும் பொறுப்பு மறுமதிப்பீட்டு இலாப-நட்டக் கணக்கீடு.',
      language: 'ta',
      audience: 'all',
      level: 'Beginner',
      video_category: 'Problem Solving',
      channel_name: 'Kauserwise Tamil',
      duration_label: '20 min',
      youtube_video_id: '7QTAWzeX5T4',
      youtube_url: 'https://www.youtube.com/watch?v=7QTAWzeX5T4',
      playlist_url: 'https://www.youtube.com/playlist?list=PL-5Eej82WrSgRLM0glkc-4k8vZijg0Hvv',
      thumbnail_url: 'https://i.ytimg.com/vi/7QTAWzeX5T4/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-tamil-single-entry',
      subject_id: 'advanced-accounting',
      title_en: 'Single Entry System Comprehensive Problem (Tamil)',
      title_ta: 'ஒற்றைப் பதிவு முறை — முழுமையான கணக்கு தீர்வு (தமிழ்)',
      description_en: 'Statement of Affairs, Total Debtors, Total Creditors & Final Accounts from incomplete records in Tamil.',
      description_ta: 'முழுமையற்ற பதிவேடுகளிலிருந்து நிலை அறிக்கை மற்றும் இறுதி கணக்குகள் தயாரிப்பு.',
      language: 'ta',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Problem Solving',
      channel_name: 'Kauserwise Tamil',
      duration_label: '34 min',
      youtube_video_id: 'SUboo1K0oko',
      youtube_url: 'https://www.youtube.com/watch?v=SUboo1K0oko',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/SUboo1K0oko/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-tutorjoes-gst-tamil',
      subject_id: 'gst',
      title_en: 'GST in Tally Prime Complete Practical Tutorial (Tamil)',
      title_ta: 'Tally Prime-இல் GST முழு செய்முறைப் பயிற்சி (தமிழ்)',
      description_en: 'Practical GST setup, CGST/SGST/IGST ledgers, and invoicing workflow explained in Tamil.',
      description_ta: 'CGST, SGST, IGST கணக்குகள் மற்றும் GST வவுச்சர் பதிவைத் தமிழில் கற்றுக்கொள்ளுங்கள்.',
      language: 'ta',
      audience: 'all',
      level: 'Intermediate',
      video_category: 'GST & Tax',
      channel_name: "Tutor Joe's Stanley",
      duration_label: '42 min',
      youtube_video_id: 'nD0L76QMLFc',
      youtube_url: 'https://www.youtube.com/watch?v=nD0L76QMLFc',
      playlist_url: 'https://www.youtube.com/playlist?list=PLBngtsPyn30Hgp2_bCoDymx_miQ8w_7t7',
      thumbnail_url: 'https://i.ytimg.com/vi/nD0L76QMLFc/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-tamil-gst-entries',
      subject_id: 'gst',
      title_en: 'GST Entries for Purchase and Sales in Tally Prime (Tamil)',
      title_ta: 'கொள்முதல் & விற்பனைக்கான GST பதிவுகள் (தமிழ்)',
      description_en: 'Practical Input GST & Output GST invoice entries in Tamil.',
      description_ta: 'உள்ளீடு மற்றும் வெளியீடு GST வரிப் பதிவுகளுக்கான தமிழ் செய்முறை விளக்கம்.',
      language: 'ta',
      audience: 'all',
      level: 'Beginner',
      video_category: 'GST & Tax',
      channel_name: 'LEARN ALL IN TAMIL',
      duration_label: '18 min',
      youtube_video_id: '8j4ZRuPXmz4',
      youtube_url: 'https://www.youtube.com/watch?v=8j4ZRuPXmz4',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/8j4ZRuPXmz4/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-tamil-tally-company',
      subject_id: 'computerized-accounting',
      title_en: 'Company Creation in Tally Prime (Tamil)',
      title_ta: 'Tally Prime-இல் நிறுவனம் உருவாக்குதல் (தமிழ்)',
      description_en: 'Hands-on Tally Prime company setup, financial year configuration, and voucher overview in Tamil.',
      description_ta: 'Tally Prime மென்பொருளில் புதிய நிறுவனம் தொடங்குவது மற்றும் அமைப்புகளைத் தமிழில் கற்கவும்.',
      language: 'ta',
      audience: 'all',
      level: 'Beginner',
      video_category: 'Practical',
      channel_name: 'LEARN ALL IN TAMIL',
      duration_label: '15 min',
      youtube_video_id: 'lSMWoIfcE9Q',
      youtube_url: 'https://www.youtube.com/watch?v=lSMWoIfcE9Q',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/lSMWoIfcE9Q/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-tamil-tally-essential',
      subject_id: 'computerized-accounting',
      title_en: 'Tally Prime Essential Accounting Concepts (Tamil)',
      title_ta: 'Tally Prime முக்கிய கணக்கியல் செயல்பாடுகள் (தமிழ்)',
      description_en: 'Practical demonstration of key ledgers, vouchers, and computerized reporting in Tally Prime.',
      description_ta: 'Tally Prime-இல் பேரேடு, வவுச்சர் மற்றும் அறிக்கை தயாரிப்பு பற்றிய தமிழ் வழிகாட்டி.',
      language: 'ta',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Practical',
      channel_name: "Tutor Joe's Stanley",
      duration_label: '22 min',
      youtube_video_id: '-4LH1czpmQM',
      youtube_url: 'https://www.youtube.com/watch?v=-4LH1czpmQM',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/-4LH1czpmQM/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-tamil-auditing-vouching',
      subject_id: 'auditing',
      title_en: 'Auditing & Vouching Explained Clearly (Tamil)',
      title_ta: 'தணிக்கை & சான்றாய்வு (Auditing & Vouching — தமிழ்)',
      description_en: 'Conceptual Tamil lesson covering auditing principles, vouching of cash transactions, and verification.',
      description_ta: 'தணிக்கையின் அடிப்படைகள் மற்றும் சான்றாய்வு (Vouching) முறையைத் தமிழில் விளக்கும் பாடம்.',
      language: 'ta',
      audience: 'college',
      level: 'Beginner',
      video_category: 'Concept',
      channel_name: 'Lead competitor-UPSC',
      duration_label: '14 min',
      youtube_video_id: 'beKcJeynTqo',
      youtube_url: 'https://www.youtube.com/watch?v=beKcJeynTqo',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/beKcJeynTqo/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-acctstuff-tb-2min',
      subject_id: 'financial-accounting',
      title_en: 'Trial Balance Explained in 2 Minutes (+ Full Series Playlist)',
      title_ta: 'இருப்பாய்வு (Trial Balance) 2 நிமிட விளக்கம்',
      description_en: 'Crisp conceptual video showing why Trial Balance debits must equal credits.',
      description_ta: 'இருப்பாய்வில் பற்று மற்றும் வரவு ஏன் சமமாக இருக்க வேண்டும் என்ற விரைவான விளக்கம்.',
      language: 'en',
      audience: 'all',
      level: 'Beginner',
      video_category: 'Concept',
      channel_name: 'Accounting Stuff',
      duration_label: '3 min',
      youtube_video_id: 'hzuJHNnmSRM',
      youtube_url: 'https://www.youtube.com/watch?v=hzuJHNnmSRM',
      playlist_url: 'https://www.youtube.com/playlist?list=PL5zKSeS09l339nB6ujJPQ9Rsv99_b-aTb',
      thumbnail_url: 'https://i.ytimg.com/vi/hzuJHNnmSRM/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-acctstuff-tb-full',
      subject_id: 'financial-accounting',
      title_en: 'Trial Balance Explained with Full Worked Example',
      title_ta: 'இருப்பாய்வு தயாரிப்பு — முழுமையான உதாரணம்',
      description_en: 'Full practical Trial Balance construction and error limitation overview.',
      description_ta: 'பேரேட்டு இருப்புகளிலிருந்து இருப்பாய்வு தயாரிக்கும் முழு உதாரணம்.',
      language: 'en',
      audience: 'all',
      level: 'Beginner',
      video_category: 'Problem Solving',
      channel_name: 'Accounting Stuff',
      duration_label: '10 min',
      youtube_video_id: '3_PfoTzSCQE',
      youtube_url: 'https://www.youtube.com/watch?v=3_PfoTzSCQE',
      playlist_url: 'https://www.youtube.com/playlist?list=PL5zKSeS09l339nB6ujJPQ9Rsv99_b-aTb',
      thumbnail_url: 'https://i.ytimg.com/vi/3_PfoTzSCQE/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-acctstuff-taccounts',
      subject_id: 'financial-accounting',
      title_en: 'T-Accounts & Ledger Posting Explained Simply',
      title_ta: 'T-கணக்குகள் மற்றும் பேரேடு பதிவு விளக்கம்',
      description_en: 'How T-accounts visualize Debit (left) and Credit (right) balances clearly.',
      description_ta: 'T-வடிவ பேரேட்டில் பற்று மற்றும் வரவு இருப்புகளைப் பதிவு செய்யும் எளிய முறை.',
      language: 'en',
      audience: 'all',
      level: 'Beginner',
      video_category: 'Concept',
      channel_name: 'Accounting Stuff',
      duration_label: '3 min',
      youtube_video_id: 'HxzOssLqF0I',
      youtube_url: 'https://www.youtube.com/watch?v=HxzOssLqF0I',
      playlist_url: 'https://www.youtube.com/playlist?list=PL5zKSeS09l339nB6ujJPQ9Rsv99_b-aTb',
      thumbnail_url: 'https://i.ytimg.com/vi/HxzOssLqF0I/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-slm',
      subject_id: 'financial-accounting',
      title_en: 'Depreciation Accounting — Straight Line Method (SLM)',
      title_ta: 'தேய்மானக் கணக்கியல் — நேர்க்கோட்டு முறை (SLM)',
      description_en: 'Step-by-step SLM depreciation formula and machinery ledger preparation.',
      description_ta: 'நேர்க்கோட்டுத் தேய்மான சூத்திரம் மற்றும் இயந்திரக் கணக்கு தயாரிப்பு.',
      language: 'en',
      audience: 'all',
      level: 'Beginner',
      video_category: 'Formula',
      channel_name: 'Kauser Wise',
      duration_label: '16 min',
      youtube_video_id: 'EdqJN506tLQ',
      youtube_url: 'https://www.youtube.com/watch?v=EdqJN506tLQ',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/EdqJN506tLQ/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-wdv',
      subject_id: 'financial-accounting',
      title_en: 'Depreciation Accounting — Written Down Value Method (WDV)',
      title_ta: 'தேய்மானக் கணக்கியல் — குறைந்து செல் இருப்பு முறை (WDV)',
      description_en: 'Calculating diminishing balance depreciation and profit/loss on sale of asset.',
      description_ta: 'குறைந்து செல் மதிப்பு முறையில் தேய்மானம் மற்றும் சொத்து விற்பனை இலாப-நட்டக் கணக்கீடு.',
      language: 'en',
      audience: 'all',
      level: 'Intermediate',
      video_category: 'Problem Solving',
      channel_name: 'Kauser Wise',
      duration_label: '18 min',
      youtube_video_id: 'Bk-1lr8fHrI',
      youtube_url: 'https://www.youtube.com/watch?v=Bk-1lr8fHrI',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/Bk-1lr8fHrI/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-saheb-shares-1',
      subject_id: 'corporate-accounting',
      title_en: 'Issue of Shares — Concept & Capital Structure',
      title_ta: 'பங்குகள் வெளியீடு — அடிப்படைக் கருத்துகள்',
      description_en: 'Covers authorised, issued, subscribed, and paid-up capital plus par vs premium issue.',
      description_ta: 'நிறுமப் பங்கு முதல் வகைகள் மற்றும் முகமதிப்பு/முனைம வெளியீட்டு விளக்கம்.',
      language: 'en',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Concept',
      channel_name: 'Saheb Academy',
      duration_label: '21 min',
      youtube_video_id: '1SkvOZjykGQ',
      youtube_url: 'https://www.youtube.com/watch?v=1SkvOZjykGQ',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/1SkvOZjykGQ/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-saheb-shares-2',
      subject_id: 'corporate-accounting',
      title_en: 'Issue of Shares — Complete Journal Entries & Calls-in-Arrears',
      title_ta: 'பங்குகள் வெளியீடு — குறிப்பேட்டுப் பதிவுகள்',
      description_en: 'Application, allotment, calls, forfeiture, and reissue journal entries solved step by step.',
      description_ta: 'விண்ணப்பம், ஒதுக்கீடு, அழைப்பு, பங்கு பறிமுதல் மற்றும் மறுவெளியீடு குறிப்பேட்டுப் பதிவுகள்.',
      language: 'en',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Problem Solving',
      channel_name: 'Saheb Academy',
      duration_label: '26 min',
      youtube_video_id: 'Cpd0iqzHuWk',
      youtube_url: 'https://www.youtube.com/watch?v=Cpd0iqzHuWk',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/Cpd0iqzHuWk/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-saheb-consolidation',
      subject_id: 'advanced-accounting',
      title_en: 'Consolidated Financial Statements — Holding & Subsidiary Companies',
      title_ta: 'ஒருங்கிணைந்த நிதி அறிக்கைகள் — முதன்மை & துணை நிறுவனங்கள்',
      description_en: 'Cost of Control / Goodwill, Minority Interest, and Consolidated Balance Sheet explained cleanly.',
      description_ta: 'நற்பெயர்/மூலதன காப்பு, சிறுபான்மை பங்குதாரர் நலன் மற்றும் ஒருங்கிணைந்த இருப்புநிலைக் குறிப்பு.',
      language: 'en',
      audience: 'professional',
      level: 'Advanced',
      video_category: 'Problem Solving',
      channel_name: 'Saheb Academy',
      duration_label: '35 min',
      youtube_video_id: 'em4OCDiJDNc',
      youtube_url: 'https://www.youtube.com/watch?v=em4OCDiJDNc',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/em4OCDiJDNc/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-cost-sheet-1',
      subject_id: 'cost-accounting',
      title_en: 'Cost Sheet Format & Elements of Cost (With Playlist)',
      title_ta: 'அடக்கவிலைப் பட்டியல் (Cost Sheet) வடிவம் & கூறுகள்',
      description_en: 'Prime Cost, Factory Cost, Cost of Production, and Total Cost explained with clean structure.',
      description_ta: 'முதன்மை அடக்கம், தொழிற்சாலை அடக்கம் மற்றும் உற்பத்தி அடக்கம் தயாரிக்கும் படிநிலைகள்.',
      language: 'en',
      audience: 'college',
      level: 'Beginner',
      video_category: 'Formula',
      channel_name: 'Kauser Wise',
      duration_label: '19 min',
      youtube_video_id: 'FlisUOIwOnw',
      youtube_url: 'https://www.youtube.com/watch?v=FlisUOIwOnw',
      playlist_url: 'https://www.youtube.com/playlist?list=PLabr9RWfBcnpgUjlVR-znIRMFVF0A_aaA',
      thumbnail_url: 'https://i.ytimg.com/vi/FlisUOIwOnw/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-cost-sheet-2',
      subject_id: 'cost-accounting',
      title_en: 'Cost Sheet Solved Problem with Raw Material & WIP Inventories',
      title_ta: 'சரக்கிருப்பு சரிக்கட்டுதல்களுடன் அடக்கவிலைப் பட்டியல் தீர்வு',
      description_en: 'Worked exam problem adjusting opening/closing Raw Materials, Work-in-Progress, and Finished Goods.',
      description_ta: 'மூலப்பொருள், அரை-தயாரிப்பு மற்றும் முடிவுற்ற சரக்குகளுடன் Cost Sheet கணக்கு.',
      language: 'en',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Problem Solving',
      channel_name: 'Kauser Wise',
      duration_label: '22 min',
      youtube_video_id: 'KQq-e91OraQ',
      youtube_url: 'https://www.youtube.com/watch?v=KQq-e91OraQ',
      playlist_url: 'https://www.youtube.com/playlist?list=PLabr9RWfBcnpgUjlVR-znIRMFVF0A_aaA',
      thumbnail_url: 'https://i.ytimg.com/vi/KQq-e91OraQ/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-ratios-1',
      subject_id: 'management-accounting',
      title_en: 'Ratio Analysis Introduction & Solved Problem (10-Video Series)',
      title_ta: 'விகிதப் பகுப்பாய்வு அறிமுகம் & தீர்வு',
      description_en: 'Current Ratio, Liquid Ratio, and Debt-Equity ratio calculations with full playlist.',
      description_ta: 'நடப்பு விகிதம், விரைவு விகிதம் மற்றும் கடன்-பங்கு விகிதக் கணக்கீடுகள்.',
      language: 'en',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Formula',
      channel_name: 'Kauserwise Accounting Class',
      duration_label: '24 min',
      youtube_video_id: '12QByDzbx_0',
      youtube_url: 'https://www.youtube.com/watch?v=12QByDzbx_0',
      playlist_url: 'https://www.youtube.com/playlist?list=PLabr9RWfBcnox9lThV6F4xKGDR9cswec0',
      thumbnail_url: 'https://i.ytimg.com/vi/12QByDzbx_0/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-ratios-prof',
      subject_id: 'management-accounting',
      title_en: 'Ratio Analysis — Profitability Ratios (GP, NP, ROCE)',
      title_ta: 'இலாபத்தன்மை விகிதங்கள் (Profitability Ratios)',
      description_en: 'Computes Gross Profit Ratio, Net Profit Ratio, Operating Ratio, and Return on Capital Employed.',
      description_ta: 'மொத்த இலாப, நிகர இலாப மற்றும் மூலதன வருவாய் விகிதங்களின் கணக்கீடு.',
      language: 'en',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Problem Solving',
      channel_name: 'Kauser Wise',
      duration_label: '20 min',
      youtube_video_id: 'yLprreRtntI',
      youtube_url: 'https://www.youtube.com/watch?v=yLprreRtntI',
      playlist_url: 'https://www.youtube.com/playlist?list=PLabr9RWfBcnox9lThV6F4xKGDR9cswec0',
      thumbnail_url: 'https://i.ytimg.com/vi/yLprreRtntI/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-marginal-bep',
      subject_id: 'management-accounting',
      title_en: 'Marginal Costing — P/V Ratio, Break-Even Point (BEP) & Margin of Safety',
      title_ta: 'இறுதிநிலை அடக்கவிலை — P/V விகிதம், BEP & பாதுகாப்பு எல்லை',
      description_en: 'Complete CVP / Marginal Costing formula mastery and exam problem-solving.',
      description_ta: 'P/V விகிதம், சமன் புள்ளி (BEP) மற்றும் பாதுகாப்பு எல்லை சூத்திரங்களும் கணக்குகளும்.',
      language: 'en',
      audience: 'college',
      level: 'Intermediate',
      video_category: 'Formula',
      channel_name: 'Kauser Wise',
      duration_label: '27 min',
      youtube_video_id: 'pM0oueHw3ZY',
      youtube_url: 'https://www.youtube.com/watch?v=pM0oueHw3ZY',
      playlist_url: 'https://www.youtube.com/playlist?list=PLJ_81_DlRlydgIIWTK-MAhenQShV9aCK-',
      thumbnail_url: 'https://i.ytimg.com/vi/pM0oueHw3ZY/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-saheb-cashflow-1',
      subject_id: 'corporate-accounting',
      title_en: 'Cash Flow Statements (AS-3 / Ind AS 7) — Concept, Format & Adjustments',
      title_ta: 'ரொக்க ஓட்ட அறிக்கை (Cash Flow AS-3) — வடிவம் & சரிக்கட்டுதல்கள்',
      description_en: 'Operating, Investing, and Financing cash flows with indirect method adjustment rules.',
      description_ta: 'செயல்பாட்டு, முதலீட்டு மற்றும் நிதி ரொக்க ஓட்டங்களைத் தயாரிக்கும் முழு விதிகள்.',
      language: 'en',
      audience: 'professional',
      level: 'Intermediate',
      video_category: 'Concept',
      channel_name: 'Saheb Academy',
      duration_label: '38 min',
      youtube_video_id: 'qMKi2Q3x0UA',
      youtube_url: 'https://www.youtube.com/watch?v=qMKi2Q3x0UA',
      playlist_url: 'https://www.youtube.com/playlist?list=PLVjZhvcpvcGrEfCnP6yHBIhjU68UHZJI5',
      thumbnail_url: 'https://i.ytimg.com/vi/qMKi2Q3x0UA/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-saheb-cashflow-2',
      subject_id: 'corporate-accounting',
      title_en: 'Cash Flow Statements — Full Solved Problem (Indirect Method)',
      title_ta: 'ரொக்க ஓட்ட அறிக்கை — முழுமையான தீர்க்கப்பட்ட கணக்கு',
      description_en: 'End-to-end working notes for depreciation, tax provision, and fixed asset purchase/sale.',
      description_ta: 'தேய்மானம், வரி ஒதுக்கீடு மற்றும் சொத்து விற்பனையுடன் ரொக்க ஓட்டக் கணக்கு தீர்வு.',
      language: 'en',
      audience: 'professional',
      level: 'Advanced',
      video_category: 'Problem Solving',
      channel_name: 'Saheb Academy',
      duration_label: '33 min',
      youtube_video_id: 'Vy65BQhODKk',
      youtube_url: 'https://www.youtube.com/watch?v=Vy65BQhODKk',
      playlist_url: 'https://www.youtube.com/playlist?list=PLVjZhvcpvcGrEfCnP6yHBIhjU68UHZJI5',
      thumbnail_url: 'https://i.ytimg.com/vi/Vy65BQhODKk/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-kauser-wacc',
      subject_id: 'financial-management',
      title_en: 'Weighted Average Cost of Capital (WACC) — Book & Market Weights',
      title_ta: 'எடையிடப்பட்ட சராசரி மூலதனச் செலவு (WACC)',
      description_en: 'Calculating Kd, Kp, Ke, and overall WACC for B.Com, BBA, and MBA Financial Management.',
      description_ta: 'பங்கு, முன்னுரிமைப் பங்கு மற்றும் கடன் பத்திர மூலதனச் செலவு (WACC) கணக்கீடு.',
      language: 'en',
      audience: 'college',
      level: 'Advanced',
      video_category: 'Formula',
      channel_name: 'Kauser Wise',
      duration_label: '21 min',
      youtube_video_id: 'A00WooVsZ3s',
      youtube_url: 'https://www.youtube.com/watch?v=A00WooVsZ3s',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/A00WooVsZ3s/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-etmoney-incometax',
      subject_id: 'taxation',
      title_en: 'How to Calculate Income Tax Step-by-Step (India)',
      title_ta: 'இந்திய வருமான வரி கணக்கிடும் படிப்படியான முறை',
      description_en: 'Slabs, Standard Deduction, Section 80C/80D, and Old vs New Regime explained practically.',
      description_ta: 'பழைய மற்றும் புதிய வரி முறைகளில் வருமான வரி கணக்கிடும் எளிய வழிகாட்டி.',
      language: 'en',
      audience: 'all',
      level: 'Beginner',
      video_category: 'GST & Tax',
      channel_name: 'ET Money',
      duration_label: '19 min',
      youtube_video_id: 'QdJKpSXCYmQ',
      youtube_url: 'https://www.youtube.com/watch?v=QdJKpSXCYmQ',
      playlist_url: 'https://www.youtube.com/playlist?list=PLyY2ccCWylAq5C89aTwKEoMtNMwDqK93s',
      thumbnail_url: 'https://i.ytimg.com/vi/QdJKpSXCYmQ/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-lla-indian-tax',
      subject_id: 'taxation',
      title_en: 'Understanding the Indian Tax System — Direct & Indirect Taxes',
      title_ta: 'இந்திய வரி முறை — நேரடி & மறைமுக வரிகள் விளக்கம்',
      description_en: 'Practical overview connecting Income Tax, TDS, and GST compliance in India.',
      description_ta: 'வருமான வரி, TDS மற்றும் GST இணைந்து செயல்படும் விதத்தை விளக்கும் பாடம்.',
      language: 'en',
      audience: 'all',
      level: 'Beginner',
      video_category: 'GST & Tax',
      channel_name: 'Labour Law Advisor',
      duration_label: '15 min',
      youtube_video_id: 'xIE-BW_hR5c',
      youtube_url: 'https://www.youtube.com/watch?v=xIE-BW_hR5c',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/xIE-BW_hR5c/hqdefault.jpg',
      is_premium: false
    },
    {
      id: 'vid-ca-indas115',
      subject_id: 'accounting-standards',
      title_en: 'Ind AS 115 Revenue Recognition — Over Time vs Point in Time',
      title_ta: 'Ind AS 115 வருவாய் அங்கீகாரம் — கணக்கியல் தரநிலை விளக்கம்',
      description_en: 'Five-step model under Ind AS 115 / IFRS 15 for performance obligation revenue timing.',
      description_ta: 'Ind AS 115-ன் கீழ் வருமானம் எப்போது பதிவு செய்யப்பட வேண்டும் என்ற தரநிலை விளக்கம்.',
      language: 'en',
      audience: 'professional',
      level: 'Advanced',
      video_category: 'Exam Prep',
      channel_name: 'CA.Lakshman Jijnasu',
      duration_label: '17 min',
      youtube_video_id: 'OGrzc_4x8Bw',
      youtube_url: 'https://www.youtube.com/watch?v=OGrzc_4x8Bw',
      playlist_url: '',
      thumbnail_url: 'https://i.ytimg.com/vi/OGrzc_4x8Bw/hqdefault.jpg',
      is_premium: false
    }
  ],

  mockTests: [
    {
      id: 'test-fa-basics-free',
      subject_id: 'financial-accounting',
      title: 'Financial Accounting: Golden Rules & Trial Balance Sprint',
      title_ta: 'நிதி கணக்கியல்: பொன் விதிகள் & இருப்பாய்வுத் தேர்வு',
      test_type: 'topic',
      audience: 'school',
      duration_minutes: 10,
      total_marks: 10,
      is_premium: false,
      questions: [
        {
          id: 'q-fa-1',
          question_type: 'mcq',
          prompt_en: 'Rent paid to a landlord belongs to which class of account?',
          prompt_ta: 'வீட்டு உரிமையாளருக்குச் செலுத்திய வாடகை எந்த வகை கணக்கைச் சேர்ந்தது?',
          options_json: ['Personal Account', 'Real Account', 'Nominal Account', 'Suspense Account'],
          options_ta: ['ஆள்சார் கணக்கு', 'சொத்துக் கணக்கு', 'பெயரளவு கணக்கு', 'அநாமத்துக் கணக்கு'],
          correct_answer: 'Nominal Account',
          correct_answer_ta: 'பெயரளவு கணக்கு',
          explanation_en: 'Rent is an expense, and all expenses/losses and incomes/gains are Nominal Accounts.',
          explanation_ta: 'வாடகை ஒரு செலவு என்பதால் அது பெயரளவு கணக்கு (Nominal Account) ஆகும்.',
          marks: 2
        },
        {
          id: 'q-fa-2',
          question_type: 'true_false',
          prompt_en: 'Trade Discount allowed is recorded separately in the Cash Book.',
          prompt_ta: 'வணிகத் தள்ளுபடி (Trade Discount) ரொக்க ஏட்டில் தனியாகப் பதிவு செய்யப்படும்.',
          options_json: ['True', 'False'],
          options_ta: ['சரி', 'தவறு'],
          correct_answer: 'False',
          correct_answer_ta: 'தவறு',
          explanation_en: 'Trade Discount is deducted directly on the invoice and is never recorded in the books of account.',
          explanation_ta: 'தவறு: வணிகத் தள்ளுபடி பட்டியல் விலையிலிருந்து நேரடியாகக் கழிக்கப்படும்; கணக்கில் தனியாகப் பதியப்படாது.',
          marks: 2
        },
        {
          id: 'q-fa-3',
          question_type: 'mcq',
          prompt_en: 'Which side of a Trial Balance normally shows the Purchases Account balance?',
          prompt_ta: 'இருப்பாய்வில் கொள்முதல் கணக்கு இருப்பு எந்தப் பக்கம் காட்டப்படும்?',
          options_json: ['Debit Column', 'Credit Column', 'Both Columns', 'Not Shown'],
          options_ta: ['பற்றுப் பத்தி', 'வரவுப் பத்தி', 'இரு பத்திகளும்', 'காட்டப்படாது'],
          correct_answer: 'Debit Column',
          correct_answer_ta: 'பற்றுப் பத்தி',
          explanation_en: 'Purchases represent an expense/outflow for goods acquired, so Purchases A/c always carries a Debit balance.',
          explanation_ta: 'கொள்முதல் ஒரு செலவு என்பதால் அது எப்போதும் பற்று (Debit) பத்தியில் வரும்.',
          marks: 2
        },
        {
          id: 'q-fa-4',
          question_type: 'fill_blank',
          prompt_en: 'In the Accounting Equation, Assets minus Liabilities equals ________.',
          prompt_ta: 'கணக்கியல் சமன்பாட்டில், சொத்துக்கள் கழித்தல் பொறுப்புகள் என்பது ________ ஆகும்.',
          options_json: [],
          options_ta: [],
          correct_answer: 'Capital',
          correct_answer_ta: 'முதல்',
          explanation_en: 'Assets = Liabilities + Capital, therefore Capital (Owner’s Equity) = Assets − Liabilities.',
          explanation_ta: 'சொத்துக்கள் − பொறுப்புகள் = முதல் (Capital).',
          marks: 2
        },
        {
          id: 'q-fa-5',
          question_type: 'mcq',
          prompt_en: 'Under Straight Line Method, an asset costing Rs. 1,00,000 with scrap Rs. 10,000 and 5-year life has annual depreciation of:',
          prompt_ta: 'ரூ. 1,00,000 மதிப்புள்ள சொத்து, இறுதி மதிப்பு ரூ. 10,000, ஆயுள் 5 ஆண்டுகள் எனில் SLM ஆண்டு தேய்மானம்:',
          options_json: ['Rs. 18,000', 'Rs. 20,000', 'Rs. 10,000', 'Rs. 22,000'],
          options_ta: ['ரூ. 18,000', 'ரூ. 20,000', 'ரூ. 10,000', 'ரூ. 22,000'],
          correct_answer: 'Rs. 18,000',
          correct_answer_ta: 'ரூ. 18,000',
          explanation_en: '(1,00,000 − 10,000) / 5 = 90,000 / 5 = Rs. 18,000 per year.',
          explanation_ta: '(1,00,000 − 10,000) / 5 = ஆண்டுக்கு ரூ. 18,000.',
          marks: 2
        }
      ]
    },
    {
      id: 'test-college-semester-unit',
      subject_id: 'management-accounting',
      title: 'College Semester Practice: Marginal Costing & Ratios',
      title_ta: 'கல்லூரிப் பருவத் தேர்வுப் பயிற்சி: விகிதங்கள் & BEP',
      test_type: 'semester',
      audience: 'college',
      duration_minutes: 15,
      total_marks: 10,
      is_premium: false,
      questions: [
        {
          id: 'q-ma-1',
          question_type: 'mcq',
          prompt_en: 'If P/V Ratio is 40% and Fixed Cost is Rs. 1,20,000, what is Break-Even Sales (in Rs.)?',
          prompt_ta: 'P/V விகிதம் 40% மற்றும் நிலைச் செலவு ரூ. 1,20,000 எனில் இலாப-நட்டமற்ற விற்பனை (BEP):',
          options_json: ['Rs. 3,00,000', 'Rs. 4,80,000', 'Rs. 2,00,000', 'Rs. 3,60,000'],
          options_ta: ['ரூ. 3,00,000', 'ரூ. 4,80,000', 'ரூ. 2,00,000', 'ரூ. 3,60,000'],
          correct_answer: 'Rs. 3,00,000',
          correct_answer_ta: 'ரூ. 3,00,000',
          explanation_en: 'BEP (Rs.) = Fixed Cost / P/V Ratio = 1,20,000 / 0.40 = Rs. 3,00,000.',
          explanation_ta: 'BEP = 1,20,000 / 40% = ரூ. 3,00,000.',
          marks: 2
        },
        {
          id: 'q-ma-2',
          question_type: 'true_false',
          prompt_en: 'Inventory (Closing Stock) is excluded from Quick Assets when computing the Quick Ratio.',
          prompt_ta: 'விரைவு விகிதம் (Quick Ratio) கணக்கிடும் போது சரக்கு இருப்பு (Inventory) கழிக்கப்படும்.',
          options_json: ['True', 'False'],
          options_ta: ['சரி', 'தவறு'],
          correct_answer: 'True',
          correct_answer_ta: 'சரி',
          explanation_en: 'Quick Assets = Current Assets − Inventory − Prepaid Expenses because inventory cannot be instantly converted to cash.',
          explanation_ta: 'சரி: சரக்கு இருப்பை உடனடியாக ரொக்கமாக மாற்ற முடியாது என்பதால் அது விரைவுச் சொத்துக்களில் சேர்க்கப்படாது.',
          marks: 2
        },
        {
          id: 'q-ma-3',
          question_type: 'fill_blank',
          prompt_en: 'The ideal standard benchmark for Current Ratio is ________ : 1.',
          prompt_ta: 'நடப்பு விகிதத்தின் (Current Ratio) சிறந்த அளவு ________ : 1 ஆகும்.',
          options_json: [],
          correct_answer: '2',
          explanation_en: 'A 2:1 Current Ratio indicates that Current Assets are twice Current Liabilities, providing a safe liquidity cushion.',
          explanation_ta: 'நடப்பு விகிதத்தின் சிறந்த அளவு 2 : 1 ஆகும்.',
          marks: 2
        },
        {
          id: 'q-ma-4',
          question_type: 'mcq',
          prompt_en: 'When forfeited shares are re-issued at a discount, any remaining profit in Share Forfeiture A/c on those shares is transferred to:',
          prompt_ta: 'பறிமுதல் செய்யப்பட்ட பங்குகள் மறுவெளியீடு செய்யப்பட்ட பின் மீதமுள்ள இலாபம் எங்கு மாற்றப்படும்?',
          options_json: ['Capital Reserve A/c', 'General Reserve A/c', 'Profit & Loss A/c', 'Securities Premium A/c'],
          options_ta: ['முதலீட்டுக் காப்புக் கணக்கு', 'பொதுக் காப்புக் கணக்கு', 'இலாப நட்டக் கணக்கு', 'பங்கு முனைமக் கணக்கு'],
          correct_answer: 'Capital Reserve A/c',
          correct_answer_ta: 'முதலீட்டுக் காப்புக் கணக்கு',
          explanation_en: 'Gain on re-issue of forfeited shares is a capital profit and must be transferred to Capital Reserve A/c.',
          explanation_ta: 'பங்கு மறுவெளியீட்டு இலாபம் முதலீட்டுக் காப்புக் கணக்கிற்கு (Capital Reserve) மாற்றப்படும்.',
          marks: 2
        },
        {
          id: 'q-ma-5',
          question_type: 'mcq',
          prompt_en: 'IGST Input Tax Credit can be utilized to pay CGST and SGST ONLY after:',
          prompt_ta: 'IGST உள்ளீட்டு வரி வரவை CGST & SGST-க்குப் பயன்படுத்துவதற்கு முன் என்ன செய்ய வேண்டும்?',
          options_json: ['Exhausting IGST credit against IGST output first', 'Paying SGST in cash first', 'Closing CGST credit first', 'Waiting until financial year end'],
          options_ta: ['முதலில் IGST வெளியீட்டு வரிக்கு முழுமையாகப் பயன்படுத்துதல்', 'முதலில் SGST ரொக்கமாகச் செலுத்துதல்', 'முதலில் CGST வரவை முடித்தல்', 'நிதியாண்டு இறுதி வரை காத்திருத்தல்'],
          correct_answer: 'Exhausting IGST credit against IGST output first',
          correct_answer_ta: 'முதலில் IGST வெளியீட்டு வரிக்கு முழுமையாகப் பயன்படுத்துதல்',
          explanation_en: 'Under GST Section 49A / Rule 88A, IGST input credit must first set off IGST output liability before being applied to CGST/SGST.',
          explanation_ta: 'முதலில் IGST வெளியீட்டு வரிக்கு முழுமையாகப் பயன்படுத்திய பின்பே CGST/SGST-க்குப் பயன்படுத்தலாம்.',
          marks: 2
        }
      ]
    },
    {
      id: 'test-pro-full-premium',
      subject_id: 'taxation-gst',
      title: 'Full Syllabus Mock: Corporate Accounts, GST ITC & Auditing',
      title_ta: 'முழுப் பாடத்திட்ட மாதிரித் தேர்வு (பிரீமியம்)',
      test_type: 'full_syllabus',
      audience: 'professional',
      duration_minutes: 25,
      total_marks: 10,
      is_premium: true,
      questions: [
        {
          id: 'q-pro-1',
          question_type: 'mcq',
          prompt_en: 'Under GST, CGST Input Credit CANNOT be utilized against:',
          prompt_ta: 'GST விதிப்படி CGST உள்ளீட்டு வரி வரவை எதற்கு எதிராகப் பயன்படுத்த முடியாது?',
          options_json: ['SGST Output Liability', 'CGST Output Liability', 'IGST Output Liability', 'Both CGST and IGST'],
          options_ta: ['SGST வெளியீட்டு வரிப் பொறுப்பு', 'CGST வெளியீட்டு வரிப் பொறுப்பு', 'IGST வெளியீட்டு வரிப் பொறுப்பு', 'CGST மற்றும் IGST இரண்டும்'],
          correct_answer: 'SGST Output Liability',
          correct_answer_ta: 'SGST வெளியீட்டு வரிப் பொறுப்பு',
          explanation_en: 'Cross-utilization between CGST and SGST is strictly prohibited under GST law.',
          explanation_ta: 'CGST மற்றும் SGST ஆகியவற்றை ஒன்றுக்கொன்று மாற்றாகப் பயன்படுத்தக் கூடாது.',
          marks: 5
        },
        {
          id: 'q-pro-2',
          question_type: 'true_false',
          prompt_en: 'Vouching verifies physical existence and legal ownership of fixed assets at the Balance Sheet date.',
          prompt_ta: 'சான்றாய்வு (Vouching) என்பது ஆண்டிறுதியில் நிலைச் சொத்துக்களின் இருப்பையும் உரிமையையும் சரிபார்ப்பதாகும்.',
          options_json: ['True', 'False'],
          options_ta: ['சரி', 'தவறு'],
          correct_answer: 'False',
          correct_answer_ta: 'தவறு',
          explanation_en: 'Verifying existence, ownership, and valuation of assets at year-end is Verification; Vouching inspects documentary evidence for transactions.',
          explanation_ta: 'தவறு: சொத்துக்களின் இருப்பு மற்றும் உரிமையைச் சரிபார்ப்பது Verification ஆகும்; ஆவணச் சரிபார்ப்பு Vouching ஆகும்.',
          marks: 5
        }
      ]
    }
  ],

  books: (typeof window !== 'undefined' && window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.books))
    ? window.AccountifyLibraryData.books
    : [],

  solvedExamples: (typeof window !== 'undefined' && window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects))
    ? window.AccountifyLibraryData.subjects.flatMap(function (subj) {
        return (subj.chapters || [])
          .filter(function (ch) { return ch && ch.solvedProblem; })
          .map(function (ch) {
            return {
              id: ch.key + '-example',
              subject_id: subj.id,
              subject_name: subj.name,
              chapter_key: ch.key,
              title_en: ch.title,
              title_ta: ch.title_ta,
              question: ch.solvedProblem.question,
              steps: ch.solvedProblem.steps || [],
              table: ch.solvedProblem.table || null
            };
          });
      })
    : [],

  practiceQuestions: (typeof window !== 'undefined' && window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects))
    ? window.AccountifyLibraryData.subjects.flatMap(function (subj) {
        return (subj.chapters || []).flatMap(function (ch, idx) {
          var qs = Array.isArray(ch.practiceQuestions) ? ch.practiceQuestions : [];
          return qs.map(function (qText, qIdx) {
            return {
              id: ch.key + '-pq-' + (qIdx + 1),
              subject_id: subj.id,
              subject_name: subj.name,
              chapter_key: ch.key,
              chapter_title: ch.title,
              chapter_title_ta: ch.title_ta,
              question_text: qText,
              suggested_marks: idx === 0 ? 5 : 10,
              reference_hint: ch.solvedProblem ? (ch.solvedProblem.steps || []).join(' ') : (ch.explanation_en || '')
            };
          });
        });
      })
    : []
};

if (typeof window !== 'undefined') {
  if (Array.isArray(window.AccountifyFormulasCatalog) && window.AccountifyFormulasCatalog.length) {
    window.AccountifyCurriculum.formulas = window.AccountifyFormulasCatalog.slice();
  }
  if (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.books)) {
    window.AccountifyCurriculum.books = window.AccountifyLibraryData.books.slice();
  }
  if (window.AccountifyData && Array.isArray(window.AccountifyData.subjects) && window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects)) {
    var existingById = {};
    window.AccountifyData.subjects.forEach(function (item) {
      if (item && item.id) existingById[item.id] = item;
    });
    var mergedSubjects = window.AccountifyLibraryData.subjects.map(function (rich) {
      var prev = existingById[rich.id];
      return prev ? Object.assign({}, prev, rich) : rich;
    });
    window.AccountifyLibraryData.subjects.forEach(function (rich) {
      existingById[rich.id] = true;
    });
    window.AccountifyData.subjects.forEach(function (orig) {
      if (orig && orig.id && existingById[orig.id] !== true) {
        mergedSubjects.push(orig);
      }
    });
    window.AccountifyData.subjects = mergedSubjects;
  }
}
