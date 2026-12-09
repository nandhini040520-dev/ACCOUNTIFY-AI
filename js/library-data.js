/**
 * Accountify AI — Complete 13-Subject Bilingual Accountancy Library & Open-Source Books Catalog
 * Provides rich unit-wise and chapter-wise educational content (Tamil + English)
 * and legally accessible open-source/open-access textbooks & PDFs.
 */

window.AccountifyLibraryData = {
  subjects: [
    {
      id: 'financial-accounting',
      name: 'Financial Accounting',
      name_ta: 'நிதி கணக்கியல்',
      level: 'Beginner',
      yearGroup: 'year-1',
      yearLabel: '11th / 1st Year',
      semester: 'Sem I & II',
      icon: 'book-open',
      accent: '',
      shortDesc: 'Journal entries, ledgers, trial balance, depreciation, BRS, bills of exchange, and final accounts.',
      shortDesc_ta: 'குறிப்பேடு, பேரேடு, இருப்பாய்வு, தேய்மானம், BRS, மாற்றுச்சீட்டு மற்றும் இறுதி கணக்குகள்.',
      intro_en: 'Financial Accounting forms the bedrock of commerce education—teaching how business transactions are systematically recorded, classified, summarized, and interpreted into Trading, Profit & Loss, and Balance Sheet statements.',
      intro_ta: 'நிதி கணக்கியல் (Financial Accounting) வணிக நடவடிக்கைகளைக் குறிப்பேட்டில் பதிவு செய்து, பேரேட்டில் வகைப்படுத்தி, இருப்பாய்வு மற்றும் இறுதி கணக்குகளைத் தயாரிக்கும் அடிப்படை அறிவியலாகும்.',
      samplePrompt: 'Pass journal entries for goods purchased Rs. 40,000 at 10% trade discount and 2% cash discount.',
      keyFormulas: [
        'Assets = Liabilities + Capital',
        'COGS = Opening Stock + Net Purchases + Direct Expenses − Closing Stock',
        'SLM Depreciation = (Cost − Scrap Value) / Useful Life'
      ],
      chapters: [
        {
          key: 'fa-ch1',
          unit: 'Unit 1',
          title: 'Double-Entry Bookkeeping & Golden Rules',
          title_ta: 'இரட்டைப் பதிவு முறை மற்றும் பொன் விதிகள்',
          topics: ['Accounting Cycle', 'Personal, Real & Nominal Accounts', 'Journal Format & Narration', 'Trade vs Cash Discount'],
          explanation_en: 'Every transaction has two equal and opposite aspects: a Debit (receiving value/benefit) and a Credit (giving value/benefit). Classifying an account correctly into Personal, Real, or Nominal immediately tells you which side to record.',
          explanation_ta: 'ஒவ்வொரு வணிக நடவடிக்கையும் பற்று (Debit) மற்றும் வரவு (Credit) என்ற இரு சமமான பக்கங்களைக் கொண்டுள்ளது. கணக்கை ஆள்சார் (Personal), சொத்து (Real), பெயரளவு (Nominal) என வகைப்படுத்தினால் எளிதில் பதிவு செய்யலாம்.',
          definitions: [
            { term: 'Journal (குறிப்பேடு)', def: 'Book of original entry recording transactions chronologically with narration.' },
            { term: 'Trade Discount (வணிகத் தள்ளுபடி)', def: 'Invoice price reduction given on bulk purchases; never entered separately in ledger books.' }
          ],
          concepts_en: 'Business Entity Concept, Money Measurement Concept, Dual Aspect Concept.',
          concepts_ta: 'வணிகத் தனித்தன்மைக் கருத்து, பண மதிப்பீட்டுக் கருத்து, இரட்டைத் தன்மைக் கருத்து.',
          formulas: ['Assets = Liabilities + Capital', 'Net Purchase = List Price − Trade Discount'],
          solvedProblem: {
            question: 'Purchased goods worth Rs. 50,000 from Kumar at 10% Trade Discount and paid cash immediately receiving 2% Cash Discount.',
            steps: [
              'List Price = Rs. 50,000',
              'Less: 10% Trade Discount = Rs. 5,000 → Net Purchase = Rs. 45,000',
              'Cash Discount (2% on 45,000) = Rs. 900',
              'Net Cash Paid = 45,000 − 900 = Rs. 44,100'
            ],
            table: {
              headers: ['Particulars', 'Dr. (Rs.)', 'Cr. (Rs.)'],
              rows: [
                ['Purchases A/c Dr.', '45,000', '—'],
                ['To Cash A/c', '—', '44,100'],
                ['To Discount Received A/c', '—', '900']
              ]
            }
          },
          practicalExample_en: 'When a stationery shop buys 100 notebooks at Rs. 50 each with 10% trade discount, books record Rs. 4,500—not Rs. 5,000.',
          practicalExample_ta: 'ஒரு கடைக்காரர் 10% வணிகத் தள்ளுபடியில் சரக்கு வாங்கினால், கழித்த பின் உள்ள தொகை மட்டுமே கொள்முதலாகப் பதியப்படும்.',
          examQuestions: ['State the Three Golden Rules of Accounting (2 Marks)', 'Distinguish Trade Discount and Cash Discount (5 Marks)'],
          practiceQuestions: ['Pass journal entry for rent paid via bank Rs. 15,000 and commission received Rs. 3,000.']
        },
        {
          key: 'fa-ch2',
          unit: 'Unit 2',
          title: 'Trial Balance, BRS & Depreciation',
          title_ta: 'இருப்பாய்வு, வங்கி சரிக்கட்டுப் பட்டியல் & தேய்மானம்',
          topics: ['Trial Balance Preparation', 'Bank Reconciliation Statement', 'SLM vs WDV Depreciation'],
          explanation_en: 'Trial Balance checks arithmetical accuracy of ledger balances (Total Debits = Total Credits). BRS explains timing differences between Cash Book bank column and Bank Pass Book. Depreciation allocates fixed asset cost systematically over useful life.',
          explanation_ta: 'இருப்பாய்வு (Trial Balance) கணக்குகளின் எண்கணிதத் துல்லியத்தைச் சோதிக்கிறது. BRS ரொக்க ஏடு மற்றும் வங்கிச் செல்லேட்டு வேறுபாட்டைச் சரிசெய்கிறது.',
          definitions: [
            { term: 'Trial Balance (இருப்பாய்வு)', def: 'Statement listing all ledger debit and credit balances on a specific date.' },
            { term: 'Depreciation (தேய்மானம்)', def: 'Permanent, gradual fall in book value of tangible fixed assets from wear, tear, or obsolescence.' }
          ],
          concepts_en: 'Matching Concept (charging depreciation against yearly revenue), Going Concern Concept.',
          concepts_ta: 'வருமான-செலவு பொருத்தக் கருத்து (Matching Concept), தொடர் நிறுவனக் கருத்து.',
          formulas: ['SLM Annual Dep = (Cost − Scrap) / Life', 'WDV Dep = Opening Book Value × Rate%'],
          solvedProblem: {
            question: 'Cash Book Bank balance Rs. 40,000. Cheques issued not presented Rs. 8,000; Cheques deposited not cleared Rs. 5,000; Bank charges Rs. 300.',
            steps: [
              'Start with Cash Book Balance = Rs. 40,000',
              'Add: Cheques issued not presented = +8,000 → 48,000',
              'Less: Cheques deposited not cleared (5,000) & Bank charges (300) = −5,300',
              'Pass Book Balance = 48,000 − 5,300 = Rs. 42,700'
            ],
            table: {
              headers: ['BRS Particulars', 'Amount (Rs.)'],
              rows: [
                ['Balance as per Cash Book', '40,000'],
                ['Add: Cheques issued not presented', '+ 8,000'],
                ['Less: Cheques deposited not cleared', '- 5,000'],
                ['Less: Bank charges debited', '- 300'],
                ['Balance as per Pass Book', '42,700']
              ]
            }
          },
          practicalExample_en: 'A cheque given to a supplier on March 30 clears on April 2—requiring a BRS adjustment on March 31.',
          practicalExample_ta: 'மார்ச் 30 அன்று வழங்கிய காசோலை ஏப்ரல் 2 அன்று வங்கியில் மாறினால், மார்ச் 31 அன்று BRS தயாரிக்க வேண்டும்.',
          examQuestions: ['Explain five causes of difference between Cash Book and Pass Book (5 Marks)'],
          practiceQuestions: ['Machine cost Rs. 1,20,000, scrap Rs. 12,000, life 6 years. Find SLM depreciation and Year 2 WDV at 20%.']
        }
      ]
    },
    {
      id: 'corporate-accounting',
      name: 'Corporate Accounting',
      name_ta: 'நிறுவன கணக்கியல்',
      level: 'Intermediate',
      yearGroup: 'year-2',
      yearLabel: '2nd Year',
      semester: 'Sem III & IV',
      icon: 'building',
      accent: 'icon-box-indigo',
      shortDesc: 'Share issue, forfeiture & re-issue, debentures, goodwill valuation, and Schedule III company accounts.',
      shortDesc_ta: 'பங்குகள் வெளியீடு, பறிமுதல், கடன் பத்திரங்கள், நற்பெயர் மற்றும் அட்டவணை III கணக்குகள்.',
      intro_en: 'Corporate Accounting covers statutory accounting for joint-stock companies under the Companies Act, 2013—including equity capital raising, forfeiture, debentures, and Schedule III financial statements.',
      intro_ta: 'நிறுவனச் சட்டம் 2013-இன் கீழ் பங்குகள், கடன் பத்திரங்கள், நற்பெயர் மதிப்பீடு மற்றும் அட்டவணை III நிதி அறிக்கைகள் ஆகியவற்றை நிறுவன கணக்கியல் விளக்குகிறது.',
      samplePrompt: 'Pass journal entries for forfeiture of 200 shares of Rs. 10 each (Rs. 8 called up) for non-payment of Rs. 3 first call.',
      keyFormulas: ['Capital Reserve = Forfeited Amount on Reissued Shares − Reissue Discount', 'Super Profit = Average Profit − Normal Profit'],
      chapters: [
        {
          key: 'ca-ch1',
          unit: 'Unit 1',
          title: 'Issue, Forfeiture & Re-issue of Shares',
          title_ta: 'பங்குகள் வெளியீடு, பறிமுதல் மற்றும் மறுவெளியீடு',
          topics: ['Application, Allotment & Calls', 'Calls-in-Arrears', 'Forfeiture Entry', 'Transfer to Capital Reserve'],
          explanation_en: 'When shareholders fail to pay allotment or call money, directors may forfeit shares, cancelling Share Capital for the called-up amount and crediting the already received amount to Share Forfeiture A/c.',
          explanation_ta: 'பங்குதாரர்கள் அழைப்புப் பணம் செலுத்தத் தவறினால் பங்குகள் பறிமுதல் செய்யப்படும். அழைக்கப்பட்ட தொகை பங்கு முதலில் பற்று வைக்கப்பட்டு, பெற்ற தொகை பங்குப் பறிமுதல் கணக்கில் வரவு வைக்கப்படும்.',
          definitions: [{ term: 'Share Forfeiture (பங்குப் பறிமுதல்)', def: 'Cancellation of allotted shares due to non-payment of due calls.' }],
          concepts_en: 'Capital Maintenance, Securities Premium restrictions under Section 52.',
          concepts_ta: 'மூலதனப் பாதுகாப்பு மற்றும் பிரிவு 52 பங்கு முனைமம் விதிகள்.',
          formulas: ['Capital Reserve = (Total Forfeited × Reissued / Forfeited) − Reissue Discount'],
          solvedProblem: {
            question: '200 shares of Rs. 10 each (Rs. 8 called up) forfeited for non-payment of Rs. 3 first call; reissued at Rs. 7 (Rs. 8 paid-up).',
            steps: [
              'Called-up Capital debited = 200 × 8 = Rs. 1,600',
              'Unpaid Call = 200 × 3 = Rs. 600; Paid amount forfeited = 200 × 5 = Rs. 1,000',
              'Reissue Cash = 200 × 7 = 1,400; Discount = 200 × 1 = 200',
              'Capital Reserve = 1,000 − 200 = Rs. 800'
            ],
            table: {
              headers: ['Particulars', 'Dr. (Rs.)', 'Cr. (Rs.)'],
              rows: [
                ['Share Capital A/c Dr.', '1,600', '—'],
                ['To Calls-in-Arrears A/c', '—', '600'],
                ['To Share Forfeiture A/c', '—', '1,000'],
                ['Bank A/c Dr.', '1,400', '—'],
                ['Share Forfeiture A/c Dr.', '200', '—'],
                ['To Share Capital A/c', '—', '1,600'],
                ['Share Forfeiture A/c Dr. / To Capital Reserve A/c', '800', '800']
              ]
            }
          },
          practicalExample_en: 'Reissuing forfeited shares at a slight discount lets the company recover capital while locking remaining forfeiture surplus in Capital Reserve.',
          practicalExample_ta: 'பறிமுதல் செய்யப்பட்ட பங்குகளை மறுவெளியீடு செய்த பின் மிஞ்சும் தொகை முதலீட்டுக் காப்பிற்குச் செல்லும்.',
          examQuestions: ['Explain Pro-Rata Allotment with Capital Reserve transfer (16 Marks)'],
          practiceQuestions: ['Forfeit 100 shares of Rs. 10 (fully called) unpaid final call Rs. 2, reissued at Rs. 9 fully paid.']
        }
      ]
    },
    {
      id: 'cost-accounting',
      name: 'Cost Accounting',
      name_ta: 'அடக்கவிலை கணக்கியல்',
      level: 'Intermediate',
      yearGroup: 'year-2',
      yearLabel: '2nd Year',
      semester: 'Sem IV',
      icon: 'layers',
      accent: 'icon-box-amber',
      shortDesc: 'Cost sheet preparation, Prime Cost, Works Cost, EOQ, FIFO/LIFO stores ledger, and overhead allocation.',
      shortDesc_ta: 'அடக்கவிலைப் பட்டியல், முதன்மை அடக்கவிலை, EOQ, FIFO/LIFO மற்றும் மேற்செலவு பகிர்வு.',
      intro_en: 'Cost Accounting ascertains and controls the exact unit cost of manufacturing products or delivering services using Cost Sheets, Material Inventory controls, Labour costing, and Overheads.',
      intro_ta: 'அடக்கவிலை கணக்கியல் உற்பத்திப் பொருட்கள் அல்லது சேவைகளின் ஒரு அலகு அடக்கவிலையைத் துல்லியமாகக் கணக்கிட்டுச் செலவைக் கட்டுப்படுத்த உதவுகிறது.',
      samplePrompt: 'Prepare a Cost Sheet showing Prime Cost, Works Cost, Cost of Production, and Profit.',
      keyFormulas: ['Prime Cost = Direct Material + Direct Labour + Direct Expenses', 'EOQ = √((2 × A × O) / C)'],
      chapters: [
        {
          key: 'cost-ch1',
          unit: 'Unit 1',
          title: 'Cost Sheet & Elements of Cost',
          title_ta: 'அடக்கவிலைப் பட்டியல் மற்றும் செலவு கூறுகள்',
          topics: ['Direct vs Indirect Costs', 'Prime Cost', 'Factory / Works Cost', 'Cost of Production & Sales'],
          explanation_en: 'A Cost Sheet organizes expenses sequentially: Direct costs form Prime Cost; adding Factory Overheads gives Works Cost; adding Admin Overheads yields Cost of Production; adding Selling Overheads produces Total Cost (Cost of Sales).',
          explanation_ta: 'நேரடிச் செலவுகள் சேர்ந்து முதன்மை அடக்கவிலை (Prime Cost) ஆகும்; தொழிற்சாலை மேற்செலவு கூட்டினால் ஆலை அடக்கவிலை (Works Cost) கிடைக்கும்.',
          definitions: [{ term: 'Prime Cost (முதன்மை அடக்கவிலை)', def: 'Sum of Direct Materials consumed, Direct Wages, and Direct Expenses.' }],
          concepts_en: 'Cost Classification by Behavior (Fixed, Variable, Semi-variable) and Function.',
          concepts_ta: 'நிலைச் செலவு, மாறும் செலவு மற்றும் செயல்பாட்டு வகைப்பாடு.',
          formulas: ['Works Cost = Prime Cost + Factory Overheads + Op. WIP − Cl. WIP'],
          solvedProblem: {
            question: 'Direct Material Rs. 80,000, Direct Wages Rs. 50,000, Factory Overheads Rs. 30,000, Office Overheads Rs. 20,000, Sales Rs. 2,15,000.',
            steps: [
              'Prime Cost = 80,000 + 50,000 = Rs. 1,30,000',
              'Works Cost = 1,30,000 + 30,000 = Rs. 1,60,000',
              'Cost of Production = 1,60,000 + 20,000 = Rs. 1,80,000',
              'Profit = 2,15,000 − 1,80,000 = Rs. 35,000'
            ],
            table: {
              headers: ['Cost Sheet Component', 'Amount (Rs.)'],
              rows: [
                ['Direct Materials + Wages (Prime Cost)', '1,30,000'],
                ['Add: Factory Overheads (Works Cost)', '1,60,000'],
                ['Add: Office Overheads (Cost of Production)', '1,80,000'],
                ['Profit (Balancing Figure)', '35,000'],
                ['Sales', '2,15,000']
              ]
            }
          },
          practicalExample_en: 'A furniture factory uses Cost Sheets to price custom office desks accurately above total production + selling cost.',
          practicalExample_ta: 'தயாரிப்பு நிறுவனங்கள் சரியான விற்பனை விலையை நிர்ணயிக்க அடக்கவிலைப் பட்டியலைப் பயன்படுத்துகின்றன.',
          examQuestions: ['Draw a Cost Sheet format with WIP and Finished Goods adjustments (10 Marks)'],
          practiceQuestions: ['Calculate EOQ if Annual Demand = 3,200 units, Ordering Cost = Rs. 40, Carrying Cost = Rs. 4.']
        }
      ]
    },
    {
      id: 'management-accounting',
      name: 'Management Accounting',
      name_ta: 'மேலாண்மை கணக்கியல்',
      level: 'Intermediate',
      yearGroup: 'final-year',
      yearLabel: 'Final Year',
      semester: 'Sem V',
      icon: 'bar-chart',
      accent: 'icon-box-green',
      shortDesc: 'Financial ratio analysis, Cash Flow Statement (AS-3), marginal costing, break-even analysis & budgets.',
      shortDesc_ta: 'நிதி விகிதங்கள், ரொக்க ஓட்ட அறிக்கை (AS-3), இறுதிநிலை அடக்கவிலை மற்றும் BEP.',
      intro_en: 'Management Accounting equips managers with analytical tools—Ratio Analysis, Cash Flow Statements, Marginal Costing, and Budgets—for forward-looking pricing and profit planning.',
      intro_ta: 'மேலாண்மை கணக்கியல் நிர்வாகிகள் எதிர்காலத் திட்டமிடல் மற்றும் லாப முடிவுகளை எடுக்க விகிதப் பகுப்பாய்வு, ரொக்க ஓட்டம் மற்றும் BEP கருவிகளை வழங்குகிறது.',
      samplePrompt: 'Compute P/V Ratio, Break-Even Point, and Margin of Safety from Fixed Cost Rs. 1,00,000 and Contribution Rs. 20/unit.',
      keyFormulas: ['P/V Ratio = (Contribution / Sales) × 100', 'BEP (Units) = Fixed Cost / Contribution per unit'],
      chapters: [
        {
          key: 'ma-ch1',
          unit: 'Unit 1',
          title: 'Marginal Costing & Break-Even Analysis',
          title_ta: 'இறுதிநிலை அடக்கவிலை மற்றும் இலாப-நட்டமற்ற புள்ளி',
          topics: ['Contribution', 'P/V Ratio', 'Break-Even Point', 'Margin of Safety'],
          explanation_en: 'Contribution (Sales − Variable Cost) first recovers Fixed Cost; once Fixed Cost is covered at Break-Even Point, every extra rupee of Contribution becomes pure profit.',
          explanation_ta: 'விற்பனையிலிருந்து மாறும் செலவைக் கழித்தால் பங்களிப்பு (Contribution) கிடைக்கும். நிலைச் செலவை ஈடுசெய்யும் புள்ளியே BEP ஆகும்.',
          definitions: [{ term: 'Margin of Safety (பாதுகாப்பு எல்லை)', def: 'Excess of actual sales over Break-Even sales indicating cushion against sales drops.' }],
          concepts_en: 'Cost-Volume-Profit (CVP) relationship.',
          concepts_ta: 'செலவு-அளவு-இலாபம் (CVP) தொடர்பு.',
          formulas: ['BEP (Rs.) = Fixed Cost / P/V Ratio', 'MOS = Actual Sales − Break-Even Sales'],
          solvedProblem: {
            question: 'Sales Rs. 5,00,000, Variable Cost Rs. 3,00,000, Fixed Cost Rs. 1,20,000. Find P/V Ratio, BEP Sales, and Margin of Safety.',
            steps: [
              'Contribution = 5,00,000 − 3,00,000 = Rs. 2,00,000',
              'P/V Ratio = (2,00,000 / 5,00,000) × 100 = 40%',
              'BEP (Rs.) = 1,20,000 / 40% = Rs. 3,00,000',
              'Margin of Safety = 5,00,000 − 3,00,000 = Rs. 2,00,000'
            ],
            table: {
              headers: ['Metric', 'Formula', 'Result'],
              rows: [
                ['Contribution', 'Sales − Variable Cost', 'Rs. 2,00,000'],
                ['P/V Ratio', '(Contribution / Sales) × 100', '40%'],
                ['Break-Even Sales', 'Fixed Cost / P/V Ratio', 'Rs. 3,00,000'],
                ['Margin of Safety', 'Actual Sales − BEP Sales', 'Rs. 2,00,000']
              ]
            }
          },
          practicalExample_en: 'Event organizers compute BEP tickets before pricing a seminar so ticket sales cover hall rental.',
          practicalExample_ta: 'ஒரு வணிகம் நட்டமின்றி இயங்க குறைந்தபட்சம் எவ்வளவு விற்பனை செய்ய வேண்டும் என்பதை BEP காட்டுகிறது.',
          examQuestions: ['Explain Marginal Costing decision-making applications (10 Marks)'],
          practiceQuestions: ['If P/V Ratio is 25% and Margin of Safety is Rs. 1,60,000, find Profit.']
        }
      ]
    },
    {
      id: 'partnership-accounting',
      name: 'Partnership Accounting',
      name_ta: 'கூட்டாண்மை கணக்கியல்',
      level: 'Beginner',
      yearGroup: 'year-1',
      yearLabel: '12th / 1st Year',
      semester: 'Sem II',
      icon: 'users',
      accent: '',
      shortDesc: 'P&L appropriation, admission, retirement, death of a partner, goodwill, revaluation, and dissolution.',
      shortDesc_ta: 'கூட்டாளி சேர்க்கை, விலகல், நற்பெயர், மறுமதிப்பீடு மற்றும் கலைப்பு கணக்குகள்.',
      intro_en: 'Partnership Accounting governs firms under the Indian Partnership Act, 1932—covering capital accounts, profit-sharing ratio changes, goodwill adjustments, asset revaluation, and firm dissolution.',
      intro_ta: 'கூட்டாண்மைச் சட்டம் 1932-இன் கீழ் கூட்டாளிகள் முதல் கணக்கு, இலாபப் பகிர்வு விகிதம், நற்பெயர் மற்றும் கலைப்பு கணக்குகளை விளக்குகிறது.',
      samplePrompt: 'Calculate Sacrificing Ratio when A and B (3:2) admit C for 1/5 share.',
      keyFormulas: ['Sacrificing Ratio = Old Share − New Share', 'Gaining Ratio = New Share − Old Share'],
      chapters: [
        {
          key: 'part-ch1',
          unit: 'Unit 1',
          title: 'Admission of a Partner & Goodwill Treatment',
          title_ta: 'கூட்டாளி சேர்க்கை மற்றும் நற்பெயர்',
          topics: ['New Profit Sharing Ratio', 'Sacrificing Ratio', 'Revaluation Account', 'Goodwill Premium'],
          explanation_en: 'When a new partner joins, existing partners sacrifice part of their future share. Goodwill brought in cash compensates old partners in their Sacrificing Ratio.',
          explanation_ta: 'புதிய கூட்டாளி சேரும்போது பழைய கூட்டாளிகள் விட்டுக்கொடுக்கும் பங்கே தியாக விகிதம் (Sacrificing Ratio). நற்பெயர் இதில் பகிரப்படும்.',
          definitions: [{ term: 'Revaluation A/c (மறுமதிப்பீட்டுக் கணக்கு)', def: 'Nominal account recording profit/loss on revaluing assets and liabilities on admission/retirement.' }],
          concepts_en: 'Fairness in capital and accumulated reserves distribution.',
          concepts_ta: 'பழைய காப்புகள் மற்றும் மறுமதிப்பீட்டு இலாபத்தைப் பழைய விகிதத்தில் பகிர்தல்.',
          formulas: ['Sacrificing Ratio = Old Share − New Share'],
          solvedProblem: {
            question: 'A and B share profits 3:2. C is admitted for 1/5 share bringing Rs. 25,000 cash for goodwill.',
            steps: [
              'Remaining share for A & B = 1 − 1/5 = 4/5',
              'A new share = 3/5 × 4/5 = 12/25; B new = 2/5 × 4/5 = 8/25; C = 5/25 → New Ratio 12:8:5',
              'Sacrificing Ratio equals Old Ratio 3:2 → A gets 15,000, B gets 10,000'
            ],
            table: {
              headers: ['Particulars', 'Dr. (Rs.)', 'Cr. (Rs.)'],
              rows: [
                ['Cash A/c Dr. / To Premium for Goodwill A/c', '25,000', '25,000'],
                ['Premium for Goodwill A/c Dr.', '25,000', '—'],
                ['To A’s Capital A/c', '—', '15,000'],
                ['To B’s Capital A/c', '—', '10,000']
              ]
            }
          },
          practicalExample_en: 'When a third partner joins an established audit firm, goodwill compensates founding partners for brand value.',
          practicalExample_ta: 'நன்கு வளர்ந்த வணிகத்தில் புதிய கூட்டாளி சேரும்போது நற்பெயர் தொகை பழைய கூட்டாளிகளுக்கு வழங்கப்படும்.',
          examQuestions: ['Prepare Revaluation A/c & Partners’ Capital A/c on Admission (16 Marks)'],
          practiceQuestions: ['X and Y (2:1) admit Z for 1/4 share equally from X & Y. Compute New & Sacrificing Ratios.']
        }
      ]
    },
    {
      id: 'advanced-accounting',
      name: 'Advanced Accounting',
      name_ta: 'மேம்பட்ட கணக்கியல்',
      level: 'Advanced',
      yearGroup: 'final-year',
      yearLabel: '3rd Year / M.Com',
      semester: 'Sem V & VI',
      icon: 'trending-up',
      accent: 'icon-box-indigo',
      shortDesc: 'Branch accounts, departmental accounts, hire purchase, single-entry conversion, amalgamation & holding companies.',
      shortDesc_ta: 'கிளைக் கணக்குகள், துறை கணக்குகள், தவணைக் கொள்முதல், ஒற்றைப் பதிவு மாற்றம் & இணைப்பு கணக்குகள்.',
      intro_en: 'Advanced Accounting tackles specialized multi-unit and corporate restructuring scenarios—Branch & Departmental accounting, Hire Purchase interest allocation, Single-Entry conversion, and Consolidation.',
      intro_ta: 'மேம்பட்ட கணக்கியல் கிளைக் கணக்குகள், துறை கணக்குகள், தவணைக் கொள்முதல் மற்றும் இணைப்பு நிறுவனக் கணக்குகளை உள்ளடக்கியது.',
      samplePrompt: 'Explain Debtors Method vs Stock & Debtors Method in Branch Accounting.',
      keyFormulas: ['Invoice Price = Cost + Load%', 'Gross Profit = Sales − COGS (Conversion Method)'],
      chapters: [
        {
          key: 'adv-ch1',
          unit: 'Unit 1',
          title: 'Branch & Departmental Accounting + Hire Purchase',
          title_ta: 'கிளை, துறை மற்றும் தவணைக் கொள்முதல் கணக்குகள்',
          topics: ['Dependent Branch Debtors System', 'Stock & Debtors System', 'Allocation of Departmental Expenses', 'Hire Purchase Interest'],
          explanation_en: 'Head Office tracks dependent branches via Branch Account (Debtors system) or detailed Stock/Debtors accounts. Hire Purchase separates Cash Price (capitalized as asset) from Interest (charged to P&L each year).',
          explanation_ta: 'தலைமை அலுவலகம் கிளைகளின் லாபத்தைக் கணக்கிட கடனாளிகள் முறையைப் பயன்படுத்துகிறது. தவணைக் கொள்முதலில் ரொக்க விலை சொத்தாகவும் வட்டி செலவாகவும் பதியப்படும்.',
          definitions: [{ term: 'Loading (மிகைப்பு மதிப்பு)', def: 'Difference between Invoice Price and Cost Price on goods sent to branch.' }],
          concepts_en: 'Inter-departmental transfer pricing and unrealized profit reserve.',
          concepts_ta: 'துறைகளுக்கிடையேயான மாற்றல் மற்றும் உண்மையாகாத இலாப ஒதுக்கீடு.',
          formulas: ['Load on Invoice Price = Invoice Price × (Rate / (100 + Rate))'],
          solvedProblem: {
            question: 'Goods sent to Branch at Invoice Price Rs. 1,25,000 (Cost + 25%). Calculate Cost Price and Stock Reserve Load.',
            steps: [
              'Load % on Invoice Price = 25 / 125 = 1/5 (20%)',
              'Load = 1,25,000 × 25 / 125 = Rs. 25,000',
              'Cost Price = 1,25,000 − 25,000 = Rs. 1,00,000'
            ],
            table: {
              headers: ['Component', 'Amount (Rs.)'],
              rows: [
                ['Goods Sent at Invoice Price', '1,25,000'],
                ['Less: Load (25/125)', '25,000'],
                ['Actual Cost Price', '1,00,000']
              ]
            }
          },
          practicalExample_en: 'Retail chains billing branches at selling price remove unrealized loading on closing unsold stock.',
          practicalExample_ta: 'கிளைகளில் விற்கப்படாத இருப்பு மீது உள்ள மிகைப்பு மதிப்பை Stock Reserve மூலம் நீக்க வேண்டும்.',
          examQuestions: ['Prepare Branch Account under Debtors System with Closing Stock at IP (10 Marks)'],
          practiceQuestions: ['Calculate interest per year on Hire Purchase Cash Price Rs. 1,00,000, down payment Rs. 20,000, 4 annual instalments of Rs. 25,000.']
        }
      ]
    },
    {
      id: 'taxation',
      name: 'Taxation',
      name_ta: 'வரிவிதிப்பு (Income Tax)',
      level: 'Advanced',
      yearGroup: 'final-year',
      yearLabel: 'Final Year / Pro',
      semester: 'Sem V & VI',
      icon: 'receipt',
      accent: 'icon-box-amber',
      shortDesc: 'Residential status, five heads of income (Salary, House Property, Business, Capital Gains, Other), and Chapter VI-A deductions.',
      shortDesc_ta: 'குடியிருப்பு நிலை, 5 வருமானத் தலைப்புகள், பிரிவு 80C–80U விலக்குகள் மற்றும் வரி கணக்கீடு.',
      intro_en: 'Direct Taxation under the Income-tax Act, 1961 teaches how residential status governs taxability and how Gross Total Income across all five heads is reduced by eligible deductions to arrive at Net Taxable Income.',
      intro_ta: 'வருமான வரிச் சட்டம் 1961-இன் கீழ் குடியிருப்பு நிலை, ஐந்து வருமானத் தலைப்புகள் மற்றும் வரி விலக்குகளைக் கணக்கிடும் முறையை விளக்குகிறது.',
      samplePrompt: 'Compute Income from House Property given Municipal Value, Fair Rent, Standard Rent, and Actual Rent.',
      keyFormulas: ['Net Annual Value (NAV) = Gross Annual Value − Municipal Taxes Paid', 'Income from HP = NAV − 30% Standard Deduction − Loan Interest'],
      chapters: [
        {
          key: 'tax-ch1',
          unit: 'Unit 1',
          title: 'Residential Status & Five Heads of Income',
          title_ta: 'குடியிருப்பு நிலை மற்றும் ஐந்து வருமானத் தலைப்புகள்',
          topics: ['Basic & Additional Conditions (Sec 6)', 'Salary & Perquisites', 'House Property GAV/NAV', 'Section 80C–80U Deductions'],
          explanation_en: 'Tax liability depends on Residential Status (ROR, RNOR, NR)—not citizenship. Gross Total Income aggregates Salary, House Property, PGBP, Capital Gains, and Other Sources before deducting Chapter VI-A allowances.',
          explanation_ta: 'வருமான வரி குடியிருப்பு நிலையைப் பொறுத்தே கணக்கிடப்படுகிறது (குடியுரிமையை அல்ல). 5 தலைப்புகளின் கூட்டுத்தொகையிலிருந்து 80C போன்ற விலக்குகள் கழிக்கப்படும்.',
          definitions: [{ term: 'Gross Annual Value (GAV)', def: 'Higher of Expected Rent (capped by Standard Rent) and Actual Rent received/receivable.' }],
          concepts_en: 'Previous Year vs Assessment Year; Old vs New Tax Regime comparison.',
          concepts_ta: 'முந்தைய ஆண்டு (Previous Year) மற்றும் மதிப்பீட்டு ஆண்டு (Assessment Year).',
          formulas: ['Standard Deduction on House Property = 30% of Net Annual Value'],
          solvedProblem: {
            question: 'Let-out house: GAV Rs. 2,40,000, Municipal Taxes paid by owner Rs. 20,000, Housing Loan Interest Rs. 45,000.',
            steps: [
              'Net Annual Value (NAV) = 2,40,000 − 20,000 = Rs. 2,20,000',
              'Less: 30% Standard Deduction u/s 24(a) = 30% of 2,20,000 = Rs. 66,000',
              'Less: Interest on borrowed capital u/s 24(b) = Rs. 45,000',
              'Income from House Property = 2,20,000 − 66,000 − 45,000 = Rs. 1,09,000'
            ],
            table: {
              headers: ['Computation Step', 'Amount (Rs.)'],
              rows: [
                ['Gross Annual Value (GAV)', '2,40,000'],
                ['Less: Municipal Taxes Paid', '- 20,000'],
                ['Net Annual Value (NAV)', '2,20,000'],
                ['Less: 30% Standard Deduction', '- 66,000'],
                ['Less: Interest on Loan', '- 45,000'],
                ['Taxable Income from House Property', '1,09,000']
              ]
            }
          },
          practicalExample_en: 'Only municipal taxes actually paid by the owner during the previous year are deductible—not unpaid arrears.',
          practicalExample_ta: 'வீட்டு உரிமையாளர் நேரடியாகச் செலுத்திய நகராட்சி வரி மட்டுமே GAV-இலிருந்து கழிக்கப்படும்.',
          examQuestions: ['Explain rules for determining Residential Status of an Individual (10 Marks)'],
          practiceQuestions: ['Compute Taxable Salary if Basic = Rs. 40,000/month, DA = Rs. 10,000/month, Standard Deduction = Rs. 50,000.']
        }
      ]
    },
    {
      id: 'gst',
      name: 'GST (Goods & Services Tax)',
      name_ta: 'சரக்கு மற்றும் சேவை வரி (GST)',
      level: 'Intermediate',
      yearGroup: 'final-year',
      yearLabel: 'Final Year / Pro',
      semester: 'Sem V & VI',
      icon: 'receipt',
      accent: 'icon-box-green',
      shortDesc: 'CGST, SGST, IGST structure, intra-state vs inter-state supply, Input Tax Credit (ITC) set-off rules, and GSTR filings.',
      shortDesc_ta: 'CGST, SGST, IGST அமைப்பு, உள்ளீட்டு வரி வரவு (ITC) சரிசெய்தல் மற்றும் GSTR அறிக்கைகள்.',
      intro_en: 'Goods and Services Tax (GST) is India’s unified destination-based indirect tax. Understanding CGST+SGST for intra-state supplies, IGST for inter-state supplies, and Section 49A ITC utilization prevents tax cascading.',
      intro_ta: 'GST என்பது நுகர்வு அடிப்படையிலான மறைமுக வரி ஆகும். மாநிலத்திற்குள் CGST+SGST, மாநிலத்திற்கு வெளியே IGST மற்றும் ITC சரிசெய்தல் விதிகளை இது கற்பிக்கிறது.',
      samplePrompt: 'Compute Net GST Payable with IGST ITC Rs. 15,000, CGST ITC Rs. 9,000, SGST ITC Rs. 9,000 against Output IGST 10k, CGST 12k, SGST 12k.',
      keyFormulas: ['Net GST = Output GST − Eligible ITC', 'Intra-State: CGST = Rate/2, SGST = Rate/2'],
      chapters: [
        {
          key: 'gst-ch1',
          unit: 'Unit 1',
          title: 'GST Supply Rules & Input Tax Credit (ITC) Set-off',
          title_ta: 'GST வழங்கல் மற்றும் உள்ளீட்டு வரி வரவு (ITC) சரிசெய்தல்',
          topics: ['CGST / SGST vs IGST', 'Reverse Charge Mechanism', 'Rule 88A Set-off Priority', 'GSTR-1 & GSTR-3B'],
          explanation_en: 'Rule 88A mandates exhausting IGST Input Tax Credit completely first (against Output IGST, then Output CGST/SGST in any order) before touching CGST or SGST credits. CGST credit can NEVER offset SGST output and vice versa.',
          explanation_ta: 'முதலில் IGST உள்ளீட்டு வரி முழுவதையும் IGST, CGST, SGST-க்குப் பயன்படுத்த வேண்டும். CGST வரவை SGST-க்கோ, SGST வரவை CGST-க்கோ ஒருபோதும் பயன்படுத்த முடியாது.',
          definitions: [{ term: 'Input Tax Credit (ITC)', def: 'Credit of GST paid on inward purchases/inputs offset against output tax on sales.' }],
          concepts_en: 'Destination principle, Blocked Credits under Section 17(5).',
          concepts_ta: 'பிரிவு 17(5) தடை செய்யப்பட்ட வரவுகள் மற்றும் வரி சரிசெய்தல் வரிசை.',
          formulas: ['Net Cash Liability = Output Tax − Utilized ITC'],
          solvedProblem: {
            question: 'Output Liability: IGST 10,000, CGST 12,000, SGST 12,000. Available ITC: IGST 15,000, CGST 9,000, SGST 9,000.',
            steps: [
              '1. Use IGST ITC (15,000): 10,000 for IGST Output (0 balance); remaining 5,000 split 2,500 CGST + 2,500 SGST (or 3,000/2,000).',
              '2. Remaining CGST Output = 12,000 − 2,500 = 9,500; less CGST ITC 9,000 → Pay Rs. 500 cash.',
              '3. Remaining SGST Output = 12,000 − 2,500 = 9,500; less SGST ITC 9,000 → Pay Rs. 500 cash.'
            ],
            table: {
              headers: ['Tax Head', 'Output Liability', 'IGST ITC Used', 'Own ITC Used', 'Net Payable (Cash)'],
              rows: [
                ['IGST', '10,000', '10,000', '—', '0'],
                ['CGST', '12,000', '2,500', '9,000', '500'],
                ['SGST', '12,000', '2,500', '9,000', '500']
              ]
            }
          },
          practicalExample_en: 'A Chennai wholesaler buying machinery from Bengaluru pays IGST, then uses that IGST credit to pay local Tamil Nadu CGST & SGST.',
          practicalExample_ta: 'பெங்களூருவிலிருந்து IGST செலுத்தி வாங்கிய பொருளின் வரி வரவைத் தமிழ்நாட்டில் CGST/SGST செலுத்தப் பயன்படுத்தலாம்.',
          examQuestions: ['Explain GST ITC utilization order under Section 49A & Rule 88A (10 Marks)'],
          practiceQuestions: ['Calculate CGST and SGST on an intra-state sale of Rs. 80,000 at 18% GST.']
        }
      ]
    },
    {
      id: 'auditing',
      name: 'Auditing',
      name_ta: 'தணிக்கையியல்',
      level: 'Intermediate',
      yearGroup: 'final-year',
      yearLabel: 'Final Year',
      semester: 'Sem VI',
      icon: 'shield-check',
      accent: 'icon-box-indigo',
      shortDesc: 'Audit planning, internal check & control, vouching of cash/trading items, asset verification, and CARO/audit reports.',
      shortDesc_ta: 'தணிக்கைத் திட்டம், அகக் கட்டுப்பாடு, சான்றாய்வு (Vouching), சொத்து சரிபார்த்தல் மற்றும் தணிக்கை அறிக்கை.',
      intro_en: 'Auditing provides independent assurance that financial statements show a true and fair view—covering audit programmes, internal control evaluation, vouching, verification, and statutory reporting.',
      intro_ta: 'தணிக்கையியல் நிதி அறிக்கைகள் உண்மையான மற்றும் நேர்மையான நிலையைக் காட்டுகின்றனவா என்பதைச் சுயாதீனமாகச் சரிபார்க்கும் கலையாகும்.',
      samplePrompt: 'Distinguish between Vouching and Verification with suitable audit examples.',
      keyFormulas: ['Vouching = Documentary proof of transactions', 'Verification = Existence + Ownership + Valuation of Assets'],
      chapters: [
        {
          key: 'aud-ch1',
          unit: 'Unit 1',
          title: 'Vouching, Verification & Internal Control',
          title_ta: 'சான்றாய்வு, சரிபார்த்தல் மற்றும் அகக் கட்டுப்பாடு',
          topics: ['Internal Check vs Internal Control', 'Vouching Cash Receipts & Payments', 'Asset Verification', 'Qualified vs Clean Audit Report'],
          explanation_en: 'Vouching tests authenticity of transactions throughout the year via invoices/receipts, whereas Verification confirms physical existence, title, and Balance Sheet valuation of assets & liabilities at year-end.',
          explanation_ta: 'சான்றாய்வு (Vouching) என்பது ரசீதுகள் மூலம் ஆண்டு முழுவதும் நடந்த பதிவுகளைச் சரிபார்ப்பது. சரிபார்த்தல் (Verification) என்பது ஆண்டிறுதியில் சொத்துக்களின் இருப்பையும் உரிமையையும் உறுதி செய்வது.',
          definitions: [{ term: 'Teeming and Lading', def: 'Cash fraud where cash received from one debtor is misappropriated and covered using later debtor receipts.' }],
          concepts_en: 'True and Fair View, Materiality, Audit Independence.',
          concepts_ta: 'உண்மையான மற்றும் நேர்மையான பார்வை, தணிக்கையாளர் சுயாதீனம்.',
          formulas: ['Audit Risk = Inherent Risk × Control Risk × Detection Risk'],
          solvedProblem: {
            question: 'Compare Vouching vs Verification across Meaning, Timing, Evidence, and Scope.',
            steps: [
              '1. Meaning: Vouching verifies ledger entries; Verification confirms asset existence, ownership & valuation.',
              '2. Timing: Vouching happens continuously/periodically; Verification occurs at Balance Sheet date.',
              '3. Evidence: Vouchers/bills vs physical inspection, title deeds & bank confirmations.'
            ],
            table: {
              headers: ['Basis', 'Vouching', 'Verification'],
              rows: [
                ['Scope', 'P&L & Cash transactions', 'Balance Sheet Assets & Liabilities'],
                ['Timing', 'Throughout the accounting year', 'At the end of the financial year'],
                ['Objective', 'Verify authority & accuracy of entries', 'Confirm existence, title & valuation']
              ]
            }
          },
          practicalExample_en: 'To verify Land & Buildings, an auditor inspects registered title deeds—not merely the purchase journal voucher.',
          practicalExample_ta: 'நிலம் மற்றும் கட்டிடத்தைச் சரிபார்க்கும்போது பில் மட்டுமல்லாமல் பதிவு செய்யப்பட்ட பத்திரத்தையும் சரிபார்க்க வேண்டும்.',
          examQuestions: ['"Vouching is the essence of auditing" — Discuss (10 Marks)'],
          practiceQuestions: ['List 4 steps to vouch Cash Sales in a retail store.']
        }
      ]
    },
    {
      id: 'financial-management',
      name: 'Financial Management',
      name_ta: 'நிதி மேலாண்மை',
      level: 'Advanced',
      yearGroup: 'final-year',
      yearLabel: 'Final Year',
      semester: 'Sem VI',
      icon: 'trending-up',
      accent: 'icon-box-green',
      shortDesc: 'Time value of money, WACC, capital budgeting (NPV, IRR, Payback), leverage, and working capital management.',
      shortDesc_ta: 'பணத்தின் கால மதிப்பு, WACC, NPV/IRR மூலதன வரவு-செலவு மற்றும் செயல்பாட்டு மூலதனம்.',
      intro_en: 'Financial Management focuses on maximizing shareholder wealth through three core decisions: Financing (Capital Structure & WACC), Investing (Capital Budgeting: NPV/IRR), and Dividend & Working Capital decisions.',
      intro_ta: 'நிதி மேலாண்மை மூலதனத் திரட்டல் (WACC), முதலீட்டுத் தேர்வு (NPV, IRR) மற்றும் செயல்பாட்டு மூலதன மேலாண்மை மூலம் பங்குதாரர் செல்வத்தை அதிகரிப்பதைக் கற்பிக்கிறது.',
      samplePrompt: 'Calculate NPV for an outlay of Rs. 1,00,000 yielding Rs. 40,000/yr for 3 years at 10% discount rate.',
      keyFormulas: ['Ko = (Ke×We) + (Kd×Wd) + (Kp×Wp)', 'NPV = PV of Cash Inflows − Initial Investment'],
      chapters: [
        {
          key: 'fm-ch1',
          unit: 'Unit 1',
          title: 'Cost of Capital (WACC) & Capital Budgeting (NPV)',
          title_ta: 'மூலதனச் செலவு (WACC) மற்றும் NPV கணக்கீடு',
          topics: ['Cost of Debt & Equity', 'Weighted Average Cost of Capital', 'Payback Period', 'Net Present Value (NPV) & IRR'],
          explanation_en: 'Money today is worth more than money tomorrow. NPV discounts future project cash inflows at WACC and subtracts initial outlay—accepting projects with NPV > 0.',
          explanation_ta: 'இன்றைய பணத்தின் மதிப்பு எதிர்காலப் பணத்தை விட அதிகம். எதிர்கால பண வரவுகளின் தற்போதைய மதிப்பிலிருந்து முதலீட்டைக் கழித்தால் NPV கிடைக்கும்.',
          definitions: [{ term: 'NPV (நிகர தற்போதைய மதிப்பு)', def: 'Difference between present value of cash inflows and present value of cash outflows.' }],
          concepts_en: 'Wealth Maximization vs Profit Maximization, Risk-Return Trade-off.',
          concepts_ta: 'செல்வப் பெருக்கம் மற்றும் இடர்-வருவாய் சமநிலை.',
          formulas: ['PV Factor = 1 / (1 + r)^t', 'After-tax Cost of Debt Kd = Interest(1 − Tax) / Net Proceeds'],
          solvedProblem: {
            question: 'Initial outlay Rs. 1,00,000; cash inflow Rs. 60,000 in Year 1 and Rs. 70,000 in Year 2. Discount rate 10% (PVFs: 0.909, 0.826).',
            steps: [
              'Year 1 PV = 60,000 × 0.909 = Rs. 54,540',
              'Year 2 PV = 70,000 × 0.826 = Rs. 57,820',
              'Total PV of Inflows = 54,540 + 57,820 = Rs. 1,12,360',
              'NPV = 1,12,360 − 1,00,000 = +Rs. 12,360 (Accept project)'
            ],
            table: {
              headers: ['Year', 'Cash Flow (Rs.)', 'PVF @ 10%', 'Present Value (Rs.)'],
              rows: [
                ['Year 1', '60,000', '0.909', '54,540'],
                ['Year 2', '70,000', '0.826', '57,820'],
                ['Total PV', '—', '—', '1,12,360'],
                ['Less: Outlay', '—', '—', '- 1,00,000'],
                ['Net Present Value (NPV)', '—', '—', '+ 12,360']
              ]
            }
          },
          practicalExample_en: 'Companies evaluate installing solar panels by discounting 5-year electricity savings against upfront installation cost.',
          practicalExample_ta: 'புதிய இயந்திரம் வாங்குவதற்கு முன் அதன் எதிர்கால லாபத்தை NPV மூலம் மதிப்பிடலாம்.',
          examQuestions: ['Compute WACC using Book Value and Market Value Weights (10 Marks)'],
          practiceQuestions: ['Calculate Operating Leverage if Contribution = Rs. 1,50,000 and EBIT = Rs. 1,00,000.']
        }
      ]
    },
    {
      id: 'banking-finance',
      name: 'Banking and Finance',
      name_ta: 'வங்கியியல் மற்றும் நிதி',
      level: 'Intermediate',
      yearGroup: 'year-2',
      yearLabel: '2nd / Final Year',
      semester: 'Sem IV',
      icon: 'building',
      accent: '',
      shortDesc: 'Commercial banking, RBI CRR/SLR/Repo policy, Non-Performing Assets (NPA), Bank Final Accounts (Form A/B), and Negotiable Instruments.',
      shortDesc_ta: 'வணிக வங்கிகள், RBI CRR/SLR/Repo விகிதங்கள், வாராக்கடன் (NPA) மற்றும் வங்கி இறுதி கணக்குகள்.',
      intro_en: 'Banking and Finance bridges monetary policy, banking operations, and specialized banking accounting—including Third Schedule Bank Balance Sheets, NPA provisioning, and Rebate on Bills Discounted.',
      intro_ta: 'வங்கியியல் மற்றும் நிதி RBI பணவியல் கொள்கைகள், வங்கி நிதி அறிக்கைகள் (மூன்றாம் அட்டவணை), மற்றும் வாராக்கடன் ஒதுக்கீடுகளை விளக்குகிறது.',
      samplePrompt: 'Calculate NPA Provision on Standard, Sub-standard, and Doubtful bank advances.',
      keyFormulas: ['SLR = Liquid Assets / Net Demand & Time Liabilities (NDTL)', 'Rebate on Bills Discounted = Bill × Rate × Unexpired Days / 365'],
      chapters: [
        {
          key: 'bank-ch1',
          unit: 'Unit 1',
          title: 'Banking Accounts, RBI Tools & NPA Provisioning',
          title_ta: 'வங்கி கணக்குகள், RBI கருவிகள் & வாராக்கடன் ஒதுக்கீடு',
          topics: ['CRR, SLR & Repo Rate', 'Rebate on Bills Discounted', 'Classification of Bank Assets (Standard, Sub-standard, Doubtful, Loss)', 'Banking Regulation Act Schedules'],
          explanation_en: 'Banks follow specialized Third Schedule formats (Form A Balance Sheet, Form B Profit & Loss). Loans overdue > 90 days turn Non-Performing (NPA) and require mandatory provisioning out of profits.',
          explanation_ta: '90 நாட்களுக்கு மேல் வட்டி அல்லது அசல் வராத கடன்கள் வாராக்கடன் (NPA) எனப்படும்; இவற்றிற்கு வங்கிகள் இலாபத்திலிருந்து கட்டாய ஒதுக்கீடு செய்ய வேண்டும்.',
          definitions: [{ term: 'Rebate on Bills Discounted', def: 'Unexpired discount received in advance pertaining to the next accounting year (shown as Liability).' }],
          concepts_en: 'Capital Adequacy Ratio (CAR / Basel III), Asset-Liability Management.',
          concepts_ta: 'மூலதனப் போதுமான விகிதம் (CAR) மற்றும் சொத்து-பொறுப்பு மேலாண்மை.',
          formulas: ['Total Provision = Sum of (Asset Category Amount × Statutory Provision %)'],
          solvedProblem: {
            question: 'Compute Provision required: Standard Assets Rs. 10,00,000 (0.40%), Sub-standard Secured Rs. 2,00,000 (15%), Doubtful >3 yrs Rs. 50,000 (100%).',
            steps: [
              'Standard Asset Provision = 10,00,000 × 0.40% = Rs. 4,000',
              'Sub-standard Provision = 2,00,000 × 15% = Rs. 30,000',
              'Doubtful (>3 years) = 50,000 × 100% = Rs. 50,000',
              'Total NPA Provision = 4,000 + 30,000 + 50,000 = Rs. 84,000'
            ],
            table: {
              headers: ['Asset Class', 'Amount (Rs.)', 'Rate', 'Provision (Rs.)'],
              rows: [
                ['Standard Assets', '10,00,000', '0.40%', '4,000'],
                ['Sub-standard (Secured)', '2,00,000', '15%', '30,000'],
                ['Doubtful (>3 years)', '50,000', '100%', '50,000'],
                ['Total Provision', '—', '—', '84,000']
              ]
            }
          },
          practicalExample_en: 'When RBI raises Repo Rate, commercial banks’ borrowing cost rises, curbing inflation.',
          practicalExample_ta: 'RBI ரெப்போ விகிதத்தை உயர்த்தும்போது வங்கிகளின் கடன் வட்டி விகிதமும் உயரும்.',
          examQuestions: ['Explain RBI quantitative credit control tools: CRR, SLR, Repo, OMO (10 Marks)'],
          practiceQuestions: ['Calculate Rebate on a Rs. 60,000 bill discounted at 12% p.a. with 73 unexpired days after March 31.']
        }
      ]
    },
    {
      id: 'accounting-standards',
      name: 'Accounting Standards',
      name_ta: 'கணக்கியல் தரநிலைகள் (AS & Ind AS)',
      level: 'Advanced',
      yearGroup: 'final-year',
      yearLabel: 'Final Year / CA',
      semester: 'Sem VI',
      icon: 'file-check',
      accent: 'icon-box-indigo',
      shortDesc: 'AS-1 Disclosures, AS-2 Inventory Valuation, AS-3 Cash Flow, AS-10 Property Plant & Equipment, and Ind AS (IFRS converged).',
      shortDesc_ta: 'AS-1, AS-2 சரக்கு மதிப்பீடு, AS-3 ரொக்க ஓட்டம், AS-10 நிலைச் சொத்து மற்றும் Ind AS தரநிலைகள்.',
      intro_en: 'Accounting Standards ensure comparability, transparency, and consistency across corporate financial reporting in India (AS issued by ICAI/MCA and IFRS-converged Ind AS).',
      intro_ta: 'கணக்கியல் தரநிலைகள் (AS & Ind AS) அனைத்து நிறுவனங்களின் நிதி அறிக்கைகளும் ஒரே சீரான விதிகளின்படி நம்பகத்தன்மையுடன் தயாரிக்கப்படுவதை உறுதி செய்கின்றன.',
      samplePrompt: 'Explain inventory valuation under AS-2 (Cost vs Net Realisable Value) with an item-by-item example.',
      keyFormulas: ['Inventory Value (AS-2) = Lower of Cost or Net Realisable Value (NRV)'],
      chapters: [
        {
          key: 'as-ch1',
          unit: 'Unit 1',
          title: 'Core Accounting Standards (AS-1, AS-2, AS-3, AS-10 & Ind AS)',
          title_ta: 'முக்கிய கணக்கியல் தரநிலைகள் (AS-2, AS-3, AS-10 & Ind AS)',
          topics: ['AS-1 Fundamental Assumptions', 'AS-2 Cost vs NRV', 'AS-3 Cash Flow Classification', 'AS-10 PPE Cost & Revaluation', 'Ind AS Overview'],
          explanation_en: 'Under AS-2, inventories are valued item-by-item at lower of Cost or NRV (Expected Selling Price minus completion & selling costs), applying Prudence/Conservatism.',
          explanation_ta: 'AS-2 தரநிலைப்படி சரக்கு இருப்பு "அடக்கவிலை அல்லது நிகர விற்பனை மதிப்பு (NRV) ஆகிய இரண்டில் எது குறைவோ" அதன் அடிப்படையில் பொருள் வாரியாக மதிப்பிடப்படும்.',
          definitions: [{ term: 'NRV (நிகர விற்பனை மதிப்பு)', def: 'Estimated selling price in ordinary course minus estimated cost of completion and selling expenses.' }],
          concepts_en: 'Prudence, Substance over Form, Going Concern, Consistency, Accrual.',
          concepts_ta: 'முன்னெச்சரிக்கை கோட்பாடு (Prudence), தொடர் நிறுவனம், நிகழ்வு அடிப்படை.',
          formulas: ['AS-2 Valuation = Σ min(Cost_i, NRV_i)'],
          solvedProblem: {
            question: 'Item A: Cost Rs. 40,000, NRV Rs. 45,000; Item B: Cost Rs. 30,000, NRV Rs. 24,000. Value closing inventory under AS-2.',
            steps: [
              'Item A: Lower of 40,000 and 45,000 = Rs. 40,000',
              'Item B: Lower of 30,000 and 24,000 = Rs. 24,000',
              'Total Closing Inventory (item-by-item) = 40,000 + 24,000 = Rs. 64,000'
            ],
            table: {
              headers: ['Item', 'Cost (Rs.)', 'NRV (Rs.)', 'AS-2 Value (Lower)'],
              rows: [
                ['Item A', '40,000', '45,000', '40,000'],
                ['Item B', '30,000', '24,000', '24,000'],
                ['Total Inventory', '70,000', '69,000', '64,000']
              ]
            }
          },
          practicalExample_en: 'A fashion retailer marks down outdated winter jackets to NRV below cost without offsetting against profitable shirts.',
          practicalExample_ta: 'பழைய சரக்கின் விலை குறைந்தால் தனித்தனியாகக் குறைந்த மதிப்பிலேயே காட்ட வேண்டும்.',
          examQuestions: ['Distinguish AS-3 Operating, Investing, and Financing Cash Flows (5 Marks)'],
          practiceQuestions: ['A machine costs Rs. 5,00,000; import duty Rs. 40,000; installation Rs. 15,000; staff training Rs. 10,000. Compute capitalizable PPE cost under AS-10.']
        }
      ]
    },
    {
      id: 'computerized-accounting',
      name: 'Computerized Accounting',
      name_ta: 'கணினிமயமாக்கப்பட்ட கணக்கியல்',
      level: 'Beginner',
      yearGroup: 'year-2',
      yearLabel: '12th / B.Com CA',
      semester: 'Sem III',
      icon: 'calculator',
      accent: 'icon-box-amber',
      shortDesc: 'Tally Prime company creation, voucher types (F4–F9), GST ledgers, spreadsheet financial formulas, and ERP audit trails.',
      shortDesc_ta: 'டாலி பிரைம் (Tally Prime), வவுச்சர்கள் (F4–F9), GST லெட்ஜர்கள் மற்றும் எக்செல் நிதி சூத்திரங்கள்.',
      intro_en: 'Computerized Accounting automates journal posting, ledger balancing, GST return generation, and Trial Balance/Balance Sheet reporting using software like Tally Prime and Excel.',
      intro_ta: 'கணினிமயமாக்கப்பட்ட கணக்கியல் Tally Prime மற்றும் Excel மூலம் வவுச்சர் பதிவு, தானியங்கிப் பேரேடு, இருப்புநிலைக் குறிப்பு மற்றும் GSTR அறிக்கைகளைத் தயாரிக்கிறது.',
      samplePrompt: 'List Tally Prime Accounting Voucher shortcut keys (F4 Contra, F5 Payment, F6 Receipt, F7 Journal, F8 Sales, F9 Purchase).',
      keyFormulas: ['Excel PMT(rate, nper, pv)', 'Excel NPV(rate, values) + initial_outlay', 'Excel VLOOKUP / XLOOKUP for Ledger Summary'],
      chapters: [
        {
          key: 'comp-ch1',
          unit: 'Unit 1',
          title: 'Tally Prime Vouchers, GST Setup & Excel Accounting',
          title_ta: 'Tally Prime வவுச்சர்கள், GST & Excel கணக்கியல்',
          topics: ['Company Creation & Groups', 'Voucher Shortcuts F4–F9', 'GST Ledger Configuration', 'Excel Financial Functions (SUMIF, VLOOKUP, PMT)'],
          explanation_en: 'In Tally Prime, transactions enter via specific vouchers (F4 Contra for Cash↔Bank, F5 Payment, F6 Receipt, F7 Journal for adjustments, F8 Sales, F9 Purchase). Trial Balance and Final Accounts update instantaneously.',
          explanation_ta: 'Tally Prime-இல் F4 Contra (ரொக்கம்-வங்கி), F5 Payment, F6 Receipt, F7 Journal, F8 Sales, F9 Purchase வவுச்சர்கள் மூலம் பதிவு செய்தவுடன் இறுதி கணக்குகள் தானாக உருவாகும்.',
          definitions: [{ term: 'Contra Voucher (F4)', def: 'Records cash deposits into bank, cash withdrawals from bank, or bank-to-bank transfers.' }],
          concepts_en: 'Primary Groups (28 default groups in Tally), Audit Trail compliance (MCA Rule 11(g)).',
          concepts_ta: 'Tally-யின் அடிப்படைக் குழுக்கள் மற்றும் தணிக்கைத் தடம் (Audit Trail).',
          formulas: ['Excel Net GST Payable = SUMIF(Type,"Output",Tax) − SUMIF(Type,"Input",Tax)'],
          solvedProblem: {
            question: 'Map 4 business events to correct Tally Prime Voucher types and shortcut keys.',
            steps: [
              '1. Cash deposited into SBI Bank → Contra Voucher (F4)',
              '2. Paid office rent by cheque → Payment Voucher (F5)',
              '3. Depreciation adjustment at year-end → Journal Voucher (F7)',
              '4. Credit sale of goods with GST → Sales Voucher (F8)'
            ],
            table: {
              headers: ['Transaction', 'Tally Voucher', 'Shortcut Key'],
              rows: [
                ['Cash deposited into Bank', 'Contra', 'F4'],
                ['Rent paid via NEFT', 'Payment', 'F5'],
                ['Cash received from Debtor', 'Receipt', 'F6'],
                ['Depreciation / Rectification', 'Journal', 'F7'],
                ['Credit / Cash Sales with GST', 'Sales', 'F8'],
                ['Goods Purchase with GST', 'Purchase', 'F9']
              ]
            }
          },
          practicalExample_en: 'Entering a F8 Sales invoice in Tally Prime automatically populates GSTR-1 B2B tables.',
          practicalExample_ta: 'Tally-யில் F8 Sales வவுச்சர் பதிவு செய்தவுடன் GSTR-1 அறிக்கை தானாகத் தயாராகும்.',
          examQuestions: ['Explain the 6 primary Tally Prime vouchers and their uses (5 Marks)'],
          practiceQuestions: ['Which Tally voucher records purchase returns (Credit Note vs Debit Note) and which key opens it?']
        }
      ]
    }
  ],

  // Legally verified Open-Access & Open-Source Educational Books & Portals
  books: [
    {
      id: 'book-openstax-fa',
      subject_id: 'financial-accounting',
      material_kind: 'book',
      title: 'Principles of Accounting, Volume 1: Financial Accounting',
      title_ta: 'நிதி கணக்கியல் கோட்பாடுகள் (தொகுதி 1 — OpenStax)',
      author: 'Mitchell Franklin, Patty Graybeal, Dixon Cooper',
      publisher_source: 'OpenStax (Rice University)',
      language: 'en',
      audience: 'all',
      license_type: 'CC BY 4.0 (Free Open Textbook)',
      description_en: 'Complete peer-reviewed textbook covering the accounting cycle, journal entries, adjusting entries, merchandising, receivables, inventory, PPE, and cash flows.',
      description_ta: 'கணக்கியல் சுழற்சி, குறிப்பேடு, இருப்பாய்வு, சரக்கு, நிலைச் சொத்து மற்றும் ரொக்க ஓட்டத்தை விளக்கும் இலவச திறந்தநிலை பாடநூல்.',
      online_read_url: 'https://openstax.org/books/principles-financial-accounting/pages/1-why-it-matters',
      pdf_url: 'https://openstax.org/details/books/principles-financial-accounting',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-openstax-ma',
      subject_id: 'management-accounting',
      material_kind: 'book',
      title: 'Principles of Accounting, Volume 2: Managerial Accounting',
      title_ta: 'மேலாண்மை கணக்கியல் கோட்பாடுகள் (தொகுதி 2 — OpenStax)',
      author: 'Mitchell Franklin, Patty Graybeal, Dixon Cooper',
      publisher_source: 'OpenStax (Rice University)',
      language: 'en',
      audience: 'college',
      license_type: 'CC BY 4.0 (Free Open Textbook)',
      description_en: 'Covers job order & process costing, Cost-Volume-Profit (CVP / Break-Even), budgeting, variance analysis, and capital investment decisions.',
      description_ta: 'அடக்கவிலை கணக்கீடு, CVP/BEP பகுப்பாய்வு, வரவு-செலவுத் திட்டம் மற்றும் மூலதன முடிவுகளை விளக்கும் இலவச பாடநூல்.',
      online_read_url: 'https://openstax.org/books/principles-managerial-accounting/pages/1-1-describe-the-roles-of-managerial-accountants-and-the-organization-structure-of-a-business',
      pdf_url: 'https://openstax.org/details/books/principles-managerial-accounting',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-openstax-finance',
      subject_id: 'financial-management',
      material_kind: 'book',
      title: 'Principles of Finance',
      title_ta: 'நிதி மேலாண்மை கோட்பாடுகள் (OpenStax)',
      author: 'Julie Dahlquist, Rainford Knight',
      publisher_source: 'OpenStax (Rice University)',
      language: 'en',
      audience: 'college',
      license_type: 'CC BY 4.0 (Free Open Textbook)',
      description_en: 'Open-access textbook covering time value of money, financial statement ratios, risk-return, WACC, NPV, IRR, and working capital.',
      description_ta: 'பணத்தின் கால மதிப்பு, விகிதங்கள், WACC, NPV மற்றும் IRR ஆகியவற்றை விளக்கும் திறந்தநிலை நிதி நூல்.',
      online_read_url: 'https://openstax.org/details/books/principles-finance',
      pdf_url: 'https://openstax.org/details/books/principles-finance',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-lyryx-fa',
      subject_id: 'corporate-accounting',
      material_kind: 'book',
      title: 'Introduction to Financial Accounting (IFRS Edition)',
      title_ta: 'நிதி & நிறுவன கணக்கியல் அறிமுகம் (IFRS / Lyryx)',
      author: 'David Annand, Henry Dauderis',
      publisher_source: 'Lyryx & Open Textbook Library (UMN)',
      language: 'en',
      audience: 'college',
      license_type: 'CC BY-NC-SA 3.0 (Open Access)',
      description_en: 'Uses a corporate accounting perspective aligned to IFRS—covering debt/equity issuance, PPE, cash flows, and ratio analysis.',
      description_ta: 'பங்குகள், கடன் பத்திரங்கள், சொத்துக்கள் மற்றும் IFRS அடிப்படையிலான நிறுவன கணக்கியல் நூல்.',
      online_read_url: 'https://open.umn.edu/opentextbooks/textbooks/introduction-to-financial-accounting',
      pdf_url: 'https://open.umn.edu/opentextbooks/textbooks/introduction-to-financial-accounting',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-umn-intermediate-1',
      subject_id: 'advanced-accounting',
      material_kind: 'book',
      title: 'Intermediate Financial Accounting, Volume 1',
      title_ta: 'இடைநிலை & மேம்பட்ட நிதி கணக்கியல் (தொகுதி 1)',
      author: 'Glenn Arnold, Suzanne Kyle',
      publisher_source: 'Open Textbook Library (UMN) / Lyryx',
      language: 'en',
      audience: 'college',
      license_type: 'CC BY-NC-SA (Open Textbook)',
      description_en: 'Covers revenue recognition, cash & receivables, inventory valuation, PPE, intangible assets, and impairment.',
      description_ta: 'வருவாய் அங்கீகாரம், சரக்கு மதிப்பீடு மற்றும் மேம்பட்ட நிதி கணக்கியல் தலைப்புகள்.',
      online_read_url: 'https://open.umn.edu/opentextbooks/textbooks/intermediate-financial-accounting-volume-1',
      pdf_url: 'https://open.umn.edu/opentextbooks/textbooks/intermediate-financial-accounting-volume-1',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-umn-intermediate-2',
      subject_id: 'advanced-accounting',
      material_kind: 'book',
      title: 'Intermediate Financial Accounting, Volume 2',
      title_ta: 'இடைநிலை & மேம்பட்ட நிதி கணக்கியல் (தொகுதி 2)',
      author: 'Glenn Arnold, Suzanne Kyle',
      publisher_source: 'Open Textbook Library (UMN) / Lyryx',
      language: 'en',
      audience: 'professional',
      license_type: 'CC BY-NC-SA (Open Textbook)',
      description_en: 'Covers complex liabilities, shareholders equity, leases, income taxes, earnings per share, and statement of cash flows.',
      description_ta: 'கடன் பொறுப்புகள், குத்தகை (Leases), EPS மற்றும் ரொக்க ஓட்ட அறிக்கை.',
      online_read_url: 'https://open.umn.edu/opentextbooks/textbooks/intermediate-financial-accounting-volume-2',
      pdf_url: 'https://open.umn.edu/opentextbooks/textbooks/intermediate-financial-accounting-volume-2',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-umn-managerial',
      subject_id: 'cost-accounting',
      material_kind: 'book',
      title: 'Managerial & Cost Accounting Principles',
      title_ta: 'அடக்கவிலை மற்றும் மேலாண்மை கணக்கியல்',
      author: 'Christine Jonick',
      publisher_source: 'University of North Georgia / Open Textbook Library',
      language: 'en',
      audience: 'college',
      license_type: 'CC BY-SA (Open Textbook)',
      description_en: 'Open textbook covering cost sheets, job/process costing, activity-based costing, break-even analysis, and standard costing variances.',
      description_ta: 'அடக்கவிலைப் பட்டியல், பணி மற்றும் செயல்முறை அடக்கவிலை மற்றும் மாறுபாட்டுப் பகுப்பாய்வு.',
      online_read_url: 'https://open.umn.edu/opentextbooks/textbooks/managerial-accounting',
      pdf_url: 'https://open.umn.edu/opentextbooks/textbooks/managerial-accounting',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-umn-banking',
      subject_id: 'banking-finance',
      material_kind: 'book',
      title: 'Money and Banking',
      title_ta: 'பணம் மற்றும் வங்கியியல்',
      author: 'Robert E. Wright',
      publisher_source: 'Open Textbook Library (UMN)',
      language: 'en',
      audience: 'college',
      license_type: 'CC BY-NC-SA (Open Textbook)',
      description_en: 'Explores central banking, commercial bank balance sheets, interest rates, financial intermediation, and monetary policy.',
      description_ta: 'மைய வங்கி, வணிக வங்கி இருப்புநிலைக் குறிப்பு மற்றும் பணவியல் கொள்கைகள்.',
      online_read_url: 'https://open.umn.edu/opentextbooks/textbooks/money-and-banking',
      pdf_url: 'https://open.umn.edu/opentextbooks/textbooks/money-and-banking',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-umn-excel',
      subject_id: 'computerized-accounting',
      material_kind: 'book',
      title: 'Beginning Excel for Accounting & Business',
      title_ta: 'கணக்கியலுக்கான எக்செல் (Excel) வழிகாட்டி',
      author: 'Noreen Brown, Barbara Lave, Hallie Puncochar',
      publisher_source: 'Open Oregon / Open Textbook Library',
      language: 'en',
      audience: 'all',
      license_type: 'CC BY 4.0 (Open Textbook)',
      description_en: 'Hands-on guide to Excel formulas, financial functions (PMT, FV), tables, and business ledger automation.',
      description_ta: 'வணிக மற்றும் கணக்கியல் அட்டவணைகளுக்கான Excel சூத்திரங்கள் மற்றும் நிதி செயல்பாடுகள்.',
      online_read_url: 'https://open.umn.edu/opentextbooks/textbooks/beginning-excel',
      pdf_url: 'https://open.umn.edu/opentextbooks/textbooks/beginning-excel',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-icai-bos',
      subject_id: 'taxation',
      material_kind: 'exam_guide',
      title: 'ICAI Board of Studies (BoS) Official Accounting, Tax, GST & Audit Modules',
      title_ta: 'ICAI அதிகாரப்பூர்வ கணக்கியல், வரிவிதிப்பு, GST & தணிக்கை பாடநூல்கள்',
      author: 'Board of Studies, ICAI',
      publisher_source: 'Institute of Chartered Accountants of India (Official Public Portal)',
      language: 'en',
      audience: 'professional',
      license_type: 'Official Free Student Publication',
      description_en: 'Official free digital study materials, RTPs, and practice manuals for Accounting, Corporate Accounting, Taxation, GST, Costing, Auditing & FM.',
      description_ta: 'கணக்கியல், வருமான வரி, GST, தணிக்கை மற்றும் நிதி மேலாண்மைக்கான அதிகாரப்பூர்வ இலவச PDF தொகுப்புகள்.',
      online_read_url: 'https://www.icai.org/post/bos-knowledge-portal',
      pdf_url: 'https://www.icai.org/post/bos-knowledge-portal',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-ifrs-standards',
      subject_id: 'accounting-standards',
      material_kind: 'standard',
      title: 'IFRS Foundation — Official List of International Accounting Standards',
      title_ta: 'சர்வதேச கணக்கியல் தரநிலைகள் (IFRS / Ind AS) அதிகாரப்பூர்வ பட்டியல்',
      author: 'International Accounting Standards Board (IASB)',
      publisher_source: 'IFRS Foundation',
      language: 'en',
      audience: 'professional',
      license_type: 'Official Reference Portal',
      description_en: 'Authoritative index of IAS & IFRS standards (IAS 2 Inventories, IAS 7 Cash Flows, IAS 16 PPE, IFRS 15 Revenue) mapped to Indian Ind AS.',
      description_ta: 'சர்வதேச கணக்கியல் தரநிலைகள் மற்றும் இந்திய Ind AS தரநிலைகளுக்கான அதிகாரப்பூர்வ குறிப்புத் தளம்.',
      online_read_url: 'https://www.ifrs.org/issued-standards/list-of-standards/',
      pdf_url: '',
      storage_path: '',
      is_premium: false
    },
    {
      id: 'book-accountingcoach',
      subject_id: 'partnership-accounting',
      material_kind: 'pdf',
      title: 'AccountingCoach — Illustrated Accounting Explanations & Practice Q&A',
      title_ta: 'கணக்கியல் அடிப்படைகள் & பயிற்சி வினா-விடை வழிகாட்டி',
      author: 'Harold Averkamp, CPA',
      publisher_source: 'AccountingCoach Open Explanations',
      language: 'en',
      audience: 'all',
      license_type: 'Free Online Educational Resource',
      description_en: 'Clear, beginner-friendly reference explanations covering debits, credits, adjusting entries, financial ratios, and bank reconciliations.',
      description_ta: 'பற்று, வரவு, விகிதங்கள் மற்றும் வங்கிச் சரிக்கட்டுப் பட்டியலுக்கான எளிய ஆங்கில விளக்கங்கள்.',
      online_read_url: 'https://www.accountingcoach.com/accounting-basics/explanation',
      pdf_url: '',
      storage_path: '',
      download_permitted: false,
      academic_year: 'Current Reference',
      verification_status: 'verified_source',
      is_premium: false
    },
    {
      id: 'book-gst-cbic-official',
      subject_id: 'gst',
      material_kind: 'standard',
      title: 'CBIC & GST Council — Official Goods and Services Tax (CGST/IGST) Acts, Rules & Circulars',
      title_ta: 'அதிகாரப்பூர்வ சரக்கு மற்றும் சேவை வரி (GST) சட்டம் & விதிகள் (CBIC)',
      author: 'Central Board of Indirect Taxes & Customs (Government of India)',
      publisher_source: 'CBIC Tax Information Portal (Official Government Source)',
      language: 'en',
      audience: 'professional',
      license_type: 'Official Public Government Resource',
      description_en: 'Authoritative statutory text for CGST Act, IGST Act, Input Tax Credit (ITC) Rules, tax rates, and official GST notifications.',
      description_ta: 'CGST மற்றும் IGST சட்டங்கள், உள்ளீட்டு வரி வரவு (ITC) விதிகள் மற்றும் அரசு அறிவிப்புகளுக்கான அதிகாரப்பூர்வ தளம்.',
      online_read_url: 'https://taxinformation.cbic.gov.in/',
      pdf_url: 'https://www.gst.gov.in/',
      storage_path: '',
      download_permitted: true,
      academic_year: 'AY 2025-26 / Current Law',
      verification_status: 'verified_source',
      is_premium: false
    },
    {
      id: 'book-incometax-india-official',
      subject_id: 'taxation',
      material_kind: 'pdf',
      title: 'Income Tax Department of India — Official Tax Tutorials, FAQs & Statutory Charts',
      title_ta: 'இந்திய வருமான வரித்துறை — அதிகாரப்பூர்வ வழிகாட்டி & வரி விதிகள்',
      author: 'Income Tax Department, Ministry of Finance (Government of India)',
      publisher_source: 'Income Tax India (Official Public Portal)',
      language: 'en',
      audience: 'professional',
      license_type: 'Official Government Educational Publication',
      description_en: 'Official tutorials on Income Tax slabs, TDS, Salary/House Property/Capital Gains taxability, Chapter VI-A deductions, and return filing.',
      description_ta: 'வருமான வரி அடுக்குகள், சம்பளம், வீட்டுச் சொத்து, மூலதன ஆதாயம் மற்றும் வரி விலக்குகளுக்கான அதிகாரப்பூர்வ வழிகாட்டி.',
      online_read_url: 'https://www.incometaxindia.gov.in/Pages/tutorials.aspx',
      pdf_url: 'https://www.incometaxindia.gov.in/Pages/acts/income-tax-act.aspx',
      storage_path: '',
      download_permitted: true,
      academic_year: 'Current Assessment Year',
      verification_status: 'verified_source',
      is_premium: false
    }
  ]
};

if (typeof window !== 'undefined' && window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.books)) {
  window.AccountifyLibraryData.books.forEach(function (b) {
    if (!b.verification_status) b.verification_status = 'verified_source';
    if (!b.academic_year) b.academic_year = 'Current Edition';
    if (typeof b.download_permitted !== 'boolean') {
      b.download_permitted = Boolean(b.pdf_url || b.storage_path);
    }
  });
}

if (typeof window !== 'undefined' && window.AccountifyData && Array.isArray(window.AccountifyData.subjects)) {
  (function () {
    var byId = {};
    window.AccountifyData.subjects.forEach(function (s) { if (s && s.id) byId[s.id] = s; });
    var merged = window.AccountifyLibraryData.subjects.map(function (rich) {
      return byId[rich.id] ? Object.assign({}, byId[rich.id], rich) : rich;
    });
    window.AccountifyLibraryData.subjects.forEach(function (rich) { byId[rich.id] = true; });
    window.AccountifyData.subjects.forEach(function (orig) {
      if (orig && orig.id && byId[orig.id] !== true) merged.push(orig);
    });
    window.AccountifyData.subjects = merged;
  })();
}
