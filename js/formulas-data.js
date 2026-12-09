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
    'm4-brs': { unit_label: 'Unit 2', chapter_name: 'Bank Reconciliation Statement', topic: 'Cash Book vs Pass Book Reconciliation' },
    'm5-depreciation-slm-wdv': { unit_label: 'Unit 3', chapter_name: 'Depreciation Accounting', topic: 'SLM & WDV Methods' },
    'm6-final-accounts-cogs': { unit_label: 'Unit 4', chapter_name: 'Final Accounts', topic: 'COGS & Gross Profit' },
    'm7-single-entry': { unit_label: 'Unit 5', chapter_name: 'Accounts from Incomplete Records', topic: 'Statement of Affairs & Net Profit' },
    'm8-partnership-goodwill': { unit_label: 'Unit 2', chapter_name: 'Admission & Goodwill', topic: 'Super Profit Valuation' },
    'm9-corporate-pro-rata': { unit_label: 'Unit 1', chapter_name: 'Share Capital & Forfeiture', topic: 'Pro-Rata Allotment & Capital Reserve' },
    'm10-cost-sheet': { unit_label: 'Unit 1', chapter_name: 'Cost Sheet', topic: 'Prime, Works & Total Cost' },
    'm11-eoq-inventory': { unit_label: 'Unit 2', chapter_name: 'Material Control', topic: 'Economic Order Quantity (EOQ)' },
    'm12-bep-marginal': { unit_label: 'Unit 3', chapter_name: 'Marginal Costing & CVP', topic: 'Break-Even Point & P/V Ratio' },
    'm13-liquidity-ratios': { unit_label: 'Unit 1', chapter_name: 'Ratio Analysis', topic: 'Current & Quick Liquidity Ratios' },
    'm14-profitability-ratios': { unit_label: 'Unit 1', chapter_name: 'Ratio Analysis', topic: 'Gross & Net Profit Margins, ROE' },
    'm15-gst-itc': { unit_label: 'Unit 4', chapter_name: 'GST Input Tax Credit', topic: 'IGST, CGST & SGST Set-off Order' },
    'm16-fm-npv': { unit_label: 'Unit 3', chapter_name: 'Capital Budgeting', topic: 'Net Present Value (NPV)' },
    'm17-fm-wacc': { unit_label: 'Unit 2', chapter_name: 'Cost of Capital', topic: 'Weighted Average Cost of Capital (WACC)' },
    'm18-cash-flow-as3': { unit_label: 'Unit 2', chapter_name: 'Cash Flow Statement (AS-3)', topic: 'Operating Cash Flow Indirect Method' },
    'm19-comparative-common-size': { unit_label: 'Unit 1', chapter_name: 'Comparative & Common-Size Analysis', topic: 'Horizontal & Vertical Percentages' }
  };

  if (typeof window !== 'undefined' && Array.isArray(window.AccountifyFormulasCatalog)) {
    window.AccountifyFormulasCatalog.forEach(function (f) {
      var meta = unitChapterMeta[f.id] || {};
      if (!f.unit_label) f.unit_label = meta.unit_label || 'Unit 1';
      if (!f.chapter_name) f.chapter_name = meta.chapter_name || f.category || 'Core Topic';
      if (!f.topic) f.topic = meta.topic || f.category || 'Accounting Formula';
      if (!f.verification_status) f.verification_status = 'verified';
    });
  }
})();
