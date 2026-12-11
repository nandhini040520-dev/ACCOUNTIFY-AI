/**
 * Accountify AI — Complete 19-Method Accounting Formula & Problem-Solving Catalog
 * Every entry provides all 10 required fields:
 * 1. Formula name (EN/தமிழ்) 2. Formula 3. Variable meanings 4. When to use
 * 5. Step-by-step explanation 6. Simple solved example 7. Practical example
 * 8. Common mistakes 9. Practice question 10. Final answer & complete working solution
 */

window.AccountifyFormulasCatalog = [
  {
    id: 'm1-journal-entries',
    subject_id: 'financial-accounting',
    category: 'Journal Entries',
    audience: 'all',
    name_en: '1. Journal Entries — Trade & Cash Discount Netting',
    name_ta: '1. குறிப்பேட்டுப் பதிவு — வணிக & ரொக்கத் தள்ளுபடி',
    expression: 'Net Invoice = List Price × (1 − Trade Discount%)   |   Cash Paid = Net Invoice × (1 − Cash Discount%)',
    variables_json: [
      { symbol: 'List Price', meaning: 'Catalogue / gross price before any discount' },
      { symbol: 'Trade Discount', meaning: 'Reduction on bulk invoice price; NEVER entered in ledger' },
      { symbol: 'Cash Discount', meaning: 'Prompt payment incentive; ALWAYS recorded in Discount A/c' }
    ],
    when_to_use_en: 'Use whenever goods are bought or sold with both Trade Discount and immediate/early Cash Discount settlement.',
    when_to_use_ta: 'வணிகத் தள்ளுபடி மற்றும் ரொக்கத் தள்ளுபடி இரண்டும் ஒரே நடவடிக்கையில் வரும்போது பயன்படுத்தவும்.',
    explanation_en: 'Deduct Trade Discount first to find the Net Purchase/Sale figure recorded in the books, then compute Cash Discount only on the cash amount settled.',
    explanation_ta: 'முதலில் வணிகத் தள்ளுபடியைக் கழித்து நிகர தொகையைக் கணக்கிடவும்; அதன் பிறகே ரொக்கத் தள்ளுபடியைக் கணக்கிட வேண்டும்.',
    steps_json: [
      'Compute Trade Discount = List Price × Trade Discount%.',
      'Subtract Trade Discount from List Price to get Net Purchase / Sales.',
      'Apply Cash Discount% only on the cash paid/received portion.',
      'Debit Purchases (or Credit Sales) at Net Invoice value; record Cash & Discount separately.'
    ],
    worked_example: 'Purchased goods Rs. 40,000 @ 10% Trade Discount, paid cash @ 2% Cash Discount → Net = 36,000; Cash Discount = 720; Cash Paid = Rs. 35,280.',
    practical_example_en: 'A textile retailer buying Rs. 1,00,000 sarees at 15% trade discount and paying same day for 2% cash discount records Purchases Dr. Rs. 85,000, To Cash Rs. 83,300, To Discount Received Rs. 1,700.',
    practical_example_ta: 'ஜவுளிக்கடை மொத்த கொள்முதலில் 15% வணிகத் தள்ளுபடி மற்றும் 2% ரொக்கத் தள்ளுபடி பெற்றால் நிகர கொள்முதல் ரூ. 85,000 ஆகப் பதியப்படும்.',
    common_mistakes_en: 'Applying Cash Discount on List Price instead of Net Price after Trade Discount, or recording Trade Discount in a separate account.',
    common_mistakes_ta: 'பட்டியல் விலையில் ரொக்கத் தள்ளுபடியைக் கணக்கிடுவது அல்லது வணிகத் தள்ளுபடியைக் கணக்கில் தனிப் பதிவாக எழுதுவது தவறு.',
    practice_question: 'Goods list price = Rs. 50,000, Trade Discount = 10%, Cash Discount = 5% on full payment. Calculate Net Cash Paid (in Rs.).',
    practice_answer: 42750,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 42,750',
    practice_solution: 'Step 1: Trade Discount = 10% of 50,000 = 5,000 → Net = 45,000. Step 2: Cash Discount = 5% of 45,000 = 2,250. Step 3: Net Cash Paid = 45,000 − 2,250 = Rs. 42,750.',
    is_premium: false
  },
  {
    id: 'm2-ledger-balancing',
    subject_id: 'financial-accounting',
    category: 'Ledger Accounts',
    audience: 'all',
    name_en: '2. Ledger Accounts — Closing Balance (c/d & b/d)',
    name_ta: '2. பேரேடு (Ledger) — இருப்பு கீழிறக்கம் & கீழ்கொணர்வு',
    expression: 'Closing Balance = | Total Debit Side − Total Credit Side |',
    variables_json: [
      { symbol: 'Total Dr', meaning: 'Sum of all debit postings (To ...) in the T-account' },
      { symbol: 'Total Cr', meaning: 'Sum of all credit postings (By ...) in the T-account' },
      { symbol: 'Balance c/d', meaning: 'Balancing figure placed on the shorter side at period end' }
    ],
    when_to_use_en: 'Use at the end of a month/year when closing Cash, Bank, Personal, Asset, or Liability ledger accounts.',
    when_to_use_ta: 'மாதம் அல்லது ஆண்டு இறுதியில் பேரேட்டுக் கணக்குகளைச் சமன் செய்து முடிக்கும்போது பயன்படுத்தவும்.',
    explanation_en: 'If Total Debits exceed Total Credits, the account carries a Debit Balance (shown as "By Balance c/d" on Credit side, then brought down as "To Balance b/d" on Debit side).',
    explanation_ta: 'பற்று பக்க மொத்தம் வரவு பக்க மொத்தத்தை விட அதிகமாக இருந்தால் அது பற்று இருப்பு (Debit Balance) ஆகும்.',
    steps_json: [
      'Sum all Debit amounts and all Credit amounts separately.',
      'Place the larger total on both sides at the bottom.',
      'Insert the difference as "By Balance c/d" (if Dr > Cr) or "To Balance c/d" (if Cr > Dr).',
      'Carry forward the closing balance to the opposite side as "b/d" for next period.'
    ],
    worked_example: 'Cash A/c Dr. receipts total Rs. 1,80,000 and Cr. payments total Rs. 1,15,000 → By Balance c/d = Rs. 65,000 (Debit Balance).',
    practical_example_en: 'Checking a customer ledger showing Rs. 90,000 sales debits and Rs. 55,000 receipt credits reveals Rs. 35,000 receivable.',
    practical_example_ta: 'வாடிக்கையாளர் கணக்கில் பற்று ரூ. 90,000 மற்றும் வரவு ரூ. 55,000 எனில் பெறவேண்டிய இருப்பு ரூ. 35,000.',
    common_mistakes_en: 'Labeling a Debit balance as Credit balance merely because "By Balance c/d" sits on the right side.',
    common_mistakes_ta: 'வரவு பக்கத்தில் "By Balance c/d" எழுதுவதால் அதை வரவு இருப்பு எனத் தவறாகக் கருதுவது.',
    practice_question: 'Bank A/c has total Dr. deposits of Rs. 2,40,000 and total Cr. withdrawals of Rs. 1,68,000. Find Closing Bank Balance (in Rs.).',
    practice_answer: 72000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 72,000 (Debit Balance)',
    practice_solution: 'Total Dr (2,40,000) − Total Cr (1,68,000) = Rs. 72,000 Debit Balance (By Balance c/d = 72,000).',
    is_premium: false
  },
  {
    id: 'm3-trial-balance',
    subject_id: 'financial-accounting',
    category: 'Trial Balance',
    audience: 'all',
    name_en: '3. Trial Balance — Debit & Credit Equality Check',
    name_ta: '3. இருப்பாய்வு (Trial Balance) — பற்று = வரவு சோதனை',
    expression: 'Σ(Assets + Expenses + Drawings + Losses) [Dr.] = Σ(Liabilities + Capital + Incomes + Gains) [Cr.]',
    variables_json: [
      { symbol: 'Debit Column', meaning: 'Assets, Debtors, Purchases, Sales Returns, Expenses, Drawings' },
      { symbol: 'Credit Column', meaning: 'Capital, Liabilities, Creditors, Sales, Purchase Returns, Incomes, Reserves' }
    ],
    when_to_use_en: 'Use before preparing Trading, P&L, and Balance Sheet to confirm arithmetical equality of all ledger balances.',
    when_to_use_ta: 'இறுதி கணக்குகள் தயாரிப்பதற்கு முன் அனைத்துப் பேரேட்டு இருப்புகளின் சமநிலையை உறுதி செய்யப் பயன்படுத்தவும்.',
    explanation_en: 'Every ledger balance belongs exclusively to either Debit or Credit based on its natural balance. Total Debits must equal Total Credits.',
    explanation_ta: 'சொத்துக்கள் மற்றும் செலவுகள் பற்றுப் பத்தியிலும், பொறுப்புகள், முதல் மற்றும் வருமானங்கள் வரவுப் பத்தியிலும் இடம்பெறும்.',
    steps_json: [
      'Classify each ledger balance as Debit (Assets/Expenses/Drawings) or Credit (Liabilities/Capital/Income).',
      'Watch tricky items: Sales Returns = Dr.; Purchase Returns = Cr.; Bank Overdraft = Cr.; Closing Stock outside TB.',
      'Sum Debit and Credit columns; any difference points to an error or temporary Suspense A/c.'
    ],
    worked_example: 'Cash 50,000 (Dr) + Purchases 1,20,000 (Dr) + Rent 10,000 (Dr) = 1,80,000 == Capital 1,00,000 (Cr) + Sales 80,000 (Cr).',
    practical_example_en: 'An accountant spots a Rs. 9,000 difference caused by transposing 15,000 as 24,000 before finalizing annual accounts.',
    practical_example_ta: 'இருப்பாய்வில் பற்று-வரவு வேறுபாடு வந்தால் பதிவுப் பிழையை உடனே கண்டறியலாம்.',
    common_mistakes_en: 'Putting Purchase Returns in Debit, Sales Returns in Credit, or including Closing Stock twice inside Trial Balance.',
    common_mistakes_ta: 'கொள்முதல் திருப்பத்தைப் பற்றிலும், விற்பனைத் திருப்பத்தை வரவிலும் தவறாக எழுதுவது.',
    practice_question: 'Debtors 60,000, Purchases 90,000, Cash 30,000 (all Dr.); Capital 1,00,000, Sales 70,000 (Cr.). What Credit item (Creditors) balances the Trial Balance (in Rs.)?',
    practice_answer: 10000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 10,000',
    practice_solution: 'Total Dr = 60,000 + 90,000 + 30,000 = 1,80,000. Known Cr = 1,00,000 + 70,000 = 1,70,000. Missing Creditors Cr = 1,80,000 − 1,70,000 = Rs. 10,000.',
    is_premium: false
  },
  {
    id: 'm4-trading-account',
    subject_id: 'financial-accounting',
    category: 'Trading Account',
    audience: 'all',
    name_en: '4. Trading Account — COGS & Gross Profit',
    name_ta: '4. வியாபாரக் கணக்கு — COGS & மொத்த இலாபம்',
    expression: 'COGS = Op. Stock + Net Purchases + Direct Expenses − Cl. Stock   |   Gross Profit = Net Sales − COGS',
    variables_json: [
      { symbol: 'Net Purchases', meaning: 'Gross Purchases − Purchase Returns − Goods taken for personal use/charity' },
      { symbol: 'Net Sales', meaning: 'Gross Sales − Sales Returns' },
      { symbol: 'Direct Expenses', meaning: 'Wages, Carriage Inwards, Factory Power, Dock Dues' }
    ],
    when_to_use_en: 'Use to ascertain Gross Profit or Gross Loss from core buying, manufacturing, and selling activities.',
    when_to_use_ta: 'பொருட்களை வாங்கி விற்பனை செய்வதால் கிடைக்கும் மொத்த இலாபம் அல்லது நட்டத்தைக் கணக்கிடப் பயன்படுத்தவும்.',
    explanation_en: 'Debit Opening Stock, Net Purchases, and Direct Expenses; Credit Net Sales and Closing Stock. Credit excess equals Gross Profit.',
    explanation_ta: 'தொடக்க சரக்கு, நிகர கொள்முதல் மற்றும் நேரடிச் செலவுகளைப் பற்று வைத்து, நிகர விற்பனை மற்றும் இறுதி சரக்கை வரவு வைக்க வேண்டும்.',
    steps_json: [
      'Compute Net Purchases = Purchases − Purchase Returns.',
      'Compute Net Sales = Sales − Sales Returns.',
      'Add Opening Stock + Net Purchases + Direct Expenses (Debit side).',
      'Subtract from (Net Sales + Closing Stock) to get Gross Profit.'
    ],
    worked_example: 'Net Sales 4,00,000 + Closing Stock 60,000 = 4,60,000; Op. Stock 50,000 + Net Purchases 2,60,000 + Wages 30,000 = 3,40,000 → Gross Profit = Rs. 1,20,000.',
    practical_example_en: 'Carriage Inwards (freight on raw materials) enters Trading A/c, whereas Carriage Outwards (delivery to buyers) belongs in P&L A/c.',
    practical_example_ta: 'உள் தூக்குக் கூலி வியாபாரக் கணக்கிலும், வெளி தூக்குக் கூலி இலாப நட்டக் கணக்கிலும் வரும்.',
    common_mistakes_en: 'Including Salaries or Office Rent (indirect expenses) inside Trading Account.',
    common_mistakes_ta: 'அலுவலகச் சம்பளம் அல்லது வாடகை போன்ற மறைமுகச் செலவுகளை வியாபாரக் கணக்கில் சேர்ப்பது.',
    practice_question: 'Op. Stock 30,000, Net Purchases 1,50,000, Wages 20,000, Net Sales 2,40,000, Closing Stock 40,000. Find Gross Profit (in Rs.).',
    practice_answer: 80000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 80,000',
    practice_solution: 'Cr Total = 2,40,000 + 40,000 = 2,80,000. Dr Total = 30,000 + 1,50,000 + 20,000 = 2,00,000. Gross Profit = 2,80,000 − 2,00,000 = Rs. 80,000.',
    is_premium: false
  },
  {
    id: 'm5-profit-and-loss',
    subject_id: 'financial-accounting',
    category: 'Profit & Loss Account',
    audience: 'all',
    name_en: '5. Profit and Loss Account — Net Profit Calculation',
    name_ta: '5. இலாப நட்டக் கணக்கு — நிகர இலாபம்',
    expression: 'Net Profit = Gross Profit + Indirect Incomes − (Admin + Selling + Finance + Depreciation Expenses)',
    variables_json: [
      { symbol: 'Gross Profit b/d', meaning: 'Profit brought down from Trading Account' },
      { symbol: 'Indirect Incomes', meaning: 'Rent received, Discount received, Commission earned, Interest on investments' },
      { symbol: 'Indirect Expenses', meaning: 'Office salaries, rent, advertising, bad debts, depreciation, audit fees' }
    ],
    when_to_use_en: 'Use after Trading Account to determine final Net Profit or Net Loss transferable to Capital Account.',
    when_to_use_ta: 'வியாபாரக் கணக்கிற்குப் பின் அனைத்து மறைமுக வருமானம் மற்றும் செலவுகளைக் கணக்கிட்டு நிகர இலாபம் காணப் பயன்படுத்தவும்.',
    explanation_en: 'Bring Gross Profit to Credit, add indirect incomes, and deduct all operating, administrative, selling, depreciation, and bad debt provisions.',
    explanation_ta: 'மொத்த இலாபத்துடன் மறைமுக வருமானங்களைக் கூட்டி, அலுவலகம், விற்பனை மற்றும் தேய்மானச் செலவுகளைக் கழித்தால் நிகர இலாபம் கிடைக்கும்.',
    steps_json: [
      'Credit Gross Profit b/d and indirect incomes.',
      'Adjust outstanding expenses (+), prepaid expenses (−), and new provision for doubtful debts.',
      'Debit all indirect expenses and compute balancing Net Profit.'
    ],
    worked_example: 'Gross Profit 1,20,000 + Discount Recd 5,000 − (Salaries 40,000 + Rent 18,000 + Depreciation 12,000) = Net Profit Rs. 55,000.',
    practical_example_en: 'A profitable store with high Gross Margin can still post a Net Loss if showroom rent and marketing overheads exceed gross profit.',
    practical_example_ta: 'அதிக மொத்த இலாபம் இருந்தாலும் அலுவலக மற்றும் விளம்பரச் செலவுகள் அதிகமானால் நிகர நட்டம் ஏற்படலாம்.',
    common_mistakes_en: 'Subtracting Drawings or Income Tax of a sole proprietor as a P&L business expense instead of deducting from Capital.',
    common_mistakes_ta: 'உரிமையாளரின் எடுப்புகளை (Drawings) இலாப நட்டக் கணக்கில் செலவாகப் பதிவு செய்வது.',
    practice_question: 'Gross Profit = Rs. 1,60,000, Commission Received = Rs. 12,000, Salaries = Rs. 55,000, Depreciation = Rs. 15,000, Bad Debts = Rs. 7,000. Find Net Profit (in Rs.).',
    practice_answer: 95000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 95,000',
    practice_solution: 'Credits = 1,60,000 + 12,000 = 1,72,000. Expenses = 55,000 + 15,000 + 7,000 = 77,000. Net Profit = 1,72,000 − 77,000 = Rs. 95,000.',
    is_premium: false
  },
  {
    id: 'm6-balance-sheet',
    subject_id: 'financial-accounting',
    category: 'Balance Sheet',
    audience: 'all',
    name_en: '6. Balance Sheet — Accounting Position Equation',
    name_ta: '6. இருப்புநிலைக் குறிப்பு — சொத்து & பொறுப்பு சமன்பாடு',
    expression: 'Total Assets = (Opening Capital + Net Profit − Drawings) + Long-Term & Current Liabilities',
    variables_json: [
      { symbol: 'Closing Capital', meaning: 'Opening Capital + Net Profit (or − Net Loss) − Drawings − Interest on Drawings' },
      { symbol: 'Net Fixed Assets', meaning: 'Gross Fixed Assets − Provision/Yearly Depreciation' },
      { symbol: 'Current Assets', meaning: 'Closing Stock, Sundry Debtors (− Provision), Bills Receivable, Prepaid Expenses, Cash & Bank' }
    ],
    when_to_use_en: 'Use on the last day of the financial year to present financial position (not an account, a statement).',
    when_to_use_ta: 'நிதியாண்டின் இறுதி நாளில் நிறுவனத்தின் சொத்துக்கள் மற்றும் பொறுப்புகளின் நிலையைக் காட்டப் பயன்படுத்தவும்.',
    explanation_en: 'Every adjustment outside the Trial Balance appears twice: once in Trading/P&L and once on the Balance Sheet so Assets equal Liabilities + Equity.',
    explanation_ta: 'இருப்பாய்விற்கு வெளியே உள்ள சரிக்கட்டுதல்கள் இறுதி கணக்குகளில் இரு இடங்களில் இடம்பெறுவதால் இருப்புநிலைக் குறிப்பு சமன் ஆகும்.',
    steps_json: [
      'Compute Closing Capital = Opening Capital + Net Profit − Drawings.',
      'Add Non-Current Liabilities and Current Liabilities.',
      'List Net Fixed Assets + Investments + Current Assets (after closing stock & provision adjustments).',
      'Verify Total Liabilities === Total Assets.'
    ],
    worked_example: 'Capital 3,00,000 + NP 50,000 − Drawings 20,000 + Creditors 70,000 = Rs. 4,00,000 == Fixed Assets 2,60,000 + Current Assets 1,40,000.',
    practical_example_en: 'Bank loan officers inspect the Balance Sheet Debt-to-Equity structure before sanctioning working capital limits.',
    practical_example_ta: 'வங்கிகள் கடன் வழங்குவதற்கு முன் நிறுவனத்தின் இருப்புநிலைக் குறிப்பில் உள்ள சொத்து-பொறுப்பு விகிதத்தை ஆய்வு செய்கின்றன.',
    common_mistakes_en: 'Forgetting to deduct Drawings or Depreciation, or omitting Outstanding Expenses from Current Liabilities.',
    common_mistakes_ta: 'தேய்மானம் அல்லது எடுப்புகளைக் கழிக்க மறப்பது மற்றும் கொடுபட வேண்டிய செலவுகளைப் பொறுப்பில் சேர்க்காதது.',
    practice_question: 'Opening Capital 2,50,000, Net Profit 60,000, Drawings 15,000, Bank Loan 80,000, Creditors 45,000. Find Total Liabilities / Total Assets (in Rs.).',
    practice_answer: 420000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 4,20,000',
    practice_solution: 'Closing Capital = 2,50,000 + 60,000 − 15,000 = 2,95,000. Total Liabilities = 2,95,000 + 80,000 + 45,000 = Rs. 4,20,000.',
    is_premium: false
  },
  {
    id: 'm7-brs',
    subject_id: 'financial-accounting',
    category: 'Bank Reconciliation Statement',
    audience: 'all',
    name_en: '7. Bank Reconciliation Statement (BRS) Rules',
    name_ta: '7. வங்கிச் சரிக்கட்டுப் பட்டியல் (BRS)',
    expression: 'Pass Book Bal = Cash Book Dr. Bal + Cheques Issued (Unpresented) + Direct Credits − Cheques Deposited (Uncleared) − Bank Charges',
    variables_json: [
      { symbol: 'Unpresented Cheques', meaning: 'Issued by business (CB reduced), not yet presented at bank (+ when starting CB Dr.)' },
      { symbol: 'Uncleared Cheques', meaning: 'Deposited into bank (CB increased), not yet collected (− when starting CB Dr.)' },
      { symbol: 'Direct Credits / Interest', meaning: 'Bank credited account before business recorded it (+ when starting CB Dr.)' }
    ],
    when_to_use_en: 'Use monthly or at year-end to reconcile differences between Cash Book (bank column) and Bank Statement.',
    when_to_use_ta: 'ரொக்க ஏட்டின் வங்கிப் பத்தி இருப்பையும் வங்கி அறிக்கை இருப்பையும் ஒப்பிட்டுச் சரிசெய்யப் பயன்படுத்தவும்.',
    explanation_en: 'Golden BRS principle: Adjust the starting book temporarily in the direction of the target book ("What did the target book do? Match it!").',
    explanation_ta: 'எந்தப் புத்தகத்திலிருந்து தொடங்குகிறோமோ அதை இலக்குப் புத்தகத்தின் நிலைக்கு ஏற்ப கூட்டவோ கழிக்கவோ வேண்டும்.',
    steps_json: [
      'Identify starting balance (Cash Book Favourable Dr., Cash Book Overdraft Cr., or Pass Book).',
      'Check impact of each timing item on the target book.',
      'Reverse Add/Less signs when starting from Overdraft or Pass Book Favourable balance.'
    ],
    worked_example: 'CB Dr 45,000 + Unpresented 12,000 + Direct Deposit 5,000 − Uncleared 8,500 − Charges 500 = Pass Book Rs. 53,000.',
    practical_example_en: 'Every corporate finance team runs BRS before closing monthly GST & audit books to spot unrecorded bank fees or bounced cheques.',
    practical_example_ta: 'நிறுவனங்கள் மாதந்தோறும் வங்கிச் சரிக்கட்டுப் பட்டியல் மூலம் வங்கிக் கட்டணம் மற்றும் காசோலை நிலுவையைச் சரிபார்க்கின்றன.',
    common_mistakes_en: 'Using Cash Book Favourable rules when starting from Pass Book Favourable or Cash Book Overdraft balance.',
    common_mistakes_ta: 'மேல்வரைப்பற்று (Overdraft) இருப்பிலிருந்து தொடங்கும்போது குறிகளை மாற்ற மறப்பது.',
    practice_question: 'Cash Book Dr. balance = Rs. 50,000. Cheques issued not presented = Rs. 9,000; Cheques deposited not cleared = Rs. 6,500; Bank interest = Rs. 500. Find Pass Book balance (in Rs.).',
    practice_answer: 53000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 53,000',
    practice_solution: '50,000 + 9,000 (Unpresented) + 500 (Interest) − 6,500 (Uncleared) = Rs. 53,000.',
    is_premium: false
  },
  {
    id: 'm8-depreciation',
    subject_id: 'financial-accounting',
    category: 'Depreciation',
    audience: 'all',
    name_en: '8. Depreciation — SLM & Written Down Value (WDV)',
    name_ta: '8. தேய்மானம் — நேர்க்கோட்டு (SLM) & குறைந்து செல் மதிப்பு (WDV)',
    expression: 'SLM = (Cost − Scrap) / Life   |   WDV Year t = Opening Book Value_t × Rate%',
    variables_json: [
      { symbol: 'Cost', meaning: 'Invoice Price + Freight + Installation & Commissioning expenses' },
      { symbol: 'Scrap Value', meaning: 'Estimated salvage value at end of useful life' },
      { symbol: 'Opening WDV', meaning: 'Original Cost minus accumulated depreciation of prior years' }
    ],
    when_to_use_en: 'Use to compute annual non-cash wear-and-tear charge on Machinery, Vehicles, Furniture, and Equipment.',
    when_to_use_ta: 'இயந்திரம், அறைகலன் போன்ற நிலைச் சொத்துக்களின் ஆண்டு தேய்மானத்தைக் கணக்கிடப் பயன்படுத்தவும்.',
    explanation_en: 'SLM deducts the same fixed amount every full year. WDV applies a constant percentage to the declining written-down balance each year.',
    explanation_ta: 'SLM-இல் அசல் விலையின் மீது சம அளவு தேய்மானம், WDV-இல் ஒவ்வொரு ஆண்டின் குறைந்த ஏட்டு மதிப்பின் மீது சதவீதம் கணக்கிடப்படும்.',
    steps_json: [
      'Capitalize Purchase Price + Installation to compute Original Cost.',
      'For SLM: (Cost − Scrap) / Useful Life (pro-rate by months in year of purchase/sale).',
      'For WDV: Multiply Year Opening WDV by Rate% and subtract to get Closing WDV.'
    ],
    worked_example: 'Cost Rs. 2,00,000 at 10% WDV → Year 1 Dep = 20,000 (WDV 1,80,000); Year 2 Dep = 18,000 (WDV 1,62,000).',
    practical_example_en: 'Under Indian Income Tax Act Section 32, businesses compute tax depreciation using WDV Block of Assets.',
    practical_example_ta: 'இந்திய வருமான வரிச் சட்டப்படி WDV முறையில் தேய்மானம் கணக்கிடப்படுகிறது.',
    common_mistakes_en: 'Forgetting to add installation charges to Cost, or applying SLM% to WDV.',
    common_mistakes_ta: 'பொருத்துதல் செலவை (Installation) சொத்து விலையில் கூட்ட மறப்பது.',
    practice_question: 'Machinery bought for Rs. 90,000 + installation Rs. 10,000. Scrap value Rs. 10,000, life 5 years. Find annual SLM depreciation (in Rs.).',
    practice_answer: 18000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 18,000',
    practice_solution: 'Total Cost = 90,000 + 10,000 = 1,00,000. Annual SLM Dep = (1,00,000 − 10,000) / 5 = Rs. 18,000.',
    is_premium: false
  },
  {
    id: 'm9-rectification-errors',
    subject_id: 'financial-accounting',
    category: 'Rectification of Errors',
    audience: 'all',
    name_en: '9. Rectification of Errors (Two-Sided & Suspense A/c)',
    name_ta: '9. பிழை திருத்தம் — இருபக்க மற்றும் அனாமத்து கணக்கு (Suspense A/c)',
    expression: 'Rectifying Entry = Correct Entry (Desired Effect) + Reversal of Wrong Entry',
    variables_json: [
      { symbol: 'One-Sided Error', meaning: 'Affects only one account (casting, posting to wrong side); uses Suspense A/c if TB prepared' },
      { symbol: 'Two-Sided Error', meaning: 'Affects two accounts (omission, wrong principle e.g. Machine debited to Purchases); does not affect TB' }
    ],
    when_to_use_en: 'Use to fix accounting errors of omission, commission, principle, or compensating errors without erasing ledger records.',
    when_to_use_ta: 'கணக்குப் புத்தகங்களில் ஏற்பட்ட பிழைகளை அழிக்காமல் சரியான திருத்தக் குறிப்பேட்டுப் பதிவு மூலம் சரிசெய்யப் பயன்படுத்தவும்.',
    explanation_en: 'Always compare the Wrong Entry actually passed with the Correct Entry that should have been passed, then cancel the wrong effect and record the right one.',
    explanation_ta: 'தவறான பதிவையும் சரியான பதிவையும் ஒப்பிட்டு, தவறை நீக்கிச் சரியான கணக்கைப் பற்று அல்லது வரவு வைக்க வேண்டும்.',
    steps_json: [
      'Write down the Correct Entry.',
      'Write down the Wrong Entry actually recorded.',
      'Cancel wrong Debit with Credit (and vice-versa) and insert missing Debit/Credit.',
      'For one-sided posting errors after Trial Balance, balance the entry with Suspense A/c.'
    ],
    worked_example: 'Wages paid for installing new Machinery Rs. 12,000 wrongly debited to Wages A/c → Rectify: Machinery A/c Dr. 12,000 / To Wages A/c 12,000.',
    practical_example_en: 'If Rs. 5,000 repairs was wrongly capitalized to Building, reversing Building and debiting Repairs prevents overstated assets.',
    practical_example_ta: 'இயந்திர நிறுவல் கூலியைத் தவறாகக் கூலி கணக்கில் பற்று வைத்தால் இயந்திரக் கணக்கைப் பற்று வைத்துக் கூலியை வரவு வைக்க வேண்டும்.',
    common_mistakes_en: 'Debiting Suspense A/c for two-sided errors of principle, or rectifying wrong-side posting with 1× amount instead of 2× amount.',
    common_mistakes_ta: 'தவறான பக்கத்தில் பதிவு செய்த பிழைக்கு ஒரு மடங்கு தொகைக்குப் பதிலாக இரு மடங்கு (2×) தொகை திருத்த மறப்பது.',
    practice_question: 'Credit purchase from Ravi Rs. 8,000 was omitted from Ravi’s account only (Purchases A/c was posted). If Trial Balance shows Suspense Dr. difference, what amount credits Ravi A/c in Suspense rectification (in Rs.)?',
    practice_answer: 8000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 8,000 (Suspense A/c Dr. 8,000 / To Ravi A/c 8,000)',
    practice_solution: 'Purchases A/c was already debited correctly; Ravi A/c credit of 8,000 was omitted. Rectification: Suspense A/c Dr. 8,000 To Ravi A/c 8,000.',
    is_premium: false
  },
  {
    id: 'm10-bills-of-exchange',
    subject_id: 'financial-accounting',
    category: 'Bills of Exchange',
    audience: 'all',
    name_en: '10. Bills of Exchange — Due Date & Discounting',
    name_ta: '10. மாற்றுச்சீட்டு (Bills of Exchange) — முதிர்வு தேதி & தள்ளுபடி',
    expression: 'Maturity Date = Bill Date + Tenure + 3 Days of Grace   |   Bank Discount = Face Value × Rate% × (Remaining Months / 12)',
    variables_json: [
      { symbol: '3 Days of Grace', meaning: 'Statutory 3 extra days added to every Bill of Exchange (excluding On-Demand bills)' },
      { symbol: 'Drawer', meaning: 'Seller/Creditor who draws the bill (holds Bills Receivable)' },
      { symbol: 'Drawee / Acceptor', meaning: 'Buyer/Debtor who accepts the bill (owes Bills Payable)' }
    ],
    when_to_use_en: 'Use to compute maturity dates, bank discounting charges, and dishonour/noting charge entries.',
    when_to_use_ta: 'மாற்றுச்சீட்டின் முதிர்வு தேதி, வங்கி தள்ளுபடி கட்டணம் மற்றும் மதிப்பிழப்புப் பதிவுகளைக் கணக்கிடப் பயன்படுத்தவும்.',
    explanation_en: 'Add tenure in months/days plus 3 mandatory grace days (if public holiday, maturity shifts to preceding business day; if emergency holiday, next day).',
    explanation_ta: 'கால அளவுடன் கட்டாய 3 சலுகை நாட்கள் (Days of Grace) கூட்ட வேண்டும்; பொது விடுமுறை எனில் முந்தைய வேலை நாளே முதிர்வு தேதி.',
    steps_json: [
      'Record credit sale and acceptance: Bills Receivable A/c Dr. To Drawee A/c.',
      'Add tenure + 3 days of grace to compute maturity date.',
      'If discounted at bank: Discount = Bill Value × Rate% × Unexpired Period / 12.'
    ],
    worked_example: 'Bill Rs. 60,000 for 3 months discounted immediately @ 12% p.a. → Discount = 60,000 × 12% × (3/12) = Rs. 1,800; Bank credits Rs. 58,200.',
    practical_example_en: 'Exporters and B2B suppliers discount 90-day trade bills with banks to get working capital cash immediately.',
    practical_example_ta: 'வியாபாரிகள் 90 நாள் மாற்றுச்சீட்டை வங்கியில் தள்ளுபடி செய்து உடனடி ரொக்கம் பெறலாம்.',
    common_mistakes_en: 'Forgetting the 3 Days of Grace or calculating discounting charges for full 12 months instead of unexpired months.',
    common_mistakes_ta: '3 சலுகை நாட்களைக் கூட்ட மறப்பது அல்லது முழு ஆண்டுக்கு வட்டி கணக்கிடுவது.',
    practice_question: 'A 4-month bill for Rs. 30,000 is discounted with a bank after 1 month (3 unexpired months remaining) at 10% p.a. Calculate Bank Discount (in Rs.).',
    practice_answer: 750,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 750',
    practice_solution: 'Unexpired period = 3 months. Discount = 30,000 × (10/100) × (3/12) = Rs. 750.',
    is_premium: false
  },
  {
    id: 'm11-partnership-goodwill',
    subject_id: 'partnership-accounting',
    category: 'Partnership Accounts',
    audience: 'all',
    name_en: '11. Partnership Accounts — Super Profit Goodwill & Sacrificing Ratio',
    name_ta: '11. கூட்டாண்மை — உயர் இலாப நற்பெயர் & தியாக விகிதம்',
    expression: 'Goodwill = (Average Profit − Normal Profit) × Years of Purchase   |   Normal Profit = Capital Employed × NRR%',
    variables_json: [
      { symbol: 'Average Profit', meaning: 'Mean adjusted trading profit of past years' },
      { symbol: 'Normal Profit', meaning: 'Capital Employed × Normal Rate of Return (NRR%)' },
      { symbol: 'Sacrificing Ratio', meaning: 'Old Profit Share − New Profit Share' }
    ],
    when_to_use_en: 'Use during partner admission, retirement, or death to value firm goodwill and distribute goodwill adjustments.',
    when_to_use_ta: 'கூட்டாளி சேர்க்கை அல்லது விலகலின் போது நிறுவனத்தின் நற்பெயரை மதிப்பிடப் பயன்படுத்தவும்.',
    explanation_en: 'Super Profit measures earnings above normal industry return on capital. Multiplying Super Profit by agreed purchase years gives Goodwill.',
    explanation_ta: 'சாதாரண இலாபத்தை விட அதிகமாக ஈட்டும் உயர் இலாபத்தைக் கொள்முதல் ஆண்டுகளால் பெருக்கினால் நற்பெயர் கிடைக்கும்.',
    steps_json: [
      'Compute Average Profit (adjusting any abnormal gains/losses).',
      'Compute Normal Profit = Capital Employed × NRR%.',
      'Super Profit = Average Profit − Normal Profit.',
      'Goodwill = Super Profit × Years of Purchase.'
    ],
    worked_example: 'Capital Employed Rs. 5,00,000, NRR 10% (Normal Profit 50,000), Average Profit Rs. 75,000, 3 years purchase → Super Profit 25,000 × 3 = Rs. 75,000.',
    practical_example_en: 'A popular accounting consultancy earning 25% vs industry 12% commands goodwill equal to multiple years of excess profit.',
    practical_example_ta: 'சராசரியை விட அதிக லாபம் தரும் நிறுவனங்களுக்கு நற்பெயர் மதிப்பு அதிகம்.',
    common_mistakes_en: 'Distributing incoming partner’s goodwill in Old Ratio instead of Sacrificing Ratio.',
    common_mistakes_ta: 'புதிய கூட்டாளி கொண்டு வரும் நற்பெயரைத் தியாக விகிதத்திற்குப் பதிலாக பழைய விகிதத்தில் பகிர்வது.',
    practice_question: 'Capital Employed = Rs. 4,00,000, Normal Rate = 12%, Average Profit = Rs. 68,000. Value Goodwill at 2 years purchase of Super Profit (in Rs.).',
    practice_answer: 40000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 40,000',
    practice_solution: 'Normal Profit = 4,00,000 × 12% = 48,000. Super Profit = 68,000 − 48,000 = 20,000. Goodwill = 20,000 × 2 = Rs. 40,000.',
    is_premium: false
  },
  {
    id: 'm12-company-forfeiture',
    subject_id: 'corporate-accounting',
    category: 'Company Accounts',
    audience: 'college',
    name_en: '12. Company Accounts — Share Forfeiture & Capital Reserve',
    name_ta: '12. நிறுவன கணக்கியல் — பங்குப் பறிமுதல் & முதலீட்டுக் காப்பு',
    expression: 'Capital Reserve = (Total Forfeited Amount × Reissued Shares / Total Forfeited Shares) − Discount on Reissue',
    variables_json: [
      { symbol: 'Called-up Amount', meaning: 'Portion of face value demanded by company up to forfeiture date' },
      { symbol: 'Share Forfeiture A/c', meaning: 'Amount already received from defaulting shareholder (excluding unpaid Securities Premium)' }
    ],
    when_to_use_en: 'Use when a company forfeits shares for unpaid calls and subsequently reissues all or part of those forfeited shares.',
    when_to_use_ta: 'பங்குகள் பறிமுதல் செய்யப்பட்டு மறுவெளியீடு செய்யும்போது முதலீட்டுக் காப்பு (Capital Reserve) காணப் பயன்படுத்தவும்.',
    explanation_en: 'Only the profit attributable to the REISSUED portion of forfeited shares transfers to Capital Reserve; un-reissued balance remains in Share Forfeiture A/c.',
    explanation_ta: 'மறுவெளியீடு செய்யப்பட்ட பங்குகளுக்குரிய பறிமுதல் இலாபம் மட்டுமே முதலீட்டுக் காப்பிற்கு மாற்றப்படும்.',
    steps_json: [
      'Debit Share Capital with Called-up Face Value.',
      'Credit Calls-in-Arrears and Share Forfeiture A/c (amount paid).',
      'Proportionate Forfeiture on reissued shares minus Reissue Discount = Capital Reserve.'
    ],
    worked_example: '100 shares forfeited with Rs. 6/share paid (Rs. 600); 50 shares reissued at Rs. 8 (Rs. 10 paid-up, discount Rs. 2) → (300 − 100) = Rs. 200 to Capital Reserve.',
    practical_example_en: 'Public limited companies use partial reissue proportioning so un-reissued shares stay accounted cleanly in Equity Schedule.',
    practical_example_ta: 'பகுதியளவு பங்குகள் மட்டுமே மறுவெளியீடு செய்யப்பட்டால் விகிதாச்சார அளவில் மட்டுமே காப்பு கணக்கிற்கு மாற்ற வேண்டும்.',
    common_mistakes_en: 'Transferring the entire Share Forfeiture balance to Capital Reserve when only partial shares were reissued.',
    common_mistakes_ta: 'பகுதியளவு பங்குகள் மட்டுமே மறுவெளியீடு செய்யப்பட்டபோது முழுப் பறிமுதல் தொகையையும் காப்பிற்கு மாற்றுவது.',
    practice_question: '300 shares (Rs. 10 face, Rs. 7 paid) forfeited and ALL 300 reissued at Rs. 8 fully paid (Rs. 2 discount). Find transfer to Capital Reserve (in Rs.).',
    practice_answer: 1500,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 1,500',
    practice_solution: 'Forfeited amount = 300 × 7 = 2,100. Discount on reissue = 300 × 2 = 600. Capital Reserve = 2,100 − 600 = Rs. 1,500.',
    is_premium: false
  },
  {
    id: 'm13-cost-sheet',
    subject_id: 'cost-accounting',
    category: 'Cost Sheet',
    audience: 'college',
    name_en: '13. Cost Sheet — Prime Cost, Works Cost & Cost of Production',
    name_ta: '13. அடக்கவிலைப் பட்டியல் — முதன்மை, ஆலை & உற்பத்தி அடக்கவிலை',
    expression: 'Prime Cost = DM + DL + DE   |   Works Cost = Prime Cost + Factory OH   |   Cost of Sales = Cost of Prod + Selling OH',
    variables_json: [
      { symbol: 'DM / DL / DE', meaning: 'Direct Materials Consumed + Direct Labour + Direct Expenses' },
      { symbol: 'Works / Factory OH', meaning: 'Indirect factory wages, factory rent, power, machinery depreciation' },
      { symbol: 'Cost of Production', meaning: 'Works Cost + Office & Administration Overheads' }
    ],
    when_to_use_en: 'Use in manufacturing costing to ascertain unit cost at each production stage and prepare tender quotations.',
    when_to_use_ta: 'உற்பத்திச் செலவுகளின் ஒவ்வொரு நிலையிலும் மொத்த மற்றும் அலகு அடக்கவிலையைக் காணப் பயன்படுத்தவும்.',
    explanation_en: 'Raw Material Consumed = Opening Raw Material + Purchases − Closing Raw Material. Adjust Op/Cl WIP at Works Cost stage and Finished Goods after Cost of Production.',
    explanation_ta: 'நேரடிச் செலவுகள் → முதன்மை அடக்கவிலை; தொழிற்சாலைச் செலவுகள் → ஆலை அடக்கவிலை; அலுவலகச் செலவுகள் → உற்பத்தி அடக்கவிலை.',
    steps_json: [
      'Calculate Direct Materials Consumed + Direct Wages + Direct Expenses = Prime Cost.',
      'Add Factory Overheads (+ Op WIP − Cl WIP) = Works Cost.',
      'Add Admin Overheads = Cost of Production; adjust Finished Goods = COGS; add Selling OH = Total Cost.'
    ],
    worked_example: 'Prime Cost 2,00,000 + Factory OH 60,000 + Admin OH 40,000 = Cost of Production Rs. 3,00,000.',
    practical_example_en: 'An auto-parts vendor uses Cost Sheets to bid accurately on OEM supply tenders.',
    practical_example_ta: 'டெண்டர் (Tender) விலைப்பட்டியல் தயாரிக்க அடக்கவிலைப் பட்டியல் அடிப்படையாக உள்ளது.',
    common_mistakes_en: 'Adjusting Finished Goods inventory before Administration Overheads instead of after Cost of Production.',
    common_mistakes_ta: 'முடிவுற்ற சரக்கு இருப்பை அலுவலக மேற்செலவிற்கு முன்பே சரிசெய்வது.',
    practice_question: 'Direct Materials = Rs. 1,20,000, Direct Wages = Rs. 80,000, Factory Overheads = Rs. 45,000, Office Overheads = Rs. 25,000. Calculate Cost of Production (in Rs.).',
    practice_answer: 270000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 2,70,000',
    practice_solution: 'Prime Cost = 1,20,000 + 80,000 = 2,00,000. Works Cost = 2,00,000 + 45,000 = 2,45,000. Cost of Production = 2,45,000 + 25,000 = Rs. 2,70,000.',
    is_premium: false
  },
  {
    id: 'm14-marginal-costing',
    subject_id: 'management-accounting',
    category: 'Marginal Costing',
    audience: 'college',
    name_en: '14. Marginal Costing — Contribution & Profit Equation',
    name_ta: '14. இறுதிநிலை அடக்கவிலை — பங்களிப்பு (Contribution)',
    expression: 'Contribution (C) = Sales (S) − Variable Cost (V)   |   Contribution = Fixed Cost (F) + Profit (P)',
    variables_json: [
      { symbol: 'Contribution', meaning: 'Margin left after variable cost to pay Fixed Cost and generate Profit' },
      { symbol: 'Variable Cost', meaning: 'Direct materials, direct labour, variable factory/selling costs varying with volume' }
    ],
    when_to_use_en: 'Use for make-or-buy, accept/reject special export orders, and limiting-factor product mix decisions.',
    when_to_use_ta: 'கூடுதல் ஆர்டர்களை ஏற்பதா, தயாரிப்பதா அல்லது வாங்குவதா போன்ற குறுகிய கால முடிவுகளுக்குப் பயன்படுத்தவும்.',
    explanation_en: 'Fixed Costs remain sunk in the short run; any decision generating positive additional Contribution increases total firm profit.',
    explanation_ta: 'நிலைச் செலவு மாறாததால், நேர்மறை பங்களிப்பு தரும் ஒவ்வொரு அலகும் நிறுவனத்தின் இலாபத்தை அதிகரிக்கும்.',
    steps_json: [
      'Separate total costs into Variable Cost and Fixed Cost.',
      'Subtract Variable Cost from Sales to get Contribution.',
      'Subtract Fixed Cost from Contribution to find Profit (or Loss).'
    ],
    worked_example: 'Sales Rs. 4,00,000, Variable Cost Rs. 2,40,000, Fixed Cost Rs. 90,000 → Contribution = 1,60,000; Profit = 1,60,000 − 90,000 = Rs. 70,000.',
    practical_example_en: 'An airline selling an unsold seat just before takeoff for Rs. 2,500 when variable fuel/meal cost is Rs. 600 gains Rs. 1,900 contribution.',
    practical_example_ta: 'மாறும் செலவை விட அதிக விலைக்கு விற்கும் சிறப்பு ஆர்டர்கள் இலாபத்தை உயர்த்தும்.',
    common_mistakes_en: 'Allocating Fixed Overheads per unit during special-order acceptance decisions.',
    common_mistakes_ta: 'சிறப்பு ஆர்டர் முடிவில் மாறாத நிலைச் செலவையும் சேர்த்துத் தவறாக நிராகரிப்பது.',
    practice_question: 'Selling Price = Rs. 120/unit, Variable Cost = Rs. 75/unit, Fixed Cost = Rs. 1,80,000. Find Profit when 6,000 units are sold (in Rs.).',
    practice_answer: 90000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 90,000',
    practice_solution: 'Contribution/unit = 120 − 75 = 45. Total Contribution = 6,000 × 45 = 2,70,000. Profit = 2,70,000 − 1,80,000 = Rs. 90,000.',
    is_premium: false
  },
  {
    id: 'm15-break-even',
    subject_id: 'management-accounting',
    category: 'Break-even Analysis',
    audience: 'college',
    name_en: '15. Break-Even Analysis — P/V Ratio, BEP & Margin of Safety',
    name_ta: '15. இலாப-நட்டமற்ற புள்ளி (BEP) & P/V விகிதம்',
    expression: 'P/V Ratio = (C / S) × 100   |   BEP (Units) = F / C_unit   |   BEP (Rs.) = F / P/V Ratio',
    variables_json: [
      { symbol: 'P/V Ratio', meaning: 'Profit-Volume Ratio showing percentage of sales converting to contribution' },
      { symbol: 'BEP', meaning: 'Sales level where Total Sales = Total Cost (Zero Profit, Zero Loss)' },
      { symbol: 'MOS', meaning: 'Margin of Safety = Actual Sales − BEP Sales = Profit / P/V Ratio' }
    ],
    when_to_use_en: 'Use to find minimum sales volume required to avoid losses or sales required for a target profit.',
    when_to_use_ta: 'நட்டமின்றி செயல்படத் தேவையான குறைந்தபட்ச விற்பனை மற்றும் இலக்கு இலாப விற்பனையைக் கணக்கிடப் பயன்படுத்தவும்.',
    explanation_en: 'Desired Sales for Target Profit = (Fixed Cost + Target Profit) / P/V Ratio.',
    explanation_ta: 'இலக்கு இலாபத்திற்கான விற்பனை = (நிலைச் செலவு + இலக்கு இலாபம்) / P/V விகிதம்.',
    steps_json: [
      'Find Contribution per unit or P/V Ratio.',
      'Divide Fixed Cost by Contribution/unit for BEP Units, or by P/V Ratio for BEP Rupees.',
      'Subtract BEP from Actual Sales for Margin of Safety.'
    ],
    worked_example: 'Fixed Cost Rs. 1,00,000, SP Rs. 50, VC Rs. 30 → Contribution Rs. 20, P/V = 40%, BEP = 5,000 units = Rs. 2,50,000.',
    practical_example_en: 'A cloud kitchen computes BEP orders per day before signing a lease.',
    practical_example_ta: 'புதிய தொழில் தொடங்கும்போது தினசரி எத்தனை விற்பனை செய்தால் நட்டம் வராது என்பதை BEP காட்டும்.',
    common_mistakes_en: 'Dividing Fixed Cost by Variable Cost instead of Contribution, or forgetting to convert P/V% to decimal (40% = 0.40).',
    common_mistakes_ta: 'பங்களிப்பிற்குப் பதிலாக மாறும் செலவால் வகுப்பது அல்லது P/V சதவீதத்தை தசமமாக மாற்ற மறப்பது.',
    practice_question: 'Fixed Cost = Rs. 1,50,000, Selling Price = Rs. 75/unit, Variable Cost = Rs. 50/unit. Calculate Break-Even Point (in units).',
    practice_answer: 6000,
    practice_unit: 'units',
    final_answer_text: '6,000 units',
    practice_solution: 'Contribution = 75 − 50 = Rs. 25/unit. BEP (Units) = 1,50,000 / 25 = 6,000 units.',
    is_premium: false
  },
  {
    id: 'm16-ratio-analysis',
    subject_id: 'management-accounting',
    category: 'Ratio Analysis',
    audience: 'all',
    name_en: '16. Ratio Analysis — Liquidity, Solvency & Profitability',
    name_ta: '16. விகிதப் பகுப்பாய்வு (Ratio Analysis)',
    expression: 'Current Ratio = CA / CL   |   Quick Ratio = (CA − Stock − Prepaid) / CL   |   NP Ratio = (NP / Net Sales) × 100',
    variables_json: [
      { symbol: 'CA / CL', meaning: 'Current Assets / Current Liabilities (Ideal 2:1)' },
      { symbol: 'Quick Assets', meaning: 'Current Assets excluding Inventory and Prepaid Expenses (Ideal 1:1)' },
      { symbol: 'Debt-Equity', meaning: 'Long-term Debt / Shareholders’ Equity' }
    ],
    when_to_use_en: 'Use to benchmark short-term liquidity, long-term solvency, asset turnover, and profit margins.',
    when_to_use_ta: 'நிறுவனத்தின் நீர்மைத் தன்மை, கடன் செலுத்தும் திறன் மற்றும் இலாபத்தன்மையை மதிப்பிடப் பயன்படுத்தவும்.',
    explanation_en: 'Express liquidity/solvency ratios in pure proportion (x : 1), profitability in percentages (%), and turnover in times.',
    explanation_ta: 'நடப்பு/விரைவு விகிதங்கள் (x : 1) எனவும், இலாப விகிதங்கள் (%) எனவும், சுழற்சி விகிதங்கள் (times) எனவும் குறிப்பிடப்படும்.',
    steps_json: [
      'Extract exact numerator and denominator totals from Balance Sheet / P&L.',
      'Subtract Stock & Prepaid expenses from Current Assets for Quick Ratio.',
      'Compare against standard benchmarks (Current 2:1, Quick 1:1).'
    ],
    worked_example: 'CA 3,00,000, Stock 80,000, CL 1,10,000 → Current Ratio = 2.73:1; Quick Ratio = 2,20,000 / 1,10,000 = 2.00:1.',
    practical_example_en: 'High Current Ratio (4:1) with low Quick Ratio (0.6:1) reveals cash is trapped in slow-moving unsold stock.',
    practical_example_ta: 'நடப்பு விகிதம் அதிகமாகவும் விரைவு விகிதம் குறைவாகவும் இருந்தால் சரக்கு அதிகமாகத் தேங்கியுள்ளது என அர்த்தம்.',
    common_mistakes_en: 'Including Inventory in Quick Assets or using Gross Sales instead of Net Sales in Profitability Ratios.',
    common_mistakes_ta: 'விரைவுச் சொத்துக்களில் சரக்கு இருப்பைக் கழிக்க மறப்பது.',
    practice_question: 'Current Assets = Rs. 3,40,000, Inventory = Rs. 1,00,000, Current Liabilities = Rs. 1,20,000. Compute Quick Ratio (as decimal, e.g. 2.0).',
    practice_answer: 2,
    practice_unit: ': 1',
    final_answer_text: '2.00 : 1',
    practice_solution: 'Quick Assets = 3,40,000 − 1,00,000 = 2,40,000. Quick Ratio = 2,40,000 / 1,20,000 = 2.00 : 1.',
    is_premium: false
  },
  {
    id: 'm17-cash-flow',
    subject_id: 'accounting-standards',
    category: 'Cash Flow Statement',
    audience: 'college',
    name_en: '17. Cash Flow Statement (AS-3 / IAS 7 Indirect Method)',
    name_ta: '17. ரொக்க ஓட்ட அறிக்கை (AS-3 மறைமுக முறை)',
    expression: 'Operating Cash Flow = Net Profit + Non-Cash Items (Dep) ± Working Capital Changes − Tax Paid',
    variables_json: [
      { symbol: 'Operating', meaning: 'Cash from core revenue, working capital & non-cash add-backs' },
      { symbol: 'Investing', meaning: 'Purchase/Sale of Fixed Assets & Non-Current Investments' },
      { symbol: 'Financing', meaning: 'Issue/Redemption of Shares, Debentures, Loans & Dividends paid' }
    ],
    when_to_use_en: 'Use to reconcile Net Profit with actual Closing Cash & Cash Equivalents across Operating, Investing, and Financing activities.',
    when_to_use_ta: 'செயல்பாட்டு, முதலீட்டு மற்றும் நிதி நடவடிக்கைகளால் ஏற்பட்ட ரொக்க மாற்றத்தைக் கணக்கிடப் பயன்படுத்தவும்.',
    explanation_en: 'Start with Net Profit before Tax, add non-cash expenses (Depreciation) & non-operating charges (Interest/Loss on sale), then add decreases / subtract increases in Current Assets.',
    explanation_ta: 'வரிக்கு முந்தைய நிகர இலாபத்துடன் தேய்மானம் போன்ற ரொக்கமற்ற செலவுகளைக் கூட்டி, நடப்புச் சொத்து-பொறுப்பு மாற்றங்களைச் சரிசெய்ய வேண்டும்.',
    steps_json: [
      'A. Operating: Net Profit before tax + Depreciation + Loss on Sale − Profit on Sale ± Working Capital − Tax Paid.',
      'B. Investing: + Sale of PPE/Investments − Purchase of PPE/Investments + Interest/Dividend Received.',
      'C. Financing: + Share/Loan Issue − Loan Repayment − Dividend/Interest Paid.',
      'Verify: Net Cash Flow (A+B+C) + Opening Cash === Closing Cash.'
    ],
    worked_example: 'NP before Tax 1,20,000 + Dep 30,000 − Increase in Debtors 20,000 + Increase in Creditors 15,000 − Tax Paid 25,000 = Operating Cash Flow Rs. 1,20,000.',
    practical_example_en: 'A rapidly growing startup can report Net Profit while facing negative Operating Cash Flow if receivables swell.',
    practical_example_ta: 'விற்பனை அதிகரித்தாலும் கடனாளிகளிடமிருந்து பணம் வசூலாகாவிட்டால் செயல்பாட்டு ரொக்க ஓட்டம் குறையும்.',
    common_mistakes_en: 'Adding Increase in Current Assets instead of subtracting it, or mixing Investing asset purchases into Operating Working Capital.',
    common_mistakes_ta: 'நடப்புச் சொத்து அதிகரிப்பைக் கழிப்பதற்குப் பதிலாகக் கூட்டுவது.',
    practice_question: 'Net Profit before Tax = Rs. 90,000, Depreciation = Rs. 20,000, Increase in Debtors = Rs. 15,000, Tax Paid = Rs. 18,000. Find Cash Flow from Operating Activities (in Rs.).',
    practice_answer: 77000,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 77,000',
    practice_solution: 'Operating Cash Flow = 90,000 + 20,000 (Dep) − 15,000 (Debtors Inc) − 18,000 (Tax Paid) = Rs. 77,000.',
    is_premium: false
  },
  {
    id: 'm18-gst-calculations',
    subject_id: 'gst',
    category: 'GST Calculations',
    audience: 'professional',
    name_en: '18. GST Calculations — CGST/SGST/IGST & ITC Set-off',
    name_ta: '18. GST கணக்கீடு — CGST/SGST/IGST & உள்ளீட்டு வரி வரவு',
    expression: 'Net GST Payable = Output GST − Eligible Input Tax Credit (ITC)   |   Intra: CGST = SGST = GST/2',
    variables_json: [
      { symbol: 'Intra-State', meaning: 'Buyer & Seller in same State → Split equally into CGST + SGST' },
      { symbol: 'Inter-State', meaning: 'Buyer & Seller in different States → Full IGST' },
      { symbol: 'Rule 88A', meaning: 'IGST ITC must be exhausted first before CGST/SGST ITC' }
    ],
    when_to_use_en: 'Use for invoicing tax breakdowns and monthly GSTR-3B net cash tax liability computation.',
    when_to_use_ta: 'விலைப்பட்டியல் வரிப் பிரிப்பு மற்றும் மாதந்திர GSTR-3B நிகர வரி செலுத்தும் தொகையைக் கணக்கிடப் பயன்படுத்தவும்.',
    explanation_en: 'Compute Output Tax on sales, subtract eligible Input Tax paid on purchases strictly following Rule 88A cross-credit limits (CGST cannot offset SGST).',
    explanation_ta: 'விற்பனை வரியிலிருந்து கொள்முதல் வரியை விதி 88A வரிசைப்படி கழித்து மீதியை மட்டுமே அரசுக்குச் செலுத்த வேண்டும்.',
    steps_json: [
      'Determine Intra-state (CGST + SGST) vs Inter-state (IGST).',
      'Calculate Output Tax and Input Tax Credit.',
      'Apply IGST ITC against Output IGST, then CGST/SGST; then apply CGST->CGST & SGST->SGST.'
    ],
    worked_example: 'Bought goods Rs. 1,00,000 + 18% GST (ITC 18,000), Sold Rs. 1,40,000 + 18% GST (Output 25,200) → Net Payable = Rs. 7,200.',
    practical_example_en: 'If invoice is GST-inclusive (e.g., Rs. 1,18,000 incl. 18%), Taxable Value = 1,18,000 / 1.18 = Rs. 1,00,000.',
    practical_example_ta: 'வரியுடன் கூடிய விலையிலிருந்து (Inclusive) அடிப்படை விலையைக் காண 1.18-ஆல் வகுக்க வேண்டும்.',
    common_mistakes_en: 'Using CGST input credit to pay SGST output liability, or forgetting reverse-calculation on GST-inclusive amounts.',
    common_mistakes_ta: 'CGST வரவை SGST வரிக்குச் சரிசெய்வது.',
    practice_question: 'A trader buys goods for Rs. 2,00,000 + 18% GST (intra-state) and sells within the state for Rs. 2,80,000 + 18% GST. Calculate Total Net GST Payable in Cash (in Rs.).',
    practice_answer: 14400,
    practice_unit: 'Rs.',
    final_answer_text: 'Rs. 14,400 (CGST Rs. 7,200 + SGST Rs. 7,200)',
    practice_solution: 'Input GST = 18% of 2,00,000 = 36,000 (CGST 18,000 + SGST 18,000). Output GST = 18% of 2,80,000 = 50,400 (CGST 25,200 + SGST 25,200). Net Payable = 50,400 − 36,000 = Rs. 14,400.',
    is_premium: false
  },
  {
    id: 'm19-financial-statement-analysis',
    subject_id: 'financial-management',
    category: 'Financial Statement Analysis',
    audience: 'college',
    name_en: '19. Financial Statement Analysis — Comparative % Change & Common-Size',
    name_ta: '19. நிதி அறிக்கை பகுப்பாய்வு — ஒப்பீட்டு & பொது-அளவு அறிக்கை',
    expression: 'Comparative % Change = ((Current Year − Base Year) / Base Year) × 100   |   Common-Size % = (Item / Base Total) × 100',
    variables_json: [
      { symbol: 'Comparative Statement', meaning: 'Horizontal multi-year comparison showing absolute & percentage change' },
      { symbol: 'Common-Size Statement', meaning: 'Vertical comparison expressing every P&L item as % of Sales (or BS item as % of Total Assets)' }
    ],
    when_to_use_en: 'Use to compare performance trends across multiple years or companies of different sizes.',
    when_to_use_ta: 'பல ஆண்டுகளின் நிதி வளர்ச்சிப் போக்கை ஒப்பிட அல்லது வெவ்வேறு அளவுள்ள நிறுவனங்களை ஒப்பிடப் பயன்படுத்தவும்.',
    explanation_en: 'Horizontal (Comparative) analysis measures growth rate year-over-year, while Vertical (Common-Size) analysis normalizes expenses against Revenue = 100%.',
    explanation_ta: 'ஒப்பீட்டு அறிக்கை ஆண்டுதோறும் ஏற்பட்ட வளர்ச்சி சதவீதத்தையும், பொது-அளவு அறிக்கை மொத்த விற்பனையில் ஒவ்வொரு செலவின் பங்கையும் காட்டுகிறது.',
    steps_json: [
      'For Comparative: Absolute Change = Current Year − Prior Year.',
      'Percentage Change = (Absolute Change / Prior Year) × 100.',
      'For Common-Size P&L: Divide every expense/profit line by Net Sales × 100.'
    ],
    worked_example: 'Sales grew from Rs. 4,00,000 (2025) to Rs. 5,00,000 (2026) → Absolute Change = +1,00,000; % Change = (1,00,000 / 4,00,000) × 100 = +25%.',
    practical_example_en: 'Comparing a Rs. 10 Crore firm with a Rs. 500 Crore firm becomes fair using Common-Size COGS % of Sales.',
    practical_example_ta: 'சிறிய மற்றும் பெரிய நிறுவனங்களை ஒப்பிட பொது-அளவு சதவீதம் மிகவும் பயனுள்ளது.',
    common_mistakes_en: 'Dividing Absolute Change by Current Year instead of Prior (Base) Year in Comparative Statements.',
    common_mistakes_ta: 'ஒப்பீட்டு அறிக்கையில் அடிப்படை ஆண்டிற்குப் பதிலாக நடப்பு ஆண்டால் வகுப்பது.',
    practice_question: 'Revenue rose from Rs. 8,00,000 in 2025 to Rs. 9,60,000 in 2026. Calculate the Comparative Percentage Increase (%).',
    practice_answer: 20,
    practice_unit: '%',
    final_answer_text: '20%',
    practice_solution: 'Absolute Change = 9,60,000 − 8,00,000 = 1,60,000. % Increase = (1,60,000 / 8,00,000) × 100 = 20%.',
    is_premium: false
  }
];

(function () {
  var unitChapterMeta = {
    'm1-journal-entries': { unit_label: 'Unit 1', chapter_name: 'Double-Entry Bookkeeping & Journal', topic: 'Trade & Cash Discount Netting' },
    'm2-ledger-balancing': { unit_label: 'Unit 1', chapter_name: 'Ledger Posting & Balancing', topic: 'Debit & Credit Closing Balances' },
    'm3-trial-balance': { unit_label: 'Unit 2', chapter_name: 'Trial Balance', topic: 'Arithmetical Equality Verification' },
    'm4-trading-account': { unit_label: 'Unit 4', chapter_name: 'Trading Account', topic: 'COGS & Gross Profit' },
    'm5-profit-and-loss': { unit_label: 'Unit 4', chapter_name: 'Profit & Loss Account', topic: 'Net Profit & Adjustments' },
    'm6-balance-sheet': { unit_label: 'Unit 4', chapter_name: 'Balance Sheet', topic: 'Assets & Liabilities Equality' },
    'm7-brs': { unit_label: 'Unit 2', chapter_name: 'Bank Reconciliation Statement', topic: 'Cash Book vs Pass Book Reconciliation' },
    'm8-depreciation': { unit_label: 'Unit 3', chapter_name: 'Depreciation Accounting', topic: 'SLM & WDV Methods' },
    'm9-rectification-errors': { unit_label: 'Unit 2', chapter_name: 'Rectification of Errors', topic: 'One-Sided & Two-Sided Errors' },
    'm10-bills-of-exchange': { unit_label: 'Unit 3', chapter_name: 'Bills of Exchange', topic: 'Maturity & Bank Discount' },
    'm11-partnership-goodwill': { unit_label: 'Unit 2', chapter_name: 'Partnership Accounts', topic: 'Super Profit & Goodwill' },
    'm12-company-forfeiture': { unit_label: 'Unit 1', chapter_name: 'Company Accounts', topic: 'Share Forfeiture & Capital Reserve' },
    'm13-cost-sheet': { unit_label: 'Unit 1', chapter_name: 'Cost Sheet', topic: 'Prime, Works & Cost of Production' },
    'm14-marginal-costing': { unit_label: 'Unit 3', chapter_name: 'Marginal Costing', topic: 'Contribution & Profit Volume' },
    'm15-break-even': { unit_label: 'Unit 3', chapter_name: 'Break-even Analysis', topic: 'P/V Ratio, BEP & Margin of Safety' },
    'm16-ratio-analysis': { unit_label: 'Unit 1', chapter_name: 'Ratio Analysis', topic: 'Current & Quick Liquidity Ratios' },
    'm17-cash-flow': { unit_label: 'Unit 2', chapter_name: 'Cash Flow Statement (AS-3)', topic: 'Operating, Investing & Financing Cash Flows' },
    'm18-gst-calculations': { unit_label: 'Unit 4', chapter_name: 'GST Calculations', topic: 'CGST, SGST, IGST & ITC Set-off' },
    'm19-financial-statement-analysis': { unit_label: 'Unit 1', chapter_name: 'Financial Statement Analysis', topic: 'Comparative & Common-Size Analysis' }
  };

  var taOverrides = {
    'm1-journal-entries': {
      category_ta: 'குறிப்பேட்டுப் பதிவுகள்',
      chapter_name_ta: 'இரட்டைப் பதிவு முறை & குறிப்பேடு',
      variables_ta_json: [
        { symbol: 'பட்டியல் விலை', meaning: 'தள்ளுபடிக்கு முந்தைய மொத்தப் பட்டியல் விலை' },
        { symbol: 'வணிகத் தள்ளுபடி', meaning: 'மொத்த கொள்முதலில் குறையும் தொகை; கணக்கில் தனியாகப் பதியப்படாது' },
        { symbol: 'ரொக்கத் தள்ளுபடி', meaning: 'உடனடித் தொகை செலுத்தலுக்கு வழங்கப்படுவது; தள்ளுபடிக் கணக்கில் பதியப்படும்' }
      ],
      steps_ta_json: [
        'பட்டியல் விலையில் வணிகத் தள்ளுபடி சதவீதத்தைக் கணக்கிடுக.',
        'பட்டியல் விலையிலிருந்து வணிகத் தள்ளுபடியைக் கழித்து நிகர கொள்முதல்/விற்பனை காண்க.',
        'செலுத்திய ரொக்கத் தொகையில் மட்டும் ரொக்கத் தள்ளுபடியைக் கணக்கிடுக.',
        'நிகர விலையில் கொள்முதல் பற்று & ரொக்கம் மற்றும் தள்ளுபடி வரவு வைக்கவும்.'
      ],
      worked_example_ta: 'ரூ. 40,000 சரக்கு @ 10% வணிகத் தள்ளுபடி & 2% ரொக்கத் தள்ளுபடி → நிகரம் = 36,000; ரொக்கத் தள்ளுபடி = 720; செலுத்திய ரொக்கம் = ரூ. 35,280.',
      practice_question_ta: 'சரக்குப் பட்டியல் விலை ரூ. 50,000, வணிகத் தள்ளுபடி 10%, ரொக்கத் தள்ளுபடி 5%. செலுத்திய நிகர ரொக்கம் (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 42,750',
      practice_solution_ta: 'படி 1: வணிகத் தள்ளுபடி = 5,000 → நிகரம் = 45,000. படி 2: ரொக்கத் தள்ளுபடி = 5% × 45,000 = 2,250. படி 3: நிகர ரொக்கம் = 45,000 − 2,250 = ரூ. 42,750.'
    },
    'm2-ledger-balancing': {
      category_ta: 'பேரேட்டுக் கணக்குகள்',
      chapter_name_ta: 'பேரேட்டில் எடுத்தெழுதுதல் & இருப்பு கட்டுதல்',
      variables_ta_json: [
        { symbol: 'மொத்தப் பற்று', meaning: 'பற்று பக்கத்தில் உள்ள அனைத்துப் பதிவுகளின் கூட்டுத்தொகை' },
        { symbol: 'மொத்த வரவு', meaning: 'வரவு பக்கத்தில் உள்ள அனைத்துப் பதிவுகளின் கூட்டுத்தொகை' },
        { symbol: 'இருப்பு கீ/இ', meaning: 'குறைவான பக்கத்தில் சமன் செய்ய எழுதும் இருப்புத் தொகை' }
      ],
      steps_ta_json: [
        'பற்று மற்றும் வரவு பக்கத் தொகைகளைத் தனித்தனியே கூட்டுக.',
        'அதிகமான மொத்தத்தை இரு பக்கத்தின் கீழும் எழுதுக.',
        'வேறுபாட்டை இருப்பு கீ/இ எனக் குறைந்த பக்கத்தில் எழுதுக.',
        'அடுத்த மாதத்தின் தொடக்கத்தில் எதிர்ப் பக்கத்தில் இருப்பு கீ/கொ எனக் கொண்டு வருக.'
      ],
      worked_example_ta: 'ரொக்கக் கணக்கு பற்று மொத்தம் ரூ. 1,80,000 மற்றும் வரவு மொத்தம் ரூ. 1,15,000 எனில் இருப்பு கீ/இ = ரூ. 65,000 (பற்று இருப்பு).',
      practice_question_ta: 'வங்கிக் கணக்கில் பற்று ரூ. 2,40,000 மற்றும் வரவு ரூ. 1,68,000 எனில் இறுதி வங்கி இருப்பு (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 72,000 (பற்று இருப்பு)',
      practice_solution_ta: 'மொத்தப் பற்று (2,40,000) − மொத்த வரவு (1,68,000) = ரூ. 72,000 பற்று இருப்பு.'
    },
    'm3-trial-balance': {
      category_ta: 'இருப்பாய்வு',
      chapter_name_ta: 'இருப்பாய்வு தயாரித்தல்',
      variables_ta_json: [
        { symbol: 'பற்றுப் பத்தி', meaning: 'சொத்துக்கள், கடனாளிகள், கொள்முதல், விற்பனைத் திருப்பம், செலவுகள், எடுப்புகள்' },
        { symbol: 'வரவுப் பத்தி', meaning: 'முதல், பொறுப்புகள், கடனீந்தோர், விற்பனை, கொள்முதல் திருப்பம், வருமானங்கள்' }
      ],
      steps_ta_json: [
        'ஒவ்வொரு பேரேட்டு இருப்பையும் பற்று அல்லது வரவு என வகைப்படுத்துக.',
        'விற்பனைத் திருப்பம் பற்று, கொள்முதல் திருப்பம் வரவு, வங்கி மேல்வரைப்பற்று வரவு என்பதில் கவனமாக இருக்கவும்.',
        'இரு பத்தி மொத்தமும் சமமாக உள்ளதா எனச் சரிபார்க்கவும்.'
      ],
      worked_example_ta: 'ரொக்கம் 50,000 + கொள்முதல் 1,20,000 + வாடகை 10,000 = 1,80,000 == முதல் 1,00,000 + விற்பனை 80,000.',
      practice_question_ta: 'கடனாளிகள் 60,000, கொள்முதல் 90,000, ரொக்கம் 30,000 (பற்று); முதல் 1,00,000, விற்பனை 70,000 (வரவு) எனில் கடனீந்தோர் வரவு இருப்பு (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 10,000',
      practice_solution_ta: 'மொத்தப் பற்று = 1,80,000; தெரிந்த வரவு = 1,70,000; கடனீந்தோர் = 1,80,000 − 1,70,000 = ரூ. 10,000.'
    },
    'm4-trading-account': {
      category_ta: 'வியாபாரக் கணக்கு',
      chapter_name_ta: 'வியாபாரக் கணக்கு & மொத்த இலாபம்',
      variables_ta_json: [
        { symbol: 'நிகர கொள்முதல்', meaning: 'மொத்த கொள்முதல் − கொள்முதல் திருப்பம் − உரிமையாளர் எடுத்த சரக்கு' },
        { symbol: 'நிகர விற்பனை', meaning: 'மொத்த விற்பனை − விற்பனைத் திருப்பம்' },
        { symbol: 'நேரடிச் செலவுகள்', meaning: 'கூலி, உள்வாடகை, தொழிற்சாலை மின்சாரம், கப்பல் கட்டணம்' }
      ],
      steps_ta_json: [
        'நிகர கொள்முதல் = கொள்முதல் − கொள்முதல் திருப்பம் கணக்கிடுக.',
        'நிகர விற்பனை = விற்பனை − விற்பனைத் திருப்பம் கணக்கிடுக.',
        'தொடக்கச் சரக்கு + நிகர கொள்முதல் + நேரடிச் செலவுகளைப் பற்றுப் பக்கத்தில் கூட்டுக.',
        '(நிகர விற்பனை + இறுதிச் சரக்கு) தொகையிலிருந்து கழித்து மொத்த இலாபம் காண்க.'
      ],
      worked_example_ta: 'நிகர விற்பனை 4,00,000 + இறுதிச் சரக்கு 60,000 = 4,60,000; தொடக்கச் சரக்கு 50,000 + நிகர கொள்முதல் 2,60,000 + கூலி 30,000 = 3,40,000 → மொத்த இலாபம் = ரூ. 1,20,000.',
      practice_question_ta: 'தொடக்கச் சரக்கு 30,000, நிகர கொள்முதல் 1,50,000, கூலி 20,000, நிகர விற்பனை 2,40,000, இறுதிச் சரக்கு 40,000 எனில் மொத்த இலாபம் (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 80,000',
      practice_solution_ta: 'வரவு மொத்தம் = 2,40,000 + 40,000 = 2,80,000. பற்று மொத்தம் = 30,000 + 1,50,000 + 20,000 = 2,00,000. மொத்த இலாபம் = 2,80,000 − 2,00,000 = ரூ. 80,000.'
    },
    'm5-profit-and-loss': {
      category_ta: 'இலாப நட்டக் கணக்கு',
      chapter_name_ta: 'இலாப நட்டக் கணக்கு & நிகர இலாபம்',
      variables_ta_json: [
        { symbol: 'மொத்த இலாபம்', meaning: 'வியாபாரக் கணக்கிலிருந்து கொண்டு வரப்பட்ட இலாபம்' },
        { symbol: 'மறைமுக வருமானம்', meaning: 'பெற்ற வாடகை, பெற்ற தள்ளுபடி, பெற்ற கழிவு, முதலீட்டு வட்டி' },
        { symbol: 'மறைமுகச் செலவுகள்', meaning: 'அலுவலகச் சம்பளம், வாடகை, விளம்பரம், வாராக்கடன், தேய்மானம், தணிக்கைக் கட்டணம்' }
      ],
      steps_ta_json: [
        'மொத்த இலாபத்தையும் மறைமுக வருமானங்களையும் வரவுப் பக்கத்தில் பதிக.',
        'கொடுபட வேண்டிய செலவுகளைக் (+) கூட்டி, முன்கூட்டிச் செலுத்திய செலவுகளைக் (−) கழிக்கவும்.',
        'அனைத்து மறைமுகச் செலவுகளையும் கழித்து நிகர இலாபம் காண்க.'
      ],
      worked_example_ta: 'மொத்த இலாபம் 1,20,000 + பெற்ற தள்ளுபடி 5,000 − (சம்பளம் 40,000 + வாடகை 18,000 + தேய்மானம் 12,000) = நிகர இலாபம் ரூ. 55,000.',
      practice_question_ta: 'மொத்த இலாபம் = ரூ. 1,60,000, பெற்ற கழிவு = ரூ. 12,000, சம்பளம் = ரூ. 55,000, தேய்மானம் = ரூ. 15,000, வாராக்கடன் = ரூ. 7,000 எனில் நிகர இலாபம் (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 95,000',
      practice_solution_ta: 'வரவுகள் = 1,60,000 + 12,000 = 1,72,000. செலவுகள் = 55,000 + 15,000 + 7,000 = 77,000. நிகர இலாபம் = 1,72,000 − 77,000 = ரூ. 95,000.'
    },
    'm6-balance-sheet': {
      category_ta: 'இருப்புநிலைக் குறிப்பு',
      chapter_name_ta: 'இருப்புநிலைக் குறிப்பு தயாரித்தல்',
      variables_ta_json: [
        { symbol: 'இறுதி முதல்', meaning: 'தொடக்க முதல் + நிகர இலாபம் (அல்லது − நிகர நட்டம்) − எடுப்புகள்' },
        { symbol: 'நிகர நிலைச் சொத்துகள்', meaning: 'மொத்த நிலைச் சொத்துகள் − தேய்மானம்' },
        { symbol: 'நடப்புச் சொத்துகள்', meaning: 'இறுதிச் சரக்கு, கடனாளிகள் (− ஐயக்கடன் ஒதுக்கு), பெறத்தக்க மாற்றுச்சீட்டு, ரொக்கம் & வங்கி' }
      ],
      steps_ta_json: [
        'இறுதி முதல் = தொடக்க முதல் + நிகர இலாபம் − எடுப்புகள் கணக்கிடுக.',
        'நீண்ட கால மற்றும் நடப்புப் பொறுப்புகளைக் கூட்டுக.',
        'நிகர நிலைச் சொத்துகள் + முதலீடுகள் + நடப்புச் சொத்துகளைப் பட்டியலிடுக.',
        'மொத்தப் பொறுப்புகள் = மொத்தச் சொத்துகள் எனச் சமன்படுவதை உறுதி செய்க.'
      ],
      worked_example_ta: 'முதல் 3,00,000 + நிகர இலாபம் 50,000 − எடுப்பு 20,000 + கடனீந்தோர் 70,000 = ரூ. 4,00,000 == நிலைச் சொத்து 2,60,000 + நடப்புச் சொத்து 1,40,000.',
      practice_question_ta: 'தொடக்க முதல் 2,50,000, நிகர இலாபம் 60,000, எடுப்புகள் 15,000, வங்கிக் கடன் 80,000, கடனீந்தோர் 45,000 எனில் மொத்தப் பொறுப்புகள் / மொத்தச் சொத்துகள் (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 4,20,000',
      practice_solution_ta: 'இறுதி முதல் = 2,50,000 + 60,000 − 15,000 = 2,95,000. மொத்தப் பொறுப்புகள் = 2,95,000 + 80,000 + 45,000 = ரூ. 4,20,000.'
    },
    'm7-brs': {
      category_ta: 'வங்கி சரிகட்டும் பட்டியல்',
      chapter_name_ta: 'ரொக்க ஏடு & வங்கிச் செல்லேடு சமன்படுத்தல்',
      variables_ta_json: [
        { symbol: 'முன்னிலைப்படுத்தப்படாத காசோலை', meaning: 'வணிகம் விடுத்தது ஆனால் வங்கியில் இன்னும் பணமாகாதது (ரொக்க ஏடு பற்று இருப்பில் +)' },
        { symbol: 'வசூலாகாத காசோலை', meaning: 'வங்கியில் செலுத்தியது ஆனால் வங்கியில் இன்னும் வரவு வைக்கப்படாதது (−)' },
        { symbol: 'நேரடி வரவு / வட்டி', meaning: 'வங்கி நேரடியாகக் கணக்கில் வரவு வைத்த தொகை (+)' }
      ],
      steps_ta_json: [
        'தொடக்க இருப்பை (ரொக்க ஏடு சாதகப் பற்று, மேல்வரைப்பற்று அல்லது செல்லேடு) கண்டறிக.',
        'ஒவ்வொரு கால வேறுபாட்டின் தாக்கத்தையும் ஆய்வு செய்க.',
        'மேல்வரைப்பற்று அல்லது செல்லேடு இருப்பில் தொடங்கும்போது கூட்டல்/கழித்தல் குறிகளை மாற்றுக.'
      ],
      worked_example_ta: 'ரொக்க ஏடு பற்று 45,000 + முன்னிலைப்படுத்தாத காசோலை 12,000 + நேரடி வைப்பு 5,000 − வசூலாகாத காசோலை 8,500 − கட்டணம் 500 = செல்லேடு ரூ. 53,000.',
      practice_question_ta: 'ரொக்க ஏடு பற்று இருப்பு = ரூ. 50,000. விடுத்தும் முன்னிலைப்படுத்தாத காசோலை = ரூ. 9,000; வசூலாகாத காசோலை = ரூ. 6,500; வங்கி வட்டி = ரூ. 500 எனில் செல்லேட்டு இருப்பு (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 53,000',
      practice_solution_ta: '50,000 + 9,000 + 500 − 6,500 = ரூ. 53,000.'
    },
    'm8-depreciation': {
      category_ta: 'தேய்மானக் கணக்கியல்',
      chapter_name_ta: 'நேர்க்கோட்டு & குறைந்து செல்லும் இருப்பு முறைகள்',
      variables_ta_json: [
        { symbol: 'அடக்கவிலை', meaning: 'வாங்கும் விலை + சரக்குக் கட்டணம் + நிறுவுதல் செலவுகள்' },
        { symbol: 'எஞ்சிய மதிப்பு', meaning: 'பயனுள்ள ஆயுட்கால முடிவில் மதிப்பிடப்படும் விற்பனை மதிப்பு' },
        { symbol: 'தொடக்க WDV', meaning: 'அசல் விலையிலிருந்து முந்தைய ஆண்டுத் தேய்மானம் கழித்த இருப்பு' }
      ],
      steps_ta_json: [
        'வாங்கும் விலை + நிறுவுதல் செலவைக் கூட்டி அசல் விலையைக் கணக்கிடுக.',
        'நேர்க்கோட்டு முறை: (அடக்கவிலை − எஞ்சிய மதிப்பு) / பயனுள்ள ஆயுட்காலம்.',
        'குறைந்து செல்லும் இருப்பு முறை: தொடக்க WDV மதிப்பில் தேய்மான சதவீதம் கணக்கிட்டுக் கழிக்கவும்.'
      ],
      worked_example_ta: 'அடக்கவிலை ரூ. 2,00,000 @ 10% WDV → 1ஆம் ஆண்டு தேய்மானம் = 20,000 (WDV 1,80,000); 2ஆம் ஆண்டு = 18,000 (WDV 1,62,000).',
      practice_question_ta: 'இயந்திரம் ரூ. 90,000 + நிறுவுதல் ரூ. 10,000. எஞ்சிய மதிப்பு ரூ. 10,000, ஆயுள் 5 ஆண்டுகள் எனில் நேர்க்கோட்டு ஆண்டு தேய்மானம் (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 18,000',
      practice_solution_ta: 'மொத்த அடக்கவிலை = 90,000 + 10,000 = 1,00,000. ஆண்டு SLM தேய்மானம் = (1,00,000 − 10,000) / 5 = ரூ. 18,000.'
    },
    'm9-rectification-errors': {
      category_ta: 'பிழை திருத்தம்',
      chapter_name_ta: 'ஒருபக்க & இருபக்கப் பிழைகள் திருத்தம்',
      variables_ta_json: [
        { symbol: 'ஒருபக்கப் பிழை', meaning: 'ஒரு கணக்கை மட்டும் பாதிக்கும் பிழை; இருப்பாய்வுக்குப் பின் அநாமத்துக் கணக்கு மூலம் திருத்தப்படும்' },
        { symbol: 'இருபக்கப் பிழை', meaning: 'இரு கணக்குகளையும் பாதிக்கும் பிழை; இருப்பாய்வைப் பாதிக்காது' }
      ],
      steps_ta_json: [
        'சரியான பதிவை எழுதுக.',
        'உண்மையில் செய்யப்பட்ட தவறான பதிவை எழுதுக.',
        'தவறான பற்றை வரவாலும் வரவைப் பற்றாலும் நீக்கி சரியான பதிவைச் சேர்க்கவும்.',
        'இருப்பாய்வுக்குப் பின் ஒருபக்கப் பிழையானால் அநாமத்துக் கணக்கைப் பயன்படுத்தவும்.'
      ],
      worked_example_ta: 'புதிய இயந்திரம் நிறுவக் கொடுத்த கூலி ரூ. 12,000 தவறாக கூலி கணக்கில் பற்று வைக்கப்பட்டது → திருத்தம்: இயந்திரக் கணக்கு ப. 12,000 / கூலி கணக்கு வ. 12,000.',
      practice_question_ta: 'ரவியிடமிருந்து கடன் கொள்முதல் ரூ. 8,000 ரவி கணக்கில் மட்டும் விடுபட்டது. அநாமத்துக் கணக்கு மூலம் ரவி கணக்கைச் சமன் செய்யும் வரவுத் தொகை (ரூ.) எவ்வளவு?',
      final_answer_text_ta: 'ரூ. 8,000 (அநாமத்துக் கணக்கு ப. 8,000 / ரவி கணக்கு வ. 8,000)',
      practice_solution_ta: 'கொள்முதல் கணக்கு சரியாகப் பதியப்பட்டுவிட்டது; ரவி கணக்கு வரவு ரூ. 8,000 விடுபட்டதால் அநாமத்துக் கணக்கு ப. 8,000, ரவி கணக்கு வ. 8,000 எனத் திருத்தப்படும்.'
    },
    'm10-bills-of-exchange': {
      category_ta: 'மாற்றுச்சீட்டு',
      chapter_name_ta: 'மாற்றுச்சீட்டு முதிர்வு & வங்கித் தள்ளுபடி',
      variables_ta_json: [
        { symbol: '3 சலுகை நாட்கள்', meaning: 'மாற்றுச்சீட்டு முதிர்வுத் தேதியுடன் கட்டாயமாகக் கூட்டப்படும் 3 நாட்கள்' },
        { symbol: 'எழுதுநர் (Drawer)', meaning: 'மாற்றுச்சீட்டை எழுதும் விற்பனையாளர் / கடனீந்தோர்' },
        { symbol: 'ஏற்பாளர் (Drawee)', meaning: 'மாற்றுச்சீட்டை ஏற்கும் வாங்குநர் / கடனாளி' }
      ],
      steps_ta_json: [
        'கடன் விற்பனை & ஏற்பைப் பதிவு செய்க: பெறத்தக்க மாற்றுச்சீட்டு ப. / ஏற்பாளர் வ.',
        'கால அளவு + 3 சலுகை நாட்களைக் கூட்டி முதிர்வுத் தேதியைக் காண்க.',
        'வங்கியில் தள்ளுபடி செய்யின்: தள்ளுபடி = சீட்டுத் தொகை × வட்டி% × மீதமுள்ள மாதங்கள் / 12.'
      ],
      worked_example_ta: '3 மாத ரூ. 60,000 சீட்டு உடனடியாக 12% வட்டியில் தள்ளுபடி → தள்ளுபடி = 60,000 × 12% × (3/12) = ரூ. 1,800; வங்கி வழங்குவது ரூ. 58,200.',
      practice_question_ta: '4 மாத ரூ. 30,000 மாற்றுச்சீட்டு 1 மாதத்திற்குப் பிறகு (மீதமுள்ள 3 மாதங்களுக்கு) ஆண்டுக்கு 10% வட்டியில் வங்கியில் தள்ளுபடி செய்யப்படுகிறது. வங்கித் தள்ளுபடி (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 750',
      practice_solution_ta: 'மீதமுள்ள காலம் = 3 மாதங்கள். தள்ளுபடி = 30,000 × (10/100) × (3/12) = ரூ. 750.'
    },
    'm11-partnership-goodwill': {
      category_ta: 'கூட்டாண்மை நற்பெயர்',
      chapter_name_ta: 'கூட்டாளி சேர்க்கை & நற்பெயர் மதிப்பீடு',
      variables_ta_json: [
        { symbol: 'சராசரி இலாபம்', meaning: 'கடந்த ஆண்டுகளின் சரிசெய்யப்பட்ட சராசரி இலாபம்' },
        { symbol: 'சாதாரண இலாபம்', meaning: 'ஈடுபடுத்தப்பட்ட முதல் × சாதாரண இலாப விகிதம்%' },
        { symbol: 'தியாக விகிதம்', meaning: 'பழைய இலாபப் பங்கு − புதிய இலாபப் பங்கு' }
      ],
      steps_ta_json: [
        'அசாதாரண இலாப/நட்டங்களைச் சரிசெய்து சராசரி இலாபம் காண்க.',
        'சாதாரண இலாபம் = ஈடுபடுத்தப்பட்ட முதல் × சாதாரண விகிதம்%.',
        'மிகை இலாபம் = சராசரி இலாபம் − சாதாரண இலாபம்.',
        'நற்பெயர் = மிகை இலாபம் × கொள்முதல் ஆண்டுகள்.'
      ],
      worked_example_ta: 'ஈடுபடுத்தப்பட்ட முதல் ரூ. 5,00,000, NRR 10% (சாதாரண இலாபம் 50,000), சராசரி இலாபம் ரூ. 75,000, 3 ஆண்டுகள் → மிகை இலாபம் 25,000 × 3 = ரூ. 75,000.',
      practice_question_ta: 'ஈடுபடுத்தப்பட்ட முதல் = ரூ. 4,00,000, சாதாரண விகிதம் = 12%, சராசரி இலாபம் = ரூ. 68,000 எனில் 2 ஆண்டு கொள்முதல் மிகை இலாப முறையில் நற்பெயர் (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 40,000',
      practice_solution_ta: 'சாதாரண இலாபம் = 4,00,000 × 12% = 48,000. மிகை இலாபம் = 68,000 − 48,000 = 20,000. நற்பெயர் = 20,000 × 2 = ரூ. 40,000.'
    },
    'm12-company-forfeiture': {
      category_ta: 'நிறுவன கணக்கியல்',
      chapter_name_ta: 'பங்கு பறிமுதல் & முதலீட்டுக் காப்பு',
      variables_ta_json: [
        { symbol: 'அழைக்கப்பட்ட தொகை', meaning: 'பறிமுதல் தேதி வரை நிறுவனம் கேட்ட முகமதிப்பின் பகுதி' },
        { symbol: 'பங்கு பறிமுதல் கணக்கு', meaning: 'தவறிய பங்குதாரரிடமிருந்து ஏற்கனவே பெறப்பட்ட தொகை' }
      ],
      steps_ta_json: [
        'பங்கு முதல் கணக்கை அழைக்கப்பட்ட தொகையில் பற்று வைக்கவும்.',
        'அழைப்பு நிலுவை மற்றும் பங்கு பறிமுதல் கணக்கை வரவு வைக்கவும்.',
        'மறுவெளியீடு செய்யப்பட்ட பங்குகளின் பறிமுதல் தொகை − மறுவெளியீட்டுத் தள்ளுபடி = முதலீட்டுக் காப்பு.'
      ],
      worked_example_ta: '100 பங்குகள் பறிமுதல் (ரூ. 6/பங்கு பெற்றது); 50 பங்குகள் ரூ. 8க்கு மறுவெளியீடு (தள்ளுபடி ரூ. 2) → (300 − 100) = ரூ. 200 முதலீட்டுக் காப்பு.',
      practice_question_ta: 'ரூ. 10 முகமதிப்பில் ரூ. 7 செலுத்திய 300 பங்குகள் பறிமுதல் செய்யப்பட்டு, அனைத்தும் ரூ. 8க்கு (ரூ. 2 தள்ளுபடி) மறுவெளியீடு செய்யப்பட்டால் முதலீட்டுக் காப்பிற்கு மாற்றும் தொகை (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 1,500',
      practice_solution_ta: 'பறிமுதல் தொகை = 300 × 7 = 2,100. மறுவெளியீட்டுத் தள்ளுபடி = 300 × 2 = 600. முதலீட்டுக் காப்பு = 2,100 − 600 = ரூ. 1,500.'
    },
    'm13-cost-sheet': {
      category_ta: 'அடக்கவிலைப் பட்டியல்',
      chapter_name_ta: 'முதன்மை, தொழிற்சாலை & உற்பத்தி அடக்கவிலை',
      variables_ta_json: [
        { symbol: 'நேரடிச் செலவுகள் (DM/DL/DE)', meaning: 'பயன்படுத்திய நேரடிப் பொருள் + நேரடி கூலி + நேரடிச் செலவு' },
        { symbol: 'தொழிற்சாலை மேற்செலவு', meaning: 'மறைமுகக் கூலி, தொழிற்சாலை வாடகை, மின்சாரம், இயந்திரத் தேய்மானம்' },
        { symbol: 'உற்பத்தி அடக்கவிலை', meaning: 'தொழிற்சாலை அடக்கவிலை + அலுவலக மற்றும் நிர்வாக மேற்செலவுகள்' }
      ],
      steps_ta_json: [
        'நேரடிப் பொருள் + நேரடி கூலி + நேரடிச் செலவு = முதன்மைச் செலவு காண்க.',
        'தொழிற்சாலை மேற்செலவைக் கூட்டி தொழிற்சாலை அடக்கவிலை காண்க.',
        'நிர்வாக மேற்செலவைக் கூட்டி உற்பத்தி அடக்கவிலை காண்க.'
      ],
      worked_example_ta: 'முதன்மைச் செலவு 2,00,000 + தொழிற்சாலை 60,000 + நிர்வாகம் 40,000 = உற்பத்தி அடக்கவிலை ரூ. 3,00,000.',
      practice_question_ta: 'நேரடிப் பொருள் = ரூ. 1,20,000, நேரடி கூலி = ரூ. 80,000, தொழிற்சாலை மேற்செலவு = ரூ. 45,000, அலுவலக மேற்செலவு = ரூ. 25,000 எனில் உற்பத்தி அடக்கவிலை (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 2,70,000',
      practice_solution_ta: 'முதன்மைச் செலவு = 2,00,000; தொழிற்சாலை அடக்கவிலை = 2,45,000; உற்பத்தி அடக்கவிலை = 2,45,000 + 25,000 = ரூ. 2,70,000.'
    },
    'm14-marginal-costing': {
      category_ta: 'விளிம்பு நிலை அடக்கவிலை',
      chapter_name_ta: 'பங்களிப்பு & இலாபக் கணக்கீடு',
      variables_ta_json: [
        { symbol: 'பங்களிப்பு (Contribution)', meaning: 'நிலைச் செலவை ஈடுகட்ட விற்பனையிலிருந்து மாறும் செலவைக் கழித்த தொகை' },
        { symbol: 'மாறும் செலவு', meaning: 'உற்பத்தி அளவிற்கேற்ப மாறும் நேரடிப் பொருள், கூலி மற்றும் மாறும் செலவுகள்' }
      ],
      steps_ta_json: [
        'மொத்தச் செலவுகளை மாறும் செலவு மற்றும் நிலைச் செலவு எனப் பிரிக்கவும்.',
        'விற்பனையிலிருந்து மாறும் செலவைக் கழித்து பங்களிப்பு காண்க.',
        'பங்களிப்பிலிருந்து நிலைச் செலவைக் கழித்து இலாபம் (அல்லது நட்டம்) காண்க.'
      ],
      worked_example_ta: 'விற்பனை ரூ. 4,00,000, மாறும் செலவு ரூ. 2,40,000, நிலைச் செலவு ரூ. 90,000 → பங்களிப்பு = 1,60,000; இலாபம் = ரூ. 70,000.',
      practice_question_ta: 'விற்பனை விலை = ரூ. 120/அலகு, மாறும் செலவு = ரூ. 75/அலகு, நிலைச் செலவு = ரூ. 1,80,000 எனில் 6,000 அலகுகள் விற்கும்போது கிடைக்கும் இலாபம் (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 90,000',
      practice_solution_ta: 'அலகு பங்களிப்பு = 120 − 75 = 45. மொத்த பங்களிப்பு = 6,000 × 45 = 2,70,000. இலாபம் = 2,70,000 − 1,80,000 = ரூ. 90,000.'
    },
    'm15-break-even': {
      category_ta: 'சமநிலை புள்ளி பகுப்பாய்வு',
      chapter_name_ta: 'சமநிலை புள்ளி (BEP) & P/V விகிதம்',
      variables_ta_json: [
        { symbol: 'P/V விகிதம்', meaning: 'விற்பனையில் பங்களிப்பின் சதவீத விகிதம்' },
        { symbol: 'BEP', meaning: 'இலாபமும் நட்டமும் இல்லாத சமநிலை விற்பனை அளவு' },
        { symbol: 'பாதுகாப்பு வரம்பு (MOS)', meaning: 'உண்மை விற்பனை − சமநிலை விற்பனை' }
      ],
      steps_ta_json: [
        'ஒரு அலகுக்கான பங்களிப்பு அல்லது P/V விகிதம் காண்க.',
        'நிலைச் செலவை ஒரு அலகு பங்களிப்பால் வகுத்து BEP அலகுகள் காண்க.',
        'உண்மை விற்பனையிலிருந்து BEP விற்பனையைக் கழித்து பாதுகாப்பு வரம்பு காண்க.'
      ],
      worked_example_ta: 'நிலைச் செலவு ரூ. 1,00,000, விற்பனை விலை ரூ. 50, மாறும் செலவு ரூ. 30 → பங்களிப்பு ரூ. 20, P/V = 40%, BEP = 5,000 அலகுகள் = ரூ. 2,50,000.',
      practice_question_ta: 'நிலைச் செலவு = ரூ. 1,50,000, விற்பனை விலை = ரூ. 75/அலகு, மாறும் செலவு = ரூ. 50/அலகு எனில் சமநிலை புள்ளி (BEP அலகுகள்) காண்க.',
      final_answer_text_ta: '6,000 அலகுகள்',
      practice_solution_ta: 'அலகு பங்களிப்பு = 75 − 50 = ரூ. 25. BEP (அலகுகள்) = 1,50,000 / 25 = 6,000 அலகுகள்.'
    },
    'm16-ratio-analysis': {
      category_ta: 'விகிதப் பகுப்பாய்வு',
      chapter_name_ta: 'நடப்பு மற்றும் விரைவு விகிதம்',
      variables_ta_json: [
        { symbol: 'CA / CL', meaning: 'நடப்புச் சொத்துகள் / நடப்புப் பொறுப்புகள் (தர அளவு 2:1)' },
        { symbol: 'விரைவுச் சொத்துகள்', meaning: 'நடப்புச் சொத்துகள் − சரக்கு இருப்பு − முன்கூட்டிச் செலுத்திய செலவுகள் (தர அளவு 1:1)' },
        { symbol: 'கடன்-பங்கு விகிதம்', meaning: 'நீண்ட கால கடன் / பங்குதாரர் நிதி' }
      ],
      steps_ta_json: [
        'இருப்புநிலைக் குறிப்பிலிருந்து தொகுதி மற்றும் பகுதி மதிப்புகளை எடுக்கவும்.',
        'விரைவு விகிதத்திற்கு நடப்புச் சொத்துகளிலிருந்து சரக்கு மற்றும் முன்கூட்டிச் செலவுகளைக் கழிக்கவும்.',
        'தர அளவுகளுடன் (நடப்பு 2:1, விரைவு 1:1) ஒப்பிடுக.'
      ],
      worked_example_ta: 'நடப்புச் சொத்து 3,00,000, சரக்கு 80,000, நடப்புப் பொறுப்பு 1,10,000 → நடப்பு விகிதம் = 2.73:1; விரைவு விகிதம் = 2,20,000 / 1,10,000 = 2.00:1.',
      practice_question_ta: 'நடப்புச் சொத்துகள் = ரூ. 3,40,000, சரக்கு இருப்பு = ரூ. 1,00,000, நடப்புப் பொறுப்புகள் = ரூ. 1,20,000 எனில் விரைவு விகிதம் (தசமத்தில்) காண்க.',
      final_answer_text_ta: '2.00 : 1',
      practice_solution_ta: 'விரைவுச் சொத்துகள் = 3,40,000 − 1,00,000 = 2,40,000. விரைவு விகிதம் = 2,40,000 / 1,20,000 = 2.00 : 1.'
    },
    'm17-cash-flow': {
      category_ta: 'ரொக்க ஓட்ட அறிக்கை (AS-3)',
      chapter_name_ta: 'செயல்பாட்டு, முதலீட்டு & நிதி ரொக்க ஓட்டம்',
      variables_ta_json: [
        { symbol: 'செயல்பாட்டு ஓட்டம்', meaning: 'முதன்மை வணிக வருமானம், நடைமுறை மூலதனம் & ரொக்கமற்ற செலவு சரிசெய்தல்' },
        { symbol: 'முதலீட்டு ஓட்டம்', meaning: 'நிலைச் சொத்துகள் மற்றும் நீண்ட கால முதலீடுகள் வாங்குதல் / விற்றல்' },
        { symbol: 'நிதி ஓட்டம்', meaning: 'பங்குகள், கடன் பத்திரங்கள், கடன்கள் மற்றும் பங்காதாயம் வழங்குதல்' }
      ],
      steps_ta_json: [
        'அ. செயல்பாடு: வரிக்கு முன் இலாபம் + தேய்மானம் ± நடைமுறை மூலதன மாற்றம் − செலுத்திய வரி.',
        'ஆ. முதலீடு: சொத்து விற்பனை − சொத்து கொள்முதல் + பெற்ற வட்டி/பங்காதாயம்.',
        'இ. நிதி: பங்கு/கடன் வரவு − கடன் திருப்பிச் செலுத்தல் − பங்காதாயம்/வட்டி.'
      ],
      worked_example_ta: 'வரிக்கு முன் இலாபம் 1,20,000 + தேய்மானம் 30,000 − கடனாளி உயர்வு 20,000 + கடனீந்தோர் உயர்வு 15,000 − வரி 25,000 = ரூ. 1,20,000.',
      practice_question_ta: 'வரிக்கு முன் நிகர இலாபம் = ரூ. 90,000, தேய்மானம் = ரூ. 20,000, கடனாளி உயர்வு = ரூ. 15,000, செலுத்திய வரி = ரூ. 18,000 எனில் செயல்பாட்டு ரொக்க ஓட்டம் (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 77,000',
      practice_solution_ta: 'செயல்பாட்டு ரொக்க ஓட்டம் = 90,000 + 20,000 − 15,000 − 18,000 = ரூ. 77,000.'
    },
    'm18-gst-calculations': {
      category_ta: 'GST கணக்கீடுகள்',
      chapter_name_ta: 'CGST, SGST, IGST & உள்ளீட்டு வரி வரவு',
      variables_ta_json: [
        { symbol: 'மாநிலத்திற்குள் (Intra-State)', meaning: 'ஒரே மாநிலத்தில் விற்பனை → CGST + SGST சமமாகப் பிரிக்கப்படும்' },
        { symbol: 'மாநிலங்களுக்கு இடையே (Inter-State)', meaning: 'வெவ்வேறு மாநிலங்களுக்கு இடையே → முழுமையான IGST' },
        { symbol: 'விதி 88A', meaning: 'CGST/SGST கழிப்பதற்கு முன் IGST உள்ளீட்டு வரி வரவை முதலில் முழுமையாகப் பயன்படுத்த வேண்டும்' }
      ],
      steps_ta_json: [
        'மாநிலத்திற்குள் (CGST + SGST) அல்லது மாநிலம் விட்டு (IGST) என்பதைத் தீர்மானிக்கவும்.',
        'வெளியீட்டு வரி (Output GST) மற்றும் உள்ளீட்டு வரி வரவு (ITC) கணக்கிடுக.',
        'IGST, CGST, SGST வரிசைப்படி சரிகட்டி ரொக்கமாகச் செலுத்த வேண்டிய வரியைக் காண்க.'
      ],
      worked_example_ta: 'கொள்முதல் ரூ. 1,00,000 + 18% GST (ITC 18,000), விற்பனை ரூ. 1,40,000 + 18% GST (வெளியீட்டு 25,200) → நிகர வரி = ரூ. 7,200.',
      practice_question_ta: 'ஒரு வணிகர் மாநிலத்திற்குள் ரூ. 2,00,000க்கு 18% GST-உடன் வாங்கி, மாநிலத்திற்குள்ளேயே ரூ. 2,80,000க்கு 18% GST-உடன் விற்கிறார் எனில் ரொக்கமாகச் செலுத்த வேண்டிய மொத்த நிகர GST (ரூ.) காண்க.',
      final_answer_text_ta: 'ரூ. 14,400 (CGST ரூ. 7,200 + SGST ரூ. 7,200)',
      practice_solution_ta: 'உள்ளீட்டு GST = 36,000; வெளியீட்டு GST = 50,400; நிகர வரி = 50,400 − 36,000 = ரூ. 14,400.'
    },
    'm19-financial-statement-analysis': {
      category_ta: 'நிதி அறிக்கை பகுப்பாய்வு',
      chapter_name_ta: 'ஒப்பீட்டு & பொது-அளவு அறிக்கை',
      variables_ta_json: [
        { symbol: 'ஒப்பீட்டு அறிக்கை', meaning: 'பல ஆண்டுகளுக்கு இடையே நிகர மாற்றம் மற்றும் சதவீத மாற்றத்தைக் காட்டும் கிடைமட்ட பகுப்பாய்வு' },
        { symbol: 'பொது-அளவு அறிக்கை', meaning: 'ஒவ்வொரு கூறையும் விற்பனை அல்லது மொத்தச் சொத்துகளின் சதவீதமாகக் காட்டும் செங்குத்து பகுப்பாய்வு' }
      ],
      steps_ta_json: [
        'ஒப்பீட்டு அறிக்கை: தனித்த மாற்றம் = நடப்பு ஆண்டு − முந்தைய ஆண்டு.',
        'சதவீத மாற்றம் = (தனித்த மாற்றம் / முந்தைய ஆண்டு) × 100.',
        'பொது-அளவு இலாப நட்ட அறிக்கைக்கு ஒவ்வொரு செலவையும் நிகர விற்பனையால் வகுத்து 100ஆல் பெருக்கவும்.'
      ],
      worked_example_ta: 'விற்பனை 2025ல் ரூ. 4,00,000லிருந்து 2026ல் ரூ. 5,00,000 ஆக உயர்ந்தால் → மாற்றம் +1,00,000; சதவீத உயர்வு = (1,00,000 / 4,00,000) × 100 = +25%.',
      practice_question_ta: 'வருவாய் 2025ல் ரூ. 8,00,000லிருந்து 2026ல் ரூ. 9,60,000 ஆக உயர்ந்தால் ஒப்பீட்டு உயர்வு சதவீதம் (%) காண்க.',
      final_answer_text_ta: '20%',
      practice_solution_ta: 'உயர்வு = 9,60,000 − 8,00,000 = 1,60,000. சதவீதம் = (1,60,000 / 8,00,000) × 100 = 20%.'
    }
  };

  if (typeof window !== 'undefined' && Array.isArray(window.AccountifyFormulasCatalog)) {
    window.AccountifyFormulasCatalog.forEach(function (f) {
      var meta = unitChapterMeta[f.id] || {};
      var ta = taOverrides[f.id] || {};
      if (!f.unit_label) f.unit_label = meta.unit_label || 'Unit 1';
      if (!f.unit_label_ta) f.unit_label_ta = 'அலகு ' + String(f.unit_label).replace(/[^0-9]/g, '') || 'அலகு 1';
      if (!f.chapter_name) f.chapter_name = meta.chapter_name || f.category || 'Core Topic';
      if (!f.chapter_name_ta) f.chapter_name_ta = ta.chapter_name_ta || f.name_ta || f.chapter_name;
      if (!f.category_ta) f.category_ta = ta.category_ta || f.name_ta || f.category;
      if (!f.topic) f.topic = meta.topic || f.category || 'Accounting Formula';
      if (!f.verification_status) f.verification_status = 'verified';
      if (ta.variables_ta_json && !f.variables_ta_json) f.variables_ta_json = ta.variables_ta_json;
      if (ta.steps_ta_json && !f.steps_ta_json) f.steps_ta_json = ta.steps_ta_json;
      if (ta.worked_example_ta && !f.worked_example_ta) f.worked_example_ta = ta.worked_example_ta;
      if (ta.practice_question_ta && !f.practice_question_ta) f.practice_question_ta = ta.practice_question_ta;
      if (ta.final_answer_text_ta && !f.final_answer_text_ta) f.final_answer_text_ta = ta.final_answer_text_ta;
      if (ta.practice_solution_ta && !f.practice_solution_ta) f.practice_solution_ta = ta.practice_solution_ta;
    });
  }
})();
